import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/authGuard";
import {
  GUEST_MSG_COOKIE,
  hashGuestMessageToken,
} from "@/lib/guestMessageToken";

export async function GET() {
  try {
    const authUser = await getAuthenticatedUser();
    const cookieStore = await cookies();
    const guestToken = cookieStore.get(GUEST_MSG_COOKIE)?.value?.trim();
    const guestTokenHash = guestToken
      ? hashGuestMessageToken(guestToken)
      : null;

    if (!authUser && !guestTokenHash) {
      return NextResponse.json({ messages: [] });
    }

    const orClauses: Array<Record<string, string>> = [];
    if (authUser) {
      orClauses.push({ userId: authUser.id });
    }
    if (guestTokenHash) {
      orClauses.push({ guestTokenHash });
    }

    const rows = await prisma.contactMessage.findMany({
      where: { OR: orClauses },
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
    console.error("GET /api/messages/my error:", error);
    return NextResponse.json(
      { error: "Failed to load messages" },
      { status: 500 }
    );
  }
}
