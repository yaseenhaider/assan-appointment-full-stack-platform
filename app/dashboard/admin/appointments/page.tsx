import { requirePageUser } from "@/backend/lib/auth";
import { findAppointments } from "@/backend/services/appointment.service";
import { PageHeader } from "@/frontend/components/ui/PageHeader";
import { AppointmentTable } from "@/frontend/components/dashboard/AppointmentTable";

export default async function AdminAppointmentsPage() {
  await requirePageUser("admin");
  const appointments = await findAppointments({});

  return (
    <div>
      <PageHeader title="Appointments" />
      <div className="card overflow-hidden">
        <AppointmentTable
          appointments={appointments}
          role="admin"
          emptyTitle="No appointments in the system"
        />
      </div>
    </div>
  );
}
