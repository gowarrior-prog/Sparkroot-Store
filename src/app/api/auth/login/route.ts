import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rateLimit";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/schemas";
import { hashPassword, verifyPassword } from "@/lib/password";
import {
  AUTH_LOCK_COOKIE,
  SESSION_COOKIE,
  sessionCookieOptions,
  signSessionToken,
} from "@/lib/authSession";
import { createAdminSession, toPublicSessionUser } from "@/lib/authGuard";

export async function POST(req: Request) {
  try {
    const limited = rateLimit(req, "login", 10, 600);
    if (limited) return limited;

    const body = await req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid credentials" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const password = parsed.data.password;

    const dbUser = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        passwordHash: true,
      },
    });

    if (!dbUser || !dbUser.passwordHash) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const isValid = await verifyPassword(password, dbUser.passwordHash);
    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    // Transparently upgrade legacy bcrypt/scrypt hashes to argon2id
    if (!dbUser.passwordHash.startsWith("$argon2id$")) {
      const upgradedHash = await hashPassword(password);
      await prisma.user.update({
        where: { id: dbUser.id },
        data: { passwordHash: upgradedHash },
      });
    }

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
    console.error("POST /api/auth/login error:", error);
    return NextResponse.json(
      { error: "Unable to sign in right now" },
      { status: 500 }
    );
  }
}
