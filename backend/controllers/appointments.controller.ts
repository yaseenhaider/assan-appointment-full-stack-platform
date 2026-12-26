import { NextRequest } from "next/server";
import mongoose, { isValidObjectId } from "mongoose";
import { z } from "zod";
import { connectToDatabase } from "../config/mongodb";
import Appointment from "../models/Appointment";
import { authorize } from "../lib/auth";
import { fail, firstIssue, hasValidOrigin, ok, serverError } from "../lib/http";
import { getDoctor } from "../services/doctor.service";
import { findAppointments, getDaySlots } from "../services/appointment.service";
import { createNotification } from "../services/notification.service";
import {
  sendAppointmentCancelledEmail,
  sendAppointmentConfirmedEmail,
  sendAppointmentRescheduledEmail,
  sendBookingReceiptEmail,
  sendNewBookingEmail,
  sendPrescriptionIssuedEmail,
} from "../lib/mailer";
import { isValidDateString } from "@/shared/dates";
import { APPOINTMENT_STATUSES } from "@/shared/constants";
import type { AppointmentStatus } from "@/shared/types";

const attachmentSchema = z.object({
  name: z.string().trim().min(1, "File name required").max(140, "File name is too long"),
  dataUrl: z
    .string()
    .regex(
      /^data:(image\/(jpeg|png|webp)|application\/pdf);base64,[A-Za-z0-9+/=]+$/,
      "Only JPG, PNG, WebP images or PDF reports are supported"
    )
    .max(2_200_000, "Attachment must be 1.5 MB or smaller"),
});

const bookingSchema = z.object({
  doctorId: z.string().refine((value) => isValidObjectId(value), "Select a doctor"),
  date: z.string().refine(isValidDateString, "Select a valid date"),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Select a time slot"),
  type: z.enum(["In-Person", "Video"], { errorMap: () => ({ message: "Select a visit type" }) }),
  reason: z.string().trim().max(300, "Reason must be 300 characters or fewer").optional().default(""),
  attachment: attachmentSchema.optional(),
});

const statusSchema = z.object({
  status: z.enum(["Confirmed", "Completed", "Rejected", "Cancelled"], {
    errorMap: () => ({ message: "Invalid status" }),
  }),
});

// Which status changes are allowed from each state.
const TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  Pending: ["Confirmed", "Rejected", "Cancelled"],
  Confirmed: ["Completed", "Cancelled"],
  Completed: [],
  Rejected: [],
  Cancelled: [],
};

export async function handleListAppointments(request: NextRequest) {
  const auth = await authorize();
  if (!auth.ok) return auth.response;

  try {
    const filter: Record<string, unknown> = {};
    if (auth.user.role === "patient") filter.patient = auth.user.id;
    if (auth.user.role === "doctor") filter.doctor = auth.user.id;

    const status = request.nextUrl.searchParams.get("status") as AppointmentStatus | null;
    if (status && APPOINTMENT_STATUSES.includes(status)) filter.status = status;

    return ok({ appointments: await findAppointments(filter) });
  } catch (error) {
    return serverError("List appointments failed:", error);
  }
}

export async function handleCreateAppointment(request: NextRequest) {
  if (!hasValidOrigin(request)) return fail("Invalid request origin", 403);

  const auth = await authorize(["patient"]);
  if (!auth.ok) return auth.response;

  try {
    const parsed = bookingSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(firstIssue(parsed.error));
    const { doctorId, date, time, type, reason, attachment } = parsed.data;

    const doctor = await getDoctor(doctorId);
    if (!doctor || !doctor.acceptingBookings) return fail("This doctor is not available for booking", 404);

    const slot = (await getDaySlots(doctorId, doctor, date)).find((s) => s.time === time);
    if (!slot) return fail("This time is outside the doctor's working hours");
    if (!slot.available) return fail("This time slot is no longer available", 409);

    await connectToDatabase();
    const created = await Appointment.create({
      patient: new mongoose.Types.ObjectId(auth.user.id),
      doctor: new mongoose.Types.ObjectId(doctorId),
      date,
      time,
      type,
      reason,
      ...(attachment ? { attachment: { ...attachment, uploadedAt: new Date() } } : {}),
      fee: doctor.fee,
      status: "Pending",
      slotKey: `${doctorId}_${date}_${time}`,
    });

    const [appointment] = await findAppointments({ _id: created._id });
    const doctorName = doctor.name.startsWith("Dr.") ? doctor.name : `Dr. ${doctor.name}`;

    await Promise.allSettled([
      createNotification({
        userId: doctorId,
        title: "New appointment request",
        message: `${auth.user.name} requested a ${type} visit on ${date} at ${time}.`,
        href: "/dashboard/doctor/appointments",
      }),
      sendNewBookingEmail({
        to: doctor.email,
        doctorName,
        patientName: auth.user.name,
        date,
        time,
        type,
      }),
      sendBookingReceiptEmail({
        to: auth.user.email,
        appointmentId: created._id.toString(),
        patientName: auth.user.name,
        doctorName,
        specialty: doctor.specialty,
        hospital: doctor.hospital,
        date,
        time,
        slotMinutes: doctor.slotMinutes,
        type,
        fee: doctor.fee,
      }),
    ]);

    return ok({ appointment }, 201);
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      return fail("This time slot is no longer available", 409);
    }
    return serverError("Create appointment failed:", error);
  }
}

export async function handleUpdateAppointment(request: NextRequest, id: string) {
  if (!hasValidOrigin(request)) return fail("Invalid request origin", 403);

  const auth = await authorize();
  if (!auth.ok) return auth.response;
  if (!isValidObjectId(id)) return fail("Appointment not found", 404);

  try {
    const parsed = statusSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(firstIssue(parsed.error));
    const { status } = parsed.data;

    await connectToDatabase();
    const appointment = await Appointment.findById(id);
    if (!appointment) return fail("Appointment not found", 404);

    const { user } = auth;
    const ownsAsPatient = appointment.patient.toString() === user.id;
    const ownsAsDoctor = appointment.doctor.toString() === user.id;

    if (!ownsAsPatient && !ownsAsDoctor && user.role !== "admin") {
      return fail("You do not have permission to update this appointment", 403);
    }
    // Patients can only cancel their own appointments.
    if (user.role === "patient" && status !== "Cancelled") {
      return fail("Patients can only cancel appointments", 403);
    }
    if (!TRANSITIONS[appointment.status].includes(status)) {
      return fail(`A ${appointment.status.toLowerCase()} appointment cannot be marked ${status.toLowerCase()}`);
    }

    appointment.status = status;
    if (status === "Cancelled" || status === "Rejected") {
      appointment.slotKey = undefined; // frees the slot
      appointment.cancelledBy = user.role;
    }
    await appointment.save();

    const [updated] = await findAppointments({ _id: appointment._id });

    if (updated) {
      const doctorName = updated.doctor.name.startsWith("Dr.")
        ? updated.doctor.name
        : `Dr. ${updated.doctor.name}`;

      if (status === "Confirmed") {
        await Promise.allSettled([
          createNotification({
            userId: updated.patient.id,
            title: "Appointment confirmed",
            message: `${doctorName} confirmed your ${updated.type} visit on ${updated.date} at ${updated.time}.`,
            href: "/dashboard/patient/appointments",
          }),
          sendAppointmentConfirmedEmail({
            to: updated.patient.email,
            appointmentId: updated.id,
            patientName: updated.patient.name,
            doctorName,
            specialty: updated.doctor.specialty,
            hospital: updated.doctor.hospital,
            date: updated.date,
            time: updated.time,
            slotMinutes: updated.slotMinutes ?? 30,
            type: updated.type,
            fee: updated.fee,
          }),
        ]);
      } else if (status === "Cancelled" || status === "Rejected") {
        const actorLabel =
          user.role === "doctor" ? doctorName : user.role === "patient" ? updated.patient.name : "Admin";
        const notifyDoctor = user.role === "patient";
        const recipient = notifyDoctor ? updated.doctor : updated.patient;
        const href = notifyDoctor ? "/dashboard/doctor/appointments" : "/dashboard/patient/appointments";

        await Promise.allSettled([
          createNotification({
            userId: recipient.id,
            title: "Appointment cancelled",
            message: `Visit on ${updated.date} at ${updated.time} was cancelled by ${actorLabel}.`,
            href,
          }),
          sendAppointmentCancelledEmail({
            to: recipient.email,
            recipientName: recipient.name,
            counterpartName: notifyDoctor ? updated.patient.name : doctorName,
            cancelledBy: actorLabel,
            date: updated.date,
            time: updated.time,
            dashboardHref: href,
          }),
        ]);
      }
    }

    return ok({ appointment: updated });
  } catch (error) {
    return serverError("Update appointment failed:", error);
  }
}

const medicineSchema = z.object({
  name: z.string().trim().min(1, "Medicine name is required").max(120, "Medicine name is too long"),
  dosage: z.string().trim().min(1, "Dosage is required").max(120, "Dosage is too long"),
  duration: z.string().trim().min(1, "Duration is required").max(80, "Duration is too long"),
  instructions: z.string().trim().max(200, "Instructions are too long").optional().default(""),
});

const prescriptionSchema = z.object({
  diagnosis: z.string().trim().min(2, "Enter a diagnosis").max(200, "Diagnosis must be 200 characters or fewer"),
  medicines: z
    .array(medicineSchema)
    .min(1, "Add at least one medicine")
    .max(20, "Maximum 20 medicines per prescription"),
  notes: z.string().trim().max(500, "Notes must be 500 characters or fewer").optional().default(""),
});

export async function handleSavePrescription(request: NextRequest, id: string) {
  if (!hasValidOrigin(request)) return fail("Invalid request origin", 403);

  const auth = await authorize(["doctor"]);
  if (!auth.ok) return auth.response;
  if (!isValidObjectId(id)) return fail("Appointment not found", 404);

  try {
    const parsed = prescriptionSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(firstIssue(parsed.error));

    await connectToDatabase();
    const appointment = await Appointment.findById(id);
    if (!appointment) return fail("Appointment not found", 404);

    if (appointment.doctor.toString() !== auth.user.id) {
      return fail("You can only prescribe for your own appointments", 403);
    }

    if (appointment.status !== "Confirmed" && appointment.status !== "Completed") {
      return fail("Prescriptions can only be added to confirmed or completed appointments");
    }

    appointment.prescription = {
      diagnosis: parsed.data.diagnosis,
      medicines: parsed.data.medicines,
      notes: parsed.data.notes,
      prescribedAt: new Date(),
    };
    await appointment.save();

    const [updated] = await findAppointments({ _id: appointment._id });

    if (updated) {
      const doctorName = updated.doctor.name.startsWith("Dr.")
        ? updated.doctor.name
        : `Dr. ${updated.doctor.name}`;
      await Promise.allSettled([
        createNotification({
          userId: updated.patient.id,
          title: "Digital prescription ready",
          message: `${doctorName} issued your prescription for ${parsed.data.diagnosis}.`,
          href: "/dashboard/patient/appointments",
        }),
        sendPrescriptionIssuedEmail({
          to: updated.patient.email,
          patientName: updated.patient.name,
          doctorName,
          diagnosis: parsed.data.diagnosis,
          medicineCount: parsed.data.medicines.length,
        }),
      ]);
    }

    return ok({ appointment: updated });
  } catch (error) {
    return serverError("Save prescription failed:", error);
  }
}

export async function handleUploadAttachment(request: NextRequest, id: string) {
  if (!hasValidOrigin(request)) return fail("Invalid request origin", 403);

  const auth = await authorize(["patient"]);
  if (!auth.ok) return auth.response;
  if (!isValidObjectId(id)) return fail("Appointment not found", 404);

  try {
    const parsed = attachmentSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(firstIssue(parsed.error));

    await connectToDatabase();
    const appointment = await Appointment.findById(id);
    if (!appointment) return fail("Appointment not found", 404);
    if (appointment.patient.toString() !== auth.user.id) {
      return fail("You can only attach lab reports to your own appointments", 403);
    }

    appointment.attachment = {
      name: parsed.data.name,
      dataUrl: parsed.data.dataUrl,
      uploadedAt: new Date(),
    };
    await appointment.save();

    await createNotification({
      userId: appointment.doctor.toString(),
      title: "Patient attached a lab report",
      message: `${auth.user.name} uploaded "${parsed.data.name}" for ${appointment.date} at ${appointment.time}.`,
      href: "/dashboard/doctor/appointments",
    });

    const [updated] = await findAppointments({ _id: appointment._id });
    return ok({ appointment: updated });
  } catch (error) {
    return serverError("Upload attachment failed:", error);
  }
}

export async function handleGetAttachment(id: string) {
  const auth = await authorize();
  if (!auth.ok) return auth.response;
  if (!isValidObjectId(id)) return fail("Appointment not found", 404);

  try {
    await connectToDatabase();
    const appointment = await Appointment.findById(id)
      .select("patient doctor attachment")
      .lean<{
        patient: { toString(): string };
        doctor: { toString(): string };
        attachment?: { name: string; dataUrl: string; uploadedAt: Date };
      } | null>();

    if (!appointment || !appointment.attachment) {
      return fail("Attachment not found", 404);
    }

    const isAllowed =
      auth.user.role === "admin" ||
      appointment.patient.toString() === auth.user.id ||
      appointment.doctor.toString() === auth.user.id;
    if (!isAllowed) {
      return fail("You do not have permission to view this report", 403);
    }

    const response = ok({
      attachment: {
        name: appointment.attachment.name,
        dataUrl: appointment.attachment.dataUrl,
        uploadedAt: new Date(appointment.attachment.uploadedAt).toISOString(),
      },
    });
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
    return response;
  } catch (error) {
    return serverError("Load attachment failed:", error);
  }
}

const rescheduleSchema = z.object({
  date: z.string().refine(isValidDateString, "Select a valid date"),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Select a time slot"),
  reason: z
    .string()
    .trim()
    .min(3, "Please enter a brief reason for postponing")
    .max(250, "Reason must be 250 characters or fewer"),
});

export async function handleRescheduleAppointment(request: NextRequest, id: string) {
  if (!hasValidOrigin(request)) return fail("Invalid request origin", 403);

  const auth = await authorize(["doctor"]);
  if (!auth.ok) return auth.response;
  if (!isValidObjectId(id)) return fail("Appointment not found", 404);

  try {
    const parsed = rescheduleSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(firstIssue(parsed.error));
    const { date, time, reason } = parsed.data;

    await connectToDatabase();
    const appointment = await Appointment.findById(id);
    if (!appointment) return fail("Appointment not found", 404);

    if (appointment.doctor.toString() !== auth.user.id) {
      return fail("You can only reschedule your own appointments", 403);
    }
    if (appointment.status !== "Pending" && appointment.status !== "Confirmed") {
      return fail(`A ${appointment.status.toLowerCase()} appointment cannot be rescheduled`);
    }
    if (appointment.date === date && appointment.time === time) {
      return fail("Please choose a different date or time slot");
    }

    const doctor = await getDoctor(auth.user.id);
    if (!doctor) return fail("Doctor profile not found", 404);

    const slot = (await getDaySlots(auth.user.id, doctor, date)).find((s) => s.time === time);
    if (!slot) return fail("Selected time is outside your working hours");
    if (!slot.available) return fail("Selected time slot is already booked", 409);

    const fromDate = appointment.date;
    const fromTime = appointment.time;

    appointment.date = date;
    appointment.time = time;
    appointment.slotKey = `${auth.user.id}_${date}_${time}`;
    appointment.rescheduled = {
      fromDate,
      fromTime,
      reason,
      rescheduledAt: new Date(),
    };
    await appointment.save();

    const [updated] = await findAppointments({ _id: appointment._id });
    if (updated) {
      const doctorName = updated.doctor.name.startsWith("Dr.")
        ? updated.doctor.name
        : `Dr. ${updated.doctor.name}`;

      await Promise.allSettled([
        createNotification({
          userId: updated.patient.id,
          title: "Appointment rescheduled",
          message: `${doctorName} moved your visit to ${date} at ${time}. Reason: ${reason}`,
          href: "/dashboard/patient/appointments",
        }),
        sendAppointmentRescheduledEmail({
          to: updated.patient.email,
          appointmentId: updated.id,
          patientName: updated.patient.name,
          doctorName,
          specialty: updated.doctor.specialty,
          hospital: updated.doctor.hospital,
          fromDate,
          fromTime,
          date,
          time,
          slotMinutes: updated.slotMinutes ?? 30,
          type: updated.type,
          fee: updated.fee,
          reason,
        }),
      ]);
    }

    return ok({ appointment: updated });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      return fail("Selected time slot is already booked", 409);
    }
    return serverError("Reschedule appointment failed:", error);
  }
}
