import { cookies } from "next/headers";
import { connection, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/authSession";
import type { User } from "@/types/store";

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
 * Verifies the signed HttpOnly session cookie AND fetches the user's fresh
 * role from the database so demoted/deleted accounts cannot use stale tokens.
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
