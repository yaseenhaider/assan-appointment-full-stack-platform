import mongoose from "mongoose";
import { connectToDatabase } from "../config/mongodb";
import Notification, { type INotification } from "../models/Notification";
import type { NotificationDTO } from "@/shared/types";

function toDTO(doc: INotification): NotificationDTO {
  return {
    id: doc._id.toString(),
    title: doc.title,
    message: doc.message,
    href: doc.href,
    read: doc.read,
    createdAt: doc.createdAt.toISOString(),
  };
}

export async function createNotification(params: {
  userId: string;
  title: string;
  message: string;
  href: string;
}): Promise<void> {
  try {
    await connectToDatabase();
    await Notification.create({
      user: new mongoose.Types.ObjectId(params.userId),
      title: params.title,
      message: params.message,
      href: params.href,
      read: false,
    });
  } catch (error) {
    console.error("Create notification failed:", error);
  }
}

export async function listNotifications(
  userId: string,
  limit = 20
): Promise<{ notifications: NotificationDTO[]; unreadCount: number }> {
  await connectToDatabase();
  const [rows, unreadCount] = await Promise.all([
    Notification.find({ user: userId }).sort({ createdAt: -1 }).limit(limit).lean<INotification[]>(),
    Notification.countDocuments({ user: userId, read: false }),
  ]);
  return { notifications: rows.map(toDTO), unreadCount };
}

export async function markNotificationsRead(userId: string, id?: string): Promise<void> {
  await connectToDatabase();
  if (id && mongoose.isValidObjectId(id)) {
    await Notification.updateOne({ _id: id, user: userId }, { $set: { read: true } });
  } else {
    await Notification.updateMany({ user: userId, read: false }, { $set: { read: true } });
  }
}
