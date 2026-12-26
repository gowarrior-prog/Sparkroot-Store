import {
  firebaseVapidKey,
  firebaseWebConfig,
  isPushConfigured,
} from "@/lib/pushConfig";

const TOKEN_KEY = "sparkroot-push-token";
const CHANGE_EVENT = "sparkroot:push-change";

export type PushState = "unavailable" | "off" | "on" | "blocked";

function readToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function saveToken(token: string | null) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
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
    return "unavailable";
  }
  if (Notification.permission === "denied") return "blocked";
  return Notification.permission === "granted" && readToken() ? "on" : "off";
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

async function updateServer(method: "POST" | "DELETE", token: string) {
  const res = await fetch("/api/push/subscribe", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });
  if (!res.ok) {
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(json.error ?? "Could not update notifications");
  }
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

/** Gets the current token and subscribes it if it is new or has changed. */
async function syncPushToken() {
  const registration = await navigator.serviceWorker.ready;
  const { messaging, messagingSdk } = await loadMessaging();
  // getToken is deprecated in favour of Firebase installation IDs, but topic
  // subscriptions are documented for registration tokens only.
  const token = await messagingSdk.getToken(messaging, {
    vapidKey: firebaseVapidKey,
    serviceWorkerRegistration: registration,
  });
  if (token === readToken()) return;
  await updateServer("POST", token);
  saveToken(token);
}

/** Tokens can rotate, so refresh it on page load for people who opted in. */
export async function refreshPush() {
  if (getPushState() === "on") await syncPushToken();
}

export async function disablePush() {
  const token = readToken();
  if (!token) return;
  await updateServer("DELETE", token);
  saveToken(null);
}
