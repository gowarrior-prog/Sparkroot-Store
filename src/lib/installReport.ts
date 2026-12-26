import { isIos, isRunningAsApp } from "@/lib/installPrompt";
import { useAuthStore } from "@/store/authStore";

const DEVICE_KEY = "sparkroot-install-id";
const REPORTED_KEY = "sparkroot-install-reported";

/**
 * Tells the shop that this device has the app. Sent again when the day or the
 * signed-in account changes, so the admin sees who uses it and how recently.
 */
export async function reportInstall(justInstalled = false) {
  if (!justInstalled && !isRunningAsApp()) return;
  try {
    const userId = useAuthStore.getState().user?.id ?? "";
    const report = `${new Date().toISOString().slice(0, 10)}:${userId}`;
    if (window.localStorage.getItem(REPORTED_KEY) === report) return;

    let deviceId = window.localStorage.getItem(DEVICE_KEY);
    if (!deviceId) {
      deviceId = crypto.randomUUID();
      window.localStorage.setItem(DEVICE_KEY, deviceId);
    }
    const res = await fetch("/api/installs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        deviceId,
        platform: isIos()
          ? "iPhone"
          : /Android/i.test(navigator.userAgent)
            ? "Android"
            : "Computer",
      }),
    });
    if (res.ok) window.localStorage.setItem(REPORTED_KEY, report);
  } catch {
    // Offline or storage blocked: the next opening reports it
  }
}
