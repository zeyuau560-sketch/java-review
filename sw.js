// 离线可用：有网时用最新的；没网、很慢或服务器出错时，用上次存下来的。
const CACHE = 'java-review-1';
const PAGE = './', EXTRA = ['manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const get = f => new Request(f, {cache:'reload'});
// 网页必须存好；图标没拿到也不影响离线打开
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.add(get(PAGE)).then(() => Promise.all(EXTRA.map(f => c.add(get(f)).catch(() => {}))))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('java-review-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? PAGE : e.request, saved = () => caches.match(key);
  const net = fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy))); }
    return r.status >= 500 ? saved().then(old => old || r) : r;
  });
  // 信号很差时最多等 3 秒
  const slow = new Promise(ok => setTimeout(ok, 3000)).then(saved).then(r => r || net);
  e.respondWith(Promise.race([net.catch(() => saved().then(r => r || Response.error())), slow]));
});
