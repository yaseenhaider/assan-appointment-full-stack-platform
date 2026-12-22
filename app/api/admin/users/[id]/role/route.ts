import { NextRequest } from "next/server";
import { handleUpdateUserRole } from "@/backend/controllers/admin.controller";

export const dynamic = "force-dynamic";

export function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  return handleUpdateUserRole(request, params.id);
}
