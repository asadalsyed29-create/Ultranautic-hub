// Extraterrestrial Tiles: works offline from a saved copy; a new CACHE name downloads the new version. Songs are kept in their own cache once played.
const CACHE = 'tiles-v2', SONGS = 'tiles-songs-v1';
const clean = r => r && r.redirected ? r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : Promise.resolve(r);
const FILES = ['./', './index.html', './style.css?v=2', './js/songs.js?v=2', './js/audio.js?v=2', './js/game.js?v=2', './js/app.js?v=2', './icons/icon.jpg', './maps/cold.json?v=2', './maps/day.json?v=2', './maps/deep.json?v=2', './maps/forest.json?v=2', './maps/night.json?v=2', './maps/r10.json?v=2', './maps/r11.json?v=2', './maps/r12.json?v=2', './maps/r13.json?v=2', './maps/r14.json?v=2', './maps/r15.json?v=2', './maps/r2.json?v=2', './maps/r3.json?v=2', './maps/r4.json?v=2', './maps/r6.json?v=2', './maps/r7.json?v=2', './maps/r8.json?v=2', './maps/r9.json?v=2', './maps/sky.json?v=2', './bg/cold.jpg', './bg/day.jpg', './bg/deep.jpg', './bg/forest.jpg', './bg/night.jpg', './bg/r10.jpg', './bg/r11.jpg', './bg/r12.jpg', './bg/r13.jpg', './bg/r14.jpg', './bg/r15.jpg', './bg/r2.jpg', './bg/r3.jpg', './bg/r4.jpg', './bg/r6.jpg', './bg/r7.jpg', './bg/r8.jpg', './bg/r9.jpg', './bg/sky.jpg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(u => fetch(new Request(u, { cache: 'reload' })).then(r => r.ok && clean(r).then(x => c.put(u, x))).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('tiles-') && k !== CACHE && k !== SONGS).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin) return;
  // songs: network first (so a changed song comes through), saved copy when offline
  if (u.pathname.endsWith('.mp3')) { e.respondWith(fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(SONGS).then(c => c.put(req, copy)); } return r; }).catch(() => caches.open(SONGS).then(c => c.match(req)))); return; }
  if (!u.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => { if (res.ok) { const copy = res.clone(); clean(copy).then(x => caches.open(CACHE).then(c => c.put(req, x))); } return res; }).catch(() => caches.match(req, { ignoreSearch: false }).then(h => h || caches.match('./index.html')).then(clean)));
});
