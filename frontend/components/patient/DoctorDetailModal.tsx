"use client";

import { Award, Building2, CalendarDays, Clock, Mail, MapPin, Phone, Star } from "lucide-react";
import { Modal } from "@/frontend/components/ui/Modal";
import { Avatar } from "@/frontend/components/ui/Avatar";
import { doctorTitle, formatCurrency, formatTime } from "@/frontend/lib/format";
import { WEEKDAY_LABELS, WEEKDAY_ORDER } from "@/shared/constants";
import type { DoctorDTO } from "@/shared/types";

export function DoctorDetailModal({
  doctor,
  onClose,
  onBook,
}: {
  doctor: DoctorDTO | null;
  onClose: () => void;
  onBook: (doctor: DoctorDTO) => void;
}) {
  return (
    <Modal open={doctor !== null} onClose={onClose} title="Doctor profile" wide>
      {doctor && (
        <div className="space-y-6">
          {/* Header summary */}
          <div className="flex flex-col gap-4 rounded-xl bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <Avatar name={doctor.name} src={doctor.avatar} size={64} />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-semibold text-slate-900">{doctorTitle(doctor.name)}</h3>
                  {doctor.reviewCount && doctor.reviewCount > 0 && doctor.rating ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-500/20">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {doctor.rating.toFixed(1)} ({doctor.reviewCount} verified)
                    </span>
                  ) : null}
                </div>
                <p className="text-sm font-medium text-blue-600">{doctor.specialty}</p>
                {doctor.city && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    {doctor.city}
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-left sm:text-right">
              <p className="text-xs text-slate-500">Consultation fee</p>
              <p className="text-base font-semibold text-slate-900">{formatCurrency(doctor.fee)}</p>
            </div>
          </div>

          {/* Bio */}
          {doctor.bio && (
            <div className="rounded-xl border border-slate-200/80 bg-white p-4">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Clinical Profile
              </h4>
              <p className="mt-2 text-sm leading-6 text-slate-700">{doctor.bio}</p>
            </div>
          )}

          {/* Clinic & Schedule details */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <Building2 className="h-4 w-4 text-blue-600" />
                Clinic / Address
              </p>
              <p className="mt-1.5 text-sm font-medium text-slate-900">
                {doctor.hospital || "Not specified"}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-4">
              <p className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <Clock className="h-4 w-4 text-brand-teal" />
                Consultation hours
              </p>
              <p className="mt-1.5 text-sm font-medium text-slate-900">
                {formatTime(doctor.startTime)} – {formatTime(doctor.endTime)}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">{doctor.slotMinutes} min per visit</p>
            </div>

            <div className="rounded-xl border border-slate-200 p-4">
              <p className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <Award className="h-4 w-4 text-blue-600" />
                Experience
              </p>
              <p className="mt-1.5 text-sm font-medium text-slate-900">
                {doctor.experience > 0 ? `${doctor.experience} years` : "Not specified"}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-4">
              <p className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <Mail className="h-4 w-4 text-brand-teal" />
                Contact
              </p>
              <p className="mt-1.5 truncate text-sm font-medium text-slate-900">{doctor.email}</p>
              {doctor.phone && (
                <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                  <Phone className="h-3 w-3" />
                  {doctor.phone}
                </p>
              )}
            </div>
          </div>

          {/* Working days */}
          <div>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <CalendarDays className="h-3.5 w-3.5" />
              Working days
            </p>
            <div className="mt-2.5 grid grid-cols-7 gap-2">
              {WEEKDAY_ORDER.map((day) => {
                const open = doctor.workingDays.includes(day);
                return (
                  <div
                    key={day}
                    className={`rounded-lg border py-2 text-center text-xs font-medium ${
                      open
                        ? "border-blue-200 bg-blue-50 text-blue-700"
                        : "border-slate-100 bg-slate-50 text-slate-300"
                    }`}
                  >
                    {WEEKDAY_LABELS[day]}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Verified Patient Reviews */}
          {doctor.recentReviews && doctor.recentReviews.length > 0 && (
            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                Verified patient reviews
              </p>
              <div className="mt-2.5 space-y-2.5">
                {doctor.recentReviews.map((rev) => (
                  <div key={rev.id} className="rounded-xl border border-slate-200/80 bg-white p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">{rev.patientName}</span>
                      <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-600">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {rev.rating}.0
                      </span>
                    </div>
                    {rev.comment && <p className="mt-1 text-xs leading-5 text-slate-600">{rev.comment}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer actions */}
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                onClose();
                onBook(doctor);
              }}
            >
              Book appointment
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
