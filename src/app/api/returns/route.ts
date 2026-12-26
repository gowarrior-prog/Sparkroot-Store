import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rateLimit";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/authGuard";
import { returnRequestSchema } from "@/lib/schemas";
import { sanitizePlainText } from "@/lib/security/sanitize";
import type { ReturnStatus } from "@prisma/client";

function mapReturnStatus(s: ReturnStatus) {
  switch (s) {
    case "REQUESTED":
      return "Requested" as const;
    case "APPROVED":
      return "Approved" as const;
    case "COMPLETED":
      return "Completed" as const;
    case "REJECTED":
      return "Rejected" as const;
  }
}

export async function GET() {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const rows = await prisma.returnRequest.findMany({
      orderBy: { createdAt: "desc" },
    });
    const returns = rows.map((r) => ({
      id: r.id,
      orderId: r.orderId,
      email: r.email,
      reason: r.reason,
      details: r.details,
      createdAt: r.createdAt.toISOString(),
      status: mapReturnStatus(r.status),
    }));
    return NextResponse.json({ returns });
  } catch (error) {
    console.error("GET /api/returns error:", error);
    return NextResponse.json(
      { error: "Failed to load returns" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const limited = rateLimit(req, "returns", 10, 600);
    if (limited) return limited;

    const body = await req.json();
    const parsed = returnRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid return request", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const created = await prisma.returnRequest.create({
      data: {
        orderId: sanitizePlainText(parsed.data.orderId, 40),
        email: sanitizePlainText(parsed.data.email, 160),
        reason: parsed.data.reason,
        details: sanitizePlainText(parsed.data.details, 1000),
        status: "REQUESTED",
      },
    });

    return NextResponse.json(
      {
        returnRequest: {
          id: created.id,
          orderId: created.orderId,
          email: created.email,
          reason: created.reason,
          details: created.details,
          createdAt: created.createdAt.toISOString(),
          status: "Requested" as const,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/returns error:", error);
    return NextResponse.json(
      { error: "Failed to submit return request" },
      { status: 500 }
    );
  }
}
