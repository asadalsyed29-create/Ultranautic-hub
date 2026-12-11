/* ================= 3D: three ways to show a model (Normal, Low poly, Blocky) ================= */
const S3_STYLES = [['normal', 'Normal', 'cube3'], ['low', 'Low poly', 'lowpoly'], ['block', 'Blocky', 'blocky']];
function s3Style() { return (S3.scene && S3.scene.style) || 'normal'; }

/* ---------- low poly: points close together melt into one, every face stays flat ---------- */
function s3LowMesh(M, cells) {
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const p of M.v) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); }
  const big = Math.max(1e-6, ...mx.map((v, k) => v - mn[k])), n = mx.map((v, k) => Math.max(1, Math.round((v - mn[k]) / big * cells)));
  const key = p => p.map((v, k) => Math.min(n[k], Math.round((v - mn[k]) / Math.max(1e-6, mx[k] - mn[k]) * n[k]))).join(',');
  const ids = new Map(), sum = [], cnt = [], map = M.v.map(p => { const k = key(p); let i = ids.get(k); if (i == null) { i = sum.length; ids.set(k, i); sum.push([0, 0, 0]); cnt.push(0); } sum[i][0] += p[0]; sum[i][1] += p[1]; sum[i][2] += p[2]; cnt[i]++; return i; });
  const v = sum.map((s, i) => s.map(x => x / cnt[i])), seen = new Set(), t = [];
  for (const tr of M.t) { const [a, b, c] = tr.map(i => map[i]); if (a === b || b === c || a === c) continue; const k = [a, b, c].slice().sort((x, y) => x - y).join(','); if (seen.has(k)) continue; seen.add(k); t.push([a, b, c]); }
  return t.length ? { v, t, o: M.o } : M;
}
s3MeshFor = (orig => function (o) { const M = orig.apply(this, arguments); if (s3Style() !== 'low') return M; return s3LowMesh(M, S3.scene.low || 6); })(s3MeshFor);
s3Flat = (orig => function (o) { return s3Style() === 'low' || orig.apply(this, arguments); })(s3Flat);

/* ---------- blocky: the model is filled with little cubes, each with a pixel texture ---------- */
// colour lookup for a triangle: the material colour times the texture at that spot
function s3Painter(o, M) {
  const base = new THREE.Color(o.mat.color), b = [Math.round(base.r * 255), Math.round(base.g * 255), Math.round(base.b * 255)];
  // THREE.Color keeps linear values; turn back to sRGB bytes
  const lin = new THREE.Color(o.mat.color).convertLinearToSRGB(); b[0] = Math.round(lin.r * 255); b[1] = Math.round(lin.g * 255); b[2] = Math.round(lin.b * 255);
  const kind = o.mat.tex; let img = null, W = 0, H = 0;
  try { if (kind && kind !== 'none') { let src = null; if (kind === 'picture') { const m = MEDIA[o.mat.img]; src = m && m.el; } else src = s3TexCanvas(kind); if (src) { W = 128; H = 128; const c = newLayerCanvas(W, H); c.getContext('2d').drawImage(src, 0, 0, W, H); img = c.getContext('2d').getImageData(0, 0, W, H).data; } } } catch (e) { img = null; }
  const ts = o.mat.texScale || 1;
  return (tri, wa, wb, wc) => {
    if (!img) return b;
    const [A, B, C] = M.t[tri].map(i => M.v[i]);
    const n = [(B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])].map(Math.abs);
    const ax = n[0] > n[1] && n[0] > n[2] ? 0 : n[1] > n[2] ? 1 : 2, p = [0, 1, 2].map(k => A[k] * wa + B[k] * wb + C[k] * wc);
    const [s_, t_] = ax === 0 ? [p[2], p[1]] : ax === 1 ? [p[0], p[2]] : [p[0], p[1]];
    let u = ((s_ + .5) * ts) % 1, v = ((t_ + .5) * ts) % 1; if (u < 0) u += 1; if (v < 0) v += 1;
    const i = ((Math.floor((1 - v) * H) % H) * W + Math.floor(u * W) % W) * 4;
    return [img[i] * b[0] / 255 | 0, img[i + 1] * b[1] / 255 | 0, img[i + 2] * b[2] / 255 | 0];
  };
}
// fills a grid of cubes from triangles (V are the points already in the space we want)
function s3Voxelize(V, T, cell, paint, maxCells) {
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const p of V) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); }
  maxCells = maxCells || 160;
  const span = Math.max(...mx.map((v, k) => v - mn[k])); if (span / cell > maxCells) cell = span / maxCells;
  const g0 = mn.map(v => Math.floor(v / cell + 1e-6) * cell), N = mx.map((v, k) => Math.max(1, Math.ceil((v - g0[k]) / cell - 1e-6)));
  const [nx, ny, nz] = N, fill = new Uint8Array(nx * ny * nz), col = new Uint32Array(nx * ny * nz), I = (x, y, z) => (y * nz + z) * nx + x;
  const pack = c => (c[0] << 16) | (c[1] << 8) | c[2];
  // surface: walk over each triangle in small steps and colour the cubes it passes
  for (let t = 0; t < T.length; t++) {
    const [A, B, C] = T[t].map(i => V[i]), l = Math.max(Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), Math.hypot(C[0] - A[0], C[1] - A[1], C[2] - A[2]), Math.hypot(C[0] - B[0], C[1] - B[1], C[2] - B[2]));
    const s = Math.max(1, Math.ceil(l / cell * 2));
    for (let i = 0; i <= s; i++) for (let j = 0; j <= s - i; j++) {
      const wb = i / s, wc = j / s, wa = 1 - wb - wc, p = [0, 1, 2].map(k => A[k] * wa + B[k] * wb + C[k] * wc);
      const x = Math.min(nx - 1, Math.max(0, Math.floor((p[0] - g0[0]) / cell))), y = Math.min(ny - 1, Math.max(0, Math.floor((p[1] - g0[1]) / cell))), z = Math.min(nz - 1, Math.max(0, Math.floor((p[2] - g0[2]) / cell)));
      const k = I(x, y, z); if (!fill[k]) { fill[k] = 2; col[k] = pack(paint(t, wa, wb, wc)); }
    }
  }
  // inside: a line along x through each cube row; between crossings it is inside
  const rows = new Map();
  for (let t = 0; t < T.length; t++) {
    const [A, B, C] = T[t].map(i => V[i]), y0 = Math.min(A[1], B[1], C[1]), y1 = Math.max(A[1], B[1], C[1]), z0 = Math.min(A[2], B[2], C[2]), z1 = Math.max(A[2], B[2], C[2]);
    const d = (B[1] - A[1]) * (C[2] - A[2]) - (C[1] - A[1]) * (B[2] - A[2]); if (Math.abs(d) < 1e-12) continue;
    for (let y = Math.max(0, Math.floor((y0 - g0[1]) / cell)); y <= Math.min(ny - 1, Math.floor((y1 - g0[1]) / cell)); y++) for (let z = Math.max(0, Math.floor((z0 - g0[2]) / cell)); z <= Math.min(nz - 1, Math.floor((z1 - g0[2]) / cell)); z++) {
      const py = g0[1] + (y + .5137) * cell, pz = g0[2] + (z + .4931) * cell;
      const wb = ((py - A[1]) * (C[2] - A[2]) - (C[1] - A[1]) * (pz - A[2])) / d, wc = ((B[1] - A[1]) * (pz - A[2]) - (py - A[1]) * (B[2] - A[2])) / d, wa = 1 - wb - wc;
      if (wa < 0 || wb < 0 || wc < 0) continue;
      const x = A[0] * wa + B[0] * wb + C[0] * wc, key = y * nz + z; if (!rows.has(key)) rows.set(key, []); rows.get(key).push(x);
    }
  }
  for (const [key, xs] of rows) {
    if (xs.length < 2) continue; xs.sort((a, b) => a - b); const y = Math.floor(key / nz), z = key % nz;
    for (let i = 0; i + 1 < xs.length; i += 2) { const a = Math.max(0, Math.ceil((xs[i] - g0[0]) / cell - .5)), b = Math.min(nx - 1, Math.floor((xs[i + 1] - g0[0]) / cell - .5)); for (let x = a; x <= b; x++) { const k = I(x, y, z); if (!fill[k]) fill[k] = 1; } }
  }
  // inside cubes take the colour of a nearby surface cube
  for (let k = 0; k < fill.length; k++) if (fill[k] === 1) { const x = k % nx, z = Math.floor(k / nx) % nz, y = Math.floor(k / nx / nz); let c = 0; for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const X = x + dx, Y = y + dy, Z = z + dz; if (X >= 0 && Y >= 0 && Z >= 0 && X < nx && Y < ny && Z < nz && fill[I(X, Y, Z)] === 2) { c = col[I(X, Y, Z)]; break; } } col[k] = c || col.find((v, i) => fill[i] === 2) || 0x999999; }
  return { fill, col, N, g0, cell, I };
}
function s3PixelTex() {
  if (S3T.pixTex) return S3T.pixTex;
  const c = newLayerCanvas(16, 16), x = c.getContext('2d'), r = rng(77);
  for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const v = 205 + Math.floor(r() * 50) - (i === 0 || j === 0 ? 18 : 0); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i, j, 1, 1); }
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.encoding = THREE.sRGBEncoding; t.generateMipmaps = false;
  return S3T.pixTex = t;
}
function s3VoxOf(o) {
  const M = s3BaseMesh(o), s = o.scl, V = M.v.map(p => [p[0] * s[0], p[1] * s[1], p[2] * s[2]]);
  return s3Voxelize(V, M.t, 1 / (S3.scene.vox || 16), s3Painter(o, M), 96);
}
function s3BuildVox(o) {
  const old = S3T.meshes.get(o.id); if (old) { S3T.sc.remove(old); old.geometry.dispose(); if (old.material.dispose) old.material.dispose(); }
  const G = s3VoxOf(o), { fill, col, N, g0, cell, I } = G, [nx, ny, nz] = N, list = [];
  const open = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz || !fill[I(x, y, z)];
  for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { const k = I(x, y, z); if (fill[k] && (open(x + 1, y, z) || open(x - 1, y, z) || open(x, y + 1, z) || open(x, y - 1, z) || open(x, y, z + 1) || open(x, y, z - 1))) list.push(k); }
  const mat = new THREE.MeshStandardMaterial({ map: s3PixelTex(), roughness: .85, metalness: o.mat.metal / 100 * .6, transparent: o.mat.opacity < 100, opacity: o.mat.opacity / 100 });
  if (o.mat.glow > 0) { mat.emissive = new THREE.Color(o.mat.glowColor); mat.emissiveIntensity = o.mat.glow / 40; }
  const me = new THREE.InstancedMesh(new THREE.BoxGeometry(cell, cell, cell), mat, Math.max(1, list.length)), m4 = new THREE.Matrix4(), c3 = new THREE.Color();
  list.forEach((k, i) => { const x = k % nx, z = Math.floor(k / nx) % nz, y = Math.floor(k / nx / nz); m4.makeTranslation(g0[0] + (x + .5) * cell, g0[1] + (y + .5) * cell, g0[2] + (z + .5) * cell); me.setMatrixAt(i, m4); const v = col[k]; c3.setRGB((v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255).convertSRGBToLinear(); me.setColorAt(i, c3); });
  me.count = list.length; me.instanceMatrix.needsUpdate = true; if (me.instanceColor) me.instanceColor.needsUpdate = true;
  me.castShadow = me.receiveShadow = true; me.userData.id = o.id; me.userData.vox = true; me.userData.scl = o.scl.slice();
  // an unseen box the size of the model, so framing, picking outlines and "To ground" know how big it is
  const bw = nx * cell, bh = ny * cell, bd = nz * cell, hull = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), new THREE.MeshBasicMaterial()); hull.position.set(g0[0] + bw / 2, g0[1] + bh / 2, g0[2] + bd / 2); hull.visible = false; me.add(hull);
  me.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(g0[0] + bw / 2, g0[1] + bh / 2, g0[2] + bd / 2), Math.hypot(bw, bh, bd) / 2 + cell);
  S3T.sc.add(me); S3T.meshes.set(o.id, me); s3Place(o); return me;
}
s3Build = (orig => function (o) { return s3Style() === 'block' ? s3BuildVox(o) : orig.apply(this, arguments); })(s3Build);
s3Place = (orig => function (o, vals) { orig.apply(this, arguments); const me = S3T.meshes.get(o.id); if (me && me.userData.vox) { const v = vals || o; me.scale.set(...v.scl.map((x, k) => x / (me.userData.scl[k] || 1))); } })(s3Place);
// moving a point or resizing in Blocky rebuilds the cubes once the finger lifts
let s3VoxT = 0;
function s3VoxLater(o) { if (s3Style() !== 'block') return; clearTimeout(s3VoxT); s3VoxT = setTimeout(() => { s3Build(o); s3Render(); }, 120); }
s3Save = (orig => function () { orig.apply(this, arguments); if (s3Style() === 'block' && S3.mode !== 'anim') for (const o of S3.scene.objs) { const me = S3T.meshes.get(o.id); if (me && me.userData.vox && me.userData.scl.join() !== o.scl.join()) s3VoxLater(o); } })(s3Save);

function s3SetStyle(st) {
  if (st === s3Style()) return; s3Snap(); S3.scene.style = st; if (st === 'block') S3.pts = false;
  toast(st === 'block' ? 'Blocky: everything is made of little cubes' : st === 'low' ? 'Low poly: flat faces, fewer points' : 'Normal: smooth shapes');
  s3RebuildAll(); s3StyleBar(); s3ToolBar(); s3Panel(); s3Save();
}
function s3StyleBar() {
  const el = $('.s3style', S3.root); if (!el) return; el.innerHTML = '';
  for (const [v, l, ic] of S3_STYLES) el.append(h('button', { class: v === s3Style() ? 'on' : '', title: l, html: icon(ic) + '<span>' + l + '</span>', onclick: () => s3SetStyle(v) }));
}
s3BuildUI = (orig => function () { orig.apply(this, arguments); const top = $('.s3top', S3.root), sec = $('.secbtn', top); const st = h('div', { class: 's3style' }); sec.after(st); s3StyleBar(); })(s3BuildUI);
open3D = (orig => async function () { await orig.apply(this, arguments); if (S3.root) s3StyleBar(); })(open3D);
// settings for the look, in the World tab
s3PWorld = (orig => function (b) {
  b.append(grp('Look', [row('Style', segBox({ options: S3_STYLES.map(([v, l]) => ({ v, l })), value: s3Style(), onChange: s3SetStyle })),
    s3Style() === 'low' ? rangeRow('Detail', { min: 2, max: 20, step: 1, value: S3.scene.low || 6, onInput: (v, f) => { S3.scene.low = v; if (f) { s3RebuildAll(); s3Save(); } } }) : null,
    s3Style() === 'block' ? rangeRow('Cubes per unit', { min: 4, max: 48, step: 1, value: S3.scene.vox || 16, onInput: (v, f) => { S3.scene.vox = v; if (f) { s3RebuildAll(); s3Save(); } } }) : null,
    s3Style() === 'block' ? h('div', { class: 'hint' }, '16 cubes per unit is like Minecraft pixels: a 1 unit cube becomes 16 x 16 x 16.') : null]));
  orig.apply(this, arguments);
})(s3PWorld);
// Points work on smooth and low poly shapes
s3ToolBar = (orig => function () { orig.apply(this, arguments); if (s3Style() === 'block') { const b = [...$$('.s3chip', S3.root)].find(x => x.textContent === 'Points'); if (b) b.remove(); } })(s3ToolBar);
