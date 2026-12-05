import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/authSession";
import { sanitizePlainText } from "@/lib/security/sanitize";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const cookieStore = await cookies();
    const session = verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);
    if (!session || session.role !== "admin") {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const rawReply =
      typeof body.replyText === "string"
        ? sanitizePlainText(body.replyText, 2000)
        : "";

    if (!rawReply) {
      return NextResponse.json(
        { error: "Reply message cannot be empty" },
        { status: 400 }
      );
    }

    const updated = await prisma.contactMessage.update({
      where: { id },
      data: {
        status: "REPLIED",
        replyText: rawReply,
        repliedAt: new Date(),
      },
    });
    return NextResponse.json({
      id: updated.id,
      status: "Replied",
      replyText: updated.replyText ?? undefined,
      repliedAt: updated.repliedAt?.toISOString(),
    });
  } catch (error) {
    console.error("PATCH /api/messages/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to reply to message" },
      { status: 500 }
    );
  }
}
