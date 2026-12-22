import { requirePageUser } from "@/backend/lib/auth";
import { listDoctors } from "@/backend/services/doctor.service";
import { PageHeader } from "@/frontend/components/ui/PageHeader";
import { DoctorDirectory } from "@/frontend/components/patient/DoctorDirectory";

export default async function PatientDoctorsPage() {
  await requirePageUser("patient");
  const doctors = await listDoctors({ onlyAccepting: true });

  return (
    <div>
      <PageHeader title="Find doctors" description="Choose a specialist and request an available time slot." />
      <DoctorDirectory doctors={doctors} />
    </div>
  );
}
