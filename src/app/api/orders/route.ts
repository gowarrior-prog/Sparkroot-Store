import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkoutSchema } from "@/lib/schemas";
import { sanitizePlainText } from "@/lib/security/sanitize";
import type { OrderStatus } from "@prisma/client";

function mapOrderStatus(s: OrderStatus) {
  switch (s) {
    case "PENDING":
      return "Pending" as const;
    case "CONFIRMED":
      return "Confirmed" as const;
    case "DISPATCHED":
      return "Dispatched" as const;
    case "DELIVERED":
      return "Delivered" as const;
    case "CANCELLED":
      return "Cancelled" as const;
  }
}

export async function GET() {
  try {
    const rows = await prisma.order.findMany({
      include: { items: true },
      orderBy: { createdAt: "desc" },
    });
    const orders = rows.map((o) => ({
      id: o.orderNumber,
      dbId: o.id,
      createdAt: o.createdAt.toISOString(),
      customerName: o.customerName,
      phone: o.phone,
      email: o.email ?? undefined,
      city: o.city,
      address: o.address,
      notes: o.notes ?? undefined,
      items: o.items.map((it) => ({
        productId: it.productId,
        name: it.name,
        price: it.price,
        quantity: it.quantity,
      })),
      subtotal: o.subtotal,
      discount: o.discount,
      deliveryFee: o.deliveryFee,
      total: o.total,
      paymentMethod: "COD" as const,
      status: mapOrderStatus(o.status),
    }));
    return NextResponse.json({ orders });
  } catch (error) {
    console.error("GET /api/orders error:", error);
    return NextResponse.json(
      { error: "Failed to load orders" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid checkout data", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const itemsInput = Array.isArray(body.items) ? body.items : [];
    const requestedItems = itemsInput
      .map((it: { productId?: unknown; quantity?: unknown }) => ({
        productId: typeof it?.productId === "string" ? it.productId.trim() : "",
        quantity: Math.max(1, Math.min(99, Math.round(Number(it?.quantity ?? 1)))),
      }))
      .filter((it: { productId: string; quantity: number }) => it.productId.length > 0);

    if (requestedItems.length === 0) {
      return NextResponse.json(
        { error: "Cart cannot be empty" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const safeName = sanitizePlainText(data.fullName, 100);
    const safeCity = sanitizePlainText(data.city, 60);
    const safeAddress = sanitizePlainText(data.address, 300);
    const safeNotes = data.notes ? sanitizePlainText(data.notes, 300) : null;
    const rawCouponCode =
      typeof body.couponCode === "string"
        ? sanitizePlainText(body.couponCode, 40).toUpperCase()
        : "";
    const orderNumber = `SR-${Date.now().toString(36).slice(-3).toUpperCase()}${Math.floor(100 + Math.random() * 900)}`;

    const [dbProducts, coupon, settings] = await Promise.all([
      prisma.product.findMany({
        where: {
          id: {
            in: requestedItems.map((i: { productId: string }) => i.productId),
          },
        },
        select: { id: true, name: true, price: true, stock: true },
      }),
      rawCouponCode
        ? prisma.coupon.findUnique({
            where: { code: rawCouponCode },
            select: { active: true, discountPercent: true, minOrder: true },
          })
        : Promise.resolve(null),
      prisma.storeSettings.findUnique({
        where: { id: "default" },
        select: { freeDeliveryThreshold: true, deliveryFee: true },
      }),
    ]);
    const productById = new Map(dbProducts.map((p) => [p.id, p]));

    const verifiedItems: Array<{
      productId: string;
      name: string;
      price: number;
      quantity: number;
    }> = [];
    for (const reqItem of requestedItems) {
      const dbProd = productById.get(reqItem.productId);
      if (!dbProd) {
        return NextResponse.json(
          { error: `Product not found: ${reqItem.productId}` },
          { status: 400 }
        );
      }
      if (dbProd.stock < reqItem.quantity) {
        return NextResponse.json(
          { error: `Insufficient stock for ${dbProd.name}` },
          { status: 409 }
        );
      }
      verifiedItems.push({
        productId: dbProd.id,
        name: dbProd.name,
        price: dbProd.price,
        quantity: reqItem.quantity,
      });
    }

    const subtotal = verifiedItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    const discount =
      coupon && coupon.active && subtotal >= coupon.minOrder
        ? Math.round((subtotal * coupon.discountPercent) / 100)
        : 0;

    const freeThreshold = settings?.freeDeliveryThreshold ?? 3000;
    const baseDeliveryFee = settings?.deliveryFee ?? 250;
    const deliveryFee = subtotal >= freeThreshold ? 0 : baseDeliveryFee;
    const total = Math.max(0, subtotal - discount + deliveryFee);

    let userId: string | undefined;
    if (data.email) {
      const user = await prisma.user.upsert({
        where: { email: data.email },
        update: { name: safeName, phone: data.phone },
        create: {
          name: safeName,
          email: data.email,
          phone: data.phone,
          role: "CUSTOMER",
        },
      });
      userId = user.id;
    }

    const created = await prisma.$transaction(async (tx) => {
      await Promise.all(
        verifiedItems.map((item) =>
          tx.product.update({
            where: { id: item.productId },
            data: { stock: { decrement: item.quantity } },
          })
        )
      );

      return tx.order.create({
        data: {
          orderNumber,
          userId,
          customerName: safeName,
          phone: data.phone,
          email: data.email || null,
          city: safeCity,
          address: safeAddress,
          notes: safeNotes,
          subtotal,
          discount,
          deliveryFee,
          total,
          paymentMethod: "COD",
          status: "PENDING",
          items: {
            create: verifiedItems,
          },
        },
        include: { items: true },
      });
    });

    return NextResponse.json(
      {
        order: {
          id: created.orderNumber,
          createdAt: created.createdAt.toISOString(),
          customerName: created.customerName,
          phone: created.phone,
          email: created.email ?? undefined,
          city: created.city,
          address: created.address,
          notes: created.notes ?? undefined,
          items: created.items.map((it) => ({
            productId: it.productId,
            name: it.name,
            price: it.price,
            quantity: it.quantity,
          })),
          subtotal: created.subtotal,
          discount: created.discount,
          deliveryFee: created.deliveryFee,
          total: created.total,
          paymentMethod: "COD" as const,
          status: mapOrderStatus(created.status),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/orders error:", error);
    return NextResponse.json(
      { error: "Failed to place order" },
      { status: 500 }
    );
  }
}
