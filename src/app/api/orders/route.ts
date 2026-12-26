import { NextResponse } from "next/server";
import {
  createGuestMessageToken,
  getGuestToken,
  getGuestTokenHash,
  GUEST_MSG_COOKIE,
  guestMessageCookieOptions,
  hashGuestMessageToken,
} from "@/lib/guestMessageToken";
import { missingOption, resolveOptions } from "@/lib/productOptions";
import { parseProductColors } from "@/lib/productQueries";
import { rateLimit } from "@/lib/rateLimit";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/authGuard";
import { checkoutSchema, orderItemsSchema } from "@/lib/schemas";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { notifyNewOrder } from "@/lib/storeEvents";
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
    const authUser = await getAuthenticatedUser();
    const guestTokenHash = authUser ? null : await getGuestTokenHash();
    if (!authUser && !guestTokenHash) {
      return NextResponse.json({ orders: [] });
    }

    const rows = await prisma.order.findMany({
      where: !authUser
        ? { guestTokenHash }
        : authUser.role === "ADMIN"
          ? undefined
          : {
              OR: [{ userId: authUser.id }, { email: authUser.email }],
            },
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
        color: it.color ?? undefined,
        size: it.size ?? undefined,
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

class OutOfStockError extends Error {}

export async function POST(req: Request) {
  try {
    const limited = rateLimit(req, "orders", 10, 600);
    if (limited) return limited;

    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid checkout data", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const parsedItems = orderItemsSchema.safeParse(body.items);
    if (!parsedItems.success) {
      return NextResponse.json(
        { error: "Your cart is empty or has an invalid item" },
        { status: 400 }
      );
    }
    const requestedItems = parsedItems.data;

    const data = parsed.data;
    const safeName = sanitizePlainText(data.fullName, 100);
    const safeCity = sanitizePlainText(data.city, 60);
    const safeAddress = sanitizePlainText(data.address, 300);
    const safeNotes = data.notes ? sanitizePlainText(data.notes, 300) : null;
    const orderNumber = `SR-${Date.now().toString(36).slice(-3).toUpperCase()}${Math.floor(100 + Math.random() * 900)}`;

    const [dbProducts, settings] = await Promise.all([
      prisma.product.findMany({
        where: {
          id: {
            in: requestedItems.map((i) => i.productId),
          },
        },
        select: {
          id: true,
          name: true,
          price: true,
          stock: true,
          colors: true,
          sizes: true,
        },
      }),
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
      color?: string;
      size?: string;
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
      const productOptions = {
        colors: parseProductColors(dbProd.colors),
        sizes: dbProd.sizes,
      };
      const missing = missingOption(productOptions, reqItem);
      if (missing) {
        return NextResponse.json(
          { error: `Choose a ${missing} for ${dbProd.name}` },
          { status: 400 }
        );
      }
      verifiedItems.push({
        productId: dbProd.id,
        name: dbProd.name,
        price: dbProd.price,
        quantity: reqItem.quantity,
        ...resolveOptions(productOptions, reqItem),
      });
    }

    const subtotal = verifiedItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    const discount = 0;

    const freeThreshold = settings?.freeDeliveryThreshold ?? 3000;
    const baseDeliveryFee = settings?.deliveryFee ?? 250;
    const deliveryFee = subtotal >= freeThreshold ? 0 : baseDeliveryFee;
    const total = Math.max(0, subtotal - discount + deliveryFee);

    let userId = (await getAuthenticatedUser())?.id;
    // Guests can follow the order from this browser without an account
    const guestToken = userId
      ? null
      : ((await getGuestToken()) ?? createGuestMessageToken());
    if (!userId && data.email) {
      // Anyone can type any email here, so never change an existing account
      const user = await prisma.user.upsert({
        where: { email: data.email },
        update: {},
        create: {
          name: safeName,
          email: data.email,
          phone: data.phone,
          role: "CLIENT",
        },
      });
      userId = user.id;
    }

    const created = await prisma.$transaction(async (tx) => {
      // The stock condition stops two orders from both taking the last item
      for (const item of verifiedItems) {
        const { count } = await tx.product.updateMany({
          where: { id: item.productId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (count === 0) {
          throw new OutOfStockError(`Insufficient stock for ${item.name}`);
        }
      }

      return tx.order.create({
        data: {
          orderNumber,
          userId,
          guestTokenHash: guestToken ? hashGuestMessageToken(guestToken) : null,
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

    notifyNewOrder(created);

    const res = NextResponse.json(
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
            color: it.color ?? undefined,
            size: it.size ?? undefined,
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
    if (guestToken) {
      res.cookies.set(GUEST_MSG_COOKIE, guestToken, guestMessageCookieOptions());
    }
    return res;
  } catch (error) {
    if (error instanceof OutOfStockError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error("POST /api/orders error:", error);
    return NextResponse.json(
      { error: "Failed to place order" },
      { status: 500 }
    );
  }
}
