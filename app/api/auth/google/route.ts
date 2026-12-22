import { NextRequest } from "next/server";
import { handleGoogleStart } from "@/backend/controllers/google.controller";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  return handleGoogleStart(request);
}
