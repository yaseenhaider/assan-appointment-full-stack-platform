"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarClock, CalendarDays, FileText, MapPin, Paperclip, ReceiptText, Star, Video } from "lucide-react";
import { Avatar } from "@/frontend/components/ui/Avatar";
import { AppointmentStatusBadge } from "@/frontend/components/ui/AppointmentStatusBadge";
import { AttachmentModal } from "@/frontend/components/dashboard/AttachmentModal";
import { PrescriptionModal } from "@/frontend/components/dashboard/PrescriptionModal";
import { ReceiptModal } from "@/frontend/components/dashboard/ReceiptModal";
import { RescheduleModal } from "@/frontend/components/doctor/RescheduleModal";
import { ReviewModal } from "@/frontend/components/patient/ReviewModal";
import { ConfirmDialog } from "@/frontend/components/ui/Modal";
import { EmptyState } from "@/frontend/components/ui/EmptyState";
import { Notice } from "@/frontend/components/ui/Notice";
import { Spinner } from "@/frontend/components/ui/Spinner";
import { api } from "@/frontend/lib/api";
import { cn } from "@/frontend/lib/cn";
import { doctorTitle, formatCurrency, formatDate, formatTime } from "@/frontend/lib/format";
import { getVideoCallWindow } from "@/shared/dates";
import type { AppointmentDTO, AppointmentStatus, UserRole } from "@/shared/types";

type StatusFilter = "All" | "Upcoming" | "Completed" | "Cancelled";
const STATUS_FILTERS: StatusFilter[] = ["All", "Upcoming", "Completed", "Cancelled"];

function matchesFilter(status: AppointmentStatus, filter: StatusFilter): boolean {
  if (filter === "All") return true;
  if (filter === "Upcoming") return status === "Pending" || status === "Confirmed";
  if (filter === "Completed") return status === "Completed";
  return status === "Cancelled" || status === "Rejected";
}

interface RowAction {
  status: AppointmentStatus;
  label: string;
  primary?: boolean;
}

function actionsFor(appointment: AppointmentDTO, role: UserRole): RowAction[] {
  const isDoctor = role === "doctor";
  if (appointment.status === "Pending") {
    return isDoctor
      ? [
          { status: "Confirmed", label: "Confirm", primary: true },
          { status: "Rejected", label: "Reject" },
        ]
      : [{ status: "Cancelled", label: "Cancel" }];
  }
  if (appointment.status === "Confirmed") {
    return isDoctor
      ? [
          { status: "Completed", label: "Complete", primary: true },
          { status: "Cancelled", label: "Cancel" },
        ]
      : [{ status: "Cancelled", label: "Cancel" }];
  }
  return [];
}

function Person({ name, sub, avatar }: { name: string; sub?: string; avatar?: string }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar name={name} src={avatar} size={36} />
      <div className="min-w-0">
        <p className="truncate font-medium text-slate-900">{name}</p>
        {sub && <p className="truncate text-xs text-slate-500">{sub}</p>}
      </div>
    </div>
  );
}

export function AppointmentTable({
  appointments,
  role,
  filters = true,
  emptyTitle = "No appointments",
  emptyDescription,
  emptyAction,
}: {
  appointments: AppointmentDTO[];
  role: UserRole;
  filters?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<StatusFilter>("All");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<{ appointment: AppointmentDTO; action: RowAction } | null>(null);
  const [rxModal, setRxModal] = useState<{ appointment: AppointmentDTO; mode: "edit" | "view" } | null>(null);
  const [reportAppt, setReportAppt] = useState<AppointmentDTO | null>(null);
  const [reviewAppt, setReviewAppt] = useState<AppointmentDTO | null>(null);
  const [receiptAppt, setReceiptAppt] = useState<AppointmentDTO | null>(null);
  const [rescheduleAppt, setRescheduleAppt] = useState<AppointmentDTO | null>(null);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const visible = appointments.filter((a) => matchesFilter(a.status, filter));
  const countOf = (item: StatusFilter) => appointments.filter((a) => matchesFilter(a.status, item)).length;

  async function update(appointment: AppointmentDTO, status: AppointmentStatus) {
    setBusyId(appointment.id);
    setError("");
    const result = await api(`/api/appointments/${appointment.id}`, { method: "PATCH", body: { status } });
    setBusyId(null);
    setConfirming(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  function run(appointment: AppointmentDTO, action: RowAction) {
    if (action.status === "Cancelled" || action.status === "Rejected") {
      setConfirming({ appointment, action });
    } else {
      void update(appointment, action.status);
    }
  }

  return (
    <div>
      {filters && appointments.length > 0 && (
        <div className="flex flex-wrap gap-2 border-b border-slate-100 px-5 py-4">
          {STATUS_FILTERS.map((item) => {
            const count = countOf(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                  filter === item
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
              >
                {item} <span className={filter === item ? "text-blue-100" : "text-slate-400"}>{count}</span>
              </button>
            );
          })}
        </div>
      )}

      {error && (
        <div className="px-5 pt-4">
          <Notice type="error">{error}</Notice>
        </div>
      )}

      {visible.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={appointments.length === 0 ? emptyTitle : `No ${filter.toLowerCase()} appointments`}
          description={appointments.length === 0 ? emptyDescription : undefined}
          action={appointments.length === 0 ? emptyAction : undefined}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px]">
            <thead className="border-b border-slate-100">
              <tr>
                {role === "admin" ? (
                  <>
                    <th className="th">Patient</th>
                    <th className="th">Doctor</th>
                  </>
                ) : role === "doctor" ? (
                  <th className="th">Patient</th>
                ) : (
                  <th className="th">Doctor</th>
                )}
                <th className="th">Date &amp; time</th>
                <th className="th">{role === "doctor" ? "Reason" : "Visit"}</th>
                <th className="th">Status</th>
                <th className="th text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((a) => {
                const actions = actionsFor(a, role);
                return (
                  <tr key={a.id} className="transition-colors hover:bg-slate-50/60">
                    {role === "patient" && (
                      <td className="td">
                        <Person name={doctorTitle(a.doctor.name)} sub={a.doctor.specialty} avatar={a.doctor.avatar} />
                      </td>
                    )}
                    {role === "doctor" && (
                      <td className="td">
                        <Person name={a.patient.name} sub={a.patient.phone || a.patient.email} avatar={a.patient.avatar} />
                      </td>
                    )}
                    {role === "admin" && (
                      <>
                        <td className="td">
                          <Person name={a.patient.name} sub={a.patient.email} avatar={a.patient.avatar} />
                        </td>
                        <td className="td">
                          <Person name={doctorTitle(a.doctor.name)} sub={a.doctor.specialty} avatar={a.doctor.avatar} />
                        </td>
                      </>
                    )}
                    <td className="td whitespace-nowrap">
                      <p className="font-medium text-slate-900">{formatDate(a.date)}</p>
                      <p className="text-xs text-slate-500">{formatTime(a.time)}</p>
                      {a.rescheduled && (
                        <p
                          title={`Moved from ${formatDate(a.rescheduled.fromDate)} at ${formatTime(a.rescheduled.fromTime)} — ${a.rescheduled.reason}`}
                          className="mt-0.5 max-w-[160px] truncate text-[11px] font-medium text-amber-600"
                        >
                          Rescheduled · {a.rescheduled.reason}
                        </p>
                      )}
                    </td>
                    <td className="td">
                      {role === "doctor" ? (
                        <div className="max-w-[220px]">
                          <p className="truncate">{a.reason || "—"}</p>
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                            {a.type === "Video" ? <Video className="h-3 w-3" /> : <MapPin className="h-3 w-3" />}
                            {a.type}
                          </p>
                        </div>
                      ) : (
                        <div className="whitespace-nowrap">
                          <p className="flex items-center gap-1.5">
                            {a.type === "Video" ? (
                              <Video className="h-3.5 w-3.5 text-slate-400" />
                            ) : (
                              <MapPin className="h-3.5 w-3.5 text-slate-400" />
                            )}
                            {a.type}
                          </p>
                          <p className="text-xs text-slate-500">{formatCurrency(a.fee)}</p>
                        </div>
                      )}
                    </td>
                    <td className="td whitespace-nowrap">
                      <AppointmentStatusBadge appointment={a} now={now} />
                    </td>
                    <td className="td">
                      <div className="flex items-center justify-end gap-2">
                        {a.type === "Video" && a.status === "Confirmed" && role !== "admin" && (() => {
                          const win = getVideoCallWindow(a.date, a.time, a.slotMinutes, now);
                          if (win.state === "expired") return null;
                          return (
                            <Link
                              href={`/dashboard/${role}/call/${a.id}`}
                              className="btn btn-sm bg-brand-teal text-white hover:bg-[#108d78]"
                            >
                              <Video className="h-3.5 w-3.5" />
                              Join call
                            </Link>
                          );
                        })()}
                        {a.status !== "Cancelled" && a.status !== "Rejected" && (
                          <button
                            type="button"
                            onClick={() => setReceiptAppt(a)}
                            className="btn btn-secondary btn-sm"
                            title="View or print booking receipt"
                          >
                            <ReceiptText className="h-3.5 w-3.5" />
                            Receipt
                          </button>
                        )}
                        {role === "doctor" && (a.status === "Pending" || a.status === "Confirmed") && (
                          <button
                            type="button"
                            onClick={() => setRescheduleAppt(a)}
                            className="btn btn-secondary btn-sm"
                          >
                            <CalendarClock className="h-3.5 w-3.5" />
                            Postpone
                          </button>
                        )}
                        {a.attachment && (
                          <button
                            type="button"
                            onClick={() => setReportAppt(a)}
                            className="btn btn-secondary btn-sm"
                          >
                            <Paperclip className="h-3.5 w-3.5" />
                            Report
                          </button>
                        )}
                        {role === "doctor" && (a.status === "Confirmed" || a.status === "Completed") && (
                          <button
                            type="button"
                            onClick={() => setRxModal({ appointment: a, mode: "edit" })}
                            className="btn btn-secondary btn-sm"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            {a.prescription ? "Edit Rx" : "Write Rx"}
                          </button>
                        )}
                        {role !== "doctor" && a.prescription && (
                          <button
                            type="button"
                            onClick={() => setRxModal({ appointment: a, mode: "view" })}
                            className="btn btn-secondary btn-sm text-brand-teal"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            Prescription
                          </button>
                        )}
                        {role === "patient" && a.status === "Completed" && (
                          <button
                            type="button"
                            onClick={() => setReviewAppt(a)}
                            className="btn btn-secondary btn-sm"
                          >
                            <Star
                              className={cn(
                                "h-3.5 w-3.5",
                                a.review ? "fill-amber-400 text-amber-400" : "text-amber-500"
                              )}
                            />
                            {a.review ? `${a.review.rating} ★` : "Rate"}
                          </button>
                        )}
                        {busyId === a.id ? (
                          <Spinner className="h-4 w-4 text-slate-400" />
                        ) : (
                          actions.map((action) => (
                            <button
                              key={action.status}
                              type="button"
                              onClick={() => run(a, action)}
                              className={cn(
                                "btn btn-sm",
                                action.primary
                                  ? "btn-primary"
                                  : action.status === "Cancelled" || action.status === "Rejected"
                                    ? "btn-danger"
                                    : "btn-secondary"
                              )}
                            >
                              {action.label}
                            </button>
                          ))
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={confirming !== null}
        title={confirming?.action.status === "Rejected" ? "Reject appointment" : "Cancel appointment"}
        message={
          confirming
            ? `${formatDate(confirming.appointment.date)} at ${formatTime(confirming.appointment.time)}. This cannot be undone.`
            : ""
        }
        confirmLabel={confirming?.action.status === "Rejected" ? "Reject appointment" : "Cancel appointment"}
        danger
        loading={busyId !== null}
        onConfirm={() => confirming && update(confirming.appointment, confirming.action.status)}
        onClose={() => setConfirming(null)}
      />
      <PrescriptionModal
        appointment={rxModal?.appointment ?? null}
        mode={rxModal?.mode ?? "view"}
        onClose={() => setRxModal(null)}
      />

      <AttachmentModal
        appointmentId={reportAppt?.id ?? null}
        attachment={reportAppt?.attachment ?? null}
        patientName={reportAppt?.patient.name}
        onClose={() => setReportAppt(null)}
      />

      <ReviewModal appointment={reviewAppt} onClose={() => setReviewAppt(null)} />
      <ReceiptModal appointment={receiptAppt} onClose={() => setReceiptAppt(null)} />
      <RescheduleModal appointment={rescheduleAppt} onClose={() => setRescheduleAppt(null)} />
    </div>
  );
}
