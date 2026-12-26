import mongoose, { Schema, Model, Types } from "mongoose";
import type { AppointmentStatus, AppointmentType, MedicineItem, UserRole } from "@/shared/types";

export interface IPrescription {
  diagnosis: string;
  medicines: MedicineItem[];
  notes: string;
  prescribedAt: Date;
}

export interface IAttachment {
  name: string;
  dataUrl: string;
  uploadedAt: Date;
}

export interface IRescheduleInfo {
  fromDate: string;
  fromTime: string;
  reason: string;
  rescheduledAt: Date;
}

export interface IAppointment {
  _id: Types.ObjectId;
  patient: Types.ObjectId;
  doctor: Types.ObjectId;
  date: string;
  time: string;
  type: AppointmentType;
  reason: string;
  status: AppointmentStatus;
  cancelledBy?: UserRole;
  rescheduled?: IRescheduleInfo;
  prescription?: IPrescription;
  attachment?: IAttachment;
  fee: number;
  slotKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const MedicineSchema = new Schema<MedicineItem>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    dosage: { type: String, required: true, trim: true, maxlength: 120 },
    duration: { type: String, required: true, trim: true, maxlength: 80 },
    instructions: { type: String, default: "", trim: true, maxlength: 200 },
  },
  { _id: false }
);

const PrescriptionSchema = new Schema<IPrescription>(
  {
    diagnosis: { type: String, required: true, trim: true, maxlength: 200 },
    medicines: { type: [MedicineSchema], default: [] },
    notes: { type: String, default: "", trim: true, maxlength: 500 },
    prescribedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const AttachmentSchema = new Schema<IAttachment>(
  {
    name: { type: String, required: true, trim: true, maxlength: 140 },
    dataUrl: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const RescheduleSchema = new Schema<IRescheduleInfo>(
  {
    fromDate: { type: String, required: true },
    fromTime: { type: String, required: true },
    reason: { type: String, required: true, trim: true, maxlength: 250 },
    rescheduledAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const AppointmentSchema = new Schema<IAppointment>(
  {
    patient: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    doctor: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    date: { type: String, required: true, index: true },
    time: { type: String, required: true },
    type: { type: String, enum: ["In-Person", "Video"], default: "In-Person" },
    reason: { type: String, default: "", maxlength: 300 },
    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Completed", "Rejected", "Cancelled"],
      default: "Pending",
      index: true,
    },
    cancelledBy: {
      type: String,
      enum: ["patient", "doctor", "admin"],
    },
    rescheduled: { type: RescheduleSchema },
    prescription: { type: PrescriptionSchema },
    attachment: { type: AttachmentSchema },
    fee: { type: Number, default: 0 },
    // Set only while a slot is held. The unique sparse index prevents double booking.
    slotKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true }
);

AppointmentSchema.index({ patient: 1, date: -1, time: -1 });
AppointmentSchema.index({ doctor: 1, date: 1, time: 1 });

const existing = mongoose.models.Appointment as Model<IAppointment> | undefined;
if (
  existing &&
  (!existing.schema.path("prescription") ||
    !existing.schema.path("cancelledBy") ||
    !existing.schema.path("attachment") ||
    !existing.schema.path("rescheduled"))
) {
  delete mongoose.models.Appointment;
}

const Appointment: Model<IAppointment> =
  (mongoose.models.Appointment as Model<IAppointment>) ||
  mongoose.model<IAppointment>("Appointment", AppointmentSchema);

export default Appointment;
