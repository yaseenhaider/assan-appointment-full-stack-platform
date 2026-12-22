import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectToDatabase } from "../config/mongodb";
import User from "../models/User";
import {
  authorize,
  clearAuthCookie,
  dashboardPath,
  setAuthCookie,
  signToken,
} from "../lib/auth";
import { checkRateLimit, clearRateLimit } from "../lib/rate-limit";
import { clientIp, fail, firstIssue, hasValidOrigin, ok, serverError } from "../lib/http";
import { ensureDoctorProfiles } from "../services/doctor.service";

const TEN_MINUTES = 10 * 60 * 1000;

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your full name").max(80, "Name is too long"),
    email: z.string().trim().toLowerCase().email("Enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(72, "Password is too long"),
    confirmPassword: z.string(),
    role: z.enum(["patient", "doctor"], {
      errorMap: () => ({ message: "Select Patient or Doctor" }),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});

export async function handleRegister(request: NextRequest) {
  if (!hasValidOrigin(request)) return fail("Invalid request origin", 403);

  try {
    const parsed = registerSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(firstIssue(parsed.error));
    const { name, email, password, role } = parsed.data;

    const limit = checkRateLimit(`register:${clientIp(request)}`, 10, TEN_MINUTES);
    if (!limit.allowed) {
      return fail(`Too many attempts. Try again in ${limit.retryAfter} seconds.`, 429);
    }

    await connectToDatabase();

    if (await User.exists({ email })) {
      return fail("An account with this email already exists", 409);
    }

    const user = await User.create({
      name,
      email,
      password: await bcrypt.hash(password, 12),
      role,
    });

    if (role === "doctor") await ensureDoctorProfiles([user._id.toString()]);

    const response = ok(
      {
        user: { id: user._id.toString(), name: user.name, email: user.email, role: user.role },
        redirectTo: dashboardPath(user.role),
      },
      201
    );
    setAuthCookie(response, await signToken(user._id.toString(), user.role));
    return response;
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      return fail("An account with this email already exists", 409);
    }
    return serverError("Register failed:", error);
  }
}

export async function handleLogin(request: NextRequest) {
  if (!hasValidOrigin(request)) return fail("Invalid request origin", 403);

  try {
    const parsed = loginSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(firstIssue(parsed.error));
    const { email, password } = parsed.data;

    const key = `login:${clientIp(request)}:${email}`;
    const limit = checkRateLimit(key, 8, TEN_MINUTES);
    if (!limit.allowed) {
      return fail(`Too many attempts. Try again in ${limit.retryAfter} seconds.`, 429);
    }

    await connectToDatabase();
    const user = await User.findOne({ email }).select("+password");
    const valid = user?.password ? await bcrypt.compare(password, user.password) : false;

    if (!user || !valid) return fail("Invalid email or password", 401);

    clearRateLimit(key);

    const response = ok({
      user: { id: user._id.toString(), name: user.name, email: user.email, role: user.role },
      redirectTo: dashboardPath(user.role),
    });
    setAuthCookie(response, await signToken(user._id.toString(), user.role));
    return response;
  } catch (error) {
    return serverError("Login failed:", error);
  }
}

export async function handleLogout(request: NextRequest) {
  if (!hasValidOrigin(request)) return fail("Invalid request origin", 403);
  const response = ok({ success: true });
  clearAuthCookie(response);
  return response;
}

export async function handleMe() {
  const auth = await authorize();
  if (!auth.ok) return auth.response;
  return ok({ user: auth.user });
}
