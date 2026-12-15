import { cookies } from "next/headers";
import { connection, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  verifySessionToken,
} from "@/lib/authSession";
import type { User } from "@/types/store";

export const MAX_CONCURRENT_ADMIN_SESSIONS = 7;

export interface AuthenticatedDbUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "ADMIN" | "CLIENT";
}

export function toPublicSessionUser(dbUser: AuthenticatedDbUser): User {
  return {
    id: dbUser.id,
    name: dbUser.name,
    email: dbUser.email,
    phone: dbUser.phone,
    role: dbUser.role === "ADMIN" ? "admin" : "client",
  };
}

/**
 * Creates a tracked AdminSession row while enforcing the maximum of 7
 * concurrent active admin logins.
 */
export async function createAdminSession(
  userId: string
): Promise<{ sid: string; error: null } | { sid: null; error: string }> {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_MAX_AGE_SECONDS * 1000);

  return prisma.$transaction(async (tx) => {
    await tx.adminSession.deleteMany({
      where: { expiresAt: { lte: now } },
    });

    const activeCount = await tx.adminSession.count({
      where: { expiresAt: { gt: now } },
    });

    if (activeCount >= MAX_CONCURRENT_ADMIN_SESSIONS) {
      return {
        sid: null,
        error: `Maximum of ${MAX_CONCURRENT_ADMIN_SESSIONS} concurrent admin logins reached. Please sign out from another admin session first.`,
      };
    }

    const session = await tx.adminSession.create({
      data: { userId, expiresAt },
      select: { id: true },
    });

    return { sid: session.id, error: null };
  });
}

export async function revokeAdminSession(sid: string | undefined): Promise<void> {
  if (!sid) return;
  await prisma.adminSession.deleteMany({ where: { id: sid } });
}

/**
 * Verifies the signed HttpOnly session cookie AND fetches the user's fresh
 * role (and active AdminSession for admins) from the database.
 */
export async function getAuthenticatedUser(): Promise<AuthenticatedDbUser | null> {
  await connection();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const payload = verifySessionToken(token);
  if (!payload) return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
    },
  });

  if (!dbUser) return null;

  if (dbUser.role === "ADMIN") {
    if (!payload.sid) return null;
    const activeSession = await prisma.adminSession.findFirst({
      where: {
        id: payload.sid,
        userId: dbUser.id,
        expiresAt: { gt: new Date() },
      },
      select: { id: true },
    });
    if (!activeSession) return null;
  }

  return dbUser;
}

export async function requireAuth(): Promise<
  | { user: AuthenticatedDbUser; response: null }
  | { user: null; response: NextResponse }
> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return {
      user: null,
      response: NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      ),
    };
  }
  return { user, response: null };
}

export async function requireAdmin(): Promise<
  | { user: AuthenticatedDbUser; response: null }
  | { user: null; response: NextResponse }
> {
  const auth = await requireAuth();
  if (auth.response) {
    return auth;
  }
  if (auth.user.role !== "ADMIN") {
    return {
      user: null,
      response: NextResponse.json(
        { error: "Forbidden: Admin access required" },
        { status: 403 }
      ),
    };
  }
  return auth;
}
