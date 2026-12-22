import type { FilterQuery } from "mongoose";
import { connectToDatabase } from "../config/mongodb";
import Appointment, { type IAppointment } from "../models/Appointment";
import User, { type IUser } from "../models/User";
import { ensureDoctorProfiles } from "./doctor.service";
import { generateSlots } from "@/shared/slots";
import { minutesNow, todayString, weekdayOf } from "@/shared/dates";
import { toMinutes } from "@/shared/slots";
import { ACTIVE_STATUSES } from "@/shared/constants";
import type { AppointmentDTO, PersonRef, SlotDTO } from "@/shared/types";

function toPerson(user: IUser | undefined): PersonRef {
  return {
    id: user?._id.toString() ?? "",
    name: user?.name ?? "Deleted user",
    email: user?.email ?? "",
    avatar: user?.avatar || undefined,
    phone: user?.phone || undefined,
  };
}

export async function findAppointments(
  filter: FilterQuery<IAppointment>,
  options: { sort?: Record<string, 1 | -1>; limit?: number } = {}
): Promise<AppointmentDTO[]> {
  await connectToDatabase();

  const rows = await Appointment.find({
    $and: [{ patient: { $exists: true }, doctor: { $exists: true } }, filter],
  })
    .sort(options.sort ?? { date: -1, time: -1 })
    .limit(options.limit ?? 0)
    .lean<IAppointment[]>();

  if (rows.length === 0) return [];

  const userIds = Array.from(
    new Set(rows.flatMap((r) => [r.patient.toString(), r.doctor.toString()]))
  );
  const doctorIds = Array.from(new Set(rows.map((r) => r.doctor.toString())));

  const [users, profiles] = await Promise.all([
    User.find({ _id: { $in: userIds } }).select("name email avatar phone").lean<IUser[]>(),
    ensureDoctorProfiles(doctorIds),
  ]);
  const userMap = new Map(users.map((u) => [u._id.toString(), u]));

  return rows.map((row) => {
    const profile = profiles.get(row.doctor.toString());
    return {
      id: row._id.toString(),
      date: row.date,
      time: row.time,
      slotMinutes: profile?.slotMinutes ?? 30,
      type: row.type,
      reason: row.reason,
      status: row.status,
      cancelledBy: row.cancelledBy ?? (row.status === "Rejected" ? "doctor" : undefined),
      prescription: row.prescription
        ? {
            diagnosis: row.prescription.diagnosis,
            medicines: (row.prescription.medicines ?? []).map((m) => ({
              name: m.name,
              dosage: m.dosage,
              duration: m.duration,
              instructions: m.instructions || undefined,
            })),
            notes: row.prescription.notes ?? "",
            prescribedAt: new Date(row.prescription.prescribedAt).toISOString(),
          }
        : undefined,
      fee: row.fee,
      createdAt: row.createdAt.toISOString(),
      patient: toPerson(userMap.get(row.patient.toString())),
      doctor: {
        ...toPerson(userMap.get(row.doctor.toString())),
        specialty: profile?.specialty ?? "General Physician",
        hospital: profile?.hospital ?? "",
      },
    };
  });
}

export const upcomingSort = { date: 1, time: 1 } as const;

/** Bookable time slots for one doctor on one date. */
export async function getDaySlots(
  doctorId: string,
  profile: {
    workingDays: number[];
    startTime: string;
    endTime: string;
    slotMinutes: number;
    acceptingBookings: boolean;
  },
  date: string
): Promise<SlotDTO[]> {
  const today = todayString();
  if (!profile.acceptingBookings || date < today) return [];
  if (!profile.workingDays.includes(weekdayOf(date))) return [];

  await connectToDatabase();
  const booked = await Appointment.find({
    doctor: doctorId,
    date,
    status: { $in: [...ACTIVE_STATUSES, "Completed"] },
  })
    .select("time")
    .lean<{ time: string }[]>();
  const taken = new Set(booked.map((b) => b.time));
  const now = minutesNow();

  return generateSlots(profile.startTime, profile.endTime, profile.slotMinutes).map((time) => ({
    time,
    available: !taken.has(time) && !(date === today && toMinutes(time) <= now),
  }));
}
