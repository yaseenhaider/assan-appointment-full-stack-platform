import Link from "next/link";
import { requirePageUser } from "@/backend/lib/auth";
import { findAppointments } from "@/backend/services/appointment.service";
import { PageHeader } from "@/frontend/components/ui/PageHeader";
import { AppointmentTable } from "@/frontend/components/dashboard/AppointmentTable";

export default async function PatientAppointmentsPage() {
  const user = await requirePageUser("patient");
  const appointments = await findAppointments({ patient: user.id });

  return (
    <div>
      <PageHeader
        title="Appointments"
        action={
          <Link href="/dashboard/patient/doctors" className="btn btn-primary">
            Book appointment
          </Link>
        }
      />
      <div className="card overflow-hidden">
        <AppointmentTable
          appointments={appointments}
          role="patient"
          emptyTitle="No appointments yet"
          emptyAction={
            <Link href="/dashboard/patient/doctors" className="btn btn-primary btn-sm">
              Find doctors
            </Link>
          }
        />
      </div>
    </div>
  );
}
