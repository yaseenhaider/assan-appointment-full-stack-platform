import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { connectToDatabase } from "../config/mongodb";
import User from "../models/User";
import { dashboardPath, setAuthCookie, signToken } from "../lib/auth";
import { ensureDoctorProfiles } from "../services/doctor.service";

const STATE_COOKIE = "assan_oauth_state";

function appUrl() {
  return (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
}

function redirectUri() {
  return `${appUrl()}/api/auth/google/callback`;
}

function toLogin(error: string) {
  const response = NextResponse.redirect(`${appUrl()}/login?error=${error}`);
  response.cookies.set({ name: STATE_COOKIE, value: "", maxAge: 0, path: "/" });
  return response;
}

export async function handleGoogleStart(request: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId || !process.env.GOOGLE_CLIENT_SECRET) {
    return toLogin("google_not_configured");
  }

  const role = request.nextUrl.searchParams.get("role") === "doctor" ? "doctor" : "patient";
  const state = crypto.randomBytes(24).toString("hex");

  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri());
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", state);
  url.searchParams.set("prompt", "select_account");

  const response = NextResponse.redirect(url);
  response.cookies.set({
    name: STATE_COOKIE,
    value: `${state}:${role}`,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 600,
    path: "/",
  });
  return response;
}

interface GoogleProfile {
  sub: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
}

export async function handleGoogleCallback(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  if (params.get("error")) return toLogin("access_denied");

  const code = params.get("code");
  const state = params.get("state");
  const [savedState, savedRole] = (request.cookies.get(STATE_COOKIE)?.value ?? "").split(":");

  if (!code || !state || !savedState || state !== savedState) return toLogin("google_failed");

  try {
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID ?? "",
        client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
        redirect_uri: redirectUri(),
        grant_type: "authorization_code",
      }),
    });
    if (!tokenResponse.ok) return toLogin("google_failed");

    const { access_token } = (await tokenResponse.json()) as { access_token?: string };
    if (!access_token) return toLogin("google_failed");

    const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${access_token}` },
    });
    if (!profileResponse.ok) return toLogin("google_failed");

    const profile = (await profileResponse.json()) as GoogleProfile;
    if (!profile.sub || !profile.email || !profile.email_verified) return toLogin("google_failed");

    const email = profile.email.toLowerCase();
    await connectToDatabase();

    let user = await User.findOne({ $or: [{ googleId: profile.sub }, { email }] });

    if (user) {
      if (!user.googleId) user.googleId = profile.sub;
      if (!user.avatar && profile.picture) user.avatar = profile.picture;
      await user.save();
    } else {
      // Self-registration is limited to patient or doctor, never admin.
      const role = savedRole === "doctor" ? "doctor" : "patient";
      user = await User.create({
        name: profile.name || email.split("@")[0],
        email,
        googleId: profile.sub,
        avatar: profile.picture,
        role,
      });
      if (role === "doctor") await ensureDoctorProfiles([user._id.toString()]);
    }

    const response = NextResponse.redirect(`${appUrl()}${dashboardPath(user.role)}`);
    setAuthCookie(response, await signToken(user._id.toString(), user.role));
    response.cookies.set({ name: STATE_COOKIE, value: "", maxAge: 0, path: "/" });
    return response;
  } catch (error) {
    console.error("Google sign-in failed:", error);
    return toLogin("google_failed");
  }
}
