import { NextRequest } from "next/server";
import { handleForgotPassword } from "@/backend/controllers/password.controller";

export const dynamic = "force-dynamic";

export function POST(request: NextRequest) {
  return handleForgotPassword(request);
}
