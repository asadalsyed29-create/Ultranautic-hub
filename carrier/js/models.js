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
  Object.assign(FURN, FurnMore);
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
    // air curtains: a thin field in each doorway keeps the air in and lets you roll through
    if (!opts.noFront) k.box(M().field, doorW - 0.1, 2.38, 0.02, 0, fl + 1.19, -D / 2 + WALL / 2);
    if (opts.backDoor) k.box(M().field, doorW - 0.1, 2.38, 0.02, 0, fl + 1.19, D / 2 - WALL / 2);
    if (opts.sideDoors) for (const s of [-1, 1]) k.box(M().field, 0.02, 2.38, doorW - 0.1, s * (W / 2 - WALL / 2), fl + 1.19, 0);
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
    longroom: { name: 'Long room', cost: 320, w: 14, d: 6, h: 4.2, desc: 'A long room, 14 metres, with a wide door.', b(k) { room(k, 14, 6, { doorW: 2.2 }); } },
    cabin: { name: 'Pod room', cost: 100, w: 4.5, d: 4.5, h: 4.2, desc: 'A small square pod. Good for a bunk or a bathroom.', b(k) { room(k, 4.5, 4.5); } },
    dome: { name: 'Dome room', cost: 300, w: 9.4, d: 9.4, h: 6.4, desc: 'A round room under a glass dome.', b(k) { domeRoom(k, 4.5, false); } },
    greenhouse: { name: 'Greenhouse', cost: 280, w: 8.2, d: 6.2, h: 5.0, desc: 'Glass walls and roof, with planter rows inside.', b(k) { greenhouse(k, 8, 6); } },
    bigplatform: { name: 'Big platform', cost: 140, w: 12, d: 12, h: 0.3, desc: 'A wide 12 by 12 deck to build on.', b(k) { k.box(M().deck, 12, 0.3, 12, 0, 0.15, 0, 0, true); for (const s of [-1, 1]) { k.box(M().paintYellow, 12, 0.06, 0.1, 0, 0.31, s * 5.95); k.box(M().paintYellow, 0.1, 0.06, 12, s * 5.95, 0.31, 0); } for (let i = -1; i <= 1; i += 2) for (let j = -1; j <= 1; j += 2) k.box(M().lightAmber, 0.16, 0.05, 0.16, i * 5.6, 0.32, j * 5.6); } },
    spiral: { name: 'Spiral stairs', cost: 110, w: 3.4, d: 3.4, h: 4.4, desc: 'Winds up one floor in a small space.', b(k) { spiral(k); } },
    ramp: { name: 'Ramp', cost: 80, w: 2.6, d: 12.4, h: 4.3, desc: 'A smooth slope up one floor.', b(k) { ramp(k); } },
    catwalk: { name: 'Catwalk', cost: 90, w: 2.2, d: 12, h: 4.4, desc: 'A raised bridge between two roofs.', b(k) { raised(k, 2.2, 12, false); } },
    balcony: { name: 'Balcony', cost: 120, w: 6, d: 4, h: 5.3, desc: 'A raised deck with railings, open at the back.', b(k) { raised(k, 6, 4, true); } },
    glasswall: { name: 'Glass wall', cost: 55, w: 6, d: 0.3, h: 3.6, desc: 'A wall made of glass panels.', b(k) { for (let x = -3; x <= 3.01; x += 1.5) k.box(M().steelDark, 0.1, 3.6, 0.16, x, 1.8, 0); k.box(M().steelDark, 6.1, 0.12, 0.2, 0, 3.6, 0); k.box(M().steelDark, 6.1, 0.12, 0.2, 0, 0.06, 0); k.box(M().glass, 6, 3.4, 0.04, 0, 1.8, 0); k.col(6, 3.6, 0.3, 0, 1.8, 0); } },
    doorwall: { name: 'Door wall', cost: 40, w: 6, d: 0.3, h: 3.6, desc: 'A wall with a doorway in the middle.', b(k) { wallRun(k, 6, 0, 0, 3.6, [{ a: -0.85, b: 0.85, h: 2.4 }], [], M().hull, M().hull, 0, 0, 0); k.box(M().field, 1.6, 2.38, 0.02, 0, 1.19, 0); } },
    arch: { name: 'Archway', cost: 60, w: 4.4, d: 0.8, h: 4.2, desc: 'Two pillars and a round arch.', b(k) { for (const s of [-1, 1]) { k.box(M().hull, 0.7, 3.0, 0.7, s * 1.85, 1.5, 0, 0, true); k.box(M().steelDark, 0.8, 0.12, 0.8, s * 1.85, 0.06, 0); } k.geo(M().hull, new THREE.TorusGeometry(1.85, 0.35, 10, 30, PI), 0, 3.0, 0, 0, 0, 0, 1, 1, 1); k.geo(M().lightAmber, new THREE.TorusGeometry(1.5, 0.04, 6, 30, PI), 0, 3.0, -0.36); } },
    pillar: { name: 'Pillar', cost: 25, w: 0.8, d: 0.8, h: 4.2, desc: 'A round column to hold things up.', b(k) { k.cyl(M().hull, 0.3, 0.3, 4.0, 0, 2.0, 0, 20); for (const y of [0.1, 3.95]) k.box(M().steelDark, 0.8, 0.2, 0.8, 0, y, 0); k.cyl(M().paintYellow, 0.31, 0.31, 0.2, 0, 1.2, 0, 20); k.col(0.7, 4.2, 0.7, 0, 2.1, 0); } },
    glassfence: { name: 'Glass railing', cost: 25, w: 4, d: 0.2, h: 1.1, desc: 'A see-through safety railing.', b(k) { for (const x of [-2, 0, 2]) k.box(M().chrome, 0.06, 1.1, 0.06, x, 0.55, 0); k.box(M().glass, 4, 0.95, 0.03, 0, 0.55, 0); k.box(M().chrome, 4.06, 0.06, 0.08, 0, 1.08, 0); k.col(4, 1.1, 0.2, 0, 0.55, 0); } },
    solar: { name: 'Solar array', cost: 90, w: 4.4, d: 2.6, h: 2.6, desc: 'Tilted solar panels on a frame.', b(k) { for (const x of [-1.6, 1.6]) { k.box(M().steelDark, 0.12, 1.4, 0.12, x, 0.7, 0.6); k.box(M().steelDark, 0.12, 0.6, 0.12, x, 0.3, -0.6); } k.geo(M().solar, new THREE.BoxGeometry(4.2, 0.06, 2.3), 0, 1.15, 0, -0.45, 0, 0); k.geo(M().steelDark, new THREE.BoxGeometry(4.3, 0.1, 0.1), 0, 1.4, 0.55, -0.45); k.col(4.2, 1.6, 2.2, 0, 0.8, 0); } },
    antenna: { name: 'Antenna mast', cost: 70, w: 1.6, d: 1.6, h: 10.5, desc: 'A tall lattice mast with a red light.', b(k) { k.box(M().steelDark, 1.6, 0.2, 1.6, 0, 0.1, 0); for (const x of [-0.4, 0.4]) for (const z of [-0.4, 0.4]) k.cyl(M().steel, 0.05, 0.05, 9.8, x * (1 - 0.0), 5.0, z, 6); for (let y = 0.6; y < 10; y += 1.0) for (let i = 0; i < 4; i++) k.geo(M().steel, new THREE.BoxGeometry(0.04, 1.25, 0.04), Math.sin(i * PI / 2) * 0.4, y + 0.5, Math.cos(i * PI / 2) * 0.4, 0, i * PI / 2, 0.7); for (const y of [7, 8.5]) k.box(M().steel, 2.4, 0.05, 0.05, 0, y, 0); k.box(M().lightRed, 0.3, 0.3, 0.3, 0, 10.1, 0); k.col(1.0, 10, 1.0, 0, 5, 0); } },
    dish: { name: 'Radar dish', cost: 120, w: 3.6, d: 3.6, h: 4.2, desc: 'A big dish on a turning base.', b(k) { k.cyl(M().hullDark, 0.9, 1.1, 0.5, 0, 0.25, 0, 24); k.cyl(M().steel, 0.3, 0.4, 1.6, 0, 1.3, 0, 16); k.geo(M().paintWhite, new THREE.SphereGeometry(1.8, 32, 10, 0, PI * 2, 0, PI / 3.2), 0, 2.6, -0.1, -2.2, 0, 0); k.geo(M().steelDark, new THREE.CylinderGeometry(0.03, 0.03, 1.6, 6), 0, 3.0, -0.9, -0.95, 0, 0); k.sphere(M().steelDark, 0.12, 0, 3.4, -1.5); k.col(2.0, 2.0, 2.0, 0, 1.0, 0); } },
    hangar: { name: 'Hangar bay', cost: 450, w: 14.4, d: 12.4, h: 7.0, desc: 'A huge open-front shed with a roof you can walk on.', b(k) { hangar(k, 14, 12); } },
    obsdome: { name: 'Observation dome', cost: 380, w: 9.4, d: 9.4, h: 6.4, desc: 'All glass, for watching the stars and the giant planet.', b(k) { domeRoom(k, 4.5, true); } },
    beacon: { name: 'Beacon', cost: 40, w: 0.8, d: 0.8, h: 3.4, desc: 'A pole with a bright green light on top.', b(k) { k.cyl(M().steelDark, 0.35, 0.4, 0.2, 0, 0.1, 0, 16); k.cyl(M().steel, 0.06, 0.08, 3.0, 0, 1.6, 0, 10); k.sphere(M().lightGreen, 0.2, 0, 3.2, 0); k.geo(M().steelDark, new THREE.TorusGeometry(0.22, 0.03, 6, 20), 0, 3.2, 0, PI / 2); k.col(0.4, 3.3, 0.4, 0, 1.65, 0); } },
    tanktower: { name: 'Tank tower', cost: 160, w: 4, d: 2.4, h: 6.2, desc: 'Two big tanks up on legs.', b(k) { for (const x of [-1, 1]) { k.cyl(M().paintWhite, 0.95, 0.95, 3.0, x, 4.0, 0, 24); k.sphere(M().paintWhite, 0.95, x, 5.5, 0, 1, 0.4, 1, 20); k.sphere(M().paintWhite, 0.95, x, 2.5, 0, 1, 0.4, 1, 20); k.box(M().lightCool, 0.05, 2.0, 0.02, x, 4.0, -0.96); } for (const x of [-1.8, 1.8]) for (const z of [-0.9, 0.9]) k.box(M().steelDark, 0.16, 2.4, 0.16, x, 1.2, z); k.box(M().steelDark, 3.8, 0.2, 2.0, 0, 2.3, 0); k.cyl(M().steel, 0.1, 0.1, 2.0, 0, 4.4, 0, 8, 0, PI / 2); k.col(4, 6.2, 2.2, 0, 3.1, 0); } },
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

  // a round room: wall ring with a door at the front (-z) under a dome. glass = an all-glass observation dome
  function domeRoom(k, R, glass) {
    const fl = 0.25, WH = glass ? 1.0 : 3.0, N = 24, segW = 2 * PI * R / N + 0.05;
    k.cyl(M().hullDark, R + 0.3, R + 0.4, fl, 0, fl / 2, 0, 40); k.cols.push({ x: 0, y: fl / 2, z: 0, hx: R, hy: fl / 2, hz: R, r: 0 }, { x: 0, y: fl / 2, z: 0, hx: R, hy: fl / 2, hz: R, r: PI / 4 });
    const fg = new THREE.CircleGeometry(R, 40); { const uv = fg.attributes.uv, ps = fg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i), ps.getY(i)); } k.geo(M().floorTile, fg, 0, fl + 0.01, 0, -PI / 2);
    for (let i = 0; i < N; i++) {
      const a = (i + 0.5) / N * PI * 2, x = Math.sin(a) * R, z = Math.cos(a) * R, door = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > PI - 0.25;
      if (door) { k.box(M().paintYellow, segW, 0.12, 0.4, x, fl + 2.45, z, a); k.box(M().field, segW, 2.4, 0.02, x, fl + 1.2, z, a); if (!glass) k.box(M().hull, segW, WH - 2.5, 0.4, x, fl + 2.5 + (WH - 2.5) / 2, z, a); continue; }
      k.box(glass ? M().steelDark : M().hull, segW, WH, 0.4, x, fl + WH / 2, z, a); k.col(segW, 2.6, 0.4, x, fl + 1.3, z, a);
      if (glass) k.box(M().glass, segW, 1.6, 0.04, x, fl + WH + 0.8, z, a);
      if (i % 3 === 0) k.box(M().steelDark, 0.16, glass ? 2.6 : WH, 0.45, x, fl + (glass ? 2.6 : WH) / 2, z, a);
    }
    const top = fl + (glass ? 2.6 : WH);
    k.geo(M().glass, new THREE.SphereGeometry(R + 0.1, 40, 14, 0, PI * 2, 0, PI / 2), 0, top, 0, 0, 0, 0, 1, 0.75, 1);
    for (let i = 0; i < 8; i++) k.geo(M().steelDark, new THREE.TorusGeometry(R + 0.12, 0.06, 5, 30, PI / 2), 0, top, 0, 0, i * PI / 4, 0, 1, 0.75, 1);
    k.geo(M().steelDark, new THREE.TorusGeometry(R + 0.15, 0.1, 6, 48), 0, top, 0, PI / 2);
    k.cyl(M().lightCool, 0.5, 0.5, 0.06, 0, top + R * 0.73, 0, 20);
    if (!glass) k.box(M().lightAmber, 0.14, 0.14, 0.06, 0, fl + 2.7, -R - 0.25);
    for (let i = 0; i < 4; i++) k.inside(R * 1.4, top + R * 0.6, R * 1.4, 0, (top + R * 0.6) / 2, 0, i * PI / 8);
  }
  function greenhouse(k, W, D) {
    const fl = 0.25, H = 3.2;
    k.box(M().deck, W, fl, D, 0, fl / 2, 0, 0, true);
    const side = (len, cx, cz, ry, door) => {
      const c = Math.cos(ry), sn = Math.sin(ry), P = x => [cx + x * c, cz - x * sn];
      for (let x = -len / 2; x <= len / 2 + 0.01; x += len / Math.round(len / 1.6)) { const [px, pz] = P(x); k.box(M().paintWhite, 0.1, H, 0.1, px, fl + H / 2, pz, ry); }
      const segs = door ? [[-len / 2, -0.85], [0.85, len / 2]] : [[-len / 2, len / 2]];
      for (const [a, b] of segs) { const [px, pz] = P((a + b) / 2); k.box(M().glass, b - a, H, 0.04, px, fl + H / 2, pz, ry); k.col(b - a, H, 0.25, px, fl + H / 2, pz, ry); k.box(M().paintWhite, b - a, 0.08, 0.12, px, fl + 0.04, pz, ry); }
      if (door) { const [px, pz] = P(0); k.box(M().glass, 1.7, H - 2.4, 0.04, px, fl + 2.4 + (H - 2.4) / 2, pz, ry); k.box(M().paintYellow, 1.8, 0.1, 0.14, px, fl + 2.42, pz, ry); k.box(M().field, 1.6, 2.38, 0.02, px, fl + 1.2, pz, ry); }
      const [mx, mz] = P(0); k.box(M().paintWhite, len, 0.1, 0.12, mx, fl + H, mz, ry);
    };
    side(W, 0, -D / 2, 0, true); side(W, 0, D / 2, PI, false); side(D, -W / 2, 0, -PI / 2, false); side(D, W / 2, 0, PI / 2, false);
    const rise = 1.5, half = Math.hypot(D / 2, rise), ang = Math.atan2(rise, D / 2);
    for (const s of [-1, 1]) { k.geo(M().glass, new THREE.BoxGeometry(W, 0.04, half), 0, fl + H + rise / 2, s * D / 4, s * ang, 0, 0); for (let x = -W / 2; x <= W / 2 + 0.01; x += W / 5) k.geo(M().paintWhite, new THREE.BoxGeometry(0.08, 0.08, half), x, fl + H + rise / 2, s * D / 4, s * ang, 0, 0); }
    k.box(M().paintWhite, W, 0.12, 0.12, 0, fl + H + rise, 0);
    for (const x of [-W / 2 + 0.9, W / 2 - 0.9]) { k.box(M().pine, 1.0, 0.6, D - 2.2, x, fl + 0.3, 0.4, 0, true); k.box(M().soil, 0.9, 0.02, D - 2.3, x, fl + 0.61, 0.4); const r = Tex.rng(x > 0 ? 3 : 4); for (let i = 0; i < 18; i++) { const g = new THREE.ConeGeometry(0.1 + r() * 0.06, 0.3 + r() * 0.3, 6); g.translate(0, 0.2, 0); k.geo(i % 2 ? M().leaf : M().leafDark, g, x + (r() - 0.5) * 0.6, fl + 0.62, -D / 2 + 1.5 + r() * (D - 2.4)); } }
    k.box(M().lightCool, W - 1, 0.04, 0.2, 0, fl + H - 0.1, 0);
    k.inside(W - 0.4, H + rise, D - 0.4, 0, fl + (H + rise) / 2, 0);
  }
  function spiral(k) {
    const n = 16, rise = 0.275, R = 1.6;
    k.cyl(M().steelDark, 0.14, 0.14, n * rise + 1.2, 0, (n * rise + 1.2) / 2, 0, 12);
    for (let i = 0; i < n; i++) { const a = i / n * PI * 1.75, y = (i + 1) * rise, rm = 0.95; const x = Math.sin(a) * rm, z = Math.cos(a) * rm;
      k.box(M().deck, 0.7, 0.08, 1.4, x, y - 0.04, z, a + PI / 2); k.box(M().paintYellow, 0.06, 0.02, 1.3, x - Math.cos(a) * 0.32, y + 0.002, z + Math.sin(a) * 0.32, a + PI / 2);
      k.col(0.9, rise, 1.5, x, y - rise / 2, z, a + PI / 2);
      k.box(M().steel, 0.05, 1.05, 0.05, Math.sin(a) * R, y + 0.5, Math.cos(a) * R); }
    const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * PI * 1.75; pts.push(new THREE.Vector3(Math.sin(a) * R, (t * n + 1) * rise + 1.0, Math.cos(a) * R)); }
    k.geo(M().steel, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.035, 6), 0, 0, 0);
    for (let i = 0; i < 24; i++) { const a = (i + 0.5) / 24 * PI * 1.75; k.col(0.45, 1.3, 0.12, Math.sin(a) * (R + 0.05), (i / 24 * n + 1) * rise + 0.55, Math.cos(a) * (R + 0.05), a + PI / 2); }
    const top = n * rise; k.box(M().deck, 1.6, 0.12, 1.2, -0.9, top - 0.06, 0.0, 0, true); // landing toward -x at the top
  }
  function ramp(k) {
    const L = 12, H = 4.3, W = 2.4, ang = Math.atan2(H, L), len = Math.hypot(H, L);
    k.geo(M().deck, new THREE.BoxGeometry(W, 0.12, len), 0, H / 2 - 0.06, 0, -ang, 0, 0);
    for (let i = 0; i < 43; i++) { const t = (i + 1) / 43, z = -L / 2 + t * L; k.col(W, 0.1, L / 43, 0, t * H - 0.05, z - L / 86); }
    for (const s of [-1, 1]) { k.geo(M().steelDark, new THREE.BoxGeometry(0.1, 0.4, len), s * (W / 2 + 0.05), H / 2 - 0.1, 0, -ang, 0, 0); k.geo(M().paintYellow, new THREE.BoxGeometry(0.06, 0.06, len), s * (W / 2 + 0.05), H / 2 + 1.0, 0, -ang, 0, 0); for (let i = 0; i <= 6; i++) { const z = -L / 2 + L * i / 6, y = H * i / 6; k.box(M().steel, 0.05, 1.05, 0.05, s * (W / 2 + 0.05), y + 0.5, z); } k.col(0.12, 1.4, L, s * (W / 2 + 0.06), H / 2 + 0.4, 0); }
    for (let i = 1; i <= 3; i++) for (const s of [-1, 1]) { const z = -L / 2 + L * i / 4, y = H * i / 4; k.box(M().steelDark, 0.14, y, 0.14, s * (W / 2 - 0.1), y / 2, z); }
    k.box(M().deck, W, 0.12, 1.0, 0, H - 0.06, L / 2 + 0.5, 0, true);
  }
  function raised(k, W, D, rails) {
    const H = 4.2; k.box(M().deck, W, 0.2, D, 0, H - 0.1, 0, 0, true);
    for (const x of [-W / 2 + 0.15, W / 2 - 0.15]) for (const z of [-D / 2 + 0.15, D / 2 - 0.15]) { k.box(M().steelDark, 0.18, H - 0.2, 0.18, x, (H - 0.2) / 2, z); k.geo(M().steel, new THREE.BoxGeometry(0.06, 1.4, 0.06), x, 1.4, z + (z < 0 ? 0.4 : -0.4), z < 0 ? -0.6 : 0.6, 0, 0); }
    const rail = (len, x, z, ry) => { k.box(M().paintYellow, len, 0.07, 0.07, x, H + 1.0, z, ry); for (let t = -len / 2; t <= len / 2 + 0.01; t += len / Math.max(1, Math.round(len / 1.2))) k.box(M().steel, 0.05, 1.0, 0.05, x + Math.cos(ry) * t, H + 0.5, z - Math.sin(ry) * t); k.col(len, 1.1, 0.12, x, H + 0.55, z, ry); };
    for (const s of [-1, 1]) rail(D, s * (W / 2 - 0.04), 0, PI / 2);
    if (rails) rail(W, 0, -D / 2 + 0.04, 0);
    for (let z = -D / 2 + 1; z < D / 2; z += 3) k.box(M().lightAmber, 0.14, 0.04, 0.14, 0, H + 0.01, z);
  }
  function hangar(k, W, D) {
    const H = 6.4, fl = 0.25; k.box(M().pad, W, fl, D, 0, fl / 2, 0, 0, true);
    for (let x = -W / 2 + 2; x < W / 2 - 1; x += 4) k.box(M().paintYellow, 0.12, 0.02, D - 1, x, fl + 0.005, 0);
    wallRun(k, W, 0, fl, H, [], [], M().hullDark, M().wall, PI, 0, D / 2 - WALL / 2);
    for (const s of [-1, 1]) wallRun(k, D - WALL * 2, 0, fl, H, [{ a: 1.5, b: 3.1, h: 2.4 }], [{ a: -3.5, b: -1.5, y0: 2.6, y1: 4.2 }], M().hullDark, M().wall, s * PI / 2, s * (W / 2 - WALL / 2), 0);
    k.box(M().hullDark, W + 0.4, 0.4, D + 0.2, 0, fl + H + 0.2, 0, 0, true);
    for (let x = -W / 2; x <= W / 2 + 0.01; x += W / 4) k.box(M().steelDark, 0.4, 0.6, D, x, fl + H - 0.3, 0);
    k.box(M().paintYellow, W, 0.5, 0.3, 0, fl + H - 0.25, -D / 2);
    for (let i = 0; i < 4; i++) k.box(M().lightWarm, 2.4, 0.05, 0.4, -W / 2 + W * (i + 0.5) / 4, fl + H - 0.62, 0);
    for (let i = 0; i < 6; i++) { const x = -W / 2 + 0.5 + i * ((W - 1) / 5); k.box(i % 2 ? M().paintYellow : M().black, (W - 1) / 5 / 2, 0.04, 0.4, x, fl + 0.02, -D / 2 + 0.3); }
    k.box(M().lightRed, 0.2, 0.2, 0.2, -W / 2 + 0.3, fl + H + 0.5, -D / 2 + 0.3); k.box(M().lightRed, 0.2, 0.2, 0.2, W / 2 - 0.3, fl + H + 0.5, -D / 2 + 0.3);
  }
  const EXT_IDS = Object.keys(EXT);

  // ---------- airlocks ----------
  // A chamber that sticks out of a wall. Local frame: x across, z outward from the wall face (z = 0), floor at F.
  // The doors are separate moving parts (made in the game); the chamber's spec is kept on the kit as k.locks.
  function airlockShell(k, o) {
    const c = Math.cos(o.ry), s = Math.sin(o.ry), P = (lx, lz) => [o.ox + lx * c + lz * s, o.oz - lx * s + lz * c];
    const B = (mat, w, h, d, lx, y, lz, col) => { const [x, z] = P(lx, lz); return k.box(mat, w, h, d, x, y, z, o.ry, col); };
    const { F, L, W, H } = o, T = 0.4, top = F + H;
    B(M().hullDark, W + T * 2, 0.5, L + T, 0, F - 0.25, L / 2 + T / 2, true); // floor
    B(M().deck, W, 0.02, L, 0, F + 0.01, L / 2);
    for (const x of [-W / 2 + 0.25, W / 2 - 0.25]) B(M().paintYellow, 0.18, 0.025, L - 0.2, x, F + 0.02, L / 2);
    B(M().hull, W + T * 2, T, L + T, 0, top + T / 2, L / 2 + T / 2, true); // roof
    B(M().wall, W, 0.02, L, 0, top - 0.01, L / 2);
    for (const lz of [L * 0.3, L * 0.7]) B(M().lightCool, W * 0.5, 0.04, 0.2, 0, top - 0.04, lz);
    for (const sx of [-1, 1]) { // side walls with ribs
      B(M().hull, T / 2, H, L + T, sx * (W / 2 + T * 0.75), F + H / 2, L / 2 + T / 2); B(M().wall, T / 2, H, L, sx * (W / 2 + T * 0.25), F + H / 2, L / 2);
      k.col(T, H, L + T, ...(() => { const [x, z] = P(sx * (W / 2 + T / 2), L / 2 + T / 2); return [x, F + H / 2, z, o.ry]; })());
      for (const lz of [0.4, L / 2, L - 0.4]) B(M().steelDark, 0.12, H, 0.3, sx * (W / 2 - 0.06), F + H / 2, lz);
      B(M().steelDark, 0.06, 0.06, L - 0.6, sx * (W / 2 - 0.1), F + 1.0, L / 2); // hand rail
      B(M().screen, 0.04, 0.5, 0.7, sx * (W / 2 - 0.05), F + 1.5, L - 0.9);
    }
    // outer wall with the outer door opening
    const ow = o.ow, oh = o.oh, zo = L + T / 2;
    for (const sx of [-1, 1]) { const w = (W + T * 2 - ow) / 2, x = sx * (ow / 2 + w / 2); B(M().hull, w, H, T, x, F + H / 2, zo, true); B(M().steelDark, 0.2, oh, T + 0.1, sx * (ow / 2 + 0.1), F + oh / 2, zo); }
    B(M().hull, ow, H - oh, T, 0, F + oh + (H - oh) / 2, zo, true);
    B(M().paintYellow, ow + 0.4, 0.16, T + 0.1, 0, F + oh + 0.08, zo);
    // hazard chevrons on the outside face
    for (let i = 0; i < 6; i++) B(i % 2 ? M().paintYellow : M().steelDark, (W + T * 2 - ow) / 2 / 6, 0.3, 0.04, -(ow / 2 + 0.2 + (i + 0.5) * (W + T * 2 - ow) / 2 / 6 * 0.9), F + 0.15, zo + T / 2 + 0.02);
    for (let i = 0; i < 6; i++) B(i % 2 ? M().paintYellow : M().steelDark, (W + T * 2 - ow) / 2 / 6, 0.3, 0.04, (ow / 2 + 0.2 + (i + 0.5) * (W + T * 2 - ow) / 2 / 6 * 0.9), F + 0.15, zo + T / 2 + 0.02);
    // grab bars and a floodlight outside
    for (const sx of [-1, 1]) { B(M().steel, 0.07, 1.6, 0.07, sx * (ow / 2 + 0.55), F + 1.6, zo + T / 2 + 0.2); B(M().steel, 0.07, 0.07, 0.2, sx * (ow / 2 + 0.55), F + 0.85, zo + T / 2 + 0.1); B(M().steel, 0.07, 0.07, 0.2, sx * (ow / 2 + 0.55), F + 2.35, zo + T / 2 + 0.1); }
    B(M().steelDark, 0.8, 0.25, 0.4, 0, top + 0.1, zo + T / 2 + 0.2); B(M().lightCool, 0.6, 0.04, 0.2, 0, top - 0.04, zo + T / 2 + 0.25);
    if (o.front) { // the front door: a lit frame, a canopy and a step out onto the deck
      for (const sx of [-1, 1]) B(M().lightWarm, 0.08, oh + 0.3, 0.06, sx * (ow / 2 + 0.3), F + (oh + 0.3) / 2, zo + T / 2 + 0.04);
      B(M().lightWarm, ow + 0.68, 0.08, 0.06, 0, F + oh + 0.3, zo + T / 2 + 0.04);
      B(M().hullDark, ow + 2.4, 0.22, 1.8, 0, F + oh + 0.75, zo + T / 2 + 0.9); B(M().lightWarm, ow + 1.6, 0.04, 0.3, 0, F + oh + 0.63, zo + T / 2 + 1.2);
      B(M().deck, ow + 1.6, F, 2.2, 0, F / 2, zo + T / 2 + 1.1, true); B(M().paintYellow, ow + 1.6, 0.02, 0.12, 0, F + 0.01, zo + T / 2 + 2.15);
    }
    (k.locks || (k.locks = [])).push(Object.assign({}, o, { T }));
  }
  // one leaf of a sliding pressure door: plated, a small window, a hazard edge. Origin at its bottom centre.
  function doorLeaf(w, h) {
    const k = new Kit();
    k.box(M().hullDark, w, h, 0.14, 0, h / 2, 0); k.box(M().steelDark, w - 0.2, h - 0.2, 0.18, 0, h / 2, 0);
    k.box(M().paintYellow, 0.1, h, 0.2, w / 2 - 0.05, h / 2, 0);
    for (let y = 0.4; y < h - 0.2; y += 0.6) k.box(M().steel, w * 0.6, 0.05, 0.2, -0.1, y, 0);
    if (h > 2.5) k.box(M().glass, Math.min(0.6, w * 0.3), 0.5, 0.2, -0.1, h * 0.68, 0);
    return k.build();
  }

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
      k.box(M().lightAmber, 0.25, 0.25, 0.1, -4.2, 6.0, z + s * 0.32); k.box(M().lightAmber, 0.25, 0.25, 0.1, 4.2, 6.0, z + s * 0.32);
      // an airlock chamber outside the door
      airlockShell(k, { ox: 0, oz: z + s * T / 2, ry: s > 0 ? 0 : PI, F, L: 5.0, W: 7.8, H: 5.4, ow: 4.0, oh: 3.6, iw: 7, ih: 5, front: s < 0 });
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

  // ---------- the supply station (the shop) ----------
  // A very tall round tower floating at the middle of the ring: 23 decks stacked up, a glass elevator in the middle.
  // Furniture decks sell their section's things (free, restocked every day), extension decks sell building parts
  // for coins, the top is a glass observation deck. The bottom deck (the lobby, floor at y = 0) has an airlock
  // facing every plot and a walkway truss out to each plot deck. Deck d's floor is at y = d * DH.
  // The station is built as a shell (walls, floors, lights: always drawn) plus one kit per deck for what's inside
  // (stands, displays, signs), which the game only draws for the deck you are near.
  // Listed bottom to top. The lobby (floor at y = 0) is BASE decks up from the bottom; lower decks go below it.
  // show: room name for a showroom deck (furnished rooms on a marked path); market: small things on shelves
  const STATION = { R: 20, W2: 30, D2: 20, DH: 7, SHAFT: 2.75, DOOR: 0, SECTIONS: [
    { name: 'Lower observation deck', color: 0x9ec6dc, bottom: true },
    { name: 'Hydroponics', color: 0x50b060, show: 'Grow room', items: ['planter', 'hedge', 'flowerbed', 'palm', 'tree', 'cactus', 'bonsai', 'plant', 'fountain', 'tank', 'pump', 'lantern', 'bed', 'aquarium', 'vase', 'statue', 'bench', 'toolchest', 'rack', 'barrel', 'stool', 'lamp', 'scrubber', 'console'] },
    { name: 'Engineering', color: 0xe07a30, show: 'Engine room', items: ['reactor', 'battery', 'scrubber', 'pump', 'generator', 'serverrack', 'welder', 'robotarm', 'toolchest', 'console', 'rack', 'barrel', 'tank', 'crate', 'pallet', 'locker', 'heater', 'suitstand', 'holotable', 'printer3d', 'stool', 'desk', 'officechair', 'whiteboard', 'filing'] },
    { name: 'Cargo hold', color: 0x9a8a70, show: 'Cargo bay', items: ['crate', 'pallet', 'barrel', 'rack', 'tank', 'locker', 'toolchest', 'generator', 'cabinet', 'shelf', 'filing', 'welder', 'suitstand', 'battery', 'scrubber', 'pump', 'robotarm', 'console', 'heater', 'stool', 'bench', 'lamp'] },
    { name: 'Market hall: storage', color: 0x9a8a70, market: ['crate', 'barrel', 'cabinet', 'shelf', 'filing', 'locker', 'pallet', 'toolchest', 'nightstand', 'dresser', 'wardrobe', 'bookcase', 'rack', 'suitstand', 'tank', 'battery', 'heater', 'generator', 'serverrack', 'printer3d', 'stool', 'chair', 'desk'] },
    { name: 'Market hall: kitchen', color: 0x7ab070, market: ['microwave', 'coffee', 'stool', 'chair', 'barstool', 'sink', 'stove', 'fridge', 'dishwasher', 'table', 'roundtable', 'counter', 'island', 'bar', 'booth', 'cabinet', 'plant', 'vase', 'clock', 'painting', 'rug', 'lamp', 'shelf', 'washer', 'basin'] },
    { name: 'Market hall: decor and plants', color: 0xc07090, market: ['plant', 'bonsai', 'cactus', 'vase', 'statue', 'painting', 'aquarium', 'rug', 'palm', 'mirror', 'clock', 'globe', 'tree', 'hedge', 'flowerbed', 'fountain', 'lantern', 'arclamp', 'lavalamp', 'neonsign', 'lamp', 'guitar', 'dartboard'] },
    { name: 'Market hall: lights', color: 0xe0c060, market: ['lamp', 'arclamp', 'lantern', 'neonsign', 'spotlight', 'lavalamp', 'heater', 'clock', 'nightstand', 'jukebox', 'mirror', 'vase', 'console', 'tv', 'aquarium', 'globe', 'plant', 'painting', 'statue'] },
    { name: 'Restaurant', color: 0xb07848, restaurant: true },
    { name: 'Lobby', color: 0xd6a028, lobby: true },
    { name: 'Bedrooms', color: 0x6a8cc8, show: 'Bedroom', items: ['bed', 'double', 'wardrobe', 'nightstand', 'dresser', 'vanity', 'bunk', 'crib', 'rug', 'lamp', 'mirror', 'plant', 'bookcase', 'desk', 'chair', 'armchair', 'readchair', 'beanbag', 'tv', 'arclamp', 'lavalamp', 'vase', 'painting', 'clock', 'globe', 'shelf', 'heater'] },
    { name: 'Kids and teens', color: 0xe0a040, show: 'Kids room', items: ['bunk', 'beanbag', 'arcade', 'lavalamp', 'globe', 'crib', 'foosball', 'neonsign', 'desk', 'chair', 'bookcase', 'rug', 'bed', 'nightstand', 'wardrobe', 'dresser', 'lamp', 'plant', 'armchair', 'tv', 'cardtable', 'dartboard', 'jukebox', 'shelf', 'basin'] },
    { name: 'Bathrooms', color: 0x58a8b8, show: 'Bathroom', items: ['bathtub', 'shower', 'toilet', 'basin', 'washer', 'mirror', 'cabinet', 'plant', 'vase', 'heater', 'shelf', 'rug', 'locker', 'stool', 'bonsai', 'lantern', 'lamp', 'dresser', 'tree', 'yogamat'] },
    { name: 'Living rooms', color: 0xc8785a, show: 'Living room', items: ['couch', 'sofa', 'armchair', 'recliner', 'coffeetable', 'tv', 'sideboard', 'fireplace', 'rug', 'arclamp', 'bookcase', 'plant', 'aquarium', 'clock', 'statue', 'painting', 'globe', 'piano', 'lamp', 'vase', 'tree', 'bonsai', 'readchair', 'beanbag', 'lavalamp'] },
    { name: 'Home theatre', color: 0x8a50b0, show: 'Media room', items: ['sofa', 'tv', 'recliner', 'spotlight', 'jukebox', 'beanbag', 'rug', 'sideboard', 'couch', 'armchair', 'coffeetable', 'neonsign', 'arcade', 'pooltable', 'lavalamp', 'aquarium', 'lamp', 'plant', 'tree', 'cardtable', 'barstool', 'bar', 'fridge', 'vase'] },
    { name: 'Lounge and games', color: 0xb060c0, show: 'Games room', items: ['pooltable', 'arcade', 'foosball', 'cardtable', 'dartboard', 'jukebox', 'beanbag', 'neonsign', 'barstool', 'lavalamp', 'couch', 'bar', 'tv', 'sofa', 'armchair', 'coffeetable', 'fridge', 'rug', 'plant', 'tree', 'clock', 'statue', 'drums', 'guitar'] },
    { name: 'Kitchens', color: 0x7ab070, show: 'Kitchen', items: ['island', 'counter', 'sink', 'fridge', 'stove', 'microwave', 'coffee', 'dishwasher', 'barstool', 'cabinet', 'plant', 'rug', 'table', 'roundtable', 'chair', 'stool', 'booth', 'bar', 'sideboard', 'vase', 'lamp', 'tree', 'lantern', 'washer'] },
    { name: 'Dining', color: 0xc89a50, show: 'Dining room', items: ['table', 'roundtable', 'sideboard', 'booth', 'chair', 'stool', 'barstool', 'bar', 'vase', 'painting', 'lamp', 'rug', 'counter', 'sink', 'island', 'fridge', 'stove', 'microwave', 'coffee', 'dishwasher', 'cabinet', 'plant', 'tree', 'clock', 'statue', 'fireplace', 'aquarium'] },
    { name: 'Offices', color: 0x8090a0, show: 'Office', items: ['bigdesk', 'desk', 'filing', 'whiteboard', 'officechair', 'console', 'bookcase', 'shelf', 'printer3d', 'plant', 'coffee', 'serverrack', 'cabinet', 'lamp', 'arclamp', 'chair', 'tv', 'sideboard', 'clock', 'globe', 'tree', 'vase', 'painting', 'holotable', 'couch', 'armchair'] },
    { name: 'Library and music', color: 0xa07850, show: 'Study', items: ['piano', 'bookcase', 'readchair', 'drums', 'guitar', 'globe', 'lamp', 'rug', 'shelf', 'clock', 'arclamp', 'armchair', 'desk', 'chair', 'officechair', 'coffeetable', 'couch', 'sofa', 'fireplace', 'sideboard', 'plant', 'tree', 'statue', 'vase', 'painting', 'lavalamp'] },
    { name: 'Fitness', color: 0xd06050, show: 'Home gym', items: ['treadmill', 'weights', 'exbike', 'punchbag', 'yogamat', 'locker', 'mirror', 'plant', 'bench', 'tank', 'shower', 'stool', 'basin', 'toilet', 'washer', 'fridge', 'tv', 'spotlight', 'clock', 'bonsai', 'palm'] },
    { name: 'Spa and pool', color: 0x58b8c8, show: 'Spa', items: ['bathtub', 'shower', 'fountain', 'bonsai', 'yogamat', 'plant', 'mirror', 'vase', 'basin', 'palm', 'lantern', 'beanbag', 'toilet', 'washer', 'cabinet', 'shelf', 'heater', 'tree', 'flowerbed', 'hedge', 'statue', 'aquarium', 'lamp', 'rug', 'armchair'] },
    { name: 'Workshop', color: 0xc8a050, show: 'Workshop', items: ['bench', 'toolchest', 'welder', 'rack', 'crate', 'barrel', 'desk', 'printer3d', 'robotarm', 'generator', 'locker', 'stool', 'shelf', 'cabinet', 'filing', 'tank', 'pump', 'battery', 'console', 'suitstand', 'heater', 'lamp', 'pallet'] },
    { name: 'Power and life support', color: 0xe08a30, show: 'Plant room', items: ['generator', 'battery', 'scrubber', 'reactor', 'pump', 'tank', 'heater', 'barrel', 'console', 'serverrack', 'toolchest', 'rack', 'locker', 'crate', 'pallet', 'robotarm', 'welder', 'printer3d', 'holotable', 'stool', 'desk', 'lamp', 'suitstand'] },
    { name: 'Labs and med bay', color: 0x60b0d0, show: 'Lab', items: ['holotable', 'cryopod', 'medbed', 'serverrack', 'printer3d', 'robotarm', 'console', 'suitstand', 'desk', 'officechair', 'whiteboard', 'scrubber', 'tank', 'pump', 'battery', 'reactor', 'generator', 'locker', 'filing', 'cabinet', 'shelf', 'lamp', 'plant', 'bookcase', 'globe'] },
    { name: 'Garden', color: 0x58a878, show: 'Garden room', items: ['tree', 'fountain', 'planter', 'hedge', 'flowerbed', 'cactus', 'bonsai', 'palm', 'plant', 'vase', 'statue', 'lantern', 'bench', 'stool', 'table', 'chair', 'roundtable', 'aquarium', 'rug', 'lamp', 'arclamp', 'painting'] },
    { name: 'Outside modules', color: 0xd0d0d0, ext: 'all' },
    { name: 'Observation deck', color: 0x9ec6dc, top: true },
  ] };
  for (const sec of STATION.SECTIONS) if (sec.ext === 'all') sec.ext = EXT_IDS.slice(); // every expansion on one deck
  STATION.inside = (x, z, m) => Math.abs(x) < STATION.W2 + (m || 0) && Math.abs(z) < STATION.D2 + (m || 0); // inside the block's footprint
  STATION.N = STATION.SECTIONS.length; STATION.BASE = STATION.SECTIONS.findIndex(s => s.lobby);
  STATION.BOT = -STATION.BASE * STATION.DH; STATION.TOP = (STATION.N - STATION.BASE) * STATION.DH;
  STATION.y0 = d => (d - STATION.BASE) * STATION.DH;
  STATION.label = d => d < STATION.BASE ? 'Lower deck ' + (STATION.BASE - d) : d === STATION.BASE ? 'Lobby' : 'Deck ' + (d - STATION.BASE + 1);
  for (const s of STATION.SECTIONS) for (const id of [...(s.items || []), ...(s.market || [])]) if (!FURN[id]) console.warn('no furniture', id);
  const hex = c => '#' + c.toString(16).padStart(6, '0');
  // copy one model's parts into another kit, moved and turned (colliders too)
  function placeKit(k, src, x, y, z, ry, sc) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(sc || 1, sc || 1, sc || 1));
    for (const [mat, list] of src.parts) for (const g of list) { const c = g.clone(); c.applyMatrix4(m); k.put(mat, c); }
    if (sc && sc !== 1) return;
    const c = Math.cos(ry), s = Math.sin(ry);
    for (const b of src.cols) k.cols.push({ x: x + b.x * c + b.z * s, y: y + b.y, z: z - b.x * s + b.z * c, hx: b.hx, hy: b.hy, hz: b.hz, r: (b.r || 0) + ry });
  }
  const furnKits = {};
  const furnKit = id => { if (!furnKits[id]) { const k = new Kit(); k.soft = 0.022; FURN[id].b(k); if (!FURN[id].flat) k.col(FURN[id].w, FURN[id].h, FURN[id].d, 0, FURN[id].h / 2, 0); furnKits[id] = k; } return furnKits[id]; };
  // the lobby's directory board: every deck, in three columns
  function directoryMat() {
    const W = 2048, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = '#1c2125'; x.fillRect(0, 0, W, H); x.strokeStyle = '#d6a028'; x.lineWidth = 10; x.strokeRect(5, 5, W - 10, H - 10);
    x.fillStyle = '#ece6d4'; x.font = 'bold 44px "Arial Narrow", Arial, sans-serif'; x.textBaseline = 'middle'; x.fillText('STATION DIRECTORY', 40, 46);
    x.fillStyle = '#d6a028'; x.fillRect(40, 78, W - 80, 4);
    const list = STATION.SECTIONS.map((s, d) => [d, s]).filter(([d, s]) => !s.lobby).reverse();
    list.forEach(([d, s], i) => { const col = Math.floor(i / 11), row = i % 11, px = 40 + col * 670, py = 112 + row * 36;
      const tag = d < STATION.BASE ? 'L' + (STATION.BASE - d) : String(d - STATION.BASE + 1);
      x.fillStyle = hex(s.color); x.fillRect(px, py - 11, 22, 22); x.fillStyle = '#ece6d4'; x.font = 'bold 28px "Arial Narrow", Arial, sans-serif'; x.fillText(tag, px + 34, py);
      x.font = '28px "Arial Narrow", Arial, sans-serif'; x.fillText(s.name, px + 90, py); });
    const t = Tex.tex(c); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: new THREE.Color(0xffffff), emissiveMap: t, emissiveIntensity: 0.18 });
  }
  function station() {
    const k = new Kit(), { DH, N, SHAFT, TOP, BOT, BASE, W2, D2 } = STATION, T = 0.6, H = TOP - BOT;
    DEPOT.stands = []; DEPOT.tags = []; k.decks = [];
    // the floor: a rectangle with a round hole for the elevator shaft (metre uvs)
    const shape = new THREE.Shape(); shape.moveTo(-W2, -D2); shape.lineTo(W2, -D2); shape.lineTo(W2, D2); shape.lineTo(-W2, D2); shape.closePath();
    { const h = new THREE.Path(); h.absarc(0, 0, SHAFT + 0.15, 0, PI * 2, true); shape.holes.push(h); }
    const floorG = new THREE.ShapeGeometry(shape, 24); { const uv = floorG.attributes.uv, ps = floorG.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i), ps.getY(i)); }
    // the four walls, each cut into panels; the long ones 11 panels, the short ones 7, so each has a middle one
    const SIDES = [{ nx: 0, nz: 1, L: 2 * W2, off: D2, ry: 0, n: 11 }, { nx: 0, nz: -1, L: 2 * W2, off: D2, ry: PI, n: 11 }, { nx: 1, nz: 0, L: 2 * D2, off: W2, ry: PI / 2, n: 7 }, { nx: -1, nz: 0, L: 2 * D2, off: W2, ry: -PI / 2, n: 7 }];
    for (const S of SIDES) { S.tx = Math.cos(S.ry); S.tz = -Math.sin(S.ry); S.sw = S.L / S.n; }
    for (let d = 0; d < N; d++) {
      const y0 = STATION.y0(d), sec = STATION.SECTIONS[d], lobby = d === BASE, top = !!sec.top, glassy = top || !!sec.bottom, ik = new Kit(); k.decks.push({ kit: ik, y0, d });
      const accent = new THREE.MeshStandardMaterial({ color: sec.color, roughness: 0.6, metalness: 0.1 });
      k.geo(M().floorTile, floorG, 0, y0 + 0.01, 0, -PI / 2);
      k.geo(M().wall, floorG, 0, y0 - 0.4, 0, PI / 2);
      k.geo(M().steelDark, new THREE.CylinderGeometry(SHAFT + 0.15, SHAFT + 0.15, 0.42, 48, 1, true), 0, y0 - 0.2, 0);
      // floor colliders: a ring round the shaft, then four slabs out to the walls
      const fh = d && !lobby ? 0.4 : 1.0, fy = y0 - fh / 2;
      for (let j = 0; j < 24; j++) { const a = (j + 0.5) / 24 * PI * 2, rm = (SHAFT + 0.15 + 8) / 2; k.col(2.4, fh, 8 - SHAFT - 0.15, Math.sin(a) * rm, fy, Math.cos(a) * rm, a); }
      k.col(2.9, 0.3, 0.6, 0, y0 - 0.15, SHAFT - 0.05); // a sill across the gap between the car and the deck at the door
      for (const s of [-1, 1]) { k.col(2 * W2, fh, D2 - 5.5, 0, fy, s * (D2 + 5.5) / 2); k.col(W2 - 5.5, fh, 11, s * (W2 + 5.5) / 2, fy, 0); }
      k.inside(2 * (W2 - 0.4), DH - 0.2, 2 * (D2 - 0.4), 0, y0 + DH / 2 - 0.1, 0);
      ik.geo(accent, new THREE.RingGeometry(SHAFT + 0.6, SHAFT + 1.0, 64), 0, y0 + 0.02, 0, -PI / 2);
      // walls: window panels (all glass on the glass decks), an airlock in the middle of each side on the lobby
      for (const S of SIDES) for (let i = 0; i < S.n; i++) {
        const t = -S.L / 2 + (i + 0.5) * S.sw, x = S.nx * S.off + S.tx * t, z = S.nz * S.off + S.tz * t, ry = S.ry, sw = S.sw + 0.02;
        const ox = x + S.nx * T / 4, oz = z + S.nz * T / 4, ix = x - S.nx * T / 4, iz = z - S.nz * T / 4;
        const W2p = (ya, yb, wm) => { k.box(M().hull, sw, yb - ya, T / 2, ox, y0 + (ya + yb) / 2, oz, ry); k.box(wm || M().wall, sw, yb - ya, T / 2, ix, y0 + (ya + yb) / 2, iz, ry); k.col(sw, yb - ya, T, x, y0 + (ya + yb) / 2, z, ry); };
        if (lobby && i === (S.n - 1) / 2) {
          const dw = 3.2, dh = 3.4, side = (sw - dw) / 2;
          for (const sx of [-1, 1]) { const o = sx * (dw / 2 + side / 2); k.box(M().hull, side, DH, T, x + S.tx * o, DH / 2, z + S.tz * o, ry, true); const o2 = sx * (dw / 2 + 0.1); k.box(M().steelDark, 0.2, dh, T + 0.1, x + S.tx * o2, dh / 2, z + S.tz * o2, ry); }
          k.box(M().hull, dw, DH - dh, T, x, dh + (DH - dh) / 2, z, ry, true); k.box(M().paintYellow, dw + 0.4, 0.15, T + 0.1, x, dh + 0.07, z, ry);
          airlockShell(k, { ox: S.nx * (S.off + T / 2), oz: S.nz * (S.off + T / 2), ry, F: 0, L: 4.4, W: 3.8, H: 3.9, ow: 2.6, oh: 3.2, iw: 3.2, ih: 3.4 });
          continue;
        }
        if (glassy) { W2p(0, 0.6); k.box(M().glass, sw, DH - 0.6, 0.04, x, y0 + 0.6 + (DH - 0.6) / 2, z, ry); k.col(sw, DH - 0.6, T, x, y0 + DH / 2 + 0.3, z, ry); k.box(M().steelDark, sw, 0.12, T + 0.06, x, y0 + 0.6, z, ry); }
        else if (i % 2) { W2p(0, 1.4); W2p(4.4, DH); k.box(M().glass, sw, 3.0, 0.04, x, y0 + 2.9, z, ry); k.col(sw, 3.0, T, x, y0 + 2.9, z, ry); k.box(M().steelDark, sw, 0.12, T + 0.06, x, y0 + 1.4, z, ry); k.box(M().steelDark, sw, 0.12, T + 0.06, x, y0 + 4.4, z, ry); }
        else W2p(0, DH);
        const pt = t + S.sw / 2; if (i < S.n - 1) k.box(M().steelDark, 0.3, DH, 0.3, S.nx * (S.off - 0.2) + S.tx * pt, y0 + DH / 2, S.nz * (S.off - 0.2) + S.tz * pt, ry);
      }
      // outside: a band round each deck with running lights, a wider ledge every fifth deck; corner posts
      for (const S of SIDES) {
        const len = S.L + 1.4, cx = S.nx * (S.off + 0.35), cz = S.nz * (S.off + 0.35);
        k.box(M().hullDark, len, 0.6, 0.7, cx, y0 + 0.1, cz, S.ry);
        for (let i = 0; i < S.n; i += 2) { const t = -S.L / 2 + (i + 0.5) * S.sw; k.box(M().lightAmber, 0.3, 0.2, 0.2, cx + S.nx * 0.36 + S.tx * t, y0 + 0.1, cz + S.nz * 0.36 + S.tz * t, S.ry); }
        if ((d - BASE) % 5 === 0 && !lobby && d) { k.box(M().hullDark, S.L + 6, 1.2, 3, S.nx * (S.off + 1.5), y0 + 0.1, S.nz * (S.off + 1.5), S.ry); for (let i = 0; i < S.n; i++) { const t = -S.L / 2 + (i + 0.5) * S.sw; k.box(M().lightCool, 0.5, 0.2, 0.1, S.nx * (S.off + 3.02) + S.tx * t, y0 + 0.1, S.nz * (S.off + 3.02) + S.tz * t, S.ry); } }
      }
      // ceiling lights (the underside of the deck above)
      if (!top) for (let x = -24; x <= 24; x += 8) for (let z = -14; z <= 14; z += 7) { if (Math.abs(x) < 5 && Math.abs(z) < 5) continue; k.box(M().lightWarm, 3.2, 0.05, 0.45, x, y0 + DH - 0.43, z); }
      // signs: over the elevator door and on the four walls
      const title = lobby ? 'LOBBY' : `${STATION.label(d).toUpperCase()}  ·  ${sec.name.toUpperCase()}`;
      const label = Mats.label(title, 1024, 128, { bg: '#22272b', edge: hex(sec.color), fg: '#ece6d4' });
      ik.geo(label, new THREE.PlaneGeometry(4.6, 0.58), 0, y0 + 3.55, SHAFT + 0.2, 0, 0, 0);
      if (!glassy) for (const S of SIDES) ik.geo(label, new THREE.PlaneGeometry(6, 0.75), S.nx * (S.off - 0.33) + S.tx * (S.L / 2 - 6), y0 + 5.4, S.nz * (S.off - 0.33) + S.tz * (S.L / 2 - 6), 0, S.ry + PI, 0);
      if (top) { observation(k, ik, y0); continue; }
      if (sec.bottom) { benches(k, ik, y0); continue; }
      if (sec.show) showroom(k, ik, d, y0, sec, accent);
      else if (sec.ext) extShowroom(k, ik, d, y0, sec, accent);
      else if (sec.market) supermarket(k, ik, d, y0, sec, accent);
      else if (sec.restaurant) restaurant(k, ik, y0, accent);
      if (lobby) { // the directory board, a row of checkouts by the front door, trolleys, plants
        ik.geo(directoryMat(), new THREE.PlaneGeometry(12, 3), 0, 5.0, SHAFT + 0.25, 0, 0, 0);
        for (let i = 0; i < 6; i++) { const x = -15 + i * 6; if (Math.abs(x) < 2) continue; checkout(k, ik, x, 11.5, 0, accent); }
        for (const sx of [-1, 1]) { for (let j = 0; j < 5; j++) trolley(ik, sx * 9, 15.4 + j * 0.42, PI); k.col(0.7, 1.0, 2.4, sx * 9, 0.5, 16.2); }
        for (const [x, z] of [[-26, 16], [26, 16], [-26, -16], [26, -16], [-6, -12], [6, -12]]) deco(k, ik, 'palm', x, 0.02, z, 0);
      }
    }
    // the elevator shaft: a glass tube with a frame ring at every deck, solid except the door side
    k.geo(M().glass, new THREE.CylinderGeometry(SHAFT, SHAFT, H, 40, 1, true, PI / 6, PI * 2 - PI / 3), 0, (TOP + BOT) / 2, 0);
    for (let d = 0; d <= N; d++) { const yy = STATION.y0(d); k.geo(M().steelDark, new THREE.TorusGeometry(SHAFT + 0.05, 0.12, 6, 40), 0, yy + (d ? -0.05 : 0.1), 0, PI / 2); if (d < N) k.geo(M().steelDark, new THREE.TorusGeometry(SHAFT + 0.05, 0.08, 6, 40), 0, yy + 3.0, 0, PI / 2); }
    for (const a of [PI * 0.35, PI * 0.75, PI * 1.25, PI * 1.65]) k.box(M().steel, 0.16, H, 0.16, Math.sin(a) * (SHAFT - 0.05), (TOP + BOT) / 2, Math.cos(a) * (SHAFT - 0.05));
    for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * PI * 2; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < PI / 6) continue; k.col(1.15, H, 0.25, Math.sin(a) * (SHAFT + 0.1), (TOP + BOT) / 2, Math.cos(a) * (SHAFT + 0.1), a); }
    for (const sx of [-1, 1]) k.box(M().paintYellow, 0.14, H, 0.2, Math.sin(sx * PI / 6) * SHAFT, (TOP + BOT) / 2, Math.cos(sx * PI / 6) * SHAFT, sx * PI / 6);
    // outside the block: thick posts up the corners and the middle of each side, solar wings half way up,
    // docking arms, big signs, and a stepped keel underneath
    const posts = [[W2, D2], [-W2, D2], [W2, -D2], [-W2, -D2], [0, D2], [0, -D2], [W2, 0], [-W2, 0]];
    for (const [px, pz] of posts) {
      const ox = px + Math.sign(px) * 0.9, oz = pz + Math.sign(pz) * 0.9, corner = px && pz;
      if (!corner && Math.abs(px) < 1) continue; // the middle of the long sides has the airlocks at the lobby; posts only on corners and short sides
      k.box(M().hullDark, corner ? 1.6 : 1.0, H + 6, corner ? 1.6 : 0.8, ox, (TOP + BOT) / 2 + 3 - DH / 2, oz);
      for (let y = BOT + 6; y < TOP; y += 14) k.box(M().lightRed, 0.22, 0.22, 0.22, ox + Math.sign(px) * 0.85, y, oz + Math.sign(pz) * 0.85);
    }
    const sol = M().solar, WY = 11 * DH + 3;
    for (const sx of [-1, 1]) {
      k.box(M().steelDark, 60, 0.6, 0.6, sx * (W2 + 30), WY, 0); k.box(M().hullDark, 3.6, 3.6, 3.6, sx * (W2 + 2.5), WY, 0);
      for (let i = 0; i < 7; i++) { const cx = sx * (W2 + 7 + i * 6.4); for (const s of [-1, 1]) { k.box(sol, 6, 0.08, 9, cx, WY, s * 5.2); k.box(M().steelDark, 6.2, 0.1, 0.14, cx, WY, s * 9.7); } }
      k.box(M().lightRed, 0.4, 0.4, 0.4, sx * (W2 + 60.5), WY, 0);
    }
    for (const yy of [5 * DH + 3, 15 * DH + 3, -5 * DH + 3].filter(y => y > BOT)) for (const s of [-1, 1]) {
      const z0 = s * D2; k.box(M().steelDark, 0.5, 0.5, 14, s * 14, yy, z0 + s * 7); k.geo(M().steel, new THREE.SphereGeometry(2.4, 20, 8, 0, PI * 2, 0, PI / 2.6), s * 14, yy + 1.2, z0 + s * 14, s * -0.9, 0, 0); k.cyl(M().steelDark, 0.14, 0.14, 2.6, s * 14, yy + 0.2, z0 + s * 14, 8);
    }
    const sign = Mats.label('SUPPLY STATION', 1024, 160, { bg: '#22272b', edge: '#d6a028', fg: '#ece6d4' });
    for (const sy of [DH * 2 - 2, TOP - DH - 3, BOT + DH * 2 - 2]) for (const S of SIDES) k.geo(sign, new THREE.PlaneGeometry(S.n > 7 ? 18 : 14, S.n > 7 ? 2.8 : 2.2), S.nx * (S.off + 0.65), sy, S.nz * (S.off + 0.65), 0, S.ry, 0);
    k.box(M().hullDark, 2 * W2 + 1, 7, 2 * D2 + 1, 0, BOT - 3.9, 0); k.box(M().hull, 2 * W2 - 14, 5, 2 * D2 - 12, 0, BOT - 9.9, 0); k.box(M().hullDark, 10, 4, 10, 0, BOT - 14.4, 0);
    k.cyl(M().steelDark, 0.28, 0.28, 18, 0, BOT - 25, 0, 8); k.box(M().lightRed, 0.4, 0.4, 0.4, 0, BOT - 34, 0);
    for (const [x, z] of [[-18, -10], [18, -10], [-18, 10], [18, 10]]) k.sphere(M().paintWhite, 2.6, x, BOT - 8.5, z, 1, 1, 1, 20);
    return k;
  }

  // ---------- the showroom (like a big furniture store) ----------
  // Something you can take: where you stand to take it, and how close you must be.
  function stand(d, t, id, x, y0, z, r) { DEPOT.stands.push({ x, y: y0 + 0.42, z, r, deck: d, t, id }); }
  // A name tag. The game paints every tag of a deck into one texture when you're on that deck.
  function tag(d, x, y, z, ry, w, h, a, b) { (DEPOT.tags[d] = DEPOT.tags[d] || []).push({ x, y, z, ry, w, h, a, b: b || '' }); }
  // a piece of furniture standing in the deck (drawn with the deck, solid with the shell)
  function deco(k, ik, id, x, y, z, ry) { const n = ik.cols.length; placeKit(ik, furnKit(id), x, y, z, ry); k.cols.push(...ik.cols.splice(n)); }
  // the walking path: a grey band with yellow arrows painted on it, going one way round
  let pathMat = null;
  function pathMaterial() {
    if (pathMat) return pathMat;
    const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d'), r = Tex.rng(5);
    x.fillStyle = '#4a4744'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2200; i++) { const v = 60 + r() * 40 | 0; x.fillStyle = `rgba(${v},${v - 3},${v - 8},0.25)`; x.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2); }
    x.fillStyle = '#b9b4a8'; x.fillRect(0, 10, 256, 7); x.fillRect(0, 239, 256, 7);
    x.fillStyle = '#c8920f'; x.beginPath(); x.moveTo(70, 82); x.lineTo(150, 82); x.lineTo(150, 52); x.lineTo(206, 128); x.lineTo(150, 204); x.lineTo(150, 174); x.lineTo(70, 174); x.closePath(); x.fill();
    const t = Tex.tex(c); return pathMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 });
  }
  const wallPaints = () => wallPaints.m || (wallPaints.m = [0xb9b4a6, 0x7f9479, 0x7186a0, 0xa77260, 0xd3cfc4, 0x5b6874, 0xb79f78, 0x8c7a96].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })));
  const floorMats = () => [M().oak, M().pine, M().walnut, M().marble, M().floorTile, M().walnut, M().fabricGrey, M().oak];
  // put one thing in a room at (x, z) facing ry (models face -z), with its name tag at its front corner
  function showItem(k, ik, d, id, x, z, ry, y0, sub) {
    const inf = FURN[id], fx = -Math.sin(ry), fz = -Math.cos(ry), rx = Math.cos(ry), rz = -Math.sin(ry);
    deco(k, ik, id, x, y0 + 0.03, z, ry);
    const f = inf.d / 2 + 0.45; stand(d, 'f', id, x + fx * f, y0, z + fz * f, Math.max(1.6, inf.w / 2 + 0.4));
    const tf = inf.d / 2 + 0.14, tu = Math.min(inf.w / 2 + 0.05, 1.1), tx = x + fx * tf + rx * tu, tz = z + fz * tf + rz * tu;
    ik.box(M().steelDark, 0.03, 0.85, 0.03, tx - fx * 0.03, y0 + 0.43, tz - fz * 0.03);
    ik.box(M().paintWhite, 0.66, 0.22, 0.012, tx - fx * 0.01, y0 + 0.95, tz - fz * 0.01, ry);
    tag(d, tx + fx * 0.002, y0 + 0.95, tz + fz * 0.002, ry + PI, 0.64, 0.2, inf.name, sub);
  }
  const fits = (id, w, dd) => FURN[id] && !FURN[id].flat && FURN[id].w <= w && FURN[id].d <= dd;
  // pick the first not-used thing from a list that fits a slot
  function pick(list, used, w, dd) { for (const id of list) if (!used.has(id) && fits(id, w, dd)) { used.add(id); return id; } for (const id of list) if (fits(id, w, dd)) return id; return null; }
  function pendant(ik, x, y, z) { ik.cyl(M().steelDark, 0.015, 0.015, 1.3, x, y - 0.65, z, 4); ik.cyl(M().black, 0.12, 0.42, 0.32, x, y - 1.45, z, 20); ik.cyl(M().lightWarm, 0.38, 0.38, 0.02, x, y - 1.6, z, 20); }
  // a strip of the walking path from (x0, z0) to (x1, z1), arrows pointing that way
  function pathStrip(ik, x0, z0, x1, z1, w, y) {
    const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L, nx = -dz * w / 2, nz = dx * w / 2;
    const P = [[x0 + nx, z0 + nz, 0, 0], [x1 + nx, z1 + nz, L / 3.2, 0], [x1 - nx, z1 - nz, L / 3.2, 1], [x0 - nx, z0 - nz, 0, 1]];
    const pos = [], uv = []; const up = (nx * (z1 - z0) - nz * (x1 - x0)) < 0; // keep the face pointing up
    for (const i of up ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { pos.push(P[i][0], y, P[i][1]); uv.push(P[i][2], P[i][3]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 9) for (let c = 0; c < 3; c++) { const t = p[i + 3 + c]; p[i + 3 + c] = p[i + 6 + c]; p[i + 6 + c] = t; } const u = g.attributes.uv.array; for (let i = 0; i < u.length; i += 6) for (let c = 0; c < 2; c++) { const t = u[i + 2 + c]; u[i + 2 + c] = u[i + 4 + c]; u[i + 4 + c] = t; } g.computeVertexNormals(); }
    ik.put(pathMaterial(), g);
  }
  // The path round a showroom deck: out from the elevator, then one way round a rectangle between the rooms
  // by the windows and the rooms in the middle.
  function pathLoop(ik, y0) {
    const { SHAFT } = STATION, y = y0 + 0.026;
    pathStrip(ik, 0, SHAFT + 0.5, 0, 8.2, 2.8, y);
    pathStrip(ik, -19.6, 9.8, 18, 9.8, 3.2, y); pathStrip(ik, 18, 11.4, 18, -9.8, 3.2, y + 0.002); pathStrip(ik, 19.6, -9.8, -18, -9.8, 3.2, y); pathStrip(ik, -18, -11.4, -18, 9.8, 3.2, y + 0.002);
  }
  // A room: its back wall's middle at (cx, cz), opening toward f (fx, fz), W wide and D deep
  const sroom = (cx, cz, fx, fz, W, D) => { const ry = Math.atan2(-fx, -fz); return { cx, cz, fx, fz, W, D, ry, tx: Math.cos(ry), tz: -Math.sin(ry) }; };
  const RX = (r, v, u) => r.cx + r.fx * v + r.tx * u, RZ = (r, v, u) => r.cz + r.fz * v + r.tz * u;
  // floor, side walls, a hanging lamp and the name over the way in
  function roomShell(k, ik, d, r, y0, i, name, sub, floorMat) {
    const paints = wallPaints(), col = paints[(i + d) % paints.length], H = 2.7;
    ik.box(floorMat, r.W, 0.02, r.D, RX(r, r.D / 2, 0), y0 + 0.02, RZ(r, r.D / 2, 0), r.ry);
    for (const s of [-1, 1]) { // a side wall on each side, set in a little so two rooms back to back don't fight
      const u = s * (r.W / 2 - 0.05), x = RX(r, r.D / 2, u), z = RZ(r, r.D / 2, u);
      ik.box(col, 0.07, H, r.D, x, y0 + H / 2, z, r.ry); ik.box(M().oak, 0.1, 0.05, r.D, x, y0 + H + 0.025, z, r.ry); k.col(0.12, H, r.D, x, y0 + H / 2, z, r.ry);
    }
    ik.box(M().oak, r.W, 0.06, 0.08, RX(r, r.D - 0.04, 0), y0 + 0.06, RZ(r, r.D - 0.04, 0), r.ry);
    pendant(ik, RX(r, r.D * 0.55, 0), y0 + STATION.DH, RZ(r, r.D * 0.55, 0));
    const ty = Math.atan2(r.fx, r.fz);
    tag(d, RX(r, r.D + 0.12, 0), y0 + 3.35, RZ(r, r.D + 0.12, 0), ty, 2.2, 0.69, name, sub);
    ik.box(M().steelDark, 2.3, 0.75, 0.04, RX(r, r.D + 0.08, 0), y0 + 3.35, RZ(r, r.D + 0.08, 0), r.ry); ik.box(M().steelDark, 0.03, 3.0, 0.03, RX(r, r.D + 0.08, 0), y0 + 5.2, RZ(r, r.D + 0.08, 0));
  }
  // fill a room: a back row against the back wall, a piece in the middle (on a rug), things along both sides
  function fillRoom(k, ik, d, r, list, y0, sub) {
    const used = new Set(), flat = list.find(id => FURN[id] && FURN[id].flat);
    let left = 0, right = 0, first = true, n = 0; const HW = r.W / 2 - 0.45, bd = Math.min(2.6, r.D * 0.36);
    for (let tries = 0; tries < 14 && n < 7; tries++) {
      const side = first ? 0 : (left <= right ? -1 : 1), roomW = HW - (first ? 0 : side < 0 ? left : right) - 0.25;
      const id = pick(list, used, first ? Math.min(4.4, 2 * HW) : roomW, bd); if (!id) break; const inf = FURN[id];
      if (!first && inf.w > roomW) break;
      const u = first ? 0 : side * ((side < 0 ? left : right) + 0.25 + inf.w / 2), v = 0.12 + inf.d / 2;
      showItem(k, ik, d, id, RX(r, v, u), RZ(r, v, u), r.ry, y0, sub); n++;
      if (first) { left = right = inf.w / 2; first = false; } else if (side < 0) left += 0.25 + inf.w; else right += 0.25 + inf.w;
    }
    const vc = r.D * 0.56;
    if (flat) { placeKit(ik, furnKit(flat), RX(r, vc, 0), y0 + 0.032, RZ(r, vc, 0), r.ry); stand(d, 'f', flat, RX(r, vc + 1.2, 0), y0, RZ(r, vc + 1.2, 0), 1.2); }
    { const id = pick(list, used, Math.min(2.4, r.W * 0.35), Math.min(1.4, r.D * 0.22)); if (id) showItem(k, ik, d, id, RX(r, vc, 0), RZ(r, vc, 0), r.ry, y0, sub); }
    for (const s of [-1, 1]) { const id = pick(list, used, 0.9, 0.9); if (!id || r.W < 9) continue; const inf = FURN[id], u = s * (r.W / 2 - 0.25 - inf.w / 2), v = r.D - 0.25 - inf.d / 2; showItem(k, ik, d, id, RX(r, v, u), RZ(r, v, u), r.ry + PI, y0, sub); }
    const rows = r.D > 6.5 ? [0.34, 0.56, 0.8] : r.D > 5 ? [0.42, 0.74] : [0.62];
    for (const fv of rows) for (const s of [-1, 1]) {
      const id = pick(list, used, Math.min(1.6, r.D * 0.24), 1.0); if (!id) continue; const inf = FURN[id], u = s * (r.W / 2 - 0.2 - inf.d / 2), v = r.D * fv;
      if (Math.abs(u) < 1.6) continue;
      showItem(k, ik, d, id, RX(r, v, u), RZ(r, v, u), Math.atan2(s * r.tx, s * r.tz), y0, sub);
    }
  }
  // the rooms of a showroom deck: five along each long wall, two on each short wall, five round the elevator
  function showRooms() {
    const { W2, D2 } = STATION, B = D2 - 0.4, E = W2 - 0.4, out = [];
    for (let i = 0; i < 5; i++) { const x = -24 + i * 12; out.push(sroom(x, B, 0, -1, 12, B - 11.4)); out.push(sroom(-x, -B, 0, 1, 12, B - 11.4)); }
    for (const z of [5.5, -5.5]) { out.push(sroom(E, -z, -1, 0, 11, E - 19.6)); out.push(sroom(-E, z, 1, 0, 11, E - 19.6)); }
    out.push(sroom(-9.6, 0.3, 0, 1, 12.8, 7.5)); out.push(sroom(9.6, 0.3, 0, 1, 12.8, 7.5));
    out.push(sroom(10.7, -0.3, 0, -1, 10.6, 7.5)); out.push(sroom(0, -3.1, 0, -1, 10.8, 4.7)); out.push(sroom(-10.7, -0.3, 0, -1, 10.6, 7.5));
    return out;
  }
  // a wall down the middle behind the inner rooms
  function innerWall(k, ik, y0) {
    const H = 2.7, m = wallPaints()[4];
    for (const s of [-1, 1]) { ik.box(m, 12.8, H, 0.12, s * 9.6, y0 + H / 2, 0, 0); k.col(12.8, H, 0.14, s * 9.6, y0 + H / 2, 0); }
    ik.box(m, 10.8, H, 0.12, 0, y0 + H / 2, -3.05, 0); k.col(10.8, H, 0.14, 0, y0 + H / 2, -3.05);
  }
  // A showroom deck: a marked path goes out from the elevator and round the deck past nineteen fully
  // furnished rooms. Everything you see is free: walk up to it and take it, as many times as you like.
  function showroom(k, ik, d, y0, sec, accent) {
    const items = sec.items, floors = floorMats(), sub = 'Free  ·  take one';
    pathLoop(ik, y0); innerWall(k, ik, y0);
    showRooms().forEach((r, i) => {
      const off = (i * 5) % items.length, list = items.slice(off).concat(items.slice(0, off));
      roomShell(k, ik, d, r, y0, i, `${sec.show} ${i + 1}`, sec.name, floors[(i + d) % floors.length]);
      fillRoom(k, ik, d, r, list, y0, sub);
    });
  }
  // The outside modules deck: every expansion for your carrier on its own pad, built full size where it
  // fits (big ones shrunk), in four rows facing two wide aisles. Nothing else on this deck.
  function extShowroom(k, ik, d, y0, sec, accent) {
    const { W2, D2 } = STATION, sub = 'Free  ·  take as many as you like', ids = sec.ext, cols = Math.ceil(ids.length / 4), cw = (2 * W2 - 1) / cols, AZ = 12;
    const rows = [[D2 - 0.4, 0, -1, D2 - 0.4 - AZ - 1.7], [4.4, 0, 1, AZ - 1.7 - 4.4]]; // a walkway round the elevator; [back edge z, fx, fz, depth] on the +z side
    for (const s of [-1, 1]) pathStrip(ik, -s * (W2 - 1), s * AZ, s * (W2 - 1), s * AZ, 3.2, y0 + 0.026 + (s > 0 ? 0 : 0.002));
    ids.forEach((id, i) => {
      const side = i % 2 ? -1 : 1, row = rows[(i >> 1) % 2], col = Math.floor(i / 4), inf = EXT[id];
      const fz = row[2] * side, r = sroom(-W2 + 0.5 + cw * (col + 0.5), side * row[0], 0, fz, cw, row[3]);
      ik.box(M().concrete, cw - 0.5, 0.06, r.D - 0.2, RX(r, r.D / 2, 0), y0 + 0.03, RZ(r, r.D / 2, 0), r.ry);
      for (const u of [-1, 1]) ik.box(accent, 0.12, 0.08, r.D - 0.2, RX(r, r.D / 2, u * (cw / 2 - 0.25)), y0 + 0.07, RZ(r, r.D / 2, u * (cw / 2 - 0.25)), r.ry);
      pendant(ik, RX(r, r.D * 0.5, 0), y0 + STATION.DH, RZ(r, r.D * 0.5, 0));
      const sc = Math.min(1, (cw - 1.2) / inf.w, (r.D - 1.4) / inf.d, 5.6 / inf.h), v = 0.3 + inf.d * sc / 2, x = RX(r, v, 0), z = RZ(r, v, 0), src = Models_ext(id);
      const n = ik.cols.length; placeKit(ik, src, x, y0 + 0.06, z, r.ry, sc === 1 ? undefined : sc); ik.cols.length = n;
      if (sc === 1) { const c = Math.cos(r.ry), s2 = Math.sin(r.ry); for (const b of src.cols) k.cols.push({ x: x + b.x * c + b.z * s2, y: y0 + 0.06 + b.y, z: z - b.x * s2 + b.z * c, hx: b.hx, hy: b.hy, hz: b.hz, r: (b.r || 0) + r.ry }); }
      else if (inf.h * sc > 0.5) k.col(inf.w * sc, inf.h * sc, inf.d * sc, x, y0 + inf.h * sc / 2, z, r.ry);
      stand(d, 'e', id, RX(r, r.D + 0.4, 0), y0, RZ(r, r.D + 0.4, 0), 2.2);
      const ty = Math.atan2(r.fx, r.fz), tx = RX(r, r.D - 0.05, cw / 2 - 1.3), tz = RZ(r, r.D - 0.05, cw / 2 - 1.3);
      ik.box(M().steelDark, 0.08, 2.4, 0.08, tx, y0 + 1.2, tz); ik.box(M().steelDark, 2.3, 0.75, 0.05, RX(r, r.D - 0.1, cw / 2 - 1.3), y0 + 2.75, RZ(r, r.D - 0.1, cw / 2 - 1.3), r.ry);
      tag(d, RX(r, r.D - 0.06, cw / 2 - 1.3), y0 + 2.75, RZ(r, r.D - 0.06, cw / 2 - 1.3), ty, 2.2, 0.69, inf.name, sub);
    });
  }
  const extKits = {};
  const Models_ext = id => extKits[id] || (extKits[id] = (() => { const k = new Kit(); EXT[id].b(k); return k; })());
  // The restaurant: a long food counter by the west wall, tables and chairs, booths by the windows, plants
  function restaurant(k, ik, y0, accent) {
    const { W2, D2 } = STATION, X = -W2 + 2.2;
    for (let i = -4; i <= 4; i++) { const z = i * 1.95; deco(k, ik, 'counter', X, y0 + 0.02, z, -PI / 2); if (i % 3 === 0) deco(k, ik, 'coffee', X - 0.1, y0 + 0.94, z, -PI / 2);
      ik.box(M().steel, 0.5, 0.04, 1.7, X + 0.85, y0 + 0.92, z); for (const u of [-0.45, 0.1, 0.55]) { ik.cyl(M().paintWhite, 0.13, 0.1, 0.04, X + 0.85, y0 + 0.96, z + u, 12); ik.cyl(i % 2 ? M().ceramic : M().leaf, 0.08, 0.08, 0.05, X + 0.85, y0 + 1.0, z + u, 10); } }
    const menu = Mats.label('RESTAURANT', 1024, 160, { bg: '#22272b', edge: '#d6a028', fg: '#ece6d4' });
    ik.geo(menu, new THREE.PlaneGeometry(8, 1.25), -W2 + 0.4, y0 + 3.6, 0, 0, PI / 2, 0);
    for (let x = -18; x <= 24; x += 5.5) for (let z = -13; z <= 13; z += 5.2) {
      if (Math.abs(x) < 6 && Math.abs(z) < 6) continue; if (Math.abs(x) < 2.5 && z > 0) continue;
      deco(k, ik, 'roundtable', x, y0 + 0.02, z, 0);
      for (let c = 0; c < 4; c++) { const b = c / 4 * PI * 2 + 0.4; deco(k, ik, 'chair', x + Math.sin(b) * 0.95, y0 + 0.02, z + Math.cos(b) * 0.95, b); }
    }
    for (let x = -16; x <= 24; x += 4) for (const s of [-1, 1]) deco(k, ik, 'booth', x, y0 + 0.02, s * (D2 - 1.4), s > 0 ? 0 : PI);
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + 0.3; deco(k, ik, 'plant', Math.sin(a) * 4.4, y0 + 0.02, Math.cos(a) * 4.4, a); }
  }

  // ---------- supermarket fittings ----------
  // aisle number signs share one texture: cells of 'AISLE n'
  let aisleMat = null;
  function aisleSign(n) {
    if (!aisleMat) { const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const x = c.getContext('2d');
      for (let i = 0; i < 16; i++) { const cx = (i % 4) * 256, cy = Math.floor(i / 4) * 256; x.fillStyle = '#1d4f8c'; x.fillRect(cx, cy, 256, 256); x.fillStyle = '#ffffff'; x.fillRect(cx + 8, cy + 8, 240, 6); x.fillRect(cx + 8, cy + 242, 240, 6);
        x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 54px "Arial Narrow", Arial, sans-serif'; x.fillText('AISLE', cx + 128, cy + 78); x.font = 'bold 120px "Arial Narrow", Arial, sans-serif'; x.fillText(String(i + 1), cx + 128, cy + 168); }
      const t = Tex.tex(c); aisleMat = new THREE.MeshStandardMaterial({ map: t, emissive: new THREE.Color(0xffffff), emissiveMap: t, emissiveIntensity: 0.35, roughness: 0.6 }); }
    const g = new THREE.PlaneGeometry(1.1, 1.1), uv = g.attributes.uv, i = (n - 1) % 16, u0 = (i % 4) / 4, v0 = 1 - (Math.floor(i / 4) + 1) / 4;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + uv.getX(k) / 4, v0 + uv.getY(k) / 4);
    return [aisleMat, g];
  }
  const boxMats = () => [M().cardboard, M().cardboard, M().cardboardDark, M().paintWhite];
  // a run of cardboard boxes along a shelf (local x from -L/2 to L/2), depth dd, on top of height y
  function shelfBoxes(k, r, L, dd, y, maxH, put) {
    let x = -L / 2 + 0.05; const mats = boxMats();
    while (x < L / 2 - 0.25) { const w = 0.25 + r() * 0.45, h = Math.min(maxH, 0.18 + r() * 0.35), d = dd * (0.6 + r() * 0.35); if (x + w > L / 2 - 0.05) break; const m = mats[(r() * mats.length) | 0];
      put(m, w, h, d, x + w / 2, y + h / 2, 0); if (r() < 0.5) put(M().paintWhite, w * 0.5, h * 0.3, 0.005, x + w / 2, y + h * 0.55, -d / 2 - 0.003); x += w + 0.03 + r() * 0.06; }
  }
  // one gondola run of shelving along its local x, both sides selling (bays), at (cx, cz) turned ry
  function gondola(k, ik, L, cx, y0, cz, ry, accent, r) {
    const c = Math.cos(ry), s = Math.sin(ry), P = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];
    const B = (m, w, h, d, lx, y, lz) => { const [x, z] = P(lx, lz); ik.box(m, w, h, d, x, y, z, ry); };
    B(M().steelDark, L, 0.12, 1.3, 0, y0 + 0.06, 0); B(M().paintWhite, L, 0.02, 1.26, 0, y0 + 0.13, 0);
    B(M().wall, L, 2.3, 0.06, 0, y0 + 1.27, 0);
    for (let x = -L / 2; x <= L / 2 + 0.01; x += 2.6) B(M().steelDark, 0.06, 2.4, 1.2, x, y0 + 1.3, 0);
    for (const f of [-1, 1]) {
      for (const sy of [1.6, 2.15]) { B(M().paintWhite, L, 0.03, 0.55, 0, y0 + sy, f * 0.31); B(accent, L, 0.05, 0.02, 0, y0 + sy - 0.02, f * 0.59); }
      for (const sy of [1.6, 2.15]) shelfBoxes(k, r, L, 0.5, y0 + sy + 0.015, 0.48, (m, w, h, d, lx, y, lz) => B(m, w, h, d, lx, y, f * 0.31 + lz));
      B(accent, L + 0.06, 0.16, 0.03, 0, y0 + 2.5, f * 0.04);
    }
    for (const e of [-1, 1]) { B(accent, 0.05, 2.5, 1.34, e * (L / 2 + 0.03), y0 + 1.25, 0); }
    const [x, z] = P(0, 0); k.col(L + 0.1, 2.5, 1.3, x, y0 + 1.25, z, ry);
  }
  // A market hall deck: rows of shelving across the floor, a wide middle aisle to the elevator and tall
  // racking on the end walls. Every bay shows one thing with its name over it; take as many as you like.
  function supermarket(k, ik, d, y0, sec, accent) {
    const { W2, D2 } = STATION, r = Tex.rng(d * 31 + 7), BW = 2.6, ROWS = [4.6, 8.9, 13.1], GAP = 2.7, n = Math.floor((W2 - 8 - GAP) / BW);
    let aisle = 0;
    for (const sz of [-1, 1]) for (const zr of ROWS) for (const sx of [-1, 1]) {
      const z = sz * zr, L = n * BW, cx = sx * (GAP + L / 2);
      gondola(k, ik, L, cx, y0, z, 0, accent, r);
      for (let i = 0; i < n; i++) for (const f of [-1, 1]) {
        const bx = cx - L / 2 + BW * (i + 0.5), bz = z + f * 0.65, id = sec.market[(aisle * 7 + i * 2 + (f > 0)) % sec.market.length], inf = FURN[id];
        const sc = Math.min(1, 2.3 / inf.w, 1.35 / inf.h, 1.2 / inf.d), by = y0 + 0.14;
        placeKit(ik, furnKit(id), bx, by, bz + f * (0.06 + inf.d * sc / 2 - 0.65), f > 0 ? PI : 0, sc + 1e-6);
        stand(d, 'f', id, bx, y0, z + f * 1.25, 1.5);
        tag(d, bx, by + 2.78, bz - f * 0.58, f > 0 ? 0 : PI, 2.3, 0.72, inf.name);
      }
      aisle++;
    }
    // pallet racking along the two end walls
    for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) {
      const cz = -13.75 + i * 5.5, cx = sx * (W2 - 1.0), ry = PI / 2, L = 4.8;
      const B = (m, w, h, dd, lx, y, lz) => ik.box(m, w, h, dd, cx + lz * sx, y, cz - lx * sx, ry);
      for (const x of [-L / 2, L / 2]) for (const z of [-0.5, 0.5]) B(M().rackBlue, 0.09, 4.7, 0.09, x, y0 + 2.35, z);
      for (const y of [0.15, 1.75, 3.35]) { for (const z of [-0.5, 0.5]) B(M().rackOrange, L, 0.14, 0.07, 0, y0 + y, z); B(M().pine, L - 0.2, 0.06, 1.0, 0, y0 + y + 0.1, 0);
        let x = -L / 2 + 0.15; while (x < L / 2 - 0.5) { const w = 0.5 + r() * 0.6, h = 0.4 + r() * 0.9; if (x + w > L / 2 - 0.1) break; B(boxMats()[(r() * 4) | 0], w, h, 0.85, x + w / 2, y0 + y + 0.13 + h / 2, 0); x += w + 0.06; } }
      k.col(1.2, 4.7, L, cx, y0 + 2.35, cz);
    }
    for (const zr of [0, 6.75, 11.0]) for (const sz of zr ? [-1, 1] : [1]) for (const sx of [-1, 1]) ik.box(M().lightWarm, 12, 0.05, 0.25, sx * 11, y0 + STATION.DH - 0.45, sz * zr, 0);
  }
  const DHs = () => STATION.DH;
  function checkout(k, ik, x, z, a, accent) {
    const c = Math.cos(a), s = Math.sin(a), B = (m, w, h, d, lx, y, lz) => ik.box(m, w, h, d, x + lx * c + lz * s, y, z - lx * s + lz * c, a);
    B(M().paintWhite, 0.9, 0.85, 3.0, 0, 0.43, 0); B(M().black, 0.6, 0.04, 2.0, -0.05, 0.88, -0.4); B(M().steel, 0.92, 0.03, 3.02, 0, 0.865, 0);
    B(M().black, 0.08, 0.4, 0.3, 0.25, 1.1, 1.0); B(M().screen, 0.02, 0.32, 0.26, 0.2, 1.1, 1.0); B(accent, 0.94, 0.12, 3.04, 0, 0.8, 0);
    B(M().steelDark, 0.06, 2.2, 0.06, -0.4, 1.1, 1.4); B(accent, 0.5, 0.35, 0.05, -0.4, 2.3, 1.4); B(M().lightGreen, 0.12, 0.12, 0.06, -0.4, 2.3, 1.37);
    B(M().steel, 0.8, 0.35, 0.5, 0, 0.9, 1.65); k.col(0.9, 1.0, 3.0, x, 0.5, z, a);
  }
  function trolley(ik, x, z, a) {
    const c = Math.cos(a), s = Math.sin(a), B = (m, w, h, d, lx, y, lz) => ik.box(m, w, h, d, x + lx * c + lz * s, y, z - lx * s + lz * c, a);
    for (const lx of [-0.27, 0.27]) { B(M().chrome, 0.02, 0.5, 0.8, lx, 0.7, 0); B(M().black, 0.05, 0.1, 0.1, lx, 0.05, -0.3); B(M().black, 0.05, 0.1, 0.1, lx, 0.05, 0.3); B(M().chrome, 0.02, 0.6, 0.02, lx, 0.3, 0.33); }
    B(M().chrome, 0.56, 0.02, 0.8, 0, 0.46, 0); B(M().chrome, 0.56, 0.5, 0.02, 0, 0.7, -0.4); B(M().chrome, 0.56, 0.5, 0.02, 0, 0.7, 0.4); B(M().hullRed, 0.6, 0.04, 0.04, 0, 1.05, 0.45);
  }
  // the top deck: glass all round under a flat glass roof on a frame, benches and telescopes; a spire on top
  function observation(k, ik, y0) {
    const { W2, D2, DH, SHAFT } = STATION, top = y0 + DH;
    k.box(M().glass, 2 * W2, 0.06, 2 * D2, 0, top, 0);
    for (let x = -W2; x <= W2 + 0.01; x += 6) k.box(M().steelDark, 0.25, 0.3, 2 * D2, x, top + 0.1, 0);
    for (let z = -D2; z <= D2 + 0.01; z += 5) k.box(M().steelDark, 2 * W2, 0.3, 0.25, 0, top + 0.1, z);
    k.box(M().hullDark, 2 * W2 + 1.6, 0.6, 2 * D2 + 1.6, 0, top + 0.1, 0); k.col(2 * W2, 1, 2 * D2, 0, top + 0.5, 0);
    k.cyl(M().hullDark, SHAFT + 0.3, SHAFT + 0.3, 0.5, 0, top - 0.25, 0, 32);
    k.cyl(M().hullDark, 2.6, 3.6, 2.4, 0, top + 1.6, 0, 24); k.cyl(M().steel, 0.2, 0.32, 22, 0, top + 13, 0, 10); k.box(M().lightRed, 0.45, 0.45, 0.45, 0, top + 24.2, 0);
    benches(k, ik, y0);
  }
  // benches, telescopes and palms on a glass deck
  function benches(k, ik, y0) {
    const { W2, D2 } = STATION;
    for (const s of [-1, 1]) for (let x = -20; x <= 20; x += 10) {
      if (s > 0 && Math.abs(x) < 3) continue;
      const bz = s * 12, a = s > 0 ? 0 : PI;
      ik.box(M().oak, 3.0, 0.1, 0.8, x, y0 + 0.48, bz, a); for (const e of [-1, 1]) ik.box(M().steelDark, 0.12, 0.46, 0.6, x + e * 1.3, y0 + 0.23, bz, a); k.col(3.0, 0.53, 0.8, x, y0 + 0.27, bz, a);
      const tx = x + 2.5, tz = s * (D2 - 2.2);
      for (let j = 0; j < 3; j++) { const b = j / 3 * PI * 2; ik.geo(M().steelDark, new THREE.BoxGeometry(0.05, 1.3, 0.05), tx + Math.sin(b) * 0.25, y0 + 0.6, tz + Math.cos(b) * 0.25, Math.cos(b) * 0.3, 0, -Math.sin(b) * 0.3); }
      ik.geo(M().paintWhite, new THREE.CylinderGeometry(0.12, 0.09, 1.2, 16), tx, y0 + 1.4, tz, 0.9, a, 0); k.col(0.6, 1.6, 0.6, tx, y0 + 0.8, tz);
    }
    for (const [x, z] of [[-6, -5], [6, -5], [-12, 0], [12, 0], [-24, 0], [24, 0]]) { placeKit(ik, furnKit('palm'), x, y0 + 0.02, z, 0); k.col(0.8, 2, 0.8, x, y0 + 1, z); }
    ik.cols.length = 0;
  }
  function truss(k, ox, oz, a, r0, r1) {
    const L = r1 - r0, cx = ox + Math.sin(a) * (r0 + L / 2), cz = oz + Math.cos(a) * (r0 + L / 2);
    for (const sx of [-1, 1]) for (const yy of [-0.4, -2.4]) k.box(M().steelDark, 0.25, 0.25, L, cx + Math.cos(a) * sx * 1.4, yy, cz - Math.sin(a) * sx * 1.4, a);
    for (let dd = 0; dd < L; dd += 3) { const px = ox + Math.sin(a) * (r0 + dd), pz = oz + Math.cos(a) * (r0 + dd); k.box(M().steel, 2.9, 0.12, 0.12, px, -0.4, pz, a); k.box(M().steel, 2.9, 0.12, 0.12, px, -2.4, pz, a); for (const sx of [-1, 1]) k.geo(M().steel, new THREE.BoxGeometry(0.1, 2.3, 0.1), px + Math.cos(a) * sx * 1.4, -1.4, pz - Math.sin(a) * sx * 1.4, 0.6, a, 0); }
    k.col(3.0, 2.4, L, cx, -1.4, cz, a);
    for (let dd = 6; dd < L; dd += 12) k.box(M().lightAmber, 0.2, 0.2, 0.2, ox + Math.sin(a) * (r0 + dd), -0.2, oz + Math.cos(a) * (r0 + dd));
  }
  // ---------- the space highway ----------
  // A straight road through space along z (x = 0), passing through the supply station (in at its +z airlock,
  // out at its -z one) and on to the junction at z = HZ where the walkways to the six home decks start. It runs
  // on far past both ends. Two fast lanes: x > 0 carries you toward the homes (+z), x < 0 toward the station.
  const HW = { W: 14, LANE: 3.4, Y: -0.3, FAR: 1400, JR: 16 };
  let laneMat = null;
  function laneMaterial() {
    if (laneMat) return laneMat;
    const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, 128, 256);
    const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(90,200,255,0.95)'); g.addColorStop(1, 'rgba(40,120,255,0.35)');
    x.strokeStyle = g; x.lineWidth = 16; x.lineCap = 'round'; x.lineJoin = 'round';
    for (const y0 of [40, 168]) { x.beginPath(); x.moveTo(22, y0 + 56); x.lineTo(64, y0); x.lineTo(106, y0 + 56); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    return laneMat = new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  }
  function highway(HZ, R0) {
    const k = new Kit(), { W, LANE, Y, FAR, JR } = HW, SR = STATION.D2 + 5.2;
    const toStation = Mats.label('SUPPLY STATION', 1024, 160, { bg: '#1d4f8c', edge: '#ffffff', fg: '#ffffff' });
    const toHomes = Mats.label('HOME DECKS', 1024, 160, { bg: '#2d6a3a', edge: '#ffffff', fg: '#ffffff' });
    const pieces = [[-FAR, -SR], [SR, HZ - JR], [HZ + JR, FAR]];
    for (const [z0, z1] of pieces) {
      const L = z1 - z0, cz = (z0 + z1) / 2;
      k.box(M().hullDark, W, 0.6, L, 0, Y - 0.3, cz, 0, true); k.box(M().deck, W - 0.6, 0.02, L, 0, Y + 0.01, cz);
      for (const sx of [-1, 1]) {
        // the lane: chevrons painted with a moving texture (uv v runs the way the lane goes)
        const g = new THREE.PlaneGeometry(LANE * 1.3, L), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), (uv.getY(i) - 0.5) * L / 5 * -sx);
        k.geo(laneMaterial(), g, sx * LANE, Y + 0.03, cz, -PI / 2, 0, 0);
        k.box(M().paintWhite, 0.14, 0.02, L, sx * (LANE + LANE * 0.65 + 0.1), Y + 0.025, cz);
        // barriers with light strips
        k.box(M().hull, 0.4, 1.1, L, sx * (W / 2 - 0.2), Y + 0.55, cz, 0, true); k.box(M().lightCool, 0.06, 0.08, L, sx * (W / 2 - 0.42), Y + 0.9, cz);
        k.box(M().hullDark, 0.5, 0.14, L, sx * (W / 2 - 0.2), Y + 1.15, cz);
      }
      // tall glass walls on both edges and down the middle, so the fast lanes keep you on them
      for (const sx of [-1, 1]) {
        const wx = sx * (W / 2 - 0.2); k.box(M().glass, 0.06, 4.2, L, wx, Y + 3.3, cz); k.col(0.5, 4.2, L, wx, Y + 3.3, cz);
        k.box(M().steelDark, 0.22, 0.16, L, wx, Y + 5.42, cz); k.box(M().lightCool, 0.08, 0.06, L, wx - sx * 0.12, Y + 5.36, cz);
        for (let z = z0 + 4; z < z1; z += 8) k.box(M().steelDark, 0.16, 4.3, 0.16, wx, Y + 3.3, z);
      }
      k.box(M().glass, 0.05, 3.0, L, 0, Y + 1.6, cz); k.col(0.3, 3.0, L, 0, Y + 1.6, cz); k.box(M().steelDark, 0.14, 0.12, L, 0, Y + 3.12, cz); k.box(M().paintYellow, 0.18, 0.3, L, 0, Y + 0.15, cz);
      for (let z = z0 + 4; z < z1; z += 8) k.box(M().steelDark, 0.12, 3.1, 0.12, 0, Y + 1.6, z);
      for (let z = z0 + 2; z < z1; z += 4) k.box(M().paintYellow, 0.16, 0.025, 2, 0, Y + 0.025, z); // the centre line
      for (let z = z0 + 10; z < z1; z += 20) for (const sx of [-1, 1]) k.box(M().lightAmber, 0.25, 0.25, 0.25, sx * (W / 2 + 0.2), Y - 0.3, z);
      // underside ribs
      for (let z = z0 + 5; z < z1; z += 10) k.box(M().steelDark, W + 0.6, 0.5, 0.5, 0, Y - 0.8, z);
      // gantries with direction signs
      for (let z = Math.ceil(z0 / 90) * 90 + 30; z < z1 - 20; z += 90) {
        for (const sx of [-1, 1]) k.box(M().steelDark, 0.5, 9, 0.5, sx * (W / 2 + 0.6), Y + 4.2, z, 0, true);
        k.box(M().steelDark, W + 1.8, 0.6, 0.6, 0, Y + 8.4, z); k.box(M().lightCool, W, 0.06, 0.3, 0, Y + 8.08, z);
        k.geo(toStation, new THREE.PlaneGeometry(5.6, 0.9), -LANE, Y + 7.3, z + 0.42, 0, 0, 0); // faces people coming along the station-bound lane (heading -z)
        k.geo(toHomes, new THREE.PlaneGeometry(5.6, 0.9), LANE, Y + 7.3, z - 0.42, 0, PI, 0);
        k.box(M().steelDark, 6, 1.1, 0.2, -LANE, Y + 7.3, z + 0.3); k.box(M().steelDark, 6, 1.1, 0.2, LANE, Y + 7.3, z - 0.3);
      }
    }
    // the junction: a round platform with walkways out to the six home decks
    k.cyl(M().hullDark, JR, JR - 1, 0.8, 0, Y - 0.4, HZ, 48); const fg = new THREE.CircleGeometry(JR - 0.3, 48); { const uv = fg.attributes.uv, ps = fg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i), ps.getY(i)); } k.geo(M().floorTile, fg, 0, Y + 0.01, HZ, -PI / 2);
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; k.col(JR * 0.77, 0.8, JR * 2 * 0.98, 0, Y - 0.4, HZ, a); }
    k.geo(laneMaterial(), new THREE.RingGeometry(JR - 2.4, JR - 1.6, 64), 0, Y + 0.03, HZ, -PI / 2);
    k.cyl(M().hullDark, 1.2, 1.6, 6, 0, Y + 3, HZ, 20); k.sphere(M().lightCool, 0.6, 0, Y + 6.4, HZ); k.col(2.4, 6, 2.4, 0, Y + 3, HZ);
    for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 + PI / 4; k.geo(i % 2 ? toHomes : toStation, new THREE.PlaneGeometry(2.8, 0.45), Math.sin(a) * 1.65, Y + 4.6, HZ + Math.cos(a) * 1.65, 0, a, 0); }
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * PI * 2; truss(k, 0, HZ, a, JR - 0.5, R0); }
    for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2; k.box(M().lightAmber, 0.3, 0.12, 0.3, Math.sin(a) * (JR - 0.2), Y + 0.06, HZ + Math.cos(a) * (JR - 0.2)); }
    return k;
  }
  // the elevator car: a round platform with a rail, a light ring and a button panel (origin at its floor)
  function liftCar() {
    const k = new Kit(), r = STATION.SHAFT - 0.3;
    k.cyl(M().steelDark, r, r, 0.3, 0, -0.15, 0, 40); k.cyl(M().deck, r - 0.05, r - 0.05, 0.02, 0, 0.01, 0, 40);
    k.geo(M().paintYellow, new THREE.RingGeometry(r - 0.25, r - 0.12, 48), 0, 0.02, 0, -PI / 2);
    k.geo(M().steel, new THREE.TorusGeometry(r - 0.05, 0.04, 6, 40, PI * 2 - PI / 2.5), 0, 1.0, 0, PI / 2, 0, PI / 2 + PI / 5);
    k.cyl(M().steelDark, r, r, 0.2, 0, 3.1, 0, 40); k.geo(M().lightCool, new THREE.TorusGeometry(r - 0.4, 0.05, 6, 40), 0, 2.98, 0, PI / 2);
    k.box(M().steelDark, 0.5, 1.1, 0.12, 0, 1.15, -r + 0.12); k.box(M().screen, 0.36, 0.8, 0.02, 0, 1.2, -r + 0.19);
    for (const a of [PI * 0.35, PI * 0.75, PI * 1.25, PI * 1.65]) k.box(M().steel, 0.1, 3.0, 0.1, Math.sin(a) * (r - 0.05), 1.5, Math.cos(a) * (r - 0.05));
    return k.build();
  }

  // ---------- a mooring deck (one plot) ----------
  // In plot space: x -32..32, z 0..120, top at y = 0. Steel plates on a girder frame, a low lip with lamps.
  function deck(W, D, CZ) {
    const k = new Kit();
    k.box(M().hull, W, 1.0, D, 0, -0.5, D / 2, 0, true);
    // walkways of tread plate, with yellow edges
    for (const [w, d, x, z] of [[4, D - 1, 0, D / 2], [W - 1, 3, 0, CZ + 26], [W - 1, 3, 0, D * 0.72]]) { k.box(M().deck, w, 0.02, d, x, 0.01, z); for (const s of [-1, 1]) w > d ? k.box(M().paintYellow, w, 0.025, 0.12, x, 0.015, z + s * (d / 2 - 0.06)) : k.box(M().paintYellow, 0.12, 0.025, d, x + s * (w / 2 - 0.06), 0.015, z); }
    for (const s of [-1, 1]) { k.box(M().hullDark, 0.5, 0.3, D, s * (W / 2 - 0.25), 0.15, D / 2, 0, true); k.box(M().paintYellow, 0.06, 0.08, D, s * (W / 2 - 0.5), 0.26, D / 2); }
    for (const z of [0.25, D - 0.25]) { k.box(M().hullDark, W, 0.3, 0.5, 0, 0.15, z, 0, true); k.box(M().paintYellow, W, 0.08, 0.06, 0, 0.26, z + (z < 1 ? 0.25 : -0.25)); }
    for (let z = 4; z < D; z += 8) for (const s of [-1, 1]) k.box(M().lightAmber, 0.22, 0.1, 0.22, s * (W / 2 - 0.25), 0.35, z);
    for (let x = -28; x <= 28; x += 8) k.box(M().lightAmber, 0.22, 0.1, 0.22, x, 0.35, D - 0.25);
    // girders underneath
    for (let x = -W / 2 + 2; x <= W / 2 - 1; x += 12) k.box(M().steelDark, 0.7, 1.6, D, x, -1.8, D / 2);
    for (let z = 2; z <= D - 2; z += 12) { k.box(M().steelDark, W - 2, 1.2, 0.6, 0, -1.6, z); for (let x = -W / 2 + 8; x < W / 2 - 6; x += 12) k.geo(M().steel, new THREE.BoxGeometry(0.2, 0.2, 13), x, -2.0, z + 6, 0, (x / 10) % 2 ? 0.6 : -0.6, 0); }
    // thruster pods at the corners keep it in place
    for (const x of [-W / 2 + 2, W / 2 - 2]) for (const z of [3, D - 3]) { k.box(M().hullDark, 2.4, 2.2, 2.4, x, -3.2, z); k.cyl(M().nozzle, 0.6, 0.85, 1.2, x, -4.8, z, 16); k.box(M().lightRed, 0.25, 0.25, 0.25, x, -2.0, z + (z < 10 ? -1.3 : 1.3)); }
    // a docking bollard where the walkway from the station arrives
    k.box(M().hullDark, 4, 2.4, 1.2, 0, -1.4, -0.6); k.box(M().lightCool, 3, 0.1, 0.1, 0, -0.15, -1.2);
    // guide lights from the walkway to the carrier's front door
    for (let z = 2; z < CZ - 14.5; z += 2) for (const sx of [-1, 1]) k.box(M().lightCool, 0.18, 0.05, 0.18, sx * 2.2, 0.03, z);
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

  return { FURN, FURN_IDS, EXT, EXT_IDS, CARRIER, DEPOT, carrier, depot, station, deck, doorLeaf, liftCar, STATION, placeKit, highway, HW, laneMaterial, salvage, ball, ballMaterial, gulper: () => Gulper.make(),
    furn(id) { const k = new Kit(); k.soft = 0.022; FURN[id].b(k); if (!FURN[id].flat) k.col(FURN[id].w, FURN[id].h, FURN[id].d, 0, FURN[id].h / 2, 0); return k; },
    ext(id) { const k = new Kit(); EXT[id].b(k); return k; } };
})();
