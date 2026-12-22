import Link from "next/link";
import { CalendarCheck2, CalendarClock, Clock, UsersRound } from "lucide-react";
import { requirePageUser } from "@/backend/lib/auth";
import { getDoctorProfile } from "@/backend/services/doctor.service";
import { getDoctorOverview } from "@/backend/services/overview.service";
import { PageHeader } from "@/frontend/components/ui/PageHeader";
import { StatCard } from "@/frontend/components/ui/StatCard";
import { LineChart } from "@/frontend/components/charts/LineChart";
import { StatusDonut } from "@/frontend/components/charts/StatusDonut";
import { DoctorAppointmentList } from "@/frontend/components/doctor/DoctorAppointmentList";
import { firstName, greeting } from "@/frontend/lib/format";

export default async function DoctorOverviewPage() {
  const user = await requirePageUser("doctor");
  const [profile, overview] = await Promise.all([
    getDoctorProfile(user.id),
    getDoctorOverview(user.id),
  ]);

  const subtitle = [profile.specialty, profile.hospital].filter(Boolean).join(" · ");

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting()}, Dr. ${firstName(user.name)}`}
        description={subtitle}
        action={
          <div className="flex flex-wrap gap-2.5">
            <Link href="/dashboard/doctor/availability" className="btn btn-secondary">
              Availability
            </Link>
            <Link href="/dashboard/doctor/appointments" className="btn btn-primary">
              All appointments
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Today's schedule" value={overview.stats.today} icon={CalendarClock} tone="blue" />
        <StatCard label="Pending requests" value={overview.stats.pending} icon={Clock} tone="amber" />
        <StatCard label="Patients seen" value={overview.stats.patients} icon={UsersRound} tone="teal" />
        <StatCard label="Completed visits" value={overview.stats.completed} icon={CalendarCheck2} tone="green" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card p-6 lg:col-span-2">
          <h2 className="mb-4 text-base font-semibold text-slate-900">Appointments · Last 14 days</h2>
          <LineChart data={overview.series} />
        </section>

        <section className="card p-6">
          <h2 className="mb-6 text-base font-semibold text-slate-900">Status breakdown</h2>
          <StatusDonut breakdown={overview.breakdown} />
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">Today&apos;s schedule</h2>
            <Link href="/dashboard/doctor/appointments" className="text-xs font-medium text-blue-600 hover:text-blue-700">
              View all
            </Link>
          </div>
          <DoctorAppointmentList
            appointments={overview.todaySchedule}
            emptyTitle="No visits scheduled today"
          />
        </section>

        <section className="card">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">Pending requests</h2>
            <Link href="/dashboard/doctor/appointments" className="text-xs font-medium text-blue-600 hover:text-blue-700">
              View all
            </Link>
          </div>
          <DoctorAppointmentList
            appointments={overview.pending}
            showDate
            emptyTitle="No pending requests"
          />
        </section>
      </div>
    </div>
  );
}
