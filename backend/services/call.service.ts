import crypto from "crypto";
import { isValidObjectId } from "mongoose";
import { findAppointments } from "./appointment.service";
import { getVideoCallWindow } from "@/shared/dates";
import type { AppointmentDTO, SessionUser } from "@/shared/types";

export interface VideoCallSession {
  provider: "daily" | "jitsi";
  appointment: AppointmentDTO;
  roomName: string;
  embedUrl?: string;
  jitsiDomain: string;
  displayName: string;
  endsAt: string;
}

type CallResult =
  | { ok: true; session: VideoCallSession }
  | {
      ok: false;
      reason:
        | "not_found"
        | "forbidden"
        | "not_video"
        | "not_confirmed"
        | "too_early"
        | "expired"
        | "provider_error";
    };

function buildRoomName(appointmentId: string): string {
  const secret = process.env.JWT_SECRET || "dev-only-secret-change-before-production-32chars";
  const digest = crypto
    .createHmac("sha256", secret)
    .update(`video-room:${appointmentId}`)
    .digest("hex")
    .slice(0, 20);
  return `assan-${digest}`;
}

async function createOrGetDailyEmbedUrl(params: {
  roomName: string;
  displayName: string;
  isOwner: boolean;
  expUnix: number;
}): Promise<string | null> {
  const apiKey = process.env.DAILY_API_KEY?.trim();
  if (!apiKey) return null;

  const headers = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };

  // Ensure expiry is at least 10 minutes in the future so Daily accepts room/token creation
  const safeExp = Math.max(params.expUnix, Math.floor(Date.now() / 1000) + 600);

  // 1. Check if the private room already exists for this appointment
  let roomUrl: string | undefined;
  const getRes = await fetch(`https://api.daily.co/v1/rooms/${params.roomName}`, {
    method: "GET",
    headers,
    cache: "no-store",
  });

  if (getRes.ok) {
    const existing = (await getRes.json()) as { url?: string };
    roomUrl = existing.url;
  } else if (getRes.status === 404) {
    // 2. Create a private room that auto-expires when the consultation window ends
    const createRes = await fetch("https://api.daily.co/v1/rooms", {
      method: "POST",
      headers,
      body: JSON.stringify({
        name: params.roomName,
        privacy: "private",
        properties: {
          exp: safeExp,
          eject_at_room_exp: true,
          enable_prejoin_ui: false,
          enable_chat: true,
          enable_screenshare: true,
          enable_network_ui: true,
        },
      }),
      cache: "no-store",
    });

    if (!createRes.ok) {
      console.error("Daily room creation failed:", createRes.status, await createRes.text());
      return null;
    }
    const created = (await createRes.json()) as { url?: string };
    roomUrl = created.url;
  } else {
    console.error("Daily room lookup failed:", getRes.status, await getRes.text());
    return null;
  }

  if (!roomUrl) return null;

  // 3. Issue a scoped meeting token for this verified participant
  const tokenRes = await fetch("https://api.daily.co/v1/meeting-tokens", {
    method: "POST",
    headers,
    body: JSON.stringify({
      properties: {
        room_name: params.roomName,
        user_name: params.displayName,
        is_owner: params.isOwner,
        exp: safeExp,
        eject_at_token_exp: true,
      },
    }),
    cache: "no-store",
  });

  if (!tokenRes.ok) {
    console.error("Daily token creation failed:", tokenRes.status, await tokenRes.text());
    return null;
  }

  const { token } = (await tokenRes.json()) as { token?: string };
  if (!token) return null;

  return `${roomUrl}?t=${encodeURIComponent(token)}`;
}

export async function getVideoCallSession(
  appointmentId: string,
  user: SessionUser
): Promise<CallResult> {
  if (!isValidObjectId(appointmentId)) {
    return { ok: false, reason: "not_found" };
  }

  const [appointment] = await findAppointments({ _id: appointmentId });
  if (!appointment) {
    return { ok: false, reason: "not_found" };
  }

  const isParticipant =
    appointment.patient.id === user.id || appointment.doctor.id === user.id;
  if (!isParticipant) {
    return { ok: false, reason: "forbidden" };
  }

  if (appointment.type !== "Video") {
    return { ok: false, reason: "not_video" };
  }

  if (appointment.status !== "Confirmed") {
    return { ok: false, reason: "not_confirmed" };
  }

  const callWindow = getVideoCallWindow(appointment.date, appointment.time, appointment.slotMinutes);
  if (callWindow.state === "expired") {
    return { ok: false, reason: "expired" };
  }

  const roomName = buildRoomName(appointment.id);
  const displayName =
    user.role === "doctor" ? `Dr. ${user.name.replace(/^dr\.?\s+/i, "")}` : user.name;
  const jitsiDomain = (process.env.NEXT_PUBLIC_JITSI_DOMAIN || "meet.ffmuc.net")
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "");

  // Prefer Daily.co embedded private rooms when DAILY_API_KEY is configured
  if (process.env.DAILY_API_KEY?.trim()) {
    try {
      const embedUrl = await createOrGetDailyEmbedUrl({
        roomName,
        displayName,
        isOwner: user.role === "doctor",
        expUnix: Math.floor(callWindow.endsAt.getTime() / 1000),
      });
      if (embedUrl) {
        return {
          ok: true,
          session: {
            provider: "daily",
            appointment,
            roomName,
            embedUrl,
            jitsiDomain,
            displayName,
            endsAt: callWindow.endsAt.toISOString(),
          },
        };
      }
    } catch (error) {
      console.error("Daily session error:", error);
    }
  }

  return {
    ok: true,
    session: {
      provider: "jitsi",
      appointment,
      roomName,
      jitsiDomain,
      displayName,
      endsAt: callWindow.endsAt.toISOString(),
    },
  };
}
