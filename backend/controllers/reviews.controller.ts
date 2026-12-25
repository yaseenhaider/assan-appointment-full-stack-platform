import { NextRequest } from "next/server";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { connectToDatabase } from "../config/mongodb";
import Appointment from "../models/Appointment";
import Review from "../models/Review";
import { authorize } from "../lib/auth";
import { fail, firstIssue, hasValidOrigin, ok, serverError } from "../lib/http";
import { createNotification } from "../services/notification.service";

const reviewSchema = z.object({
  rating: z.number().int().min(1, "Select a rating from 1 to 5").max(5, "Rating cannot exceed 5"),
  comment: z.string().trim().max(400, "Review must be 400 characters or fewer").optional().default(""),
});

export async function handleSaveReview(request: NextRequest, appointmentId: string) {
  if (!hasValidOrigin(request)) return fail("Invalid request origin", 403);

  const auth = await authorize(["patient"]);
  if (!auth.ok) return auth.response;
  if (!isValidObjectId(appointmentId)) return fail("Appointment not found", 404);

  try {
    const parsed = reviewSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(firstIssue(parsed.error));

    await connectToDatabase();
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) return fail("Appointment not found", 404);

    if (appointment.patient.toString() !== auth.user.id) {
      return fail("You can only review your own appointments", 403);
    }
    if (appointment.status !== "Completed") {
      return fail("Reviews can only be submitted after an appointment is completed");
    }

    const review = await Review.findOneAndUpdate(
      { appointment: appointment._id },
      {
        $set: {
          doctor: appointment.doctor,
          patient: appointment.patient,
          rating: parsed.data.rating,
          comment: parsed.data.comment,
        },
      },
      { new: true, upsert: true }
    );

    await createNotification({
      userId: appointment.doctor.toString(),
      title: "New verified patient review",
      message: `${auth.user.name} rated their consultation ${parsed.data.rating}/5 stars.`,
      href: "/dashboard/doctor/appointments",
    });

    return ok({
      review: {
        rating: review.rating,
        comment: review.comment,
        createdAt: review.createdAt.toISOString(),
      },
    });
  } catch (error) {
    return serverError("Save review failed:", error);
  }
}
