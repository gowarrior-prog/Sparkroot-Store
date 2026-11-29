"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

interface WishlistState {
  items: string[];
  toggleItem: (productId: string) => boolean;
  isWishlisted: (productId: string) => boolean;
  clearWishlist: () => void;
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      toggleItem: (productId) => {
        const exists = get().items.includes(productId);
        set({
          items: exists
            ? get().items.filter((id) => id !== productId)
            : [...get().items, productId],
        });
        return !exists;
      },
      isWishlisted: (productId) => get().items.includes(productId),
      clearWishlist: () => set({ items: [] }),
    }),
    {
      name: "sparkroot-wishlist",
      partialize: (state) => ({ items: state.items }),
    }
  )
);
