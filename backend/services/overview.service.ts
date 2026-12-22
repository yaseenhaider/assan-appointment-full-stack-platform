import { connectToDatabase } from "../config/mongodb";
import Appointment from "../models/Appointment";
import User, { type IUser } from "../models/User";
import { findAppointments } from "./appointment.service";
import { lastDays, todayString } from "@/shared/dates";
import { ACTIVE_STATUSES } from "@/shared/constants";
import type {
  AppointmentDTO,
  AppointmentStatus,
  ChartPoint,
  PersonRef,
  StatusBreakdown,
  UserDTO,
} from "@/shared/types";

function emptyBreakdown(): StatusBreakdown {
  return { Pending: 0, Confirmed: 0, Completed: 0, Rejected: 0, Cancelled: 0 };
}

function breakdownOf(items: { status: AppointmentStatus }[]): StatusBreakdown {
  const result = emptyBreakdown();
  items.forEach((item) => {
    result[item.status] += 1;
  });
  return result;
}

function dailySeries(items: { date: string; status: AppointmentStatus }[], days: number): ChartPoint[] {
  const counts = new Map<string, number>();
  items.forEach((item) => {
    if (item.status !== "Cancelled" && item.status !== "Rejected") {
      counts.set(item.date, (counts.get(item.date) ?? 0) + 1);
    }
  });
  return lastDays(days).map((date) => ({
    label: new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
    value: counts.get(date) ?? 0,
  }));
}

const isUpcoming = (a: AppointmentDTO, today: string) =>
  ACTIVE_STATUSES.includes(a.status) && a.date >= today;

export async function getPatientOverview(userId: string) {
  const all = await findAppointments({ patient: userId });
  const today = todayString();

  const upcoming = all
    .filter((a) => isUpcoming(a, today))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const recent = all.filter((a) => !isUpcoming(a, today)).slice(0, 5);

  return {
    stats: {
      upcoming: upcoming.length,
      completed: all.filter((a) => a.status === "Completed").length,
      cancelled: all.filter((a) => a.status === "Cancelled" || a.status === "Rejected").length,
      doctors: new Set(all.map((a) => a.doctor.id)).size,
    },
    upcoming: upcoming.slice(0, 5),
    recent,
    breakdown: breakdownOf(all),
  };
}

export async function getDoctorOverview(userId: string) {
  const all = await findAppointments({ doctor: userId });
  const today = todayString();

  const todaySchedule = all
    .filter((a) => a.date === today && a.status !== "Cancelled" && a.status !== "Rejected")
    .sort((a, b) => a.time.localeCompare(b.time));
  const pending = all
    .filter((a) => a.status === "Pending" && a.date >= today)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

  return {
    stats: {
      today: todaySchedule.length,
      pending: pending.length,
      patients: new Set(
        all.filter((a) => a.status !== "Cancelled" && a.status !== "Rejected").map((a) => a.patient.id)
      ).size,
      completed: all.filter((a) => a.status === "Completed").length,
    },
    todaySchedule,
    pending: pending.slice(0, 5),
    series: dailySeries(all, 14),
    breakdown: breakdownOf(all),
  };
}

export interface PatientSummary extends PersonRef {
  visits: number;
  lastVisit: string;
}

export async function getDoctorPatients(userId: string): Promise<PatientSummary[]> {
  const all = await findAppointments({ doctor: userId, status: { $nin: ["Cancelled", "Rejected"] } });
  const map = new Map<string, PatientSummary>();

  all.forEach((a) => {
    const current = map.get(a.patient.id);
    if (!current) {
      map.set(a.patient.id, { ...a.patient, visits: 1, lastVisit: a.date });
    } else {
      current.visits += 1;
      if (a.date > current.lastVisit) current.lastVisit = a.date;
    }
  });

  return Array.from(map.values()).sort((a, b) => b.lastVisit.localeCompare(a.lastVisit));
}

export async function getAdminOverview() {
  await connectToDatabase();
  const start = lastDays(14)[0];

  const [users, doctors, patients, admins, appointmentRows, recentUsers, recentAppointments] =
    await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ role: "doctor" }),
      User.countDocuments({ role: "patient" }),
      User.countDocuments({ role: "admin" }),
      Appointment.find({ patient: { $exists: true } })
        .select("date status")
        .lean<{ date: string; status: AppointmentStatus }[]>(),
      User.find({}).sort({ createdAt: -1 }).limit(6).lean<IUser[]>(),
      findAppointments({}, { sort: { createdAt: -1 }, limit: 6 }),
    ]);

  const recentRows = appointmentRows.filter((row) => row.date >= start);

  const recentUserDTOs: UserDTO[] = recentUsers.map((u) => ({
    id: u._id.toString(),
    name: u.name,
    email: u.email,
    role: u.role,
    avatar: u.avatar || undefined,
    createdAt: u.createdAt.toISOString(),
  }));

  return {
    stats: { users, doctors, patients, admins, appointments: appointmentRows.length },
    series: dailySeries(recentRows, 14),
    breakdown: breakdownOf(appointmentRows),
    recentUsers: recentUserDTOs,
    recentAppointments,
  };
}
