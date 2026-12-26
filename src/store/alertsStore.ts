"use client";

import { create } from "zustand";
import { linkGuest } from "@/lib/pushClient";
import { playChime } from "@/lib/chime";
import { useAdminStore } from "@/store/adminStore";
import { useAuthStore } from "@/store/authStore";
import { useOrdersStore } from "@/store/ordersStore";
import { useToastStore } from "@/store/toastStore";
import type { AlertItem } from "@/types/store";

interface AlertsState {
  /** The account, or GUEST_ID, that the alerts below belong to. */
  ownerId: string | null;
  /** This browser ordered or wrote to us without an account. */
  isGuest: boolean;
  alerts: AlertItem[];
  /** Alerts newer than this are unread. */
  seenAt: string;
  setGuest: (isGuest: boolean) => void;
  load: () => Promise<void>;
  markSeen: () => void;
  reset: () => void;
}

const GUEST_ID = "guest";
const GUEST_KEY = "sparkroot-guest";
const seenKey = (ownerId: string) => `sparkroot-alerts-seen:${ownerId}`;

/** Visitors who never ordered or wrote to us have no alerts, so nothing is requested. */
function currentOwner(isGuest: boolean): string | null {
  return useAuthStore.getState().user?.id ?? (isGuest ? GUEST_ID : null);
}

export function wasGuest(): boolean {
  try {
    return window.localStorage.getItem(GUEST_KEY) === "1";
  } catch {
    return false;
  }
}

function readSeen(ownerId: string): string | null {
  try {
    return window.localStorage.getItem(seenKey(ownerId));
  } catch {
    return null;
  }
}

function saveSeen(ownerId: string, at: string) {
  try {
    window.localStorage.setItem(seenKey(ownerId), at);
  } catch {
    // Ignore storage access restrictions
  }
}

/** Call after a guest orders or sends a message. Does nothing when signed in. */
export function startGuestAlerts() {
  if (useAuthStore.getState().user) return;
  useAlertsStore.getState().setGuest(true);
  linkGuest().catch((error) =>
    console.error("Could not link notifications:", error)
  );
}

export function countUnread(state: Pick<AlertsState, "alerts" | "seenAt">) {
  return state.alerts.filter((a) => a.at > state.seenAt).length;
}

export const useAlertsStore = create<AlertsState>()((set, get) => ({
  ownerId: null,
  isGuest: false,
  alerts: [],
  seenAt: "",
  setGuest: (isGuest) => {
    try {
      if (isGuest) window.localStorage.setItem(GUEST_KEY, "1");
      else window.localStorage.removeItem(GUEST_KEY);
    } catch {
      // Ignore storage access restrictions
    }
    set({ isGuest });
  },
  load: async () => {
    const ownerId = currentOwner(get().isGuest);
    if (!ownerId) return;
    try {
      const res = await fetch("/api/alerts", { cache: "no-store" });
      // The guest cookie has expired: stop asking
      if (res.status === 401 && ownerId === GUEST_ID) get().setGuest(false);
      if (!res.ok) return;
      const { alerts } = (await res.json()) as { alerts: AlertItem[] };
      // The account may have changed while the request was running
      if (currentOwner(get().isGuest) !== ownerId) return;

      const previous = get();
      const newest = alerts[0]?.at ?? "";
      if (previous.ownerId !== ownerId) {
        // First visit on this device: old news should not all look unread
        const seenAt = readSeen(ownerId) ?? newest;
        saveSeen(ownerId, seenAt);
        set({ ownerId, alerts, seenAt });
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
      if (useAuthStore.getState().user?.role === "admin") {
        void useAdminStore.getState().fetchAdminInbox();
      }
    } catch {
      // Offline: the next check tries again
    }
  },
  markSeen: () => {
    const { ownerId, alerts, seenAt } = get();
    const newest = alerts[0]?.at;
    if (!ownerId || !newest || newest <= seenAt) return;
    saveSeen(ownerId, newest);
    set({ seenAt: newest });
  },
  reset: () => set({ ownerId: null, alerts: [], seenAt: "" }),
}));
