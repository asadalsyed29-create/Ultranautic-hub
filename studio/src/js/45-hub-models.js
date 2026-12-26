/* ================= 3D: Browse Models (UltraNautic Hub) ================= */
// Add a model from the hub's Browse Models: every BuildX part becomes its own shape here, with the part's name, its
// Hashline code and the models it sits in, so 3D Model and 3D Animate can change and move each part.
// Sending it back to BuildX or publishing it keeps the names, the code and the models (44-3d-to-nauticx.js, nxmTree).
// Publish: Send > Browse Models (or File). The model goes to Outernautica's Inbox first.
const HUBM_DB = 'nauticx-studio-models';
function s3NxSig(o) { // changes when the shape is reshaped, so a reshaped part goes back as a mesh
  if (!o.mesh) return o.shape + '|' + JSON.stringify(o.q);
  let a = 0; const v = o.mesh.v; for (let i = 0; i < v.length; i++) a += (v[i][0] * 3.1 + v[i][1] * 5.7 + v[i][2] * 7.3) * ((i % 97) + 1);
  return o.shape + '|' + v.length + '|' + o.mesh.t.length + '|' + a.toFixed(3);
}
function hubmShelf() {
  return new Promise((res, rej) => { const r = indexedDB.open(HUBM_DB, 1); r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('models')) r.result.createObjectStore('models', { keyPath: 'key' }); }; r.onsuccess = () => { const db = r.result, q = db.transaction('models').objectStore('models').getAll(); q.onsuccess = () => { db.close(); res(q.result || []); }; q.onerror = () => { db.close(); rej(q.error); }; }; r.onerror = () => rej(r.error); });
}
// BuildX's own shapes in a 1x1x1 box (as in nauticx/index.html), so the parts look the same here
const HUBM_SHAPE = (() => {
  const v = (x, y, z) => [x * .5, y * .5, z * .5];
  const poly = F => { const pts = [], t = [], key = {}; const P = p => { const k = p.join(','); if (key[k] == null) { key[k] = pts.length; pts.push(p); } return key[k]; }; for (const f of F) { const ix = f.map(P); for (let k = 1; k < ix.length - 1; k++) t.push([ix[0], ix[k], ix[k + 1]]); } return { v: pts, t }; };
  const cyl = (cone, n) => { // lies along X, like BuildX (Roblox) cylinders; a cone points to +X
    const V = [[-.5, 0, 0], [.5, 0, 0]], t = [];
    for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2; V.push([-.5, Math.cos(a) * .5, Math.sin(a) * .5]); if (!cone) V.push([.5, Math.cos(a) * .5, Math.sin(a) * .5]); }
    const L = j => 2 + (cone ? j : j * 2), R = j => cone ? 1 : 3 + j * 2;
    for (let j = 0; j < n; j++) { const k = (j + 1) % n; t.push([0, L(j), L(k)]); if (cone) t.push([L(j), 1, L(k)]); else { t.push([1, R(k), R(j)]); t.push([L(j), R(j), R(k)], [L(j), R(k), L(k)]); } }
    return { v: V, t };
  };
  return {
    Wedge: () => poly([[v(-1, -1, -1), v(1, -1, -1), v(1, -1, 1), v(-1, -1, 1)].reverse(), [v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1)], [v(-1, -1, -1), v(-1, 1, 1), v(1, 1, 1), v(1, -1, -1)], [v(-1, -1, -1), v(-1, -1, 1), v(-1, 1, 1)], [v(1, -1, -1), v(1, 1, 1), v(1, -1, 1)]]),
    CornerWedge: () => { const A = v(-1, -1, -1), B = v(1, -1, -1), C = v(1, -1, 1), D = v(-1, -1, 1), T = v(1, 1, 1); return poly([[A, B, C, D].reverse(), [B, T, C], [C, T, D], [A, T, B], [D, T, A]]); },
    Cylinder: () => cyl(false, 32), Cone: () => cyl(true, 32)
  };
})();
const HUBM_TEX = { Wood: 'wood', WoodPlanks: 'planks', Brick: 'bricks', Cobblestone: 'stone', Slate: 'stone', Rock: 'stone', Granite: 'stone', Marble: 'marble', Concrete: 'concrete', Metal: 'metal', DiamondPlate: 'plate', CorrodedMetal: 'rust', Grass: 'grass', Sand: 'sand', Fabric: 'fabric', Ice: 'ice', Glacier: 'ice' };
// one BuildX part as a shape here
function hubmObj(p, path, U) {
  const pr = p.props || {}, s = pr.Shape || 'Block';
  let o;
  if (s === 'Ball') { o = s3Obj('Sphere'); o.q.Detail = 32; }
  else if (HUBM_SHAPE[s]) { o = s3Obj('Cube'); o.shape = s === 'CornerWedge' ? 'Corner wedge' : s === 'Cone' ? 'Cone' : s === 'Wedge' ? 'Wedge' : 'Cylinder'; o.mesh = HUBM_SHAPE[s](); }
  else if (s === 'Mesh' && pr.Mesh && Array.isArray(pr.Mesh.v) && Array.isArray(pr.Mesh.t)) { o = s3Obj('Cube'); o.mesh = { v: pr.Mesh.v.map(q => q.slice(0, 3)), t: pr.Mesh.t.map(q => q.slice(0, 3)), o: pr.Mesh.o ? 1 : undefined }; }
  else o = s3Obj('Cube');
  if (!M3.SHAPES[o.shape]) o.shape = 'Cube';
  o.name = String(p.name || 'Part').slice(0, 80);
  const P = (pr.Position || [0, 0, 0]).map(Number), Z = (pr.Size || [4, 1, 2]).map(x => Math.max(.001, Math.abs(+x || 0))), Or = (pr.Orientation || [0, 0, 0]).map(a => (+a || 0) * Math.PI / 180);
  o.pos = P.map(x => x / U); o.scl = Z.map(x => x / U);
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(Or[0], Or[1], Or[2], 'YXZ')), 'XYZ');
  o.rot = [e.x, e.y, e.z].map(a => Math.round(a * 180 / Math.PI * 1000) / 1000);
  const m = pr.Material || 'Plastic';
  o.mat.color = /^#[0-9a-f]{6}$/i.test(pr.Color || '') ? pr.Color : '#a3a2a5';
  o.mat.opacity = Math.round((1 - Math.min(1, Math.max(0, +pr.Transparency || 0))) * 100);
  if (m === 'Glass') o.mat.opacity = Math.min(o.mat.opacity, 55);
  o.mat.rough = m === 'SmoothPlastic' || m === 'Glass' || m === 'Marble' ? 25 : m === 'Metal' || m === 'DiamondPlate' ? 35 : 70;
  o.mat.metal = m === 'Metal' || m === 'DiamondPlate' ? 80 : m === 'CorrodedMetal' ? 50 : 0;
  if (m === 'Neon') { o.mat.glow = 45; o.mat.glowColor = o.mat.color; }
  if (HUBM_TEX[m]) o.mat.tex = HUBM_TEX[m];
  if (pr.Transparency >= .99) o.vis = false;
  o.nx = { code: p.code || '', path, props: pr, cls: p.cls || 'Part' };
  o.nx.sig = s3NxSig(o);
  return o;
}
// add a whole model (a BuildX spec: Model with parts and models inside) to the 3D scene
function s3AddHubModel(rec) {
  let U = 4; try { const k = localStorage.getItem('studio-nxm-studs'); if (k) U = +k || 4; } catch (e) { }
  const out = [], walk = (o, path, depth) => {
    if (!o || depth > 40) return;
    if (o.cls === 'Model') { const p2 = path.concat([{ name: o.name, code: o.code || '' }]); (o.parts || []).forEach(k => walk(k, p2, depth + 1)); return; }
    if (o.props && o.props.Position && o.props.Size) out.push(hubmObj(o, path, U));
  };
  walk(rec.spec, [], 0);
  if (!out.length) { toast('That model has no parts'); return; }
  s3Snap();
  const c = S3.scene.cam; for (const o of out) { o.pos[0] += c.tx; o.pos[2] += c.tz; }
  for (const o of out) { S3.scene.objs.push(o); s3Build(o); }
  S3.sel = out[0].id; s3Save(); S3TAB = 'obj'; s3Panel(); s3TL();
  // look at the whole model
  const box = new THREE.Box3(); for (const o of out) { const me = S3T.meshes.get(o.id); if (me) box.expandByObject(me); }
  if (!box.isEmpty()) { const ctr = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length() / 2; Object.assign(c, { tx: ctr.x, ty: ctr.y, tz: ctr.z, dist: Math.max(3, r / Math.tan((c.fov || 50) * Math.PI / 360) * 1.2) }); }
  s3Render();
  toast('Added ' + rec.name + ': ' + out.length + ' part' + (out.length === 1 ? '' : 's') + ', each with its name and code', 4000);
}
// File > Add a model from Browse Models: the models you took in the hub
async function s3HubModelPicker() {
  let L = []; try { L = (await hubmShelf()).filter(r => r.spec).sort((a, b) => b.date - a.date); } catch (e) { }
  const body = h('div', null, h('div', { class: 'hint' }, 'Models you saved in BuildX or the mod editor, took from Browse Models in the hub, or sent from here to BuildX. Tap one to add it.'));
  if (!L.length) body.append(h('div', { class: 'hint' }, 'No models yet. Open the hub\'s Models tab and pick a model, or save one in BuildX\'s Explorer > Models.'));
  let m_;
  for (const r of L) body.append(h('div', { class: 'opt', style: { display: 'flex', alignItems: 'center', gap: '10px' }, onclick: () => { m_.close(); s3AddHubModel(r); } },
    r.thumb ? h('img', { src: r.thumb, alt: '', style: { width: '48px', height: '48px', objectFit: 'cover', flex: 'none' } }) : h('span', { style: { width: '48px', height: '48px', flex: 'none', background: '#222' } }),
    h('span', null, h('b', null, r.name), h('div', { class: 'hint', style: { margin: 0 } }, (r.mine ? 'Saved by you, ' : r.hub ? 'From Browse Models, ' : 'Sent from Studio Prism, ') + (r.by ? 'by ' + r.by + ', ' : '') + (r.parts | 0) + ' parts'))));
  m_ = modal('Model storage', body, [{ l: 'Close' }], { width: 460 });
}
// Object panel: which models the part is in, and its Hashline code (it runs when the part is in a BuildX game)
s3PObj = (orig => function (b, o) {
  orig.apply(this, arguments);
  if (s3IsHelper(o)) return;
  const nx = o.nx || {}, ta = h('textarea', { class: 'txt', rows: 4, spellcheck: false, placeholder: '#spin = 1', style: { width: '100%', fontFamily: 'ui-monospace,Menlo,Consolas,monospace', fontSize: '13px', resize: 'vertical' } });
  ta.value = nx.code || '';
  ta.addEventListener('keydown', e => e.stopPropagation());
  ta.addEventListener('change', () => { o.nx = Object.assign(o.nx || {}, { code: ta.value }); s3Save(); });
  const kids = [];
  if (nx.path && nx.path.length) kids.push(h('div', { class: 'hint' }, 'In model: ' + nx.path.map(p => p.name).join(' > ')));
  kids.push(ta, h('div', { class: 'hint' }, 'Hashline code, the same as in BuildX. It goes with the part when you send or publish the model.'));
  b.append(grp('BuildX code', kids));
}) (s3PObj);

// ---------- publish to Browse Models ----------
async function s3PublishModel() {
  const H = (() => { try { return parent !== window && parent.HubModels ? parent.HubModels : null; } catch (e) { return null; } })();
  if (!H) { toast('Open Studio Prism from UltraNautic Hub to publish a model'); return; }
  const objs = S3.scene.objs.filter(o => o.vis !== false && !s3IsHelper(o)); if (!objs.length) { toast('Add a shape first'); return; }
  const paths = objs.map(o => o.nx && o.nx.path && o.nx.path[0] && o.nx.path[0].name).filter(Boolean);
  let name = paths.length === objs.length && paths.every(n => n === paths[0]) ? paths[0] : objs.length > 1 ? 'My model' : objs[0].name, about = '', U = 4;
  try { const k = localStorage.getItem('studio-nxm-studs'); if (k) U = +k || 4; } catch (e) { }
  const ni = h('input', { class: 'txt', value: name, maxlength: 60 }); ni.addEventListener('input', () => name = ni.value); ni.addEventListener('keydown', e => e.stopPropagation());
  const ai = h('textarea', { class: 'txt', rows: 3, maxlength: 500, placeholder: 'What is it? (you can leave this empty)', style: { width: '100%', resize: 'vertical' } }); ai.addEventListener('input', () => about = ai.value); ai.addEventListener('keydown', e => e.stopPropagation());
  const sizeEl = h('div', { class: 'hint' }), showSize = () => { const s = nxmSize(U); sizeEl.textContent = s ? 'Size in BuildX: ' + s.join(' x ') + ' studs' : ''; }; showSize();
  modal('Publish to Browse Models', h('div', null, row('Name', ni), ai, rangeRow('Studs per unit', { min: 1, max: 20, step: .5, value: U, dec: 1, onInput: v => { U = v; showSize(); } }), sizeEl,
    h('div', { class: 'hint' }, 'Outernautica looks at it first. If it is accepted, everyone can find it in the hub\'s Models tab, like it, comment, and use it in BuildX, the mod editor and Studio Prism. Every part keeps its name and code.')),
    [{ l: 'Cancel' }, { l: 'Send to review', pri: 1, onClick: () => {
      const nm = (name || '').trim().slice(0, 60); if (!nm) { toast('Give your model a name first'); return false; }
      send(nm);
    } }], { width: 480 });
  async function send(nm) {
      try { localStorage.setItem('studio-nxm-studs', String(U)); } catch (e) { }
      let parts; try { parts = nxmParts(U); } catch (e) { console.error(e); toast('That model could not be made into BuildX parts'); return; }
      if (!parts.length) { toast('Add a shape first'); return; }
      const thumb = (() => { try { return s3Shot(320, 320).toDataURL('image/jpeg', .85); } catch (e) { return ''; } })();
      const spec = nxmTree(parts, nm), id = 'st_' + nm.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 36);
      toast('Sending…');
      try { toast(await H.send({ id, name: nm, about: about.trim(), thumb, src: 'studio', data: JSON.stringify({ v: 1, spec }) }), 5000); }
      catch (e) { toast(e.message || 'Could not send it. Try again.', 4500); }
  }
}
s3FileMenu = (orig => function (anchor) {
  orig.apply(this, arguments); const list = $('.phmenu', curPop && curPop.el || document); if (!list) return;
  list.prepend(h('div', { class: 'opt', onclick: () => { closePop(); s3PublishModel(); } }, 'Publish to Browse Models'));
  list.prepend(h('div', { class: 'opt', onclick: () => { closePop(); s3HubModelPicker(); } }, 'Model storage (add a saved model)'));
})(s3FileMenu);
s3SendMenu = (orig => function () { orig.apply(this, arguments); const g = [...$$('.modal .ebigs')].pop(); if (!g) return; g.append(h('button', { class: 'ebig', onclick: () => { const bg = g.closest('.modal-bg'); if (bg) bg.remove(); s3PublishModel(); } }, h('span', { html: icon('cube3') }), h('b', null, 'Browse Models'), h('small', null, 'Publish it in the hub for everyone'))); })(s3SendMenu);

// the hub opens studio/?s3=model or ?s3=anim, and says which model to add (sessionStorage 'hub-add-model')
(function hubModelFromLink() {
  const mode = new URLSearchParams(location.search).get('s3');
  let want = null; try { want = sessionStorage.getItem('hub-add-model'); sessionStorage.removeItem('hub-add-model'); } catch (e) { }
  if (!mode && !want) return;
  const go = async () => {
    try { history.replaceState(null, '', location.pathname); } catch (e) { }
    await studioGo(mode === 'anim' ? 'anim3d' : 'model');
    if (!want || !S3.on) return;
    let r = null; try { r = (await hubmShelf()).find(x => x.key === want); } catch (e) { }
    if (r && r.spec) s3AddHubModel(r); else toast('That model could not be found on this device');
  };
  if (document.readyState === 'complete') setTimeout(go, 400); else addEventListener('load', () => setTimeout(go, 400));
})();
