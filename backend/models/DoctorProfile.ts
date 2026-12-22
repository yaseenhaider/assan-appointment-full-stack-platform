import mongoose, { Schema, Model, Types } from "mongoose";

export interface IDoctorProfile {
  _id: Types.ObjectId;
  user: Types.ObjectId;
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

const DoctorProfileSchema = new Schema<IDoctorProfile>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    specialty: { type: String, default: "General Physician", trim: true },
    hospital: { type: String, default: "", trim: true },
    experience: { type: Number, default: 0, min: 0 },
    fee: { type: Number, default: 0, min: 0 },
    bio: { type: String, default: "", maxlength: 600 },
    workingDays: { type: [Number], default: [1, 2, 3, 4, 5] },
    startTime: { type: String, default: "09:00" },
    endTime: { type: String, default: "17:00" },
    slotMinutes: { type: Number, default: 30 },
    acceptingBookings: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const DoctorProfile: Model<IDoctorProfile> =
  (mongoose.models.DoctorProfile as Model<IDoctorProfile>) ||
  mongoose.model<IDoctorProfile>("DoctorProfile", DoctorProfileSchema);

export default DoctorProfile;
