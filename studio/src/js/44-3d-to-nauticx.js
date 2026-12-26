/* ================= 3D: send the model to BuildX (it shows in BuildX's Toolbox > Studio Prism) ================= */
// Both apps live on the same site, so they share this IndexedDB. One record per model name (sending again replaces it).
const NXM_DB = 'nauticx-studio-models';
function nxmDb() {
  return new Promise((res, rej) => { const r = indexedDB.open(NXM_DB, 1); r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('models')) r.result.createObjectStore('models', { keyPath: 'key' }); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
async function nxmPut(rec) {
  const db = await nxmDb();
  await new Promise((res, rej) => { const tx = db.transaction('models', 'readwrite'); tx.objectStore('models').put(rec); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
  db.close();
  try { const bc = new BroadcastChannel(NXM_DB); bc.postMessage('changed'); bc.close(); } catch (e) { }
}

/* ---- texture: BuildX puts a mesh texture on a sheet of 6 squares (top / left front right back / bottom).
   Each square is the part seen straight on from that side, so we draw the model from each side into its square. ---- */
const NXM_CELL = { '+y': [1, 0], '-x': [0, 1], '+z': [1, 1], '+x': [2, 1], '-z': [3, 1], '-y': [1, 2] };
const NXM_VIEW = { // where the camera sits, its up, and which axes go across / up the square
  '+z': { d: [0, 0, 1], up: [0, 1, 0], a: 0, b: 1 }, '-z': { d: [0, 0, -1], up: [0, 1, 0], a: 0, b: 1 },
  '+x': { d: [1, 0, 0], up: [0, 1, 0], a: 2, b: 1 }, '-x': { d: [-1, 0, 0], up: [0, 1, 0], a: 2, b: 1 },
  '+y': { d: [0, 1, 0], up: [0, 0, -1], a: 0, b: 2 }, '-y': { d: [0, -1, 0], up: [0, 0, 1], a: 0, b: 2 }
};
function nxmNeedsTex(o) { return !!(o.mat && o.mat.tex && o.mat.tex !== 'none'); }
function nxmBake(o, mn, mx) {
  const me = S3T.meshes.get(o.id); if (!me || !me.material || !me.material.map) return null;
  const CS = 384, W = CS * 4, H = CS * 3, R = S3T.R, keyed = me.material.alphaTest > 0;
  const mat = new THREE.MeshBasicMaterial({ color: me.material.color.clone(), map: me.material.map, side: THREE.DoubleSide, transparent: keyed, alphaTest: keyed ? .02 : 0 });
  const geo = s3Geom(o), mesh = new THREE.Mesh(geo, mat), sc = new THREE.Scene(); sc.add(mesh);
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 });
  const oldRT = R.getRenderTarget(), oldCol = new THREE.Color(), oldA = R.getClearAlpha(); R.getClearColor(oldCol);
  const ctr = [0, 1, 2].map(k => (mn[k] + mx[k]) / 2), sz = [0, 1, 2].map(k => Math.max(1e-4, mx[k] - mn[k])), grow = 1 + 2 * (.02 / .96); // BuildX leaves a 2% edge in each square
  R.setRenderTarget(rt); R.setClearColor(keyed ? 0x000000 : new THREE.Color(o.mat.color), keyed ? 0 : 1); R.clear();
  rt.scissorTest = true;
  for (const side in NXM_CELL) {
    const V = NXM_VIEW[side], [cx, cy] = NXM_CELL[side], k = [0, 1, 2].find(i => V.d[i] !== 0);
    const hw = sz[V.a] / 2 * grow, hh = sz[V.b] / 2 * grow, depth = sz[k] + 2;
    const cam = new THREE.OrthographicCamera(-hw, hw, hh, -hh, .001, depth + 2);
    cam.position.set(ctr[0] + V.d[0] * (sz[0] / 2 + 1), ctr[1] + V.d[1] * (sz[1] / 2 + 1), ctr[2] + V.d[2] * (sz[2] / 2 + 1));
    cam.up.set(...V.up); cam.lookAt(ctr[0], ctr[1], ctr[2]); cam.updateProjectionMatrix();
    const x = cx * CS, y = H - (cy + 1) * CS; rt.viewport.set(x, y, CS, CS); rt.scissor.set(x, y, CS, CS);
    R.setRenderTarget(rt); R.render(sc, cam);
  }
  const px = new Uint8Array(W * H * 4); R.readRenderTargetPixels(rt, 0, 0, W, H, px);
  R.setRenderTarget(oldRT); R.setClearColor(oldCol, oldA); rt.dispose(); geo.dispose(); mat.dispose();
  // the render target holds linear colours: turn them into normal (sRGB) colours, and flip it the right way up
  const lut = new Uint8Array(256); for (let i = 0; i < 256; i++) { const c = i / 255; lut[i] = Math.round(255 * (c <= .0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - .055)); }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), img = g.createImageData(W, H), d = img.data;
  for (let r = 0; r < H; r++) { let s = (H - 1 - r) * W * 4, t = r * W * 4; for (let i = 0; i < W; i++, s += 4, t += 4) { d[t] = lut[px[s]]; d[t + 1] = lut[px[s + 1]]; d[t + 2] = lut[px[s + 2]]; d[t + 3] = keyed ? px[s + 3] : 255; } }
  g.putImageData(img, 0, 0);
  return keyed ? cv.toDataURL('image/png') : cv.toDataURL('image/jpeg', .9);
}

/* ---- the parts in their models again (each part remembers the models it was in, with their code) ---- */
function nxmTree(parts, nm) {
  const P = parts.map(p => p._path || []), root = { cls: 'Model', name: nm, code: '', parts: [] };
  if (P.length && P.every(x => x.length && x[0].name === P[0][0].name)) { root.code = P[0][0].code || ''; P.forEach((x, i) => P[i] = x.slice(1)); }
  const nodes = new Map();
  parts.forEach((p, i) => {
    let at = root, key = '';
    for (const lv of P[i]) { key += '/' + lv.name; let n = nodes.get(key); if (!n) { n = { cls: 'Model', name: lv.name, code: lv.code || '', parts: [] }; nodes.set(key, n); at.parts.push(n); } at = n; }
    delete p._path; at.parts.push(p);
  });
  if (root.parts.length === 1 && root.parts[0].cls === 'Part' && !root.code) return Object.assign(root.parts[0], { name: nm });
  return root;
}
/* ---- the model as BuildX parts (same parts as the Horizons export, but placed round the middle so it lands where you put it) ---- */
function nxmParts(U) {
  const parts = [], base = { Anchored: true, CanCollide: true, CanTouch: true, Locked: false, Transparency: 0, Reflectance: 0, Material: 'Plastic', Density: .7, Friction: .3, Elasticity: .5 };
  const r3 = x => Math.round(x * 1e4) / 1e4;
  if (s3Style() === 'block') {
    for (const g of s3SceneBoxes(S3.scene.vox || 16)) for (const b of g.boxes) parts.push({ cls: 'Part', name: g.o.name, props: Object.assign({}, base, { Shape: 'Block', Position: [(b.x + b.w / 2) * U, (b.y + b.h / 2) * U, (b.z + b.d / 2) * U], Size: [b.w * U, b.h * U, b.d * U], Orientation: [0, 0, 0], Color: '#' + b.c.toString(16).padStart(6, '0') }), code: '' });
  } else {
    const P = new THREE.Vector3(), Q = new THREE.Quaternion(), Sc = new THREE.Vector3(), E = new THREE.Euler();
    for (const o of S3.scene.objs) {
      if (o.vis === false || s3IsHelper(o)) continue;
      const M = s3MeshFor(o); if (!M || !M.v.length) continue;
      const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const p of M.v) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); }
      const sz = mx.map((v, k) => Math.max(1e-4, v - mn[k])), mid = mx.map((v, k) => (v + mn[k]) / 2);
      const me = S3T.meshes.get(o.id); me.updateMatrixWorld(); me.matrixWorld.decompose(P, Q, Sc);
      const wc = new THREE.Vector3(...mid).applyMatrix4(me.matrixWorld);
      E.setFromQuaternion(Q, 'YXZ'); // BuildX turns parts Y, then X, then Z (like Roblox)
      // a part that came from BuildX (Browse Models) and was not reshaped goes back as its own BuildX shape
      if (o.nx && o.nx.props && o.nx.sig === s3NxSig(o)) {
        const c = me.localToWorld(new THREE.Vector3(0, 0, 0)), props = JSON.parse(JSON.stringify(o.nx.props));
        Object.assign(props, { Position: [c.x * U, c.y * U, c.z * U].map(r3), Size: [Math.abs(Sc.x), Math.abs(Sc.y), Math.abs(Sc.z)].map(v => r3(v * U)), Orientation: [E.x, E.y, E.z].map(a => r3(a * 180 / Math.PI)), Color: o.mat.color, Transparency: r3(1 - o.mat.opacity / 100) });
        parts.push({ cls: 'Part', name: o.name, props, code: o.nx.code || '', _path: o.nx.path || [] });
        continue;
      }
      const props = Object.assign({}, base, {
        Shape: 'Mesh', Mesh: { v: M.v.map(p => p.map((x, k) => r3((x - mid[k]) / sz[k]))), t: M.t }, Position: [wc.x * U, wc.y * U, wc.z * U],
        Size: [sz[0] * Math.abs(Sc.x) * U, sz[1] * Math.abs(Sc.y) * U, sz[2] * Math.abs(Sc.z) * U].map(r3), Orientation: [E.x, E.y, E.z].map(a => r3(a * 180 / Math.PI)),
        Color: o.mat.color, Transparency: r3(1 - o.mat.opacity / 100),
        Material: o.mat.glow > 0 ? 'Neon' : o.mat.metal > 50 ? 'Metal' : o.mat.tex === 'wood' || o.mat.tex === 'planks' ? 'Wood' : o.mat.tex === 'bricks' ? 'Brick' : 'Plastic'
      });
      if (M.o) props.Mesh.o = 1;
      props.MeshRef = props.Size.slice();
      if (nxmNeedsTex(o)) { const t = nxmBake(o, mn, mx); if (t) { props.Texture = t; props.Material = o.mat.metal > 50 ? 'Metal' : 'Plastic'; } }
      parts.push({ cls: 'Part', name: o.name, props, code: (o.nx && o.nx.code) || '', _path: (o.nx && o.nx.path) || [] });
    }
  }
  if (!parts.length) return parts;
  // stand it on the ground, centred
  let minY = Infinity, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const p of parts) { const [x, y, z] = p.props.Position, [w, hh, d] = p.props.Size; minY = Math.min(minY, y - hh / 2); x0 = Math.min(x0, x - w / 2); x1 = Math.max(x1, x + w / 2); z0 = Math.min(z0, z - d / 2); z1 = Math.max(z1, z + d / 2); }
  // meshes: use the real lowest point (turned parts reach lower than their middle minus half their height)
  if (s3Style() !== 'block') { minY = Infinity; for (const o of S3.scene.objs) { if (o.vis === false || s3IsHelper(o)) continue; const me = S3T.meshes.get(o.id); if (!me) continue; const bb = new THREE.Box3().setFromObject(me, true); minY = Math.min(minY, bb.min.y * U); } }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  for (const p of parts) { const q = p.props.Position; p.props.Position = [Math.round((q[0] - cx) * 1e3) / 1e3, Math.round((q[1] - minY + .01) * 1e3) / 1e3, Math.round((q[2] - cz) * 1e3) / 1e3]; }
  return parts;
}
function nxmSize(U) {
  const box = new THREE.Box3(); let any = false;
  for (const o of S3.scene.objs) { if (o.vis === false || s3IsHelper(o)) continue; const me = S3T.meshes.get(o.id); if (!me) continue; box.expandByObject(me, true); any = true; }
  if (!any) return null; const s = new THREE.Vector3(); box.getSize(s); return [s.x, s.y, s.z].map(v => Math.round(v * U * 10) / 10);
}

async function s3NauticXExport() {
  const objs = S3.scene.objs.filter(o => o.vis !== false && !s3IsHelper(o)); if (!objs.length) { toast('Add a shape first'); return; }
  let name = objs.length > 1 ? 'My model' : objs[0].name, U = 4;
  try { const k = localStorage.getItem('studio-nxm-studs'); if (k) U = +k || 4; } catch (e) { }
  const ni = h('input', { class: 'txt', value: name }); ni.addEventListener('input', () => name = ni.value); ni.addEventListener('keydown', e => e.stopPropagation());
  const sizeEl = h('div', { class: 'hint' }), showSize = () => { const s = nxmSize(U); sizeEl.textContent = s ? 'Size in BuildX: ' + s.join(' x ') + ' studs' : ''; };
  showSize();
  modal('Send to BuildX', h('div', null, row('Name', ni), rangeRow('Studs per unit', { min: 1, max: 20, step: .5, value: U, dec: 1, onInput: v => { U = v; showSize(); } }), sizeEl,
    h('div', { class: 'hint' }, 'In BuildX it is in the Toolbox under Studio Prism. Tap it to put it in your game. Sending a model with the same name again replaces the old one.')),
    [{ l: 'Cancel' }, { l: 'Send to BuildX', pri: 1, onClick: async () => {
      const nm = (name || '').trim() || 'Model';
      try { localStorage.setItem('studio-nxm-studs', String(U)); } catch (e) { }
      let parts; try { parts = nxmParts(U); } catch (e) { console.error(e); toast('That model could not be made into BuildX parts'); return; }
      if (!parts.length) { toast('Add a shape first'); return; }
      if (parts.length > 3000) { toast('Too many blocks for BuildX. Lower Cubes per unit in World.'); return; }
      const thumb = (() => { try { return s3Shot(256, 256).toDataURL('image/jpeg', .8); } catch (e) { return ''; } })();
      const spec = nxmTree(parts, nm);
      try { await nxmPut({ key: nm.toLowerCase(), name: nm, date: Date.now(), thumb, parts: parts.length, spec }); toast('Sent to BuildX. It is in the Toolbox under Studio Prism.', 4500); }
      catch (e) { console.error(e); toast('Not enough space on this device to send it'); }
    } }], { width: 480 });
}
// File menu and Send get the BuildX choice
s3FileMenu = (orig => function (anchor) { orig.apply(this, arguments); const list = $('.phmenu', curPop && curPop.el || document); if (!list) return; list.prepend(h('div', { class: 'opt', onclick: () => { closePop(); s3NauticXExport(); } }, 'Send to BuildX')); })(s3FileMenu);
s3SendMenu = (orig => function () { orig.apply(this, arguments); const g = [...$$('.modal .ebigs')].pop(); if (!g) return; const b = h('button', { class: 'ebig', onclick: () => { const bg = g.closest('.modal-bg'); if (bg) bg.remove(); s3NauticXExport(); } }, h('span', { html: icon('cube3') }), h('b', null, 'BuildX'), h('small', null, 'As a model in the Toolbox')); g.append(b); })(s3SendMenu);
