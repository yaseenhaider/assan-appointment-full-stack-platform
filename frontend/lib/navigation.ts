export type NavIcon =
  | "dashboard"
  | "doctors"
  | "calendar"
  | "clock"
  | "patients"
  | "reports"
  | "users"
  | "profile";

export interface NavItem {
  label: string;
  href: string;
  icon: NavIcon;
}

export const PATIENT_NAV: NavItem[] = [
  { label: "Overview", href: "/dashboard/patient", icon: "dashboard" },
  { label: "Find Doctors", href: "/dashboard/patient/doctors", icon: "doctors" },
  { label: "Appointments", href: "/dashboard/patient/appointments", icon: "calendar" },
  { label: "Profile", href: "/dashboard/patient/profile", icon: "profile" },
];

export const DOCTOR_NAV: NavItem[] = [
  { label: "Overview", href: "/dashboard/doctor", icon: "dashboard" },
  { label: "Appointments", href: "/dashboard/doctor/appointments", icon: "calendar" },
  { label: "Availability", href: "/dashboard/doctor/availability", icon: "clock" },
  { label: "Patients", href: "/dashboard/doctor/patients", icon: "patients" },
  { label: "Reports", href: "/dashboard/doctor/reports", icon: "reports" },
  { label: "Profile", href: "/dashboard/doctor/profile", icon: "profile" },
];

export const ADMIN_NAV: NavItem[] = [
  { label: "Overview", href: "/dashboard/admin", icon: "dashboard" },
  { label: "Users", href: "/dashboard/admin/users", icon: "users" },
  { label: "Appointments", href: "/dashboard/admin/appointments", icon: "calendar" },
  { label: "Profile", href: "/dashboard/admin/profile", icon: "profile" },
];
