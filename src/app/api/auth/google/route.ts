import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerEnv } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { sanitizePlainText } from "@/lib/security/sanitize";
import {
  AUTH_LOCK_COOKIE,
  SESSION_COOKIE,
  signSessionUser,
} from "@/lib/authSession";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const accessToken =
      typeof body.accessToken === "string" ? body.accessToken.trim() : "";

    if (!accessToken) {
      return NextResponse.json(
        { error: "Missing OAuth access token" },
        { status: 400 }
      );
    }

    const supabase = createSupabaseAdminClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase authentication is not configured" },
        { status: 503 }
      );
    }

    const { data, error } = await supabase.auth.getUser(accessToken);
    if (error || !data.user?.email) {
      return NextResponse.json(
        { error: error?.message || "Invalid Google session" },
        { status: 401 }
      );
    }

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

    const res = NextResponse.json({ user: sessionUser });
    res.cookies.set(SESSION_COOKIE, signSessionUser(sessionUser), {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    res.cookies.delete(AUTH_LOCK_COOKIE);
    return res;
  } catch (error) {
    console.error("POST /api/auth/google error:", error);
    return NextResponse.json(
      { error: "Unable to complete Google sign in" },
      { status: 500 }
    );
  }
}
