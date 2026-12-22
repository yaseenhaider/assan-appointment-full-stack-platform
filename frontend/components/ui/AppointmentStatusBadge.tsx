"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { cn } from "@/frontend/lib/cn";
import { getAppointmentCountdown } from "@/shared/dates";
import type { AppointmentDTO } from "@/shared/types";

type BadgeAppointment = Pick<AppointmentDTO, "status" | "date" | "time" | "slotMinutes" | "cancelledBy">;

export function AppointmentStatusBadge({
  appointment,
  now: externalNow,
}: {
  appointment: BadgeAppointment;
  now?: Date;
}) {
  const [internalNow, setInternalNow] = useState(() => externalNow ?? new Date());
  const isActive = appointment.status === "Pending" || appointment.status === "Confirmed";

  useEffect(() => {
    if (externalNow || !isActive) return;
    const id = window.setInterval(() => setInternalNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, [externalNow, isActive]);

  const currentNow = externalNow ?? internalNow;

  // 1. Completed
  if (appointment.status === "Completed") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        Successfully Completed
      </span>
    );
  }

  // 2. Cancelled / Rejected (with who cancelled)
  if (appointment.status === "Cancelled" || appointment.status === "Rejected") {
    const by = appointment.cancelledBy ?? (appointment.status === "Rejected" ? "doctor" : undefined);
    const label =
      by === "patient"
        ? "Cancelled by Patient"
        : by === "doctor"
          ? "Cancelled by Doctor"
          : by === "admin"
            ? "Cancelled by Admin"
            : "Cancelled";

    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 ring-1 ring-inset ring-red-600/20">
        <XCircle className="h-3.5 w-3.5 shrink-0" />
        {label}
      </span>
    );
  }

  // 3. Booked / Active -> Live countdown
  const countdown = getAppointmentCountdown(
    appointment.date,
    appointment.time,
    appointment.slotMinutes,
    currentNow
  );

  if (countdown.phase === "live") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-700 ring-1 ring-inset ring-teal-600/20">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-teal-500" />
        {countdown.label}
      </span>
    );
  }

  if (countdown.phase === "ended") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-500/20">
        <Clock className="h-3.5 w-3.5 shrink-0" />
        {countdown.label}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset",
        "bg-blue-50 text-blue-700 ring-blue-600/20"
      )}
    >
      <Clock className="h-3.5 w-3.5 shrink-0" />
      {countdown.label}
    </span>
  );
}
