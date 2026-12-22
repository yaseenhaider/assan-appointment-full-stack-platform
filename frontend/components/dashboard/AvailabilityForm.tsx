"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Notice } from "@/frontend/components/ui/Notice";
import { Spinner } from "@/frontend/components/ui/Spinner";
import { api } from "@/frontend/lib/api";
import { cn } from "@/frontend/lib/cn";
import { SLOT_OPTIONS, WEEKDAY_LABELS, WEEKDAY_ORDER } from "@/shared/constants";
import { generateSlots, toMinutes } from "@/shared/slots";
import type { DoctorProfileDTO } from "@/shared/types";

export function AvailabilityForm({ doctor }: { doctor: DoctorProfileDTO }) {
  const router = useRouter();
  const [days, setDays] = useState<number[]>(doctor.workingDays);
  const [startTime, setStartTime] = useState(doctor.startTime);
  const [endTime, setEndTime] = useState(doctor.endTime);
  const [slotMinutes, setSlotMinutes] = useState(doctor.slotMinutes);
  const [accepting, setAccepting] = useState(doctor.acceptingBookings);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const validRange = toMinutes(startTime) < toMinutes(endTime);
  const slotCount = validRange ? generateSlots(startTime, endTime, slotMinutes).length : 0;

  const toggleDay = (day: number) =>
    setDays((current) => (current.includes(day) ? current.filter((d) => d !== day) : [...current, day]));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);

    const result = await api("/api/profile", {
      method: "PATCH",
      body: { workingDays: days, startTime, endTime, slotMinutes, acceptingBookings: accepting },
    });
    setSaving(false);

    if (!result.ok) {
      setMessage({ type: "error", text: result.error });
      return;
    }
    setMessage({ type: "success", text: "Availability updated" });
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <section className="card p-6">
        <h2 className="text-base font-semibold text-slate-900">Working days</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {WEEKDAY_ORDER.map((day) => {
            const selected = days.includes(day);
            return (
              <button
                key={day}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleDay(day)}
                className={cn(
                  "h-11 w-16 rounded-lg border text-sm font-medium transition-colors",
                  selected
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                )}
              >
                {WEEKDAY_LABELS[day]}
              </button>
            );
          })}
        </div>
      </section>

      <section className="card p-6">
        <h2 className="text-base font-semibold text-slate-900">Working hours</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="start">Start time</label>
            <input id="start" type="time" className="input" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="end">End time</label>
            <input id="end" type="time" className="input" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="slot">Appointment length</label>
            <select id="slot" className="input" value={slotMinutes} onChange={(e) => setSlotMinutes(Number(e.target.value))}>
              {SLOT_OPTIONS.map((minutes) => (
                <option key={minutes} value={minutes}>{minutes} minutes</option>
              ))}
            </select>
          </div>
        </div>
        <p className="mt-4 text-sm text-slate-500">
          {validRange ? `${slotCount} appointment slots per working day` : "End time must be after start time"}
        </p>
      </section>

      <section className="card flex items-center justify-between gap-4 p-6">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Accepting bookings</h2>
          <p className="mt-1 text-sm text-slate-500">When off, patients cannot book new appointments with you.</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={accepting}
          aria-label="Accepting bookings"
          onClick={() => setAccepting((value) => !value)}
          className={cn(
            "relative h-6 w-11 shrink-0 rounded-full transition-colors",
            accepting ? "bg-blue-600" : "bg-slate-300"
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all",
              accepting ? "left-[22px]" : "left-0.5"
            )}
          />
        </button>
      </section>

      {message && <Notice type={message.type}>{message.text}</Notice>}

      <div className="flex justify-end">
        <button type="submit" className="btn btn-primary" disabled={saving || !validRange || days.length === 0}>
          {saving && <Spinner />}
          Save availability
        </button>
      </div>
    </form>
  );
}
