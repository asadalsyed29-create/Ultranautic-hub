// Mimic Planets: hand-built models for bases and garages. Every part is joined to the next (no floating bits):
// machines stand on a bolted plinth, cables run from a socket to what they feed, lamps hang off arms that meet their poles.
// Models.machine(kind) -> Group (y up, about 4 m across), Models.lamp(h), Models.crate(s), Models.barrel(), Models.crane(w, h, d).
const Models = (() => {
  const PI = Math.PI, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  let M = null;
  function mats() {
    if (M) return M;
    const pl = Tex.plates(171, [150, 156, 164], 3), plD = Tex.plates(173, [70, 74, 82], 3), pr = Tex.metal([150, 120, 70], 181, 0.8), wd = Tex.wood(191, [126, 98, 62], 3);
    const rep = (t, n) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(n, n); c.wrapS = c.wrapT = THREE.RepeatWrapping; return c; };
    M = {
      steel: new THREE.MeshStandardMaterial({ map: pl.map, bumpMap: pl.bump, bumpScale: 0.02, color: 0xd8dce2, metalness: 0.6, roughness: 0.4 }),
      dark: new THREE.MeshStandardMaterial({ map: plD.map, bumpMap: plD.bump, bumpScale: 0.02, color: 0xb0b4bc, metalness: 0.55, roughness: 0.5 }),
      chrome: new THREE.MeshStandardMaterial({ color: 0xd6dade, metalness: 0.95, roughness: 0.18 }),
      brass: new THREE.MeshStandardMaterial({ map: pr.map, color: 0xffffff, metalness: 0.8, roughness: 0.35 }),
      rubber: new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.85 }),
      orange: new THREE.MeshStandardMaterial({ color: 0xd9682a, metalness: 0.3, roughness: 0.45 }),
      yellow: new THREE.MeshStandardMaterial({ color: 0xd8a828, metalness: 0.3, roughness: 0.5 }),
      teal: new THREE.MeshStandardMaterial({ color: 0x2c8c78, metalness: 0.3, roughness: 0.45 }),
      purple: new THREE.MeshStandardMaterial({ color: 0x6a4ab8, roughness: 0.55 }),
      white: new THREE.MeshStandardMaterial({ color: 0xe8e4dc, metalness: 0.25, roughness: 0.4, side: THREE.DoubleSide }),
      wood: new THREE.MeshStandardMaterial({ map: rep(wd.map, 1), roughness: 0.8 }),
      hazard: new THREE.MeshStandardMaterial({ map: Tex.hazard(201), roughness: 0.7 }),
      screen: new THREE.MeshStandardMaterial({ color: 0x0a1a16, emissive: 0x40d8b0, emissiveIntensity: 0.9, roughness: 0.3 }),
      red: new THREE.MeshStandardMaterial({ color: 0x300808, emissive: 0xff3020, emissiveIntensity: 1.6 }),
      green: new THREE.MeshStandardMaterial({ color: 0x083008, emissive: 0x40ff70, emissiveIntensity: 1.6 }),
      lamp: new THREE.MeshStandardMaterial({ color: 0x221c10, emissive: 0xffd9a0, emissiveIntensity: 2.4 }),
      glass: new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, roughness: 0.05, transparent: true, opacity: 0.3, depthWrite: false }),
    };
    for (const m of Object.values(M)) { m.color.convertSRGBToLinear(); if (m.emissive) m.emissive.convertSRGBToLinear(); }
    return M;
  }
  const paintM = c => new THREE.MeshStandardMaterial({ color: new THREE.Color(c).convertSRGBToLinear(), metalness: 0.3, roughness: 0.45 });
  // little helpers that keep everything joined
  function mk(g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; }
  function rbox(w, h, d, r = 0.06) { // a box with rounded edges
    const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
    s.moveTo(-x, -h / 2); s.lineTo(x, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -y); s.lineTo(w / 2, y); s.quadraticCurveTo(w / 2, h / 2, x, h / 2); s.lineTo(-x, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, y); s.lineTo(-w / 2, -y); s.quadraticCurveTo(-w / 2, -h / 2, -x, -h / 2);
    const g = new THREE.ExtrudeGeometry(s, { depth: d - r * 2, bevelEnabled: true, bevelThickness: r, bevelSize: 0, bevelSegments: 2, curveSegments: 3 }); g.translate(0, 0, -(d - r * 2) / 2); return g;
  }
  function cable(g, pts, r = 0.06, m) { const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))); return mk(g, new THREE.TubeGeometry(c, 24, r, 6, false), m || mats().rubber); }
  function bolts(g, pts, r = 0.05, h = 0.05) { const geo = new THREE.CylinderGeometry(r, r * 1.2, h, 6); for (const p of pts) mk(g, geo, mats().chrome, p[0], p[1], p[2]); }
  function lathe(prof, seg = 32) { return new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg); }
  // a bolted plinth with a hazard edge: everything stands on one
  function plinth(g, w, d, h = 0.3) {
    const m = mats();
    mk(g, rbox(w, h, d, 0.05), m.dark, 0, h / 2, 0);
    for (const s of [-1, 1]) { mk(g, new THREE.BoxGeometry(w - 0.1, 0.08, 0.02), m.hazard, 0, h * 0.55, s * (d / 2 + 0.005)); mk(g, new THREE.BoxGeometry(0.02, 0.08, d - 0.1), m.hazard, s * (w / 2 + 0.005), h * 0.55, 0); }
    bolts(g, [[-w / 2 + 0.15, h + 0.02, -d / 2 + 0.15], [w / 2 - 0.15, h + 0.02, -d / 2 + 0.15], [-w / 2 + 0.15, h + 0.02, d / 2 - 0.15], [w / 2 - 0.15, h + 0.02, d / 2 - 0.15]]);
    return h;
  }
  // a small console: a cabinet with a sloped lit screen and buttons
  function console_(g, x, z, ry = 0) {
    const m = mats(), c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c);
    mk(c, rbox(0.9, 1.0, 0.6, 0.05), m.steel, 0, 0.5, 0);
    const top = mk(c, rbox(0.9, 0.08, 0.7, 0.03), m.dark, 0, 1.04, 0.02, 0.5);
    mk(c, new THREE.PlaneGeometry(0.62, 0.36), m.screen, 0, 1.085, 0.045, -PI / 2 + 0.5);
    mk(c, new THREE.CylinderGeometry(0.04, 0.04, 0.04, 8), m.red, 0.36, 0.98, 0.31, PI / 2);
    mk(c, new THREE.CylinderGeometry(0.04, 0.04, 0.04, 8), m.green, 0.36, 0.86, 0.31, PI / 2);
    top.castShadow = true; return c;
  }

  // ---------- the six reward machines ----------
  const build = {
    // Landing gear: a full landing leg on a service rack, with its hydraulic hoses and a tool board
    tank(g) {
      const m = mats(), h = plinth(g, 3.2, 2.2);
      for (const s of [-1, 1]) { mk(g, new THREE.BoxGeometry(0.18, 3.2, 0.18), m.yellow, s * 1.3, h + 1.6, -0.6); mk(g, new THREE.BoxGeometry(0.18, 3.2, 0.18), m.yellow, s * 1.3, h + 1.6, 0.6); mk(g, new THREE.BoxGeometry(0.16, 0.16, 1.36), m.yellow, s * 1.3, h + 3.1, 0); }
      mk(g, new THREE.BoxGeometry(2.76, 0.22, 0.22), m.yellow, 0, h + 3.1, 0);
      // the leg hangs from the top beam: hinge, upper strut, piston, knee, foot pad
      const leg = new THREE.Group(); leg.position.set(0, h + 3.0, 0); g.add(leg);
      mk(leg, new THREE.CylinderGeometry(0.16, 0.16, 0.5, 12), m.chrome, 0, 0, 0, 0, 0, PI / 2);
      mk(leg, new THREE.CylinderGeometry(0.13, 0.13, 1.3, 12), m.steel, 0, -0.7, 0);
      mk(leg, new THREE.CylinderGeometry(0.08, 0.08, 1.0, 10), m.chrome, 0, -1.7, 0);
      mk(leg, new THREE.SphereGeometry(0.15, 12, 8), m.dark, 0, -2.2, 0);
      mk(leg, lathe([[0, 0], [0.45, 0], [0.5, 0.06], [0.42, 0.14], [0.12, 0.2], [0.1, 0.32], [0, 0.32]], 20), m.dark, 0, -2.6, 0);
      cable(g, [[0.12, h + 2.6, 0.1], [0.5, h + 2.0, 0.3], [0.2, h + 1.3, 0.15], [0.09, h + 1.0, 0.05]], 0.035, m.orange);
      cable(g, [[-0.12, h + 2.6, 0.1], [-0.6, h + 2.2, 0.4], [-1.25, h + 1.8, 0.6]], 0.035, m.rubber);
      // tool board on the back with spanners
      mk(g, new THREE.BoxGeometry(2.4, 1.3, 0.06), m.wood, 0, h + 1.5, -0.66);
      for (let k = 0; k < 5; k++) { mk(g, new THREE.BoxGeometry(0.06, 0.5 + k * 0.06, 0.03), m.chrome, -0.8 + k * 0.4, h + 1.5, -0.61); mk(g, new THREE.TorusGeometry(0.06, 0.02, 6, 10), m.chrome, -0.8 + k * 0.4, h + 1.78 + k * 0.03, -0.61); }
      console_(g, 1.05, 0.55, -0.5);
    },
    // Faster engine: a rocket engine bolted into a test cradle, fuel lines to a console
    engine(g) {
      const m = mats(), h = plinth(g, 3.6, 2.0), y = h + 1.25;
      for (const x of [-0.9, 0.9]) { // A-frame cradles
        const cr = new THREE.Group(); cr.position.set(x, h, 0); g.add(cr);
        for (const s of [-1, 1]) mk(cr, new THREE.BoxGeometry(0.14, 1.25, 0.14), m.yellow, 0, 0.6, s * 0.38, s * 0.42);
        mk(cr, new THREE.TorusGeometry(0.62, 0.07, 8, 24, PI), m.yellow, 0, 1.25, 0, 0, PI / 2, PI);
      }
      const eng = new THREE.Group(); eng.position.set(0, y, 0); eng.rotation.z = PI / 2; g.add(eng);
      mk(eng, lathe([[0.2, -1.6], [0.45, -1.5], [0.58, -1.2], [0.6, 0.4], [0.5, 0.7], [0.36, 0.8], [0.4, 1.0], [0.75, 1.7], [0.85, 1.95], [0.8, 1.98], [0.7, 1.75], [0.34, 1.05], [0.3, 0.9]], 32), m.steel);
      for (const yy of [-1.1, -0.6, -0.1, 0.3]) mk(eng, new THREE.TorusGeometry(0.61, 0.04, 6, 32), m.brass, 0, yy, 0, PI / 2);
      mk(eng, lathe([[0, -1.85], [0.22, -1.62], [0.2, -1.58]], 20), m.dark);
      mk(eng, new THREE.CircleGeometry(0.7, 24), new THREE.MeshStandardMaterial({ color: 0x100804, emissive: 0xff7a20, emissiveIntensity: 0.4 }), 0, 1.9, 0, -PI / 2);
      mk(g, new THREE.CylinderGeometry(0.1, 0.1, 0.12, 10), m.dark, 0.2, y + 0.62, 0.1); mk(g, new THREE.CylinderGeometry(0.1, 0.1, 0.12, 10), m.dark, -0.4, y + 0.62, 0.1);
      cable(g, [[0.2, y + 0.66, 0.1], [0.35, y + 1.05, 0.35], [1.0, y + 0.95, 0.75], [1.42, h + 1.0, 0.55]], 0.05, m.orange);
      cable(g, [[-0.4, y + 0.66, 0.1], [-0.3, y + 1.2, 0.45], [0.9, y + 1.1, 0.9], [1.5, h + 1.0, 0.6]], 0.05, m.teal);
      console_(g, 1.5, 0.7, -0.4);
    },
    // Mimic scanner: a dish on a turning pedestal, a feed horn held by three struts, an antenna mast, and its console
    scanner(g) {
      const m = mats(), h = plinth(g, 3.0, 3.0);
      mk(g, lathe([[0, 0], [0.75, 0], [0.75, 0.2], [0.5, 0.35], [0.35, 1.6], [0.45, 1.75], [0, 1.75]], 24), m.dark, 0, h, 0); // pedestal
      bolts(g, Array.from({ length: 8 }, (_, k) => [Math.cos(k / 8 * TAU) * 0.62, h + 0.22, Math.sin(k / 8 * TAU) * 0.62]));
      const yoke = new THREE.Group(); yoke.position.set(0, h + 1.75, 0); g.add(yoke);
      mk(yoke, new THREE.CylinderGeometry(0.5, 0.5, 0.2, 20), m.steel, 0, 0.1, 0);
      for (const s of [-1, 1]) mk(yoke, new THREE.BoxGeometry(0.16, 1.1, 0.4), m.steel, s * 1.05, 0.65, 0);
      mk(yoke, new THREE.BoxGeometry(2.26, 0.18, 0.4), m.steel, 0, 0.2, 0);
      const dish = new THREE.Group(); dish.position.set(0, 1.15, 0); dish.rotation.x = -0.75; yoke.add(dish);
      for (const s of [-1, 1]) mk(dish, new THREE.CylinderGeometry(0.1, 0.1, 0.24, 12), m.chrome, s * 0.92, 0, 0, 0, 0, PI / 2); // trunnions into the yoke arms
      const prof = []; for (let k = 0; k <= 12; k++) { const r = k / 12 * 1.5; prof.push([r, r * r * 0.22]); }
      const back = prof.slice().reverse().map(([r, y]) => [r * 0.985, y - 0.06]);
      mk(dish, lathe([...prof, [1.53, 0.5], ...back], 40), m.white, 0, 0.05, 0);
      mk(dish, new THREE.TorusGeometry(1.5, 0.04, 8, 48), m.steel, 0, 0.545, 0, PI / 2);
      mk(dish, new THREE.CylinderGeometry(0.42, 0.5, 0.3, 16), m.steel, 0, -0.08, 0); // hub that meets the trunnion block
      mk(dish, new THREE.BoxGeometry(1.9, 0.16, 0.28), m.steel, 0, -0.08, 0);
      // feed horn at the focus, held by three struts from the rim
      const fy = 1.55; mk(dish, lathe([[0, 0], [0.12, 0], [0.16, 0.25], [0.1, 0.3], [0.06, 0.45], [0, 0.45]], 14), m.dark, 0, fy - 0.2, 0);
      for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + PI / 6, x0 = Math.cos(a) * 1.46, z0 = Math.sin(a) * 1.46, p0 = V(x0, 0.53, z0), p1 = V(Math.cos(a) * 0.1, fy - 0.05, Math.sin(a) * 0.1), len = p0.distanceTo(p1);
        const st = mk(dish, new THREE.CylinderGeometry(0.03, 0.03, len, 6), m.chrome); st.position.copy(p0).add(p1).multiplyScalar(0.5); st.quaternion.setFromUnitVectors(V(0, 1, 0), p1.clone().sub(p0).normalize()); }
      // antenna mast on the yoke, with a blinking tip
      mk(yoke, new THREE.CylinderGeometry(0.04, 0.06, 1.6, 8), m.chrome, 1.05, 1.95, -0.1);
      for (const y2 of [1.5, 1.9, 2.3]) mk(yoke, new THREE.BoxGeometry(0.5 - (y2 - 1.5) * 0.3, 0.03, 0.03), m.chrome, 1.05, y2, -0.1);
      mk(yoke, new THREE.SphereGeometry(0.07, 10, 8), m.red, 1.05, 2.78, -0.1);
      cable(g, [[0.3, h + 1.6, 0.25], [0.6, h + 1.0, 0.7], [0.9, h + 0.25, 1.0], [1.0, h + 0.5, 1.15]], 0.04);
      console_(g, 1.0, 1.15, -0.6);
    },
    // Garage: a paint booth arch with spray nozzles, cans on a shelf, a hose to a compressor
    garage(g) {
      const m = mats(), h = plinth(g, 4.2, 2.4);
      for (const s of [-1, 1]) { mk(g, rbox(0.3, 3.6, 0.5, 0.05), m.dark, s * 1.9, h + 1.8, 0); mk(g, rbox(0.5, 0.2, 0.7, 0.04), m.steel, s * 1.9, h + 0.1, 0); }
      mk(g, rbox(4.1, 0.4, 0.6, 0.06), m.dark, 0, h + 3.7, 0);
      for (let k = 0; k < 5; k++) { const x = -1.4 + k * 0.7; mk(g, new THREE.CylinderGeometry(0.05, 0.08, 0.25, 8), m.chrome, x, h + 3.4, 0.1); mk(g, new THREE.CylinderGeometry(0.03, 0.03, 0.06, 6), m.brass, x, h + 3.25, 0.1); }
      const cols = [0xd8452e, 0xf0c63c, 0x3a8fd8, 0x40b86a, 0xe8e4dc, 0x6a4ab8];
      mk(g, new THREE.BoxGeometry(1.6, 0.08, 0.5), m.wood, -0.9, h + 0.9, -0.85); for (const s of [-1, 1]) mk(g, new THREE.BoxGeometry(0.06, 0.9, 0.5), m.wood, -0.9 + s * 0.77, h + 0.45, -0.85);
      cols.forEach((c, i) => { const can = mk(g, new THREE.CylinderGeometry(0.11, 0.11, 0.26, 14), paintM(c), -1.55 + i * 0.26, h + 1.07, -0.85); mk(g, new THREE.CylinderGeometry(0.115, 0.115, 0.02, 14), m.chrome, can.position.x, h + 1.21, -0.85); });
      // compressor and hose up the leg to the nozzle bar
      mk(g, lathe([[0, 0], [0.35, 0], [0.4, 0.1], [0.4, 0.9], [0.3, 1.0], [0, 1.0]], 18), m.orange, 1.3, h, -0.75);
      mk(g, new THREE.CylinderGeometry(0.12, 0.12, 0.2, 10), m.dark, 1.3, h + 1.1, -0.75);
      cable(g, [[1.3, h + 1.15, -0.75], [1.6, h + 1.6, -0.5], [1.72, h + 2.6, -0.2], [1.7, h + 3.4, 0.05], [1.4, h + 3.5, 0.1]], 0.04, m.rubber);
    },
    // Quiet steps: a sound damper: a column of acoustic rings on a heavy base, foam panels, and its power line
    quiet(g) {
      const m = mats(), h = plinth(g, 2.8, 2.8);
      mk(g, lathe([[0, 0], [0.8, 0], [0.8, 0.25], [0.5, 0.4], [0, 0.4]], 24), m.dark, 0, h, 0);
      mk(g, new THREE.CylinderGeometry(0.22, 0.22, 3.0, 14), m.steel, 0, h + 1.9, 0);
      for (let k = 0; k < 5; k++) { const y = h + 0.8 + k * 0.5, r = 0.85 - Math.abs(k - 2) * 0.08; mk(g, new THREE.TorusGeometry(r, 0.14, 10, 28), m.teal, 0, y, 0, PI / 2); for (let j = 0; j < 4; j++) { const a = j / 4 * TAU; mk(g, new THREE.BoxGeometry(r - 0.2, 0.05, 0.05), m.chrome, Math.cos(a) * (r / 2 + 0.11), y, Math.sin(a) * (r / 2 + 0.11), 0, -a); } }
      mk(g, new THREE.SphereGeometry(0.3, 16, 12), m.steel, 0, h + 3.45, 0);
      mk(g, new THREE.SphereGeometry(0.08, 10, 8), m.green, 0, h + 3.78, 0);
      // foam panels on a stand
      for (const s of [-1, 1]) { mk(g, new THREE.BoxGeometry(0.06, 1.6, 0.06), m.dark, s * 1.15, h + 0.8, -1.0); }
      mk(g, new THREE.BoxGeometry(2.36, 0.06, 0.06), m.dark, 0, h + 1.6, -1.0);
      const foam = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x3a3e46).convertSRGBToLinear(), roughness: 1 });
      for (let k = 0; k < 6; k++) for (let j = 0; j < 3; j++) mk(g, new THREE.ConeGeometry(0.17, 0.2, 4), foam, -0.95 + k * 0.38, h + 0.55 + j * 0.38, -0.95, PI / 2, PI / 4);
      cable(g, [[0.2, h + 0.3, 0.6], [0.7, h + 0.1, 0.9], [1.2, h + 0.05, 1.2]], 0.05);
      mk(g, rbox(0.4, 0.5, 0.3, 0.04), m.steel, 1.2, h + 0.25, 1.2);
    },
    // Jump boots: a workbench with the boots in a press, springs and a lit gauge
    boots(g) {
      const m = mats(), h = plinth(g, 3.0, 1.8);
      mk(g, rbox(2.6, 0.12, 1.2, 0.04), m.wood, 0, h + 1.0, 0);
      for (const x of [-1.15, 1.15]) for (const z of [-0.5, 0.5]) mk(g, new THREE.BoxGeometry(0.1, 1.0, 0.1), m.dark, x, h + 0.5, z);
      mk(g, new THREE.BoxGeometry(2.3, 0.06, 0.06), m.dark, 0, h + 0.3, 0.5); mk(g, new THREE.BoxGeometry(2.3, 0.06, 0.06), m.dark, 0, h + 0.3, -0.5);
      const top = h + 1.06;
      for (const s of [-0.35, 0.35]) { // a boot: sole, shoe, shaft, spring heel
        const b = new THREE.Group(); b.position.set(s - 0.3, top, 0); g.add(b);
        mk(b, rbox(0.34, 0.1, 0.62, 0.04), m.rubber, 0, 0.17, 0.05);
        mk(b, rbox(0.32, 0.24, 0.55, 0.1), m.purple, 0, 0.34, 0.06);
        mk(b, rbox(0.3, 0.5, 0.3, 0.1), m.purple, 0, 0.66, -0.08);
        mk(b, new THREE.TorusGeometry(0.16, 0.03, 6, 16), m.chrome, 0, 0.9, -0.08, PI / 2);
        for (let k = 0; k < 4; k++) mk(b, new THREE.TorusGeometry(0.1, 0.022, 6, 14), m.chrome, 0, 0.03 + k * 0.035, -0.12, PI / 2);
      }
      // a press over the boots: two columns, a crossbar, a ram
      for (const x of [-1.0, 0.4]) mk(g, new THREE.CylinderGeometry(0.06, 0.06, 1.4, 10), m.chrome, x, top + 0.7, -0.4);
      mk(g, rbox(1.6, 0.18, 0.3, 0.04), m.yellow, -0.3, top + 1.45, -0.4);
      mk(g, new THREE.CylinderGeometry(0.08, 0.08, 0.5, 10), m.chrome, -0.3, top + 1.15, -0.4);
      mk(g, rbox(0.8, 0.08, 0.5, 0.03), m.steel, -0.3, top + 0.87, -0.3);
      // a gauge on a stand
      mk(g, new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), m.dark, 0.95, top + 0.25, 0.2);
      mk(g, new THREE.CylinderGeometry(0.2, 0.2, 0.08, 20), m.steel, 0.95, top + 0.55, 0.2, PI / 2 - 0.4);
      mk(g, new THREE.CircleGeometry(0.17, 20), m.screen, 0.95, top + 0.57, 0.245, -0.4);
    },
  };
  function machine(kind) { const g = new THREE.Group(); (build[kind] || build.garage)(g); return g; }

  // ---------- lamps, crates, barrels, a crane ----------
  function lamp(h = 3, m2) {
    const m = mats(), g = new THREE.Group();
    mk(g, lathe([[0, 0], [0.3, 0], [0.3, 0.06], [0.16, 0.14], [0, 0.14]], 14), m.dark);
    bolts(g, [[0.22, 0.08, 0], [-0.22, 0.08, 0], [0, 0.08, 0.22], [0, 0.08, -0.22]], 0.03, 0.03);
    mk(g, new THREE.CylinderGeometry(0.06, 0.09, h, 10), m.dark, 0, h / 2 + 0.1, 0);
    const arm = new THREE.CatmullRomCurve3([V(0, h + 0.05, 0), V(0.05, h + 0.35, 0), V(0.35, h + 0.5, 0), V(0.7, h + 0.42, 0)]);
    mk(g, new THREE.TubeGeometry(arm, 12, 0.045, 6, false), m.dark);
    mk(g, lathe([[0.03, 0.1], [0.16, 0.06], [0.26, -0.1], [0.27, -0.14], [0, -0.14]], 16), m.dark, 0.72, h + 0.34, 0);
    mk(g, new THREE.CircleGeometry(0.24, 16), m2 || m.lamp, 0.72, h + 0.195, 0, PI / 2);
    return g;
  }
  function crate(s = 1.3) {
    const m = mats(), g = new THREE.Group(); mk(g, new THREE.BoxGeometry(s, s, s), m.wood, 0, s / 2, 0);
    const e = 0.06, L = s + 0.02; // dark corner straps
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) mk(g, new THREE.BoxGeometry(e, L, e), m.dark, x * s / 2, s / 2, z * s / 2);
    for (const y of [0, s]) for (const s2 of [-1, 1]) { mk(g, new THREE.BoxGeometry(L, e, e), m.dark, 0, y, s2 * s / 2); mk(g, new THREE.BoxGeometry(e, e, L), m.dark, s2 * s / 2, y, 0); }
    return g;
  }
  function barrel() { const m = mats(), g = new THREE.Group(); mk(g, lathe([[0, 0], [0.5, 0], [0.56, 0.3], [0.58, 0.65], [0.56, 1.0], [0.5, 1.3], [0, 1.3]], 18), m.teal); for (const y of [0.3, 1.0]) mk(g, new THREE.TorusGeometry(0.565, 0.03, 6, 20), m.dark, 0, y, 0, PI / 2); mk(g, new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8), m.chrome, 0.25, 1.32, 0); return g; }
  function crane(W, H, D) {
    const m = mats(), g = new THREE.Group();
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      mk(g, rbox(1.4, 0.3, 1.4, 0.05), m.dark, sx * W / 2, 0.15, sz * D / 2);
      mk(g, new THREE.BoxGeometry(0.8, H, 0.8), m.yellow, sx * W / 2, H / 2, sz * D / 2);
    }
    for (const sx of [-1, 1]) { // side frames with cross braces
      mk(g, new THREE.BoxGeometry(0.4, 0.4, D), m.yellow, sx * W / 2, H * 0.5, 0);
      const br = Math.hypot(D, H * 0.5), a = Math.atan2(H * 0.5, D);
      for (const s of [-1, 1]) mk(g, new THREE.BoxGeometry(0.25, 0.25, br), m.yellow, sx * W / 2, H * 0.25, 0, s * a);
    }
    for (const sz of [-1, 1]) mk(g, rbox(W + 1.2, 1.2, 1.0, 0.08), m.yellow, 0, H, sz * D / 2);
    const tr = new THREE.Group(); tr.position.set(W * 0.18, H - 0.2, 0); g.add(tr);
    mk(tr, rbox(2.6, 1.0, D + 1.2, 0.08), m.dark, 0, 0, 0);
    for (const sz of [-1, 1]) for (const sx of [-0.9, 0.9]) mk(tr, new THREE.CylinderGeometry(0.3, 0.3, 0.3, 14), m.chrome, sx, 0.55, sz * D / 2, PI / 2);
    const hookL = H * 0.45; mk(tr, new THREE.CylinderGeometry(0.05, 0.05, hookL, 6), m.chrome, 0, -0.5 - hookL / 2, 0);
    mk(tr, rbox(0.7, 0.5, 0.4, 0.05), m.yellow, 0, -0.5 - hookL - 0.25, 0);
    mk(tr, new THREE.TorusGeometry(0.28, 0.07, 8, 16, PI * 1.4), m.chrome, 0, -0.5 - hookL - 0.75, 0, 0, 0, PI * 0.8);
    return g;
  }
  return { machine, lamp, crate, barrel, crane, mats };
})();
