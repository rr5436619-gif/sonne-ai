// Service worker: يجعل التطبيق يفتح بسرعة ويُثبَّت على الهاتف
const CACHE = 'sonne-ai-v12';
const FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './impressum.html', './datenschutz.html', './tools.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // الشبكة أولاً، ثم النسخة المحفوظة عند انقطاع الإنترنت
  e.respondWith(
    fetch(req).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return r; })
      .catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
  );
});
