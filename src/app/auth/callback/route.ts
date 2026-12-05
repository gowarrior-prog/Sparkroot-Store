import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { prisma } from "@/lib/prisma";
import { getPublicEnv, getServerEnv } from "@/lib/env";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { sanitizeSafeUrl } from "@/lib/security/url";
import {
  AUTH_LOCK_COOKIE,
  SESSION_COOKIE,
  signSessionUser,
} from "@/lib/authSession";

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
        : "03000000000";

    const env = getServerEnv();
    const adminEmail = env.ADMIN_EMAIL?.trim().toLowerCase();
    const isConfiguredAdmin = Boolean(adminEmail && email === adminEmail);

    const existing = await prisma.user.findUnique({ where: { email } });
    const dbUser = existing
      ? await prisma.user.update({
          where: { id: existing.id },
          data: {
            name: existing.name || safeName,
            role: isConfiguredAdmin ? "ADMIN" : existing.role,
          },
        })
      : await prisma.user.create({
          data: {
            name: safeName,
            email,
            phone: rawPhone || "03000000000",
            role: isConfiguredAdmin ? "ADMIN" : "CUSTOMER",
          },
        });

    const sessionUser = {
      id: dbUser.id,
      name: dbUser.name,
      email: dbUser.email,
      phone: dbUser.phone,
      role:
        dbUser.role === "ADMIN" ? ("admin" as const) : ("customer" as const),
    };

    const targetPath = dbUser.role === "ADMIN" ? "/admin" : safeNext;
    const response = NextResponse.redirect(new URL(targetPath, origin));

    for (const c of pendingCookies) {
      response.cookies.set(c.name, c.value, c.options as never);
    }

    response.cookies.set(SESSION_COOKIE, signSessionUser(sessionUser), {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    response.cookies.delete(AUTH_LOCK_COOKIE);
    return response;
  } catch (err) {
    console.error("GET /auth/callback user sync error:", err);
    return loginErrorRedirect("Unable to complete Google sign in.");
  }
}
