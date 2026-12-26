import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rateLimit";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { signupSchema } from "@/lib/schemas";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { sanitizePlainText } from "@/lib/security/sanitize";
import {
  AUTH_LOCK_COOKIE,
  SESSION_COOKIE,
  sessionCookieOptions,
  signSessionToken,
} from "@/lib/authSession";
import { toPublicSessionUser } from "@/lib/authGuard";

export async function POST(req: Request) {
  try {
    const limited = rateLimit(req, "register", 5, 3600);
    if (limited) return limited;

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400 }
      );
    }

    // Strictly reject any attempt to specify a role during registration
    if ("role" in body) {
      return NextResponse.json(
        { error: "Role cannot be specified during registration" },
        { status: 403 }
      );
    }

    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid signup details" },
        { status: 400 }
      );
    }

    const name = sanitizePlainText(parsed.data.name, 100);
    const email = parsed.data.email.trim().toLowerCase();
    const phone = sanitizePlainText(parsed.data.phone, 20);
    const password = parsed.data.password;

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { passwordHash: true },
    });
    if (existingUser) {
      // No password means the row came from a guest order or Google sign-in.
      // Setting one here would hand those orders to anyone who knows the email;
      // Google sign-in proves the email first and opens the same account.
      return NextResponse.json(
        {
          error: existingUser.passwordHash
            ? "An account with this email already exists. Please sign in."
            : "This email has already been used here. Please use “Continue with Google” to open your account.",
        },
        { status: 409 }
      );
    }

    const supabase = createSupabaseAdminClient();
    if (supabase) {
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

    const passwordHash = await hashPassword(password);
    const dbUser = await prisma.user.create({
      data: {
        name,
        email,
        phone,
        passwordHash,
        role: "CLIENT",
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
      },
    });

    const sessionUser = toPublicSessionUser(dbUser);
    const res = NextResponse.json({ user: sessionUser }, { status: 201 });
    res.cookies.set(
      SESSION_COOKIE,
      signSessionToken({ userId: dbUser.id, role: "CLIENT" }),
      sessionCookieOptions()
    );
    res.cookies.delete(AUTH_LOCK_COOKIE);
    return res;
  } catch (error) {
    console.error("POST /api/auth/register error:", error);
    return NextResponse.json(
      { error: "Unable to create account right now" },
      { status: 500 }
    );
  }
}
