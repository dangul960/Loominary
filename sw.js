const v = "loominary-31",
  files = [
    "./",
    "index.html",
    "style.css",
    "app.mjs",
    "engine.mjs",
    "demo.mjs",
    "collection.webp",
    "collection-back.webp",
    "closet-back.webp",
    "cities.json",
    "cutout.mjs",
    "garments.bin",
    "segment.mjs",
    "ort.wasm.bundle.min.mjs",
    "ort-wasm-simd-threaded.mjs",
    "ort-wasm-simd-threaded.wasm",
    "u2netp.onnx",
    "closet.webp",
    "small.png",
    "icon.png",
    "app.webmanifest",
  ];
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(v)
      .then((c) =>
        c.addAll(files.map((file) => new Request(file, { cache: "reload" }))),
      )
      .then(() => self.skipWaiting()),
  );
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
