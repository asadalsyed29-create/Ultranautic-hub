/* ================= Nautic Studio: speed curves (speed ramps) for video clips ================= */
/* c.ramp = { id, pts: [[x 0..1 along the clip, speed multiplier], ...] }; the clip keeps the same piece of the source,
   so the clip gets longer or shorter when the curve is slower or faster on average */

const RAMPS = {
  none: { n: 'None' },
  montage: { n: 'Montage', pts: [[0, 2.5], [.3, .6], [.55, .6], [.75, 2.5], [1, 2.5]] },
  hero: { n: 'Hero moment', pts: [[0, 2], [.2, 2], [.35, .25], [.65, .25], [.8, 2], [1, 2]] },
  bullet: { n: 'Bullet time', pts: [[0, 1.5], [.4, 1.5], [.5, .15], [.6, 1.5], [1, 1.5]] },
  jump: { n: 'Jump cut', pts: [[0, 1], [.32, 1], [.34, 4], [.66, 4], [.68, 1], [1, 1]] },
  flashin: { n: 'Rush in', pts: [[0, 4], [.4, 2.2], [.7, .8], [1, .5]] },
  flashout: { n: 'Rush out', pts: [[0, .5], [.3, .8], [.6, 2.2], [1, 4]] },
  rampup: { n: 'Speed up', pts: [[0, .4], [1, 3]] },
  rampdown: { n: 'Slow down', pts: [[0, 3], [1, .4]] },
  pulse: { n: 'Pulse', pts: [[0, 1.6], [.2, .4], [.4, 1.6], [.6, .4], [.8, 1.6], [1, .4]] },
  freezeend: { n: 'Slow to a stop', pts: [[0, 1], [.6, 1], [1, .08]] },
  custom: { n: 'Custom' }
};
// smooth line through the points (monotone so it never shoots past them)
function rampAt(pts, x) {
  if (x <= pts[0][0]) return pts[0][1]; const L = pts[pts.length - 1]; if (x >= L[0]) return L[1];
  let i = 0; while (pts[i + 1][0] < x) i++;
  const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], f = (x - x0) / Math.max(1e-6, x1 - x0), s = f * f * (3 - 2 * f);
  return y0 + (y1 - y0) * s;
}
const RAMP_CACHE = new Map();
function rampTable(r) {
  const key = JSON.stringify(r.pts); let T = RAMP_CACHE.get(key); if (T) return T;
  const N = 512, I = new Float64Array(N + 1); let acc = 0; I[0] = 0;
  for (let i = 1; i <= N; i++) { const a = rampAt(r.pts, (i - 1) / N), b = rampAt(r.pts, (i - .5) / N), c = rampAt(r.pts, i / N); acc += (a + 4 * b + c) / 6 / N; I[i] = acc; }
  T = { I, mean: acc }; if (RAMP_CACHE.size > 60) RAMP_CACHE.clear(); RAMP_CACHE.set(key, T); return T;
}
function hasRamp(c) { return !!(c && c.ramp && c.ramp.pts && c.ramp.pts.length > 1 && (c.type === 'video' || c.type === 'audio' || c.type === 'image')); }
// where in the source file the clip is at clip time lt
function clipSrc(c, lt) {
  const sp = c.speed || 1; if (!hasRamp(c)) return c.in + lt * sp;
  const T = rampTable(c.ramp), x = clamp(lt / Math.max(1e-6, c.dur), 0, 1) * 512, i = Math.floor(x), f = x - i;
  const v = i >= 512 ? T.I[512] : T.I[i] + (T.I[i + 1] - T.I[i]) * f;
  return c.in + sp * c.dur * v + (lt > c.dur ? (lt - c.dur) * sp * rampAt(c.ramp.pts, 1) : 0);
}
// how fast the source plays at clip time lt
function clipRate(c, lt) { const sp = c.speed || 1; return hasRamp(c) ? sp * rampAt(c.ramp.pts, clamp(lt / Math.max(1e-6, c.dur), 0, 1)) : sp; }
// the clip's own source length, whatever the curve
function clipSrcLen(c) { const sp = c.speed || 1; return hasRamp(c) ? sp * c.dur * rampTable(c.ramp).mean : c.dur * sp; }
function setRamp(c, pts, id) {
  const len = clipSrcLen(c), sp = c.speed || 1;
  if (!pts) delete c.ramp; else c.ramp = { id, pts: pts.map(p => p.slice()) };
  const mean = hasRamp(c) ? rampTable(c.ramp).mean : 1, nd = Math.max(1 / P.fps, len / (sp * mean)), r = nd / c.dur;
  for (const p of kfProps(c)) for (const k of c.kf[p]) k.t *= r;
  c.dur = nd; if (trackOf(c).main && TL.magnet) packMain();
}

/* ---------- the curve picker and editor ---------- */
function rampThumb(pts, w = 120, hh = 54, on) {
  const cv = newLayerCanvas(w * 2, hh * 2), x = cv.getContext('2d'); x.scale(2, 2); cv.style.width = w + 'px'; cv.style.height = hh + 'px';
  x.fillStyle = on ? '#1d2f4a' : '#1b1d22'; x.fillRect(0, 0, w, hh);
  const Y = v => hh - 6 - (Math.log(v) / Math.log(10) + 1) / 2 * (hh - 12);
  x.strokeStyle = 'rgba(255,255,255,.14)'; x.beginPath(); x.moveTo(0, Y(1)); x.lineTo(w, Y(1)); x.stroke();
  if (pts) { x.strokeStyle = '#4c9dff'; x.lineWidth = 2; x.beginPath(); for (let i = 0; i <= w; i++) { const v = rampAt(pts, i / w); i ? x.lineTo(i, Y(v)) : x.moveTo(i, Y(v)); } x.stroke(); }
  return cv;
}
function rampRow(c) {
  const cur = c.ramp && c.ramp.id || 'none';
  const btn = h('button', { class: 'btn sm', onclick: () => rampDialog(c) }, hasRamp(c) ? 'Curve: ' + (RAMPS[cur] ? RAMPS[cur].n : 'Custom') : 'Speed curve…');
  return row('Speed curve', btn);
}
function rampDialog(c) {
  const body = h('div'); let m_;
  const grid = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(120px,1fr))', gap: '8px' } });
  const cur = c.ramp && c.ramp.id || 'none';
  for (const id in RAMPS) {
    if (id === 'custom') continue;
    const R = RAMPS[id], t = h('div', { class: 'tile', style: { cursor: 'pointer', padding: '4px', border: '1px solid ' + (id === cur ? '#4c9dff' : 'var(--ln, #333)') }, onclick: () => { setRamp(c, R.pts || null, id); chg(true); refreshAll(); m_.close(); } }, rampThumb(R.pts, 120, 54, id === cur), h('div', { style: { fontSize: '12px', marginTop: '3px' } }, R.n));
    grid.append(t);
  }
  body.append(grid, h('div', { class: 'brow', style: { marginTop: '10px' } }, h('button', { class: 'btn', onclick: () => { m_.close(); rampEditor(c); } }, hasRamp(c) ? 'Edit this curve' : 'Draw my own curve')));
  body.append(h('div', { class: 'hint', style: { marginTop: '8px' } }, 'Above the middle line plays faster, below plays slower. The clip keeps the same part of the video, so it gets longer or shorter. The sound speeds up and slows down with it.'));
  m_ = modal('Speed curve', body, [], { width: 560 });
}
function rampEditor(c) {
  let pts = (hasRamp(c) ? c.ramp.pts : [[0, 1], [.25, 1], [.5, 1], [.75, 1], [1, 1]]).map(p => p.slice());
  const W = 500, H = 220, cv = newLayerCanvas(W * 2, H * 2); cv.style.width = '100%'; cv.style.maxWidth = W + 'px'; cv.style.touchAction = 'none'; cv.style.background = '#16181c';
  const x = cv.getContext('2d'), Y = v => H - 14 - (Math.log(v) / Math.log(10) + 1) / 2 * (H - 28), V = y => Math.pow(10, ((H - 14 - y) / (H - 28)) * 2 - 1);
  const info = h('div', { class: 'note' }), len = clipSrcLen(c), sp = c.speed || 1;
  const draw = () => {
    x.setTransform(2, 0, 0, 2, 0, 0); x.clearRect(0, 0, W, H); x.font = '11px system-ui'; x.fillStyle = 'rgba(255,255,255,.45)';
    for (const v of [.1, .25, .5, 1, 2, 4, 10]) { x.strokeStyle = v === 1 ? 'rgba(255,255,255,.3)' : 'rgba(255,255,255,.08)'; x.beginPath(); x.moveTo(0, Y(v)); x.lineTo(W, Y(v)); x.stroke(); x.fillText(v + 'x', 4, Y(v) - 3); }
    x.strokeStyle = '#4c9dff'; x.lineWidth = 2.5; x.beginPath(); for (let i = 0; i <= W; i++) { const v = rampAt(pts, i / W); i ? x.lineTo(i, Y(v)) : x.moveTo(i, Y(v)); } x.stroke();
    for (const p of pts) { x.fillStyle = '#ffffff'; x.fillRect(p[0] * W - 6, Y(p[1]) - 6, 12, 12); }
    const mean = rampTable({ pts }).mean; info.textContent = 'New length: ' + (len / (sp * mean)).toFixed(2) + 's. Drag the squares up or down. Tap the line to add a point, tap a middle point twice to remove it.';
  };
  let drag = -1, lastTap = 0, lastI = -1;
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  cv.addEventListener('pointerdown', e => {
    const [px, py] = pos(e); drag = pts.findIndex(p => Math.abs(p[0] * W - px) < 16 && Math.abs(Y(p[1]) - py) < 16);
    if (drag >= 0) { const now = performance.now(); if (drag === lastI && now - lastTap < 350 && drag > 0 && drag < pts.length - 1) { pts.splice(drag, 1); drag = -1; draw(); return; } lastTap = now; lastI = drag; }
    else { pts.push([clamp(px / W, .01, .99), clamp(V(py), .1, 10)]); pts.sort((a, b) => a[0] - b[0]); drag = pts.findIndex(p => Math.abs(p[0] * W - px) < 1); }
    cv.setPointerCapture(e.pointerId); draw();
  });
  cv.addEventListener('pointermove', e => {
    if (drag < 0) return; const [px, py] = pos(e), p = pts[drag];
    p[1] = clamp(V(py), .1, 10); if (Math.abs(p[1] - 1) < .06) p[1] = 1;
    if (drag > 0 && drag < pts.length - 1) p[0] = clamp(px / W, pts[drag - 1][0] + .02, pts[drag + 1][0] - .02);
    draw();
  });
  cv.addEventListener('pointerup', () => { drag = -1; });
  const body = h('div', null, cv, info);
  modal('Draw a speed curve', body, [{ l: 'Flat', onClick: () => { pts = [[0, 1], [.25, 1], [.5, 1], [.75, 1], [1, 1]]; draw(); return false; } }, { l: 'Cancel' }, { l: 'Use it', pri: 1, onClick: () => { setRamp(c, pts, 'custom'); chg(true); refreshAll(); } }], { width: 560 });
  draw();
}
// put it under Speed in the clip's Timing group
speedRow = (orig => function (c) {
  const r = orig.apply(this, arguments);
  if (c.type !== 'video' && c.type !== 'audio') return r;
  const wrap = h('div', null, r, rampRow(c)); return wrap;
})(speedRow);
