/* ================= Nautic Studio: value graph (keyframe curve editor over the whole clip) ================= */
/* shows how a property changes over the clip: every keyframe is a square you can drag sideways (time) and
   up and down (value). Tap the line to add a key, tap a key twice to remove it. The curve between keys
   still follows each key's own motion (Even, Smooth, Slow start...). */

function graphLabel(c, p) { return KP_LABEL[p] || (isPath(p) ? pathUI(c, p).l : p); }
const GRAPH_COLS = ['#4c9dff', '#ff6b6b', '#3fd6c0', '#ffd60a', '#c084fc', '#ff9f43'];
function graphDialog(c) {
  const props = kfProps(c).filter(p => c.kf[p] && c.kf[p].length);
  const all = ['x', 'y', 'scale', 'rot', 'opacity'].concat(props.filter(p => !['x', 'y', 'scale', 'rot', 'opacity'].includes(p)));
  let prop = props[0] || 'x', drag = -1, lastTap = 0, lastI = -1;
  const W = 520, H = 240, PAD = 26, cv = newLayerCanvas(W * 2, H * 2); cv.style.width = '100%'; cv.style.maxWidth = W + 'px'; cv.style.touchAction = 'none'; cv.style.background = '#16181c';
  const x = cv.getContext('2d'), info = h('div', { class: 'note' }), ks = () => c.kf[prop] || (c.kf[prop] = []);
  let lo = 0, hi = 1;
  const range = () => { const vals = []; for (let i = 0; i <= 60; i++) vals.push(evalProp(c, prop, i / 60 * c.dur)); for (const k of ks()) vals.push(k.v); lo = Math.min(...vals); hi = Math.max(...vals); if (hi - lo < 1e-6) { lo -= 1; hi += 1; } const m = (hi - lo) * .12; lo -= m; hi += m; };
  const X = t => PAD + t / c.dur * (W - PAD * 2), Y = v => H - PAD - (v - lo) / (hi - lo) * (H - PAD * 2), Tt = px => clamp((px - PAD) / (W - PAD * 2) * c.dur, 0, c.dur), Vv = py => lo + (H - PAD - py) / (H - PAD * 2) * (hi - lo);
  const dec = isPath(prop) ? (pathUI(c, prop).dec ?? 2) : prop === 'scale' ? 3 : 1;
  const draw = (keepRange) => {
    if (!keepRange) range();
    x.setTransform(2, 0, 0, 2, 0, 0); x.clearRect(0, 0, W, H); x.font = '11px system-ui';
    x.strokeStyle = 'rgba(255,255,255,.08)'; x.fillStyle = 'rgba(255,255,255,.45)';
    for (let i = 0; i <= 4; i++) { const v = lo + (hi - lo) * i / 4, y = Y(v); x.beginPath(); x.moveTo(PAD, y); x.lineTo(W - PAD, y); x.stroke(); x.fillText(round(v, dec), 2, y - 2); }
    for (let i = 0; i <= 4; i++) { const t = c.dur * i / 4, xx = X(t); x.beginPath(); x.moveTo(xx, PAD); x.lineTo(xx, H - PAD); x.stroke(); x.fillText(t.toFixed(1) + 's', xx - 10, H - 8); }
    const lt = clamp(T - c.start, 0, c.dur); x.strokeStyle = '#ff4d4d'; x.beginPath(); x.moveTo(X(lt), PAD); x.lineTo(X(lt), H - PAD); x.stroke();
    x.strokeStyle = GRAPH_COLS[all.indexOf(prop) % GRAPH_COLS.length]; x.lineWidth = 2.5; x.beginPath();
    for (let i = 0; i <= W - PAD * 2; i++) { const t = i / (W - PAD * 2) * c.dur, v = evalProp(c, prop, t); i ? x.lineTo(X(t), Y(v)) : x.moveTo(X(t), Y(v)); } x.stroke(); x.lineWidth = 1;
    ks().forEach((k, i) => { x.fillStyle = i === drag ? '#ffd60a' : '#ffffff'; x.fillRect(X(k.t) - 6, Y(k.v) - 6, 12, 12); });
    info.textContent = ks().length ? ks().length + ' keys. Drag a square sideways to move it in time, up or down to change it. Tap the line to add a key, tap a key twice to remove it.' : 'No keys yet for this one. Tap the graph to add the first key.';
  };
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  cv.addEventListener('pointerdown', e => {
    const [px, py] = pos(e); const list = ks(); drag = list.findIndex(k => Math.abs(X(k.t) - px) < 14 && Math.abs(Y(k.v) - py) < 14);
    if (drag >= 0) { const now = performance.now(); if (drag === lastI && now - lastTap < 350) { list.splice(drag, 1); drag = -1; chg(true); draw(); return; } lastTap = now; lastI = drag; }
    else { const t = Tt(px), v = list.length ? Vv(py) : evalProp(c, prop, t), nk = newKey(round(t, 3), v), prev = [...list].reverse().find(k => k.t < t); if (prev) copySeg(nk, prev); list.push(nk); list.sort((a, b) => a.t - b.t); drag = list.indexOf(nk); chg(true); }
    cv.setPointerCapture(e.pointerId); draw(true);
  });
  cv.addEventListener('pointermove', e => {
    if (drag < 0) return; const [px, py] = pos(e), list = ks(), k = list[drag];
    const lo_t = drag > 0 ? list[drag - 1].t + 1 / P.fps : 0, hi_t = drag < list.length - 1 ? list[drag + 1].t - 1 / P.fps : c.dur;
    k.t = round(clamp(Tt(px), lo_t, Math.max(lo_t, hi_t)), 3); k.v = round(Vv(py), dec + 1); chg(false); draw(true);
  });
  cv.addEventListener('pointerup', () => { if (drag >= 0) { drag = -1; chg(true); draw(); } });
  const pick = selectBox({ options: all.map(p => ({ v: p, l: graphLabel(c, p) + (c.kf[p] && c.kf[p].length ? ' (' + c.kf[p].length + ')' : '') })), value: prop, onChange: v => { prop = v; drag = -1; draw(); } });
  const body = h('div', null, row('Property', pick), cv, info);
  modal('Value graph', body, [{ l: 'Fit', onClick: () => { draw(); return false; } }, { l: 'Done', pri: 1, onClick: () => { refreshAll(); } }], { width: 580, onClose: () => refreshAll() });
  draw();
}
insKeys = (orig => function (b, c) {
  orig.apply(this, arguments);
  const first = b.querySelector('div'); const btn = h('button', { class: 'btn sm', html: icon('curve') + ' Value graph', onclick: () => graphDialog(c) });
  if (first) first.append(btn); else b.append(btn);
})(insKeys);
