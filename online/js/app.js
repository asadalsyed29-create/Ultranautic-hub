// Horizons 3D: one shared peaceful world. Menus, controls, the game loop,
// the world-keeper rules, items, the ring race, saving, and admin tools.
(() => {
  const $ = id => document.getElementById(id);
  const SEED = 20261115;
  const MAX_PLAYERS = 30, MAX_EDITS = 60000, MAX_WIRES = 4000, REACH = 9, DAY_MS = 14 * 60 * 1000, ITEM_RESPAWN = 4 * 60 * 1000;
  const ADMIN_PUB = { kty: 'EC', crv: 'P-256', x: 'ElMxPCYM-fDGDUiwud0eo8Uojz3sEaSeyzh6w_nW2Rk', y: 'Z0isPmpbPF-0J9BpskcpSe9tvLWSjF1ZCF6VlIWS9yo' };

  const store = {
    get(k, d) { try { const v = localStorage.getItem('funz.' + k); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('funz.' + k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem('funz.' + k); } catch (e) {} },
    json(k, d) { try { const v = JSON.parse(store.get(k, 'null')); return v == null ? d : v; } catch (e) { return d; } },
  };

  // ---------- menu ----------
  document.body.classList.toggle('touch', Device.useTouch);
  $('deviceBadge').innerHTML = icon(Device.type, 16) + ' '; $('deviceBadge').appendChild(document.createTextNode('You are on: ' + Device.short));
  const nameInput = $('nameInput');
  nameInput.value = store.get('name', '');
  // ---------- your look: skin, two colours, hat and trail ----------
  // The crown and the name Outernautica belong only to the owner (unlocked once with a secret link).
  const LOOKALIKE = { 'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'u', 'υ': 'u', 'х': 'x', 'і': 'i', 'ı': 'i', 'т': 't', 'п': 'n', 'н': 'h', 'к': 'k', 'ο': 'o', 'α': 'a', 'ε': 'e', 'τ': 't', 'ν': 'n', 'ρ': 'p', 'ι': 'i', 'κ': 'k', '0': 'o', '1': 'i', '!': 'i', '|': 'l', '3': 'e', '4': 'a', '@': 'a', '7': 't', '5': 's', '$': 's', 'µ': 'u', 'ü': 'u' };
  const reservedName = n => { const s = String(n || '').normalize('NFKD').toLowerCase().replace(/./gu, c => LOOKALIKE[c] || c).replace(/[^a-z]/g, ''); return s.includes('outernautica') || s.includes('outernautic') || s.includes('outrnautica') || s.includes('outernatica'); };
  // only a pass that really signs with the owner key counts (checked once when the game opens)
  let OWNER = false;
  const isOwner = () => OWNER;
  const prog = new Progress(store);
  const pickOne = a => a[Math.floor(Math.random() * a.length)];
  const look = {
    color: store.get('color', pickOne(COLORS.slice(0, 8))), color2: store.get('color2', '#e8eef7'),
    skin: store.get('skin', 'band'), hat: store.get('hat', 'none'), trail: store.get('trail', 'dust'), gadget: store.get('gadget', 'none'),
  };
  const LOOK_KINDS = { skin: SKINS, color: COLORS, color2: COLORS, hat: HATS, trail: TRAILS, gadget: { none: 1, ...GADGETS } };
  const validLook = (k, v) => k === 'color' || k === 'color2' ? COLORS.includes(v) : !!LOOK_KINDS[k][v];
  let ownerGadgets = (() => { const v = store.json('og', []); return Array.isArray(v) ? v.filter(k => OWNER_GADGETS[k]) : []; })();
  function myLook() {
    const o = { og: isOwner() ? [...ownerGadgets] : [] };
    for (const k in look) o[k] = k === 'gadget' ? (look.gadget !== 'none' && GADGETS[look.gadget] && prog.ownsGadget(look.gadget, isOwner()) ? look.gadget : 'none') : validLook(k, look[k]) && prog.owns(k, look[k], isOwner()) ? look[k] : ({ color: COLORS[0], color2: '#e8eef7', skin: 'plain', hat: 'none', trail: 'none' })[k];
    return o;
  }

  // wardrobe: pick what to wear; locked things show their price or the quest that unlocks them
  let wTab = 'skin', thumbs = null;
  const W_TABS = [['skin', 'Skins'], ['color', 'Color'], ['color2', 'Second color'], ['hat', 'Hats'], ['trail', 'Trails']];
  function thumbMaker() {
    if (thumbs !== null) return thumbs;
    try { const c = document.createElement('canvas'); c.width = c.height = 128; thumbs = { c, gfx: new GL(c, true), hats: {}, cache: new Map() }; thumbs.gfx.gl.viewport(0, 0, 128, 128); }
    catch (e) { thumbs = false; }
    return thumbs;
  }
  // a little picture of a ball with a skin and hat
  function thumb(skin, hat, A, B, gadget) {
    const T = thumbMaker(); if (!T) return '';
    if (SKINS[skin] && SKINS[skin].cols) { A = SKINS[skin].cols[0]; B = SKINS[skin].cols[1]; }
    const key = skin + '|' + hat + '|' + A + '|' + B + '|' + (gadget || ''); if (T.cache.has(key)) return T.cache.get(key);
    if (gadget) hat = hat === 'none' ? 'none' : hat;
    const G2 = T.gfx, gl = G2.gl, tall = hat !== 'none' || gadget, eye = gadget === 'balloon' ? [0, 1.4, 3.8] : tall ? [0, 0.75, 2.6] : [0, 0.35, 2.2];
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND);
    const vp = M4.mul(M4.persp(tall ? 0.62 : 0.5, 1, 0.1, 50), M4.lookAt(eye, [0, gadget === 'balloon' ? 0.6 : tall ? 0.18 : 0, 0], [0, 1, 0]));
    G2.begin({ vp, eye, sun: [0.45, 0.75, 0.5], sunC: [0.75, 0.72, 0.64], sky: [0.5, 0.55, 0.68], ground: [0.28, 0.26, 0.3], fog: [0, 0, 0], fogD: 0, time: 1, horizon: [0.6, 0.75, 0.95], lp: new Float32Array(32), lc: new Float32Array(24) });
    const M = M4.model([0, 0, 0], M4.mul3(M4.rotY(0.5), M4.rotX(0.25)), 0.45), sk = (SKINS[skin] || SKINS.plain).n;
    const a = new Float32Array(hex(A).slice(0, 3)), b = new Float32Array(hex(B).slice(0, 3));
    if (CLEAR_SKINS.includes(sk)) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
    G2.ball(M, sk, a, b); G2.ball(M, sk, a, b, 1, 0.045); gl.disable(gl.BLEND);
    if (hat !== 'none') { const h = T.hats[hat] || (T.hats[hat] = hatModel(G2, hat)); G2.mat(1, 0.35, 0.7); const HM = M4.model([0, 0, 0], M4.rotY(-0.9), 1); G2.draw(h, HM); G2.outline(h, HM, 0.016); }
    if (gadget) { const gm = T.hats['g:' + gadget] || (T.hats['g:' + gadget] = gadgetModel(G2, gadget)); G2.mat(1, 0.35, 0.6); const GM = M4.model([0, 0, 0], M4.rotY(-0.9 + (gadget === 'jets' || gadget === 'spring' ? 2.2 : 0)), 1); G2.draw(gm, GM); G2.outline(gm, GM, 0.014); }
    const url = T.c.toDataURL(); T.cache.set(key, url); return url;
  }
  const lockText = (kind, id) => {
    const l = prog.lockOf(kind, id); if (!l) return null;
    if (l.owner) return { t: 'Owner', c: 'c' };
    if (l.quest) { const q = QUESTS.find(q => q.id === l.quest); return { t: 'Quest', c: 'q', q }; }
    return { t: l.coins + ' coins', c: 'c', coins: l.coins };
  };
  const KIND_NAME = { skin: 'Skin', color: 'Color', color2: 'Second color', hat: 'Hat', trail: 'Trail' };
  const nameOf = (kind, id) => kind === 'skin' ? SKINS[id].name : kind === 'hat' ? HATS[id].name : kind === 'trail' ? TRAILS[id].name : kind === 'color2' ? 'Second color' : 'Color';
  function wTile(kind, id, L, owner, tag) {
    const b = document.createElement('button'), owns = prog.owns(kind, id, owner), lk = owns ? null : lockText(kind, id), name = nameOf(kind, id);
    if (L[kind] === id) b.classList.add('on'); if (!owns) b.classList.add('locked');
    if (kind === 'color' || kind === 'color2') { b.classList.add('sw'); b.style.background = 'radial-gradient(circle at 35% 30%,rgba(255,255,255,.55),transparent 45%),' + id; }
    else if (kind === 'trail') {
      const T = TRAIL_FX[id]; b.innerHTML = '<span class="nm"></span><div class="trailDots"></div>'; b.querySelector('.nm').textContent = name;
      const dots = b.querySelector('.trailDots'); (T ? (T.cols || ['#ff5f5f', '#ffd24a', '#7be36b', '#5aa9ff', '#b48cff']) : ['#555']).slice(0, 5).forEach(c => { const i = document.createElement('i'); i.style.background = c; i.style.color = c; dots.appendChild(i); });
    } else { const img = document.createElement('img'); img.alt = ''; img.src = kind === 'skin' ? thumb(id, 'none', L.color, L.color2) : thumb(L.skin, id, L.color, L.color2); b.appendChild(img); }
    b.title = name;
    if (tag || lk) { const t = document.createElement('span'); t.className = 'lk ' + (tag ? 'c' : lk.c); t.textContent = tag || lk.t; b.appendChild(t); }
    b.onclick = () => {
      if (!owns) {
        if (lk.coins) {
          if (prog.coins >= lk.coins) { if (confirm('Buy ' + name + ' for ' + lk.coins + ' coins?')) { prog.buy(kind, id); Sound.play('chest'); wear(kind, id); } }
          else wInfo('You need ' + lk.coins + ' coins for ' + name + '. You have ' + prog.coins + '. Find coins and finish quests to get more!');
        } else if (lk.q) wInfo(name + ' unlocks when you finish the quest "' + lk.q.name + '": ' + lk.q.desc + '.');
        return;
      }
      wear(kind, id);
    };
    return b;
  }
  function renderWardrobe() {
    const owner = isOwner();
    $('coinCount').textContent = owner ? '∞' : prog.coins;
    const tabs = $('wTabs'); tabs.textContent = '';
    const T = [...W_TABS, ['shop', 'Shop']]; if (owner) T.push(['owner', 'Owner']);
    if (!T.some(t => t[0] === wTab)) wTab = 'skin';
    for (const [k, n] of T) { const b = document.createElement('button'); b.textContent = n; if (k === wTab) b.className = 'on'; if (k === 'owner') b.classList.add('own'); b.onclick = () => { wTab = k; renderWardrobe(); }; tabs.appendChild(b); }
    const grid = $('wGrid'); grid.textContent = ''; const L = myLook();
    const idsOf = kind => kind === 'color' || kind === 'color2' ? COLORS : Object.keys(LOOK_KINDS[kind]);
    const head = t => { const h = document.createElement('div'); h.className = 'wSec'; h.textContent = t; grid.appendChild(h); };
    if (wTab === 'shop') {
      // gadgets first: made from coins and things you found, yours forever
      head('Gadgets (use one at a time)');
      const inv = G ? G.inv : store.json('inv', {});
      for (const id of Object.keys(GADGETS)) {
        const Gd = GADGETS[id], owns = prog.ownsGadget(id, owner), b = document.createElement('button'); b.className = 'gad' + (L.gadget === id ? ' on' : '') + (owns ? '' : ' locked');
        const img = document.createElement('img'); img.alt = ''; img.src = thumb(L.skin, 'none', L.color, L.color2, id); b.appendChild(img);
        const t = document.createElement('span'); t.className = 'lk c'; t.textContent = owns ? (L.gadget === id ? 'Using' : 'Yours') : Object.entries(Gd.cost).map(([k, n]) => k === 'coins' ? n + '¢' : n + ' ' + ITEMS[k].name.toLowerCase()).join(' + '); b.appendChild(t);
        b.title = Gd.name + ': ' + Gd.desc;
        b.onclick = () => {
          if (owns) { wear('gadget', L.gadget === id ? 'none' : id); wInfo(L.gadget === id ? Gd.name + ' put away' : 'Using the ' + Gd.name + ': ' + Gd.desc); return; }
          const miss = prog.missing(id, inv);
          if (miss.length) { wInfo(Gd.name + ': ' + Gd.desc + '. You need ' + miss.join(', ') + '.'); return; }
          if (confirm('Make the ' + Gd.name + '? It costs ' + Object.entries(Gd.cost).map(([k, n]) => k === 'coins' ? n + ' coins' : n + ' ' + ITEMS[k].name.toLowerCase() + (n > 1 ? 's' : '')).join(', ') + '.')) { prog.craft(id, inv); store.set('inv', JSON.stringify(inv)); Sound.play('chest'); wear('gadget', id); if (G) renderBag(); }
        };
        grid.appendChild(b);
      }
      let n = 0;
      for (const kind of ['skin', 'hat', 'trail', 'color']) {
        const list = idsOf(kind).filter(id => { const l = prog.lockOf(kind, id); return l && l.coins; }); if (!list.length) continue;
        head(KIND_NAME[kind] + 's');
        for (const id of list) { const owns = prog.owns(kind, id, owner); grid.appendChild(wTile(kind, id, L, owner, owns ? 'Yours' : null)); n++; }
      }
      wInfo(owner ? 'You own everything in the shop already! Tap a gadget to use it.' : 'Gadgets need coins plus things you found. Tap one to see what it does.');
      return;
    }
    if (wTab === 'owner') {
      head('Skins'); for (const id of Object.keys(SKINS).filter(id => ownerOnly('skin', id))) grid.appendChild(wTile('skin', id, L, owner));
      head('Hats'); for (const id of Object.keys(HATS).filter(id => ownerOnly('hat', id))) grid.appendChild(wTile('hat', id, L, owner));
      head('Trails'); for (const id of Object.keys(TRAILS).filter(id => ownerOnly('trail', id))) grid.appendChild(wTile('trail', id, L, owner));
      head('Owner gadget');
      for (const [k, g] of Object.entries(OWNER_GADGETS)) {
        const b = document.createElement('button'), on = ownerGadgets.includes(k); b.className = 'ogad' + (on ? ' on' : ''); b.title = g.name + ': ' + g.desc;
        b.innerHTML = '<span class="em"></span><span class="lk c"></span>'; b.firstChild.innerHTML = icon(k === 'ship' ? 'ship' : 'star', 30); b.lastChild.textContent = g.name;
        b.onclick = () => { ownerGadgets = on ? ownerGadgets.filter(x => x !== k) : [...ownerGadgets, k]; store.set('og', JSON.stringify(ownerGadgets)); wear('og', null); wInfo((on ? 'Put away: ' : 'Using: ') + g.name + '. ' + g.desc); };
        grid.appendChild(b);
      }
      head('Colors'); for (const id of COLORS.filter(id => ownerOnly('color', id))) grid.appendChild(wTile('color', id, L, owner)); for (const id of COLORS.filter(id => ownerOnly('color', id))) grid.appendChild(wTile('color2', id, L, owner, '2nd'));
      wInfo('Special things only the owner can wear.');
      return;
    }
    const sorted = idsOf(wTab).filter(id => !ownerOnly(wTab, id));
    sorted.sort((a, b) => (prog.owns(wTab, b, owner) - prog.owns(wTab, a, owner)));
    for (const id of sorted) grid.appendChild(wTile(wTab, id, L, owner));
    wInfo(null);
  }
  // in the game the wardrobe opens over the world
  function openWardrobe(on) {
    const w = $('wardrobe');
    if (on) { $('hud').appendChild(w); w.classList.remove('hidden'); $('wardClose').classList.remove('hidden'); renderWardrobe(); }
    else if (G) w.classList.add('hidden');
  }
  function wardrobeToMenu() { const w = $('wardrobe'); document.querySelector('.menuWrap').appendChild(w); w.classList.remove('hidden'); $('wardClose').classList.add('hidden'); renderWardrobe(); }
  $('wardClose').onclick = () => openWardrobe(false);
  $('wardBtn').onclick = () => { if ($('wardrobe').classList.contains('hidden') || $('wardrobe').parentElement.id !== 'hud') openWardrobe(true); else openWardrobe(false); };
  function wInfo(t) { const L = myLook(); $('wInfo').textContent = t || ('Wearing: ' + SKINS[L.skin].name + ' skin · ' + HATS[L.hat].name + (L.hat === 'none' ? ' hat' : '') + ' · ' + TRAILS[L.trail].name + (L.trail === 'none' ? ' trail' : ' trail')); }
  function wear(kind, id) {
    if (kind !== 'og') { look[kind] = id; store.set(kind, id); } renderWardrobe(); drawPreview(); if (G) $('shipBtn').classList.toggle('hidden', !window.NAUTIC_GC && !myLook().og.includes('ship'));
    if (G) { const L = myLook(); Object.assign(G.me, L); Object.assign(G.profile, L); if (G.role === 'guest') Net.toKeeper({ t: 'look', ...L }); else renderPeople(); }
  }

  // spinning 3D preview of your ball on the menu
  let preview = null;
  function drawPreview() {
    try {
      if (!preview) { const c = $('avatarPreview'); c.width = 360; c.height = 270; preview = { gfx: new GL(c, true), c, hats: {} }; preview.gfx.gl.viewport(0, 0, 360, 270); }
      if (!preview.loop) { preview.loop = true; requestAnimationFrame(spin); }
    } catch (e) { $('avatarPreview').classList.add('hidden'); }
  }
  function spin(t) {
    if (!preview || $('menu').classList.contains('hidden')) { if (preview) preview.loop = false; return; }
    const G2 = preview.gfx, gl = G2.gl, look = myLook(), eye = [0, 0.55, 2.3];
    const hat = look.hat !== 'none' ? (preview.hats[look.hat] || (preview.hats[look.hat] = hatModel(G2, look.hat))) : null;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const vp = M4.mul(M4.persp(0.55, 4 / 3, 0.1, 50), M4.lookAt(eye, [0, 0.14, 0], [0, 1, 0]));
    G2.begin({ vp, eye, sun: [0.45, 0.75, 0.5], sunC: [0.75, 0.72, 0.64], sky: [0.5, 0.55, 0.68], ground: [0.28, 0.26, 0.3], fog: [0.07, 0.13, 0.22], fogD: 0, time: t / 1000, horizon: [0.6, 0.75, 0.95], lp: new Float32Array(32), lc: new Float32Array(24) });
    const a = t / 1400, bob = Math.abs(Math.sin(t / 380)) * 0.08, hd = 0.6 + Math.sin(t / 2400) * 0.9;
    const M = M4.model([0, bob, 0], M4.mul3(M4.rotY(hd), M4.rotZ(-a)), 0.45);
    const A = new Float32Array(hex(look.color).slice(0, 3)), B = new Float32Array(hex(look.color2).slice(0, 3)), sk = (SKINS[look.skin] || SKINS.plain).n;
    gl.disable(gl.BLEND);
    if (!CLEAR_SKINS.includes(sk)) G2.ball(M, sk, A, B);
    G2.ball(M, sk, A, B, 1, 0.045);
    if (hat) { G2.mat(1, 0.35, 0.7); const HM = M4.model([0, bob, 0], M4.rotY(-hd + Math.PI / 2 - Math.PI / 2), 1); G2.draw(hat, HM); G2.outline(hat, HM, 0.016); }
    if (CLEAR_SKINS.includes(sk)) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); G2.ball(M, sk, A, B); gl.disable(gl.BLEND); }
    requestAnimationFrame(spin);
  }
  drawPreview(); renderWardrobe();
  setTimeout(() => adminSign(store.get('pass', ''), 'owner-' + Math.random()).then(sig => {
    OWNER = !!sig; if (!sig && store.get('pass', '')) store.del('pass');
    if (!OWNER && reservedName(nameInput.value)) nameInput.value = '';
    renderWardrobe(); drawPreview();
  }), 0);

  // secret unlock link: ?unlock=...
  const unlock = new URLSearchParams(location.search).get('unlock');
  if (unlock) {
    history.replaceState(null, '', location.pathname);
    setTimeout(() => adminSign(unlock, 'test').then(ok => {
      if (ok) { store.set('pass', unlock); OWNER = true; renderWardrobe(); drawPreview(); menuMsg('The crown and the name Outernautica are now in your wardrobe forever!'); }
      else menuMsg('That unlock link is not right.');
    }), 0);
  }

  const cleanName = s => (s || '').replace(/[\u0000-\u001f\u007f<>★]/g, '').trim().slice(0, 16);
  const cleanText = s => (typeof s === 'string' ? s : '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 120);
  const menuMsg = t => { $('menuMsg').textContent = t || ''; };
  const myName = () => {
    const n = cleanName(nameInput.value) || 'Explorer' + Math.floor(Math.random() * 900 + 100);
    if (reservedName(n) && !isOwner()) { menuMsg('That name is special and can\'t be used. Pick another one!'); return null; }
    const gr = grants.get(nameKey(n)), owner = gr ? [gr.k, gr.f] : (saved().names || []).find(e => Array.isArray(e) && e[0] === nameKey(n));
    if (owner && idKey && owner[1] !== idKey.fp) { menuMsg('Someone else already took the name "' + n + '". Pick another one!'); return null; }
    nameInput.value = n; store.set('name', n); return n;
  };

  $('chatToggle').innerHTML = icon('chat', 22);
  $('emoteToggle').innerHTML = icon('smile', 22);
  $('peopleToggle').innerHTML = icon('users', 22);
  $('leaveBtn').innerHTML = icon('leave', 15) + ' Leave';
  $('adminBtn').innerHTML = icon('star', 15) + ' Admin';
  $('bagBtn').innerHTML = icon('bag', 22);
  $('wardBtn').innerHTML = icon('shirt', 22);
  $('shipBtn').innerHTML = icon('ship', 24); $('nailBtn').innerHTML = icon('nail', 24);
  $('nailBtn').onclick = () => toggleNail();
  $('wardClose').innerHTML = icon('close', 18); $('bagClose').innerHTML = icon('close', 18);
  $('gateInstall').textContent = 'Open UltraNautic Hub'; document.querySelectorAll('#gateIos .gIc').forEach(e => { e.innerHTML = icon('share', 16); });
  $('shipBtn').onclick = () => { if (window.NAUTIC_GC && !(G && G.ship)) { if (Flight.flying) Flight.getUp(); else if (typeof openHangar === 'function') openHangar(); } else toggleShip(); };

  // ---------- new buttons (only on the beta account for now): map, friends, photo mode, settings ----------
  const Extra = { look: 1, photo: false, closeAll() { ['friendsBox', 'setBox', 'climBox'].forEach(id => { const el = $(id); if (el) el.classList.add('hidden'); }); } };
  try { Extra.look = Math.max(0.4, Math.min(2.2, +localStorage.getItem('funz.look') || 1)); } catch (e) {}
  Extra.setPhoto = on => {
    if (!window.NAUTIC_NEW || Extra.photo === on) return; Extra.photo = on;
    document.body.classList.toggle('photo', on);
    if (on) { BigMap.close(); Extra.closeAll(); const h = $('photoHint'); h.classList.remove('hidden'); clearTimeout(Extra.hintT); Extra.hintT = setTimeout(() => h.classList.add('hidden'), 2200); }
  };
  let spaceTravel = null;
  if (window.NAUTIC_NEW) {
    if (window.NAUTIC_GC) document.body.classList.add('beta');
    const col = document.createElement('div'); col.id = 'sideBtns2';
    col.innerHTML = '<button id="mapBtn" title="Map (G)"></button><button id="friendsBtn" title="Friends"></button><button id="photoBtn" title="Photo mode (P)"></button><button id="setBtn" title="Settings"></button><button id="updBtn" title="Updates"></button>';
    const sb = document.createElement('div'); sb.id = 'shipBtns'; sb.innerHTML = '<button id="unbuckleBtn" class="hidden" title="Get up (U)"></button><button id="decoBtn" class="hidden" title="Decorate"></button><button id="stBtn" class="hidden" title="Build in space"></button><button id="beamBtn" class="hidden" title="Beam down"></button>'; $('hud').appendChild(sb);
    if (Device.useTouch) { $('quick').append(...col.children); } else $('hud').appendChild(col); // on phones they join the round buttons at the top
    $('mapBtn').innerHTML = icon('map', 22); $('friendsBtn').innerHTML = icon('friends', 22); $('photoBtn').innerHTML = icon('camera', 22); $('setBtn').innerHTML = icon('gear', 22); $('updBtn').innerHTML = icon('news', 22); $('unbuckleBtn').innerHTML = icon('seat', 20) + '<span>Get up</span>'; $('decoBtn').innerHTML = icon('sofa', 20) + '<span>Decorate</span>'; $('stBtn').innerHTML = icon('build', 20) + '<span>Build station</span>'; $('beamBtn').innerHTML = icon('down', 20) + '<span>Beam down</span>'; $('beamBtn').onclick = () => Flight.beamDown();
    const hint = document.createElement('div'); hint.id = 'photoHint'; hint.className = 'hidden'; hint.textContent = 'Photo mode: drag to look around, tap to bring the buttons back'; document.body.appendChild(hint);
    const panel = (id, title) => { const b = document.createElement('div'); b.id = id; b.className = 'xPanel hidden'; b.innerHTML = '<div class="aHead"><b>' + title + '</b><button class="iconBtn">' + icon('close', 18) + '</button></div><div class="xBody"></div>'; b.querySelector('.iconBtn').onclick = () => b.classList.add('hidden'); $('hud').appendChild(b); return b; };
    const fBox = panel('friendsBox', 'Friends'), sBox = panel('setBox', 'Settings'), uBox = panel('updBox', 'Updates');
    // travel happens from the big map: leave this world and join the same server in the other region (and go to a waypoint there)
    const travel = (id, wp) => {
      if (!G) return false; if (G.chase || G.mg || G.race) { showToast('You can travel when this game is over', 2000); return false; }
      const r = REGIONS[id]; if (!r || !r.built) return false;
      if (r.pass && !isOwner() && !(window.Lorinix && Lorinix.hasPass())) { showToast('You need a pass to ' + r.planet + '. Tobin the balloon merchant sells them: look for his balloon next to the main plaza.', 4000); return false; } const srv = G.server; leave('Travelling to ' + r.name + '…'); play(srv, id === 'berekor' ? null : id);
      if (wp) { let n = 0; const t = setInterval(() => { n++; if (G && G.game && G.body && ((G.region || 'berekor') === id)) { clearInterval(t); setTimeout(() => { if (!G || !G.game) return; const T = G.game.T; G.body.p = [wp.x, Math.max(T.ground(wp.x, wp.z), SEA) + 2.5, wp.z]; G.body.v = [0, 0, 0]; Sound.play('tp'); }, 1500); } else if (n > 80) clearInterval(t); }, 250); }
      return true;
    };
    spaceTravel = travel;
    Flight.init({ G: () => G, showToast, banner, Sound, prog, coinsX, travel, fx: (k, a) => fx(k, a) });
    BigMap.init({ travel, region: () => (G && G.region) || 'berekor', game: () => G && G.game, me: () => { if (!G || !G.body || !G.game) return null; const f = G.game.forward(); return { x: G.body.p[0], z: G.body.p[2], fx: f[0], fz: f[1] }; }, toast: t => showToast(t, 2500),
      // teleport to a place on the map: an exact spot (p = [x, y, z]) or the ground at x, z
      teleportTo: (x, z, y, name) => { if (!G) return false; if (G.chase || G.mg || G.race) { showToast('You can teleport again when this game is over', 2000); return false; } const T = G.game.T; G.body.p = [x, y !== undefined ? y : Math.max(T.ground(x, z), SEA) + 2.5, z]; G.body.v = [0, 0, 0]; G.body.path = null; G.body.tpCool = 1; G.game.cave = null; G.body.caveLock = null; Sound.play('tp'); showToast('Teleported to ' + (name || 'there'), 1500); return true; },
      teleport: (x, z) => { if (!G) return false; if (G.chase || G.mg || G.race) { showToast('You can teleport again when this game is over', 2000); return false; } const T = G.game.T; G.body.p = [x, Math.max(T.ground(x, z), SEA) + 2.5, z]; G.body.v = [0, 0, 0]; G.game.cave = null; G.body.caveLock = null; G.game.waypoint = null; Sound.play('tp'); showToast('Teleported to your waypoint', 1500); return true; } });
    setTimeout(() => BigMap.preload(), 4000);
    const show = b => { const was = !b.classList.contains('hidden'); Extra.closeAll(); $('bag').classList.add('hidden'); if (!was) b.classList.remove('hidden'); return !was; };
    $('mapBtn').onclick = () => BigMap.open();
    $('photoBtn').onclick = () => Extra.setPhoto(true);
    // friends: everyone in this server, with a button to go to them
    const renderFriends = () => {
      const body = fBox.querySelector('.xBody'); body.textContent = ''; if (!G) return;
      { // invite your hub friends to this server: they get a banner in the hub, or a phone notification
        const r = document.createElement('div'); r.className = 'xSeg';
        const inv = to => { if (parent === window) { showToast('Open Horizons from the hub to invite friends', 2500); return; }
          if (to === 'all' && !(G.invArm > performance.now() - 6000)) { G.invArm = performance.now(); showToast('Tap Invite everyone again to invite every player in the hub', 3000); return; } G.invArm = 0;
          try { parent.postMessage({ t: 'ultranautic', invite: to }, location.origin); } catch (e) {} };
        const b1 = document.createElement('button'); b1.textContent = 'Invite my friends'; b1.onclick = () => inv('friends'); r.appendChild(b1);
        if (G.me.admin) { const b2 = document.createElement('button'); b2.textContent = 'Invite everyone'; b2.onclick = () => inv('all'); r.appendChild(b2); } // owner only
        body.appendChild(r); }
      const list = [...G.players.values()].filter(p => p !== G.me);
      if (!list.length) { const e = document.createElement('p'); e.className = 'aEmpty'; e.textContent = 'Nobody else is in this server right now.'; body.appendChild(e); return; }
      const busy = G.chase || G.mg || G.race;
      for (const p of list) {
        const row = document.createElement('div'); row.className = 'xRow';
        const dot = document.createElement('span'); dot.className = 'dot'; dot.style.background = p.color;
        const nm = document.createElement('span'); nm.className = 'xName'; nm.textContent = p.name;
        const d = p.p ? Math.hypot(p.p[0] - G.body.p[0], p.p[2] - G.body.p[2]) : 0; const far = document.createElement('span'); far.className = 'xDim'; far.textContent = d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km';
        const go = document.createElement('button'); go.className = 'mini'; go.textContent = 'Go to'; go.disabled = !!busy || !p.p;
        go.onclick = () => { if (!G || !p.p) return; const a = Math.random() * 6.283; G.body.p = [p.p[0] + Math.cos(a) * 2.5, p.p[1] + 1.5, p.p[2] + Math.sin(a) * 2.5]; G.body.v = [0, 0, 0]; G.game.cave = null; G.body.caveLock = null; Sound.play('tp'); showToast('Went to ' + p.name, 1200); fBox.classList.add('hidden'); };
        row.append(dot, nm, far, go); body.appendChild(row);
      }
      if (busy) { const e = document.createElement('p'); e.className = 'xDim'; e.textContent = 'You can go to friends again when this game is over.'; body.appendChild(e); }
    };
    $('friendsBtn').onclick = () => { if (show(fBox)) renderFriends(); };
    // settings: graphics, music and sound volume, look speed
    const Gq = () => { try { return localStorage.getItem('funz.gfx') || 'auto'; } catch (e) { return 'auto'; } };
    const renderSet = () => {
      const body = sBox.querySelector('.xBody'); body.textContent = '';
      const t = s => { const e = document.createElement('div'); e.className = 'aTitle'; e.textContent = s; body.appendChild(e); };
      t('Graphics');
      const row = document.createElement('div'); row.className = 'xSeg';
      for (const [v, n] of [['auto', 'Auto'], ['low', 'Low'], ['mid', 'Medium'], ['high', 'High']]) { const b = document.createElement('button'); b.textContent = n; b.classList.toggle('on', Gq() === v); b.onclick = () => { try { v === 'auto' ? localStorage.removeItem('funz.gfx') : localStorage.setItem('funz.gfx', v); } catch (e) {} renderSet(); showToast('Graphics change the next time you join a server', 2200); }; row.appendChild(b); }
      body.appendChild(row);
      // the detailed world round you (js/detail-world.js)
      if (window.Detail) {
        t('World detail'); const dr = document.createElement('div'); dr.className = 'xSeg';
        for (const [v, n] of [[true, 'Detailed'], [false, 'Normal']]) { const b = document.createElement('button'); b.textContent = n; b.classList.toggle('on', Detail.wanted() === v); b.onclick = () => { Detail.setWanted(v); renderSet(); }; dr.appendChild(b); }
        body.appendChild(dr);
        const why = Detail.why(G && G.game && G.game.gfx); if (why) { const n = document.createElement('p'); n.className = 'xDim'; n.textContent = why; body.appendChild(n); }
      }
      t('View distance'); { const vr = document.createElement('div'); vr.className = 'xSeg';
        for (const [v, n] of [['near', 'Near (faster)'], ['far', 'Far']]) { const b = document.createElement('button'); b.textContent = n; b.classList.toggle('on', viewWanted() === v); b.onclick = () => { try { localStorage.setItem('nautic.view', v); } catch (e) {} if (G && G.game) G.game.radius = viewRadius(); renderSet(); }; vr.appendChild(b); }
        body.appendChild(vr); }
      // frames a second and the game's own work per frame, to see what a phone really manages (everyone, on at first)
      {
        t('Frame counter'); const fr = document.createElement('div'); fr.className = 'xSeg'; const on = (() => { try { return localStorage.getItem('nautic.fps') !== '0'; } catch (e) { return true; } })();
        for (const [v, n] of [[false, 'Off'], [true, 'On']]) { const b = document.createElement('button'); b.textContent = n; b.classList.toggle('on', on === v); b.onclick = () => { try { localStorage.setItem('nautic.fps', v ? '1' : '0'); } catch (e) {} fpsBox(); renderSet(); }; fr.appendChild(b); }
        body.appendChild(fr);
      }
      if (window.NAUTIC_BETA) {
        t('Lag test'); const lt = document.createElement('div'); lt.className = 'xSeg'; const lb = document.createElement('button'); lb.textContent = 'Run (25 s, stand still)';
        lb.onclick = () => { sBox.classList.add('hidden'); lagTest(); }; lt.appendChild(lb); body.appendChild(lt);
      }
      const slider = (label, val, min, max, step, fmt, on) => {
        t(label); const r = document.createElement('div'); r.className = 'xSlide';
        const i = document.createElement('input'); i.type = 'range'; i.min = min; i.max = max; i.step = step; i.value = val; const v = document.createElement('span'); v.textContent = fmt(val);
        i.oninput = () => { v.textContent = fmt(+i.value); on(+i.value); }; r.append(i, v); body.appendChild(r);
      };
      const pct = x => Math.round(x * 100) + '%';
      slider('Music volume', Sound.on ? Sound.music : 0, 0, 1, 0.05, pct, x => { Sound.start(); Sound.music = x; try { localStorage.setItem('funz.musicVol', x); } catch (e) {} Sound.setMusic(x > 0); musicIcon(); });
      slider('Sound effects volume', Sound.sfx, 0, 1, 0.05, pct, x => { Sound.start(); Sound.sfx = x; try { localStorage.setItem('funz.sfxVol', x); } catch (e) {} if (Sound.fx) Sound.fx.gain.value = x * 0.5; });
      slider('Look speed', Extra.look, 0.4, 2.2, 0.1, x => x.toFixed(1) + 'x', x => { Extra.look = x; try { localStorage.setItem('funz.look', x); } catch (e) {} });
    };
    try { const mv = localStorage.getItem('funz.musicVol'), sv = localStorage.getItem('funz.sfxVol'); if (mv != null) Sound.music = +mv; if (sv != null) Sound.sfx = +sv; } catch (e) {}
    $('setBtn').onclick = () => { if (show(sBox)) renderSet(); };
    // updates: every update with its name, newest first. A dot on the button until you've seen the newest one
    const seenUpd = () => { try { return localStorage.getItem('nautic.updSeen'); } catch (e) { return null; } };
    const updDot = () => $('updBtn').classList.toggle('dot', seenUpd() !== NAUTIC_UPDATES[0].name);
    const renderUpd = () => {
      const body = uBox.querySelector('.xBody'); body.textContent = '';
      NAUTIC_UPDATES.forEach((u, i) => {
        const card = document.createElement('div'); card.className = 'updCard' + (i === 0 ? ' newest' : '');
        const h = document.createElement('div'); h.className = 'updHead'; const nm = document.createElement('b'); nm.textContent = u.name; const v = document.createElement('span'); v.className = 'xDim'; v.textContent = (u.v ? 'v' + u.v + ' · ' : '') + new Date(u.date + 'T12:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
        h.append(nm, v); card.appendChild(h);
        const ul = document.createElement('ul'); for (const w of u.what) { const li = document.createElement('li'); li.textContent = w; ul.appendChild(li); } card.appendChild(ul);
        body.appendChild(card);
      });
      try { localStorage.setItem('nautic.updSeen', NAUTIC_UPDATES[0].name); } catch (e) {} updDot();
    };
    $('updBtn').onclick = () => { if (show(uBox)) renderUpd(); };
    // ---------- the hangar: every ship drawn in 3D, a big turning preview, its rooms and stats; buy it or call it ----------
    const hBox = panel('hangarBox', 'Hangar'); hBox.classList.add('wide', 'shipMenu');
    let hTier = 0, hSel = null, hYaw = 0.8, hDrag = null, hRaf = 0;
    const ownsShip = id => isOwner() || !!(prog.own.ship || {})[id];
    const snapCache = new Map(); // ship id -> a small picture (drawn once)
    const thumb = (cv, id) => { const c = snapCache.get(id); if (c) { cv.getContext('2d').drawImage(c, 0, 0, cv.width, cv.height); return; }
      setTimeout(() => { if (!G || !G.game) return; const o = document.createElement('canvas'); o.width = 192; o.height = 120; if (G.game.shipSnap(id, o, 0.8, 0.32)) { snapCache.set(id, o); cv.getContext('2d').drawImage(o, 0, 0, cv.width, cv.height); } }, 30 + snapCache.size * 4); };
    const ROOM_NAME = { cabin: 'Cabin', cockpit: 'Cockpit', engine: 'Engine room', lounge: 'Lounge', bunks: 'Bunks', cargo: 'Cargo hold', galley: 'Galley', mess: 'Mess hall', bridge: 'Bridge', reactor: 'Reactor', hangar: 'Hangar deck', garden: 'Garden', observe: 'Observation deck' };
    window.openHangar = () => { if (show(hBox)) { if (!hSel) hSel = (Object.values(SHIPS).find(S => S.tier === hTier && ownsShip(S.id)) || Object.values(SHIPS).find(S => S.tier === hTier)).id; renderHangar(); spinPrev(); } };
    let hSpun = null; // the ship in the big preview keeps its model while it shows; let go of it after
    const spinPrev = () => { cancelAnimationFrame(hRaf); const cv = hBox.querySelector('.hPrev canvas'), gm = G && G.game;
      if (hSpun && gm && (hSpun !== hSel || !cv || hBox.classList.contains('hidden'))) { gm.dropShip(hSpun); hSpun = null; }
      if (!cv || hBox.classList.contains('hidden')) return; if (!hDrag) hYaw += 0.006; if (gm && gm.shipSnap(hSel, cv, hYaw, 0.26, 1, true)) hSpun = hSel; hRaf = requestAnimationFrame(spinPrev); };
    const renderHangar = () => {
      const body = hBox.querySelector('.xBody'); body.textContent = '';
      const tabs = document.createElement('div'); tabs.className = 'xSeg hTabs';
      SHIP_TIERS.forEach((T, i) => { const b = document.createElement('button'); b.textContent = T.name; b.classList.toggle('on', i === hTier); b.onclick = () => { hTier = i; hSel = (Object.values(SHIPS).find(S => S.tier === i && ownsShip(S.id)) || Object.values(SHIPS).find(S => S.tier === i)).id; renderHangar(); spinPrev(); }; tabs.appendChild(b); });
      body.appendChild(tabs);
      const S = SHIPS[hSel], D = shipDesign(hSel), mine = ownsShip(hSel), here = Flight.ship && Flight.ship.id === hSel;
      // the big preview: drag it to turn the ship
      const pv = document.createElement('div'); pv.className = 'hPrev'; const cv = document.createElement('canvas'); cv.width = 640; cv.height = 300; pv.appendChild(cv);
      cv.onpointerdown = e => { hDrag = { x: e.clientX, y: hYaw }; cv.setPointerCapture(e.pointerId); }; cv.onpointermove = e => { if (hDrag) hYaw = hDrag.y - (e.clientX - hDrag.x) * 0.01; }; cv.onpointerup = cv.onpointercancel = () => { hDrag = null; };
      const info = document.createElement('div'); info.className = 'hInfo';
      const h = document.createElement('div'); h.className = 'hName'; const nm = document.createElement('b'); nm.textContent = S.name; const cl = document.createElement('span'); cl.textContent = SHIP_TIERS[S.tier].name.replace(/s$/, ''); h.append(nm, cl);
      const T = SHIP_TIERS[S.tier], bar = (label, v, txt) => { const r = document.createElement('div'); r.className = 'hStat'; r.innerHTML = '<span></span><i><u></u></i><em></em>'; r.children[0].textContent = label; r.querySelector('u').style.width = Math.round(Math.max(0.06, Math.min(1, v)) * 100) + '%'; r.children[2].textContent = txt; return r; };
      const rooms = document.createElement('p'); rooms.className = 'hRooms'; rooms.textContent = D.rooms.map(r => ROOM_NAME[r.type] || r.type).join(' · ');
      info.append(h, bar('Length', S.len / 340, Math.round(S.len) + ' m'), bar('Speed', (S.speed - 60) / 60, Math.round(S.speed) + ' m/s'), bar('Room', D.rooms.length / 6, D.rooms.length + ' rooms'), rooms);
      const act = document.createElement('div'); act.className = 'hAct';
      const coins = document.createElement('b'); coins.className = 'hCoins'; coins.innerHTML = icon('coin', 16) + ' ' + (isOwner() ? '∞' : prog.coins.toLocaleString()); act.appendChild(coins);
      if (here) { const b = document.createElement('button'); b.className = 'mini'; b.textContent = 'Send it away'; b.onclick = () => { if (Flight.sendAway()) { hBox.classList.add('hidden'); } }; act.appendChild(b); }
      else if (mine) { const b = document.createElement('button'); b.className = 'mini go'; b.textContent = S.space ? 'Beam aboard' : 'Call it here'; b.onclick = () => { if (Flight.flying || Flight.inside) { showToast('Get out of your ship first', 1500); return; } hBox.classList.add('hidden'); Flight.call(hSel); }; act.appendChild(b); }
      else { const can = prog.coins >= S.cost, b = document.createElement('button'); b.className = 'mini buy'; b.innerHTML = 'Buy for ' + icon('coin', 14) + ' ' + S.cost.toLocaleString(); b.disabled = !can; if (!can) b.title = 'You need ' + (S.cost - prog.coins).toLocaleString() + ' more coins';
        b.onclick = () => bxConfirm('Buy the ' + S.name + ' for ' + S.cost.toLocaleString() + ' coins?', () => { if (prog.coins < S.cost) return; prog.coins -= S.cost; (prog.own.ship || (prog.own.ship = {}))[S.id] = 1; prog.dirty = true; prog.save(); Sound.play('chest'); showToast('The ' + S.name + ' is yours!', 2000); renderHangar(); spinPrev(); renderBag(); }); act.appendChild(b); }
      if (myLook().og.includes('ship') && !G.ship) { const b = document.createElement('button'); b.className = 'mini'; b.textContent = 'Owner ship'; b.onclick = () => { hBox.classList.add('hidden'); toggleShip('og'); }; act.appendChild(b); }
      info.appendChild(act);
      const top = document.createElement('div'); top.className = 'hMain'; top.append(pv, info); body.appendChild(top);
      const grid = document.createElement('div'); grid.className = 'hGrid'; body.appendChild(grid);
      for (const Q of Object.values(SHIPS)) { if (Q.tier !== hTier) continue;
        const card = document.createElement('button'), own = ownsShip(Q.id); card.className = 'hCard' + (own ? ' own' : '') + (Q.id === hSel ? ' sel' : '');
        const c2 = document.createElement('canvas'); c2.width = 192; c2.height = 120; thumb(c2, Q.id);
        const n2 = document.createElement('b'); n2.textContent = Q.name; const st = document.createElement('span'); st.className = 'xDim'; st.innerHTML = own ? 'Yours' : icon('coin', 12) + ' ' + Q.cost.toLocaleString();
        card.append(c2, n2, st); card.onclick = () => { hSel = Q.id; renderHangar(); spinPrev(); }; grid.appendChild(card); }
    };
    $('unbuckleBtn').onclick = () => { if (Flight.flying) Flight.getUp(); else unbuckle(); };
    // ---------- decorate your ship: pick a thing, see it where it will go, turn it, put it down; pick things back up ----------
    const dBox = panel('decoBox', 'Decorate'); dBox.classList.add('wide', 'shipMenu');
    const dBar = document.createElement('div'); dBar.id = 'placeBar'; dBar.className = 'hidden'; dBar.innerHTML = '<span></span><button class="mini">Turn</button><button class="mini go">Put it here</button><button class="mini">Cancel</button>'; $('hud').appendChild(dBar);
    let placing = null; // { kind: 'deco' | 'st', k, r, was }
    const endPlace = () => { placing = null; Flight.ghost = null; dBar.classList.add('hidden'); };
    const decoMesh = k => G.game.rigFor('decor:' + k, gl => { const m = new MeshBuilder(); m.lowpoly = false; DECOR[k].f(m, h => hex(h)); return m.build(gl); });
    const decoSpot = () => { const S = Flight.ship, D = S.D, q = Flight.toL(G.body.p), f = G.game.forward(), c = Math.cos(S.hd), n = Math.sin(S.hd), lx = f[0] * c + f[1] * n, lz = -f[0] * n + f[1] * c;
      const x = Math.max(D.xa + 0.7, Math.min(D.xb - 0.7, q[0] + lx * 2)), w = D.W(x) - 0.5, z = Math.max(-w, Math.min(w, q[2] + lz * 2)); return [+x.toFixed(2), +z.toFixed(2), +shipFloorAt(D, q[1]).toFixed(2)]; };
    const startPlace = (k, r = 0, was = null) => { placing = { kind: 'deco', k, r, was }; dBar.firstChild.textContent = DECOR[k].name; dBar.classList.remove('hidden'); dBox.classList.add('hidden');
      Flight.ghost = (Gx, S) => { if (!S || !placing || placing.kind !== 'deco') return; const [x, z, fy] = decoSpot(), M = M4.mul(Flight.hook.model(), M4.model([x, fy + 0.01, z], M4.rotY(placing.r)));
        Gx.flat(0); Gx.tex(0); Gx.mat(1, 0.3, 0.3); Gx.blend(true); Gx.depthWrite(false); Gx.draw(decoMesh(placing.k), M, 0.55, [0.7, 1, 0.85], 0.25); Gx.depthWrite(true); Gx.blend(false); }; };
    dBar.children[1].onclick = () => { if (placing) placing.r = (placing.r + Math.PI / 4) % (Math.PI * 2); };
    dBar.children[3].onclick = () => { if (placing && placing.was) { placing.was(); } endPlace(); };
    dBar.children[2].onclick = () => { if (!placing) return; const p = placing;
      if (p.kind === 'deco') { const S = Flight.ship; if (!S || !Flight.inside) { endPlace(); return; } const [x, z, fy] = decoSpot(), l = cabinDecor(S.id); l.push(S.D.decks ? [p.k, x, z, +p.r.toFixed(3), fy] : [p.k, x, z, +p.r.toFixed(3)]); saveCabinDecor(S.id, l); Flight.redo(); Sound.play('pickup'); }
      else p.put(); endPlace(); };
    $('decoBtn').onclick = () => { if (show(dBox)) renderDeco(); };
    const renderDeco = () => {
      const body = dBox.querySelector('.xBody'); body.textContent = ''; const S = Flight.ship; if (!S || !Flight.inside) { dBox.classList.add('hidden'); return; }
      const list = cabinDecor(S.id), tip = document.createElement('p'); tip.className = 'xDim'; tip.textContent = list.length + ' things in your ' + SHIPS[S.id].name + '. Pick one, then walk to where it should go.'; body.appendChild(tip);
      const grid = document.createElement('div'); grid.className = 'hGrid decoGrid'; body.appendChild(grid);
      for (const [k, d] of Object.entries(DECOR)) { const b = document.createElement('button'); b.className = 'hCard decoCard'; b.innerHTML = '<b></b>'; b.firstChild.textContent = d.name; b.onclick = () => startPlace(k); grid.appendChild(b); }
      const rm = document.createElement('button'); rm.className = 'mini'; rm.textContent = 'Pick up the nearest thing'; rm.disabled = !list.length;
      rm.onclick = () => { const q = Flight.toL(G.body.p), l = cabinDecor(S.id); let bi = -1, bd = 4; l.forEach((d, i) => { const dd = Math.hypot(d[1] - q[0], d[2] - q[2]); if (dd < bd) { bd = dd; bi = i; } });
        if (bi < 0) { showToast('Stand next to the thing you want to pick up', 1500); return; } const [it] = l.splice(bi, 1); saveCabinDecor(S.id, l); Flight.redo(); startPlace(it[0], it[3] || 0, () => { const l2 = cabinDecor(S.id); l2.push(it); saveCabinDecor(S.id, l2); Flight.redo(); }); };
      body.appendChild(rm);
    };
    // ---------- building space stations: see the part where it will go, turn it, build it; it lines up with parts nearby ----------
    const stBox = panel('stBox', 'Build in space'); stBox.classList.add('wide', 'shipMenu');
    $('stBtn').onclick = () => { if (show(stBox)) renderSt(); };
    const stMesh = k => G.game.rigFor('stpart:' + k, gl => { const m = new MeshBuilder(); m.lowpoly = false; STATION_PARTS[k].f(m, m, h => hex(h), m); return m.build(gl); });
    const stSpot = () => { const R = G.game.realm, S = Flight.ship, flying = Flight.flying, f = G.game.forward(), cp = G.game.cam.pitch, base = flying ? S.p : G.body.p, d = flying ? S.D.L * 0.5 + 40 : 24;
      let at = [base[0] + f[0] * d * Math.cos(cp * 0.5) - R.o[0], base[1] - (flying ? Math.sin(cp) * d : 2) - R.o[1], base[2] + f[1] * d * Math.cos(cp * 0.5) - R.o[2]];
      // line up with the nearest part (same height, on a 4 m grid from it)
      let near = null, nd = 70; for (const q of stationList()) { const dd = Math.hypot(q[1] - at[0], q[2] - at[1], q[3] - at[2]); if (dd < nd) { nd = dd; near = q; } }
      if (near) at = [near[1] + Math.round((at[0] - near[1]) / 4) * 4, near[2], near[3] + Math.round((at[2] - near[3]) / 4) * 4]; return at.map(v => +v.toFixed(1)); };
    const renderSt = () => {
      const body = stBox.querySelector('.xBody'); body.textContent = ''; const R = G && G.game.realm;
      if (!R || R.kind !== 'orbit') { const p = document.createElement('p'); p.textContent = 'Fly a ship up into space to build stations there.'; body.appendChild(p); return; }
      const list = stationList(), top = document.createElement('div'); top.className = 'hTop'; top.innerHTML = '<span></span><b class="hCoins"></b>'; top.firstChild.textContent = list.length + ' parts built. Pick a part, aim where it goes, then build it. New parts line up with parts nearby.'; top.lastChild.innerHTML = icon('coin', 16) + ' ' + (isOwner() ? '∞' : prog.coins.toLocaleString()); body.appendChild(top);
      const grid = document.createElement('div'); grid.className = 'hGrid'; body.appendChild(grid);
      for (const [k, P] of Object.entries(STATION_PARTS)) {
        const card = document.createElement('button'); card.className = 'hCard'; const nm = document.createElement('b'); nm.textContent = P.name; const st = document.createElement('span'); st.className = 'xDim'; st.innerHTML = icon('coin', 12) + ' ' + P.cost.toLocaleString();
        const can = isOwner() || prog.coins >= P.cost; card.disabled = !can; card.append(nm, st);
        card.onclick = () => { stBox.classList.add('hidden'); placing = { kind: 'st', k, r: 0, put() { if (!isOwner()) { if (prog.coins < P.cost) return; prog.coins -= P.cost; prog.dirty = true; prog.save(); renderBag(); }
            const at = stSpot(), l = stationList(); l.push([k, ...at, +this.r.toFixed(3)]); saveStations(l); buildStations(G.game.realm, G.game.gfx); Sound.play('chest'); showToast(P.name + ' built!', 1200); } };
          dBar.firstChild.textContent = P.name; dBar.classList.remove('hidden');
          Flight.ghost = Gx => { const RR = G.game.realm; if (!placing || placing.kind !== 'st' || !RR || RR.kind !== 'orbit') return; const at = stSpot(); Gx.flat(0); Gx.tex(0); Gx.mat(1, 0.3, 0.3); Gx.blend(true); Gx.depthWrite(false); Gx.draw(stMesh(placing.k), M4.model([RR.o[0] + at[0], RR.o[1] + at[1], RR.o[2] + at[2]], M4.rotY(placing.r)), 0.5, [0.7, 1, 0.85], 0.25); Gx.depthWrite(true); Gx.blend(false); }; };
        grid.appendChild(card);
      }
      const rm = document.createElement('button'); rm.className = 'mini'; rm.textContent = 'Take away the nearest part (half your coins back)'; rm.disabled = !list.length;
      rm.onclick = () => { const p = G.body.p, l = stationList(); let bi = -1, bd = 1e9; l.forEach((q, i) => { const d = Math.hypot(R.o[0] + q[1] - p[0], R.o[1] + q[2] - p[1], R.o[2] + q[3] - p[2]); if (d < bd) { bd = d; bi = i; } }); if (bi < 0) return; const P = STATION_PARTS[l[bi][0]]; l.splice(bi, 1); saveStations(l); if (!isOwner()) { prog.coins += Math.floor(P.cost / 2); prog.dirty = true; prog.save(); renderBag(); } buildStations(R, G.game.gfx); renderSt(); };
      body.appendChild(rm);
    };
    // a small yes/no box (no browser pop-ups)
    const bxConfirm = (q, yes) => { const w = document.createElement('div'); w.className = 'bxAsk'; w.innerHTML = '<div><p></p><span><button class="mini">Cancel</button><button class="mini go">Yes</button></span></div>'; w.querySelector('p').textContent = q; const [no, ok] = w.querySelectorAll('button'); no.onclick = () => w.remove(); ok.onclick = () => { w.remove(); yes(); }; document.body.appendChild(w); };
    // every open menu blurs the game behind it
    if (window.NAUTIC_GC) { const blur = document.createElement('div'); blur.id = 'menuBlur'; blur.className = 'hidden'; $('hud').appendChild(blur);
    blur.onclick = () => { Extra.closeAll(); $('bag').classList.add('hidden'); };
    const MENUS = '#bag:not(.hidden),#adminPanel:not(.hidden),.xPanel:not(.hidden),#hud .wardrobe:not(.hidden)';
    new MutationObserver(() => { const on = !!document.querySelector(MENUS); blur.classList.toggle('hidden', !on); document.body.classList.toggle('menuOpen', on); }).observe($('hud'), { subtree: true, attributes: true, attributeFilter: ['class'] }); }
    updDot();
  }
  const musicIcon = () => { $('musicBtn').innerHTML = icon(Sound.on ? 'music' : 'musicOff', 21); $('musicBtn').classList.toggle('off', !Sound.on); };
  try { Sound.on = localStorage.getItem('funz.music') !== 'off'; } catch (e) {}
  musicIcon();
  $('musicBtn').onclick = () => { Sound.start(); Sound.setMusic(!Sound.on); musicIcon(); showToast(Sound.on ? 'Music on' : 'Music off', 1000); };
  $('jumpBtn').innerHTML = icon('up', 26);
  $('respawnBtn').innerHTML = icon('spawn', 18);

  // ---------- mods (made in the Mod Editor, modmaker/): 3D parts on the map with their own code ----------
  let modSig = '', modTimer = 0;
  // puts the server's mods into the world (needs G)
  function loadMods(server) {
    if (!G || !G.game) return;
    const all = server && Array.isArray(server.mods) ? server.mods : [], mods = all.filter(m => !m.nx), nxMods = all.filter(m => m.nx);
    if (window.NXRun) { NXRun.load(nxMods, G.game, nxApi()); G.nxGrav = null; G.nxQuest = null; G.nxPow = null; G.nxInv = null; G.slots = null; }
    const sig = JSON.stringify(mods.map(m => [m.id, m.edited || 0, (m.items || []).length, (m.code || '').length]));
    if (sig === modSig && G.game.mods) return; modSig = sig;
    G.game.mods = null; G.modPow = {}; G.modMusic = null;
    if (!mods.length) return;
    const merged = { items: [], codes: [] };
    mods.forEach((m, i) => { const pre = 'm' + i + '_'; for (const d of m.items || []) merged.items.push(Object.assign({}, d, { id: pre + d.id, parent: d.parent ? pre + d.parent : null })); merged.codes.push(m.code || ''); });
    try { const W = new ModKit.World(merged, modHost(), { T: G.game.T, live: true }); G.game.mods = W; W.start(); if (W.errors.length && G.test) setTimeout(() => sys('Mod code problem: ' + W.errors[0].owner + ' line ' + W.errors[0].line + ': ' + W.errors[0].msg), 1200); }
    catch (e) { console.error('mods', e); }
  }
  // the server's owner changed its mods in My servers: send them to the world (the keeper checks it really is the owner)
  async function ownerModsCheck() {
    if (!G || !G.server || G.test) return;
    const mine = Servers.get(G.server.id); if (!mine || !mine.modsAt) return;
    const id = await myIdentity().catch(() => null); if (!G || !G.server || !id || id.fp !== G.server.owner) return;
    const sig = l => JSON.stringify((l || []).map(m => [m.id, (m.nx || '').length]));
    if (sig(mine.mods) !== sig(G.server.mods)) Net.toKeeper({ t: 'srvmods', mods: mine.mods || [] });
    Servers.put(Object.assign({}, Servers.get(G.server.id), { modsAt: 0 }));
  }
  function setServerMods(raw, who) {
    if (!G || !G.server) return null;
    const sv = Servers.clean(Object.assign({}, G.server, { mods: Array.isArray(raw) ? raw : [] })); if (!sv) return null;
    G.server = Servers.put(Object.assign({}, G.server, { mods: sv.mods, modsAt: 0 })); modSig = ''; loadMods(G.server);
    sys((who ? who + ' changed the mods. ' : '') + (sv.mods.length ? 'Mods in this server: ' + sv.mods.map(m => m.name).join(', ') + '.' : 'No mods in this server now.'));
    return sv.mods;
  }
  function modsHello() {
    if (!G || !G.server || !G.server.mods.length) return;
    sys('Mods in this server: ' + G.server.mods.map(m => m.name).join(', ') + '.');
  }
  function modItemsTick() {}
  // what the mods' code can do to this player and this screen
  function modHost() {
    const me = () => G.me;
    return {
      myId: () => (G && G.myId) || 'me',
      player: id => { if (!G) return null; const mine = !id || id === 'me' || id === G.myId; const p = mine ? G.me : G.players.get(id); if (!p) return null; return { p: mine ? G.body.p : p.p, v: mine ? G.body.v : [0, 0, 0], name: p.name, coins: mine ? prog.coins : 0 }; },
      isNight: () => !!G && G.dark > 0.45,
      kill: () => { if (!G) return; respawn(); Sound.play('break'); showToast('Knocked out! Back to your spawn point', 1500); },
      respawn: () => respawn(),
      teleport: p => { if (!G) return; G.body.p = [...p]; G.body.v = [0, 0, 0]; G.body.tpCool = 0.5; },
      velocity: (v, how) => { if (!G) return; const b = G.body; if (how === 'up') b.v[1] = clamp(v[1], -80, 80); else if (how) { for (let i = 0; i < 3; i++) b.v[i] += clamp(v[i], -80, 80); } else b.v = v.map(x => clamp(x, -80, 80)); b.grounded = false; b.boostT = 0.8; b.padCool = 0.3; },
      boost: n => { if (!G) return; const b = G.body, hs = Math.hypot(b.v[0], b.v[2]), f = G.game.forward(), d = hs > 0.5 ? [b.v[0] / hs, b.v[2] / hs] : f; b.v[0] = d[0] * clamp(n, 1, 80); b.v[2] = d[1] * clamp(n, 1, 80); b.boostT = 1.2; Sound.play('boost'); },
      power: o => { if (!G) return; if (!o) G.modPow = {}; else Object.assign(G.modPow, o); },
      coins: n => { if (!G || !n) return; n = Math.round(clamp(n, 0, 100)); const left = G.test ? 0 : Math.max(0, 100 - (G.modCoins || 0)); const got = Math.min(n, left); if (got) { G.modCoins = (G.modCoins || 0) + got; prog.give(got); prog.save(); renderBag(); } Sound.play('coin'); showToast('+' + n + ' coins' + (got < n ? (G.test ? ' (not real while testing)' : ' (mods can give up to 100 coins each visit)') : ''), 1600); },
      checkpoint: p => { if (!G) return; G.spawn = [...p]; },
      say: t => showToast(cleanText(t), 2600), banner: t => banner(cleanText(t), '', '', 3600), chat: t => sys(cleanText(t)),
      win: t => { banner('You win!', cleanText(t), '', 5000); Sound.play('quest'); modFx(G.body.p, 'confetti'); },
      sound: n => Sound.play(n), fx: (p, k) => modFx(p, k), shake: k => { if (G) G.game.shake = clamp(k, 0, 3) * 0.5; setTimeout(() => { if (G) G.game.shake = 0; }, 600); },
      blast: (c, r) => { if (!G) return; const b = G.body, d = [b.p[0] - c[0], b.p[1] - c[1], b.p[2] - c[2]], l = Math.hypot(...d); if (l < r) { const k = (1 - l / r) * 22 / (l || 1); b.v = [b.v[0] + d[0] * k, Math.max(b.v[1], 9 + d[1] * k), b.v[2] + d[2] * k]; b.grounded = false; } },
      time: t => { if (!G) return; const ph = { day: 0, sunrise: 0.9, sunset: 0.42, night: 0.55 }[t]; if (ph != null) G.dayStart = performance.now() - DAY_MS * ph; },
      weather: w => setWeather({ clear: 'clear', rain: 'rain', storm: 'storm', cloudy: 'cloudy' }[w] || 'auto'),
      music: m => { if (G) G.modMusic = m || null; },
      share: (ev, id) => { if (!G || !G.myId || G.test) return; const msg = { t: 'modev', ev, i: String(id).slice(0, 40) }; if (G.role === 'keeper') Net.toAll(Object.assign(msg, { p: G.myId })); else if (G.role === 'guest') Net.toKeeper(msg); },
    };
  }
  // what BuildX mods (nautic_* commands) can do to the game
  function nxApi() {
    const H = modHost(), store2 = () => { try { return JSON.parse(localStorage.getItem('nx.save') || '{}'); } catch (e) { return {}; } };
    return {
      weather: w => H.weather(w), time: t => H.time(t), music: m => H.music(m), coins: n => H.coins(n), shake: k => H.shake(k),
      banner: t => banner(cleanText(t), '', '', 3600), chat: t => sys(cleanText(t)),
      gravity: k => { if (G) G.nxGrav = Math.max(0, Math.min(5, +k || 0)); },
      waypoint: (x, z) => { if (G) G.game.waypoint = { x, z }; },
      goTo: name => { if (!G) return; const n = String(name || '').toLowerCase().trim(), b = G.body; const q = G.game.places(b.p[0], b.p[2], 2500).filter(o => String(o.name || '').toLowerCase().includes(n)).sort((a, c) => Math.hypot(a.x - b.p[0], a.z - b.p[2]) - Math.hypot(c.x - b.p[0], c.z - b.p[2]))[0];
        if (!q) { showToast('No place called ' + cleanText(name) + ' nearby', 2000); return; } H.teleport([q.x, Math.max(G.game.T.ground(q.x, q.z), SEA) + 2, q.z]); },
      dialogue: (who, lines, choices, signal) => {
        if (!window.Talk) return; const nm = cleanText(who) || 'Someone';
        const W = { name: nm, title: '', tts: true, draw: (g, S) => { g.fillStyle = '#151515'; g.beginPath(); g.arc(S / 2, S * 0.4, S * 0.18, 0, 7); g.fill(); g.fillRect(S * 0.26, S * 0.62, S * 0.48, S * 0.38); } };
        const ch = (choices || []).slice(0, 4).map(c => ({ t: cleanText(c.t), f: () => { Talk.close(); signal(c.sig); } }));
        Talk.say(W, lines.slice(0, 20).map(l => [null, String(l).slice(0, 300)]), ch.length ? ch : null, null);
      },
      quest: (t, goal) => { if (G) G.nxQuest = cleanText(t) + (goal ? ': ' + cleanText(goal) : ''); },
      questDone: t => { if (!G) return; banner('Quest done', cleanText(t), '', 3600); Sound.play('quest'); G.nxQuest = null; },
      save: (k, v) => { const d = store2(); d[String(k).slice(0, 40)] = typeof v === 'number' || typeof v === 'boolean' ? v : String(v).slice(0, 200); try { localStorage.setItem('nx.save', JSON.stringify(d)); } catch (e) {} },
      load: k => { const v = store2()[String(k).slice(0, 40)]; return v === undefined ? null : v; },
    };
  }
  function modFx(p, k) {
    if (!G) return; const F = G.game.fx, C = { sparkles: ['#fff7c0', '#ffffff', '#ffd23a'], fire: ['#ff7a1a', '#ffd23a', '#ff3a1a'], smoke: ['#8a8f99', '#c3c8d0'], confetti: ['#ffd23a', '#ff5a8a', '#5ff0e0', '#7be36b', '#b07aff'], bubbles: ['#cfeeff', '#ffffff'], stars: ['#fff2a8', '#ffffff'], hearts: ['#ff5a8a', '#ff9ac0'], snow: ['#ffffff', '#e8f4ff'], explode: ['#ffb347', '#ff5a1a', '#cfcfcf', '#ffffff'] };
    const shape = { sparkles: 26, fire: 20, smoke: 0, confetti: 22, bubbles: 5, stars: 26, hearts: 22, snow: 27, explode: 0 }[k] ?? 26;
    F.burst(p, k === 'explode' ? 50 : 26, { cols: C[k] || C.sparkles, shape, size: k === 'explode' ? 0.5 : 0.22, speed: k === 'explode' ? 9 : 4, life: k === 'smoke' ? 2 : 1, up: k === 'fire' || k === 'smoke' || k === 'bubbles' ? 1.6 : 1, drag: 1.5 });
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, +v || 0));
  // every frame: which mod parts my ball touched, then run the mods' code
  function modsFrame(dt) {
    const W = G && G.game.mods; if (!W) return;
    W.touchFrame(W.touchNow || new Set(), G.myId || 'me'); W.touchNow = new Set(); W.update(dt);
  }
  // a click or tap on a mod part
  function modClick(x, y) {
    if (window.NXRun && NXRun.tap(x, y)) return true;
    const W = G && G.game.mods; if (!W) return false;
    const { o, d } = G.game.ray(x, y), hit = W.pick(o, d, 80, it => W.inWorld(it) && !W.hidden(it)); if (!hit) return false;
    W.fire('click', { it: hit.it, player: G.myId || 'me' }); modHost().share('click', hit.it.id); return true;
  }
  // a touch or click from another player
  function modRemote(m, from) {
    const W = G && G.game.mods; if (!W || !['touch', 'untouch', 'click'].includes(m.ev)) return;
    const it = W.items.get(String(m.i)); if (it) W.fire(m.ev, { it, player: from });
  }
  // what the gadget you use does (mod gadgets)
  function gadgetFx(id) { const g = GADGETS[id]; return g && g.fx ? g.fx : null; }
  // a public server's keeper keeps it on the server list
  setInterval(() => { if (G && G.role === 'keeper' && G.server && G.server.vis === 'public') Servers.advertise(G.server, G.players.size); }, 20000);

  // ---------- servers: make one, find public ones, join with a link ----------
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  let srvTab = 'public';
  function openServers(tab) { srvTab = tab || srvTab; $('srvScreen').classList.remove('hidden'); renderServers(); }
  $('serversBtn').onclick = () => openServers();
  $('srvClose').onclick = () => { $('srvScreen').classList.add('hidden'); };
  setTimeout(() => { if (!G) Servers.warm(); }, 1500); // find the server list early so it's ready when Servers opens
  function srvMsg(t) { $('srvMsg').textContent = t || ''; }
  async function joinServer(sv, pw) {
    if (!myName()) { $('srvScreen').classList.add('hidden'); return; }
    let s = Object.assign({}, Servers.get(sv.id) || {}, sv);
    if (pw) s.pwh = await Servers.hash(pw);
    if (s.vis === 'private' && !s.pwh && s.owner !== (await myIdentity()).fp) { srvTab = 'pw'; pwFor = s; renderServers(); return; }
    s = Servers.clean(s) ? Object.assign(Servers.clean(s), { pwh: s.pwh || '' }) : null; if (!s) return;
    Servers.put(s); $('srvScreen').classList.add('hidden'); play(s);
  }
  let pwFor = null, myFp = '';
  // change the mods of a server you made (it already exists): saved here, and sent to the world when you join it
  function editServerMods(sv) {
    const body = $('srvBody'); body.textContent = ''; srvMsg('');
    body.append(el('p', 'srvNote', 'Mods in ' + sv.name + '. They change for everyone the next time you join it.'));
    const lib = Object.values(ModKit.loadAll().mods).filter(m => m.nauticx), list = [...lib], picked = new Set((sv.mods || []).map(m => m.id));
    for (const m of sv.mods || []) if (!list.some(x => x.id === m.id)) list.push(m); // a mod in the server that isn't on this device stays pickable
    list.sort((a, b) => (picked.has(b.id) - picked.has(a.id)) || ((b.edited || 0) - (a.edited || 0)));
    if (!list.length) body.append(el('p', 'srvNote', 'No mods yet. Make some in the Mods tab of UltraNautic Hub.'));
    for (const m of list) { const r = el('label', 'srvMod'), c = el('input'); c.type = 'checkbox'; c.checked = picked.has(m.id); c.onchange = () => c.checked ? picked.add(m.id) : picked.delete(m.id); r.append(c, el('span', '', m.name)); body.append(r); }
    const save = el('button', 'big', 'Save mods'), back = el('button', 'mini ghost', 'Back');
    save.onclick = () => {
      const mods = list.filter(m => picked.has(m.id)).slice(0, 10).map(m => { const fresh = lib.find(x => x.id === m.id); return ModKit.clean(fresh || m); }).filter(Boolean);
      Servers.put(Object.assign({}, Servers.get(sv.id) || sv, { mods, modsAt: Date.now() }));
      showToast('Mods saved. Join the server to use them.', 2200); renderServers();
    };
    back.onclick = () => renderServers();
    body.append(save, back);
  }
  function renderServers() {
    const body = $('srvBody'); body.textContent = ''; srvMsg('');
    document.querySelectorAll('#srvTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === srvTab));
    if (srvTab === 'pw' && pwFor) {
      body.append(el('p', 'srvNote', pwFor.name + ' is private. Type its password to join.'));
      const inp = el('input'); inp.type = 'password'; inp.placeholder = 'Password'; inp.maxLength = 40; body.append(inp);
      const go = el('button', 'big', 'Join'); go.onclick = () => { if (inp.value) joinServer(pwFor, inp.value); }; body.append(go); inp.focus(); return;
    }
    if (srvTab === 'public') {
      body.append(srvRow('Horizons', 'The big open world, everyone can join', [['Join', () => { if (!myName()) return; $('srvScreen').classList.add('hidden'); Servers.lobbyLeave(); play(); }]]));
      const note = el('p', 'srvNote', 'Looking for public servers…'), rows = el('div'); body.append(note, rows);
      // show what we already know straight away, then swap in the fresh list when it comes
      const show = (list, fresh) => {
        rows.textContent = '';
        const known = Object.values(Servers.all()).filter(x => x.vis === 'public' && !list.some(l => l.id === x.id));
        if (fresh && !list.length) rows.append(el('p', 'srvNote', 'No public servers have players right now. Make one, or open one you played before in My servers.'));
        for (const a of list) rows.append(srvRow(a.name, a.n + (a.n === 1 ? ' player' : ' players') + (a.mods.length ? ' · Mods: ' + a.mods.join(', ') : ''), [['Join', () => joinServer({ id: a.id, name: a.name, vis: 'public' })]]));
        for (const k of known) rows.append(srvRow(k.name, 'Nobody in it right now · opens again when you join', [['Join', () => joinServer(k)]]));
      };
      show(Servers.lastList(), false);
      Servers.list().then(list => {
        if (srvTab !== 'public' || !note.isConnected) return; note.remove(); show(list, true);
      }).catch(() => { note.textContent = 'Could not reach the server list right now. Close and open Servers to try again.'; });
      return;
    }
    if (srvTab === 'mine') {
      const code = el('div', 'srvJoinRow'); const ci = el('input'); ci.placeholder = 'Paste a server link'; const cb = el('button', 'mini', 'Join');
      cb.onclick = () => { const sv = parseServer(ci.value.trim()); if (sv) joinServer(sv); else srvMsg('That is not a server link.'); }; code.append(ci, cb); body.append(code);
      const mine = Object.values(Servers.all()).sort((a, b) => (b.seen || b.made || 0) - (a.seen || a.made || 0));
      if (!mine.length) body.append(el('p', 'srvNote', 'Servers you make or join show up here.'));
      for (const m of mine) body.append(srvRow(m.name, { public: 'Public', link: 'Only people with the link', private: 'Private (password)' }[m.vis] + (m.mods && m.mods.length ? ' · Mods: ' + m.mods.map(x => x.name).join(', ') : ''),
        [['Join', () => joinServer(m)], ...(myFp && m.owner === myFp ? [['Mods', () => editServerMods(m)]] : []), ['Copy link', () => copyLink(m)], ['Remove', () => { Servers.remove(m.id); renderServers(); }]]));
      if (!myFp) myIdentity().then(i => { if (i && i.fp && !myFp) { myFp = i.fp; if (srvTab === 'mine') renderServers(); } }).catch(() => {});
      return;
    }
    // make a server
    const ni = el('input'); ni.placeholder = 'Server name'; ni.maxLength = 30; ni.value = (myName() || 'My') + "'s server";
    body.append(el('label', 'srvLbl', 'Name'), ni, el('label', 'srvLbl', 'Who can join'));
    let vis = 'public'; const seg = el('div', 'srvSeg'), pwi = el('input'); pwi.type = 'password'; pwi.placeholder = 'Password'; pwi.maxLength = 40; pwi.classList.add('hidden');
    for (const [v, t] of [['public', 'Public'], ['link', 'Link only'], ['private', 'Private']]) { const b = el('button', v === vis ? 'on' : '', t); b.onclick = () => { vis = v; seg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); pwi.classList.toggle('hidden', v !== 'private'); visNote.textContent = VN[v]; }; seg.append(b); }
    const VN = { public: 'Shows in the server list for everyone.', link: 'Not in the list. Anyone with the link can join.', private: 'Not in the list. People need the link and the password.' };
    const visNote = el('p', 'srvNote', VN[vis]); body.append(seg, visNote, pwi);
    body.append(el('label', 'srvLbl', 'Mods'));
    const myMods = Object.values(ModKit.loadAll().mods).filter(m => m.nauticx).sort((a, b) => (b.edited || 0) - (a.edited || 0)), picked = new Set();
    if (!myMods.length) body.append(el('p', 'srvNote', 'No mods yet. Make some in the Mods tab of UltraNautic Hub.'));
    for (const m of myMods) { const r = el('label', 'srvMod'); const c = el('input'); c.type = 'checkbox'; c.onchange = () => c.checked ? picked.add(m.id) : picked.delete(m.id); r.append(c, el('span', '', m.name)); body.append(r); }
    const make = el('button', 'big', 'Make server');
    make.onclick = async () => {
      const name = ni.value.trim().replace(/[<>]/g, '') || 'My server'; if (vis === 'private' && pwi.value.length < 3) { srvMsg('Pick a password with at least 3 letters.'); return; }
      const id = Servers.newId(), pw = vis === 'private' ? await Servers.hash(pwi.value) : '';
      const sv = Servers.clean({ id, name, vis, pw, made: Date.now(), owner: (await myIdentity()).fp, mods: myMods.filter(m => picked.has(m.id)).slice(0, 10).map(ModKit.clean) });
      sv.pwh = pw; Servers.put(sv); copyLink(sv, true); $('srvScreen').classList.add('hidden'); play(sv);
    };
    body.append(make);
  }
  function srvRow(name, sub, btns) {
    const r = el('div', 'srvRow'), t = el('div', 'srvT'); t.append(el('b', '', name), el('span', '', sub)); r.append(t);
    for (const [label, fn] of btns) { const b = el('button', 'mini' + (label === 'Join' ? '' : ' ghost'), label); b.onclick = fn; r.append(b); }
    return r;
  }
  // the link carries the server's settings, so it works even when nobody is in it
  function serverLink(s) { const meta = { n: s.name, v: s.vis, p: s.pw || '', m: s.mods || [], o: s.owner || '' }; return Servers.link(s.id) + '.' + btoa(unescape(encodeURIComponent(JSON.stringify(meta)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function parseServer(t) {
    const m = String(t || '').match(/(?:online=|server=)?([a-z0-9]{6,16})(?:\.([A-Za-z0-9_-]+))?$/); if (!m) return null;
    let meta = {}; if (m[2]) try { meta = JSON.parse(decodeURIComponent(escape(atob(m[2].replace(/-/g, '+').replace(/_/g, '/'))))); } catch (e) {}
    return Servers.clean({ id: m[1], name: meta.n, vis: meta.v, pw: meta.p, owner: meta.o, mods: meta.m || [] }) || null;
  }
  function copyLink(s, made) {
    const l = serverLink(s);
    const done = () => showToast(made ? 'Server made! Its link is copied, send it to friends.' : 'Link copied', 2600);
    try { navigator.clipboard.writeText(l).then(done, () => showToast(l, 6000)); } catch (e) { showToast(l, 6000); }
  }
  document.querySelectorAll('#srvTabs button').forEach(b => b.onclick = () => { srvTab = b.dataset.t; renderServers(); });
  // the warning everyone sees when Horizons opens
  { const w = document.createElement('div'); w.className = 'bxAsk awayWarn';
    w.innerHTML = '<div><b>⚠ Warning</b><p>If your phone goes to sleep or you switch to another app, your character leaves the world after 15 seconds. When you come back, you join again by yourself.</p><span><button class="mini go">OK</button></span></div>';
    w.querySelector('button').onclick = () => w.remove(); document.body.appendChild(w); }
  // opened from a server link (the hub passes it along)
  { const q = new URLSearchParams(location.search).get('server'); if (q === 'main') setTimeout(() => { if (myName()) { Servers.lobbyLeave(); play(); } }, 600); else if (q) { const sv = parseServer(q); if (sv) setTimeout(() => { if (myName()) joinServer(sv); else { srvTab = 'mine'; openServers(); } }, 600); } }
  nameInput.addEventListener('keydown', e => { if (e.key === 'Enter') openServers(); });

  // Horizons is played inside UltraNautic Hub (the hub opens it with ?app=1); a plain browser tab sends you to the hub
  const HUB = new URL('../', location.href).href, P0 = new URLSearchParams(location.search);
  const gate = !Device.standalone && location.protocol === 'https:' && !P0.has('debug') && !P0.has('browser');
  if (gate) $('gate').classList.remove('hidden');
  $('gateInstall').onclick = () => { location.href = HUB; };
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});

  // ---------- updates: always get the newest version ----------
  const VERSION = window.FUNZ_VERSION || '';
  if ($('verLabel') && VERSION) $('verLabel').textContent = 'Version ' + VERSION;
  if (new URLSearchParams(location.search).has('u')) history.replaceState(null, '', location.pathname);
  let updateWaiting = null;
  async function applyUpdate(v) {
    try { sessionStorage.setItem('funz.updated', v); } catch (e) {}
    menuMsg('Getting the newest version…');
    try { if (window.caches) for (const k of await caches.keys()) if (k.startsWith('hub-online-')) await caches.delete(k); } catch (e) {}
    try { const reg = await navigator.serviceWorker.getRegistration(); if (reg) await reg.update(); } catch (e) {}
    const q = new URLSearchParams(location.search); q.set('u', v); location.replace(location.pathname + '?' + q.toString() + location.hash); // keep ?app, ?modtest and the rest
  }
  async function checkUpdate() {
    if (!VERSION || !location.protocol.startsWith('http')) return;
    try {
      const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return;
      const v = (await r.json()).v; if (typeof v !== 'string' || !v || v === VERSION) return;
      let tried = null; try { tried = sessionStorage.getItem('funz.updated'); } catch (e) {}
      if (tried === v) return; // already tried this one, don't loop
      if (G) { if (!updateWaiting) sys('A new update is ready! You get it the next time you open the game.'); updateWaiting = v; return; }
      applyUpdate(v);
    } catch (e) {}
  }
  checkUpdate(); setInterval(checkUpdate, 4 * 60 * 1000);

  // building is switched off: the world is for exploring (the code stays for the owner base later)
  const BUILDING = false;
  if (!BUILDING) document.body.classList.add('noBuild');

  // ---------- owner signature ----------
  const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  async function adminSign(key, nonce) {
    try {
      if (!key || !key.startsWith('funz-admin-') || !crypto.subtle) return null;
      const jwk = JSON.parse(new TextDecoder().decode(unb64u(key.slice(11))));
      const k = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', ...jwk }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
      const sig = b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, new TextEncoder().encode(nonce)));
      return (await adminVerify(nonce, sig)) ? sig : null;
    } catch (e) { return null; }
  }
  async function adminVerify(nonce, sig) {
    try {
      const k = await crypto.subtle.importKey('jwk', ADMIN_PUB, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
      return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, unb64u(sig), new TextEncoder().encode(nonce));
    } catch (e) { return false; }
  }

  // ---------- names: once someone takes a name, nobody else can use it ----------
  // Every device makes its own secret key. A name belongs to the key that used it first.
  const nameKey = n => (n || '').toLowerCase().replace(/\s+/g, '');
  const randomName = () => 'Explorer' + Math.floor(Math.random() * 9000 + 1000);
  const isRandomName = n => /^explorer\d+$/i.test(n || '');
  let idKey = null;
  async function fingerprint(pub) { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pub.x + '.' + pub.y))); return [...h.slice(0, 8)].map(b => b.toString(16).padStart(2, '0')).join(''); }
  async function myIdentity() {
    if (idKey) return idKey;
    try {
      let j = store.json('idkey', null);
      if (!j || !j.d) { const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']); const e = await crypto.subtle.exportKey('jwk', kp.privateKey); j = { d: e.d, x: e.x, y: e.y }; store.set('idkey', JSON.stringify(j)); }
      const priv = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', d: j.d, x: j.x, y: j.y }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
      idKey = { priv, pub: { x: j.x, y: j.y }, fp: await fingerprint(j) };
    } catch (e) { idKey = { priv: null, pub: null, fp: '' }; }
    return idKey;
  }
  myIdentity();
  async function idSign(nonce) { try { const k = await myIdentity(); if (!k.priv) return null; return b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k.priv, new TextEncoder().encode(nonce))); } catch (e) { return null; } }
  async function idVerify(pub, nonce, sig) { try { const k = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: pub.x, y: pub.y }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, unb64u(sig), new TextEncoder().encode(nonce)); } catch (e) { return false; } }
  // ---------- names the owner gives back ----------
  // A player who loses their phone's save also loses the key that owns their name. The owner can sign
  // "this name now belongs to this phone"; the signed note goes with players into every world.
  const grantMsg = g => 'name:' + g.k + ':' + g.f + ':' + g.t;
  const okGrant = g => !!g && typeof g.k === 'string' && g.k.length > 0 && g.k.length <= 20 && typeof g.f === 'string' && g.f.length > 0 && g.f.length <= 20 && Number.isFinite(+g.t) && typeof g.s === 'string' && g.s.length < 200;
  const grants = new Map(), grantChecked = new Map();
  // notes signed by the hub (your hub username = your name) are checked with the hub's own key, from /api/social/namekey
  let hubNameKey = store.json('hubnamekey', null);
  const hubKeyReady = fetch('/api/social/namekey', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => { if (j && typeof j.x === 'string' && typeof j.y === 'string' && j.x.length < 60 && j.y.length < 60) { hubNameKey = { x: j.x, y: j.y }; store.set('hubnamekey', JSON.stringify(hubNameKey)); } }).catch(() => {});
  async function hubVerify(msg, sig) {
    if (!hubNameKey) await hubKeyReady; if (!hubNameKey) return false;
    try { const k = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: hubNameKey.x, y: hubNameKey.y }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, unb64u(sig), new TextEncoder().encode(msg)); } catch (e) { return false; }
  }
  function checkGrant(g) { if (reservedName(g.k) || isRandomName(g.k)) return Promise.resolve(false); let v = grantChecked.get(g.s); if (!v) { v = g.h ? hubVerify(grantMsg(g), g.s) : adminVerify(grantMsg(g), g.s); grantChecked.set(g.s, v); if (g.h) v.then(ok => { if (!ok) grantChecked.delete(g.s); }); } return v; }
  async function takeGrants(list) {
    const fresh = [];
    for (const g0 of (Array.isArray(list) ? list : []).slice(0, 300)) {
      if (!okGrant(g0)) continue;
      const n = cleanName(g0.n), g = { k: g0.k, f: g0.f, t: +g0.t, s: g0.s, n: nameKey(n) === g0.k ? n : '' }; if (g0.h) g.h = 1;
      const have = grants.get(g.k); if (have && have.t >= g.t) continue;
      if (!(await checkGrant(g))) continue;
      const now = grants.get(g.k); if (now && now.t >= g.t) continue;
      grants.set(g.k, g); fresh.push(g);
    }
    if (fresh.length) { store.set('namegrants', JSON.stringify([...grants.values()].slice(-300))); if (G) { for (const g of fresh) G.names.set(g.k, g.f); G.dirty = true; } }
    return fresh;
  }
  const grantList = () => [...grants.values()].slice(-100);
  // the world's phone: hand the name to whoever now owns it, and move anyone else off it
  function giveNameNow(g) {
    for (const q of [...G.players.values()]) {
      const fp = q === G.me ? (idKey && idKey.fp) : q.fp;
      if (nameKey(q.name) === g.k && fp !== g.f && !q.admin) { if (q === G.me) { const was = q.name; q.name = G.profile.name = randomName(); sys('The name "' + was + '" belongs to another player, so you are ' + q.name + ' for now. Pick a new name in the menu!'); } else renamePlayer(q); }
    }
    for (const q of [...G.players.values()]) {
      const fp = q === G.me ? (idKey && idKey.fp) : q.fp;
      if (fp !== g.f || nameKey(q.name) === g.k) continue;
      if (g.h && !isRandomName(q.name) && nameKey(q.wantName || (q === G.me ? store.get('name', '') : '')) !== g.k) continue; // a hub note doesn't change a name the player picked
      const name = g.n || (nameKey(q.wantName) === g.k ? cleanName(q.wantName) : '') || g.k;
      if (q === G.me) gotName(name); else { q.name = name; Net.toOne(q.id, { t: 'gotname', name }); }
    }
    renderPeople(); Net.toAll({ t: 'roster', roster: roster() });
  }
  function gotName(name) { name = cleanName(name); if (!name) return; G.me.name = G.profile.name = name; nameInput.value = name; store.set('name', name); sys('The owner gave you your name back: you are ' + name + ' again!'); showToast('Your name ' + name + ' is yours again!', 3000); renderPeople(); }
  // the owner's phone signs the note
  async function signName(name, fp) {
    name = cleanName(name); const k = nameKey(name), t = Date.now();
    if (!k || !fp) return;
    const s = await adminSign(store.get('pass', ''), grantMsg({ k, f: fp, t }));
    if (!s || !G) { sys('Only the owner can give names back.'); return; }
    const g = { k, f: fp, t, s, n: name };
    if (G.role === 'guest') Net.toKeeper({ t: 'ngrant', list: [g] });
    else { const fresh = await takeGrants([g]); if (fresh.length && G) { Net.toAll({ t: 'ngrant', list: fresh }); fresh.forEach(giveNameNow); } }
    sys('Gave the name "' + name + '" back. It belongs to their phone now, in every world.');
  }
  function addNames(list) { let n = 0; for (const e of list || []) if (Array.isArray(e) && typeof e[0] === 'string' && typeof e[1] === 'string' && e[0].length <= 20 && e[1].length <= 20 && !G.names.has(e[0]) && G.names.size < 6000) { G.names.set(e[0], e[1]); n++; } if (n) G.dirty = true; }

  // ---------- game state ----------
  let G = null;
  const grantsReady = takeGrants(store.json('namegrants', [])); // names the owner gave back, kept on this phone
  // your hub username always belongs to you in Horizons: the hub signs it for this phone
  async function hubNameGrant() {
    try {
      const A = window.parent !== window && window.parent.HubAccount; if (!A) return;
      const acct = JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); if (!acct || !acct.name) return;
      const k = await myIdentity(); if (!k.fp) return; await grantsReady;
      const have = grants.get(nameKey(acct.name)), switched = store.get('hubnameset', '') === nameKey(acct.name);
      if (have && have.f === k.fp && switched) return;
      const u = await A.user(); if (!u) return;
      const r = await fetch('/api/social/namegrant', { method: 'POST', headers: { authorization: 'Bearer ' + await u.getIdToken(), 'content-type': 'application/json' }, body: JSON.stringify({ fp: k.fp }) });
      if (!r.ok) return; const j = await r.json();
      const fresh = await takeGrants([j]), g = grants.get(j.k);
      if (j.use && !switched && g && g.f === k.fp) { // the owner asked for this player to get their hub username back
        store.set('hubnameset', j.k); store.set('name', g.n || j.k); nameInput.value = g.n || j.k;
        if (G) { if (G.role === 'guest') Net.toKeeper({ t: 'ngrant', list: [g], want: 1 }); else { G.me.name = G.profile.name = g.n || j.k; renderPeople(); Net.toAll({ t: 'roster', roster: roster() }); } sys('Your name ' + (g.n || j.k) + ' is yours again!'); }
        return;
      }
      if (fresh.length && G) { if (G.role === 'guest') Net.toKeeper({ t: 'ngrant', list: fresh }); else { Net.toAll({ t: 'ngrant', list: fresh }); fresh.forEach(giveNameNow); } }
    } catch (e) {}
  }
  const hubGrantReady = hubNameGrant();
  const hubGrantWait = () => Promise.race([hubGrantReady, new Promise(r => setTimeout(r, 4000))]);
  let saveKey = 'world5'; // the main world; each server has its own saved copy ('srvworld.<id>')
  function saved() { return store.json(saveKey, {}); }
  function saveWorld() { if (G && G.server && G.role === 'guest') G.dirty = true; // guests keep a copy too, so the server lives on
    if (!G || !G.dirty) return; G.dirty = false; store.set(saveKey, JSON.stringify({ t: Date.now(), parts: G.B.list(), wires: [...G.B.wires], levers: [...G.circ.levers], bans: [...G.bans], board: G.board, names: [...G.names] })); }
  setInterval(saveWorld, 8000);
  // the world's phone says 'still here' every second, even while its screen is off for a moment or it's busy loading,
  // so visitors don't think it's gone and keep dropping out and joining again
  setInterval(() => { if (G && G.role === 'keeper' && Net.count()) Net.toAll({ t: 'hb' }); }, 1000);
  addEventListener('pagehide', saveWorld);
  const defaultSpawn = () => [0, SPAWN_H + 1.5, 7];

  // a saved spawn point is only used if it isn't buried in the ground
  function safeSpawn(game, s) {
    if (!Array.isArray(s) || s.length !== 3 || !s.every(v => typeof v === 'number' && isFinite(v))) return null;
    if (s[1] < -150) return s; // down in a cave
    const g = game.T.ground(s[0], s[2]);
    return s[1] < g + 0.4 ? [s[0], g + 1.5, s[2]] : s;
  }

  async function play(server, region) {
    const name = myName(); if (!name) return;
    region = window.NAUTIC_NEW && region && REGIONS[region] && REGIONS[region].built && region !== 'berekor' ? region : null;
    VOLCANO.on = !!window.NAUTIC_NEW && !region;
    saveKey = (server ? 'srvworld.' + server.id : 'world5') + (region ? '.' + region : '');
    Sound.start();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    $('serversBtn').disabled = true; menuMsg('Entering the world…');
    if (Device.useTouch) { try { await document.documentElement.requestFullscreen(); await screen.orientation.lock('landscape'); } catch (e) {} }
    modSig = ''; clearInterval(modTimer);
    const s = saved(), B = new Builds(); if (BUILDING) B.load(s.parts, s.wires);
    let game;
    try { game = new Game($('game'), $('ov'), SEED, B, region); }
    catch (e) { console.error(e); $('serversBtn').disabled = false; menuMsg('Your device can\'t show 3D graphics (WebGL). Try another browser.'); return; }
    game.owner.onShot = () => { if (G && G.me && G.me.admin) { G.photoWant = true; return true; } return false; };
    game.radius = viewRadius(); game.near = Device.type === 'phone' ? 1.3 : 2.3;
    if (Device.type !== 'computer') { game.maxDpr = 1.5; game.maxClouds = 1400; game.maxLights = 5; game.crFar = 55; } else game.maxDpr = 1.25;
    game.resize();
    game.allPartsChanged();
    game.onTouch = () => { prog.add('touched'); questCheck(); };
    if (window.Cumulus && !Cumulus.h) Cumulus.init({ prog, questCheck, toast: showToast, Sound });
    if (window.Riebeck && !Riebeck.h) Riebeck.init({ toast: showToast });
    if (window.Bases && !Bases.h) Bases.init({ G: () => G, toast: showToast, Sound, travel: id => spaceTravel && spaceTravel(id, null), color: () => (G && G.me && G.me.color) || '#5b6cff' });
    if (window.Lorinix && !Lorinix.h) Lorinix.init({ prog, questCheck, toast: showToast, Sound, isOwner, renderBag: () => renderBag(), travel: id => spaceTravel && spaceTravel(id, null) });
    const circ = new Circuits(B); for (const l of s.levers || []) circ.levers.add(l);
    const spawn = region ? defaultSpawn() : (server && server.test && safeSpawn(game, server.at)) || safeSpawn(game, store.json('spawn6', null)) || defaultSpawn();
    const body = game.newBody([spawn[0] + (Math.random() - .5), spawn[1] + 1, spawn[2] + (Math.random() - .5)]);
    G = {
      role: null, myId: null, players: new Map(), mgBots: new Map(), B, game, circ, body,
      tool: 0, cat: 'blocks', building: false, dayStart: performance.now() - DAY_MS * 0.875,
      lastSend: 0, lastState: 0, lastCirc: 0, lastHeard: performance.now(), rate: new Map(), running: true, dirty: false,
      muted: new Set(), kicked: new Map(), bans: new Set(s.bans || []), nonces: new Map(), reconnecting: false,
      ow: cleanSrvOw({}), bhist: [], spec: null, boss: null, wxEff: null,
      taken: new Map(), drops: new Map(), wx: 'auto', frozen: false, effects: {}, inv: store.json('inv', {}), race: null, raceCool: 0,
      board: Array.isArray(s.board) ? s.board.slice(0, 5) : [], spawn, lastSpawnPad: '', wireFrom: null,
      profile: { name, ...myLook(), dev: Device.short, devType: Device.type },
      server: server || null, mod: {}, region,
      names: new Map((s.names || []).filter(e => Array.isArray(e) && typeof e[0] === 'string' && typeof e[1] === 'string')), pending: new Set(),
    };
    for (const g of grants.values()) G.names.set(g.k, g.f);
    G.me = { id: 'me', ...G.profile, p: body.p, R: body.R, r: body.r };
    G.test = !!(server && server.test); G.modPow = {}; G.chatHist = G.test ? [] : loadChat();
    loadMods(server);
    await connectWorld(true);
  }

  // the world's keeper has to answer our hello; if it doesn't (its phone went to sleep, or the connection broke)
  // we try again, and after that play offline and keep trying quietly instead of loading forever
  function waitWelcome(ms) {
    return new Promise(res => {
      const g = G, done = ok => { clearTimeout(t); if (g.welcomeWait === done) g.welcomeWait = null; res(ok); };
      const t = setTimeout(() => done(false), ms);
      g.welcomeWait = done;
    });
  }
  async function connectWorld(first) {
    let role, tries = 0; const g = G;
    const wid = (G.server ? Servers.worldId(G.server.id) : Net.MAIN_ID) + (G.region ? '.' + G.region : '');
    const say = t => { if (G === g && !g.entered) menuMsg(t); };
    for (let attempt = 0; ; attempt++) {
      try { role = G.test ? 'offline' : await Net.connect(wid, i => say(++tries > 1 ? 'Connecting to the world… (try ' + tries + ')' : 'Entering the world…')); } catch (e) { role = 'offline'; }
      if (G !== g) { if (!G) Net.leave(); return; }
      G.role = role; G.lastHeard = performance.now();
      if (role !== 'guest') break;
      say('Joining the world…');
      const k = await myIdentity(); await hubGrantWait(); if (G !== g) return;
      Net.toKeeper({ t: 'hello', ...G.profile, ng: grantList(), pub: k.pub, p: G.body.p.map(v => +v.toFixed(2)), pwh: G.server ? G.server.pwh || '' : '' });
      if (await waitWelcome(12000)) return;
      if (G !== g || G.role !== 'guest') return; // left, or got sent back to the menu
      Net.markBad(); Net.leave(); // that world's phone let us in but never answered: use a backup name next time
      if (attempt >= 2) { role = 'offline'; G.role = 'offline'; G.noAnswer = true; break; }
      say('The world did not answer, trying again…');
      await new Promise(r => setTimeout(r, 800 + Math.random() * 1200));
      if (G !== g) return;
    }
    if (role === 'offline') G.offlineAt = performance.now();
    if (G.server && !G.test) { G.server = Servers.put(Object.assign({}, G.server, { seen: Date.now() })); modsHello(); }
    G.myId = 'keeper'; G.me.id = 'keeper';
    G.players.clear(); G.players.set('keeper', G.me);
    G.me.admin = !!(await adminSign(store.get('pass', ''), 'self-' + Math.random()));
    if (G.me.admin) await refreshProof(); else { G.me.proof = null; if (reservedName(G.me.name)) G.me.name = G.profile.name = randomName(); }
    await grantsReady; await hubGrantWait();
    { const k = await myIdentity(), key = nameKey(G.me.name), owner = G.names.get(key);
      if (!G.me.admin && owner && owner !== k.fp) { const was = G.me.name; G.me.name = G.profile.name = randomName(); setTimeout(() => sys('The name "' + was + '" already belongs to another player, so you are ' + G.me.name + ' for now. Pick a new name in the menu!'), 1500); }
      else if (!owner && !isRandomName(G.me.name) && k.fp && !reservedName(G.me.name)) { G.names.set(key, k.fp); G.dirty = true; } }
    if (!G.entered) enterGame();
    G.reconnecting = false; renderPeople();
    if (first && G.region) setTimeout(() => { if (G) banner('Welcome to', REGIONS[G.region].name, 'Planet ' + REGIONS[G.region].planet, 3500); }, 600);
    if (G.test) { $('roomLabel').textContent = G.server.name; $('leaveBtn').textContent = 'Back to editor'; sys('Testing your mod. Only you are here, and nothing is saved. Press Back to editor when you are done.'); }
    else if (role === 'offline') { $('roomLabel').innerHTML = '<i class="live off"></i>Offline'; if (!G.quiet) sys((G.noAnswer ? 'The world did not answer' : 'Could not reach the world') + ', so you are exploring offline for now. It keeps trying to connect in the background. Your builds are saved on this device.'); }
    else if (G.server) { $('roomLabel').innerHTML = '<i class="live"></i>'; $('roomLabel').appendChild(document.createTextNode(G.server.name)); sys(first ? 'Welcome to ' + G.server.name + '! The server stays open: when everyone leaves, it is saved and picks up again when someone comes back.' : 'Back online.'); }
    else { $('roomLabel').innerHTML = '<i class="live"></i>Online'; sys(first ? 'Welcome to Horizons! You are the first one here, more people can join any time.' : 'Back online.'); }
  }

  function addPlayer(p) {
    const pl = Object.assign({ R: [1, 0, 0, 0, 1, 0, 0, 0, 1], r: 0.45 }, p);
    pl.p = [...(p.p || defaultSpawn())]; pl.tp = [...pl.p];
    G.players.set(p.id, pl); return pl;
  }

  function enterGame() {
    G.entered = true; showOldChat();
    $('menu').classList.add('hidden'); $('serversBtn').disabled = false; menuMsg('');
    $('hud').appendChild($('wardrobe')); $('wardrobe').classList.add('hidden');
    $('hud').classList.remove('hidden'); $('chat').classList.remove('hidden'); $('toast').classList.add('hidden');
    if (Device.useTouch) { $('touch').classList.remove('hidden'); if (BUILDING) $('buildToggle').classList.remove('hidden'); $('chat').classList.add('hidden'); $('emotes').classList.add('hidden'); }
    buildHotbar(); buildEmotes(); selectTool(0, true); toggleBuild(G.building); renderBag();
    $('adminBtn').classList.toggle('hidden', !G.me.admin);
    $('shipBtn').classList.toggle('hidden', !window.NAUTIC_GC && !myLook().og.includes('ship'));
    onResize(); last = performance.now();
    showToast(Device.useTouch ? 'Joystick to roll · drag to look · jump button to jump' : 'WASD to roll · drag to look · Space to jump · the station is on your minimap!', 5000);
    requestAnimationFrame(loop); if (window.HubWarm) HubWarm.run({});
    // the big open world is 'main'; a server is its id and details (never its password), without the web address in front
    tellHub(G.test ? '' : !G.server ? 'main' : (() => { const l = serverLink(Object.assign({}, G.server, { pw: '' })).replace(/^.*#online=/, ''); return l.length < 1900 ? l : serverLink(Object.assign({}, G.server, { pw: '', mods: [] })).replace(/^.*#online=/, ''); })());
  }
  // the hub shows on your profile that you're playing here, with a Join button (the password is never sent)
  function tellHub(link) { try { if (parent !== window) parent.postMessage({ t: 'ultranautic', online: link }, location.origin); } catch (e) {} }

  function leave(msg) {
    if (!G) return;
    tellHub('');
    if (G.test) { const id = G.server.mods[0] ? G.server.mods[0].id : ''; G.running = false; G.game.mods = null; if (window.NXRun) NXRun.stop(); location.href = G.server.mods[0] && G.server.mods[0].nx ? '../nauticx/?app=1&mod=1' : 'modmaker/?app=1&open=' + encodeURIComponent(id); return; }
    if (!G.test) saveWorld(); clearInterval(modTimer); if (G.game) G.game.mods = null; modSig = ''; G.running = false; Net.leave(); if (G.game) G.game.fpv = null; G = null;
    ['hud', 'chat', 'touch', 'buildToggle', 'bag', 'adminPanel'].forEach(id => $(id).classList.add('hidden'));
    if (window.NAUTIC_NEW) { BigMap.close(); Extra.closeAll(); Extra.setPhoto(false); }
    document.body.classList.remove('building', 'showPeople');
    $('chatLog').textContent = '';
    const o = $('ov').getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, 9999, 9999);
    $('menu').classList.remove('hidden'); $('serversBtn').disabled = false; menuMsg(msg || ''); wardrobeToMenu();
    if (preview && !preview.loop) { preview.loop = true; requestAnimationFrame(spin); }
    if (updateWaiting && !msg) applyUpdate(updateWaiting);
  }
  $('leaveBtn').onclick = () => leave();
  // inside UltraNautic Hub: a Hub button goes back to the hub (from a world it leaves properly first, so it is saved)
  if (parent !== window) {
    const toHub = () => { try { parent.postMessage({ t: 'ultranautic' }, location.origin); } catch (e) { } };
    $('hubBtn').classList.remove('hidden'); $('hubBtn2').classList.remove('hidden');
    $('hubBtn').onclick = toHub; $('hubBtn2').onclick = () => { if (G && !G.test) leave(); toHub(); };
  }

  // Like Roblox: when the phone sleeps or the app goes to the background, your character leaves the world after
  // 15 seconds. If your phone was running the world, it hands it to another player (a sleeping phone would hold
  // the world without answering, so nobody could join). When you come back you join again by yourself.
  let awayTimer = 0;
  document.addEventListener('visibilitychange', () => {
    clearTimeout(awayTimer);
    if (document.hidden) {
      awayTimer = setTimeout(() => {
        if (!document.hidden) return;
        Servers.lobbyLeave(true);
        if (!G || G.test || !['keeper', 'guest', 'offline'].includes(G.role)) return;
        saveWorld(); G.role = 'away'; G.reconnecting = false; Net.leave();
        for (const id of [...G.players.keys()]) if (G.players.get(id) !== G.me) G.players.delete(id);
      }, 15000);
    } else if (G && G.role === 'away') { G.offlineAt = 0; reconnect(true); }
  });

  async function reconnect(quiet) {
    if (!G || G.reconnecting) return;
    G.reconnecting = true; G.quiet = !!quiet; G.noAnswer = false; Net.leave();
    for (const id of [...G.players.keys()]) if (G.players.get(id) !== G.me) G.players.delete(id);
    renderPeople(); if (!quiet) showToast('Reconnecting to the world…');
    await new Promise(r => setTimeout(r, 300 + Math.random() * 1500));
    if (!G) return;
    await connectWorld(false);
    if (!G) return;
    G.reconnecting = false; G.quiet = false;
    if (G.role === 'keeper' || (G.role === 'offline' && !quiet)) showToast(G.role === 'offline' ? 'Offline for now' : 'Back online!', 1500);
  }

  // ---------- networking ----------
  Net.on({
    join() {},
    leave(id) {
      if (!G || G.role !== 'keeper') return;
      const p = G.players.get(id); if (!p) return;
      G.players.delete(id); renderPeople(); if (G.game.arena) G.game.arena.hostRemove(id);
      Net.toAll({ t: 'bye', id }); sys(p.name + ' left');
    },
    closed() { if (!G || G.role !== 'guest') return; if (G.welcomeWait) G.welcomeWait(false); else reconnect(); },
    message(from, m) {
      if (!G || !m || typeof m !== 'object') return;
      if (G.role === 'keeper') keeperGot(from, m); else if (G.role === 'guest') { G.lastHeard = performance.now(); guestGot(m); }
    },
  });

  const num = (v, lo, hi) => typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, v)) : null;
  const vec = a => Array.isArray(a) && a.length === 3 ? [num(a[0], -60000, 60000), num(a[1], -800, 120000), num(a[2], -60000, 60000)] : null; // (space and the Rip are far out)
  const okVec = v => v && v.every(x => x != null);
  function allow(id, kind, per, ms) {
    const k = id + kind, now = performance.now(), list = (G.rate.get(k) || []).filter(t => now - t < ms);
    if (list.length >= per) { G.rate.set(k, list); return false; }
    list.push(now); G.rate.set(k, list); return true;
  }
  const publicP = p => ({ id: p.id, name: p.name, color: p.color, color2: p.color2, skin: p.skin, hat: p.hat, trail: p.trail, gadget: p.gadget, og: p.og || [], dev: p.dev, devType: p.devType, admin: !!p.admin, proof: p.admin ? p.proof || null : null, pt: p.admin ? p.pt || 0 : 0, ow: p.ow || {}, p: p.p.map(v => +v.toFixed(2)) });
  const okLook = (kind, v, admin) => (kind === 'color' || kind === 'color2' ? COLORS.includes(v) : !!LOOK_KINDS[kind][v]) && (admin || !ownerOnly(kind, v));
  const cleanLook = (m, admin) => ({ color: okLook('color', m.color, admin) ? m.color : COLORS[0], color2: okLook('color2', m.color2, admin) ? m.color2 : '#e8eef7', skin: okLook('skin', m.skin, admin) ? m.skin : 'plain', hat: okLook('hat', m.hat, admin) ? m.hat : 'none', trail: okLook('trail', m.trail, admin) ? m.trail : 'none', gadget: GADGETS[m.gadget] ? m.gadget : 'none', og: admin && Array.isArray(m.og) ? m.og.filter(k => OWNER_GADGETS[k]).slice(0, 5) : [] });
  const roster = () => [...G.players.values()].map(publicP);
  const dayPhase = () => ((performance.now() - G.dayStart) / DAY_MS) % 1;
  // the world clock everyone shares (the keeper's clock), used so animals move the same for everyone
  let clockOff = 0;
  const worldT = () => +((Date.now() + clockOff) / 1000).toFixed(3);
  function syncClock(wt, hard) { if (typeof wt !== 'number' || !isFinite(wt)) return; const target = wt * 1000 - Date.now(); if (hard || Math.abs(target - clockOff) > 1500) clockOff = target; else clockOff += (target - clockOff) * 0.05; }
  const findPlayer = name => { name = (name || '').toLowerCase().replace(/^@/, ''); if (!name) return null; return [...G.players.values()].find(p => p.name.toLowerCase() === name) || [...G.players.values()].find(p => p.name.toLowerCase().startsWith(name)); };
  const takenList = () => [...G.taken.keys()];
  // nobody can build or break at the station; only the admin can at the spawn plaza and the parkour
  const inSpawn = (x, z) => Math.hypot(x + 0.5, z + 0.5) < 50 || Math.hypot(x + 0.5 - 44, z + 0.5 - 38) < 16;
  const canBuildHere = (x, y, z, p) => (!nearStation(x + 0.5, z + 0.5) || !!(p && p.admin)) && Math.abs(x) < LIMIT && Math.abs(z) < LIMIT && y > -760 && y < 600 && (!inSpawn(x, z) || !!(p && p.admin));
  const sendPower = () => Net.toAll({ t: 'pw', on: [...G.circ.on] });

  // ---------- nobody can pretend to be the owner ----------
  // The owner's device signs "admin:<id>" with the owner key. Every player checks that
  // signature for themselves, so even a changed game can't show anyone else as the owner.
  async function refreshProof() {
    const t = Date.now(), proof = await adminSign(store.get('pass', ''), 'admin:keeper:' + t);
    if (G && proof) { G.me.proof = proof; G.me.pt = t; }
  }
  setInterval(() => { if (G && G.role === 'keeper' && G.me.admin) refreshProof().then(() => { if (G && G.role === 'keeper') Net.toAll({ t: 'roster', roster: roster() }); }); }, 90 * 1000);
  const proofOk = new Map();
  const proofMsg = r => r.id === 'keeper' ? 'admin:keeper:' + (+r.pt || 0) : 'admin:' + r.id;
  const fakeName = id => 'Explorer' + (1000 + [...String(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9000, 7));
  function applyRoster(p, r) {
    const claim = !!r.admin && typeof r.proof === 'string' && r.proof.length < 200;
    const fresh = r.id !== 'keeper' || Math.abs(Date.now() - (+r.pt || 0)) < 15 * 60 * 1000;
    const vk = claim ? proofMsg(r) + '|' + r.proof : '', ok = claim && fresh && proofOk.get(vk) === true;
    const name = cleanName(r.name) || fakeName(r.id);
    Object.assign(p, cleanLook(r, ok), { admin: ok, ow: cleanOw(r.ow, ok), name: !ok && reservedName(name) ? fakeName(r.id) : name, dev: cleanText(r.dev).slice(0, 40), devType: r.devType });
    if (claim && fresh && !proofOk.has(vk)) {
      proofOk.set(vk, 'wait');
      adminVerify(proofMsg(r), r.proof).then(v => { proofOk.set(vk, v); const q = G && G.players.get(r.id); if (v && q && q !== G.me) { applyRoster(q, r); renderPeople(); } });
    }
    return p;
  }

  function keeperGot(id, m) {
    const p = G.players.get(id);
    if (m.t === 'hello') {
      if (p || G.pending.has(id)) return;
      if (G.server && G.server.vis === 'private' && G.server.pw && m.pwh !== G.server.pw) { Net.toOne(id, { t: 'badpw' }); Net.drop(id); return; }
      G.pending.add(id);
      const pub = m.pub && typeof m.pub.x === 'string' && typeof m.pub.y === 'string' && m.pub.x.length < 60 && m.pub.y.length < 60 ? { x: m.pub.x, y: m.pub.y } : null;
      const g0 = G;
      Promise.all([pub ? fingerprint(pub).catch(() => '') : Promise.resolve(''), takeGrants(m.ng).catch(() => [])]).then(([fp, fresh]) => { if (!G || G !== g0) return; G.pending.delete(id); if (fresh.length) Net.toAll({ t: 'ngrant', list: fresh }); if (!G.players.get(id)) welcome(id, m, pub, fp); });
      return;
    }
    if (!p) return;
    if (m.t === 'srvmods') { if (G.server && p.fp && p.fp === G.server.owner) { if (p.idOk) { const mods = setServerMods(m.mods, p.name); if (mods) Net.toAll({ t: 'srvmods', mods }); } else p.wantMods = m.mods; } return; }
    if (m.t === 'idsig') {
      const nonce = G.nonces.get('id' + id); G.nonces.delete('id' + id);
      if (!nonce || typeof m.sig !== 'string' || !p.pub) return;
      idVerify(p.pub, 'id:' + nonce, m.sig).then(ok => {
        if (!G || G.players.get(id) !== p) return;
        if (ok && p.wantMods && G.server && p.fp === G.server.owner) { const mods = setServerMods(p.wantMods, p.name); p.wantMods = null; if (mods) Net.toAll({ t: 'srvmods', mods }); }
        if (ok) { p.idOk = true; const key = nameKey(p.name); if (!G.names.has(key) && !isRandomName(p.name) && !reservedName(p.name)) { G.names.set(key, p.fp); G.dirty = true; Net.toAll({ t: 'names', add: [[key, p.fp]] }); } }
        else renamePlayer(p, 'The name check failed');
      });
      return;
    }
    if (!p) return;
    if (m.t === 'modev') { if (!allow(id, 'mv', 30, 2000)) return; modRemote(m, id); Net.toAll({ t: 'modev', ev: m.ev, i: String(m.i).slice(0, 40), p: id }, id); return; }
    if (m.t === 'look') {
      if (!allow(id, 'l', 6, 5000)) return;
      Object.assign(p, cleanLook(m, p.admin)); renderPeople();
    } else if (m.t === 'pos') {
      const v = vec(m.p); if (!okVec(v)) return;
      p.tp = v; p.fly = !!m.fl && !!p.admin; p.big = !!m.big; p.glow = !!m.gl; p.ship = typeof m.sh === 'string' && SHIPS[m.sh] ? m.sh : !!m.sh && !!p.admin;
    } else if (m.t === 'admin') {
      const nonce = G.nonces.get(id); G.nonces.delete(id);
      if (nonce && typeof m.sig === 'string') Promise.all([adminVerify(nonce, m.sig), typeof m.proof === 'string' ? adminVerify('admin:' + id, m.proof) : false]).then(([ok, pok]) => {
        if (ok && G && G.players.get(id) === p) {
          p.admin = true; p.proof = pok ? m.proof : null; p.pt = 0; p.name = p.wantName; if (p.wantLook) Object.assign(p, p.wantLook); renderPeople();
          const t = p.name + ' (the owner) joined'; sys(t); Net.toAll({ t: 'sys', text: t });
          { const at = p.tp.map(v => +v.toFixed(1)), t0 = worldT(); G.game.owner.start('here', at, t0); Net.toAll({ t: 'oev', kind: 'here', at, t0 }); } // everyone sees the owner arrive
        }
      });
    } else if (m.t === 'gphoto') { // the owner's signed group photo: only the owner can send one
      if (p.admin && typeof m.img === 'string' && m.img.length < 900000 && m.img.startsWith('data:image/jpeg;base64,')) { gotPhoto(m.img); for (const q of G.players.values()) if (q !== p && q !== G.me) Net.toOne(q.id, { t: 'gphoto', img: m.img }); }
    } else if (m.t === 'chat') {
      const text = cleanText(m.text);
      if (!text || !allow(id, 'c', 4, 4000)) return;
      if (text.startsWith('/')) { if (p.admin) adminCommand(p, text); return; }
      if (G.muted.has(p.name.toLowerCase())) { Net.toOne(id, { t: 'sys', text: 'You are muted right now.' }); return; }
      say(p, text); Net.toAll({ t: 'chat', id, text });
    } else if (m.t === 'emote') {
      if (!EMOTES.includes(m.e) || !allow(id, 'e', 4, 3000)) return;
      emote(p, m.e); Net.toAll({ t: 'emote', id, e: m.e });
    } else if (m.t === 'block') {
      if (!BUILDING) return;
      const { x, y, z, k } = m, r = (m.r | 0) & 3;
      if (![x, y, z].every(Number.isInteger) || !(k === 0 || PARTS[k])) return;
      if (!allow(id, 'b', 15, 1000) || !canBuildHere(x, y, z, p)) return;
      if (!p.admin && Math.hypot(x + 0.5 - p.tp[0], y + 0.5 - p.tp[1], z + 0.5 - p.tp[2]) > REACH + 3) return;
      if (k !== 0 && G.B.parts.size >= MAX_EDITS && !G.B.parts.has(pkey(x, y, z))) return;
      keepBlock(p, x, y, z, k, r);
    } else if (m.t === 'wire') {
      if (!BUILDING) return;
      const okKey = s => typeof s === 'string' && /^-?\d+,-?\d+,-?\d+$/.test(s) && G.B.parts.has(s);
      if (!okKey(m.a) || !allow(id, 'w', 10, 1000) || !canBuildHere(...unkey(m.a), p)) return;
      if (m.add) { if (!okKey(m.b) || m.a === m.b || G.B.wires.size >= MAX_WIRES) return; const A = unkey(m.a), Bv = unkey(m.b); if (Math.hypot(A[0] - Bv[0], A[1] - Bv[1], A[2] - Bv[2]) > 40) return; applyWire(m.a, m.b, true); Net.toAll({ t: 'wire', a: m.a, b: m.b, add: true }); }
      else { for (const o of G.B.wiresOf(m.a)) { applyWire(m.a, o, false); Net.toAll({ t: 'wire', a: m.a, b: o, add: false }); } }
    } else if (m.t === 'take') {
      tryTake(p, m.id, m.type);
    } else if (m.t === 'mg') {
      if (m.a === 'join' && G.game.arena && allow(id, 'mg', 3, 4000)) { const r = G.game.arena.hostJoin(id, m.k, p.name); if (r) Net.toOne(id, { t: 'mg', s: { note: r } }); }
    } else if (m.t === 'race') {
      const time = num(m.time, 5, 3600); if (time != null && allow(id, 'r', 2, 10000)) recordRace(p.name, time);
    } else if (m.t === 'bossHit') {
      bossHit(p);
    } else if (m.t === 'ngrant') {
      if (allow(id, 'ng', 5, 10000)) takeGrants(m.list).then(fresh => { if (!G) return; if (fresh.length) { Net.toAll({ t: 'ngrant', list: fresh }); fresh.forEach(giveNameNow); }
        if (m.want && Array.isArray(m.list) && m.list[0] && typeof m.list[0].k === 'string') { const g = grants.get(m.list[0].k); if (g && g.f === p.fp && p.idOk && nameKey(p.name) !== g.k) { p.wantName = g.n || g.k; giveNameNow(g); } } });
    } else if (m.t === 'adminCmd') {
      if (p.admin) adminCommand(p, typeof m.o === 'string' ? cleanText(m.o) : m.o);
    }
  }

  function welcome(id, m, pub, fp) {
    const wantName = cleanName(m.name) || randomName();
    const ban = G.kicked.get(wantName.toLowerCase());
    if (G.bans.has(wantName.toLowerCase()) || (fp && [...G.bans].some(b => b.startsWith('dev:' + fp + ':')))) { Net.toOne(id, { t: 'banned' }); Net.drop(id); return; }
    if (G.ow.lock && !reservedName(wantName)) { Net.toOne(id, { t: 'locked' }); Net.drop(id); return; }
    if (ban && ban > Date.now()) { Net.toOne(id, { t: 'kicked' }); Net.drop(id); return; }
    if (G.players.size >= MAX_PLAYERS) { Net.toOne(id, { t: 'full' }); Net.drop(id); return; }
    // the name: the owner's special name, a name someone else owns, or a name someone here is using right now
    let name = reservedName(wantName) ? randomName() : wantName, renamed = null;
    const key = nameKey(name), owner = G.names.get(key), online = [...G.players.values()].some(q => nameKey(q.name) === key);
    if ((owner && owner !== fp) || online) { renamed = name; name = randomName(); }
    const pos = vec(m.p);
    const np = addPlayer({ id, name, wantName, ...cleanLook(m, false), wantLook: cleanLook(m, true), pub, fp,
      dev: cleanText(m.dev).slice(0, 40), devType: ['phone', 'tablet', 'computer'].includes(m.devType) ? m.devType : '',
      p: okVec(pos) ? pos : defaultSpawn() });
    const nonce = Math.random().toString(36).slice(2) + Date.now(); G.nonces.set(id, nonce); G.nonces.set('id' + id, nonce);
    Net.toOne(id, { t: 'welcome', server: G.server || null, id, name, renamed, parts: G.B.list(), wires: [...G.B.wires], power: [...G.circ.on], bans: [...G.bans], taken: takenList(), board: G.board, phase: dayPhase(), wt: worldT(), roster: roster(), nonce, names: [...G.names], ng: grantList(), drops: [...G.drops.values()], wx: G.wx, clouds: (G.game.extraClouds || []).filter(c => !c.own), own: ownState(), chat: G.chatHist.map(c => ({ n: c.n, c: c.c, x: c.x, t: c.t })) });
    renderPeople();
    if (!reservedName(wantName)) { const msg = np.name + ' joined (' + np.dev + ')'; sys(msg); Net.toAll({ t: 'sys', text: msg }, id); }
    // a name that belongs to someone has to be proven with that device's key
    if (owner && !renamed) setTimeout(() => { if (G && G.players.get(id) === np && !np.idOk && !np.admin) renamePlayer(np, 'Could not check the name'); }, 15000);
  }
  function renamePlayer(p, why) {
    const was = p.name; p.name = randomName(); renderPeople();
    Net.toOne(p.id, { t: 'rename', name: p.name, was });
  }

  function tryTake(p, itemId, claimType) {
    if (typeof itemId !== 'string' || itemId.length > 80 || itemId === 'trophy' || G.taken.has(itemId)) return;
    const it = G.game.findItem(itemId);
    if (it === null) return;
    if (it && Math.hypot(it.p[0] - p.tp[0], it.p[1] - p.tp[1], it.p[2] - p.tp[2]) > 3.5) return;
    const type = it ? it.type : claimType; if (!ITEMS[type] || type === 'trophy') return;
    if (itemId.startsWith('drop:')) { if (!G.drops.has(itemId)) return; G.drops.delete(itemId); syncDrops(); Net.toAll({ t: 'drop', del: itemId }); }
    else { G.taken.set(itemId, Date.now() + ITEM_RESPAWN); Net.toAll({ t: 'taken', id: itemId }); }
    if (p === G.me) gotItem(type, itemId); else Net.toOne(p.id, { t: 'got', id: itemId, type });
  }
  function recordRace(name, time) {
    const b = G.board.filter(r => r.name !== name || r.time < time);
    if (!b.some(r => r.name === name)) b.push({ name, time: +time.toFixed(2) });
    b.sort((a, c) => a.time - c.time); G.board = b.slice(0, 5); G.dirty = true;
    Net.toAll({ t: 'board', list: G.board }); renderBag();
  }

  function guestGot(m, self) {
    if (m.t === 'gphoto') { if (typeof m.img === 'string' && m.img.startsWith('data:image/jpeg;base64,') && m.img.length < 900000) gotPhoto(m.img); return; }
    if (m.t === 'hb') return;
    if (m.t === 'modev') { if (typeof m.p === 'string' && m.p !== G.myId) modRemote(m, m.p); return; }
    if (m.t === 'freeze') { G.frozen = !!m.on; showToast(m.on ? 'The admin froze you' : 'You can move again', 1800); return; }
    if (m.t === 'tp') { const v = vec(m.p); if (okVec(v)) { G.body.p = v; G.body.v = [0, 0, 0]; } return; }
    if (m.t === 'launch') { const up = num(m.v, 0, 120), h = vec(m.h) || [0, 0, 0]; if (up != null) { G.body.v = [clamp(h[0], -40, 40), up, clamp(h[2], -40, 40)]; G.body.grounded = false; G.body.p[1] += 0.3; if (m.why !== 'boss') showToast('Wheee! The owner launched you', 1500); } return; }
    if (m.t === 'give') { const n = num(m.coins, 0, 100000) | 0; if (n) { prog.give(n); prog.save(); showToast('The owner gave you ' + coinsX(n) + ' coins!', 2500); Sound.play('quest'); renderBag(); } if (ITEMS[m.item] && m.item !== 'trophy') { const k = Math.max(1, Math.min(20, m.n | 0 || 1)); for (let i = 0; i < k; i++) gotItem(m.item); showToast('The owner gave you ' + k + ' × ' + ITEMS[m.item].name, 2500); } if (HATS[m.hat] && !ownerOnly('hat', m.hat)) { const o = prog.own.hat || (prog.own.hat = {}); if (!o[m.hat]) { o[m.hat] = 1; prog.dirty = true; prog.save(); } showToast('The owner gave you the ' + HATS[m.hat].name + '! Find it in the wardrobe', 3000); Sound.play('quest'); } return; }
    if (m.t === 'srvmods' && !self) { setServerMods(m.mods, 'The owner'); return; }
    if (self) { if (m.t === 'sys') sys(cleanText(m.text)); return; }
    if (m.t === 'welcome') {
      const first = !G.myId;
      G.myId = m.id; G.me.id = m.id;
      if (G.server) { const sv = Servers.clean(m.server); if (sv) { G.server = Servers.put(Object.assign(sv, { seen: Date.now(), pwh: G.server.pwh || '' })); $('roomLabel').innerHTML = '<i class="live"></i>'; $('roomLabel').appendChild(document.createTextNode(sv.name)); } if (first) { loadMods(G.server); modsHello(); } }
      if (typeof m.name === 'string') { G.me.name = G.profile.name = cleanName(m.name); }
      if (m.renamed) setTimeout(() => sys('The name "' + cleanText(m.renamed) + '" is already taken, so you are ' + G.me.name + ' for now. Pick a new name in the menu!'), 1200);
      addNames(m.names); takeGrants(m.ng);
      G.drops = new Map((Array.isArray(m.drops) ? m.drops : []).filter(d => d && ITEMS[d.type] && okVec(vec(d.p))).map(d => [String(d.id), { id: String(d.id), type: d.type, p: vec(d.p) }])); syncDrops(); setWeather(m.wx); if (Array.isArray(m.clouds)) G.game.addClouds(m.clouds); gotOwnState(m.own);
      idSign('id:' + m.nonce).then(sig => { if (sig && G) Net.toKeeper({ t: 'idsig', sig }); if (first) ownerModsCheck(); });
      if (BUILDING) G.B.load(m.parts || [], m.wires || []); G.dirty = true; G.game.allPartsChanged(); G.game.setPower(new Set(m.power || []));
      G.bans = new Set((m.bans || []).filter(b => typeof b === 'string'));
      G.taken = new Map((m.taken || []).map(i => [i, 0]));
      G.board = Array.isArray(m.board) ? m.board.slice(0, 5) : [];
      G.dayStart = performance.now() - m.phase * DAY_MS; syncClock(m.wt, true);
      G.players.clear(); G.players.set(m.id, G.me);
      for (const r of m.roster) if (r.id !== m.id) applyRoster(addPlayer({ id: r.id, p: r.p, name: '' }), r);
      G.me.admin = false;
      Promise.all([adminSign(store.get('pass', ''), m.nonce), adminSign(store.get('pass', ''), 'admin:' + m.id)]).then(([sig, proof]) => { if (sig && G) Net.toKeeper({ t: 'admin', sig, proof }); });
      $('roomLabel').innerHTML = '<i class="live"></i>Online';
      if (G.welcomeWait) G.welcomeWait(true);
      if (Array.isArray(m.chat)) { if (!G.entered) G.chatHist = tidyChat(G.chatHist.concat(m.chat.slice(-CHAT_MAX))), saveChat(); else mergeChat(m.chat); }
      if (!G.entered) { enterGame(); sys('Welcome to Horizons! ' + (m.roster.length - 1) + ' other ' + (m.roster.length === 2 ? 'player is' : 'players are') + ' here.'); }
      else showToast('Back online!', 1500);
      G.reconnecting = false; renderPeople(); renderBag();
      return;
    }
    if (!G.myId) {
      if (m.t === 'full') leave('The world is full right now (' + MAX_PLAYERS + ' players). Try again soon!');
      if (m.t === 'kicked') leave('The admin removed you from the world for a while.');
      if (m.t === 'banned') leave('You are banned from this world.');
      if (m.t === 'locked') leave('The owner has locked this server for now. Try again later!');
      if (m.t === 'badpw') { if (G.server) { const sv = Servers.get(G.server.id); if (sv) { delete sv.pwh; Servers.put(sv); } } leave('That password is not right for this server.'); }
      return;
    }
    if (m.t === 'names') { addNames(m.add); return; }
    if (m.t === 'mg') { mgRecv(m.s); return; }
    if (m.t === 'drop') { if (m.del) G.drops.delete(String(m.del)); for (const d of Array.isArray(m.add) ? m.add : []) if (d && ITEMS[d.type] && okVec(vec(d.p))) G.drops.set(String(d.id), { id: String(d.id), type: d.type, p: vec(d.p) }); syncDrops(); return; }
    if (m.t === 'wx') { setWeather(m.mode); return; }
    if (m.t === 'ow') { G.ow = cleanSrvOw(m.ow); G.wxEff = null; renderAdmin(); return; }
    if (m.t === 'oev') { if (OWNER_EVENTS[m.kind]) { const v = vec(m.at); if (m.stop) G.game.owner.stop(m.kind); else if (okVec(v) && isFinite(m.t0)) G.game.owner.start(m.kind, v, +m.t0); } return; }
    if (m.t === 'boss') { setBossView(m.b); return; }
    if (m.t === 'clouds') { if (Array.isArray(m.add)) G.game.addClouds(m.add); return; }
    if (m.t === 'flash') { G.game.flash = 1; setTimeout(() => Sound.play('thunder'), 500); return; }
    if (m.t === 'ngrant') { takeGrants(m.list); return; }
    if (m.t === 'gotname') { if (typeof m.name === 'string') gotName(m.name); return; }
    if (m.t === 'namefp') { if (typeof m.fp === 'string' && m.fp.length <= 20) signName(m.name, m.fp); return; }
    if (m.t === 'rename') { if (typeof m.name === 'string') { G.me.name = G.profile.name = cleanName(m.name); sys('The name "' + cleanText(m.was) + '" belongs to another player, so you are ' + G.me.name + ' for now. Pick a new name in the menu!'); renderPeople(); } return; }
    if (m.t === 'roster') {
      const ids = new Set(m.roster.map(r => r.id));
      for (const id of [...G.players.keys()]) if (!ids.has(id)) G.players.delete(id);
      for (const r of m.roster) { if (!r || typeof r.id !== 'string') continue; const p = G.players.get(r.id); if (!p) { applyRoster(addPlayer({ id: r.id, p: r.p, name: '' }), r); } else if (p !== G.me) applyRoster(p, r); else { p.admin = !!r.admin && OWNER; p.ow = cleanOw(r.ow, p.admin); if (p.admin && cleanName(r.name) && p.name !== cleanName(r.name)) { p.name = G.profile.name = cleanName(r.name); } } }
      renderPeople();
    } else if (m.t === 'state') {
      G.dayStart = performance.now() - m.phase * DAY_MS; syncClock(m.wt);
      for (const [id, x, y, z, fl, big, gl, sh] of m.p) { const p = G.players.get(id); if (p && p !== G.me) { p.tp = [x, y, z]; p.fly = !!fl && !!p.admin; p.big = big; p.glow = gl; p.ship = typeof sh === 'string' && SHIPS[sh] ? sh : !!sh && !!p.admin; } }
    } else if (m.t === 'bye') { const p = G.players.get(m.id); if (p) { sys(p.name + ' left'); G.players.delete(m.id); renderPeople(); } }
    else if (m.t === 'chat') { const p = G.players.get(m.id); if (p) say(p, cleanText(m.text)); }
    else if (m.t === 'emote') { const p = G.players.get(m.id); if (p && EMOTES.includes(m.e)) emote(p, m.e); }
    else if (m.t === 'block') { if (BUILDING && [m.x, m.y, m.z].every(Number.isInteger) && (m.k === 0 || PARTS[m.k])) applyBlock(m.x, m.y, m.z, m.k, m.r | 0); }
    else if (m.t === 'wire') { if (BUILDING && typeof m.a === 'string' && typeof m.b === 'string') applyWire(m.a, m.b, !!m.add); }
    else if (m.t === 'pw') { if (Array.isArray(m.on)) G.game.setPower(new Set(m.on.filter(k => typeof k === 'string'))); }
    else if (m.t === 'taken') G.taken.set(m.id, 0);
    else if (m.t === 'back') G.taken.delete(m.id);
    else if (m.t === 'got') { if (ITEMS[m.type]) gotItem(m.type, m.id); }
    else if (m.t === 'board') { G.board = Array.isArray(m.list) ? m.list.slice(0, 5) : []; G.dirty = true; renderBag(); }
    else if (m.t === 'sys') sys(cleanText(m.text));
    else if (m.t === 'announce') announce(cleanText(m.text));
    else if (m.t === 'bans') { G.bans = new Set((m.list || []).filter(b => typeof b === 'string')); G.dirty = true; renderAdmin(); }
    else if (m.t === 'clearchat') $('chatLog').textContent = '';
    else if (m.t === 'kicked') leave('The admin removed you from the world for a while.');
    else if (m.t === 'banned') leave('You are banned from this world.');
  }

  function keepBlock(p, x, y, z, k, r) {
    const was = G.B.parts.get(pkey(x, y, z));
    G.bhist.push({ n: p.name.toLowerCase(), x, y, z, w: was ? [was.id, was.rot | 0] : [0, 0], t: Date.now() }); if (G.bhist.length > 4000) G.bhist.splice(0, 500);
    applyBlock(x, y, z, k, r); Net.toAll({ t: 'block', x, y, z, k, r });
  }
  function applyBlock(x, y, z, k, r) {
    G.B.set(x, y, z, k, r); G.dirty = true; G.game.partChanged(x, y, z);
  }
  function applyWire(a, b, add) { G.B.wire(a, b, add); G.dirty = true; G.game.wiresDirty = true; }

  // ---------- items & inventory ----------
  // a treasure chest you open counts once for the "Open 5 treasure chests" quest
  function openedChest(key, quiet) {
    if (!prog.mark('chests', key)) return 0;
    const n = prog.count('chests'); if (n <= 5 && !quiet) setTimeout(() => showToast('Treasure chest opened! ' + n + ' of 5', 2000), 1100);
    questCheck(); prog.save(); return n;
  }
  function gotItem(type, id) {
    if (typeof id === 'string') { const it = G.game.findItem(id) || (G.game.realm && G.game.realm.items.find(i => i.id === id)); if (it && it.chest) openedChest(id); }
    const b = G.body.p; G.game.fx.burst([b[0], b[1] + 0.3, b[2]], 18, { cols: type === 'coin' ? ['#ffd24a', '#fff2a8'] : ['#ffffff', ITEMS[type].color, '#fff2a8'], shape: 26, size: 0.18, speed: 3.5, life: 0.8, lift: 1.5 });
    if (type === 'coin') { prog.give(5); Sound.play('coin'); showToast('+' + coinsX(5) + ' coins!', 1000); renderBag(); questCheck(); return; }
    Sound.play('pickup'); prog.add('items'); if (type === 'star') prog.max('star', 1); if (type === 'key') prog.max('skykey', 1); if (type === 'trophy') prog.max('trophy', 1); questCheck();
    G.inv[type] = (G.inv[type] || 0) + 1; store.set('inv', JSON.stringify(G.inv));
    showToast('Found: ' + ITEMS[type].name + '!', 1500); renderBag();
    $('bagBtn').classList.add('pop'); setTimeout(() => $('bagBtn').classList.remove('pop'), 400);
  }
  function useItem(type) {
    const it = ITEMS[type]; if (!it || !it.time || !(G.inv[type] > 0)) return;
    G.inv[type]--; if (!G.inv[type]) delete G.inv[type]; store.set('inv', JSON.stringify(G.inv));
    G.effects[it.eff] = performance.now() + it.time * 1000;
    showToast(it.name + ': ' + it.use, 2000); renderBag();
  }
  // ---------- inventory slots (bottom of the screen): your items and a BuildX mod's items, each keeps its slot ----------
  const GEM = c => '<svg viewBox="0 0 32 28" width="28" height="24"><path d="M8 2h16l7 8-15 17L1 10z" fill="' + c + '"/><path d="M8 2l-7 8h30l-7-8M1 10l15 17 15-17" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="1"/><path d="M8 2h16l-4 8h-8z" fill="rgba(255,255,255,.38)"/></svg>';
  const CRYS = c => '<svg viewBox="0 0 20 32" width="17" height="27"><path d="M10 1l7 8v15l-7 7-7-7V9z" fill="' + c + '"/><path d="M10 1v30M3 9l7 4 7-4" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="1"/><path d="M10 1L3 9l7 4z" fill="rgba(255,255,255,.35)"/></svg>';
  const hashCol = n => { let h = 0; for (const ch of String(n)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return 'hsl(' + (h % 360) + ',62%,55%)'; };
  const okCol = c => typeof c === 'string' && /^(#[0-9a-f]{3,8}|hsl\(\d{1,3},\d{1,3}%,\d{1,3}%\)|rgba?\([\d.,\s%]+\))$/i.test(c.trim()) ? c.trim() : '#9aa3b5';
  function renderSlots() {
    const bar = $('invBar'); if (!bar || !G) return;
    const have = new Map();
    for (const t of Object.keys(G.inv || {})) if (ITEMS[t] && G.inv[t] > 0) have.set('n:' + t, { k: G.inv[t], c: ITEMS[t].color, name: ITEMS[t].name, ic: '', use: () => { if (ITEMS[t].time) useItem(t); else showToast(ITEMS[t].name + ': ' + ITEMS[t].use, 1600); } });
    for (const o of G.nxInv || []) if (o && typeof o.id === 'string') have.set('m:' + o.id, { k: +o.k || 0, c: o.c ? okCol(o.c) : hashCol(o.id), sh: String(o.sh || ''), ic: typeof o.ic === 'string' && /^data:image\/(png|jpeg|webp|gif);base64,/.test(o.ic) ? o.ic : '', on: !!o.on, name: String(o.n || o.id).slice(0, 40), use: () => { if (window.NXRun) NXRun.invPick(o.id); } });
    const SL = G.slots || (G.slots = []);
    for (let i = 0; i < SL.length; i++) if (SL[i] && !have.has(SL[i])) SL[i] = null;
    for (const k of have.keys()) if (!SL.includes(k)) { const e = SL.indexOf(null); if (e >= 0) SL[e] = k; else SL.push(k); }
    while (SL.length > 5 && SL[SL.length - 1] === null) SL.pop();
    while (have.size && SL.length < 5) SL.push(null);
    const sig = JSON.stringify(SL.map(k => { const it = k && have.get(k); return it ? [k, it.k, it.on, it.c, it.sh, it.ic.length] : 0; }));
    if (sig === renderSlots.sig && bar.childElementCount) return; renderSlots.sig = sig; // only rebuild when something changed, so taps aren't lost
    bar.classList.toggle('hidden', !have.size); bar.textContent = ''; if (!have.size) return;
    SL.forEach((key, i) => {
      const b = document.createElement('button'), it = key && have.get(key);
      b.innerHTML = i < 9 ? '<span class="k">' + (i + 1) + '</span>' : '';
      if (!it) { b.className = 'empty'; bar.appendChild(b); return; }
      if (it.on) b.className = 'on';
      if (it.ic) { const im = document.createElement('img'); im.src = it.ic; im.alt = ''; b.appendChild(im); }
      else if (it.sh === 'Gem' || it.sh === 'EmeraldCut' || it.sh === 'Heart') b.insertAdjacentHTML('beforeend', GEM(it.c));
      else if (it.sh === 'Crystal') b.insertAdjacentHTML('beforeend', CRYS(it.c));
      else { const sw = document.createElement('span'); sw.className = 'sw'; sw.style.background = it.c; b.appendChild(sw); }
      if (it.k > 1) { const n = document.createElement('span'); n.className = 'n'; n.textContent = it.k > 999 ? '999+' : it.k; b.appendChild(n); }
      b.title = it.name; b.onclick = e => { e.stopPropagation(); it.use(); };
      bar.appendChild(b);
    });
  }
  addEventListener('keydown', e => { if (!G || !/^[1-9]$/.test(e.key) || /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '') || document.body.classList.contains('building')) return; const b = $('invBar') && $('invBar').children[+e.key - 1]; if (b && !b.classList.contains('empty') && !$('invBar').classList.contains('hidden')) b.click(); });
  function renderBag() {
    if (!G) return;
    const box = $('bagItems'); box.textContent = '';
    const types = Object.keys(G.inv).filter(t => ITEMS[t]);
    if (!types.length) { const e = document.createElement('p'); e.className = 'aEmpty'; e.textContent = 'Nothing yet! Explore to find shells on beaches, mushrooms in forests, feathers in grasslands, crystals in the snow and mountains, gems in caves and deserts, relics in ruins and the station, and coins anywhere.'; box.appendChild(e); }
    for (const t of types) {
      const it = ITEMS[t];
      const b = document.createElement('button'); b.className = 'item' + (it.time ? '' : ' keep');
      b.innerHTML = '<span class="sw" style="background:' + it.color + '"></span><b></b><small></small><i></i>';
      b.querySelector('b').textContent = it.name; b.querySelector('small').textContent = it.time ? 'Tap to use: ' + it.use : it.use; b.querySelector('i').textContent = '×' + G.inv[t];
      if (it.time) b.onclick = () => useItem(t);
      box.appendChild(b);
    }
    renderSlots();
    $('bagCoins').textContent = prog.coins;
    const qb = $('quests'); qb.textContent = '';
    const qs = [...QUESTS].sort((a, b) => (!!prog.done[a.id] - !!prog.done[b.id]) || (prog.value(b) / b.goal - prog.value(a) / a.goal));
    for (const q of qs) {
      const done = !!prog.done[q.id], v = Math.min(q.goal, prog.value(q)), row = document.createElement('div'); row.className = 'qRow' + (done ? ' done' : '');
      const un = prog.unlocks(q.id);
      row.innerHTML = '<b></b><span class="rw"></span><small></small><div class="bar"><i></i></div>';
      row.querySelector('b').innerHTML = done ? icon('check', 14) + ' ' : ''; row.querySelector('b').appendChild(document.createTextNode(q.name)); row.querySelector('.rw').textContent = '+' + coinsX(q.coins);
      row.querySelector('small').textContent = q.desc + (un.length ? ' · unlocks ' + un.join(', ') : '') + (done ? '' : ' (' + (q.stat === 'dist' || q.stat === 'swim' ? Math.floor(v) + 'm' : Math.floor(v)) + '/' + q.goal + ')');
      row.querySelector('.bar i').style.width = (v / q.goal * 100) + '%'; qb.appendChild(row);
    }
    const bd = $('board'); bd.textContent = '';
    if (!G.board.length) { const e = document.createElement('p'); e.className = 'aEmpty'; e.textContent = 'No race records yet. Roll onto the gold ring at the plaza to start!'; bd.appendChild(e); }
    G.board.forEach((r, i) => { const row = document.createElement('div'); row.className = 'rec'; row.textContent = (i + 1) + '. ' + r.name + ' · ' + r.time.toFixed(2) + 's'; bd.appendChild(row); });
  }
  $('bagBtn').onclick = () => { $('bag').classList.toggle('hidden'); renderBag(); };
  $('bagClose').onclick = () => $('bag').classList.add('hidden');
  $('respawnBtn').onclick = () => respawn();
  // quests: finishing one gives coins and unlocks things in the wardrobe
  function questCheck() {
    const doneNow = prog.check();
    for (const q of doneNow) {
      const un = prog.unlocks(q.id);
      setTimeout(() => { banner('Quest complete!', q.name, '+' + coinsX(q.coins) + ' coins' + (un.length ? ' · unlocked: ' + un.join(', ') : '')); Sound.play('quest'); }, 300);
      sys('Quest complete: ' + q.name + '! +' + coinsX(q.coins) + ' coins' + (un.length ? '. Unlocked: ' + un.join(', ') : ''));
    }
    // the bag is rebuilt only when it's open or a quest was just finished (rebuilding it every second made the game stutter)
    if (doneNow.length || !$('bag').classList.contains('hidden')) renderBag();
    if (!$('wardrobe').classList.contains('hidden') && $('wardrobe').parentElement.id === 'hud') renderWardrobe();
  }
  let bannerT = null;
  function banner(t1, t2, t3, ms = 4200) {
    const b = $('banner'); b.innerHTML = '<div class="t1"></div><div class="t2"></div><div class="t3"></div>';
    b.querySelector('.t1').textContent = t1; b.querySelector('.t2').textContent = t2; b.querySelector('.t3').textContent = t3 || '';
    b.classList.remove('hidden'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
    clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.add('hidden'), ms);
  }
  function respawn() {
    if (!G) return;
    const s = safeSpawn(G.game, G.spawn) || defaultSpawn();
    G.body.p = [s[0], s[1] + 1.2, s[2]]; G.body.v = [0, 0, 0]; G.body.caveLock = null; G.game.cave = null; G.game.realm = null;
    if (G.race) { G.race = null; showToast('Race cancelled', 1200); }
  }

  // ---------- admin ----------
  function parseCommand(text) {
    const [cmd, ...rest] = text.slice(1).split(' ');
    const c = (cmd || '').toLowerCase(), args = rest.join(' ').trim();
    if (c === 'say') { const [n, ...t] = rest; const p = findPlayer(n); return { cmd: c, target: p && p.id, text: t.join(' '), who: n }; }
    if (c === 'announce' || c === 'unban') return { cmd: c, text: args };
    if (c === 'spawn') return { cmd: c, type: (rest[0] || 'coin').toLowerCase(), n: +rest[1] || 1 };
    if (c === 'weather') return { cmd: c, mode: (rest[0] || 'auto').toLowerCase() };
    if (c === 'lightning') return { cmd: 'flash' };
    const p = args ? findPlayer(args) : null;
    return { cmd: c, target: p && p.id, who: args };
  }
  // ---------- owner powers (see owner.js) ----------
  // the server-wide owner settings everyone follows, and the events and boss that are running
  function ownState() { const S = G.game.owner; return { ow: G.ow, ev: S.ev.map(e => ({ kind: e.kind, at: e.at, t0: e.t0 })), boss: G.boss ? bossPub() : null }; }
  function gotOwnState(o) {
    if (!o || typeof o !== 'object') return;
    G.ow = cleanSrvOw(o.ow); G.wxEff = null;
    for (const e of Array.isArray(o.ev) ? o.ev.slice(0, 8) : []) { const v = e && vec(e.at); if (v && okVec(v) && OWNER_EVENTS[e.kind] && isFinite(e.t0)) G.game.owner.start(e.kind, v, +e.t0); }
    setBossView(o.boss);
  }
  function setSrvOw(ch) { G.ow = cleanSrvOw(Object.assign({}, G.ow, ch)); G.wxEff = null; Net.toAll({ t: 'ow', ow: G.ow }); renderAdmin(); }
  // weather in an area: the smallest area you're in
  function zoneWx() { let best = null; for (const z of G.ow.wz) { const d = Math.hypot(G.body.p[0] - z.x, G.body.p[2] - z.z); if (d < z.r && (!best || z.r < best.r)) best = z; } return best ? best.m : null; }
  function owSet(p, ch) { p.ow = cleanOw(Object.assign({}, p.ow || {}, ch), p.admin); Net.toAll({ t: 'roster', roster: roster() }); renderPeople(); renderAdmin(); }
  // the island you're on (for weather on one island)
  function isleHere() {
    if (!G || G.game.cave || G.game.realm || typeof landAt !== 'function') return null;
    const th = G.game.T.theme || (typeof VOLCANO !== 'undefined' && VOLCANO.on ? 'berekor' : null), I = th && landAt(th, G.body.p[0], G.body.p[2]);
    return I ? { key: th + ':' + I.id, name: I.name } : null;
  }
  // the boss: the keeper moves it and keeps its health; everyone else just shows it
  const bossPub = () => { const B = G.boss; return { type: B.type, name: B.name, p: B.p.map(v => +v.toFixed(2)), hp: B.hp, max: B.max, yaw: +B.yaw.toFixed(2), s: B.s }; };
  function setBossView(b) {
    const S = G.game.owner;
    if (!b || typeof b !== 'object' || !CREATURES[b.type]) { S.boss = null; return; }
    const v = vec(b.p); if (!okVec(v)) return;
    const hp = num(b.hp, 0, 10000), max = num(b.max, 1, 10000);
    if (!S.boss || S.boss.type !== b.type) S.boss = { type: b.type, p: [...v], walk: 0, hitT: 0 };
    const was = S.boss.hp;
    Object.assign(S.boss, { name: cleanText(b.name).slice(0, 30) || CREATURES[b.type].name, tp: v, hp: hp ?? 1, max: max ?? 1, yaw: num(b.yaw, -10, 10) || 0, s: num(b.s, 2, 12) || 7 });
    if (was != null && hp < was) S.boss.hitT = 0.15;
  }
  function bossStep(dt, now) {
    const B = G.boss; if (!B) return;
    let tgt = null, best = 220;
    for (const q of G.players.values()) { if (q.ow && q.ow.inv) continue; const d = Math.hypot(q.tp[0] - B.p[0], q.tp[2] - B.p[2]); if (d < best) { best = d; tgt = q; } }
    if (tgt && best > B.s * 0.5) { const dx = tgt.tp[0] - B.p[0], dz = tgt.tp[2] - B.p[2], d = Math.hypot(dx, dz) || 1; B.p[0] += dx / d * 4.2 * dt; B.p[2] += dz / d * 4.2 * dt; B.yaw = Math.atan2(dz, dx); }
    B.p[1] = Math.max(G.game.T.ground(B.p[0], B.p[2]), SEA);
    // a stomp every few seconds throws everyone close by into the air
    if (tgt && best < B.s * 2.2 && now - (B.stomp || 0) > 3200) {
      B.stomp = now; G.game.shake = 0.6;
      for (const q of G.players.values()) { const dx = q.tp[0] - B.p[0], dz = q.tp[2] - B.p[2], d = Math.hypot(dx, dz) || 1; if (d < B.s * 2.6) { const msg = { t: 'launch', v: 13, h: [dx / d * 16, 0, dz / d * 16], why: 'boss' }; if (q === G.me) guestGot(msg, true); else Net.toOne(q.id, msg); } }
    }
    if (now - (B.sent || 0) > 150) { B.sent = now; const b = bossPub(); setBossView(b); Net.toAll({ t: 'boss', b }); }
  }
  function bossHit(p) {
    const B = G.boss; if (!B || !allow(p.id, 'bh', 2, 900)) return;
    if (Math.hypot(p.tp[0] - B.p[0], p.tp[2] - B.p[2]) > B.s * 2 + 6 || Math.abs(p.tp[1] - B.p[1] - B.s * 0.7) > B.s * 2 + 6) return;
    B.hp = Math.max(0, B.hp - 1); B.hits.set(p.id, (B.hits.get(p.id) || 0) + 1);
    if (B.hp > 0) { const b = bossPub(); setBossView(b); Net.toAll({ t: 'boss', b }); return; }
    // beaten: everyone who hit it gets coins
    for (const [id, n] of B.hits) { const q = G.players.get(id); if (!q) continue; const msg = { t: 'give', coins: Math.min(400, 40 + n * 12) }; if (q === G.me) guestGot(msg, true); else Net.toOne(id, msg); }
    const text = 'The boss ' + B.name + ' was beaten! Everyone who fought it got coins.'; announce(text); Net.toAll({ t: 'announce', text });
    G.boss = null; setBossView(null); Net.toAll({ t: 'boss', b: null });
  }
  // rolling into the boss hits it (on every screen, for that screen's own ball)
  function bossTouch(b) {
    const B = G.game.owner.boss; if (!B || !G.myId && G.role === 'guest') return;
    // the boss's body is a standing cylinder: wide as the creature, from its feet to above its head
    const R = B.s * 0.8 + b.r, dx = b.p[0] - B.p[0], dz = b.p[2] - B.p[2], d = Math.hypot(dx, dz);
    if (d > R || b.p[1] < B.p[1] - 1 || b.p[1] > B.p[1] + B.s * 1.5 + b.r) return;
    const ux = d > 0.01 ? dx / d : Math.cos(B.yaw + Math.PI), uz = d > 0.01 ? dz / d : Math.sin(B.yaw + Math.PI);
    const sp = Math.hypot(b.v[0], b.v[2]);
    b.p = [B.p[0] + ux * (R + 0.05), b.p[1], B.p[2] + uz * (R + 0.05)];
    b.v = [ux * 15, 7, uz * 15]; b.grounded = false;
    if (sp > 4.5 && performance.now() - (G.bossCool || 0) > 600) { G.bossCool = performance.now(); Sound.play('boost'); G.game.fx.burst([b.p[0], b.p[1], b.p[2]], 24, { cols: ['#ffffff', '#ff8a5a'], speed: 6, life: 0.6, size: 0.25, shrink: true }); if (G.role === 'guest') Net.toKeeper({ t: 'bossHit' }); else bossHit(G.me); }
  }
  function ownerFrame(dt, now, b, m) {
    if (!G.game.cave && !G.game.realm && !G.spec) bossTouch(b);
    if (G.role !== 'guest') { bossStep(dt, now); if (G.ow.tf != null) G.dayStart = performance.now() - G.ow.tf * DAY_MS; }
    G.game.owner.update(dt, m, worldT());
    // weather: the island's own, or the world's
    if (now - (G.isleAt || 0) > 500) { G.isleAt = now; G.isle = isleHere(); }
    const eff = (G.isle && G.ow.isle[G.isle.key]) || zoneWx() || G.wx;
    if (eff !== G.wxEff) { G.wxEff = eff; G.game.setWeather(WX[eff] ?? null); G.game.wxHere = eff === 'auto' ? null : eff; }
    // the countdown everyone sees
    const cd = $('owCd'), left = G.ow.cd ? G.ow.cd.end - worldT() : -1;
    if (left > 0) { const t = (G.ow.cd.t ? G.ow.cd.t + '  ' : '') + Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0'); if (cd.textContent !== t) cd.textContent = t; cd.classList.remove('hidden'); }
    else if (G.ow.cd && left > -3) { if (cd.textContent !== (G.ow.cd.t ? G.ow.cd.t + '  ' : '') + 'GO!') cd.textContent = (G.ow.cd.t ? G.ow.cd.t + '  ' : '') + 'GO!'; cd.classList.remove('hidden'); }
    else cd.classList.add('hidden');
    // watching someone: your ball waits, hidden, right behind them
    const sp = G.spec && G.players.get(G.spec);
    if (G.spec && (!sp || !m.admin)) stopSpec();
    else if (sp) { b.p = [sp.p[0], sp.p[1] + 0.2, sp.p[2]]; b.v = [0, 0, 0]; m.specHide = true; }
  }
  function startSpec(id) { if (!G.me.admin || !G.players.get(id)) return; if (!G.spec) G.specBack = { p: [...G.body.p], inv: !!(G.me.ow && G.me.ow.inv), fly: !!G.me.fly }; G.spec = id; G.me.fly = true; if (!(G.me.ow && G.me.ow.inv)) runAdmin({ cmd: 'me', inv: true }); showToast('Watching ' + G.players.get(id).name + '. Nobody can see you. Press Stop watching to come back', 3000); renderAdmin(); }
  function stopSpec() { const bk = G.specBack; G.spec = null; G.me.specHide = false; if (bk) { G.body.p = bk.p; G.body.v = [0, 0, 0]; G.me.fly = bk.fly; if (!bk.inv && G.me.admin) runAdmin({ cmd: 'me', inv: false }); } G.specBack = null; renderAdmin(); }
  function adminCommand(admin, o) {
    if (typeof o === 'string') o = parseCommand(o);
    if (!o || typeof o !== 'object') return;
    const reply = t => { if (admin === G.me) sys(t); else Net.toOne(admin.id, { t: 'sys', text: t }); };
    const tell = (p, msg) => { if (p === G.me) guestGot(msg, true); else Net.toOne(p.id, msg); };
    const both = text => { sys(text); Net.toAll({ t: 'sys', text }); };
    const needsTarget = ['kick', 'ban', 'mute', 'unmute', 'tp', 'bring', 'freeze', 'thaw', 'say', 'size', 'speed', 'launch', 'give', 'dban', 'rewind', 'givename'];
    const p = G.players.get(o.target);
    if (needsTarget.includes(o.cmd) && !p) { reply('No player called "' + (o.who || '?') + '"'); return; }
    const text = cleanText(o.text);
    switch (o.cmd) {
      case 'help': reply('Admin: /announce text · /say name text · /kick name · /ban name · /unban name · /mute name · /unmute name · /freeze name · /thaw name · /tp name · /bring name · /bringall · /day · /night · /clearchat · /players · /spawn coin 10 · /weather storm · /lightning'); break;
      case 'announce': if (text) { announce(text); Net.toAll({ t: 'announce', text }); } break;
      case 'say': if (text) { say(p, text); Net.toAll({ t: 'chat', id: p.id, text }); } break;
      case 'kick': case 'ban': {
        if (p.admin) { reply('You can\'t remove an admin.'); break; }
        const key = p.name.toLowerCase();
        if (o.cmd === 'ban') { G.bans.add(key); G.dirty = true; Net.toAll({ t: 'bans', list: [...G.bans] }); }
        else G.kicked.set(key, Date.now() + 10 * 60 * 1000);
        if (p !== G.me) { Net.toOne(p.id, { t: o.cmd === 'ban' ? 'banned' : 'kicked' }); Net.drop(p.id); G.players.delete(p.id); Net.toAll({ t: 'bye', id: p.id }); }
        renderPeople(); both(p.name + (o.cmd === 'ban' ? ' was banned' : ' was kicked') + ' by the admin'); break; }
      case 'unban': { const k = typeof o.text === 'string' && G.bans.has(o.text) ? o.text : text.toLowerCase(); if (G.bans.delete(k)) { G.dirty = true; Net.toAll({ t: 'bans', list: [...G.bans] }); reply(text + ' is not banned anymore'); renderAdmin(); } else reply(text + ' was not banned'); break; }
      case 'mute': if (p.admin) break; G.muted.add(p.name.toLowerCase()); tell(p, { t: 'sys', text: 'The admin muted you.' }); reply(p.name + ' is muted'); break;
      case 'unmute': G.muted.delete(p.name.toLowerCase()); tell(p, { t: 'sys', text: 'You can chat again.' }); reply(p.name + ' can chat again'); break;
      case 'freeze': if (p.admin) break; tell(p, { t: 'freeze', on: true }); reply(p.name + ' is frozen'); break;
      case 'thaw': tell(p, { t: 'freeze', on: false }); reply(p.name + ' can move again'); break;
      case 'tp': tell(admin, { t: 'tp', p: [p.tp[0], p.tp[1] + 1.5, p.tp[2]] }); break;
      case 'bring': if (p !== admin) tell(p, { t: 'tp', p: [admin.tp[0], admin.tp[1] + 1.5, admin.tp[2]] }); break;
      case 'day': G.dayStart = performance.now(); if (G.ow.tf != null) setSrvOw({ tf: 0 }); both('The admin made it day'); break;
      case 'night': G.dayStart = performance.now() - DAY_MS * 0.5; if (G.ow.tf != null) setSrvOw({ tf: 0.5 }); both('The admin made it night'); break;
      case 'clearchat': $('chatLog').textContent = ''; Net.toAll({ t: 'clearchat' }); both('The admin cleared the chat'); break;
      case 'players': reply([...G.players.values()].map(x => x.name).join(', ')); break;
      case 'spawn': { // drop coins or items around the admin for anyone to pick up
        const type = ITEMS[o.type] && o.type !== 'trophy' ? o.type : 'coin', n = Math.max(1, Math.floor(+o.n) || 1), add = [], spread = 4 + Math.sqrt(n) * 1.2;
        // o.r = the owner's spread in metres (0 = all on one spot 2.5 m away); no o.r = the normal spread
        const r = o.r == null || o.r === '' || !isFinite(+o.r) ? null : Math.max(0, Math.min(500, +o.r)), ca = Math.random() * 6.283, cx = admin.tp[0] + Math.cos(ca) * 2.5, cz = admin.tp[2] + Math.sin(ca) * 2.5;
        for (let k = 0; k < n; k++) {
          const a = Math.random() * 6.283, d = r != null ? Math.sqrt(Math.random()) * r : n > 1 ? 1.5 + Math.sqrt(Math.random()) * spread : 2.5, x = (r != null ? cx : admin.tp[0]) + Math.cos(a) * d, z = (r != null ? cz : admin.tp[2]) + Math.sin(a) * d;
          const g = G.game.realm ? admin.tp[1] - 0.4 : G.game.cave ? G.game.cave.floor(x, z) : Math.max(G.game.T.ground(x, z), SEA);
          const it = { id: 'drop:' + Date.now().toString(36) + ':' + k.toString(36) + ':' + Math.floor(Math.random() * 1e6).toString(36), type, p: [+x.toFixed(2), +(g + 0.6).toFixed(2), +z.toFixed(2)] };
          G.drops.set(it.id, it); add.push(it);
        }
        syncDrops(); for (let i = 0; i < add.length; i += 500) Net.toAll({ t: 'drop', add: add.slice(i, i + 500) }); reply('Spawned ' + add.length + ' × ' + ITEMS[type].name); break; }
      case 'weather': { const mode = ['auto', 'clear', 'cloudy', 'rain', 'storm'].includes(o.mode) ? o.mode : 'auto'; setWeather(mode); Net.toAll({ t: 'wx', mode });
        // the weather follows every player (rain and storm clouds stay over them), see game.wxHere
        both('The admin made the weather ' + (mode === 'auto' ? 'normal again' : mode)); break; }
      case 'clouds': { // put real clouds of one kind in the sky around the admin
        const kind = CLOUD_KINDS[o.kind] ? o.kind : 'cumulus', n = Math.max(1, Math.floor(+o.n) || 1), at = admin.tp, H = { supercell: 200, cumulus: 340, congestus: 300, cb: 230, stratus: 280, strato: 330, alto: 700, cirrus: 1100, nimbo: 240, lens: 480 }, add = [];
        for (let k = 0; k < n; k++) { const a = Math.random() * 6.283, d = 120 + Math.random() * (380 + Math.sqrt(n) * 60); add.push({ kind, v: Math.floor(Math.random() * 3), x: Math.round(at[0] + Math.cos(a) * d), y: H[kind] + Math.round(Math.random() * 40), z: Math.round(at[2] + Math.sin(a) * d), s: +(0.9 + Math.random() * 0.5).toFixed(2), rot: +(Math.random() * 6.283).toFixed(2), ph: Math.round(Math.random() * 100) }); }
        G.game.addClouds(add); for (let i = 0; i < add.length; i += 300) Net.toAll({ t: 'clouds', add: add.slice(i, i + 300) }); reply('Spawned ' + n + ' ' + CLOUD_KINDS[kind] + (n > 1 ? ' clouds' : ' cloud')); break; }
      case 'size': if (p && OWNER_SIZES[o.v]) { owSet(p, { sz: o.v }); reply(p.name + ' is ' + OWNER_SIZES[o.v][0].toLowerCase() + ' now'); } break;
      case 'speed': if (p && OWNER_SPEEDS[o.v]) { owSet(p, { sp: o.v }); reply(p.name + ' is ' + OWNER_SPEEDS[o.v][0].toLowerCase() + ' now'); } break;
      case 'launch': if (p) tell(p, { t: 'launch', v: 45 }); break;
      case 'launchall': for (const q of G.players.values()) if (q !== admin) tell(q, { t: 'launch', v: 45 }); reply('Everyone is flying!'); break;
      case 'give': { if (!p) break; const n = Math.max(0, Math.min(100000, o.coins | 0)), item = ITEMS[o.item] && o.item !== 'trophy' ? o.item : null; if (!n && !item) break; tell(p, { t: 'give', coins: n, item, n: o.n | 0 }); reply('Gave ' + p.name + ' ' + (n ? n + ' coins' : (Math.max(1, Math.min(20, o.n | 0 || 1))) + ' × ' + ITEMS[item].name)); break; }
      case 'givename': {
        const fp = p === G.me ? idKey && idKey.fp : p.idOk && p.fp;
        if (!fp) { reply('Still checking ' + p.name + '\'s phone. Try again in a few seconds.'); break; }
        const name = cleanName(o.name) || cleanName(p.wantName);
        if (!name || isRandomName(name) || reservedName(name)) { reply('Type the name to give ' + p.name + '.'); break; }
        if (admin === G.me) signName(name, fp); else Net.toOne(admin.id, { t: 'namefp', name, fp });
        break;
      }
      case 'giveall': { const n = Math.max(0, Math.min(100000, o.coins | 0)), hat = HATS[o.hat] && !ownerOnly('hat', o.hat) && o.hat !== 'none' ? o.hat : null; if (!n && !hat) break; for (const q of G.players.values()) if (q !== admin) tell(q, { t: 'give', coins: n, hat }); both('The owner gave everyone ' + (n ? n + ' coins' : 'the ' + HATS[hat].name) + '!'); break; }
      case 'dban': { if (!p || p.admin) break; if (!p.fp) { reply('Could not read ' + p.name + '\'s device. Use Ban instead.'); break; } G.bans.add('dev:' + p.fp + ':' + p.name); G.bans.add(p.name.toLowerCase()); G.dirty = true; Net.toAll({ t: 'bans', list: [...G.bans] });
        if (p !== G.me) { Net.toOne(p.id, { t: 'banned' }); Net.drop(p.id); G.players.delete(p.id); Net.toAll({ t: 'bye', id: p.id }); } renderPeople(); both(p.name + ' was banned by the admin'); break; }
      case 'rewind': { if (!p) break; const n = p.name.toLowerCase(), since = Date.now() - 5 * 60 * 1000, mine = G.bhist.filter(h => h.n === n && h.t > since); let k = 0;
        for (let i = mine.length - 1; i >= 0; i--) { const h = mine[i]; applyBlock(h.x, h.y, h.z, h.w[0], h.w[1]); Net.toAll({ t: 'block', x: h.x, y: h.y, z: h.z, k: h.w[0], r: h.w[1] }); k++; }
        G.bhist = G.bhist.filter(h => !mine.includes(h)); reply(k ? 'Undid ' + k + ' of ' + p.name + '\'s builds from the last 5 minutes' : p.name + ' built nothing in the last 5 minutes'); break; }
      case 'me': { // the owner's own looks: invisible, title, creature, gold chat
        const ch = {}; if ('inv' in o) ch.inv = !!o.inv; if ('gold' in o) ch.gold = !!o.gold; if (typeof o.ti === 'string') ch.ti = cleanText(o.ti).slice(0, 24); if (OWNER_TITLE_COLS.includes(o.tc)) ch.tc = o.tc; if (typeof o.mo === 'string') ch.mo = CREATURES[o.mo] ? o.mo : '';
        owSet(admin, ch); break; }
      case 'grav': if (OWNER_GRAVS[o.v]) { setSrvOw({ grav: o.v }); both('The owner set gravity to ' + OWNER_GRAVS[o.v][0].toLowerCase()); } break;
      case 'freezetime': { const on = !!o.on; setSrvOw({ tf: on ? dayPhase() : null }); both(on ? 'The owner froze time' : 'Time moves again'); break; }
      case 'lock': setSrvOw({ lock: !!o.on }); reply(o.on ? 'Server locked: nobody new can join' : 'Server open again'); break;
      case 'countdown': { const sec = Math.max(0, Math.min(3600, o.sec | 0)); setSrvOw({ cd: sec ? { end: worldT() + sec, t: cleanText(o.text).slice(0, 40) } : null }); break; }
      case 'islewx': { const key = typeof o.key === 'string' ? o.key.slice(0, 60) : '', isle = Object.assign({}, G.ow.isle); if (!key) break; if (['clear', 'cloudy', 'rain', 'storm'].includes(o.mode)) isle[key] = o.mode; else delete isle[key]; setSrvOw({ isle }); break; }
      case 'islereset': setSrvOw({ isle: {}, wz: [] }); reply('Every island and area has the normal weather again'); break;
      case 'wzset': { if (![o.x, o.z, o.r].every(v => typeof v === 'number' && isFinite(v))) break; const L = G.ow.wz.filter(z => Math.hypot(z.x - o.x, z.z - o.z) > Math.max(z.r, o.r) * 0.5);
        if (OWNER_WX.includes(o.m)) L.push({ x: o.x, z: o.z, r: o.r, m: o.m }); setSrvOw({ wz: L.slice(-40) }); break; }
      case 'wzclear': { if (![o.x, o.z].every(v => typeof v === 'number' && isFinite(v))) break; setSrvOw({ wz: G.ow.wz.filter(z => Math.hypot(z.x - o.x, z.z - o.z) > z.r) }); break; }
      case 'event': { if (!OWNER_EVENTS[o.kind]) break; const at = admin.tp.map(v => +v.toFixed(1)), t0 = worldT();
        if (o.stop) { G.game.owner.stop(o.kind); Net.toAll({ t: 'oev', kind: o.kind, stop: 1 }); break; }
        if (o.kind === 'photo') { // everyone else lines up in rows in front of the owner's camera, facing it
          const yaw = isFinite(o.yaw) ? +o.yaw : 0, f = [-Math.sin(yaw), -Math.cos(yaw)], sd = [f[1], -f[0]], L = [...G.players.values()].filter(q => q !== admin);
          L.forEach((q, i) => { const row = Math.floor(i / 7), inRow = Math.min(7, L.length - row * 7), col = i % 7 - (inRow - 1) / 2, d = 3.5 + row * 2, x = admin.tp[0] + f[0] * d + sd[0] * col * 1.6, z = admin.tp[2] + f[1] * d + sd[1] * col * 1.6;
            tell(q, { t: 'tp', p: [+x.toFixed(2), +(Math.max(G.game.T.ground(x, z), SEA) + 1.2 + row * 0.4).toFixed(2), +z.toFixed(2)] }); });
        }
        G.game.owner.start(o.kind, at, t0); Net.toAll({ t: 'oev', kind: o.kind, at, t0 });
        if (o.kind === 'aurora') { G.dayStart = performance.now() - DAY_MS * 0.5; if (G.ow.tf != null) setSrvOw({ tf: 0.5 }); }
        if (o.kind === 'storm') { setWeather('storm'); Net.toAll({ t: 'wx', mode: 'storm' }); }
        if (o.kind === 'here') both('Outernautica, the owner, is here!'); else if (o.kind === 'photo') both('The owner is taking a group photo! Everyone gets a signed copy');
        else { const nm = OWNER_EVENTS[o.kind][0].toLowerCase(); both('The owner started ' + (/^[aeiou]/.test(nm) ? 'an ' : 'a ') + nm + '!'); } break; }
      case 'boss': {
        if (o.stop) { if (G.boss) { G.boss = null; setBossView(null); Net.toAll({ t: 'boss', b: null }); reply('The boss is gone'); } break; }
        const type = ownerCreatures().includes(o.type) ? o.type : 'deer', n = G.players.size, a = Math.random() * 6.283, x = admin.tp[0] + Math.cos(a) * 25, z = admin.tp[2] + Math.sin(a) * 25;
        G.boss = { type, name: 'Giant ' + CREATURES[type].name, p: [x, Math.max(G.game.T.ground(x, z), SEA), z], hp: 25 + n * 15, max: 25 + n * 15, yaw: 0, s: 7, hits: new Map() };
        const b = bossPub(); setBossView(b); Net.toAll({ t: 'boss', b });
        const text = 'A boss appeared: ' + G.boss.name + '! Roll into it fast to hit it. Everyone who helps gets coins.'; announce(text); Net.toAll({ t: 'announce', text }); break; }
      case 'grab': case 'cleararea': { // pick up (or delete) every block near the owner
        const R = Math.max(2, Math.min(16, o.r | 0 || 6)), c = admin.tp.map(Math.floor), got = [];
        for (const [k, part] of G.B.parts) { const [x, y, z] = unkey(k); if (Math.hypot(x - c[0], y - c[1], z - c[2]) <= R) got.push([x, y, z, part.id, part.rot | 0]); if (got.length >= 800) break; }
        for (const [x, y, z] of got) keepBlock(admin, x, y, z, 0, 0);
        if (o.cmd === 'grab') { admin.clip = got.map(([x, y, z, id, r]) => [x - c[0], y - c[1], z - c[2], id, r]); reply(got.length ? 'Picked up ' + got.length + ' blocks. Go somewhere and press Put them here' : 'No builds near you'); }
        else reply(got.length ? 'Deleted ' + got.length + ' blocks near you' : 'No builds near you');
        break; }
      case 'drop': { const clip = admin.clip; if (!clip || !clip.length) { reply('Pick up some builds first'); break; } const c = admin.tp.map(Math.floor);
        for (const [dx, dy, dz, id, r] of clip) keepBlock(admin, c[0] + dx, c[1] + dy, c[2] + dz, id, r);
        reply('Put ' + clip.length + ' blocks here'); admin.clip = null; break; }
      case 'flash': G.game.flash = 1; setTimeout(() => Sound.play('thunder'), 500); Net.toAll({ t: 'flash' }); break;
      case 'bringall': for (const q of G.players.values()) if (q !== admin) tell(q, { t: 'tp', p: [admin.tp[0] + (Math.random() - 0.5) * 4, admin.tp[1] + 1.5, admin.tp[2] + (Math.random() - 0.5) * 4] }); reply('Everyone is here!'); break;
      default: reply('Unknown command. Type /help');
    }
  }
  // ---------- storm chase minigame ----------
  function startChase(now) {
    G.chase = new StormChase(G.game, now); G.nail = false; $('nailBtn').classList.remove('hidden');
    showToast('Storm chase! A supercell is building. Find the tornado, get close, and press N (or the nail) inside it to intercept', 5200);
    banner('Storm chase', 'Chase the tornado!'); Sound.play('quest'); prog.add('chases'); questCheck();
  }
  function endChase() {
    const C = G.chase; if (!C) return;
    const coins = Math.round(C.score / 8);
    prog.give(coins); if (C.intercepted) prog.add('intercepts'); questCheck(); prog.save();
    showToast('Chase over! ' + Math.floor(C.score) + ' points' + (C.intercepted ? ' · intercept at ' + Math.round(C.best) + ' km/h' : '') + ' · +' + coinsX(coins) + ' coins', 5000);
    const L = G.game.extraClouds; if (L) { const i = L.indexOf(C.cloud); if (i >= 0) L.splice(i, 1); }
    G.chase = null; G.nail = false; G.chaseCool = performance.now() + 5000; G.game.shake = 0; $('nailBtn').classList.add('hidden'); $('nailBtn').classList.remove('on');
  }
  // ---------- sky race, fishing pier, game arena ----------
  const SKY_FAST = 45;
  const gameUI = {
    toast: (t, ms) => showToast(t, ms), banner: (a, b, c) => banner(a, b, c),
    finish: (t, coins, kind, time) => { showToast(t, 5000); prog.give(coins); if (kind === 'sky') { prog.add('skyraces'); if (time < SKY_FAST) prog.add('skyFast'); } questCheck(); prog.save(); Sound.play('quest'); },
    fishBar: st => {
      const el = $('fishBar'); if (!st) { el.classList.add('hidden'); return; }
      el.classList.remove('hidden');
      if (el.dataset.col !== st.col) { el.dataset.col = st.col; el.querySelector('.fbFish').innerHTML = fishIconSvg(st.col); }
      el.querySelector('.fbZone').style.left = (st.zp * 100) + '%'; el.querySelector('.fbZone').style.width = (st.zw * 100) + '%';
      el.querySelector('.fbZone').classList.toggle('on', st.inZ);
      el.querySelector('.fbFish').style.left = (st.fp * 100) + '%'; el.querySelector('.fbProg i').style.width = (st.prog * 100) + '%';
    },
    caught: (id, f, cm, rar) => {
      const isNew = prog.mark('fishSeen', id), big = rar ? Math.round(rar.coins * (0.8 + 0.4 * (cm - f.cm[0]) / Math.max(1, f.cm[1] - f.cm[0]))) : 1, coins = big + (isNew && rar ? 10 : 0);
      prog.give(coins); if (rar) { prog.add('fish'); if (f.rar === 3) prog.add('legendFish'); } prog.max('fishKinds', prog.count('fishSeen') - (prog.has('fishSeen', 'boot') ? 1 : 0));
      const rec = prog.stats['fishBest_' + id] || 0; if (cm > rec) prog.max('fishBest_' + id, cm);
      questCheck(); prog.save(); Sound.play(rar && f.rar >= 2 ? 'quest' : 'chest');
      banner(rar ? rar.n + (isNew ? ' · new fish!' : '') : 'Junk', f.name + ' · ' + cm + ' cm', '+' + coins + (coins === 1 ? ' coin' : ' coins') + (rec && cm > rec ? ' · your biggest one yet!' : '') + ' · ' + (prog.count('fishSeen') - (prog.has('fishSeen', 'boot') ? 1 : 0)) + '/10 kinds caught', 3600);
    },
  };
  const hostIO = {
    pos: id => { const p = G.players.get(id); return p ? p.tp : null; }, alive: id => G.players.has(id),
    tp: (id, p) => { if (id === G.myId) { G.body.p = [...p]; G.body.v = [0, 0, 0]; } else Net.toOne(id, { t: 'tp', p: p.map(v => +v.toFixed(2)) }); },
  };
  function mgClear() { G.mg = null; G.mgBots.clear(); $('blind').classList.add('hidden'); }
  function mgRecv(s) {
    if (!G || !s || typeof s !== 'object') return;
    if (s.note) { showToast(cleanText(String(s.note)), 2600); return; }
    if (s.ph === 'gone') { mgClear(); return; }
    if (!Array.isArray(s.ids) || !Array.isArray(s.it)) return;
    G.mg = s; G.mgAt = performance.now();
    const seen = new Set();
    for (const r of Array.isArray(s.bots) ? s.bots.slice(0, 8) : []) {
      if (!Array.isArray(r) || r.length < 9) continue; const id = String(r[0]).slice(0, 12), tp = vec([r[6], r[7], r[8]]); if (!okVec(tp)) continue; seen.add(id);
      let o = G.mgBots.get(id); if (!o) { o = { id, bot: true, p: [...tp], R: [1, 0, 0, 0, 1, 0, 0, 0, 1], r: 0.45, trail: 'none', og: [], devType: 'bot' }; G.mgBots.set(id, o); }
      Object.assign(o, { name: cleanName(String(r[1])), skin: SKINS[r[2]] ? r[2] : 'plain', color: COLORS.includes(r[3]) ? r[3] : '#5aa9ff', color2: COLORS.includes(r[4]) ? r[4] : '#5aa9ff', hat: HATS[r[5]] && !ownerOnly('hat', r[5]) ? r[5] : 'none', tp });
      if (G.role !== 'guest') o.p = [...tp];
    }
    for (const id of [...G.mgBots.keys()]) if (!seen.has(id)) G.mgBots.delete(id);
    const mine = s.ids.includes(G.myId), near = Math.hypot(G.body.p[0] - ARENA.x, G.body.p[2] - ARENA.z) < 140;
    if (Array.isArray(s.ev) && s.ev[0] !== G.mgEv) { G.mgEv = s.ev[0]; if ((mine || near) && s.ev[1]) showToast(cleanText(String(s.ev[1])), 2600); }
    if (s.ph === 'end' && s.res && mine && G.mgPaid !== s.rid) { const r = s.res[G.myId]; if (Array.isArray(r)) { G.mgPaid = s.rid; const coins = Math.max(0, Math.min(60, r[0] | 0)); prog.give(coins); prog.add('arenaRounds'); if (r[2]) prog.add(s.k === 'tag' ? 'tagWins' : 'hideWins'); questCheck(); prog.save(); banner(s.k === 'tag' ? 'Tag' : 'Hide and seek', r[2] ? 'You win!' : 'Round over', cleanText(String(r[1])), 5000); Sound.play(r[2] ? 'quest' : 'coin'); } }
  }
  function arenaStep(now, dt) {
    if (!G.game.arena) return;
    const A = G.game.arena, b = G.body, pad = A.padAt(b.p), mg = G.mg;
    if (pad && now > (G.mgJoin || 0) && !(mg && mg.ids.includes(G.myId) && mg.ph !== 'end')) { G.mgJoin = now + 2000; if (G.role === 'guest') Net.toKeeper({ t: 'mg', a: 'join', k: pad }); else { const r = A.hostJoin(G.myId, pad, G.me.name); if (r) showToast(r, 2600); } }
    if (G.role !== 'guest') { const s = A.hostTick(dt, now, hostIO); if (s) { if (now - (G.mgSent || 0) > 100 || s.ph === 'gone') { G.mgSent = now; Net.toAll({ t: 'mg', s }); } mgRecv(s); } }
    if (G.mg && now - G.mgAt > 3000) mgClear();
    const a = 1 - Math.pow(0.0008, dt);
    for (const o of G.mgBots.values()) { const ox = o.p[0], oz = o.p[2]; if (G.role === 'guest') for (let i = 0; i < 3; i++) o.p[i] += (o.tp[i] - o.p[i]) * a; G.game.rollBy(o, o.p[0] - (o._rx ?? ox), o.p[2] - (o._rz ?? oz), 0.45); o._rx = o.p[0]; o._rz = o.p[2]; }
    // who is it, who is seeking, and hide the hiders' names from the seekers
    const s = G.mg, live = s && s.ph !== 'lobby' && s.ph !== 'end', seeker = live && s.k === 'hide' && s.it.includes(G.myId);
    for (const p of [...G.players.values(), ...G.mgBots.values()]) {
      const inR = live && s.ids.includes(p.id); p.it = !!(inR && s.it.includes(p.id)); p.seek = !!(s && s.k === 'hide');
      p.badge = p.it ? (s.k === 'tag' ? { t: 'It!', c: '#e8343a' } : { t: 'Seeker', c: '#c8901a' }) : null; p.hideLabel = !!(seeker && inR && !p.it && p !== G.me);
    }
    const blind = !!(s && s.k === 'hide' && s.ph === 'hide' && s.it.includes(G.myId));
    $('blind').classList.toggle('hidden', !blind); if (blind) $('blind').querySelector('span').textContent = s.left + '';
    return blind;
  }
  function mgChip() {
    const s = G.mg; if (!s || !s.ids.includes(G.myId)) return '';
    const iAm = s.it.includes(G.myId), t = Math.floor(s.left / 60) + ':' + String(s.left % 60).padStart(2, '0'), names = s.it.map(id => (s.names && s.names[id]) || 'someone').join(', ');
    if (s.ph === 'lobby') return (s.k === 'tag' ? 'Tag' : 'Hide and seek') + ' · starting in ' + s.left + ' s · ' + s.ids.length + ' joined (bots fill the rest)';
    if (s.ph === 'end') return 'Round over';
    if (s.k === 'tag') return iAm ? 'Tag · you are it! Roll into someone · ' + t : 'Tag · run! ' + names + (s.it.length > 1 ? ' are' : ' is') + ' it · ' + t;
    if (s.ph === 'hide') return iAm ? 'Hide and seek · counting… ' + s.left : 'Hide and seek · hide! The seeker comes out in ' + s.left + ' s';
    const left = s.ids.filter(id => !s.it.includes(id)).length;
    return iAm ? 'Hide and seek · find them! ' + left + ' still hiding · ' + t : 'Hide and seek · stay hidden! ' + left + ' still hiding · ' + t;
  }
  const parkUI = {
    toast: (t, ms) => showToast(t, ms), banner: (a, b, c) => banner(a, b, c),
    finish: (t, coins, kind) => { prog.give(coins); prog.add({ golf: 'golfs', bowl: 'bowls', hunt: 'hunts' }[kind]); if (kind === 'hunt') { const n = openedChest('hunt:' + Date.now(), true); if (n && n <= 5) t += ' · Chests ' + n + ' of 5'; } showToast(t, 5000); questCheck(); prog.save(); Sound.play('quest'); },
    goal: () => { prog.add('goals'); questCheck(); },
  };
  function toggleNail() {
    if (!G || !G.chase) return;
    G.nail = !G.nail; $('nailBtn').classList.toggle('on', G.nail);
    showToast(G.nail ? 'Nail down: you are stuck to the ground' : 'Nail up: you can roll again', 1200);
  }
  function syncDrops() { if (G) G.game.drops = [...G.drops.values()]; }
  const WX = { auto: null, clear: 0.15, cloudy: 0.58, rain: 0.75, storm: 0.92 };
  function setWeather(mode) { if (!G) return; G.wx = WX[mode] !== undefined ? mode : 'auto'; G.wxEff = null; if ($('adminPanel') && !$('adminPanel').classList.contains('hidden')) renderAdmin(); }
  // teleport the admin: to a place, or to the nearest spot of a kind of land
  function teleportTo(where) {
    const T = G.game.T, me = G.body.p; let p = null;
    if (where === 'plaza') p = [0, SPAWN_H + 2, 8];
    else if (where === 'station') p = [STATION.x - STATION.R - 12, STATION.ground + 2, STATION.z];
    else if (where === 'parkour') p = [44, T.ground(44, 30) + 2, 30];
    else if (where === 'up') p = [me[0], me[1] + 60, me[2]];
    else if (where === 'isles') p = [SKY_ISLES[0][0], SKY_ISLES[0][1] + 2, SKY_ISLES[0][2]];
    else if (REALMS[where]) { const R = G.game.realmGet(where); G.body.p = [...R.start]; G.body.v = [0, 0, 0]; G.game.cave = null; Sound.play('tp'); showToast(R.name + '!', 1200); return; }
    else {
      const b = +where; let best = null;
      for (let r = 60; r < 6000 && !best; r += 70) for (let a = 0; a < 6.283; a += 140 / r) { const x = me[0] + Math.cos(a) * r, z = me[2] + Math.sin(a) * r; if (Math.abs(x) > LIMIT - 50 || Math.abs(z) > LIMIT - 50) continue; const inf = T.info(x, z); if (inf.b === b && inf.h > -1) { best = [x, inf.h + 2, z]; break; } }
      p = best; if (!p) { showToast('Could not find that land nearby', 1500); return; }
    }
    if (p[1] < 0 && where !== 'up') p[1] = Math.max(T.ground(p[0], p[2]), 0) + 2;
    G.body.p = p; G.body.v = [0, 0, 0]; G.game.cave = null; G.body.caveLock = null; Sound.play('tp'); showToast('Teleported!', 900);
  }
  function runAdmin(o) { o = Object.assign({ yaw: +G.game.cam.yaw.toFixed(3) }, o); if (G.role === 'guest') Net.toKeeper({ t: 'adminCmd', o }); else adminCommand(G.me, o); }
  function setFly(on) { G.me.fly = on; G.body.v = [0, 0, 0]; showToast(on ? 'Flying! Jump to go up, Shift or the down button to go down' : 'Back on the ground', 1600); $('downBtn').classList.toggle('hidden', !on || !Device.useTouch); renderAdmin(); }

  let panelPlayer = null; const spawnPick = { type: 'coin', cloud: 'cumulus', n: 5, r: '' };
  $('adminBtn').onclick = () => { $('adminPanel').classList.toggle('hidden'); renderAdmin(); };
  function renderAdmin() {
    const box = $('adminPanel'); if (!G || box.classList.contains('hidden')) return;
    box.textContent = '';
    const head = document.createElement('div'); head.className = 'aHead'; head.innerHTML = icon('star', 18) + '<b>Admin powers</b>';
    const x = document.createElement('button'); x.className = 'iconBtn'; x.innerHTML = icon('close', 18); x.onclick = () => box.classList.add('hidden'); head.appendChild(x);
    box.appendChild(head);
    const btn = (ic, label, fn, on) => { const b = document.createElement('button'); b.className = 'aBtn' + (on ? ' on' : ''); b.innerHTML = icon(ic, 18) + '<span>' + label + '</span>'; b.onclick = fn; return b; };
    const grid = document.createElement('div'); grid.className = 'aGrid';
    grid.append(btn('fly', G.me.fly ? 'Flying' : 'Fly', () => setFly(!G.me.fly), G.me.fly), btn('sun', 'Day', () => runAdmin({ cmd: 'day' })), btn('moon', 'Night', () => runAdmin({ cmd: 'night' })), btn('clear', 'Clear chat', () => runAdmin({ cmd: 'clearchat' })));
    box.appendChild(grid);
    const sec = (ic, title) => { const t = document.createElement('div'); t.className = 'aTitle'; t.innerHTML = icon(ic, 16) + ' ' + title; box.appendChild(t); const g = document.createElement('div'); g.className = 'aGrid'; box.appendChild(g); return g; };
    const tbtn = (label, fn, on) => { const b = document.createElement('button'); b.className = 'aBtn' + (on ? ' on' : ''); b.innerHTML = '<span></span>'; b.firstChild.textContent = label; b.onclick = fn; return b; };
    const ME = G.me.ow || {};
    if (G.spec) { const w = sec('go', 'Watching ' + ((G.players.get(G.spec) || {}).name || '')); w.append(tbtn('Stop watching', stopSpec, true)); }
    // you: invisible, title, creature, gold chat
    const you = sec('star', 'You');
    you.append(tbtn(ME.inv ? 'Invisible' : 'Go invisible', () => runAdmin({ cmd: 'me', inv: !ME.inv }), ME.inv), tbtn('Gold chat', () => runAdmin({ cmd: 'me', gold: !ME.gold }), ME.gold));
    { const r = document.createElement('div'); r.className = 'aRow'; const ti = document.createElement('input'); ti.maxLength = 24; ti.placeholder = 'Title above your name (like Owner)'; ti.value = ME.ti || '';
      r.append(ti, btn('check', 'Set title', () => runAdmin({ cmd: 'me', ti: ti.value }))); box.appendChild(r);
      const tc = sec('star', 'Title colour'); for (const c of OWNER_TITLE_COLS) { const b = tbtn('', () => runAdmin({ cmd: 'me', tc: c }), ME.tc === c); b.style.background = c; b.style.minHeight = '30px'; tc.append(b); } }
    const mo = sec('users', 'Turn into a creature');
    mo.append(tbtn('Ball (normal)', () => runAdmin({ cmd: 'me', mo: '' }), !ME.mo));
    for (const k of ownerCreatures()) mo.append(tbtn(CREATURES[k].name, () => runAdmin({ cmd: 'me', mo: k }), ME.mo === k));
    // the whole server
    const gv = sec('fly', 'Gravity');
    for (const [k, [n]] of Object.entries(OWNER_GRAVS)) gv.append(tbtn(n, () => runAdmin({ cmd: 'grav', v: k }), G.ow.grav === k));
    const sv = sec('clear', 'Server');
    sv.append(tbtn(G.ow.tf != null ? 'Time frozen' : 'Freeze time', () => runAdmin({ cmd: 'freezetime', on: G.ow.tf == null }), G.ow.tf != null),
      tbtn(G.ow.lock ? 'Locked' : 'Lock server', () => runAdmin({ cmd: 'lock', on: !G.ow.lock }), G.ow.lock),
      tbtn('Launch everyone', () => runAdmin({ cmd: 'launchall' })));
    const ev = sec('sun', 'Events for everyone');
    for (const [k, [n]] of Object.entries(OWNER_EVENTS)) { const on = G.game.owner.active(k); ev.append(tbtn(on ? 'Stop ' + n.toLowerCase() : n, () => { runAdmin({ cmd: 'event', kind: k, stop: on }); setTimeout(renderAdmin, 300); }, on)); }
    { const r = document.createElement('div'); r.className = 'aRow'; const cs = document.createElement('input'); cs.type = 'number'; cs.min = 1; cs.max = 3600; cs.placeholder = 'Seconds'; cs.value = G.cdSec || 30; cs.oninput = () => { G.cdSec = cs.value; };
      const ct = document.createElement('input'); ct.maxLength = 40; ct.placeholder = 'Countdown name (like Race)';
      r.append(cs, ct, btn('check', G.ow.cd ? 'Restart' : 'Start countdown', () => runAdmin({ cmd: 'countdown', sec: Math.max(1, Math.min(3600, +cs.value | 0)), text: ct.value })));
      if (G.ow.cd) r.append(btn('close', 'Stop', () => runAdmin({ cmd: 'countdown', sec: 0 }))); box.appendChild(r); }
    const bs = sec('star', G.game.owner.boss ? 'Boss: ' + G.game.owner.boss.name : 'Boss (everyone fights it together)');
    if (G.game.owner.boss) bs.append(tbtn('Remove the boss', () => { runAdmin({ cmd: 'boss', stop: 1 }); setTimeout(renderAdmin, 300); }, true));
    else for (const k of ownerCreatures()) bs.append(tbtn(CREATURES[k].name, () => { runAdmin({ cmd: 'boss', type: k }); setTimeout(renderAdmin, 300); }));
    { const gw = sec('coin', 'Give everyone'); const r = document.createElement('div'); r.className = 'aRow'; const gc = document.createElement('input'); gc.type = 'number'; gc.min = 1; gc.placeholder = 'Coins'; gc.value = 100;
      r.append(gc, btn('coin', 'Give coins', () => runAdmin({ cmd: 'giveall', coins: Math.max(1, +gc.value | 0) }))); box.appendChild(r);
      const hs = sec('star', 'Give everyone a hat'); for (const [k, h] of Object.entries(HATS)) if (k !== 'none' && !ownerOnly('hat', k)) hs.append(tbtn(h.name, () => runAdmin({ cmd: 'giveall', hat: k }))); void gw; }
    { // weather in one place: this island, or an area around you, anywhere
      const isle = G.isle, here = G.body.p, zone = G.ow.wz.find(z => Math.hypot(here[0] - z.x, here[2] - z.z) < z.r);
      if (!G.wzR) G.wzR = isle ? 'isle' : 300;
      const ar = sec('sun', 'Weather in one place: pick the size');
      if (isle) ar.append(tbtn(isle.name, () => { G.wzR = 'isle'; renderAdmin(); }, G.wzR === 'isle'));
      for (const [r, n] of [[120, 'Small area'], [300, 'Medium area'], [800, 'Big area'], [2500, 'Huge area']]) ar.append(tbtn(n, () => { G.wzR = r; renderAdmin(); }, G.wzR === r));
      const useIsle = G.wzR === 'isle' && isle;
      const iw = sec('sun', 'Then pick its weather' + (useIsle ? ' (' + isle.name + ')' : ' (' + (G.wzR === 'isle' ? 300 : G.wzR) + ' m around you)'));
      const cur = useIsle ? (G.ow.isle[isle.key] || '') : zone ? zone.m : '';
      for (const [m, n] of [['', 'Same as everywhere'], ['clear', 'Clear'], ['cloudy', 'Cloudy'], ['rain', 'Rain'], ['storm', 'Storm']])
        iw.append(tbtn(n, () => { if (useIsle) runAdmin({ cmd: 'islewx', key: isle.key, mode: m }); else if (m) runAdmin({ cmd: 'wzset', x: Math.round(here[0]), z: Math.round(here[2]), r: G.wzR === 'isle' ? 300 : G.wzR, m }); else runAdmin({ cmd: 'wzclear', x: here[0], z: here[2] }); setTimeout(renderAdmin, 300); }, cur === m));
      if (Object.keys(G.ow.isle).length || G.ow.wz.length) iw.append(tbtn('Reset every place', () => runAdmin({ cmd: 'islereset' }))); }
    { const bt = sec('clear', 'Blocks players built near you'); const r = document.createElement('div'); r.className = 'aRow'; const rr = document.createElement('input'); rr.type = 'number'; rr.min = 2; rr.max = 16; rr.value = G.grabR || 6; rr.placeholder = 'How far'; rr.oninput = () => { G.grabR = rr.value; };
      const R = () => Math.max(2, Math.min(16, +rr.value | 0));
      r.append(rr, btn('bring', 'Pick up', () => runAdmin({ cmd: 'grab', r: R() })), btn('check', 'Put them here', () => runAdmin({ cmd: 'drop' })), btn('clear', 'Delete', () => runAdmin({ cmd: 'cleararea', r: R() }))); box.appendChild(r); void bt; }
    // spawn: 1. pick one thing  2. for clouds, pick the kind of cloud  3. type how many
    const sp = sec('coin', 'Spawn: pick one thing');
    for (const t of ['coin', 'shell', 'mushroom', 'feather', 'crystal', 'gem', 'cloud', 'pepper', 'pearl', 'relic', 'star', 'fossil', 'key']) sp.append(tbtn(ITEMS[t].name, () => { spawnPick.type = t; renderAdmin(); }, spawnPick.type === t));
    sp.append(tbtn('Real clouds', () => { spawnPick.type = 'sky'; renderAdmin(); }, spawnPick.type === 'sky'));
    if (spawnPick.type === 'sky') { const cs = sec('sun', 'Which kind of cloud?'); for (const [k, n] of Object.entries(CLOUD_KINDS)) cs.append(tbtn(n, () => { spawnPick.cloud = k; renderAdmin(); }, spawnPick.cloud === k)); }
    if (spawnPick.type !== 'sky') { // how far apart the items land: Normal, one spot, or a size in metres
      const ss = sec('coin', 'Spread: how far apart they land'); const cur = spawnPick.r === '' ? '' : String(+spawnPick.r);
      for (const [v, n] of [['', 'Normal'], ['0', 'One spot'], ['1', '1 m'], ['3', '3 m'], ['8', '8 m'], ['20', '20 m']]) ss.append(tbtn(n, () => { spawnPick.r = v; renderAdmin(); }, cur === v));
      const r = document.createElement('div'); r.className = 'aRow'; const sm = document.createElement('input'); sm.type = 'number'; sm.min = 0; sm.step = 0.5; sm.value = spawnPick.r; sm.placeholder = 'Spread in metres (empty = normal)';
      sm.oninput = () => { spawnPick.r = sm.value.trim() === '' ? '' : String(Math.max(0, +sm.value || 0)); }; r.append(sm); box.appendChild(r); }
    { const r = document.createElement('div'); r.className = 'aRow'; const amt = document.createElement('input'); amt.type = 'number'; amt.min = 1; amt.value = spawnPick.n; amt.placeholder = 'How many'; amt.oninput = () => { spawnPick.n = amt.value; };
      const what = spawnPick.type === 'sky' ? CLOUD_KINDS[spawnPick.cloud] : ITEMS[spawnPick.type].name;
      const go = n => { spawnPick.warn = 0; if (spawnPick.type === 'sky') runAdmin({ cmd: 'clouds', kind: spawnPick.cloud, n, at: G.body.p.map(v => +v.toFixed(1)) }); else runAdmin({ cmd: 'spawn', type: spawnPick.type, n, r: spawnPick.r === '' ? null : Math.max(0, +spawnPick.r || 0) }); renderAdmin(); };
      r.append(amt, btn('check', 'Spawn ' + what, () => { const n = Math.max(1, Math.floor(+amt.value) || 1); if (n > (spawnPick.type === 'sky' ? OWNER_CLOUD_WARN : OWNER_SPAWN_WARN)) { spawnPick.warn = n; renderAdmin(); } else go(n); })); box.appendChild(r);
      // a big number: warn first, it can make the game slow or freeze for everyone
      if (spawnPick.warn) { const w = document.createElement('div'); w.className = 'aWarn'; w.textContent = 'Spawning ' + spawnPick.warn.toLocaleString() + (spawnPick.type === 'sky' ? ' clouds' : ' items') + ' can make the game very slow, or freeze it, for you and everyone on the server. Spawn anyway?'; box.appendChild(w);
        const wr = document.createElement('div'); wr.className = 'aRow'; const n = spawnPick.warn; wr.append(btn('check', 'Spawn anyway', () => go(n)), btn('close', 'Cancel', () => { spawnPick.warn = 0; renderAdmin(); })); box.appendChild(wr); } }
    const wx = sec('sun', 'Weather');
    for (const [m, n] of [['auto', 'Normal'], ['clear', 'Clear'], ['cloudy', 'Cloudy'], ['rain', 'Rain'], ['storm', 'Storm']]) wx.append(tbtn(n, () => runAdmin({ cmd: 'weather', mode: m }), G.wx === m));
    wx.append(tbtn('Lightning', () => runAdmin({ cmd: 'flash' })));
    if (window.Climate && Climate.on) { // seasons and climate (beta: only changes them on this device)
      const se = sec('sun', 'Season (only on your device while in beta)'), ps = Climate.pick.season;
      se.append(tbtn('Normal', () => { Climate.setSeason(null); renderAdmin(); }, ps == null));
      Climate.SEASONS.forEach((S, i) => se.append(tbtn(S.name, () => { Climate.setSeason(i); renderAdmin(); }, ps === i)));
      const cl = sec('sun', 'Climate'), pp = Climate.pick.push || 0;
      for (const [v, n] of [[-4, 'Much cooler'], [-2, 'Cooler'], [0, 'Normal'], [2, 'Warmer'], [4, 'Much warmer']]) cl.append(tbtn(n, () => { Climate.setPush(v); renderAdmin(); }, pp === v));
    }
    const tp = sec('go', 'Teleport');
    for (const [w, n] of [['plaza', 'Plaza'], ['station', 'Station'], ['parkour', 'Parkour'], ['up', 'Up high'], ['1', 'Beach'], ['3', 'Forest'], ['4', 'Desert'], ['5', 'Snow'], ['6', 'Mountains'], ['7', 'Swamp'], ['8', 'Glow fields'], ['0', 'Ocean'], ['space', 'Space'], ['sea', 'Coral kingdom'], ['crystal', 'Crystal hollow']]) tp.append(tbtn(n, () => teleportTo(w)));
    tp.append(tbtn('Bring everyone', () => runAdmin({ cmd: 'bringall' })));
    const row = document.createElement('div'); row.className = 'aRow';
    const inp = document.createElement('input'); inp.maxLength = 120; inp.placeholder = 'Announcement for everyone';
    row.append(inp, btn('announce', 'Send', () => { if (inp.value.trim()) { runAdmin({ cmd: 'announce', text: inp.value }); inp.value = ''; } })); box.appendChild(row);
    const t = document.createElement('div'); t.className = 'aTitle'; t.innerHTML = icon('users', 16) + ' Players'; box.appendChild(t);
    for (const p of G.players.values()) {
      if (p === G.me) continue;
      const pr = document.createElement('div'); pr.className = 'aPlayer' + (panelPlayer === p.id ? ' open' : '');
      const nm = document.createElement('button'); nm.className = 'aName';
      nm.innerHTML = '<span class="dot" style="background:' + p.color + '"></span>' + icon(p.devType || 'computer', 14);
      nm.appendChild(document.createTextNode(' ' + p.name));
      nm.onclick = () => { panelPlayer = panelPlayer === p.id ? null : p.id; renderAdmin(); };
      pr.appendChild(nm);
      if (panelPlayer === p.id) {
        const acts = document.createElement('div'); acts.className = 'aGrid';
        const muted = G.role !== 'guest' && G.muted.has(p.name.toLowerCase());
        acts.append(btn('go', 'Go to', () => runAdmin({ cmd: 'tp', target: p.id })), btn('bring', 'Bring', () => runAdmin({ cmd: 'bring', target: p.id })),
          btn('freeze', 'Freeze', () => runAdmin({ cmd: 'freeze', target: p.id })), btn('thaw', 'Unfreeze', () => runAdmin({ cmd: 'thaw', target: p.id })),
          btn(muted ? 'unmute' : 'mute', muted ? 'Unmute' : 'Mute', () => { runAdmin({ cmd: muted ? 'unmute' : 'mute', target: p.id }); setTimeout(renderAdmin, 200); }),
          btn('kick', 'Kick', () => runAdmin({ cmd: 'kick', target: p.id })), btn('ban', 'Ban', () => runAdmin({ cmd: 'ban', target: p.id })));
        acts.append(btn('go', G.spec === p.id ? 'Stop watching' : 'Watch', () => G.spec === p.id ? stopSpec() : startSpec(p.id)), btn('fly', 'Launch', () => runAdmin({ cmd: 'launch', target: p.id })),
          btn('ban', 'Ban device', () => runAdmin({ cmd: 'dban', target: p.id })), btn('clear', 'Undo builds (5 min)', () => runAdmin({ cmd: 'rewind', target: p.id })));
        const pw = p.ow || {}, sz = document.createElement('div'); sz.className = 'aGrid';
        for (const [k, [n]] of Object.entries(OWNER_SIZES)) sz.append(tbtn(n, () => runAdmin({ cmd: 'size', target: p.id, v: k }), (pw.sz || 'normal') === k));
        const spd = document.createElement('div'); spd.className = 'aGrid';
        for (const [k, [n]] of Object.entries(OWNER_SPEEDS)) spd.append(tbtn(n, () => runAdmin({ cmd: 'speed', target: p.id, v: k }), (pw.sp || 'normal') === k));
        const gr = document.createElement('div'); gr.className = 'aRow'; const gi = document.createElement('input'); gi.type = 'number'; gi.min = 1; gi.value = 50; gi.placeholder = 'Coins';
        const gw = document.createElement('div'); gw.className = 'aGrid'; G.giveItem = G.giveItem || 'coin';
        for (const t of ['coin', 'shell', 'mushroom', 'feather', 'crystal', 'gem', 'pepper', 'pearl', 'relic', 'star', 'fossil', 'key']) gw.append(tbtn(t === 'coin' ? 'Coins' : ITEMS[t].name, () => { G.giveItem = t; renderAdmin(); }, G.giveItem === t));
        gi.placeholder = G.giveItem === 'coin' ? 'How many coins' : 'How many (up to 20)';
        gr.append(gi, btn('coin', 'Give', () => { const n = Math.max(1, +gi.value | 0); runAdmin(G.giveItem === 'coin' ? { cmd: 'give', target: p.id, coins: n } : { cmd: 'give', target: p.id, item: G.giveItem, n: Math.min(20, n) }); }));
        const lab = t => { const d = document.createElement('div'); d.className = 'aTitle'; d.textContent = t; return d; };
        const sr = document.createElement('div'); sr.className = 'aRow';
        const si = document.createElement('input'); si.maxLength = 120; si.placeholder = 'Make ' + p.name + ' say…';
        sr.append(si, btn('say', 'Say', () => { if (si.value.trim()) { runAdmin({ cmd: 'say', target: p.id, text: si.value }); si.value = ''; } }));
        const nr = document.createElement('div'); nr.className = 'aRow';
        const ni = document.createElement('input'); ni.maxLength = 16; ni.placeholder = 'Their old name (empty = the name they tried)';
        nr.append(ni, btn('check', 'Give name', () => { runAdmin({ cmd: 'givename', target: p.id, name: ni.value }); ni.value = ''; }));
        pr.append(acts, lab('Size'), sz, lab('Speed'), spd, lab('Give'), gw, gr, sr, lab('Give name back'), nr);
      }
      box.appendChild(pr);
    }
    if (G.players.size < 2) { const e = document.createElement('div'); e.className = 'aEmpty'; e.textContent = 'Nobody else is here right now.'; box.appendChild(e); }
    if (G.bans.size) {
      const bt = document.createElement('div'); bt.className = 'aTitle'; bt.innerHTML = icon('ban', 16) + ' Banned'; box.appendChild(bt);
      for (const n of G.bans) { const r = document.createElement('div'); r.className = 'aRow'; const s = document.createElement('span'); s.textContent = n.startsWith('dev:') ? n.split(':').slice(2).join(':') + ' (device)' : n; r.append(s, btn('check', 'Unban', () => runAdmin({ cmd: 'unban', text: n }))); box.appendChild(r); }
    }
  }

  // ---------- chat & emotes ----------
  // ---------- saved chat ----------
  // The last 60 messages of each world are kept on every player's phone (no server needed). Whoever runs the
  // world sends them to people who join, so the chat stays even when everyone leaves and comes back.
  const CHAT_MAX = 60, CHAT_DAYS = 7;
  const chatKey = () => 'chat.' + saveKey;
  const okMsg = c => c && typeof c === 'object' && typeof c.x === 'string' && typeof c.n === 'string' && isFinite(c.t);
  const cleanMsg = c => ({ n: cleanName(c.n) || 'Player', c: COLORS.includes(c.c) ? c.c : '#e8eef7', x: cleanText(c.x), t: Math.min(+c.t, Date.now()) });
  function tidyChat(list) {
    const old = Date.now() - CHAT_DAYS * 864e5, out = [];
    // the same message saved by two phones has slightly different times, so it only counts once
    for (const c of list.filter(okMsg).map(cleanMsg).sort((a, b) => a.t - b.t))
      if (c.x && c.t > old && !out.some(o => o.n === c.n && o.x === c.x && Math.abs(o.t - c.t) < 60000)) out.push(c);
    return out.slice(-CHAT_MAX);
  }
  const loadChat = () => tidyChat(store.json(chatKey(), []) || []);
  const saveChat = () => { if (G && !G.test) store.set(chatKey(), JSON.stringify(G.chatHist)); };
  function showOldChat() { // the saved messages go at the top of the chat, before anything new
    const log = $('chatLog'); log.querySelectorAll('.old').forEach(e => e.remove());
    const first = log.firstChild, frag = document.createDocumentFragment();
    for (const c of G.chatHist) {
      if (c.live) continue;
      const row = document.createElement('div'); row.className = 'm old';
      const b = document.createElement('b'); b.style.color = c.c; b.textContent = c.n + ':';
      const when = document.createElement('i'); when.textContent = new Date(c.t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + ' ';
      row.append(when, b, document.createTextNode(c.x)); frag.appendChild(row);
    }
    log.insertBefore(frag, first); log.scrollTop = log.scrollHeight;
  }
  function mergeChat(list) { if (!G || !Array.isArray(list)) return; const live = G.chatHist.filter(c => c.live); G.chatHist = tidyChat(G.chatHist.concat(list.slice(-CHAT_MAX))); for (const c of G.chatHist) if (live.some(l => l.n === c.n && l.x === c.x && Math.abs(l.t - c.t) < 60000)) c.live = 1; saveChat(); showOldChat(); }

  function say(p, text) {
    p.say = text; p.sayAt = performance.now();
    if (G && G.chatHist) { G.chatHist.push({ n: p.name, c: COLORS.includes(p.color) ? p.color : '#e8eef7', x: text, t: Date.now(), live: 1 }); if (G.chatHist.length > CHAT_MAX) G.chatHist.shift(); saveChat(); }
    if (G && G.game.mods) G.game.mods.fire('chat', { text, player: p.id === 'me' ? G.myId : p.id });
    const row = document.createElement('div'); row.className = 'm';
    const b = document.createElement('b'); b.style.color = p.admin ? '#ffd27a' : p.color; b.innerHTML = p.admin ? icon('star', 13) + ' ' : ''; b.appendChild(document.createTextNode(p.name + ':'));
    const tx = document.createElement('span'); tx.textContent = text; if (p.admin && p.ow && p.ow.gold) tx.style.color = '#ffd27a';
    row.append(b, tx); addLog(row);
  }
  function sys(text) { const row = document.createElement('div'); row.className = 'sys'; row.textContent = text; addLog(row); }
  function announce(text) { const row = document.createElement('div'); row.className = 'ann'; row.innerHTML = icon('announce', 15) + ' '; row.appendChild(document.createTextNode(text)); addLog(row); showToast(text, 5000); }
  function addLog(row) { const log = $('chatLog'); log.appendChild(row); while (log.children.length > 80) log.firstChild.remove(); log.scrollTop = log.scrollHeight; }
  function emote(p, e) { p.emote = e; p.emoteAt = performance.now(); }

  $('chatForm').onsubmit = e => {
    e.preventDefault();
    const text = cleanText($('chatInput').value); $('chatInput').value = '';
    $('chatInput').blur();
    if (Device.useTouch) $('chat').classList.add('hidden');
    if (!text || !G || !G.myId) return;
    if (text.startsWith('/')) { if (G.me.admin) runAdmin(G.role === 'guest' ? text : parseCommand(text)); else sys('Commands are only for the admin.'); return; }
    if (G.role === 'guest') Net.toKeeper({ t: 'chat', text });
    else { say(G.me, text); Net.toAll({ t: 'chat', id: G.myId, text }); }
  };
  $('chatToggle').onclick = () => { $('chat').classList.toggle('hidden'); if (!$('chat').classList.contains('hidden')) $('chatInput').focus(); };
  $('emoteToggle').onclick = () => $('emotes').classList.toggle('hidden');
  $('peopleToggle').onclick = () => $('peopleToggle').classList.toggle('on', document.body.classList.toggle('showPeople'));
  function buildEmotes() {
    const box = $('emotes'); box.textContent = '';
    for (const e of EMOTES) {
      const b = document.createElement('button'); b.innerHTML = emoteSvg(e, 26); b.title = e;
      b.onclick = () => { if (!G || !G.myId) return; prog.add('emotes'); questCheck(); if (Device.useTouch) box.classList.add('hidden'); if (G.role === 'guest') Net.toKeeper({ t: 'emote', e }); else { emote(G.me, e); Net.toAll({ t: 'emote', id: G.myId, e }); } };
      box.appendChild(b);
    }
  }

  function renderPeople() {
    const box = $('people'); if (!G) return; box.textContent = '';
    const list = [...G.players.values()].filter(p => p === G.me || !(p.ow && p.ow.inv)).sort((a, b) => (b.admin - a.admin) || (a === G.me ? -1 : b === G.me ? 1 : 0));
    const head = document.createElement('div'); head.textContent = list.length + (list.length === 1 ? ' player online' : ' players online'); head.style.opacity = .7; box.appendChild(head);
    for (const p of list.slice(0, 10)) {
      const row = document.createElement('div'); row.className = 'p' + (p.admin ? ' admin' : '');
      const dot = document.createElement('span'); dot.className = 'dot'; dot.style.background = p.color;
      const nm = document.createElement('span'); nm.className = 'nm'; nm.innerHTML = p.admin ? icon('star', 13) + ' ' : ''; nm.appendChild(document.createTextNode(p.name + (p === G.me ? ' (you)' : '')));
      const dv = document.createElement('span'); dv.className = 'dev'; dv.innerHTML = icon(p.devType || 'computer', 13); dv.appendChild(document.createTextNode(' ' + (p.dev || '')));
      row.append(dot, nm, dv); box.appendChild(row);
    }
    if (list.length > 10) { const more = document.createElement('div'); more.textContent = '+' + (list.length - 10) + ' more'; box.appendChild(more); }
    if (G.role === 'keeper') Net.toAll({ t: 'roster', roster: roster() });
    $('adminBtn').classList.toggle('hidden', !G.me.admin);
    renderAdmin();
  }

  let toastTimer;
  function showToast(t, ms) { $('toast').textContent = t; $('toast').classList.remove('hidden'); clearTimeout(toastTimer); if (ms) toastTimer = setTimeout(() => $('toast').classList.add('hidden'), ms); }

  // ---------- build tab ----------
  const BASE_CATS = ['blocks', 'machines', 'circuits', 'decor'], CAT_NAMES = { blocks: 'Blocks', machines: 'Machines', circuits: 'Circuits', decor: 'Decor', mods: 'Mods' }, CAT_ICONS = { blocks: 'build', machines: 'gear', circuits: 'chip', decor: 'star', mods: 'nail' };
  const catList = () => TOOL_CATS.mods && TOOL_CATS.mods.length ? [...BASE_CATS, 'mods'] : BASE_CATS;
  const toolList = () => [...TOOL_CATS[G.cat], 0];
  const curTool = () => toolList()[G.tool];
  function nextCat() { const CATS = catList(); G.cat = CATS[(CATS.indexOf(G.cat) + 1) % CATS.length]; G.tool = 0; G.wireFrom = null; buildHotbar(); selectTool(0); }
  function buildHotbar() {
    const tabs = $('tabs'); tabs.textContent = '';
    for (const c of catList()) { // the kinds of things you can build are always on show
      const t = document.createElement('button'); if (c === G.cat) t.className = 'on';
      t.innerHTML = icon(CAT_ICONS[c], 16) + '<span>' + CAT_NAMES[c] + '</span>';
      t.onclick = () => { if (G.cat === c) return; G.cat = c; G.tool = 0; G.wireFrom = null; buildHotbar(); selectTool(0); };
      tabs.appendChild(t);
    }
    const bar = $('hotbar'); bar.textContent = ''; bar.scrollLeft = 0;
    toolList().forEach((k, i) => {
      const b = document.createElement('button');
      if (k === 'wire' || k === 'cut' || k === 0) { const x = document.createElement('span'); x.className = 'x'; x.innerHTML = icon(k === 0 ? 'pick' : k, 22); b.appendChild(x); b.title = k === 0 ? 'Break' : k === 'wire' ? 'Wire tool' : 'Cut wires'; }
      else { b.title = PARTS[k].name; b.appendChild(partSwatch(k)); }
      if (!Device.useTouch && i < 10) { const key = document.createElement('span'); key.className = 'k'; key.textContent = (i + 1) % 10; b.appendChild(key); }
      b.onclick = () => { selectTool(i); if (Device.useTouch && !G.building) toggleBuild(true); };
      bar.appendChild(b);
    });
    selectTool(Math.min(G.tool, toolList().length - 1), true);
  }
  // little drawn previews of each part for the build tab
  function partSwatch(k) {
    const P = PARTS[k], s = document.createElement('span'); s.className = 'sw';
    const top = P.top || P.color, side = P.color;
    s.innerHTML = '<svg viewBox="0 0 24 24" width="28" height="28">' + (P.ramp
      ? '<path d="M3 20 L21 20 L21 6 Z" fill="' + side + '" stroke="rgba(0,0,0,.35)" stroke-width="1"/><path d="M3 20 L21 6" stroke="rgba(255,255,255,.5)" stroke-width="1.5"/>'
      : P.slab && P.slab < 0.6 ? '<path d="M3 14 L12 9 L21 14 L12 19 Z" fill="' + top + '"/><path d="M3 14 L3 17 L12 22 L12 19 Z" fill="' + side + '" opacity=".85"/><path d="M21 14 L21 17 L12 22 L12 19 Z" fill="' + side + '" opacity=".65"/>'
      : '<path d="M3 8 L12 3 L21 8 L12 13 Z" fill="' + top + '"/><path d="M3 8 L3 17 L12 22 L12 13 Z" fill="' + side + '" opacity=".85"/><path d="M21 8 L21 17 L12 22 L12 13 Z" fill="' + side + '" opacity=".6"/>') + '</svg>';
    if (P.glass) s.style.opacity = .7;
    return s;
  }
  function selectTool(i, quiet) {
    G.tool = i; G.wireFrom = null; [...$('hotbar').children].forEach((b, j) => b.classList.toggle('on', j === i));
    const k = curTool();
    $('toolName').textContent = k === 0 ? 'Break' : k === 'wire' ? 'Wire tool' : k === 'cut' ? 'Cut wires' : PARTS[k].name;
    const on = $('hotbar').children[i]; if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    if (quiet) return;
    showToast(k === 0 ? 'Break: tap a part you built' : k === 'wire' ? 'Wire tool: tap one part, then another to connect them' : k === 'cut' ? 'Cut wires: tap a part to remove its wires' : PARTS[k].name + (PARTS[k].tip ? ': ' + PARTS[k].tip : ''), 2200);
  }
  function toggleBuild(on) { G.building = on ?? !G.building; document.body.classList.toggle('building', G.building); $('buildToggle').classList.toggle('on', G.building); $('buildToggle').innerHTML = icon(G.building ? 'check' : 'build', 24) + '<span>' + (G.building ? 'Done' : 'Build') + '</span>'; }
  $('buildToggle').onclick = () => toggleBuild();

  // which way parts face: the way the camera looks
  function facing() { const f = G.game.forward(); let best = 0, bd = -2; DIRS.forEach((d, i) => { const v = d[0] * f[0] + d[1] * f[1]; if (v > bd) { bd = v; best = i; } }); return best; }
  function target(sx, sy, mode) {
    const hit = G.game.pick(sx, sy, G.me.admin ? 90 : 34); if (!hit) return null;
    let cell;
    if (mode !== 'place') { if (!hit.part) return null; cell = hit.part; }
    else if (hit.part) cell = [hit.part[0] + hit.n[0], hit.part[1] + hit.n[1], hit.part[2] + hit.n[2]];
    else cell = [Math.floor(hit.p[0] + hit.n[0] * 0.5), Math.floor(hit.p[1] + hit.n[1] * 0.5 + 0.02), Math.floor(hit.p[2] + hit.n[2] * 0.5)];
    const reach = Math.hypot(cell[0] + 0.5 - G.body.p[0], cell[1] + 0.5 - G.body.p[1], cell[2] + 0.5 - G.body.p[2]);
    const t = { cell, ok: canBuildHere(...cell, G.me) && (G.me.admin || reach <= REACH) };
    t.why = canBuildHere(...cell, G.me) ? null : nearStation(cell[0] + 0.5, cell[2] + 0.5) ? 'Nobody can build or break at the abandoned station' : 'The spawn area is protected. Roll a bit further out to build!';
    if (mode === 'place' && t.ok) {
      if (G.B.get(...cell)) t.ok = false;
      for (const p of G.players.values()) { const r = p.r || 0.45; const cx = Math.max(cell[0], Math.min(cell[0] + 1, p.p[0])), cy = Math.max(cell[1], Math.min(cell[1] + 1, p.p[1])), cz = Math.max(cell[2], Math.min(cell[2] + 1, p.p[2])); if (Math.hypot(p.p[0] - cx, p.p[1] - cy, p.p[2] - cz) < r) t.ok = false; }
    }
    return t;
  }
  const send = msg => { if (G.role === 'guest') Net.toKeeper(msg); else Net.toAll(msg); };
  function edit(sx, sy, breaking) {
    if (!G.myId || !BUILDING) return;
    const k = breaking ? 0 : curTool();
    if (k === 'wire' || k === 'cut') {
      const t = target(sx, sy, 'pick'); if (!t) { G.wireFrom = null; return; }
      const key = pkey(...t.cell);
      if (k === 'cut') { const list = G.B.wiresOf(key); for (const o of list) applyWire(key, o, false); if (G.role === 'guest') Net.toKeeper({ t: 'wire', a: key, add: false }); else for (const o of list) Net.toAll({ t: 'wire', a: key, b: o, add: false }); showToast('Wires cut', 900); return; }
      if (!G.wireFrom) { G.wireFrom = t.cell; showToast('Now tap the part to connect it to', 1500); return; }
      const a = pkey(...G.wireFrom); G.wireFrom = null; if (a === key) return;
      prog.add('wired'); questCheck(); Sound.play('click');
      if (G.role === 'guest') Net.toKeeper({ t: 'wire', a, b: key, add: true }); else { applyWire(a, key, true); Net.toAll({ t: 'wire', a, b: key, add: true }); }
      showToast('Connected!', 900); return;
    }
    const t = target(sx, sy, k === 0 ? 'pick' : 'place'); if (!t) return;
    if (!t.ok) { if (t.why) showToast(t.why, 1500); return; }
    const r = facing();
    if (k !== 0) { prog.add('built'); questCheck(); Sound.play('place'); } else Sound.play('break');
    if (G.role === 'guest') Net.toKeeper({ t: 'block', x: t.cell[0], y: t.cell[1], z: t.cell[2], k, r });
    else keepBlock(G.me, t.cell[0], t.cell[1], t.cell[2], k, r);
    if (G.role === 'guest') applyBlock(...t.cell, k, r);
  }

  // ---------- input ----------
  const keys = new Set(); const stick = { x: 0, y: 0, id: null }; let mouse = null, jumpHeld = false, downHeld = false;
  addEventListener('keydown', e => {
    if (!G || !G.myId) return;
    if (document.activeElement && document.activeElement.tagName === 'INPUT') { if (e.key === 'Escape') document.activeElement.blur(); return; }
    if (e.key === 'Enter' || e.key === '/') { e.preventDefault(); $('chat').classList.remove('hidden'); $('chatInput').focus(); if (e.key === '/') $('chatInput').value = '/'; return; }
    if (G.game.mods && !e.repeat) G.game.mods.fire('key', { key: e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase() });
    if (BUILDING && /^[0-9]$/.test(e.key)) { const i = (+e.key + 9) % 10; if (i < toolList().length) selectTool(i); return; }
    if (BUILDING && (e.key === '-' || e.key === '=')) { const n = toolList().length; selectTool((G.tool + (e.key === '=' ? 1 : n - 1)) % n); return; }
    const k = e.key.toLowerCase();
    if (k === 'f' && G.me.admin) { setFly(!G.me.fly); return; }
    if (k === 'tab') { e.preventDefault(); if (BUILDING) nextCat(); return; }
    if (k === 'i' || k === 'b') { $('bagBtn').click(); return; }
    if (k === 'r') { respawn(); return; }
    if (k === 'o') { $('wardBtn').click(); return; }
    if (k === 'v') { toggleShip(); return; }
    if (window.NAUTIC_GC && k === 'u') { if (Flight.flying) Flight.getUp(); else unbuckle(); return; }
    if (k === 'n') { toggleNail(); return; }
    if (k === 'm') { $('musicBtn').click(); return; }
    if (window.NAUTIC_NEW && k === 'g') { BigMap.toggle(); return; }
    if (window.NAUTIC_NEW && k === 'p') { Extra.setPhoto(!Extra.photo); return; }
    if (window.NAUTIC_NEW && e.key === 'Escape' && Extra.photo) { Extra.setPhoto(false); return; }
    if (k === ' ') e.preventDefault();
    keys.add(k);
  });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());

  // drag to look around, click or tap to build
  const cv = $('ov'); const drags = new Map();
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => {
    if (!G || !G.myId) return;
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    drags.set(e.pointerId, { x: e.clientX, y: e.clientY, moved: 0, btn: e.button });
  });
  cv.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') mouse = { x: e.clientX, y: e.clientY };
    const d = drags.get(e.pointerId); if (!d || !G) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; d.moved += Math.abs(dx) + Math.abs(dy);
    if (d.moved > 6) { const ls = Extra.look; G.game.cam.yaw -= dx * 0.008 * ls; G.game.cam.pitch = G.ship && G.ship.st === 'fly' ? Math.max(-1.3, Math.min(1.3, G.game.cam.pitch + dy * 0.006 * ls)) : Math.max(-1.2, Math.min(1.4, G.game.cam.pitch + dy * 0.006 * ls)); }
  });
  const endDrag = e => {
    const d = drags.get(e.pointerId); drags.delete(e.pointerId); if (!d || !G || !G.myId) return;
    if (d.moved > 6 || e.type === 'pointercancel') return;
    if (Extra.photo) { Extra.setPhoto(false); return; }
    if (window.NAUTIC_NEW && G.game.miniBox && Math.hypot(e.clientX - G.game.miniBox[0], e.clientY - G.game.miniBox[1]) < G.game.miniBox[2]) { BigMap.open(); return; }
    if (!G.building && modClick(e.clientX, e.clientY)) return;
    if (e.pointerType === 'mouse') edit(e.clientX, e.clientY, d.btn === 2 || e.shiftKey);
    else if (G.building) edit(e.clientX, e.clientY, curTool() === 0);
  };
  cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
  cv.addEventListener('pointerleave', () => { mouse = null; });
  addEventListener('wheel', e => { if (!G || !G.myId || e.target !== cv) return; G.game.cam.dist = Math.max(3, Math.min(18, G.game.cam.dist * (e.deltaY > 0 ? 1.1 : 0.9))); }, { passive: true });

  const st = $('stick'), knob = $('knob');
  st.addEventListener('pointerdown', e => { stick.id = e.pointerId; st.setPointerCapture(e.pointerId); moveStick(e); });
  st.addEventListener('pointermove', e => { if (e.pointerId === stick.id) moveStick(e); });
  const endStick = e => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; };
  st.addEventListener('pointerup', endStick); st.addEventListener('pointercancel', endStick);
  function moveStick(e) {
    const r = st.getBoundingClientRect(), R = r.width / 2;
    let dx = e.clientX - r.left - R, dy = e.clientY - r.top - R; const d = Math.hypot(dx, dy);
    if (d > R) { dx *= R / d; dy *= R / d; }
    knob.style.transform = `translate(${dx}px,${dy}px)`; stick.x = dx / R; stick.y = dy / R;
  }
  const hold = (id, on, off) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); on(); }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, off); };
  hold('jumpBtn', () => jumpHeld = true, () => jumpHeld = false);
  hold('downBtn', () => downHeld = true, () => downHeld = false);
  $('downBtn').innerHTML = icon('down', 24);

  function onResize() { if (G && G.game) G.game.resize(); document.body.classList.toggle('small', innerWidth < 600); }
  addEventListener('resize', onResize);

  // ---------- seasons and temperature (owner beta, js/climate.js) ----------
  // what the air is like where you are, worked out a few times a second; the clock shows it, the climate panel explains it
  function climateHere(b) {
    const g = G.game, R = g.realm;
    if (insideStation(b.p) || (g.shipHook && g.shipHook.aboard && g.shipHook.aboard())) return { inside: 1 };
    if (R) return R.space ? { space: 1 } : null; // the secret worlds have no weather
    if (window.Bases && Bases.inside && Bases.inside(G)) return { cave: 1 };
    if (g.cave || g.inCavern) return { cave: 1 };
    const inf = g.T.info(b.p[0], b.p[2]);
    return { b: inf.b, h: b.p[1] - SEA, water: b.p[1] < SEA - 0.4, dark: G.dark || 0, rain: g.rain || 0, cold: isLorRegion(G.region) ? 1 : 0, hot: VOLCANO.on && (!G.region || G.region === 'berekor') && Math.hypot(b.p[0] - VOLCANO.x, b.p[2] - VOLCANO.z) < VOLCANO.R * 0.35 ? 12 : 0 };
  }
  function climateTick(dt, b) {
    const now = performance.now();
    if (now - (G.climAt || 0) > 250) { G.climAt = now; G.climO = climateHere(b); G.climC = G.climO ? Climate.temp(G.climO) : null; }
    const el = $('tempT'); if (!el) return;
    G.game.tempC = G.climC; // below freezing the rain turns to snow (game.js)
    if (G.climC == null) { if (!el.classList.contains('hidden')) el.classList.add('hidden'); return; }
    const c = Climate.step(G.climC, dt), t = Climate.fmt(c);
    if (el.textContent !== t) { el.textContent = t; el.style.color = Climate.colour(c); }
    el.classList.remove('hidden');
    if (G.climPanelOpen && now - (G.climPanelAt || 0) > 1000) { G.climPanelAt = now; renderClimate(); }
  }
  // the climate panel: tap the clock
  function renderClimate() {
    const box = $('climBox'); if (!box) return; const body = box.querySelector('.xBody'); body.textContent = '';
    const now = Climate.now(), a = Climate.at(now), S = Climate.SEASONS[a.i], m = Climate.monsoon(now), g = Climate.global(now), tr = Climate.trend(now);
    const line = (k, v, col) => { const r = document.createElement('div'); r.className = 'xRow'; const n = document.createElement('span'); n.className = 'xName'; n.textContent = k; const d = document.createElement('span'); d.textContent = v; if (col) d.style.color = col; r.append(n, d); body.appendChild(r); return r; };
    const ttl = s => { const e = document.createElement('div'); e.className = 'aTitle'; e.textContent = s; body.appendChild(e); };
    ttl('Here');
    if (G.climC == null) line('Temperature', 'No weather in this world');
    else { line('Temperature', Climate.fmt(G.climC), Climate.colour(G.climC)); line('Feels', Climate.feel(G.climC));
      const o = G.climO || {}; line('Why', o.space ? 'Outer space' : o.inside ? 'Indoors' : o.cave ? 'Underground' : o.water ? 'In the water' : [BIOMES[o.b] ? BIOMES[o.b].name : '', (G.dark || 0) > 0.3 ? 'night' : 'day', (o.h || 0) > 60 ? 'high up' : '', (o.rain || 0) > 0.15 ? (G.game.snowing ? 'snowing' : 'raining') : '', o.cold ? 'above the cloud sea' : '', o.hot ? 'near the lava' : ''].filter(Boolean).join(', ')); }
    const u = document.createElement('div'); u.className = 'xSeg'; for (const [v, n] of [['C', '°C'], ['F', '°F']]) { const bt = document.createElement('button'); bt.textContent = n; bt.classList.toggle('on', Climate.unit === v); bt.onclick = () => { Climate.setUnit(v); Climate.shown = null; renderClimate(); }; u.appendChild(bt); } body.appendChild(u);
    ttl('Season');
    const left = a.pinned ? 'Set by the owner' : (() => { const h = (1 - a.f) * 24; return h >= 1 ? Math.floor(h) + ' h ' + Math.floor((h % 1) * 60) + ' min left' : Math.floor(h * 60) + ' min left'; })();
    line(S.name, left);
    line('Next', Climate.SEASONS[(a.i + 1) % Climate.SEASONS.length].name);
    if (a.i === 2) line('Monsoon', m < 0.95 ? (a.f < 0.5 ? 'Setting in' : 'Ending') : 'Full strength: heavy rain and many more storms');
    else line('Monsoon', a.i === 1 ? 'Comes after summer' : 'Comes every Nautic year after summer');
    ttl('The planet');
    line(g > 0.5 ? 'Global warming' : g < -0.5 ? 'Global cooling' : 'Climate', (g > 0 ? '+' : '') + g.toFixed(1) + '° from normal', g > 0 ? '#ff9a5a' : '#7fb8ff');
    line('Going', tr > 0.05 ? 'Warming up' : tr < -0.05 ? 'Cooling down' : 'Steady');
    line('Effect', g > 1 ? 'Hotter everywhere, more storms' : g < -1 ? 'Colder everywhere, more snow, fewer storms' : 'About normal');
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 120; cv.style.width = '100%'; body.appendChild(cv); Climate.graph(cv);
  }
  if (window.Climate && Climate.on) {
    const box = document.createElement('div'); box.id = 'climBox'; box.className = 'xPanel hidden'; box.innerHTML = '<div class="aHead"><b>Weather and climate</b><button class="iconBtn">' + icon('close', 18) + '</button></div><div class="xBody"></div>';
    box.querySelector('.iconBtn').onclick = () => { box.classList.add('hidden'); if (G) G.climPanelOpen = false; }; $('hud').appendChild(box);
    const t = document.createElement('span'); t.id = 'tempT'; t.className = 'hidden'; $('clockT').after(t);
    $('clock').classList.add('tap'); $('clock').onclick = () => { if (!G) return; const open = box.classList.contains('hidden'); Extra.closeAll(); $('bag').classList.add('hidden'); box.classList.toggle('hidden', !open); G.climPanelOpen = open; if (open) renderClimate(); };
  }

  // ---------- what you've done (for quests) and which music to play ----------
  function track(now, dt) {
    const b = G.body, lp = G.lastP || b.p, d = Math.hypot(b.p[0] - lp[0], b.p[2] - lp[2]); G.lastP = [...b.p];
    if (d < 5 && !G.me.fly) { prog.add('dist', d); if (b.p[1] < SEA - 0.1 && !G.game.cave) { prog.add('swim', d); if (!G.wasWet) Sound.play('splash'); G.wasWet = true; } else G.wasWet = false; }
    prog.max('high', Math.floor(b.p[1]));
    if (now - (G.lastTrack || 0) < 1000) return; G.lastTrack = now;
    const game = G.game, inSt = insideStation(b.p), cave = game.cave || game.realm, info = game.T.info(b.p[0], b.p[2]);
    if (!cave && !inSt && ((info.b >= 1 && info.b <= 8) || (info.b >= 12 && BIOMES[info.b] && info.b !== 15))) { if (prog.mark('biomes', info.b)) { prog.max('b' + info.b, 1); banner('New land found', BIOMES[info.b].name, 'Keep exploring for more!', 3000); Sound.play('discover'); } }
    if (inSt || nearStation(b.p[0], b.p[2], 70)) prog.max('station', 1);
    if (VOLCANO.on && !cave && Math.hypot(b.p[0] - VOLCANO.x, b.p[2] - VOLCANO.z) < VOLCANO.R * 0.6) prog.max('volcano', 1);
    // discovering places (they get their names on the compass and map)
    if (!cave) for (const q of game.places(b.p[0], b.p[2], 60)) if (Math.hypot(q.x - b.p[0], q.z - b.p[2]) < 28 && prog.mark('places', q.key)) { prog.mark('kinds', q.kind); banner('Discovered', q.name, 'It is on your map now', 3000); Sound.play('discover'); }
    game.known = new Set(Object.keys(prog.sets.places || {}));
    const night = G.wasNight; if (night) G.sawNight = true; else if (G.sawNight) { G.sawNight = false; prog.add('nights'); }
    questCheck();
    Sound.setRain((game.rain || 0) * (game.snowing ? 0.12 : 1)); // falling snow hardly makes a sound
    if (game.realm) { Sound.setMood(game.realm.mood); return; }
    if (G.modMusic) { Sound.setMood(G.modMusic); return; }
    Sound.setMood(cave ? 'cave' : inSt ? 'station' : G.dark > 0.45 ? 'night' : ({ 0: 'ocean', 1: 'beach', 2: 'meadow', 3: 'forest', 4: 'desert', 5: 'snow', 6: 'mountain', 7: 'swamp', 8: 'glow', 9: 'plaza', 10: 'station', 11: 'volcano', 12: 'desert', 13: 'desert', 14: 'beach', 15: 'desert', 16: 'forest', 17: 'forest', 18: 'snow', 19: 'desert', 20: 'desert' }[info.b] || (BIOMES[info.b] && BIOMES[info.b].mood) || 'meadow'));
  }

  // ---------- the owner ship: it flies down, you jump in, then you fly it from the cockpit ----------
  // ships from the hangar fly with js/flight.js; id 'og' or nothing is the owner's own little ship
  function toggleShip(id) {
    if (!G) return;
    if (id && id !== 'og') { if (window.NAUTIC_GC) Flight.call(id); return; }
    const b = G.body, f = G.game.forward();
    if (G.ship) { if (G.ship.st === 'fly' || G.ship.st === 'parked') leaveShip(); return; }
    if (!myLook().og.includes('ship')) return;
    const tp = [b.p[0] + f[0] * 6, b.p[1] + 2.4, b.p[2] + f[1] * 6];
    G.ship = { id: null, st: 'arrive', t: 0, from: [tp[0] - f[0] * 48, tp[1] + 37, tp[2] - f[1] * 48], to: tp, p: [...tp], hd: Math.atan2(f[1], f[0]) };
    Sound.play('boost'); showToast('Here comes your ship!', 1500);
  }
  function unbuckle() {}
  function updShipBtns() { const R = G && G.game.realm; $('unbuckleBtn').classList.toggle('hidden', !Flight.flying); $('decoBtn').classList.toggle('hidden', !Flight.inside); $('stBtn').classList.toggle('hidden', !(R && R.kind === 'orbit' && !Flight.inside && !Flight.flying)); $('beamBtn').classList.toggle('hidden', !Flight.canBeam); const db = $('downBtn'); if (db) db.classList.toggle('hidden', !(Device.useTouch && (Flight.flying || (G.ship && G.ship.st === 'fly') || G.me.fly))); }
  function leaveShip() {
    const S = G.ship, b = G.body, game = G.game; if (!S) return;
    const was = S.st; S.st = 'away'; S.t = 0; G.me.ship = false; game.fpv = null;
    if (was === 'parked') { showToast('Bye ship!', 1000); return; }
    b.p = [S.p[0], S.p[1] - 1.6, S.p[2]]; b.v = [0, 0, 0]; game.cam.pitch = 0.42; $('downBtn').classList.toggle('hidden', !G.me.fly || !Device.useTouch); showToast('Bye ship!', 1000);
  }
  // returns true while the ship is moving the ball (so normal rolling is skipped)
  function shipStep(dt, ix, iy, up, down) {
    const S = G.ship; if (!S) return false; S.t += dt; const b = G.body, cam = G.game.cam, ease = x => x * x * (3 - 2 * x);
    if (S.st === 'arrive') { const k = ease(Math.min(1, S.t / 1.6)); S.p = S.from.map((v, i) => v + (S.to[i] - v) * k); S.pitch = -0.4 * (1 - k); S.open = ease(Math.max(0, Math.min(1, (S.t - 0.9) / 0.7))); if (S.t >= 1.6) { S.st = 'board'; S.t = 0; S.b0 = [...b.p]; Sound.play('jump'); } return false; }
    if (S.st === 'board') { // jump up and into the seat, then the canopy swings shut
      const so = [0.95, 1.3, 0], seat = [S.p[0] + Math.cos(S.hd) * so[0], S.p[1] + so[1], S.p[2] + Math.sin(S.hd) * so[0]], k = Math.min(1, S.t / 1.0);
      b.p = S.b0.map((v, i) => v + (seat[i] - v) * ease(k)); b.p[1] += Math.sin(k * Math.PI) * 2.6; b.v = [0, 0, 0];
      S.open = 1 - ease(Math.max(0, Math.min(1, (S.t - 1.05) / 0.5))); if (k >= 1 && S.t > 1.0 && !S.landed) { S.landed = true; Sound.play('land'); }
      if (S.t >= 1.7) { S.st = 'fly'; G.me.ship = true; cam.pitch = 0.05; cam.yaw = Math.atan2(-Math.cos(S.hd), -Math.sin(S.hd)); Sound.play('tp'); showToast('Flying! Drag to steer, W/joystick to fly, jump to go up, Shift or down to go down, V to get out', 4000); $('downBtn').classList.toggle('hidden', !Device.useTouch); } return true; }
    if (S.st === 'fly') {
      const cp = Math.cos(cam.pitch), d = [-Math.sin(cam.yaw) * cp, -Math.sin(cam.pitch), -Math.cos(cam.yaw) * cp], rt = [Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)], sp = 34;
      const v = [d[0] * -iy * sp + rt[0] * ix * 16, d[1] * -iy * sp + ((up ? 12 : 0) - (down ? 12 : 0)), d[2] * -iy * sp + rt[2] * ix * 16];
      S.v = (S.v || [0, 0, 0]).map((x, i) => x + (v[i] - x) * Math.min(1, dt * 3)); for (let i = 0; i < 3; i++) S.p[i] += S.v[i] * dt;
      if (!G.game.realm) { S.p[0] = Math.max(-LIMIT, Math.min(LIMIT, S.p[0])); S.p[2] = Math.max(-LIMIT, Math.min(LIMIT, S.p[2])); S.p[1] = Math.min(S.p[1], 1500); }
      if (!G.game.realm && !G.game.cave) S.p[1] = Math.max(S.p[1], Math.max(G.game.T.ground(S.p[0], S.p[2]), SEA) + 1.5);
      S.hd = Math.atan2(d[2], d[0]); S.pitch = -cam.pitch;
      b.p = [...S.p]; b.v = [0, 0, 0]; G.game.fpv = [S.p[0] + d[0] * 0.95, S.p[1] + 1.35, S.p[2] + d[2] * 0.95];
      return true;
    }
    if (S.st === 'away') { S.open = 0; S.p[1] += dt * 25; S.p[0] += Math.cos(S.hd) * dt * 40; S.p[2] += Math.sin(S.hd) * dt * 40; if (S.t > 3.2) G.ship = null; return false; }
    return false;
  }

  // ---------- activities ----------
  function activities(now) {
    const b = G.body, game = G.game;
    if (window.NAUTIC_GC) { updShipBtns(); if (now - (G.payT || (G.payT = now)) > 120000) { G.payT = now; prog.give(10); prog.save(); renderBag(); showToast('+' + coinsX(10) + ' coins for playing', 1500); } }
    for (const it of game.nearbyItems(b.p)) { // pick up items you roll into
      const pr = G.me.gadget === 'magnet' || (gadgetFx(G.me.gadget) || {}).magnet ? 5.5 : 1.4; if (Math.abs(it.p[0] - b.p[0]) > pr || Math.abs(it.p[2] - b.p[2]) > pr || Math.abs(it.p[1] - b.p[1]) > pr + 0.2) continue;
      if (it.type === 'trophy') { if (!G.inv.trophy) { gotItem('trophy'); sys('You beat the parkour climb!'); } continue; }
      if (G.taken.has(it.id) || G.asked === it.id) continue;
      G.asked = it.id; setTimeout(() => { if (G && G.asked === it.id) G.asked = null; }, 800);
      if (G.role === 'guest') Net.toKeeper({ t: 'take', id: it.id, type: it.type }); else tryTake(G.me, it.id, it.type);
    }
    // storm chase
    if (!game.region) { const cp = CHASE_START, gy = game.T.ground(cp[0], cp[2]);
      if (!G.chase && !G.race && now > (G.chaseCool || 0) && Math.hypot(b.p[0] - cp[0], b.p[2] - cp[2]) < 1.8 && Math.abs(b.p[1] - gy) < 2.5) startChase(now); }
    const rs = game.raceStart; // ring race
    if (!G.race && now > G.raceCool && Math.hypot(b.p[0] - rs[0], b.p[2] - rs[2]) < 1.6 && Math.abs(b.p[1] - rs[1]) < 2) {
      G.race = { next: 0, start: now }; showToast('Race! Roll through all 12 rings', 2200);
    }
    if (G.race) {
      const r = game.rings[G.race.next], nx = Math.sin(r.yaw), nz = Math.cos(r.yaw);
      const dx = b.p[0] - r.x, dy = b.p[1] - r.y, dz = b.p[2] - r.z, along = dx * nx + dz * nz;
      const off = Math.hypot(dx - along * nx, dy, dz - along * nz);
      if (Math.abs(along) < 0.9 && off < 1.7) {
        G.race.next++;
        if (G.race.next >= game.rings.length) {
          const time = (now - G.race.start) / 1000; G.race = null; G.raceCool = now + 4000;
          showToast('Finished in ' + time.toFixed(2) + 's!', 3500); prog.add('races'); questCheck(); Sound.play('quest');
          if (G.role === 'guest') Net.toKeeper({ t: 'race', time }); else recordRace(G.me.name, time);
        } else showToast('Ring ' + G.race.next + '/12', 700);
      }
      if (G.race && now - G.race.start > 6 * 60 * 1000) { G.race = null; showToast('Race timed out', 1500); }
    }
    // boost rings (like the ones on the Station Road) fling you along
    for (const bo of game.St.boosts) {
      if (Math.abs(bo.p[0] - b.p[0]) > 4 || Math.abs(bo.p[2] - b.p[2]) > 4 || now < (b.boostCool || 0)) continue;
      const ddx = b.p[0] - bo.p[0], ddy = b.p[1] - bo.p[1], ddz = b.p[2] - bo.p[2], along = ddx * bo.dir[0] + ddz * bo.dir[1];
      if (Math.abs(along) < 1.2 && Math.hypot(ddx - along * bo.dir[0], ddy, ddz - along * bo.dir[1]) < 3) {
        const s = (b.v[0] * bo.dir[0] + b.v[2] * bo.dir[1]) < 0 ? -1 : 1;
        b.v[0] = bo.dir[0] * s * 27; b.v[2] = bo.dir[1] * s * 27; b.v[1] = Math.max(b.v[1], 3); b.boostT = 2.2; b.boostCool = now + 800; fx('boost');
      }
    }
    game.triggers(b, fx);
    if (G.role !== 'guest') for (const [id, at] of G.taken) if (at && Date.now() > at) { G.taken.delete(id); Net.toAll({ t: 'back', id }); }
  }
  function fx(kind, arg) {
    const bp = G.body.p, P = G.game.fx;
    if (kind === 'cannon') { Sound.play('boom'); P.burst(bp, 30, { cols: ['#cfcfcf', '#ffb347', '#ffffff'], shape: 0, size: 0.4, speed: 5, life: 0.8 }); prog.add('cannons'); questCheck(); showToast('Boom!', 800); return; }
    if (kind === 'realm-in') { const R = REALMS[arg]; Sound.play('tp'); banner('Welcome to', R.name, arg === 'space' ? 'Low gravity: jump across the floating rocks!' : arg === 'sea' ? 'You can breathe down here. Find the pearls!' : 'Look for glowing crystals and gems', 4000); prog.max('realm_' + arg, 1); questCheck(); return; }
    if (kind === 'lift') { Sound.play('boost'); P.burst(bp, 26, { cols: ['#8af0ff', '#ffffff', '#ffd27a'], shape: 29, size: 0.35, speed: 6, life: 0.7 }); showToast('Whoosh! Shooting elevator', 900); return; }
    if (kind === 'realm-out') { Sound.play('tp'); showToast('Back on the main land!', 1400); return; }
    if (kind === 'flap') { Sound.play('jump'); P.burst([bp[0], bp[1], bp[2]], 10, { cols: ['#cdb4ff', '#a8d8ff', '#ffffff'], shape: 22, size: 0.16, speed: 2.5, life: 0.6 }); return; }
    if (kind === 'hot' && G) { respawn(); showToast('Too hot! Back to spawn', 1500); return; }
    if (kind === 'jumped') { if (G.game.mods) G.game.mods.fire('jump', { player: G.myId }); prog.add('jumps'); Sound.play('jump'); P.burst([bp[0], bp[1] - 0.35, bp[2]], 8, { col: [0.92, 0.88, 0.8], shape: 0, size: 0.22, speed: 1.6, up: 0.3, life: 0.5, drag: 3 }); return; }
    if (kind === 'boost') { showToast('Whoosh!', 600); Sound.play('boost'); P.burst(bp, 14, { cols: ['#8af0ff', '#ffffff'], shape: 29, size: 0.3, speed: 4, life: 0.4 }); return; }
    if (kind === 'jump') { Sound.play('boost'); P.burst(bp, 12, { cols: ['#7be36b', '#ffffff'], shape: 26, size: 0.2, speed: 3, life: 0.6 }); }
    if (kind === 'speed') Sound.play('boost');
    if (kind === 'tp') { Sound.play('tp'); P.burst(bp, 24, { cols: ['#b48cff', '#8af0ff', '#ffffff'], shape: 26, size: 0.2, speed: 4, life: 0.8 }); }
    if (kind === 'cave-in') { const c = G.game.cave; if (c) { prog.mark('cavesSeen', String(c.key)); prog.max('caves', prog.count('cavesSeen')); questCheck(); } }
    if (kind === 'tp') showToast('Whoosh! Teleported', 900);
    else if (kind === 'tp-alone') showToast('Use the wire tool (Circuits tab) to connect this teleporter to another one', 2500);
    else if (kind === 'cave-in') showToast('You found a cave! Look for gems and crystals. The gold ring takes you back up', 3500);
    else if (kind === 'cave-out') showToast('Back outside!', 1200);
    else if (kind === 'ouch') { showToast(arg || 'Ouch!', 1800); Sound.play('tp'); }
    else if (kind === 'spawn') {
      const k = arg.join(','); if (G.lastSpawnPad === k) return; G.lastSpawnPad = k;
      G.spawn = [arg[0] + 0.5, arg[1] + 1.5, arg[2] + 0.5]; if (!G.region) store.set('spawn6', JSON.stringify(G.spawn)); showToast('Spawn point set!', 1500);
    }
  }

  if (new URLSearchParams(location.search).has('debug')) { window.__funz = () => G; window.__lagTest = () => lagTest(); window.__play = (s, r) => play(s || { id: 'test', name: 'Test', vis: 'link', pw: '', mods: [], test: true }, r); }
  const NO_RENDER = new URLSearchParams(location.search).has('norender'); // for tests

  // testing a mod from the Mod Editor: ?modtest=<id>&at=x,y,z (offline, just you, nothing saved)
  { const q = new URLSearchParams(location.search), id = q.get('modtest');
    if (id) { const m = ModKit.loadAll().mods[id], at = (q.get('at') || '').split(',').map(Number);
      if (m) setTimeout(() => { if (!myName()) { const n = (() => { try { return (JSON.parse(localStorage.getItem('ultranautic.account') || 'null') || {}).name; } catch (e) { return null; } })(); if (n) $('nameInput').value = n; }
        play({ id: 'modtest', name: 'Testing ' + m.name, vis: 'link', pw: '', mods: [ModKit.clean(m)], test: true, at: at.length === 3 && at.every(isFinite) ? [at[0], at[1] + 1.5, at[2]] : null }); }, 400); } }

  // how much world is drawn round you (Settings > View distance). 'near': only the squares next to yours, the rest in fog
  // (a phone's default: every square is two draws, and the far ones were most of a phone's work)
  function viewWanted() { try { const v = localStorage.getItem('nautic.view'); if (v === 'near' || v === 'far') return v; } catch (e) {} return Device.type === 'phone' ? 'near' : 'far'; }
  function viewRadius() { return viewWanted() === 'near' ? 1 : Device.type === 'phone' ? 4 : Device.type === 'tablet' ? 5 : 6; }
  // ---------- loop ----------
  // the frame counter, on for everyone (Settings > Frame counter): frames a second, the game's own work per frame, how sharp it draws
  const FPS = { n: 0, t0: 0, work: 0, el: null };
  function fpsBox() { let on = false; try { on = localStorage.getItem('nautic.fps') !== '0'; } catch (e) {}
    if (on && !FPS.el) { FPS.el = document.createElement('div'); FPS.el.style.cssText = 'position:fixed;left:50%;top:2px;transform:translateX(-50%);z-index:99;font:12px monospace;color:#fff;background:rgba(0,0,0,.55);padding:1px 6px;pointer-events:none;white-space:pre;text-align:center'; document.body.appendChild(FPS.el); }
    if (!on && FPS.el) { FPS.el.remove(); FPS.el = null; } }
  fpsBox();
  // owner's lag test (Settings > Lag test): frames a second with one thing taken away at a time, to see on a real phone what costs most
  // ---------- the owner's signed group photo ----------
  // the owner's screen takes it (3D + names), signs it and sends it to everyone in the world
  function groupPhoto() {
    if (!G || !G.me.admin) return;
    const g3 = $('game'), w = Math.min(1280, g3.width), h = Math.round(w * g3.height / g3.width), pad = Math.round(w * 0.025), foot = Math.round(w * 0.08);
    const c = document.createElement('canvas'); c.width = w + pad * 2; c.height = h + pad + foot; const x = c.getContext('2d');
    x.fillStyle = '#f4ecd6'; x.fillRect(0, 0, c.width, c.height);
    // the 3D picture is read straight from the graphics chip: its alpha holds the glow mask, so a plain copy would come out empty
    const gl = G.game.gfx.gl || G.game.gfx.R.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, px = new Uint8Array(W * H * 4);
    gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const pc = document.createElement('canvas'); pc.width = W; pc.height = H; const pg = pc.getContext('2d'), id = pg.createImageData(W, H), row = W * 4;
    for (let y = 0; y < H; y++) { id.data.set(px.subarray((H - 1 - y) * row, (H - y) * row), y * row); } for (let i = 3; i < id.data.length; i += 4) id.data[i] = 255;
    pg.putImageData(id, 0, 0); x.drawImage(pc, pad, pad, w, h);
    { const k = w / (g3.clientWidth || w), fsz = Math.max(11, Math.round(13 * k)); x.font = '800 ' + fsz + 'px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; // everyone's name over their ball
      for (const q of G.players.values()) { if (q.ow && q.ow.inv && q !== G.me) continue; const sp = G.game.project(q.p[0], q.p[1] + (q.r || 0.45) + 0.6, q.p[2]); if (!sp || sp[2] > 70) continue;
        const tx = pad + sp[0] * k, ty = pad + sp[1] * k; if (tx < pad || tx > pad + w || ty < pad || ty > pad + h) continue; const tw = x.measureText(q.name).width + fsz;
        x.fillStyle = q.admin ? 'rgba(120,80,0,.8)' : 'rgba(0,0,0,.55)'; x.fillRect(tx - tw / 2, ty - fsz * 0.75, tw, fsz * 1.5); x.fillStyle = q.admin ? '#ffd27a' : '#fff'; x.fillText(q.name, tx, ty); } }
    x.textAlign = 'left';
    x.strokeStyle = 'rgba(0,0,0,.25)'; x.strokeRect(pad - 0.5, pad - 0.5, w + 1, h + 1);
    const fs = Math.round(foot * 0.5); x.fillStyle = '#a8700f'; x.font = 'italic 700 ' + fs + "px 'Segoe Script','Brush Script MT','Snell Roundhand',cursive"; x.textBaseline = 'middle'; x.fillText('Signed by Outernautica', pad, h + pad + foot / 2);
    x.fillStyle = '#6b5a3a'; x.font = '600 ' + Math.round(fs * 0.55) + 'px system-ui'; x.textAlign = 'right'; x.fillText('Horizons · ' + new Date().toLocaleDateString(), c.width - pad, h + pad + foot / 2);
    const img = c.toDataURL('image/jpeg', 0.82); gotPhoto(img, true); G.game.flash = 1;
    if (G.role === 'guest') Net.toKeeper({ t: 'gphoto', img }); else Net.toAll({ t: 'gphoto', img });
  }
  // a signed photo arrived (or the owner took it): show it, let them save it, and it's a hub badge
  function gotPhoto(img, mine) {
    try { const k = 'ultranautic.badges', b = JSON.parse(localStorage.getItem(k) || '{}'); if (!b['online.signed']) { b['online.signed'] = Date.now(); localStorage.setItem(k, JSON.stringify(b)); } } catch (e) {}
    const old = $('gphotoBox'); if (old) old.remove();
    const box = document.createElement('div'); box.id = 'gphotoBox'; box.style.cssText = 'position:fixed;inset:0;z-index:70;background:rgba(5,8,20,.7);display:flex;align-items:center;justify-content:center;padding:12px';
    const card = document.createElement('div'); card.style.cssText = 'background:#1b2035;color:#fff;border-radius:12px;padding:12px;max-width:min(92vw,720px);max-height:92vh;display:flex;flex-direction:column;gap:8px;font:600 14px system-ui;text-align:center';
    const t = document.createElement('div'); t.textContent = mine ? 'Your signed group photo was sent to everyone here' : 'Outernautica sent you a signed group photo! It\'s on your hub profile as a badge too';
    const im = document.createElement('img'); im.src = img; im.style.cssText = 'max-width:100%;max-height:62vh;object-fit:contain;border-radius:6px';
    const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:8px;justify-content:center';
    const save = document.createElement('a'); save.textContent = 'Save picture'; save.href = img; save.download = 'horizons-signed-photo.jpg'; save.className = 'pri'; save.style.cssText = 'padding:8px 16px;border-radius:8px;background:#ffd27a;color:#3a2600;text-decoration:none';
    const close = document.createElement('button'); close.textContent = 'Close'; close.style.cssText = 'padding:8px 16px;border-radius:8px;border:0;background:#3a4260;color:#fff;font:inherit'; close.onclick = () => box.remove();
    row.append(save, close); card.append(t, im, row); box.appendChild(card); document.body.appendChild(box);
  }
  let LAGT = null;
  async function lagTest() { if (LAGT || !G) return; const g = G.game, x = g.gfx, D = window.Detail, DM = D && D.mats, MT = typeof DetailProps !== 'undefined' && DetailProps.MT;
    const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:50%;top:40px;transform:translateX(-50%);z-index:99;font:12px monospace;color:#fff;background:rgba(0,0,0,.75);padding:4px 8px;white-space:pre;pointer-events:auto';
    document.body.appendChild(box); LAGT = { frozen: true }; const lines = [];
    const fps = async () => { await new Promise(r => setTimeout(r, 900)); let n = 0; const t0 = performance.now(); while (performance.now() - t0 < 1800) { await new Promise(r => requestAnimationFrame(r)); n++; } return n / ((performance.now() - t0) / 1000); };
    const vis = (ms, on) => { for (const m of ms) if (m) m.visible = on; };
    const U = x.U || {}, lp = [];
    const tests = [
      ['Everything', () => {}, () => {}],
      ['No detailed world', () => { if (D && D.group) D.group.visible = false; }, () => { if (D && D.group) D.group.visible = true; }],
      ['No leaves + flowers', () => DM && vis([DM.leaf, DM.needle, DM.blossom, DM.flower], false), () => DM && vis([DM.leaf, DM.needle, DM.blossom, DM.flower], true)],
      ['No grass blades', () => DM && vis([DM.blade], false), () => DM && vis([DM.blade], true)],
      ['No glass dome', () => MT && vis([MT.glass], false), () => MT && vis([MT.glass], true)],
      ['No lamp lights', () => { LAGT.noLamps = true; }, () => { LAGT.noLamps = false; }],
      ['No textures', () => { if (U.uTexOn) { lp.t = U.uTexOn.value; U.uTexOn.value = 0; } }, () => { if (U.uTexOn) U.uTexOn.value = lp.t; }],
      ['No creatures', () => { lp.c = g.crFar; g.crFar = 0.01; }, () => { g.crFar = lp.c; }],
      ['No clouds', () => { lp.m = g.maxClouds; g.maxClouds = 1; g.cloudFresh = true; }, () => { g.maxClouds = lp.m; g.cloudFresh = true; }],
      ['Half sharpness', () => { lp.s = g.scale; g.scale = (g.scale || 1) * 0.5; g.resize(); }, () => { g.scale = lp.s; g.resize(); }],
      ['Nothing drawn', () => { LAGT.noDraw = true; }, () => { LAGT.noDraw = false; }],
      ['Everything again', () => {}, () => {}], // phones slow down as they warm up: this shows how much
    ];
    for (const [name, off, on] of tests) { box.textContent = 'Lag test: ' + name + '...\n' + lines.join('\n'); try { off(); } catch (e) {} const f = await fps(); try { on(); } catch (e) {} lines.push(name.padEnd(20) + f.toFixed(1) + ' fps'); }
    lines.push((x.R ? x.R.getContext().getParameter(x.R.getContext().VIEWPORT).slice(2).join('x') : '') + ' · ' + (Math.round((g.scale || 1) * 100)) + '% sharp · tap to close');
    box.textContent = 'Lag test (screenshot this)\n' + lines.join('\n'); LAGT = null; box.onclick = () => box.remove(); }
  let last = performance.now();
  function loop(now) {
    if (!G || !G.running) return;
    if (FPS.el) { const w0 = performance.now(); FPS.n++; if (!FPS.t0) FPS.t0 = now; if (now - FPS.t0 >= 1000) { const g = G.game, sc = g.scale || 1; if (!FPS.gpu) { try { const gl = g.gfx.gl || (g.gfx.R && g.gfx.R.getContext()), x = gl.getExtension('WEBGL_debug_renderer_info'); FPS.gpu = (x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) || '?'; } catch (e) { FPS.gpu = '?'; } }
          const cv = g.canvas || {}; FPS.el.textContent = Math.round(FPS.n * 1000 / (now - FPS.t0)) + ' fps · ' + (FPS.work / FPS.n).toFixed(1) + ' ms work · ' + Math.round(sc * 100) + '% sharp' + (g.gfx && g.gfx.R && !g.gfx.R.shadowMap.enabled ? ' · no shadows' : '') + '\n' + FPS.gpu + ' · ' + cv.width + 'x' + cv.height + ' · ' + (g.gfx.calls || 0) + ' draws · ' + Math.round((g.gfx.lastTris || 0) / 1000) + 'k tris'; FPS.n = 0; FPS.work = 0; FPS.t0 = now; } FPS.w0 = w0; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    // keep it smooth: draw the 3D a bit smaller when frames are slow, sharper again when there's room
    { const P = G.perf || (G.perf = { t: 0, n: 0, sum: 0, good: 0 }); P.sum += (now - (P.last || now)) / 1000; P.last = now; P.n++;
      if (P.n >= 40 && !NO_RENDER && !LAGT) { const avg = P.sum / P.n, g = G.game; P.n = 0; P.sum = 0;
        // aim for 60 a second: below ~50 the 3D is drawn less sharp, down to the screen's own size (0.67 of the usual 1.5x);
        // phones still under 25 a second may go down to 0.55 (the owner chose that over staying slow).
        // only if it's still under 40 there do shadows go. A sharpness that turned out too slow isn't tried again for a minute.
        const hq = /[?&]hq/.test(location.search), floor = avg > 1 / 25 && Device.type !== 'computer' ? 0.55 : P.lowered ? 0.6 : 0.67, sc = g.scale || 1, ceil = P.ceilT > now ? P.ceil : 1;
        if (avg > 1 / 50 && sc > floor + 0.01) { if (P.rose && now - P.rose < 6000) { P.ceil = sc - 0.01; P.ceilT = now + 60000; } P.rose = 0; g.scale = Math.max(floor, sc - 0.08); g.resize(); P.good = 0; }
        else if (avg > 1 / 40 && !hq && !P.lowered && g.gfx.lower) { if (!g.gfx.lower()) P.lowered = true; P.good = 0; }
        else if (avg > 1 / 40 && !hq && g.gfx.lower) { P.lowered = true; }
        else if (avg < 1 / 57 && sc < Math.min(1, ceil) - 0.01) { if (++P.good >= 3) { g.scale = Math.min(1, ceil, sc + 0.08); g.resize(); P.good = 0; P.rose = now; } } else P.good = 0; } }
    const m = G.me, b = G.body, cam = G.game.cam;
    for (const k in G.effects) if (G.effects[k] < now) delete G.effects[k];
    let ix = 0, iy = 0;
    if (keys.has('a') || keys.has('arrowleft')) ix--; if (keys.has('d') || keys.has('arrowright')) ix++;
    if (keys.has('w') || keys.has('arrowup')) iy--; if (keys.has('s') || keys.has('arrowdown')) iy++;
    if (keys.has('q')) cam.yaw += dt * 2; if (keys.has('e')) cam.yaw -= dt * 2;
    if (stick.id !== null) { ix = stick.x; iy = stick.y; }
    G.nxInp = { ix, iy, up: keys.has(' ') || jumpHeld, down: keys.has('shift') || downHeld, pitch: G.game.cam.pitch }; // a BuildX mod's #control steers with these
    const blind = arenaStep(now, dt);
    const MP = G.nxPow ? Object.assign({}, G.modPow || {}, G.nxPow) : G.modPow || {};
    if (G.frozen || blind || MP.frozen) ix = iy = 0;
    if (m.fly && !m.admin) m.fly = false;
    const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
    const f = G.game.forward(), rt = [-f[1], f[0]], go = l > 0.12 ? 1 : 0;
    const input = { x: (rt[0] * ix - f[0] * iy) * go, z: (rt[1] * ix - f[1] * iy) * go,
      jump: !G.frozen && !blind && !MP.frozen && (keys.has(' ') || jumpHeld), up: keys.has(' ') || jumpHeld, down: keys.has('shift') || downHeld };
    const gset = new Set(m.gadget && m.gadget !== 'none' ? [m.gadget] : []), gfx = gadgetFx(m.gadget);
    if (gfx) { if (gfx.float) gset.add('balloon'); if (gfx.glide) gset.add('glider'); if (gfx.dive) gset.add('snorkel'); if (gfx.glow) gset.add('lantern'); }
    if ((G.ship && G.ship.st === 'fly') || (window.NAUTIC_GC && Flight.flying)) { ix = stick.id !== null ? stick.x : ix; }
    if (window.NAUTIC_GC) G.game.shipHook = Flight.hook;
    const flown = window.NAUTIC_GC && Flight.step(dt, ix, iy, input.up, input.down), fo = window.NAUTIC_GC ? Flight.opts() : {};
    for (const k of m.og || []) gset.add(k);
    if (G.chase && !G.chase.update(dt, b, now, G.nail)) endChase();
    if (G.game.park) G.game.park.update(dt, b, input, now, parkUI);
    const fishing = G.game.pier && G.game.pier.update(dt, b, input, now, gameUI, { night: G.dark > 0.3, rain: (G.game.rain || 0) > 0.3 });
    const skyHold = G.game.sky && G.game.sky.update(dt, b, now, gameUI, G.game.cam);
    if (!fishing && !skyHold && !flown && !shipStep(dt, ix, iy, input.up, input.down)) G.game.step(b, input, dt, { size: OWNER_SIZES[(m.ow || {}).sz] ? OWNER_SIZES[m.ow.sz][1] : 1, ograv: OWNER_GRAVS[G.ow.grav][1], eva: fo.eva, inShip: fo.inShip, fly: m.fly, big: !!G.effects.big || !!MP.big, fast: !!G.effects.fast, superJump: !!G.effects.superJump, g: gset, fx, mod: { speed: (gfx && gfx.speed || 1) * (MP.speed > 0 ? Math.min(MP.speed, 6) : 1) * (OWNER_SPEEDS[(m.ow || {}).sp] ? OWNER_SPEEDS[m.ow.sp][1] : 1), jump: (gfx && gfx.jump || 1) * (MP.jump > 0 ? Math.min(MP.jump, 8) : 1), gravity: MP.gravity != null ? Math.max(0, Math.min(MP.gravity, 5)) : null } });
    modsFrame(dt);
    ownerFrame(dt, now, b, m);
    if (G.chase && G.chase.anchor) { b.p = [...G.chase.anchor]; b.v = [0, 0, 0]; }
    if (!fishing && !skyHold && G.game.arena && G.game.arena.bounce(b)) Sound.play('boost');
    const RR = G.game.realmAt(b.p);
    if (RR && RR.kind !== 'orbit' && b.p[1] < RR.o[1] - 70) { b.p = [...RR.start]; b.v = [0, 0, 0]; showToast('Whoops! Back to the start', 1200); }
    else if (!RR && (G.game.cave && G.game.cave.ship ? b.p[1] < G.game.cave.o[1] - 30 : (b.p[1] < -780 || (b.p[1] < -60 && b.p[1] > -150) || (G.game.cave && b.p[1] < G.game.cave.o[1] - 30)))) { respawn(); showToast('Oops! Back to your spawn point', 1500); }
    m.p = b.p; m.R = b.R; m.r = b.r; m.tp = b.p; m.glow = !!G.effects.glow || gset.has('lantern') || gset.has('aura'); m.big = !!G.effects.big;
    const realmKey = q => { for (const k in REALMS) { const o = REALMS[k].o, h = REALMS[k].half || [420, 320]; if (Math.abs(q[0] - o[0]) < h[0] && Math.abs(q[2] - o[2]) < h[0] && Math.abs(q[1] - o[1]) < h[1]) return k; } return null; };
    const a = 1 - Math.pow(0.0008, dt); // others glide to where they are and roll
    for (const p of G.players.values()) if (p !== m) {
      if (!p.tp || !p.tp.every(Number.isFinite)) p.tp = [...p.p];
      // a big jump (going into or out of a cave, a teleport, a portal) is shown as a jump: gliding there flew the ball
      // through the ground at crazy speed, so it looked invisible and super fast to everyone else
      const jd = Math.hypot(p.tp[0] - p.p[0], p.tp[1] - p.p[1], p.tp[2] - p.p[2]);
      if (jd > 300 || (jd > 20 && ((p.tp[1] < -60) !== (p.p[1] < -60) || G.game.caveAt(p.tp) !== G.game.caveAt(p.p) || realmKey(p.tp) !== realmKey(p.p)))) { p.p = [...p.tp]; p._lp = null; }
      const ox = p.p[0], oz = p.p[2];
      for (let i = 0; i < 3; i++) p.p[i] += (p.tp[i] - p.p[i]) * a;
      const tr = (p.big ? 0.8 : 0.45) * (OWNER_SIZES[(p.ow || {}).sz] ? OWNER_SIZES[p.ow.sz][1] : 1); p.r = (p.r || 0.45) + (tr - (p.r || 0.45)) * Math.min(1, dt * 6);
      G.game.rollBy(p, p.p[0] - ox, p.p[2] - oz, p.r);
    }
    activities(now);
    track(now, dt);
    // if someone keeps pushing but isn't getting anywhere, remind them about the flag button
    if (now - (G.stuckAt || 0) > 2500) {
      const sp = G.stuckP || b.p, moved = Math.hypot(b.p[0] - sp[0], b.p[1] - sp[1], b.p[2] - sp[2]);
      if (G.stuckPush > 100 && moved < 0.6 && !m.fly && !G.frozen) showToast('Stuck? Jump, or tap the flag button to go back to your spawn point', 3500);
      G.stuckAt = now; G.stuckP = [...b.p]; G.stuckPush = 0;
    }
    if (go) G.stuckPush = (G.stuckPush || 0) + 1;
    G.game.animParts(dt);
    if (G.role !== 'guest' && now - G.lastCirc > 100) { // the keeper runs all the circuits
      G.lastCirc = now;
      if (G.circ.step([...G.players.values()].map(p => p.p))) { G.game.setPower(new Set(G.circ.on)); sendPower(); G.dirty = true; }
    }
    G.game.updateCreatures(dt, m, [...G.players.values()], G.wasNight, worldT() % 100000);

    if (G.role === 'guest' && G.myId && now - G.lastSend > 66) {
      G.lastSend = now; Net.toKeeper({ t: 'pos', p: b.p.map(v => +v.toFixed(2)), fl: !!m.fly, big: m.big, gl: m.glow, sh: typeof m.ship === 'string' ? m.ship : !!m.ship });
      if (now - G.lastHeard > 12000 && !G.welcomeWait) reconnect();
    }
    // the world split in two (we started it under a backup name while the first one didn't answer, and now it does):
    // join that one, our players follow (Net.earlierAlive)
    if (G.role === 'keeper' && !G.test && !G.reconnecting && now - (G.mergeAt || 0) > 30000 && Net.earlierAlive) {
      G.mergeAt = now; const g0 = G; Net.earlierAlive().then(ok => { if (ok && G === g0 && G.role === 'keeper' && !G.reconnecting) { saveWorld(); reconnect(true); } });
    }
    // offline because the world couldn't be reached: quietly try again every minute
    if (G.role === 'offline' && !G.test && !G.reconnecting && G.offlineAt && now - G.offlineAt > 60000) reconnect(true);
    if (G.role === 'keeper' && now - G.lastState > 66) {
      G.lastState = now;
      Net.toAll({ t: 'state', phase: dayPhase(), wt: worldT(), p: [...G.players.values()].map(p => [p.id, +p.p[0].toFixed(2), +p.p[1].toFixed(2), +p.p[2].toFixed(2), !!p.fly, !!p.big, !!p.glow, typeof p.ship === 'string' ? p.ship : !!p.ship]) });
    }

    const RTp = G.region && regionTheme(G.region), ph = RTp && RTp.phase != null ? RTp.phase : dayPhase(), sun = Math.cos(ph * Math.PI * 2); // Lantern Drift is always at dusk
    const dark = Math.max(0, Math.min(0.72, (-sun + 0.15) * 0.85)); G.dark = dark;
    const hrs = (ph * 24 + 12) % 24;
    const night = dark > 0.3; if (night !== G.wasNight) { G.wasNight = night; $('clockIc').innerHTML = icon(night ? 'moon' : 'sun', 15); }
    $('clockT').textContent = String(Math.floor(hrs)).padStart(2, '0') + ':' + String(Math.floor((hrs % 1) * 60)).padStart(2, '0');
    if ($('placeT').textContent !== (G.game.place || '')) $('placeT').textContent = G.game.place || '';
    if (window.Climate && Climate.on) climateTick(dt, b);
    const chips = Object.entries(G.effects).map(([k, t]) => ({ fast: 'Speed', big: 'Big', superJump: 'Super jump', glow: 'Glow' }[k] + ' ' + Math.ceil((t - now) / 1000) + 's'));
    if (G.chase) { const C = G.chase, left = Math.max(0, C.T - (now - C.t0) / 1000); chips.unshift((C.alive > 0.05 ? EF_NAMES[C.ef] + ' tornado ' + Math.round(C.near) + ' m' : 'Storm chase · a tornado is forming…') + ' · ' + Math.floor(C.score) + ' pts · ' + Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0') + (G.nail ? ' · nailed down' : '')); if (C.msg) chips.unshift(C.msg.text); }
    { const pc = G.game.park && G.game.park.chip(); if (pc) chips.unshift(pc); }
    for (const c of [G.game.sky && G.game.sky.chip(), G.game.pier && G.game.pier.chip(), mgChip()]) if (c) chips.unshift(c);
    if (G.nxQuest) chips.unshift('Quest · ' + G.nxQuest);
    if (G.race) chips.unshift('Race ' + ((now - G.race.start) / 1000).toFixed(1) + 's · ring ' + (G.race.next + 1) + '/12');
    const ct = chips.join('  ·  '); if ($('effects').textContent !== ct) $('effects').textContent = ct;
    $('effects').classList.toggle('hidden', !ct);

    G.game.updateCamera(G.spec && G.players.get(G.spec) ? G.players.get(G.spec).p : b.p, dt);
    if (window.NXRun && NXRun.on) { // a BuildX mod: run its frame and do what it did to the player
      const o = NXRun.frame(dt, G.game, b, b.grounded, [{ p: b.p, r: b.r }, ...G.players.values()].filter(q => q !== G.me), G.nxInp);
      if (o) {
        if (o.inv) { G.nxInv = o.inv; renderSlots(); }
        G.me.nxHide = !!(o.ride && o.hide);
        if (o.ride) { b.p = o.ride; b.v = [0, 0, 0]; b.grounded = true; b.tpCool = 0.5; } // driving something in the mod: your ball rides on it
        else if (o.dead) respawn();
        else { if (o.teleport) { b.p = o.teleport; b.v = [0, 0, 0]; b.tpCool = 0.5; } if (o.vel) { b.v = o.vel.map(v => clamp(v, -120, 120)); b.grounded = false; } }
        const np = {}; if (o.speed !== 1) np.speed = o.speed; if (o.jump !== 1) np.jump = o.jump; if (o.frozen) np.frozen = true; if (G.nxGrav != null) np.gravity = G.nxGrav; G.nxPow = np;
      }
    }
    if (window.Cumulus) Cumulus.tick(G, dt, now);
    if (window.Lorinix) Lorinix.tick(G, dt, now);
    if (window.Riebeck) Riebeck.tick(G, dt, now);
    if (window.Bases) Bases.tick(G, dt, now);
    if (window.Detail) Detail.tick(G, dt);
    let cursor = null;
    if (mouse && G.myId && !drags.size && G.building) { const k = curTool(); const t = target(mouse.x, mouse.y, k === 0 || k === 'wire' || k === 'cut' ? 'pick' : 'place'); if (t) cursor = t; }
    const items = G.game.nearbyItems(b.p).filter(it => !G.taken.has(it.id) && !(it.type === 'trophy' && G.inv.trophy));
    if (LAGT && LAGT.noLamps) G.game.noLamps = true; else if (G.game.noLamps) G.game.noLamps = false;
    if (!NO_RENDER && !(LAGT && LAGT.noDraw)) G.game.render([...G.players.values(), ...G.mgBots.values()], m, { now, dt, dark, cu: window.Cumulus, chase: G.chase, shipPitch: G.ship ? G.ship.pitch : 0, shipFx: G.ship && G.ship.st !== 'fly' ? { p: G.ship.p, hd: G.ship.hd, pitch: G.ship.pitch || 0, open: G.ship.open || 0, id: G.ship.id } : null, sunAngle: ph * Math.PI * 2 + Math.PI / 2, cursor, items, race: G.race, wireFrom: G.wireFrom, budget: Device.type === 'phone' ? 7 : 10 });
    if (G.photoWant) { G.photoWant = false; try { groupPhoto(); } catch (e) { console.warn(e); } }
    if (FPS.el && FPS.w0) { FPS.work += performance.now() - FPS.w0; FPS.w0 = 0; }
    requestAnimationFrame(loop);
  }
})();
