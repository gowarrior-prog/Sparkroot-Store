// SparkRoot service worker: push notifications (also when the site is closed)
// and an offline page. It never caches store pages or API data.
const CACHE = "sparkroot-offline-v1";
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(new Request(OFFLINE_URL, { cache: "reload" })))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("sparkroot-") && k !== CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(async () => {
      return (await caches.match(OFFLINE_URL)) ?? Response.error();
    })
  );
});

// FCM delivers our data-only messages as { data: { title, body, url } }.
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data?.json()?.data ?? {};
  } catch {
    // Fall through to the default text below
  }
  event.waitUntil(
    Promise.all([
      self.registration.showNotification(data.title || "SparkRoot", {
        body: data.body || "",
        icon: "/icons/icon-192.png",
        // Small one-colour logo for the Android status bar
        badge: "/icons/badge-96.png",
        vibrate: [90, 60, 90, 60, 90, 180, 350],
        data: { url: data.url || "/" },
      }),
      // Lets open pages update their bell straight away
      self.clients
        .matchAll({ type: "window" })
        .then((pages) => pages.forEach((page) => page.postMessage("push"))),
    ])
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  let target = new URL(event.notification.data?.url || "/", self.location.origin);
  if (target.origin !== self.location.origin) {
    target = new URL("/", self.location.origin);
  }
  event.waitUntil(self.clients.openWindow(target.href));
});
