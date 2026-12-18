// The planet map (solar system beta): every region of the planet you're on, side by side as they really are,
// with you, your marker and the names of the islands. Tap anywhere to put your marker there, then
// "Go by Dretox" and the Dretox drives you to it. Drag to move, pinch or scroll to zoom.
const PlanetMap = (() => {
  const $ = id => document.getElementById(id);
  const SZ = 16000; // one region, in metres
  let host = null, isOpen = false, planet = null, g = null, view = { cx: 0, cz: 0, k: 0.02 }, raf = 0;
  const maps = new Map(); // region -> { img, data }
  const ptrs = new Map(); let pinch = null, tap = null;

  function load(id) {
    if (maps.has(id)) return maps.get(id);
    const v = window.FUNZ_VERSION || '1', file = id === 'berekor' ? 'world' : id, M = { img: null, data: null };
    maps.set(id, M);
    const im = new Image(); im.onload = () => { M.img = im; }; im.src = 'map/' + file + '.jpg?v=' + v;
    fetch('map/' + file + '.json?v=' + v).then(r => r.json()).then(d => { M.data = d; }).catch(() => {});
    return M;
  }
  // a region's centre on the planet map (regions sit in a grid, each 16 km across)
  const origin = id => { const C = SOL.cell(id); return C ? [C.col * SZ, C.row * SZ] : [0, 0]; };
  const toScreen = (x, z, cv) => [(x - view.cx) * view.k + cv.width / 2, (z - view.cz) * view.k + cv.height / 2];
  const toWorld = (sx, sy, cv) => [(sx - cv.width / 2) / view.k + view.cx, (sy - cv.height / 2) / view.k + view.cz];
  function regionAt(px, pz) { // which region is at a spot on the planet map, and where in it
    if (!g) return null; const col = Math.floor((px + SZ / 2) / SZ), row = Math.floor((pz + SZ / 2) / SZ);
    if (col < 0 || row < 0 || col >= g.cols || row >= g.rows) return null; const id = g.regs[row * g.cols + col]; if (!id) return null;
    return { id, x: px - col * SZ, z: pz - row * SZ };
  }
  function me() { const G = host.G(); if (!G || !G.body) return null; const o = origin(G.region || 'berekor'), f = G.game.forward(); return { x: o[0] + G.body.p[0], z: o[1] + G.body.p[2], fx: f[0], fz: f[1] }; }
  function markerPos() { const m = Dretox.marker(); if (!m || SOL.planetOf(m.region) !== planet) return null; const o = origin(m.region); return { x: o[0] + m.x, z: o[1] + m.z, m }; }

  function build() {
    if ($('pmScreen')) return;
    const el = document.createElement('div'); el.id = 'pmScreen';
    el.innerHTML = `<div class="mapBox"><div class="mapHead"><b id="pmTitle"></b>
      <button id="pmGo" class="mBtn hidden"></button><button id="pmClear" class="mBtn hidden"></button><button id="pmMe" class="mBtn"></button><button id="pmOut" class="mBtn">−</button><button id="pmIn" class="mBtn">+</button><button id="pmClose" class="mBtn"></button></div>
      <div class="mapWrap"><canvas id="pmCv"></canvas></div><div id="pmInfo"></div></div>`;
    document.body.appendChild(el);
    el.style.cssText = 'display:none;position:fixed;inset:0;z-index:50;background:rgba(6,10,24,.45);-webkit-backdrop-filter:blur(9px);backdrop-filter:blur(9px);display:flex;align-items:center;justify-content:center;padding:calc(8px + var(--st,0px)) calc(8px + var(--sr,0px)) calc(8px + var(--sb,0px)) calc(8px + var(--sl,0px))';
    $('pmInfo').style.cssText = 'font-size:13px;opacity:.85;min-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
    $('pmGo').innerHTML = icon('sub', 16) + ' Go by Dretox'; $('pmClear').innerHTML = icon('close', 14) + ' Remove marker';
    $('pmMe').innerHTML = icon('spawn', 16) + ' Me'; $('pmClose').innerHTML = icon('close', 18);
    $('pmClose').onclick = close; $('pmIn').onclick = () => zoom(1.6); $('pmOut').onclick = () => zoom(1 / 1.6);
    $('pmMe').onclick = () => { const p = me(); if (p) { view.cx = p.x; view.cz = p.z; view.k = Math.max(view.k, 0.06); clamp(); } };
    $('pmClear').onclick = () => { Dretox.setMarker(null); info(); };
    $('pmGo').onclick = () => { if (!Dretox.marker()) return; close(); Dretox.drive(); };
    const cv = $('pmCv');
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); if (ptrs.size === 1) tap = [e.clientX, e.clientY, 0]; else { tap = null; pinch = pinchState(); } });
    cv.addEventListener('pointermove', e => {
      const p = ptrs.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size === 1) { view.cx -= dx * dpr() / view.k; view.cz -= dy * dpr() / view.k; if (tap) tap[2] += Math.abs(dx) + Math.abs(dy); clamp(); }
      else if (pinch) { const n = pinchState(); zoom(n.d / pinch.d, n.mx, n.my); pinch = n; }
    });
    const up = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; if (tap && tap[2] < 8 && ptrs.size === 0) place(e.clientX, e.clientY); tap = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); tap = null; pinch = null; });
    cv.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY); }, { passive: false });
  }
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);
  function pinchState() { const [a, b] = [...ptrs.values()]; return { d: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 }; }
  function minK() { const cv = $('pmCv'); return Math.min(cv.width / (g.cols * SZ), cv.height / (g.rows * SZ)) * 0.92; }
  function clamp() {
    if (!g) return; view.k = Math.max(minK(), Math.min(0.6, view.k));
    const x0 = -SZ / 2, x1 = (g.cols - 0.5) * SZ, z0 = -SZ / 2, z1 = (g.rows - 0.5) * SZ;
    view.cx = Math.max(x0, Math.min(x1, view.cx)); view.cz = Math.max(z0, Math.min(z1, view.cz));
  }
  function zoom(f, sx, sy) {
    const cv = $('pmCv'), r = cv.getBoundingClientRect(); const px = sx === undefined ? cv.width / 2 : (sx - r.left) * dpr(), py = sy === undefined ? cv.height / 2 : (sy - r.top) * dpr();
    const before = toWorld(px, py, cv); view.k *= f; clamp(); const after = toWorld(px, py, cv); view.cx += before[0] - after[0]; view.cz += before[1] - after[1]; clamp();
  }
  function place(sx, sy) {
    const cv = $('pmCv'), r = cv.getBoundingClientRect(), w = toWorld((sx - r.left) * dpr(), (sy - r.top) * dpr(), cv), R = regionAt(w[0], w[1]); if (!R) return;
    Dretox.setMarker({ region: R.id, x: Math.max(-LIMIT + 20, Math.min(LIMIT - 20, R.x)), z: Math.max(-LIMIT + 20, Math.min(LIMIT - 20, R.z)) });
    try { host.Sound.play('click'); } catch (e) {} info();
  }
  function info() {
    const mk = markerPos(), p = me(), km = d => d > 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m';
    $('pmGo').classList.toggle('hidden', !mk); $('pmClear').classList.toggle('hidden', !mk);
    const where = p && regionAt(p.x, p.z);
    $('pmInfo').textContent = mk ? 'Marker in ' + ((REGIONS[mk.m.region] || {}).name || mk.m.region) + (p ? ', ' + km(Math.hypot(mk.x - p.x, mk.z - p.z)) + ' away' : '') + '. Tap "Go by Dretox" to drive there.'
      : 'You are in ' + ((REGIONS[where ? where.id : ''] || {}).name || '') + '. Tap anywhere to put your marker there.';
  }

  function draw() {
    if (!isOpen) return; raf = requestAnimationFrame(draw);
    const cv = $('pmCv'), wrap = cv.parentElement, W = Math.round(wrap.clientWidth * dpr()), H = Math.round(wrap.clientHeight * dpr());
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv.style.width = wrap.clientWidth + 'px'; cv.style.height = wrap.clientHeight + 'px'; clamp(); }
    const c = cv.getContext('2d'), s = dpr(); c.fillStyle = '#0e2550'; c.fillRect(0, 0, W, H);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    for (const id of g.regs) { // every region's own map, where it sits on the planet
      const M = load(id), o = origin(id), a = toScreen(o[0] - SZ / 2, o[1] - SZ / 2, cv), b = toScreen(o[0] + SZ / 2, o[1] + SZ / 2, cv);
      if (b[0] < 0 || b[1] < 0 || a[0] > W || a[1] > H) continue;
      if (M.img) c.drawImage(M.img, a[0], a[1], b[0] - a[0], b[1] - a[1]); else { c.fillStyle = '#163566'; c.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); }
    }
    // borders between regions, and their names
    c.strokeStyle = 'rgba(232,240,255,.35)'; c.lineWidth = 1.5 * s; c.setLineDash([8 * s, 6 * s]);
    for (let i = 1; i < g.cols; i++) { const a = toScreen((i - 0.5) * SZ, -SZ / 2, cv), b = toScreen((i - 0.5) * SZ, (g.rows - 0.5) * SZ, cv); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    for (let j = 1; j < g.rows; j++) { const a = toScreen(-SZ / 2, (j - 0.5) * SZ, cv), b = toScreen((g.cols - 0.5) * SZ, (j - 0.5) * SZ, cv); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    c.setLineDash([]); c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const id of g.regs) {
      const o = origin(id), p = toScreen(o[0], o[1] - SZ / 2 + 700, cv), M = maps.get(id);
      c.font = '700 ' + Math.round(15 * s) + 'px system-ui'; c.lineWidth = 4 * s; c.strokeStyle = 'rgba(6,12,28,.75)'; c.fillStyle = '#f2f6ff';
      const nm = (REGIONS[id] || {}).name || id; c.strokeText(nm, p[0], p[1]); c.fillText(nm, p[0], p[1]);
      if (M && M.data && view.k > 0.035) { c.font = '600 ' + Math.round(11 * s) + 'px system-ui'; c.lineWidth = 3 * s;
        for (const L of M.data.isles || []) { if (!L.name) continue; const q = toScreen(o[0] + (L.lx ?? (L.x0 + L.x1) / 2), o[1] + (L.lz ?? (L.z0 + L.z1) / 2), cv); c.strokeText(L.name, q[0], q[1]); c.fillText(L.name, q[0], q[1]); } }
    }
    // your marker
    const mk = markerPos();
    if (mk) { const q = toScreen(mk.x, mk.z, cv); c.save(); c.translate(q[0], q[1]); c.scale(s, s); c.fillStyle = '#ffd36a'; c.strokeStyle = 'rgba(40,24,0,.85)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-3, -6, -10, -12, -10, -19); c.arc(0, -19, 10, Math.PI, 0); c.bezierCurveTo(10, -12, 3, -6, 0, 0); c.fill(); c.stroke();
      c.fillStyle = 'rgba(40,24,0,.85)'; c.beginPath(); c.arc(0, -19, 3.6, 0, 7); c.fill(); c.restore(); }
    // you, and the Dretox if it's out
    const p = me();
    if (p) { const q = toScreen(p.x, p.z, cv), a = Math.atan2(p.fz, p.fx); c.save(); c.translate(q[0], q[1]); c.rotate(a + Math.PI / 2); c.scale(s, s);
      c.fillStyle = '#7cf0ff'; c.strokeStyle = '#06202a'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -11); c.lineTo(8, 8); c.lineTo(0, 3.5); c.lineTo(-8, 8); c.closePath(); c.fill(); c.stroke(); c.restore();
      if (mk) { c.strokeStyle = 'rgba(255,211,106,.6)'; c.lineWidth = 2 * s; c.setLineDash([4 * s, 5 * s]); const m2 = toScreen(mk.x, mk.z, cv); c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(m2[0], m2[1]); c.stroke(); c.setLineDash([]); } }
  }

  function open() {
    const G = host.G(); if (!G || !G.game) return; build();
    const id = G.region || 'berekor'; planet = SOL.planetOf(id); g = SOL.grid(planet);
    if (!g.regs.includes(id)) { host.toast('There is no planet map here', 1500); return; }
    g.regs.forEach(load);
    isOpen = true; $('pmScreen').style.display = 'flex'; $('pmTitle').textContent = planet;
    requestAnimationFrame(() => { draw(); view.k = minK(); view.cx = (g.cols - 1) * SZ / 2; view.cz = (g.rows - 1) * SZ / 2; clamp(); info(); }); // the whole planet first
  }
  function close() { if (!isOpen) return; isOpen = false; cancelAnimationFrame(raf); $('pmScreen').style.display = 'none'; ptrs.clear(); }
  return { init(h) { host = h; }, open, close, toggle() { isOpen ? close() : open(); }, get isOpen() { return isOpen; } };
})();
