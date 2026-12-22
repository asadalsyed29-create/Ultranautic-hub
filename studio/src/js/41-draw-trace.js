/* ================= Nautic Studio: Draw > Trace ================= */
/* A see-through picture over (or under) the drawing to trace with the normal brushes.
   It is only a guide: it is never part of the layers, the saved picture or any export.
   DW.trace = { img, x, y (middle, in drawing pixels), s (scale), rot (degrees), op (%), vis, lock, place: 'over' | 'under' } */

ICONS.trace = 'M3.5 4.5h11v9h-11zM6 11.5l2.5-3 2 2 1.5-1.5 2 2.5M13 20.5l7-7 1.5 1.5-7 7H13z';
DW_TOOLS.splice(DW_TOOLS.findIndex(t => t[0] === 'sym') + 1, 0, ['trace', 'Trace', 'trace']);
Object.assign(DW_PREF, Object.assign({ trMode: 'outline', trTol: 40, trLw: 4, trSpeck: 20 }, DW_PREF));

function trW() { return DW.trace.img.width * DW.trace.s; }
function trH() { return DW.trace.img.height * DW.trace.s; }
function trFit() {
  const T = DW.trace; if (!T) return;
  T.s = Math.min(DW.w / T.img.width, DW.h / T.img.height) * .9; T.x = DW.w / 2; T.y = DW.h / 2; T.rot = 0;
}
async function trImport() {
  phPickFile(async f => {
    try {
      const c = await loadImageFile(f);
      const old = DW.trace;
      DW.trace = { img: c, x: 0, y: 0, s: 1, rot: 0, op: old ? old.op : 50, vis: true, lock: false, place: old ? old.place : 'over' };
      trFit(); dwToolUI(); dwRender(); toast('Picture ready to trace');
    } catch (e) { toast('That picture could not be opened'); }
  }, 'image/*');
}
// draws the picture in drawing space (the caller has the view transform set)
function trDraw(x, place) {
  const T = DW.trace; if (!T || !T.vis || T.place !== place) return;
  x.save(); x.globalAlpha = T.op / 100; x.imageSmoothingEnabled = true;
  x.translate(T.x, T.y); x.rotate(T.rot * Math.PI / 180);
  x.drawImage(T.img, -trW() / 2, -trH() / 2, trW(), trH());
  x.restore();
}
// a point in the picture's own frame (0,0 = its middle, not turned)
function trLocal(p) { const T = DW.trace, a = -T.rot * Math.PI / 180, dx = p.x - T.x, dy = p.y - T.y; return { x: dx * Math.cos(a) - dy * Math.sin(a), y: dx * Math.sin(a) + dy * Math.cos(a) }; }
function trCorners() {
  const T = DW.trace, a = T.rot * Math.PI / 180, w = trW() / 2, hh = trH() / 2;
  return [[-w, -hh], [w, -hh], [w, hh], [-w, hh]].map(([lx, ly]) => ({ x: T.x + lx * Math.cos(a) - ly * Math.sin(a), y: T.y + lx * Math.sin(a) + ly * Math.cos(a) }));
}

PH_H.trace = {
  ui(o) {
    const T = DW.trace;
    if (!T) {
      o.append(h('div', { class: 'dwo' }, h('label', null, ''), h('button', { class: 'btn pri sm', onclick: trImport }, 'Import a picture')));
      o.append(h('div', { class: 'hint' }, 'Put a picture on the canvas as a see-through guide, then draw over it with any brush. The picture is never saved into the drawing or exported.'));
      return;
    }
    o.append(h('div', { class: 'dwo' }, h('label', null, ''),
      checkBox('Show', T.vis, v => { T.vis = v; dwRender(); }),
      checkBox('Lock', T.lock, v => { T.lock = v; dwRender(); })));
    o.append(rangeRow('Opacity', { min: 5, max: 100, step: 1, value: T.op, suf: '%', onInput: v => { T.op = v; dwRender(); } }));
    o.append(rangeRow('Size', { min: 1, max: 1000, step: 1, value: Math.round(T.s * 100), suf: '%', onInput: v => { if (T.lock) return; T.s = v / 100; dwRender(); } }));
    o.append(rangeRow('Turn', { min: -180, max: 180, step: 1, value: Math.round(T.rot), suf: '°', onInput: v => { if (T.lock) return; T.rot = v; dwRender(); } }));
    o.append(h('div', { class: 'dwo' }, h('label', null, 'Place'), segBox({ options: [{ v: 'over', l: 'Over' }, { v: 'under', l: 'Under' }], value: T.place, onChange: v => { T.place = v; dwRender(); } })));
    o.append(h('div', { class: 'dwo' }, h('label', null, ''),
      h('button', { class: 'btn sm', onclick: () => { if (T.lock) { toast('Unlock the picture first'); return; } trFit(); dwToolUI(); dwRender(); } }, 'Fit to the canvas'),
      h('button', { class: 'btn sm', onclick: trImport }, 'Other picture'),
      h('button', { class: 'btn sm', onclick: () => { DW.trace = null; dwToolUI(); dwRender(); } }, 'Remove')));
    o.append(h('div', { class: 'hint' }, T.lock ? 'Locked: the picture stays put. Pick a brush and trace over it.' : 'Drag the picture to move it, drag a corner to resize it. Lock it, then pick a brush and trace over it.'));
    // automatic outline onto a new layer
    o.append(h('div', { class: 'phtitle' }, 'Auto trace'));
    o.append(h('div', { class: 'dwo' }, h('label', null, 'Trace'), selectBox({ options: [{ v: 'outline', l: 'Outline of the shapes' }, { v: 'lines', l: 'Dark lines' }], value: DW_PREF.trMode, onChange: v => { DW_PREF.trMode = v; savePref(); dwToolUI(); } })));
    if (DW_PREF.trMode === 'outline') {
      o.append(rangeRow('Tolerance', { min: 1, max: 200, step: 1, value: DW_PREF.trTol, onInput: v => { DW_PREF.trTol = v; savePref(); } }));
      o.append(rangeRow('Line width', { min: 1, max: 60, step: 1, value: DW_PREF.trLw, suf: 'px', onInput: v => { DW_PREF.trLw = v; savePref(); } }));
      o.append(rangeRow('Skip specks', { min: 0, max: 400, step: 1, value: DW_PREF.trSpeck, suf: 'px', onInput: v => { DW_PREF.trSpeck = v; savePref(); } }));
    } else o.append(rangeRow('Darkness', { min: 10, max: 250, step: 1, value: DW_PREF.trDark || 110, onInput: v => { DW_PREF.trDark = v; savePref(); } }));
    o.append(h('div', { class: 'dwo' }, h('label', null, 'Color'), colorBtn({ value: DW_PREF.color, onInput: v => { DW_PREF.color = v; savePref(); } })));
    o.append(h('div', { class: 'dwo' }, h('label', null, ''), h('button', { class: 'btn pri sm', onclick: trAuto }, 'Trace onto a new layer')));
    o.append(h('div', { class: 'hint' }, DW_PREF.trMode === 'outline' ? 'Draws a line around the shapes in the picture (see-through parts, or anything that stands out from the background color). Tolerance sets how different from the background a color must be.' : 'Copies the dark lines of the picture in your color. Raise Darkness to catch lighter lines.'));
  },
  down(p) {
    const T = DW.trace; if (!T) { toast('Import a picture first'); return null; }
    if (!T.vis) { toast('The picture is hidden'); return null; }
    if (T.lock) { toast('The picture is locked. Pick a brush to trace it.'); return null; }
    const z = DW.view.z, cs = trCorners();
    for (const c of cs) if (Math.hypot(p.x - c.x, p.y - c.y) * z < 28) {
      const d0 = Math.hypot(p.x - T.x, p.y - T.y) || 1, s0 = T.s;
      return { move(q) { T.s = Math.max(.01, s0 * Math.hypot(q.x - T.x, q.y - T.y) / d0); }, up() { dwToolUI(); } };
    }
    const l = trLocal(p);
    if (Math.abs(l.x) <= trW() / 2 + 20 / z && Math.abs(l.y) <= trH() / 2 + 20 / z) {
      const x0 = T.x, y0 = T.y;
      return { move(q) { T.x = x0 + q.x - p.x; T.y = y0 + q.y - p.y; }, up() { } };
    }
    return null;
  },
  overlay(x, d, v, S) {
    const T = DW.trace; if (!T || !T.vis) return;
    const cs = trCorners().map(c => S(c.x, c.y));
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.lineWidth = 1 * d; x.setLineDash(T.lock ? [3 * d, 5 * d] : [6 * d, 4 * d]); x.strokeStyle = 'rgba(63,214,192,.95)';
    x.beginPath(); cs.forEach(([X, Y], i) => i ? x.lineTo(X, Y) : x.moveTo(X, Y)); x.closePath(); x.stroke(); x.setLineDash([]);
    if (!T.lock) for (const [X, Y] of cs) handleDot(x, X, Y, 7 * d, false);
  }
};

/* ---------- auto trace ---------- */
// the guide as it sits on the canvas, at drawing size
function trPlaced() {
  const c = newLayerCanvas(DW.w, DW.h), x = c.getContext('2d'), T = DW.trace;
  x.translate(T.x, T.y); x.rotate(T.rot * Math.PI / 180); x.drawImage(T.img, -trW() / 2, -trH() / 2, trW(), trH());
  return c;
}
// the most common color along the picture's edge = its background
function trBackground() {
  const im = DW.trace.img, W = im.width, H = im.height, d = im.getContext('2d').getImageData(0, 0, W, H).data, cnt = new Map();
  let clear = 0, n = 0;
  const add = (X, Y) => { const i = (Y * W + X) * 4; n++; if (d[i + 3] < 128) { clear++; return; } const k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | (d[i + 2] >> 4); cnt.set(k, (cnt.get(k) || 0) + 1); };
  for (let X = 0; X < W; X += 2) { add(X, 0); add(X, H - 1); }
  for (let Y = 0; Y < H; Y += 2) { add(0, Y); add(W - 1, Y); }
  if (clear > n * .3) return null; // a see-through background: use the see-through parts
  let best = 0, bk = 0; for (const [k, v] of cnt) if (v > best) { best = v; bk = k; }
  return [((bk >> 8) & 15) * 16 + 8, ((bk >> 4) & 15) * 16 + 8, (bk & 15) * 16 + 8];
}
async function trAuto() {
  if (!DW.trace) return;
  toast('Tracing…', 8000); await new Promise(r => setTimeout(r, 30));
  const W = DW.w, H = DW.h, src = trPlaced().getContext('2d').getImageData(0, 0, W, H).data;
  const L = dwLayer(DW_PREF.trMode === 'outline' ? 'Traced outline' : 'Traced lines'), x = L.cv.getContext('2d');
  const [cr, cg, cb, ca] = hexToRgba(DW_PREF.color);
  if (DW_PREF.trMode === 'lines') {
    const out = x.createImageData(W, H), o = out.data, lim = DW_PREF.trDark || 110;
    for (let i = 0; i < W * H; i++) {
      const j = i * 4; if (src[j + 3] < 40) continue;
      const lum = src[j] * .3 + src[j + 1] * .59 + src[j + 2] * .11;
      const a = clamp((lim - lum) / 24 + .5, 0, 1) * src[j + 3] / 255; if (a <= 0) continue;
      o[j] = cr; o[j + 1] = cg; o[j + 2] = cb; o[j + 3] = a * ca * 255;
    }
    x.putImageData(out, 0, 0);
  } else {
    const bg = trBackground(), tol = DW_PREF.trTol, m = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) {
      const j = i * 4; if (src[j + 3] < 128) continue;
      m[i] = bg ? (Math.max(Math.abs(src[j] - bg[0]), Math.abs(src[j + 1] - bg[1]), Math.abs(src[j + 2] - bg[2])) > tol ? 1 : 0) : 1;
    }
    const loops = trContours(m, W, H, DW_PREF.trSpeck);
    if (!loops.length) { toast('No shapes found. Try another Tolerance.'); return; }
    x.strokeStyle = css(DW_PREF.color); x.lineWidth = DW_PREF.trLw; x.lineJoin = 'round'; x.lineCap = 'round';
    x.beginPath();
    for (const pts of loops) { for (let k = 0; k < pts.length; k += 2) k ? x.lineTo(pts[k], pts[k + 1]) : x.moveTo(pts[k], pts[k + 1]); x.closePath(); }
    x.stroke();
  }
  phSnapDoc();
  DW.layers.splice(DW.cur + 1, 0, L); DW.cur++;
  dwUndoUI(); dwRender(); toast('Traced onto "' + L.name + '". Untick Show to see it on its own.');
}
// outlines of a 0/1 mask: pixel edges chained into closed loops, then smoothed
function trContours(m, W, H, speck) {
  const V = (W + 1) * (H + 1), head = new Int32Array(V).fill(-1), eFrom = [], eTo = [], eNext = [];
  const add = (a, b) => { eFrom.push(a); eTo.push(b); eNext.push(head[a]); head[a] = eFrom.length - 1; };
  const at = (X, Y) => X >= 0 && Y >= 0 && X < W && Y < H && m[Y * W + X];
  const v = (X, Y) => Y * (W + 1) + X;
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    if (!m[Y * W + X]) continue;
    if (!at(X, Y - 1)) add(v(X, Y), v(X + 1, Y));
    if (!at(X + 1, Y)) add(v(X + 1, Y), v(X + 1, Y + 1));
    if (!at(X, Y + 1)) add(v(X + 1, Y + 1), v(X, Y + 1));
    if (!at(X - 1, Y)) add(v(X, Y + 1), v(X, Y));
  }
  const used = new Uint8Array(eFrom.length), loops = [];
  for (let e0 = 0; e0 < eFrom.length; e0++) {
    if (used[e0]) continue;
    const pts = []; let e = e0;
    while (e >= 0 && !used[e]) {
      used[e] = 1; const a = eFrom[e]; pts.push(a % (W + 1), Math.floor(a / (W + 1)));
      let n = head[eTo[e]]; while (n >= 0 && used[n]) n = eNext[n]; e = n;
    }
    if (pts.length / 2 < Math.max(4, speck)) continue;
    loops.push(trSmooth(pts));
  }
  return loops;
}
function trSmooth(p) {
  const n = p.length / 2; let a = Float32Array.from(p), b = new Float32Array(p.length);
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < n; i++) { const pi = ((i - 1 + n) % n) * 2, ni = ((i + 1) % n) * 2; b[i * 2] = (a[pi] + 2 * a[i * 2] + a[ni]) / 4; b[i * 2 + 1] = (a[pi + 1] + 2 * a[i * 2 + 1] + a[ni + 1]) / 4; }
    [a, b] = [b, a];
  }
  const out = [a[0], a[1]];
  for (let i = 1; i < n; i++) { const lx = out[out.length - 2], ly = out[out.length - 1]; if (Math.hypot(a[i * 2] - lx, a[i * 2 + 1] - ly) >= .8) out.push(a[i * 2], a[i * 2 + 1]); }
  return out;
}

/* ---------- keep the guide with the drawing (saved as a hidden picture, never in the flattened picture) ---------- */
openDraw = (orig => async function (c, opts) {
  const r = await orig.apply(this, arguments);
  DW.trace = null;
  const t = c && c.draw && !(opts && (opts.src || opts.blank)) ? c.draw.trace : null, m = t && MEDIA[t.media];
  if (t && m && m.el) {
    const im = newLayerCanvas(m.w || m.el.naturalWidth || m.el.width, m.h || m.el.naturalHeight || m.el.height); im.getContext('2d').drawImage(m.el, 0, 0, im.width, im.height);
    DW.trace = { img: im, x: t.x, y: t.y, s: t.s, rot: t.rot, op: t.op, vis: t.vis, lock: t.lock, place: t.place || 'over', media: t.media };
    if (DW_PREF.tool === 'trace') dwToolUI();
    dwRender();
  }
  return r;
})(openDraw);
closeDraw = (orig => async function (save) {
  const T = DW.trace, c0 = DW.clip;
  let meta = null;
  if (save && T) {
    if (!T.media) T.media = (await addMedia(await canvasBlob(T.img), '~trace-guide.png')).id;
    meta = { media: T.media, x: T.x, y: T.y, s: T.s, rot: T.rot, op: T.op, vis: T.vis, lock: T.lock, place: T.place };
  }
  const before = new Set(allClips());
  const r = await orig.apply(this, arguments);
  if (save && !DW.on) {
    const c = c0 || allClips().find(z => !before.has(z) && z.draw);
    if (c && c.draw) { if (meta) c.draw.trace = meta; else delete c.draw.trace; commit(); }
  }
  return r;
})(closeDraw);
