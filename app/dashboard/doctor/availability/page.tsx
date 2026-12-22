import { requirePageUser } from "@/backend/lib/auth";
import { getDoctorProfile } from "@/backend/services/doctor.service";
import { PageHeader } from "@/frontend/components/ui/PageHeader";
import { AvailabilityForm } from "@/frontend/components/dashboard/AvailabilityForm";

export default async function DoctorAvailabilityPage() {
  const user = await requirePageUser("doctor");
  const doctor = await getDoctorProfile(user.id);

  return (
    <div className="max-w-3xl">
      <PageHeader title="Availability" description="Configure your working days, hours, and slot duration." />
      <AvailabilityForm doctor={doctor} />
    </div>
  );
}
