"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarClock, FileText, MapPin, Paperclip, Video } from "lucide-react";
import { Avatar } from "@/frontend/components/ui/Avatar";
import { AppointmentStatusBadge } from "@/frontend/components/ui/AppointmentStatusBadge";
import { AttachmentModal } from "@/frontend/components/dashboard/AttachmentModal";
import { PrescriptionModal } from "@/frontend/components/dashboard/PrescriptionModal";
import { RescheduleModal } from "@/frontend/components/doctor/RescheduleModal";
import { EmptyState } from "@/frontend/components/ui/EmptyState";
import { ConfirmDialog } from "@/frontend/components/ui/Modal";
import { Notice } from "@/frontend/components/ui/Notice";
import { Spinner } from "@/frontend/components/ui/Spinner";
import { api } from "@/frontend/lib/api";
import { formatDate, formatTime } from "@/frontend/lib/format";
import { getVideoCallWindow } from "@/shared/dates";
import type { AppointmentDTO, AppointmentStatus } from "@/shared/types";

export function DoctorAppointmentList({
  appointments,
  showDate = false,
  emptyTitle,
}: {
  appointments: AppointmentDTO[];
  showDate?: boolean;
  emptyTitle: string;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<AppointmentDTO | null>(null);
  const [rxAppt, setRxAppt] = useState<AppointmentDTO | null>(null);
  const [reportAppt, setReportAppt] = useState<AppointmentDTO | null>(null);
  const [rescheduleAppt, setRescheduleAppt] = useState<AppointmentDTO | null>(null);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  async function changeStatus(appointment: AppointmentDTO, status: AppointmentStatus) {
    setBusyId(appointment.id);
    setError("");
    const result = await api(`/api/appointments/${appointment.id}`, {
      method: "PATCH",
      body: { status },
    });
    setBusyId(null);
    setRejecting(null);

    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  if (appointments.length === 0) {
    return <EmptyState icon={CalendarClock} title={emptyTitle} />;
  }

  return (
    <div>
      {error && (
        <div className="px-6 pt-4">
          <Notice type="error">{error}</Notice>
        </div>
      )}

      <ul className="divide-y divide-slate-100">
        {appointments.map((a) => (
          <li key={a.id} className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar name={a.patient.name} src={a.patient.avatar} size={38} />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900">{a.patient.name}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                  <span>{showDate ? `${formatDate(a.date)} · ${formatTime(a.time)}` : formatTime(a.time)}</span>
                  <span className="inline-flex items-center gap-1">
                    {a.type === "Video" ? <Video className="h-3 w-3" /> : <MapPin className="h-3 w-3" />}
                    {a.type}
                  </span>
                </p>
                {a.reason && <p className="mt-0.5 truncate text-xs text-slate-400">{a.reason}</p>}
                {a.rescheduled && (
                  <p className="mt-0.5 truncate text-[11px] font-medium text-amber-600">
                    Rescheduled · {a.rescheduled.reason}
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {a.attachment && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setReportAppt(a)}
                >
                  <Paperclip className="h-3.5 w-3.5" />
                  Report
                </button>
              )}
              {busyId === a.id ? (
                <Spinner className="h-4 w-4 text-slate-400" />
              ) : a.status === "Pending" ? (
                <>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => void changeStatus(a, "Confirmed")}
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setRescheduleAppt(a)}
                  >
                    Postpone
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setRejecting(a)}
                  >
                    Reject
                  </button>
                </>
              ) : a.status === "Confirmed" ? (
                <>
                  {a.type === "Video" ? (() => {
                    const win = getVideoCallWindow(a.date, a.time, a.slotMinutes, now);
                    if (win.state !== "expired") {
                      return (
                        <Link
                          href={`/dashboard/doctor/call/${a.id}`}
                          className="btn btn-sm bg-brand-teal text-white hover:bg-[#108d78]"
                        >
                          <Video className="h-3.5 w-3.5" />
                          Join call
                        </Link>
                      );
                    }
                    return <AppointmentStatusBadge appointment={a} now={now} />;
                  })() : (
                    <AppointmentStatusBadge appointment={a} now={now} />
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setRescheduleAppt(a)}
                  >
                    Postpone
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setRxAppt(a)}
                  >
                    <FileText className="h-3.5 w-3.5" />
                    {a.prescription ? "Edit Rx" : "Write Rx"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => void changeStatus(a, "Completed")}
                  >
                    Complete
                  </button>
                </>
              ) : (
                <AppointmentStatusBadge appointment={a} now={now} />
              )}
            </div>
          </li>
        ))}
      </ul>

      <ConfirmDialog
        open={rejecting !== null}
        title="Reject appointment"
        message={
          rejecting
            ? `Reject ${rejecting.patient.name}'s request for ${formatDate(rejecting.date)} at ${formatTime(rejecting.time)}? The time slot will be released.`
            : ""
        }
        confirmLabel="Reject"
        danger
        loading={busyId !== null}
        onConfirm={() => rejecting && void changeStatus(rejecting, "Rejected")}
        onClose={() => setRejecting(null)}
      />
      <PrescriptionModal
        appointment={rxAppt}
        mode="edit"
        onClose={() => setRxAppt(null)}
      />

      <AttachmentModal
        appointmentId={reportAppt?.id ?? null}
        attachment={reportAppt?.attachment ?? null}
        patientName={reportAppt?.patient.name}
        onClose={() => setReportAppt(null)}
      />

      <RescheduleModal
        appointment={rescheduleAppt}
        onClose={() => setRescheduleAppt(null)}
      />
    </div>
  );
}
