import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { OrderStatus } from "@prisma/client";

const STATUS_MAP: Record<string, OrderStatus> = {
  Pending: "PENDING",
  Confirmed: "CONFIRMED",
  Dispatched: "DISPATCHED",
  Delivered: "DELIVERED",
  Cancelled: "CANCELLED",
};

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const mapped = STATUS_MAP[String(body.status)];
    if (!mapped) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    const updated = await prisma.order.update({
      where: { orderNumber: id },
      data: { status: mapped },
    });

    return NextResponse.json({ id: updated.orderNumber, status: body.status });
  } catch (error) {
    console.error("PATCH /api/orders/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update order" },
      { status: 500 }
    );
  }
}
