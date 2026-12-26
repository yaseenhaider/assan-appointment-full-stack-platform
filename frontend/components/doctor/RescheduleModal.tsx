"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock } from "lucide-react";
import { Modal } from "@/frontend/components/ui/Modal";
import { Notice } from "@/frontend/components/ui/Notice";
import { Spinner } from "@/frontend/components/ui/Spinner";
import { api } from "@/frontend/lib/api";
import { cn } from "@/frontend/lib/cn";
import { formatDate, formatTime } from "@/frontend/lib/format";
import { todayString } from "@/shared/dates";
import type { AppointmentDTO, SlotDTO } from "@/shared/types";

export function RescheduleModal({
  appointment,
  onClose,
}: {
  appointment: AppointmentDTO | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState<SlotDTO[]>([]);
  const [time, setTime] = useState("");
  const [reason, setReason] = useState("");
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!appointment) return;
    const minDate = appointment.date >= todayString() ? appointment.date : todayString();
    setDate(minDate);
    setTime("");
    setReason("");
    setError("");
  }, [appointment]);

  useEffect(() => {
    if (!appointment || !date) return;
    let cancelled = false;
    setLoadingSlots(true);
    setTime("");

    api<{ slots: SlotDTO[] }>(`/api/doctors/${appointment.doctor.id}/slots?date=${date}`).then(
      (res) => {
        if (cancelled) return;
        setLoadingSlots(false);
        setSlots(res.ok ? res.data.slots : []);
      }
    );

    return () => {
      cancelled = true;
    };
  }, [appointment, date]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!appointment || !time) return;

    setSaving(true);
    setError("");
    const res = await api(`/api/appointments/${appointment.id}/reschedule`, {
      method: "PATCH",
      body: { date, time, reason },
    });
    setSaving(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.refresh();
    onClose();
  }

  const available = slots.filter((s) => s.available).length;

  return (
    <Modal
      open={appointment !== null}
      onClose={onClose}
      title="Postpone / Reschedule appointment"
      description={
        appointment
          ? `${appointment.patient.name} · Current slot: ${formatDate(appointment.date)} at ${formatTime(appointment.time)}`
          : undefined
      }
      wide
    >
      {appointment && (
        <form onSubmit={submit} className="space-y-5">
          {error && <Notice type="error">{error}</Notice>}

          <div>
            <label htmlFor="reschedule-date" className="label">
              New date
            </label>
            <input
              id="reschedule-date"
              type="date"
              min={todayString()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="input"
              required
            />
          </div>

          <div>
            <span className="label">Available time slots</span>
            {loadingSlots ? (
              <div className="flex items-center gap-2 py-5 text-sm text-slate-500">
                <Spinner /> Loading available slots...
              </div>
            ) : slots.length === 0 ? (
              <p className="rounded-lg bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">
                You are not scheduled to work on this date. Pick another working day.
              </p>
            ) : available === 0 ? (
              <p className="rounded-lg bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">
                All slots on this date are booked.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {slots.map((slot) => (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={!slot.available}
                    onClick={() => setTime(slot.time)}
                    className={cn(
                      "rounded-lg border px-2 py-2 text-sm font-medium transition-colors",
                      !slot.available &&
                        "cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300 line-through",
                      slot.available && time === slot.time && "border-blue-600 bg-blue-600 text-white",
                      slot.available &&
                        time !== slot.time &&
                        "border-slate-200 text-slate-700 hover:border-blue-300 hover:bg-blue-50"
                    )}
                  >
                    {formatTime(slot.time)}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="reschedule-reason" className="label">
              Reason for postponing
            </label>
            <textarea
              id="reschedule-reason"
              rows={3}
              required
              minLength={3}
              maxLength={250}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Hospital emergency / ward round delay — shifted to next available slot."
              className="input resize-none"
            />
            <p className="mt-1 text-xs text-slate-500">
              The patient will receive an automatic email and in-app notification with the new slot and reason.
            </p>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={!time || saving} className="btn btn-primary">
              {saving ? <Spinner /> : <CalendarClock className="h-4 w-4" />}
              Confirm new slot
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
