import { NextRequest } from "next/server";
import { handleGetSlots } from "@/backend/controllers/doctors.controller";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest, { params }: { params: { id: string } }) {
  return handleGetSlots(request, params.id);
}
