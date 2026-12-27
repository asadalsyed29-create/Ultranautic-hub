// Mimic Planets: the planets. Some are real planets; the others are mimics. A mimic is cut into petals that meet at
// its "mouth" (the +y pole of its own body); the petals hinge near the back and peel open like a flower to eat whatever
// it has seen. A ring of eyes sits near the mouth. The back (the -y pole) is blind: that's where the hatch is, held shut by
// nerve seals spread round the planet. Under the hatch is the brain chamber. Everything is built here by hand from
// shapes and painted textures, in the body's own frame; the game moves the player in that frame (so a mimic turning or
// breathing carries you with it).
const Planets = (() => {
  const PI = Math.PI, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const THETA_H = 140 * PI / 180; // where the petals hinge
  const SIGHT = 112 * PI / 180;   // how far round from the mouth the eyes can see

  // ---------- the sector ----------
  const LIST = [
    { id: 'verdance', name: 'Verdance', mimic: true, R: 72, pos: [720, 140, 1850], biome: 'meadow', seals: 0, seq: 3, reward: 'tank', tilt: [0.5, 0.2] },
    { id: 'ruddle', name: 'Ruddle', mimic: false, R: 56, pos: [-680, -90, 1820], biome: 'redrock', tilt: [0.2, 1.2] },
    { id: 'dunebelly', name: 'Dunebelly', mimic: true, R: 86, pos: [-1550, 220, 1060], biome: 'desert', seals: 0, seq: 3, reward: 'engine', tilt: [-0.7, 0.9] },
    { id: 'frostjaw', name: 'Frostjaw', mimic: true, R: 96, pos: [1650, -260, 820], biome: 'ice', seals: 0, seq: 4, reward: 'scanner', tilt: [1.1, -0.4] },
    { id: 'palemoon', name: 'Pale Moon', mimic: false, R: 44, pos: [1240, 420, -560], biome: 'moon', tilt: [0, 0] },
    { id: 'coralmaw', name: 'Coralmaw', mimic: true, R: 106, pos: [-1760, -160, -720], biome: 'coral', seals: 0, seq: 4, reward: 'garage', tilt: [-1.3, 0.3] },
    { id: 'emberlid', name: 'Emberlid', mimic: true, R: 114, pos: [320, 320, -1850], biome: 'ember', seals: 0, seq: 5, reward: 'quiet', tilt: [2.2, 0.6] },
    { id: 'gloomcap', name: 'Gloomcap', mimic: true, R: 124, pos: [1950, 160, -1560], biome: 'gloom', seals: 0, seq: 5, reward: 'boots', tilt: [0.9, 2.4] },
    { id: 'colossus', name: 'The Colossus', mimic: true, boss: true, R: 300, pos: [0, 0, 0], biome: 'colossus', seals: 0, seq: 6, reward: 'megabase', tilt: [0.6, -2.6] },
  ];
  // what each tamed mimic gives you (shown in its brain chamber and in the map)
  const REWARDS = {
    tank: { name: 'Landing gear', line: 'Your ship can land safely even when it comes in fast.' },
    engine: { name: 'Engine upgrade', line: 'Your ship flies 50% faster.' },
    scanner: { name: 'Mimic scanner', line: 'See which planets are mimics, and if their eyes are open, from far away.' },
    garage: { name: 'Garage', line: 'Paint your ship any colour at any of your bases.' },
    quiet: { name: 'Quiet engine', line: 'Mimics hear and see your ship from half as far.' },
    boots: { name: 'Spring boots', line: 'Jump higher and roll faster.' },
    megabase: { name: 'Megabase', line: 'The Colossus is yours: every machine in one place.' },
  };
  const BIOMES = {
    meadow: { c: [[44, 82, 36], [86, 132, 52], [140, 160, 84], [118, 112, 98]], grain: 'grass', amp: 0.034, f: 2.1, rough: 0.95, atm: [0.55, 0.8, 1.0], deco: 'meadow' },
    desert: { c: [[150, 96, 58], [206, 156, 96], [228, 196, 140], [176, 120, 84]], grain: 'sand', amp: 0.03, f: 1.8, rough: 1, atm: [1.0, 0.78, 0.5], deco: 'desert' },
    ice: { c: [[92, 130, 168], [176, 204, 226], [232, 242, 250], [150, 176, 200]], grain: 'ice', amp: 0.04, f: 2.4, rough: 0.55, atm: [0.6, 0.85, 1.0], deco: 'ice', ridge: true },
    coral: { c: [[200, 176, 130], [222, 200, 150], [92, 150, 110], [70, 120, 96]], grain: 'coral', amp: 0.05, f: 2.0, rough: 0.9, atm: [0.4, 0.95, 0.9], deco: 'coral', sea: -0.004, seaCol: 0x1d7f86 },
    ember: { c: [[34, 26, 24], [64, 50, 44], [100, 84, 74], [140, 120, 100]], grain: 'ember', amp: 0.045, f: 2.3, rough: 0.9, atm: [1.0, 0.45, 0.25], deco: 'ember', lava: -0.012 },
    gloom: { c: [[44, 30, 62], [84, 58, 104], [138, 108, 156], [110, 140, 120]], grain: 'moss', amp: 0.038, f: 2.0, rough: 0.9, atm: [0.75, 0.55, 1.0], deco: 'gloom' },
    redrock: { c: [[104, 46, 34], [150, 74, 50], [190, 116, 80], [120, 86, 70]], grain: 'rock', amp: 0.05, f: 2.2, rough: 1, atm: [1.0, 0.6, 0.45], deco: 'redrock', ridge: true },
    moon: { c: [[92, 90, 88], [132, 128, 124], [176, 172, 166], [110, 106, 102]], grain: 'moon', amp: 0.03, f: 2.6, rough: 1, atm: [0.8, 0.8, 0.85], deco: 'moon' },
    colossus: { c: [[50, 56, 48], [78, 86, 70], [116, 118, 100], [90, 84, 76]], grain: 'rock', amp: 0.022, f: 3.0, rough: 0.95, atm: [0.85, 0.5, 0.45], deco: 'colossus', ridge: true },
  };

  let mats = null, tex = null, shared = null;
  function common() {
    if (mats) return;
    const fl = Tex.flesh(301), fl2 = Tex.flesh(302, [120, 40, 52]), ch = Tex.chitin(501), rk = Tex.rock(41), bk = Tex.bark(5);
    const rep = (t, n) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(n, n); c.wrapS = c.wrapT = THREE.RepeatWrapping; return c; };
    tex = { grain: {} };
    mats = {
      flesh: new THREE.MeshStandardMaterial({ map: rep(fl.map, 3), bumpMap: rep(fl.bump, 3), bumpScale: 0.6, roughness: 0.38, metalness: 0, side: THREE.DoubleSide }),
      fleshIn: new THREE.MeshStandardMaterial({ map: rep(fl2.map, 4), bumpMap: rep(fl2.bump, 4), bumpScale: 0.6, roughness: 0.42, metalness: 0, side: THREE.BackSide, emissive: 0x200406, emissiveIntensity: 1 }),
      fleshFloor: new THREE.MeshStandardMaterial({ map: rep(fl2.map, 3), bumpMap: rep(fl2.bump, 3), bumpScale: 0.6, roughness: 0.45, emissive: 0x1a0406, emissiveIntensity: 1 }),
      tooth: new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.35, metalness: 0 }),
      chitin: new THREE.MeshStandardMaterial({ map: ch.map, bumpMap: ch.bump, bumpScale: 0.05, roughness: 0.55, metalness: 0.1 }),
      rock: new THREE.MeshStandardMaterial({ map: rep(rk.map, 1), bumpMap: rep(rk.bump, 1), bumpScale: 0.06, roughness: 0.92 }),
      bark: new THREE.MeshStandardMaterial({ map: bk.map, bumpMap: bk.bump, bumpScale: 0.04, roughness: 0.9 }),
      throat: new THREE.MeshBasicMaterial({ color: 0x140204 }),
      metal: new THREE.MeshStandardMaterial({ color: 0x9aa2ac, metalness: 0.7, roughness: 0.35 }),
      dark: new THREE.MeshStandardMaterial({ color: 0x2a2e34, metalness: 0.5, roughness: 0.5 }),
      lampW: new THREE.MeshStandardMaterial({ color: 0x221c10, emissive: 0xffd9a0, emissiveIntensity: 2.2 }),
    };
    shared = { glow: Tex.glow('255,255,255') };
  }
  function grainOf(kind) { if (!tex.grain[kind]) { const g = Tex.grain(kind, 200 + kind.length * 7); tex.grain[kind] = g; } return tex.grain[kind]; }

  // ---------- one planet ----------
  function make(def, scene, q) {
    common();
    const B = BIOMES[def.biome], R = def.R, seed = def.id.split('').reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) >>> 0, rnd = Tex.rng(seed);
    const N = def.mimic ? (def.boss ? 8 : 6) : 0, GAP = def.mimic ? 0.0016 * 100 / R : 0;
    const P = { def, R, N, B, seed, group: new THREE.Group(), body: new THREE.Group(), petals: [], eyes: [], seals: [], colliders: [], fuel: [],
      open: 0, openTo: 0, openSpeed: 1.2, tamed: false, alert: 0, eyeState: 'closed', eyeT: 4 + rnd() * 4, eyeOpen: 0, lunge: null, look: null, breath: rnd() * 10,
      hatchOpen: 0, hatchR: def.boss ? 4.2 : 2.6, decoGroups: [], mouthParts: [], details: [], bite: [] };
    P.group.position.set(...def.pos); P.group.add(P.body); scene.add(P.group);
    P.body.rotation.set(def.tilt[0], def.tilt[1], 0);
    P.baseQuat = P.body.quaternion.clone();
    // the chamber under the hatch
    // it must sit wholly inside the planet: its far top corner stays a few metres under the ground
    P.shaft = def.boss ? 12 : 8; const eMax = Math.sqrt(Math.pow(R - 3, 2) - Math.pow(R - P.shaft, 2));
    P.Rc = Math.min(def.boss ? 48 : 16, eMax / 1.55 - 0.5); P.Hc = def.boss ? 34 : Math.min(0.3 * R, 20);
    P.ceilY = -R + P.shaft; P.floorY = P.ceilY + P.Hc; P.cx = P.Rc * 0.55; // the chamber's middle is off to the side of the shaft
    P.rb = Math.max(6, -P.floorY - 4); // the mimic's gullet sits just inside the chamber floor

    // seals: spread round the planet between 118 and 134 degrees from the mouth (round the back, where the eyes can't see), near the middle of a petal
    if (def.mimic) {
      for (let k = 0; k < def.seals; k++) {
        const pi = Math.floor(k * N / def.seals + 0.3) % N, phi = (pi + 0.5 + (rnd() - 0.5) * 0.35) / N * TAU, th = (118 + rnd() * 16) * PI / 180;
        P.seals.push({ pi, phi, th, cut: false, dir: V(Math.sin(th) * Math.cos(phi), Math.cos(th), Math.sin(th) * Math.sin(phi)) });
      }
    }
    // ---------- the ground ----------
    const A = B.amp * R, f = B.f, sea = B.sea != null ? B.sea * R : B.lava != null ? B.lava * R : null;
    function rawH(x, y, z) {
      let n = B.ridge ? Noise3.ridge(x * f, y * f, z * f, seed) * 1.2 - 0.45 : Noise3.fbm(x * f, y * f, z * f, seed, 5) * 2 - 1;
      n += (Noise3.fbm(x * f * 6, y * f * 6, z * f * 6, seed + 9, 3) - 0.5) * 0.18;
      if (def.biome === 'moon' || def.biome === 'redrock') { // craters
        for (let k = 0; k < 3; k++) { const c = Noise3.value(x * (3 + k * 4), y * (3 + k * 4), z * (3 + k * 4), seed + 70 + k); if (c > 0.72) n -= (c - 0.72) * 3.2 / (k + 1); }
      }
      return n * A;
    }
    function height(d) { // d: unit vector in the body frame
      let h = rawH(d.x, d.y, d.z);
      const th = Math.acos(clamp(d.y, -1, 1));
      // flat ground round the back hatch (and a wide flat field on the Colossus)
      const flat = sstep(PI - (def.boss ? 0.16 : 0.2), PI - (def.boss ? 0.1 : 0.12), th); h *= 1 - flat;
      if (def.mimic) {
        // the seams between petals: a groove you can see if you know what to look for
        if (th < THETA_H + 0.02) {
          const phi = Math.atan2(d.z, d.x), seg = TAU / N; let dp = ((phi % seg) + seg) % seg; dp = Math.min(dp, seg - dp);
          const dist = dp * Math.sin(th) * R; h -= R * 0.006 * Math.exp(-dist * dist / 1.4) * sstep(0.05, 0.25, th);
        }
        h -= R * 0.004 * Math.exp(-Math.pow((th - THETA_H) * R / 1.3, 2));
        for (const s of P.seals) { const c = d.dot(s.dir); if (c > 0.99) h *= 1 - sstep(0.9925, 0.998, c) * 0.9; }
      }
      return h;
    }
    P.height = height;
    P.ground = d => R + Math.max(height(d), sea == null ? -1e9 : sea);
    P.sea = sea;

    const gr = grainOf(B.grain);
    const surf = new THREE.MeshStandardMaterial({ vertexColors: true, map: gr.map, bumpMap: gr.bump, bumpScale: 0.12, roughness: Math.max(0.8, B.rough), metalness: 0 });
    P.surfMat = surf;
    const tmp = V(), cl = new THREE.Color();
    function colorAt(d, h) {
      const t = clamp((h / A + 1) * 0.5, 0, 1), n = Noise3.fbm(d.x * 9, d.y * 9, d.z * 9, seed + 3, 3), C = B.c;
      let c = t < 0.4 ? C[0].map((v, i) => v + (C[1][i] - v) * (t / 0.4)) : t < 0.75 ? C[1].map((v, i) => v + (C[2][i] - v) * ((t - 0.4) / 0.35)) : C[2].map((v, i) => v + (C[3][i] - v) * ((t - 0.75) / 0.25));
      const p2 = Noise3.fbm(d.x * 2.6, d.y * 2.6, d.z * 2.6, seed + 13, 4), p3 = Noise3.fbm(d.x * 5, d.y * 5, d.z * 5, seed + 29, 3);
      c = c.map(v => v * (0.7 + n * 0.3 + p2 * 0.35));
      const dry = clamp((p3 - 0.56) * 4, 0, 1) * 0.55, alt = C[3]; c = c.map((v, i) => v + (alt[i] * 1.1 - v) * dry); // patches of another colour (dry grass, dark sand, old ice)
      if (sea != null && h < sea) { const deep = clamp((sea - h) / (A * 0.5), 0, 1); c = B.lava != null ? [255, 120 - deep * 40, 30] : [40 - deep * 20, 130 - deep * 50, 136 - deep * 30]; } // seen from far away the sea is in the ground's colours
      else if (def.biome === 'ember' && h < A * -0.15) { const g = clamp((-0.15 - h / A) * 3, 0, 1); c = c.map((v, i) => v + ([255, 110, 30][i] - v) * g * 0.6); }
      return cl.setRGB(c[0] / 255, c[1] / 255, c[2] / 255).convertSRGBToLinear();
    }
    // a patch of the sphere between two angles from the mouth and two angles round it; radius from the ground, or fixed
    function patch(th0, th1, ph0, ph1, nt, np, opt = {}) {
      const pos = [], col = [], uv = [], idx = [], sc = opt.uvScale || 7;
      for (let j = 0; j <= nt; j++) {
        const th = th0 + (th1 - th0) * j / nt;
        for (let i = 0; i <= np; i++) {
          const ph = ph0 + (ph1 - ph0) * i / np;
          tmp.set(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph));
          let r = opt.r;
          if (r == null) { const h = height(tmp); r = R + h; const c = colorAt(tmp, h); col.push(c.r, c.g, c.b); }
          pos.push(tmp.x * r, tmp.y * r, tmp.z * r); uv.push(ph * R / sc, th * R / sc);
        }
      }
      for (let j = 0; j < nt; j++) for (let i = 0; i < np; i++) { const a = j * (np + 1) + i, b = a + 1, c = a + np + 1, d = c + 1; if (opt.inward) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      if (col.length) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx); g.computeVertexNormals(); return g;
    }
    const det = def.boss ? 1.5 : 1, nT = Math.round(clamp(R * 0.7, 36, 90) * det * (q === 'low' ? 0.6 : q === 'medium' ? 0.8 : 1));
    const dirOf = (th, ph) => V(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph));
    const onGround = (th, ph, lift = 0) => { const d = dirOf(th, ph); return d.multiplyScalar(P.ground(d) + lift); };

    if (!def.mimic) {
      const g = patch(0.0001, PI - 0.0001, 0, TAU, nT, nT * 2);
      const m = new THREE.Mesh(g, surf); m.receiveShadow = true; m.castShadow = true; P.body.add(m); P.shell = m;
    } else {
      // the back cap, where the hatch is
      const cap = new THREE.Mesh(patch(THETA_H, PI - P.hatchR * 0.98 / R, 0, TAU, Math.round(nT * 0.3), N * 14), surf); cap.receiveShadow = cap.castShadow = true; P.body.add(cap); P.cap = cap;
      // petals
      const tooth = new THREE.ConeGeometry(1, 1, 7, 1); tooth.translate(0, 0.5, 0); tooth.rotateX(PI / 2); // points along +z
      for (let k = 0; k < N; k++) {
        const ph0 = k / N * TAU + GAP, ph1 = (k + 1) / N * TAU - GAP, phm = (k + 0.5) / N * TAU;
        const piv = new THREE.Group(), hinge = V(Math.sin(THETA_H) * Math.cos(phm) * R, Math.cos(THETA_H) * R, Math.sin(THETA_H) * Math.sin(phm) * R);
        piv.position.copy(hinge); P.body.add(piv);
        const holder = new THREE.Group(); holder.position.copy(hinge).negate(); piv.add(holder);
        const outer = new THREE.Mesh(patch(0.0001, THETA_H, ph0, ph1, nT, Math.round(nT / N * 2.4)), surf); outer.castShadow = outer.receiveShadow = true; holder.add(outer);
        const ri = R * 0.93, inner = new THREE.Mesh(patch(0.0001, THETA_H, ph0, ph1, Math.round(nT * 0.5), Math.round(nT / N * 1.2), { r: ri, inward: true, uvScale: 26 }), mats.flesh); holder.add(inner); P.mouthParts.push(inner);
        // the edges of the petal: flesh between the ground and the inside
        for (const ph of [ph0, ph1]) {
          const pos = [], uv = [], idx = [], n = nT;
          for (let j = 0; j <= n; j++) { const th = 0.0001 + (THETA_H - 0.0001) * j / n, d = dirOf(th, ph), ro = P.ground(d) - 0.05; pos.push(d.x * ro, d.y * ro, d.z * ro, d.x * ri, d.y * ri, d.z * ri); uv.push(th * 4, 0, th * 4, 0.5); }
          for (let j = 0; j < n; j++) { const a = j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const em = new THREE.Mesh(g, mats.flesh); holder.add(em); P.mouthParts.push(em);
        }
        // teeth: two rows along the petal's edges on the inside, and a few round the tip, hidden while it's shut
        const tl = [];
        for (const [ph, side] of [[ph0, 1], [ph1, -1]]) for (let th = 0.12; th < THETA_H - 0.25; th += (def.boss ? 1.6 : 1.1) / R * 4.2) {
          const s = (0.9 + rnd() * 0.7) * R * (def.boss ? 0.012 : 0.02), ph2 = ph + side * (s * 0.9) / (R * Math.sin(th));
          const p = dirOf(th, ph2).multiplyScalar(ri - 0.05), inward = p.clone().negate().normalize(), tang = dirOf(th, ph + side * 0.5).sub(dirOf(th, ph)).normalize();
          tl.push({ p, dir: inward.multiplyScalar(0.75).add(tang.multiplyScalar(0.55)).normalize(), s });
        }
        const tm = new THREE.InstancedMesh(tooth, mats.tooth, tl.length), mx = new THREE.Matrix4(), qq = new THREE.Quaternion(), sv = V();
        tl.forEach((t, i) => { qq.setFromUnitVectors(V(0, 0, 1), t.dir); mx.compose(t.p, qq, sv.set(t.s * 0.42, t.s * 0.42, t.s * 1.5)); tm.setMatrixAt(i, mx); }); holder.add(tm); P.mouthParts.push(tm); P.bite.push(tm);
        const deco = new THREE.Group(); holder.add(deco); P.decoGroups.push(deco);
        P.petals.push({ piv, holder, axis: V(-Math.sin(phm), 0, Math.cos(phm)), phm, ph0, ph1, deco, outer });
      }
      // the inside of the mouth: a band of flesh below the petals, a lip, and the gullet down to the throat
      const band = new THREE.Mesh(patch(PI / 2, THETA_H, 0, TAU, Math.round(nT * 0.35), N * 10, { r: R * 0.92, uvScale: 22 }), mats.flesh); P.body.add(band); P.mouthParts.push(band);
      const lip = new THREE.Mesh(new THREE.RingGeometry(P.rb, R * 0.92, N * 10, 2), mats.fleshFloor); lip.rotation.x = -PI / 2; P.body.add(lip); P.mouthParts.push(lip);
      const bowlG = new THREE.SphereGeometry(P.rb, N * 8, 16, 0, TAU, PI / 2, PI / 2); const bowl = new THREE.Mesh(bowlG, mats.fleshIn); P.body.add(bowl); P.mouthParts.push(bowl); P.bite.push(bowl);
      const throat = new THREE.Mesh(new THREE.CircleGeometry(P.rb * 0.28, 24), mats.throat); throat.rotation.x = -PI / 2; throat.position.y = -P.rb * 0.96 + 0.2; P.body.add(throat); P.mouthParts.push(throat); P.bite.push(throat);
      const tg = new THREE.PointLight(0xff4020, 0, R * 1.2, 2); tg.position.set(0, -P.rb * 0.5, 0); tg.visible = false; P.body.add(tg); P.throatLight = tg; // lit through one shared light (game.js throatLight): every light costs on every pixel
      // a tongue lying in the gullet
      { const sh = new THREE.Shape(); sh.moveTo(-0.5, 0); sh.bezierCurveTo(-0.6, 0.6, -0.35, 1.0, 0, 1.05); sh.bezierCurveTo(0.35, 1.0, 0.6, 0.6, 0.5, 0); const tgG = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 3, curveSegments: 16 });
        const tongue = new THREE.Mesh(tgG, mats.fleshFloor); tongue.scale.setScalar(P.rb * 0.7); tongue.rotation.x = -PI / 2 + 0.35; tongue.position.set(0, -P.rb * 0.86, P.rb * 0.25); P.body.add(tongue); P.mouthParts.push(tongue); P.bite.push(tongue); }
      P.throatPos = V(0, -P.rb * 0.8, 0);
      // a ring of big teeth round the edge of the gullet, pointing up out of the mouth
      { const n = Math.round(P.rb * 1.6), tm = new THREE.InstancedMesh(tooth, mats.tooth, n), mx = new THREE.Matrix4(), qq = new THREE.Quaternion(), sv = V();
        for (let i = 0; i < n; i++) { const a = i / n * TAU, s = P.rb * (0.08 + rnd() * 0.05), p = V(Math.cos(a) * P.rb * 1.02, 0, Math.sin(a) * P.rb * 1.02), d = V(-Math.cos(a) * 0.35, 1, -Math.sin(a) * 0.35).normalize(); qq.setFromUnitVectors(V(0, 0, 1), d); mx.compose(p, qq, sv.set(s * 0.45, s * 0.45, s * 1.6)); tm.setMatrixAt(i, mx); }
        P.body.add(tm); P.mouthParts.push(tm); P.bite.push(tm); }

      // ---------- eyes: one per petal, in a ring near the mouth ----------
      const irisCol = { meadow: [214, 156, 40], desert: [60, 170, 200], ice: [200, 60, 40], coral: [230, 200, 60], ember: [120, 230, 120], gloom: [240, 120, 40], colossus: [240, 60, 40] }[def.biome] || [214, 150, 40];
      const eyeT = Tex.eye(401 + seed % 50, irisCol);
      const eyeMat = new THREE.MeshStandardMaterial({ map: eyeT, roughness: 0.15, metalness: 0, emissive: 0xffffff, emissiveMap: eyeT, emissiveIntensity: 0.25 });
      const er = R * (def.boss ? 0.032 : 0.05), eth = (def.boss ? 18 : 24) * PI / 180;
      const lidMat = surf;
      for (let k = 0; k < N; k++) {
        const pt = P.petals[k], d = dirOf(eth, pt.phm), base = d.clone().multiplyScalar(P.ground(d) - er * 0.35);
        const g = new THREE.Group(); g.position.copy(base); g.quaternion.setFromUnitVectors(V(0, 1, 0), d); pt.holder.add(g);
        const socket = new THREE.Mesh(new THREE.TorusGeometry(er * 1.05, er * 0.32, 10, 28), mats.flesh); socket.rotation.x = PI / 2; socket.position.y = er * 0.2; g.add(socket); P.details.push(socket);
        const ball = new THREE.Mesh(new THREE.SphereGeometry(er, 32, 20), eyeMat); g.add(ball);
        // two lids of planet skin that close over the eye
        const lidG = new THREE.SphereGeometry(er * 1.07, 28, 12, 0, PI, 0, PI);
        const lidA = new THREE.Mesh(lidG, lidMat), lidB = new THREE.Mesh(lidG, lidMat); lidA.castShadow = lidB.castShadow = true;
        const la = new THREE.Group(), lb = new THREE.Group(); la.add(lidA); lb.add(lidB); lidA.rotation.y = 0; lidB.rotation.y = PI; g.add(la, lb); P.details.push(la, lb);
        P.eyes.push({ g, ball, la, lb, d, base, er, look: new THREE.Quaternion() });
      }
      P.eyeMat = eyeMat;

      // ---------- seals: a fleshy pod with a glowing knot, and a nerve running over the ground to the hatch ----------
      const podG = new THREE.SphereGeometry(1, 20, 14); { const p = podG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + (Noise3.value(x * 3, y * 3, z * 3, 5) - 0.5) * 0.35; p.setXYZ(i, x * n, y * n * 0.75, z * n); } podG.computeVertexNormals(); }
      for (const s of P.seals) {
        const pt = P.petals[s.pi], gp = s.dir.clone().multiplyScalar(P.ground(s.dir));
        const g = new THREE.Group(); g.position.copy(gp); g.quaternion.setFromUnitVectors(V(0, 1, 0), s.dir); pt.holder.add(g); P.details.push(g);
        const sz = def.boss ? 2.2 : 1.6;
        const pod = new THREE.Mesh(podG, mats.flesh); pod.scale.setScalar(sz); pod.position.y = sz * 0.35; pod.castShadow = true; g.add(pod);
        const knotM = new THREE.MeshStandardMaterial({ color: 0x501010, emissive: 0xff5a2a, emissiveIntensity: 2.4, roughness: 0.4 });
        const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(sz * 0.42, sz * 0.12, 64, 8, 2, 3), knotM); knot.position.y = sz * 1.15; g.add(knot);
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: shared.glow, color: 0xff6a3a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(sz * 4); glow.position.y = sz * 1.15; g.add(glow);
        // the nerve to the hatch, lying along the ground (drawn on the body: only while the mimic is shut)
        const pts = []; const back = V(0, -1, 0);
        for (let i = 0; i <= 48; i++) { const t = i / 48, d = s.dir.clone().lerp(back, t); if (d.lengthSq() < 1e-6) d.set(1e-3, -1, 0); d.normalize(); const wob = Math.sin(t * 17 + s.phi * 3) * 0.04 * (1 - t) * Math.sin(t * PI); d.applyAxisAngle(V(0, 1, 0), wob).normalize(); pts.push(d.multiplyScalar(P.ground(d) + 0.12)); }
        const nerveM = new THREE.MeshStandardMaterial({ color: 0x4a0e12, emissive: 0x901808, emissiveIntensity: 0.5, roughness: 0.6, bumpMap: mats.flesh.bumpMap, bumpScale: 0.4 });
        const nerve = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, def.boss ? 0.38 : 0.24, 6), nerveM); P.body.add(nerve);
        Object.assign(s, { g, knot, knotM, glow, nerve, nerveM, pos: gp });
      }

      // ---------- the back hatch: a raised collar of shell, two thick hinged doors, bolts and lamps, and a ribbed shaft below ----------
      const hd = V(0, -1, 0), hy = -P.ground(hd), hr = P.hatchR;
      const hatch = new THREE.Group(); hatch.position.set(0, hy, 0); hatch.rotation.x = PI; P.body.add(hatch); P.hatch = hatch; P.details.push(hatch); // +y here points out of the ground
      const collarG = new THREE.LatheGeometry([[hr, -1.2], [hr, 0.55], [hr * 1.06, 0.74], [hr * 1.3, 0.8], [hr * 1.5, 0.66], [hr * 1.75, 0.3], [hr * 2.05, -0.35]].reverse().map(([x, y]) => new THREE.Vector2(x, y)), 48);
      const collar = new THREE.Mesh(collarG, mats.chitin); collar.castShadow = collar.receiveShadow = true; hatch.add(collar);
      const bandM = new THREE.MeshStandardMaterial({ color: 0x3a3430, metalness: 0.55, roughness: 0.45 });
      const hband = new THREE.Mesh(new THREE.TorusGeometry(hr * 1.62, 0.09, 8, 56), bandM); hband.rotation.x = PI / 2; hband.position.y = 0.52; hatch.add(hband);
      const boltG = new THREE.CylinderGeometry(0.1, 0.13, 0.12, 8), bolts = new THREE.InstancedMesh(boltG, bandM, 16), hm = new THREE.Matrix4();
      for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; hm.makeTranslation(Math.cos(a) * hr * 1.22, 0.82, Math.sin(a) * hr * 1.22); bolts.setMatrixAt(k, hm); } hatch.add(bolts);
      const lampM = new THREE.MeshStandardMaterial({ color: 0x302010, emissive: 0xffb050, emissiveIntensity: 1.6 }); P.hatchLampM = lampM;
      for (let k = 0; k < 4; k++) { const a = (k + 0.5) / 4 * TAU, l = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), lampM); l.position.set(Math.cos(a) * hr * 1.5, 0.7, Math.sin(a) * hr * 1.5); hatch.add(l); }
      // the doors: two half discs hinged on opposite sides, each with a raised rim, ribs, and a glowing seam where they meet
      const doorM = mats.chitin, seamM = new THREE.MeshStandardMaterial({ color: 0x102a24, emissive: 0x40ffd0, emissiveIntensity: 1.2 }); P.hatchSeamM = seamM;
      P.doors = [];
      for (const sd of [1, -1]) {
        const piv = new THREE.Group(); piv.position.set(sd * hr * 1.04, 0.72, 0); hatch.add(piv);
        const d = new THREE.Group(); d.position.x = -sd * hr * 1.04; piv.add(d);
        const slab = new THREE.Mesh(new THREE.CylinderGeometry(hr * 1.04, hr * 1.04, 0.3, 32, 1, false, sd > 0 ? 0 : PI, PI), doorM); slab.castShadow = true; d.add(slab);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(hr * 0.8, 0.07, 6, 24, PI), bandM); rim.rotation.x = PI / 2; rim.rotation.z = sd > 0 ? -PI / 2 : PI / 2; rim.position.y = 0.17; d.add(rim);
        for (const z of [-0.45, 0, 0.45]) { const rib = new THREE.Mesh(new THREE.BoxGeometry(hr * 0.9, 0.1, 0.14), bandM); rib.position.set(sd * hr * 0.5, 0.18, z * hr); d.add(rib); }
        const seam = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, hr * 2.02), seamM); seam.position.x = sd * 0.04; d.add(seam);
        if (sd > 0) { const wheel = new THREE.Mesh(new THREE.TorusGeometry(hr * 0.22, 0.06, 6, 18), bandM); wheel.rotation.x = PI / 2; wheel.position.set(hr * 0.45, 0.3, 0); d.add(wheel); const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 8), bandM); hub.position.set(hr * 0.45, 0.25, 0); d.add(hub); }
        P.doors.push({ piv, sd });
      }
      // ribs down the shaft, and a dark floor under them while the chamber isn't drawn
      const ribG = new THREE.TorusGeometry(hr * 0.97, 0.11, 6, 28), ribs = new THREE.InstancedMesh(ribG, mats.chitin, Math.floor(P.shaft / 1.6));
      for (let k = 0; k < ribs.count; k++) { hm.makeRotationX(PI / 2).setPosition(0, -1.4 - k * 1.6, 0); ribs.setMatrixAt(k, hm); } hatch.add(ribs);
      P.locks = []; P.blades = [];
      if (def.boss) { // the Colossus has a ring of six lights: one for each mimic you've tamed
        P.bossLocks = [];
        for (let k = 0; k < 6; k++) { const a = (k + 0.5) / 6 * TAU, m = new THREE.Mesh(new THREE.OctahedronGeometry(hr * 0.22), new THREE.MeshStandardMaterial({ color: 0x202020, emissive: 0x404040, emissiveIntensity: 1 })); m.position.set(Math.cos(a) * hr * 2.3, 0.4, Math.sin(a) * hr * 2.3); hatch.add(m); P.bossLocks.push(m); }
      }
      const hole = new THREE.Mesh(new THREE.CircleGeometry(hr, 24), new THREE.MeshBasicMaterial({ color: 0x050102 })); hole.rotation.x = PI / 2; hole.position.y = -P.shaft + 0.3; hatch.add(hole); P.hole = hole;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(hr, hr, P.shaft + 1, 20, 1, true), mats.fleshIn); shaft.position.set(0, -R + P.shaft / 2, 0); P.body.add(shaft); P.details.push(shaft);
      buildChamber(P);
    }

    // a sea (Coralmaw) or lava (Emberlid)
    if (sea != null) {
      const isLava = B.lava != null, sg = new THREE.SphereGeometry(R + sea, 96, 48), lt = isLava ? Tex.tex(Tex.grey(256, 256, Tex.fbm(256, 256, 9, 8, 5, 0.6))) : null;
      const sm = isLava ? new THREE.MeshStandardMaterial({ color: 0x3a0d04, emissive: 0xff5a10, emissiveIntensity: 1.6, roughness: 0.6, map: lt, emissiveMap: lt })
        : new THREE.MeshPhysicalMaterial({ color: B.seaCol, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.78, clearcoat: 1, clearcoatRoughness: 0.15 });
      if (isLava) lt.repeat.set(6, 3);
      const seaM = new THREE.Mesh(sg, sm); seaM.receiveShadow = !isLava;
      // the sea is split like the planet so it opens with the petals: simplest is to hide it while open
      P.body.add(seaM); P.seaMesh = seaM;
    }
    // a soft glow of air round the planet
    { const ag = new THREE.SphereGeometry(R * 1.12, 64, 32), c = B.atm;
      const am = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, uniforms: { c: { value: new THREE.Vector3(...c) }, k: { value: def.boss ? 0.35 : 0.5 } },
        vertexShader: 'varying vec3 vN;varying vec3 vV;void main(){vec4 w=modelMatrix*vec4(position,1.0);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader: 'uniform vec3 c;uniform float k;varying vec3 vN;varying vec3 vV;void main(){float f=1.0-abs(dot(vN,vV));f=pow(f,4.0);gl_FragColor=vec4(c*f*k,f*k);}' });
      const atm = new THREE.Mesh(ag, am); P.group.add(atm); P.atm = atm; }

    decorate(P, rnd, q, dirOf, onGround);
    return P;
  }

  // ---------- trees, rocks, spires and so on ----------
  function decorate(P, rnd, q, dirOf, onGround) {
    const { def, R, B } = P, D = B.deco, many = q === 'low' ? 0.5 : q === 'high' ? 1.25 : 1;
    const area = 4 * PI * R * R, count = Math.round(clamp(area / 900, 40, 520) * many);
    const kinds = { // [geometry maker, material, size range, chance, collider radius factor, cover]
      meadow: [['tree', 0.55], ['rock', 0.3], ['bush', 0.15]], desert: [['pillar', 0.45], ['rock', 0.55]], ice: [['spike', 0.55], ['rock', 0.45]],
      coral: [['coral', 0.6], ['rock', 0.4]], ember: [['column', 0.5], ['rock', 0.35], ['vent', 0.15]], gloom: [['mushroom', 0.5], ['crystal', 0.3], ['rock', 0.2]],
      redrock: [['rock', 0.7], ['pillar', 0.3]], moon: [['rock', 1]], colossus: [['spire', 0.18], ['rock', 0.82]] }[D];
    const geo = {}, mat = {}, rc = B.c;
    const col = (c, k = 1) => new THREE.Color(c[0] / 255 * k, c[1] / 255 * k, c[2] / 255 * k).convertSRGBToLinear();
    function lump(seed, sx = 1, sy = 1, sz = 1, det = 1) { const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 0.75 + Noise3.fbm(x * 1.7 + seed, y * 1.7, z * 1.7, seed, 3) * 0.6; p.setXYZ(i, x * n * sx, y * n * sy, z * n * sz); } g.computeVertexNormals(); return g; }
    const merge = parts => { // simple merge of non-indexed geometries with a colour per part
      const pos = [], nor = [], cols = [];
      for (const [g, c] of parts) { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); const a = n.attributes.position.array, b = n.attributes.normal.array; for (let i = 0; i < a.length; i++) { pos.push(a[i]); nor.push(b[i]); } for (let i = 0; i < a.length / 3; i++) cols.push(c.r, c.g, c.b); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); return g;
    };
    const vmat = (o = {}) => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.85 }, o));
    for (const [k] of kinds) {
      if (k === 'rock') { geo[k] = lump(3, 1, 0.7, 1, 2); const rm = mats.rock.clone(); rm.color = col(rc[3].map(v => Math.min(255, v * 1.9))); mat[k] = rm; }
      if (k === 'tree') { // a trunk and three leafy clumps
        const tr = new THREE.CylinderGeometry(0.16, 0.3, 3.2, 7); tr.translate(0, 1.6, 0);
        const parts = [[tr, col([92, 64, 44])]]; for (const [x, y, z, s] of [[0, 3.6, 0, 1.5], [0.8, 3.0, 0.3, 1.0], [-0.6, 3.2, -0.5, 1.1], [0.1, 4.5, 0.2, 0.9]]) { const l = lump(x * 9 + y, s, s * 0.85, s, 1); l.translate(x, y, z); parts.push([l, col([62 + y * 8, 112 + y * 6, 44])]); }
        geo[k] = merge(parts); mat[k] = vmat({ flatShading: true });
      }
      if (k === 'bush') { geo[k] = merge([[lump(11, 1, 0.6, 1, 1), col([70, 118, 50])]]); mat[k] = vmat({ flatShading: true }); }
      if (k === 'pillar') { const g = new THREE.CylinderGeometry(0.9, 1.3, 7, 8, 6); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), n = 1 + (Noise3.value(p.getX(i), y * 0.8, p.getZ(i), 9) - 0.5) * 0.5; p.setX(i, p.getX(i) * n); p.setZ(i, p.getZ(i) * n); } g.translate(0, 3.2, 0); g.computeVertexNormals(); geo[k] = g; const m = mats.rock.clone(); m.color = col(rc[2].map(v => Math.min(255, v * 1.5))); mat[k] = m; }
      if (k === 'arch') { const g = new THREE.TorusGeometry(3, 0.8, 8, 16, PI); g.computeVertexNormals(); geo[k] = g; const m = mats.rock.clone(); m.color = col(rc[2], 1.05); mat[k] = m; }
      if (k === 'spike') { const g = new THREE.ConeGeometry(0.9, 6, 6, 1); g.translate(0, 2.8, 0); geo[k] = g; mat[k] = new THREE.MeshPhysicalMaterial({ color: 0xcfe9ff, roughness: 0.08, metalness: 0, transmission: 0, clearcoat: 1, transparent: true, opacity: 0.88 }); }
      if (k === 'coral') { // a branching coral fan made from bent tubes
        const parts = [], r2 = Tex.rng(77), cc = col([230, 120, 110]);
        const branch = (p, d, len, rad, lvl) => { const e = p.clone().addScaledVector(d, len); const c = new THREE.QuadraticBezierCurve3(p, p.clone().addScaledVector(d, len * 0.5).add(V((r2() - 0.5) * 0.6, 0, (r2() - 0.5) * 0.6)), e); parts.push([new THREE.TubeGeometry(c, 6, rad, 5), cc]); if (lvl < 3) for (let i = 0; i < 2; i++) branch(e, d.clone().add(V((r2() - 0.5) * 1.3, 0.3, (r2() - 0.5) * 1.3)).normalize(), len * 0.7, rad * 0.7, lvl + 1); };
        branch(V(), V(0, 1, 0), 1.8, 0.28, 0); geo[k] = merge(parts); mat[k] = vmat({ roughness: 0.6 });
      }
      if (k === 'column') { const parts = []; for (let i = 0; i < 5; i++) { const h = 3 + Tex.rng(i + 3)() * 4, g = new THREE.CylinderGeometry(0.7, 0.7, h, 6); g.translate(Math.cos(i * 1.3) * 1.2 * (i > 0), h / 2, Math.sin(i * 1.3) * 1.2 * (i > 0)); parts.push([g, col([60, 52, 48], 1 + i * 0.05)]); } geo[k] = merge(parts); mat[k] = vmat({ flatShading: true, roughness: 0.9 }); }
      if (k === 'vent') { const g = new THREE.CylinderGeometry(0.6, 1.6, 1.4, 9, 1, true); g.translate(0, 0.7, 0); geo[k] = g; mat[k] = new THREE.MeshStandardMaterial({ color: 0x2a1c16, emissive: 0xff5010, emissiveIntensity: 0.9, roughness: 0.9, side: THREE.DoubleSide }); }
      if (k === 'mushroom') { const st = new THREE.CylinderGeometry(0.35, 0.55, 4, 8); st.translate(0, 2, 0); const cp = new THREE.SphereGeometry(2.2, 16, 8, 0, TAU, 0, PI / 2); cp.scale(1, 0.55, 1); cp.translate(0, 3.9, 0); geo[k] = merge([[st, col([210, 200, 220])], [cp, col([150, 70, 200])]]); mat[k] = vmat({ roughness: 0.6, emissive: 0x2a0844, emissiveIntensity: 1 }); }
      if (k === 'crystal') { const parts = []; for (let i = 0; i < 4; i++) { const g = new THREE.OctahedronGeometry(1, 0); g.scale(0.5, 2 + i * 0.4, 0.5); g.rotateZ((i - 1.5) * 0.3); g.translate((i - 1.5) * 0.5, 1.5, 0); parts.push([g, col([150, 220, 255])]); } geo[k] = merge(parts); mat[k] = vmat({ roughness: 0.1, emissive: 0x2a60aa, emissiveIntensity: 0.6, flatShading: true }); }
      if (k === 'spire') { const g = new THREE.CylinderGeometry(0.2, 2.6, 18, 7, 8); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), n = 1 + (Noise3.value(p.getX(i) * 0.5, y * 0.3, p.getZ(i) * 0.5, 4) - 0.5) * 0.6; p.setX(i, p.getX(i) * n); p.setZ(i, p.getZ(i) * n); } g.translate(0, 8.5, 0); g.computeVertexNormals(); geo[k] = g; const m = mats.rock.clone(); m.color = col([200, 192, 170]); mat[k] = m; }
    }
    const sizeOf = { rock: [0.8, 3.4], tree: [0.8, 1.5], bush: [0.6, 1.2], pillar: [0.8, 1.8], arch: [0.8, 1.4], spike: [0.6, 1.7], coral: [1.2, 2.4], column: [0.8, 1.5], vent: [0.8, 1.3], mushroom: [0.8, 1.9], crystal: [0.7, 1.6], spire: [0.7, 1.5] };
    const coverR = { rock: 1.0, tree: 0.35, bush: 0.7, pillar: 1.2, arch: 0.8, spike: 0.8, coral: 0.6, column: 1.8, vent: 1.0, mushroom: 0.5, crystal: 0.8, spire: 2.2 };
    const isCover = { rock: 1, tree: 1, pillar: 1, column: 1, mushroom: 1, spire: 1, arch: 0, bush: 0, spike: 1, coral: 1, crystal: 1, vent: 0 };
    // gather the spots, then make one instanced mesh per kind per petal (petals move on their own)
    const groupsOf = def.mimic ? [...P.decoGroups, P.cap] : [P.body];
    const buckets = new Map(); const tmpD = V();
    const tries = count * 3; let placed = 0;
    for (let t = 0; t < tries && placed < count; t++) {
      const u = rnd() * 2 - 1, a = rnd() * TAU, s = Math.sqrt(1 - u * u); tmpD.set(s * Math.cos(a), u, s * Math.sin(a));
      const th = Math.acos(tmpD.y); let ph = Math.atan2(tmpD.z, tmpD.x); if (ph < 0) ph += TAU;
      if (def.mimic) {
        if (th > PI - (def.boss ? 0.2 : 0.3)) continue;                     // keep the hatch clear
        if (th < (def.boss ? 0.36 : 0.52)) continue;                       // keep the eyes clear
        const seg = TAU / P.N; let dp = ph % seg; dp = Math.min(dp, seg - dp); if (dp * Math.sin(th) * P.R < 3.2 && th < THETA_H + 0.06) continue; // and the seams
        if (Math.abs(th - THETA_H) * P.R < 3) continue;
        if (P.seals.some(se => tmpD.dot(se.dir) > Math.cos(9 / P.R))) continue;
      }
      if (P.sea != null && P.height(tmpD) < P.sea + 0.3) continue;
      let pick = rnd(), kind = kinds[0][0]; for (const [kk, ch] of kinds) { if (pick < ch) { kind = kk; break; } pick -= ch; }
      const gi = !def.mimic ? 0 : th >= THETA_H ? P.N : Math.floor(ph / (TAU / P.N)) % P.N;
      const key = kind + ':' + gi; if (!buckets.has(key)) buckets.set(key, { kind, gi, list: [] });
      const [s0, s1] = sizeOf[kind], sz = (s0 + rnd() * (s1 - s0)) * (def.boss ? 1.8 : 1);
      const d = tmpD.clone(), r = P.ground(d), p = d.clone().multiplyScalar(r - 0.25 * sz);
      buckets.get(key).list.push({ p, d, sz, spin: rnd() * TAU });
      P.colliders.push({ p: d.clone().multiplyScalar(r + coverR[kind] * sz * (kind === 'tree' ? 1.5 : 0.6)), r: coverR[kind] * sz * (kind === 'tree' ? 1.2 : 1), cover: !!isCover[kind], gi, kind, top: kind === 'tree' ? d.clone().multiplyScalar(r + 3.6 * sz) : null, topR: 1.6 * sz });
      placed++;
    }
    const mx = new THREE.Matrix4(), qq = new THREE.Quaternion(), q2 = new THREE.Quaternion(), sv = V();
    for (const b of buckets.values()) {
      const im = new THREE.InstancedMesh(geo[b.kind], mat[b.kind], b.list.length); im.castShadow = true; im.receiveShadow = true;
      b.list.forEach((it, i) => { qq.setFromUnitVectors(V(0, 1, 0), it.d); q2.setFromAxisAngle(V(0, 1, 0), it.spin); qq.multiply(q2); mx.compose(it.p, qq, sv.setScalar(it.sz)); im.setMatrixAt(i, mx); });
      const g = groupsOf[b.gi] || P.body; if (g === P.cap) { const holder = new THREE.Group(); P.body.add(holder); holder.add(im); P.capDeco = P.capDeco || []; P.capDeco.push(holder); } else g.add(im);
    }
    // the little fuel crystals on real planets: roll into one to fill up your ship
    if (false) {
      const cg = new THREE.OctahedronGeometry(0.7, 0); cg.scale(0.7, 1.6, 0.7);
      const cm = new THREE.MeshStandardMaterial({ color: 0xffa040, emissive: 0xff7a10, emissiveIntensity: 1.6, roughness: 0.2, flatShading: true });
      for (let k = 0; k < 14; k++) { const u = rnd() * 2 - 1, a = rnd() * TAU, s = Math.sqrt(1 - u * u), d = V(s * Math.cos(a), u, s * Math.sin(a)); const m = new THREE.Mesh(cg, cm); m.position.copy(d).multiplyScalar(P.ground(d) + 1.2); m.quaternion.setFromUnitVectors(V(0, 1, 0), d); P.body.add(m); P.fuel.push({ m, d, p: m.position.clone(), back: 0 }); }
    }
  }

  // ---------- the brain chamber ----------
  function buildChamber(P) {
    const { R, Rc, Hc, cx, ceilY, floorY, def } = P, g = new THREE.Group(); P.body.add(g); P.chamber = g; g.visible = false;
    const yc = (ceilY + floorY) / 2;
    // walls: a lumpy cylinder of flesh seen from inside, with ribs
    const wg = new THREE.CylinderGeometry(Rc, Rc, Hc, 48, 10, true), wp = wg.attributes.position;
    for (let i = 0; i < wp.count; i++) { const x = wp.getX(i), y = wp.getY(i), z = wp.getZ(i), a = Math.atan2(z, x), n = 1 + (Noise3.fbm(Math.cos(a) * 2, y / Hc * 3, Math.sin(a) * 2, 11, 3) - 0.5) * 0.3 + Math.pow(Math.abs(Math.sin(a * 7)), 12) * 0.06; wp.setX(i, x * n); wp.setZ(i, z * n); }
    wg.computeVertexNormals(); const walls = new THREE.Mesh(wg, mats.fleshIn); walls.position.set(cx, yc, 0); g.add(walls);
    // floor (you stand on it: the walkable side faces -y, towards the hatch) and ceiling with the shaft hole
    const fl = new THREE.Mesh(new THREE.CircleGeometry(Rc * 1.15, 48), mats.fleshFloor); fl.rotation.x = PI / 2; fl.position.set(cx, floorY, 0); g.add(fl);
    const cs = new THREE.Shape(); cs.absarc(0, 0, Rc * 1.15, 0, TAU, false); const hole = new THREE.Path(); hole.absarc(-cx, 0, P.hatchR, 0, TAU, true); cs.holes.push(hole);
    const ce = new THREE.Mesh(new THREE.ShapeGeometry(cs, 48), mats.fleshFloor); ce.rotation.x = -PI / 2; ce.position.set(cx, ceilY, 0); g.add(ce);
    // the brain on a stalk
    const bs = def.boss ? 8 : clamp(Rc * 0.17, 2.4, 3.6), by = floorY - bs * 1.6;
    const bg = new THREE.IcosahedronGeometry(bs, 5), bp = bg.attributes.position;
    for (let i = 0; i < bp.count; i++) { const x = bp.getX(i) / bs, y = bp.getY(i) / bs, z = bp.getZ(i) / bs; const fold = Math.abs(Noise3.fbm(x * 2.6, y * 2.6, z * 2.6, 3, 3) - 0.5) * 2; let n = 1 - Math.pow(1 - fold, 6) * 0.1 - Math.exp(-x * x * 160) * 0.14; bp.setXYZ(i, x * bs * n * 1.08, y * bs * n * 0.9, z * bs * n * 1.2); }
    bg.computeVertexNormals();
    const brainM = new THREE.MeshStandardMaterial({ color: 0xd88a96, roughness: 0.32, metalness: 0, emissive: 0xff3020, emissiveIntensity: 0.5, bumpMap: mats.flesh.bumpMap, bumpScale: 0.3 });
    const brain = new THREE.Mesh(bg, brainM); brain.position.set(cx, by, 0); brain.rotation.x = PI; g.add(brain);
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(bs * 0.18, bs * 0.4, bs * 1.2, 12), mats.flesh); stalk.position.set(cx, floorY - bs * 0.55, 0); g.add(stalk);
    // nodes in a ring round the brain, each wired to it with a glowing nerve
    const NN = def.boss ? 10 : 6, ringR = Math.min(Rc * 0.62, bs * 4.2 + 4), nodes = [];
    const glowC = Tex.canvas(128, 16), gx = glowC.getContext('2d'); for (let i = 0; i < 128; i++) { const v = Math.pow(Math.max(0, Math.sin(i / 128 * PI * 4)), 6); gx.fillStyle = `rgba(255,255,255,${0.15 + v * 0.85})`; gx.fillRect(i, 0, 1, 16); }
    const pulseT = new THREE.CanvasTexture(glowC); pulseT.wrapS = pulseT.wrapT = THREE.RepeatWrapping;
    const nerveM = new THREE.MeshStandardMaterial({ color: 0x8a2a2a, emissive: 0xff4a2a, emissiveMap: pulseT, emissiveIntensity: 0.6, roughness: 0.3, bumpMap: mats.flesh.bumpMap, bumpScale: 0.3 });
    for (let k = 0; k < NN; k++) {
      const a = k / NN * TAU + 0.3, p = V(cx + Math.cos(a) * ringR, floorY - 0.05, Math.sin(a) * ringR);
      if (Math.hypot(p.x, p.z) < P.hatchR + 2.5) { p.x += (p.x - cx) * 0.2; }
      const knotM = new THREE.MeshStandardMaterial({ color: 0x301010, emissive: 0xff4020, emissiveIntensity: 0.6, roughness: 0.4 });
      const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.7, 0.24, 48, 8, 2, 3), knotM); knot.position.copy(p); knot.position.y -= 1.2; g.add(knot);
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.8, 32), new THREE.MeshBasicMaterial({ color: 0xff5030, transparent: true, opacity: 0.35, side: THREE.DoubleSide })); ring.rotation.x = PI / 2; ring.position.copy(p); ring.position.y -= 0.04; g.add(ring);
      const mid = p.clone().lerp(V(cx, by, 0), 0.5); mid.y = floorY - 0.2;
      const curve = new THREE.CatmullRomCurve3([p.clone().setY(floorY - 0.3), mid, V(cx + (p.x - cx) * 0.2, by + bs * 0.5, p.z * 0.2), V(cx, by, 0)]);
      const nm = nerveM.clone(); nm.emissiveMap = pulseT.clone(); nm.emissiveMap.needsUpdate = true; nm.emissiveMap.repeat.set(3, 1);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.22, 6), nm); g.add(tube);
      nodes.push({ p, knot, knotM, ring, tube, nm, flash: 0, hit: false });
    }
    // more nerves running from the brain up into the walls and the ceiling, for the look
    for (let k = 0; k < 12; k++) {
      const a = k / 12 * TAU, top = V(cx + Math.cos(a) * Rc * 0.95, ceilY + 2 + (k % 3) * Hc * 0.18, Math.sin(a) * Rc * 0.95);
      const c = new THREE.CatmullRomCurve3([V(cx, by - bs * 0.4, 0), V(cx + Math.cos(a) * Rc * 0.4, by - bs - 3, Math.sin(a) * Rc * 0.4), V(cx + Math.cos(a) * Rc * 0.8, ceilY + Hc * 0.2, Math.sin(a) * Rc * 0.8), top]);
      const nm = nerveM.clone(); nm.emissiveMap = pulseT.clone(); nm.emissiveMap.needsUpdate = true; nm.emissiveMap.repeat.set(4, 1); nm.emissiveIntensity = 0.35;
      const tube = new THREE.Mesh(new THREE.TubeGeometry(c, 40, 0.3 + (k % 2) * 0.15, 6), nm); g.add(tube); nodes.push({ deco: true, nm });
    }
    // the landing spot under the shaft, and the way back out
    const pad = new THREE.Mesh(new THREE.RingGeometry(P.hatchR * 0.6, P.hatchR * 0.9, 32), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.4, side: THREE.DoubleSide })); pad.rotation.x = PI / 2; pad.position.set(0, floorY - 0.05, 0); g.add(pad);
    P.brain = brain; P.brainM = brainM; P.brainY = by; P.brainS = bs; P.nodes = nodes; P.ringR = ringR; P.chamberY = yc;
    P.baseStuff = new THREE.Group(); P.baseStuff.visible = false; g.add(P.baseStuff);
  }

  // ---------- each frame ----------
  const Q = new THREE.Quaternion(), A = V(), Vtmp = V();
  function update(P, dt, t) {
    const def = P.def;
    // breathing: a slow swell that real planets never do
    if (def.mimic) { P.breath += dt; const s = 1 + Math.sin(P.breath * (P.tamed ? 0.5 : 0.85)) * (P.tamed ? 0.004 : 0.009); P.body.scale.setScalar(s); }
    if (!def.mimic) return;
    // petals
    const sp = P.openTo > P.open ? P.openSpeed : P.openSpeed * 0.7;
    P.open += clamp(P.openTo - P.open, -sp * dt, sp * dt);
    const maxA = def.boss ? 1.25 : 1.55, ease = P.open * P.open * (3 - 2 * P.open);
    for (const pt of P.petals) pt.piv.quaternion.setFromAxisAngle(pt.axis, -ease * maxA);
    const shut = P.open < 0.003;
    for (const s of P.seals) s.nerve.visible = shut && P.near !== false;
    for (const o of P.mouthParts) o.visible = !o.userData.gone && (P.open > 0.002 || P.near !== false);
    if (P.garage) P.garage.visible = P.open > 0.2;
    for (const o of P.details) o.visible = P.near !== false;
    if (P.seaMesh) P.seaMesh.visible = shut;
    if (P.capDeco) for (const h of P.capDeco) h.visible = true;
    P.throatLight.intensity = P.garage ? (P.near !== false ? ease * 3 : 0) : ease * 2.5;
    // eyes: open for a while, then shut for a while. A twitch of the lids warns you before they open.
    if (!P.tamed) {
      P.eyeT -= dt;
      if (P.eyeState === 'closed' && P.eyeT < 1.6 && P.eyeT > 0) P.twitch = true; else P.twitch = false;
      if (P.eyeT <= 0) {
        if (P.eyeState === 'closed') { P.eyeState = 'open'; P.eyeT = (def.boss ? 9 : 7) + Math.random() * 5; }
        else { P.eyeState = 'closed'; P.eyeT = (def.boss ? 4 : 5) + Math.random() * 4; }
      }
      if (P.lunge) P.eyeState = 'open';
    } else { P.eyeState = 'open'; P.twitch = false; }
    const want = P.eyeState === 'open' ? 1 : P.twitch ? 0.12 + Math.abs(Math.sin(t * 22)) * 0.1 : 0;
    P.eyeOpen += clamp(want - P.eyeOpen, -dt * 2.5, dt * 2.5);
    const lid = P.eyeOpen * PI / 2 * 0.97;
    for (const e of P.eyes) {
      e.la.rotation.x = lid; e.lb.rotation.x = -lid; // the two lids fold down into the socket to open
      // turn the eye towards what it's looking at (in the eye's own frame), else drift a little
      if (P.look) { A.copy(P.look); e.g.worldToLocal(A); A.normalize(); if (A.y > 0.05) { Q.setFromUnitVectors(V(0, 1, 0), A); e.look.slerp(Q, Math.min(1, dt * 6)); } }
      else { Q.setFromEuler(new THREE.Euler(Math.sin(t * 0.7 + e.d.x * 5) * 0.35, 0, Math.cos(t * 0.5 + e.d.z * 5) * 0.35)); e.look.slerp(Q, Math.min(1, dt * 2)); }
      e.ball.quaternion.copy(e.look);
    }
    P.eyeMat.emissiveIntensity = P.tamed ? 0.35 : 0.2 + P.alert * 0.8;
    if (P.tamed) P.eyeMat.emissive.setRGB(0.4, 1, 0.9); else P.eyeMat.emissive.setRGB(1, 1, 1);
    // seals and hatch
    for (const [i, s] of P.seals.entries()) {
      const tgt = s.cut ? 0 : 1; s.knotM.emissiveIntensity += (tgt * (2 + Math.sin(t * 4 + i) * 0.6) - s.knotM.emissiveIntensity) * Math.min(1, dt * 4);
      s.glow.material.opacity = s.cut ? 0 : 0.6 + Math.sin(t * 4 + i) * 0.2; s.nerveM.emissiveIntensity = s.cut ? 0.02 : 0.45 + Math.sin(t * 3 - i) * 0.25; if (s.cut) s.nerveM.color.setHex(0x2a1414);
      s.knot.rotation.y += dt * (s.cut ? 0 : 0.8);
      if (P.locks[i]) P.locks[i].material.emissive.setHex(s.cut ? 0x40ffd0 : 0xff4020);
    }
    const hTo = P.canEnter() && P.hatchWant !== false ? 1 : 0; P.hatchOpen += clamp(hTo - P.hatchOpen, -dt * 0.8, dt * 0.8);
    if (P.doors) { const o = P.hatchOpen, e2 = o * o * (3 - 2 * o); for (const d of P.doors) d.piv.rotation.z = -d.sd * e2 * 1.95; P.hatchSeamM.emissiveIntensity = 0.4 + (1 - o) * 1.2 + Math.sin(t * 3) * 0.2; P.hole.visible = !P.chamber.visible; }
    // brain chamber pulses
    if (P.chamber.visible) {
      for (const n of P.nodes) { if (n.nm.emissiveMap) n.nm.emissiveMap.offset.x -= dt * (P.tamed ? 0.25 : 0.6); }
      const calm = P.tamed ? 1 : 0; P.brainM.emissive.setRGB(1 - calm * 0.85, 0.19 + calm * 0.45, 0.12 + calm * 0.4);
      P.brainM.emissiveIntensity = (P.tamed ? 0.25 : 0.35) + Math.sin(t * (P.tamed ? 1.2 : 3)) * 0.12 + (P.jolt || 0);
      P.brain.scale.setScalar(1 + Math.sin(t * (P.tamed ? 1.2 : 2.4)) * 0.02);
      if (P.jolt) P.jolt = Math.max(0, P.jolt - dt * 2);
      for (const n of P.nodes) if (!n.deco) {
        n.flash = Math.max(0, n.flash - dt * 1.6);
        const on = n.hit || P.tamed ? 1 : n.flash;
        const calm = P.tamed || n.hit; n.knotM.emissive.setHex(calm ? 0x2fbfa0 : 0xff4020); n.knotM.emissiveIntensity = 0.3 + on * (P.tamed ? 0.6 : 2.2);
        n.ring.material.color.setHex(calm ? 0x2fbfa0 : 0xff5030); n.ring.material.opacity = 0.2 + on * 0.55;
        n.nm.emissive.setHex(calm ? 0x2fbfa0 : 0xff4a2a); n.nm.emissiveIntensity = 0.3 + on * (P.tamed ? 0.3 : 1.4);
        n.knot.rotation.y += dt * (0.5 + on * 3);
      }
      for (const n of P.nodes) if (n.deco) n.nm.emissive.setHex(P.tamed ? 0x2fbfa0 : 0xff4a2a);
    }
  }

  // ---------- helpers the game uses ----------
  function attach(P) {
    P.canEnter = () => P.def.mimic && (P.tamed || (P.seals.every(s => s.cut) && (!P.def.boss || P.bossReady)));
    // is a point in the body frame seen by the eyes? (open eyes, on the mouth side, not behind cover)
    P.sees = (pl, moving) => {
      if (!P.def.mimic || P.tamed || P.eyeOpen < 0.6) return false;
      const r = pl.length(), th = Math.acos(clamp(pl.y / r, -1, 1));
      if (th > SIGHT) return false;
      if (!moving && th > 0.5) return false;   // mimics only notice things that move (unless you're right by their eyes)
      // the nearest eye, and anything big standing between it and you
      let best = null, bd = 1e9; for (const e of P.eyes) { const d = e.base.distanceToSquared(pl); if (d < bd) { bd = d; best = e; } }
      const a = best.base.clone().multiplyScalar(1 + best.er * 1.5 / P.R), ab = pl.clone().sub(a), L = ab.length(); ab.divideScalar(L);
      for (const c of P.colliders) {
        if (!c.cover) continue;
        for (const [cp, cr] of [[c.p, c.r * 1.1], c.top ? [c.top, c.topR] : null].filter(Boolean)) {
          const t = clamp(Vtmp.copy(cp).sub(a).dot(ab), 0, L); if (t < L - 1.2 && Vtmp.copy(a).addScaledVector(ab, t).distanceTo(cp) < cr) return false;
        }
      }
      // the planet itself hides you once you're far enough round its side
      const mid = a.clone().add(pl).multiplyScalar(0.5); if (mid.length() < P.R * 0.97) return false;
      return true;
    };
  }

  // the reward machine and lamps shown in a tamed mimic's chamber
  function furnish(P, kinds) {
    const g = P.baseStuff; while (g.children.length) g.remove(g.children[0]);
    const { cx, floorY, Rc } = P, put = (o, a, d) => { o.position.set(cx + Math.cos(a) * d, floorY, Math.sin(a) * d); o.rotation.x = PI; o.rotation.y = -a; g.add(o); };
    const m = mats;
    // warm lamps round the room
    for (let k = 0; k < 5; k++) { const L = new THREE.Group(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3, 8), m.dark); pole.position.y = 1.5; L.add(pole); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10), m.lampW); bulb.position.y = 3.1; L.add(bulb); put(L, k / 5 * TAU + 0.6, Rc * 0.86); }
    kinds.forEach((kind, i) => put(machine(kind), PI + (i - (kinds.length - 1) / 2) * 0.42, Rc * 0.78));
    g.visible = true;
  }
  // one machine for a reward, standing on its own floor (y up)
  function machine(kind) {
    const m = mats, o = new THREE.Group();
      if (kind === 'tank') { const t = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 3.4, 20), new THREE.MeshStandardMaterial({ color: 0xd9682a, metalness: 0.4, roughness: 0.4 })); t.position.y = 1.9; o.add(t); for (const y of [0.5, 3.3]) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.08, 8, 24), m.metal); r.rotation.x = PI / 2; r.position.y = y; o.add(r); } const pipe = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.12, 8, 16, PI), m.metal); pipe.position.set(0, 3.7, 0); o.add(pipe); }
      if (kind === 'engine') { const b = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1, 1.6), m.dark); b.position.y = 0.5; o.add(b); const e = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 2.2, 18), m.metal); e.rotation.z = PI / 2; e.position.y = 1.6; o.add(e); const n = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.7, 0.5, 18, 1, true), m.dark); n.rotation.z = PI / 2; n.position.set(1.3, 1.6, 0); o.add(n); }
      if (kind === 'scanner') { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 2.6, 8), m.metal); p.position.y = 1.3; o.add(p); const dsh = new THREE.Mesh(new THREE.SphereGeometry(1.5, 24, 10, 0, TAU, 0, 1.0), new THREE.MeshStandardMaterial({ color: 0xe8e4dc, metalness: 0.3, roughness: 0.4, side: THREE.DoubleSide })); dsh.position.y = 3.2; dsh.rotation.x = -0.6; o.add(dsh); }
      if (kind === 'garage') { for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4, 0.3), m.dark); p.position.set(s * 2, 2, 0); o.add(p); } const top = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.35, 0.5), m.dark); top.position.y = 4; o.add(top); [0xd8452e, 0xf0c63c, 0x3f6fd8, 0x6fae3c].forEach((c, k) => { const can = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.5, 12), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 })); can.position.set(-1.1 + k * 0.7, 0.25, 0.9); o.add(can); }); }
      if (kind === 'quiet') { for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.18, 10, 24), m.metal); c.position.set(0, 1 + k * 0.5, 0); c.rotation.x = PI / 2; o.add(c); } const core = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 2.6, 14), m.dark); core.position.y = 1.7; o.add(core); }
      if (kind === 'boots') { const st = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 1.2), m.dark); st.position.y = 0.5; o.add(st); for (const s of [-0.45, 0.45]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.9, 1), new THREE.MeshStandardMaterial({ color: 0x6a4ab8, roughness: 0.5 })); b.position.set(s, 1.45, 0); o.add(b); const sp = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 6, 12), m.metal); sp.position.set(s, 0.95, 0); sp.rotation.x = PI / 2; o.add(sp); } }
    o.traverse(c => { if (c.isMesh) c.castShadow = true; });
    return o;
  }

  // ---------- the garage: a tamed mimic opens its petals for good, and its mouth is a huge hangar ----------
  // the floor sits on the lip of the mouth (y = 0 in the body frame, up = +y), over the gullet
  let garageTex = null;
  function buildGarage(P, kinds) {
    if (P.garage) { P.body.remove(P.garage); }
    const R = P.R, FR = R * 0.9, g = new THREE.Group(); P.garage = g; P.body.add(g); P.garageCol = [];
    const m = mats, big = P.def.boss;
    if (!garageTex) { const pl = Tex.plates(131, [92, 96, 104], 4); garageTex = pl; }
    const fm = new THREE.MeshStandardMaterial({ map: garageTex.map.clone(), bumpMap: garageTex.bump.clone(), bumpScale: 0.25, roughness: 0.7, metalness: 0.35 });
    const tiles = FR / 6; fm.map.repeat.set(tiles, tiles); fm.bumpMap.repeat.set(tiles, tiles); fm.map.wrapS = fm.map.wrapT = fm.bumpMap.wrapS = fm.bumpMap.wrapT = THREE.RepeatWrapping; fm.map.needsUpdate = fm.bumpMap.needsUpdate = true;
    const floor = new THREE.Mesh(new THREE.CircleGeometry(FR, 64), fm); floor.rotation.x = -PI / 2; floor.position.y = 0.06; floor.receiveShadow = true; g.add(floor);
    // painted landing pad in the middle: a worn yellow ring, stripes round the floor's edge
    const hz = Tex.hazard(141); hz.wrapS = THREE.RepeatWrapping; hz.repeat.set(1, 1);
    const edge = new THREE.Mesh(new THREE.RingGeometry(FR - 1.6, FR, 96, 1), new THREE.MeshStandardMaterial({ map: hz, roughness: 0.8 })); edge.rotation.x = -PI / 2; edge.position.y = 0.08; g.add(edge);
    { const rg = edge.geometry, rp = rg.attributes.position, ru = rg.attributes.uv; for (let i = 0; i < rp.count; i++) { const a = Math.atan2(rp.getY(i), rp.getX(i)); ru.setXY(i, a / TAU * Math.round(FR * TAU / 7), Math.hypot(rp.getX(i), rp.getY(i)) > FR - 0.8 ? 1 : 0); } }
    const padM = new THREE.MeshStandardMaterial({ color: 0xd8a828, roughness: 0.85, transparent: true, opacity: 0.85 });
    const padR = big ? 26 : 11, pad = new THREE.Mesh(new THREE.RingGeometry(padR - 0.7, padR, 64), padM); pad.rotation.x = -PI / 2; pad.position.y = 0.09; g.add(pad);
    for (let k = 0; k < 4; k++) { const a = k / 4 * TAU, c = new THREE.Mesh(new THREE.PlaneGeometry(1.2, padR * 0.5), padM); c.rotation.x = -PI / 2; c.rotation.z = -a; c.position.set(Math.cos(a + PI / 2) * padR * 0.6, 0.09, Math.sin(a + PI / 2) * padR * 0.6); g.add(c); }
    // a low wall round the edge, made of shell plates, with gaps
    const wallG = new THREE.BoxGeometry(6, 2.4, 0.8), nW = Math.floor(FR * TAU / 9), walls = new THREE.InstancedMesh(wallG, m.chitin, nW), mx = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(1, 1, 1);
    for (let k = 0; k < nW; k++) { const a = (k + 0.5) / nW * TAU; q.setFromAxisAngle(V(0, 1, 0), -a + PI / 2); mx.compose(V(Math.cos(a) * (FR + 0.2), 1.2, Math.sin(a) * (FR + 0.2)), q, sv); walls.setMatrixAt(k, mx); }
    walls.castShadow = walls.receiveShadow = true; g.add(walls);
    // tall lamp masts round the hangar
    const nM = big ? 12 : 8;
    for (let k = 0; k < nM; k++) {
      const a = (k + 0.25) / nM * TAU, L = new THREE.Group(), h = big ? 22 : 12;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.4, h, 10), m.dark); pole.position.y = h / 2; L.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 3), m.dark); arm.position.set(0, h, 1.3); L.add(arm);
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.6, 0.5, 14), m.dark); head.position.set(0, h - 0.2, 2.6); L.add(head);
      const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.7, 14), m.lampW); bulb.rotation.x = PI / 2; bulb.position.set(0, h - 0.46, 2.6); L.add(bulb);
      L.position.set(Math.cos(a) * (FR - 3), 0, Math.sin(a) * (FR - 3)); L.rotation.y = -a - PI / 2; g.add(L); P.garageCol.push({ x: L.position.x, z: L.position.z, r: 0.7 });
    }
    // a gantry crane over the pad
    { const H = big ? 30 : 16, W = padR * 2.6; const cm = new THREE.MeshStandardMaterial({ color: 0xc8962a, metalness: 0.4, roughness: 0.5 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.9, H, 0.9), cm); leg.position.set(sx * W / 2, H / 2, sz * padR * 0.6); leg.castShadow = true; g.add(leg); P.garageCol.push({ x: sx * W / 2, z: sz * padR * 0.6, r: 0.9 }); }
      for (const sz of [-1, 1]) { const beam = new THREE.Mesh(new THREE.BoxGeometry(W + 1, 1.2, 1), cm); beam.position.set(0, H, sz * padR * 0.6); beam.castShadow = true; g.add(beam); }
      const trolley = new THREE.Mesh(new THREE.BoxGeometry(3, 1.4, padR * 1.3), m.dark); trolley.position.set(W * 0.18, H - 1, 0); g.add(trolley);
      const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, H * 0.45, 6), m.metal); hook.position.set(W * 0.18, H - 1 - H * 0.225, 0); g.add(hook); }
    // crates and barrels in stacks
    const crateM = new THREE.MeshStandardMaterial({ map: Tex.wood(151, [120, 96, 60], 3).map, roughness: 0.8 }), barrelM = new THREE.MeshStandardMaterial({ color: 0x4a6a8a, metalness: 0.3, roughness: 0.5 });
    const rnd = Tex.rng(P.def.id.length * 977 + 5);
    for (let k = 0; k < (big ? 14 : 6); k++) {
      const a = rnd() * TAU, d = FR * (0.55 + rnd() * 0.3), x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (Math.hypot(x, z) < padR * 1.6) continue;
      const st = new THREE.Group(); st.position.set(x, 0.06, z); st.rotation.y = rnd() * TAU; g.add(st);
      for (let j = 0; j < 3 + Math.floor(rnd() * 4); j++) {
        const s2 = 1.2 + rnd() * 0.6, c = rnd() < 0.7 ? new THREE.Mesh(new THREE.BoxGeometry(s2, s2, s2), crateM) : new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.3, 14), barrelM);
        const lvl = j < 3 ? 0 : 1; c.position.set((j % 3 - 1) * 1.6 + (rnd() - 0.5) * 0.3, (c.geometry.type === 'BoxGeometry' ? s2 / 2 : 0.65) + lvl * 1.6, (rnd() - 0.5) * 0.6); c.rotation.y = (rnd() - 0.5) * 0.5; c.castShadow = c.receiveShadow = true; st.add(c);
      }
      P.garageCol.push({ x, z, r: 2.8 });
    }
    // the reward machines stand in a row on one side
    kinds.forEach((kind, i) => { const o = machine(kind), a = PI * 0.5 + (i - (kinds.length - 1) / 2) * (big ? 0.16 : 0.32), d = FR * 0.62; o.position.set(Math.cos(a) * d, 0.06, Math.sin(a) * d); o.rotation.y = -a - PI / 2; o.scale.setScalar(big ? 2 : 1.4); g.add(o); P.garageCol.push({ x: o.position.x, z: o.position.z, r: big ? 4 : 2.6 }); });
    // what's left of the mouth goes: no teeth, tongue or throat in a garage
    for (const o of P.bite) o.visible = false; P.bite.forEach(o => { o.userData.gone = true; });
    // a warm light over the hangar, drawn through the shared mouth light
    P.throatLight.color.setHex(0xffe6c0); P.throatLight.position.set(0, R * 0.45, 0); P.throatLight.distance = R * 1.8; P.throatLight.decay = 1;
    g.traverse(c => { if (c.isMesh && !c.isInstancedMesh) c.castShadow = c.castShadow || false; });
    P.floorR = FR; P.padR = padR;
  }

  function build(scene, q) { const list = LIST.map(d => { const P = make(d, scene, q); attach(P); return P; }); return list; }
  return { LIST, REWARDS, THETA_H, SIGHT, build, update, furnish, buildGarage };
})();
