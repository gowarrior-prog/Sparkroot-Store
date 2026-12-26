import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/authGuard";
import { notifyOrderStatus } from "@/lib/storeEvents";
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
    const auth = await requireAuth();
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

    if (auth.user.role !== "ADMIN") {
      const ownsOrder =
        existing.userId === auth.user.id ||
        Boolean(
          existing.email &&
            existing.email.trim().toLowerCase() ===
              auth.user.email.trim().toLowerCase()
        );
      if (!ownsOrder || mapped !== "CANCELLED") {
        return NextResponse.json(
          { error: "Forbidden: Admin access required" },
          { status: 403 }
        );
      }
      if (existing.status !== "PENDING") {
        return NextResponse.json(
          { error: "Do not cancel order yet" },
          { status: 409 }
        );
      }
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

    if (existing.status !== mapped) {
      notifyOrderStatus(updated, mapped, auth.user.role === "ADMIN");
    }

    return NextResponse.json({ id: updated.orderNumber, status: body.status });
  } catch (error) {
    console.error("PATCH /api/orders/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update order" },
      { status: 500 }
    );
  }
}
