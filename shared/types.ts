export type UserRole = "admin" | "doctor" | "patient";
export type AppointmentStatus = "Pending" | "Confirmed" | "Completed" | "Rejected" | "Cancelled";
export type AppointmentType = "In-Person" | "Video";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  createdAt: string;
}

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  createdAt: string;
}

export interface ProfileDTO {
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  phone: string;
  gender: string;
  dateOfBirth: string;
  city: string;
}

export interface DoctorProfileDTO {
  specialty: string;
  hospital: string;
  experience: number;
  fee: number;
  bio: string;
  workingDays: number[];
  startTime: string;
  endTime: string;
  slotMinutes: number;
  acceptingBookings: boolean;
}

export interface DoctorDTO extends DoctorProfileDTO {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  city?: string;
  phone?: string;
}

export interface PersonRef {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  phone?: string;
}

export interface MedicineItem {
  name: string;
  dosage: string;
  duration: string;
  instructions?: string;
}

export interface PrescriptionDTO {
  diagnosis: string;
  medicines: MedicineItem[];
  notes: string;
  prescribedAt: string;
}

export interface AppointmentDTO {
  id: string;
  date: string;
  time: string;
  slotMinutes?: number;
  type: AppointmentType;
  reason: string;
  status: AppointmentStatus;
  cancelledBy?: UserRole;
  prescription?: PrescriptionDTO;
  fee: number;
  createdAt: string;
  patient: PersonRef;
  doctor: PersonRef & { specialty: string; hospital: string };
}

export interface DoctorMonthlyReportDTO {
  month: string;
  doctor: {
    name: string;
    specialty: string;
    hospital: string;
    email: string;
  };
  summary: {
    totalAppointments: number;
    patientsChecked: number;
    uniquePatients: number;
    upcoming: number;
    cancelled: number;
    videoVisits: number;
    inPersonVisits: number;
    revenue: number;
    prescriptionsIssued: number;
  };
  appointments: AppointmentDTO[];
}

export interface ChartPoint {
  label: string;
  value: number;
}

export type StatusBreakdown = Record<AppointmentStatus, number>;

export interface SlotDTO {
  time: string;
  available: boolean;
}
