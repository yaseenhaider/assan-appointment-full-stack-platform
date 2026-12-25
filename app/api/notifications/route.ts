import { NextRequest } from "next/server";
import {
  handleListNotifications,
  handleMarkNotificationsRead,
} from "@/backend/controllers/notifications.controller";

export const dynamic = "force-dynamic";

export async function GET() {
  return handleListNotifications();
}

export async function PATCH(request: NextRequest) {
  return handleMarkNotificationsRead(request);
}
