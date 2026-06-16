// Service Worker — 词脉
// 版本号：每次部署时自动生成（通过 build 脚本或手动更新）
const CACHE = "cimai-v4";
const OFFLINE_CACHE = "cimai-offline-v2";

// 预缓存的关键路由
const PRECACHE_URLS = [
  "/",
  "/camera",
  "/library",
  "/study",
  "/review",
  "/reading",
  "/stats",
  "/settings",
];

const OFFLINE_FALLBACK = "/offline.html";

// 安装：预缓存关键路由
self.addEventListener("install", (event) => {
  event.waitUntil(
    Promise.all([
      caches.open(CACHE).then((cache) => cache.addAll(PRECACHE_URLS)),
      caches.open(OFFLINE_CACHE).then((cache) => cache.add(OFFLINE_FALLBACK)),
    ])
  );
  self.skipWaiting();
});

// 激活：清理旧缓存
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE && k !== OFFLINE_CACHE)
          .map((k) => {
            console.log("[SW] 删除旧缓存:", k);
            return caches.delete(k);
          })
      )
    )
  );
  self.clients.claim();
});

// 请求拦截
self.addEventListener("fetch", (event) => {
  // 只处理 GET 请求
  if (event.request.method !== "GET") return;

  // 忽略非同源请求（如 AI API 调用）
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // /_next/static/* — 带内容哈希的静态资源
  // 缓存优先策略：安全，因为文件名会随内容变化
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.open(CACHE).then((cache) =>
        cache.match(event.request).then((cached) => {
          if (cached) return cached;
          return fetch(event.request).then((response) => {
            if (response.ok) {
              cache.put(event.request, response.clone());
            }
            return response;
          });
        })
      )
    );
    return;
  }

  // 导航请求 — 网络优先，离线回退
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          // 更新预缓存
          const clone = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, clone));
          return response;
        })
        .catch(() =>
          caches.match(event.request).then(
            (cached) => cached || caches.match(OFFLINE_FALLBACK)
          )
        )
    );
    return;
  }

  // API 请求（/api/*）— 不缓存，直接走网络
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(fetch(event.request));
    return;
  }

  // 其他静态资源 — stale-while-revalidate
  event.respondWith(
    caches.open(CACHE).then((cache) =>
      cache.match(event.request).then((cached) => {
        const fetchPromise = fetch(event.request)
          .then((response) => {
            if (response.ok) {
              cache.put(event.request, response.clone());
            }
            return response;
          })
          .catch(() => cached);

        return cached || fetchPromise;
      })
    )
  );
});
