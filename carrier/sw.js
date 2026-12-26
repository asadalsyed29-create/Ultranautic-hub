// Gulper Night: plays offline from a saved copy; a new CACHE name downloads the new version
const CACHE = 'carrier-night-v15';
// Cloudflare answers /x/index.html with a redirect to /x/; a saved redirect can't open a page, so keep a plain copy
const clean = r => r && r.redirected ? r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : Promise.resolve(r);
// Horizons's wardrobe (shared with Horizons, see hub/wardrobe.js)
const SHARED = ['../online/js/gl.js?v=w1', '../online/js/custom.js?v=w1', '../online/js/models.js?v=w1', '../online/js/fx.js?v=w1', '../hub/wardrobe.js?v=2', '../hub/perf3d.js?v=1', '../hub/fps.js?v=1', '../hub/warm.js?v=1'];
const FILES = [...SHARED, './', './index.html', './style.css?v=8', './js/three.min.js?v=r147', './js/three-post.js?v=r147', ...['tex', 'kit', 'phys', 'furniture', 'models', 'gulper', 'world', 'sound', 'net', 'servers'].map(f => './js/' + f + '.js?v=' + (f === 'models' ? 9 : ['gulper', 'world'].includes(f) ? 8 : 7)), './js/game.js?v=13', './icons/icon-192.png',
  ...['day', 'home', 'night', 'dusk', 'dawn', 'gulped', 'roll', 'rollmetal', 'jump', 'land', 'take', 'place', 'build', 'coins', 'buy', 'roar', 'dive', 'gulp', 'hum', 'click', 'suit', 'jet', 'lock', 'door'].map(f => './audio/' + f + '.mp3')];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(u => fetch(new Request(u, { cache: 'reload' })).then(r => r.ok && clean(r).then(x => c.put(u, x))).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('carrier-night-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || !(u.pathname.startsWith(new URL('./', self.registration.scope).pathname) || SHARED.some(f => new URL(f, self.registration.scope).pathname === u.pathname))) return;
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => { if (res.ok) { const copy = res.clone(); clean(copy).then(x => caches.open(CACHE).then(c => c.put(req, x))); } return res; }).catch(() => caches.match(req, { ignoreSearch: false }).then(h => h || caches.match('./index.html')).then(clean)));
});
