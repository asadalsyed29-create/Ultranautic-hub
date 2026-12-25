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
  // noShadow: casts no shadow (the paving: stones a couple of centimetres high can't shade anything, the shadow's bias is far bigger)
  mesh(b, mat, noShadow) {
    const T = THREE, geoOf = (P, N, U, C, I) => {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 4));
      g.setIndex(P.length / 3 > 65535 ? new T.Uint32BufferAttribute(I, 1) : new T.Uint16BufferAttribute(I, 1)); g.computeBoundingSphere(); return g;
    };
    // a big thing (the plaza hall) is cut into slices round its middle, so the slices behind the camera aren't drawn at all
    const parts = this.slices(b), g = parts ? geoOf(...parts[0]) : geoOf(b.P, b.N, b.U, b.C, b.I);
    const m = new T.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false;
    const kids = [];
    if (parts) for (let i = 1; i < parts.length; i++) { const k = new T.Mesh(geoOf(...parts[i]), mat); k.receiveShadow = true; k.matrixAutoUpdate = false; m.add(k); kids.push(k); }
    // its shadow comes from a simpler copy (see shadowCopy): the same shape to within a few centimetres, far fewer triangles
    const sh = !noShadow && b.I.length / 3 > 3000 && this.shadowCopy(b, mat);
    let cast = true;
    Object.defineProperty(m, 'castShadow', { get: () => cast && !sh, set: v => { cast = !!v; for (const k of kids) k.castShadow = cast && !sh; if (sh) sh.castShadow = cast; }, configurable: true });
    m.castShadow = !noShadow;
    if (sh) m.add(sh);
    let ro = 0; Object.defineProperty(m, 'renderOrder', { get: () => ro, set: v => { ro = v; for (const k of kids) k.renderOrder = v; }, configurable: true });
    // seen from far away (js/detail-world.js swaps them by distance): a much simpler copy, the same shape to within ~30 cm
    const far = b.I.length / 3 > 4000 ? this.farCopy(b, mat) : null; if (far) { m.far = far; Object.defineProperty(far, 'renderOrder', { get: () => ro, set: () => {} }); }
    const gd = g.dispose.bind(g); g.dispose = () => { gd(); for (const k of kids) k.geometry.dispose(); if (far) { if (far.parent) far.parent.remove(far); far.geometry.dispose(); } if (sh) { sh.geometry.dispose(); const GX = window.Detail && Detail.gfx; if (GX && GX.shadowOnly) GX.shadowOnly.delete(sh); } };
    return m;
  },
  // an instanced mesh's bounds round all its copies, so it is skipped when it's off screen (or out of the shadow)
  fit(im) {
    const g = im.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
    const r0 = g.boundingSphere.radius, c0 = g.boundingSphere.center, M = new THREE.Matrix4(), V = new THREE.Vector3(), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; let sMax = 0;
    for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, M); V.copy(c0).applyMatrix4(M); for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], V.getComponent(a)); hi[a] = Math.max(hi[a], V.getComponent(a)); } sMax = Math.max(sMax, M.getMaxScaleOnAxis()); }
    if (!im.count) return;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2), Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 + r0 * sMax + 0.5);
    im.frustumCulled = true;
  },
  // cut a big batch into a 3 x 3 grid of pieces (by each triangle's middle); null when it's small enough to stay whole
  slices(b) {
    const nT = b.I.length / 3; if (nT < 20000) return null;
    let lo = [1e9, 1e9], hi = [-1e9, -1e9];
    for (let i = 0; i < b.P.length; i += 3) { lo[0] = Math.min(lo[0], b.P[i]); hi[0] = Math.max(hi[0], b.P[i]); lo[1] = Math.min(lo[1], b.P[i + 2]); hi[1] = Math.max(hi[1], b.P[i + 2]); }
    if (Math.max(hi[0] - lo[0], hi[1] - lo[1]) < 24) return null;
    const G = 3, sx = (hi[0] - lo[0]) / G + 1e-6, sz = (hi[1] - lo[1]) / G + 1e-6, out = Array.from({ length: G * G }, () => ({ P: [], N: [], U: [], C: [], I: [], map: new Map() }));
    for (let t = 0; t < nT; t++) {
      const a = b.I[t * 3], bb = b.I[t * 3 + 1], c = b.I[t * 3 + 2];
      const mx = (b.P[a * 3] + b.P[bb * 3] + b.P[c * 3]) / 3, mz = (b.P[a * 3 + 2] + b.P[bb * 3 + 2] + b.P[c * 3 + 2]) / 3;
      const o = out[Math.min(G - 1, Math.floor((mz - lo[1]) / sz)) * G + Math.min(G - 1, Math.floor((mx - lo[0]) / sx))];
      for (const v of [a, bb, c]) {
        let j = o.map.get(v);
        if (j === undefined) { j = o.P.length / 3; o.map.set(v, j); o.P.push(b.P[v * 3], b.P[v * 3 + 1], b.P[v * 3 + 2]); o.N.push(b.N[v * 3], b.N[v * 3 + 1], b.N[v * 3 + 2]); o.U.push(b.U[v * 2], b.U[v * 2 + 1]); o.C.push(b.C[v * 4], b.C[v * 4 + 1], b.C[v * 4 + 2], b.C[v * 4 + 3]); }
        o.I.push(j);
      }
    }
    const parts = out.filter(o => o.I.length).map(o => [o.P, o.N, o.U, o.C, o.I]);
    return parts.length > 1 ? parts : null;
  },
  // the far-away copy: points closer than the cell are merged (positions, normals, colours and picture spots averaged)
  farCopy(b, mat, cell = 0.3) {
    const T = THREE, nV = b.P.length / 3, id = new Int32Array(nV), keys = new Map(), A = [];
    const x0 = b.P[0], y0 = b.P[1], z0 = b.P[2];
    for (let v = 0; v < nV; v++) {
      const ix = Math.floor((b.P[v * 3] - x0) / cell) + 65536, iy = Math.floor((b.P[v * 3 + 1] - y0) / cell) + 65536, iz = Math.floor((b.P[v * 3 + 2] - z0) / cell) + 65536;
      const k = (ix * 131072 + iy) * 131072 + iz;
      let j = keys.get(k); if (j === undefined) { j = A.length / 13; keys.set(k, j); for (let q = 0; q < 13; q++) A.push(0); }
      const o = j * 13; A[o] += b.P[v * 3]; A[o + 1] += b.P[v * 3 + 1]; A[o + 2] += b.P[v * 3 + 2]; A[o + 3] += b.N[v * 3]; A[o + 4] += b.N[v * 3 + 1]; A[o + 5] += b.N[v * 3 + 2];
      A[o + 6] += b.U[v * 2]; A[o + 7] += b.U[v * 2 + 1]; A[o + 8] += b.C[v * 4]; A[o + 9] += b.C[v * 4 + 1]; A[o + 10] += b.C[v * 4 + 2]; A[o + 11] += b.C[v * 4 + 3]; A[o + 12]++; id[v] = j;
    }
    const nC = A.length / 13, P = new Float32Array(nC * 3), N = new Float32Array(nC * 3), U = new Float32Array(nC * 2), C = new Float32Array(nC * 4);
    for (let j = 0; j < nC; j++) { const o = j * 13, n = A[o + 12], l = Math.hypot(A[o + 3], A[o + 4], A[o + 5]) || 1;
      P[j * 3] = A[o] / n; P[j * 3 + 1] = A[o + 1] / n; P[j * 3 + 2] = A[o + 2] / n; N[j * 3] = A[o + 3] / l; N[j * 3 + 1] = A[o + 4] / l; N[j * 3 + 2] = A[o + 5] / l;
      U[j * 2] = A[o + 6] / n; U[j * 2 + 1] = A[o + 7] / n; C[j * 4] = A[o + 8] / n; C[j * 4 + 1] = A[o + 9] / n; C[j * 4 + 2] = A[o + 10] / n; C[j * 4 + 3] = A[o + 11] / n; }
    const I = [];
    for (let t = 0; t < b.I.length; t += 3) { const a = id[b.I[t]], c = id[b.I[t + 1]], d = id[b.I[t + 2]]; if (a !== c && c !== d && a !== d) I.push(a, c, d); }
    if (I.length > b.I.length * 0.7 || !I.length) return null;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setAttribute('color', new T.BufferAttribute(C, 4));
    g.setIndex(nC > 65535 ? new T.Uint32BufferAttribute(I, 1) : new T.Uint16BufferAttribute(I, 1)); g.computeBoundingSphere();
    const f = new T.Mesh(g, mat); f.castShadow = false; f.receiveShadow = true; f.matrixAutoUpdate = false; f.visible = false; return f;
  },
  // the copy that only casts the shadow: points closer together than a shadow-map pixel are merged into one, and the
  // triangles that shrink away are dropped. Drawn into the shadow map only (gl3.js shows it just for that), never on screen.
  shadowCopy(b, mat) {
    const T = THREE, GX = window.Detail && Detail.gfx; if (!GX || !GX.shadowOnly) return null;
    const cell = Math.max(0.05, Math.min(0.1, GX.shR * 2 / GX.sun.shadow.mapSize.x)), nV = b.P.length / 3, id = new Int32Array(nV), keys = new Map(), sum = []; // cell: one shadow-map pixel
    const x0 = b.P[0], y0 = b.P[1], z0 = b.P[2];
    for (let v = 0; v < nV; v++) {
      const ix = Math.floor((b.P[v * 3] - x0) / cell) + 65536, iy = Math.floor((b.P[v * 3 + 1] - y0) / cell) + 65536, iz = Math.floor((b.P[v * 3 + 2] - z0) / cell) + 65536;
      const k = (ix * 131072 + iy) * 131072 + iz;
      let j = keys.get(k); if (j === undefined) { j = sum.length / 4; keys.set(k, j); sum.push(0, 0, 0, 0); }
      sum[j * 4] += b.P[v * 3]; sum[j * 4 + 1] += b.P[v * 3 + 1]; sum[j * 4 + 2] += b.P[v * 3 + 2]; sum[j * 4 + 3]++; id[v] = j;
    }
    const nC = sum.length / 4, P = new Float32Array(nC * 3);
    for (let j = 0; j < nC; j++) { const n = sum[j * 4 + 3]; P[j * 3] = sum[j * 4] / n; P[j * 3 + 1] = sum[j * 4 + 1] / n; P[j * 3 + 2] = sum[j * 4 + 2] / n; }
    const I = [];
    for (let t = 0; t < b.I.length; t += 3) { const a = id[b.I[t]], c = id[b.I[t + 1]], d = id[b.I[t + 2]]; if (a !== c && c !== d && a !== d) I.push(a, c, d); }
    if (I.length > b.I.length * 0.8) return null; // hardly simpler: not worth a second copy
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(nC > 65535 ? new T.Uint32BufferAttribute(I, 1) : new T.Uint16BufferAttribute(I, 1)); g.computeBoundingSphere();
    this.SHM = this.SHM || {}; const side = mat.side || 0; const sm = this.SHM[side] || (this.SHM[side] = new T.MeshBasicMaterial({ side }));
    const s = new T.Mesh(g, sm); s.castShadow = true; s.receiveShadow = false; s.matrixAutoUpdate = false; s.visible = false; GX.shadowOnly.add(s);
    return s;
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
  // ---------- Tobin's wooden ramp ----------
  // The same path as the plain one (lorBridge in lorinix.js: a gentle sag from the grass up to his basket), so its solid
  // planks still fit: boards laid across on three stringers, nailed, each a little different; square legs standing on
  // the grass with cross braces under the high end; posts with two rails each side; the landing by the basket on four
  // braced legs; and the post his balloon is tied to, with an iron band and a coil of rope.
  tobinRamp(D, st, T) {
    const Th = THREE, MT = this.mats(D), S = { wood: this.batch(), plain: this.batch() }, m = st.merchant, p = m.p, H = this.hex.bind(this);
    const z0 = p[2] + 15, A = [p[0], T.ground(p[0], z0) + 0.05, z0], B = [p[0], p[1] - 0.1, p[2] + 1.7], w = 1.3;
    const L = Math.hypot(B[0] - A[0], B[2] - A[2]), ux = (B[0] - A[0]) / L, uz = (B[2] - A[2]) / L, px = -uz, pz = ux, sag = Math.min(2, L * 0.03);
    const P = t => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - Math.sin(t * Math.PI) * sag, A[2] + (B[2] - A[2]) * t];
    const r = (a, b) => RbZone.h2(a, b, 1801), wood = H('#8a6442', 1.25), dark = H('#6a4a30', 1.2), iron = H('#3a3836'), rope = H('#b8a27a', 1.1);
    // a bar from p0 to p1, w wide (sideways, kept level) by h deep
    const bar = (b, p0, p1, bw, bh, col, uv = 1) => { const d = new Th.Vector3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]), l = d.length(); d.normalize();
      let sd = new Th.Vector3().crossVectors(d, new Th.Vector3(0, 1, 0)); if (sd.lengthSq() < 1e-4) sd.set(px, 0, pz); sd.normalize(); const nn = new Th.Vector3().crossVectors(sd, d);
      const Mx = new Th.Matrix4().makeBasis(sd, d, nn).setPosition((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2); this.add(b, this.rbox(bw, l, bh, 0.015), Mx, col, uv); };
    // the deck boards, laid across, their tops on the path
    const nb = Math.round(L / 0.235);
    for (let i = 0; i < nb; i++) { const t = (i + 0.5) / nb, c = P(t), c2 = P(Math.min(1, t + 0.01)), dy = (c2[1] - c[1]) / (L * 0.01), pitch = Math.atan(dy), j = (r(i, 1) - 0.5) * 0.04;
      const Mx = this.M(c[0], c[1] - 0.035 - r(i, 2) * 0.012, c[2], Math.atan2(ux, uz), -pitch, (r(i, 3) - 0.5) * 0.02);
      this.add(S.wood, this.rbox(2 * w + 0.12 + j, 0.065, 0.215, 0.018).rotateY(Math.PI / 2).rotateY(Math.PI / 2 + (r(i, 4) - 0.5) * 0.025), Mx, this.vary(i % 7 === 3 ? dark : wood, r(i, 5), 0.1));
      for (const sd of [-1, 1]) for (const q of [-0.06, 0.06]) this.add(S.plain, new Th.BoxGeometry(0.018, 0.012, 0.018), Mx.clone().multiply(this.M(sd * (w - 0.08), 0.034, q)), iron); }
    // stringers under the boards
    for (const o of [-(w - 0.2), 0, w - 0.2]) for (let k = 0; k < 12; k++) { const a0 = P(k / 12), a1 = P((k + 1) / 12); bar(S.wood, [a0[0] + px * o, a0[1] - 0.17, a0[2] + pz * o], [a1[0] + px * o, a1[1] - 0.17, a1[2] + pz * o], 0.11, 0.2, dark); }
    // posts (down to the grass, with braces where it's high) and rails
    const np = Math.max(2, Math.round(L / 2.4));
    for (let k = 0; k <= np; k++) { const c = P(k / np), feet = [];
      for (const sd of [-1, 1]) { const x = c[0] + px * (w - 0.15) * sd, z = c[2] + pz * (w - 0.15) * sd, gy = Math.min(c[1] - 0.3, T.ground(x, z) - 0.15), top = c[1] + 1.25;
        this.add(S.wood, this.rbox(0.17, top - gy, 0.17, 0.025), this.M(x, (top + gy) / 2, z, Math.atan2(ux, uz) + (r(k, sd + 7) - 0.5) * 0.05), this.vary(dark, r(k, sd + 9), 0.08));
        this.add(S.wood, new Th.CylinderGeometry(0.06, 0.11, 0.1, 4).rotateY(Math.PI / 4), this.M(x, top + 0.05, z, Math.atan2(ux, uz)), dark); feet.push([x, gy, z, c[1] - 0.28]); }
      const [f0, f1] = feet; if (c[1] - 0.3 - Math.max(f0[1], f1[1]) > 0.9) { const lo = Math.max(f0[1], f1[1]) + 0.25, hi = c[1] - 0.32;
        bar(S.wood, [f0[0], lo, f0[2]], [f1[0], hi, f1[2]], 0.07, 0.14, wood); bar(S.wood, [f0[0], hi, f0[2]], [f1[0], lo, f1[2]], 0.07, 0.14, wood); bar(S.wood, [f0[0], hi + 0.06, f0[2]], [f1[0], hi + 0.06, f1[2]], 0.08, 0.16, dark); } }
    for (const sd of [-1, 1]) for (let k = 0; k < np; k++) { const a0 = P(k / np), a1 = P((k + 1) / np), o = (w - 0.15) * sd - 0.12 * sd;
      for (const [hh, bw, bh] of [[0.55, 0.06, 0.13], [1.15, 0.07, 0.15]]) bar(S.wood, [a0[0] + px * o, a0[1] + hh, a0[2] + pz * o], [a1[0] + px * o, a1[1] + hh, a1[2] + pz * o], bw, bh, this.vary(wood, r(k, sd + hh * 10), 0.06));
      bar(S.wood, [a0[0] + px * (o + 0.1 * sd), a0[1] + 1.27, a0[2] + pz * (o + 0.1 * sd)], [a1[0] + px * (o + 0.1 * sd), a1[1] + 1.27, a1[2] + pz * (o + 0.1 * sd)], 0.2, 0.045, wood); }
    // the landing by the basket: boards on a frame, four legs, braces
    { const y = B[1] + 0.05, zA = B[2] - 1.3, zB = B[2] + 0.2;
      for (let z = zA + 0.12, i = 0; z < zB; z += 0.235, i++) this.add(S.wood, this.rbox(2.6, 0.065, 0.215, 0.018), this.M(B[0], y - 0.035, z, (r(i, 41) - 0.5) * 0.02), this.vary(i % 5 === 2 ? dark : wood, r(i, 42), 0.1));
      for (const [x, zz] of [[B[0] - 1.22, zA + 0.1], [B[0] + 1.22, zA + 0.1], [B[0] - 1.22, zB - 0.1], [B[0] + 1.22, zB - 0.1]]) { const gy = T.ground(x, zz) - 0.15; this.add(S.wood, this.rbox(0.17, y - 0.07 - gy, 0.17, 0.025), this.M(x, (y - 0.07 + gy) / 2, zz), dark); }
      for (const x of [B[0] - 1.22, B[0] + 1.22]) { const gy = T.ground(x, zA) + 0.3; bar(S.wood, [x, gy, zA + 0.1], [x, y - 0.3, zB - 0.1], 0.07, 0.14, wood); }
      { const gy = T.ground(B[0], zA) + 0.3; bar(S.wood, [B[0] - 1.22, gy, zA + 0.03], [B[0] + 1.22, y - 0.3, zA + 0.03], 0.07, 0.14, wood); bar(S.wood, [B[0] + 1.22, gy, zA + 0.03], [B[0] - 1.22, y - 0.3, zA + 0.03], 0.07, 0.14, wood); }
      for (const [a, b] of [[[B[0] - 1.25, y - 0.17, zA + 0.1], [B[0] + 1.25, y - 0.17, zA + 0.1]], [[B[0] - 1.25, y - 0.17, zB - 0.1], [B[0] + 1.25, y - 0.17, zB - 0.1]], [[B[0] - 1.2, y - 0.17, zA], [B[0] - 1.2, y - 0.17, zB]], [[B[0] + 1.2, y - 0.17, zA], [B[0] + 1.2, y - 0.17, zB]]]) bar(S.wood, a, b, 0.11, 0.2, dark); }
    // the tie post: a weathered round post, an iron band, a coil of rope round it
    { const ax = m.anchor[0], az = m.anchor[2], gy = m.anchor[1] - 1.5, g = new Th.CylinderGeometry(0.3, 0.36, 2.05, 12, 6), ps = g.attributes.position;
      for (let i = 0; i < ps.count; i++) { const k = 1 + (RbZone.h2(i % 13, Math.floor(i / 13), 1802) - 0.5) * 0.05; ps.setX(i, ps.getX(i) * k); ps.setZ(i, ps.getZ(i) * k); } g.computeVertexNormals();
      this.add(S.wood, g, this.M(ax, gy - 0.3 + 1.02, az), dark);
      this.add(S.wood, new Th.CylinderGeometry(0.33, 0.31, 0.12, 12), this.M(ax, gy + 1.68, az), this.vary(dark, 0.3, 0.1));
      this.add(S.plain, new Th.CylinderGeometry(0.325, 0.325, 0.07, 14, 1, true), this.M(ax, gy + 1.5, az), iron);
      for (let q = 0; q < 6; q++) this.add(S.plain, new Th.TorusGeometry(0.34 + (q % 2) * 0.01, 0.035, 5, 18).rotateX(Math.PI / 2), this.M(ax, gy + 0.95 + q * 0.07, az, q * 0.7, (r(q, 51) - 0.5) * 0.12), this.vary(rope, r(q, 52), 0.06));
      this.add(S.plain, new Th.TorusGeometry(0.22, 0.03, 5, 16), this.M(ax + 0.4, gy + 0.1, az + 0.1, 0.3, Math.PI / 2 - 0.1), rope); }
    return { objs: [this.mesh(S.wood, MT.wood), this.mesh(S.plain, MT.plain)] };
  },
  // ---------- the main plaza: a domed stone hall ----------
  // The plaza is a real building: a 16-sided stone hall round the paving with one doorway (lined up with the station,
  // under a columned porch) and a glass dome on iron ribs. Inside: a big tree in a stone bed in the middle, benches and
  // lamps round it, market stalls, a fireplace, banners and lamps on the walls, potted trees, chandeliers from the dome.
  // Returns the meshes, the solid triangles (walls, stalls, benches...) and the lights.
  plaza(D, y, sa) {
    const T = THREE, MT = this.mats(D), H = this.hex.bind(this), M = this.M.bind(this), r01 = (a, b, s) => RbZone.h2(a | 0, b | 0, s);
    const S = { stone: this.batch(), pave: this.batch(), wood: this.batch(), plain: this.batch(), fabric: this.batch() }, tris = [], lights = [], plants = [], shrubs = [];
    const box = (b, w, h, d, m, col, r = 0.03, uv = 1) => { this.add(b, this.rbox(w, h, d, r), m, col, uv); };
    const solid = (m, w, h, d) => this.boxTris(tris, m, w, h, d);
    const iron = H('#2f3440', 1.05), wood = H(BC.woodL, 1.2), woodD = H('#6a4a32', 1.15), sL = H(BC.stoneL, 1.12), sM = H(BC.stone, 1.12), yy = y + 0.16;
    // the paving: every stone laid on its own, a hair apart, each a little different in shade and height
    const ringR = [0, 5.2, 8.5, 12, 16, 20.5, 25];
    this.add(S.plain, new T.CircleGeometry(25.05, 96).rotateX(-Math.PI / 2), M(0, yy - 0.005, 0), H('#4a4640'));
    for (let r = 1; r < ringR.length - 1; r++) {
      const r0 = ringR[r], r1 = ringR[r + 1], rows = Math.max(1, Math.round((r1 - r0) / 0.6));
      for (let w = 0; w < rows; w++) {
        const ra = r0 + (r1 - r0) * w / rows, rb = r0 + (r1 - r0) * (w + 1) / rows, rm = (ra + rb) / 2, n = Math.round(6.2832 * rm / 0.75), off = (w % 2) * 0.5;
        for (let q = 0; q < n; q++) {
          const a0 = (q + off) / n * 6.2832, a1 = (q + 1 + off) / n * 6.2832, k = Math.floor(((a0 + a1) / 2 % 6.2832) / 6.2832 * 24);
          const c0 = r === ringR.length - 2 ? H(BC.stoneD) : r === 1 ? H(k % 2 ? '#48d6ac' : '#2fae8a') : H((k + r) % 2 ? '#d8d2c4' : '#c8c0b0');
          const col = this.vary([c0[0] * 1.12, c0[1] * 1.12, c0[2] * 1.12, 1], r01(q, w * 31 + r * 977, 641), 0.06);
          this.stone(S.pave, ra + 0.012, rb - 0.012, a0 + 0.012 / rm, a1 - 0.012 / rm, yy - 0.01, 0.022 + r01(q, w + r * 37, 643) * 0.012, (r01(q, w, 645) - 0.5) * 0.01, col);
        }
      }
    }
    // the middle: a raised stone bed with a moulded rim you can sit on, dark soil, low plants and flowers, and a big tree
    this.add(S.stone, this.lathe([[4.75, 0], [4.9, 0.06], [4.9, 0.5], [5.08, 0.56], [5.1, 0.7], [5.02, 0.76], [4.45, 0.76], [4.4, 0.7], [4.4, 0.5]], 96), M(0, yy, 0), sL);
    this.add(S.plain, new T.CircleGeometry(4.42, 64).rotateX(-Math.PI / 2), M(0, yy + 0.6, 0), H('#3e2c1e'));
    this.prismTris(tris, 0, yy - 0.2, 0, 5.1, 0.96, 24);
    for (let q = 0; q < 140; q++) { const a = r01(q, 1, 681) * 6.2832, rr = 1.1 + Math.sqrt(r01(q, 2, 682)) * 3.1; shrubs.push([Math.cos(a) * rr, yy + 0.6, Math.sin(a) * rr, r01(q, 3, 683), q % 6]); }
    const tree = this.tree(D, { x: 0, y: yy + 0.9, z: 0, s: 2.0, seed: 0.4137, dk: { tree: 'leafy', k: 1, col: '#3f8f46' } });
    this.prismTris(tris, 0, yy, 0, 0.75, 7, 10);
    // eight benches round the bed, facing it, and an iron lamp between each two
    for (let k = 0; k < 8; k++) {
      const a = sa + (k + 0.5) / 8 * 6.2832, B = M(Math.cos(a) * 8.6, y, Math.sin(a) * 8.6, -a + Math.PI / 2);
      this.bench(S, B, k, wood, iron); solid(B.clone().multiply(M(0, 0.55, 0.02)), 2.4, 1.1, 0.7);
      const a3 = sa + k / 8 * 6.2832, L = M(Math.cos(a3) * 11.6, y, Math.sin(a3) * 11.6, -a3);
      this.lamp(S, L, iron); solid(L.clone().multiply(M(0, 2.0, 0)), 0.5, 4.0, 0.5);
    }
    // round the walls, bay by bay (bay 0 is the doorway): stalls, the fireplace, potted trees, benches, planters
    const N = 16, step = 6.2832 / N, R = 25, IN = R - 0.4;
    const bayF = (i, d, ry = 0) => { const a = sa + i * step, r = IN * Math.cos(0) - d; return M(Math.cos(a) * r, y, Math.sin(a) * r, -a + Math.PI / 2 + ry); }; // +z points at the wall
    const pal = [['#7c2a2a', '#e8dcc0'], ['#23405a', '#e8dcc0'], ['#3f5a2a', '#e0cfa0'], ['#6a3a1a', '#e8d8b0']];
    [3, 5, 11, 13].forEach((i, n) => { const F = bayF(i, 2.2); this.stall(S, F, n, pal[n], wood, woodD, iron); solid(F.clone().multiply(M(0, 0.55, -0.55)), 3.4, 1.1, 0.9); solid(F.clone().multiply(M(0, 1.2, 0.9)), 3.4, 2.4, 0.6); });
    { const F = bayF(8, 0.45); const lt = this.fireplace(S, F, sL, sM, woodD, iron); lights.push(lt); solid(F.clone().multiply(M(0, 4.6, 0)), 4.6, 9.2, 1.2); }
    for (const i of [1, 15]) { const F = bayF(i, 1.6); this.add(S.stone, this.lathe([[0.62, 0], [0.7, 0.05], [0.86, 0.9], [0.95, 0.96], [0.95, 1.08], [0.84, 1.1], [0.8, 1.0], [0, 1.0]], 40), F.clone(), H('#b0603a', 1.05), 'own');
      const p = new T.Vector3(0, 1.0, 0).applyMatrix4(F); this.prismTris(tris, p.x, y, p.z, 0.95, 1.1, 12);
      tree.extra.push(this.tree(D, { x: p.x, y: y + 1.2, z: p.z, s: 0.85, seed: 0.21 + i * 0.013, dk: { tree: 'leafy', k: 1, col: '#4a9a50' } })); }
    for (const i of [4, 12]) { const B = bayF(i, 0.85); this.bench(S, B, i, wood, iron); solid(B.clone().multiply(M(0, 0.55, 0.02)), 2.4, 1.1, 0.7); }
    for (const i of [6, 7, 9, 10]) { const P = bayF(i, 1.15); this.planter(S, P, sL, sM, H); solid(P.clone().multiply(M(0, 0.35, 0)), 2.6, 0.7, 1.6);
      const v = new T.Vector3(); for (let q = 0; q < 26; q++) { v.set((r01(i, q, 661) - 0.5) * 2.1, 0.69, (r01(i, q, 662) - 0.5) * 1.1).applyMatrix4(P); plants.push([v.x, v.y, v.z, r01(i, q, 663), (i + q) % 6]); } }
    // banners on the walls between the pilasters (not over the doorway or the fireplace), lamps on every pilaster
    const banner = [H('#1f2c48', 1.1), H('#1d4a4c', 1.1), H('#5a2228', 1.1)], gold = H('#b8913a', 1.1);
    for (let i = 1; i < N; i++) if (i !== 8) {
      const F = bayF(i, 0.12), at = (x, yy2, z) => F.clone().multiply(M(x, yy2, z));
      this.add(S.plain, new T.CylinderGeometry(0.035, 0.035, 3.3, 8).rotateZ(Math.PI / 2), at(0, 7.9, -0.1), iron);
      for (const sx of [-1.68, 1.68]) this.add(S.plain, new T.SphereGeometry(0.07, 10, 8), at(sx, 7.9, -0.1), gold);
      for (const sx of [-1.2, 1.2]) this.add(S.plain, new T.BoxGeometry(0.04, 0.04, 0.2), at(sx, 7.9, 0), iron);
      this.add(S.fabric, this.pennant(2.9, 5.2, 0.7, i).rotateY(Math.PI), at(0, 7.84, -0.13), gold, 'own');
      this.add(S.fabric, this.pennant(2.5, 4.9, 0.6, i).rotateY(Math.PI), at(0, 7.72, -0.16), banner[i % 3], 'own');
    }
    for (let i = 0; i < N; i++) {
      const a = sa + i * step + step / 2, r = IN / Math.cos(step / 2) - 0.25, F = M(Math.cos(a) * r, y, Math.sin(a) * r, -a + Math.PI / 2), at = (x, yy2, z) => F.clone().multiply(M(x, yy2, z));
      this.add(S.plain, new T.BoxGeometry(0.22, 0.42, 0.06), at(0, 5.0, 0.18), iron);
      this.add(S.plain, new T.TubeGeometry(new T.CatmullRomCurve3([[0, 5.0, 0.15], [0, 5.2, -0.2], [0, 5.5, -0.45], [0, 5.55, -0.55]].map(p => new T.Vector3(...p))), 10, 0.025, 6), F.clone(), iron);
      this.add(S.plain, new T.BoxGeometry(0.2, 0.28, 0.2), at(0, 5.32, -0.55), [1, 0.88, 0.6, 0.8]);
      this.add(S.plain, new T.ConeGeometry(0.19, 0.16, 4).rotateY(Math.PI / 4), at(0, 5.54, -0.55), iron);
      this.add(S.plain, new T.CylinderGeometry(0.12, 0.1, 0.05, 4).rotateY(Math.PI / 4), at(0, 5.16, -0.55), iron);
    }
    // four iron chandeliers hung on chains from the dome
    const rise = 7.5, WH = 9.2, SR = (R * R + rise * rise) / (2 * rise), cy = y + WH + 0.2 + rise - SR;
    for (let k = 0; k < 4; k++) {
      const a = sa + Math.PI / 4 + k * Math.PI / 2, cx = Math.cos(a) * 13.5, cz = Math.sin(a) * 13.5, top = cy + Math.sqrt(SR * SR - 13.5 * 13.5) - 0.1, hy = y + 7.2;
      this.chandelier(S, cx, hy, cz, top, iron, gold); lights.push({ p: [cx, hy, cz], r: 13, c: [1, 0.82, 0.55] });
    }
    // the hall itself: walls, the porch and the dome
    const hall = this.hall(D, y, sa, S); tris.push(...hall.tris); lights.push(...hall.lights);
    const out = [this.mesh(S.stone, MT.stone), this.mesh(S.pave, MT.stone, true), this.mesh(S.wood, MT.wood), this.mesh(S.plain, MT.plain), this.mesh(S.fabric, MT.fabric), ...hall.objs, ...tree.objs, ...tree.extra.flatMap(t => t.objs)];
    // the plants: leaf sprays and meadow flowers in the planters, low leafy plants and flowers in the middle bed
    const lf = [], fl = [], Q = new T.Quaternion(), E = new T.Euler(), Mx = new T.Matrix4(), V = new T.Vector3(), Sc = new T.Vector3(), Cl = new T.Color();
    for (const [L, lo, hi, n] of [[plants, 0.26, 0.12, 5], [shrubs, 0.3, 0.16, 4]]) for (const [x, yy2, z, r, kc] of L) {
      for (let q = 0; q < n; q++) { const rr = RbZone.h2(Math.floor(x * 100), q, Math.floor(r * 1000)); E.set(-0.4 - rr * 0.5, q * 1.26 + r * 6, 0, 'YXZ'); Q.setFromEuler(E); V.set(x, yy2, z); Sc.setScalar(lo + rr * hi); Mx.compose(V, Q, Sc); lf.push(Mx.clone()); }
      if (r > 0.45) fl.push([x, yy2 + 0.24 + r * 0.08, z, kc]);
    }
    if (lf.length) { const lg = new T.BufferGeometry(); for (const a in D.mats.cardGeo.attributes) lg.setAttribute(a, D.mats.cardGeo.attributes[a]); lg.setIndex(D.mats.cardGeo.index); lg.dispose = () => {}; const im = new T.InstancedMesh(lg, this.cardMat(D, 'leaf'), lf.length); lf.forEach((m, i) => { im.setMatrixAt(i, m); Cl.setRGB(0.42, 0.72, 0.4); im.setColorAt(i, Cl); }); im.castShadow = true; im.receiveShadow = true; im.customDepthMaterial = this.cutDepth(D.mats.tex.leaf); this.fit(im); out.push(im); }
    if (fl.length) { const im = new T.InstancedMesh(D.mats.headGeo.clone(), this.cardMat(D, 'flower'), fl.length), uvo = new Float32Array(fl.length * 2), at = [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]];
      fl.forEach(([x, yy2, z, kc], i) => { E.set((i % 5 - 2) * 0.12, i * 2.3, 0, 'YXZ'); Q.setFromEuler(E); V.set(x, yy2, z); Sc.set(0.11, 1, 0.11); Mx.compose(V, Q, Sc); im.setMatrixAt(i, Mx); Cl.setRGB(1, 1, 1); im.setColorAt(i, Cl); uvo[i * 2] = at[kc % 4][0]; uvo[i * 2 + 1] = at[kc % 4][1]; });
      im.geometry.setAttribute('aUvOff', new T.InstancedBufferAttribute(uvo, 2)); this.fit(im); out.push(im); }
    return { objs: out, tris, lights };
  },
  // a slatted bench on curved cast-iron sides (B: its place; local +z is behind the back rest)
  bench(S, B, k, wood, iron) {
    const T = THREE, M = this.M.bind(this), r01 = (a, b, s) => RbZone.h2(a | 0, b | 0, s), at = (x, yy, z, rx = 0) => B.clone().multiply(M(x, yy, z, 0, rx));
    for (let s = 0; s < 4; s++) this.add(S.wood, this.rbox(2.6, 0.045, 0.13, 0.015), at(0, 0.53, -0.24 + s * 0.155), this.vary(wood, r01(k, s, 651)), 1.2);
    for (let s = 0; s < 3; s++) this.add(S.wood, this.rbox(2.6, 0.13, 0.045, 0.015), at(0, 0.72 + s * 0.17, 0.3, -0.12), this.vary(wood, r01(k, s + 9, 651)), 1.2);
    for (const sx of [-1.05, 1.05]) {
      const path = new T.CatmullRomCurve3([[0, 0, -0.26], [0, 0.48, -0.24], [0, 0.5, 0.1], [0, 0.45, 0.28], [0, 0.9, 0.34], [0, 1.3, 0.4]].map(p => new T.Vector3(...p)));
      this.add(S.plain, new T.TubeGeometry(path, 24, 0.035, 6), at(sx, 0, 0), iron);
      const arm = new T.CatmullRomCurve3([[0, 0, 0.3], [0, 0.4, 0.26], [0, 0.7, 0.05], [0, 0.72, -0.25], [0, 0.6, -0.32]].map(p => new T.Vector3(...p)));
      this.add(S.plain, new T.TubeGeometry(arm, 20, 0.03, 6), at(sx, 0, 0), iron);
      this.add(S.plain, new T.CylinderGeometry(0.05, 0.06, 0.04, 8), at(sx, 0.02, -0.26), iron); this.add(S.plain, new T.CylinderGeometry(0.05, 0.06, 0.04, 8), at(sx, 0.02, 0.3), iron);
    }
  },
  // an iron street lamp: fluted foot, tapering post, a four-sided glowing lantern with a little roof
  lamp(S, L, iron) {
    const T = THREE, M = this.M.bind(this), lat = (x, yy, z, ry = 0) => L.clone().multiply(M(x, yy, z, ry));
    this.add(S.plain, this.lathe([[0.34, 0], [0.34, 0.08], [0.28, 0.12], [0.26, 0.32], [0.2, 0.38], [0.13, 0.42], [0.11, 0.5], [0.1, 3.9], [0.13, 3.95], [0.13, 4.0], [0.2, 4.05], [0.2, 4.1], [0, 4.1]], 20), lat(0, 0, 0), iron, 'own');
    for (const ry of [0, Math.PI / 2]) this.add(S.plain, new T.BoxGeometry(0.66, 0.05, 0.05), lat(0, 4.12, 0, ry), iron);
    for (let c = 0; c < 4; c++) { const ca = c * Math.PI / 2 + Math.PI / 4; this.add(S.plain, new T.BoxGeometry(0.04, 0.62, 0.04), lat(Math.cos(ca) * 0.3, 4.48, Math.sin(ca) * 0.3), iron); }
    this.add(S.plain, new T.BoxGeometry(0.54, 0.56, 0.54), lat(0, 4.48, 0), [1, 0.92, 0.66, 0.8]);
    this.add(S.plain, new T.ConeGeometry(0.5, 0.36, 4, 1).rotateY(Math.PI / 4), lat(0, 4.97, 0), iron); this.add(S.plain, new T.SphereGeometry(0.06, 10, 8), lat(0, 5.18, 0), iron);
  },
  // a stone trough planter with a cap and dark soil (the plants are added by the caller)
  planter(S, P, sL, sM, H) {
    const T = THREE, M = this.M.bind(this), pat = (x, yy, z) => P.clone().multiply(M(x, yy, z));
    this.add(S.stone, this.rbox(2.6, 0.62, 1.6, 0.06), pat(0, 0.31, 0), sL); this.add(S.stone, this.rbox(2.76, 0.1, 1.76, 0.04), pat(0, 0.66, 0), sM);
    this.add(S.plain, new T.PlaneGeometry(2.3, 1.3).rotateX(-Math.PI / 2), pat(0, 0.69, 0), H('#4a3424'));
  },
  // a market stall against the wall: counter, shelves, posts and a striped canvas awning, crates of fruit, sacks, a barrel
  stall(S, F, n, cols, wood, woodD, iron) {
    const T = THREE, M = this.M.bind(this), H = this.hex.bind(this), at = (x, yy, z, ry = 0, rx = 0, rz = 0) => F.clone().multiply(M(x, yy, z, ry, rx, rz)), r01 = (a, b, s) => RbZone.h2(a | 0, b | 0, s);
    const W = 3.4, frontZ = -0.95, backZ = 0.95;
    // posts: lower at the front so the awning slopes towards you
    for (const sx of [-W / 2 + 0.07, W / 2 - 0.07]) { this.add(S.wood, this.rbox(0.12, 2.7, 0.12, 0.02), at(sx, 1.35, frontZ), woodD, 1.2); this.add(S.wood, this.rbox(0.12, 3.2, 0.12, 0.02), at(sx, 1.6, backZ), woodD, 1.2); }
    // the counter: planked front, a thick top board
    for (let p = 0; p < 7; p++) this.add(S.wood, this.rbox(0.47, 0.98, 0.05, 0.01), at(-W / 2 + 0.25 + p * 0.485, 0.49, frontZ + 0.42 - 0.38), this.vary(wood, r01(n, p, 701), 0.1), 1.2);
    this.add(S.wood, this.rbox(W + 0.1, 0.07, 0.9, 0.015), at(0, 1.02, frontZ + 0.42), wood, 1.2);
    for (const sx of [-W / 2 + 0.05, W / 2 - 0.05]) this.add(S.wood, this.rbox(0.05, 0.98, 0.84, 0.01), at(sx, 0.49, frontZ + 0.42), wood, 1.2);
    // shelves along the back
    for (const sy of [0.9, 1.55, 2.2]) this.add(S.wood, this.rbox(W - 0.1, 0.05, 0.45, 0.01), at(0, sy, backZ - 0.25), wood, 1.2);
    this.add(S.wood, this.rbox(W - 0.1, 2.6, 0.04, 0.01), at(0, 1.3, backZ - 0.02), this.vary(woodD, 0.3), 1.2);
    // the awning: canvas in stripes, sloping down to the front, with a scalloped hem
    const slope = Math.atan2(0.5, backZ - frontZ + 0.5), len = Math.hypot(0.5, backZ - frontZ + 0.5), nS = 8;
    for (let s = 0; s < nS; s++) { const sw = (W + 0.3) / nS, x = -(W + 0.3) / 2 + sw * (s + 0.5), c = H(cols[s % 2], 1.05);
      this.add(S.fabric, new T.PlaneGeometry(sw, len, 1, 4).rotateX(-Math.PI / 2), at(x, 2.95, (frontZ + backZ) / 2 - 0.25, 0, -slope), c, 'own');
      const hem = new T.CircleGeometry(sw / 2, 10, Math.PI, Math.PI); this.add(S.fabric, hem, at(x, 2.95 - len / 2 * Math.sin(slope) + 0.01, (frontZ + backZ) / 2 - 0.25 - len / 2 * Math.cos(slope)), c, 'own'); }
    // crates with fruit on the counter, sacks and a barrel on the floor
    const fruit = [['#b8282a', '#c8402c', '#9a2a24'], ['#e08a2a', '#e89a30'], ['#8ab03a', '#9ac048'], ['#d8b83a', '#e8c848']][n % 4];
    for (const cx of [-1.0, 0.1, 1.0]) {
      const Cm = at(cx, 1.19, frontZ + 0.42, (r01(n, cx * 10, 711) - 0.5) * 0.2);
      for (const [x, z, w, d] of [[0, -0.27, 0.8, 0.04], [0, 0.27, 0.8, 0.04], [-0.38, 0, 0.04, 0.5], [0.38, 0, 0.04, 0.5]]) this.add(S.wood, new T.BoxGeometry(w, 0.26, d), Cm.clone().multiply(M(x, 0, z)), this.vary(wood, 0.6), 1.2);
      this.add(S.wood, new T.BoxGeometry(0.8, 0.03, 0.58), Cm.clone().multiply(M(0, -0.12, 0)), woodD, 1.2);
      const f = (cx === 0.1 ? fruit : [['#b8282a', '#c8402c'], ['#e08a2a', '#e89a30'], ['#8ab03a', '#9ac048'], ['#d8b83a', '#e8c848']][(n + (cx < 0 ? 1 : 2)) % 4]);
      for (let q = 0; q < 18; q++) { const fx = -0.3 + (q % 6) * 0.12 + ((q / 6 | 0) % 2) * 0.05, fz = -0.18 + (q / 6 | 0) * 0.17; this.add(S.plain, new T.SphereGeometry(0.065, 10, 8), Cm.clone().multiply(M(fx, -0.04 + r01(q, n, 713) * 0.03, fz)), this.vary(H(f[q % f.length], 1.05), r01(q, n, 715), 0.12)); }
    }
    for (let q = 0; q < 3; q++) this.add(S.fabric, this.lathe([[0.01, 0], [0.24, 0.03], [0.3, 0.25], [0.27, 0.5], [0.16, 0.62], [0.12, 0.7], [0.16, 0.76], [0.01, 0.76]], 16), at(-1.2 + q * 0.5, 0, backZ - 0.65 + (q % 2) * 0.12, q), H('#b09468', 1.05), 'own');
    const BR = at(1.25, 0, backZ - 0.62).multiply(M(0, 0, 0, 0, 0, 0, 0.85));
    this.add(S.wood, this.lathe([[0.01, 0], [0.32, 0], [0.36, 0.2], [0.39, 0.45], [0.36, 0.7], [0.32, 0.9], [0.01, 0.9]], 24), BR.clone(), woodD, 'own');
    for (const hy of [0.12, 0.45, 0.78]) this.add(S.plain, new T.TorusGeometry(hy === 0.45 ? 0.395 : 0.35, 0.015, 4, 24).rotateX(Math.PI / 2), BR.clone().multiply(M(0, hy, 0)), iron);
    // jars and bottles on the shelves
    for (let q = 0; q < 14; q++) { const sy = [0.93, 1.58, 2.23][q % 3], x = -1.5 + (q * 0.23) % 3.0;
      this.add(S.plain, this.lathe([[0.01, 0], [0.06, 0], [0.065, 0.14], [0.04, 0.18], [0.04, 0.21], [0.01, 0.21]], 10), at(x, sy, backZ - 0.25), this.vary(H(['#6a8a5a', '#8a5a3a', '#c8b080', '#4a6a8a'][q % 4]), r01(q, n, 717)), 'own'); }
  },
  // the fireplace opposite the doorway: a stone chimney breast to the cornice, a mantel, a hearth, logs and fire
  fireplace(S, F, sL, sM, woodD, iron) {
    const T = THREE, M = this.M.bind(this), H = this.hex.bind(this), at = (x, yy, z, ry = 0, rx = 0, rz = 0) => F.clone().multiply(M(x, yy, z, ry, rx, rz));
    this.add(S.stone, this.rbox(1.0, 2.4, 1.1, 0.04), at(-1.65, 1.2, -0.2), sM); this.add(S.stone, this.rbox(1.0, 2.4, 1.1, 0.04), at(1.65, 1.2, -0.2), sM);
    this.add(S.stone, this.rbox(4.4, 0.7, 1.2, 0.05), at(0, 2.75, -0.2), sL);
    this.add(S.stone, this.rbox(4.9, 0.16, 1.45, 0.04), at(0, 3.15, -0.3), sM);
    this.add(S.stone, this.rbox(3.8, 5.9, 0.9, 0.05), at(0, 6.2, 0.0), sL);
    this.add(S.stone, this.rbox(4.0, 0.2, 1.05, 0.04), at(0, 4.3, -0.05), sM);
    this.add(S.stone, this.rbox(2.3, 2.4, 0.2, 0.02), at(0, 1.2, 0.3), H('#2a2420'));
    this.add(S.stone, this.rbox(2.35, 0.1, 1.0, 0.02), at(0, 0.05, -0.1), H('#4a4038'));
    this.add(S.stone, this.rbox(5.2, 0.12, 1.4, 0.03), at(0, 0.06, -0.95), sM);
    // a carved frame on the chimney breast over the mantel
    for (const [x, yy, w, h] of [[0, 4.9, 2.4, 0.14], [0, 7.6, 2.4, 0.14], [-1.13, 6.25, 0.14, 2.84], [1.13, 6.25, 0.14, 2.84]]) this.add(S.stone, this.rbox(w, h, 0.14, 0.03), at(x, yy, -0.5), sM);
    // fire dogs, logs, embers and flames
    for (const sx of [-0.7, 0.7]) { this.add(S.plain, new T.BoxGeometry(0.06, 0.5, 0.06), at(sx, 0.35, -0.55), iron); this.add(S.plain, new T.BoxGeometry(0.06, 0.06, 0.8), at(sx, 0.22, -0.2), iron); }
    for (const [x, yy, z, rz, ry, l] of [[0, 0.3, -0.25, Math.PI / 2, 0.1, 1.7], [0.05, 0.3, 0.0, Math.PI / 2, -0.15, 1.6], [0, 0.5, -0.12, Math.PI / 2, 0.05, 1.5]]) {
      this.add(S.wood, new T.CylinderGeometry(0.11, 0.12, l, 10), at(x, yy, z, ry, 0, rz), woodD, 0.6);
      for (const e of [-1, 1]) this.add(S.plain, new T.CircleGeometry(0.11, 10).rotateY(e * Math.PI / 2), at(x + e * l / 2 * Math.cos(ry), yy, z - e * l / 2 * Math.sin(ry), ry), H('#c89a60'));
    }
    this.add(S.plain, new T.PlaneGeometry(1.6, 0.7).rotateX(-Math.PI / 2), at(0, 0.11, -0.15), [1, 0.42, 0.12, 0.8]);
    for (let q = 0; q < 7; q++) { const x = -0.6 + q * 0.2, h = 0.4 + Math.sin(q * 2.3) * 0.15 + (q === 3 ? 0.25 : 0);
      this.add(S.plain, this.lathe([[0.01, 0], [0.09, 0.06], [0.1, h * 0.3], [0.06, h * 0.7], [0.01, h]], 8), at(x, 0.45, -0.12 + Math.sin(q * 1.7) * 0.08), q % 2 ? [1, 0.62, 0.2, 0.8] : [1, 0.78, 0.38, 0.8], 'own'); }
    const p = new THREE.Vector3(0, 1.0, -1.0).applyMatrix4(F); return { p: [p.x, p.y, p.z], r: 10, c: [1, 0.6, 0.3] };
  },
  // an iron ring chandelier: a chain from the dome, three chains to the ring, candles in cups with little flames
  chandelier(S, x, y, z, top, iron, gold) {
    const T = THREE, M = this.M.bind(this);
    const link = (x0, y0, z0, x1, y1, z1) => { const L = Math.hypot(x1 - x0, y1 - y0, z1 - z0), n = Math.max(1, Math.round(L / 0.13)), dir = new T.Vector3(x1 - x0, y1 - y0, z1 - z0).normalize(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
      for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, m = new T.Matrix4().compose(new T.Vector3(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t), q.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(0, i % 2 ? Math.PI / 2 : 0, 0))), new T.Vector3(1, 1.6, 1));
        this.add(S.plain, new T.TorusGeometry(0.045, 0.012, 4, 8).rotateY(Math.PI / 2), m, iron); } };
    link(x, top, z, x, y + 1.7, z);
    this.add(S.plain, new T.TorusGeometry(0.12, 0.025, 6, 16).rotateX(Math.PI / 2), M(x, y + 1.66, z), iron);
    for (let k = 0; k < 3; k++) { const a = k / 3 * 6.2832; link(x + Math.cos(a) * 0.1, y + 1.64, z + Math.sin(a) * 0.1, x + Math.cos(a) * 1.35, y + 0.05, z + Math.sin(a) * 1.35); }
    this.add(S.plain, new T.TorusGeometry(1.4, 0.05, 6, 64).rotateX(Math.PI / 2), M(x, y, z), iron);
    this.add(S.plain, new T.TorusGeometry(1.25, 0.03, 6, 64).rotateX(Math.PI / 2), M(x, y - 0.12, z), iron);
    this.add(S.plain, this.lathe([[0.01, -0.7], [0.08, -0.55], [0.05, -0.3], [0.1, -0.1], [0.06, 0.1], [0.01, 0.15]], 12), M(x, y, z), gold, 'own');
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832, cx = x + Math.cos(a) * 1.4, cz = z + Math.sin(a) * 1.4;
      this.add(S.plain, this.lathe([[0.01, 0], [0.07, 0.01], [0.09, 0.06], [0.05, 0.08], [0.01, 0.08]], 10), M(cx, y + 0.04, cz), gold, 'own');
      this.add(S.plain, new T.CylinderGeometry(0.03, 0.032, 0.24, 8), M(cx, y + 0.24, cz), [0.96, 0.92, 0.84, 1]);
      this.add(S.plain, this.lathe([[0.01, 0], [0.022, 0.03], [0.015, 0.07], [0.001, 0.1]], 6), M(cx, y + 0.37, cz), [1, 0.82, 0.45, 0.8], 'own'); }
  },
  // a banner: cloth with a pointed bottom, hanging slightly loose (top edge at 0)
  pennant(w, h, pt, seed) {
    const T = THREE, g = new T.PlaneGeometry(w, h, 2, 12), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), yv = p.getY(i), f = (h / 2 - yv) / h; let ny = yv - h / 2;
      if (Math.abs(x) < 0.01 && f > 0.99) ny -= pt; else if (f > 0.99) ny += 0; p.setY(i, ny); p.setZ(i, -Math.sin(f * 3.1 + seed) * 0.04 * f - (Math.abs(x) < 0.01 ? 0.03 : 0)); }
    g.computeVertexNormals(); return g;
  },
  // collision for a box (w x, h y, d z, middle at the matrix's origin)
  boxTris(tris, m, w, h, d) {
    const T = THREE, c = []; for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { const v = new T.Vector3(sx * w / 2, sy * h / 2, sz * d / 2).applyMatrix4(m); c.push([v.x, v.y, v.z]); }
    const f = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]];
    for (const [a, b, cc, dd] of f) { tris.push([c[a], c[b], c[cc]]); tris.push([c[a], c[cc], c[dd]]); }
  },
  // collision for an upright round thing: a prism with a lid
  prismTris(tris, x, y, z, r, h, n) {
    for (let i = 0; i < n; i++) { const a0 = i / n * 6.2832, a1 = (i + 1) / n * 6.2832, A = [x + Math.cos(a0) * r, y, z + Math.sin(a0) * r], B = [x + Math.cos(a1) * r, y, z + Math.sin(a1) * r], C = [B[0], y + h, B[2]], D = [A[0], y + h, A[2]];
      tris.push([A, B, C], [A, C, D], [[x, y + h, z], D, C]); }
  },
  // a detailed tree from the detailed world's tree grower, with materials that ignore its circle
  tree(D, sp) {
    const T = THREE, B = { bark: D.batch(), birch: D.batch(), leaf: [], needle: [], blossom: [] }, out = [];
    D.grow(sp, B, { leaves: 1 });
    this.TM = this.TM || { bark: D.mk(3, { map: D.mats.bark.uniforms.uDMap.value, bump: 0.06, zone: { value: new T.Vector4(0, 0, 1e9, 1) } }), leaf: this.cardMat(D, 'leaf') };
    const b = B.bark; if (b.I.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(b.C, 4)); g.setIndex(b.I); g.computeBoundingSphere();
      const m = new T.Mesh(g, this.TM.bark); m.castShadow = m.receiveShadow = true; out.push(m); }
    const L = B.leaf, n = L.length / 10; if (n) {
      const g = new T.BufferGeometry(), base = D.mats.cardGeo; for (const a in base.attributes) g.setAttribute(a, base.attributes[a]); g.setIndex(base.index); g.dispose = () => {};
      const im = new T.InstancedMesh(g, this.TM.leaf, n), Mx = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), Sc = new T.Vector3(), Cl = new T.Color();
      for (let i = 0; i < n; i++) { const o = i * 10; E.set(L[o + 4], L[o + 5], L[o + 6]); Q.setFromEuler(E); V.set(L[o], L[o + 1], L[o + 2]); Sc.setScalar(L[o + 3]); Mx.compose(V, Q, Sc); im.setMatrixAt(i, Mx); Cl.setRGB(L[o + 7], L[o + 8], L[o + 9]); im.setColorAt(i, Cl); }
      im.castShadow = im.receiveShadow = true; im.customDepthMaterial = this.cutDepth(D.mats.tex.leaf); this.fit(im); out.push(im); }
    return { objs: out, extra: [] };
  },
  // shadows of cut-out cards: only the painted part throws a shadow
  cutDepth(map) {
    this.CD = this.CD || new Map(); if (this.CD.has(map)) return this.CD.get(map);
    const m = new THREE.ShaderMaterial({ uniforms: { uDMap: { value: map } },
      vertexShader: '// nautic-detail\n#include <common>\nvarying vec2 vUv;void main(){mat4 m=modelMatrix;\n#ifdef USE_INSTANCING\nm=m*instanceMatrix;\n#endif\nvUv=uv;gl_Position=projectionMatrix*viewMatrix*(m*vec4(position,1.0));}',
      fragmentShader: '#include <common>\n#include <packing>\nuniform sampler2D uDMap;varying vec2 vUv;void main(){if(texture2D(uDMap,vUv).a<0.5)discard;gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}' });
    this.CD.set(map, m); return m;
  },
  // ---------- the hall round the plaza ----------
  // 16 stone walls with panelled faces, one arched doorway with open oak doors under a columned porch, pilasters,
  // a cornice, then a shallow glass dome on iron ribs with a lantern on top. Draws into the plaza's batches (S).
  hall(D, y, sa, S0) {
    const T = THREE, MT = this.mats(D), H = this.hex.bind(this), M = this.M.bind(this), S = { stone: S0.stone, wood: S0.wood, glass: this.batch(), iron: S0.plain }, tris = [], lights = [];
    const N = 16, R = 25, TH = 0.8, WH = 9.2, step = 6.2832 / N, chord = 2 * R * Math.sin(step / 2) + 0.02, wall = H('#e6dfcf', 1.22), base = H(BC.stoneD, 1.1), trim = H('#c9c2b2', 1.1);
    const glass = [0.62, 0.78, 0.86, 0.22], iron = H('#2f3440', 1.05), oak = H('#7a5232', 1.15);
    const dw = 6.0, dh = 7.4;
    const panel = (w, h, hole) => {
      const sh = new T.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h); sh.lineTo(-w / 2, h); sh.lineTo(-w / 2, 0);
      if (hole) { const [hw, y0, y1] = hole, hp = new T.Path(); hp.moveTo(-hw / 2, y0); hp.lineTo(hw / 2, y0); hp.lineTo(hw / 2, y1 - hw / 2); hp.absarc(0, y1 - hw / 2, hw / 2, 0, Math.PI, false); hp.lineTo(-hw / 2, y0); sh.holes.push(hp); }
      const g = new T.ExtrudeGeometry(sh, { depth: TH, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1, curveSegments: 20 }); g.translate(0, 0, -TH / 2); return g;
    };
    const tri = (a, b, c) => tris.push([a, b, c]);
    for (let i = 0; i < N; i++) {
      const a = sa + i * step, cx = Math.cos(a) * R, cz = Math.sin(a) * R, ry = -a + Math.PI / 2, door = i === 0;
      const B = M(cx, y, cz, ry), at = (x, yy, z, ry2 = 0, rx = 0, rz = 0) => B.clone().multiply(M(x, yy, z, ry2, rx, rz));
      this.add(S.stone, panel(chord, WH, door ? [dw, 0, dh] : null), B.clone(), wall, 1.6);
      const segs = door ? [[-chord / 2, -dw / 2], [dw / 2, chord / 2]] : [[-chord / 2, chord / 2]];
      for (const [x0, x1] of segs) this.add(S.stone, this.rbox(x1 - x0, 0.9, TH + 0.3, 0.05), at((x0 + x1) / 2, 0.45, 0), base);
      this.add(S.stone, this.rbox(chord + 0.1, 0.35, TH + 0.5, 0.06), at(0, WH - 0.1, 0), trim); this.add(S.stone, this.rbox(chord + 0.05, 0.2, TH + 0.3, 0.04), at(0, WH - 0.5, 0), trim);
      if (!door) { // sunk panels on both faces: a moulded frame round a slightly darker field
        for (const sz of [-1, 1]) { const z = sz * (TH / 2 + 0.03), pw = chord - 2.2, y0 = 1.5, y1 = 7.9;
          for (const [x, yy, w, h] of [[0, y0, pw, 0.14], [0, y1, pw, 0.14], [-pw / 2, (y0 + y1) / 2, 0.14, y1 - y0 + 0.14], [pw / 2, (y0 + y1) / 2, 0.14, y1 - y0 + 0.14]]) this.add(S.stone, this.rbox(w, h, 0.1, 0.03), at(x, yy, z), trim);
          this.add(S.stone, new T.PlaneGeometry(pw - 0.14, y1 - y0 - 0.14).rotateY(sz < 0 ? Math.PI : 0), at(0, (y0 + y1) / 2, z - sz * 0.02), H('#d8d0bf', 1.18), 1.6); }
      } else {
        // the doorway: a moulded arch round the opening, a keystone, a stone sill, and two oak doors standing open inside
        const ar = new T.Shape(), ro = dw / 2 + 0.45, ri = dw / 2 + 0.02, sy = dh - dw / 2;
        ar.moveTo(-ro, 0); ar.lineTo(-ro, sy); ar.absarc(0, sy, ro, Math.PI, 0, true); ar.lineTo(ro, 0); ar.lineTo(ri, 0); ar.lineTo(ri, sy); ar.absarc(0, sy, ri, 0, Math.PI, false); ar.lineTo(-ri, 0);
        for (const sz of [-1, 1]) { const g = new T.ExtrudeGeometry(ar, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1, curveSegments: 24 }); this.add(S.stone, g, at(0, 0, sz > 0 ? TH / 2 : -TH / 2 - 0.16), trim); }
        this.add(S.stone, this.rbox(0.8, 1.0, TH + 0.5, 0.05), at(0, dh + 0.3, 0), trim);
        this.add(S.stone, this.rbox(dw + 1.0, 0.08, TH + 0.8, 0.02), at(0, 0.04, 0), base);
        for (const sx of [-1, 1]) {
          const lf = new T.Shape(); lf.moveTo(0, 0); lf.lineTo(-sx * dw / 2, 0); lf.lineTo(-sx * dw / 2, dh); lf.absarc(-sx * dw / 2, sy, dw / 2, Math.PI / 2, sx > 0 ? 0 : Math.PI, sx > 0); lf.lineTo(0, 0);
          const g = new T.ExtrudeGeometry(lf, { depth: 0.12, bevelEnabled: false, curveSegments: 16 }); g.translate(0, 0, -0.06);
          const Dm = at(sx * dw / 2, 0.06, -TH / 2 - 0.1, -sx * 1.75);
          this.add(S.wood, g, Dm.clone(), oak, 0.9);
          for (const hy of [0.7, 2.6, 4.6]) this.add(S.iron, new T.BoxGeometry(dw / 2 - 0.25, 0.09, 0.03), Dm.clone().multiply(M(-sx * (dw / 4), hy, -0.08)), iron);
          for (const hy of [0.7, 2.6, 4.6]) this.add(S.iron, new T.BoxGeometry(dw / 2 - 0.25, 0.09, 0.03), Dm.clone().multiply(M(-sx * (dw / 4), hy, 0.08)), iron);
          this.add(S.iron, new T.TorusGeometry(0.13, 0.02, 6, 16), Dm.clone().multiply(M(-sx * (dw / 2 - 0.35), 2.0, -0.1)), iron);
          const c0 = new T.Vector3(0, 0, 0).applyMatrix4(Dm), c1 = new T.Vector3(-sx * dw / 2, 0, 0).applyMatrix4(Dm);
          tri([c0.x, y, c0.z], [c1.x, y, c1.z], [c1.x, y + sy, c1.z]); tri([c0.x, y, c0.z], [c1.x, y + sy, c1.z], [c0.x, y + dh, c0.z]);
        }
        // the porch: four fluted columns on square plinths, a beam, a ceiling, a pediment with a raking cornice, a lantern
        const pz = TH / 2 + 3.7, cols = [-6.4, -3.9, 3.9, 6.4], PH = 7.6;
        for (const x of cols) {
          this.add(S.stone, this.rbox(1.15, 0.4, 1.15, 0.04), at(x, 0.2, pz), base);
          const v = new T.Vector3(x, 0, pz).applyMatrix4(B); this.flutes(S.stone, v.x, y + 0.4, v.z, 0.46, 0.4, PH - 1.0, 20, trim);
          this.add(S.stone, this.rbox(1.15, 0.22, 1.15, 0.03), at(x, PH - 0.29, pz), trim);
          this.boxTris(tris, at(x, PH / 2, pz), 1.0, PH, 1.0);
        }
        const pw = 15.2, pd = pz + 0.9, pc = pd / 2;
        this.add(S.stone, this.rbox(pw + 0.6, 0.18, pd - TH / 2 + 0.6, 0.04), at(0, 0.09, (TH / 2 + pd) / 2 + 0.3), base); this.boxTris(tris, at(0, 0.09, (TH / 2 + pd) / 2 + 0.3), pw + 0.6, 0.18, pd - TH / 2 + 0.6);
        this.add(S.stone, this.rbox(pw, 1.0, pd, 0.05), at(0, PH + 0.32, pc), trim);
        this.add(S.stone, this.rbox(pw + 0.4, 0.22, pd + 0.4, 0.04), at(0, PH + 0.93, pc + 0.2), trim);
        for (let q = 0; q < 12; q++) this.add(S.stone, new T.BoxGeometry(0.22, 0.18, 0.22), at(-pw / 2 + 0.7 + q * (pw - 1.4) / 11, PH + 0.95, pd + 0.32), trim);
        const tr = new T.Shape([new T.Vector2(-pw / 2, 0), new T.Vector2(pw / 2, 0), new T.Vector2(0, 2.6)]), tg = new T.ExtrudeGeometry(tr, { depth: pd, bevelEnabled: false });
        this.add(S.stone, tg, at(0, PH + 1.04, 0.0), wall, 1.6);
        const rake = Math.atan2(2.6, pw / 2), rl = Math.hypot(2.6, pw / 2) + 0.5;
        for (const sx of [-1, 1]) this.add(S.stone, this.rbox(rl, 0.3, pd + 0.5, 0.05), at(sx * pw / 4, PH + 1.04 + 1.36, pc + 0.2, 0, 0, -sx * rake), trim);
        this.add(S.stone, new T.CircleGeometry(0.9, 32), at(0, PH + 2.0, pd + 0.02), H('#2fae8a', 1.1));
        this.add(S.stone, new T.TorusGeometry(0.9, 0.08, 6, 32), at(0, PH + 2.0, pd + 0.03), trim);
        const lc = at(0, 0, pc); const lp = new T.Vector3().setFromMatrixPosition(lc);
        this.add(S.iron, new T.CylinderGeometry(0.02, 0.02, 1.0, 6), M(lp.x, y + PH - 0.7, lp.z), iron);
        this.add(S.iron, new T.BoxGeometry(0.5, 0.06, 0.5), M(lp.x, y + PH - 1.2, lp.z), iron);
        this.add(S.iron, new T.BoxGeometry(0.4, 0.55, 0.4), M(lp.x, y + PH - 1.5, lp.z), [1, 0.86, 0.5, 0.8]);
        this.add(S.iron, new T.ConeGeometry(0.36, 0.25, 4).rotateY(Math.PI / 4), M(lp.x, y + PH - 1.12, lp.z), iron);
        lights.push({ p: [lp.x, y + PH - 1.5, lp.z], r: 9, c: [1, 0.85, 0.55] });
      }
      // a pilaster at each corner of the hall
      const pa = a + step / 2, px = Math.cos(pa) * (R + 0.15) / Math.cos(step / 2), pzz = Math.sin(pa) * (R + 0.15) / Math.cos(step / 2);
      this.add(S.stone, this.rbox(1.1, WH + 0.2, 1.3, 0.06), M(px, y + (WH + 0.2) / 2, pzz, -pa + Math.PI / 2), trim);
      this.add(S.stone, this.rbox(1.4, 0.5, 1.6, 0.06), M(px, y + 0.25, pzz, -pa + Math.PI / 2), base);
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
    const g = this.mesh(S.glass, MT.glass || this.glassMat(D, MT)); g.castShadow = false; g.renderOrder = 5;
    return { objs: [g], tris, lights };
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
