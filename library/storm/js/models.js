// Storm Tamer: every thing on the map, modelled by hand from boxes, cylinders and roof shapes, with painted
// textures. Each kind is merged into one piece per material so a thousand of them can be drawn as instances.
// size = how big the tornado must be to lift it; r = footprint radius; h = height.
const Models = (() => {
  const T = THREE, M4 = () => new T.Matrix4();
  let MAT = null;
  function mats() {
    if (MAT) return MAT;
    const std = (o) => new T.MeshStandardMaterial(Object.assign({ roughness: 0.85, metalness: 0 }, o));
    MAT = {
      siding: std({ map: Art.siding() }), brick: std({ map: Art.brick() }), barn: std({ map: Art.barnWood() }),
      flat: std({ map: Art.windows('flat') }), office: std({ map: Art.windows('office'), roughness: 0.7 }), tower: std({ map: Art.windows('tower'), roughness: 0.25, metalness: 0.5 }),
      shingle: std({ map: Art.shingles(14, 18, 30) }), shingleB: std({ map: Art.shingles(210, 10, 28) }), metal: std({ map: Art.metalRoof(), roughness: 0.5, metalness: 0.6 }),
      concrete: std({ map: Art.concrete() }), roofTar: std({ map: Art.concrete('#55585a') }), white: std({ color: 0xe8e6e0 }), trim: std({ color: 0xf4f2ec }),
      bark: std({ map: Art.bark() }), leaf: std({ map: Art.leaves(95) }), leafD: std({ map: Art.leaves(120) }), pine: std({ map: Art.leaves(140) }),
      straw: std({ map: Art.straw() }), strawEnd: std({ map: Art.strawEnd() }), paint: std({ map: Art.carPaint(), roughness: 0.35, metalness: 0.4 }),
      glass: std({ map: Art.glassDark(), roughness: 0.15, metalness: 0.6 }), tyre: std({ map: Art.tyre(), roughness: 0.9 }), door: std({ map: Art.door() }),
      steel: std({ color: 0x8c9399, roughness: 0.45, metalness: 0.7 }), darkSteel: std({ color: 0x3b4044, roughness: 0.6, metalness: 0.5 }), redSteel: std({ color: 0xb0322a, roughness: 0.5, metalness: 0.4 }),
      plastic: std({ color: 0x2f5a3a, roughness: 0.6 }), wood: std({ color: 0x8a6a48 }), stone: std({ map: Art.concrete('#a7a196') }),
      gasSign: std({ map: Art.sign('FUEL', '#c8352b', '#ffffff') }), clock: std({ map: Art.clock() }), lamp: std({ color: 0xffe0a0, emissive: 0xffc070, emissiveIntensity: 0.6 }),
    };
    return MAT;
  }

  // a box whose texture repeats every tu x tv metres instead of stretching
  function box(w, h, d, tu = 1, tv = tu) {
    const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / tu, uv.getY(i) * dims[f][1] / tv); }
    return g;
  }
  function cyl(rt, rb, h, seg = 12, tu = 1, tv = 1, open = false) { const g = new T.CylinderGeometry(rt, rb, h, seg, 1, open), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.PI * 2 * Math.max(rt, rb) / tu, uv.getY(i) * h / tv); return g; }
  // a gable roof: two slopes (roof material) and two triangle ends (wall material)
  function gable(w, d, rh, oh = 0.35, tu = 2.5) {
    const hw = w / 2 + oh, hd = d / 2 + oh, sl = Math.hypot(hw, rh);
    const p = [], n = [], u = [], q = [], m = [], e = [];
    const quad = (a, b, c, d2, nn, L, W) => { const base = p.length / 3; p.push(...a, ...b, ...c, ...d2); for (let i = 0; i < 4; i++) n.push(...nn); u.push(0, 0, W / tu, 0, W / tu, L / tu, 0, L / tu); q.push(base, base + 1, base + 2, base, base + 2, base + 3); };
    const nl = new T.Vector3(-rh, hw, 0).normalize(), nr = new T.Vector3(rh, hw, 0).normalize();
    quad([-hw, 0, hd], [-hw, 0, -hd], [0, rh, -hd], [0, rh, hd], nl.toArray(), sl, d + oh * 2);
    quad([hw, 0, -hd], [hw, 0, hd], [0, rh, hd], [0, rh, -hd], nr.toArray(), sl, d + oh * 2);
    const roof = new T.BufferGeometry(); roof.setAttribute('position', new T.Float32BufferAttribute(p, 3)); roof.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); roof.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); roof.setIndex(q);
    const ew = w / 2, ep = [-ew, 0, d / 2, ew, 0, d / 2, 0, rh * (ew / hw), d / 2, ew, 0, -d / 2, -ew, 0, -d / 2, 0, rh * (ew / hw), -d / 2];
    const ends = new T.BufferGeometry(); ends.setAttribute('position', new T.Float32BufferAttribute(ep, 3)); ends.setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, -1, 0, 0, -1], 3));
    ends.setAttribute('uv', new T.Float32BufferAttribute([0, 0, w / 2.5, 0, w / 5, rh / 2.5, 0, 0, w / 2.5, 0, w / 5, rh / 2.5], 2));
    return { roof, ends };
  }
  // gambrel (barn) roof: four slopes
  function gambrel(w, d, h1, h2, tu = 2.5) {
    const hw = w / 2 + 0.3, hd = d / 2 + 0.3, kx = hw * 0.55, p = [], u = [], q = [];
    const pts = [[-hw, 0], [-kx, h1], [0, h1 + h2], [kx, h1], [hw, 0]];
    for (let i = 0; i < 4; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], L = Math.hypot(x2 - x1, y2 - y1), b = p.length / 3; p.push(x1, y1, hd, x1, y1, -hd, x2, y2, -hd, x2, y2, hd); u.push(0, 0, d / tu, 0, d / tu, L / tu, 0, L / tu); q.push(b, b + 2, b + 1, b, b + 3, b + 2); }
    const roof = new T.BufferGeometry(); roof.setAttribute('position', new T.Float32BufferAttribute(p, 3)); roof.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); roof.setIndex(q); roof.computeVertexNormals();
    const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-kx * w / 2 / hw, h1); s.lineTo(0, h1 + h2 - 0.15); s.lineTo(kx * w / 2 / hw, h1); s.lineTo(w / 2, 0); s.lineTo(-w / 2, 0);
    const ends = new T.ShapeGeometry(s), e2 = ends.clone(); e2.rotateY(Math.PI); ends.translate(0, 0, w > 0 ? d / 2 : 0); e2.translate(0, 0, -d / 2);
    const uv1 = ends.attributes.uv; for (let i = 0; i < uv1.count; i++) uv1.setXY(i, uv1.getX(i) / 2.5, uv1.getY(i) / 2.5);
    const uv2 = e2.attributes.uv; for (let i = 0; i < uv2.count; i++) uv2.setXY(i, uv2.getX(i) / 2.5, uv2.getY(i) / 2.5);
    return { roof, ends: [ends, e2] };
  }

  // merge the parts of one kind per material into single geometries
  function merge(list) {
    const ps = [], ns = [], us = []; let n = 0;
    for (const { g, m } of list) {
      const G = (g.index ? g.toNonIndexed() : g.clone()); if (m) G.applyMatrix4(m); if (!G.attributes.normal) G.computeVertexNormals();
      ps.push(G.attributes.position.array); ns.push(G.attributes.normal.array); us.push(G.attributes.uv ? G.attributes.uv.array : new Float32Array(G.attributes.position.count * 2)); n += G.attributes.position.count;
    }
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0, ou = 0;
    for (let i = 0; i < ps.length; i++) { P.set(ps[i], o); N.set(ns[i], o); U.set(us[i], ou); o += ps[i].length; ou += us[i].length; }
    const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(P, 3)); out.setAttribute('normal', new T.BufferAttribute(N, 3)); out.setAttribute('uv', new T.BufferAttribute(U, 2));
    out.computeBoundingSphere(); return out;
  }
  const at = (x, y, z, ry = 0, rx = 0, rz = 0) => M4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1));

  // builder: add(material, geometry, matrix, tinted); returns the kind
  function kind(name, o, fn) {
    const by = {}; const add = (mat, g, m, tint = false) => { const key = mat + (tint ? '*' : ''); (by[key] = by[key] || []).push({ g, m }); };
    fn(add);
    const M = mats(); o.parts = Object.keys(by).map(k => ({ mat: M[k.replace('*', '')], tint: k.endsWith('*'), geo: merge(by[k]) }));
    o.name = name; return o;
  }

  function all() {
    const K = {};
    // ---- small things ----
    K.bin = kind('bin', { size: 0.45, r: 0.45, h: 1.1, snd: 'clank', tiers: 'bins' }, add => {
      add('plastic', cyl(0.36, 0.3, 1.0, 14), at(0, 0.5, 0), true); add('plastic', cyl(0.4, 0.4, 0.08, 14), at(0, 1.04, 0), true); add('darkSteel', cyl(0.08, 0.08, 0.1, 8), at(0.3, 0.06, 0.2, 0, 0, Math.PI / 2));
    });
    K.mailbox = kind('mailbox', { size: 0.4, r: 0.3, h: 1.3, snd: 'clank' }, add => {
      add('wood', box(0.1, 1.1, 0.1), at(0, 0.55, 0)); add('steel', box(0.25, 0.25, 0.5), at(0, 1.2, 0), true); add('steel', cyl(0.125, 0.125, 0.5, 10, 1, 1), at(0, 1.32, 0, 0, Math.PI / 2), true); add('redSteel', box(0.03, 0.2, 0.05), at(0.14, 1.35, -0.1));
    });
    K.hay = kind('hay', { size: 0.7, r: 0.8, h: 1.3, snd: 'thud' }, add => {
      add('straw', cyl(0.65, 0.65, 1.2, 16, 1.2, 1.2, true), at(0, 0.65, 0, 0, 0, Math.PI / 2));
      const e = new T.CircleGeometry(0.65, 16); add('strawEnd', e, at(0.6, 0.65, 0, Math.PI / 2)); add('strawEnd', e, at(-0.6, 0.65, 0, -Math.PI / 2));
    });
    K.bush = kind('bush', { size: 0.6, r: 0.7, h: 1.1, snd: 'leaves' }, add => {
      for (let i = 0; i < 4; i++) { const g = new T.IcosahedronGeometry(0.45 + i * 0.05, 1); add('leafD', g, at(Math.cos(i * 2) * 0.3, 0.45 + (i % 2) * 0.2, Math.sin(i * 2) * 0.3)); }
    });
    K.fence = kind('fence', { size: 0.8, r: 1.6, h: 1.1, snd: 'wood' }, add => {
      for (const x of [-1.5, 0, 1.5]) add('wood', box(0.12, 1.1, 0.12), at(x, 0.55, 0)); for (const y of [0.35, 0.8]) add('wood', box(3.2, 0.12, 0.05, 1), at(0, y, 0.07));
    });
    // ---- cars and trees ----
    K.car = kind('car', { size: 1.5, r: 2.1, h: 1.45, snd: 'metal' }, add => {
      add('paint', box(1.8, 0.62, 4.2, 4.2, 1.3), at(0, 0.62, 0), true); add('paint', box(1.6, 0.5, 2.1, 4.2, 1.3), at(0, 1.18, -0.2), true);
      add('glass', box(1.62, 0.4, 0.05), at(0, 1.18, 0.86, 0, -0.45)); add('glass', box(1.62, 0.38, 0.05), at(0, 1.18, -1.26, 0, 0.4)); add('glass', box(1.64, 0.32, 1.7), at(0, 1.19, -0.2));
      const w = cyl(0.34, 0.34, 0.24, 14); for (const [x, z] of [[-0.86, 1.3], [0.86, 1.3], [-0.86, -1.3], [0.86, -1.3]]) add('tyre', w, at(x, 0.34, z, 0, 0, Math.PI / 2));
      add('lamp', box(0.3, 0.12, 0.04), at(-0.6, 0.72, 2.11)); add('lamp', box(0.3, 0.12, 0.04), at(0.6, 0.72, 2.11)); add('redSteel', box(0.3, 0.12, 0.04), at(-0.65, 0.75, -2.11)); add('redSteel', box(0.3, 0.12, 0.04), at(0.65, 0.75, -2.11));
    });
    K.tree = kind('tree', { size: 1.8, r: 1.6, h: 6, snd: 'tree' }, add => {
      add('bark', cyl(0.14, 0.22, 3, 8, 0.6, 1.5), at(0, 1.5, 0));
      const ball = (s, x, y, z) => { const g = new T.IcosahedronGeometry(s, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + Math.sin(p.getX(i) * 4.1 + p.getY(i) * 3.3) * 0.1; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.85, p.getZ(i) * k); } g.computeVertexNormals(); add('leaf', g, at(x, y, z)); };
      ball(1.5, 0, 3.8, 0); ball(1.05, 0.8, 4.6, 0.3); ball(1.0, -0.7, 4.4, -0.4); ball(0.9, 0.1, 5.3, -0.2);
    });
    K.pine = kind('pine', { size: 2.2, r: 1.6, h: 8, snd: 'tree' }, add => {
      add('bark', cyl(0.15, 0.25, 2.2, 8, 0.6, 1.5), at(0, 1.1, 0));
      for (let i = 0; i < 4; i++) add('pine', new T.ConeGeometry(1.9 - i * 0.38, 2.6, 10), at(0, 2.6 + i * 1.45, 0, i));
    });
    K.shed = kind('shed', { size: 2.4, r: 2, h: 2.9, snd: 'wood' }, add => {
      add('barn', box(3, 2.2, 2.6, 2.5), at(0, 1.1, 0), true); const g = gable(3, 2.6, 0.8, 0.2); add('metal', g.roof, at(0, 2.2, 0, Math.PI / 2)); add('barn', g.ends, at(0, 2.2, 0, Math.PI / 2), true); add('door', box(0.9, 1.8, 0.05), at(0, 0.9, 1.31));
    });
    K.bigtree = kind('bigtree', { size: 3.2, r: 3, h: 11, snd: 'tree' }, add => {
      add('bark', cyl(0.3, 0.55, 5, 9, 0.8, 2), at(0, 2.5, 0)); add('bark', cyl(0.12, 0.22, 3, 6, 0.6, 1.5), at(0.8, 5.2, 0, 0, 0, -0.6)); add('bark', cyl(0.12, 0.2, 3, 6, 0.6, 1.5), at(-0.7, 5.6, 0.3, 0, 0.3, 0.6));
      const ball = (s, x, y, z, m) => { const g = new T.IcosahedronGeometry(s, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + Math.sin(p.getX(i) * 2.1 + p.getZ(i) * 2.7) * 0.12; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.8, p.getZ(i) * k); } g.computeVertexNormals(); add(m, g, at(x, y, z)); };
      ball(2.6, 0, 7, 0, 'leaf'); ball(2, 2, 7.8, 0.6, 'leafD'); ball(2, -1.8, 7.6, -0.8, 'leaf'); ball(1.8, 0.2, 9.2, -0.4, 'leafD'); ball(1.7, 0.4, 6.4, 2, 'leafD');
    });
    K.bus = kind('bus', { size: 3.6, r: 5.6, h: 3.2, snd: 'metal' }, add => {
      add('paint', box(2.5, 2.3, 11, 11, 3), at(0, 1.6, 0), true); for (const s of [-1, 1]) add('glass', box(0.04, 0.9, 9.4), at(1.26 * s, 2.15, -0.3)); add('glass', box(2.3, 1.1, 0.05), at(0, 2.05, 5.51)); add('white', box(2.4, 0.15, 10.8), at(0, 2.82, 0));
      const w = cyl(0.5, 0.5, 0.35, 14); for (const [x, z] of [[-1.1, 3.6], [1.1, 3.6], [-1.1, -3.4], [1.1, -3.4]]) add('tyre', w, at(x, 0.5, z, 0, 0, Math.PI / 2));
      add('lamp', box(0.4, 0.2, 0.04), at(-0.85, 0.9, 5.51)); add('lamp', box(0.4, 0.2, 0.04), at(0.85, 0.9, 5.51));
    });
    K.truck = kind('truck', { size: 3.4, r: 4.6, h: 3.6, snd: 'metal' }, add => {
      add('paint', box(2.4, 2.2, 2.4, 2.4, 2.2), at(0, 1.7, 3.2), true); add('glass', box(2.2, 0.8, 0.05), at(0, 2.3, 4.42)); add('white', box(2.5, 3, 6.4, 3, 3), at(0, 2.1, -1.4)); add('darkSteel', box(2.2, 0.4, 9), at(0, 0.6, 0));
      const w = cyl(0.5, 0.5, 0.4, 14); for (const [x, z] of [[-1.05, 3.3], [1.05, 3.3], [-1.05, -2.6], [1.05, -2.6], [-1.05, -3.7], [1.05, -3.7]]) add('tyre', w, at(x, 0.5, z, 0, 0, Math.PI / 2));
    });
    // ---- buildings ----
    const house = (name, wall, roof, size) => kind(name, { size, r: 5.2, h: 8, snd: 'house' }, add => {
      const W = 8, D = 7, H = 5.4; add(wall, box(W, H, D, 4, 2.7), at(0, H / 2, 0), wall === 'siding');
      const g = gable(W, D, 2.8, 0.45); add(roof, g.roof, at(0, H, 0)); add(wall, g.ends, at(0, H, 0), wall === 'siding');
      add('brick', box(0.8, 2.6, 0.8, 1), at(2.2, H + 1.6, -1.2)); add('door', box(1, 2.1, 0.06), at(0.6, 1.05, D / 2 + 0.02));
      // windows with white frames, two floors
      for (const [x, y] of [[-2.4, 1.6], [2.6, 1.6], [-2.4, 4.0], [0.6, 4.0], [2.6, 4.0]]) { add('trim', box(1.3, 1.4, 0.08), at(x, y, D / 2 + 0.02)); add('glass', box(1.05, 1.15, 0.1), at(x, y, D / 2 + 0.03)); }
      for (const [z, y] of [[-1.6, 1.6], [1.6, 1.6], [0, 4]]) for (const s of [-1, 1]) { add('trim', box(0.08, 1.4, 1.3), at(s * (W / 2 + 0.02), y, z)); add('glass', box(0.1, 1.15, 1.05), at(s * (W / 2 + 0.03), y, z)); }
      add('wood', box(3.2, 0.2, 1.6), at(0.6, 0.1, D / 2 + 0.8)); add('trim', box(3.2, 0.15, 1.6), at(0.6, 2.7, D / 2 + 0.8)); for (const x of [-0.9, 2.1]) add('trim', box(0.15, 2.6, 0.15), at(x, 1.35, D / 2 + 1.5));
    });
    K.house = house('house', 'siding', 'shingle', 5.5); K.houseB = house('houseB', 'brick', 'shingleB', 6);
    K.barn = kind('barn', { size: 7, r: 8, h: 11, snd: 'house' }, add => {
      const W = 11, D = 15, H = 5; add('barn', box(W, H, D, 2.5), at(0, H / 2, 0)); const g = gambrel(W, D, 3, 2.5); add('metal', g.roof, at(0, H, 0)); add('barn', g.ends[0], at(0, H, 0)); add('barn', g.ends[1], at(0, H, 0));
      add('trim', box(4, 4.2, 0.1), at(0, 2.1, D / 2 + 0.03)); add('barn', box(3.6, 3.8, 0.12), at(0, 2.05, D / 2 + 0.05)); for (const s of [-1, 1]) add('trim', box(0.18, 5.4, 0.13), at(s * 1.8, 2.1, D / 2 + 0.06, 0, 0, s * 0.72));
      add('trim', box(1.6, 1.4, 0.1), at(0, 6.6, D / 2 + 0.03)); add('glass', box(1.3, 1.1, 0.12), at(0, 6.6, D / 2 + 0.04));
    });
    K.silo = kind('silo', { size: 6.5, r: 3, h: 16, snd: 'metal' }, add => {
      add('steel', cyl(2.6, 2.6, 13, 20, 2, 1.2), at(0, 6.5, 0)); add('steel', new T.SphereGeometry(2.65, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), at(0, 13, 0));
      for (let i = 1; i < 6; i++) add('darkSteel', cyl(2.65, 2.65, 0.12, 20), at(0, i * 2.2, 0)); add('darkSteel', box(0.5, 14, 0.15), at(0, 7, 2.65));
    });
    K.gas = kind('gas', { size: 8, r: 9, h: 6, snd: 'metal' }, add => {
      add('white', box(12, 0.8, 8), at(0, 5.2, -2)); add('redSteel', box(12.1, 0.3, 8.1), at(0, 4.9, -2)); for (const [x, z] of [[-4.5, -4.5], [4.5, -4.5], [-4.5, 0.5], [4.5, 0.5]]) add('steel', box(0.35, 4.8, 0.35), at(x, 2.4, z));
      for (const x of [-2.5, 2.5]) { add('white', box(0.9, 1.7, 0.6), at(x, 0.85, -2)); add('redSteel', box(0.92, 0.3, 0.62), at(x, 1.55, -2)); add('concrete', box(1.4, 0.2, 3), at(x, 0.1, -2)); }
      add('brick', box(9, 3.6, 5, 2), at(0, 1.8, 5.5)); add('roofTar', box(9.3, 0.25, 5.3), at(0, 3.7, 5.5)); add('glass', box(6, 2, 0.06), at(0, 1.4, 2.98)); add('gasSign', box(4, 1, 0.1), at(0, 4.4, 3.0));
      add('steel', box(0.25, 7, 0.25), at(-7, 3.5, -6)); add('gasSign', box(2.4, 1.2, 0.2), at(-7, 7, -6));
    });
    K.water = kind('water', { size: 10, r: 6, h: 24, snd: 'metal' }, add => {
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; add('steel', cyl(0.22, 0.3, 17, 8), at(Math.cos(a) * 3.2, 8.5, Math.sin(a) * 3.2, 0, Math.sin(a) * 0.12, -Math.cos(a) * 0.12)); }
      for (const y of [5, 11]) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; add('darkSteel', box(4.8, 0.12, 0.12), at(Math.cos(a + Math.PI / 4) * 2.7 * 0.0 + Math.cos(a) * 2.9, y, Math.sin(a) * 2.9, a + Math.PI / 2)); }
      add('white', cyl(4.6, 4.6, 5, 24, 3, 3), at(0, 19.5, 0)); add('white', new T.SphereGeometry(4.6, 24, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), at(0, 17, 0)); add('white', new T.ConeGeometry(4.8, 2.6, 24), at(0, 23.3, 0));
      add('darkSteel', cyl(4.7, 4.7, 0.25, 24), at(0, 17.2, 0)); add('steel', cyl(0.5, 0.5, 17, 8), at(0, 8.5, 0));
    });
    K.hall = kind('hall', { size: 11, r: 10, h: 24, snd: 'house' }, add => {
      // town hall: a wide two-storey brick block with a white portico and a square clock tower
      add('brick', box(20, 9, 12, 2.5), at(0, 4.5, 0)); add('roofTar', box(20.6, 0.6, 12.6), at(0, 9.3, 0)); add('trim', box(20.8, 0.5, 12.8), at(0, 9.0, 0));
      add('trim', box(8, 0.8, 3.2), at(0, 7.6, 7.6)); add('trim', box(8, 0.6, 3.2), at(0, 0.3, 7.6)); for (const x of [-3.4, -1.15, 1.15, 3.4]) add('white', cyl(0.35, 0.4, 7, 10), at(x, 3.9, 8.6));
      add('door', box(2, 3.2, 0.1), at(0, 1.6, 6.06));
      for (const y of [2.4, 6.2]) for (const x of [-8, -5.5, 5.5, 8]) { add('trim', box(1.4, 1.9, 0.08), at(x, y, 6.02)); add('glass', box(1.15, 1.6, 0.1), at(x, y, 6.03)); }
      for (const y of [2.4, 6.2]) for (const z of [-3.5, 0, 3.5]) for (const sx of [-1, 1]) { add('trim', box(0.08, 1.9, 1.4), at(sx * 10.02, y, z)); add('glass', box(0.1, 1.6, 1.15), at(sx * 10.03, y, z)); }
      add('stone', box(4.6, 10, 4.6, 2.5), at(0, 14, -1)); add('trim', box(5, 0.4, 5), at(0, 19.2, -1));
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; add('clock', new T.CircleGeometry(1.5, 24), at(Math.sin(a) * 2.32, 16.6, -1 + Math.cos(a) * 2.32, a)); }
      add('metal', new T.ConeGeometry(3.6, 3.4, 4), at(0, 21.1, -1, Math.PI / 4));
    });
    const block = (name, mat, W, D, floors, fh, size, tex) => kind(name, { size, r: Math.max(W, D) * 0.62, h: floors * fh + 1, snd: mat === 'flat' ? 'house' : 'glass' }, add => {
      const H = floors * fh; add(mat, box(W, H, D, tex, fh), at(0, H / 2, 0)); add('roofTar', box(W + 0.4, 0.5, D + 0.4), at(0, H + 0.25, 0));
      add('concrete', box(W + 0.2, 1, D + 0.2, 2), at(0, 0.5, 0)); add('steel', box(W * 0.3, 2, D * 0.25), at(W * 0.15, H + 1.5, -D * 0.1)); add('darkSteel', box(1.6, 1.2, 1.6), at(-W * 0.28, H + 1.1, D * 0.2));
      if (mat === 'tower') { add('steel', box(0.25, 9, 0.25), at(W * 0.25, H + 5, D * 0.25)); add('darkSteel', box(W * 0.7, 3, D * 0.7, 3), at(0, H + 2, 0)); }
    });
    K.flats = block('flats', 'flat', 16, 12, 5, 3, 13, 6);
    K.office = block('office', 'office', 20, 18, 10, 3.6, 18, 10);
    K.office2 = block('office2', 'office', 16, 16, 13, 3.6, 21, 8);
    K.radio = kind('radio', { size: 20, r: 3, h: 60, snd: 'metal' }, add => {
      for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; add('redSteel', cyl(0.12, 0.25, 58, 6), at(Math.cos(a) * 0.9, 29, Math.sin(a) * 0.9)); }
      for (let y = 2; y < 58; y += 3) add(y % 6 ? 'white' : 'redSteel', cyl(1.05, 1.05, 0.12, 3), at(0, y, 0)); add('lamp', new T.SphereGeometry(0.4, 8, 6), at(0, 58.5, 0)); add('concrete', box(4, 0.6, 4), at(0, 0.3, 0));
    });
    K.tower = block('tower', 'tower', 22, 22, 24, 3.8, 26, 11);
    K.tower2 = block('tower2', 'tower', 18, 26, 32, 3.8, 30, 9);
    return K;
  }
  // what the tornado can lift at this size, for the hint line
  const TIERS = [[0.4, 'bins and post boxes'], [0.6, 'bushes and hay'], [0.8, 'fences'], [1.5, 'cars'], [1.8, 'trees'], [2.4, 'sheds'], [3.2, 'big trees'], [3.6, 'buses and lorries'], [5.5, 'houses'], [7, 'barns and silos'], [8, 'the petrol station'], [10, 'the water tower'], [11, 'the town hall'], [13, 'flats'], [18, 'offices'], [20, 'the radio mast'], [26, 'towers'], [30, 'everything']];
  function canLift(sz) { let t = TIERS[0][1]; for (const [s, n] of TIERS) if (sz >= s) t = n; return t; }
  function next(sz) { for (const [s, n] of TIERS) if (sz < s) return [s, n]; return null; }
  return { all, canLift, next, mats };
})();
