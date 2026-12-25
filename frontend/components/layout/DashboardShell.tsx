"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarDays,
  Clock,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  Menu,
  Stethoscope,
  UserRound,
  Users,
  UsersRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { Logo } from "@/frontend/components/ui/Logo";
import { Avatar } from "@/frontend/components/ui/Avatar";
import { Spinner } from "@/frontend/components/ui/Spinner";
import { NotificationBell } from "@/frontend/components/ui/NotificationBell";
import { ThemeToggle } from "@/frontend/components/ui/ThemeToggle";
import { api } from "@/frontend/lib/api";
import { cn } from "@/frontend/lib/cn";
import { roleLabel } from "@/frontend/lib/format";
import type { NavIcon, NavItem } from "@/frontend/lib/navigation";
import type { SessionUser } from "@/shared/types";

const ICONS: Record<NavIcon, LucideIcon> = {
  dashboard: LayoutDashboard,
  doctors: Stethoscope,
  calendar: CalendarDays,
  clock: Clock,
  patients: UsersRound,
  reports: FileBarChart2,
  users: Users,
  profile: UserRound,
};

export function DashboardShell({
  user,
  nav,
  children,
}: {
  user: SessionUser;
  nav: NavItem[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const root = nav[0].href;
  const isActive = (href: string) => (href === root ? pathname === href : pathname.startsWith(href));
  const current = nav.find((item) => isActive(item.href)) ?? nav[0];

  async function signOut() {
    setSigningOut(true);
    await api("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:translate-x-0 print:hidden",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <Logo href={root} />
          <button
            type="button"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Dashboard">
          {nav.map((item) => {
            const Icon = ICONS[item.icon];
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                )}
              >
                <Icon className={cn("h-[18px] w-[18px]", active ? "text-blue-600" : "text-slate-400")} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-3">
          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-60"
          >
            {signingOut ? <Spinner /> : <LogOut className="h-[18px] w-[18px] text-slate-400" />}
            Sign out
          </button>
        </div>
      </aside>

      <div className="lg:pl-64 print:pl-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/85 px-4 backdrop-blur sm:px-8 print:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-medium text-slate-500">{current.label}</span>
          </div>

          <div className="flex items-center gap-2.5">
            <NotificationBell />
            <ThemeToggle />
            <Link
              href={`${root}/profile`}
              className="flex items-center gap-3 rounded-lg py-1 pl-2 pr-1 transition-colors hover:bg-slate-50"
            >
              <span className="hidden text-right sm:block">
                <span className="block text-sm font-medium leading-tight text-slate-900">{user.name}</span>
                <span className="block text-xs text-slate-500">{roleLabel(user.role)}</span>
              </span>
              <Avatar name={user.name} src={user.avatar} size={36} />
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
