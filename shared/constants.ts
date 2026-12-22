import type { AppointmentStatus } from "./types";

export const APPOINTMENT_STATUSES: AppointmentStatus[] = [
  "Pending",
  "Confirmed",
  "Completed",
  "Rejected",
  "Cancelled",
];

export const ACTIVE_STATUSES: AppointmentStatus[] = ["Pending", "Confirmed"];

export const SLOT_OPTIONS = [10, 15, 20, 30, 45, 60];

export const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Display order for the week picker (Monday first).
export const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

export const SPECIALTIES = [
  "General Physician",
  "Medical Specialist & Endocrinologist",
  "Cardiology",
  "Dermatology",
  "Physiotherapy",
  "Neurology",
  "Pediatrics",
  "Gynecology",
  "Orthopedics",
  "ENT",
  "Psychiatry",
  "Dentistry",
];
