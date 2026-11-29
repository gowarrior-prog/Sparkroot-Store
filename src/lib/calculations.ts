import type {
  CartItem,
  Coupon,
  Order,
  Product,
  StoreSettings,
} from "@/types/store";

export interface CartLine {
  product: Product;
  quantity: number;
  lineTotal: number;
}

export interface CartTotals {
  lines: CartLine[];
  itemCount: number;
  subtotal: number;
  activeCoupon: Coupon | null;
  discount: number;
  afterDiscount: number;
  deliveryFee: number;
  total: number;
  remainingForFree: number;
  freeProgressPct: number;
}

export function calculateCartTotals(
  items: CartItem[],
  products: Product[],
  couponCode: string | null,
  coupons: Coupon[],
  settings: StoreSettings
): CartTotals {
  const lines: CartLine[] = [];
  for (const item of items) {
    const product = products.find((p) => p.id === item.productId);
    if (!product) continue;
    const qty = Math.max(1, item.quantity);
    lines.push({
      product,
      quantity: qty,
      lineTotal: product.price * qty,
    });
  }

  const itemCount = lines.reduce((sum, l) => sum + l.quantity, 0);
  const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);

  const activeCoupon = couponCode
    ? coupons.find(
        (c) =>
          c.active &&
          c.code.toUpperCase() === couponCode.toUpperCase() &&
          subtotal >= c.minOrder
      ) ?? null
    : null;

  const discount = activeCoupon
    ? Math.round((subtotal * activeCoupon.discountPercent) / 100)
    : 0;

  const afterDiscount = Math.max(0, subtotal - discount);
  const freeAt = settings.freeDeliveryThreshold;
  const deliveryFee =
    afterDiscount === 0 || afterDiscount >= freeAt ? 0 : settings.deliveryFee;
  const total = afterDiscount + deliveryFee;

  const remainingForFree = Math.max(0, freeAt - afterDiscount);
  const freeProgressPct =
    freeAt > 0
      ? Math.min(100, Math.round((afterDiscount / freeAt) * 100))
      : 100;

  return {
    lines,
    itemCount,
    subtotal,
    activeCoupon,
    discount,
    afterDiscount,
    deliveryFee,
    total,
    remainingForFree,
    freeProgressPct,
  };
}

export function calculateOrderStats(orders: Order[]) {
  const activeOrders = orders.filter((o) => o.status !== "Cancelled");
  const totalRevenue = activeOrders.reduce((sum, o) => sum + o.total, 0);
  const pendingCount = orders.filter(
    (o) => o.status === "Pending" || o.status === "Confirmed"
  ).length;
  const inProgressCount = orders.filter(
    (o) => o.status !== "Delivered" && o.status !== "Cancelled"
  ).length;
  const deliveredCount = orders.filter((o) => o.status === "Delivered").length;

  return {
    totalOrders: orders.length,
    totalRevenue,
    pendingCount,
    inProgressCount,
    deliveredCount,
  };
}
