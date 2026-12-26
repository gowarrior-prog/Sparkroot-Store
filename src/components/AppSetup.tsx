"use client";

import { useEffect } from "react";
import { playChime, unlockChime } from "@/lib/chime";
import { reportInstall } from "@/lib/installReport";
import { refreshPush } from "@/lib/pushClient";
import { countUnread, useAlertsStore, wasGuest } from "@/store/alertsStore";
import { useAuthStore } from "@/store/authStore";

const CHECK_EVERY_MS = 30_000;
/** Without push, checking is the only way news arrives, so do it more often. */
const CHECK_WITHOUT_PUSH_MS = 10_000;

const hasPush = () =>
  "Notification" in window && Notification.permission === "granted";

/**
 * Registers the service worker, links this device to the signed-in account for
 * notifications, and keeps the header bell up to date.
 */
export function AppSetup() {
  const authChecked = useAuthStore((s) => s.authChecked);
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const isGuest = useAlertsStore((s) => s.isGuest);
  const setGuest = useAlertsStore((s) => s.setGuest);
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
    const onInstalled = () => void reportInstall(true);
    window.addEventListener("appinstalled", onInstalled);
    return () => window.removeEventListener("appinstalled", onInstalled);
  }, []);

  useEffect(() => {
    window.addEventListener("pointerdown", unlockChime);
    window.addEventListener("keydown", unlockChime);
    // public/sw.js posts a message to open pages when a notification arrives
    const onPush = (event: MessageEvent) => {
      event.ports[0]?.postMessage(playChime());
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
    void reportInstall();
    refreshPush().catch((error) =>
      console.error("Notification refresh failed:", error)
    );
  }, [authChecked, userId]);

  useEffect(() => {
    if (wasGuest()) setGuest(true);
  }, [setGuest]);

  useEffect(() => {
    if (!authChecked) return;
    if (!userId && !isGuest) {
      reset();
      return;
    }
    const check = () => {
      if (document.visibilityState === "visible") void load();
    };
    check();
    const timer = window.setInterval(
      check,
      hasPush() ? CHECK_EVERY_MS : CHECK_WITHOUT_PUSH_MS
    );
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [authChecked, userId, isGuest, load, reset]);

  // Number on the installed app's icon, where the device supports it
  useEffect(() => {
    if (!("setAppBadge" in navigator)) return;
    const update = unread ? navigator.setAppBadge(unread) : navigator.clearAppBadge();
    update.catch(() => {});
  }, [unread]);

  return null;
}
