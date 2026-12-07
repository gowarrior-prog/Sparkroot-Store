import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/authGuard";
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
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const { id } = await context.params;
    const body = await req.json();
    const mapped = STATUS_MAP[String(body.status)];
    if (!mapped) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    const existing = await prisma.order.findUnique({
      where: { orderNumber: id },
      include: { items: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (mapped === "CANCELLED" && existing.status !== "CANCELLED") {
        await Promise.all(
          existing.items.map((item) =>
            tx.product.update({
              where: { id: item.productId },
              data: { stock: { increment: item.quantity } },
            })
          )
        );
      }
      return tx.order.update({
        where: { orderNumber: id },
        data: { status: mapped },
      });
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
