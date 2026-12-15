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
  <title>404 — Site Down for Maintenance</title>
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
    <p>This site is currently down for maintenance.</p>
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
  const isSetupPage = pathname === "/setup";
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const isAdminApi = pathname.startsWith("/api/admin/");
  const isClientProtectedRoute =
    pathname === "/account" || pathname.startsWith("/account/");

  const sessionToken = request.cookies.get(SESSION_COOKIE)?.value;
  const sessionUser = verifySessionToken(sessionToken);
  const hasSession = Boolean(sessionUser);
  const isAuthLocked = request.cookies.get(AUTH_LOCK_COOKIE)?.value === "1";

  if (isAuthApi || isSettingsApi || isOAuthCallback || isSetupPage) {
    return NextResponse.next();
  }

  // Strictly block /api/admin/* for unauthenticated or non-admin users
  if (isAdminApi) {
    if (!sessionUser) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }
    if (sessionUser.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Admin access required" },
        { status: 403 }
      );
    }
    return NextResponse.next();
  }

  // Strictly block /admin URL access for guests or non-admin users
  if (isAdminRoute) {
    if (!sessionUser) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    if (sessionUser.role !== "ADMIN") {
      return new NextResponse(
        `<!doctype html><html lang="en"><head><meta charset="utf-8"/><title>403 Forbidden</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:system-ui,sans-serif;background:#fff;color:#111}@media(prefers-color-scheme:dark){body{background:#000;color:#fff}}.box{text-align:center;padding:24px}a{color:inherit}</style></head><body><div class="box"><h1>403 — Forbidden</h1><p>Admin access is required to view this page.</p><p><a href="/">Return to store</a></p></div></body></html>`,
        {
          status: 403,
          headers: { "content-type": "text/html; charset=utf-8" },
        }
      );
    }
    return NextResponse.next();
  }

  // Protect client dashboard routes
  if (isClientProtectedRoute && !sessionUser) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Global Admin-controlled 404 / Blank Mode for ALL non-admin users (including /login)
  if (sessionUser?.role !== "ADMIN") {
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
