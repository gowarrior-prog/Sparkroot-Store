export type CategorySlug =
  | "watches"
  | "women"
  | "men"
  | "mobile"
  | "kitchen"
  | "jewellery"
  | "toys";

export interface Category {
  id: string;
  slug: CategorySlug | string;
  name: string;
  description: string;
  tint: string;
  darkTint: string;
  iconKey: string;
}

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: string;
  categorySlug: string;
  price: number;
  compareAtPrice?: number;
  tag?: "New" | "Best seller" | "Sale" | string;
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  tileBg: string;
  darkTileBg: string;
  svgKey: string;
  images?: string[];
  colors?: ProductColor[];
  sizes?: string[];
  description: string;
  stock: number;
}

export interface CartItem {
  productId: string;
  color?: string;
  size?: string;
  quantity: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "client" | "admin";
}

export interface Order {
  id: string;
  createdAt: string;
  customerName: string;
  phone: string;
  email?: string;
  city: string;
  address: string;
  notes?: string;
  items: Array<{
    productId: string;
    name: string;
    price: number;
    quantity: number;
    color?: string;
    size?: string;
  }>;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  paymentMethod: "COD";
  status: "Pending" | "Confirmed" | "Dispatched" | "Delivered" | "Cancelled";
}

export interface AppInstallReport {
  total: number;
  activeThisWeek: number;
  platforms: Array<{ name: string; count: number }>;
  installs: Array<{
    id: string;
    platform: string;
    name?: string;
    contact?: string;
    installedAt: string;
    lastOpenAt: string;
  }>;
}

/** One line in the header bell. */
export interface AlertItem {
  id: string;
  kind: "order" | "message";
  title: string;
  body: string;
  url: string;
  at: string;
}

export interface Coupon {
  id: string;
  code: string;
  discountPercent: number;
  minOrder: number;
  active: boolean;
}

export interface CustomerRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  ordersCount: number;
  totalSpent: number;
  joinedAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  replyText?: string;
  repliedAt?: string;
  createdAt: string;
  status: "Unread" | "Replied";
}

export interface ReturnRequest {
  id: string;
  orderId: string;
  email: string;
  reason: string;
  details: string;
  createdAt: string;
  status: "Requested" | "Approved" | "Completed" | "Rejected";
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  freeDeliveryThreshold: number;
  deliveryFee: number;
  supportEmail: string;
  supportPhone: string;
  address: string;
  codEnabled: boolean;
  siteBlank?: boolean;
}
