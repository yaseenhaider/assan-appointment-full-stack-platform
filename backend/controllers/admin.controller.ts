import { NextRequest } from "next/server";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { connectToDatabase } from "../config/mongodb";
import User, { type IUser } from "../models/User";
import { authorize } from "../lib/auth";
import { fail, firstIssue, hasValidOrigin, ok, serverError } from "../lib/http";
import { ensureDoctorProfiles } from "../services/doctor.service";
import type { UserDTO } from "@/shared/types";

const roleSchema = z.object({
  role: z.enum(["admin", "doctor", "patient"], {
    errorMap: () => ({ message: "Select a valid role" }),
  }),
});

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function handleListUsers(request: NextRequest) {
  const auth = await authorize(["admin"]);
  if (!auth.ok) return auth.response;

  try {
    const params = request.nextUrl.searchParams;
    const search = params.get("search")?.trim() ?? "";
    const role = params.get("role") ?? "";
    const page = Math.max(1, parseInt(params.get("page") ?? "1", 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(params.get("limit") ?? "10", 10) || 10));

    const filter: Record<string, unknown> = {};
    if (search) {
      const pattern = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ name: pattern }, { email: pattern }];
    }
    if (["admin", "doctor", "patient"].includes(role)) filter.role = role;

    await connectToDatabase();
    const [rows, total] = await Promise.all([
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean<IUser[]>(),
      User.countDocuments(filter),
    ]);

    const users: UserDTO[] = rows.map((u) => ({
      id: u._id.toString(),
      name: u.name,
      email: u.email,
      role: u.role,
      avatar: u.avatar || undefined,
      createdAt: u.createdAt.toISOString(),
    }));

    return ok({
      users,
      pagination: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (error) {
    return serverError("List users failed:", error);
  }
}

export async function handleUpdateUserRole(request: NextRequest, id: string) {
  if (!hasValidOrigin(request)) return fail("Invalid request origin", 403);

  const auth = await authorize(["admin"]);
  if (!auth.ok) return auth.response;
  if (!isValidObjectId(id)) return fail("User not found", 404);

  try {
    const parsed = roleSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(firstIssue(parsed.error));
    const { role } = parsed.data;

    await connectToDatabase();
    const target = await User.findById(id);
    if (!target) return fail("User not found", 404);

    if (target.role === role) return ok({ user: { id, role } });

    if (target._id.toString() === auth.user.id) {
      return fail("You cannot change your own role");
    }
    if (target.role === "admin" && (await User.countDocuments({ role: "admin" })) <= 1) {
      return fail("The last administrator cannot be demoted");
    }

    target.role = role;
    await target.save();
    if (role === "doctor") await ensureDoctorProfiles([id]);

    return ok({ user: { id, role } });
  } catch (error) {
    return serverError("Update role failed:", error);
  }
}
