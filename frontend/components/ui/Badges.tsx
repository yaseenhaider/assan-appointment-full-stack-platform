import { cn } from "@/frontend/lib/cn";
import type { AppointmentStatus, UserRole } from "@/shared/types";

const STATUS_STYLES: Record<AppointmentStatus, { badge: string; dot: string }> = {
  Pending: { badge: "bg-amber-50 text-amber-700 ring-amber-600/20", dot: "bg-amber-500" },
  Confirmed: { badge: "bg-blue-50 text-blue-700 ring-blue-600/20", dot: "bg-blue-500" },
  Completed: { badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", dot: "bg-emerald-500" },
  Rejected: { badge: "bg-red-50 text-red-700 ring-red-600/20", dot: "bg-red-500" },
  Cancelled: { badge: "bg-slate-100 text-slate-600 ring-slate-500/20", dot: "bg-slate-400" },
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset",
        style.badge
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} />
      {status}
    </span>
  );
}

const ROLE_STYLES: Record<UserRole, string> = {
  admin: "bg-violet-50 text-violet-700 ring-violet-600/20",
  doctor: "bg-blue-50 text-blue-700 ring-blue-600/20",
  patient: "bg-teal-50 text-teal-700 ring-teal-600/20",
};

export function RoleBadge({ role }: { role: UserRole }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium capitalize ring-1 ring-inset",
        ROLE_STYLES[role]
      )}
    >
      {role}
    </span>
  );
}
