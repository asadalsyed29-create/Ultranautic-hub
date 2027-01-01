// Ballz: plays offline from a saved copy; a new CACHE name downloads the new version
const CACHE = 'ballz-v1';
const clean = r => r && r.redirected ? r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : Promise.resolve(r);
const FILES = ['./', './index.html', './style.css?v=1', ...['sim', 'draw', 'audio', 'app'].map(f => './js/' + f + '.js?v=1'), './icons/icon.jpg',
  ...['bb0', 'bb1', 'bb2', 'boom', 'clap', 'clink', 'coin', 'drip', 'glass', 'golf0', 'golf1', 'knock', 'mar0', 'mar1', 'menu', 'n_bells', 'n_celesta', 'n_dulcimer', 'n_glock', 'n_guitar', 'n_harp', 'n_kalimba', 'n_koto', 'n_marimba', 'n_musicbox', 'n_piano', 'n_pizz', 'n_steeldrum', 'n_timpani', 'n_vibes', 'n_xylo', 'pop', 'pp0', 'pp1', 'pp2', 'rub0', 'rub1', 'rub2', 'scrap', 'sim', 'snare', 'spike', 'tink', 'whoosh', 'wood0', 'wood1'].map(f => './audio/' + f + '.mp3')];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(u => fetch(new Request(u, { cache: 'reload' })).then(r => r.ok && clean(r).then(x => c.put(u, x))).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ballz-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => { if (res.ok) { const copy = res.clone(); clean(copy).then(x => caches.open(CACHE).then(c => c.put(req, x))); } return res; }).catch(() => caches.match(req, { ignoreSearch: false }).then(h => h || caches.match('./index.html')).then(clean)));
});
