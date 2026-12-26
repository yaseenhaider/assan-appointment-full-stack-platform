// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { config } from "dotenv";
import User from "@/backend/models/User";
import Appointment from "@/backend/models/Appointment";

config({ path: ".env.local" });

const BASE_URL = process.env.APP_URL || "http://localhost:3000";
const REGRESSION_PATIENT_EMAIL = `rx.regression.${Date.now()}@assan.test`;
const REGRESSION_PATIENT_PASS = "Password123!";
let regressionPatientCookie = "";

beforeAll(async () => {
  if (!process.env.MONGODB_URI) return;
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGODB_URI, { bufferCommands: false });
  }
  const passwordHash = await bcrypt.hash(REGRESSION_PATIENT_PASS, 10);
  await User.create({
    name: "Regression Patient",
    email: REGRESSION_PATIENT_EMAIL,
    password: passwordHash,
    role: "patient",
  });
  const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE_URL },
    body: JSON.stringify({ email: REGRESSION_PATIENT_EMAIL, password: REGRESSION_PATIENT_PASS }),
  });
  regressionPatientCookie = extractCookie(loginRes.headers.get("set-cookie"));
}, 30_000);

afterAll(async () => {
  if (!process.env.MONGODB_URI) return;
  try {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI, { bufferCommands: false });
    }
    const users = await User.find({ email: /^rx\.regression\..+@assan\.test$/ }).select("_id");
    const ids = users.map((u) => u._id);
    if (ids.length > 0) {
      await Appointment.deleteMany({ patient: { $in: ids } });
      await User.deleteMany({ _id: { $in: ids } });
    }
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}, 30_000);

function extractCookie(header: string | null): string {
  const match = header?.match(/assan_auth_token=([^;]+)/);
  return match ? match[1] : "";
}

describe("API & Database Integration Tests (Live Next.js Route Handlers + MongoDB)", () => {
  it("rejects unauthenticated access to /api/auth/me and /api/appointments with 401", async () => {
    const [meRes, appRes] = await Promise.all([
      fetch(`${BASE_URL}/api/auth/me`),
      fetch(`${BASE_URL}/api/appointments`),
    ]);
    expect(meRes.status).toBe(401);
    expect(appRes.status).toBe(401);
  });

  it("authenticates a Sahiwal doctor, reads their profile, and blocks access to Admin APIs (403)", async () => {
    const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: BASE_URL },
      body: JSON.stringify({
        email: "muhammad.ahmad@assan.com",
        password: "Doctor123!",
      }),
    });
    expect(loginRes.status).toBe(200);
    const cookie = extractCookie(loginRes.headers.get("set-cookie"));
    expect(cookie.length).toBeGreaterThan(20);

    const profileRes = await fetch(`${BASE_URL}/api/profile`, {
      headers: { Cookie: `assan_auth_token=${cookie}` },
    });
    expect(profileRes.status).toBe(200);
    const profileJson = await profileRes.json();
    expect(profileJson.profile.role).toBe("doctor");
    expect(profileJson.doctor.specialty).toBe("Medical Specialist & Endocrinologist");

    const adminUsersRes = await fetch(`${BASE_URL}/api/admin/users`, {
      headers: { Cookie: `assan_auth_token=${cookie}` },
    });
    expect(adminUsersRes.status).toBe(403);
  });

  it("validates CSRF Origin header on state-changing requests (403)", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/logout`, {
      method: "POST",
      headers: { Origin: "https://untrusted.example.com" },
    });
    expect(res.status).toBe(403);
  });

  it("serves seeded Sahiwal doctors from MongoDB via GET /api/doctors", async () => {
    const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: BASE_URL },
      body: JSON.stringify({
        email: "muhammad.ahmad@assan.com",
        password: "Doctor123!",
      }),
    });
    expect(loginRes.status).toBe(200);
    const cookie = extractCookie(loginRes.headers.get("set-cookie"));

    const doctorsRes = await fetch(`${BASE_URL}/api/doctors`, {
      headers: { Cookie: `assan_auth_token=${cookie}` },
    });
    expect(doctorsRes.status).toBe(200);
    const { doctors } = await doctorsRes.json();
    expect(Array.isArray(doctors)).toBe(true);
    expect(doctors.some((d: { name: string }) => d.name.includes("Muhammad Ahmad"))).toBe(true);
  });

  it("returns doctor monthly report via GET /api/doctor/reports and blocks invalid months & non-doctors", async () => {
    const docLogin = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: BASE_URL },
      body: JSON.stringify({ email: "muhammad.ahmad@assan.com", password: "Doctor123!" }),
    });
    expect(docLogin.status).toBe(200);
    const docCookie = extractCookie(docLogin.headers.get("set-cookie"));

    const reportRes = await fetch(`${BASE_URL}/api/doctor/reports?month=2026-12`, {
      headers: { Cookie: `assan_auth_token=${docCookie}` },
    });
    expect(reportRes.status).toBe(200);
    const { report } = await reportRes.json();
    expect(report.month).toBe("2026-12");
    expect(typeof report.summary.patientsChecked).toBe("number");
    expect(typeof report.summary.revenue).toBe("number");
    expect(Array.isArray(report.appointments)).toBe(true);

    const badMonthRes = await fetch(`${BASE_URL}/api/doctor/reports?month=2026-99`, {
      headers: { Cookie: `assan_auth_token=${docCookie}` },
    });
    expect(badMonthRes.status).toBe(400);

    // Patient (non-doctor) must be blocked (403) from doctor monthly reports
    expect(regressionPatientCookie.length).toBeGreaterThan(20);
    const forbiddenRes = await fetch(`${BASE_URL}/api/doctor/reports?month=2026-12`, {
      headers: { Cookie: `assan_auth_token=${regressionPatientCookie}` },
    });
    expect(forbiddenRes.status).toBe(403);
  });

  it("enforces e-prescription RBAC, saves prescription, and tracks cancelledBy on cancellation", async () => {
    const patCookie = regressionPatientCookie;
    expect(patCookie.length).toBeGreaterThan(20);

    // 2. Login as seeded doctor & pick an available future slot
    const docLogin = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: BASE_URL },
      body: JSON.stringify({ email: "muhammad.ahmad@assan.com", password: "Doctor123!" }),
    });
    const docCookie = extractCookie(docLogin.headers.get("set-cookie"));
    const docMe = await (
      await fetch(`${BASE_URL}/api/auth/me`, { headers: { Cookie: `assan_auth_token=${docCookie}` } })
    ).json();
    const doctorId = docMe.user.id;

    // Pick a Monday-Saturday date 14 days ahead so slot is free
    const future = new Date();
    future.setDate(future.getDate() + 14);
    if (future.getDay() === 0) future.setDate(future.getDate() + 1);
    const dateStr = `${future.getFullYear()}-${String(future.getMonth() + 1).padStart(2, "0")}-${String(future.getDate()).padStart(2, "0")}`;

    const slotsRes = await fetch(`${BASE_URL}/api/doctors/${doctorId}/slots?date=${dateStr}`, {
      headers: { Cookie: `assan_auth_token=${patCookie}` },
    });
    const { slots } = await slotsRes.json();
    const freeSlots = (slots as { time: string; available: boolean }[]).filter((s) => s.available);
    expect(freeSlots.length).toBeGreaterThanOrEqual(2);

    // 3. Book appointment #1 (for prescription test)
    const book1 = await fetch(`${BASE_URL}/api/appointments`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: BASE_URL, Cookie: `assan_auth_token=${patCookie}` },
      body: JSON.stringify({
        doctorId,
        date: dateStr,
        time: freeSlots[0].time,
        type: "Video",
        reason: "Seasonal fever checkup",
      }),
    });
    expect(book1.status).toBe(201);
    const appt1Id = (await book1.json()).appointment.id;

    // Patient must be blocked (403) from writing a prescription
    const patRxRes = await fetch(`${BASE_URL}/api/appointments/${appt1Id}/prescription`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Origin: BASE_URL, Cookie: `assan_auth_token=${patCookie}` },
      body: JSON.stringify({
        diagnosis: "Self diagnosis",
        medicines: [{ name: "Panadol", dosage: "1+0+1", duration: "3 days" }],
      }),
    });
    expect(patRxRes.status).toBe(403);

    // Doctor confirms appointment #1, then writes e-prescription
    const confirmRes = await fetch(`${BASE_URL}/api/appointments/${appt1Id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Origin: BASE_URL, Cookie: `assan_auth_token=${docCookie}` },
      body: JSON.stringify({ status: "Confirmed" }),
    });
    expect(confirmRes.status).toBe(200);

    const rxSaveRes = await fetch(`${BASE_URL}/api/appointments/${appt1Id}/prescription`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Origin: BASE_URL, Cookie: `assan_auth_token=${docCookie}` },
      body: JSON.stringify({
        diagnosis: "Seasonal Viral Fever",
        medicines: [
          { name: "Panadol 500mg", dosage: "1+0+1", duration: "5 days", instructions: "After meal" },
        ],
        notes: "Hydrate well and rest.",
      }),
    });
    expect(rxSaveRes.status).toBe(200);
    const rxJson = await rxSaveRes.json();
    expect(rxJson.appointment.prescription.diagnosis).toBe("Seasonal Viral Fever");
    expect(rxJson.appointment.prescription.medicines).toHaveLength(1);

    // Mark appointment #1 completed
    const completeRes = await fetch(`${BASE_URL}/api/appointments/${appt1Id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Origin: BASE_URL, Cookie: `assan_auth_token=${docCookie}` },
      body: JSON.stringify({ status: "Completed" }),
    });
    expect(completeRes.status).toBe(200);

    // 4. Book appointment #2 and have patient cancel -> verify cancelledBy === "patient"
    const book2 = await fetch(`${BASE_URL}/api/appointments`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: BASE_URL, Cookie: `assan_auth_token=${patCookie}` },
      body: JSON.stringify({
        doctorId,
        date: dateStr,
        time: freeSlots[1].time,
        type: "In-Person",
        reason: "Follow-up",
      }),
    });
    expect(book2.status).toBe(201);
    const appt2Id = (await book2.json()).appointment.id;

    // Patient must be blocked (403) from using Doctor's postpone/reschedule endpoint
    const patReschedRes = await fetch(`${BASE_URL}/api/appointments/${appt2Id}/reschedule`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Origin: BASE_URL, Cookie: `assan_auth_token=${patCookie}` },
      body: JSON.stringify({ date: dateStr, time: freeSlots[2]?.time ?? freeSlots[1].time, reason: "Test" }),
    });
    expect(patReschedRes.status).toBe(403);

    // Doctor postpones appointment #2 to freeSlots[2] (if available) and records reason
    if (freeSlots.length >= 3) {
      const docReschedRes = await fetch(`${BASE_URL}/api/appointments/${appt2Id}/reschedule`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Origin: BASE_URL, Cookie: `assan_auth_token=${docCookie}` },
        body: JSON.stringify({
          date: dateStr,
          time: freeSlots[2].time,
          reason: "Hospital emergency delay",
        }),
      });
      expect(docReschedRes.status).toBe(200);
      const docReschedJson = await docReschedRes.json();
      expect(docReschedJson.appointment.time).toBe(freeSlots[2].time);
      expect(docReschedJson.appointment.rescheduled.reason).toBe("Hospital emergency delay");
    }

    const cancelRes = await fetch(`${BASE_URL}/api/appointments/${appt2Id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Origin: BASE_URL, Cookie: `assan_auth_token=${patCookie}` },
      body: JSON.stringify({ status: "Cancelled" }),
    });
    expect(cancelRes.status).toBe(200);
    const cancelJson = await cancelRes.json();
    expect(cancelJson.appointment.status).toBe("Cancelled");
    expect(cancelJson.appointment.cancelledBy).toBe("patient");
  });
});
