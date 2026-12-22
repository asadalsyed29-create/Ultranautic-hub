/* ================= Nautic Studio: Draw extras ================= */
/* side bar with size / opacity sliders and colors, canvas turn and flip, symmetry, perspective and radial rulers,
   quick straight lines, comic frames, screentones, reference window, time-lapse, more tools */

const RULER_MODES = [['off', 'Off'], ['line', 'Straight'], ['circle', 'Circle'], ['persp1', 'Perspective: 1 point'], ['persp2', 'Perspective: 2 points'], ['persp3', 'Perspective: 3 points'], ['radial', 'Radial lines (focus)'], ['grid', 'Grid snap']];
const PERSP = m => m === 'persp1' || m === 'persp2' || m === 'persp3' || m === 'radial' || m === 'grid';
Object.assign(DW_PREF, Object.assign({ sym: 'off', symN: 6, rot: 0, flipV: false, recent: [], tl: true, gridSz: 64 }, DW_PREF));
DW_TOOLS.splice(DW_TOOLS.findIndex(t => t[0] === 'ruler') + 1, 0, ['sym', 'Symmetry', 'sym']);
DW_TOOLS.push(['lasso', 'Select', 'plasso'], ['wand', 'Magic wand', 'pwand'], ['text', 'Text', 'ptext'], ['gradient', 'Gradient', 'pgrad'], ['blurb', 'Blur', 'pblur'], ['smudge', 'Smudge', 'psmudge'], ['liquify', 'Liquify', 'pliq'], ['frames', 'Frames', 'frames'], ['tones', 'Tones', 'tone']);

/* ---------- canvas turn and flip (two fingers turn it too) ---------- */
function dwUnrot(cx, cy) {
  const r = DW.stageEl ? DW.stageEl.getBoundingClientRect() : null; if (!r) return { x: cx, y: cy };
  const a = -(DW_PREF.rot || 0) * Math.PI / 180, ox = r.left + r.width / 2, oy = r.top + r.height / 2;
  let dx = cx - ox, dy = cy - oy;
  const x1 = dx * Math.cos(a) - dy * Math.sin(a), y1 = dx * Math.sin(a) + dy * Math.cos(a);
  return { x: ox + (DW.flipView ? -x1 : x1), y: oy + y1 };
}
function dwViewCss() {
  if (!DW.cv || !DW.stageEl) return; const r = DW.stageEl.getBoundingClientRect(), D = Math.ceil(Math.hypot(r.width, r.height));
  const rot = DW_PREF.rot || 0, big = rot % 360 !== 0;
  const cv = DW.cv;
  if (big) { cv.style.width = D + 'px'; cv.style.height = D + 'px'; cv.style.left = (r.width - D) / 2 + 'px'; cv.style.top = (r.height - D) / 2 + 'px'; DW.off = { x: (D - r.width) / 2, y: (D - r.height) / 2 }; }
  else { cv.style.width = ''; cv.style.height = ''; cv.style.left = ''; cv.style.top = ''; DW.off = { x: 0, y: 0 }; }
  cv.style.transform = `rotate(${rot}deg)` + (DW.flipView ? ' scaleX(-1)' : '');
  const rb = $('#ibRot'); if (rb) rb.textContent = Math.round(((rot % 360) + 360) % 360) + '°';
}
dwFit = (orig => function () {
  orig.apply(this, arguments);
  const rot = DW_PREF.rot || 0;
  if (rot % 360 !== 0 && DW.cv) { const r = DW.stageEl.getBoundingClientRect(), D = Math.ceil(Math.hypot(r.width, r.height)), dpr = DW.dpr || 1; DW.cv.width = Math.round(D * dpr); DW.cv.height = Math.round(D * dpr); }
  dwViewCss();
})(dwFit);
dwDraw = (orig => function () {
  if (!DW.on) return;
  const o = DW.off || { x: 0, y: 0 }; DW.view.x += o.x; DW.view.y += o.y;
  try { orig.apply(this, arguments); drawSymGuides(); } finally { DW.view.x -= o.x; DW.view.y -= o.y; }
})(dwDraw);
function dwSetRot(a) { DW_PREF.rot = Math.round(a * 10) / 10; savePref(); dwFit(); dwRender(); }
function bindTurn(stage) {
  const pts = new Map(); let base = null;
  stage.addEventListener('pointerdown', e => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2) { const [a, b] = [...pts.values()]; base = { ang: Math.atan2(b.y - a.y, b.x - a.x), rot: DW_PREF.rot || 0, on: false }; } }, true);
  stage.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (base && pts.size === 2) { const [a, b] = [...pts.values()], ang = Math.atan2(b.y - a.y, b.x - a.x); let d = (ang - base.ang) * 180 / Math.PI; if (!base.on && Math.abs(d) > 12) base.on = true; if (base.on) { let r = base.rot + d; const sn = Math.round(r / 90) * 90; if (Math.abs(r - sn) < 4) r = sn; DW_PREF.rot = r; dwFit(); dwRender(); } }
  }, true);
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) { if (base && base.on) savePref(); base = null; } };
  stage.addEventListener('pointerup', up, true); stage.addEventListener('pointercancel', up, true);
}

/* ---------- symmetry ---------- */
const SYM_MODES = [['off', 'Off'], ['v', 'Mirror left / right'], ['h', 'Mirror top / bottom'], ['vh', 'Mirror four ways'], ['rot', 'Turn around the middle'], ['kal', 'Kaleidoscope (turn + mirror)']];
function symCenter() { const c = DW_PREF.symC; if (!c || c.w !== DW.w || c.h !== DW.h) DW_PREF.symC = { w: DW.w, h: DW.h, x: DW.w / 2, y: DW.h / 2 }; return DW_PREF.symC; }
// the extra copies of a point
function symMaps() {
  const m = DW_PREF.sym; if (!m || m === 'off') return [];
  const C = symCenter(), cx = C.x, cy = C.y, out = [];
  if (m === 'v') out.push(p => ({ x: 2 * cx - p.x, y: p.y }));
  else if (m === 'h') out.push(p => ({ x: p.x, y: 2 * cy - p.y }));
  else if (m === 'vh') out.push(p => ({ x: 2 * cx - p.x, y: p.y }), p => ({ x: p.x, y: 2 * cy - p.y }), p => ({ x: 2 * cx - p.x, y: 2 * cy - p.y }));
  else { const n = clamp(Math.round(DW_PREF.symN), 2, 32); for (let i = 1; i < n; i++) { const a = i / n * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a); out.push(p => ({ x: cx + (p.x - cx) * ca - (p.y - cy) * sa, y: cy + (p.x - cx) * sa + (p.y - cy) * ca })); }
    if (m === 'kal') { const base = out.slice(); out.push(p => ({ x: 2 * cx - p.x, y: p.y })); for (const f of base) out.push(p => f({ x: 2 * cx - p.x, y: p.y })); } }
  return out;
}
function drawSymGuides() {
  const x = DW.x, v = DW.view, d = DW.dpr; if (!x) return;
  const S_ = q => [d * (v.x + q.x * v.z), d * (v.y + q.y * v.z)];
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
  if (DW_PREF.sym && DW_PREF.sym !== 'off' && DW.mode !== 'photo') {
    const C = symCenter(), [cx, cy] = S_(C), R = Math.max(DW.w, DW.h) * v.z * d * 1.5, m = DW_PREF.sym;
    x.strokeStyle = 'rgba(76,157,255,.8)'; x.lineWidth = 1.2 * d; x.setLineDash([6 * d, 5 * d]); x.beginPath();
    if (m === 'v' || m === 'vh') { x.moveTo(cx, cy - R); x.lineTo(cx, cy + R); }
    if (m === 'h' || m === 'vh') { x.moveTo(cx - R, cy); x.lineTo(cx + R, cy); }
    if (m === 'rot' || m === 'kal') { const n = clamp(Math.round(DW_PREF.symN), 2, 32); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i / n * Math.PI * 2; x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); } }
    x.stroke(); x.setLineDash([]);
    if (DW_PREF.tool === 'sym') handleDot(x, cx, cy, 8 * d, true);
  }
  if (PERSP(DW_PREF.ruler) && DW.mode !== 'photo') drawPerspGuides(x, d, v, S_);
  x.restore();
}

/* ---------- perspective, radial and grid rulers ---------- */
function perspPts() {
  const P0 = DW_PREF.persp; if (P0 && P0.w === DW.w && P0.h === DW.h) return P0;
  const w = DW.w, hh = DW.h; DW_PREF.persp = { w, h: hh, v1: { x: w * .5, y: hh * .38 }, v2: { x: -w * .35, y: hh * .38 }, v3: { x: w * 1.35, y: hh * .38 }, v4: { x: w * .5, y: hh * 2.4 }, rc: { x: w * .5, y: hh * .5 } }; return DW_PREF.persp;
}
function perspHandles() {
  const p = perspPts(), m = DW_PREF.ruler;
  if (m === 'persp1') return [['v1', p.v1]]; if (m === 'persp2') return [['v2', p.v2], ['v3', p.v3]];
  if (m === 'persp3') return [['v2', p.v2], ['v3', p.v3], ['v4', p.v4]]; if (m === 'radial') return [['rc', p.rc]]; return [];
}
function drawPerspGuides(x, d, v, S_) {
  const m = DW_PREF.ruler, p = perspPts();
  x.lineWidth = 1 * d; x.strokeStyle = 'rgba(76,157,255,.35)';
  if (m === 'grid') { const g = DW_PREF.gridSz || 64; x.beginPath(); for (let gx = 0; gx <= DW.w; gx += g) { const [a, b] = S_({ x: gx, y: 0 }), [c] = S_({ x: gx, y: DW.h }); x.moveTo(a, b); x.lineTo(c, S_({ x: gx, y: DW.h })[1]); } for (let gy = 0; gy <= DW.h; gy += g) { const [a, b] = S_({ x: 0, y: gy }), [c, dd] = S_({ x: DW.w, y: gy }); x.moveTo(a, b); x.lineTo(c, dd); } x.stroke(); return; }
  const rays = (q, n) => { const [cx, cy] = S_(q), R = Math.max(DW.w, DW.h) * v.z * d * 3; x.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); } x.stroke(); };
  for (const [k, q] of perspHandles()) rays(q, k === 'rc' ? 48 : 36);
  if (m === 'persp1' || m === 'persp2') { const hy = S_(m === 'persp1' ? p.v1 : p.v2)[1]; x.strokeStyle = 'rgba(255,214,10,.6)'; x.beginPath(); x.moveTo(0, hy); x.lineTo(DW.cv.width, hy); x.stroke(); }
  if (DW_PREF.tool === 'ruler') for (const [, q] of perspHandles()) { const [a, b] = S_(q); handleDot(x, a, b, 9 * d, true); }
}
// directions a stroke may lock onto, from where it started
function perspDirs(p0) {
  const m = DW_PREF.ruler, p = perspPts(), out = [], to = q => { const dx = q.x - p0.x, dy = q.y - p0.y, l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
  if (m === 'persp1') out.push(to(p.v1), [1, 0], [0, 1]);
  else if (m === 'persp2') out.push(to(p.v2), to(p.v3), [0, 1]);
  else if (m === 'persp3') out.push(to(p.v2), to(p.v3), to(p.v4));
  else if (m === 'radial') out.push(to(p.rc));
  else if (m === 'grid') out.push([1, 0], [0, 1]);
  return out;
}
dwRulerDist = (orig => function (p) { if (PERSP(DW_PREF.ruler)) return Infinity; return orig(p); })(dwRulerDist);
dwRulerGrab = (orig => function (p) {
  if (DW_PREF.ruler === 'grid') return null;
  if (PERSP(DW_PREF.ruler)) { const z = DW.view.z; for (const [k, q] of perspHandles()) if (Math.hypot(p.x - q.x, p.y - q.y) * z < 34) return { k: 'pp:' + k }; return null; }
  return orig(p);
})(dwRulerGrab);
dwRulerMove = (orig => function (rd, p) { if (rd.k.startsWith('pp:')) { perspPts()[rd.k.slice(3)] = { x: p.x, y: p.y }; return; } return orig(rd, p); })(dwRulerMove);
dwDrawRuler = (orig => function (x, d, v) { if (PERSP(DW_PREF.ruler)) return; return orig(x, d, v); })(dwDrawRuler);

/* ---------- strokes: symmetry copies, perspective lock, quick straight line ---------- */
dwStartStroke = (orig => function (t, p, e) {
  const st = orig(t, p, e);
  const paint = st.t === 'brush' || st.t === 'eraser';
  st.maps = paint && !st.direct && DW.mode !== 'photo' ? symMaps() : [];
  st.mir = st.maps.map(() => ({ b: st.b, size: st.size, color: st.color, last: null, dist: 0, n: 0, rnd: tipRand((Date.now() & 0xffff) + 7), pen: st.pen }));
  if (st.maps.length) { const sx = DW.stroke.getContext('2d'); st.maps.forEach((f, i) => { const q = f(p); dabTo(sx, st.mir[i], q.x, q.y, e.pressure || .5); }); }
  st.pp = paint && !st.direct && PERSP(DW_PREF.ruler) && DW.mode !== 'photo' ? { p0: { x: p.x, y: p.y }, dir: null } : null;
  st.qs = paint && !st.direct && st.t !== 'eraser' ? { // holding still turns a brush stroke into a straight line; never the eraser, which pauses a lot
    pts: [{ x: p.x, y: p.y }], last: { x: p.x, y: p.y }, timer: 0 } : null;
  return st;
})(dwStartStroke);
function redrawStraight(st, q) {
  const sx = DW.stroke.getContext('2d'); sx.clearRect(0, 0, DW.w, DW.h);
  const p0 = st.qs.pts[0]; st.last = null; st.dist = 0; st.n = 0;
  dabTo(sx, st, p0.x, p0.y, .6); dabTo(sx, st, q.x, q.y, .6);
  st.maps.forEach((f, i) => { const m = st.mir[i]; m.last = null; m.dist = 0; m.n = 0; const a = f(p0), b = f(q); dabTo(sx, m, a.x, a.y, .6); dabTo(sx, m, b.x, b.y, .6); });
}
dwMoveStroke = (orig => function (st, x, y, pr, raw) {
  if (st.pp) {
    const pp = st.pp;
    if (!pp.dir) { const dx = x - pp.p0.x, dy = y - pp.p0.y, l = Math.hypot(dx, dy); if (l * DW.view.z < 10) return; let best = null, bd = -1; for (const d_ of perspDirs(pp.p0)) { const c = Math.abs((dx * d_[0] + dy * d_[1]) / l); if (c > bd) { bd = c; best = d_; } } pp.dir = best; }
    if (pp.dir) { const t = (x - pp.p0.x) * pp.dir[0] + (y - pp.p0.y) * pp.dir[1]; x = pp.p0.x + pp.dir[0] * t; y = pp.p0.y + pp.dir[1] * t; if (DW_PREF.ruler === 'grid') { const g = DW_PREF.gridSz || 64; if (pp.dir[0]) y = Math.round(pp.p0.y / g) * g, pp.p0.y = y; else x = Math.round(pp.p0.x / g) * g, pp.p0.x = x; } raw = { x, y }; }
  }
  if (st.qs && st.qs.straight) { redrawStraight(st, { x, y }); return; }
  orig(st, x, y, pr, raw);
  if (st.maps && st.maps.length && (st.t === 'brush' || st.t === 'eraser') && !st.direct) { const sx = DW.stroke.getContext('2d'); st.maps.forEach((f, i) => { const q = f({ x, y }); dabTo(sx, st.mir[i], q.x, q.y, pr); }); }
  if (st.qs && !st.pp && DW_PREF.ruler === 'off') {
    const q = st.qs; if (Math.hypot(x - q.last.x, y - q.last.y) * DW.view.z > 5) { q.last = { x, y }; clearTimeout(q.timer); q.timer = setTimeout(() => { if (!DW.stroking || q.straight) return; const p0 = q.pts[0]; if (Math.hypot(x - p0.x, y - p0.y) * DW.view.z < 30) return; q.straight = true; redrawStraight(st, q.last); dwRender(); toast('Straight line: keep holding and move to aim it'); }, 650); }
  }
})(dwMoveStroke);
dwEndStroke = (orig => function (st) { if (st && st.qs) clearTimeout(st.qs.timer); const r = orig.apply(this, arguments); if (st && (st.t === 'brush' || st.t === 'eraser' || st.t === 'line' || st.t === 'shape') && st.color && st.t !== 'eraser') rememberColor(DW_PREF.color); tlSnap(); return r; })(dwEndStroke);

/* ---------- colors you used ---------- */
function rememberColor(c) { const r = DW_PREF.recent || []; const i = r.indexOf(c); if (i >= 0) r.splice(i, 1); r.unshift(c); DW_PREF.recent = r.slice(0, 10); savePref(); ibColors(); }

/* ---------- the side bar (size, opacity, color, quick undo) ---------- */
function vSlider(o) {
  const el = h('div', { class: 'vsl' }), fill = h('div', { class: 'vfill' }), val = h('div', { class: 'vval' });
  el.append(fill, val);
  const lg = v => o.log ? Math.log(v) : v, ex = v => o.log ? Math.exp(v) : v, mn = lg(o.min), mx = lg(o.max);
  let v = o.get();
  const show = () => { const f = clamp((lg(v) - mn) / (mx - mn), 0, 1); fill.style.height = (f * 100) + '%'; val.textContent = o.fmt ? o.fmt(v) : Math.round(v); };
  const at = e => { const r = el.getBoundingClientRect(); const f = clamp(1 - (e.clientY - r.top) / r.height, 0, 1); v = ex(mn + f * (mx - mn)); v = o.step ? Math.round(v / o.step) * o.step : v; v = clamp(v, o.min, o.max); o.set(v); show(); };
  el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); at(e); });
  el.addEventListener('pointermove', e => { if (el.hasPointerCapture(e.pointerId)) at(e); });
  el.refresh = () => { v = o.get(); show(); }; show(); return el;
}
function ibSizeKey() { const t = DW_PREF.tool; if (PAINT[t]) return PAINT[t].size; if (t === 'line' || t === 'shape') return 'lw'; if (PH_H[t] && PH_H[t].brush) return 'psize'; return PAINT.brush.size; }
function ibColors() {
  const box = $('#ibCols'); if (!box) return; box.innerHTML = '';
  for (const c of (DW_PREF.recent || []).slice(0, 6)) box.append(h('button', { class: 'ibc', style: { background: css(c) }, title: 'Use this color', onclick: () => { DW_PREF.color = c; savePref(); ibSync(); dwToolUI(); } }));
}
function ibSync() { const s = $('#ibSize'), o = $('#ibOp'), c = $('#ibColor'); if (s) s.refresh(); if (o) o.refresh(); if (c && c.set) c.set(DW_PREF.color); }
function buildIbBar() {
  if (!DW.stageEl) return; const old = $('#ibbar'); if (old) old.remove();
  const bar = h('div', { id: 'ibbar' });
  const size = vSlider({ min: 1, max: 500, log: true, get: () => DW_PREF[ibSizeKey()] || 10, set: v => { DW_PREF[ibSizeKey()] = Math.round(v * 10) / 10; savePref(); }, fmt: v => v < 10 ? v.toFixed(1) : Math.round(v) }); size.id = 'ibSize';
  const op = vSlider({ min: 1, max: 100, step: 1, get: () => DW_PREF[dwOpKey()], set: v => { DW_PREF[dwOpKey()] = v; savePref(); }, fmt: v => Math.round(v) + '%' }); op.id = 'ibOp';
  const col = colorBtn({ value: DW_PREF.color, onInput: (v, f) => { DW_PREF.color = v; savePref(); if (DW.colorBtn) DW.colorBtn.set(v); if (f) rememberColor(v); } }); col.id = 'ibColor'; col.classList.add('ibsw');
  bar.append(h('div', { class: 'iblab' }, 'Size'), size, h('div', { class: 'iblab' }, 'Opacity'), op, col, h('div', { id: 'ibCols' }),
    h('button', { class: 'ibb', title: 'Eyedropper', html: icon('dpick'), onclick: () => { DW_PREF.tool = 'pick'; savePref(); dwToolUI(); } }));
  DW.stageEl.append(bar);
  const turn = h('div', { id: 'ibturn' },
    h('button', { class: 'ibb', title: 'Turn the canvas left', html: icon('rot90'), onclick: () => dwSetRot((DW_PREF.rot || 0) - 15) }),
    h('button', { class: 'ibt', id: 'ibRot', title: 'Straighten the canvas', onclick: () => dwSetRot(0) }, '0°'),
    h('button', { class: 'ibb', title: 'Turn the canvas right', html: icon('rotv'), onclick: () => dwSetRot((DW_PREF.rot || 0) + 15) }),
    h('button', { class: 'ibb' + (DW.flipView ? ' on' : ''), title: 'Mirror the view (checks your drawing)', html: icon('flipH'), onclick: e => { DW.flipView = !DW.flipView; e.currentTarget.classList.toggle('on', DW.flipView); dwFit(); dwRender(); } }),
    h('button', { class: 'ibb', title: 'Reference picture', html: icon('refwin'), onclick: openRefWin }),
    h('button', { class: 'ibb', title: 'Time-lapse', html: icon('timelapse'), onclick: timelapseMenu }));
  DW.stageEl.append(turn);
  ibColors(); ibSync(); dwViewCss();
}
buildDrawUI = (orig => function () {
  orig.apply(this, arguments);
  // one top row: the sections sit next to Cancel, and Draw does not need the second row
  const top = $('.dwtop', DW.root), modes = $('.dwmodes', DW.root);
  if (top && modes) { const seg = $('.secbtn', modes) || $('.seg', modes); if (seg) { seg.classList.add('dwsec'); top.children[0].after(seg); } if (DW.mode !== 'photo') modes.remove(); }
  bindTurn(DW.stageEl);
  if (DW.mode !== 'photo') buildIbBar();
  if (DW.mode !== 'photo' && DW_PREF.tl !== false) tlStart();
})(buildDrawUI);
dwToolUI = (orig => function () {
  orig.apply(this, arguments);
  ibSync();
  const t = DW_PREF.tool, o = DW.opts; if (!o || DW.panel) return;
  if (DW.mode !== 'photo' && !$('.phtitle', o)) { const d_ = DW_TOOLS.find(z => z[0] === t); if (d_) o.prepend(h('div', { class: 'phtitle' }, d_[1])); }
  if (t === 'sym') {
    o.innerHTML = ''; o.append(h('div', { class: 'phtitle' }, 'Symmetry'));
    o.append(h('div', { class: 'dwo' }, h('label', null, 'Kind'), selectBox({ options: SYM_MODES.map(([v, l]) => ({ v, l })), value: DW_PREF.sym, onChange: v => { DW_PREF.sym = v; savePref(); dwToolUI(); dwRender(); } })));
    if (DW_PREF.sym === 'rot' || DW_PREF.sym === 'kal') o.append(rangeRow('Copies', { min: 2, max: 32, step: 1, value: DW_PREF.symN, onInput: v => { DW_PREF.symN = v; savePref(); dwRender(); } }));
    o.append(h('div', { class: 'dwo' }, h('label', null, ''), h('button', { class: 'btn sm', onclick: () => { DW_PREF.symC = null; symCenter(); savePref(); dwRender(); } }, 'Middle of the picture')));
    o.append(h('div', { class: 'hint' }, 'Drag the round handle to move the middle. Then pick a brush: every stroke is copied around it. Works with brushes and the eraser.'));
  } else if (t === 'ruler' && PERSP(DW_PREF.ruler)) {
    o.append(h('div', { class: 'hint' }, DW_PREF.ruler === 'grid' ? 'Strokes snap to straight lines along the grid.' : 'Drag the round handles to place the vanishing points. Strokes lock to the nearest guide direction as you start them.'));
    if (DW_PREF.ruler === 'grid') o.append(rangeRow('Grid size', { min: 4, max: 512, step: 1, value: DW_PREF.gridSz, suf: 'px', onInput: v => { DW_PREF.gridSz = v; savePref(); dwRender(); } }));
    else o.append(h('div', { class: 'dwo' }, h('label', null, ''), h('button', { class: 'btn sm', onclick: () => { DW_PREF.persp = null; savePref(); dwRender(); } }, 'Put the points back')));
  } else if (t === 'frames') { o.innerHTML = ''; framesUI(o); }
  else if (t === 'tones') { o.innerHTML = ''; tonesUI(o); }
})(dwToolUI);
// the symmetry middle is dragged with the Symmetry tool
PH_H.sym = { down(p) { const C = symCenter(); return { move(q) { C.x = q.x; C.y = q.y; dwRender(); }, up() { savePref(); } }; } };
PH_H.frames = { down() { toast('Pick a layout and tap Make frames'); return null; } };
PH_H.tones = { down() { toast('Pick a tone and tap Fill'); return null; } };

/* ---------- comic frames ---------- */
const FRAME_LAYOUTS = { two: ['2 across', [[0, 0, .5, 1], [.5, 0, 1, 1]]], twoR: ['2 rows', [[0, 0, 1, .5], [0, .5, 1, 1]]], three: ['3 rows', [[0, 0, 1, 1 / 3], [0, 1 / 3, 1, 2 / 3], [0, 2 / 3, 1, 1]]], four: ['2 by 2', [[0, 0, .5, .5], [.5, 0, 1, .5], [0, .5, .5, 1], [.5, .5, 1, 1]]], six: ['3 by 2', [[0, 0, .5, 1 / 3], [.5, 0, 1, 1 / 3], [0, 1 / 3, .5, 2 / 3], [.5, 1 / 3, 1, 2 / 3], [0, 2 / 3, .5, 1], [.5, 2 / 3, 1, 1]]], big: ['1 big + 2', [[0, 0, 1, .55], [0, .55, .5, 1], [.5, .55, 1, 1]]], bigB: ['2 + 1 big', [[0, 0, .5, .45], [.5, 0, 1, .45], [0, .45, 1, 1]]], manga: ['Comic page', [[0, 0, .62, .3], [.62, 0, 1, .3], [0, .3, 1, .58], [0, .58, .4, 1], [.4, .58, 1, 1]]], strip: ['4 strip', [[0, 0, .25, 1], [.25, 0, .5, 1], [.5, 0, .75, 1], [.75, 0, 1, 1]]], slant: ['Slanted', 'slant'] };
Object.assign(DW_PREF, Object.assign({ frL: 'manga', frW: 8, frG: 24, frM: 40, frC: '#111111ff' }, DW_PREF));
function framesUI(o) {
  o.append(h('div', { class: 'phtitle' }, 'Comic frames'));
  o.append(h('div', { class: 'dwo' }, h('label', null, 'Layout'), selectBox({ options: Object.keys(FRAME_LAYOUTS).map(k => ({ v: k, l: FRAME_LAYOUTS[k][0] })), value: DW_PREF.frL, onChange: v => { DW_PREF.frL = v; savePref(); } })));
  o.append(rangeRow('Line width', { min: 1, max: 60, step: 1, value: DW_PREF.frW, suf: 'px', onInput: v => { DW_PREF.frW = v; savePref(); } }), rangeRow('Gap', { min: 0, max: 200, step: 1, value: DW_PREF.frG, suf: 'px', onInput: v => { DW_PREF.frG = v; savePref(); } }), rangeRow('Margin', { min: 0, max: 400, step: 1, value: DW_PREF.frM, suf: 'px', onInput: v => { DW_PREF.frM = v; savePref(); } }));
  o.append(h('div', { class: 'dwo' }, h('label', null, 'Line color'), colorBtn({ value: DW_PREF.frC, onInput: v => { DW_PREF.frC = v; savePref(); } })));
  o.append(h('div', { class: 'dwo' }, h('label', null, ''), h('button', { class: 'btn pri sm', onclick: makeFrames }, 'Make frames')));
  o.append(h('div', { class: 'hint' }, 'Adds a Frames layer on top: panel borders with white gaps between them. Draw on the layers under it.'));
}
function makeFrames() {
  const L = dwLayer('Frames'), x = L.cv.getContext('2d'), M = DW_PREF.frM, G = DW_PREF.frG, W = DW.w - M * 2, H = DW.h - M * 2;
  let rects = FRAME_LAYOUTS[DW_PREF.frL][1];
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, DW.w, DW.h);
  const polys = [];
  if (rects === 'slant') { const s = .08; polys.push([[0, 0], [1, 0], [1, .32 - s], [0, .32 + s]], [[0, .32 + s + .001], [1, .32 - s + .001], [1, .66 + s], [0, .66 - s]], [[0, .66 - s + .001], [1, .66 + s + .001], [1, 1], [0, 1]]); }
  else for (const [a, b, c, d] of rects) polys.push([[a, b], [c, b], [c, d], [a, d]]);
  x.globalCompositeOperation = 'destination-out';
  const path = poly => { x.beginPath(); poly.forEach(([px, py], i) => { const X = M + px * W + (px > 0 && px < 1 ? (px === poly.reduce((m, q) => Math.min(m, q[0]), 1) ? G / 2 : -G / 2) : 0), Y = M + py * H + (py > 0 && py < 1 ? (py <= poly.reduce((m, q) => Math.min(m, q[1]), 1) + 1e-6 ? G / 2 : -G / 2) : 0); i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.closePath(); };
  for (const p of polys) { path(p); x.fill(); }
  x.globalCompositeOperation = 'source-over'; x.strokeStyle = css(DW_PREF.frC); x.lineWidth = DW_PREF.frW; x.lineJoin = 'miter';
  for (const p of polys) { path(p); x.stroke(); }
  phSnapDoc(); DW.layers.push(L); DW.cur = DW.layers.length - 1; dirty(L); dwRender(); toast('Frames added on top. Pick a layer under it to draw.');
}

/* ---------- screentones and patterns ---------- */
const TONES = { dots: 'Dots', ldots: 'Big dots', lines: 'Lines', cross: 'Crosshatch', diag: 'Slanted lines', noise: 'Sand', gdots: 'Fading dots', speed: 'Speed lines', check: 'Checks', bricks: 'Bricks', waves: 'Waves', stars: 'Little stars' };
Object.assign(DW_PREF, Object.assign({ toneK: 'dots', toneS: 10, toneA: 45, toneO: 100 }, DW_PREF));
function tonePattern(k, s, col) {
  const T_ = Math.max(4, Math.round(s)), c = newLayerCanvas(T_ * 2, T_ * 2), x = c.getContext('2d'); x.fillStyle = x.strokeStyle = css(col); x.lineWidth = Math.max(1, T_ / 6);
  const n = T_ * 2;
  if (k === 'dots') { for (const [a, b] of [[.25, .25], [.75, .75], [.25, .75], [.75, .25]]) { x.beginPath(); x.arc(a * n, b * n, T_ * .22, 0, 7); x.fill(); } }
  else if (k === 'ldots') { x.beginPath(); x.arc(n / 2, n / 2, T_ * .6, 0, 7); x.fill(); }
  else if (k === 'lines') { x.fillRect(0, 0, n, x.lineWidth); x.fillRect(0, T_, n, x.lineWidth); }
  else if (k === 'cross') { x.fillRect(0, 0, n, x.lineWidth); x.fillRect(0, T_, n, x.lineWidth); x.fillRect(0, 0, x.lineWidth, n); x.fillRect(T_, 0, x.lineWidth, n); }
  else if (k === 'diag') { x.beginPath(); for (let i = -2; i <= 2; i++) { x.moveTo(i * T_, n); x.lineTo(i * T_ + n, 0); } x.stroke(); }
  else if (k === 'noise') { const r = rng(5); for (let i = 0; i < n * n / 6; i++) x.fillRect(Math.floor(r() * n), Math.floor(r() * n), 1, 1); }
  else if (k === 'check') { x.fillRect(0, 0, T_, T_); x.fillRect(T_, T_, T_, T_); }
  else if (k === 'bricks') { x.lineWidth = Math.max(1, T_ / 8); x.strokeRect(0, 0, n, T_); x.beginPath(); x.moveTo(T_, T_); x.lineTo(T_, n); x.moveTo(0, n); x.lineTo(n, n); x.moveTo(0, 0); x.lineTo(0, T_); x.stroke(); }
  else if (k === 'waves') { x.beginPath(); for (let i = 0; i <= n; i++) x.lineTo(i, T_ / 2 + Math.sin(i / n * Math.PI * 2) * T_ * .3); x.stroke(); x.beginPath(); for (let i = 0; i <= n; i++) x.lineTo(i, T_ * 1.5 + Math.sin(i / n * Math.PI * 2) * T_ * .3); x.stroke(); }
  else if (k === 'stars') { for (const [a, b] of [[.25, .3], [.75, .8]]) { x.beginPath(); for (let i = 0; i < 10; i++) { const an = -Math.PI / 2 + i * Math.PI / 5, rr = (i % 2 ? .1 : .25) * T_; x.lineTo(a * n + Math.cos(an) * rr, b * n + Math.sin(an) * rr); } x.fill(); } }
  return c;
}
function tonesUI(o) {
  o.append(h('div', { class: 'phtitle' }, 'Tones and patterns'));
  o.append(h('div', { class: 'dwo' }, h('label', null, 'Tone'), selectBox({ options: Object.keys(TONES).map(k => ({ v: k, l: TONES[k] })), value: DW_PREF.toneK, onChange: v => { DW_PREF.toneK = v; savePref(); } })));
  o.append(rangeRow('Size', { min: 3, max: 120, step: 1, value: DW_PREF.toneS, suf: 'px', onInput: v => { DW_PREF.toneS = v; savePref(); } }), rangeRow('Angle', { min: -90, max: 90, step: 1, value: DW_PREF.toneA, suf: '°', center: 0, onInput: v => { DW_PREF.toneA = v; savePref(); } }), rangeRow('Opacity', { min: 1, max: 100, step: 1, value: DW_PREF.toneO, suf: '%', onInput: v => { DW_PREF.toneO = v; savePref(); } }));
  o.append(h('div', { class: 'dwo' }, h('label', null, 'Color'), colorBtn({ value: DW_PREF.color, onInput: v => { DW_PREF.color = v; savePref(); } })));
  o.append(h('div', { class: 'dwo' }, h('label', null, ''), h('button', { class: 'btn pri sm', onclick: fillTone }, DW.sel ? 'Fill the selection' : 'Fill a new layer')));
  o.append(h('div', { class: 'hint' }, 'Select an area first (Select tool) to fill only that part. The tone goes on its own layer.'));
}
function fillTone() {
  const L = dwLayer(TONES[DW_PREF.toneK] + ' tone'), x = L.cv.getContext('2d');
  if (DW_PREF.toneK === 'speed') { const r = rng(3), cx = DW.w / 2, cy = DW.h / 2, R = Math.hypot(DW.w, DW.h); x.fillStyle = css(DW_PREF.color); for (let i = 0; i < 260; i++) { const a = r() * Math.PI * 2, w = (.002 + r() * .01) * Math.PI, r0 = R * (.22 + r() * .2); x.beginPath(); x.moveTo(cx + Math.cos(a - w) * R, cy + Math.sin(a - w) * R); x.lineTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); x.lineTo(cx + Math.cos(a + w) * R, cy + Math.sin(a + w) * R); x.fill(); } }
  else if (DW_PREF.toneK === 'gdots') { const s = DW_PREF.toneS; x.fillStyle = css(DW_PREF.color); for (let yy = 0; yy < DW.h + s; yy += s) for (let xx = (Math.round(yy / s) % 2) * s / 2; xx < DW.w + s; xx += s) { const f = 1 - yy / DW.h; x.beginPath(); x.arc(xx, yy, Math.max(0, s * .48 * f), 0, 7); x.fill(); } }
  else { const pt = x.createPattern(tonePattern(DW_PREF.toneK, DW_PREF.toneS, DW_PREF.color), 'repeat'); x.save(); x.translate(DW.w / 2, DW.h / 2); x.rotate(DW_PREF.toneA * Math.PI / 180); x.fillStyle = pt; const R = Math.hypot(DW.w, DW.h); x.fillRect(-R, -R, R * 2, R * 2); x.restore(); }
  if (DW.sel) { x.globalCompositeOperation = 'destination-in'; x.drawImage(DW.sel, 0, 0); x.globalCompositeOperation = 'source-over'; }
  L.op = DW_PREF.toneO; phSnapDoc(); DW.layers.splice(DW.cur + 1, 0, L); DW.cur++; dirty(L); dwRender(); toast('Tone added on a new layer');
}

/* ---------- reference window ---------- */
function openRefWin() {
  const old = $('#refwin'); if (old) { old.remove(); return; }
  const img = h('img', { alt: '' }), box = h('div', { id: 'refwin' }), hd = h('div', { class: 'refhd' }, h('span', null, 'Reference'),
    h('button', { class: 'tb', title: 'Pick a picture', html: icon('folder'), onclick: () => phPickFile(f => { img.src = URL.createObjectURL(f); }, 'image/*') }),
    h('button', { class: 'tb', title: 'Use the video frame', html: icon('camera'), onclick: () => { const c = newLayerCanvas(P.w, P.h); try { renderFrame(c.getContext('2d'), T, P.w, P.h); } catch (e) { } img.src = c.toDataURL('image/jpeg', .85); } }),
    h('button', { class: 'tb', title: 'Bigger', html: icon('zin'), onclick: () => { box.style.width = Math.min(innerWidth - 20, box.offsetWidth * 1.25) + 'px'; } }),
    h('button', { class: 'tb', title: 'Smaller', html: icon('zout'), onclick: () => { box.style.width = Math.max(120, box.offsetWidth / 1.25) + 'px'; } }),
    h('button', { class: 'tb', title: 'Close', html: icon('close'), onclick: () => box.remove() }));
  box.append(hd, img); DW.root.append(box);
  { const c = docFlat(); img.src = c.toDataURL('image/jpeg', .8); }
  let d0 = null; hd.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; hd.setPointerCapture(e.pointerId); d0 = { x: e.clientX - box.offsetLeft, y: e.clientY - box.offsetTop }; });
  hd.addEventListener('pointermove', e => { if (!d0) return; box.style.left = clamp(e.clientX - d0.x, 0, innerWidth - 60) + 'px'; box.style.top = clamp(e.clientY - d0.y, 0, innerHeight - 40) + 'px'; });
  hd.addEventListener('pointerup', () => d0 = null);
}

/* ---------- time-lapse: a picture after every stroke, played back as a video ---------- */
const TL_REC = { shots: [], busy: false };
function tlStart() { TL_REC.shots = []; TL_REC.w = 0; tlSnap(true); }
function tlSnap(first) {
  if (!DW.on || DW.mode === 'photo' || DW_PREF.tl === false || TL_REC.busy) return;
  const f = docFlat(), sc = Math.min(1, 1080 / Math.max(DW.w, DW.h)), w = Math.max(2, Math.round(DW.w * sc / 2) * 2), hh = Math.max(2, Math.round(DW.h * sc / 2) * 2);
  const c = newLayerCanvas(w, hh), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, hh); x.drawImage(f, 0, 0, w, hh);
  TL_REC.w = w; TL_REC.h = hh; c.toBlob(b => { if (b) { TL_REC.shots.push(b); if (TL_REC.shots.length > 3000) TL_REC.shots.splice(1, 1); } }, 'image/jpeg', .82);
}
function timelapseMenu() {
  const n = TL_REC.shots.length;
  let secs = clamp(Math.round(n / 8), 5, 60);
  const body = h('div', null, h('div', { class: 'note', style: { marginBottom: '10px' } }, DW_PREF.tl === false ? 'Time-lapse is off.' : n + ' steps recorded since you opened this drawing.'),
    row('', checkBox('Record a time-lapse while I draw', DW_PREF.tl !== false, v => { DW_PREF.tl = v; savePref(); if (v) tlStart(); })),
    rangeRow('Length', { min: 3, max: 120, step: 1, value: secs, suf: 's', onInput: v => secs = v }));
  modal('Time-lapse', body, [{ l: 'Close' }, { l: 'Save video', onClick: () => tlRender(secs, 'save') }, { l: 'Put in Animate', pri: 1, onClick: () => tlRender(secs, 'clip') }], { width: 420 });
}
async function tlRender(secs, how) {
  if (TL_REC.shots.length < 2) { toast('Draw a few strokes first'); return; }
  tlSnap();
  await sleep(200);
  const w = TL_REC.w, hh = TL_REC.h, c = newLayerCanvas(w, hh), x = c.getContext('2d');
  const types = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'], type = types.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
  if (!type) { toast('This browser cannot record video'); return; }
  const stream = c.captureStream(30), rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8e6 }), parts = [];
  rec.ondataavailable = e => e.data.size && parts.push(e.data);
  const imgs = []; for (const b of TL_REC.shots) imgs.push(await createImageBitmap(b));
  const done = new Promise(r => rec.onstop = r);
  toast('Making the time-lapse…', 120000);
  TL_REC.busy = true; rec.start();
  const per = secs * 1000 / imgs.length, t0 = performance.now();
  await new Promise(res => { const step = () => { const t = performance.now() - t0, i = Math.min(imgs.length - 1, Math.floor(t / per)); x.drawImage(imgs[i], 0, 0, w, hh); if (t < secs * 1000 + 1200) requestAnimationFrame(step); else res(); }; step(); });
  rec.stop(); await done; TL_REC.busy = false;
  const blob = new Blob(parts, { type: type.split(';')[0] }), ext = type.includes('mp4') ? 'mp4' : 'webm';
  if (how === 'save') { downloadBlob(blob, 'time-lapse.' + ext); toast('Time-lapse saved'); }
  else { const m = await addMedia(blob, 'Time-lapse.' + ext); if (m) { const old = T; addMediaClip(m, false); T = old; toast('Time-lapse is on the video timeline'); } }
}
