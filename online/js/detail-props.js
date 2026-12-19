// Detailed versions of the big things you walk past, for the detailed world (js/detail-world.js, owner only).
// Same sizes and places as the plain ones (their collisions stay as they were), only drawn in fine detail:
// the main plaza (single paving stones, a carved fountain, slatted benches, planted planters, iron lamps, the stone arch)
// and Tobin's hot air balloon (sewn fabric gores with tapes, a woven wicker basket, real ropes, a burner with gas bottles).
const DetailProps = window.DetailProps = {
  // ---------- building blocks ----------
  batch() { return { P: [], N: [], U: [], C: [], I: [] }; },
  // put any shape into a batch: moved by m (a THREE.Matrix4), one colour (alpha 0.8 = glows), pictures laid on by the world
  add(b, geo, m, col, uvs = 1) {
    const T = THREE, g = geo.index ? geo : geo, pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, base = b.P.length / 3;
    const v = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m); n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
      b.P.push(v.x, v.y, v.z); b.N.push(n.x, n.y, n.z);
      if (uvs === 'own' && uv) b.U.push(uv.getX(i), uv.getY(i));
      else { const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z); if (ay >= ax && ay >= az) b.U.push(v.x / uvs, v.z / uvs); else if (ax >= az) b.U.push(v.z / uvs, v.y / uvs); else b.U.push(v.x / uvs, v.y / uvs); }
      b.C.push(col[0], col[1], col[2], col[3] ?? 1);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) b.I.push(base + g.index.getX(i)); else for (let i = 0; i < pos.count; i++) b.I.push(base + i);
    geo.dispose();
  },
  mesh(b, mat) {
    const T = THREE, g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(b.P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(b.C, 4));
    g.setIndex(b.P.length / 3 > 65535 ? new T.Uint32BufferAttribute(b.I, 1) : new T.Uint16BufferAttribute(b.I, 1)); g.computeBoundingSphere();
    const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  },
  M(x, y, z, ry = 0, rx = 0, rz = 0, s = 1) { const T = THREE; return new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(...(typeof s === 'number' ? [s, s, s] : s))); },
  // a box with softly rounded edges (w along x, h up, d along z), its middle at 0
  rbox(w, h, d, r) {
    const T = THREE; r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
    const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r;
    s.moveTo(-x, -h / 2); s.lineTo(x, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -y); s.lineTo(w / 2, y); s.quadraticCurveTo(w / 2, h / 2, x, h / 2); s.lineTo(-x, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, y); s.lineTo(-w / 2, -y); s.quadraticCurveTo(-w / 2, -h / 2, -x, -h / 2);
    const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: 0, bevelSegments: 2, curveSegments: 2 });
    g.translate(0, 0, -(d - 2 * r) / 2); return g;
  },
  lathe(prof, seg = 48) { return new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(0.0001, r), y)), seg); },
  hex(h, k = 1, a = 1) { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255 * k, (n >> 8 & 255) / 255 * k, (n & 255) / 255 * k, a]; },
  vary(c, r, amt = 0.07) { const k = 1 + (r - 0.5) * 2 * amt; return [c[0] * k, c[1] * k, c[2] * k, c[3] ?? 1]; },
  // ---------- pictures (as painted; height in the alpha for the bumps) ----------
  stonePics() { // pale speckled limestone: fine grain, little pits, faint veins
    return RbZone.paint(256, 256, (u, v) => {
      const big = RbZone.fbm(u * 4, v * 4, 4, 601, 4), fine = RbZone.vn(u * 140, v * 140, 140, 603), vein = Math.abs(RbZone.fbm(u * 3, v * 3, 3, 605, 4) - 0.5);
      let k = 0.86 + (big - 0.5) * 0.14 + (fine - 0.5) * 0.08, h = 0.55 + (big - 0.5) * 0.3 + (fine - 0.5) * 0.25;
      if (vein < 0.012) { k -= 0.07; h -= 0.1; }
      const pit = RbZone.h2(Math.floor(u * 90), Math.floor(v * 90), 607); if (pit > 0.985) { k -= 0.18; h -= 0.4; }
      return [k * 255, k * 252, k * 246, h];
    }, 5, true);
  },
  woodPics() { // planks: long grain, a few knots
    return RbZone.paint(128, 512, (u, v) => {
      const w = RbZone.fbm(u * 3, v * 1, 3, 611, 3) * 0.6, gr = Math.sin((u * 26 + w * 8) * 3.1416) * 0.5 + 0.5, fine = RbZone.vn(u * 90, v * 6, 90, 613);
      let k = 0.72 + gr * 0.18 + (fine - 0.5) * 0.1, h = 0.5 + gr * 0.25;
      const kx = u - 0.5, ky = (v * 4 % 1) - 0.5, kn = Math.hypot(kx * 3, ky); if (kn < 0.08 && RbZone.h2(Math.floor(v * 4), 1, 615) > 0.5) { k *= 0.6 + kn * 3; h -= 0.3; }
      return [k * 255, k * 240, k * 218, h];
    }, 4, true);
  },
  fabricPics() { // balloon cloth: a fine weave, with a stitched seam down both edges of the picture
    return RbZone.paint(128, 128, (u, v) => {
      const wx = Math.sin(u * 128 * 3.1416) * 0.5 + 0.5, wy = Math.sin(v * 128 * 3.1416) * 0.5 + 0.5;
      let k = 0.9 + (wx * wy - 0.25) * 0.08 + (RbZone.vn(u * 20, v * 20, 20, 621) - 0.5) * 0.05, h = 0.5 + wx * wy * 0.2;
      const e = Math.min(u, 1 - u); if (e < 0.04) { k *= 0.86; h -= 0.15; if (e > 0.012 && e < 0.024 && (v * 32 % 1) < 0.55) { k *= 0.82; h += 0.35; } } // the seam and its stitches
      return [k * 255, k * 252, k * 246, h];
    }, 3, true);
  },
  wickerPics() { // woven willow: thick strands over and under the uprights
    return RbZone.paint(128, 128, (u, v) => {
      const row = Math.floor(v * 16), fv = v * 16 % 1, col = Math.floor(u * 8), fu = u * 8 % 1, over = (row + col) % 2 === 0;
      let h = Math.sin(fv * 3.1416) * (over ? 1 : 0.55) * (0.8 + Math.sin(fu * 3.1416) * 0.2);
      if (fu < 0.1 || fu > 0.9) h = Math.max(h, over ? 0.2 : 0.7);
      const k = 0.55 + h * 0.4 + (RbZone.vn(u * 60, v * 60, 60, 631) - 0.5) * 0.08;
      return [k * 255, k * 220, k * 160, h];
    }, 4, true);
  },
  // the plain materials used for props: the detailed world's own shader, without its circle (always drawn)
  mats(D) {
    if (this.MT) return this.MT;
    const T = THREE, zone = { value: new T.Vector4(0, 0, 1e9, 1) };
    const mk = (map, bump, spec) => D.mk(map ? 3 : 0, { map, bump, spec, zone, side: T.DoubleSide });
    const st = this.stonePics(), wd = this.woodPics(), fb = this.fabricPics(), wk = this.wickerPics();
    for (const p of [st, wd, fb, wk]) { p.map.magFilter = T.LinearFilter; }
    return this.MT = { stone: mk(st.map, 0.035, 0.05), wood: mk(wd.map, 0.03, 0.08), fabric: mk(fb.map, 0.02, 0.1), wicker: mk(wk.map, 0.09, 0.02), plain: mk(null, 0, 0.35) };
  },
  // ---------- the main plaza ----------
  plaza(D, y) {
    const T = THREE, MT = this.mats(D), H = this.hex.bind(this), S = { stone: this.batch(), wood: this.batch(), plain: this.batch() }, M = this.M.bind(this), r01 = (a, b, s) => RbZone.h2(a | 0, b | 0, s);
    // the paving: every stone laid on its own, a hair apart, each a little different in shade and height
    const ringR = [0, 5.2, 8.5, 12, 16, 20.5, 23.5], yy = y + 0.16;
    this.add(S.plain, new T.CircleGeometry(23.55, 96).rotateX(-Math.PI / 2), M(0, yy - 0.005, 0), H('#4a4640'));
    for (let r = 1; r < ringR.length - 1; r++) {
      const r0 = ringR[r], r1 = ringR[r + 1], rows = Math.max(1, Math.round((r1 - r0) / 0.6));
      for (let w = 0; w < rows; w++) {
        const ra = r0 + (r1 - r0) * w / rows, rb = r0 + (r1 - r0) * (w + 1) / rows, rm = (ra + rb) / 2, n = Math.round(6.2832 * rm / 0.75), off = (w % 2) * 0.5;
        for (let q = 0; q < n; q++) {
          const a0 = (q + off) / n * 6.2832, a1 = (q + 1 + off) / n * 6.2832, k = Math.floor(((a0 + a1) / 2 % 6.2832) / 6.2832 * 24);
          const c0 = r === ringR.length - 2 ? H(BC.stoneD) : r === 1 ? H(k % 2 ? '#48d6ac' : '#2fae8a') : H((k + r) % 2 ? '#d8d2c4' : '#c8c0b0');
          const col = this.vary([c0[0] * 1.12, c0[1] * 1.12, c0[2] * 1.12, 1], r01(q, w * 31 + r * 977, 641), 0.06);
          this.stone(S.stone, ra + 0.012, rb - 0.012, a0 + 0.012 / rm, a1 - 0.012 / rm, yy - 0.01, 0.022 + r01(q, w + r * 37, 643) * 0.012, (r01(q, w, 645) - 0.5) * 0.01, col);
        }
      }
    }
    // the fountain: a carved pool wall with a moulded rim, fluted columns, two bowls with lips, glowing water and the orb
    const sL = H(BC.stoneL, 1.12), sM = H(BC.stone, 1.12), glowW = [0.36, 0.74, 0.96, 0.8];
    this.add(S.stone, this.lathe([[4.6, -0.2], [4.6, 0.62], [4.68, 0.7], [4.68, 0.78], [4.84, 0.8], [4.86, 0.9], [4.8, 0.98], [4.25, 0.98], [4.2, 0.9], [4.2, 0.62]], 96), M(0, y, 0), sL);
    this.add(S.plain, new T.CircleGeometry(4.21, 64).rotateX(-Math.PI / 2), M(0, y + 0.64, 0), glowW);
    this.flutes(S.stone, 0, y + 0.6, 0, 0.7, 0.55, 1.4, 16, sL);
    this.add(S.stone, this.lathe([[0.4, 0], [0.9, 0.08], [1.5, 0.22], [1.9, 0.36], [2.08, 0.5], [2.12, 0.6], [2.04, 0.64], [1.82, 0.6], [0.6, 0.42], [0, 0.4]], 64), M(0, y + 2.0, 0), sM);
    this.add(S.plain, new T.CircleGeometry(1.8, 48).rotateX(-Math.PI / 2), M(0, y + 2.56, 0), glowW);
    this.flutes(S.stone, 0, y + 2.4, 0, 0.32, 0.26, 1.3, 12, sL);
    this.add(S.stone, this.lathe([[0.25, 0], [0.6, 0.1], [0.95, 0.24], [1.1, 0.4], [1.08, 0.46], [0.9, 0.44], [0.3, 0.3], [0, 0.3]], 48), M(0, y + 3.6, 0), sM);
    this.add(S.plain, new T.SphereGeometry(0.6, 40, 24), M(0, y + 4.6, 0), [0.56, 0.96, 1, 0.8]);
    // six benches: slatted seats and backs on cast-iron sides, six planters with plants and flowers, six iron lamps
    const iron = H('#3a3f55', 1.05), wood = H(BC.woodL, 1.2), plants = [];
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * 6.2832, bx = Math.cos(a) * 9.2, bz = Math.sin(a) * 9.2, ry = -a + Math.PI / 2, B = M(bx, y, bz, ry);
      const at = (x, yy2, z, rx = 0) => B.clone().multiply(M(x, yy2, z, 0, rx));
      for (let s = 0; s < 4; s++) this.add(S.wood, this.rbox(2.6, 0.045, 0.13, 0.015), at(0, 0.53, -0.24 + s * 0.155), this.vary(wood, r01(k, s, 651)), 1.2);
      for (let s = 0; s < 3; s++) this.add(S.wood, this.rbox(2.6, 0.13, 0.045, 0.015), at(0, 0.72 + s * 0.17, 0.3, -0.12), this.vary(wood, r01(k, s + 9, 651)), 1.2);
      for (const sx of [-1.05, 1.05]) { // the iron side: leg, arm rest and back support in one curved piece
        const path = new T.CatmullRomCurve3([[0, 0, -0.26], [0, 0.48, -0.24], [0, 0.5, 0.1], [0, 0.45, 0.28], [0, 0.9, 0.34], [0, 1.3, 0.4]].map(p => new T.Vector3(...p)));
        this.add(S.plain, new T.TubeGeometry(path, 24, 0.035, 6), at(sx, 0, 0), iron);
        const arm = new T.CatmullRomCurve3([[0, 0, 0.3], [0, 0.4, 0.26], [0, 0.7, 0.05], [0, 0.72, -0.25], [0, 0.6, -0.32]].map(p => new T.Vector3(...p)));
        this.add(S.plain, new T.TubeGeometry(arm, 20, 0.03, 6), at(sx, 0, 0), iron);
        this.add(S.plain, new T.CylinderGeometry(0.05, 0.06, 0.04, 8), at(sx, 0.02, -0.26), iron); this.add(S.plain, new T.CylinderGeometry(0.05, 0.06, 0.04, 8), at(sx, 0.02, 0.3), iron);
      }
      // a planter: a stone trough with a cap, dark soil, plants and flowers growing out
      const a2 = a + Math.PI / 6, px = Math.cos(a2) * 14, pz = Math.sin(a2) * 14, P = M(px, y, pz, -a2), pat = (x, yy2, z) => P.clone().multiply(M(x, yy2, z));
      this.add(S.stone, this.rbox(2.6, 0.62, 1.6, 0.06), pat(0, 0.31, 0), sL); this.add(S.stone, this.rbox(2.76, 0.1, 1.76, 0.04), pat(0, 0.66, 0), sM);
      this.add(S.plain, new T.PlaneGeometry(2.3, 1.3).rotateX(-Math.PI / 2), pat(0, 0.69, 0), H('#4a3424'));
      const v = new T.Vector3(); for (let q = 0; q < 26; q++) { const lx = (r01(k, q, 661) - 0.5) * 2.1, lz = (r01(k, q, 662) - 0.5) * 1.1; v.set(lx, 0.69, lz).applyMatrix4(P); plants.push([v.x, v.y, v.z, r01(k, q, 663), (k + q) % 6]); }
      // a lamp: a fluted base, a tapering post with rings, a four-sided lantern with glowing glass and a little roof
      const a3 = a + 0.26, lx = Math.cos(a3) * 21.5, lz = Math.sin(a3) * 21.5, L = M(lx, y, lz, -a3), lat = (x, yy2, z, ry2 = 0) => L.clone().multiply(M(x, yy2, z, ry2));
      this.add(S.plain, this.lathe([[0.34, 0], [0.34, 0.08], [0.28, 0.12], [0.26, 0.32], [0.2, 0.38], [0.13, 0.42], [0.11, 0.5], [0.1, 3.9], [0.13, 3.95], [0.13, 4.0], [0.2, 4.05], [0.2, 4.1], [0, 4.1]], 20), lat(0, 0, 0), iron, 'own');
      for (const ry2 of [0, Math.PI / 2]) this.add(S.plain, new T.BoxGeometry(0.66, 0.05, 0.05), lat(0, 4.12, 0, ry2), iron);
      for (let c = 0; c < 4; c++) { const ca = c * Math.PI / 2 + Math.PI / 4; this.add(S.plain, new T.BoxGeometry(0.04, 0.62, 0.04), lat(Math.cos(ca) * 0.3, 4.48, Math.sin(ca) * 0.3), iron); }
      this.add(S.plain, new T.BoxGeometry(0.54, 0.56, 0.54), lat(0, 4.48, 0), [1, 0.92, 0.66, 0.8]);
      this.add(S.plain, new T.ConeGeometry(0.5, 0.36, 4, 1).rotateY(Math.PI / 4), lat(0, 4.97, 0), iron); this.add(S.plain, new T.SphereGeometry(0.06, 10, 8), lat(0, 5.18, 0), iron);
    }
    // the welcome arch: pillars of laid stone blocks, teal caps, a ring of wedge stones, the glowing keystone light
    const sa = Math.atan2(STATION.z, STATION.x), AR = M(Math.cos(sa) * 26, y, Math.sin(sa) * 26, -sa + Math.PI / 2), aat = (x, yy2, z, rz = 0) => AR.clone().multiply(M(x, yy2, z, 0, 0, rz));
    for (const sx of [-4.6, 4.6]) {
      this.add(S.stone, this.rbox(1.6, 0.6, 1.6, 0.06), aat(sx, 0.3, 0), H(BC.stoneD, 1.12));
      for (let c = 0; c < 8; c++) { const hh = 4.6 / 8; this.add(S.stone, this.rbox(1.2 - (c % 2) * 0.04, hh - 0.03, 1.2 - (c % 2) * 0.04, 0.05), aat(sx, 0.6 + hh * (c + 0.5), 0), this.vary(sL, r01(c, sx > 0 ? 1 : 2, 671))); }
      this.add(S.stone, this.rbox(1.5, 0.4, 1.5, 0.05), aat(sx, 5.4, 0), H('#48d6ac', 1.1));
    }
    for (let q = 0; q < 9; q++) { // each wedge stone shaped to the curve (the arch is squashed to 0.62 high, like the plain one)
      const a0 = Math.PI * q / 9 + 0.006, a1 = Math.PI * (q + 1) / 9 - 0.006, r0 = 4.0, r1 = 5.3, P = (a, r) => new T.Vector2(-Math.cos(a) * r, 5.6 + Math.sin(a) * r * 0.62);
      const sh = new T.Shape([P(a0, r0), P(a1, r0), P(a1, r1), P(a0, r1)]), g = new T.ExtrudeGeometry(sh, { depth: 1.0, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 1 }); g.translate(0, 0, -0.5);
      this.add(S.stone, g, AR.clone(), H(q % 2 ? '#48d6ac' : '#2fae8a', 1.1));
    }
    this.add(S.plain, new T.SphereGeometry(0.5, 32, 20), aat(0, 9.4, 0), [1, 0.86, 0.5, 0.8]);
    const out = [this.mesh(S.stone, MT.stone), this.mesh(S.wood, MT.wood), this.mesh(S.plain, MT.plain)];
    out[0].castShadow = true;
    // the plants in the planters: leaf sprays and meadow flowers from the detailed world
    const lf = [], fl = [], Q = new T.Quaternion(), E = new T.Euler(), Mx = new T.Matrix4(), V = new T.Vector3(), Sc = new T.Vector3(), Cl = new T.Color();
    for (const [x, yy2, z, r, kc] of plants) {
      for (let q = 0; q < 5; q++) { const rr = RbZone.h2(Math.floor(x * 100), q, Math.floor(r * 1000)); E.set(-0.4 - rr * 0.5, q * 1.26 + r * 6, 0, 'YXZ'); Q.setFromEuler(E); V.set(x, yy2, z); Sc.setScalar(0.26 + rr * 0.12); Mx.compose(V, Q, Sc); lf.push(Mx.clone()); }
      if (r > 0.45) fl.push([x, yy2 + 0.24 + r * 0.08, z, kc]);
    }
    if (lf.length) { const im = new T.InstancedMesh(D.mats.cardGeo, this.cardMat(D, 'leaf'), lf.length); lf.forEach((m, i) => { im.setMatrixAt(i, m); Cl.setRGB(0.42, 0.72, 0.4); im.setColorAt(i, Cl); }); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; out.push(im); }
    if (fl.length) { const im = new T.InstancedMesh(D.mats.headGeo.clone(), this.cardMat(D, 'flower'), fl.length), uvo = new Float32Array(fl.length * 2), at = [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]];
      fl.forEach(([x, yy2, z, kc], i) => { E.set((i % 5 - 2) * 0.12, i * 2.3, 0, 'YXZ'); Q.setFromEuler(E); V.set(x, yy2, z); Sc.set(0.11, 1, 0.11); Mx.compose(V, Q, Sc); im.setMatrixAt(i, Mx); Cl.setRGB(1, 1, 1); im.setColorAt(i, Cl); uvo[i * 2] = at[kc % 4][0]; uvo[i * 2 + 1] = at[kc % 4][1]; });
      im.geometry.setAttribute('aUvOff', new T.InstancedBufferAttribute(uvo, 2)); im.frustumCulled = false; out.push(im); }
    return out;
  },
  // ---------- the plaza hall: the plaza becomes a real building ----------
  // a 16-sided hall round the paving: stone walls with four arched doorways (one lined up with the station arch) and tall
  // arched windows between, pilasters and a cornice, then a shallow glass dome on iron ribs with a little lantern on top.
  // Returns the meshes and the wall triangles (so you can't roll through the walls).
  hall(D, y, sa) {
    const T = THREE, MT = this.mats(D), H = this.hex.bind(this), M = this.M.bind(this), S = { stone: this.batch(), glass: this.batch(), iron: this.batch() }, tris = [];
    const N = 16, R = 25, TH = 0.8, WH = 9.2, step = 6.2832 / N, chord = 2 * R * Math.sin(step / 2) + 0.02, wall = H('#e6dfcf', 1.22), base = H(BC.stoneD, 1.1), trim = H('#c9c2b2', 1.1);
    const glass = [0.62, 0.78, 0.86, 0.22], iron = H('#2f3440', 1.05);
    const panel = (w, h, hole) => { // a flat wall panel with an arched opening cut out
      const sh = new T.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h); sh.lineTo(-w / 2, h); sh.lineTo(-w / 2, 0);
      if (hole) { const [hw, y0, y1] = hole, hp = new T.Path(); hp.moveTo(-hw / 2, y0); hp.lineTo(hw / 2, y0); hp.lineTo(hw / 2, y1 - hw / 2); hp.absarc(0, y1 - hw / 2, hw / 2, 0, Math.PI, false); hp.lineTo(-hw / 2, y0); sh.holes.push(hp); }
      const g = new T.ExtrudeGeometry(sh, { depth: TH, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1, curveSegments: 16 }); g.translate(0, 0, -TH / 2); return g;
    };
    const tri = (a, b, c) => tris.push([a, b, c]);
    for (let i = 0; i < N; i++) {
      const a = sa + i * step, cx = Math.cos(a) * R, cz = Math.sin(a) * R, ry = -a + Math.PI / 2, door = i % 4 === 0;
      // the panel stands across the bay, facing the middle
      const B = M(cx, y, cz, ry), at = (x, yy, z, o = {}) => B.clone().multiply(M(x, yy, z, o.ry || 0));
      const dw = 5.2, dh = 6.6, ww = 2.6;
      this.add(S.stone, panel(chord, WH, door ? [dw, 0, dh] : [ww, 2.2, 7.4]), B.clone(), wall, 1.6);
      // a plinth and a cornice along the bay, a sill or step, a keystone over the opening
      const segs = door ? [[-chord / 2, -dw / 2], [dw / 2, chord / 2]] : [[-chord / 2, chord / 2]];
      for (const [x0, x1] of segs) this.add(S.stone, this.rbox(x1 - x0, 0.9, TH + 0.3, 0.05), at((x0 + x1) / 2, 0.45, 0), base);
      this.add(S.stone, this.rbox(chord + 0.1, 0.35, TH + 0.5, 0.06), at(0, WH - 0.1, 0), trim); this.add(S.stone, this.rbox(chord + 0.05, 0.2, TH + 0.3, 0.04), at(0, WH - 0.5, 0), trim);
      if (door) { this.add(S.stone, this.rbox(dw + 0.6, 0.08, TH + 0.6, 0.02), at(0, 0.04, 0), base); this.add(S.stone, this.rbox(0.7, 0.9, TH + 0.2, 0.05), at(0, dh + 0.25, 0), trim); }
      else { this.add(S.stone, this.rbox(ww + 0.5, 0.16, TH + 0.4, 0.04), at(0, 2.14, 0), trim); this.add(S.stone, this.rbox(0.5, 0.7, TH + 0.2, 0.05), at(0, 7.6, 0), trim);
        // the window: iron frame bars and glass
        const gs = new T.Shape(); gs.moveTo(-ww / 2, 2.2); gs.lineTo(ww / 2, 2.2); gs.lineTo(ww / 2, 7.4 - ww / 2); gs.absarc(0, 7.4 - ww / 2, ww / 2, 0, Math.PI, false); gs.lineTo(-ww / 2, 2.2);
        this.add(S.glass, new T.ShapeGeometry(gs, 12), at(0, 0, 0), glass);
        this.add(S.iron, new T.BoxGeometry(0.06, 5.2, 0.08), at(0, 4.8, 0), iron); for (const yy of [3.5, 4.8, 6.1]) this.add(S.iron, new T.BoxGeometry(ww, 0.06, 0.08), at(0, yy, 0), iron); }
      // a pilaster at each corner of the hall
      const pa = a + step / 2, px = Math.cos(pa) * (R + 0.15) / Math.cos(step / 2), pz = Math.sin(pa) * (R + 0.15) / Math.cos(step / 2);
      this.add(S.stone, this.rbox(1.1, WH + 0.2, 1.3, 0.06), M(px, y + (WH + 0.2) / 2, pz, -pa + Math.PI / 2), trim);
      this.add(S.stone, this.rbox(1.4, 0.5, 1.6, 0.06), M(px, y + 0.25, pz, -pa + Math.PI / 2), base);
      // the wall's collision: the bay's chord, leaving the doorway open
      const P = (x, yy) => { const v = new T.Vector3(x, yy, 0).applyMatrix4(B); return [v.x, v.y, v.z]; };
      for (const [x0, x1] of segs) { const A = P(x0, 0), Bq = P(x1, 0), C = P(x1, WH), Dq = P(x0, WH); tri(A, Bq, C); tri(A, C, Dq); }
      if (door) { const A = P(-dw / 2, dh), Bq = P(dw / 2, dh), C = P(dw / 2, WH), Dq = P(-dw / 2, WH); tri(A, Bq, C); tri(A, C, Dq); }
    }
    // the dome: glass panes between iron ribs, a ring beam where it sits on the walls, a lantern at the top
    const rise = 7.5, SR = (R * R + rise * rise) / (2 * rise), cy = y + WH + 0.2 + rise - SR, th = Math.asin(R / SR);
    this.add(S.glass, new T.SphereGeometry(SR, 64, 16, 0, 6.2832, 0.05, th - 0.05), M(0, cy, 0), glass);
    this.add(S.stone, this.lathe([[R + 0.7, 0], [R + 0.7, 0.5], [R + 0.4, 0.7], [R - 0.5, 0.7], [R - 0.5, 0], [R + 0.7, 0]], 64), M(0, y + WH, 0), trim);
    for (let k = 0; k < N; k++) { const a = sa + k * step + step / 2, pts = []; for (let q = 0; q <= 16; q++) { const t = 0.05 + (th - 0.05) * q / 16; pts.push(new T.Vector3(Math.cos(a) * Math.sin(t) * SR, cy + Math.cos(t) * SR, Math.sin(a) * Math.sin(t) * SR)); }
      this.add(S.iron, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, 0.09, 6), new T.Matrix4(), iron); }
    for (const t of [th * 0.35, th * 0.62, th * 0.85]) this.add(S.iron, new T.TorusGeometry(Math.sin(t) * SR, 0.07, 6, 96).rotateX(Math.PI / 2), M(0, cy + Math.cos(t) * SR, 0), iron);
    const top = cy + SR; this.add(S.iron, this.lathe([[2.4, 0], [2.4, 0.25], [1.6, 0.35], [1.6, 1.6], [1.9, 1.7], [1.2, 2.4], [0.2, 2.7], [0.05, 3.2], [0, 3.2]], 32), M(0, top - 0.3, 0), iron, 'own');
    // the glass lets the light through: it casts no shadow, the iron ribs and frames do
    const out = [this.mesh(S.stone, MT.stone), this.mesh(S.iron, MT.plain), this.mesh(S.glass, MT.glass || this.glassMat(D, MT))];
    out[2].castShadow = false; out[2].renderOrder = 5;
    return { objs: out, tris };
  },
  // see-through glass (and the iron drawn with it): alpha below 0.5 in the colour makes it see-through, like the world's own glass
  glassMat(D, MT) {
    const m = D.mk(0, { zone: { value: new THREE.Vector4(0, 0, 1e9, 1) }, side: THREE.DoubleSide, spec: 0.6 }); m.transparent = true; m.depthWrite = true;
    m.uniforms.uMask.value = 0; m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor;
    MT.glass = m; return m;
  },
  // card materials (leaves, flowers) that ignore the detailed world's circle
  cardMat(D, k) { this.CM = this.CM || {}; if (!this.CM[k]) this.CM[k] = D.mk(2, { map: D.mats.tex[k], side: THREE.DoubleSide, atlas: k === 'flower', zone: { value: new THREE.Vector4(0, 0, 1e9, 1) } }); return this.CM[k]; },
  // one paving stone: a curved slab with bevelled edges
  stone(b, ra, rb, a0, a1, y0, h, tilt, col) {
    const seg = Math.max(2, Math.round((a1 - a0) * rb / 0.25)), bv = 0.03, top = y0 + h, P = [], base = b.P.length / 3;
    const pt = (r, a, yy) => [Math.cos(a) * r, yy + tilt * (r - (ra + rb) / 2), Math.sin(a) * r];
    // rows of points: inner foot, inner top, outer top, outer foot; across the arc, plus the two end caps
    const rings = [[ra, y0], [ra + bv, top], [rb - bv, top], [rb, y0]], db = bv / ((ra + rb) / 2);
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, aF = a0 + (a1 - a0) * t, aT = a0 + db + (a1 - a0 - 2 * db) * t;
      for (let j = 0; j < 4; j++) { const [r, yy] = rings[j], a = j === 0 || j === 3 ? aF : aT, p = pt(r, a, yy); b.P.push(...p); b.U.push(p[0] / 1.2, p[2] / 1.2); b.C.push(col[0], col[1], col[2], 1);
        const n = j === 0 ? [-Math.cos(a) * 0.7, 0.7, -Math.sin(a) * 0.7] : j === 3 ? [Math.cos(a) * 0.7, 0.7, Math.sin(a) * 0.7] : [0, 1, 0]; b.N.push(...n); }
    }
    for (let i = 0; i < seg; i++) for (let j = 0; j < 3; j++) { const A = base + i * 4 + j, B = A + 1, C = A + 4, D = A + 5; b.I.push(A, B, C, B, D, C); }
    for (const [i, sgn] of [[0, -1], [seg, 1]]) { // the bevelled ends
      const k = base + i * 4, a = i === 0 ? a0 : a1, nx = -Math.sin(a) * sgn * 0.7, nz = Math.cos(a) * sgn * 0.7, e = b.P.length / 3;
      for (let j = 0; j < 4; j++) { b.P.push(b.P[(k + j) * 3], b.P[(k + j) * 3 + 1], b.P[(k + j) * 3 + 2]); b.U.push(b.U[(k + j) * 2], b.U[(k + j) * 2 + 1]); b.C.push(col[0], col[1], col[2], 1); b.N.push(nx, 0.7, nz); }
      if (sgn < 0) b.I.push(e, e + 1, e + 2, e, e + 2, e + 3); else b.I.push(e, e + 2, e + 1, e, e + 3, e + 2);
    }
  },
  // a column with grooves running up it
  flutes(b, x, y, z, r0, r1, h, n, col) {
    const T = THREE, g = new T.CylinderGeometry(r1, r0, h, n * 6, 6, false), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const px = p.getX(i), pz = p.getZ(i), r = Math.hypot(px, pz); if (r < 0.01) continue; const a = Math.atan2(pz, px), k = 1 - 0.07 * Math.pow(Math.max(0, Math.cos(a * n)), 2); p.setX(i, px * k); p.setZ(i, pz * k); }
    g.computeVertexNormals(); this.add(b, g, this.M(x, y + h / 2, z), col);
    this.add(b, this.lathe([[r0 * 1.25, 0], [r0 * 1.25, 0.08], [r0 * 1.1, 0.12], [r0 * 1.02, 0.16], [0, 0.16]], 32), this.M(x, y, z), col);
    this.add(b, this.lathe([[0, -0.16], [r1 * 1.02, -0.16], [r1 * 1.12, -0.1], [r1 * 1.3, -0.04], [r1 * 1.3, 0], [0, 0]], 32), this.M(x, y + h, z), col);
  },
  // ---------- Tobin's hot air balloon (built round its own middle: the basket floor is y 0, like the plain one) ----------
  balloon(D) {
    const T = THREE, MT = this.mats(D), H = this.hex.bind(this), M = this.M.bind(this), S = { fabric: this.batch(), wicker: this.batch(), wood: this.batch(), plain: this.batch() };
    // the envelope: 14 gores of sewn cloth, each a run of patches, smooth and round, with load tapes down every seam
    const prof = [[1.5, 4.2], [2.3, 5.0], [3.6, 6.0], [5.0, 7.4], [6.2, 9.3], [6.9, 11.6], [7.0, 13.4], [6.4, 15.3], [5.0, 16.8], [3.0, 17.8], [0.01, 18.2]].map(([r, y]) => new T.Vector2(r, y));
    const curve = new T.SplineCurve(prof), pts = curve.getSpacedPoints(60), G = 14, sub = 6;
    const pal = ['#e8dcc0', '#c8492f', '#e8dcc0', '#d99a3a', '#e8dcc0', '#3f7f86', '#e8dcc0', '#7a3f5a'];
    const patch = (gi, j) => { const v = Math.sin(gi * 12.9898 + j * 78.233) * 43758.5453, r = v - Math.floor(v); return r < 0.16 ? pal[(gi + j * 3) % pal.length] : pal[gi % pal.length]; };
    const f = S.fabric;
    for (let gi = 0; gi < G; gi++) {
      const base = f.P.length / 3;
      for (let j = 0; j < pts.length; j++) {
        const [r, y] = [pts[j].x, pts[j].y], seg = Math.min(prof.length - 2, Math.floor(j / (pts.length - 1) * (prof.length - 1)));
        const tg = curve.getTangent(j / (pts.length - 1)), c = H(patch(gi, seg), (0.92 + (gi % 2) * 0.08) * 1.08);
        for (let s = 0; s <= sub; s++) {
          const t = s / sub, a = (gi + t) / G * 6.2832, bulge = 1 + 0.035 * Math.sin(t * Math.PI); // each gore puffs out a little between its seams
          const x = Math.cos(a) * r * bulge, z = Math.sin(a) * r * bulge, n = new T.Vector3(Math.cos(a) * tg.y, -tg.x, Math.sin(a) * tg.y).normalize();
          f.P.push(x, y, z); f.N.push(n.x, n.y, n.z); f.U.push(t, y / 1.5); f.C.push(c[0], c[1], c[2], 1);
        }
      }
      for (let j = 0; j + 1 < pts.length; j++) for (let s = 0; s < sub; s++) { const A = base + j * (sub + 1) + s, B = A + 1, C = A + sub + 1, D = C + 1; f.I.push(A, C, B, B, C, D); }
      // the tape over the seam
      const tape = new T.CatmullRomCurve3(pts.filter((_, j) => j % 3 === 0).map(p => { const a = gi / G * 6.2832; return new T.Vector3(Math.cos(a) * p.x * 1.004, p.y, Math.sin(a) * p.x * 1.004); }));
      this.add(S.plain, new T.TubeGeometry(tape, 60, 0.045, 4), new T.Matrix4(), H('#6a5a44'));
    }
    // the mouth: a stiff ring of cloth where the burner blows in, and a crown ring at the very top
    this.add(S.plain, new T.TorusGeometry(1.5, 0.06, 6, 40).rotateX(Math.PI / 2), M(0, 4.2, 0), H('#4a3c30'));
    this.add(S.plain, new T.TorusGeometry(0.5, 0.05, 6, 24).rotateX(Math.PI / 2), M(0, 18.15, 0), H('#4a3c30'));
    // ropes from the basket corners up to the mouth, and the burner frame
    const rope = H('#7a6a50');
    for (const [x, z] of [[-1.15, -1.15], [1.15, -1.15], [1.15, 1.15], [-1.15, 1.15]]) {
      const c = new T.CatmullRomCurve3([new T.Vector3(x, 1.3, z), new T.Vector3(x * 1.12, 2.8, z * 1.12), new T.Vector3(x * 1.25, 4.25, z * 1.25)]);
      this.add(S.plain, new T.TubeGeometry(c, 12, 0.03, 5), new T.Matrix4(), rope);
      for (const side of [-1, 1]) { const c2 = new T.CatmullRomCurve3([new T.Vector3(x * 1.25, 4.25, z * 1.25), new T.Vector3(Math.cos(Math.atan2(z, x) + side * 0.2) * 1.5, 4.22, Math.sin(Math.atan2(z, x) + side * 0.2) * 1.5)]); this.add(S.plain, new T.TubeGeometry(c2, 4, 0.02, 4), new T.Matrix4(), rope); }
    }
    const steel = H('#3a3c40', 1.1), brass = H('#b08a40', 1.1);
    this.add(S.plain, this.lathe([[0.3, 0], [0.36, 0.05], [0.36, 0.3], [0.28, 0.42], [0.18, 0.5], [0.12, 0.6], [0, 0.6]], 24), M(0, 3.15, 0), steel, 'own');
    for (const [x, z] of [[-0.14, 0], [0.14, 0]]) this.add(S.plain, new T.CylinderGeometry(0.06, 0.08, 0.3, 10), M(x, 3.0, z), brass);
    for (const [x, z] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const c = new T.CatmullRomCurve3([new T.Vector3(x * 1.2, 1.3, z * 1.2), new T.Vector3(x * 0.75, 2.4, z * 0.75), new T.Vector3(x * 0.3, 3.35, z * 0.3)]); this.add(S.plain, new T.TubeGeometry(c, 10, 0.028, 6), new T.Matrix4(), steel); }
    // the basket: woven sides, a leather-bound rim, uprights at the corners, gas bottles inside, sandbags hanging off
    this.add(S.wicker, this.rbox(2.6, 1.3, 2.6, 0.12), M(0, 0.65, 0), H('#c8a070'), 0.9);
    this.add(S.plain, this.rbox(2.76, 0.2, 2.76, 0.09), M(0, 1.32, 0), H('#5a3a24'));
    this.add(S.plain, this.rbox(2.46, 0.06, 2.46, 0.02), M(0, 1.3, 0), H('#3a2818'));
    for (const [x, z] of [[-1.28, -1.28], [1.28, -1.28], [1.28, 1.28], [-1.28, 1.28]]) this.add(S.wood, new T.CylinderGeometry(0.07, 0.07, 1.42, 8), M(x, 0.71, z), H('#8a6438', 1.15));
    for (const [x, z] of [[-0.75, -0.75], [0.75, 0.75]]) { this.add(S.plain, new T.CylinderGeometry(0.22, 0.22, 0.85, 16), M(x, 0.45, z), H('#8a8e96', 1.1)); this.add(S.plain, new T.SphereGeometry(0.22, 16, 8, 0, 6.2832, 0, Math.PI / 2), M(x, 0.87, z), H('#8a8e96', 1.1)); this.add(S.plain, new T.CylinderGeometry(0.04, 0.05, 0.1, 8), M(x, 1.12, z), brass); }
    for (const [x, z] of [[-1.5, 0.5], [1.5, -0.3], [0.4, 1.5]]) { this.add(S.fabric, new T.SphereGeometry(0.26, 16, 12).scale(1, 1.5, 1), M(x, 0.9, z), H('#c8b890', 1.1), 'own'); const c = new T.CatmullRomCurve3([new T.Vector3(x, 1.25, z), new T.Vector3(x * 0.92, 1.34, z * 0.92)]); this.add(S.plain, new T.TubeGeometry(c, 3, 0.015, 4), new T.Matrix4(), rope); }
    const out = [this.mesh(S.fabric, MT.fabric), this.mesh(S.wicker, MT.wicker), this.mesh(S.wood, MT.wood), this.mesh(S.plain, MT.plain)];
    const g = new T.Group(); for (const o of out) { o.matrixAutoUpdate = false; g.add(o); } g.matrixAutoUpdate = false; return g;
  },
};
