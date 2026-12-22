import { NextRequest } from "next/server";
import {
  handleCreateAppointment,
  handleListAppointments,
} from "@/backend/controllers/appointments.controller";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  return handleListAppointments(request);
}

export function POST(request: NextRequest) {
  return handleCreateAppointment(request);
}
