import { NextRequest } from "next/server";
import { handleResetPassword } from "@/backend/controllers/password.controller";

export const dynamic = "force-dynamic";

export function POST(request: NextRequest) {
  return handleResetPassword(request);
}
