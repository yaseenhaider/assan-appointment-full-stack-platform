import { NextRequest } from "next/server";
import { handleChangePassword } from "@/backend/controllers/password.controller";

export const dynamic = "force-dynamic";

export function PATCH(request: NextRequest) {
  return handleChangePassword(request);
}
