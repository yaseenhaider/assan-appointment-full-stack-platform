import { describe, expect, it } from "vitest";
import { fromMinutes, generateSlots, toMinutes } from "@/shared/slots";

describe("shared/slots — Time Slot Utilities", () => {
  it("converts HH:MM strings to total minutes", () => {
    expect(toMinutes("00:00")).toBe(0);
    expect(toMinutes("09:30")).toBe(570);
    expect(toMinutes("17:45")).toBe(1065);
  });

  it("converts total minutes back to zero-padded HH:MM format", () => {
    expect(fromMinutes(0)).toBe("00:00");
    expect(fromMinutes(540)).toBe("09:00");
    expect(fromMinutes(1050)).toBe("17:30");
  });

  it("generates 30-minute consultation slots for evening clinic hours (17:00–19:30)", () => {
    expect(generateSlots("17:00", "19:30", 30)).toEqual([
      "17:00",
      "17:30",
      "18:00",
      "18:30",
      "19:00",
    ]);
  });

  it("returns empty array when range is shorter than slot duration", () => {
    expect(generateSlots("10:00", "10:15", 30)).toEqual([]);
    expect(generateSlots("14:00", "12:00", 30)).toEqual([]);
  });
});
