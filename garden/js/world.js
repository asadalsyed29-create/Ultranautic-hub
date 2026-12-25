// Space Fruit Garden: floating islands in space. The middle island's stone plaza holds the Seed Storage booth and
// the Seed Combiner; round it float 6 garden islands (one per player in a server), each with a fenced plot of
// 12 soil beds, joined to the middle by a wooden bridge.
// Also the sky with its nebula and ringed planet, lanterns, grass and other islands drifting by.
const World = (() => {
  const PI = Math.PI, TAU = PI * 2;
  const NPLOT = 6, PLOT_R = 32, CEN_R = 13.5, PISL_R = 12.5, BW = 1.25, PLAZA_R = 9.5, FW = 6.6, FD = 5.6; // plot fence half sizes
  const BED_W = 1.8, BED_D = 1.25, BCOLS = [-3.4, 0, 3.4], BROWS = [-3.2, -1.05, 1.1, 3.25];
  const BOOTH = { x: 0, z: -4.6, r: 0 }, CARVE = { x: 0, z: 4.6, r: PI }, COMB_L = { x: -4.0, z: -8.0 }; // each plot's combiner sits by its gate
  // the Fruit Blender and the visitor's pad stand on the plaza between two bridges, facing the middle
  const BLEND = { x: Math.sin(PI * 2 / 3) * 5.6, z: Math.cos(PI * 2 / 3) * 5.6, r: PI * 2 / 3 + PI }, ALIEN = { x: Math.sin(PI * 5 / 3) * 5.6, z: Math.cos(PI * 5 / 3) * 5.6, r: PI * 5 / 3 + PI };
  const plots = []; // { a, x, z, group, sign, beds: [{ group, top, x, z }] }
  let blender = {}, alien = {}; let scene, mats, sun, twinkle = null, shoots = [], moonG = null, combs = [], booth = {}, carve = {}, drift = [], lanterns = [];
  // the islands: the middle one, then one under each plot
  const plotA = i => i / NPLOT * TAU + PI / NPLOT;
  const isles = [{ x: 0, z: 0, R: CEN_R, ph: 1 }]; for (let i = 0; i < NPLOT; i++) isles.push({ x: Math.sin(plotA(i)) * PLOT_R, z: Math.cos(plotA(i)) * PLOT_R, R: PISL_R, ph: 2 + i * 1.7 });
  const edgeOf = (I, a) => I.R * (1 + 0.06 * Math.sin(a * 3 + I.ph) + 0.04 * Math.sin(a * 7 + I.ph * 2) + 0.025 * Math.sin(a * 13 + I.ph * 3));
  const inIsle = (I, x, z, m = 0.4) => Math.hypot(x - I.x, z - I.z) < edgeOf(I, Math.atan2(z - I.z, x - I.x)) - m;
  const BR0 = CEN_R - 2, BR1 = PLOT_R - PISL_R + 1.6; // where the bridges start and end (along the line out from the middle)
  const onBridge = (x, z) => { for (let i = 0; i < NPLOT; i++) { const a = plotA(i), along = x * Math.sin(a) + z * Math.cos(a), side = x * Math.cos(a) - z * Math.sin(a); if (Math.abs(side) < BW && along > BR0 && along < BR1) return true; } return false; };
  const onIsland = (x, z) => isles.some(I => inIsle(I, x, z)) || onBridge(x, z);

  function std(o) { return new THREE.MeshStandardMaterial(o); }
  function withRep(t, rx, ry) { const m = t.map.clone(), b = t.bump ? t.bump.clone() : null; m.needsUpdate = true; m.repeat.set(rx, ry); if (b) { b.needsUpdate = true; b.repeat.set(rx, ry); } return { map: m, bump: b }; }
  const mesh = (g, m, x, y, z, cast = true, rec = true) => { const me = new THREE.Mesh(g, m); me.position.set(x || 0, y || 0, z || 0); me.castShadow = cast; me.receiveShadow = rec; return me; };
  function box(w, h, d, m) { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); const [a, b] = ax > 0.5 ? [d, h] : ay > 0.5 ? [w, d] : [w, h]; uv.setXY(i, uv.getX(i) * a, uv.getY(i) * b); } return mesh(g, m); }
  // local (lx, lz) in a frame at (f.x, f.z) turned by f.r -> world
  const toWorld = (f, lx, lz) => [f.x + lx * Math.cos(f.r) + lz * Math.sin(f.r), f.z - lx * Math.sin(f.r) + lz * Math.cos(f.r)];
  // a solid box for the ball to bump into, given in a frame's local space
  function solid(f, lx, y, lz, hx, hy, hz, lr = 0) { const [x, z] = toWorld(f, lx, lz); return Phys.add({ x, y, z, hx, hy, hz, r: f.r + lr }); }

  function build(sc, q) {
    scene = sc;
    const soil = Tex.soil(11), wood = Tex.wood(3, [122, 84, 50], 3), woodDark = Tex.wood(8, [70, 46, 30], 4), stone = Tex.stones(21), moss = Tex.moss(31), rock = Tex.rock(41);
    mats = {
      soil: std({ map: withRep(soil, 1.2, 0.85).map, bumpMap: withRep(soil, 1.2, 0.85).bump, bumpScale: 0.03, roughness: 1 }),
      wood: std({ map: wood.map, bumpMap: wood.bump, bumpScale: 0.004, roughness: 0.85 }),
      woodDark: std({ map: woodDark.map, bumpMap: woodDark.bump, bumpScale: 0.004, roughness: 0.8 }),
      stone: std({ map: withRep(stone, 2, 2).map, bumpMap: withRep(stone, 2, 2).bump, bumpScale: 0.03, roughness: 0.95, color: 0x9a948a }),
      moss: std({ map: withRep(moss, 34, 34).map, bumpMap: withRep(moss, 34, 34).bump, bumpScale: 0.02, roughness: 1, color: 0x9aa48a }),
      rock: std({ map: withRep(rock, 4, 2).map, bumpMap: withRep(rock, 4, 2).bump, bumpScale: 0.25, roughness: 0.95 }),
      brass: std({ map: Tex.metal([186, 148, 76], 51).map, roughness: 0.32, metalness: 0.85 }),
      copper: std({ map: Tex.metal([176, 96, 60], 52).map, roughness: 0.35, metalness: 0.85 }),
      iron: std({ map: Tex.metal([52, 58, 60], 53, 0.3).map, roughness: 0.55, metalness: 0.6 }),
      glass: new THREE.MeshPhysicalMaterial({ color: 0xdaf0ff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false, clearcoat: 1 }),
      rope: std({ color: 0x9a8058, roughness: 1 }),
      lamp: std({ color: 0xffd08a, emissive: 0xffb050, emissiveIntensity: 2.2, roughness: 0.4 })
    };
    Phys.setGround((x, z) => onIsland(x, z) ? 0 : -1000);
    // ---------- sky, sun and the ringed planet ----------
    const skyM = new THREE.MeshBasicMaterial({ map: Tex.sky(61, q === 'high' && !matchMedia('(pointer: coarse)').matches), side: THREE.BackSide, depthWrite: false, fog: false });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), skyM); sky.rotation.set(0.35, 0.6, 0.2); scene.add(sky);
    const pl = Tex.planet(71), planet = new THREE.Group();
    const ps = new THREE.Mesh(new THREE.SphereGeometry(130, 64, 32), new THREE.MeshStandardMaterial({ map: pl.map, roughness: 1, fog: false })); planet.add(ps);
    const rg = new THREE.RingGeometry(170, 290, 128, 1), rp = rg.attributes.position, ruv = rg.attributes.uv; for (let i = 0; i < rp.count; i++) { const d = Math.hypot(rp.getX(i), rp.getY(i)); ruv.setXY(i, (d - 170) / 120, 0.5); }
    const ring = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ map: pl.ring, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 1, fog: false })); ring.rotation.x = -PI / 2 + 0.32; planet.add(ring);
    planet.position.set(-420, 160, -560); planet.rotation.set(0.15, 0, 0.35); scene.add(planet);
    const sunDir = new THREE.Vector3(0.55, 0.62, 0.35).normalize();
    sun = new THREE.DirectionalLight(0xfff0dc, 1.9); sun.userData.dir = sunDir; scene.add(sun, sun.target);
    sun.castShadow = q !== 'low'; sun.shadow.mapSize.set(q === 'high' ? 2048 : 1024, q === 'high' ? 2048 : 1024);
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 5, far: 90 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
    scene.add(new THREE.HemisphereLight(0xa8b8ff, 0x4a3426, 0.62));
    const glowT = Tex.glow('255,236,200'), sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xfff4e0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    sp.position.copy(sunDir).multiplyScalar(820); sp.scale.setScalar(150); scene.add(sp);
    const sp2 = sp.clone(); sp2.scale.setScalar(36); sp2.material = sp.material.clone(); sp2.material.color.set(0xffffff); sp2.position.copy(sp.position); scene.add(sp2);
    // a cratered moon, a far blue star and a lilac one, twinkling stars and the odd shooting star
    moonG = new THREE.Mesh(new THREE.SphereGeometry(34, 48, 24), new THREE.MeshStandardMaterial({ map: Tex.moon(81), roughness: 1, fog: false })); moonG.position.set(480, 120, 420); scene.add(moonG);
    for (const [pos, col, sc] of [[[-300, 260, 640], 0x9ec8ff, 90], [[620, 40, -380], 0xe0a8ff, 70]]) { const st = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); st.position.set(...pos); st.scale.setScalar(sc); scene.add(st); const c2 = st.clone(); c2.material = st.material.clone(); c2.material.color.set(0xffffff); c2.scale.setScalar(sc * 0.18); scene.add(c2); }
    { const N = q === 'low' ? 250 : 600, pos = [], col = [], r = Tex.rng(55), cl = new THREE.Color();
      for (let k = 0; k < N; k++) { const u = r() * 2 - 1, a = r() * TAU, rr = Math.sqrt(1 - u * u); pos.push(Math.cos(a) * rr * 850, u * 850, Math.sin(a) * rr * 850); cl.setHSL([0.6, 0.08, 0.0, 0.75][k % 4], 0.5, 0.85); col.push(cl.r, cl.g, cl.b); }
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      twinkle = new THREE.Points(gg, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, map: glowT, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); scene.add(twinkle); }
    { const sg = new THREE.PlaneGeometry(1, 1); sg.translate(-0.5, 0, 0); const c = document.createElement('canvas'); c.width = 256; c.height = 16; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.85, 'rgba(220,235,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = gr; x.fillRect(0, 5, 256, 6); const tt = new THREE.CanvasTexture(c);
      for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: tt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); m.visible = false; scene.add(m); shoots.push({ m, t: -2 - k * 4, v: new THREE.Vector3() }); } }

    // ---------- the islands ----------
    const isl = new THREE.Group(); scene.add(isl);
    isles.forEach((I, n) => {
      const g = new THREE.Group(); g.position.set(I.x, 0, I.z); isl.add(g); const D = I.R * 2.2;
      { const N = 120, pos = [0, 0, 0], uv = [0.5, 0.5], idx = [];
        for (let k = 0; k <= N; k++) { const a = k / N * TAU, r = edgeOf(I, a); pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); uv.push(0.5 + Math.cos(a) * r / 30, 0.5 + Math.sin(a) * r / 30); if (k) idx.push(0, k + 1, k); }
        const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ge.setIndex(idx); ge.computeVertexNormals();
        g.add(mesh(ge, mats.moss, 0, 0, 0, false, true)); }
      { const N = 80, L = 14, pos = [], uv = [], idx = [], nz = Tex.makeNoise(5 + n * 7, 16);
        for (let j = 0; j <= L; j++) { const t = j / L; for (let k = 0; k <= N; k++) { const a = k / N * TAU; const r = edgeOf(I, a) * (1 - Math.pow(t, 0.75)) * (0.9 + 0.25 * nz(a * 2.5, t * 6)) + (t > 0.98 ? 0 : 0.2); const y = -t * D * (0.85 + 0.3 * nz(a * 1.3 + 7, 2)) - (j === 0 ? 0 : 0.15); pos.push(Math.cos(a) * r, j === 0 ? 0.02 : y, Math.sin(a) * r); uv.push(k / N * I.R / 4, t * D / 8); } }
        for (let j = 0; j < L; j++) for (let k = 0; k < N; k++) { const a = j * (N + 1) + k, b = a + N + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
        const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ge.setIndex(idx); ge.computeVertexNormals();
        g.add(mesh(ge, mats.rock, 0, 0, 0, false, false));
        const r = Tex.rng(9 + n); for (let k = 0; k < 8; k++) { const a = r() * TAU, rr = edgeOf(I, a) * (0.5 + r() * 0.35), sz = 0.6 + r() * I.R * 0.1; const ro = mesh(new THREE.DodecahedronGeometry(sz, 1), mats.rock, Math.cos(a) * rr, -2 - r() * D * 0.4, Math.sin(a) * rr, false, false); ro.scale.y = 1.5; ro.rotation.set(r() * 3, r() * 3, r() * 3); g.add(ro); } }
      { const r = Tex.rng(17 + n), ge = new THREE.DodecahedronGeometry(0.4, 1), N = Math.round(I.R * 4); for (let k = 0; k < N; k++) { const a = k / N * TAU + r() * 0.02, rr = edgeOf(I, a) - 0.3;
        // no stones where a bridge meets the island
        const wx = I.x + Math.cos(a) * rr, wz = I.z + Math.sin(a) * rr; let gap = false; for (let i = 0; i < NPLOT; i++) { const pa = plotA(i), side = wx * Math.cos(pa) - wz * Math.sin(pa), along = wx * Math.sin(pa) + wz * Math.cos(pa); if (Math.abs(side) < BW + 0.3 && along > BR0 - 1 && along < BR1 + 1) gap = true; } if (gap) continue;
        const st = mesh(ge, mats.rock, Math.cos(a) * rr, 0.05, Math.sin(a) * rr); st.scale.set(0.8 + r() * 0.9, 0.45 + r() * 0.5, 0.8 + r() * 0.6); st.rotation.set(r(), r() * 3, r()); g.add(st); } }
    });

    // ---------- plaza and paths ----------
    { const g = new THREE.CircleGeometry(PLAZA_R, 64); g.rotateX(-PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * PLAZA_R, uv.getY(i) * PLAZA_R); isl.add(mesh(g, mats.stone, 0, 0.012, 0, false, true));
      const rimG = new THREE.TorusGeometry(PLAZA_R, 0.12, 6, 96); rimG.rotateX(PI / 2); isl.add(mesh(rimG, mats.woodDark, 0, 0.03, 0, false, true)); }
    const path = (x0, z0, x1, z1, w) => { const L = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(w, L); g.rotateX(-PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 2, uv.getY(i) * L / 2); const m = mesh(g, mats.stone, (x0 + x1) / 2, 0.011, (z0 + z1) / 2, false, true); m.rotation.y = Math.atan2(x1 - x0, z1 - z0); isl.add(m); };

    // ---------- the plots ----------
    for (let i = 0; i < NPLOT; i++) {
      const a = i / NPLOT * TAU + PI / NPLOT, P = { i, a, r: a, x: Math.sin(a) * PLOT_R, z: Math.cos(a) * PLOT_R, beds: [] };
      const g = new THREE.Group(); g.position.set(P.x, 0, P.z); g.rotation.y = a; isl.add(g); P.group = g;
      // a stone path from the plaza to the bridge, the bridge over the gap, then a path to the gate
      const sa = Math.sin(a), ca = Math.cos(a), [gx, gz] = toWorld(P, 0, -FD - 0.6);
      path(sa * (PLAZA_R - 0.3), ca * (PLAZA_R - 0.3), sa * (BR0 + 0.6), ca * (BR0 + 0.6), 1.8);
      path(sa * (BR1 - 0.6), ca * (BR1 - 0.6), gx, gz, 1.8);
      buildBridge(isl, a, i);
      // ground inside the fence: worked soil-and-straw edge with a low grass inside
      BROWS.forEach((bz, ri) => BCOLS.forEach((bx, ci) => {
        const bg = new THREE.Group(); bg.position.set(bx, 0, bz); g.add(bg);
        const h = 0.32, t = 0.07;
        for (const [w, d, x, z] of [[BED_W, t, 0, -BED_D / 2], [BED_W, t, 0, BED_D / 2], [t, BED_D - t, -BED_W / 2 + t / 2, 0], [t, BED_D - t, BED_W / 2 - t / 2, 0]]) { const p = box(w, h, d, mats.wood); p.position.set(x, h / 2, z); bg.add(p); }
        for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = box(0.1, h + 0.06, 0.1, mats.woodDark); p.position.set(x * (BED_W / 2 - 0.02), (h + 0.06) / 2, z * (BED_D / 2 - 0.02)); bg.add(p); }
        const sg = new THREE.PlaneGeometry(BED_W - 2 * t, BED_D - 2 * t, 20, 12); sg.rotateX(-PI / 2); const sp2 = sg.attributes.position, nz = Tex.makeNoise(100 + i * 12 + ri * 3 + ci, 8);
        for (let k = 0; k < sp2.count; k++) { const x = sp2.getX(k), z = sp2.getZ(k); sp2.setY(k, 0.03 * nz(x * 3 + 4, z * 3 + 4) + 0.035 * Math.cos(z / BED_D * PI * 2) ** 2 * (1 - Math.abs(x) / BED_W)); }
        sg.computeVertexNormals(); bg.add(mesh(sg, mats.soil, 0, h - 0.06, 0, false, true));
        // the ball can't roll into a bed (it would squash the plants)
        solid(P, bx, 0.5, bz, BED_W / 2, 0.5, BED_D / 2);
        const [wx, wz] = toWorld(P, bx, bz); P.beds.push({ group: bg, top: h - 0.04, x: wx, z: wz });
      }));
      // fence with a gate gap facing the plaza
      { const postG = new THREE.BoxGeometry(0.12, 0.95, 0.12), r = Tex.rng(30 + i), pts = [];
        const side = (x0, z0, x1, z1, n) => { for (let k = 0; k <= n; k++) pts.push([x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n]); };
        side(-1.3, -FD, -FW, -FD, 4); side(-FW, -FD, -FW, FD, 8); side(-FW, FD, FW, FD, 10); side(FW, FD, FW, -FD, 8); side(FW, -FD, 1.3, -FD, 4);
        const runs = [pts.slice(0, 5), pts.slice(5, 14), pts.slice(14, 25), pts.slice(25, 34), pts.slice(34)];
        for (const run of runs) for (let k = 0; k < run.length; k++) {
          const [x, z] = run[k]; const p = mesh(postG, mats.woodDark, x, 0.475, z); p.rotation.set((r() - 0.5) * 0.05, 0, (r() - 0.5) * 0.05); g.add(p);
          if (k) { const [px, pz] = run[k - 1], L = Math.hypot(x - px, z - pz), ang = Math.atan2(x - px, z - pz); for (const y of [0.36, 0.76]) { const rail = box(0.04, 0.07, L + 0.06, mats.wood); rail.position.set((x + px) / 2, y, (z + pz) / 2); rail.rotation.y = ang; g.add(rail); }
            solid(P, (x + px) / 2, 0.6, (z + pz) / 2, 0.08, 0.6, L / 2 + 0.06, ang); }
        }
        // gate posts and a name board over the gate
        for (const x of [-1.3, 1.3]) { const gp = box(0.18, 2.3, 0.18, mats.woodDark); gp.position.set(x, 1.15, -FD); g.add(gp); }
        const beam = box(3.0, 0.16, 0.18, mats.woodDark); beam.position.set(0, 2.25, -FD); g.add(beam);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.5), new THREE.MeshStandardMaterial({ map: Tex.sign('Empty plot'), roughness: 0.8 })); sign.position.set(0, 1.86, -FD - 0.1); sign.rotation.y = PI; g.add(sign); P.sign = sign; P.signText = 'Empty plot';
      }
      // a lantern at each gate
      for (const x of [-1.9, 1.9]) addLantern(g, x, -FD - 0.6);
      plots.push(P);
    }
    // lanterns round the plaza
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; const lg = new THREE.Group(); isl.add(lg); addLantern(lg, Math.sin(a) * (PLAZA_R + 0.6), Math.cos(a) * (PLAZA_R + 0.6)); }
    if (q !== 'low') { const pl1 = new THREE.PointLight(0xffb060, 1.0, 14, 2); pl1.position.set(0, 3, 0); isl.add(pl1); }

    // ---------- grass tufts and little flowers on the lawn ----------
    const free = (x, z) => { const r = Math.hypot(x, z); if (r < PLAZA_R + 0.5) return false; for (let i = 0; i < NPLOT; i++) { const pa = plotA(i); if (Math.abs(x * Math.cos(pa) - z * Math.sin(pa)) < 1.3 && x * Math.sin(pa) + z * Math.cos(pa) > 0 && x * Math.sin(pa) + z * Math.cos(pa) < PLOT_R) return false; } for (const P of plots) { const dx = x - P.x, dz = z - P.z, lx = dx * Math.cos(P.r) - dz * Math.sin(P.r), lz = dx * Math.sin(P.r) + dz * Math.cos(P.r); if (Math.abs(lx) < FW + 0.4 && lz > -FD - 4 && lz < FD + 0.4) return false; if (Math.abs(lx) < 1.3 && lz < 0) { const pr = Math.hypot(x, z); if (pr < PLOT_R) return false; } } return true; };
    { const r = Tex.rng(77), blade = new THREE.PlaneGeometry(0.025, 0.2, 1, 3); blade.translate(0, 0.1, 0); const bp = blade.attributes.position; for (let i = 0; i < bp.count; i++) { const y = bp.getY(i); bp.setZ(i, y * y * 1.4); bp.setX(i, bp.getX(i) * (1 - y / 0.21)); }
      const parts = []; for (let k = 0; k < 9; k++) { const b2 = blade.clone(); b2.rotateY(k / 9 * TAU + r()); b2.scale(1, 0.6 + r() * 0.7, 1); b2.translate((r() - 0.5) * 0.08, 0, (r() - 0.5) * 0.08); parts.push(b2); }
      const tuft = mergeGeos(parts); tuft.computeVertexNormals();
      const n = q === 'low' ? 1500 : q === 'high' ? 6000 : 3500, gm = std({ color: 0x4a6e30, roughness: 0.9, side: THREE.DoubleSide });
      const im = new THREE.InstancedMesh(tuft, gm, n), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), col = new THREE.Color(); let c = 0, tries = 0;
      const spot = () => { const I = isles[Math.floor(r() * isles.length)], a = r() * TAU, rr = Math.sqrt(r()) * I.R * 1.12; return [I.x + Math.cos(a) * rr, I.z + Math.sin(a) * rr, I]; };
      while (c < n && tries++ < n * 8) { const [x, z, I] = spot(); if (!inIsle(I, x, z, 1) || !free(x, z)) continue;
        E.set(0, r() * TAU, 0); Q.setFromEuler(E); const s = 0.6 + r() * 0.9; M4.compose(new THREE.Vector3(x, 0, z), Q, new THREE.Vector3(s, s, s)); im.setMatrixAt(c, M4); col.setHSL(0.23 + r() * 0.06, 0.4, 0.24 + r() * 0.14); im.setColorAt(c, col); c++; }
      im.count = c; im.receiveShadow = true; isl.add(im);
      const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 6, 4), std({ color: 0xffffff, roughness: 0.6 }), 400); let f2 = 0; tries = 0;
      while (f2 < 400 && tries++ < 4000) { const [x, z, I] = spot(); if (!inIsle(I, x, z, 0.8) || !free(x, z)) continue; M4.makeTranslation(x, 0.18 + r() * 0.1, z); fl.setMatrixAt(f2, M4); col.set([0xf0e6ff, 0xffe680, 0xff9ac8, 0xa8d8ff][f2 % 4]); fl.setColorAt(f2, col); f2++; }
      fl.count = f2; isl.add(fl); }

    buildBooth(isl); buildCarver(isl); buildBlender(isl); buildAlien(isl);
    for (const P of plots) { const [x, z] = toWorld(P, COMB_L.x, COMB_L.z); P.comb = { x, z, r: P.a + PI / 2 }; combs.push(buildCombiner(isl, P.comb)); }
    { const r = Tex.rng(5); for (let k = 0; k < 6; k++) { const g = new THREE.Group(), a = k / 6 * TAU + 0.5, d = 110 + r() * 60, s = 0.35 + r() * 0.25; g.position.set(Math.cos(a) * d, -14 + r() * 30, Math.sin(a) * d); g.scale.setScalar(s);
        g.add(mesh(new THREE.CylinderGeometry(15, 15, 0.6, 40), mats.moss, 0, -0.3, 0, false, false));
        const under = mesh(new THREE.ConeGeometry(15, 16, 40, 4), mats.rock, 0, -8.6, 0, false, false); under.rotation.x = PI; g.add(under);
        for (let j = 0; j < 6; j++) { const b2 = box(BED_W, 0.32, BED_D, mats.wood); b2.position.set(-3 + (j % 3) * 3, 0.16, -1 + Math.floor(j / 3) * 2.4); g.add(b2); }
        g.userData = { bob: r() * TAU, y: g.position.y, spin: (r() - 0.5) * 0.02 }; scene.add(g); drift.push(g); } }
    return { sun };
  }
  function addLantern(parent, x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.9, 8), mats.iron, 0, 0.95, 0));
    g.add(mesh(new THREE.BoxGeometry(0.26, 0.04, 0.26), mats.iron, 0, 1.92, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.26, 6), mats.lamp, 0, 2.08, 0, false, false));
    g.add(mesh(new THREE.ConeGeometry(0.2, 0.16, 6), mats.iron, 0, 2.28, 0));
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.glow('255,200,120'), color: 0xffc070, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.y = 2.08; s.scale.setScalar(1.3); g.add(s); lanterns.push(s);
    const w = new THREE.Vector3(); g.updateWorldMatrix(true, false); g.getWorldPosition(w); Phys.add({ x: w.x, y: 1, z: w.z, hx: 0.08, hy: 1, hz: 0.08, r: 0 });
  }
  function mergeGeos(list) {
    const out = new THREE.BufferGeometry(), P = [], U = [], I = []; let off = 0;
    for (const g of list) { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); U.push(u.getX(i), u.getY(i)); } for (const v of g.index.array) I.push(v + off); off += p.count; }
    out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); out.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); out.setIndex(I); return out;
  }
  // ---------- a plank bridge with rope rails between the middle island and a garden island ----------
  function buildBridge(parent, a, i) {
    const g = new THREE.Group(); g.rotation.y = a; parent.add(g); // local +z = out from the middle
    const r = Tex.rng(300 + i), L = BR1 - BR0, n = Math.round(L / 0.34);
    for (let k = 0; k < n; k++) { const z = BR0 + (k + 0.5) * L / n, p = box(BW * 2 + 0.1 + (r() - 0.5) * 0.12, 0.08, L / n - 0.035, r() < 0.5 ? mats.wood : mats.woodDark); p.position.set((r() - 0.5) * 0.05, -0.02 + (r() - 0.5) * 0.015, z); p.rotation.y = (r() - 0.5) * 0.03; g.add(p); }
    for (const x of [-BW + 0.15, BW - 0.15]) { const be = box(0.16, 0.18, L, mats.woodDark); be.position.set(x, -0.15, BR0 + L / 2); g.add(be); }
    const postG = new THREE.CylinderGeometry(0.06, 0.07, 1.05, 8), np = Math.round(L / 2.2);
    for (const sx of [-1, 1]) {
      const pts = []; for (let k = 0; k <= np; k++) { const z = BR0 + 0.4 + k * (L - 0.8) / np; const p = mesh(postG, mats.woodDark, sx * (BW + 0.02), 0.45, z); g.add(p); pts.push(z); }
      for (const y of [0.88, 0.5]) for (let k = 0; k < np; k++) { const z0 = pts[k], z1 = pts[k + 1], c = new THREE.CatmullRomCurve3([new THREE.Vector3(sx * (BW + 0.02), y, z0), new THREE.Vector3(sx * (BW + 0.02), y - 0.12, (z0 + z1) / 2), new THREE.Vector3(sx * (BW + 0.02), y, z1)]); g.add(mesh(new THREE.TubeGeometry(c, 8, 0.025, 5), mats.rope, 0, 0, 0, true, false)); }
      // the rails stop the ball rolling off the side
      Phys.add({ x: Math.sin(a) * (BR0 + L / 2) + Math.cos(a) * sx * (BW + 0.08), y: 0.6, z: Math.cos(a) * (BR0 + L / 2) - Math.sin(a) * sx * (BW + 0.08), hx: 0.08, hy: 0.6, hz: (L - 0.6) / 2, r: a });
    }
  }
  function setPlotName(i, name) { const P = plots[i], t = name ? name + "'s garden" : 'Empty plot'; if (P.signText === t) return; P.signText = t; P.sign.material.map.dispose(); P.sign.material.map = Tex.sign(t.length > 18 ? t.slice(0, 18) : t); P.sign.material.needsUpdate = true; }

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
    solid(BOOTH, 0, 1.4, 0.15, (W + 0.5) / 2, 1.4, (D + 1.1) / 2);
    for (const [x, z] of [[W / 2 + 0.5, 0.9], [-W / 2 - 0.5, 0.9]]) solid(BOOTH, x, 0.35, z, 0.35, 0.35, 0.45);
    booth.group = g;
  }

  // ---------- the Seed Combiner: ten brass funnels round a glass dome on a stone base ----------
  function buildCombiner(isl, F) {
    const comb = {}; const g = new THREE.Group(); g.position.set(F.x, 0, F.z); g.rotation.y = F.r; isl.add(g);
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
    solid(F, 0, 1, 0, 1.45, 1, 1.45); solid(F, -1.0, 0.8, 1.55, 0.1, 0.8, 0.1);
    // a brass tray at the front where the new seed rolls out
    const tray = mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.08, 24), mats.brass, 0, 0.56, 1.75); g.add(tray);
    g.add(mesh(new THREE.BoxGeometry(0.12, 0.5, 0.12), mats.iron, 0, 0.27, 1.75));
    const chute = mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.7, 10), mats.copper, 0, 0.85, 1.45); chute.rotation.x = 0.9; g.add(chute);
    // the seeds sitting in the funnels, and the new one on the tray
    const seedG = new THREE.SphereGeometry(0.07, 14, 10), inSeeds = [];
    for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, sm = mesh(seedG, std({ color: 0xffffff, roughness: 0.4 }), Math.cos(a) * 1.0, 1.42, Math.sin(a) * 1.0); sm.scale.set(1, 0.75, 0.85); sm.visible = false; g.add(sm); inSeeds.push(sm); }
    const outSeed = mesh(new THREE.SphereGeometry(0.11, 18, 12), std({ color: 0xffffff, roughness: 0.35, emissive: 0x000000 }), 0, 0.7, 1.75); outSeed.scale.set(1, 0.75, 0.85); outSeed.visible = false; g.add(outSeed);
    return Object.assign(comb, { group: g, heart, heartM, hs, lamps, wheel, spin: 0, burst: 0, inSeeds, outSeed });
  }

  // ---------- the Statue Maker: a stone block on a turntable, carved by an iron arm with a chisel ----------
  function buildCarver(isl) {
    const g = new THREE.Group(); g.position.set(CARVE.x, 0, CARVE.z); g.rotation.y = CARVE.r; isl.add(g);
    const base = box(2.4, 0.5, 1.8, mats.stone); base.position.set(0, 0.25, 0); g.add(base);
    const top = box(2.5, 0.08, 1.9, mats.woodDark); top.position.set(0, 0.54, 0); g.add(top);
    // turntable with the block being carved
    const tt = new THREE.Group(); tt.position.set(0.25, 0.58, 0.1); g.add(tt);
    tt.add(mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.1, 32), mats.iron, 0, 0.05, 0));
    { const t = mesh(new THREE.TorusGeometry(0.56, 0.025, 6, 32), mats.brass, 0, 0.1, 0); t.rotation.x = PI / 2; tt.add(t); }
    const blockM = std({ color: 0xe2ddd2, roughness: 0.6 }); const block = mesh(new THREE.DodecahedronGeometry(0.38, 1), blockM, 0, 0.45, 0); block.scale.set(1, 1.15, 1); tt.add(block);
    // the arm: a post, two arms and a chisel head
    const post = mesh(new THREE.CylinderGeometry(0.09, 0.12, 1.5, 12), mats.iron, -0.85, 0.58 + 0.75, -0.55); g.add(post);
    const j1 = new THREE.Group(); j1.position.set(-0.85, 2.05, -0.55); g.add(j1);
    j1.add(mesh(new THREE.SphereGeometry(0.12, 14, 10), mats.brass));
    const a1 = box(0.12, 0.12, 0.95, mats.iron); a1.position.set(0, 0, 0.47); const arm1 = new THREE.Group(); arm1.add(a1); arm1.rotation.y = 0.9; j1.add(arm1);
    const j2 = new THREE.Group(); j2.position.set(0, 0, 0.95); arm1.add(j2); j2.add(mesh(new THREE.SphereGeometry(0.09, 12, 8), mats.brass));
    const a2 = box(0.08, 0.7, 0.08, mats.iron); a2.position.set(0, -0.35, 0); j2.add(a2);
    const chisel = mesh(new THREE.ConeGeometry(0.05, 0.22, 8), mats.brass, 0, -0.78, 0); chisel.rotation.x = PI; j2.add(chisel);
    // chips of stone flying off while it works
    const chips = []; for (let k = 0; k < 14; k++) { const c = mesh(new THREE.TetrahedronGeometry(0.035), blockM, 0, 0, 0, false, false); c.visible = false; g.add(c); chips.push({ m: c, v: new THREE.Vector3(), t: 0 }); }
    // finished statues stand on the shelf beside it
    const shelf = box(0.9, 0.06, 1.2, mats.wood); shelf.position.set(-0.75, 0.62, 0.35); g.add(shelf);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.42), new THREE.MeshStandardMaterial({ map: Tex.sign('Statue Maker'), roughness: 0.8 })); sg.position.set(0, 1.35, 0.97); g.add(sg);
    for (const x of [-0.8, 0.8]) { const p = box(0.08, 0.8, 0.08, mats.woodDark); p.position.set(x, 0.95, 0.96); g.add(p); }
    solid(CARVE, 0, 1, 0, 1.25, 1, 0.95);
    Object.assign(carve, { g, tt, block, blockM, arm1, j2, chips, work: 0, t: 0 });
  }
  function carveGo(rgb) { carve.work = 2.2; if (rgb) carve.blockM.color.setRGB(0.88 + rgb[0] / 2550, 0.87 + rgb[1] / 2550, 0.84 + rgb[2] / 2550); }
  function carveTick(t, dt) {
    if (!carve.tt) return; const w = carve.work = Math.max(0, carve.work - dt), on = w > 0;
    carve.tt.rotation.y += dt * (on ? 3 : 0.2);
    carve.arm1.rotation.y = 0.9 + (on ? Math.sin(t * 9) * 0.12 : 0); carve.j2.rotation.x = on ? -0.2 + Math.abs(Math.sin(t * 22)) * 0.25 : 0;
    carve.block.scale.y = 1.15 - (on ? (1 - w / 2.2) * 0.25 : 0);
    for (const c of carve.chips) { if (c.t > 0) { c.t -= dt; c.v.y -= 9 * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += dt * 8; if (c.t <= 0) c.m.visible = false; } else if (on && Math.random() < dt * 14) { c.t = 0.7; c.m.visible = true; c.m.position.set(0.25 + (Math.random() - 0.5) * 0.3, 1.2, 0.1 + (Math.random() - 0.5) * 0.3); c.v.set((Math.random() - 0.5) * 2, 1.5 + Math.random() * 1.5, (Math.random() - 0.5) * 2); } }
  }

  // ---------- the Fruit Blender: a copper motor base with a glass jar on a stone counter ----------
  function lathe(pts, seg = 32) { return new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg); }
  function buildBlender(isl) {
    const g = new THREE.Group(); g.position.set(BLEND.x, 0, BLEND.z); g.rotation.y = BLEND.r; isl.add(g);
    const base = box(1.9, 0.86, 1.0, mats.stone); base.position.set(0, 0.43, 0); g.add(base);
    const top = box(2.0, 0.08, 1.1, mats.woodDark); top.position.set(0, 0.9, 0); g.add(top);
    // motor housing: a squat copper drum with a brass band, a dial and a lever
    const B = new THREE.Group(); B.position.set(-0.2, 0.94, 0); g.add(B);
    B.add(mesh(lathe([[0, 0], [0.36, 0], [0.39, 0.03], [0.39, 0.06], [0.35, 0.36], [0.3, 0.4], [0.18, 0.42], [0, 0.42]]), mats.copper));
    { const t = mesh(new THREE.TorusGeometry(0.375, 0.02, 8, 40), mats.brass, 0, 0.1, 0); t.rotation.x = PI / 2; B.add(t); }
    const dial = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 20), mats.brass, 0, 0.22, 0.35); dial.rotation.x = PI / 2 - 0.25; B.add(dial);
    const knob = box(0.02, 0.09, 0.02, mats.iron); knob.position.set(0, 0.24, 0.375); knob.rotation.x = -0.25; B.add(knob);
    for (const x of [-0.16, 0.16]) B.add(mesh(new THREE.SphereGeometry(0.025, 10, 8), std({ color: 0x302820, roughness: 0.4 }), x, 0.2, 0.33));
    // the jar: thick glass, a little wider at the top, with a brass collar, lid and handle
    const J = new THREE.Group(); J.position.set(0, 0.42, 0); B.add(J);
    J.add(mesh(new THREE.CylinderGeometry(0.25, 0.27, 0.1, 32), mats.brass, 0, 0.05, 0));
    const jarProf = [[0.2, 0.1], [0.23, 0.12], [0.27, 0.45], [0.3, 0.86], [0.31, 0.9]];
    const jar = mesh(lathe(jarProf.concat([[0.29, 0.9], [0.28, 0.86], [0.25, 0.45], [0.21, 0.13], [0, 0.12]]), 40), mats.glass, 0, 0, 0, false, false); J.add(jar);
    const lid = mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 32), std({ color: 0x1c1a18, roughness: 0.7 }), 0, 0.93, 0); J.add(lid);
    J.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.06, 16), std({ color: 0x1c1a18, roughness: 0.7 }), 0, 0.99, 0));
    { const h = mesh(new THREE.TorusGeometry(0.18, 0.03, 8, 20, PI), mats.glass, 0.3, 0.5, 0, false, false); h.rotation.z = -PI / 2; J.add(h); }
    // the smoothie inside (its height and colour change), blades and chunks of fruit
    const juiceM = std({ color: 0xd08040, roughness: 0.25, transparent: true, opacity: 0.92 });
    const juice = mesh(lathe([[0, 0], [0.205, 0], [0.235, 0.32], [0.26, 0.7], [0, 0.7]], 32), juiceM, 0, 0.125, 0, false, false); juice.scale.y = 0.001; juice.visible = false; J.add(juice);
    const blades = new THREE.Group(); blades.position.y = 0.16; J.add(blades);
    for (let k = 0; k < 4; k++) { const b = box(0.2, 0.008, 0.035, mats.iron); b.position.x = 0.09; b.rotation.z = k % 2 ? 0.25 : -0.25; const a = new THREE.Group(); a.rotation.y = k * PI / 2; a.add(b); blades.add(a); }
    blades.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 10), mats.brass));
    const chunks = []; for (let k = 0; k < 7; k++) { const c = mesh(new THREE.DodecahedronGeometry(0.045 + (k % 3) * 0.01, 0), std({ color: 0xd08040, roughness: 0.6 }), 0, 0.3, 0, false, false); c.visible = false; J.add(c); chunks.push(c); }
    // a finished glass that stands on the counter for a while
    const glass = new THREE.Group(); glass.position.set(0.55, 0.94, 0.15); glass.visible = false; g.add(glass);
    glass.add(mesh(lathe([[0.06, 0], [0.075, 0.2], [0.072, 0.2], [0.057, 0.015], [0, 0.015]], 24), mats.glass, 0, 0, 0, false, false));
    const gjM = std({ color: 0xd08040, roughness: 0.3 }); glass.add(mesh(lathe([[0, 0], [0.054, 0], [0.068, 0.16], [0, 0.16]], 24), gjM, 0, 0.018, 0, false, false));
    { const st = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 6), std({ color: 0xe8e2d6, roughness: 0.5 }), 0.03, 0.2, 0); st.rotation.z = -0.3; glass.add(st); }
    // fruit bowl and a cutting board beside it
    const board = box(0.5, 0.03, 0.34, mats.wood); board.position.set(0.55, 0.955, -0.2); g.add(board);
    const r = Tex.rng(17); for (let k = 0; k < 4; k++) { const f = mesh(new THREE.SphereGeometry(0.06 + r() * 0.02, 14, 10), std({ color: new THREE.Color().setHSL(r(), 0.55, 0.45), roughness: 0.5 }), 0.42 + r() * 0.25, 1.02, -0.28 + r() * 0.16); g.add(f); }
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.42), new THREE.MeshStandardMaterial({ map: Tex.sign('Fruit Blender'), roughness: 0.8 })); sg.position.set(0, 2.15, -0.48); g.add(sg);
    for (const x of [-0.8, 0.8]) { const p = box(0.08, 1.4, 0.08, mats.woodDark); p.position.set(x, 1.6, -0.48); g.add(p); }
    solid(BLEND, 0, 1, 0, 1.0, 1, 0.56);
    Object.assign(blender, { B, J, juice, juiceM, blades, chunks, glass, gjM, work: 0, show: 0 });
  }
  // ---------- secret seeds: a glowing seed tucked away somewhere, with a soft glow and sparkles ----------
  const secrets = [];
  function secretSpots() { return [toWorld(BOOTH, 0.9, -1.55), [1.2, 11.2], toWorld(plots[3], 0, FD + 2.6), toWorld(plots[5], FW + 2.4, 1.5)]; }
  function addSecret(x, z, rgb) {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const c = new THREE.Color(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255).convertSRGBToLinear();
    const seed = mesh(new THREE.SphereGeometry(0.12, 20, 14), std({ color: c, emissive: c, emissiveIntensity: 0.9, roughness: 0.3 }), 0, 0.4, 0, true, false); seed.scale.set(0.8, 1.1, 0.8); g.add(seed);
    const hex = '#' + c.clone().convertLinearToSRGB().getHexString(), rr = parseInt(hex.slice(1, 3), 16), gg = parseInt(hex.slice(3, 5), 16), bb = parseInt(hex.slice(5, 7), 16);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.glow(rr + ',' + gg + ',' + bb), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.y = 0.4; glow.scale.setScalar(1.1); g.add(glow);
    const sparks = []; for (let k = 0; k < 4; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.glow('255,255,240'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(0.12); g.add(s); sparks.push(s); }
    secrets.push({ g, seed, glow, sparks, ph: secrets.length * 1.7 }); return secrets.length - 1;
  }
  function secretTick(t) {
    for (const S of secrets) { if (!S.g.visible) continue; S.seed.position.y = 0.4 + Math.sin(t * 2 + S.ph) * 0.06; S.seed.rotation.y += 0.02; S.glow.position.y = S.seed.position.y; S.glow.material.opacity = 0.55 + Math.sin(t * 3 + S.ph) * 0.2;
      S.sparks.forEach((s, k) => { const a = t * 1.3 + k * PI / 2 + S.ph, p = (t * 0.7 + k * 0.25 + S.ph) % 1; s.position.set(Math.cos(a) * 0.3, 0.25 + p * 0.6, Math.sin(a) * 0.3); s.material.opacity = Math.sin(p * PI); }); }
  }
  function blendGo(rgb) {
    const c = new THREE.Color(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255).convertSRGBToLinear();
    blender.work = 3; blender.juiceM.color.copy(c); blender.gjM.color.copy(c); blender.chunks.forEach(m => m.material.color.copy(c).offsetHSL(0, 0.05, 0.08));
    blender.juice.visible = true; blender.glass.visible = false;
  }
  function blendTick(t, dt) {
    const B = blender; if (!B.J) return; const w = B.work = Math.max(0, B.work - dt), on = w > 0, k = 1 - w / 3;
    B.blades.rotation.y += dt * (on ? 60 : 0);
    B.J.position.x = on ? Math.sin(t * 70) * 0.004 : 0; B.J.rotation.y = on ? Math.sin(t * 53) * 0.01 : 0;
    B.juice.scale.y = on ? 0.15 + Math.min(1, k * 1.6) * 0.85 : Math.max(0.001, B.juice.scale.y - dt * 0.8); B.juice.rotation.y += dt * (on ? 9 : 0);
    if (!on && B.juice.scale.y <= 0.002) B.juice.visible = false;
    B.chunks.forEach((c, i) => { c.visible = on && k < 0.7; if (c.visible) { const a = t * 11 + i * 0.9; c.position.set(Math.cos(a) * 0.14, 0.2 + ((t * 1.7 + i * 0.37) % 0.55), Math.sin(a) * 0.14); c.rotation.x += dt * 9; c.scale.setScalar(1 - k); } });
    if (on && w < dt * 1.5) { B.glass.visible = true; B.show = 12; }
    if (B.show > 0) { B.show -= dt; if (B.show <= 0) B.glass.visible = false; }
  }

  // ---------- the visitor: Mib, a small floating space traveller on a stone pad who asks for fruits ----------
  function skinTex(seed) {
    const S = 256, cv = document.createElement('canvas'); cv.width = S; cv.height = S; const x = cv.getContext('2d'), r = Tex.rng(seed);
    const gr = x.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, '#8c7fae'); gr.addColorStop(0.55, '#a497c2'); gr.addColorStop(1, '#bdb3d4'); x.fillStyle = gr; x.fillRect(0, 0, S, S);
    // a paler belly down the front (u = 0.25 faces +z on a lathe)
    const bl = x.createLinearGradient(0, 0, S, 0); bl.addColorStop(0.05, 'rgba(226,218,236,0)'); bl.addColorStop(0.25, 'rgba(226,218,236,0.55)'); bl.addColorStop(0.45, 'rgba(226,218,236,0)'); x.fillStyle = bl; x.fillRect(0, S * 0.3, S, S * 0.7);
    for (let k = 0; k < 260; k++) { const px = r() * S, py = r() * S * 0.75, s = 1 + r() * 4.5; x.fillStyle = `rgba(${70 + r() * 30},${55 + r() * 25},${110 + r() * 30},${0.12 + r() * 0.2})`; x.beginPath(); x.ellipse(px, py, s, s * (0.6 + r() * 0.5), r() * 3, 0, PI * 2); x.fill(); }
    for (let k = 0; k < 1800; k++) { x.fillStyle = `rgba(255,255,255,${r() * 0.05})`; x.fillRect(r() * S, r() * S, 1, 1); }
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.wrapS = THREE.RepeatWrapping; return t;
  }
  function buildAlien(isl) {
    const g = new THREE.Group(); g.position.set(ALIEN.x, 0, ALIEN.z); g.rotation.y = ALIEN.r; isl.add(g);
    // the pad: a low stone drum, a brass rim and a soft ring of light it floats above
    g.add(mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.22, 40), mats.stone, 0, 0.11, 0));
    { const t = mesh(new THREE.TorusGeometry(0.86, 0.03, 8, 48), mats.brass, 0, 0.22, 0); t.rotation.x = PI / 2; g.add(t); }
    const ringM = new THREE.MeshBasicMaterial({ color: 0x9ad8ff, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.62, 48), ringM); ring.rotation.x = -PI / 2; ring.position.y = 0.235; g.add(ring);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.34, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false })); shadow.rotation.x = -PI / 2; shadow.position.y = 0.232; g.add(shadow);
    const turn = new THREE.Group(); g.add(turn); // turns to look at you
    const body = new THREE.Group(); turn.add(body); // bobs up and down
    const skinM = std({ map: skinTex(101), roughness: 0.55, metalness: 0 });
    // one soft bean of a body: narrow at the bottom, round head on top
    const prof = [[0, 0], [0.08, 0.02], [0.17, 0.1], [0.24, 0.24], [0.28, 0.4], [0.29, 0.55], [0.27, 0.68], [0.25, 0.76], [0.27, 0.86], [0.3, 0.98], [0.3, 1.1], [0.27, 1.2], [0.2, 1.28], [0.1, 1.32], [0, 1.33]];
    const bm = mesh(lathe(prof, 48), skinM); bm.rotation.y = -PI / 2; body.add(bm); // texture's belly to the front
    { const tl = mesh(new THREE.ConeGeometry(0.05, 0.16, 10), skinM, 0, -0.05, 0); tl.rotation.x = PI; body.add(tl); } // little tail tip
    // three eyes in a row, the middle one bigger
    const white = std({ color: 0xf4f0e6, roughness: 0.15 }), iris = std({ color: 0x2a5a4a, roughness: 0.2 }), dark = std({ color: 0x0a0a0c, roughness: 0.1 }), shine = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const eyes = [];
    for (const [x, s] of [[-0.14, 0.62], [0, 1], [0.14, 0.62]]) {
      const e = new THREE.Group(); const a = Math.asin(x / 0.3); e.position.set(Math.sin(a) * 0.29, 1.05 + (s < 1 ? 0.02 : 0), Math.cos(a) * 0.29); e.rotation.y = a; body.add(e);
      const R = 0.07 * s; const w = mesh(new THREE.SphereGeometry(R, 20, 14), white, 0, 0, 0, false); w.scale.z = 0.7; e.add(w);
      { const m = mesh(new THREE.SphereGeometry(R * 0.62, 16, 12), iris, 0, 0, R * 0.42, false); m.scale.z = 0.5; e.add(m); }
      { const m = mesh(new THREE.SphereGeometry(R * 0.34, 12, 10), dark, 0, 0, R * 0.62, false); m.scale.z = 0.5; e.add(m); }
      e.add(mesh(new THREE.SphereGeometry(R * 0.13, 8, 6), shine, R * 0.25, R * 0.28, R * 0.75, false));
      const lidG = new THREE.SphereGeometry(R * 1.08, 20, 10, 0, PI * 2, 0, PI / 2); const lid = mesh(lidG, skinM, 0, 0, 0, false); lid.rotation.x = -0.9; e.add(lid);
      eyes.push({ e, lid });
    }
    // mouth: a small curve
    { const m = mesh(new THREE.TorusGeometry(0.045, 0.008, 6, 16, PI * 0.8), std({ color: 0x3a2440, roughness: 0.6 }), 0, 0.93, 0.283, false); m.rotation.z = PI + PI * 0.1; body.add(m); }
    // two long ear fins that hang down and sway
    const finShape = new THREE.Shape(); finShape.moveTo(0, 0); finShape.bezierCurveTo(0.12, -0.02, 0.16, -0.18, 0.1, -0.42); finShape.bezierCurveTo(0.07, -0.5, 0.02, -0.5, 0.0, -0.44); finShape.bezierCurveTo(-0.03, -0.25, -0.04, -0.08, 0, 0);
    const finG = new THREE.ExtrudeGeometry(finShape, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 12 }); finG.translate(0, 0, -0.009);
    const finM = std({ color: 0x8a7aa8, roughness: 0.6, side: THREE.DoubleSide }); const fins = [];
    for (const s of [-1, 1]) { const f = new THREE.Group(); f.position.set(s * 0.27, 1.18, -0.04); f.rotation.set(0, s > 0 ? 0 : PI, 0.45); const fm = mesh(finG, finM); fm.rotation.y = -0.35; f.add(fm); body.add(f); fins.push(f); }
    // an antenna whose bulb takes the colour of the fruit Mib is asking for
    const stalk = mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.22, 8), skinM, 0, 1.42, -0.02); stalk.rotation.x = -0.25; body.add(stalk);
    const bulbM = std({ color: 0xffd080, emissive: 0xffb050, emissiveIntensity: 1.2, roughness: 0.3 }); const bulb = mesh(new THREE.SphereGeometry(0.035, 14, 10), bulbM, 0, 1.53, -0.05, false); body.add(bulb);
    // short arms holding a woven basket
    const armG = new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.035, 0.18, 4, 10) : new THREE.CylinderGeometry(0.035, 0.035, 0.25, 10);
    for (const s of [-1, 1]) { const a = mesh(armG, skinM, s * 0.25, 0.6, 0.12); a.rotation.set(-0.9, 0, s * 0.5); body.add(a); }
    const basket = new THREE.Group(); basket.position.set(0, 0.48, 0.3); body.add(basket);
    const bw = std({ map: Tex.wood(23, [150, 112, 64], 8).map, roughness: 0.95 });
    basket.add(mesh(lathe([[0, 0], [0.1, 0], [0.15, 0.1], [0.145, 0.1], [0.095, 0.008], [0, 0.008]], 24), bw));
    { const h = mesh(new THREE.TorusGeometry(0.15, 0.01, 6, 24, PI), bw, 0, 0.1, 0); basket.add(h); }
    const want = mesh(new THREE.SphereGeometry(0.07, 16, 12), std({ color: 0xffd080, roughness: 0.4 }), 0, 0.1, 0); want.visible = false; basket.add(want);
    solid(ALIEN, 0, 0.6, 0, 0.6, 0.6, 0.6);
    Object.assign(alien, { g, turn, body, eyes, fins, bulb, bulbM, ring, ringM, shadow, want, yaw: 0, hop: 0, blink: 0, nextBlink: 2 });
  }
  function alienWant(rgb) { if (!alien.bulbM) return; if (!rgb) { alien.want.visible = false; return; } const c = new THREE.Color(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255).convertSRGBToLinear(); alien.bulbM.color.copy(c); alien.bulbM.emissive.copy(c); }
  function alienHappy() { alien.hop = 1.2; }
  function alienTick(t, dt, focus) {
    const A = alien; if (!A.body) return;
    A.hop = Math.max(0, A.hop - dt); const hop = A.hop > 0 ? Math.abs(Math.sin(A.hop * PI * 2.5)) * 0.3 : 0;
    const y = 0.42 + Math.sin(t * 1.8) * 0.05 + hop; A.body.position.y = y; A.body.rotation.z = Math.sin(t * 1.1) * 0.03;
    A.shadow.scale.setScalar(1 - (y - 0.42) * 0.8); A.ringM.opacity = 0.28 + Math.sin(t * 2.4) * 0.08;
    A.fins.forEach((f, i) => { f.rotation.z = 0.45 + Math.sin(t * 2 + i * 1.3) * 0.08; });
    A.bulbM.emissiveIntensity = 1 + Math.sin(t * 3) * 0.35;
    // look at you when you are near
    let want = 0; if (focus) { const dx = focus.x - ALIEN.x, dz = focus.z - ALIEN.z; if (Math.hypot(dx, dz) < 9) want = Math.atan2(dx, dz) - ALIEN.r; }
    want = Math.atan2(Math.sin(want), Math.cos(want)); A.yaw += (Math.atan2(Math.sin(want - A.yaw), Math.cos(want - A.yaw))) * Math.min(1, dt * 3); A.turn.rotation.y = A.yaw;
    if (A.hop > 0) A.turn.rotation.y += (1.2 - A.hop) / 1.2 * PI * 2;
    // blink now and then
    A.nextBlink -= dt; if (A.nextBlink <= 0) { A.blink = 0.16; A.nextBlink = 2 + Math.random() * 4; }
    A.blink = Math.max(0, A.blink - dt); const c = A.blink > 0 ? Math.sin(A.blink / 0.16 * PI) : 0;
    A.eyes.forEach(o => { o.lid.rotation.x = -0.9 + c * 2.47; });
  }

  // ---------- per frame ----------
  function tick(t, dt, focus) {
    carveTick(t, dt); blendTick(t, dt); alienTick(t, dt, focus); secretTick(t);
    if (twinkle) twinkle.material.opacity = 0.75 + Math.sin(t * 3.1) * 0.15 + Math.sin(t * 7.3) * 0.1;
    if (moonG) moonG.rotation.y += dt * 0.01;
    for (const S of shoots) { S.t -= dt; if (S.t < -6 - Math.random() * 10) { // start a new one somewhere high in the sky
        const a = Math.random() * TAU, el = 0.35 + Math.random() * 0.5, d = 600; S.m.position.set(Math.cos(a) * Math.cos(el) * d, Math.sin(el) * d, Math.sin(a) * Math.cos(el) * d); S.v.set(-Math.sin(a), -0.35, Math.cos(a)).normalize().multiplyScalar(420); S.t = 0.9; S.m.visible = true; S.m.scale.set(90, 2.2, 1); S.m.lookAt(S.m.position.clone().add(S.v)); S.m.rotateY(-PI / 2); }
      if (S.t > 0) { S.m.position.addScaledVector(S.v, dt); S.m.material.opacity = Math.min(1, S.t * 3) * 0.9; } else S.m.visible = false; }
    for (const d of drift) { d.position.y = d.userData.y + Math.sin(t * 0.25 + d.userData.bob) * 1.2; d.rotation.y += d.userData.spin * dt; }
    for (let k = 0; k < lanterns.length; k++) lanterns[k].material.opacity = 0.85 + Math.sin(t * 7 + k * 3) * 0.05 + Math.sin(t * 13 + k) * 0.04;
    if (focus) { const d = sun.userData.dir; sun.position.set(focus.x + d.x * 40, d.y * 40, focus.z + d.z * 40); sun.target.position.set(focus.x, 0, focus.z); }
    for (const comb of combs) {
      comb.burst = Math.max(0, comb.burst - dt * 0.8); const b = comb.burst;
      comb.heart.rotation.y += dt * (0.4 + b * 8); comb.heart.rotation.x += dt * 0.25; comb.heart.position.y = 1.45 + Math.sin(t * 1.6) * 0.04;
      comb.heartM.emissiveIntensity = 0.55 + Math.sin(t * 2.2) * 0.15 + b * 3; comb.hs.scale.setScalar(1.3 + Math.sin(t * 2.2) * 0.1 + b * 2.4);
      comb.wheel.rotation.z -= dt * b * 9;
      for (const s of comb.inSeeds) if (s.visible) { s.rotation.y += dt; s.position.y = 1.42 - (b > 0 ? (1 - b) * 0.3 : 0); }
      if (comb.outSeed.visible) { comb.outSeed.rotation.y += dt * 1.5; const k = comb.outT = Math.min(1, (comb.outT || 0) + dt * 1.6); comb.outSeed.position.set(0, 0.7 + Math.sin(k * PI) * 0.9 + (1 - k) * 0.6, 1.75 - (1 - k) * 1.0); }
    }
  }
  const rgbHex = c => (Math.round(c[0]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[2]);
  function setCombSeeds(pi, list) { const comb = combs[pi]; if (!comb) return; comb.inSeeds.forEach((s, k) => { const c = list[k]; s.visible = !!c; if (c) s.material.color.setHex(rgbHex(c)); }); comb.lamps.forEach((m, k) => { m.emissive.set(k < list.length ? 0xffc864 : 0x000000); m.emissiveIntensity = k < list.length ? 2 : 0; }); }
  function burst(pi, rgb) { const comb = combs[pi]; if (!comb) return; comb.burst = 1; if (rgb) { comb.heartM.emissive.setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255); comb.hs.material.color.setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255); } }
  function showOutSeed(pi, rgb) { const comb = combs[pi]; if (!comb) return; const s = comb.outSeed; if (!rgb) { s.visible = false; return; } s.visible = true; comb.outT = 0; s.material.color.setHex(rgbHex(rgb)); s.material.emissive.setHex(rgbHex(rgb)); s.material.emissiveIntensity = 0.25; }
  // where the player stands to use things
  const boothSpot = () => { const [x, z] = toWorld(BOOTH, 0, 2.2); return { x, z }; };
  const combSpot = pi => ({ x: plots[pi].comb.x, z: plots[pi].comb.z });
  const carveSpot = () => { const [x, z] = toWorld(CARVE, 0, 1.8); return { x, z }; };
  const blendSpot = () => { const [x, z] = toWorld(BLEND, 0, 1.6); return { x, z }; };
  const alienSpot = () => { const [x, z] = toWorld(ALIEN, 0, 1.5); return { x, z }; };
  const onPlot = (i, x, z) => inIsle(isles[i + 1], x, z, 1.0);
  const traySpot = pi => { const [x, z] = toWorld(plots[pi].comb, 0, 1.75); return { x, z }; };
  return { build, tick, plots, NPLOT, CARVE, carveSpot, carveGo, onPlot, BOOTH, BED_W, BED_D, setCombSeeds, burst, showOutSeed, setPlotName, boothSpot, combSpot, traySpot, toWorld, onIsland, combs, blendSpot, blendGo, alienSpot, alienWant, alienHappy, secretSpots, addSecret, secrets };
})();
