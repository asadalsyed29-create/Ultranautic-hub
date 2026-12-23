// Space Fruit Garden: the garden island floating in space: soil beds, the Seed Storage booth, the Seed Combiner,
// paths, fence, lanterns, grass, the sky with its nebula and ringed planet, and other empty plots drifting nearby.
const World = (() => {
  const PI = Math.PI, TAU = PI * 2;
  const COLS = [-4.7, -2.3, 2.3, 4.7], ROWS = [-0.6, 1.4, 3.4, 5.4, 7.4], BED_W = 1.8, BED_D = 1.25;
  const BEDS = []; for (const z of ROWS) for (const x of COLS) BEDS.push({ x, z });
  const BOOTH = { x: -7.6, z: -5.2, r: 0.35 }, COMB = { x: 7.6, z: -5.2, r: -0.35 };
  let scene, mats, sun, bedSoil = [], comb = {}, booth = {}, drift = [], tapTargets = [], lanterns = [];

  function std(o) { return new THREE.MeshStandardMaterial(o); }
  function withRep(t, rx, ry) { const m = t.map.clone(), b = t.bump ? t.bump.clone() : null; m.needsUpdate = true; m.repeat.set(rx, ry); if (b) { b.needsUpdate = true; b.repeat.set(rx, ry); } return { map: m, bump: b }; }
  const mesh = (g, m, x, y, z, cast = true, rec = true) => { const me = new THREE.Mesh(g, m); me.position.set(x || 0, y || 0, z || 0); me.castShadow = cast; me.receiveShadow = rec; return me; };
  // a box whose texture is in metres (so planks keep their size on any board)
  function box(w, h, d, m) { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); const [a, b] = ax > 0.5 ? [d, h] : ay > 0.5 ? [w, d] : [w, h]; uv.setXY(i, uv.getX(i) * a, uv.getY(i) * b); } return mesh(g, m); }

  function build(sc, q) {
    scene = sc;
    const soil = Tex.soil(11), wood = Tex.wood(3, [122, 84, 50], 3), woodDark = Tex.wood(8, [70, 46, 30], 4), stone = Tex.stones(21), moss = Tex.moss(31), rock = Tex.rock(41);
    mats = {
      soil: std({ map: withRep(soil, 1.2, 0.85).map, bumpMap: withRep(soil, 1.2, 0.85).bump, bumpScale: 0.03, roughness: 1 }),
      wood: std({ map: wood.map, bumpMap: wood.bump, bumpScale: 0.004, roughness: 0.85 }),
      woodDark: std({ map: woodDark.map, bumpMap: woodDark.bump, bumpScale: 0.004, roughness: 0.8 }),
      stone: std({ map: withRep(stone, 2, 2).map, bumpMap: withRep(stone, 2, 2).bump, bumpScale: 0.03, roughness: 0.95, color: 0x9a948a }),
      moss: std({ map: withRep(moss, 14, 14).map, bumpMap: withRep(moss, 14, 14).bump, bumpScale: 0.02, roughness: 1, color: 0x9aa48a }),
      rock: std({ map: withRep(rock, 4, 2).map, bumpMap: withRep(rock, 4, 2).bump, bumpScale: 0.25, roughness: 0.95 }),
      brass: std({ map: Tex.metal([186, 148, 76], 51).map, roughness: 0.32, metalness: 0.85 }),
      copper: std({ map: Tex.metal([176, 96, 60], 52).map, roughness: 0.35, metalness: 0.85 }),
      iron: std({ map: Tex.metal([52, 58, 60], 53, 0.3).map, roughness: 0.55, metalness: 0.6 }),
      glass: new THREE.MeshPhysicalMaterial({ color: 0xdaf0ff, roughness: 0.04, metalness: 0, transmission: 0, transparent: true, opacity: 0.22, depthWrite: false, clearcoat: 1 }),
      lamp: std({ color: 0xffd08a, emissive: 0xffb050, emissiveIntensity: 2.2, roughness: 0.4 })
    };
    // ---------- sky, sun and the ringed planet ----------
    const skyM = new THREE.MeshBasicMaterial({ map: Tex.sky(61), side: THREE.BackSide, depthWrite: false, fog: false });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), skyM); sky.rotation.set(0.35, 0.6, 0.2); scene.add(sky);
    const pl = Tex.planet(71), planet = new THREE.Group();
    const ps = new THREE.Mesh(new THREE.SphereGeometry(130, 64, 32), new THREE.MeshStandardMaterial({ map: pl.map, roughness: 1, fog: false })); planet.add(ps);
    const rg = new THREE.RingGeometry(170, 290, 128, 1), rp = rg.attributes.position, ruv = rg.attributes.uv; for (let i = 0; i < rp.count; i++) { const d = Math.hypot(rp.getX(i), rp.getY(i)); ruv.setXY(i, (d - 170) / 120, 0.5); }
    const ring = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ map: pl.ring, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 1, fog: false })); ring.rotation.x = -PI / 2 + 0.32; planet.add(ring);
    planet.position.set(-420, 160, -560); planet.rotation.set(0.15, 0, 0.35); scene.add(planet);
    const sunDir = new THREE.Vector3(0.55, 0.62, 0.35).normalize();
    sun = new THREE.DirectionalLight(0xfff0dc, 1.9); sun.position.copy(sunDir).multiplyScalar(40); sun.target.position.set(0, 0, 1.5); scene.add(sun, sun.target);
    sun.castShadow = q !== 'low'; sun.shadow.mapSize.set(q === 'high' ? 2048 : 1024, q === 'high' ? 2048 : 1024);
    Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 5, far: 90 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
    scene.add(new THREE.HemisphereLight(0xa8b8ff, 0x4a3426, 0.62));
    const glowT = Tex.glow('255,236,200'), sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xfff4e0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    sp.position.copy(sunDir).multiplyScalar(820); sp.scale.setScalar(150); scene.add(sp);
    const sp2 = sp.clone(); sp2.scale.setScalar(36); sp2.material = sp.material.clone(); sp2.material.color.set(0xffffff); sp2.position.copy(sp.position); scene.add(sp2);

    // ---------- the island ----------
    const R = 15.5, isl = new THREE.Group(); scene.add(isl);
    const edge = a => R * (1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7 + 2) + 0.03 * Math.sin(a * 13));
    { // top: a disc with a wobbly edge, mossy grass
      const N = 96, pos = [0, 0, 0], uv = [0.5, 0.5], idx = [];
      for (let k = 0; k <= N; k++) { const a = k / N * TAU, r = edge(a); pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); uv.push(0.5 + Math.cos(a) * r / (2 * R), 0.5 + Math.sin(a) * r / (2 * R)); if (k) idx.push(0, k + 1, k); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      isl.add(mesh(g, mats.moss, 0, 0, 0, false, true));
    }
    { // underside: a rough rock cone hanging below
      const N = 64, L = 14, pos = [], uv = [], idx = [], nz = Tex.makeNoise(5, 16);
      for (let j = 0; j <= L; j++) { const t = j / L; for (let k = 0; k <= N; k++) { const a = k / N * TAU; const r = edge(a) * (1 - Math.pow(t, 0.75)) * (0.9 + 0.25 * nz(a * 2.5, t * 6)) + (t > 0.98 ? 0 : 0.2); const y = -t * 13 * (0.85 + 0.3 * nz(a * 1.3 + 7, 2)) - (j === 0 ? 0 : 0.15); pos.push(Math.cos(a) * r, j === 0 ? 0.02 : y, Math.sin(a) * r); uv.push(k / N * 6, t * 3); } }
      for (let j = 0; j < L; j++) for (let k = 0; k < N; k++) { const a = j * (N + 1) + k, b = a + N + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      isl.add(mesh(g, mats.rock, 0, 0, 0, false, false));
      // dangling roots and rocks under the edge
      const r = Tex.rng(9); for (let k = 0; k < 14; k++) { const a = r() * TAU, rr = edge(a) * (0.55 + r() * 0.35), s = 0.6 + r() * 1.4; const ro = mesh(new THREE.DodecahedronGeometry(s, 1), mats.rock, Math.cos(a) * rr, -2 - r() * 6, Math.sin(a) * rr, false, false); ro.scale.y = 1.5; ro.rotation.set(r() * 3, r() * 3, r() * 3); isl.add(ro); }
    }
    // rim stones along the edge
    { const r = Tex.rng(17), g = new THREE.DodecahedronGeometry(0.35, 1); for (let k = 0; k < 70; k++) { const a = k / 70 * TAU + r() * 0.05, rr = edge(a) - 0.25; const s = mesh(g, mats.rock, Math.cos(a) * rr, 0.05, Math.sin(a) * rr); s.scale.set(0.8 + r() * 0.9, 0.45 + r() * 0.4, 0.8 + r() * 0.6); s.rotation.set(r(), r() * 3, r()); isl.add(s); } }

    // ---------- paths ----------
    const path = (x0, z0, x1, z1, w) => { const L = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(w, L); g.rotateX(-PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 2, uv.getY(i) * L / 2); const m = mesh(g, mats.stone, (x0 + x1) / 2, 0.012, (z0 + z1) / 2, false, true); m.rotation.y = Math.atan2(x1 - x0, z1 - z0); isl.add(m); };
    path(0, 12.5, 0, -4.6, 2.2); path(-7.6, -4.6, 7.6, -4.6, 1.8); path(-3.5, -1.9, 3.5, -1.9, 0);
    for (const z of [9.3]) path(-6.2, z, 6.2, z, 1.4);

    // ---------- soil beds: plank frames filled with soil ----------
    BEDS.forEach((b, i) => {
      const g = new THREE.Group(); g.position.set(b.x, 0, b.z); isl.add(g);
      const h = 0.32, t = 0.07;
      for (const [w, d, x, z] of [[BED_W, t, 0, -BED_D / 2], [BED_W, t, 0, BED_D / 2], [t, BED_D - t, -BED_W / 2 + t / 2, 0], [t, BED_D - t, BED_W / 2 - t / 2, 0]]) { const p = box(w, h, d, mats.wood); p.position.set(x, h / 2, z); g.add(p); }
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = box(0.1, h + 0.06, 0.1, mats.woodDark); p.position.set(x * (BED_W / 2 - 0.02), (h + 0.06) / 2, z * (BED_D / 2 - 0.02)); g.add(p); }
      // soil surface with soft mounds
      const sg = new THREE.PlaneGeometry(BED_W - 2 * t, BED_D - 2 * t, 24, 16); sg.rotateX(-PI / 2); const sp2 = sg.attributes.position, nz = Tex.makeNoise(100 + i, 8);
      for (let k = 0; k < sp2.count; k++) { const x = sp2.getX(k), z = sp2.getZ(k); sp2.setY(k, 0.03 * nz(x * 3 + 4, z * 3 + 4) + 0.035 * Math.cos(z / (BED_D) * PI * 2) ** 2 * (1 - Math.abs(x) / BED_W)); }
      sg.computeVertexNormals(); const so = mesh(sg, mats.soil, 0, h - 0.06, 0, false, true); g.add(so);
      // an invisible box to tap
      const hit = new THREE.Mesh(new THREE.BoxGeometry(BED_W, 1.2, BED_D), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 0.5; hit.userData.bed = i; g.add(hit); tapTargets.push(hit);
      b.group = g; b.top = h - 0.04; bedSoil.push(so);
    });

    // ---------- fence round the plot, with a gate gap at the front ----------
    { const r = Tex.rng(31), FR = 11.6; const postG = new THREE.BoxGeometry(0.12, 0.9, 0.12);
      let prev = null; for (let k = 0; k <= 56; k++) { const a = k / 56 * TAU + PI / 2; const gap = Math.abs(((a - PI / 2 + PI) % TAU) - PI) < 0.12; const x = Math.cos(a) * FR, z = Math.sin(a) * FR;
        if (!gap) { const p = mesh(postG, mats.woodDark, x, 0.45, z); p.rotation.set((r() - 0.5) * 0.06, -a, (r() - 0.5) * 0.06); isl.add(p); }
        if (prev && !gap && !prev.gap) for (const y of [0.35, 0.72]) { const L = Math.hypot(x - prev.x, z - prev.z); const rail = box(L + 0.06, 0.07, 0.04, mats.wood); rail.position.set((x + prev.x) / 2, y, (z + prev.z) / 2); rail.rotation.y = -Math.atan2(z - prev.z, x - prev.x); isl.add(rail); }
        prev = { x, z, gap }; } }
    // lanterns
    for (const [x, z] of [[-1.6, 10.6], [1.6, 10.6], [-1.6, -3.4], [1.6, -3.4], [-9.6, 2], [9.6, 2]]) {
      const g = new THREE.Group(); g.position.set(x, 0, z); isl.add(g);
      g.add(mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.9, 8), mats.iron, 0, 0.95, 0));
      g.add(mesh(new THREE.BoxGeometry(0.26, 0.04, 0.26), mats.iron, 0, 1.92, 0));
      const l = mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.26, 6), mats.lamp, 0, 2.08, 0, false, false); g.add(l);
      g.add(mesh(new THREE.ConeGeometry(0.2, 0.16, 6), mats.iron, 0, 2.28, 0));
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.glow('255,200,120'), color: 0xffc070, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.y = 2.08; s.scale.setScalar(1.3); g.add(s); lanterns.push(s);
    }
    if (q !== 'low') { const pl1 = new THREE.PointLight(0xffb060, 1.1, 9, 2); pl1.position.set(0, 2.2, 10.6); isl.add(pl1); const pl2 = new THREE.PointLight(0xffb060, 1.0, 10, 2); pl2.position.set(0, 2.2, -3.4); isl.add(pl2); }

    // ---------- grass tufts and little flowers on the lawn ----------
    { const r = Tex.rng(77), blade = new THREE.PlaneGeometry(0.025, 0.2, 1, 3); blade.translate(0, 0.1, 0); const bp = blade.attributes.position; for (let i = 0; i < bp.count; i++) { const y = bp.getY(i); bp.setZ(i, y * y * 1.4); bp.setX(i, bp.getX(i) * (1 - y / 0.21)); }
      const parts = []; for (let k = 0; k < 9; k++) { const b2 = blade.clone(); b2.rotateY(k / 9 * TAU + r()); b2.scale(1, 0.6 + r() * 0.7, 1); b2.translate((r() - 0.5) * 0.08, 0, (r() - 0.5) * 0.08); parts.push(b2); }
      const tuft = THREE.BufferGeometryUtils ? THREE.BufferGeometryUtils.mergeBufferGeometries(parts) : mergeGeos(parts); tuft.computeVertexNormals();
      const n = q === 'low' ? 500 : q === 'high' ? 2200 : 1300, gm = std({ color: 0x4a6e30, roughness: 0.9, side: THREE.DoubleSide });
      const im = new THREE.InstancedMesh(tuft, gm, n), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), col = new THREE.Color(); let c = 0;
      while (c < n) { const a = r() * TAU, rr = Math.sqrt(r()) * 14.4; const x = Math.cos(a) * rr, z = Math.sin(a) * rr; if (rr > edge(a) - 0.6) continue;
        if (Math.abs(x) < 6 && z > -1.6 && z < 8.4) continue; if (Math.abs(x) < 1.3 && z > -5.6) continue; if (Math.abs(z + 4.6) < 1.1 && Math.abs(x) < 8.6) continue; if (Math.abs(z - 9.3) < 0.9 && Math.abs(x) < 6.4) continue;
        if (Math.hypot(x - BOOTH.x, z - BOOTH.z) < 2.6 || Math.hypot(x - COMB.x, z - COMB.z) < 2.4) continue;
        E.set(0, r() * TAU, 0); Q.setFromEuler(E); const s = 0.6 + r() * 0.9; M4.compose(new THREE.Vector3(x, 0, z), Q, new THREE.Vector3(s, s, s)); im.setMatrixAt(c, M4); col.setHSL(0.23 + r() * 0.06, 0.4, 0.24 + r() * 0.14); im.setColorAt(c, col); c++; }
      im.receiveShadow = true; isl.add(im);
      const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 6, 4), std({ color: 0xffffff, roughness: 0.6 }), 160); let f2 = 0;
      while (f2 < 160) { const a = r() * TAU, rr = 9 + r() * 5; if (rr > edge(a) - 0.7) continue; const x = Math.cos(a) * rr, z = Math.sin(a) * rr; M4.makeTranslation(x, 0.18 + r() * 0.1, z); fl.setMatrixAt(f2, M4); col.set([0xf0e6ff, 0xffe680, 0xff9ac8, 0xa8d8ff][f2 % 4]); fl.setColorAt(f2, col); f2++; }
      isl.add(fl); }

    buildBooth(isl); buildCombiner(isl);
    // ---------- other plots drifting nearby, empty for now ----------
    { const r = Tex.rng(5); for (let k = 0; k < 6; k++) { const g = new THREE.Group(), a = k / 6 * TAU + 0.5, d = 60 + r() * 50, s = 0.35 + r() * 0.25; g.position.set(Math.cos(a) * d, -10 + r() * 24, Math.sin(a) * d - 20); g.scale.setScalar(s);
        const top = mesh(new THREE.CylinderGeometry(15, 15, 0.6, 40), mats.moss, 0, -0.3, 0, false, false); g.add(top);
        const under = mesh(new THREE.ConeGeometry(15, 16, 40, 4), mats.rock, 0, -8.6, 0, false, false); under.rotation.x = PI; g.add(under);
        for (let j = 0; j < 6; j++) { const b2 = box(BED_W, 0.32, BED_D, mats.wood); b2.position.set(-3 + (j % 3) * 3, 0.16, -1 + Math.floor(j / 3) * 2.4); g.add(b2); }
        g.userData = { bob: r() * TAU, y: g.position.y, spin: (r() - 0.5) * 0.02 }; scene.add(g); drift.push(g); } }
    return { sun };
  }
  function mergeGeos(list) { // small fallback merge (positions, normals, uvs, indices)
    const out = new THREE.BufferGeometry(), P = [], U = [], I = []; let off = 0;
    for (const g of list) { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); U.push(u.getX(i), u.getY(i)); } const ix = g.index.array; for (const v of ix) I.push(v + off); off += p.count; }
    out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); out.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); out.setIndex(I); return out;
  }

  // ---------- the Seed Storage booth: a wooden stall with a wall of seed drawers ----------
  function buildBooth(isl) {
    const g = new THREE.Group(); g.position.set(BOOTH.x, 0, BOOTH.z); g.rotation.y = BOOTH.r; isl.add(g);
    const W = 3.4, D = 1.6, H = 2.6;
    const floor = box(W + 0.4, 0.18, D + 0.8, mats.woodDark); floor.position.set(0, 0.09, 0.2); g.add(floor);
    const dm = new THREE.MeshStandardMaterial({ map: Tex.drawers(91), roughness: 0.75 }); const back = box(W, H - 0.3, 0.5, mats.woodDark); back.position.set(0, 0.18 + (H - 0.3) / 2, -D / 2 + 0.25); g.add(back);
    const front = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.12, H - 0.42), dm); front.position.set(0, 0.18 + (H - 0.3) / 2, -D / 2 + 0.505); g.add(front);
    for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2 + 0.3]) { const p = box(0.14, H + 0.2, 0.14, mats.wood); p.position.set(x, (H + 0.2) / 2, z); g.add(p); }
    const counter = box(W + 0.1, 0.95, 0.5, mats.wood); counter.position.set(0, 0.18 + 0.475, D / 2 + 0.05); g.add(counter);
    const top = box(W + 0.3, 0.07, 0.66, mats.woodDark); top.position.set(0, 1.16, D / 2 + 0.05); g.add(top);
    // roof: two sloped boards of dark planks with a ridge
    for (const s of [-1, 1]) { const rf = box(W + 0.7, 0.08, 1.45, mats.woodDark); rf.position.set(0, H + 0.5, s * 0.6 + 0.15); rf.rotation.x = s * 0.55; g.add(rf); }
    const ridge = box(W + 0.75, 0.12, 0.12, mats.wood); ridge.position.set(0, H + 0.88, 0.15); g.add(ridge);
    // sign
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.55), new THREE.MeshStandardMaterial({ map: Tex.sign('Seed Storage'), roughness: 0.8 })); sg.position.set(0, H + 0.2, D / 2 + 0.55); sg.rotation.x = -0.1; g.add(sg);
    // jars of seeds on the counter
    const r = Tex.rng(3); for (let k = 0; k < 7; k++) { const x = -1.4 + k * 0.45, h = 0.22 + r() * 0.12; const jar = mesh(new THREE.CylinderGeometry(0.1, 0.1, h, 16, 1, true), mats.glass, x, 1.2 + h / 2, D / 2 + 0.05, false, false); g.add(jar);
      const fill = mesh(new THREE.CylinderGeometry(0.092, 0.092, h * (0.5 + r() * 0.35), 14), std({ color: new THREE.Color().setHSL(r(), 0.5, 0.45), roughness: 0.9 }), x, 1.2 + h * 0.3, D / 2 + 0.05); g.add(fill);
      g.add(mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.035, 16), mats.brass, x, 1.2 + h + 0.018, D / 2 + 0.05)); }
    // sacks beside the stall
    for (const [x, z, s] of [[W / 2 + 0.55, 0.6, 1], [W / 2 + 0.45, 1.25, 0.8], [-W / 2 - 0.5, 0.9, 0.9]]) { const sk = mesh(new THREE.SphereGeometry(0.34, 14, 10), std({ map: Tex.wood(12, [170, 150, 110], 9).map, roughness: 1 }), x, 0.3 * s, z); sk.scale.set(s, s * 1.15, s * 0.9); g.add(sk); }
    const hit = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, H + 1, D + 1.4), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(0, H / 2, 0.3); hit.userData.act = 'booth'; g.add(hit); tapTargets.push(hit);
    booth.group = g;
  }

  // ---------- the Seed Combiner: ten brass funnels round a glass dome on a stone base ----------
  function buildCombiner(isl) {
    const g = new THREE.Group(); g.position.set(COMB.x, 0, COMB.z); g.rotation.y = COMB.r; isl.add(g);
    const base = mesh(new THREE.CylinderGeometry(1.5, 1.7, 0.5, 40), mats.stone, 0, 0.25, 0); g.add(base);
    const plinth = mesh(new THREE.CylinderGeometry(1.15, 1.3, 0.6, 40), mats.iron, 0, 0.8, 0); g.add(plinth);
    { const t = mesh(new THREE.TorusGeometry(1.18, 0.05, 8, 48), mats.brass, 0, 1.1, 0); t.rotation.x = PI / 2; g.add(t); }
    // dome and the glowing heart
    const dome = mesh(new THREE.SphereGeometry(0.75, 40, 20, 0, TAU, 0, PI / 2), mats.glass, 0, 1.1, 0, false, false); g.add(dome);
    const heartM = std({ color: 0x302040, emissive: 0x9a6aff, emissiveIntensity: 0.6, roughness: 0.3 });
    const heart = mesh(new THREE.IcosahedronGeometry(0.26, 3), heartM, 0, 1.45, 0, false, false); g.add(heart);
    const hs = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.glow('200,170,255'), color: 0xb090ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); hs.position.y = 1.45; hs.scale.setScalar(1.4); g.add(hs);
    { const t = mesh(new THREE.TorusGeometry(0.76, 0.04, 8, 48), mats.brass, 0, 1.1, 0); t.rotation.x = PI / 2; g.add(t); }
    g.add(mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.25, 10), mats.brass, 0, 1.92, 0));
    // funnels, each with a copper pipe into the dome and a lamp that lights when a seed is in it
    const lathe = new THREE.LatheGeometry([new THREE.Vector2(0.03, 0), new THREE.Vector2(0.05, 0.12), new THREE.Vector2(0.06, 0.2), new THREE.Vector2(0.2, 0.42), new THREE.Vector2(0.22, 0.46)], 20);
    const lamps = [];
    for (let k = 0; k < 10; k++) {
      const a = k / 10 * TAU, x = Math.cos(a) * 1.0, z = Math.sin(a) * 1.0;
      const fu = mesh(lathe, mats.brass, x, 1.1, z); fu.material.side = THREE.DoubleSide; g.add(fu);
      const pts = [new THREE.Vector3(x, 1.12, z), new THREE.Vector3(x * 0.9, 1.0, z * 0.9), new THREE.Vector3(x * 0.72, 1.05, z * 0.72)];
      g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.025, 6), mats.copper));
      const lm = std({ color: 0x302820, emissive: 0x000000, roughness: 0.3 }); const l = mesh(new THREE.SphereGeometry(0.045, 10, 8), lm, Math.cos(a) * 1.32, 0.9, Math.sin(a) * 1.32); g.add(l); lamps.push(lm);
    }
    // the crank wheel on the side
    const wheel = new THREE.Group(); wheel.position.set(1.45, 0.85, 0); wheel.rotation.y = PI / 2; g.add(wheel);
    wheel.add(mesh(new THREE.TorusGeometry(0.3, 0.035, 8, 32), mats.brass)); for (let k = 0; k < 6; k++) { const sp3 = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.6, 6), mats.brass); sp3.rotation.z = k / 6 * PI; wheel.add(sp3); }
    wheel.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8), mats.iron, 0.24, 0.12, 0.1).rotateX(PI / 2));
    // sign on a post
    const post = box(0.1, 1.6, 0.1, mats.woodDark); post.position.set(-1.0, 0.8, 1.55); g.add(post);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.42), new THREE.MeshStandardMaterial({ map: Tex.sign('Seed Combiner'), roughness: 0.8 })); sg.position.set(-1.0, 1.55, 1.61); g.add(sg);
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 2.6, 16), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 1.2; hit.userData.act = 'combiner'; g.add(hit); tapTargets.push(hit);
    Object.assign(comb, { group: g, heart, heartM, hs, lamps, wheel, spin: 0, burst: 0 });
  }

  // ---------- per frame ----------
  function tick(t, dt) {
    for (const d of drift) { d.position.y = d.userData.y + Math.sin(t * 0.25 + d.userData.bob) * 1.2; d.rotation.y += d.userData.spin * dt; }
    for (let k = 0; k < lanterns.length; k++) lanterns[k].material.opacity = 0.85 + Math.sin(t * 7 + k * 3) * 0.05 + Math.sin(t * 13 + k) * 0.04;
    if (comb.heart) {
      comb.burst = Math.max(0, comb.burst - dt * 0.8); const b = comb.burst;
      comb.heart.rotation.y += dt * (0.4 + b * 8); comb.heart.rotation.x += dt * 0.25; comb.heart.position.y = 1.45 + Math.sin(t * 1.6) * 0.04;
      comb.heartM.emissiveIntensity = 0.55 + Math.sin(t * 2.2) * 0.15 + b * 3; comb.hs.scale.setScalar(1.3 + Math.sin(t * 2.2) * 0.1 + b * 2.4);
      comb.wheel.rotation.z -= dt * b * 9;
    }
  }
  function setCombLamps(n, col) { if (!comb.lamps) return; comb.lamps.forEach((m, k) => { m.emissive.set(k < n ? 0xffc864 : 0x000000); m.emissiveIntensity = k < n ? 2 : 0; }); }
  function burst(rgb) { comb.burst = 1; if (rgb) { comb.heartM.emissive.setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255); comb.hs.material.color.setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255); } }
  return { build, tick, BEDS, BOOTH, COMB, BED_W, BED_D, targets: () => tapTargets, setCombLamps, burst, comb: () => comb };
})();
