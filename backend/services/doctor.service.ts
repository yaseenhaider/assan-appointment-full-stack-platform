import { connectToDatabase } from "../config/mongodb";
import DoctorProfile, { type IDoctorProfile } from "../models/DoctorProfile";
import Review, { type IReview } from "../models/Review";
import User, { type IUser } from "../models/User";
import type { DoctorDTO, DoctorProfileDTO, ReviewDTO } from "@/shared/types";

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

async function loadDoctorReviewsMap(
  doctorIds: string[]
): Promise<Map<string, { rating: number; reviewCount: number; recentReviews: ReviewDTO[] }>> {
  const map = new Map<string, { rating: number; reviewCount: number; recentReviews: ReviewDTO[] }>();
  if (doctorIds.length === 0) return map;

  const reviews = await Review.find({ doctor: { $in: doctorIds } })
    .sort({ createdAt: -1 })
    .lean<IReview[]>();
  if (reviews.length === 0) return map;

  const patientIds = Array.from(new Set(reviews.map((r) => r.patient.toString())));
  const patients = await User.find({ _id: { $in: patientIds } })
    .select("name")
    .lean<{ _id: { toString(): string }; name: string }[]>();
  const patientMap = new Map(patients.map((p) => [p._id.toString(), p.name]));

  const grouped = new Map<string, IReview[]>();
  for (const r of reviews) {
    const key = r.doctor.toString();
    const list = grouped.get(key) ?? [];
    list.push(r);
    grouped.set(key, list);
  }

  for (const [docId, list] of grouped.entries()) {
    const avg = list.reduce((sum, r) => sum + r.rating, 0) / list.length;
    map.set(docId, {
      rating: Math.round(avg * 10) / 10,
      reviewCount: list.length,
      recentReviews: list.slice(0, 5).map((r) => ({
        id: r._id.toString(),
        rating: r.rating,
        comment: r.comment,
        patientName: patientMap.get(r.patient.toString()) ?? "Verified Patient",
        createdAt: new Date(r.createdAt).toISOString(),
      })),
    });
  }

  return map;
}

export async function listDoctors(options: { onlyAccepting?: boolean } = {}): Promise<DoctorDTO[]> {
  await connectToDatabase();
  const users = await User.find({ role: "doctor" })
    .select("name email avatar city phone")
    .sort({ name: 1 })
    .lean<IUser[]>();
  const doctorIds = users.map((u) => u._id.toString());
  const [profiles, reviewsMap] = await Promise.all([
    ensureDoctorProfiles(doctorIds),
    loadDoctorReviewsMap(doctorIds),
  ]);

  return users
    .map((u) => {
      const id = u._id.toString();
      const reviewInfo = reviewsMap.get(id);
      return {
        id,
        name: u.name,
        email: u.email,
        avatar: u.avatar || undefined,
        city: u.city || undefined,
        phone: u.phone || undefined,
        ...toProfileDTO(profiles.get(id)!),
        ...(reviewInfo ?? {}),
      };
    })
    .filter((d) => !options.onlyAccepting || d.acceptingBookings);
}

export async function getDoctor(id: string): Promise<DoctorDTO | null> {
  await connectToDatabase();
  const [user, existingProfile, reviewsMap] = await Promise.all([
    User.findOne({ _id: id, role: "doctor" }).select("name email avatar city phone").lean<IUser>(),
    DoctorProfile.findOne({ user: id }).lean<IDoctorProfile>(),
    loadDoctorReviewsMap([id]),
  ]);
  if (!user) return null;
  const profile = existingProfile ? toProfileDTO(existingProfile) : await getDoctorProfile(id);
  const reviewInfo = reviewsMap.get(id);
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    avatar: user.avatar || undefined,
    city: user.city || undefined,
    phone: user.phone || undefined,
    ...profile,
    ...(reviewInfo ?? {}),
  };
}
