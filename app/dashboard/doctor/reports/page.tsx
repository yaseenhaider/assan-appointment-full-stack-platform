import { requirePageUser } from "@/backend/lib/auth";
import { currentMonthString, getDoctorMonthlyReport } from "@/backend/services/report.service";
import { PageHeader } from "@/frontend/components/ui/PageHeader";
import { MonthlyReportView } from "@/frontend/components/doctor/MonthlyReportView";

export default async function DoctorReportsPage() {
  const user = await requirePageUser("doctor");
  const report = await getDoctorMonthlyReport(user.id, currentMonthString());

  return (
    <div>
      <div className="print:hidden">
        <PageHeader
          title="Monthly report"
          description="Track patients checked, prescriptions issued, and monthly revenue."
        />
      </div>
      <MonthlyReportView initialReport={report} />
    </div>
  );
}
