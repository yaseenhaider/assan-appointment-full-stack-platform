import { NextRequest } from "next/server";
import { handleListUsers } from "@/backend/controllers/admin.controller";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  return handleListUsers(request);
}
