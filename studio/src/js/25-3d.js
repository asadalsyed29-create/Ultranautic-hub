/* ================= Nautic Studio: 3D Model and 3D Animate ================= */
/* one shared scene: build it in 3D Model, move it over time in 3D Animate. Everything stays on this device. */
const S3 = { on: false, mode: 'model', scene: null, sel: null, tool: 'move', axis: 'free', snap: false, undo: [], redo: [], t: 0, playing: false, pts: false, soft: 30 };
function s3New() { return { v: 1, objs: [], cam: { tx: 0, ty: .6, tz: 0, yaw: .7, pitch: .45, dist: 7, fov: 50 }, camKf: [], dur: 6, fps: 30, sky: 'day', ground: true, sun: 60, sunAng: 40 }; }
function s3Obj(shape, q) {
  const id = uid();
  return { id, name: (M3.NAMES[shape] || shape), shape, q: q || s3Defaults(shape), mesh: null, pos: [0, .5, 0], rot: [0, 0, 0], scl: [1, 1, 1], mat: { color: '#c9ccd2', rough: 55, metal: 0, opacity: 100, glow: 0, glowColor: '#ffffff', tex: 'none', texScale: 1, flat: false, img: null }, vis: true, lock: false, group: null, kf: {} };
}
function s3Defaults(shape) { const s = M3.SHAPES[shape], q = {}; if (s) for (const k in s.p) q[k] = s.p[k][0]; return q; }
// extra starting shapes made here
Object.assign(M3.SHAPES, {
  Plane: { p: { Points: [8, 1, 64, 1] }, make: q => { const n = q.Points, v = [], t = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) v.push([i / n - .5, 0, j / n - .5]); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; t.push([a, a + n + 1, a + 1], [a + 1, a + n + 1, a + n + 2]); } return { v, t, o: 1 }; } },
  Disc: { p: { Sides: [32, 3, 96, 1] }, make: q => { const v = [[0, 0, 0]], t = [], n = q.Sides; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; v.push([Math.cos(a) * .5, 0, Math.sin(a) * .5]); } for (let i = 0; i < n; i++) t.push([0, 1 + (i + 1) % n, 1 + i]); return { v, t, o: 1 }; } },
  'Corner wedge': { p: {}, make: () => ({ v: [[-.5, -.5, -.5], [.5, -.5, -.5], [.5, -.5, .5], [-.5, -.5, .5], [.5, .5, -.5]], t: [[0, 2, 1], [0, 3, 2], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]] }) },
  Rock: { p: { Detail: [2, 1, 3, 1], Bumps: [25, 0, 60, 1], Seed: [1, 1, 99, 1] }, make: q => { let M = M3.cubeMesh(2); for (let i = 0; i < q.Detail + 1; i++) M = M3.subdivide(M); const r = rng(q.Seed * 131), W = Array.from({ length: 7 }, (_, k) => [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1, 1.5 + k * .9, r() * 6]); M.v = M.v.map(p => { const l = Math.hypot(...p) || 1, d = p.map(x => x / l); let b = 0; W.forEach(([a, b2, c, f, ph], k) => b += Math.sin((d[0] * a + d[1] * b2 + d[2] * c) * f + ph) / (k + 1)); const n = .5 * (1 + b * q.Bumps / 160); return [d[0] * n, d[1] * n * .8, d[2] * n]; }); return M3.fit(M, true); } },
  Terrain: { p: { Points: [40, 8, 96, 1], Hills: [30, 0, 100, 1], Seed: [1, 1, 99, 1] }, make: q => { const n = q.Points, v = [], t = [], r = rng(q.Seed * 71), ph = Array.from({ length: 8 }, () => [r() * 6, r() * 6, 1 + r() * 4]); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = i / n - .5, z = j / n - .5; let y = 0; ph.forEach(([a, b, f], k) => y += Math.sin(x * f * 6 + a) * Math.cos(z * f * 6 + b) / (k + 1)); v.push([x, y * q.Hills / 400, z]); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; t.push([a, a + n + 1, a + 1], [a + 1, a + n + 1, a + n + 2]); } return { v, t, o: 1 }; } },
  Icosphere: { p: { Detail: [2, 0, 4, 1] }, make: q => { const g = (1 + Math.sqrt(5)) / 2; let v = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]], t = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]; let M = { v, t }; for (let i = 0; i < q.Detail; i++) M = M3.subdivide(M); M.v = M.v.map(p => { const l = Math.hypot(...p); return p.map(x => x / l * .5); }); return M; } }
});
Object.assign(M3.ICON, { Plane: '<path d="M2 16l10-6 10 6-10 6z"/>', Disc: '<ellipse cx="12" cy="13" rx="9" ry="4"/>', 'Corner wedge': '<path d="M4 19h16v-6L20 5z M4 19L20 5"/>', Rock: '<path d="M4 16l3-8 6-3 6 4 1 7-8 4z"/>', Terrain: '<path d="M2 18l5-7 4 4 4-7 7 10z"/>', Icosphere: '<path d="M12 3l8 5v8l-8 5-8-5V8z M4 8l8 4 8-4 M12 12v9"/>' });
const S3_ORDER = ['Cube', 'Wedge', 'Corner wedge', 'Cylinder', 'Sphere', 'Icosphere', 'Cone', 'Plane', 'Disc', 'Pyramid', 'Prism', 'Capsule', 'Dome', 'Gem', 'Donut', 'Tube', 'Bowl', 'Spring', 'Knot', 'Star', 'Heart', 'Arch', 'Stairs', 'Cross', 'Rock', 'Terrain', 'Outline', 'Spin'];

/* ---------- textures (painted in code, tile seamlessly) ---------- */
const S3_TEX = { none: 'Plain', wood: 'Wood', planks: 'Planks', bricks: 'Bricks', stone: 'Stone tiles', marble: 'Marble', concrete: 'Concrete', metal: 'Brushed metal', plate: 'Metal plate', rust: 'Rust', grass: 'Grass', sand: 'Sand', fabric: 'Fabric', tiles: 'Bathroom tiles', carbon: 'Carbon fiber', lava: 'Lava', ice: 'Ice', checker: 'Checks', picture: 'Your picture' };
const S3_TEXC = {};
function s3Noise(seed) { const r = rng(seed), g = Array.from({ length: 64 * 64 }, () => r()); const at = (x, y) => g[((y & 63) * 64) + (x & 63)]; return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return lerp(lerp(at(xi, yi), at(xi + 1, yi), sx), lerp(at(xi, yi + 1), at(xi + 1, yi + 1), sx), sy); }; }
function s3Fbm(n, x, y, o) { let v = 0, a = .5, f = 1; for (let i = 0; i < (o || 5); i++) { v += n(x * f, y * f) * a; a *= .5; f *= 2; } return v; }
function s3TexCanvas(kind) {
  if (S3_TEXC[kind]) return S3_TEXC[kind];
  const S = 512, c = newLayerCanvas(S, S), x = c.getContext('2d'), img = x.createImageData(S, S), d = img.data, n = s3Noise(kind.length * 97 + 3), n2 = s3Noise(kind.length * 31 + 11);
  const put = (i, r, g, b) => { d[i] = clamp255(r); d[i + 1] = clamp255(g); d[i + 2] = clamp255(b); d[i + 3] = 255; };
  const tile = 8, k = tile / S; // noise repeats every 64 cells; sample on a wrapped grid so it tiles
  for (let y = 0; y < S; y++) for (let X = 0; X < S; X++) {
    const i = (y * S + X) * 4, u = X * k, v = y * k, f = s3Fbm(n, u, v), f2 = s3Fbm(n2, u * 4, v * 4, 3);
    switch (kind) {
      case 'wood': { const ring = Math.sin((v * 3 + f * 6) * Math.PI * 1.2) * .5 + .5, gr = f2 * .25; const t = ring * .55 + gr; put(i, 120 + t * 70, 72 + t * 45, 38 + t * 22); break; }
      case 'planks': { const row = Math.floor(v / 1.5), off = (row * 37 % 7) / 7 * 8, pu = (u + off) % 8, seam = (v % 1.5 < .04 || pu % 4 < .03) ? .45 : 1; const ring = Math.sin((u * .5 + f * 4 + row) * Math.PI * 2) * .5 + .5, t = (ring * .4 + f2 * .3 + (row * 13 % 5) / 20) * seam; put(i, (130 + t * 70) * seam, (84 + t * 45) * seam, (46 + t * 25) * seam); break; }
      case 'bricks': { const bh = 1, bw = 2, row = Math.floor(v / bh), bu = (u + (row % 2) * bw / 2) % bw, mort = (v % bh < .1 || bu < .1); const tone = (Math.floor((u + (row % 2)) / bw) * 7 + row * 13) % 5 / 5; if (mort) put(i, 170 + f2 * 30, 165 + f2 * 30, 155 + f2 * 30); else put(i, 140 + tone * 30 + f2 * 40 - f * 30, 60 + tone * 15 + f2 * 20, 45 + f2 * 18); break; }
      case 'stone': { const cu = u % 2, cv = v % 2, edge = Math.min(cu, cv, 2 - cu, 2 - cv) < .06; const t = f * .6 + f2 * .3; put(i, edge ? 70 : 120 + t * 80, edge ? 70 : 118 + t * 78, edge ? 72 : 112 + t * 72); break; }
      case 'marble': { const vein = Math.abs(Math.sin((u + v + f * 8) * 1.3)); const t = Math.pow(vein, .25); put(i, 200 + t * 50 - f2 * 20, 198 + t * 50 - f2 * 20, 195 + t * 52 - f2 * 18); break; }
      case 'concrete': { const t = f * .5 + f2 * .4 + (n2(u * 30, v * 30) > .93 ? -.3 : 0); put(i, 125 + t * 70, 125 + t * 70, 122 + t * 68); break; }
      case 'metal': { const s = s3Fbm(n2, u * .2, v * 30, 3); put(i, 150 + s * 70, 152 + s * 70, 158 + s * 70); break; }
      case 'plate': { const cu = u % 4, cv = v % 4, seam = Math.min(cu, cv) < .05, bolt = Math.hypot(cu - .3, cv - .3) < .12; const t = f2 * .3 + f * .2; put(i, seam ? 70 : bolt ? 190 : 130 + t * 60, seam ? 72 : bolt ? 190 : 134 + t * 60, seam ? 76 : bolt ? 195 : 140 + t * 60); break; }
      case 'rust': { const t = f * .7 + f2 * .3, rs = smooth01(.45, .6, f); put(i, lerp(120, 150, rs) + t * 50, lerp(122, 70, rs) + t * 25, lerp(126, 35, rs) + t * 10); break; }
      case 'grass': { const bl = n2(u * 20, v * 6), t = f * .5 + bl * .5; put(i, 50 + t * 50, 95 + t * 80, 30 + t * 30); break; }
      case 'sand': { const rip = Math.sin((v * 2 + f * 3) * Math.PI) * .15, t = f2 * .5 + rip + n2(u * 40, v * 40) * .2; put(i, 200 + t * 40, 175 + t * 38, 125 + t * 30); break; }
      case 'fabric': { const wv = ((X >> 2) + (y >> 2)) % 2 ? Math.sin(X * .8) : Math.sin(y * .8), t = wv * .1 + f2 * .2; put(i, 80 + t * 60, 92 + t * 60, 130 + t * 60); break; }
      case 'tiles': { const cu = u % 1, cv = v % 1, gr = cu < .05 || cv < .05; const t = f2 * .1; put(i, gr ? 180 : 225 + t * 30, gr ? 182 : 232 + t * 25, gr ? 185 : 236 + t * 20); break; }
      case 'carbon': { const cu = Math.floor(X / 8), cv = Math.floor(y / 8), dir = (cu + cv) % 2, s = dir ? Math.sin((X % 8) / 8 * Math.PI) : Math.sin((y % 8) / 8 * Math.PI); put(i, 25 + s * 40, 27 + s * 40, 30 + s * 42); break; }
      case 'lava': { const cr = smooth01(.42, .5, f), glow = 1 - cr; put(i, 40 + glow * 215, 20 + glow * 110 * (f2 + .3), 15 + glow * 20); break; }
      case 'ice': { const t = f * .6 + f2 * .4, cr = Math.abs(n2(u * 3, v * 3) - .5) < .02; put(i, cr ? 240 : 170 + t * 60, cr ? 250 : 210 + t * 40, cr ? 255 : 235 + t * 20); break; }
      case 'checker': { const ch = (Math.floor(u) + Math.floor(v)) % 2; put(i, ch ? 230 : 40, ch ? 230 : 40, ch ? 230 : 44); break; }
      default: put(i, 255, 255, 255);
    }
  }
  x.putImageData(img, 0, 0); S3_TEXC[kind] = c; return c;
}
function s3Bump(kind) { const key = kind + ':bump'; if (S3_TEXC[key]) return S3_TEXC[key]; const s = s3TexCanvas(kind), c = newLayerCanvas(s.width, s.height), x = c.getContext('2d'); x.filter = 'grayscale(1) contrast(1.3)'; x.drawImage(s, 0, 0); S3_TEXC[key] = c; return c; }

/* ---------- three.js setup ---------- */
function s3Load() {
  if (window.THREE) return Promise.resolve();
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'lib/three.min.js'; s.onload = res; s.onerror = () => rej(new Error('Could not load the 3D engine')); document.head.append(s); });
}
const S3T = { meshes: new Map(), texCache: new Map() };
function s3InitGL(canvas) {
  THREE.ColorManagement.legacyMode = false;
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, alpha: false });
  R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .95;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.physicallyCorrectLights = false;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .05, 2000);
  const hemi = new THREE.HemisphereLight(0xdfeaff, 0x404038, .55); sc.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2dc, 1.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; const sh = sun.shadow.camera; sh.left = -12; sh.right = 12; sh.top = 12; sh.bottom = -12; sh.near = .5; sh.far = 80; sc.add(sun, sun.target);
  // reflections: a soft studio made of a sky dome and a few bright panels
  const pm = new THREE.PMREMGenerator(R), envS = new THREE.Scene(), dome = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: {}, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float y=p.y*.5+.5;vec3 c=mix(vec3(.18,.17,.16),vec3(.75,.82,.95),smoothstep(.35,.75,y));gl_FragColor=vec4(c,1.);}' }));
  envS.add(dome); for (const [x, y, z, s] of [[8, 9, 4, 6], [-9, 6, -5, 4], [0, 12, -9, 5]]) { const pnl = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.6), side: THREE.DoubleSide })); pnl.position.set(x, y, z); pnl.lookAt(0, 0, 0); envS.add(pnl); }
  sc.environment = pm.fromScene(envS, .04).texture;
  // ground and grid
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x5f646b, roughness: .95 }); const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 64), groundMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.name = '~ground'; sc.add(ground);
  const grid = new THREE.GridHelper(40, 40, 0x5a6068, 0x6c7178); grid.position.y = .002; grid.material.transparent = true; grid.material.opacity = .5; sc.add(grid);
  // selection outline box and point dots
  const box = new THREE.BoxHelper(undefined, 0x4c9dff); box.visible = false; sc.add(box);
  const dots = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xffffff, size: 9, sizeAttenuation: false, depthTest: false })); dots.renderOrder = 10; dots.visible = false; sc.add(dots);
  Object.assign(S3T, { R, sc, cam, hemi, sun, ground, grid, box, dots, pm });
}
function s3Sky() {
  const sky = S3.scene.sky, cols = { day: [0x9cc7f0, 0xdfeaff, 0x404038, 1.25, 0xfff2dc], sunset: [0xe8a07a, 0xffd2b0, 0x3a2a30, 1.3, 0xffb27a], night: [0x0b1226, 0x6a7cb8, 0x101018, .5, 0x9fb4ff], studio: [0x2a2c30, 0xffffff, 0x303030, 1.4, 0xffffff], white: [0xf4f5f7, 0xffffff, 0xb0b0b0, 1.2, 0xffffff] }[sky] || [0x9cc7f0, 0xdfeaff, 0x404038, 1.6, 0xfff2dc];
  S3T.sc.background = new THREE.Color(cols[0]); S3T.sc.fog = sky === 'studio' || sky === 'white' ? null : new THREE.Fog(cols[0], 30, 90);
  S3T.hemi.color.setHex(cols[1]); S3T.hemi.groundColor.setHex(cols[2]); S3T.hemi.intensity = .45; S3T.sun.intensity = cols[3] * (S3.scene.sun / 60); S3T.sun.color.setHex(cols[4]);
  const a = S3.scene.sunAng * Math.PI / 180; S3T.sun.position.set(Math.cos(a) * 10, 6 + Math.sin(a) * 8, Math.sin(a) * 6 + 6);
  S3T.ground.visible = S3T.grid.visible = !!S3.scene.ground; S3T.ground.material.color.setHex(sky === 'white' ? 0xc8c9cc : sky === 'night' ? 0x1a1c22 : sky === 'studio' ? 0x3a3c40 : 0x5f646b);
}
function s3BaseMesh(o) { return o.mesh || (M3.SHAPES[o.shape] ? M3.SHAPES[o.shape].make(o.q) : M3.cubeMesh(2)); }
function s3MeshFor(o) { return s3BaseMesh(o); }
function s3Flat(o) { return !!o.mat.flat; }
function s3Geom(o) {
  const M = s3MeshFor(o);
  const g = new THREE.BufferGeometry(), pos = new Float32Array(M.t.length * 9), uv = new Float32Array(M.t.length * 6);
  let k = 0, u = 0;
  for (const [a, b, c] of M.t) for (const i of [a, b, c]) { const p = M.v[i]; pos[k++] = p[0]; pos[k++] = p[1]; pos[k++] = p[2]; }
  // box projection for the textures
  for (let t = 0; t < M.t.length; t++) { const [a, b, c] = M.t[t].map(i => M.v[i]); const n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])].map(Math.abs); const ax = n[0] > n[1] && n[0] > n[2] ? 0 : n[1] > n[2] ? 1 : 2; for (const p of [a, b, c]) { const [s_, t_] = ax === 0 ? [p[2], p[1]] : ax === 1 ? [p[0], p[2]] : [p[0], p[1]]; uv[u++] = s_ + .5; uv[u++] = t_ + .5; } }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals(); if (!s3Flat(o)) s3SmoothNormals(g);
  return g;
}
// smooth shading: average normals of points that sit in the same place, unless the edge is sharp
function s3SmoothNormals(g) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, map = new Map(), N = p.length / 3, fn = [];
  for (let t = 0; t < N; t += 3) { const ax = p[t * 3 + 3] - p[t * 3], ay = p[t * 3 + 4] - p[t * 3 + 1], az = p[t * 3 + 5] - p[t * 3 + 2], bx = p[t * 3 + 6] - p[t * 3], by = p[t * 3 + 7] - p[t * 3 + 1], bz = p[t * 3 + 8] - p[t * 3 + 2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = Math.hypot(x, y, z) || 1; fn.push([x / l, y / l, z / l]); }
  for (let i = 0; i < N; i++) { const k = Math.round(p[i * 3] * 1e4) + ',' + Math.round(p[i * 3 + 1] * 1e4) + ',' + Math.round(p[i * 3 + 2] * 1e4); if (!map.has(k)) map.set(k, []); map.get(k).push(i); }
  const cosT = Math.cos(50 * Math.PI / 180);
  for (const list of map.values()) for (const i of list) { const f = fn[Math.floor(i / 3)]; let x = 0, y = 0, z = 0; for (const j of list) { const g2 = fn[Math.floor(j / 3)]; if (f[0] * g2[0] + f[1] * g2[1] + f[2] * g2[2] >= cosT) { x += g2[0]; y += g2[1]; z += g2[2]; } } const l = Math.hypot(x, y, z) || 1; n[i * 3] = x / l; n[i * 3 + 1] = y / l; n[i * 3 + 2] = z / l; }
  g.attributes.normal.needsUpdate = true;
}
function s3Tex(kind, img, bump, ck) {
  const keyed = kind === 'picture' && ck && ck.on, key = kind + (bump ? ':b' : '') + (kind === 'picture' ? ':' + img : '') + (keyed ? ':k' + ck.color + ck.sim + ck.soft : '');
  if (S3T.texCache.has(key)) return S3T.texCache.get(key);
  let src; if (kind === 'picture') { const m = img && MEDIA[img]; if (!m || !m.el) return null; src = keyed ? chromaKeyCanvas(m.el, ck.color, ck.sim, ck.soft, 50) : m.el; } else src = bump ? s3Bump(kind) : s3TexCanvas(kind);
  const t = new THREE.CanvasTexture(src); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (!bump) t.encoding = THREE.sRGBEncoding;
  S3T.texCache.set(key, t); return t;
}
function s3Material(o) {
  const m = o.mat, M = new THREE.MeshStandardMaterial({ color: new THREE.Color(m.color), roughness: m.rough / 100, metalness: m.metal / 100, transparent: m.opacity < 100, opacity: m.opacity / 100, side: o.shape === 'Plane' || o.shape === 'Disc' || o.shape === 'Terrain' ? THREE.DoubleSide : THREE.FrontSide, flatShading: s3Flat(o) });
  if (m.glow > 0) { M.emissive = new THREE.Color(m.glowColor); M.emissiveIntensity = m.glow / 25; }
  if (m.tex && m.tex !== 'none') { const t = s3Tex(m.tex, m.img, false, m.ck); if (t && m.tex === 'picture' && m.ck && m.ck.on) { M.transparent = true; M.alphaTest = .02; M.side = THREE.DoubleSide; } if (t) { t.repeat.set(m.texScale, m.texScale); M.map = t; if (m.tex !== 'picture') { const b = s3Tex(m.tex, null, true); b.repeat.set(m.texScale, m.texScale); M.bumpMap = b; M.bumpScale = .015; } } }
  return M;
}
function s3Build(o) {
  const old = S3T.meshes.get(o.id); if (old) { S3T.sc.remove(old); old.geometry.dispose(); old.material.dispose(); }
  const me = new THREE.Mesh(s3Geom(o), s3Material(o)); me.castShadow = me.receiveShadow = true; me.userData.id = o.id;
  S3T.sc.add(me); S3T.meshes.set(o.id, me); s3Place(o); return me;
}
function s3Place(o, vals) {
  const me = S3T.meshes.get(o.id); if (!me) return; const v = vals || o;
  me.position.set(...v.pos); me.rotation.set(...v.rot.map(a => a * Math.PI / 180)); me.scale.set(...v.scl); me.visible = o.vis !== false;
  if (vals && vals.opacity != null) { me.material.opacity = vals.opacity / 100; me.material.transparent = vals.opacity < 100; }
  if (vals && vals.color) me.material.color.set(vals.color);
}
function s3RebuildAll() { for (const [id, me] of S3T.meshes) { S3T.sc.remove(me); me.geometry.dispose(); me.material.dispose(); } S3T.meshes.clear(); for (const o of S3.scene.objs) s3Build(o); s3Sky(); s3SelBox(); }
function s3ObjById(id) { return S3.scene.objs.find(o => o.id === id); }
function s3SelObj() { return S3.sel ? s3ObjById(S3.sel) : null; }

/* ---------- camera ---------- */
function s3CamApply(c) {
  c = c || S3.scene.cam; const cam = S3T.cam;
  cam.fov = c.fov; const cp = Math.cos(c.pitch), x = c.tx + Math.sin(c.yaw) * cp * c.dist, y = c.ty + Math.sin(c.pitch) * c.dist, z = c.tz + Math.cos(c.yaw) * cp * c.dist;
  cam.position.set(x, y, z); cam.lookAt(c.tx, c.ty, c.tz); cam.updateProjectionMatrix();
}
function s3Size() { const r = S3.stage.getBoundingClientRect(); S3T.R.setSize(Math.max(1, r.width), Math.max(1, r.height), false); S3T.cam.aspect = r.width / Math.max(1, r.height); S3T.cam.updateProjectionMatrix(); s3Render(); }
let s3Raf = 0;
function s3Render() { if (s3Raf || !S3.on) return; s3Raf = requestAnimationFrame(() => { s3Raf = 0; s3Draw(); }); }
function s3Draw() {
  if (!S3T.R) return;
  if (S3.mode === 'anim') s3ApplyTime(S3.t); else { for (const o of S3.scene.objs) s3Place(o); s3CamApply(); }
  S3T.box.visible = false; const so = s3SelObj(); if (so && S3T.meshes.get(so.id)) { S3T.box.setFromObject(S3T.meshes.get(so.id)); S3T.box.visible = !S3.rendering; }
  S3T.dots.visible = !!(S3.pts && so && !S3.rendering); if (S3T.dots.visible) s3Dots(so);
  S3T.R.render(S3T.sc, S3T.cam);
}
function s3SelBox() { s3Render(); }

/* ---------- undo ---------- */
function s3Commit() { S3.undo.push(JSON.stringify(S3.scene)); if (S3.undo.length > 80) S3.undo.shift(); S3.redo = []; s3Save(); s3UndoUI(); }
function s3Undo() { if (!S3.undo.length) return; S3.redo.push(JSON.stringify(S3.scene)); s3Restore(S3.undo.pop()); }
function s3Redo() { if (!S3.redo.length) return; S3.undo.push(JSON.stringify(S3.scene)); s3Restore(S3.redo.pop()); }
function s3Restore(s) { S3.scene = JSON.parse(s); if (S3.sel && !s3ObjById(S3.sel)) S3.sel = null; s3RebuildAll(); s3Panel(); s3UndoUI(); s3Save(); }
function s3UndoUI() { const u = $('#s3Undo'), r = $('#s3Redo'); if (u) u.disabled = !S3.undo.length; if (r) r.disabled = !S3.redo.length; }
let s3SaveT = 0;
function s3Save() { clearTimeout(s3SaveT); s3SaveT = setTimeout(() => dbPut('kv', 'scene3d', JSON.stringify(S3.scene)).catch(() => { }), 500); }
function s3Snap() { S3.undo.push(JSON.stringify(S3.scene)); if (S3.undo.length > 80) S3.undo.shift(); S3.redo = []; s3UndoUI(); }

/* ---------- open / close ---------- */
async function open3D(mode) {
  if (PLAY.on) pause();
  try { await s3Load(); } catch (e) { toast(e.message); return; }
  if (DW.on) await closeDraw(true);
  closeMusic();
  if (!S3.scene) { try { const s = await dbGet('kv', 'scene3d'); S3.scene = s ? JSON.parse(s) : null; } catch (e) { } if (!S3.scene) { S3.scene = s3New(); const o = s3Obj('Cube'); o.mat.color = '#d8a04a'; S3.scene.objs.push(o); } }
  S3.mode = mode || 'model';
  if (!S3.root) s3BuildUI();
  S3.root.style.display = ''; S3.on = true; S3.root.classList.toggle('anim', S3.mode === 'anim');
  $$('.s3sec button', S3.root).forEach(b => b.classList.toggle('on', b.dataset.s === S3.mode));
  s3RebuildAll(); s3Size(); s3Rail(); s3Panel(); s3TL(); s3UndoUI(); studioMark();
}
function close3D() { if (!S3.root || !S3.on) return; S3.on = false; S3.playing = false; S3.root.style.display = 'none'; studioMark(); }

/* ---------- UI ---------- */
function s3BuildUI() {
  const root = h('div', { id: 's3d' });
  const top = h('div', { class: 's3top' }, studioSections(),
    h('button', { class: 'tb', id: 's3Undo', title: 'Undo', html: icon('undo'), onclick: s3Undo }), h('button', { class: 'tb', id: 's3Redo', title: 'Redo', html: icon('redo'), onclick: s3Redo }),
    h('div', { class: 'sp' }),
    h('button', { class: 'tb', title: 'Look at the picked object', html: icon('fit'), onclick: s3Focus }),
    h('button', { class: 'tb', title: 'File', html: icon('folder'), onclick: e => s3FileMenu(e.currentTarget) }, h('span', { class: 'hide-m' }, 'File')),
    h('button', { class: 'btn pri', onclick: s3SendMenu }, 'Send'));
  const rail = h('nav', { class: 's3rail' }), stage = h('div', { class: 's3stage' }), cv = h('canvas', { class: 's3view' }), tbar = h('div', { class: 's3tools' });
  stage.append(cv, tbar);
  const side = h('aside', { class: 's3side' }, h('nav', { class: 's3tabs' }), h('div', { class: 's3body' }));
  const tl = h('div', { class: 's3tl' });
  root.append(top, rail, stage, side, tl); document.body.append(root);
  S3.root = root; S3.stage = stage; S3.cv = cv; S3.side = side; S3.tlEl = tl;
  s3InitGL(cv);
  new ResizeObserver(() => S3.on && s3Size()).observe(stage);
  s3Bind(stage);
  s3ToolBar();
}
function s3ToolBar() {
  const tb = $('.s3tools', S3.root); tb.innerHTML = '';
  const seg = (opts, val, on) => { const s = h('div', { class: 's3seg' }); for (const [v, l, ic] of opts) s.append(h('button', { class: v === val ? 'on' : '', html: ic ? icon(ic) : '', title: l, onclick: () => { on(v); s3ToolBar(); s3Render(); } }, ic ? '' : l)); return s; };
  tb.append(seg([['orbit', 'Look around', 'trot'], ['move', 'Move', 'tmove'], ['turn', 'Turn', 'rot90'], ['size', 'Size', 'tsize']], S3.tool, v => S3.tool = v),
    seg([['free', 'Free'], ['x', 'X'], ['y', 'Y'], ['z', 'Z']], S3.axis, v => S3.axis = v),
    h('button', { class: 's3chip' + (S3.snap ? ' on' : ''), onclick: () => { S3.snap = !S3.snap; s3ToolBar(); } }, 'Snap'),
    h('button', { class: 's3chip' + (S3.pts ? ' on' : ''), onclick: () => { S3.pts = !S3.pts; if (S3.pts && !s3SelObj()) toast('Pick an object first'); s3ToolBar(); s3Render(); } }, 'Points'));
}
function s3Rail() {
  const r = $('.s3rail', S3.root); r.innerHTML = '';
  const B = (l, ic, f) => r.append(h('button', { html: icon(ic), title: l, onclick: f }, h('span', null, l)));
  const o = s3SelObj();
  B('Add', 'plus', () => s3Tab('add'));
  if (o) { B('Shape', 'shape', () => s3Tab('obj')); B('Material', 'looks', () => s3Tab('mat')); B('Mesh tools', 'sliders', () => s3Tab('tools')); B('Copy', 'dup', s3Dup); B('Mirror copy', 'flipH', () => s3Dup(true)); B('Row of copies', 'grid', s3Array); B('To ground', 'bottom', s3Ground); B(o.vis === false ? 'Show' : 'Hide', o.vis === false ? 'eye' : 'eyeoff', () => { s3Snap(); o.vis = o.vis === false; s3Render(); s3Rail(); s3Save(); }); B('Delete', 'trash', s3Del); }
  B('Scene', 'layers', () => s3Tab('scene')); B('World', 'sky', () => s3Tab('world'));
  if (S3.mode === 'anim') { B('Key', 'key', s3KeyAll); B('Camera key', 'cam', s3KeyCam); }
}
let S3TAB = 'add';
function s3Tab(t) { S3TAB = t; s3Panel(); S3.side.classList.add('open'); }
function s3Panel() {
  if (!S3.side) return;
  const tabs = $('.s3tabs', S3.side), b = $('.s3body', S3.side), o = s3SelObj();
  const list = [['add', 'Add'], o ? ['obj', 'Object'] : null, o ? ['mat', 'Material'] : null, o ? ['tools', 'Mesh'] : null, ['scene', 'Scene'], ['world', 'World']].filter(Boolean);
  if (!list.some(x => x[0] === S3TAB)) S3TAB = 'add';
  tabs.innerHTML = ''; for (const [id, n] of list) tabs.append(h('button', { class: id === S3TAB ? 'on' : '', onclick: () => s3Tab(id) }, n));
  tabs.append(h('button', { class: 's3x', html: icon('close'), onclick: () => S3.side.classList.remove('open') }));
  const st = b.scrollTop; b.innerHTML = '';
  ({ add: s3PAdd, obj: s3PObj, mat: s3PMat, tools: s3PTools, scene: s3PScene, world: s3PWorld })[S3TAB](b, o);
  b.scrollTop = st; s3Rail();
}
function s3Ico(name) { return `<svg class="i" viewBox="0 0 24 24">${M3.ICON[name] || '<path d="M4 4h16v16H4z"/>'}</svg>`; }
function s3PAdd(b) {
  b.append(h('div', { class: 'sect' }, 'Shapes and meshes'));
  const g = h('div', { class: 's3grid' });
  for (const k of S3_ORDER) if (M3.SHAPES[k]) g.append(h('button', { class: 's3add', onclick: () => s3Add(k) }, h('span', { html: s3Ico(k) }), h('small', null, M3.NAMES[k] || k)));
  b.append(g);
  b.append(h('div', { class: 'note', style: { marginTop: '8px' } }, 'Every shape has settings (sides, detail, turns…). Mesh tools bend, twist, smooth and reshape them. Points lets you drag single points.'));
}
function s3Add(shape) {
  s3Snap(); const o = s3Obj(shape); const n = S3.scene.objs.length, c = S3.scene.cam; let x = c.tx, z = c.tz; for (let k = 0; k < 40 && S3.scene.objs.some(q => Math.hypot(q.pos[0] - x, q.pos[2] - z) < 1.1); k++) { x = c.tx + Math.cos(k * 2.4) * (1.2 + k * .15); z = c.tz + Math.sin(k * 2.4) * (1.2 + k * .15); } o.pos = [Math.round(x * 4) / 4, .5, Math.round(z * 4) / 4];
  if (shape === 'Plane' || shape === 'Terrain') { o.scl = [6, 1, 6]; o.pos = [0, .01, 0]; o.mat.color = '#7a9a5a'; }
  if (shape === 'Disc') o.pos = [0, .01, 0];
  o.mat.color = o.mat.color === '#c9ccd2' ? ['#d8a04a', '#4c9dff', '#e05a4f', '#5abf7a', '#c9ccd2', '#a77be0'][n % 6] : o.mat.color;
  S3.scene.objs.push(o); s3Build(o); S3.sel = o.id; s3Save(); S3TAB = 'obj'; s3Panel(); s3Render(); s3TL();
}
function s3Num(label, get, set, o = {}) { return row(label, numField({ value: get(), min: o.min ?? -1e4, max: o.max ?? 1e4, step: o.step || .05, dec: o.dec ?? 2, suf: o.suf || '', onInput: (v, f) => { if (f) s3Snap(); set(v); s3Render(); if (f) s3Save(); } })); }
function s3Vec(label, o, key, opts) { const r = h('div', { class: 's3vec' }, h('label', null, label)); ['X', 'Y', 'Z'].forEach((ax, i) => r.append(numField({ value: o[key][i], min: opts.min ?? -1e4, max: opts.max ?? 1e4, step: opts.step || .05, dec: opts.dec ?? 2, onInput: (v, f) => { if (f) s3Snap(); o[key][i] = v; s3Render(); if (f) { s3Save(); s3Panel(); } } }))); return r; }
function s3PObj(b, o) {
  b.append(row('Name', (() => { const i = h('input', { class: 'txt', value: o.name }); i.addEventListener('change', () => { o.name = i.value; s3Save(); }); i.addEventListener('keydown', e => e.stopPropagation()); return i; })()));
  b.append(s3Vec('Place', o, 'pos', {}), s3Vec('Turn', o, 'rot', { step: 1, dec: 1 }), s3Vec('Size', o, 'scl', { min: .001, step: .05 }));
  b.append(row('', h('button', { class: 'btn sm', onclick: () => { s3Snap(); const s = (o.scl[0] + o.scl[1] + o.scl[2]) / 3; o.scl = [s, s, s]; s3Render(); s3Panel(); s3Save(); } }, 'Even size'), h('button', { class: 'btn sm', onclick: () => { s3Snap(); o.rot = [0, 0, 0]; s3Render(); s3Panel(); s3Save(); } }, 'Reset turn')));
  const S = M3.SHAPES[o.shape];
  if (o.mesh) b.append(grp('Shape', [h('div', { class: 'hint' }, 'This mesh was reshaped, so its starting settings are locked.'), h('button', { class: 'btn sm', onclick: () => { s3Snap(); o.mesh = null; s3Build(o); s3Panel(); s3Save(); } }, 'Go back to the plain ' + (M3.NAMES[o.shape] || o.shape))]));
  else if (S && Object.keys(S.p).length) b.append(grp((M3.NAMES[o.shape] || o.shape) + ' settings', Object.keys(S.p).map(k => { const [, mn, mx, st] = S.p[k]; return rangeRow(k, { min: mn, max: mx, step: st, value: o.q[k], onInput: (v, f) => { o.q[k] = v; s3Build(o); s3Render(); if (f) s3Save(); } }); })));
  if (S && S.pad) b.append(h('div', { class: 'hint' }, S.pad === 'outline' ? 'Draw your own outline: tap Draw it, then drag on the pad.' : 'Draw half of a side view: it spins around to make a vase, bottle or lamp.'), h('button', { class: 'btn sm', onclick: () => s3Pad(o) }, 'Draw it'));
}
function s3Pad(o) {
  const cv = h('canvas', { class: 's3pad' }); cv.width = 320; cv.height = 320; let pts = (o.q.pts || []).map(p => p.slice()); const spin = M3.SHAPES[o.shape].pad === 'profile';
  const draw = () => { const x = cv.getContext('2d'); x.fillStyle = '#1b1d22'; x.fillRect(0, 0, 320, 320); x.strokeStyle = '#333'; for (let i = 1; i < 8; i++) { x.beginPath(); x.moveTo(i * 40, 0); x.lineTo(i * 40, 320); x.moveTo(0, i * 40); x.lineTo(320, i * 40); x.stroke(); } if (spin) { x.strokeStyle = '#4c9dff'; x.beginPath(); x.moveTo(160, 0); x.lineTo(160, 320); x.stroke(); } x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); pts.forEach(([a, b2], i) => { const X = spin ? 160 + a * 320 : 160 + a * 320, Y = 160 - b2 * 320; i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); if (!spin) x.closePath(); x.stroke(); };
  let down = false; const at = e => { const r = cv.getBoundingClientRect(); let a = ((e.clientX - r.left) / r.width * 320 - 160) / 320, b2 = (160 - (e.clientY - r.top) / r.height * 320) / 320; if (spin) a = Math.max(0, a); return [clamp(a, -.5, .5), clamp(b2, -.5, .5)]; };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); down = true; pts = [at(e)]; draw(); });
  cv.addEventListener('pointermove', e => { if (!down) return; const p = at(e), l = pts[pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > .02) { pts.push(p); draw(); } });
  cv.addEventListener('pointerup', () => down = false); draw();
  modal(spin ? 'Draw a side view' : 'Draw an outline', h('div', null, cv, h('div', { class: 'hint' }, spin ? 'Draw from the bottom up, right of the blue line.' : 'Draw one closed shape.')), [{ l: 'Cancel' }, { l: 'Use it', pri: 1, onClick: () => { if (pts.length < 3) return; s3Snap(); o.q.pts = pts; o.mesh = null; s3Build(o); s3Render(); s3Save(); } }], { width: 380 });
}
function s3PMat(b, o) {
  const m = o.mat, re = (rb) => { s3Build(o); s3Render(); s3Save(); if (rb) s3Panel(); };
  const PRE = [['Plastic', { rough: 40, metal: 0, tex: 'none' }], ['Shiny metal', { rough: 15, metal: 100, tex: 'none', color: '#cfd3d8' }], ['Gold', { rough: 22, metal: 100, color: '#e3b04a', tex: 'none' }], ['Copper', { rough: 30, metal: 100, color: '#c27a4a', tex: 'none' }], ['Glass', { rough: 4, metal: 0, opacity: 35, color: '#cfe6ff', tex: 'none' }], ['Rubber', { rough: 95, metal: 0, tex: 'none' }], ['Neon', { glow: 60, glowColor: m.color, rough: 40 }], ['Wood', { tex: 'wood', rough: 70, metal: 0, color: '#ffffff' }], ['Bricks', { tex: 'bricks', rough: 90, metal: 0, color: '#ffffff' }], ['Stone', { tex: 'stone', rough: 85, color: '#ffffff' }], ['Marble', { tex: 'marble', rough: 20, color: '#ffffff' }], ['Steel plate', { tex: 'plate', rough: 35, metal: 80, color: '#ffffff' }]];
  const pg = h('div', { class: 'brow', style: { marginBottom: '8px' } }); for (const [n, v] of PRE) pg.append(h('button', { class: 'btn sm', onclick: () => { s3Snap(); Object.assign(m, { glow: 0, opacity: 100 }, v); re(true); } }, n)); b.append(grp('Quick materials', [pg]));
  b.append(grp('Surface', [row('Color', colorBtn({ value: m.color + 'ff', alpha: false, onInput: (v, f) => { m.color = v.slice(0, 7); const me = S3T.meshes.get(o.id); if (me) me.material.color.set(m.color); s3Render(); if (f) s3Save(); } })),
    rangeRow('Rough', { min: 0, max: 100, step: 1, value: m.rough, suf: '%', onInput: (v, f) => { m.rough = v; re(); } }), rangeRow('Metal', { min: 0, max: 100, step: 1, value: m.metal, suf: '%', onInput: v => { m.metal = v; re(); } }),
    rangeRow('See-through', { min: 0, max: 100, step: 1, value: 100 - m.opacity, suf: '%', onInput: v => { m.opacity = 100 - v; re(); } }), row('', checkBox('Flat faces (low poly look)', m.flat, v => { s3Snap(); m.flat = v; re(); }))]));
  b.append(grp('Glow', [rangeRow('Glow', { min: 0, max: 100, step: 1, value: m.glow, onInput: v => { m.glow = v; re(); } }), row('Glow color', colorBtn({ value: m.glowColor + 'ff', alpha: false, onInput: (v, f) => { m.glowColor = v.slice(0, 7); if (f) re(); } }))]));
  b.append(grp('Texture', [srow('Texture', Object.keys(S3_TEX).map(k => ({ v: k, l: S3_TEX[k] })), m.tex, v => { s3Snap(); m.tex = v; if (v === 'picture' && !m.img) { s3PickPicture(o); return; } re(true); }),
    m.tex === 'picture' ? h('button', { class: 'btn sm', onclick: () => s3PickPicture(o) }, 'Pick the picture') : null,
    m.tex === 'picture' ? row('', checkBox('Chroma key (remove a color)', !!(m.ck && m.ck.on), v => { s3Snap(); m.ck = Object.assign({ color: '#00ff00', sim: 35, soft: 20 }, m.ck, { on: v }); re(true); })) : null,
    m.tex === 'picture' && m.ck && m.ck.on ? row('Key color', colorBtn({ value: m.ck.color + 'ff', alpha: false, onInput: (v, f) => { m.ck.color = v.slice(0, 7); if (f) re(); } })) : null,
    m.tex === 'picture' && m.ck && m.ck.on ? rangeRow('Key range', { min: 0, max: 100, step: 1, value: m.ck.sim, suf: '%', onInput: (v, f) => { m.ck.sim = v; if (f) re(); } }) : null,
    m.tex === 'picture' && m.ck && m.ck.on ? rangeRow('Key softness', { min: 0, max: 100, step: 1, value: m.ck.soft, suf: '%', onInput: (v, f) => { m.ck.soft = v; if (f) re(); } }) : null,
    m.tex !== 'none' ? rangeRow('Tile size', { min: .1, max: 20, step: .1, value: m.texScale, dec: 1, onInput: v => { m.texScale = v; re(); } }) : null]));
}
function s3PickPicture(o) {
  const pics = allClips().filter(c => c.type === 'image' && MEDIA[c.media]), body = h('div'); let m_;
  body.append(h('button', { class: 'btn', onclick: () => { m_.close(); phPickFile(async f => { const md = await addMedia(f, f.name); if (md) { o.mat.img = md.id; o.mat.tex = 'picture'; s3Build(o); s3Render(); s3Save(); s3Panel(); } }, 'image/*'); } }, 'From your device'));
  if (pics.length) { body.append(h('div', { class: 'sect' }, 'Drawings and pictures in this project')); const g = h('div', { class: 'grid' }); for (const c of pics) { const md = MEDIA[c.media]; g.append(h('div', { class: 'tile media', onclick: () => { m_.close(); o.mat.img = md.id; o.mat.tex = 'picture'; s3Build(o); s3Render(); s3Save(); s3Panel(); } }, h('img', { src: md.url }), h('div', { class: 'nm' }, clipLabel(c)))); } body.append(g); }
  m_ = modal('Use a picture as texture', body, [{ l: 'Cancel' }], { width: 480 });
}
function s3Mesh(o) { if (!o.mesh) { const M = M3.SHAPES[o.shape].make(o.q); o.mesh = { v: M.v.map(p => p.slice()), t: M.t.map(t => t.slice()), o: M.o }; } return o.mesh; }
function s3PTools(b, o) {
  for (const k in M3.TOOLS) { const T_ = M3.TOOLS[k], [def, mn, mx, st, suf] = T_.amt; let amt = def; b.append(h('div', { class: 's3tool' }, h('b', null, k), rangeRow('', { min: mn, max: mx, step: st, value: amt, suf: suf, onInput: v => amt = v }), h('button', { class: 'btn sm', onclick: () => { s3Snap(); const M = s3Mesh(o); T_.fn(M, amt); s3Build(o); s3Render(); s3Save(); s3Panel(); } }, 'Do it'))); }
  const g = h('div', { class: 'brow', style: { marginTop: '8px' } }); for (const k in M3.ONE) g.append(h('button', { class: 'btn sm', onclick: () => { s3Snap(); const M = s3Mesh(o); M3.ONE[k](M); s3Build(o); s3Render(); s3Save(); s3Panel(); } }, k)); b.append(grp('One tap', [g]));
  b.append(grp('Points', [h('div', { class: 'hint' }, 'Turn on Points above the picture, then drag a point. Nearby points follow softly.'), rangeRow('Soft reach', { min: 0, max: 100, step: 1, value: S3.soft, suf: '%', onInput: v => S3.soft = v })]));
  b.append(h('div', { class: 'note' }, (o.mesh ? o.mesh.t.length : (M3.SHAPES[o.shape].make(o.q).t.length)) + ' triangles'));
}
function s3PScene(b) {
  if (!S3.scene.objs.length) b.append(h('div', { class: 'note' }, 'Nothing here yet. Add a shape.'));
  for (const o of S3.scene.objs) b.append(h('div', { class: 'lrow' + (o.id === S3.sel ? ' on' : ''), onclick: () => { S3.sel = o.id; s3Panel(); s3Render(); } }, h('span', { html: s3Ico(o.shape) }), h('div', { class: 'lname' }, o.name, h('small', null, (M3.NAMES[o.shape] || o.shape) + (o.vis === false ? ' · hidden' : '') + (Object.keys(o.kf || {}).length ? ' · animated' : '')))));
  b.append(h('div', { class: 'brow', style: { marginTop: '8px' } }, h('button', { class: 'btn sm', onclick: s3Merge }, 'Join all into one mesh'), h('button', { class: 'btn sm', onclick: async () => { if (await confirmBox('Start a new empty scene?', 'New scene')) { s3Snap(); S3.scene = s3New(); S3.sel = null; s3RebuildAll(); s3Panel(); s3TL(); s3Save(); } } }, 'New scene')));
}
function s3PWorld(b) {
  const s = S3.scene, re = () => { s3Sky(); s3Render(); s3Save(); };
  b.append(srow('Sky', [['day', 'Day'], ['sunset', 'Sunset'], ['night', 'Night'], ['studio', 'Dark studio'], ['white', 'White studio']].map(([v, l]) => ({ v, l })), s.sky, v => { s.sky = v; re(); }));
  b.append(rangeRow('Sun', { min: 0, max: 150, step: 1, value: s.sun, suf: '%', onInput: v => { s.sun = v; re(); } }), rangeRow('Sun angle', { min: -180, max: 180, step: 1, value: s.sunAng, suf: '°', onInput: v => { s.sunAng = v; re(); } }));
  b.append(row('', checkBox('Ground and grid', s.ground, v => { s.ground = v; re(); })));
  b.append(rangeRow('Lens', { min: 15, max: 100, step: 1, value: s.cam.fov, suf: '°', onInput: v => { s.cam.fov = v; s3Render(); s3Save(); } }));
}

/* ---------- picking and dragging ---------- */
function s3Ray(e) { const r = S3.cv.getBoundingClientRect(), v = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), rc = new THREE.Raycaster(); rc.setFromCamera(v, S3T.cam); return rc; }
function s3Pick(e) { const rc = s3Ray(e), hits = rc.intersectObjects([...S3T.meshes.values()].filter(m => m.visible), false); return hits.length ? hits[0] : null; }
function s3PlaneHit(e, normal, point) { const rc = s3Ray(e), pl = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, point), out = new THREE.Vector3(); return rc.ray.intersectPlane(pl, out) ? out : null; }
function s3Bind(stage) {
  const pts = new Map(); let drag = null, pinch = null, moved = false;
  stage.addEventListener('pointerdown', e => {
    if (e.target !== S3.cv) return; e.preventDefault(); S3.cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = false;
    const c = S3.scene.cam;
    if (pts.size === 2) { if (drag && drag.snapped) { s3Undo(); S3.redo = []; } drag = null; const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, dist: c.dist, tx: c.tx, ty: c.ty, tz: c.tz }; return; }
    const o = s3SelObj();
    if (S3.pts && o) { const pi = s3PointAt(e, o); if (pi >= 0) { s3Snap(); const M = s3Mesh(o); drag = { kind: 'pt', o, i: pi, start: M.v.map(p => p.slice()), sx: e.clientX, sy: e.clientY }; return; } }
    const hit = s3Pick(e);
    if (hit && S3.tool !== 'orbit') { const id = hit.object.userData.id, ob = s3ObjById(id); if (S3.sel !== id) { S3.sel = id; s3Panel(); } if (ob.lock) { drag = { kind: 'orbit', x: e.clientX, y: e.clientY, yaw: c.yaw, pitch: c.pitch }; return; } s3Snap(); drag = { kind: S3.tool, o: ob, x: e.clientX, y: e.clientY, pos: ob.pos.slice(), rot: ob.rot.slice(), scl: ob.scl.slice(), hit: hit.point.clone(), snapped: true }; s3Render(); return; }
    drag = { kind: 'orbit', x: e.clientX, y: e.clientY, yaw: c.yaw, pitch: c.pitch, tapHit: hit };
  });
  stage.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const c = S3.scene.cam;
    if (pinch && pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; c.dist = clamp(pinch.dist * pinch.d / Math.max(1, d), .3, 300); const k = c.dist / 600, dx = (mx - pinch.mx) * k, dy = (my - pinch.my) * k; c.tx = pinch.tx - Math.cos(c.yaw) * dx; c.tz = pinch.tz + Math.sin(c.yaw) * dx; c.ty = pinch.ty + dy; s3Render(); return; }
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 4) moved = true;
    if (drag.kind === 'orbit') { c.yaw = drag.yaw - dx * .008; c.pitch = clamp(drag.pitch + dy * .006, -1.45, 1.45); s3Render(); return; }
    if (drag.kind === 'pt') { s3DragPoint(drag, e); return; }
    const o = drag.o;
    if (drag.kind === 'move') {
      let p;
      if (S3.axis === 'y') { const n = new THREE.Vector3().subVectors(S3T.cam.position, drag.hit); n.y = 0; n.normalize(); const q = s3PlaneHit(e, n, drag.hit); if (q) p = [drag.pos[0], drag.pos[1] + (q.y - drag.hit.y), drag.pos[2]]; }
      else { const q = s3PlaneHit(e, new THREE.Vector3(0, 1, 0), drag.hit); if (q) { p = [drag.pos[0] + q.x - drag.hit.x, drag.pos[1], drag.pos[2] + q.z - drag.hit.z]; if (S3.axis === 'x') p[2] = drag.pos[2]; if (S3.axis === 'z') p[0] = drag.pos[0]; } }
      if (p) { if (S3.snap) p = p.map(v => Math.round(v * 4) / 4); o.pos = p; }
    } else if (drag.kind === 'turn') { const ax = S3.axis === 'x' ? 0 : S3.axis === 'z' ? 2 : 1, r = drag.rot.slice(); r[ax] = drag.rot[ax] + (ax === 1 ? dx : dy) * .6; if (S3.snap) r[ax] = Math.round(r[ax] / 15) * 15; o.rot = r; }
    else if (drag.kind === 'size') { const f = Math.exp(-dy * .006 + dx * .002); let s = drag.scl.map(v => v * f); if (S3.axis !== 'free') { s = drag.scl.slice(); const ax = { x: 0, y: 1, z: 2 }[S3.axis]; s[ax] = drag.scl[ax] * f; } if (S3.snap) s = s.map(v => Math.max(.25, Math.round(v * 4) / 4)); o.scl = s; }
    s3Render();
  });
  const up = e => {
    pts.delete(e.pointerId); if (pinch) { if (pts.size < 2) { pinch = null; s3Save(); } drag = null; return; }
    if (drag && drag.kind === 'orbit' && !moved) { const hit = drag.tapHit; S3.sel = hit ? hit.object.userData.id : null; s3Panel(); s3Render(); }
    else if (drag && drag.kind !== 'orbit') { if (!moved && drag.snapped) { S3.undo.pop(); s3UndoUI(); } else { if (S3.mode === 'anim' && drag.o) s3AutoKey(drag.o); s3Save(); s3Panel(); } }
    else s3Save();
    drag = null;
  };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('wheel', e => { e.preventDefault(); const c = S3.scene.cam; c.dist = clamp(c.dist * Math.exp(e.deltaY * .001), .3, 300); s3Render(); }, { passive: false });
}
function s3Focus() { const o = s3SelObj(), c = S3.scene.cam; if (o) { c.tx = o.pos[0]; c.ty = o.pos[1]; c.tz = o.pos[2]; c.dist = Math.max(1.5, Math.max(...o.scl) * 3); } else { c.tx = 0; c.ty = .6; c.tz = 0; c.dist = 7; } s3Render(); s3Save(); }
// point editing
function s3Dots(o) { const me = S3T.meshes.get(o.id), M = o.mesh || M3.SHAPES[o.shape].make(o.q), arr = new Float32Array(M.v.length * 3); M.v.forEach((p, i) => { arr[i * 3] = p[0]; arr[i * 3 + 1] = p[1]; arr[i * 3 + 2] = p[2]; }); S3T.dots.geometry.setAttribute('position', new THREE.BufferAttribute(arr, 3)); S3T.dots.geometry.computeBoundingSphere(); if (me) { me.updateMatrixWorld(); S3T.dots.matrixAutoUpdate = false; S3T.dots.matrix.copy(me.matrixWorld); } }
function s3PointAt(e, o) { const me = S3T.meshes.get(o.id); if (!me) return -1; const M = o.mesh || M3.SHAPES[o.shape].make(o.q), r = S3.cv.getBoundingClientRect(); me.updateMatrixWorld(); let best = -1, bd = 26; const v = new THREE.Vector3(); M.v.forEach((p, i) => { v.set(...p).applyMatrix4(me.matrixWorld).project(S3T.cam); const sx = (v.x + 1) / 2 * r.width + r.left, sy = (1 - v.y) / 2 * r.height + r.top, d = Math.hypot(sx - e.clientX, sy - e.clientY); if (d < bd && v.z < 1) { bd = d; best = i; } }); return best; }
function s3DragPoint(d, e) {
  const o = d.o, me = S3T.meshes.get(o.id), M = o.mesh; me.updateMatrixWorld(); const inv = new THREE.Matrix4().copy(me.matrixWorld).invert();
  const p0 = new THREE.Vector3(...d.start[d.i]).applyMatrix4(me.matrixWorld), n = new THREE.Vector3(); S3T.cam.getWorldDirection(n);
  const q = s3PlaneHit(e, n, p0); if (!q) return; const local = q.clone().applyMatrix4(inv), dl = [local.x - d.start[d.i][0], local.y - d.start[d.i][1], local.z - d.start[d.i][2]];
  const reach = S3.soft / 100 * .8;
  M.v = d.start.map((p, i) => { const dist = Math.hypot(p[0] - d.start[d.i][0], p[1] - d.start[d.i][1], p[2] - d.start[d.i][2]); const w = i === d.i ? 1 : reach > 0 ? Math.max(0, 1 - dist / reach) : 0; const ww = w * w * (3 - 2 * w); return [p[0] + dl[0] * ww, p[1] + dl[1] * ww, p[2] + dl[2] * ww]; });
  me.geometry.dispose(); me.geometry = s3Geom(o); s3Render();
}

/* ---------- object actions ---------- */
function s3Dup(mirror) { const o = s3SelObj(); if (!o) return; s3Snap(); const c = JSON.parse(JSON.stringify(o)); c.id = uid(); c.name = o.name + (mirror ? ' mirror' : ' copy'); if (mirror === true) { c.pos[0] = -o.pos[0] || o.pos[0] + 1; c.rot[1] = -o.rot[1]; c.rot[2] = -o.rot[2]; c.scl[0] = o.scl[0]; if (c.mesh || o.shape) { const M = s3Mesh(c); M3.ONE['Mirror left-right'](M); } } else c.pos[0] += .3; S3.scene.objs.push(c); s3Build(c); S3.sel = c.id; s3Save(); s3Panel(); s3Render(); s3TL(); }
function s3Del() { const o = s3SelObj(); if (!o) return; s3Snap(); S3.scene.objs = S3.scene.objs.filter(x => x !== o); const me = S3T.meshes.get(o.id); if (me) { S3T.sc.remove(me); me.geometry.dispose(); } S3T.meshes.delete(o.id); S3.sel = null; s3Save(); s3Panel(); s3Render(); s3TL(); }
function s3Ground() { const o = s3SelObj(); if (!o) return; s3Snap(); const me = S3T.meshes.get(o.id); me.updateMatrixWorld(); const bb = new THREE.Box3().setFromObject(me); o.pos[1] -= bb.min.y; s3Render(); s3Save(); s3Panel(); }
function s3Array() {
  const o = s3SelObj(); if (!o) return; let n = 5, gap = 1.2, kind = 'row';
  phDialog('Row of copies', [row('Kind', segBox({ options: [{ v: 'row', l: 'Row' }, { v: 'circle', l: 'Circle' }, { v: 'grid', l: 'Grid' }], value: kind, onChange: v => kind = v })), rangeRow('Copies', { min: 2, max: 60, step: 1, value: n, onInput: v => n = v }), rangeRow('Spacing', { min: .1, max: 10, step: .1, value: gap, dec: 1, onInput: v => gap = v })], () => {
    s3Snap(); const side = Math.ceil(Math.sqrt(n));
    for (let i = 1; i < n; i++) { const c = JSON.parse(JSON.stringify(o)); c.id = uid(); c.name = o.name + ' ' + (i + 1); if (kind === 'row') c.pos[0] = o.pos[0] + i * gap; else if (kind === 'grid') { c.pos[0] = o.pos[0] + (i % side) * gap; c.pos[2] = o.pos[2] + Math.floor(i / side) * gap; } else { const a = i / n * Math.PI * 2, R = gap * n / (Math.PI * 2); c.pos[0] = o.pos[0] + Math.sin(a) * R; c.pos[2] = o.pos[2] + (Math.cos(a) - 1) * R; c.rot[1] = o.rot[1] + a * 180 / Math.PI; } S3.scene.objs.push(c); s3Build(c); }
    s3Save(); s3Panel(); s3Render(); s3TL();
  }, 'Make copies');
}
function s3Merge() {
  const objs = S3.scene.objs.filter(o => o.vis !== false && !s3IsHelper(o)); if (objs.length < 2) { toast('Add at least two shapes first'); return; } s3Snap();
  const v = [], t = []; for (const o of objs) { const me = S3T.meshes.get(o.id); me.updateMatrixWorld(); const M = o.mesh || M3.SHAPES[o.shape].make(o.q), base = v.length, w = new THREE.Vector3(); for (const p of M.v) { w.set(...p).applyMatrix4(me.matrixWorld); v.push([w.x, w.y, w.z]); } for (const tr of M.t) t.push(tr.map(i => i + base)); }
  const nw = s3Obj('Cube'); nw.name = 'Joined mesh'; nw.mesh = { v, t, o: 1 }; nw.pos = [0, 0, 0]; nw.mat = JSON.parse(JSON.stringify(objs[0].mat));
  for (const o of objs) { const me = S3T.meshes.get(o.id); S3T.sc.remove(me); S3T.meshes.delete(o.id); }
  S3.scene.objs = S3.scene.objs.filter(o => !objs.includes(o)).concat([nw]); s3Build(nw); S3.sel = nw.id; s3Save(); s3Panel(); s3Render(); s3TL();
}

/* ---------- file: OBJ / STL out, OBJ in, scene file ---------- */
function s3FileMenu(anchor) {
  const list = h('div', { class: 'phmenu' }), it = (l, f) => list.append(h('div', { class: 'opt', onclick: () => { closePop(); f(); } }, l));
  it('Save model as OBJ', () => s3Export('obj')); it('Save model as STL (3D printing)', () => s3Export('stl')); it('Open an OBJ model', s3ImportObj);
  it('Save scene file (.n3d)', () => downloadBlob(new Blob([JSON.stringify(S3.scene)], { type: 'application/json' }), 'scene.n3d'));
  it('Open scene file (.n3d)', () => phPickFile(async f => { try { s3Snap(); S3.scene = JSON.parse(await f.text()); S3.sel = null; s3RebuildAll(); s3Panel(); s3TL(); s3Save(); } catch (e) { toast('That file did not open'); } }, '.n3d,application/json'));
  openPop(anchor, list);
}
function s3World(o) { const me = S3T.meshes.get(o.id); me.updateMatrixWorld(); const M = o.mesh || M3.SHAPES[o.shape].make(o.q), w = new THREE.Vector3(); return { v: M.v.map(p => { w.set(...p).applyMatrix4(me.matrixWorld); return [w.x, w.y, w.z]; }), t: M.t }; }
function s3Export(kind) {
  const objs = S3.scene.objs.filter(o => o.vis !== false && !s3IsHelper(o)); if (!objs.length) return toast('Nothing to save');
  if (kind === 'obj') { let s = '# Nautic Studio\n', base = 1; for (const o of objs) { const W = s3World(o); s += 'o ' + o.name.replace(/\s+/g, '_') + '\n'; for (const p of W.v) s += 'v ' + p.map(x => x.toFixed(5)).join(' ') + '\n'; for (const t of W.t) s += 'f ' + t.map(i => i + base).join(' ') + '\n'; base += W.v.length; } downloadBlob(new Blob([s], { type: 'text/plain' }), 'model.obj'); }
  else { let n = 0; const tris = []; for (const o of objs) { const W = s3World(o); for (const t of W.t) tris.push(t.map(i => W.v[i])); } const buf = new ArrayBuffer(84 + tris.length * 50), dv = new DataView(buf); dv.setUint32(80, tris.length, true); let off = 84; for (const [a, b, c] of tris) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; for (const f of [nx / l, -nz / l, ny / l, a[0], -a[2], a[1], b[0], -b[2], b[1], c[0], -c[2], c[1]]) { dv.setFloat32(off, f, true); off += 4; } off += 2; } downloadBlob(new Blob([buf], { type: 'model/stl' }), 'model.stl'); }
  toast('Saved');
}
function s3ImportObj() {
  phPickFile(async f => {
    const txt = await f.text(), v = [], t = []; for (const line of txt.split('\n')) { const p = line.trim().split(/\s+/); if (p[0] === 'v') v.push([+p[1], +p[2], +p[3]]); else if (p[0] === 'f') { const ix = p.slice(1).map(s => { const i = parseInt(s.split('/')[0], 10); return i < 0 ? v.length + i : i - 1; }); for (let k = 1; k < ix.length - 1; k++) t.push([ix[0], ix[k], ix[k + 1]]); } }
    if (!t.length) return toast('No model found in that file'); if (t.length > 300000) return toast('That model is too big for a phone');
    s3Snap(); const M = M3.fit({ v, t, o: 1 }, true); const o = s3Obj('Cube'); o.name = f.name.replace(/\.obj$/i, ''); o.mesh = M; S3.scene.objs.push(o); s3Build(o); S3.sel = o.id; s3Ground(); s3Save(); s3Panel(); s3Render(); toast('Model opened: ' + t.length + ' triangles');
  }, '.obj');
}

/* ---------- 3D Animate: keyframes per object and for the camera ---------- */
const S3_KP = ['pos', 'rot', 'scl'];
function s3Ease(f, e) { if (e === 'linear') return f; if (e === 'in') return f * f; if (e === 'out') return 1 - (1 - f) * (1 - f); if (e === 'bounce') { const n = 7.5625, d = 2.75; let x = f; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + .75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + .9375; return n * (x -= 2.625 / d) * x + .984375; } if (e === 'back') { const c = 1.70158; return 1 + (c + 1) * Math.pow(f - 1, 3) + c * Math.pow(f - 1, 2); } return f * f * (3 - 2 * f); }
function s3KfAt(list, t) {
  if (!list || !list.length) return null; if (t <= list[0].t) return list[0].v; const L = list[list.length - 1]; if (t >= L.t) return L.v;
  let i = 0; while (list[i + 1].t < t) i++; const a = list[i], b = list[i + 1], f = s3Ease((t - a.t) / Math.max(1e-6, b.t - a.t), a.e || 'smooth');
  if (typeof a.v === 'string') return f < .5 ? a.v : b.v; if (typeof a.v === 'number') return lerp(a.v, b.v, f);
  if (Array.isArray(a.v)) return a.v.map((x, k) => lerp(x, b.v[k], f)); const o = {}; for (const k in a.v) o[k] = lerp(a.v[k], b.v[k], f); return o;
}
function s3ApplyTime(t) {
  for (const o of S3.scene.objs) { const v = { pos: o.pos, rot: o.rot, scl: o.scl }; for (const p of S3_KP) { const k = s3KfAt(o.kf[p], t); if (k) v[p] = k; } const op = s3KfAt(o.kf.opacity, t); if (op != null) v.opacity = op; s3Place(o, v); }
  const ck = s3KfAt(S3.scene.camKf, t); s3CamApply(ck ? Object.assign({}, S3.scene.cam, ck) : S3.scene.cam);
}
function s3SetKey(list, t, v) { const fr = 1 / S3.scene.fps / 2, i = list.findIndex(k => Math.abs(k.t - t) < fr); if (i >= 0) list[i].v = v; else { list.push({ t: round(t, 4), v, e: 'smooth' }); list.sort((a, b) => a.t - b.t); } }
function s3AutoKey(o) { for (const p of S3_KP) { o.kf[p] = o.kf[p] || []; s3SetKey(o.kf[p], S3.t, o[p].slice()); } s3TL(); }
function s3KeyAll() { const o = s3SelObj(); if (!o) { toast('Pick an object, or use Camera key'); return; } s3Snap(); s3AutoKey(o); s3Save(); toast('Key at ' + S3.t.toFixed(2) + 's'); }
function s3KeyCam() { s3Snap(); const c = S3.scene.cam; s3SetKey(S3.scene.camKf, S3.t, { tx: c.tx, ty: c.ty, tz: c.tz, yaw: c.yaw, pitch: c.pitch, dist: c.dist, fov: c.fov }); s3Save(); s3TL(); toast('Camera key at ' + S3.t.toFixed(2) + 's'); }
function s3Seek(t) {
  S3.t = clamp(t, 0, S3.scene.dur);
  // between keys the object shows its animated place; editing then snaps the stored values to it
  for (const o of S3.scene.objs) for (const p of S3_KP) { const k = s3KfAt(o.kf[p], S3.t); if (k) o[p] = k.slice(); }
  const ck = s3KfAt(S3.scene.camKf, S3.t); if (ck) Object.assign(S3.scene.cam, ck);
  s3Render(); s3TLHead();
}
function s3TL() {
  const el = S3.tlEl; if (!el) return; el.innerHTML = ''; if (S3.mode !== 'anim') return;
  const play = h('button', { class: 'tb', id: 's3Play', html: icon(S3.playing ? 'pause' : 'play'), onclick: s3PlayToggle });
  const time = h('span', { class: 's3time', id: 's3Time' }, S3.t.toFixed(2) + ' / ' + S3.scene.dur.toFixed(1) + 's');
  const lane = h('div', { class: 's3lane', id: 's3Lane' });
  const o = s3SelObj(), keys = new Set(); if (o) for (const p in o.kf) for (const k of o.kf[p]) keys.add(k.t); const ck = new Set(S3.scene.camKf.map(k => k.t));
  for (const t of keys) lane.append(h('i', { class: 'kd', style: { left: (t / S3.scene.dur * 100) + '%' }, title: 'Key ' + t.toFixed(2) + 's (tap to go there)', onclick: ev => { ev.stopPropagation(); s3Seek(t); } }));
  for (const t of ck) lane.append(h('i', { class: 'kd cam', style: { left: (t / S3.scene.dur * 100) + '%' }, onclick: ev => { ev.stopPropagation(); s3Seek(t); } }));
  lane.append(h('div', { class: 's3head', id: 's3Head', style: { left: (S3.t / S3.scene.dur * 100) + '%' } }));
  const at = e => { const r = lane.getBoundingClientRect(); s3Seek((e.clientX - r.left) / r.width * S3.scene.dur); };
  lane.addEventListener('pointerdown', e => { lane.setPointerCapture(e.pointerId); at(e); }); lane.addEventListener('pointermove', e => { if (lane.hasPointerCapture(e.pointerId)) at(e); });
  const eas = o ? h('button', { class: 'btn sm', onclick: () => s3EaseMenu(o) }, 'Ease') : '';
  const del = o ? h('button', { class: 'btn sm', onclick: () => { s3Snap(); const fr = 1 / S3.scene.fps; for (const p in o.kf) o.kf[p] = o.kf[p].filter(k => Math.abs(k.t - S3.t) > fr); s3TL(); s3Save(); } }, 'Delete key') : '';
  el.append(play, time, lane, h('button', { class: 'btn sm', onclick: s3KeyAll }, 'Key'), eas, del, numField({ value: S3.scene.dur, min: .5, max: 600, step: .5, dec: 1, suf: 's', onInput: (v, f) => { if (f) { S3.scene.dur = v; s3TL(); s3Save(); } } }));
}
function s3TLHead() { const hd = $('#s3Head'), tm = $('#s3Time'); if (hd) hd.style.left = (S3.t / S3.scene.dur * 100) + '%'; if (tm) tm.textContent = S3.t.toFixed(2) + ' / ' + S3.scene.dur.toFixed(1) + 's'; }
function s3EaseMenu(o) { const opts = [['smooth', 'Smooth'], ['linear', 'Even'], ['in', 'Speed up'], ['out', 'Slow down'], ['bounce', 'Bounce'], ['back', 'Overshoot']]; const body = h('div'); let m_; for (const [v, l] of opts) body.append(h('div', { class: 'opt', onclick: () => { s3Snap(); for (const p in o.kf) for (const k of o.kf[p]) if (k.t <= S3.t + 1e-4) k.e = v; m_.close(); s3Save(); } }, l)); m_ = modal('How the move goes (keys up to here)', body, [{ l: 'Cancel' }], { width: 360 }); }
function s3PlayToggle() {
  if (S3.playing) { S3.playing = false; s3TL(); return; }
  S3.playing = true; if (S3.t >= S3.scene.dur - 1e-3) S3.t = 0; const t0 = performance.now(), s0 = S3.t; s3TL();
  const step = () => { if (!S3.playing || !S3.on) return; S3.t = s0 + (performance.now() - t0) / 1000; if (S3.t >= S3.scene.dur) { S3.t = S3.scene.dur; S3.playing = false; s3TL(); } s3ApplyTime(S3.t); S3T.R.render(S3T.sc, S3T.cam); s3TLHead(); if (S3.playing) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

/* ---------- sending: a picture to Photo or Animate, the animation as a video ---------- */
function s3Shot(w, hh) { const R = S3T.R, old = new THREE.Vector2(); R.getSize(old); S3.rendering = true; R.setSize(w, hh, false); S3T.cam.aspect = w / hh; S3T.cam.updateProjectionMatrix(); s3Draw(); const c = newLayerCanvas(w, hh); c.getContext('2d').drawImage(S3.cv, 0, 0, w, hh); S3.rendering = false; R.setSize(old.x, old.y, false); S3T.cam.aspect = old.x / old.y; S3T.cam.updateProjectionMatrix(); s3Draw(); return c; }
function s3SendMenu() {
  const body = h('div', { class: 'ebigs' }); let m_;
  const big = (ic, l, sub, f) => h('button', { class: 'ebig', onclick: () => { m_.close(); f(); } }, h('span', { html: icon(ic) }), h('b', null, l), h('small', null, sub));
  body.append(big('image', 'Picture to Photo', 'Edit the render with photo tools', () => { const c = s3Shot(P.w, P.h); close3D(); openDraw(null, { mode: 'photo', src: c, name: '3D render' }); studioMark('photo'); }),
    big('dbrush', 'Picture to Draw', 'Paint over the render', () => { const c = s3Shot(P.w, P.h); close3D(); openDraw(null, { mode: 'draw', src: c, name: '3D render' }); studioMark('draw'); }),
    big('video', 'Picture to Animate', 'Put it on the video timeline', async () => { const c = s3Shot(P.w, P.h); const m = await addMedia(await canvasBlob(c), '3D render.png'); close3D(); studioGo('animate'); if (m) addMediaClip(m, true); }),
    big('transition', 'Animation to Animate', S3.scene.dur.toFixed(1) + ' s video, put on the timeline', () => s3RenderVideo('clip')),
    big('download', 'Save animation video', 'To your device', () => s3RenderVideo('save')),
    big('camera', 'Save picture', 'PNG to your device', async () => downloadBlob(await canvasBlob(s3Shot(P.w, P.h)), '3d-render.png')));
  m_ = modal('Send', body, [{ l: 'Close' }], { width: 560 });
}
// frame-exact: every frame is drawn and encoded in order (no matter how slow the phone is), then put in an MP4
async function s3RenderExact(w, hh) {
  const fps = S3.scene.fps, vc = await pickVideoCodec(w, hh, fps, 12e6); if (!vc || typeof MUX === 'undefined') return null;
  const vTrack = { kind: 'video', codec: vc.kind, w, h: hh, timescale: fps * 1000, samples: [], desc: null, vp: { profile: 0, level: parseInt((vc.cfg.codec.split('.')[2]) || '50', 10), bitDepth: 8 } };
  let err = null; const enc = new VideoEncoder({ output: (chunk, meta) => { const d = new Uint8Array(chunk.byteLength); chunk.copyTo(d); const dc = meta && meta.decoderConfig && meta.decoderConfig.description; if (dc && !vTrack.desc) vTrack.desc = new Uint8Array(dc.buffer ? dc.buffer.slice(dc.byteOffset || 0, (dc.byteOffset || 0) + dc.byteLength) : dc); vTrack.samples.push({ data: d, ts: chunk.timestamp, dur: chunk.duration || 1e6 / fps, key: chunk.type === 'key' }); }, error: e => err = e });
  enc.configure(vc.cfg);
  const R = S3T.R, old = new THREE.Vector2(); R.getSize(old); S3.rendering = true; S3.playing = false; R.setSize(w, hh, false); S3T.cam.aspect = w / hh; S3T.cam.updateProjectionMatrix();
  const out = newLayerCanvas(w, hh), ox = out.getContext('2d', { alpha: false }), n = Math.ceil(S3.scene.dur * fps);
  try {
    for (let i = 0; i <= n; i++) {
      if (err) throw err; s3ApplyTime(Math.min(S3.scene.dur, i / fps)); S3T.box.visible = false; S3T.dots.visible = false; R.render(S3T.sc, S3T.cam); ox.drawImage(S3.cv, 0, 0, w, hh);
      const vf = new VideoFrame(out, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); enc.encode(vf, { keyFrame: i % (fps * 2) === 0 }); vf.close();
      while (enc.encodeQueueSize > 4) await sleep(2); if (i % 10 === 0) { toast('Making the video… ' + Math.round(i / n * 100) + '%', 600000); await sleep(0); }
    }
    await enc.flush(); if (err) throw err;
  } finally { try { enc.close(); } catch (e) { } S3.rendering = false; R.setSize(old.x, old.y, false); S3T.cam.aspect = old.x / old.y; S3T.cam.updateProjectionMatrix(); s3Seek(S3.t); }
  return { blob: MUX.build([vTrack]), ext: 'mp4' };
}
async function s3RenderVideo(how) {
  let ex = null; try { ex = await s3RenderExact(Math.min(1920, P.w) & ~1, Math.round(Math.min(1920, P.w) * P.h / P.w / 2) * 2); } catch (e) { ex = null; }
  if (ex) return s3VideoDone(how, ex.blob, ex.ext);
  const w = Math.min(1280, P.w), hh = Math.round(w * P.h / P.w / 2) * 2, R = S3T.R, old = new THREE.Vector2(); R.getSize(old);
  const types = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4;codecs=avc1', 'video/mp4'], type = types.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)); if (!type) return toast('This browser cannot record video');
  const out = newLayerCanvas(w, hh), ox = out.getContext('2d'), stream = out.captureStream(S3.scene.fps), track = stream.getVideoTracks()[0], rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 12e6 }), parts = [];
  rec.ondataavailable = e => e.data.size && parts.push(e.data); const done = new Promise(r => rec.onstop = r);
  S3.rendering = true; S3.playing = false; R.setSize(w, hh, false); S3T.cam.aspect = w / hh; S3T.cam.updateProjectionMatrix();
  toast('Making the video…', 600000); ox.drawImage(S3.cv, 0, 0, w, hh); rec.start(250);
  const fps = S3.scene.fps, n = Math.ceil(S3.scene.dur * fps), t0 = performance.now();
  for (let i = 0; i <= n; i++) { s3ApplyTime(i / fps); S3T.box.visible = false; S3T.dots.visible = false; R.render(S3T.sc, S3T.cam); ox.drawImage(S3.cv, 0, 0, w, hh); const due = t0 + (i + 1) * 1000 / fps, wait = due - performance.now(); await sleep(Math.max(1, wait)); }
  rec.stop(); await done; S3.rendering = false; R.setSize(old.x, old.y, false); S3T.cam.aspect = old.x / old.y; S3T.cam.updateProjectionMatrix(); s3Seek(S3.t);
  const blob = new Blob(parts, { type: type.split(';')[0] }), ext = type.includes('mp4') ? 'mp4' : 'webm';
  return s3VideoDone(how, blob, ext);
}
async function s3VideoDone(how, blob, ext) {
  if (how === 'save') { downloadBlob(blob, '3d-animation.' + ext); toast('Video saved'); }
  else { let m = null; try { m = await addMedia(blob, '3D animation.' + ext); } catch (e) { toast('The video could not be opened here, so it was saved to your device'); downloadBlob(blob, '3d-animation.' + ext); return; } close3D(); studioGo('animate'); if (m) addMediaClip(m, false); toast('The 3D animation is on the timeline'); }
}
