// The Mods tab: My Mods (mods you made), Mod Gallery (mods Outernautica accepted), Downloaded mods, and Requests (Outernautica only).
// A player taps "Send to review" on one of their mods; it waits in Requests until Outernautica accepts it (then it shows in the
// Mod Gallery) or declines it. Requests and the gallery are kept by the hub's Cloudflare Worker at /api/mods/.
// Mods themselves are made in NauticX's mod maker and saved on the device in 'nauticx-mod-library' (downloads have ids gal_...).
(() => {
  const $ = id => document.getElementById(id);
  const API = new URL('api/mods/', location.href).href, LIB = 'nauticx-mod-library';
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
  const lib = () => { try { return JSON.parse(localStorage.getItem(LIB) || '[]'); } catch (e) { return []; } };
  const libPut = L => { try { localStorage.setItem(LIB, JSON.stringify(L)); return true; } catch (e) { show('Not enough space', 'Delete an old mod first.'); return false; } };
  const when = t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  const card = (m, kind, extra, buttons) => `<section class="app"><div class="top">${m.thumb ? `<img src="${esc(m.thumb)}" alt="">` : ''}<div><div class="kind">${esc(kind)}</div><h2>${esc(m.name)}</h2></div></div>
    ${m.about ? `<p>${esc(m.about)}</p>` : ''}<p>${m.parts | 0} parts, ${m.bots | 0} bots. ${extra}</p><div class="row">${buttons}</div></section>`;

  // a box with a text field, in the hub's own style (no browser pop-ups)
  function ask(title, text, def, okText) {
    return new Promise(res => {
      const d = document.createElement('div'); d.id = 'modAsk';
      d.style.cssText = 'position:fixed;inset:0;background:rgba(2,8,18,.6);display:flex;align-items:flex-end;justify-content:center;z-index:9;padding:12px';
      d.innerHTML = `<div style="background:var(--panel);border:1px solid var(--line);width:min(440px,100%);padding:16px"><h3 style="margin:0 0 6px"></h3><p style="margin:0 0 10px;color:var(--dim)"></p>
        <input style="width:100%;font:15px system-ui,sans-serif;background:#061428;color:var(--tx);border:1px solid var(--line);padding:10px;box-sizing:border-box" maxlength="300">
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button data-x="0">Cancel</button><button class="pri" data-x="1"></button></div></div>`;
      d.querySelector('h3').textContent = title; d.querySelector('p').textContent = text; d.querySelector('.pri').textContent = okText || 'OK';
      const i = d.querySelector('input'); i.value = def || '';
      const end = v => { d.remove(); res(v); };
      d.querySelector('[data-x="0"]').onclick = () => end(null); d.querySelector('[data-x="1"]').onclick = () => end(i.value);
      i.onkeydown = e => { if (e.key === 'Enter') end(i.value); if (e.key === 'Escape') end(null); };
      document.body.appendChild(d); i.focus();
    });
  }

  const VIEWS = [['mine', 'My Mods'], ['gallery', 'Mod Gallery'], ['downloaded', 'Downloaded mods'], ['requests', 'Requests']];
  let view = 'mine';
  function build() {
    if ($('p-mods')) return;
    const p = document.createElement('div'); p.className = 'page'; p.id = 'p-mods';
    p.innerHTML = `<div class="bar"><div class="seg" id="modSeg">${VIEWS.map(([k, t]) => `<button data-v="${k}">${t}</button>`).join('')}</div></div>
      <div class="bar" id="modBar"></div><p class="note" id="modNote"></p><div class="apps" id="modList"></div>`;
    $('p-updates').parentNode.insertBefore(p, $('p-updates'));
    p.querySelectorAll('#modSeg button').forEach(b => b.onclick = () => { view = b.dataset.v; paint(); });
  }
  const say = t => { $('modList').innerHTML = `<p class="note">${esc(t)}</p>`; };
  function paint() {
    if (view === 'requests' && !owner()) view = 'mine';
    document.querySelectorAll('#modSeg button').forEach(b => { b.classList.toggle('on', b.dataset.v === view); if (b.dataset.v === 'requests') b.style.display = owner() ? '' : 'none'; });
    $('modBar').innerHTML = view === 'mine' ? '<button class="pri" id="modNew">New mod</button><button id="modOpen">Open the mod maker</button>' : '<button id="modRefresh">Refresh</button>';
    $('modNote').textContent = { mine: 'Mods you made on this device. Tap Send to review to ask Outernautica to put one in the Mod Gallery.', gallery: 'Mods that players made, picked by Outernautica. Download one to use it in your Nautic Online servers.', downloaded: 'Mods you downloaded from the Mod Gallery. Pick them when you make a Nautic Online server.', requests: 'Mods that players sent to review. Accept a mod to put it in the Mod Gallery.' }[view];
    if ($('modNew')) { $('modNew').onclick = newMod; $('modOpen').onclick = () => openApp('nauticx/?app=1&mod=1'); }
    if ($('modRefresh')) $('modRefresh').onclick = paint;
    ({ mine: showMine, gallery: showGallery, downloaded: showDownloaded, requests: showRequests })[view]();
  }

  // ---------- My Mods ----------
  async function newMod() {
    const n = await ask('New mod', 'Name your mod:', 'My Mod', 'Make it'); if (n == null) return;
    openApp('nauticx/?app=1&mod=1&new=' + encodeURIComponent(n.trim() || 'My Mod'));
  }
  async function showMine() {
    const L = lib().filter(g => !/^gal_/.test(g.id));
    if (!L.length) { say('You haven\'t made any mods yet. Tap New mod to start one.'); return; }
    const box = $('modList');
    box.innerHTML = L.map(g => card(g, 'Made ' + when(g.date || Date.now()), `<span data-st="${esc(g.id)}"></span>`, `<button class="pri" data-m="edit" data-id="${esc(g.id)}">Edit</button><button data-m="send" data-id="${esc(g.id)}">Send to review</button><button data-m="del" data-id="${esc(g.id)}">Delete</button>`)).join('');
    box.querySelectorAll('button[data-m]').forEach(b => b.onclick = async () => {
      const id = b.dataset.id, a = b.dataset.m, L2 = lib(), g = L2.find(x => x.id === id); if (!g) return;
      if (a === 'edit') { openApp('nauticx/?app=1&mod=1&open=' + encodeURIComponent(id)); return; }
      if (a === 'del') { if (await confirmBox('Delete "' + g.name + '" forever?')) { libPut(L2.filter(x => x.id !== id)); showMine(); } return; }
      const about = await ask('Send "' + g.name + '" to review?', 'If Outernautica accepts it, everyone can find it in the Mod Gallery. Say what your mod does (you can leave this empty):', g.about || '', 'Send');
      if (about == null) return;
      g.about = about.trim().slice(0, 300); libPut(L2); b.disabled = true;
      try { show('Sent', await send(g)); } catch (e) { show('Could not send it', e.message); }
      b.disabled = false; showMine();
    });
    const W = { wait: 'Waiting for review.', yes: 'In the Mod Gallery.', no: 'Not accepted.' }, last = {};
    for (const r of await mine()) last[r.mod_id] = r.status;
    box.querySelectorAll('[data-st]').forEach(s => { s.textContent = W[last[s.dataset.st]] || ''; });
  }

  // ---------- Mod Gallery ----------
  async function showGallery() {
    say('Loading…');
    let j; try { j = await call('gallery'); } catch (e) { say(e.message); return; }
    if (view !== 'gallery') return;
    if (!j.mods.length) { say('No mods in the gallery yet.'); return; }
    const own = owner(), have = new Set(lib().map(g => g.id)), box = $('modList');
    box.innerHTML = j.mods.map(m => card(m, 'By ' + m.by, 'Added ' + when(m.at) + '.', `<button class="pri" data-g="add" data-id="${esc(m.id)}"${have.has('gal_' + m.id) ? ' disabled' : ''}>${have.has('gal_' + m.id) ? 'Downloaded' : 'Download'}</button><button data-g="look" data-id="${esc(m.id)}">Look at it</button>${own ? `<button data-g="remove" data-id="${esc(m.id)}">Remove</button>` : ''}`)).join('');
    box.querySelectorAll('button[data-g]').forEach(b => b.onclick = async () => {
      const id = b.dataset.id, m = j.mods.find(x => x.id === id);
      if (b.dataset.g === 'remove') { if (!await confirmBox('Take "' + m.name + '" out of the Mod Gallery?')) return; try { await call('remove', { id }); showGallery(); } catch (e) { show('Could not remove it', e.message); } return; }
      b.disabled = true;
      try {
        const full = await call('gallery/' + encodeURIComponent(id));
        if (b.dataset.g === 'look') { look(full.name + ' by ' + full.by, full.data); b.disabled = false; return; }
        download(full); b.textContent = 'Downloaded'; return;
      } catch (e) { show('Could not get the mod', e.message); }
      b.disabled = false;
    });
  }
  function download(m) {
    const L = lib().filter(x => x.id !== 'gal_' + m.id), id = 'gal_' + m.id, d = JSON.parse(m.data); d.S.gameId = id; d.S.gameName = m.name;
    L.unshift({ id, name: m.name, data: JSON.stringify(d), date: Date.now(), parts: m.parts | 0, bots: m.bots | 0, thumb: m.thumb || '', by: m.by, about: m.about || '' });
    if (!libPut(L)) throw new Error('Not enough space on this device. Delete an old mod first.');
  }
  // opens a mod in NauticX to walk around in it; nothing is saved over your own mods
  function look(title, data) {
    try { sessionStorage.setItem('nauticx-review', JSON.stringify({ title, data })); } catch (e) { show('Could not open it', 'This mod is too big to open here.'); return; }
    openApp('nauticx/?app=1&mod=1&review=1');
  }

  // ---------- Downloaded mods ----------
  function showDownloaded() {
    const L = lib().filter(g => /^gal_/.test(g.id));
    if (!L.length) { say('No downloaded mods yet. Find some in the Mod Gallery.'); return; }
    const box = $('modList');
    box.innerHTML = L.map(g => card(g, g.by ? 'By ' + g.by : 'From the Mod Gallery', 'Downloaded ' + when(g.date || Date.now()) + '.', `<button class="pri" data-d="look" data-id="${esc(g.id)}">Look at it</button><button data-d="del" data-id="${esc(g.id)}">Remove</button>`)).join('');
    box.querySelectorAll('button[data-d]').forEach(b => b.onclick = async () => {
      const L2 = lib(), g = L2.find(x => x.id === b.dataset.id); if (!g) return;
      if (b.dataset.d === 'look') { look(g.name + (g.by ? ' by ' + g.by : ''), g.data); return; }
      if (await confirmBox('Remove "' + g.name + '" from this device?')) { libPut(L2.filter(x => x !== g)); showDownloaded(); }
    });
  }

  // ---------- Requests (Outernautica) ----------
  async function showRequests() {
    say('Loading…');
    let j; try { j = await call('requests', null, true); } catch (e) { say(e.message); return; }
    if (view !== 'requests') return;
    if (!j.requests.length) { say('No mod requests right now.'); return; }
    const box = $('modList');
    box.innerHTML = j.requests.map(m => card(m, 'By ' + m.by, 'Sent ' + when(m.at) + '.', `<button data-r="look" data-id="${esc(m.rid)}">Try it</button><button class="pri" data-r="accept" data-id="${esc(m.rid)}">Accept</button><button data-r="decline" data-id="${esc(m.rid)}">Decline</button>`)).join('');
    box.querySelectorAll('button[data-r]').forEach(b => b.onclick = async () => {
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

  // ---------- sending (also used by NauticX's own My Mods screen) ----------
  async function send(m) {
    if (!account()) throw new Error('Sign in to the hub first.');
    const j = await call('send', { id: m.id, name: m.name, about: m.about || '', data: m.data, thumb: m.thumb || '', parts: m.parts | 0, bots: m.bots | 0 });
    return j.again ? 'Sent again. The newer version replaces the one waiting for review.' : 'Sent to review. If Outernautica accepts it, it shows in the Mod Gallery.';
  }
  async function mine() {
    if (!account()) return [];
    try { const u = await HubAccount.user(); if (!u) return []; const r = await fetch(API + 'mine', { headers: { authorization: 'Bearer ' + await u.getIdToken() }, cache: 'no-store' }); return r.ok ? (await r.json()).sent : []; } catch (e) { return []; }
  }

  function check() { build(); const r = document.querySelector('#modSeg [data-v="requests"]'); if (r) r.style.display = owner() ? '' : 'none'; if (view === 'requests' && !owner()) { view = 'mine'; if ($('p-mods').classList.contains('on')) paint(); } }
  build();
  // from a player's profile: download a gallery mod, or open it to look around
  async function grab(id, kind) {
    const full = await call('gallery/' + encodeURIComponent(id));
    if (kind === 'look') look(full.name + ' by ' + full.by, full.data); else download(full);
  }
  window.HubModReview = { check, send, mine, shown: paint, grab };
})();
