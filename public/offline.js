// Opt-in, network-first recovery. Never cache account, API or third-party requests.
const cacheName = "sanjaya-public-v1";
self.addEventListener("install", (event) =>
  event.waitUntil(self.skipWaiting()),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);
self.addEventListener("fetch", (event) => {
  const request = event.request,
    url = new URL(request.url);
  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    request.headers.has("range")
  )
    return;
  const home =
    request.mode === "navigate" && url.pathname === "/" && !url.search;
  const asset =
    /^\/(?:_next\/static\/|engines\/)/.test(url.pathname) ||
    /^\/(?:mark\.svg|lens\.webp|scene\.jpg|label\.png|icon-\d+\.png|manifest\.webmanifest)$/.test(
      url.pathname,
    );
  if (!home && !asset) return;
  event.respondWith(
    (async () => {
      try {
        const response = await fetch(request);
        if (response.ok && asset && !response.redirected) {
          const copy = response.clone();
          try {
            if (await caches.has(cacheName))
              await (await caches.open(cacheName)).put(request, copy);
          } catch {}
        }
        return response;
      } catch {
        const saved = await (
          await caches.open(cacheName)
        ).match(home ? "/" : request, { ignoreVary: true });
        return saved || Response.error();
      }
    })(),
  );
});
