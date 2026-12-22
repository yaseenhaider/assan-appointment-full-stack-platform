import { NextRequest } from "next/server";
import { handleListDoctors } from "@/backend/controllers/doctors.controller";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  return handleListDoctors(request);
}
