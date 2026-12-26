"use client";

import { useEffect } from "react";
import { refreshPush } from "@/lib/pushClient";

/** Registers the service worker used by the installed app and notifications. */
export function AppSetup() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then(refreshPush)
      .catch((error) => console.error("App setup failed:", error));
  }, []);

  return null;
}
