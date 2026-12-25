// Space Track Builder: the places. The plaza is a round deck in space with the Track Storage booth in the
// middle and six base platforms around it, one per player; each base has a gate with its owner's name, and
// the gate is a portal to that player's track. A track space is open space with a start pad: the start
// station, a Track Storage booth and a gate back to the plaza. Only the place you are in is drawn.
const World = (() => {
  const PI = Math.PI, TAU = PI * 2, NPLOT = 6, PLAZA_R = 16, BASE_D = 46, BASE_R = 10, WALK_W = 3.2, PAD_R = 13;
  let scene, plaza, pad, mats, sky, portalMats = [], shoots = [], twinkle, beacons = [];
  const bases = [];
  const std = o => new THREE.MeshStandardMaterial(o);
  const mesh = (g, m, x = 0, y = 0, z = 0, cast = true, rec = true) => { const me = new THREE.Mesh(g, m); me.position.set(x, y, z); me.castShadow = cast; me.receiveShadow = rec; return me; };
  function box(w, h, d, m) { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); const [a, b] = ax > 0.5 ? [d, h] : ay > 0.5 ? [w, d] : [w, h]; uv.setXY(i, uv.getX(i) * a / 4, uv.getY(i) * b / 4); } return mesh(g, m); }
  const rep = (t, x, y) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(x, y); c.wrapS = c.wrapT = THREE.RepeatWrapping; return c; };
  const baseA = i => i / NPLOT * TAU + PI / NPLOT;
  const onDisc = (x, z, cx, cz, r) => Math.hypot(x - cx, z - cz) < r;
  // inside a hex deck whose corners point at rot + k*60 degrees (angles measured from +z towards +x)
  function onHex(x, z, cx, cz, R, rot) { const dx = x - cx, dz = z - cz, lim = R * Math.cos(PI / 6); for (let k = 0; k < 6; k++) { const f = rot + PI / 6 + k * PI / 3; if (dx * Math.sin(f) + dz * Math.cos(f) > lim) return false; } return true; }
  function onWalk(x, z) { for (let i = 0; i < NPLOT; i++) { const a = baseA(i), along = x * Math.sin(a) + z * Math.cos(a), side = x * Math.cos(a) - z * Math.sin(a); if (Math.abs(side) < WALK_W / 2 && along > PLAZA_R - 1 && along < BASE_D - BASE_R + 2) return true; } return false; }
  const onPlaza = (x, z) => onDisc(x, z, 0, 0, PLAZA_R) || onWalk(x, z) || bases.some(B => onHex(x, z, B.x, B.z, BASE_R, B.hexRot));
  const onPad = (x, z) => onHex(x, z, 0, 0, PAD_R, PI / 6);

  function build(sc, q) {
    scene = sc;
    const pl = Tex.plates(101), plD = Tex.plates(102, [84, 88, 96], 2), hz = Tex.hazard(111);
    mats = {
      deck: std({ map: rep(pl.map, 6, 6), bumpMap: rep(pl.bump, 6, 6), bumpScale: 0.02, metalness: 0.55, roughness: 0.62 }),
      deckB: std({ map: rep(pl.map, 3, 3), bumpMap: rep(pl.bump, 3, 3), bumpScale: 0.02, metalness: 0.55, roughness: 0.6 }),
      hull: std({ map: rep(plD.map, 3, 1), bumpMap: rep(plD.bump, 3, 1), bumpScale: 0.02, metalness: 0.35, roughness: 0.5, color: 0xd0d4dc }),
      wall: std({ map: rep(plD.map, 1, 1), bumpMap: rep(plD.bump, 1, 1), bumpScale: 0.015, metalness: 0.2, roughness: 0.55, color: 0xe0e2e6 }),
      hazard: std({ map: hz, roughness: 0.7, metalness: 0.2 }),
      steel: std({ color: 0xd8dce4, metalness: 0.55, roughness: 0.32 }),
      darkSteel: std({ color: 0x4a505a, metalness: 0.45, roughness: 0.45 }),
      paint: std({ color: 0xd9682a, metalness: 0.35, roughness: 0.4 }),
      glass: new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.25, depthWrite: false }),
      lampW: std({ color: 0x222018, emissive: 0xfff0c8, emissiveIntensity: 2.4 }),
      lampC: std({ color: 0x08161c, emissive: 0x38e8ff, emissiveIntensity: 2.2 }),
      lampA: std({ color: 0x201408, emissive: 0xffa040, emissiveIntensity: 2.4 }),
      thrust: new THREE.MeshBasicMaterial({ color: 0x7ad8ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }),
    };
    Phys.setGround((x, z) => 0);
    // ---------- sky, sun, the gas giant and its moon ----------
    const big = q === 'high' && !matchMedia('(pointer: coarse)').matches, skyT = Tex.sky(64, big);
    sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, depthWrite: false, fog: false })); sky.rotation.set(0.3, 1.9, 0.15); sky.renderOrder = -10; scene.add(sky);
    { const pm = new THREE.PMREMGenerator(sc.userData.renderer); const e = skyT.clone(); e.mapping = THREE.EquirectangularReflectionMapping; e.needsUpdate = true; scene.environment = pm.fromEquirectangular(e).texture; pm.dispose(); }
    const P = Tex.planet(77), planet = new THREE.Group();
    planet.add(new THREE.Mesh(new THREE.SphereGeometry(400, 64, 32), new THREE.MeshStandardMaterial({ map: P.map, color: 0x9a948c, roughness: 1, fog: false, envMapIntensity: 0 })));
    const rg = new THREE.RingGeometry(520, 880, 128, 1), rp = rg.attributes.position, ruv = rg.attributes.uv; for (let i = 0; i < rp.count; i++) ruv.setXY(i, (Math.hypot(rp.getX(i), rp.getY(i)) - 520) / 360, 0.5);
    const rm = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ map: P.ring, color: 0xa8a49c, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 1, fog: false, envMapIntensity: 0 })); rm.rotation.x = -PI / 2 + 0.28; planet.add(rm);
    planet.position.set(-1900, -700, -2700); planet.rotation.set(0.12, 0, 0.3); planet.userData.far = true; scene.add(planet);
    const moon = new THREE.Mesh(new THREE.SphereGeometry(90, 48, 24), new THREE.MeshStandardMaterial({ map: Tex.moon(83), roughness: 1, fog: false, envMapIntensity: 0 })); moon.position.set(1700, 420, 1300); moon.userData.far = true; scene.add(moon);
    const sunDir = new THREE.Vector3(0.5, 0.55, 0.42).normalize(), sun = new THREE.DirectionalLight(0xfff0dc, 2.1); sun.userData.dir = sunDir; scene.add(sun, sun.target);
    sun.castShadow = q !== 'low'; const sm = q === 'high' ? 2048 : 1024; sun.shadow.mapSize.set(sm, sm); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 5, far: 160 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
    scene.add(new THREE.HemisphereLight(0x9aaeff, 0x3a2c36, 0.5));
    const glowT = Tex.glow('255,236,200'), sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xfff4e0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    sp.scale.setScalar(520); sp.userData.dir = sunDir; sp.userData.d = 3500; sp.userData.far = true; scene.add(sp); const sp2 = sp.clone(); sp2.material = sp.material.clone(); sp2.material.color.set(0xffffff); sp2.scale.setScalar(120); sp2.userData = { dir: sunDir, d: 3480, far: true }; scene.add(sp2);
    { const N = q === 'low' ? 300 : 700, pos = [], col = [], r = Tex.rng(57), cl = new THREE.Color();
      for (let k = 0; k < N; k++) { const u = r() * 2 - 1, a = r() * TAU, rr = Math.sqrt(1 - u * u); pos.push(Math.cos(a) * rr * 3600, u * 3600, Math.sin(a) * rr * 3600); cl.setHSL([0.6, 0.08, 0.0, 0.75][k % 4], 0.5, 0.85); col.push(cl.r, cl.g, cl.b); }
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      twinkle = new THREE.Points(gg, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, map: glowT, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); twinkle.userData.far = true; scene.add(twinkle); }
    { const sg = new THREE.PlaneGeometry(1, 1); sg.translate(-0.5, 0, 0); const c = Tex.canvas(256, 16), x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.85, 'rgba(220,235,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = gr; x.fillRect(0, 5, 256, 6); const tt = new THREE.CanvasTexture(c);
      for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: tt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); m.visible = false; scene.add(m); shoots.push({ m, t: -2 - k * 4, v: new THREE.Vector3(), o: new THREE.Vector3() }); } }
    const far = []; scene.traverse(o => { if (o.userData.far || o === sky) far.push(o); }); scene.userData.far = far;

    // ---------- the plaza ----------
    plaza = new THREE.Group(); scene.add(plaza);
    deckDisc(plaza, 0, 0, PLAZA_R, 64, mats.deck);
    for (let i = 0; i < NPLOT; i++) {
      const a = baseA(i), x = Math.sin(a) * BASE_D, z = Math.cos(a) * BASE_D, B = { i, a, x, z, hexRot: a + PI / 6 };
      // the walkway out to the base
      const L = BASE_D - BASE_R * 0.86 - PLAZA_R + 1.2, mid = PLAZA_R - 0.6 + L / 2;
      const w = box(WALK_W, 0.4, L, mats.deckB); w.position.set(Math.sin(a) * mid, -0.2, Math.cos(a) * mid); w.rotation.y = a; plaza.add(w);
      for (const s of [-1, 1]) { const t = box(0.32, 0.06, L, mats.hazard); t.position.set(Math.sin(a) * mid + Math.cos(a) * s * (WALK_W / 2 - 0.16), 0.005, Math.cos(a) * mid - Math.sin(a) * s * (WALK_W / 2 - 0.16)); t.rotation.y = a; t.scale.y = 0.2; plaza.add(t);
        railing(plaza, Math.sin(a) * (PLAZA_R + 0.2) + Math.cos(a) * s * WALK_W / 2, Math.cos(a) * (PLAZA_R + 0.2) - Math.sin(a) * s * WALK_W / 2, Math.sin(a) * (BASE_D - BASE_R * 0.86) + Math.cos(a) * s * WALK_W / 2, Math.cos(a) * (BASE_D - BASE_R * 0.86) - Math.sin(a) * s * WALK_W / 2, -1); }
      // under the walkway: a truss
      const tr = box(0.5, 0.5, L, mats.darkSteel); tr.position.set(Math.sin(a) * mid, -0.85, Math.cos(a) * mid); tr.rotation.y = a; plaza.add(tr);
      // the base platform: a hex deck with its gate on the far side
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = a; plaza.add(g); B.group = g;
      hexDeck(g, BASE_R, mats.deckB, PI / 6, [2], -1, B);
      const gate = buildGate(g, 0, BASE_R * 0.55, PI, 'Empty base', 'Nobody has this base yet');
      Object.assign(B, gate); B.gateSpot = toW(B, 0, BASE_R * 0.55);
      solid(B, -2.35, 1.6, BASE_R * 0.55, 0.32, 1.6, 0.45, -1); solid(B, 2.35, 1.6, BASE_R * 0.55, 0.32, 1.6, 0.45, -1);
      bases.push(B);
    }
    // railing round the plaza deck, with gaps for the six walkways
    { const N = 72; for (let k = 0; k < N; k++) { const a0 = k / N * TAU, a1 = (k + 1) / N * TAU, am = (a0 + a1) / 2; let gap = false;
        for (let i = 0; i < NPLOT; i++) { let d = Math.abs(((am - (PI / 2 - baseA(i))) % TAU + TAU) % TAU); d = Math.min(d, TAU - d); if (d < (WALK_W / 2 + 0.3) / PLAZA_R) gap = true; }
        if (!gap) railing(plaza, Math.cos(a0) * PLAZA_R, Math.sin(a0) * PLAZA_R, Math.cos(a1) * PLAZA_R, Math.sin(a1) * PLAZA_R, -1, k % 3 === 0); } }
    buildBooth(plaza, 0, -3.5, 0, -1, 'TRACK STORAGE');
    // lamps and a big lit sign over the plaza
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; lampPost(plaza, Math.cos(a) * (PLAZA_R - 1.3), Math.sin(a) * (PLAZA_R - 1.3), -1); }
    if (q !== 'low') { const pl1 = new THREE.PointLight(0xffd0a0, 0.9, 30, 2); pl1.position.set(0, 6, 4); plaza.add(pl1); }

    // ---------- the start pad of a track space ----------
    pad = new THREE.Group(); scene.add(pad); pad.visible = false;
    hexDeck(pad, PAD_R, mats.deck, PI / 6, [5], 'pad');
    const back = buildGate(pad, 0, -PAD_R * 0.62, 0, 'Back to the plaza', '');
    pad.userData.back = back; pad.userData.backSpot = { x: 0, z: -PAD_R * 0.62 };
    solid({ x: 0, z: 0, a: 0 }, -2.35, 1.6, -PAD_R * 0.62, 0.32, 1.6, 0.45, 'pad'); solid({ x: 0, z: 0, a: 0 }, 2.35, 1.6, -PAD_R * 0.62, 0.32, 1.6, 0.45, 'pad');
    buildBooth(pad, -6.5, 1, PI / 2, 'pad', 'TRACK STORAGE');
    // the start station: platform roof and the owner's sign
    { const roof = box(5.8, 0.18, 17, mats.hull); roof.position.set(3.5, 4.1, 0); pad.add(roof);
      for (const x of [0.62, 6.38]) { const trim = box(0.08, 0.08, 17.1, mats.lampC); trim.position.set(x, 3.98, 0); pad.add(trim); }
      for (const z of [-7.5, -2.5, 2.5, 7.5]) for (const x of [0.9, 6.1]) { const c = mesh(new THREE.CylinderGeometry(0.12, 0.14, 4.0, 12), mats.steel, x, 2.0, z); pad.add(c); }
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.95), std({ color: 0x000000, emissive: 0xffffff, emissiveMap: Tex.lit('Start station', 1024, 192, '#ffd9a0'), map: null }));
      sg.position.set(3.5, 4.7, -8.6); sg.rotation.y = PI; pad.add(sg); const sgb = box(5.4, 1.15, 0.12, mats.darkSteel); sgb.position.set(3.5, 4.7, -8.5); pad.add(sgb);
      const own = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.8), std({ color: 0x000000, emissive: 0xffffff, emissiveMap: Tex.lit('Track', 1024, 192), roughness: 0.4 })); own.position.set(0, 4.5, -PAD_R * 0.62 + 0.05); pad.add(own); pad.userData.ownSign = own; }
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + PI / 6; if (k === 0 || k === 5) continue; lampPost(pad, Math.cos(a) * (PAD_R * 0.8), Math.sin(a) * (PAD_R * 0.8), 'pad'); }
    return { sun };
  }
  // world point of a base's local point
  function toW(B, lx, lz) { const c = Math.cos(B.a), s = Math.sin(B.a); return { x: B.x + lx * c + lz * s, z: B.z - lx * s + lz * c }; }
  function solid(B, lx, y, lz, hx, hy, hz, sp, lr = 0) { const w = toW(B, lx, lz); return Phys.add({ x: w.x, y, z: w.z, hx, hy, hz, r: (B.a || 0) + lr, sp }); }

  function deckDisc(g, x, z, R, seg, m) {
    const top = new THREE.CircleGeometry(R, seg); top.rotateX(-PI / 2); const uv = top.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * R / 12, uv.getY(i) * R / 12);
    g.add(mesh(top, m, x, 0, z, false, true));
    const edge = new THREE.CylinderGeometry(R, R, 0.5, seg, 1, true); g.add(mesh(edge, mats.hazard, x, -0.25, z, false, true));
    const under = new THREE.CylinderGeometry(R * 0.98, R * 0.4, R * 0.55, seg, 3); g.add(mesh(under, mats.hull, x, -0.5 - R * 0.275, z, false, false));
    const ring = new THREE.TorusGeometry(R * 0.7, 0.18, 8, seg); ring.rotateX(PI / 2); g.add(mesh(ring, mats.lampC, x, -0.5 - R * 0.2, z, false, false));
    g.add(mesh(new THREE.CylinderGeometry(R * 0.4, R * 0.1, 3, 24), mats.darkSteel, x, -0.5 - R * 0.55 - 1.5, z, false, false));
    const th = mesh(new THREE.ConeGeometry(R * 0.12, 5, 20, 1, true), mats.thrust, x, -0.5 - R * 0.55 - 5.5, z, false, false); th.rotation.x = PI; g.add(th);
  }
  // a hex deck (base platforms and the start pad); open = which edges have no railing
  function hexDeck(g, R, m, rot, open, sp, B) {
    const top = new THREE.CylinderGeometry(R, R, 0.5, 6, 1); top.rotateY(rot); const uv = top.attributes.uv, n = top.attributes.normal, p = top.attributes.position;
    for (let i = 0; i < uv.count; i++) if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, p.getX(i) / 8, p.getZ(i) / 8); else uv.setX(i, uv.getX(i) * R * 6 / 4);
    const t = mesh(top, [mats.hazard, m, mats.hull][0], 0, -0.25, 0, false, true); t.material = [mats.hazard, m, mats.hull]; g.add(t);
    const under = new THREE.CylinderGeometry(R * 0.97, R * 0.35, R * 0.6, 6, 2); under.rotateY(rot); g.add(mesh(under, mats.hull, 0, -0.5 - R * 0.3, 0, false, false));
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + rot + PI / 6 * 0; const c0 = [Math.sin(a) * R, Math.cos(a) * R], a2 = (k + 1) / 6 * TAU + rot, c1 = [Math.sin(a2) * R, Math.cos(a2) * R];
      // thrusters under each corner
      const th = mesh(new THREE.CylinderGeometry(0.45, 0.6, 1.2, 16), mats.darkSteel, c0[0] * 0.55, -0.5 - R * 0.3, c0[1] * 0.55); g.add(th);
      const fl = mesh(new THREE.ConeGeometry(0.42, 2.6, 16, 1, true), mats.thrust, c0[0] * 0.55, -0.5 - R * 0.3 - 1.9, c0[1] * 0.55, false, false); fl.rotation.x = PI; g.add(fl);
      if (!open.includes(k)) railingLocal(g, c0[0], c0[1], c1[0], c1[1], sp, B); }
    const lt = mesh(new THREE.ConeGeometry(R * 0.1, 4, 20, 1, true), mats.thrust, 0, -0.5 - R * 0.6 - 2, 0, false, false); lt.rotation.x = PI; g.add(lt);
  }
  // railing between two points (world space), a box for the ball to bump into
  function railing(g, x0, z0, x1, z1, sp, post = true) {
    const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    const top = mesh(new THREE.CylinderGeometry(0.05, 0.05, L, 8), mats.steel, mx, 1.05, mz); top.rotation.order = 'YXZ'; top.rotation.set(PI / 2, a, 0); g.add(top);
    const mid = mesh(new THREE.CylinderGeometry(0.03, 0.03, L, 6), mats.steel, mx, 0.55, mz); mid.rotation.order = 'YXZ'; mid.rotation.set(PI / 2, a, 0); g.add(mid);
    if (post) { const p = mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.1, 8), mats.darkSteel, x0, 0.55, z0); g.add(p); }
    Phys.add({ x: mx, y: 0.6, z: mz, hx: 0.08, hy: 0.6, hz: L / 2 + 0.05, r: a, sp });
  }
  function railingLocal(g, x0, z0, x1, z1, sp, B) {
    // g is turned by B.a: draw in local space, collide in world space
    const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    for (const [y, r] of [[1.05, 0.05], [0.55, 0.03]]) { const t = mesh(new THREE.CylinderGeometry(r, r, L, 8), mats.steel, mx, y, mz); t.rotation.order = 'YXZ'; t.rotation.set(PI / 2, a, 0); g.add(t); }
    for (let k = 0; k <= 3; k++) { const f = k / 3; g.add(mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.1, 8), mats.darkSteel, x0 + (x1 - x0) * f, 0.55, z0 + (z1 - z0) * f)); }
    const w = B ? toW(B, mx, mz) : { x: mx, z: mz }; Phys.add({ x: w.x, y: 0.6, z: w.z, hx: 0.08, hy: 0.6, hz: L / 2 + 0.05, r: a + (B ? B.a : 0), sp });
  }
  function lampPost(g, x, z, sp) {
    g.add(mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.2, 10), mats.darkSteel, x, 1.6, z));
    g.add(mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.3, 14), mats.steel, x, 3.25, z));
    g.add(mesh(new THREE.SphereGeometry(0.17, 14, 10), mats.lampW, x, 3.12, z, false, false));
    Phys.add({ x, y: 1.6, z, hx: 0.12, hy: 1.6, hz: 0.12, r: 0, sp });
  }

  // ---------- a gate: two pillars and a ring, the portal inside, a lit name board on top ----------
  function portalMat() {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide, uniforms: { t: { value: 0 }, c1: { value: new THREE.Color(0x30e0ff) }, c2: { value: new THREE.Color(0x8a40ff) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform float t; uniform vec3 c1; uniform vec3 c2; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        void main(){ vec2 p = vUv*2.0-1.0; float r = length(p); if (r > 1.0) discard; float a = atan(p.y, p.x);
          float sw = a + r*4.0 - t*1.6; float v = n(vec2(cos(sw), sin(sw))*2.5 + r*3.0 + t*0.2) * 0.6 + n(vec2(sw*1.5, r*6.0 - t)) * 0.4;
          vec3 col = mix(c2, c1, smoothstep(0.3, 0.8, v)) * (0.55 + v*0.9); col += vec3(1.0) * pow(max(0.0, 1.0 - r), 6.0) * 0.6;
          float edge = smoothstep(1.0, 0.82, r); gl_FragColor = vec4(col, edge * (0.78 + 0.2*v)); }` });
    portalMats.push(m); return m;
  }
  function buildGate(g, x, z, ry, title, sub) {
    const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; g.add(G);
    for (const s of [-1, 1]) {
      G.add(mesh(new THREE.BoxGeometry(0.62, 3.4, 0.86), mats.hull, s * 2.35, 1.7, 0));
      G.add(mesh(new THREE.BoxGeometry(0.7, 0.24, 0.94), mats.darkSteel, s * 2.35, 0.12, 0));
      G.add(mesh(new THREE.BoxGeometry(0.08, 2.6, 0.9), mats.lampC, s * 2.0, 1.7, 0, false, false));
    }
    const ring = mesh(new THREE.TorusGeometry(2.0, 0.24, 14, 64), mats.steel, 0, 2.25, 0); G.add(ring);
    const ring2 = mesh(new THREE.TorusGeometry(2.24, 0.06, 8, 64), mats.lampC, 0, 2.25, 0, false, false); G.add(ring2);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, cl = mesh(new THREE.BoxGeometry(0.22, 0.5, 0.6), mats.darkSteel, Math.cos(a) * 2.05, 2.25 + Math.sin(a) * 2.05, 0); cl.rotation.z = a; G.add(cl); }
    const portal = new THREE.Mesh(new THREE.CircleGeometry(1.86, 48), portalMat()); portal.position.set(0, 2.25, 0); G.add(portal);
    const board = mesh(new THREE.BoxGeometry(5.4, 1.1, 0.24), mats.darkSteel, 0, 4.95, 0); G.add(board);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(5.1, 0.92), std({ color: 0x000000, emissive: 0xffffff, emissiveMap: Tex.lit(title, 1024, 192, '#9ff4ff', sub), roughness: 0.4 }));
    face.position.set(0, 4.95, 0.13); G.add(face); const face2 = face.clone(); face2.material = face.material; face2.position.z = -0.13; face2.rotation.y = PI; G.add(face2);
    G.add(mesh(new THREE.BoxGeometry(0.3, 0.6, 0.3), mats.darkSteel, -2.35, 4.2, 0)); G.add(mesh(new THREE.BoxGeometry(0.3, 0.6, 0.3), mats.darkSteel, 2.35, 4.2, 0));
    return { gateG: G, face, portal, title };
  }
  function setGateName(i, name) {
    const B = bases[i], t = name ? name + "'s track" : 'Empty base', sub = name ? 'Walk in to visit the track' : 'Nobody has this base yet';
    if (B.title === t) return; B.title = t; B.face.material.emissiveMap.dispose(); B.face.material.emissiveMap = Tex.lit(t, 1024, 192, name ? '#9ff4ff' : '#7a8a90', sub); B.face.material.needsUpdate = true;
    B.portal.visible = !!name;
  }
  function setPadName(name) { const s = pad.userData.ownSign; s.material.emissiveMap.dispose(); s.material.emissiveMap = Tex.lit(name + "'s track", 1024, 192, '#ffd9a0'); s.material.needsUpdate = true; }

  // ---------- the Track Storage booth: a kiosk with racks of every part, never runs out ----------
  function buildBooth(g, x, z, ry, sp, title) {
    const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; g.add(G);
    const W = 7, Dp = 4.4, H = 3.6;
    // back and side walls, roof with an overhang, a counter at the front
    G.add(mesh(new THREE.BoxGeometry(W, H, 0.2), mats.wall, 0, H / 2, -Dp / 2));
    for (const s of [-1, 1]) G.add(mesh(new THREE.BoxGeometry(0.2, H, Dp), mats.wall, s * W / 2, H / 2, 0));
    G.add(mesh(new THREE.BoxGeometry(W + 0.8, 0.3, Dp + 1.2), mats.hull, 0, H + 0.15, 0.3));
    G.add(mesh(new THREE.BoxGeometry(W + 0.84, 0.08, 0.1), mats.lampA, 0, H + 0.02, Dp / 2 + 0.9, false, false));
    G.add(mesh(new THREE.BoxGeometry(W - 0.4, 1.05, 0.6), mats.paint, 0, 0.52, Dp / 2 - 0.3));
    G.add(mesh(new THREE.BoxGeometry(W - 0.3, 0.07, 0.75), mats.steel, 0, 1.08, Dp / 2 - 0.3));
    // racks: three shelves of little track parts, all of them
    const shelf = new THREE.BoxGeometry(W - 0.8, 0.06, 1.0);
    for (let k = 0; k < 3; k++) G.add(mesh(shelf, mats.darkSteel, 0, 0.9 + k * 0.85, -Dp / 2 + 0.65));
    for (const s of [-1, 0, 1]) G.add(mesh(new THREE.BoxGeometry(0.06, H - 0.3, 1.0), mats.darkSteel, s * (W / 2 - 0.4), (H - 0.3) / 2, -Dp / 2 + 0.65));
    const show = [1, 4, 11, 14, 17, 18, 20, 24, 29, 31, 32, 34, 35, 36, 10, 13, 22, 6];
    show.forEach((t, k) => { const m = TrackMesh.single(t); const sc = 0.55 / Math.max(6, Parts.LIST[t].L * 0.35); m.scale.setScalar(sc * 1.6); const row = Math.floor(k / 6), col = k % 6;
      m.position.set(-W / 2 + 0.9 + col * (W - 1.8) / 5, 1.05 + row * 0.85, -Dp / 2 + 0.5); m.rotation.y = PI / 2 + 0.3; G.add(m); });
    // a sign on the roof
    const sb = mesh(new THREE.BoxGeometry(5.6, 1.0, 0.2), mats.darkSteel, 0, H + 0.85, Dp / 2 + 0.5); G.add(sb);
    const sf = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 0.82), std({ color: 0x000000, emissive: 0xffffff, emissiveMap: Tex.lit(title, 1024, 160, '#ffd08a', 'Every part, free, never runs out'), roughness: 0.4 })); sf.position.set(0, H + 0.85, Dp / 2 + 0.61); G.add(sf);
    if (sp === -1) { const pl = new THREE.PointLight(0xffe0b0, 0.8, 9, 2); pl.position.set(0, H - 0.4, 0); G.add(pl); }
    // walls block the ball
    const B = { x, z, a: ry };
    solid(B, 0, H / 2, -Dp / 2, W / 2, H / 2, 0.15, sp); solid(B, -W / 2, H / 2, 0, 0.15, H / 2, Dp / 2, sp); solid(B, W / 2, H / 2, 0, 0.15, H / 2, Dp / 2, sp); solid(B, 0, 0.55, Dp / 2 - 0.3, W / 2 - 0.2, 0.55, 0.32, sp);
    (sp === -1 ? plazaBooth : padBooth).push(toW(B, 0, Dp / 2 + 1.0));
  }
  const plazaBooth = [], padBooth = [];

  // ---------- each frame ----------
  function tick(t, dt, cam) {
    for (const m of portalMats) m.uniforms.t.value = t;
    // the far things stay put around the camera so a track can go anywhere and the sky never ends
    for (const o of scene.userData.far) { if (o.userData.base === undefined) o.userData.base = o.position.clone(); if (o.userData.dir) o.position.copy(cam).addScaledVector(o.userData.dir, o.userData.d); else o.position.copy(cam).add(o.userData.base); }
    if (twinkle) twinkle.material.size = 2 + Math.sin(t * 3) * 0.25;
    for (const s of shoots) { s.t += dt; if (s.t > 1.4) { s.t = -3 - Math.random() * 8; s.m.visible = false; } else if (s.t > 0) { if (!s.m.visible) { const a = Math.random() * TAU; s.o.set(Math.cos(a) * 900, 300 + Math.random() * 500, Math.sin(a) * 900); s.v.set(-Math.cos(a) * 300 + (Math.random() - 0.5) * 200, -120, -Math.sin(a) * 300); s.m.visible = true; }
      s.m.position.copy(cam).add(s.o).addScaledVector(s.v, s.t); s.m.lookAt(s.m.position.clone().add(s.v)); s.m.rotateY(PI / 2); s.m.scale.set(60 + s.t * 40, 1.2, 1); s.m.material.opacity = Math.sin(s.t / 1.4 * PI); } }
  }
  // where you are: the plaza (-1) or a track space (plot number)
  function setPlace(sp) { plaza.visible = sp === -1; pad.visible = sp !== -1; Phys.setSpace(sp === -1 ? -1 : 'pad'); Phys.setGround(sp === -1 ? ((x, z) => onPlaza(x, z) ? 0 : -1000) : ((x, z) => onPad(x, z) ? 0 : -1000)); }
  return { build, tick, setPlace, setGateName, setPadName, bases, NPLOT, plazaBooth, padBooth, pad: () => pad, padBack: () => pad.userData.backSpot, onPlaza, onPad, PAD_R, baseA, BASE_D, BASE_R, PLAZA_R, toW };
})();
