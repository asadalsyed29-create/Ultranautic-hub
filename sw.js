// UltraNautic Hub: opens from the saved copy right away (works offline); a new CACHE name downloads the new version in the background
const CACHE = 'ultranautic-hub-v163';
// Cloudflare answers /x/index.html with a redirect to /x/; a saved redirect can't open a page, so keep a plain copy
const clean = r => r && r.redirected ? r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : Promise.resolve(r);
const FILES = ['./', './index.html', './manifest.webmanifest', './icons/v2/hub2-192.png', './icons/v2/hub2-512.png', './icons/v2/hub2-touch.png', './icons/v2/hub2-64.png', './icons/v2/studio.jpg', './icons/v2/nauticx.jpg', './icons/v2/music.jpg', './icons/v2/online.jpg', './icons/v2/carrier.jpg', './icons/v2/chess.jpg', './icons/v2/garden.jpg', './icons/v2/tracks.jpg', './icons/v2/mimic.jpg', './icons/v2/thrust.jpg', './icons/v2/library.jpg', './icons/v2/ballz.jpg', './icons/v2/translate.jpg', './icons/v2/shape.jpg', './icons/v2/tiles.jpg', './hub/accounts.js', './hub/social.js', './hub/social.css', './hub/sky.js', './hub/move.js', './hub/qr.js', './hub/tools.js', './hub/app.js', './hub/gallery.js', './hub/modreview.js', './hub/badges.js', './hub/namegrant.js', './hub/galaxy.js', './hub/chat.js', './hub/standing.js', './hub/chat.css', './hub/home.js', './hub/home.css', './hub/home2.js', './hub/home2.css', './hub/games.js', './hub/models3d.js', './hub/models.js', './hub/feedback.js', './hub/apps2.js', './hub/apps2.css', './hub/ocean.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(u => fetch(new Request(u, { cache: 'reload' })).then(r => { if (!r.ok) throw new Error(u); return clean(r).then(x => c.put(u, x)); })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ultranautic-hub-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  const base = new URL('./', self.registration.scope).pathname, p = u.pathname;
  // only the hub's own files; the apps in nautic/, music/, nauticx/, carrier/ and online/ have their own offline helpers
  if (req.method !== 'GET' || u.origin !== location.origin || !p.startsWith(base) || p.startsWith(base + '__app/') || p.startsWith(base + 'nautic/') || p.startsWith(base + 'music/') || p.startsWith(base + 'nauticx/') || p.startsWith(base + 'carrier/') || p.startsWith(base + 'chess/') || p.startsWith(base + 'online/') || p.startsWith(base + 'tools/') || p.startsWith(base + 'app/') || p.startsWith(base + 'desktop/') || p.startsWith(base + 'api/') || p.startsWith(base + 'studio/') || p.startsWith(base + 'mimic/') || p.startsWith(base + 'thrust/') || p.startsWith(base + 'library/') || p.startsWith(base + 'ballz/') || p.startsWith(base + 'translate/') || p.startsWith(base + 'shape/') || p.startsWith(base + 'tiles/') || p.endsWith('/sw.js')) return;
  // only the hub page itself opens from the saved hub page; any other page (an app such as studio/) goes to its own files
  if (req.mode === 'navigate' && p !== base && p !== base + 'index.html') return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req.mode === 'navigate' ? './index.html' : req, { ignoreSearch: true });
    if (hit) return clean(hit);
    try { const res = await fetch(req); if (res.ok) clean(res.clone()).then(x => c.put(req, x)); return clean(res); } catch (er) { return (await clean(await c.match('./index.html'))) || Response.error(); }
  }));
});

// phone notifications: a push carries no text, so ask the hub's server what's new (names only, never message text)
self.addEventListener('push', e => e.waitUntil((async () => {
  const scope = self.registration.scope, sub = await self.registration.pushManager.getSubscription();
  let notes = [];
  if (sub) try { const r = await fetch(new URL('api/social/inbox', scope), { method: 'POST', body: JSON.stringify({ ep: sub.endpoint }) }); notes = (await r.json()).notes || []; } catch (er) { }
  const look = { icon: new URL('icons/v2/hub2-192.png', scope).href, badge: new URL('icons/v2/hub2-64.png', scope).href };
  if (!notes.length) return self.registration.showNotification('UltraNautic Hub', Object.assign({ body: 'You have something new.', tag: 'hub', data: { go: 'friends' } }, look));
  for (const n of notes) await self.registration.showNotification('UltraNautic Hub', Object.assign({ body: n.text, tag: n.kind + ':' + n.who, renotify: true, timestamp: n.at, data: { go: n.kind === 'msg' ? 'chat=' + n.who : ['bug', 'idea', 'reply', 'report', 'freport', 'appeal'].includes(n.kind) ? 'feedback' : ['appealdone', 'warned'].includes(n.kind) ? 'apps' : n.kind === 'invite' ? 'join=' + n.who : n.kind === 'online' ? 'u=' + n.who : 'friends', who: n.who } }, look));
})()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const d = e.notification.data || {}, url = new URL('./#' + (d.go || 'friends'), self.registration.scope).href;
  e.waitUntil((async () => {
    const wins = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    const w = wins.find(c => new URL(c.url).pathname === new URL(self.registration.scope).pathname) || wins[0];
    if (w) { await w.focus(); w.postMessage({ hubGo: d.go || 'friends', who: d.who || '' }); return; }
    await clients.openWindow(url);
  })());
});
