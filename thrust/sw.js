// Thrustwalker: plays offline from a saved copy; a new CACHE name downloads the new version
const CACHE = 'thrustwalker-v10';
const clean = r => r && r.redirected ? r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : Promise.resolve(r);
const FILES = ['./', './index.html', './style.css?v=4', './js/three.min.js?v=r147', ...['tex', 'sound'].map(f => './js/' + f + '.js?v=1'), './js/kit.js?v=2', './js/world1.js?v=2', './js/world2.js?v=2', ...['paint', 'phys'].map(f => './js/' + f + '.js?v=2'), './js/bot.js?v=5', './js/game.js?v=10', './icons/icon-192.png',
  ...['cove', 'mill', 'clock', 'green', 'mine', 'frost', 'rink', 'obs', 'lodge', 'shaft', 'step', 'jump', 'burst', 'hover', 'dash', 'land', 'drop', 'crate', 'splash', 'door', 'unlock', 'nope', 'talk', 'pick', 'put', 'pour', 'pump', 'beep', 'lift', 'ring', 'gear', 'click', 'chip', 'core', 'upgrade', 'liftoff', 'print', 'spray', 'sea', 'wind'].map(f => './audio/' + f + '.mp3')];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(u => fetch(new Request(u, { cache: 'reload' })).then(r => r.ok && clean(r).then(x => c.put(u, x))).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('thrustwalker-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => { if (res.ok) { const copy = res.clone(); clean(copy).then(x => caches.open(CACHE).then(c => c.put(req, x))); } return res; }).catch(() => caches.match(req, { ignoreSearch: false }).then(h => h || caches.match('./index.html')).then(clean)));
});
