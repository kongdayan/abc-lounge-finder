/* 农行贵宾厅查询 Service Worker
 * 策略：
 *  - 安装时预缓存首页、manifest、贵宾厅数据与元信息，确保首次访问后即可离线使用（含 iOS PWA）
 *  - 页面导航：network-first（4 秒超时），离线/弱网时回退到上次缓存的页面
 *  - lounges.json / lounges.meta.json：network-first（4 秒超时），有网尽量拿最新，机场弱网/离线秒回缓存
 *  - 其余同源静态资源（js/css/svg/png）：cache-first + 后台静默更新
 */
const CACHE = "abc-lounge-v3";
const NETWORK_TIMEOUT_MS = 4000;
const PRECACHE_URLS = ["/", "/manifest.webmanifest", "/lounges.json", "/lounges.meta.json"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

/** fetch 超时包装：机场公共 WiFi 常见“连着但极慢”，超时后尽快回退缓存而不是干等 */
function fetchWithTimeout(request) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("network timeout")), NETWORK_TIMEOUT_MS);
    fetch(request).then(
      (response) => {
        clearTimeout(timer);
        resolve(response);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

async function networkFirst(request, fallbackCacheMatch) {
  try {
    const response = await fetchWithTimeout(request);
    if (response.ok) {
      const cache = await caches.open(CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    if (fallbackCacheMatch) {
      const fallback = await caches.match(fallbackCacheMatch);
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
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, "/"));
    return;
  }

  if (url.pathname === "/lounges.json" || url.pathname === "/lounges.meta.json") {
    event.respondWith(networkFirst(request));
    return;
  }

  event.respondWith(cacheFirst(request));
});
