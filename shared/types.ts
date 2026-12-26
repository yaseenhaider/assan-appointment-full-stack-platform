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

export interface ReviewDTO {
  id: string;
  rating: number;
  comment: string;
  patientName: string;
  createdAt: string;
}

export interface DoctorDTO extends DoctorProfileDTO {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  city?: string;
  phone?: string;
  rating?: number;
  reviewCount?: number;
  recentReviews?: ReviewDTO[];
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

export interface AttachmentDTO {
  name: string;
  dataUrl?: string;
  uploadedAt: string;
}

export interface NotificationDTO {
  id: string;
  title: string;
  message: string;
  href: string;
  read: boolean;
  createdAt: string;
}

export interface RescheduleInfoDTO {
  fromDate: string;
  fromTime: string;
  reason: string;
  rescheduledAt: string;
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
  rescheduled?: RescheduleInfoDTO;
  prescription?: PrescriptionDTO;
  attachment?: AttachmentDTO;
  review?: {
    rating: number;
    comment: string;
    createdAt: string;
  };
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
