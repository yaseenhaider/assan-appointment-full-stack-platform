import { cache } from "react";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../config/mongodb";
import User, { type IUser } from "../models/User";
import type { SessionUser, UserRole } from "@/shared/types";

const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "dev-only-secret-change-before-production-32chars"
);

export const AUTH_COOKIE = "assan_auth_token";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export async function signToken(userId: string, role: UserRole): Promise<string> {
  return new SignJWT({ userId, role })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(SECRET);
}

export async function verifyToken(token: string): Promise<{ userId: string; role: UserRole } | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET);
    if (typeof payload.userId !== "string") return null;
    return { userId: payload.userId, role: payload.role as UserRole };
  } catch {
    return null;
  }
}

export function setAuthCookie(response: NextResponse, token: string) {
  response.cookies.set({
    name: AUTH_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: MAX_AGE_SECONDS,
    path: "/",
  });
}

export function clearAuthCookie(response: NextResponse) {
  response.cookies.set({
    name: AUTH_COOKIE,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    expires: new Date(0),
    path: "/",
  });
}

export function toSessionUser(user: IUser): SessionUser {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar || undefined,
    createdAt: user.createdAt.toISOString(),
  };
}

export function dashboardPath(role: UserRole): string {
  return `/dashboard/${role}`;
}

/**
 * Resolves the signed-in user. The role is always read from MongoDB, never from the token.
 * Memoized per-request with React cache() so layout + page share a single DB lookup.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = cookies().get(AUTH_COOKIE)?.value;
  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload) return null;

  try {
    await connectToDatabase();
    const user = await User.findById(payload.userId)
      .select("name email role avatar createdAt")
      .lean<IUser>();
    return user ? toSessionUser(user) : null;
  } catch (error) {
    console.error("Could not resolve current user:", error);
    return null;
  }
});

type AuthResult =
  | { ok: true; user: SessionUser }
  | { ok: false; response: NextResponse };

/** For route handlers: returns the user or a ready-to-send 401/403 response. */
export async function authorize(roles?: UserRole[]): Promise<AuthResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Please sign in to continue" }, { status: 401 }),
    };
  }
  if (roles && !roles.includes(user.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "You do not have permission to perform this action" },
        { status: 403 }
      ),
    };
  }
  return { ok: true, user };
}

/** For server components: redirects instead of returning a response. */
export async function requirePageUser(role: UserRole): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== role) redirect("/unauthorized");
  return user;
}
