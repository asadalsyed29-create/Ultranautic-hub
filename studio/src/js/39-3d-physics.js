/* ================= Nautic Studio: cloth and water ================= */
/* Cloth: a sheet that falls, drapes over other parts, lands on the ground, flaps in the wind and can hang from
   its top edge, its corners or from another part (a cape on a character). Water: a surface with calm waves
   that ripples and makes wakes when parts move through it. Both are worked out in 3D Animate from the start of
   the animation, so the same moment always looks the same (scrubbing, playing and the saved video match). */

Object.assign(M3.SHAPES, {
  Cloth: { p: { Points: [24, 6, 48, 1] }, make: q => { const n = q.Points, v = [], t = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) v.push([i / n - .5, .5 - j / n, 0]); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; t.push([a, a + n + 1, a + 1], [a + 1, a + n + 1, a + n + 2]); } return { v, t, o: 1 }; } },
  Water: { p: { Points: [64, 16, 96, 1] }, make: q => M3.SHAPES.Plane.make(q) }
});
Object.assign(M3.NAMES, { Cloth: 'Cloth', Water: 'Water' });
Object.assign(M3.ICON, { Cloth: '<path d="M4 4h16 M5 4c1 6-2 10 0 16 3-1 5 1 7-1 2 2 4 0 7 1-2-6 1-10 0-16"/>', Water: '<path d="M2 9c3-3 5 3 8 0s5 3 8 0 3 0 4 0 M2 15c3-3 5 3 8 0s5 3 8 0 3 0 4 0"/>' });
const s3IsSim = o => (o.shape === 'Cloth' || o.shape === 'Water') && o.phys;
function s3DefPhys(shape) { return shape === 'Cloth' ? { pin: 'top', to: '', stiff: 80, wind: 20, windDir: 30, weight: 50, hits: true } : { speed: 50, waves: 30, splash: 60, calm: 50 }; }
s3PAdd = (orig => function (b) {
  orig.apply(this, arguments);
  b.append(h('div', { class: 'sect', style: { marginTop: '12px' } }, 'Cloth and water'));
  const g = h('div', { class: 's3grid' });
  for (const k of ['Cloth', 'Water']) g.append(h('button', { class: 's3add', onclick: () => s3Add(k) }, h('span', { html: s3Ico(k) }), h('small', null, k)));
  b.append(g, h('div', { class: 'note', style: { marginTop: '8px' } }, 'Cloth and water move by themselves in 3D Animate: play the animation to see them fall, flap and ripple.'));
})(s3PAdd);
s3Add = (orig => function (shape) {
  orig.apply(this, arguments); if (shape !== 'Cloth' && shape !== 'Water') return;
  const o = s3SelObj(); o.phys = s3DefPhys(shape);
  if (shape === 'Cloth') { o.scl = [2, 2, 1]; o.pos = [o.pos[0], 2.2, o.pos[2]]; Object.assign(o.mat, { color: '#b8373a', tex: 'fabric', texScale: 2, rough: 85 }); }
  else { o.scl = [8, 1, 8]; o.pos = [0, .3, 0]; Object.assign(o.mat, { color: '#2f7fb5', rough: 8, metal: 10, opacity: 78 }); }
  s3Build(o); s3Panel(); s3Render(); s3Save();
})(s3Add);
s3Material = (orig => function (o) { const M = orig.apply(this, arguments); if (o.shape === 'Cloth' || o.shape === 'Water') M.side = THREE.DoubleSide; return M; })(s3Material);

/* ---------- the simulation ---------- */
const SIM = { ver: 0, key: null, snaps: [], cur: null, HZ: 60, SNAP: 6 };
s3Save = (orig => function () { SIM.ver++; return orig.apply(this, arguments); })(s3Save);
s3Build = (orig => function (o) { SIM.ver++; return orig.apply(this, arguments); })(s3Build);
const s3Mat4Of = me => { me.updateMatrixWorld(); return me.matrixWorld.clone(); };
function s3Colliders(skip) {
  const out = [];
  for (const o of S3.scene.objs) {
    if (o === skip || o.vis === false || s3IsHelper(o) || s3IsSim(o)) continue; const me = S3T.meshes.get(o.id); if (!me) continue;
    me.updateMatrixWorld(); const g = me.geometry; if (!g.boundingBox) g.computeBoundingBox();
    const round = /Sphere|Icosphere|Dome|Capsule|Gem/.test(o.shape) && !o.mesh;
    out.push({ o, M: me.matrixWorld.clone(), inv: me.matrixWorld.clone().invert(), bb: g.boundingBox.clone(), round, wb: g.boundingBox.clone().applyMatrix4(me.matrixWorld), sc: me.scale.clone() });
  }
  return out;
}
// push a point (world) out of the parts it went into
let _p = null;
function s3Collide(P, i, cols, r) {
  let x = P[i], y = P[i + 1], z = P[i + 2]; _p = _p || new THREE.Vector3();
  if (S3.scene.ground !== false && y < r) y = r;
  for (const c of cols) {
    if (x < c.wb.min.x - r || x > c.wb.max.x + r || y < c.wb.min.y - r || y > c.wb.max.y + r || z < c.wb.min.z - r || z > c.wb.max.z + r) continue;
    _p.set(x, y, z).applyMatrix4(c.inv); const b = c.bb, sx = Math.abs(c.sc.x) || 1, sy = Math.abs(c.sc.y) || 1, sz = Math.abs(c.sc.z) || 1;
    if (c.round) {
      const cx = (b.min.x + b.max.x) / 2, cy = (b.min.y + b.max.y) / 2, cz = (b.min.z + b.max.z) / 2, hx = (b.max.x - b.min.x) / 2 + r / sx, hy = (b.max.y - b.min.y) / 2 + r / sy, hz = (b.max.z - b.min.z) / 2 + r / sz;
      const dx = (_p.x - cx) / hx, dy = (_p.y - cy) / hy, dz = (_p.z - cz) / hz, d = Math.hypot(dx, dy, dz); if (d >= 1 || d < 1e-6) continue;
      _p.set(cx + dx / d * hx, cy + dy / d * hy, cz + dz / d * hz);
    } else {
      const mx = r / sx, my = r / sy, mz = r / sz; if (_p.x < b.min.x - mx || _p.x > b.max.x + mx || _p.y < b.min.y - my || _p.y > b.max.y + my || _p.z < b.min.z - mz || _p.z > b.max.z + mz) continue;
      const pen = [[(_p.x - b.min.x + mx) * sx, 0, -1], [(b.max.x + mx - _p.x) * sx, 0, 1], [(_p.y - b.min.y + my) * sy, 1, -1], [(b.max.y + my - _p.y) * sy, 1, 1], [(_p.z - b.min.z + mz) * sz, 2, -1], [(b.max.z + mz - _p.z) * sz, 2, 1]].sort((a, c2) => a[0] - c2[0])[0];
      const lim = [[b.min.x - mx, b.max.x + mx], [b.min.y - my, b.max.y + my], [b.min.z - mz, b.max.z + mz]][pen[1]], ax = ['x', 'y', 'z'][pen[1]]; _p[ax] = pen[2] < 0 ? lim[0] : lim[1];
    }
    _p.applyMatrix4(c.M); x = _p.x; y = _p.y; z = _p.z;
  }
  P[i] = x; P[i + 1] = y; P[i + 2] = z;
}
function s3ClothInit(o, me) {
  const I = s3MeshInfo(o), n = I.v.length, M = s3Mat4Of(me), P = new Float32Array(n * 3), v = new THREE.Vector3();
  I.v.forEach((p, i) => { v.set(...p).applyMatrix4(M); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; });
  const seen = new Set(), E = []; const add = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; if (seen.has(k)) return; seen.add(k); E.push(a, b, Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2])); };
  for (const [a, b, c] of I.t) { add(a, b); add(b, c); add(c, a); }
  // bending: points two apart along the grid keep their gap too (stops the sheet folding like paper)
  const g = Math.round(Math.sqrt(n)) - 1; if ((g + 1) * (g + 1) === n) for (let j = 0; j <= g; j++) for (let i = 0; i <= g; i++) { const a = j * (g + 1) + i; if (i + 2 <= g) add(a, a + 2); if (j + 2 <= g) add(a, a + 2 * (g + 1)); }
  const ph = o.phys, pin = new Uint8Array(n); let ys = I.v.map(p => p[1]), top = Math.max(...ys), xs = I.v.map(p => p[0]), l = Math.min(...xs), r = Math.max(...xs), bot = Math.min(...ys);
  I.v.forEach((p, i) => { if (ph.pin === 'top' && p[1] > top - 1e-4) pin[i] = 1; if ((ph.pin === 'corners' || ph.pin === 'four') && p[1] > top - 1e-4 && (p[0] < l + 1e-4 || p[0] > r - 1e-4)) pin[i] = 1; if (ph.pin === 'four' && p[1] < bot + 1e-4 && (p[0] < l + 1e-4 || p[0] > r - 1e-4)) pin[i] = 1; });
  let to = null;
  if (ph.pin === 'part' && ph.to) { const tm = S3T.meshes.get(ph.to); if (tm) { const TM = s3Mat4Of(tm); if (!tm.geometry.boundingBox) tm.geometry.computeBoundingBox(); const wb = tm.geometry.boundingBox.clone().applyMatrix4(TM).expandByScalar(.06); for (let i = 0; i < n; i++) if (wb.containsPoint(v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]))) pin[i] = 2; to = { id: ph.to, inv: TM.clone().invert() }; } }
  return { kind: 'cloth', P, Q: P.slice(), E, pin, local: I.v, to, rest: P.slice() };
}
function s3ClothStep(o, st, me, cols, t, dt) {
  const ph = o.phys, P = st.P, Q = st.Q, n = P.length / 3, M = s3Mat4Of(me), g = -9.8 * (ph.weight / 50), damp = .992, wv = new THREE.Vector3();
  const wa = ph.windDir * Math.PI / 180, ws = ph.wind / 100 * 9 * (0.65 + .35 * Math.sin(t * 2.3) * Math.sin(t * .7 + 1.3)), wx = Math.sin(wa) * ws, wz = Math.cos(wa) * ws;
  let TM = null; if (st.to) { const tm = S3T.meshes.get(st.to.id); if (tm) TM = s3Mat4Of(tm).multiply(st.to.inv); }
  for (let i = 0; i < n; i++) {
    const k = i * 3;
    if (st.pin[i]) { if (st.pin[i] === 1) wv.set(...st.local[i]).applyMatrix4(M); else if (TM) wv.set(st.rest[k], st.rest[k + 1], st.rest[k + 2]).applyMatrix4(TM); else wv.set(P[k], P[k + 1], P[k + 2]); Q[k] = P[k]; Q[k + 1] = P[k + 1]; Q[k + 2] = P[k + 2]; P[k] = wv.x; P[k + 1] = wv.y; P[k + 2] = wv.z; continue; }
    const flut = Math.sin(i * 12.9898 + t * 7.1) * .35 + 1;
    const vx = (P[k] - Q[k]) * damp, vy = (P[k + 1] - Q[k + 1]) * damp, vz = (P[k + 2] - Q[k + 2]) * damp;
    Q[k] = P[k]; Q[k + 1] = P[k + 1]; Q[k + 2] = P[k + 2];
    P[k] += vx + wx * flut * dt * dt; P[k + 1] += vy + g * dt * dt; P[k + 2] += vz + wz * flut * dt * dt;
  }
  const E = st.E, it = 4 + Math.round(ph.stiff / 100 * 12), r = .015;
  for (let s = 0; s < it; s++) {
    for (let e = 0; e < E.length; e += 3) {
      const a = E[e] * 3, b = E[e + 1] * 3, L0 = E[e + 2], dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2], d = Math.hypot(dx, dy, dz) || 1e-9, diff = (d - L0) / d;
      const pa = st.pin[E[e]], pb = st.pin[E[e + 1]]; if (pa && pb) continue; const wa_ = pa ? 0 : pb ? 1 : .5, wb_ = pb ? 0 : pa ? 1 : .5;
      P[a] += dx * diff * wa_; P[a + 1] += dy * diff * wa_; P[a + 2] += dz * diff * wa_; P[b] -= dx * diff * wb_; P[b + 1] -= dy * diff * wb_; P[b + 2] -= dz * diff * wb_;
    }
    if (ph.hits !== false && (s & 1)) for (let i = 0; i < n; i++) if (!st.pin[i]) s3Collide(P, i * 3, cols, r);
  }
  if (ph.hits !== false) for (let i = 0; i < n; i++) if (!st.pin[i]) s3Collide(P, i * 3, cols, r);
}
function s3WaterInit(o, me) {
  const I = s3MeshInfo(o), n = I.v.length, g = Math.round(Math.sqrt(n)) - 1;
  return { kind: 'water', g, H: new Float32Array(n), V: new Float32Array(n), D: new Float32Array(n) };
}
function s3WaterStep(o, st, me, cols, t, dt) {
  const ph = o.phys, g = st.g, N = g + 1, H = st.H, V = st.V, D = st.D, M = s3Mat4Of(me), sx = me.scale.x / g, c = .4 + ph.speed / 100 * 2.2, damp = 1 - (.2 + ph.calm / 100 * 2.2) * dt;
  const sub = Math.max(1, Math.ceil(c * dt / sx / .45)), h_ = dt / sub, k2 = c * c / (sx * sx);
  // parts going through the surface push the water away (only the change makes waves)
  const I = s3MeshInfo(o), wy = new THREE.Vector3().setFromMatrixPosition(M).y, v = new THREE.Vector3(), near = cols.filter(cl => cl.wb.min.y < wy + .05 && cl.wb.max.y > wy - .05);
  for (let i = 0; i < N * N; i++) {
    let d = 0; if (near.length) { v.set(I.v[i][0], 0, I.v[i][2]).applyMatrix4(M); for (const cl of near) if (v.x > cl.wb.min.x && v.x < cl.wb.max.x && v.z > cl.wb.min.z && v.z < cl.wb.max.z) d = Math.max(d, Math.min(wy - cl.wb.min.y, .6)); }
    const nd = -d * ph.splash / 100 * .35; H[i] += nd - D[i]; D[i] = nd;
  }
  for (let s = 0; s < sub; s++) {
    for (let j = 1; j < g; j++) for (let i = 1; i < g; i++) { const a = j * N + i; V[a] += k2 * (H[a - 1] + H[a + 1] + H[a - N] + H[a + N] - 4 * H[a]) * h_; }
    for (let a = 0; a < N * N; a++) { V[a] *= damp; H[a] += V[a] * h_; }
  }
}
function s3SimObjs() { return S3.scene.objs.filter(o => s3IsSim(o) && o.vis !== false && S3T.meshes.get(o.id)); }
function s3SimInit(objs) { const m = new Map(); for (const o of objs) { const me = S3T.meshes.get(o.id); m.set(o.id, o.shape === 'Cloth' ? s3ClothInit(o, me) : s3WaterInit(o, me)); } return m; }
function s3SimStep(objs, states, t, dt) { for (const o of objs) { const st = states.get(o.id), me = S3T.meshes.get(o.id); if (!st) continue; const cols = s3Colliders(o); if (st.kind === 'cloth') s3ClothStep(o, st, me, cols, t, dt); else s3WaterStep(o, st, me, cols, t, dt); } }
const s3SimCopy = m => { const out = new Map(); for (const [k, s] of m) out.set(k, s.kind === 'cloth' ? Object.assign({}, s, { P: s.P.slice(), Q: s.Q.slice() }) : Object.assign({}, s, { H: s.H.slice(), V: s.V.slice(), D: s.D.slice() })); return out; };
// work the sheets and water out up to time t (from the nearest kept moment)
function s3SimAt(objs, t) {
  const anim = t != null, key = SIM.ver + '|' + (anim ? 'a' : 'm') + '|' + objs.map(o => o.id).join(','), dt = 1 / SIM.HZ;
  if (SIM.key !== key) { SIM.key = key; SIM.snaps = []; SIM.cur = null; }
  const target = anim ? Math.round(clamp(t, 0, S3.scene.dur) * SIM.HZ) : SIM.HZ * 3;
  if (!anim) { if (SIM.cur && SIM.cur.step === target) return SIM.cur.states; const st = s3SimInit(objs); for (let i = 0; i < target; i++) s3SimStep(objs, st, i * dt, dt); SIM.cur = { step: target, states: st }; return st; }
  if (SIM.cur && SIM.cur.step === target) return SIM.cur.states;
  let base = SIM.cur && SIM.cur.step <= target ? SIM.cur : null;
  const snap = SIM.snaps.filter(s => s && s.step <= target).pop(); if (snap && (!base || snap.step > base.step)) base = { step: snap.step, states: s3SimCopy(snap.states) };
  S3._simming = true;
  try {
    if (!base) { s3ApplyTime(0); base = { step: 0, states: s3SimInit(objs) }; SIM.snaps[0] = { step: 0, states: s3SimCopy(base.states) }; }
    for (let s = base.step; s < target; s++) { s3ApplyTime((s + 1) * dt); s3SimStep(objs, base.states, (s + 1) * dt, dt); base.step = s + 1; if (base.step % SIM.SNAP === 0 && !SIM.snaps[base.step / SIM.SNAP]) SIM.snaps[base.step / SIM.SNAP] = { step: base.step, states: s3SimCopy(base.states) }; }
  } finally { s3ApplyTime(t); S3._simming = false; }
  SIM.cur = base; return base.states;
}
function s3PhysPass() {
  const objs = s3SimObjs(); if (!objs.length) return;
  const anim = S3.mode === 'anim' && S3._lastT != null, states = s3SimAt(objs, anim ? S3._lastT : null);
  for (const o of objs) {
    const st = states.get(o.id), me = S3T.meshes.get(o.id); if (!st) continue; const I = s3MeshInfo(o), n = I.v.length, L = new Float32Array(n * 3);
    if (st.kind === 'cloth') { me.updateMatrixWorld(); const e = me.matrixWorld.clone().invert().elements, P = st.P; for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; L[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; L[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; L[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; } }
    else { const tt = anim ? S3._lastT : 0, sy = me.scale.y || 1, A = o.phys.waves / 100 * .12, wp = new THREE.Vector3(); me.updateMatrixWorld(); for (let i = 0; i < n; i++) { const p = I.v[i]; wp.set(p[0], 0, p[2]).applyMatrix4(me.matrixWorld); const wave = A * (Math.sin(wp.x * 1.3 + tt * 1.7) * .5 + Math.sin(wp.z * 1.9 - tt * 2.1 + 1.1) * .3 + Math.sin((wp.x + wp.z) * 3.1 + tt * 3.3) * .2); L[i * 3] = p[0]; L[i * 3 + 1] = p[1] + (st.H[i] + wave) / sy; L[i * 3 + 2] = p[2]; } }
    s3WriteVerts(o, me, L);
  }
}
S3_POST.unshift(s3PhysPass);

/* ---------- panel ---------- */
s3PObj = (orig => function (b, o) {
  orig.apply(this, arguments); if (!s3IsSim(o)) return; const ph = o.phys, set = (k, f) => (v, fin) => { ph[k] = v; s3Render(); if (fin) s3Save(); if (f) f(); };
  if (o.shape === 'Cloth') {
    const parts = S3.scene.objs.filter(x => x !== o && !s3IsHelper(x) && !s3IsSim(x));
    b.append(grp('Cloth', [
      srow('Hangs from', [{ v: 'none', l: 'Nothing (falls)' }, { v: 'top', l: 'Its top edge' }, { v: 'corners', l: 'Its two top corners' }, { v: 'four', l: 'Its four corners' }, { v: 'part', l: 'Another part' }], ph.pin, v => { s3Snap(); ph.pin = v; s3Render(); s3Save(); s3Panel(); }),
      ph.pin === 'part' ? srow('Part', [{ v: '', l: 'Pick a part' }].concat(parts.map(x => ({ v: x.id, l: x.name }))), ph.to || '', v => { s3Snap(); ph.to = v; s3Render(); s3Save(); }) : null,
      ph.pin === 'part' ? h('div', { class: 'hint' }, 'The bits of cloth that touch that part hold on to it and go wherever it goes, like a cape on a character.') : null,
      rangeRow('Stiffness', { min: 0, max: 100, step: 1, value: ph.stiff, onInput: set('stiff') }),
      rangeRow('Weight', { min: 5, max: 100, step: 1, value: ph.weight, onInput: set('weight') }),
      rangeRow('Wind', { min: 0, max: 100, step: 1, value: ph.wind, onInput: set('wind') }),
      rangeRow('Wind from', { min: 0, max: 359, step: 1, value: ph.windDir, onInput: set('windDir') }),
      row('', h('button', { class: 'btn sm' + (ph.hits !== false ? ' pri' : ''), onclick: () => { ph.hits = ph.hits === false; s3Render(); s3Save(); s3Panel(); } }, ph.hits !== false ? 'Lands on other parts: on' : 'Lands on other parts: off')),
      h('div', { class: 'hint' }, 'In 3D Model you see it after it settles. In 3D Animate it starts flat at the start and moves with the animation: key the parts it hangs from or lands on and it follows.')].filter(Boolean)));
  } else {
    b.append(grp('Water', [
      rangeRow('Calm waves', { min: 0, max: 100, step: 1, value: ph.waves, onInput: set('waves') }),
      rangeRow('Splashes', { min: 0, max: 100, step: 1, value: ph.splash, onInput: set('splash') }),
      rangeRow('Ripple speed', { min: 0, max: 100, step: 1, value: ph.speed, onInput: set('speed') }),
      rangeRow('Ripples fade', { min: 0, max: 100, step: 1, value: ph.calm, onInput: set('calm') }),
      h('div', { class: 'hint' }, 'Animate a part moving into or across the water to make ripples and wakes. More Points in the Water settings make finer ripples.')]));
  }
})(s3PObj);
