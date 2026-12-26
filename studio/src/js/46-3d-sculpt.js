/* ================= Studio Prism 3D: sculpting ================= */
/* Turn on Sculpt, then drag on the picked model to push, pull, smooth and carve it like clay.
   Drag off the model to look around, two fingers to zoom. Works on any mesh in 3D Model. */
const SC_BRUSHES = [
  ['draw', 'Draw', 'Builds up a soft ridge where you drag.'],
  ['clay', 'Clay', 'Lays on flat strips of clay, like adding clay with a thumb.'],
  ['inflate', 'Inflate', 'Puffs the surface out in every direction.'],
  ['smooth', 'Smooth', 'Evens out bumps and rough spots.'],
  ['grab', 'Grab', 'Grabs a piece of the model and pulls it where you drag.'],
  ['nudge', 'Nudge', 'Pushes the surface along the way you drag.'],
  ['flatten', 'Flatten', 'Presses the surface flat.'],
  ['scrape', 'Scrape', 'Shaves off the high spots, leaves the low ones.'],
  ['pinch', 'Pinch', 'Pulls the surface together into a sharp edge.'],
  ['crease', 'Crease', 'Cuts a sharp groove, for lines, folds and wrinkles.']
];
const SC = Object.assign({ on: false, brush: 'draw', size: 70, str: 50, dig: false, sym: [true, false, false], front: true }, (() => { try { return JSON.parse(localStorage.getItem('studio-sculpt') || '{}'); } catch (e) { return {}; } })());
SC.on = false; SC.cur = null; SC.stroke = null; SC.D = null; SC.ptrs = new Set();
const SC_MAXTRI = 400000;
function scPrefs() { try { localStorage.setItem('studio-sculpt', JSON.stringify({ brush: SC.brush, size: SC.size, str: SC.str, dig: SC.dig, sym: SC.sym, front: SC.front })); } catch (e) { } }
function scCanSculpt(o) { return !!(o && M3 && !(typeof s3IsHelper === 'function' && s3IsHelper(o)) && !o.phys && !o.skin); }
function scActive(o) { return !!(SC.on && S3.on && S3.mode === 'model' && o && o.id === S3.sel && s3Style() === 'normal' && scCanSculpt(o)); }

/* ---------- the sculpt mesh: one point per spot, with neighbour lists ---------- */
function scWeld(M) {
  const key = new Map(), v = [], map = new Int32Array(M.v.length);
  M.v.forEach((p, i) => { const k = Math.round(p[0] * 1e5) + ',' + Math.round(p[1] * 1e5) + ',' + Math.round(p[2] * 1e5); let j = key.get(k); if (j == null) { j = v.length; key.set(k, j); v.push([p[0], p[1], p[2]]); } map[i] = j; });
  const t = []; for (const tr of M.t) { const a = map[tr[0]], b = map[tr[1]], c = map[tr[2]]; if (a !== b && b !== c && a !== c) t.push([a, b, c]); }
  return { v, t };
}
// the sculpt data is made fresh whenever the model is rebuilt (scGeom), and reused while sculpting
function scPrep(o, force) {
  const D = SC.D, src = o.mesh || null;
  if (!force && D && D.id === o.id) return D;
  let M;
  if (src) { if (!src.w) { const W = scWeld(src); src.v = W.v; src.t = W.t; src.w = 1; } M = src; }
  else { const B = s3BaseMesh(o); M = scWeld(B); M.o = B.o; }
  const nv = M.v.length, nt = M.t.length, P = new Float32Array(nv * 3), I = new Uint32Array(nt * 3);
  M.v.forEach((p, i) => { P[i * 3] = p[0]; P[i * 3 + 1] = p[1]; P[i * 3 + 2] = p[2]; });
  M.t.forEach((t, i) => { I[i * 3] = t[0]; I[i * 3 + 1] = t[1]; I[i * 3 + 2] = t[2]; });
  // neighbours, packed: nbr[off[i] .. off[i+1]]
  const cnt = new Int32Array(nv + 1); for (let k = 0; k < I.length; k++) cnt[I[k] + 1] += 2;
  for (let i = 0; i < nv; i++) cnt[i + 1] += cnt[i];
  const fill = cnt.slice(0, nv), nbr = new Int32Array(cnt[nv]);
  for (let k = 0; k < I.length; k += 3) { const a = I[k], b = I[k + 1], c = I[k + 2]; nbr[fill[a]++] = b; nbr[fill[a]++] = c; nbr[fill[b]++] = a; nbr[fill[b]++] = c; nbr[fill[c]++] = a; nbr[fill[c]++] = b; }
  SC.D = { id: o.id, nv, nt, P, I, off: cnt, nbr, base: M };
  return SC.D;
}
function scGeom(o) {
  const D = scPrep(o, true), g = new THREE.BufferGeometry(), pa = new THREE.BufferAttribute(D.P, 3);
  pa.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', pa); g.setIndex(new THREE.BufferAttribute(D.I, 1));
  g.computeVertexNormals(); g.attributes.normal.setUsage(THREE.DynamicDrawUsage);
  // box projection for textures, picked by each point's normal
  const N = g.attributes.normal.array, uv = new Float32Array(D.nv * 2);
  for (let i = 0; i < D.nv; i++) { const x = Math.abs(N[i * 3]), y = Math.abs(N[i * 3 + 1]), z = Math.abs(N[i * 3 + 2]), p = i * 3; let s, t; if (x > y && x > z) { s = D.P[p + 2]; t = D.P[p + 1]; } else if (y > z) { s = D.P[p]; t = D.P[p + 2]; } else { s = D.P[p]; t = D.P[p + 1]; } uv[i * 2] = s + .5; uv[i * 2 + 1] = t + .5; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
s3Geom = (orig => function (o) { return scActive(o) ? scGeom(o) : orig.apply(this, arguments); })(s3Geom);
s3Flat = (orig => function (o) { return scActive(o) ? false : orig.apply(this, arguments); })(s3Flat);
// the picked model swaps to the sculpt mesh when Sculpt is on, and back when it is off or another one is picked
function scSync() {
  const so = s3SelObj(), want = scActive(so) ? so.id : null;
  if (want === SC.cur) return;
  const prev = SC.cur; SC.cur = want;
  if (prev) { const po = s3ObjById(prev); if (po) s3Build(po); }
  if (want) s3Build(so);
  if (!want && SC.ring) SC.ring.visible = false;
  s3Render();
}
// keep the undo list from eating all the memory when meshes get big
function scTrimUndo() { let tot = 0; for (const s of S3.undo) tot += s.length; while (S3.undo.length > 1 && tot > 60e6) tot -= S3.undo.shift().length; }
s3Snap = (orig => function () { const r = orig.apply(this, arguments); scTrimUndo(); return r; })(s3Snap);
s3Commit = (orig => function () { const r = orig.apply(this, arguments); scTrimUndo(); return r; })(s3Commit);

/* ---------- brush ring ---------- */
function scRing() {
  if (SC.ring) return SC.ring;
  const g = new THREE.RingGeometry(.93, 1, 64), m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85, depthTest: false, side: THREE.DoubleSide });
  const dot = new THREE.Mesh(new THREE.CircleGeometry(.045, 16), m);
  SC.ring = new THREE.Mesh(g, m); SC.ring.add(dot); SC.ring.renderOrder = 11; dot.renderOrder = 11; SC.ring.visible = false; SC.ring.name = '~sculptRing';
  S3T.sc.add(SC.ring); return SC.ring;
}
function scShowRing(hit, rW) {
  const r = scRing(); if (!hit) { r.visible = false; return; }
  const n = hit.wn; r.position.copy(hit.point).addScaledVector(n, rW * .01);
  r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); r.scale.setScalar(rW); r.visible = true;
  r.material.color.setHex(SC.dig ? 0xff8f6b : 0xffffff);
}
s3Draw = (orig => function () { if (SC.ring && S3.rendering) { const v = SC.ring.visible; SC.ring.visible = false; orig.apply(this, arguments); SC.ring.visible = v; return; } return orig.apply(this, arguments); })(s3Draw);

/* ---------- hits and sizes ---------- */
function scHit(e, o) {
  const me = S3T.meshes.get(o.id); if (!me) return null;
  me.updateMatrixWorld(); const rc = s3Ray(e), hs = rc.intersectObject(me, false); if (!hs.length) return null;
  const h0 = hs[0], nm = new THREE.Matrix3().getNormalMatrix(me.matrixWorld);
  h0.ln = h0.face ? [h0.face.normal.x, h0.face.normal.y, h0.face.normal.z] : [0, 1, 0];
  h0.wn = new THREE.Vector3(...h0.ln).applyMatrix3(nm).normalize();
  return h0;
}
// brush size is in screen pixels, turned into a size on the model at that distance
function scWorldR(point) { const r = S3.cv.getBoundingClientRect(), d = S3T.cam.position.distanceTo(point); return SC.size / 2 * (2 * d * Math.tan(S3T.cam.fov * Math.PI / 360)) / Math.max(1, r.height); }
function scAvgScale(me) { const s = me.scale; return (Math.abs(s.x) + Math.abs(s.y) + Math.abs(s.z)) / 3 || 1; }

/* ---------- the brushes ---------- */
// points inside the brush: list of [index, weight]
function scGather(D, c, rl, an, N) {
  const P = D.P, r2 = rl * rl, out = [], W = [];
  for (let i = 0, n = D.nv; i < n; i++) {
    const p = i * 3, dx = P[p] - c[0]; if (dx > rl || dx < -rl) continue; const dy = P[p + 1] - c[1]; if (dy > rl || dy < -rl) continue; const dz = P[p + 2] - c[2]; if (dz > rl || dz < -rl) continue;
    const d2 = dx * dx + dy * dy + dz * dz; if (d2 > r2) continue;
    if (SC.front && an && N && N[p] * an[0] + N[p + 1] * an[1] + N[p + 2] * an[2] < -.1) continue;
    const f = 1 - Math.sqrt(d2) / rl; out.push(i); W.push(f * f * (3 - 2 * f));
  }
  return { idx: out, w: W };
}
// average spot and facing of the points under the brush
function scArea(D, G, N) {
  const P = D.P, c = [0, 0, 0], n = [0, 0, 0]; let ws = 0;
  for (let k = 0; k < G.idx.length; k++) { const p = G.idx[k] * 3, w = G.w[k]; ws += w; c[0] += P[p] * w; c[1] += P[p + 1] * w; c[2] += P[p + 2] * w; n[0] += N[p] * w; n[1] += N[p + 1] * w; n[2] += N[p + 2] * w; }
  if (ws > 0) { c[0] /= ws; c[1] /= ws; c[2] /= ws; } const l = Math.hypot(n[0], n[1], n[2]) || 1; return { c, n: [n[0] / l, n[1] / l, n[2] / l] };
}
function scDab(D, N, c, hn, rl, move) {
  const G = scGather(D, c, rl, hn, N); if (!G.idx.length) return;
  const P = D.P, b = SC.brush, sg = SC.dig ? -1 : 1, s = Math.pow(SC.str / 100, 1.4), A = scArea(D, G, N), an = A.n;
  if (b === 'smooth') {
    const tmp = new Float32Array(G.idx.length * 3);
    for (let k = 0; k < G.idx.length; k++) { const i = G.idx[k], a = D.off[i], e = D.off[i + 1]; let x = 0, y = 0, z = 0; for (let j = a; j < e; j++) { const q = D.nbr[j] * 3; x += P[q]; y += P[q + 1]; z += P[q + 2]; } const m = Math.max(1, e - a), p = i * 3, f = G.w[k] * Math.min(1, s * 1.2 + .1); tmp[k * 3] = P[p] + (x / m - P[p]) * f; tmp[k * 3 + 1] = P[p + 1] + (y / m - P[p + 1]) * f; tmp[k * 3 + 2] = P[p + 2] + (z / m - P[p + 2]) * f; }
    for (let k = 0; k < G.idx.length; k++) { const p = G.idx[k] * 3; P[p] = tmp[k * 3]; P[p + 1] = tmp[k * 3 + 1]; P[p + 2] = tmp[k * 3 + 2]; }
    return;
  }
  const h = rl * .12 * s;
  for (let k = 0; k < G.idx.length; k++) {
    const p = G.idx[k] * 3, w = G.w[k];
    if (b === 'draw') { const d = h * w * sg; P[p] += an[0] * d; P[p + 1] += an[1] * d; P[p + 2] += an[2] * d; }
    else if (b === 'inflate') { const d = h * w * sg; P[p] += N[p] * d; P[p + 1] += N[p + 1] * d; P[p + 2] += N[p + 2] * d; }
    else if (b === 'clay') {
      // a flat plane just above the surface: points under it rise up to it
      const off = rl * .1 * sg, dist = (P[p] - A.c[0] - an[0] * off) * an[0] + (P[p + 1] - A.c[1] - an[1] * off) * an[1] + (P[p + 2] - A.c[2] - an[2] * off) * an[2];
      if (sg > 0 ? dist < 0 : dist > 0) { const d = -dist * w * Math.min(1, s * 1.4); P[p] += an[0] * d; P[p + 1] += an[1] * d; P[p + 2] += an[2] * d; }
    }
    else if (b === 'flatten' || b === 'scrape') {
      const dist = (P[p] - A.c[0]) * an[0] + (P[p + 1] - A.c[1]) * an[1] + (P[p + 2] - A.c[2]) * an[2];
      if (b === 'scrape' && (sg > 0 ? dist < 0 : dist > 0)) continue;
      const d = -dist * w * Math.min(1, s * 1.2); P[p] += an[0] * d; P[p + 1] += an[1] * d; P[p + 2] += an[2] * d;
    }
    else if (b === 'pinch' || b === 'crease') {
      let tx = c[0] - P[p], ty = c[1] - P[p + 1], tz = c[2] - P[p + 2]; const dn = tx * an[0] + ty * an[1] + tz * an[2]; tx -= an[0] * dn; ty -= an[1] * dn; tz -= an[2] * dn;
      const f = w * s * (b === 'pinch' ? .3 * sg : .22); P[p] += tx * f; P[p + 1] += ty * f; P[p + 2] += tz * f;
      if (b === 'crease') { const d = -h * .7 * w * sg; P[p] += an[0] * d; P[p + 1] += an[1] * d; P[p + 2] += an[2] * d; }
    }
    else if (b === 'nudge' && move) { const f = w * Math.min(1, s * 1.5); P[p] += move[0] * f; P[p + 1] += move[1] * f; P[p + 2] += move[2] * f; }
  }
}
// the sign flips for every mirror copy that Mirror asks for (in the model's own space)
function scMirrors() {
  let out = [[1, 1, 1]];
  for (let a = 0; a < 3; a++) if (SC.sym[a]) out = out.concat(out.map(q => { const m = q.slice(); m[a] = -1; return m; }));
  return out;
}
const scFlip = (v, f) => [v[0] * f[0], v[1] * f[1], v[2] * f[2]];
function scRefresh(me, full) {
  const g = me.geometry; g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.attributes.normal.needsUpdate = true;
  g.boundingSphere = null; g.boundingBox = null; if (full) g.computeBoundingSphere();
  s3Render();
}

/* ---------- strokes ---------- */
function scLocal(me, wp) { return wp.clone().applyMatrix4(new THREE.Matrix4().copy(me.matrixWorld).invert()); }
function scBegin(e, o, hit) {
  const me = S3T.meshes.get(o.id), D = scPrep(o);
  s3Snap();
  if (!o.mesh) o.mesh = { v: D.base.v, t: D.base.t, o: D.base.o, w: 1 };
  const rW = scWorldR(hit.point), rl = rW / scAvgScale(me), c = scLocal(me, hit.point), n = hit.ln;
  const st = SC.stroke = { pid: e.pointerId, o, me, D, start: D.P.slice(), x: e.clientX, y: e.clientY, rW, rl, lastC: [c.x, c.y, c.z], hitW: hit.point.clone(), changed: false };
  if (SC.brush === 'grab') {
    const N = me.geometry.attributes.normal.array, base = [c.x, c.y, c.z];
    st.grab = scMirrors().map(f => ({ f, G: scGather(D, scFlip(base, f), rl, scFlip(n, f), N) }));
    st.camN = new THREE.Vector3(); S3T.cam.getWorldDirection(st.camN);
    st.base = base;
  } else scApply(st, [c.x, c.y, c.z], n, null);
  scShowRing(hit, rW); scRefresh(me);
}
function scApply(st, c, n, move) {
  const N = st.me.geometry.attributes.normal.array;
  for (const f of scMirrors()) scDab(st.D, N, scFlip(c, f), scFlip(n, f), st.rl, move ? scFlip(move, f) : null);
  st.changed = true;
}
function scMove(e) {
  const st = SC.stroke, me = st.me; me.updateMatrixWorld();
  if (st.grab) {
    const q = s3PlaneHit(e, st.camN, st.hitW); if (!q) return;
    const a = scLocal(me, st.hitW), b = scLocal(me, q), dl = [b.x - a.x, b.y - a.y, b.z - a.z], P = st.D.P, S = st.start;
    // start from where the stroke began, then add the pull
    for (const g of st.grab) for (const i of g.G.idx) { const p = i * 3; P[p] = S[p]; P[p + 1] = S[p + 1]; P[p + 2] = S[p + 2]; }
    for (const g of st.grab) { const d = scFlip(dl, g.f); for (let k = 0; k < g.G.idx.length; k++) { const p = g.G.idx[k] * 3, w = g.G.w[k]; P[p] += d[0] * w; P[p + 1] += d[1] * w; P[p + 2] += d[2] * w; } }
    st.changed = true; scRing().visible = false; scRefresh(me); return;
  }
  // dabs along the drag, spaced by a part of the brush size
  const dx = e.clientX - st.x, dy = e.clientY - st.y, dist = Math.hypot(dx, dy), step = Math.max(3, SC.size * .18);
  if (dist < step) return;
  const n = Math.min(6, Math.floor(dist / step)); let last = null;
  for (let k = 1; k <= n; k++) {
    const f = k / n, ev = { clientX: st.x + dx * f, clientY: st.y + dy * f }, hit = scHit(ev, st.o); if (!hit) continue;
    const c = scLocal(me, hit.point), cc = [c.x, c.y, c.z];
    st.rW = scWorldR(hit.point); st.rl = st.rW / scAvgScale(me);
    const mv = [cc[0] - st.lastC[0], cc[1] - st.lastC[1], cc[2] - st.lastC[2]];
    scApply(st, cc, hit.ln, SC.brush === 'nudge' ? mv : null); st.lastC = cc; last = hit;
  }
  st.x = e.clientX; st.y = e.clientY;
  if (last) scShowRing(last, st.rW);
  scRefresh(me);
}
function scEnd(cancel) {
  const st = SC.stroke; if (!st) return; SC.stroke = null;
  const D = st.D, o = st.o;
  if (cancel || !st.changed) { D.P.set(st.start); S3.undo.pop(); s3UndoUI(); scRefresh(st.me, true); return; }
  // write the new spots back into the saved model (rounded, so saves and undo stay small)
  const P = D.P, v = new Array(D.nv); for (let i = 0; i < D.nv; i++) { const p = i * 3; v[i] = [Math.round(P[p] * 1e5) / 1e5, Math.round(P[p + 1] * 1e5) / 1e5, Math.round(P[p + 2] * 1e5) / 1e5]; }
  o.mesh.v = v; D.base = o.mesh;
  scRefresh(st.me, true); s3Save(); if (S3TAB === 'tools' || SC.tab) s3Panel();
  if (SC.ptrs.size === 0 && !SC.hover) scRing().visible = false;
}
function scBind(stage) {
  stage.addEventListener('pointerdown', e => {
    if (e.target !== S3.cv) return; SC.ptrs.add(e.pointerId);
    if (SC.stroke) { scEnd(true); return; } // a second finger: undo the dab, let it zoom
    if (!SC.on || SC.ptrs.size > 1) return;
    const o = s3SelObj(); if (!scActive(o)) return;
    const hit = scHit(e, o); if (!hit) return;
    e.stopImmediatePropagation(); e.preventDefault(); S3.cv.setPointerCapture(e.pointerId);
    scBegin(e, o, hit);
  }, true);
  stage.addEventListener('pointermove', e => {
    if (SC.stroke && e.pointerId === SC.stroke.pid) { e.stopImmediatePropagation(); scMove(e); return; }
    if (!SC.on || e.pointerType !== 'mouse' || SC.ptrs.size || e.target !== S3.cv) return;
    if (SC.hoverRaf) { SC.hoverE = e; return; } SC.hoverE = e;
    SC.hoverRaf = requestAnimationFrame(() => { SC.hoverRaf = 0; const o = s3SelObj(), ev = SC.hoverE; const hit = scActive(o) ? scHit(ev, o) : null; SC.hover = !!hit; scShowRing(hit, hit ? scWorldR(hit.point) : 0); s3Render(); });
  }, true);
  const up = e => { SC.ptrs.delete(e.pointerId); if (SC.stroke && e.pointerId === SC.stroke.pid) { e.stopImmediatePropagation(); scEnd(false); } };
  stage.addEventListener('pointerup', up, true); stage.addEventListener('pointercancel', up, true);
  stage.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && SC.ring && !SC.stroke) { SC.hover = false; SC.ring.visible = false; s3Render(); } });
}

/* ---------- whole-model actions ---------- */
function scSelMeshOrToast() { const o = s3SelObj(); if (!o) { toast('Pick a model first'); return null; } if (!scCanSculpt(o)) { toast('Lights, particles, cloth, water and skinned models can\'t be sculpted'); return null; } return o; }
function scAddDetail() {
  const o = scSelMeshOrToast(); if (!o) return;
  const D = scPrep(o); if (D.nt * 4 > SC_MAXTRI) { toast('This model already has as much detail as it can take'); return; }
  s3Snap(); const W = o.mesh && o.mesh.w ? o.mesh : (() => { const B = D.base; return { v: B.v, t: B.t, o: B.o }; })();
  const S = M3.subdivide({ v: W.v, t: W.t }); o.mesh = { v: S.v, t: S.t, o: W.o, w: 1 };
  s3Build(o); s3Render(); s3Save(); s3Panel(); scBar();
}
function scSmoothAll() {
  const o = scSelMeshOrToast(); if (!o) return;
  s3Snap(); const D = scPrep(o); if (!o.mesh) o.mesh = { v: D.base.v, t: D.base.t, o: D.base.o, w: 1 };
  const P = D.P, T = new Float32Array(P.length);
  for (let i = 0; i < D.nv; i++) { const a = D.off[i], e = D.off[i + 1], m = Math.max(1, e - a); let x = 0, y = 0, z = 0; for (let j = a; j < e; j++) { const q = D.nbr[j] * 3; x += P[q]; y += P[q + 1]; z += P[q + 2]; } const p = i * 3; T[p] = P[p] + (x / m - P[p]) * .5; T[p + 1] = P[p + 1] + (y / m - P[p + 1]) * .5; T[p + 2] = P[p + 2] + (z / m - P[p + 2]) * .5; }
  o.mesh.v = Array.from({ length: D.nv }, (_, i) => [T[i * 3], T[i * 3 + 1], T[i * 3 + 2]]);
  s3Build(o); s3Render(); s3Save();
}
function scClayBall() {
  s3Snap(); const o = s3Obj('Icosphere', { Detail: 4 }); const c = S3.scene.cam;
  const M = M3.SHAPES.Icosphere.make({ Detail: 4 }), S = M3.subdivide(M); S.v = S.v.map(p => { const l = Math.hypot(...p) || 1; return p.map(x => x / l * .5); });
  o.mesh = { v: S.v, t: S.t, w: 1 }; o.name = 'Clay ball'; o.pos = [c.tx, 1, c.tz]; o.scl = [1.6, 1.6, 1.6];
  Object.assign(o.mat, { color: '#b9876a', rough: 78, metal: 0 });
  S3.scene.objs.push(o); S3.sel = o.id; s3Build(o); s3Save(); s3Panel(); s3Render(); s3TL();
}

/* ---------- controls ---------- */
function scSet(k, v) { SC[k] = v; scPrefs(); scBar(); if (SC.tab) s3Panel(); }
function scToggle(on) {
  SC.on = on;
  if (on) { S3.pts = false; SC.prevTool = S3.tool; S3.tool = 'orbit'; if (!s3SelObj()) toast('Pick a model to sculpt'); }
  else { if (SC.prevTool && S3.tool === 'orbit') S3.tool = SC.prevTool; if (SC.tab) { SC.tab = false; S3TAB = 'tools'; } if (SC.ring) SC.ring.visible = false; }
  s3ToolBar(); scBar(); s3Panel(); scSync();
  // on a phone the side panel covers the model, so it only gets the Sculpt tab ready without opening it
  if (on && s3SelObj() && scCanSculpt(s3SelObj())) { if (getComputedStyle(S3.side).position === 'fixed') { SC.tab = true; s3Panel(); } else s3Tab('sculpt'); }
}
function scBar() {
  if (!S3.stage) return; let bar = $('.s3sculpt', S3.stage);
  if (!bar) { bar = h('div', { class: 's3sculpt' }); S3.stage.append(bar); }
  bar.style.display = SC.on && S3.mode === 'model' ? '' : 'none'; if (!SC.on) return; bar.innerHTML = '';
  const br = h('div', { class: 's3seg s3brushes' }); for (const [id, l, tip] of SC_BRUSHES) br.append(h('button', { class: id === SC.brush ? 'on' : '', title: tip, onclick: () => scSet('brush', id) }, l));
  const sz = h('label', { class: 's3scr' }, h('span', null, 'Size'), slider({ min: 10, max: 300, step: 1, value: SC.size, onInput: v => { SC.size = v; scPrefs(); } }));
  const stg = h('label', { class: 's3scr' }, h('span', null, 'Strength'), slider({ min: 1, max: 100, step: 1, value: SC.str, onInput: v => { SC.str = v; scPrefs(); } }));
  bar.append(br, h('div', { class: 's3scrow' }, sz, stg,
    h('button', { class: 's3chip' + (SC.dig ? ' on' : ''), title: 'Push in instead of out', onclick: () => scSet('dig', !SC.dig) }, 'Dig in'),
    h('button', { class: 's3chip' + (SC.sym[0] ? ' on' : ''), title: 'Mirror left and right', onclick: () => { SC.sym = [!SC.sym[0], SC.sym[1], SC.sym[2]]; scSet('sym', SC.sym); } }, 'Mirror')));
  const o = s3SelObj();
  if (o && scActive(o)) { const D = scPrep(o); if (D.nt < 3000) bar.append(h('div', { class: 's3schint' }, h('span', null, 'Few points to shape here.'), h('button', { class: 'btn sm', onclick: scAddDetail }, 'Add detail'))); }
  else if (o && !scCanSculpt(o)) bar.append(h('div', { class: 's3schint' }, 'This one can\'t be sculpted.'));
}
function scPanel(b, o) {
  const g = h('div', { class: 's3grid s3bgrid' }); for (const [id, l, tip] of SC_BRUSHES) g.append(h('button', { class: 's3add' + (id === SC.brush ? ' on' : ''), title: tip, onclick: () => scSet('brush', id) }, h('b', null, l), h('small', null, tip)));
  b.append(grp('Brush', [g]));
  b.append(grp('Brush settings', [
    rangeRow('Size', { min: 10, max: 300, step: 1, value: SC.size, suf: 'px', onInput: (v, f) => { SC.size = v; scPrefs(); if (f) scBar(); } }),
    rangeRow('Strength', { min: 1, max: 100, step: 1, value: SC.str, suf: '%', onInput: (v, f) => { SC.str = v; scPrefs(); if (f) scBar(); } }),
    row('', checkBox('Dig in (push in instead of out)', SC.dig, v => { SC.dig = v; scPrefs(); scBar(); })),
    row('', checkBox('Only the side facing you', SC.front, v => { SC.front = v; scPrefs(); }))]));
  b.append(grp('Mirror', [h('div', { class: 'brow' }, ...['Left-right', 'Up-down', 'Front-back'].map((l, a) => checkBox(l, SC.sym[a], v => { SC.sym = SC.sym.slice(); SC.sym[a] = v; scPrefs(); scBar(); })))]));
  const D = scActive(o) ? scPrep(o) : null;
  b.append(grp('Model', [
    h('div', { class: 'brow' }, h('button', { class: 'btn sm', onclick: scAddDetail }, 'Add detail'), h('button', { class: 'btn sm', onclick: scSmoothAll }, 'Smooth all'), h('button', { class: 'btn sm', onclick: scClayBall }, 'New clay ball')),
    D ? h('div', { class: 'note' }, D.nt.toLocaleString() + ' triangles. Add detail makes 4 times as many, for finer shapes.') : null]));
  b.append(h('div', { class: 'hint' }, 'Drag on the model to sculpt. Drag beside it to look around, two fingers to zoom. Undo takes back a whole stroke.'));
}

/* ---------- hook into the 3D screen ---------- */
s3BuildUI = (orig => function () { const r = orig.apply(this, arguments); scBind(S3.stage); scBar(); return r; })(s3BuildUI);
s3ToolBar = (orig => function () {
  orig.apply(this, arguments);
  // Points and Sculpt don't mix: Points turned on turns Sculpt off
  if (SC.on && (S3.pts || S3.mode !== 'model' || s3Style() !== 'normal')) { SC.on = false; if (SC.prevTool && S3.tool === 'orbit') S3.tool = SC.prevTool; SC.tab = false; orig.apply(this, arguments); scBar(); scSync(); if (S3.side) s3Panel(); }
  if (S3.mode !== 'model' || s3Style() !== 'normal') return;
  const tb = $('.s3tools', S3.root); if (!tb) return;
  tb.append(h('button', { class: 's3chip' + (SC.on ? ' on' : ''), title: 'Shape the model like clay', onclick: () => scToggle(!SC.on) }, 'Sculpt'));
})(s3ToolBar);
s3Tab = (orig => function (t) { SC.tab = t === 'sculpt' && SC.on; return orig.apply(this, arguments); })(s3Tab);
s3Panel = (orig => function () {
  orig.apply(this, arguments); if (!S3.side) return;
  const o = s3SelObj();
  if (SC.on && S3.mode === 'model') {
    const tabs = $('.s3tabs', S3.side), x = $('.s3x', tabs), tb = h('button', { class: SC.tab ? 'on' : '', onclick: () => s3Tab('sculpt') }, 'Sculpt');
    tabs.insertBefore(tb, x);
    if (SC.tab) { [...tabs.children].forEach(c => c !== tb && c !== x && c.classList.remove('on')); const b = $('.s3body', S3.side); b.innerHTML = ''; scPanel(b, o); }
  } else SC.tab = false;
  scSync(); scBar();
})(s3Panel);
open3D = (orig => async function () { const r = await orig.apply(this, arguments); scBar(); scSync(); return r; })(open3D);
