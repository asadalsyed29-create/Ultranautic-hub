// Games by players: games made in NauticX that players publish to the hub. A player taps "Publish to the hub" in
// NauticX's My Games, picks an icon, and the game waits for Outernautica's review. Accepted games show on the Home
// screen and in the Games page, and anyone can play them (NauticX opens them with ?game=<id>, play only).
// Kept by the hub's Cloudflare Worker at /api/mods/games/ (worker/worker.js, ModStore). No Firebase.
const HubGames = (() => {
  const $ = id => document.getElementById(id);
  const API = new URL('api/mods/games/', location.href).href;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const account = () => { try { return JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); } catch (e) { return null; } };
  const owner = () => String((account() || {}).name || '').toLowerCase() === 'outernautica';
  const okIcon = s => typeof s === 'string' && /^data:image\/(png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(s);
  async function call(path, body, signed) {
    const h = {};
    if (signed || body) { const u = await HubAccount.user(); if (!u) { HubAccount.needSignIn(); throw new Error('Sign in again first.'); } h.authorization = 'Bearer ' + await u.getIdToken(); }
    if (body) h['content-type'] = 'application/json';
    let r; try { r = await fetch(API + path, { method: body ? 'POST' : 'GET', headers: h, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' }); } catch (e) { throw new Error('No internet. Try again.'); }
    let j = {}; try { j = await r.json(); } catch (e) { }
    if (!r.ok) throw new Error(j.error || 'Something went wrong. Try again.');
    return j;
  }
  let list = null, loading = null;
  function all(fresh) { if (list && !fresh) return Promise.resolve(list); if (!loading) loading = call('').then(j => (list = j.games || [])).finally(() => { loading = null; }); return loading; }

  // NauticX calls these (it runs inside the hub, on the same site)
  async function send(g) { const j = await call('send', g); return j.again ? 'Your newer version replaced the one waiting for review.' : 'Sent! Outernautica will look at it. If it is accepted, everyone can play it in the hub.'; }
  const mine = () => call('mine', null, true).then(j => j.sent || []);
  // the game NauticX should play: a published game, or (for Outernautica) one waiting for review.
  // edit: Outernautica's Open in editor (look-only copy; the server only gives it to Outernautica, and no play is counted)
  async function load(kind, id, edit) {
    if (edit && kind !== 'req') { const j = await call('edit/' + encodeURIComponent(id), null, true); return { name: j.name, data: j.data, by: j.by }; }
    if (kind === 'req') { const j = await call('requests/' + encodeURIComponent(id), null, true); return { name: j.name, data: j.data, by: j.by }; }
    const j = await call('one/' + encodeURIComponent(id)); call('play', { id }).catch(() => { }); return { name: j.name, data: j.data, by: j.by };
  }
  function play(id) { openApp('nauticx/index.html?game=' + encodeURIComponent(id)); }

  const tile = g => `<button class="gmTile" data-play="${esc(g.id)}"><div class="im">${okIcon(g.icon) ? `<img src="${esc(g.icon)}" alt="">` : ''}${Date.now() - g.at < 7 * 86400000 ? '<span>NEW</span>' : ''}</div><b>${esc(g.name)}</b><i>by ${esc(g.by)} · ${plays(g.plays)}</i></button>`;
  const plays = n => (n | 0) >= 1000 ? (Math.round((n | 0) / 100) / 10) + 'k plays' : (n | 0) + ((n | 0) === 1 ? ' play' : ' plays');

  // the Games page: every published game, newest first (and requests for Outernautica)
  async function page() {
    const el = $('p-games'); if (!el) return;
    el.innerHTML = `<div class="hmHead"><h3>Games by players</h3><button class="hmLink" data-go="home">Back</button></div>
      <p class="note" style="margin:0 0 10px">Make a game in NauticX, save it in My Games, then tap Publish to the hub.</p>
      <div class="bar" style="margin:0 0 12px"><button class="pri" data-open="nauticx/index.html?library=1">Make a game in NauticX</button></div>
      <div id="gmReq"></div><div class="gmGrid" id="gmAll"><p class="note">Loading…</p></div>`;
    el.onclick = onClick;
    // Outernautica gets Open in editor under every game
    const cell = g => owner() ? `<div class="gmCell">${tile(g)}<button class="gmEdit" data-edit="${esc(g.id)}">Open in editor</button></div>` : tile(g);
    try { const L = await all(true); $('gmAll').innerHTML = L.length ? L.map(cell).join('') : '<p class="note">No games yet. Be the first to publish one!</p>'; }
    catch (e) { $('gmAll').innerHTML = `<p class="note">${esc(e.message)}</p>`; }
    if (owner()) requests();
  }
  async function requests() {
    let r; try { r = await call('requests', null, true); } catch (e) { $('gmReq').innerHTML = `<p class="note">${esc(e.message)}</p>`; return; }
    const L = r.requests || [];
    $('gmReq').innerHTML = !L.length ? '' : `<div class="hmHead"><h3>Waiting for your review</h3></div>` + L.map(q => `<section class="gmReq">${okIcon(q.icon) ? `<img src="${esc(q.icon)}" alt="">` : '<div></div>'}<div class="t"><b>${esc(q.name)}</b><div>by ${esc(q.by)} · ${q.parts | 0} parts, ${q.bots | 0} bots</div>${q.about ? `<p>${esc(q.about)}</p>` : ''}
      <div class="bar"><button data-test="${esc(q.rid)}">Test</button><button data-editreq="${esc(q.rid)}">Open in editor</button><button class="pri" data-acc="${esc(q.rid)}">Accept</button><button data-dec="${esc(q.rid)}">Decline</button></div></div></section>`).join('');
  }
  async function onClick(e) {
    const t = e.target.closest('[data-play],[data-test],[data-edit],[data-editreq],[data-acc],[data-dec],[data-go],[data-open],[data-del]'); if (!t) return;
    if (t.dataset.play) return play(t.dataset.play);
    if (t.dataset.open) return openApp(t.dataset.open);
    if (t.dataset.go) return goTab(t.dataset.go);
    if (t.dataset.edit) return openApp('nauticx/index.html?game=' + encodeURIComponent(t.dataset.edit) + '&edit=1');
    if (t.dataset.editreq) return openApp('nauticx/index.html?greq=' + encodeURIComponent(t.dataset.editreq) + '&edit=1');
    if (t.dataset.test) return openApp('nauticx/index.html?greq=' + encodeURIComponent(t.dataset.test));
    const rid = t.dataset.acc || t.dataset.dec; if (!rid) return;
    t.disabled = true;
    try { await call(t.dataset.acc ? 'accept' : 'decline', { rid }); } catch (er) { show('Could not do that', er.message); }
    page();
  }
  return { all, send, mine, load, play, page, tile, okIcon, plays, remove: id => call('remove', { id }) };
})();
window.HubGames = HubGames;
