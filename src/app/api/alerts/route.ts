import { NextResponse } from "next/server";
import { requireAuth, type AuthenticatedDbUser } from "@/lib/authGuard";
import { formatPKR } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import {
  ADMIN_MESSAGES_URL,
  ADMIN_ORDERS_URL,
  customerOrderMessage,
} from "@/lib/storeEvents";
import type { AlertItem } from "@/types/store";

const LIMIT = 20;

async function adminAlerts(): Promise<AlertItem[]> {
  const select = {
    orderNumber: true,
    customerName: true,
    total: true,
    createdAt: true,
    updatedAt: true,
  };
  const [orders, cancelled, messages] = await Promise.all([
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: LIMIT,
      select,
    }),
    prisma.order.findMany({
      where: { status: "CANCELLED" },
      orderBy: { updatedAt: "desc" },
      take: LIMIT,
      select,
    }),
    prisma.contactMessage.findMany({
      where: { fromAdmin: false },
      orderBy: { createdAt: "desc" },
      take: LIMIT,
      select: { id: true, name: true, subject: true, createdAt: true },
    }),
  ]);
  return [
    ...orders.map((o) => ({
      id: `order:${o.orderNumber}:new`,
      kind: "order" as const,
      title: "New order",
      body: `#${o.orderNumber} from ${o.customerName}, ${formatPKR(o.total)}`,
      url: ADMIN_ORDERS_URL,
      at: o.createdAt.toISOString(),
    })),
    ...cancelled.map((o) => ({
      id: `order:${o.orderNumber}:cancelled`,
      kind: "order" as const,
      title: "Order cancelled",
      body: `#${o.orderNumber} from ${o.customerName}`,
      url: ADMIN_ORDERS_URL,
      at: o.updatedAt.toISOString(),
    })),
    ...messages.map((m) => ({
      id: `message:${m.id}`,
      kind: "message" as const,
      title: "New message",
      body: `${m.name}: ${m.subject}`,
      url: ADMIN_MESSAGES_URL,
      at: m.createdAt.toISOString(),
    })),
  ];
}

async function customerAlerts(user: AuthenticatedDbUser): Promise<AlertItem[]> {
  const [orders, messages] = await Promise.all([
    prisma.order.findMany({
      where: {
        OR: [{ userId: user.id }, { email: user.email }],
        // Placing an order is not news to the person who placed it
        status: { not: "PENDING" },
      },
      orderBy: { updatedAt: "desc" },
      take: LIMIT,
      select: { orderNumber: true, status: true, updatedAt: true },
    }),
    prisma.contactMessage.findMany({
      where: { userId: user.id, repliedAt: { not: null } },
      orderBy: { repliedAt: "desc" },
      take: LIMIT,
      select: { id: true, subject: true, repliedAt: true, createdAt: true },
    }),
  ]);
  return [
    ...orders.map((o) => ({
      id: `order:${o.orderNumber}:${o.status}`,
      kind: "order" as const,
      ...customerOrderMessage(o.orderNumber, o.status),
      at: o.updatedAt.toISOString(),
    })),
    ...messages.map((m) => ({
      id: `message:${m.id}`,
      kind: "message" as const,
      title: "New message from SparkRoot",
      body: m.subject,
      url: "/messages",
      at: (m.repliedAt ?? m.createdAt).toISOString(),
    })),
  ];
}

/** Recent order and message news for the bell in the header. */
export async function GET() {
  const auth = await requireAuth();
  if (auth.response) return auth.response;

  try {
    const alerts =
      auth.user.role === "ADMIN"
        ? await adminAlerts()
        : await customerAlerts(auth.user);
    alerts.sort((a, b) => b.at.localeCompare(a.at));
    return NextResponse.json({ alerts: alerts.slice(0, LIMIT) });
  } catch (error) {
    console.error("GET /api/alerts error:", error);
    return NextResponse.json(
      { error: "Failed to load notifications" },
      { status: 500 }
    );
  }
}
