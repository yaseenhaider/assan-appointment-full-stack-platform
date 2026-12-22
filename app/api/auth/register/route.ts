import { NextRequest } from "next/server";
import { handleRegister } from "@/backend/controllers/auth.controller";

export const dynamic = "force-dynamic";

export function POST(request: NextRequest) {
  return handleRegister(request);
}
