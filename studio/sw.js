// Nautic Studio offline support: the app opens from the saved copy right away (works with no internet or a slow hotspot).
// Each new version has a new CACHE name, so the browser downloads it in the background and the app reloads once it is ready.
const CACHE = 'studio-v12';
// Cloudflare answers /x/index.html with a redirect to /x/; a saved redirect can't open a page, so keep a plain copy
const clean = r => r && r.redirected ? r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : Promise.resolve(r);
const FILES = ['./', './index.html', './icons/nautic10-192.png', './icons/nautic10-512.png', './icons/nautic10-touch.png', './icons/nautic10-64.png', './lib/three.min.js', './lib/nx-cmds.json', '../aero/aero.js', '../aero/aero.css', '../aero/studio.css', '../aero/sky-wide.jpg', '../aero/sky-tall.jpg', '../aero/fonts/selawik-300.woff2', '../aero/fonts/selawik-400.woff2', '../aero/fonts/selawik-600.woff2', '../aero/fonts/selawik-700.woff2'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(u => fetch(new Request(u, { cache: 'reload' })).then(r => { if (!r.ok) throw new Error(u); return clean(r).then(x => c.put(u, x)); })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^studio-v\d+$/.test(k) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (new URL(req.url).pathname.endsWith('/sw.js') || new URL(req.url).pathname.includes('/hub/')) return;
  const nav = req.mode === 'navigate';
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(nav ? './index.html' : req, { ignoreSearch: true });
    if (hit) return clean(hit);
    try { const res = await fetch(req); if (res.ok) clean(res.clone()).then(x => c.put(req, x)); return clean(res); }
    catch (err) { return (await clean((await caches.match(req, { ignoreSearch: true })) || (await caches.match('./index.html')))) || Response.error(); }
  }));
});
