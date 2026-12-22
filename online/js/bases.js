// Underground bases (owner beta: the Outernautica account only, window.NAUTIC_BETA, until it is released).
// Deploy a base pole where you stand (after an "are you sure"), plan your base in the base editor (rooms, halls,
// ways in and out, special rooms, stuff), and it is built under the pole. Only you can go in: roll onto the hatch by
// your pole (or your secret hatch or lift), or teleport in from the Base menu. Inside, decorate freely.
// Saved on this device (localStorage nautic.base1). The models and the builder are in js/base-kit.js.
const Bases = window.Bases = {
  on: false, h: null, data: null, cave: null, M: null, pads: [], surf: null, ents: [], lock: null, ed: null, place: null, thumbs: new Map(), dropT: 0, holdAt: null,
  KEY: 'nautic.base1',
  init(h) {
    this.h = h; this.on = !!window.NAUTIC_BETA; if (!this.on) return;
    this.data = this.load(); this.ui();
  },
  load() { try { const d = JSON.parse(localStorage.getItem(this.KEY) || 'null'); if (d && Array.isArray(d.pieces)) { d.stuff = Array.isArray(d.stuff) ? d.stuff : []; return d; } } catch (e) {} return null; },
  save() { try { if (this.data) localStorage.setItem(this.KEY, JSON.stringify(this.data)); else localStorage.removeItem(this.KEY); } catch (e) {} },
  region(G) { return (G && G.region) || 'berekor'; },
  here(G) { return !!(this.data && this.data.region === this.region(G)); },
  inside(G) { return !!(G && G.game && this.cave && G.game.cave === this.cave); },
  busy(G) { return !G || G.chase || G.mg || G.race; },

  // ---------- building the base in the world ----------
  // the base sits deep under the pole: its middle cell is right under it
  origin() { const d = this.data; return [d.x, BK.Y, d.z]; },
  rebuild(G) {
    const gm = G && G.game; if (!gm || !this.data) return; const gx = gm.gfx;
    if (this.M) for (const m of Object.values(this.M)) gx.free(m);
    const o = this.origin(), K = new BKit(true); K.push(o); bkBuild(this.data.pieces, this.data.stuff, { K }); K.pop();
    this.M = K.build(gx); this.pads = K.pads; this.lights = K.lights;
    let tp = 0; for (const p of this.pads) if (p.kind === 'tp') p.n = tp++;
    const grid = new TriGrid(); grid.add(K.c.tris, { base: true });
    const self = this;
    this.cave = { key: 'base', name: 'Your base', o: [o[0], o[1], o[2]], bugs: true, items: [], lights: this.lights, grid, ch: [], exit: [0, -1e7, 0], ex: { p: [o[0], 0, o[2]], r: 1 }, mesh: null, base: true,
      look: { fog: [0.045, 0.04, 0.038], amb: [0.36, 0.34, 0.32], gnd: [0.2, 0.18, 0.17], fogD: 1 / 150 },
      floor() { return o[1]; }, ceil() { return o[1] + BK.H + 3; }, tris(x, z, r, out) { grid.near(x, z, r, out); }, draw(G2) { self.drawInside(G2); } };
    gm.caves.set('base', this.cave); this.forG = gm; this.surfDirty = true;
  },
  // ways in from the ground (the pole's hatch, secret hatches, lift houses) and where each way out comes up
  ways(G) {
    const d = this.data, T = G.game.T, out = [], C = BK.C;
    for (const p of d.pieces) { const P = BK_PIECES[p[0]]; if (!P || !P.way) continue; const f = bkFoot(p); if (!f) continue;
      const lx = (p[1] + f.W / 2 - 0.5 - (BK.N - 1) / 2) * C, lz = (p[2] + f.H / 2 - 0.5 - (BK.N - 1) / 2) * C;
      const x = P.way === 'main' ? d.x : d.x + lx, z = P.way === 'main' ? d.z : d.z + lz, gy = Math.max(T.ground(x, z), SEA);
      out.push({ way: P.way, x, z, gy, lx, lz, r: p[3] }); }
    return out;
  },
  buildSurface(G) {
    const gm = G.game, gx = gm.gfx; if (this.S) for (const m of Object.values(this.S)) gx.free(m); this.S = null; this.ents = [];
    if (!this.data || !this.here(G)) return; const K = new BKit(true), W = this.ways(G);
    for (const w of W) { K.push([w.x, w.gy, w.z]);
      if (w.way === 'main') bkPole(K, this.h.color ? this.h.color() : '#5b6cff');
      else if (w.way === 'secret') bkSecretHatch(K);
      else if (w.way === 'lift') bkLiftHouse(K, w.r);
      K.pop(); if (w.way !== 'pod') this.ents.push(w); }
    this.S = K.build(gx); this.sGrid = new TriGrid(); this.sGrid.add(K.c.tris, { base: true }); this.surfDirty = false; this.surfFor = gm;
  },

  // ---------- each frame ----------
  tick(G, dt, now) {
    if (!this.on || !G || !G.game || !G.body) return;
    const gm = G.game, b = G.body;
    if (this.data && this.forG !== gm && this.here(G)) { this.M = null; this.S = null; this.rebuild(G); }
    if (this.data && (this.surfDirty || this.surfFor !== gm)) this.buildSurface(G);
    if (this.dropT > 0) this.dropT = Math.max(0, this.dropT - dt);
    if (this.ed || this.holdAt) { const p = this.holdAt || b.p; b.p = [...p]; b.v = [0, 0, 0]; }
    const inside = this.inside(G);
    document.body.classList.toggle('inBase', inside);
    if (this.btns) this.btns.classList.toggle('hidden', !inside || !!this.ed);
    if (!this.data) return;
    // solid surface things (pole, lift house)
    if (!inside && this.sGrid && this.here(G)) { const tris = []; this.sGrid.near(b.p[0], b.p[2], b.r + 0.5, tris); for (const t of tris) { if (b.p[1] + b.r < t.ylo || b.p[1] - b.r > t.yhi) continue; gm.push(b, closestOnTri(b.p, t[0], t[1], t[2])); } }
    if (this.lock && Math.hypot(b.p[0] - this.lock[0], b.p[2] - this.lock[2]) > 4) this.lock = null;
    if (b.tpCool > 0 || this.ed) return;
    if (!inside) { // roll onto one of your hatches to go in
      if (!this.here(G) || this.busy(G) || this.lock) return;
      for (const w of this.ents) if (Math.hypot(b.p[0] - w.x, b.p[2] - w.z) < (w.way === 'lift' ? 1.1 : 1.25) && Math.abs(b.p[1] - w.gy) < 2.5) { this.goIn(G, w.way); return; }
      return;
    }
    // inside: the pads
    if (b.p[1] < BK.Y - 25) { this.goIn(G, 'main', true); return; }
    for (const p of this.pads) {
      const d = Math.hypot(b.p[0] - p.p[0], b.p[2] - p.p[2]); if (d > (p.kind === 'out' ? 0.8 : 0.9) || Math.abs(b.p[1] - p.p[1]) > 1.6) continue;
      if (p.kind === 'out') { this.goOut(G, p.to); return; }
      if (p.kind === 'bounce') { b.v[1] = 17; b.grounded = false; b.tpCool = 0.4; this.h.Sound.play('boost'); return; }
      if (p.kind === 'tp') { const all = this.pads.filter(q => q.kind === 'tp'); if (all.length < 2) { this.h.toast('Put down another teleporter pad to go between them', 2200); b.tpCool = 2; return; } const q = all[(p.n + 1) % all.length]; b.p = [q.p[0], q.p[1] + 1, q.p[2]]; b.v = [0, 0, 0]; b.tpCool = 1.5; this.h.Sound.play('tp'); return; }
    }
  },
  sync(G) { if (G.me) { G.me.p = G.body.p; G.me.tp = G.body.p; } }, // the drawn ball follows straight away
  goIn(G, way, quiet) {
    if (!this.data || !this.cave) return; const b = G.body, pad = this.pads.find(p => p.kind === 'out' && p.to === way) || this.pads.find(p => p.kind === 'out' && p.to === 'main'); if (!pad) return;
    const s = pad.spawn || [pad.p[0], pad.p[1] + 1, pad.p[2] - 2]; b.p = [s[0], s[1], s[2]]; b.v = [0, 0, 0]; b.path = null; b.tpCool = 1.2; b.caveLock = null;
    G.game.cave = this.cave; this.sync(G); if (!quiet) this.h.Sound.play(way === 'lift' ? 'beamDown' : 'rampClose');
  },
  goOut(G, way) {
    const b = G.body, W = this.ways(G), w = W.find(q => q.way === way) || W.find(q => q.way === 'main'); if (!w) return;
    G.game.cave = null; b.caveLock = null; b.path = null; b.tpCool = 1.2; b.v = [0, 0, 0];
    if (way === 'pod') { b.p = [w.x, w.gy + 3, w.z]; this.sync(G); b.v = [0, 46, 0]; b.grounded = false; b.boostT = 3; this.h.Sound.play('shipTakeoff'); this.h.toast('Whoosh!', 1200); return; }
    // come up next to the hatch, on the side away from the pole
    const a = way === 'main' ? Math.atan2(G.game.cam.target[2] - w.z, G.game.cam.target[0] - w.x) : 0, T = G.game.T;
    const x = w.x + Math.cos(a) * 2.6, z = w.z + Math.sin(a) * 2.6; b.p = [x, Math.max(T.ground(x, z), SEA) + 1.4, z]; this.sync(G); this.lock = [w.x, 0, w.z];
    this.h.Sound.play(way === 'lift' ? 'beamUp' : 'rampOpen');
  },

  // names over the hatches outside, and over the ways out inside
  signs(gm) {
    if (!this.on || !this.data) return []; const G = this.h.G();
    if (gm.cave && gm.cave === this.cave) return this.pads.filter(p => p.label).map(p => ({ p: [p.p[0], p.p[1] + (p.to === 'pod' ? 3.6 : 2.2), p.p[2]], t: p.label }));
    if (gm.cave || !G || !this.here(G) || this.surfFor !== gm) return [];
    return this.ents.map(w => ({ p: [w.way === 'main' ? w.x + 1.65 : w.x, w.gy + (w.way === 'main' ? 8 : w.way === 'lift' ? 4.4 : 1.6), w.z], t: w.way === 'main' ? 'Your base' : w.way === 'lift' ? 'Lift to your base' : 'Secret hatch' }));
  },
  // ---------- drawing ----------
  drawMats(Gx, M, model) {
    if (!M) return; Gx.flat(0);
    for (const k in BK_MATS) { if (k === 'glass' || !M[k]) continue; const shiny = k === 'metal' || k === 'hull'; Gx.tex(BK_MATS[k]); Gx.mat(0, shiny ? 0.12 : 0.05, shiny ? 0.55 : k === 'deck' ? 0.3 : 0.12); Gx.draw(M[k], model || null); }
    if (M.glass) { Gx.tex(0); Gx.mat(0, 0.4, 0.9); Gx.blend(true); Gx.depthWrite(false); Gx.draw(M.glass, model || null); Gx.depthWrite(true); Gx.blend(false); }
    Gx.flat(1); Gx.mat(0, 0, 0.06); Gx.tex(2);
  },
  drawInside(Gx) { this.drawMats(Gx, this.M); },
  draw(gm, Gx, vis) {
    if (!this.on || !this.data) return;
    if (gm.cave === this.cave && this.cave) { this.drawGhost(gm, Gx); return; }
    if (gm.under || !this.S || this.surfFor !== gm) return;
    const W = this.ents.find(w => w.way === 'main'); if (W && !vis(W.x, W.z, 600, 12)) return;
    if (this.dropT > 0) { const k = this.dropT / 0.7; this.drawMats(Gx, this.S, M4.model([0, 40 * k * k, 0])); } else this.drawMats(Gx, this.S);
  },
  drawGhost(gm, Gx) {
    const P = this.place; if (!P || !this.lastG) return; const s = this.spot(this.lastG); if (!s) return;
    const key = 'ghost:' + P.k; let m = this.thumbs.get(key); if (!m) { const K = new BKit(false); bkStuff(K, P.k, 0, 0, 0); m = K.build(gm.gfx); this.thumbs.set(key, m); }
    const ok = s.ok, M = M4.model([s.x, s.y + 0.01, s.z], M4.rotY(P.r));
    Gx.flat(0); Gx.tex(0); Gx.mat(1, 0.3, 0.3); Gx.blend(true); Gx.depthWrite(false);
    for (const k in m) Gx.draw(m[k], M, 0.55, ok ? [0.7, 1, 0.85] : [1, 0.5, 0.5], 0.25);
    Gx.depthWrite(true); Gx.blend(false); Gx.flat(1); Gx.mat(0, 0, 0.06); Gx.tex(2);
  },
  // a picture of some meshes, drawn off screen (for the editor's lists and its 3D view)
  snap(cv, M, tg, r, yaw = 0.8, pitch = 0.75, bg = [0.07, 0.085, 0.12]) {
    const G = this.h.G(); if (!G || !G.game) return false; const gm = G.game, Gx = gm.gfx; if (!Gx.isThree || !Gx.S) return false;
    const w = cv.width, h = cv.height, dist = r / Math.tan(0.36) * 1.05, OFF = [0, -6000, 0]; tg = [tg[0] + OFF[0], tg[1] + OFF[1], tg[2] + OFF[2]]; // drawn far below the world, so nothing of it shows
    if (!this.rt || this.rt.width !== w || this.rt.height !== h) { if (this.rt) this.rt.dispose(); this.rt = new THREE.WebGLRenderTarget(w, h); this.rtBuf = new Uint8Array(w * h * 4); }
    const eye = [tg[0] + Math.cos(yaw) * Math.cos(pitch) * dist, tg[1] + Math.sin(pitch) * dist, tg[2] + Math.sin(yaw) * Math.cos(pitch) * dist];
    const proj = M4.persp(0.72, w / h, Math.max(0.3, dist - r * 3), dist + r * 3), view = M4.lookAt(eye, tg, [0, 1, 0]), lp = new Float32Array(32), lc = new Float32Array(24);
    const S = { ...Gx.S, proj, view, vp: M4.mul(proj, view), eye, focus: tg, sun: [0.42, 0.78, 0.46], sunC: [1.15, 1.1, 1.0], sky: [0.55, 0.56, 0.62], ground: [0.25, 0.24, 0.26], fog: bg, fogD: 0, lp, lc, night: 0, shadows: false };
    Gx.begin(S); Gx.clear(bg); Gx.fog(0); this.drawMats(Gx, M, M4.model(OFF)); Gx.target = this.rt; Gx.end(); Gx.target = null;
    Gx.R.readRenderTargetPixels(this.rt, 0, 0, w, h, this.rtBuf);
    const g = cv.getContext('2d'), img = g.createImageData(w, h), B = this.rtBuf, O = img.data;
    for (let y = 0; y < h; y++) { const src = (h - 1 - y) * w * 4; O.set(B.subarray(src, src + w * 4), y * w * 4); }
    for (let i = 3; i < O.length; i += 4) O[i] = 255; g.putImageData(img, 0, 0); return true;
  },
  // a card's picture: a piece standing alone, or one piece of stuff on a bit of floor
  thumb(cv, kind, k) {
    const key = kind + ':' + k + ':' + cv.width; if (this.thumbs.has(key)) { cv.getContext('2d').drawImage(this.thumbs.get(key), 0, 0); return; }
    const G = this.h.G(); if (!G || !G.game) return; const gx = G.game.gfx; let M, tg, r;
    if (kind === 'piece') { const P = BK_PIECES[k]; const K = new BKit(false); bkBuild([[k, 0, 0, 0]], [], { K, open: true }); M = K.build(gx); const c0 = bkCellC(0, 0); tg = [c0[0] + (P.w - 1) * BK.C / 2, 0.5, c0[1] + (P.h - 1) * BK.C / 2]; r = Math.max(P.w, P.h) * BK.C * 0.47; }
    else { const d = BK_STUFF[k], K = new BKit(false); K.cyl('wood', 0, -0.05, 0, Math.max(d.b[0], d.b[1]) + 0.5, Math.max(d.b[0], d.b[1]) + 0.5, 0.05, 28, '#7a5a40'); bkStuff(K, k, 0, 0, 0); M = K.build(gx); tg = [0, Math.min(1.5, d.b[2] * 0.5), 0]; r = Math.max(d.b[0] * 1.3, d.b[1] * 1.3, d.b[2] * 0.72, 0.6) + 0.4; }
    const ok = this.snap(cv, M, tg, r, kind === 'piece' ? 0.8 : -1.0, kind === 'piece' ? 0.85 : 0.45); for (const m of Object.values(M)) gx.free(m);
    if (ok) { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); this.thumbs.set(key, c); }
  },

  // ---------- menus ----------
  el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; },
  ask(q, yes, yesLabel = 'Yes', noLabel = 'Cancel') { const w = this.el('div', 'bxAsk', '<div><p></p><span><button class="mini">' + noLabel + '</button><button class="mini go">' + yesLabel + '</button></span></div>'); w.querySelector('p').textContent = q; const [no, ok] = w.querySelectorAll('button'); no.onclick = () => w.remove(); ok.onclick = () => { w.remove(); yes(); }; document.body.appendChild(w); },
  ui() {
    const $ = id => document.getElementById(id);
    // the Base button with the other round buttons
    const btn = this.el('button'); btn.id = 'baseBtn'; btn.title = 'Your base (H)'; btn.innerHTML = icon('base', 22); btn.onclick = () => this.menu(); const sb = $('sideBtns'); if (sb) sb.appendChild(btn);
    addEventListener('keydown', e => { if (e.code === 'KeyH' && !e.ctrlKey && !e.metaKey && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '') && this.h.G()) this.menu(); });
    // the menu
    const m = this.el('div', 'xPanel hidden', '<div class="aHead"><b>Your base</b><button class="iconBtn">' + icon('close', 18) + '</button></div><div class="xBody"></div>'); m.id = 'baseMenu';
    m.querySelector('.iconBtn').onclick = () => m.classList.add('hidden'); ($('hud') || document.body).appendChild(m); this.mBox = m;
    // buttons while inside
    const bb = this.el('div', 'hidden'); bb.id = 'baseBtns'; bb.innerHTML = '<button data-a="deco">' + icon('sofa', 20) + '<span>Decorate</span></button><button data-a="edit">' + icon('build', 20) + '<span>Edit base</span></button><button data-a="out">' + icon('up', 20) + '<span>Go up</span></button>';
    bb.onclick = e => { const b = e.target.closest('button'); if (!b) return; const G = this.h.G(); if (!G) return; if (b.dataset.a === 'deco') this.decoMenu(); else if (b.dataset.a === 'edit') this.editor(false); else this.goOut(G, 'main'); };
    ($('hud') || document.body).appendChild(bb); this.btns = bb;
    // the place bar (decorating)
    const pb = this.el('div', 'hidden', '<span></span><button class="mini">Turn</button><button class="mini go">Put it here</button><button class="mini">Cancel</button>'); pb.id = 'basePlace'; ($('hud') || document.body).appendChild(pb); this.pBar = pb;
    pb.children[1].onclick = () => { if (this.place) this.place.r = (this.place.r + Math.PI / 4) % (Math.PI * 2); };
    pb.children[2].onclick = () => this.putDown();
    pb.children[3].onclick = () => { const P = this.place; if (P && P.was) { this.data.stuff.push(P.was); this.save(); this.rebuild(this.h.G()); } this.endPlace(); };
    // the decorate list
    const d = this.el('div', 'xPanel wide shipMenu hidden', '<div class="aHead"><b>Decorate your base</b><button class="iconBtn">' + icon('close', 18) + '</button></div><div class="xBody"></div>'); d.id = 'baseDeco';
    d.querySelector('.iconBtn').onclick = () => d.classList.add('hidden'); ($('hud') || document.body).appendChild(d); this.dBox = d;
  },
  menu() {
    const G = this.h.G(), m = this.mBox; if (!m) return; if (!m.classList.contains('hidden')) { m.classList.add('hidden'); return; } m.classList.remove('hidden');
    const body = m.querySelector('.xBody'); body.textContent = ''; const p = t => { const e = this.el('p', 'xDim'); e.textContent = t; body.appendChild(e); return e; };
    const row = this.el('div', 'baseRow'); const btn = (t, f, cls = 'mini') => { const b = this.el('button', cls); b.textContent = t; b.onclick = () => { m.classList.add('hidden'); f(); }; row.appendChild(b); return b; };
    if (!this.data) {
      p('Deploy a base pole where you are standing. Then plan your underground base: rooms, halls, ways in and out, special rooms and stuff. It gets built deep under the pole, and only you can go in.');
      btn('Deploy base pole here', () => this.deployAsk(), 'mini go');
    } else {
      const d = this.data, R = (typeof REGIONS !== 'undefined' && REGIONS[d.region]) || { name: d.region }, n = d.pieces.length;
      p('Your base is under your pole in ' + R.name + '. ' + n + (n === 1 ? ' room' : ' rooms and halls') + ', ' + d.stuff.length + ' things put down by you.');
      if (!this.inside(G)) btn('Teleport to my base', () => this.teleport(), 'mini go');
      btn('Edit base', () => this.editor(false));
      if (this.inside(G)) btn('Decorate', () => this.decoMenu());
      btn('Move the pole here', () => this.moveAsk());
      btn('Pack up the base', () => this.ask('Pack up your whole base? Everything in it is gone for good.', () => this.ask('Really pack it up? This can\'t be undone.', () => this.packUp(), 'Pack it up')), 'mini');
    }
    body.appendChild(row);
  },
  canDeploy(G, quiet) {
    const say = t => { if (!quiet) this.h.toast(t, 2600); return false; };
    if (!G || !G.game || !G.body) return false; if (this.busy(G)) return say('You can put down a base when this game is over');
    const gm = G.game, b = G.body; if (gm.cave || gm.realm || gm.under) return say('Put your base pole down outside, on the ground');
    if (typeof Flight !== 'undefined' && (Flight.inside || Flight.flying)) return say('Get out of your ship first');
    const g = gm.T.ground(b.p[0], b.p[2]); if (g < SEA + 0.5) return say('Find dry ground for your base pole');
    if (b.p[1] - g > 3) return say('Land on the ground first');
    if (typeof nearStation === 'function' && nearStation(b.p[0], b.p[2])) return say('You can\'t put a base by the station');
    if (Math.hypot(b.p[0], b.p[2]) < 60 && this.region(G) === 'berekor') return say('Move a bit away from the spawn plaza first');
    return true;
  },
  deployAsk() {
    const G = this.h.G(); if (!this.canDeploy(G)) return;
    this.ask('Deploy your base pole here? Your underground base will be built under this spot.', () => this.deploy(G), 'Deploy');
  },
  deploy(G) {
    if (!this.canDeploy(G)) return; const b = G.body, T = G.game.T;
    const x = +(b.p[0] + G.game.forward()[0] * 2.5).toFixed(2), z = +(b.p[2] + G.game.forward()[1] * 2.5).toFixed(2);
    this.fresh = { region: this.region(G), x, z, pieces: [['hatch', 4, 4, 0]], stuff: [], made: Date.now() };
    this.data = this.fresh; this.surfDirty = true; this.dropT = 0.7; this.h.Sound.play('shipLand'); this.holdAt = [...b.p];
    setTimeout(() => { this.holdAt = null; this.editor(true); }, 900);
  },
  moveAsk() {
    const G = this.h.G(); if (this.inside(G)) { this.h.toast('Go up out of your base first', 2000); return; } if (!this.canDeploy(G)) return;
    this.ask('Move your base pole here? Your base moves with it, with everything inside.', () => { const b = G.body, f = G.game.forward(); this.data.x = +(b.p[0] + f[0] * 2.5).toFixed(2); this.data.z = +(b.p[2] + f[1] * 2.5).toFixed(2); this.data.region = this.region(G); this.save(); this.rebuild(G); this.dropT = 0.7; this.h.Sound.play('shipLand'); this.h.toast('Your base pole is here now', 1800); }, 'Move it');
  },
  packUp() { const G = this.h.G(); if (this.inside(G)) this.goOut(G, 'main'); this.data = null; this.save(); if (G && G.game) { G.game.caves.delete('base'); if (this.M) for (const m of Object.values(this.M)) G.game.gfx.free(m); if (this.S) for (const m of Object.values(this.S)) G.game.gfx.free(m); } this.M = this.S = this.cave = this.sGrid = null; this.ents = []; this.pads = []; this.h.toast('Base packed up', 1600); },
  teleport() {
    const G = this.h.G(); if (!G || !this.data) return; if (this.busy(G)) { this.h.toast('You can teleport again when this game is over', 2000); return; }
    if (typeof Flight !== 'undefined' && (Flight.inside || Flight.flying)) { this.h.toast('Get out of your ship first', 2000); return; }
    if (this.here(G)) { if (!this.cave) this.rebuild(G); this.goIn(G, 'main', true); this.h.Sound.play('tp'); this.h.toast('Teleported to your base', 1400); return; }
    if (!this.h.travel || !this.h.travel(this.data.region)) return;
    let n = 0; const t = setInterval(() => { n++; const G2 = this.h.G(); if (G2 && G2.game && G2.body && G2.entered && this.here(G2)) { clearInterval(t); setTimeout(() => { const G3 = this.h.G(); if (!G3) return; this.rebuild(G3); this.goIn(G3, 'main', true); this.h.Sound.play('tp'); }, 1200); } else if (n > 120) clearInterval(t); }, 250);
  },

  // ---------- decorating inside ----------
  decoMenu() {
    const d = this.dBox, G = this.h.G(); if (!this.inside(G)) { this.h.toast('Go into your base to decorate it', 2000); return; }
    d.classList.remove('hidden'); this.mBox.classList.add('hidden'); const body = d.querySelector('.xBody'); body.textContent = '';
    const tip = this.el('p', 'xDim'); tip.textContent = this.data.stuff.length + ' things put down. Pick one, then roll to where it should go.'; body.appendChild(tip);
    const tabs = this.el('div', 'wTabs'); body.appendChild(tabs); const grid = this.el('div', 'hGrid'); body.appendChild(grid);
    const show = cat => { [...tabs.children].forEach(b => b.classList.toggle('on', b.dataset.c === cat)); grid.textContent = '';
      for (const [k, s] of Object.entries(BK_STUFF)) { if (s.cat !== cat) continue; const c = this.el('button', 'hCard'), cv = this.el('canvas'); cv.width = 192; cv.height = 120; const n = this.el('b'); n.textContent = s.name; c.append(cv, n); if (s.about) { const a = this.el('span', 'xDim'); a.textContent = s.about; c.appendChild(a); } c.onclick = () => this.startPlace(k); grid.appendChild(c); requestAnimationFrame(() => this.thumb(cv, 'stuff', k)); } };
    for (const [c, n] of [['stuff', 'Stuff'], ['sstuff', 'Special stuff']]) { const b = this.el('button'); b.dataset.c = c; b.textContent = n; b.onclick = () => show(c); tabs.appendChild(b); }
    show('stuff');
    const rm = this.el('button', 'mini'); rm.textContent = 'Pick up the nearest thing'; rm.disabled = !this.data.stuff.length; rm.onclick = () => this.pickUp(); body.appendChild(rm);
  },
  spot(G) { // where the thing being put down would go: a little in front of you, on the floor
    const b = G.body, f = G.game.forward(), o = this.origin(), x = Math.round((b.p[0] + f[0] * 2.4 - o[0]) * 4) / 4, z = Math.round((b.p[2] + f[1] * 2.4 - o[2]) * 4) / 4, s = BK_STUFF[this.place.k];
    const ok = bkOnFloor(this.data.pieces, x, z, Math.max(0.2, Math.min(s.b[0], s.b[1]) * 0.8));
    return { x: o[0] + x, y: o[1], z: o[2] + z, lx: x, lz: z, ok };
  },
  startPlace(k, r = 0, was = null) { this.place = { k, r, was }; this.dBox.classList.add('hidden'); this.pBar.firstChild.textContent = BK_STUFF[k].name; this.pBar.classList.remove('hidden'); this.lastG = this.h.G(); },
  endPlace() { this.place = null; this.pBar.classList.add('hidden'); },
  putDown() { const G = this.h.G(), P = this.place; if (!G || !P || !this.inside(G)) { this.endPlace(); return; } const s = this.spot(G); if (!s.ok) { this.h.toast('That has to go on the floor of your base', 1600); return; }
    this.data.stuff.push([P.k, s.lx, s.lz, +P.r.toFixed(3)]); this.save(); this.rebuild(G); this.h.Sound.play('pickup'); this.endPlace(); },
  pickUp() { const G = this.h.G(), o = this.origin(), q = [G.body.p[0] - o[0], G.body.p[2] - o[2]]; let bi = -1, bd = 3.2; this.data.stuff.forEach((s, i) => { const d = Math.hypot(s[1] - q[0], s[2] - q[1]); if (d < bd) { bd = d; bi = i; } });
    if (bi < 0) { this.h.toast('Roll next to the thing you want to pick up', 1600); return; } const [it] = this.data.stuff.splice(bi, 1); this.save(); this.rebuild(G); this.startPlace(it[0], it[3] || 0, it); },

  // ---------- the base editor ----------
  editor(first) {
    const G = this.h.G(); if (!G || !this.data) return; this.mBox.classList.add('hidden'); this.dBox.classList.add('hidden'); this.endPlace();
    const ed = this.ed = { first, pieces: this.data.pieces.map(p => [...p]), stuff: this.data.stuff.map(s => [...s]), tool: null, sel: null, cat: 'room', hover: null, view: '2d' };
    const w = this.el('div', '', '<div class="beSide"><div class="beHead"><b>Base editor</b></div><div class="beTabs"></div><div class="beList"></div></div>' +
      '<div class="beMain"><div class="beBar"><span class="beInfo"></span><button class="mini" data-a="turn">Turn</button><button class="mini" data-a="del">Remove</button><button class="mini" data-a="view">3D view</button><button class="mini" data-a="cancel">Cancel</button><button class="mini go" data-a="done">Done</button></div>' +
      '<div class="beStage"><canvas class="bePlan"></canvas><canvas class="be3d hidden"></canvas></div><p class="beMsg"></p></div>');
    w.id = 'baseEd'; document.body.appendChild(w); ed.w = w; ed.cv = w.querySelector('.bePlan'); ed.cv3 = w.querySelector('.be3d'); ed.msg = w.querySelector('.beMsg'); ed.info = w.querySelector('.beInfo');
    const tabs = w.querySelector('.beTabs');
    for (const [c, n] of BK_CATS) { const b = this.el('button'); b.dataset.c = c; b.textContent = n; b.onclick = () => { ed.cat = c; this.edList(); }; tabs.appendChild(b); }
    w.querySelector('.beBar').onclick = e => { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
      if (a === 'turn') this.edTurn(); else if (a === 'del') this.edDel(); else if (a === 'view') this.edView(); else if (a === 'cancel') this.edCancel(); else if (a === 'done') this.edDone(); };
    const cv = ed.cv, pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
    cv.onpointermove = e => { ed.hover = pt(e); this.edDraw(); }; cv.onpointerleave = () => { ed.hover = null; this.edDraw(); };
    cv.onpointerdown = e => { e.preventDefault(); ed.hover = e.pointerType === 'mouse' ? pt(e) : null; this.edTap(pt(e)); };
    ed.onResize = () => this.edSize(); addEventListener('resize', ed.onResize);
    this.edList(); this.edSize();
    this.edSay(first ? 'Your pole is down! The Main hatch under it is already in. Pick rooms and halls on the left, then tap the plan to put them in. Rooms join up with doors where they touch.' : 'Pick something on the left and tap the plan to put it in. Tap something on the plan to pick it, then Turn, Remove, or tap somewhere else to move it.');
  },
  edSay(t, bad) { const ed = this.ed; if (!ed) return; ed.msg.textContent = t; ed.msg.classList.toggle('bad', !!bad); },
  edSize() { const ed = this.ed; if (!ed) return; const st = ed.w.querySelector('.beStage'), r = st.getBoundingClientRect(), s = Math.max(120, Math.floor(Math.min(r.width, r.height))), dpr = Math.min(2, devicePixelRatio || 1);
    for (const c of [ed.cv, ed.cv3]) { c.style.width = c.style.height = s + 'px'; c.width = c.height = Math.round(s * dpr); } this.edDraw(); if (ed.view === '3d') this.edRender3(); },
  edList() {
    const ed = this.ed, list = ed.w.querySelector('.beList'); list.textContent = ''; [...ed.w.querySelectorAll('.beTabs button')].forEach(b => b.classList.toggle('on', b.dataset.c === ed.cat));
    const stuff = ed.cat === 'stuff' || ed.cat === 'sstuff', src = stuff ? BK_STUFF : BK_PIECES;
    for (const [k, P] of Object.entries(src)) { if (P.cat !== ed.cat) continue;
      const c = this.el('button', 'beCard' + (ed.tool && ed.tool.k === k ? ' on' : '')), cv = this.el('canvas'); cv.width = 160; cv.height = 110; const n = this.el('b'); n.textContent = P.name; c.append(cv, n);
      const sz = this.el('span'); sz.textContent = stuff ? (P.about || '') : (P.w + ' x ' + P.h + (P.about ? ' · ' + P.about : '')); if (sz.textContent) c.appendChild(sz);
      c.onclick = () => { if (ed.tool && ed.tool.k === k) ed.tool = null; else { ed.tool = { kind: stuff ? 'stuff' : 'piece', k, r: 0 }; ed.sel = null; } this.edList(); this.edDraw();
        if (ed.tool) this.edSay(stuff ? 'Tap a floor on the plan to put down: ' + P.name + '. Turn turns it.' : 'Tap the plan to put in: ' + P.name + '. Turn turns it.'); };
      list.appendChild(c); requestAnimationFrame(() => this.thumb(cv, stuff ? 'stuff' : 'piece', k)); }
  },
  // plan coordinates: pixels <-> cells / base-local metres
  edCell() { const ed = this.ed; return ed.cv.width / BK.N; },
  edToM(px) { const s = this.edCell(); return [(px[0] / s - BK.N / 2) * BK.C, (px[1] / s - BK.N / 2) * BK.C]; },
  edPieceAt(tool, px) { const P = BK_PIECES[tool.k], s = this.edCell(), W = tool.r & 1 ? P.h : P.w, H = tool.r & 1 ? P.w : P.h; return [tool.k, Math.floor(px[0] / s) - Math.floor((W - 1) / 2), Math.floor(px[1] / s) - Math.floor((H - 1) / 2), tool.r]; },
  edFits(pieces, p, skip) { const f = bkFoot(p); return f.cells.every(([i, j]) => i >= 0 && j >= 0 && i < BK.N && j < BK.N && !pieces.some((q, n) => n !== skip && bkFoot(q).cells.some(([a, b]) => a === i && b === j))); },
  edStuffAt(tool, px) { const [x, z] = this.edToM(px); return [tool.k, Math.round(x * 2) / 2, Math.round(z * 2) / 2, tool.r || 0]; },
  edStuffOk(pieces, s) { const d = BK_STUFF[s[0]]; return bkOnFloor(pieces, s[1], s[2], Math.max(0.2, Math.min(d.b[0], d.b[1]) * 0.8)); },
  edTap(px) {
    const ed = this.ed, T = ed.tool;
    if (T && T.kind === 'piece') { const P = BK_PIECES[T.k], p = this.edPieceAt(T, px);
      if (P.only && ed.pieces.some(q => q[0] === T.k)) { this.edSay('You can only have one ' + P.name + '. Tap it on the plan to move it.', true); return; }
      if (!this.edFits(ed.pieces, p)) { this.edSay('It doesn\'t fit there', true); return; }
      ed.pieces.push(p); this.edAfter(); this.h.Sound.play('place'); this.edSay(P.name + ' put in. Tap again to put in another, or pick something else.'); return; }
    if (T && T.kind === 'stuff') { const s = this.edStuffAt(T, px); if (!this.edStuffOk(ed.pieces, s)) { this.edSay('Stuff goes on the floor of a room or hall', true); return; } ed.stuff.push(s); this.h.Sound.play('place'); this.edDraw(); this.edSay(BK_STUFF[T.k].name + ' put down.'); return; }
    // nothing picked: tap a thing to pick it, or move the picked thing here
    const [mx, mz] = this.edToM(px), si = ed.stuff.findIndex(s => Math.hypot(s[1] - mx, s[2] - mz) < Math.max(0.9, BK_STUFF[s[0]] ? Math.max(BK_STUFF[s[0]].b[0], BK_STUFF[s[0]].b[1]) : 0.9));
    const s = this.edCell(), ci = Math.floor(px[0] / s), cj = Math.floor(px[1] / s), pi = ed.pieces.findIndex(p => bkFoot(p).cells.some(([i, j]) => i === ci && j === cj));
    const S = ed.sel;
    if (S && ((S.kind === 'stuff' && si !== S.n && (si < 0 || pi < 0)) || (S.kind === 'piece' && pi < 0 && si < 0))) { // move it
      if (S.kind === 'piece') { const p = ed.pieces[S.n], P = BK_PIECES[p[0]], W = p[3] & 1 ? P.h : P.w, H = p[3] & 1 ? P.w : P.h, q = [p[0], ci - Math.floor((W - 1) / 2), cj - Math.floor((H - 1) / 2), p[3]];
        if (!this.edFits(ed.pieces, q, S.n)) { this.edSay('It doesn\'t fit there', true); return; } const dx = (q[1] - p[1]) * BK.C, dz = (q[2] - p[2]) * BK.C, f0 = bkFoot(p);
        // stuff standing in the piece moves with it
        for (const st of ed.stuff) { const i = Math.round(st[1] / BK.C + (BK.N - 1) / 2), j = Math.round(st[2] / BK.C + (BK.N - 1) / 2); if (f0.cells.some(([a, b]) => a === i && b === j)) { st[1] += dx; st[2] += dz; } }
        ed.pieces[S.n] = q; this.edAfter(); this.h.Sound.play('place'); return; }
      const st = ed.stuff[S.n], q = [st[0], Math.round(mx * 2) / 2, Math.round(mz * 2) / 2, st[3]]; if (!this.edStuffOk(ed.pieces, q)) { this.edSay('Stuff goes on the floor of a room or hall', true); return; } ed.stuff[S.n] = q; this.h.Sound.play('place'); this.edDraw(); return; }
    ed.sel = si >= 0 ? { kind: 'stuff', n: si } : pi >= 0 ? { kind: 'piece', n: pi } : null; this.edDraw();
    if (ed.sel) this.edSay((ed.sel.kind === 'stuff' ? BK_STUFF[ed.stuff[si][0]].name : BK_PIECES[ed.pieces[pi][0]].name) + ' picked. Turn it, Remove it, or tap an empty spot to move it there.');
  },
  edAfter() { const ed = this.ed; // stuff left without a floor is put away
    const before = ed.stuff.length; ed.stuff = ed.stuff.filter(s => this.edStuffOk(ed.pieces, s)); if (ed.stuff.length < before) this.edSay((before - ed.stuff.length) + ' things had no floor under them and were put away.'); this.edDraw(); },
  edTurn() { const ed = this.ed;
    if (ed.tool) { ed.tool.r = ed.tool.kind === 'piece' ? (ed.tool.r + 1) % 4 : ((ed.tool.r || 0) + Math.PI / 4) % (Math.PI * 2); this.edDraw(); return; }
    const S = ed.sel; if (!S) { this.edSay('Pick something first'); return; }
    if (S.kind === 'stuff') { const s = ed.stuff[S.n]; s[3] = +(((s[3] || 0) + Math.PI / 4) % (Math.PI * 2)).toFixed(3); this.edDraw(); return; }
    const p = ed.pieces[S.n], q = [p[0], p[1], p[2], (p[3] + 1) % 4]; if (!this.edFits(ed.pieces, q, S.n)) { this.edSay('It doesn\'t fit there turned', true); return; } ed.pieces[S.n] = q; this.edAfter(); },
  edDel() { const ed = this.ed, S = ed.sel; if (!S) { this.edSay('Pick something first'); return; }
    if (S.kind === 'stuff') ed.stuff.splice(S.n, 1); else { if (ed.pieces[S.n][0] === 'hatch') { this.edSay('Your base needs its Main hatch. You can move it instead.', true); return; } ed.pieces.splice(S.n, 1); }
    ed.sel = null; this.edAfter(); this.h.Sound.play('break'); },
  edView() { const ed = this.ed; ed.view = ed.view === '2d' ? '3d' : '2d'; ed.cv.classList.toggle('hidden', ed.view === '3d'); ed.cv3.classList.toggle('hidden', ed.view !== '3d'); ed.w.querySelector('[data-a="view"]').textContent = ed.view === '3d' ? 'Plan' : '3D view'; if (ed.view === '3d') this.edRender3(); },
  edRender3() { const ed = this.ed, G = this.h.G(); if (!G || !G.game) return; const gx = G.game.gfx, K = new BKit(false); bkBuild(ed.pieces, ed.stuff, { K, open: true }); const M = K.build(gx);
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of ed.pieces) for (const [i, j] of bkFoot(p).cells) { const [cx, cz] = bkCellC(i, j); x0 = Math.min(x0, cx - 5); x1 = Math.max(x1, cx + 5); z0 = Math.min(z0, cz - 5); z1 = Math.max(z1, cz + 5); }
    const ok = this.snap(ed.cv3, M, [(x0 + x1) / 2, 0, (z0 + z1) / 2], Math.max(x1 - x0, z1 - z0) * 0.62, 0.9, 0.95); for (const m of Object.values(M)) gx.free(m); if (!ok) this.edSay('The 3D view needs the better graphics engine'); },
  edCancel() { const ed = this.ed;
    if (ed.first) { this.ask('Stop building? Your base pole gets packed up again.', () => { this.data = null; this.save(); this.surfDirty = true; this.edClose(); const G = this.h.G(); if (G && G.game) this.buildSurface(G); }, 'Pack it up', 'Keep building'); return; }
    this.edClose(); },
  edDone() { const ed = this.ed, Gr = bkGrid(ed.pieces);
    if (Gr.start < 0) { this.edSay('Put in a Main hatch: it is the way in from your pole.', true); return; }
    const lost = ed.pieces.filter((p, n) => !Gr.reach.has(n)); if (lost.length) { this.edDraw(); this.edSay('These aren\'t joined to the Main hatch yet (red on the plan): ' + [...new Set(lost.map(p => BK_PIECES[p[0]].name))].join(', ') + '. Join them with halls or rooms.', true); return; }
    const G = this.h.G(), was = this.inside(G); this.data.pieces = ed.pieces; this.data.stuff = ed.stuff; this.save(); this.rebuild(G); this.surfDirty = true; const first = ed.first; this.edClose();
    if (first) { this.h.Sound.play('quest'); this.h.toast('Your base is built! Roll onto the hatch by your pole to go in.', 3500); }
    else { this.h.toast('Base updated', 1400); if (was && G) { const o = this.origin(); if (!bkOnFloor(this.data.pieces, G.body.p[0] - o[0], G.body.p[2] - o[2], 0.3)) this.goIn(G, 'main', true); } }
  },
  edClose() { const ed = this.ed; if (!ed) return; removeEventListener('resize', ed.onResize); ed.w.remove(); this.ed = null; },
  edDraw() {
    const ed = this.ed; if (!ed) return; const cv = ed.cv, g = cv.getContext('2d'), S = cv.width, s = S / BK.N, N = BK.N, k = s / BK.C, Gr = bkGrid(ed.pieces);
    const X = x => (x / BK.C + N / 2) * s;
    g.fillStyle = '#1b222e'; g.fillRect(0, 0, S, S);
    // the rock round it, and the grid
    g.strokeStyle = 'rgba(255,255,255,0.06)'; g.lineWidth = 1; for (let q = 0; q <= N; q++) { g.beginPath(); g.moveTo(q * s, 0); g.lineTo(q * s, S); g.moveTo(0, q * s); g.lineTo(S, q * s); g.stroke(); }
    const lw = Math.max(2, s * 0.06);
    // floors
    ed.pieces.forEach((p, n) => { const P = BK_PIECES[p[0]], L = BK_LOOK[P.look] || BK_LOOK.plain, f = bkFoot(p), lost = !Gr.reach.has(n);
      for (const [i, j] of f.cells) { const x = i * s, y = j * s; g.fillStyle = L.fc;
        if (P.cat === 'hall') { const h0 = s * 0.3, h1 = s * 0.7; g.fillRect(x + h0, y + h0, h1 - h0, h1 - h0); for (let sd = 0; sd < 4; sd++) if (Gr.opens(i, j, sd)) { if (sd === 0) g.fillRect(x + h0, y, h1 - h0, h0); if (sd === 2) g.fillRect(x + h0, y + h1, h1 - h0, s - h1); if (sd === 3) g.fillRect(x, y + h0, h0, h1 - h0); if (sd === 1) g.fillRect(x + h1, y + h0, s - h1, h1 - h0); } }
        else g.fillRect(x, y, s, s);
        if (lost) { g.fillStyle = 'rgba(230,60,50,0.35)'; g.fillRect(x, y, s, s); } }
    });
    // walls and doors
    g.strokeStyle = '#efe8da'; g.lineWidth = lw; g.lineCap = 'square';
    const line = (a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const n = Gr.at(i, j); if (n < 0) continue; const P = BK_PIECES[ed.pieces[n][0]], x = i * s, y = j * s;
      if (P.cat !== 'hall') { for (let sd = 0; sd < 4; sd++) { const J = Gr.join(i, j, sd); if (J === 'same') continue; const dw = BK.DW / BK.C * s, seg = (u0, u1) => { if (sd === 0) line(x + u0, y, x + u1, y); if (sd === 2) line(x + u0, y + s, x + u1, y + s); if (sd === 3) line(x, y + u0, x, y + u1); if (sd === 1) line(x + s, y + u0, x + s, y + u1); };
          if (J === 'door') { seg(0, s / 2 - dw); seg(s / 2 + dw, s); } else seg(0, s); } }
      else { const h0 = s * 0.3, h1 = s * 0.7;
        for (let sd = 0; sd < 4; sd++) { const op = Gr.opens(i, j, sd), J = Gr.join(i, j, sd);
          const R = (ax, ay, bx, by) => { const t = [[ax, ay, bx, by], [s - ay, ax, s - by, bx], [s - ax, s - ay, s - bx, s - by], [ay, s - ax, by, s - bx]][sd]; line(x + t[0], y + t[1], x + t[2], y + t[3]); };
          if (!op) R(h0, h0, h1, h0); else { R(h0, 0, h0, h0); R(h1, 0, h1, h0); if (J === 'wall') R(h0, 0, h1, 0); else if (J === 'door') { const dw = BK.DW / BK.C * s; R(h0, 0, s / 2 - dw, 0); R(s / 2 + dw, 0, h1, 0); } } } } }
    // names, ways in and out
    g.textAlign = 'center'; g.textBaseline = 'middle';
    ed.pieces.forEach((p, n) => { const P = BK_PIECES[p[0]], f = bkFoot(p), cx = (p[1] + f.W / 2) * s, cy = (p[2] + f.H / 2) * s;
      if (P.way) { g.strokeStyle = P.way === 'main' ? '#ffd24a' : P.way === 'secret' ? '#8ad87a' : P.way === 'lift' ? '#8fd0ff' : '#ff8a5a'; g.lineWidth = Math.max(2, s * 0.05); g.beginPath(); g.arc(cx, cy, s * 0.16, 0, 6.2832); g.stroke(); if (P.way === 'main') { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy - s * 0.34); g.lineTo(cx + s * 0.16, cy - s * 0.28); g.lineTo(cx, cy - s * 0.22); g.stroke(); } }
      if (P.cat !== 'hall') { g.font = '700 ' + Math.max(9, Math.round(s * 0.15)) + 'px system-ui,sans-serif'; g.lineWidth = 3; g.strokeStyle = 'rgba(10,12,18,0.85)'; g.fillStyle = '#fff'; const words = P.name.split(' '), y0 = cy + (P.way ? s * 0.28 : 0) - (words.length - 1) * s * 0.08; words.forEach((wd, q) => { g.strokeText(wd, cx, y0 + q * s * 0.16); g.fillText(wd, cx, y0 + q * s * 0.16); }); } });
    // stuff
    const drawStuff = (st, col, alpha = 1) => { const d = BK_STUFF[st[0]]; if (!d) return; g.save(); g.globalAlpha = alpha; g.translate(X(st[1]), X(st[2])); g.rotate(-(st[3] || 0)); const w = Math.max(3, d.b[0] * 2 * k), h = Math.max(3, d.b[1] * 2 * k);
      g.fillStyle = col; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 1; if (d.pad) { g.beginPath(); g.arc(0, 0, w / 2, 0, 6.2832); g.fill(); g.stroke(); } else { g.fillRect(-w / 2, -h / 2, w, h); g.strokeRect(-w / 2, -h / 2, w, h); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-w / 2, h / 2 - Math.max(1.5, h * 0.2), w, Math.max(1.5, h * 0.2)); } g.restore(); };
    for (const st of ed.stuff) drawStuff(st, BK_STUFF[st[0]] && BK_STUFF[st[0]].cat === 'sstuff' ? '#7ae0f0' : '#f2d29a');
    // what's picked
    const S2 = ed.sel; g.strokeStyle = '#8fd0ff'; g.lineWidth = Math.max(2, s * 0.05);
    if (S2 && S2.kind === 'piece' && ed.pieces[S2.n]) { const f = bkFoot(ed.pieces[S2.n]), p = ed.pieces[S2.n]; g.strokeRect(p[1] * s + 2, p[2] * s + 2, f.W * s - 4, f.H * s - 4); }
    if (S2 && S2.kind === 'stuff' && ed.stuff[S2.n]) { const st = ed.stuff[S2.n]; g.beginPath(); g.arc(X(st[1]), X(st[2]), Math.max(6, s * 0.14), 0, 6.2832); g.stroke(); }
    // where the picked tool would go (mouse)
    const T = ed.tool; if (T && ed.hover) {
      if (T.kind === 'piece') { const p = this.edPieceAt(T, ed.hover), f = bkFoot(p), ok = this.edFits(ed.pieces, p) && !(BK_PIECES[T.k].only && ed.pieces.some(q => q[0] === T.k)); g.fillStyle = ok ? 'rgba(120,230,150,0.3)' : 'rgba(240,90,80,0.3)'; for (const [i, j] of f.cells) g.fillRect(i * s, j * s, s, s);
        const P = BK_PIECES[T.k]; if (P.cat === 'hall') { g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 2; const [i, j] = f.cells[0], cx = (i + 0.5) * s, cy = (j + 0.5) * s; for (let sd = 0; sd < 4; sd++) if (P.open[(sd - T.r + 4) % 4]) line(cx, cy, cx + BK_SIDES[sd][0] * s * 0.5, cy + BK_SIDES[sd][1] * s * 0.5); } }
      else { const st = this.edStuffAt(T, ed.hover); drawStuff(st, this.edStuffOk(ed.pieces, st) ? '#9af0b0' : '#f08a80', 0.8); } }
    const n = ed.pieces.length; ed.info.textContent = n + (n === 1 ? ' piece' : ' pieces') + ', ' + ed.stuff.length + ' stuff';
  },
};

// ---------- things on the ground ----------
// the base pole: a tall steel pole with a beacon and a flag, standing on a round hatch set in a concrete collar
function bkPole(K, col) {
  K.cyl('rock', 0, -1.2, 0, 1.9, 1.75, 1.42, 32, '#a8a49c'); K.cyl('metal', 0, 0.2, 0, 1.45, 1.45, 0.08, 32, '#5a646e'); K.solid(-1.8, -1.2, -1.8, 1.8, 0.22, 1.8);
  for (let k = 0; k < 24; k++) { const a0 = k / 24 * 6.2832, a1 = (k + 0.5) / 24 * 6.2832; K.quad('plain', [Math.cos(a0) * 1.48, 0.222, Math.sin(a0) * 1.48], [Math.cos(a0) * 1.85, 0.222, Math.sin(a0) * 1.85], [Math.cos(a1) * 1.85, 0.222, Math.sin(a1) * 1.85], [Math.cos(a1) * 1.48, 0.222, Math.sin(a1) * 1.48], k % 2 ? '#1a1a1a' : '#e8b83a'); }
  K.cyl('metal', 0, 0.28, 0, 1.15, 1.1, 0.08, 32, '#8a949e'); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832; K.sph('metal', [Math.cos(a) * 1.3, 0.29, Math.sin(a) * 1.3], 0.05, 6, '#c8ccd4'); }
  K.tor('metal', [0, 0.38, 0], 0.55, 0.05, 20, 6, '#c8ccd4'); K.box('metal', -0.08, 0.36, -0.9, 0.08, 0.42, 0.9, '#3a424a');
  // the pole stands at the hatch's edge
  K.push([1.65, 0.2, 0]); K.cyl('metal', 0, 0, 0, 0.16, 0.12, 0.5, 12, '#3a424a'); K.cyl('metal', 0, 0.5, 0, 0.12, 0.09, 6.4, 14, '#c8ccd4');
  for (const y of [1.6, 3.2, 4.8]) K.cyl('metal', 0, y, 0, 0.11, 0.11, 0.12, 12, '#8a929c'); K.solid(-0.16, 0, -0.16, 0.16, 6.9, 0.16);
  K.cyl('metal', 0, 6.9, 0, 0.12, 0.12, 0.12, 12, '#3a424a'); K.sph('plain', [0, 7.15, 0], 0.17, 14, glowH('#ff5a3a')); K.sph('glass', [0, 7.15, 0], 0.22, 14, glassC('#ffb0a0', 0.22));
  const c = BKc(col || '#5b6cff'); for (let k = 0; k < 8; k++) { const t0 = k / 8, t1 = (k + 1) / 8, w0 = Math.sin(t0 * 5) * 0.1 * t0, w1 = Math.sin(t1 * 5) * 0.1 * t1, z0 = 0.06 + t0 * 1.3, z1 = 0.06 + t1 * 1.3, cc = shadeC(c, 0.9 + (k % 2) * 0.12);
    K.quad('plain', [z0, 6.75, w0], [z1, 6.75, w1], [z1, 5.95, w1], [z0, 5.95, w0], cc); K.quad('plain', [z0, 5.95, w0], [z1, 5.95, w1], [z1, 6.75, w1], [z0, 6.75, w0], shadeC(cc, 0.8)); }
  K.pop();
}
// a hidden trapdoor: a ring of mossy stones round a wooden hatch, flush with the ground
function bkSecretHatch(K) {
  K.cyl('dirt', 0, -0.3, 0, 1.35, 1.3, 0.34, 20, '#5a4a36'); K.cyl('wood', 0, 0.0, 0, 1.05, 1.05, 0.08, 20, '#6a4a2e'); for (let k = -3; k <= 3; k++) K.box('wood', k * 0.28 - 0.02, 0.08, -0.9, k * 0.28 + 0.02, 0.085, 0.9, '#4a3220');
  K.tor('metal', [0.6, 0.1, 0], 0.1, 0.02, 10, 4, '#3a3a40'); for (let k = 0; k < 11; k++) { const a = k / 11 * 6.2832 + 0.2; K.ico('rock', Math.cos(a) * 1.3, 0.05, Math.sin(a) * 1.3, [0.28, 0.16, 0.24], 1, (p, q) => shadeC(BKc(q > 0.6 ? '#5a7a4a' : '#7a766e'), 0.75 + q * 0.3)); }
}
// a little lift house: glass walls on a steel frame, a roof and a light
function bkLiftHouse(K, r) {
  K.push([0, 0, 0], M4.rotY(-(r || 0) * Math.PI / 2)); K.cyl('rock', 0, -1, 0, 1.9, 1.9, 1.15, 24, '#a8a49c'); K.cyl('metal', 0, 0.15, 0, 1.35, 1.35, 0.05, 24, '#8a949e');
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.2832 + 0.26; K.box('metal', Math.cos(a) * 1.5 - 0.07, 0.15, Math.sin(a) * 1.5 - 0.07, Math.cos(a) * 1.5 + 0.07, 3.1, Math.sin(a) * 1.5 + 0.07, '#c8ccd4'); }
  for (let k = 0; k < 6; k++) { if (k === 4) continue; const a0 = k / 6 * 6.2832 + 0.26, a1 = (k + 1) / 6 * 6.2832 + 0.26, A = [Math.cos(a0) * 1.48, Math.sin(a0) * 1.48], B = [Math.cos(a1) * 1.48, Math.sin(a1) * 1.48];
    K.quad('glass', [A[0], 0.2, A[1]], [B[0], 0.2, B[1]], [B[0], 3.0, B[1]], [A[0], 3.0, A[1]], glassC('#bfe6ff', 0.18)); K.quad('glass', [A[0], 3.0, A[1]], [B[0], 3.0, B[1]], [B[0], 0.2, B[1]], [A[0], 0.2, A[1]], glassC('#bfe6ff', 0.18));
    const n = [(A[1] + B[1]) / 2, (A[0] + B[0]) / 2]; K.c.push([0, 0, 0]); K.c.quad([A[0], 0.2, A[1]], [B[0], 0.2, B[1]], [B[0], 3.0, B[1]], [A[0], 3.0, A[1]], [0, 0, 0, 1]); K.c.quad([A[0], 3.0, A[1]], [B[0], 3.0, B[1]], [B[0], 0.2, B[1]], [A[0], 0.2, A[1]], [0, 0, 0, 1]); K.c.pop(); }
  K.cyl('metal', 0, 3.1, 0, 1.75, 1.6, 0.25, 24, '#5a646e'); K.lathe('metal', [[1.75, 3.35], [1.2, 3.7], [0, 3.8]], 24, '#3a424a'); K.cyl('plain', 0, 3.09, 0, 1.0, 1.0, 0.01, 20, glowH('#e8f4ff'));
  K.cyl('plain', 0, 0.2, 0, 1.0, 1.0, 0.01, 24, glowH('#5ae07a')); K.pop();
}
