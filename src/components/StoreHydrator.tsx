"use client";

import { useEffect } from "react";
import { useAdminStore } from "@/store/adminStore";
import { useOrdersStore } from "@/store/ordersStore";
import { useAuthStore } from "@/store/authStore";
import type { User } from "@/types/store";

export function StoreHydrator() {
  const fetchProducts = useAdminStore((s) => s.fetchProducts);
  const fetchCategories = useAdminStore((s) => s.fetchCategories);
  const fetchStorefrontMeta = useAdminStore((s) => s.fetchStorefrontMeta);
  const fetchOrders = useOrdersStore((s) => s.fetchOrders);
  const login = useAuthStore((s) => s.login);
  const setAuthChecked = useAuthStore((s) => s.setAuthChecked);

  useEffect(() => {
    try {
      window.localStorage.removeItem("sparkroot-orders");
      window.localStorage.removeItem("sparkroot-admin");
    } catch {
      // Ignore storage access restrictions
    }

    void fetch("/api/auth/session", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { user?: User | null } | null) => {
        if (json?.user) {
          login(json.user);
        } else {
          setAuthChecked(true);
        }
      })
      .catch(() => {
        setAuthChecked(true);
      });

    // The admin panel loads its own, complete product list
    if (
      !useAdminStore.getState().hasHydratedCatalog &&
      !window.location.pathname.startsWith("/admin")
    ) {
      void fetchProducts("card");
      void fetchCategories();
    }
    void fetchStorefrontMeta();
    void fetchOrders();
  }, [
    fetchCategories,
    fetchOrders,
    fetchProducts,
    fetchStorefrontMeta,
    login,
    setAuthChecked,
  ]);

  return null;
}
