import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/authGuard";
import { contactSchema } from "@/lib/schemas";
import { sanitizePlainText } from "@/lib/security/sanitize";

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
    const body = await req.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid contact message", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const created = await prisma.contactMessage.create({
      data: {
        name: sanitizePlainText(parsed.data.name, 100),
        email: sanitizePlainText(parsed.data.email, 160),
        subject: sanitizePlainText(parsed.data.subject, 120),
        message: sanitizePlainText(parsed.data.message, 2000),
        status: "UNREAD",
      },
    });

    return NextResponse.json(
      {
        message: {
          id: created.id,
          name: created.name,
          email: created.email,
          subject: created.subject,
          message: created.message,
          createdAt: created.createdAt.toISOString(),
          status: "Unread" as const,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/messages error:", error);
    return NextResponse.json(
      { error: "Failed to send message" },
      { status: 500 }
    );
  }
}
