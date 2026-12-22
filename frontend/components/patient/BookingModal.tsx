"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Video } from "lucide-react";
import { Modal } from "@/frontend/components/ui/Modal";
import { Avatar } from "@/frontend/components/ui/Avatar";
import { Notice } from "@/frontend/components/ui/Notice";
import { Spinner } from "@/frontend/components/ui/Spinner";
import { api } from "@/frontend/lib/api";
import { cn } from "@/frontend/lib/cn";
import { doctorTitle, formatCurrency, formatTime } from "@/frontend/lib/format";
import { addDays, todayString, weekdayOf } from "@/shared/dates";
import type { AppointmentType, DoctorDTO, SlotDTO } from "@/shared/types";

function firstWorkingDate(doctor: DoctorDTO): string {
  const today = todayString();
  for (let i = 0; i < 14; i++) {
    const date = addDays(today, i);
    if (doctor.workingDays.includes(weekdayOf(date))) return date;
  }
  return today;
}

export function BookingModal({ doctor, onClose }: { doctor: DoctorDTO | null; onClose: () => void }) {
  const router = useRouter();
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState<SlotDTO[]>([]);
  const [time, setTime] = useState("");
  const [type, setType] = useState<AppointmentType>("In-Person");
  const [reason, setReason] = useState("");
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!doctor) return;
    setDate(firstWorkingDate(doctor));
    setTime("");
    setType("In-Person");
    setReason("");
    setError("");
  }, [doctor]);

  useEffect(() => {
    if (!doctor || !date) return;
    let cancelled = false;
    setLoadingSlots(true);
    setTime("");

    api<{ slots: SlotDTO[] }>(`/api/doctors/${doctor.id}/slots?date=${date}`).then((result) => {
      if (cancelled) return;
      setLoadingSlots(false);
      setSlots(result.ok ? result.data.slots : []);
    });

    return () => {
      cancelled = true;
    };
  }, [doctor, date]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!doctor || !time) return;

    setSubmitting(true);
    setError("");
    const result = await api("/api/appointments", {
      method: "POST",
      body: { doctorId: doctor.id, date, time, type, reason },
    });
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }
    onClose();
    router.push("/dashboard/patient/appointments");
    router.refresh();
  }

  const available = slots.filter((slot) => slot.available).length;

  return (
    <Modal
      open={doctor !== null}
      onClose={onClose}
      title="Book appointment"
      description={doctor ? `${doctorTitle(doctor.name)} · ${doctor.specialty}` : undefined}
      wide
    >
      {doctor && (
        <form onSubmit={submit} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="date">Date</label>
              <input
                id="date"
                type="date"
                className="input"
                min={todayString()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
            <div>
              <span className="label">Visit type</span>
              <div className="grid grid-cols-2 gap-2">
                {(["In-Person", "Video"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setType(option)}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors",
                      type === option
                        ? "border-blue-600 bg-blue-50 text-blue-700"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    {option === "Video" ? <Video className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
                    {option}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <span className="label">Available time</span>
            {loadingSlots ? (
              <div className="flex items-center gap-2 py-6 text-sm text-slate-500">
                <Spinner /> Loading time slots
              </div>
            ) : slots.length === 0 ? (
              <p className="rounded-lg bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
                {doctor.name.split(" ")[0]} is not available on this date. Choose another day.
              </p>
            ) : available === 0 ? (
              <p className="rounded-lg bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
                All time slots are booked for this date.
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
                      !slot.available && "cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300 line-through",
                      slot.available && time === slot.time && "border-blue-600 bg-blue-600 text-white",
                      slot.available && time !== slot.time && "border-slate-200 text-slate-700 hover:border-blue-300 hover:bg-blue-50"
                    )}
                  >
                    {formatTime(slot.time)}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="label" htmlFor="reason">Reason for visit (optional)</label>
            <textarea
              id="reason"
              rows={3}
              maxLength={300}
              className="input resize-none"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>

          {error && <Notice type="error">{error}</Notice>}

          <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-5">
            <p className="text-sm text-slate-500">
              Fee <span className="font-semibold text-slate-900">{formatCurrency(doctor.fee)}</span>
            </p>
            <div className="flex gap-3">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Close
              </button>
              <button type="submit" className="btn btn-primary" disabled={!time || submitting}>
                {submitting && <Spinner />}
                Request appointment
              </button>
            </div>
          </div>
        </form>
      )}
    </Modal>
  );
}

export function DoctorAvatar({ doctor, size = 48 }: { doctor: DoctorDTO; size?: number }) {
  return <Avatar name={doctor.name} src={doctor.avatar} size={size} />;
}
