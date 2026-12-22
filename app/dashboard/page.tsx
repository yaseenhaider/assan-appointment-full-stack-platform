import { redirect } from "next/navigation";
import { dashboardPath, getCurrentUser } from "@/backend/lib/auth";

export const dynamic = "force-dynamic";

export default async function DashboardIndexPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  redirect(dashboardPath(user.role));
}
