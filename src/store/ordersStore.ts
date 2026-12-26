"use client";

import { create } from "zustand";
import type { Order } from "@/types/store";

interface OrdersState {
  orders: Order[];
  fetchOrders: () => Promise<void>;
  addOrder: (order: Order) => void;
  getOrderById: (id: string) => Order | undefined;
  updateOrderStatus: (id: string, status: Order["status"]) => void;
  syncOrderStatus: (id: string, status: Order["status"]) => Promise<void>;
}

export const useOrdersStore = create<OrdersState>()((set, get) => ({
  orders: [],
  fetchOrders: async () => {
    try {
      const res = await fetch("/api/orders", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as { orders?: Order[] };
      if (Array.isArray(json.orders)) {
        set({ orders: json.orders });
      }
    } catch {
      // Keep in-memory state if DB is offline
    }
  },
  addOrder: (order) => set({ orders: [order, ...get().orders] }),
  getOrderById: (id) => get().orders.find((o) => o.id === id),
  updateOrderStatus: (id, status) =>
    set({
      orders: get().orders.map((o) => (o.id === id ? { ...o, status } : o)),
    }),
  syncOrderStatus: async (id, status) => {
    const res = await fetch(`/api/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      // Someone else may have changed the order: show its real status
      void get().fetchOrders();
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(json.error ?? "Failed to update order");
    }
    get().updateOrderStatus(id, status);
  },
}));
