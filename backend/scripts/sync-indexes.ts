import path from "path";
import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../models/User";
import Appointment from "../models/Appointment";
import DoctorProfile from "../models/DoctorProfile";
import Review from "../models/Review";
import Notification from "../models/Notification";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("Error: MONGODB_URI is not set in .env.local");
    process.exit(1);
  }

  try {
    await mongoose.connect(uri, { bufferCommands: false });
    const models = [User, Appointment, DoctorProfile, Review, Notification];
    for (const model of models) {
      await model.createIndexes();
      console.log(`Indexes ready: ${model.modelName}`);
    }
  } catch (error) {
    console.error("Index sync failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

void main();
