import { connectToDatabase } from "../config/mongodb";
import User from "../models/User";
import { findAppointments, upcomingSort } from "./appointment.service";
import { getDoctorProfile } from "./doctor.service";
import { todayString } from "@/shared/dates";
import type { DoctorMonthlyReportDTO } from "@/shared/types";

export function isValidMonthString(value: string): boolean {
  if (!/^\d{4}-\d{2}$/.test(value)) return false;
  const month = Number(value.slice(5, 7));
  return month >= 1 && month <= 12;
}

export function currentMonthString(): string {
  return todayString().slice(0, 7);
}

export async function getDoctorMonthlyReport(
  doctorId: string,
  monthInput?: string
): Promise<DoctorMonthlyReportDTO> {
  const month = monthInput && isValidMonthString(monthInput) ? monthInput : currentMonthString();
  const startDate = `${month}-01`;
  const endDate = `${month}-31`;

  await connectToDatabase();
  const [doctorUser, profile, appointments] = await Promise.all([
    User.findById(doctorId).select("name email").lean<{ name: string; email: string } | null>(),
    getDoctorProfile(doctorId),
    findAppointments(
      { doctor: doctorId, date: { $gte: startDate, $lte: endDate } },
      { sort: upcomingSort }
    ),
  ]);

  const completed = appointments.filter((a) => a.status === "Completed");
  const uniquePatients = new Set(completed.map((a) => a.patient.id)).size;
  const upcoming = appointments.filter((a) => a.status === "Pending" || a.status === "Confirmed").length;
  const cancelled = appointments.filter((a) => a.status === "Cancelled" || a.status === "Rejected").length;
  const videoVisits = completed.filter((a) => a.type === "Video").length;
  const inPersonVisits = completed.filter((a) => a.type === "In-Person").length;
  const revenue = completed.reduce((sum, a) => sum + (a.fee || 0), 0);
  const prescriptionsIssued = appointments.filter((a) => Boolean(a.prescription)).length;

  return {
    month,
    doctor: {
      name: doctorUser?.name ?? "Doctor",
      specialty: profile.specialty,
      hospital: profile.hospital,
      email: doctorUser?.email ?? "",
    },
    summary: {
      totalAppointments: appointments.length,
      patientsChecked: completed.length,
      uniquePatients,
      upcoming,
      cancelled,
      videoVisits,
      inPersonVisits,
      revenue,
      prescriptionsIssued,
    },
    appointments,
  };
}
