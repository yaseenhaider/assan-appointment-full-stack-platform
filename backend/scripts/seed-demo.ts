import path from "path";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import User from "../models/User";
import DoctorProfile from "../models/DoctorProfile";
import Appointment from "../models/Appointment";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const LEGACY_DUMMY_DOCTOR_EMAILS = [
  "ayesha.khan@assan.com",
  "tariq.mehmood@assan.com",
  "sana.farooq@assan.com",
  "bilal.siddiqui@assan.com",
  "hina.raza@assan.com",
  "test.doctor@example.com",
  "sarah.jenkins@example.com",
  "marcus.vance@example.com",
  "emily.chen@example.com",
  "tariq.mehmood@example.com",
];

const SAHIWAL_DOCTORS = [
  {
    name: "Dr. Muhammad Ahmad, MD",
    email: "muhammad.ahmad@assan.com",
    city: "Sahiwal",
    phone: "",
    specialty: "Medical Specialist & Endocrinologist",
    hospital: "National Hospital and Diagnostics, Police Line Rd, Muhammadi Colony, Sahiwal",
    experience: 10,
    fee: 2500,
    workingDays: [1, 2, 3, 4, 5, 6],
    startTime: "17:00",
    endTime: "19:30",
    slotMinutes: 30,
    bio: "Board-qualified Medical Specialist and Endocrinologist focused on the diagnosis and long-term management of diabetes, thyroid disorders, hypertension, and complex metabolic conditions. Dedicated to evidence-based internal medicine and personalized care plans.",
  },
  {
    name: "Dr. Ayesha Sajjad",
    email: "ayesha.sajjad@assan.com",
    city: "Sahiwal",
    phone: "0315 0402122",
    specialty: "Dermatology",
    hospital: "23-C Main Fateh Sher Road, Fateh Sher Colony, Sahiwal",
    experience: 8,
    fee: 2000,
    workingDays: [1, 2, 3, 4, 5, 6],
    startTime: "09:00",
    endTime: "17:00",
    slotMinutes: 30,
    bio: "Consultant Dermatologist specializing in clinical and aesthetic dermatology for adults and children. Areas of focus include acne and scar revision, eczema, pigmentation disorders, hair restoration (PRP), nail infections, and laser skin procedures.",
  },
  {
    name: "Dr. Sana Javaid",
    email: "sana.javaid@assan.com",
    city: "Sahiwal",
    phone: "0345 9685867",
    specialty: "Physiotherapy",
    hospital: "Qureshi Hospital Mall, Mandi Chowk, near Race Course Hotel, Sahiwal",
    experience: 7,
    fee: 1500,
    workingDays: [0, 1, 2, 3, 4, 5, 6],
    startTime: "09:00",
    endTime: "21:00",
    slotMinutes: 30,
    bio: "Specialist Physiotherapist providing musculoskeletal rehabilitation, post-surgical and post-fracture recovery, neurological rehabilitation, and chronic pain management for back, neck, and joint conditions using manual therapy and targeted exercise protocols.",
  },
  {
    name: "Dr. Hassam Bin Munawar",
    email: "hassam.munawar@assan.com",
    city: "Sahiwal",
    phone: "",
    specialty: "General Physician",
    hospital: "Old Chungi, DHQ Road, near Wamiq Hospital, Fateh Sher Colony, Sahiwal",
    experience: 6,
    fee: 1500,
    workingDays: [0, 1, 2, 3, 4, 5, 6],
    startTime: "17:00",
    endTime: "22:00",
    slotMinutes: 30,
    bio: "Primary care physician delivering comprehensive clinical evaluations, acute illness treatment, chronic disease monitoring, and preventive health consultations with a patient-centered approach.",
  },
];

async function seedDemo() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("Error: MONGODB_URI is not set in .env.local");
    process.exit(1);
  }

  try {
    await mongoose.connect(uri, { bufferCommands: false });

    // 1. Remove old dummy doctors, their doctor profiles, and their appointments
    const oldDummyDoctors = await User.find({
      email: { $in: LEGACY_DUMMY_DOCTOR_EMAILS },
    }).select("_id");
    const oldDummyIds = oldDummyDoctors.map((u) => u._id);

    if (oldDummyIds.length > 0) {
      await Appointment.deleteMany({ doctor: { $in: oldDummyIds } });
      await DoctorProfile.deleteMany({ user: { $in: oldDummyIds } });
      await User.deleteMany({ _id: { $in: oldDummyIds } });
      console.log(`Removed ${oldDummyIds.length} old dummy doctor(s) and their dummy appointments.`);
    }

    // Also remove any orphaned appointments pointing to deleted doctors
    const validDoctorIds = (await User.find({ role: "doctor" }).select("_id")).map((u) => u._id);
    await Appointment.deleteMany({
      $or: [
        { patient: { $exists: false } },
        { doctor: { $exists: false } },
        { doctor: { $nin: validDoctorIds } },
      ],
    });

    // 2. Upsert the 4 Sahiwal doctors
    const doctorPassword = await bcrypt.hash("Doctor123!", 12);

    for (const doc of SAHIWAL_DOCTORS) {
      let user = await User.findOne({ email: doc.email });
      if (!user) {
        user = await User.create({
          name: doc.name,
          email: doc.email,
          password: doctorPassword,
          role: "doctor",
          city: doc.city,
          phone: doc.phone,
        });
      } else {
        user.name = doc.name;
        user.role = "doctor";
        user.city = doc.city;
        user.phone = doc.phone;
        await user.save();
      }

      await DoctorProfile.findOneAndUpdate(
        { user: user._id },
        {
          $set: {
            user: user._id,
            specialty: doc.specialty,
            hospital: doc.hospital,
            experience: doc.experience,
            fee: doc.fee,
            workingDays: doc.workingDays,
            startTime: doc.startTime,
            endTime: doc.endTime,
            slotMinutes: doc.slotMinutes,
            acceptingBookings: true,
            bio: doc.bio,
          },
        },
        { upsert: true, new: true }
      );
    }

    console.log(`Seeded ${SAHIWAL_DOCTORS.length} Sahiwal specialist doctors.`);
  } catch (error) {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

void seedDemo();
