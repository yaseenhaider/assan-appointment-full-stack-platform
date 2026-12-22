import { handleMe } from "@/backend/controllers/auth.controller";

export const dynamic = "force-dynamic";

export function GET() {
  return handleMe();
}
