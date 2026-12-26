"use client";

import { create } from "zustand";
import { playChime } from "@/lib/chime";
import { useAdminStore } from "@/store/adminStore";
import { useAuthStore } from "@/store/authStore";
import { useOrdersStore } from "@/store/ordersStore";
import { useToastStore } from "@/store/toastStore";
import type { AlertItem } from "@/types/store";

interface AlertsState {
  userId: string | null;
  alerts: AlertItem[];
  /** Alerts newer than this are unread. */
  seenAt: string;
  load: () => Promise<void>;
  markSeen: () => void;
  reset: () => void;
}

const seenKey = (userId: string) => `sparkroot-alerts-seen:${userId}`;

function readSeen(userId: string): string | null {
  try {
    return window.localStorage.getItem(seenKey(userId));
  } catch {
    return null;
  }
}

function saveSeen(userId: string, at: string) {
  try {
    window.localStorage.setItem(seenKey(userId), at);
  } catch {
    // Ignore storage access restrictions
  }
}

export function countUnread(state: Pick<AlertsState, "alerts" | "seenAt">) {
  return state.alerts.filter((a) => a.at > state.seenAt).length;
}

export const useAlertsStore = create<AlertsState>()((set, get) => ({
  userId: null,
  alerts: [],
  seenAt: "",
  load: async () => {
    const user = useAuthStore.getState().user;
    if (!user) return;
    try {
      const res = await fetch("/api/alerts", { cache: "no-store" });
      if (!res.ok) return;
      const { alerts } = (await res.json()) as { alerts: AlertItem[] };
      // The account may have changed while the request was running
      if (useAuthStore.getState().user?.id !== user.id) return;

      const previous = get();
      const newest = alerts[0]?.at ?? "";
      if (previous.userId !== user.id) {
        // First visit on this device: old news should not all look unread
        const seenAt = readSeen(user.id) ?? newest;
        saveSeen(user.id, seenAt);
        set({ userId: user.id, alerts, seenAt });
        return;
      }

      const known = new Set(previous.alerts.map((a) => a.id));
      const fresh = alerts.filter((a) => !known.has(a.id));
      set({ alerts });
      if (fresh.length === 0) return;

      playChime();
      useToastStore
        .getState()
        .showToast(
          fresh.length === 1
            ? `${fresh[0].title} ${fresh[0].body}`
            : `${fresh.length} new notifications`,
          "success"
        );
      void useOrdersStore.getState().fetchOrders();
      if (user.role === "admin") {
        void useAdminStore.getState().fetchAdminInbox();
      }
    } catch {
      // Offline: the next check tries again
    }
  },
  markSeen: () => {
    const { userId, alerts, seenAt } = get();
    const newest = alerts[0]?.at;
    if (!userId || !newest || newest <= seenAt) return;
    saveSeen(userId, newest);
    set({ seenAt: newest });
  },
  reset: () => set({ userId: null, alerts: [], seenAt: "" }),
}));
