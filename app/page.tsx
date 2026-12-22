import Link from "next/link";
import {
  CalendarCheck2,
  Clock,
  LayoutDashboard,
  ShieldCheck,
  Stethoscope,
  UserRound,
  Users,
  Video,
} from "lucide-react";
import { Navbar } from "@/frontend/components/layout/Navbar";
import { Footer } from "@/frontend/components/layout/Footer";
import { LogoMark } from "@/frontend/components/ui/Logo";
import { getCurrentUser } from "@/backend/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();
  const primaryHref = user ? `/dashboard/${user.role}` : "/signup";

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar user={user} />

      <main className="flex-1">
        {/* Hero */}
        <section className="hero-bg border-b border-slate-200/70 pt-16 pb-20 sm:pt-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.12]">
                Clinic scheduling software that gives your day back
              </h1>
              <p className="mt-4 text-base text-slate-600 sm:text-lg">
                Assan Appointment brings doctor discovery, live slot booking, and practice schedules into one calm workspace.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href={primaryHref}
                  className="inline-flex items-center justify-center rounded-xl bg-brand-teal px-6 py-3 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#108d78]"
                >
                  {user ? "Open dashboard" : "Get started"}
                </Link>
                {!user && (
                  <Link
                    href="/login"
                    className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-medium text-slate-800 shadow-sm transition-colors hover:bg-slate-50"
                  >
                    Sign in
                  </Link>
                )}
              </div>
            </div>

            {/* Product preview window */}
            <div className="mt-14 rounded-2xl border border-slate-200/90 bg-white p-2 shadow-float sm:rounded-3xl sm:p-3">
              <div className="overflow-hidden rounded-xl border border-slate-100 bg-slate-50/70 sm:rounded-2xl">
                {/* Preview top bar */}
                <div className="flex items-center justify-between border-b border-slate-200/80 bg-white px-4 py-3 sm:px-6">
                  <div className="flex items-center gap-2">
                    <LogoMark size={26} />
                    <span className="text-sm font-semibold text-[#0F3D91]">
                      Assan <span className="text-brand-teal">Appointment</span>
                    </span>
                  </div>
                  <div className="hidden items-center gap-1 rounded-lg bg-slate-100 p-0.5 text-xs font-medium text-slate-600 sm:flex">
                    <span className="rounded-md bg-white px-2.5 py-1 text-slate-900 shadow-sm">Today</span>
                    <span className="px-2.5 py-1">This Week</span>
                    <span className="px-2.5 py-1">This Month</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    <span className="text-xs font-medium text-slate-600">Doctor Workspace</span>
                  </div>
                </div>

                {/* Preview body */}
                <div className="grid lg:grid-cols-[200px_1fr]">
                  {/* Preview sidebar */}
                  <div className="hidden border-r border-slate-200/80 bg-white p-3 lg:block">
                    <p className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                      Workspace
                    </p>
                    <div className="space-y-1 text-xs font-medium">
                      <div className="flex items-center gap-2.5 rounded-lg bg-blue-50 px-2.5 py-2 text-blue-700">
                        <LayoutDashboard className="h-3.5 w-3.5" />
                        Overview
                      </div>
                      <div className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-slate-600">
                        <CalendarCheck2 className="h-3.5 w-3.5 text-slate-400" />
                        Appointments
                      </div>
                      <div className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-slate-600">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        Availability
                      </div>
                      <div className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-slate-600">
                        <Users className="h-3.5 w-3.5 text-slate-400" />
                        Patients
                      </div>
                    </div>
                  </div>

                  {/* Preview canvas */}
                  <div className="space-y-4 p-4 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-base font-semibold text-slate-900">Clinical Schedule &amp; Visits</p>
                        <p className="text-xs text-slate-500">Live slots, confirmations, and visit outcomes</p>
                      </div>
                      <span className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white">
                        New Appointment
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {[
                        { label: "Today's Schedule", value: "09:00 – 17:00", accent: "bg-blue-50 text-blue-600" },
                        { label: "Slot Length", value: "30 min", accent: "bg-teal-50 text-teal-600" },
                        { label: "Visit Modes", value: "Clinic & Video", accent: "bg-indigo-50 text-indigo-600" },
                        { label: "Slot Guard", value: "Conflict-free", accent: "bg-emerald-50 text-emerald-600" },
                      ].map((item) => (
                        <div key={item.label} className="rounded-xl border border-slate-200/80 bg-white p-3.5">
                          <span className={`inline-block h-2 w-6 rounded-full ${item.accent.split(" ")[0]}`} />
                          <p className="mt-2 text-xs text-slate-500">{item.label}</p>
                          <p className="mt-0.5 text-sm font-semibold text-slate-900">{item.value}</p>
                        </div>
                      ))}
                    </div>

                    <div className="grid gap-3 md:grid-cols-[1.5fr_1fr]">
                      <div className="rounded-xl border border-slate-200/80 bg-white p-4">
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-800">Weekly Visit Flow</span>
                          <span className="text-[11px] text-slate-400">Mon – Sat</span>
                        </div>
                        <svg viewBox="0 0 420 110" className="h-24 w-full" aria-hidden="true">
                          <defs>
                            <linearGradient id="preview-fill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#2563EB" stopOpacity="0.18" />
                              <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
                            </linearGradient>
                          </defs>
                          <line x1="0" x2="420" y1="25" y2="25" stroke="#F1F5F9" />
                          <line x1="0" x2="420" y1="60" y2="60" stroke="#F1F5F9" />
                          <line x1="0" x2="420" y1="95" y2="95" stroke="#F1F5F9" />
                          <path
                            d="M10,80 C65,70 95,35 145,42 C195,49 225,22 275,30 C325,38 360,18 410,24 L410,100 L10,100 Z"
                            fill="url(#preview-fill)"
                          />
                          <path
                            d="M10,80 C65,70 95,35 145,42 C195,49 225,22 275,30 C325,38 360,18 410,24"
                            fill="none"
                            stroke="#2563EB"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                          />
                          <path
                            d="M10,90 C70,84 110,64 160,68 C210,72 250,52 305,56 C355,60 380,46 410,48"
                            fill="none"
                            stroke="#14A38B"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                        </svg>
                      </div>

                      <div className="rounded-xl border border-slate-200/80 bg-white p-4">
                        <span className="text-xs font-semibold text-slate-800">Status Lifecycle</span>
                        <div className="mt-3 space-y-2 text-xs">
                          {[
                            { label: "Pending request", color: "bg-amber-500", state: "Slot reserved" },
                            { label: "Confirmed visit", color: "bg-blue-600", state: "Scheduled" },
                            { label: "Completed visit", color: "bg-emerald-500", state: "Recorded" },
                          ].map((row) => (
                            <div
                              key={row.label}
                              className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"
                            >
                              <span className="flex items-center gap-2 font-medium text-slate-700">
                                <span className={`h-2 w-2 rounded-full ${row.color}`} />
                                {row.label}
                              </span>
                              <span className="text-slate-500">{row.state}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bento Features */}
        <section id="features" className="py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-xl text-center">
              <h2 className="text-3xl font-bold tracking-tight text-slate-900">
                Scheduling, availability and visit records in one place
              </h2>
              <p className="mt-3 text-sm text-slate-500 sm:text-base">
                Built around real clinical schedules with conflict-free slots and clear status control.
              </p>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex h-44 items-center justify-center rounded-xl bg-gradient-to-br from-teal-50 via-emerald-50/60 to-sky-50 p-6">
                  <div className="w-full max-w-xs space-y-2 rounded-xl border border-teal-100 bg-white p-4 shadow-sm">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">Available Slots</span>
                      <span className="rounded-full bg-teal-50 px-2 py-0.5 font-medium text-teal-700">Live</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 pt-1 text-center text-xs font-medium">
                      <span className="rounded-md border border-slate-200 py-1.5 text-slate-600">09:30 AM</span>
                      <span className="rounded-md bg-blue-600 py-1.5 text-white">10:00 AM</span>
                      <span className="rounded-md border border-slate-200 py-1.5 text-slate-600">10:30 AM</span>
                    </div>
                  </div>
                </div>
                <h3 className="mt-5 text-lg font-semibold text-slate-900">Real-Time Slot Booking</h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  Slots are generated from each doctor&apos;s working days and hours, locking automatically when booked.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex h-44 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-50 via-blue-50/60 to-slate-50 p-6">
                  <div className="w-full max-w-xs space-y-2.5 rounded-xl border border-blue-100 bg-white p-4 shadow-sm">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">Doctor Schedule</span>
                      <span className="text-blue-600">09:00 – 17:00</span>
                    </div>
                    <div className="flex gap-1 text-[11px] font-medium">
                      {["Mon", "Tue", "Wed", "Thu", "Fri"].map((d) => (
                        <span key={d} className="flex-1 rounded-md bg-blue-50 py-1 text-center text-blue-700">
                          {d}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <h3 className="mt-5 text-lg font-semibold text-slate-900">Custom Doctor Availability</h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  Doctors control their active days, consultation length, fees, and booking pause toggle at any time.
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-6 sm:grid-cols-3">
              {[
                {
                  icon: Video,
                  tone: "bg-blue-50 text-blue-600",
                  title: "Clinic & Video Visits",
                  text: "Choose in-person consultations or remote video sessions during booking.",
                },
                {
                  icon: ShieldCheck,
                  tone: "bg-teal-50 text-teal-600",
                  title: "Flexible Sign-In",
                  text: "Sign in with Google or email and password using HTTP-only session cookies.",
                },
                {
                  icon: CalendarCheck2,
                  tone: "bg-indigo-50 text-indigo-600",
                  title: "Clear Visit Status",
                  text: "Track every appointment from pending request to confirmation and completion.",
                },
              ].map((feature) => {
                const Icon = feature.icon;
                return (
                  <div key={feature.title} className="rounded-2xl border border-slate-200 bg-white p-6">
                    <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${feature.tone}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 text-base font-semibold text-slate-900">{feature.title}</h3>
                    <p className="mt-1.5 text-sm text-slate-600">{feature.text}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Workflow */}
        <section id="workflow" className="border-y border-slate-200/80 bg-slate-50 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-xl text-center">
              <h2 className="text-3xl font-bold tracking-tight text-slate-900">How it works</h2>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Create your account",
                  text: "Sign up as a patient or doctor using Google or your email address.",
                },
                {
                  step: "02",
                  title: "Choose a specialist & slot",
                  text: "Filter doctors by specialty, pick a working date, and select an open time slot.",
                },
                {
                  step: "03",
                  title: "Manage your visit",
                  text: "Doctors confirm and complete visits while patients track updates from their portal.",
                },
              ].map((item) => (
                <div key={item.step} className="card p-6">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-xs font-semibold text-white">
                    {item.step}
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-slate-900">{item.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-600">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Dedicated Portals */}
        <section id="portals" className="py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-xl text-center">
              <h2 className="text-3xl font-bold tracking-tight text-slate-900">
                Dedicated workspaces for every role
              </h2>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {[
                {
                  icon: UserRound,
                  tone: "bg-teal-50 text-teal-600",
                  title: "Patient Portal",
                  items: ["Search doctors by specialty", "Book available time slots", "View & cancel appointments"],
                },
                {
                  icon: Stethoscope,
                  tone: "bg-blue-50 text-blue-600",
                  title: "Doctor Workspace",
                  items: ["Daily schedule & analytics", "Confirm or complete visits", "Configure hours & fees"],
                },
                {
                  icon: Users,
                  tone: "bg-violet-50 text-violet-600",
                  title: "Admin Console",
                  items: ["Clinic-wide visit metrics", "User directory & search", "Role & access management"],
                },
              ].map((portal) => {
                const Icon = portal.icon;
                return (
                  <div key={portal.title} className="card flex flex-col p-6">
                    <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${portal.tone}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 text-base font-semibold text-slate-900">{portal.title}</h3>
                    <ul className="mt-3 space-y-2 text-sm text-slate-600">
                      {portal.items.map((line) => (
                        <li key={line} className="flex items-center gap-2">
                          <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                          {line}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
