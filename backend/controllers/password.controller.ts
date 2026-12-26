import crypto from "crypto";
import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "../config/mongodb";
import User from "../models/User";
import { authorize } from "../lib/auth";
import { clientIp, fail, firstIssue, hasValidOrigin, ok, serverError } from "../lib/http";
import { checkRateLimit } from "../lib/rate-limit";
import { sendPasswordResetEmail } from "../lib/mailer";

const FIFTEEN_MINUTES = 15 * 60 * 1000;

const forgotSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
});

const resetSchema = z
  .object({
    token: z.string().min(20, "Invalid or expired reset link"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(72, "Password is too long"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

const changePasswordSchema = z
  .object({
    currentPassword: z.string().optional().default(""),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(72, "Password is too long"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

function hashToken(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

function appUrl(): string {
  return (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
}

export async function handleForgotPassword(request: NextRequest) {
  if (!hasValidOrigin(request)) return fail("Invalid request origin", 403);

  try {
    const parsed = forgotSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(firstIssue(parsed.error));
    const { email } = parsed.data;

    const limit = checkRateLimit(`forgot:${clientIp(request)}:${email}`, 5, FIFTEEN_MINUTES);
    if (!limit.allowed) {
      return fail(`Too many requests. Try again in ${limit.retryAfter} seconds.`, 429);
    }

    await connectToDatabase();
    const user = await User.findOne({ email });

    const genericMessage =
      "If an account exists for this email, a password reset link has been sent.";

    if (!user) {
      return ok({ message: genericMessage });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    user.resetPasswordToken = hashToken(rawToken);
    user.resetPasswordExpires = new Date(Date.now() + FIFTEEN_MINUTES);
    await user.save();

    const resetUrl = `${appUrl()}/reset-password?token=${rawToken}`;
    const { delivered } = await sendPasswordResetEmail(user.email, user.name, resetUrl);

    return ok({
      message: genericMessage,
      ...(process.env.NODE_ENV !== "production" && !delivered ? { devResetUrl: resetUrl } : {}),
    });
  } catch (error) {
    return serverError("Forgot password failed:", error);
  }
}

export async function handleResetPassword(request: NextRequest) {
  if (!hasValidOrigin(request)) return fail("Invalid request origin", 403);

  const limit = checkRateLimit(`reset:${clientIp(request)}`, 10, FIFTEEN_MINUTES);
  if (!limit.allowed) {
    return fail(`Too many attempts. Try again in ${limit.retryAfter} seconds.`, 429);
  }

  try {
    const parsed = resetSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(firstIssue(parsed.error));
    const { token, password } = parsed.data;

    await connectToDatabase();
    const user = await User.findOne({
      resetPasswordToken: hashToken(token),
      resetPasswordExpires: { $gt: new Date() },
    }).select("+resetPasswordToken +resetPasswordExpires");

    if (!user) {
      return fail("Reset link is invalid or has expired. Please request a new one.", 400);
    }

    user.password = await bcrypt.hash(password, 12);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    return ok({ message: "Password reset successfully. You can now sign in." });
  } catch (error) {
    return serverError("Reset password failed:", error);
  }
}

export async function handleChangePassword(request: NextRequest) {
  if (!hasValidOrigin(request)) return fail("Invalid request origin", 403);

  const auth = await authorize();
  if (!auth.ok) return auth.response;

  const limit = checkRateLimit(`chpwd:${auth.user.id}`, 8, FIFTEEN_MINUTES);
  if (!limit.allowed) {
    return fail(`Too many attempts. Try again in ${limit.retryAfter} seconds.`, 429);
  }

  try {
    const parsed = changePasswordSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(firstIssue(parsed.error));
    const { currentPassword, newPassword } = parsed.data;

    await connectToDatabase();
    const user = await User.findById(auth.user.id).select("+password");
    if (!user) return fail("Account not found", 404);

    if (user.password) {
      if (!currentPassword) return fail("Enter your current password");
      const matches = await bcrypt.compare(currentPassword, user.password);
      if (!matches) return fail("Current password is incorrect", 400);
    }

    user.password = await bcrypt.hash(newPassword, 12);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    return ok({ message: "Password updated successfully" });
  } catch (error) {
    return serverError("Change password failed:", error);
  }
}
