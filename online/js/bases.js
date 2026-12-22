// Underground bases (owner beta: the Outernautica account only, window.NAUTIC_BETA, until it is released).
// Deploy a base pole where you stand (after an "are you sure") and you are in your base, deep under the pole. Build it
// piece by piece from inside: pick a room, hall, floor (stairs, ladder, elevator), way in and out, special room or stuff,
// and it snaps to the open doorway you look at. Floors go down (or up) as far as you like. Only you can go in: roll onto
// the hatch by your pole (or your secret hatch or lift), or teleport in from the Base menu.
// Saved on this device (localStorage nautic.base1). The models and the builder are in js/base-kit.js.
const Bases = window.Bases = {
  on: false, h: null, data: null, cave: null, M: null, pads: [], surf: null, ents: [], lock: null, bd: null, thumbs: new Map(), dropT: 0, holdAt: null,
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
    const grid = new TriGrid(); grid.add(K.c.tris, { base: true }); this.gr = null; this.shafts(); const Gr = this.grid(); this.low = o[1] + bkFY(Gr.lmax); this.high = o[1] + bkFY(Gr.lmin) + BK.H + 3;
    const self = this;
    this.cave = { key: 'base', name: 'Your base', o: [o[0], o[1], o[2]], bugs: true, items: [], lights: this.lights, grid, ch: [], exit: [0, -1e7, 0], ex: { p: [o[0], 0, o[2]], r: 1 }, mesh: null, base: true,
      look: { fog: [0.045, 0.04, 0.038], amb: [0.36, 0.34, 0.32], gnd: [0.2, 0.18, 0.17], fogD: 1 / 150 },
      floor() { return self.low; }, ceil() { return self.high; }, tris(x, z, r, out) { grid.near(x, z, r, out); self.liftTris(x, z, r, out); }, draw(G2) { self.drawInside(G2); } };
    gm.caves.set('base', this.cave); this.forG = gm; this.surfDirty = true;
  },
  // ways in from the ground (the pole's hatch, secret hatches, lift houses) and where each way out comes up
  ways(G) {
    const d = this.data, T = G.game.T, out = [], C = BK.C;
    for (const p of d.pieces) { const P = BK_PIECES[p[0]]; if (!P || !P.way) continue; const f = bkFoot(p); if (!f) continue;
      const lx = (f.ci - (BK.N - 1) / 2) * C, lz = (f.cj - (BK.N - 1) / 2) * C;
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
    const inside0 = this.inside(G); if (inside0 && this.data) { if (!this.climbTick(G, dt)) this.liftTick(G, dt); this.bdTick(G, now); } else { this.climb = null; if (this.lp) this.lp.classList.add('hidden'); }
    if (this.holdAt) { b.p = [...this.holdAt]; b.v = [0, 0, 0]; }
    const inside = this.inside(G);
    document.body.classList.toggle('inBase', inside);
    if (this.btns) this.btns.classList.toggle('hidden', !inside || !!this.bd);
    if (!this.data) return;
    // solid surface things (pole, lift house)
    if (!inside && this.sGrid && this.here(G)) { const tris = []; this.sGrid.near(b.p[0], b.p[2], b.r + 0.5, tris); for (const t of tris) { if (b.p[1] + b.r < t.ylo || b.p[1] - b.r > t.yhi) continue; gm.push(b, closestOnTri(b.p, t[0], t[1], t[2])); } }
    if (this.lock && Math.hypot(b.p[0] - this.lock[0], b.p[2] - this.lock[2]) > 4) this.lock = null;
    if (this.climbLock && Math.hypot(b.p[0] - this.climbLock[0], b.p[2] - this.climbLock[2]) > 0.4) this.climbLock = null;
    if (b.tpCool > 0 || this.climb || this.holdAt) return;
    if (!inside) { // roll onto one of your hatches to go in
      if (!this.here(G) || this.busy(G) || this.lock) return;
      for (const w of this.ents) if (Math.hypot(b.p[0] - w.x, b.p[2] - w.z) < (w.way === 'lift' ? 1.1 : 1.25) && Math.abs(b.p[1] - w.gy) < 2.5) { this.goIn(G, w.way); return; }
      return;
    }
    // inside: the pads
    if (b.p[1] < this.low - 25) { this.goIn(G, 'main', true); return; }
    for (const p of this.pads) {
      const d = Math.hypot(b.p[0] - p.p[0], b.p[2] - p.p[2]); if (d > (p.kind === 'out' ? 0.8 : 0.9) || Math.abs(b.p[1] - p.p[1]) > 1.6) continue;
      if (p.kind === 'out') { this.goOut(G, p.to); return; }
      if (p.kind === 'climb') { if (this.climbLock) continue; this.climb = { pts: [[b.p[0], b.p[1] - b.r, b.p[2]], ...p.path], d: 0 }; this.h.Sound.play('seat'); return; }
      if (p.kind === 'bounce') { b.v[1] = 17; b.grounded = false; b.tpCool = 0.4; this.h.Sound.play('boost'); return; }
      if (p.kind === 'tp') { const all = this.pads.filter(q => q.kind === 'tp'); if (all.length < 2) { this.h.toast('Put down another teleporter pad to go between them', 2200); b.tpCool = 2; return; } const q = all[(p.n + 1) % all.length]; b.p = [q.p[0], q.p[1] + 1, q.p[2]]; b.v = [0, 0, 0]; b.tpCool = 1.5; this.h.Sound.play('tp'); return; }
    }
  },
  sync(G) { if (G.me) { G.me.p = G.body.p; G.me.tp = G.body.p; } }, // the drawn ball follows straight away
  goIn(G, way, quiet) {
    if (!this.data || !this.cave) return; const b = G.body, pad = this.pads.find(p => p.kind === 'out' && p.to === way) || this.pads.find(p => p.kind === 'out' && p.to === 'main'); if (!pad) return;
    const s = pad.spawn || [pad.p[0], pad.p[1] + 1, pad.p[2] - 2]; b.p = [s[0], s[1], s[2]]; b.v = [0, 0, 0]; b.path = null; b.tpCool = 1.2; b.caveLock = null;
    this.climb = null; this.holdAt = null; G.game.cave = this.cave; this.sync(G); if (!quiet) this.h.Sound.play(way === 'lift' ? 'beamDown' : 'rampClose');
  },
  goOut(G, way) {
    const b = G.body, W = this.ways(G), w = W.find(q => q.way === way) || W.find(q => q.way === 'main'); if (!w) return;
    this.bdClose(); this.climb = null; this.holdAt = null; G.game.cave = null; b.caveLock = null; b.path = null; b.tpCool = 1.2; b.v = [0, 0, 0];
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
  drawInside(Gx) {
    this.drawMats(Gx, this.M); if (!this.cars || !this.cars.size) return; const G = this.h.G(); if (!G || !G.game) return;
    if (!this.carM) { const K = new BKit(false); bkCar(K); this.carM = K.build(G.game.gfx); const D = new BKit(false); bkLiftDoor(D); this.doorM = D.build(G.game.gfx); }
    for (const s of this.cars.values()) { this.drawMats(Gx, this.carM, M4.model([s.x, s.y, s.z]));
      for (const v of s.lv) if (Math.abs(v.y - s.y) > 0.02 || s.go != null) this.drawMats(Gx, this.doorM, M4.model([s.x, v.y, s.z], M4.rotY(-v.r * Math.PI / 2))); }
  },
  draw(gm, Gx, vis) {
    if (!this.on || !this.data) return;
    if (gm.cave === this.cave && this.cave) { this.drawGhost(gm, Gx); return; }
    if (gm.under || !this.S || this.surfFor !== gm) return;
    const W = this.ents.find(w => w.way === 'main'); if (W && !vis(W.x, W.z, 600, 12)) return;
    if (this.dropT > 0) { const k = this.dropT / 0.7; this.drawMats(Gx, this.S, M4.model([0, 40 * k * k, 0])); } else this.drawMats(Gx, this.S);
  },
  // build mode: the piece or thing you are putting in, see-through where it would go (red: what you would remove)
  ghostOf(gm, k, r) { const key = 'ghost:' + k + ':' + r; let m = this.thumbs.get(key); if (!m) { const K = new BKit(false); if (BK_STUFF[k] && !BK_PIECES[k]) bkStuff(K, k, 0, 0, 0); else bkBuild([[k, 4, 4, r, 0]], [], { K }); m = K.build(gm.gfx); this.thumbs.set(key, m); } return m; },
  drawGhost(gm, Gx) {
    const B = this.bd, G = this.h.G(); if (!B || !G) return; const o = this.origin(); let m, M, tint;
    if (B.del) { const t = B.tgt; if (!t) return; tint = [1, 0.35, 0.3];
      if (t.kind === 'stuff') { const s = this.data.stuff[t.n]; if (!s) return; m = this.ghostOf(gm, s[0], 0); M = M4.model([o[0] + s[1], o[1] + (s[4] || 0) + 0.01, o[2] + s[2]], M4.rotY(s[3] || 0), 1.02); }
      else { const p = this.data.pieces[t.n]; if (!p) return; m = this.ghostOf(gm, p[0], p[3] & 3); const f = bkFoot(p), f0 = bkFoot([p[0], 4, 4, p[3] & 3, 0]), [cx, cz] = bkCellC(f0.ci, f0.cj), k = 0.985, T = [o[0] + (p[1] - 4) * BK.C, o[1] + bkFY(f.l0), o[2] + (p[2] - 4) * BK.C];
        M = M4.model([T[0] + cx * (1 - k), T[1] + BK.H / 2 * (1 - k), T[2] + cz * (1 - k)], null, k); } }
    else if (B.tool && B.tool.kind === 'stuff') { const s = this.spot(G); m = this.ghostOf(gm, B.tool.k, 0); M = M4.model([s.x, s.y + 0.01, s.z], M4.rotY(B.tool.r || 0)); tint = s.ok ? [0.7, 1, 0.85] : [1, 0.5, 0.5]; }
    else if (B.tool && B.at) { const p = B.at; m = this.ghostOf(gm, p[0], p[3] & 3); M = M4.model([o[0] + (p[1] - 4) * BK.C, o[1] + bkFY(p[4] || 0), o[2] + (p[2] - 4) * BK.C]); tint = [0.55, 1, 0.8]; }
    else return;
    const over = Gx.isThree && !(B.tool && B.tool.kind === 'stuff'); const L0 = Gx.layer; if (over) Gx.clearDepth(); // a piece shows through the walls in the way, like a hologram
    Gx.flat(0); Gx.tex(0); Gx.mat(1, 0.3, 0.3); Gx.blend(true); Gx.depthWrite(false);
    for (const k in m) Gx.draw(m[k], M, B.tool && B.tool.kind === 'piece' ? 0.38 : 0.5, tint, 0.3);
    Gx.depthWrite(true); Gx.blend(false); Gx.flat(1); Gx.mat(0, 0, 0.06); Gx.tex(2); if (over) Gx.layer = L0;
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
    if (kind === 'piece') { const P = BK_PIECES[k]; const K = new BKit(false); bkBuild([[k, 0, 0, 0]], [], { K, open: true }); M = K.build(gx); const c0 = bkCellC(0, 0); tg = [c0[0] + (P.w - 1) * BK.C / 2, 0.5 - ((P.lv || 1) - 1) * BK.LV / 2, c0[1] + (P.h - 1) * BK.C / 2]; r = Math.max(P.w, P.h, P.lv || 1) * BK.C * 0.47; }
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
    const bb = this.el('div', 'hidden'); bb.id = 'baseBtns'; bb.innerHTML = '<button data-a="build">' + icon('build', 20) + '<span>Build</span></button><button data-a="out">' + icon('up', 20) + '<span>Go up</span></button>';
    bb.onclick = e => { const b = e.target.closest('button'); if (!b) return; const G = this.h.G(); if (!G) return; if (b.dataset.a === 'build') this.build(false); else this.goOut(G, 'main'); };
    ($('hud') || document.body).appendChild(bb); this.btns = bb;
    // build mode: the list along the top, the buttons along the bottom
    const bp = this.el('div', 'hidden', '<div class="bbTop"><div class="bbTabs"></div><button class="iconBtn" data-a="close">' + icon('close', 18) + '</button></div><div class="bbStrip"></div>' +
      '<div class="bbBar"><span class="bbInfo"></span><button class="mini" data-a="turn">Turn</button><button class="mini hidden" data-a="vd">Going down</button><button class="mini" data-a="del">Remove</button><button class="mini go" data-a="place">Place</button></div>');
    bp.id = 'baseBuild'; bp.onclick = e => { const b = e.target.closest('[data-a]'); if (b) this.bdAct(b.dataset.a); }; ($('hud') || document.body).appendChild(bp); this.bb = bp;
    addEventListener('keydown', e => { if (!this.bd || /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) return; const a = { q: 'turn', e: 'place', x: 'del', escape: 'close' }[e.key.toLowerCase()]; if (!a) return; e.preventDefault(); e.stopImmediatePropagation(); this.bdAct(a); }, true);
    // the elevator's floor buttons
    const lp = this.el('div', 'hidden'); lp.id = 'baseLift'; ($('hud') || document.body).appendChild(lp); this.lp = lp;
  },
  menu() {
    const G = this.h.G(), m = this.mBox; if (!m) return; if (!m.classList.contains('hidden')) { m.classList.add('hidden'); return; } m.classList.remove('hidden');
    const body = m.querySelector('.xBody'); body.textContent = ''; const p = t => { const e = this.el('p', 'xDim'); e.textContent = t; body.appendChild(e); return e; };
    const row = this.el('div', 'baseRow'); const btn = (t, f, cls = 'mini') => { const b = this.el('button', cls); b.textContent = t; b.onclick = () => { m.classList.add('hidden'); f(); }; row.appendChild(b); return b; };
    if (!this.data) {
      p('Deploy a base pole where you are standing. Your underground base starts deep under it, and you build it from inside, piece by piece: rooms, halls, stairs, ladders, elevators, ways in and out, special rooms and stuff. Only you can go in.');
      btn('Deploy base pole here', () => this.deployAsk(), 'mini go');
    } else {
      const d = this.data, R = (typeof REGIONS !== 'undefined' && REGIONS[d.region]) || { name: d.region }, n = d.pieces.length;
      const Gr = bkGrid(d.pieces), fl = Gr.lmax - Gr.lmin + 1; p('Your base is under your pole in ' + R.name + '. ' + n + (n === 1 ? ' piece' : ' pieces') + ' on ' + fl + (fl === 1 ? ' floor' : ' floors') + ', ' + d.stuff.length + ' things put down by you.');
      if (!this.inside(G)) btn('Teleport to my base', () => this.teleport(), 'mini go');
      btn('Build', () => this.build(false), this.inside(G) ? 'mini go' : 'mini');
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
    setTimeout(() => { this.holdAt = null; const G2 = this.h.G(); if (!G2 || !G2.game || this.data !== this.fresh) return; this.save(); this.rebuild(G2); this.goIn(G2, 'main'); this.build(true); }, 900);
  },
  moveAsk() {
    const G = this.h.G(); if (this.inside(G)) { this.h.toast('Go up out of your base first', 2000); return; } if (!this.canDeploy(G)) return;
    this.ask('Move your base pole here? Your base moves with it, with everything inside.', () => { const b = G.body, f = G.game.forward(); this.data.x = +(b.p[0] + f[0] * 2.5).toFixed(2); this.data.z = +(b.p[2] + f[1] * 2.5).toFixed(2); this.data.region = this.region(G); this.save(); this.rebuild(G); this.dropT = 0.7; this.h.Sound.play('shipLand'); this.h.toast('Your base pole is here now', 1800); }, 'Move it');
  },
  packUp() { const G = this.h.G(); if (this.inside(G)) this.goOut(G, 'main'); this.data = null; this.save(); if (G && G.game) { G.game.caves.delete('base'); if (this.M) for (const m of Object.values(this.M)) G.game.gfx.free(m); if (this.S) for (const m of Object.values(this.S)) G.game.gfx.free(m); } this.bdClose(); this.M = this.S = this.cave = this.sGrid = this.cars = null; this.ents = []; this.pads = []; this.h.toast('Base packed up', 1600); },
  teleport(then) {
    const G = this.h.G(); if (!G || !this.data) return; if (this.busy(G)) { this.h.toast('You can teleport again when this game is over', 2000); return; }
    if (typeof Flight !== 'undefined' && (Flight.inside || Flight.flying)) { this.h.toast('Get out of your ship first', 2000); return; }
    if (this.here(G)) { if (!this.cave) this.rebuild(G); this.goIn(G, 'main', true); this.h.Sound.play('tp'); this.h.toast('Teleported to your base', 1400); if (then) then(); return; }
    if (!this.h.travel || !this.h.travel(this.data.region)) return;
    let n = 0; const t = setInterval(() => { n++; const G2 = this.h.G(); if (G2 && G2.game && G2.body && G2.entered && this.here(G2)) { clearInterval(t); setTimeout(() => { const G3 = this.h.G(); if (!G3) return; this.rebuild(G3); this.goIn(G3, 'main', true); this.h.Sound.play('tp'); if (then) then(); }, 1200); } else if (n > 120) clearInterval(t); }, 250);
  },

  // ---------- build mode: in your base, pick a piece; it snaps to the open doorway nearest where you look; place it ----------
  lvl(G) { return bkLvl(G.body.p[1] - G.body.r - BK.Y); },
  aim(G, d) { const b = G.body, f = G.game.forward(), o = this.origin(); return [b.p[0] - o[0] + f[0] * d, b.p[2] - o[2] + f[1] * d]; },
  cellOf(x, z) { return [Math.round(x / BK.C + (BK.N - 1) / 2), Math.round(z / BK.C + (BK.N - 1) / 2)]; },
  grid() { if (!this.gr || this.grFor !== this.data.pieces) { this.gr = bkGrid(this.data.pieces); this.grFor = this.data.pieces; } return this.gr; },
  fits(Gr, p) { return bkFoot(p).cells.every(c => !Gr.cell(c[0], c[1], c[2])); },
  // every spot the piece k can go on floor l: touching an open side of a piece you can get to, its own side open there too
  spots(k, l) {
    const P = BK_PIECES[k], Gr = this.grid(), out = [], seen = new Set();
    const add = p => { const id = p.join(','); if (seen.has(id) || !this.fits(Gr, p)) return; seen.add(id); out.push(p); };
    const protos = [0, 1, 2, 3].map(r => bkFoot([k, 0, 0, r, 0]));
    for (const e of Gr.g.values()) { const [i, j, cl] = e.c; if (cl !== l || !Gr.reach.has(e.n)) continue;
      for (let s = 0; s < 4; s++) { if (!Gr.opens(i, j, l, s)) continue; const ni = i + BK_SIDES[s][0], nj = j + BK_SIDES[s][1]; if (Gr.cell(ni, nj, l)) continue; const back = (s + 2) % 4;
        for (let r = 0; r < 4; r++) for (const c of protos[r].cells) { const ls = (back - r + 4) % 4, ok = P.cat === 'hall' ? !!P.open[ls] : P.openAt ? P.openAt(c[3], c[4], c[5], ls) : true; if (ok) add([k, ni - c[0], nj - c[1], r, l - c[2]]); } } }
    if (P.stack) for (const e of Gr.g.values()) { const p = this.data.pieces[e.n]; if (p[0] !== k || !Gr.reach.has(e.n)) continue; const [i, j, cl] = e.c; for (const d of [-1, 1]) add([k, i, j, p[3], cl + d]); }
    return out;
  },
  // the best spot: nearest where you look, turned the way you picked, going down unless you picked up
  pick(G) {
    const B = this.bd, T = B.tool, l = this.lvl(G), [ax, az] = this.aim(G, 7); let best = null, bs = 1e9;
    for (const p of this.spots(T.k, l)) { const f = bkFoot(p), [cx, cz] = bkCellC(f.ci, f.cj), up = f.l0 < l;
      const down = f.l0 > l || (f.l0 === l && f.L > 1), sc = Math.hypot(cx - ax, cz - az) + ((p[3] & 3) === T.r ? 0 : 5) + ((B.up ? down : up) ? 60 : 0);
      if (sc < bs) { bs = sc; best = p; } }
    return best;
  },
  build(first) {
    const G = this.h.G(); if (!G || !this.data) return; this.mBox.classList.add('hidden');
    if (!this.inside(G)) { this.teleport(() => this.build(first)); return; }
    this.bd = { tool: null, del: false, up: false, cat: this.bdCat || 'room', at: null, t: 0 }; this.bb.classList.remove('hidden'); document.body.classList.add('baseBuilding');
    this.bdTabs(); this.bdList(); this.bdBar();
    this.bdSay(first ? 'Your pole is down and you are in your base! Pick a room, hall or floor above. It snaps to the open doorway you look at. Tap Place.' : 'Pick something above. It snaps to the open doorway you look at. Tap Place.');
  },
  bdClose() { this.bd = null; if (this.bb) this.bb.classList.add('hidden'); document.body.classList.remove('baseBuilding'); },
  bdSay(t, bad) { const e = this.bb.querySelector('.bbInfo'); e.textContent = t; e.classList.toggle('bad', !!bad); if (this.bd) this.bd.sayT = performance.now(); },
  bdTabs() { const tb = this.bb.querySelector('.bbTabs'); tb.textContent = ''; for (const [c, n] of BK_CATS) { const b = this.el('button', c === this.bd.cat ? 'on' : ''); b.textContent = n; b.onclick = () => { this.bd.cat = this.bdCat = c; this.bdTabs(); this.bdList(); }; tb.appendChild(b); } },
  bdList() {
    const B = this.bd, list = this.bb.querySelector('.bbStrip'), stuff = B.cat === 'stuff' || B.cat === 'sstuff', src = stuff ? BK_STUFF : BK_PIECES; list.textContent = '';
    for (const [k, P] of Object.entries(src)) { if (P.cat !== B.cat) continue;
      const c = this.el('button', 'bbCard' + (B.tool && B.tool.k === k ? ' on' : '')), cv = this.el('canvas'); cv.width = 150; cv.height = 100; const n = this.el('b'); n.textContent = P.name; c.append(cv, n); if (P.about) c.title = P.about;
      c.onclick = () => { if (B.tool && B.tool.k === k) B.tool = null; else { B.tool = { kind: stuff ? 'stuff' : 'piece', k, r: 0 }; B.del = false; B.was = null; } this.bdList(); this.bdBar();
        if (B.tool) this.bdSay(stuff ? P.name + ': roll to where it goes. Turn turns it.' : P.name + '. ' + (P.about ? P.about + ' ' : '') + 'Look at an open doorway, then Place.'); };
      list.appendChild(c); requestAnimationFrame(() => this.thumb(cv, stuff ? 'stuff' : 'piece', k)); }
  },
  bdBar() { const B = this.bd, bar = this.bb.querySelector('.bbBar'), q = a => bar.querySelector('[data-a="' + a + '"]'), P = B.tool && B.tool.kind === 'piece' ? BK_PIECES[B.tool.k] : null;
    q('vd').classList.toggle('hidden', !(P && (P.lv > 1 || P.stack))); q('vd').textContent = B.up ? 'Going up' : 'Going down';
    q('del').classList.toggle('on', B.del); q('place').textContent = B.del ? 'Remove it' : 'Place'; q('place').disabled = !B.del && !B.tool; q('turn').disabled = !B.tool || B.del; },
  bdAct(a) {
    const B = this.bd, G = this.h.G(); if (!B || !G) return;
    if (a === 'close') { if (B.was) { this.data.stuff.push(B.was); this.save(); this.rebuild(G); } this.bdClose(); return; }
    if (a === 'turn') { if (!B.tool) return; B.tool.r = B.tool.kind === 'piece' ? (B.tool.r + 1) % 4 : ((B.tool.r || 0) + Math.PI / 4) % (Math.PI * 2); B.t = 0; return; }
    if (a === 'vd') { B.up = !B.up; B.t = 0; this.bdBar(); return; }
    if (a === 'del') { B.del = !B.del; if (B.del) { B.tool = null; this.bdList(); this.bdSay('Look at a piece or a thing, then Remove it. Things you remove can be put down again.'); } this.bdBar(); return; }
    if (a === 'place') { if (B.del) this.bdRemove(G); else if (B.tool && B.tool.kind === 'stuff') this.putDown(G); else this.bdPlace(G); }
  },
  bdPlace(G) { const B = this.bd, p = B.at; if (!B.tool) return; const P = BK_PIECES[B.tool.k];
    if (P.only && this.data.pieces.some(q => q[0] === B.tool.k)) { this.bdSay('You can only have one ' + P.name + '.', true); return; }
    if (!p) { this.bdSay('Look towards an open doorway on this floor. The piece shows up there.', true); return; }
    this.data.pieces = [...this.data.pieces, p]; this.save(); this.rebuild(G); this.surfDirty = true; B.t = 0; this.h.Sound.play('place');
    this.bdSay(P.name + ' built' + (p[4] > this.lvl(G) || (P.lv || 1) > 1 ? '. Go down it to build on the floor below.' : '. Place another, or pick something else.')); },
  // what removing would take: a thing near where you look, else the piece you look at
  bdTarget(G) {
    const o = this.origin(), l = this.lvl(G), [sx, sz] = this.aim(G, 2.4), fy = bkFY(l); let si = -1, sd = 1.8;
    this.data.stuff.forEach((s, i) => { if (Math.abs((s[4] || 0) - fy) > 1) return; const d = Math.hypot(s[1] - sx, s[2] - sz); if (d < sd) { sd = d; si = i; } });
    if (si >= 0) return { kind: 'stuff', n: si };
    const Gr = this.grid(); for (const d of [7, 4, 0]) { const [x, z] = this.aim(G, d), [i, j] = this.cellOf(x, z), n = Gr.at(i, j, l); if (n >= 0) return { kind: 'piece', n }; }
    return null;
  },
  bdRemove(G) {
    const t = this.bdTarget(G); if (!t) { this.bdSay('Look at what you want to remove', true); return; }
    if (t.kind === 'stuff') { const [it] = this.data.stuff.splice(t.n, 1); this.save(); this.rebuild(G); this.h.Sound.play('break'); this.bd.del = false; this.bd.tool = { kind: 'stuff', k: it[0], r: it[3] || 0 }; this.bd.was = it; this.bdBar(); this.bdSay(BK_STUFF[it[0]].name + ' picked up. Roll to where it goes and Place it, or remove something else.'); return; }
    const p = this.data.pieces[t.n], P = BK_PIECES[p[0]];
    if (P.way === 'main') { this.bdSay('Your base needs its Main hatch', true); return; }
    const o = this.origin(), b = G.body, [bi, bj] = this.cellOf(b.p[0] - o[0], b.p[2] - o[2]), l = this.lvl(G);
    if (bkFoot(p).cells.some(c => c[0] === bi && c[1] === bj && c[2] === l)) { this.bdSay('Step out of the ' + P.name + ' first', true); return; }
    const rest = this.data.pieces.filter((q, n) => n !== t.n), Gr = bkGrid(rest), lost = rest.filter((q, n) => !Gr.reach.has(n));
    if (lost.length) { this.bdSay('That would cut off: ' + [...new Set(lost.map(q => BK_PIECES[q[0]].name))].join(', ') + '. Remove those first.', true); return; }
    const cells = new Set(bkFoot(p).cells.map(c => c[0] + ',' + c[1] + ',' + c[2]));
    this.data.stuff = this.data.stuff.filter(s => { const [i, j] = this.cellOf(s[1], s[2]); return !cells.has(i + ',' + j + ',' + bkLvl(s[4] || 0)); });
    this.data.pieces = rest; this.save(); this.rebuild(G); this.surfDirty = true; this.h.Sound.play('break'); this.bdSay(P.name + ' removed.'); },
  // stuff: where it would go, a little in front of you on this floor
  spot(G) {
    const b = G.body, f = G.game.forward(), o = this.origin(), l = this.lvl(G), x = Math.round((b.p[0] + f[0] * 2.4 - o[0]) * 4) / 4, z = Math.round((b.p[2] + f[1] * 2.4 - o[2]) * 4) / 4, s = BK_STUFF[this.bd.tool.k];
    const ok = bkOnFloor(this.data.pieces, x, z, Math.max(0.2, Math.min(s.b[0], s.b[1]) * 0.8), this.grid(), l);
    return { x: o[0] + x, y: o[1] + bkFY(l), z: o[2] + z, lx: x, lz: z, ly: bkFY(l), ok };
  },
  putDown(G) { const B = this.bd, s = this.spot(G); if (!s.ok) { this.h.toast('That has to go on the floor of a room or hall', 1600); return; }
    this.data.stuff.push([B.tool.k, s.lx, s.lz, +(B.tool.r || 0).toFixed(3), s.ly]); this.save(); this.rebuild(G); this.h.Sound.play('pickup'); B.was = null; },
  bdTick(G, now) { // keep the ghost up to date
    const B = this.bd; if (!B) return; if (!this.inside(G)) { this.bdClose(); return; }
    if (B.tool && B.tool.kind === 'piece' && now - B.t > 120) { B.t = now; B.at = this.pick(G); }
    if (B.del && now - B.t > 120) { B.t = now; const t = this.bdTarget(G); B.tgt = t; if (performance.now() - (B.sayT || 0) > 2500) this.bdSay(t ? 'Remove: ' + (t.kind === 'stuff' ? BK_STUFF[this.data.stuff[t.n][0]].name : BK_PIECES[this.data.pieces[t.n][0]].name) : 'Look at what you want to remove'), B.sayT = 0; }
  },

  // ---------- elevators: a car in each shaft, called to your floor, riding up and down for real ----------
  shafts() {
    const d = this.data, o = this.origin(), by = new Map(), out = [];
    d.pieces.forEach(p => { if (!BK_PIECES[p[0]] || !BK_PIECES[p[0]].stack) return; const k = p[1] + ',' + p[2]; if (!by.has(k)) by.set(k, []); by.get(k).push(p); });
    for (const list of by.values()) { list.sort((a, b) => (a[4] || 0) - (b[4] || 0)); let run = [];
      const end = () => { if (!run.length) return; const p0 = run[0], [cx, cz] = bkCellC(p0[1], p0[2]); out.push({ id: p0[1] + ',' + p0[2] + ',' + (p0[4] || 0), x: o[0] + cx, z: o[2] + cz, lv: run.map(p => ({ l: p[4] || 0, r: p[3] & 3, y: o[1] + bkFY(p[4] || 0) })) }); run = []; };
      for (const p of list) { if (run.length && (p[4] || 0) !== (run[run.length - 1][4] || 0) + 1) end(); run.push(p); } end(); }
    const old = this.cars || new Map(); this.cars = new Map();
    for (const s of out) { const c = old.get(s.id); s.y = c && s.lv.some(v => Math.abs(v.y - c.y) < 0.01) ? c.y : s.lv[0].y; s.go = null; this.cars.set(s.id, s); }
  },
  // the car's top and the closed doors, for the ball to bump into
  liftTris(x, z, r, out) {
    if (!this.cars) return; const S = BK_SHAFT - 0.1;
    for (const s of this.cars.values()) { if (Math.abs(x - s.x) > 4 + r || Math.abs(z - s.z) > 4 + r) continue; const y = s.y + 0.04;
      const A = [s.x - S, y, s.z - S], B = [s.x + S, y, s.z - S], C = [s.x + S, y, s.z + S], D = [s.x - S, y, s.z + S]; out.push([A, B, C], [A, C, D]);
      for (const v of s.lv) { if (Math.abs(v.y - s.y) < 0.02 && !s.go) continue; const R = M4.rotY(-v.r * Math.PI / 2), P = (a, b, c) => { const q = M4.apply3(R, [a, 0, c]); return [s.x + q[0], v.y + b, s.z + q[2]]; };
        const a = P(-BK.DW, 0, BK_SHAFT), b = P(BK.DW, 0, BK_SHAFT), c = P(BK.DW, BK.DH, BK_SHAFT), d = P(-BK.DW, BK.DH, BK_SHAFT); out.push([a, b, c], [a, c, d]); } }
  },
  liftTick(G, dt) {
    if (!this.cars || !this.cars.size) { this.lp.classList.add('hidden'); return; } const b = G.body; let on = null;
    for (const s of this.cars.values()) {
      if (s.go != null) { const d = s.go - s.y, st = Math.sign(d) * Math.min(Math.abs(d), 4 * dt); s.y += st; if (Math.abs(s.go - s.y) < 1e-3) { s.y = s.go; s.go = null; this.h.Sound.play('rampOpen'); } }
      const dx = b.p[0] - s.x, dz = b.p[2] - s.z, inS = Math.abs(dx) < BK_SHAFT && Math.abs(dz) < BK_SHAFT, fl = b.p[1] - b.r;
      if (inS && Math.abs(fl - s.y - 0.04) < 0.5) on = s;
      else if (s.go == null && Math.hypot(dx, dz) < 4.5) { const v = s.lv.find(q => Math.abs(fl - q.y) < 1.2); if (v && Math.abs(v.y - s.y) > 0.02 && !inS) { s.go = v.y; this.h.Sound.play('rampClose'); } } // call it to your floor
    }
    if (on !== this.onCar) { this.onCar = on; this.lpFor = null; }
    if (!on) { this.lp.classList.add('hidden'); return; }
    if (on.go != null) { if (this.lpFor !== 'go') { this.lpFor = 'go'; const v = on.lv.find(q => Math.abs(q.y - on.go) < 0.01); this.lp.textContent = v ? 'Going to ' + this.floorName(v.l) : ''; this.lp.classList.remove('hidden'); } return; }
    if (this.lpFor === on.y) return; this.lpFor = on.y; const lp = this.lp; lp.classList.remove('hidden'); lp.textContent = ''; const t = this.el('span'); t.textContent = 'Elevator:'; lp.appendChild(t);
    for (const v of on.lv) { const bt = this.el('button', 'mini' + (Math.abs(v.y - on.y) < 0.02 ? ' on' : '')); bt.textContent = this.floorName(v.l); bt.onclick = () => { if (Math.abs(v.y - on.y) < 0.02) return; on.go = v.y; this.h.Sound.play('rampClose'); this.lpFor = null; }; lp.appendChild(bt); }
  },
  floorName(l) { return l >= 0 ? 'Floor ' + (l + 1) : 'Up ' + (-l); },
  // ladders: roll onto the glowing ring and you climb
  climbTick(G, dt) {
    const c = this.climb, b = G.body; if (!c) return false; c.d += dt * 4.5; let d = c.d, a = c.pts[0];
    for (let k = 1; k < c.pts.length; k++) { const q = c.pts[k], L = Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2]); if (d <= L) { const t = d / L; this.holdAt = [a[0] + (q[0] - a[0]) * t, a[1] + (q[1] - a[1]) * t + b.r, a[2] + (q[2] - a[2]) * t]; return true; } d -= L; a = q; }
    const e = c.pts[c.pts.length - 1]; this.holdAt = null; b.p = [e[0], e[1] + b.r + 0.05, e[2]]; b.v = [0, 0, 0]; this.climbLock = e; this.climb = null; this.sync(G); return false;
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
