import { NextRequest } from "next/server";
import { handleGoogleCallback } from "@/backend/controllers/google.controller";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  return handleGoogleCallback(request);
}
