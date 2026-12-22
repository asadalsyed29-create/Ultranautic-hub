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
      h('button', { class: 'btn sm', onclick: () => { DW.trPick = null; dwRender(); } }, 'Clear pick'),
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
      return { move(q) { const l = DW.trLasso, z = l[l.length - 1]; if (Math.hypot(q.x - z.x, q.y - z.y) * DW.view.z > 3) l.push(q); }, up() { const l = DW.trLasso; DW.trLasso = null; if (l && l.length > 2) trPickLasso(l); dwRender(); } };
    }
    trPickTap(p); return null;
  },
  overlay(x, d, v, S) {
    if (DW.trPick) { if (!DW.trPick.cv) DW.trPick.cv = trPickCanvas(); x.save(); x.setTransform(d * v.z, 0, 0, d * v.z, d * v.x, d * v.y); x.imageSmoothingEnabled = false; x.drawImage(DW.trPick.cv, 0, 0); x.restore(); }
    if (DW.trLasso) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.lineWidth = 2 * d; x.strokeStyle = 'rgba(63,214,192,.95)'; x.setLineDash([6 * d, 4 * d]); x.beginPath(); DW.trLasso.forEach((q, i) => { const [X, Y] = S(q.x, q.y); i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.stroke(); x.restore(); }
  }
};

/* ---------- picking ---------- */
// the most common color along the layer's edge = the picture's background (null when the background is see-through)
function trBackground(d, W, H) {
  const cnt = new Map(); let clear = 0, n = 0;
  const add = (X, Y) => { const i = (Y * W + X) * 4; n++; if (d[i + 3] < 128) { clear++; return; } const k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | (d[i + 2] >> 4); cnt.set(k, (cnt.get(k) || 0) + 1); };
  for (let X = 0; X < W; X += 2) { add(X, 0); add(X, H - 1); }
  for (let Y = 0; Y < H; Y += 2) { add(0, Y); add(W - 1, Y); }
  if (clear > n * .3) return null;
  let best = 0, bk = 0; for (const [k, v] of cnt) if (v > best) { best = v; bk = k; }
  return [((bk >> 8) & 15) * 16 + 8, ((bk >> 4) & 15) * 16 + 8, (bk & 15) * 16 + 8];
}
// the source layer's pixels, and which of them stand out from the background
function trInfo() {
  const L = trSrc(), W = DW.w, H = DW.h, src = L.cv.getContext('2d').getImageData(0, 0, W, H).data, bg = trBackground(src, W, H), tol = DW_PREF.trTol, fg = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const j = i * 4; if (src[j + 3] < 128) continue;
    fg[i] = bg ? (Math.max(Math.abs(src[j] - bg[0]), Math.abs(src[j + 1] - bg[1]), Math.abs(src[j + 2] - bg[2])) > tol ? 1 : 0) : 1;
  }
  return { src, fg };
}
function trPickAdd(m) {
  const n = DW.w * DW.h;
  if (!DW.trPick || DW.trPick.m.length !== n) DW.trPick = { m: new Uint8Array(n) };
  const P_ = DW.trPick.m; let any = 0; for (let i = 0; i < n; i++) if (m[i]) { P_[i] = 1; any = 1; }
  DW.trPick.cv = null; return any;
}
function trPickAll() { if (!trPickAdd(trInfo().fg)) toast('Nothing stands out from the background. Try another Tolerance.'); }
// tap: the whole shape under the finger (everything joined to it that stands out from the background);
// tapping the background picks that area of similar color instead
function trPickTap(p) {
  const W = DW.w, H = DW.h, X = Math.floor(p.x), Y = Math.floor(p.y); if (X < 0 || Y < 0 || X >= W || Y >= H) return;
  const I = trInfo(), i0 = Y * W + X; if (I.src[i0 * 4 + 3] < 128) { toast('Nothing there on "' + trSrc().name + '"'); return; }
  let same;
  if (I.fg[i0]) same = i => I.fg[i];
  else { const s = I.src, r0 = s[i0 * 4], g0 = s[i0 * 4 + 1], b0 = s[i0 * 4 + 2], tol = DW_PREF.trTol; same = i => s[i * 4 + 3] >= 128 && !I.fg[i] && Math.max(Math.abs(s[i * 4] - r0), Math.abs(s[i * 4 + 1] - g0), Math.abs(s[i * 4 + 2] - b0)) <= tol; }
  const m = new Uint8Array(W * H), st = [i0]; m[i0] = 1;
  while (st.length) { const i = st.pop(), x = i % W; for (const k of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (k >= 0 && k < W * H && !m[k] && same(k)) { m[k] = 1; st.push(k); } }
  trPickAdd(m); dwRender(); toast('Picked. Tap more shapes to add them, or trace it.');
}
// draw around it: the shapes inside the loop
function trPickLasso(l) {
  const W = DW.w, H = DW.h, c = newLayerCanvas(W, H), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.beginPath(); l.forEach((q, i) => i ? x.lineTo(q.x, q.y) : x.moveTo(q.x, q.y)); x.closePath(); x.fill();
  const a = x.getImageData(0, 0, W, H).data, I = trInfo(), m = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) if (a[i * 4 + 3] > 127 && I.fg[i]) m[i] = 1;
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
  phSnapDoc();
  DW.layers.splice(DW.layers.length, 0, L); DW.cur = DW.layers.length - 1; DW.trPick = null;
  dwUndoUI(); dwRender(); toast('Traced onto "' + L.name + '". Hide the picture layer in Layers to see it on its own.');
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
