import { NextRequest, NextResponse } from "next/server";
import type { ZodError } from "zod";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function serverError(label: string, error: unknown) {
  console.error(label, error);
  return fail("Something went wrong. Please try again.", 500);
}

export function firstIssue(error: ZodError): string {
  return error.issues[0]?.message ?? "Invalid request";
}

/**
 * CSRF protection for cookie-authenticated requests that change data:
 * browsers always send Origin on these, and it must match our own host.
 */
export function hasValidOrigin(request: NextRequest): boolean {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).host === host;
    } catch {
      return false;
    }
  }
  return true;
}

export function clientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded ? forwarded.split(",")[0].trim() : "local";
}
