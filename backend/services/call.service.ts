import crypto from "crypto";
import { isValidObjectId } from "mongoose";
import { findAppointments } from "./appointment.service";
import { getVideoCallWindow } from "@/shared/dates";
import type { AppointmentDTO, SessionUser } from "@/shared/types";

export interface VideoCallSession {
  appointment: AppointmentDTO;
  roomName: string;
  jitsiDomain: string;
  displayName: string;
  endsAt: string;
}

type CallResult =
  | { ok: true; session: VideoCallSession }
  | {
      ok: false;
      reason: "not_found" | "forbidden" | "not_video" | "not_confirmed" | "too_early" | "expired";
    };

function buildRoomName(appointmentId: string): string {
  const secret = process.env.JWT_SECRET || "dev-only-secret-change-before-production-32chars";
  const digest = crypto
    .createHmac("sha256", secret)
    .update(`video-room:${appointmentId}`)
    .digest("hex")
    .slice(0, 20);
  return `assan-consult-${digest}`;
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
  if (callWindow.state === "upcoming") {
    return { ok: false, reason: "too_early" };
  }
  if (callWindow.state === "expired") {
    return { ok: false, reason: "expired" };
  }

  const jitsiDomain = (process.env.NEXT_PUBLIC_JITSI_DOMAIN || "meet.ffmuc.net")
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "");

  return {
    ok: true,
    session: {
      appointment,
      roomName: buildRoomName(appointment.id),
      jitsiDomain,
      displayName: user.role === "doctor" ? `Dr. ${user.name.replace(/^dr\.?\s+/i, "")}` : user.name,
      endsAt: callWindow.endsAt.toISOString(),
    },
  };
}
