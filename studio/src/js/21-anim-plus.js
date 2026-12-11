/* ================= Nautic Studio: Animate extras ================= */
/* shape layers, camera layer, follow (parenting), motion blur, mask-the-layer-below, voice effects, markers, beats, guides */

/* ---------- shape layers ---------- */
const SHAPE_KINDS = { rect: 'Rectangle', ellipse: 'Ellipse', tri: 'Triangle', poly: 'Polygon', star: 'Star', diamond: 'Diamond', heart: 'Heart', arrow: 'Arrow', cross: 'Plus', ring: 'Ring', moon: 'Moon', bubble: 'Speech bubble', burst: 'Burst', line: 'Line', wave: 'Wave', spiral: 'Spiral', squircle: 'Soft square', blob: 'Blob', drop: 'Drop', bolt: 'Lightning' };
function defShape(kind) {
  return { kind, w: 420, h: kind === 'line' || kind === 'wave' ? 60 : 420, round: 0, sides: 6, inner: 45, turns: 4, fillOn: !['line', 'wave', 'spiral'].includes(kind), fill: '#4c9dffff', grad: 'none', fill2: '#ffffffff', gang: 90, strokeOn: ['line', 'wave', 'spiral'].includes(kind), stroke: '#ffffffff', sw: 10, dash: 0, gap: 0, trimS: 0, trimE: 100, trimO: 0, cap: 'round', seed: 1 };
}
// every shape is a list of points, so the outline can be trimmed (drawn on) and dashed the same way
function shapePts(s) {
  const W = Math.max(1, s.w), H = Math.max(1, s.h), hw = W / 2, hh = H / 2, P_ = [], add = (x, y) => P_.push([x, y]);
  const circ = (n, rf) => { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i / n * Math.PI * 2, r = rf ? rf(i, a) : 1; add(Math.cos(a) * hw * r, Math.sin(a) * hh * r); } };
  let closed = true;
  switch (s.kind) {
    case 'rect': case 'squircle': {
      const r = Math.min(hw, hh) * (s.kind === 'squircle' ? Math.max(.35, s.round / 100) : s.round / 100), seg = r > 0 ? 10 : 1;
      const corner = (cx, cy, a0) => { for (let i = 0; i <= seg; i++) { const a = a0 + i / seg * Math.PI / 2; add(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } };
      corner(hw - r, -hh + r, -Math.PI / 2); corner(hw - r, hh - r, 0); corner(-hw + r, hh - r, Math.PI / 2); corner(-hw + r, -hh + r, Math.PI); break;
    }
    case 'ellipse': circ(96); break;
    case 'tri': add(0, -hh); add(hw, hh); add(-hw, hh); break;
    case 'poly': circ(Math.max(3, Math.round(s.sides))); break;
    case 'star': { const n = Math.max(3, Math.round(s.sides)); circ(n * 2, i => i % 2 ? s.inner / 100 : 1); break; }
    case 'burst': { const n = Math.max(6, Math.round(s.sides) * 3); circ(n * 2, i => i % 2 ? .72 : 1); break; }
    case 'diamond': add(0, -hh); add(hw, 0); add(0, hh); add(-hw, 0); break;
    case 'heart': for (let i = 0; i < 96; i++) { const t = i / 96 * Math.PI * 2; add(16 * Math.pow(Math.sin(t), 3) / 17 * hw, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17 * hh - hh * .08); } break;
    case 'arrow': [[-1, -.3], [.3, -.3], [.3, -.8], [1, 0], [.3, .8], [.3, .3], [-1, .3]].forEach(([x, y]) => add(x * hw, y * hh)); break;
    case 'cross': { const k = .32; [[-k, -1], [k, -1], [k, -k], [1, -k], [1, k], [k, k], [k, 1], [-k, 1], [-k, k], [-1, k], [-1, -k], [-k, -k]].forEach(([x, y]) => add(x * hw, y * hh)); break; }
    case 'ring': { for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2; add(Math.cos(a) * hw, Math.sin(a) * hh); } const k = s.inner / 100; for (let i = 96; i >= 0; i--) { const a = i / 96 * Math.PI * 2; add(Math.cos(a) * hw * k, Math.sin(a) * hh * k); } break; }
    case 'moon': { for (let i = 0; i <= 64; i++) { const a = Math.PI * .3 + i / 64 * Math.PI * 1.4; add(Math.cos(a) * hw, Math.sin(a) * hh); } for (let i = 64; i >= 0; i--) { const a = Math.PI * .42 + i / 64 * Math.PI * 1.16; add(Math.cos(a) * hw * .78 + hw * .32, Math.sin(a) * hh * .82); } break; }
    case 'bubble': { const r = Math.min(hw, hh) * .25, bh = hh * .6; const corner = (cx, cy, a0) => { for (let i = 0; i <= 8; i++) { const a = a0 + i / 8 * Math.PI / 2; add(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } }; corner(hw - r, -hh + r, -Math.PI / 2); corner(hw - r, bh - r, 0); add(-hw * .2, bh); add(-hw * .55, hh); add(-hw * .45, bh); corner(-hw + r, bh - r, Math.PI / 2); corner(-hw + r, -hh + r, Math.PI); break; }
    case 'drop': for (let i = 0; i < 80; i++) { const t = i / 80 * Math.PI * 2; add(Math.sin(t) * Math.sin(t / 2) * hw, (-Math.cos(t / 2) * .9 + .1) * hh * -1); } break;
    case 'bolt': [[.1, -1], [-.55, .1], [-.05, .1], [-.2, 1], [.6, -.2], [.08, -.2], [.35, -1]].forEach(([x, y]) => add(x * hw, y * hh)); break;
    case 'blob': { const r = rng((s.seed || 1) * 977); const k = Array.from({ length: 7 }, () => .75 + r() * .35); circ(96, (i, a) => { const t = i / 96 * 7; const i0 = Math.floor(t) % 7, i1 = (i0 + 1) % 7, f = t - Math.floor(t), e = f * f * (3 - 2 * f); return k[i0] + (k[i1] - k[i0]) * e; }); break; }
    case 'line': closed = false; add(-hw, 0); add(hw, 0); break;
    case 'wave': closed = false; for (let i = 0; i <= 120; i++) { const t = i / 120; add(-hw + t * W, Math.sin(t * Math.PI * 2 * Math.max(.5, s.turns / 2)) * hh); } break;
    case 'spiral': closed = false; for (let i = 0; i <= 300; i++) { const t = i / 300, a = t * Math.PI * 2 * Math.max(1, s.turns); add(Math.cos(a) * hw * t, Math.sin(a) * hh * t); } break;
  }
  return { pts: P_, closed };
}
function trimmedPts(pts, closed, s0, s1) {
  const L = [0]; const seq = closed ? pts.concat([pts[0]]) : pts;
  for (let i = 1; i < seq.length; i++) L.push(L[i - 1] + Math.hypot(seq[i][0] - seq[i - 1][0], seq[i][1] - seq[i - 1][1]));
  const tot = L[L.length - 1] || 1, at = d => { d = clamp(d, 0, tot); let i = 1; while (i < L.length - 1 && L[i] < d) i++; const f = (d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); return [lerp(seq[i - 1][0], seq[i][0], f), lerp(seq[i - 1][1], seq[i][1], f)]; };
  const run = (a, b) => { const out = [at(a)]; for (let i = 0; i < L.length; i++) if (L[i] > a && L[i] < b) out.push(seq[i]); out.push(at(b)); return out; };
  let a = s0 * tot, b = s1 * tot; if (b <= a) return [];
  if (b > tot && closed) return [run(a, tot), run(0, b - tot)];
  return [run(a, Math.min(b, tot))];
}
function drawShape(x, s0, lt) {
  const s = s0; const { pts, closed } = shapePts(s); if (!pts.length) return;
  const path = new Path2D(); pts.forEach(([px, py], i) => i ? path.lineTo(px, py) : path.moveTo(px, py)); if (closed) path.closePath();
  if (s.fillOn && closed) {
    let fs = css(s.fill);
    if (s.grad === 'linear') { const a = (s.gang || 0) * Math.PI / 180, dx = Math.cos(a) * s.w / 2, dy = Math.sin(a) * s.h / 2, g = x.createLinearGradient(-dx, -dy, dx, dy); g.addColorStop(0, css(s.fill)); g.addColorStop(1, css(s.fill2)); fs = g; }
    else if (s.grad === 'radial') { const g = x.createRadialGradient(0, 0, 0, 0, 0, Math.max(s.w, s.h) / 2); g.addColorStop(0, css(s.fill)); g.addColorStop(1, css(s.fill2)); fs = g; }
    x.fillStyle = fs; x.fill(path, 'evenodd');
  }
  if (s.strokeOn && s.sw > 0) {
    x.strokeStyle = css(s.stroke); x.lineWidth = s.sw; x.lineCap = s.cap || 'round'; x.lineJoin = 'round';
    if (s.dash > 0) x.setLineDash([s.dash, Math.max(1, s.gap || s.dash)]); else x.setLineDash([]);
    const s1 = clamp(s.trimS, 0, 100) / 100, e1 = clamp(s.trimE, 0, 100) / 100, o = ((s.trimO || 0) / 360) % 1;
    if (s1 <= 0 && e1 >= 1) x.stroke(path);
    else for (const run of trimmedPts(pts, closed, s1 + (o < 0 ? o + 1 : o), e1 + (o < 0 ? o + 1 : o))) { x.beginPath(); run.forEach(([px, py], i) => i ? x.lineTo(px, py) : x.moveTo(px, py)); x.stroke(); }
    x.setLineDash([]);
  }
}
function shapeThumb(kind) { const c = newLayerCanvas(120, 90), x = c.getContext('2d'); x.translate(60, 45); const s = defShape(kind); s.w = 70; s.h = kind === 'line' || kind === 'wave' ? 24 : 70; s.sw = 4; s.fill = '#9aa7b8ff'; s.stroke = '#e4e5e8ff'; drawShape(x, s, 0); return c; }
function addShapeClip(kind) {
  const c = baseClip('shape', { start: T, dur: 5, shape: defShape(kind) });
  placeOverlay(c); finishAdd(c); showRight('shape');
}
function panelShapes(b) {
  b.append(h('div', { class: 'sect' }, 'Shape layers'));
  const g = h('div', { class: 'grid' });
  for (const k in SHAPE_KINDS) { const t = h('div', { class: 'tile wide', onclick: () => addShapeClip(k) }, shapeThumb(k), h('div', { class: 'nm' }, SHAPE_KINDS[k])); g.append(t); }
  b.append(g, h('div', { class: 'note', style: { marginTop: '10px' } }, 'Shapes stay sharp at any size. Fill, gradient, outline, dashes and Trim path (draw the outline on) can all be keyframed.'));
}
LTABS.splice(5, 0, { id: 'shapes', n: 'Shapes', i: 'shape' });
renderLeft = (orig => function () { if (LTAB === 'shapes') { const b = $('#lbody'); b.innerHTML = ''; panelShapes(b); return; } return orig.apply(this, arguments); })(renderLeft);
function insShape(b, c) {
  const s = c.shape, re = () => { chg(true); renderInspector(); };
  b.append(grp('Shape', [
    srow('Kind', Object.keys(SHAPE_KINDS).map(k => ({ v: k, l: SHAPE_KINDS[k] })), s.kind, v => { s.kind = v; re(); }),
    krow(c, 'Width', s, 'w', { min: 1, max: 6000, suf: 'px' }), krow(c, 'Height', s, 'h', { min: 1, max: 6000, suf: 'px' }),
    ['rect'].includes(s.kind) ? krow(c, 'Round corners', s, 'round', { min: 0, max: 100, suf: '%' }) : null,
    ['poly', 'star', 'burst'].includes(s.kind) ? krow(c, s.kind === 'poly' ? 'Sides' : 'Points', s, 'sides', { min: 3, max: 40 }) : null,
    ['star', 'ring'].includes(s.kind) ? krow(c, 'Inner size', s, 'inner', { min: 2, max: 98, suf: '%' }) : null,
    ['wave', 'spiral'].includes(s.kind) ? krow(c, 'Turns', s, 'turns', { min: 1, max: 30, step: .1, dec: 1 }) : null,
    s.kind === 'blob' ? h('button', { class: 'btn sm', onclick: () => { s.seed = (s.seed || 1) + 1; re(); } }, 'New blob shape') : null]));
  b.append(grp('Fill', s.fillOn ? [crow('Color', s, 'fill'), srow('Gradient', [{ v: 'none', l: 'None' }, { v: 'linear', l: 'Straight' }, { v: 'radial', l: 'Round' }], s.grad, v => { s.grad = v; re(); }),
    s.grad !== 'none' ? crow('Second color', s, 'fill2') : null, s.grad === 'linear' ? krow(c, 'Angle', s, 'gang', { min: -180, max: 180, center: 0, suf: '°' }) : null] : [], { toggle: { get: () => s.fillOn, set: v => s.fillOn = v } }));
  b.append(grp('Outline', s.strokeOn ? [crow('Color', s, 'stroke'), krow(c, 'Width', s, 'sw', { min: 0, max: 400, suf: 'px' }), krow(c, 'Dash', s, 'dash', { min: 0, max: 400, suf: 'px' }), krow(c, 'Gap', s, 'gap', { min: 0, max: 400, suf: 'px' }),
    srow('Ends', [{ v: 'round', l: 'Round' }, { v: 'butt', l: 'Flat' }, { v: 'square', l: 'Square' }], s.cap, v => { s.cap = v; chg(true); })] : [], { toggle: { get: () => s.strokeOn, set: v => s.strokeOn = v } }));
  b.append(grp('Trim path', [h('div', { class: 'hint' }, 'Draws the outline on or off. Keyframe End from 0 to 100 to draw the shape.'), krow(c, 'Start', s, 'trimS', { min: 0, max: 100, suf: '%' }), krow(c, 'End', s, 'trimE', { min: 0, max: 100, suf: '%' }), krow(c, 'Offset', s, 'trimO', { min: -720, max: 720, center: 0, suf: '°' })]));
}

/* ---------- camera layer: moves, zooms and turns everything under it ---------- */
function addCameraClip() {
  const main = P.tracks.find(t => t.main); const d = Math.max(3, projDur() - T || 5);
  const c = baseClip('camera', { start: T, dur: d });
  placeOverlay(c); finishAdd(c); showRight('camera'); toast('Camera added: it moves everything under it');
}
function insCamera(b, c) {
  b.append(h('div', { class: 'hint', style: { marginBottom: '8px' } }, 'The camera films everything on the tracks under it. Move, zoom and turn it, and keyframe it like any layer.'));
  const ks = h('div', { id: 'keysec', class: 'grp' }, h('h4', null, 'Keyframes')); insKeys(ks, c); b.append(ks);
  b.append(grp('Camera', [propRow(c, 'x'), propRow(c, 'y'), propRow(c, 'scale'), ...rotationRows(c)]));
  c.cam = c.cam || { shake: 0, focus: 0 };
  b.append(grp('Feel', [krow(c, 'Hand shake', c.cam, 'shake', { min: 0, max: 100 }), krow(c, 'Out of focus', c.cam, 'focus', { min: 0, max: 100 })]));
  b.append(row('', h('button', { class: 'btn sm', onclick: () => { setProp(c, 'x', P.w / 2); setProp(c, 'y', P.h / 2); setProp(c, 'scale', 1); setProp(c, 'rot', 0); chg(true); renderInspector(); } }, 'Reset camera')));
}
function applyCamera(x, c, lt, W, H, k) {
  c = resolveAt(c, lt); const p = propsAt(c, lt), cam = c.cam || {};
  let dx = 0, dy = 0, rr = 0; if (cam.shake > 0) { const t = T * 1.7, a = cam.shake / 100; dx = (Math.sin(t * 3.1) + Math.sin(t * 7.3) * .5) * 18 * a; dy = (Math.cos(t * 2.7) + Math.sin(t * 5.9) * .5) * 14 * a; rr = Math.sin(t * 2.3) * .8 * a; }
  const S = scratch('camc', W, H), s = S.getContext('2d'); s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'copy'; s.globalAlpha = 1; s.filter = 'none'; s.drawImage(x.canvas, 0, 0);
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  if (cam.focus > 0) x.filter = `blur(${cam.focus / 100 * 24 * k}px)`;
  const sc = Math.max(0.01, p.scale);
  x.translate(W / 2, H / 2); x.rotate(-(p.rot + rr) * Math.PI / 180); x.scale(sc, sc); x.translate(-(p.x + dx) * k, -(p.y + dy) * k);
  x.drawImage(S, 0, 0); x.restore();
}

/* ---------- follow another layer (parenting) ---------- */
function parentMatrixAt(c, t, depth = 0) {
  const pid = c.parent; if (!pid || depth > 8) return null; const pc = findClip(pid); if (!pc || pc === c) return null;
  const lt = clamp(t - pc.start, 0, pc.dur), p = propsAt(pc, lt), b = pc.parentBase || { x: P.w / 2, y: P.h / 2, rot: 0, scale: 1 };
  const m = new DOMMatrix(); const up = parentMatrixAt(pc, t, depth + 1); if (up) m.multiplySelf(up);
  const pr = resolveAt(pc, lt);
  m.translateSelf(p.x, p.y); m.rotateSelf(p.rot); m.scaleSelf(p.scale / (b.scale || 1)); m.rotateSelf(-b.rot); m.translateSelf(-b.x, -b.y);
  return m;
}
function setParent(c, pid) {
  if (!pid) { delete c.parent; delete c.parentBase; return; }
  let q = findClip(pid), n = 0; while (q && n++ < 10) { if (q.id === c.id) { toast('That would make a loop'); return; } q = q.parent ? findClip(q.parent) : null; }
  const pc = findClip(pid), p = propsAt(pc, clamp(T - pc.start, 0, pc.dur));
  c.parent = pid; c.parentBase = { x: p.x, y: p.y, rot: p.rot, scale: p.scale };
}

/* ---------- motion tab: follow, motion blur, mask the layer below ---------- */
function insMotion(b, c) {
  const others = allClips().filter(o => o !== c && ['video', 'image', 'text', 'sticker', 'shape'].includes(o.type));
  b.append(grp('Follow another layer', [h('div', { class: 'hint' }, 'This layer moves, turns and grows with the one you pick, like being stuck to it. Its own keyframes still work on top.'),
    srow('Follow', [{ v: '', l: 'Nothing' }].concat(others.map(o => ({ v: o.id, l: clipLabel(o) + ' (' + fmtTime(o.start, P.fps) + ')' }))), c.parent || '', v => { setParent(c, v); chg(true); renderInspector(); })]));
  c.mb = c.mb || { on: false, amt: 50, n: 8 };
  b.append(grp('Motion blur', c.mb.on ? [krow(c, 'Shutter', c.mb, 'amt', { min: 0, max: 400, suf: '%' }), rrow('Smoothness', c.mb, 'n', { min: 2, max: 32 }), h('div', { class: 'hint' }, 'Fast moves, turns and zooms smear like a real camera. More smoothness looks better but plays slower.')] : [h('div', { class: 'hint' }, 'Smears fast moving layers like a real camera.')], { toggle: { get: () => c.mb.on, set: v => c.mb.on = v } }));
  b.append(grp('Mask the layer below', [h('div', { class: 'hint' }, 'This layer stops showing itself and instead cuts out the clip on the track right under it.'),
    srow('Use', [{ v: '', l: 'Off' }, { v: 'alpha', l: 'Its shape' }, { v: 'alphaInv', l: 'Its shape, flipped' }, { v: 'luma', l: 'Its brightness' }, { v: 'lumaInv', l: 'Its brightness, flipped' }], c.matte || '', v => { if (v) c.matte = v; else delete c.matte; chg(true); })]));
}
function motionBlurDraw(x, c, lt, k, W, H) {
  const n = clamp(Math.round(c.mb.n || 8), 2, 32), sh = (c.mb.amt == null ? 50 : c.mb.amt) / 100 / P.fps;
  const L = layerCanvas('mbL', W, H); L.setTransform(k, 0, 0, k, 0, 0);
  for (let i = 0; i < n; i++) { const t = lt - sh * (i / (n - 1) - .5); L.globalAlpha = 1; const A = layerCanvas('mbA', W, H); A.setTransform(k, 0, 0, k, 0, 0); drawClipP(A, c, clamp(t, 0, c.dur), k); L.save(); L.setTransform(1, 0, 0, 1, 0, 0); L.globalAlpha = 1 / (i + 1); L.globalCompositeOperation = 'source-over'; if (i) { L.globalAlpha = 1 / (i + 1); } L.drawImage(A.canvas, 0, 0); L.restore(); }
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(L.canvas, 0, 0); x.restore();
}
// draw a clip with its parent's movement
function drawClipP(x, c, lt, k) {
  if (c.parent) { const m = parentMatrixAt(c, c.start + lt); if (m) { x.save(); x.transform(m.a, m.b, m.c, m.d, m.e, m.f); drawClip(x, c, lt, k); x.restore(); return; } }
  drawClip(x, c, lt, k);
}
function drawClipFull(x, c, lt, k, W, H) {
  if (c.mb && c.mb.on && c.mb.amt > 0) { motionBlurDraw(x, c, lt, k, W, H); return; }
  x.save(); x.setTransform(k, 0, 0, k, 0, 0); drawClipP(x, c, lt, k); x.restore();
}
function matteCombine(x, c, lt, mc, mlt, k, W, H) {
  const A = layerCanvas('mtA', W, H); drawClipFull(A, c, lt, k, W, H);
  const M = layerCanvas('mtM', W, H); const was = mc.matte; drawClipFull(M, Object.assign({}, mc, { matte: null }), mlt, k, W, H);
  if (was === 'luma' || was === 'lumaInv') { const d = M.getImageData(0, 0, W, H), p = d.data; for (let i = 0; i < p.length; i += 4) { let l = (p[i] * .299 + p[i + 1] * .587 + p[i + 2] * .114) * p[i + 3] / 255; if (was === 'lumaInv') l = 255 - l; p[i + 3] = l; } M.putImageData(d, 0, 0); }
  A.globalCompositeOperation = was === 'alphaInv' ? 'destination-out' : 'destination-in'; A.setTransform(1, 0, 0, 1, 0, 0); A.drawImage(M.canvas, 0, 0); A.globalCompositeOperation = 'source-over';
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(A.canvas, 0, 0); x.restore();
}

/* ---------- voice effects (preview and export use the same chain) ---------- */
const VFX = { none: 'None', robot: 'Robot', telephone: 'Telephone', radio: 'Old radio', megaphone: 'Megaphone', underwater: 'Underwater', echo: 'Echo', hall: 'Big hall', room: 'Small room', cave: 'Cave', walkie: 'Walkie-talkie', muffled: 'Behind a wall', stadium: 'Stadium', alien: 'Alien wobble', vinyl: 'Old record' };
function defVfx() { return { id: 'none', mix: 100, bass: 0, mid: 0, treble: 0, clean: false }; }
const IR_CACHE = new Map();
function impulse(ctx, sec, decay) { const key = ctx.sampleRate + ':' + sec + ':' + decay; if (IR_CACHE.has(key) && IR_CACHE.get(key).ctx === ctx) return IR_CACHE.get(key).b; const n = Math.round(ctx.sampleRate * sec), b = ctx.createBuffer(2, n, ctx.sampleRate), r = rng(91); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (r() * 2 - 1) * Math.pow(1 - i / n, decay); } IR_CACHE.set(key, { ctx, b }); return b; }
function curveDist(k) { const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = (1 + k) * x / (1 + k * Math.abs(x)); } return c; }
// builds the chain after `input`; returns the node to connect onward
function voiceChain(ctx, v, input) {
  if (!v) return input;
  let n = input; const link = node => { n.connect(node); n = node; return node; };
  if (v.clean) { const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 90; link(hp); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 9000; link(lp); const gate = ctx.createDynamicsCompressor(); gate.threshold.value = -32; gate.ratio.value = 4; gate.knee.value = 12; link(gate); }
  if (v.bass) { const f = ctx.createBiquadFilter(); f.type = 'lowshelf'; f.frequency.value = 180; f.gain.value = v.bass; link(f); }
  if (v.mid) { const f = ctx.createBiquadFilter(); f.type = 'peaking'; f.frequency.value = 1200; f.Q.value = .8; f.gain.value = v.mid; link(f); }
  if (v.treble) { const f = ctx.createBiquadFilter(); f.type = 'highshelf'; f.frequency.value = 4500; f.gain.value = v.treble; link(f); }
  if (!v.id || v.id === 'none') return n;
  const dry = n, out = ctx.createGain(), wet = ctx.createGain(), dg = ctx.createGain(); const mix = clamp((v.mix == null ? 100 : v.mix) / 100, 0, 1);
  wet.gain.value = mix; dg.gain.value = 1 - mix; dry.connect(dg).connect(out);
  let w = dry; const wl = node => { w.connect(node); w = node; return node; };
  const bp = (f, q) => { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; return b; };
  const lp = f => { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; return b; };
  const hp = f => { const b = ctx.createBiquadFilter(); b.type = 'highpass'; b.frequency.value = f; return b; };
  const shaper = k => { const s = ctx.createWaveShaper(); s.curve = curveDist(k); return s; };
  const verb = (sec, dec, wetv) => { const cv = ctx.createConvolver(); cv.buffer = impulse(ctx, sec, dec); const g = ctx.createGain(); g.gain.value = wetv; const sum = ctx.createGain(); w.connect(sum); w.connect(cv).connect(g).connect(sum); w = sum; };
  switch (v.id) {
    case 'robot': { const ring = ctx.createGain(); ring.gain.value = 0; const o = ctx.createOscillator(); o.frequency.value = 55; o.connect(ring.gain); o.start(); wl(ring); const d = ctx.createDelay(); d.delayTime.value = .012; const fb = ctx.createGain(); fb.gain.value = .55; w.connect(d); d.connect(fb).connect(d); const s = ctx.createGain(); w.connect(s); d.connect(s); w = s; break; }
    case 'telephone': wl(hp(400)); wl(lp(3200)); wl(shaper(3)); break;
    case 'radio': wl(bp(1500, .9)); wl(shaper(6)); wl(lp(4000)); break;
    case 'megaphone': wl(bp(1800, 1.4)); wl(shaper(14)); break;
    case 'walkie': wl(hp(600)); wl(lp(2600)); wl(shaper(20)); break;
    case 'underwater': wl(lp(500)); { const ch = ctx.createDelay(); ch.delayTime.value = .02; const o = ctx.createOscillator(); o.frequency.value = 1.3; const og = ctx.createGain(); og.gain.value = .006; o.connect(og).connect(ch.delayTime); o.start(); wl(ch); } break;
    case 'muffled': wl(lp(380)); verb(.6, 3, .25); break;
    case 'echo': { const d = ctx.createDelay(2); d.delayTime.value = .32; const fb = ctx.createGain(); fb.gain.value = .45; const s = ctx.createGain(); w.connect(s); w.connect(d); d.connect(fb).connect(d); d.connect(s); w = s; break; }
    case 'hall': verb(3.2, 2.2, .7); break;
    case 'room': verb(.7, 3, .35); break;
    case 'cave': { verb(4.5, 1.6, .9); const d = ctx.createDelay(2); d.delayTime.value = .5; const fb = ctx.createGain(); fb.gain.value = .3; const s = ctx.createGain(); w.connect(s); w.connect(d); d.connect(fb).connect(d); d.connect(s); w = s; break; }
    case 'stadium': verb(2.4, 1.8, .6); { const d = ctx.createDelay(2); d.delayTime.value = .21; const g = ctx.createGain(); g.gain.value = .35; const s = ctx.createGain(); w.connect(s); w.connect(d).connect(g).connect(s); w = s; } break;
    case 'alien': { const ch = ctx.createDelay(); ch.delayTime.value = .008; const o = ctx.createOscillator(); o.frequency.value = 6; const og = ctx.createGain(); og.gain.value = .004; o.connect(og).connect(ch.delayTime); o.start(); wl(ch); break; }
    case 'vinyl': wl(hp(150)); wl(lp(6000)); wl(shaper(2)); break;
  }
  w.connect(wet).connect(out);
  return out;
}
// preview: rebuild the chain on a clip's media element when its settings change
function vfxKey(c) { return JSON.stringify(c.vfx || null); }
function vfxWire(e, c) {
  if (!e || !e.gain || !AC) return;
  const k = vfxKey(c); if (e.vfxKey === k) return; e.vfxKey = k;
  try { e.gain.disconnect(); if (e.vfxOut) { try { e.vfxOut.disconnect(); } catch (x) { } } const o = voiceChain(AC, c.vfx, e.gain); e.vfxOut = o; o.connect(AC.destination); } catch (x) { console.warn(x); try { e.gain.connect(AC.destination); } catch (y) { } }
}
insAudio = (orig => function (b, c) {
  orig(b, c);
  c.vfx = c.vfx || defVfx(); const v = c.vfx, re = () => { chg(true); renderInspector(); };
  b.append(grp('Voice effects', [srow('Effect', Object.keys(VFX).map(k => ({ v: k, l: VFX[k] })), v.id, x => { v.id = x; re(); }), v.id !== 'none' ? rrow('Mix', v, 'mix', { min: 0, max: 100, suf: '%' }) : null]));
  b.append(grp('Equalizer', [rrow('Bass', v, 'bass', { min: -24, max: 24, center: 0, suf: 'dB' }), rrow('Middle', v, 'mid', { min: -24, max: 24, center: 0, suf: 'dB' }), rrow('Treble', v, 'treble', { min: -24, max: 24, center: 0, suf: 'dB' }), row('Clean up', checkBox('Cut hum, hiss and low noise', v.clean, x => { v.clean = x; re(); }))]));
})(insAudio);

/* ---------- markers ---------- */
function toggleMarker(t) {
  P.markers = P.markers || []; const fr = 1 / P.fps, i = P.markers.findIndex(m => Math.abs(m - t) < fr * 1.5);
  if (i >= 0) { P.markers.splice(i, 1); toast('Marker removed'); } else { P.markers.push(round(t, 4)); P.markers.sort((a, b) => a - b); toast('Marker added at ' + fmtTime(t, P.fps)); }
  commit(); renderTimeline();
}
function drawMarkers() {
  const box = $('#tlin'); if (!box) return; $$('.mkr', box).forEach(e => e.remove());
  for (const m of P.markers || []) { const e = h('div', { class: 'mkr', title: 'Marker ' + fmtTime(m, P.fps) + ' (tap to jump)', style: { left: (TL.hw + m * TL.pps) + 'px' }, onclick: ev => { ev.stopPropagation(); seek(m); } }); box.append(e); }
}
renderTimeline = (orig => function () { orig.apply(this, arguments); try { drawMarkers(); } catch (e) { } })(renderTimeline);

/* ---------- beats: find the hits in a song and mark them ---------- */
function detectBeats(buf, sens) {
  const sr = buf.sampleRate, d0 = buf.getChannelData(0), d1 = buf.numberOfChannels > 1 ? buf.getChannelData(1) : d0;
  const hop = Math.round(sr / 100), n = Math.floor(d0.length / hop), e = new Float32Array(n);
  // low end energy (kick) per 10 ms, with a one pole low pass
  let lpv = 0; const a = Math.exp(-2 * Math.PI * 160 / sr);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = i * hop, J = j + hop; j < J; j++) { lpv = a * lpv + (1 - a) * (d0[j] + d1[j]) * .5; s += lpv * lpv; } e[i] = Math.sqrt(s / hop); }
  const flux = new Float32Array(n); for (let i = 1; i < n; i++) flux[i] = Math.max(0, e[i] - e[i - 1]);
  const out = [], win = 40, k = 1.2 + (100 - sens) / 100 * 2.2; let last = -1e9;
  for (let i = 1; i < n - 1; i++) { let m = 0, c2 = 0; for (let j = Math.max(0, i - win); j < Math.min(n, i + win); j++) { m += flux[j]; c2++; } m /= c2; if (flux[i] > m * k && flux[i] >= flux[i - 1] && flux[i] >= flux[i + 1] && i - last > 18) { out.push(i / 100); last = i; } }
  return out;
}
function beatsFor(c) {
  const m = MEDIA[c.media]; if (!m || !m.audio) { toast('This clip has no sound to listen to'); return; }
  let sens = 60;
  const go = () => {
    const bt = detectBeats(m.audio, sens), sp = c.speed || 1; P.markers = (P.markers || []).filter(t => t < c.start - 1e-6 || t > c.start + c.dur + 1e-6);
    for (const b of bt) { const t = c.start + (b - c.in) / sp; if (t >= c.start && t <= c.start + c.dur) P.markers.push(round(t, 4)); }
    P.markers.sort((a, b) => a - b); commit(); renderTimeline(); toast(P.markers.length + ' beat markers. Clips snap to them.');
  };
  modal('Mark the beats', h('div', null, h('div', { class: 'note', style: { marginBottom: '10px' } }, 'Listens to ' + clipLabel(c) + ' and puts a marker on every beat, so you can cut clips on the music.'), rangeRow('Sensitivity', { min: 0, max: 100, step: 1, value: sens, suf: '%', onInput: v => sens = v })), [{ l: 'Cancel' }, { l: 'Mark beats', pri: 1, onClick: go }], { width: 420 });
}
function beatsDialog() {
  const list = allClips().filter(c => (c.type === 'audio' || c.type === 'video') && MEDIA[c.media] && MEDIA[c.media].audio);
  if (!list.length) { toast('Add a song first (Audio)'); return; }
  if (list.length === 1) return beatsFor(list[0]);
  const body = h('div'); let m_;
  for (const c of list) body.append(h('div', { class: 'opt', onclick: () => { m_(); beatsFor(c); } }, clipLabel(c) + ' · ' + fmtTime(c.start, P.fps)));
  m_ = modal('Which sound?', body, [{ l: 'Cancel' }], { width: 420 });
  body.append(h('div', { class: 'note', style: { marginTop: '8px' } }, 'You can also clear all markers: '), h('button', { class: 'btn sm', onclick: () => { P.markers = []; commit(); renderTimeline(); m_(); } }, 'Clear markers'));
}

/* ---------- guides on the preview ---------- */
const GUIDES = (() => { try { return JSON.parse(localStorage.getItem('studio-guides') || '{}'); } catch (e) { return {}; } })();
function guidesMenu() {
  const body = h('div'), sv = () => { try { localStorage.setItem('studio-guides', JSON.stringify(GUIDES)); } catch (e) { } requestRender(); };
  body.append(row('', checkBox('Thirds grid', !!GUIDES.thirds, v => { GUIDES.thirds = v; sv(); })), row('', checkBox('Center lines', !!GUIDES.center, v => { GUIDES.center = v; sv(); })), row('', checkBox('Safe area (for phones and TV)', !!GUIDES.safe, v => { GUIDES.safe = v; sv(); })), row('', checkBox('Fine grid', !!GUIDES.grid, v => { GUIDES.grid = v; sv(); })));
  modal('Guides', body, [{ l: 'Close' }], { width: 380 });
}
function drawGuides(x, ox, oy, w, hh) {
  if (!GUIDES.thirds && !GUIDES.center && !GUIDES.safe && !GUIDES.grid) return;
  x.save(); x.lineWidth = 1; x.strokeStyle = 'rgba(255,255,255,.45)'; x.beginPath();
  const L = (a, b, c, d) => { x.moveTo(Math.round(a) + .5, Math.round(b) + .5); x.lineTo(Math.round(c) + .5, Math.round(d) + .5); };
  if (GUIDES.thirds) for (let i = 1; i < 3; i++) { L(ox + w * i / 3, oy, ox + w * i / 3, oy + hh); L(ox, oy + hh * i / 3, ox + w, oy + hh * i / 3); }
  if (GUIDES.center) { L(ox + w / 2, oy, ox + w / 2, oy + hh); L(ox, oy + hh / 2, ox + w, oy + hh / 2); }
  x.stroke();
  if (GUIDES.grid) { x.strokeStyle = 'rgba(255,255,255,.16)'; x.beginPath(); const st = Math.max(8, w / 16); for (let gx = ox + st; gx < ox + w; gx += st) L(gx, oy, gx, oy + hh); for (let gy = oy + st; gy < oy + hh; gy += st) L(ox, gy, ox + w, gy); x.stroke(); }
  if (GUIDES.safe) { x.strokeStyle = 'rgba(255,214,10,.6)'; x.setLineDash([5, 4]); x.strokeRect(ox + w * .05 + .5, oy + hh * .05 + .5, w * .9, hh * .9); x.strokeRect(ox + w * .1 + .5, oy + hh * .1 + .5, w * .8, hh * .8); }
  x.restore();
}
