import { NextRequest } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "../config/mongodb";
import User from "../models/User";
import DoctorProfile from "../models/DoctorProfile";
import { authorize } from "../lib/auth";
import { fail, firstIssue, hasValidOrigin, ok, serverError } from "../lib/http";
import { ensureDoctorProfiles } from "../services/doctor.service";
import { getProfile } from "../services/profile.service";
import { SLOT_OPTIONS } from "@/shared/constants";
import { generateSlots, toMinutes } from "@/shared/slots";

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a valid time");

const avatar = z
  .string()
  .refine(
    (value) =>
      value === "" ||
      /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value),
    "Upload a valid JPG, PNG, or WebP image"
  )
  .refine((value) => value.length <= 550_000, "Image is too large");

const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(80).optional(),
  avatar: avatar.optional(),
  phone: z.string().trim().max(20, "Phone number is too long").optional(),
  gender: z.enum(["", "male", "female", "other"]).optional(),
  dateOfBirth: z
    .string()
    .regex(/^(\d{4}-\d{2}-\d{2})?$/, "Enter a valid date of birth")
    .optional(),
  city: z.string().trim().max(60).optional(),
  specialty: z.string().trim().min(2, "Enter a specialty").max(80).optional(),
  hospital: z.string().trim().max(120).optional(),
  experience: z.number().int().min(0).max(70, "Enter a valid experience").optional(),
  fee: z.number().min(0).max(1000000, "Enter a valid fee").optional(),
  bio: z.string().trim().max(600, "Bio must be 600 characters or fewer").optional(),
  workingDays: z
    .array(z.number().int().min(0).max(6))
    .min(1, "Select at least one working day")
    .optional(),
  startTime: time.optional(),
  endTime: time.optional(),
  slotMinutes: z
    .number()
    .refine((value) => SLOT_OPTIONS.includes(value), "Invalid slot length")
    .optional(),
  acceptingBookings: z.boolean().optional(),
});

function definedOnly<T extends Record<string, unknown>>(object: T): Partial<T> {
  return Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined)) as Partial<T>;
}

export async function handleGetProfile() {
  const auth = await authorize();
  if (!auth.ok) return auth.response;

  try {
    const data = await getProfile(auth.user.id);
    if (!data) return fail("Account not found", 404);
    return ok(data);
  } catch (error) {
    return serverError("Load profile failed:", error);
  }
}

export async function handleUpdateProfile(request: NextRequest) {
  if (!hasValidOrigin(request)) return fail("Invalid request origin", 403);

  const auth = await authorize();
  if (!auth.ok) return auth.response;

  try {
    const parsed = profileSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(firstIssue(parsed.error));

    const { name, avatar: nextAvatar, phone, gender, dateOfBirth, city, ...doctorFields } = parsed.data;
    await connectToDatabase();

    if (auth.user.role === "doctor") {
      const profiles = await ensureDoctorProfiles([auth.user.id]);
      const merged = { ...profiles.get(auth.user.id)!, ...definedOnly(doctorFields) };

      if (toMinutes(merged.startTime) >= toMinutes(merged.endTime)) {
        return fail("End time must be after start time");
      }
      if (generateSlots(merged.startTime, merged.endTime, merged.slotMinutes).length === 0) {
        return fail("Working hours are too short for the selected slot length");
      }

      const update = definedOnly(doctorFields);
      if (update.workingDays) update.workingDays = Array.from(new Set(update.workingDays)).sort();
      await DoctorProfile.updateOne({ user: auth.user.id }, { $set: update });
    }

    await User.updateOne(
      { _id: auth.user.id },
      { $set: definedOnly({ name, avatar: nextAvatar, phone, gender, dateOfBirth, city }) }
    );

    return ok(await getProfile(auth.user.id));
  } catch (error) {
    return serverError("Update profile failed:", error);
  }
}
