// Underground bases (owner beta: the Outernautica account only, window.NAUTIC_BETA, until it is released).
// Deploy a base pole where you stand (after an "are you sure") and you are in your base, deep under the pole. Build it
// piece by piece from inside: pick a room, hall, floor (stairs, ladder, elevator), way in and out, special room or stuff,
// and it snaps to the open doorway you look at. Floors go down (or up) as far as you like. Only you can go in: roll onto
// the hatch by your pole (or your secret hatch or lift), or teleport in from the Base menu.
// Saved on this device (localStorage nautic.base1). The models and the builder are in js/base-kit.js.
const Bases = window.Bases = {
  on: false, h: null, data: null, cave: null, M: null, pads: [], surf: null, ents: [], lock: null, ed3: null, thumbs: new Map(), dropT: 0, holdAt: null,
  KEY: 'nautic.base1',
  lookN: { fog: [0.045, 0.04, 0.038], amb: [0.36, 0.34, 0.32], gnd: [0.2, 0.18, 0.17], fogD: 1 / 150 }, lookE: { fog: [0.05, 0.055, 0.07], amb: [0.62, 0.6, 0.58], gnd: [0.34, 0.32, 0.3], fogD: 1 / 400 },
  init(h) {
    this.h = h; this.on = !!window.NAUTIC_BETA; if (!this.on) return;
    this.data = this.load(); this.ui();
  },
  load() { try { const d = JSON.parse(localStorage.getItem(this.KEY) || 'null'); if (d && Array.isArray(d.pieces)) { d.stuff = Array.isArray(d.stuff) ? d.stuff : []; if (!d.dfRoom) { for (const p of d.pieces) p[5] = Object.assign({ df: Object.assign({ frame: true, door: false, walls: true }, d.df || {}) }, p[5] || {}); d.dfRoom = 1; } return d; } } catch (e) {} return null; },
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
      look: this.lookN,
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
    const inside0 = this.inside(G); if (inside0 && this.data) { if (!this.climbTick(G, dt)) this.liftTick(G, dt); } else { this.climb = null; if (this.lp) this.lp.classList.add('hidden'); } if (this.ed3) this.edTick(G);
    if (this.holdAt) { b.p = [...this.holdAt]; b.v = [0, 0, 0]; }
    const inside = this.inside(G);
    document.body.classList.toggle('inBase', inside);
    if (this.btns) this.btns.classList.toggle('hidden', !inside || !!this.ed3);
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
    if (!this.on || !this.data || this.ed3) return []; const G = this.h.G();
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
    if (this.ed3 && this.ed3.M) { this.drawMats(Gx, this.ed3.M); return; }
    this.drawMats(Gx, this.M); if (!this.cars || !this.cars.size) return; const G = this.h.G(); if (!G || !G.game) return;
    if (!this.carM) { const K = new BKit(false); bkCar(K); this.carM = K.build(G.game.gfx); const D = new BKit(false); bkLiftDoor(D); this.doorM = D.build(G.game.gfx); }
    for (const s of this.cars.values()) { this.drawMats(Gx, this.carM, M4.model([s.x, s.y, s.z]));
      for (const v of s.lv) if (Math.abs(v.y - s.y) > 0.02 || s.go != null) this.drawMats(Gx, this.doorM, M4.model([s.x, v.y, s.z], M4.rotY(-v.r * Math.PI / 2))); }
  },
  draw(gm, Gx, vis) {
    if (!this.on || !this.data) return;
    if (gm.cave === this.cave && this.cave) return;
    if (gm.under || !this.S || this.surfFor !== gm) return;
    const W = this.ents.find(w => w.way === 'main'); if (W && !vis(W.x, W.z, 600, 12)) return;
    if (this.dropT > 0) { const k = this.dropT / 0.7; this.drawMats(Gx, this.S, M4.model([0, 40 * k * k, 0])); } else this.drawMats(Gx, this.S);
  },
  // a picture of some meshes, drawn off screen (for the editor's lists and its 3D view)
  snap(cv, M, tg, r, yaw = 0.8, pitch = 0.75, bg = [0.07, 0.085, 0.12]) {
    const G = this.h.G(); if (!G || !G.game) return false; const gm = G.game, Gx = gm.gfx; if (!Gx.isThree || !Gx.S) return false;
    const w = cv.width, h = cv.height, dist = r / Math.tan(0.36) * 1.05, OFF = [0, -6000, 0]; tg = [tg[0] + OFF[0], tg[1] + OFF[1], tg[2] + OFF[2]]; // drawn far below the world, so nothing of it shows
    if (!this.rt || this.rt.width !== w || this.rt.height !== h) { if (this.rt) this.rt.dispose(); this.rt = new THREE.WebGLRenderTarget(w, h); this.rtBuf = new Uint8Array(w * h * 4); }
    const eye = [tg[0] + Math.cos(yaw) * Math.cos(pitch) * dist, tg[1] + Math.sin(pitch) * dist, tg[2] + Math.sin(yaw) * Math.cos(pitch) * dist];
    const proj = M4.persp(0.72, w / h, Math.max(0.3, dist - r * 3), dist + r * 3), view = M4.lookAt(eye, tg, [0, 1, 0]), lp = new Float32Array(32), lc = new Float32Array(24);
    const S = { ...Gx.S, proj, view, vp: M4.mul(proj, view), eye, focus: tg, sun: [0.42, 0.78, 0.46], sunC: [1.15, 1.1, 1.0], sky: [0.55, 0.56, 0.62], ground: [0.25, 0.24, 0.26], fog: bg, fogD: 0, lp, lc, night: 0, shadows: false };
    Gx.begin(S); Gx.clear(bg); Gx.fog(0); this.drawMats(Gx, M, M4.model(OFF));
    // only the picture's own meshes: the detailed world, the plaza and the rest stay out of it (a phone's graphics have enough to do)
    const pool = new Set(Gx.meshPool[0]), hid = []; for (const o of Gx.scenes[0].children) if (o.visible && !o.isLight && !pool.has(o)) { o.visible = false; hid.push(o); }
    Gx.target = this.rt; try { Gx.end(); } finally { Gx.target = null; for (const o of hid) o.visible = true; }
    Gx.R.readRenderTargetPixels(this.rt, 0, 0, w, h, this.rtBuf);
    const g = cv.getContext('2d'), img = g.createImageData(w, h), B = this.rtBuf, O = img.data;
    for (let y = 0; y < h; y++) { const src = (h - 1 - y) * w * 4; O.set(B.subarray(src, src + w * 4), y * w * 4); }
    for (let i = 3; i < O.length; i += 4) O[i] = 255; g.putImageData(img, 0, 0); return true;
  },
  // card pictures are drawn one a frame, not all at once
  thumbLater(cv, kind, k) {
    const key = kind + ':' + k + ':' + cv.width; if (this.thumbs.has(key)) { cv.getContext('2d').drawImage(this.thumbs.get(key), 0, 0); return; }
    (this.tq = this.tq || []).push([cv, kind, k]); if (this.tqOn) return; this.tqOn = true;
    const step = () => { const j = this.tq.shift(); if (!j) { this.tqOn = false; return; } if (j[0].isConnected) this.thumb(...j); requestAnimationFrame(step); }; requestAnimationFrame(step);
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
    const bb = this.el('div', 'hidden'); bb.id = 'baseBtns'; bb.innerHTML = '<button data-a="build">' + icon('build', 20) + '<span>Base editor</span></button><button data-a="out">' + icon('up', 20) + '<span>Go up</span></button>';
    bb.onclick = e => { const b = e.target.closest('button'); if (!b) return; const G = this.h.G(); if (!G) return; if (b.dataset.a === 'build') this.build(false); else this.goOut(G, 'main'); };
    ($('hud') || document.body).appendChild(bb); this.btns = bb;
    // the 3D editor: a layer for looking round and tapping, the list along the top, the buttons along the bottom
    const eb = this.el('div', 'hidden', '<canvas class="ebCv"></canvas><div class="ebTop"><div class="ebTabs"></div><div class="ebStrip"></div></div>' +
      '<div class="ebBar"><span class="ebInfo"></span><span class="ebRowB"><button class="mini" data-a="fup">Floor up</button><b data-a="fl"></b><button class="mini" data-a="fdn">Floor down</button><i></i><button class="mini" data-a="turn">Turn</button><button class="mini hidden" data-a="vd">Going down</button><button class="mini" data-a="cust">Customize</button><button class="mini" data-a="del">Remove</button><button class="mini" data-a="delm">Delete things</button><button class="mini go" data-a="done">Done</button></span></div>');
    eb.id = 'baseEd3'; eb.querySelector('.ebBar').onclick = e => { const b = e.target.closest('button[data-a]'); if (b) this.edAct(b.dataset.a); }; ($('hud') || document.body).appendChild(eb); this.eb = eb; this.ecv = eb.querySelector('.ebCv');
    const cv = this.ecv, pts = new Map(); let tap = null, last = null;
    cv.addEventListener('pointerdown', e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} pts.set(e.pointerId, [e.clientX, e.clientY]); tap = pts.size === 1 ? { x: e.clientX, y: e.clientY, t: performance.now(), moved: false } : null; last = null; });
    cv.addEventListener('pointermove', e => { const ed = this.ed3, pr = pts.get(e.pointerId); if (!pr || !ed || ed.glide) return; const cur = [e.clientX, e.clientY]; pts.set(e.pointerId, cur);
      if (pts.size === 1) { if (tap && Math.hypot(cur[0] - tap.x, cur[1] - tap.y) > 9) tap.moved = true; if (tap && !tap.moved) return; ed.yaw -= (cur[0] - pr[0]) * 0.008; ed.pitch = Math.max(0.3, Math.min(1.5, ed.pitch + (cur[1] - pr[1]) * 0.006)); return; }
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (last) { ed.dist = Math.max(6, Math.min(220, ed.dist * last.d / d)); const k = ed.dist * 0.0022, fw = [-Math.sin(ed.yaw), -Math.cos(ed.yaw)], rt = [-fw[1], fw[0]], dx = m[0] - last.m[0], dy = m[1] - last.m[1];
        ed.cf = null; ed.focus = [ed.focus[0] - rt[0] * dx * k + fw[0] * dy * k, ed.focus[1], ed.focus[2] - rt[1] * dx * k + fw[1] * dy * k]; } last = { d, m }; });
    const up = e => { if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); last = null; if (tap && !tap.moved && !pts.size && performance.now() - tap.t < 600) this.edTap(e.clientX, e.clientY); if (!pts.size) tap = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { pts.delete(e.pointerId); tap = null; last = null; });
    cv.addEventListener('wheel', e => { const ed = this.ed3; if (!ed) return; e.preventDefault(); ed.dist = Math.max(6, Math.min(220, ed.dist * (1 + Math.sign(e.deltaY) * 0.1))); }, { passive: false });
    addEventListener('keydown', e => { if (!this.ed3 || /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) return; const a = { q: 'turn', x: 'del', delete: 'del', escape: 'done', pageup: 'fup', pagedown: 'fdn' }[e.key.toLowerCase()]; e.stopImmediatePropagation(); if (!a) return; e.preventDefault(); this.edAct(a); }, true);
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
      btn('Base editor', () => this.build(false), 'mini go');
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
    this.fresh = { region: this.region(G), x, z, pieces: [['hatch', 4, 4, 0]], stuff: [], made: Date.now(), dfRoom: 1 };
    this.data = this.fresh; this.surfDirty = true; this.dropT = 0.7; this.h.Sound.play('shipLand'); this.holdAt = [...b.p];
    setTimeout(() => { this.holdAt = null; const G2 = this.h.G(); if (!G2 || !G2.game || this.data !== this.fresh) return; this.save(); this.rebuild(G2); this.build(true); }, 900);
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

  // ---------- the 3D base editor: the camera glides down to your base (roofs off), tap to build, tap a room to customize it ----------
  lvl(G) { return bkLvl(G.body.p[1] - G.body.r - BK.Y); },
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
    if (P.stack) for (const e of Gr.g.values()) { const p = this.data.pieces[e.n]; if (p[0] !== k || !Gr.reach.has(e.n) || e.c[2] !== l) continue; const [i, j, cl] = e.c; for (const d of [-1, 1]) add([k, i, j, p[3], cl + d]); }
    return out;
  },
  // the open doorways on floor l (for the green rings)
  doorways(l) { const Gr = this.grid(), out = []; for (const e of Gr.g.values()) { const [i, j, cl] = e.c; if (cl !== l || !Gr.reach.has(e.n)) continue; for (let s = 0; s < 4; s++) if (Gr.opens(i, j, l, s) && !Gr.cell(i + BK_SIDES[s][0], j + BK_SIDES[s][1], l)) out.push([i, j, s]); } return out; },
  // where a tap lands on floor l: base-local [x, z]
  tapAt(gm, sx, sy, l) { const r = gm.ray(sx, sy), o = this.origin(), y = o[1] + bkFY(l); if (Math.abs(r.d[1]) < 1e-4) return null; const t = (y - r.o[1]) / r.d[1]; if (t < 0) return null; return [r.o[0] + r.d[0] * t - o[0], r.o[2] + r.d[2] * t - o[2]]; },

  build(first) {
    const G = this.h.G(); if (!G || !G.game || !this.data) return; if (this.ed3) return; this.mBox.classList.add('hidden');
    if (!this.here(G)) { this.teleport(() => this.build(first)); return; }
    if (!this.cave) this.rebuild(G); const gm = G.game, b = G.body, inside = this.inside(G);
    if (!gm.__bkCam) { const o = gm.updateCamera; gm.__bkCam = o; gm.updateCamera = function (t, dt) { if (Bases.ed3 && Bases.edCam(this, dt)) return; return o.call(this, t, dt); }; }
    if (!gm.__bkCave) { const ca = gm.caveAt; gm.__bkCave = ca; gm.caveAt = function (p) { return Bases.ed3 && Bases.ed3.under ? Bases.cave : ca.call(this, p); }; } // the camera is down at the base while you stay up top
    const Gr = this.grid(), l = inside ? Math.max(Gr.lmin, Math.min(Gr.lmax, this.lvl(G))) : 0, c = gm.cam;
    const w = (this.ways(G).find(q => q.way === 'main')) || { x: this.data.x, z: this.data.z, gy: gm.T.ground(this.data.x, this.data.z) };
    this.ed3 = { first, lv: l, tool: null, sel: null, cust: null, up: false, cat: this.edCat || 'room', inside, hatch: w, wasHold: this.holdAt, yaw: c.yaw, pitch: 0.95, dist: 0, focus: null,
      glide: { t: 0, dur: inside ? 1.1 : Math.min(3.2, 1.6 + Math.hypot(b.p[0] - w.x, b.p[2] - w.z) / 60), from: { eye: [...c.eye], target: [...c.target] }, out: false }, M: null, dirty: true, real: false };
    this.edFrame(true); this.holdAt = [...b.p];
    this.eb.classList.remove('hidden'); document.body.classList.add('baseEd3'); this.edTabs(); this.edList(); this.edBar();
    this.edSay(first ? 'Your base pole is down! Your base starts with the Main hatch. Pick a room or hall above, then tap next to a green ring to build it. Tap a room to customize it.' : 'Pick something above and tap next to a green ring to build it. Tap a room to customize it, or a thing to move it. Drag to look around.');
    this.h.Sound.play('rampOpen');
  },
  // the camera looks at the middle of the floor you are editing, far enough out to see all of it
  edFrame(snap) { const ed = this.ed3, o = this.origin(), Gr = this.grid(); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const e of Gr.g.values()) { if (e.c[2] !== ed.lv) continue; const [cx, cz] = bkCellC(e.c[0], e.c[1]); x0 = Math.min(x0, cx - 5); x1 = Math.max(x1, cx + 5); z0 = Math.min(z0, cz - 5); z1 = Math.max(z1, cz + 5); }
    if (x0 > x1) { x0 = z0 = -5; x1 = z1 = 5; } ed.focus = [o[0] + (x0 + x1) / 2, o[1] + bkFY(ed.lv), o[2] + (z0 + z1) / 2]; const want = Math.max(30, Math.max(x1 - x0, z1 - z0) * 1.15 + 14); if (snap || !ed.dist) ed.dist = want; },
  edPose(ed) { const d = [Math.sin(ed.yaw) * Math.cos(ed.pitch), Math.sin(ed.pitch), Math.cos(ed.yaw) * Math.cos(ed.pitch)], f = ed.focus; return { eye: [f[0] + d[0] * ed.dist, f[1] + d[1] * ed.dist, f[2] + d[2] * ed.dist], target: [...f] }; },
  // the camera while the editor is open (true = handled). Gliding in and out, never a cut.
  edCam(gm, dt) {
    const ed = this.ed3, c = gm.cam, sm = t => t * t * (3 - 2 * t), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), P = this.edPose(ed);
    if (ed.cf) { ed.focus = mix(ed.focus, ed.cf, Math.min(1, dt * 6)); if (Math.hypot(...ed.focus.map((v, i) => v - ed.cf[i])) < 0.02) ed.cf = null; }
    const g = ed.glide; if (!g) { c.eye = P.eye; c.target = P.target; return true; }
    g.t = Math.min(g.dur, (performance.now() - (g.t0 || (g.t0 = performance.now()))) / 1000); let u = sm(g.t / g.dur); if (g.out) u = 1 - u;
    let to = P; if (g.out) { gm.__bkCam.call(gm, this.h.G().body.p, dt); to = { eye: [...c.eye], target: [...c.target] }; } // the normal camera, to glide back to
    const A = g.out ? to : g.from, B = g.out ? g.from : P;
    if (ed.inside) { c.eye = mix(A.eye, B.eye, u); c.target = mix(A.target, B.target, u); }
    else { // from the ground: over to the hatch, down into it, and on down to the base
      const w = ed.hatch, H1 = { eye: [w.x + 0.01, w.gy + 7, w.z], target: [w.x, w.gy - 4, w.z] }, H2 = { eye: [w.x + 0.01, this.origin()[1] + 40, w.z], target: [w.x, this.origin()[1], w.z] };
      if (u < 0.45) { const k = sm(u / 0.45); c.eye = mix(A.eye, H1.eye, k); c.target = mix(A.target, H1.target, k); }
      else if (u < 0.6) { const k = (u - 0.45) / 0.15; c.eye = mix(H1.eye, [w.x + 0.01, w.gy + 0.9, w.z], k); c.target = mix(H1.target, [w.x, w.gy - 10, w.z], k); }
      else { const k = sm((u - 0.6) / 0.4); c.eye = mix(H2.eye, B.eye, k); c.target = mix(H2.target, B.target, k); }
      const under = u >= 0.6; ed.under = under; if (under && gm.cave !== this.cave) gm.cave = this.cave; else if (!under && gm.cave === this.cave) gm.cave = null;
    }
    if (g.t >= g.dur) { if (g.out) { this.edGone(); return false; } ed.glide = null; }
    return true;
  },
  edSay(t, bad) { const e = this.eb.querySelector('.ebInfo'); e.textContent = t; e.classList.toggle('bad', !!bad); },
  edTabs() { const ed = this.ed3, tb = this.eb.querySelector('.ebTabs'); tb.textContent = '';
    const list = ed.cust ? [['walls', 'Walls'], ['floor', 'Floor'], ['ceil', 'Ceiling'], ['light', 'Lights'], ['win', 'Windows and doorways']] : [...BK_CATS, ['doors', 'Doors']];
    for (const [c, n] of list) { const b = this.el('button', (ed.cust ? ed.cust === c : ed.cat === c) ? 'on' : ''); b.textContent = n; b.onclick = () => { if (ed.cust) ed.cust = c; else ed.cat = this.edCat = c; this.edTabs(); this.edList(); }; tb.appendChild(b); } },
  edList() {
    const ed = this.ed3, list = this.eb.querySelector('.ebStrip'); list.textContent = ''; list.classList.toggle('cust', !!ed.cust);
    if (ed.cust) { this.custList(list); return; }
    if (ed.cat === 'doors') { // the doorways all over the base: frames and doors on or off
      const df = Object.assign({ frame: true, door: false, walls: true }, this.data.df || {}), row = (title, k) => { const r = this.el('div', 'ebRow'), t = this.el('span'); t.textContent = title; r.appendChild(t);
        for (const [v, n] of [[true, 'On'], [false, 'Off']]) { const b = this.el('button', 'ebOpt' + (df[k] === v ? ' on' : '')); b.textContent = n; b.onclick = () => { this.data.df = Object.assign({ frame: true, door: false, walls: true }, this.data.df || {}, { [k]: v }); this.edChanged(); this.h.Sound.play('place'); this.edList(); this.edSay(title + (v ? ' on' : ' off') + ' for the rooms you build from now on. Rooms already built stay as they are.'); }; r.appendChild(b); } list.appendChild(r); };
      list.classList.add('cust'); row('Door frames', 'frame'); row('Doors', 'door'); row('Walls between rooms', 'walls'); return; }
    const stuff = ed.cat === 'stuff' || ed.cat === 'sstuff', src = stuff ? BK_STUFF : BK_PIECES;
    for (const [k, P] of Object.entries(src)) { if (P.cat !== ed.cat) continue;
      const c = this.el('button', 'bbCard' + (ed.tool && ed.tool.k === k ? ' on' : '')), cv = this.el('canvas'); cv.width = 150; cv.height = 100; const n = this.el('b'); n.textContent = P.name; c.append(cv, n); if (P.about) c.title = P.about;
      c.onclick = () => { ed.delm = false; if (ed.tool && ed.tool.k === k) ed.tool = null; else { ed.tool = { kind: stuff ? 'stuff' : 'piece', k, r: 0 }; ed.sel = null; } this.edList(); this.edBar();
        if (ed.tool) this.edSay(stuff ? P.name + ': tap a floor to put it down. Turn turns it.' : P.name + '. ' + (P.about ? P.about + ' ' : '') + 'Tap next to a green ring to build it. Turn turns it.'); };
      list.appendChild(c); this.thumbLater(cv, stuff ? 'stuff' : 'piece', k); }
  },
  edBar() { const ed = this.ed3, bar = this.eb.querySelector('.ebBar'), q = a => bar.querySelector('[data-a="' + a + '"]'), P = ed.tool && ed.tool.kind === 'piece' ? BK_PIECES[ed.tool.k] : null, S = ed.sel, Gr = this.grid();
    q('vd').classList.toggle('hidden', !(P && ((P.lv || 1) > 1 || P.stack))); q('vd').textContent = ed.up ? 'Going up' : 'Going down';
    q('turn').classList.toggle('hidden', !(ed.tool || (S && S.kind === 'stuff'))); q('del').classList.toggle('hidden', !S); q('cust').classList.toggle('hidden', !(S && S.kind === 'piece' && !BK_PIECES[this.data.pieces[S.n][0]].cave)); q('delm').classList.toggle('on', !!ed.delm); q('delm').textContent = ed.delm ? 'Stop deleting' : 'Delete things'; q('cust').textContent = ed.cust ? 'Back to pieces' : 'Customize';
    q('fl').textContent = this.floorName(ed.lv); q('fup').disabled = ed.lv <= Gr.lmin; q('fdn').disabled = ed.lv >= Gr.lmax; },
  edAct(a) {
    const ed = this.ed3, G = this.h.G(); if (!ed || !G || (ed.glide && ed.glide.out)) return;
    if (a === 'done') { this.edDone(); return; }
    if (a === 'fup' || a === 'fdn') { const Gr = this.grid(), l = ed.lv + (a === 'fup' ? -1 : 1); if (l < Gr.lmin || l > Gr.lmax) return; ed.lv = l; ed.sel = null; ed.cust = null; ed.dirty = true; const f = ed.focus; this.edFrame(); ed.cf = ed.focus; ed.focus = f; this.edTabs(); this.edList(); this.edBar(); return; }
    if (a === 'turn') { if (ed.tool) { ed.tool.r = ed.tool.kind === 'piece' ? (ed.tool.r + 1) % 4 : ((ed.tool.r || 0) + Math.PI / 4) % (Math.PI * 2); return; }
      const S = ed.sel; if (S && S.kind === 'stuff') { const s = this.data.stuff[S.n]; s[3] = +(((s[3] || 0) + Math.PI / 4) % (Math.PI * 2)).toFixed(3); this.edChanged(); } return; }
    if (a === 'vd') { ed.up = !ed.up; this.edBar(); return; }
    if (a === 'del') this.edRemove(G);
    if (a === 'delm') { ed.delm = !ed.delm; ed.tool = null; ed.sel = null; ed.cust = null; this.edTabs(); this.edList(); this.edBar(); this.edSay(ed.delm ? 'Tap a thing to delete it. Tap an empty bit of a room to delete the room.' : 'Done deleting.'); return; }
    if (a === 'cust') { if (ed.cust) ed.cust = null; else { const p = this.data.pieces[ed.sel.n]; ed.cust = 'walls'; ed.tool = null; this.edSay('Customizing the ' + BK_PIECES[p[0]].name + '. Every change shows straight away.'); } this.edTabs(); this.edList(); this.edBar(); }
  },
  edChanged(real = true) { this.data.pieces = [...this.data.pieces]; this.save(); this.ed3.dirty = true; if (real) this.ed3.real = true; this.gr = null; },
  // a tap on the base
  edTap(sx, sy) {
    const ed = this.ed3, G = this.h.G(); if (!ed || ed.glide || !G) return; const gm = G.game, hit = this.tapAt(gm, sx, sy, ed.lv); if (!hit) return; const [x, z] = hit, l = ed.lv, Gr = this.grid(), [i, j] = this.cellOf(x, z);
    if (ed.cust === 'win' && ed.sel) { const w = this.edWallAt(sx, sy); if (w) this.edWall(w); return; }
    if (ed.delm) { // delete mode: the thing you tapped, or else the room
      let si = -1, sd = 1.4; this.data.stuff.forEach((s, k) => { if (bkLvl(s[4] || 0) !== l) return; const d = BK_STUFF[s[0]], dd = Math.hypot(s[1] - x, s[2] - z) - (d ? Math.max(d.b[0], d.b[1]) * 0.6 : 0); if (dd < sd) { sd = dd; si = k; } });
      if (si >= 0) { const nm = (BK_STUFF[this.data.stuff[si][0]] || {}).name || 'Thing'; this.data.stuff.splice(si, 1); ed.sel = null; this.edChanged(); this.h.Sound.play('break'); this.edSay(nm + ' deleted.'); return; }
      const n = Gr.at(i, j, l); if (n < 0) { this.edSay('Nothing there to delete.', true); return; } ed.sel = { kind: 'piece', n }; this.edRemove(G); if (ed.sel) ed.sel = null; this.edBar(); return; }
    const T = ed.tool;
    if (T && T.kind === 'piece') { const P = BK_PIECES[T.k];
      if (P.only && this.data.pieces.some(q => q[0] === T.k)) { this.edSay('You can only have one ' + P.name + '.', true); return; }
      let best = null, bs = 1e9; for (const p of this.spots(T.k, l)) { const f = bkFoot(p); if (!f.cells.some(c => c[0] === i && c[1] === j && c[2] === l)) continue; const down = f.l0 > l || (f.l0 === l && f.L > 1), up = f.l0 < l, sc = ((p[3] & 3) === T.r ? 0 : 5) + ((ed.up ? down : up) ? 60 : 0) + (P.stack && f.l0 !== l ? 2 : 0); if (sc < bs) { bs = sc; best = p; } }
      if (!best && P.stack) { const n = Gr.at(i, j, l); if (n >= 0 && this.data.pieces[n][0] === T.k) for (const p of this.spots(T.k, l)) if (p[1] === i && p[2] === j && (ed.up ? p[4] < l : p[4] > l)) best = p; }
      if (!best) { this.edSay(Gr.at(i, j, l) >= 0 ? 'Something is already there. Tap an empty spot next to a green ring.' : 'Tap an empty spot next to a green ring (an open doorway).', true); return; }
      best[5] = Object.assign({}, best[5] || {}, { df: Object.assign({ frame: true, door: false, walls: true }, this.data.df || {}) }); this.data.pieces.push(best); this.edChanged(); this.h.Sound.play('place');
      this.edSay(P.name + ' built.' + ((P.lv || 1) > 1 || best[4] !== l ? ' Use Floor ' + (best[4] + (P.lv || 1) - 1 > l ? 'down' : 'up') + ' to build on the other floor.' : ' Tap again to build another.')); this.edBar(); return; }
    if (T && T.kind === 'stuff') { const s = [T.k, Math.round(x * 4) / 4, Math.round(z * 4) / 4, +(T.r || 0).toFixed(3), bkFY(l)], d = BK_STUFF[T.k];
      if (!bkOnFloor(this.data.pieces, s[1], s[2], Math.max(0.2, Math.min(d.b[0], d.b[1]) * 0.8), Gr, l)) { this.edSay('Stuff goes on the floor of a room or hall', true); return; }
      this.data.stuff.push(s); this.edChanged(); this.h.Sound.play('pickup'); return; }
    // nothing picked: pick what is there (a thing first), or move the picked thing here
    const S = ed.sel; let si = -1, sd = 1.2; this.data.stuff.forEach((s, k) => { if (bkLvl(s[4] || 0) !== l) return; const d = BK_STUFF[s[0]], dd = Math.hypot(s[1] - x, s[2] - z) - (d ? Math.max(d.b[0], d.b[1]) * 0.6 : 0); if (dd < sd) { sd = dd; si = k; } });
    if (S && S.kind === 'stuff' && si < 0) { const st = this.data.stuff[S.n], d = BK_STUFF[st[0]], q = [st[0], Math.round(x * 4) / 4, Math.round(z * 4) / 4, st[3], st[4]];
      if (bkOnFloor(this.data.pieces, q[1], q[2], Math.max(0.2, Math.min(d.b[0], d.b[1]) * 0.8), Gr, l)) { this.data.stuff[S.n] = q; this.edChanged(); this.h.Sound.play('place'); return; } }
    const n = Gr.at(i, j, l); ed.sel = si >= 0 ? { kind: 'stuff', n: si } : n >= 0 ? { kind: 'piece', n } : null; if (ed.cust && (!ed.sel || ed.sel.kind !== 'piece')) ed.cust = null;
    if (ed.sel) this.edSay(ed.sel.kind === 'stuff' ? BK_STUFF[this.data.stuff[si][0]].name + ' picked. Turn it, Remove it, or tap the floor to move it there.' : BK_PIECES[this.data.pieces[n][0]].name + ' picked. Customize it or Remove it.');
    else this.edSay('Pick something above to build, or tap a room or a thing.');
    this.edTabs(); this.edList(); this.edBar();
  },
  edRemove(G) {
    const ed = this.ed3, S = ed.sel; if (!S) return;
    if (S.kind === 'stuff') { this.data.stuff.splice(S.n, 1); ed.sel = null; this.edChanged(); this.h.Sound.play('break'); this.edBar(); return; }
    const p = this.data.pieces[S.n], P = BK_PIECES[p[0]]; if (P.way === 'main') { this.edSay('Your base needs its Main hatch', true); return; }
    if (ed.inside) { const o = this.origin(), b = G.body, [bi, bj] = this.cellOf(b.p[0] - o[0], b.p[2] - o[2]), l = this.lvl(G); if (bkFoot(p).cells.some(c => c[0] === bi && c[1] === bj && c[2] === l)) { this.edSay('You are standing in the ' + P.name + '. Remove it from somewhere else.', true); return; } }
    const rest = this.data.pieces.filter((q, n) => n !== S.n), Gr = bkGrid(rest), lost = rest.filter((q, n) => !Gr.reach.has(n));
    if (lost.length) { this.edSay('That would cut off: ' + [...new Set(lost.map(q => BK_PIECES[q[0]].name))].join(', ') + '. Remove those first.', true); return; }
    const cells = new Set(bkFoot(p).cells.map(c => c[0] + ',' + c[1] + ',' + c[2]));
    this.data.stuff = this.data.stuff.filter(s => { const [i, j] = this.cellOf(s[1], s[2]); return !cells.has(i + ',' + j + ',' + bkLvl(s[4] || 0)); });
    this.data.pieces = rest; ed.sel = null; ed.cust = null; this.edChanged(); this.h.Sound.play('break'); this.edSay(P.name + ' removed.'); this.edTabs(); this.edList(); this.edBar();
    const G2 = this.grid(); if (ed.lv > G2.lmax || ed.lv < G2.lmin) this.edAct(ed.lv > G2.lmax ? 'fup' : 'fdn');
  },
  // ---------- customizing a room ----------
  custList(list) {
    const ed = this.ed3, p = this.data.pieces[ed.sel.n], P = BK_PIECES[p[0]], c = p[5] || {}, L = bkLookOf(p), set = (k, v) => { const q = this.data.pieces[ed.sel.n]; q[5] = Object.assign({}, q[5] || {}); if (v === undefined) delete q[5][k]; else q[5][k] = v; this.edChanged(); this.edList(); };
    const row = (title, items, cur, pick) => { const r = this.el('div', 'ebRow'), t = this.el('span'); t.textContent = title; r.appendChild(t); for (const [v, n, col] of items) { const b = this.el('button', 'ebOpt' + (cur === v ? ' on' : '') + (col ? ' sw' : '')); if (col) { b.style.background = col; b.title = n; } else b.textContent = n; b.onclick = () => pick(v); r.appendChild(b); } list.appendChild(r); };
    const cols = (k, cur) => row('Colour', BK_CUST_COLS.map(h => [h, h, h]), cur, v => set(k, v));
    if (ed.cust === 'walls') { row('Walls', BK_CUST.walls, c.wm || '', v => { set('wm', v || undefined); if (v) set('wc', BK_CUST.col[v]); else set('wc', undefined); }); cols('wc', c.wc || L.wc);
      row('Lower panels', [['', 'Style default'], ['none', 'None'], ['wood', 'Wood'], ['brick', 'Brick'], ['metal', 'Metal'], ['rock', 'Rock']], c.low === undefined ? '' : c.low || 'none', v => set('low', v === '' ? undefined : v === 'none' ? '' : v));
      row('Trim', [['', 'Style default'], ['none', 'None'], ['#5a3c28', 'Dark wood', '#5a3c28'], ['#c8a050', 'Gold', '#c8a050'], ['#f4f0e8', 'White', '#f4f0e8'], ['#1a1a1e', 'Black', '#1a1a1e']], c.trim === undefined ? '' : c.trim || 'none', v => set('trim', v === '' ? undefined : v === 'none' ? '' : v)); }
    if (ed.cust === 'floor') { row('Floor', BK_CUST.floors, c.fm || '', v => { set('fm', v || undefined); set('fc', v ? BK_CUST.col[v === 'plain' ? 'carpet' : v] : undefined); }); cols('fc', c.fc || L.fc); }
    if (ed.cust === 'ceil') { row('Ceiling', BK_CUST.ceils, c.cm || '', v => { set('cm', v || undefined); set('cc', v ? BK_CUST.col[v] : undefined); }); cols('cc', c.cc || L.cc); }
    if (ed.cust === 'light') { row('Lamp', [['', 'Style default'], ['pendant', 'Hanging'], ['chandelier', 'Chandelier'], ['dome', 'Dome'], ['panel', 'Panel'], ['cage', 'Cage'], ['none', 'None']], c.lamp || '', v => set('lamp', v || undefined));
      row('Light', [['', 'Style default'], ...BK_CUST.lights.map(([h, n]) => [h, n, h])], c.lc || '', v => set('lc', v || undefined)); }
    if (ed.cust === 'win') { const t = this.el('p', 'ebHelp'); t.textContent = P.cat === 'hall' ? 'Halls have no windows. Tap a wall marker to open or close a doorway.' : 'Tap a marker on a wall: it goes Wall, Window, Doorway. Windows into the rock show a glowing crystal hollow; between two rooms they look into the other room.'; list.appendChild(t); }
  },
  // the walls of the picked room (for windows and doorways): [i, j, l, s, world point at the middle of the wall]
  edWalls() { const ed = this.ed3, o = this.origin(), p = this.data.pieces[ed.sel.n], Gr = this.grid(), out = [];
    for (const [i, j, l] of bkFoot(p).cells) { if (l !== ed.lv) continue; for (let s = 0; s < 4; s++) { if (Gr.join(i, j, l, s) === 'same') continue; const [cx, cz] = bkCellC(i, j), [dx, dz] = BK_SIDES[s]; out.push([i, j, l, s, [o[0] + cx + dx * (BK.C / 2 - 0.4), o[1] + bkFY(l) + 1.6, o[2] + cz + dz * (BK.C / 2 - 0.4)]]); } } return out; },
  edWallAt(sx, sy) { const gm = this.h.G().game; let best = null, bd = 44; for (const w of this.edWalls()) { const q = gm.project(...w[4]); if (!q) continue; const d = Math.hypot(q[0] - sx, q[1] - sy); if (d < bd) { bd = d; best = w; } } return best; },
  wallState(w) { const Gr = this.grid(), [i, j, l, s] = w, J = Gr.join(i, j, l, s), p = this.data.pieces[Gr.at(i, j, l)], k = i + ',' + j + ',' + l + ',' + s; return J === 'door' || J === 'open' ? 'door' : p[5] && p[5].win && p[5].win.includes(k) ? 'win' : 'wall'; },
  edWall(w) { // Wall -> Window -> Doorway -> Wall
    const ed = this.ed3, Gr = this.grid(), [i, j, l, s] = w, n = Gr.at(i, j, l), p = this.data.pieces[n], P = BK_PIECES[p[0]], k = i + ',' + j + ',' + l + ',' + s, st = this.wallState(w), [dx, dz] = BK_SIDES[s], m = Gr.at(i + dx, j + dz, l);
    const c = p[5] = Object.assign({ win: [], shut: [] }, p[5] || {}); c.win = (c.win || []).filter(q => q !== k); c.shut = (c.shut || []).filter(q => q !== k);
    // can it be a doorway? only if something is on the other side that opens this way
    const canDoor = () => { if (m < 0) return false; const was = c.shut; c.shut = was.filter(q => q !== k); this.gr = null; const ok = ['door', 'open'].includes(bkGrid(this.data.pieces).join(i, j, l, s)); return ok; };
    let next = st === 'wall' ? (P.cat === 'hall' ? 'door' : 'win') : st === 'win' ? 'door' : 'wall';
    if (next === 'door' && !canDoor()) next = 'wall';
    if (next !== 'door' && m >= 0) { c.shut.push(k); const G2 = bkGrid(this.data.pieces), lost = this.data.pieces.filter((q, x) => !G2.reach.has(x)); if (lost.length) { c.shut = c.shut.filter(q => q !== k); if (!c.win.length) delete c.win; if (!c.shut.length) delete c.shut; this.edSay('That doorway is the only way to: ' + [...new Set(lost.map(q => BK_PIECES[q[0]].name))].join(', ') + '. It has to stay open.', true); this.gr = null; return; } }
    if (next === 'win') c.win.push(k);
    if (!c.win.length) delete c.win; if (!c.shut.length) delete c.shut; this.edChanged(); this.h.Sound.play('place');
    this.edSay(next === 'win' ? 'Window put in.' : next === 'door' ? 'Doorway opened.' : m < 0 && st === 'win' && P.cat !== 'hall' ? 'Plain wall again. (A doorway needs a room or hall on the other side.)' : 'Plain wall.');
  },
  edDone() { const ed = this.ed3, G = this.h.G(); if (!ed || !G) return; this.edSay('');
    if (ed.real) { this.rebuild(G); this.surfDirty = true; } ed.sel = null; ed.tool = null; ed.cust = null; this.eb.classList.add('hidden'); document.body.classList.remove('baseEd3');
    ed.glide = { t: 0, dur: ed.inside ? 1.0 : 2.2, from: this.edPose(ed), out: true }; this.h.Sound.play('rampClose');
    if (ed.first) { this.h.Sound.play('quest'); this.h.toast('Your base is built! Roll onto the hatch by your pole to go in.', 3500); } },
  edGone() { const ed = this.ed3; this.ed3 = null; if (this.cave) this.cave.look = this.lookN; this.holdAt = ed ? ed.wasHold : null; const G = this.h.G(); if (G && G.game && ed && !ed.inside && G.game.cave === this.cave) G.game.cave = null; },
  bdClose() { if (!this.ed3) return; const ed = this.ed3; if (this.cave) this.cave.look = this.lookN; if (ed.real) { const G = this.h.G(); if (G) this.rebuild(G); } this.ed3 = null; this.holdAt = null; this.eb.classList.add('hidden'); document.body.classList.remove('baseEd3'); const G = this.h.G(); if (G && G.game && !ed.inside && G.game.cave === this.cave) G.game.cave = null; },
  // each frame: the floor being edited (roofs off), the rings and markers
  edTick(G) {
    const ed = this.ed3; if (!ed) return; const gm = G.game; if (this.cave) this.cave.look = ed.glide ? this.lookN : this.lookE; // brighter while you look down on it
    if (ed.dirty) { ed.dirty = false; if (ed.M) for (const m of Object.values(ed.M)) gm.gfx.free(m); const K = new BKit(false); K.push(this.origin()); bkBuild(this.data.pieces, this.data.stuff, { K, roofless: true, lv: ed.lv, noCollide: true }); K.pop(); ed.M = K.build(gm.gfx); }
    const cv = this.ecv, g = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight; if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); if (ed.glide) return; const o = this.origin(), fy = o[1] + bkFY(ed.lv);
    const P = (x, y, z) => gm.project(x, y, z);
    if (ed.tool && ed.tool.kind === 'piece') for (const [i, j, s] of this.doorways(ed.lv)) { const [cx, cz] = bkCellC(i, j), [dx, dz] = BK_SIDES[s], q = P(o[0] + cx + dx * (BK.C / 2 + 1.2), fy + 0.2, o[2] + cz + dz * (BK.C / 2 + 1.2)); if (!q) continue; const r = Math.max(7, Math.min(16, 260 / q[2]));
      g.beginPath(); g.arc(q[0], q[1], r, 0, 6.2832); g.fillStyle = 'rgba(90,224,140,0.35)'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#5ae08c'; g.stroke(); g.beginPath(); g.moveTo(q[0] - r * 0.5, q[1]); g.lineTo(q[0] + r * 0.5, q[1]); g.moveTo(q[0], q[1] - r * 0.5); g.lineTo(q[0], q[1] + r * 0.5); g.strokeStyle = '#fff'; g.stroke(); }
    const S = ed.sel;
    if (S && S.kind === 'piece' && this.data.pieces[S.n]) { g.strokeStyle = '#8fd0ff'; g.lineWidth = 3; g.setLineDash([8, 6]); for (const [i, j, l] of bkFoot(this.data.pieces[S.n]).cells) { if (l !== ed.lv) continue; const [cx, cz] = bkCellC(i, j), pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => P(o[0] + cx + a * 4.85, fy + 0.05, o[2] + cz + b * 4.85)); if (pts.some(q => !q)) continue; g.beginPath(); pts.forEach((q, k) => k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.stroke(); } g.setLineDash([]);
      if (ed.cust === 'win') for (const w of this.edWalls()) { const q = P(...w[4]); if (!q) continue; const st = this.wallState(w), t = st === 'win' ? 'Window' : st === 'door' ? 'Doorway' : 'Wall'; g.font = '700 12px system-ui,sans-serif'; const tw = g.measureText(t).width + 16;
        g.fillStyle = st === 'win' ? 'rgba(143,208,255,.92)' : st === 'door' ? 'rgba(90,224,140,.92)' : 'rgba(240,232,218,.92)'; g.beginPath(); g.roundRect ? g.roundRect(q[0] - tw / 2, q[1] - 12, tw, 24, 8) : g.rect(q[0] - tw / 2, q[1] - 12, tw, 24); g.fill(); g.fillStyle = '#122241'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, q[0], q[1] + 1); } }
    if (S && S.kind === 'stuff' && this.data.stuff[S.n]) { const s = this.data.stuff[S.n], q = P(o[0] + s[1], fy + 0.05, o[2] + s[2]); if (q) { g.beginPath(); g.arc(q[0], q[1], Math.max(10, 420 / q[2]), 0, 6.2832); g.strokeStyle = '#8fd0ff'; g.lineWidth = 3; g.stroke(); } }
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
