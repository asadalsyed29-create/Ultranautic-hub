// More furniture for the Supply Station decks. Same rules as Models.FURN: w,d,h = collider size,
// models stand on y = 0 and face -z (their back is +z). Built from parts, nothing to download.
const FurnMore = (() => {
  const M = () => Mats.M, PI = Math.PI;
  const legs4 = (k, mat, w, d, h, t, y0) => { for (const x of [-w / 2 + t, w / 2 - t]) for (const z of [-d / 2 + t, d / 2 - t]) k.box(mat, t, h, t, x, (y0 || 0) + h / 2, z); };
  const leaves = (k, seed, n, cx, cy, cz, rad, hgt, sz) => { const r = Tex.rng(seed); for (let i = 0; i < n; i++) { const a = r() * PI * 2, rr = r() * rad, y = cy + r() * hgt, g = new THREE.PlaneGeometry(sz * 0.55, sz); g.translate(0, sz * 0.4, 0); k.geo(i % 3 ? M().leaf : M().leafDark, g, cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr, (r() - 0.5) * 1.6, a, (r() - 0.5) * 1.6); } };
  const handle = (k, x, y, z, h) => k.box(M().chrome, 0.025, h || 0.12, 0.03, x, y, z);

  return {
    // ---- bedrooms ----
    double: { name: 'Double bed', w: 2.0, d: 2.3, h: 1.2, stock: 2, b(k) {
      k.box(M().fabricGrey, 2.0, 0.36, 2.2, 0, 0.26, 0); k.box(M().fabricGrey, 2.1, 1.2, 0.16, 0, 0.6, 1.08);
      for (let i = 0; i < 6; i++) k.sphere(M().fabricGrey, 0.03, -0.8 + i * 0.32, 0.95, 0.99, 1, 1, 0.5, 6);
      k.box(M().linen, 1.9, 0.24, 2.05, 0, 0.56, -0.04); k.box(M().fabricRed, 1.96, 0.07, 1.3, 0, 0.7, -0.38); k.box(M().fabricRed, 1.96, 0.3, 0.05, 0, 0.56, -1.04);
      for (const x of [-0.48, 0.48]) k.geo(M().linen, new THREE.CapsuleGeometry(0.17, 0.5, 4, 10), x, 0.82, 0.74, 0, 0, PI / 2);
      for (const x of [-0.9, 0.9]) for (const z of [-1.0, 1.0]) k.cyl(M().walnut, 0.035, 0.03, 0.08, x, 0.04, z, 8);
    } },
    wardrobe: { name: 'Wardrobe', w: 1.6, d: 0.62, h: 2.2, stock: 2, b(k) {
      k.box(M().oak, 1.6, 2.1, 0.6, 0, 1.1, 0); k.box(M().walnut, 1.66, 0.06, 0.64, 0, 2.18, 0); k.box(M().walnut, 1.6, 0.06, 0.6, 0, 0.03, 0);
      for (const x of [-0.4, 0.4]) { k.box(M().oak, 0.77, 1.9, 0.03, x, 1.12, -0.31); k.box(M().walnut, 0.6, 1.6, 0.01, x, 1.15, -0.327); handle(k, x + (x < 0 ? 0.32 : -0.32), 1.15, -0.34, 0.3); }
    } },
    nightstand: { name: 'Nightstand', w: 0.5, d: 0.42, h: 0.95, stock: 4, b(k) {
      k.box(M().walnut, 0.5, 0.55, 0.42, 0, 0.33, 0); legs4(k, M().walnut, 0.48, 0.4, 0.06, 0.04);
      for (const y of [0.22, 0.45]) { k.box(M().oak, 0.44, 0.19, 0.02, 0, y, -0.215); handle(k, 0, y, -0.23, 0.02); }
      k.cyl(M().ceramic, 0.07, 0.09, 0.16, 0.1, 0.69, 0.05, 14); k.cyl(M().linen, 0.09, 0.13, 0.15, 0.1, 0.86, 0.05, 16); k.sphere(M().lightWarm, 0.04, 0.1, 0.82, 0.05);
    } },
    dresser: { name: 'Dresser', w: 1.4, d: 0.5, h: 1.5, stock: 2, b(k) {
      k.box(M().pine, 1.4, 0.86, 0.5, 0, 0.5, 0); legs4(k, M().walnut, 1.36, 0.46, 0.08, 0.05);
      for (let i = 0; i < 3; i++) for (const x of [-0.35, 0.35]) { k.box(M().pine, 0.66, 0.24, 0.02, x, 0.24 + i * 0.27, -0.255); handle(k, x, 0.24 + i * 0.27, -0.27, 0.025); }
      k.box(M().walnut, 0.9, 0.62, 0.04, 0, 1.24, 0.2); k.box(M().mirror, 0.8, 0.52, 0.01, 0, 1.24, 0.177);
    } },
    vanity: { name: 'Vanity table', w: 1.1, d: 0.5, h: 1.6, stock: 2, b(k) {
      k.box(M().paintWhite, 1.1, 0.04, 0.5, 0, 0.76, 0); legs4(k, M().paintWhite, 1.06, 0.46, 0.74, 0.04); k.box(M().paintWhite, 0.4, 0.16, 0.44, 0.3, 0.66, 0);
      k.geo(M().brass, new THREE.TorusGeometry(0.36, 0.025, 8, 40), 0, 1.2, 0.2); k.geo(M().mirror, new THREE.CircleGeometry(0.35, 40), 0, 1.2, 0.19, 0, PI, 0);
      k.cyl(M().chrome, 0.02, 0.02, 0.1, -0.3, 0.83, -0.05, 8); k.cyl(M().fabricRed, 0.03, 0.03, 0.06, -0.2, 0.81, -0.08, 8);
    } },
    crib: { name: 'Cot', w: 1.3, d: 0.75, h: 1.0, stock: 2, b(k) {
      legs4(k, M().paintWhite, 1.3, 0.75, 1.0, 0.05); k.box(M().paintWhite, 1.24, 0.06, 0.7, 0, 0.32, 0); k.box(M().linen, 1.18, 0.1, 0.64, 0, 0.4, 0);
      for (const z of [-0.36, 0.36]) { k.box(M().paintWhite, 1.3, 0.04, 0.04, 0, 0.96, z); for (let x = -0.55; x < 0.6; x += 0.1) k.box(M().paintWhite, 0.02, 0.6, 0.02, x, 0.66, z); }
      k.sphere(M().fabricBlue, 0.1, -0.35, 0.53, 0.1, 1, 0.8, 1, 12);
    } },
    // ---- bathrooms ----
    toilet: { name: 'Toilet', w: 0.45, d: 0.72, h: 0.85, stock: 3, b(k) {
      k.cyl(M().plastic, 0.16, 0.13, 0.36, 0, 0.18, -0.05, 18); k.geo(M().plastic, new THREE.TorusGeometry(0.17, 0.035, 8, 26), 0, 0.4, -0.1, PI / 2, 0, 0, 1, 1.25, 1);
      k.box(M().plastic, 0.42, 0.42, 0.18, 0, 0.62, 0.25); k.box(M().plastic, 0.44, 0.03, 0.2, 0, 0.84, 0.25); k.box(M().chrome, 0.06, 0.02, 0.03, -0.14, 0.8, 0.14);
    } },
    shower: { name: 'Shower', w: 1.0, d: 1.0, h: 2.2, stock: 2, b(k) {
      k.box(M().plastic, 1.0, 0.12, 1.0, 0, 0.06, 0); k.box(M().paintWhite, 1.0, 2.1, 0.06, 0, 1.11, 0.47); k.box(M().paintWhite, 0.06, 2.1, 1.0, 0.47, 1.11, 0);
      k.box(M().glass, 0.02, 1.9, 0.94, -0.48, 1.07, 0); k.box(M().glass, 0.94, 1.9, 0.02, 0, 1.07, -0.48); k.box(M().chrome, 0.03, 1.95, 0.03, -0.48, 1.07, -0.48);
      k.cyl(M().chrome, 0.015, 0.015, 0.4, 0, 1.95, 0.25, 8, PI / 2); k.cyl(M().chrome, 0.1, 0.08, 0.03, 0, 1.94, 0.05, 18); k.cyl(M().chrome, 0.03, 0.03, 0.06, 0.2, 1.1, 0.43, 10, PI / 2);
    } },
    bathtub: { name: 'Bathtub', w: 1.7, d: 0.8, h: 0.6, stock: 2, b(k) {
      k.box(M().plastic, 1.7, 0.5, 0.8, 0, 0.3, 0); k.box(M().water, 1.5, 0.02, 0.6, 0, 0.47, 0); k.box(M().plastic, 1.72, 0.06, 0.82, 0, 0.55, 0);
      for (const x of [-0.84, 0.84]) k.box(M().plastic, 0.1, 0.06, 0.82, x, 0.55, 0); for (const z of [-0.39, 0.39]) k.box(M().plastic, 1.7, 0.06, 0.06, 0, 0.55, z);
      for (const x of [-0.75, 0.75]) for (const z of [-0.32, 0.32]) k.sphere(M().brass, 0.05, x, 0.04, z, 1, 1, 1, 8);
      k.cyl(M().chrome, 0.02, 0.02, 0.25, 0.75, 0.68, 0.3, 8); k.cyl(M().chrome, 0.015, 0.015, 0.14, 0.75, 0.8, 0.24, 8, PI / 2);
    } },
    basin: { name: 'Wash basin', w: 0.7, d: 0.5, h: 1.8, stock: 3, b(k) {
      k.box(M().walnut, 0.7, 0.75, 0.48, 0, 0.42, 0); k.box(M().marble, 0.72, 0.04, 0.5, 0, 0.82, 0); k.cyl(M().plastic, 0.2, 0.15, 0.1, 0, 0.88, -0.02, 22);
      k.box(M().walnut, 0.66, 0.64, 0.02, 0, 0.42, -0.245); handle(k, 0, 0.62, -0.26, 0.02);
      k.cyl(M().chrome, 0.02, 0.02, 0.2, 0, 0.95, 0.16, 8); k.cyl(M().chrome, 0.015, 0.015, 0.14, 0, 1.04, 0.1, 8, PI / 2);
      k.box(M().walnut, 0.6, 0.8, 0.03, 0, 1.4, 0.23); k.box(M().mirror, 0.54, 0.74, 0.01, 0, 1.4, 0.215); k.box(M().lightWarm, 0.5, 0.03, 0.04, 0, 1.83, 0.2);
    } },
    washer: { name: 'Washing machine', w: 0.62, d: 0.62, h: 0.88, stock: 2, b(k) {
      k.box(M().paintWhite, 0.62, 0.86, 0.6, 0, 0.44, 0); k.geo(M().chrome, new THREE.TorusGeometry(0.19, 0.03, 8, 30), 0, 0.42, -0.3); k.geo(M().glass, new THREE.CircleGeometry(0.18, 30), 0, 0.42, -0.31, 0, PI, 0);
      k.cyl(M().steelDark, 0.17, 0.17, 0.02, 0, 0.42, -0.24, 24, PI / 2); k.box(M().steelDark, 0.58, 0.12, 0.01, 0, 0.78, -0.302); k.cyl(M().chrome, 0.035, 0.035, 0.03, 0.18, 0.78, -0.31, 14, PI / 2); k.box(M().screen, 0.14, 0.05, 0.01, -0.1, 0.78, -0.31);
    } },
    // ---- living rooms ----
    sofa: { name: 'Corner sofa', w: 2.6, d: 1.9, h: 0.85, stock: 1, b(k) {
      const m = M().fabricBlue; k.box(m, 2.6, 0.4, 0.95, 0, 0.26, 0.47); k.box(m, 0.95, 0.4, 1.0, 0.82, 0.26, -0.45);
      k.box(m, 2.6, 0.5, 0.2, 0, 0.66, 0.85); k.box(m, 0.2, 0.56, 0.95, -1.2, 0.34, 0.47); k.box(m, 0.2, 0.56, 1.9, 1.2, 0.34, 0);
      for (const x of [-0.8, 0.0]) k.box(m, 0.78, 0.12, 0.72, x, 0.52, 0.38); k.box(m, 0.72, 0.12, 1.66, 0.7, 0.52, -0.1);
      for (let i = 0; i < 3; i++) k.box(M().linen, 0.36, 0.34, 0.12, -0.7 + i * 0.7, 0.75, 0.68, 0.1);
    } },
    coffeetable: { name: 'Coffee table', w: 1.2, d: 0.65, h: 0.42, stock: 3, b(k) {
      k.box(M().walnut, 1.2, 0.05, 0.65, 0, 0.4, 0); k.box(M().walnut, 1.1, 0.03, 0.55, 0, 0.12, 0); legs4(k, M().walnut, 1.14, 0.6, 0.38, 0.05);
      k.box(M().fabricRed, 0.22, 0.04, 0.3, -0.3, 0.44, 0, 0.3); k.cyl(M().ceramic, 0.05, 0.04, 0.1, 0.3, 0.47, 0.05, 12); k.sphere(M().leaf, 0.06, 0.3, 0.55, 0.05, 1, 1, 1, 8);
    } },
    beanbag: { name: 'Beanbag', w: 0.9, d: 0.9, h: 0.75, stock: 4, b(k) {
      k.sphere(M().fabricRed, 0.45, 0, 0.3, 0, 1, 0.68, 1, 20); k.sphere(M().fabricRed, 0.34, 0, 0.5, 0.18, 1, 0.75, 0.6, 18);
    } },
    recliner: { name: 'Recliner', w: 0.95, d: 1.3, h: 1.05, stock: 2, b(k) {
      const m = M().leather; k.box(m, 0.8, 0.42, 0.85, 0, 0.28, 0.1); k.box(m, 0.8, 0.12, 0.7, 0, 0.55, 0.06);
      k.geo(m, new THREE.BoxGeometry(0.8, 0.75, 0.2), 0, 0.82, 0.48, -0.32); k.geo(m, new THREE.BoxGeometry(0.76, 0.08, 0.45), 0, 0.42, -0.5, 0.25);
      for (const x of [-0.44, 0.44]) k.box(m, 0.16, 0.55, 0.85, x, 0.38, 0.1); k.box(M().fabricGrey, 0.5, 0.2, 0.12, 0, 1.06, 0.6, 0);
    } },
    sideboard: { name: 'Sideboard', w: 1.8, d: 0.45, h: 0.8, stock: 2, b(k) {
      k.box(M().walnut, 1.8, 0.6, 0.45, 0, 0.45, 0); for (const x of [-0.8, 0.8]) for (const z of [-0.18, 0.18]) k.cyl(M().brass, 0.02, 0.015, 0.15, x, 0.075, z, 8);
      for (let i = 0; i < 3; i++) { k.box(M().oak, 0.56, 0.54, 0.02, -0.6 + i * 0.6, 0.45, -0.226); handle(k, -0.6 + i * 0.6, 0.62, -0.24, 0.02); }
      k.cyl(M().ceramic, 0.09, 0.06, 0.28, -0.5, 0.89, 0, 16); k.box(M().walnut, 0.3, 0.4, 0.03, 0.4, 0.95, 0.12, -0.1); k.box(M().paper, 0.24, 0.32, 0.01, 0.4, 0.95, 0.104, -0.1);
    } },
    fireplace: { name: 'Fireplace', w: 1.5, d: 0.5, h: 1.2, stock: 1, b(k) {
      k.box(M().marble, 1.5, 1.1, 0.5, 0, 0.55, 0); k.box(M().marble, 1.66, 0.08, 0.6, 0, 1.14, -0.02); k.box(M().black, 0.9, 0.62, 0.06, 0, 0.45, -0.23);
      const r = Tex.rng(77); for (let i = 0; i < 7; i++) { const g = new THREE.ConeGeometry(0.05 + r() * 0.04, 0.2 + r() * 0.2, 6); g.translate(0, 0.1, 0); k.geo(M().flame, g, -0.3 + i * 0.1, 0.24, -0.25); }
      k.box(M().walnut, 0.8, 0.07, 0.07, 0, 0.2, -0.26, 0.2);
    } },
    // ---- lounge and games ----
    arcade: { name: 'Arcade machine', w: 0.7, d: 0.8, h: 1.85, stock: 2, b(k) {
      k.box(M().black, 0.7, 1.0, 0.75, 0, 0.5, 0.02); k.box(M().black, 0.7, 0.85, 0.5, 0, 1.42, 0.15); k.geo(M().black, new THREE.BoxGeometry(0.7, 0.06, 0.4), 0, 1.02, -0.2, -0.2);
      for (const x of [-0.36, 0.36]) k.box(M().neonBlue, 0.02, 1.8, 0.04, x, 0.92, -0.32);
      k.geo(M().screen, new THREE.PlaneGeometry(0.56, 0.46), 0, 1.42, -0.105, -0.12, PI, 0); k.box(M().neonPink, 0.62, 0.14, 0.02, 0, 1.78, -0.1);
      k.cyl(M().chrome, 0.012, 0.012, 0.1, -0.15, 1.1, -0.23, 8); k.sphere(M().hullRed, 0.035, -0.15, 1.16, -0.23, 1, 1, 1, 8); for (let i = 0; i < 3; i++) k.cyl(i ? M().fabricBlue : M().paintYellow, 0.03, 0.03, 0.03, 0.05 + i * 0.09, 1.06, -0.24, 12);
    } },
    pooltable: { name: 'Pool table', w: 2.4, d: 1.4, h: 0.82, stock: 1, b(k) {
      k.box(M().walnut, 2.2, 0.22, 1.2, 0, 0.66, 0); k.box(M().felt, 2.0, 0.02, 1.0, 0, 0.78, 0);
      for (const z of [-0.56, 0.56]) k.box(M().walnut, 2.2, 0.08, 0.1, 0, 0.8, z); for (const x of [-1.06, 1.06]) k.box(M().walnut, 0.1, 0.08, 1.2, x, 0.8, 0);
      for (const x of [-0.95, 0.95]) for (const z of [-0.45, 0.45]) k.box(M().walnut, 0.14, 0.56, 0.14, x, 0.28, z);
      const r = Tex.rng(5), cols = [M().paintYellow, M().hullRed, M().fabricBlue, M().black, M().paintWhite, M().fabricGreen]; for (let i = 0; i < 9; i++) k.sphere(cols[i % 6], 0.03, -0.3 + (r() - 0.5) * 1.2, 0.82, (r() - 0.5) * 0.8, 1, 1, 1, 10);
      k.cyl(M().oak, 0.012, 0.008, 1.4, 0.3, 0.84, 0.2, 6, 0, PI / 2 - 0.02, 0.4);
    } },
    dartboard: { name: 'Dart board', w: 0.8, d: 0.4, h: 2.0, stock: 3, b(k) {
      k.box(M().walnut, 0.7, 1.9, 0.08, 0, 0.95, 0.12); k.box(M().steelDark, 0.6, 0.06, 0.5, 0, 0.03, 0.05);
      k.cyl(M().black, 0.24, 0.24, 0.04, 0, 1.6, 0.06, 32, PI / 2); for (const [r, m] of [[0.2, M().fabricRed], [0.14, M().linen], [0.08, M().fabricGreen], [0.02, M().hullRed]]) k.cyl(m, r, r, 0.042, 0, 1.6, 0.059, 32, PI / 2);
      for (let i = 0; i < 3; i++) k.cyl(M().brass, 0.006, 0.006, 0.12, -0.05 + i * 0.06, 1.62 - i * 0.04, -0.02, 6, PI / 2);
    } },
    jukebox: { name: 'Jukebox', w: 0.85, d: 0.6, h: 1.6, stock: 1, b(k) {
      k.box(M().walnut, 0.85, 1.1, 0.6, 0, 0.55, 0); k.geo(M().walnut, new THREE.CylinderGeometry(0.425, 0.425, 0.6, 30, 1, false, -PI / 2, PI), 0, 1.1, 0, PI / 2, 0, 0);
      k.geo(M().neonPink, new THREE.TorusGeometry(0.36, 0.025, 8, 30, PI), 0, 1.1, -0.31); k.box(M().glass, 0.6, 0.3, 0.02, 0, 1.0, -0.3); k.box(M().chrome, 0.6, 0.3, 0.02, 0, 0.55, -0.3);
      for (let x = -0.25; x < 0.3; x += 0.1) k.box(M().neonBlue, 0.02, 0.6, 0.02, x, 0.5, -0.31);
    } },
    cardtable: { name: 'Card table', w: 1.3, d: 1.3, h: 0.76, stock: 2, b(k) {
      k.cyl(M().felt, 0.62, 0.62, 0.04, 0, 0.74, 0, 36); k.geo(M().walnut, new THREE.TorusGeometry(0.64, 0.04, 8, 40), 0, 0.75, 0, PI / 2); k.cyl(M().walnut, 0.08, 0.1, 0.72, 0, 0.36, 0, 12); k.cyl(M().walnut, 0.35, 0.4, 0.04, 0, 0.02, 0, 24);
      const r = Tex.rng(3); for (let i = 0; i < 5; i++) k.box(M().paper, 0.06, 0.004, 0.09, (r() - 0.5) * 0.6, 0.765, (r() - 0.5) * 0.6, r() * 3); for (let i = 0; i < 4; i++) k.cyl(i & 1 ? M().hullRed : M().fabricBlue, 0.02, 0.02, 0.05 + i * 0.01, 0.25, 0.79, -0.2 + i * 0.05, 12);
    } },
    foosball: { name: 'Table football', w: 1.4, d: 0.75, h: 0.95, stock: 1, b(k) {
      k.box(M().walnut, 1.2, 0.2, 0.7, 0, 0.8, 0); k.box(M().felt, 1.12, 0.01, 0.62, 0, 0.72, 0); legs4(k, M().walnut, 1.1, 0.6, 0.7, 0.08);
      for (let i = 0; i < 6; i++) { const x = -0.48 + i * 0.19; k.cyl(M().chrome, 0.01, 0.01, 1.1, x, 0.86, 0, 8, PI / 2); for (let j = 0; j < 3; j++) k.box(i & 1 ? M().hullRed : M().fabricBlue, 0.04, 0.12, 0.04, x, 0.8, -0.2 + j * 0.2); }
    } },
    // ---- kitchens ----
    counter: { name: 'Kitchen counter', w: 1.8, d: 0.62, h: 0.92, stock: 3, b(k) {
      k.box(M().paintWhite, 1.8, 0.82, 0.58, 0, 0.47, 0); k.box(M().black, 1.8, 0.06, 0.5, 0, 0.03, 0.02); k.box(M().marble, 1.82, 0.04, 0.62, 0, 0.9, 0);
      for (let i = 0; i < 3; i++) { k.box(M().paintWhite, 0.58, 0.74, 0.02, -0.6 + i * 0.6, 0.47, -0.295); handle(k, -0.6 + i * 0.6, 0.78, -0.31, 0.02); }
      k.box(M().steelDark, 0.3, 0.02, 0.2, -0.5, 0.93, 0, 0.3); k.cyl(M().ceramic, 0.06, 0.05, 0.12, 0.5, 0.98, 0.1, 12);
    } },
    sink: { name: 'Kitchen sink', w: 1.2, d: 0.62, h: 1.2, stock: 2, b(k) {
      k.box(M().paintWhite, 1.2, 0.82, 0.58, 0, 0.47, 0); k.box(M().marble, 1.22, 0.04, 0.62, 0, 0.9, 0); k.box(M().chrome, 0.6, 0.02, 0.4, 0, 0.91, -0.02); k.box(M().steelDark, 0.56, 0.01, 0.36, 0, 0.915, -0.02);
      k.cyl(M().chrome, 0.02, 0.025, 0.3, 0, 1.06, 0.22, 10); k.geo(M().chrome, new THREE.TorusGeometry(0.1, 0.018, 6, 16, PI), 0, 1.2, 0.12, 0, PI / 2, 0);
      for (const x of [-0.3, 0.3]) { k.box(M().paintWhite, 0.58, 0.74, 0.02, x, 0.47, -0.295); handle(k, x, 0.78, -0.31, 0.02); }
    } },
    island: { name: 'Kitchen island', w: 2.0, d: 1.0, h: 0.95, stock: 1, b(k) {
      k.box(M().walnut, 1.8, 0.85, 0.8, 0, 0.47, 0); k.box(M().marble, 2.0, 0.05, 1.0, 0, 0.92, 0);
      for (let i = 0; i < 3; i++) { k.box(M().oak, 0.56, 0.74, 0.02, -0.6 + i * 0.6, 0.47, -0.405); handle(k, -0.6 + i * 0.6, 0.78, -0.42, 0.02); }
      k.cyl(M().ceramic, 0.18, 0.1, 0.1, 0.4, 1.0, 0.1, 18); for (let i = 0; i < 3; i++) k.sphere(i ? M().paintYellow : M().hullRed, 0.05, 0.36 + i * 0.05, 1.05, 0.1 - i * 0.03, 1, 1, 1, 10);
    } },
    microwave: { name: 'Microwave', w: 0.56, d: 0.4, h: 0.34, stock: 3, b(k) {
      k.box(M().steel, 0.56, 0.32, 0.4, 0, 0.17, 0); k.box(M().black, 0.38, 0.24, 0.01, -0.07, 0.17, -0.2); k.box(M().steelDark, 0.12, 0.26, 0.01, 0.2, 0.17, -0.205); k.box(M().screen, 0.08, 0.03, 0.01, 0.2, 0.26, -0.21);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) k.box(M().plastic, 0.02, 0.015, 0.01, 0.175 + i * 0.025, 0.12 + j * 0.03, -0.211);
    } },
    coffee: { name: 'Coffee machine', w: 0.4, d: 0.42, h: 0.5, stock: 3, b(k) {
      k.box(M().black, 0.36, 0.06, 0.38, 0, 0.03, 0); k.box(M().black, 0.36, 0.45, 0.14, 0, 0.25, 0.12); k.box(M().chrome, 0.36, 0.14, 0.38, 0, 0.42, 0);
      k.cyl(M().ceramic, 0.04, 0.035, 0.08, 0, 0.1, -0.05, 12); k.cyl(M().chrome, 0.03, 0.02, 0.05, 0, 0.32, -0.05, 10); k.box(M().lightGreen, 0.02, 0.02, 0.01, 0.12, 0.45, -0.19);
    } },
    dishwasher: { name: 'Dishwasher', w: 0.6, d: 0.6, h: 0.86, stock: 2, b(k) {
      k.box(M().chrome, 0.6, 0.84, 0.58, 0, 0.43, 0); k.box(M().black, 0.58, 0.08, 0.01, 0, 0.78, -0.292); k.box(M().chrome, 0.4, 0.03, 0.04, 0, 0.7, -0.31); k.box(M().screen, 0.1, 0.03, 0.01, 0.18, 0.78, -0.3);
    } },
    // ---- dining ----
    roundtable: { name: 'Round table', w: 1.3, d: 1.3, h: 0.76, stock: 2, b(k) {
      k.cyl(M().oak, 0.65, 0.65, 0.05, 0, 0.74, 0, 40); k.cyl(M().oak, 0.06, 0.08, 0.7, 0, 0.36, 0, 12); for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; k.box(M().oak, 0.06, 0.06, 0.5, Math.sin(a) * 0.22, 0.04, Math.cos(a) * 0.22, a); }
      k.cyl(M().linen, 0.4, 0.4, 0.005, 0, 0.768, 0, 30); k.cyl(M().glass, 0.08, 0.06, 0.22, 0, 0.88, 0, 16); k.cyl(M().leaf, 0.008, 0.008, 0.3, 0, 0.92, 0, 5); k.sphere(M().flowerRed, 0.04, 0, 1.08, 0, 1, 1, 1, 8);
    } },
    barstool: { name: 'Bar stool', w: 0.42, d: 0.42, h: 1.05, stock: 4, b(k) {
      k.cyl(M().leather, 0.2, 0.2, 0.08, 0, 0.82, 0, 18); k.box(M().leather, 0.36, 0.22, 0.05, 0, 0.98, 0.17); k.cyl(M().chrome, 0.025, 0.025, 0.78, 0, 0.4, 0, 8); k.cyl(M().chrome, 0.2, 0.22, 0.03, 0, 0.015, 0, 20);
      k.geo(M().chrome, new THREE.TorusGeometry(0.15, 0.012, 6, 20), 0, 0.34, 0, PI / 2);
    } },
    booth: { name: 'Diner booth', w: 1.6, d: 1.8, h: 1.1, stock: 1, b(k) {
      for (const s of [-1, 1]) { k.box(M().fabricRed, 1.6, 0.45, 0.5, 0, 0.28, s * 0.62); k.box(M().fabricRed, 1.6, 0.7, 0.18, 0, 0.75, s * 0.85); k.box(M().chrome, 1.62, 0.04, 0.2, 0, 1.1, s * 0.85); }
      k.box(M().marble, 1.4, 0.04, 0.7, 0, 0.74, 0); k.cyl(M().chrome, 0.04, 0.04, 0.72, 0, 0.36, 0, 10); k.cyl(M().chrome, 0.25, 0.25, 0.02, 0, 0.01, 0, 18);
    } },
    bar: { name: 'Bar counter', w: 2.2, d: 0.7, h: 1.1, stock: 1, b(k) {
      k.box(M().walnut, 2.2, 1.0, 0.5, 0, 0.5, 0.05); k.box(M().marble, 2.3, 0.05, 0.7, 0, 1.05, 0); k.box(M().brass, 2.2, 0.03, 0.03, 0, 0.2, -0.26);
      for (let x = -1.0; x < 1.05; x += 0.2) k.box(M().oak, 0.16, 0.9, 0.01, x, 0.5, -0.205);
      const r = Tex.rng(17); for (let i = 0; i < 5; i++) { const x = -0.9 + i * 0.12; k.cyl(M().glass, 0.035, 0.035, 0.22 + r() * 0.08, x, 1.2, 0.2, 10); k.cyl(M().fabricGreen, 0.012, 0.012, 0.08, x, 1.36, 0.2, 6); }
    } },
    // ---- offices ----
    officechair: { name: 'Office chair', w: 0.65, d: 0.65, h: 1.15, stock: 4, b(k) {
      for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; k.box(M().black, 0.04, 0.04, 0.3, Math.sin(a) * 0.15, 0.08, Math.cos(a) * 0.15, a); k.sphere(M().black, 0.035, Math.sin(a) * 0.3, 0.035, Math.cos(a) * 0.3, 1, 1, 1, 8); }
      k.cyl(M().chrome, 0.03, 0.03, 0.36, 0, 0.28, 0, 10); k.box(M().fabricGrey, 0.52, 0.09, 0.5, 0, 0.5, 0); k.geo(M().fabricGrey, new THREE.BoxGeometry(0.48, 0.6, 0.07), 0, 0.88, 0.25, -0.1);
      for (const x of [-0.27, 0.27]) { k.box(M().black, 0.04, 0.2, 0.04, x, 0.62, 0.02); k.box(M().black, 0.06, 0.03, 0.26, x, 0.72, 0.02); }
    } },
    filing: { name: 'Filing cabinet', w: 0.5, d: 0.62, h: 1.3, stock: 3, b(k) {
      k.box(M().steel, 0.5, 1.3, 0.6, 0, 0.65, 0); for (let i = 0; i < 4; i++) { k.box(M().steel, 0.46, 0.29, 0.02, 0, 0.17 + i * 0.32, -0.305); k.box(M().chrome, 0.16, 0.025, 0.03, 0, 0.24 + i * 0.32, -0.32); k.box(M().paper, 0.08, 0.04, 0.01, 0, 0.12 + i * 0.32, -0.317); }
    } },
    whiteboard: { name: 'Whiteboard', w: 1.6, d: 0.55, h: 1.9, stock: 2, b(k) {
      k.box(M().steel, 1.6, 1.0, 0.04, 0, 1.3, 0); k.box(M().paintWhite, 1.54, 0.94, 0.01, 0, 1.3, -0.022);
      for (const x of [-0.75, 0.75]) { k.box(M().steel, 0.05, 1.8, 0.05, x, 0.9, 0); k.box(M().steel, 0.05, 0.04, 0.5, x, 0.03, 0); }
      k.box(M().steel, 1.5, 0.03, 0.07, 0, 0.8, -0.04); for (let i = 0; i < 3; i++) k.cyl([M().hullRed, M().fabricBlue, M().black][i], 0.01, 0.01, 0.12, -0.3 + i * 0.1, 0.82, -0.05, 6, 0, PI / 2);
      const r = Tex.rng(11); for (let i = 0; i < 6; i++) k.box(i % 2 ? M().fabricBlue : M().black, 0.2 + r() * 0.6, 0.012, 0.004, -0.3 + r() * 0.3, 1.0 + i * 0.12, -0.028);
    } },
    bigdesk: { name: 'Corner desk', w: 1.8, d: 1.6, h: 1.2, stock: 1, b(k) {
      k.box(M().oak, 1.8, 0.04, 0.75, 0, 0.74, 0.42); k.box(M().oak, 0.75, 0.04, 0.9, 0.52, 0.74, -0.38);
      k.box(M().steelDark, 0.05, 0.72, 0.7, -0.86, 0.36, 0.42); k.box(M().pine, 0.45, 0.7, 0.7, 0.62, 0.36, 0.42); k.box(M().steelDark, 0.7, 0.72, 0.05, 0.52, 0.36, -0.8);
      for (const x of [-0.5, 0.05]) { k.box(M().black, 0.5, 0.32, 0.03, x, 1.0, 0.68, x < 0 ? 0.25 : -0.1); k.box(M().screen, 0.46, 0.28, 0.01, x, 1.0, 0.662, x < 0 ? 0.25 : -0.1); k.box(M().black, 0.04, 0.2, 0.04, x, 0.84, 0.7); }
      k.box(M().black, 0.45, 0.02, 0.15, -0.2, 0.77, 0.3); k.box(M().black, 0.07, 0.02, 0.1, 0.15, 0.77, 0.3);
    } },
    // ---- library and music ----
    piano: { name: 'Piano', w: 1.5, d: 0.65, h: 1.3, stock: 1, b(k) {
      k.box(M().black, 1.5, 1.25, 0.4, 0, 0.62, 0.12); k.box(M().black, 1.5, 0.1, 0.3, 0, 0.72, -0.2); for (const x of [-0.72, 0.72]) k.box(M().black, 0.06, 0.66, 0.3, x, 0.33, -0.2);
      k.box(M().paintWhite, 1.36, 0.03, 0.15, 0, 0.78, -0.25); for (let i = 0; i < 36; i++) { if ([1, 4, 8, 11, 15, 18, 22, 25, 29, 32].includes(i)) continue; k.box(M().black, 0.018, 0.03, 0.09, -0.66 + i * 0.038, 0.8, -0.22); }
      k.box(M().black, 1.3, 0.4, 0.02, 0, 1.05, -0.07, 0); k.box(M().paper, 0.3, 0.22, 0.01, 0, 0.98, -0.085);
      for (const x of [-0.15, 0.15]) k.box(M().brass, 0.04, 0.02, 0.08, x, 0.06, -0.3);
    } },
    guitar: { name: 'Guitar on a stand', w: 0.5, d: 0.5, h: 1.15, stock: 2, b(k) {
      k.box(M().black, 0.04, 0.5, 0.04, 0, 0.25, 0.12, 0); for (const x of [-0.15, 0.15]) k.box(M().black, 0.04, 0.04, 0.4, x, 0.02, 0.02, x * 2);
      const g1 = new THREE.CylinderGeometry(0.19, 0.19, 0.1, 28), g2 = new THREE.CylinderGeometry(0.15, 0.15, 0.1, 28);
      k.geo(M().oak, g1, 0, 0.35, 0, PI / 2 - 0.25, 0, 0); k.geo(M().oak, g2, 0, 0.62, 0.07, PI / 2 - 0.25, 0, 0); k.geo(M().black, new THREE.CircleGeometry(0.055, 20), 0, 0.5, -0.02, -0.25, PI, 0);
      k.geo(M().walnut, new THREE.BoxGeometry(0.05, 0.5, 0.03), 0, 0.98, 0.15, -0.25); k.geo(M().walnut, new THREE.BoxGeometry(0.08, 0.16, 0.03), 0, 1.27, 0.22, -0.25);
    } },
    drums: { name: 'Drum kit', w: 1.5, d: 1.2, h: 1.3, stock: 1, b(k) {
      k.cyl(M().hullRed, 0.28, 0.28, 0.4, 0, 0.3, -0.1, 26, PI / 2); k.cyl(M().paintWhite, 0.27, 0.27, 0.41, 0, 0.3, -0.1, 26, PI / 2);
      for (const [x, z, r, h] of [[-0.5, 0.1, 0.18, 0.55], [0.15, 0.25, 0.13, 0.72], [-0.15, 0.25, 0.13, 0.72], [0.55, 0.05, 0.2, 0.5]]) { k.cyl(M().hullRed, r, r, 0.2, x, h, z, 22); k.cyl(M().paintWhite, r - 0.005, r - 0.005, 0.205, x, h, z, 22); k.cyl(M().chrome, 0.012, 0.012, h, x, h / 2, z + 0.05, 6); }
      for (const [x, y] of [[-0.7, 1.0], [0.75, 1.2]]) { k.cyl(M().brass, 0.22, 0.2, 0.01, x, y, 0.3, 24); k.cyl(M().chrome, 0.012, 0.012, y, x, y / 2, 0.3, 6); }
      k.cyl(M().leather, 0.16, 0.16, 0.08, 0, 0.5, 0.6, 16); k.cyl(M().chrome, 0.02, 0.02, 0.46, 0, 0.23, 0.6, 6);
    } },
    globe: { name: 'Globe', w: 0.5, d: 0.5, h: 1.0, stock: 3, b(k) {
      for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; k.geo(M().walnut, new THREE.BoxGeometry(0.04, 0.55, 0.04), Math.sin(a) * 0.12, 0.26, Math.cos(a) * 0.12, Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3); }
      k.cyl(M().walnut, 0.2, 0.2, 0.03, 0, 0.52, 0, 24); k.geo(M().brass, new THREE.TorusGeometry(0.25, 0.01, 6, 40), 0, 0.76, 0, 0, PI / 2, 0.4);
      k.sphere(M().fabricBlue, 0.22, 0, 0.76, 0, 1, 1, 1, 24); const r = Tex.rng(8); for (let i = 0; i < 8; i++) { const a = r() * PI * 2, e = (r() - 0.5) * 1.6; k.sphere(M().leafDark, 0.06 + r() * 0.04, Math.cos(e) * Math.cos(a) * 0.205, 0.76 + Math.sin(e) * 0.205, Math.cos(e) * Math.sin(a) * 0.205, 1, 0.5, 1, 8); }
    } },
    readchair: { name: 'Reading chair', w: 0.9, d: 0.9, h: 1.15, stock: 2, b(k) {
      const m = M().fabricGreen; k.box(m, 0.8, 0.3, 0.75, 0, 0.32, 0); k.box(m, 0.7, 0.12, 0.62, 0, 0.53, -0.04); k.geo(m, new THREE.BoxGeometry(0.8, 0.8, 0.18), 0, 0.85, 0.34, -0.08);
      for (const x of [-0.4, 0.4]) { k.box(m, 0.14, 0.32, 0.75, x, 0.6, 0); k.geo(m, new THREE.BoxGeometry(0.14, 0.4, 0.2), x * 1.05, 0.96, 0.3, 0, 0, x * 0.3); }
      legs4(k, M().walnut, 0.74, 0.7, 0.17, 0.05);
    } },
    // ---- fitness ----
    treadmill: { name: 'Treadmill', w: 0.85, d: 1.9, h: 1.4, stock: 1, b(k) {
      k.box(M().black, 0.8, 0.2, 1.8, 0, 0.12, 0.05); k.box(M().rubber, 0.56, 0.02, 1.6, 0, 0.23, 0.05);
      for (const x of [-0.36, 0.36]) { k.geo(M().steel, new THREE.BoxGeometry(0.06, 1.2, 0.06), x, 0.76, -0.78, -0.15); k.box(M().steel, 0.05, 0.05, 0.5, x, 1.1, -0.6); }
      k.box(M().black, 0.7, 0.25, 0.12, 0, 1.32, -0.88, 0); k.geo(M().screen, new THREE.PlaneGeometry(0.4, 0.15), 0, 1.33, -0.81, -0.5, 0, 0);
    } },
    weights: { name: 'Weight bench', w: 1.4, d: 1.5, h: 1.3, stock: 2, b(k) {
      k.box(M().leather, 0.3, 0.08, 1.2, 0, 0.45, 0.1); legs4(k, M().steelDark, 0.25, 1.1, 0.42, 0.05);
      for (const x of [-0.45, 0.45]) { k.box(M().steelDark, 0.06, 1.2, 0.06, x, 0.6, 0.6); k.box(M().steelDark, 0.12, 0.04, 0.1, x, 1.0, 0.56); }
      k.cyl(M().chrome, 0.018, 0.018, 1.5, 0, 1.06, 0.55, 8, 0, PI / 2); for (const x of [-0.6, -0.54, 0.54, 0.6]) k.cyl(M().black, 0.2, 0.2, 0.04, x, 1.06, 0.55, 22, 0, PI / 2);
    } },
    punchbag: { name: 'Punch bag', w: 0.7, d: 0.7, h: 2.2, stock: 2, b(k) {
      k.box(M().steelDark, 0.06, 2.2, 0.06, 0, 1.1, 0.32); k.box(M().steelDark, 0.6, 0.04, 0.6, 0, 0.02, 0.2); k.box(M().steelDark, 0.06, 0.06, 0.4, 0, 2.15, 0.14);
      k.cyl(M().chrome, 0.004, 0.004, 0.3, 0, 1.98, -0.05, 4); k.cyl(M().leather, 0.18, 0.18, 1.0, 0, 1.3, -0.05, 20); k.sphere(M().leather, 0.18, 0, 0.8, -0.05, 1, 0.3, 1, 16); k.cyl(M().black, 0.182, 0.182, 0.08, 0, 1.6, -0.05, 20);
    } },
    exbike: { name: 'Exercise bike', w: 0.6, d: 1.2, h: 1.25, stock: 2, b(k) {
      k.box(M().steelDark, 0.5, 0.06, 0.08, 0, 0.03, -0.5); k.box(M().steelDark, 0.5, 0.06, 0.08, 0, 0.03, 0.45);
      k.geo(M().black, new THREE.BoxGeometry(0.08, 0.9, 0.08), 0, 0.5, -0.38, 0.3); k.geo(M().black, new THREE.BoxGeometry(0.08, 0.8, 0.08), 0, 0.45, 0.3, -0.15);
      k.cyl(M().chrome, 0.22, 0.22, 0.05, 0, 0.32, -0.3, 26, 0, PI / 2); k.cyl(M().black, 0.1, 0.1, 0.1, 0, 0.32, -0.05, 12, 0, PI / 2);
      k.box(M().black, 0.24, 0.06, 0.3, 0, 0.88, 0.38); k.box(M().chrome, 0.5, 0.03, 0.03, 0, 1.12, -0.6); k.box(M().screen, 0.16, 0.1, 0.02, 0, 1.2, -0.62, 0);
    } },
    yogamat: { name: 'Yoga mat', w: 0.7, d: 1.8, h: 0.02, stock: 4, flat: true, b(k) {
      k.box(M().fabricBlue, 0.65, 0.012, 1.75, 0, 0.006, 0); k.cyl(M().fabricBlue, 0.06, 0.06, 0.65, 0, 0.06, 0.86, 16, 0, PI / 2);
    } },
    // ---- lights ----
    arclamp: { name: 'Arc lamp', w: 0.6, d: 1.5, h: 2.1, stock: 2, light: true, b(k) {
      k.box(M().marble, 0.36, 0.08, 0.36, 0, 0.04, 0.6); const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.08, 0.6), new THREE.Vector3(0, 1.2, 0.5), new THREE.Vector3(0, 2.0, 0.0), new THREE.Vector3(0, 1.85, -0.6)]);
      k.geo(M().chrome, new THREE.TubeGeometry(c, 40, 0.018, 8), 0, 0, 0); k.geo(M().chrome, new THREE.SphereGeometry(0.2, 24, 10, 0, PI * 2, 0, PI / 2), 0, 1.75, -0.6); k.sphere(M().lightWarm, 0.08, 0, 1.73, -0.6);
    } },
    lantern: { name: 'Lantern', w: 0.35, d: 0.35, h: 0.55, stock: 4, light: true, b(k) {
      k.box(M().black, 0.3, 0.04, 0.3, 0, 0.02, 0); k.box(M().black, 0.32, 0.04, 0.32, 0, 0.42, 0); k.cyl(M().black, 0.02, 0.16, 0.08, 0, 0.48, 0, 4, 0, 0, PI / 4);
      for (const x of [-0.13, 0.13]) for (const z of [-0.13, 0.13]) k.box(M().black, 0.025, 0.4, 0.025, x, 0.22, z); k.box(M().glass, 0.26, 0.36, 0.26, 0, 0.22, 0); k.cyl(M().paper, 0.04, 0.04, 0.14, 0, 0.11, 0, 12);
      k.geo(M().flame, new THREE.ConeGeometry(0.02, 0.06, 8), 0, 0.22, 0); k.geo(M().black, new THREE.TorusGeometry(0.05, 0.008, 6, 16), 0, 0.56, 0);
    } },
    neonsign: { name: 'Neon sign', w: 1.2, d: 0.3, h: 1.6, stock: 2, light: true, b(k) {
      k.box(M().black, 1.2, 0.7, 0.04, 0, 1.2, 0.1); for (const x of [-0.5, 0.5]) k.box(M().steelDark, 0.04, 0.9, 0.04, x, 0.45, 0.1); k.box(M().steelDark, 1.1, 0.04, 0.3, 0, 0.02, 0.1);
      const star = (cx, cy, r) => { for (let i = 0; i < 5; i++) { const a1 = i / 5 * PI * 2, a2 = (i + 2) / 5 * PI * 2, x1 = cx + Math.sin(a1) * r, y1 = cy + Math.cos(a1) * r, x2 = cx + Math.sin(a2) * r, y2 = cy + Math.cos(a2) * r, l = Math.hypot(x2 - x1, y2 - y1); k.geo(M().neonPink, new THREE.CylinderGeometry(0.012, 0.012, l, 6), (x1 + x2) / 2, (y1 + y2) / 2, 0.07, 0, 0, Math.atan2(x1 - x2, y2 - y1)); } };
      star(-0.3, 1.2, 0.22); k.geo(M().neonBlue, new THREE.TorusGeometry(0.2, 0.012, 6, 40), 0.25, 1.2, 0.07); k.geo(M().neonBlue, new THREE.TorusGeometry(0.1, 0.012, 6, 30), 0.25, 1.2, 0.07);
    } },
    spotlight: { name: 'Studio light', w: 0.8, d: 0.8, h: 1.9, stock: 2, light: true, b(k) {
      for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; k.geo(M().black, new THREE.BoxGeometry(0.03, 0.9, 0.03), Math.sin(a) * 0.18, 0.42, Math.cos(a) * 0.18, Math.cos(a) * 0.4, 0, -Math.sin(a) * 0.4); }
      k.cyl(M().black, 0.02, 0.02, 1.0, 0, 1.2, 0, 8); k.geo(M().black, new THREE.CylinderGeometry(0.16, 0.12, 0.3, 20, 1, true), 0, 1.72, -0.05, PI / 2 + 0.3, 0, 0);
      k.geo(M().black, new THREE.CircleGeometry(0.12, 20), 0, 1.68, 0.09, 0.3, 0, 0); k.geo(M().lightWarm, new THREE.CircleGeometry(0.15, 20), 0, 1.76, -0.19, 0.3 + PI, 0, 0);
    } },
    lavalamp: { name: 'Lava lamp', w: 0.25, d: 0.25, h: 0.6, stock: 4, light: true, b(k) {
      k.cyl(M().chrome, 0.06, 0.1, 0.18, 0, 0.09, 0, 16); k.cyl(M().neonPink, 0.07, 0.06, 0.32, 0, 0.34, 0, 16); k.cyl(M().chrome, 0.03, 0.07, 0.08, 0, 0.54, 0, 16);
      k.sphere(M().paintYellow, 0.035, 0.01, 0.3, 0, 1, 1.4, 1, 8); k.sphere(M().paintYellow, 0.03, -0.01, 0.42, 0, 1, 1.2, 1, 8);
    } },
    // ---- decor ----
    aquarium: { name: 'Aquarium', w: 1.4, d: 0.55, h: 1.5, stock: 1, light: true, b(k) {
      k.box(M().walnut, 1.4, 0.75, 0.55, 0, 0.375, 0); k.box(M().glass, 1.36, 0.66, 0.5, 0, 1.1, 0); k.box(M().water, 1.32, 0.56, 0.46, 0, 1.06, 0); k.box(M().black, 1.4, 0.06, 0.55, 0, 1.46, 0); k.box(M().lightCool, 1.2, 0.01, 0.3, 0, 1.425, 0);
      k.box(M().hullSand, 1.32, 0.05, 0.46, 0, 0.8, 0); const r = Tex.rng(29); for (let i = 0; i < 6; i++) { const g = new THREE.ConeGeometry(0.03, 0.25 + r() * 0.2, 5); g.translate(0, 0.12, 0); k.geo(M().leaf, g, -0.55 + r() * 1.1, 0.82, (r() - 0.5) * 0.3, (r() - 0.5) * 0.3); }
      for (let i = 0; i < 5; i++) k.sphere(i & 1 ? M().paintYellow : M().hullRed, 0.035, -0.5 + r(), 0.95 + r() * 0.35, (r() - 0.5) * 0.3, 1.6, 0.8, 0.5, 8);
    } },
    statue: { name: 'Statue', w: 0.6, d: 0.6, h: 1.8, stock: 1, b(k) {
      k.box(M().marble, 0.55, 0.8, 0.55, 0, 0.4, 0); k.box(M().marble, 0.62, 0.06, 0.62, 0, 0.83, 0);
      k.geo(M().marble, new THREE.TorusKnotGeometry(0.2, 0.06, 80, 10, 2, 3), 0, 1.25, 0, 0.4, 0.3, 0);
    } },
    clock: { name: 'Grandfather clock', w: 0.55, d: 0.35, h: 2.1, stock: 1, b(k) {
      k.box(M().walnut, 0.55, 0.3, 0.35, 0, 0.15, 0); k.box(M().walnut, 0.42, 1.2, 0.3, 0, 0.9, 0); k.box(M().walnut, 0.55, 0.55, 0.35, 0, 1.78, 0); k.box(M().walnut, 0.6, 0.05, 0.38, 0, 2.08, 0);
      k.box(M().glass, 0.3, 0.9, 0.01, 0, 0.95, -0.155); k.cyl(M().brass, 0.008, 0.008, 0.6, 0, 1.05, -0.12, 6); k.cyl(M().brass, 0.07, 0.07, 0.02, 0, 0.72, -0.12, 18, PI / 2);
      k.cyl(M().paper, 0.19, 0.19, 0.01, 0, 1.8, -0.176, 30, PI / 2); k.geo(M().brass, new THREE.TorusGeometry(0.19, 0.012, 6, 30), 0, 1.8, -0.18); k.box(M().black, 0.01, 0.14, 0.005, 0, 1.85, -0.186, 0); k.box(M().black, 0.1, 0.01, 0.005, 0.04, 1.8, -0.186);
    } },
    vase: { name: 'Tall vase', w: 0.4, d: 0.4, h: 1.2, stock: 3, b(k) {
      const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(0.06 + Math.sin(t * PI) * 0.12 + (t > 0.85 ? (t - 0.85) * 0.4 : 0), t * 0.7)); }
      k.geo(M().ceramic, new THREE.LatheGeometry(pts, 24), 0, 0, 0); const r = Tex.rng(31);
      for (let i = 0; i < 7; i++) { const a = r() * PI * 2, l = 0.35 + r() * 0.2; k.cyl(M().leaf, 0.006, 0.006, l, Math.cos(a) * 0.05, 0.7 + l / 2, Math.sin(a) * 0.05, 4, Math.sin(a) * 0.3, -Math.cos(a) * 0.3); k.sphere([M().flowerRed, M().flowerYellow, M().flowerViolet][i % 3], 0.05, Math.cos(a) * (0.05 + l * 0.3), 0.7 + l, Math.sin(a) * (0.05 + l * 0.3), 1, 0.7, 1, 8); }
    } },
    painting: { name: 'Painting on an easel', w: 0.9, d: 0.7, h: 1.8, stock: 2, b(k) {
      k.geo(M().pine, new THREE.BoxGeometry(0.05, 1.8, 0.04), -0.3, 0.88, 0, 0, 0, -0.12); k.geo(M().pine, new THREE.BoxGeometry(0.05, 1.8, 0.04), 0.3, 0.88, 0, 0, 0, 0.12); k.geo(M().pine, new THREE.BoxGeometry(0.04, 1.6, 0.04), 0, 0.78, 0.3, 0.35, 0, 0);
      k.box(M().pine, 0.8, 0.04, 0.1, 0, 0.8, -0.05); k.box(M().walnut, 0.82, 0.62, 0.04, 0, 1.13, -0.02, 0); k.box(M().fabricBlue, 0.74, 0.3, 0.005, 0, 1.25, -0.045); k.box(M().paintYellow, 0.74, 0.24, 0.005, 0, 0.99, -0.045);
      k.sphere(M().paintWhite, 0.07, 0.2, 1.3, -0.05, 1, 1, 0.1, 12); k.box(M().leafDark, 0.25, 0.1, 0.006, -0.2, 1.08, -0.048, 0);
    } },
    mirror: { name: 'Standing mirror', w: 0.6, d: 0.5, h: 1.8, stock: 2, b(k) {
      k.geo(M().brass, new THREE.TorusGeometry(0.3, 0.025, 8, 40), 0, 1.2, 0, 0, 0, 0, 1, 1.6, 1); k.geo(M().mirror, new THREE.CircleGeometry(0.29, 40), 0, 1.2, -0.01, 0, PI, 0, 1, 1.6, 1);
      k.geo(M().brass, new THREE.BoxGeometry(0.03, 0.9, 0.03), 0, 0.42, 0.15, -0.35, 0, 0); for (const x of [-0.25, 0.25]) k.box(M().brass, 0.03, 0.03, 0.4, x, 0.02, 0.05); k.box(M().brass, 0.53, 0.03, 0.03, 0, 0.02, -0.15);
    } },
    // ---- workshop and storage ----
    toolchest: { name: 'Tool chest', w: 0.8, d: 0.5, h: 1.1, stock: 2, b(k) {
      k.box(M().hullRed, 0.8, 0.9, 0.48, 0, 0.55, 0); k.box(M().hullRed, 0.8, 0.2, 0.46, 0, 1.0, 0); for (let i = 0; i < 6; i++) { k.box(M().hullRed, 0.76, 0.12, 0.02, 0, 0.2 + i * 0.14, -0.245); k.box(M().chrome, 0.5, 0.02, 0.03, 0, 0.24 + i * 0.14, -0.26); }
      for (const x of [-0.33, 0.33]) for (const z of [-0.18, 0.18]) k.cyl(M().rubber, 0.05, 0.05, 0.04, x, 0.05, z, 12, 0, PI / 2);
    } },
    welder: { name: 'Welding cart', w: 0.7, d: 0.6, h: 1.3, stock: 2, b(k) {
      k.box(M().steelDark, 0.6, 0.04, 0.5, 0, 0.2, 0); k.box(M().steelDark, 0.6, 0.04, 0.5, 0, 0.7, 0); legs4(k, M().steelDark, 0.6, 0.5, 0.7, 0.03, 0.02); k.box(M().paintYellow, 0.5, 0.35, 0.4, 0, 0.9, 0); k.box(M().screen, 0.12, 0.06, 0.01, 0, 0.98, -0.205);
      k.cyl(M().fabricGreen, 0.11, 0.11, 0.9, 0.18, 0.67, 0.12, 16); k.sphere(M().fabricGreen, 0.11, 0.18, 1.12, 0.12, 1, 0.6, 1, 12); k.cyl(M().brass, 0.03, 0.03, 0.08, 0.18, 1.2, 0.12, 8);
      for (const x of [-0.27, 0.27]) for (const z of [-0.22, 0.22]) k.cyl(M().rubber, 0.04, 0.04, 0.03, x, 0.04, z, 12, 0, PI / 2);
      k.geo(M().rubber, new THREE.TorusGeometry(0.12, 0.015, 6, 20), -0.33, 0.85, 0, 0, PI / 2, 0);
    } },
    rack: { name: 'Metal shelving', w: 1.6, d: 0.6, h: 2.0, stock: 2, b(k) {
      for (const x of [-0.78, 0.78]) for (const z of [-0.28, 0.28]) k.box(M().paintYellow, 0.05, 2.0, 0.05, x, 1.0, z);
      for (const y of [0.1, 0.75, 1.4, 1.98]) k.box(M().steel, 1.6, 0.04, 0.6, 0, y, 0);
      const r = Tex.rng(41); for (const y of [0.12, 0.77, 1.42]) { let x = -0.7; while (x < 0.5) { const w = 0.25 + r() * 0.3, h = 0.2 + r() * 0.3; k.box([M().hullSand, M().plastic, M().paper, M().fabricGrey][(r() * 4) | 0], w, h, 0.45, x + w / 2, y + h / 2, 0); x += w + 0.05; } }
    } },
    pallet: { name: 'Pallet of boxes', w: 1.2, d: 1.0, h: 1.3, stock: 3, b(k) {
      for (const y of [0.03, 0.13]) k.box(M().pine, 1.2, 0.03, 1.0, 0, y, 0); for (const x of [-0.55, 0, 0.55]) k.box(M().pine, 0.1, 0.08, 1.0, x, 0.08, 0);
      const r = Tex.rng(43); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let l = 0; l < 2; l++) if (!(l && r() < 0.3)) k.box(M().hullSand, 0.56, 0.52, 0.47, -0.29 + i * 0.58, 0.41 + l * 0.54, -0.24 + j * 0.49, (r() - 0.5) * 0.08);
    } },
    // ---- power and life support ----
    battery: { name: 'Battery bank', w: 1.2, d: 0.6, h: 1.8, stock: 2, light: true, b(k) {
      k.box(M().hullDark, 1.2, 1.8, 0.6, 0, 0.9, 0); for (let i = 0; i < 4; i++) { const x = -0.45 + i * 0.3; k.box(M().steelDark, 0.26, 1.5, 0.02, x, 0.9, -0.305); for (let j = 0; j < 5; j++) k.box(j < 3 + (i % 2) ? M().lightGreen : M().steelDark, 0.12, 0.05, 0.01, x, 0.5 + j * 0.2, -0.318); }
      k.box(M().paintYellow, 1.2, 0.06, 0.62, 0, 1.78, 0); k.cyl(M().rubber, 0.04, 0.04, 0.6, 0.5, 2.0, 0.2, 8, PI / 2 + 0.3);
    } },
    scrubber: { name: 'Air scrubber', w: 0.9, d: 0.9, h: 1.7, stock: 2, b(k) {
      k.cyl(M().paintWhite, 0.4, 0.42, 1.3, 0, 0.7, 0, 28); k.cyl(M().steelDark, 0.43, 0.43, 0.08, 0, 0.06, 0, 28); for (let y = 0.3; y < 1.3; y += 0.12) k.geo(M().steelDark, new THREE.TorusGeometry(0.405, 0.012, 6, 30), 0, y, 0, PI / 2);
      k.cyl(M().steelDark, 0.3, 0.38, 0.25, 0, 1.47, 0, 24); k.geo(M().steel, new THREE.CylinderGeometry(0.28, 0.28, 0.02, 24), 0, 1.6, 0); for (let i = 0; i < 4; i++) k.box(M().steelDark, 0.5, 0.01, 0.05, 0, 1.61, 0, i * PI / 4);
      k.box(M().lightCool, 0.2, 0.05, 0.01, 0, 1.1, -0.405);
    } },
    reactor: { name: 'Fusion core', w: 1.2, d: 1.2, h: 2.0, stock: 1, light: true, b(k) {
      k.cyl(M().hullDark, 0.6, 0.65, 0.3, 0, 0.15, 0, 30); k.cyl(M().hullDark, 0.6, 0.55, 0.3, 0, 1.85, 0, 30);
      k.cyl(M().glass, 0.35, 0.35, 1.4, 0, 1.0, 0, 30); k.cyl(M().neonBlue, 0.12, 0.12, 1.4, 0, 1.0, 0, 16);
      for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 + PI / 4; k.box(M().steel, 0.1, 1.4, 0.1, Math.sin(a) * 0.45, 1.0, Math.cos(a) * 0.45); }
      for (const y of [0.6, 1.0, 1.4]) k.geo(M().steelDark, new THREE.TorusGeometry(0.38, 0.03, 6, 30), 0, y, 0, PI / 2);
    } },
    pump: { name: 'Water pump', w: 1.0, d: 0.6, h: 0.8, stock: 2, b(k) {
      k.box(M().steelDark, 1.0, 0.1, 0.6, 0, 0.05, 0); k.cyl(M().fabricBlue, 0.2, 0.2, 0.5, -0.2, 0.32, 0, 20, 0, PI / 2); k.cyl(M().steel, 0.22, 0.22, 0.06, 0.07, 0.32, 0, 20, 0, PI / 2);
      k.cyl(M().paintWhite, 0.15, 0.15, 0.3, 0.28, 0.32, 0, 20, 0, PI / 2); k.cyl(M().steel, 0.06, 0.06, 0.4, 0.28, 0.62, 0, 10); k.cyl(M().steel, 0.06, 0.06, 0.4, 0.43, 0.32, 0, 10, 0, PI / 2); k.cyl(M().hullRed, 0.08, 0.08, 0.03, 0.28, 0.72, 0, 6);
    } },
    // ---- labs and med bay ----
    serverrack: { name: 'Server rack', w: 0.7, d: 0.9, h: 2.0, stock: 2, light: true, b(k) {
      k.box(M().black, 0.7, 2.0, 0.9, 0, 1.0, 0); const r = Tex.rng(47); for (let i = 0; i < 14; i++) { const y = 0.2 + i * 0.12; k.box(M().steelDark, 0.6, 0.1, 0.02, 0, y, -0.45); for (let j = 0; j < 4; j++) if (r() < 0.7) k.box(r() < 0.8 ? M().lightGreen : M().lightAmber, 0.015, 0.015, 0.01, -0.25 + j * 0.03, y, -0.462); }
      k.box(M().glass, 0.66, 1.9, 0.01, 0, 1.0, -0.47);
    } },
    printer3d: { name: '3D printer', w: 0.6, d: 0.6, h: 0.85, stock: 2, b(k) {
      for (const x of [-0.27, 0.27]) for (const z of [-0.27, 0.27]) k.box(M().black, 0.04, 0.8, 0.04, x, 0.4, z); k.box(M().black, 0.6, 0.06, 0.6, 0, 0.03, 0); k.box(M().black, 0.6, 0.04, 0.6, 0, 0.8, 0);
      k.box(M().glass, 0.58, 0.72, 0.01, 0, 0.42, -0.29); k.box(M().steel, 0.4, 0.02, 0.4, 0, 0.25, 0); k.box(M().chrome, 0.5, 0.02, 0.02, 0, 0.55, 0); k.box(M().paintYellow, 0.06, 0.08, 0.06, 0.05, 0.5, 0);
      k.geo(M().neonBlue, new THREE.TorusKnotGeometry(0.06, 0.02, 40, 6), 0, 0.33, 0, PI / 2); k.box(M().screen, 0.14, 0.08, 0.01, 0.18, 0.06, -0.305);
    } },
    robotarm: { name: 'Robot arm', w: 0.8, d: 0.8, h: 1.7, stock: 1, b(k) {
      k.cyl(M().steelDark, 0.3, 0.35, 0.2, 0, 0.1, 0, 24); k.cyl(M().paintYellow, 0.2, 0.22, 0.25, 0, 0.32, 0, 20);
      k.geo(M().paintYellow, new THREE.BoxGeometry(0.16, 0.8, 0.16), 0, 0.8, 0.1, 0.3); k.cyl(M().steelDark, 0.1, 0.1, 0.22, 0, 1.18, 0.22, 16, 0, PI / 2);
      k.geo(M().paintYellow, new THREE.BoxGeometry(0.12, 0.6, 0.12), 0, 1.3, -0.04, -1.1); k.cyl(M().steelDark, 0.07, 0.07, 0.14, 0, 1.43, -0.3, 12);
      for (const x of [-0.04, 0.04]) k.box(M().chrome, 0.02, 0.12, 0.04, x, 1.32, -0.34);
    } },
    holotable: { name: 'Hologram table', w: 1.3, d: 1.3, h: 1.6, stock: 1, light: true, b(k) {
      k.cyl(M().hullDark, 0.6, 0.45, 0.85, 0, 0.42, 0, 32); k.cyl(M().steelDark, 0.62, 0.62, 0.05, 0, 0.87, 0, 32); k.geo(M().neonBlue, new THREE.RingGeometry(0.5, 0.56, 40), 0, 0.9, 0, -PI / 2);
      k.geo(M().field, new THREE.SphereGeometry(0.32, 24, 16), 0, 1.25, 0); k.geo(M().neonBlue, new THREE.TorusGeometry(0.45, 0.006, 4, 50), 0, 1.25, 0, PI / 2 + 0.3); k.sphere(M().neonBlue, 0.05, 0.3, 1.32, 0.1);
    } },
    cryopod: { name: 'Cryo pod', w: 1.0, d: 1.0, h: 2.2, stock: 1, light: true, b(k) {
      k.cyl(M().hullDark, 0.5, 0.5, 0.2, 0, 0.1, 0, 28); k.cyl(M().hullDark, 0.5, 0.45, 0.25, 0, 2.08, 0, 28);
      k.geo(M().paintWhite, new THREE.CylinderGeometry(0.46, 0.46, 1.75, 28, 1, true, PI * 0.25, PI * 1.5), 0, 1.07, 0, 0, PI, 0); k.geo(M().glass, new THREE.CylinderGeometry(0.45, 0.45, 1.75, 28, 1, true, -PI * 0.25, PI * 0.5), 0, 1.07, 0, 0, PI, 0);
      k.cyl(M().lightCool, 0.3, 0.3, 0.02, 0, 1.95, 0, 24); k.cyl(M().water, 0.42, 0.42, 1.6, 0, 1.05, 0, 24); k.box(M().screen, 0.2, 0.12, 0.02, 0.32, 1.4, -0.36, -0.6);
    } },
    medbed: { name: 'Med bed', w: 0.9, d: 2.1, h: 1.6, stock: 1, b(k) {
      k.box(M().paintWhite, 0.8, 0.5, 1.9, 0, 0.35, 0); k.box(M().steelDark, 0.6, 0.12, 1.6, 0, 0.06, 0); k.box(M().linen, 0.76, 0.1, 1.86, 0, 0.65, 0);
      k.geo(M().linen, new THREE.BoxGeometry(0.76, 0.1, 0.55), 0, 0.74, 0.7, -0.35); k.box(M().paintWhite, 0.86, 0.8, 0.08, 0, 1.15, 1.0); k.box(M().screen, 0.5, 0.3, 0.01, 0, 1.25, 0.955); k.geo(M().lightGreen, new THREE.TorusGeometry(0.06, 0.006, 4, 12), -0.12, 1.25, 0.95);
      k.cyl(M().chrome, 0.012, 0.012, 1.6, -0.45, 0.8, -0.85, 6); k.box(M().glass, 0.1, 0.18, 0.05, -0.45, 1.5, -0.85);
    } },
    suitstand: { name: 'Space suit stand', w: 0.8, d: 0.6, h: 2.0, stock: 2, b(k) {
      k.cyl(M().steelDark, 0.3, 0.32, 0.06, 0, 0.03, 0, 24); k.cyl(M().steel, 0.025, 0.025, 1.2, 0, 0.6, 0.1, 8);
      const s = M().paintWhite; k.sphere(s, 0.25, 0, 1.4, 0, 1, 1.1, 0.75, 20); k.box(s, 0.5, 0.25, 0.34, 0, 1.06, 0); for (const x of [-0.12, 0.12]) { k.cyl(s, 0.09, 0.08, 0.75, x, 0.6, 0, 14); k.box(M().steelDark, 0.14, 0.1, 0.22, x, 0.16, -0.03); }
      for (const x of [-0.33, 0.33]) k.geo(s, new THREE.CapsuleGeometry(0.07, 0.5, 4, 10), x, 1.15, 0, 0, 0, x * 0.4);
      k.sphere(s, 0.18, 0, 1.78, 0, 1, 1, 1, 20); k.geo(M().mirror, new THREE.SphereGeometry(0.165, 20, 12, PI * 0.65, PI * 0.7, PI * 0.3, PI * 0.4), 0, 1.78, -0.02); k.box(M().hullDark, 0.42, 0.55, 0.2, 0, 1.3, 0.24); k.box(M().lightAmber, 0.04, 0.04, 0.01, 0.1, 1.38, -0.17);
    } },
    // ---- garden ----
    hedge: { name: 'Hedge', w: 1.6, d: 0.6, h: 1.1, stock: 3, b(k) {
      k.box(M().walnut, 1.6, 0.4, 0.6, 0, 0.2, 0); k.box(M().soil, 1.52, 0.02, 0.52, 0, 0.4, 0); const r = Tex.rng(51);
      for (let i = 0; i < 14; i++) k.sphere(i % 3 ? M().leafDark : M().leaf, 0.22 + r() * 0.08, -0.62 + (i % 7) * 0.2, 0.62 + (i > 6 ? 0.25 : 0) + r() * 0.1, (r() - 0.5) * 0.2, 1, 0.9, 0.9, 10);
    } },
    flowerbed: { name: 'Flower bed', w: 1.6, d: 0.9, h: 0.7, stock: 3, b(k) {
      k.box(M().pine, 1.6, 0.35, 0.9, 0, 0.175, 0); k.box(M().soil, 1.5, 0.02, 0.8, 0, 0.35, 0); const r = Tex.rng(53), fl = [M().flowerRed, M().flowerYellow, M().flowerViolet, M().paintWhite];
      for (let i = 0; i < 40; i++) { const x = -0.68 + r() * 1.36, z = -0.35 + r() * 0.7, h = 0.12 + r() * 0.2; k.cyl(M().leaf, 0.006, 0.006, h, x, 0.36 + h / 2, z, 4); k.sphere(fl[(r() * 4) | 0], 0.035, x, 0.37 + h, z, 1, 0.6, 1, 6); }
    } },
    cactus: { name: 'Cactus', w: 0.5, d: 0.5, h: 1.4, stock: 3, b(k) {
      k.cyl(M().ceramic, 0.2, 0.16, 0.32, 0, 0.16, 0, 18); k.cyl(M().soil, 0.19, 0.19, 0.02, 0, 0.31, 0, 18);
      k.geo(M().cactus, new THREE.CapsuleGeometry(0.1, 0.75, 4, 12), 0, 0.82, 0); for (const [s, y, h] of [[-1, 0.8, 0.28], [1, 0.95, 0.22]]) { k.cyl(M().cactus, 0.06, 0.06, 0.16, s * 0.15, y, 0, 10, 0, PI / 2); k.geo(M().cactus, new THREE.CapsuleGeometry(0.06, h, 4, 10), s * 0.22, y + h / 2, 0); }
      k.sphere(M().flowerRed, 0.04, 0, 1.33, 0, 1, 0.6, 1, 8);
    } },
    fountain: { name: 'Fountain', w: 1.5, d: 1.5, h: 1.3, stock: 1, b(k) {
      k.cyl(M().marble, 0.75, 0.78, 0.4, 0, 0.2, 0, 36); k.cyl(M().water, 0.68, 0.68, 0.02, 0, 0.38, 0, 36); k.cyl(M().marble, 0.1, 0.14, 0.7, 0, 0.6, 0, 16);
      k.cyl(M().marble, 0.35, 0.12, 0.12, 0, 0.95, 0, 24); k.cyl(M().water, 0.32, 0.32, 0.02, 0, 1.0, 0, 24); k.cyl(M().marble, 0.05, 0.07, 0.25, 0, 1.12, 0, 10);
      k.geo(M().water, new THREE.CylinderGeometry(0.33, 0.33, 0.6, 24, 1, true), 0, 0.7, 0);
    } },
    bonsai: { name: 'Bonsai', w: 0.5, d: 0.4, h: 0.6, stock: 3, b(k) {
      k.box(M().ceramic, 0.45, 0.1, 0.3, 0, 0.05, 0); k.box(M().soil, 0.41, 0.01, 0.26, 0, 0.1, 0);
      const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.1, 0), new THREE.Vector3(0.06, 0.22, 0), new THREE.Vector3(-0.05, 0.34, 0.02), new THREE.Vector3(0.08, 0.45, 0)]); k.geo(M().walnut, new THREE.TubeGeometry(c, 16, 0.025, 6), 0, 0, 0);
      for (const [x, y, z, s] of [[0.1, 0.48, 0, 0.12], [-0.1, 0.4, 0.03, 0.09], [0.02, 0.55, -0.02, 0.08]]) k.sphere(M().leafDark, s, x, y, z, 1.3, 0.55, 1.1, 10);
    } },
    palm: { name: 'Palm', w: 1.0, d: 1.0, h: 2.6, stock: 1, b(k) {
      k.cyl(M().ceramic, 0.3, 0.24, 0.5, 0, 0.25, 0, 20); k.cyl(M().soil, 0.28, 0.28, 0.02, 0, 0.49, 0, 20);
      for (let i = 0; i < 8; i++) k.cyl(M().walnut, 0.07 - i * 0.004, 0.08 - i * 0.004, 0.24, Math.sin(i * 0.3) * 0.03 * i * 0.3, 0.6 + i * 0.22, 0, 10, 0.03);
      const r = Tex.rng(57); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + r() * 0.3; for (let j = 0; j < 2; j++) { const g = new THREE.PlaneGeometry(0.34 - j * 0.1, 0.6, 1, 1); g.translate(0, 0.3, 0); g.rotateX(-1.05 - j * 0.55 - r() * 0.15); if (j) g.translate(0, 0.6 * Math.cos(1.05), -0.6 * Math.sin(1.05)); k.geo(i & 1 ? M().leaf : M().leafDark, g, 0, 2.32, 0, 0, a, 0); } }
    } },
  };
})();
