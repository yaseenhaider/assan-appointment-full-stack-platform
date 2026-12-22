import { NextRequest } from "next/server";
import { handleDoctorMonthlyReport } from "@/backend/controllers/reports.controller";

export async function GET(request: NextRequest) {
  return handleDoctorMonthlyReport(request);
}
