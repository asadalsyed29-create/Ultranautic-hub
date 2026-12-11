// UltraNautic Hub: opens from the saved copy right away (works offline); a new CACHE name downloads the new version in the background
const CACHE = 'ultranautic-hub-v28';
// Cloudflare answers /x/index.html with a redirect to /x/; a saved redirect can't open a page, so keep a plain copy
const clean = r => r && r.redirected ? r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : Promise.resolve(r);
const FILES = ['./', './index.html', './manifest.webmanifest', './icons/hub1-192.png', './icons/hub1-512.png', './icons/hub1-touch.png', './icons/hub1-64.png', './icons/nautic.png', './icons/nauticx.png', './icons/nautic-music.png', './icons/nautic-online.png', './icons/carrier.png', './hub/accounts.js', './hub/social.js', './hub/social.css', './hub/sky.js', './hub/move.js', './hub/boot.js', './icons/v2/hub2-192.png', './icons/v2/hub2-64.png', './icons/v2/hub2-touch.png', './hub/boot/hub.mp4', './hub/boot/studio.mp4', './hub/boot/music.mp4', './hub/boot/nauticx.mp4', './hub/boot/online.mp4', './hub/boot/carrier.mp4', './hub/boot/hub.webm', './hub/boot/studio.webm', './hub/boot/music.webm', './hub/boot/nauticx.webm', './hub/boot/online.webm', './hub/boot/carrier.webm', './icons/v2/hub.jpg', './hub/boot/hub.jpg', './icons/v2/studio.jpg', './hub/boot/studio.jpg', './icons/v2/music.jpg', './hub/boot/music.jpg', './icons/v2/nauticx.jpg', './hub/boot/nauticx.jpg', './icons/v2/online.jpg', './hub/boot/online.jpg', './icons/v2/carrier.jpg', './hub/boot/carrier.jpg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(u => fetch(new Request(u, { cache: 'reload' })).then(r => { if (!r.ok) throw new Error(u); return clean(r).then(x => c.put(u, x)); })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ultranautic-hub-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  const base = new URL('./', self.registration.scope).pathname, p = u.pathname;
  // only the hub's own files; the apps in nautic/, music/, nauticx/, carrier/ and online/ have their own offline helpers
  if (req.method !== 'GET' || u.origin !== location.origin || !p.startsWith(base) || p.startsWith(base + 'nautic/') || p.startsWith(base + 'music/') || p.startsWith(base + 'nauticx/') || p.startsWith(base + 'carrier/') || p.startsWith(base + 'online/') || p.endsWith('/sw.js')) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req.mode === 'navigate' ? './index.html' : req, { ignoreSearch: true });
    if (hit) return clean(hit);
    try { const res = await fetch(req); if (res.ok) clean(res.clone()).then(x => c.put(req, x)); return clean(res); } catch (er) { return (await clean(await c.match('./index.html'))) || Response.error(); }
  }));
});
