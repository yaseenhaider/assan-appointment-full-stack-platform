import { NextRequest } from "next/server";
import { isValidObjectId } from "mongoose";
import { authorize } from "../lib/auth";
import { fail, ok, serverError } from "../lib/http";
import { getDoctor, listDoctors } from "../services/doctor.service";
import { getDaySlots } from "../services/appointment.service";
import { isValidDateString } from "@/shared/dates";

export async function handleListDoctors(request: NextRequest) {
  const auth = await authorize();
  if (!auth.ok) return auth.response;

  try {
    const query = request.nextUrl.searchParams.get("q")?.trim().toLowerCase() ?? "";
    const specialty = request.nextUrl.searchParams.get("specialty")?.trim().toLowerCase() ?? "";

    const doctors = (await listDoctors({ onlyAccepting: true })).filter((doctor) => {
      const matchesQuery =
        !query ||
        doctor.name.toLowerCase().includes(query) ||
        doctor.specialty.toLowerCase().includes(query) ||
        doctor.hospital.toLowerCase().includes(query);
      const matchesSpecialty = !specialty || doctor.specialty.toLowerCase() === specialty;
      return matchesQuery && matchesSpecialty;
    });

    return ok({ doctors });
  } catch (error) {
    return serverError("List doctors failed:", error);
  }
}

export async function handleGetSlots(request: NextRequest, doctorId: string) {
  const auth = await authorize();
  if (!auth.ok) return auth.response;

  const date = request.nextUrl.searchParams.get("date") ?? "";
  if (!isValidDateString(date)) return fail("Select a valid date");
  if (!isValidObjectId(doctorId)) return fail("Doctor not found", 404);

  try {
    const doctor = await getDoctor(doctorId);
    if (!doctor) return fail("Doctor not found", 404);
    return ok({ slots: await getDaySlots(doctorId, doctor, date) });
  } catch (error) {
    return serverError("Load slots failed:", error);
  }
}
