import { redirect } from "next/navigation";
import { requirePageUser } from "@/backend/lib/auth";
import { getProfile } from "@/backend/services/profile.service";
import { PageHeader } from "@/frontend/components/ui/PageHeader";
import { ProfileForm } from "@/frontend/components/dashboard/ProfileForm";

export default async function DoctorProfilePage() {
  const user = await requirePageUser("doctor");
  const data = await getProfile(user.id);
  if (!data) redirect("/login");

  return (
    <div className="max-w-3xl">
      <PageHeader title="Profile" />
      <ProfileForm profile={data.profile} doctor={data.doctor} />
    </div>
  );
}
