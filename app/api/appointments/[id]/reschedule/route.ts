import { NextRequest } from "next/server";
import { handleRescheduleAppointment } from "@/backend/controllers/appointments.controller";

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  return handleRescheduleAppointment(request, params.id);
}
