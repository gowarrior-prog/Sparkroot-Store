import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  AUTH_LOCK_COOKIE,
  SESSION_COOKIE,
  verifySessionToken,
} from "@/lib/authSession";
import { getSiteBlankStatus } from "@/lib/siteStatus";

const BLANK_404_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>404: This page could not be found.</title>
  <style>
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,sans-serif;background:#fff;color:#111}
    @media (prefers-color-scheme:dark){body{background:#000;color:#fff}}
    .wrap{display:flex;align-items:center;gap:16px;padding:24px}
    h1{margin:0;font-size:24px;font-weight:600;padding-right:16px;border-right:1px solid currentColor}
    p{margin:0;font-size:14px;opacity:.75}
  </style>
</head>
<body>
  <div class="wrap">
    <h1>404</h1>
    <p>This page could not be found.</p>
  </div>
</body>
</html>`;

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isAuthApi = pathname.startsWith("/api/auth");
  const isOAuthCallback = pathname === "/auth/callback";
  const isSettingsApi = pathname === "/api/settings";
  const isApi = pathname.startsWith("/api/");
  const isLoginPage = pathname === "/login";
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");

  const sessionToken = request.cookies.get(SESSION_COOKIE)?.value;
  const sessionUser = verifySessionToken(sessionToken);
  const hasSession = Boolean(sessionUser);
  const isAuthLocked = request.cookies.get(AUTH_LOCK_COOKIE)?.value === "1";

  if (isAuthApi || isSettingsApi || isOAuthCallback) {
    return NextResponse.next();
  }

  // Strictly block /admin URL access for guests or non-admin users
  if (isAdminRoute) {
    if (!sessionUser) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    if (sessionUser.role !== "admin") {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  // Global Admin-controlled 404 / Blank Mode for ALL non-admin users (including /login)
  if (sessionUser?.role !== "admin") {
    const siteBlank = await getSiteBlankStatus();
    if (siteBlank) {
      if (isApi) {
        return NextResponse.json({ error: "Not Found" }, { status: 404 });
      }
      return new NextResponse(BLANK_404_HTML, {
        status: 404,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store, must-revalidate",
        },
      });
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
