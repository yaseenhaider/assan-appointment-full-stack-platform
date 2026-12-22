import { connectToDatabase } from "../config/mongodb";
import DoctorProfile, { type IDoctorProfile } from "../models/DoctorProfile";
import User, { type IUser } from "../models/User";
import type { DoctorDTO, DoctorProfileDTO } from "@/shared/types";

export function toProfileDTO(profile: IDoctorProfile): DoctorProfileDTO {
  return {
    specialty: profile.specialty,
    hospital: profile.hospital,
    experience: profile.experience,
    fee: profile.fee,
    bio: profile.bio,
    workingDays: profile.workingDays,
    startTime: profile.startTime,
    endTime: profile.endTime,
    slotMinutes: profile.slotMinutes,
    acceptingBookings: profile.acceptingBookings,
  };
}

/** Makes sure every given doctor user has a DoctorProfile document. */
export async function ensureDoctorProfiles(userIds: string[]): Promise<Map<string, IDoctorProfile>> {
  await connectToDatabase();
  const existing = await DoctorProfile.find({ user: { $in: userIds } }).lean<IDoctorProfile[]>();
  const map = new Map(existing.map((p) => [p.user.toString(), p]));

  const missing = userIds.filter((id) => !map.has(id));
  if (missing.length > 0) {
    await DoctorProfile.insertMany(missing.map((user) => ({ user })), { ordered: false }).catch(
      () => undefined
    );
    const created = await DoctorProfile.find({ user: { $in: missing } }).lean<IDoctorProfile[]>();
    created.forEach((p) => map.set(p.user.toString(), p));
  }

  return map;
}

export async function getDoctorProfile(userId: string): Promise<DoctorProfileDTO> {
  const map = await ensureDoctorProfiles([userId]);
  return toProfileDTO(map.get(userId)!);
}

export async function listDoctors(options: { onlyAccepting?: boolean } = {}): Promise<DoctorDTO[]> {
  await connectToDatabase();
  const users = await User.find({ role: "doctor" })
    .select("name email avatar city phone")
    .sort({ name: 1 })
    .lean<IUser[]>();
  const profiles = await ensureDoctorProfiles(users.map((u) => u._id.toString()));

  return users
    .map((u) => ({
      id: u._id.toString(),
      name: u.name,
      email: u.email,
      avatar: u.avatar || undefined,
      city: u.city || undefined,
      phone: u.phone || undefined,
      ...toProfileDTO(profiles.get(u._id.toString())!),
    }))
    .filter((d) => !options.onlyAccepting || d.acceptingBookings);
}

export async function getDoctor(id: string): Promise<DoctorDTO | null> {
  await connectToDatabase();
  const [user, existingProfile] = await Promise.all([
    User.findOne({ _id: id, role: "doctor" }).select("name email avatar city phone").lean<IUser>(),
    DoctorProfile.findOne({ user: id }).lean<IDoctorProfile>(),
  ]);
  if (!user) return null;
  const profile = existingProfile ? toProfileDTO(existingProfile) : await getDoctorProfile(id);
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    avatar: user.avatar || undefined,
    city: user.city || undefined,
    phone: user.phone || undefined,
    ...profile,
  };
}
