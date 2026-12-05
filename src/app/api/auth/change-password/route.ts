import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerEnv } from "@/lib/env";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/authSession";
import { hashPassword, safeSecretEqual, verifyPassword } from "@/lib/password";
import { changePasswordSchema } from "@/lib/schemas";

export async function POST(req: Request) {
  try {
    const cookieStore = await cookies();
    const session = verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);
    if (!session) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }
    if (session.role !== "admin") {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid password input" },
        { status: 400 }
      );
    }

    const { currentPassword, newPassword } = parsed.data;
    const dbAdmin = await prisma.user.findUnique({
      where: { id: session.id },
      select: { id: true, role: true, passwordHash: true },
    });

    if (!dbAdmin || dbAdmin.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Admin account not found" },
        { status: 404 }
      );
    }

    const env = getServerEnv();
    const envAdminPassword = env.ADMIN_PASSWORD;

    const currentMatches = dbAdmin.passwordHash
      ? verifyPassword(currentPassword, dbAdmin.passwordHash)
      : Boolean(
          envAdminPassword && safeSecretEqual(currentPassword, envAdminPassword)
        );

    if (!currentMatches) {
      return NextResponse.json(
        { error: "Current password is incorrect" },
        { status: 401 }
      );
    }

    await prisma.user.update({
      where: { id: dbAdmin.id },
      data: { passwordHash: hashPassword(newPassword) },
    });

    return NextResponse.json({ updated: true });
  } catch (error) {
    console.error("POST /api/auth/change-password error:", error);
    return NextResponse.json(
      { error: "Failed to change password" },
      { status: 500 }
    );
  }
}
