import { NextRequest } from "next/server";
import { authorize } from "../lib/auth";
import { fail, ok, serverError } from "../lib/http";
import {
  currentMonthString,
  getDoctorMonthlyReport,
  isValidMonthString,
} from "../services/report.service";

export async function handleDoctorMonthlyReport(request: NextRequest) {
  const auth = await authorize(["doctor"]);
  if (!auth.ok) return auth.response;

  try {
    const monthParam = request.nextUrl.searchParams.get("month");
    if (monthParam && !isValidMonthString(monthParam)) {
      return fail("Invalid month format. Use YYYY-MM.");
    }

    const report = await getDoctorMonthlyReport(auth.user.id, monthParam || currentMonthString());
    return ok({ report });
  } catch (error) {
    return serverError("Doctor monthly report failed:", error);
  }
}
