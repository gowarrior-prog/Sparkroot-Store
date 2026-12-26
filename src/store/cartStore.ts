"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { lineKey, type ChosenOptions } from "@/lib/productOptions";
import type { CartItem } from "@/types/store";

interface CartState {
  items: CartItem[];
  addItem: (
    productId: string,
    quantity?: number,
    maxStock?: number,
    options?: ChosenOptions
  ) => void;
  /** `key` comes from lineKey(). */
  removeItem: (key: string) => void;
  updateQuantity: (
    key: string,
    quantity: number,
    maxStock?: number
  ) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (productId, quantity = 1, maxStock, options = {}) => {
        if (maxStock !== undefined && maxStock <= 0) return;
        const current = get().items;
        const key = lineKey({ productId, ...options });
        const existing = current.find((i) => lineKey(i) === key);
        if (existing) {
          const nextQty =
            maxStock !== undefined
              ? Math.min(maxStock, existing.quantity + quantity)
              : existing.quantity + quantity;
          set({
            items: current.map((i) =>
              lineKey(i) === key ? { ...i, quantity: nextQty } : i
            ),
          });
        } else {
          const initQty =
            maxStock !== undefined
              ? Math.min(maxStock, Math.max(1, quantity))
              : Math.max(1, quantity);
          set({ items: [...current, { productId, ...options, quantity: initQty }] });
        }
      },
      removeItem: (key) =>
        set({
          items: get().items.filter((i) => lineKey(i) !== key),
        }),
      updateQuantity: (key, quantity, maxStock) => {
        if (quantity <= 0) {
          get().removeItem(key);
          return;
        }
        const clamped =
          maxStock !== undefined ? Math.min(maxStock, quantity) : quantity;
        set({
          items: get().items.map((i) =>
            lineKey(i) === key ? { ...i, quantity: clamped } : i
          ),
        });
      },
      clearCart: () => set({ items: [] }),
    }),
    {
      name: "sparkroot-cart",
      partialize: (state) => ({
        items: state.items.map(({ productId, color, size, quantity }) => ({
          productId,
          ...(color ? { color } : {}),
          ...(size ? { size } : {}),
          quantity,
        })),
      }),
    }
  )
);
