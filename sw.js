const C = 'mahami-v9';
const LOCAL = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(LOCAL.map(u => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('mahami-') && k !== C).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// يفتح من النسخة المحفوظة فوراً، ثم يحدّثها في الخلفية
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith('http')) return;
  const answer = caches.open(C).then(async c => {
    const saved = await c.match(e.request);
    const fresh = fetch(e.request).then(async r => {
      if (r.ok || r.type === 'opaque') await c.put(e.request, r.clone());
      return r;
    });
    if (saved) { fresh.catch(() => {}); return saved; }
    return fresh;
  });
  e.respondWith(answer);
  e.waitUntil(answer.then(() => {}).catch(() => {}));
});
