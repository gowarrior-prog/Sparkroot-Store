import {
  firebaseVapidKey,
  firebaseWebConfig,
  isPushConfigured,
} from "@/lib/pushConfig";
import { isIos, isRunningAsApp } from "@/lib/installPrompt";
import { useAuthStore } from "@/store/authStore";

const TOKEN_KEY = "sparkroot-push-token";
/** The account this device receives order and message news for. */
const USER_KEY = "sparkroot-push-user";
const CHANGE_EVENT = "sparkroot:push-change";

export type PushState =
  | "unavailable"
  /** iPhone and iPad only allow notifications in the Home Screen app. */
  | "install-first"
  | "off"
  | "on"
  | "blocked";

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function save(token: string | null, userId: string | null) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
    if (userId) window.localStorage.setItem(USER_KEY, userId);
    else window.localStorage.removeItem(USER_KEY);
  } catch {
    // Ignore storage access restrictions
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribePushState(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

export function getPushState(): PushState {
  if (
    !isPushConfigured ||
    !("serviceWorker" in navigator) ||
    !("PushManager" in window) ||
    !("Notification" in window)
  ) {
    return isPushConfigured && isIos() && !isRunningAsApp()
      ? "install-first"
      : "unavailable";
  }
  if (Notification.permission === "denied") return "blocked";
  return Notification.permission === "granted" && read(TOKEN_KEY) ? "on" : "off";
}

async function loadMessaging() {
  // Loaded on demand so visitors who never opt in do not download Firebase
  const [{ getApps, initializeApp }, messagingSdk] = await Promise.all([
    import("firebase/app"),
    import("firebase/messaging"),
  ]);
  const app = getApps()[0] ?? initializeApp(firebaseWebConfig);
  return { messaging: messagingSdk.getMessaging(app), messagingSdk };
}

async function updateServer(
  method: "POST" | "DELETE",
  body: { token: string; userId?: string | null }
) {
  const res = await fetch("/api/push/subscribe", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as {
    error?: string;
    userId?: string | null;
  };
  if (!res.ok) throw new Error(json.error ?? "Could not update notifications");
  return json.userId ?? null;
}

/** Must be called from a click: browsers only show the permission box then. */
export async function enablePush(): Promise<PushState> {
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    window.dispatchEvent(new Event(CHANGE_EVENT));
    return getPushState();
  }
  await syncPushToken();
  return getPushState();
}

let lastSync: Promise<void> = Promise.resolve();

/** One at a time, so a quick sign-out cannot finish before the sign-in. */
function syncPushToken(force = false) {
  const next = lastSync.catch(() => {}).then(() => runSync(force));
  lastSync = next;
  return next;
}

/** Subscribes this device if its token or the signed-in account changed. */
async function runSync(force: boolean) {
  const registration = await navigator.serviceWorker.ready;
  const { messaging, messagingSdk } = await loadMessaging();
  // getToken is deprecated in favour of Firebase installation IDs, but topic
  // subscriptions are documented for registration tokens only.
  const token = await messagingSdk.getToken(messaging, {
    vapidKey: firebaseVapidKey,
    serviceWorkerRegistration: registration,
  });
  const userId = useAuthStore.getState().user?.id ?? null;
  const upToDate = token === read(TOKEN_KEY) && userId === read(USER_KEY);
  if (upToDate && !force) return;
  const linked = await updateServer("POST", { token, userId });
  save(token, linked);
}

/** Runs on page load, sign-in and sign-out for people who opted in. */
export async function refreshPush() {
  if (getPushState() === "on") await syncPushToken();
}

/** After a guest orders or writes to us, so news can reach this device too. */
export async function linkGuest() {
  if (getPushState() === "on") await syncPushToken(true);
}

export async function disablePush() {
  const token = read(TOKEN_KEY);
  if (!token) return;
  await updateServer("DELETE", { token });
  save(null, null);
}
