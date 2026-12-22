import type { ReactNode } from "react";
import { requirePageUser } from "@/backend/lib/auth";
import { DashboardShell } from "@/frontend/components/layout/DashboardShell";
import { DOCTOR_NAV } from "@/frontend/lib/navigation";

export const dynamic = "force-dynamic";

export default async function DoctorLayout({ children }: { children: ReactNode }) {
  const user = await requirePageUser("doctor");
  return (
    <DashboardShell user={user} nav={DOCTOR_NAV}>
      {children}
    </DashboardShell>
  );
}
