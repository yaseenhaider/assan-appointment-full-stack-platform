import type { UserRole } from "@/shared/types";

export function formatDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatLongDate(date: Date = new Date()): string {
  return date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function formatCurrency(amount: number): string {
  return `PKR ${amount.toLocaleString("en-US")}`;
}

export function initials(name: string): string {
  return (
    name
      .replace(/^dr\.?\s+/i, "")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "U"
  );
}

export function greeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function doctorTitle(name: string): string {
  return /^dr\.?\s/i.test(name) ? name : `Dr. ${name}`;
}

export function firstName(name: string): string {
  return name.replace(/^dr\.?\s+/i, "").split(" ")[0];
}

export function roleLabel(role: UserRole): string {
  return { admin: "Administrator", doctor: "Doctor", patient: "Patient" }[role];
}
