// Lets Nautic Online install and open even with a weak connection.
const VERSION = '7.7.60';
const CACHE = 'hub-online-' + VERSION; // not 'funz-online-': the old /Funz-online/ helper deletes those
// Cloudflare answers /x/index.html with a redirect to /x/; a saved redirect can't open a page, so keep a plain copy
const clean = r => r && r.redirected ? r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : Promise.resolve(r);
const FILES = ['./', 'index.html', 'style.css', 'pb.css', 
  'js/icons.js', 'js/device.js', 'js/gl.js', 'js/lib/three.min.js', 'js/lib/three-post.js', 'js/textures.js', 'js/gl3.js', 'js/isles.js', 'js/terrain.js', 'js/worldedits.js', 'js/worlds.js', 'js/lands.js', 'js/structures.js', 'js/caves.js', 'js/buildings.js', 'js/climate.js', 'js/sky.js', 'js/storms.js', 'js/realms.js', 'js/parts.js', 'js/custom.js', 'js/models.js', 'js/font5.js', 'js/ships.js', 'js/station.js', 'js/base-kit.js', 'js/space.js', 'js/flight.js', 'js/fx.js', 'js/sound.js', 'js/chase.js', 'js/games.js', 'js/games2.js', 'js/regions.js', 'js/owner.js', 'js/game.js', 'js/net.js', 'js/modkit.js', 'js/servers.js', 'js/bigmap.js', 'js/updates.js', 'js/talk.js', 'js/lorinix-lines.js', 'js/lorinix-sil.js', 'js/lorinix.js', 'js/lorinix2.js', 'js/cumulus.js', 'js/riebeck-zone.js', 'js/detail-world.js', 'js/detail-props.js', 'js/detail-structs.js', 'js/riebeck.js', 'js/bases.js', 'js/app.js',
  'modmaker/', 'modmaker/index.html', 'modmaker/editor.js', 'modmaker/editor.css', 'modmaker/map.html', 'modmaker/map.js', 'js/nmap.js', 'js/nxmods.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon.png',
  'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'];

self.addEventListener('install', e => {
  // take over right away; the files get saved in the background (waiting for all of them on a weak connection kept an old helper in charge)
  self.skipWaiting();
  caches.open(CACHE).then(c => Promise.allSettled(FILES.map(f => fetch(new Request(f, { cache: 'reload' })).then(r => { if (!r.ok) throw new Error(f); return clean(r).then(x => c.put(f, x)); }))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('hub-online-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Always ask the server for the newest files first (so updates show up right away),
// and fall back to the saved copy when there's no connection.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url), own = url.origin === location.origin;
  if (!own && !url.href.includes('unpkg.com/peerjs')) return;
  if (own && url.pathname.includes('/voice/')) return; // voice clips stream straight from the network (audio needs range requests)
  if (own && url.pathname.endsWith('version.json')) return; // the update check always goes straight to the network
  // opening a page (like the mod editor's map frame): Cloudflare answers x.html with a redirect, and a page can't be opened
  // from a redirect the helper followed itself (the frame showed an error page and the map stayed on "starting"), so let the browser follow it
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(res => { if (res.ok && res.type === 'basic') { const copy = res.clone(); clean(copy).then(x => caches.open(CACHE).then(c => c.put(e.request, x))); } return res; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(clean).then(r => r || Promise.reject(new TypeError('offline')))));
    return;
  }
  const ask = own ? fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(e.request);
  const net = ask.then(res => {
    if (res.ok) { const copy = res.clone(); clean(copy).then(x => caches.open(CACHE).then(c => c.put(e.request, x))); }
    return res;
  });
  const saved = () => caches.match(e.request, { ignoreSearch: true }).then(clean);
  // On a weak connection a request can hang for ever; after 15 s use the saved copy if there is one (the newest one still gets saved when it arrives)
  e.respondWith(new Promise((resolve, reject) => {
    let done = false; const finish = r => { if (!done) { done = true; resolve(r); } };
    const t = setTimeout(() => saved().then(r => { if (r) finish(r); }), 15000);
    net.then(r => { clearTimeout(t); finish(r); }, () => { clearTimeout(t); saved().then(r => { if (r) finish(r); else if (!done) { done = true; reject(new TypeError('offline')); } }); });
  }));
});
