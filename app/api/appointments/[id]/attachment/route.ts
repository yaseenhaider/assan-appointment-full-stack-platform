import { NextRequest } from "next/server";
import { handleUploadAttachment } from "@/backend/controllers/appointments.controller";

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  return handleUploadAttachment(request, params.id);
}
