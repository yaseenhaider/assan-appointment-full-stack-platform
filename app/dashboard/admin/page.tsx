import Link from "next/link";
import { CalendarDays, ShieldCheck, Stethoscope, UserRound, Users } from "lucide-react";
import { requirePageUser } from "@/backend/lib/auth";
import { getAdminOverview } from "@/backend/services/overview.service";
import { Avatar } from "@/frontend/components/ui/Avatar";
import { RoleBadge, StatusBadge } from "@/frontend/components/ui/Badges";
import { EmptyState } from "@/frontend/components/ui/EmptyState";
import { PageHeader } from "@/frontend/components/ui/PageHeader";
import { StatCard } from "@/frontend/components/ui/StatCard";
import { LineChart } from "@/frontend/components/charts/LineChart";
import { StatusDonut } from "@/frontend/components/charts/StatusDonut";
import { doctorTitle, firstName, formatDate, formatLongDate, formatTime, greeting } from "@/frontend/lib/format";

export default async function AdminOverviewPage() {
  const user = await requirePageUser("admin");
  const overview = await getAdminOverview();

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting()}, ${firstName(user.name)}`}
        description={formatLongDate()}
        action={
          <Link href="/dashboard/admin/users" className="btn btn-primary">
            Manage users
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Total users" value={overview.stats.users} icon={Users} tone="blue" />
        <StatCard label="Doctors" value={overview.stats.doctors} icon={Stethoscope} tone="teal" />
        <StatCard label="Patients" value={overview.stats.patients} icon={UserRound} tone="green" />
        <StatCard label="Appointments" value={overview.stats.appointments} icon={CalendarDays} tone="amber" />
        <StatCard label="Administrators" value={overview.stats.admins} icon={ShieldCheck} tone="violet" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card p-6 lg:col-span-2">
          <h2 className="mb-4 text-base font-semibold text-slate-900">Appointments · Last 14 days</h2>
          <LineChart data={overview.series} />
        </section>

        <section className="card p-6">
          <h2 className="mb-6 text-base font-semibold text-slate-900">Appointment status</h2>
          <StatusDonut breakdown={overview.breakdown} />
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">Recent accounts</h2>
            <Link href="/dashboard/admin/users" className="text-xs font-medium text-blue-600 hover:text-blue-700">
              View all
            </Link>
          </div>

          {overview.recentUsers.length === 0 ? (
            <EmptyState icon={Users} title="No accounts yet" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {overview.recentUsers.map((u) => (
                <li key={u.id} className="flex items-center justify-between gap-4 px-6 py-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={u.name} src={u.avatar} size={36} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{u.name}</p>
                      <p className="truncate text-xs text-slate-500">{u.email}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <RoleBadge role={u.role} />
                    <span className="hidden text-xs text-slate-400 sm:inline">
                      {formatDate(u.createdAt.slice(0, 10))}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">Recent appointments</h2>
            <Link href="/dashboard/admin/appointments" className="text-xs font-medium text-blue-600 hover:text-blue-700">
              View all
            </Link>
          </div>

          {overview.recentAppointments.length === 0 ? (
            <EmptyState icon={CalendarDays} title="No appointments yet" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {overview.recentAppointments.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-4 px-6 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {a.patient.name} <span className="font-normal text-slate-400">with</span> {doctorTitle(a.doctor.name)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDate(a.date)} · {formatTime(a.time)} · {a.doctor.specialty}
                    </p>
                  </div>
                  <StatusBadge status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
