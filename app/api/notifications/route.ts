import { NextRequest } from "next/server";
import {
  handleListNotifications,
  handleMarkNotificationsRead,
} from "@/backend/controllers/notifications.controller";

export async function GET() {
  return handleListNotifications();
}

export async function PATCH(request: NextRequest) {
  return handleMarkNotificationsRead(request);
}
