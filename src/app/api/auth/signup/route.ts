import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerEnv } from "@/lib/env";
import { hashPassword } from "@/lib/password";
import { signupSchema } from "@/lib/schemas";
import { createSupabaseAdminClient } from "@/lib/supabase";
import {
  AUTH_LOCK_COOKIE,
  SESSION_COOKIE,
  signSessionUser,
} from "@/lib/authSession";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid signup details" },
        { status: 400 }
      );
    }

    const name = parsed.data.name.trim();
    const email = parsed.data.email.trim().toLowerCase();
    const phone = parsed.data.phone.trim();
    const password = parsed.data.password;

    const env = getServerEnv();
    const adminEmail = env.ADMIN_EMAIL?.trim().toLowerCase();
    const adminUsername = env.ADMIN_USERNAME?.trim().toLowerCase();
    const dbAdmin = await prisma.user.findFirst({
      where: { role: "ADMIN" },
      select: { email: true, name: true },
    });
    if (
      (adminEmail && email === adminEmail) ||
      (adminUsername && name.toLowerCase() === adminUsername) ||
      (dbAdmin &&
        (email === dbAdmin.email.trim().toLowerCase() ||
          name.toLowerCase() === dbAdmin.name.trim().toLowerCase()))
    ) {
      return NextResponse.json(
        { error: "This email or username is reserved." },
        { status: 403 }
      );
    }

    const supabase = createSupabaseAdminClient();
    if (!supabase) {
      const existingUser = await prisma.user.findUnique({ where: { email } });
      if (existingUser) {
        return NextResponse.json(
          {
            error:
              "An account with this email already exists. Please sign in.",
          },
          { status: 409 }
        );
      }
    } else {
      const { error: authError } = await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { name, phone },
      });

      if (authError) {
        if (
          authError.message?.toLowerCase().includes("already") ||
          authError.message?.toLowerCase().includes("exists") ||
          authError.message?.toLowerCase().includes("registered")
        ) {
          return NextResponse.json(
            {
              error:
                "An account with this email already exists. Please sign in.",
            },
            { status: 409 }
          );
        }
        const { error: signUpErr } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { name, phone } },
        });
        if (signUpErr) {
          return NextResponse.json(
            { error: signUpErr.message || "Could not create account" },
            { status: 400 }
          );
        }
      }
    }

    const passwordHash = hashPassword(password);
    const dbUser = await prisma.user.upsert({
      where: { email },
      update: {
        name,
        phone,
        passwordHash,
        role: "CUSTOMER",
      },
      create: {
        name,
        email,
        phone,
        passwordHash,
        role: "CUSTOMER",
      },
    });

    const sessionUser = {
      id: dbUser.id,
      name: dbUser.name,
      email: dbUser.email,
      phone: dbUser.phone,
      role: "customer" as const,
    };

    const res = NextResponse.json({ user: sessionUser }, { status: 201 });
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
    console.error("POST /api/auth/signup error:", error);
    return NextResponse.json(
      { error: "Unable to create account right now" },
      { status: 500 }
    );
  }
}
