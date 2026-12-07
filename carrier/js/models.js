// Every model in the game: furniture from the depot, extensions you buy, the carrier, the depot itself,
// salvage crates, the ball and the Space Gulper. Built from parts so nothing needs downloading.
const Models = (() => {
  const M = () => Mats.M;
  const PI = Math.PI;

  // ---------- furniture (free from the depot) ----------
  // w,d,h = size used for the collider. Models stand on y = 0 and face -z.
  const FURN = {
    bed: { name: 'Bed', w: 2.1, d: 2.3, h: 0.9, stock: 2, b(k) {
      k.box(M().walnut, 2.1, 0.32, 2.3, 0, 0.3, 0); k.box(M().walnut, 2.1, 1.05, 0.12, 0, 0.52, 1.1);
      for (const x of [-0.98, 0.98]) for (const z of [-1.08, 1.08]) k.box(M().walnut, 0.1, 0.16, 0.1, x, 0.08, z);
      k.box(M().linen, 1.98, 0.22, 2.12, 0, 0.56, 0); k.box(M().fabricBlue, 2.02, 0.08, 1.4, 0, 0.7, -0.34);
      k.geo(M().linen, new THREE.CapsuleGeometry(0.16, 0.55, 4, 10), -0.48, 0.78, 0.78, 0, 0, PI / 2); k.geo(M().linen, new THREE.CapsuleGeometry(0.16, 0.55, 4, 10), 0.48, 0.78, 0.78, 0, 0, PI / 2);
    } },
    bunk: { name: 'Bunk bed', w: 1.2, d: 2.2, h: 2.1, stock: 1, b(k) {
      for (const x of [-0.56, 0.56]) for (const z of [-1.05, 1.05]) k.box(M().steel, 0.07, 2.1, 0.07, x, 1.05, z);
      for (const y of [0.4, 1.45]) { k.box(M().steelDark, 1.18, 0.08, 2.16, 0, y, 0); k.box(M().linen, 1.06, 0.18, 2.0, 0, y + 0.13, 0); k.box(M().fabricGreen, 1.08, 0.06, 1.3, 0, y + 0.23, -0.32); }
      for (let y = 0.6; y < 1.5; y += 0.3) k.box(M().steel, 0.05, 0.04, 0.4, 0.56, y, -0.7);
    } },
    couch: { name: 'Couch', w: 2.2, d: 0.95, h: 0.9, stock: 2, b(k) {
      k.box(M().fabricGrey, 2.2, 0.42, 0.95, 0, 0.27, 0); k.box(M().fabricGrey, 2.2, 0.55, 0.22, 0, 0.72, 0.37);
      for (const x of [-1.0, 1.0]) k.box(M().fabricGrey, 0.2, 0.62, 0.95, x, 0.38, 0);
      for (const x of [-0.48, 0.48]) k.box(M().fabricGrey, 0.92, 0.14, 0.72, x, 0.55, -0.06);
      for (const x of [-1.0, 1.0]) for (const z of [-0.4, 0.4]) k.cyl(M().walnut, 0.03, 0.025, 0.08, x, 0.03, z, 8);
    } },
    armchair: { name: 'Armchair', w: 0.95, d: 0.9, h: 0.95, stock: 3, b(k) {
      k.box(M().leather, 0.95, 0.4, 0.9, 0, 0.26, 0); k.box(M().leather, 0.95, 0.6, 0.2, 0, 0.72, 0.35);
      for (const x of [-0.42, 0.42]) k.box(M().leather, 0.14, 0.62, 0.9, x, 0.38, 0); k.box(M().leather, 0.66, 0.14, 0.66, 0, 0.52, -0.05);
    } },
    table: { name: 'Table', w: 1.8, d: 0.95, h: 0.76, stock: 2, b(k) {
      k.box(M().oak, 1.8, 0.05, 0.95, 0, 0.74, 0); k.box(M().oak, 1.6, 0.08, 0.75, 0, 0.68, 0);
      for (const x of [-0.8, 0.8]) for (const z of [-0.38, 0.38]) k.box(M().oak, 0.07, 0.68, 0.07, x, 0.34, z);
    } },
    desk: { name: 'Desk', w: 1.5, d: 0.75, h: 0.76, stock: 2, b(k) {
      k.box(M().pine, 1.5, 0.04, 0.75, 0, 0.74, 0); k.box(M().pine, 0.45, 0.7, 0.7, 0.5, 0.36, 0);
      for (const y of [0.18, 0.4, 0.6]) k.box(M().steel, 0.18, 0.02, 0.02, 0.5, y, -0.36);
      for (const z of [-0.33, 0.33]) k.box(M().steel, 0.05, 0.72, 0.05, -0.7, 0.36, z);
      k.box(M().steelDark, 0.5, 0.32, 0.03, -0.15, 0.96, 0.15); k.box(M().screen, 0.46, 0.28, 0.01, -0.15, 0.96, 0.133); k.box(M().steelDark, 0.05, 0.2, 0.05, -0.15, 0.78, 0.2);
    } },
    chair: { name: 'Chair', w: 0.5, d: 0.5, h: 0.9, stock: 4, b(k) {
      k.box(M().oak, 0.46, 0.04, 0.46, 0, 0.46, 0); k.box(M().oak, 0.46, 0.46, 0.04, 0, 0.7, 0.21);
      for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) k.box(M().oak, 0.04, 0.46, 0.04, x, 0.23, z);
    } },
    stool: { name: 'Stool', w: 0.42, d: 0.42, h: 0.7, stock: 4, b(k) {
      k.cyl(M().leather, 0.2, 0.2, 0.07, 0, 0.68, 0, 18); k.cyl(M().steel, 0.025, 0.025, 0.64, 0, 0.32, 0, 8); k.cyl(M().steel, 0.18, 0.2, 0.03, 0, 0.015, 0, 18);
      k.geo(M().steel, new THREE.TorusGeometry(0.14, 0.012, 6, 20), 0, 0.26, 0, PI / 2);
    } },
    lamp: { name: 'Floor lamp', w: 0.4, d: 0.4, h: 1.7, stock: 3, light: true, b(k) {
      k.cyl(M().steelDark, 0.17, 0.19, 0.04, 0, 0.02, 0, 20); k.cyl(M().steel, 0.015, 0.015, 1.4, 0, 0.72, 0, 8);
      k.cyl(M().linen, 0.13, 0.2, 0.28, 0, 1.52, 0, 20); k.sphere(M().lightWarm, 0.07, 0, 1.44, 0);
    } },
    shelf: { name: 'Wall shelf', w: 1.4, d: 0.4, h: 1.9, stock: 3, b(k) {
      for (const x of [-0.68, 0.68]) k.box(M().steel, 0.04, 1.9, 0.38, x, 0.95, 0);
      for (const y of [0.1, 0.55, 1.0, 1.45, 1.88]) k.box(M().pine, 1.36, 0.03, 0.38, 0, y, 0);
      const r = Tex.rng(5); for (const y of [0.12, 0.57, 1.02, 1.47]) { let x = -0.6; while (x < 0.55) { const w = 0.05 + r() * 0.2, h = 0.15 + r() * 0.25; const mats = [M().hullRed, M().fabricBlue, M().paintYellow, M().steelDark, M().plastic]; k.box(mats[(r() * 5) | 0], w, h, 0.25, x + w / 2, y + h / 2 + 0.015, 0); x += w + 0.03 + r() * 0.12; } }
    } },
    bookcase: { name: 'Bookcase', w: 1.0, d: 0.36, h: 2.0, stock: 2, b(k) {
      k.box(M().walnut, 1.0, 2.0, 0.04, 0, 1.0, 0.16); for (const x of [-0.48, 0.48]) k.box(M().walnut, 0.04, 2.0, 0.36, x, 1.0, 0);
      for (const y of [0.04, 0.5, 0.96, 1.42, 1.98]) k.box(M().walnut, 0.96, 0.04, 0.34, 0, y, 0);
      const r = Tex.rng(9), cols = [M().fabricRed, M().fabricBlue, M().fabricGreen, M().linen, M().leather];
      for (const y of [0.06, 0.52, 0.98, 1.44]) { let x = -0.44; while (x < 0.4) { const w = 0.03 + r() * 0.05, h = 0.26 + r() * 0.14; k.box(cols[(r() * 5) | 0], w, h, 0.24, x + w / 2, y + h / 2, -0.02, r() < 0.1 ? 0.2 : 0); x += w + 0.004; } }
    } },
    locker: { name: 'Locker', w: 0.9, d: 0.5, h: 1.9, stock: 3, b(k) {
      k.box(M().hullDark, 0.9, 1.9, 0.5, 0, 0.95, 0); for (const x of [-0.22, 0.22]) { k.box(M().steel, 0.4, 1.8, 0.02, x, 0.95, -0.25); for (let y = 1.6; y < 1.8; y += 0.05) k.box(M().steelDark, 0.25, 0.02, 0.01, x, y, -0.262); k.box(M().steel, 0.02, 0.12, 0.03, x + 0.14, 1.0, -0.27); }
    } },
    crate: { name: 'Cargo crate', w: 1.2, d: 1.2, h: 1.0, stock: 4, b(k) {
      k.box(M().hullSand, 1.2, 1.0, 1.2, 0, 0.5, 0); for (const y of [0.05, 0.95]) for (const z of [-0.6, 0.6]) k.box(M().steelDark, 1.24, 0.08, 0.04, 0, y, z);
      for (const x of [-0.6, 0.6]) for (const z of [-0.6, 0.6]) k.box(M().steelDark, 0.06, 1.0, 0.06, x, 0.5, z);
    } },
    barrel: { name: 'Fuel barrel', w: 0.62, d: 0.62, h: 0.9, stock: 4, b(k) {
      k.cyl(M().hullRed, 0.3, 0.3, 0.88, 0, 0.44, 0, 22); for (const y of [0.04, 0.3, 0.58, 0.86]) k.geo(M().steelDark, new THREE.TorusGeometry(0.302, 0.016, 6, 24), 0, y, 0, PI / 2);
      k.cyl(M().steel, 0.04, 0.04, 0.03, 0.15, 0.89, 0, 10);
    } },
    plant: { name: 'Potted plant', w: 0.5, d: 0.5, h: 1.1, stock: 3, b(k) {
      k.cyl(M().ceramic, 0.22, 0.17, 0.42, 0, 0.21, 0, 18); k.cyl(M().soil, 0.2, 0.2, 0.02, 0, 0.41, 0, 18);
      const r = Tex.rng(13); for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2 + r() * 0.4, t = 0.5 + r() * 0.5, g = new THREE.PlaneGeometry(0.12, 0.5 + r() * 0.3); g.translate(0, 0.3, 0); k.geo(i & 1 ? M().leaf : M().leafDark, g, Math.cos(a) * 0.05, 0.42, Math.sin(a) * 0.05, 0, -a + PI / 2, t * 0.8); }
    } },
    tree: { name: 'Potted tree', w: 0.8, d: 0.8, h: 2.4, stock: 1, b(k) {
      k.box(M().walnut, 0.7, 0.55, 0.7, 0, 0.275, 0); k.box(M().soil, 0.62, 0.02, 0.62, 0, 0.55, 0);
      k.cyl(M().walnut, 0.05, 0.07, 1.3, 0, 1.2, 0, 8); const r = Tex.rng(17);
      for (let i = 0; i < 5; i++) { const a = i * 1.26, l = 0.3 + r() * 0.25; k.cyl(M().walnut, 0.015, 0.03, l * 1.6, Math.cos(a) * l * 0.5, 1.6 + i * 0.1, Math.sin(a) * l * 0.5, 6, Math.sin(a) * 0.9, -Math.cos(a) * 0.9); }
      for (let i = 0; i < 60; i++) { const a = r() * PI * 2, rr = r() * 0.55, y = 1.6 + r() * 0.75, g = new THREE.PlaneGeometry(0.16, 0.3); g.translate(0, 0.12, 0); k.geo(i % 3 ? M().leaf : M().leafDark, g, Math.cos(a) * rr, y, Math.sin(a) * rr, (r() - 0.5) * 1.6, a, (r() - 0.5) * 1.6); }
      for (let i = 0; i < 6; i++) k.sphere(M().leafDark, 0.22 + r() * 0.08, (r() - 0.5) * 0.5, 1.75 + r() * 0.5, (r() - 0.5) * 0.5, 1, 0.75, 1, 8);
    } },
    rug: { name: 'Rug', w: 2.4, d: 1.7, h: 0.02, stock: 3, flat: true, b(k) {
      k.box(M().rug, 2.4, 0.015, 1.7, 0, 0.008, 0); k.box(M().linen, 2.0, 0.017, 1.3, 0, 0.009, 0); k.box(M().rug, 1.8, 0.019, 1.1, 0, 0.01, 0);
    } },
    tv: { name: 'TV stand', w: 1.6, d: 0.45, h: 1.35, stock: 2, b(k) {
      k.box(M().walnut, 1.6, 0.5, 0.45, 0, 0.25, 0); k.box(M().steelDark, 1.3, 0.76, 0.05, 0, 0.92, 0.08); k.box(M().screen, 1.24, 0.7, 0.01, 0, 0.92, 0.052);
      k.box(M().steelDark, 0.3, 0.03, 0.2, 0, 0.515, 0.08);
    } },
    fridge: { name: 'Fridge', w: 0.8, d: 0.72, h: 1.85, stock: 2, b(k) {
      k.box(M().plastic, 0.8, 1.85, 0.72, 0, 0.925, 0); k.box(M().steelDark, 0.82, 0.012, 0.74, 0, 1.25, 0); k.box(M().steel, 0.03, 0.45, 0.04, 0.32, 1.55, -0.38); k.box(M().steel, 0.03, 0.55, 0.04, 0.32, 0.8, -0.38);
    } },
    stove: { name: 'Galley stove', w: 0.9, d: 0.7, h: 0.95, stock: 2, b(k) {
      k.box(M().steel, 0.9, 0.9, 0.7, 0, 0.45, 0); k.box(M().steelDark, 0.9, 0.04, 0.7, 0, 0.92, 0); k.box(M().rubber, 0.66, 0.4, 0.02, 0, 0.42, -0.355);
      for (const x of [-0.22, 0.22]) for (const z of [-0.15, 0.15]) k.geo(M().steelDark, new THREE.TorusGeometry(0.09, 0.012, 6, 18), x, 0.95, z, PI / 2);
      for (let i = 0; i < 4; i++) k.cyl(M().rubber, 0.025, 0.025, 0.03, -0.3 + i * 0.2, 0.78, -0.36, 10, PI / 2);
    } },
    bench: { name: 'Workbench', w: 2.0, d: 0.8, h: 1.6, stock: 2, b(k) {
      k.box(M().oak, 2.0, 0.07, 0.8, 0, 0.9, 0); for (const x of [-0.92, 0.92]) for (const z of [-0.34, 0.34]) k.box(M().steelDark, 0.06, 0.88, 0.06, x, 0.44, z);
      k.box(M().steelDark, 1.9, 0.04, 0.7, 0, 0.25, 0); k.box(M().hullDark, 2.0, 0.7, 0.03, 0, 1.3, 0.39);
      for (let x = -0.8; x < 0.9; x += 0.22) k.box(M().steel, 0.03, 0.22, 0.02, x, 1.3, 0.36);
      k.box(M().hullRed, 0.45, 0.2, 0.22, -0.5, 1.04, -0.05); k.cyl(M().steel, 0.06, 0.06, 0.3, 0.5, 1.04, 0, 12, 0, PI / 2);
    } },
    console: { name: 'Computer console', w: 1.4, d: 0.8, h: 1.3, stock: 1, light: true, b(k) {
      k.box(M().hullDark, 1.4, 0.8, 0.7, 0, 0.4, 0.05); const g = new THREE.BoxGeometry(1.4, 0.05, 0.55); k.geo(M().steelDark, g, 0, 0.86, -0.08, -0.45);
      k.geo(M().screen, new THREE.PlaneGeometry(1.2, 0.42), 0, 0.885, -0.1, -0.45 - PI / 2);
      k.box(M().hullDark, 1.4, 0.5, 0.15, 0, 1.05, 0.33); k.box(M().screen, 1.2, 0.36, 0.01, 0, 1.08, 0.252);
      for (let i = 0; i < 6; i++) k.box(i % 3 ? M().lightGreen : M().lightAmber, 0.03, 0.03, 0.01, -0.5 + i * 0.2, 0.74, -0.31);
    } },
    cabinet: { name: 'Cabinet', w: 1.2, d: 0.5, h: 0.9, stock: 3, b(k) {
      k.box(M().pine, 1.2, 0.86, 0.5, 0, 0.45, 0); k.box(M().walnut, 1.24, 0.04, 0.54, 0, 0.9, 0);
      for (const x of [-0.3, 0.3]) { k.box(M().pine, 0.56, 0.78, 0.02, x, 0.45, -0.255); k.box(M().steel, 0.02, 0.1, 0.03, x + (x < 0 ? 0.22 : -0.22), 0.55, -0.27); }
    } },
    heater: { name: 'Heater', w: 0.7, d: 0.3, h: 0.7, stock: 3, light: true, b(k) {
      k.box(M().paintWhite, 0.7, 0.62, 0.26, 0, 0.36, 0); for (let x = -0.28; x <= 0.29; x += 0.07) k.box(M().steelDark, 0.03, 0.5, 0.02, x, 0.38, -0.135);
      k.box(M().lightAmber, 0.52, 0.04, 0.01, 0, 0.18, -0.136); for (const x of [-0.28, 0.28]) k.box(M().steelDark, 0.06, 0.05, 0.26, x, 0.025, 0);
    } },
    tank: { name: 'Water tank', w: 1.1, d: 1.1, h: 1.9, stock: 1, b(k) {
      k.cyl(M().paintWhite, 0.5, 0.5, 1.5, 0, 1.05, 0, 24); k.sphere(M().paintWhite, 0.5, 0, 1.8, 0, 1, 0.3, 1, 24);
      for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; k.box(M().steelDark, 0.06, 0.32, 0.06, Math.cos(a) * 0.4, 0.16, Math.sin(a) * 0.4); }
      k.cyl(M().steel, 0.05, 0.05, 0.4, 0, 0.5, -0.55, 10, PI / 2); k.box(M().lightCool, 0.04, 1.2, 0.01, 0, 1.05, -0.503);
    } },
    generator: { name: 'Generator', w: 1.4, d: 0.9, h: 1.1, stock: 1, light: true, b(k) {
      k.box(M().paintYellow, 1.4, 0.8, 0.9, 0, 0.5, 0); k.box(M().steelDark, 1.44, 0.1, 0.94, 0, 0.05, 0); k.box(M().steelDark, 1.44, 0.06, 0.94, 0, 0.92, 0);
      for (let x = -0.5; x < 0.55; x += 0.1) k.box(M().steelDark, 0.04, 0.5, 0.02, x, 0.5, -0.455);
      k.cyl(M().steel, 0.06, 0.06, 0.3, 0.5, 1.1, 0.2, 10); k.box(M().lightGreen, 0.06, 0.06, 0.02, -0.55, 0.78, -0.46);
    } },
    planter: { name: 'Hydro planter', w: 1.8, d: 0.6, h: 1.0, stock: 2, light: true, b(k) {
      k.box(M().steel, 1.8, 0.5, 0.6, 0, 0.25, 0); k.box(M().soil, 1.7, 0.02, 0.5, 0, 0.5, 0);
      for (const x of [-0.85, 0.85]) k.box(M().steel, 0.04, 0.55, 0.04, x, 0.77, 0.25); k.box(M().lightCool, 1.74, 0.04, 0.12, 0, 1.03, 0.2);
      const r = Tex.rng(21); for (let i = 0; i < 12; i++) { const x = -0.75 + i * 0.137, g = new THREE.ConeGeometry(0.06 + r() * 0.04, 0.2 + r() * 0.2, 6); g.translate(0, 0.15, 0); k.geo(i & 1 ? M().leaf : M().leafDark, g, x, 0.51, (r() - 0.5) * 0.25); }
    } },
  };
  const FURN_IDS = Object.keys(FURN);

  // ---------- extensions (bought with coins) ----------
  const WALL = 0.2, RH = 3.6; // wall thickness, room inner height
  // a wall from (x0) to (x1) along local x at z, with gaps [{a,b,h}] (doors start at the floor) and windows [{a,b,y0,y1}]
  function wallRun(k, len, z, y0, h, gaps, wins, outerMat, innerMat, ry, ox, oz) {
    // works in a frame where the wall runs along x from -len/2..len/2 at z, then rotates by ry about (ox,oz)
    const c = Math.cos(ry), s = Math.sin(ry);
    const P = (x, zz) => [ox + x * c + zz * s, oz - x * s + zz * c];
    const seg = (a, b, ya, yb) => { if (b - a < 0.01 || yb - ya < 0.01) return; const mx = (a + b) / 2, my = (ya + yb) / 2, [wx, wz] = P(mx, z);
      const [ox1, oz1] = P(mx, z - WALL / 4), [ix, iz] = P(mx, z + WALL / 4);
      k.box(outerMat, b - a, yb - ya, WALL / 2, ox1, my, oz1, ry); k.box(innerMat, b - a, yb - ya, WALL / 2, ix, my, iz, ry);
      k.col(b - a, yb - ya, WALL, wx, my, wz, ry); };
    // split the wall into vertical strips between openings
    const holes = [...gaps.map(g => ({ a: g.a, b: g.b, y0: y0, y1: y0 + g.h, door: 1 })), ...wins.map(w => ({ a: w.a, b: w.b, y0: y0 + w.y0, y1: y0 + w.y1 }))].sort((p, q) => p.a - q.a);
    let x = -len / 2;
    for (const hh of holes) {
      seg(x, hh.a, y0, y0 + h); // full-height strip before the hole
      seg(hh.a, hh.b, hh.y1, y0 + h); // above the hole
      if (!hh.door) { seg(hh.a, hh.b, y0, hh.y0); const mx = (hh.a + hh.b) / 2, [wx, wz] = P(mx, z); k.boxR(M().glass, hh.b - hh.a, hh.y1 - hh.y0, 0.03, wx, (hh.y0 + hh.y1) / 2, wz, ry); k.col(hh.b - hh.a, hh.y1 - hh.y0, WALL, wx, (hh.y0 + hh.y1) / 2, wz, ry);
        k.boxR(M().steelDark, hh.b - hh.a + 0.1, 0.08, WALL + 0.06, wx, hh.y0, wz, ry); }
      else { const [lx, lz] = P(hh.a, z), [rx, rz] = P(hh.b, z); k.boxR(M().steelDark, 0.1, hh.y1 - y0, WALL + 0.06, lx, y0 + (hh.y1 - y0) / 2, lz, ry); k.boxR(M().steelDark, 0.1, hh.y1 - y0, WALL + 0.06, rx, y0 + (hh.y1 - y0) / 2, rz, ry); const [mx, mz] = P((hh.a + hh.b) / 2, z); k.boxR(M().paintYellow, hh.b - hh.a + 0.2, 0.12, WALL + 0.06, mx, hh.y1, mz, ry); }
      x = hh.b;
    }
    seg(x, len / 2, y0, y0 + h);
  }
  Kit.prototype.boxR = function (mat, w, h, d, x, y, z, ry) { return this.box(mat, w, h, d, x, y, z, ry); };

  // A room: floor, four walls (door gaps and windows), a flat roof you can walk on, a ceiling light.
  function room(k, W, D, opts) {
    opts = opts || {};
    const fl = 0.25, top = fl + RH;
    k.box(M().deck, W, fl, D, 0, fl / 2, 0, 0, true);
    k.box(M().hullDark, W + 0.3, 0.32, D + 0.3, 0, top + 0.16, 0, 0, true); // roof slab
    k.box(M().wall, W - 0.1, 0.02, D - 0.1, 0, top - 0.01, 0); // ceiling
    k.box(M().lightWarm, Math.min(2.4, W * 0.3), 0.04, 0.3, 0, top - 0.04, 0);
    const doorW = opts.doorW || 1.6, win = opts.windows !== false;
    const fw = win ? [{ a: -W / 2 + 0.8, b: -W / 2 + 2.2, y0: 1.0, y1: 2.5 }, { a: W / 2 - 2.2, b: W / 2 - 0.8, y0: 1.0, y1: 2.5 }].filter(w => W > 6.5) : [];
    // front wall (z = -D/2) has the door
    wallRun(k, W, 0, fl, RH, opts.noFront ? [] : [{ a: -doorW / 2, b: doorW / 2, h: 2.4 }], fw, M().hull, M().wall, 0, 0, -D / 2 + WALL / 2);
    wallRun(k, W, 0, fl, RH, opts.backDoor ? [{ a: -doorW / 2, b: doorW / 2, h: 2.4 }] : [], win && W > 5 ? [{ a: -1.0, b: 1.0, y0: 1.0, y1: 2.5 }].filter(() => !opts.backDoor) : [], M().hull, M().wall, PI, 0, D / 2 - WALL / 2);
    const sideWins = win && D > 5 ? [{ a: -0.9, b: 0.9, y0: 1.0, y1: 2.5 }] : [];
    wallRun(k, D - WALL * 2, 0, fl, RH, opts.sideDoors ? [{ a: -doorW / 2, b: doorW / 2, h: 2.4 }] : [], opts.sideDoors ? [] : sideWins, M().hull, M().wall, PI / 2, -W / 2 + WALL / 2, 0);
    wallRun(k, D - WALL * 2, 0, fl, RH, opts.sideDoors ? [{ a: -doorW / 2, b: doorW / 2, h: 2.4 }] : [], opts.sideDoors ? [] : sideWins, M().hull, M().wall, -PI / 2, W / 2 - WALL / 2, 0);
    // corner posts and a roof rim
    for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) k.box(M().steelDark, 0.28, RH + 0.3, 0.28, x, fl + (RH + 0.3) / 2, z);
    for (const s of [-1, 1]) { k.box(M().paintYellow, W + 0.3, 0.12, 0.08, 0, top + 0.38, s * (D / 2 + 0.11)); k.box(M().paintYellow, 0.08, 0.12, D + 0.3, s * (W / 2 + 0.11), top + 0.38, 0); }
    k.box(M().lightAmber, 0.14, 0.14, 0.06, 0, fl + 2.7, -D / 2 - 0.04); // light over the door
    k.inside(W - 0.4, RH, D - 0.4, 0, fl + RH / 2, 0);
    return top + 0.32;
  }
  const EXT = {
    room: { name: 'Room', cost: 150, w: 7, d: 6, h: 4.2, desc: 'A small room with a door and windows.', b(k) { room(k, 7, 6); } },
    bigroom: { name: 'Big room', cost: 260, w: 11, d: 8, h: 4.2, desc: 'A wide room with lots of windows.', b(k) { room(k, 11, 8, { doorW: 2.2 }); } },
    hall: { name: 'Hallway', cost: 90, w: 3.2, d: 8, h: 4.2, desc: 'Doors at both ends. Join rooms together.', b(k) { room(k, 3.2, 8, { windows: false, backDoor: true }); } },
    upper: { name: 'Second floor', cost: 200, w: 7, d: 6, h: 4.2, upper: true, desc: 'A room that sits on top of a room or the carrier roof.', b(k) { room(k, 7, 6, { sideDoors: true, noFront: true }); } },
    stairs: { name: 'Stairs', cost: 70, w: 2.2, d: 8.6, h: 4.3, desc: 'Climbs one floor (up to a room roof).', b(k) { stairs(k, 16, 0.27, 0.5); } },
    tallstairs: { name: 'Tall stairs', cost: 120, w: 2.2, d: 14.4, h: 10.4, desc: 'Climbs to the top of the carrier.', b(k) { stairs(k, 38, 0.27, 0.36); } },
    platform: { name: 'Platform', cost: 60, w: 6, d: 6, h: 0.3, desc: 'A flat deck to build on.', b(k) { k.box(M().deck, 6, 0.3, 6, 0, 0.15, 0, 0, true); for (const s of [-1, 1]) { k.box(M().paintYellow, 6, 0.06, 0.1, 0, 0.31, s * 2.95); k.box(M().paintYellow, 0.1, 0.06, 6, s * 2.95, 0.31, 0); } } },
    wall: { name: 'Wall', cost: 30, w: 6, d: 0.3, h: 3.6, desc: 'A plain wall, 6 metres long.', b(k) { k.box(M().hull, 6, 3.6, 0.3, 0, 1.8, 0, 0, true); k.box(M().steelDark, 6.1, 0.14, 0.36, 0, 3.6, 0); } },
    windowwall: { name: 'Window wall', cost: 45, w: 6, d: 0.3, h: 3.6, desc: 'A wall with a wide window.', b(k) { wallRun(k, 6, 0, 0, 3.6, [], [{ a: -2.2, b: 2.2, y0: 0.9, y1: 2.7 }], M().hull, M().hull, 0, 0, 0); } },
    fence: { name: 'Railing', cost: 15, w: 4, d: 0.2, h: 1.1, desc: 'A safety railing.', b(k) { for (let x = -2; x <= 2.01; x += 1) k.box(M().steel, 0.06, 1.1, 0.06, x, 0.55, 0); k.box(M().paintYellow, 4.06, 0.07, 0.07, 0, 1.08, 0); k.box(M().steel, 4.0, 0.04, 0.04, 0, 0.6, 0); k.col(4, 1.1, 0.2, 0, 0.55, 0); } },
    light: { name: 'Yard light', cost: 25, w: 0.5, d: 0.5, h: 4.5, desc: 'A tall lamp post.', b(k) { k.cyl(M().steelDark, 0.08, 0.12, 4.2, 0, 2.1, 0, 10); k.box(M().steelDark, 0.9, 0.1, 0.3, 0.3, 4.25, 0); k.box(M().lightWarm, 0.6, 0.04, 0.22, 0.4, 4.18, 0); k.col(0.3, 4.2, 0.3, 0, 2.1, 0); } },
  };
  function stairs(k, n, rise, run) {
    const W = 2.2, L = n * run;
    for (let i = 0; i < n; i++) { const y = (i + 1) * rise, z = -L / 2 + run * (i + 0.5); k.box(M().deck, W, rise, run, 0, y - rise / 2, z, 0, true); k.box(M().paintYellow, W, 0.02, 0.06, 0, y + 0.005, z - run / 2 + 0.03); }
    // side stringers and rails
    const top = n * rise, ang = Math.atan2(top, L), len = Math.hypot(top, L);
    for (const s of [-1, 1]) {
      k.geo(M().steelDark, new THREE.BoxGeometry(0.1, 0.36, len), s * (W / 2 + 0.05), top / 2 - 0.05, 0, -ang);
      k.geo(M().steel, new THREE.BoxGeometry(0.06, 0.06, len), s * (W / 2 + 0.05), top / 2 + 1.0, 0, -ang);
      for (let i = 0; i <= n; i += 4) { const z = -L / 2 + run * i, y = i * rise; k.box(M().steel, 0.05, 1.05, 0.05, s * (W / 2 + 0.05), y + 0.5, z); }
      k.col(0.12, 1.4, L, s * (W / 2 + 0.06), top / 2 + 0.4, 0); // keep you on the steps (low enough to step off at the top)
    }
    // legs under the high end
    for (const s of [-1, 1]) k.box(M().steelDark, 0.14, top, 0.14, s * (W / 2 - 0.1), top / 2, L / 2 - 0.2);
    k.box(M().deck, W, 0.12, 1.0, 0, top - 0.06, L / 2 + 0.5, 0, true); // landing
  }
  const EXT_IDS = Object.keys(EXT);

  // ---------- the carrier ----------
  // lies along x (52 m long), 17 m wide (z), its front wall faces -z. Floor at y = 1.2.
  const CARRIER = { L: 52, Z0: -8.6, Z1: 8.6, FLOOR: 1.2, CEIL: 8.0, ROOF: 10.4 };
  function carrier(num) {
    const k = new Kit(), L = 52, hl = L / 2, F = 1.2, C = 8.0, zf = -8.6, zb = 8.6, T = 0.5;
    // floor deck
    k.box(M().hullDark, L, 0.4, 17.2, 0, 1.0, 0, 0, true);
    k.box(M().deck, L - 1, 0.02, 16.2, 0, F + 0.01, 0);
    // walls: outer plating + inner panels, door gaps front and back (7 m wide, 5 m tall)
    const ext = M().hull, inn = M().wall;
    for (const [z, ry] of [[zf, 0], [zb, PI]]) {
      const s = z < 0 ? -1 : 1;
      // left and right of the door, then above it
      for (const [a, b] of [[-hl, -3.5], [3.5, hl]]) {
        const w = b - a, mx = (a + b) / 2;
        k.box(ext, w, C - F, T / 2, mx, (F + C) / 2, z + s * T / 4); k.box(inn, w, C - F, T / 2, mx, (F + C) / 2, z - s * T / 4);
        k.col(w, C - F, T, mx, (F + C) / 2, z);
      }
      k.box(ext, 7, C - 6.2, T / 2, 0, (6.2 + C) / 2, z + s * T / 4); k.box(inn, 7, C - 6.2, T / 2, 0, (6.2 + C) / 2, z - s * T / 4); k.col(7, C - 6.2, T, 0, (6.2 + C) / 2, z);
      // door frame, hazard trim and the open blast door hanging above
      for (const x of [-3.6, 3.6]) k.box(M().steelDark, 0.3, 5.1, T + 0.3, x, F + 2.5, z);
      k.box(M().paintYellow, 7.6, 0.3, T + 0.3, 0, 6.3, z);
      k.box(M().hullDark, 7.2, 0.5, 1.2, 0, 6.8, z + s * 0.9); // rolled-up door housing
      k.box(M().lightAmber, 0.25, 0.25, 0.1, -4.2, 6.0, z + s * 0.32); k.box(M().lightAmber, 0.25, 0.25, 0.1, 4.2, 6.0, z + s * 0.32);
      // boarding steps down to the ground
      for (let i = 0; i < 4; i++) k.box(M().deck, 7, 0.3, 0.6, 0, 0.15 + i * 0.3, z + s * (0.3 + T / 2 + (3 - i) * 0.6), 0, true);
      for (const x of [-3.6, 3.6]) k.box(M().steelDark, 0.15, 1.3, 2.6, x, 0.65, z + s * (T / 2 + 1.3));
    }
    // end walls
    for (const s of [-1, 1]) { k.box(ext, T / 2, C - F, 17.2, s * (hl + T / 4), (F + C) / 2, 0); k.box(inn, T / 2, C - F, 16.2, s * (hl - T / 4), (F + C) / 2, 0); k.col(T, C - F, 17.2, s * hl, (F + C) / 2, 0); }
    // ceiling, light strips, ribs, pipes
    k.box(M().wall, L - 1, 0.2, 16.2, 0, C + 0.1, 0, 0, true);
    for (let x = -22; x <= 22.1; x += 6.5) {
      for (const z of [-4, 4]) k.box(M().lightWarm, 3.2, 0.06, 0.35, x, C - 0.03, z);
      if (Math.abs(x + 3.25) > 4.6) for (const z of [zf + 0.42, zb - 0.42]) k.box(M().steelDark, 0.4, C - F, 0.3, x + 3.25, (F + C) / 2, z);
      k.box(M().steelDark, 0.4, 0.3, 16.2, x + 3.25, C - 0.15, 0);
    }
    for (const z of [-7.2, -6.7]) k.cyl(z < -7 ? M().hullRed : M().steel, 0.12, 0.12, L - 1, 0, C - 0.5, z, 10, 0, PI / 2);
    // painted floor marks inside
    for (let x = -20; x <= 20; x += 10) k.box(M().paintYellow, 0.15, 0.022, 12, x, F + 0.02, 0);
    k.inside(L - 1, C - F, 16.2, 0, (F + C) / 2, 0);
    // roof: chamfered upper hull and a flat top you can walk on
    for (const s of [-1, 1]) {
      const g = new THREE.BoxGeometry(L, 0.5, 3.2); k.geo(M().hull, g, 0, C + 1.1, s * 7.6, s * 0.82);
    }
    k.box(M().hull, L, 0.8, 12.6, 0, C + 2.0, 0, 0, true); k.col(L, 2.4, 16, 0, C + 1.2, 0);
    // non-skid walkway on top
    k.box(M().deck, L - 4, 0.02, 3, 0, C + 2.41, -3.5); for (let x = -24; x < 24; x += 2) k.box(M().paintYellow, 1, 0.025, 0.12, x, C + 2.42, -5.1);
    // command tower
    k.box(M().hullDark, 9, 3.2, 6, 10, C + 4.0, 2.5, 0, true); k.box(M().hull, 7, 2.8, 5, 10.5, C + 7.0, 2.6, 0, true);
    k.box(M().window, 6.6, 0.8, 0.1, 10.5, C + 7.4, 0.05); k.box(M().window, 0.1, 0.8, 4.2, 6.95, C + 7.4, 2.6);
    k.box(M().hullDark, 7.6, 0.25, 5.6, 10.5, C + 8.5, 2.6);
    k.cyl(M().steel, 0.06, 0.08, 6, 12.5, C + 11.6, 3.2, 8); k.cyl(M().steel, 0.04, 0.05, 4, 9, C + 10.6, 4, 8);
    k.box(M().steel, 2.4, 0.08, 0.08, 12.5, C + 13.2, 3.2); k.box(M().lightRed, 0.16, 0.16, 0.16, 12.5, C + 14.7, 3.2);
    k.geo(M().steelDark, new THREE.SphereGeometry(1.1, 18, 8, 0, PI * 2, 0, PI / 2.4), 7.6, C + 8.9, 4.2, -0.4, 0.6);
    // bow: a tapered nose
    const nose = new THREE.BufferGeometry(), nv = [];
    const A = [[hl, 1.0, -8.6], [hl, 1.0, 8.6], [hl, 10.4, -6.3], [hl, 10.4, 6.3], [hl, 8, -8.6], [hl, 8, 8.6]], tip = [hl + 11, 3.2, -2.2], tip2 = [hl + 11, 3.2, 2.2], tipT = [hl + 9, 7.4, 0];
    const tri = (a, b, c) => nv.push(...a, ...b, ...c);
    tri(A[0], tip, A[4]); tri(A[4], tip, tipT); tri(A[4], tipT, A[2]); tri(A[2], tipT, A[3]); tri(A[3], tipT, A[5]); tri(A[5], tipT, tip2); tri(A[5], tip2, A[1]);
    tri(A[0], A[1], tip); tri(tip, A[1], tip2); tri(tip, tip2, tipT);
    nose.setAttribute('position', new THREE.Float32BufferAttribute(nv, 3));
    const nuv = []; for (let i = 0; i < nv.length; i += 3) nuv.push(nv[i + 2] + nv[i] * 0.3, nv[i + 1]); nose.setAttribute('uv', new THREE.Float32BufferAttribute(nuv, 2));
    nose.computeVertexNormals(); k.put(M().hull, nose);
    k.col(8, 6, 12, hl + 4, 5, 0);
    k.box(M().lightGreen, 0.3, 0.3, 0.3, hl + 10.6, 3.6, 2.3); k.box(M().lightRed, 0.3, 0.3, 0.3, hl + 10.6, 3.6, -2.3);
    // stern: engine block with three cold nozzles
    k.box(M().hullDark, 6, 8.4, 15, -hl - 3, 5.0, 0, 0, true);
    for (const [z, y, r] of [[-4.4, 4.2, 2.1], [4.4, 4.2, 2.1], [0, 7.4, 1.6]]) {
      k.cyl(M().nozzle, r, r * 1.25, 3.4, -hl - 7.2, y, z, 24, 0, PI / 2); k.cyl(M().soot, r * 0.86, r * 1.1, 0.2, -hl - 8.85, y, z, 24, 0, PI / 2);
      for (let i = 0; i < 3; i++) k.geo(M().steelDark, new THREE.TorusGeometry(r * (1.04 + i * 0.07), 0.07, 6, 28), -hl - 6 - i * 1.1, y, z, 0, PI / 2);
    }
    k.col(4, 8, 14, -hl - 7.2, 4.5, 0);
    // landing legs
    for (const x of [-18, -8, 8, 18]) for (const s of [-1, 1]) {
      k.box(M().steelDark, 0.7, 1.6, 0.7, x, 0.6, s * 7.2); k.cyl(M().steel, 0.18, 0.18, 1.6, x + 0.6, 0.9, s * 7.6, 10, 0, -0.5);
      k.cyl(M().rubber, 1.0, 1.1, 0.22, x, 0.11, s * 7.4, 18);
    }
    // hull greebles: vents, fuel lines, panels
    const r = Tex.rng(num.length * 7 + 3);
    for (let i = 0; i < 26; i++) { const x = -hl + 2 + r() * (L - 4), s = r() < 0.5 ? -1 : 1, y = F + 0.6 + r() * 5.4; if (Math.abs(x) < 5 || (Math.abs(Math.abs(x) - 14) < 5 && y > 2.8 && y < 6.6)) continue; k.box(r() < 0.5 ? M().hullDark : M().steelDark, 0.6 + r() * 2.2, 0.3 + r() * 0.9, 0.18, x, y, s * (8.6 + 0.3)); }
    for (let i = 0; i < 10; i++) { const x = -hl + 3 + r() * (L - 6); if (x > 4 && x < 16) continue; k.box(M().hullDark, 1 + r() * 3, 0.4 + r() * 0.6, 1 + r() * 2.5, x, C + 2.6, 2 + r() * 3.5, 0, true); }
    // navigation lights
    for (const s of [-1, 1]) { k.box(s < 0 ? M().lightRed : M().lightGreen, 0.3, 0.3, 0.3, hl - 0.5, C + 2.5, s * 6.3); k.box(M().lightAmber, 0.24, 0.24, 0.24, -hl + 0.5, C + 2.5, s * 6.3); }
    return k;
  }

  // ---------- the depot (shop) ----------
  // an open market canopy on steel posts, with display stands under it
  const DEPOT = { R: 15, stands: [] };
  function depot() {
    const k = new Kit(), R = 15;
    k.box(M().concrete, 40, 0.3, 40, 0, 0.15, 0, 0, true);
    for (const s of [-1, 1]) { k.box(M().paintYellow, 40, 0.02, 0.3, 0, 0.31, s * 19.8); k.box(M().paintYellow, 0.3, 0.02, 40, s * 19.8, 0.31, 0); }
    // posts and trusses
    for (const x of [-16, -8, 0, 8, 16]) for (const z of [-16, 16]) { k.box(M().steelDark, 0.5, 9, 0.5, x, 4.8, z, 0, true); }
    for (const z of [-8, 0, 8]) for (const x of [-16, 16]) k.box(M().steelDark, 0.5, 9, 0.5, x, 4.8, z, 0, true);
    for (const z of [-16, -8, 0, 8, 16]) { k.box(M().steel, 32.5, 0.35, 0.3, 0, 9.2, z); for (let x = -15; x < 16; x += 2) k.geo(M().steel, new THREE.BoxGeometry(0.08, 1.1, 0.08), x + 1, 8.6, z, 0, 0, (x / 2) % 2 ? 0.7 : -0.7); k.box(M().steel, 32.5, 0.2, 0.25, 0, 8.05, z); }
    // roof: angled sheets with light panels underneath
    for (const s of [-1, 1]) { k.geo(M().hullSand, new THREE.BoxGeometry(34, 0.25, 18), 0, 9.9, s * 8.4, s * 0.12); }
    k.col(34, 1, 34, 0, 9.9, 0);
    for (let x = -12; x <= 12; x += 8) for (const z of [-12, -4, 4, 12]) k.box(M().lightWarm, 3, 0.06, 0.5, x, 8.9, z);
    // sign
    const sign = Mats.label('SUPPLY DEPOT', 1024, 160, { bg: '#2a2f33', edge: '#d6a028', fg: '#ece6d4' });
    for (const s of [-1, 1]) for (const ax of [0, 1]) { const g = new THREE.PlaneGeometry(14, 2.2); k.geo(sign, g, ax ? s * 17.1 : 0, 11.2, ax ? 0 : s * 17.1, 0, ax ? s * PI / 2 : (s > 0 ? 0 : PI)); }
    for (const s of [-1, 1]) for (const ax of [0, 1]) k.box(M().hullDark, ax ? 0.2 : 14.4, 2.6, ax ? 14.4 : 0.2, ax ? s * 17 : 0, 11.2, ax ? 0 : s * 17);
    // display stands in a ring: 12 numbered pads
    DEPOT.stands = [];
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * PI * 2 + PI / 12, x = Math.cos(a) * 10, z = Math.sin(a) * 10;
      k.cyl(M().steelDark, 1.3, 1.4, 0.4, x, 0.5, z, 24); k.cyl(M().deck, 1.22, 1.22, 0.02, x, 0.71, z, 24);
      k.geo(M().lightCool, new THREE.TorusGeometry(1.32, 0.03, 6, 40), x, 0.69, z, PI / 2);
      k.col(2.4, 0.4, 2.4, x, 0.5, z);
      DEPOT.stands.push({ x, y: 0.72, z, a });
    }
    // central counter
    k.cyl(M().hullDark, 3.2, 3.4, 1.1, 0, 0.85, 0, 32); k.cyl(M().oak, 3.4, 3.4, 0.08, 0, 1.44, 0, 32); k.col(6.6, 1.2, 6.6, 0, 0.9, 0);
    k.box(M().screen, 1.6, 0.9, 0.06, 0, 2.2, -2.5); k.box(M().steelDark, 1.7, 1.0, 0.04, 0, 2.2, -2.47); k.box(M().steelDark, 0.1, 0.8, 0.1, 0, 1.7, -2.4);
    k.inside(0, 0, 0, 0, -99, 0);
    return k;
  }

  // salvage crate: worn locker with a glowing latch
  function salvage() {
    const k = new Kit();
    k.box(M().hullRed, 1.2, 0.7, 0.8, 0, 0.35, 0); k.box(M().steelDark, 1.26, 0.08, 0.86, 0, 0.71, 0); k.box(M().steelDark, 1.26, 0.06, 0.86, 0, 0.03, 0);
    for (const x of [-0.5, 0.5]) k.box(M().steelDark, 0.08, 0.7, 0.84, x, 0.35, 0);
    k.box(M().lightAmber, 0.18, 0.08, 0.03, 0, 0.5, -0.41);
    return k.build();
  }

  // ---------- the ball (players) ----------
  function ballMaterial(c1, c2) {
    const S = 256, cv = document.createElement('canvas'); cv.width = S; cv.height = S / 2; const x = cv.getContext('2d');
    x.fillStyle = c1; x.fillRect(0, 0, S, S / 2); x.fillStyle = c2; x.fillRect(0, S / 4 - 10, S, 20);
    for (let i = 0; i < 4; i++) { x.fillRect(i * S / 4 + S / 8 - 7, 0, 14, S / 2); }
    const r = Tex.rng(c1.length * 13); for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(0,0,0,${r() * 0.12})`; x.fillRect(r() * S, r() * S / 2, 1 + r() * 3, 1); }
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.35, metalness: 0.1 });
  }
  function ball(c1, c2) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 20), ballMaterial(c1, c2)); m.castShadow = true; return m; }

  // ---------- the Space Gulper ----------
  // A long eel-like body (a tube that follows the head), a huge jaw that opens to gulp, glowing freckles.
  function finGeo(L, H) { // a swept fin: lies in x (out from the body) and z (back along it)
    const sh = new THREE.Shape(); sh.moveTo(0, -H * 0.5); sh.bezierCurveTo(L * 0.4, -H * 0.55, L * 0.9, -H * 0.1, L, H * 0.55); sh.bezierCurveTo(L * 0.7, H * 0.35, L * 0.3, H * 0.5, 0, H * 0.5); sh.lineTo(0, -H * 0.5);
    const g = new THREE.ShapeGeometry(sh, 10); g.rotateX(PI / 2); return g;
  }
  function gulper() {
    const N = 46, RAD = 20, segLen = 2.5;
    const group = new THREE.Group();
    const pos = new Float32Array(N * RAD * 3), nor = new Float32Array(N * RAD * 3), uv = new Float32Array(N * RAD * 2), idx = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < RAD; j++) { uv[(i * RAD + j) * 2] = i / (N - 1) * 3; uv[(i * RAD + j) * 2 + 1] = j / (RAD - 1); }
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < RAD - 1; j++) { const a = i * RAD + j, b = a + RAD; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); bg.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); bg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); bg.setIndex(idx);
    const body = new THREE.Mesh(bg, M().gulper); body.frustumCulled = false; body.castShadow = true; group.add(body);
    // thick behind the head, long taper to a whip tail
    const radius = i => { const t = i / (N - 1); return t < 0.1 ? 3.0 + Math.sin(t / 0.1 * PI / 2) * 0.9 : 3.9 * Math.pow(1 - (t - 0.1) / 0.9, 0.9) + 0.18; };
    // ---- head: a long heavy skull, an underslung jaw full of crooked teeth, a glowing throat
    const head = new THREE.Group(); head.scale.setScalar(1.45); group.add(head);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), M().gulper); skull.scale.set(4.4, 2.9, 7.0); skull.position.set(0, 1.1, -1.5); skull.castShadow = true; head.add(skull);
    const brow = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14), M().gulper); brow.scale.set(3.6, 1.4, 4.6); brow.position.set(0, 2.9, -2.4); head.add(brow);
    const throat = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), M().gulperMouth); throat.scale.set(3.3, 1.0, 5.4); throat.position.set(0, 0.25, -3.0); head.add(throat);
    const jawPivot = new THREE.Group(); jawPivot.position.set(0, -0.4, 2.6); head.add(jawPivot);
    const jaw = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16, 0, PI * 2, PI * 0.42, PI * 0.58), M().gulper); jaw.scale.set(4.0, 2.2, 6.8); jaw.position.set(0, 0.7, -3.8); jawPivot.add(jaw);
    const tongue = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10), M().gulperMouth); tongue.scale.set(2.6, 0.5, 4.6); tongue.position.set(0, 0.5, -4.2); jawPivot.add(tongue);
    const tg = new THREE.ConeGeometry(0.2, 1.3, 6), r = Tex.rng(77);
    const upper = new THREE.InstancedMesh(tg, M().tooth, 34), lower = new THREE.InstancedMesh(tg, M().tooth, 30), mm = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < 34; i++) { const a = PI * (0.06 + 0.88 * i / 33), x = Math.cos(a) * 3.9, z = -1.5 - Math.sin(a) * 6.6; e.set(PI + (r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5); q.setFromEuler(e); const s = 0.6 + r() * 0.9; mm.compose(new THREE.Vector3(x, -0.2, z), q, new THREE.Vector3(s, s * (0.8 + r() * 0.7), s)); upper.setMatrixAt(i, mm); }
    for (let i = 0; i < 30; i++) { const a = PI * (0.08 + 0.84 * i / 29), x = Math.cos(a) * 3.6, z = -3.8 - Math.sin(a) * 6.3; e.set((r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5); q.setFromEuler(e); const s = 0.6 + r() * 0.8; mm.compose(new THREE.Vector3(x, 1.1, z), q, new THREE.Vector3(s, s * (0.8 + r() * 0.7), s)); lower.setMatrixAt(i, mm); }
    head.add(upper); jawPivot.add(lower);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.36 - i * 0.05, 10, 8), M().gulperEye); eye.position.set(s * (3.85 - i * 0.12), 2.3 - i * 0.1, -4.6 + i * 0.95); head.add(eye); }
    for (let i = 0; i < 7; i++) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.16, 3.6, 6), M().gulper); f.position.set((i - 3) * 0.8, -0.6, -1.2); f.rotation.x = 0.55 + (i % 2) * 0.2; jawPivot.add(f); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), M().gulperEye); tip.position.set(0, -1.85, 0); f.add(tip); }
    // ---- fins: pairs of swept fins along the flanks, a tall tail paddle
    const fins = [];
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const f = new THREE.Mesh(finGeo(6.5 - i * 1.4, 4.2 - i * 0.8), M().fin); group.add(f); fins.push({ f, at: 7 + i * 10, s, side: true }); }
    for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(finGeo(2.6 - i * 0.3, 2.2 - i * 0.2), M().fin); group.add(f); fins.push({ f, at: 5 + i * 6, s: 1, side: false }); }
    const tail = new THREE.Mesh(finGeo(5.5, 5), M().fin); group.add(tail); fins.push({ f: tail, at: N - 2, s: 1, side: false, tail: true });
    const glow = new THREE.PointLight(0x7fe8ff, 0, 60, 2); head.add(glow); glow.position.set(0, -3, -6);
    const trail = []; for (let i = 0; i < N * 3; i++) trail.push(new THREE.Vector3(0, 300, i * segLen / 3));
    const tmp = new THREE.Vector3(), tan = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(), nrm = new THREE.Vector3(), basis = new THREE.Matrix4(), qf = new THREE.Quaternion(), qz = new THREE.Quaternion(), zAx = new THREE.Vector3(0, 0, 1);
    let wiggle = 0;
    function frame(i) { // tangent (pointing back toward the tail), side, normal at ring i
      const p = trail[i * 3], pn = trail[Math.min(trail.length - 1, i * 3 + 1)];
      tan.subVectors(pn, p); if (tan.lengthSq() < 1e-6) tan.set(0, 0, 1); tan.normalize();
      side.crossVectors(up, tan); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize(); nrm.crossVectors(tan, side).normalize();
      return p;
    }
    function update(hp, dir, open, dt) {
      trail[0].copy(hp);
      for (let i = 1; i < trail.length; i++) { tmp.subVectors(trail[i], trail[i - 1]); const d = tmp.length(), want = segLen / 3; if (d > want) trail[i].copy(trail[i - 1]).addScaledVector(tmp, want / d); }
      wiggle += dt * 3;
      for (let i = 0; i < N; i++) {
        const p = frame(i);
        const rr = radius(i) * (1 + 0.05 * Math.sin(wiggle * 1.5 - i * 0.5)), sway = Math.sin(wiggle - i * 0.35) * Math.min(1, i / 8) * 1.1;
        for (let j = 0; j < RAD; j++) {
          const a = j / (RAD - 1) * PI * 2, nx = Math.sin(a), ny = Math.cos(a), k = (i * RAD + j) * 3, fl = ny < 0 ? 0.8 : 0.92; // flatter belly
          pos[k] = p.x + side.x * (nx * rr + sway) + nrm.x * ny * rr * fl; pos[k + 1] = p.y + side.y * (nx * rr + sway) + nrm.y * ny * rr * fl; pos[k + 2] = p.z + side.z * (nx * rr + sway) + nrm.z * ny * rr * fl;
          nor[k] = side.x * nx + nrm.x * ny; nor[k + 1] = side.y * nx + nrm.y * ny; nor[k + 2] = side.z * nx + nrm.z * ny;
        }
      }
      bg.attributes.position.needsUpdate = true; bg.attributes.normal.needsUpdate = true; bg.computeBoundingSphere();
      head.position.copy(hp); head.lookAt(tmp.copy(hp).sub(dir));
      jawPivot.rotation.x = -open * 0.8; // the lower jaw drops
      for (const F of fins) {
        const p = frame(F.at), rr = radius(F.at), sway = Math.sin(wiggle - F.at * 0.35) * Math.min(1, F.at / 8) * 1.1;
        if (F.side) { // out to the side, swept back, flapping
          tmp.copy(side).multiplyScalar(F.s); basis.makeBasis(tmp, nrm, tan); F.f.position.copy(p).addScaledVector(side, F.s * rr * 0.8 + sway).addScaledVector(nrm, -rr * 0.25);
          qf.setFromRotationMatrix(basis); qz.setFromAxisAngle(zAx, F.s * (0.25 + Math.sin(wiggle * 2.2 + F.at * 0.4) * 0.35)); F.f.quaternion.copy(qf).multiply(qz);
        } else { // up along the back (and the tail paddle)
          basis.makeBasis(nrm, side.clone().negate(), tan); F.f.position.copy(p).addScaledVector(side, sway).addScaledVector(nrm, rr * 0.85);
          if (F.tail) F.f.position.copy(p).addScaledVector(side, sway).addScaledVector(nrm, -1.2);
          qf.setFromRotationMatrix(basis); F.f.quaternion.copy(qf);
          if (F.tail) { qz.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.sin(wiggle * 1.5) * 0.25); F.f.quaternion.multiply(qz); F.f.scale.set(1, 1, 1); }
        }
      }
    }
    return { group, head, update, glow, teleport(p) { for (const t of trail) t.copy(p); } };
  }

  return { FURN, FURN_IDS, EXT, EXT_IDS, CARRIER, DEPOT, carrier, depot, salvage, ball, ballMaterial, gulper,
    furn(id) { const k = new Kit(); FURN[id].b(k); if (!FURN[id].flat) k.col(FURN[id].w, FURN[id].h, FURN[id].d, 0, FURN[id].h / 2, 0); return k; },
    ext(id) { const k = new Kit(); EXT[id].b(k); return k; } };
})();
