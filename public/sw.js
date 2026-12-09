/* 全球机场贵宾厅查询 Service Worker
 * 策略：
 *  - 安装时预缓存首页、manifest、贵宾厅数据与元信息，确保首次访问后即可离线使用（含 iOS PWA）
 *  - 页面导航、贵宾厅数据/元信息与拼音索引：stale-while-revalidate，立即返回缓存并在后台更新
 *  - 未缓存的导航/数据走网络，离线导航回退到预缓存首页
 *  - 其余同源静态资源（js/css/svg/png）：cache-first + 后台静默更新
 */
const CACHE = "abc-lounge-v5";
const LEGACY_HOSTS = new Set(["abc-lounge-finder.pages.dev"]);
const IS_LEGACY_HOST = LEGACY_HOSTS.has(self.location.hostname);
const PRECACHE_URLS = [
  "/",
  "/manifest.webmanifest",
  "/lounges.json",
  "/lounges.meta.json",
  "/pinyin-index.json",
];

self.addEventListener("install", (event) => {
  if (IS_LEGACY_HOST) {
    event.waitUntil(self.skipWaiting());
    return;
  }
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  if (IS_LEGACY_HOST) {
    event.waitUntil(
      caches
        .keys()
        .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
        .then(() => self.registration.unregister()),
    );
    return;
  }
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

async function staleWhileRevalidate(event, fallbackCacheMatch) {
  const { request } = event;
  const cachePromise = caches.open(CACHE);
  const cachedPromise = cachePromise.then((cache) => cache.match(request));
  const networkResponse = fetch(request).then(async (response) => {
    if (response.ok) {
      const cache = await cachePromise;
      // 缓存写入失败（如存储空间不足）仍可返回成功的网络响应。
      await cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  });
  // 保持 SW 存活直到后台更新完成；离线失败静默处理。
  event.waitUntil(
    networkResponse.then(
      () => {},
      () => {},
    ),
  );

  const cached = await cachedPromise;
  if (cached) return cached;

  try {
    return await networkResponse;
  } catch {
    if (fallbackCacheMatch) {
      const cache = await cachePromise;
      const fallback = await cache.match(fallbackCacheMatch);
      if (fallback) return fallback;
    }
    return new Response("离线且无缓存", { status: 503, statusText: "Offline" });
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) {
    fetch(request)
      .then((response) => {
        if (response.ok) {
          caches.open(CACHE).then((cache) => cache.put(request, response.clone()));
        }
      })
      .catch(() => {});
    return cached;
  }
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(CACHE);
    cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  if (IS_LEGACY_HOST) return;
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(staleWhileRevalidate(event, "/"));
    return;
  }

  if (
    url.pathname === "/lounges.json" ||
    url.pathname === "/lounges.meta.json" ||
    url.pathname === "/pinyin-index.json"
  ) {
    event.respondWith(staleWhileRevalidate(event));
    return;
  }

  event.respondWith(cacheFirst(request));
});
