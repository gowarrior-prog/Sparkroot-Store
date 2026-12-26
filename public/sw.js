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

// Open pages update their bell and play SparkRoot's tone. Resolves to true when
// one of them did play it; a frozen or closed page does not answer in time.
async function tellOpenPages() {
  const pages = await self.clients.matchAll({ type: "window" });
  if (pages.length === 0) return false;
  return new Promise((resolve) => {
    setTimeout(() => resolve(false), 500);
    for (const page of pages) {
      const { port1, port2 } = new MessageChannel();
      port1.onmessage = (e) => e.data === true && resolve(true);
      page.postMessage("push", [port2]);
    }
  });
}

// FCM delivers our data-only messages as { data: { title, body, url } }.
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data?.json()?.data ?? {};
  } catch {
    // Fall through to the default text below
  }
  event.waitUntil(
    tellOpenPages().then((rang) =>
      self.registration.showNotification(data.title || "SparkRoot", {
        body: data.body || "",
        icon: "/icons/icon-192.png",
        // Small one-colour logo for the Android status bar
        badge: "/icons/badge-96.png",
        // One sound only: SparkRoot's tone, or else the device's own.
        // Browsers reject a vibration pattern on a silent notification.
        ...(rang
          ? { silent: true }
          : { vibrate: [90, 60, 90, 60, 90, 180, 350] }),
        data: { url: data.url || "/" },
      })
    )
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
