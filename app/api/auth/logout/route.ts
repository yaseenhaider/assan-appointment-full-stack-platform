import { NextRequest } from "next/server";
import { handleLogout } from "@/backend/controllers/auth.controller";

export const dynamic = "force-dynamic";

export function POST(request: NextRequest) {
  return handleLogout(request);
}
