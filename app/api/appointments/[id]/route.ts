import { NextRequest } from "next/server";
import { handleUpdateAppointment } from "@/backend/controllers/appointments.controller";

export const dynamic = "force-dynamic";

export function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  return handleUpdateAppointment(request, params.id);
}
