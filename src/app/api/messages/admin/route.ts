import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/authGuard";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { notifyMessageReply } from "@/lib/storeEvents";

const adminMessageSchema = z.object({
  userId: z.string().trim().min(1, "Customer is required"),
  subject: z.string().trim().min(2, "Subject is required").max(120),
  message: z.string().trim().min(2, "Message is required").max(2000),
});

export async function POST(req: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const body = await req.json().catch(() => null);
    const parsed = adminMessageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid message" },
        { status: 400 }
      );
    }

    const customer = await prisma.user.findUnique({
      where: { id: parsed.data.userId },
      select: { id: true, name: true, email: true },
    });

    if (!customer) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    const created = await prisma.contactMessage.create({
      data: {
        userId: customer.id,
        fromAdmin: true,
        name: customer.name,
        email: customer.email,
        subject: sanitizePlainText(parsed.data.subject, 120),
        message: sanitizePlainText(parsed.data.message, 2000),
        status: "REPLIED",
        repliedAt: new Date(),
      },
    });

    notifyMessageReply(created.userId, created.subject);

    return NextResponse.json(
      {
        message: {
          id: created.id,
          name: created.name,
          email: created.email,
          subject: created.subject,
          message: created.message,
          fromAdmin: created.fromAdmin,
          repliedAt: created.repliedAt?.toISOString(),
          createdAt: created.createdAt.toISOString(),
          status: "Replied" as const,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/messages/admin error:", error);
    return NextResponse.json(
      { error: "Failed to send message to customer" },
      { status: 500 }
    );
  }
}
