import { describe, expect, it } from "vitest";
import {
  addDays,
  getAppointmentCountdown,
  getVideoCallWindow,
  isValidDateString,
  lastDays,
  toDateString,
  weekdayOf,
} from "@/shared/dates";

describe("shared/dates — Calendar & Date Validation Utilities", () => {
  it("formats Date instances as YYYY-MM-DD", () => {
    expect(toDateString(new Date(2026, 11, 20))).toBe("2026-12-20");
    expect(toDateString(new Date(2026, 0, 5))).toBe("2026-01-05");
  });

  it("adds and subtracts days accurately across month boundaries", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("computes correct weekday index (0=Sun..6=Sat)", () => {
    expect(weekdayOf("2026-12-20")).toBe(0); // Sunday
    expect(weekdayOf("2026-12-21")).toBe(1); // Monday
  });

  it("builds a contiguous N-day trailing date window", () => {
    const window = lastDays(4, "2026-12-20");
    expect(window).toEqual(["2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20"]);
  });

  it("validates real calendar dates and rejects impossible dates", () => {
    expect(isValidDateString("2026-12-20")).toBe(true);
    expect(isValidDateString("2024-02-29")).toBe(true); // leap year
    expect(isValidDateString("2026-02-29")).toBe(false); // non-leap year
    expect(isValidDateString("2026-13-01")).toBe(false);
    expect(isValidDateString("20-12-2026")).toBe(false);
  });

  it("enforces 10-min early join and 30-min grace window for video calls", () => {
    // Appointment at 2026-12-22 17:00, 30 min slot => opens 16:50, ends 18:00
    expect(getVideoCallWindow("2026-12-22", "17:00", 30, new Date(2026, 11, 22, 16, 45)).state).toBe("upcoming");
    expect(getVideoCallWindow("2026-12-22", "17:00", 30, new Date(2026, 11, 22, 16, 50)).state).toBe("open");
    expect(getVideoCallWindow("2026-12-22", "17:00", 30, new Date(2026, 11, 22, 17, 55)).state).toBe("open");
    expect(getVideoCallWindow("2026-12-22", "17:00", 30, new Date(2026, 11, 22, 18, 1)).state).toBe("expired");
  });

  it("computes human-readable appointment countdowns and ends cleanly without negative values", () => {
    expect(getAppointmentCountdown("2026-12-22", "17:00", 30, new Date(2026, 11, 22, 15, 30))).toEqual({
      phase: "upcoming",
      label: "1h 30m left",
    });
    expect(getAppointmentCountdown("2026-12-22", "17:00", 30, new Date(2026, 11, 22, 17, 15))).toEqual({
      phase: "live",
      label: "In progress",
    });
    expect(getAppointmentCountdown("2026-12-22", "17:00", 30, new Date(2026, 11, 22, 18, 10))).toEqual({
      phase: "ended",
      label: "Time ended",
    });
  });
});
