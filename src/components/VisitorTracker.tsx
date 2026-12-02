"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createSupabaseBrowserClient } from "@/lib/supabase";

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
  const isAdminRoute = pathname.startsWith("/admin");
  const channelRef = useRef<RealtimeChannel | null>(null);
  const subscribedRef = useRef(false);
  const latestPathRef = useRef(pathname);
  latestPathRef.current = pathname;

  useEffect(() => {
    if (isAdminRoute) {
      subscribedRef.current = false;
      if (channelRef.current) {
        const supabase = createSupabaseBrowserClient();
        const ch = channelRef.current;
        channelRef.current = null;
        void ch.untrack().catch(() => {});
        if (supabase) {
          void supabase.removeChannel(ch);
        } else {
          void ch.unsubscribe();
        }
      }
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase || channelRef.current) return;

    const visitorId = getOrCreateVisitorId();
    const channel = supabase.channel("online-users", {
      config: {
        presence: { key: visitorId },
      },
    });
    channelRef.current = channel;

    channel.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        subscribedRef.current = true;
        await channel.track({
          pathname: latestPathRef.current,
          online_at: new Date().toISOString(),
        });
      }
    });

    return () => {
      subscribedRef.current = false;
      channelRef.current = null;
      void channel.untrack().catch(() => {});
      void supabase.removeChannel(channel);
    };
  }, [isAdminRoute]);

  useEffect(() => {
    if (isAdminRoute || !subscribedRef.current || !channelRef.current) return;
    void channelRef.current.track({
      pathname,
      online_at: new Date().toISOString(),
    });
  }, [isAdminRoute, pathname]);

  return null;
}
