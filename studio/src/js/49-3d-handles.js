/* ================= Studio Prism 3D: copy choices and Move / Turn / Size handles ================= */

/* ---------- Copy: in place, above, below, left, right, front, back ---------- */
const S3_COPY = [['place', 'In place'], ['up', 'Above'], ['down', 'Below'], ['left', 'Left'], ['right', 'Right'], ['front', 'Front'], ['back', 'Back']];
// left / right / front / back follow the camera, snapped to the nearest ground axis
function s3CopyDir(where) {
  if (where === 'up') return [0, 1, 0]; if (where === 'down') return [0, -1, 0]; if (where === 'place') return [0, 0, 0];
  const c = S3.scene.cam, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); // points from the model toward the camera
  const front = Math.abs(fx) > Math.abs(fz) ? [Math.sign(fx), 0, 0] : [0, 0, Math.sign(fz)], right = [front[2], 0, -front[0]];
  return where === 'front' ? front : where === 'back' ? front.map(v => -v) : where === 'right' ? right : right.map(v => -v);
}
function s3DupTo(where) {
  const o = s3SelObj(); if (!o) return; const me = S3T.meshes.get(o.id); if (!me) return;
  s3Snap(); const c = JSON.parse(JSON.stringify(o)); c.id = uid(); c.name = o.name.replace(/( copy)+$/, '') + ' copy';
  me.updateMatrixWorld(); const bb = new THREE.Box3().setFromObject(me), sz = bb.getSize(new THREE.Vector3()), d = s3CopyDir(where);
  c.pos = [o.pos[0] + d[0] * sz.x, o.pos[1] + d[1] * sz.y, o.pos[2] + d[2] * sz.z].map(v => Math.round(v * 1e4) / 1e4);
  // keyframes move with the copy, so an animated copy stays beside the original
  if (c.kf && c.kf.pos) for (const k of c.kf.pos) k.v = [k.v[0] + d[0] * sz.x, k.v[1] + d[1] * sz.y, k.v[2] + d[2] * sz.z];
  S3.scene.objs.push(c); s3Build(c); S3.sel = c.id; s3Save(); s3Panel(); s3Render(); s3TL();
  toast(where === 'place' ? 'Copied in the same place' : 'Copied ' + S3_COPY.find(x => x[0] === where)[1].toLowerCase());
}
function s3CopyMenu(anchor) {
  const list = h('div', { class: 'phmenu' });
  for (const [id, l] of S3_COPY) list.append(h('div', { class: 'opt', onclick: () => { closePop(); s3DupTo(id); } }, id === 'place' ? 'Copy in place' : 'Copy ' + l.toLowerCase()));
  openPop(anchor, list);
}
s3Rail = (orig => function () {
  orig.apply(this, arguments);
  const b = [...$$('.s3rail button', S3.root)].find(x => x.title === 'Copy'); if (!b) return;
  b.onclick = e => { e.stopPropagation(); s3CopyMenu(b); };
})(s3Rail);
s3PObj = (orig => function (b, o) {
  orig.apply(this, arguments);
  const row_ = h('div', { class: 's3copy' }); for (const [id, l] of S3_COPY) row_.append(h('button', { class: 'btn sm', onclick: () => s3DupTo(id) }, l));
  const g = grp('Copy', [row_]); const first = b.querySelector('.grp'); b.insertBefore(g, first || null);
})(s3PObj);

/* ---------- handles ---------- */
const S3H = { grp: null, parts: [], drag: null, hot: null };
const S3H_COL = [0xe8504a, 0x5ccf5a, 0x4a8cf0];
function s3hMat(col, pick) { return new THREE.MeshBasicMaterial({ color: col, depthTest: false, depthWrite: false, transparent: true, opacity: pick ? 0 : 1, side: THREE.DoubleSide, toneMapped: false }); }
function s3hBuild() {
  if (S3H.grp) return; const G = new THREE.Group(); G.name = '~handles'; G.renderOrder = 20; S3H.grp = G; S3T.sc.add(G);
  const axes = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)], up = new THREE.Vector3(0, 1, 0);
  const add = (mesh, kind, ax, pick) => { mesh.renderOrder = 20; mesh.userData = { kind, ax, pick, col: ax >= 0 ? S3H_COL[ax] : 0xffffff }; G.add(mesh); S3H.parts.push(mesh); return mesh; };
  for (let a = 0; a < 3; a++) {
    const q = new THREE.Quaternion().setFromUnitVectors(up, axes[a]);
    // Move: an arrow
    const sh = add(new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .78, 8), s3hMat(S3H_COL[a])), 'move', a); sh.position.copy(axes[a]).multiplyScalar(.45); sh.quaternion.copy(q);
    const tip = add(new THREE.Mesh(new THREE.ConeGeometry(.07, .2, 16), s3hMat(S3H_COL[a])), 'move', a); tip.position.copy(axes[a]).multiplyScalar(.92); tip.quaternion.copy(q);
    const pk = add(new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 1.05, 8), s3hMat(0, true)), 'move', a, true); pk.position.copy(axes[a]).multiplyScalar(.55); pk.quaternion.copy(q);
    // Size: a line with a cube
    const ss = add(new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .78, 8), s3hMat(S3H_COL[a])), 'size', a); ss.position.copy(axes[a]).multiplyScalar(.45); ss.quaternion.copy(q);
    const cb = add(new THREE.Mesh(new THREE.BoxGeometry(.13, .13, .13), s3hMat(S3H_COL[a])), 'size', a); cb.position.copy(axes[a]).multiplyScalar(.9); cb.quaternion.copy(q);
    const pk2 = add(new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 1.05, 8), s3hMat(0, true)), 'size', a, true); pk2.position.copy(axes[a]).multiplyScalar(.55); pk2.quaternion.copy(q);
    // Turn: a ring around the axis
    const rq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), axes[a]);
    const ring = add(new THREE.Mesh(new THREE.TorusGeometry(.85, .016, 8, 96), s3hMat(S3H_COL[a])), 'turn', a); ring.quaternion.copy(rq);
    const pk3 = add(new THREE.Mesh(new THREE.TorusGeometry(.85, .08, 8, 64), s3hMat(0, true)), 'turn', a, true); pk3.quaternion.copy(rq);
  }
  // middle: move on the ground (Move), even size (Size)
  add(new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 12), s3hMat(0xffffff)), 'move', -1); add(new THREE.Mesh(new THREE.SphereGeometry(.14, 12, 8), s3hMat(0, true)), 'move', -1, true);
  add(new THREE.Mesh(new THREE.BoxGeometry(.15, .15, .15), s3hMat(0xffffff)), 'size', -1); add(new THREE.Mesh(new THREE.BoxGeometry(.24, .24, .24), s3hMat(0, true)), 'size', -1, true);
}
function s3hOn() {
  const o = s3SelObj();
  return !!(o && S3.on && !S3.rendering && !S3.pts && !(typeof SC !== 'undefined' && SC.on) && ['move', 'turn', 'size'].includes(S3.tool) && S3T.meshes.get(o.id) && o.vis !== false && !o.lock);
}
function s3hPlace() {
  s3hBuild(); const on = s3hOn(); S3H.grp.visible = on; if (!on) return;
  const o = s3SelObj(), me = S3T.meshes.get(o.id); me.updateMatrixWorld();
  const p = new THREE.Vector3().setFromMatrixPosition(me.matrixWorld), d = S3T.cam.position.distanceTo(p), k = d * Math.tan(S3T.cam.fov * Math.PI / 360) * .32;
  S3H.grp.position.copy(p); S3H.grp.scale.setScalar(k);
  // Size follows the object's own turn; Move and Turn use the world
  S3H.grp.quaternion.copy(S3.tool === 'size' ? me.quaternion : new THREE.Quaternion());
  const dr = S3H.drag;
  for (const m of S3H.parts) { const u = m.userData, show = u.kind === S3.tool && (!dr || dr.ax === u.ax); m.visible = show; if (!u.pick) m.material.color.setHex(dr && dr.ax === u.ax ? 0xffd84a : S3H.hot === m ? 0xffffff : u.col); }
}
// placed inside every render, after the objects have moved for this frame
S3_POST.push(s3hPlace);
function s3hPick(e) { if (!S3H.grp || !S3H.grp.visible) return null; const rc = s3Ray(e), hs = rc.intersectObjects(S3H.parts.filter(m => m.visible && m.userData.pick), false); return hs.length ? hs[0] : null; }
// closest point along a line through the handle centre to the pointer ray; returns the distance along the line
function s3hAlong(e, origin, dir) { const ray = s3Ray(e).ray, w0 = origin.clone().sub(ray.origin), a = dir.dot(dir), b = dir.dot(ray.direction), c = ray.direction.dot(ray.direction), d = dir.dot(w0), ee = ray.direction.dot(w0), den = a * c - b * b; if (Math.abs(den) < 1e-6) return null; return (b * ee - c * d) / den; }
function s3hBind(stage) {
  stage.addEventListener('pointerdown', e => {
    if (e.target !== S3.cv || S3H.drag) return; const hit = s3hPick(e); if (!hit) return;
    e.stopImmediatePropagation(); e.preventDefault(); S3.cv.setPointerCapture(e.pointerId);
    const o = s3SelObj(), me = S3T.meshes.get(o.id), u = hit.object.userData, ctr = S3H.grp.position.clone(); s3Snap();
    const dr = S3H.drag = { pid: e.pointerId, o, kind: u.kind, ax: u.ax, ctr, pos: o.pos.slice(), rot: o.rot.slice(), scl: o.scl.slice(), q0: me.quaternion.clone(), x: e.clientX, y: e.clientY, moved: false };
    if (u.ax >= 0) { const v = new THREE.Vector3(); v.setComponent(u.ax, 1); if (u.kind === 'size') v.applyQuaternion(me.quaternion); dr.dir = v.normalize(); }
    if (u.kind === 'move' && u.ax >= 0) dr.t0 = s3hAlong(e, ctr, dr.dir);
    if (u.kind === 'move' && u.ax < 0) dr.hit0 = s3PlaneHit(e, new THREE.Vector3(0, 1, 0), ctr);
    if (u.kind === 'size' && u.ax >= 0) dr.t0 = s3hAlong(e, ctr, dr.dir);
    if (u.kind === 'turn') { dr.pl = dr.dir; const q = s3PlaneHit(e, dr.dir, ctr); dr.v0 = q ? q.clone().sub(ctr) : null; }
    s3Render();
  }, true);
  stage.addEventListener('pointermove', e => {
    const dr = S3H.drag;
    if (!dr) { if (e.pointerType === 'mouse' && e.target === S3.cv) { const hit = s3hPick(e), m = hit ? S3H.parts.find(p => !p.userData.pick && p.visible && p.userData.kind === hit.object.userData.kind && p.userData.ax === hit.object.userData.ax) : null; if (m !== S3H.hot) { S3H.hot = m; s3Render(); } } return; }
    if (e.pointerId !== dr.pid) return; e.stopImmediatePropagation();
    if (Math.hypot(e.clientX - dr.x, e.clientY - dr.y) > 3) dr.moved = true;
    const o = dr.o;
    if (dr.kind === 'move') {
      if (dr.ax >= 0) { const t = s3hAlong(e, dr.ctr, dr.dir); if (t == null || dr.t0 == null) return; let v = dr.pos[dr.ax] + (t - dr.t0); if (S3.snap) v = Math.round(v * 4) / 4; o.pos = dr.pos.slice(); o.pos[dr.ax] = v; }
      else { const q = s3PlaneHit(e, new THREE.Vector3(0, 1, 0), dr.ctr); if (!q || !dr.hit0) return; let p = [dr.pos[0] + q.x - dr.hit0.x, dr.pos[1], dr.pos[2] + q.z - dr.hit0.z]; if (S3.snap) p = p.map(v => Math.round(v * 4) / 4); o.pos = p; }
    } else if (dr.kind === 'size') {
      if (dr.ax >= 0) { const t = s3hAlong(e, dr.ctr, dr.dir); if (t == null || !dr.t0) return; let f = t / dr.t0; if (!isFinite(f)) return; f = Math.max(.02, f); let s = dr.scl[dr.ax] * f; if (S3.snap) s = Math.max(.25, Math.round(s * 4) / 4); o.scl = dr.scl.slice(); o.scl[dr.ax] = s; }
      else { const f = Math.exp((e.clientX - dr.x - (e.clientY - dr.y)) * .006); let s = dr.scl.map(v => v * f); if (S3.snap) s = s.map(v => Math.max(.25, Math.round(v * 4) / 4)); o.scl = s; }
    } else if (dr.kind === 'turn') {
      const q = s3PlaneHit(e, dr.pl, dr.ctr); if (!q || !dr.v0) return; const v1 = q.clone().sub(dr.ctr); let ang = Math.atan2(dr.v0.clone().cross(v1).dot(dr.pl), dr.v0.dot(v1));
      if (S3.snap) ang = Math.round(ang / (Math.PI / 12)) * (Math.PI / 12);
      const qn = new THREE.Quaternion().setFromAxisAngle(dr.pl, ang).multiply(dr.q0), eu = new THREE.Euler().setFromQuaternion(qn, 'XYZ');
      o.rot = [eu.x, eu.y, eu.z].map(a => Math.round(a * 180 / Math.PI * 100) / 100);
    }
    s3Render();
  }, true);
  const up = e => {
    const dr = S3H.drag; if (!dr || e.pointerId !== dr.pid) return; e.stopImmediatePropagation(); S3H.drag = null;
    if (!dr.moved) { S3.undo.pop(); s3UndoUI(); } else { if (S3.mode === 'anim') s3AutoKey(dr.o); s3Save(); s3Panel(); }
    s3Render();
  };
  stage.addEventListener('pointerup', up, true); stage.addEventListener('pointercancel', up, true);
}
s3BuildUI = (orig => function () { const r = orig.apply(this, arguments); s3hBind(S3.stage); return r; })(s3BuildUI);
