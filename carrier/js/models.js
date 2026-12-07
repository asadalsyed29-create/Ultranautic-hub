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
  // A tall round tower floating at the middle of the ring: six decks stacked up, a glass elevator in the middle,
  // a furniture section on every deck. The bottom deck (the lobby, floor at y = 0) has an airlock facing every plot
  // and a walkway truss out to each deck. Deck d's floor is at y = d * DH.
  const STATION = { R: 20, DH: 7, N: 6, SHAFT: 2.75, DOOR: 0, SECTIONS: [
    { name: 'Lobby', color: 0xd6a028, items: ['lamp', 'plant', 'rug', 'chair', 'crate', 'heater'] },
    { name: 'Bedrooms', color: 0x6a8cc8, items: ['bed', 'bunk', 'locker', 'rug', 'lamp', 'cabinet', 'heater'] },
    { name: 'Living rooms', color: 0xc8785a, items: ['couch', 'armchair', 'tv', 'bookcase', 'shelf', 'rug', 'lamp'] },
    { name: 'Kitchen and dining', color: 0x7ab070, items: ['table', 'chair', 'stool', 'fridge', 'stove', 'cabinet', 'bench'] },
    { name: 'Workshop and storage', color: 0xc8a050, items: ['desk', 'console', 'crate', 'barrel', 'tank', 'generator', 'locker', 'bench'] },
    { name: 'Garden', color: 0x58a878, items: ['plant', 'tree', 'planter', 'bench', 'lamp', 'tank'] },
  ] };
  function station(R0) {
    const k = new Kit(), { R, DH, N, SHAFT } = STATION, T = 0.6, SEG = 24, TOP = N * DH;
    const segW = 2 * PI * R / SEG + 0.06;
    DEPOT.stands = [];
    for (let d = 0; d < N; d++) {
      const y0 = d * DH, sec = STATION.SECTIONS[d];
      const accent = new THREE.MeshStandardMaterial({ color: sec.color, roughness: 0.6, metalness: 0.1 });
      // floor: a ring around the elevator shaft
      const fl = new THREE.RingGeometry(SHAFT + 0.15, R - 0.05, 64, 1); { const uv = fl.attributes.uv, ps = fl.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i), ps.getY(i)); }
      k.geo(M().floorTile, fl, 0, y0 + 0.01, 0, -PI / 2);
      const under = new THREE.RingGeometry(SHAFT + 0.15, R, 64, 1); k.geo(M().wall, under, 0, y0 - 0.4, 0, PI / 2);
      k.geo(M().steelDark, new THREE.CylinderGeometry(SHAFT + 0.15, SHAFT + 0.15, 0.42, 48, 1, true), 0, y0 - 0.2, 0);
      for (let j = 0; j < SEG; j++) { const a = (j + 0.5) / SEG * PI * 2, rm = (SHAFT + 0.15 + R) / 2; k.col(5.3, d ? 0.4 : 1.0, R - SHAFT - 0.15, Math.sin(a) * rm, y0 - (d ? 0.2 : 0.5), Math.cos(a) * rm, a); }
      for (let i = 0; i < 6; i++) k.inside(2 * (R - 0.4), DH - 0.2, 8.2, 0, y0 + DH / 2 - 0.1, 0, i * PI / 6);
      // a coloured band round the floor, the section's colour
      k.geo(accent, new THREE.RingGeometry(R - 2.2, R - 1.7, 96), 0, y0 + 0.02, 0, -PI / 2);
      k.geo(accent, new THREE.RingGeometry(SHAFT + 0.6, SHAFT + 1.0, 64), 0, y0 + 0.02, 0, -PI / 2);
      // walls: window panels, an airlock on every 4th on the lobby deck
      for (let j = 0; j < SEG; j++) {
        const a = j / SEG * PI * 2, x = Math.sin(a) * R, z = Math.cos(a) * R, ry = a, ox = Math.sin(a) * (R + T / 4), oz = Math.cos(a) * (R + T / 4), ix = Math.sin(a) * (R - T / 4), iz = Math.cos(a) * (R - T / 4);
        const W2 = (ya, yb, wm) => { k.box(M().hull, segW, yb - ya, T / 2, ox, y0 + (ya + yb) / 2, oz, ry); k.box(wm || M().wall, segW, yb - ya, T / 2, ix, y0 + (ya + yb) / 2, iz, ry); k.col(segW, yb - ya, T, x, y0 + (ya + yb) / 2, z, ry); };
        if (d === 0 && j % 4 === 0) {
          const dw = 3.2, dh = 3.4, side = (segW - dw) / 2;
          for (const sx of [-1, 1]) { const px = x + Math.cos(a) * sx * (dw / 2 + side / 2), pz = z - Math.sin(a) * sx * (dw / 2 + side / 2); k.box(M().hull, side, DH, T, px, DH / 2, pz, ry, true); k.box(M().steelDark, 0.2, dh, T + 0.1, x + Math.cos(a) * sx * (dw / 2 + 0.1), dh / 2, z - Math.sin(a) * sx * (dw / 2 + 0.1), ry); }
          k.box(M().hull, dw, DH - dh, T, x, dh + (DH - dh) / 2, z, ry, true); k.box(M().paintYellow, dw + 0.4, 0.15, T + 0.1, x, dh + 0.07, z, ry);
          airlockShell(k, { ox: Math.sin(a) * (R + T / 2), oz: Math.cos(a) * (R + T / 2), ry, F: 0, L: 4.4, W: 3.8, H: 3.9, ow: 2.6, oh: 3.2, iw: 3.2, ih: 3.4 });
          continue;
        }
        if (j % 2) { W2(0, 1.4); W2(4.4, DH); k.box(M().glass, segW, 3.0, 0.04, x, y0 + 2.9, z, ry); k.col(segW, 3.0, T, x, y0 + 2.9, z, ry); k.box(M().steelDark, segW, 0.12, T + 0.06, x, y0 + 1.4, z, ry); k.box(M().steelDark, segW, 0.12, T + 0.06, x, y0 + 4.4, z, ry); }
        else W2(0, DH);
        k.box(M().steelDark, 0.3, DH, 0.3, Math.sin(a + PI / SEG) * (R - 0.2), y0 + DH / 2, Math.cos(a + PI / SEG) * (R - 0.2), ry + PI / SEG);
      }
      // outside: a rim between decks with running lights
      k.geo(M().hullDark, new THREE.CylinderGeometry(R + 0.7, R + 0.7, 0.6, 64, 1, true), 0, y0 + 0.1, 0);
      for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + PI / 8; k.box(M().lightAmber, 0.3, 0.2, 0.2, Math.sin(a) * (R + 0.75), y0 + 0.1, Math.cos(a) * (R + 0.75)); }
      // ceiling lights (the underside of the deck above)
      for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 + PI / 12; k.box(M().lightWarm, 3.2, 0.05, 0.45, Math.sin(a) * 12, y0 + DH - 0.43, Math.cos(a) * 12, a + PI / 2); k.box(M().lightWarm, 2.0, 0.05, 0.35, Math.sin(a) * 6.5, y0 + DH - 0.43, Math.cos(a) * 6.5, a + PI / 2); }
      // section signs: over the elevator door and on four walls
      const label = Mats.label(d === 0 ? 'LOBBY' : `DECK ${d + 1}  ·  ${sec.name.toUpperCase()}`, 1024, 128, { bg: '#22272b', edge: '#' + sec.color.toString(16).padStart(6, '0'), fg: '#ece6d4' });
      k.geo(label, new THREE.PlaneGeometry(4.6, 0.58), 0, y0 + 3.55, SHAFT + 0.2, 0, 0, 0);
      for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 + PI / 4; k.geo(label, new THREE.PlaneGeometry(6, 0.75), Math.sin(a) * (R - 0.33), y0 + 5.4, Math.cos(a) * (R - 0.33), 0, a + PI, 0); }
      // stands: in a ring, leaving the way to the elevator door clear
      const ns = d === 0 ? 6 : 8;
      for (let i = 0; i < ns; i++) {
        const a = (i + 0.5) / ns * PI * 2 + (d === 0 ? PI / 6 : 0), x = Math.sin(a) * 12.5, z = Math.cos(a) * 12.5, y = y0;
        k.cyl(M().steelDark, 1.4, 1.5, 0.4, x, y + 0.2, z, 24); k.cyl(M().deck, 1.32, 1.32, 0.02, x, y + 0.41, z, 24);
        k.geo(accent, new THREE.TorusGeometry(1.42, 0.04, 6, 40), x, y + 0.39, z, PI / 2);
        k.col(2.6, 0.4, 2.6, x, y + 0.2, z);
        DEPOT.stands.push({ x, y: y + 0.42, z, a, deck: d, sec: d });
      }
      if (d === 0) { // lobby counter and a directory board
        k.cyl(M().hullDark, 2.2, 2.4, 1.1, 7, 0.55, -6, 32); k.cyl(M().oak, 2.4, 2.4, 0.08, 7, 1.14, -6, 32); k.col(4.6, 1.2, 4.6, 7, 0.6, -6);
        k.box(M().screen, 1.4, 0.8, 0.06, 7, 1.85, -7.6); k.box(M().steelDark, 0.1, 0.7, 0.1, 7, 1.4, -7.5);
        const dir = Mats.label('DECK 2 BEDROOMS   ·   DECK 3 LIVING ROOMS   ·   DECK 4 KITCHEN AND DINING   ·   DECK 5 WORKSHOP AND STORAGE   ·   DECK 6 GARDEN', 2048, 96, { bg: '#22272b', edge: '#d6a028', fg: '#ece6d4' });
        k.geo(dir, new THREE.PlaneGeometry(12, 0.56), 0, 5.2, SHAFT + 0.25, 0, 0, 0);
      }
      if (d === N - 1) for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; k.sphere(M().leafDark, 0.8 + (i % 3) * 0.3, Math.sin(a) * 17.5, y0 + 0.6, Math.cos(a) * 17.5, 1.2, 0.8, 1.2, 10); }
    }
    // the elevator shaft: a glass tube with a frame ring at every deck, solid except the door side
    k.geo(M().glass, new THREE.CylinderGeometry(SHAFT, SHAFT, TOP, 40, 1, true, PI / 6, PI * 2 - PI / 3), 0, TOP / 2, 0);
    for (let d = 0; d <= N; d++) { k.geo(M().steelDark, new THREE.TorusGeometry(SHAFT + 0.05, 0.12, 6, 40), 0, d * DH + (d ? -0.05 : 0.1), 0, PI / 2); k.geo(M().steelDark, new THREE.TorusGeometry(SHAFT + 0.05, 0.08, 6, 40), 0, d * DH + 3.0, 0, PI / 2); }
    for (const a of [PI * 0.35, PI * 0.75, PI * 1.25, PI * 1.65]) k.box(M().steel, 0.16, TOP, 0.16, Math.sin(a) * (SHAFT - 0.05), TOP / 2, Math.cos(a) * (SHAFT - 0.05));
    for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * PI * 2; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < PI / 6) continue; k.col(1.15, TOP, 0.25, Math.sin(a) * (SHAFT + 0.1), TOP / 2, Math.cos(a) * (SHAFT + 0.1), a); }
    for (const sx of [-1, 1]) k.box(M().paintYellow, 0.14, TOP, 0.2, Math.sin(sx * PI / 6) * SHAFT, TOP / 2, Math.cos(sx * PI / 6) * SHAFT, sx * PI / 6);
    // roof: a dome, the spire, dishes, solar wings
    k.geo(M().wall, new THREE.CircleGeometry(R, 48), 0, TOP - 0.05, 0, PI / 2);
    k.geo(M().hull, new THREE.SphereGeometry(R + 0.5, 48, 16, 0, PI * 2, 0, PI / 2), 0, TOP, 0, 0, 0, 0, 1, 0.3, 1);
    k.geo(M().hullDark, new THREE.CylinderGeometry(R + 0.8, R + 0.8, 0.6, 64, 1, true), 0, TOP + 0.1, 0);
    k.col(2 * R, 1, 2 * R, 0, TOP + 0.5, 0); k.col(2 * R, 1, 2 * R, 0, TOP + 0.5, 0, PI / 4);
    k.cyl(M().hullDark, 2.6, 3.6, 2.4, 0, TOP + 6.6, 0, 24); k.cyl(M().steel, 0.2, 0.32, 18, 0, TOP + 15, 0, 10); k.box(M().lightRed, 0.45, 0.45, 0.45, 0, TOP + 24.2, 0);
    for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2 + 0.4; k.geo(M().steel, new THREE.SphereGeometry(2, 20, 8, 0, PI * 2, 0, PI / 2.6), Math.sin(a) * 8, TOP + 6.2, Math.cos(a) * 8, -0.9, a, 0); k.cyl(M().steelDark, 0.12, 0.12, 2.6, Math.sin(a) * 8, TOP + 5.1, Math.cos(a) * 8, 8); }
    const sol = M().solar;
    for (const sx of [-1, 1]) { k.box(M().steelDark, 34, 0.36, 0.36, sx * 18, TOP + 12, 0); for (let i = 0; i < 5; i++) { k.box(sol, 5.6, 0.08, 10, sx * (5 + i * 6.2), TOP + 12, 0); k.box(M().steelDark, 5.8, 0.1, 0.12, sx * (5 + i * 6.2), TOP + 12, 5.05); k.box(M().steelDark, 5.8, 0.1, 0.12, sx * (5 + i * 6.2), TOP + 12, -5.05); } }
    // outside signs high on the tower
    const sign = Mats.label('SUPPLY STATION', 1024, 160, { bg: '#22272b', edge: '#d6a028', fg: '#ece6d4' });
    for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 + PI / 4; k.geo(sign, new THREE.PlaneGeometry(14, 2.2), Math.sin(a) * (R + 0.65), TOP - 3, Math.cos(a) * (R + 0.65), 0, a, 0); }
    // underside: a tapering keel with tanks and a light
    k.cyl(M().hullDark, R + 0.5, 7, 7, 0, -4.4, 0, 48); k.cyl(M().hull, 7, 3, 6, 0, -10.8, 0, 32); k.cyl(M().steelDark, 0.28, 0.28, 18, 0, -21, 0, 8); k.box(M().lightRed, 0.4, 0.4, 0.4, 0, -30, 0);
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + PI / 6; k.sphere(M().paintWhite, 2.6, Math.sin(a) * 12, -5, Math.cos(a) * 12, 1, 1, 1, 20); }
    // walkway trusses out to each plot deck
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * PI * 2, r0 = R + 0.6 + 4.8, r1 = R0 || 100, L = r1 - r0, cx = Math.sin(a) * (r0 + L / 2), cz = Math.cos(a) * (r0 + L / 2);
      for (const sx of [-1, 1]) for (const yy of [-0.4, -2.4]) k.box(M().steelDark, 0.25, 0.25, L, cx + Math.cos(a) * sx * 1.4, yy, cz - Math.sin(a) * sx * 1.4, a);
      for (let dd = 0; dd < L; dd += 3) { const px = Math.sin(a) * (r0 + dd), pz = Math.cos(a) * (r0 + dd); k.box(M().steel, 2.9, 0.12, 0.12, px, -0.4, pz, a); k.box(M().steel, 2.9, 0.12, 0.12, px, -2.4, pz, a); for (const sx of [-1, 1]) k.geo(M().steel, new THREE.BoxGeometry(0.1, 2.3, 0.1), px + Math.cos(a) * sx * 1.4, -1.4, pz - Math.sin(a) * sx * 1.4, 0.6, a, 0); }
      k.col(3.0, 2.4, L, cx, -1.4, cz, a);
      for (let dd = 6; dd < L; dd += 12) k.box(M().lightAmber, 0.2, 0.2, 0.2, Math.sin(a) * (r0 + dd), -0.2, Math.cos(a) * (r0 + dd));
    }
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

  return { FURN, FURN_IDS, EXT, EXT_IDS, CARRIER, DEPOT, carrier, depot, station, deck, doorLeaf, liftCar, STATION, salvage, ball, ballMaterial, gulper: () => Gulper.make(),
    furn(id) { const k = new Kit(); FURN[id].b(k); if (!FURN[id].flat) k.col(FURN[id].w, FURN[id].h, FURN[id].d, 0, FURN[id].h / 2, 0); return k; },
    ext(id) { const k = new Kit(); EXT[id].b(k); return k; } };
})();
