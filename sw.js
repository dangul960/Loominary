const v = "loominary-1",
  files = [
    "./",
    "index.html",
    "style.css",
    "app.mjs",
    "engine.mjs",
    "closet.webp",
    "small.png",
    "icon.png",
    "app.webmanifest",
  ];
self.oninstall = (e) =>
  e.waitUntil(caches.open(v).then((c) => c.addAll(files)));
self.onactivate = (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("loominary-") && k !== v)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => clients.claim()),
  );
self.onfetch = (e) => {
  const u = new URL(e.request.url);
  if (!u.href.startsWith(self.registration.scope)) return;
  e.respondWith(
    caches
      .open(v)
      .then(
        async (c) =>
          (await c.match(e.request, { ignoreSearch: true })) ||
          fetch(e.request),
      ),
  );
};
