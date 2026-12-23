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

  const tile = g => `<button class="gmTile" data-game="${esc(g.id)}"><div class="im">${okIcon(g.icon) ? `<img src="${esc(g.icon)}" alt="">` : ''}${Date.now() - g.at < 7 * 86400000 ? '<span>NEW</span>' : ''}</div><b>${esc(g.name)}</b><i>by ${esc(g.by)} · ${plays(g.plays)}${g.likes ? ' · ' + likes(g.likes) : ''}</i></button>`;
  const count = (n, one, many) => ((n | 0) >= 1000 ? (Math.round((n | 0) / 100) / 10) + 'k' : (n | 0)) + ' ' + ((n | 0) === 1 ? one : many);
  const likes = n => count(n, 'like', 'likes');
  const plays = n => (n | 0) >= 1000 ? (Math.round((n | 0) / 100) / 10) + 'k plays' : (n | 0) + ((n | 0) === 1 ? ' play' : ' plays');

  // the Games page: every published game, newest first (and requests for Outernautica)
  async function page() {
    const el = $('p-games'); if (!el) return;
    el.innerHTML = `<div class="hmHead"><h3>Games by players</h3></div>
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
    const t = e.target.closest('[data-game],[data-play],[data-test],[data-edit],[data-editreq],[data-acc],[data-dec],[data-go],[data-open],[data-del]'); if (!t) return;
    if (t.dataset.game) return show(t.dataset.game);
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
  // ---------- a game's own page: Play, Like, and comments ----------
  let cur = null, talk = null;
  const ago = t => { const s = Math.max(0, (Date.now() - t) / 1000); if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago'; const d = Math.floor(s / 86400); return d === 1 ? 'yesterday' : d < 30 ? d + ' days ago' : new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); };
  function ov() {
    let d = $('gmOv'); if (d) return d;
    d = document.createElement('div'); d.id = 'gmOv'; d.className = 'ov';
    d.innerHTML = `<div class="hd"><button data-x="close">Back</button><h3 id="gmOvT"></h3></div><div class="bd" id="gmOvB"></div>`;
    document.body.append(d);
    d.addEventListener('click', onOv);
    addEventListener('popstate', () => { if (history.state && history.state.ov === 'game' || !d.classList.contains('on')) return; d.classList.remove('on'); if ($('p-games') && $('p-games').classList.contains('on')) page(); });
    return d;
  }
  async function show(id) {
    const d = ov(); cur = null; talk = null;
    $('gmOvT').textContent = ''; $('gmOvB').innerHTML = '<p class="note">Loading…</p>';
    if (!d.classList.contains('on')) { d.classList.add('on'); history.pushState({ ov: 'game' }, ''); }
    let L = []; try { L = await all(); } catch (e) { }
    cur = L.find(g => g.id === id);
    if (!cur) { try { L = await all(true); } catch (e) { } cur = L.find(g => g.id === id); }
    if (!cur) { $('gmOvB').innerHTML = '<p class="note">That game is not in the hub any more.</p>'; return; }
    paint();
    try { talk = await call('talk/' + encodeURIComponent(id), null, !!account()); } catch (e) { talk = { likes: cur.likes | 0, liked: false, comments: [], error: e.message }; }
    if (cur && cur.id === id) paint();
  }
  function paint() {
    const g = cur, me = account(), T = talk;
    $('gmOvT').textContent = g.name;
    const n = T ? T.likes : g.likes | 0, C = T ? T.comments : null;
    const canDel = c => me && (c.uid === me.uid || g.uid === me.uid || owner());
    $('gmOvB').innerHTML = `<div class="gmTop">${okIcon(g.icon) ? `<img src="${esc(g.icon)}" alt="">` : '<div></div>'}<div class="t">
        <h2>${esc(g.name)}</h2><button class="gmBy" data-uid="${esc(g.uid)}">by ${esc(g.by)}</button>
        <div class="gmNums">${plays(g.plays)} · <span id="gmLikeN">${likes(n)}</span> · ${count(T ? C.length : g.comments, 'comment', 'comments')}</div>
        <div class="bar"><button class="pri" data-play="${esc(g.id)}">Play</button><button id="gmLike" class="${T && T.liked ? 'on' : ''}" ${T ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"/></svg>${T && T.liked ? 'Liked' : 'Like'}</button></div></div></div>
      ${g.about ? `<p class="gmAbout">${esc(g.about)}</p>` : ''}
      <div class="hmHead"><h3>Comments</h3></div>
      <div class="gmWrite"><textarea id="gmText" placeholder="${me ? 'Write a comment' : 'Sign in to write a comment'}" rows="2"></textarea><button class="pri" id="gmSend">Post</button></div>
      <p class="note" id="gmErr" style="display:none"></p>
      <div id="gmList">${!C ? '<p class="note">Loading comments…</p>' : T.error ? `<p class="note">${esc(T.error)}</p>` : !C.length ? '<p class="note">No comments yet. Be the first!</p>'
        : C.map(c => `<div class="gmCom"><div class="h"><button class="gmBy" data-uid="${esc(c.uid)}">${esc(c.by)}</button><span>${ago(c.at)}</span>${canDel(c) ? `<button class="gmDel" data-del="${esc(c.cid)}">Delete</button>` : ''}</div><p>${esc(c.text)}</p></div>`).join('')}</div>`;
  }
  const err = m => { const e = $('gmErr'); if (e) { e.textContent = m || ''; e.style.display = m ? '' : 'none'; } };
  async function onOv(e) {
    const t = e.target.closest('[data-x],[data-play],[data-uid],[data-del],#gmLike,#gmSend'); if (!t || !cur) { if (t && t.dataset.x) history.back(); return; }
    if (t.dataset.x) return history.back();
    if (t.dataset.play) { const id = t.dataset.play; history.back(); return setTimeout(() => play(id), 60); }
    if (t.dataset.uid) { if (window.HubChat && t.dataset.uid) HubChat.profile(t.dataset.uid); return; }
    const g = cur; err('');
    if (t.id === 'gmLike') {
      if (!talk) return; const on = !talk.liked; t.disabled = true;
      try { const j = await call('like', { id: g.id, on }); talk.liked = j.liked; talk.likes = j.likes; g.likes = j.likes; } catch (er) { err(er.message); }
      return cur === g && paint();
    }
    if (t.id === 'gmSend') {
      const text = $('gmText').value.trim(); if (!text) return;
      t.disabled = true;
      try { const j = await call('comment', { id: g.id, text }); if (talk) talk.comments.unshift(j.comment); g.comments = (g.comments | 0) + 1; if (cur === g) paint(); }
      catch (er) { t.disabled = false; err(er.message); }
      return;
    }
    if (t.dataset.del) {
      // two taps, so a slip of the finger doesn't delete it
      if (!t.classList.contains('sure')) { t.classList.add('sure'); t.textContent = 'Tap again to delete'; return; }
      t.disabled = true;
      try { await call('uncomment', { cid: t.dataset.del }); if (talk) talk.comments = talk.comments.filter(c => c.cid !== t.dataset.del); g.comments = Math.max(0, (g.comments | 0) - 1); } catch (er) { err(er.message); }
      if (cur === g) paint();
    }
  }
  return { all, send, mine, load, play, show, page, tile, okIcon, plays, remove: id => call('remove', { id }) };
})();
window.HubGames = HubGames;
