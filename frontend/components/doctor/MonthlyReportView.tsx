"use client";

import { useState } from "react";
import {
  Banknote,
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileBarChart2,
  FileText,
  MapPin,
  Printer,
  UsersRound,
  Video,
} from "lucide-react";
import { Avatar } from "@/frontend/components/ui/Avatar";
import { AppointmentStatusBadge } from "@/frontend/components/ui/AppointmentStatusBadge";
import { EmptyState } from "@/frontend/components/ui/EmptyState";
import { Notice } from "@/frontend/components/ui/Notice";
import { Spinner } from "@/frontend/components/ui/Spinner";
import { StatCard } from "@/frontend/components/ui/StatCard";
import { api } from "@/frontend/lib/api";
import { doctorTitle, formatCurrency, formatDate, formatTime } from "@/frontend/lib/format";
import type { DoctorMonthlyReportDTO } from "@/shared/types";

function formatMonthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function csvCell(value: string | number): string {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function MonthlyReportView({ initialReport }: { initialReport: DoctorMonthlyReportDTO }) {
  const [report, setReport] = useState<DoctorMonthlyReportDTO>(initialReport);
  const [month, setMonth] = useState(initialReport.month);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadMonth(nextMonth: string) {
    setMonth(nextMonth);
    setLoading(true);
    setError("");
    const result = await api<{ report: DoctorMonthlyReportDTO }>(
      `/api/doctor/reports?month=${encodeURIComponent(nextMonth)}`
    );
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setReport(result.data.report);
  }

  function exportCsv() {
    const header = ["Date", "Time", "Patient", "Email", "Visit Type", "Diagnosis / Reason", "Fee (PKR)", "Status"];
    const rows = report.appointments.map((a) => [
      a.date,
      formatTime(a.time),
      a.patient.name,
      a.patient.email,
      a.type,
      a.prescription?.diagnosis || a.reason || "",
      a.fee,
      a.status === "Completed"
        ? "Successfully Completed"
        : a.status === "Cancelled" || a.status === "Rejected"
          ? `Cancelled by ${(a.cancelledBy ?? (a.status === "Rejected" ? "doctor" : "")).toUpperCase() || "USER"}`
          : a.status,
    ]);

    const csv = [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `assan-monthly-report-${report.month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const { summary } = report;

  return (
    <div className="space-y-6">
      {/* Print-only Branded Report Header */}
      <div className="hidden border-b border-slate-200 pb-4 print:block">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-lg font-bold text-slate-900">Assan Appointment — Monthly Clinical Report</p>
            <p className="mt-1 text-sm text-slate-600">
              {doctorTitle(report.doctor.name)} · {report.doctor.specialty}
            </p>
            {report.doctor.hospital && <p className="text-xs text-slate-500">{report.doctor.hospital}</p>}
          </div>
          <div className="text-right text-xs text-slate-500">
            <p className="font-semibold text-slate-900">{formatMonthLabel(report.month)}</p>
            <p>Generated {new Date().toLocaleDateString("en-US", { dateStyle: "medium" })}</p>
          </div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadMonth(shiftMonth(month, -1))}
            className="btn btn-secondary btn-sm"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <input
            type="month"
            value={month}
            disabled={loading}
            onChange={(e) => e.target.value && void loadMonth(e.target.value)}
            aria-label="Select report month"
            className="input w-auto py-1.5 text-sm font-medium"
          />

          <button
            type="button"
            disabled={loading}
            onClick={() => void loadMonth(shiftMonth(month, 1))}
            className="btn btn-secondary btn-sm"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          {loading && <Spinner className="h-4 w-4 text-blue-600" />}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            disabled={report.appointments.length === 0}
            className="btn btn-secondary btn-sm"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button type="button" onClick={() => window.print()} className="btn btn-primary btn-sm">
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {error && <Notice type="error">{error}</Notice>}

      {/* Primary KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Patients checked"
          value={summary.patientsChecked}
          icon={CalendarCheck2}
          tone="green"
        />
        <StatCard
          label="Unique patients"
          value={summary.uniquePatients}
          icon={UsersRound}
          tone="blue"
        />
        <StatCard
          label="Prescriptions issued"
          value={summary.prescriptionsIssued}
          icon={FileText}
          tone="teal"
        />
        <StatCard
          label="Consultation revenue"
          value={formatCurrency(summary.revenue)}
          icon={Banknote}
          tone="amber"
        />
      </div>

      {/* Secondary Breakdown Strip */}
      <div className="card grid grid-cols-2 gap-4 p-5 sm:grid-cols-5">
        <div>
          <p className="text-xs text-slate-500">Total bookings</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">{summary.totalAppointments}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Video checked</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">{summary.videoVisits}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">In-person checked</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">{summary.inPersonVisits}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Upcoming</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">{summary.upcoming}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Cancelled</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">{summary.cancelled}</p>
        </div>
      </div>

      {/* Monthly Patient Visits Table */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Consultations · {formatMonthLabel(report.month)}
          </h2>
          <span className="text-xs text-slate-500">{report.appointments.length} total</span>
        </div>

        {report.appointments.length === 0 ? (
          <EmptyState
            icon={FileBarChart2}
            title={`No appointments in ${formatMonthLabel(report.month)}`}
            description="Select another month above to view past or upcoming consultation reports."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead className="border-b border-slate-100">
                <tr>
                  <th className="th">Date &amp; time</th>
                  <th className="th">Patient</th>
                  <th className="th">Visit</th>
                  <th className="th">Diagnosis / Reason</th>
                  <th className="th">Fee</th>
                  <th className="th">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.appointments.map((a) => (
                  <tr key={a.id} className="transition-colors hover:bg-slate-50/60">
                    <td className="td whitespace-nowrap">
                      <p className="font-medium text-slate-900">{formatDate(a.date)}</p>
                      <p className="text-xs text-slate-500">{formatTime(a.time)}</p>
                    </td>
                    <td className="td">
                      <div className="flex items-center gap-3">
                        <Avatar name={a.patient.name} src={a.patient.avatar} size={34} />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">{a.patient.name}</p>
                          <p className="truncate text-xs text-slate-500">{a.patient.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="td whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                        {a.type === "Video" ? (
                          <Video className="h-3.5 w-3.5 text-brand-teal" />
                        ) : (
                          <MapPin className="h-3.5 w-3.5 text-blue-600" />
                        )}
                        {a.type}
                      </span>
                    </td>
                    <td className="td max-w-[220px]">
                      <p className="truncate font-medium text-slate-900">
                        {a.prescription?.diagnosis || a.reason || "—"}
                      </p>
                      {a.prescription && (
                        <p className="text-xs text-brand-teal">
                          {a.prescription.medicines.length} medicine{a.prescription.medicines.length === 1 ? "" : "s"} prescribed
                        </p>
                      )}
                    </td>
                    <td className="td whitespace-nowrap font-medium text-slate-900">
                      {formatCurrency(a.fee)}
                    </td>
                    <td className="td whitespace-nowrap">
                      <AppointmentStatusBadge appointment={a} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
