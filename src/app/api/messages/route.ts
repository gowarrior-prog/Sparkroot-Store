import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rateLimit";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser, requireAdmin } from "@/lib/authGuard";
import { contactSchema } from "@/lib/schemas";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { notifyNewMessage } from "@/lib/storeEvents";
import {
  createGuestMessageToken,
  GUEST_MSG_COOKIE,
  guestMessageCookieOptions,
  hashGuestMessageToken,
} from "@/lib/guestMessageToken";

export async function GET() {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const rows = await prisma.contactMessage.findMany({
      orderBy: { createdAt: "desc" },
    });
    const messages = rows.map((m) => ({
      id: m.id,
      name: m.name,
      email: m.email,
      subject: m.subject,
      message: m.message,
      fromAdmin: m.fromAdmin,
      replyText: m.replyText ?? undefined,
      repliedAt: m.repliedAt?.toISOString(),
      createdAt: m.createdAt.toISOString(),
      status: m.status === "REPLIED" ? ("Replied" as const) : ("Unread" as const),
    }));
    return NextResponse.json({ messages });
  } catch (error) {
    console.error("GET /api/messages error:", error);
    return NextResponse.json(
      { error: "Failed to load messages" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const limited = rateLimit(req, "messages", 10, 600);
    if (limited) return limited;

    const body = await req.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid contact message", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const authUser = await getAuthenticatedUser();
    const cookieStore = await cookies();
    let guestToken = cookieStore.get(GUEST_MSG_COOKIE)?.value?.trim();
    let shouldSetGuestCookie = false;

    if (!authUser && !guestToken) {
      guestToken = createGuestMessageToken();
      shouldSetGuestCookie = true;
    }

    const guestTokenHash = guestToken
      ? hashGuestMessageToken(guestToken)
      : null;

    const created = await prisma.contactMessage.create({
      data: {
        userId: authUser?.id ?? null,
        guestTokenHash,
        fromAdmin: false,
        name: sanitizePlainText(parsed.data.name, 100),
        email: sanitizePlainText(parsed.data.email, 160),
        subject: sanitizePlainText(parsed.data.subject, 120),
        message: sanitizePlainText(parsed.data.message, 2000),
        status: "UNREAD",
      },
    });

    notifyNewMessage(created);

    const res = NextResponse.json(
      {
        message: {
          id: created.id,
          name: created.name,
          email: created.email,
          subject: created.subject,
          message: created.message,
          fromAdmin: created.fromAdmin,
          createdAt: created.createdAt.toISOString(),
          status: "Unread" as const,
        },
      },
      { status: 201 }
    );

    if (shouldSetGuestCookie && guestToken) {
      res.cookies.set(
        GUEST_MSG_COOKIE,
        guestToken,
        guestMessageCookieOptions()
      );
    }

    return res;
  } catch (error) {
    console.error("POST /api/messages error:", error);
    return NextResponse.json(
      { error: "Failed to send message" },
      { status: 500 }
    );
  }
}
