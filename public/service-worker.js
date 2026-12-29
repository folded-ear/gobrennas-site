// I replace the service worker of the old client

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => event.waitUntil(evict()));

async function evict() {
  const windows = await self.clients.matchAll({ type: "window" });
  const cacheNames = await caches.keys();
  await Promise.allSettled(cacheNames.map((name) => caches.delete(name)));
  // Still registered, I'd make the next worker for this scope wait.
  await self.registration.unregister();
  // Not awaited: a navigation can itself wait for activation to finish.
  windows.forEach((w) => w.navigate(w.url).catch(() => {}));
}
