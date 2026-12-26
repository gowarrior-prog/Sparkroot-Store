import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { prisma } from "@/lib/prisma";
import { getPublicEnv } from "@/lib/env";
import { isVerifiedGoogleSession } from "@/lib/googleIdentity";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { sanitizeSafeUrl } from "@/lib/security/url";
import {
  AUTH_LOCK_COOKIE,
  SESSION_COOKIE,
  sessionCookieOptions,
  signSessionToken,
} from "@/lib/authSession";
import { createAdminSession } from "@/lib/authGuard";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const nextRaw = searchParams.get("next") || "/account";
  const safeNext = sanitizeSafeUrl(nextRaw, "/account");
  const oauthError =
    searchParams.get("error_description") || searchParams.get("error");

  const loginErrorRedirect = (message: string) => {
    const url = new URL("/login", origin);
    url.searchParams.set("error", message);
    return NextResponse.redirect(url);
  };

  if (oauthError) {
    console.error("Google OAuth provider error:", oauthError);
    return loginErrorRedirect(oauthError);
  }

  if (!code) {
    console.error("GET /auth/callback error: missing authorization code");
    return loginErrorRedirect("Missing OAuth authorization code.");
  }

  const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY } =
    getPublicEnv();
  if (!NEXT_PUBLIC_SUPABASE_URL || !NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    console.error("GET /auth/callback error: Supabase public env missing");
    return loginErrorRedirect("Authentication is not configured.");
  }

  const cookieStore = await cookies();
  const pendingCookies: Array<{
    name: string;
    value: string;
    options?: Record<string, unknown>;
  }> = [];

  const supabase = createServerClient(
    NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          for (const item of cookiesToSet) {
            pendingCookies.push(item);
            try {
              cookieStore.set(item.name, item.value, item.options);
            } catch {
              // Route Handler redirect response will also apply pendingCookies
            }
          }
        },
      },
    }
  );

  const { data, error: exchangeError } =
    await supabase.auth.exchangeCodeForSession(code);

  if (exchangeError || !data.user?.email) {
    console.error(
      "GET /auth/callback exchangeCodeForSession error:",
      exchangeError?.message || "No user email returned"
    );
    return loginErrorRedirect(
      exchangeError?.message || "Failed to verify Google sign-in."
    );
  }

  if (
    !data.session ||
    !isVerifiedGoogleSession(data.user, data.session.access_token)
  ) {
    return loginErrorRedirect("Please sign in with Google.");
  }

  try {
    const email = data.user.email.trim().toLowerCase();
    const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>;
    const rawName =
      typeof meta.full_name === "string"
        ? meta.full_name
        : typeof meta.name === "string"
          ? meta.name
          : email.split("@")[0] || "Customer";
    const safeName = sanitizePlainText(rawName, 100) || "Customer";
    const rawPhone =
      typeof meta.phone === "string"
        ? sanitizePlainText(meta.phone, 20)
        : "";

    const existing = await prisma.user.findUnique({ where: { email } });
    const dbUser = existing
      ? await prisma.user.update({
          where: { id: existing.id },
          data: {
            name: existing.name || safeName,
          },
        })
      : await prisma.user.create({
          data: {
            name: safeName,
            email,
            phone: rawPhone || "",
            role: "CLIENT",
          },
        });

    let sid: string | undefined;
    if (dbUser.role === "ADMIN") {
      const adminSession = await createAdminSession(dbUser.id);
      if (!adminSession.sid) {
        return loginErrorRedirect(
          adminSession.error ?? "Maximum admin sessions reached."
        );
      }
      sid = adminSession.sid;
    }

    const targetPath = dbUser.role === "ADMIN" ? "/admin" : safeNext;
    const response = NextResponse.redirect(new URL(targetPath, origin));

    for (const c of pendingCookies) {
      response.cookies.set(c.name, c.value, c.options as never);
    }

    response.cookies.set(
      SESSION_COOKIE,
      signSessionToken({ userId: dbUser.id, role: dbUser.role, sid }),
      sessionCookieOptions()
    );
    response.cookies.delete(AUTH_LOCK_COOKIE);
    return response;
  } catch (err) {
    console.error("GET /auth/callback user sync error:", err);
    return loginErrorRedirect("Unable to complete Google sign in.");
  }
}
