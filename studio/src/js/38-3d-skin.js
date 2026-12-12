/* ================= Nautic Studio: smooth skin (one mesh that bends over joints) ================= */
/* build a character from joint parts (the "bones"), put one smooth body mesh over them and tap Bend with the
   joints: from then on every point of the body follows the nearby joints, blended softly where two meet, so
   elbows and knees bend in a smooth curve instead of two hard pieces. */

// passes that change meshes right before every picture is drawn (physics first, then skins)
const S3_POST = [];
s3InitGL = (orig => function () {
  const r = orig.apply(this, arguments), R = S3T.R, render = R.render.bind(R);
  R.render = function (sc, cam) { if (sc === S3T.sc && S3.scene) for (const f of S3_POST) { try { f(); } catch (e) { console.error(e); } } return render(sc, cam); };
  return r;
})(s3InitGL);
s3ApplyTime = (orig => function (t) { if (!S3._simming) S3._lastT = t; return orig.apply(this, arguments); })(s3ApplyTime);
s3Draw = (orig => function () { S3._lastT = S3.mode === 'anim' ? S3.t : null; return orig.apply(this, arguments); })(s3Draw);

// write new point places (one xyz per mesh point, in the part's own space) into the shown mesh
const S3_VCACHE = new WeakMap();
function s3MeshInfo(o) {
  const key = o.mesh || (o.shape + JSON.stringify(o.q)); let c = S3_VCACHE.get(o);
  if (c && c.M === key && (!o.mesh || c.nv === o.mesh.v.length)) return c;
  const M = s3BaseMesh(o);
  const adj = Array.from({ length: M.v.length }, () => []); M.t.forEach((t, ti) => t.forEach(i => adj[i].push(ti)));
  c = { M: key, nv: M.v.length, v: M.v, t: M.t, adj }; S3_VCACHE.set(o, c); return c;
}
function s3WriteVerts(o, me, L) {
  const I = s3MeshInfo(o), pos = me.geometry.attributes.position, nor = me.geometry.attributes.normal; if (!pos || pos.count !== I.t.length * 3) return;
  const pa = pos.array, na = nor.array, fn = new Float32Array(I.t.length * 3);
  I.t.forEach(([a, b, c], ti) => {
    const ax = L[b * 3] - L[a * 3], ay = L[b * 3 + 1] - L[a * 3 + 1], az = L[b * 3 + 2] - L[a * 3 + 2], bx = L[c * 3] - L[a * 3], by = L[c * 3 + 1] - L[a * 3 + 1], bz = L[c * 3 + 2] - L[a * 3 + 2];
    let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = Math.hypot(x, y, z) || 1; fn[ti * 3] = x / l; fn[ti * 3 + 1] = y / l; fn[ti * 3 + 2] = z / l;
  });
  const flat = s3Flat(o), cosT = .64; let k = 0;
  I.t.forEach((tri, ti) => tri.forEach(i => {
    pa[k] = L[i * 3]; pa[k + 1] = L[i * 3 + 1]; pa[k + 2] = L[i * 3 + 2];
    let x = fn[ti * 3], y = fn[ti * 3 + 1], z = fn[ti * 3 + 2];
    if (!flat) { let sx = 0, sy = 0, sz = 0; for (const tj of I.adj[i]) { const gx = fn[tj * 3], gy = fn[tj * 3 + 1], gz = fn[tj * 3 + 2]; if (gx * x + gy * y + gz * z >= cosT) { sx += gx; sy += gy; sz += gz; } } const l = Math.hypot(sx, sy, sz) || 1; x = sx / l; y = sy / l; z = sz / l; }
    na[k] = x; na[k + 1] = y; na[k + 2] = z; k += 3;
  }));
  pos.needsUpdate = nor.needsUpdate = true; me.geometry.computeBoundingSphere(); me.geometry.computeBoundingBox(); me.frustumCulled = false;
}

/* ---------- skin ---------- */
const s3M4 = a => new THREE.Matrix4().fromArray(a);
function s3JointMat(b) { // a part's joint frame as it is shown right now (place + turn, at its joint point)
  const me = S3T.meshes.get(b.id); if (!me) return null; const piv = b.piv || [0, 0, 0];
  return new THREE.Matrix4().compose(me.position, me.quaternion, new THREE.Vector3(1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(piv[0], piv[1], piv[2]));
}
function s3BoneCandidates(o) { return S3.scene.objs.filter(x => x !== o && !s3IsHelper(x) && !(x.skin && x.skin.on) && (s3HasJoint(x) || s3Kids(x).length)); }
function s3SkinBind(o) {
  const bones = s3BoneCandidates(o); if (!bones.length) { toast('First build joint parts: attach parts to each other in Joint (for posing)'); return; }
  s3Snap(); s3Draw(); const me = S3T.meshes.get(o.id); me.updateMatrixWorld();
  const sk = { on: true, bones: [], rest: {}, seg: {}, me: me.matrixWorld.toArray(), smooth: (o.skin && o.skin.smooth) || 35 };
  for (const b of bones) {
    const bm = S3T.meshes.get(b.id); if (!bm) continue; bm.updateMatrixWorld(); const F = s3JointMat(b); if (!F) continue;
    if (!bm.geometry.boundingBox) bm.geometry.computeBoundingBox(); const C = bm.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(bm.matrixWorld), A = new THREE.Vector3().setFromMatrixPosition(F);
    const B = C.distanceTo(A) > 1e-3 ? C.clone().multiplyScalar(2).sub(A) : A.clone();
    sk.bones.push(b.id); sk.rest[b.id] = F.toArray(); sk.seg[b.id] = [A.x, A.y, A.z, B.x, B.y, B.z];
  }
  o.skin = sk; s3Save(); s3Render(); s3Panel(); toast('The mesh now bends with ' + sk.bones.length + ' joint parts');
}
function s3SkinOff(o) { s3Snap(); o.skin = null; s3Build(o); s3Save(); s3Render(); s3Panel(); }
const S3_SKINW = new WeakMap();
function s3SkinWeights(o) {
  const sk = o.skin, I = s3MeshInfo(o), key = I.M, c = S3_SKINW.get(o), sig = sk.smooth + '|' + sk.bones.join(',') + '|' + sk.me.join(',');
  if (c && c.M === key && c.sig === sig) return c;
  const Mr = s3M4(sk.me), segs = sk.bones.map(id => sk.seg[id]), n = I.v.length, NB = Math.min(4, segs.length), idx = new Int16Array(n * NB), w = new Float32Array(n * NB), rest = new Float32Array(n * 3), p = new THREE.Vector3();
  const lens = segs.map(s => Math.hypot(s[3] - s[0], s[4] - s[1], s[5] - s[2])), avg = Math.max(.05, lens.reduce((a, b) => a + b, 0) / lens.length), soft = Math.max(.004, sk.smooth / 100 * avg * .6);
  for (let i = 0; i < n; i++) {
    p.set(...I.v[i]).applyMatrix4(Mr); rest[i * 3] = p.x; rest[i * 3 + 1] = p.y; rest[i * 3 + 2] = p.z;
    const d = segs.map(s => { const ux = s[3] - s[0], uy = s[4] - s[1], uz = s[5] - s[2], ll = ux * ux + uy * uy + uz * uz; let f = ll > 1e-9 ? ((p.x - s[0]) * ux + (p.y - s[1]) * uy + (p.z - s[2]) * uz) / ll : 0; f = clamp(f, 0, 1); return Math.hypot(p.x - s[0] - ux * f, p.y - s[1] - uy * f, p.z - s[2] - uz * f); });
    const order = d.map((v, k) => k).sort((a, b) => d[a] - d[b]).slice(0, NB), dm = d[order[0]]; let sum = 0;
    order.forEach((b, k) => { const ww = Math.exp(-(d[b] - dm) / soft); idx[i * NB + k] = b; w[i * NB + k] = ww; sum += ww; });
    for (let k = 0; k < NB; k++) w[i * NB + k] /= sum;
  }
  const out = { M: key, sig, idx, w, rest, NB }; S3_SKINW.set(o, out); return out;
}
function s3SkinPass() {
  for (const o of S3.scene.objs) {
    if (!o.skin || !o.skin.on || o.vis === false) continue; const me = S3T.meshes.get(o.id); if (!me) continue;
    const sk = o.skin, W = s3SkinWeights(o), mats = sk.bones.map(id => { const b = s3ObjById(id), F = b && s3JointMat(b); return F ? F.multiply(s3M4(sk.rest[id]).invert()).elements : new THREE.Matrix4().elements; });
    me.updateMatrixWorld(); const inv = me.matrixWorld.clone().invert().elements, n = W.rest.length / 3, L = new Float32Array(n * 3), NB = W.NB;
    for (let i = 0; i < n; i++) {
      const x = W.rest[i * 3], y = W.rest[i * 3 + 1], z = W.rest[i * 3 + 2]; let X = 0, Y = 0, Z = 0;
      for (let k = 0; k < NB; k++) { const ww = W.w[i * NB + k]; if (ww < 1e-4) continue; const e = mats[W.idx[i * NB + k]]; X += ww * (e[0] * x + e[4] * y + e[8] * z + e[12]); Y += ww * (e[1] * x + e[5] * y + e[9] * z + e[13]); Z += ww * (e[2] * x + e[6] * y + e[10] * z + e[14]); }
      L[i * 3] = inv[0] * X + inv[4] * Y + inv[8] * Z + inv[12]; L[i * 3 + 1] = inv[1] * X + inv[5] * Y + inv[9] * Z + inv[13]; L[i * 3 + 2] = inv[2] * X + inv[6] * Y + inv[10] * Z + inv[14];
    }
    s3WriteVerts(o, me, L);
  }
}
S3_POST.push(s3SkinPass);
// the shown mesh of a skin starts from its plain shape again whenever it is rebuilt
s3PObj = (orig => function (b, o) {
  orig.apply(this, arguments); if (s3IsHelper(o) || o.shape === 'Cloth' || o.shape === 'Water') return;
  const sk = o.skin && o.skin.on ? o.skin : null, rows = [];
  if (!sk) {
    const n = s3BoneCandidates(o).length;
    rows.push(h('div', { class: 'hint' }, n ? 'Put this mesh over your joint parts (a body over arms and legs, a tail over its pieces), pose it the way it rests, then tap Bend with the joints. Its points then follow the nearby joints and bend smoothly where two joints meet.' : 'No joint parts yet. Attach parts to each other in Joint (for posing) above, then come back here to put one smooth mesh over them.'));
    if (n) rows.push(h('button', { class: 'btn sm', onclick: () => s3SkinBind(o) }, 'Bend with the joints (' + n + ')'));
  } else {
    rows.push(h('div', { class: 'hint' }, 'Bends with ' + sk.bones.length + ' joint parts. Turn those parts to pose it. To move the whole thing, move the joint parts, not this mesh.'));
    rows.push(rangeRow('Smooth bends', { min: 2, max: 100, step: 1, value: sk.smooth, onInput: (v, f) => { sk.smooth = v; s3Render(); if (f) s3Save(); } }));
    const hidden = sk.bones.every(id => { const b = s3ObjById(id); return !b || b.vis === false; });
    rows.push(row('', h('button', { class: 'btn sm', onclick: () => { s3Snap(); for (const id of sk.bones) { const b = s3ObjById(id); if (b) b.vis = hidden; } s3Render(); s3Save(); s3Panel(); } }, hidden ? 'Show the joint parts' : 'Hide the joint parts'), h('button', { class: 'btn sm', onclick: () => s3SkinBind(o) }, 'Bind again'), h('button', { class: 'btn sm', onclick: () => s3SkinOff(o) }, 'Stop bending')));
  }
  b.append(grp('Smooth skin', rows));
})(s3PObj);
