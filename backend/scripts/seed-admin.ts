import path from "path";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import User from "../models/User";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

async function seedAdmin() {
  const uri = process.env.MONGODB_URI;
  const name = process.env.ADMIN_NAME?.trim() || "System Administrator";
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!uri) {
    console.error("Error: MONGODB_URI is not set in .env.local");
    process.exit(1);
  }
  if (!email || !password) {
    console.error("Error: ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env.local");
    process.exit(1);
  }

  try {
    await mongoose.connect(uri, { bufferCommands: false });
    const existing = await User.findOne({ email });

    if (existing) {
      if (existing.role !== "admin") {
        existing.role = "admin";
        await existing.save();
        console.log(`Promoted existing account '${email}' to admin.`);
      } else {
        console.log(`Admin account '${email}' already exists.`);
      }
    } else {
      await User.create({
        name,
        email,
        password: await bcrypt.hash(password, 12),
        role: "admin",
      });
      console.log(`Created admin account '${email}'.`);
    }
  } catch (error) {
    console.error("Admin seed failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

void seedAdmin();
