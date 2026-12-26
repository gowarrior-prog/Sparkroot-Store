import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rateLimit";
import { prisma } from "@/lib/prisma";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { isVerifiedGoogleSession } from "@/lib/googleIdentity";
import { sanitizePlainText } from "@/lib/security/sanitize";
import {
  AUTH_LOCK_COOKIE,
  SESSION_COOKIE,
  sessionCookieOptions,
  signSessionToken,
} from "@/lib/authSession";
import { createAdminSession, toPublicSessionUser } from "@/lib/authGuard";

export async function POST(req: Request) {
  try {
    const limited = rateLimit(req, "google", 20, 600);
    if (limited) return limited;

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

    if (!isVerifiedGoogleSession(data.user, accessToken)) {
      return NextResponse.json(
        { error: "Please sign in with Google" },
        { status: 403 }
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
        return NextResponse.json(
          { error: adminSession.error },
          { status: 429 }
        );
      }
      sid = adminSession.sid;
    }

    const sessionUser = toPublicSessionUser(dbUser);

    const res = NextResponse.json({ user: sessionUser });
    res.cookies.set(
      SESSION_COOKIE,
      signSessionToken({ userId: dbUser.id, role: dbUser.role, sid }),
      sessionCookieOptions()
    );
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
