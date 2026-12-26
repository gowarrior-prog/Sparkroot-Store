"use client";

import React, { useEffect, useState } from "react";
import { Activity, Eye } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseBrowserClient } from "@/lib/supabase";

interface PresencePayload {
  pathname?: string;
  online_at?: string;
}

interface PageBreakdown {
  pathname: string;
  count: number;
}

type ConnectionState = "connecting" | "live" | "error" | "unavailable";

export function ActiveUsersCard() {
  const [activeCount, setActiveCount] = useState<number>(0);
  const [pageBreakdown, setPageBreakdown] = useState<PageBreakdown[]>([]);
  const [connState, setConnState] = useState<ConnectionState>(() =>
    isSupabaseConfigured() ? "connecting" : "unavailable"
  );

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    let cancelled = false;
    let activeChannel: ReturnType<typeof supabase.channel> | null = null;

    const timer = setTimeout(() => {
      if (cancelled) return;
      const channel = supabase.channel("online-users");
      activeChannel = channel;

      const syncPresence = () => {
        if (cancelled) return;
        const state = channel.presenceState<PresencePayload>();
        const entries = Object.entries(state);
        setActiveCount(entries.length);

        const countsByPath = new Map<string, number>();
        for (const [, metas] of entries) {
          const latest = metas[metas.length - 1];
          const path =
            typeof latest?.pathname === "string" && latest.pathname.length > 0
              ? latest.pathname
              : "/";
          countsByPath.set(path, (countsByPath.get(path) ?? 0) + 1);
        }

        const sorted = Array.from(countsByPath.entries())
          .map(([pathname, count]) => ({ pathname, count }))
          .sort(
            (a, b) => b.count - a.count || a.pathname.localeCompare(b.pathname)
          );

        setPageBreakdown(sorted);
      };

      channel
        .on("presence", { event: "sync" }, syncPresence)
        .on("presence", { event: "join" }, syncPresence)
        .on("presence", { event: "leave" }, syncPresence)
        .subscribe((status, err) => {
          if (cancelled) return;
          if (status === "SUBSCRIBED") {
            setConnState("live");
            syncPresence();
          } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            console.error("Supabase Realtime Presence error:", status, err);
            setConnState("error");
          } else if (status === "CLOSED") {
            setConnState("connecting");
          }
        });
    }, 50);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (activeChannel) {
        void activeChannel.unsubscribe();
      }
    };
  }, []);

  const statusLabel =
    connState === "live"
      ? "Live"
      : connState === "error"
        ? "Realtime offline"
        : connState === "unavailable"
          ? "Not configured"
          : "Connecting";

  return (
    <div className="p-6 rounded-[24px] bg-card border border-line space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl bg-tile grid place-items-center text-fg">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xs font-semibold tracking-[0.12em] uppercase text-muted block">
              Live Storefront Traffic
            </span>
            <div className="flex items-center gap-2.5 mt-0.5">
              <p className="font-heading text-3xl font-bold text-fg tabular-nums">
                {activeCount}
              </p>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-tile px-2.5 py-0.5 text-[11px] font-semibold text-fg">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span
                    className={
                      connState === "live"
                        ? "animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"
                        : "hidden"
                    }
                  />
                  <span
                    className={
                      connState === "live"
                        ? "relative inline-flex rounded-full h-2 w-2 bg-emerald-500"
                        : connState === "error"
                          ? "relative inline-flex rounded-full h-2 w-2 bg-danger"
                          : "relative inline-flex rounded-full h-2 w-2 bg-muted"
                    }
                  />
                </span>
                <span>{statusLabel}</span>
              </span>
            </div>
          </div>
        </div>
        <span className="text-xs text-muted">
          Active {activeCount === 1 ? "visitor" : "visitors"} right now
        </span>
      </div>

      {pageBreakdown.length === 0 ? (
        <div className="rounded-2xl bg-tile/60 px-4 py-3 text-xs text-muted">
          No public visitors currently browsing the storefront.
        </div>
      ) : (
        <div className="space-y-2">
          <span className="text-[11px] font-semibold tracking-[0.12em] uppercase text-muted block">
            Active pages
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {pageBreakdown.map((item) => (
              <div
                key={item.pathname}
                className="flex items-center justify-between gap-3 rounded-2xl border border-line/70 bg-bg px-3.5 py-2.5"
              >
                <span className="inline-flex items-center gap-2 text-xs font-medium text-fg truncate">
                  <Eye className="h-3.5 w-3.5 shrink-0 text-muted" />
                  <span className="truncate">{item.pathname}</span>
                </span>
                <span className="shrink-0 rounded-full bg-tile px-2 py-0.5 text-xs font-semibold text-fg tabular-nums">
                  {item.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
