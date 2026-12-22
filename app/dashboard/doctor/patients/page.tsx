import { UsersRound } from "lucide-react";
import { requirePageUser } from "@/backend/lib/auth";
import { getDoctorPatients } from "@/backend/services/overview.service";
import { Avatar } from "@/frontend/components/ui/Avatar";
import { EmptyState } from "@/frontend/components/ui/EmptyState";
import { PageHeader } from "@/frontend/components/ui/PageHeader";
import { formatDate } from "@/frontend/lib/format";

export default async function DoctorPatientsPage() {
  const user = await requirePageUser("doctor");
  const patients = await getDoctorPatients(user.id);

  return (
    <div>
      <PageHeader title="Patients" />
      <div className="card overflow-hidden">
        {patients.length === 0 ? (
          <EmptyState icon={UsersRound} title="No patients yet" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead className="border-b border-slate-100">
                <tr>
                  <th className="th">Patient</th>
                  <th className="th">Contact</th>
                  <th className="th">Visits</th>
                  <th className="th">Last visit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {patients.map((patient) => (
                  <tr key={patient.id} className="hover:bg-slate-50/60">
                    <td className="td">
                      <div className="flex items-center gap-3">
                        <Avatar name={patient.name} src={patient.avatar} size={36} />
                        <span className="font-medium text-slate-900">{patient.name}</span>
                      </div>
                    </td>
                    <td className="td">
                      <p>{patient.email}</p>
                      {patient.phone && <p className="text-xs text-slate-500">{patient.phone}</p>}
                    </td>
                    <td className="td font-medium text-slate-900">{patient.visits}</td>
                    <td className="td whitespace-nowrap">{formatDate(patient.lastVisit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
