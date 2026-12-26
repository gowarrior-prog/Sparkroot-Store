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
  <title>404 — Website Maintenance | SparkRoot</title>
  <style>
    *{box-sizing:border-box}
    body{
      margin:0;
      min-height:100vh;
      display:flex;
      align-items:center;
      justify-content:center;
      font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
      background-color:#fcfcfc;
      background-image:
        linear-gradient(to right, rgba(0,0,0,0.045) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(0,0,0,0.045) 1px, transparent 1px);
      background-size:36px 36px;
      color:#0b0b0c;
      padding:24px;
      overflow-x:hidden;
    }
    .canvas{
      position:relative;
      width:100%;
      max-width:960px;
      min-height:540px;
      display:flex;
      flex-direction:column;
      align-items:center;
      justify-content:center;
      text-align:center;
      padding:56px 24px 48px;
    }
    .pill{
      position:absolute;
      padding:10px 26px;
      border-radius:10px;
      border:1.5px solid #111;
      font-size:12px;
      font-weight:700;
      letter-spacing:0.08em;
      text-transform:uppercase;
      box-shadow:4px -4px 0 -1px #fcfcfc, 4px -4px 0 0 #111;
      user-select:none;
    }
    .p-perf{top:28px;left:24px;background:#f8b84e;color:#111}
    .p-rel{top:28px;right:24px;background:#ee5d5d;color:#fff}
    .p-sec{bottom:36px;left:24px;background:#7ed321;color:#111}
    .p-high{bottom:36px;right:24px;background:#3a86ff;color:#fff}
    .arrow{position:absolute;width:44px;height:56px;color:#222;pointer-events:none}
    .a-tl{top:84px;left:80px}
    .a-tr{top:84px;right:80px;transform:scaleX(-1)}
    .a-bl{bottom:92px;left:80px;transform:scaleY(-1)}
    .a-br{bottom:92px;right:80px;transform:scale(-1,-1)}
    .dot{position:absolute;pointer-events:none}
    .d-tl{top:6px;left:180px}
    .d-mr{top:42%;right:6px}
    .d-bl{bottom:8px;left:16px}
    .d-br{bottom:10px;right:160px}
    .crown{width:76px;height:44px;margin-bottom:10px}
    .eyebrow{
      margin:0 0 14px;
      font-size:12px;
      font-weight:700;
      letter-spacing:0.14em;
      text-transform:uppercase;
      color:#222;
    }
    .title-row{
      position:relative;
      display:flex;
      align-items:center;
      justify-content:center;
      gap:18px;
      max-width:760px;
    }
    .doodle-left{width:92px;height:122px;flex-shrink:0}
    .doodle-right{width:104px;height:118px;flex-shrink:0}
    h1{
      margin:0;
      font-size:clamp(34px,6vw,64px);
      font-weight:900;
      line-height:0.96;
      letter-spacing:0.02em;
      text-transform:uppercase;
      color:#0b0b0c;
      text-shadow:3px 3px 0 #fff, 5px 5px 0 rgba(0,0,0,0.18);
    }
    .sub{
      margin:20px auto 0;
      max-width:440px;
      font-size:15px;
      line-height:1.55;
      color:#3f3f46;
      font-weight:500;
    }
    .brand{
      margin-top:44px;
      font-size:17px;
      font-weight:900;
      letter-spacing:0.12em;
      text-transform:uppercase;
      color:#0b0b0c;
    }
    @media (max-width:720px){
      .pill,.arrow,.dot{display:none}
      .title-row{flex-direction:column;gap:10px}
      .doodle-left,.doodle-right{width:72px;height:86px}
      .canvas{min-height:auto;padding:32px 12px}
    }
  </style>
</head>
<body>
  <main class="canvas" role="main">
    <span class="pill p-perf">Performance</span>
    <span class="pill p-rel">Reliability</span>
    <span class="pill p-sec">Security</span>
    <span class="pill p-high">Highlights</span>

    <svg class="arrow a-tl" viewBox="0 0 48 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M22 4C8 20 8 42 28 56"/><path d="M20 56l9 1-2-9"/></svg>
    <svg class="arrow a-tr" viewBox="0 0 48 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M22 4C8 20 8 42 28 56"/><path d="M20 56l9 1-2-9"/></svg>
    <svg class="arrow a-bl" viewBox="0 0 48 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M22 4C8 20 8 42 28 56"/><path d="M20 56l9 1-2-9"/></svg>
    <svg class="arrow a-br" viewBox="0 0 48 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M22 4C8 20 8 42 28 56"/><path d="M20 56l9 1-2-9"/></svg>

    <svg class="dot d-tl" width="32" height="32" viewBox="0 0 32 32"><circle cx="14" cy="18" r="7" fill="#0b0b0c"/><circle cx="24" cy="12" r="2.5" fill="#0b0b0c"/><circle cx="22" cy="24" r="1.8" fill="#0b0b0c"/></svg>
    <svg class="dot d-mr" width="36" height="36" viewBox="0 0 36 36"><circle cx="16" cy="20" r="10" fill="#0b0b0c"/><circle cx="29" cy="13" r="3" fill="#0b0b0c"/></svg>
    <svg class="dot d-bl" width="34" height="34" viewBox="0 0 34 34"><path d="M16 5l2 8 8 2-8 2-2 8-2-8-8-2 8-2z" fill="#0b0b0c"/><circle cx="27" cy="11" r="2.5" fill="#0b0b0c"/><circle cx="7" cy="26" r="2.5" fill="#0b0b0c"/></svg>
    <svg class="dot d-br" width="38" height="34" viewBox="0 0 38 34"><circle cx="18" cy="20" r="8" fill="#0b0b0c"/><circle cx="10" cy="12" r="4" fill="#0b0b0c"/><circle cx="27" cy="13" r="4" fill="#0b0b0c"/></svg>

    <svg class="crown" viewBox="0 0 88 52" fill="none" stroke="#111" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M16 42L10 18l18 14 16-20 16 20 18-14-6 24z"/>
      <path d="M14 46h60"/>
      <circle cx="10" cy="14" r="2" fill="#111"/><circle cx="44" cy="7" r="2.5" fill="#111"/><circle cx="78" cy="14" r="2" fill="#111"/>
    </svg>

    <p class="eyebrow">Keep your website running smoothly</p>

    <div class="title-row">
      <svg class="doodle-left" viewBox="0 0 96 128" fill="none" stroke="#111" stroke-width="2" stroke-linejoin="round">
        <path d="M10 48C10 22 28 8 48 8s38 14 38 40H10z" fill="#ef5b5b"/>
        <path d="M24 48C24 26 35 10 48 8c13 2 24 18 24 40" fill="#fff" fill-opacity="0.35"/>
        <path d="M36 48C36 28 42 12 48 8c6 4 12 20 12 40" fill="#ef5b5b"/>
        <line x1="12" y1="48" x2="28" y2="86"/><line x1="34" y1="48" x2="38" y2="86"/><line x1="62" y1="48" x2="58" y2="86"/><line x1="84" y1="48" x2="68" y2="86"/>
        <rect x="24" y="86" width="48" height="32" rx="4" fill="#3a86ff"/>
        <text x="48" y="108" text-anchor="middle" font-family="system-ui,sans-serif" font-size="14" font-weight="800" fill="#111" stroke="none">404</text>
      </svg>

      <h1>Website<br/>Maintenance</h1>

      <svg class="doodle-right" viewBox="0 0 110 120" fill="none" stroke="#111" stroke-width="2" stroke-linejoin="round">
        <line x1="44" y1="44" x2="22" y2="108"/><line x1="74" y1="44" x2="90" y2="108"/>
        <path d="M40 24c0-10 10-16 20-16s20 6 20 16" fill="#3a86ff"/>
        <ellipse cx="60" cy="30" rx="34" ry="12" fill="#ef5b5b" transform="rotate(-12 60 30)"/>
        <circle cx="40" cy="33" r="2" fill="#fff" stroke="none"/><circle cx="54" cy="31" r="2" fill="#fff" stroke="none"/><circle cx="68" cy="29" r="2" fill="#fff" stroke="none"/><circle cx="82" cy="26" r="2" fill="#fff" stroke="none"/>
        <text x="42" y="66" font-family="system-ui,sans-serif" font-size="16" font-weight="900" fill="#3a86ff" stroke="#111" stroke-width="1">4</text>
        <text x="64" y="78" font-family="system-ui,sans-serif" font-size="16" font-weight="900" fill="#3a86ff" stroke="#111" stroke-width="1">0</text>
        <text x="44" y="96" font-family="system-ui,sans-serif" font-size="16" font-weight="900" fill="#3a86ff" stroke="#111" stroke-width="1">4</text>
      </svg>
    </div>

    <p class="sub">This site is currently down for maintenance. We are improving performance, security, and user experience.</p>

    <div class="brand">SPARKROOT</div>
  </main>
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
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|offline.html|assets/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
