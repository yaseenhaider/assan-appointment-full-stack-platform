import { NextRequest } from "next/server";
import {
  handleGetAttachment,
  handleUploadAttachment,
} from "@/backend/controllers/appointments.controller";

export const dynamic = "force-dynamic";

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  return handleGetAttachment(params.id);
}

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  return handleUploadAttachment(request, params.id);
}
