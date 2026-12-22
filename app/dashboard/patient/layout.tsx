import type { ReactNode } from "react";
import { requirePageUser } from "@/backend/lib/auth";
import { DashboardShell } from "@/frontend/components/layout/DashboardShell";
import { PATIENT_NAV } from "@/frontend/lib/navigation";

export const dynamic = "force-dynamic";

export default async function PatientLayout({ children }: { children: ReactNode }) {
  const user = await requirePageUser("patient");
  return (
    <DashboardShell user={user} nav={PATIENT_NAV}>
      {children}
    </DashboardShell>
  );
}
