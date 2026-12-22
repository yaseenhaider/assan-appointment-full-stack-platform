import Link from "next/link";
import { CalendarCheck2, CalendarDays, CalendarX2, Clock, MapPin, Stethoscope, Video } from "lucide-react";
import { requirePageUser } from "@/backend/lib/auth";
import { getPatientOverview } from "@/backend/services/overview.service";
import { getVideoCallWindow } from "@/shared/dates";
import { Avatar } from "@/frontend/components/ui/Avatar";
import { AppointmentStatusBadge } from "@/frontend/components/ui/AppointmentStatusBadge";
import { EmptyState } from "@/frontend/components/ui/EmptyState";
import { PageHeader } from "@/frontend/components/ui/PageHeader";
import { StatCard } from "@/frontend/components/ui/StatCard";
import { StatusDonut } from "@/frontend/components/charts/StatusDonut";
import { AppointmentTable } from "@/frontend/components/dashboard/AppointmentTable";
import { doctorTitle, firstName, formatDate, formatLongDate, formatTime, greeting } from "@/frontend/lib/format";

export default async function PatientOverviewPage() {
  const user = await requirePageUser("patient");
  const { stats, upcoming, recent, breakdown } = await getPatientOverview(user.id);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting()}, ${firstName(user.name)}`}
        description={formatLongDate()}
        action={
          <Link href="/dashboard/patient/doctors" className="btn btn-primary">
            Book appointment
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Upcoming" value={stats.upcoming} icon={CalendarDays} tone="blue" />
        <StatCard label="Completed" value={stats.completed} icon={CalendarCheck2} tone="green" />
        <StatCard label="Doctors consulted" value={stats.doctors} icon={Stethoscope} tone="teal" />
        <StatCard label="Cancelled" value={stats.cancelled} icon={CalendarX2} tone="amber" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">Upcoming appointments</h2>
            <Link href="/dashboard/patient/appointments" className="text-xs font-medium text-blue-600 hover:text-blue-700">
              View all
            </Link>
          </div>

          {upcoming.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="No upcoming appointments"
              action={
                <Link href="/dashboard/patient/doctors" className="btn btn-primary btn-sm">
                  Find doctors
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {upcoming.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
                  <div className="flex items-center gap-3">
                    <Avatar name={a.doctor.name} src={a.doctor.avatar} size={40} />
                    <div>
                      <p className="text-sm font-medium text-slate-900">{doctorTitle(a.doctor.name)}</p>
                      <p className="text-xs text-slate-500">{a.doctor.specialty}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-sm">
                    <div className="text-right">
                      <p className="font-medium text-slate-900">{formatDate(a.date)}</p>
                      <p className="flex items-center justify-end gap-1 text-xs text-slate-500">
                        {a.type === "Video" ? <Video className="h-3 w-3" /> : <MapPin className="h-3 w-3" />}
                        {formatTime(a.time)} · {a.type}
                      </p>
                    </div>
                    <AppointmentStatusBadge appointment={a} />
                    {a.type === "Video" && a.status === "Confirmed" && (() => {
                      const win = getVideoCallWindow(a.date, a.time, a.slotMinutes);
                      if (win.state === "open") {
                        return (
                          <Link
                            href={`/dashboard/patient/call/${a.id}`}
                            className="btn btn-sm bg-brand-teal text-white hover:bg-[#108d78]"
                          >
                            <Video className="h-3.5 w-3.5" />
                            Join call
                          </Link>
                        );
                      }
                      if (win.state === "upcoming") {
                        return (
                          <span
                            title={`Call opens 10 minutes before ${formatTime(a.time)}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-500"
                          >
                            <Clock className="h-3.5 w-3.5" />
                            Opens 10m before
                          </span>
                        );
                      }
                      return null;
                    })()}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-6">
          <h2 className="mb-6 text-base font-semibold text-slate-900">Visit summary</h2>
          <StatusDonut breakdown={breakdown} />
        </section>
      </div>

      <section className="card overflow-hidden">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Recent history</h2>
        </div>
        <AppointmentTable
          appointments={recent}
          role="patient"
          filters={false}
          emptyTitle="No past visits yet"
        />
      </section>
    </div>
  );
}
