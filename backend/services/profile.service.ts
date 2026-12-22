import { connectToDatabase } from "../config/mongodb";
import User, { type IUser } from "../models/User";
import { getDoctorProfile } from "./doctor.service";
import type { DoctorProfileDTO, ProfileDTO } from "@/shared/types";

export async function getProfile(
  userId: string
): Promise<{ profile: ProfileDTO; doctor?: DoctorProfileDTO } | null> {
  await connectToDatabase();
  const user = await User.findById(userId).lean<IUser>();
  if (!user) return null;

  const profile: ProfileDTO = {
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar || undefined,
    phone: user.phone ?? "",
    gender: user.gender ?? "",
    dateOfBirth: user.dateOfBirth ?? "",
    city: user.city ?? "",
  };

  if (user.role === "doctor") {
    return { profile, doctor: await getDoctorProfile(userId) };
  }
  return { profile };
}
