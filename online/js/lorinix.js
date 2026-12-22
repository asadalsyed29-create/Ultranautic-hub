// Planet Lorinix (beta): no ground, only islands floating over a sea of cloud. Part 1 is the Floating Plaza region:
// the huge plaza island in the middle, the Home Islands (houses, windmills, waterfalls off the edges) to the east,
// and the Floating Rocks (huge snowy chunks climbing up) to the west. The Storm Band stand on the plaza with quests.
// Also Tobin, the balloon merchant: his hot air balloon is tied up by the main plaza in Berekor and at the Floating Plaza. He sells the pass.

_lands.lorinix = []; // no random landmarks: Lorinix is laid out by hand (LOR in js/worlds.js)

// ---------- building the islands (called from buildRegionLandmarks) ----------
function lorS(key, x, z, rad) { return { key, items: [], lights: [], triggers: [], label: null, x, z, far: 7000, rad, signs: [], spots: [] }; }
// how high the top of a floatIsle is at a share q of its radius (its top is a low dome)
const lorTopY = (top, q) => top + (q < 0.35 ? 0.4 - q / 0.35 * 0.1 : q < 0.7 ? 0.3 - (q - 0.35) / 0.35 * 0.15 : 0.15 - Math.min(1, (q - 0.7) / 0.27) * 0.15);
// a low stone wall along an island's rim (so you don't just roll off), with gaps where bridges leave
function lorWall(mb, rim, cx, cz, col, gaps) {
  const n = rim.length, P = rim.map(p => [cx + (p[0] - cx) * 0.965, p[1], cz + (p[2] - cz) * 0.965]);
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % n], mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2;
    if (gaps && gaps.some(g => Math.hypot(g[0] - mx, g[1] - mz) < (g[2] || 9))) continue;
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]), ang = Math.atan2(b[2] - a[2], b[0] - a[0]), y = Math.min(a[1], b[1]) - 0.25;
    mb.push([mx, y, mz], M4.rotY(-ang));
    mb.box(-L / 2 - 0.3, 0, -0.32, L / 2 + 0.3, 0.45, 0.32, shadeC(col, 0.86));
    const np = Math.max(1, Math.round(L / 2.6)); for (let k = 0; k <= np; k++) { const x = -L / 2 + L * k / np; mb.box(x - 0.2, 0.45, -0.2, x + 0.2, 1.05, 0.2, shadeC(col, 0.95 + (k % 2) * 0.05)); }
    mb.box(-L / 2 - 0.3, 1.05, -0.28, L / 2 + 0.3, 1.25, 0.28, col);
    mb.pop();
  }
}
// a huge chunk of snowy rock: an angular top under snow with a raised snow lip round the edge, then a jagged rock root
function lorRock(mb, dmb, x, z, top, r, sd, R) {
  const M = 16, snow = hex('#f2f5fa'), snow2 = hex('#dfe7f2'), rock = hex('#8a94a6'), rock2 = hex('#6f7a8e'), f = [];
  for (let i = 0; i < M; i++) f.push(0.8 + 0.32 * R(i, sd));
  const rings = [[0, 0.3], [0.5, 0.15], [0.84, 0], [0.92, 0.95], [1.0, 0.2], [1.03, -1.4], [0.97, -r * 0.22], [0.82, -r * 0.5], [0.58, -r * 0.85], [0.32, -r * 1.15], [0.14, -r * 1.35]];
  const V = rings.map(([q, dy], j) => { const row = []; for (let i = 0; i < M; i++) { const a = (i + (R(i, sd + 1) - 0.5) * 0.3) / M * 6.283, jag = j > 5 ? 1 + (R(i * 5 + j, sd + 2) - 0.5) * 0.35 : 1, o = f[i] * q * r * jag, yy = top + dy + (j > 5 ? (R(i + j * 17, sd + 3) - 0.5) * r * 0.16 : 0); row.push([x + Math.cos(a) * o, yy, z + Math.sin(a) * o]); } return row; });
  for (let j = 0; j + 1 < V.length; j++) for (let i = 0; i < M; i++) {
    const a = V[j][i], b = V[j][(i + 1) % M], c = V[j + 1][(i + 1) % M], d = V[j + 1][i], hz = Math.hypot(d[0] - a[0], d[2] - a[2]) + 0.01, slope = (a[1] - d[1]) / hz;
    let col;
    if (j < 5) col = shadeC(j === 3 ? snow2 : snow, 0.95 + R(i, j + sd) * 0.06);
    else if (slope < 0.9 && R(i * 3 + j, sd + 4) < 0.7) col = shadeC(snow2, 0.88 + R(i, j) * 0.1); // snow sitting on ledges
    else { const c0 = R(i * 7 + j, sd + 5) < 0.35 ? rock2 : rock; col = (k => [k[0], k[1], k[2], 0.991])(shadeC(c0, 0.82 + R(i + j * 9, sd + 6) * 0.2)); }
    if (j === 0) mb.tri(a, c, d, col); else mb.quad(a, b, c, d, col);
  }
  const L = V[V.length - 1], tip = [x + (R(sd, 7) - 0.5) * r * 0.2, top - r * 1.55, z + (R(sd, 8) - 0.5) * r * 0.2];
  for (let i = 0; i < M; i++) mb.tri(L[i], L[(i + 1) % M], tip, (k => [k[0], k[1], k[2], 0.991])(shadeC(rock2, 0.8)));
  // icicles hanging under the snow lip
  for (let i = 0; i < M; i += 1) if (R(i, sd + 9) < 0.6) { const p = V[5][i], len = 1 + R(i, sd + 10) * 3.5; dmb.cyl(p[0] + (x - p[0]) * 0.02, p[1] - len + 0.4, p[2] + (z - p[2]) * 0.02, 0, 0.25, len, 5, hex('#d8ecfa')); }
  // a few small broken-off rocks drifting round it
  for (let k = 0; k < 3; k++) { const a = R(k, sd + 11) * 6.28, d = r * (1.3 + R(k, sd + 12) * 0.5); dmb.ico(x + Math.cos(a) * d, top - r * (0.2 + R(k, sd + 13) * 0.6), z + Math.sin(a) * d, r * (0.05 + R(k, sd + 14) * 0.07), 0, (nx, ny) => ny > 0.4 ? snow : shadeC(rock, 0.85 + R(k, 3) * 0.15)); }
  return V[4];
}
// a snowy pine, a cottage, a windmill
function lorPine(dmb, x, y, z, s, R, k) { dmb.cyl(x, y - 0.3, z, 0.3 * s, 0.22 * s, 2 * s, 6, hex('#4a3626')); for (let q = 0; q < 3; q++) { const r = (2.3 - q * 0.62) * s, yy = y + (1.4 + q * 1.4) * s; dmb.cone(x, yy, z, r, 2.4 * s, 8, shadeC(hex('#2f5a3e'), 0.85 + R(k, q) * 0.12)); dmb.cone(x, yy + 1.0 * s, z, r * 0.62, 1.2 * s, 8, hex('#eef3f8')); } }
function lorHouse(mb, dmb, x, y, z, yaw, k, R) {
  const W = 3 + R(k, 1) * 1.6, D = 2.6 + R(k, 2) * 1.1, H = 3.2 + R(k, 3) * 1.2, wall = hex(['#efe6d6', '#e6dcc6', '#dfe4e8', '#e8d6c0', '#d4c8b4'][k % 5]), roof = hex(['#a24a32', '#5a5e6a', '#8a5a34', '#b0603a', '#4a5a6a'][(k * 3) % 5]);
  const wood = hex('#5a3e2a'), glass = glowC(hex('#ffe0a0'));
  mb.push([x, y, z], M4.rotY(yaw)); dmb.push([x, y, z], M4.rotY(yaw));
  mb.box(-W - 0.15, -0.6, -D - 0.15, W + 0.15, 0.15, D + 0.15, hex('#8a8476')); // stone footing
  mb.box(-W, 0.15, -D, W, H, D, wall);
  for (const sx of [-W, W - 0.3]) mb.box(sx, 0.15, -D, sx + 0.3, H, -D + 0.3, wood), mb.box(sx, 0.15, D - 0.3, sx + 0.3, H, D, wood); // corner beams
  const ov = 0.55, rh = 1.6 + W * 0.35;
  // the gable roof: two slopes, the gable ends filled in
  mb.quad([-W - ov, H - 0.1, D + ov], [W + ov, H - 0.1, D + ov], [W + ov, H + rh, 0], [-W - ov, H + rh, 0], roof);
  mb.quad([W + ov, H - 0.1, -D - ov], [-W - ov, H - 0.1, -D - ov], [-W - ov, H + rh, 0], [W + ov, H + rh, 0], shadeC(roof, 0.82));
  for (const sx of [-W, W]) { const s = sx > 0 ? 1 : -1; mb.tri([sx, H, D * s], [sx, H, -D * s], [sx, H + rh - 0.1, 0], shadeC(wall, 0.92)); mb.tri([sx, H, -D * s], [sx, H, D * s], [sx, H + rh - 0.1, 0], shadeC(wall, 0.92), true); }
  for (let q = 1; q < 5; q++) { const t = q / 5; dmb.box(-W - ov, H - 0.1 + rh * t - 0.04, D + ov - (D + ov) * t, W + ov, H - 0.1 + rh * t + 0.06, D + ov - (D + ov) * t + 0.12, shadeC(roof, 0.7)); }
  mb.box(W * 0.35, H + rh * 0.3, -0.5, W * 0.35 + 0.8, H + rh + 0.6, 0.3, hex('#7a6e62')); // chimney
  // door and windows on the front (+z), flower boxes under the windows
  dmb.box(-0.6, 0.15, D, 0.6, 2.2, D + 0.08, wood); dmb.box(-0.75, 2.2, D, 0.75, 2.4, D + 0.12, shadeC(wood, 0.8));
  for (const sx of [-W * 0.6, W * 0.6]) { dmb.box(sx - 0.55, 1.4, D, sx + 0.55, 2.4, D + 0.06, glass); dmb.box(sx - 0.65, 1.3, D, sx + 0.65, 1.4, D + 0.14, wood); dmb.box(sx - 0.6, 1.0, D + 0.05, sx + 0.6, 1.3, D + 0.4, shadeC(wood, 0.9)); for (let f = 0; f < 4; f++) dmb.ico(sx - 0.45 + f * 0.3, 1.4, D + 0.25, 0.17, 0, () => hex(['#e8506a', '#f0c040', '#ffffff', '#b070d0'][(f + k) % 4])); }
  for (const sz of [-D * 0.4, D * 0.4]) for (const sx of [-W, W]) dmb.box(sx - 0.05 * Math.sign(sx), 1.4, sz - 0.45, sx + 0.05 * Math.sign(sx), 2.3, sz + 0.45, glass);
  mb.pop(); dmb.pop();
}
const LOR_SAILS = 6.8; // how long a windmill sail is
function lorMill(mb, dmb, x, y, z, yaw, k, R) {
  const stone = hex(['#d8d0c0', '#c8bca8', '#e0d8c8', '#cfc4b0'][k % 4]), wood = hex('#5a3e2a');
  mb.cyl(x, y - 0.6, z, 4.6, 3.1, 13.6, 8, stone); // the tower
  for (let b = 0; b < 3; b++) dmb.cyl(x, y + 2.5 + b * 4, z, 4.55 - b * 0.46 - 0.2, 4.45 - b * 0.46 - 0.2, 0.3, 8, shadeC(stone, 0.8), false);
  mb.cyl(x, y + 13, z, 3.6, 3.6, 0.6, 10, wood); dmb.cone(x, y + 13.6, z, 3.9, 4.4, 10, hex('#6a4a34')); // cap
  const fx = Math.sin(yaw), fz = Math.cos(yaw); // faces this way (door and sails)
  dmb.push([x + fx * 4.35, y, z + fz * 4.35], M4.rotY(yaw)); dmb.box(-0.8, 0, -0.1, 0.8, 2.6, 0.12, wood); dmb.box(-0.95, 2.6, -0.1, 0.95, 2.8, 0.2, shadeC(wood, 0.8)); dmb.pop();
  for (const up of [6.5, 10]) dmb.push([x + fx * (4.4 - up * 0.1), y + up, z + fz * (4.4 - up * 0.1)], M4.rotY(yaw)), dmb.box(-0.4, 0, -0.06, 0.4, 0.9, 0.08, glowC(hex('#ffe0a0'))), dmb.pop();
  mb.cyl(x + fx * 3.2, y + 12.2, z + fz * 3.2, 0.5, 0.5, 0.8, 8, wood);
  return { hub: [x + fx * 4.0, y + 12.6, z + fz * 4.0], yaw, door: [x + fx * 5.6, y + 0.6, z + fz * 5.6], spin: 0.5 + R(k, 9) * 0.35 };
}
// a waterfall pouring off an island's edge: see-through falling water that fades as it drops into the clouds
function lorFall(cl, dmb, p, ux, uz, w, k, R) {
  const N = 22, Hd = 150 + R(k, 1) * 50, px = -uz, pz = ux, out = [];
  for (let s = 0; s <= N; s++) { const t = s / N, o = 0.6 + Math.sqrt(t) * 7, y = p[1] - t * Hd; out.push([p[0] + ux * o, y, p[2] + uz * o, w * (1 + t * 0.7)]); }
  for (let st = 0; st < 5; st++) { const sh = (st - 2) / 5.5, ww = 0.3;
    for (let s = 0; s < N; s++) { const a = out[s], b = out[s + 1], al = (0.46 - s / N * 0.36) * (0.8 + (st % 2) * 0.2), col = [0.86 + (st % 3) * 0.05, 0.94, 1, Math.max(0.04, al)];
      const A0 = [a[0] + px * a[3] * (sh - ww / 2), a[1], a[2] + pz * a[3] * (sh - ww / 2)], A1 = [a[0] + px * a[3] * (sh + ww / 2), a[1], a[2] + pz * a[3] * (sh + ww / 2)], B0 = [b[0] + px * b[3] * (sh - ww / 2), b[1], b[2] + pz * b[3] * (sh - ww / 2)], B1 = [b[0] + px * b[3] * (sh + ww / 2), b[1], b[2] + pz * b[3] * (sh + ww / 2)];
      cl.quad(A0, A1, B1, B0, col, true); cl.quad(A0, B0, B1, A1, col, true); } }
  dmb.ico(p[0] + ux * 0.8, p[1] - 0.2, p[2] + uz * 0.8, w * 0.6, 1, () => hex('#f4fbff')); // foam where it tips over
  return { p, ux, uz, w, H: Hd };
}
// the stream from a pond to the edge
function lorStream(dmb, a, b, w, gy) { const n = 10; for (let s = 0; s < n; s++) { const t0 = s / n, t1 = (s + 1) / n, P = t => [a[0] + (b[0] - a[0]) * t, gy(t), a[2] + (b[2] - a[2]) * t], d = Math.hypot(b[0] - a[0], b[2] - a[2]), px = -(b[2] - a[2]) / d * w, pz = (b[0] - a[0]) / d * w, p0 = P(t0), p1 = P(t1);
  dmb.quad([p0[0] - px, p0[1], p0[2] - pz], [p0[0] + px, p0[1], p0[2] + pz], [p1[0] + px, p1[1], p1[2] + pz], [p1[0] - px, p1[1], p1[2] - pz], [0.5, 0.75, 0.9, 1], true); dmb.quad([p0[0] - px, p0[1], p0[2] - pz], [p1[0] - px, p1[1], p1[2] - pz], [p1[0] + px, p1[1], p1[2] + pz], [p0[0] + px, p0[1], p0[2] + pz], [0.5, 0.75, 0.9, 1], true); } }
// a bridge between two islands: planks, posts and rails both sides (it sags a little in the middle)
function lorBridge(mb, dmb, a, b, w, k) {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.ceil(L / 0.9), ux = (b[0] - a[0]) / L, uz = (b[2] - a[2]) / L, px = -uz, pz = ux, wood = hex('#7a5638'), wood2 = hex('#6a4a30'), rope = hex('#b8a27a');
  const P = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * Math.min(2, L * 0.03), a[2] + (b[2] - a[2]) * t];
  for (let s = 0; s < n; s++) { const p0 = P(s / n), p1 = P((s + 0.86) / n), c = s % 3 === 1 ? wood2 : shadeC(wood, 0.92 + (s * 7 % 5) * 0.03);
    mb.quad([p0[0] - px * w, p0[1], p0[2] - pz * w], [p0[0] + px * w, p0[1], p0[2] + pz * w], [p1[0] + px * w, p1[1], p1[2] + pz * w], [p1[0] - px * w, p1[1], p1[2] - pz * w], c); // facing up, so you see the planks from above
    const p2 = P((s + 1) / n); mb.quad([p1[0] - px * w, p1[1] - 0.05, p1[2] - pz * w], [p2[0] - px * w, p2[1] - 0.05, p2[2] - pz * w], [p2[0] + px * w, p2[1] - 0.05, p2[2] + pz * w], [p1[0] + px * w, p1[1] - 0.05, p1[2] + pz * w], shadeC(wood2, 0.6)); }
  // under-beams
  for (const sd of [-1, 1]) for (let s = 0; s < 8; s++) { const p0 = P(s / 8), p1 = P((s + 1) / 8); MB.tube(dmb, [[p0[0] + px * w * sd * 0.8, p0[1] - 0.2, p0[2] + pz * w * sd * 0.8], [p1[0] + px * w * sd * 0.8, p1[1] - 0.2, p1[2] + pz * w * sd * 0.8]], () => 0.16, 4, wood2); }
  // posts and rails (solid, so a ball can't roll off)
  const np = Math.max(2, Math.round(L / 2.4));
  for (const sd of [-1, 1]) { for (let s = 0; s <= np; s++) { const p = P(s / np), q = [p[0] + px * (w - 0.15) * sd, p[1], p[2] + pz * (w - 0.15) * sd]; mb.box(q[0] - 0.14, q[1] - 0.3, q[2] - 0.14, q[0] + 0.14, q[1] + 1.25, q[2] + 0.14, wood2); }
    for (let s = 0; s < np; s++) { const p0 = P(s / np), p1 = P((s + 1) / np), o = (w - 0.15) * sd;
      for (const hh of [0.55, 1.15]) { const A = [p0[0] + px * o, p0[1] + hh, p0[2] + pz * o], B = [p1[0] + px * o, p1[1] + hh, p1[2] + pz * o]; mb.quad([A[0] - px * 0.1, A[1] - 0.08, A[2] - pz * 0.1], [B[0] - px * 0.1, B[1] - 0.08, B[2] - pz * 0.1], [B[0] - px * 0.1, B[1] + 0.08, B[2] - pz * 0.1], [A[0] - px * 0.1, A[1] + 0.08, A[2] - pz * 0.1], rope); mb.quad([A[0] + px * 0.1, A[1] - 0.08, A[2] + pz * 0.1], [A[0] + px * 0.1, A[1] + 0.08, A[2] + pz * 0.1], [B[0] + px * 0.1, B[1] + 0.08, B[2] + pz * 0.1], [B[0] + px * 0.1, B[1] - 0.08, B[2] + pz * 0.1], rope); mb.quad([A[0] - px * 0.1, A[1] + 0.08, A[2] - pz * 0.1], [B[0] - px * 0.1, B[1] + 0.08, B[2] - pz * 0.1], [B[0] + px * 0.1, B[1] + 0.08, B[2] + pz * 0.1], [A[0] + px * 0.1, A[1] + 0.08, A[2] + pz * 0.1], shadeC(rope, 1.05)); } } }
}

// the rim point of an isle nearest a direction
function rimAt(rim, cx, cz, a) { let e = rim[0], bd = 9; for (const q of rim) { const d = Math.abs(((Math.atan2(q[2] - cz, q[0] - cx) - a) % 6.2832 + 9.4248) % 6.2832 - 3.1416); if (d < bd) { bd = d; e = q; } } return e; }
// where a bridge leaves an isle: a point a little way in, and the edge itself (rocks have a snowy lip to clear)
function isleEnds(rim, cx, cz, a, top, rock) {
  const e = rimAt(rim, cx, cz, a), dx = e[0] - cx, dz = e[2] - cz;
  if (rock) return [[cx + dx * 0.8, top + 0.25, cz + dz * 0.8], [cx + dx * 1.02, top + 1.15, cz + dz * 1.02]];
  return [[cx + dx * 0.88, lorTopY(top, 0.85) + 0.3, cz + dz * 0.88], [e[0], e[1] + 0.3, e[2]]];
}
// a whole crossing: in from one isle's edge, across, and down onto the other
function isleBridge(mb, dmb, A, B, w) { lorBridge(mb, dmb, A[0], A[1], w, 0); lorBridge(mb, dmb, A[1], B[1], w, 1); lorBridge(mb, dmb, B[1], B[0], w, 2); }

function buildLorinix(gl, st, T, game) {
  const out = [], R = (a, b) => T.N.hash(a, b, 4100), C = hex, lor = game.lor = { band: [], mills: [], falls: [], spots: { lorHail: [], lorSpark: [], lorDigit: [], lorMill: [], lorTop: [] } };
  const P = LOR.plaza, H0 = LOR.home[0], K = LOR.rocks, ends = {};
  // ======== the Floating Plaza ========
  {
    const mb = new MeshBuilder().collect(), dmb = new MeshBuilder(), cl = new MeshBuilder(), s = lorS('L:lor-plaza', P.x, P.z, P.r + 80), Hp = landHelpers(mb, dmb, s, '#9fffd0'), top = P.top, y0 = top + 0.5;
    const rim = floatIsle(mb, dmb, P.x, P.z, top, P.r, 0, 9001, R, C('#7fae58'), C('#9a8e7e'));
    const aHome = Math.atan2(H0.z - P.z, H0.x - P.x), aRock = Math.atan2(K[0].z - P.z, K[0].x - P.x);
    ends.plazaHome = isleEnds(rim, P.x, P.z, aHome, top); ends.plazaRock = isleEnds(rim, P.x, P.z, aRock, top);
    const eTob = rimAt(rim, P.x, P.z, -Math.PI / 2);
    lorWall(mb, rim, P.x, P.z, C('#d8d0c0'), [[ends.plazaHome[1][0], ends.plazaHome[1][2], 9], [ends.plazaRock[1][0], ends.plazaRock[1][2], 9], [eTob[0], eTob[2], 7]]);
    // the paving: rings of stone slabs out to 110 m, a kerb, and a star of darker stone in the middle where you arrive
    const stone = C('#d9d2c2'), stone2 = C('#cbc2ae'), stone3 = C('#e4ddcf');
    for (let r0 = 6, ri = 0; r0 < 110; r0 += 4, ri++) { const r1 = r0 + 4, n = Math.round(6.283 * r0 / 4.2), off = R(ri, 1) * 6.28;
      for (let k = 0; k < n; k++) { const a0 = off + k / n * 6.283, a1 = off + (k + 1) / n * 6.283, c = shadeC([stone, stone2, stone3][(k + ri) % 3], 0.94 + R(k, ri) * 0.08);
        mb.quad([Math.cos(a1) * r0, y0, Math.sin(a1) * r0], [Math.cos(a1) * r1, y0, Math.sin(a1) * r1], [Math.cos(a0) * r1, y0, Math.sin(a0) * r1], [Math.cos(a0) * r0, y0, Math.sin(a0) * r0], c);
        dmb.quad([Math.cos(a0) * r1, y0 + 0.01, Math.sin(a0) * r1], [Math.cos(a1) * r1, y0 + 0.01, Math.sin(a1) * r1], [Math.cos(a1) * r1 * 0.995, y0 + 0.01, Math.sin(a1) * r1 * 0.995], [Math.cos(a0) * r1 * 0.995, y0 + 0.01, Math.sin(a0) * r1 * 0.995], shadeC(c, 0.75)); } }
    for (let k = 0; k < 48; k++) { const a0 = k / 48 * 6.283, a1 = (k + 1) / 48 * 6.283; mb.quad([Math.cos(a1) * 110, y0, Math.sin(a1) * 110], [Math.cos(a1) * 113, top + 0.22, Math.sin(a1) * 113], [Math.cos(a0) * 113, top + 0.22, Math.sin(a0) * 113], [Math.cos(a0) * 110, y0, Math.sin(a0) * 110], shadeC(stone2, 0.9)); }
    for (let k = 0; k < 6; k++) { const a0 = k / 6 * 6.283, a1 = (k + 1) / 6 * 6.283; mb.tri([0, y0, 0], [Math.cos(a1) * 6, y0, Math.sin(a1) * 6], [Math.cos(a0) * 6, y0, Math.sin(a0) * 6], stone3); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283, L = k % 2 ? 4.2 : 5.8, c = k % 2 ? C('#8a8070') : C('#5a5e6a'); dmb.tri([0, y0 + 0.02, 0], [Math.cos(a) * L, y0 + 0.02, Math.sin(a) * L], [Math.cos(a + 0.38) * 1.2, y0 + 0.02, Math.sin(a + 0.38) * 1.2], c); dmb.tri([0, y0 + 0.02, 0], [Math.cos(a - 0.38) * 1.2, y0 + 0.02, Math.sin(a - 0.38) * 1.2], [Math.cos(a) * L, y0 + 0.02, Math.sin(a) * L], shadeC(c, 0.8)); }
    // the fountain, to the north of the middle
    { const fx = 0, fz = -48; mb.cyl(fx, y0, fz, 10.5, 10.2, 0.95, 32, C('#c8bea8')); dmb.cyl(fx, y0 + 0.97, fz, 9.4, 9.4, 0.02, 32, [0.42, 0.7, 0.86, 1], true); dmb.tor([fx, y0 + 0.95, fz], 9.9, 0.32, 32, 6, C('#d8d0c0'));
      mb.cyl(fx, y0 + 0.9, fz, 1.4, 1.1, 4.6, 12, C('#d8d0c0')); dmb.push([fx, y0 + 4.6, fz]); dmb.lathe([[0.9, -0.3], [3.4, 0.4], [3.6, 0.8], [3.2, 0.9], [0.8, 0.6]], 20, C('#d8d0c0'), 0.1); dmb.pop(); dmb.cyl(fx, y0 + 5.2, fz, 3.1, 3.1, 0.02, 20, [0.42, 0.7, 0.86, 1], true);
      mb.cyl(fx, y0 + 5.3, fz, 0.5, 0.4, 2.4, 8, C('#d8d0c0')); dmb.sph([fx, y0 + 8, fz], 0.6, 10, C('#e8b84a'), 0.1);
      for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283, A = [fx + Math.cos(a) * 3.2, y0 + 5.2, fz + Math.sin(a) * 3.2], B = [fx + Math.cos(a) * 7, y0 + 1.05, fz + Math.sin(a) * 7], M0 = [fx + Math.cos(a) * 5.4, y0 + 4.4, fz + Math.sin(a) * 5.4];
        const w = 0.22, px = -Math.sin(a) * w, pz = Math.cos(a) * w; for (const [u, v] of [[A, M0], [M0, B]]) { cl.quad([u[0] - px, u[1], u[2] - pz], [u[0] + px, u[1], u[2] + pz], [v[0] + px, v[1], v[2] + pz], [v[0] - px, v[1], v[2] - pz], [0.85, 0.94, 1, 0.3], true); cl.quad([u[0] - px, u[1], u[2] - pz], [v[0] - px, v[1], v[2] - pz], [v[0] + px, v[1], v[2] + pz], [u[0] + px, u[1], u[2] + pz], [0.85, 0.94, 1, 0.3], true); } }
      s.lights.push({ p: [fx, y0 + 6, fz], r: 30, c: [1, 0.92, 0.75] }); }
    // lamps and benches round the paving, trees and flower beds on the grass outside it
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283 + 0.26, x = Math.cos(a) * 100, z = Math.sin(a) * 100; mb.cyl(x, y0, z, 0.22, 0.16, 4.4, 8, C('#2e3036')); dmb.box(x - 0.45, y0 + 4.4, z - 0.45, x + 0.45, y0 + 5.3, z + 0.45, glowC(C('#ffe2a8'))); dmb.cone(x, y0 + 5.3, z, 0.7, 0.5, 4, C('#2e3036')); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + 0.6, x = Math.cos(a) * 84, z = Math.sin(a) * 84; mb.push([x, y0, z], M4.rotY(-a + Math.PI / 2)); mb.box(-1.6, 0.45, -0.35, 1.6, 0.6, 0.35, C('#8a6a48')); mb.box(-1.6, 0.6, 0.25, 1.6, 1.25, 0.38, C('#7a5a3c')); for (const sx of [-1.4, 1.4]) mb.box(sx - 0.1, 0, -0.3, sx + 0.1, 0.45, 0.3, C('#2e3036')); mb.pop(); }
    for (let t = 0; t < 46; t++) { const a = R(t, 3) * 6.283, d = 122 + R(t, 4) * 85, x = Math.cos(a) * d, z = Math.sin(a) * d, gy = lorTopY(top, d / P.r), sc = 1.3 + R(t, 5) * 1.3;
      if (Math.abs(Math.sin(a)) < 0.12 || Math.hypot(x - 0, z + 175) < 30) continue; // keep the way to the elevators and the balloon clear
      if (t % 3) { dmb.cyl(x, gy, z, 0.32 * sc, 0.24 * sc, 3.3 * sc, 6, C('#6a4a32')); for (let q = 0; q < 3; q++) { const b = q * 2.1 + t; dmb.ico(x + Math.cos(b) * 0.9 * sc, gy + (3.7 + R(q, t) * 0.8) * sc, z + Math.sin(b) * 0.9 * sc, (1.5 + R(t, q + 3) * 0.6) * sc, 1, () => shadeC(C('#5f8f45'), 0.75 + R(q, t + 7) * 0.2)); } }
      else for (let f = 0; f < 9; f++) dmb.ico(x + (R(f, t) - 0.5) * 5, gy + 0.25, z + (R(f, t + 1) - 0.5) * 5, 0.32, 0, () => C(['#e8506a', '#f0c040', '#ffffff', '#b070d0', '#ff8a4a'][(f + t) % 5])); }
    // the Storm Band, spread about the plaza, each hovering in its own spot
    const band = [['congestus', -2.45, 74, 4.6], ['supercell', -0.7, 96, 5.2], ['balllightning', 0.85, 36, 3.0], ['pistorm', 2.05, 82, 3.4], ['hailstorm', 2.95, 58, 5.2]];
    for (const [who, a, d, h] of band) { const x = Math.cos(a) * d, z = Math.sin(a) * d; lor.band.push({ who, p: [x, y0 + 2.4, z], h }); }
    // Tobin's balloon, tied up just off the north edge
    s.merchant = Object.assign(balloonSpot(mb, rim, P.x, P.z, -Math.PI / 2, C), { home: true });
    // a gangplank out to his basket, so you can roll right up to him
    { const m = s.merchant, ux = m.u[0], uz = m.u[1], e = m.e, A = [P.x + (e[0] - P.x) * 0.9, lorTopY(top, 0.87) + 0.3, P.z + (e[2] - P.z) * 0.9], B = [e[0], e[1] + 0.3, e[2]], Cc = [m.p[0] - ux * 1.7, m.p[1] - 0.1, m.p[2] - uz * 1.7];
      lorBridge(mb, dmb, A, B, 1.3, 0); lorBridge(mb, dmb, B, Cc, 1.3, 1); mb.box(Cc[0] - 1.3, Cc[1] - 0.2, Cc[2] - 1.3, Cc[0] + 1.3, Cc[1] + 0.05, Cc[2] + 1.3, C('#6a4a30')); }
    s.signs.push({ p: [0, y0 + 4, 12], t: 'Floating Plaza' });
    s.spots.push({ kind: 'plaza', name: 'Floating Plaza', p: [0, y0 + 1.5, 0] }, { kind: 'lift', name: 'Bridge to the Home Islands', p: ends.plazaHome[0] }, { kind: 'lift', name: 'Bridge to the Floating Rocks', p: ends.plazaRock[0] });
    s.mesh = mb.build(gl); s.deco = dmb.build(gl); s.clear = cl.build(gl); st.grid.add(mb.tris, s); out.push(s);
  }
  // ======== the Home Islands ========
  {
    const mb = new MeshBuilder().collect(), dmb = new MeshBuilder(), cl = new MeshBuilder(), Hm = LOR.home, cx = 760, cz = -40, s = lorS('L:lor-home', cx, cz, 320), Hp = landHelpers(mb, dmb, s, '#9fffd0');
    const grass = C('#86b45a'), rockC = C('#a09078'), rims = [], gaps = Hm.map(() => []), br = [];
    // bridges from the village isle to each windmill isle
    for (let k = 1; k < Hm.length; k++) { const a = Hm[0], b = Hm[k], d = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / d, uz = (b.z - a.z) / d;
      const A = [a.x + ux * a.r * 0.9, lorTopY(a.top, 0.9) + 0.3, a.z + uz * a.r * 0.9], B = [b.x - ux * b.r * 0.9, lorTopY(b.top, 0.9) + 0.3, b.z - uz * b.r * 0.9];
      br.push([A, B]); gaps[0].push([A[0], A[2], 10]); gaps[k].push([B[0], B[2], 10]); lorBridge(mb, dmb, A, B, 2.6, k); }
    Hm.forEach((I, k) => { rims.push(floatIsle(mb, dmb, I.x, I.z, I.top, I.r, [0, 1, 3, 0, 1][k], 9100 + k * 17, R, grass, rockC)); });
    ends.home = isleEnds(rims[0], H0.x, H0.z, Math.atan2(P.z - H0.z, P.x - H0.x), H0.top); gaps[0].push([ends.home[1][0], ends.home[1][2], 9]);
    Hm.forEach((I, k) => lorWall(mb, rims[k], I.x, I.z, C('#cfc4b0'), gaps[k]));
    const gy = (I, x, z) => lorTopY(I.top, Math.hypot(x - I.x, z - I.z) / I.r);
    // the village: a well in the middle, cottages round it, a pond whose stream pours off the edge
    const VD = [[3, -50, 30], [4, 30, -55], [1, -40, -45]]; // where Pi Storm's digit stones lie in the village (kept clear of houses)
    const V0 = Hm[0], free = (x, z, r) => !br.some(([A, B]) => { const vx = B[0] - A[0], vz = B[2] - A[2], t = Math.max(0, Math.min(1, ((x - A[0]) * vx + (z - A[2]) * vz) / (vx * vx + vz * vz))), qx = A[0] + vx * t, qz = A[2] + vz * t; return Math.hypot(x - qx, z - qz) < r + 3; }) && Math.hypot(x - V0.x, z - V0.z) > 14 && !VD.some(([, ox, oz]) => Math.hypot(x - V0.x - ox, z - V0.z - oz) < r + 6);
    { const wy = gy(V0, V0.x, V0.z); mb.cyl(V0.x, wy - 0.2, V0.z, 1.8, 1.8, 1.1, 14, C('#a8a090')); dmb.cyl(V0.x, wy + 0.85, V0.z, 1.4, 1.4, 0.02, 14, [0.25, 0.4, 0.5, 1], true); for (const sx of [-1.6, 1.6]) dmb.box(V0.x + sx - 0.12, wy + 0.8, V0.z - 0.12, V0.x + sx + 0.12, wy + 3.4, V0.z + 0.12, C('#5a3e2a')); dmb.quad([V0.x - 2.2, wy + 3, V0.z - 1.4], [V0.x - 2.2, wy + 3, V0.z + 1.4], [V0.x, wy + 4.1, V0.z + 1.4], [V0.x, wy + 4.1, V0.z - 1.4], C('#a24a32')); dmb.quad([V0.x + 2.2, wy + 3, V0.z + 1.4], [V0.x + 2.2, wy + 3, V0.z - 1.4], [V0.x, wy + 4.1, V0.z - 1.4], [V0.x, wy + 4.1, V0.z + 1.4], shadeC(C('#a24a32'), 0.8)); }
    const pond = [V0.x + 38, V0.z + 52]; { const py = gy(V0, pond[0], pond[1]); for (let k = 0; k < 16; k++) { const a0 = k / 16 * 6.283, a1 = (k + 1) / 16 * 6.283; dmb.tri([pond[0], py + 0.08, pond[1]], [pond[0] + Math.cos(a1) * 11, py + 0.08, pond[1] + Math.sin(a1) * 11], [pond[0] + Math.cos(a0) * 11, py + 0.08, pond[1] + Math.sin(a0) * 11], [0.42, 0.66, 0.82, 1], true); dmb.ico(pond[0] + Math.cos(a0) * 11.5, py + 0.1, pond[1] + Math.sin(a0) * 11.5, 0.7 + R(k, 30) * 0.5, 0, () => shadeC(C('#9a9486'), 0.85 + R(k, 31) * 0.2)); }
      for (let q = 0; q < 6; q++) dmb.cyl(pond[0] + (R(q, 32) - 0.5) * 14, py, pond[1] + (R(q, 33) - 0.5) * 14, 0.05, 0.03, 1.4, 3, C('#5a7a3a')); }
    let houses = 0;
    for (let t = 0; t < 60 && houses < 12; t++) { const a = R(t, 40) * 6.283, d = 26 + R(t, 41) * 62, x = V0.x + Math.cos(a) * d, z = V0.z + Math.sin(a) * d;
      if (!free(x, z, 8) || Math.hypot(x - pond[0], z - pond[1]) < 22) continue; const yaw = Math.atan2(V0.x - x, V0.z - z); lorHouse(mb, dmb, x, gy(V0, x, z), z, yaw, houses, R); houses++;
      // a picket fence and a little garden in front
      const fx = x + Math.sin(yaw) * 7, fz = z + Math.cos(yaw) * 7; for (let f = -3; f <= 3; f++) { const qx = fx + Math.cos(yaw) * f * 0.9, qz = fz - Math.sin(yaw) * f * 0.9; if (Math.abs(f) > 0) dmb.box(qx - 0.06, gy(V0, qx, qz), qz - 0.06, qx + 0.06, gy(V0, qx, qz) + 0.9, qz + 0.06, C('#efe6d6')); }
      if (t % 2) for (let f = 0; f < 6; f++) dmb.ico(x + Math.sin(yaw) * 5.6 + Math.cos(yaw) * (f - 2.5) * 0.8, gy(V0, x, z) + 0.3, z + Math.cos(yaw) * 5.6 - Math.sin(yaw) * (f - 2.5) * 0.8, 0.3, 0, () => C(['#e8506a', '#f0c040', '#ffffff'][f % 3])); }
    for (let t = 0; t < 22; t++) { const a = R(t, 50) * 6.283, d = 20 + R(t, 51) * 85, x = V0.x + Math.cos(a) * d, z = V0.z + Math.sin(a) * d; if (!free(x, z, 3) || Math.hypot(x - pond[0], z - pond[1]) < 14) continue; const sc = 1 + R(t, 52) * 1.2, y = gy(V0, x, z);
      dmb.cyl(x, y, z, 0.3 * sc, 0.22 * sc, 3 * sc, 6, C('#6a4a32')); for (let q = 0; q < 3; q++) { const b = q * 2.1 + t; dmb.ico(x + Math.cos(b) * 0.8 * sc, y + (3.4 + R(q, t) * 0.7) * sc, z + Math.sin(b) * 0.8 * sc, (1.4 + R(t, q + 3) * 0.5) * sc, 1, () => shadeC(C(t % 4 ? '#5f9a45' : '#c0d070'), 0.75 + R(q, t + 7) * 0.2)); } }
    // waterfalls: the pond's stream, plus springs that spill off the windmill isles
    { const ux0 = (pond[0] - V0.x), uz0 = (pond[1] - V0.z), l0 = Math.hypot(ux0, uz0), ux = ux0 / l0, uz = uz0 / l0, e = [V0.x + ux * V0.r * 0.99, 0, V0.z + uz * V0.r * 0.99];
      lorStream(dmb, [pond[0] + ux * 10, 0, pond[1] + uz * 10], e, 2.6, t => gy(V0, pond[0] + ux * 10 + (e[0] - pond[0] - ux * 10) * t, pond[1] + uz * 10 + (e[2] - pond[1] - uz * 10) * t) + 0.09);
      e[1] = gy(V0, e[0], e[2]); lor.falls.push(lorFall(cl, dmb, e, ux, uz, 6, 0, R)); }
    for (const k of [0, 1, 2, 4]) { const I = Hm[k], a = k === 0 ? -2.6 : R(k, 60) * 6.283, ux = Math.cos(a), uz = Math.sin(a), sp = [I.x + ux * I.r * 0.72, 0, I.z + uz * I.r * 0.72], e = [I.x + ux * I.r * 0.99, 0, I.z + uz * I.r * 0.99];
      if (k && gaps[k].some(g => Math.hypot(g[0] - e[0], g[1] - e[2]) < 16)) { sp[0] = I.x - ux * I.r * 0.72; sp[2] = I.z - uz * I.r * 0.72; e[0] = I.x - ux * I.r * 0.99; e[2] = I.z - uz * I.r * 0.99; }
      const vx = (e[0] - sp[0]), vz = (e[2] - sp[2]), vl = Math.hypot(vx, vz); sp[1] = gy(I, sp[0], sp[2]); dmb.ico(sp[0], sp[1] + 0.2, sp[2], 2, 0, () => shadeC(C('#9a9486'), 0.9));
      lorStream(dmb, sp, e, 1.8, t => gy(I, sp[0] + vx * t, sp[2] + vz * t) + 0.09); e[1] = gy(I, e[0], e[2]); lor.falls.push(lorFall(cl, dmb, e, vx / vl, vz / vl, 4.2, k + 1, R)); }
    // a windmill on each of the four outer isles, with fields of crops and haystacks round it
    for (let k = 1; k < Hm.length; k++) { const I = Hm[k], toV = Math.atan2(V0.x - I.x, V0.z - I.z), my = gy(I, I.x, I.z), m = lorMill(mb, dmb, I.x, my, I.z, toV, k, R); lor.mills.push(m); lor.spots.lorMill.push({ id: 'mill' + k, p: m.door });
      for (let r = 0; r < 7; r++) { const ra = toV + 2.2 + r * 0.16, r0 = 12, r1 = I.r * 0.78, col = C(r % 2 ? (k % 2 ? '#d8b850' : '#7aa848') : '#6a5a3a'); const P0 = [I.x + Math.sin(ra) * r0, 0, I.z + Math.cos(ra) * r0], P1 = [I.x + Math.sin(ra) * r1, 0, I.z + Math.cos(ra) * r1];
        const px = Math.cos(ra) * 1.1, pz = -Math.sin(ra) * 1.1; dmb.quad([P0[0] - px, gy(I, P0[0], P0[2]) + 0.06, P0[2] - pz], [P0[0] + px, gy(I, P0[0], P0[2]) + 0.06, P0[2] + pz], [P1[0] + px, gy(I, P1[0], P1[2]) + 0.06, P1[2] + pz], [P1[0] - px, gy(I, P1[0], P1[2]) + 0.06, P1[2] - pz], col, true); }
      for (let q = 0; q < 4; q++) { const a = toV - 1.8 - q * 0.5, d = 14 + R(q, k + 70) * I.r * 0.4, x = I.x + Math.sin(a) * d, z = I.z + Math.cos(a) * d; dmb.ico(x, gy(I, x, z) + 0.9, z, 1.4, 1, () => shadeC(C('#d8bc6a'), 0.85 + R(q, k) * 0.15)); }
      for (let t = 0; t < 6; t++) { const a = R(t, k + 80) * 6.283, d = I.r * (0.5 + R(t, k + 81) * 0.35), x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (gaps[k].some(g => Math.hypot(g[0] - x, g[1] - z) < 12)) continue; const y = gy(I, x, z), sc = 1 + R(t, k) * 0.8;
        dmb.cyl(x, y, z, 0.28 * sc, 0.2 * sc, 2.8 * sc, 6, C('#6a4a32')); dmb.ico(x, y + 3.6 * sc, z, 1.7 * sc, 1, () => shadeC(C('#5f9a45'), 0.8 + R(t, k + 2) * 0.15)); }
      // Ball Lightning's sparks hide behind the windmills; Pi Storm's digits are by two of them
      lor.spots.lorSpark.push({ id: 'spark' + k, p: [I.x - Math.sin(toV) * 8, my + 1.4, I.z - Math.cos(toV) * 8] });
      if (k === 2 || k === 4) lor.spots.lorDigit.push({ id: 'digit' + k, p: [I.x + Math.cos(toV) * 9, my + 0.1, I.z - Math.sin(toV) * 9], d: k === 2 ? 1 : 5 }); }
    lor.spots.lorSpark.push({ id: 'spark0', p: [V0.x + 6, gy(V0, V0.x, V0.z) + 1.4, V0.z + 6] });
    VD.forEach(([d, ox, oz], i) => lor.spots.lorDigit.push({ id: 'digit-v' + i, p: [V0.x + ox, gy(V0, V0.x + ox, V0.z + oz) + 0.1, V0.z + oz], d }));
    // the way back to the plaza
    const bk = [V0.x - V0.r * 0.6, 0, V0.z + 14]; bk[1] = gy(V0, bk[0], bk[2]); const pl = [P.x + 150, P.top + 2, P.z + 10];
    Hp.pad(bk, 0, 'Back to the Floating Plaza'); Hp.lift(bk, [[bk[0], bk[1] + 2, bk[2]], [bk[0], bk[1] + 30, bk[2]], ...Hp.arc([bk[0], bk[1] + 30, bk[2]], [pl[0], pl[1] + 6, pl[2]], 60), pl]);
    s.signs.push({ p: [V0.x, gy(V0, V0.x, V0.z) + 6, V0.z], t: 'Home Islands' });
    s.lights.push({ p: [V0.x, gy(V0, V0.x, V0.z) + 6, V0.z], r: 40, c: [1, 0.85, 0.6] });
    s.spots.push({ kind: 'village', name: 'Home Islands', p: [V0.x + 5, gy(V0, V0.x, V0.z) + 1.5, V0.z + 5] });
    s.mesh = mb.build(gl); s.deco = dmb.build(gl); s.clear = cl.build(gl); st.grid.add(mb.tris, s); out.push(s);
  }
  // ======== the Floating Rocks ========
  {
    const mb = new MeshBuilder().collect(), dmb = new MeshBuilder(), cx = -850, cz = 80, s = lorS('L:lor-rocks', cx, cz, 420), Hp = landHelpers(mb, dmb, s, '#bfe8ff');
    const rr = []; K.forEach((I, k) => { rr.push(lorRock(mb, dmb, I.x, I.z, I.top, I.r, 9300 + k * 23, R));
      for (let t = 0; t < Math.round(I.r / 12); t++) { const a = R(t, k + 90) * 6.283, d = I.r * (0.2 + R(t, k + 91) * 0.5), x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (Math.hypot(x - I.x, z - I.z) < 9) continue; lorPine(dmb, x, I.top + 0.2, z, 1 + R(t, k + 92) * 0.9, R, t + k * 9); }
      for (let t = 0; t < 4; t++) { const a = R(t, k + 95) * 6.283, d = I.r * (0.3 + R(t, k + 96) * 0.45); dmb.ico(I.x + Math.cos(a) * d, I.top + 0.6, I.z + Math.sin(a) * d, 1 + R(t, k) * 1.6, 0, (nx, ny) => ny > 0.3 ? C('#f2f5fa') : shadeC(C('#8a94a6'), 0.9)); } });
    // bridges from each rock up to the next one; a hop pad on the highest one takes you back to the plaza
    for (let k = 0; k + 1 < K.length; k++) { const I = K[k], J = K[k + 1];
      isleBridge(mb, dmb, isleEnds(rr[k], I.x, I.z, Math.atan2(J.z - I.z, J.x - I.x), I.top, true), isleEnds(rr[k + 1], J.x, J.z, Math.atan2(I.z - J.z, I.x - J.x), J.top, true), 2.2); }
    ends.rock = isleEnds(rr[0], K[0].x, K[0].z, Math.atan2(P.z - K[0].z, P.x - K[0].x), K[0].top, true);
    { const I = K[K.length - 1], to = [P.x - 150, P.top + 2, P.z - 10], ux = to[0] - I.x, uz = to[2] - I.z, ul = Math.hypot(ux, uz), pp = [I.x + ux / ul * I.r * 0.45, I.top + 0.15, I.z + uz / ul * I.r * 0.45];
      Hp.pad(pp, 0, 'Back to the Floating Plaza'); Hp.lift(pp, [[pp[0], pp[1] + 2, pp[2]], ...Hp.arc([pp[0], pp[1] + 2, pp[2]], [to[0], to[1] + 6, to[2]], 70), to]); }
    // Hailstorm's hailstones, tucked in near the edges ("look in the corners"); Congestus's cloud on the very top
    for (let k = 1; k <= 6; k++) { const I = K[k], a = R(k, 120) * 6.283; lor.spots.lorHail.push({ id: 'hail' + k, p: [I.x + Math.cos(a) * I.r * 0.62, I.top + 0.9, I.z + Math.sin(a) * I.r * 0.62] }); }
    const hi = K[K.length - 1]; lor.spots.lorTop.push({ id: 'top', p: [hi.x, hi.top + 2.2, hi.z] }); mb.cyl(hi.x, hi.top, hi.z, 2.2, 2.4, 0.6, 12, C('#cfd8e6'));
    s.signs.push({ p: [K[0].x, K[0].top + 6, K[0].z], t: 'Floating Rocks' }, { p: [hi.x, hi.top + 7, hi.z], t: 'The highest rock' });
    s.spots.push({ kind: 'summit', name: 'The highest rock', p: [hi.x + 4, hi.top + 1.5, hi.z] });
    s.mesh = mb.build(gl); s.deco = dmb.build(gl); st.grid.add(mb.tris, s); out.push(s);
  }
  // the long bridges from the Floating Plaza out to the Home Islands and the Floating Rocks
  for (const [k, A, B] of [['home', ends.plazaHome, ends.home], ['rock', ends.plazaRock, ends.rock]]) {
    const mx = (A[1][0] + B[1][0]) / 2, mz = (A[1][2] + B[1][2]) / 2, mb = new MeshBuilder().collect(), dmb = new MeshBuilder(), s = lorS('L:lor-bridge-' + k, mx, mz, Math.hypot(A[1][0] - B[1][0], A[1][2] - B[1][2]) / 2 + 30);
    isleBridge(mb, dmb, A, B, 2.8); s.mesh = mb.build(gl); s.deco = dmb.build(gl); st.grid.add(mb.tris, s); out.push(s); }
  return out;
}

// ---------- Tobin, the Storm Band, the quests and the cloud sea (each frame) ----------
// Tobin's balloon in Berekor: tied to a post on the grass just north of the main plaza
function tobinPlaza(gl, T, st) {
  const mb = new MeshBuilder().collect(), dmb = new MeshBuilder(), C = hex, ax = -3, az = -38, gy = T.ground(ax, az), s = { key: 'tobin-plaza', items: [], lights: [], triggers: [], label: null, x: ax, z: az, far: 2500, rad: 24 };
  mb.cyl(ax, gy - 0.3, az, 0.35, 0.3, 1.9, 8, C('#6a4a32')); mb.cyl(ax, gy + 1.4, az, 0.42, 0.42, 0.25, 8, C('#4a3424'));
  const p = [ax + 4, gy + 3.2, az - 5];
  s.merchant = { p, anchor: [ax, gy + 1.5, az], yaw: Math.atan2(-p[0], -p[2]) };
  // a wooden ramp from the grass up to the side of his basket, so you can roll right up to him
  const z0 = p[2] + 15, A = [p[0], T.ground(p[0], z0) + 0.05, z0], B = [p[0], p[1] - 0.1, p[2] + 1.7];
  lorBridge(mb, dmb, A, B, 1.3, 0); mb.box(B[0] - 1.3, B[1] - 0.2, B[2] - 1.3, B[0] + 1.3, B[1] + 0.05, B[2] + 0.2, C('#6a4a30'));
  s.mesh = mb.build(gl); s.deco = dmb.build(gl); if (st) st.grid.add(mb.tris, s); return s;
}
const Lorinix = window.Lorinix = {
  on: false, h: null, t: 0, safe: [], safeAt: 0, near: null,
  st() { try { return JSON.parse(localStorage.getItem('nautic.lor') || '{}'); } catch (e) { return {}; } },
  save(s) { try { localStorage.setItem('nautic.lor', JSON.stringify(s)); } catch (e) {} },
  hasPass() { return !!this.st().pass; },
  init(h) {
    this.h = h; this.on = !!(window.NAUTIC_BETA || window.NAUTIC_LOR); if (!this.on) return;
    if (typeof QUESTS !== 'undefined') for (const q of LOR_QUESTS) if (!QUESTS.find(o => o.id === q.id)) QUESTS.push(q);
    this.btn = Talk.asker('Talk', () => this.talk());
    const pad = n => String(n).padStart(2, '0');
    this.who = {};
    for (const k of Object.keys(LOR_LINES)) { const L = LOR_LINES[k]; this.who[k] = { key: k, name: L.name, title: L.title, voice: n => 'voice/' + k + '/' + pad(n) + '.mp3?v1', draw: k === 'tobin' ? (g, S) => this.drawTobin2D(g, S) : (g, S) => Talk.drawBands(g, S, LOR_SIL[k]) }; }
  },
  // his picture in the talking box: a plain round ball (no face, no scarf) in a wide hat with goggles on it, like his model
  drawTobin2D(g, S) {
    const c = S / 2, r = S * 0.3; g.fillStyle = '#dce8f2'; g.fillRect(0, 0, S, S);
    const sh = g.createRadialGradient(c - r * 0.35, c + S * 0.08 - r * 0.2, r * 0.1, c, c + S * 0.08, r); sh.addColorStop(0, '#e8b27a'); sh.addColorStop(1, '#c08850');
    g.fillStyle = sh; g.beginPath(); g.arc(c, c + S * 0.08, r, 0, 7); g.fill(); g.strokeStyle = '#151515'; g.lineWidth = S * 0.02; g.stroke();
    g.fillStyle = '#4a3426'; g.fillRect(c - r * 1.25, c - r * 0.55, r * 2.5, S * 0.05); g.fillRect(c - r * 0.7, c - r * 1.25, r * 1.4, r * 0.75); g.fillStyle = '#b8382c'; g.fillRect(c - r * 0.7, c - r * 0.68, r * 1.4, S * 0.04);
    g.strokeStyle = '#8a7a5a'; g.lineWidth = S * 0.025; for (const sx of [-1, 1]) { g.beginPath(); g.arc(c + sx * r * 0.34, c - r * 0.9, S * 0.05, 0, 7); g.stroke(); }
  },
  // ---------- each frame ----------
  tick(G, dt, now) {
    if (!this.on || !G || !G.game) { this.show(null); return; }
    this.t += dt; const gm = G.game, b = G.body, me = b.p, lor = gm.lor && isLorRegion(G.region) ? gm.lor : null;
    // falling off: the wind carries you back up to the last place you stood
    if (lor) {
      if (b.grounded && !b.path && now - this.safeAt > 400 && Math.hypot(b.v[0], b.v[2]) < 14) { this.safeAt = now; this.safe.push([...me]); if (this.safe.length > 12) this.safe.shift(); }
      if (me[1] < 60 && !b.path) { const p = this.safe.length > 3 ? this.safe[this.safe.length - 4] : this.safe[0] || [0, SPAWN_H + 2, 7]; b.p = [p[0], p[1] + 1.2, p[2]]; b.v = [0, 0, 0]; this.safe = [p]; this.h.toast && this.h.toast('The wind carried you back up', 1800); this.h.Sound && this.h.Sound.play('tp'); }
    }
    // who's close enough to talk to
    let best = null, bd = 1e9;
    if (!gm.realm && !gm.cave) {
      for (const s of gm.landmarks || []) if (s && s.merchant) { const m = s.merchant, d = Math.hypot(me[0] - m.p[0], me[1] - m.p[1], me[2] - m.p[2]); if (d < 28 && d < bd) { bd = d; best = { who: 'tobin', p: m.p, home: !!m.home }; } }
      if (lor) for (const n of lor.band) { const d = Math.hypot(me[0] - n.p[0], me[1] - n.p[1] - 1, me[2] - n.p[2]); if (d < 10 && d < bd) { bd = d; best = { who: n.who, p: n.p }; } }
    }
    if (Talk.on && this.talking && this.talking.p) { const p = this.talking.p; if (Math.hypot(me[0] - p[0], me[2] - p[2]) > 26) Talk.close(); }
    this.near = best; this.show(best && !(Talk.on) ? best : null);
    // things to find for the Storm Band's quests
    if (lor) { const s = this.st(), prog = this.h.prog;
      for (const q of LOR_QUESTS) { if (!(s.q || {})[q.who] || prog.count(q.stat) >= q.goal) continue;
        for (const sp of lor.spots[q.stat] || []) if (Math.hypot(me[0] - sp.p[0], me[1] - sp.p[1], me[2] - sp.p[2]) < (q.stat === 'lorMill' ? 3.6 : 3.2) && prog.mark(q.stat, sp.id)) {
          const n = Math.min(q.goal, prog.count(q.stat)), nm = { lorHail: 'Hailstone', lorSpark: 'Spark', lorDigit: 'Digit stone ' + (sp.d || ''), lorMill: 'Windmill', lorTop: 'The top!' }[q.stat];
          this.h.Sound.play('pickup'); this.h.toast(n < q.goal ? nm + ' ' + n + ' of ' + q.goal : nm + ' · go back to ' + LOR_LINES[q.who].name, 2500); prog.save && prog.save(); this.h.questCheck(); } } }
  },
  show(b) { if (!this.btn) return; const want = b ? '' : 'none'; if (b) { const t = 'Talk to ' + LOR_LINES[b.who].name; if (this.btn.textContent !== t) this.btn.textContent = t; } if (this.btn.style.display !== want) this.btn.style.display = want; },
  placeAt(p, region) { if (region && region !== 'lorinix' && typeof lorRegionPlace === 'function') return lorRegionPlace(p, region); const P = LOR.plaza; if (Math.hypot(p[0] - P.x, p[2] - P.z) < P.r + 60) return 'Floating Plaza'; if (p[0] > 400) return 'Home Islands'; if (p[0] < -400) return 'Floating Rocks'; return 'Lorinix skies'; },
  // ---------- talking ----------
  talk() {
    const n = this.near; if (!n) return; this.talking = n;
    if (n.who === 'tobin') this.tobin(n); else this.band(n.who);
  },
  tobin(n) {
    const L = LOR_LINES.tobin, W = this.who.tobin, s = this.st(), h = this.h, pick = a => a[Math.floor(Math.random() * a.length)];
    const bye = { t: 'Bye', alt: true, f: () => Talk.say(W, pick(L.bye), [{ t: 'Leave', alt: true, f: () => Talk.close() }]) };
    const menu = () => { const c = [{ t: "What's Lorinix?", f: () => Talk.say(W, L.about, menu()) }];
      if (n.home) c.push({ t: 'Take me back to Nautara', f: () => this.go('berekor', W, L.lift) });
      else if (s.pass || this.hasPass()) c.push({ t: 'Take me to Lorinix', f: () => this.go('lorinix', W, L.lift) });
      else c.push({ t: 'A pass to Lorinix?', f: () => Talk.say(W, L.price, [{ t: 'Buy it (400 coins)', f: () => this.buy(W, L, menu) }, { t: 'Not yet', alt: true, f: () => Talk.say(W, pick(L.hello), menu()) }]) });
      c.push({ t: 'The balloon?', alt: true, f: () => Talk.say(W, L.balloon, menu()) }, bye); return c; };
    let first;
    if (n.home && !s.tobinHome) { first = L.home; s.tobinHome = true; } else if (!s.tobin) { first = L.meet; s.tobin = true; } else first = pick(L.hello);
    this.save(s); Talk.say(W, first, menu(), () => { this.talking = null; });
  },
  buy(W, L, menu) {
    const h = this.h, owner = h.isOwner && h.isOwner(), prog = h.prog;
    if (!owner && prog.coins < 400) { Talk.say(W, L.poor, menu()); return; }
    if (!owner) { prog.coins -= 400; prog.dirty = true; prog.save && prog.save(); h.renderBag && h.renderBag(); }
    const s = this.st(); s.pass = true; this.save(s); h.Sound.play('chest'); h.toast('You got the Lorinix pass!', 2500);
    Talk.say(W, L.bought, [{ t: 'Take me there now', f: () => this.go('lorinix', W, L.lift) }, { t: 'Later', alt: true, f: () => Talk.close() }]);
  },
  go(id, W, lines) { Talk.say(W, lines, [{ t: 'Go!', f: () => { Talk.close(); this.h.travel && this.h.travel(id); } }]); },
  band(key) {
    const L = LOR_LINES[key], W = this.who[key], q = LOR_QUESTS.find(o => o.who === key), s = this.st(), prog = this.h.prog, n = Math.min(q.goal, prog.count(q.stat));
    s.met = s.met || {}; s.q = s.q || {}; s.thanked = s.thanked || {};
    const bye = { t: 'Bye', alt: true, f: () => Talk.close() }, end = () => { this.talking = null; };
    const chat = () => { const i = (this.ci = ((this.ci ?? Math.floor(Math.random() * L.chat.length)) + 1) % L.chat.length); Talk.say(W, L.chat[i], [{ t: 'Tell me more', f: chat }, bye], end); };
    const offer = [{ t: "I'll do it", f: () => { const s2 = this.st(); (s2.q = s2.q || {})[key] = true; this.save(s2); Talk.say(W, L.yes, [bye], end); } }, { t: 'Not now', alt: true, f: () => Talk.close() }];
    W.title = 'Storm Band' + (s.q[key] && n < q.goal ? ' · ' + n + ' of ' + q.goal : '');
    if (!s.met[key]) { s.met[key] = true; this.save(s); Talk.say(W, L.meet, offer, end); }
    else if (!s.q[key]) Talk.say(W, [L.meet[L.meet.length - 1]], offer, end);
    else if (n < q.goal) Talk.say(W, L.going, [bye], end);
    else if (!s.thanked[key]) { s.thanked[key] = true; this.save(s); Talk.say(W, L.done, [{ t: 'Chat', f: chat }, bye], end); }
    else chat();
  },
  // ---------- drawing ----------
  meshes(gl) {
    if (this.M) return this.M; const M = this.M = {};
    // the hot air balloon: a patchwork envelope (each gore a run of patches, as if stitched from storms), ropes, a wicker basket
    { const mb = new MeshBuilder(), prof = [[1.5, 4.2], [2.3, 5.0], [3.6, 6.0], [5.0, 7.4], [6.2, 9.3], [6.9, 11.6], [7.0, 13.4], [6.4, 15.3], [5.0, 16.8], [3.0, 17.8], [0.01, 18.2]], G = 14;
      const pal = ['#e8dcc0', '#c8492f', '#e8dcc0', '#d99a3a', '#e8dcc0', '#3f7f86', '#e8dcc0', '#7a3f5a'].map(c => hex(c)), patch = (gi, j) => { const v = Math.sin(gi * 12.9898 + j * 78.233) * 43758.5453, r = v - Math.floor(v); return r < 0.16 ? pal[(gi + j * 3) % pal.length] : pal[gi % pal.length]; };
      for (let gi = 0; gi < G; gi++) { const a0 = gi / G * 6.2832, a1 = (gi + 1) / G * 6.2832;
        for (let j = 0; j + 1 < prof.length; j++) { const c = shadeC(patch(gi, j), 0.92 + (gi % 2) * 0.08), [r0, y0] = prof[j], [r1, y1] = prof[j + 1], nr = y1 - y0, ny = -(r1 - r0), nl = Math.hypot(nr, ny), n0 = [Math.cos(a0) * nr / nl, ny / nl, Math.sin(a0) * nr / nl], n1 = [Math.cos(a1) * nr / nl, ny / nl, Math.sin(a1) * nr / nl];
          const A = mb.vert([Math.cos(a0) * r0, y0, Math.sin(a0) * r0], n0, c), B = mb.vert([Math.cos(a1) * r0, y0, Math.sin(a1) * r0], n1, c), Cc = mb.vert([Math.cos(a1) * r1, y1, Math.sin(a1) * r1], n1, c), D = mb.vert([Math.cos(a0) * r1, y1, Math.sin(a0) * r1], n0, c);
          mb.i.push(A, Cc, B, A, D, Cc); } }
      const rope = hex('#6a5a44'); for (const [x, z] of [[-1.15, -1.15], [1.15, -1.15], [1.15, 1.15], [-1.15, 1.15]]) MB.tube(mb, [[x, 1.3, z], [x * 1.25, 4.25, z * 1.25]], () => 0.035, 3, rope);
      mb.cyl(0, 3.3, 0, 0.35, 0.3, 0.5, 8, hex('#3a3c40')); for (const [x, z] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) MB.tube(mb, [[x * 1.2, 1.3, z * 1.2], [x * 0.3, 3.4, z * 0.3]], () => 0.025, 3, hex('#3a3c40'));
      const wk = hex('#8a6438'), wk2 = hex('#6f4e2a'); mb.box(-1.3, 0, -1.3, 1.3, 1.3, 1.3, wk); for (let b = 0; b < 4; b++) mb.box(-1.32, 0.15 + b * 0.3, -1.32, 1.32, 0.25 + b * 0.3, 1.32, wk2, true, true); mb.box(-1.38, 1.22, -1.38, 1.38, 1.42, 1.38, shadeC(wk2, 0.8));
      for (const [x, z] of [[-1.5, 0.5], [1.5, -0.3]]) mb.sph([x, 0.9, z], [0.25, 0.4, 0.25], 8, hex('#c8b890'), 0.2); // sandbags
      M.balloon = mb.build(gl); }
    // Tobin: a round merchant with a wide hat and goggles on it
    { const mb = new MeshBuilder(); mb.sph([0, 0, 0], 0.75, 16, hex('#d9a066'), 0.25);
      mb.cyl(0, 0.58, 0, 1.0, 1.0, 0.07, 18, hex('#4a3426')); mb.cyl(0, 0.62, 0, 0.56, 0.5, 0.52, 16, hex('#4a3426')); mb.cyl(0, 0.66, 0, 0.565, 0.56, 0.12, 16, hex('#b8382c'), false);
      for (const sx of [-0.2, 0.2]) { mb.push([sx, 0.95, 0.42], M4.rotX(0.3)); mb.tor([0, 0, 0], 0.13, 0.04, 10, 4, hex('#8a7a5a')); mb.pop(); mb.sph([sx, 0.95, 0.43], 0.1, 6, [0.6, 0.8, 0.9, 0.9], 0); }
      M.tobin = mb.build(gl); }
    { const mb = new MeshBuilder(); mb.cyl(0, 0, 0, 1, 1, 1, 4, hex('#8a7a5a'), false); M.rope = mb.build(gl); }
    // the Storm Band: flat black cutouts, both sides
    M.band = {}; for (const k of Object.keys(LOR_SIL)) { const mb = new MeshBuilder(), col = [0.067, 0.067, 0.067, 1], S = LOR_SIL[k];
      for (const b of S.b) for (let i = 2; i + 1 < b.length; i += 2) { const A = [b[i], b[1], 0], B = [b[i + 1], b[1], 0], Cc = [b[i + 1], b[0], 0], D = [b[i], b[0], 0]; mb.quad(A, B, Cc, D, col, true); mb.quad(A, D, Cc, B, col, true); }
      M.band[k] = mb.build(gl); }
    // windmill sails: four spars with a lattice of cloth
    { const mb = new MeshBuilder(), wood = hex('#5a3e2a'), cloth = hex('#ece2c8'); mb.sph([0, 0, 0.3], 0.55, 8, wood, 0);
      for (let k = 0; k < 4; k++) { mb.push([0, 0, 0.5], M4.rotZ(k * Math.PI / 2)); mb.box(-0.12, 0, -0.1, 0.12, LOR_SAILS, 0.1, wood); mb.quad([0.15, 1.4, 0], [1.5, 1.4, 0], [1.5, LOR_SAILS, 0], [0.15, LOR_SAILS, 0], cloth, true); mb.quad([0.15, 1.4, 0], [0.15, LOR_SAILS, 0], [1.5, LOR_SAILS, 0], [1.5, 1.4, 0], shadeC(cloth, 0.85), true);
        for (let q = 0; q < 6; q++) mb.box(0, 1.4 + q * (LOR_SAILS - 1.4) / 5 - 0.04, -0.06, 1.6, 1.4 + q * (LOR_SAILS - 1.4) / 5 + 0.04, 0.06, wood, true, true); mb.pop(); }
      M.sails = mb.build(gl); }
    // things to find
    { let mb = new MeshBuilder(); mb.ico(0, 0, 0, 0.5, 1, () => hex('#f4f8ff')); M.hail = mb.build(gl);
      mb = new MeshBuilder(); mb.sph([0, 0, 0], 0.32, 10, glowC(hex('#fff6b0')), 0); for (let k = 0; k < 5; k++) { const a = k * 1.256; mb.push([0, 0, 0], M4.mul3(M4.rotY(a), M4.rotZ(0.6 + k))); mb.box(-0.03, 0.3, -0.03, 0.03, 0.7, 0.03, glowC(hex('#ffffff')), false, true); mb.pop(); } M.spark = mb.build(gl);
      mb = new MeshBuilder(); for (const [x, y, z, r] of [[0, 0, 0, 0.9], [0.8, -0.1, 0.2, 0.65], [-0.75, -0.15, -0.1, 0.6], [0.2, 0.45, -0.2, 0.6], [-0.3, -0.2, 0.5, 0.55]]) mb.sph([x, y, z], r, 10, hex('#ffffff'), 0.2); M.puff = mb.build(gl);
      mb = new MeshBuilder(); mb.ico(0, 0, 0, 0.7, 0, () => hex('#f4fbff')); M.foam = mb.build(gl);
      // digit stones: a slab with the digit raised on both faces, seven-segment style like an old carving
      const SEG = { 1: 'bc', 3: 'abcdg', 4: 'bcfg', 5: 'afgcd' }, segBox = { a: [-0.35, 0.72, 0.35, 0.84], b: [0.27, 0.1, 0.39, 0.78], c: [0.27, -0.78, 0.39, -0.1], d: [-0.35, -0.84, 0.35, -0.72], e: [-0.39, -0.78, -0.27, -0.1], f: [-0.39, 0.1, -0.27, 0.78], g: [-0.35, -0.06, 0.35, 0.06] };
      M.digit = {}; for (const d of [1, 3, 4, 5]) { mb = new MeshBuilder(); mb.box(-0.7, -1.1, -0.22, 0.7, 1.1, 0.22, hex('#9a9486')); mb.box(-0.6, 1.1, -0.18, 0.6, 1.25, 0.18, hex('#8a8476'));
        for (const sg of SEG[d]) { const [x0, y0, x1, y1] = segBox[sg]; for (const sz of [1, -1]) mb.box(x0, y0, sz > 0 ? 0.22 : -0.3, x1, y1, sz > 0 ? 0.3 : -0.22, hex('#3a3630')); }
        M.digit[d] = mb.build(gl); } }
    // the sea of cloud far below: soft rolling lumps that repeat every 1000 m (so it can follow you without a seam)
    { const mb = new MeshBuilder(), N = 110, S = 8000, cs = S / N, P = 1000, w = 6.2832 / P;
      const hAt = (x, z) => { const v = 10 * Math.sin(x * w * 2 + 1.3) * Math.cos(z * w * 3) + 7 * Math.sin((x + z) * w * 5 + 0.4) + 5 * Math.cos((x * 2 - z) * w * 4) + 4 * Math.sin(x * w * 11) * Math.sin(z * w * 9) + 2.5 * Math.cos(x * w * 17 + z * w * 6); return v > 0 ? v * 1.3 : v * 0.6; }; // round tops, flatter dips
      const top = hex('#ffffff'), low = hex('#9eabc2');
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = -S / 2 + i * cs, z = -S / 2 + j * cs, y = hAt(x, z), nx = -(hAt(x + 5, z) - hAt(x - 5, z)) / 10, nz = -(hAt(x, z + 5) - hAt(x, z - 5)) / 10, t = Math.max(0, Math.min(1, (y + 10) / 34));
        mb.vert([x, y, z], [nx, 1, nz], mixC(low, top, t)); }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; mb.i.push(a, c, b, b, c, d); }
      M.sea = mb.build(gl); }
    return M;
  },
  draw(game, G, vis) {
    if (!this.on || game.realm || game.cave) return; const M = this.meshes(game.gfx), t = this.t, e = game.cam.eye, face = p => Math.atan2(e[0] - p[0], e[2] - p[2]);
    G.mat(0, 0, 0); G.tex(0);
    // Tobin and his balloon wherever there's one tied up
    for (const s of game.landmarks || []) { const m = s && s.merchant; if (!m || !vis(m.p[0], m.p[2], 2500, 30)) continue;
      const y = m.p[1] + Math.sin(t * 0.9 + m.p[0]) * 0.5, sw = Math.sin(t * 0.6 + m.p[2]) * 0.035, P0 = [m.p[0], y, m.p[2]];
      if (!(window.Detail && Detail.balloon(P0, m.yaw, sw))) G.draw(M.balloon, M4.model(P0, M4.mul3(M4.rotY(m.yaw), M4.rotZ(sw)), 1)); // in detail with the detailed world on
      G.draw(M.tobin, M4.model([P0[0], y + 1.75 + Math.abs(Math.sin(t * 2.2)) * 0.06, P0[2]], M4.rotY(face(P0)), 1));
      const ax = m.anchor[0] - P0[0], az = m.anchor[2] - P0[2], al = Math.hypot(ax, az) || 1, k = [P0[0] + ax / al * 1.3, y + 0.4, P0[2] + az / al * 1.3], d = [k[0] - m.anchor[0], k[1] - m.anchor[1], k[2] - m.anchor[2]], L = Math.hypot(...d); G.draw(M.rope, M4.model(m.anchor, M4.aim(d), [0.045, L, 0.045])); }
    const lor = game.lor; if (!lor) return;
    this.drawSea(game, G, game.cam); G.mat(0, 0, 0); G.tex(0);
    // the Storm Band, turned to face you, hovering and drifting slowly round their spot
    for (const n of lor.band) if (vis(n.p[0], n.p[2], 900, 8)) { const ph = n.p[0] * 0.37, q = [n.p[0] + Math.cos(t * 0.21 + ph) * 2.4, n.p[1] + Math.sin(t * 0.9 + ph) * 0.45, n.p[2] + Math.sin(t * 0.17 + ph) * 2.4];
      G.draw(M.band[n.who], M4.model(q, M4.mul3(M4.rotY(face(q)), M4.rotZ(Math.sin(t * 0.7 + ph) * 0.05)), n.h)); }
    // windmill sails
    for (const m of lor.mills) if (vis(m.hub[0], m.hub[2], 2500, 10)) G.draw(M.sails, M4.model(m.hub, M4.mul3(M4.rotY(m.yaw), M4.rotZ(t * m.spin)), 1));
    // foam tumbling down the waterfalls
    for (const f of lor.falls) if (vis(f.p[0], f.p[2], 700, 20)) for (let k = 0; k < 9; k++) { const q = ((t * 0.22 + k / 9) % 1), o = 0.6 + Math.sqrt(q) * 7, sc = 0.5 + q * 1.6 + (k % 3) * 0.2;
      G.draw(M.foam, M4.model([f.p[0] + f.ux * o + f.uz * (k % 3 - 1) * f.w * 0.4, f.p[1] - q * f.H, f.p[2] + f.uz * o - f.ux * (k % 3 - 1) * f.w * 0.4], M4.rotY(k), sc), 1 - q * 0.8); }
    // the things to find, only once you've said yes to that quest
    const s = this.st(), prog = this.h && this.h.prog, sets = (prog && prog.sets) || {};
    for (const q of LOR_QUESTS) { if (!(s.q || {})[q.who] || q.stat === 'lorMill') continue; const got = sets[q.stat] || {};
      for (const sp of lor.spots[q.stat] || []) { if (got[sp.id] || !vis(sp.p[0], sp.p[2], 900, 4)) continue; const p = sp.p, bob = Math.sin(t * 2 + p[0]) * 0.2;
        if (q.stat === 'lorHail') G.draw(M.hail, M4.model([p[0], p[1] + bob, p[2]], M4.rotY(t), 1));
        else if (q.stat === 'lorSpark') G.draw(M.spark, M4.model([p[0], p[1] + bob * 2, p[2]], M4.mul3(M4.rotY(t * 3), M4.rotX(t * 2)), 1 + Math.sin(t * 17) * 0.12), 1, null, 1);
        else if (q.stat === 'lorDigit') G.draw(M.digit[sp.d], M4.model([p[0], p[1] + 1.1, p[2]], M4.rotY(face(p)), 1));
        else G.draw(M.puff, M4.model([p[0], p[1] + bob, p[2]], M4.rotY(t * 0.3), 1)); } }
    if (lor.extra) { G.mat(0, 0, 0); G.tex(0); lor.extra(game, G, vis, t, M, this.h); } // the other regions' moving things (js/lorinix2.js)
    G.mat(0, 0, 0.06);
  },
  // the cloud sea, drawn where the water would be
  drawSea(game, G, c) {
    const M = this.meshes(game.gfx), d = (this.t * 3) % 1000, sx = Math.round((c.target[0] - d) / 1000) * 1000 + d, sz = Math.round(c.target[2] / 1000) * 1000;
    G.mat(0, 0, 0); G.tex(0); G.fog(1 / 4200); if (G.flat) G.flat(0); G.draw(M.sea, M4.model([sx, 40, sz], null, 1)); if (G.flat) G.flat(1); G.fog(); G.mat(0, 0.1, 0.3);
  },
};
