import { NextRequest } from "next/server";
import { handleSavePrescription } from "@/backend/controllers/appointments.controller";

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  return handleSavePrescription(request, params.id);
}
