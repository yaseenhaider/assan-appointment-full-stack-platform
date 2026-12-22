import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const AUTH_COOKIE = "assan_auth_token";
const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "dev-only-secret-change-before-production-32chars"
);

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(AUTH_COOKIE)?.value;

  let payload: { userId: string; role: string } | null = null;
  if (token) {
    try {
      const verified = await jwtVerify(token, SECRET);
      if (typeof verified.payload.userId === "string" && typeof verified.payload.role === "string") {
        payload = { userId: verified.payload.userId, role: verified.payload.role };
      }
    } catch {
      payload = null;
    }
  }

  if (pathname === "/dashboard") {
    if (!payload) return NextResponse.redirect(new URL("/login", request.url));
    return NextResponse.redirect(new URL(`/dashboard/${payload.role}`, request.url));
  }

  for (const role of ["admin", "doctor", "patient"] as const) {
    if (pathname.startsWith(`/dashboard/${role}`)) {
      if (!payload) {
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("from", pathname);
        return NextResponse.redirect(loginUrl);
      }
      if (payload.role !== role) {
        return NextResponse.redirect(new URL("/unauthorized", request.url));
      }
    }
  }

  if ((pathname === "/login" || pathname === "/signup") && payload?.role) {
    return NextResponse.redirect(new URL(`/dashboard/${payload.role}`, request.url));
  }

  const response = NextResponse.next();
  if (pathname.startsWith("/dashboard")) {
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
  }
  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/signup"],
};
