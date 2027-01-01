const C = 'mahami-v44';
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
  if (e.request.method !== 'GET') return;
  // نحفظ ملفات التطبيق ومكتباته فقط، ولا نلمس طلبات Firebase
  const url = new URL(e.request.url);
  const hosts = [self.location.host, 'fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.tailwindcss.com', 'cdnjs.cloudflare.com', 'www.gstatic.com'];
  if (!hosts.includes(url.host)) return;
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

// الضغط على الإشعار يفتح التطبيق
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(all => all.length ? all[0].focus() : self.clients.openWindow('./')));
});
