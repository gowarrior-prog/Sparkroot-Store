import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rateLimit";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { signupSchema } from "@/lib/schemas";
import { sanitizePlainText } from "@/lib/security/sanitize";
import {
  AUTH_LOCK_COOKIE,
  SESSION_COOKIE,
  sessionCookieOptions,
  signSessionToken,
} from "@/lib/authSession";
import { createAdminSession, toPublicSessionUser } from "@/lib/authGuard";

export async function GET() {
  try {
    const adminCount = await prisma.user.count({
      where: { role: "ADMIN" },
    });
    return NextResponse.json({ locked: adminCount > 0 });
  } catch (error) {
    console.error("GET /api/auth/setup error:", error);
    return NextResponse.json(
      { error: "Unable to check setup status" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const limited = rateLimit(req, "setup", 5, 3600);
    if (limited) return limited;

    const adminCount = await prisma.user.count({
      where: { role: "ADMIN" },
    });
    if (adminCount > 0) {
      return NextResponse.json(
        { error: "Setup is permanently locked. An admin already exists." },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid setup details" },
        { status: 400 }
      );
    }

    const name = sanitizePlainText(parsed.data.name, 100);
    const email = parsed.data.email.trim().toLowerCase();
    const phone = sanitizePlainText(parsed.data.phone, 20);
    const passwordHash = await hashPassword(parsed.data.password);

    const dbUser = await prisma.user.upsert({
      where: { email },
      update: {
        name,
        phone,
        passwordHash,
        role: "ADMIN",
      },
      create: {
        name,
        email,
        phone,
        passwordHash,
        role: "ADMIN",
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
      },
    });

    const adminSession = await createAdminSession(dbUser.id);
    if (!adminSession.sid) {
      return NextResponse.json({ error: adminSession.error }, { status: 429 });
    }

    const sessionUser = toPublicSessionUser(dbUser);
    const res = NextResponse.json({ user: sessionUser }, { status: 201 });
    res.cookies.set(
      SESSION_COOKIE,
      signSessionToken({
        userId: dbUser.id,
        role: "ADMIN",
        sid: adminSession.sid,
      }),
      sessionCookieOptions()
    );
    res.cookies.delete(AUTH_LOCK_COOKIE);
    return res;
  } catch (error) {
    console.error("POST /api/auth/setup error:", error);
    return NextResponse.json(
      { error: "Unable to complete initial admin setup" },
      { status: 500 }
    );
  }
}
