import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rateLimit";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/authSession";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/authGuard";
import { hashPassword, verifyPassword } from "@/lib/password";
import { changePasswordSchema } from "@/lib/schemas";

export async function POST(req: Request) {
  try {
    const limited = rateLimit(req, "change-password", 10, 600);
    if (limited) return limited;

    const auth = await requireAuth();
    if (auth.response) return auth.response;

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400 }
      );
    }

    // Reject any attempt to tamper with role via password change
    if ("role" in body) {
      return NextResponse.json(
        { error: "Role cannot be modified" },
        { status: 403 }
      );
    }

    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid password input" },
        { status: 400 }
      );
    }

    const { currentPassword, newPassword } = parsed.data;
    const dbUser = await prisma.user.findUnique({
      where: { id: auth.user.id },
      select: { id: true, passwordHash: true },
    });

    if (!dbUser) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    if (!dbUser.passwordHash) {
      return NextResponse.json(
        { error: "No local password is set for this account" },
        { status: 400 }
      );
    }

    const currentMatches = await verifyPassword(
      currentPassword,
      dbUser.passwordHash
    );
    if (!currentMatches) {
      return NextResponse.json(
        { error: "Current password is incorrect" },
        { status: 401 }
      );
    }

    const newHash = await hashPassword(newPassword);
    await prisma.user.update({
      where: { id: dbUser.id },
      data: { passwordHash: newHash },
    });

    // Sign out this admin everywhere else
    const session = verifySessionToken(
      (await cookies()).get(SESSION_COOKIE)?.value
    );
    await prisma.adminSession.deleteMany({
      where: { userId: dbUser.id, id: { not: session?.sid } },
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
