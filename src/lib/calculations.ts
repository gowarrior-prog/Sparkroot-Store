import {
  lineKey,
  resolveOptions,
  type ChosenOptions,
} from "@/lib/productOptions";
import type {
  CartItem,
  Order,
  Product,
  StoreSettings,
} from "@/types/store";

export interface CartLine extends ChosenOptions {
  key: string;
  product: Product;
  quantity: number;
  lineTotal: number;
}

export interface CartTotals {
  lines: CartLine[];
  itemCount: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  remainingForFree: number;
  freeProgressPct: number;
}

export function calculateCartTotals(
  items: CartItem[],
  products: Product[],
  settings: StoreSettings
): CartTotals {
  const lines: CartLine[] = [];
  for (const item of items) {
    const product = products.find((p) => p.id === item.productId);
    if (!product || product.stock <= 0) continue;
    const qty = Math.min(product.stock, Math.max(1, item.quantity));
    lines.push({
      key: lineKey(item),
      ...resolveOptions(product, item),
      product,
      quantity: qty,
      lineTotal: product.price * qty,
    });
  }

  const itemCount = lines.reduce((sum, l) => sum + l.quantity, 0);
  const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);

  const freeAt = settings.freeDeliveryThreshold;
  const deliveryFee =
    subtotal === 0 || subtotal >= freeAt ? 0 : settings.deliveryFee;
  const total = subtotal + deliveryFee;

  const remainingForFree = Math.max(0, freeAt - subtotal);
  const freeProgressPct =
    freeAt > 0
      ? Math.min(100, Math.round((subtotal / freeAt) * 100))
      : 100;

  return {
    lines,
    itemCount,
    subtotal,
    deliveryFee,
    total,
    remainingForFree,
    freeProgressPct,
  };
}

export interface OrderStats {
  totalRevenue: number;
  pendingCount: number;
  inProgressCount: number;
  deliveredCount: number;
}

export function calculateOrderStats(orders: Order[]): OrderStats {
  const valid = orders.filter((o) => o.status !== "Cancelled");
  const totalRevenue = valid.reduce((sum, o) => sum + o.total, 0);
  const pendingCount = orders.filter((o) => o.status === "Pending").length;
  const inProgressCount = orders.filter(
    (o) => o.status !== "Delivered" && o.status !== "Cancelled"
  ).length;
  const deliveredCount = orders.filter((o) => o.status === "Delivered").length;
  return { totalRevenue, pendingCount, inProgressCount, deliveredCount };
}
