// The world's structures as real buildings, for the detailed world (js/detail-world.js).
// Each one stands in the same place and at the same size as the plain one (js/buildings.js), so items, ramps and
// walk-ways stay where they were, but it is built properly: laid stone blocks with mortar between them, timber decks
// on beams, iron, cloth, plants. It brings its own solid triangles and lights, swapped in while it is shown.
Object.assign(DetailProps, {
  // ---------- a builder kit for one structure (everything in the structure's own space: y = 0 the ground, front +z) ----------
  kit(D, p, base) {
    const T = THREE, self = this, B = base ? base.B0 : this.M(p.x, p.y, p.z, p.rot), V = new T.Vector3();
    const K = {
      D, p, B, H: this.hex.bind(this), S: base ? base.S : { stone: this.batch(), wood: this.batch(), plain: this.batch(), fabric: this.batch(), glass: this.batch(), straw: this.batch(), bark: this.batch(), snow: this.batch() },
      tris: base ? base.tris : [], lights: base ? base.lights : [], ivy: base ? base.ivy : [], extra: base ? base.extra : [],
      at: (x, y, z, ry = 0, rx = 0, rz = 0, s = 1) => B.clone().multiply(self.M(x, y, z, ry, rx, rz, s)),
      wp: (x, y, z) => { V.set(x, y, z).applyMatrix4(B); return [V.x, V.y, V.z]; },
      add: (k, geo, m, col, uv) => self.add(K.S[k], geo, m, col, uv),
      box: (F, w, h, d) => self.boxTris(K.tris, F, w, h, d),
      prism: (x, y, z, r, h, n = 12) => { const c = K.wp(x, y, z); self.prismTris(K.tris, c[0], c[1], c[2], r, h, n); },
      quad: (a, b, c, d) => { const A = K.wp(...a), Bq = K.wp(...b), C = K.wp(...c), Dq = K.wp(...d); K.tris.push([A, Bq, C], [A, C, Dq]); },
      light: (x, y, z, r, c) => K.lights.push({ p: K.wp(x, y, z), r, c }),
      r: (a, b) => RbZone.h2(a | 0, (b | 0) + (p.seed % 9973), 1201),
      // the same kit in a frame moved and turned within this one (a house within a village)
      sub: (x, y, z, ry = 0) => self.kit(D, p, { B0: K.at(x, y, z, ry), S: K.S, tris: K.tris, lights: K.lights, ivy: K.ivy, extra: K.extra }),
    };
    return K;
  },
  // one block's colour: each a little lighter or darker, warmer or cooler; damp and darker near the ground
  sCol(K, col, a, b, y = 2) { const v = K.soft ? 0.25 : 1, k = 1 + (K.r(a, b) - 0.5) * 0.3 * v, w = (K.r(a + 7, b + 3) - 0.5) * 0.12 * v, d = y < 0.7 && !K.soft ? 0.8 + Math.max(0, y + 0.3) * 0.2 : 1;
    return [col[0] * k * (1 + w) * d, col[1] * k * d, col[2] * k * (1 - w) * d * (y < 0.7 ? 0.97 : 1), 1]; },
  // turn a kit into things to draw
  finish(D, K) {
    const T = THREE, MT = this.mats(D), out = [];
    for (const k of ['stone', 'wood', 'plain', 'fabric']) if (K.S[k].I.length) out.push(this.mesh(K.S[k], MT[k]));
    if (K.S.straw.I.length) out.push(this.mesh(K.S.straw, this.strawMat(D)));
    if (K.S.snow.I.length) out.push(this.mesh(K.S.snow, this.snowMat(D)));
    if (K.S.bark.I.length) { this.TM = this.TM || {}; this.TM.bark = this.TM.bark || D.mk(3, { map: D.mats.bark.uniforms.uDMap.value, bump: 0.06, zone: { value: new THREE.Vector4(0, 0, 1e9, 1) } }); out.push(this.mesh(K.S.bark, this.TM.bark)); }
    if (K.S.glass.I.length) { const g = this.mesh(K.S.glass, MT.glass || this.glassMat(D, MT)); g.castShadow = false; g.renderOrder = 5; out.push(g); }
    if (K.ivy.length) { // ivy: leaf cards hung on the walls
      const lg = new T.BufferGeometry(); for (const a in D.mats.cardGeo.attributes) lg.setAttribute(a, D.mats.cardGeo.attributes[a]); lg.setIndex(D.mats.cardGeo.index); lg.dispose = () => {};
      const im = new T.InstancedMesh(lg, this.cardMat(D, 'leaf'), K.ivy.length), Cl = new T.Color();
      K.ivy.forEach(([m, g, c], i) => { im.setMatrixAt(i, m); c = c || [0.3, 0.55, 0.28]; Cl.setRGB(c[0] * g, c[1] * g, c[2] * g); im.setColorAt(i, Cl); });
      im.castShadow = im.receiveShadow = true; im.customDepthMaterial = this.cutDepth(D.mats.tex.leaf); im.frustumCulled = false; out.push(im);
    }
    for (const t of K.extra) out.push(...t.objs, ...(t.extra || []).flatMap(e => e.objs));
    return { objs: out, tris: K.tris, lights: K.lights };
  },
  // straw for thatch and hay: long stalks running down the slope, light and dark, a few loose ends
  strawMat(D) {
    if (this.MT.straw) return this.MT.straw;
    const pic = RbZone.paint(256, 256, (u, v) => {
      const col = Math.floor(u * 48), j = RbZone.h2(col, 3, 1301), off = RbZone.h2(col, 5, 1303), f = u * 48 % 1, edge = Math.sin(f * 3.1416);
      const along = (v * (2 + j * 3) + off) % 1, band = RbZone.fbm(u * 8, v * 2, 8, 1305, 3);
      let k = 0.62 + j * 0.3 + (band - 0.5) * 0.2, h = 0.35 + edge * 0.45;
      if (along < 0.05) { k *= 0.7; h -= 0.25; }
      return [k * 255, k * 214, k * 140, h];
    }, 4, true);
    pic.map.magFilter = THREE.LinearFilter;
    return this.MT.straw = D.mk(3, { map: pic.map, bump: 0.06, spec: 0.02, zone: { value: new THREE.Vector4(0, 0, 1e9, 1) }, side: THREE.DoubleSide });
  },
  // packed snow: a fine grain, faint blue hollows, wind ripples and a few glints
  snowMat(D) {
    if (this.MT.snow) return this.MT.snow;
    const pic = RbZone.paint(256, 256, (u, v) => {
      const n = RbZone.fbm(u * 16, v * 16, 16, 1401, 4), g = RbZone.h2(Math.floor(u * 256), Math.floor(v * 256), 1403), rip = Math.sin((v * 9 + RbZone.fbm(u * 4, v * 4, 4, 1405, 2) * 2) * 6.2832) * 0.5 + 0.5;
      const k = 0.9 + (n - 0.5) * 0.12 + (g - 0.5) * 0.05 + rip * 0.025, b = (0.5 - n) * 0.06;
      return [k * 236 - b * 120, k * 243 - b * 60, Math.min(255, k * 252 + b * 40), 0.45 + n * 0.3 + rip * 0.08];
    }, 4, true);
    pic.map.magFilter = THREE.LinearFilter;
    return this.MT.snow = D.mk(3, { map: pic.map, bump: 0.03, spec: 0.25, zone: { value: new THREE.Vector4(0, 0, 1e9, 1) }, side: THREE.DoubleSide });
  },
  // build the detailed version of a structure (null = this kind has none yet)
  struct(D, p) { const f = this.ST[p.type]; if (!f) return null; const K = this.kit(D, p); f.call(this, D, K, p); return this.finish(D, K); },

  // ---------- pieces ----------
  // a wall of laid stone from (x0,z0) to (x1,z1): courses of blocks of mixed lengths, a hair apart over a mortar core.
  // hf(t) is the height along it (0..1); o.gap(t) leaves an opening; o.merl puts merlons on whole stretches; broken tops step down block by block.
  wall(K, x0, z0, x1, z1, th, hf, col, o = {}) {
    const T = THREE, L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0), F = K.at(x0, 0, z0, -a), at = (x, y, z, rx = 0, ry = 0, rz = 0) => F.clone().multiply(this.M(x, y, z, ry, rx, rz));
    const ch = 0.5, y0 = -0.9, seed = o.seed || 0, mortar = K.H(o.mortar || '#5e5a52', 1.0), moss = K.H('#5a7a3a', 1.05);
    const hAt = t => (o.gap && o.gap(t)) ? 0 : hf(t);
    // the mortar core and the solid part, in 0.9 m steps
    const n = Math.max(1, Math.round(L / 0.9));
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n, hh = hAt((t0 + t1) / 2); if (hh <= 0.05) continue;
      const w = (t1 - t0) * L, xm = (t0 + t1) / 2 * L;
      this.add(K.S.stone, new T.BoxGeometry(w + 0.01, hh - y0 - 0.12, th - 0.12), at(xm, (y0 + hh - 0.12) / 2, 0), o.core ? K.H(o.core) : [col[0] * 0.62, col[1] * 0.6, col[2] * 0.57, 1], 0.5);
      K.box(at(xm, (hh - 0.5) / 2, 0), w + 0.01, hh + 0.5, th);
      if (o.merl && hh >= o.merl - 0.01) {
        if (k % 2 === 0) { this.blocks(K, at, xm - w / 2, xm + w / 2, hh, hh + 0.8, th, col, seed + k * 7, 2); K.box(at(xm, hh + 0.4, 0), w, 0.8, th); }
        this.add(K.S.stone, new T.BoxGeometry(w + 0.02, 0.12, th + 0.16), at(xm, hh + 0.03, 0), this.vary(col, K.r(k, seed + 5), 0.05)); // a coping slab
      }
    }
    // the blocks, course by course
    let r = 0;
    for (let y = y0; y < 40; y += ch, r++) {
      let x = -(r % 2) * 0.45, q = 0, any = false;
      while (x < L) {
        const w = 0.7 + K.r(r * 37 + q, seed) * 0.65, xa = Math.max(0, x), xb = Math.min(L, x + w); x += w; q++;
        if (xb - xa < 0.12) continue;
        const t = (xa + xb) / 2 / L; let hh = hAt(t); if (hh <= 0.05) continue;
        if (!o.merl && !o.whole) hh += (K.r(r * 53 + q, seed + 3) - 0.5) * 0.5; // a broken top: blocks fallen out here and there
        if (y + ch * 0.55 > hh) continue;
        any = true;
        const top = y + ch > hh - 0.3 && y + ch * 1.55 > hh, c = this.vary(top && o.moss && K.r(q, r + seed) > 0.4 ? [col[0] * 0.7 + moss[0] * 0.3, col[1] * 0.7 + moss[1] * 0.3, col[2] * 0.7 + moss[2] * 0.3, 1] : col, 0.5, 0); const c2 = this.sCol(K, c, q * 3 + r, seed + 1, y); c.splice(0, 4, ...c2);
        const d = th + (K.r(q, r * 5 + seed) - 0.5) * 0.06, wob = (K.r(q + 9, r + seed) - 0.5) * 0.02;
        this.add(K.S.stone, this.rbox(xb - xa - 0.035, ch - 0.035, d, 0.025), at((xa + xb) / 2, y + ch / 2, (K.r(q + 4, r + seed) - 0.5) * 0.03, 0, wob, wob * 0.5), c, 0.8);
      }
      if (!any && y > 0) break;
    }
  },
  // a run of blocks between x0 and x1, y0 to y1 (one or more courses), in a wall frame
  blocks(K, at, x0, x1, y0, y1, th, col, seed, courses) {
    const ch = (y1 - y0) / courses;
    for (let c = 0; c < courses; c++) { let x = x0 - (c % 2) * 0.25, q = 0; while (x < x1) { const w = 0.5 + K.r(c * 17 + q, seed) * 0.4, xa = Math.max(x0, x), xb = Math.min(x1, x + w); x += w; q++; if (xb - xa < 0.1) continue;
      this.add(K.S.stone, this.rbox(xb - xa - 0.035, ch - 0.035, th + (K.r(q, c + seed) - 0.5) * 0.05, 0.025), at((xa + xb) / 2, y0 + c * ch + ch / 2, 0), this.sCol(K, col, q * 5 + c, seed + 2), 0.8); } }
  },
  // a round tower of curved blocks in courses, arrow slits, and either a corbelled crenellated top or a broken jagged one
  tower(K, x, z, r, h, col, broken, seed, roof) {
    const T = THREE, ch = K.course || 0.6, mortar = K.H(K.mortar || '#5e5a52'), n = Math.max(8, Math.round(6.2832 * r / 1.05)), dark = K.H('#16130f');
    this.add(K.S.plain, new T.CylinderGeometry(r - 0.07, r - 0.07, h + 0.9 - 0.05, 24), K.at(x, (h - 0.9) / 2 - 0.03, z), mortar);
    for (let k = 0, y = -0.9; y < h + 1.2; k++, y += ch) {
      let any = false;
      for (let i = 0; i < n; i++) {
        const th0 = (i + (k % 2) * 0.5) / n * 6.2832, dth = 6.2832 / n, top = broken ? h + (K.r(i * 7 + k, seed) - 0.5) * 1.8 + Math.sin(th0 * 2 + seed) * 0.6 : h;
        if (y + ch * 0.55 > top) continue; any = true;
        const rr = r + (K.r(i, k * 3 + seed) - 0.5) * 0.04, g = 0.018 / r;
        this.add(K.S.stone, new T.CylinderGeometry(rr, rr, ch - 0.035, 3, 1, false, th0 + g, dth - 2 * g), K.at(x, y + ch / 2, z), this.sCol(K, col, i * 3 + k, seed + 1, y), 0.8);
      }
      if (!any && y > 0) break;
    }
    // arrow slits with a dressed stone frame
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + seed, y = 1.8 + k * 2.3; if (y > h - 1.2) break;
      const F = K.at(x + Math.sin(a) * r, y, z + Math.cos(a) * r, a);
      this.add(K.S.plain, new T.BoxGeometry(0.12, 1.1, 0.04), F.clone().multiply(this.M(0, 0, 0.005)), dark);
      for (const sx of [-1, 1]) this.add(K.S.stone, this.rbox(0.22, 1.3, 0.12, 0.02), F.clone().multiply(this.M(sx * 0.17, 0, 0)), this.vary(col, 0.7, 0.05));
      this.add(K.S.stone, this.rbox(0.6, 0.18, 0.14, 0.02), F.clone().multiply(this.M(0, 0.68, 0)), this.vary(col, 0.6, 0.05)); }
    K.prism(x, -0.9, z, r, h + 0.9 + (broken ? 0 : 0.85), 14);
    if (!broken) { // corbels, a projecting parapet and merlons
      for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 6.2832; this.add(K.S.stone, this.rbox(0.28, 0.42, 0.5, 0.03), K.at(x + Math.sin(a) * (r + 0.12), h - 0.25, z + Math.cos(a) * (r + 0.12), a), this.vary(col, K.r(i, seed + 8), 0.06)); }
      this.add(K.S.stone, new T.CylinderGeometry(r + 0.38, r + 0.38, 0.22, 32), K.at(x, h + 0.08, z), this.vary(col, 0.4, 0.04));
      const m = 8; for (let i = 0; i < m; i++) { const a = i / m * 6.2832; this.add(K.S.stone, this.rbox(0.75, 0.8, 0.4, 0.03), K.at(x + Math.sin(a) * (r + 0.12), h + 0.6, z + Math.cos(a) * (r + 0.12), a), this.vary(col, K.r(i, seed + 9), 0.08)); }
      if (roof) { // a slate cone: rows of slates, each row overlapping the one below, and an iron finial
        const rh = roof.h, rr = r + 0.6, rows = 9;
        for (let q = 0; q < rows; q++) { const t0 = q / rows, t1 = (q + 1.35) / rows;
          const g = new T.CylinderGeometry(rr * (1 - Math.min(1, t1)) + 0.02, rr * (1 - t0) + 0.06, rh * (Math.min(1, t1) - t0), 36, 1, true), ps = g.attributes.position;
          for (let i = 0; i < ps.count; i++) { const px = ps.getX(i), pz = ps.getZ(i), a = Math.atan2(pz, px), j = 1 + (RbZone.h2(Math.floor((a + 3.2) * 36 / 6.28 + q * 0.5), q, 1211) - 0.5) * 0.04; ps.setX(i, px * j); ps.setZ(i, pz * j); }
          g.computeVertexNormals(); this.add(K.S.plain, g, K.at(x, h + 0.2 + rh * (t0 + Math.min(1, t1)) / 2, z), this.vary(K.H(roof.col), K.r(q, seed + 11), 0.08)); }
        this.add(K.S.plain, new T.ConeGeometry(0.2, 0.6, 8), K.at(x, h + 0.2 + rh + 0.1, z), K.H('#2f3440'));
        this.add(K.S.plain, new T.CylinderGeometry(0.025, 0.025, 1.4, 6), K.at(x, h + 0.2 + rh + 0.7, z), K.H('#2f3440'));
        this.add(K.S.plain, new T.SphereGeometry(0.09, 10, 8), K.at(x, h + 0.2 + rh + 0.55, z), K.H('#b8913a'));
      }
    }
  },
  // a rough rock (or a fallen block) of the given size
  rock(K, F, sx, sy, sz, col, seed) {
    const T = THREE, g = new T.DodecahedronGeometry(1, 2), ps = g.attributes.position;
    for (let i = 0; i < ps.count; i++) { const x = ps.getX(i), y = ps.getY(i), z = ps.getZ(i), k = 0.82 + RbZone.h2(Math.round(x * 50 + seed * 13), Math.round(y * 50 + z * 70), 1221) * 0.3; ps.setXYZ(i, x * k * sx, Math.max(y * k * sy, -sy * 0.35), z * k * sz); }
    g.computeVertexNormals(); this.add(K.S.stone, g, F, col, 0.9);
  },
  // ivy growing down a wall face: F is a frame on the face (x along it, y up, +z out of the wall)
  ivy(K, F, w, h, n, seed) {
    const T = THREE, Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), Sc = new T.Vector3();
    for (let s = 0; s < n; s++) {
      let x = (K.r(s, seed) - 0.5) * w, y = 0; const len = h * (0.35 + K.r(s + 50, seed) * 0.65);
      while (-y < len) {
        for (let q = 0; q < 3; q++) { const rr = K.r(s * 31 + q + Math.round(-y * 10), seed + 3);
          E.set(-0.2 + rr * 0.5, (rr - 0.5) * 0.6, (K.r(q, s + Math.round(-y * 10)) - 0.5) * 2.4, 'YXZ'); Q.setFromEuler(E);
          V.set(x + (rr - 0.5) * 0.3, y - 0.1, 0.04 + rr * 0.05).applyMatrix4(F); Sc.setScalar(0.2 + rr * 0.16);
          K.ivy.push([new T.Matrix4().compose(V, new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(F)).multiply(Q), Sc), 0.85 + rr * 0.3]); }
        y -= 0.22; x += (K.r(s, Math.round(-y * 10) + seed) - 0.5) * 0.18;
      }
    }
  },
  // a fire: a cluster of thin flickering tongues, red-orange outside, pale yellow in the middle (they glow)
  fire(K, F, r, h, n, seed) {
    for (let q = 0; q < n; q++) { const a = K.r(q, seed) * 6.2832, d = Math.sqrt(K.r(q, seed + 1)) * r, mid = 1 - d / r, hh = h * (0.35 + mid * 0.65) * (0.7 + K.r(q, seed + 2) * 0.5), w = 0.04 + K.r(q, seed + 3) * 0.05;
      const c = mid > 0.6 ? [1, 0.9, 0.55, 0.8] : mid > 0.3 ? [1, 0.68, 0.22, 0.8] : [1, 0.45, 0.12, 0.8];
      this.add(K.S.plain, this.lathe([[0.005, 0], [w, hh * 0.12], [w * 0.8, hh * 0.45], [w * 0.35, hh * 0.8], [0.004, hh]], 6), F.clone().multiply(this.M(Math.cos(a) * d, 0, Math.sin(a) * d, a, (K.r(q, seed + 4) - 0.5) * 0.4, (K.r(q, seed + 5) - 0.5) * 0.4)), c, 'own'); }
  },
  // a torch on a post: an iron basket with a flame, and its light
  torchPost(K, x, z, h, seed) {
    const T = THREE, iron = K.H('#2f3440'), F = K.at(x, 0, z);
    this.add(K.S.wood, new T.CylinderGeometry(0.07, 0.09, h, 8), F.clone().multiply(this.M(0, h / 2 - 0.3, 0)), K.H('#5e3e24', 1.15), 0.5);
    this.add(K.S.plain, new T.CylinderGeometry(0.17, 0.08, 0.28, 8, 1, true), F.clone().multiply(this.M(0, h - 0.1, 0)), iron);
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.2832; this.add(K.S.plain, new T.BoxGeometry(0.025, 0.3, 0.025), F.clone().multiply(this.M(Math.cos(a) * 0.15, h - 0.08, Math.sin(a) * 0.15, -a, 0, 0.3)), iron); }
    this.add(K.S.plain, this.lathe([[0.01, 0], [0.12, 0.05], [0.11, 0.18], [0.06, 0.34], [0.01, 0.5]], 8), F.clone().multiply(this.M(0, h - 0.05, 0)), [1, 0.62, 0.22, 0.8], 'own');
    this.add(K.S.plain, this.lathe([[0.01, 0], [0.06, 0.04], [0.05, 0.14], [0.01, 0.28]], 6), F.clone().multiply(this.M(0.02, h, 0.01)), [1, 0.86, 0.5, 0.8], 'own');
    K.box(F.clone().multiply(this.M(0, h / 2 - 0.3, 0)), 0.2, h, 0.2);
  },

  // a plank ramp from A to B (local points, B higher), w wide: planks across two stringers, posts down to the ground
  // with braces, posts and a rail on each side (solid, so you don't roll off); o.posts = false leaves the posts out
  plankRamp(K, A, Bp, w, o = {}) {
    const T = THREE, dx = Bp[0] - A[0], dz = Bp[2] - A[2], Lh = Math.hypot(dx, dz), dy = Bp[1] - A[1], L = Math.hypot(Lh, dy), sl = Math.atan2(dy, Lh), a = Math.atan2(dz, dx);
    const F = K.at(A[0], A[1], A[2], -a), at = (x, y, z, rz = 0, ry = 0, rx = 0) => F.clone().multiply(this.M(x, y, z, ry, rx, rz)), yAt = x => x / Lh * dy;
    const oak = K.H(o.col || '#7a5232', 1.12), oakD = K.H('#5a3c24', 1.12), seed = o.seed || 0;
    for (let s = 0.15, q = 0; s < L; s += 0.3, q++) { const x = s / L * Lh; this.add(K.S.wood, this.rbox(0.27, 0.06, w, 0.012), at(x, yAt(x) - 0.03, 0, sl, (K.r(q, seed) - 0.5) * 0.03), this.vary(oak, K.r(q, seed + 1), 0.12), 0.6); }
    for (const sz of [-1, 1]) {
      this.add(K.S.wood, this.rbox(L, 0.24, 0.12, 0.02), at(Lh / 2, dy / 2 - 0.17, sz * (w / 2 - 0.05), sl), oakD, 0.6);
      const t0 = o.t0 || 0, t1 = Lh - (o.t1 || 0), n = Math.max(2, Math.round((t1 - t0) / 1.3));
      for (let k = 0; k <= n; k++) { const x = t0 + k / n * (t1 - t0); this.add(K.S.wood, this.rbox(0.09, 0.95, 0.09, 0.015), at(x, yAt(x) + 0.47, sz * (w / 2 + 0.02)), oakD, 0.6); }
      const Lr = (t1 - t0) / Lh * L, xm = (t0 + t1) / 2;
      this.add(K.S.wood, this.rbox(Lr, 0.08, 0.11, 0.02), at(xm, yAt(xm) + 0.93, sz * (w / 2 + 0.02), sl), oak, 0.6);
      this.add(K.S.plain, new T.CylinderGeometry(0.025, 0.025, Lr, 6).rotateZ(Math.PI / 2), at(xm, yAt(xm) + 0.5, sz * (w / 2 + 0.02), sl), K.H('#c8b088'));
    }
    if (o.posts !== false) { const n = Math.max(1, Math.round(Lh / 3));
      for (let k = 1; k <= n; k++) { const x = k / (n + 1) * Lh, y = yAt(x) + A[1];
        for (const sz of [-1, 1]) this.add(K.S.wood, this.rbox(0.18, y + 1.2, 0.18, 0.02), at(x, -A[1] + (y - 1.2) / 2 - 0.2 - 0.0, sz * (w / 2 - 0.05)), oakD, 0.6);
        this.add(K.S.wood, this.rbox(0.14, 0.14, w + 0.2, 0.015), at(x, yAt(x) - 0.4, 0), oakD, 0.6);
        if (y > 2.2) { const hh = y - 0.9; this.add(K.S.wood, this.rbox(0.1, Math.hypot(hh, w - 0.1), 0.1, 0.015), at(x, -A[1] + 0.3 + hh / 2, 0, 0, 0, Math.atan2(w - 0.1, hh) * (k % 2 ? 1 : -1)), oakD, 0.6); } } }
    // solid: the deck (top and underside) and the two rails
    const W = (x, y, z) => { const v = new THREE.Vector3(x, y, z).applyMatrix4(F); return [v.x, v.y, v.z]; }, hw = w / 2;
    K.tris.push([W(0, 0, -hw), W(Lh, dy, -hw), W(Lh, dy, hw)], [W(0, 0, -hw), W(Lh, dy, hw), W(0, 0, hw)]);
    K.tris.push([W(0, -0.25, hw), W(Lh, dy - 0.25, hw), W(Lh, dy - 0.25, -hw)], [W(0, -0.25, hw), W(Lh, dy - 0.25, -hw), W(0, -0.25, -hw)]);
    const ra = o.t0 || 0, rb = Lh - (o.t1 || 0), ya = yAt(ra), yb = yAt(rb);
    for (const sz of [-1, 1]) { const z = sz * (hw + 0.02); K.tris.push([W(ra, ya, z), W(rb, yb, z), W(rb, yb + 1.0, z)], [W(ra, ya, z), W(rb, yb + 1.0, z), W(ra, ya + 1.0, z)]); }
  },
  // a timber deck at height y between x0..x1, z0..z1 (planks along x), with beams under it; solid
  deck(K, x0, x1, z0, z1, y, seed = 0) {
    const oak = K.H('#7a5232', 1.12), oakD = K.H('#5a3c24', 1.12);
    for (let z = z0, q = 0; z < z1 - 0.05; z += 0.3, q++) { const zb = Math.min(z1, z + 0.3); this.add(K.S.wood, this.rbox(x1 - x0, 0.07, zb - z - 0.03, 0.012), K.at((x0 + x1) / 2, y - 0.035, (z + zb) / 2), this.vary(oak, K.r(q, seed), 0.12), 0.6); }
    const n = Math.max(1, Math.round((x1 - x0) / 1.6)); for (let k = 0; k <= n; k++) this.add(K.S.wood, this.rbox(0.2, 0.24, z1 - z0, 0.02), K.at(Math.min(x1 - 0.1, Math.max(x0 + 0.1, x0 + k / n * (x1 - x0))), y - 0.19, (z0 + z1) / 2), oakD, 0.6);
    K.box(K.at((x0 + x1) / 2, y - 0.15, (z0 + z1) / 2), x1 - x0, 0.3, z1 - z0);
  },
  // a rail along a straight line at height y (balusters, a top rail), solid
  rail(K, x0, z0, x1, z1, y, seed = 0) {
    const oak = K.H('#7a5232', 1.12), oakD = K.H('#5a3c24', 1.12), L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0), F = K.at(x0, y, z0, -a), at = (x, yy) => F.clone().multiply(this.M(x, yy, 0));
    const n = Math.max(1, Math.round(L / 0.35)); for (let k = 0; k <= n; k++) this.add(K.S.wood, this.rbox(k % 4 ? 0.07 : 0.14, 1.0, k % 4 ? 0.07 : 0.14, 0.012), at(k / n * L, 0.5), k % 4 ? oak : oakD, 0.6);
    this.add(K.S.wood, this.rbox(L + 0.1, 0.09, 0.14, 0.02), at(L / 2, 1.02), oak, 0.6); this.add(K.S.wood, this.rbox(L, 0.06, 0.08, 0.012), at(L / 2, 0.12), oakD, 0.6);
    K.box(F.clone().multiply(this.M(L / 2, 0.55, 0)), L, 1.1, 0.12);
  },

  // a boat's hull: L long (bow at +x), W wide, D deep below the gunwale (y = 0): a smooth round-bilged shell, a
  // pointed bow, a narrower transom, with a band of top colour along the gunwale; returns the geometry pieces drawn
  hull(K, k, F, L, W, D, colLo, colHi) {
    const T = THREE, NU = 24, NV = 12, mk = (v0, v1, col) => {
      const P = [], I = [];
      for (let i = 0; i <= NU; i++) { const u = i / NU * 2 - 1, w = W / 2 * (u > 0 ? Math.sqrt(Math.max(0, 1 - Math.pow(u, 2.2))) : 1 - 0.28 * Math.pow(-u, 3)), d = D * (u > 0 ? 1 - 0.35 * Math.pow(u, 3) : 1 - 0.15 * Math.pow(-u, 2)), sh = 0.12 * Math.max(0, u) ** 2 * D;
        for (let j = 0; j <= NV; j++) { const v = v0 + (v1 - v0) * j / NV, th = (v * 2 - 1) * Math.PI / 2; P.push(u * L / 2, -Math.cos(th) * d + sh, Math.sin(th) * Math.max(0.01, w)); } }
      for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); this.add(K.S[k], g, F, col, 0.6); };
    mk(0.12, 0.88, colLo); mk(0, 0.12, colHi); mk(0.88, 1, colHi);
  },
  // a round bar between two local points (a beam, a leg, a rail)
  bar(K, k, a, b, r, col, seg = 8, uv = 0.6) {
    const T = THREE, A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), L = d.length(); if (L < 1e-4) return;
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), m = new T.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), q, new T.Vector3(1, 1, 1));
    this.add(K.S[k], new T.CylinderGeometry(r, r, L, seg), K.B.clone().multiply(m), col, uv);
  },
  // a gable roof with its ridge along x (x0..x1), eaves at z0/z1 at height y, ridge rh higher: boards under rows of
  // overlapping shingles, a ridge board, barge boards, gable ends in the wall colour; solid
  groof(K, x0, x1, z0, z1, y, rh, col, wall, o = 0.45, seed = 0) {
    const T = THREE, zc = (z0 + z1) / 2, run = (z1 - z0) / 2 + o, ang = Math.atan2(rh, (z1 - z0) / 2), sl = run / Math.cos(ang), rows = Math.max(4, Math.round(sl / 0.32)), L = x1 - x0 + 2 * o, xm = (x0 + x1) / 2;
    for (const sd of [-1, 1]) {
      const F = K.at(xm, y + rh, zc, 0, sd * (Math.PI / 2 - ang) * -1 + (sd > 0 ? 0 : 0), 0);
      for (let q = 0; q < rows; q++) { const t = (q + 0.5) / rows, d = t * sl, yy = y + rh - Math.sin(ang) * d, zz = zc + sd * Math.cos(ang) * d;
        this.add(K.S.wood, this.rbox(L, 0.05, sl / rows + 0.12, 0.01), K.at(xm, yy + 0.04, zz, 0, sd * ang, 0), this.vary(K.H(col), K.r(q, seed + (sd > 0 ? 1 : 2)), 0.1), 0.5); }
      for (const sx of [-1, 1]) this.add(K.S.wood, this.rbox(0.06, 0.24, sl, 0.01), K.at(xm + sx * L / 2, y + rh - Math.sin(ang) * sl / 2 - 0.05, zc + sd * Math.cos(ang) * sl / 2, 0, sd * ang, 0), K.H('#5a3c24', 1.12), 0.5);
      const P = (xx, d) => [xx, y + rh - Math.sin(ang) * d, zc + sd * Math.cos(ang) * d]; K.quad(P(xm - L / 2, 0), P(xm + L / 2, 0), P(xm + L / 2, sl), P(xm - L / 2, sl));
    }
    this.add(K.S.wood, this.rbox(L + 0.04, 0.12, 0.26, 0.02), K.at(xm, y + rh + 0.08, zc), K.H('#5a3c24', 1.12), 0.5);
    for (const sx of [-1, 1]) { const sh = new T.Shape(); sh.moveTo(z0 - zc, 0); sh.lineTo(z1 - zc, 0); sh.lineTo(0, rh); sh.lineTo(z0 - zc, 0);
      this.add(K.S.wood, new T.ShapeGeometry(sh), K.at(sx > 0 ? x1 + 0.01 : x0 - 0.01, y, zc, sx * Math.PI / 2), wall, 0.8); }
  },

  // a window in a wall: F is a frame on the wall face (+z out). A painted frame, a dark pane with glazing bars, a sill,
  // and if asked louvred shutters and a box of flowers
  win(K, F, w, h, o = {}) {
    const T = THREE, fr = K.H(o.frame || '#ece6d8', 1.1), at = (x, y, z, rz = 0) => F.clone().multiply(this.M(x, y, z, 0, 0, rz));
    this.add(K.S.plain, new T.BoxGeometry(w, h, 0.04), at(0, 0, -0.02), o.lit ? [1, 0.85, 0.55, 0.8] : K.H('#2a3440', 1.0));
    for (const [x, y, ww, hh] of [[0, h / 2 + 0.05, w + 0.2, 0.1], [0, -h / 2 - 0.05, w + 0.2, 0.1], [-w / 2 - 0.05, 0, 0.1, h + 0.2], [w / 2 + 0.05, 0, 0.1, h + 0.2]]) this.add(K.S.wood, this.rbox(ww, hh, 0.1, 0.015), at(x, y, 0.03), fr, 0.5);
    this.add(K.S.wood, this.rbox(0.045, h, 0.05, 0.008), at(0, 0, 0.01), fr, 0.5); for (const y of [-h / 6, h / 6]) this.add(K.S.wood, this.rbox(w, 0.04, 0.05, 0.008), at(0, y, 0.01), fr, 0.5);
    this.add(K.S.stone, this.rbox(w + 0.36, 0.08, 0.24, 0.02), at(0, -h / 2 - 0.12, 0.08), K.H(o.sill || '#c9c2b2', 1.1), 0.6);
    if (o.shutters) for (const sx of [-1, 1]) { const c = K.H(o.shutters, 1.05), x = sx * (w / 2 + 0.12 + w / 4);
      this.add(K.S.wood, this.rbox(w / 2, h + 0.1, 0.05, 0.01), at(x, 0, 0.03), c, 0.5); for (let k = 0; k < Math.round(h / 0.12); k++) this.add(K.S.wood, this.rbox(w / 2 - 0.08, 0.025, 0.03, 0.005), at(x, -h / 2 + 0.08 + k * 0.12, 0.065, 0.0), this.vary(c, 0.3, 0), 0.5);
      this.add(K.S.plain, new T.BoxGeometry(0.12, 0.03, 0.02), at(sx * (w / 2 + 0.1), h / 3, 0.07), K.H('#2f3440')); }
    if (o.flowers) { this.add(K.S.wood, this.rbox(w + 0.2, 0.2, 0.26, 0.02), at(0, -h / 2 - 0.27, 0.16), K.H('#7a5232', 1.1), 0.5);
      for (let k = 0; k < 9; k++) { const x = -w / 2 + (k + 0.5) / 9 * w; this.add(K.S.plain, new T.SphereGeometry(0.07, 6, 4), at(x, -h / 2 - 0.12, 0.16 + (k % 2 - 0.5) * 0.08), K.H(k % 3 ? '#4a7a3a' : '#5a8a42'));
        this.add(K.S.plain, new T.SphereGeometry(0.045, 6, 4), at(x + 0.02, -h / 2 - 0.05, 0.16 + (k % 2 - 0.5) * 0.06), K.H(['#d84a5a', '#f2c84a', '#e8e0f0', '#c85aa8'][(k + o.flowers) % 4])); } }
  },
  // a planked door with a frame, strap hinges, a ring handle and a step: F at its bottom middle on the wall face
  door(K, F, w, h, col, o = {}) {
    const T = THREE, at = (x, y, z) => F.clone().multiply(this.M(x, y, z)), c = K.H(col, 1.08), iron = K.H('#2f3440');
    const n = Math.max(3, Math.round(w / 0.18)); for (let k = 0; k < n; k++) this.add(K.S.wood, this.rbox(w / n - 0.012, h, 0.06, 0.008), at(-w / 2 + (k + 0.5) * w / n, h / 2, 0), this.vary(c, K.r(k, 600), 0.08), 0.5);
    for (const [x, y, ww, hh] of [[0, h + 0.06, w + 0.26, 0.12], [-w / 2 - 0.07, h / 2, 0.12, h + 0.1], [w / 2 + 0.07, h / 2, 0.12, h + 0.1]]) this.add(K.S.wood, this.rbox(ww, hh, 0.12, 0.015), at(x, y, 0.02), K.H(o.frame || '#5a3c24', 1.1), 0.5);
    for (const y of [h * 0.18, h * 0.82]) { this.add(K.S.plain, new T.BoxGeometry(w * 0.7, 0.06, 0.02), at(-w * 0.12, y, 0.04), iron); this.add(K.S.plain, new T.SphereGeometry(0.035, 6, 4), at(-w / 2 + 0.06, y, 0.05), iron); }
    this.add(K.S.plain, new T.TorusGeometry(0.06, 0.012, 6, 12), at(w * 0.3, h * 0.48, 0.05), iron);
    if (o.step !== false) this.add(K.S.stone, this.rbox(w + 0.5, 0.14, 0.45, 0.03), at(0, 0.03, 0.22), K.H('#a8a296', 1.15), 0.8);
  },
  // a thatched cone: overlapping layers of straw, ragged at the eaves, and a bound top
  thatch(K, x, y, z, r, h, col, seed) {
    const T = THREE, layers = 7;
    for (let q = 0; q < layers; q++) { const t0 = q / layers, t1 = Math.min(1, (q + 1.6) / layers), g = new T.CylinderGeometry(r * (1 - t1) + 0.05, r * (1 - t0) + 0.12, h * (t1 - t0), 40, 2, true), ps = g.attributes.position;
      for (let i = 0; i < ps.count; i++) { const px = ps.getX(i), py = ps.getY(i), pz = ps.getZ(i), a = Math.atan2(pz, px), j = 1 + (RbZone.h2(Math.floor((a + 3.2) * 40 / 6.28), q, seed) - 0.5) * 0.06, low = py < 0 ? (RbZone.h2(Math.floor((a + 3.2) * 40 / 6.28), q + 50, seed) - 0.5) * 0.12 : 0; ps.setXYZ(i, px * j, py + low, pz * j); }
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(r * 1.2)), uv.getY(i) * 0.6); g.computeVertexNormals(); this.add(K.S.straw, g, K.at(x, y + h * (t0 + t1) / 2, z), this.vary(col, K.r(q, seed), 0.08), 'own'); }
    this.add(K.S.straw, new T.CylinderGeometry(0.08, 0.32, 0.5, 12), K.at(x, y + h - 0.05, z), this.vary(col, 0.2, 0.1), 'own');
    this.add(K.S.wood, new T.TorusGeometry(0.26, 0.04, 6, 16).rotateX(Math.PI / 2), K.at(x, y + h - 0.2, z), K.H('#6a4a2a'), 0.5);
  },
  // a lantern on an iron post, lit
  lanternPost(K, x, z, h) {
    const T = THREE, iron = K.H('#2f3440'), F = K.at(x, 0, z), at = (a, b, c) => F.clone().multiply(this.M(a, b, c));
    this.add(K.S.plain, new T.CylinderGeometry(0.05, 0.07, h, 8), at(0, h / 2, 0), iron); this.add(K.S.plain, new T.CylinderGeometry(0.14, 0.18, 0.18, 8), at(0, 0.09, 0), iron);
    this.add(K.S.plain, new T.BoxGeometry(0.26, 0.34, 0.26), at(0, h + 0.17, 0), [1, 0.86, 0.55, 0.8]);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this.add(K.S.plain, new T.BoxGeometry(0.03, 0.36, 0.03), at(a * 0.13, h + 0.17, b * 0.13), iron);
    this.add(K.S.plain, new T.ConeGeometry(0.24, 0.2, 4).rotateY(Math.PI / 4), at(0, h + 0.44, 0), iron); this.add(K.S.plain, new T.BoxGeometry(0.3, 0.04, 0.3), at(0, h, 0), iron);
    K.box(at(0, h / 2, 0), 0.2, h, 0.2);
  },
  // a spoked wooden wheel (axle along z)
  wheel(K, F, r, col) {
    const T = THREE, iron = K.H('#3a3530');
    this.add(K.S.plain, new T.TorusGeometry(r, 0.045, 6, 24), F.clone(), iron); this.add(K.S.wood, new T.TorusGeometry(r - 0.06, 0.05, 6, 24), F.clone(), col, 0.4);
    this.add(K.S.wood, new T.CylinderGeometry(0.1, 0.1, 0.2, 10).rotateX(Math.PI / 2), F.clone(), col, 0.4);
    for (let k = 0; k < 10; k++) { const a = k / 10 * 6.2832; this.add(K.S.wood, new T.CylinderGeometry(0.025, 0.03, r - 0.1, 5), F.clone().multiply(this.M(Math.cos(a) * (r - 0.1) / 2, Math.sin(a) * (r - 0.1) / 2, 0, 0, 0, a - Math.PI / 2)), col, 0.4); }
  },

  // a roof cone of overlapping rows (shingles or slates), with a finial
  coneRoof(K, x, y, z, r, h, col, seed, k = 'wood', rows = 9) {
    const T = THREE;
    for (let q = 0; q < rows; q++) { const t0 = q / rows, t1 = Math.min(1, (q + 1.35) / rows), g = new T.CylinderGeometry(r * (1 - t1) + 0.02, r * (1 - t0) + 0.06, h * (t1 - t0), 36, 1, true), ps = g.attributes.position;
      for (let i = 0; i < ps.count; i++) { const px = ps.getX(i), pz = ps.getZ(i), a = Math.atan2(pz, px), j = 1 + (RbZone.h2(Math.floor((a + 3.2) * 36 / 6.28 + q * 0.5), q, seed) - 0.5) * 0.04; ps.setX(i, px * j); ps.setZ(i, pz * j); }
      g.computeVertexNormals(); this.add(K.S[k], g, K.at(x, y + h * (t0 + t1) / 2, z), this.vary(K.H(col), K.r(q, seed), 0.08), 0.5); }
    this.add(K.S.plain, new T.ConeGeometry(0.16, 0.5, 8), K.at(x, y + h + 0.1, z), K.H('#2f3440'));
  },

  // a tapering limb along a smooth curve through local points (r0 at the start, r1 at the end), bark wrapped round it
  limb(K, k, pts, r0, r1, col, n = 10, segs = 0) {
    const T = THREE, cv = new T.CatmullRomCurve3(pts.map(q => new T.Vector3(...q))), S = segs || Math.max(6, Math.round(cv.getLength() / 0.5)), fr = cv.computeFrenetFrames(S, false), P = [], U = [], I = [], L = cv.getLength();
    for (let i = 0; i <= S; i++) { const t = i / S, c = cv.getPointAt(t), N = fr.normals[i], B = fr.binormals[i], r = r0 + (r1 - r0) * t;
      for (let j = 0; j <= n; j++) { const a = j / n * 6.2832, w = r * (1 + 0.06 * Math.sin(a * 3 + t * 9)); P.push(c.x + (N.x * Math.cos(a) + B.x * Math.sin(a)) * w, c.y + (N.y * Math.cos(a) + B.y * Math.sin(a)) * w, c.z + (N.z * Math.cos(a) + B.z * Math.sin(a)) * w); U.push(j / n * Math.max(1, Math.round(r * 4)), t * L / 1.5); } }
    for (let i = 0; i < S; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    this.add(K.S[k], g, K.B.clone(), col, 'own');
  },
  // a canopy of leaf sprays over an ellipsoid (local centre c, radii rr), with a dark core so it reads as dense
  canopy(K, c, rr, n, seed, col = [0.36, 0.62, 0.3]) {
    const T = THREE, Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), Sc = new T.Vector3(), Bq = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(K.B));
    this.add(K.S.plain, new T.SphereGeometry(1, 16, 10).scale(rr[0] * 0.88, rr[1] * 0.8, rr[2] * 0.88), K.at(c[0], c[1], c[2]), K.H('#2a4a24', 1.0));
    for (let i = 0; i < n; i++) { const u = K.r(i, seed) * 2 - 1, a = K.r(i, seed + 1) * 6.2832, sq = Math.sqrt(1 - u * u), d = 0.82 + K.r(i, seed + 2) * 0.22;
      const x = Math.cos(a) * sq, y = u, z = Math.sin(a) * sq; if (y < -0.75 && K.r(i, seed + 3) > 0.3) continue;
      V.set(c[0] + x * rr[0] * d, c[1] + y * rr[1] * d, c[2] + z * rr[2] * d).applyMatrix4(K.B);
      E.set(-0.3 - K.r(i, seed + 4) * 0.9 + (y > 0.3 ? -0.4 : 0), Math.atan2(x, z) + (K.r(i, seed + 5) - 0.5) * 1.2, (K.r(i, seed + 6) - 0.5) * 0.6, 'YXZ'); Q.setFromEuler(E);
      Sc.setScalar(0.8 + K.r(i, seed + 7) * 0.7); const g = (0.75 + K.r(i, seed + 8) * 0.4) * (0.8 + 0.25 * y);
      K.ivy.push([new T.Matrix4().compose(V.clone(), Bq.clone().multiply(Q), Sc.clone()), g, col]); }
  },

  // a palm: a ringed, leaning trunk and drooping feathered fronds (leaflets on both sides of each stalk), dates
  palm(K, x, z, h, lean, seed) {
    const T = THREE, pts = []; for (let k = 0; k <= 6; k++) { const t = k / 6; pts.push([x + lean * t * t, h * t - 0.3, z + lean * 0.2 * t * t]); }
    this.limb(K, 'bark', pts, 0.3, 0.2, K.H('#a08a6a', 1.15), 10);
    for (let k = 1; k < 18; k++) { const t = k / 18, q = [x + lean * t * t, h * t - 0.3, z + lean * 0.2 * t * t]; this.add(K.S.bark, new T.TorusGeometry(0.29 - t * 0.09, 0.03, 4, 12).rotateX(Math.PI / 2), K.at(q[0], q[1], q[2]), K.H('#8a7254', 1.1), 0.3); }
    const top = pts[6], green = K.H('#4a7a38', 1.1), greenL = K.H('#6a9a4a', 1.1);
    for (let f = 0; f < 11; f++) { const a = f / 11 * 6.2832 + K.r(f, seed) * 0.4, droop = 0.25 + K.r(f, seed + 1) * 0.5, L = 2.6 + K.r(f, seed + 2) * 0.8, P = [], I = [];
      const pt = t => { const d = t * L, y = Math.sin(0.5 - droop * 1.6 * t) * d * 0.55 - droop * d * d * 0.18; return [top[0] + Math.cos(a) * d, top[1] + y + 0.1, top[2] + Math.sin(a) * d]; };
      this.limb(K, 'wood', [pt(0), pt(0.33), pt(0.66), pt(1)], 0.05, 0.015, K.H('#7a8a4a', 1.1), 5, 10);
      const g = new T.BufferGeometry(), N = 16; for (let i = 0; i < N; i++) { const t = (i + 0.5) / N, c = pt(t), w = (0.7 - Math.abs(t - 0.4) * 0.9) * 0.9, ln = Math.max(0.15, w);
        for (const sd of [-1, 1]) { const ox = -Math.sin(a) * sd, oz = Math.cos(a) * sd, b = P.length / 3; P.push(c[0], c[1], c[2], c[0] + ox * ln + Math.cos(a) * 0.2, c[1] - ln * 0.45, c[2] + oz * ln + Math.sin(a) * 0.2, c[0] + Math.cos(a) * 0.12, c[1], c[2] + Math.sin(a) * 0.12); I.push(b, b + 1, b + 2); } }
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); this.add(K.S.plain, g, K.B.clone(), f % 2 ? green : greenL); }
    for (let k = 0; k < 7; k++) this.add(K.S.plain, new T.SphereGeometry(0.09, 6, 5), K.at(top[0] + Math.cos(k) * 0.25, top[1] - 0.3 - (k % 3) * 0.08, top[2] + Math.sin(k) * 0.25), K.H('#8a4a22', 1.1));
    K.prism(x, 0, z, 0.32, h * 0.6, 8);
  },
  // a pointed (two-centred) arch shape: half width w, springing at y0, rising to a point
  ptArch(path, w, y0, rise, ccw) { const R = (w * w + rise * rise) / (2 * w), seg = 10, pts = [];
    for (let i = 0; i <= seg; i++) { const t = i / seg, a = Math.acos((R - w) / R) * (1 - t), x = -w + R - R * Math.cos(a) * 1 + 0, yy = y0 + R * Math.sin(a); }
    const L = [], Rt = []; for (let i = 0; i <= seg; i++) { const th = Math.acos((R - w) / R) * i / seg; L.push([-w + R - R * Math.cos(th), y0 + R * Math.sin(th)]); }
    for (let i = seg; i >= 0; i--) { const [x, y] = L[i]; Rt.push([-x, y]); }
    return [...L, ...Rt.slice(1)];
  },

  // a frame that shares a kit's batches at any matrix (tilted floors, leaning roofs)
  frame(K, B0) { return this.kit(K.D, K.p, { B0, S: K.S, tris: K.tris, lights: K.lights, ivy: K.ivy, extra: K.extra }); },
  // a wall of upright boards from (x0,z0) to (x1,z1), h tall, with openings [xa, xb, ya, yb] along it; solid between openings
  boardWall(K, x0, z0, x1, z1, h, col, holes = [], seed = 0) {
    const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0), F = K.at(x0, 0, z0, -a), at = (x, y, z, rz = 0) => F.clone().multiply(this.M(x, y, z, 0, 0, rz));
    for (let x = 0.11, q = 0; x < L; x += 0.22, q++) { const hs = holes.filter(o => x > o[0] - 0.08 && x < o[1] + 0.08), spans = [];
      let y0 = 0; for (const o of hs.sort((m, n) => m[2] - n[2])) { if (o[2] > y0) spans.push([y0, o[2]]); y0 = o[3]; } spans.push([y0, h + (K.r(q, seed) - 0.5) * 0.08]);
      for (const [ya, yb] of spans) if (yb - ya > 0.05) this.add(K.S.wood, this.rbox(0.205, yb - ya, 0.06, 0.01), at(x, (ya + yb) / 2, (K.r(q, seed + 1) - 0.5) * 0.02, (K.r(q, seed + 2) - 0.5) * 0.02), this.vary(col, K.r(q, seed + 3), 0.16), 0.5); }
    for (const y of [0.1, h - 0.1]) this.add(K.S.wood, this.rbox(L + 0.1, 0.16, 0.12, 0.02), at(L / 2, y, -0.06), K.H('#3a2c20', 1.1), 0.5);
    let xa = 0; for (const o of holes.slice().sort((m, n) => m[0] - n[0]).concat([[L, L, 0, 0]])) { if (o[0] - xa > 0.05) K.box(F.clone().multiply(this.M((xa + o[0]) / 2, h / 2, 0)), o[0] - xa, h, 0.12); if (o[1] > o[0]) { if (o[2] > 0.05) K.box(F.clone().multiply(this.M((o[0] + o[1]) / 2, o[2] / 2, 0)), o[1] - o[0], o[2], 0.12); K.box(F.clone().multiply(this.M((o[0] + o[1]) / 2, (o[3] + h) / 2, 0)), o[1] - o[0], h - o[3], 0.12); } xa = o[1]; }
  },
  // every triangle of a geometry (in a frame F) as solid
  trisOf(K, g, F) { const P = g.attributes.position, I = g.index, V = new THREE.Vector3(), n = I ? I.count : P.count, w = i => { V.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(F); return [V.x, V.y, V.z]; };
    for (let i = 0; i < n; i += 3) K.tris.push([w(i), w(i + 1), w(i + 2)]); },
  // a frame at local point p0 whose +y points along dir d
  along(K, p0, d, s = 1) { const T = THREE, q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...d).normalize()); return K.B.clone().multiply(new T.Matrix4().compose(new T.Vector3(...p0), q, new T.Vector3(s, s, s))); },
  // a crystal: a six-sided prism with a pointed tip, L long, r thick, at frame F (+y out)
  crystal(K, k, F, L, r, col) { const T = THREE, a = new T.CylinderGeometry(r * 0.92, r, L * 0.72, 6).translate(0, L * 0.36, 0), b = new T.ConeGeometry(r * 0.92, L * 0.28, 6).translate(0, L * 0.86, 0);
    for (const g of [a, b]) { const n = g.toNonIndexed(); n.computeVertexNormals(); this.add(K.S[k], n, F.clone(), col); } },
  // the ground height under a local point, in the kit's local space (follows the terrain)
  gy(K, x, z) { const T = K.D.gm0 && K.D.gm0.T; if (!T) return 0; const w = K.wp(x, 0, z); return T.ground(w[0], w[2]) - w[1]; },
  // a disc of r following the ground, lifted by lift; solid when solid
  groundDisc(K, r, lift, col, solid, k = 'plain', uv = 1) { const T = THREE, N = Math.max(8, Math.round(r * 3)), P = [], I = [], U = [], idx = {};
    for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) { const x = i / N * r, z = j / N * r; idx[i + ',' + j] = P.length / 3; P.push(x, this.gy(K, x, z) + lift, z); U.push(x / 2, z / 2); }
    for (let i = -N; i < N; i++) for (let j = -N; j < N; j++) { const cx = (i + 0.5) / N * r, cz = (j + 0.5) / N * r; if (Math.hypot(cx, cz) > r) continue; const a = idx[i + ',' + j], b = idx[(i + 1) + ',' + j], c = idx[(i + 1) + ',' + (j + 1)], d = idx[i + ',' + (j + 1)]; I.push(a, d, c, a, c, b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); this.add(K.S[k], g, K.B.clone(), col, uv === 'own' ? 'own' : uv); if (solid) this.trisOf(K, g, K.B); return g; },
  // ---------- the structures ----------
  FOOT: { pyramid: 20, pod: 15, igloo: 11, frozen: 13, stilts: 9, arch: 12, shroomring: 9, wreck: 13, circle: 8 },
  ST: {

    // Mountain-top log cabin (the plain one is cabin() in lands.js; same walls, door, windows, roof and chimney, so it's
    // solid in the same places): round logs with notched ends crossing at the corners, pale chinking between them, end
    // grain on every cut end; windows with frames, four panes and open shutters; a planked door standing open; a roof of
    // wooden shingles (snowed over in cold places) with barge boards and rafter ends; a stone chimney down to a fireplace
    // inside; a bed, a table and stools, a rug, a hanging lantern; a porch lantern, steps, a woodpile and a chopping block.
    mcabin(D, K, p) {
      const T = THREE, sp = p.spec, W = sp.W, Dd = sp.D, Hw = sp.Hw, lh = sp.logH, pitch = sp.pitch, dw = sp.dw, dh = sp.dh, ov = 0.35, br = k => [sp.wood[0] * k, sp.wood[1] * k, sp.wood[2] * k, 1];
      const wood = br(1.3), woodD = br(1.0), roofC = [sp.roof[0] * 1.35, sp.roof[1] * 1.3, sp.roof[2] * 1.25, 1], stone = K.H('#8e8a84', 1.15), stoneD = K.H('#6e6a66', 1.1), chink = K.H('#8a8270', 0.95), grain = K.H('#c49a6c', 1.1), iron = K.H('#2e2c2a'), glow = [1, 0.8, 0.5, 0.8], snowC = K.H('#eef2f8', 1.1), sx0 = sp.chx < 0 ? -1 : 1;
      const end = (F, r, seed) => { this.add(K.S.plain, new T.CircleGeometry(r * 0.96, 12), F.clone(), this.vary(grain, K.r(seed, 3301), 0.08)); this.add(K.S.plain, new T.RingGeometry(r * 0.4, r * 0.44, 12), F.clone().multiply(this.M(0, 0, 0.003)), this.vary(grain, 0.2, 0.1).map((v, i) => i < 3 ? v * 0.82 : v)); };
      // a log from a to b along x ('x') or z ('z'), its middle at y, at c across
      const log = (ax, a, b, y, c, r, seed, ends = true) => { const L = b - a, m = (a + b) / 2, j = (K.r(seed, 3302) - 0.5) * 0.08, g = new T.CylinderGeometry(r * (1 + j), r * (1 - j), L, 10, 1, true);
        const F = ax === 'x' ? K.at(m, y, c, 0, 0, Math.PI / 2) : K.at(c, y, m, 0, Math.PI / 2, 0); this.add(K.S.wood, g, F, this.vary(wood, K.r(seed, 3303), 0.1));
        if (ends) for (const sd of [-1, 1]) end(ax === 'x' ? K.at(m + sd * L / 2, y, c, sd * Math.PI / 2) : K.at(c, y, m + sd * L / 2, sd > 0 ? 0 : Math.PI), r * (1 + j * sd), seed + sd); };
      // the stone base, down into the rock: a core and laid blocks on its faces
      { const y0 = sp.lo - 3, h = -y0; this.add(K.S.stone, this.rbox(W + 0.8, h, Dd + 0.8, 0.05), K.at(0, y0 + h / 2, 0), stoneD); K.box(K.at(0, y0 + h / 2, 0), W + 0.8, h, Dd + 0.8);
        for (const [fx, fz, L, ry] of [[0, Dd / 2 + 0.4, W + 0.8, 0], [0, -Dd / 2 - 0.4, W + 0.8, Math.PI], [W / 2 + 0.4, 0, Dd + 0.8, Math.PI / 2], [-W / 2 - 0.4, 0, Dd + 0.8, -Math.PI / 2]])
          for (let c = 0, y = -0.17; y > Math.max(sp.lo - 0.6, -2.2); c++, y -= 0.3) for (let x = -L / 2 + (c % 2) * 0.3, q = 0; x < L / 2 - 0.05; q++) { const bl = 0.45 + K.r(q + c * 30, 3304 + ry * 10) * 0.4, x1 = Math.min(L / 2, x + bl);
            this.add(K.S.stone, this.rbox(x1 - x - 0.03, 0.27, 0.14, 0.04), K.at(fx, y, fz, ry).multiply(this.M((x + x1) / 2, 0, 0.02)), this.sCol(K, stone, q + c * 40, 3305 + ry * 7, 1)); x = x1; } }
      // floor boards
      for (let z = -Dd / 2 + 0.1, i = 0; z < Dd / 2; z += 0.2, i++) this.add(K.S.wood, this.rbox(W - 0.1, 0.05, 0.19, 0.012), K.at(0, 0.225, z), this.vary(woodD, K.r(i, 3306), 0.1));
      K.box(K.at(0, 0.125, 0), W, 0.25, Dd);
      // the log walls
      const nL = Math.ceil((Hw - 0.25) / lh);
      for (let i = 0; i < nL; i++) { const y0 = 0.25 + i * lh, y1 = Math.min(Hw, y0 + lh), yc = (y0 + y1) / 2, r = (y1 - y0) / 2 * 1.04, sid = i % 2 ? 0.06 : -0.06;
        log('x', -W / 2 - ov, W / 2 + ov, yc + sid * 0, -Dd / 2 + 0.2, r, i * 7 + 1);
        if (y0 < dh) { log('x', -W / 2 - ov, -dw, yc, Dd / 2 - 0.2, r, i * 7 + 2); log('x', dw, W / 2 + ov, yc, Dd / 2 - 0.2, r, i * 7 + 3); } else log('x', -W / 2 - ov, W / 2 + ov, yc, Dd / 2 - 0.2, r, i * 7 + 2);
        for (const sx of [-1, 1]) { const x = sx * (W / 2 - 0.2); if (y0 > 1.1 && y0 < 2.2) { log('z', -Dd / 2 - ov, -0.6, yc, x, r * 0.98, i * 7 + 4 + sx); log('z', 0.6, Dd / 2 + ov, yc, x, r * 0.98, i * 7 + 5 + sx); } else log('z', -Dd / 2 - ov, Dd / 2 + ov, yc, x, r * 0.98, i * 7 + 4 + sx); }
        if (i) { for (const z of [-Dd / 2 + 0.2, Dd / 2 - 0.2]) for (const [a, b] of (z > 0 && y0 < dh + 0.1 ? [[-W / 2 + 0.05, -dw], [dw, W / 2 - 0.05]] : [[-W / 2 + 0.05, W / 2 - 0.05]])) this.add(K.S.plain, new T.BoxGeometry(b - a, 0.05, 0.2), K.at((a + b) / 2, y0, z), this.vary(chink, K.r(i, 3307), 0.05));
          for (const sx of [-1, 1]) for (const [a, b] of (y0 > 1.12 && y0 < 2.2 ? [[-Dd / 2 + 0.05, -0.6], [0.6, Dd / 2 - 0.05]] : [[-Dd / 2 + 0.05, Dd / 2 - 0.05]])) this.add(K.S.plain, new T.BoxGeometry(0.2, 0.05, b - a), K.at(sx * (W / 2 - 0.2), y0, (a + b) / 2), this.vary(chink, K.r(i + 9, 3307), 0.05)); } }
      { const hw = Hw - 0.25, ym = 0.25 + hw / 2; K.box(K.at(0, ym, -Dd / 2 + 0.2), W + 2 * ov, hw, 0.4); K.box(K.at((-W / 2 - ov - dw) / 2, 0.25 + (dh - 0.25) / 2, Dd / 2 - 0.2), W / 2 + ov - dw, dh - 0.25, 0.4); K.box(K.at((W / 2 + ov + dw) / 2, 0.25 + (dh - 0.25) / 2, Dd / 2 - 0.2), W / 2 + ov - dw, dh - 0.25, 0.4); K.box(K.at(0, (dh + Hw) / 2, Dd / 2 - 0.2), W + 2 * ov, Hw - dh, 0.4);
        for (const sx of [-1, 1]) { const x = sx * (W / 2 - 0.2); K.box(K.at(x, 0.25 + 0.85 / 2, 0), 0.4, 0.85, Dd + 2 * ov); K.box(K.at(x, (2.2 + Hw) / 2, 0), 0.4, Hw - 2.2, Dd + 2 * ov); K.box(K.at(x, 1.65, (-Dd / 2 - ov - 0.6) / 2), 0.4, 1.1, Dd / 2 + ov - 0.6); K.box(K.at(x, 1.65, (Dd / 2 + ov + 0.6) / 2), 0.4, 1.1, Dd / 2 + ov - 0.6); } }
      // windows: a frame, four panes of warm light, a sill, shutters standing open
      for (const sx of [-1, 1]) { const x = sx * (W / 2 + 0.01), F = K.at(x, 1.65, 0, sx * Math.PI / 2);
        this.add(K.S.glass, new T.PlaneGeometry(1.2, 1.0), F.clone().multiply(this.M(0, 0, -0.08)), [0.8, 0.74, 0.58, 0.3]);
        for (const [fx, fy, fw, fh] of [[0, 0.53, 1.36, 0.1], [0, -0.53, 1.36, 0.1], [0.63, 0, 0.1, 1.1], [-0.63, 0, 0.1, 1.1], [0, 0, 0.05, 1.0], [0, 0, 1.2, 0.05]]) this.add(K.S.wood, this.rbox(fw, fh, 0.08, 0.01), F.clone().multiply(this.M(fx, fy, -0.06)), woodD);
        this.add(K.S.wood, this.rbox(1.5, 0.07, 0.24, 0.015), F.clone().multiply(this.M(0, -0.6, 0.02)), wood);
        if (sp.cold) this.add(K.S.snow, this.rbox(1.45, 0.08, 0.2, 0.035), F.clone().multiply(this.M(0, -0.53, 0.02)), snowC);
        for (const sd of [-1, 1]) { const S = F.clone().multiply(this.M(sd * 0.68, 0, 0.06, sd * -1.35)); for (let q = 0; q < 3; q++) this.add(K.S.wood, this.rbox(0.2, 1.08, 0.04, 0.01), S.clone().multiply(this.M(sd * (0.11 + q * 0.205), 0, 0)), this.vary(roofC, K.r(q + sd, 3308), 0.08)); for (const yy of [-0.35, 0.35]) this.add(K.S.wood, this.rbox(0.6, 0.08, 0.03, 0.01), S.clone().multiply(this.M(sd * 0.32, yy, 0.03)), roofC); } }
      // the doorway: posts and a lintel, the planked door standing open, iron hinges, a ring
      { const z = Dd / 2 - 0.2; for (const sd of [-1, 1]) this.add(K.S.wood, this.rbox(0.14, dh - 0.25, 0.46, 0.02), K.at(sd * (dw + 0.02), 0.25 + (dh - 0.25) / 2, z), woodD); this.add(K.S.wood, this.rbox(2 * dw + 0.4, 0.18, 0.46, 0.02), K.at(0, dh + 0.05, z), woodD);
        const F = K.at(-dw + 0.06, 0.27, z - 0.1, -1.25); for (let q = 0; q < 5; q++) this.add(K.S.wood, this.rbox(2 * dw / 5 - 0.01, dh - 0.3, 0.06, 0.012), F.clone().multiply(this.M(0.11 + q * 2 * dw / 5 * 0.95, (dh - 0.3) / 2, 0)), this.vary(wood, K.r(q, 3309), 0.08));
        for (const yy of [0.3, dh - 0.65]) this.add(K.S.wood, this.rbox(2 * dw * 0.92, 0.14, 0.05, 0.01), F.clone().multiply(this.M(dw * 0.96, yy, 0.05)), woodD);
        { const a = Math.atan2(dh - 0.95, 2 * dw * 0.85), l = Math.hypot(dh - 0.95, 2 * dw * 0.85); this.add(K.S.wood, this.rbox(l, 0.12, 0.05, 0.01), F.clone().multiply(this.M(dw * 0.96, (dh - 0.35) / 2, 0.05, 0, 0, a)), woodD); }
        for (const yy of [0.3, dh - 0.65]) this.add(K.S.plain, new T.BoxGeometry(0.5, 0.05, 0.02), F.clone().multiply(this.M(0.25, yy, -0.045)), iron);
        this.add(K.S.plain, new T.TorusGeometry(0.06, 0.012, 4, 12), F.clone().multiply(this.M(2 * dw * 0.85, 1.0, 0.06)), iron); }
      // gable ends, logs getting shorter
      const rh = (W / 2) * pitch, top = Hw + rh;
      for (let i = 0; i < Math.ceil(rh / lh); i++) { const y0 = Hw + i * lh, w = (W / 2) * (1 - (i + 0.5) * lh / rh); if (w <= 0.3) continue; for (const z of [-Dd / 2 + 0.2, Dd / 2 - 0.2]) { log('x', -w, w, y0 + lh / 2, z, lh / 2 * 1.02, 300 + i * 3 + (z > 0 ? 1 : 0)); K.box(K.at(0, y0 + lh / 2, z), 2 * w, lh, 0.4); } }
      // the roof: deck, shingles row on row (snow over them in cold places), barge boards, rafter ends, the ridge log
      const ovr = 0.8, sl = Math.hypot(W / 2 + ovr, (W / 2 + ovr) * pitch), ap = Math.atan(pitch), RL = Dd + 2 * ovr;
      for (const sx of [-1, 1]) { const F = K.at(sx * (W / 4 + ovr / 2), Hw + rh / 2 - ovr * pitch / 2 + 0.25, 0, 0, 0, -sx * ap), e = sx, at = (x, y, z, rz = 0) => F.clone().multiply(this.M(x, y, z, 0, 0, rz));
        this.add(K.S.wood, this.rbox(sl, 0.1, RL, 0.01), at(0, 0.03, 0), woodD); K.box(F, sl, 0.3, RL);
        for (let k = 0, x = e * (sl / 2 - 0.2); k < 40 && e * x > -sl / 2 + 0.12; k++, x -= e * 0.3) { let z = -RL / 2, q = 0; const off = k % 2 ? 0.2 : 0;
          z += off * 0.5; while (z < RL / 2 - 0.05) { const wz = Math.min(RL / 2 - z, 0.32 + K.r(q + k * 50, 3310) * 0.2), cz = z + wz / 2; this.add(K.S.wood, new T.BoxGeometry(0.42, 0.035, wz - 0.02), at(x, 0.1 + 0.025, cz, e * 0.05), this.vary(roofC, K.r(q + k * 50, 3311), 0.14)); z += wz; q++; } }
        if (sp.cold) { const g = this.rbox(sl - 0.15, 0.22, RL - 0.15, 0.09); this.add(K.S.snow, g, at(-e * 0.05, 0.22, 0), snowC); }
        for (const sz of [-1, 1]) this.add(K.S.wood, this.rbox(sl + 0.05, 0.26, 0.06, 0.012), at(0, 0.02, sz * (RL / 2 + 0.03)), wood);
        this.add(K.S.wood, this.rbox(0.06, 0.22, RL, 0.012), at(e * (sl / 2 + 0.02), 0.0, 0), wood);
        for (let z = -RL / 2 + 0.5; z < RL / 2 - 0.3; z += 0.9) this.add(K.S.wood, this.rbox(0.75, 0.12, 0.11, 0.015), at(e * (sl / 2 - 0.4), -0.13, z), woodD); }
      log('z', -RL / 2 - 0.1, RL / 2 + 0.1, top + 0.32, 0, 0.17, 401); K.box(K.at(0, top + 0.3, 0), 0.4, 0.3, RL);
      if (sp.cold) this.add(K.S.snow, this.rbox(0.5, 0.18, RL, 0.08), K.at(0, top + 0.47, 0), snowC);
      // the chimney: laid stone from a fireplace on the floor up through the roof, a cap stone
      { const cx = sp.chx, cz = sp.chz, y0 = 0.25, y1 = sp.chTop; this.add(K.S.stone, this.rbox(1.0, y1 - y0, 1.0, 0.03), K.at(cx, (y0 + y1) / 2, cz), stoneD); K.box(K.at(cx, (y0 + y1) / 2, cz), 1.1, y1 - y0, 1.1);
        for (let c = 0, y = y0 + 0.14; y < y1 - 0.1; c++, y += 0.28) for (let f = 0; f < 4; f++) { const ry = f * Math.PI / 2; if (y < 0.95 && Math.abs(Math.sin(ry) * 1 - (-sx0)) < 0.01) continue; for (let q = 0; q < 2; q++) { const xo = (q - 0.5) * 0.55 + (c % 2 ? 0.14 : -0.14); if (Math.abs(xo) > 0.5) continue; this.add(K.S.stone, this.rbox(0.5, 0.25, 0.1, 0.035), K.at(cx, y, cz, ry).multiply(this.M(Math.max(-0.29, Math.min(0.29, xo)), 0, 0.53)), this.sCol(K, stone, c * 9 + f * 3 + q, 3312, 1)); } }
        this.add(K.S.stone, this.rbox(1.3, 0.12, 1.3, 0.03), K.at(cx, y1 + 0.06, cz), stone); this.add(K.S.plain, new T.BoxGeometry(0.55, 0.02, 0.55), K.at(cx, y1 + 0.125, cz), iron);
        const F = K.at(cx, 0.25, cz, -sx0 * Math.PI / 2); this.add(K.S.plain, new T.PlaneGeometry(0.66, 0.6), F.clone().multiply(this.M(0, 0.4, 0.505)), [0.08, 0.06, 0.05, 1]); for (const [qx, qa] of [[-0.12, 0.3], [0.1, -0.25]]) this.add(K.S.wood, new T.CylinderGeometry(0.06, 0.06, 0.5, 6), F.clone().multiply(this.M(qx * 0.3, 0.1, 0.6, qa, 0, Math.PI / 2)), woodD); this.add(K.S.plain, new T.SphereGeometry(0.16, 8, 5, 0, 6.3, 0, 1.6), F.clone().multiply(this.M(0, 0.08, 0.6, 0, 0, 0, [1.4, 0.8, 0.8])), [1, 0.5, 0.18, 0.8]); for (const sd of [-1, 1]) this.add(K.S.stone, this.rbox(0.18, 0.62, 0.14, 0.03), F.clone().multiply(this.M(sd * 0.42, 0.4, 0.56)), stone);
        this.add(K.S.stone, this.rbox(0.9, 0.14, 0.12, 0.03), F.clone().multiply(this.M(0, 0.72, 0.58)), stone); this.add(K.S.stone, this.rbox(1.3, 0.1, 0.5, 0.03), F.clone().multiply(this.M(0, -0.0, 0.7)), stoneD); }
      // inside: a bed, a table and stools, a rug, a lantern from a beam
      { const bx = -sx0 * (W / 2 - 1.0), bz = -Dd / 2 + 1.45; this.add(K.S.wood, this.rbox(1.2, 0.35, 2.0, 0.03), K.at(bx, 0.42, bz), woodD); this.add(K.S.wood, this.rbox(1.24, 0.75, 0.1, 0.02), K.at(bx, 0.62, bz - 1.0), woodD);
        this.add(K.S.fabric, this.rbox(1.1, 0.16, 1.9, 0.06), K.at(bx, 0.67, bz), K.H('#d8d0be', 1.1)); this.add(K.S.fabric, this.rbox(1.16, 0.06, 1.3, 0.03), K.at(bx, 0.76, bz + 0.3), K.H('#7a2e2a', 1.2)); this.add(K.S.fabric, this.rbox(0.7, 0.12, 0.35, 0.05), K.at(bx, 0.8, bz - 0.72), K.H('#e8e2d4', 1.1)); K.box(K.at(bx, 0.45, bz), 1.2, 0.5, 2.0);
        const tx = -sx0 * (W / 2 - 1.1), tz = Dd / 2 - 1.5; this.add(K.S.wood, this.rbox(1.0, 0.07, 0.7, 0.015), K.at(tx, 1.0, tz), wood); for (const [lx, lz] of [[-0.42, -0.28], [0.42, -0.28], [-0.42, 0.28], [0.42, 0.28]]) this.add(K.S.wood, this.rbox(0.07, 0.72, 0.07, 0.01), K.at(tx + lx, 0.6, tz + lz), woodD); K.box(K.at(tx, 0.62, tz), 1.0, 0.76, 0.7);
        for (const sd of [-1, 1]) { const zx = tz + sd * 0.6; this.add(K.S.wood, new T.CylinderGeometry(0.18, 0.18, 0.06, 10), K.at(tx, 0.7, zx), wood); for (let q = 0; q < 3; q++) { const a = q * 2.09; this.add(K.S.wood, new T.CylinderGeometry(0.025, 0.03, 0.46, 5), K.at(tx + Math.cos(a) * 0.12, 0.45, zx + Math.sin(a) * 0.12, 0, Math.sin(a) * 0.12, -Math.cos(a) * 0.12), woodD); } }
        this.add(K.S.plain, new T.CylinderGeometry(0.05, 0.06, 0.12, 8), K.at(tx + 0.2, 1.1, tz), K.H('#d8cfb8')); this.add(K.S.plain, new T.SphereGeometry(0.025, 6, 4), K.at(tx + 0.2, 1.19, tz), glow);
        const rug = new T.CircleGeometry(1.0, 24).rotateX(-Math.PI / 2); this.add(K.S.fabric, rug, K.at(0, 0.256, -0.2, 0, 0, 0, [1.3, 1, 0.9]), K.H('#8a4a32', 1.15)); this.add(K.S.fabric, new T.RingGeometry(0.62, 0.72, 24).rotateX(-Math.PI / 2), K.at(0, 0.26, -0.2, 0, 0, 0, [1.3, 1, 0.9]), K.H('#c8a058', 1.1));
        log('z', -Dd / 2 + 0.4, Dd / 2 - 0.4, Hw - 0.15, 0, 0.13, 402, false);
        this.add(K.S.plain, new T.CylinderGeometry(0.006, 0.006, 0.5, 3), K.at(0, Hw - 0.5, 0), iron); this.add(K.S.plain, new T.CylinderGeometry(0.1, 0.12, 0.22, 6, 1, true), K.at(0, Hw - 0.85, 0), [0.25, 0.24, 0.22, 1]); this.add(K.S.plain, new T.SphereGeometry(0.07, 8, 6), K.at(0, Hw - 0.86, 0), glow); }
      // the steps up to the door, a lantern on a bracket
      { const z0 = Dd / 2; for (let k = 0; k < 2; k++) this.add(K.S.wood, this.rbox(2 * dw + 0.8, 0.07, 0.56, 0.015), K.at(0, 0.065 - k * 0.3, z0 + 0.32 + k * 0.56), this.vary(wood, K.r(k, 3313), 0.06));
        for (const sd of [-1, 1]) { this.add(K.S.wood, this.rbox(0.08, 0.6, 1.2, 0.01), K.at(sd * (dw + 0.36), -0.2, z0 + 0.6), woodD); }
        K.box(K.at(0, -0.2, z0 + 0.6), 2 * dw + 0.8, 0.6, 1.2);
        const lx = dw + 0.6, ly = dh + 0.3, lz = Dd / 2 + 0.25; this.add(K.S.plain, new T.BoxGeometry(0.04, 0.04, 0.3), K.at(lx, ly + 0.22, lz - 0.12), iron); this.add(K.S.plain, new T.CylinderGeometry(0.0, 0.13, 0.1, 4).rotateY(Math.PI / 4), K.at(lx, ly + 0.16, lz), iron);
        for (const [qx, qz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this.add(K.S.plain, new T.BoxGeometry(0.02, 0.24, 0.02), K.at(lx + qx * 0.07, ly, lz + qz * 0.07), iron);
        this.add(K.S.plain, new T.BoxGeometry(0.12, 0.2, 0.12), K.at(lx, ly, lz), glow); this.add(K.S.plain, new T.BoxGeometry(0.18, 0.03, 0.18), K.at(lx, ly - 0.12, lz), iron); }
      // a woodpile against the back wall, a chopping block with an axe in it
      { const z = Dd / 2 + 0.38, n = Math.max(4, Math.floor((W / 2 - dw - 0.7) / 0.24)), g0 = 0, wx = -sx0 * (dw + 0.45 + n * 0.12);
        for (let row = 0; row < 4; row++) for (let q = 0; q < n - row; q++) { const x = wx - ((n - row) - 1) * 0.12 + q * 0.24, y = g0 + 0.12 + row * 0.21, r = 0.1 + K.r(q + row * 20, 3314) * 0.025, g = new T.CylinderGeometry(r, r, 0.45, 7);
          this.add(K.S.wood, g, K.at(x, y, z, 0, Math.PI / 2, 0), this.vary(woodD, K.r(q, row + 3315), 0.12)); for (const sd of [-1, 1]) end(K.at(x, y, z + sd * 0.225, sd > 0 ? 0 : Math.PI), r, q + row * 31); }
        K.box(K.at(wx, g0 + 0.45, z), n * 0.24, 0.9, 0.5);
        if (sp.cold) this.add(K.S.snow, this.rbox((n - 3) * 0.24 + 0.2, 0.1, 0.55, 0.04), K.at(wx, g0 + 0.12 + 3 * 0.21 + 0.13, z), snowC);
        const bx = sx0 * (W / 2 + 1.1), bz = Dd / 2 + 0.6, gy = this.gy(K, bx, bz); if (gy > -0.4) { this.add(K.S.wood, new T.CylinderGeometry(0.3, 0.33, 0.55, 10), K.at(bx, gy + 0.27 - 0.1, bz), woodD); end(K.at(bx, gy + 0.445 - 0.1, bz, 0, -Math.PI / 2), 0.3, 77);
        this.add(K.S.wood, new T.CylinderGeometry(0.022, 0.026, 0.7, 6), K.at(bx + 0.05, gy + 0.62, bz, 0.4, 0, -0.55), wood); this.add(K.S.plain, new T.BoxGeometry(0.2, 0.12, 0.02), K.at(bx - 0.1, gy + 0.39, bz - 0.04, 0.4, 0, -0.55), K.H('#5a5c60', 1.2));
        K.prism(bx, gy - 0.4, bz, 0.32, 0.85, 8); } }
    },

    // Moon henge: a three-tiered round dais of curved dressed blocks with a moon-blue inlay and steps cut into it, a
    // weathered four-sided monolith carved with glowing runes, three tilted rings of stone blocks floating round it,
    // a pale cratered moon above, and a spiral of rough lichened standing stones, each with one glowing rune.
    circle(D, K, p) {
      const T = THREE, st = K.H('#a8a49c', 1.18), stD = K.H('#8a8680', 1.15), blue = [0.6, 0.75, 1, 0.8], lich = K.H('#9aa06a', 1.05);
      const rune = (F, s2, seed) => { for (let q = 0; q < 3; q++) { const a = (K.r(q, seed) - 0.5) * 1.6, L = 0.25 + K.r(q, seed + 1) * 0.3; this.add(K.S.plain, new T.BoxGeometry(0.035, L * s2, 0.02), F.clone().multiply(this.M((q - 1) * 0.09 * s2, (K.r(q, seed + 2) - 0.5) * 0.15 * s2, 0, 0, 0, a)), blue); } };
      // the dais: rings of curved blocks per tier, a coping, the inlay, steps
      const tiers = [[6.5, -0.5, 0.95], [4.9, -0.05, 0.95], [3.3, 0.4, 0.95]];
      tiers.forEach(([R, y0, h], ti) => { const top = y0 + h;
        for (let c = 0, y = y0; y < top - 0.05; c++, y += 0.32) { const n = Math.round(R * 3.2); for (let i = 0; i < n; i++) { const a0 = (i + (c % 2) * 0.5) / n * 6.2832, da = 6.2832 / n; this.add(K.S.stone, new T.CylinderGeometry(R, R, Math.min(0.31, top - y - 0.01), 3, 1, false, a0 + 0.008, da - 0.016), K.at(0, y + Math.min(0.31, top - y - 0.01) / 2, 0), this.sCol(K, st, i + c * 40 + ti * 300, 2100, y), 0.8); } }
        const n = Math.round(R * 2.4); for (let i = 0; i < n; i++) { const a0 = i / n * 6.2832, da = 6.2832 / n; this.add(K.S.stone, new T.CylinderGeometry(R + 0.08, R + 0.08, 0.1, 4, 1, false, a0 + 0.006, da - 0.012), K.at(0, top + 0.05, 0), this.sCol(K, K.H('#c0bcb2', 1.18), i + ti * 50, 2101), 0.8); }
        K.prism(0, y0, 0, R, h + 0.1, 20); });
      { const flag = (r0, r1, y, n, seed) => { for (let i = 0; i < n; i++) { const a0 = i / n * 6.2832, da = 6.2832 / n; this.add(K.S.stone, new T.RingGeometry(r0, r1, 3, 1, a0 + 0.01, da - 0.02).rotateX(-Math.PI / 2), K.at(0, y, 0), this.sCol(K, K.H('#b4b0a6', 1.18), i, seed), 0.8); } };
        flag(4.98, 6.5, 0.556, 36, 2102); flag(3.38, 4.9, 1.006, 26, 2103); flag(0, 3.3, 1.456, 1, 2104);
        for (const [r, y] of [[5.6, 0.56], [4.1, 1.01], [2.2, 1.46]]) this.add(K.S.plain, new T.TorusGeometry(r, 0.035, 4, 64).rotateX(Math.PI / 2), K.at(0, y, 0), blue); }
      for (let t = 0; t < 3; t++) { const R = tiers[t][0], top = tiers[t][1] + tiers[t][2] + 0.1, low = t === 0 ? this.gy(K, 0, R + 0.6) : tiers[t - 1][1] + tiers[t - 1][2] + 0.1, ns = Math.max(1, Math.round((top - low) / 0.15) - 1);
        for (let k = 0; k < ns; k++) { const st2 = top - (top - low) * (k + 1) / (ns + 1), z = R + 0.16 + k * 0.32, bot = low - 0.4; this.add(K.S.stone, this.rbox(1.8, st2 - bot, 0.34, 0.02), K.at(0, (st2 + bot) / 2, z), this.sCol(K, st, k + t * 7, 2105), 0.8); K.box(K.at(0, (st2 + bot) / 2, z), 1.8, st2 - bot, 0.34); } }
      // the monolith
      { const F = K.at(0, 1.45, 0, 0.785), g = new T.CylinderGeometry(0.55 * 1.414 * 0.72, 0.95 * 1.414 * 0.72, 9.5, 4, 6), ps = g.attributes.position;
        for (let i = 0; i < ps.count; i++) { const y = ps.getY(i), k = 1 + (RbZone.fbm(ps.getX(i) * 2, y * 0.8 + ps.getZ(i), 6, 2110, 2) - 0.5) * 0.08; ps.setX(i, ps.getX(i) * k); ps.setZ(i, ps.getZ(i) * k); if (y > 4.7) ps.setY(i, y + (RbZone.h2(i, 3, 2111) - 0.5) * 0.2); }
        g.computeVertexNormals(); this.add(K.S.stone, g.toNonIndexed(), F.clone().multiply(this.M(0, 4.75, 0)), K.H('#7e7a84', 1.15), 1.2);
        for (let sd = 0; sd < 4; sd++) { const a = sd * 1.5708 + 0.785; for (let k = 0; k < 6; k++) { const y = 0.9 + k * 1.4, w = (0.95 - (y / 9.5) * 0.4) * 0.72; rune(K.at(Math.sin(a) * w * 1.0, 1.45 + y, Math.cos(a) * w * 1.0, a).multiply(this.M(0, 0, 0.02)), 1.2, 2112 + sd * 10 + k); } }
        for (let k = 0; k < 12; k++) { const a = K.r(k, 2113) * 6.28, y = 1.6 + K.r(k, 2114) * 1.2; K.ivy.push([K.at(Math.sin(a) * 0.62, y, Math.cos(a) * 0.62, a, 0, 0, 0.5), 0.8, [0.5, 0.55, 0.32]]); }
        K.prism(0, 1.4, 0, 0.85, 9.6, 8); }
      // the floating rings: blocks around a tilted circle, a glowing inner band
      for (const [y, R, tx, tz, seed] of [[4.5, 2.6, 0.4, 0, 2120], [7, 2.1, -0.3, 0.5, 2130], [9.4, 1.6, 0.2, -0.6, 2140]]) { const F = K.at(0, y, 0).multiply(this.M(0, 0, 0, 0, tx, tz)), n = Math.round(R * 5);
        for (let i = 0; i < n; i++) { const a0 = i / n * 6.2832, da = 6.2832 / n, g = new T.CylinderGeometry(R + 0.22, R + 0.22, 0.38, 3, 1, false, a0 + 0.02, da - 0.04), ps = g.attributes.position; for (let v = 0; v < ps.count; v++) { const x = ps.getX(v), z = ps.getZ(v), r = Math.hypot(x, z); if (r < 0.01) { ps.setX(v, Math.sin(a0 + da / 2) * (R - 0.2)); ps.setZ(v, Math.cos(a0 + da / 2) * (R - 0.2)); } } g.computeVertexNormals();
          this.add(K.S.stone, g, F.clone().multiply(this.M(0, (K.r(i, seed) - 0.5) * 0.06, 0)), this.sCol(K, K.H('#8e8a96', 1.15), i, seed), 0.8); }
        this.add(K.S.plain, new T.TorusGeometry(R - 0.24, 0.04, 4, 48).rotateX(Math.PI / 2), F.clone(), [0.75, 0.85, 1, 0.8]); }
      // the moon: a pale orb with soft dark seas and craters
      { const g = new T.SphereGeometry(0.9, 40, 24), ps = g.attributes.position, cols = [];
        for (let i = 0; i < ps.count; i++) { const x = ps.getX(i), y = ps.getY(i), z = ps.getZ(i), n = RbZone.fbm(x * 2 + 5, y * 2 + z * 1.5, 8, 2150, 3); ps.setXYZ(i, x * (1 - Math.max(0, 0.5 - n) * 0.04), y * (1 - Math.max(0, 0.5 - n) * 0.04), z * (1 - Math.max(0, 0.5 - n) * 0.04)); } g.computeVertexNormals();
        this.add(K.S.plain, g, K.at(0, 11.6, 0), [0.92, 0.94, 1, 0.8]);
        for (let k = 0; k < 9; k++) { const a = K.r(k, 2151) * 6.28, e = (K.r(k, 2152) - 0.5) * 2.4, d = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)]; this.add(K.S.plain, new T.CircleGeometry(0.08 + K.r(k, 2153) * 0.14, 12), this.along(K, [d[0] * 0.905, 11.6 + d[1] * 0.905, d[2] * 0.905], d).multiply(new T.Matrix4().makeRotationX(-Math.PI / 2)), [0.72, 0.76, 0.86, 0.8]); } }
      // the spiral of standing stones
      for (let k = 0; k < 16; k++) { const t = k / 16, a = t * 9.4, r = 13 - t * 5.5, h = 1.2 + t * 3.4, x = Math.cos(a) * r, z = Math.sin(a) * r, y0 = this.gy(K, x, z), F = K.at(x, y0 - 0.5, z, -a + Math.PI / 2, 0, (K.r(k, 2160) - 0.5) * 0.15);
        const g = new T.BoxGeometry(1.0, h + 0.6, 0.6, 3, 8, 2), ps = g.attributes.position;
        for (let i = 0; i < ps.count; i++) { const yy = (ps.getY(i) + (h + 0.6) / 2) / (h + 0.6), tp = 1 - Math.pow(yy, 3) * 0.55, n = 1 + (RbZone.h2(i, k, 2161) - 0.5) * 0.18; ps.setX(i, ps.getX(i) * tp * n); ps.setZ(i, ps.getZ(i) * tp * n * (0.9 + K.r(k, 2162) * 0.3)); ps.setY(i, ps.getY(i) + (yy > 0.98 ? (RbZone.h2(i, k, 2163) - 0.5) * 0.25 : 0)); }
        g.computeVertexNormals(); this.add(K.S.stone, g.toNonIndexed(), F.clone().multiply(this.M(0, (h + 0.6) / 2, 0)), this.vary(K.H('#8a8690', 1.15), K.r(k, 2164), 0.08), 1.0);
        for (let q = 0; q < 3; q++) K.ivy.push([F.clone().multiply(this.M((K.r(q, k) - 0.5) * 0.6, 0.6 + q * 0.3 + K.r(q, k + 1) * 0.4, 0.31, 0, 0, K.r(q, k + 2) * 3, 0.35)), 0.9, [0.62, 0.64, 0.4]]);
        rune(F.clone().multiply(this.M(0, 0.5 + h * 0.5, 0.31)), 1.0, 2165 + k); K.prism(x, y0 - 0.5, z, 0.5, h + 0.6, 8); }
      K.light(0, 11.6, 0, 16, [0.6, 0.7, 1]); K.light(0, 2.5, 0, 8, [0.6, 0.7, 1]);
    },

    // Pirate wreck: a big ship on its side, half sunk in the sand: a hull of planked strakes with a breach stove in
    // (ribs showing), gunports with cannons, a planked deck with a rail, the stern cabin with its windows, two masts
    // lying out over the beach with yards, rigging and torn sails, a tattered flag, barnacles at the keel; a beach camp
    // with a canvas tent, a fire ring and driftwood seats, a map table, barrels, a crate and an open treasure chest.
    wreck(D, K, p) {
      const T = THREE, Lh = 20, W = 7, Hh = 3, wd = K.H('#7a5a3c', 1.15), wdD = K.H('#4a3624', 1.1), wdL = K.H('#9a7a52', 1.15), iron = K.H('#2a2c30'), sand = K.H('#d8c49a', 1.15);
      const F = K.at(0, 0.8, 0).multiply(this.M(0, 0, 0, 0, 1.2, 0.05)), at = (x, y, z, ry = 0, rx = 0, rz = 0) => F.clone().multiply(this.M(x, y, z, ry, rx, rz)), L = this.frame(K, F);
      const wU = u => { const t = (u + 1) / 2; return W / 2 * (t < 0.6 ? 0.82 + 0.18 * Math.sin(t / 0.6 * Math.PI / 2) : Math.pow(Math.max(0, Math.cos((t - 0.6) / 0.4 * Math.PI / 2)), 0.8)); };
      const topU = u => { const t = (u + 1) / 2; return Hh * (1 + 0.12 * (1 - t) ** 2 + 0.25 * t * t); };
      const hp = (u, v, sd) => { const w = wU(u), tp = topU(u), f = Math.min(1, v / 0.7), y = v < 0.7 ? (1 - Math.cos(f * Math.PI / 2)) * 0.45 * tp : (0.45 + (v - 0.7) / 0.3 * 0.55) * tp; return [u * Lh / 2, y, sd * w * Math.sin(f * Math.PI / 2)]; };
      const breach = (u, v, sd, q) => sd < 0 && u > -0.12 + K.r(q, 2001) * 0.08 && u < 0.22 + K.r(q, 2002) * 0.08 && v > 0.36 && v < 0.78;
      // the strakes
      const NV = 11, NU = 36;
      for (const sd of [-1, 1]) for (let q = 0; q < NV; q++) { const v0 = q / NV, v1 = (q + 1) / NV, P = [], I = []; let run = [];
        const flush = () => { if (run.length < 2) { run = []; return; } const b0 = P.length / 3; for (const [u] of run) { P.push(...hp(u, v0, sd), ...hp(u, v1 - 0.006, sd)); } for (let i = 0; i < run.length - 1; i++) { const b = b0 + i * 2; if (sd > 0) I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); else I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } run = []; };
        for (let i = 0; i <= NU; i++) { const u = -1 + 2 * i / NU; if (breach(u, (v0 + v1) / 2, sd, q)) { flush(); continue; } run.push([u]); } flush();
        if (!I.length) continue; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
        this.add(K.S.wood, g, F.clone(), q === NV - 1 ? wdD : q < 2 ? K.H('#3a3a34', 1.05) : this.vary(wd, K.r(q, 2003 + sd), 0.12), 0.7); }
      // the transom, the wales, ribs in the breach, broken plank ends
      { const sh = []; for (let i = 0; i <= 10; i++) { const v = i / 10, p0 = hp(-1, v, 1); sh.push(new T.Vector2(p0[2], p0[1])); } for (let i = 10; i >= 0; i--) { const v = i / 10, p0 = hp(-1, v, -1); sh.push(new T.Vector2(p0[2], p0[1])); }
        this.add(K.S.wood, new T.ShapeGeometry(new T.Shape(sh)).rotateY(-Math.PI / 2), at(-Lh / 2, 0, 0), wdD, 0.7); }
      for (const sd of [-1, 1]) for (const v of [0.82, 0.95]) { const pts = []; for (let i = 0; i <= 24; i++) { const u = -1 + 2 * i / 24; if (sd < 0 && v < 0.8 && u > -0.12 && u < 0.3) continue; pts.push(hp(u, v, sd * 1.012).map((c, j) => j === 2 ? c + sd * 0.03 : c)); }
        this.limb(L, 'wood', pts, 0.07, 0.07, K.H('#3a2a1c', 1.05), 5, 48); }
      for (let k = 0; k < 6; k++) { const u = -0.1 + k * 0.06, pts = []; for (let i = 0; i <= 8; i++) { const v = 0.3 + i / 8 * 0.55; const q = hp(u, v, -0.96); pts.push(q); } this.limb(L, 'wood', pts, 0.1, 0.08, wdD, 6, 12); }
      for (let q = 3; q < 9; q++) for (const e of [0, 1]) { const u = e ? 0.22 + K.r(q, 2002) * 0.08 : -0.12 + K.r(q, 2001) * 0.08, v = (q + 0.5) / NV; if (v < 0.36 || v > 0.78) continue; const p0 = hp(u, v, -1);
        this.add(K.S.wood, new T.BoxGeometry(0.5 + K.r(q + e, 2004) * 0.4, 0.2, 0.05), at(p0[0] + (e ? 0.2 : -0.2), p0[1], p0[2] - 0.05, 0, 0, (K.r(q, 2005 + e) - 0.5) * 0.7), wd, 0.7); }
      { const p0 = hp(0.05, 0.55, -0.9); this.add(K.S.plain, new T.CircleGeometry(1.4, 16).rotateX(Math.PI / 2), at(p0[0], p0[1] + 0.4, -0.5, 0, 0, 0, [1.6, 1, 1]), K.H('#1a140e')); }
      // gunports with cannon muzzles on both sides
      for (const sd of [-1, 1]) for (let k = 0; k < 5; k++) { const u = -0.6 + k * 0.24; if (sd < 0 && u > -0.18 && u < 0.32) continue; const p0 = hp(u, 0.84, sd), F2 = at(p0[0], p0[1], p0[2] + sd * 0.02, sd > 0 ? 0 : Math.PI);
        this.add(K.S.plain, new T.BoxGeometry(0.55, 0.5, 0.02), F2.clone(), K.H('#1a140e')); this.add(K.S.wood, this.rbox(0.68, 0.08, 0.06, 0.01), F2.clone().multiply(this.M(0, 0.3, 0.02)), wdD); this.add(K.S.wood, this.rbox(0.68, 0.08, 0.06, 0.01), F2.clone().multiply(this.M(0, -0.3, 0.02)), wdD);
        if (k % 2 === 0) this.add(K.S.plain, this.lathe([[0.13, 0], [0.13, 0.4], [0.17, 0.42], [0.17, 0.5], [0.11, 0.52], [0.09, 0.5]], 12).rotateX(Math.PI / 2), F2.clone().multiply(this.M(0, 0, -0.3)), iron, 'own'); }
      // barnacles along the keel
      for (let k = 0; k < 60; k++) { const u = -0.9 + K.r(k, 2006) * 1.7, v = 0.05 + K.r(k, 2007) * 0.2, sd = K.r(k, 2008) > 0.5 ? 1 : -1, p0 = hp(u, v, sd * 1.01); this.add(K.S.plain, new T.ConeGeometry(0.06 + K.r(k, 2009) * 0.05, 0.08, 6), at(p0[0], p0[1], p0[2], 0, sd * Math.PI / 2, 0), K.H('#b8b4a8', 1.1)); }
      // the deck: planks across the width, a rail, a hatch, the stern cabin
      { const yD = u => topU(u) - 0.4; for (let k = -7; k <= 7; k++) { const z = k * 0.42; let ua = null, ub = null; for (let i = 0; i <= 80; i++) { const u = -1 + i / 40; if (u > 1) break; if (wU(u) * 0.97 > Math.abs(z) + 0.2) { if (ua === null) ua = u; ub = u; } } if (ua === null) continue;
          const pts = []; for (let i = 0; i <= 10; i++) { const u = ua + (ub - ua) * i / 10; pts.push([u * Lh / 2, yD(u), z]); } const xs = pts[0][0], xe = pts[10][0];
          this.add(K.S.wood, this.rbox(xe - xs, 0.06, 0.4, 0.01), at((xs + xe) / 2, yD((ua + ub) / 2), z, 0, 0, Math.atan2(yD(ub) - yD(ua), xe - xs)), this.vary(wdL, K.r(k, 2010), 0.12), 0.6); }
        for (const sd of [-1, 1]) { const pts = [], pb = []; for (let i = 0; i <= 20; i++) { const u = -0.95 + i / 20 * 1.85; if (sd < 0 && u > -0.15 && u < 0.3) { if (pts.length > 1) { this.limb(L, 'wood', pts.splice(0), 0.06, 0.06, wdD, 5, 16); } pts.length = 0; continue; } const q = hp(u, 1, sd * 0.93); pts.push([q[0], q[1] + 0.85, q[2]]); if (i % 2 === 0) pb.push(q); }
          if (pts.length > 1) this.limb(L, 'wood', pts, 0.06, 0.06, wdD, 5, 16); for (const q of pb) this.add(K.S.wood, this.rbox(0.09, 0.85, 0.09, 0.01), at(q[0], q[1] + 0.42, q[2]), wdD, 0.6); }
        this.add(K.S.wood, this.rbox(1.6, 0.25, 1.4, 0.03), at(0.8, yD(0.08) + 0.12, 0), wdD, 0.6); for (let k = 0; k < 5; k++) this.add(K.S.plain, new T.BoxGeometry(0.06, 0.02, 1.3), at(0.2 + k * 0.3, yD(0.08) + 0.26, 0), iron);
        const CF = this.frame(K, at(-8.75, yD(-0.85), 0)); this.boardWall(CF, 1.75, 2.4, 1.75, -2.4, 2.2, wd, [[0.6, 1.2, 0.8, 1.5], [2.1, 2.7, 0.8, 1.5], [3.5, 4.1, 0.8, 1.5]], 2011);
        for (const [z, lit] of [[-1.5, 0], [0, 1], [1.5, 0]]) this.win(CF, CF.at(1.8, 1.15, z, Math.PI / 2), 0.55, 0.65, { lit: !!lit, frame: '#5a4430' });
        this.add(K.S.wood, this.rbox(3.6, 2.2, 4.8, 0.03), at(-8.9, yD(-0.85) + 1.1, 0), wd, 0.6); this.add(K.S.wood, this.rbox(4.0, 0.16, 5.2, 0.03), at(-8.8, yD(-0.85) + 2.28, 0), wdD, 0.6);
        for (let k = 0; k < 5; k++) this.add(K.S.wood, this.rbox(0.12, 0.6, 0.12, 0.01), at(-7.1, yD(-0.85) + 2.65, -2.0 + k), wdD); this.limb(L, 'wood', [[-7.1, yD(-0.85) + 2.95, -2.3], [-7.1, yD(-0.85) + 2.95, 2.3]], 0.05, 0.05, wdD, 5, 2);
        K.box(at(-8.8, yD(-0.85) + 1.1, 0), 3.8, 2.4, 5.0); }
      K.box(at(0, 1.6, 0), 19, 3.2, 6.2); K.box(at(6.5, 1.8, 0), 6, 2.8, 3.6);
      // the bowsprit, masts, yards, rigging, torn sails, the flag
      { this.add(K.S.wood, new T.CylinderGeometry(0.1, 0.2, 4.5, 8), at(11.6, 4.6, 0, 0, 0, -1.1), wdD, 0.6); for (let k = 0; k < 2; k++) this.limb(L, 'plain', [[13.3, 5.5, 0], [6, 3.4 + k * 0.1, (k ? 1 : -1) * 2.8]], 0.015, 0.015, K.H('#8a7a5a'), 3, 2); }
      for (const [x, h, seed] of [[-4, 10, 2020], [3, 12, 2030]]) { const y0 = topU(x / 10) - 0.4;
        this.add(K.S.wood, new T.CylinderGeometry(0.24, 0.36, h, 10), at(x, y0 + h / 2, 0), wdD, 0.6); for (let q = 0; q < 4; q++) this.add(K.S.plain, new T.TorusGeometry(0.33 - q * 0.02, 0.03, 4, 12).rotateX(Math.PI / 2), at(x, y0 + 1 + q * h / 5, 0), iron);
        const ny = y0 + h * 0.78; this.add(K.S.wood, new T.CylinderGeometry(0.62, 0.5, 0.5, 12, 1, true), at(x, ny, 0), wd, 0.6); this.add(K.S.wood, new T.CylinderGeometry(0.62, 0.62, 0.06, 12), at(x, ny - 0.25, 0), wdD);
        for (const yy of [0.72, 0.4]) { const yh = y0 + h * yy; this.add(K.S.wood, new T.CylinderGeometry(0.09, 0.09, 6.4 - (yy < 0.5 ? 0 : 1.2), 6).rotateX(Math.PI / 2), at(x + 0.25, yh, 0), wdD, 0.6); }
        for (const sd of [-1, 1]) for (let q = 0; q < 4; q++) this.limb(L, 'plain', [[x, y0 + h * 0.8, 0], [x - 1.6 + q * 1.1, topU(x / 10) + 0.4, sd * wU(x / 10) * 0.95]], 0.014, 0.014, K.H('#6a5a40'), 3, 2);
        // a torn sail fallen from the upper yard: it hangs from the yard down to the sand and lies crumpled there
        { const yh = y0 + h * 0.72, N = 12, M2 = 9, P = [], I = [], inv = K.B.clone().invert();
          const ya = new T.Vector3(x + 0.35, yh, -2.6).applyMatrix4(F).applyMatrix4(inv), yb = new T.Vector3(x + 0.35, yh, 2.6).applyMatrix4(F).applyMatrix4(inv);
          for (let j = 0; j <= M2; j++) for (let i = 0; i <= N; i++) { const s2 = i / N, t = j / M2, top = ya.clone().lerp(yb, s2), drop = top.y - 0.05, len = drop * 1.35, d = t * len, yy = Math.max(0.06 + Math.sin(s2 * 9 + t * 5) * 0.03, top.y - d), over = Math.max(0, d - drop);
            P.push(top.x + over * 0.9 + Math.sin(s2 * 7.0 + seed) * 0.25 * t, yy + (over > 0 ? Math.abs(Math.sin(s2 * 11 + over * 3)) * 0.12 : 0), top.z + Math.sin(t * 4 + s2 * 3) * 0.15 * t); }
          for (let j = 0; j < M2; j++) for (let i = 0; i < N; i++) { const hole = K.r(i + j * 13, seed) < (j > M2 - 3 ? 0.35 : 0.06) || (seed === 2030 && Math.hypot(i - 4, j - 3) < 1.5); if (hole) continue; const a2 = j * (N + 1) + i, b2 = a2 + N + 1; I.push(a2, b2, a2 + 1, a2 + 1, b2, b2 + 1); }
          const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); this.add(K.S.fabric, g, K.B.clone(), K.H('#d8ccae', 1.1), 1); }
        this.add(K.S.wood, new T.CylinderGeometry(0.05, 0.05, 1.2, 6), at(x, y0 + h + 0.4, 0), wdD); }
      { const yT = topU(0.3) - 0.4 + 12 + 1.0, P = [], I = [], N = 8, M2 = 5; for (let j = 0; j <= M2; j++) for (let i = 0; i <= N; i++) { const s2 = i / N, t = j / M2; P.push(3 + 0.1 + Math.sin(s2 * 5 + t) * 0.12 * s2, yT - t * 0.9, -s2 * 1.5 - (j % 2 ? 0 : 0.05)); }
        for (let j = 0; j < M2; j++) for (let i = 0; i < N; i++) { if (i > N - 3 && K.r(i + j * 9, 2040) < 0.5) continue; const a = j * (N + 1) + i, b = a + N + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); this.add(K.S.fabric, g, F.clone(), K.H('#1e1e22'), 1); }
      // sand heaped against the hull and blown over the deck edge
      { const st = K.S.stone; K.S.stone = K.S.plain; for (let k = 0; k < 16; k++) { const x = -10 + k * 1.35, z = -2.6 - K.r(k, 2050) * 1.5; this.rock(K, K.at(x, -0.2, z, K.r(k, 2051) * 3), 1.2 + K.r(k, 2052), 0.6 + K.r(k, 2053) * 0.5, 1.0, this.vary(sand, K.r(k, 2054), 0.06), k + 200); }
        for (let k = 0; k < 10; k++) { const x = -9 + k * 2, z = 2.4 + K.r(k, 2055); this.rock(K, K.at(x, -0.25, z, K.r(k, 2056) * 3), 1.4, 0.45, 0.9, this.vary(sand, K.r(k, 2057), 0.06), k + 220); } K.S.stone = st; }
      // the camp
      { const TF = K.at(-4, this.gy(K, -4, 9), 9, 0.4), tat = (x, y, z, ry = 0, rx = 0) => TF.clone().multiply(this.M(x, y, z, ry, rx, 0)), canvas = K.H('#d8c8a8', 1.12);
        for (const sd of [-1, 1]) { const P = [], I = [], N = 6, M2 = 4; for (let j = 0; j <= M2; j++) for (let i = 0; i <= N; i++) { const t = j / M2, z = -1.5 + 3.0 * i / N, sag = Math.sin(t * Math.PI) * 0.08 * (0.6 + 0.4 * Math.sin(i / N * Math.PI)); P.push(sd * (1.6 * t - sag * 0.8), 2.05 * (1 - t) - sag * 0.5, z); }
          for (let j = 0; j < M2; j++) for (let i = 0; i < N; i++) { const a2 = j * (N + 1) + i, b2 = a2 + N + 1; I.push(a2, b2, a2 + 1, a2 + 1, b2, b2 + 1); }
          const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); this.add(K.S.fabric, g, TF.clone(), sd > 0 ? canvas : K.H('#c8b898', 1.1), 1); }
        for (const z of [-1.45, 1.45]) { const A = tat(0, 0, z).elements, Bq = tat(0, 2.05, z).elements; this.limb(K, 'wood', [[A[12], A[13], A[14]], [Bq[12], Bq[13], Bq[14]]].map(q => new T.Vector3(...q).applyMatrix4(K.B.clone().invert()).toArray()), 0.04, 0.04, wdD, 6, 2); }
        { const A = tat(0, 2.05, -1.6).elements, Bq = tat(0, 2.05, 1.6).elements; this.limb(K, 'wood', [[A[12], A[13], A[14]], [Bq[12], Bq[13], Bq[14]]].map(q => new T.Vector3(...q).applyMatrix4(K.B.clone().invert()).toArray()), 0.035, 0.035, wdD, 6, 2); }
        K.box(tat(0, 1.0, 0), 2.4, 2.0, 2.9); }
      { const fx = 2, fz = 10, fy = this.gy(K, 2, 10); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28; this.rock(K, K.at(fx + Math.cos(a) * 0.85, fy + 0.02, fz + Math.sin(a) * 0.85, a), 0.22, 0.16, 0.18, K.H('#8a8478', 1.1), k + 240); }
        for (let k = 0; k < 4; k++) this.bar(K, 'bark', [fx + Math.cos(k * 1.6) * 0.55, fy + 0.06, fz + Math.sin(k * 1.6) * 0.55], [fx - Math.cos(k * 1.6) * 0.15, fy + 0.3, fz - Math.sin(k * 1.6) * 0.15], 0.06, K.H('#8a7a6a', 1.1));
        this.fire(K, K.at(fx, fy + 0.08, fz), 0.32, 0.75, 10, 2060);
        for (const [a, l] of [[0.6, 2.2], [2.4, 1.8], [4.3, 2.0]]) { const x = fx + Math.cos(a) * 2.0, z = fz + Math.sin(a) * 2.0, gy0 = this.gy(K, x, z); this.limb(K, 'bark', [[x - Math.sin(a) * l / 2, gy0 + 0.18, z + Math.cos(a) * l / 2], [x, gy0 + 0.22, z], [x + Math.sin(a) * l / 2, gy0 + 0.16, z - Math.cos(a) * l / 2]], 0.2, 0.16, K.H('#a89a88', 1.15), 8, 6); K.box(K.at(x, gy0 + 0.2, z, -a + Math.PI / 2), l, 0.4, 0.4); } K.light(fx, fy + 1, fz, 8, [1, 0.6, 0.3]); }
      { const MF = K.at(5, this.gy(K, 5, 7.5), 7.5, -0.3), mat = (x, y, z) => MF.clone().multiply(this.M(x, y, z));
        this.add(K.S.wood, this.rbox(2.0, 0.08, 1.2, 0.02), mat(0, 0.86, 0), wd, 0.6); for (const [x, z] of [[-0.85, -0.45], [0.85, -0.45], [-0.85, 0.45], [0.85, 0.45]]) this.add(K.S.wood, this.rbox(0.09, 0.84, 0.09, 0.01), mat(x, 0.42, z), wdD);
        this.add(K.S.plain, new T.PlaneGeometry(1.2, 0.8, 4, 3).rotateX(-Math.PI / 2), mat(0, 0.91, 0), K.H('#e8d8a8', 1.1));
        this.limb(K, 'plain', [[-0.4, 0.915, 0.2], [-0.1, 0.915, -0.05], [0.15, 0.915, 0.1], [0.35, 0.915, -0.15]].map(q => new T.Vector3(...q).applyMatrix4(MF).applyMatrix4(K.B.clone().invert()).toArray()), 0.008, 0.008, K.H('#9a2a2a'), 3, 12);
        for (const sx of [-1, 1]) this.add(K.S.plain, new T.BoxGeometry(0.11, 0.015, 0.015), mat(0.35, 0.92, -0.15).multiply(this.M(0, 0, 0, sx * 0.785)), K.H('#9a2a2a'));
        this.add(K.S.plain, new T.CylinderGeometry(0.04, 0.04, 0.3, 8).rotateZ(Math.PI / 2), mat(-0.5, 0.94, -0.3), K.H('#b8913a')); this.add(K.S.glass, new T.CylinderGeometry(0.035, 0.03, 0.12, 8), mat(0.7, 0.96, 0.35), [0.4, 0.6, 0.3, 0.6]);
        K.box(mat(0, 0.45, 0), 2.0, 0.9, 1.2); }
      for (const [x, z, up] of [[8, 4, 1], [8.8, 5.1, 1], [9.3, 3.6, 0]]) { const gz = this.gy(K, x, z), F2 = up ? K.at(x, gz, z) : K.at(x, gz + 0.42, z, 0.4, 0, Math.PI / 2);
        this.add(K.S.wood, this.lathe([[0.36, 0], [0.42, 0.25], [0.45, 0.5], [0.42, 0.75], [0.36, 1.0], [0.01, 1.0]], 16), F2.clone(), K.H('#8a6440', 1.1), 'own');
        for (const y of [0.12, 0.35, 0.65, 0.88]) this.add(K.S.plain, new T.TorusGeometry(y < 0.2 || y > 0.8 ? 0.39 : 0.44, 0.022, 4, 18).rotateX(Math.PI / 2), F2.clone().multiply(this.M(0, y, 0)), iron); K.prism(x, gz, z, 0.45, up ? 1.0 : 0.85, 8); }
      { const F2 = K.at(7, this.gy(K, 7, 2.5) + 0.42, 2.5, 0.3); this.add(K.S.wood, this.rbox(0.85, 0.85, 0.85, 0.03), F2.clone(), wd, 0.6); for (const sd of [-1, 1]) this.add(K.S.wood, new T.BoxGeometry(0.03, 1.1, 0.1), F2.clone().multiply(this.M(0, 0, sd * 0.43, 0, 0, 0.785)), wdD); K.box(F2, 0.85, 0.85, 0.85); }
      // the treasure chest, open, spilling coins
      { const CF = K.at(-9, this.gy(K, -9, 6) + 0.15, 6, 0.6), cat = (x, y, z, rx = 0) => CF.clone().multiply(this.M(x, y, z, 0, rx, 0)), gold = K.H('#d8a83a', 1.15);
        this.add(K.S.wood, this.rbox(1.6, 0.6, 1.2, 0.03), cat(0, 0.2, 0), K.H('#7a4a2a', 1.1), 0.6);
        for (const sx of [-0.72, 0, 0.72]) this.add(K.S.plain, new T.BoxGeometry(0.1, 0.62, 1.22), cat(sx, 0.2, 0), gold);
        { const g = new T.CylinderGeometry(0.6, 0.6, 1.6, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2); this.add(K.S.wood, g, cat(0, 0.5, -0.6, -1.9).multiply(this.M(0, 0, 0.6)), K.H('#8a5a32', 1.1), 0.6); }
        for (let k = 0; k < 40; k++) { const x = (K.r(k, 2070) - 0.5) * 1.3, z = (K.r(k, 2071) - 0.5) * 0.9, y = 0.5 + K.r(k, 2072) * 0.12 - Math.hypot(x, z) * 0.1; this.add(K.S.plain, new T.CylinderGeometry(0.06, 0.06, 0.015, 10), cat(x, y, z, (K.r(k, 2073) - 0.5) * 0.8), gold); }
        for (let k = 0; k < 18; k++) { const a = K.r(k, 2074) * 6.28, r = 0.9 + K.r(k, 2075) * 0.7; this.add(K.S.plain, new T.CylinderGeometry(0.06, 0.06, 0.015, 10), cat(Math.cos(a) * r, -0.13, Math.sin(a) * r, (K.r(k, 2076) - 0.5) * 0.3), gold); }
        K.box(cat(0, 0.2, 0), 1.6, 0.6, 1.2); }
      { this.bar(K, 'wood', [-7.2, -0.1, 7.6], [-7.0, 1.3, 7.4], 0.03, wd); this.add(K.S.plain, this.rbox(0.28, 0.34, 0.03, 0.02), K.at(-7.22, 0.05, 7.62, 0.4, 0.15, 0), K.H('#6a6e76')); }
      K.light(-9, 1, 6, 6, [1, 0.85, 0.4]);
    },

    // Mushroom house: a giant toadstool, its cap a deep weathered red with torn cream warts and fine gills beneath, a
    // fibrous stem with a drooping skirt and a cracked cup at its foot; an arched oak door and round windows in the
    // stem, a plank stair spiralling up to a railed balcony under the cap, a stone chimney through it; small wild
    // mushrooms round it (a few faintly glowing), stepping stones, a lantern post.
    shroomring(D, K, p) {
      const T = THREE, cream = K.H('#e8dcc4', 1.12), creamD = K.H('#c8b89c', 1.1), red = K.H('#8e3a28', 1.12), wd = K.H('#8a6a48', 1.12), wdD = K.H('#5a4430', 1.1);
      // the stem: fibres, a skirt, a cup at the foot
      { const g = this.lathe([[3.3, -0.6], [3.1, 0.1], [2.8, 0.8], [2.55, 2], [2.4, 4], [2.45, 5.6], [2.6, 7.0], [3.0, 7.5], [0.01, 7.6]], 72), ps = g.attributes.position;
        for (let i = 0; i < ps.count; i++) { const x = ps.getX(i), z = ps.getZ(i), y = ps.getY(i), a = Math.atan2(z, x), k = 1 + Math.sin(a * 23 + y * 0.6) * 0.008 + Math.sin(a * 57) * 0.005 + (RbZone.fbm(a * 4, y * 0.5, 8, 1901, 2) - 0.5) * 0.05; ps.setX(i, x * k); ps.setZ(i, z * k); }
        g.computeVertexNormals(); this.add(K.S.plain, g, K.at(0, 0, 0), cream);
        const sk = this.lathe([[2.6, 0], [2.85, -0.1], [3.0, -0.35], [3.04, -0.5], [2.96, -0.53], [2.76, -0.3], [2.6, -0.15]], 64), sp = sk.attributes.position;
        for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), z = sp.getZ(i), a = Math.atan2(z, x); if (sp.getY(i) < -0.4) sp.setY(i, sp.getY(i) + Math.sin(a * 13) * 0.05 + (RbZone.h2(Math.floor((a + 4) * 20), 1, 1902) - 0.5) * 0.12); } sk.computeVertexNormals();
        this.add(K.S.plain, sk, K.at(0, 7.2, 0), creamD);
        const cup = this.lathe([[3.6, -0.2], [3.7, 0.3], [3.5, 0.7], [3.35, 0.75], [3.3, 0.4], [3.3, 0]], 48), cp = cup.attributes.position;
        for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), z = cp.getZ(i), a = Math.atan2(z, x); if (cp.getY(i) > 0.5) cp.setY(i, cp.getY(i) - Math.abs(Math.sin(a * 5 + 1)) * 0.35); } cup.computeVertexNormals();
        this.add(K.S.plain, cup, K.at(0, 0, 0), K.H('#b8a888', 1.1)); K.prism(0, -0.6, 0, 2.75, 8.2, 16); }
      // the cap: underside with gills, the top in rings of shade, torn warts
      { const C = 7.4, top = [[7.0, 0.4], [7.12, 0.8], [6.9, 1.5], [6.4, 2.4], [5.6, 3.2], [4.8, 3.8], [3.7, 4.35], [2.6, 4.7], [1.3, 4.95], [0.01, 5.05]];
        const yTop = r => { for (let i = 0; i < top.length - 1; i++) { const [r0, y0] = top[i], [r1, y1] = top[i + 1]; if (r <= r0 && r >= r1) return y0 + (y1 - y0) * (r0 - r) / (r0 - r1); } return 5.05; };
        for (let q = 0; q < top.length - 1; q++) { const g = this.lathe([top[q], top[q + 1]].map(([r, y]) => [r, y]), 72), ps = g.attributes.position;
          for (let i = 0; i < ps.count; i++) { const x = ps.getX(i), z = ps.getZ(i), y = ps.getY(i), a = Math.atan2(z, x), k = 1 + (RbZone.fbm(a * 3 + 2, y * 0.6, 9, 1903, 2) - 0.5) * 0.04; ps.setX(i, x * k); ps.setZ(i, z * k); ps.setY(i, y + (RbZone.fbm(a * 2, 3, 9, 1904, 2) - 0.5) * 0.15 * (q < 3 ? 1 : 0.4)); }
          g.computeVertexNormals(); const t = q / (top.length - 2); this.add(K.S.plain, g, K.at(0, C, 0), [red[0] * (0.9 + t * 0.14), red[1] * (0.9 + t * 0.2), red[2] * (0.92 + t * 0.1), 1]); this.trisOf(K, g, K.at(0, C, 0)); }
        const und = this.lathe([[7.0, 0.4], [6.4, 0.05], [5.2, -0.15], [3.4, 0.0], [3.0, 0.1]], 72); und.computeVertexNormals(); this.add(K.S.plain, und, K.at(0, C, 0), K.H('#d8c8a8', 1.1));
        const yU = r => r > 6.4 ? 0.05 + (r - 6.4) / 0.6 * 0.35 : r > 5.2 ? -0.15 + (r - 5.2) / 1.2 * 0.2 : -0.15 + (5.2 - r) / 1.8 * 0.15;
        for (let k = 0; k < 140; k++) { const a = k / 140 * 6.2832, r0 = k % 2 ? 4.4 : 3.45, r1 = 6.9, P = [], N = 6; for (let i = 0; i <= N; i++) { const r = r0 + (r1 - r0) * i / N, d = 0.12 * Math.sin(i / N * Math.PI) + 0.02; P.push([r, yU(r) - 0.01], [r, yU(r) - d]); }
          const g = new T.BufferGeometry(), V = [], I = []; for (let i = 0; i <= N; i++) { const [[r, y0], [, y1]] = [P[i * 2], P[i * 2 + 1]]; V.push(Math.cos(a) * r, y0, Math.sin(a) * r, Math.cos(a) * r, y1, Math.sin(a) * r); if (i < N) { const b = i * 2; I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
          g.setAttribute('position', new T.Float32BufferAttribute(V, 3)); g.setIndex(I); g.computeVertexNormals(); this.add(K.S.plain, g, K.at(0, C, 0), k % 3 ? K.H('#e4d6ba', 1.1) : K.H('#cdbd9e', 1.1)); }
        for (let k = 0; k < 55; k++) { const a = k * 2.39996, r = Math.sqrt((k + 0.5) / 55) * 6.6, y = yTop(r) + C, sz = 0.1 + K.r(k, 1905) * 0.24 * (1 - r / 9), n = [Math.cos(a) * r / 7 * 0.6, 1, Math.sin(a) * r / 7 * 0.6];
          const g = new T.IcosahedronGeometry(1, 1), ps = g.attributes.position; for (let i = 0; i < ps.count; i++) { const kk = 0.75 + RbZone.h2(i, k, 1906) * 0.5; ps.setXYZ(i, ps.getX(i) * sz * kk, Math.max(-0.2, ps.getY(i)) * sz * 0.35, ps.getZ(i) * sz * kk * (0.7 + K.r(k, 1907) * 0.5)); } g.computeVertexNormals();
          this.add(K.S.plain, g, this.along(K, [Math.cos(a) * r, y - 0.02, Math.sin(a) * r], n), this.vary(K.H('#d8ccb4', 1.1), K.r(k, 1908), 0.1)); }
        K.prism(0, C - 0.2, 0, 7.0, 1.2, 20); }
      // the door and the windows in the stem
      { const F = K.at(0, 0, 2.58), sh = new T.Shape(); sh.moveTo(-0.62, 0); sh.lineTo(0.62, 0); sh.lineTo(0.62, 1.6); sh.absarc(0, 1.6, 0.62, 0, Math.PI, false); sh.lineTo(-0.62, 0);
        this.add(K.S.wood, new T.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false, curveSegments: 12 }), F.clone().multiply(this.M(0, 0.12, -0.05)), K.H('#6a4a2e', 1.1), 0.5);
        for (let k = -2; k <= 2; k++) this.add(K.S.wood, this.rbox(0.02, 2.0, 0.02, 0.005), F.clone().multiply(this.M(k * 0.24, 1.1, 0.04)), K.H('#3a2a1c'));
        const fr = new T.Shape(); fr.moveTo(-0.8, 0); fr.lineTo(0.8, 0); fr.lineTo(0.8, 1.6); fr.absarc(0, 1.6, 0.8, 0, Math.PI, false); fr.lineTo(-0.8, 0); fr.holes.push(new T.Path(sh.getPoints()));
        this.add(K.S.wood, new T.ExtrudeGeometry(fr, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1, curveSegments: 12 }), F.clone().multiply(this.M(0, 0.12, -0.1)), wdD, 0.5);
        for (const y of [0.55, 1.6]) this.add(K.S.plain, new T.BoxGeometry(0.5, 0.05, 0.02), F.clone().multiply(this.M(-0.25, y, 0.06)), K.H('#2f3440'));
        this.add(K.S.plain, new T.TorusGeometry(0.07, 0.015, 6, 12), F.clone().multiply(this.M(0.42, 1.1, 0.07)), K.H('#b8913a'));
        this.add(K.S.plain, new T.SphereGeometry(0.1, 10, 8), F.clone().multiply(this.M(0, 2.6, 0.25)), [1, 0.8, 0.5, 0.8]); this.bar(K, 'plain', [0, 2.75, 2.6], [0, 2.75, 2.85], 0.015, K.H('#2f3440'));
        for (let k = 0; k < 3; k++) this.add(K.S.stone, this.rbox(1.6 - k * 0.2, 0.12, 0.45, 0.03), K.at(0, 0.06 + k * 0.0, 3.0 + k * 0.45), K.H('#a8a296', 1.15), 0.8); }
      for (const [a, y] of [[0.6, 3.2], [2.4, 2.4], [4.1, 4.8], [5.4, 2.8], [1.2, 5.2]]) { const r = 2.47, F = K.at(Math.cos(a) * r, y, Math.sin(a) * r, Math.PI / 2 - a);
        this.add(K.S.plain, new T.CircleGeometry(0.36, 20), F.clone().multiply(this.M(0, 0, 0.02)), [1, 0.78, 0.45, 0.8]);
        this.add(K.S.wood, new T.TorusGeometry(0.4, 0.07, 6, 24), F.clone().multiply(this.M(0, 0, 0.05)), wdD, 0.5);
        this.add(K.S.wood, this.rbox(0.04, 0.72, 0.04, 0.005), F.clone().multiply(this.M(0, 0, 0.05)), wdD); this.add(K.S.wood, this.rbox(0.72, 0.04, 0.04, 0.005), F.clone().multiply(this.M(0, 0, 0.05)), wdD);
        this.add(K.S.wood, this.rbox(0.8, 0.18, 0.25, 0.02), F.clone().multiply(this.M(0, -0.5, 0.15)), wd, 0.5);
        for (let q = 0; q < 4; q++) K.ivy.push([F.clone().multiply(this.M(-0.3 + q * 0.2, -0.38, 0.18, 0, 0, 0, 0.35)), 0.9, q % 2 ? [0.85, 0.35, 0.45] : [0.35, 0.6, 0.3]]); }
      // the spiral stair: planks, an outer rail, posts, and its solid deck and rail
      { const a0 = 2.3, NS = 44, H = 5.9, ri = 2.62, ro = 4.2, P = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
        for (let k = 0; k < NS; k++) { const t0 = k / NS, t1 = (k + 1) / NS, aa = a0 + t0 * 6.2832, ab = a0 + t1 * 6.2832, am = (aa + ab) / 2, y0 = t0 * H, y1 = t1 * H, ym = (y0 + y1) / 2;
          this.add(K.S.wood, this.rbox(ro - ri, 0.07, (ab - aa) * (ri + ro) / 2 + 0.02, 0.012), K.at(Math.cos(am) * (ri + ro) / 2, ym - 0.035, Math.sin(am) * (ri + ro) / 2, -am, 0, 0).multiply(this.M(0, 0, 0, 0, Math.atan2(y1 - y0, (ab - aa) * ro) * 0, 0)), this.vary(wd, K.r(k, 1910), 0.12), 0.5);
          K.quad(P(aa, ri - 0.1, y0), P(aa, ro, y0), P(ab, ro, y1), P(ab, ri - 0.1, y1));
          K.quad(P(aa, ro, y0), P(aa, ro, y0 + 1.0), P(ab, ro, y1 + 1.0), P(ab, ro, y1));
          if (k % 2 === 0) { this.add(K.S.wood, this.rbox(0.08, 1.0, 0.08, 0.012), K.at(Math.cos(aa) * (ro - 0.05), y0 + 0.5, Math.sin(aa) * (ro - 0.05)), wdD, 0.5); this.limb(K, 'wood', [P(aa, 3.4, y0 - 0.05), P(aa, ri, y0 - 0.9)], 0.05, 0.05, wdD, 5, 2); } }
        const rp = [], rq = []; for (let k = 0; k <= NS; k++) { const t = k / NS, a = a0 + t * 6.2832; rp.push(P(a, ro - 0.05, t * H + 0.98)); rq.push(P(a, ro - 0.05, t * H + 0.5)); }
        this.limb(K, 'wood', rp, 0.045, 0.045, wd, 6, NS * 2); this.limb(K, 'plain', rq, 0.015, 0.015, K.H('#c8b088'), 4, NS * 2);
        // the balcony: a plank ring (notched where the stair comes up), rails
        const n = 36; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, d = Math.atan2(Math.sin(a - a0 + 0.35), Math.cos(a - a0 + 0.35)); if (Math.abs(d) < 0.45) continue;
          this.add(K.S.wood, this.rbox(4.45 - 2.5, 0.08, 6.2832 * 3.5 / n - 0.03, 0.01), K.at(Math.cos(a) * 3.47, H - 0.04, Math.sin(a) * 3.47, -a), this.vary(wd, K.r(i, 1911), 0.12), 0.5);
          const b = (i + 1) / n * 6.2832; K.quad(P(a, 2.4, H), P(a, 4.45, H), P(b, 4.45, H), P(b, 2.4, H)); K.quad(P(a, 2.4, H - 0.25), P(b, 2.4, H - 0.25), P(b, 4.45, H - 0.25), P(a, 4.45, H - 0.25));
          if (i % 2 === 0) this.limb(K, 'wood', [P(a, 4.3, H - 0.1), P(a, 2.6, H - 1.6)], 0.06, 0.06, wdD, 5, 2); }
        for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832, b = (i + 1) / 18 * 6.2832, d = Math.atan2(Math.sin((a + b) / 2 - a0 + 0.1), Math.cos((a + b) / 2 - a0 + 0.1)); if (Math.abs(d) < 0.32) continue; this.rail(K, Math.cos(a) * 4.38, Math.sin(a) * 4.38, Math.cos(b) * 4.38, Math.sin(b) * 4.38, H, 1912 + i); } }
      // the chimney through the cap
      { for (let k = 0; k < 14; k++) this.add(K.S.stone, this.rbox(0.72, 0.25, 0.72, 0.04), K.at(2.2, 10.0 + k * 0.24, -2, (K.r(k, 1915) - 0.5) * 0.4), this.sCol(K, K.H('#8a8078', 1.15), k, 1916), 0.6);
        this.add(K.S.stone, this.rbox(0.9, 0.14, 0.9, 0.03), K.at(2.2, 13.4, -2), K.H('#6a6058', 1.1)); this.add(K.S.plain, new T.CylinderGeometry(0.2, 0.2, 0.05, 10), K.at(2.2, 13.48, -2), K.H('#16120e')); K.prism(2.2, 10, -2, 0.45, 3.5, 6); }
      // wild mushrooms round it, a few glowing faintly; stepping stones; a lantern post
      for (let c = 0; c < 9; c++) { const a = c / 9 * 6.2832 + K.r(c, 1920) * 0.4, r = 6.2 + K.r(c, 1921) * 3.5, cx = Math.cos(a) * r, cz = Math.sin(a) * r; if (Math.hypot(cx - 6, cz - 3) < 1.5 || Math.abs(cx) < 1 && cz > 2) continue; const glow = c % 3 === 0;
        for (let q = 0; q < 5; q++) { const b = q * 2.4 + c, d = q ? 0.25 + K.r(q, 1922 + c) * 0.35 : 0, x = cx + Math.cos(b) * d, z = cz + Math.sin(b) * d, h = (q ? 0.18 : 0.32) + K.r(q, 1923 + c) * 0.2, rr = h * (0.6 + K.r(q, 1924) * 0.4), y0 = this.gy(K, x, z) - 0.03;
          this.add(K.S.plain, new T.CylinderGeometry(rr * 0.18, rr * 0.25, h, 8), K.at(x, y0 + h / 2, z, 0, (K.r(q, 1925) - 0.5) * 0.3), K.H('#ece2cc', 1.1));
          this.add(K.S.plain, this.lathe([[rr, 0], [rr * 0.95, rr * 0.25], [rr * 0.6, rr * 0.55], [0.01, rr * 0.65]], 14), K.at(x, y0 + h - 0.02, z), glow ? [0.55, 0.85, 0.55, 0.8] : this.vary(K.H(c % 2 ? '#8a5a3a' : '#b07a4a', 1.1), K.r(q, 1926), 0.1));
          this.add(K.S.plain, new T.CircleGeometry(rr * 0.98, 14).rotateX(Math.PI / 2), K.at(x, y0 + h - 0.015, z), glow ? [0.45, 0.8, 0.5, 0.8] : K.H('#d8c8a8', 1.1)); } }
      for (let k = 0; k < 7; k++) { const z = 4.4 + k * 1.05, x = Math.sin(k * 1.3) * 0.3, g = new T.CylinderGeometry(0.45, 0.47, 0.12, 9), ps = g.attributes.position; for (let i = 0; i < ps.count; i++) { const kk = 0.85 + RbZone.h2(i % 10, k, 1930) * 0.3; ps.setX(i, ps.getX(i) * kk); ps.setZ(i, ps.getZ(i) * kk); } g.computeVertexNormals();
        this.add(K.S.stone, g, K.at(x, this.gy(K, x, z) + 0.02, z, k), this.sCol(K, K.H('#b0a898', 1.15), k, 1931), 0.6); }
      this.lanternPost(K, 1.8, 9, 2.2);
      K.light(0, 3, 3.5, 9, [1, 0.85, 0.5]); K.light(0, 5.0, 0, 6, [1, 0.8, 0.5]);
    },

    // Crystal geode: a huge rock egg split open on one side, three layers showing at the jagged break (weathered rock
    // outside with moss on top, a band of white quartz, a dark amethyst lining) and the inside bristling with hundreds
    // of purple crystals pointing in; crystal gravel on the floor, clusters spilling out, broken shell pieces around.
    arch(D, K, p) {
      const T = THREE, C0 = [0, 2, 0], wob = (x, y, z) => 0.14 * Math.sin(x * 5 + 3.7) * Math.cos(z * 4 + 7.4) + 0.07 * Math.sin(y * 9) + (RbZone.fbm(x * 3 + 5, y * 3 + z * 2, 6, 1801, 3) - 0.5) * 0.12;
      const smooth = (g, S, inv) => { const P = g.attributes.position, N = g.attributes.normal, f = g.attributes.normal.array.slice(); for (let i = 0; i < P.count; i++) { let x = P.getX(i) / (S[0] * S[0]), y = P.getY(i) / (S[1] * S[1]), z = P.getZ(i) / (S[2] * S[2]); const l = Math.hypot(x, y, z) * (inv ? -1 : 1), fx = f[i * 3], fy = f[i * 3 + 1], fz = f[i * 3 + 2]; N.setXYZ(i, x / l * 0.6 + fx * 0.4, y / l * 0.6 + fy * 0.4, z / l * 0.6 + fz * 0.4); } N.needsUpdate = true; };
      const jag = m => (RbZone.fbm(m[0] * 6 + 9, m[1] * 6 + m[2] * 4, 12, 1803, 2) - 0.5) * 0.12;
      const shell = (S, zT, yT, k, col, solid, inside) => { const g0 = new T.IcosahedronGeometry(1, 9).toNonIndexed(), P = g0.attributes.position, out = [];
        for (let i = 0; i < P.count; i += 3) { const v = [0, 1, 2].map(j => [P.getX(i + j), P.getY(i + j), P.getZ(i + j)]), m = [0, 1, 2].map(c => (v[0][c] + v[1][c] + v[2][c]) / 3), l = Math.hypot(...m); m[0] /= l; m[1] /= l; m[2] /= l;
          const jj = jag(m); if ((m[2] > zT + jj && m[1] < yT + jj) || m[1] < -0.3) continue;
          for (const q of (inside ? [v[0], v[2], v[1]] : v)) { const w = 1 + wob(q[0], q[1], q[2]); out.push(q[0] * S[0] * w, q[1] * S[1] * w, q[2] * S[2] * w); } }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(out, 3)); g.computeVertexNormals(); smooth(g, S, inside); this.add(K.S[k], g, K.at(...C0), col, k === 'stone' ? 2.2 : 1); if (solid) this.trisOf(K, g, K.at(...C0)); return g; };
      shell([8, 6.6, 8], 0.38, 0.66, 'stone', K.H('#8a847c', 1.2), true, false);
      // moss over the top of the shell
      { const g0 = new T.IcosahedronGeometry(1, 7).toNonIndexed(), P = g0.attributes.position, out = []; for (let i = 0; i < P.count; i += 3) { const v = [0, 1, 2].map(j => [P.getX(i + j), P.getY(i + j), P.getZ(i + j)]), my = (v[0][1] + v[1][1] + v[2][1]) / 3; if (my < 0.55 + jag([v[0][0], my, v[0][2]]) * 3 || RbZone.fbm(v[0][0] * 4 + 3, v[0][2] * 4 + my * 3, 8, 1804, 3) < 0.45) continue; for (const q of v) { const w = 1 + wob(q[0], q[1], q[2]) + 0.012; out.push(q[0] * 8 * w, q[1] * 6.6 * w, q[2] * 8 * w); } }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(out, 3)); g.computeVertexNormals(); smooth(g, [8, 6.6, 8], false); this.add(K.S.plain, g, K.at(...C0), K.H('#667a46', 1.1));
        for (let k = 0; k < 40; k++) { const a = K.r(k, 1805) * 6.28, e = 0.75 + K.r(k, 1806) * 0.2, m = [Math.cos(a) * Math.sqrt(1 - e * e), e, Math.sin(a) * Math.sqrt(1 - e * e)], w = 1 + wob(...m) + 0.02; K.ivy.push([this.along(K, [m[0] * 8 * w, 2 + m[1] * 6.6 * w, m[2] * 8 * w], m, 0.9), 0.8 + K.r(k, 1807) * 0.3, [0.35, 0.55, 0.25]]); } }
      shell([7.5, 6.1, 7.5], 0.42, 0.62, 'plain', K.H('#ece6ee', 1.15), false, false);
      shell([7.15, 5.75, 7.15], 0.42, 0.62, 'plain', K.H('#e4dce8', 1.15), false, true);
      const lining = shell([7.0, 5.6, 7.0], 0.45, 0.59, 'plain', K.H('#6a4a8e', 1.15), true, true);
      // crystals all over the inside, pointing in: big ones and a carpet of small ones
      const purp = [[0.62, 0.42, 0.85], [0.72, 0.52, 0.92], [0.5, 0.32, 0.75], [0.82, 0.72, 0.95]];
      for (let k = 0; k < 420; k++) { const u = 1 - (k + 0.5) / 420 * 1.3, th = k * 2.39996, ry = Math.max(-0.28, u), rr = Math.sqrt(Math.max(0, 1 - ry * ry)), m = [rr * Math.cos(th), ry, rr * Math.sin(th)];
        if ((m[2] > 0.47 && m[1] < 0.57) || m[1] < -0.25) continue; const w = 1 + wob(...m), p0 = [m[0] * 6.95 * w, 2 + m[1] * 5.55 * w, m[2] * 6.95 * w];
        const big = k % 5 === 0, L = big ? 0.9 + K.r(k, 1810) * 1.4 : 0.25 + K.r(k, 1811) * 0.4, r = big ? 0.14 + K.r(k, 1812) * 0.12 : 0.05 + K.r(k, 1813) * 0.05, tilt = [(K.r(k, 1814) - 0.5) * 0.5, (K.r(k, 1815) - 0.5) * 0.5, (K.r(k, 1816) - 0.5) * 0.5];
        const d = [-m[0] + tilt[0], -m[1] * 1.1 + tilt[1], -m[2] + tilt[2]], c = purp[k % 4];
        this.crystal(K, 'plain', this.along(K, p0, d), L, r, big ? [c[0] * 1.1, c[1] * 1.1, c[2] * 1.1, 1] : K.H('#9a6ac8', 1.15).map((x, i) => i < 3 ? x * (0.8 + K.r(k, 1817) * 0.4) : x)); }
      // the floor: crystal gravel, a few fallen points
      { this.groundDisc(K, 6.95, 0.12, K.H('#5a4a62', 1.1), true);
        for (let k = 0; k < 160; k++) { const a = K.r(k, 1820) * 6.28, r = Math.sqrt(K.r(k, 1821)) * 6.5; this.add(K.S.plain, new T.IcosahedronGeometry(0.04 + K.r(k, 1822) * 0.06, 0), K.at(Math.cos(a) * r, this.gy(K, Math.cos(a) * r, Math.sin(a) * r) + 0.06, Math.sin(a) * r, k), K.r(k, 1823) > 0.6 ? K.H('#b090d8', 1.1) : K.H('#6a6070', 1.1)); }
        }
      // clusters (in and spilling out) and broken shell pieces
      const cluster = (x, z, s2, seed) => { for (let q = 0; q < 9; q++) { const a = q * 2.4 + seed, t = q === 0 ? 0 : 0.6, d = [Math.cos(a) * t * (0.4 + K.r(q, seed) * 0.6), 1, Math.sin(a) * t * (0.4 + K.r(q, seed) * 0.6)], c = purp[q % 4];
        this.crystal(K, 'plain', this.along(K, [x + Math.cos(a) * 0.25 * s2 * (q ? 1 : 0), this.gy(K, x, z) - 0.1, z + Math.sin(a) * 0.25 * s2 * (q ? 1 : 0)], d), s2 * (q ? 0.5 + K.r(q, seed + 1) * 0.5 : 1.1), s2 * (q ? 0.09 : 0.16), [c[0] * 1.1, c[1] * 1.1, c[2] * 1.1, 1]); }
        this.rock(K, K.at(x, this.gy(K, x, z) - 0.1, z), 0.45 * s2, 0.25 * s2, 0.45 * s2, K.H('#5a4a62', 1.1), seed); K.prism(x, 0, z, 0.35 * s2, s2, 8); };
      cluster(-1.5, -2, 2.0, 1830); cluster(2.2, -1.2, 1.4, 1831); cluster(5.5, 9, 1.0, 1832); cluster(-7, 7.5, 0.9, 1833); cluster(-3.8, 1.2, 0.8, 1834);
      for (let k = 0; k < 8; k++) { const a = K.r(k + 20, 1840) * 6.28, d = 9.5 + K.r(k + 21, 1841) * 3, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.hypot(x - 3, z - 7) < 2) continue;
        this.rock(K, K.at(x, -0.05, z, a), 0.7 + K.r(k, 1842) * 0.6, 0.35 + K.r(k, 1843) * 0.3, 0.6, K.H('#8a847c', 1.2), k + 1844); }
      K.light(0, 3, 0, 12, [0.75, 0.55, 1]); K.light(0, 6, -3, 9, [0.8, 0.6, 1]);
    },

    // Swamp witch house: a giant hollow stump with ridged bark and roots clawing into the mud, a plank porch all round
    // it, a crooked board-walled house on top (you can roll in: shelves of jars, a table with candles, herbs drying),
    // a leaning upper floor, a bent cone roof of shingles, a crooked stone chimney; a zig-zag boardwalk up; a cauldron
    // bubbling green over a fire ringed by stakes; pumpkins; green lanterns; a broom; reeds and hanging moss.
    stilts(D, K, p) {
      const T = THREE, barkC = K.H('#6a543c', 1.2), wd = K.H('#6a5a42', 1.12), wdD = K.H('#4a3c2c', 1.1), iron = K.H('#2a2a30'), green = [0.55, 1, 0.4, 0.8], mud = K.H('#3e3428', 1.05);
      // mud and reeds
      for (let k = 0; k < 9; k++) { const a = K.r(k, 1700) * 6.28, d = 4 + K.r(k, 1701) * 5; this.add(K.S.plain, new T.CircleGeometry(1, 14).rotateX(-Math.PI / 2), K.at(Math.cos(a) * d, 0.02 + k * 0.002, Math.sin(a) * d, a, 0, 0, [1.6 + K.r(k, 1702), 1, 1.1]), mud); }
      for (let c = 0; c < 7; c++) { const a = c * 0.9 + 2.5, d = 6 + K.r(c, 1703) * 2.5, cx = Math.cos(a) * d, cz = Math.sin(a) * d; if (Math.hypot(cx - 6, cz - 6) < 2.5 || Math.hypot(cx + 5, cz - 4) < 2.2) continue;
        for (let q = 0; q < 14; q++) { const b = K.r(q, 1704 + c) * 6.28, r = K.r(q, 1705 + c) * 0.7, hh = 0.9 + K.r(q, 1706 + c) * 0.9; this.add(K.S.plain, new T.ConeGeometry(0.025, hh, 4), K.at(cx + Math.cos(b) * r, hh / 2, cz + Math.sin(b) * r, b, (K.r(q, 1707) - 0.5) * 0.3, (K.r(q, 1708) - 0.5) * 0.3), this.vary(K.H('#6a7a3a', 1.1), K.r(q, 1709), 0.2));
          if (q % 4 === 0) this.add(K.S.plain, new T.CylinderGeometry(0.035, 0.035, 0.22, 6), K.at(cx + Math.cos(b) * r, hh - 0.05, cz + Math.sin(b) * r), K.H('#5a3c24', 1.1)); } }
      // the stump: a ridged bark shell, a cut top, roots
      { const g = this.lathe([[4.6, -1], [4.0, -0.2], [3.6, 0.6], [3.35, 2.0], [3.4, 3.0], [3.5, 3.4], [3.2, 3.45], [0.01, 3.45]], 64), ps = g.attributes.position;
        for (let i = 0; i < ps.count; i++) { const x = ps.getX(i), z = ps.getZ(i), y = ps.getY(i), a = Math.atan2(z, x), r = Math.hypot(x, z); if (r < 0.1) continue; const k = 1 + Math.pow(Math.abs(Math.sin(a * 11 + Math.sin(y * 0.8) * 0.6)), 3) * 0.06 + RbZone.fbm(a * 3, y * 0.6, 6, 1710, 2) * 0.05; ps.setX(i, x * k); ps.setZ(i, z * k); }
        g.computeVertexNormals(); this.add(K.S.bark, g, K.at(0, 0, 0), barkC, 'own');
        for (let k = 0; k < 7; k++) { const a = k * 0.9 + K.r(k, 1711) * 0.4, L = 5.4 + K.r(k, 1712) * 1.5; this.limb(K, 'bark', [[Math.cos(a) * 3.0, 1.6, Math.sin(a) * 3.0], [Math.cos(a) * 4.2, 0.4, Math.sin(a) * 4.2], [Math.cos(a + 0.1) * (L - 0.6), -0.1, Math.sin(a + 0.1) * (L - 0.6)], [Math.cos(a + 0.15) * L, -0.5, Math.sin(a + 0.15) * L]], 0.75, 0.12, barkC, 10); }
        for (let k = 0; k < 18; k++) { const a = K.r(k, 1713) * 6.28, y = 0.4 + K.r(k, 1714) * 2.6; this.ivy(K, K.at(Math.cos(a) * 3.55, y + 0.5, Math.sin(a) * 3.55, Math.PI / 2 - a), 0.8, 0.9, 4, k + 1715); }
        K.prism(0, -1, 0, 3.7, 4.45, 16); }
      // the porch round the top
      { const R = 4.6, n = 40; for (let i = 0; i < n; i++) { const a = i / n * 6.2832; this.add(K.S.wood, this.rbox(R - 1.0, 0.07, 6.2832 * R / n - 0.03, 0.01), K.at(Math.cos(a) * (R + 1.0) / 2, 3.47, Math.sin(a) * (R + 1.0) / 2, -a), this.vary(wd, K.r(i, 1720), 0.14), 0.5); }
        for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; this.add(K.S.wood, this.rbox(R - 3.0, 0.22, 0.18, 0.02), K.at(Math.cos(a) * (R + 3.0) / 2, 3.3, Math.sin(a) * (R + 3.0) / 2, -a), wdD, 0.5); this.limb(K, 'wood', [[Math.cos(a) * 3.6, 1.4, Math.sin(a) * 3.6], [Math.cos(a) * (R - 0.2), 3.3, Math.sin(a) * (R - 0.2)]], 0.08, 0.07, wdD, 6, 4); }
        K.prism(0, 3.2, 0, R, 0.3, 20);
        const gapA = 0.68; for (let i = 0; i < 20; i++) { const a0 = i / 20 * 6.2832, a1 = (i + 1) / 20 * 6.2832, am = (a0 + a1) / 2, dd = Math.abs(Math.atan2(Math.sin(am - gapA), Math.cos(am - gapA))); if (dd < 0.27) continue;
          const r = R - 0.08; this.rail(K, Math.cos(a0) * r, Math.sin(a0) * r, Math.cos(a1) * r, Math.sin(a1) * r, 3.5, 1721 + i); } }
      // floor one: board walls, a door you can roll through, windows, inside furniture
      const H1 = this.frame(K, K.at(0, 3.5, 0, 0.15));
      { const h = 2.8; this.boardWall(H1, -2.4, 2.2, 2.4, 2.2, h, wd, [[1.75, 3.05, 0, 2.1], [0.4, 1.2, 1.1, 1.9]], 1730); this.boardWall(H1, 2.4, 2.2, 2.4, -2.2, h, wd, [[1.6, 2.4, 1.1, 1.9]], 1731);
        this.boardWall(H1, 2.4, -2.2, -2.4, -2.2, h, wd, [], 1732); this.boardWall(H1, -2.4, -2.2, -2.4, 2.2, h, wd, [[2.6, 3.4, 1.1, 1.9]], 1733);
        for (const [x, z] of [[-2.45, -2.25], [2.45, -2.25], [-2.45, 2.25], [2.45, 2.25]]) this.add(K.S.wood, this.rbox(0.22, h + 0.1, 0.22, 0.02), H1.at(x, h / 2, z, 0, 0, (K.r(x * 3, 1734) - 0.5) * 0.04), wdD, 0.5);
        this.deck(H1, -2.35, 2.35, -2.15, 2.15, 0.08, 1735);
        this.door(H1, H1.at(-0.48, 0, 1.6, 1.3), 1.2, 2.05, '#4a3a2a', { step: false });
        for (const [F, w] of [[H1.at(-1.6, 1.5, 2.26), 0.8], [H1.at(2.46, 1.5, 0.2, Math.PI / 2), 0.8], [H1.at(-2.46, 1.5, 0.8, -Math.PI / 2), 0.8]]) { this.add(K.S.plain, new T.BoxGeometry(w, 0.8, 0.02), F.clone().multiply(this.M(0, 0, -0.05)), [0.36, 0.7, 0.26, 0.8]);
          for (const sx of [-1, 1]) this.add(K.S.wood, this.rbox(0.42, 0.85, 0.04, 0.01), F.clone().multiply(this.M(sx * 0.68, -0.05, 0.08, sx * -0.4, 0, sx * 0.06)), wdD, 0.5);
          this.add(K.S.wood, this.rbox(0.04, 0.8, 0.04, 0.005), F.clone(), wdD); this.add(K.S.wood, this.rbox(0.8, 0.04, 0.04, 0.005), F.clone(), wdD); }
        // inside: shelves of jars on the back wall, a table with candles, herbs drying from the ceiling, a rug
        for (const y of [0.9, 1.5, 2.1]) { this.add(K.S.wood, this.rbox(3.2, 0.05, 0.35, 0.01), H1.at(0, y, -1.95), wdD, 0.5);
          for (let q = 0; q < 9; q++) { const x = -1.45 + q * 0.36 + K.r(q, y * 10) * 0.08, hh = 0.14 + K.r(q, y * 10 + 1) * 0.14, c = [[0.4, 0.8, 0.3], [0.7, 0.35, 0.6], [0.85, 0.6, 0.2], [0.3, 0.55, 0.75]][q % 4];
            this.add(K.S.glass, new T.CylinderGeometry(0.06 + K.r(q, y) * 0.03, 0.07, hh, 8), H1.at(x, y + 0.025 + hh / 2, -1.92), [c[0], c[1], c[2], 0.6]); this.add(K.S.plain, new T.CylinderGeometry(0.04, 0.04, 0.04, 6), H1.at(x, y + 0.045 + hh, -1.92), K.H('#8a6a44')); } }
        this.add(K.S.wood, this.rbox(1.4, 0.07, 0.8, 0.01), H1.at(-1.3, 0.85, 0.3), wd, 0.5); for (const [x, z] of [[-1.9, -0.0], [-0.7, -0.0], [-1.9, 0.6], [-0.7, 0.6]]) this.add(K.S.wood, this.rbox(0.07, 0.8, 0.07, 0.01), H1.at(x, 0.43, z), wdD);
        for (let q = 0; q < 3; q++) { this.add(K.S.plain, new T.CylinderGeometry(0.035, 0.04, 0.15 + q * 0.06, 8), H1.at(-1.6 + q * 0.25, 0.97 + q * 0.03, 0.35), K.H('#e8dcc0', 1.1)); this.add(K.S.plain, new T.SphereGeometry(0.03, 6, 4), H1.at(-1.6 + q * 0.25, 1.08 + q * 0.06, 0.35), [1, 0.75, 0.4, 0.8]); }
        this.add(K.S.plain, new T.CylinderGeometry(0.2, 0.15, 0.08, 10), H1.at(-1.0, 0.92, 0.25), K.H('#4a4a50'));
        for (let q = 0; q < 6; q++) { const x = -1.6 + q * 0.6; this.bar(H1, 'plain', [x, 2.75, -0.8], [x + 0.02, 2.35, -0.8], 0.006, K.H('#c8b088'), 3); for (let l = 0; l < 6; l++) this.add(K.S.plain, new T.ConeGeometry(0.06, 0.32, 4), H1.at(x + (l % 3 - 1) * 0.05, 2.2 - (l > 2 ? 0.06 : 0), -0.8 + (l > 2 ? 0.04 : -0.04), l, 0.2, 0.2), this.vary(K.H(q % 2 ? '#6a8a4a' : '#8a7a4a', 1.1), K.r(l, q), 0.15)); }
        this.add(K.S.fabric, new T.CircleGeometry(1.0, 20).rotateX(-Math.PI / 2), H1.at(0.6, 0.1, 0.4, 0, 0, 0, [1, 1, 0.7]), K.H('#6a3a3a', 1.1), 1);
        this.add(K.S.wood, this.rbox(5.0, 0.12, 4.6, 0.02), H1.at(0, h + 0.06, 0), wdD, 0.5); }
      // floor two, leaning, and the bent roof
      const H2 = this.frame(K, K.at(0.2, 6.3, 0, -0.25).multiply(this.M(0, 0, 0, 0, 0, 0.08)));
      { const h = 2.2; for (const [a, b, c, d, hs, sd] of [[-2, 1.8, 2, 1.8, [[1.6, 2.4, 0.8, 1.6]], 1], [2, 1.8, 2, -1.8, [[1.4, 2.2, 0.8, 1.6]], 2], [2, -1.8, -2, -1.8, [], 3], [-2, -1.8, -2, 1.8, [], 4]]) this.boardWall(H2, a, b, c, d, h, this.vary(wd, 0.7, 0.1), hs, 1740 + sd);
        this.add(K.S.plain, new T.BoxGeometry(0.8, 0.8, 0.02), H2.at(0, 1.2, 1.78), [0.36, 0.7, 0.26, 0.8]); this.add(K.S.plain, new T.BoxGeometry(0.02, 0.8, 0.8), H2.at(1.98, 1.2, 0), [0.36, 0.7, 0.26, 0.8]);
        for (const F of [H2.at(0, 1.2, 1.84), H2.at(2.04, 1.2, 0, Math.PI / 2)]) { this.add(K.S.wood, this.rbox(0.05, 0.85, 0.05, 0.005), F.clone(), wdD); this.add(K.S.wood, this.rbox(0.85, 0.05, 0.05, 0.005), F.clone(), wdD); this.add(K.S.wood, this.rbox(1.05, 0.08, 0.2, 0.01), F.clone().multiply(this.M(0, -0.47, 0.05)), wdD); }
        for (const [x, z] of [[-2.05, -1.85], [2.05, -1.85], [-2.05, 1.85], [2.05, 1.85]]) this.add(K.S.wood, this.rbox(0.2, h + 0.1, 0.2, 0.02), H2.at(x, h / 2, z), wdD, 0.5);
        for (let k = 0; k < 6; k++) this.add(K.S.wood, this.rbox(0.18, 0.18, 0.7, 0.02), H2.at(-1.8 + k * 0.72, -0.05, 1.95), wdD, 0.5);
        K.box(H2.at(0, h / 2, 0), 4.1, h, 3.7); }
      { const R3 = this.frame(K, K.at(0.4, 8.5, 0, 0.3).multiply(this.M(0, 0, 0, 0, 0, -0.12)));
        this.coneRoof(R3, 0, -0.05, 0, 3.3, 3.6, '#3a3448', 1750, 'wood', 10);
        this.limb(R3, 'wood', [[0, 3.4, 0], [0.15, 4.0, 0], [0.6, 4.5, 0.1], [1.2, 4.6, 0.2]], 0.42, 0.04, K.H('#3a3448', 1.05), 10, 12);
        for (let k = 0; k < 14; k++) { const a = k / 14 * 6.2832; this.ivy(R3, R3.at(Math.cos(a) * 3.25, 0.05, Math.sin(a) * 3.25, Math.PI / 2 - a), 0.5, 0.9, 2, k + 1751); }
        K.prism(0.4, 8.5, 0, 3.0, 2.0, 10); }
      // the chimney: crooked stacked stones following the plain one's line
      { const pts = [[1.4, 7.6, -1], [1.6, 9.6, -1.1], [1.2, 11.0, -0.8], [1.5, 12.0, -0.6]], cv = new T.CatmullRomCurve3(pts.map(q => new T.Vector3(...q)));
        for (let k = 0; k < 20; k++) { const t = k / 19, c = cv.getPointAt(t); this.add(K.S.stone, this.rbox(0.62 - t * 0.08, 0.23, 0.62 - t * 0.08, 0.04), K.at(c.x + (K.r(k, 1760) - 0.5) * 0.06, c.y, c.z + (K.r(k, 1761) - 0.5) * 0.06, (K.r(k, 1762) - 0.5) * 0.3), this.sCol(K, K.H('#7a7068', 1.15), k, 1763), 0.6); }
        this.add(K.S.stone, this.rbox(0.72, 0.12, 0.72, 0.03), K.at(1.5, 12.18, -0.6), K.H('#6a6058', 1.1)); this.add(K.S.plain, new T.CylinderGeometry(0.18, 0.18, 0.05, 10), K.at(1.5, 12.25, -0.6), K.H('#16120e')); }
      // the boardwalk up (zig-zag, with a landing at the turn)
      this.plankRamp(K, [8, 0, 6], [3.5, 1.8, 6], 1.4, { seed: 1770, col: '#6a5a42', t1: 0.7 });
      this.deck(K, 2.8, 4.2, 5.3, 6.7, 1.8, 1771); for (const [x, z] of [[2.8, 5.3], [4.2, 5.3], [2.8, 6.7], [4.2, 6.7]]) this.add(K.S.wood, this.rbox(0.18, 2.6, 0.18, 0.02), K.at(x, 0.5, z), wdD, 0.5);
      this.plankRamp(K, [3.5, 1.8, 5.3], [3.5, 3.5, 3.4], 1.4, { seed: 1772, col: '#6a5a42', t0: 0.0, t1: 0.0, posts: false });
      // the cauldron
      { const cx = -5, cz = 4; this.add(K.S.plain, this.lathe([[0.01, 0.1], [0.55, 0.15], [0.85, 0.5], [0.9, 0.85], [0.8, 1.05], [0.86, 1.1], [0.8, 1.12], [0.72, 1.05]], 24), K.at(cx, 0.15, cz), iron, 'own');
        this.add(K.S.plain, new T.CircleGeometry(0.74, 24).rotateX(-Math.PI / 2), K.at(cx, 1.1, cz), green);
        for (let q = 0; q < 7; q++) { const a = q * 2.4, r = K.r(q, 1780) * 0.5; this.add(K.S.plain, new T.SphereGeometry(0.05 + K.r(q, 1781) * 0.07, 8, 6, 0, 6.2832, 0, Math.PI / 2), K.at(cx + Math.cos(a) * r, 1.1, cz + Math.sin(a) * r), [0.7, 1, 0.55, 0.8]); }
        for (let k = 0; k < 3; k++) { const a = k * 2.1; this.bar(K, 'plain', [cx + Math.cos(a) * 0.7, 0.6, cz + Math.sin(a) * 0.7], [cx + Math.cos(a) * 0.95, 0, cz + Math.sin(a) * 0.95], 0.05, iron); }
        for (let k = 0; k < 4; k++) this.bar(K, 'bark', [cx + Math.cos(k * 1.6) * 0.6, 0.05, cz + Math.sin(k * 1.6) * 0.6], [cx - Math.cos(k * 1.6) * 0.2, 0.2, cz - Math.sin(k * 1.6) * 0.2], 0.06, K.H('#5a3c24', 1.1));
        this.fire(K, K.at(cx, 0.05, cz), 0.3, 0.35, 8, 1782);
        this.bar(K, 'wood', [cx + 0.2, 1.0, cz], [cx + 0.9, 2.0, cz - 0.2], 0.035, wd);
        for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.5, x = cx + Math.cos(a) * 1.6, z = cz + Math.sin(a) * 1.6, hh = 0.9 + K.r(k, 1783) * 0.5; this.add(K.S.bark, new T.CylinderGeometry(0.08, 0.1, hh, 7), K.at(x, hh / 2 - 0.1, z, 0, (K.r(k, 1784) - 0.5) * 0.2), K.H('#5a4632', 1.1), 'own'); this.add(K.S.bark, new T.ConeGeometry(0.08, 0.25, 7), K.at(x, hh - 0.02, z), K.H('#7a6448', 1.1), 'own'); }
        K.prism(cx, 0, cz, 0.95, 1.2, 10); }
      // pumpkins, lanterns, the broom
      for (let k = 0; k < 4; k++) { const x = -3 + k * 1.0, z = -3.6 - k * 0.55 - (k === 3 ? 0.6 : 0), s2 = 0.38 + K.r(k, 1790) * 0.15, F = K.at(x, s2 * 0.75 - 0.05, z, K.r(k, 1791) * 3); if (Math.hypot(x, z) < 4.3) continue;
        const g = new T.SphereGeometry(1, 20, 12), ps = g.attributes.position; for (let i = 0; i < ps.count; i++) { const px = ps.getX(i), pz = ps.getZ(i), a = Math.atan2(pz, px), kk = 1 - Math.pow(Math.abs(Math.sin(a * 4)), 0.5) * 0.08; ps.setXYZ(i, px * kk * s2, ps.getY(i) * s2 * 0.75, pz * kk * s2); } g.computeVertexNormals();
        this.add(K.S.plain, g, F.clone(), this.vary(K.H('#d8742a', 1.1), K.r(k, 1792), 0.1)); this.limb(K, 'plain', [[x, s2 * 1.4 - 0.1, z], [x + 0.03, s2 * 1.4 + 0.05, z], [x + 0.1, s2 * 1.4 + 0.1, z + 0.02]], 0.04, 0.025, K.H('#5a6a32', 1.1), 5, 4); }
      for (const [x, y, z, top] of [[3.2, 6.1, 3.2, 1], [-3.4, 7.0, 1.6, 1], [7.6, 2.2, 6.5, 0]]) { if (!top) this.add(K.S.wood, this.rbox(0.14, 3.0, 0.14, 0.02), K.at(x + 0.3, 1.0, z + 0.3), wdD, 0.5);
        this.bar(K, 'plain', [x, y + 0.55, z], [x, y + 0.15, z], 0.01, iron); this.add(K.S.plain, new T.CylinderGeometry(0.06, 0.16, 0.1, 6), K.at(x, y + 0.12, z), iron);
        this.add(K.S.glass, new T.CylinderGeometry(0.14, 0.14, 0.3, 6), K.at(x, y - 0.08, z), [0.55, 1, 0.45, 0.5]); this.add(K.S.plain, new T.SphereGeometry(0.06, 8, 6), K.at(x, y - 0.08, z), green);
        this.add(K.S.plain, new T.CylinderGeometry(0.16, 0.16, 0.04, 6), K.at(x, y - 0.24, z), iron); }
      { const F = K.at(2.9, 3.5, 2.9, 0.8).multiply(this.M(0, 0, 0, 0, 0, 0.25)); this.add(K.S.wood, new T.CylinderGeometry(0.03, 0.035, 1.8, 6), F.clone().multiply(this.M(0, 1.1, 0)), K.H('#6a4a2e', 1.1)); this.add(K.S.straw, new T.ConeGeometry(0.22, 0.6, 12, 1, true), F.clone().multiply(this.M(0, 0.25, 0)), K.H('#b89a5a', 1.1), 0.4); }
      K.light(-5, 1.5, 4, 8, [0.5, 1, 0.4]); K.light(0, 6, 3, 8, [0.5, 1, 0.4]); K.light(0.2, 5.0, 0.6, 4, [1, 0.75, 0.4]);
    },

    // Ice palace: a six-sided platform of cut ice blocks with a polished floor of slabs and faint glowing seams, a ramp
    // up; six faceted ice spires (a glowing core seen through a clear shell, crystal clusters round their feet) joined
    // by pointed ice arches hung with icicles; a carved ice throne with a tall spiked back; snow drifted round it.
    frozen(D, K, p) {
      const T = THREE, ice = K.H('#b8d8ee', 1.15), iceL = K.H('#dcEEfa', 1.15), iceD = K.H('#8ab4d4', 1.1), glow = [0.45, 0.85, 1, 0.8], clear = [0.7, 0.88, 1, 0.42], sn = K.H('#eef3f8', 1.25);
      const facet = g => { const n = g.toNonIndexed(); n.computeVertexNormals(); return n; };
      const R0 = 9.5, ang = k => k / 6 * 6.2832 + 0.52, hx = (k, r) => [Math.cos(ang(k)) * r, Math.sin(ang(k)) * r];
      // the platform: a hexagon of laid ice blocks round a core, a bevelled lip, slabs on top
      this.add(K.S.plain, new T.CylinderGeometry(R0 - 0.1, R0 + 0.2, 1.5, 6, 1, false, Math.PI / 2 - 0.52), K.at(0, 0.05, 0), iceD);
      for (let k = 0; k < 6; k++) { const [x0, z0] = hx(k, R0 + 0.05), [x1, z1] = hx(k + 1, R0 + 0.05), L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0);
        for (let c = 0; c < 3; c++) { let x = -(c % 2) * 0.6; for (let q = 0; x < L; q++) { const w = 1.0 + K.r(q + c * 20, 1600 + k) * 0.8, xa = Math.max(0, x), xb = Math.min(L, x + w); x += w; if (xb - xa < 0.2) continue;
          this.add(K.S.plain, this.rbox(xb - xa - 0.04, 0.44, 0.3, 0.04), K.at(x0, 0, z0, -a).multiply(this.M((xa + xb) / 2, -0.45 + c * 0.47, 0)), this.vary(c === 2 ? iceL : ice, K.r(q, 1610 + k + c), 0.06)); } } }
      { const g = new T.CylinderGeometry(R0 + 0.15, R0 + 0.15, 0.16, 6, 1, false, Math.PI / 2 - 0.52); this.add(K.S.plain, g, K.at(0, 0.76, 0), iceL); }
      for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) { const x = i * 1.0, z = j * 1.0 + (i % 2) * 0.5; if (Math.hypot(x, z) > 7.9) continue;
        this.add(K.S.plain, this.rbox(0.97, 0.06, 0.97, 0.02), K.at(x, 0.86, z), this.vary(K.r(i * 31 + j, 1620) > 0.5 ? iceL : ice, K.r(i * 17 + j, 1621), 0.05)); }
      for (let k = 0; k < 3; k++) for (let r = 2.5; r < 8.5; r += 2.8) this.add(K.S.plain, new T.TorusGeometry(r, 0.025, 4, 6, 6.2832).rotateX(Math.PI / 2).rotateY(0.52 + k * 0), K.at(0, 0.9, 0), glow);
      K.prism(0, -0.6, 0, 9.0, 1.5, 12);
      // the ramp up on the flat side facing +x
      { const g = new T.BufferGeometry(); this.add(K.S.plain, new T.BoxGeometry(3.4, 0.2, 3.2).translate(0, -0.1, 0), K.at(9.6, 0.42, 0, 0, 0, -0.27), ice);
        for (let k = 0; k < 6; k++) this.add(K.S.plain, this.rbox(0.5, 0.06, 3.1, 0.02), K.at(8.4 + k * 0.5, 0.82 - k * 0.135, 0, 0, 0, -0.27), this.vary(iceL, K.r(k, 1625), 0.05));
        for (const sd of [-1, 1]) { this.add(K.S.plain, facet(new T.ConeGeometry(0.35, 1.6, 6)), K.at(11.1, 0.6, sd * 1.9), iceL); K.prism(11.1, 0, sd * 1.9, 0.35, 1.4, 6); }
        K.quad([8.1, 0.85, -1.6], [8.1, 0.85, 1.6], [11.3, 0.0, 1.6], [11.3, 0.0, -1.6]); }
      // the spires
      for (let k = 0; k < 6; k++) { const [x, z] = hx(k, 8), h = 7 + (k % 3) * 2.5, a = ang(k);
        this.add(K.S.glass, facet(new T.CylinderGeometry(0.82, 1.12, h, 6, 1, true)), K.at(x, 0.8 + h / 2, z, a), clear);
        this.add(K.S.plain, facet(new T.CylinderGeometry(0.62, 0.9, h, 6)), K.at(x, 0.8 + h / 2, z, a + 0.5), [0.66, 0.86, 1.0, 1]);
        this.add(K.S.plain, new T.CylinderGeometry(0.16, 0.24, h - 0.4, 6), K.at(x, 1.0 + h / 2, z, a), glow);
        this.add(K.S.plain, facet(new T.ConeGeometry(0.84, 3.4, 6)), K.at(x, 0.8 + h + 1.7, z, a), iceL);
        for (let q = 0; q < 3; q++) { const y = 0.8 + h * (0.3 + q * 0.25); this.add(K.S.plain, facet(new T.CylinderGeometry(1.0 - q * 0.08, 1.0 - q * 0.08, 0.14, 6)), K.at(x, y, z, a), iceL); }
        for (let q = 0; q < 7; q++) { const b = K.r(q, 1630 + k) * 6.28, L = 0.8 + K.r(q, 1631 + k) * 1.4, tl = 0.4 + K.r(q, 1632 + k) * 0.5;
          this.add(K.S.plain, facet(new T.ConeGeometry(0.16 + L * 0.06, L, 6)), K.at(x + Math.cos(b) * 1.0, 0.8 + L * 0.4, z + Math.sin(b) * 1.0, b, 0, 0).multiply(this.M(0, 0, 0, 0, Math.sin(b) * tl, -Math.cos(b) * tl)), this.vary(iceL, K.r(q, 1633), 0.08)); }
        K.prism(x, 0.8, z, 1.1, h + 1.5, 6);
        // the arch to the next spire: a pointed arch cut from an ice slab, icicles along its underside
        const [nx, nz] = hx(k + 1, 8), mx = (x + nx) / 2, mz = (z + nz) / 2, L = Math.hypot(nx - x, nz - z) - 2.0, w = L / 2, F = K.at(mx, 0.8, mz, -Math.atan2(nz - z, nx - x));
        const pa = this.ptArch(null, w, 3.6, 2.6), po = this.ptArch(null, w + 0.5, 3.6, 3.2), band = [[-w - 0.5, 3.0], ...po, [w + 0.5, 3.0], [w, 3.0], ...pa.slice().reverse(), [-w, 3.0]];
        const g = new T.ExtrudeGeometry(new T.Shape(band.map(([a2, b]) => new T.Vector2(a2, b))), { depth: 0.6, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2, curveSegments: 4 });
        this.add(K.S.plain, g, F.clone().multiply(this.M(0, 0, -0.3)), iceL);
        for (let q = 0; q < po.length - 1; q += 2) { const [ax, ay] = po[q]; this.add(K.S.plain, facet(new T.ConeGeometry(0.12, 0.7, 5)), F.clone().multiply(this.M(ax * 1.02, ay + 0.3, 0, 0, 0, -ax * 0.12)), iceL); }
        this.add(K.S.plain, new T.TubeGeometry(new T.CatmullRomCurve3(pa.map(([a2, b]) => new T.Vector3(a2, b, 0))), 24, 0.06, 5, false), F.clone(), glow);
        for (let q = 1; q < pa.length - 1; q += 1) { const [ax, ay] = pa[q], Lq = 0.25 + K.r(q, 1640 + k) * 0.7; this.add(K.S.glass, new T.ConeGeometry(0.06, Lq, 5).rotateX(Math.PI), F.clone().multiply(this.M(ax, ay - Lq / 2 - 0.02, (K.r(q, 1641) - 0.5) * 0.3)), clear); }
        K.box(F.clone().multiply(this.M(0, 5.5, 0)), L + 0.6, 3.6, 0.5); }
      // the throne: a carved seat, armrests, a tall back with crystal spikes, glowing inlays, steps
      { for (let k = 0; k < 2; k++) this.add(K.S.plain, this.rbox(4.0 - k * 0.6, 0.25, 3.4 - k * 0.6, 0.05), K.at(0, 1.0 + k * 0.25, 0.1 - k * 0.15), this.vary(iceL, k * 0.4, 0.04));
        this.add(K.S.plain, this.rbox(2.6, 0.7, 2.0, 0.08), K.at(0, 1.65, -0.15), ice); this.add(K.S.plain, this.rbox(2.3, 0.14, 1.8, 0.05), K.at(0, 2.05, -0.1), iceL);
        this.add(K.S.plain, this.rbox(2.7, 3.4, 0.5, 0.1), K.at(0, 3.5, -1.0), ice);
        for (const sx of [-1, 1]) { this.add(K.S.plain, this.rbox(0.36, 0.7, 1.9, 0.08), K.at(sx * 1.3, 2.45, -0.15), iceL); this.add(K.S.plain, new T.SphereGeometry(0.2, 10, 8), K.at(sx * 1.3, 2.85, 0.75), glow); }
        for (let q = 0; q < 7; q++) { const x = -1.2 + q * 0.4, Lq = 1.0 + (3 - Math.abs(q - 3)) * 0.55; this.add(K.S.plain, facet(new T.ConeGeometry(0.2, Lq, 6)), K.at(x, 5.2 + Lq / 2, -1.0), q % 2 ? iceL : [0.6, 0.85, 1, 1]); }
        this.add(K.S.plain, new T.TorusGeometry(0.55, 0.05, 6, 24), K.at(0, 3.9, -0.74), glow); this.add(K.S.plain, facet(new T.OctahedronGeometry(0.3)), K.at(0, 3.9, -0.7), glow);
        K.box(K.at(0, 1.6, -0.1), 2.7, 1.6, 2.1); K.box(K.at(0, 3.5, -1.0), 2.7, 3.6, 0.5); }
      // drifts round the foot
      const st = K.S.stone; K.S.stone = K.S.snow; for (let k = 0; k < 9; k++) { const a = k * 0.698 + 0.3 + K.r(k, 1650) * 0.3; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.4) continue; this.rock(K, K.at(Math.cos(a) * (10.8 + K.r(k, 1651)), -0.15, Math.sin(a) * (10.8 + K.r(k, 1651)), a), 2.2 + K.r(k, 1652), 0.8, 1.3, sn, k + 120); } K.S.stone = st;
      K.light(0, 4, 0, 14, [0.5, 0.85, 1]);
    },

    // Snow fort: walls of cut snow blocks with battlements and a gate, drifts piled against them, two round snow towers
    // with icicles under the parapet and cloth flags, a block igloo with an entrance tunnel and a warm glow inside,
    // snowball stacks, a sled, a shovel, and a snowman with a scarf and a bucket for a hat guarding the gate.
    igloo(D, K, p) {
      const T = THREE, sn = K.H('#eef3f8', 1.25), sb = K.H('#e2eaf2', 1.25), st = K.S.stone, oak = K.H('#7a5232', 1.1), ice = [0.75, 0.88, 1, 0.5];
      K.S.stone = K.S.snow; K.mortar = '#c4d0de'; K.soft = true;
      for (const [x0, z0, x1, z1, k] of [[-7, -7, 7, -7, 1], [-7, -7, -7, 7, 2], [7, -7, 7, 7, 3], [-7, 7, 7, 7, 4]])
        this.wall(K, x0, z0, x1, z1, 1.0, t => 2.2, sn, { seed: 1500 + k, merl: 2.2, core: '#c8d4e2', mortar: '#c4d0de', gap: k === 4 ? (t => Math.abs(t - 0.5) < 0.12) : null });
      // the towers: snow-block drums, a parapet, icicles, flags
      for (const sx of [-1, 1]) { const x = sx * 7, z = 7; K.course = 0.55; this.tower(K, x, z, 1.9, 4.2, sb, false, 1510 + sx, null); K.course = 0;
        for (let q = 0; q < 22; q++) { const a = q / 22 * 6.2832, L = 0.15 + K.r(q, 1512 + sx) * 0.45; this.add(K.S.glass, new T.ConeGeometry(0.05 + K.r(q, 1513) * 0.04, L, 6).rotateX(Math.PI), K.at(x + Math.sin(a) * 2.25, 4.15 - L / 2, z + Math.cos(a) * 2.25), ice); }
        this.bar(K, 'wood', [x, 4.2, z], [x, 7.0, z], 0.05, K.K = K.H('#5a3c24', 1.1));
        const g = new T.PlaneGeometry(1.4, 0.8, 8, 3), ps = g.attributes.position; for (let i = 0; i < ps.count; i++) { const u = ps.getX(i) + 0.7; ps.setZ(i, Math.sin(u * 4 + sx) * 0.1 * u); ps.setY(i, ps.getY(i) - u * u * 0.08); } g.computeVertexNormals();
        this.add(K.S.fabric, g, K.at(x + 0.72, 6.55, z, 0.3 * sx), sx > 0 ? K.H('#2a5a9a', 1.1) : K.H('#a83030', 1.1), 1); }
      // drifts against the walls, outside and in
      for (let k = 0; k < 18; k++) { const side = k % 4, t = (Math.floor(k / 4) + K.r(k, 1520)) / 4.5 - 0.5, out = K.r(k, 1521) > 0.35 ? 1 : -1, d = 7 + out * (0.9 + K.r(k, 1522) * 0.5);
        const [x, z] = side === 0 ? [t * 13, -d] : side === 1 ? [-d, t * 13] : side === 2 ? [d, t * 13] : [t * 13, d]; if (side === 3 && Math.abs(x) < 2.4) continue;
        this.rock(K, K.at(x, -0.1, z, side * 1.57), 1.3 + K.r(k, 1523) * 0.8, 0.5 + K.r(k, 1524) * 0.5, 0.8, sn, k + 90); }
      this.add(K.S.snow, new T.PlaneGeometry(13, 13, 1, 1).rotateX(-Math.PI / 2), K.at(0, 0.03, 0), K.H('#e8eef5', 1.2), 2); K.quad([-6.5, 0.03, -6.5], [-6.5, 0.03, 6.5], [6.5, 0.03, 6.5], [6.5, 0.03, -6.5]);
      // the igloo: a spiral of blocks narrowing to a cap, an entrance tunnel, a warm doorway
      { const cx = -2, cz = -3, R = 2.6, n0 = 12;
        for (let k = 0; k < 7; k++) { const e0 = k / 7 * 1.45, e1 = (k + 1) / 7 * 1.45, r0 = R * Math.cos(e0), r1 = R * Math.cos(e1), y0 = R * Math.sin(e0) * 0.85, y1 = R * Math.sin(e1) * 0.85, n = Math.max(5, Math.round(n0 * Math.cos(e0)));
          for (let i = 0; i < n; i++) { const a0 = (i + (k % 2) * 0.5) / n * 6.2832, da = 6.2832 / n, mid = a0 + da / 2; if (k < 2 && Math.abs(((mid + 3.1416) % 6.2832 + 6.2832) % 6.2832 - 3.1416) < 0.5) continue;
            const g = new T.CylinderGeometry(r1 - 0.01, r0 - 0.01, y1 - y0 - 0.015, 3, 1, false, a0 + 0.006, da - 0.012); this.add(K.S.snow, g, K.at(cx, y0 + (y1 - y0) / 2 - 0.05, cz), this.sCol(K, sn, i + k * 20, 1530), 0.6); } }
        this.add(K.S.snow, new T.SphereGeometry(R * 0.35, 12, 6, 0, 6.2832, 0, Math.PI / 2), K.at(cx, R * Math.sin(1.45) * 0.85 - 0.12, cz, 0, 0, 0, [1, 0.5, 1]), sn, 0.6);
        this.add(K.S.plain, new T.SphereGeometry(R - 0.25, 20, 10, 0, 6.2832, 0, Math.PI / 2), K.at(cx, -0.05, cz, 0, 0, 0, [1, 0.85, 1]), K.H('#5a4a3a'));
        for (let k = 0; k < 3; k++) for (let i = 0; i < 5; i++) { const a0 = -Math.PI / 2 + i / 5 * Math.PI; this.add(K.S.snow, new T.CylinderGeometry(1.0, 1.0, 0.44, 3, 1, false, Math.PI / 2 + i / 5 * Math.PI + 0.006, Math.PI / 5 - 0.012).rotateX(Math.PI / 2), K.at(cx, 0, cz + R - 0.2 + k * 0.45), this.sCol(K, sn, i + k * 5 + (k % 2) * 2, 1535), 0.6); }
        this.add(K.S.plain, new T.CircleGeometry(0.68, 16, 0, Math.PI), K.at(cx, 0, cz + R + 0.93), [1, 0.62, 0.32, 0.8]);
        K.prism(cx, -0.4, cz, R, 2.6, 14); K.box(K.at(cx, 0.5, cz + R + 0.4), 2.1, 1.0, 1.4); }
      // snowball stacks
      for (const [x, z] of [[3, -4], [4.5, 2]]) for (let k = 0; k < 10; k++) { const lv = k < 6 ? 0 : k < 9 ? 1 : 2, i = lv === 0 ? k : lv === 1 ? k - 6 : 0;
        this.add(K.S.snow, new T.IcosahedronGeometry(0.22, 2), K.at(x + (i % 3) * 0.42 - 0.42 + lv * 0.21, 0.22 + lv * 0.36, z + Math.floor(i / 3) * 0.42 - 0.2 + lv * 0.2, k), sn, 0.3); }
      // a sled and a shovel
      { const F = K.at(-4.5, 0, 3.5, 0.6); for (const sd of [-1, 1]) this.limb(K, 'wood', [[-0.9, 0.04, sd * 0.35], [0.7, 0.04, sd * 0.35], [0.95, 0.15, sd * 0.35], [0.95, 0.4, sd * 0.35]].map(q => new T.Vector3(...q).applyMatrix4(F).applyMatrix4(K.B.clone().invert()).toArray()), 0.03, 0.03, K.H('#8a2a22', 1.1), 6, 10);
        for (let k = 0; k < 6; k++) this.add(K.S.wood, this.rbox(0.22, 0.04, 0.85, 0.01), F.clone().multiply(this.M(-0.75 + k * 0.28, 0.22, 0)), oak, 0.5);
        for (const x of [-0.6, 0.4]) for (const sd of [-1, 1]) this.add(K.S.wood, new T.BoxGeometry(0.05, 0.18, 0.05), F.clone().multiply(this.M(x, 0.12, sd * 0.35)), oak); K.box(F.clone().multiply(this.M(0, 0.12, 0)), 1.9, 0.3, 0.8); }
      { this.bar(K, 'wood', [5.2, 0.2, -1.2], [5.0, 1.5, -1.0], 0.03, oak); this.add(K.S.plain, this.rbox(0.28, 0.36, 0.03, 0.02), K.at(5.22, 0.12, -1.22, 0.4, 0.15, 0), K.H('#6a6e76')); }
      // the snowman: three packed balls, coal eyes and buttons, a carrot, stick arms, a red scarf, a bucket hat
      { const x = 3.2, z = 8.6, ball = (y, r) => this.add(K.S.snow, new T.IcosahedronGeometry(r, 3), K.at(x, y, z, 0, 0, 0, [1, 0.94, 1]), sn, 0.5);
        ball(0.55, 0.9); ball(1.75, 0.62); ball(2.65, 0.42);
        for (const ex of [-0.15, 0.15]) this.add(K.S.plain, new T.IcosahedronGeometry(0.05, 1), K.at(x + ex, 2.75, z + 0.37), K.H('#1e2024'));
        for (let k = 0; k < 3; k++) this.add(K.S.plain, new T.IcosahedronGeometry(0.055, 1), K.at(x, 1.55 + k * 0.22, z + 0.6 - Math.abs(k - 1) * 0.03), K.H('#1e2024'));
        for (let k = 0; k < 5; k++) { const a = -0.6 + k * 0.3; this.add(K.S.plain, new T.IcosahedronGeometry(0.03, 0), K.at(x + Math.sin(a) * 0.3, 2.53 - Math.cos(a * 1.2) * 0.04, z + 0.35), K.H('#1e2024')); }
        this.add(K.S.plain, new T.ConeGeometry(0.065, 0.42, 8).rotateX(Math.PI / 2), K.at(x, 2.65, z + 0.6), K.H('#d8702a', 1.1));
        for (const sd of [-1, 1]) this.limb(K, 'bark', [[x + sd * 0.5, 1.85, z], [x + sd * 0.9, 2.05, z + 0.05], [x + sd * 1.3, 2.4, z + 0.1]], 0.03, 0.015, K.H('#5a3c24', 1.1), 5, 6);
        this.add(K.S.fabric, new T.TorusGeometry(0.4, 0.09, 8, 20).rotateX(Math.PI / 2), K.at(x, 2.25, z), K.H('#a8302a', 1.1), 1);
        this.add(K.S.fabric, this.rbox(0.18, 0.7, 0.06, 0.02), K.at(x + 0.18, 1.95, z + 0.4, 0, 0.3, 0.15), K.H('#a8302a', 1.1), 1);
        this.add(K.S.plain, new T.CylinderGeometry(0.28, 0.33, 0.38, 16), K.at(x, 3.13, z, 0, 0, 0.12), K.H('#6a7078'));
        K.prism(x, 0, z, 0.9, 3.2, 10); }
      K.S.stone = st; K.mortar = null; K.soft = false;
      K.light(-2, 1, 0.5, 7, [1, 0.8, 0.5]);
    },

    // Crashed starship: a long scorched trench ploughed through the ground with soil thrown up both sides; the back
    // half (panelled hull, two engine bells still glowing, swept wings, a tail fin) and the front half tipped nose
    // down with a cracked canopy, both torn open at the break with ribs and loose cables showing and small fires
    // burning; bent panels scattered round; a survivor's camp with a tent, crates, a fire ring and a beacon mast.
    pod(D, K, p) {
      const T = THREE, hullC = K.H('#c4c8cc', 1.12), hullD = K.H('#9098a4', 1.1), acc = K.H('#c8462e', 1.1), dark = K.H('#24262a'), soot = K.H('#3a3430', 1.05), soil = K.H('#6a5640', 1.1), soilD = K.H('#4a3c2e', 1.05);
      // the trench: dark ploughed soil, thrown-up berms, clods
      for (let k = 0; k < 16; k++) { const x = -26 + k * 1.45, w = 2.6 + k * 0.08;
        this.add(K.S.plain, new T.CircleGeometry(1, 14).rotateX(-Math.PI / 2), K.at(x, 0.03 + k * 0.001, (K.r(k, 1300) - 0.5) * 0.3, K.r(k, 1301) * 3, 0, 0, [1.3, 1, w]), k > 11 ? soot : soilD);
        for (const sd of [-1, 1]) { this.rock(K, K.at(x, -0.05, sd * (w + 0.4 + K.r(k, 1302 + sd) * 0.5), K.r(k, 1303) * 6), 1.0 + K.r(k, 1304) * 0.5, 0.35 + k * 0.025, 0.8, this.sCol(K, soil, k, 1305 + sd), k * 2 + sd);
          if (k % 2) this.rock(K, K.at(x + 0.7, 0.05, sd * (w + 1.6 + K.r(k, 1306) * 1.5), K.r(k, 1307) * 6), 0.25, 0.18, 0.22, soilD, k + 40); } }
      for (let k = 0; k < 10; k++) { const a = K.r(k, 1310) * 6.28, d = 6 + K.r(k, 1311) * 5; this.add(K.S.plain, new T.CircleGeometry(1, 12).rotateX(-Math.PI / 2), K.at(Math.cos(a) * d * 0.5, 0.025, Math.sin(a) * d * 0.4, a, 0, 0, [1.2 + K.r(k, 1312), 1, 0.8]), soot); }
      // a hull made of panels: a profile r(t) along local x from x0 to x1, NS rings, 14 sectors, a slightly different
      // shade on every panel, dark seams; a torn end (at x1 if torn > 0) with jagged panels, ribs and loose cables
      const hull = (F, x0, x1, rf, NS, torn, seed) => { const NA = 14;
        for (let i = 0; i < NS; i++) for (let j = 0; j < NA; j++) { const t0 = i / NS, t1 = (i + 1) / NS, last = torn && i === NS - 1, ext = last ? (K.r(j, seed) - 0.3) * 0.6 : 0, t1e = t1 + ext / (x1 - x0);
          const prof = [[rf(t0), x0 + (x1 - x0) * t0], [rf((t0 + t1) / 2) * 1.01, x0 + (x1 - x0) * (t0 + t1) / 2], [rf(Math.min(1, t1e)), x0 + (x1 - x0) * t1e]];
          const g = new T.LatheGeometry(prof.map(([r, y]) => new T.Vector2(Math.max(0.01, r), y)), 3, j / NA * 6.2832, 6.2832 / NA).rotateZ(-Math.PI / 2);
          const ph = (j + 0.5) / NA * 6.2832, side = Math.abs(Math.cos(ph)) < 0.12, bottom = Math.sin(ph) < -0.6;
          this.add(K.S.plain, g, F.clone(), last ? soot : side ? acc : (c => [c[0] * (0.97 + K.r(i * NA + j, seed + 1) * 0.06), c[1] * (0.97 + K.r(i * NA + j, seed + 1) * 0.06), c[2] * (0.97 + K.r(i * NA + j, seed + 1) * 0.06)])(bottom ? hullD : (last || i >= NS - 2) && torn && K.r(j, seed + 3) > 0.5 ? K.H('#8a8a88', 1.1) : hullC), 1); }
        for (let i = 1; i < NS; i++) { const t = i / NS, x = x0 + (x1 - x0) * t; this.add(K.S.plain, new T.TorusGeometry(rf(t) + 0.003, 0.012, 4, 28).rotateY(Math.PI / 2), F.clone().multiply(this.M(x, 0, 0)), K.H('#7a808a')); }
        for (let j = 0; j < NA; j += 7) { const ph = j / NA * 6.2832, pts = []; for (let k = 0; k <= 6; k++) { const t = k / 6 * (torn ? 0.92 : 1), r = rf(t) + 0.01; pts.push(new T.Vector3(x0 + (x1 - x0) * t, Math.sin(ph) * r, Math.cos(ph) * r).applyMatrix4(F).toArray()); }
          this.limb(K, 'plain', pts.map(q => { const v = new T.Vector3(...q).applyMatrix4(K.B.clone().invert()); return v.toArray(); }), 0.012, 0.012, K.H('#7a808a'), 4, 12); }
        if (torn) { const rT = rf(1);
          this.add(K.S.plain, new T.CircleGeometry(rT * 0.97, 20).rotateY(Math.PI / 2 * Math.sign(x1 - x0) * -1), F.clone().multiply(this.M(x1 - Math.sign(x1 - x0) * 0.35, 0, 0)), dark);
          for (const dx of [0.05, 0.25]) this.add(K.S.plain, new T.TorusGeometry(rT * 0.96, 0.06, 5, 24).rotateY(Math.PI / 2), F.clone().multiply(this.M(x1 - Math.sign(x1 - x0) * dx, 0, 0)), hullD);
          for (let c = 0; c < 7; c++) { const a = K.r(c, seed + 5) * 6.28, r = rT * (0.3 + K.r(c, seed + 6) * 0.5), dir = Math.sign(x1 - x0), A = [x1 - dir * 0.3, Math.sin(a) * r, Math.cos(a) * r], L = 0.6 + K.r(c, seed + 7) * 1.0;
            const pts = [A, [A[0] + dir * L * 0.5, A[1] - 0.2, A[2] + 0.1], [A[0] + dir * L * 0.8, A[1] - L * 0.6, A[2] + 0.2], [A[0] + dir * L, A[1] - L * 1.1, A[2] + 0.3]].map(q => new T.Vector3(...q).applyMatrix4(F).applyMatrix4(K.B.clone().invert()).toArray());
            pts[3][1] = Math.max(pts[3][1], 0.05); pts[2][1] = Math.max(pts[2][1], 0.15);
            this.limb(K, 'plain', pts, 0.03, 0.03, K.H(['#c8a43a', '#a83a2a', '#2a5aa8', '#2a2a2a'][c % 4], 1.05), 5, 10); }
          for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28, r = rT * 0.98, dir = Math.sign(x1 - x0); this.add(K.S.plain, new T.BoxGeometry(0.5 + K.r(k, seed + 9) * 0.5, 0.03, 0.4), F.clone().multiply(this.M(x1 + dir * 0.2, Math.sin(a) * r, Math.cos(a) * r, 0, -a, dir * (0.4 + K.r(k, seed + 10) * 0.5))), soot); } } };
      // the back half
      const F1 = K.at(-4.5, 1.6, 0).multiply(this.M(0, 0, 0, 0.12, 0, 0.05)), B1 = (x, y, z, ry = 0, rx = 0, rz = 0) => F1.clone().multiply(this.M(x, y, z, ry, rx, rz));
      hull(F1, -5, 1.2, t => 1.9 + t * 0.2 - Math.pow(1 - t, 6) * 0.25, 6, 1, 1320);
      this.add(K.S.plain, new T.CircleGeometry(1.62, 24).rotateY(-Math.PI / 2), B1(-4.98, 0, 0), hullD);
      for (const sd of [-1, 1]) { const E = B1(-5.0, -0.3, sd * 1.0);
        this.add(K.S.plain, this.lathe([[0.62, 0], [0.7, 0.3], [0.82, 0.9], [0.9, 1.25], [0.85, 1.3], [0.7, 1.0], [0.55, 0.35], [0.5, 0.05]], 24).rotateZ(Math.PI / 2), E.clone(), K.H('#5a5e66', 1.1));
        this.add(K.S.plain, new T.TorusGeometry(0.88, 0.05, 6, 24).rotateY(Math.PI / 2), E.clone().multiply(this.M(-1.27, 0, 0)), K.H('#8a6a4a', 1.05));
        this.add(K.S.plain, new T.CircleGeometry(0.55, 20).rotateY(-Math.PI / 2), E.clone().multiply(this.M(-0.2, 0, 0)), [0.35, 0.85, 1, 0.8]);
        for (let q = 0; q < 8; q++) { const a = q / 8 * 6.28; this.add(K.S.plain, new T.BoxGeometry(0.5, 0.04, 0.12), E.clone().multiply(this.M(-0.55, Math.sin(a) * 0.48, Math.cos(a) * 0.48, 0, -a, 0)), dark); } }
      for (const sd of [-1, 1]) { // a swept wing with a thick root, flaps, a red tip and hazard stripes
        const sh = new T.Shape([[-3.5, 1.3], [0.6, 1.5], [-1.4, 7.4], [-4.3, 7.4]].map(([x, z]) => new T.Vector2(x, z)));
        const g = new T.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.08, bevelSegments: 2 }).rotateX(Math.PI / 2); if (sd < 0) g.scale(1, 1, -1);
        this.add(K.S.plain, g, B1(0, -0.45, 0, 0, 0, 0), hullC, 1);
        for (let k = 0; k < 3; k++) this.add(K.S.plain, new T.BoxGeometry(0.9, 0.06, 1.6), B1(-3.9 + k * 0.05, -0.55, sd * (2.4 + k * 1.7), sd * -0.05), this.sCol(K, hullD, k, 1330));
        for (let k = 0; k < 6; k++) this.add(K.S.plain, new T.BoxGeometry(0.42, 0.25, 0.35), B1(-4.1 + k * 0.45, -0.58, sd * 7.45, 0, 0, 0), k % 2 ? K.H('#e8c03a', 1.1) : dark);
        this.add(K.S.plain, new T.SphereGeometry(0.1, 8, 6), B1(-1.5, -0.55, sd * 7.65), sd > 0 ? [0.3, 1, 0.4, 0.8] : [1, 0.25, 0.2, 0.8]);
        K.box(B1(-2.0, -0.55, sd * 4.4), 3.6, 0.5, 6.2); }
      { const sh = new T.Shape([[-4.6, 1.5], [-1.8, 1.5], [-3.6, 4.6], [-4.9, 4.6]].map(([x, y]) => new T.Vector2(x, y)));
        this.add(K.S.plain, new T.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.06, bevelSegments: 2 }), B1(0, 0, -0.07), hullC, 1);
        this.add(K.S.plain, new T.BoxGeometry(1.35, 0.3, 0.3), B1(-4.25, 4.5, 0), acc); K.box(B1(-3.4, 3.0, 0), 2.6, 3.2, 0.4); }
      K.box(B1(-1.9, 0, 0), 6.4, 3.8, 3.8);
      this.fire(K, K.at(-3.2, 0.1, 2.6), 0.35, 0.9, 10, 1340); this.fire(K, K.at(-2.6, 0.1, -2.2), 0.25, 0.6, 8, 1341);
      // the front half, nose down, cracked canopy
      const F2 = K.at(4.8, 1.0, 1.0).multiply(this.M(0, 0, 0, -0.35, 0, -0.22)), B2 = (x, y, z, ry = 0, rx = 0, rz = 0) => F2.clone().multiply(this.M(x, y, z, ry, rx, rz));
      hull(F2, -1.2, 6.2, t => { const u = 1 - t; return 0.15 + 1.9 * Math.sqrt(Math.max(0, 1 - Math.pow(t, 2.4))) * (0.9 + 0.1 * u); }, 7, 0, 1350);
      // the break at its back end (it faces -x here)
      { const rT = 2.0; this.add(K.S.plain, new T.CircleGeometry(rT * 0.97, 20).rotateY(-Math.PI / 2), B2(-0.85, 0, 0), dark);
        for (const dx of [-1.15, -0.95]) this.add(K.S.plain, new T.TorusGeometry(rT * 0.96, 0.06, 5, 24).rotateY(Math.PI / 2), B2(dx, 0, 0), hullD);
        for (let k = 0; k < 12; k++) { const a = k / 12 * 6.28; this.add(K.S.plain, new T.BoxGeometry(0.4 + K.r(k, 1355) * 0.6, 0.03, 0.45), B2(-1.35, Math.sin(a) * 1.95, Math.cos(a) * 1.95, 0, -a, -(0.3 + K.r(k, 1356) * 0.6)), soot); }
        for (let c = 0; c < 6; c++) { const a = K.r(c, 1357) * 6.28, r = 0.4 + K.r(c, 1358) * 1.0, A = new T.Vector3(-1.0, Math.sin(a) * r, Math.cos(a) * r).applyMatrix4(F2).applyMatrix4(K.B.clone().invert());
          this.limb(K, 'plain', [A.toArray(), [A.x - 0.5, A.y - 0.3, A.z + 0.1], [A.x - 0.8, Math.max(0.15, A.y - 0.9), A.z + 0.3], [A.x - 1.0, 0.05, A.z + 0.4]], 0.03, 0.03, K.H(['#c8a43a', '#a83a2a', '#2a5aa8'][c % 3], 1.05), 5, 10); }
        this.fire(K, K.at(1.9, 0.1, 2.4), 0.3, 0.7, 9, 1359); }
      { const C2 = B2(2.4, 1.3, 0), gl = new T.SphereGeometry(1, 28, 14, 0, 6.2832, 0, Math.PI / 2);
        this.add(K.S.glass, gl, C2.clone().multiply(this.M(0, 0, 0, 0, 0, 0, [1.5, 0.85, 0.95])), [0.35, 0.6, 0.75, 0.35]);
        this.add(K.S.plain, new T.TorusGeometry(1, 0.05, 6, 32).rotateX(Math.PI / 2), C2.clone().multiply(this.M(0, 0.01, 0, 0, 0, 0, [1.5, 1, 0.95])), dark);
        for (const a of [-0.5, 0, 0.5]) this.add(K.S.plain, new T.TorusGeometry(1, 0.035, 4, 24, Math.PI), C2.clone().multiply(this.M(a * 1.2, 0, 0, Math.PI / 2, 0, 0, [1, 0.72, 0.95 * Math.sqrt(1 - a * a * 0.58)])), dark);
        for (let k = 0; k < 9; k++) { const a = K.r(k, 1360) * 3, b = K.r(k, 1361) * 1.2; this.add(K.S.plain, new T.BoxGeometry(0.4 + K.r(k, 1362) * 0.5, 0.015, 0.015), C2.clone().multiply(this.M(Math.cos(a) * 0.5 - 0.3, 0.55 + b * 0.08, Math.sin(a) * 0.5, a, 0, 0.3)), [0.9, 0.95, 1, 1]); }
        this.add(K.S.plain, new T.BoxGeometry(1.4, 0.5, 1.2), C2.clone().multiply(this.M(-0.2, 0.15, 0)), K.H('#3a3e46'));
        for (let k = 0; k < 5; k++) this.add(K.S.plain, new T.BoxGeometry(0.08, 0.06, 0.12), C2.clone().multiply(this.M(0.45, 0.42, -0.4 + k * 0.2)), k % 2 ? [1, 0.6, 0.2, 0.8] : [0.3, 0.9, 1, 0.8]); }
      K.box(B2(2.5, 0, 0), 7.2, 3.4, 3.4);
      // bent panels and bits thrown round
      for (let k = 0; k < 14; k++) { const a = K.r(k, 1370) * 6.28, d = 6.5 + K.r(k, 1371) * 7; const x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.hypot(x - 6, z - 12) < 2.5 || Math.hypot(x - 6, z - 9) < 3) continue;
        const g = new T.BoxGeometry(0.8 + K.r(k, 1372) * 1.0, 0.04, 0.6 + K.r(k, 1373) * 0.6, 6, 1, 1), ps = g.attributes.position; for (let i = 0; i < ps.count; i++) ps.setY(i, ps.getY(i) + Math.sin(ps.getX(i) * 2.5 + k) * 0.12); g.computeVertexNormals();
        this.add(K.S.plain, g, K.at(x, 0.02, z, a, (K.r(k, 1374) - 0.5) * 0.2, (K.r(k, 1375) - 0.5) * 0.5), k % 4 ? this.sCol(K, hullC, k, 1376) : k % 8 ? acc : soot); }
      // the camp: a ridge tent with poles and guy ropes, a sleeping roll, crates, a fire ring, the beacon mast
      { const TF = K.at(6, 0, 9, -0.5), at = (x, y, z, ry = 0, rx = 0, rz = 0) => TF.clone().multiply(this.M(x, y, z, ry, rx, rz)), orng = K.H('#d8702a', 1.1);
        for (const sd of [-1, 1]) { const g = new T.PlaneGeometry(3.0, 2.2, 6, 4), ps = g.attributes.position; for (let i = 0; i < ps.count; i++) ps.setZ(i, Math.sin((ps.getY(i) / 2.2 + 0.5) * Math.PI) * 0.06 + Math.sin(ps.getX(i) * 3) * 0.015); g.computeVertexNormals();
          this.add(K.S.fabric, g, at(0, 0.9, sd * 0.6, 0, sd * -0.95, 0), orng, 1); }
        for (const sx of [-1.45, 1.45]) { const sh = new T.Shape([new T.Vector2(-1.22, 0), new T.Vector2(1.22, 0), new T.Vector2(0, 1.78)]); this.add(K.S.fabric, new T.ShapeGeometry(sh), at(sx, 0, 0, sx > 0 ? Math.PI / 2 : -Math.PI / 2), sx > 0 ? K.H('#b85a1e', 1.1) : K.H('#2a1e16'), 1);
          { const c = Math.cos(-0.5), sn = Math.sin(-0.5), px = 6 + c * sx * 1.05, pz = 9 - sn * sx * 1.05; this.bar(K, 'plain', [px, 0, pz], [px, 1.85, pz], 0.025, K.H('#8a8f98')); }
          this.limb(K, 'plain', [at(sx, 1.8, 0).elements.slice(12, 15), at(sx * 1.6, 0.9, 0).elements.slice(12, 15), at(sx * 2.2, 0.02, 0).elements.slice(12, 15)].map(q => new T.Vector3(...q).applyMatrix4(K.B.clone().invert()).toArray()), 0.01, 0.01, K.H('#d8d0b8'), 3, 6); }
        for (const sd of [-1, 1]) for (const x of [-1, 1]) { const A = at(x, 1.0, sd * 0.65).elements, Bp = at(x * 1.1, 0.02, sd * 1.9).elements; this.limb(K, 'plain', [[A[12], A[13], A[14]], [Bp[12], Bp[13], Bp[14]]].map(q => new T.Vector3(...q).applyMatrix4(K.B.clone().invert()).toArray()), 0.008, 0.008, K.H('#d8d0b8'), 3, 2); }
        this.add(K.S.fabric, new T.CylinderGeometry(0.22, 0.22, 1.6, 12).rotateZ(Math.PI / 2), at(0.1, 0.22, 2.0, 0.3), K.H('#3a5a3a', 1.1), 1);
        K.box(at(0, 0.9, 0), 3.0, 1.8, 2.4); }
      for (const [x, z, r, s] of [[3.4, 10.5, 0.2, 1], [3.9, 11.4, 0.6, 0.8], [2.9, 11.2, 1.1, 0.7]]) { const F = K.at(x, s / 2, z, r);
        this.add(K.S.wood, this.rbox(s, s, s, 0.03), F.clone(), K.H('#8a6a44', 1.1), 0.6);
        for (const y of [-0.3, 0, 0.3]) for (const sd of [-1, 1]) this.add(K.S.wood, new T.BoxGeometry(s * 1.02, s * 0.06, 0.03), F.clone().multiply(this.M(0, y * s, sd * s * 0.5)), K.H('#6a4a2e', 1.1), 0.6);
        for (const sd of [-1, 1]) this.add(K.S.plain, new T.BoxGeometry(s * 1.03, s * 1.03, 0.05), F.clone().multiply(this.M(sd * s * 0.44, 0, 0, 0, 0, 0)).multiply(this.M(0, 0, 0, 0, 0, 0, [0.08, 1, 1.02])), K.H('#5a5e66'));
        K.box(F, s, s, s); }
      { const fx = 4.2, fz = 7.2; for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28; this.rock(K, K.at(fx + Math.cos(a) * 0.55, 0.05, fz + Math.sin(a) * 0.55, a), 0.16, 0.12, 0.14, K.H('#7a7670'), k + 70); }
        for (let k = 0; k < 4; k++) this.bar(K, 'bark', [fx + Math.cos(k * 1.6) * 0.4, 0.06, fz + Math.sin(k * 1.6) * 0.4], [fx - Math.cos(k * 1.6) * 0.15, 0.25, fz - Math.sin(k * 1.6) * 0.15], 0.05, K.H('#6a4a32', 1.1));
        this.fire(K, K.at(fx, 0.08, fz), 0.25, 0.55, 8, 1380); K.light(fx, 0.8, fz, 6, [1, 0.6, 0.3]); }
      { const bx = 9, bz = 6; this.bar(K, 'plain', [bx, 0, bz], [bx, 3.2, bz], 0.07, K.H('#6a6e76'));
        for (let k = 0; k < 3; k++) { const a = k * 2.1; this.bar(K, 'plain', [bx, 1.6, bz], [bx + Math.cos(a) * 1.2, 0, bz + Math.sin(a) * 1.2], 0.04, K.H('#5a5e66')); this.bar(K, 'plain', [bx, 3.0, bz], [bx + Math.cos(a + 1) * 1.6, 0, bz + Math.sin(a + 1) * 1.6], 0.006, K.H('#c8c0a8'), 3); }
        this.add(K.S.plain, new T.BoxGeometry(0.5, 0.35, 0.3), K.at(bx, 1.1, bz + 0.12), K.H('#e8c03a', 1.1)); this.add(K.S.plain, new T.BoxGeometry(0.1, 0.06, 0.02), K.at(bx - 0.1, 1.15, bz + 0.28), [0.3, 1, 0.4, 0.8]);
        this.add(K.S.plain, new T.CylinderGeometry(0.16, 0.16, 0.08, 12), K.at(bx, 3.24, bz), K.H('#3a3e46')); this.add(K.S.glass, new T.SphereGeometry(0.18, 12, 8, 0, 6.2832, 0, Math.PI / 2), K.at(bx, 3.28, bz), [1, 0.3, 0.3, 0.4]);
        this.add(K.S.plain, new T.SphereGeometry(0.1, 10, 6), K.at(bx, 3.33, bz), [1, 0.2, 0.25, 0.8]); K.prism(bx, 0, bz, 0.12, 3.3, 6); }
      K.light(-9, 1.2, 0, 8, [0.4, 0.9, 1]); K.light(9, 3.4, 6, 8, [1, 0.3, 0.3]); K.light(-2.8, 1, 2.4, 6, [1, 0.55, 0.25]);
    },

    // Sun temple: a great sandstone platform of laid blocks with a moulded edge and a wide stair, a hall with a carved
    // frieze, latticed windows and tall carved doors under a pointed arch, an arcaded porch of slender columns, a drum
    // with little arched windows under a ribbed dome, four minarets with balconies and gilded caps, a reflecting pool
    // in a tiled surround, date palms, braziers.
    pyramid(D, K, p) {
      const T = THREE, sa = K.H('#e2c48a', 1.18), sd = K.H('#c8a46e', 1.15), cream = K.H('#f0dcae', 1.18), gold = K.H('#d8a83a', 1.15), teal = K.H('#2a8a8a', 1.1), oak = K.H('#7a4a2a', 1.1), iron = K.H('#2f3440');
      // the platform: walls of blocks, a moulded lip, paving of big slabs
      for (const [x0, z0, x1, z1, k] of [[-12.6, 12.6, 12.6, 12.6, 1], [12.6, 12.6, 12.6, -12.6, 2], [12.6, -12.6, -12.6, -12.6, 3], [-12.6, -12.6, -12.6, 12.6, 4]])
        this.wall(K, x0, z0, x1, z1, 0.8, t => 0.95, sd, { seed: 1200 + k, whole: true, mortar: '#8a7650' });
      this.add(K.S.stone, new T.BoxGeometry(25, 2.2, 25), K.at(0, 0, 0), K.H('#a08a60'), 1); K.box(K.at(0, 0, 0), 26, 2.4, 26);
      for (let sd2 = 0; sd2 < 4; sd2++) { const a = sd2 * Math.PI / 2; this.add(K.S.stone, this.rbox(26.4, 0.28, 0.5, 0.06), K.at(Math.sin(a) * 13.0, 1.06, Math.cos(a) * 13.0, a), cream, 1); }
      for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const x = -12 + (i + 0.5) * 24 / 9, z = -12 + (j + 0.5) * 24 / 9; if (Math.abs(x) < 6.6 && Math.abs(z) < 6.6) continue;
        this.add(K.S.stone, this.rbox(24 / 9 - 0.05, 0.1, 24 / 9 - 0.05, 0.02), K.at(x, 1.17, z), this.sCol(K, (i + j) % 2 ? sa : cream, i * 9 + j, 1210), 1); }
      // the stair: wide steps with cheek walls (and a slope under them for rolling)
      for (let k = 0; k < 5; k++) this.add(K.S.stone, this.rbox(8, 0.24, 0.62, 0.03), K.at(0, 1.08 - k * 0.24 - 0.12, 13.3 + k * 0.6), this.sCol(K, cream, k, 1220), 1);
      for (const sx of [-4.3, 4.3]) { this.add(K.S.stone, this.rbox(0.6, 1.3, 3.4, 0.04), K.at(sx, 0.55, 14.6), sd, 1); K.box(K.at(sx, 0.55, 14.6), 0.6, 1.3, 3.4); this.add(K.S.plain, new T.SphereGeometry(0.28, 12, 8), K.at(sx, 1.45, 13.1), gold); }
      K.quad([-4, 1.2, 13], [4, 1.2, 13], [4, -0.1, 16.2], [-4, -0.1, 16.2]);
      // the hall: block walls, pilasters, a carved frieze and a cornice
      for (const [x0, z0, x1, z1, k] of [[-6.1, 6.1, 6.1, 6.1, 1], [6.1, 6.1, 6.1, -6.1, 2], [6.1, -6.1, -6.1, -6.1, 3], [-6.1, -6.1, -6.1, 6.1, 4]])
        this.wall(K, x0, z0, x1, z1, 0.8, t => 7.4 - 1.2, cream, { seed: 1230 + k, whole: true, mortar: '#a89070', gap: k === 1 ? (t => Math.abs(t - 0.5) < 0.12) : null });
      K.box(K.at(0, 4.3, 0), 13, 6.4, 13);
      for (let sd2 = 0; sd2 < 4; sd2++) { const a = sd2 * Math.PI / 2, at = (x, y, z, ry = 0) => K.at(0, 0, 0, a).multiply(this.M(x, y, z, ry));
        for (const x of [-6.2, -2.1, 2.1, 6.2]) this.add(K.S.stone, this.rbox(0.7, 5.0, 0.3, 0.03), at(x, 3.7, 6.55), sa, 1);
        this.add(K.S.stone, this.rbox(13.6, 0.9, 0.3, 0.03), at(0, 6.65, 6.55), sa, 1);
        for (let q = 0; q < 26; q++) { const x = -6.25 + (q + 0.5) * 12.5 / 26; this.add(K.S.plain, new T.BoxGeometry(0.3, 0.3, 0.04), at(x, 6.65, 6.72, 0).multiply(this.M(0, 0, 0, 0, 0, Math.PI / 4)), q % 2 ? teal : gold); }
        this.add(K.S.stone, this.rbox(14.2, 0.3, 0.9, 0.04), at(0, 7.25, 6.3), cream, 1); this.add(K.S.stone, this.rbox(13.9, 0.16, 0.6, 0.03), at(0, 7.02, 6.35), sd, 1);
        if (sd2 !== 0) for (const x of [-4.1, 4.1]) { const F = at(x, 3.8, 6.42); // a latticed window under a pointed arch
          const sh = new T.Shape(this.ptArch(null, 0.8, 0, 1.0).map(([a, b]) => new T.Vector2(a, b))); sh.lineTo(0.8, -1.6); sh.lineTo(-0.8, -1.6);
          this.add(K.S.plain, new T.ShapeGeometry(sh), F.clone().multiply(this.M(0, 0, 0.01)), K.H('#2a2016'));
          for (let q = -3; q <= 3; q++) for (const sg of [-1, 1]) this.add(K.S.wood, this.rbox(0.05, 2.9, 0.04, 0.005), F.clone().multiply(this.M(q * 0.26, -0.2, 0.05, 0, 0, sg * 0.785)), oak, 0.4);
          const o = new T.Shape(this.ptArch(null, 1.0, 0, 1.2).map(([a, b]) => new T.Vector2(a, b))); o.lineTo(1.0, -1.8); o.lineTo(-1.0, -1.8); const hole = new T.Path(this.ptArch(null, 0.8, 0, 1.0).map(([a, b]) => new T.Vector2(a, b))); hole.lineTo(0.8, -1.6); hole.lineTo(-0.8, -1.6); o.holes.push(hole);
          this.add(K.S.stone, new T.ExtrudeGeometry(o, { depth: 0.14, bevelEnabled: false }), F.clone().multiply(this.M(0, 0, -0.02)), sa, 1); } }
      // the doors: a pointed arch frame, carved oak leaves with brass studs, a lamp over them
      { const F = K.at(0, 1.25, 6.5), sh = new T.Shape(this.ptArch(null, 1.45, 3.0, 1.8).map(([a, b]) => new T.Vector2(a, b))); sh.lineTo(1.45, 0); sh.lineTo(-1.45, 0);
        const o = new T.Shape(this.ptArch(null, 1.95, 3.0, 2.3).map(([a, b]) => new T.Vector2(a, b))); o.lineTo(1.95, 0); o.lineTo(-1.95, 0); o.holes.push(new T.Path(sh.getPoints()));
        this.add(K.S.stone, new T.ExtrudeGeometry(o, { depth: 0.35, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1 }), F.clone().multiply(this.M(0, 0, -0.15)), sa, 1);
        this.add(K.S.plain, new T.ShapeGeometry(sh), F.clone().multiply(this.M(0, 0, -0.3)), K.H('#1a140e'));
        for (const sx of [-1, 1]) { const dsh = new T.Shape(); dsh.moveTo(0, 0); dsh.lineTo(sx * 1.4, 0); dsh.lineTo(sx * 1.4, 3.0); dsh.lineTo(0, 4.6); dsh.lineTo(0, 0);
          this.add(K.S.wood, new T.ExtrudeGeometry(dsh, { depth: 0.1, bevelEnabled: false }), F.clone().multiply(this.M(0, 0, -0.1)), oak, 0.5);
          for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) this.add(K.S.wood, this.rbox(0.5, 0.6, 0.06, 0.02), F.clone().multiply(this.M(sx * (0.36 + c * 0.66), 0.5 + r * 0.72, 0.02)), K.H('#6a3e22', 1.1), 0.5);
          for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) this.add(K.S.plain, new T.SphereGeometry(0.035, 6, 4), F.clone().multiply(this.M(sx * (0.12 + c * 0.6), 0.2 + r * 0.55, 0.04)), gold); }
        this.add(K.S.plain, new T.SphereGeometry(0.2, 12, 8), F.clone().multiply(this.M(0, 5.3, 0.4)), [1, 0.85, 0.5, 0.8]); }
      // the arcade porch: slender columns, pointed arches cut through a panel, a flat roof with a cornice, a tiled floor
      { const xs = [-6.5, -3.9, -1.3, 1.3, 3.9, 6.5];
        for (const x of xs) { this.add(K.S.stone, this.lathe([[0.42, 0], [0.42, 0.2], [0.3, 0.3], [0.26, 0.5], [0.24, 3.2], [0.3, 3.3], [0.44, 3.55], [0.44, 3.7], [0.01, 3.7]], 16), K.at(x, 1.25, 8.2), cream, 'own'); K.prism(x, 1.2, 8.2, 0.35, 3.8, 8); }
        const o = new T.Shape(); o.moveTo(-6.95, 0); o.lineTo(6.95, 0); o.lineTo(6.95, 1.8); o.lineTo(-6.95, 1.8); o.lineTo(-6.95, 0);
        for (let k = 0; k < 5; k++) { const cx = (xs[k] + xs[k + 1]) / 2, pts = this.ptArch(null, 1.0, -0.4, 1.3).map(([a, b]) => new T.Vector2(a + cx, b)); const h = new T.Path(pts); h.lineTo(cx + 1.0, -0.01); h.lineTo(cx - 1.0, -0.01); o.holes.push(h); }
        this.add(K.S.stone, new T.ExtrudeGeometry(o, { depth: 0.9, bevelEnabled: false, curveSegments: 6 }), K.at(0, 4.95, 7.75), sa, 1);
        this.add(K.S.stone, this.rbox(14.2, 0.35, 1.6, 0.04), K.at(0, 6.9, 8.25), cream, 1); this.add(K.S.stone, this.rbox(14.0, 0.18, 1.3, 0.03), K.at(0, 6.65, 8.25), sd, 1);
        for (let q = 0; q < 28; q++) this.add(K.S.plain, new T.BoxGeometry(0.22, 0.22, 0.04), K.at(-6.75 + (q + 0.5) * 13.5 / 28, 6.2, 8.67, 0, 0, Math.PI / 4), q % 2 ? teal : gold);
        K.box(K.at(0, 5.95, 8.2), 14, 1.9, 1.2);
        for (let i = 0; i < 18; i++) for (let j = 0; j < 4; j++) this.add(K.S.stone, this.rbox(0.72, 0.06, 0.55, 0.01), K.at(-6.4 + i * 0.75, 1.26, 6.85 + j * 0.57), (i + j) % 2 ? cream : K.H('#b89a68', 1.15), 1); }
      // the drum and the ribbed dome
      { this.add(K.S.stone, new T.CylinderGeometry(6.6, 6.8, 0.7, 48), K.at(0, 7.75, 0), sa, 1); this.add(K.S.stone, new T.CylinderGeometry(6.0, 6.0, 1.6, 48), K.at(0, 8.8, 0), cream, 1);
        for (let k = 0; k < 16; k++) { const a = k / 16 * 6.2832; this.add(K.S.plain, new T.ShapeGeometry(new T.Shape(this.ptArch(null, 0.25, 0, 0.35).map(([x, y]) => new T.Vector2(x, y)).concat([new T.Vector2(0.25, -0.6), new T.Vector2(-0.25, -0.6)]))), K.at(Math.sin(a) * 6.02, 8.9, Math.cos(a) * 6.02, a), K.H('#2a2016')); }
        this.add(K.S.stone, new T.CylinderGeometry(6.3, 6.3, 0.25, 48), K.at(0, 9.7, 0), sd, 1);
        const prof = [[6.0, 0], [5.95, 1.4], [5.5, 2.9], [4.6, 4.3], [3.3, 5.4], [1.7, 6.1], [0.01, 6.35]]; this.add(K.S.stone, this.lathe(prof, 64), K.at(0, 9.8, 0), cream, 1.5);
        for (let k = 0; k < 16; k++) { const a = k / 16 * 6.2832, pts = prof.map(([r, y]) => [Math.sin(a) * (r + 0.05), 9.8 + y + 0.03, Math.cos(a) * (r + 0.05)]); this.limb(K, 'plain', pts, 0.08, 0.05, gold, 5, 14); }
        this.add(K.S.plain, new T.TorusGeometry(5.82, 0.12, 6, 64).rotateX(Math.PI / 2), K.at(0, 11.2, 0), gold);
        this.add(K.S.plain, this.lathe([[0.5, 0], [0.55, 0.3], [0.3, 0.5], [0.45, 0.9], [0.2, 1.3], [0.12, 1.8], [0.25, 2.0], [0.05, 2.5], [0.01, 2.8]], 20), K.at(0, 16.1, 0), gold, 'own');
        K.prism(0, 7.4, 0, 6.6, 3.0, 16); K.prism(0, 10.4, 0, 5.2, 3.5, 16); K.prism(0, 13.9, 0, 3.4, 2.2, 12); }
      // the minarets
      for (const [x, z] of [[-11, -11], [11, -11], [-11, 11], [11, 11]]) { const M2 = K.sub(x, 1.2, z);
        for (let c = 0, y = 0; y < 8.8; c++, y += 0.55) { const r = 1.2 - y / 13 * 0.3, n = 10; for (let i = 0; i < n; i++) { const a0 = (i + (c % 2) * 0.5) / n * 6.2832; this.add(M2.S.stone, new T.CylinderGeometry(r - 0.015, r, 0.53, 3, 1, false, a0 + 0.01, 6.2832 / n - 0.02), M2.at(0, y + 0.275, 0), this.sCol(M2, cream, i + c * 10, 1250), 1); } }
        this.add(M2.S.plain, new T.CylinderGeometry(0.98, 1.17, 8.8, 20), M2.at(0, 4.4, 0), K.H('#a08a60'));
        for (const y of [3.0, 6.0]) { this.add(M2.S.stone, new T.CylinderGeometry(1.15, 1.15, 0.3, 24), M2.at(0, y, 0), sa, 1); for (let q = 0; q < 16; q++) { const a = q / 16 * 6.2832; this.add(M2.S.plain, new T.BoxGeometry(0.18, 0.18, 0.04), M2.at(Math.sin(a) * 1.16, y + 0.35, Math.cos(a) * 1.16, a).multiply(this.M(0, 0, 0, 0, 0, Math.PI / 4)), q % 2 ? teal : gold); } }
        for (let q = 0; q < 12; q++) { const a = q / 12 * 6.2832; this.add(M2.S.stone, this.rbox(0.22, 0.5, 0.6, 0.03), M2.at(Math.sin(a) * 1.15, 8.55, Math.cos(a) * 1.15, a), sd, 1); }
        this.add(M2.S.stone, new T.CylinderGeometry(1.7, 1.6, 0.3, 24), M2.at(0, 8.95, 0), sa, 1);
        for (let q = 0; q < 20; q++) { const a = q / 20 * 6.2832; this.add(M2.S.stone, this.lathe([[0.07, 0], [0.1, 0.1], [0.06, 0.3], [0.1, 0.5], [0.08, 0.6]], 8), M2.at(Math.sin(a) * 1.55, 9.1, Math.cos(a) * 1.55), cream, 'own'); }
        this.add(M2.S.stone, new T.TorusGeometry(1.55, 0.08, 6, 32).rotateX(Math.PI / 2), M2.at(0, 9.72, 0), sa, 1);
        this.add(M2.S.stone, new T.CylinderGeometry(0.75, 0.85, 2.0, 16), M2.at(0, 10.1, 0), cream, 1);
        for (let q = 0; q < 6; q++) { const a = q / 6 * 6.2832; this.add(M2.S.plain, new T.ShapeGeometry(new T.Shape(this.ptArch(null, 0.18, 0, 0.25).map(([a2, b]) => new T.Vector2(a2, b)).concat([new T.Vector2(0.18, -0.55), new T.Vector2(-0.18, -0.55)]))), M2.at(Math.sin(a) * 0.8, 10.3, Math.cos(a) * 0.8, a), K.H('#2a2016')); }
        this.add(M2.S.stone, new T.CylinderGeometry(0.95, 0.95, 0.18, 20), M2.at(0, 11.15, 0), sa, 1);
        this.add(M2.S.plain, this.lathe([[0.85, 0], [1.05, 0.4], [1.0, 0.8], [0.6, 1.25], [0.2, 1.6], [0.06, 1.9], [0.12, 2.0], [0.02, 2.4], [0.01, 2.5]], 24), M2.at(0, 11.24, 0), gold, 'own');
        M2.prism(0, -0.2, 0, 1.2, 13.4, 10); M2.prism(0, 8.8, 0, 1.7, 0.4, 12); }
      // the reflecting pool in a tiled surround
      { for (const [x, z, w, d] of [[0, 9.55, 7.2, 0.3], [0, 12.45, 7.2, 0.3], [-3.55, 11, 0.3, 3.2], [3.55, 11, 0.3, 3.2]]) { this.add(K.S.stone, this.rbox(w, 0.42, d, 0.03), K.at(x, 1.35, z), cream, 1); K.box(K.at(x, 1.35, z), w, 0.5, d); }
        for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) this.add(K.S.plain, new T.BoxGeometry(0.55, 0.02, 0.52), K.at(-3.1 + i * 0.565, 1.22, 9.85 + j * 0.57), (i + j) % 2 ? teal : K.H('#e8e0cc', 1.1));
        this.add(K.S.glass, new T.BoxGeometry(6.8, 0.02, 2.6), K.at(0, 1.45, 11), [0.3, 0.55, 0.6, 0.45]);
        K.quad([-3.4, 1.25, 9.7], [-3.4, 1.25, 12.3], [3.4, 1.25, 12.3], [3.4, 1.25, 9.7]); }
      // palms and braziers
      this.palm(K, -5, 10.5, 6, 0.8, 1260); this.palm(K, 5, 11.5, 5.5, -0.7, 1270); this.palm(K, -9, 3, 6.5, 0.5, 1280);
      for (const sx of [-4.5, 4.5]) { const F = K.at(sx, 1.2, 12.9); this.add(K.S.stone, this.lathe([[0.3, 0], [0.22, 0.2], [0.15, 0.9], [0.3, 1.1], [0.45, 1.35], [0.4, 1.45], [0.01, 1.3]], 16), F.clone(), sa, 'own');
        this.fire(K, F.clone().multiply(this.M(0, 1.35, 0)), 0.28, 0.6, 10, 1290 + sx); K.prism(sx, 1.2, 12.9, 0.4, 1.5, 8); }
      K.light(0, 15, 0, 12, [1, 0.8, 0.3]); K.light(0, 3, 9, 9, [1, 0.7, 0.3]);
    },

    // Treehouse village: a huge banyan with a fluted, buttressed trunk, six great limbs, prop roots dropping to the
    // ground and hanging aerial roots, a dense canopy of leaves; a plank ramp spiralling round the trunk to a deck, rope
    // bridges up to two round treehouses (plank walls, shingled cones, doors and windows, railed decks on posts), lanterns.
    bigtree(D, K, p) {
      const T = THREE, bark = K.H('#a8988a', 1.25), barkD = K.H('#857868', 1.2), oak = K.H('#7a5232', 1.12), oakD = K.H('#5a3c24', 1.12), iron = K.H('#2f3440'), rope = K.H('#c8b088', 1.05);
      // the trunk: fluted, flaring into buttress roots at the foot
      { const g = new T.CylinderGeometry(1, 1, 17, 48, 34, true), ps = g.attributes.position, uv = g.attributes.uv;
        for (let i = 0; i < ps.count; i++) { const x = ps.getX(i), z = ps.getZ(i), y = ps.getY(i) + 7.0, a = Math.atan2(z, x), t = (y + 1.5) / 17;
          let r = 3.0 + 1.6 * Math.max(0, 1 - (y + 1) / 3.5) ** 2 + 0.6 * Math.max(0, (y - 11.5) / 4) ** 1.5;
          r *= 1 + 0.12 * Math.sin(a * 7 + y * 0.25) + (0.35 * Math.max(0, Math.sin(a * 5 + 0.7)) ** 3) * Math.max(0, 1 - (y + 1) / 4);
          ps.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r); uv.setXY(i, uv.getX(i) * 12, t * 6); }
        g.computeVertexNormals(); this.add(K.S.bark, g, K.at(0, 0, 0), bark, 'own'); K.prism(0, -1, 0, 3.1, 16.5, 16);
        this.add(K.S.bark, new T.CircleGeometry(3.6, 24).rotateX(-Math.PI / 2), K.at(0, 15.45, 0), barkD, 1); }
      // the limbs, their prop roots and hanging roots, and the canopy
      for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.2, c = Math.cos(a), sn = Math.sin(a), bx = c * 11, bz = sn * 11;
        this.limb(K, 'bark', [[c * 2.2, 12.5, sn * 2.2], [c * 4.5, 15.2, sn * 4.5], [c * 7.5, 16.6, sn * 7.5], [bx, 17.2, bz], [c * 13.5, 17.6, sn * 13.5]], 1.25, 0.3, bark, 12);
        this.limb(K, 'bark', [[c * 6.5, 16.2, sn * 6.5], [c * 7.5 + sn * 2.5, 17.8, sn * 7.5 - c * 2.5], [c * 8 + sn * 4.5, 18.6, sn * 8 - c * 4.5]], 0.45, 0.15, bark, 8);
        if (k % 2 === 0) this.limb(K, 'bark', [[bx * 0.8, 17.0, bz * 0.8], [bx * 0.8 + 0.2, 9, bz * 0.8], [bx * 0.8, 1.5, bz * 0.8], [bx * 0.8, -0.6, bz * 0.8]], 0.32, 0.55, barkD, 9);
        for (let q = 0; q < 5; q++) { const t = 0.45 + q * 0.12, x = c * 11 * t + (K.r(q, k + 1000) - 0.5) * 1.5, z = sn * 11 * t + (K.r(q, k + 1001) - 0.5) * 1.5, L = 3 + K.r(q, k + 1002) * 6;
          this.limb(K, 'bark', [[x, 16.4, z], [x + 0.1, 16.4 - L / 2, z + 0.05], [x, 16.4 - L, z]], 0.06, 0.03, K.H('#8a7a5a', 1.1), 5, 6); }
        this.canopy(K, [bx, 18.6, bz], [5.6, 2.6, 5.6], 950, 1010 + k * 10); }
      this.canopy(K, [0, 19.8, 0], [8.2, 3.4, 8.2], 1600, 1080);
      // the ramp spiralling up the trunk to the first deck (radial planks on joists, rails both sides, posts)
      const r0 = 3.6, r1 = 5.6, top = 7.35, N = 28, turn = 2 * Math.PI;
      for (let k = 0; k < N; k++) { const a0 = k / N * turn, a1 = (k + 1) / N * turn, y0 = k / N * top, y1 = (k + 1) / N * top, P = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
        K.quad(P(a0, r0, y0), P(a0, r1, y0), P(a1, r1, y1), P(a1, r0, y1)); K.quad(P(a0, r1, y0), P(a0, r1, y0 + 1.0), P(a1, r1, y1 + 1.0), P(a1, r1, y1)); K.quad(P(a0, r0, y0), P(a1, r0, y1), P(a1, r0, y1 + 1.0), P(a0, r0, y0 + 1.0));
        for (let q = 0; q < 3; q++) { const am = a0 + (a1 - a0) * (q + 0.5) / 3, ym = y0 + (y1 - y0) * (q + 0.5) / 3; this.add(K.S.wood, this.rbox(r1 - r0 + 0.1, 0.06, 0.32, 0.01), K.at(Math.cos(am) * (r0 + r1) / 2, ym - 0.03, Math.sin(am) * (r0 + r1) / 2, Math.PI / 2 - am, 0, 0).multiply(this.M(0, 0, 0, Math.PI / 2, Math.atan2(top / N, (a1 - a0) * (r0 + r1) / 2) * 0, 0)), this.vary(oak, K.r(k * 3 + q, 1100), 0.1), 0.5); }
        for (const r of [r0 + 0.05, r1 - 0.05]) { this.bar(K, 'wood', P(a0, r, y0 + 0.95), P(a1, r, y1 + 0.95), 0.05, oak, 6); this.bar(K, 'wood', P(a0, r, y0 - 0.1), P(a0, r, y0 + 1.0), 0.05, oakD, 6); }
        if (k % 3 === 0) this.bar(K, 'wood', P(a0, r1 - 0.2, -0.5), P(a0, r1 - 0.2, y0 - 0.1), 0.1, oakD, 7); }
      // the first deck (a hatch left open where the ramp comes up), its rail, and lanterns
      { const aH = 1.5 * Math.PI; for (let k = 0; k < 40; k++) { const a0 = k / 40 * 6.2832, a1 = (k + 1) / 40 * 6.2832, am = (a0 + a1) / 2, ri = am > aH ? 0.5 + 5.0 : 3.0; if (am > aH) continue;
          this.add(K.S.wood, this.rbox(r1 + 0.1 - ri, 0.08, 0.86, 0.01), K.at(Math.cos(am) * (ri + r1) / 2, top - 0.04, Math.sin(am) * (ri + r1) / 2, -am), this.vary(oak, K.r(k, 1110), 0.1), 0.5);
          const P = (a, r) => [Math.cos(a) * r, top, Math.sin(a) * r]; K.quad(P(a0, ri), P(a1, ri), P(a1, r1), P(a0, r1));
          if (!(am < 0.5 || Math.abs(am - 3.9) < 0.35)) { this.bar(K, 'wood', [Math.cos(a0) * r1, top, Math.sin(a0) * r1], [Math.cos(a0) * r1, top + 1, Math.sin(a0) * r1], 0.05, oakD, 6); this.bar(K, 'wood', [Math.cos(a0) * r1, top + 1, Math.sin(a0) * r1], [Math.cos(a1) * r1, top + 1, Math.sin(a1) * r1], 0.045, oak, 6);
            K.quad([Math.cos(a0) * r1, top, Math.sin(a0) * r1], [Math.cos(a1) * r1, top, Math.sin(a1) * r1], [Math.cos(a1) * r1, top + 1.05, Math.sin(a1) * r1], [Math.cos(a0) * r1, top + 1.05, Math.sin(a0) * r1]); } }
        for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * aH; this.bar(K, 'wood', [Math.cos(a) * 3.1, top - 1.8, Math.sin(a) * 3.1], [Math.cos(a) * r1, top - 0.1, Math.sin(a) * r1], 0.09, oakD, 6); } }
      // the treehouses
      const pod = (x, y, z, r, roof, seed, openA) => {
        const Q = K.sub(x, y, z), R = r + 1.2;
        for (let k = 0; k < 28; k++) { const a = (k + 0.5) / 28 * 6.2832; this.add(Q.S.wood, this.rbox(R - 0.3, 0.07, 2 * R * Math.sin(Math.PI / 28) + 0.02, 0.01), Q.at(Math.cos(a) * (R + 0.3) / 2, 0.32, Math.sin(a) * (R + 0.3) / 2, -a), this.vary(oak, K.r(k, seed), 0.1), 0.5); }
        this.add(Q.S.wood, new T.CylinderGeometry(R, R, 0.25, 28, 1, true), Q.at(0, 0.18, 0), oakD, 0.5); Q.prism(0, 0, 0, R, 0.36, 16);
        for (let k = 0; k < 4; k++) { const a = k / 4 * 6.2832 + 0.4; this.bar(Q, 'wood', [Math.cos(a) * (R - 0.5), -0.1, Math.sin(a) * (R - 0.5)], [Math.cos(a) * 0.6, -2.4, Math.sin(a) * 0.6], 0.1, oakD, 6); }
        this.bar(Q, 'wood', [0, 0.1, 0], [0, -y - 0.5, 0], 0.32, oakD, 10);
        const nb = Math.round(6.2832 * r / 0.24); for (let k = 0; k < nb; k++) { const a = (k + 0.5) / nb * 6.2832; let d = a - openA; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832;
          if (Math.abs(d + Math.PI) < 0.0 ) continue; this.add(Q.S.wood, this.rbox(0.23, 2.6, 0.06, 0.008), Q.at(Math.cos(a) * r, 0.35 + 1.3, Math.sin(a) * r, Math.PI / 2 - a), this.vary(K.H('#a07a52', 1.12), K.r(k, seed + 1), 0.1), 0.5); }
        this.add(Q.S.plain, new T.CylinderGeometry(r - 0.06, r - 0.06, 2.6, 24), Q.at(0, 1.65, 0), K.H('#3a2a1e')); Q.prism(0, 0.35, 0, r, 2.7, 14);
        for (const y2 of [0.5, 2.8]) this.add(Q.S.wood, new T.TorusGeometry(r + 0.02, 0.07, 6, 32).rotateX(Math.PI / 2), Q.at(0, y2, 0), oakD, 0.5);
        this.coneRoof(Q, 0, 2.95, 0, r + 0.7, 2.4, roof, seed + 2);
        const ad = openA + Math.PI; this.door(Q, Q.at(Math.cos(openA) * (r + 0.04), 0.36, Math.sin(openA) * (r + 0.04), Math.PI / 2 - openA), 0.9, 1.9, '#5a3a22', { step: false });
        for (const da of [1.3, -1.3, Math.PI]) { const a = openA + da; this.win(Q, Q.at(Math.cos(a) * (r + 0.05), 1.9, Math.sin(a) * (r + 0.05), Math.PI / 2 - a), 0.55, 0.55, { shutters: '#5a6a3a' }); }
        for (let k = 0; k < 24; k++) { const a0 = k / 24 * 6.2832, a1 = (k + 1) / 24 * 6.2832; let d = (a0 + a1) / 2 - Math.atan2(0, 0); const P = (a, yy) => [Math.cos(a) * (R - 0.08), yy, Math.sin(a) * (R - 0.08)];
          this.bar(Q, 'wood', P(a0, 0.35), P(a0, 1.35), 0.04, oakD, 5); this.bar(Q, 'wood', P(a0, 1.35), P(a1, 1.35), 0.04, oak, 5); this.bar(Q, 'wood', P(a0, 0.85), P(a1, 0.85), 0.025, rope, 4); }
        return Q; };
      pod(10, 9, 3, 1.8, '#9a3a2e', 1120, Math.PI / 2 + 0.3); pod(-8, 11, -6.5, 1.6, '#3a4a6a', 1130, -0.4);
      // rope bridges: plank treads on two ropes, rope hand-lines on posts
      for (const [A, B] of [[[5.3, 7.35, 1.2], [8.6, 9.35, 2.2]], [[-3.8, 7.35, -3.6], [-6.7, 11.35, -5.3]]]) this.plankRamp(K, A, B, 1.4, { seed: 1140, posts: false });
      for (const [x, y, z] of [[4, 8.6, -4], [-5, 8.6, 3], [10, 10.6, 5]]) { this.bar(K, 'plain', [x, y + 0.9, z], [x, y + 0.3, z], 0.015, iron, 4); this.add(K.S.plain, new T.BoxGeometry(0.24, 0.3, 0.24), K.at(x, y + 0.15, z), [1, 0.86, 0.55, 0.8]); this.add(K.S.plain, new T.ConeGeometry(0.22, 0.16, 4).rotateY(Math.PI / 4), K.at(x, y + 0.38, z), iron); }
      K.light(0, 9, 4, 10, [1, 0.8, 0.45]); K.light(10, 11, 3, 7, [1, 0.8, 0.45]);
    },

    // A-frame lodge: two steep roof slopes of cedar shingles down to the ground on exposed rafters, a glazed front
    // gable with a door, a furnished room and a sleeping loft seen through the glass (stove, table, rug, shelves), a plank
    // back gable, a deck on posts with rails and steps, a stone fire pit with a fire and log seats, a woodpile, a canoe
    // on its rack and a plank outhouse.
    cabin(D, K, p) {
      const T = THREE, Dd = 4.5, W = 4.6, Hh = 7.4, oak = K.H('#7a5232', 1.12), oakD = K.H('#5a3c24', 1.12), cedar = K.H('#5a4438', 1.08), iron = K.H('#2f3440'), stone = K.H('#8a857c', 1.2);
      const ang = Math.atan2(Hh, W), sl = Math.hypot(W, Hh);
      // the roof slopes: rafters, boards, rows of shingles, fascia
      for (const sd of [-1, 1]) {
        const F = (d, z, off = 0) => K.at(sd * (W - Math.cos(ang) * d) + sd * Math.sin(ang) * off, Math.sin(ang) * d + Math.cos(ang) * off, z, 0, 0, sd * (Math.PI / 2 - ang) * -1 + 0);
        const rows = Math.round(sl / 0.3);
        for (let q = 0; q < rows; q++) { const d = (q + 0.5) / rows * sl, n = Math.round((2 * Dd + 0.6) / 0.34);
          for (let k = 0; k < n; k++) { const z = -Dd - 0.3 + (k + 0.5 + (q % 2) * 0.5) * (2 * Dd + 0.6) / n; if (z > Dd + 0.3) continue;
            this.add(K.S.wood, new T.BoxGeometry(0.33, 0.035, 0.42), K.at(sd * (W - Math.cos(ang) * d) + sd * Math.sin(ang) * 0.14, Math.sin(ang) * d + Math.cos(ang) * 0.14, z, 0, 0, -sd * ang).multiply(this.M(0, 0, 0, Math.PI / 2, 0, 0.06)), this.vary(cedar, K.r(q * 31 + k, 900 + sd), 0.14), 0.4); } }
        this.add(K.S.wood, this.rbox(0.08, sl, 2 * Dd + 0.4, 0.01), K.at(sd * W / 2 + sd * Math.sin(ang) * 0.06, Hh / 2 + Math.cos(ang) * 0.06, 0, 0, 0, sd * (Math.PI / 2 - ang)), oakD, 0.4);
        for (const z of [-Dd - 0.25, Dd + 0.25]) this.add(K.S.wood, this.rbox(0.24, sl + 0.2, 0.2, 0.02), K.at(sd * W / 2 + sd * Math.sin(ang) * 0.1, Hh / 2 + Math.cos(ang) * 0.1, z, 0, 0, sd * (Math.PI / 2 - ang)), K.H('#3a2c24', 1.1), 0.4);
        for (let k = 0; k <= 5; k++) { const z = -Dd + k * 2 * Dd / 5; this.add(K.S.wood, this.rbox(0.16, sl, 0.12, 0.015), K.at(sd * W / 2 - sd * Math.sin(ang) * 0.1, Hh / 2 - Math.cos(ang) * 0.1, z, 0, 0, sd * (Math.PI / 2 - ang)), oak, 0.4); }
        K.quad([sd * W, 0, Dd + 0.3], [sd * W, 0, -Dd - 0.3], [0, Hh, -Dd - 0.3], [0, Hh, Dd + 0.3]);
      }
      this.add(K.S.wood, this.rbox(0.3, 0.3, 2 * Dd + 0.8, 0.03), K.at(0, Hh + 0.05, 0), K.H('#3a2c24', 1.1), 0.4);
      // the back gable: upright boards and a small window
      { const n = Math.round(2 * W / 0.25); for (let k = 0; k < n; k++) { const x = -W + (k + 0.5) * 2 * W / n, h = Hh * (1 - Math.abs(x) / W) - 0.05; if (h < 0.1) continue; this.add(K.S.wood, this.rbox(2 * W / n - 0.015, h, 0.06, 0.008), K.at(x, h / 2, -Dd), this.vary(oak, K.r(k, 910), 0.1), 0.5); }
        this.win(K, K.at(0, 4.2, -Dd - 0.05, Math.PI), 0.8, 0.9, {}); K.tris.push([K.wp(-W, 0, -Dd), K.wp(0, Hh, -Dd), K.wp(W, 0, -Dd)]); }
      // the glazed front gable: frame, glass, a door with panes, and the room behind it
      { const zf = Dd - 0.2, fr = K.H('#3a2c24', 1.1), glass = [0.62, 0.74, 0.8, 0.18];
        const sh = new T.Shape(); sh.moveTo(-W + 0.35, 0.3); sh.lineTo(W - 0.35, 0.3); sh.lineTo(0, Hh - 0.5); sh.lineTo(-W + 0.35, 0.3);
        this.add(K.S.glass, new T.ShapeGeometry(sh), K.at(0, 0, zf), glass);
        for (let k = -3; k <= 3; k++) { const x = k * 1.15, top = (Hh - 0.5) * (1 - Math.abs(x) / (W - 0.35)) + 0.3 * Math.abs(x) / (W - 0.35); if (top < 0.5) continue; this.add(K.S.wood, this.rbox(0.12, top - 0.3, 0.14, 0.01), K.at(x, 0.3 + (top - 0.3) / 2, zf), fr, 0.4); }
        for (const y of [2.4, 4.6]) { const hw = (W - 0.35) * (1 - (y - 0.3) / (Hh - 0.8)); this.add(K.S.wood, this.rbox(2 * hw, 0.12, 0.14, 0.01), K.at(0, y, zf), fr, 0.4); }
        this.add(K.S.wood, this.rbox(2 * W - 0.6, 0.3, 0.2, 0.02), K.at(0, 0.15, zf), fr, 0.4);
        K.tris.push([K.wp(-W, 0, zf), K.wp(W, 0, zf), K.wp(0, Hh, zf)]);
        // inside: plank floor, a loft with a rail, a stove and its pipe, a table and chairs, a rug, shelves, a lamp
        const In = K.sub(0, 0, 0);
        for (let k = 0; k < 14; k++) this.add(In.S.wood, this.rbox(0.62, 0.05, 2 * Dd - 0.3, 0.01), In.at(-W + 0.6 + k * 0.62, 0.62, 0), this.vary(oak, K.r(k, 920), 0.08), 0.5);
        this.add(In.S.wood, this.rbox(4.6, 0.12, 4.0, 0.02), In.at(0, 3.6, -2.2), oak, 0.5); this.rail(In, -1.7, -0.2, 1.7, -0.2, 3.66);
        for (let k = 0; k < 7; k++) this.add(In.S.wood, this.rbox(0.55, 0.06, 0.25, 0.01), In.at(2.0 - 0.0, 0.7 + k * 0.42, -0.4 - k * 0.32), oakD, 0.5);
        this.add(In.S.plain, this.rbox(0.7, 0.9, 0.6, 0.06), In.at(-2.2, 1.1, -1.5), K.H('#22262c')); this.add(In.S.plain, new T.BoxGeometry(0.4, 0.3, 0.02), In.at(-2.2, 1.0, -1.19), [1, 0.5, 0.18, 0.8]);
        this.add(In.S.plain, new T.CylinderGeometry(0.11, 0.11, 7.4, 10), In.at(-2.2, 5.1, -1.5), iron);
        this.add(In.S.wood, this.rbox(1.4, 0.07, 0.9, 0.01), In.at(0.6, 1.4, 1.2), oak, 0.5); for (const [x, z] of [[0, 0.8], [1.2, 0.8], [0, 1.6], [1.2, 1.6]]) this.add(In.S.wood, this.rbox(0.07, 0.75, 0.07, 0.01), In.at(x, 1.0, z), oakD, 0.5);
        for (const sx of [-0.3, 1.5]) { this.add(In.S.wood, this.rbox(0.45, 0.05, 0.45, 0.01), In.at(sx, 1.08, 1.2), oak, 0.5); this.add(In.S.wood, this.rbox(0.05, 0.5, 0.45, 0.01), In.at(sx + (sx < 0 ? -0.2 : 0.2), 1.35, 1.2), oak, 0.5); }
        this.add(In.S.fabric, new T.CircleGeometry(1.3, 32).rotateX(-Math.PI / 2), In.at(-0.6, 0.66, 1.0), K.H('#8a3a2e', 1.0), 0.7);
        this.add(In.S.fabric, new T.TorusGeometry(1.15, 0.05, 4, 40).rotateX(Math.PI / 2), In.at(-0.6, 0.665, 1.0), K.H('#d8b860', 1.0), 0.7);
        for (let k = 0; k < 4; k++) { this.add(In.S.wood, this.rbox(1.2, 0.05, 0.3, 0.01), In.at(-2.2, 1.4 + k * 0.45, -3.6), oak, 0.5); for (let q = 0; q < 6; q++) this.add(In.S.plain, new T.BoxGeometry(0.08, 0.28 + K.r(q, k + 930) * 0.08, 0.22), In.at(-2.65 + q * 0.17, 1.58 + k * 0.45, -3.6), K.H(['#6a2a2a', '#2a4a6a', '#3a5a2a', '#8a6a3a'][(q + k) % 4], 1.0)); }
        this.add(In.S.plain, new T.SphereGeometry(0.16, 12, 8), In.at(0.6, 3.0, 1.2), [1, 0.85, 0.55, 0.8]); this.bar(In, 'plain', [0.6, 3.15, 1.2], [0.6, Hh - 0.6, 1.2], 0.01, iron, 4);
        K.light(0.4, 2.5, 0.5, 8, [1, 0.75, 0.45]);
        // the door
        this.add(K.S.wood, this.rbox(1.3, 2.3, 0.12, 0.02), K.at(0, 1.45, zf + 0.04), fr, 0.4); this.add(K.S.plain, new T.BoxGeometry(1.0, 2.05, 0.06), K.at(0, 1.4, zf + 0.08), K.H('#5a3a22', 1.05));
        for (const y of [1.0, 1.75]) this.add(K.S.glass, new T.BoxGeometry(0.7, 0.55, 0.02), K.at(0, y, zf + 0.12), [0.55, 0.66, 0.72, 0.35]);
        this.add(K.S.plain, new T.SphereGeometry(0.04, 8, 6), K.at(0.38, 1.4, zf + 0.14), K.H('#b8913a')); }
      // the deck: on posts, rails with a gap, steps (with a slope for rolling up)
      this.deck(K, -W, W, Dd, Dd + 3.4, 0.85, 940);
      for (const x of [-W + 0.2, 0, W - 0.2]) for (const z of [Dd + 0.2, Dd + 3.2]) this.add(K.S.wood, this.rbox(0.22, 1.4, 0.22, 0.02), K.at(x, 0.15, z), oakD, 0.5);
      this.rail(K, -W, Dd + 3.35, -0.95, Dd + 3.35, 0.85); this.rail(K, 0.95, Dd + 3.35, W, Dd + 3.35, 0.85); this.rail(K, -W, Dd, -W, Dd + 3.35, 0.85); this.rail(K, W, Dd + 3.35, W, Dd, 0.85);
      for (let k = 0; k < 3; k++) { this.add(K.S.wood, this.rbox(1.8, 0.07, 0.42, 0.01), K.at(0, 0.6 - k * 0.24, Dd + 3.62 + k * 0.42), this.vary(oak, K.r(k, 945), 0.08), 0.5); this.add(K.S.wood, this.rbox(1.8, 0.24, 0.05, 0.01), K.at(0, 0.48 - k * 0.24, Dd + 3.42 + k * 0.42), oakD, 0.5); }
      K.quad([-0.9, 0.85, Dd + 3.4], [0.9, 0.85, Dd + 3.4], [0.9, -0.1, Dd + 4.9], [-0.9, -0.1, Dd + 4.9]);
      // the fire pit with log seats
      { for (let k = 0; k < 13; k++) { const a = k / 13 * 6.2832; this.rock(K, K.at(5 + Math.cos(a) * 1.05, 0.08, 9 + Math.sin(a) * 1.05, a), 0.26, 0.2, 0.22, this.sCol(K, stone, k, 950), 950 + k); }
        this.add(K.S.plain, new T.CircleGeometry(0.85, 20).rotateX(-Math.PI / 2), K.at(5, 0.06, 9), K.H('#2a2420'));
        for (let k = 0; k < 4; k++) this.add(K.S.wood, new T.CylinderGeometry(0.07, 0.08, 1.1, 7), K.at(5, 0.25, 9, k * 0.8, 0, 1.15), oakD, 0.4);
        this.add(K.S.plain, new T.CircleGeometry(0.45, 14).rotateX(-Math.PI / 2), K.at(5, 0.1, 9), [1, 0.4, 0.1, 0.8]);
        this.fire(K, K.at(5, 0.12, 9), 0.35, 0.8, 12, 955);
        for (const a of [0.3, 2.4, 4.4]) { const F = K.at(5 + Math.cos(a) * 2.6, 0.3, 9 + Math.sin(a) * 2.6, -a); this.add(K.S.wood, new T.CylinderGeometry(0.3, 0.3, 1.6, 14).rotateX(Math.PI / 2).rotateY(Math.PI / 2), F, K.H('#6a4a30', 1.1), 0.4);
          for (const e of [-0.8, 0.8]) this.add(K.S.plain, new T.CircleGeometry(0.28, 14).rotateY(e > 0 ? Math.PI / 2 : -Math.PI / 2), F.clone().multiply(this.M(e + Math.sign(e) * 0.005, 0, 0)), K.H('#c89a60', 1.05));
          K.box(F, 1.6, 0.6, 0.6); } }
      // the woodpile along the side, under a little lean-to
      { for (let r = 0; r < 4; r++) for (let k = 0; k < 9 - r; k++) { const z = -3 + k * 0.42 + r * 0.21; this.add(K.S.wood, new T.CylinderGeometry(0.18, 0.18, 0.9, 9).rotateZ(Math.PI / 2), K.at(W + 0.9, 0.2 + r * 0.33, z), this.vary(K.H('#6a4a30', 1.1), K.r(k, r + 960), 0.12), 0.4);
          for (const e of [-1, 1]) this.add(K.S.plain, new T.CircleGeometry(0.17, 9).rotateY(e * Math.PI / 2), K.at(W + 0.9 + e * 0.455, 0.2 + r * 0.33, z), this.vary(K.H('#c89a60', 1.05), K.r(k, r + 961), 0.1)); }
        K.box(K.at(W + 0.9, 0.7, -1.3), 1.0, 1.4, 4.0); }
      // the canoe on its rack
      { for (const z of [-3.5, -1.5]) { for (const x of [-8.1, -6.1]) this.add(K.S.wood, this.rbox(0.14, 1.5, 0.14, 0.015), K.at(x, 0.5, z), oakD, 0.5); this.add(K.S.wood, this.rbox(2.4, 0.12, 0.14, 0.015), K.at(-7.1, 1.2, z), oakD, 0.5); }
        this.hull(K, 'plain', K.at(-7.1, 1.6, -2.5, Math.PI / 2, 0, Math.PI), 5.0, 0.9, 0.38, K.H('#c8483a', 1.1), K.H('#e8e0d0', 1.1));
        K.box(K.at(-7.1, 0.9, -2.5), 2.6, 1.8, 2.4); }
      // the outhouse
      { const O = K.sub(-6, 0, -7, 0.6); for (let k = 0; k < 7; k++) for (const [x, z, ry] of [[-0.8 + k * 0.23 + 0.115, 0.8, 0], [-0.8 + k * 0.23 + 0.115, -0.8, 0], [0.8, -0.8 + k * 0.23 + 0.115, Math.PI / 2], [-0.8, -0.8 + k * 0.23 + 0.115, Math.PI / 2]]) {
          if (z === 0.8 && Math.abs(x) < 0.45) continue; this.add(O.S.wood, this.rbox(0.22, 2.4, 0.05, 0.008), O.at(x, 1.2, z, ry), this.vary(oak, K.r(k, 970 + x * 3), 0.1), 0.5); }
        this.door(O, O.at(0, 0, 0.82), 0.85, 2.0, '#6a4a30', { step: false });
        this.add(O.S.wood, this.rbox(2.0, 0.08, 2.0, 0.02), O.at(0, 2.55, 0, 0, 0.12), cedar, 0.4);
        O.box(O.at(0, 1.2, 0), 1.6, 2.6, 1.6); }
      K.light(0, 2.5, Dd + 1, 10, [1, 0.8, 0.45]); K.light(5, 1, 9, 8, [1, 0.6, 0.3]);
    },

    // Windmill village: a white-washed tower mill on a stone footing with lattice sails and a shingled cap, a round
    // thatched hut, a jettied two-storey house (stone below, timber frame above, slate roof, balcony, chimney), a red
    // plank barn with a gambrel roof and X-braced doors, a stone fountain in a cobbled ring, a cart, a pen with hay, lanterns.
    village(D, K, p) {
      const T = THREE, oak = K.H('#7a5232', 1.12), oakD = K.H('#5a3c24', 1.12), stone = K.H('#a9a49a', 1.22), iron = K.H('#2f3440');
      // ---- the windmill
      { const W = K.sub(-8, 0, -7), plaster = K.H('#e8e2d4', 1.18);
        for (let c = 0; c < 3; c++) { const y = -0.5 + c * 0.47, n = 20; for (let i = 0; i < n; i++) { const a0 = (i + (c % 2) * 0.5) / n * 6.2832, da = 6.2832 / n;
          this.add(W.S.stone, new T.CylinderGeometry(3.4, 3.4, 0.44, 3, 1, false, a0 + 0.006, da - 0.012), W.at(0, y + 0.22, 0), this.sCol(W, stone, i, c + 700, y), 0.8); } }
        this.add(W.S.stone, new T.CylinderGeometry(3.5, 3.5, 0.08, 40), W.at(0, 0.92, 0), K.H('#b8b2a6', 1.2));
        W.prism(0, -0.5, 0, 3.4, 1.4, 16);
        const y0 = 0.96, y1 = 9.4, R0 = 3.0, R1 = 2.0, rAt = y => R0 + (R1 - R0) * (y - y0) / (y1 - y0);
        for (let c = 0, y = y0; y < y1 - 0.01; c++, y += 0.5) { const yb = Math.min(y1, y + 0.5), n = 16; for (let i = 0; i < n; i++) { const a0 = (i + (c % 2) * 0.5) / n * 6.2832, da = 6.2832 / n;
          this.add(W.S.stone, new T.CylinderGeometry(rAt(yb), rAt(y), yb - y - 0.02, 4, 1, false, a0 + 0.004, da - 0.008), W.at(0, (y + yb) / 2, 0), this.vary(plaster, K.r(i * 7 + c, 701), 0.04), 1.4); } }
        this.add(W.S.plain, new T.CylinderGeometry(R1 - 0.05, R0 - 0.05, y1 - y0, 24), W.at(0, (y0 + y1) / 2, 0), K.H('#9a948a'));
        W.prism(0, 0.9, 0, 3.0, 8.6, 16);
        for (let k = 0; k < 5; k++) for (const sx of [-1, 1]) this.add(W.S.stone, this.rbox(k % 2 ? 0.34 : 0.48, 0.47, 0.6, 0.02), W.at(sx * (0.62 + (k % 2 ? 0.17 : 0.24)), y0 + 0.24 + k * 0.48, 2.86), this.sCol(W, stone, k, 704 + sx), 0.8);
        this.add(W.S.stone, this.rbox(1.95, 0.4, 0.62, 0.03), W.at(0, y0 + 2.58, 2.87), this.vary(stone, 0.6, 0.04), 0.8);
        this.add(W.S.plain, new T.BoxGeometry(1.2, 2.3, 0.5), W.at(0, y0 + 1.1, 2.82), K.H('#2a221a'));
        this.door(W, W.at(0, y0, 3.08), 1.1, 2.0, '#5a3a22', { step: false });
        for (let k = 0; k < 3; k++) this.add(W.S.stone, this.rbox(1.8 - k * 0.2, 0.3, 0.42, 0.03), W.at(0, 0.75 - k * 0.3, 3.55 + k * 0.42), this.sCol(W, stone, k, 702), 0.8);
        for (const [y, w, h] of [[4.5, 0.6, 0.8], [7.0, 0.55, 0.7]]) this.win(W, W.at(0, y, rAt(y) + 0.02, 0, -Math.atan2(R0 - R1, y1 - y0)), w, h, {});
        this.win(W, W.at(Math.sin(2.2) * (rAt(5.8) + 0.02), 5.8, Math.cos(2.2) * (rAt(5.8) + 0.02), 2.2), 0.55, 0.7, {});
        // the cap: a timber curb, a shingled cone, the windshaft and the sails
        this.add(W.S.wood, new T.CylinderGeometry(2.35, 2.35, 0.32, 32), W.at(0, 9.56, 0), oakD, 0.5);
        this.coneRoof(W, 0, 9.7, 0, 2.6, 3.3, '#8a4a32', 703);
        const S = W.sub(0, 9.6, 2.6); this.bar(S, 'wood', [0, 0, -0.5], [0, 0, 0.55], 0.22, oakD, 10); this.add(S.S.plain, new T.CylinderGeometry(0.34, 0.34, 0.3, 12).rotateX(Math.PI / 2), S.at(0, 0, 0.62), iron);
        for (let k = 0; k < 4; k++) { const H2 = S.at(0, 0, 0.7, 0, 0, 0.4 + k * Math.PI / 2), at = (x, y, z) => H2.clone().multiply(this.M(x, y, z));
          this.add(S.S.wood, this.rbox(0.24, 6.9, 0.18, 0.02), at(0, 3.4, 0), oakD, 0.5);
          for (const x of [0.12, 0.7, 1.32]) this.add(S.S.wood, this.rbox(0.06, 5.3, 0.06, 0.01), at(x, 3.85, 0.02), oak, 0.5);
          for (let q = 0; q <= 12; q++) this.add(S.S.wood, this.rbox(1.34, 0.05, 0.05, 0.008), at(0.66, 1.2 + q * 0.44, 0.02), oak, 0.5);
          this.add(S.S.fabric, new T.PlaneGeometry(1.18, 5.2), at(0.72, 3.82, -0.03), K.H('#ece4d2', 1.0), 'own'); }
        W.light(0, 4.5, 3.2, 6, [1, 0.8, 0.5]); }
      // ---- the round hut
      { const Hh = K.sub(8, 0, -6), daub = K.H('#e2cfa8', 1.18), straw = K.H('#b8a070', 1.0);
        this.add(Hh.S.stone, new T.CylinderGeometry(2.7, 2.75, 3.0, 32, 3), Hh.at(0, 1.2, 0), daub, 1.4);
        this.add(Hh.S.stone, new T.CylinderGeometry(2.85, 2.9, 0.45, 32), Hh.at(0, -0.05, 0), this.vary(stone, 0.3, 0), 0.8);
        for (let k = 0; k < 10; k++) { const a = (k + 0.5) / 10 * 6.2832; if (Math.abs(Math.sin(a) - 1) < 0.05) continue; this.add(Hh.S.wood, new T.CylinderGeometry(0.09, 0.11, 2.6, 7), Hh.at(Math.cos(a) * 2.76, 1.4, Math.sin(a) * 2.76), oakD, 0.5); }
        this.add(Hh.S.wood, new T.TorusGeometry(2.76, 0.09, 6, 40).rotateX(Math.PI / 2), Hh.at(0, 2.65, 0), oakD, 0.5);
        this.thatch(Hh, 0, 2.3, 0, 3.7, 3.7, straw, 710);
        this.door(Hh, Hh.at(0, 0.18, 2.74), 1.0, 1.9, '#6a4428');
        for (const a of [0.9, 2.3]) this.win(Hh, Hh.at(Math.cos(a) * 2.74, 1.6, Math.sin(a) * 2.74, Math.PI / 2 - a), 0.6, 0.6, { shutters: '#5a6a3a' });
        Hh.prism(0, -0.3, 0, 2.8, 3.4, 14); Hh.prism(0, 2.6, 0, 3.4, 0.8, 14); }
      // ---- the jettied house
      { const Q = K.sub(7.5, 0, 7.5, -0.6), plaster = K.H('#f2e6cc', 1.15);
        for (const [x0, z0, x1, z1, sd] of [[-2.75, 1.75, 2.75, 1.75, 1], [2.75, 1.75, 2.75, -1.75, 2], [2.75, -1.75, -2.75, -1.75, 3], [-2.75, -1.75, -2.75, 1.75, 4]])
          this.wall(Q, x0, z0, x1, z1, 0.5, t => 2.6, stone, { seed: 720 + sd, whole: true, gap: sd === 1 ? t => Math.abs(t - 0.5) < 0.12 : null });
        for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (let k = 0, y = -0.9; y < 2.6; k++) { const h = Math.min(0.5, 2.6 - y), lng = k % 2 === 0; this.add(Q.S.stone, this.rbox(lng ? 0.9 : 0.5, h - 0.03, lng ? 0.5 : 0.9, 0.02), Q.at(sx * (3 - (lng ? 0.45 : 0.25)), y + h / 2, sz * (2 - (lng ? 0.25 : 0.45))), this.sCol(Q, K.H('#968f82', 1.2), k, sx * 3 + sz + 725, y), 0.8); y += h; }
        Q.box(Q.at(0, 1.05, 0), 6, 3.1, 4);
        this.add(Q.S.plain, new T.BoxGeometry(1.2, 2.2, 0.4), Q.at(0, 1.1, 1.85), K.H('#2a221a'));
        this.door(Q, Q.at(0, 0, 1.92), 1.1, 2.1, '#5a3a22', { step: true });
        for (const sx of [-2, 2]) this.win(Q, Q.at(sx, 1.4, 2.01), 0.8, 0.8, { shutters: '#7a3a2a' });
        // the upper floor: plaster panels in an oak frame, overhanging the stone
        this.add(Q.S.stone, new T.BoxGeometry(6.8, 2.6, 4.8), Q.at(0, 3.9, 0), plaster, 1.6);
        for (let k = 0; k < 9; k++) this.add(Q.S.wood, this.rbox(0.18, 0.2, 4.9, 0.02), Q.at(-3.3 + k * 0.825, 2.55, 0), oakD, 0.5);
        const fr = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0), F = Q.at(x0, 2.6, z0, -a), at = (x, y, rz = 0) => F.clone().multiply(this.M(x, y, 0, 0, 0, rz));
          for (const y of [0.08, 1.25, 2.52]) this.add(Q.S.wood, this.rbox(L + 0.1, 0.16, 0.12, 0.015), at(L / 2, y), oakD, 0.5);
          const n = Math.round(L / 1.1); for (let k = 0; k <= n; k++) this.add(Q.S.wood, this.rbox(0.16, 2.6, 0.12, 0.015), at(k / n * L, 1.3), oakD, 0.5);
          for (let k = 0; k < n; k++) if (k % 2 === 0) this.add(Q.S.wood, this.rbox(0.1, 1.45, 0.1, 0.012), at((k + 0.5) / n * L, 0.66, k % 4 ? 0.55 : -0.55), oakD, 0.5); };
        fr(-3.41, 2.41, 3.41, 2.41); fr(3.41, 2.41, 3.41, -2.41); fr(3.41, -2.41, -3.41, -2.41); fr(-3.41, -2.41, -3.41, 2.41);
        for (const sx of [-2.3, 2.3]) this.win(Q, Q.at(sx, 4.2, 2.47), 0.8, 0.9, { flowers: sx > 0 ? 1 : 2 });
        this.win(Q, Q.at(0, 4.1, 2.47), 0.7, 1.4, {}); for (const sx of [-3.47, 3.47]) this.win(Q, Q.at(sx, 4.1, 0, sx > 0 ? Math.PI / 2 : -Math.PI / 2), 0.7, 0.8, {});
        Q.box(Q.at(0, 3.9, 0), 6.8, 2.6, 4.8);
        this.groof(Q, -3.4, 3.4, -2.4, 2.4, 5.2, 3.2, '#4f5f78', plaster, 0.5, 730);
        // the balcony and the chimney
        this.deck(Q, -1, 1, 2.45, 3.4, 3.15, 735); this.rail(Q, -1, 3.4, 1, 3.4, 3.15); this.rail(Q, -1, 2.45, -1, 3.4, 3.15); this.rail(Q, 1, 3.4, 1, 2.45, 3.15);
        for (const sx of [-0.9, 0.9]) { this.add(Q.S.wood, this.rbox(0.1, 1.2, 0.1, 0.01), Q.at(sx, 2.6, 3.0, 0, 0.75), oakD, 0.5); }
        for (let k = 0, y = 2.6; y < 9.4; k++, y += 0.42) this.add(Q.S.stone, this.rbox(0.8 + (k % 2) * 0.04, 0.4, 0.7, 0.02), Q.at(2.2, y + 0.2, -1.0), this.sCol(Q, stone, k, 740), 0.8);
        this.add(Q.S.stone, this.rbox(1.0, 0.14, 0.9, 0.02), Q.at(2.2, 9.5, -1.0), stone, 0.8); for (const dx of [-0.15, 0.15]) this.add(Q.S.plain, new T.CylinderGeometry(0.1, 0.12, 0.4, 8), Q.at(2.2 + dx, 9.75, -1.0), K.H('#9a5a3a', 1.1));
        Q.light(0, 2.6, 3.2, 6, [1, 0.8, 0.5]); }
      // ---- the barn: red boards, gambrel roof, X-braced doors
      { const Bn = K.sub(-8, 0, 7, 0.5), red = K.H('#a8402e', 1.12), white = K.H('#ece8e0', 1.12), roofC = K.H('#5a4a4a', 1.1);
        const gb = [[-2.9, 3.2], [-2.4, 5.2], [0, 6.4], [2.4, 5.2], [2.9, 3.2]], gy = z => { for (let k = 0; k < 4; k++) { const [z0, y0] = gb[k], [z1, y1] = gb[k + 1]; if (z >= Math.min(z0, z1) - 1e-6 && z <= Math.max(z0, z1) + 1e-6) return y0 + (y1 - y0) * (z - z0) / (z1 - z0); } return 3.2; };
        this.add(Bn.S.stone, this.rbox(8.2, 0.5, 5.4, 0.04), Bn.at(0, -0.2, 0), stone, 0.8);
        for (const [sd, L, along] of [[1, 8, 'x'], [-1, 8, 'x'], [1, 5.2, 'z'], [-1, 5.2, 'z']]) { const n = Math.round(L / 0.3);
          for (let k = 0; k < n; k++) { const t = -L / 2 + (k + 0.5) * L / n, zz = along === 'z' ? t : 0, h = along === 'z' ? gy(Math.max(-2.6, Math.min(2.6, t))) : 3.2;
            if (along === 'z' && sd > 0 && Math.abs(t) < 1.45 && true) { if (h - 2.65 > 0.05) this.add(Bn.S.wood, this.rbox(L / n - 0.02, h - 2.65, 0.06, 0.008), Bn.at(4.0, 2.65 + (h - 2.65) / 2, t, Math.PI / 2), this.vary(red, K.r(k, 750 + sd), 0.08), 0.5); continue; }
            const F = along === 'x' ? Bn.at(t, 0.05 + (h - 0.05) / 2, sd * 2.6) : Bn.at(sd * 4.0, 0.05 + (h - 0.05) / 2, t, Math.PI / 2);
            this.add(Bn.S.wood, this.rbox(L / n - 0.02, h - 0.05, 0.06, 0.008), F, this.vary(red, K.r(k, 750 + sd + (along === 'z' ? 9 : 0)), 0.08), 0.5); } }
        this.add(Bn.S.plain, new T.BoxGeometry(7.9, 3.15, 5.1), Bn.at(0, 1.6, 0), K.H('#3a2a22'));
        for (const sz of [-2.6, 2.6]) for (const y of [0.1, 3.1]) this.add(Bn.S.wood, this.rbox(8.1, 0.14, 0.1, 0.01), Bn.at(0, y, sz * 1.02), white, 0.5);
        for (const sx of [-4, 4]) for (const sz of [-2.6, 2.6]) this.add(Bn.S.wood, this.rbox(0.14, 3.2, 0.14, 0.01), Bn.at(sx * 1.01, 1.6, sz * 1.01), white, 0.5);
        for (let k = 0; k < 4; k++) { const [z0, y0] = gb[k], [z1, y1] = gb[k + 1], L = Math.hypot(z1 - z0, y1 - y0), a = Math.atan2(y1 - y0, z1 - z0), rows = Math.round(L / 0.3);
          for (let q = 0; q < rows; q++) { const t = (q + 0.5) / rows, z = z0 + (z1 - z0) * t, y = y0 + (y1 - y0) * t; this.add(Bn.S.wood, this.rbox(8.7, 0.05, L / rows + 0.08, 0.01), Bn.at(0, y + 0.05, z, 0, -a), this.vary(roofC, K.r(q + k * 20, 760), 0.1), 0.5); }
          const P = (x, z, y) => [x, y, z]; Bn.quad(P(-4.35, z0, y0), P(4.35, z0, y0), P(4.35, z1, y1), P(-4.35, z1, y1)); }
        this.add(Bn.S.wood, this.rbox(8.8, 0.12, 0.3, 0.02), Bn.at(0, 6.48, 0), oakD, 0.5);
        Bn.box(Bn.at(0, 1.4, 0), 8, 3.8, 5.2);
        // the doors on the +x end: two leaves with white frames and X braces, a loft door above
        { const F = Bn.at(4.04, 0, 0, Math.PI / 2), at = (x, y, z, rz = 0) => F.clone().multiply(this.M(x, y, z, 0, 0, rz));
          for (const sx of [-0.72, 0.72]) { this.add(Bn.S.wood, this.rbox(1.42, 2.6, 0.08, 0.01), at(sx, 1.35, 0), K.H('#8a2e22', 1.1), 0.5);
            for (const [x, y, w, h] of [[0, 1.3, 1.42, 0.12], [0, 0.07, 1.42, 0.12], [0, 2.6, 1.42, 0.12], [-0.65, 1.35, 0.12, 2.6], [0.65, 1.35, 0.12, 2.6]]) this.add(Bn.S.wood, this.rbox(w, h, 0.05, 0.008), at(sx + x, y, 0.05), white, 0.5);
            for (const sg of [1, -1]) for (const yc of [0.69, 1.96]) this.add(Bn.S.wood, this.rbox(1.5, 0.1, 0.04, 0.008), at(sx, yc, 0.07, sg * 0.75), white, 0.5); }
          this.add(Bn.S.wood, this.rbox(1.0, 1.0, 0.06, 0.01), at(0, 4.2, 0), K.H('#8a2e22', 1.1), 0.5); for (const [x, y, w, h] of [[0, 4.72, 1.14, 0.1], [0, 3.68, 1.14, 0.1], [-0.52, 4.2, 0.1, 1.1], [0.52, 4.2, 0.1, 1.1]]) this.add(Bn.S.wood, this.rbox(w, h, 0.05, 0.008), at(x, y, 0.04), white, 0.5);
          this.add(Bn.S.wood, this.rbox(0.14, 0.14, 1.2, 0.01), at(0, 5.6, 0.55), oakD, 0.5); this.add(Bn.S.plain, new T.TorusGeometry(0.12, 0.02, 6, 12), at(0, 5.42, 1.1), iron); } }
      // ---- the fountain: an eight-sided stone basin in a cobbled ring, a pedestal, a bowl, jets of water
      { const wtr = [0.32, 0.5, 0.55, 0.5];
        for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * 6.2832, L = 2 * 3.2 * Math.sin(Math.PI / 8); this.add(K.S.stone, this.rbox(L + 0.06, 0.72, 0.36, 0.04), K.at(Math.cos(a) * 3.05, 0.1, Math.sin(a) * 3.05, Math.PI / 2 - a), this.sCol(K, stone, k, 770), 0.8);
          this.add(K.S.stone, this.rbox(L + 0.2, 0.1, 0.5, 0.03), K.at(Math.cos(a) * 3.05, 0.5, Math.sin(a) * 3.05, Math.PI / 2 - a), this.vary(stone, 0.6, 0.03), 0.8); }
        this.add(K.S.plain, new T.CylinderGeometry(2.9, 2.9, 0.05, 8, 1, false, Math.PI / 8), K.at(0, -0.1, 0), K.H('#3a4a50'));
        this.add(K.S.glass, new T.CylinderGeometry(2.9, 2.9, 0.02, 8, 1, false, Math.PI / 8), K.at(0, 0.38, 0), wtr);
        this.add(K.S.stone, this.lathe([[0.42, 0], [0.36, 0.2], [0.3, 0.3], [0.3, 1.55], [0.4, 1.7], [0.2, 1.85], [1.1, 2.05], [1.2, 2.3], [1.05, 2.32], [0.2, 2.2], [0.18, 2.6], [0.28, 2.7], [0.12, 3.1], [0.01, 3.2]], 24), K.at(0, -0.1, 0), stone, 'own');
        this.add(K.S.glass, new T.CylinderGeometry(1.05, 1.05, 0.02, 24), K.at(0, 2.27, 0), wtr);
        this.add(K.S.glass, new T.CylinderGeometry(1.16, 1.34, 1.88, 40, 1, true), K.at(0, 1.33, 0), [0.85, 0.94, 0.98, 0.08]);
        this.add(K.S.glass, new T.CylinderGeometry(0.05, 0.03, 0.5, 8), K.at(0, 3.4, 0), [0.85, 0.95, 1, 0.3]);
        this.add(K.S.glass, new T.TorusGeometry(1.4, 0.1, 6, 40).rotateX(Math.PI / 2), K.at(0, 0.39, 0), [0.95, 0.98, 1, 0.22]);
        for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * 6.2832, L = 2 * 3.2 * Math.sin(Math.PI / 8); K.box(K.at(Math.cos(a) * 3.05, 0.1, Math.sin(a) * 3.05, Math.PI / 2 - a), L + 0.1, 1.0, 0.45); }
        for (let k = 0; k < 8; k++) { const a0 = k / 8 * 6.2832, a1 = (k + 1) / 8 * 6.2832; K.tris.push([K.wp(0, -0.12, 0), K.wp(Math.cos(a1) * 3, -0.12, Math.sin(a1) * 3), K.wp(Math.cos(a0) * 3, -0.12, Math.sin(a0) * 3)]); }
        K.prism(0, -0.1, 0, 0.45, 3.2, 8);
        for (let ring = 0; ring < 7; ring++) { const r = 3.55 + ring * 0.34, n = Math.round(6.2832 * r / 0.36); for (let i = 0; i < n; i++) { const a = (i + (ring % 2) * 0.5) / n * 6.2832;
          this.add(K.S.stone, this.rbox(0.3, 0.12, 0.28, 0.04), K.at(Math.cos(a) * r, -0.02 + K.r(i, ring + 780) * 0.02, Math.sin(a) * r, Math.PI / 2 - a + (K.r(i, ring + 781) - 0.5) * 0.3), this.sCol(K, K.H('#8a857c', 1.2), i, ring + 782), 0.5); } }
        for (let k = 0; k < 32; k++) { const a0 = k / 32 * 6.2832, a1 = (k + 1) / 32 * 6.2832, P = (a, r) => [Math.cos(a) * r, 0.04, Math.sin(a) * r]; K.quad(P(a0, 3.35), P(a0, 5.85), P(a1, 5.85), P(a1, 3.35)); } }
      // ---- the cart with pumpkins and apples
      { const Cq = K.sub(3.5, 0, -1.5, 0.8);
        for (let k = 0; k < 8; k++) this.add(Cq.S.wood, this.rbox(2.4, 0.05, 0.17, 0.008), Cq.at(0, 0.62, -0.6 + k * 0.172), this.vary(oak, K.r(k, 790), 0.1), 0.5);
        for (const sz of [-0.7, 0.7]) this.add(Cq.S.wood, this.rbox(2.4, 0.5, 0.06, 0.01), Cq.at(0, 0.9, sz), oak, 0.5); for (const sx of [-1.2, 1.2]) this.add(Cq.S.wood, this.rbox(0.06, 0.5, 1.4, 0.01), Cq.at(sx, 0.9, 0), oak, 0.5);
        for (const sz of [-0.8, 0.8]) this.wheel(Cq, Cq.at(0, 0.55, sz), 0.55, oakD);
        this.bar(Cq, 'wood', [0, 0.55, -0.85], [0, 0.55, 0.85], 0.05, oakD);
        for (const sz of [-0.35, 0.35]) this.bar(Cq, 'wood', [1.1, 0.62, sz], [2.7, 0.45, sz * 1.2], 0.045, oakD);
        for (let k = 0; k < 4; k++) { const g = this.lathe([[0.01, -0.22], [0.22, -0.18], [0.3, 0], [0.22, 0.16], [0.01, 0.2]], 16), ps = g.attributes.position; for (let i = 0; i < ps.count; i++) { const x = ps.getX(i), z = ps.getZ(i), a = Math.atan2(z, x), k2 = 1 - 0.07 * Math.abs(Math.sin(a * 4)); ps.setX(i, x * k2); ps.setZ(i, z * k2); } g.computeVertexNormals();
          this.add(Cq.S.plain, g, Cq.at(-0.75 + k * 0.48, 0.88, (k % 2 - 0.5) * 0.5), K.H(['#e8822a', '#d8701e', '#f09a3a', '#c86418'][k], 1.05), 'own'); this.add(Cq.S.wood, new T.CylinderGeometry(0.03, 0.04, 0.12, 5), Cq.at(-0.75 + k * 0.48, 1.12, (k % 2 - 0.5) * 0.5), K.H('#4a5a2a'), 0.4); }
        Cq.box(Cq.at(0, 0.65, 0), 2.4, 1.3, 1.6); }
      // ---- the pen: posts and rails, a heap of hay
      { const fence = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0), F = K.at(x0, 0, z0, -a), n = Math.max(1, Math.round(L / 1.5));
          for (let k = 0; k <= n; k++) this.add(K.S.wood, this.rbox(0.14, 1.2, 0.14, 0.015), F.clone().multiply(this.M(k / n * L, 0.5, 0, (K.r(k, 800) - 0.5) * 0.4, 0, (K.r(k, 801) - 0.5) * 0.05)), this.vary(oakD, K.r(k, 802), 0.1), 0.5);
          for (const y of [0.45, 0.95]) this.add(K.S.wood, this.rbox(L + 0.2, 0.1, 0.07, 0.01), F.clone().multiply(this.M(L / 2, y, 0.09)), this.vary(oak, K.r(y * 10, 803), 0.1), 0.5);
          K.box(F.clone().multiply(this.M(L / 2, 0.5, 0)), L, 1.1, 0.2); };
        fence(-3, -12, 3, -12); fence(3, -12, 3, -16.5); fence(-3, -12, -3, -16.5); fence(-3, -16.5, 3, -16.5);
        for (let k = 0; k < 9; k++) { const a = K.r(k, 805) * 6.28, d = K.r(k, 806) * 0.8; this.rock(K, K.at(Math.cos(a) * d, 0.25, -14.5 + Math.sin(a) * d * 0.6, a), 0.7 + K.r(k, 807) * 0.4, 0.45, 0.6, this.vary(K.H('#e0c060', 1.1), K.r(k, 808), 0.08), 810 + k); }
        this.add(K.S.fabric, new T.SphereGeometry(1, 16, 10, 0, 6.2832, 0, Math.PI / 2).scale(1.3, 0.9, 1.0), K.at(0, 0, -14.5), K.H('#d8b858', 1.05), 1); K.prism(0, 0, -14.5, 1.2, 0.9, 10); }
      // ---- lanterns
      for (const [x, z] of [[-3, 3], [3, 3.5], [0, -4], [-4, -2]]) { this.lanternPost(K, x, z, 2.4); K.light(x, 2.6, z, 8, [1, 0.8, 0.45]); }
    },

    // Harbour beacon: a riveted steel lattice tower in red and white bands with real girders and cross braces, a
    // chequer-plate spiral ramp round a central column up into a watch room, a gallery with a railing, a glazed lantern
    // with a big lens and a domed cap; a clapboard boathouse, a timber slipway into the water with a lifeboat, life rings.
    lighthouse(D, K, p) {
      const T = THREE, red = K.H('#c8403a', 1.1), wht = K.H('#eef0f2', 1.15), steel = K.H('#3a404c', 1.05), conc = K.H('#9a9890', 1.2), top = 18, w0 = 3.2, w1 = 1.4;
      // the plinth: concrete in courses with a chamfered top
      for (let k = 0; k < 3; k++) this.add(K.S.stone, this.rbox(8 - k * 0.3, 0.45, 8 - k * 0.3, 0.06), K.at(0, -0.55 + k * 0.45, 0), this.vary(conc, K.r(k, 500), 0.05), 1.2);
      K.box(K.at(0, -0.15, 0), 8, 1.3, 8);
      // the lattice: four legs in red and white bands, girders at each level, X braces, gusset plates and rivets
      const at = (sx, sz, t) => [sx * (w0 + (w1 - w0) * t), 0.5 + (top - 0.5) * t, sz * (w0 + (w1 - w0) * t)], cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (const [sx, sz] of cs) { this.add(K.S.stone, this.rbox(0.8, 0.3, 0.8, 0.04), K.at(sx * w0, 0.62, sz * w0), conc);
        for (let k = 0; k < 6; k++) this.bar(K, 'plain', at(sx, sz, k / 6), at(sx, sz, (k + 1) / 6), 0.17, k % 2 ? wht : red, 10);
        const a = at(sx, sz, 0), b = at(sx, sz, 1), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; K.box(K.at(c[0], c[1], c[2], 0, sz * Math.atan2(w0 - w1, top) * -1, sx * Math.atan2(w0 - w1, top)), 0.4, top, 0.4); }
      for (let k = 0; k < 6; k++) { const t0 = k / 6, t1 = (k + 1) / 6;
        for (let q = 0; q < 4; q++) { const [ax, az] = cs[q], [bx, bz] = cs[(q + 1) % 4];
          this.bar(K, 'plain', at(ax, az, t1), at(bx, bz, t1), 0.09, k % 2 ? red : wht, 6);
          this.bar(K, 'plain', at(ax, az, t0), at(bx, bz, t1), 0.045, steel, 5); this.bar(K, 'plain', at(bx, bz, t0), at(ax, az, t1), 0.045, steel, 5);
          const m = at(ax, az, t1); this.add(K.S.plain, new T.BoxGeometry(0.42, 0.42, 0.42), K.at(m[0], m[1], m[2]), k % 2 ? red : wht); } }
      // the central column and the spiral ramp (chequer plate, edged, with a handrail on the outside)
      this.add(K.S.plain, new T.CylinderGeometry(0.16, 0.18, top + 0.5, 12), K.at(0, (top + 0.5) / 2 + 0.25, 0), steel);
      const n = 12, rise = (top + 0.4 - 0.5) / n, rr = 0.9;
      for (let k = 0; k < n; k++) { const a0 = k * 1.1, a1 = a0 + 1.1, y0 = 0.5 + k * rise, y1 = y0 + rise, A = [Math.cos(a0) * rr, y0, Math.sin(a0) * rr], B = [Math.cos(a1) * rr, y1, Math.sin(a1) * rr];
        const dx = B[0] - A[0], dz = B[2] - A[2], Lh = Math.hypot(dx, dz), F = K.at(A[0], y0, A[2], -Math.atan2(dz, dx)), sl = Math.atan2(rise, Lh), L = Math.hypot(Lh, rise);
        this.add(K.S.plain, new T.BoxGeometry(L + 0.04, 0.05, 0.72), F.clone().multiply(this.M(Lh / 2, rise / 2 - 0.025, 0, 0, 0, sl)), K.H('#6a707c'));
        for (let q = 0; q < 6; q++) this.add(K.S.plain, new T.BoxGeometry(0.04, 0.012, 0.6), F.clone().multiply(this.M((q + 0.5) / 6 * Lh, (q + 0.5) / 6 * rise + 0.006, 0, 0.6, 0, sl)), K.H('#7c828e'));
        const W = (x, y, z) => { const v = new T.Vector3(x, y, z).applyMatrix4(F); return [v.x, v.y, v.z]; }; K.tris.push([W(0, 0, -0.36), W(Lh, rise, -0.36), W(Lh, rise, 0.36)], [W(0, 0, -0.36), W(Lh, rise, 0.36), W(0, 0, 0.36)]);
        const ro = rr + 0.42, P = a => [Math.cos(a) * ro, 0, Math.sin(a) * ro];
        for (let q = 0; q < 2; q++) { const a = a0 + q * 0.55, y = y0 + q * rise / 2; this.bar(K, 'plain', [P(a)[0], y, P(a)[2]], [P(a)[0], y + 0.95, P(a)[2]], 0.025, steel, 5); }
        this.bar(K, 'plain', [P(a0)[0], y0 + 0.95, P(a0)[2]], [P(a1)[0], y1 + 0.95, P(a1)[2]], 0.03, steel, 5);
        { const pa = P(a0), pb = P(a1); K.tris.push([K.wp(pa[0], y0, pa[2]), K.wp(pb[0], y1, pb[2]), K.wp(pb[0], y1 + 1, pb[2])], [K.wp(pa[0], y0, pa[2]), K.wp(pb[0], y1 + 1, pb[2]), K.wp(pa[0], y0 + 1, pa[2])]); } }
      // the gallery: a round steel deck (with the hatch where the ramp comes up), brackets, a railing
      const gy = top + 0.4, aE = (n * 1.1) % 6.2832, inHatch = a => { let d = a - aE; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; return d < 0.25 && d > -1.4; };
      for (let k = 0; k < 48; k++) { const a0 = k / 48 * 6.2832, a1 = (k + 1) / 48 * 6.2832, am = (a0 + a1) / 2, ri = inHatch(am) ? 1.5 : 0.18;
        const P = (a, r, y) => K.wp(Math.cos(a) * r, y, Math.sin(a) * r); K.tris.push([P(a0, ri, gy), P(a1, 2.7, gy), P(a0, 2.7, gy)], [P(a0, ri, gy), P(a1, ri, gy), P(a1, 2.7, gy)]);
        const sh = new T.Shape(); sh.moveTo(Math.cos(a0) * ri, Math.sin(a0) * ri); sh.lineTo(Math.cos(a0) * 2.7, Math.sin(a0) * 2.7); sh.lineTo(Math.cos(a1) * 2.7, Math.sin(a1) * 2.7); sh.lineTo(Math.cos(a1) * ri, Math.sin(a1) * ri);
        const g = new T.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false }); g.rotateX(Math.PI / 2); this.add(K.S.plain, g, K.at(0, gy, 0), k % 2 ? K.H('#5a606c') : K.H('#545a66')); }
      for (let k = 0; k < 16; k++) { const a = k / 16 * 6.2832; this.bar(K, 'plain', [Math.cos(a) * 1.4, gy - 1.2, Math.sin(a) * 1.4], [Math.cos(a) * 2.6, gy - 0.1, Math.sin(a) * 2.6], 0.05, steel, 5);
        this.bar(K, 'plain', [Math.cos(a) * 2.6, gy, Math.sin(a) * 2.6], [Math.cos(a) * 2.6, gy + 1.05, Math.sin(a) * 2.6], 0.03, steel, 5); }
      for (const y of [0.5, 1.05]) this.add(K.S.plain, new T.TorusGeometry(2.6, y > 1 ? 0.04 : 0.025, 6, 64).rotateX(Math.PI / 2), K.at(0, gy + y, 0), steel);
      for (let k = 0; k < 24; k++) { const a0 = k / 24 * 6.2832, a1 = (k + 1) / 24 * 6.2832; K.quad([Math.cos(a0) * 2.62, gy, Math.sin(a0) * 2.62], [Math.cos(a1) * 2.62, gy, Math.sin(a1) * 2.62], [Math.cos(a1) * 2.62, gy + 1.1, Math.sin(a1) * 2.62], [Math.cos(a0) * 2.62, gy + 1.1, Math.sin(a0) * 2.62]); }
      // the watch room: red plated walls with a door onto the gallery (the ramp comes up through its floor)
      const wr = 1.5, wh = 2.3, door = aE + Math.PI;
      for (let k = 0; k < 16; k++) { const a = (k + 0.5) / 16 * 6.2832; let d = a - door; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; if (Math.abs(d) < 0.45) continue;
        const F = K.at(Math.cos(a) * wr, gy + wh / 2, Math.sin(a) * wr, Math.PI / 2 - a); this.add(K.S.plain, new T.BoxGeometry(0.6, wh, 0.08), F, k % 2 ? red : K.H('#b83a34', 1.1)); K.box(F, 0.6, wh, 0.1);
        if (k % 4 === 1) { this.add(K.S.plain, new T.CylinderGeometry(0.2, 0.2, 0.05, 16).rotateX(Math.PI / 2), F.clone().multiply(this.M(0, 0.3, 0.05)), K.H('#8fb8d0')); this.add(K.S.plain, new T.TorusGeometry(0.22, 0.03, 6, 16), F.clone().multiply(this.M(0, 0.3, 0.06)), K.H('#b8913a')); } }
      for (const sx of [-0.45, 0.45]) { const a = door + sx; this.bar(K, 'plain', [Math.cos(a) * wr, gy, Math.sin(a) * wr], [Math.cos(a) * wr, gy + wh, Math.sin(a) * wr], 0.06, steel, 6); }
      this.add(K.S.plain, new T.CylinderGeometry(wr + 0.12, wr + 0.12, 0.18, 32), K.at(0, gy + wh + 0.09, 0), steel);
      for (const y of [0.08, 0.8, 1.55]) this.add(K.S.plain, new T.TorusGeometry(wr + 0.045, 0.03, 4, 48, 6.2832 - 0.95).rotateX(Math.PI / 2).rotateY(-(door + 0.475)), K.at(0, gy + y, 0), K.H('#8a2a26', 1.1));
      // the lantern: glazing bars, glass, the lens (glows), a domed cap, a vent ball and a lightning rod
      const ly = gy + wh + 0.18, lh = 2.0, lr = 1.25;
      for (let k = 0; k < 10; k++) { const a = k / 10 * 6.2832; this.bar(K, 'plain', [Math.cos(a) * lr, ly, Math.sin(a) * lr], [Math.cos(a) * lr, ly + lh, Math.sin(a) * lr], 0.035, steel, 5); }
      for (const y of [0.05, lh * 0.5, lh - 0.05]) this.add(K.S.plain, new T.TorusGeometry(lr, 0.03, 6, 40).rotateX(Math.PI / 2), K.at(0, ly + y, 0), steel);
      this.add(K.S.glass, new T.CylinderGeometry(lr - 0.01, lr - 0.01, lh, 10, 1, true), K.at(0, ly + lh / 2, 0), [0.7, 0.84, 0.9, 0.16]);
      this.add(K.S.plain, this.lathe([[0.01, -0.7], [0.45, -0.62], [0.58, -0.3], [0.62, 0], [0.58, 0.3], [0.45, 0.62], [0.01, 0.7]], 24), K.at(0, ly + lh / 2, 0), [1, 0.94, 0.7, 0.8], 'own');
      for (let k = -3; k <= 3; k++) this.add(K.S.plain, new T.TorusGeometry(0.6 * Math.sqrt(1 - (k / 3.6) ** 2), 0.015, 4, 32).rotateX(Math.PI / 2), K.at(0, ly + lh / 2 + k * 0.18, 0), [1, 0.98, 0.85, 0.8]);
      this.add(K.S.plain, new T.CylinderGeometry(0.22, 0.28, 0.4, 12), K.at(0, ly + 0.2, 0), steel);
      this.add(K.S.plain, this.lathe([[lr + 0.2, 0], [lr + 0.15, 0.12], [1.1, 0.5], [0.7, 0.9], [0.3, 1.08], [0.01, 1.12]], 32), K.at(0, ly + lh, 0), red, 'own');
      this.add(K.S.plain, new T.SphereGeometry(0.22, 12, 8), K.at(0, ly + lh + 1.25, 0), steel);
      this.bar(K, 'plain', [0, ly + lh + 1.3, 0], [0, ly + lh + 2.4, 0], 0.02, steel, 4);
      K.prism(0, ly - 0.2, 0, lr + 0.2, lh + 1.4, 12);
      // the boathouse: clapboard walls on a stone footing, wide doors to the slip, a window, a shingled roof
      { const F0 = [8, 0, 2], wall = K.H('#e6e2d8', 1.15);
        const B2 = (x, y, z, ry = 0) => K.at(F0[0] - x, y, F0[2] - z, ry + Math.PI); // its doors face the slipway
        this.add(K.S.stone, this.rbox(6.2, 0.6, 5.2, 0.04), B2(0, -0.1, 0), conc);
        for (let k = 0; k < 8; k++) for (const [w, d, x, z, ry] of [[6, 0.06, 0, 2.5, 0], [6, 0.06, 0, -2.5, 0], [5, 0.06, 3, 0, Math.PI / 2], [5, 0.06, -3, 0, Math.PI / 2]]) {
          if (z > 0 && k < 6) { for (const sx of [-1, 1]) this.add(K.S.wood, this.rbox(1.45, 0.42, d, 0.01), B2(sx * 2.27, 0.42 + k * 0.4, z, ry), this.vary(wall, K.r(k, 520 + sx), 0.04), 0.6); continue; }
          this.add(K.S.wood, this.rbox(w, 0.42, d, 0.01), B2(x, 0.42 + k * 0.4, z, ry).multiply(this.M(0, 0, 0, 0, -0.05)), this.vary(wall, K.r(k, 510 + x * 3 + z), 0.04), 0.6); }
        this.add(K.S.plain, new T.BoxGeometry(5.9, 3.2, 4.9), B2(0, 1.5, 0), K.H('#5a564e'));
        for (const sx of [-1, 1]) { this.add(K.S.wood, this.rbox(1.5, 2.4, 0.08, 0.02), B2(sx * 0.78, 1.2, 2.6, 0), K.H('#3a5a7a', 1.1), 0.6); for (const y of [0.4, 2.0]) this.add(K.S.wood, this.rbox(1.4, 0.14, 0.05, 0.01), B2(sx * 0.78, y, 2.66, 0), K.H('#2e4862', 1.1), 0.6);
          this.add(K.S.wood, this.rbox(0.1, 2.0, 0.05, 0.01), B2(sx * 0.78, 1.2, 2.66, 0).multiply(this.M(0, 0, 0, 0, 0, sx * 0.55)), K.H('#2e4862', 1.1), 0.6); }
        for (const [x, y, w, h] of [[0, 2.58, 3.3, 0.16], [-1.6, 1.25, 0.14, 2.7], [1.6, 1.25, 0.14, 2.7]]) this.add(K.S.wood, this.rbox(w, h, 0.1, 0.01), B2(x, y, 2.6, 0), K.H('#f4f4f0', 1.1), 0.6);
        { const F = B2(-3.02, 1.9, 0.6, -Math.PI / 2); this.add(K.S.plain, new T.BoxGeometry(0.8, 0.7, 0.04), F, [0.95, 0.85, 0.55, 0.8]); for (const [w, h, x, y] of [[0.95, 0.08, 0, 0.38], [0.95, 0.08, 0, -0.38], [0.08, 0.84, 0.44, 0], [0.08, 0.84, -0.44, 0], [0.04, 0.7, 0, 0], [0.8, 0.04, 0, 0]]) this.add(K.S.wood, this.rbox(w, h, 0.06, 0.01), F.clone().multiply(this.M(x, y, 0.02)), K.H('#f4f4f0', 1.1), 0.6); }
        const Bsave = K.B, Bb = B2(0, 0, 0, 0), atSave = K.at, wpSave = K.wp; K.B = Bb; K.at = (x, y, z, ry = 0, rx = 0, rz = 0, s = 1) => Bb.clone().multiply(this.M(x, y, z, ry, rx, rz, s)); K.wp = (x, y, z) => { const v = new T.Vector3(x, y, z).applyMatrix4(Bb); return [v.x, v.y, v.z]; };
        this.groof(K, -3, 3, -2.5, 2.5, 3.2, 1.8, '#a8443a', K.H('#e6e2d8', 1.1), 0.4, 530);
        K.box(K.at(0, 1.5, 0), 6, 3.4, 5);
        K.B = Bsave; K.at = atSave; K.wp = wpSave;
        // the slipway: two timber rails on sleepers running down into the water, the lifeboat on its cradle
        const S0 = [8, 0.05, -1.5], S1 = [8, -1.2, -10], Ls = Math.hypot(S1[2] - S0[2], S1[1] - S0[1]), ss = Math.atan2(S0[1] - S1[1], S0[2] - S1[2]);
        for (const sx of [-1.1, 1.1]) this.add(K.S.wood, this.rbox(0.22, 0.2, Ls, 0.02), K.at(S0[0] + sx, (S0[1] + S1[1]) / 2 + 0.1, (S0[2] + S1[2]) / 2, 0, ss), K.H('#5a3c24', 1.1), 0.5);
        for (let k = 0; k < 11; k++) { const t = k / 10; this.add(K.S.wood, this.rbox(3.0, 0.14, 0.24, 0.02), K.at(S0[0], S0[1] + (S1[1] - S0[1]) * t - 0.05, S0[2] + (S1[2] - S0[2]) * t, 0, ss), this.vary(K.H('#6a4a32', 1.1), K.r(k, 540), 0.1), 0.5); }
        K.quad([6.5, 0.05, -1.5], [9.5, 0.05, -1.5], [9.5, -1.2, -10], [6.5, -1.2, -10]);
        { const F = K.at(8, 0.75, -4, Math.PI / 2), wood = K.H('#b58556', 1.1);
          this.hull(K, 'plain', F.clone(), 4.2, 1.5, 0.75, K.H('#e8702a', 1.1), K.H('#f2f2ee', 1.1));
          this.add(K.S.wood, this.rbox(3.9, 0.06, 0.08, 0.01), F.clone().multiply(this.M(0.05, 0.02, 0.72)), wood, 0.5); this.add(K.S.wood, this.rbox(3.9, 0.06, 0.08, 0.01), F.clone().multiply(this.M(0.05, 0.02, -0.72)), wood, 0.5);
          for (const x of [-1.1, -0.1, 0.9]) this.add(K.S.wood, this.rbox(0.28, 0.05, 1.3, 0.01), F.clone().multiply(this.M(x, -0.25, 0)), wood, 0.5);
          this.add(K.S.wood, this.rbox(3.2, 0.04, 1.0, 0.01), F.clone().multiply(this.M(-0.2, -0.6, 0)), K.H('#8a6a48', 1.1), 0.5);
          for (const sx of [-1.4, 1.4]) for (const sz of [-0.45, 0.45]) this.add(K.S.wood, this.rbox(0.2, 0.6, 0.12, 0.01), K.at(8 + sz, 0.05, -4 + sx), K.H('#5a3c24', 1.1), 0.5);
          K.box(F.clone().multiply(this.M(0, -0.35, 0)), 4.2, 0.8, 1.5); }
      }
      // life rings on posts, rocks
      for (const [x, z] of [[4.1, -3], [4.4, 3.2]]) { this.add(K.S.wood, this.rbox(0.14, 1.9, 0.14, 0.02), K.at(x, 0.95, z), K.H('#5a3c24', 1.1), 0.5);
        const g = new T.TorusGeometry(0.32, 0.08, 8, 24), ps = g.attributes.position, cl = []; this.add(K.S.plain, g, K.at(x, 1.5, z + 0.12), K.H('#f2f2ee', 1.1));
        for (let q = 0; q < 4; q++) this.add(K.S.plain, new T.TorusGeometry(0.32, 0.083, 8, 6, 0.4), K.at(x, 1.5, z + 0.12, 0, 0, q * Math.PI / 2 + 0.2), K.H('#d83a3a', 1.1)); }
      for (let k = 0; k < 7; k++) { const a = K.r(k, 550) * 6.28, d = K.r(k, 551) * 2, sc = 1.2 * (0.6 + K.r(k, 552) * 0.6); this.rock(K, K.at(-6 + Math.cos(a) * d, 0, 4 + Math.sin(a) * d, a), sc, sc * 0.55, sc * 0.8, this.sCol(K, K.H('#8a857c', 1.2), k, 553), 554 + k); K.box(K.at(-6 + Math.cos(a) * d, 0.1, 4 + Math.sin(a) * d), sc * 1.4, sc * 0.9, sc * 1.4); }
      K.light(0, ly + lh / 2, 0, 26, [1, 0.9, 0.6]);
    },

    // Watch keep: a square keep of laid stone with long-and-short quoins, string courses, arrow slits and an arched oak
    // door; a timber scaffold of plank ramps on posts climbing its four sides to a timber lookout on braces, under a
    // shingled pyramid roof with a weather vane; an iron beacon brazier with a fire, and long banners.
    tower(D, K, p) {
      const T = THREE, col = K.H('#aaa496', 1.25), colD = K.H('#968f82', 1.22), oak = K.H('#7a5232', 1.12), oakD = K.H('#5a3c24', 1.12), iron = K.H('#2f3440'), top = 13.75, hw = 3.0;
      // the keep: four faces of blocks over a solid core
      this.add(K.S.stone, new T.BoxGeometry(2 * hw - 0.5, top + 0.9, 2 * hw - 0.5), K.at(0, (top - 0.9) / 2, 0), [col[0] * 0.6, col[1] * 0.58, col[2] * 0.55, 1], 0.5);
      for (const [x0, z0, x1, z1, sd] of [[-hw + 0.5, hw - 0.4, hw - 0.5, hw - 0.4, 1], [hw - 0.4, hw - 0.5, hw - 0.4, -hw + 0.5, 2], [hw - 0.5, -hw + 0.4, -hw + 0.5, -hw + 0.4, 3], [-hw + 0.4, -hw + 0.5, -hw + 0.4, hw - 0.5, 4]])
        this.wall(K, x0, z0, x1, z1, 0.8, t => top, col, { seed: sd * 13, whole: true });
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (let k = 0, y = -0.9; y < top - 0.1; k++) { const h = Math.min(0.62, top - y), lng = k % 2 === 0;
        this.add(K.S.stone, this.rbox(lng ? 1.1 : 0.62, h - 0.035, lng ? 0.62 : 1.1, 0.03), K.at(sx * (hw - (lng ? 0.55 : 0.31) + 0.03), y + h / 2, sz * (hw - (lng ? 0.31 : 0.55) + 0.03)), this.sCol(K, colD, k, sx * 3 + sz + 20, y), 0.8); y += h; }
      for (const y of [4.6, 9.2]) for (let sd = 0; sd < 4; sd++) { const a = sd * Math.PI / 2; this.add(K.S.stone, this.rbox(2 * hw + 0.2, 0.22, 0.2, 0.03), K.at(Math.sin(a) * (hw + 0.05), y, Math.cos(a) * (hw + 0.05), a), colD, 0.8); }
      K.box(K.at(0, (top - 0.6) / 2, 0), 2 * hw + 0.1, top + 0.6, 2 * hw + 0.1);
      // arrow slits
      for (let k = 0; k < 3; k++) for (let sd = 0; sd < 4; sd++) { if (sd === 0 && k === 0) continue; const a = sd * Math.PI / 2, F = K.at(Math.sin(a) * (hw + 0.03), 5.6 + k * 3.0 - (k === 2 ? 0.6 : 0), Math.cos(a) * (hw + 0.03), a);
        this.add(K.S.plain, new T.BoxGeometry(0.12, 1.1, 0.04), F.clone(), K.H('#16130f'));
        for (const sx of [-1, 1]) this.add(K.S.stone, this.rbox(0.22, 1.3, 0.12, 0.02), F.clone().multiply(this.M(sx * 0.17, 0, 0)), colD);
        this.add(K.S.stone, this.rbox(0.6, 0.18, 0.14, 0.02), F.clone().multiply(this.M(0, 0.68, 0)), colD); this.add(K.S.stone, this.rbox(0.6, 0.12, 0.2, 0.02), F.clone().multiply(this.M(0, -0.65, 0.03)), colD); }
      // the door: an arch of wedge stones, a heavy oak door with iron bands and studs, a stone step
      { const F = K.at(0, 0, hw + 0.02), at = (x, y, z, ry = 0) => F.clone().multiply(this.M(x, y, z, ry)), R0 = 0.62, nV = 7;
        for (let k = 0; k < nV; k++) { const a0 = k / nV * Math.PI + 0.01, a1 = (k + 1) / nV * Math.PI - 0.01, ro = R0 + 0.42 + (k === 3 ? 0.12 : 0), sh = new T.Shape();
          sh.moveTo(Math.cos(a0) * R0, Math.sin(a0) * R0); sh.absarc(0, 0, R0, a0, a1, false); sh.lineTo(Math.cos(a1) * ro, Math.sin(a1) * ro); sh.absarc(0, 0, ro, a1, a0, true);
          const g = new T.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false, curveSegments: 4 }); this.add(K.S.stone, g, at(0, 1.7, -0.08), this.vary(colD, K.r(k, 300), 0.06), 0.8); }
        for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) this.add(K.S.stone, this.rbox(k % 2 ? 0.34 : 0.5, 0.55, 0.2, 0.02), at(sx * (R0 + (k % 2 ? 0.17 : 0.25)), 0.28 + k * 0.57, 0.02), this.vary(colD, K.r(k, 301 + sx), 0.06));
        const dsh = new T.Shape(); dsh.moveTo(-R0, 0); dsh.lineTo(R0, 0); dsh.lineTo(R0, 1.7); dsh.absarc(0, 1.7, R0, 0, Math.PI, false); dsh.lineTo(-R0, 0);
        this.add(K.S.wood, new T.ExtrudeGeometry(dsh, { depth: 0.08, bevelEnabled: false, curveSegments: 12 }), at(0, 0, -0.05), oakD, 0.5);
        for (let k = -2; k <= 2; k++) this.add(K.S.plain, new T.BoxGeometry(0.01, 2.0 - Math.abs(k) * 0.12, 0.02), at(k * 0.24, 1.0, 0.04), K.H('#3a2818'));
        for (const y of [0.45, 1.5]) { this.add(K.S.plain, new T.BoxGeometry(1.2, 0.07, 0.03), at(0, y, 0.045), iron); for (let k = -2; k <= 2; k++) this.add(K.S.plain, new T.SphereGeometry(0.03, 6, 4), at(k * 0.26, y, 0.065), iron); }
        this.add(K.S.plain, new T.TorusGeometry(0.08, 0.015, 6, 12), at(0.35, 1.05, 0.08), iron);
        this.add(K.S.stone, this.rbox(1.8, 0.22, 0.6, 0.03), at(0, 0.05, 0.28), colD); }
      // the scaffold: plank ramps up each side, landings on the corners
      const R = 4.4, pts = [[-R, 0, R], [R, 3.5, R], [R, 7, -R], [-R, 10.5, -R], [-R, top + 0.25, 3.4]];
      for (let i = 0; i < 4; i++) this.plankRamp(K, pts[i], pts[i + 1], 1.8, { seed: 310 + i * 20, t0: i ? 1.0 : 0, t1: i < 3 ? 1.0 : 0 });
      for (let i = 1; i < 4; i++) { const q = pts[i], sx = Math.sign(q[0]), sz = Math.sign(q[2]);
        this.deck(K, q[0] - 1, q[0] + 1, q[2] - 1, q[2] + 1, q[1], 330 + i);
        for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this.add(K.S.wood, this.rbox(0.2, q[1] + 1, 0.2, 0.02), K.at(q[0] + dx * 0.9, (q[1] - 1) / 2 - 0.2, q[2] + dz * 0.9), oakD, 0.6);
        this.rail(K, q[0] + sx, q[2] - sz, q[0] + sx, q[2] + sz, q[1], 340 + i); this.rail(K, q[0] - sx, q[2] + sz, q[0] + sx, q[2] + sz, q[1], 350 + i); }
      // the lookout: a deck on braces (the ramp comes up beside it on the -x side), rails, corner posts, the roof
      const y = top + 0.25;
      this.deck(K, -3.35, 4.8, -4.8, 4.8, y, 360); this.deck(K, -5.3, -3.35, 3.4, 5.3, y, 361);
      for (let k = 0; k < 6; k++) for (const sd of [0, 1, 2]) { const t = -2.5 + k, a = sd * Math.PI / 2 + Math.PI / 2, x = sd === 0 ? hw : sd === 1 ? t : t, z = sd === 0 ? t : sd === 1 ? -hw : hw;
        if (sd === 2 && t < -1) continue; const F = K.at(x, top - 1.0, z, sd === 0 ? Math.PI / 2 : sd === 1 ? Math.PI : 0); this.add(K.S.wood, this.rbox(0.14, 2.2, 0.14, 0.015), F.clone().multiply(this.M(0, 0, 0.8, 0, 0.75)), oakD, 0.6); }
      this.rail(K, -3.35, -4.8, 4.8, -4.8, y, 370); this.rail(K, 4.8, -4.8, 4.8, 4.8, y, 371); this.rail(K, 4.8, 4.8, -5.3, 4.8, y, 372); this.rail(K, -5.3, 5.3, -5.3, 3.4, y, 373); this.rail(K, -3.35, -4.8, -3.35, 3.4, y, 374);
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = sx < 0 ? -3.25 : 4.65, z = sz * 4.65; this.add(K.S.wood, this.rbox(0.28, 3.2, 0.28, 0.03), K.at(x, y + 1.6, z), oakD, 0.6); K.box(K.at(x, y + 1.6, z), 0.28, 3.2, 0.28); }
      for (const [x0, z0, x1, z1] of [[-3.25, -4.65, 4.65, -4.65], [4.65, -4.65, 4.65, 4.65], [4.65, 4.65, -3.25, 4.65], [-3.25, 4.65, -3.25, -4.65]]) { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0); this.add(K.S.wood, this.rbox(L + 0.3, 0.26, 0.24, 0.02), K.at((x0 + x1) / 2, y + 3.1, (z0 + z1) / 2, -a), oakD, 0.6); }
      { const cx = 0.7, ry = y + 3.2, hwR = 4.6, rh = 3.4, rows = 10; // shingled pyramid roof
        for (let sd = 0; sd < 4; sd++) { const a = sd * Math.PI / 2;
          for (let q = 0; q < rows; q++) { const t0 = q / rows, t1 = (q + 1.4) / rows, w0 = (hwR + 0.6) * (1 - t0), w1 = (hwR + 0.6) * (1 - Math.min(1, t1)), d0 = w0, d1 = w1;
            const sh = new T.Shape(); sh.moveTo(-w0, 0); sh.lineTo(w0, 0); sh.lineTo(w1, 1); sh.lineTo(-w1, 1); sh.lineTo(-w0, 0);
            const g = new T.ShapeGeometry(sh), ps = g.attributes.position; for (let i = 0; i < ps.count; i++) { const yy = ps.getY(i), d = d0 + (d1 - d0) * yy; ps.setXYZ(i, ps.getX(i), ry + rh * (t0 + (Math.min(1, t1) - t0) * yy) - (yy < 0.01 ? 0.06 : 0), d); }
            g.computeVertexNormals(); this.add(K.S.wood, g, K.at(cx, 0, 0, a), this.vary(K.H('#6a4a34', 1.05), K.r(q, 380 + sd), 0.1), 0.5);
            for (let k = -6; k <= 6; k++) { const x = k / 6 * w0 * 0.95; this.add(K.S.plain, new T.BoxGeometry(0.02, 0.05, 0.02), K.at(cx, 0, 0, a).multiply(this.M(x, ry + rh * t0 + 0.02, d0 - 0.02)), K.H('#3a281a')); } } }
        for (let sd = 0; sd < 4; sd++) { const a = sd * Math.PI / 2 + Math.PI / 4, L = Math.hypot(hwR + 0.6, hwR + 0.6), sl = Math.atan2(rh, L);
          this.add(K.S.wood, this.rbox(0.18, 0.14, L, 0.03), K.at(cx + Math.sin(a) * L / 2, ry + rh / 2 + 0.06, Math.cos(a) * L / 2, a, sl), oakD, 0.6); }
        this.add(K.S.plain, new T.CylinderGeometry(0.03, 0.03, 1.6, 6), K.at(cx, ry + rh + 0.7, 0), iron);
        this.add(K.S.plain, new T.SphereGeometry(0.08, 10, 8), K.at(cx, ry + rh + 0.15, 0), K.H('#b8913a'));
        const vs = new T.Shape(); vs.moveTo(-0.5, 0); vs.lineTo(0.2, 0); vs.lineTo(0.2, 0.18); vs.lineTo(0.5, 0.0); vs.lineTo(0.2, -0.18); vs.lineTo(0.2, 0); this.add(K.S.plain, new T.ShapeGeometry(vs), K.at(cx, ry + rh + 1.3, 0, 0.7), iron);
        this.add(K.S.plain, new T.BoxGeometry(0.9, 0.02, 0.02), K.at(cx, ry + rh + 1.05, 0), iron); this.add(K.S.plain, new T.BoxGeometry(0.02, 0.02, 0.9), K.at(cx, ry + rh + 1.05, 0), iron);
        const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [cx + a * (hwR + 0.6), ry - 0.06, b * (hwR + 0.6)]), Tp = [cx, ry + rh, 0];
        for (let k = 0; k < 4; k++) { const A = K.wp(...P[k]), Bq = K.wp(...P[(k + 1) % 4]), Cq = K.wp(...Tp); K.tris.push([A, Cq, Bq]); } }
      // the beacon: an iron brazier on three legs with logs and fire
      { const F = K.at(0.6, y, 0);
        for (let k = 0; k < 3; k++) { const a = k / 3 * 6.2832; this.add(K.S.plain, new T.CylinderGeometry(0.04, 0.05, 1.0, 6), F.clone().multiply(this.M(Math.cos(a) * 0.35, 0.45, Math.sin(a) * 0.35, 0, Math.sin(a) * 0.25, -Math.cos(a) * 0.25)), iron); }
        this.add(K.S.plain, this.lathe([[0.08, 0], [0.45, 0.1], [0.62, 0.35], [0.66, 0.42], [0.6, 0.42], [0.56, 0.36], [0.4, 0.16], [0.01, 0.12]], 18), F.clone().multiply(this.M(0, 0.85, 0)), iron, 'own');
        for (let k = 0; k < 5; k++) this.add(K.S.wood, new T.CylinderGeometry(0.06, 0.07, 0.8, 7), F.clone().multiply(this.M(0, 1.15, 0, k * 1.26, 0, 1.2)), oakD, 0.4);
        this.add(K.S.plain, new T.CircleGeometry(0.5, 16).rotateX(-Math.PI / 2), F.clone().multiply(this.M(0, 1.1, 0)), [1, 0.35, 0.08, 0.8]);
        this.fire(K, F.clone().multiply(this.M(0, 1.15, 0)), 0.42, 0.75, 14, 390);
        K.prism(0.6, y, 0, 0.66, 1.3, 10); }
      // long banners down the front, on iron rods
      for (const [x, c] of [[-1.6, '#8a2a2e'], [1.6, '#2a3e7a']]) { this.add(K.S.plain, new T.CylinderGeometry(0.03, 0.03, 1.5, 6).rotateZ(Math.PI / 2), K.at(x, 12.9, hw + 0.15), iron); for (const sx of [-0.75, 0.75]) this.add(K.S.plain, new T.SphereGeometry(0.05, 8, 6), K.at(x + sx, 12.9, hw + 0.15), K.H('#b8913a'));
        this.add(K.S.fabric, this.pennant(1.2, 4.6, 0.5, x), K.at(x, 12.85, hw + 0.12), K.H(c, 1.0), 'own'); }
      K.light(0.6, y + 1.6, 0, 12, [1, 0.7, 0.35]);
    },
    // Castle ruins: four curtain walls of laid stone (the back one whole with merlons, the left crumbling away, the right
    // broken through), a gatehouse with a voussoir arch and a rusted portcullis stuck half up, four round towers (one with a
    // slate cone, two broken), a timber walk-way along the back wall reached by a trestle ramp, a worn flagstone courtyard
    // with grass between the stones, a tree, ivy, torn banners, a fallen piece of tower and rubble.
    ruins(D, K, p) {
      const T = THREE, desert = p.b === 4, col = K.H(desert ? '#d8b878' : '#b0aa9c', desert ? 1.1 : 1.25), colD = K.H(desert ? BC.sandD : '#948d80', 1.22);
      const oak = K.H('#7a5232', 1.12), oakD = K.H('#5a3c24', 1.12), iron = K.H('#3a3530', 1.0), mortar = desert ? '#8a7650' : '#5e5a52';
      // the walls (same lines and heights as the plain ones)
      this.wall(K, -9, -9, 9, -9, 1.4, t => 6, col, { merl: 6, seed: 11, moss: !desert, mortar });
      this.wall(K, -9, 9, -9, -9, 1.4, t => 1.2 + t * 4.8 * (0.7 + 0.3 * Math.sin(t * 20)), col, { seed: 23, moss: !desert, mortar });
      this.wall(K, 9, -9, 9, 9, 1.4, t => t > 0.35 && t < 0.62 ? 0 : 5 - Math.abs(Math.sin(t * 9)) * 1.6, col, { seed: 37, moss: !desert, mortar });
      this.wall(K, -9, 9, 9, 9, 1.4, t => 5, col, { merl: 5, seed: 41, moss: !desert, mortar, gap: t => Math.abs(t - 0.5) < 0.13 });
      // the gatehouse: dressed jambs, an arch of wedge stones with a keystone, stone above, the portcullis in its groove
      for (const sx of [-1, 1]) { for (let k = 0; k < 7; k++) { const y = -0.5 + k * 0.53, w = k % 2 ? 0.55 : 0.8; this.add(K.S.stone, this.rbox(w, 0.5, 1.5, 0.03), K.at(sx * (2.1 + w / 2), y + 0.25, 9), this.vary(colD, K.r(k, sx + 60), 0.06)); }
        K.box(K.at(sx * 2.5, 1.35, 9), 0.8, 3.7, 1.5); }
      { const Rr = 2.1, w = 0.85, cy = 3.2, nV = 11;
        for (let k = 0; k < nV; k++) { const a0 = k / nV * Math.PI + 0.012, a1 = (k + 1) / nV * Math.PI - 0.012, key = k === (nV - 1) / 2, ro = Rr + w + (key ? 0.18 : 0), sh = new T.Shape();
          sh.moveTo(Math.cos(a0) * Rr, Math.sin(a0) * Rr); sh.absarc(0, 0, Rr, a0, a1, false); sh.lineTo(Math.cos(a1) * ro, Math.sin(a1) * ro); sh.absarc(0, 0, ro, a1, a0, true); sh.lineTo(Math.cos(a0) * Rr, Math.sin(a0) * Rr);
          const g = new T.ExtrudeGeometry(sh, { depth: 1.5, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1, curveSegments: 4 }); g.translate(0, 0, -0.75);
          this.add(K.S.stone, g, K.at(0, cy, 9), this.vary(colD, K.r(k, 70), 0.07), 0.8); }
        // the stone over the arch, up to the gatehouse top (a panel with the arch cut out, faced with blocks)
        const sh = new T.Shape(); sh.moveTo(-2.95, 0); sh.lineTo(-Rr - w, 0); sh.absarc(0, 0, Rr + w, Math.PI, 0, true); sh.lineTo(2.95, 0); sh.lineTo(2.95, 2.8); sh.lineTo(-2.95, 2.8); sh.lineTo(-2.95, 0);
        const g = new T.ExtrudeGeometry(sh, { depth: 1.38, bevelEnabled: false, curveSegments: 16 }); g.translate(0, 0, -0.69); this.add(K.S.plain, g, K.at(0, cy, 9), K.H(mortar));
        const at = (x, y, z) => K.at(x, y, z); let q = 0;
        for (let y = cy, r = 0; y < 6; y += 0.5, r++) for (let x = -2.95 - (r % 2) * 0.3; x < 2.95; q++) { const ww = 0.6 + K.r(q, 80) * 0.5, xa = Math.max(-2.95, x), xb = Math.min(2.95, x + ww); x += ww; if (xb - xa < 0.12) continue;
          const far = Math.min(Math.hypot(xa, y - cy), Math.hypot(xb, y - cy), Math.hypot((xa + xb) / 2, y - cy), Math.hypot(xa, y + 0.5 - cy), Math.hypot(xb, y + 0.5 - cy)); if (far < Rr + w + 0.05) continue;
          this.add(K.S.stone, this.rbox(xb - xa - 0.035, 0.465, 1.42 + (K.r(q, 81) - 0.5) * 0.05, 0.025), at((xa + xb) / 2, y + 0.25, 9), this.sCol(K, col, q, 82), 0.8); }
        // merlons on the gatehouse
        for (let k = 0; k < 4; k++) { const x = -2.6 + k * 1.73; this.add(K.S.stone, this.rbox(0.8, 0.8, 1.4, 0.03), K.at(x, 6.4, 9), this.vary(col, K.r(k, 83), 0.08)); }
        K.box(K.at(0, 4.6, 9), 5.9, 2.8, 1.5);
        const sh2 = []; for (let k = 0; k <= 12; k++) { const a = k / 12 * Math.PI; sh2.push([Math.cos(a) * Rr, cy + Math.sin(a) * Rr]); } // the arch's underside is solid too
        for (let k = 0; k < 12; k++) K.quad([sh2[k][0], sh2[k][1], 8.25], [sh2[k + 1][0], sh2[k + 1][1], 8.25], [sh2[k + 1][0], sh2[k + 1][1], 9.75], [sh2[k][0], sh2[k][1], 9.75]);
        // the portcullis: oak and iron lattice, pointed iron feet, rusted, stuck with its feet at 3.7 m
        for (let k = 0; k < 7; k++) { const x = -1.8 + k * 0.6; this.add(K.S.wood, new T.BoxGeometry(0.12, 2.0, 0.12), K.at(x, 4.7, 8.95), oakD, 0.5); this.add(K.S.plain, new T.ConeGeometry(0.08, 0.3, 4), K.at(x, 3.55, 8.95, 0.785, Math.PI), iron); }
        for (let k = 0; k < 3; k++) this.add(K.S.plain, new T.BoxGeometry(4.2, 0.1, 0.16), K.at(0, 4.0 + k * 0.6, 8.95), iron);
        for (const sx of [-1, 1]) this.add(K.S.plain, new T.BoxGeometry(0.14, 3.2, 0.24), K.at(sx * 2.12, 1.6, 8.95), K.H('#2a2724'));
      }
      // the towers (one with a slate cone)
      this.tower(K, -9, -9, 2.4, 9, col, false, 1, { h: 3.6, col: desert ? '#b8703a' : '#4c5668' });
      this.tower(K, 9, -9, 2.4, 4.5, col, true, 2); this.tower(K, -9, 9, 2.4, 7, col, false, 3); this.tower(K, 9, 9, 2.4, 2, col, true, 4);
      // the timber walk-way along the back wall: planks on beams set into the wall, posts and braces, a rail
      { const y = 6.05, z0 = -8.3, z1 = -6.2;
        for (let x = -8; x < 8 - 0.01; x += 0.32) this.add(K.S.wood, this.rbox(0.29, 0.07, z1 - z0, 0.012), K.at(x + 0.16, y - 0.035, (z0 + z1) / 2, 0, 0, (K.r(x * 10, 90) - 0.5) * 0.02), this.vary(oak, K.r(x * 10, 91), 0.1), 0.6);
        for (let k = 0; k <= 8; k++) { const x = -8 + k * 2; this.add(K.S.wood, this.rbox(0.22, 0.26, z1 - z0 + 0.6, 0.02), K.at(Math.min(7.85, x), y - 0.2, (z0 + z1) / 2 - 0.3), oakD, 0.6);
          if (k % 2 === 0) { this.add(K.S.wood, this.rbox(0.2, y - 0.2, 0.2, 0.02), K.at(Math.min(7.85, x), (y - 0.2) / 2 - 0.3, z1 - 0.15), oakD, 0.6);
            this.add(K.S.wood, this.rbox(0.12, 2.0, 0.12, 0.015), K.at(Math.min(7.85, x), y - 1.0, z1 - 0.9, 0, -0.78), oakD, 0.6); } }
        this.add(K.S.wood, this.rbox(16, 0.22, 0.2, 0.02), K.at(0, y - 0.2, z1 - 0.1), oakD, 0.6);
        for (let k = 0; k <= 8; k++) { const x = -8 + k * 2; if (x > 6.5) continue; this.add(K.S.wood, this.rbox(0.1, 1.0, 0.1, 0.015), K.at(x, y + 0.5, z1 - 0.06), oakD, 0.6); }
        this.add(K.S.wood, this.rbox(14.5, 0.1, 0.12, 0.02), K.at(-0.75, y + 1.0, z1 - 0.06), oak, 0.6);
        K.box(K.at(0, 5.825, (z0 + z1) / 2), 16, 0.45, z1 - z0);
        // the ramp up to it: planks across two stringers, on trestles
        const A = [7.5, 0, -6.2], Bp = [-3, 6, -6.2], L = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]), sl = Math.atan2(Bp[1] - A[1], A[0] - Bp[0]);
        for (let s = 0.15; s < L; s += 0.3) { const t = s / L, x = A[0] + (Bp[0] - A[0]) * t, yy = A[1] + (Bp[1] - A[1]) * t;
          this.add(K.S.wood, this.rbox(0.27, 0.06, 1.8, 0.012), K.at(x, yy - 0.03, -6.2, 0, 0, sl), this.vary(oak, K.r(s * 10, 92), 0.1), 0.6); }
        for (const sz of [-0.85, 0.85]) this.add(K.S.wood, this.rbox(L, 0.24, 0.12, 0.02), K.at((A[0] + Bp[0]) / 2, (A[1] + Bp[1]) / 2 - 0.17, -6.2 + sz, 0, 0, sl), oakD, 0.6);
        for (let k = 1; k < 4; k++) { const t = k / 4, x = A[0] + (Bp[0] - A[0]) * t, yy = A[1] + (Bp[1] - A[1]) * t;
          for (const sz of [-0.85, 0.85]) this.add(K.S.wood, this.rbox(0.18, yy + 0.4, 0.18, 0.02), K.at(x, (yy - 0.4) / 2 - 0.2, -6.2 + sz), oakD, 0.6);
          this.add(K.S.wood, this.rbox(0.14, 0.14, 1.9, 0.015), K.at(x, yy - 0.38, -6.2), oakD, 0.6);
          this.add(K.S.wood, this.rbox(0.1, 0.9, 0.1, 0.015), K.at(x, yy + 0.45, -6.2 + 0.88), oakD, 0.6); }
        this.add(K.S.plain, new T.CylinderGeometry(0.03, 0.03, L, 6).rotateZ(Math.PI / 2), K.at((A[0] + Bp[0]) / 2, (A[1] + Bp[1]) / 2 + 0.88, -6.2 + 0.88, 0, 0, sl), K.H('#c8b088'));
        K.quad([A[0], 0.0, -7.1], [Bp[0], 6.0, -7.1], [Bp[0], 6.0, -5.3], [A[0], 0.0, -5.3]);
        K.quad([A[0], -0.25, -5.3], [Bp[0], 5.75, -5.3], [Bp[0], 5.75, -7.1], [A[0], -0.25, -7.1]);
      }
      // the courtyard: worn flagstones in rows, some missing, grass in between
      { let q = 0;
        for (let z = -7.9; z < 7.6; q += 100) { const d = 0.6 + K.r(q, 100) * 0.35; let x = -7.9 + K.r(q, 101) * 0.4;
          while (x < 7.6) { const w = 0.55 + K.r(q, 102) * 0.75; q++;
            const cx = x + w / 2, cz = z + d / 2, keep = RbZone.fbm(cx * 0.35 + p.seed % 97, cz * 0.35, 1e6, 103, 2) + (Math.abs(cx) < 2.2 && cz > 0 ? 0.25 : 0) - Math.max(0, Math.max(Math.abs(cx), Math.abs(cz)) - 6) * 0.12;
            if (keep > 0.42 && !(Math.hypot(cx - 3, cz - 2) < 1.4)) {
              const hh = 0.1, y = -0.015 + (K.r(q, 104) - 0.5) * 0.03, c = this.vary(colD, K.r(q, 105), 0.1);
              this.add(K.S.stone, this.rbox(w - 0.07, hh, d - 0.07, 0.03), K.at(cx + (K.r(q, 109) - 0.5) * 0.06, y, cz + (K.r(q, 119) - 0.5) * 0.06, (K.r(q, 106) - 0.5) * 0.14, (K.r(q, 107) - 0.5) * 0.03, (K.r(q, 108) - 0.5) * 0.03), [c[0] * 1.05, c[1] * 1.05, c[2] * 1.03, 1], 0.9);
              const yt = y + hh / 2, a = w / 2 - 0.035, b = d / 2 - 0.035; K.quad([cx - a, yt, cz - b], [cx - a, yt, cz + b], [cx + a, yt, cz + b], [cx + a, yt, cz - b]);
            }
            x += w;
          }
          z += d;
        }
      }
      // the tree in the courtyard, set in a ring of stones
      { const c = K.wp(3, 0, 2); K.extra.push(this.tree(D, { x: c[0], y: c[1], z: c[2], s: 1.15, seed: 0.3 + (p.seed % 1000) / 4000, dk: { tree: 'leafy', k: 1, col: desert ? '#6a8a3a' : '#3f8a3e' } })); K.prism(3, -0.3, 2, 0.45, 5, 8);
        for (let k = 0; k < 11; k++) { const a = k / 11 * 6.2832; this.rock(K, K.at(3 + Math.cos(a) * 1.15, 0.05, 2 + Math.sin(a) * 1.15, a), 0.28, 0.18, 0.22, this.vary(colD, K.r(k, 110), 0.08), k + 110); } }
      // a fallen piece of a tower, lying on its side outside the wall, and rubble round the walls
      { const F = K.at(14, 1.6, 2, 0.4, 0, Math.PI / 2);
        this.add(K.S.plain, new T.CylinderGeometry(2.12, 2.12, 4.7, 24), F.clone(), K.H(mortar));
        for (let k = 0; k < 8; k++) for (let i = 0; i < 14; i++) { const th0 = (i + (k % 2) * 0.5) / 14 * 6.2832, dth = 6.2832 / 14; if (k === 7 && K.r(i, 120) > 0.5) continue;
          this.add(K.S.stone, new T.CylinderGeometry(2.2, 2.2, 0.565, 3, 1, false, th0 + 0.008, dth - 0.016), F.clone().multiply(this.M(0, -2.4 + k * 0.6 + 0.3, 0)), this.vary(col, K.r(i * 3 + k, 121), 0.09), 0.8); }
        for (const e of [-1, 1]) { this.add(K.S.plain, new T.CircleGeometry(2.05, 20).rotateX(e * -Math.PI / 2), F.clone().multiply(this.M(0, e * 2.36, 0)), K.H(mortar, 0.8)); // the broken ends: rubble core and loose stones
          for (let k = 0; k < 7; k++) { const a = K.r(k, 125 + e) * 6.28, d = K.r(k, 127 + e) * 1.6; this.rock(K, F.clone().multiply(this.M(Math.cos(a) * d, e * 2.4, Math.sin(a) * d)), 0.25, 0.2, 0.22, this.sCol(K, col, k, 128 + e), k + 128); } }
        K.box(F.clone(), 3.6, 4.8, 3.6);
        for (let k = 0; k < 9; k++) { const a = K.r(k, 130) * 6.28, d = 10.5 + K.r(k, 131) * 4, s = 0.6 + K.r(k, 132) * 0.6;
          this.rock(K, K.at(Math.cos(a) * d, -0.08, Math.sin(a) * d, a), s, 0.55, 0.6, this.vary(col, K.r(k, 133), 0.1), k + 130); K.box(K.at(Math.cos(a) * d, 0.15, Math.sin(a) * d, a), s * 1.3, 0.7, 1.0); }
        for (let k = 0; k < 40; k++) { const side = k % 4, t = K.r(k, 140) * 18 - 9, off = 0.9 + K.r(k, 141) * 1.3, sgn = K.r(k, 142) > 0.5 ? 1 : -1;
          const x = side < 2 ? t : (side === 2 ? 9 : -9) + sgn * off, z = side < 2 ? (side === 0 ? -9 : 9) + sgn * off : t; if (Math.abs(x) < 3 && z > 6) continue; const s = 0.12 + K.r(k, 143) * 0.22;
          this.add(K.S.stone, this.rbox(s * 2.4, s, s * 1.6, 0.03), K.at(x, s / 2 - 0.02, z, K.r(k, 144) * 3, (K.r(k, 145) - 0.5) * 0.4, (K.r(k, 146) - 0.5) * 0.4), this.vary(col, K.r(k, 147), 0.12), 0.8); }
      }
      // ivy and torn banners
      if (!desert) {
        this.ivy(K, K.at(-2, 6.8, -9.72, Math.PI), 14, 5.5, 14, 150); this.ivy(K, K.at(-9.72, 3.8, -3, -Math.PI / 2), 5, 3, 5, 151);
        this.ivy(K, K.at(-5.5, 5.8, 9.72), 6, 4.5, 6, 152); this.ivy(K, K.at(-9 - 1.7, 7, -9 - 1.7, -Math.PI * 0.75), 1.6, 6.2, 5, 153);
      }
      for (const [x, c, s] of [[-3.3, '#8a2a2e', 1], [3.7, '#2a3e7a', 2]]) {
        this.add(K.S.plain, new T.CylinderGeometry(0.03, 0.03, 1.7, 6).rotateZ(Math.PI / 2), K.at(x, 5.6, -8.2), iron);
        const g = this.pennant(1.4, 2.8 - s * 0.3, 0.45, s * 3), ps = g.attributes.position; for (let i = 0; i < ps.count; i++) if (ps.getY(i) < -1.6 && K.r(i, s + 160) > 0.5) ps.setY(i, ps.getY(i) + 0.35); g.computeVertexNormals(); // torn at the bottom
        this.add(K.S.fabric, g, K.at(x, 5.55, -8.18), K.H(c, 1.0), 'own');
      }
      // torches at the gate
      this.torchPost(K, -3.6, 10.5, 1.9, 1); this.torchPost(K, 3.6, 10.5, 1.9, 2);
      K.light(0, 2.4, 10.5, 9, [1, 0.7, 0.35]);
    },
  },
});
