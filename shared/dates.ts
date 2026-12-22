const CLINIC_TIME_ZONE = "Asia/Karachi";

function clinicParts(date: Date = new Date()) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: CLINIC_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const map = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: Number(map.hour === "24" ? "0" : map.hour),
    minute: Number(map.minute),
  };
}

export function toDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayString(): string {
  const { year, month, day } = clinicParts(new Date());
  return `${year}-${month}-${day}`;
}

function parts(date: string): [number, number, number] {
  const [y, m, d] = date.split("-").map(Number);
  return [y, m, d];
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = parts(date);
  return toDateString(new Date(y, m - 1, d + days));
}

export function weekdayOf(date: string): number {
  const [y, m, d] = parts(date);
  return new Date(y, m - 1, d).getDay();
}

export function lastDays(count: number, endDate: string = todayString()): string[] {
  return Array.from({ length: count }, (_, i) => addDays(endDate, i - (count - 1)));
}

export function minutesNow(): number {
  const { hour, minute } = clinicParts(new Date());
  return hour * 60 + minute;
}

export function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = parts(value);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

export const CALL_EARLY_JOIN_MINUTES = 10;
export const CALL_GRACE_MINUTES = 30;

export type VideoCallWindowState = "upcoming" | "open" | "expired";

export interface VideoCallWindow {
  state: VideoCallWindowState;
  startAt: Date;
  opensAt: Date;
  endsAt: Date;
}

/**
 * Computes whether a video consultation can be joined right now.
 * Opens 10 minutes before the scheduled start time and closes after
 * the appointment slot duration plus a 30-minute grace period.
 */
export function getVideoCallWindow(
  date: string,
  time: string,
  slotMinutes = 30,
  now: Date = new Date()
): VideoCallWindow {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  const hh = String(hours).padStart(2, "0");
  const mm = String(minutes).padStart(2, "0");
  const startAt = new Date(`${date}T${hh}:${mm}:00+05:00`);
  const opensAt = new Date(startAt.getTime() - CALL_EARLY_JOIN_MINUTES * 60_000);
  const endsAt = new Date(startAt.getTime() + (slotMinutes + CALL_GRACE_MINUTES) * 60_000);

  const nowMs = now.getTime();
  let state: VideoCallWindowState = "open";
  if (nowMs < opensAt.getTime()) {
    state = "upcoming";
  } else if (nowMs > endsAt.getTime()) {
    state = "expired";
  }

  return { state, startAt, opensAt, endsAt };
}

export interface AppointmentCountdown {
  phase: "upcoming" | "live" | "ended";
  label: string;
}

/**
 * Formats a human-readable live countdown for an active appointment.
 * Shows remaining time before start, "In progress" during the slot + grace window,
 * and "Time ended" once the window has passed.
 */
export function getAppointmentCountdown(
  date: string,
  time: string,
  slotMinutes = 30,
  now: Date = new Date()
): AppointmentCountdown {
  const { startAt, endsAt } = getVideoCallWindow(date, time, slotMinutes, now);
  const nowMs = now.getTime();
  const diffMs = startAt.getTime() - nowMs;

  if (diffMs > 0) {
    const totalMinutes = Math.ceil(diffMs / 60_000);
    const days = Math.floor(totalMinutes / (24 * 60));
    const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
    const minutes = totalMinutes % 60;

    if (days > 0) {
      return { phase: "upcoming", label: hours > 0 ? `${days}d ${hours}h left` : `${days}d left` };
    }
    if (hours > 0) {
      return { phase: "upcoming", label: minutes > 0 ? `${hours}h ${minutes}m left` : `${hours}h left` };
    }
    if (minutes > 1) {
      return { phase: "upcoming", label: `${minutes}m left` };
    }
    return { phase: "upcoming", label: "Starting soon" };
  }

  if (nowMs <= endsAt.getTime()) {
    return { phase: "live", label: "In progress" };
  }

  return { phase: "ended", label: "Time ended" };
}
