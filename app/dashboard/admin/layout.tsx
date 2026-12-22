import type { ReactNode } from "react";
import { requirePageUser } from "@/backend/lib/auth";
import { DashboardShell } from "@/frontend/components/layout/DashboardShell";
import { ADMIN_NAV } from "@/frontend/lib/navigation";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requirePageUser("admin");
  return (
    <DashboardShell user={user} nav={ADMIN_NAV}>
      {children}
    </DashboardShell>
  );
}
