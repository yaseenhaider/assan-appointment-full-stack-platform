import { NextRequest } from "next/server";
import { z } from "zod";
import { authorize } from "../lib/auth";
import { fail, hasValidOrigin, ok, serverError } from "../lib/http";
import { listNotifications, markNotificationsRead } from "../services/notification.service";

const markReadSchema = z.object({
  id: z.string().optional(),
});

export async function handleListNotifications() {
  const auth = await authorize();
  if (!auth.ok) return auth.response;

  try {
    const data = await listNotifications(auth.user.id);
    const response = ok(data);
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
    return response;
  } catch (error) {
    return serverError("List notifications failed:", error);
  }
}

export async function handleMarkNotificationsRead(request: NextRequest) {
  if (!hasValidOrigin(request)) return fail("Invalid request origin", 403);

  const auth = await authorize();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const parsed = markReadSchema.safeParse(body);
    await markNotificationsRead(auth.user.id, parsed.success ? parsed.data.id : undefined);
    return ok({ success: true });
  } catch (error) {
    return serverError("Mark notifications read failed:", error);
  }
}
