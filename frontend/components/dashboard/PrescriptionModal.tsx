"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { FileText, Pill, Plus, Printer, Trash2 } from "lucide-react";
import { Modal } from "@/frontend/components/ui/Modal";
import { Notice } from "@/frontend/components/ui/Notice";
import { Spinner } from "@/frontend/components/ui/Spinner";
import { api } from "@/frontend/lib/api";
import { doctorTitle, formatDate, formatTime } from "@/frontend/lib/format";
import type { AppointmentDTO, MedicineItem } from "@/shared/types";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function printPrescriptionSlip(appointment: AppointmentDTO) {
  const rx = appointment.prescription;
  if (!rx) return;

  const win = window.open("", "_blank", "width=840,height=920");
  if (!win) return;

  const rows = rx.medicines
    .map(
      (m, i) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#475569;">${i + 1}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0f172a;">${escapeHtml(m.name)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#334155;">${escapeHtml(m.dosage)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#334155;">${escapeHtml(m.duration)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#475569;">${escapeHtml(m.instructions || "—")}</td>
      </tr>`
    )
    .join("");

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Prescription — ${escapeHtml(appointment.patient.name)}</title>
  <style>
    body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; color: #0f172a; margin: 0; padding: 32px; background: #fff; }
    .sheet { max-width: 760px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 32px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #2563eb; padding-bottom: 18px; margin-bottom: 22px; }
    .brand { font-size: 20px; font-weight: 700; color: #1d4ed8; }
    .sub { font-size: 12px; color: #64748b; margin-top: 2px; }
    .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; background: #f8fafc; border-radius: 8px; padding: 14px 16px; margin-bottom: 22px; font-size: 13px; }
    .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; margin-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 10px; }
    th { text-align: left; padding: 10px 12px; background: #f1f5f9; font-size: 11px; text-transform: uppercase; color: #475569; border-bottom: 1px solid #cbd5e1; }
    .notes { margin-top: 20px; padding: 14px 16px; border-left: 3px solid #14a38b; background: #f0fdfa; font-size: 13px; border-radius: 4px; }
    .footer { margin-top: 32px; padding-top: 14px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; font-size: 11px; color: #64748b; }
    @media print { body { padding: 0; } .sheet { border: none; padding: 0; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div>
        <div class="brand">Assan Appointment</div>
        <div class="sub">Digital Medical Prescription (Rx)</div>
      </div>
      <div style="text-align:right;">
        <div style="font-weight:700;font-size:15px;">${escapeHtml(doctorTitle(appointment.doctor.name))}</div>
        <div class="sub">${escapeHtml(appointment.doctor.specialty)}</div>
        ${appointment.doctor.hospital ? `<div class="sub">${escapeHtml(appointment.doctor.hospital)}</div>` : ""}
      </div>
    </div>

    <div class="meta">
      <div>
        <div class="label">Patient</div>
        <div style="font-weight:600;">${escapeHtml(appointment.patient.name)}</div>
        <div class="sub">${escapeHtml(appointment.patient.email)}</div>
      </div>
      <div>
        <div class="label">Consultation</div>
        <div style="font-weight:600;">${escapeHtml(formatDate(appointment.date))} · ${escapeHtml(formatTime(appointment.time))}</div>
        <div class="sub">${escapeHtml(appointment.type)} Visit</div>
      </div>
    </div>

    <div style="margin-bottom:18px;">
      <div class="label">Diagnosis</div>
      <div style="font-size:15px;font-weight:600;color:#0f172a;">${escapeHtml(rx.diagnosis)}</div>
    </div>

    <div>
      <div class="label">Prescribed Medicines (Rx)</div>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Medicine</th>
            <th>Dosage</th>
            <th>Duration</th>
            <th>Instructions</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>

    ${
      rx.notes
        ? `<div class="notes"><div class="label" style="color:#0f766e;">Doctor's Advice</div><div>${escapeHtml(rx.notes)}</div></div>`
        : ""
    }

    <div class="footer">
      <span>Prescribed on ${escapeHtml(new Date(rx.prescribedAt).toLocaleDateString("en-US", { dateStyle: "medium" }))}</span>
      <span>Assan Appointment · Digital e-Prescription</span>
    </div>
  </div>
  <script>window.onload = function () { window.print(); };</script>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}

const EMPTY_MED: MedicineItem = { name: "", dosage: "", duration: "", instructions: "" };

export function PrescriptionModal({
  appointment,
  mode,
  onClose,
  onSaved,
}: {
  appointment: AppointmentDTO | null;
  mode: "edit" | "view";
  onClose: () => void;
  onSaved?: (updated: AppointmentDTO) => void;
}) {
  const router = useRouter();
  const [diagnosis, setDiagnosis] = useState("");
  const [medicines, setMedicines] = useState<MedicineItem[]>([{ ...EMPTY_MED }]);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!appointment) return;
    setError("");
    if (appointment.prescription) {
      setDiagnosis(appointment.prescription.diagnosis);
      setMedicines(
        appointment.prescription.medicines.length > 0
          ? appointment.prescription.medicines.map((m) => ({
              name: m.name,
              dosage: m.dosage,
              duration: m.duration,
              instructions: m.instructions ?? "",
            }))
          : [{ ...EMPTY_MED }]
      );
      setNotes(appointment.prescription.notes);
    } else {
      setDiagnosis("");
      setMedicines([{ ...EMPTY_MED }]);
      setNotes("");
    }
  }, [appointment]);

  if (!appointment) return null;

  function updateMed(index: number, field: keyof MedicineItem, value: string) {
    setMedicines((prev) => prev.map((m, i) => (i === index ? { ...m, [field]: value } : m)));
  }

  function addMed() {
    if (medicines.length >= 20) return;
    setMedicines((prev) => [...prev, { ...EMPTY_MED }]);
  }

  function removeMed(index: number) {
    if (medicines.length <= 1) return;
    setMedicines((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!appointment) return;

    setSaving(true);
    setError("");
    const result = await api<{ appointment: AppointmentDTO }>(
      `/api/appointments/${appointment.id}/prescription`,
      {
        method: "PUT",
        body: { diagnosis, medicines, notes },
      }
    );
    setSaving(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    onSaved?.(result.data.appointment);
    router.refresh();
    onClose();
  }

  return (
    <Modal
      open={Boolean(appointment)}
      onClose={onClose}
      title={mode === "edit" ? "Digital Prescription (Rx)" : "Medical Prescription"}
      wide
    >
      {mode === "view" && appointment.prescription ? (
        <div className="space-y-5">
          {/* Header summary */}
          <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl bg-slate-50 p-4 text-sm">
            <div>
              <p className="font-semibold text-slate-900">{doctorTitle(appointment.doctor.name)}</p>
              <p className="text-xs text-slate-500">{appointment.doctor.specialty}</p>
              {appointment.doctor.hospital && (
                <p className="text-xs text-slate-500">{appointment.doctor.hospital}</p>
              )}
            </div>
            <div className="text-right">
              <p className="font-medium text-slate-900">{appointment.patient.name}</p>
              <p className="text-xs text-slate-500">
                {formatDate(appointment.date)} · {formatTime(appointment.time)}
              </p>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Diagnosis</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {appointment.prescription.diagnosis}
            </p>
          </div>

          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-500">
              <Pill className="h-3.5 w-3.5 text-brand-teal" />
              Prescribed Medicines
            </p>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 bg-slate-50">
                  <tr>
                    <th className="px-3.5 py-2.5 text-left text-xs font-medium text-slate-500">Medicine</th>
                    <th className="px-3.5 py-2.5 text-left text-xs font-medium text-slate-500">Dosage</th>
                    <th className="px-3.5 py-2.5 text-left text-xs font-medium text-slate-500">Duration</th>
                    <th className="px-3.5 py-2.5 text-left text-xs font-medium text-slate-500">Instructions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {appointment.prescription.medicines.map((med, i) => (
                    <tr key={`${med.name}-${i}`}>
                      <td className="px-3.5 py-2.5 font-medium text-slate-900">{med.name}</td>
                      <td className="px-3.5 py-2.5 text-slate-600">{med.dosage}</td>
                      <td className="px-3.5 py-2.5 text-slate-600">{med.duration}</td>
                      <td className="px-3.5 py-2.5 text-slate-500">{med.instructions || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {appointment.prescription.notes && (
            <div className="rounded-xl border border-teal-100 bg-teal-50/70 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-brand-teal">Doctor&apos;s Advice</p>
              <p className="mt-1 text-sm text-slate-700">{appointment.prescription.notes}</p>
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Close
            </button>
            <button
              type="button"
              onClick={() => printPrescriptionSlip(appointment)}
              className="btn btn-primary"
            >
              <Printer className="h-4 w-4" />
              Print / Save PDF
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-600">
            <span>
              Patient: <strong className="text-slate-900">{appointment.patient.name}</strong>
            </span>
            <span>
              {formatDate(appointment.date)} · {formatTime(appointment.time)}
            </span>
          </div>

          {error && <Notice type="error">{error}</Notice>}

          <div>
            <label htmlFor="rx-diagnosis" className="label">
              Diagnosis
            </label>
            <input
              id="rx-diagnosis"
              type="text"
              required
              maxLength={200}
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              placeholder="e.g., Seasonal Viral Fever"
              className="input"
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="label mb-0">Medicines</label>
              <button
                type="button"
                onClick={addMed}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Add medicine
              </button>
            </div>

            <div className="max-h-64 space-y-3 overflow-y-auto pr-1">
              {medicines.map((med, idx) => (
                <div
                  key={idx}
                  className="grid gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-12"
                >
                  <div className="sm:col-span-4">
                    <input
                      type="text"
                      required
                      placeholder="Medicine name (e.g. Panadol 500mg)"
                      value={med.name}
                      onChange={(e) => updateMed(idx, "name", e.target.value)}
                      className="input py-2 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      type="text"
                      required
                      placeholder="Dosage (e.g. 1+0+1)"
                      value={med.dosage}
                      onChange={(e) => updateMed(idx, "dosage", e.target.value)}
                      className="input py-2 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      required
                      placeholder="5 days"
                      value={med.duration}
                      onChange={(e) => updateMed(idx, "duration", e.target.value)}
                      className="input py-2 text-xs"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 sm:col-span-3">
                    <input
                      type="text"
                      placeholder="After meal"
                      value={med.instructions ?? ""}
                      onChange={(e) => updateMed(idx, "instructions", e.target.value)}
                      className="input py-2 text-xs"
                    />
                    {medicines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeMed(idx)}
                        aria-label="Remove medicine"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="rx-notes" className="label">
              Advice / Instructions <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="rx-notes"
              rows={3}
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Drink plenty of fluids, take rest, follow up in 5 days."
              className="input resize-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
            {appointment.prescription ? (
              <button
                type="button"
                onClick={() => printPrescriptionSlip(appointment)}
                className="btn btn-secondary btn-sm"
              >
                <Printer className="h-3.5 w-3.5" />
                Print current Rx
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2.5">
              <button type="button" onClick={onClose} className="btn btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn btn-primary">
                {saving ? <Spinner /> : <FileText className="h-4 w-4" />}
                Save prescription
              </button>
            </div>
          </div>
        </form>
      )}
    </Modal>
  );
}
