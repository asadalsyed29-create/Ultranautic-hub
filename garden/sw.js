// Star Garden: plays offline from a saved copy; a new CACHE name downloads the new version
const CACHE = 'space-garden-v22';
const clean = r => r && r.redirected ? r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : Promise.resolve(r);
// Horizons's wardrobe (shared with Horizons, see hub/wardrobe.js)
const SHARED = ['../online/js/gl.js?v=w1', '../online/js/custom.js?v=w1', '../online/js/models.js?v=w1', '../online/js/fx.js?v=w1', '../hub/wardrobe.js?v=2', '../hub/perf3d.js?v=1', '../hub/fps.js?v=1', '../hub/warm.js?v=1'];
const FILES = [...SHARED, './', './index.html', './style.css?v=8', './js/three.min.js?v=r147', './js/three-post.js?v=r147', ...['phys', 'net', 'servers', 'sound'].map(f => './js/' + f + '.js?v=2'), './js/seeds.js?v=7', './js/tex.js?v=2', './js/fruit.js?v=5', './js/save.js?v=6', './js/drinks.js?v=2', './js/world.js?v=7', './js/game.js?v=13', './icons/icon-192.png',
  ...['garden', 'take', 'plant', 'harvest', 'combine', 'discover', 'click', 'open', 'grown', 'roll', 'jump', 'land'].map(f => './audio/' + f + '.mp3')];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(u => fetch(new Request(u, { cache: 'reload' })).then(r => r.ok && clean(r).then(x => c.put(u, x))).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('space-garden-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || !(u.pathname.startsWith(new URL('./', self.registration.scope).pathname) || SHARED.some(f => new URL(f, self.registration.scope).pathname === u.pathname))) return;
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => { if (res.ok) { const copy = res.clone(); clean(copy).then(x => caches.open(CACHE).then(c => c.put(req, x))); } return res; }).catch(() => caches.match(req, { ignoreSearch: false }).then(h => h || caches.match('./index.html')).then(clean)));
});
