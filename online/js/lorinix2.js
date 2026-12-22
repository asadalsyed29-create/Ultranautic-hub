// Lorinix's other four regions (owner only until they're released). Like the Floating Plaza, each is a sky of islands
// over a sea of cloud, joined by rope bridges; you arrive on the middle island. The layout is LOR_R in js/worlds.js.
//   Mistfall Gardens: terraced gardens, a stepped cascade, lily ponds, a blossom orchard and the great Mistfall.
//   Stormreach: dark isles under a storm that never ends, a weather station, the Thunder Spire (lightning keeps hitting it),
//               a field of basalt columns and a wind-bent wood.
//   Lantern Drift: always dusk. A lantern market, the Great Lantern Tree, a terrace where sky lanterns are let go, a teahouse.
//   Skyhold Ruins: an old gatehouse, the Sky Temple with its floating stone, a watchtower you can climb inside, fallen gardens,
//                  and old stone bridges that break off into the sky.
// Uses the builders in js/lorinix.js (lorBridge, lorWall, lorFall, lorStream, lorHouse, isleEnds...) and floatIsle in js/lands.js.

for (const th of Object.keys(LOR_R)) _lands[th] = []; // laid out by hand, no random landmarks

// which island you're on, for the place name at the top of the screen
function lorRegionPlace(p, region) {
  const LR = LOR_R[(REGIONS[region] || {}).theme]; if (!LR) return 'Lorinix skies';
  let best = null, bd = 1e9; for (const I of LR.isles) { const d = Math.hypot(p[0] - I.x, p[2] - I.z) - I.r; if (d < bd) { bd = d; best = I; } }
  return best && bd < 50 ? best.name : REGIONS[region].name;
}

// ---------- small builders shared by the four regions ----------
const L2 = {
  // the height of an island's ground at x, z: found on its real top triangles (I.g, kept when the island is built), so things
  // laid on the grass sit right on it
  gy(I, x, z) {
    if (I.g) for (const [a, b, c] of I.g) { const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (!d) continue; const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d;
      if (u >= -1e-4 && v >= -1e-4 && u + v <= 1.0001) return a[1] * u + b[1] * v + c[1] * (1 - u - v); }
    return lorTopY(I.top, Math.min(1, Math.hypot(x - I.x, z - I.z) / I.r));
  },
  // a wall or floor you can't see but can't roll through (glass panes are drawn see-through, so they need this)
  hexOf(c) { return '#' + c.slice(0, 3).map(v => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join(''); },
  // a quick ground height on an island's top: its top triangles sorted into 4 m squares (null off the top)
  ground(I) {
    const B = new Map(), S = 4, key = (i, j) => i * 100003 + j;
    for (const t of I.g) { const i0 = Math.floor(Math.min(t[0][0], t[1][0], t[2][0]) / S), i1 = Math.floor(Math.max(t[0][0], t[1][0], t[2][0]) / S), j0 = Math.floor(Math.min(t[0][2], t[1][2], t[2][2]) / S), j1 = Math.floor(Math.max(t[0][2], t[1][2], t[2][2]) / S);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = key(i, j); let l = B.get(k); if (!l) B.set(k, l = []); l.push(t); } }
    return (x, z) => { const l = B.get(key(Math.floor(x / S), Math.floor(z / S))); if (l) for (const [a, b, c] of l) { const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (!d) continue; const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d;
      if (u >= -1e-4 && v >= -1e-4 && u + v <= 1.0001) return a[1] * u + b[1] * v + c[1] * (1 - u - v); } return null; };
  },
  solid(mb, a, b, c, d) { mb.tris.push([a, b, c]); if (d) mb.tris.push([a, c, d]); },
  // a round leafy tree
  tree(dmb, x, y, z, sc, R, k, leaf, bark) {
    if (L2.out) { L2.out.trees.push({ kind: 'leafy', x, y, z, s: sc * 1.15, col: L2.hexOf(leaf), seed: R(k, 11) }); dmb = L2.out.t; }
    dmb.cyl(x, y - 0.2, z, 0.34 * sc, 0.24 * sc, 3.4 * sc, 7, bark || hex('#5e4430'));
    for (let q = 0; q < 4; q++) { const b = q * 1.7 + k; dmb.ico(x + Math.cos(b) * 1.1 * sc * (q ? 1 : 0), y + (3.9 + R(q, k) * 1.1) * sc, z + Math.sin(b) * 1.1 * sc * (q ? 1 : 0), (1.6 + R(k, q + 3) * 0.7) * sc * (q ? 0.85 : 1.15), 1, () => shadeC(leaf, 0.78 + R(q, k + 7) * 0.24)); }
  },
  // a blossom tree: a bent trunk, a few branches, clouds of pink with lighter tips
  blossom(dmb, x, y, z, sc, R, k) {
    if (L2.out) { L2.out.trees.push({ kind: 'blossom', x, y, z, s: sc * 1.1, seed: R(k, 12) }); dmb = L2.out.t; }
    const lean = (R(k, 1) - 0.5) * 1.2, top = [x + lean * sc, y + 2.8 * sc, z + (R(k, 2) - 0.5) * sc];
    MB.tube(dmb, [[x, y - 0.2, z], [x + lean * 0.4 * sc, y + 1.4 * sc, z], top], t => (0.32 - t * 0.12) * sc, 6, hex('#4a3428'));
    for (let b = 0; b < 4; b++) { const a = b * 1.57 + R(k, b) * 0.8, e = [top[0] + Math.cos(a) * 2.3 * sc, top[1] + (1 + R(b, k) * 0.9) * sc, top[2] + Math.sin(a) * 2.3 * sc];
      MB.tube(dmb, [top, e], t => (0.16 - t * 0.08) * sc, 5, hex('#4a3428'));
      dmb.ico(e[0], e[1] + 0.5 * sc, e[2], (1.5 + R(b, k + 3) * 0.5) * sc, 1, (nx, ny) => shadeC(hex(ny > 0.45 ? '#f6cfdc' : R(b, k + 9) < 0.5 ? '#e9a6bf' : '#df96b2'), 0.9 + R(b, k + 4) * 0.12)); }
    dmb.ico(top[0], top[1] + 1.6 * sc, top[2], 1.9 * sc, 1, (nx, ny) => hex(ny > 0.4 ? '#f8d8e2' : '#e6a2bc'));
  },
  // a weeping willow: a thick trunk, a dome of leaves and long strands hanging to the ground
  willow(dmb, x, y, z, sc, R, k) {
    MB.tube(dmb, [[x, y - 0.2, z], [x + 0.3 * sc, y + 2.5 * sc, z], [x, y + 4.8 * sc, z + 0.2 * sc]], t => (0.55 - t * 0.25) * sc, 7, hex('#5a4634'));
    const cy = y + 5.4 * sc, cr = 3.6 * sc; dmb.ico(x, cy, z, [cr, cr * 0.55, cr], 1, (nx, ny) => shadeC(hex('#5f8a3e'), 0.78 + ny * 0.2));
    const n = 40; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R(i, k) * 0.2, rr = cr * (0.7 + R(i, k + 1) * 0.35), x0 = x + Math.cos(a) * rr, z0 = z + Math.sin(a) * rr, len = (3.6 + R(i, k + 2) * 1.4) * sc, w = 0.32 * sc, px = -Math.sin(a) * w, pz = Math.cos(a) * w, ox = Math.cos(a) * 0.5 * sc, oz = Math.sin(a) * 0.5 * sc;
      const col = shadeC(hex(i % 3 ? '#6a9446' : '#7aa452'), 0.82 + R(i, k + 3) * 0.2);
      dmb.tri2([x0 - px, cy - 0.3, z0 - pz], [x0 + px, cy - 0.3, z0 + pz], [x0 + ox + px * 0.5, cy - len, z0 + oz + pz * 0.5], col);
      dmb.tri2([x0 - px, cy - 0.3, z0 - pz], [x0 + ox + px * 0.5, cy - len, z0 + oz + pz * 0.5], [x0 + ox - px * 0.5, cy - len * 0.92, z0 + oz - pz * 0.5], shadeC(col, 0.92)); }
  },
  // a bare, wind-bent tree (Stormreach): everything leans downwind (+x)
  bent(dmb, x, y, z, sc, R, k) {
    const bark = shadeC(hex('#3e3a36'), 0.9 + R(k, 1) * 0.15), lean = 2.4 + R(k, 2) * 1.6, P = [[x, y - 0.3, z], [x + lean * 0.25 * sc, y + 2.4 * sc, z], [x + lean * 0.75 * sc, y + 4.6 * sc, z + 0.3 * sc], [x + lean * 1.5 * sc, y + 6.2 * sc, z + 0.2 * sc]];
    MB.tube(dmb, P, t => (0.42 - t * 0.3) * sc, 6, bark);
    for (let b = 0; b < 5; b++) { const s0 = P[1 + (b % 3)], a = (R(b, k + 3) - 0.5) * 2.4, L = (1.6 + R(b, k + 4) * 1.8) * sc, e = [s0[0] + L * 0.9, s0[1] + L * (0.15 + R(b, k) * 0.3), s0[2] + Math.sin(a) * L * 0.7];
      MB.tube(dmb, [s0, [(s0[0] + e[0]) / 2, (s0[1] + e[1]) / 2 + 0.2, (s0[2] + e[2]) / 2], e], t => (0.15 - t * 0.1) * sc, 4, bark);
      if (R(b, k + 6) < 0.55) dmb.ico(e[0] + 0.3, e[1], e[2], (0.6 + R(b, k + 7) * 0.4) * sc, 0, () => shadeC(hex('#3f4a34'), 0.8 + R(b, k) * 0.2)); }
  },
  // a hanging paper lantern on a short cord (glowing)
  lantern(dmb, x, y, z, col, s) {
    s = s || 1; dmb.cyl(x, y + 0.42 * s, z, 0.012, 0.012, 0.5 * s, 3, hex('#2a2420'), false);
    dmb.cyl(x, y + 0.36 * s, z, 0.13 * s, 0.13 * s, 0.07 * s, 8, hex('#2a2420'));
    dmb.sph([x, y, z], [0.3 * s, 0.38 * s, 0.3 * s], 8, glowC(col), 0); for (const yy of [-0.42, 0.34]) dmb.cyl(x, y + yy * s, z, 0.14 * s, 0.14 * s, 0.06 * s, 8, hex('#2a2420'));
  },
  // a plain stone column; broken ones end in a jagged top
  column(mb, dmb, x, y, z, r, h, stone, broken, R, k) {
    mb.box(x - r * 1.25, y - 0.3, z - r * 1.25, x + r * 1.25, y + 0.5, z + r * 1.25, shadeC(stone, 0.9)); // base
    mb.cyl(x, y + 0.5, z, r, r * 0.88, h, 12, stone);
    for (let f = 0; f < 12; f++) { const a = f / 12 * 6.283 + 0.26; dmb.box(x + Math.cos(a) * r * 0.93 - 0.04, y + 0.6, z + Math.sin(a) * r * 0.93 - 0.04, x + Math.cos(a) * r * 0.93 + 0.04, y + 0.4 + h, z + Math.sin(a) * r * 0.93 + 0.04, shadeC(stone, 0.78), true, true); } // fluting
    if (!broken) { mb.box(x - r * 1.2, y + 0.5 + h, z - r * 1.2, x + r * 1.2, y + 1.1 + h, z + r * 1.2, shadeC(stone, 0.95)); return; }
    const yt = y + 0.5 + h; for (let q = 0; q < 6; q++) { const a = q / 6 * 6.283, up = 0.3 + R(q, k) * 0.9; dmb.tri([x + Math.cos(a) * r * 0.88, yt, z + Math.sin(a) * r * 0.88], [x + Math.cos(a + 1.05) * r * 0.88, yt, z + Math.sin(a + 1.05) * r * 0.88], [x, yt + up, z], shadeC(stone, 0.85)); }
  },
  // stone ruins: a stretch of broken wall, blocks stepping down where it fell
  ruinWall(mb, dmb, x0, z0, x1, z1, y, h, stone, R, k) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(L / 1.4)), ux = (x1 - x0) / L, uz = (z1 - z0) / L, px = -uz * 0.45, pz = ux * 0.45;
    for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, hh = h * (0.25 + 0.75 * Math.abs(Math.sin(i * 0.7 + k))) * (0.8 + R(i, k) * 0.3);
      for (let row = 0; row * 0.7 < hh; row++) { const o = (row % 2) * 0.35, a = Math.max(0, t0 + o / L), b = Math.min(1, t1 + o / L), ax = x0 + (x1 - x0) * a, az = z0 + (z1 - z0) * a, bx = x0 + (x1 - x0) * b, bz = z0 + (z1 - z0) * b, yy = y + row * 0.7;
        const c = shadeC(stone, 0.84 + R(i * 7 + row, k) * 0.2);
        mb.quad([ax - px, yy, az - pz], [bx - px, yy, bz - pz], [bx - px, yy + 0.66, bz - pz], [ax - px, yy + 0.66, az - pz], c); mb.quad([bx + px, yy, bz + pz], [ax + px, yy, az + pz], [ax + px, yy + 0.66, az + pz], [bx + px, yy + 0.66, bz + pz], shadeC(c, 0.9));
        mb.quad([ax - px, yy + 0.66, az - pz], [bx - px, yy + 0.66, bz - pz], [bx + px, yy + 0.66, bz + pz], [ax + px, yy + 0.66, az + pz], shadeC(c, 1.05)); }
      if (R(i, k + 3) < 0.35) for (let v = 0; v < 3; v++) { const t = t0 + R(v, i + k) * (t1 - t0), vx = x0 + (x1 - x0) * t - px * 1.1, vz = z0 + (z1 - z0) * t - pz * 1.1; dmb.tri2([vx, y + hh * 0.9, vz], [vx + 0.3, y + hh * 0.9, vz], [vx + 0.15, y + hh * (0.2 + R(v, k) * 0.4), vz], hex(v % 2 ? '#4f7a3a' : '#5f8a44')); } } // ivy
  },
  // an old stone bridge that leaves an island's edge and breaks off in mid-air, with broken pieces floating below
  broken(mb, dmb, A, ux, uz, len, stone, R, k, chunks) {
    const px = -uz, pz = ux, w = 2.6, n = Math.round(len / 1.6);
    for (let i = 0; i < n; i++) { const t0 = i / n * len, t1 = (i + 1) / n * len, last = i === n - 1, ya = A[1] - t0 * 0.02, yb = A[1] - t1 * 0.02, cut = last ? (R(k, 3) - 0.5) * 1.4 : 0;
      const a = [A[0] + ux * t0, ya, A[2] + uz * t0], b = [A[0] + ux * (t1 + cut), yb, A[2] + uz * (t1 + cut)], b2 = [A[0] + ux * (t1 - cut), yb, A[2] + uz * (t1 - cut)], c = shadeC(stone, 0.86 + R(i, k) * 0.16);
      mb.quad([a[0] - px * w, a[1], a[2] - pz * w], [a[0] + px * w, a[1], a[2] + pz * w], [b2[0] + px * w, b2[1], b2[2] + pz * w], [b[0] - px * w, b[1], b[2] - pz * w], c); // the deck, facing up
      for (const sd of [-1, 1]) { const q0 = [a[0] + px * w * sd, a[1], a[2] + pz * w * sd], q1 = sd < 0 ? [b[0] - px * w, b[1], b[2] - pz * w] : [b2[0] + px * w, b2[1], b2[2] + pz * w];
        mb.quad(sd < 0 ? q1 : q0, sd < 0 ? q0 : q1, [(sd < 0 ? q0 : q1)[0], q0[1] - 1.6, (sd < 0 ? q0 : q1)[2]], [(sd < 0 ? q1 : q0)[0], q1[1] - 1.6, (sd < 0 ? q1 : q0)[2]], shadeC(stone, 0.8)); // the sides
        if (!last || sd < 0) mb.box(q0[0] - 0.3, q0[1], q0[2] - 0.3, q0[0] + 0.3, q0[1] + (i % 3 === 1 && R(i, sd + k) < 0.5 ? 0.4 : 1.0), q0[2] + 0.3, shadeC(stone, 0.95)); } // the parapet, gappy
      // the arch underneath
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], dep = 1.6 + 2.2 * (1 - Math.abs(Math.sin((t0 + t1) / 2 / 9 * Math.PI)));
      dmb.quad([b[0] - px * w * 0.95, b[1] - 1.6, b[2] - pz * w * 0.95], [a[0] - px * w * 0.95, a[1] - 1.6, a[2] - pz * w * 0.95], [m[0] - px * w * 0.95, m[1] - dep, m[2] - pz * w * 0.95], [m[0] - px * w * 0.95, m[1] - dep, m[2] - pz * w * 0.95], shadeC(stone, 0.72)); }
    // pieces that fell off, hanging in the air below the break
    for (let q = 0; q < 5; q++) { const d = len + 3 + q * 4.5 + R(q, k) * 3, p = [A[0] + ux * d + px * (R(q, k + 1) - 0.5) * 6, A[1] - 4 - q * 3.5 - R(q, k + 2) * 4, A[2] + uz * d + pz * (R(q, k + 1) - 0.5) * 6];
      chunks.push({ p, s: 0.9 + R(q, k + 3) * 1.4, ph: R(q, k + 4) * 6, spin: (R(q, k + 5) - 0.5) * 0.3 }); }
  },
  // the paving of a round square: rings of slabs, a kerb
  paving(mb, dmb, cx, y, cz, r0, r1, cols, R, k) {
    for (let ra = r0, ri = 0; ra < r1; ra += 3, ri++) { const rb = Math.min(r1, ra + 3), n = Math.max(6, Math.round(6.283 * ra / 3.2)), off = R(ri, k) * 6.28;
      for (let i = 0; i < n; i++) { const a0 = off + i / n * 6.283, a1 = off + (i + 1) / n * 6.283, c = shadeC(cols[(i + ri) % cols.length], 0.92 + R(i, ri + k) * 0.1);
        mb.quad([cx + Math.cos(a1) * ra, y, cz + Math.sin(a1) * ra], [cx + Math.cos(a1) * rb, y, cz + Math.sin(a1) * rb], [cx + Math.cos(a0) * rb, y, cz + Math.sin(a0) * rb], [cx + Math.cos(a0) * ra, y, cz + Math.sin(a0) * ra], c);
        dmb.quad([cx + Math.cos(a0) * rb, y + 0.01, cz + Math.sin(a0) * rb], [cx + Math.cos(a1) * rb, y + 0.01, cz + Math.sin(a1) * rb], [cx + Math.cos(a1) * rb * 0.993, y + 0.01, cz + Math.sin(a1) * rb * 0.993], [cx + Math.cos(a0) * rb * 0.993, y + 0.01, cz + Math.sin(a0) * rb * 0.993], shadeC(c, 0.72)); } }
    if (r0 < 0.5) return; for (let i = 0; i < 24; i++) { const a0 = i / 24 * 6.283, a1 = (i + 1) / 24 * 6.283; mb.quad([cx, y, cz], [cx + Math.cos(a1) * r0, y, cz + Math.sin(a1) * r0], [cx + Math.cos(a0) * r0, y, cz + Math.sin(a0) * r0], [cx, y, cz], cols[0]); }
  },
  // a round pool of water lying on the ground (deco: you roll through it like a shallow puddle)
  pool(dmb, cx, y, cz, r, col, rim, R, k) {
    const n = Math.max(12, Math.round(r * 2.2)); for (let i = 0; i < n; i++) { const a0 = i / n * 6.283, a1 = (i + 1) / n * 6.283; dmb.tri([cx, y, cz], [cx + Math.cos(a1) * r, y, cz + Math.sin(a1) * r], [cx + Math.cos(a0) * r, y, cz + Math.sin(a0) * r], col);
      if (rim) dmb.ico(cx + Math.cos(a0) * (r + 0.3), y + 0.05, cz + Math.sin(a0) * (r + 0.3), 0.5 + R(i, k) * 0.45, 0, () => shadeC(rim, 0.85 + R(i, k + 1) * 0.2)); }
  },
  // flowers scattered in a patch
  flowers(dmb, I, cx, cz, rad, n, cols, R, k) { if (L2.out) dmb = L2.out.g; for (let f = 0; f < n; f++) { const a = R(f, k) * 6.283, d = Math.sqrt(R(f, k + 1)) * rad, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, y = L2.gy(I, x, z);
    if (L2.out) L2.out.fl.push(x, y, z, R(f, k + 5));
    dmb.cyl(x, y, z, 0.03, 0.03, 0.35, 3, hex('#4a7a34'), false); dmb.ico(x, y + 0.4, z, 0.16 + R(f, k + 2) * 0.08, 0, () => hex(cols[f % cols.length])); } },
  // grass tufts
  tufts(dmb, I, n, R, k, col, keep) { if (L2.out) dmb = L2.out.g; for (let t = 0; t < n; t++) { const a = R(t, k) * 6.283, d = Math.sqrt(R(t, k + 1)) * I.r * 0.92, x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (keep && !keep(x, z)) continue; const y = L2.gy(I, x, z);
    for (let b = 0; b < 3; b++) { const ba = b * 2.1 + t, h = 0.5 + R(t, b + k) * 0.5; dmb.tri2([x + Math.cos(ba) * 0.25, y - 0.05, z + Math.sin(ba) * 0.25], [x - Math.cos(ba) * 0.25, y - 0.05, z - Math.sin(ba) * 0.25], [x + Math.cos(ba + 1) * 0.2, y + h, z + Math.sin(ba + 1) * 0.2], shadeC(col, 0.85 + R(t, b) * 0.2)); } } },
  // a sloping ramp (solid) with a stone body underneath: from a (low) to b (high), w wide
  ramp(mb, dmb, a, b, w, top, side) {
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]), ux = (b[0] - a[0]) / L, uz = (b[2] - a[2]) / L, px = -uz * w, pz = ux * w, y0 = Math.min(a[1], b[1]) - 1;
    const A0 = [a[0] - px, a[1], a[2] - pz], A1 = [a[0] + px, a[1], a[2] + pz], B0 = [b[0] - px, b[1], b[2] - pz], B1 = [b[0] + px, b[1], b[2] + pz];
    mb.quad(A0, A1, B1, B0, top);
    mb.quad([A0[0], y0, A0[2]], A0, B0, [B0[0], y0, B0[2]], side); mb.quad(A1, [A1[0], y0, A1[2]], [B1[0], y0, B1[2]], B1, side);
    mb.quad([B0[0], y0, B0[2]], B0, B1, [B1[0], y0, B1[2]], shadeC(side, 0.9));
    const n = Math.round(L / 0.8); for (let i = 1; i < n; i++) { const t = i / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 0.015, a[2] + (b[2] - a[2]) * t]; dmb.quad([p[0] - px, p[1], p[2] - pz], [p[0] + px, p[1], p[2] + pz], [p[0] + px + ux * 0.07, p[1], p[2] + pz + uz * 0.07], [p[0] - px + ux * 0.07, p[1], p[2] - pz + uz * 0.07], shadeC(top, 0.75)); } // tread lines
  },
  // a bench facing direction yaw
  bench(mb, x, y, z, yaw) { mb.push([x, y, z], M4.rotY(yaw)); mb.box(-1.5, 0.45, -0.32, 1.5, 0.58, 0.32, hex('#8a6a48')); mb.box(-1.5, 0.58, 0.24, 1.5, 1.2, 0.36, hex('#7a5a3c')); for (const sx of [-1.3, 1.3]) mb.box(sx - 0.09, -0.1, -0.28, sx + 0.09, 0.45, 0.28, hex('#2e3036')); mb.pop(); },
  // a lamp post with a warm glass head
  lamp(mb, dmb, s, x, y, z, h) { h = h || 4; mb.cyl(x, y - 0.1, z, 0.16, 0.12, h, 7, hex('#2a2c30')); dmb.box(x - 0.32, y + h, z - 0.32, x + 0.32, y + h + 0.7, z + 0.32, glowC(hex('#ffd896'))); dmb.cone(x, y + h + 0.7, z, 0.5, 0.42, 4, hex('#2a2c30')); s.lights.push({ p: [x, y + h + 0.4, z], r: 14, c: [1, 0.82, 0.55] }); },
};

// the finishing touches every island gets: worn paths out to its bridges, darker and lighter patches in the grass, bushes,
// stones, wild flowers. Nothing goes where something was built (Q.keep) or on the way to a bridge.
L2.dress = function (Q, R, C, L, clear, k) {
  const { I, dmb } = Q, gy = (x, z) => L2.gy(I, x, z), sd = 700 + k * 53, inKeep = (x, z, r) => Q.keep.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr + (r || 0)), pc = C(L.path);
  // the paths: from the middle (or the edge of whatever stands there) out to each bridge, winding a little
  Q.ends.forEach((e, j) => { const ax = I.x, az = I.z, bx = e.p[0], bz = e.p[2], Ln = Math.hypot(bx - ax, bz - az), n = Math.ceil(Ln / 1.4), ux = (bx - ax) / Ln, uz = (bz - az) / Ln, px = -uz, pz = ux;
    const at = i => { const t = i / n, o = Math.sin(t * Ln * 0.045 + j * 2 + k) * 3 * Math.min(1, t * 4, (1 - t) * 4), w = 1.25 + R(i, sd + j) * 0.4, x = ax + (bx - ax) * t + px * o, z = az + (bz - az) * t + pz * o; return [x, z, w]; };
    for (let i = 0; i < n; i++) { const [x0, z0, w0] = at(i), [x1, z1, w1] = at(i + 1); if (inKeep(x0, z0) || inKeep(x1, z1)) continue; const c = shadeC(pc, 0.88 + R(i, sd + 7) * 0.16);
      const A = [x0 - px * w0, 0, z0 - pz * w0], B = [x0 + px * w0, 0, z0 + pz * w0], Cc = [x1 + px * w1, 0, z1 + pz * w1], D = [x1 - px * w1, 0, z1 - pz * w1]; for (const p of [A, B, Cc, D]) p[1] = gy(p[0], p[2]) + 0.05;
      dmb.quad(A, B, Cc, D, c, true); (Q.paths = Q.paths || []).push([x0, z0, x1, z1, Math.max(w0, w1)]);
      if (R(i, sd + 9) < 0.35) { const sdd = R(i, sd + 10) < 0.5 ? -1 : 1, sx = x0 + px * (w0 + 0.3) * sdd, sz = z0 + pz * (w0 + 0.3) * sdd; dmb.ico(sx, gy(sx, sz) + 0.05, sz, 0.18 + R(i, sd + 11) * 0.2, 0, () => shadeC(C(L.stone), 0.85 + R(i, sd + 12) * 0.25)); } } });
  // patches of different grass, laid flat on the ground
  for (let t = 0; t < I.r * 0.45; t++) { const a = R(t, sd + 20) * 6.283, d = Math.sqrt(R(t, sd + 21)) * I.r * 0.9, x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d, rr = 3 + R(t, sd + 22) * 7; if (inKeep(x, z, rr)) continue;
    const col = shadeC(C(L.patch[t % L.patch.length]), 0.94 + R(t, sd + 23) * 0.1), m = 10, pts = []; for (let q = 0; q < m; q++) { const b = q / m * 6.283, f = rr * (0.6 + R(q, t + sd) * 0.45), px = x + Math.cos(b) * f, pz = z + Math.sin(b) * f; pts.push([px, gy(px, pz) + 0.025, pz]); }
    (Q.patches = Q.patches || []).push([x, z, rr * 0.8, col]);
    const mid = [x, gy(x, z) + 0.025, z]; for (let q = 0; q < m; q++) dmb.tri(mid, pts[(q + 1) % m], pts[q], col, true); }
  // bushes and stones
  for (let t = 0; t < I.r * 0.8; t++) { const a = R(t, sd + 30) * 6.283, d = Math.sqrt(R(t, sd + 31)) * I.r * 0.9, x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (!clear(Q, x, z, 1.5)) continue; const y = gy(x, z);
    if (t % 4 === 3) { dmb.ico(x, y + 0.1, z, [0.5 + R(t, sd + 32) * 0.9, 0.35 + R(t, sd + 33) * 0.5, 0.5 + R(t, sd + 34) * 0.8], 0, (nx, ny) => shadeC(C(ny > 0.6 && L.bush !== '#3f4a34' ? L.patch[0] : L.stone), 0.82 + R(t, sd + 35) * 0.25)); continue; }
    const n = 2 + (t % 3), bc = C(L.bush); for (let q = 0; q < n; q++) { const b = q * 2.3 + t, o = q ? 0.6 + R(q, t) * 0.4 : 0; dmb.ico(x + Math.cos(b) * o, y + 0.5 + R(q, t + sd) * 0.3, z + Math.sin(b) * o, 0.6 + R(t, q + sd) * 0.45, 1, (nx, ny) => shadeC(bc, 0.74 + ny * 0.18 + R(q, t) * 0.12)); }
    if (L.bloom && R(t, sd + 36) < 0.3) for (let f = 0; f < 5; f++) { const b = f * 1.3 + t; dmb.ico(x + Math.cos(b) * 0.7, y + 0.9 + R(f, t) * 0.3, z + Math.sin(b) * 0.7, 0.1, 0, () => C(L.bloom[(f + t) % L.bloom.length])); } }
  // more grass tufts all over
  L2.tufts(dmb, I, Math.round(I.r * 3), R, sd + 40, C(L.patch[1]), (x, z) => !inKeep(x, z) && clear(Q, x, z, -2));
};

// ---------- building a region ----------
function buildLorRegion(gl, st, T, game, th) {
  const LR = LOR_R[th], IS = LR.isles, C = hex, R = (a, b) => T.N.hash(a, b, 4300 + LR.cloud * 7);
  const lor = game.lor = { band: [], mills: [], falls: [], spots: {}, mist: [], chunks: [], spin: [], lanterns: [], sky: [], crystal: null, spire: null, bolts: [] };
  const LOOK = {
    'lor-mist': { grass: '#7fb06a', rock: '#a0a296', wall: '#d8d6c8', shapes: [0, 1, 0, 3], path: '#b4aa90', bush: '#4f7a3c', patch: ['#6f9c5a', '#749f5e', '#6a9656'], stone: '#9a9a8e', bloom: ['#ffffff', '#f6c8d8', '#f0d060'] },
    'lor-storm': { raw: true, grass: '#4f6150', rock: '#565a64', wall: '#6a6e78', shapes: [0, 3, 1, 0], path: '#57534e', bush: '#3f4a34', patch: ['#475846', '#4b5c48', '#435442'], stone: '#4a4e58', bloom: ['#b8b4c8', '#8a9aa8'] },
    'lor-lantern': { grass: '#7a9a58', rock: '#a08a70', wall: '#c8b494', shapes: [0, 3, 1, 1], path: '#9a7e5e', bush: '#5a7a3e', patch: ['#6e8c4e', '#728f50', '#6a874b'], stone: '#8a7a68', bloom: ['#f0c060', '#f08050', '#ffffff'] },
    'lor-skyhold': { grass: '#88a066', rock: '#b0a890', wall: '#c8c2b0', shapes: [0, 3, 1, 0], path: '#aca48c', bush: '#5f8a44', patch: ['#7a925c', '#7e965e', '#76905a'], stone: '#b0a890', bloom: ['#ffffff', '#e8a0c0', '#b8a0e0', '#f0d060'] },
  }[th];
  // every island its own landmark: a mesh you can roll on (mb), details (dmb) and see-through bits (cl)
  L2.out = { t: new MeshBuilder(), g: new MeshBuilder(), trees: [], fl: [] };
  const P = IS.map((I, k) => { const mb = new MeshBuilder().collect(), dmb = new MeshBuilder(), cl = new MeshBuilder(), s = { key: 'L:lor-' + I.id, items: [], lights: [], triggers: [], label: null, x: I.x, z: I.z, far: 7000, rad: I.r + 90, signs: [], spots: [] };
    const n0 = mb.tris.length, rim = floatIsle(mb, dmb, I.x, I.z, I.top, I.r, LOOK.shapes[k], 9500 + LR.cloud * 31 + k * 17, R, C(LOOK.grass), C(LOOK.rock), LOOK.raw);
    I.g = mb.tris.slice(n0).filter(t => t.every(p => p[1] > I.top - 0.45)); // its grassy top
    const rimD = []; rim.forEach((p, i) => { const q = rim[(i + 1) % rim.length]; for (let j = 0; j < 6; j++) rimD.push([p[0] + (q[0] - p[0]) * j / 6, p[1] + (q[1] - p[1]) * j / 6, p[2] + (q[2] - p[2]) * j / 6]); }); // the rim with more points, to find a spot on it
    return { I, mb, dmb, cl, s, rim, rimD, gaps: [], ends: [], keep: [] }; });
  // the bridges between them
  const bridges = [];
  for (const [a, b] of LOR_R_LINKS[th]) { const A = P[a], B = P[b], ea = isleEnds(A.rim, A.I.x, A.I.z, Math.atan2(B.I.z - A.I.z, B.I.x - A.I.x), A.I.top), eb = isleEnds(B.rim, B.I.x, B.I.z, Math.atan2(A.I.z - B.I.z, A.I.x - B.I.x), B.I.top);
    for (const [E, Q] of [[ea, A], [eb, B]]) for (const p of E) p[1] = L2.gy(Q.I, p[0], p[2]) + 0.14; // the planks start just above the real grass, so you roll straight on
    A.gaps.push([ea[1][0], ea[1][2], 9]); B.gaps.push([eb[1][0], eb[1][2], 9]); A.ends.push({ to: b, p: ea[0], e: ea[1] }); B.ends.push({ to: a, p: eb[0], e: eb[1] }); bridges.push([ea, eb]);
    A.s.spots.push({ kind: 'lift', name: 'Bridge to ' + B.I.name, p: ea[0] }); B.s.spots.push({ kind: 'lift', name: 'Bridge to ' + A.I.name, p: eb[0] }); }
  // keep paths from each island's middle to its bridges clear of trees and things
  const clear = (Q, x, z, r) => !Q.ends.some(e => { const ax = Q.I.x, az = Q.I.z, vx = e.e[0] - ax, vz = e.e[2] - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz))); return Math.hypot(x - ax - vx * t, z - az - vz * t) < r + 4; }) && !Q.keep.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr + r);
  const ctx = { T, R, C, P, lor, clear, th };
  ({ 'lor-mist': lorMist, 'lor-storm': lorStorm, 'lor-lantern': lorLantern, 'lor-skyhold': lorSkyhold })[th](ctx);
  P.forEach((Q, k) => L2.dress(Q, R, C, LOOK, clear, k));
  const out = [];
  // the low wall round each island's rim, cut in short lengths so the gaps for bridges and waterfalls are only as wide as they need to be
  const dense = rim => { const o = []; rim.forEach((p, i) => { const q = rim[(i + 1) % rim.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / 3)); for (let j = 0; j < n; j++) o.push([p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n, p[2] + (q[2] - p[2]) * j / n]); }); return o; };
  P.forEach((Q, k) => { if (!Q.noWall) lorWall(Q.mb, dense(Q.rim), Q.I.x, Q.I.z, C(LOOK.wall), Q.gaps.map(g => [g[0], g[1], g[2] > 9 ? g[2] : 5.5]));
    Q.s.signs.push({ p: [Q.I.x + (Q.signAt ? Q.signAt[0] : 0), L2.gy(Q.I, Q.I.x, Q.I.z) + (Q.signAt ? Q.signAt[1] : 7), Q.I.z + (Q.signAt ? Q.signAt[2] : 0)], t: Q.I.name });
    Q.s.mesh = Q.mb.build(gl); Q.s.deco = Q.dmb.build(gl); Q.s.clear = Q.cl.build(gl); st.grid.add(Q.mb.tris, Q.s); out.push(Q.s); });
  bridges.forEach(([ea, eb], k) => { const mb = new MeshBuilder().collect(), dmb = new MeshBuilder(), mx = (ea[1][0] + eb[1][0]) / 2, mz = (ea[1][2] + eb[1][2]) / 2;
    const s = { key: 'L:lor-br' + k, items: [], lights: [], triggers: [], label: null, x: mx, z: mz, far: 7000, rad: Math.hypot(ea[1][0] - eb[1][0], ea[1][2] - eb[1][2]) / 2 + 30, signs: [], spots: [] };
    isleBridge(mb, dmb, ea, eb, th === 'lor-storm' ? 2.4 : 2.6); s.mesh = mb.build(gl); s.deco = dmb.build(gl); st.grid.add(mb.tris, s); out.push(s); });
  // the detailed world (js/detail-world.js) grows grass blades and detailed trees on the islands near you; the plain trees and
  // tufts sit in their own meshes so they can step aside there
  const O = L2.out; L2.out = null; lor.decoT = O.t.build(gl); lor.decoG = O.g.build(gl);
  lor.det = { trees: O.trees, fl: O.fl, isles: P.map(Q => { const I = Q.I, segD = (x, z, [ax, az, bx, bz]) => { const vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1))); return Math.hypot(x - ax - vx * t, z - az - vz * t); };
    return { I, gy: L2.ground(I), skip: new Set(I.g), grass: C(LOOK.grass), dry: !!LOOK.raw,
      keepAt: (x, z) => Q.keep.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr),
      bare: (x, z) => Math.hypot(x - I.x, z - I.z) > I.r * 0.97 || Q.keep.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr) || (Q.paths || []).some(sg => segD(x, z, sg) < sg[4] + 0.15),
      colAt: (x, z) => { for (const [px, pz, pr, pc] of Q.patches || []) if (Math.hypot(x - px, z - pz) < pr) return pc; return null; } }; }) };
  lor.extra = lorExtra; lor.bridges = bridges; // (the bridges' ends: [[in, edge] of one isle, [in, edge] of the other])
  return out;
}

// ======== Mistfall Gardens ========
function lorMist({ R, C, P, lor, clear }) {
  const stone = C('#d6d2c2'), stone2 = C('#c4bea8'), hedge = C('#4f7a3c'), water = [0.56, 0.74, 0.8, 1], waterC = [0.82, 0.92, 0.96, 0.38];
  // --- Terrace Gardens: a courtyard, garden beds round it, and the Cascade: four terraces with water stepping down them ---
  { const Q = P[0], { I, mb, dmb, cl, s } = Q, y0 = I.top + 0.5, gy = (x, z) => L2.gy(I, x, z);
    mb.cyl(0, I.top - 0.6, 0, 24, 24, 1.1, 40, stone2); L2.paving(mb, dmb, 0, y0 + 0.01, 0, 5, 24, [stone, stone2, C('#e2ded0')], R, 1);
    Q.keep.push([0, 0, 26]);
    // the Cascade, south of the courtyard: tier i top is i * 2.2 up, and a stone stair-ramp climbs its north face
    const hx = 0, hz = 72, TR = [34, 27, 20, 12], base = gy(hx, hz); Q.keep.push([hx, hz, 44]);
    TR.forEach((r, i) => { const top = base + (i + 1) * 2.2, n = 40;
      mb.cyl(hx, base - 0.4, hz, r, r, top - base + 0.4, n, (c => c)(shadeC(stone2, 0.95 - i * 0.03)), true);
      dmb.cyl(hx, top - 0.02, hz, r - 0.4, r - 0.4, 0.06, n, shadeC(C('#7aaa5c'), 0.95 + i * 0.02)); // lawn
      { const ri = r - 0.9, m = Math.round(r * 2.2); for (let k = 0; k < m; k++) { const a0 = k / m * 6.283, a1 = (k + 1) / m * 6.283, am = (a0 + a1) / 2; if (Math.abs(Math.cos(am)) * ri < 2.6 && Math.sin(am) < 0) continue; // a gap where the stair comes up
        const c = shadeC(hedge, 0.88 + R(k, i) * 0.12), P0 = (a, rr, y) => [hx + Math.cos(a) * rr, y, hz + Math.sin(a) * rr], ro = ri + 0.45, rn = ri - 0.45, y1 = top + 0.8;
        dmb.quad(P0(a1, ro, top), P0(a0, ro, top), P0(a0, ro, y1), P0(a1, ro, y1), shadeC(c, 0.9)); dmb.quad(P0(a0, rn, top), P0(a1, rn, top), P0(a1, rn, y1), P0(a0, rn, y1), shadeC(c, 0.85)); dmb.quad(P0(a0, ro, y1), P0(a0, rn, y1), P0(a1, rn, y1), P0(a1, ro, y1), c); } } // a clipped hedge round each terrace
      L2.flowers(dmb, { x: hx, z: hz, top: top - 0.06, r: 1e9 }, hx, hz, r - 2.4, 50 + i * 6, ['#f2f2f2', '#e8a0c0', '#f0d060', '#b8a0e0'], R, 40 + i * 9);
      for (let t = 0; t < 6 - i; t++) { const a = t / (6 - i) * 6.283 + i, d = r - 4; if (Math.sin(a) < -0.75) continue; const x = hx + Math.cos(a) * d, z = hz + Math.sin(a) * d; dmb.cyl(x, top, z, 0.12, 0.12, 0.9, 5, C('#5a4430')); dmb.ico(x, top + 1.6, z, 0.9, 1, () => shadeC(hedge, 1.05)); } }); // topiary balls
    const rTop = base + 8.8; L2.ramp(mb, dmb, [hx, base + 0.05, hz - 44], [hx, rTop + 0.02, hz - 12], 1.8, C('#e0dccc'), stone2);
    // a little round temple on the top terrace, open on all sides, and the spring that feeds the cascade
    { const ty = rTop; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + 0.39, x = hx + Math.cos(a) * 5.2, z = hz + 3 + Math.sin(a) * 5.2; mb.cyl(x, ty, z, 0.32, 0.28, 4.6, 8, stone); }
      dmb.cyl(hx, ty + 4.6, hz + 3, 6, 6, 0.5, 16, stone); dmb.push([hx, ty + 5.1, hz + 3]); MB.dome(dmb, 6, 0, 2.8, C('#8ab0a4'), 16, 0.2, 6); dmb.pop(); dmb.sph([hx, ty + 8.1, hz + 3], 0.35, 8, C('#d8b84a'), 0.1);
      L2.pool(dmb, hx, ty + 0.12, hz + 3, 3.2, water, stone, R, 5); s.lights.push({ p: [hx, ty + 3, hz + 3], r: 18, c: [1, 0.95, 0.85] }); }
    // water sheets falling down the south face, a pool at the foot and a stream to the edge, then off it
    const fx = hx, fz0 = hz; for (let i = 3; i >= 0; i--) { const r = TR[i], top = base + (i + 1) * 2.2, lo = base + i * 2.2; L2.pool(dmb, fx, top + 0.04, fz0 + r - 2.2, 2.0, water, null, R, i);
      const z = fz0 + r + 0.05, w = 1.7; cl.quad([fx - w, top + 0.05, z], [fx + w, top + 0.05, z], [fx + w, lo + 0.02, z + 0.6], [fx - w, lo + 0.02, z + 0.6], waterC, true); cl.quad([fx - w, top + 0.05, z], [fx - w, lo + 0.02, z + 0.6], [fx + w, lo + 0.02, z + 0.6], [fx + w, top + 0.05, z], waterC, true);
    }
    const pz = hz + 41; L2.pool(dmb, fx, gy(fx, pz) + 0.08, pz, 5, water, stone, R, 9);
    const e = [fx, 0, I.z + I.r * 0.99]; lorStream(dmb, [fx, 0, pz + 4.5], e, 1.6, t => gy(fx, pz + 4.5 + (e[2] - pz - 4.5) * t) + 0.09); e[1] = gy(e[0], e[2]); lor.falls.push(lorFall(cl, dmb, e, 0, 1, 4.6, 1, R)); Q.gaps.push([e[0], e[2], 6]);
    // four garden beds round the courtyard, each a square of hedge with flowers inside; benches and urns
    for (let k = 0; k < 4; k++) { const a = k / 4 * 6.283 + 0.785, x = Math.cos(a) * 40, z = Math.sin(a) * 40; if (!clear(Q, x, z, 8) && k !== 3) continue; if (z > 50) continue; const y = gy(x, z);
      mb.push([x, y, z], M4.rotY(-a)); for (const [x0, z0, x1, z1] of [[-8, -6, 8, -5.2], [-8, 5.2, 8, 6], [-8, -6, -7.2, -1.2], [-8, 1.2, -7.2, 6], [7.2, -6, 8, 6]]) mb.box(x0, -0.2, z0, x1, 1.0, z1, shadeC(hedge, 0.92 + R(k, x0) * 0.1)); mb.pop();
      L2.flowers(dmb, I, x, z, 5, 70, k % 2 ? ['#e8506a', '#f0c040', '#ffffff'] : ['#b070d0', '#f2f2f2', '#f08aa0'], R, 60 + k * 7);
      L2.bench(mb, x - Math.cos(a) * 11, gy(x - Math.cos(a) * 11, z - Math.sin(a) * 11), z - Math.sin(a) * 11, -a - Math.PI / 2); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + 0.2, x = Math.cos(a) * 25.5, z = Math.sin(a) * 25.5; if (!clear(Q, x, z, 1.5) || (Math.abs(x) < 4 && z > 0)) continue; dmb.push([x, y0, z]); dmb.lathe([[0.3, 0], [0.55, 0.15], [0.35, 0.5], [0.4, 0.9], [0.7, 1.4], [0.75, 1.55], [0.5, 1.5]], 12, stone, 0.1); dmb.pop(); dmb.ico(x, y0 + 1.8, z, 0.6, 1, () => shadeC(C('#5f8f45'), 0.9)); for (let f = 0; f < 4; f++) dmb.ico(x + Math.cos(f * 1.6) * 0.45, y0 + 2, z + Math.sin(f * 1.6) * 0.45, 0.14, 0, () => C('#f08aa0')); } // urns
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + 0.5, x = Math.cos(a) * 27, z = Math.sin(a) * 27; if (clear(Q, x, z, 1)) L2.lamp(mb, dmb, s, x, gy(x, z), z); }
    // willows and trees on the lawns outside, flower meadows near the rim
    for (let t = 0; t < 60; t++) { const a = R(t, 70) * 6.283, d = 52 + R(t, 71) * 88, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(Q, x, z, 4) || d > I.r * 0.88) continue; const y = gy(x, z);
      if (t % 4 === 0) L2.willow(dmb, x, y, z, 1 + R(t, 72) * 0.5, R, t); else if (t % 4 === 1) L2.flowers(dmb, I, x, z, 4, 30, ['#ffffff', '#f0d060', '#b8a0e0'], R, 90 + t); else L2.tree(dmb, x, y, z, 1 + R(t, 73) * 0.6, R, t, C(t % 3 ? '#5f9a4a' : '#78a858')); }
    L2.tufts(dmb, I, 260, R, 300, C('#6aa050'), (x, z) => Math.hypot(x, z) > 26 && Math.hypot(x - hx, z - hz) > 38);
    s.spots.push({ kind: 'plaza', name: 'Terrace Gardens', p: [0, y0 + 1.5, 0] }, { kind: 'summit', name: 'Top of the Cascade', p: [hx, rTop + 1.5, hz - 4] });
    for (let k = 0; k < 18; k++) { const a = k / 18 * 6.283, d = I.r * (0.9 + R(k, 80) * 0.3); lor.mist.push({ p: [I.x + Math.cos(a) * d, I.top - 14 - R(k, 81) * 30, I.z + Math.sin(a) * d], s: 9 + R(k, 82) * 8, ph: R(k, 83) * 6 }); } }
  // --- Lily Ponds: three ponds with lily pads, an arched footbridge, stepping stones, willows and reeds ---
  { const Q = P[1], { I, mb, dmb, cl } = Q, gy = (x, z) => L2.gy(I, x, z);
    const ponds = [[I.x - 10, I.z - 8, 20], [I.x + 34, I.z + 30, 13], [I.x + 26, I.z - 46, 11]];
    ponds.forEach(([x, z, r], k) => { const y = gy(x, z) + 0.06; Q.keep.push([x, z, r + 2]); L2.pool(dmb, x, y, z, r, [0.36, 0.56, 0.58, 1], C('#8a8a7e'), R, 100 + k);
      for (let l = 0; l < r * 2.2; l++) { const a = R(l, k + 110) * 6.283, d = Math.sqrt(R(l, k + 111)) * (r - 1.6), lx = x + Math.cos(a) * d, lz = z + Math.sin(a) * d, lr = 0.5 + R(l, k + 112) * 0.6, rot = R(l, k + 113) * 6.283;
        for (let q = 0; q < 9; q++) { const b0 = rot + 0.35 + q / 9 * 5.6, b1 = rot + 0.35 + (q + 1) / 9 * 5.6; dmb.tri([lx, y + 0.04, lz], [lx + Math.cos(b1) * lr, y + 0.04, lz + Math.sin(b1) * lr], [lx + Math.cos(b0) * lr, y + 0.04, lz + Math.sin(b0) * lr], shadeC(C('#4f8a3a'), 0.9 + R(l, q) * 0.15)); }
        if (R(l, k + 114) < 0.25) { for (let p = 0; p < 6; p++) { const pa = p / 6 * 6.283; dmb.tri2([lx, y + 0.08, lz], [lx + Math.cos(pa) * 0.28, y + 0.3, lz + Math.sin(pa) * 0.28], [lx + Math.cos(pa + 0.5) * 0.28, y + 0.3, lz + Math.sin(pa + 0.5) * 0.28], C(p % 2 ? '#f6c8d8' : '#f2b0c8')); } dmb.ico(lx, y + 0.18, lz, 0.08, 0, () => C('#f0d060')); } }
      for (let q = 0; q < r * 1.5; q++) { const a = R(q, k + 120) * 6.283, x2 = x + Math.cos(a) * (r + 0.6), z2 = z + Math.sin(a) * (r + 0.6); if (R(q, k + 121) < 0.5) for (let b = 0; b < 4; b++) dmb.cyl(x2 + (R(b, q) - 0.5) * 0.8, y - 0.1, z2 + (R(q, b) - 0.5) * 0.8, 0.04, 0.02, 1.2 + R(b, q + k) * 0.9, 3, C(b % 2 ? '#6a8a3a' : '#7a9a44'), false); } });
    // the arched footbridge over the big pond, and stepping stones across it the other way
    { const [x, z, r] = ponds[0], a = [x - r - 3, 0, z], b = [x + r + 3, 0, z]; a[1] = gy(a[0], a[2]) + 0.05; b[1] = gy(b[0], b[2]) + 0.05; const N = 24, w = 1.3, red = C('#b0442e'), wood = C('#7a5638');
      const Pt = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * 3.2, a[2]];
      for (let i = 0; i < N; i++) { const p0 = Pt(i / N), p1 = Pt((i + 1) / N); mb.quad([p0[0], p0[1], p0[2] - w], [p0[0], p0[1], p0[2] + w], [p1[0], p1[1], p1[2] + w], [p1[0], p1[1], p1[2] - w], shadeC(wood, 0.9 + (i % 3) * 0.05)); mb.quad([p0[0], p0[1] - 0.25, p0[2] - w], [p1[0], p1[1] - 0.25, p1[2] - w], [p1[0], p1[1] - 0.25, p1[2] + w], [p0[0], p0[1] - 0.25, p0[2] + w], shadeC(wood, 0.6));
        for (const sd of [-1, 1]) { mb.quad(sd < 0 ? [p1[0], p1[1] - 0.25, p1[2] - w] : [p0[0], p0[1] - 0.25, p0[2] + w], sd < 0 ? [p0[0], p0[1] - 0.25, p0[2] - w] : [p1[0], p1[1] - 0.25, p1[2] + w], sd < 0 ? [p0[0], p0[1], p0[2] - w] : [p1[0], p1[1], p1[2] + w], sd < 0 ? [p1[0], p1[1], p1[2] - w] : [p0[0], p0[1], p0[2] + w], shadeC(red, 0.85));
          if (i % 3 === 0) mb.box(p0[0] - 0.1, p0[1], p0[2] + sd * w - 0.1, p0[0] + 0.1, p0[1] + 1.1, p0[2] + sd * w + 0.1, red);
          mb.quad([p0[0], p0[1] + 1.0, p0[2] + sd * (w + 0.08)], [p1[0], p1[1] + 1.0, p1[2] + sd * (w + 0.08)], [p1[0], p1[1] + 1.15, p1[2] + sd * (w + 0.08)], [p0[0], p0[1] + 1.15, p0[2] + sd * (w + 0.08)], red, false); mb.quad([p1[0], p1[1] + 1.0, p1[2] + sd * (w - 0.08)], [p0[0], p0[1] + 1.0, p0[2] + sd * (w - 0.08)], [p0[0], p0[1] + 1.15, p0[2] + sd * (w - 0.08)], [p1[0], p1[1] + 1.15, p1[2] + sd * (w - 0.08)], red); } }
      for (let k = -3; k <= 3; k++) { const sx = x + k * 2.4 + (R(k, 130) - 0.5), sz = z + 8 + (R(k, 131) - 0.5) * 1.4 + k * 0.6; mb.cyl(sx, gy(sx, sz) - 0.2, sz, 0.95, 1.05, 0.5, 9, shadeC(C('#9a968a'), 0.9 + R(k, 132) * 0.15)); } }
    // stone lanterns by the ponds, willows leaning over the water
    for (const [x, z, r] of ponds) { const a = R(x, z) * 6.283, lx = x + Math.cos(a) * (r + 3.5), lz = z + Math.sin(a) * (r + 3.5), y = gy(lx, lz), st = C('#a8a49a');
      mb.cyl(lx, y - 0.1, lz, 0.6, 0.6, 0.35, 6, st); mb.cyl(lx, y + 0.25, lz, 0.22, 0.22, 1.2, 6, st); dmb.box(lx - 0.5, y + 1.45, lz - 0.5, lx + 0.5, y + 2.25, lz + 0.5, st); dmb.box(lx - 0.3, y + 1.6, lz - 0.52, lx + 0.3, y + 2.1, lz + 0.52, glowC(C('#ffe2a8'))); dmb.cone(lx, y + 2.25, lz, 0.95, 0.65, 6, shadeC(st, 0.85)); dmb.sph([lx, y + 3, lz], 0.15, 6, st, 0);
      Q.s.lights.push({ p: [lx, y + 2, lz], r: 9, c: [1, 0.85, 0.6] });
      const wa = a + 2.4, wx = x + Math.cos(wa) * (r + 4), wz = z + Math.sin(wa) * (r + 4); if (clear(Q, wx, wz, 4)) L2.willow(dmb, wx, gy(wx, wz), wz, 1.1, R, Math.round(x)); }
    for (let t = 0; t < 30; t++) { const a = R(t, 140) * 6.283, d = 20 + R(t, 141) * 65, x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (!clear(Q, x, z, 3) || d > I.r * 0.86) continue; if (t % 3) L2.flowers(dmb, I, x, z, 3, 20, ['#ffffff', '#b8a0e0', '#f6c8d8'], R, 150 + t); else L2.tree(dmb, x, gy(x, z), z, 1 + R(t, 142) * 0.4, R, t + 30, C('#6aa24e')); }
    L2.tufts(dmb, I, 160, R, 310, C('#6aa050'), (x, z) => clear(Q, x, z, 0));
    // the big pond spills over the east edge
    { const [x, z, r] = ponds[1], ux = (x - I.x), uz = (z - I.z), l = Math.hypot(ux, uz), e = [I.x + ux / l * I.r * 0.99, 0, I.z + uz / l * I.r * 0.99]; if (!Q.gaps.some(g => Math.hypot(g[0] - e[0], g[1] - e[2]) < 14)) { lorStream(dmb, [x + ux / l * r, 0, z + uz / l * r], e, 1.5, t => gy(x + ux / l * r + (e[0] - x - ux / l * r) * t, z + uz / l * r + (e[2] - z - uz / l * r) * t) + 0.09); e[1] = gy(e[0], e[2]); lor.falls.push(lorFall(cl, dmb, e, ux / l, uz / l, 3.6, 2, R)); Q.gaps.push([e[0], e[2], 5]); } }
    Q.s.spots.push({ kind: 'village', name: 'Lily Ponds', p: [ponds[0][0], gy(ponds[0][0], ponds[0][1]) + 5, ponds[0][1]] });
    for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283, d = I.r * (0.95 + R(k, 160) * 0.3); lor.mist.push({ p: [I.x + Math.cos(a) * d, I.top - 12 - R(k, 161) * 30, I.z + Math.sin(a) * d], s: 8 + R(k, 162) * 7, ph: R(k, 163) * 6 }); } }
  // --- Blossom Orchard: rows of blossom trees, petals on the grass, a glasshouse and beehives ---
  { const Q = P[2], { I, mb, dmb, cl, s } = Q, gy = (x, z) => L2.gy(I, x, z), gx = I.x + 30, gz = I.z - 10;
    // the glasshouse: an iron frame with glass panes and a curved roof, tables of potted plants inside
    { const W = 9, D = 6, H = 4.2, y = gy(gx, gz), iron = C('#3a4038'), glass = [0.78, 0.9, 0.92, 0.28]; Q.keep.push([gx, gz, 14]);
      mb.box(gx - W - 0.3, y - 0.6, gz - D - 0.3, gx + W + 0.3, y + 0.25, gz + D + 0.3, C('#a8a090')); const fy = y + 0.25;
      for (let i = 0; i <= 6; i++) { const x = gx - W + i * W * 2 / 6; for (const sz of [-D, D]) mb.box(x - 0.08, fy, gz + sz - 0.08, x + 0.08, fy + H, gz + sz + 0.08, iron);
        for (let q = 0; q < 8; q++) { const a0 = q / 8 * Math.PI, a1 = (q + 1) / 8 * Math.PI; dmb.box(x - 0.06, fy + H + Math.sin(a0) * 2.6, gz - Math.cos(a0) * D - 0.06, x + 0.06, fy + H + Math.sin(a0) * 2.6 + 0.12, gz - Math.cos(a0) * D + 0.06, iron); } }
      for (let i = 0; i < 6; i++) { const x0 = gx - W + i * W * 2 / 6, x1 = x0 + W * 2 / 6;
        for (const sz of [-D, D]) { if (sz > 0 && i === 3) continue; const A = [x0, fy, gz + sz], B = [x1, fy, gz + sz], Cc = [x1, fy + H, gz + sz], Dd = [x0, fy + H, gz + sz]; cl.quad(A, B, Cc, Dd, glass, true); cl.quad(A, Dd, Cc, B, glass, true); L2.solid(mb, A, B, Cc, Dd); }
        for (let q = 0; q < 8; q++) { const a0 = q / 8 * Math.PI, a1 = (q + 1) / 8 * Math.PI, A = [x0, fy + H + Math.sin(a0) * 2.6, gz - Math.cos(a0) * D], B = [x1, fy + H + Math.sin(a0) * 2.6, gz - Math.cos(a0) * D], Cc = [x1, fy + H + Math.sin(a1) * 2.6, gz - Math.cos(a1) * D], Dd = [x0, fy + H + Math.sin(a1) * 2.6, gz - Math.cos(a1) * D]; cl.quad(A, B, Cc, Dd, glass, true); cl.quad(A, Dd, Cc, B, glass, true); } }
      for (const sx of [-W, W]) { for (let q = 0; q < 8; q++) { const a0 = q / 8 * Math.PI, a1 = (q + 1) / 8 * Math.PI; cl.tri([gx + sx, fy + H, gz], [gx + sx, fy + H + Math.sin(a0) * 2.6, gz - Math.cos(a0) * D], [gx + sx, fy + H + Math.sin(a1) * 2.6, gz - Math.cos(a1) * D], glass, true); cl.tri([gx + sx, fy + H, gz], [gx + sx, fy + H + Math.sin(a1) * 2.6, gz - Math.cos(a1) * D], [gx + sx, fy + H + Math.sin(a0) * 2.6, gz - Math.cos(a0) * D], glass, true); }
        const A = [gx + sx, fy, gz - D], B = [gx + sx, fy, gz + D], Cc = [gx + sx, fy + H, gz + D], Dd = [gx + sx, fy + H, gz - D]; cl.quad(A, B, Cc, Dd, glass, true); cl.quad(A, Dd, Cc, B, glass, true); L2.solid(mb, A, B, Cc, Dd); mb.box(gx + sx - 0.1, fy, gz - D, gx + sx + 0.1, fy + 0.5, gz + D, iron); }
      for (const tz of [-3.4, 3.4]) { mb.box(gx - W + 1.2, fy + 0.8, gz + tz - 1, gx + W - 1.2, fy + 0.95, gz + tz + 1, C('#7a5a3c')); for (let k = 0; k < 10; k++) { const px = gx - W + 2 + k * 1.6; dmb.cyl(px, fy + 0.95, gz + tz, 0.3, 0.38, 0.45, 8, C('#b8603a')); dmb.ico(px, fy + 1.7, gz + tz, 0.45 + R(k, tz) * 0.2, 1, () => shadeC(C(k % 3 ? '#4f8a3a' : '#6aa24e'), 0.9)); if (k % 2) dmb.ico(px + 0.2, fy + 2, gz + tz, 0.12, 0, () => C(['#e8506a', '#f0c040', '#ffffff'][k % 3])); } }
      s.lights.push({ p: [gx, fy + 3, gz], r: 14, c: [1, 0.95, 0.85] }); s.spots.push({ kind: 'village', name: 'The Glasshouse', p: [gx, fy + 1.5, gz] }); }
    // rows of blossom trees, the grass under them dusted with fallen petals
    for (let row = -4; row <= 4; row++) for (let c = -5; c <= 5; c++) { const x = I.x + c * 12 + (row % 2) * 6 + (R(row, c) - 0.5) * 2, z = I.z + row * 12 + (R(c, row) - 0.5) * 2; if (Math.hypot(x - I.x, z - I.z) > I.r * 0.82 || !clear(Q, x, z, 3)) continue; const y = gy(x, z);
      L2.blossom(dmb, x, y, z, 1 + R(row * 13, c) * 0.35, R, row * 31 + c);
      for (let p = 0; p < 26; p++) { const a = R(p, row * 7 + c) * 6.283, d = Math.sqrt(R(p, c * 7 + row)) * 4.5, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, py = gy(px, pz) + 0.03, ro = R(p, c) * 6.283; dmb.tri([px, py, pz], [px + Math.cos(ro) * 0.22, py, pz + Math.sin(ro) * 0.22], [px + Math.cos(ro + 1.2) * 0.2, py, pz + Math.sin(ro + 1.2) * 0.2], C(p % 3 ? '#f4c4d4' : '#fae0e8'), true); } }
    // beehives at the edge, and a picnic table
    for (let k = 0; k < 4; k++) { const a = 2.2 + k * 0.12, x = I.x + Math.cos(a) * I.r * 0.86, z = I.z + Math.sin(a) * I.r * 0.86; if (!clear(Q, x, z, 2)) continue; const y = gy(x, z); mb.box(x - 0.5, y, z - 0.5, x + 0.5, y + 0.3, z + 0.5, C('#6a4a30')); for (let b = 0; b < 3; b++) mb.box(x - 0.45, y + 0.3 + b * 0.36, z - 0.45, x + 0.45, y + 0.62 + b * 0.36, z + 0.45, shadeC(C('#e8dcc0'), 0.95 - b * 0.04)); dmb.box(x - 0.55, y + 1.38, z - 0.55, x + 0.55, y + 1.5, z + 0.55, C('#8a6a48')); }
    { const x = I.x - 40, z = I.z + 30; if (clear(Q, x, z, 3)) { const y = gy(x, z); mb.box(x - 1.6, y + 0.75, z - 0.7, x + 1.6, y + 0.85, z + 0.7, C('#8a6a48')); for (const sx of [-1.3, 1.3]) mb.box(x + sx - 0.1, y, z - 0.6, x + sx + 0.1, y + 0.75, z + 0.6, C('#6a4a30')); for (const sz of [-1.3, 1.3]) mb.box(x - 1.6, y + 0.42, z + sz - 0.25, x + 1.6, y + 0.5, z + sz + 0.25, C('#8a6a48')); } }
    L2.tufts(dmb, I, 150, R, 320, C('#6aa050'), (x, z) => clear(Q, x, z, 0));
    for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283, d = I.r * (0.95 + R(k, 170) * 0.3); lor.mist.push({ p: [I.x + Math.cos(a) * d, I.top - 12 - R(k, 171) * 30, I.z + Math.sin(a) * d], s: 8 + R(k, 172) * 7, ph: R(k, 173) * 6 }); } }
  // --- The Mistfall: a high isle with a lake whose water pours off the far edge in one huge fall, and a lookout beside it ---
  { const Q = P[3], { I, mb, dmb, cl, s } = Q, gy = (x, z) => L2.gy(I, x, z), lx = I.x, lz = I.z - 22, LRd = 28;
    Q.keep.push([lx, lz, LRd + 3]); L2.pool(dmb, lx, gy(lx, lz) + 0.07, lz, LRd, [0.42, 0.62, 0.68, 1], C('#8a8a7e'), R, 180);
    for (let k = 0; k < 14; k++) { const a = R(k, 181) * 6.283, d = R(k, 182) * (LRd - 4); dmb.ico(lx + Math.cos(a) * d, gy(lx, lz) + 0.1, lz + Math.sin(a) * d, 0.6 + R(k, 183), 0, () => shadeC(C('#8a8a7e'), 0.85)); }
    // the fall itself goes off the north edge, wide and long; small falls beside it
    const ux = 0, uz = -1, e = [lx, 0, I.z - I.r * 0.99], st = [lx, 0, lz - LRd + 1]; lorStream(dmb, st, e, 7, t => gy(lx, st[2] + (e[2] - st[2]) * t) + 0.09); e[1] = gy(e[0], e[2]); lor.falls.push(lorFall(cl, dmb, e, ux, uz, 14, 3, R)); Q.gaps.push([e[0], e[2], 16]);
    for (const sx of [-19, 19]) { const e2 = [lx + sx, 0, I.z - Math.sqrt(I.r * I.r - sx * sx) * 0.98]; e2[1] = gy(e2[0], e2[2]); lor.falls.push(lorFall(cl, dmb, e2, sx * 0.02, -1, 3.2, 4 + sx, R)); Q.gaps.push([e2[0], e2[2], 5]); lorStream(dmb, [lx + sx * 0.6, 0, lz - LRd * 0.7], e2, 1.4, t => gy(lx + sx * (0.6 + 0.4 * t), lz - LRd * 0.7 + (e2[2] - lz + LRd * 0.7) * t) + 0.09); }
    // the lookout: a timber deck on posts jutting out over the edge, west of the fall, with a rail round it
    { const dx = lx - 34, dz = I.z - I.r * 0.86, y = gy(dx, dz) + 0.4, wood = C('#7a5638'), W = 6, D = 9, z0 = dz + 6, z1 = dz - D - 6;
      mb.box(dx - W, y - 0.25, z1, dx + W, y, z0, wood); for (let k = 0; k < 14; k++) dmb.box(dx - W, y + 0.005, z1 + k * (z0 - z1) / 14, dx + W, y + 0.01, z1 + k * (z0 - z1) / 14 + 0.05, shadeC(wood, 0.7));
      for (const [px, pz] of [[-W, z1], [W, z1], [-W, (z0 + z1) / 2], [W, (z0 + z1) / 2]]) dmb.cyl(dx + px, y - 9, pz, 0.25, 0.25, 9, 6, shadeC(wood, 0.8));
      for (const [ax, az, bx, bz] of [[-W, z1, W, z1], [-W, z1, -W, z0 - 3], [W, z1, W, z0 - 3]]) { const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 1.5); for (let k = 0; k <= n; k++) { const x = dx + ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; mb.box(x - 0.08, y, z - 0.08, x + 0.08, y + 1.1, z + 0.08, shadeC(wood, 0.85)); } mb.box(Math.min(dx + ax, dx + bx) - 0.08, y + 1.05, Math.min(az, bz) - 0.08, Math.max(dx + ax, dx + bx) + 0.08, y + 1.2, Math.max(az, bz) + 0.08, wood); }
      L2.bench(mb, dx, y, z1 + 2, Math.PI); s.spots.push({ kind: 'summit', name: 'Mistfall Lookout', p: [dx, y + 1.5, z1 + 3] }); Q.gaps.push([dx, dz, 9]); }
    for (let t = 0; t < 36; t++) { const a = R(t, 190) * 6.283, d = 12 + R(t, 191) * 70, x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (!clear(Q, x, z, 3) || d > I.r * 0.85 || Math.abs(x - lx) < 26 && z < lz) continue; if (t % 3) L2.tree(dmb, x, gy(x, z), z, 1.1 + R(t, 192) * 0.6, R, t + 60, C('#4f8a44')); else L2.willow(dmb, x, gy(x, z), z, 1, R, t + 70); }
    L2.tufts(dmb, I, 140, R, 330, C('#6aa050'), (x, z) => clear(Q, x, z, 0));
    // thick mist where the falls pour into the clouds below
    for (let k = 0; k < 22; k++) lor.mist.push({ p: [lx + (R(k, 200) - 0.5) * 70, I.top - 60 - R(k, 201) * 90, I.z - I.r - 10 - R(k, 202) * 30], s: 12 + R(k, 203) * 12, ph: R(k, 204) * 6 }); }
  // mist creeping round the edge of every island, just below the grass, and drifting between them
  P.forEach((Q, j) => { const I = Q.I; for (let k = 0; k < Math.round(I.r / 5); k++) { const a = k / Math.round(I.r / 5) * 6.283 + R(k, 210 + j), d = I.r * (1.02 + R(k, 211 + j) * 0.12); lor.mist.push({ p: [I.x + Math.cos(a) * d, I.top - 3 - R(k, 212 + j) * 9, I.z + Math.sin(a) * d], s: 6 + R(k, 213 + j) * 5, ph: R(k, 214 + j) * 6 }); } });
  for (let k = 0; k < 40; k++) lor.mist.push({ p: [(R(k, 220) - 0.5) * 900, 110 + R(k, 221) * 30, (R(k, 222) - 0.5) * 900 - 120], s: 14 + R(k, 223) * 12, ph: R(k, 224) * 6 });
}

// ======== Stormreach ========
function lorStorm({ R, C, P, lor, clear }) {
  const slate = C('#4a4e58'), slate2 = C('#3a3e48'), copper = C('#b8703a'), iron = C('#2e3034');
  // --- Stormreach Landing: a stone weather station with its instruments, lightning rods, a storm shelter, bent trees ---
  { const Q = P[0], { I, mb, dmb, s } = Q, gy = (x, z) => L2.gy(I, x, z), y0 = I.top + 0.5;
    mb.cyl(0, I.top - 0.6, 0, 20, 20, 1.1, 36, slate2); L2.paving(mb, dmb, 0, y0 + 0.01, 0, 4, 20, [C('#5a5e66'), C('#4e525a'), C('#62666e')], R, 3); Q.keep.push([0, 0, 22]);
    // the weather station: a stone house with a slate roof, a lit window, a mast with the wind cups and a vane on top
    const wx = 34, wz = 18, wy = gy(wx, wz); Q.keep.push([wx, wz, 13]);
    mb.push([wx, wy, wz], M4.rotY(0.4)); { const W = 6, D = 4.5, H = 4.2, stn = C('#6e6a64');
      mb.box(-W - 0.2, -0.6, -D - 0.2, W + 0.2, 0.2, D + 0.2, C('#545048')); mb.box(-W, 0.2, -D, W, H, D, stn);
      for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) dmb.box(-W + c * 1.5 + (r % 2) * 0.75 - 0.02, 0.2 + r * 0.7, D, -W + c * 1.5 + (r % 2) * 0.75 + 0.02, 0.9 + r * 0.7, D + 0.04, shadeC(stn, 0.75), true, true); // mortar lines
      const rh = 2.4; mb.quad([-W - 0.5, H - 0.1, D + 0.5], [W + 0.5, H - 0.1, D + 0.5], [W + 0.5, H + rh, 0], [-W - 0.5, H + rh, 0], slate); mb.quad([W + 0.5, H - 0.1, -D - 0.5], [-W - 0.5, H - 0.1, -D - 0.5], [-W - 0.5, H + rh, 0], [W + 0.5, H + rh, 0], shadeC(slate, 0.8));
      for (const sx of [-W, W]) { const sg = sx > 0 ? 1 : -1; mb.tri([sx, H, D * sg], [sx, H, -D * sg], [sx, H + rh - 0.1, 0], shadeC(stn, 0.9)); mb.tri([sx, H, -D * sg], [sx, H, D * sg], [sx, H + rh - 0.1, 0], shadeC(stn, 0.9), true); }
      dmb.box(-0.7, 0.2, D, 0.7, 2.4, D + 0.1, C('#3a2c22')); for (const sx of [-3.4, 3.4]) { dmb.box(sx - 0.7, 1.4, D, sx + 0.7, 2.6, D + 0.08, glowC(C('#ffd08a'))); dmb.box(sx - 0.8, 1.3, D, sx + 0.8, 1.4, D + 0.16, C('#3a2c22')); dmb.box(sx - 0.03, 1.4, D + 0.08, sx + 0.03, 2.6, D + 0.12, C('#3a2c22')); }
      mb.box(W * 0.4, H, -0.5, W * 0.4 + 0.9, H + rh + 0.8, 0.4, C('#5a5650')); } mb.pop();
    s.lights.push({ p: [wx + 2, wy + 2, wz + 6], r: 14, c: [1, 0.8, 0.5] });
    { const mx = wx - 9, mz = wz - 7, my = gy(mx, mz), H = 12; mb.cyl(mx, my - 0.2, mz, 0.2, 0.14, H, 6, iron); for (let k = 0; k < 3; k++) { const a = k * 2.094; MB.tube(dmb, [[mx, my + H * 0.6, mz], [mx + Math.cos(a) * 4, my - 0.1, mz + Math.sin(a) * 4]], 0.03, 3, C('#8a8a88')); }
      lor.spin.push({ kind: 'cups', p: [mx, my + H + 0.1, mz], sp: 4.5 }, { kind: 'vane', p: [mx, my + H - 1.6, mz] });
      // the rain gauge and a box of instruments on legs
      const gx = wx - 4, gz = wz + 9, gyy = gy(gx, gz); dmb.cyl(gx, gyy, gz, 0.22, 0.22, 1.1, 10, C('#b0b4b8')); dmb.cyl(gx, gyy + 1.1, gz, 0.3, 0.22, 0.25, 10, C('#c8ccd0'));
      const bx = wx - 8, bz = wz + 6, byy = gy(bx, bz); for (const [sx, sz] of [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]]) dmb.box(bx + sx - 0.05, byy, bz + sz - 0.05, bx + sx + 0.05, byy + 1.2, bz + sz + 0.05, C('#e8e8e4')); mb.box(bx - 0.8, byy + 1.2, bz - 0.65, bx + 0.8, byy + 2.1, bz + 0.65, C('#ecece8')); for (let k = 0; k < 6; k++) dmb.box(bx - 0.82, byy + 1.3 + k * 0.13, bz - 0.67, bx + 0.82, byy + 1.34 + k * 0.13, bz + 0.67, C('#d0d0cc')); }
    // lightning rods round the landing: copper tips on iron poles, cables running down
    for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283 + 0.9, d = 60 + R(k, 10) * 30, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(Q, x, z, 7)) continue; const y = gy(x, z), h = 9 + R(k, 11) * 5;
      mb.box(x - 0.6, y - 0.4, z - 0.6, x + 0.6, y + 0.5, z + 0.6, C('#545048')); mb.cyl(x, y + 0.5, z, 0.14, 0.1, h, 6, iron); dmb.cone(x, y + 0.5 + h, z, 0.12, 1.6, 6, copper); dmb.sph([x, y + 0.5 + h + 0.4, z], 0.2, 6, copper, 0.1); }
    // the storm shelter: half sunk, a curved roof of turf, a heavy door
    { const sx = -38, sz = 30, sy = gy(sx, sz); Q.keep.push([sx, sz, 8]); mb.push([sx, sy, sz], M4.rotY(-0.6)); mb.box(-4, -0.4, -3, 4, 1.2, 3, C('#5a5650')); for (let q = 0; q < 6; q++) { const a0 = q / 6 * Math.PI, a1 = (q + 1) / 6 * Math.PI; mb.quad([-4.2, 1.2 + Math.sin(a0) * 1.6, -Math.cos(a0) * 3.2], [4.2, 1.2 + Math.sin(a0) * 1.6, -Math.cos(a0) * 3.2], [4.2, 1.2 + Math.sin(a1) * 1.6, -Math.cos(a1) * 3.2], [-4.2, 1.2 + Math.sin(a1) * 1.6, -Math.cos(a1) * 3.2], shadeC(C('#4f6150'), 0.9 + q * 0.03)); }
      dmb.box(-1, -0.1, 3, 1, 1.9, 3.15, C('#4a3a2c')); for (let k = 0; k < 4; k++) dmb.box(-1, 0.2 + k * 0.45, 3.15, 1, 0.28 + k * 0.45, 3.2, iron); mb.pop(); }
    for (let t = 0; t < 40; t++) { const a = R(t, 20) * 6.283, d = 30 + R(t, 21) * 85, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(Q, x, z, 4) || d > I.r * 0.88) continue; const y = gy(x, z);
      if (t % 3) L2.bent(dmb, x, y, z, 1 + R(t, 22) * 0.5, R, t); else dmb.ico(x, y + 0.3, z, 0.8 + R(t, 23) * 1.4, 0, () => shadeC(slate, 0.8 + R(t, 24) * 0.25)); }
    L2.tufts(dmb, I, 260, R, 340, C('#5a6a4a'), (x, z) => Math.hypot(x, z) > 21);
    s.spots.push({ kind: 'plaza', name: 'Stormreach Landing', p: [0, y0 + 1.5, 0] }, { kind: 'village', name: 'Weather Station', p: [wx - 4, wy + 1.5, wz + 8] }); }
  // --- The Thunder Spire: an iron lattice tower on a stone plinth; lightning hits the copper ball on top again and again ---
  { const Q = P[1], { I, mb, dmb, cl, s } = Q, gy = (x, z) => L2.gy(I, x, z), y = gy(I.x, I.z), H = 64; Q.keep.push([I.x, I.z, 16]);
    // the plinth: an eight-sided stone step with a ramp up one side
    mb.cyl(I.x, y - 0.6, I.z, 21, 13, 2.2, 16, C('#4e5058')); const py = y + 1.6; // a low stone mound, its sides gentle enough to roll up from any way
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; dmb.box(I.x + Math.cos(a) * 17 - 0.06, py - 1.1, I.z + Math.sin(a) * 17 - 0.06, I.x + Math.cos(a) * 17 + 0.06, py - 1.05, I.z + Math.sin(a) * 17 + 0.06, C('#3e4048')); }
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * 6.283; dmb.box(I.x + Math.cos(a) * 12.6 - 0.5, py, I.z + Math.sin(a) * 12.6 - 0.5, I.x + Math.cos(a) * 12.6 + 0.5, py + 0.8, I.z + Math.sin(a) * 12.6 + 0.5, C('#5a5c64')); }
    // four legs leaning in, cross braces between them, platforms every so often, the rod and ball on top
    const leg = (k, t) => { const a = k / 4 * 6.283 + 0.785, r = 7 * (1 - t) + 1.1 * t; return [I.x + Math.cos(a) * r, py + t * H, I.z + Math.sin(a) * r]; };
    for (let k = 0; k < 4; k++) { const pts = []; for (let q = 0; q <= 8; q++) pts.push(leg(k, q / 8)); MB.tube(mb, pts, t => 0.55 - t * 0.3, 6, iron); mb.box(pts[0][0] - 1.2, py - 0.1, pts[0][2] - 1.2, pts[0][0] + 1.2, py + 0.7, pts[0][2] + 1.2, C('#3a3c42')); }
    for (let q = 0; q < 10; q++) { const t0 = q / 10, t1 = (q + 1) / 10; for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; MB.tube(dmb, [leg(k, t0), leg(k2, t1)], 0.09, 4, iron); MB.tube(dmb, [leg(k2, t0), leg(k, t1)], 0.09, 4, iron); MB.tube(dmb, [leg(k, t1), leg(k2, t1)], 0.11, 4, iron); } }
    for (const t of [0.35, 0.7]) { const c = leg(0, t), r = Math.hypot(c[0] - I.x, c[2] - I.z) + 0.8; dmb.cyl(I.x, c[1] - 0.15, I.z, r, r, 0.3, 4, C('#3a3c42'), true, 0.785); }
    const tip = [I.x, py + H + 6, I.z]; dmb.cyl(I.x, py + H - 0.4, I.z, 1.6, 1.4, 0.8, 10, C('#3a3c42')); dmb.cyl(I.x, py + H + 0.4, I.z, 0.18, 0.1, 5, 6, copper); dmb.sph([I.x, py + H + 2.2, I.z], 1.5, 14, copper, 0.15); dmb.cone(I.x, py + H + 5.2, I.z, 0.16, 1.4, 6, copper);
    lor.spire = { tip, base: [I.x, py, I.z], next: 2, cloud: 330 };
    s.lights.push({ p: [I.x, py + 3, I.z], r: 22, c: [0.6, 0.75, 1] });
    // fused glass where the lightning came down: pale blue glinting patches round the plinth
    for (let k = 0; k < 16; k++) { const a = R(k, 40) * 6.283, d = 16 + R(k, 41) * 40, x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (!clear(Q, x, z, 2)) continue; const yy = gy(x, z) + 0.04, r = 1 + R(k, 42) * 2.2;
      for (let q = 0; q < 7; q++) { const b0 = q / 7 * 6.283, b1 = (q + 1) / 7 * 6.283, f0 = r * (0.6 + R(q, k) * 0.6), f1 = r * (0.6 + R(q + 1 === 7 ? 0 : q + 1, k) * 0.6); dmb.tri([x, yy, z], [x + Math.cos(b1) * f1, yy, z + Math.sin(b1) * f1], [x + Math.cos(b0) * f0, yy, z + Math.sin(b0) * f0], [0.66, 0.76, 0.84, 1]); }
      for (let q = 0; q < 3; q++) dmb.cone(x + (R(q, k + 1) - 0.5) * r, yy, z + (R(k, q + 1) - 0.5) * r, 0.12, 0.5 + R(q, k + 2) * 0.6, 4, [0.74, 0.84, 0.92, 1]); }
    for (let t = 0; t < 20; t++) { const a = R(t, 50) * 6.283, d = 26 + R(t, 51) * 50, x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (!clear(Q, x, z, 3) || d > I.r * 0.86) continue; if (t % 2) L2.bent(dmb, x, gy(x, z), z, 0.9 + R(t, 52) * 0.4, R, t + 50); else dmb.ico(x, gy(x, z) + 0.3, z, 1 + R(t, 53) * 1.6, 0, () => shadeC(slate, 0.8 + R(t, 54) * 0.2)); }
    L2.tufts(dmb, I, 120, R, 350, C('#56664a'), (x, z) => clear(Q, x, z, 0));
    Q.signAt = [0, 4, 15]; s.spots.push({ kind: 'summit', name: 'The Thunder Spire', p: [I.x + 9, py + 1.5, I.z] }); }
  // --- Basalt Steps: an isle covered in six-sided basalt columns, rising gently to the middle (each step is tiny so you can roll up) ---
  { const Q = P[2], { I, mb, dmb, s } = Q, gy = (x, z) => L2.gy(I, x, z), cr = 2.1, dx = cr * Math.sqrt(3), dz = cr * 1.5;
    const hAt = (x, z) => { const d = Math.min(1, Math.hypot(x - I.x, z - I.z) / (I.r * 0.8)), sm = 1 - d * d * (3 - 2 * d); return 2.8 * sm + (Math.sin(x * 0.21) + Math.cos(z * 0.17)) * 0.12 * sm; }; // a gentle mound: next-door columns are never more than a small step apart
    let n = 0; for (let j = -Math.ceil(I.r / dz); j <= Math.ceil(I.r / dz); j++) for (let i = -Math.ceil(I.r / dx); i <= Math.ceil(I.r / dx); i++) {
      const x = I.x + i * dx + (j & 1) * dx / 2, z = I.z + j * dz, d = Math.hypot(x - I.x, z - I.z); if (d > I.r * 0.82) continue; 
      const h = Math.max(0.15, 0.15 + Math.round(hAt(x, z) / 0.12) * 0.12), y = gy(x, z) - 0.6, top = gy(x, z) + h, c = shadeC(C(n % 5 === 0 ? '#3a3c42' : n % 3 ? '#44464e' : '#4e5058'), 0.88 + R(i, j) * 0.18); n++;
      const ring = []; for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + Math.PI / 6; ring.push([x + Math.cos(a) * (cr - 0.06), z + Math.sin(a) * (cr - 0.06)]); }
      for (let k = 0; k < 6; k++) { const [ax, az] = ring[k], [bx, bz] = ring[(k + 1) % 6]; mb.tri([x, top, z], [bx, top, bz], [ax, top, az], shadeC(c, 1.06)); if (top - y > 0.2) mb.quad([ax, top, az], [bx, top, bz], [bx, y, bz], [ax, y, az], shadeC(c, 0.8 + (k % 3) * 0.07)); }
      if (R(i * 3, j) < 0.04) dmb.ico(x, top + 0.2, z, 0.35, 0, () => C('#6a7a5a')); }
    // columns hanging under the rim like broken organ pipes
    for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283, d = I.r * (0.86 + R(k, 60) * 0.1), x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d, L = 3 + R(k, 61) * 12, yy = I.top - 1; dmb.cyl(x, yy - L, z, cr * 0.9, cr * 0.9, L, 6, shadeC(C('#3e4048'), 0.85 + R(k, 62) * 0.2), true, Math.PI / 6); }
    s.spots.push({ kind: 'summit', name: 'Top of the Basalt Steps', p: [I.x, gy(I.x, I.z) + 4.5, I.z] }); Q.signAt = [0, 9, 0]; }
  // --- Windbreak Wood: a wood bent flat by the wind, fallen logs, and a stone hut with a fire to shelter by ---
  { const Q = P[3], { I, mb, dmb, s } = Q, gy = (x, z) => L2.gy(I, x, z), hx = I.x + 6, hz = I.z + 8, hy = gy(hx, hz); Q.keep.push([hx, hz, 9]);
    // the hut: a ring of rough stones, a low turf roof, an open front facing the main isle, the fire glowing inside
    for (let k = 0; k < 22; k++) { const a = k / 22 * 6.283; if (Math.cos(a - 0.2) > 0.8) continue; for (let r = 0; r < 4; r++) { const rr = 5.2 - r * 0.15, x = hx + Math.cos(a + r * 0.07) * rr, z = hz + Math.sin(a + r * 0.07) * rr; mb.box(x - 0.6, hy - 0.3 + r * 0.6, z - 0.6, x + 0.6, hy + 0.3 + r * 0.6, z + 0.6, shadeC(C('#6a6660'), 0.82 + R(k, r) * 0.24)); } }
    for (let q = 0; q < 12; q++) { const a0 = q / 12 * 6.283, a1 = (q + 1) / 12 * 6.283; mb.tri([hx, hy + 4.8, hz], [hx + Math.cos(a1) * 6.2, hy + 2.3, hz + Math.sin(a1) * 6.2], [hx + Math.cos(a0) * 6.2, hy + 2.3, hz + Math.sin(a0) * 6.2], shadeC(C('#4f6150'), 0.9 + (q % 2) * 0.08)); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; dmb.ico(hx + Math.cos(a) * 1, hy + 0.15, hz + Math.sin(a) * 1, 0.3, 0, () => C('#5a5650')); } for (let k = 0; k < 3; k++) MB.tube(dmb, [[hx + Math.cos(k * 2.1) * 0.7, hy + 0.1, hz + Math.sin(k * 2.1) * 0.7], [hx - Math.cos(k * 2.1) * 0.5, hy + 0.5, hz - Math.sin(k * 2.1) * 0.5]], 0.1, 5, C('#4a3426'));
    lor.spin.push({ kind: 'fire', p: [hx, hy + 0.3, hz] }); s.lights.push({ p: [hx, hy + 1.4, hz], r: 14, c: [1, 0.62, 0.3] }); s.spots.push({ kind: 'village', name: 'The Fire Hut', p: [hx + 2, hy + 1.5, hz] });
    // the wood
    for (let t = 0; t < 90; t++) { const a = R(t, 70) * 6.283, d = 12 + R(t, 71) * 75, x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (!clear(Q, x, z, 3) || d > I.r * 0.86) continue; const y = gy(x, z);
      if (t % 7 === 0) { const ang = R(t, 72) * 6.283, L = 4 + R(t, 73) * 4; MB.tube(dmb, [[x, y + 0.35, z], [x + Math.cos(ang) * L, y + 0.3, z + Math.sin(ang) * L]], 0.35, 7, C('#4a4038')); } else L2.bent(dmb, x, y, z, 1.1 + R(t, 74) * 0.7, R, t + 100); }
    L2.tufts(dmb, I, 200, R, 360, C('#5a6a4a'), (x, z) => clear(Q, x, z, 0)); }
}

// ======== Lantern Drift ========
function lorLantern({ R, C, P, lor, clear }) {
  const LC = ['#ffb860', '#ff8a4a', '#ffd27a', '#ff6a5a', '#ffc890'].map(c => C(c)), wood = C('#6a4a32'), cloth = ['#b8382c', '#2f6a7a', '#d8a030', '#6a3f7a', '#3f7a4a', '#c86a2a'].map(c => C(c));
  // a sagging string of lanterns between two points
  const garland = (dmb, a, b, n, k, cl) => { for (let i = 0; i <= 12; i++) { const t0 = i / 12, t1 = (i + 1) / 12; if (i === 12) break; const P0 = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0 - Math.sin(t0 * Math.PI) * 1.6, a[2] + (b[2] - a[2]) * t0], P1 = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1 - Math.sin(t1 * Math.PI) * 1.6, a[2] + (b[2] - a[2]) * t1]; MB.tube(dmb, [P0, P1], 0.015, 3, C('#2a2420')); }
    for (let i = 1; i < n; i++) { const t = i / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 1.6 - 0.45, a[2] + (b[2] - a[2]) * t]; L2.lantern(dmb, p[0], p[1], p[2], LC[(i + k) % LC.length], 0.75); } };
  // --- Lantern Market: a cobbled round square, a ring of stalls, garlands of lanterns strung to a tall pole in the middle ---
  { const Q = P[0], { I, mb, dmb, s } = Q, gy = (x, z) => L2.gy(I, x, z), y0 = I.top + 0.5, MR = 44;
    mb.cyl(0, I.top - 0.6, 0, MR, MR, 1.1, 48, C('#8a7a68')); L2.paving(mb, dmb, 0, y0 + 0.01, 0, 9, MR, [C('#b4a48c'), C('#a69680'), C('#c2b298')], R, 5); Q.keep.push([0, 0, MR + 4]);
    // the lantern pole: a tall red post on a stone foot with a crown of hooks, out of the way of where you arrive
    const pole = [0, y0, -16]; mb.cyl(pole[0], y0 - 0.1, pole[2], 1.3, 1.3, 0.8, 10, C('#9a8a78')); mb.cyl(pole[0], y0 + 0.7, pole[2], 0.35, 0.28, 13, 10, C('#9a2e22')); dmb.cyl(pole[0], y0 + 13.7, pole[2], 1, 0.3, 0.6, 10, C('#2a2420')); L2.lantern(dmb, pole[0], y0 + 14.8, pole[2], LC[0], 1.8);
    // the stalls, facing into the square, each with an awning, a counter and goods
    const NS = 14, gap = a => Q.ends.some(e => { const ea = Math.atan2(e.e[2], e.e[0]); return Math.abs(((a - ea) % 6.283 + 9.425) % 6.283 - 3.142) < 0.2; });
    for (let k = 0; k < NS; k++) { const a = (k + 0.5) / NS * 6.283; if (gap(a) || Math.abs(((a - Math.PI / 2) % 6.283 + 9.425) % 6.283 - 3.142) < 0.2) continue; const r = MR - 5, x = Math.cos(a) * r, z = Math.sin(a) * r, cc = cloth[k % cloth.length], cc2 = C('#efe4cc');
      mb.push([x, y0, z], M4.rotY(-a - Math.PI / 2)); // local +z faces the middle
      for (const [px, pz] of [[-2.4, -1.4], [2.4, -1.4], [-2.4, 1.2], [2.4, 1.2]]) mb.box(px - 0.1, 0, pz - 0.1, px + 0.1, pz > 0 ? 2.7 : 3.2, pz + 0.1, wood);
      mb.box(-2.4, 0, 0.6, 2.4, 1.05, 1.15, shadeC(wood, 1.1)); dmb.box(-2.5, 1.05, 0.5, 2.5, 1.15, 1.3, C('#8a6a48'));
      for (let q = 0; q < 8; q++) { const x0 = -2.6 + q * 0.65, c = q % 2 ? cc : cc2; dmb.quad([x0, 3.25, -1.5], [x0 + 0.65, 3.25, -1.5], [x0 + 0.65, 2.65, 2.1], [x0, 2.65, 2.1], c); dmb.quad([x0 + 0.65, 3.25, -1.5], [x0, 3.25, -1.5], [x0, 2.65, 2.1], [x0 + 0.65, 2.65, 2.1], shadeC(c, 0.7)); dmb.tri2([x0, 2.65, 2.1], [x0 + 0.65, 2.65, 2.1], [x0 + 0.325, 2.35, 2.12], c); }
      mb.quad([-2.4, 0, -1.4], [2.4, 0, -1.4], [2.4, 3.2, -1.4], [-2.4, 3.2, -1.4], shadeC(cc2, 0.8)); // back cloth
      // goods on the counter: one kind of stall each
      const kind = k % 5;
      for (let g = 0; g < 7; g++) { const gx = -2 + g * 0.66, gz = 0.85, gy0 = 1.15;
        if (kind === 0) { dmb.box(gx - 0.28, gy0, gz - 0.25, gx + 0.28, gy0 + 0.22, gz + 0.25, C('#8a6a48')); for (let f = 0; f < 4; f++) dmb.ico(gx - 0.12 + (f % 2) * 0.24, gy0 + 0.3, gz - 0.1 + (f >> 1) * 0.2, 0.12, 0, () => C(['#d83a2a', '#e8a030', '#8ab83a', '#e8d040'][g % 4])); }
        else if (kind === 1) { dmb.push([gx, gy0, gz]); dmb.lathe([[0.05, 0], [0.2, 0.05], [0.26, 0.25], [0.18, 0.45], [0.1, 0.5], [0.12, 0.58]], 10, C(['#b8603a', '#8a4a2a', '#c8a070', '#5a7a8a'][g % 4]), 0.15); dmb.pop(); }
        else if (kind === 2) dmb.cyl(gx, gy0 + 0.12, gz, 0.14, 0.14, 0.62, 8, cloth[(g + 2) % cloth.length], true, 0);
        else if (kind === 3) L2.lantern(dmb, gx, gy0 + 0.35, gz, LC[g % LC.length], 0.55);
        else { dmb.cyl(gx, gy0, gz, 0.22, 0.2, 0.32, 10, C('#e8e0d0')); dmb.cyl(gx, gy0 + 0.32, gz, 0.1, 0.1, 0.06, 8, C('#e8e0d0')); } }
      L2.lantern(dmb, -2.2, 2.3, 2.0, LC[k % LC.length], 0.7); L2.lantern(dmb, 2.2, 2.3, 2.0, LC[(k + 2) % LC.length], 0.7); mb.pop();
      garland(dmb, [pole[0], y0 + 13.4, pole[2]], [Math.cos(a) * (r + 1.8), y0 + 3.1, Math.sin(a) * (r + 1.8)], 9, k, null);
      if (k % 2) s.lights.push({ p: [Math.cos(a) * (r - 2), y0 + 2.4, Math.sin(a) * (r - 2)], r: 9, c: [1, 0.72, 0.4] }); }
    s.lights.push({ p: [pole[0], y0 + 6, pole[2]], r: 24, c: [1, 0.75, 0.45] });
    // houses round the square with lit windows, lamps and benches along the way
    let nh = 0; for (let t = 0; t < 60 && nh < 14; t++) { const a = R(t, 10) * 6.283, d = MR + 18 + R(t, 11) * 60, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(Q, x, z, 8) || d > I.r * 0.85) continue; lorHouse(mb, dmb, x, gy(x, z), z, Math.atan2(-x, -z), nh + 3, R); Q.keep.push([x, z, 9]); nh++; }
    for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283 + 0.3, x = Math.cos(a) * (MR + 4), z = Math.sin(a) * (MR + 4); if (clear(Q, x, z, 1)) L2.lamp(mb, dmb, s, x, gy(x, z), z); }
    for (let t = 0; t < 30; t++) { const a = R(t, 20) * 6.283, d = MR + 10 + R(t, 21) * 80, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(Q, x, z, 3) || d > I.r * 0.88) continue; L2.tree(dmb, x, gy(x, z), z, 1 + R(t, 22) * 0.6, R, t, C(t % 3 ? '#6a8a44' : '#a8843a')); }
    L2.tufts(dmb, I, 200, R, 370, C('#6a8a48'), (x, z) => Math.hypot(x, z) > MR + 2);
    s.spots.push({ kind: 'plaza', name: 'Lantern Market', p: [0, y0 + 1.5, 0] }); Q.signAt = [0, 4, 10]; }
  // --- The Great Lantern Tree: a huge old tree with spreading branches, hundreds of lanterns hanging from them ---
  { const Q = P[1], { I, mb, dmb, s } = Q, gy = (x, z) => L2.gy(I, x, z), tx = I.x, tz = I.z, ty = gy(tx, tz), bark = C('#4e3a2c'), bark2 = C('#5e4836'); Q.keep.push([tx, tz, 7]);
    // the trunk (solid near the ground), its roots spreading over the grass
    mb.cyl(tx, ty - 0.4, tz, 4.6, 3.6, 4, 14, bark); MB.tube(dmb, [[tx, ty + 3, tz], [tx + 0.6, ty + 10, tz - 0.4], [tx, ty + 16, tz]], t => 3.6 - t * 1.3, 12, bark);
    for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + R(k, 1) * 0.3, L = 7 + R(k, 2) * 6; MB.tube(dmb, [[tx + Math.cos(a) * 2.5, ty + 1.6, tz + Math.sin(a) * 2.5], [tx + Math.cos(a) * L * 0.5, ty + 0.3, tz + Math.sin(a) * L * 0.5], [tx + Math.cos(a + 0.2) * L, ty - 0.1, tz + Math.sin(a + 0.2) * L]], t => 1.1 - t * 0.85, 6, shadeC(bark, 0.92)); }
    // branches: big limbs spreading out and up, smaller ones off them; lanterns hang on cords from all of them
    let nl = 0; const leaves = C('#3f5a34'), leaves2 = C('#4f6a3a');
    for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + R(k, 5) * 0.4, up = 11 + R(k, 6) * 5, L = 17 + R(k, 7) * 7, P0 = [tx, ty + up, tz], P1 = [tx + Math.cos(a) * L * 0.45, ty + up + 4.5, tz + Math.sin(a) * L * 0.45], P2 = [tx + Math.cos(a) * L, ty + up + 3 + R(k, 8) * 3, tz + Math.sin(a) * L];
      MB.tube(dmb, [P0, P1, P2], t => 1.5 - t * 1.15, 8, bark2);
      for (let b = 0; b < 4; b++) { const s0 = b < 2 ? P1 : P2, ba = a + (R(b, k) - 0.5) * 2.2, bl = 5 + R(b, k + 1) * 5, e = [s0[0] + Math.cos(ba) * bl, s0[1] + 1 + R(b, k + 2) * 3, s0[2] + Math.sin(ba) * bl];
        MB.tube(dmb, [s0, e], t => 0.5 - t * 0.35, 5, bark2); for (let c = 0; c < 3; c++) dmb.ico(e[0] + (R(c, b + k) - 0.5) * 3, e[1] + 1.2 + R(c, k) * 1.4, e[2] + (R(b, c + k) - 0.5) * 3, 2.4 + R(c, b * k) * 1.4, 1, (nx, ny) => shadeC(ny > 0.3 ? leaves2 : leaves, 0.78 + R(c, b) * 0.22));
        // lanterns along this twig
        for (let q = 0; q < 6; q++) { const t = 0.15 + q / 6 * 0.85, hp = [s0[0] + (e[0] - s0[0]) * t, s0[1] + (e[1] - s0[1]) * t, s0[2] + (e[2] - s0[2]) * t], drop = 1.2 + R(q, b + k * 5) * 3.2;
          dmb.cyl(hp[0], hp[1] - drop, hp[2], 0.012, 0.012, drop, 3, C('#2a2420'), false); L2.lantern(dmb, hp[0], hp[1] - drop - 0.4, hp[2], LC[(q + b + k) % LC.length], 0.85); nl++; } }
      for (let q = 0; q < 8; q++) { const t = 0.2 + q / 8 * 0.8, hp = t < 0.5 ? [P0[0] + (P1[0] - P0[0]) * t * 2, P0[1] + (P1[1] - P0[1]) * t * 2, P0[2] + (P1[2] - P0[2]) * t * 2] : [P1[0] + (P2[0] - P1[0]) * (t - 0.5) * 2, P1[1] + (P2[1] - P1[1]) * (t - 0.5) * 2, P1[2] + (P2[2] - P1[2]) * (t - 0.5) * 2], drop = 1.5 + R(q, k + 30) * 4;
        dmb.cyl(hp[0], hp[1] - drop - 0.6, hp[2], 0.012, 0.012, drop, 3, C('#2a2420'), false); L2.lantern(dmb, hp[0], hp[1] - drop - 1, hp[2], LC[(q + k) % LC.length], 1); nl++; }
      if (k % 2 === 0) s.lights.push({ p: [tx + Math.cos(a) * L * 0.6, ty + up - 2, tz + Math.sin(a) * L * 0.6], r: 18, c: [1, 0.72, 0.4] }); }
    dmb.ico(tx, ty + 20, tz, 6, 1, (nx, ny) => shadeC(leaves2, 0.85 + ny * 0.15));
    s.lights.push({ p: [tx, ty + 6, tz], r: 28, c: [1, 0.75, 0.45] });
    // a ring path round the tree with benches looking up at it
    L2.paving(mb, dmb, tx, ty + 0.1, tz, 26, 31, [C('#a69680'), C('#b4a48c')], R, 7); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + 0.4, x = tx + Math.cos(a) * 33, z = tz + Math.sin(a) * 33; if (clear(Q, x, z, 1.5)) L2.bench(mb, x, gy(x, z), z, -a + Math.PI / 2); }
    for (let t = 0; t < 26; t++) { const a = R(t, 40) * 6.283, d = 40 + R(t, 41) * 45, x = tx + Math.cos(a) * d, z = tz + Math.sin(a) * d; if (!clear(Q, x, z, 3) || Math.hypot(x - I.x, z - I.z) > I.r * 0.86) continue; if (t % 2) L2.tree(dmb, x, gy(x, z), z, 0.9 + R(t, 42) * 0.4, R, t + 40, C('#5a7a3e')); else L2.flowers(dmb, I, x, z, 3, 16, ['#f0c060', '#f08050', '#ffffff'], R, 400 + t); }
    L2.tufts(dmb, I, 150, R, 380, C('#6a8a48'), (x, z) => Math.hypot(x - tx, z - tz) > 9);
    Q.signAt = [0, 4, 36]; s.spots.push({ kind: 'summit', name: 'The Great Lantern Tree', p: [tx + 8, ty + 1.5, tz + 8] }); }
  // --- Launch Terrace: a timber terrace at the edge where sky lanterns are let go, and float up into the dusk ---
  { const Q = P[2], { I, mb, dmb, s } = Q, gy = (x, z) => L2.gy(I, x, z), y = gy(I.x + 8, I.z) + 0.18, W = 22, ox = I.x + 8, oz = I.z;
    mb.box(ox - W, y - 0.8, oz - W * 0.7, ox + W, y, oz + W * 0.7, C('#7a5638')); for (let k = 0; k < 40; k++) dmb.box(ox - W, y + 0.005, oz - W * 0.7 + k * W * 1.4 / 40, ox + W, y + 0.01, oz - W * 0.7 + k * W * 1.4 / 40 + 0.04, C('#5a3e28'));
    for (let k = 0; k < 6; k++) { const x = ox - W + 5 + k * 7.5; for (const z of [oz - 6, oz + 6]) { mb.box(x - 1, y + 0.75, z - 0.6, x + 1, y + 0.85, z + 0.6, C('#8a6a48')); for (const sx of [-0.8, 0.8]) mb.box(x + sx - 0.07, y, z - 0.5, x + sx + 0.07, y + 0.75, z + 0.5, C('#5a3e28')); for (let q = 0; q < 3; q++) { dmb.cyl(x - 0.6 + q * 0.6, y + 0.85, z, 0.22, 0.3, 0.6, 8, C('#f2e2c4')); } } }
    for (let k = 0; k < 10; k++) { const x = ox - W + 2 + k * 4.4; if (k === 0 || k === 9) continue; for (const z of [oz - W * 0.7 + 0.3, oz + W * 0.7 - 0.3]) { mb.box(x - 0.1, y, z - 0.1, x + 0.1, y + 1.1, z + 0.1, C('#5a3e28')); if (k % 2 === 0) L2.lantern(dmb, x, y + 1.6, z, LC[k % LC.length], 0.7); } }
    s.lights.push({ p: [ox, y + 3, oz], r: 22, c: [1, 0.75, 0.45] });
    for (let k = 0; k < 18; k++) lor.lanterns.push({ x: ox + (R(k, 50) - 0.5) * W * 1.6, z: oz + (R(k, 51) - 0.5) * W * 1.1, y: y + 1, ph: R(k, 52), c: k % LC.length, sp: 0.9 + R(k, 53) * 0.6 });
    s.spots.push({ kind: 'village', name: 'Launch Terrace', p: [ox, y + 1.5, oz] }); Q.noTufts = true;
    L2.tufts(dmb, I, 60, R, 390, C('#6a8a48'), (x, z) => Math.abs(x - ox) > W + 1 || Math.abs(z - oz) > W * 0.7 + 1); }
  // --- Teahouse Isle: a two-storey teahouse with a veranda and lanterns at the eaves, a koi pond, a few cottages ---
  { const Q = P[3], { I, mb, dmb, s } = Q, gy = (x, z) => L2.gy(I, x, z), hx = I.x + 4, hz = I.z - 6, hy = gy(hx, hz), red = C('#9a2e22'); Q.keep.push([hx, hz, 16]);
    mb.push([hx, hy, hz], M4.rotY(Math.atan2(-I.x, -I.z))); // faces the market
    { const W = 9, D = 6.5, H1 = 3.6, H2 = 3.2, wall = C('#e8dcc4'), beam = C('#5a3e28');
      mb.box(-W - 2, -0.6, -D - 2, W + 2, 0.4, D + 2.2, C('#8a6a48')); for (let k = 0; k < 30; k++) dmb.box(-W - 2, 0.405, -D - 2 + k * (2 * D + 4.2) / 30, W + 2, 0.41, -D - 2 + k * (2 * D + 4.2) / 30 + 0.04, C('#6a4a32'));
      mb.box(-W, 0.4, -D, W, 0.4 + H1, D, wall); mb.box(-W + 1, 0.4 + H1 + 0.9, -D + 1, W - 1, 0.4 + H1 + 0.9 + H2, D - 1, wall);
      for (let q = -4; q <= 4; q++) { dmb.box(q * W / 4.5 - 0.12, 0.4, D, q * W / 4.5 + 0.12, 0.4 + H1, D + 0.08, beam); if (q < 4) dmb.box(q * W / 4.5 + 0.5, 1.4, D, q * W / 4.5 + W / 4.5 - 0.5, 3.3, D + 0.05, glowC(C('#ffd08a'))); }
      for (const [y, w, d, h] of [[0.4 + H1, W + 2.2, D + 2.2, 0.9], [0.4 + H1 + 0.9 + H2, W + 1.4, D + 1.4, 2.2]]) { // two hipped roofs with turned-up corners
        mb.quad([-w, y, d], [w, y, d], [w * 0.55, y + h, d * 0.2], [-w * 0.55, y + h, d * 0.2], C('#3a3a44')); mb.quad([w, y, -d], [-w, y, -d], [-w * 0.55, y + h, -d * 0.2], [w * 0.55, y + h, -d * 0.2], shadeC(C('#3a3a44'), 0.8)); mb.quad([w, y, d], [w, y, -d], [w * 0.55, y + h, -d * 0.2], [w * 0.55, y + h, d * 0.2], shadeC(C('#3a3a44'), 0.9)); mb.quad([-w, y, -d], [-w, y, d], [-w * 0.55, y + h, d * 0.2], [-w * 0.55, y + h, -d * 0.2], shadeC(C('#3a3a44'), 0.9));
        if (h < 1) mb.quad([-w * 0.55, y + h, d * 0.2], [w * 0.55, y + h, d * 0.2], [w * 0.55, y + h, -d * 0.2], [-w * 0.55, y + h, -d * 0.2], C('#3a3a44'));
        for (const [cx, cz] of [[-w, d], [w, d], [w, -d], [-w, -d]]) { dmb.cone(cx, y - 0.1, cz, 0.25, 0.6, 5, red); L2.lantern(dmb, cx * 0.92, y - 0.9, cz * 0.92, LC[(cx > 0) + (cz > 0) * 2], 0.9); } }
      for (const sx of [-W - 1.6, W + 1.6]) for (const sz of [-D - 1.6, D + 1.8]) mb.box(sx - 0.15, 0.4, sz - 0.15, sx + 0.15, 0.4 + H1, sz + 0.15, red);
      dmb.box(-1, 0.4, D + 0.05, 1, 2.8, D + 0.12, C('#3a2a1e')); mb.box(-W - 2, 0.4, D + 2, -1.5, 1.4, D + 2.2, red); mb.box(1.5, 0.4, D + 2, W + 2, 1.4, D + 2.2, red);
      L2.ramp(mb, dmb, [0, -0.3, D + 7.5], [0, 0.4, D + 2.15], 1.4, C('#8a6a48'), C('#6a4a32')); } mb.pop(); // a wooden ramp up to the veranda
    s.lights.push({ p: [hx, hy + 3, hz], r: 20, c: [1, 0.75, 0.45] }); s.spots.push({ kind: 'village', name: 'The Teahouse', p: [hx, hy + 2, hz] });
    // a koi pond with a stone rim, fish drifting in it
    { const px = I.x - 34, pz = I.z + 26, py = gy(px, pz) + 0.07; Q.keep.push([px, pz, 11]); L2.pool(dmb, px, py, pz, 9, [0.3, 0.44, 0.5, 1], C('#8a8a7e'), R, 410); for (let f = 0; f < 6; f++) lor.spin.push({ kind: 'koi', p: [px, py + 0.05, pz], r: 3 + f * 0.8, ph: f * 1.3, c: f % 3 }); }
    let nh = 0; for (let t = 0; t < 30 && nh < 4; t++) { const a = R(t, 60) * 6.283, d = 30 + R(t, 61) * 35, x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (!clear(Q, x, z, 8) || d > I.r * 0.8) continue; lorHouse(mb, dmb, x, gy(x, z), z, Math.atan2(hx - x, hz - z), nh + 7, R); Q.keep.push([x, z, 9]); nh++; }
    for (let t = 0; t < 20; t++) { const a = R(t, 70) * 6.283, d = 20 + R(t, 71) * 55, x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (!clear(Q, x, z, 3) || d > I.r * 0.86) continue; L2.tree(dmb, x, gy(x, z), z, 0.9 + R(t, 72) * 0.5, R, t + 80, C(t % 3 ? '#a8843a' : '#6a8a44')); }
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + 0.5, x = I.x + Math.cos(a) * 24, z = I.z + Math.sin(a) * 24; if (clear(Q, x, z, 1)) L2.lamp(mb, dmb, s, x, gy(x, z), z, 3.2); }
    L2.tufts(dmb, I, 120, R, 400, C('#6a8a48'), (x, z) => clear(Q, x, z, 0)); Q.signAt = [0, 13, 0]; }
  // sky lanterns all over the region, drifting slowly up and round
  for (let k = 0; k < 220; k++) lor.sky.push({ x: (R(k, 80) - 0.5) * 1500, z: (R(k, 81) - 0.5) * 1400 - 150, y0: 70 + R(k, 82) * 260, ph: R(k, 83), c: k % LC.length });
  lor.lanternCols = LC;
}

// ======== Skyhold Ruins ========
function lorSkyhold({ R, C, P, lor, clear }) {
  const stone = C('#cfc8b4'), stone2 = C('#bab29c'), stone3 = C('#a8a08a'), moss = C('#6a8a48');
  // --- Skyhold Gate: a ruined gatehouse with two broken towers, cracked paving, fallen columns, and a bridge that breaks off ---
  { const Q = P[0], { I, mb, dmb, s } = Q, gy = (x, z) => L2.gy(I, x, z), y0 = I.top + 0.5;
    mb.cyl(0, I.top - 0.6, 0, 22, 22, 1.1, 36, stone3); L2.paving(mb, dmb, 0, y0 + 0.01, 0, 4, 22, [stone, stone2, C('#d8d2c0')], R, 11); Q.keep.push([0, 0, 24]);
    for (let k = 0; k < 30; k++) { const a = R(k, 1) * 6.283, d = 5 + R(k, 2) * 16, x = Math.cos(a) * d, z = Math.sin(a) * d; dmb.tri2([x, y0 + 0.03, z], [x + 0.3, y0 + 0.03, z + 0.05], [x + (R(k, 3) - 0.5) * 0.8, y0 + 0.4 + R(k, 4) * 0.3, z + (R(k, 5) - 0.5) * 0.8], moss); } // weeds in the cracks
    // the gatehouse on the way to the temple bridge: two square towers (one broken) and an arch between
    const toT = Q.ends.find(e => e.to === 1), ga = Math.atan2(toT.e[2], toT.e[0]), gd = 44, gx = Math.cos(ga) * gd, gz = Math.sin(ga) * gd, gyy = gy(gx, gz); Q.keep.push([gx, gz, 20]);
    mb.push([gx, gyy, gz], M4.rotY(-ga + Math.PI / 2), 1.6); dmb.push([gx, gyy, gz], M4.rotY(-ga + Math.PI / 2), 1.6); { // local x across the way, z along it (built 1.6 times bigger)
      for (const sx of [-1, 1]) { const H = sx < 0 ? 16 : 9.5, tx = sx * 7.5; mb.box(tx - 3.5, -0.6, -3.5, tx + 3.5, H, 3.5, stone2);
        for (let r = 0; r * 0.9 < H; r++) dmb.box(tx - 3.52, r * 0.9, -3.52, tx + 3.52, r * 0.9 + 0.05, 3.52, shadeC(stone2, 0.78), true, true);
        if (sx < 0) for (let m = 0; m < 4; m++) for (const [mx, mz] of [[-3, -3 + m * 2], [3, -3 + m * 2], [-3 + m * 2, -3], [-3 + m * 2, 3]]) mb.box(tx + mx - 0.45, H, mz - 0.45, tx + mx + 0.45, H + 1.1, mz + 0.45, stone2); // merlons
        else for (let q = 0; q < 5; q++) mb.box(tx - 3.5 + q * 1.4, H, -3.5, tx - 2.2 + q * 1.4, H + R(q, 9) * 2.2, 3.5, stone2); // broken top
        dmb.box(tx - 0.5, H * 0.55, -3.56, tx + 0.5, H * 0.55 + 1.6, 3.56, C('#2a2a2e')); }
      const ah = 7.5; for (let q = 0; q < 10; q++) { const a0 = q / 10 * Math.PI, a1 = (q + 1) / 10 * Math.PI, r0 = 4, r1 = 5.2; // the arch
        for (const [zz, sg] of [[-2.5, -1], [2.5, 1]]) { const A = [-Math.cos(a0) * r0, ah + Math.sin(a0) * r0 * 0.9, zz], B = [-Math.cos(a1) * r0, ah + Math.sin(a1) * r0 * 0.9, zz], Cc = [-Math.cos(a1) * r1, ah + Math.sin(a1) * r1 * 0.9, zz], D = [-Math.cos(a0) * r1, ah + Math.sin(a0) * r1 * 0.9, zz]; if (sg > 0) mb.quad(A, D, Cc, B, stone); else mb.quad(A, B, Cc, D, stone); }
        mb.quad([-Math.cos(a0) * 4, ah + Math.sin(a0) * 3.6, -2.5], [-Math.cos(a0) * 4, ah + Math.sin(a0) * 3.6, 2.5], [-Math.cos(a1) * 4, ah + Math.sin(a1) * 3.6, 2.5], [-Math.cos(a1) * 4, ah + Math.sin(a1) * 3.6, -2.5], shadeC(stone, 0.8)); }
      for (const sx of [-4, 4]) mb.box(sx - 0.1, -0.6, -2.5, sx + (sx < 0 ? 0 : 0.1), ah, 2.5, stone); mb.box(-5.2, ah + 4.6, -2.5, 5.2, ah + 5.8, 2.5, stone2); } mb.pop(); dmb.pop();
    s.spots.push({ kind: 'village', name: 'The Gatehouse', p: [gx, gyy + 1.5, gz] });
    // fallen columns lying in the grass, broken ones still standing, lengths of old wall with ivy
    for (let k = 0; k < 10; k++) { const a = R(k, 20) * 6.283, d = 30 + R(k, 21) * 70, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(Q, x, z, 5) || d > I.r * 0.85) continue; const y = gy(x, z);
      if (k % 2) L2.column(mb, dmb, x, y, z, 0.9, 2 + R(k, 22) * 5, stone, true, R, k); else { const ang = R(k, 23) * 6.283; for (let q = 0; q < 4; q++) { const cx = x + Math.cos(ang) * q * 2.1, cz = z + Math.sin(ang) * q * 2.1; dmb.push([cx, gy(cx, cz) + 0.85, cz], M4.mul3(M4.rotY(-ang), M4.rotZ(Math.PI / 2))); dmb.cyl(0, -1, 0, 0.9, 0.9, 2, 12, shadeC(stone, 0.9 + q * 0.03)); dmb.pop(); } } }
    for (let k = 0; k < 5; k++) { const a = R(k, 30) * 6.283, d = 40 + R(k, 31) * 55, x = Math.cos(a) * d, z = Math.sin(a) * d, b = a + 1.57 + (R(k, 32) - 0.5), L = 8 + R(k, 33) * 10, x1 = x + Math.cos(b) * L, z1 = z + Math.sin(b) * L; if (!clear(Q, x, z, 3) || !clear(Q, x1, z1, 3) || Math.hypot(x1, z1) > I.r * 0.85) continue; L2.ruinWall(mb, dmb, x, z, x1, z1, Math.min(gy(x, z), gy(x1, z1)) - 0.2, 2.6 + R(k, 34) * 2, stone2, R, k); }
    // an old stone bridge going off the east edge and breaking off in mid-air
    { const a = 0.15, e = rimAt(Q.rimD, I.x, I.z, a), ux = Math.cos(a), uz = Math.sin(a); if (clear(Q, e[0] - ux * 5, e[2] - uz * 5, 4)) { L2.broken(mb, dmb, [e[0] - ux * 6, e[1] + 0.4, e[2] - uz * 6], ux, uz, 28, stone2, R, 41, lor.chunks); Q.gaps.push([e[0], e[2], 7]); } }
    for (let t = 0; t < 26; t++) { const a = R(t, 40) * 6.283, d = 28 + R(t, 41) * 85, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(Q, x, z, 4) || d > I.r * 0.86) continue; L2.tree(dmb, x, gy(x, z), z, 1 + R(t, 42) * 0.7, R, t, C(t % 3 ? '#6a9a4a' : '#88a858')); }
    L2.tufts(dmb, I, 240, R, 420, C('#7a9a58'), (x, z) => Math.hypot(x, z) > 23);
    s.spots.push({ kind: 'plaza', name: 'Skyhold Gate', p: [0, y0 + 1.5, 0] }); }
  // --- The Sky Temple: a raised floor with a colonnade (some columns fallen), broken walls, dome ribs, and the floating sky stone ---
  { const Q = P[1], { I, mb, dmb, s } = Q, gy = (x, z) => L2.gy(I, x, z), tx = I.x, tz = I.z - 6, W = 22, D = 32, base = gy(tx, tz), fy = base + 1.8; Q.keep.push([tx, tz, 42]);
    mb.box(tx - W - 2, base - 1, tz - D - 2, tx + W + 2, fy - 0.9, tz + D + 2, stone3); mb.box(tx - W - 1, base - 1, tz - D - 1, tx + W + 1, fy, tz + D + 1, stone2); // two broad steps
    for (let i = 0; i < 2 * W; i += 2) for (let j = 0; j < 2 * D; j += 2) dmb.box(tx - W + i + 0.02, fy + 0.002, tz - D + j + 0.02, tx - W + i + 1.98, fy + 0.03, tz - D + j + 1.98, shadeC(stone, 0.92 + R(i, j) * 0.1), true, true);
    // the ramp up the front (towards the gate isle), stair lines painted over it
    L2.ramp(mb, dmb, [tx, gy(tx, tz + D + 9) + 0.03, tz + D + 9], [tx, fy + 0.02, tz + D + 0.5], 4, stone, stone3);
    // the colonnade: columns round the edge, some broken short, their drums lying beside them
    const cols = []; for (let i = 0; i <= 8; i++) cols.push([-W + 1.6 + i * (2 * W - 3.2) / 8, -D + 1.6], [-W + 1.6 + i * (2 * W - 3.2) / 8, D - 1.6]); for (let j = 1; j < 12; j++) cols.push([-W + 1.6, -D + 1.6 + j * (2 * D - 3.2) / 12], [W - 1.6, -D + 1.6 + j * (2 * D - 3.2) / 12]);
    const H = 11; cols.forEach(([cx, cz], k) => { if (Math.abs(cx) < 4 && cz > 0) return; const br = R(k, 50) < 0.3, h = br ? 2 + R(k, 51) * 6 : H; L2.column(mb, dmb, tx + cx, fy, tz + cz, 0.85, h, stone, br, R, k);
      if (br && R(k, 52) < 0.7) { const ang = R(k, 53) * 6.283; for (let q = 0; q < 2; q++) { const dx = tx + cx + Math.cos(ang) * (2.5 + q * 1.9), dz = tz + cz + Math.sin(ang) * (2.5 + q * 1.9), on = Math.abs(dx - tx) < W && Math.abs(dz - tz) < D; dmb.push([dx, (on ? fy : gy(dx, dz)) + 0.8, dz], M4.mul3(M4.rotY(-ang), M4.rotZ(Math.PI / 2 + (R(q, k) - 0.5) * 0.3))); dmb.cyl(0, -0.9, 0, 0.8, 0.8, 1.8, 12, shadeC(stone, 0.92)); dmb.pop(); } } });
    // the beam along the tops where the columns still stand (in pieces), the inner walls, broken
    for (const sz of [-D + 1.6, D - 1.6]) for (let i = 0; i < 8; i++) { if (R(i, sz) < 0.35) continue; const x0 = tx - W + 1.6 + i * (2 * W - 3.2) / 8, x1 = x0 + (2 * W - 3.2) / 8; mb.box(x0 - 0.9, fy + H + 1.1, tz + sz - 0.9, x1 + 0.9, fy + H + 2.3, tz + sz + 0.9, stone2); }
    L2.ruinWall(mb, dmb, tx - 12, tz - 20, tx + 12, tz - 20, fy, 7, stone2, R, 61); L2.ruinWall(mb, dmb, tx - 12, tz - 20, tx - 12, tz + 6, fy, 5, stone2, R, 62); L2.ruinWall(mb, dmb, tx + 12, tz + 6, tx + 12, tz - 20, fy, 6, stone2, R, 63);
    // dome ribs arching over the middle (most of the dome fell long ago)
    for (let k = 0; k < 8; k++) { if (k === 3 || k === 6) continue; const a = k / 8 * 6.283, pts = []; for (let q = 0; q <= 8; q++) { const t = q / 8 * Math.PI / 2; pts.push([tx + Math.cos(a) * 11 * Math.cos(t), fy + 10 + Math.sin(t) * 9, tz - 7 + Math.sin(a) * 11 * Math.cos(t)]); } if (k % 3 === 2) pts.length = 6; MB.tube(dmb, pts, 0.45, 6, stone); }
    dmb.tor([tx, fy + 10, tz - 7], 11, 0.6, 32, 6, stone2);
    // the altar and the sky stone floating over it, turning slowly and glowing
    mb.box(tx - 2.5, fy, tz - 9.5, tx + 2.5, fy + 1.4, tz - 4.5, stone); dmb.box(tx - 2.8, fy + 1.4, tz - 9.8, tx + 2.8, fy + 1.7, tz - 4.2, stone2);
    lor.crystal = { p: [tx, fy + 5.2, tz - 7] }; s.lights.push({ p: [tx, fy + 5, tz - 7], r: 26, c: [0.6, 0.85, 1] });
    for (let t = 0; t < 24; t++) { const a = R(t, 70) * 6.283, d = 48 + R(t, 71) * 55, x = tx + Math.cos(a) * d, z = tz + Math.sin(a) * d; if (!clear(Q, x, z, 4) || Math.hypot(x - I.x, z - I.z) > I.r * 0.86) continue; L2.tree(dmb, x, gy(x, z), z, 1 + R(t, 72) * 0.7, R, t + 50, C(t % 3 ? '#6a9a4a' : '#88a858')); }
    L2.tufts(dmb, I, 200, R, 430, C('#7a9a58'), (x, z) => Math.abs(x - tx) > W + 3 || Math.abs(z - tz) > D + 3);
    // two old bridges that once joined other isles, both broken off now
    for (const a of [Math.PI - 0.3, 0.5]) { const e = rimAt(Q.rimD, I.x, I.z, a), ux = Math.cos(a), uz = Math.sin(a); if (!clear(Q, e[0] - ux * 5, e[2] - uz * 5, 3)) continue; L2.broken(mb, dmb, [e[0] - ux * 6, e[1] + 0.4, e[2] - uz * 6], ux, uz, 20 + R(a, 1) * 14, stone2, R, 70 + Math.round(a * 10), lor.chunks); Q.gaps.push([e[0], e[2], 7]); }
    Q.signAt = [0, 4, D + 12]; s.spots.push({ kind: 'summit', name: 'The Sky Stone', p: [tx, fy + 1.5, tz - 2] }); }
  // --- The Old Watchtower: a round tower; the door faces the gate isle, a ramp winds up inside to the top ---
  { const Q = P[2], { I, mb, dmb, s } = Q, gy = (x, z) => L2.gy(I, x, z), tx = I.x, tz = I.z, ty = gy(tx, tz), RO = 7.4, RI = 6.4, H = 22, n = 28; Q.keep.push([tx, tz, 10]);
    const toG = Q.ends.find(e => e.to === 0), da = Math.atan2(toG.e[2] - tz, toG.e[0] - tx);
    mb.cyl(tx, ty - 0.6, tz, RO + 0.6, RO + 0.6, 0.9, n, stone3); const fl = ty + 0.3;
    const dwin = a => Math.abs(((a - da) % 6.283 + 9.425) % 6.283 - 3.142) < 0.17;
    for (let k = 0; k < n; k++) { const a0 = k / n * 6.283, a1 = (k + 1) / n * 6.283, am = (a0 + a1) / 2, top = H - (R(k, 80) < 0.35 ? 1 + R(k, 81) * 4 : 0) + (k % 2 ? 1.1 : 0); // battlements, broken here and there
      const o0 = [tx + Math.cos(a0) * RO, tz + Math.sin(a0) * RO], o1 = [tx + Math.cos(a1) * RO, tz + Math.sin(a1) * RO], i0 = [tx + Math.cos(a0) * RI, tz + Math.sin(a0) * RI], i1 = [tx + Math.cos(a1) * RI, tz + Math.sin(a1) * RI], yb = dwin(am) ? fl + 3.6 : fl - 0.4, c = shadeC(stone2, 0.86 + R(k, 82) * 0.16);
      mb.quad([o1[0], yb, o1[1]], [o0[0], yb, o0[1]], [o0[0], fl + top, o0[1]], [o1[0], fl + top, o1[1]], c); mb.quad([i0[0], yb, i0[1]], [i1[0], yb, i1[1]], [i1[0], fl + top, i1[1]], [i0[0], fl + top, i0[1]], shadeC(c, 0.8)); mb.quad([o0[0], fl + top, o0[1]], [i0[0], fl + top, i0[1]], [i1[0], fl + top, i1[1]], [o1[0], fl + top, o1[1]], shadeC(c, 1.05));
      if (dwin(am)) mb.quad([o0[0], yb, o0[1]], [o1[0], yb, o1[1]], [i1[0], yb, i1[1]], [i0[0], yb, i0[1]], shadeC(c, 0.7));
      for (let r = 1; r * 1.1 < top; r++) dmb.quad([o1[0] * 1.002 - tx * 0.002, fl + r * 1.1, o1[1] * 1.002 - tz * 0.002], [o0[0] * 1.002 - tx * 0.002, fl + r * 1.1, o0[1] * 1.002 - tz * 0.002], [o0[0] * 1.002 - tx * 0.002, fl + r * 1.1 + 0.05, o0[1] * 1.002 - tz * 0.002], [o1[0] * 1.002 - tx * 0.002, fl + r * 1.1 + 0.05, o1[1] * 1.002 - tz * 0.002], shadeC(c, 0.72));
      if (k % 7 === 3 && !dwin(am)) for (const wy of [8, 15]) dmb.quad([o1[0] * 1.004 - tx * 0.004, fl + wy, o1[1] * 1.004 - tz * 0.004], [o0[0] * 1.004 - tx * 0.004, fl + wy, o0[1] * 1.004 - tz * 0.004], [o0[0] * 1.004 - tx * 0.004, fl + wy + 1.6, o0[1] * 1.004 - tz * 0.004], [o1[0] * 1.004 - tx * 0.004, fl + wy + 1.6, o1[1] * 1.004 - tz * 0.004], C('#2a2a2e')); }
    // the winding ramp: from beside the door, round the inside wall, up to a floor at the top
    { const turns = 3.2, a0 = da + 0.5, N = Math.round(turns * 40), rIn = 2.2, top = H - 1.6, col = C('#b4ac96'), col2 = shadeC(stone3, 0.85);
      mb.cyl(tx, fl - 0.2, tz, rIn, rIn, top + 0.2, 12, stone3); mb.cyl(tx, fl - 0.4, tz, RI, RI, 0.5, n, C('#9a9282'));
      for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, b0 = a0 + t0 * turns * 6.283, b1 = a0 + t1 * turns * 6.283, h0 = fl + 0.1 + t0 * top, h1 = fl + 0.1 + t1 * top;
        const A = [tx + Math.cos(b0) * rIn, h0, tz + Math.sin(b0) * rIn], B = [tx + Math.cos(b0) * RI, h0, tz + Math.sin(b0) * RI], Cc = [tx + Math.cos(b1) * RI, h1, tz + Math.sin(b1) * RI], Dd = [tx + Math.cos(b1) * rIn, h1, tz + Math.sin(b1) * rIn];
        mb.quad(A, Dd, Cc, B, shadeC(col, 0.92 + (i % 4) * 0.03)); mb.quad([A[0], A[1] - 0.4, A[2]], [B[0], B[1] - 0.4, B[2]], [Cc[0], Cc[1] - 0.4, Cc[2]], [Dd[0], Dd[1] - 0.4, Dd[2]], col2);
        mb.quad(Dd, A, [A[0], A[1] + 1, A[2]], [Dd[0], Dd[1] + 1, Dd[2]], shadeC(col2, 0.95)); } // a low edge on the inner side
      const yT = fl + 0.1 + top, endA = a0 + turns * 6.283, M = 40; // the top floor: level with the ramp's end, open over its last stretch
      for (let i = 0; i < M; i++) { const b0 = endA + i / M * (6.283 - 1.9), b1 = endA + (i + 1) / M * (6.283 - 1.9); mb.quad([tx, yT, tz], [tx + Math.cos(b1) * RI, yT, tz + Math.sin(b1) * RI], [tx + Math.cos(b0) * RI, yT, tz + Math.sin(b0) * RI], [tx, yT, tz], col); dmb.quad([tx + Math.cos(b0) * RI, yT - 0.35, tz + Math.sin(b0) * RI], [tx + Math.cos(b1) * RI, yT - 0.35, tz + Math.sin(b1) * RI], [tx, yT - 0.35, tz], [tx, yT - 0.35, tz], col2); } }
    s.lights.push({ p: [tx, fl + 3, tz], r: 12, c: [1, 0.85, 0.6] }); s.lights.push({ p: [tx, fl + H - 2, tz], r: 12, c: [1, 0.85, 0.6] });
    s.spots.push({ kind: 'summit', name: 'Top of the Watchtower', p: [tx + 4, fl + H + 0.5, tz] }); Q.signAt = [Math.cos(da) * 12, 5, Math.sin(da) * 12];
    for (let t = 0; t < 14; t++) { const a = R(t, 90) * 6.283, d = 16 + R(t, 91) * 45, x = tx + Math.cos(a) * d, z = tz + Math.sin(a) * d; if (!clear(Q, x, z, 3) || d > I.r * 0.85) continue; if (t % 3) L2.tree(dmb, x, gy(x, z), z, 0.9 + R(t, 92) * 0.5, R, t + 90, C('#6a9a4a')); else L2.column(mb, dmb, x, gy(x, z), z, 0.7, 1.5 + R(t, 93) * 3, stone, true, R, t); }
    L2.tufts(dmb, I, 110, R, 440, C('#7a9a58'), (x, z) => Math.hypot(x - tx, z - tz) > RO + 1);
    // a broken stone bridge alongside the rope one to the temple, from when the tower guarded it
    { const toT = Q.ends.find(e => e.to === 1); if (toT) { const ux = toT.e[0] - I.x, uz = toT.e[2] - I.z, l = Math.hypot(ux, uz), side = [-uz / l * 13, ux / l * 13], e = rimAt(Q.rimD, I.x, I.z, Math.atan2(uz + side[1], ux + side[0])); if (clear(Q, e[0] - ux / l * 6, e[2] - uz / l * 6, 1)) L2.broken(mb, dmb, [e[0] - ux / l * 6, e[1] + 0.4, e[2] - uz / l * 6], ux / l, uz / l, 34, stone2, R, 99, lor.chunks); Q.gaps.push([e[0], e[2], 7]); } } }
  // --- Fallen Gardens: an overgrown courtyard, a dry fountain cracked in two, a fallen arcade, a sundial ---
  { const Q = P[3], { I, mb, dmb, s } = Q, gy = (x, z) => L2.gy(I, x, z), cx = I.x, cz = I.z, cy = gy(cx, cz) + 0.12; Q.keep.push([cx, cz, 30]);
    mb.cyl(cx, cy - 0.9, cz, 26, 26, 0.9, 36, stone3); L2.paving(mb, dmb, cx, cy + 0.01, cz, 9, 26, [stone2, stone3, C('#c2baa4')], R, 13);
    for (let k = 0; k < 60; k++) { const a = R(k, 100) * 6.283, d = 9 + R(k, 101) * 17, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; dmb.ico(x, cy + 0.05, z, 0.3 + R(k, 102) * 0.5, 0, () => shadeC(moss, 0.8 + R(k, 103) * 0.3)); } // grass pushing through
    // the fountain: a round basin, cracked, its middle bowl fallen over, plants growing in it
    mb.cyl(cx, cy, cz, 7, 7, 0.9, 24, stone); dmb.cyl(cx, cy + 0.85, cz, 6.2, 6.2, 0.06, 24, shadeC(moss, 0.9)); for (let k = 0; k < 12; k++) dmb.ico(cx + (R(k, 110) - 0.5) * 9, cy + 1.1, cz + (R(k, 111) - 0.5) * 9, 0.4 + R(k, 112) * 0.5, 1, () => shadeC(C('#5f8f45'), 0.9 + R(k, 113) * 0.2));
    mb.cyl(cx, cy + 0.9, cz, 0.9, 0.8, 3, 10, stone); dmb.push([cx + 2.6, cy + 1.6, cz + 1.2], M4.rotZ(1.2)); dmb.lathe([[0.4, -0.3], [2.2, 0.3], [2.4, 0.6], [2, 0.7], [0.4, 0.4]], 16, stone, 0.1); dmb.pop();
    dmb.quad([cx - 7.05, cy + 0.91, cz - 0.1], [cx + 7.05, cy + 0.91, cz + 0.6], [cx + 7.05, cy + 0.92, cz + 0.75], [cx - 7.05, cy + 0.92, cz + 0.05], C('#3a3630')); // the crack
    // the arcade: a row of arches along one side, the far half fallen into a heap
    { const a = Math.atan2(-cz, -cx) + Math.PI, ax = cx + Math.cos(a) * 18, az = cz + Math.sin(a) * 18; mb.push([ax, cy, az], M4.rotY(-a + Math.PI / 2));
      for (let k = 0; k < 7; k++) { const x = -12 + k * 4, up = k < 4; L2.column(mb, dmb, x, 0, 0, 0.55, up ? 4.2 : 0.8 + R(k, 120) * 1.4, stone, !up, R, k + 120);
        if (up && k < 3) for (let q = 0; q < 8; q++) { const a0 = q / 8 * Math.PI, a1 = (q + 1) / 8 * Math.PI; mb.quad([x + 2 - Math.cos(a0) * 2, 5.2 + Math.sin(a0) * 1.6, -0.6], [x + 2 - Math.cos(a1) * 2, 5.2 + Math.sin(a1) * 1.6, -0.6], [x + 2 - Math.cos(a1) * 2, 5.2 + Math.sin(a1) * 1.6, 0.6], [x + 2 - Math.cos(a0) * 2, 5.2 + Math.sin(a0) * 1.6, 0.6], shadeC(stone, 0.85)); }
        if (!up) for (let b = 0; b < 3; b++) mb.box(x - 1 + R(b, k) * 2, 0, -1.5 + R(k, b) * 2, x + R(b, k) * 2, 0.7, -0.5 + R(k, b) * 2, shadeC(stone2, 0.9)); }
      mb.box(-12.6, 6.6, -0.6, -0.4, 7.2, 0.6, stone2); mb.pop(); }
    // a sundial on a short pillar
    { const sx = cx - 12, sz = cz + 10; mb.cyl(sx, cy, sz, 0.5, 0.45, 1.1, 10, stone); dmb.cyl(sx, cy + 1.1, sz, 0.9, 0.9, 0.12, 16, C('#b8a070')); dmb.tri2([sx, cy + 1.22, sz - 0.6], [sx, cy + 1.22, sz + 0.5], [sx, cy + 1.9, sz - 0.6], C('#8a7a50')); }
    // the old garden round the courtyard, gone wild
    for (let t = 0; t < 50; t++) { const a = R(t, 130) * 6.283, d = 30 + R(t, 131) * 52, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (!clear(Q, x, z, 3) || d > I.r * 0.88) continue; const y = gy(x, z);
      if (t % 5 === 0) L2.blossom(dmb, x, y, z, 1 + R(t, 132) * 0.3, R, t + 130); else if (t % 5 === 1) L2.flowers(dmb, I, x, z, 4, 26, ['#e8506a', '#f0c040', '#ffffff', '#b070d0'], R, 500 + t); else if (t % 5 === 2) L2.column(mb, dmb, x, y, z, 0.6, 1 + R(t, 133) * 2.5, stone, true, R, t); else L2.tree(dmb, x, y, z, 1 + R(t, 134) * 0.6, R, t + 140, C('#5f9a45')); }
    L2.tufts(dmb, I, 180, R, 450, C('#7a9a58'), (x, z) => Math.hypot(x - cx, z - cz) > 27);
    s.spots.push({ kind: 'village', name: 'Fallen Gardens', p: [cx + 9, cy + 1.5, cz] }); Q.signAt = [0, 9, 0]; }
}

// ---------- the moving things: wind cups, the vane, fire, koi, mist, lightning, sky lanterns, the sky stone, floating chunks ----------
const Lor2 = { M: null, gl: null };
function lorExtra(game, G, vis, t, M0, h) {
  const lor = game.lor, gl = game.gfx;
  if (Lor2.gl !== gl) { Lor2.gl = gl; const M = Lor2.M = {}, C = hex;
    { const mb = new MeshBuilder(); mb.cyl(0, 0, 0, 0.12, 0.12, 0.3, 8, C('#c8ccd0')); for (let k = 0; k < 3; k++) { const a = k / 3 * 6.283; mb.push([0, 0.15, 0], M4.rotY(a)); mb.box(0, -0.03, -0.03, 1.0, 0.03, 0.03, C('#c8ccd0')); mb.sph([1.05, 0, 0.12], 0.2, 8, C('#d8dcde'), 0.1); mb.pop(); } M.cups = mb.build(gl); }
    { const mb = new MeshBuilder(); mb.box(-1.4, -0.04, -0.04, 1.2, 0.04, 0.04, C('#2e3034')); mb.tri2([-1.4, 0, 0], [-1.9, 0.45, 0], [-1.9, -0.25, 0], C('#2e3034')); mb.cone(1.2, -0.12, 0, 0.12, 0.35, 6, C('#2e3034')); M.vane = mb.build(gl); }
    { const mb = new MeshBuilder(); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; mb.cone(Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25, 0.28, 1 + (k % 2) * 0.5, 6, glowC(C(k % 2 ? '#ffb040' : '#ff7a2a'))); } mb.cone(0, 0, 0, 0.32, 1.7, 6, glowC(C('#ffe08a'))); M.fire = mb.build(gl); }
    { const mb = new MeshBuilder(); mb.sph([0, 0, 0], [0.18, 0.08, 0.45], 8, C('#f08a3a'), 0.2); mb.tri2([0, 0, -0.4], [0.18, 0, -0.65], [-0.18, 0, -0.65], C('#f0a060')); M.koi = mb.build(gl);
      const m2 = new MeshBuilder(); m2.sph([0, 0, 0], [0.18, 0.08, 0.45], 8, C('#f4f0ea'), 0.2); m2.sph([0, 0.03, 0.12], [0.12, 0.06, 0.18], 6, C('#e05a2a'), 0); m2.tri2([0, 0, -0.4], [0.18, 0, -0.65], [-0.18, 0, -0.65], C('#f4f0ea')); M.koi2 = m2.build(gl); }
    { const mb = new MeshBuilder(); mb.ico(0, 0, 0, [1, 1.7, 1], 1, (nx, ny) => glowC(C(ny > 0.5 ? '#e8faff' : '#9ad8ff'))); M.crystal = mb.build(gl); }
    { const mb = new MeshBuilder(); mb.ico(0, 0, 0, [1.6, 1, 1.4], 1, (nx, ny) => shadeC(C(ny > 0.5 ? '#cfc8b4' : '#a8a08a'), 0.85 + ny * 0.1)); for (let k = 0; k < 3; k++) mb.tri2([-0.8 + k * 0.6, 0.6, 0.9], [-0.5 + k * 0.6, 0.6, 0.9], [-0.65 + k * 0.6, -0.8 - k * 0.3, 1.0], C('#5f8a44')); M.chunk = mb.build(gl); }
    // a sky lantern: a paper bag glowing from the flame at its mouth
    M.sky = (lor.lanternCols || [C('#ffb860')]).map(c => { const mb = new MeshBuilder(); mb.cyl(0, 0, 0, 0.32, 0.42, 0.9, 8, glowC(c)); mb.cone(0, 0.9, 0, 0.42, 0.12, 8, glowC(shadeC(c, 1.05))); mb.sph([0, 0.12, 0], 0.08, 6, glowC(C('#fff4c0')), 0); return mb.build(gl); });
    // lightning bolts: a few ready-made shapes, from the cloud base down to the spire's tip
    M.bolts = []; for (let v = 0; v < 4; v++) { const mb = new MeshBuilder(), col = glowC(C('#eef4ff')); let rs = v * 9301 + 49297; const rnd = () => (rs = (rs * 233280 + 49297) % 2147483647) / 2147483647;
      const bolt = (p0, p1, n, w, depth) => { let prev = p0; for (let k = 1; k <= n; k++) { const tt = k / n, j = (p0[1] - p1[1]) / n * 0.6; const cur = k === n ? p1 : [p0[0] + (p1[0] - p0[0]) * tt + (rnd() - 0.5) * j * 2, p0[1] + (p1[1] - p0[1]) * tt, p0[2] + (p1[2] - p0[2]) * tt + (rnd() - 0.5) * j * 2]; mb.caps(prev, cur, w, w, 4, col); if (depth < 1 && rnd() < 0.25 && k < n - 2) { const L = (p0[1] - p1[1]) * 0.22; bolt(cur, [cur[0] + (rnd() - 0.5) * L, cur[1] - L, cur[2] + (rnd() - 0.5) * L], 5, w * 0.5, depth + 1); } prev = cur; } };
      bolt([(rnd() - 0.5) * 0.5, 1, (rnd() - 0.5) * 0.5], [0, 0, 0], 18, 0.012, 0); M.bolts.push(mb.build(gl)); } }
  const M = Lor2.M;
  // the plain trees and tufts; inside the detailed world's circles the detailed ones show instead
  if (lor.decoT) { const zt = window.Detail && Detail.zones && Detail.zones(); G.mat(1, 0.2, 0.1); G.fog(Math.min((G.S && G.S.fogD) || 1, 1 / 1400));
    if (zt && G.zoneHide) G.zoneHide(zt[0]); G.draw(lor.decoT); if (zt && G.zoneHide) G.zoneHide(zt[1]); G.draw(lor.decoG); if (G.zoneHide) G.zoneHide(null); G.fog(); G.mat(0, 0, 0); }
  // wind cups and the vane at the weather station, the hut's fire, the koi
  for (const sp of lor.spin) { const p = sp.p; if (!vis(p[0], p[2], 400, 6)) continue;
    if (sp.kind === 'cups') G.draw(M.cups, M4.model(p, M4.rotY(t * sp.sp), 1));
    else if (sp.kind === 'vane') G.draw(M.vane, M4.model(p, M4.rotY(Math.PI + Math.sin(t * 0.7) * 0.25 + Math.sin(t * 2.3) * 0.06), 1));
    else if (sp.kind === 'fire') G.draw(M.fire, M4.model(p, M4.rotY(t * 3), [1 + Math.sin(t * 13) * 0.08, 0.9 + Math.sin(t * 9.7) * 0.15, 1 + Math.cos(t * 11) * 0.08]), 1, null, 1);
    else if (sp.kind === 'koi') { const a = t * (0.25 + sp.r * 0.02) + sp.ph, q = [p[0] + Math.cos(a) * sp.r, p[1] - 0.02, p[2] + Math.sin(a) * sp.r * 0.8]; G.draw(sp.c ? M.koi2 : M.koi, M4.model(q, M4.rotY(-a + Math.sin(t * 4 + sp.ph) * 0.15), 1)); } }
  // mist drifting below the islands
  for (const m of lor.mist) { const p = m.p; if (!vis(p[0], p[2], 1600, m.s * 2)) continue; G.draw(M0.puff, M4.model([p[0] + Math.sin(t * 0.05 + m.ph) * 12, p[1] + Math.sin(t * 0.2 + m.ph) * 1.5, p[2] + Math.cos(t * 0.04 + m.ph) * 10], M4.rotY(m.ph + t * 0.01), [m.s * 1.5, m.s * 0.45, m.s * 1.5]), 0.22 + 0.06 * Math.sin(t * 0.3 + m.ph)); }
  // broken pieces of old bridges, hanging in the air and turning slowly
  for (const c of lor.chunks) { const p = c.p; if (!vis(p[0], p[2], 900, 4)) continue; G.draw(M.chunk, M4.model([p[0], p[1] + Math.sin(t * 0.5 + c.ph) * 0.6, p[2]], M4.mul3(M4.rotY(c.ph + t * c.spin), M4.rotX(Math.sin(t * 0.3 + c.ph) * 0.15)), c.s)); }
  // the sky stone over the temple altar
  if (lor.crystal && vis(lor.crystal.p[0], lor.crystal.p[2], 1200, 4)) { const p = lor.crystal.p; G.draw(M.crystal, M4.model([p[0], p[1] + Math.sin(t * 0.8) * 0.4, p[2]], M4.mul3(M4.rotY(t * 0.35), M4.rotX(0.15)), 1), 1, null, 1); }
  // sky lanterns: from the launch terrace (rising up off it) and all round the region (drifting, wrapping round)
  if (M.sky.length) {
    for (const L of lor.lanterns) { const age = ((t * 0.02 * L.sp + L.ph) % 1), y = L.y + age * 200, p = [L.x + Math.sin(age * 9 + L.ph * 6) * 4 + age * 30, y, L.z + Math.cos(age * 7 + L.ph * 6) * 4]; if (!vis(p[0], p[2], 2000, 3)) continue; G.draw(M.sky[L.c % M.sky.length], M4.model(p, M4.rotZ(Math.sin(t + L.ph * 6) * 0.08), 1.7), Math.min(1, (1 - age) * 3), null, 1); }
    for (const L of lor.sky) { const y = L.y0 + ((t * 0.9 + L.ph * 400) % 400), p = [L.x + Math.sin(t * 0.05 + L.ph * 6) * 20, y, L.z + Math.cos(t * 0.04 + L.ph * 6) * 20]; if (!vis(p[0], p[2], 2600, 3)) continue; G.draw(M.sky[L.c % M.sky.length], M4.model(p, null, 2.4), Math.min(1, (400 - (y - L.y0)) / 60, (y - L.y0) / 30 + 0.05), null, 1); } }
  // lightning on the Thunder Spire: every few seconds a bolt from the clouds to its tip, a flash, then the thunder
  const S = lor.spire; if (S) {
    if (t > S.next) { S.next = t + 3 + Math.random() * 6; S.at = t; S.v = Math.floor(Math.random() * M.bolts.length);
      const me = game.cam.target, d = Math.hypot(me[0] - S.tip[0], me[2] - S.tip[2]); if (d < 1500) { game.flash = Math.max(game.flash || 0, Math.max(0.25, 1 - d / 1500)); if (h && h.Sound) setTimeout(() => h.Sound.play('thunder'), Math.min(4.5, d / 343) * 1000 + 80); } }
    if (S.at != null && t - S.at < 0.45 && vis(S.tip[0], S.tip[2], 3000, 60)) { const k = t - S.at, on = k < 0.08 || (k > 0.14 && k < 0.22) || (k > 0.3 && k < 0.36); if (on) G.draw(M.bolts[S.v], M4.model(S.tip, null, S.cloud - S.tip[1]), 1, null, 1); }
  }
}
