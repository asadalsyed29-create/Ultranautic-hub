// Space Track Builder: turns track parts into 3D models. Every part is modelled the same way a steel coaster
// is put together: two polished running rails, a round painted spine pipe under them, and braces from the
// rails down to the spine every metre. Special parts add their own pieces (boost lights, launch fins,
// brake fins, tunnel frames, ring gates). Geometry is built per chunk of 64 parts around the chunk's own
// start, so a track millions of metres long still draws sharp.
const TrackMesh = (() => {
  const RX = 0.6, RR = 0.095, SY = -0.5, SR = 0.19; // rail offset and radius, spine height and radius
  let M = null;
  function mats() {
    if (M) return M;
    const brushed = (() => { const S = 256, c = Tex.canvas(S, 64), x = c.getContext('2d'), r = Tex.rng(5); x.fillStyle = '#b8bcc4'; x.fillRect(0, 0, S, 64);
      for (let k = 0; k < 900; k++) { const y = r() * 64, v = 150 + r() * 90; x.strokeStyle = `rgba(${v},${v},${v + 6},${0.15 + r() * 0.25})`; x.lineWidth = 0.5 + r(); x.beginPath(); x.moveTo(r() * S, y); x.lineTo(r() * S + 40, y); x.stroke(); }
      const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
    const paint = (() => { const S = 128, n = Tex.fbm(S, S, 17, 4, 4, 0.5), c = Tex.paint(S, S, (x, y, i) => { const v = 0.9 + n[i] * 0.16; return [218 * v, 104 * v, 42 * v]; }); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
    const std = o => new THREE.MeshStandardMaterial(o);
    M = {
      rail: std({ color: 0xd8dce4, map: brushed, metalness: 1, roughness: 0.26 }),
      paint: std({ map: paint, metalness: 0.35, roughness: 0.38 }),
      dark: std({ color: 0x2a2e36, metalness: 0.7, roughness: 0.45 }),
      copper: std({ color: 0xb06a3c, metalness: 1, roughness: 0.3 }),
      glowC: std({ color: 0x0a1820, emissive: 0x38e8ff, emissiveIntensity: 2.4, roughness: 0.5 }),
      glowW: std({ color: 0x1a1a14, emissive: 0xfff0c8, emissiveIntensity: 2.2, roughness: 0.5 }),
      glowR: std({ color: 0x200808, emissive: 0xff3a2a, emissiveIntensity: 2.2, roughness: 0.5 }),
      glowM: std({ color: 0x200818, emissive: 0xff5ad0, emissiveIntensity: 2.0, roughness: 0.4 }),
      hull: std({ color: 0x8a92a0, metalness: 0.8, roughness: 0.4 }),
      deck: std({ color: 0x5a606c, metalness: 0.6, roughness: 0.6 }),
    };
    return M;
  }
  const G = () => ({ pos: [], nor: [], uv: [], idx: [] });
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  // a point / direction in a frame
  const pt = (f, x, y, z) => add(f.p, Parts.qRot(f.q, [x, y, z]));
  const dir = (f, x, y, z) => Parts.qRot(f.q, [x, y, z]);

  // a tube that follows the frames, offset (ox, oy) from the track centre
  function tube(g, F, ox, oy, r, sides, uvs = 0.5) {
    const base = g.pos.length / 3; let dist = 0;
    for (let k = 0; k < F.length; k++) {
      if (k) dist += Math.hypot(F[k].p[0] - F[k - 1].p[0], F[k].p[1] - F[k - 1].p[1], F[k].p[2] - F[k - 1].p[2]);
      for (let s = 0; s <= sides; s++) { const a = s / sides * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
        g.pos.push(...pt(F[k], ox + c * r, oy + sn * r, 0)); g.nor.push(...dir(F[k], c, sn, 0)); g.uv.push(s / sides, dist * uvs); }
    }
    for (let k = 0; k < F.length - 1; k++) for (let s = 0; s < sides; s++) { const a = base + k * (sides + 1) + s, b = a + sides + 1; g.idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  // a beam in the cross-section plane of frame f, from (ax, ay) to (bx, by), w thick, d deep (along the track)
  function beam(g, f, ax, ay, bx, by, w, d, z = 0) {
    const L = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L, px = -uy * w / 2, py = ux * w / 2;
    const c = [[ax - px, ay - py], [bx - px, by - py], [bx + px, by + py], [ax + px, ay + py]];
    const P = (i, s) => pt(f, c[i][0], c[i][1], z + s * d / 2);
    quad(g, P(0, -1), P(1, -1), P(2, -1), P(3, -1), dir(f, 0, 0, -1));
    quad(g, P(3, 1), P(2, 1), P(1, 1), P(0, 1), dir(f, 0, 0, 1));
    quad(g, P(1, -1), P(0, -1), P(0, 1), P(1, 1), dir(f, uy, -ux, 0));
    quad(g, P(3, -1), P(2, -1), P(2, 1), P(3, 1), dir(f, -uy, ux, 0));
    quad(g, P(0, -1), P(3, -1), P(3, 1), P(0, 1), dir(f, -ux, -uy, 0));
    quad(g, P(2, -1), P(1, -1), P(1, 1), P(2, 1), dir(f, ux, uy, 0));
  }
  function quad(g, a, b, c, d, n) {
    const i = g.pos.length / 3; g.pos.push(...a, ...b, ...c, ...d); for (let k = 0; k < 4; k++) g.nor.push(...n); g.uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    // keep the face pointing the way of n
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], cx = e1[1] * e2[2] - e1[2] * e2[1], cy = e1[2] * e2[0] - e1[0] * e2[2], cz = e1[0] * e2[1] - e1[1] * e2[0];
    if (cx * n[0] + cy * n[1] + cz * n[2] >= 0) g.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); else g.idx.push(i, i + 2, i + 1, i, i + 3, i + 2);
  }
  // a ring around the track (ring gates, tunnel frames): sides around, from angle a0 to a1
  function ring(g, f, R, r, cy, a0, a1, seg, sides = 6) {
    const base = g.pos.length / 3;
    for (let k = 0; k <= seg; k++) { const a = a0 + (a1 - a0) * k / seg, ca = Math.cos(a), sa = Math.sin(a);
      for (let s = 0; s <= sides; s++) { const b = s / sides * Math.PI * 2, cb = Math.cos(b), sb = Math.sin(b);
        const nx = ca * cb, ny = sa * cb, nz = sb; g.pos.push(...pt(f, ca * (R + r * cb), cy + sa * (R + r * cb), r * sb)); g.nor.push(...dir(f, nx, ny, nz)); g.uv.push(s / sides, k / seg); } }
    for (let k = 0; k < seg; k++) for (let s = 0; s < sides; s++) { const a = base + k * (sides + 1) + s, b = a + sides + 1; g.idx.push(a, a + 1, b, a + 1, b + 1, b); }
  }

  // frames along part t, starting at frame f, moved so `o` is the origin
  function framesOf(f, t, o) {
    const S = Parts.samp(t), out = [];
    for (let k = 0; k <= S.n; k++) { const d = Parts.qRot(f.q, S.pos[k]); out.push({ p: [f.p[0] + d[0] - o[0], f.p[1] + d[1] - o[1], f.p[2] + d[2] - o[2]], q: Parts.qMul(f.q, S.rot[k]) }); }
    return out;
  }
  // one part's pieces into the geometry lists
  function emit(L, f, t, o, idx, lo) {
    const F = framesOf(f, t, o), P = Parts.def(t), n = F.length - 1, sides = lo ? 5 : 8;
    tube(L.rail, F, RX, 0, RR, sides); tube(L.rail, F, -RX, 0, RR, sides);
    tube(L.paint, F, 0, SY, SR, lo ? 6 : 10, 0.25);
    const every = Math.max(1, Math.round(n / Math.max(1, Math.round(P.L / 1.1))));
    for (let k = 0; k < n; k += every) { const fr = F[k];
      beam(L.paint, fr, RX - 0.02, -0.06, 0.12, SY + 0.05, 0.1, 0.12); beam(L.paint, fr, -RX + 0.02, -0.06, -0.12, SY + 0.05, 0.1, 0.12);
      beam(L.dark, fr, RX - 0.02, -0.03, RX - 0.02, -0.16, 0.16, 0.18); beam(L.dark, fr, -RX + 0.02, -0.03, -RX + 0.02, -0.16, 0.16, 0.18); }
    // a small marker light under the spine every few parts, so a long track reads at night
    if ((idx & 3) === 0) beam(L.glowW, F[0], -0.05, SY - SR - 0.02, 0.05, SY - SR - 0.02, 0.06, 0.1);
    const fl = P.flag;
    if (fl === 'boost') for (let k = 1; k < n; k += 2) { const fr = F[k]; beam(L.glowC, fr, 0, -0.2, 0.38, -0.2, 0.05, 0.08, -0.14); beam(L.glowC, fr, 0, -0.2, -0.38, -0.2, 0.05, 0.08, -0.14); beam(L.glowC, fr, 0.16, -0.2, 0.38, -0.2, 0.05, 0.3, 0.04); beam(L.glowC, fr, -0.16, -0.2, -0.38, -0.2, 0.05, 0.3, 0.04); }
    if (fl === 'mega') for (let k = 1; k < n; k++) { const fr = F[k]; beam(L.glowM, fr, 0, -0.2, 0.38, -0.2, 0.06, 0.08, -0.14); beam(L.glowM, fr, 0, -0.2, -0.38, -0.2, 0.06, 0.08, -0.14); if (k % 2) { beam(L.glowM, fr, 0.16, -0.2, 0.42, -0.2, 0.06, 0.34, 0.04); beam(L.glowM, fr, -0.16, -0.2, -0.42, -0.2, 0.06, 0.34, 0.04); } }
    if (fl === 'ramp') for (let k = Math.round(n * 0.5); k <= n; k += 2) { beam(L.glowR, F[k], 0.62, 0.02, 0.78, 0.02, 0.06, 0.12); beam(L.glowR, F[k], -0.62, 0.02, -0.78, 0.02, 0.06, 0.12); }
    if (fl === 'launch') { tube(L.glowC, F, 0.26, SY, 0.035, 5); tube(L.glowC, F, -0.26, SY, 0.035, 5); for (let k = 0; k < n; k += 1) beam(L.dark, F[k], 0, SY - 0.1, 0, SY - 0.42, 0.04, 0.3); }
    if (fl === 'brake') for (let k = 0; k < n; k++) { beam(L.copper, F[k], 0.12, SY + 0.02, 0.12, SY - 0.4, 0.025, 0.42); beam(L.copper, F[k], -0.12, SY + 0.02, -0.12, SY - 0.4, 0.025, 0.42); if (k % 4 === 0) beam(L.glowR, F[k], 0.3, -0.25, 0.4, -0.25, 0.08, 0.08); }
    if (fl === 'tunnel') {
      for (let k = 0; k <= n; k += 3) { ring(L.hull, F[k], 2.5, 0.12, 0.7, -0.35, Math.PI + 0.35, lo ? 8 : 16); if (k % 6 === 0) beam(L.glowW, F[k], -0.3, 3.1, 0.3, 3.1, 0.06, 0.2); }
      for (const a of [-0.3, 0.5, 1.2, 1.94, 2.64, Math.PI + 0.3]) tube(L.hull, F, Math.cos(a) * 2.5, 0.7 + Math.sin(a) * 2.5, 0.07, 5);
    }
    if (fl === 'ring') { const fr = F[Math.round(n / 2)]; ring(L.glowM, fr, 2.8, 0.14, 0.2, 0, Math.PI * 2, 48, 8); ring(L.dark, fr, 3.15, 0.2, 0.2, 0, Math.PI * 2, 48, 6); }
    if (fl === 'station') for (const s of [1, -1]) for (let k = 0; k < n; k += 4) beam(L.deck, F[k], s * 1.05, -0.69, s * 2.65, -0.69, 0.08, 2.05, 1);
  }
  function toMesh(g, m) {
    if (!g.idx.length) return null;
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3)); ge.setAttribute('normal', new THREE.Float32BufferAttribute(g.nor, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2));
    ge.setIndex(g.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(g.idx, 1) : new THREE.Uint16BufferAttribute(g.idx, 1)); ge.computeBoundingSphere();
    return new THREE.Mesh(ge, m);
  }
  const KINDS = ['rail', 'paint', 'dark', 'copper', 'glowC', 'glowW', 'glowR', 'glowM', 'hull', 'deck'];
  function group(lists, o, ghost) {
    const grp = new THREE.Group(), m = mats();
    for (const k of KINDS) { const me = toMesh(lists[k], ghost || m[k]); if (me) { me.castShadow = !ghost && k !== 'hull'; me.receiveShadow = !ghost; grp.add(me); } }
    grp.userData.o = o; return grp;
  }
  // chunk c of a track: a group whose children sit around the chunk's start (userData.o = that start in track space)
  function chunk(T, c, lo) {
    const L = {}; for (const k of KINDS) L[k] = G();
    let f = T.chunkStart(c); const o = f.p.slice(), e = Math.min(T.n, (c + 1) * Parts.CH);
    for (let i = c * Parts.CH; i < e; i++) { const t = T.types[i]; emit(L, f, t, o, i, lo); f = Parts.step(f, t); }
    return group(L, o);
  }
  // one part on its own (pictures, the see-through preview while building)
  function single(t, ghost) {
    const L = {}; for (const k of KINDS) L[k] = G(); emit(L, { p: [0, 0, 0], q: [0, 0, 0, 1] }, t, [0, 0, 0], 0, false); return group(L, [0, 0, 0], ghost);
  }
  function dispose(g) { g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  return { chunk, single, dispose, mats };
})();
