import { describe, expect, it } from "vitest";
import {
  doctorTitle,
  firstName,
  formatCurrency,
  formatDate,
  formatTime,
  greeting,
  initials,
  roleLabel,
} from "@/frontend/lib/format";

describe("frontend/lib/format — Display Formatting Utilities", () => {
  it("formats 24-hour time into 12-hour AM/PM strings", () => {
    expect(formatTime("00:00")).toBe("12:00 AM");
    expect(formatTime("09:30")).toBe("9:30 AM");
    expect(formatTime("12:00")).toBe("12:00 PM");
    expect(formatTime("17:30")).toBe("5:30 PM");
  });

  it("formats PKR currency values", () => {
    expect(formatCurrency(2500)).toBe("PKR 2,500");
    expect(formatCurrency(0)).toBe("PKR 0");
  });

  it("extracts initials while ignoring Dr. prefix", () => {
    expect(initials("Dr. Muhammad Ahmad")).toBe("MA");
    expect(initials("Ayesha Sajjad")).toBe("AS");
    expect(initials("")).toBe("U");
  });

  it("prefixes doctor title without duplicating Dr.", () => {
    expect(doctorTitle("Ayesha Sajjad")).toBe("Dr. Ayesha Sajjad");
    expect(doctorTitle("Dr. Sana Javaid")).toBe("Dr. Sana Javaid");
  });

  it("extracts first name and maps role labels", () => {
    expect(firstName("Dr. Hassam Bin Munawar")).toBe("Hassam");
    expect(roleLabel("admin")).toBe("Administrator");
    expect(roleLabel("doctor")).toBe("Doctor");
    expect(roleLabel("patient")).toBe("Patient");
  });

  it("returns time-appropriate greetings and readable dates", () => {
    expect(greeting(new Date(2026, 11, 20, 9))).toBe("Good morning");
    expect(greeting(new Date(2026, 11, 20, 14))).toBe("Good afternoon");
    expect(greeting(new Date(2026, 11, 20, 20))).toBe("Good evening");
    expect(formatDate("2026-12-20")).toContain("2026");
  });
});
