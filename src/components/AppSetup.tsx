"use client";

import { useEffect } from "react";
import { playChime, unlockChime } from "@/lib/chime";
import { refreshPush } from "@/lib/pushClient";
import { countUnread, useAlertsStore } from "@/store/alertsStore";
import { useAuthStore } from "@/store/authStore";

const CHECK_EVERY_MS = 30_000;

/**
 * Registers the service worker, links this device to the signed-in account for
 * notifications, and keeps the header bell up to date.
 */
export function AppSetup() {
  const authChecked = useAuthStore((s) => s.authChecked);
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const load = useAlertsStore((s) => s.load);
  const reset = useAlertsStore((s) => s.reset);
  const unread = useAlertsStore(countUnread);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch((error) => console.error("App setup failed:", error));
  }, []);

  useEffect(() => {
    window.addEventListener("pointerdown", unlockChime);
    window.addEventListener("keydown", unlockChime);
    // public/sw.js posts a message to open pages when a notification arrives
    const onPush = () => {
      playChime();
      void load();
    };
    navigator.serviceWorker?.addEventListener("message", onPush);
    return () => {
      window.removeEventListener("pointerdown", unlockChime);
      window.removeEventListener("keydown", unlockChime);
      navigator.serviceWorker?.removeEventListener("message", onPush);
    };
  }, [load]);

  useEffect(() => {
    if (!authChecked) return;
    refreshPush().catch((error) =>
      console.error("Notification refresh failed:", error)
    );
  }, [authChecked, userId]);

  useEffect(() => {
    if (!userId) {
      reset();
      return;
    }
    const check = () => {
      if (document.visibilityState === "visible") void load();
    };
    check();
    const timer = window.setInterval(check, CHECK_EVERY_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [userId, load, reset]);

  // Number on the installed app's icon, where the device supports it
  useEffect(() => {
    if (!("setAppBadge" in navigator)) return;
    const update = unread ? navigator.setAppBadge(unread) : navigator.clearAppBadge();
    update.catch(() => {});
  }, [unread]);

  return null;
}
