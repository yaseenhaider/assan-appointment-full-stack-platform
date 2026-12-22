import path from "path";
import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../models/User";
import DoctorProfile from "../models/DoctorProfile";
import Appointment from "../models/Appointment";
import { addDays, todayString, weekdayOf } from "../../shared/dates";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const BASE_URL = (process.env.TEST_BASE_URL || process.env.APP_URL || "http://localhost:3000").replace(
  /\/$/,
  ""
);

function extractCookie(setCookieHeader: string | null): string {
  if (!setCookieHeader) return "";
  const match = setCookieHeader.match(/assan_auth_token=([^;]+)/);
  return match ? match[1] : "";
}

async function request(
  pathname: string,
  options: {
    method?: string;
    body?: unknown;
    cookie?: string;
    origin?: string;
    redirect?: RequestRedirect;
  } = {}
) {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.cookie) headers["Cookie"] = `assan_auth_token=${options.cookie}`;
  headers["Origin"] = options.origin ?? BASE_URL;

  const res = await fetch(`${BASE_URL}${pathname}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    redirect: options.redirect ?? "manual",
  });

  const setCookie = res.headers.get("set-cookie");
  const data = await res.json().catch(() => ({}));
  return { status: res.status, headers: res.headers, setCookie, token: extractCookie(setCookie), data };
}

function nextWorkingMonday(from: string): string {
  for (let i = 1; i <= 14; i++) {
    const candidate = addDays(from, i);
    const day = weekdayOf(candidate);
    if (day >= 1 && day <= 5) return candidate;
  }
  return addDays(from, 1);
}

async function main() {
  const uri = process.env.MONGODB_URI;
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!uri || !adminEmail || !adminPassword) {
    console.error("Missing MONGODB_URI, ADMIN_EMAIL, or ADMIN_PASSWORD in .env.local");
    process.exit(1);
  }

  await mongoose.connect(uri, { bufferCommands: false });

  const testEmails = [
    "e2e.patient@assan.test",
    "e2e.doctor@assan.test",
    "e2e.adminattempt@assan.test",
  ];

  // Clean prior test artifacts
  const oldUsers = await User.find({ email: { $in: testEmails } }).select("_id");
  const oldIds = oldUsers.map((u) => u._id);
  if (oldIds.length > 0) {
    await Appointment.deleteMany({ $or: [{ patient: { $in: oldIds } }, { doctor: { $in: oldIds } }] });
    await DoctorProfile.deleteMany({ user: { $in: oldIds } });
    await User.deleteMany({ _id: { $in: oldIds } });
  }

  let passed = 0;
  let failed = 0;

  function check(name: string, condition: boolean, detail: string) {
    if (condition) {
      passed += 1;
      console.log(`PASS | ${name} (${detail})`);
    } else {
      failed += 1;
      console.error(`FAIL | ${name} (${detail})`);
    }
  }

  try {
    // 1. Patient registration
    const regPatient = await request("/api/auth/register", {
      method: "POST",
      body: {
        name: "E2E Patient",
        email: "e2e.patient@assan.test",
        password: "Password123!",
        confirmPassword: "Password123!",
        role: "patient",
      },
    });
    check(
      "01. Patient registration succeeds",
      regPatient.status === 201 && Boolean(regPatient.token),
      `HTTP ${regPatient.status}`
    );

    // 2. Doctor registration
    const regDoctor = await request("/api/auth/register", {
      method: "POST",
      body: {
        name: "Dr. E2E Specialist",
        email: "e2e.doctor@assan.test",
        password: "Password123!",
        confirmPassword: "Password123!",
        role: "doctor",
      },
    });
    check(
      "02. Doctor registration succeeds",
      regDoctor.status === 201 && Boolean(regDoctor.token),
      `HTTP ${regDoctor.status}`
    );

    // 3. Public admin registration rejected
    const regAdmin = await request("/api/auth/register", {
      method: "POST",
      body: {
        name: "Fake Admin",
        email: "e2e.adminattempt@assan.test",
        password: "Password123!",
        confirmPassword: "Password123!",
        role: "admin",
      },
    });
    check("03. Public admin registration rejected", regAdmin.status === 400, `HTTP ${regAdmin.status}`);

    // 4. Duplicate email registration rejected
    const regDup = await request("/api/auth/register", {
      method: "POST",
      body: {
        name: "Duplicate Patient",
        email: "e2e.patient@assan.test",
        password: "Password123!",
        confirmPassword: "Password123!",
        role: "patient",
      },
    });
    check("04. Duplicate email registration rejected", regDup.status === 409, `HTTP ${regDup.status}`);

    // 5 & 6. MongoDB persistence & bcrypt hash check
    const dbPatient = await User.findOne({ email: "e2e.patient@assan.test" }).select("+password");
    check("05. User persisted in MongoDB", Boolean(dbPatient), dbPatient?._id.toString() ?? "missing");
    check(
      "06. Password stored as bcrypt hash",
      Boolean(dbPatient?.password && dbPatient.password.startsWith("$2")),
      dbPatient?.password?.slice(0, 7) ?? "missing"
    );

    // 7. Valid login succeeds
    const loginPatient = await request("/api/auth/login", {
      method: "POST",
      body: { email: "e2e.patient@assan.test", password: "Password123!" },
    });
    const patientCookie = loginPatient.token;
    check(
      "07. Valid login issues HTTP-only JWT cookie",
      loginPatient.status === 200 &&
        Boolean(patientCookie) &&
        Boolean(loginPatient.setCookie?.toLowerCase().includes("httponly")),
      `HTTP ${loginPatient.status}`
    );

    // 8. Invalid login fails
    const badLogin = await request("/api/auth/login", {
      method: "POST",
      body: { email: "e2e.patient@assan.test", password: "WrongPassword!" },
    });
    check("08. Invalid credentials rejected", badLogin.status === 401, `HTTP ${badLogin.status}`);

    // 9. Session inspection (/api/auth/me) & new patient data isolation
    const meRes = await request("/api/auth/me", { cookie: patientCookie });
    const initialPatientAppointments = await request("/api/appointments", { cookie: patientCookie });
    const initialDoctorAppointments = await request("/api/appointments", { cookie: regDoctor.token });
    check(
      "09. JWT verified & new patient/doctor see only their own appointments (0 initially)",
      meRes.status === 200 &&
        meRes.data?.user?.email === "e2e.patient@assan.test" &&
        initialPatientAppointments.status === 200 &&
        initialPatientAppointments.data?.appointments?.length === 0 &&
        initialDoctorAppointments.status === 200 &&
        initialDoctorAppointments.data?.appointments?.length === 0,
      `patientApps=${initialPatientAppointments.data?.appointments?.length}, doctorApps=${initialDoctorAppointments.data?.appointments?.length}`
    );

    // 10. CSRF bad origin rejected
    const csrfRes = await request("/api/profile", {
      method: "PATCH",
      cookie: patientCookie,
      origin: "https://evil.example.com",
      body: { city: "Karachi" },
    });
    check("10. Cross-origin state mutation blocked (CSRF)", csrfRes.status === 403, `HTTP ${csrfRes.status}`);

    // 11. Doctor updates availability & profile
    const doctorCookie = regDoctor.token;
    const doctorId = regDoctor.data?.user?.id as string;
    const updateDocProfile = await request("/api/profile", {
      method: "PATCH",
      cookie: doctorCookie,
      body: {
        specialty: "Cardiology",
        hospital: "Test Heart Clinic",
        fee: 3000,
        workingDays: [1, 2, 3, 4, 5],
        startTime: "09:00",
        endTime: "12:00",
        slotMinutes: 30,
      },
    });
    check(
      "11. Doctor updates availability & fee",
      updateDocProfile.status === 200 && updateDocProfile.data?.doctor?.fee === 3000,
      `HTTP ${updateDocProfile.status}`
    );

    // 12. Slots endpoint returns live slots
    const visitDate = nextWorkingMonday(todayString());
    const slotsRes = await request(`/api/doctors/${doctorId}/slots?date=${visitDate}`, {
      cookie: patientCookie,
    });
    check(
      "12. Doctor slots generated from working hours",
      slotsRes.status === 200 && Array.isArray(slotsRes.data?.slots) && slotsRes.data.slots.length === 6,
      `slots=${slotsRes.data?.slots?.length ?? 0}`
    );

    // 13. Patient books appointment & double-booking is blocked
    const bookRes = await request("/api/appointments", {
      method: "POST",
      cookie: patientCookie,
      body: {
        doctorId,
        date: visitDate,
        time: "09:30",
        type: "In-Person",
        reason: "Routine cardiology check",
      },
    });
    const appointmentId = bookRes.data?.appointment?.id as string;
    const doubleBookRes = await request("/api/appointments", {
      method: "POST",
      cookie: patientCookie,
      body: {
        doctorId,
        date: visitDate,
        time: "09:30",
        type: "Video",
      },
    });
    check(
      "13. Booking created and duplicate slot booking rejected",
      bookRes.status === 201 && doubleBookRes.status === 409,
      `book=${bookRes.status}, duplicate=${doubleBookRes.status}`
    );

    // 14. Doctor rejects a pending appointment (freeing the slot) and confirms/completes another
    const patientConfirmAttempt = await request(`/api/appointments/${appointmentId}`, {
      method: "PATCH",
      cookie: patientCookie,
      body: { status: "Confirmed" },
    });
    const doctorConfirm = await request(`/api/appointments/${appointmentId}`, {
      method: "PATCH",
      cookie: doctorCookie,
      body: { status: "Confirmed" },
    });
    const doctorComplete = await request(`/api/appointments/${appointmentId}`, {
      method: "PATCH",
      cookie: doctorCookie,
      body: { status: "Completed" },
    });

    const bookForReject = await request("/api/appointments", {
      method: "POST",
      cookie: patientCookie,
      body: { doctorId, date: visitDate, time: "10:00", type: "Video", reason: "Second opinion" },
    });
    const rejectId = bookForReject.data?.appointment?.id as string;
    const doctorReject = await request(`/api/appointments/${rejectId}`, {
      method: "PATCH",
      cookie: doctorCookie,
      body: { status: "Rejected" },
    });
    const rebookFreedSlot = await request("/api/appointments", {
      method: "POST",
      cookie: patientCookie,
      body: { doctorId, date: visitDate, time: "10:00", type: "Video", reason: "Rebook after reject" },
    });

    check(
      "14. Doctor confirms, completes, and rejects appointments (releasing slot)",
      patientConfirmAttempt.status === 403 &&
        doctorConfirm.status === 200 &&
        doctorComplete.status === 200 &&
        doctorComplete.data?.appointment?.status === "Completed" &&
        doctorReject.status === 200 &&
        doctorReject.data?.appointment?.status === "Rejected" &&
        rebookFreedSlot.status === 201,
      `patientConfirm=${patientConfirmAttempt.status}, complete=${doctorComplete.status}, reject=${doctorReject.status}, rebook=${rebookFreedSlot.status}`
    );

    // 15 & 16. Role protection on dashboards and Admin APIs
    const patientOnAdminPage = await request("/dashboard/admin", { cookie: patientCookie });
    const doctorOnAdminApi = await request("/api/admin/users", { cookie: doctorCookie });
    check(
      "15. Non-admin redirected from /dashboard/admin",
      patientOnAdminPage.status === 307 &&
        Boolean(patientOnAdminPage.headers.get("location")?.includes("/unauthorized")),
      `HTTP ${patientOnAdminPage.status}`
    );
    check(
      "16. Non-admin blocked from /api/admin/users",
      doctorOnAdminApi.status === 403,
      `HTTP ${doctorOnAdminApi.status}`
    );

    // 17 & 18. Admin login, user listing, and safe role modification
    const adminLogin = await request("/api/auth/login", {
      method: "POST",
      body: { email: adminEmail, password: adminPassword },
    });
    const adminCookie = adminLogin.token;
    const adminId = adminLogin.data?.user?.id as string;

    const adminUsers = await request("/api/admin/users?search=e2e.patient", { cookie: adminCookie });
    const selfDemote = await request(`/api/admin/users/${adminId}/role`, {
      method: "PATCH",
      cookie: adminCookie,
      body: { role: "patient" },
    });
    check(
      "17. Admin lists & searches users",
      adminUsers.status === 200 && adminUsers.data?.users?.length === 1,
      `found=${adminUsers.data?.users?.length ?? 0}`
    );
    check(
      "18. Admin self-demotion prevented",
      selfDemote.status === 400,
      `HTTP ${selfDemote.status}`
    );

    // 19 & 20. Logout clears cookie and unauthenticated dashboard access redirects to /login
    const logoutRes = await request("/api/auth/logout", { method: "POST", cookie: patientCookie });
    const unauthDashboard = await request("/dashboard/patient");
    check(
      "19. Logout clears authentication cookie",
      logoutRes.status === 200 && Boolean(logoutRes.setCookie?.includes("Max-Age=0")),
      `HTTP ${logoutRes.status}`
    );
    check(
      "20. Unauthenticated user redirected to /login",
      unauthDashboard.status === 307 &&
        Boolean(unauthDashboard.headers.get("location")?.includes("/login")),
      `HTTP ${unauthDashboard.status}`
    );
  } finally {
    // Clean up E2E test documents
    const createdUsers = await User.find({ email: { $in: testEmails } }).select("_id");
    const ids = createdUsers.map((u) => u._id);
    if (ids.length > 0) {
      await Appointment.deleteMany({ $or: [{ patient: { $in: ids } }, { doctor: { $in: ids } }] });
      await DoctorProfile.deleteMany({ user: { $in: ids } });
      await User.deleteMany({ _id: { $in: ids } });
    }
    await mongoose.disconnect();
  }

  console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

void main();
