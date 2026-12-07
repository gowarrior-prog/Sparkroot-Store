import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerEnv } from "@/lib/env";
import { loginSchema } from "@/lib/schemas";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { hashPassword, safeSecretEqual, verifyPassword } from "@/lib/password";
import {
  AUTH_LOCK_COOKIE,
  SESSION_COOKIE,
  signSessionUser,
} from "@/lib/authSession";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid credentials" },
        { status: 400 }
      );
    }

    const identifier = parsed.data.email.trim().toLowerCase();
    const password = parsed.data.password;

    const env = getServerEnv();
    const adminEmail = env.ADMIN_EMAIL?.trim().toLowerCase();
    const adminUsername = env.ADMIN_USERNAME?.trim().toLowerCase();
    const adminDisplayName = env.ADMIN_USERNAME?.trim() || "Admin";
    const adminPassword = env.ADMIN_PASSWORD;
    const adminPhone = env.ADMIN_PHONE?.trim() || "03000000000";

    // Check if identifier matches an existing ADMIN row in DB or configured env admin
    const existingAdminByEmail = await prisma.user.findFirst({
      where: {
        role: "ADMIN",
        OR: [
          { email: { equals: identifier, mode: "insensitive" } },
          { name: { equals: identifier, mode: "insensitive" } },
          ...(adminEmail
            ? [{ email: { equals: adminEmail, mode: "insensitive" as const } }]
            : []),
        ],
      },
    });

    const matchesAdminIdentifier =
      Boolean(adminEmail && identifier === adminEmail) ||
      Boolean(adminUsername && identifier === adminUsername) ||
      Boolean(
        existingAdminByEmail &&
          (existingAdminByEmail.email.trim().toLowerCase() === identifier ||
            existingAdminByEmail.name.trim().toLowerCase() === identifier)
      );

    if (matchesAdminIdentifier) {
      const targetEmail = existingAdminByEmail?.email || adminEmail;
      if (!targetEmail) {
        return NextResponse.json(
          { error: "Admin account is not configured" },
          { status: 401 }
        );
      }

      const matchesDbHash = Boolean(
        existingAdminByEmail?.passwordHash &&
          verifyPassword(password, existingAdminByEmail.passwordHash)
      );
      const matchesEnvPass = Boolean(
        adminPassword && safeSecretEqual(password, adminPassword)
      );
      const isValid = matchesDbHash || matchesEnvPass;

      if (!isValid) {
        return NextResponse.json(
          { error: "Invalid admin credentials" },
          { status: 401 }
        );
      }

      const dbAdmin = existingAdminByEmail
        ? matchesDbHash && existingAdminByEmail.passwordHash
          ? existingAdminByEmail
          : await prisma.user.update({
              where: { id: existingAdminByEmail.id },
              data: { passwordHash: hashPassword(password) },
            })
        : await prisma.user.upsert({
            where: { email: targetEmail },
            update: {
              name: adminDisplayName,
              phone: adminPhone,
              role: "ADMIN",
              passwordHash: hashPassword(password),
            },
            create: {
              name: adminDisplayName,
              email: targetEmail,
              phone: adminPhone,
              role: "ADMIN",
              passwordHash: hashPassword(password),
            },
          });

      const sessionUser = {
        id: dbAdmin.id,
        name: dbAdmin.name,
        email: dbAdmin.email,
        phone: dbAdmin.phone,
        role: "admin" as const,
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
    }

    const email = identifier;
    const supabase = createSupabaseAdminClient();
    if (supabase) {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (authError) {
        return NextResponse.json(
          { error: authError.message || "Invalid email or password" },
          { status: 401 }
        );
      }
    }

    let dbUser = await prisma.user.findUnique({ where: { email } });
    if (!dbUser) {
      if (!supabase) {
        return NextResponse.json(
          {
            error:
              "No account found with this email. Please create an account.",
          },
          { status: 401 }
        );
      }
      dbUser = await prisma.user.create({
        data: {
          name: email.split("@")[0] || "Customer",
          email,
          phone: "03000000000",
          role: "CUSTOMER",
        },
      });
    } else if (dbUser.role === "ADMIN") {
      dbUser = await prisma.user.update({
        where: { id: dbUser.id },
        data: { role: "CUSTOMER" },
      });
    }

    const sessionUser = {
      id: dbUser.id,
      name: dbUser.name,
      email: dbUser.email,
      phone: dbUser.phone,
      role: "customer" as const,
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
    console.error("POST /api/auth/login error:", error);
    return NextResponse.json(
      { error: "Unable to sign in right now" },
      { status: 500 }
    );
  }
}
