import { NextRequest } from "next/server";
import { handleLogin } from "@/backend/controllers/auth.controller";

export const dynamic = "force-dynamic";

export function POST(request: NextRequest) {
  return handleLogin(request);
}
