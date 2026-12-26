import "server-only";
import { after } from "next/server";
import type { OrderStatus } from "@prisma/client";
import { pushToUsers, type PushMessage } from "@/lib/firebaseAdmin";
import { formatPKR } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const ADMIN_ORDERS_URL = "/admin?tab=orders";
export const ADMIN_MESSAGES_URL = "/admin?tab=messages";

/** What a customer is told about each order status. */
export const ORDER_STATUS_TEXT: Record<
  OrderStatus,
  { title: string; body: string }
> = {
  PENDING: { title: "Order received", body: "We will confirm it soon." },
  CONFIRMED: { title: "Order confirmed", body: "We are packing it now." },
  DISPATCHED: { title: "Order dispatched", body: "It is on the way to you." },
  DELIVERED: { title: "Order delivered", body: "Thank you for shopping with us." },
  CANCELLED: { title: "Order cancelled", body: "This order has been cancelled." },
};

export function customerOrderMessage(
  orderNumber: string,
  status: OrderStatus
): PushMessage {
  const text = ORDER_STATUS_TEXT[status];
  return {
    title: text.title,
    body: `#${orderNumber}: ${text.body}`,
    url: "/orders",
  };
}

async function getAdminIds() {
  const admins = await prisma.user.findMany({
    where: { role: "ADMIN" },
    select: { id: true },
  });
  return admins.map((a) => a.id);
}

/** Runs once the response is sent, so notifications never slow a request. */
function afterResponse(task: () => Promise<void>) {
  after(async () => {
    try {
      await task();
    } catch (error) {
      console.error("Store notification error:", error);
    }
  });
}

/** Only admins hear about a new order; the customer sees the thank-you page. */
export function notifyNewOrder(order: {
  orderNumber: string;
  customerName: string;
  total: number;
}) {
  afterResponse(async () => {
    await pushToUsers(await getAdminIds(), {
      title: "New order",
      body: `#${order.orderNumber} from ${order.customerName}, ${formatPKR(order.total)}`,
      url: ADMIN_ORDERS_URL,
    });
  });
}

export function notifyOrderStatus(
  order: { orderNumber: string; customerName: string; userId: string | null },
  status: OrderStatus,
  changedByAdmin: boolean
) {
  afterResponse(async () => {
    if (changedByAdmin) {
      if (!order.userId) return;
      await pushToUsers(
        [order.userId],
        customerOrderMessage(order.orderNumber, status)
      );
      return;
    }
    await pushToUsers(await getAdminIds(), {
      title: "Order cancelled by customer",
      body: `#${order.orderNumber} from ${order.customerName}`,
      url: ADMIN_ORDERS_URL,
    });
  });
}

export function notifyNewMessage(message: { name: string; subject: string }) {
  afterResponse(async () => {
    await pushToUsers(await getAdminIds(), {
      title: "New message",
      body: `${message.name}: ${message.subject}`,
      url: ADMIN_MESSAGES_URL,
    });
  });
}

export function notifyMessageReply(userId: string | null, subject: string) {
  if (!userId) return;
  afterResponse(() =>
    pushToUsers([userId], {
      title: "New message from SparkRoot",
      body: subject,
      url: "/messages",
    })
  );
}
