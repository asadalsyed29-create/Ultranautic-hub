// Outer space. Fly a ship straight up out of the sky and you come out here, just above your planet: the sun,
// six planets (fly down into one to land on it), an asteroid belt, the space stations you build, and the Rip:
// a tear in space that leads to the Prism Reach, a land made of shapes with Tessaron, the cube planet.
// Both are pocket worlds high above everything (see REALMS in realms.js). Planets and the sun are far bigger
// than the camera can see, so they are drawn shrunk toward the camera (they look exactly the same size).
REALMS.orbit = { name: 'Outer space', o: [0, 50000, 0], half: [40000, 20000], grav: 0, mood: 'orbit', fog: [0.004, 0.006, 0.02], fogD: 1 / 400000, amb: [0.13, 0.14, 0.2], sunC: [1.35, 1.22, 1.02], zen: [0.0, 0.0, 0.012], hor: [0.012, 0.01, 0.035], stars: 1, space: true };
REALMS.rift = { name: 'The Prism Reach', o: [0, 92000, 0], half: [7000, 3000], grav: 14, mood: 'rift', fog: [0.1, 0.03, 0.16], fogD: 1 / 9000, amb: [0.42, 0.36, 0.56], sunC: [1.0, 0.82, 1.05], zen: [0.04, 0.0, 0.1], hor: [0.34, 0.08, 0.4], stars: 1, space: true };

let SUN_R = 2800;
const SPACE_PLANETS = [
  { name: 'Nautara', d: 9000, y: -300, r: 2000, air: '#6aa8ff', spin: 0.004 },
  { name: 'Kelar', d: 13500, y: 500, r: 1600, air: '#5ff0f0', spin: 0.005 },
  { name: 'Vyrnox', d: 18000, y: -600, r: 1800, air: '#ff7a3a', spin: 0.003 },
  { name: 'Oskarr', d: 23000, y: 400, r: 2200, air: '#cfe4ff', spin: 0.0035 },
  { name: 'Artex', d: 28000, y: -200, r: 1700, air: '#b8b8c8', spin: 0.006 },
  { name: 'Lorinix', d: 32500, y: 700, r: 1450, air: '#a8d8ff', spin: 0.0045 },
];
// where things are, relative to the middle of each pocket world
const spacePlanetAt = k => { const P = SPACE_PLANETS[k], a = P.a != null ? P.a : k * 2.1 + 0.6; return [Math.cos(a) * P.d, P.y, Math.sin(a) * P.d]; };
const RIP = { p: [-15500, 2600, 17500], r: 520 };
const BELT = { d: 20500, w: 1500, h: 260 };
const RIFT_BACK = { p: [0, 260, 1500], r: 60 };
const TESS = { p: [0, 1300, -3800], h: 620 };
const RIFT_STAR = [5200, 3200, 2600];
const RIFT_LAND = 760, HEX = 17;
// The seamless solar system (beta): everything is far bigger and spread out, and the planets sit on one side of the
// sun so from the night side of each one you see the others and Vaelor, the ringed gas giant, high in the sky.
// Each planet keeps the same side to the sun: its regions are on that night side (see solar.js).
if (window.NAUTIC_SOLAR) {
  Object.assign(REALMS.orbit, { o: [0, 170000, 0], half: [370000, 150000], fogD: 1 / 4000000 });
  REALMS.rift.o = [0, -60000, 0];
  SUN_R = 26000;
  const L = { Nautara: [70000, 0.0, -2000, 12000], Kelar: [92000, 0.42, 3000, 10000], Vyrnox: [52000, -0.38, -4000, 11000], Oskarr: [128000, -0.3, 2500, 13000], Artex: [108000, -0.62, -1500, 10500], Lorinix: [150000, 0.55, 6000, 9000] };
  for (const P of SPACE_PLANETS) { const v = L[P.name]; if (v) { P.d = v[0]; P.a = v[1]; P.y = v[2]; P.r = v[3]; P.spin = 0; } }
  RIP.p = [-70000, 14000, 120000]; RIP.r = 2600;
  Object.assign(BELT, { d: 182000, w: 7000, h: 1200 });
}

// ---------- a little 3D noise for painting the planets ----------
const sHash = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };
function sNoise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz), L = (a, b, t) => a + (b - a) * t;
  return L(L(L(sHash(ix, iy, iz), sHash(ix + 1, iy, iz), u), L(sHash(ix, iy + 1, iz), sHash(ix + 1, iy + 1, iz), u), v), L(L(sHash(ix, iy, iz + 1), sHash(ix + 1, iy, iz + 1), u), L(sHash(ix, iy + 1, iz + 1), sHash(ix + 1, iy + 1, iz + 1), u), v), w);
}
function sFbm(x, y, z, o = 5) { let a = 0.5, s = 0; for (let i = 0; i < o; i++) { s += a * sNoise(x, y, z); x = x * 2.03 + 1.7; y = y * 2.03 + 9.2; z = z * 2.03 + 3.1; a *= 0.5; } return s; }
const sSS = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const sMix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// the ground of each planet (the same look as the planets map): colour, and lava or city lights glow
function planetColor(k, x, y, z) {
  const e = sFbm(x * 2.6 + k * 5, y * 2.6, z * 2.6, 6), d = sFbm(x * 7 + 3, y * 7 + 3, z * 7 + 3, 4);
  let c;
  if (k === 0) { // Nautara: deep blue sea, green and brown land with mountains, white poles
    if (e > 0.53) { c = sMix([0.24, 0.46, 0.18], [0.5, 0.42, 0.26], sSS(0.58, 0.72, e + d * 0.15)).map(v => v * (0.82 + d * 0.34)); if (e > 0.66) c = sMix(c, [0.62, 0.6, 0.58], sSS(0.66, 0.74, e)); c = sMix(c, [0.8, 0.72, 0.5], 0.4 * sSS(0.25, 0.05, Math.abs(y)) * sSS(0.55, 0.6, e)); }
    else c = sMix([0.02, 0.09, 0.3], [0.08, 0.3, 0.55], sSS(0.38, 0.53, e));
    c = sMix(c, [0.95, 0.96, 0.98], sSS(0.8, 0.88, Math.abs(y) + d * 0.1));
  } else if (k === 1) { // Kelar: bright shallow seas and little sandy islands
    c = sMix([0.02, 0.28, 0.45], [0.15, 0.75, 0.78], sSS(0.45, 0.62, e));
    if (e > 0.62) c = sMix([0.93, 0.85, 0.6], [0.3, 0.6, 0.25], sSS(0.65, 0.72, e + d * 0.08));
  } else if (k === 2) { // Vyrnox: black rock split by glowing lava
    const cr = Math.abs(sFbm(x * 4 + 1.3, y * 4, z * 4, 5) - 0.5);
    if (cr < 0.018 || e > 0.75) return glowC(sMix([1, 0.3, 0.04], [1, 0.62, 0.15], sHash(x * 50, y * 50, z * 50) * 0.4));
    c = sMix([0.08, 0.06, 0.06], [0.3, 0.2, 0.16], e).map(v => v * (0.7 + d * 0.6)); if (cr < 0.04) c = sMix(c, [0.5, 0.15, 0.05], 0.5);
  } else if (k === 3) { // Oskarr: ice, frozen bands and blue cracks
    c = sMix([0.72, 0.82, 0.92], [0.97, 0.98, 1], e); c = sMix(c, [0.5, 0.68, 0.88], 0.35 * sSS(0.3, 0, Math.abs(Math.sin(y * 9 + e * 4))));
    if (Math.abs(sFbm(x * 5, y * 5, z * 5, 4) - 0.5) < 0.015) c = [0.25, 0.45, 0.75];
  } else if (k === 4) { // Artex: metal plates with city lights
    const la = Math.atan2(z, x) * 8, lo = Math.asin(Math.max(-1, Math.min(1, y))) * 10, cell = sHash(Math.floor(la), Math.floor(lo), 1);
    if (sHash(Math.floor(x * 60), Math.floor(y * 60), Math.floor(z * 60)) > 0.9 && e > 0.42) return glowC([1, 0.8, 0.4]);
    c = (cell > 0.5 ? [0.6, 0.58, 0.55] : [0.4, 0.42, 0.46]).map(v => v * (0.8 + d * 0.3));
    const g = Math.max(Math.abs(la - Math.floor(la) - 0.5), Math.abs(lo - Math.floor(lo) - 0.5)); if (g > 0.46) c = c.map(v => v * 0.55);
  } else { // Lorinix: a sea of cloud with floating islands, and lanterns glowing on them
    const sw = sFbm(x * 3 + Math.sin(y * 6) * 0.4, y * 8, z * 3, 5);
    c = sMix([0.68, 0.8, 0.95], [0.97, 0.98, 1], sSS(0.35, 0.7, sw));
    const isl = sFbm(x * 9 + 11, y * 9, z * 9, 4);
    if (isl > 0.63) { c = sMix([0.86, 0.9, 0.95], [0.36, 0.6, 0.28], sSS(0.63, 0.66, isl)); if (isl > 0.7) c = sMix(c, [0.55, 0.45, 0.32], 0.5); if (sHash(Math.floor(x * 80), Math.floor(y * 80), Math.floor(z * 80)) > 0.94) return glowC([1, 0.8, 0.45]); }
  }
  return [c[0], c[1], c[2], 1];
}
// a ball made of six curved squares (even detail everywhere); radius 1, coloured by col(x, y, z)
function unitBall(mb, N, col, alpha) {
  const F = [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
  for (const [n, u, v] of F) {
    const base = mb.v.length / 10;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const a = Math.tan((i / N * 2 - 1) * Math.PI / 4), b = Math.tan((j / N * 2 - 1) * Math.PI / 4), p = [n[0] + u[0] * a + v[0] * b, n[1] + u[1] * a + v[1] * b, n[2] + u[2] * a + v[2] * b], l = Math.hypot(...p), q = p.map(x => x / l);
      const c = col(q[0], q[1], q[2]); mb.vert(q, q, alpha != null ? [c[0], c[1], c[2], alpha(q[0], q[1], q[2])] : c);
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = base + j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; mb.i.push(a, c, b, b, c, d); }
  }
}
// a flat ring (Artex's wreckage ring, the halo round the Rip): rings of quads, two-sided
function flatRing(mb, R0, R1, n, col) { for (let i = 0; i < n; i++) { const a0 = i / n * 6.2832, a1 = (i + 1) / n * 6.2832, P = (r, a) => [Math.cos(a) * r, 0, Math.sin(a) * r], c = col(i / n, a0); mb.quad(P(R0, a0), P(R0, a1), P(R1, a1), P(R1, a0), c, true); mb.quad(P(R0, a0), P(R1, a0), P(R1, a1), P(R0, a1), c, true); } }
// a soft round glow facing +z: alpha a0 in the middle fading out to the edge (radius 1)
function softDisc(mb, col, a0) { const n = 48, base = mb.v.length / 10, rings = [0, 0.35, 0.7, 1], al = [a0, a0 * 0.7, a0 * 0.25, 0];
  for (let r = 0; r < rings.length; r++) for (let i = 0; i <= n; i++) { const a = i / n * 6.2832; mb.vert([Math.cos(a) * rings[r], Math.sin(a) * rings[r], 0], [0, 0, 1], [col[0], col[1], col[2], al[r] * 0.5]); }
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) { const a = base + r * (n + 1) + i, d = a + n + 1; mb.i.push(a, a + 1, d, a + 1, d + 1, d, a, d, a + 1, a + 1, d, d + 1); } }
// the glowing edge of a planet's air, seen from any side: a ring with a soft gradient (inner radius 1)
function haloRing(mb, col, w, a0) { const n = 96, base = mb.v.length / 10, R = [0.86, 1, 1 + w * 0.35, 1 + w], A = [0, a0, a0 * 0.45, 0];
  for (let r = 0; r < 4; r++) for (let i = 0; i <= n; i++) { const a = i / n * 6.2832; mb.vert([Math.cos(a) * R[r], Math.sin(a) * R[r], 0], [0, 0, 1], [col[0], col[1], col[2], A[r] * 0.5]); }
  for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const a = base + r * (n + 1) + i, d = a + n + 1; mb.i.push(a, a + 1, d, a + 1, d + 1, d, a, d, a + 1, a + 1, d, d + 1); } }
// a hexagon prism standing on y0 up to y1; sides only where they show (lowest neighbour)
function hexPrism(mb, cx, cz, r, y0, y1, top, side, rim, sides) {
  const P = (k, y, rr = r) => { const a = k / 6 * 6.2832 + Math.PI / 6; return [cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr]; };
  for (let k = 0; k < 6; k++) { const lo = sides ? Math.max(y0, sides[k]) : y0; if (lo < y1 - 0.01) mb.quad(P(k + 1, lo), P(k, lo), P(k, y1), P(k + 1, y1), shadeC(side, 0.8 + 0.2 * Math.cos(k + 0.5))); mb.quad(P(k, y1), P(k, y1, r * 0.82), P(k + 1, y1, r * 0.82), P(k + 1, y1), rim); mb.tri([cx, y1 + 0.02, cz], P(k + 1, y1, r * 0.82), P(k, y1, r * 0.82), top); }
}
// solid geometric shapes floating about
function shape(mb, kind, s, col) {
  const g = glowC(mixC(col, [1, 1, 1, 1], 0.35));
  if (kind === 0) { mb.box(-s, -s, -s, s, s, s, col); const w = s * 0.06; for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { mb.box(a * s - w, -s - w, b * s - w, a * s + w, s + w, b * s + w, g, false, true); mb.box(-s - w, a * s - w, b * s - w, s + w, a * s + w, b * s + w, g, false, true); mb.box(a * s - w, b * s - w, -s - w, a * s + w, b * s + w, s + w, g, false, true); } }
  else if (kind === 1) { const V = [[s, 0, 0], [-s, 0, 0], [0, s * 1.3, 0], [0, -s * 1.3, 0], [0, 0, s], [0, 0, -s]]; for (const [a, b, c] of [[0, 2, 4], [4, 2, 1], [1, 2, 5], [5, 2, 0], [4, 3, 0], [1, 3, 4], [5, 3, 1], [0, 3, 5]]) mb.tri(V[a], V[b], V[c], shadeC(col, 0.75 + 0.25 * ((a + b + c) % 3) / 2)); }
  else if (kind === 2) { const V = [[0, s * 1.2, 0], [s, -s * 0.6, s * 0.6], [-s, -s * 0.6, s * 0.6], [0, -s * 0.6, -s]]; for (const [a, b, c] of [[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]]) mb.tri(V[a], V[b], V[c], shadeC(col, 0.8 + 0.1 * a + 0.05 * c)); }
  else mb.ico(0, 0, 0, s, 1, (x, y, z) => shadeC(col, 0.75 + 0.25 * (y * 0.5 + 0.5)));
}
// a cube made only of its glowing edges
function cubeFrame(mb, s, w, col) { for (const a of [-1, 1]) for (const b of [-1, 1]) { mb.box(a * s - w, -s - w, b * s - w, a * s + w, s + w, b * s + w, col, false, true); mb.box(-s - w, a * s - w, b * s - w, s + w, a * s + w, b * s + w, col, false, true); mb.box(a * s - w, b * s - w, -s - w, a * s + w, b * s + w, s + w, col, false, true); } }
// the Rip: a whirl of torn space; layer k of 4 (0 is the deepest), radius 1, facing +y
function ripLayer(mb, k) {
  const NR = 14, NA = 96;
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) {
    const a0 = i / NA * 6.2832, a1 = (i + 1) / NA * 6.2832, J = (r, a) => r * (1 + 0.08 * Math.sin(a * 5 + k) + 0.05 * Math.sin(a * 13 + k * 2)), r0 = (0.1 + k * 0.22) * j / NR + (k ? 0.08 * k : 0), r1 = (0.1 + k * 0.22) * (j + 1) / NR + (k ? 0.08 * k : 0);
    const rr = Math.min(1, r0 + (r1 - r0) / 2), sw = Math.sin(a0 * 3 - rr * 14 + k * 1.7), s = 0.5 + 0.5 * sw;
    let col; if (k === 0) col = glowC(sMix([0.02, 0.0, 0.06], [0.3, 0.05, 0.6], Math.pow(rr / 0.1, 0.5) * s));
    else { const c = sMix(sMix([0.08, 0.0, 0.2], [0.6, 0.12, 0.95], rr), sMix([0.1, 0.95, 0.9], [1, 0.4, 0.85], s), Math.pow(s, 3) * 0.8); col = [c[0], c[1], c[2], k === 3 ? 0.18 * (1 - rr) * (0.4 + s) : 0.9]; if (k > 1 && s < 0.35) continue; }
    const P = (r, a) => [Math.cos(a) * J(r, a), 0, Math.sin(a) * J(r, a)];
    mb.quad(P(r0, a0), P(r0, a1), P(r1, a1), P(r1, a0), col, true); mb.quad(P(r0, a0), P(r1, a0), P(r1, a1), P(r0, a1), col, true);
  }
}
// the jagged glowing teeth round the edge of a tear
function ripTeeth(mb, n, seed) { for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + sHash(i, seed, 1) * 0.2, r = 0.96, L2 = 0.06 + sHash(i, seed, 2) * 0.3, w = 0.02 + sHash(i, seed, 4) * 0.03; mb.tri2([Math.cos(a - w) * r, 0, Math.sin(a - w) * r], [Math.cos(a) * (r + L2), (sHash(i, seed, 3) - 0.5) * 0.08, Math.sin(a) * (r + L2)], [Math.cos(a + w) * r, 0, Math.sin(a + w) * r], glowC(i % 2 ? [0.6, 1, 0.98] : [1, 0.55, 0.95])); } }
// zigzag lightning arcs crawling over the tear (several versions, swapped quickly)
function ripArcs(mb, seed) { for (let q = 0; q < 7; q++) { let a = sHash(q, seed, 5) * 6.2832, r = 0.5 + sHash(q, seed, 6) * 0.5, y = 0; const pts = []; for (let k = 0; k < 9; k++) { pts.push([Math.cos(a) * r, y, Math.sin(a) * r]); a += 0.09 + sHash(q, k, seed) * 0.08; r += (sHash(k, q, seed) - 0.5) * 0.16; y = (sHash(k, seed, q) - 0.5) * 0.05; }
  for (let k = 0; k < pts.length - 1; k++) { const p = pts[k], n = pts[k + 1], w = 0.008; mb.quad([p[0], p[1] - w, p[2]], [n[0], n[1] - w, n[2]], [n[0], n[1] + w, n[2]], [p[0], p[1] + w, p[2]], glowC(q % 2 ? [0.85, 0.95, 1] : [1, 0.7, 1]), true); mb.quad([p[0], p[1] + w, p[2]], [n[0], n[1] + w, n[2]], [n[0], n[1] - w, n[2]], [p[0], p[1] - w, p[2]], glowC([1, 1, 1]), true); } } }

// ---------- building the two pocket worlds ----------
function buildSpace(R, gl) {
  const o = R.o, L = (x, y, z) => [o[0] + x, o[1] + y, o[2] + z], add = (mesh, kind = 'deco') => R.meshes.push({ mesh, kind });
  R.spin = []; R.clearM = []; R.stands = []; R.exit = [1e9, 1e9, 1e9]; R.sgrid = new TriGrid();
  const NQ = typeof Device !== 'undefined' && Device.type === 'phone' ? 36 : 48;
  if (R.kind === 'orbit') {
    // the sun: a boiling ball of light
    const sun = new MeshBuilder(); sun.lowpoly = false; unitBall(sun, window.NAUTIC_SOLAR && gl.isThree ? 2 : 28, (x, y, z) => glowC(sMix([1, 0.48, 0.08], [1, 0.96, 0.7], Math.pow(sFbm(x * 5, y * 5, z * 5, 4), 1.3)))); R.sunM = sun.build(gl); R.sunAt = L(0, 0, 0);
    const cor = new MeshBuilder(); cor.lowpoly = false; haloRing(cor, [1, 0.7, 0.3], 0.9, 0.55); R.coronaM = cor.build(gl);
    const cor2 = new MeshBuilder(); cor2.lowpoly = false; haloRing(cor2, [1, 0.9, 0.6], 2.6, 0.18); R.corona2M = cor2.build(gl);
    // the planets, painted like on the planets map, with clouds and glowing air
    const SOLG = !!(window.NAUTIC_SOLAR && gl.isThree); // the solar system paints planets with its own shader (solar.js)
    SPACE_PLANETS.forEach((P, k) => {
      P.at = L(...spacePlanetAt(k));
      if (k === 0) { P.moonAt = SOLG ? SOL.moonAt() : [P.at[0] + P.r * 2.6, P.at[1] + P.r * 0.3, P.at[2] - P.r * 1.6]; P.moonR = SOLG ? 2200 : 380; }
      if (SOLG) return;
      const m = new MeshBuilder(); m.lowpoly = false; unitBall(m, NQ, (x, y, z) => planetColor(k, x, y, z)); P.mesh = m.build(gl);
      if (k !== 2 && k !== 4) { const c = new MeshBuilder(); c.lowpoly = false; unitBall(c, Math.round(NQ * 0.6), () => [1, 1, 1, 1], (x, y, z) => sSS(0.52, 0.72, sFbm(x * 4 + 7 + k, y * 4, z * 4, 5)) * (k === 3 ? 0.2 : k === 5 ? 0.42 : 0.38)); P.cloud = c.build(gl); }
      const h = new MeshBuilder(); h.lowpoly = false; haloRing(h, hex(P.air), k === 2 ? 0.05 : 0.07, k === 4 ? 0.3 : 0.75); P.halo = h.build(gl);
      if (k === 4) { const r = new MeshBuilder(); r.lowpoly = false; flatRing(r, 1.5, 2.4, 160, t => { const b = 0.55 + 0.45 * Math.sin(t * 900) * Math.sin(t * 260); return [0.72 * b, 0.64 * b, 0.52 * b, 0.4]; }); P.ring = r.build(gl); }
      if (k === 0) { const mm = new MeshBuilder(); mm.lowpoly = false; unitBall(mm, 24, (x, y, z) => { const e = sFbm(x * 4, y * 4, z * 4, 4), cr = sFbm(x * 9 + 2, y * 9, z * 9, 3); return shadeC([0.74, 0.73, 0.72, 1], 0.62 + 0.38 * e - (cr > 0.62 ? 0.18 : 0)); }); P.moon = mm.build(gl); }
    });
    // far-off clouds of glowing gas (a nebula) in a few directions
    const neb = new MeshBuilder(); neb.lowpoly = false; softDisc(neb, [1, 1, 1], 0.5); R.nebM = neb.build(gl);
    R.neb = []; for (let i = 0; i < 26; i++) { const a = 2.3 + (sHash(i, 1, 9) - 0.5) * 1.6 + (i > 14 ? 3.1 : 0), e = (sHash(i, 2, 9) - 0.5) * 0.9 + (i > 14 ? -0.3 : 0.25); R.neb.push({ d: [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], s: 900 + sHash(i, 3, 9) * 1700, c: i > 14 ? sMix([0.25, 0.6, 1], [0.3, 1, 0.8], sHash(i, 4, 9)) : sMix([0.8, 0.25, 0.9], [1, 0.45, 0.4], sHash(i, 4, 9)), a: 0.12 + sHash(i, 5, 9) * 0.18 }); }
    // the asteroid belt: rocks are made in patches near you; from far away it is a faint band of dust
    R.beltCells = new Map();
    const dust = new MeshBuilder(); dust.lowpoly = false; flatRing(dust, (BELT.d - BELT.w) / BELT.d, (BELT.d + BELT.w) / BELT.d, 240, t => { const b = 0.5 + 0.5 * Math.sin(t * 431) * Math.sin(t * 97); return [0.5 * b + 0.2, 0.45 * b + 0.2, 0.4 * b + 0.2, 0.1 + b * 0.08]; }); R.beltM = dust.build(gl);
    // the Rip: layers of swirling torn space turning at different speeds, glowing teeth and crawling lightning
    R.ripP = L(...RIP.p); R.ripAim = M4.aim(nrm3([-RIP.p[0], 0.3 * -RIP.p[1], -RIP.p[2]]));
    R.ripL = [0, 1, 2, 3].map(k => { const m = new MeshBuilder(); m.lowpoly = false; ripLayer(m, k); if (k === 1) ripTeeth(m, 40, 1); if (k === 2) ripTeeth(m, 28, 2); return m.build(gl); });
    R.ripArcs = [0, 1, 2, 3, 4].map(s => { const m = new MeshBuilder(); ripArcs(m, s + 1); return m.build(gl); });
    const rh = new MeshBuilder(); rh.lowpoly = false; haloRing(rh, [0.7, 0.3, 1], 0.9, 0.5); R.ripHalo = rh.build(gl);
    R.lights.push({ p: R.ripP, r: 1800, c: [0.8, 0.4, 1] });
    R.start = L(...spacePlanetAt(0)).map((v, i) => v + [0, SPACE_PLANETS[0].r + 500, 0][i]);
    R.drawFar = (G, c, t) => drawOrbitFar(R, G, c, t);
    buildStations(R, gl);
  } else {
    // the Prism Reach: a floating land of hexagon columns in candy colours, with glowing rims
    const land = new MeshBuilder().collect(), PAL = ['#5ff0e0', '#9a7bff', '#ff7ad9', '#ffd36a', '#7affa0', '#6ab8ff'];
    R.hexH = new Map();
    const hx = HEX * Math.sqrt(3), N = Math.ceil(RIFT_LAND / HEX) + 2, hAt = (q, r) => { const x = hx * (q + r / 2), z = HEX * 1.5 * r, d = Math.hypot(x, z); if (d > RIFT_LAND) return null;
      const n = sFbm(x * 0.004 + 3, 0, z * 0.004, 4), lvl = Math.floor(n * 9) + (d > RIFT_LAND - 60 ? -1 : 0); return lvl * 4 + (sHash(q, r, 3) > 0.97 ? 20 + sHash(q, r, 4) * 50 : 0) - Math.max(0, d - RIFT_LAND + 140) * 0.25; };
    for (let q = -N * 2; q <= N * 2; q++) for (let r = -N; r <= N; r++) { const h = hAt(q, r); if (h != null) R.hexH.set(q + ',' + r, h); }
    const NB = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
    for (const [key, h] of R.hexH) {
      const [q, r] = key.split(',').map(Number), x = hx * (q + r / 2), z = HEX * 1.5 * r, d = Math.hypot(x, z), lvl = Math.round(h / 4), col = hex(PAL[((lvl % 6) + 6) % 6]);
      const sides = [0, 1, 2, 3, 4, 5].map(k => { const nb = [[0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1], [1, 0]][k], nh = R.hexH.get((q + nb[0]) + ',' + (r + nb[1])); return nh == null ? -1e9 : o[1] + nh; }); void NB;
      hexPrism(land, o[0] + x, o[2] + z, HEX * 0.98, o[1] - 60 - d * 0.18, o[1] + h, col, shadeC(col, 0.55), glowC(mixC(col, [1, 1, 1, 1], 0.45)), sides);
    }
    R.solid(land); add(land.build(gl), 'world');
    R.floorAt = (x, z) => { x -= o[0]; z -= o[2]; const qf = (Math.sqrt(3) / 3 * x - z / 3) / HEX, rf = (2 / 3 * z) / HEX; let q = Math.round(qf), r = Math.round(rf), s = Math.round(-qf - rf); const dq = Math.abs(q - qf), dr = Math.abs(r - rf), ds = Math.abs(s + qf + rf); if (dq > dr && dq > ds) q = -r - s; else if (dr > ds) r = -q - s; const h = R.hexH.get(q + ',' + r); return h == null ? o[1] - 4000 : o[1] + h; };
    // big things on the land: a crystal spire in the middle, a pyramid, an arch of cubes, standing rings
    const dec = new MeshBuilder().collect(), F = (x, z) => R.floorAt(o[0] + x, o[2] + z) - o[1];
    dec.push(L(0, F(0, 0), 0)); for (let k = 0; k < 7; k++) { const a = k * 0.9, rr = k ? 14 : 0, hh = k ? 40 + k * 9 : 150; dec.push([Math.cos(a) * rr, 0, Math.sin(a) * rr], M4.rotZ(k ? 0.12 * Math.cos(a) : 0)); for (let s = 0; s < 6; s++) { const a0 = s / 6 * 6.2832, a1 = (s + 1) / 6 * 6.2832, w = k ? 5 : 11, P = (y, ww, aa) => [Math.cos(aa) * ww, y, Math.sin(aa) * ww]; const c = hex(PAL[(k + s) % 6]); dec.quad(P(0, w, a1), P(0, w, a0), P(hh * 0.86, w, a0), P(hh * 0.86, w, a1), shadeC(c, 0.8 + 0.2 * Math.cos(s))); dec.tri(P(hh * 0.86, w, a0), P(hh, 0, a0), P(hh * 0.86, w, a1), glowC(mixC(c, [1, 1, 1, 1], 0.4))); } dec.pop(); } dec.pop();
    dec.push(L(220, F(220, -260), -260)); shape(dec, 2, 70, hex('#ffd36a')); dec.pop();
    for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI, x = -260 + Math.cos(a) * 90, y = Math.sin(a) * 90; dec.push(L(x, F(-260, 160) + y + 8, 160), M4.rotZ(a)); shape(dec, 0, 9, hex(PAL[i % PAL.length])); dec.pop(); }
    for (let k = 0; k < 5; k++) { const a = k * 1.26 + 0.4, x = Math.cos(a) * 470, z = Math.sin(a) * 470; dec.push(L(x, F(x, z) + 46, z), M4.mul3(M4.rotY(-a), M4.rotX(Math.PI / 2))); dec.tor([0, 0, 0], 40, 4, 48, 8, (aa) => Math.cos(aa * 8) > 0.7 ? glowC(hex(PAL[k])) : hex('#e8eef7')); dec.pop(); }
    R.solid(dec); add(dec.build(gl));
    // shapes hanging in the sky, some of them turning slowly
    const sky = new MeshBuilder();
    for (let i = 0; i < 110; i++) { const a = sHash(i, 1, 7) * 6.2832, d = 900 + sHash(i, 2, 7) * 4200, y = 120 + sHash(i, 3, 7) * 2200; sky.push(L(Math.cos(a) * d, y, Math.sin(a) * d), M4.mul3(M4.rotY(i), M4.rotX(i * 0.7))); shape(sky, i % 4, 14 + sHash(i, 4, 7) * 70, hex(PAL[i % PAL.length])); sky.pop(); }
    add(sky.build(gl));
    for (let i = 0; i < 12; i++) { const m = new MeshBuilder(), a = i * 0.7 + 0.3, d = 1000 + i * 260, s = 40 + i * 9; if (i % 3 === 0) cubeFrame(m, s, 2.4, glowC(hex(PAL[i % PAL.length]))); else { shape(m, i % 4, s, hex(PAL[(i + 2) % PAL.length])); cubeFrame(m, s * 1.6, 1.4, glowC(hex(PAL[(i + 3) % PAL.length]))); } R.spin.push({ mesh: m.build(gl), p: L(Math.cos(a) * d, 300 + i * 120, Math.sin(a) * d), rot: t => M4.mul3(M4.rotY(t * (0.2 + i * 0.03)), M4.rotX(t * 0.13 * (i % 2 ? 1 : -1))), glow: 0.3 }); }
    // Tessaron, the cube planet: every face is a city of raised blocks with light shining up through the gaps.
    // Its top is a landing field: a flat pad in the middle where ships can set down, with towers round it.
    const tp = L(...TESS.p), H = TESS.h, cube = new MeshBuilder().collect(), FACE = [I3, M4.rotX(Math.PI), M4.rotX(Math.PI / 2), M4.rotX(-Math.PI / 2), M4.rotZ(Math.PI / 2), M4.rotZ(-Math.PI / 2)], FC = ['#5ff0e0', '#ff7ad9', '#9a7bff', '#ffd36a', '#7affa0', '#6ab8ff'];
    R.tessPad = 150;
    FACE.forEach((Fm, f) => {
      cube.push(tp, Fm); const base = hex(FC[f]), Nn = 20, cs = H * 2 / Nn;
      cube.box(-H, H - 6, -H, H, H, H, glowC(mixC(base, [1, 1, 1, 1], 0.3)), false, f !== 0);
      for (let i = 0; i < Nn; i++) for (let j = 0; j < Nn; j++) { const x0 = -H + i * cs + 2, z0 = -H + j * cs + 2, cx = x0 + cs / 2 - 2, cz = z0 + cs / 2 - 2; if (f === 0 && Math.abs(cx) < R.tessPad && Math.abs(cz) < R.tessPad) continue;
        const hh = 4 + Math.pow(sHash(i, j, f + 11), 2.2) * (f === 0 ? 46 : 70); cube.box(x0, H, z0, x0 + cs - 4, H + hh, z0 + cs - 4, shadeC(mixC(base, [0.2, 0.2, 0.3, 1], 0.55), 0.8 + 0.4 * sHash(i, j, f)), true, f !== 0);
        if (sHash(i, j, f + 3) > 0.6) for (let w = 0; w < 3; w++) cube.box(x0 - 0.2, H + hh * (0.25 + w * 0.25), z0 + 2, x0, H + hh * (0.25 + w * 0.25) + 1.2, z0 + cs - 6, glowC(hex('#fff2c8')), false, true); }
      if (f === 0) { const P2 = R.tessPad; cube.box(-P2, H, -P2, P2, H + 2, P2, hex('#3a3e52')); for (let k = -3; k <= 3; k++) { cube.box(k * P2 / 3.5 - 1, H + 2, -P2, k * P2 / 3.5 + 1, H + 2.1, P2, glowC(hex(FC[(k + 6) % 6])), false, true); cube.box(-P2, H + 2, k * P2 / 3.5 - 1, P2, H + 2.1, k * P2 / 3.5 + 1, glowC(hex(FC[(k + 7) % 6])), false, true); }
        cube.cyl(0, H + 2.1, 0, 40, 40, 0.2, 40, glowC(hex('#ffffff')), false); cube.cyl(0, H + 2.15, 0, 37, 37, 0.2, 40, hex('#3a3e52'), false);
        for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { cube.box(x * P2 - 12, H, z * P2 - 12, x * P2 + 12, H + 160, z * P2 + 12, hex('#e8eef7')); cube.box(x * P2 - 12.5, H + 140, z * P2 - 12.5, x * P2 + 12.5, H + 150, z * P2 + 12.5, glowC(hex(FC[(x + z + 4) % 6])), false, true); } }
      cube.pop();
    });
    R.solid(cube); add(cube.build(gl));
    R.tessTop = tp[1] + H + 2;
    for (let k = 0; k < 3; k++) { const ring = new MeshBuilder(); for (let i = 0; i < 48; i++) { const a = i / 48 * 6.2832; ring.push([Math.cos(a) * H * 2.1, 0, Math.sin(a) * H * 2.1], M4.rotY(-a)); shape(ring, i % 2 ? 2 : 1, 22, hex(FC[(k * 2 + i) % 6])); ring.pop(); } const tilt = [I3, M4.rotX(Math.PI / 2), M4.rotZ(Math.PI / 2)][k]; R.spin.push({ mesh: ring.build(gl), p: tp, rot: t => M4.mul3(tilt, M4.rotY(t * (0.05 + k * 0.02) * (k % 2 ? -1 : 1))), glow: 0.2 }); }
    // its moon is a pyramid going round it
    const moon = new MeshBuilder(); moon.push([H * 3.4, 0, 0]); shape(moon, 2, 110, hex('#ff7ad9')); moon.pop(); R.spin.push({ mesh: moon.build(gl), p: tp, rot: t => M4.rotY(t * 0.03), glow: 0.1 });
    // the prism star that lights it all
    const star = new MeshBuilder(); shape(star, 1, 420, glowC([1, 0.85, 1])); R.spin.push({ mesh: star.build(gl), p: L(...RIFT_STAR), rot: t => M4.rotY(t * 0.2), glow: 1 }); R.sunAt = L(...RIFT_STAR);
    // the way back to space: another tear
    R.backL = [1, 2, 3].map(k => { const m = new MeshBuilder(); m.lowpoly = false; ripLayer(m, k); if (k === 1) ripTeeth(m, 30, 4); return m.build(gl); });
    R.backP = L(...RIFT_BACK.p);
    R.drawFar = (G, c, t) => { G.flat(1); G.tex(0); G.mat(0, 0, 0); const M = M4.mul3(M4.rotX(Math.PI / 2), I3); R.backL.forEach((m, k) => G.draw(m, M4.model(R.backP, M4.mul3(M, M4.rotY(t * (0.3 + k * 0.25) * (k % 2 ? -1 : 1))), RIFT_BACK.r), 1, null, 0.6)); };
    for (let k = 0; k < 8; k++) R.lights.push({ p: L(Math.cos(k * 0.8) * 300, 40, Math.sin(k * 0.8) * 300), r: 200, c: [[0.5, 1, 0.95], [1, 0.5, 0.9], [0.7, 0.6, 1]][k % 3] });
    R.lights.push({ p: [tp[0], tp[1] + H + 30, tp[2]], r: 400, c: [1, 0.95, 1] });
    for (let k = 0; k < 14; k++) { const a = k * 0.63, d = 60 + k * 30, x = Math.cos(a) * d, z = Math.sin(a) * d; R.item('prism' + k, 'gem', x, R.floorAt(o[0] + x, o[2] + z) - o[1] + 1.2, z); }
    R.start = L(0, 300, 1350);
  }
}
const nrm3 = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
// where something far away is drawn: pulled toward the camera so it fits in view, and shrunk by the same amount
function farAt(eye, p, r, lim = 7000) { const d = Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]), k = Math.min(1, lim / (d + r)); return { p: [eye[0] + (p[0] - eye[0]) * k, eye[1] + (p[1] - eye[1]) * k, eye[2] + (p[2] - eye[2]) * k], s: r * k, d }; }
// a flat thing turned to face the camera
const facing = (eye, p) => M4.aim(nrm3([eye[0] - p[0], eye[1] - p[1], eye[2] - p[2]]));
function drawOrbitFar(R, G, c, t) {
  const eye = c.eye, Z = M4.rotX(Math.PI / 2); // turns a +y facing disc to face +z... used with aim (aim gives a +y axis)
  G.fog(0); G.tex(0); G.flat(0);
  const SOLG = !!(window.NAUTIC_SOLAR && G.isThree); // the sun, planets and their air are drawn by solar.js
  if (SOLG && SOL.insideGiant(eye)) return; // inside Vaelor there is only gas
  // the sun
  let f = farAt(eye, R.sunAt, SUN_R); G.mat(0, 0, 0); if (!SOLG) G.draw(R.sunM, M4.model(f.p, M4.rotY(t * 0.01), f.s), 1, null, 1);
  // planets and the moon
  G.mat(0, 0.12, 0.25);
  SPACE_PLANETS.forEach((P, k) => { if (!P.mesh) return; f = farAt(eye, P.at, P.r * 1.1); P.drawn = f; const s = f.s / 1.1, rot = M4.rotY(t * P.spin);
    G.draw(P.mesh, M4.model(f.p, rot, s), 1, null, 0);
    if (P.moon) { const m = farAt(eye, P.moonAt, P.moonR); G.draw(P.moon, M4.model(m.p, rot, m.s)); } });
  // see-through things: clouds, glowing air, the sun's glow, rings, nebula, dust
  G.blend(true); G.depthWrite(false); G.mat(0, 0, 0);
  for (const n of R.neb) { const p = [eye[0] + n.d[0] * 6800, eye[1] + n.d[1] * 6800, eye[2] + n.d[2] * 6800]; G.draw(R.nebM, M4.model(p, M4.mul3(facing(eye, p), Z), n.s), n.a * 2, n.c, 1); }
  f = farAt(eye, R.sunAt, SUN_R); if (!SOLG) { const M = M4.mul3(facing(eye, f.p), Z); G.draw(R.corona2M, M4.model(f.p, M, f.s), 1, null, 1); G.draw(R.coronaM, M4.model(f.p, M, f.s), 1, null, 1); }
  { const b = farAt(eye, R.sunAt, BELT.d + BELT.w), bd = Math.abs(Math.hypot(eye[0] - R.o[0], eye[2] - R.o[2]) - BELT.d), bk = SOLG ? Math.min(1, Math.max(0, (bd - 12000) / 40000 + Math.abs(eye[1] - R.o[1]) / 60000)) : 1; // the dust haze fades out near the belt, where the rocks take over
    if (bk > 0.01) G.draw(R.beltM, M4.model(b.p, I3, b.s * BELT.d / (BELT.d + BELT.w)), bk, null, 0.2); }
  G.mat(0, 0.1, 0.2);
  SPACE_PLANETS.forEach(P => { if (!P.mesh) return; const fp = P.drawn, s = fp.s / 1.1, d = fp.d;
    if (P.cloud) G.draw(P.cloud, M4.model(fp.p, M4.rotY(t * P.spin * 1.4), s * 1.012));
    if (P.ring) G.draw(P.ring, M4.model(fp.p, M4.mul3(M4.rotZ(0.25), M4.rotX(0.15)), s), 1, null, 0.3);
    // the edge of the air: a soft ring round where the planet's outline is, from wherever you look
    const k = s / P.r, dd = d * k, sr = s * Math.sqrt(Math.max(0.0001, 1 - (s * s) / (dd * dd))), off = (s * s) / dd, dir = nrm3([eye[0] - fp.p[0], eye[1] - fp.p[1], eye[2] - fp.p[2]]);
    const hp = [fp.p[0] + dir[0] * off, fp.p[1] + dir[1] * off, fp.p[2] + dir[2] * off]; G.mat(0, 0, 0); G.draw(P.halo, M4.model(hp, M4.mul3(M4.aim(dir), Z), sr), 1, null, 1); G.mat(0, 0.1, 0.2); });
  // the Rip
  { const rf = farAt(eye, R.ripP, RIP.r * 1.4), s = rf.s / 1.4; G.mat(0, 0, 0);
    R.ripL.forEach((m, k) => G.draw(m, M4.model(rf.p, M4.mul3(R.ripAim, M4.rotY(t * (0.15 + k * 0.12) * (k % 2 ? -1 : 1))), s), 1, null, 0.7));
    G.draw(R.ripArcs[Math.floor(t * 9) % 5], M4.model(rf.p, M4.mul3(R.ripAim, M4.rotY(t * 0.4)), s), 1, null, 1);
    G.draw(R.ripHalo, M4.model(rf.p, M4.mul3(R.ripAim, I3), s * 1.25), 1, null, 1); }
  G.depthWrite(true); G.blend(false); G.fog();
  // asteroids near you (made in patches along the belt)
  drawBelt(R, G, c, t);
}
// ---------- the asteroid belt: patches of tumbling rocks made as you get near ----------
const BELT_CELL = 900;
function beltCell(R, i, gl) {
  let C = R.beltCells.get(i); if (C) return C;
  const n = Math.round(2 * Math.PI * BELT.d / BELT_CELL), a0 = i / n * 2 * Math.PI, mb = new MeshBuilder(), rocks = [];
  for (let q = 0; q < 16; q++) { const a = a0 + sHash(i, q, 1) / n * 2 * Math.PI, d = BELT.d + (sHash(i, q, 2) - 0.5) * BELT.w * 1.6, y = (sHash(i, q, 3) - 0.5) * BELT.h * 2, s = 6 + Math.pow(sHash(i, q, 4), 3) * 140, p = [R.o[0] + Math.cos(a) * d, R.o[1] + y, R.o[2] + Math.sin(a) * d];
    const tone = sHash(i, q, 5); mb.ico(p[0], p[1], p[2], [s, s * (0.55 + sHash(i, q, 6) * 0.4), s * (0.75 + sHash(i, q, 7) * 0.3)], s > 60 ? 3 : 2, (x, y2, z) => rockC(shadeC(hex(tone > 0.66 ? '#7a6a5e' : tone > 0.33 ? '#8a8480' : '#5e5a58'), 0.62 + 0.38 * (y2 * 0.5 + 0.5) + (sFbm(x * 3 + q, y2 * 3, z * 3, 3) - 0.5) * 0.3)), false, null, (x, y2, z) => 0.22 * (sFbm(x * 2.2 + q, y2 * 2.2 + i, z * 2.2, 3) - 0.5) + 0.06 * Math.sin(x * 9 + q));
    rocks.push([p, s * 0.8]); }
  C = { mesh: mb.build(gl), rocks, p: [R.o[0] + Math.cos(a0) * BELT.d, R.o[1], R.o[2] + Math.sin(a0) * BELT.d] }; R.beltCells.set(i, C);
  if (R.beltCells.size > 40) { const k = R.beltCells.keys().next().value, old = R.beltCells.get(k); gl.free(old.mesh); R.beltCells.delete(k); }
  return C;
}
function beltNear(R, p, gl, fn) {
  const dx = p[0] - R.o[0], dz = p[2] - R.o[2], d = Math.hypot(dx, dz); if (Math.abs(d - BELT.d) > 7000) return;
  const n = Math.round(2 * Math.PI * BELT.d / BELT_CELL), a = (Math.atan2(dz, dx) + 2 * Math.PI) % (2 * Math.PI), i0 = Math.floor(a / (2 * Math.PI) * n);
  for (let k = -8; k <= 8; k++) fn(beltCell(R, (i0 + k + n) % n, gl));
}
function drawBelt(R, G, c, t) { G.flat(1); G.tex(2); G.mat(0, 0.1, 0.1); beltNear(R, c.eye, G, C => { if (Math.hypot(C.p[0] - c.eye[0], C.p[2] - c.eye[2]) < 8200) G.draw(C.mesh); }); G.tex(0); }

// ---------- space stations: things you build in space (saved on this device) ----------
// every part: name, cost, a picture colour, how to build it (solid mb, see-through cl, decorations dm) and its size
const ST = { white: hex('#e4e8ee'), grey: hex('#9aa0aa'), dark: hex('#3e434e'), steel: hex('#c4c8d0'), panel: hex('#1e3266'), gold: hex('#d8a83a') };
function stTruss(mb, a, b, w, col) { // a square lattice beam from a to b
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d); mb.push(a, M4.aim(d));
  for (const [x, z] of [[-w, -w], [w, -w], [w, w], [-w, w]]) mb.box(x - 0.12, 0, z - 0.12, x + 0.12, L, z + 0.12, col);
  for (let y = 0; y < L - 0.1; y += w * 2) { mb.box(-w, y, -w - 0.08, w, y + 0.16, -w + 0.08, col); mb.box(-w, y, w - 0.08, w, y + 0.16, w + 0.08, col); mb.box(-w - 0.08, y, -w, -w + 0.08, y + 0.16, w, col); mb.box(w - 0.08, y, -w, w + 0.08, y + 0.16, w, col); }
  mb.pop();
}
const STATION_PARTS = {
  deck: { name: 'Deck', cost: 100, c: '#9aa4b8', stand: 0.6, f(mb, cl, C, dm) { mb.box(-10, -0.8, -10, 10, 0, 10, ST.grey); dm.box(-9.6, 0, -9.6, 9.6, 0.02, 9.6, hex('#5a5e68'), true, true); for (let i = -10; i <= 10; i += 5) for (const s of [-1, 1]) { mb.box(i - 0.12, 0, s * 10 - 0.12, i + 0.12, 1.3, s * 10 + 0.12, ST.steel); mb.box(s * 10 - 0.12, 0, i - 0.12, s * 10 + 0.12, 1.3, i + 0.12, ST.steel); } for (const s of [-1, 1]) { mb.box(-10, 1.2, s * 10 - 0.08, 10, 1.32, s * 10 + 0.08, ST.steel); mb.box(s * 10 - 0.08, 1.2, -10, s * 10 + 0.08, 1.32, 10, ST.steel); dm.box(-10, -0.5, s * 10.02 - 0.03, 10, -0.35, s * 10.02 + 0.03, glowC(hex('#5ff0e0')), false, true); } for (const [x, z] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) dm.sph([x, 1.5, z], 0.25, 8, glowC(hex('#ffd27a')), 0); } },
  tube: { name: 'Tunnel', cost: 120, c: '#c8ccd4', stand: 3.1, f(mb, cl, C, dm) { mb.push([0, 0, 0], M4.rotZ(Math.PI / 2)); mb.cyl(0, -12, 0, 3.2, 3.2, 24, 18, ST.white); for (let y = -12; y <= 12; y += 4) mb.cyl(0, y - 0.4, 0, 3.5, 3.5, 0.8, 18, ST.grey); mb.cyl(0, -12.6, 0, 3.6, 3.6, 0.6, 18, ST.dark); mb.cyl(0, 12, 0, 3.6, 3.6, 0.6, 18, ST.dark); mb.pop(); for (let x = -9; x <= 9; x += 4) for (const s of [-1, 1]) dm.box(x, 0.6, s * 3.22 - 0.02, x + 1.8, 1.6, s * 3.22 + 0.02, glowC(hex('#9ad8ff')), false, true); dm.box(-12, 3.28, -0.3, 12, 3.36, 0.3, glowC(hex('#ff5a5a')), false, true); } },
  hub: { name: 'Hub core', cost: 300, c: '#e8eef7', stand: 9.6, f(mb, cl, C, dm) { mb.ico(0, 0, 0, 8.5, 2, (x, y, z) => shadeC(ST.white, 0.82 + 0.18 * (y * 0.5 + 0.5))); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { mb.push([x * 8.8, 0, z * 8.8], M4.aim([x, 0, z])); mb.cyl(0, -1.4, 0, 3, 3, 2.6, 16, ST.grey); mb.cyl(0, 1.2, 0, 3.3, 3.3, 0.4, 16, ST.dark); dm.cyl(0, 1.6, 0, 2.6, 2.6, 0.02, 16, glowC(hex('#ffc45a')), false); mb.pop(); } mb.cyl(0, -0.5, 0, 8.7, 8.7, 1, 32, ST.grey); for (let k = 0; k < 16; k++) { const a = k / 16 * 6.2832; dm.box(Math.cos(a) * 8.72 - 0.3, -0.2, Math.sin(a) * 8.72 - 0.3, Math.cos(a) * 8.72 + 0.3, 0.2, Math.sin(a) * 8.72 + 0.3, glowC(hex('#5ff0e0')), false, true); } mb.cyl(0, 7.6, 0, 4.5, 4.5, 1.2, 18, ST.grey); mb.cyl(0, 8.8, 0, 0.4, 0.2, 5, 8, ST.steel); dm.sph([0, 14, 0], 0.5, 8, glowC(hex('#ff4a4a')), 0); } },
  solar: { name: 'Solar wings', cost: 200, c: '#3a6ad0', stand: 1.2, f(mb, cl, C, dm) { mb.box(-1.4, -1.4, -1.4, 1.4, 1.4, 1.4, ST.grey); stTruss(mb, [-1.4, 0, 0], [-22, 0, 0], 0.6, ST.steel); stTruss(mb, [1.4, 0, 0], [22, 0, 0], 0.6, ST.steel); for (const s of [-1, 1]) for (let q = 0; q < 3; q++) { const x0 = s * (3 + q * 6.4), x1 = s * (3 + q * 6.4 + 6); mb.box(Math.min(x0, x1), -0.1, -7, Math.max(x0, x1), 0.1, 7, ST.panel); for (let k = 0; k < 6; k++) dm.box(Math.min(x0, x1) + 0.1 + k, 0.11, -6.9, Math.min(x0, x1) + 0.16 + k, 0.13, 6.9, hex('#8ea4d8'), true, true); for (let z = -7; z <= 7; z += 1.75) dm.box(Math.min(x0, x1), 0.11, z - 0.03, Math.max(x0, x1), 0.13, z + 0.03, hex('#8ea4d8'), true, true); } } },
  beacon: { name: 'Beacon', cost: 80, c: '#ffd24a', stand: 5.6, f(mb, cl, C, dm) { mb.cyl(0, -1.2, 0, 1.8, 2.2, 1.2, 12, ST.dark); mb.cyl(0, 0, 0, 0.35, 0.35, 5, 8, ST.steel); for (let k = 0; k < 3; k++) mb.cyl(0, 1 + k * 1.4, 0, 0.6, 0.6, 0.2, 8, ST.grey); dm.ico(0, 5.6, 0, 1.2, 2, () => glowC(hex('#ffd24a'))); cl.sph([0, 5.6, 0], 2.6, 14, [1, 0.85, 0.3, 0.14], 0); } },
  cargo: { name: 'Cargo pods', cost: 150, c: '#e8743a', stand: 4.2, f(mb, cl, C, dm) { [['#e8743a', -5.5, -3.2], ['#3ab0e8', 0, -3.2], ['#7be36b', 5.5, -3.2], ['#ffd24a', -2.75, 3.2], ['#e83a6a', 2.75, 3.2]].forEach(([c, x, z]) => { const col = hex(c); mb.box(x - 2.5, -2.2, z - 2.9, x + 2.5, 2.2, z + 2.9, col); for (let k = -2; k <= 2; k++) mb.box(x - 2.55, -2, z + k * 1.1 - 0.07, x + 2.55, 2, z + k * 1.1 + 0.07, shadeC(col, 0.68), true, true); dm.box(x - 1, 0.6, z - 2.95, x + 1, 1.3, z - 2.92, SHC.warn, true, true); }); mb.box(-9, -2.8, -7, 9, -2.2, 7, ST.dark); mb.box(-3.5, 2.2, -4.5, 3.5, 4.4, 4.5, ST.grey); stTruss(mb, [-9, -2.5, 0], [9, -2.5, 0], 0.5, ST.steel); } },
  antenna: { name: 'Antenna dish', cost: 180, c: '#c8ccd4', stand: 1.2, f(mb, cl, C, dm) { mb.box(-2.4, -1.2, -2.4, 2.4, 1.2, 2.4, ST.dark); stTruss(mb, [0, 1.2, 0], [0, 10, 0], 0.5, ST.steel); mb.push([0, 11, 0], M4.rotX(0.6)); mb.lathe([[0.3, 0], [3.4, 0.7], [6.2, 2.2], [6.4, 2.5], [6.1, 2.4], [3.2, 0.9], [0.2, 0.25]], 28, ST.white, 0.15); mb.cyl(0, 0.4, 0, 0.12, 0.12, 4, 6, ST.steel); for (let k = 0; k < 3; k++) { const a = k / 3 * 6.2832; MB.tube(mb, [[Math.cos(a) * 5.8, 2.3, Math.sin(a) * 5.8], [0, 4.4, 0]], 0.06, 4, ST.steel); } dm.ico(0, 4.5, 0, 0.5, 1, () => glowC(hex('#ff5a5a'))); mb.pop(); } },
  tower: { name: 'Spire', cost: 400, c: '#9a7bff', stand: 1.2, f(mb, cl, C, dm) { mb.cyl(0, -1.4, 0, 7, 7, 2.4, 12, ST.dark); mb.cyl(0, 1, 0, 4.6, 1.4, 42, 12, ST.white); for (let y = 6; y < 40; y += 5) dm.cyl(0, y, 0, 4.8 - y * 0.08, 4.8 - y * 0.08, 0.6, 12, glowC(hex('#9a7bff')), false); dm.ico(0, 45, 0, 2, 2, () => glowC(hex('#ff9ad8'))); cl.sph([0, 45, 0], 5, 14, [1, 0.6, 0.9, 0.12], 0); } },
  lab: { name: 'Science lab', cost: 700, c: '#5ff0e0', stand: 7.6, f(mb, cl, C, dm) { mb.box(-11, -2.4, -6, 11, 7, 6, ST.white); dm.box(-11.05, 1.8, -6.05, 11.05, 4.2, 6.05, glowC(hex('#9ad8ff')), false, true); for (let x = -9; x <= 9; x += 3) dm.box(x - 0.15, 1.7, -6.1, x + 0.15, 4.3, 6.1, ST.grey); mb.box(-11.1, 6.8, -6.1, 11.1, 7.4, 6.1, ST.dark); mb.push([6, 7.4, 0], M4.rotZ(-0.7)); mb.cyl(0, 0, 0, 1.5, 1.5, 9, 14, hex('#3a3f55')); mb.cyl(0, 9, 0, 1.8, 1.8, 0.6, 14, ST.grey); dm.cyl(0, 9.6, 0, 1.4, 1.4, 0.02, 14, glowC(hex('#5ff0e0')), false); mb.pop(); for (const s of [-1, 1]) mb.cyl(s * 11.5, -1, 0, 2.2, 2.2, 1.2, 12, ST.dark); } },
  reactor: { name: 'Reactor', cost: 900, c: '#ff8a3a', stand: 14.2, f(mb, cl, C, dm) { mb.cyl(0, -2.4, 0, 8.4, 8.4, 2.4, 24, ST.dark); mb.cyl(0, 0, 0, 6, 6, 14, 24, ST.steel); for (let y = 1.8; y < 14; y += 3.2) dm.cyl(0, y, 0, 6.3, 6.3, 1, 24, glowC(hex('#ff8a3a')), false); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.2832; mb.push([Math.cos(a) * 7.4, 7, Math.sin(a) * 7.4], M4.rotY(-a)); mb.box(-0.2, -7, -1.6, 0.2, 7, 1.6, ST.grey); mb.pop(); } mb.cyl(0, 14, 0, 6.4, 6.4, 0.3, 24, ST.grey); cl.cyl(0, 14.3, 0, 5, 3, 6, 18, [1, 0.6, 0.3, 0.12], false); } },
  dome: { name: 'Garden dome', cost: 600, c: '#7be36b', stand: 0.4, f(mb, cl, C, dm) { mb.cyl(0, -1.8, 0, 13, 13, 1.8, 32, ST.grey); mb.cyl(0, -0.02, 0, 12.4, 12.4, 0.4, 32, hex('#5aae4a')); leafyTree(dm, 3, 0.4, 1, 1.3, '#4f9e48', 0.3); leafyTree(dm, -5, 0.4, -3, 1.1, '#5aae4a', 0.7); leafyTree(dm, -1, 0.4, 6, 0.9, '#4a9040', 0.5); for (let k = 0; k < 8; k++) flowers(dm, Math.cos(k) * 8, 0.4, Math.sin(k) * 8, k * 0.17); cl.push([0, 0.4, 0]); cl.lathe([[12.5, 0], [12.3, 3.6], [10.8, 7.8], [7.2, 11.4], [0, 13.2]], 32, [0.7, 0.9, 1, 0.14]); cl.pop(); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.2832; MB.tube(dm, [[Math.cos(a) * 12.5, 0.4, Math.sin(a) * 12.5], [Math.cos(a) * 10.8, 8.2, Math.sin(a) * 10.8], [Math.cos(a) * 4, 12.8, Math.sin(a) * 4], [0, 13.6, 0]], 0.12, 4, ST.white); } } },
  dock: { name: 'Ship dock', cost: 800, c: '#ffc45a', stand: 0.4, f(mb, cl, C, dm) { mb.box(-30, -2, -30, 30, 0, 30, hex('#4a4e58')); for (let x = -28; x <= 28; x += 4) dm.box(x - 0.05, 0, -30, x + 0.05, 0.02, 30, hex('#3a3e46'), true, true); dm.box(-10, 0, -16, -8.5, 0.05, 16, SHC.warn, true, true); dm.box(8.5, 0, -16, 10, 0.05, 16, SHC.warn, true, true); for (let k = 0; k < 24; k++) { const a = k / 24 * 6.2832; dm.ico(Math.cos(a) * 27, 0.4, Math.sin(a) * 27, 0.5, 1, () => glowC(hex(k % 2 ? '#5ff0e0' : '#ffc45a'))); } mb.box(24, 0, 24, 30, 18, 30, ST.white); dm.box(23.6, 14, 23.6, 30.4, 17, 30.4, glowC(hex('#9ad8ff')), false, true); stTruss(mb, [-30, -1, -30], [30, -1, -30], 0.6, ST.steel); stTruss(mb, [-30, -1, 30], [30, -1, 30], 0.6, ST.steel); } },
  hangar: { name: 'Hangar bay', cost: 1200, c: '#8a94a8', stand: 18.4, f(mb, cl, C, dm) { mb.box(-24, -1.4, -16, 24, 0, 16, hex('#4a4e58')); mb.box(-24, 0, 15, 24, 18, 16, ST.white); for (const s of [-1, 1]) mb.box(s * 24 - 1.4, 0, -16, s * 24, 18, 15, ST.white); mb.box(-24, 18, -16, 24, 18.6, 16, ST.grey); for (const s of [-1, 1]) dm.box(s * 23.4 - 0.3, 0, -16.1, s * 23.4 + 0.3, 18, -15.7, glowC(hex('#ffc45a')), false, true); dm.box(-24, 17.4, -16.1, 24, 18, -15.7, glowC(hex('#ffc45a')), false, true); for (let x = -18; x <= 18; x += 6) dm.box(x - 1.4, 17.9, -10, x + 1.4, 17.95, 10, glowC(hex('#fff2d8')), false, true); cl.box(-22.6, 0.1, -16, 22.6, 17.4, -15.9, [0.6, 0.85, 1, 0.08]); } },
  ring: { name: 'Habitat ring', cost: 1500, c: '#e8eef7', stand: 7.6, f(mb, cl, C, dm) { mb.ico(0, 0, 0, 7, 2, () => ST.steel); mb.cyl(0, 7, 0, 3.6, 3.6, 0.8, 14, ST.grey); mb.tor([0, 0, 0], 44, 5.6, 96, 16, (a, b) => Math.sin(b) > 0.25 && Math.cos(a * 24) > 0 ? glowC(hex('#9ad8ff')) : ST.white); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.2832; mb.push([0, 0, 0], M4.rotY(a)); stTruss(mb, [6, 0, 0], [39, 0, 0], 0.8, ST.steel); mb.pop(); } } },
  gate: { name: 'Star gate', cost: 2500, c: '#ff7ad9', stand: 1.2, f(mb, cl, C, dm) { mb.push([0, 32, 0], M4.rotX(Math.PI / 2)); mb.tor([0, 0, 0], 30, 3.2, 96, 14, (a, b) => Math.cos(a * 16) > 0.6 ? glowC(hex('#ff7ad9')) : ST.dark); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.2832; mb.box(Math.cos(a) * 30 - 2.4, Math.sin(a) * 30 - 2.4, -4, Math.cos(a) * 30 + 2.4, Math.sin(a) * 30 + 2.4, 4, ST.grey); } mb.pop(); mb.box(-10, -1.4, -4, 10, 1.4, 4, hex('#4a4e58')); cl.push([0, 32, 0], M4.rotX(Math.PI / 2)); for (let j = 0; j < 5; j++) cl.cyl(0, -0.05 + j * 0.02, 0, 26.5 - j * 4.6, 26.5 - j * 4.6, 0.02, 48, [0.8, 0.4, 1, 0.1], false); cl.pop(); } },
  mirror: { name: 'Star mirror', cost: 5000, c: '#ffe8a0', stand: 1.2, f(mb, cl, C, dm) { mb.box(-2.4, -1.2, -2.4, 2.4, 1.2, 2.4, ST.dark); stTruss(mb, [0, 1.2, 0], [0, 26, 0], 0.7, ST.steel); mb.push([0, 36, 0], M4.rotX(0.9)); for (let q = -4; q <= 4; q++) for (let r = -4; r <= 4; r++) { if (Math.abs(q + r) > 4) continue; const x = 7.6 * (q + r / 2), z = 6.6 * r; hexPrism(mb, x, z, 3.6, -0.3, 0, smoothC([0.95, 0.92, 0.8]), ST.grey, glowC(hex('#ffe8a0'))); } mb.pop(); } },
};
// stations are saved on this device, in metres from the middle of space
function stationList() { try { const l = JSON.parse(localStorage.getItem('nautic.stations2') || '[]'); return Array.isArray(l) ? l.filter(p => Array.isArray(p) && STATION_PARTS[p[0]]).slice(0, 400) : []; } catch (e) { return []; } }
function saveStations(l) { try { localStorage.setItem('nautic.stations2', JSON.stringify(l)); } catch (e) {} }
function buildStations(R, gl) {
  const o = R.o, mb = new MeshBuilder().collect(), cl = new MeshBuilder(), dm = new MeshBuilder(), C = h => hex(h);
  mb.lowpoly = false; dm.lowpoly = false; cl.lowpoly = false;
  R.stands = []; R.stLights = [];
  for (const [k, x, y, z, yaw] of stationList()) {
    const P = STATION_PARTS[k], at = [o[0] + x, o[1] + y, o[2] + z], Rm = M4.rotY(yaw || 0);
    mb.push(at, Rm); cl.push(at, Rm); dm.push(at, Rm); P.f(mb, cl, C, dm); mb.pop(); cl.pop(); dm.pop();
    R.stands.push([at[0], at[1] + P.stand + 1, at[2]]); R.stLights.push({ p: [at[0], at[1] + P.stand + 2, at[2]], r: 40, c: [0.8, 0.9, 1] });
  }
  for (const m of [R.stMesh, R.stClear, R.stDeco]) if (m) gl.free(m);
  R.stMesh = mb.build(gl); R.stClear = cl.build(gl); R.stDeco = dm.build(gl); R.sgrid = new TriGrid(); if (mb.tris.length) R.sgrid.add(mb.tris, { k: 'st' });
  R.lights = R.lights.filter(l => !l.st).concat(R.stLights.slice(0, 40).map(l => ({ ...l, st: 1 })));
}
// the ground under a ship in the Prism Reach: hexagon tops, or Tessaron's landing field
function riftGround(R, x, z) {
  let g = R.floorAt ? R.floorAt(x, z) : -1e9; const tp = [R.o[0] + TESS.p[0], R.o[2] + TESS.p[2]];
  if (Math.abs(x - tp[0]) < TESS.h && Math.abs(z - tp[1]) < TESS.h) g = Math.max(g, Math.abs(x - tp[0]) < R.tessPad && Math.abs(z - tp[1]) < R.tessPad ? R.tessTop : R.tessTop + 60);
  return g;
}
// where you can stand near a spot in space: a station part, the Prism Reach land, or Tessaron's top
function spaceStandNear(R, p) {
  let best = null, bd = 300;
  for (const s of R.stands || []) { const d = Math.hypot(s[0] - p[0], s[1] - p[1], s[2] - p[2]); if (d < bd) { bd = d; best = s; } }
  if (R.kind === 'rift') { const g = riftGround(R, p[0], p[2]); if (g > R.o[1] - 3000 && p[1] - g < 600) best = [p[0], g + 1.5, p[2]]; }
  return best;
}
