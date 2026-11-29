import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  AUTH_LOCK_COOKIE,
  SESSION_COOKIE,
  verifySessionToken,
} from "@/lib/authSession";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isAuthApi = pathname.startsWith("/api/auth");
  const isApi = pathname.startsWith("/api/");
  const isLoginPage = pathname === "/login";

  const sessionToken = request.cookies.get(SESSION_COOKIE)?.value;
  const sessionUser = verifySessionToken(sessionToken);
  const hasSession = Boolean(sessionUser);
  const isAuthLocked = request.cookies.get(AUTH_LOCK_COOKIE)?.value === "1";

  if (isAuthApi) {
    return NextResponse.next();
  }

  // Strictly block /admin URL access for guests or non-admin users
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (!sessionUser) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    if (sessionUser.role !== "admin") {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  // While on /login without an active session, lock navigation across the app
  if (isLoginPage) {
    const response = NextResponse.next();
    if (!hasSession && !isAuthLocked) {
      response.cookies.set(AUTH_LOCK_COOKIE, "1", {
        httpOnly: true,
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
        path: "/",
      });
    }
    return response;
  }

  // Reject any URL tampering or non-auth requests while auth-locked
  if (isAuthLocked && !hasSession) {
    if (isApi) {
      return NextResponse.json(
        { error: "Authentication in progress. Complete sign in or click Back." },
        { status: 401 }
      );
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|assets/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
