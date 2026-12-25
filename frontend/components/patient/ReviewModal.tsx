"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { Modal } from "@/frontend/components/ui/Modal";
import { Notice } from "@/frontend/components/ui/Notice";
import { Spinner } from "@/frontend/components/ui/Spinner";
import { api } from "@/frontend/lib/api";
import { doctorTitle, formatDate } from "@/frontend/lib/format";
import type { AppointmentDTO } from "@/shared/types";

export function ReviewModal({
  appointment,
  onClose,
}: {
  appointment: AppointmentDTO | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const [rating, setRating] = useState(5);
  const [hovered, setHovered] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!appointment) return;
    setRating(appointment.review?.rating ?? 5);
    setComment(appointment.review?.comment ?? "");
    setHovered(null);
    setError("");
  }, [appointment]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!appointment) return;
    setSaving(true);
    setError("");
    const res = await api(`/api/appointments/${appointment.id}/review`, {
      method: "POST",
      body: { rating, comment },
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.refresh();
    onClose();
  }

  const displayRating = hovered ?? rating;

  return (
    <Modal
      open={appointment !== null}
      onClose={onClose}
      title={appointment?.review ? "Update your review" : "Rate your consultation"}
      description={
        appointment
          ? `${doctorTitle(appointment.doctor.name)} · ${formatDate(appointment.date)}`
          : undefined
      }
    >
      {appointment && (
        <form onSubmit={submit} className="space-y-5">
          {error && <Notice type="error">{error}</Notice>}

          <div>
            <span className="label">Your rating</span>
            <div className="flex items-center gap-1.5" onMouseLeave={() => setHovered(null)}>
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onMouseEnter={() => setHovered(value)}
                  onClick={() => setRating(value)}
                  aria-label={`Rate ${value} out of 5`}
                  className="rounded-lg p-1 transition-transform hover:scale-110"
                >
                  <Star
                    className={`h-7 w-7 ${
                      value <= displayRating
                        ? "fill-amber-400 text-amber-400"
                        : "text-slate-300 dark:text-slate-600"
                    }`}
                  />
                </button>
              ))}
              <span className="ml-2 text-sm font-semibold text-slate-700">{displayRating} / 5</span>
            </div>
          </div>

          <div>
            <label htmlFor="review-comment" className="label">
              Feedback <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="review-comment"
              rows={3}
              maxLength={400}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your experience with the consultation..."
              className="input resize-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-1">
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving && <Spinner />}
              Submit review
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
