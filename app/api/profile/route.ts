import { NextRequest } from "next/server";
import { handleGetProfile, handleUpdateProfile } from "@/backend/controllers/profile.controller";

export const dynamic = "force-dynamic";

export function GET() {
  return handleGetProfile();
}

export function PATCH(request: NextRequest) {
  return handleUpdateProfile(request);
}
