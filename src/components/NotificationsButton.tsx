"use client";

import React, { useState, useSyncExternalStore } from "react";
import { Bell, BellOff } from "lucide-react";
import { InstallHelp } from "@/components/InstallAppButton";
import {
  disablePush,
  enablePush,
  getPushState,
  subscribePushState,
} from "@/lib/pushClient";
import { useToastStore } from "@/store/toastStore";
import { cn } from "@/lib/utils";

/** Hidden when Firebase is not set up or the browser has no push support. */
export function NotificationsButton({
  className,
  promptOnly = false,
}: {
  className?: string;
  /** Show only while notifications can still be turned on. */
  promptOnly?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const showToast = useToastStore((s) => s.showToast);
  const state = useSyncExternalStore(
    subscribePushState,
    getPushState,
    () => "unavailable" as const
  );

  if (state === "unavailable") return null;
  if (promptOnly && (state === "on" || state === "blocked")) return null;

  const handleClick = async () => {
    if (state === "install-first") {
      setHelpOpen(true);
      return;
    }
    if (state === "blocked") {
      showToast("Allow notifications in your browser's site settings", "danger");
      return;
    }
    setBusy(true);
    try {
      if (state === "on") {
        await disablePush();
        showToast("Notifications turned off");
      } else if ((await enablePush()) === "on") {
        showToast("Notifications turned on");
      }
    } catch (error) {
      console.error("Notification change failed:", error);
      showToast("Could not update notifications. Please try again.", "danger");
    } finally {
      setBusy(false);
    }
  };

  const Icon = state === "on" ? BellOff : Bell;
  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        className={cn("cursor-pointer disabled:opacity-60", className)}
      >
        <Icon className="h-4 w-4" />
        <span>
          {busy
            ? "Please wait..."
            : state === "on"
              ? "Turn off notifications"
              : "Get notifications"}
        </span>
      </button>
      {helpOpen && (
        <InstallHelp forNotifications onClose={() => setHelpOpen(false)} />
      )}
    </>
  );
}
