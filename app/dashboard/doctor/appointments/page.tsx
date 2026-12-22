import { requirePageUser } from "@/backend/lib/auth";
import { findAppointments } from "@/backend/services/appointment.service";
import { PageHeader } from "@/frontend/components/ui/PageHeader";
import { AppointmentTable } from "@/frontend/components/dashboard/AppointmentTable";

export default async function DoctorAppointmentsPage() {
  const user = await requirePageUser("doctor");
  const appointments = await findAppointments({ doctor: user.id });

  return (
    <div>
      <PageHeader title="Appointments" />
      <div className="card overflow-hidden">
        <AppointmentTable
          appointments={appointments}
          role="doctor"
          emptyTitle="No appointments scheduled"
        />
      </div>
    </div>
  );
}
