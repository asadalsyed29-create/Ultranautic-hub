/* ================= Nautic Studio: joints for posing (simple bones) ================= */
/* any part can be attached to another part and given a joint point: turning the parent part swings everything
   attached to it around its joint, so arms, legs, heads and tails can be posed and keyed in 3D Animate.
   An attached part's Place and Turn are measured from its parent's joint. */

const S3V = () => new THREE.Vector3(), S3Q = () => new THREE.Quaternion();
const s3Deg = r => new THREE.Euler(...r.map(a => a * Math.PI / 180));
function s3ValsAt(o) {
  const v = { pos: o.pos, rot: o.rot };
  if (S3.mode === 'anim' && S3._t != null) { const p = s3KfAt(o.kf.pos, S3._t), r = s3KfAt(o.kf.rot, S3._t); if (p) v.pos = p; if (r) v.rot = r; }
  return v;
}
// the joint frame of a part (place + turn, no size), parents included
function s3Frame(o, vals, depth = 0) {
  const v = vals || s3ValsAt(o), m = new THREE.Matrix4().compose(S3V().set(...v.pos), S3Q().setFromEuler(s3Deg(v.rot)), S3V().set(1, 1, 1));
  const par = o.parent && depth < 32 ? s3ObjById(o.parent) : null;
  return par ? s3Frame(par, null, depth + 1).multiply(m) : m;
}
function s3HasJoint(o) { return !!(o.parent || (o.piv && (o.piv[0] || o.piv[1] || o.piv[2]))); }
s3ApplyTime = (orig => function (t) { S3._t = t; try { return orig.apply(this, arguments); } finally { S3._t = null; } })(s3ApplyTime);
s3Draw = (orig => function () { if (S3.mode === 'anim') S3._t = S3.t; try { return orig.apply(this, arguments); } finally { S3._t = null; } })(s3Draw);
s3Place = (orig => function (o, vals) {
  orig.apply(this, arguments);
  if (!s3HasJoint(o)) return;
  const me = S3T.meshes.get(o.id); if (!me) return; const v = vals || o, piv = o.piv || [0, 0, 0];
  const F = s3Frame(o, { pos: v.pos, rot: v.rot }).multiply(new THREE.Matrix4().makeTranslation(-piv[0], -piv[1], -piv[2])).multiply(new THREE.Matrix4().makeScale(me.scale.x, me.scale.y, me.scale.z));
  F.decompose(me.position, me.quaternion, me.scale);
})(s3Place);
function s3Kids(o) { return S3.scene.objs.filter(k => k.parent === o.id); }
function s3Desc(o, out = new Set()) { for (const k of s3Kids(o)) if (!out.has(k.id)) { out.add(k.id); s3Desc(k, out); } return out; }

// turning a part's world place into its place under a parent and back
function s3ToLocal(o, parentId) {
  const W = s3Frame(o, { pos: o.pos, rot: o.rot }); // current world joint frame (with its old parent)
  o.parent = parentId || null;
  const P_ = o.parent ? s3Frame(s3ObjById(o.parent)) : new THREE.Matrix4(), L = P_.clone().invert().multiply(W);
  const p = S3V(), q = S3Q(), s = S3V(); L.decompose(p, q, s); const e = new THREE.Euler().setFromQuaternion(q);
  o.pos = [p.x, p.y, p.z].map(x => Math.round(x * 1e4) / 1e4); o.rot = [e.x, e.y, e.z].map(a => Math.round(a * 180 / Math.PI * 100) / 100);
}
function s3Attach(o, pid) {
  if (pid && (pid === o.id || s3Desc(o).has(pid))) { toast('A part cannot hang from its own child'); return; }
  s3Snap();
  s3ToLocal(o, pid);
  // keys were stored in the old frame: move them along so the animation keeps its look at its keys
  if (o.kf && ((o.kf.pos && o.kf.pos.length) || (o.kf.rot && o.kf.rot.length))) toast('Attached. Old place and turn keys of this part now count from the new parent, so check them.');
  s3RebuildAll(); s3Render(); s3Save(); s3Panel();
}
// joint point: where the part turns around, kept so the part doesn't jump
function s3SetJoint(o, where) {
  const me = S3T.meshes.get(o.id); if (!me) return; s3Snap();
  const M = s3BaseMesh(o); let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const p of M.v) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); }
  const c = mn.map((v, k) => (v + mx[k]) / 2 * o.scl[k]), lo = mn.map((v, k) => v * o.scl[k]), hi = mx.map((v, k) => v * o.scl[k]);
  const np = { middle: c, top: [c[0], hi[1], c[2]], bottom: [c[0], lo[1], c[2]], left: [lo[0], c[1], c[2]], right: [hi[0], c[1], c[2]], front: [c[0], c[1], hi[2]], back: [c[0], c[1], lo[2]] }[where] || [0, 0, 0];
  const old = o.piv || [0, 0, 0], d = S3V().set(np[0] - old[0], np[1] - old[1], np[2] - old[2]).applyQuaternion(S3Q().setFromEuler(s3Deg(o.rot)));
  o.piv = np.map(x => Math.round(x * 1e4) / 1e4); o.pos = [o.pos[0] + d.x, o.pos[1] + d.y, o.pos[2] + d.z].map(x => Math.round(x * 1e4) / 1e4);
  // the children hung on the old joint: keep them where they are
  const inv = S3V().set(-d.x, -d.y, -d.z).applyQuaternion(S3Q().setFromEuler(s3Deg(o.rot)).invert());
  for (const k of s3Kids(o)) k.pos = [k.pos[0] + inv.x, k.pos[1] + inv.y, k.pos[2] + inv.z];
  s3Render(); s3Save(); s3Panel();
}

/* ---------- dragging an attached part: work in world space while the finger is down ---------- */
let s3JointDrag = null;
function s3BindJoints(stage) {
  stage.addEventListener('pointerdown', e => {
    s3JointDrag = null; if (e.target !== S3.cv || S3.tool === 'orbit' || S3.pts || e.isPrimary === false) return;
    const hit = s3Pick(e); const o = hit && s3ObjById(hit.object.userData.id); if (!o || !o.parent || o.lock || S3.tool === 'size') return;
    const pid = o.parent, W = s3Frame(o, { pos: o.pos, rot: o.rot }), p = S3V(), q = S3Q(), s = S3V(); W.decompose(p, q, s); const eu = new THREE.Euler().setFromQuaternion(q);
    o.pos = [p.x, p.y, p.z]; o.rot = [eu.x, eu.y, eu.z].map(a => a * 180 / Math.PI); o.parent = null; s3JointDrag = { o, pid };
  }, true);
  const back = () => { const d = s3JointDrag; if (!d) return; s3JointDrag = null; s3ToLocal(d.o, d.pid); s3Render(); };
  stage.addEventListener('pointerup', back, true); stage.addEventListener('pointercancel', back, true);
}
s3Bind = (orig => function (stage) { s3BindJoints(stage); return orig.apply(this, arguments); })(s3Bind);

/* ---------- panel ---------- */
s3PObj = (orig => function (b, o) {
  orig.apply(this, arguments);
  const desc = s3Desc(o), opts = [{ v: '', l: 'Nothing (free)' }].concat(S3.scene.objs.filter(x => x !== o && !desc.has(x.id)).map(x => ({ v: x.id, l: x.name })));
  const kids = s3Kids(o);
  b.append(grp('Joint (for posing)', [
    srow('Attached to', opts, o.parent || '', v => s3Attach(o, v || null)),
    row('Turns around', selectBox({ options: [['middle', 'Its middle'], ['top', 'Top end'], ['bottom', 'Bottom end'], ['left', 'Left end'], ['right', 'Right end'], ['front', 'Front end'], ['back', 'Back end']].map(([v, l]) => ({ v, l })), value: o.pivW || 'middle', onChange: v => { o.pivW = v; s3SetJoint(o, v); } })),
    h('div', { class: 'hint' }, (o.parent ? 'Place and Turn now count from the part it hangs on. ' : '') + (kids.length ? kids.length + ' part' + (kids.length > 1 ? 's hang' : ' hangs') + ' on this one and swing with it. ' : '') + 'Build a character from parts, hang the lower arm on the upper arm and the arm on the body, set each joint to the end where it bends, then turn parts to pose them. In 3D Animate each pose can be a key.')]));
})(s3PObj);
// an object that is deleted lets go of its children where they are
s3Del = (orig => function () {
  const o = s3SelObj(); if (o) for (const k of s3Kids(o)) s3ToLocal(k, o.parent || null);
  return orig.apply(this, arguments);
})(s3Del);
// the undo copy taken while a part is held must keep it attached
s3Snap = (orig => function () {
  const d = s3JointDrag; if (!d) return orig.apply(this, arguments);
  const w = { pos: d.o.pos.slice(), rot: d.o.rot.slice() }; s3ToLocal(d.o, d.pid);
  try { return orig.apply(this, arguments); } finally { d.o.pos = w.pos; d.o.rot = w.rot; d.o.parent = null; }
})(s3Snap);
