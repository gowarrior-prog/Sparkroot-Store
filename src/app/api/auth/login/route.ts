import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerEnv } from "@/lib/env";
import { loginSchema } from "@/lib/schemas";
import { createSupabaseAdminClient } from "@/lib/supabase";
import {
  AUTH_LOCK_COOKIE,
  SESSION_COOKIE,
  signSessionUser,
} from "@/lib/authSession";

function safeSecretEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a, "utf8").digest();
  const hashB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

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
    const adminEmail = (
      env.ADMIN_EMAIL || "sparkrootofficial@gmail.com"
    )
      .trim()
      .toLowerCase();
    const adminUsername = (env.ADMIN_USERNAME || "Adminsparks")
      .trim()
      .toLowerCase();
    const adminDisplayName = (env.ADMIN_USERNAME || "Adminsparks").trim();
    const adminPassword = env.ADMIN_PASSWORD || "spaRks.#pure>maiL/naMe";
    const adminPhone = (env.ADMIN_PHONE || "03467921114").trim();

    const matchesAdminIdentifier =
      identifier === adminEmail || identifier === adminUsername;

    if (matchesAdminIdentifier) {
      if (!safeSecretEqual(password, adminPassword)) {
        return NextResponse.json(
          { error: "Invalid admin credentials" },
          { status: 401 }
        );
      }

      const dbAdmin = await prisma.user.upsert({
        where: { email: adminEmail },
        update: {
          name: adminDisplayName,
          phone: adminPhone,
          role: "ADMIN",
        },
        create: {
          name: adminDisplayName,
          email: adminEmail,
          phone: adminPhone,
          role: "ADMIN",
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
          { error: "No account found with this email. Please create an account." },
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
      // Only the configured env admin account may hold ADMIN role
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
