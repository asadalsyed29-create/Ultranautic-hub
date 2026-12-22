/* ================= Nautic Studio: Draw > Trace ================= */
/* Add a picture the normal way (Draw on a photo, Draw on picture, or Photo > Place a photo as a new layer),
   then pick the part of it to trace (tap a shape or draw around it) and trace it onto a new layer.
   DW.trSrc = id of the layer traced from, DW.trPick = { m: 0/1 per pixel, cv: preview } */

ICONS.trace = 'M3.5 4.5h11v9h-11zM6 11.5l2.5-3 2 2 1.5-1.5 2 2.5M13 20.5l7-7 1.5 1.5-7 7H13z';
DW_TOOLS.splice(DW_TOOLS.findIndex(t => t[0] === 'sym') + 1, 0, ['trace', 'Trace', 'trace']);
Object.assign(DW_PREF, Object.assign({ trPick: 'tap', trMode: 'outline', trTol: 40, trLw: 4, trSpeck: 20 }, DW_PREF));
const TR_PICK = [{ v: 'tap', l: 'Tap a shape' }, { v: 'lasso', l: 'Draw around it' }];

function trHasPixels(L) { if (!L || L.kind === 'adj' || L.kind === 'text' || !L.cv) return false; const W = DW.w, H = DW.h, s = Math.max(1, Math.floor(Math.max(W, H) / 256)), c = newLayerCanvas(Math.ceil(W / s), Math.ceil(H / s)), x = c.getContext('2d'); x.drawImage(L.cv, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return true; return false; }
// the layer to trace from: the one picked before, else the lowest layer with something on it
function trSrc() {
  let L = DW.layers.find(l => l.id === DW.trSrc);
  if (!L || !trHasPixels(L)) { L = DW.layers.find(trHasPixels) || null; DW.trSrc = L ? L.id : null; }
  return L;
}

PH_H.trace = {
  ui(o) {
    const L = trSrc();
    if (!L) {
      o.append(h('div', { class: 'hint' }, 'First add the picture you want to trace: start with Draw on a photo, use Draw on picture in Animate, or in Photo use File > Place a photo as a new layer. Then come back here and pick what to trace.'));
      return;
    }
    const mode = DW_PREF.trPick === 'lasso' ? 'lasso' : 'tap';
    o.append(h('div', { class: 'dwo' }, h('label', null, 'Trace from'), selectBox({ options: DW.layers.filter(trHasPixels).map(l => ({ v: l.id, l: l.name })), value: L.id, onChange: v => { DW.trSrc = v; DW.trPick = null; dwToolUI(); dwRender(); } })));
    o.append(h('div', { class: 'phtitle' }, 'Pick what to trace'));
    o.append(h('div', { class: 'dwo' }, h('label', null, ''), segBox({ options: TR_PICK, value: mode, onChange: v => { DW_PREF.trPick = v; savePref(); DW.trLasso = null; dwToolUI(); dwRender(); } })));
    o.append(rangeRow('Tolerance', { min: 1, max: 200, step: 1, value: DW_PREF.trTol, onInput: v => { DW_PREF.trTol = v; savePref(); } }));
    o.append(h('div', { class: 'dwo' }, h('label', null, ''),
      h('button', { class: 'btn sm', onclick: () => { if (!DW.trPick) return; trPickUndoStep(); DW.trPick = null; dwRender(); } }, 'Clear pick'),
      h('button', { class: 'btn sm', onclick: () => { trPickAll(); dwRender(); } }, 'Pick everything')));
    o.append(h('div', { class: 'hint' }, mode === 'tap' ? 'Tap a shape in the picture to pick it. Tap more shapes to add them.' : 'Draw a loop around the part you want. Only the shapes inside it are picked. Draw more loops to add more.'));
    o.append(h('div', { class: 'phtitle' }, 'Trace it'));
    o.append(h('div', { class: 'dwo' }, h('label', null, 'Trace'), selectBox({ options: [{ v: 'outline', l: 'Outline' }, { v: 'lines', l: 'Dark lines' }], value: DW_PREF.trMode, onChange: v => { DW_PREF.trMode = v; savePref(); dwToolUI(); } })));
    if (DW_PREF.trMode === 'outline') {
      o.append(rangeRow('Line width', { min: 1, max: 60, step: 1, value: DW_PREF.trLw, suf: 'px', onInput: v => { DW_PREF.trLw = v; savePref(); } }));
      o.append(rangeRow('Skip specks', { min: 0, max: 400, step: 1, value: DW_PREF.trSpeck, suf: 'px', onInput: v => { DW_PREF.trSpeck = v; savePref(); } }));
    } else o.append(rangeRow('Darkness', { min: 10, max: 250, step: 1, value: DW_PREF.trDark || 110, onInput: v => { DW_PREF.trDark = v; savePref(); } }));
    o.append(h('div', { class: 'dwo' }, h('label', null, 'Color'), colorBtn({ value: DW_PREF.color, onInput: v => { DW_PREF.color = v; savePref(); } })));
    o.append(h('div', { class: 'dwo' }, h('label', null, ''), h('button', { class: 'btn pri sm', onclick: trAuto }, 'Trace onto a new layer')));
    o.append(h('div', { class: 'hint' }, DW_PREF.trMode === 'outline' ? 'Draws a line around what you picked.' : 'Copies the dark lines inside what you picked, in your color. Raise Darkness to catch lighter lines.'));
  },
  down(p) {
    if (!trSrc()) { toast('Add a picture first'); return null; }
    if (DW_PREF.trPick === 'lasso') {
      DW.trLasso = [p];
      return { move(q) { const l = DW.trLasso, z = l[l.length - 1]; if (Math.hypot(q.x - z.x, q.y - z.y) * DW.view.z > 3) l.push(q); }, up() { const l = DW.trLasso; DW.trLasso = null; if (l && l.length > 2) trPickLasso(l); dwRender(); }, cancel() { DW.trLasso = null; dwRender(); } };
    }
    return { up() { trPickTap(p); }, cancel() { } }; // a tap, picked when the finger lifts (two fingers move the view instead)
  },
  overlay(x, d, v, S) {
    if (DW.trPick) { if (!DW.trPick.cv) DW.trPick.cv = trPickCanvas(); x.save(); x.setTransform(d * v.z, 0, 0, d * v.z, d * v.x, d * v.y); x.imageSmoothingEnabled = false; x.drawImage(DW.trPick.cv, 0, 0); x.restore(); }
    if (DW.trLasso) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.lineWidth = 2 * d; x.strokeStyle = 'rgba(63,214,192,.95)'; x.setLineDash([6 * d, 4 * d]); x.beginPath(); DW.trLasso.forEach((q, i) => { const [X, Y] = S(q.x, q.y); i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.stroke(); x.restore(); }
  }
};

/* ---------- picking ---------- */
// the background colors, read from sample pixels (the picture's edge, or the line you drew around a shape).
// A board or busy background has several colors: every color that is common along the samples counts.
// Returns null when the background is see-through.
function trBgColors(d, idx) {
  const cnt = new Map(); let clear = 0;
  for (const i of idx) { const j = i * 4; if (d[j + 3] < 128) { clear++; continue; } const k = (d[j] >> 4) << 8 | (d[j + 1] >> 4) << 4 | (d[j + 2] >> 4); let c = cnt.get(k); if (!c) cnt.set(k, c = [0, 0, 0, 0]); c[0]++; c[1] += d[j]; c[2] += d[j + 1]; c[3] += d[j + 2]; }
  if (clear > idx.length * .3) return null;
  const min = Math.max(3, (idx.length - clear) * .02), out = [];
  for (const c of cnt.values()) if (c[0] >= min) out.push([c[1] / c[0], c[2] / c[0], c[3] / c[0]]);
  return out;
}
// 1 where a pixel stands out from every background color
function trFg(src, W, H, bg, inside) {
  const tol = DW_PREF.trTol, fg = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    if (inside && !inside[i]) continue;
    const j = i * 4; if (src[j + 3] < 128) continue;
    if (!bg) { fg[i] = 1; continue; }
    let far = 1; for (const c of bg) if (Math.max(Math.abs(src[j] - c[0]), Math.abs(src[j + 1] - c[1]), Math.abs(src[j + 2] - c[2])) <= tol) { far = 0; break; }
    fg[i] = far;
  }
  return fg;
}
// fill the holes: background that can't be reached from the outside is part of the shape
// (a white piece with a dark outline on a light square is picked whole)
function trFillHoles(fg, W, H, outside) {
  const seen = new Uint8Array(W * H), st = [];
  const seed = i => { if (!fg[i] && !seen[i]) { seen[i] = 1; st.push(i); } };
  if (outside) { for (let i = 0; i < W * H; i++) if (outside[i]) seed(i); }
  else { for (let x = 0; x < W; x++) { seed(x); seed((H - 1) * W + x); } for (let y = 0; y < H; y++) { seed(y * W); seed(y * W + W - 1); } }
  while (st.length) { const i = st.pop(), x = i % W; if (x > 0) seed(i - 1); if (x < W - 1) seed(i + 1); if (i >= W) seed(i - W); if (i < W * (H - 1)) seed(i + W); }
  const out = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) out[i] = (outside && outside[i]) ? 0 : seen[i] ? 0 : 1;
  return out;
}
// the source layer's pixels, and the shapes in it (against the colors along the picture's edge)
function trInfo() {
  const L = trSrc(), W = DW.w, H = DW.h, src = L.cv.getContext('2d').getImageData(0, 0, W, H).data, idx = [];
  for (let x = 0; x < W; x += 2) idx.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y += 2) idx.push(y * W, y * W + W - 1);
  return { src, fg: trFillHoles(trFg(src, W, H, trBgColors(src, idx)), W, H) };
}
// undo / redo also covers picking: an undo step { trp } holds the pick before the change ({ doc, trp } for a trace)
const trPickCopy = () => DW.trPick ? { m: DW.trPick.m.slice() } : null;
function trPickUndoStep() { DW.undo.push({ trp: trPickCopy() }); DW.redo = []; phUndoTrim(); dwUndoUI(); }
dwSwap = (orig => function (from, to) {
  const s = from[from.length - 1]; if (!s || !('trp' in s)) return orig.apply(this, arguments);
  from.pop(); const cur = { trp: trPickCopy() }; if (s.doc) cur.doc = phDocState(); to.push(cur);
  DW.trPick = s.trp ? { m: s.trp.m } : null;
  if (s.doc) phDocRestore(s.doc);
  dwUndoUI(); dwRender();
})(dwSwap);
function trPickAdd(m) {
  const n = DW.w * DW.h;
  let any = 0; for (let i = 0; i < n; i++) if (m[i]) { any = 1; break; }
  if (!any) return 0;
  trPickUndoStep();
  if (!DW.trPick || DW.trPick.m.length !== n) DW.trPick = { m: new Uint8Array(n) };
  const P_ = DW.trPick.m; for (let i = 0; i < n; i++) if (m[i]) P_[i] = 1;
  DW.trPick.cv = null; return 1;
}
function trPickAll() { if (!trPickAdd(trInfo().fg)) toast('Nothing stands out from the background. Try another Tolerance.'); }
function trGrow(m, W, H, r) {
  const a = new Uint8Array(W * H), b = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) { let last = -1e9; for (let x = 0; x < W; x++) { if (m[y * W + x]) last = x; if (x - last <= r) a[y * W + x] = 1; } last = 1e9; for (let x = W - 1; x >= 0; x--) { if (m[y * W + x]) last = x; if (last - x <= r) a[y * W + x] = 1; } }
  for (let x = 0; x < W; x++) { let last = -1e9; for (let y = 0; y < H; y++) { if (a[y * W + x]) last = y; if (y - last <= r) b[y * W + x] = 1; } last = 1e9; for (let y = H - 1; y >= 0; y--) { if (a[y * W + x]) last = y; if (last - y <= r) b[y * W + x] = 1; } }
  return b;
}
// tap: the whole shape under the finger
function trPickTap(p) {
  const W = DW.w, H = DW.h, X = Math.floor(p.x), Y = Math.floor(p.y); if (X < 0 || Y < 0 || X >= W || Y >= H) return;
  const I = trInfo(), i0 = Y * W + X; if (I.src[i0 * 4 + 3] < 128) { toast('Nothing there on "' + trSrc().name + '"'); return; }
  if (!I.fg[i0]) { toast('That looks like background. Tap the shape itself, or use Draw around it.'); return; }
  // parts a few pixels apart (a piece's head and body) count as one shape: grow the shapes a little to join them, then keep only the real pixels
  const g = trGrow(I.fg, W, H, 3), m = new Uint8Array(W * H), st = [i0]; m[i0] = 1;
  while (st.length) { const i = st.pop(), x = i % W; for (const k of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (k >= 0 && k < W * H && !m[k] && g[k]) { m[k] = 1; st.push(k); } }
  for (let i = 0; i < W * H; i++) if (!I.fg[i]) m[i] = 0;
  trPickAdd(m); dwRender(); toast('Picked. Tap more shapes to add them, or trace it.');
}
// draw around it: the background is whatever colors the loop runs over, the shape is what stands out inside it
function trPickLasso(l) {
  const W = DW.w, H = DW.h, c = newLayerCanvas(W, H), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.beginPath(); l.forEach((q, i) => i ? x.lineTo(q.x, q.y) : x.moveTo(q.x, q.y)); x.closePath(); x.fill();
  const a = x.getImageData(0, 0, W, H).data, inside = new Uint8Array(W * H), outside = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) { if (a[i * 4 + 3] > 127) inside[i] = 1; else outside[i] = 1; }
  const L = trSrc(), src = L.cv.getContext('2d').getImageData(0, 0, W, H).data, idx = [];
  for (let k = 0; k < l.length; k++) { const p0 = l[k], p1 = l[(k + 1) % l.length], n = Math.max(1, Math.ceil(Math.hypot(p1.x - p0.x, p1.y - p0.y))); for (let t = 0; t < n; t++) { const X = Math.round(p0.x + (p1.x - p0.x) * t / n), Y = Math.round(p0.y + (p1.y - p0.y) * t / n); if (X >= 0 && Y >= 0 && X < W && Y < H) idx.push(Y * W + X); } }
  if (!idx.length) return;
  const m = trFillHoles(trFg(src, W, H, trBgColors(src, idx), inside), W, H, outside);
  if (!trPickAdd(m)) toast('No shapes inside that loop. Try another Tolerance.'); else toast('Picked. Draw more loops to add more, or trace it.');
}
function trPickCanvas() {
  const W = DW.w, H = DW.h, c = newLayerCanvas(W, H), x = c.getContext('2d'), im = x.createImageData(W, H), d = im.data, m = DW.trPick.m;
  for (let i = 0; i < W * H; i++) if (m[i]) { const j = i * 4; d[j] = 63; d[j + 1] = 214; d[j + 2] = 192; d[j + 3] = 110; }
  x.putImageData(im, 0, 0); return c;
}

/* ---------- trace ---------- */
async function trAuto() {
  if (!trSrc()) return;
  if (!DW.trPick) { toast('First tap or draw around what you want to trace'); return; }
  toast('Tracing…', 8000); await new Promise(r => setTimeout(r, 30));
  const W = DW.w, H = DW.h, src = trInfo().src, pick = DW.trPick.m;
  const L = dwLayer(DW_PREF.trMode === 'outline' ? 'Traced outline' : 'Traced lines'), x = L.cv.getContext('2d');
  const [cr, cg, cb, ca] = hexToRgba(DW_PREF.color);
  if (DW_PREF.trMode === 'lines') {
    const out = x.createImageData(W, H), o = out.data, lim = DW_PREF.trDark || 110;
    for (let i = 0; i < W * H; i++) {
      const j = i * 4; if (!pick[i] || src[j + 3] < 40) continue;
      const lum = src[j] * .3 + src[j + 1] * .59 + src[j + 2] * .11;
      const a = clamp((lim - lum) / 24 + .5, 0, 1) * src[j + 3] / 255; if (a <= 0) continue;
      o[j] = cr; o[j + 1] = cg; o[j + 2] = cb; o[j + 3] = a * ca * 255;
    }
    x.putImageData(out, 0, 0);
  } else {
    const loops = trContours(pick, W, H, DW_PREF.trSpeck);
    if (!loops.length) { toast('What you picked is too small. Lower Skip specks.'); return; }
    x.strokeStyle = css(DW_PREF.color); x.lineWidth = DW_PREF.trLw; x.lineJoin = 'round'; x.lineCap = 'round';
    x.beginPath();
    for (const pts of loops) { for (let k = 0; k < pts.length; k += 2) k ? x.lineTo(pts[k], pts[k + 1]) : x.moveTo(pts[k], pts[k + 1]); x.closePath(); }
    x.stroke();
  }
  DW.undo.push({ doc: phDocState(), trp: trPickCopy() }); DW.redo = []; phUndoTrim();
  DW.layers.splice(DW.layers.length, 0, L); DW.cur = DW.layers.length - 1; DW.trPick = null;
  dwUndoUI(); dwRender(); toast('Traced onto "' + L.name + '". New drawing now goes on that layer: pick the picture in Layers to change the picture.');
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
openDraw = (orig => function () { DW.trPick = null; DW.trSrc = null; DW.trLasso = null; return orig.apply(this, arguments); })(openDraw);
