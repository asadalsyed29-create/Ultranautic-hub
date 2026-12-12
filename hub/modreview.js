// Mod Gallery (everyone) and Mod requests (Outernautica only).
// A player taps "Send to review" on a mod in NauticX's My Mods; it waits in Mod requests until Outernautica
// accepts it (then it shows in the Mod Gallery) or declines it. Kept by the hub's Cloudflare Worker at /api/mods/.
(() => {
  const $ = id => document.getElementById(id);
  const API = new URL('api/mods/', location.href).href;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  function account() { try { return JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); } catch (e) { return null; } }
  function owner() { const a = account(); return !!a && String(a.name || '').toLowerCase() === 'outernautica'; }
  async function token() {
    const u = await HubAccount.user();
    if (!u) { HubAccount.needSignIn(); throw new Error('Sign in again first.'); }
    return u.getIdToken();
  }
  async function call(path, body, signed) {
    const h = {}; if (signed || body) h.authorization = 'Bearer ' + await token();
    if (body) h['content-type'] = 'application/json';
    let r; try { r = await fetch(API + path, { method: body ? 'POST' : 'GET', headers: h, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' }); }
    catch (e) { throw new Error('No internet. Try again.'); }
    let j = {}; try { j = await r.json(); } catch (e) { }
    if (!r.ok) throw new Error(j.error || 'Something went wrong. Try again.');
    return j;
  }
  const when = t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  const card = (m, extra, buttons) => `<section class="app"><div class="top">${m.thumb ? `<img src="${esc(m.thumb)}" alt="">` : ''}<div><div class="kind">By ${esc(m.by)}</div><h2>${esc(m.name)}</h2></div></div>
    ${m.about ? `<p>${esc(m.about)}</p>` : ''}<p>${m.parts | 0} parts, ${m.bots | 0} bots. ${extra}</p><div class="row">${buttons}</div></section>`;

  function build() {
    if ($('galleryTab')) return;
    const before = $('tabs').querySelector('[data-tab="updates"]');
    const g = document.createElement('button'); g.dataset.tab = 'gallery'; g.id = 'galleryTab'; g.textContent = 'Mod Gallery';
    const q = document.createElement('button'); q.dataset.tab = 'modreq'; q.id = 'modreqTab'; q.textContent = 'Mod requests'; q.style.display = 'none';
    $('tabs').insertBefore(g, before); $('tabs').insertBefore(q, before);
    for (const [id, t] of [['gallery', 'Mods that players made, picked by Outernautica. Add one to My Mods to use it in your Nautic Online servers.'], ['modreq', 'Mods that players sent to review. Accept a mod to put it in the Mod Gallery.']]) {
      const p = document.createElement('div'); p.className = 'page'; p.id = 'p-' + id;
      p.innerHTML = `<p class="note">${t}</p><div class="bar"><button id="${id}Reload">Refresh</button></div><div class="apps" id="${id}List"></div>`;
      $('p-updates').parentNode.insertBefore(p, $('p-updates'));
    }
    $('galleryReload').onclick = showGallery; $('modreqReload').onclick = showRequests;
    g.addEventListener('click', showGallery); q.addEventListener('click', showRequests);
  }
  const say = (el, t) => { el.innerHTML = `<p class="note">${esc(t)}</p>`; };

  // ---------- Mod Gallery ----------
  async function showGallery() {
    const L = $('galleryList'); say(L, 'Loading…');
    let j; try { j = await call('gallery'); } catch (e) { say(L, e.message); return; }
    if (!j.mods.length) { say(L, 'No mods in the gallery yet.'); return; }
    const own = owner();
    L.innerHTML = j.mods.map(m => card(m, 'Added ' + when(m.at) + '.', `<button class="pri" data-g="add" data-id="${esc(m.id)}">Add to My Mods</button><button data-g="look" data-id="${esc(m.id)}">Look at it</button>${own ? `<button data-g="remove" data-id="${esc(m.id)}">Remove</button>` : ''}`)).join('');
    L.querySelectorAll('button[data-g]').forEach(b => b.onclick = async () => {
      const id = b.dataset.id, m = j.mods.find(x => x.id === id);
      if (b.dataset.g === 'remove') { if (!await confirmBox('Take "' + m.name + '" out of the Mod Gallery?')) return; try { await call('remove', { id }); showGallery(); } catch (e) { show('Could not remove it', e.message); } return; }
      b.disabled = true;
      try {
        const full = await call('gallery/' + encodeURIComponent(id));
        if (b.dataset.g === 'look') { look(full.name + ' by ' + full.by, full.data); return; }
        addToMine(full); show('Added to My Mods', '"' + full.name + '" is in My Mods now. Pick it when you make a Nautic Online server.');
      } catch (e) { show('Could not get the mod', e.message); }
      b.disabled = false;
    });
  }
  function addToMine(m) {
    let L = []; try { L = JSON.parse(localStorage.getItem('nauticx-mod-library') || '[]'); } catch (e) { }
    const id = 'gal_' + m.id, d = JSON.parse(m.data); d.S.gameId = id; d.S.gameName = m.name;
    L = L.filter(x => x.id !== id);
    L.unshift({ id, name: m.name, data: JSON.stringify(d), date: Date.now(), parts: m.parts | 0, bots: m.bots | 0, thumb: m.thumb || '', by: m.by });
    try { localStorage.setItem('nauticx-mod-library', JSON.stringify(L)); } catch (e) { throw new Error('Not enough space on this device. Delete an old mod from My Mods first.'); }
  }
  // opens a mod in NauticX to walk around in it; nothing is saved over your own mods
  function look(title, data) {
    try { sessionStorage.setItem('nauticx-review', JSON.stringify({ title, data })); } catch (e) { show('Could not open it', 'This mod is too big to open here.'); return; }
    openApp('nauticx/?app=1&mod=1&review=1');
  }

  // ---------- Mod requests (Outernautica) ----------
  async function showRequests() {
    const L = $('modreqList'); say(L, 'Loading…');
    let j; try { j = await call('requests', null, true); } catch (e) { say(L, e.message); return; }
    if (!j.requests.length) { say(L, 'No mod requests right now.'); return; }
    L.innerHTML = j.requests.map(m => card(m, 'Sent ' + when(m.at) + '.', `<button data-r="look" data-id="${esc(m.rid)}">Try it</button><button class="pri" data-r="accept" data-id="${esc(m.rid)}">Accept</button><button data-r="decline" data-id="${esc(m.rid)}">Decline</button>`)).join('');
    L.querySelectorAll('button[data-r]').forEach(b => b.onclick = async () => {
      const rid = b.dataset.id, m = j.requests.find(x => x.rid === rid), a = b.dataset.r;
      if (a === 'decline' && !await confirmBox('Decline "' + m.name + '" by ' + m.by + '?')) return;
      b.disabled = true;
      try {
        if (a === 'look') { const full = await call('requests/' + encodeURIComponent(rid), null, true); look(full.name + ' by ' + full.by, full.data); }
        else { await call(a, { rid }); show(a === 'accept' ? 'Accepted' : 'Declined', a === 'accept' ? '"' + m.name + '" is in the Mod Gallery now.' : '"' + m.name + '" was declined.'); showRequests(); }
      } catch (e) { show('Something went wrong', e.message); }
      b.disabled = false;
    });
  }

  // ---------- sending (NauticX calls this from My Mods) ----------
  async function send(m) {
    if (!account()) throw new Error('Sign in to the hub first.');
    const j = await call('send', { id: m.id, name: m.name, about: m.about || '', data: m.data, thumb: m.thumb || '', parts: m.parts | 0, bots: m.bots | 0 });
    return j.again ? 'Sent again. The newer version replaces the one waiting for review.' : 'Sent to review. If Outernautica accepts it, it shows in the Mod Gallery.';
  }
  async function mine() {
    if (!account()) return [];
    try { const u = await HubAccount.user(); if (!u) return []; const r = await fetch(API + 'mine', { headers: { authorization: 'Bearer ' + await u.getIdToken() }, cache: 'no-store' }); return r.ok ? (await r.json()).sent : []; } catch (e) { return []; }
  }

  function check() { build(); const s = owner(); $('modreqTab').style.display = s ? '' : 'none'; if (!s && $('p-modreq').classList.contains('on')) $('tabs').querySelector('[data-tab="apps"]').click(); }
  build();
  window.HubModReview = { check, send, mine };
})();
