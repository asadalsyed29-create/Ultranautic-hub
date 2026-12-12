/* ================= Nautic Studio: motion tracking ================= */
/* pick a spot in a video, the app follows it frame by frame (patch matching on a small grey copy),
   then the chosen layer gets position keys so it sticks to that spot */

function trackVideos(c) {
  return allClips().filter(v => v.type === 'video' && v !== c && MEDIA[v.media] && v.start < c.start + c.dur - 1e-6 && c.start < v.start + v.dur - 1e-6);
}
// video pixel -> project point at absolute time T_
function trackToProject(v, px, py, T_) {
  const m = MEDIA[v.media], [sw, sh] = mediaSize(v), bs = Math.min(P.w / sw, P.h / sh), w = sw * bs, hh = sh * bs;
  const M = clipMatrix(v, clamp(T_ - v.start, 0, v.dur), true), p = M.transformPoint(new DOMPoint(px * bs - w / 2, py * bs - hh / 2));
  return [p.x, p.y];
}
async function trackEl(v) {
  const m = MEDIA[v.media], el = document.createElement('video'); el.muted = true; el.playsInline = true; el.preload = 'auto'; el.src = m.url;
  await new Promise(res => { const t0 = performance.now(), ck = () => { if (el.readyState >= 2 || performance.now() - t0 > 6000) return res(); setTimeout(ck, 60); }; const pr = el.play(); if (pr) pr.then(() => el.pause()).catch(() => { }); ck(); });
  el.pause(); return el;
}
function grayOf(cv) { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, g = new Float32Array(cv.width * cv.height); for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114; return g; }
// best place for the patch near (cx, cy): sum of differences after taking out brightness changes
function trackMatch(g, W, H, tpl, R, cx, cy, rad) {
  const S = R * 2 + 1; let tm = 0; for (let i = 0; i < tpl.length; i++) tm += tpl[i]; tm /= tpl.length;
  let best = 1e18, bx = cx, by = cy;
  const x0 = Math.max(R, Math.round(cx - rad)), x1 = Math.min(W - R - 1, Math.round(cx + rad)), y0 = Math.max(R, Math.round(cy - rad)), y1 = Math.min(H - R - 1, Math.round(cy + rad));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    let m = 0; for (let j = -R; j <= R; j += 2) for (let i = -R; i <= R; i += 2) m += g[(y + j) * W + x + i]; m /= Math.pow(Math.floor(R) + 1, 2) || 1;
    let s = 0; const off = m - tm;
    for (let j = 0, k = 0; j < S && s < best; j++) { const row = (y - R + j) * W + x - R; for (let i = 0; i < S; i++, k++) s += Math.abs(g[row + i] - off - tpl[k]); }
    s += Math.hypot(x - cx, y - cy) * .5;
    if (s < best) { best = s; bx = x; by = y; }
  }
  // sub-pixel: look at the neighbours
  return { x: bx, y: by, err: best / (S * S) };
}
function trackPatch(g, W, x, y, R) { const S = R * 2 + 1, t = new Float32Array(S * S); for (let j = 0, k = 0; j < S; j++) for (let i = 0; i < S; i++, k++) t[k] = g[(y - R + j) * W + x - R + i]; return t; }

async function trackRun(c, v, spot, opts) {
  const m = MEDIA[v.media], [sw, sh] = mediaSize(v), sc = Math.min(1, 360 / Math.max(sw, sh)), W = Math.round(sw * sc), H = Math.round(sh * sc);
  const t0 = Math.max(c.start, v.start), t1 = Math.min(c.start + c.dur, v.start + v.dur), step = 1 / (opts.rate || 15);
  const el = await trackEl(v), cv = newLayerCanvas(W, H), x = cv.getContext('2d', { willReadFrequently: true });
  const R = Math.max(4, Math.round(opts.size * sc / 2)), rad = Math.max(6, Math.round(R * 1.6 + 8));
  const grab = async T_ => { const st = clamp(clipSrc(v, T_ - v.start), 0, Math.max(0, (m.dur || 0) - .001)); await seekEl(el, st + .0005); x.drawImage(el, 0, 0, W, H); return grayOf(cv); };
  let g = await grab(t0), px = clamp(Math.round(spot.x * sc), R, W - R - 1), py = clamp(Math.round(spot.y * sc), R, H - R - 1);
  const first = trackPatch(g, W, px, py, R); let tpl = first.slice();
  const out = [{ T: t0, x: px / sc, y: py / sc }], n = Math.ceil((t1 - t0) / step); let lost = 0;
  for (let i = 1; i <= n; i++) {
    if (TRACK_STOP) break;
    const T_ = Math.min(t1 - 1e-4, t0 + i * step); g = await grab(T_);
    const r = trackMatch(g, W, H, tpl, R, px, py, rad); px = r.x; py = r.y;
    if (r.err > 40) lost++;
    // slowly refresh the patch so it keeps up with turning and lighting, but keep some of the first look
    const now = trackPatch(g, W, px, py, R); for (let k = 0; k < tpl.length; k++) tpl[k] = tpl[k] * .7 + now[k] * .2 + first[k] * .1;
    out.push({ T: T_, x: px / sc, y: py / sc });
    if (i % 5 === 0) toast('Tracking… ' + Math.round(i / n * 100) + '%', 60000);
  }
  el.removeAttribute('src'); el.load();
  return { pts: out, lost };
}
let TRACK_STOP = false;
function trackApply(c, v, res) {
  const pts = res.pts; if (!pts.length) return;
  const lt0 = clamp(pts[0].T - c.start, 0, c.dur), base = propsAt(c, lt0), p0 = trackToProject(v, pts[0].x, pts[0].y, pts[0].T);
  // smooth a little so the layer doesn't shake
  const sm = pts.map((p, i) => { let sx = 0, sy = 0, n = 0; for (let k = Math.max(0, i - 1); k <= Math.min(pts.length - 1, i + 1); k++) { sx += pts[k].x; sy += pts[k].y; n++; } return { T: p.T, x: sx / n, y: sy / n }; });
  const tA = pts[0].T - c.start - 1e-6, tB = pts[pts.length - 1].T - c.start + 1e-6;
  for (const prop of ['x', 'y']) { c.kf[prop] = (c.kf[prop] || []).filter(k => k.t < tA || k.t > tB); }
  for (const p of sm) {
    const [X, Y] = trackToProject(v, p.x, p.y, p.T), lt = clamp(p.T - c.start, 0, c.dur);
    const kx = newKey(lt, base.x + X - p0[0]), ky = newKey(lt, base.y + Y - p0[1]);
    c.kf.x.push(kx); c.kf.y.push(ky);
  }
  for (const prop of ['x', 'y']) c.kf[prop].sort((a, b) => a.t - b.t);
}

/* ---------- picking the spot ---------- */
async function trackDialog(c) {
  const vids = trackVideos(c); if (!vids.length) { toast('Put this layer over a video first'); return; }
  let v = vids.find(x => trackOf(x).main) || vids[0];
  const body = h('div'); let m_, spot = null, size = 48, rate = 15;
  const cv = newLayerCanvas(10, 10); cv.style.width = '100%'; cv.style.maxWidth = '520px'; cv.style.touchAction = 'none'; cv.style.background = '#000';
  let frame = null;
  const draw = () => {
    const x = cv.getContext('2d'); if (!frame) return; x.drawImage(frame, 0, 0, cv.width, cv.height);
    if (spot) { const s = cv.width / frame.width; x.strokeStyle = '#ffd60a'; x.lineWidth = Math.max(2, cv.width / 300); x.strokeRect(spot.x * s - size * s / 2, spot.y * s - size * s / 2, size * s, size * s); x.beginPath(); x.moveTo(spot.x * s - 6, spot.y * s); x.lineTo(spot.x * s + 6, spot.y * s); x.moveTo(spot.x * s, spot.y * s - 6); x.lineTo(spot.x * s, spot.y * s + 6); x.stroke(); }
  };
  const load = async () => {
    const [sw, sh] = mediaSize(v), el = await trackEl(v), T_ = Math.max(c.start, v.start);
    await seekEl(el, clamp(clipSrc(v, T_ - v.start), 0, Math.max(0, (MEDIA[v.media].dur || 0) - .001)) + .0005);
    frame = newLayerCanvas(sw, sh); frame.getContext('2d').drawImage(el, 0, 0, sw, sh); el.removeAttribute('src'); el.load();
    const k = Math.min(1, 1040 / sw); cv.width = Math.round(sw * k); cv.height = Math.round(sh * k); spot = spot || { x: sw / 2, y: sh / 2 }; draw();
  };
  cv.addEventListener('pointerdown', e => { const pick = ev => { const r = cv.getBoundingClientRect(); spot = { x: (ev.clientX - r.left) / r.width * frame.width, y: (ev.clientY - r.top) / r.height * frame.height }; draw(); }; pick(e); cv.setPointerCapture(e.pointerId); const mv = ev => pick(ev), up = () => { cv.removeEventListener('pointermove', mv); cv.removeEventListener('pointerup', up); }; cv.addEventListener('pointermove', mv); cv.addEventListener('pointerup', up); });
  if (vids.length > 1) body.append(srow('Video', vids.map(o => ({ v: o.id, l: clipLabel(o) })), v.id, id => { v = vids.find(o => o.id === id); spot = null; load(); }));
  body.append(cv, h('div', { class: 'hint' }, 'Tap the thing to follow: a face, a ball, a corner with some detail. The yellow box is what the app looks for in every frame.'),
    rangeRow('Box size', { min: 16, max: 200, step: 2, value: size, suf: 'px', onInput: vv => { size = vv; draw(); } }),
    srow('Accuracy', [{ v: 10, l: 'Fast' }, { v: 15, l: 'Normal' }, { v: 30, l: 'Every frame' }], rate, vv => { rate = +vv; }));
  m_ = modal('Track motion', body, [{ l: 'Cancel' }, { l: 'Track', pri: 1, onClick: () => { (async () => {
    TRACK_STOP = false; toast('Tracking…', 60000);
    try { const res = await trackRun(c, v, spot, { size, rate }); trackApply(c, v, res); chg(true); refreshAll(); toast(res.lost > res.pts.length / 4 ? 'Done, but the spot got lost in places. Try a bigger box or a spot with more detail.' : 'Done. The layer now follows the spot.'); }
    catch (e) { console.error(e); toast('Tracking stopped: ' + (e.message || e)); }
  })(); } }], { width: 560 });
  load();
}
insMotion = (orig => function (b, c) {
  orig.apply(this, arguments);
  if (!['image', 'text', 'sticker', 'shape', 'video'].includes(c.type)) return;
  b.append(grp('Track motion', [h('div', { class: 'hint' }, 'Stick this layer to something moving in a video under it. The app follows the spot and adds position keys.'),
    h('button', { class: 'btn sm', onclick: () => trackDialog(c) }, 'Pick a spot and track'),
    (c.kf.x && c.kf.x.length > 2) ? h('button', { class: 'btn sm', style: { marginLeft: '6px' }, onclick: () => { c.kf.x = []; c.kf.y = []; chg(true); renderInspector(); } }, 'Clear position keys') : null]));
})(insMotion);
