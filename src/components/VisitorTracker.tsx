"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { useAuthStore } from "@/store/authStore";

const VISITOR_STORAGE_KEY = "sparkroot-visitor-id";

function getOrCreateVisitorId(): string {
  try {
    const existing = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing && existing.length >= 8) {
      return existing;
    }
    const nextId =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(VISITOR_STORAGE_KEY, nextId);
    return nextId;
  } catch {
    return `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function VisitorTracker() {
  const pathname = usePathname() || "/";
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const isAdminRoute = pathname.startsWith("/admin");
  const channelRef = useRef<RealtimeChannel | null>(null);
  const subscribedRef = useRef(false);
  const latestPathRef = useRef(pathname);
  const latestUserIdRef = useRef(userId);

  useEffect(() => {
    latestPathRef.current = pathname;
    latestUserIdRef.current = userId;
  }, [pathname, userId]);

  useEffect(() => {
    if (isAdminRoute) {
      subscribedRef.current = false;
      if (channelRef.current) {
        const ch = channelRef.current;
        channelRef.current = null;
        void ch.untrack().finally(() => {
          void ch.unsubscribe();
        });
      }
      return;
    }

    let cancelled = false;
    let channel: RealtimeChannel | null = null;

    // Only counts visitors, so it waits until the page itself is ready
    const timer = window.setTimeout(async () => {
      const { createSupabaseBrowserClient } = await import("@/lib/supabase");
      const supabase = createSupabaseBrowserClient();
      if (cancelled || !supabase || channelRef.current) return;

      const visitorId = getOrCreateVisitorId();
      const joined = supabase.channel("online-users", {
        config: {
          presence: { key: visitorId },
        },
      });
      channel = joined;
      channelRef.current = joined;

      joined.subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          subscribedRef.current = true;
          await joined.track({
            pathname: latestPathRef.current,
            userId: latestUserIdRef.current,
            online_at: new Date().toISOString(),
          });
        }
      });

    }, 3000);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      subscribedRef.current = false;
      channelRef.current = null;
      const ch = channel;
      if (ch) void ch.untrack().finally(() => void ch.unsubscribe());
    };
  }, [isAdminRoute]);

  useEffect(() => {
    if (isAdminRoute || !subscribedRef.current || !channelRef.current) return;
    void channelRef.current.track({
      pathname,
      userId,
      online_at: new Date().toISOString(),
    });
  }, [isAdminRoute, pathname, userId]);

  return null;
}
