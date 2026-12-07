// Carrier Night: plays offline from a saved copy; a new CACHE name downloads the new version
const CACHE = 'carrier-night-v2';
// Cloudflare answers /x/index.html with a redirect to /x/; a saved redirect can't open a page, so keep a plain copy
const clean = r => r && r.redirected ? r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : Promise.resolve(r);
const FILES = ['./', './index.html', './style.css?v=1', './js/three.min.js?v=r147', './js/three-post.js?v=r147', './js/tex.js?v=1', './js/kit.js?v=1', './js/phys.js?v=1', './js/models.js?v=1', './js/world.js?v=1', './js/sound.js?v=1', './js/net.js?v=1', './js/servers.js?v=1', './js/game.js?v=1', './icons/icon-192.png',
  ...['day', 'home', 'night', 'dusk', 'dawn', 'gulped', 'roll', 'rollmetal', 'jump', 'land', 'take', 'place', 'build', 'coins', 'buy', 'roar', 'dive', 'gulp', 'wind', 'hum', 'click'].map(f => './audio/' + f + '.mp3')];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(u => fetch(new Request(u, { cache: 'reload' })).then(r => r.ok && clean(r).then(x => c.put(u, x))).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('carrier-night-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => { if (res.ok) { const copy = res.clone(); clean(copy).then(x => caches.open(CACHE).then(c => c.put(req, x))); } return res; }).catch(() => caches.match(req, { ignoreSearch: false }).then(h => h || caches.match('./index.html')).then(clean)));
});
