// Offline Library: saves every game's files on the device when it's installed, so they all play with no internet.
// A new CACHE name downloads the new version in the background.
const CACHE = 'offline-library-v2';
const clean = r => r && r.redirected ? r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : Promise.resolve(r);
const COMMON = ['./', './index.html', './icons/library.jpg', './icons/storm.jpg', './common/style.css?v=1', './common/three.min.js?v=r147', './common/perf3d.js?v=1', './common/warm.js?v=1', './common/sound.js?v=1'];
const STORM = ['storm/', 'storm/index.html', 'storm/style.css?v=1', ...['art', 'models', 'layout', 'fx', 'game'].map(f => 'storm/js/' + f + '.js?v=2'),
  ...['wind', 'rain', 'thunder', 'thunder2', 'wood', 'metal', 'glass', 'tree', 'house', 'clank', 'thud', 'leaves', 'tower', 'grow', 'done', 'storm', 'end'].map(f => 'storm/audio/' + f + '.mp3')].map(f => './' + f);
const FILES = [...COMMON, ...STORM];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(u => fetch(new Request(u, { cache: 'reload' })).then(r => r.ok && clean(r).then(x => c.put(u, x))).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('offline-library-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// network first (so updates show right away), the saved copy when there's no internet
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => { if (res.ok) { const copy = res.clone(); clean(copy).then(x => caches.open(CACHE).then(c => c.put(req, x))); } return res; })
    .catch(() => caches.match(req).then(h => h || (req.mode === 'navigate' ? caches.match(u.pathname.endsWith('/') ? req.url + 'index.html' : './index.html') : null)).then(h => h ? clean(h) : Response.error())));
});
