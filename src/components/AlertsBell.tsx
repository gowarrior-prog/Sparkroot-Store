"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Bell } from "lucide-react";
import { NotificationsButton } from "@/components/NotificationsButton";
import { countUnread, useAlertsStore } from "@/store/alertsStore";
import { useAuthStore } from "@/store/authStore";
import type { AlertItem } from "@/types/store";
import { cn } from "@/lib/utils";

const itemClass =
  "w-full flex items-start gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-tile transition-colors cursor-pointer";

/** Order and message news. Works without the browser's notification permission. */
export function AlertsBell({
  onSelect,
  className,
}: {
  /** Handles a click in place, instead of opening the alert's page. */
  onSelect?: (alert: AlertItem) => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  // Marking as read clears the count, so remember what was new on opening
  const [newSince, setNewSince] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const signedIn = useAuthStore((s) => s.isAuthenticated);
  const alerts = useAlertsStore((s) => s.alerts);
  const seenAt = useAlertsStore((s) => s.seenAt);
  const unread = useAlertsStore(countUnread);
  const markSeen = useAlertsStore((s) => s.markSeen);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Element;
      // The iPhone help window opens from this menu but lives outside it
      if (ref.current?.contains(target) || target.closest('[role="dialog"]')) {
        return;
      }
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = () => {
    if (!open) {
      setNewSince(seenAt);
      markSeen();
    }
    setOpen(!open);
  };

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label={unread ? `Notifications, ${unread} new` : "Notifications"}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-fg hover:bg-tile transition-colors cursor-pointer"
      >
        <Bell
          // A new count restarts the ringing animation
          key={unread}
          className={cn("h-[18px] w-[18px]", unread > 0 && "animate-bell-ring")}
        />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-16 z-50 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-3 sm:w-80 rounded-[20px] border border-line bg-card p-2 text-fg shadow-xl animate-fade-up">
          <p className="px-3 pt-2 pb-1.5 font-heading text-base font-bold">
            Notifications
          </p>

          {alerts.length > 0 ? (
            <ul className="max-h-[60vh] overflow-y-auto">
              {alerts.map((a) => {
                const content = (
                  <>
                    <Image
                      src="/icons/icon-192.png"
                      alt=""
                      width={36}
                      height={36}
                      unoptimized
                      className="h-9 w-9 shrink-0 rounded-full border border-line bg-white"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">
                        {a.title}
                      </span>
                      <span className="block text-xs text-muted break-words">
                        {a.body}
                      </span>
                      <span className="block text-[11px] text-muted mt-0.5">
                        {new Date(a.at).toLocaleString("en-GB", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </span>
                    {a.at > newSince && (
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-danger">
                        <span className="sr-only">New</span>
                      </span>
                    )}
                  </>
                );
                return (
                  <li key={a.id}>
                    {onSelect ? (
                      <button
                        type="button"
                        onClick={() => {
                          setOpen(false);
                          onSelect(a);
                        }}
                        className={itemClass}
                      >
                        {content}
                      </button>
                    ) : (
                      <Link
                        href={a.url}
                        onClick={() => setOpen(false)}
                        className={itemClass}
                      >
                        {content}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-3 py-3 text-sm text-muted">
              {signedIn
                ? "Nothing new yet. Order updates and messages will show here."
                : "Order updates and replies to your messages will show here."}
            </p>
          )}

          <NotificationsButton
            promptOnly
            className="mt-1 w-full inline-flex h-10 items-center justify-center gap-2 rounded-full bg-accent text-sm font-semibold text-accent-fg"
          />
        </div>
      )}
    </div>
  );
}
