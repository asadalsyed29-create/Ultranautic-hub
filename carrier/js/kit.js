// Kit: builds a model out of boxes, cylinders and custom shapes, then merges everything that shares a
// material into one mesh (few draw calls on phones). UVs are in metres so textures keep their scale.
const Mats = (() => {
  const M = {};
  let made = false;
  function std(map, o) {
    o = o || {};
    const m = new THREE.MeshStandardMaterial({ color: o.color || 0xffffff, roughness: o.rough != null ? o.rough : 0.8, metalness: o.metal || 0 });
    if (map) { m.map = map.map || map; if (map.bump) { m.bumpMap = map.bump; m.bumpScale = o.bump || 0.02; } }
    if (o.rep) for (const t of [m.map, m.bumpMap]) if (t) t.repeat.set(1 / o.rep, 1 / o.rep);
    if (o.emissive) { m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.ei || 1; }
    if (o.transparent) { m.transparent = true; m.opacity = o.opacity; m.depthWrite = false; }
    if (o.side) m.side = o.side;
    return m;
  }
  function clone(t) { const c = t.clone(); c.needsUpdate = true; return c; }
  function withRep(src, rep) { return { map: clone(src.map), bump: src.bump ? clone(src.bump) : null }; }
  function init() {
    if (made) return M; made = true;
    const reg = Tex.regolith();
    M.ground = std(reg, { rep: 9, rough: 0.97, bump: 0.08 });
    M.rock = std(withRep(reg), { rep: 5, rough: 0.95, bump: 0.12, color: 0xb0a89c });
    const hullA = Tex.plating(3, [92, 104, 112], {});
    // big hull panels: colour map only (their seams and rivets are painted with light and shade)
    M.hull = std({ map: hullA.map }, { rep: 6, rough: 0.6, metal: 0.12 });
    M.hullDark = std({ map: Tex.plating(5, [54, 60, 66], { rows: 3 }).map }, { rep: 5, rough: 0.6, metal: 0.2 });
    M.hullRed = std({ map: Tex.plating(8, [128, 60, 48], { rows: 6, minW: 40, varW: 60 }).map }, { rep: 4, rough: 0.6, metal: 0.3, bump: 0.025 });
    M.hullSand = std({ map: Tex.plating(9, [150, 138, 112], { rows: 4 }).map }, { rep: 6, rough: 0.66, metal: 0.25, bump: 0.03 });
    M.deck = std(Tex.deckPlate(), { rep: 4.5, rough: 0.5, metal: 0.3, bump: 0.025 });
    M.wall = std(Tex.wallPanel([150, 154, 150]), { rep: 4, rough: 0.7, metal: 0.05, bump: 0.02 });
    M.wallWarm = std(Tex.wallPanel([200, 186, 160]), { rep: 4, rough: 0.72, bump: 0.02 });
    M.concrete = std(Tex.concrete(21, false), { rep: 10, rough: 0.92, bump: 0.04 });
    M.pad = std(Tex.concrete(23, true), { rep: 16, rough: 0.9, bump: 0.04 });
    M.steel = new THREE.MeshStandardMaterial({ color: 0x8a9098, roughness: 0.4, metalness: 0.4 });
    M.steelDark = new THREE.MeshStandardMaterial({ color: 0x3a3f44, roughness: 0.55, metalness: 0.35 });
    M.rubber = new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.92 });
    M.nozzle = new THREE.MeshStandardMaterial({ color: 0x3a342f, roughness: 0.45, metalness: 0.9 });
    M.soot = new THREE.MeshStandardMaterial({ color: 0x0d0c0c, roughness: 1, emissive: new THREE.Color(0x401808), emissiveIntensity: 0.6 });
    M.glass = new THREE.MeshStandardMaterial({ color: 0x9ec6dc, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.28, depthWrite: false });
    M.window = new THREE.MeshStandardMaterial({ color: 0x1d2a33, roughness: 0.1, metalness: 0.5, emissive: new THREE.Color(0xffd9a0), emissiveIntensity: 0.0 });
    M.lightWarm = new THREE.MeshStandardMaterial({ color: 0xfff2dc, emissive: new THREE.Color(0xffe6c0), emissiveIntensity: 1.6, roughness: 0.4 });
    M.lightCool = new THREE.MeshStandardMaterial({ color: 0xe8f6ff, emissive: new THREE.Color(0xcfeaff), emissiveIntensity: 1.5, roughness: 0.4 });
    M.lightRed = new THREE.MeshStandardMaterial({ color: 0xff4030, emissive: new THREE.Color(0xff2a1a), emissiveIntensity: 2.2 });
    M.lightGreen = new THREE.MeshStandardMaterial({ color: 0x40ff70, emissive: new THREE.Color(0x30ff60), emissiveIntensity: 2.2 });
    M.lightAmber = new THREE.MeshStandardMaterial({ color: 0xffb030, emissive: new THREE.Color(0xff9a20), emissiveIntensity: 2.0 });
    M.screen = new THREE.MeshStandardMaterial({ color: 0x0a1418, emissive: new THREE.Color(0x3aa8c8), emissiveIntensity: 0.9, roughness: 0.2 });
    M.paintWhite = new THREE.MeshStandardMaterial({ color: 0xdcdad2, roughness: 0.55 });
    M.paintYellow = new THREE.MeshStandardMaterial({ color: 0xd6a028, roughness: 0.55, metalness: 0.2 });
    M.plastic = new THREE.MeshStandardMaterial({ color: 0xe9e6df, roughness: 0.4 });
    M.ceramic = new THREE.MeshStandardMaterial({ color: 0xa9603e, roughness: 0.75 });
    M.soil = std(Tex.fabric(77, [70, 52, 38]), { rep: 0.5, rough: 1 });
    M.leaf = new THREE.MeshStandardMaterial({ color: 0x3f6a2e, roughness: 0.75, side: THREE.DoubleSide });
    M.leafDark = new THREE.MeshStandardMaterial({ color: 0x264a22, roughness: 0.8, side: THREE.DoubleSide });
    M.oak = std(Tex.wood(31, [168, 118, 72]), { rep: 1.2, rough: 0.6, bump: 0.01 });
    M.walnut = std(Tex.wood(33, [104, 66, 42]), { rep: 1.2, rough: 0.55, bump: 0.01 });
    M.pine = std(Tex.wood(35, [204, 168, 116]), { rep: 1.2, rough: 0.65, bump: 0.01 });
    M.fabricBlue = std(Tex.fabric(41, [64, 88, 118]), { rep: 0.4, rough: 0.95, bump: 0.01 });
    M.fabricRed = std(Tex.fabric(43, [138, 58, 48]), { rep: 0.4, rough: 0.95, bump: 0.01 });
    M.fabricGrey = std(Tex.fabric(45, [120, 118, 112]), { rep: 0.4, rough: 0.95, bump: 0.01 });
    M.fabricGreen = std(Tex.fabric(47, [74, 96, 70]), { rep: 0.4, rough: 0.95, bump: 0.01 });
    M.linen = std(Tex.fabric(49, [222, 216, 200]), { rep: 0.4, rough: 0.95, bump: 0.01 });
    M.rug = std(Tex.fabric(53, [150, 92, 60]), { rep: 0.6, rough: 1, bump: 0.02 });
    M.leather = new THREE.MeshStandardMaterial({ color: 0x5a3422, roughness: 0.5 });
    { // station floor: big pale tiles with thin dark joints
      const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), r = Tex.rng(71), nz = Tex.makeNoise(73, 32), im = x.createImageData(512, 512);
      for (let y = 0; y < 512; y++) for (let xx = 0; xx < 512; xx++) { const i = (y * 512 + xx) * 4, t = ((xx >> 8) + (y >> 8)) & 1, n = nz(xx / 16, y / 16) * 14, j = (xx % 256 < 3 || y % 256 < 3) ? -60 : 0, v = 112 + t * 8 + n + j; im.data[i] = v; im.data[i + 1] = v - 2; im.data[i + 2] = v - 6; im.data[i + 3] = 255; }
      x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.repeat.set(1 / 4, 1 / 4); t.anisotropy = 4;
      M.floorTile = new THREE.MeshStandardMaterial({ map: t, roughness: 0.35, metalness: 0.05 });
    }
    M.field = new THREE.MeshBasicMaterial({ color: 0x5ab8ff, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    { // solar panels: dark blue cells in a silver grid
      const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#c8ccd0'; x.fillRect(0, 0, 256, 256); const r = Tex.rng(61);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = 22 + r() * 10; x.fillStyle = `rgb(${v * 0.5 | 0},${v * 0.7 | 0},${v * 1.9 | 0})`; x.fillRect(i * 32 + 1.5, j * 32 + 1.5, 29, 29); x.fillStyle = 'rgba(160,190,230,0.12)'; x.fillRect(i * 32 + 1.5, j * 32 + 15, 29, 1); }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.repeat.set(1 / 2, 1 / 2); t.anisotropy = 4;
      M.solar = new THREE.MeshStandardMaterial({ map: t, roughness: 0.25, metalness: 0.6 });
    }
    // more furniture materials
    M.chrome = new THREE.MeshStandardMaterial({ color: 0xb8bcc2, roughness: 0.18, metalness: 0.9 });
    M.marble = std(Tex.concrete(91, false), { rep: 1.5, rough: 0.25, color: 0xe8e4dc });
    M.felt = std(Tex.fabric(93, [38, 92, 58]), { rep: 0.3, rough: 1 });
    M.water = new THREE.MeshStandardMaterial({ color: 0x1c6a88, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.55, depthWrite: false, emissive: new THREE.Color(0x0a3a50), emissiveIntensity: 0.6 });
    M.mirror = new THREE.MeshStandardMaterial({ color: 0x8e9ea8, roughness: 0.08, metalness: 0.2, emissive: new THREE.Color(0x46525c), emissiveIntensity: 0.6 }); // no reflections to show, so a soft lit grey-blue
    M.neonPink = new THREE.MeshStandardMaterial({ color: 0xff70c0, emissive: new THREE.Color(0xff3aa8), emissiveIntensity: 2.4 });
    M.neonBlue = new THREE.MeshStandardMaterial({ color: 0x70d0ff, emissive: new THREE.Color(0x30b0ff), emissiveIntensity: 2.4 });
    M.flame = new THREE.MeshStandardMaterial({ color: 0xffa040, emissive: new THREE.Color(0xff6a10), emissiveIntensity: 2.6 });
    M.black = new THREE.MeshStandardMaterial({ color: 0x0e0f10, roughness: 0.35, metalness: 0.2 });
    M.brass = new THREE.MeshStandardMaterial({ color: 0xb08840, roughness: 0.3, metalness: 0.85 });
    M.flowerRed = new THREE.MeshStandardMaterial({ color: 0xb02a30, roughness: 0.7, side: THREE.DoubleSide });
    M.flowerYellow = new THREE.MeshStandardMaterial({ color: 0xd8b030, roughness: 0.7, side: THREE.DoubleSide });
    M.flowerViolet = new THREE.MeshStandardMaterial({ color: 0x7048a8, roughness: 0.7, side: THREE.DoubleSide });
    M.cactus = new THREE.MeshStandardMaterial({ color: 0x2e5a34, roughness: 0.8 });
    M.paper = new THREE.MeshStandardMaterial({ color: 0xeeeae0, roughness: 0.9 });
    M.cardboard = std(Tex.fabric(95, [150, 112, 72]), { rep: 0.8, rough: 0.95 });
    M.cardboardDark = std(Tex.fabric(97, [118, 86, 56]), { rep: 0.8, rough: 0.95 });
    M.rackBlue = new THREE.MeshStandardMaterial({ color: 0x1e4a8a, roughness: 0.5, metalness: 0.3 });
    M.rackOrange = new THREE.MeshStandardMaterial({ color: 0xd06a18, roughness: 0.5, metalness: 0.3 });
    M.ghostOk = new THREE.MeshBasicMaterial({ color: 0x66d07a, transparent: true, opacity: 0.35, depthWrite: false });
    M.ghostBad = new THREE.MeshBasicMaterial({ color: 0xe0544a, transparent: true, opacity: 0.35, depthWrite: false });
    return M;
  }
  return { init, M, std, label: (t, w, h, o) => new THREE.MeshStandardMaterial({ map: Tex.label(t, w, h, o), roughness: 0.6, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.12, emissiveMap: Tex.label(t, w, h, o) }) };
})();

class Kit {
  constructor() { this.parts = new Map(); this.cols = []; this.insides = []; this.extra = []; }
  // add a geometry (already in model space) under a material
  put(mat, geo) { let a = this.parts.get(mat); if (!a) this.parts.set(mat, a = []); a.push(geo); return geo; }
  // box with metre UVs. ry = turn about y. col: also a collider
  box(mat, w, h, d, x, y, z, ry, col) {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]); }
    const m = new THREE.Matrix4().makeRotationY(ry || 0).setPosition(x, y, z); g.applyMatrix4(m);
    this.put(mat, g);
    if (col) this.cols.push({ x, y, z, hx: w / 2, hy: h / 2, hz: d / 2, r: ry || 0 });
    return g;
  }
  col(w, h, d, x, y, z, ry) { this.cols.push({ x, y, z, hx: w / 2, hy: h / 2, hz: d / 2, r: ry || 0 }); }
  inside(w, h, d, x, y, z, ry) { this.insides.push({ x, y, z, hx: w / 2, hy: h / 2, hz: d / 2, r: ry || 0 }); }
  // any geometry, placed with position / rotation (euler xyz) / scale
  geo(mat, g, x, y, z, rx, ry, rz, sx, sy, sz) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x || 0, y || 0, z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(sx || 1, sy == null ? (sx || 1) : sy, sz == null ? (sx || 1) : sz));
    g = g.index ? g.toNonIndexed() : g.clone(); g.applyMatrix4(m); return this.put(mat, g);
  }
  cyl(mat, rt, rb, h, x, y, z, seg, rx, rz, ry) { return this.geo(mat, new THREE.CylinderGeometry(rt, rb, h, seg || 16), x, y, z, rx, ry, rz); }
  sphere(mat, r, x, y, z, sx, sy, sz, seg) { return this.geo(mat, new THREE.SphereGeometry(r, seg || 16, Math.max(6, (seg || 16) * 0.6 | 0)), x, y, z, 0, 0, 0, sx || 1, sy, sz); }
  // merge into meshes
  build(shadows) {
    const g = new THREE.Group();
    for (const [mat, list] of this.parts) {
      const geo = Kit.merge(list), mesh = new THREE.Mesh(geo, mat);
      if (shadows !== false && !mat.transparent && !(mat.emissiveIntensity > 1)) { mesh.castShadow = true; mesh.receiveShadow = true; }
      if (mat.transparent) mesh.renderOrder = 2;
      g.add(mesh);
    }
    for (const o of this.extra) g.add(o);
    return g;
  }
  static merge(list) {
    let n = 0; for (const g of list) { if (g.index) { const ng = g.toNonIndexed(); list[list.indexOf(g)] = ng; } }
    for (const g of list) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    let o = 0;
    for (const g of list) {
      const c = g.attributes.position.count;
      pos.set(g.attributes.position.array, o * 3);
      if (g.attributes.normal) nor.set(g.attributes.normal.array, o * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array.subarray(0, c * 2), o * 2);
      o += c; g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    out.computeBoundingSphere(); return out;
  }
}
