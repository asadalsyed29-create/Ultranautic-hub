// Extraterrestrial Tiles: works offline from a saved copy; a new CACHE name downloads the new version. The instrument samples are kept in their own cache.
const CACHE = 'tiles-v1', SAMPLES = 'tiles-samples-v1';
const clean = r => r && r.redirected ? r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : Promise.resolve(r);
const FILES = ['./', './index.html', './style.css?v=1', './js/sets.js?v=1', './js/songs.js?v=1', './js/arrange.js?v=1', './js/audio.js?v=1', './js/scenes.js?v=1', './js/game.js?v=1', './js/app.js?v=1', './icons/icon.jpg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(u => fetch(new Request(u, { cache: 'reload' })).then(r => r.ok && clean(r).then(x => c.put(u, x))).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('tiles-') && k !== CACHE && k !== SAMPLES).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin) return;
  // recorded samples never change: saved copy first
  if (u.pathname.includes('/music/samples/')) { e.respondWith(caches.open(SAMPLES).then(c => c.match(req).then(h => h || fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; })))); return; }
  if (!u.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => { if (res.ok) { const copy = res.clone(); clean(copy).then(x => caches.open(CACHE).then(c => c.put(req, x))); } return res; }).catch(() => caches.match(req, { ignoreSearch: false }).then(h => h || caches.match('./index.html')).then(clean)));
});
