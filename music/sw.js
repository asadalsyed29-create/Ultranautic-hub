/* Nautic Music offline helper: keeps the app on the phone so it opens without internet */
const CACHE = 'nautic-music-v12';
const SCACHE = 'nautic-music-samples-v1'; // recorded instrument samples: kept across app updates
// Cloudflare answers /x/index.html with a redirect to /x/; a saved redirect can't open a page, so keep a plain copy
const clean = r => r && r.redirected ? r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : Promise.resolve(r);
const FILES = ['./', './index.html', './icons/music-192.png', './lame.min.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(u => fetch(new Request(u, { cache: 'reload' })).then(r => { if (!r.ok) throw new Error(u); return clean(r).then(x => c.put(u, x)); })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== SCACHE && k.startsWith('nautic-music-')).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  /* samples never change: the saved copy first, the internet only the first time */
  if (e.request.url.includes('/samples/')) {
    e.respondWith(caches.open(SCACHE).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }))));
    return;
  }
  /* internet first so updates show up, the saved copy when offline */
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const cp = r.clone(); clean(cp).then(x => caches.open(CACHE).then(c => c.put(e.request, x))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')).then(clean)));
});
