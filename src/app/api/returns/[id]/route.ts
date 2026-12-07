import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/authGuard";
import type { ReturnStatus } from "@prisma/client";

const RETURN_STATUS_MAP: Record<string, ReturnStatus> = {
  Requested: "REQUESTED",
  Approved: "APPROVED",
  Completed: "COMPLETED",
  Rejected: "REJECTED",
};

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const { id } = await context.params;
    const body = await req.json();
    const mapped = RETURN_STATUS_MAP[String(body.status)];
    if (!mapped) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
    const updated = await prisma.returnRequest.update({
      where: { id },
      data: { status: mapped },
    });
    return NextResponse.json({ id: updated.id, status: body.status });
  } catch (error) {
    console.error("PATCH /api/returns/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update return" },
      { status: 500 }
    );
  }
}
