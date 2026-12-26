"use client";

import { Building2, CalendarDays, Clock, MapPin, Printer, ReceiptText, Video } from "lucide-react";
import { Modal } from "@/frontend/components/ui/Modal";
import { doctorTitle, formatCurrency, formatDate, formatTime } from "@/frontend/lib/format";
import type { AppointmentDTO } from "@/shared/types";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function receiptCode(id: string): string {
  return `ASN-${id.slice(-6).toUpperCase()}`;
}

function printAppointmentReceipt(a: AppointmentDTO) {
  const token = receiptCode(a.id);
  const win = window.open("", "_blank", "width=800,height=880");
  if (!win) return;

  const visitLabel = a.type === "In-Person" ? "In-Person Clinic Visit" : "Online Video Consultation";
  const slotMins = a.slotMinutes ?? 30;
  const rescheduledBlock = a.rescheduled
    ? `<div style="background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:12px 14px;margin-bottom:18px;font-size:13px;color:#92400e;">
         <strong>Rescheduled:</strong> Previously ${escapeHtml(formatDate(a.rescheduled.fromDate))} at ${escapeHtml(formatTime(a.rescheduled.fromTime))} — ${escapeHtml(a.rescheduled.reason)}
       </div>`
    : "";

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Appointment Receipt — ${escapeHtml(token)}</title>
  <style>
    body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; color: #0f172a; margin: 0; padding: 32px; background: #fff; }
    .sheet { max-width: 680px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 12px; padding: 28px 32px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #2563eb; padding-bottom: 16px; margin-bottom: 20px; }
    .brand { font-size: 20px; font-weight: 700; color: #0f3d91; }
    .sub { font-size: 12px; color: #64748b; margin-top: 2px; }
    .token { font-family: monospace; font-size: 16px; font-weight: 700; color: #1d4ed8; background: #eff6ff; padding: 6px 12px; border-radius: 8px; border: 1px solid #bfdbfe; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; margin-bottom: 20px; }
    td { padding: 11px 12px; border-bottom: 1px solid #e2e8f0; }
    td.k { color: #64748b; width: 38%; }
    td.v { font-weight: 600; color: #0f172a; }
    .note { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 14px; font-size: 12px; color: #475569; }
    .footer { margin-top: 24px; padding-top: 12px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; font-size: 11px; color: #64748b; }
    @media print { body { padding: 0; } .sheet { border: none; padding: 0; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div>
        <div class="brand">Assan Appointment</div>
        <div class="sub">Official Online Booking Receipt</div>
      </div>
      <div class="token">${escapeHtml(token)}</div>
    </div>

    ${rescheduledBlock}

    <table>
      <tr><td class="k">Patient Name</td><td class="v">${escapeHtml(a.patient.name)}</td></tr>
      <tr><td class="k">Patient Email</td><td class="v">${escapeHtml(a.patient.email)}</td></tr>
      <tr><td class="k">Doctor</td><td class="v">${escapeHtml(doctorTitle(a.doctor.name))} (${escapeHtml(a.doctor.specialty)})</td></tr>
      ${a.doctor.hospital ? `<tr><td class="k">Clinic / Hospital</td><td class="v">${escapeHtml(a.doctor.hospital)}</td></tr>` : ""}
      <tr><td class="k">Appointment Date</td><td class="v">${escapeHtml(formatDate(a.date))}</td></tr>
      <tr><td class="k">Time Slot</td><td class="v">${escapeHtml(formatTime(a.time))} (${slotMins} min slot)</td></tr>
      <tr><td class="k">Visit Type</td><td class="v">${escapeHtml(visitLabel)}</td></tr>
      <tr><td class="k">Consultation Fee</td><td class="v">${escapeHtml(formatCurrency(a.fee))}</td></tr>
      <tr><td class="k">Status</td><td class="v">${escapeHtml(a.status)}</td></tr>
    </table>

    <div class="note">
      ${
        a.type === "In-Person"
          ? `<strong>Physical Visit Instructions:</strong> Please arrive 10 minutes before your scheduled slot and show Token <strong>${escapeHtml(token)}</strong> at the clinic reception desk.`
          : `<strong>Video Consultation Instructions:</strong> Sign in to Assan Appointment and click <strong>Join call</strong> from your Appointments page.`
      }
    </div>

    <div class="footer">
      <span>Booked on ${escapeHtml(new Date(a.createdAt).toLocaleDateString("en-US", { dateStyle: "medium" }))}</span>
      <span>Assan Appointment · Digital Receipt</span>
    </div>
  </div>
  <script>window.onload = function () { window.print(); };</script>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}

export function ReceiptModal({
  appointment,
  onClose,
}: {
  appointment: AppointmentDTO | null;
  onClose: () => void;
}) {
  if (!appointment) return null;
  const token = receiptCode(appointment.id);
  const slotMins = appointment.slotMinutes ?? 30;

  return (
    <Modal open={Boolean(appointment)} onClose={onClose} title="Appointment Receipt" wide>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-blue-50/80 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
              <ReceiptText className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-blue-700">
                Booking Token / Receipt No.
              </p>
              <p className="font-mono text-base font-bold text-slate-900">{token}</p>
            </div>
          </div>
          <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-blue-700 ring-1 ring-inset ring-blue-200">
            {appointment.status}
          </span>
        </div>

        {appointment.rescheduled && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-800">
            <p className="font-semibold">
              Postponed from {formatDate(appointment.rescheduled.fromDate)} at{" "}
              {formatTime(appointment.rescheduled.fromTime)}
            </p>
            <p className="mt-1">Reason: {appointment.rescheduled.reason}</p>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-3.5">
            <p className="text-xs text-slate-500">Patient</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">{appointment.patient.name}</p>
            <p className="text-xs text-slate-500">{appointment.patient.email}</p>
          </div>

          <div className="rounded-xl border border-slate-200 p-3.5">
            <p className="text-xs text-slate-500">Doctor</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {doctorTitle(appointment.doctor.name)}
            </p>
            <p className="text-xs text-blue-600">{appointment.doctor.specialty}</p>
          </div>

          <div className="rounded-xl border border-slate-200 p-3.5">
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              <CalendarDays className="h-3.5 w-3.5 text-blue-600" />
              Date &amp; Time Slot
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {formatDate(appointment.date)} · {formatTime(appointment.time)}
            </p>
            <p className="flex items-center gap-1 text-xs text-slate-500">
              <Clock className="h-3 w-3" />
              {slotMins} min slot
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-3.5">
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              {appointment.type === "Video" ? (
                <Video className="h-3.5 w-3.5 text-brand-teal" />
              ) : (
                <MapPin className="h-3.5 w-3.5 text-blue-600" />
              )}
              Visit Type &amp; Fee
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {appointment.type === "In-Person" ? "In-Person Clinic Visit" : "Video Consultation"}
            </p>
            <p className="text-xs font-medium text-slate-600">
              Fee: {formatCurrency(appointment.fee)}
            </p>
          </div>
        </div>

        {appointment.doctor.hospital && (
          <div className="rounded-xl border border-slate-200 p-3.5">
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              <Building2 className="h-3.5 w-3.5 text-brand-teal" />
              Clinic / Hospital Address
            </p>
            <p className="mt-1 text-sm font-medium text-slate-900">{appointment.doctor.hospital}</p>
          </div>
        )}

        {appointment.type === "In-Person" && (
          <p className="rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-600">
            Show Token <strong className="font-mono text-slate-900">{token}</strong> (or your
            emailed receipt) at the clinic reception desk when visiting physically.
          </p>
        )}

        <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
          <button type="button" onClick={onClose} className="btn btn-secondary">
            Close
          </button>
          <button
            type="button"
            onClick={() => printAppointmentReceipt(appointment)}
            className="btn btn-primary"
          >
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </button>
        </div>
      </div>
    </Modal>
  );
}
