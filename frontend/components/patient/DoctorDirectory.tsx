"use client";

import { useMemo, useState } from "react";
import { Building2, Search, Star, Stethoscope } from "lucide-react";
import { EmptyState } from "@/frontend/components/ui/EmptyState";
import { Avatar } from "@/frontend/components/ui/Avatar";
import { BookingModal } from "./BookingModal";
import { DoctorDetailModal } from "./DoctorDetailModal";
import { doctorTitle, formatCurrency } from "@/frontend/lib/format";
import { WEEKDAY_LABELS, WEEKDAY_ORDER } from "@/shared/constants";
import type { DoctorDTO } from "@/shared/types";

export function DoctorDirectory({ doctors }: { doctors: DoctorDTO[] }) {
  const [query, setQuery] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [viewing, setViewing] = useState<DoctorDTO | null>(null);
  const [booking, setBooking] = useState<DoctorDTO | null>(null);

  const specialties = useMemo(
    () => Array.from(new Set(doctors.map((d) => d.specialty))).sort(),
    [doctors]
  );

  const visible = doctors.filter((doctor) => {
    const text = `${doctor.name} ${doctor.specialty} ${doctor.hospital} ${doctor.city ?? ""}`.toLowerCase();
    return text.includes(query.trim().toLowerCase()) && (!specialty || doctor.specialty === specialty);
  });

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            className="input pl-10"
            placeholder="Search by name, specialty or hospital"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search doctors"
          />
        </div>
        <select
          className="input sm:w-56"
          value={specialty}
          onChange={(e) => setSpecialty(e.target.value)}
          aria-label="Filter by specialty"
        >
          <option value="">All specialties</option>
          {specialties.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
      </div>

      {visible.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Stethoscope}
            title="No doctors found"
            description="Try a different name or specialty."
          />
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((doctor) => (
            <article
              key={doctor.id}
              onClick={() => setViewing(doctor)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setViewing(doctor);
                }
              }}
              className="card flex cursor-pointer flex-col p-6 transition hover:border-blue-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
            >
              <div className="flex items-start gap-4">
                <Avatar name={doctor.name} src={doctor.avatar} size={52} />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate font-semibold text-slate-900">{doctorTitle(doctor.name)}</h2>
                    {doctor.reviewCount && doctor.reviewCount > 0 && doctor.rating ? (
                      <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-500/20">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {doctor.rating.toFixed(1)}
                        <span className="font-normal text-amber-600/80">({doctor.reviewCount})</span>
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm text-blue-600">{doctor.specialty}</p>
                  {doctor.hospital && (
                    <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-slate-500">
                      <Building2 className="h-3.5 w-3.5 shrink-0" />
                      {doctor.hospital}
                    </p>
                  )}
                </div>
              </div>

              {doctor.bio && <p className="mt-4 line-clamp-2 text-sm text-slate-600">{doctor.bio}</p>}

              <div className="mt-4 flex flex-wrap gap-1.5">
                {WEEKDAY_ORDER.map((day) => (
                  <span
                    key={day}
                    className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                      doctor.workingDays.includes(day)
                        ? "bg-blue-50 text-blue-700"
                        : "bg-slate-50 text-slate-300"
                    }`}
                  >
                    {WEEKDAY_LABELS[day]}
                  </span>
                ))}
              </div>

              <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-5">
                <div>
                  <p className="text-xs text-slate-500">
                    {doctor.experience > 0 ? `${doctor.experience} years experience` : "Consultation fee"}
                  </p>
                  <p className="text-sm font-semibold text-slate-900">{formatCurrency(doctor.fee)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      setViewing(doctor);
                    }}
                  >
                    Details
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      setBooking(doctor);
                    }}
                  >
                    Book
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <DoctorDetailModal
        doctor={viewing}
        onClose={() => setViewing(null)}
        onBook={(doc) => setBooking(doc)}
      />
      <BookingModal doctor={booking} onClose={() => setBooking(null)} />
    </div>
  );
}
