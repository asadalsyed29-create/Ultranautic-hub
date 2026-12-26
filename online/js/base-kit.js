// Underground bases: every room, hall, way in and out, special room and piece of stuff a player can put in their base,
// and the builder that turns a base plan into textured meshes and walls you bump into. Used by js/bases.js.
// A base is a grid of BK.N x BK.N cells, each BK.C metres across. Pieces take 1 or more cells and can be turned.
const BK = { N: 9, C: 10, H: 4.4, HH: 3.6, LV: 6, Y: -700, T: 0.15, DW: 1.25, DH: 3.0 }; // LV: from one floor to the next one down
// surface textures by layer (js/textures.js TEX_LAYERS): tex(10 + layer)
const BK_MATS = { wood: 16, plaster: 20, brick: 17, metal: 18, rock: 13, deck: 23, hull: 22, dirt: 21, leaf: 15, bark: 14, sand: 11, plain: 0, glass: 0 };
const BKc = h => hex(h);
const BK_SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // N E S W
const BK_ANG = [0, -Math.PI / 2, Math.PI, Math.PI / 2]; // turns a frame so its -z points to that side

// a kit: one mesh per surface (so each gets its own texture) plus the solid boxes you bump into
class BKit {
  constructor(collide = true) { this.m = {}; for (const k in BK_MATS) this.m[k] = new MeshBuilder(); this.c = new MeshBuilder(); if (collide) this.c.collect(); this.lights = []; this.pads = []; this.rnd = 1; }
  push(p, R, s) { for (const k in this.m) this.m[k].push(p, R, s); this.c.push(p, R, s); return this; }
  pop() { for (const k in this.m) this.m[k].pop(); this.c.pop(); return this; }
  at(q) { return this.c.tf(q); }
  r() { this.rnd = (this.rnd * 16807) % 2147483647; return this.rnd / 2147483647; }
  slope(a, b, c, d) { this.c.quad(a, b, c, d, [0, 0, 0, 1], true); } // a solid slope you can roll on (stairs)
  solid(x0, y0, z0, x1, y1, z1) { this.c.box(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1), [0, 0, 0, 1]); }
  box(m, x0, y0, z0, x1, y1, z1, col, solid) { this.m[m].box(x0, y0, z0, x1, y1, z1, typeof col === 'string' ? BKc(col) : col); if (solid) this.solid(x0, y0, z0, x1, y1, z1); }
  rbox(m, x0, y0, z0, x1, y1, z1, col) { this.m[m].rbox(x0, y0, z0, x1, y1, z1, typeof col === 'string' ? BKc(col) : col); }
  cyl(m, x, y, z, r0, r1, h, seg, col, caps = true) { this.m[m].cyl(x, y, z, r0, r1, h, seg, typeof col === 'string' ? BKc(col) : col, caps); }
  sph(m, c, r, seg, col, g = 0.2) { this.m[m].sph(c, r, seg, typeof col === 'string' ? BKc(col) : col, g); }
  lathe(m, p, seg, col, g = 0) { this.m[m].lathe(p, seg, typeof col === 'string' ? BKc(col) : col, g); }
  tor(m, c, R, r, a, b, col) { this.m[m].tor(c, R, r, a, b, typeof col === 'string' ? BKc(col) : col); }
  tube(m, pts, r, seg, col) { MB.tube(this.m[m], pts, r, seg, typeof col === 'string' ? BKc(col) : col); }
  ico(m, x, y, z, r, sub, colFn, wob) { this.m[m].ico(x, y, z, r, sub, colFn, false, null, wob); }
  tri(m, a, b, c, col) { this.m[m].tri(a, b, c, typeof col === 'string' ? BKc(col) : col, true); }
  quad(m, a, b, c, d, col) { this.m[m].quad(a, b, c, d, typeof col === 'string' ? BKc(col) : col, true); }
  light(p, r, c) { this.lights.push({ p: this.at(p), r, c }); }
  pad(kind, p, extra) { const e = Object.assign({}, extra || {}); if (e.spawn) e.spawn = this.at(e.spawn); this.pads.push(Object.assign({ kind, p: this.at(p) }, e)); }
  build(gl) { const out = {}; for (const k in this.m) if (this.m[k].i.length) out[k] = this.m[k].build(gl); return out; }
}
const glowH = h => glowC(BKc(h));
const glassC = (h, a = 0.16) => { const c = BKc(h); c[3] = a; return c; };

// ---------- stuff: furniture and special things (b = half width, half depth, height; their back is at +z) ----------
const BK_STUFF = {
  // the ship decorations (js/ships.js DECOR) work in a base too
  ...Object.fromEntries(Object.entries(typeof DECOR !== 'undefined' ? DECOR : {}).map(([k, d]) => [k, { name: d.name, cat: 'stuff', b: d.b, light: d.light, f(K) { d.f(K.m.plain, h => BKc(h)); } }])),
  armchair: { name: 'Armchair', cat: 'stuff', b: [0.55, 0.5, 1], f(K) { const a = '#7a3a34'; K.rbox('plain', -0.5, 0.18, -0.45, 0.5, 0.5, 0.45, a); K.rbox('plain', -0.5, 0.45, 0.22, 0.5, 1.1, 0.48, shadeC(BKc(a), 0.86)); for (const s of [-1, 1]) K.rbox('plain', s * 0.5 - 0.11, 0.18, -0.45, s * 0.5 + 0.11, 0.72, 0.48, shadeC(BKc(a), 0.9)); K.rbox('plain', -0.38, 0.48, -0.4, 0.38, 0.6, 0.2, shadeC(BKc(a), 1.1)); for (const x of [-0.42, 0.42]) for (const z of [-0.38, 0.4]) K.cyl('wood', x, 0, z, 0.04, 0.03, 0.18, 6, '#4a2e1e'); } },
  bookcase: { name: 'Bookcase', cat: 'stuff', b: [0.95, 0.22, 2.3], f(K) { const w = '#5e3e28'; K.box('wood', -0.95, 0, -0.22, -0.88, 2.3, 0.22, w); K.box('wood', 0.88, 0, -0.22, 0.95, 2.3, 0.22, w); K.box('wood', -0.95, 0, 0.18, 0.95, 2.3, 0.22, shadeC(BKc(w), 0.8)); K.box('wood', -0.98, 2.3, -0.25, 0.98, 2.38, 0.25, w);
    const cols = ['#7a2a2a', '#2a4a6a', '#3a5a32', '#c8a050', '#6a3a6a', '#d8d0c0', '#3a3a48', '#a85a2a'];
    for (let k = 0; k < 5; k++) { const y = 0.06 + k * 0.45; K.box('wood', -0.88, y, -0.22, 0.88, y + 0.04, 0.18, w); if (k === 4) continue; let x = -0.84; while (x < 0.8) { const bw = 0.05 + K.r() * 0.06, bh = 0.26 + K.r() * 0.12, lean = K.r() < 0.08; if (lean) { x += 0.1; continue; } K.box('plain', x, y + 0.04, -0.17 + K.r() * 0.04, Math.min(0.86, x + bw), y + 0.04 + bh, 0.15, cols[Math.floor(K.r() * cols.length)]); x += bw + 0.008; } } } },
  coffee: { name: 'Coffee table', cat: 'stuff', b: [0.7, 0.4, 0.45], f(K) { K.box('wood', -0.7, 0.38, -0.4, 0.7, 0.45, 0.4, '#6a4430'); for (const x of [-0.6, 0.6]) for (const z of [-0.3, 0.3]) K.box('wood', x - 0.04, 0, z - 0.04, x + 0.04, 0.38, z + 0.04, '#4a2e1e'); K.box('wood', -0.6, 0.12, -0.3, 0.6, 0.15, 0.3, '#5a3a28'); K.cyl('plain', 0.25, 0.45, -0.1, 0.06, 0.05, 0.1, 10, '#e8e4dc'); K.box('plain', -0.4, 0.45, -0.2, -0.05, 0.49, 0.05, '#2a4a6a'); } },
  desk: { name: 'Desk', cat: 'stuff', b: [0.8, 0.4, 1.4], f(K) { const w = '#7a5236'; K.box('wood', -0.8, 0.74, -0.4, 0.8, 0.8, 0.4, w); K.box('wood', 0.3, 0, -0.38, 0.78, 0.74, 0.38, shadeC(BKc(w), 0.9)); for (let k = 0; k < 3; k++) K.box('metal', 0.5, 0.15 + k * 0.22, -0.39, 0.58, 0.18 + k * 0.22, -0.38, '#c8a050'); K.box('wood', -0.78, 0, -0.38, -0.72, 0.74, 0.38, w); K.box('wood', -0.78, 0.6, 0.32, 0.3, 0.74, 0.38, shadeC(BKc(w), 0.85));
    K.cyl('metal', -0.5, 0.8, 0.2, 0.08, 0.08, 0.02, 10, '#3a3a40'); K.tube('metal', [[-0.5, 0.82, 0.2], [-0.45, 1.15, 0.1], [-0.3, 1.25, -0.05]], 0.015, 6, '#3a3a40'); K.lathe('plain', [[0.02, 1.1], [0.1, 1.15], [0.12, 1.26], [0.02, 1.27]], 12, glowH('#ffe2a0')); K.box('plain', -0.2, 0.8, -0.25, 0.15, 0.81, 0.0, '#f4f0e6'); } },
  wardrobe: { name: 'Wardrobe', cat: 'stuff', b: [0.8, 0.32, 2.2], f(K) { const w = '#6a4a34'; K.box('wood', -0.8, 0.05, -0.32, 0.8, 2.15, 0.32, w); K.box('wood', -0.84, 2.15, -0.35, 0.84, 2.25, 0.35, shadeC(BKc(w), 0.85)); K.box('wood', -0.76, 0.12, -0.33, -0.02, 2.08, -0.31, shadeC(BKc(w), 1.08)); K.box('wood', 0.02, 0.12, -0.33, 0.76, 2.08, -0.31, shadeC(BKc(w), 1.08)); for (const x of [-0.1, 0.1]) K.cyl('metal', x, 1.0, -0.36, 0.02, 0.02, 0.25, 6, '#c8a050'); } },
  nightstand: { name: 'Bedside table', cat: 'stuff', b: [0.28, 0.25, 0.6], f(K) { K.box('wood', -0.28, 0, -0.25, 0.28, 0.58, 0.25, '#7a5236'); K.box('wood', -0.24, 0.32, -0.26, 0.24, 0.52, -0.25, '#8a6246'); K.sph('metal', [0, 0.42, -0.28], 0.025, 6, '#c8a050'); K.cyl('plain', 0, 0.58, 0, 0.07, 0.08, 0.06, 10, '#3a3a40'); K.cyl('plain', 0, 0.64, 0, 0.015, 0.015, 0.22, 6, '#c8a050'); K.lathe('plain', [[0.08, 0.82], [0.16, 0.84], [0.12, 1.02], [0.06, 1.02]], 14, glowH('#ffe8c0')); } },
  fireplace: { name: 'Fireplace', cat: 'stuff', b: [1.2, 0.45, 2.3], light: [1, 0.6, 0.3], f(K) { const s = '#9a8a78'; K.box('brick', -1.2, 0, -0.1, 1.2, 2.3, 0.45, s); K.box('brick', -1.25, 0, -0.45, -0.5, 1.2, 0.45, s); K.box('brick', 0.5, 0, -0.45, 1.25, 1.2, 0.45, s); K.box('brick', -1.3, 1.2, -0.5, 1.3, 1.35, 0.45, '#7a6a5a'); K.box('wood', -1.35, 1.35, -0.55, 1.35, 1.45, 0.45, '#5a3a28');
    K.box('plain', -0.5, 0, -0.1, 0.5, 1.2, -0.09, '#1a1412'); for (let k = 0; k < 3; k++) K.cyl('bark', -0.3 + k * 0.3, 0.12, -0.1, 0.08, 0.08, 0.5, 7, '#5a3a24'); for (let k = 0; k < 6; k++) { const x = -0.3 + k * 0.12; K.cyl('plain', x, 0.15, -0.25 + (k % 2) * 0.1, 0.07, 0, 0.35 + (k % 3) * 0.12, 6, glowH(k % 2 ? '#ffb040' : '#ff7020')); }
    K.cyl('metal', -0.8, 1.45, -0.2, 0.05, 0.06, 0.18, 8, '#c8a050'); K.cyl('metal', 0.8, 1.45, -0.2, 0.05, 0.06, 0.18, 8, '#c8a050'); } },
  counter: { name: 'Kitchen counter', cat: 'stuff', b: [1, 0.33, 0.95], f(K) { K.box('wood', -1, 0.08, -0.3, 1, 0.88, 0.33, '#e8e4da'); K.box('plain', -1, 0, -0.26, 1, 0.08, 0.33, '#2a2a2e'); K.box('rock', -1.02, 0.88, -0.35, 1.02, 0.94, 0.35, '#3a3a40'); for (const x of [-0.5, 0.5]) { K.box('wood', x - 0.47, 0.14, -0.31, x + 0.47, 0.82, -0.3, '#f2eee6'); K.box('metal', x - 0.15, 0.72, -0.34, x + 0.15, 0.74, -0.31, '#b8bcc4'); } } },
  stove: { name: 'Stove', cat: 'stuff', b: [0.45, 0.33, 0.95], f(K) { K.box('metal', -0.45, 0, -0.3, 0.45, 0.88, 0.33, '#d8dce0'); K.box('plain', -0.38, 0.15, -0.31, 0.38, 0.6, -0.3, '#1a1a1e'); K.box('metal', -0.3, 0.66, -0.32, 0.3, 0.68, -0.3, '#9aa0a8'); K.box('plain', -0.45, 0.88, -0.33, 0.45, 0.92, 0.33, '#1e1e22'); for (const x of [-0.2, 0.2]) for (const z of [-0.14, 0.14]) K.tor('plain', [x, 0.93, z], 0.09, 0.012, 12, 4, '#4a4a50'); K.box('metal', -0.45, 0.92, 0.28, 0.45, 1.1, 0.33, '#c8ccd4'); K.cyl('metal', 0.2, 0.94, -0.14, 0.12, 0.12, 0.14, 12, '#8a8f98'); } },
  sink: { name: 'Sink', cat: 'stuff', b: [0.5, 0.33, 0.95], f(K) { K.box('wood', -0.5, 0.08, -0.3, 0.5, 0.88, 0.33, '#e8e4da'); K.box('rock', -0.52, 0.88, -0.35, 0.52, 0.94, 0.35, '#3a3a40'); K.box('metal', -0.3, 0.8, -0.22, 0.3, 0.95, 0.16, '#a8b0b8'); K.box('plain', -0.27, 0.82, -0.19, 0.27, 0.951, 0.13, '#7a8a96'); K.tube('metal', [[0, 0.94, 0.25], [0, 1.2, 0.22], [0, 1.22, 0.05], [0, 1.12, -0.02]], 0.02, 6, '#c8ccd4'); } },
  bathtub: { name: 'Bathtub', cat: 'stuff', b: [0.85, 0.45, 0.65], f(K) { K.rbox('plain', -0.85, 0, -0.45, 0.85, 0.6, 0.45, '#f4f4f2'); K.box('plain', -0.75, 0.3, -0.35, 0.75, 0.61, 0.35, '#dfe6ea'); K.box('plain', -0.74, 0.42, -0.34, 0.74, 0.5, 0.34, [0.6, 0.8, 0.9, 0.4]); K.tube('metal', [[0.75, 0.6, 0], [0.82, 0.85, 0], [0.7, 0.9, 0], [0.66, 0.8, 0]], 0.02, 6, '#c8ccd4'); } },
  toilet: { name: 'Toilet', cat: 'stuff', b: [0.22, 0.35, 0.8], f(K) { K.lathe('plain', [[0.12, 0], [0.16, 0.2], [0.2, 0.38], [0, 0.4]], 14, '#f4f4f2'); K.box('plain', -0.2, 0.38, -0.25, 0.2, 0.42, 0.18, '#eceae6'); K.box('plain', -0.22, 0.4, 0.16, 0.22, 0.8, 0.33, '#f4f4f2'); K.box('metal', 0.1, 0.72, 0.15, 0.17, 0.74, 0.16, '#b8bcc4'); } },
  barrel: { name: 'Barrel', cat: 'stuff', b: [0.4, 0.4, 1.1], f(K) { K.lathe('wood', [[0.32, 0], [0.4, 0.3], [0.42, 0.55], [0.4, 0.8], [0.32, 1.1], [0, 1.1]], 16, '#7a5232'); for (const y of [0.12, 0.98]) K.tor('metal', [0, y, 0], 0.355, 0.02, 18, 4, '#3a3a40'); K.tor('metal', [0, 0.55, 0], 0.42, 0.02, 18, 4, '#3a3a40'); } },
  workbench: { name: 'Workbench', cat: 'stuff', b: [1.1, 0.45, 1.8], f(K) { const w = '#8a6a48'; K.box('wood', -1.1, 0.86, -0.45, 1.1, 0.96, 0.45, w); for (const x of [-1, 1]) for (const z of [-0.36, 0.36]) K.box('wood', x - 0.06, 0, z - 0.06, x + 0.06, 0.86, z + 0.06, shadeC(BKc(w), 0.8)); K.box('wood', -1, 0.2, -0.36, 1, 0.24, 0.36, shadeC(BKc(w), 0.9)); K.box('wood', -1.1, 0.96, 0.38, 1.1, 1.8, 0.45, '#6a5038');
    for (let k = 0; k < 6; k++) { const x = -0.9 + k * 0.36; K.box('metal', x, 1.2 + (k % 2) * 0.2, 0.34, x + 0.04, 1.6, 0.38, '#8a9098'); K.box('plain', x - 0.04, 1.55, 0.33, x + 0.08, 1.62, 0.38, k % 2 ? '#c03a2a' : '#2a5a9a'); } K.box('metal', 0.5, 0.96, -0.2, 0.9, 1.1, 0.1, '#3a4a5a'); K.cyl('metal', -0.6, 0.96, -0.1, 0.1, 0.1, 0.18, 10, '#6a6a70'); } },
  pillar: { name: 'Stone pillar', cat: 'stuff', b: [0.4, 0.4, BK.H], f(K) { K.box('rock', -0.45, 0, -0.45, 0.45, 0.35, 0.45, '#b0a898'); K.cyl('rock', 0, 0.35, 0, 0.3, 0.27, BK.H - 0.7, 12, '#c8c0b0'); K.box('rock', -0.45, BK.H - 0.35, -0.45, 0.45, BK.H, 0.45, '#b0a898'); } },
  banner: { name: 'Banner', cat: 'stuff', b: [0.55, 0.06, 3.3], f(K) { K.m.wood.push([-0.62, 3.32, 0.02], M4.rotZ(-Math.PI / 2)); K.m.wood.cyl(0, 0, 0, 0.03, 0.03, 1.24, 6, BKc('#5a3a28')); K.m.wood.pop(); K.box('plain', -0.55, 1.4, 0.0, 0.55, 3.3, 0.03, '#2a3a7a'); K.box('plain', -0.5, 1.45, -0.005, 0.5, 3.25, 0.0, '#34489a'); K.sph('plain', [0, 2.6, -0.01], [0.26, 0.26, 0.01], 16, '#e8c060'); K.tri('plain', [-0.55, 1.4, -0.006], [0.55, 1.4, -0.006], [0, 1.1, -0.006], '#2a3a7a'); } },
  dining: { name: 'Dining table', cat: 'stuff', b: [1.3, 0.55, 0.8], f(K) { const w = '#6a4430'; K.box('wood', -1.3, 0.74, -0.55, 1.3, 0.8, 0.55, w); for (const x of [-1.15, 1.15]) for (const z of [-0.42, 0.42]) K.box('wood', x - 0.05, 0, z - 0.05, x + 0.05, 0.74, z + 0.05, shadeC(BKc(w), 0.8));
    for (const x of [-0.8, 0, 0.8]) for (const s of [-1, 1]) { K.push([x, 0, s * 0.85], M4.rotY(s > 0 ? Math.PI : 0)); K.box('wood', -0.22, 0.44, -0.2, 0.22, 0.48, 0.2, '#7a5236'); for (const a of [-0.18, 0.18]) for (const b of [-0.17, 0.17]) K.box('wood', a - 0.025, 0, b - 0.025, a + 0.025, 0.44, b + 0.025, '#5a3a28'); K.box('wood', -0.22, 0.48, 0.16, 0.22, 1.0, 0.2, '#7a5236'); K.pop(); }
    K.cyl('plain', 0, 0.8, 0, 0.1, 0.07, 0.12, 10, '#e8e4dc'); for (const k of [-1, 0, 1]) K.cyl('plain', k * 0.06, 0.92, 0, 0.012, 0.012, 0.16 + (k === 0) * 0.06, 6, '#3a6a32'); } },
  bunk: { name: 'Bunk bed', cat: 'stuff', b: [1.05, 0.55, 2.1], f(K) { const w = '#6e5038'; for (const x of [-1, 1]) for (const z of [-0.5, 0.5]) K.box('wood', x - 0.05, 0, z - 0.05, x + 0.05, 2.1, z + 0.05, w); for (const y of [0.35, 1.45]) { K.box('wood', -1, y, -0.5, 1, y + 0.1, 0.5, w); K.rbox('plain', -0.95, y + 0.1, -0.45, 0.95, y + 0.28, 0.45, '#eef0f2'); K.rbox('plain', -0.92, y + 0.27, -0.44, 0.2, y + 0.33, 0.44, y > 1 ? '#a84a3a' : '#3a6aa8'); K.rbox('plain', 0.5, y + 0.28, -0.35, 0.9, y + 0.4, 0.35, '#ffffff'); } for (let k = 0; k < 4; k++) K.box('wood', -0.8 - 0.03, 0.55 + k * 0.3, -0.56, -0.8 + 0.03 + 0.3, 0.58 + k * 0.3, -0.53, w); K.box('wood', -1, 1.8, -0.53, 1, 1.86, -0.5, w); } },
  pottree: { name: 'Potted tree', cat: 'stuff', b: [0.45, 0.45, 2.6], f(K) { K.lathe('plain', [[0.3, 0], [0.42, 0.08], [0.45, 0.6], [0.38, 0.62], [0, 0.6]], 16, '#b86a48'); K.cyl('dirt', 0, 0.58, 0, 0.36, 0.36, 0.02, 14, '#4a3424'); K.tube('bark', [[0, 0.6, 0], [0.04, 1.2, 0.02], [-0.02, 1.8, 0], [0, 2.0, 0]], 0.06, 7, '#6a4a30'); for (let k = 0; k < 9; k++) { const a = k * 2.4, y = 1.6 + (k % 3) * 0.3; K.ico('leaf', Math.cos(a) * 0.35, y, Math.sin(a) * 0.35, [0.42, 0.34, 0.42], 1, (p, q) => shadeC(BKc(k % 2 ? '#3f7a3a' : '#4f8a42'), 0.8 + q * 0.3), (x, y2, z) => 0.05 * Math.sin(x * 9 + k)); } } },
  clock: { name: 'Tall clock', cat: 'stuff', b: [0.3, 0.22, 2.1], f(K) { const w = '#5a3a26'; K.box('wood', -0.3, 0, -0.2, 0.3, 0.5, 0.22, w); K.box('wood', -0.22, 0.5, -0.16, 0.22, 1.55, 0.2, w); K.box('wood', -0.3, 1.55, -0.2, 0.3, 2.05, 0.22, w); K.lathe('wood', [[0.3, 2.05], [0.2, 2.15], [0, 2.16]], 4, shadeC(BKc(w), 0.9)); K.m.plain.push([0, 1.8, -0.21], M4.rotX(Math.PI / 2)); K.m.plain.cyl(0, 0, 0, 0.19, 0.19, 0.01, 20, BKc('#f2ead8')); K.m.plain.pop(); K.box('plain', -0.005, 1.8, -0.225, 0.005, 1.95, -0.22, '#1a1a1a'); K.box('plain', -0.005, 1.8, -0.225, 0.1, 1.81, -0.22, '#1a1a1a'); K.box('plain', -0.16, 0.6, -0.17, 0.16, 1.45, -0.16, [0.55, 0.65, 0.7, 0.3]); K.cyl('metal', 0, 0.75, -0.14, 0.09, 0.09, 0.02, 14, '#d8b050'); K.cyl('metal', -0.005, 0.85, -0.13, 0.008, 0.008, 0.55, 4, '#d8b050'); } },
  piano: { name: 'Piano', cat: 'stuff', b: [0.8, 0.35, 1.35], f(K) { const w = '#1a1614'; K.box('wood', -0.8, 0.1, -0.05, 0.8, 1.35, 0.35, w); K.box('wood', -0.8, 0.68, -0.35, 0.8, 0.76, 0.0, w); K.box('plain', -0.74, 0.76, -0.34, 0.74, 0.79, -0.1, '#f4f2ea'); for (let k = 0; k < 25; k++) if ([1, 2, 4, 5, 6].includes(k % 7)) K.box('plain', -0.72 + k * 0.059, 0.79, -0.2, -0.69 + k * 0.059, 0.82, -0.1, '#111'); for (const x of [-0.75, 0.75]) K.box('wood', x - 0.05, 0, -0.38, x + 0.05, 0.68, -0.3, w); K.box('wood', -0.4, 0, -0.75, 0.4, 0.5, -0.45, '#2a2220'); } },
  // special stuff: they do something
  teleporter: { name: 'Teleporter pad', cat: 'sstuff', b: [0.9, 0.9, 0], pad: 'tp', light: [0.4, 0.8, 1], about: 'Roll onto it to jump to the next teleporter pad', f(K) { K.cyl('metal', 0, 0, 0, 0.95, 0.9, 0.12, 28, '#5a6878'); K.cyl('plain', 0, 0.12, 0, 0.72, 0.72, 0.012, 28, glowH('#5ad8ff')); K.tor('plain', [0, 0.13, 0], 0.82, 0.03, 28, 5, glowH('#c8f4ff')); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.2832; K.box('metal', Math.cos(a) * 0.86 - 0.05, 0, Math.sin(a) * 0.86 - 0.05, Math.cos(a) * 0.86 + 0.05, 0.16, Math.sin(a) * 0.86 + 0.05, '#c8ccd4'); } } },
  bounce: { name: 'Bounce pad', cat: 'sstuff', b: [0.8, 0.8, 0], pad: 'bounce', about: 'Roll onto it to fly up', f(K) { K.cyl('metal', 0, 0, 0, 0.85, 0.85, 0.1, 24, '#3a3a40'); K.cyl('plain', 0, 0.1, 0, 0.7, 0.66, 0.08, 24, '#e84a3a'); K.tor('plain', [0, 0.18, 0], 0.68, 0.035, 24, 6, '#f2f2f2'); for (let k = 0; k < 4; k++) { const a = k / 4 * 6.2832 + 0.4; K.cyl('metal', Math.cos(a) * 0.5, 0.0, Math.sin(a) * 0.5, 0.04, 0.04, 0.12, 6, '#c8ccd4'); } } },
  orb: { name: 'Glow orb', cat: 'sstuff', b: [0.35, 0.35, 1.4], light: [0.6, 0.5, 1], f(K) { K.lathe('metal', [[0.3, 0], [0.32, 0.06], [0.12, 0.2], [0.08, 0.9], [0.18, 1.0], [0, 1.02]], 16, '#3a3448'); K.sph('plain', [0, 1.22, 0], 0.24, 18, glowH('#b89aff')); K.sph('plain', [0, 1.22, 0], 0.3, 18, [0.75, 0.65, 1, 0.12]); } },
  holo: { name: 'Planet hologram', cat: 'sstuff', b: [0.5, 0.5, 1.6], light: [0.3, 0.8, 1], f(K) { K.cyl('metal', 0, 0, 0, 0.5, 0.45, 0.5, 20, '#4a5060'); K.cyl('plain', 0, 0.5, 0, 0.36, 0.36, 0.01, 20, glowH('#5ad8ff')); K.sph('plain', [0, 1.15, 0], 0.38, 20, (x, y, z) => { const e = Math.sin(x * 9 + z * 5) * Math.cos(y * 7 - x * 3); return e > 0.15 ? [0.55, 0.95, 0.75, 0.32] : [0.35, 0.75, 1, 0.22]; }); K.tor('plain', [0, 1.15, 0], 0.55, 0.008, 32, 3, glowH('#9aeaff')); } },
  fountain: { name: 'Fountain', cat: 'sstuff', b: [0.9, 0.9, 1.6], f(K) { K.lathe('rock', [[0.9, 0], [0.95, 0.1], [0.92, 0.45], [0.8, 0.48], [0.78, 0.12], [0, 0.12]], 24, '#c8c0b0'); K.cyl('plain', 0, 0.36, 0, 0.78, 0.78, 0.02, 24, [0.35, 0.6, 0.75, 0.42]); K.cyl('rock', 0, 0.12, 0, 0.14, 0.1, 1.0, 10, '#b8b0a0'); K.lathe('rock', [[0.1, 1.05], [0.38, 1.1], [0.36, 1.2], [0.08, 1.22]], 16, '#c8c0b0'); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.2832; K.tube('plain', [[Math.cos(a) * 0.3, 1.2, Math.sin(a) * 0.3], [Math.cos(a) * 0.5, 1.12, Math.sin(a) * 0.5], [Math.cos(a) * 0.62, 0.4, Math.sin(a) * 0.62]], 0.025, 4, [0.6, 0.85, 1, 0.35]); } K.cyl('plain', 0, 1.22, 0, 0.04, 0.0, 0.4, 6, [0.7, 0.9, 1, 0.4]); } },
  lavalamp: { name: 'Lava lamp', cat: 'sstuff', b: [0.18, 0.18, 0.9], light: [1, 0.4, 0.3], f(K) { K.lathe('metal', [[0.16, 0], [0.18, 0.04], [0.1, 0.25], [0.12, 0.27]], 14, '#c8ccd4'); K.lathe('plain', [[0.12, 0.27], [0.17, 0.55], [0.09, 0.8], [0, 0.82]], 14, [1, 0.6, 0.3, 0.35]); for (const [y, r] of [[0.38, 0.06], [0.55, 0.045], [0.68, 0.035]]) K.sph('plain', [0.01, y, 0], r, 10, glowH('#ff5a3a')); K.lathe('metal', [[0.09, 0.8], [0.06, 0.9], [0, 0.9]], 12, '#c8ccd4'); } },
  crystals: { name: 'Crystal cluster', cat: 'sstuff', b: [0.6, 0.6, 1.4], light: [0.7, 0.5, 1], f(K) { K.ico('rock', 0, 0.05, 0, [0.6, 0.25, 0.6], 1, (p, q) => shadeC(BKc('#5a5266'), 0.8 + q * 0.3)); for (let k = 0; k < 7; k++) { const a = k * 0.9, d = k ? 0.3 : 0, h = 0.6 + (k ? 0.2 : 0.7) + (k % 3) * 0.15, tl = k ? 0.35 : 0; K.m.plain.push([Math.cos(a) * d, 0.1, Math.sin(a) * d], M4.mul3(M4.rotY(a), M4.rotZ(tl))); K.m.plain.cyl(0, 0, 0, 0.12, 0.1, h, 6, glowH(k % 2 ? '#c08fff' : '#8ff6ff')); K.m.plain.cyl(0, h, 0, 0.1, 0, 0.18, 6, glowH(k % 2 ? '#d8b0ff' : '#b8faff')); K.m.plain.pop(); } } },
  coins: { name: 'Coin pile', cat: 'sstuff', b: [0.7, 0.7, 0.6], f(K) { K.lathe('plain', [[0.75, 0], [0.55, 0.25], [0.25, 0.5], [0, 0.58]], 18, '#d8a830'); for (let k = 0; k < 40; k++) { const a = K.r() * 6.2832, d = K.r() * 0.7, y = 0.58 * Math.max(0, 1 - d / 0.75) + 0.01; K.m.plain.push([Math.cos(a) * d, y, Math.sin(a) * d], M4.mul3(M4.rotX(K.r() * 0.6 - 0.3), M4.rotZ(K.r() * 0.6 - 0.3))); K.m.plain.cyl(0, 0, 0, 0.07, 0.07, 0.015, 10, BKc(k % 3 ? '#ffd24a' : '#e8b83a')); K.m.plain.pop(); } K.box('wood', 0.3, 0, -0.5, 0.75, 0.35, -0.2, '#6a4a2a'); K.box('metal', 0.29, 0.25, -0.51, 0.76, 0.29, -0.19, '#c8a050'); } },
  firepit: { name: 'Fire pit', cat: 'sstuff', b: [0.75, 0.75, 0.9], light: [1, 0.55, 0.25], f(K) { for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832; K.ico('rock', Math.cos(a) * 0.62, 0.12, Math.sin(a) * 0.62, [0.2, 0.15, 0.17], 1, (p, q) => shadeC(BKc('#7a7268'), 0.75 + q * 0.35)); } K.cyl('dirt', 0, 0, 0, 0.55, 0.55, 0.04, 16, '#2a2420'); for (let k = 0; k < 4; k++) { K.m.bark.push([0, 0.12, 0], M4.mul3(M4.rotY(k * 0.8), M4.rotZ(Math.PI / 2 - 0.4))); K.m.bark.cyl(0, -0.4, 0, 0.06, 0.05, 0.6, 7, BKc('#4a3020')); K.m.bark.pop(); } for (let k = 0; k < 7; k++) { const a = k * 0.9; K.cyl('plain', Math.cos(a) * 0.12, 0.1, Math.sin(a) * 0.12, 0.1, 0, 0.35 + (k % 3) * 0.18, 6, glowH(k % 2 ? '#ffb040' : '#ff6a20')); } } },
  statue: { name: 'Ball statue', cat: 'sstuff', b: [0.5, 0.5, 2.3], f(K) { K.box('rock', -0.5, 0, -0.5, 0.5, 0.9, 0.5, '#d8d2c6'); K.box('rock', -0.56, 0.9, -0.56, 0.56, 1.0, 0.56, '#c8c0b2'); K.sph('rock', [0, 1.55, 0], 0.55, 24, '#e8e2d6'); K.box('metal', -0.3, 0.4, -0.51, 0.3, 0.6, -0.5, '#c8a050'); } },
};
const BK_STUFF_SOLID = k => BK_STUFF[k] && BK_STUFF[k].b[2] > 0.1;
// put one piece of stuff (k) at x, z (base-local), turned r
function bkStuff(K, k, x, z, r, y = 0) { const d = BK_STUFF[k]; if (!d) return; K.push([x, y, z], M4.rotY(r || 0)); d.f(K); if (BK_STUFF_SOLID(k)) K.solid(-d.b[0], 0, -d.b[1], d.b[0], d.b[2], d.b[1]); if (d.light) K.light([0, Math.min(1.6, d.b[2]), -d.b[1] - 0.3], 7, d.light); if (d.pad) K.pad(d.pad, [0, 0, 0]); K.pop(); }

// ---------- room looks ----------
// floor/wall materials and colours, wainscot (lower wall), trim, ceiling, lamp
const BK_LOOK = {
  cozy: { fm: 'wood', fc: '#8a6040', wm: 'plaster', wc: '#e9dcc4', low: ['wood', '#6e4a30'], trim: '#5a3c28', cm: 'plaster', cc: '#efe6d6', beams: '#5a3c28', lamp: 'pendant', lc: [1, 0.82, 0.6] },
  blue: { fm: 'wood', fc: '#9a7050', wm: 'plaster', wc: '#c9d6e3', low: ['plaster', '#f2f0ea'], trim: '#f2f0ea', cm: 'plaster', cc: '#f2f0ea', lamp: 'dome', lc: [1, 0.88, 0.72] },
  kitchen: { fm: 'deck', fc: '#d6d0c4', wm: 'plaster', wc: '#f3efe6', low: ['deck', '#e8eef0'], trim: '#c8ccd0', cm: 'plaster', cc: '#f4f2ee', lamp: 'panel', lc: [1, 0.96, 0.9] },
  dining: { fm: 'wood', fc: '#7a5236', wm: 'plaster', wc: '#d8c8a8', low: ['wood', '#4e3222'], trim: '#3e2818', cm: 'plaster', cc: '#ece2cc', beams: '#4e3222', lamp: 'chandelier', lc: [1, 0.8, 0.55] },
  bath: { fm: 'deck', fc: '#c8d4d8', wm: 'deck', wc: '#e4eef0', low: ['deck', '#9ab8c0'], trim: '#ffffff', cm: 'plaster', cc: '#f4f6f6', lamp: 'panel', lc: [0.95, 0.98, 1] },
  store: { fm: 'deck', fc: '#8a8a84', wm: 'brick', wc: '#9a948c', low: null, trim: '#5a5a5a', cm: 'metal', cc: '#7a7e84', ribs: '#4a4e56', lamp: 'cage', lc: [1, 0.9, 0.7] },
  shop: { fm: 'deck', fc: '#76766e', wm: 'brick', wc: '#a8705a', low: null, trim: '#4a4a4a', cm: 'metal', cc: '#6e7278', ribs: '#3a3e46', lamp: 'cage', lc: [1, 0.92, 0.78] },
  library: { fm: 'wood', fc: '#6a4630', wm: 'plaster', wc: '#c8b89a', low: ['wood', '#4a3020'], trim: '#3a2418', cm: 'wood', cc: '#6a4a34', beams: '#3a2418', lamp: 'pendant', lc: [1, 0.78, 0.5] },
  hall: { fm: 'rock', fc: '#b8b0a4', wm: 'brick', wc: '#b0a290', low: null, trim: '#5a4434', cm: 'wood', cc: '#7a5a40', beams: '#4a3424', lamp: 'chandelier', lc: [1, 0.82, 0.6] },
  plain: { fm: 'wood', fc: '#9a7656', wm: 'plaster', wc: '#ece6da', low: null, trim: '#d8d0c0', cm: 'plaster', cc: '#f2eee6', lamp: 'dome', lc: [1, 0.9, 0.78] },
  corridor: { fm: 'rock', fc: '#a49c90', wm: 'plaster', wc: '#ddd2bf', low: ['wood', '#6a4a32'], trim: '#4a3424', cm: 'plaster', cc: '#e4dccc', beams: '#5a3e2a', lamp: 'wall', lc: [1, 0.8, 0.55] },
  metal: { fm: 'deck', fc: '#7e868e', wm: 'hull', wc: '#a8b2bc', low: ['metal', '#5a646e'], trim: '#3a424a', cm: 'hull', cc: '#8a949e', ribs: '#4a5460', lamp: 'panel', lc: [0.85, 0.95, 1] },
  rock: { fm: 'rock', fc: '#6a6270', wm: 'rock', wc: '#5a5262', low: null, trim: null, cm: 'rock', cc: '#4a4452', rough: '#5a5466', lamp: 'none', lc: [0.7, 0.5, 1] },
  green: { fm: 'deck', fc: '#a8a49a', wm: 'plaster', wc: '#e8efe2', low: ['brick', '#8a6a52'], trim: '#3a5a3a', cm: 'glass', cc: '#d8e8f0', ribs: '#3a4a3a', lamp: 'grow', lc: [0.95, 0.8, 1] },
  dark: { fm: 'wood', fc: '#3a2a24', wm: 'plaster', wc: '#3a3040', low: ['wood', '#2a1e1a'], trim: '#1a1418', cm: 'plaster', cc: '#2a2430', lamp: 'none', lc: [0.6, 0.5, 1] },
  vault: { fm: 'metal', fc: '#8a8a7a', wm: 'metal', wc: '#9a9a8a', low: ['metal', '#6a6a5a'], trim: '#c8a050', cm: 'metal', cc: '#7a7a6a', ribs: '#5a5a4a', lamp: 'cage', lc: [1, 0.85, 0.55] },
  spa: { fm: 'deck', fc: '#d8e4e8', wm: 'deck', wc: '#cfe2e8', low: ['deck', '#5a9ab0'], trim: '#ffffff', cm: 'plaster', cc: '#eef4f6', lamp: 'dome', lc: [0.8, 0.95, 1] },
};

// ---------- the pieces ----------
// cat: room | hall | way (ways in and out) | special. w x h cells. open: hall arms (N E S W, before turning).
// fill(K, F): furnish it. F: hw/hd = half size inside, doors = [[x, z]] (piece's own frame), free(x, z, r), take(x, z, r)
const BK_PIECES = {
  living: { name: 'Living room', cat: 'room', w: 1, h: 1, look: 'cozy', fill(K, F) { const z = F.hd - 0.5;
      if (F.free(0, z, 1.6)) { bkStuff(K, 'fireplace', 0, z + 0.05, 0); F.take(0, z, 1.6); } else if (F.free(-F.hw + 0.5, 0, 1.3)) bkStuff(K, 'fireplace', -F.hw + 0.5, 0, -Math.PI / 2);
      bkStuff(K, 'rug', 0, 0.2, 0); bkStuff(K, 'coffee', 0, 0.2, 0); if (F.free(0, -2.2, 1.6)) { bkStuff(K, 'sofa', 0, -2.2, Math.PI); F.take(0, -2.2, 1.6); }
      for (const s of [-1, 1]) if (F.free(s * 2.3, 0.6, 0.7)) { bkStuff(K, 'armchair', s * 2.3, 0.6, s * Math.PI / 2 + Math.PI); F.take(s * 2.3, 0.6, 0.7); }
      F.corner(K, 'pottree', 0); F.corner(K, 'lamp', 1); F.corner(K, 'bookcase', 2, true); F.corner(K, 'plant', 3); } },
  bedroom: { name: 'Bedroom', cat: 'room', w: 1, h: 1, look: 'blue', fill(K, F) { const z = F.hd - 1.85;
      if (F.free(0, z, 1.4)) { bkStuff(K, 'bed', 0, z, 0); F.take(0, z, 2); for (const s of [-1, 1]) if (F.free(s * 1.5, F.hd - 0.3, 0.3)) bkStuff(K, 'nightstand', s * 1.5, F.hd - 0.3, 0); }
      else if (F.free(-F.hw + 1.85, 0, 1.4)) { bkStuff(K, 'bed', -F.hw + 1.85, 0, -Math.PI / 2); F.take(-F.hw + 1.85, 0, 2); }
      bkStuff(K, 'rug', 0, -1.2, Math.PI / 2); F.corner(K, 'wardrobe', 0, true); F.corner(K, 'desk', 1, true); F.corner(K, 'plant', 2); F.corner(K, 'clock', 3, true); } },
  kitchen: { name: 'Kitchen', cat: 'room', w: 1, h: 1, look: 'kitchen', fill(K, F) { const z = F.hd - 0.35;
      const row = [['counter', -3.3], ['stove', -1.85], ['counter', -0.4], ['sink', 1.1], ['counter', 2.6]];
      for (const [k, x] of row) if (F.free(x, z, 0.7)) { bkStuff(K, k, x, z, 0); F.take(x, z, 0.8); }
      if (F.free(F.hw - 0.45, -F.hd + 1.2, 0.6)) { bkStuff(K, 'fridge', F.hw - 0.45, -F.hd + 1.2, Math.PI / 2); F.take(F.hw - 0.45, -F.hd + 1.2, 0.6); }
      bkStuff(K, 'counter', 0, -0.6, Math.PI); bkStuff(K, 'counter', 0, -0.6 + 0.65, 0); for (const x of [-0.7, 0.7]) { K.push([x, 0, -1.6]); K.cyl('metal', 0, 0, 0, 0.18, 0.2, 0.04, 12, '#3a3a40'); K.cyl('metal', 0, 0, 0, 0.03, 0.03, 0.72, 6, '#9aa0a8'); K.cyl('plain', 0, 0.72, 0, 0.2, 0.2, 0.06, 14, '#c8503a'); K.pop(); }
      F.corner(K, 'plant', 3); F.corner(K, 'shelf', 2, true); } },
  dining: { name: 'Dining room', cat: 'room', w: 1, h: 1, look: 'dining', fill(K, F) { bkStuff(K, 'rug', 0, 0, 0); bkStuff(K, 'dining', 0, 0, 0); F.take(0, 0, 1.6); F.corner(K, 'clock', 0, true); F.corner(K, 'pottree', 1); F.corner(K, 'shelf', 2, true); F.corner(K, 'plant', 3); } },
  bath: { name: 'Bathroom', cat: 'room', w: 1, h: 1, look: 'bath', fill(K, F) { const z = F.hd - 0.5; if (F.free(-2.2, z, 1)) bkStuff(K, 'bathtub', -2.2, z, 0); if (F.free(1, F.hd - 0.35, 0.4)) bkStuff(K, 'toilet', 1, F.hd - 0.4, 0); if (F.free(2.6, F.hd - 0.35, 0.5)) { bkStuff(K, 'sink', 2.6, F.hd - 0.35, 0); K.box('glass', 2.2, 1.3, F.hd - 0.02, 3.0, 2.2, F.hd, glassC('#c8e0f0', 0.35)); K.box('metal', 2.15, 1.25, F.hd - 0.01, 3.05, 1.3, F.hd, '#c8ccd4'); }
      F.corner(K, 'plant', 0); bkStuff(K, 'rug', 0, -0.8, 0); } },
  storage: { name: 'Storage room', cat: 'room', w: 1, h: 1, look: 'store', fill(K, F) { for (const s of [-1, 1]) for (const z of [-2.4, 2.4]) { const x = s * (F.hw - 0.3); if (F.free(x, z, 1)) { bkStuff(K, 'shelf', x, z, s * Math.PI / 2); F.take(x, z, 1); } }
      for (let k = 0; k < 6; k++) { const x = -2 + (k % 3) * 2, z = k < 3 ? -1 : 1.2; if (!F.free(x, z, 0.8)) continue; const n = 1 + (k % 3 === 1 ? 1 : 0); for (let q = 0; q < n; q++) bkStuff(K, k % 2 ? 'barrel' : 'crate', x, z, K.r() * 0.3, q * (k % 2 ? 1.1 : 1.12)); F.take(x, z, 0.8); } } },
  workshop: { name: 'Workshop', cat: 'room', w: 1, h: 1, look: 'shop', fill(K, F) { const z = F.hd - 0.5; for (const x of [-2.3, 2.3]) if (F.free(x, z, 1.2)) { bkStuff(K, 'workbench', x, z, 0); F.take(x, z, 1.2); } F.corner(K, 'barrel', 0); F.corner(K, 'crate', 1); F.corner(K, 'shelf', 3, true); if (F.free(0, -1, 0.8)) bkStuff(K, 'chair', 0, -0.3, Math.PI); } },
  library: { name: 'Library', cat: 'room', w: 1, h: 1, look: 'library', fill(K, F) { for (const [x, z, r] of [[-2.6, F.hd - 0.25, 0], [2.6, F.hd - 0.25, 0], [-2.6, -F.hd + 0.25, Math.PI], [2.6, -F.hd + 0.25, Math.PI], [-F.hw + 0.25, -2.6, -Math.PI / 2], [-F.hw + 0.25, 2.6, -Math.PI / 2], [F.hw - 0.25, -2.6, Math.PI / 2], [F.hw - 0.25, 2.6, Math.PI / 2]]) if (F.free(x, z, 1)) { bkStuff(K, 'bookcase', x, z, r); F.take(x, z, 1); }
      bkStuff(K, 'rug', 0, 0, Math.PI / 2); bkStuff(K, 'desk', 0, 0.6, 0); bkStuff(K, 'chair', 0, -0.1, Math.PI); for (const s of [-1, 1]) bkStuff(K, 'armchair', s * 1.6, -1.8, Math.PI + s * 0.5); bkStuff(K, 'globe', 0, -2.3, 0); } },
  bighall: { name: 'Great hall', cat: 'room', w: 2, h: 2, look: 'hall', fill(K, F) { for (const x of [-5, 5]) for (const z of [-5, 5]) { bkStuff(K, 'pillar', x * 0.55, z * 0.55, 0); F.take(x * 0.55, z * 0.55, 0.6); }
      K.box('plain', -1.4, 0.005, -7, 1.4, 0.03, 7, '#7a2a2a'); K.box('plain', -1.2, 0.03, -6.8, 1.2, 0.035, 6.8, '#9a3a32'); for (const s of [-1, 1]) K.box('plain', s * 1.05 - 0.06, 0.035, -6.6, s * 1.05 + 0.06, 0.04, 6.6, '#d8b060');
      if (F.free(0, F.hd - 0.5, 1.6)) bkStuff(K, 'fireplace', 0, F.hd - 0.05, 0); for (const s of [-1, 1]) for (const z of [-3, 3]) bkStuff(K, 'bench', s * 3.2, z, s * Math.PI / 2);
      for (const [x, z, r] of [[-F.hw + 0.1, -2.5, -Math.PI / 2], [-F.hw + 0.1, 2.5, -Math.PI / 2], [F.hw - 0.1, -2.5, Math.PI / 2], [F.hw - 0.1, 2.5, Math.PI / 2]]) if (F.free(x, z, 0.8)) bkStuff(K, 'banner', x, z, r);
      F.corner(K, 'pottree', 0); F.corner(K, 'pottree', 1); F.corner(K, 'statue', 2); F.corner(K, 'statue', 3); } },
  longroom: { name: 'Long room', cat: 'room', w: 2, h: 1, look: 'plain', fill(K, F) { F.corner(K, 'plant', 0); F.corner(K, 'plant', 1); } },
  plain: { name: 'Empty room', cat: 'room', w: 1, h: 1, look: 'plain', fill(K, F) { F.corner(K, 'plant', 0); } },
  // halls
  hall: { name: 'Straight hall', cat: 'hall', w: 1, h: 1, open: [1, 0, 1, 0], look: 'corridor' },
  corner: { name: 'Corner', cat: 'hall', w: 1, h: 1, open: [1, 1, 0, 0], look: 'corridor' },
  tee: { name: 'T-junction', cat: 'hall', w: 1, h: 1, open: [0, 1, 1, 1], look: 'corridor' },
  cross: { name: 'Crossroads', cat: 'hall', w: 1, h: 1, open: [1, 1, 1, 1], look: 'corridor' },
  mhall: { name: 'Metal hall', cat: 'hall', w: 1, h: 1, open: [1, 0, 1, 0], look: 'metal' },
  mcorner: { name: 'Metal corner', cat: 'hall', w: 1, h: 1, open: [1, 1, 0, 0], look: 'metal' },
  // going down (and up)
  stairs: { name: 'Stairs', cat: 'floor', w: 1, h: 2, lv: 2, vert: true, tall: true, look: 'hall', about: 'Wide stairs to a new floor under this one.', openAt: (a, b, dl, s) => (b === 0 && dl === 0 && s === 0) || (b === 1 && dl === 1 && s === 2), fill(K, F) { bkStairs(K, F); } },
  ladder: { name: 'Ladder', cat: 'floor', w: 1, h: 1, lv: 2, vert: true, look: 'metal', about: 'A hatch in the floor with a ladder to the floor under it.', fill(K, F) { bkLadder(K, F); } },
  elevator: { name: 'Elevator', cat: 'floor', w: 1, h: 1, vert: true, stack: true, look: 'metal', about: 'A glass elevator. Add more under it to go deeper.', fill(K, F) { bkElevator(K, F); } },
  // ways in and out
  hatch: { name: 'Main hatch', cat: 'way', w: 1, h: 1, look: 'metal', way: 'main', only: 1, about: 'Your way in from the base pole, and back out to it. Every base needs one.', fill(K, F) { bkShaft(K, F, '#e8b83a'); K.pad('out', [0, 0, 0.9], { to: 'main', label: 'Way out', spawn: [0, 1, -2.6] }); F.take(0, 0, 2.2); F.corner(K, 'crate', 0); F.corner(K, 'barrel', 1); } },
  secret: { name: 'Secret hatch', cat: 'way', w: 1, h: 1, look: 'rock', way: 'secret', about: 'A hidden trapdoor on the ground above: only you know it is there. A way in and out.', fill(K, F) { bkShaft(K, F, '#8ad87a', true); K.pad('out', [0, 0, 0.9], { to: 'secret', label: 'Secret way out', spawn: [0, 1, -2.6] }); F.take(0, 0, 2.2); F.corner(K, 'crystals', 2); } },
  lift: { name: 'Lift', cat: 'way', w: 1, h: 1, look: 'metal', way: 'lift', about: 'A glass lift up to a little lift house on the ground above. A way in and out.', fill(K, F) { bkLift(K); K.pad('out', [0, 0, 0], { to: 'lift', label: 'Lift up', spawn: [0, 1, -2.8] }); F.take(0, 0, 2); F.corner(K, 'plant', 0); F.corner(K, 'plant', 2); } },
  pod: { name: 'Escape pod', cat: 'way', w: 1, h: 1, look: 'metal', way: 'pod', about: 'Shoots you up out of the ground and high into the sky. A way out only.', fill(K, F) { bkPod(K); K.pad('out', [0, 0, 0], { to: 'pod', label: 'Launch', spawn: [0, 1, -3.2] }); F.take(0, 0, 2.4); } },
  // special rooms
  aquarium: { name: 'Aquarium room', cat: 'special', w: 2, h: 1, look: 'spa', fill(K, F) { bkAquarium(K, F); for (const x of [-4, 0, 4]) if (F.free(x, -0.6, 0.8)) bkStuff(K, 'bench', x, -0.6, Math.PI); F.corner(K, 'plantbig', 0); F.corner(K, 'plantbig', 1); } },
  crystal: { name: 'Crystal cave', cat: 'special', w: 1, h: 1, look: 'rock', fill(K, F) { for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.3, d = 2.6 + (k % 3) * 0.6, x = Math.cos(a) * d, z = Math.sin(a) * d; if (F.free(x, z, 0.7)) { bkStuff(K, 'crystals', x, z, a); F.take(x, z, 0.7); } } K.light([0, 2, 0], 10, [0.6, 0.45, 1]); K.cyl('plain', 0, 0.01, 0, 1.4, 1.4, 0.02, 24, [0.3, 0.5, 0.7, 0.4]); } },
  greenhouse: { name: 'Greenhouse', cat: 'special', w: 2, h: 1, look: 'green', fill(K, F) { bkGreen(K, F); } },
  reactor: { name: 'Reactor room', cat: 'special', w: 1, h: 1, look: 'metal', fill(K, F) { bkReactor(K); F.take(0, 0, 2.2); F.corner(K, 'barrel', 0); F.corner(K, 'barrel', 3); } },
  observatory: { name: 'Observatory', cat: 'special', w: 2, h: 2, look: 'dark', dome: true, fill(K, F) { bkObservatory(K, F); } },
  vault: { name: 'Vault', cat: 'special', w: 1, h: 1, look: 'vault', fill(K, F) { bkStuff(K, 'coins', 0, 0.5, 0); bkStuff(K, 'coins', -2, 1.8, 1); bkStuff(K, 'coins', 2.2, 1.5, 2); F.take(0, 0.5, 1); for (const s of [-1, 1]) { const x = s * (F.hw - 0.3); if (F.free(x, 0, 1.5)) { K.push([x, 0, 0], M4.rotY(s * Math.PI / 2)); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { K.box('metal', -1.5 + i * 0.5, 0.2 + j * 0.5, 0, -1.04 + i * 0.5, 0.66 + j * 0.5, 0.25, '#8a8a7a'); K.sph('metal', [-1.27 + i * 0.5, 0.43 + j * 0.5, -0.01], 0.03, 6, '#c8a050'); } K.solid(-1.5, 0, 0, 1.5, 2.2, 0.3); K.pop(); } } F.corner(K, 'trophy', 2); F.corner(K, 'trophy', 3); } },
  lava: { name: 'Lava window', cat: 'special', w: 1, h: 1, look: 'dark', hole: [2.4, 3.2], fill(K, F) { bkLava(K, F); } },
  waterfall: { name: 'Waterfall grotto', cat: 'special', w: 1, h: 1, look: 'rock', fill(K, F) { bkWaterfall(K, F); } },
  pool: { name: 'Pool room', cat: 'special', w: 2, h: 1, look: 'spa', hole: [8.25, 3.25], fill(K, F) { bkPool(K, F); } },
  cinema: { name: 'Cinema', cat: 'special', w: 2, h: 1, look: 'dark', fill(K, F) { bkCinema(K, F); } },
  arcade: { name: 'Arcade', cat: 'special', w: 1, h: 1, look: 'dark', fill(K, F) { for (const [x, z, r] of [[-3, F.hd - 0.5, 0], [-1.6, F.hd - 0.5, 0], [1.6, F.hd - 0.5, 0], [3, F.hd - 0.5, 0], [-F.hw + 0.5, -2.4, -Math.PI / 2], [F.hw - 0.5, -2.4, Math.PI / 2]]) if (F.free(x, z, 0.6)) { bkStuff(K, 'arcade', x, z, r); F.take(x, z, 0.6); } for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) K.box('plain', i * 1.4 - 0.68, 0.004, j * 1.4 - 0.68, i * 1.4 + 0.68, 0.006, j * 1.4 + 0.68, (i + j) & 1 ? '#2a1a4a' : '#3a2a6a'); K.light([0, 3, 0], 9, [0.7, 0.4, 1]); K.light([0, 3, 3], 7, [0.3, 0.8, 1]); bkStuff(K, 'lavalamp', 0, -F.hd + 0.6, 0); } },
  geode: { name: 'Geode cavern', cat: 'special', w: 3, h: 3, lv: 2, cave: true, doorDl: 1, look: 'rock', about: 'A huge round hollow lined with glowing crystals, two floors high. You come in on its lower floor.', openAt: (a, b, dl, s) => dl === 1 && ((s === 0 && b === 0) || (s === 2 && b === 2) || (s === 3 && a === 0) || (s === 1 && a === 2)), fill(K, F) { bkGeode(K, F); } },
  ravine: { name: 'Ravine', cat: 'special', w: 1, h: 4, lv: 2, cave: true, look: 'rock', about: 'A long deep crack in the rock with a ledge path down one side and a stream at the bottom. It goes down a floor: in at the top of one end, out at the bottom of the other.', openAt: (a, b, dl, s) => (dl === 0 && b === 0 && s === 0) || (dl === 1 && b === 3 && s === 2), fill(K, F) { bkRavine(K, F); } },
  mushroom: { name: 'Mushroom grotto', cat: 'special', w: 2, h: 2, lv: 2, cave: true, doorDl: 1, look: 'rock', about: 'A round grotto two floors high with giant glowing mushrooms.', openAt: (a, b, dl, s) => dl === 1, fill(K, F) { bkMushroom(K, F); } },
  lake: { name: 'Underground lake', cat: 'special', w: 3, h: 3, lv: 2, cave: true, doorDl: 1, look: 'rock', about: 'A huge cavern with a still lake, an island with a glowing tree, stepping stones and a little boat.', openAt: (a, b, dl, s) => dl === 1 && ((s === 0 && b === 0) || (s === 2 && b === 2) || (s === 3 && a === 0) || (s === 1 && a === 2)), fill(K, F) { bkLake(K, F); } },
  lavacave: { name: 'Lava chamber', cat: 'special', w: 2, h: 2, lv: 2, cave: true, doorDl: 1, look: 'rock', about: 'A dark round chamber with a river of lava, a stone bridge and basalt columns.', openAt: (a, b, dl, s) => dl === 1, fill(K, F) { bkLavaCave(K, F); } },
  icecave: { name: 'Ice cave', cat: 'special', w: 2, h: 2, lv: 2, cave: true, doorDl: 1, look: 'rock', about: 'A cave of blue ice, with icicles hanging from the roof and a frozen pond.', openAt: (a, b, dl, s) => dl === 1, fill(K, F) { bkIceCave(K, F); } },
  stalactite: { name: 'Stalactite cavern', cat: 'special', w: 3, h: 3, lv: 2, cave: true, doorDl: 1, look: 'rock', about: 'A huge limestone cavern full of stalactites, stalagmites and stone columns.', openAt: (a, b, dl, s) => dl === 1 && ((s === 0 && b === 0) || (s === 2 && b === 2) || (s === 3 && a === 0) || (s === 1 && a === 2)), fill(K, F) { bkStalactite(K, F); } },
  roots: { name: 'Root hollow', cat: 'special', w: 2, h: 2, lv: 2, cave: true, doorDl: 1, look: 'rock', about: 'A hollow under a great glowing tree, its roots over the walls and roof.', openAt: (a, b, dl, s) => dl === 1, fill(K, F) { bkRoots(K, F); } },
  fossil: { name: 'Fossil cave', cat: 'special', w: 3, h: 2, lv: 2, cave: true, doorDl: 1, look: 'rock', about: 'A sandstone cave with the giant skeleton of a long-gone sea creature, and a dig going on.', openAt: (a, b, dl, s) => dl === 1 && ((s === 0 && b === 0 && a === 1) || (s === 2 && b === 1 && a === 1) || s === 3 && a === 0 || s === 1 && a === 2), fill(K, F) { bkFossil(K, F); } },
  glowworm: { name: 'Glow-worm tunnel', cat: 'special', w: 1, h: 3, cave: true, look: 'rock', about: 'A long low winding tunnel with thousands of little blue lights hanging from its roof.', openAt: (a, b, dl, s) => (b === 0 && s === 0) || (b === 2 && s === 2), fill(K, F) { bkGlowworm(K, F); } },
  spiral: { name: 'Spiral cavern', cat: 'special', w: 2, h: 2, lv: 2, cave: true, look: 'rock', about: 'A round shaft one floor deep with a ramp spiralling down its wall to a pool. In at the top, out at the bottom.', openAt: (a, b, dl, s) => (dl === 0 && a === 0 && b === 0 && s === 0) || (dl === 1 && a === 1 && b === 1 && s === 2), fill(K, F) { bkSpiral(K, F); } },
  trophy: { name: 'Trophy room', cat: 'special', w: 1, h: 1, look: 'library', fill(K, F) { const pl = [[-2.5, F.hd - 0.4], [0, F.hd - 0.4], [2.5, F.hd - 0.4], [-F.hw + 0.4, 0], [F.hw - 0.4, 0]]; for (const [x, z] of pl) if (F.free(x, z, 0.5)) { bkStuff(K, 'trophy', x, z, 0); K.light([x, 2.2, z], 4, [1, 0.85, 0.5]); } bkStuff(K, 'statue', 0, 0, 0); bkStuff(K, 'rug', 0, 0, 0); F.take(0, 0, 0.8); } },
};
const BK_CATS = [['room', 'Rooms'], ['hall', 'Halls'], ['floor', 'Floors'], ['way', 'Ways in and out'], ['special', 'Special rooms'], ['stuff', 'Stuff'], ['sstuff', 'Special stuff']];

// ----- special builds -----
// a ladder shaft up to a round hatch in the ceiling, with a glowing pad under it ("way out")
function bkShaft(K, F, ring, rocky) {
  const H = BK.H; K.cyl(rocky ? 'rock' : 'metal', 0, H - 0.05, 0, 1.25, 1.25, 0.12, 24, rocky ? '#4a4452' : '#5a646e');
  K.cyl('plain', 0, H - 0.06, 0, 0.95, 0.95, 0.02, 24, '#1a1e24'); K.tor('metal', [0, H - 0.1, 0], 1.05, 0.07, 28, 6, rocky ? '#6a6270' : '#c8ccd4');
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.2832; K.box('metal', Math.cos(a) * 1.1 - 0.06, H - 0.22, Math.sin(a) * 1.1 - 0.06, Math.cos(a) * 1.1 + 0.06, H - 0.1, Math.sin(a) * 1.1 + 0.06, '#8a929c'); }
  for (const s of [-1, 1]) K.box('metal', s * 0.35 - 0.04, 0, -0.92, s * 0.35 + 0.04, H, -0.86, '#9aa2ac');   for (let y = 0.35; y < H - 0.2; y += 0.32) { K.m.metal.push([0, y, -0.89], M4.rotZ(Math.PI / 2)); K.m.metal.cyl(0, -0.35, 0, 0.025, 0.025, 0.7, 6, BKc('#b8c0c8')); K.m.metal.pop(); }
  K.cyl('metal', 0, 0, 0.9, 0.85, 0.85, 0.06, 28, '#3a424a'); K.cyl('plain', 0, 0.06, 0.9, 0.7, 0.7, 0.01, 28, glowH(ring)); K.tor('plain', [0, 0.07, 0.9], 0.76, 0.03, 28, 4, glowH('#ffffff'));
  K.light([0, 1.2, 0.9], 6, rocky ? [0.5, 1, 0.5] : [1, 0.8, 0.4]);
  // hazard stripes on the floor round it
  for (let k = 0; k < 16; k++) { const a0 = k / 16 * 6.2832, a1 = (k + 0.5) / 16 * 6.2832; K.quad('plain', [Math.cos(a0) * 1.0, 0.004, 0.9 + Math.sin(a0) * 1.0], [Math.cos(a1) * 1.0, 0.004, 0.9 + Math.sin(a1) * 1.0], [Math.cos(a1) * 1.2, 0.004, 0.9 + Math.sin(a1) * 1.2], [Math.cos(a0) * 1.2, 0.004, 0.9 + Math.sin(a0) * 1.2], k % 2 ? '#1a1a1a' : '#e8b83a'); }
}
function bkLift(K) {
  const H = BK.H; K.cyl('metal', 0, 0, 0, 1.4, 1.4, 0.1, 28, '#5a646e'); K.cyl('metal', 0, 0.1, 0, 1.2, 1.2, 0.02, 28, '#8a949e');
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.2832 + 0.26; K.box('metal', Math.cos(a) * 1.3 - 0.06, 0, Math.sin(a) * 1.3 - 0.06, Math.cos(a) * 1.3 + 0.06, H, Math.sin(a) * 1.3 + 0.06, '#c8ccd4'); }
  K.cyl('glass', 0, 0.12, 0, 1.28, 1.28, H - 0.2, 28, glassC('#bfe6ff', 0.12), false); K.cyl('metal', 0, H - 0.3, 0, 1.45, 1.45, 0.3, 28, '#5a646e');
  K.cyl('plain', 0, H - 0.31, 0, 1.0, 1.0, 0.01, 24, glowH('#e8f4ff')); K.light([0, 2, 0], 7, [0.8, 0.95, 1]);
  for (const s of [-1, 1]) K.box('plain', s * 0.25 - 0.05, 1.0, -1.42, s * 0.25 + 0.05, 1.3, -1.38, s > 0 ? glowH('#5ae07a') : glowH('#ffffff'));
}
function bkPod(K) {
  const H = BK.H; K.cyl('metal', 0, 0, 0, 1.8, 1.8, 0.15, 28, '#3a424a'); for (let k = 0; k < 4; k++) { const a = k / 4 * 6.2832 + 0.785; K.box('metal', Math.cos(a) * 1.5 - 0.12, 0, Math.sin(a) * 1.5 - 0.12, Math.cos(a) * 1.5 + 0.12, H, Math.sin(a) * 1.5 + 0.12, '#e8b83a'); }
  K.cyl('metal', 0, H - 0.4, 0, 1.6, 1.6, 0.4, 28, '#5a646e'); K.cyl('plain', 0, H - 0.41, 0, 1.2, 1.2, 0.01, 24, '#101418');
  // the pod: a white capsule with a window, standing on the launch ring
  K.lathe('plain', [[0, 0.3], [0.7, 0.45], [0.95, 0.9], [1.0, 1.6], [0.85, 2.4], [0.45, 2.9], [0, 3.0]], 24, '#eef0f2', 0.15);
  K.m.glass.push([0, 1.75, -0.92], M4.rotX(-0.15)); K.m.glass.sph([0, 0, 0], [0.45, 0.4, 0.12], 16, glassC('#6ab0e0', 0.45)); K.m.glass.pop();
  K.cyl('plain', 0, 1.35, 0, 1.02, 1.02, 0.08, 24, '#e84a3a'); for (let k = 0; k < 3; k++) { const a = k / 3 * 6.2832; K.box('metal', Math.cos(a) * 0.8 - 0.1, 0.15, Math.sin(a) * 0.8 - 0.1, Math.cos(a) * 0.8 + 0.1, 0.6, Math.sin(a) * 0.8 + 0.1, '#5a646e'); }
  K.cyl('plain', 0, 0.15, 0, 0.6, 0.6, 0.02, 20, glowH('#ff8a3a')); K.light([0, 1, 0], 7, [1, 0.6, 0.35]);
  K.box('metal', 1.6, 0.9, -0.25, 1.75, 1.5, 0.25, '#3a3a40'); K.box('plain', 1.59, 1.1, -0.1, 1.6, 1.3, 0.1, glowH('#ff3a2a'));
}
function bkAquarium(K, F) {
  // the far wall is one big window into a deep tank: sand, rocks, weed, coral and fish
  const T = 3.2, z = F.hd - T, W = F.hw - 0.4; // the glass, with the tank behind it up to the back wall
  K.box('metal', -W - 0.2, 0, z - 0.25, W + 0.2, 0.6, z, '#3a4a56'); K.box('metal', -W - 0.2, 3.7, z - 0.25, W + 0.2, BK.H, z, '#3a4a56');
  for (let x = -W; x <= W + 0.01; x += W / 3) K.box('metal', x - 0.1, 0.6, z - 0.22, x + 0.1, 3.7, z, '#3a4a56');
  K.box('glass', -W, 0.6, z - 0.12, W, 3.7, z - 0.1, glassC('#9ad8f0', 0.14));
  // behind the glass (the tank goes 4 m back)
  const deep = y => [0.02, 0.16 + y * 0.05, 0.26 + y * 0.07, 1]; // water gets darker going down and back
  K.m.plain.quad([-W, 0.6, z + T - 0.04], [W, 0.6, z + T - 0.04], [W, 3.7, z + T - 0.04], [-W, 3.7, z + T - 0.04], glowC([0.03, 0.2, 0.32]), true); K.box('sand', -W, 0.0, z, W, 0.62, z + T, '#c8b47f');
  for (const sd of [-1, 1]) K.box('plain', sd * W, 0.6, z, sd * (W + 0.1), 3.7, z + T, deep(0.3)); K.box('plain', -W, 3.7, z, W, 3.8, z + T, glowC([0.25, 0.6, 0.75])); K.box('metal', -F.hw, 3.8, z, F.hw, BK.H, z + T, '#3a4a56'); for (const sd of [-1, 1]) K.box('metal', sd * W, 0, z, sd * F.hw, BK.H, z + T, '#3a4a56'); K.solid(-F.hw, 0, z - 0.25, F.hw, BK.H, F.hd);
  for (let k = 0; k < 7; k++) { const x = -W + (k + 0.5) * 2 * W / 7; K.m.plain.quad([x - 0.25, 3.69, z + 0.3], [x + 0.05, 3.69, z + 0.3], [x - 0.35, 0.7, z + T - 0.3], [x - 0.75, 0.7, z + T - 0.3], [0.6, 0.85, 1, 0.035], true); }
  for (let k = 0; k < 9; k++) { const x = -W + 0.8 + k * (2 * W - 1.6) / 8, zz = z + 0.9 + K.r() * (T - 1.4); K.ico('rock', x, 0.7, zz, [0.4 + K.r() * 0.4, 0.3 + K.r() * 0.5, 0.4], 1, (p, q) => shadeC(BKc('#6a7a80'), 0.75 + q * 0.3));
    for (let q = 0; q < 4; q++) K.tube('plain', [[x + q * 0.1, 0.6, zz - 0.5], [x + q * 0.1 + 0.1, 1.4, zz - 0.5], [x + q * 0.1 - 0.1, 2.2 + K.r(), zz - 0.5]], 0.04, 4, glowC(BKc(q % 2 ? '#3a9a5a' : '#5ab86a').map((v, i) => i === 3 ? 0.9 : v * 0.6)));
    K.sph('plain', [x + 0.5, 0.75, zz - 0.2], [0.25, 0.3, 0.25], 8, glowH(k % 2 ? '#ff7a8a' : '#ffb05a')); }
  for (let k = 0; k < 14; k++) { const x = -W + 0.6 + K.r() * (2 * W - 1.2), y = 1.1 + K.r() * 2.3, zz = z + 0.5 + K.r() * (T - 0.9), c = ['#ffb03a', '#5ad8ff', '#ff6a8a', '#e8f060'][k % 4]; K.push([x, y, zz], M4.rotY(K.r() > 0.5 ? 0 : Math.PI)); K.sph('plain', [0, 0, 0], [0.22, 0.12, 0.05], 10, glowH(c)); K.tri('plain', [-0.18, 0, 0], [-0.34, 0.1, 0], [-0.34, -0.1, 0], glowH(c)); K.pop(); }
  K.light([0, 3.2, z + 1.5], 9, [0.35, 0.8, 1]); K.light([-W * 0.6, 3.2, z + 1.5], 8, [0.35, 0.8, 1]); K.light([W * 0.6, 3.2, z + 1.5], 8, [0.35, 0.8, 1]);
  for (let x = -F.hw; x <= F.hw; x += 1.5) F.take(x, z + T / 2, T / 2 + 0.3);
}
function bkGreen(K, F) {
  // planter beds in rows with crops and grow lights, a glass roof that glows like daylight
  for (const z of [-2.2, 1.2]) { K.box('wood', -F.hw + 1.4, 0, z - 0.6, F.hw - 1.4, 0.55, z + 0.6, '#7a5a3a', true); K.box('dirt', -F.hw + 1.5, 0.45, z - 0.5, F.hw - 1.5, 0.56, z + 0.5, '#4a3424');
    for (let x = -F.hw + 1.9; x < F.hw - 1.6; x += 0.55) { const k = Math.floor((x + 20) * 3) % 4; if (k === 0) { for (let q = 0; q < 5; q++) { const a = q * 1.26; K.tube('leaf', [[x, 0.56, z], [x + Math.cos(a) * 0.15, 0.85, z + Math.sin(a) * 0.15], [x + Math.cos(a) * 0.25, 1.0, z + Math.sin(a) * 0.25]], 0.035, 4, '#4f9a3a'); } K.sph('plain', [x + 0.05, 0.8, z + 0.1], 0.07, 8, '#e84a2a'); K.sph('plain', [x - 0.08, 0.72, z - 0.05], 0.06, 8, '#e8602a'); }
      else if (k === 1) { K.ico('leaf', x, 0.7, z, [0.22, 0.16, 0.22], 1, (p, q) => shadeC(BKc('#7ac85a'), 0.8 + q * 0.3)); }
      else if (k === 2) { for (let q = 0; q < 3; q++) K.cyl('leaf', x + (q - 1) * 0.08, 0.56, z + (q % 2) * 0.1, 0.02, 0.005, 0.5, 4, '#5aa84a'); K.cyl('plain', x, 0.5, z, 0.05, 0.03, 0.1, 6, '#f08a2a'); }
      else { K.tube('leaf', [[x, 0.56, z - 0.3], [x, 1.4, z - 0.3]], 0.015, 4, '#6a8a3a'); for (let q = 0; q < 3; q++) K.sph('plain', [x + 0.08, 0.8 + q * 0.2, z - 0.3], 0.05, 6, q % 2 ? '#5a2a8a' : '#7a3aa8'); } }
    for (let x = -F.hw + 2; x < F.hw - 1.5; x += 3) { K.box('metal', x - 0.6, 3.1, z - 0.15, x + 0.6, 3.16, z + 0.15, '#3a4a3a'); K.box('plain', x - 0.55, 3.08, z - 0.1, x + 0.55, 3.1, z + 0.1, glowH('#ff8af0')); K.cyl('metal', x, 3.16, z, 0.01, 0.01, BK.H - 3.16, 4, '#2a2a2a'); } }
  for (const x of [-F.hw + 0.6, F.hw - 0.6]) if (F.free(x, 2.6, 0.6)) { bkStuff(K, 'barrel', x, 2.6, 0); K.cyl('plain', x, 1.1, 2.6, 0.38, 0.38, 0.01, 14, [0.4, 0.6, 0.7, 0.4]); }
  K.light([-F.hw * 0.5, 2.8, -0.5], 10, [1, 0.75, 1]); K.light([F.hw * 0.5, 2.8, -0.5], 10, [1, 0.75, 1]); F.take(0, -2.2, 0); F.take(0, 1.2, 0);
}
function bkReactor(K) {
  const H = BK.H; K.cyl('metal', 0, 0, 0, 2.0, 2.0, 0.3, 32, '#3a424a'); K.cyl('metal', 0, 0.3, 0, 1.7, 1.6, 0.25, 32, '#5a646e'); K.cyl('metal', 0, H - 0.5, 0, 1.6, 1.8, 0.5, 32, '#3a424a');
  K.cyl('glass', 0, 0.55, 0, 1.0, 1.0, H - 1.05, 28, glassC('#8af0ff', 0.12), false); K.cyl('plain', 0, 0.55, 0, 0.45, 0.45, H - 1.05, 20, glowH('#5af0ff'));
  for (const y of [1.2, 2.2, 3.2]) K.tor('metal', [0, y, 0], 1.05, 0.06, 32, 6, '#c8ccd4');
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.2832; K.tube('metal', [[Math.cos(a) * 1.7, 0.4, Math.sin(a) * 1.7], [Math.cos(a) * 2.6, 0.4, Math.sin(a) * 2.6], [Math.cos(a) * 2.8, 2.0, Math.sin(a) * 2.8], [Math.cos(a) * 2.8, H, Math.sin(a) * 2.8]], 0.12, 8, k % 2 ? '#c8503a' : '#8a929c'); }
  K.solid(-1.8, 0, -1.8, 1.8, H, 1.8); K.light([0, 2, 0], 12, [0.3, 0.95, 1]); K.box('metal', 2.3, 0, -0.5, 2.8, 1.1, 0.5, '#4a5460'); K.box('plain', 2.29, 0.8, -0.35, 2.3, 1.05, 0.35, glowH('#5ae07a'));
}
function bkObservatory(K, F) {
  // a dark room under a big dome painted with stars, a telescope in the middle
  const R = Math.min(F.hw, F.hd) - 0.2; if (!BK.open) { K.m.plain.push([0, BK.H, 0]); K.m.plain.sph([0, 0, 0], [R, 3.2, R], 32, (x, y, z) => { if (y < 0) return [0.02, 0.02, 0.05, 1]; const h = Math.sin(x * 37.1 + z * 13.7) * Math.cos(y * 23.3 - x * 7.1) * 43758.5; const f = h - Math.floor(h); return f > 0.965 ? [1, 1, 0.95, 0.9] : f > 0.93 ? [0.6, 0.7, 1, 0.9] : [0.03 + y * 0.02, 0.03 + y * 0.02, 0.09 + y * 0.03, 0.9]; }, 0); K.m.plain.pop(); }
  K.cyl('metal', 0, 0, 0, 1.4, 1.5, 0.4, 24, '#3a3448'); K.cyl('metal', 0, 0.4, 0, 0.15, 0.15, 1.3, 10, '#5a5466');
  K.push([0, 1.8, 0], M4.mul3(M4.rotY(0.6), M4.rotZ(0.75))); K.cyl('metal', 0, -1.2, 0, 0.32, 0.38, 3.2, 16, '#c8ccd4'); K.cyl('metal', 0, 2.0, 0, 0.4, 0.4, 0.25, 16, '#c8a050'); K.cyl('plain', 0, 2.25, 0, 0.36, 0.36, 0.01, 16, glowH('#8ab8ff')); K.pop(); K.solid(-1.4, 0, -1.4, 1.4, 2, 1.4);
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.2832; bkStuff(K, 'armchair', Math.cos(a) * (R - 1.5), Math.sin(a) * (R - 1.5), -a - Math.PI / 2 + Math.PI); }
  K.light([0, 1.6, 0], 12, [0.45, 0.4, 0.9]); for (let k = 0; k < 4; k++) { const a = k / 4 * 6.2832, x = Math.cos(a) * (R + 0.05), z = Math.sin(a) * (R + 0.05); K.push([x, 2.4, z], M4.rotY(-a + Math.PI / 2)); K.lathe('plain', [[0.05, -0.2], [0.22, 0.05], [0.18, 0.12], [0.02, 0.12]], 12, glowH('#c8b0ff')); K.pop(); K.light([x * 0.85, 2.3, z * 0.85], 9, [0.55, 0.45, 1]); } bkStuff(K, 'holo', 0, -R + 1.2, 0); F.take(0, 0, R);
}
function bkLava(K, F) {
  // a thick glass window in the floor over a glowing lava river, behind a railing
  const w = 2.4, d = 3.2; K.box('metal', -w - 0.3, -0.02, -d - 0.3, w + 0.3, 0.06, d + 0.3, '#2a2420');
  K.box('glass', -w, 0.07, -d, w, 0.1, d, glassC('#ffb070', 0.18)); K.solid(-w, 0, -d, w, 0.1, d);
  K.m.plain.push([0, -1.4, 0]); for (let i = -6; i < 6; i++) for (let j = -8; j < 8; j++) { const x = i * 0.4, z = j * 0.4, n = Math.sin(x * 2.1 + z * 1.3) * Math.cos(z * 1.7 - x * 0.9); K.m.plain.quad([x, n * 0.12, z], [x, n * 0.12, z + 0.4], [x + 0.4, n * 0.12, z + 0.4], [x + 0.4, n * 0.12, z], glowC(n > 0.3 ? BKc('#ffd04a') : n > -0.2 ? BKc('#ff7a1a') : BKc('#a8280a')), true); } K.m.plain.pop();
  for (const s of [-1, 1]) K.box('rock', s * (w + 0.3), -1.5, -d - 0.3, s * (w + 0.3) + s * 0.4, 0, d + 0.3, '#3a2a24'); K.box('rock', -w - 0.3, -1.5, d + 0.3, w + 0.3, 0, d + 0.7, '#3a2a24'); K.box('rock', -w - 0.3, -1.5, -d - 0.7, w + 0.3, 0, -d - 0.3, '#3a2a24');
  for (const s of [-1, 1]) { for (let z = -d; z <= d + 0.01; z += d / 2) K.cyl('metal', s * (w + 0.4), 0, z, 0.04, 0.04, 1.0, 6, '#c8a050'); K.box('metal', s * (w + 0.4) - 0.05, 1.0, -d, s * (w + 0.4) + 0.05, 1.06, d, '#c8a050'); }
  K.light([0, 0.6, 0], 12, [1, 0.45, 0.15]); K.light([0, 0.6, 2.5], 8, [1, 0.4, 0.1]); F.take(0, 0, 3);
  for (const s of [-1, 1]) if (F.free(s * (F.hw - 0.6), 0, 0.6)) bkStuff(K, 'bench', s * (F.hw - 0.6), 0, s * Math.PI / 2);
}
function bkWaterfall(K, F) {
  // water pours out of a crack high on the back wall into a round pool, with mossy stones and ferns
  const z = F.hd - 0.6; K.r(); for (let k = 0; k < 22; k++) { const x = -3.6 + (k % 7) * 1.2 + (K.r() - 0.5) * 0.5, y = 0.5 + Math.floor(k / 7) * 1.2 + K.r() * 0.4, near = Math.abs(x) < 0.9; if (near && y < 3.4) continue; K.ico('rock', x, y, z + 0.35 + K.r() * 0.3, [0.7 + K.r() * 0.4, 0.65 + K.r() * 0.3, 0.55], 1, (p, q) => shadeC(BKc(q > 0.62 ? '#4f6e44' : '#625c6a'), 0.72 + q * 0.32), (a, b, c) => 0.07 * Math.sin(a * 9 + b * 5)); }
  for (const sd of [-1, 1]) K.ico('rock', sd * 0.95, 1.9, z + 0.45, [0.45, 1.9, 0.5], 1, (p, q) => shadeC(BKc('#5a5462'), 0.7 + q * 0.3), (a, b, c) => 0.06 * Math.sin(b * 7)); K.ico('rock', 0, 3.95, z + 0.4, [1.4, 0.55, 0.6], 1, (p, q) => shadeC(BKc('#4f6e44'), 0.75 + q * 0.3)); K.solid(-4, 0, z, 4, BK.H, z + 1.2);
  K.box('plain', -0.6, 0.3, z - 0.25, 0.6, 3.6, z - 0.05, [0.65, 0.85, 1, 0.38]); for (let k = 0; k < 10; k++) K.box('plain', -0.55 + k * 0.11, 0.3, z - 0.27, -0.5 + k * 0.11, 3.6, z - 0.26, [0.9, 0.97, 1, 0.3]);
  const pz = z - 2.4; 
  K.push([0, 0, pz]); K.lathe('rock', [[2.2, -0.02], [2.3, 0.35], [2.0, 0.4], [1.95, 0.05], [0, 0.05]], 28, '#6a6470'); K.cyl('plain', 0, 0.28, 0, 2.0, 2.0, 0.02, 28, [0.3, 0.6, 0.75, 0.45]); K.tor('plain', [0, 0.31, 1.1], 0.4, 0.05, 16, 4, [1, 1, 1, 0.35]); K.solid(-2.3, 0, -2.3, 2.3, 0.4, 2.3); K.pop();
  for (let k = 0; k < 8; k++) { const a = k * 0.8, x = Math.cos(a) * 3.2, zz = pz + Math.sin(a) * 2.6; if (!F.free(x, zz, 0.5)) continue; for (let q = 0; q < 7; q++) { const b = q * 0.9; K.tube('leaf', [[x, 0, zz], [x + Math.cos(b) * 0.3, 0.5, zz + Math.sin(b) * 0.3], [x + Math.cos(b) * 0.6, 0.45, zz + Math.sin(b) * 0.6]], 0.04, 3, '#3a7a3a'); } }
  K.light([0, 1.5, pz], 9, [0.5, 0.85, 1]); K.light([0, 3.2, z - 1.5], 6, [0.6, 0.9, 1]); F.take(0, pz, 2.6); F.take(0, z, 2);
}
// ----- doors in a doorway: two leaves swung open into the room, against the sides of the doorway -----
function bkDoors(K, L, dh) {
  const T = BK.T, W = BK.DW, wd = L.ribs ? '#6a747e' : L.wm === 'rock' ? '#4a3a2e' : '#6a4630', m = L.ribs ? 'metal' : 'wood', dk = shadeC(BKc(wd), 0.78), h = dh - 0.04;
  for (const s of [-1, 1]) { const x = s * (W - 0.05), z0 = T + 0.03, z1 = z0 + W - 0.04;
    K.box(m, x - 0.035, 0.02, z0, x + 0.035, h, z1, wd); // the leaf, standing open
    for (const [y0, y1] of [[0.25, h * 0.45], [h * 0.52, h - 0.25]]) K.box(m, x - s * 0.045, y0, z0 + 0.14, x - s * 0.036, y1, z1 - 0.14, dk); // panels on its room side
    K.box('metal', x - s * 0.07, h * 0.46, z1 - 0.16, x - s * 0.04, h * 0.5, z1 - 0.06, '#c8a050'); // handle
    for (const y of [0.35, h - 0.35]) K.cyl('metal', x, y - 0.08, z0 - 0.01, 0.025, 0.025, 0.16, 6, '#2a2a2a'); } // hinges
}
// ----- crystals: a six-sided prism with a pointed tip, from base along dir -----
function bkCrystal(Mb, base, dir, len, rad, col) {
  const a = Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], nz = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
  const u = nz(cr(dir, a)), v = cr(dir, u), ring = (o, r) => { const out = []; for (let k = 0; k < 6; k++) { const t = k / 6 * 6.2832; out.push([o[0] + (u[0] * Math.cos(t) + v[0] * Math.sin(t)) * r, o[1] + (u[1] * Math.cos(t) + v[1] * Math.sin(t)) * r, o[2] + (u[2] * Math.cos(t) + v[2] * Math.sin(t)) * r]); } return out; };
  const top = [base[0] + dir[0] * len * 0.74, base[1] + dir[1] * len * 0.74, base[2] + dir[2] * len * 0.74], tip = [base[0] + dir[0] * len, base[1] + dir[1] * len, base[2] + dir[2] * len], B = ring(base, rad), U = ring(top, rad * 0.92);
  const c2 = shadeC(col, 0.8), mid = [(base[0] + tip[0]) / 2, (base[1] + tip[1]) / 2, (base[2] + tip[2]) / 2];
  const out = (p, q, r, c) => { const n = cr([q[0] - p[0], q[1] - p[1], q[2] - p[2]], [r[0] - p[0], r[1] - p[1], r[2] - p[2]]), m = [(p[0] + q[0] + r[0]) / 3 - mid[0], (p[1] + q[1] + r[1]) / 3 - mid[1], (p[2] + q[2] + r[2]) / 3 - mid[2]]; if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) Mb.tri(p, r, q, c, true); else Mb.tri(p, q, r, c, true); };
  for (let k = 0; k < 6; k++) { const k2 = (k + 1) % 6, c = k & 1 ? col : c2; out(B[k], B[k2], U[k2], c); out(B[k], U[k2], U[k], c); out(U[k], U[k2], tip, k & 1 ? shadeC(col, 1.12) : col); }
}
// a rock face seen from one side: a grid over (s, t) in [0, 1], at(s, t) = point; keep(s, t) leaves holes; faces point towards ref
function bkRockGrid(K, ns, nt, at, colAt, ref, keep, collide = true) {
  const P = []; for (let a = 0; a <= ns; a++) { const row = []; for (let b = 0; b <= nt; b++) row.push(at(a / ns, b / nt)); P.push(row); }
  const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const tri = (p, q, r, c) => { const n = cr([q[0] - p[0], q[1] - p[1], q[2] - p[2]], [r[0] - p[0], r[1] - p[1], r[2] - p[2]]), m = (p[0] + q[0] + r[0]) / 3, my = (p[1] + q[1] + r[1]) / 3, mz = (p[2] + q[2] + r[2]) / 3, R = ref(m, my, mz), d = (R[0] - m) * n[0] + (R[1] - my) * n[1] + (R[2] - mz) * n[2];
    const [x, y, z] = d < 0 ? [p, r, q] : [p, q, r]; K.m.rock.tri(x, y, z, c, true); if (collide) K.c.tri(x, y, z, [0, 0, 0, 1]); };
  for (let a = 0; a < ns; a++) for (let b = 0; b < nt; b++) { const s = (a + 0.5) / ns, t = (b + 0.5) / nt; if (keep && !keep(s, t)) continue; const c = colAt(s, t, P[a][b]); tri(P[a][b], P[a + 1][b], P[a + 1][b + 1], c); tri(P[a][b], P[a + 1][b + 1], P[a][b + 1], shadeC(c, 0.93)); }
}
// ----- the geode: a huge round hollow lined with crystals, two floors high (you come in on its lower floor) -----
// ----- a cave room: an egg-shaped hollow (o.R radii, floor at o.y0) with rock tunnels in from its doorways.
// o.shell(x, y, z) = colour of the rock (x, y, z on a unit ball), o.floor = floor colour, o.dress(C) puts in what makes it special
function bkCave(K, F, o) {
  const y0 = o.y0, R = o.R, c = [0, y0 + (o.cy ?? 1.2), 0], open = F.open, cut = y0 + (o.cut ?? 4.6), W = BK.DW + 0.35, DH = BK.DH + 0.35, hw = F.w * BK.C / 2, hd = F.h * BK.C / 2;
  const wob = o.wob || ((x, y, z) => 0.05 * Math.sin(x * 7.1 + z * 3.3) + 0.035 * Math.sin(y * 9.7 - x * 4.1) + 0.025 * Math.sin(z * 13 + y * 5));
  // the doorways come in from the edge of the piece: which part of the wall a tunnel goes through
  const tun = F.doors.map(([dx, dz]) => Math.abs(dx) / hw > Math.abs(dz) / hd ? { ax: 0, sg: Math.sign(dx), lat: dz, L0: hw } : { ax: 2, sg: Math.sign(dz), lat: dx, L0: hd });
  const inTun = (P, pad = 0) => tun.some(t => Math.sign(P[t.ax]) === t.sg && Math.abs(P[t.ax ? 0 : 2] - t.lat) < W + pad && P[1] < y0 + DH + pad);
  const at = m => { const k = 1 + wob(m[0], m[1], m[2]); return [c[0] + m[0] * R[0] * k, c[1] + m[1] * R[1] * k, c[2] + m[2] * R[2] * k]; };
  const keep = m => { const P = at(m); return P[1] > y0 - 0.4 && !(open && P[1] > cut) && !inTun(P, -0.3); };
  K.m.rock.ico(c[0], c[1], c[2], R, 4, (x, y, z) => { const v = o.shell(x, y, z); return typeof v === 'string' ? BKc(v) : v; }, true, keep, wob);
  K.c.ico(c[0], c[1], c[2], R, 3, () => [0, 0, 0, 1], true, m => { const P = at(m); return P[1] > y0 - 0.4 && !inTun(P, 0.3); }, wob);
  // the floor: flat, filling the bottom
  const fx = R[0] * 1.06, fz = R[2] * 1.06, n = 40, nr = 6, rp = (q, k) => { const t = k / n * 6.2832; return [Math.cos(t) * fx * q / nr, y0, Math.sin(t) * fz * q / nr]; };
  for (let q = 0; q < nr; q++) for (let k = 0; k < n; k++) { const c1 = shadeC(BKc(o.floor), 0.86 + K.r() * 0.2), c2 = shadeC(BKc(o.floor), 0.86 + K.r() * 0.2);
    if (q) K.m.rock.tri(rp(q, k), rp(q, k + 1), rp(q + 1, k + 1), c1, true); K.m.rock.tri(rp(q, k), rp(q + 1, k + 1), rp(q + 1, k), c2, true); }
  K.solid(-hw, y0 - 0.3, -hd, hw, y0, hd);
  // the tunnels in from the doorways, with rough rocks round the inner mouth
  const tc = o.tunnel || '#4a4256';
  for (const t of tun) { const lat = t.lat, ax = t.ax, sg = t.sg, L0 = t.L0, Ra = ax === 0 ? R[0] : R[2], Rl = ax === 0 ? R[2] : R[0], e = Ra * Math.sqrt(Math.max(0, 1 - (lat / Rl) ** 2)) - 1.6;
    const pt = (u, y, w) => ax === 0 ? [sg * u, y, lat + w] : [lat + w, y, sg * u], two = (a, b, cc, d, col) => { col = BKc(col); K.m.rock.tri(a, b, cc, col, true); K.m.rock.tri(a, cc, d, col, true); K.m.rock.tri(a, cc, b, col, true); K.m.rock.tri(a, d, cc, col, true); };
    for (const w of [-BK.DW, BK.DW]) two(pt(L0, y0, w), pt(e, y0, w), pt(e, y0 + BK.DH, w), pt(L0, y0 + BK.DH, w), tc);
    if (!open) two(pt(L0, y0 + BK.DH, -BK.DW), pt(e, y0 + BK.DH, -BK.DW), pt(e, y0 + BK.DH, BK.DW), pt(L0, y0 + BK.DH, BK.DW), shadeC(BKc(tc), 0.85));
    two(pt(L0, y0 + 0.004, -BK.DW), pt(e - 0.5, y0 + 0.004, -BK.DW), pt(e - 0.5, y0 + 0.004, BK.DW), pt(L0, y0 + 0.004, BK.DW), o.floor);
    K.light(pt((L0 + e) / 2, y0 + BK.DH - 0.6, 0), 4 + (L0 - e) / 2, [1, 0.85, 0.65]);
    for (const w of [-1, 1]) { const q = pt((L0 + e) / 2, y0 + BK.DH / 2, w * (BK.DW + 0.6)), hl = Math.max(0.5, (L0 - e) / 2); K.solid(q[0] - (ax === 0 ? hl : 0.5), y0, q[2] - (ax === 0 ? 0.5 : hl), q[0] + (ax === 0 ? hl : 0.5), y0 + BK.DH + 1, q[2] + (ax === 0 ? 0.5 : hl)); }
    for (let k = 0; k < 12; k++) { const w = k < 3 ? -BK.DW - 0.35 : k < 6 ? BK.DW + 0.35 : k < 9 ? (k - 7) * 1.1 : (k - 10) * 1.5, y = k < 6 ? y0 + 0.4 + (k % 3) * 1.15 : k < 9 ? y0 + BK.DH + 0.3 : y0 + BK.DH + 1.2; if (open && y > cut) continue; const q = pt(e + 0.2, y, w); K.ico('rock', q[0], q[1], q[2], [0.6 + K.r() * 0.3, 0.55 + K.r() * 0.3, 0.6 + K.r() * 0.3], 1, (p, qq) => shadeC(BKc(tc), 0.75 + qq * 0.3), (a, b, cc) => 0.07 * Math.sin(a * 9 + b * 5)); } }
  // for the dressing: points on the wall (with the way in), spots on the floor away from the tunnels
  const C = { y0, c, R, open, cut, at, inTun, F,
    wall(minY = 0.5, maxY = 99) { for (let tries = 0; tries < 30; tries++) { const yy = -0.1 + K.r() * 1.1, th = K.r() * 6.2832, rr = Math.sqrt(Math.max(0, 1 - yy * yy)), P = at([Math.cos(th) * rr, yy, Math.sin(th) * rr]);
        if (P[1] < y0 + minY || P[1] > y0 + maxY || (open && P[1] > cut - 0.3) || inTun(P, 1.0)) continue; const d = [-(P[0] - c[0]) / R[0] ** 2, -(P[1] - c[1]) / R[1] ** 2, -(P[2] - c[2]) / R[2] ** 2], dl = Math.hypot(...d); return { P, dir: d.map(v => v / dl) }; } return null; },
    spot(r = 1, edge = 0.85) { for (let tries = 0; tries < 30; tries++) { const a = K.r() * 6.2832, q = Math.sqrt(K.r()) * edge, x = Math.cos(a) * R[0] * q, z = Math.sin(a) * R[2] * q; if (inTun([x, y0, z], r + 1.5) || !F.free(x, z, r)) continue; F.take(x, z, r); return [x, z]; } return null; },
    up: (x, z) => !(open && false), ceilY: (x, z) => { const q = 1 - (x / R[0]) ** 2 - (z / R[2]) ** 2; return q > 0 ? c[1] + R[1] * Math.sqrt(q) : y0; } };
  o.dress(C);
}
// a cone (stalactites, icicles, spikes) from base along dir
function bkCone(Mb, base, dir, len, rad, col, seg = 6) { const a = Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], nz = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
  const u = nz(cr(dir, a)), v = cr(dir, u), tip = [base[0] + dir[0] * len, base[1] + dir[1] * len, base[2] + dir[2] * len], B = []; for (let k = 0; k < seg; k++) { const t = k / seg * 6.2832, r = rad * (0.85 + 0.3 * ((k * 7) % 3) / 2); B.push([base[0] + (u[0] * Math.cos(t) + v[0] * Math.sin(t)) * r, base[1] + (u[1] * Math.cos(t) + v[1] * Math.sin(t)) * r, base[2] + (u[2] * Math.cos(t) + v[2] * Math.sin(t)) * r]); }
  for (let k = 0; k < seg; k++) { const p = B[k], q = B[(k + 1) % seg], n = cr([q[0] - p[0], q[1] - p[1], q[2] - p[2]], [tip[0] - p[0], tip[1] - p[1], tip[2] - p[2]]), m = [p[0] - base[0], p[1] - base[1], p[2] - base[2]], cc = shadeC(col, 0.82 + 0.18 * (k % 2));
    if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) Mb.tri(p, tip, q, cc, true); else Mb.tri(p, q, tip, cc, true); } }
const BK_Y2 = -BK.LV; // the floor of a two-floor cave room (you come in on its lower floor)
function bkGeode(K, F) {
  bkCave(K, F, { y0: BK_Y2, R: [13.4, 9.0, 13.4], floor: '#6e6478', shell: (x, y, z) => { const b = Math.sin(y * 9 + Math.sin(x * 3 + z * 2) * 1.4); return shadeC(BKc(b > 0.55 ? '#a890c8' : b > -0.2 ? '#7e6a9a' : '#625478'), 0.85 + 0.2 * Math.sin(x * 23 + z * 17)); },
    dress(C) { const y0 = C.y0;
      for (let k = 0; k < 26; k++) { const a = K.r() * 6.2832, d = 3 + K.r() * 9, r = 0.12 + K.r() * 0.25; K.ico('rock', Math.cos(a) * d, y0, Math.sin(a) * d, [r, r * 0.6, r], 1, (p, q) => shadeC(BKc('#5a5068'), 0.75 + q * 0.3)); }
      const pc = [['#efe8f6', 0], ['#c8a8f0', 0], ['#9a6ad8', 0], ['#7a4ab8', 1], ['#b07af0', 1], ['#8fd0ff', 1]];
      for (let k = 0; k < 620; k++) { const w = C.wall(); if (!w) continue; const { P, dir } = w, j = [dir[0] + (K.r() - 0.5) * 0.5, dir[1] + (K.r() - 0.5) * 0.5, dir[2] + (K.r() - 0.5) * 0.5], jl = Math.hypot(...j);
        const band = P[1] < y0 + 2.2 ? K.r() * 2 : 1 + K.r() * 5, [h, g] = pc[Math.min(5, Math.floor(band))], len = 0.5 + K.r() * (P[1] > y0 + 5 ? 1.6 : 1.0), base = [P[0] - dir[0] * 0.25, P[1] - dir[1] * 0.25, P[2] - dir[2] * 0.25];
        bkCrystal(K.m.plain, base, j.map(v => v / jl), len, 0.09 + K.r() * 0.22, g ? glowH(h) : BKc(h)); }
      for (let k = 0; k < 7; k++) { const a = k / 7 * 6.2832 + 0.4, d = 9.2 + (k % 2) * 1.6, x = Math.cos(a) * d, z = Math.sin(a) * d; if (C.inTun([x, y0, z], 2.4)) continue; const col = k % 3 === 0 ? '#8fd0ff' : '#b07af0';
        K.ico('rock', x, y0 + 0.1, z, [1.0, 0.45, 1.0], 1, (p, q) => shadeC(BKc('#4a4058'), 0.75 + q * 0.3));
        for (let q = 0; q < 5; q++) { const t = q * 1.3 + a, tl = q ? 0.35 + K.r() * 0.25 : 0.08, dir = [Math.cos(t) * Math.sin(tl) - Math.cos(a) * 0.15, Math.cos(tl), Math.sin(t) * Math.sin(tl) - Math.sin(a) * 0.15], dl = Math.hypot(...dir);
          bkCrystal(K.m.plain, [x + Math.cos(t) * (q ? 0.35 : 0), y0, z + Math.sin(t) * (q ? 0.35 : 0)], dir.map(v => v / dl), q ? 1.4 + K.r() * 1.2 : 3.2 + K.r() * 1.4, q ? 0.22 : 0.42, q ? BKc(col) : glowH(col)); }
        K.solid(x - 0.9, y0, z - 0.9, x + 0.9, y0 + 2.6, z + 0.9); F.take(x, z, 1.6); K.light([x, y0 + 2, z], 9, col === '#8fd0ff' ? [0.5, 0.8, 1] : [0.75, 0.5, 1]); }
      K.light([0, y0 + 5, 0], 18, [0.85, 0.7, 1]); K.light([0, y0 + 1.5, 0], 14, [0.7, 0.6, 1]); } });
}
// a giant mushroom: a stem and a cap with gills underneath (glowing if glow)
function bkShroom(K, x, y, z, h, r, cap, glow, lean = 0) {
  const top = [x + lean * h * 0.3, y + h, z]; K.tube('plain', [[x, y, z], [x + lean * h * 0.12, y + h * 0.5, z], top], Math.max(0.05, r * 0.16), 8, '#e8dcc4');
  K.push(top); K.lathe('plain', [[r * 0.18, -0.02], [r, -0.05], [r * 0.96, r * 0.22], [r * 0.7, r * 0.48], [r * 0.3, r * 0.6], [0, r * 0.62]], 18, cap);
  K.lathe('plain', [[r * 0.95, -0.04], [r * 0.2, -0.16], [0, -0.17]], 18, glow ? glowH(glow) : '#d8c8b0');
  for (let k = 0; k < 6; k++) { const a = k * 1.1, d = r * (0.3 + (k % 3) * 0.18); K.sph('plain', [Math.cos(a) * d, r * (0.5 - (k % 3) * 0.1), Math.sin(a) * d], [r * 0.08, r * 0.03, r * 0.08], 6, '#f4ecd8'); }
  K.pop();
}
function bkMushroom(K, F) {
  bkCave(K, F, { y0: BK_Y2, R: [8.6, 9.0, 8.6], floor: '#4a3e30', tunnel: '#3e3428', shell: (x, y, z) => shadeC(BKc(y < -0.05 ? '#4a4030' : y < 0.4 ? '#3e3a30' : '#34302c'), 0.8 + 0.25 * Math.sin(x * 19 + z * 11 + y * 7)),
    dress(C) { const y0 = C.y0;
      const big = [[0, 0, 5.6, 3.6, '#b84a3a', '#ffd890', 0.1], [-4.4, 3.4, 3.6, 2.2, '#7a4ab8', '#c8a0ff', -0.3], [4.2, -3.6, 4.2, 2.6, '#3a8ab8', '#8ff0ff', 0.25], [3.6, 4.4, 2.6, 1.6, '#c87a30', '#ffc870', 0.2], [-4.6, -3.8, 3, 1.9, '#b84a3a', '#ffd890', -0.2]];
      for (const [x, z, h, r, cap, glow, lean] of big) { if (C.inTun([x, y0, z], 2)) continue; bkShroom(K, x, y0, z, h, r, cap, glow, lean); K.solid(x - 0.35, y0, z - 0.35, x + 0.35, y0 + h, z + 0.35); F.take(x, z, 1); K.light([x, y0 + h - 0.6, z], 8, BKc(glow).slice(0, 3)); }
      for (let k = 0; k < 40; k++) { const s = C.spot(0.3, 0.92); if (!s) continue; const h = 0.3 + K.r() * 0.9; bkShroom(K, s[0], y0, s[1], h, h * (0.45 + K.r() * 0.3), ['#c84a3a', '#e8d8b8', '#7a4ab8', '#3a8ab8'][k % 4], k % 3 ? null : '#c8ffd0', (K.r() - 0.5) * 0.6); }
      for (let k = 0; k < 60; k++) { const w = C.wall(0.3, 6); if (!w) continue; const { P, dir } = w; K.push(P); K.lathe('plain', [[0.32, 0], [0.3, 0.04], [0, 0.06]], 8, k % 4 ? '#c8a878' : glowH('#a0ffb0')); K.pop(); }
      for (let k = 0; k < 30; k++) { const a = K.r() * 6.2832, d = K.r() * 7, y = y0 + 1 + K.r() * 6; K.sph('plain', [Math.cos(a) * d, y, Math.sin(a) * d], 0.035, 4, glowH('#e8ff90')); }
      for (let k = 0; k < 18; k++) { const s = C.spot(0.2, 0.95); if (!s) continue; K.tube('leaf', [[s[0], y0, s[1]], [s[0] + 0.1, y0 + 0.3, s[1]], [s[0] + 0.2, y0 + 0.35, s[1] + 0.1]], 0.03, 3, '#3a6a3a'); }
      K.light([0, y0 + 2, 0], 14, [0.7, 1, 0.6]); } });
}
function bkLake(K, F) {
  bkCave(K, F, { y0: BK_Y2, R: [13.4, 9.0, 13.4], floor: '#6a6a62', tunnel: '#4a4e56', shell: (x, y, z) => shadeC(BKc(y < 0 ? '#5a6268' : '#4a525c'), 0.8 + 0.22 * Math.sin(x * 17 + z * 13 + y * 9)),
    dress(C) { const y0 = C.y0, lr = 8.2;
      // the lake: still water in the middle (shallow), a shore of pebbles, an island with a glowing tree, stepping stones
      const n = 36; for (let k = 0; k < n; k++) { const a0 = k / n * 6.2832, a1 = (k + 1) / n * 6.2832, r0 = lr * (1 + 0.08 * Math.sin(a0 * 3)), r1 = lr * (1 + 0.08 * Math.sin(a1 * 3));
        K.m.plain.tri([0, y0 + 0.04, 0], [Math.cos(a1) * r1, y0 + 0.04, Math.sin(a1) * r1], [Math.cos(a0) * r0, y0 + 0.04, Math.sin(a0) * r0], [0.12, 0.26, 0.34, 1], true);
        K.ico('rock', Math.cos(a0) * r0, y0, Math.sin(a0) * r0, [0.4 + K.r() * 0.3, 0.2, 0.4 + K.r() * 0.3], 1, (p, q) => shadeC(BKc('#7a7870'), 0.75 + q * 0.3)); }
      for (let a = 0; a < 6.28; a += 0.5) F.take(Math.cos(a) * lr * 0.5, Math.sin(a) * lr * 0.5, lr * 0.55);
      K.ico('rock', 0, y0 - 0.2, 0, [2.4, 0.7, 2.2], 1, (p, q) => shadeC(BKc(q > 0.6 ? '#4f6e44' : '#6a645c'), 0.75 + q * 0.3)); K.solid(-1.8, y0, -1.8, 1.8, y0 + 0.4, 1.8);
      K.tube('bark', [[0, y0 + 0.4, 0], [0.2, y0 + 2, 0.1], [-0.2, y0 + 3.4, 0], [0.1, y0 + 4.4, 0.2]], 0.22, 8, '#5a4636');
      for (let k = 0; k < 7; k++) { const a = k * 0.9, br = [[0.1, y0 + 3.6, 0.1], [Math.cos(a) * 1.4, y0 + 4.2 + (k % 3) * 0.3, Math.sin(a) * 1.4]]; K.tube('bark', br, 0.07, 5, '#5a4636'); K.ico('leaf', br[1][0], br[1][1] + 0.2, br[1][2], [0.9, 0.6, 0.9], 1, () => glowH(k % 2 ? '#8ff0d0' : '#c8ffe8')); }
      K.light([0, y0 + 4, 0], 12, [0.5, 1, 0.85]); K.solid(-0.3, y0, -0.3, 0.3, y0 + 4, 0.3);
      for (let k = 0; k < 6; k++) { const z = -lr + 0.8 + k * 1.15, x = 0.3 * Math.sin(k * 1.7); K.cyl('rock', x, y0, z, 0.45, 0.5, 0.18, 9, '#7a7870'); }
      // a little rowing boat pulled up on the shore
      K.push([lr * 0.72, y0 + 0.05, lr * 0.5], M4.rotY(0.7)); K.lathe('wood', [[0, 0], [0.55, 0.05], [0.62, 0.4]], 14, '#7a5232'); K.box('wood', -0.5, 0.3, -0.06, 0.5, 0.34, 0.06, '#5a3a24'); K.pop(); F.take(lr * 0.72, lr * 0.5, 1);
      for (let k = 0; k < 50; k++) { const w = C.wall(1.5); if (!w) continue; K.sph('plain', w.P, 0.05, 4, glowH('#9ad8ff')); }
      K.light([-6, y0 + 3, -6], 12, [0.5, 0.7, 1]); K.light([6, y0 + 3, 6], 12, [0.5, 0.7, 1]); } });
}
function bkLavaCave(K, F) {
  bkCave(K, F, { y0: BK_Y2, R: [8.6, 9.0, 8.6], floor: '#2e2a2a', tunnel: '#2a2626', shell: (x, y, z) => shadeC(BKc(y < -0.05 ? '#3a2e2a' : '#2a2424'), 0.75 + 0.3 * Math.sin(x * 21 + z * 17 + y * 13)),
    dress(C) { const y0 = C.y0;
      // a glowing river of lava across the floor, crossed by a stone bridge
      const lw = 1.3; K.box('plain', -9, y0 + 0.01, -lw, 9, y0 + 0.03, lw, glowH('#ff6a20')); for (let x = -8; x < 8; x += 1.3) K.ico('plain', x + K.r() * 0.6, y0 + 0.03, (K.r() - 0.5) * 1.6, [0.35, 0.05, 0.25], 0, () => glowH('#ffc040'));
      for (const s of [-1, 1]) for (let x = -8.5; x < 8.5; x += 0.9) K.ico('rock', x, y0, s * (lw + 0.2), [0.45, 0.25, 0.35], 1, (p, q) => shadeC(BKc('#1e1a1a'), 0.7 + q * 0.3));
      for (let x = -8; x < 8; x += 2) F.take(x, 0, 1.6);
      K.box('rock', -1.2, y0, -lw - 0.6, 1.2, y0 + 0.5, lw + 0.6, '#4a4442', true); for (const s of [-1, 1]) K.box('rock', s * 1.2 - 0.15, y0 + 0.5, -lw - 0.6, s * 1.2 + 0.15, y0 + 1.1, lw + 0.6, '#3a3432', true);
      // basalt columns: six-sided pillars of different heights round the walls
      for (let k = 0; k < 36; k++) { const a = k / 36 * 6.2832, d = 6.6 + (k % 3) * 0.6, x = Math.cos(a) * d, z = Math.sin(a) * d; if (C.inTun([x, y0, z], 1) || Math.abs(z) < lw + 0.5) continue; const h = 1 + ((k * 7) % 5) * 0.7 + K.r();
        K.cyl('rock', x, y0, z, 0.55, 0.55, h, 6, shadeC(BKc('#3a3634'), 0.85 + K.r() * 0.2)); K.cyl('rock', x, y0 + h, z, 0.55, 0.5, 0.06, 6, '#4a4442'); K.solid(x - 0.4, y0, z - 0.4, x + 0.4, y0 + h, z + 0.4); }
      for (let k = 0; k < 40; k++) { const w = C.wall(2); if (!w) continue; const { P, dir } = w; bkCone(K.m.rock, P, [0, -1, 0], 0.6 + K.r() * 1.2, 0.25, BKc('#2a2424')); if (k % 4 === 0) K.sph('plain', P, [0.25, 0.05, 0.25], 6, glowH('#ff7a30')); }
      for (let k = 0; k < 20; k++) { const a = K.r() * 6.2832, d = K.r() * 6; K.sph('plain', [Math.cos(a) * d, y0 + 0.5 + K.r() * 5, Math.sin(a) * d * 0.4], 0.03, 4, glowH('#ffb040')); }
      K.light([0, y0 + 5, 0], 15, [1, 0.55, 0.3]); K.light([-5, y0 + 0.6, 0], 12, [1, 0.45, 0.15]); K.light([5, y0 + 0.6, 0], 12, [1, 0.45, 0.15]); K.light([0, y0 + 1, 0], 10, [1, 0.5, 0.2]); } });
}
function bkIceCave(K, F) {
  bkCave(K, F, { y0: BK_Y2, R: [8.6, 9.0, 8.6], floor: '#dfeef6', tunnel: '#9ab8cc', shell: (x, y, z) => shadeC(BKc(y < 0 ? '#bcd8ea' : '#9ac4e0'), 0.85 + 0.18 * Math.sin(x * 15 + z * 11 + y * 19)),
    dress(C) { const y0 = C.y0;
      // icicles hanging all over the roof, ice spikes on the floor, a frozen pond and snow drifts
      for (let k = 0; k < 160; k++) { const w = C.wall(3.5); if (!w) continue; bkCone(K.m.plain, [w.P[0], w.P[1] + 0.2, w.P[2]], [0, -1, 0], 0.5 + K.r() * 2.2, 0.08 + K.r() * 0.2, k % 5 ? BKc('#e8f6ff') : glowH('#bfe8ff')); }
      for (let k = 0; k < 12; k++) { const s = C.spot(0.8, 0.8); if (!s) continue; for (let q = 0; q < 4; q++) { const t = q * 1.6 + k, tl = q ? 0.4 : 0.05; bkCrystal(K.m.plain, [s[0], y0, s[1]], [Math.cos(t) * Math.sin(tl), Math.cos(tl), Math.sin(t) * Math.sin(tl)], q ? 0.9 + K.r() : 1.8 + K.r() * 1.2, q ? 0.14 : 0.24, q || k % 3 ? BKc(q ? '#cfeaff' : '#b8e0ff') : glowH('#9ad8ff')); } K.solid(s[0] - 0.3, y0, s[1] - 0.3, s[0] + 0.3, y0 + 1.6, s[1] + 0.3); }
      const pr = 3; K.cyl('plain', 0, y0 + 0.01, 0, pr, pr, 0.02, 28, [0.62, 0.78, 0.88, 1]); for (let k = 0; k < 8; k++) K.box('plain', -pr * 0.7 + k * 0.4, y0 + 0.032, -0.02 + (k % 3) * 0.3 - 0.4, -pr * 0.7 + k * 0.4 + 0.5, y0 + 0.034, (k % 3) * 0.3 - 0.37, [0.86, 0.93, 0.98, 1]); F.take(0, 0, pr + 0.4);
      for (let k = 0; k < 14; k++) { const w = C.wall(-0.5, 1.2); if (!w) continue; K.ico('plain', w.P[0], y0, w.P[2], [1.1 + K.r(), 0.4 + K.r() * 0.3, 1.1 + K.r()], 1, (p, q) => shadeC(BKc('#f4faff'), 0.9 + q * 0.1)); }
      K.light([0, y0 + 5, 0], 16, [0.75, 0.9, 1]); K.light([-5, y0 + 3, 4], 9, [0.6, 0.85, 1]); } });
}
function bkStalactite(K, F) {
  bkCave(K, F, { y0: BK_Y2, R: [13.4, 9.0, 13.4], floor: '#a8987e', tunnel: '#8a7a64', shell: (x, y, z) => { const b = Math.sin(y * 14 + Math.sin(x * 4 + z * 3)); return shadeC(BKc(b > 0.3 ? '#c8b896' : b > -0.4 ? '#b0a080' : '#9a8a70'), 0.85 + 0.15 * Math.sin(x * 25 + z * 19)); },
    dress(C) { const y0 = C.y0, lime = ['#d8c8a8', '#c8b898', '#e0d4b8'];
      for (let k = 0; k < 180; k++) { const w = C.wall(3); if (!w) continue; bkCone(K.m.rock, [w.P[0], w.P[1] + 0.3, w.P[2]], [0, -1, 0], 0.4 + K.r() * (k % 7 ? 1.6 : 3.4), 0.1 + K.r() * 0.35, BKc(lime[k % 3]), 7); }
      for (let k = 0; k < 40; k++) { const s = C.spot(0.5, 0.9); if (!s) continue; const h = 0.4 + K.r() * (k % 5 ? 1.2 : 2.6); bkCone(K.m.rock, [s[0], y0 - 0.05, s[1]], [0, 1, 0], h, 0.2 + h * 0.18, BKc(lime[k % 3]), 7); if (h > 1) K.solid(s[0] - 0.25, y0, s[1] - 0.25, s[0] + 0.25, y0 + h * 0.7, s[1] + 0.25); }
      // where the two meet: columns from floor to roof
      for (let k = 0; k < 5; k++) { const s = C.spot(1.2, 0.7); if (!s) continue; const top = C.ceilY(s[0], s[1]); if (C.open && top > C.cut) continue;
        K.push([s[0], y0, s[1]]); K.lathe('rock', [[1.1, 0], [0.7, 0.8], [0.45, (top - y0) * 0.45], [0.38, (top - y0) * 0.55], [0.6, (top - y0) * 0.85], [1.2, top - y0 + 0.3]], 12, lime[k % 3]); K.pop();
        K.solid(s[0] - 0.6, y0, s[1] - 0.6, s[0] + 0.6, top, s[1] + 0.6); }
      for (let k = 0; k < 6; k++) { const s = C.spot(0.8, 0.85); if (!s) continue; K.push([s[0], y0, s[1]]); K.lathe('rock', [[0.9, 0], [0.95, 0.12], [0.82, 0.14], [0, 0.06]], 16, '#c8b898'); K.pop(); K.cyl('plain', s[0], y0 + 0.1, s[1], 0.8, 0.8, 0.01, 16, [0.4, 0.7, 0.75, 0.6]); }
      K.light([0, y0 + 5, 0], 18, [1, 0.88, 0.7]); K.light([-7, y0 + 2, 5], 10, [1, 0.8, 0.6]); K.light([7, y0 + 2, -5], 10, [1, 0.8, 0.6]); } });
}
function bkRoots(K, F) {
  bkCave(K, F, { y0: BK_Y2, R: [8.6, 9.0, 8.6], floor: '#5a4632', tunnel: '#4a3a2a', shell: (x, y, z) => shadeC(BKc(y < 0 ? '#5e4834' : '#4e3c2c'), 0.8 + 0.22 * Math.sin(x * 13 + z * 17 + y * 11)),
    dress(C) { const y0 = C.y0, tr = C.ceilY(0, 0);
      // a great glowing tree in the middle whose roots spread over the walls and roof
      K.tube('bark', [[0, y0, 0], [0.3, y0 + 2.5, -0.2], [-0.2, y0 + 5, 0.2], [0, Math.min(tr, C.open ? C.cut : 99), 0]], 0.75, 12, '#6a5240'); K.solid(-0.8, y0, -0.8, 0.8, y0 + 8, 0.8); F.take(0, 0, 2.4);
      for (let k = 0; k < 9; k++) { const a = k / 9 * 6.2832, r = 2.4 + K.r(); K.tube('bark', [[0, y0 + 0.6, 0], [Math.cos(a) * r * 0.5, y0 + 0.3, Math.sin(a) * r * 0.5], [Math.cos(a) * r, y0 + 0.05, Math.sin(a) * r]], 0.22, 6, '#5e4836'); }
      for (let k = 0; k < 9; k++) { const a = k * 0.7, br = [[0, y0 + 3.5 + (k % 3) * 0.6, 0], [Math.cos(a) * 1.6, y0 + 4.2 + (k % 3) * 0.5, Math.sin(a) * 1.6], [Math.cos(a) * 2.8, y0 + 4.8 + (k % 2) * 0.6, Math.sin(a) * 2.8]]; if (C.open && br[2][1] > C.cut) continue; K.tube('bark', br, 0.12, 6, '#6a5240'); K.ico('leaf', br[2][0], br[2][1] + 0.3, br[2][2], [1.1, 0.7, 1.1], 1, () => glowH(k % 3 ? '#ffd890' : '#ffb8e0')); }
      for (let k = 0; k < 16; k++) { const a = K.r() * 6.2832, b = a + (K.r() - 0.5) * 1.6, w1 = C.at([Math.cos(a) * 0.5, 0.85, Math.sin(a) * 0.5]), w2 = C.at([Math.cos(b) * 0.9, 0.1, Math.sin(b) * 0.9]); if (C.inTun(w2, 1.5) || (C.open && w1[1] > C.cut)) continue;
        const mid = [(w1[0] + w2[0]) * 0.62, (w1[1] + w2[1]) / 2, (w1[2] + w2[2]) * 0.62]; K.tube('bark', [w1, mid, w2], 0.12 + K.r() * 0.14, 6, '#5a4432'); }
      for (let k = 0; k < 40; k++) { const w = C.wall(2.5); if (!w) continue; K.tube('leaf', [w.P, [w.P[0], w.P[1] - 0.6 - K.r() * 1.2, w.P[2]]], 0.02, 3, '#5a7a3a'); K.sph('plain', [w.P[0], w.P[1] - 0.4, w.P[2]], 0.05, 4, glowH('#ffe890')); }
      for (let k = 0; k < 20; k++) { const s = C.spot(0.3, 0.9); if (!s) continue; K.tube('leaf', [[s[0], y0, s[1]], [s[0] + 0.15, y0 + 0.4, s[1]], [s[0] + 0.3, y0 + 0.5, s[1] + 0.1]], 0.04, 3, '#4a7a3a'); }
      K.light([0, y0 + 5, 0], 15, [1, 0.85, 0.6]); K.light([0, y0 + 1.5, 0], 10, [1, 0.8, 0.55]); } });
}
function bkFossil(K, F) {
  bkCave(K, F, { y0: BK_Y2, R: [13.4, 9.0, 8.6], floor: '#c8a878', tunnel: '#a8885a', shell: (x, y, z) => { const b = Math.floor((y + 1) * 6) % 3; return shadeC(BKc(['#c89a68', '#b8885a', '#d8b080'][b]), 0.86 + 0.14 * Math.sin(x * 21 + z * 13)); },
    dress(C) { const y0 = C.y0, bone = '#efe4cc';
      // a giant skeleton of a long-gone sea creature lying across the floor: a curved spine, ribs, a long skull with teeth, flippers
      const sp = []; for (let k = 0; k <= 24; k++) { const t = k / 24, x = -9.5 + t * 18, y = y0 + 0.55 + Math.sin(t * 3.1416) * 0.7, z = Math.sin(t * 5) * 1.4; sp.push([x, y, z]); }
      for (let k = 0; k < sp.length; k++) { const [x, y, z] = sp[k], r = 0.32 * (1 - Math.abs(k - 9) / 30); K.sph('plain', [x, y, z], [r * 0.7, r, r], 8, bone); K.cyl('plain', x, y + r * 0.6, z, 0.06, 0.03, r * 1.4, 5, bone);
        if (k > 3 && k < 16) for (const s of [-1, 1]) { const rl = 1.6 * Math.sin((k - 3) / 13 * 3.1416) + 0.6; K.tube('plain', [[x, y, z], [x + 0.05, y + 0.45, z + s * rl * 0.45], [x + 0.1, y + 0.2, z + s * rl * 0.9], [x + 0.15, y0 + 0.05, z + s * rl]], 0.07, 5, bone); } }
      K.tube('plain', sp, 0.12, 6, shadeC(BKc(bone), 0.9));
      const hd = sp[sp.length - 1]; K.push([hd[0] + 1.2, hd[1] - 0.3, hd[2]]); K.sph('plain', [0, 0, 0], [1.4, 0.55, 0.6], 12, bone); K.sph('plain', [-0.1, 0.15, 0.32], 0.16, 8, '#2a2018'); K.sph('plain', [-0.1, 0.15, -0.32], 0.16, 8, '#2a2018'); K.box('plain', 0.2, -0.55, -0.35, 1.9, -0.4, 0.35, bone);
        for (let k = 0; k < 8; k++) K.cyl('plain', 0.4 + k * 0.18, -0.4, (k % 2 ? 0.25 : -0.25), 0.04, 0, 0.18, 4, '#fff8e8'); K.pop();
      for (const s of [-1, 1]) K.tube('plain', [[sp[6][0], sp[6][1], sp[6][2]], [sp[6][0] + 0.6, y0 + 0.4, s * 2.6], [sp[6][0] + 1.6, y0 + 0.1, s * 3.6]], 0.11, 5, bone);
      for (let k = 0; k < sp.length; k += 2) F.take(sp[k][0], sp[k][2], 2.2); K.solid(-10, y0, -2.4, 11, y0 + 1.4, 2.4);
      // a dig: lanterns on poles, a pick and a shovel, a rope line
      for (const [x, z] of [[-6, 4.8], [2, 5.2], [7, -4.6], [-3, -5]]) { K.cyl('wood', x, y0, z, 0.06, 0.05, 2.1, 6, '#6a4a32'); K.box('plain', x - 0.1, y0 + 1.8, z - 0.1, x + 0.1, y0 + 2.05, z + 0.1, glowH('#ffc870')); K.light([x, y0 + 2, z], 8, [1, 0.8, 0.5]); }
      K.push([4, y0, 5.6], M4.rotY(0.4)); K.cyl('wood', 0, 0, 0, 0.04, 0.04, 1.3, 5, '#7a5232'); K.box('metal', -0.35, 1.25, -0.04, 0.35, 1.32, 0.04, '#6a6e74'); K.pop();
      for (let k = 0; k < 30; k++) { const w = C.wall(0.8, 5); if (!w) continue; K.ico('rock', w.P[0], w.P[1], w.P[2], [0.25, 0.25, 0.25], 0, () => BKc(k % 3 ? '#a87a4a' : '#efe4cc')); }
      K.light([0, y0 + 5, 0], 18, [1, 0.88, 0.7]); } });
}
function bkGlowworm(K, F) {
  bkCave(K, F, { y0: 0, cy: 0.6, cut: 3.2, R: [4.0, 3.5, 14], floor: '#4e4a48', tunnel: '#3a3836', wob: (x, y, z) => 0.12 * Math.sin(z * 6 + x * 3) + 0.06 * Math.sin(y * 9 + z * 11), shell: (x, y, z) => shadeC(BKc(y < 0 ? '#4a4644' : '#3a3634'), 0.8 + 0.25 * Math.sin(x * 19 + z * 31 + y * 13)),
    dress(C) { const y0 = C.y0;
      // thousands of little blue lights on threads hanging from the roof, a trickle of water along the floor
      for (let k = 0; k < 500; k++) { const w = C.wall(1.6); if (!w) continue; const l = 0.1 + K.r() * 0.5; K.cyl('plain', w.P[0], w.P[1] - l, w.P[2], 0.004, 0.004, l, 3, [0.8, 0.9, 1, 0.4]); K.sph('plain', [w.P[0], w.P[1] - l, w.P[2]], 0.035, 4, glowH(k % 4 ? '#7ad8ff' : '#a8fff0')); }
      K.box('plain', -0.3, y0 + 0.01, -13, 0.3, y0 + 0.025, 13, [0.25, 0.45, 0.55, 0.5]); for (let z = -12; z < 12; z += 4) F.take(0, z, 0.4);
      for (let k = 0; k < 24; k++) { const s = C.spot(0.3, 0.9); if (!s) continue; K.ico('rock', s[0], y0, s[1], [0.25 + K.r() * 0.2, 0.18, 0.25], 1, (p, q) => shadeC(BKc('#5a5654'), 0.75 + q * 0.3)); }
      for (const z of [-9, 0, 9]) K.light([0, y0 + 2.5, z], 9, [0.35, 0.75, 1]); } });
}
// the spiral cavern: a round shaft one floor deep with a rock ramp spiralling round its wall, in at the top, out at the bottom
function bkSpiral(K, F) {
  const yb = -BK.LV, yt = BK.H, open = F.open, cut = 1.0, Rw = 8.6, top = open ? cut : yt + 0.5, r0 = 5.2, r1 = Rw - 0.2;
  const dTop = [-5, -10], dBot = [5, 10], aOf = (x, z) => Math.atan2(z, x), a0 = aOf(-5, -7), a1 = aOf(5, 7) + 6.2832 * 1, wr = (a, y) => Rw + 0.35 * Math.sin(a * 5 + y * 0.7) + 0.2 * Math.sin(a * 13 - y * 1.3);
  const hole = (a, y) => { const p = [Math.cos(a) * Rw, Math.sin(a) * Rw]; return (Math.abs(p[0] - dTop[0]) < BK.DW + 0.3 && p[1] < 0 && y > -0.4 && y < BK.DH + 0.25) || (Math.abs(p[0] - dBot[0]) < BK.DW + 0.3 && p[1] > 0 && y > yb - 0.4 && y < yb + BK.DH + 0.25); };
  bkRockGrid(K, 64, 14, (s, t) => { const a = s * 6.2832, y = yb - 0.4 + t * (top - yb + 0.4), r = wr(a, y); return [Math.cos(a) * r, y, Math.sin(a) * r]; }, (s, t, p) => { const b = Math.floor((p[1] + 9) / 1.3) % 3; return shadeC(BKc(['#7a6e66', '#8a7a6a', '#6a625e'][b]), 0.82 + 0.16 * Math.sin(p[0] * 3 + p[2] * 4)); }, (x, y, z) => [0, y, 0], (s, t) => !hole(s * 6.2832, yb - 0.4 + t * (top - yb + 0.4)));
  if (!open) bkRockGrid(K, 32, 6, (s, t) => { const a = s * 6.2832, r = t * (Rw + 0.6); return [Math.cos(a) * r, yt + 0.3 - 0.6 * Math.abs(Math.sin(a * 3 + r)), Math.sin(a) * r]; }, (s, t, p) => shadeC(BKc('#5e5654'), 0.8 + 0.15 * Math.sin(p[0] + p[2])), (x, y, z) => [x, yb, z]);
  // the short tunnels through to the next rooms
  for (const [[dx, dz], dy] of [[dTop, 0], [dBot, yb]]) { const z0 = Math.sign(dz) * (Rw - 1.2), z1 = Math.sign(dz) * 10; for (const w of [-1, 1]) K.box('rock', dx + w * BK.DW - (w > 0 ? 0 : 0.5), dy, Math.min(z0, z1), dx + w * BK.DW + (w > 0 ? 0.5 : 0), dy + BK.DH, Math.max(z0, z1), '#6a625e', true);
    if (!open || dy + BK.DH < cut) K.box('rock', dx - BK.DW - 0.5, dy + BK.DH, Math.min(z0, z1), dx + BK.DW + 0.5, dy + BK.DH + 0.5, Math.max(z0, z1), '#5e5654', true); K.box('rock', dx - BK.DW, dy - 0.3, Math.min(z0, z1), dx + BK.DW, dy, Math.max(z0, z1), '#8a7a6e', true); }
  // the bottom: a round pool with a glowing plant island
  K.box('rock', -10, yb - 0.3, -10, 10, yb, 10, '#7a6e66', true); K.cyl('plain', 0, yb + 0.02, 0, 3.2, 3.2, 0.02, 28, [0.25, 0.5, 0.55, 0.7]); K.lathe('rock', [[3.4, -0.02], [3.5, 0.25], [3.2, 0.3], [3.15, 0.02]], 28, '#6a625e'); F.take(0, 0, 3.6);
  K.ico('rock', 0, yb, 0, [1, 0.4, 1], 1, (p, q) => shadeC(BKc('#4f6e44'), 0.75 + q * 0.3)); for (let k = 0; k < 9; k++) { const a = k * 0.7; K.tube('leaf', [[0, yb + 0.3, 0], [Math.cos(a) * 0.5, yb + 1.2, Math.sin(a) * 0.5], [Math.cos(a) * 1, yb + 1.5, Math.sin(a) * 1]], 0.05, 4, '#4a8a4a'); K.sph('plain', [Math.cos(a) * 1, yb + 1.55, Math.sin(a) * 1], 0.12, 6, glowH('#b8ffd0')); }
  K.light([0, yb + 1.6, 0], 12, [0.6, 1, 0.75]);
  // the ramp: from the top doorway round and down to the bottom one, with a rope rail on its open side
  K.box('rock', dTop[0] - BK.DW - 0.4, -0.5, -Rw - 0.4, dTop[0] + BK.DW + 0.6, 0, -Rw + 2.6, '#8a7a6e', true);
  const N = 72, py = a => (a - a0) / (a1 - a0) * (yb - 0), P = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r]; let prev = null;
  for (let k = 0; k < N; k++) { const aa = a0 + (a1 - a0) * k / N, ab = a0 + (a1 - a0) * (k + 1) / N, ya = py(aa), yb2 = py(ab), col = BKc(k & 1 ? '#8a7a6e' : '#82746a');
    const A = P(aa, r0, ya), B = P(ab, r0, yb2), Cc = P(ab, r1, yb2), D = P(aa, r1, ya); K.m.rock.quad(A, B, Cc, D, col, true); K.m.rock.quad(A, D, Cc, B, col, true); K.slope(A, B, Cc, D);
    const A2 = P(aa, r0, ya - 0.5), B2 = P(ab, r0, yb2 - 0.5), C2 = P(ab, r1, yb2 - 0.5), D2 = P(aa, r1, ya - 0.5); K.m.rock.quad(A, A2, B2, B, shadeC(col, 0.75), true); K.m.rock.quad(A, B, B2, A2, shadeC(col, 0.75), true); K.m.rock.quad(A2, D2, C2, B2, shadeC(col, 0.6), true); K.m.rock.quad(A2, B2, C2, D2, shadeC(col, 0.6), true);
    K.slope(A, A2, B2, B);
    if (k % 4 === 0) { const q = P(aa, r0 + 0.15, ya); K.cyl('wood', q[0], q[1], q[2], 0.06, 0.05, 1, 6, '#6a4a32'); const top2 = [q[0], q[1] + 0.92, q[2]]; if (prev) K.tube('wood', [prev, [(prev[0] + top2[0]) / 2, (prev[1] + top2[1]) / 2 - 0.15, (prev[2] + top2[2]) / 2], top2], 0.022, 4, '#b89a6a'); prev = top2;
      if (k % 16 === 0) { K.box('plain', q[0] - 0.07, q[1] + 1.0, q[2] - 0.07, q[0] + 0.07, q[1] + 1.2, q[2] + 0.07, glowH('#ffc870')); if (!open) K.light([q[0] * 0.9, q[1] + 1.4, q[2] * 0.9], 9, [1, 0.75, 0.45]); } } }
  for (let k = 0; k < 30; k++) { const a = K.r() * 6.2832, y = yb + 0.5 + K.r() * (Math.min(top, yt) - yb - 1), r = wr(a, y) - 0.1; K.sph('plain', [Math.cos(a) * r, y, Math.sin(a) * r], [0.12, 0.06, 0.12], 6, glowH(k % 2 ? '#7af0c8' : '#a8f07a')); }
}
// ----- the ravine: a long deep crack in the rock, two floors deep, with a ledge path down one side and a stream at the bottom -----
function bkRavine(K, F) {
  const yb = -BK.LV, yt = BK.H, Z = F.h * BK.C / 2, open = F.open, cut = 1.0, DW = BK.DW, DH = BK.DH;
  const wallX = (sd, z, y) => sd * (4.1 + 0.45 * Math.sin(z * 0.37 + y * 0.21 + sd) + 0.25 * Math.sin(z * 1.31 - y * 0.83 + sd * 2) + 0.2 * Math.floor(Math.sin(y * 0.9 + z * 0.05) * 2) / 2);
  const strata = y => { const b = Math.floor((y + 9) / 1.1) % 4; return ['#8a5a44', '#a8826a', '#6e6266', '#9a7058'][b]; };
  const top = open ? cut : yt + 0.4;
  for (const sd of [-1, 1]) bkRockGrid(K, 40, 14, (s, t) => { const z = -Z + 0.3 + s * (2 * Z - 0.6), y = yb - 0.4 + t * (top - yb + 0.4); return [wallX(sd, z, y), y, z]; }, (s, t, p) => shadeC(BKc(strata(p[1] + 0.3 * Math.sin(p[2] * 0.3))), 0.8 + 0.18 * Math.sin(p[2] * 3.1 + p[1] * 5.3)), (x, y, z) => [0, y, z]);
  // the ends, with their doorways (the top one at the north end, the bottom one at the south end)
  for (const [sd, dy] of [[-1, 0], [1, yb]]) { const z = sd * (Z - 0.35);
    bkRockGrid(K, 12, 14, (s, t) => { const x = -4.9 + s * 9.8, y = yb - 0.4 + t * (top - yb + 0.4); return [x, y, z + sd * 0.15 * Math.sin(x * 1.7 + y * 1.1)]; }, (s, t, p) => shadeC(BKc(strata(p[1])), 0.78 + 0.15 * Math.sin(p[0] * 4 + p[1] * 3)), (x, y, zz) => [x, y, 0], (s, t) => { const x = -4.9 + s * 9.8, y = yb - 0.4 + t * (top - yb + 0.4); return !(Math.abs(x) < DW + 0.3 && y > dy - 0.5 && y < dy + DH + 0.25); });
    // the short tunnel through to the next room
    for (const w of [-1, 1]) { K.box('rock', w * DW - (w > 0 ? 0 : 0.5), dy, Math.min(z, sd * Z), w * DW + (w > 0 ? 0.5 : 0), dy + DH, Math.max(z, sd * Z), '#6e6266', true); } if (!open || dy + DH < cut) K.box('rock', -DW - 0.5, dy + DH, Math.min(z, sd * Z), DW + 0.5, dy + DH + 0.5, Math.max(z, sd * Z), '#5e5458', true);
    K.box('rock', -DW, dy - 0.3, Math.min(z, sd * Z) - 0.4, DW, dy, Math.max(z, sd * Z) + 0.4, '#7a6a62', true); }
  if (!open) bkRockGrid(K, 40, 6, (s, t) => { const z = -Z + 0.3 + s * (2 * Z - 0.6), x = -5 + t * 10; return [x, yt + 0.2 - 0.5 * Math.abs(Math.sin(z * 0.9 + x * 1.3)), z]; }, (s, t, p) => shadeC(BKc('#5e5458'), 0.8 + 0.15 * Math.sin(p[2] * 2 + p[0])), (x, y, z) => [x, yb, z]);
  // the bottom: stones, and a little stream down the west side
  K.box('rock', -5, yb - 0.3, -Z, 5, yb, Z, '#7a6a62', true);
  K.box('plain', -3.7, yb + 0.012, -Z + 0.6, -2.3, yb + 0.03, Z - 0.6, [0.22, 0.42, 0.5, 0.5]);
  for (let k = 0; k < 30; k++) { const z = -Z + 1 + K.r() * (2 * Z - 2), x = k % 2 ? -3.9 + K.r() * 0.5 : -2.2 - K.r() * 0.6, r = 0.2 + K.r() * 0.35; K.ico('rock', x, yb + r * 0.3, z, [r, r * 0.7, r], 1, (p, q) => shadeC(BKc(q > 0.6 ? '#4f6e44' : '#7a6e72'), 0.72 + q * 0.3)); }
  for (let k = 0; k < 6; k++) { const z = -Z + 4 + k * 6.5, x = -1 + K.r() * 1.4, r = 0.5 + K.r() * 0.5; K.ico('rock', x, yb + r * 0.4, z, [r, r * 0.8, r * 1.1], 1, (p, q) => shadeC(BKc('#7a6e72'), 0.72 + q * 0.3), (a, b, c) => 0.08 * Math.sin(a * 7 + c * 5)); K.solid(x - r * 0.8, yb, z - r * 0.8, x + r * 0.8, yb + r * 1.1, z + r * 0.8); F.take(x, z, r + 0.3); }
  // the ledge path: from the north doorway at the top down to the bottom at the south end
  const zA = -Z + 3.2, zB = Z - 4, yA = 0, x0 = 0.9, x1 = 4.6, py = z => z <= zA ? yA : z >= zB ? yb : yA + (yb - yA) * (z - zA) / (zB - zA);
  K.box('rock', -DW - 0.3, yb, -Z, x1, yA, zA, '#8a7a6e', true); // the landing inside the north doorway
  const N = 16; for (let k = 0; k < N; k++) { const za = zA + (zB - zA) * k / N, zb = zA + (zB - zA) * (k + 1) / N, ya = py(za), yb2 = py(zb), col = BKc(k & 1 ? '#8a7a6e' : '#82746a');
    K.m.rock.quad([x0, ya, za], [x0, yb2, zb], [x1, yb2, zb], [x1, ya, za], col, true); K.m.rock.quad([x0, ya, za], [x0, yb, za], [x0, yb, zb], [x0, yb2, zb], shadeC(col, 0.78), true); K.m.rock.quad([x0, ya, za], [x0, yb2, zb], [x0, yb, zb], [x0, yb, za], shadeC(col, 0.78), true);
    K.slope([x0, ya, za], [x0, yb2, zb], [x1, yb2, zb], [x1, ya, za]); K.slope([x0, ya, za], [x0, yb, za], [x0, yb, zb], [x0, yb2, zb]); }
  // a rope rail along its edge, on wooden posts, with lanterns
  const posts = []; for (let z = zA - 2.6; z <= zB + 0.3; z += 3.2) { const y = py(z), x = x0 + 0.15; if (z > -Z + 0.6 && z < zA && Math.abs(x) < DW + 0.3) continue; K.cyl('wood', x, y, z, 0.07, 0.06, 1.05, 6, '#6a4a32'); posts.push([x, y + 0.95, z]); }
  for (let k = 0; k + 1 < posts.length; k++) { const a = posts[k], b = posts[k + 1]; K.tube('wood', [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.18, (a[2] + b[2]) / 2], b], 0.025, 4, '#b89a6a'); K.solid(x0 - 0.05, Math.min(a[1], b[1]) - 1, Math.min(a[2], b[2]), x0 + 0.25, Math.max(a[1], b[1]) + 0.1, Math.max(a[2], b[2])); }
  for (let k = 1; k < posts.length; k += 3) { const [x, y, z] = posts[k]; K.cyl('metal', x, y + 0.08, z, 0.09, 0.07, 0.04, 8, '#2a2a2a'); K.box('plain', x - 0.07, y + 0.12, z - 0.07, x + 0.07, y + 0.32, z + 0.07, glowH('#ffc870')); K.box('metal', x - 0.09, y + 0.32, z - 0.09, x + 0.09, y + 0.36, z + 0.09, '#2a2a2a'); if (!open) K.light([x - 0.5, y + 0.6, z], 9, [1, 0.75, 0.45]); }
  // glowing moss and little mushrooms on the walls
  for (let k = 0; k < 40; k++) { const sd = k % 2 ? 1 : -1, z = -Z + 1 + K.r() * (2 * Z - 2), y = yb + 0.6 + K.r() * (Math.min(top, yt) - yb - 1.2), x = wallX(sd, z, y) - sd * 0.12; if (sd > 0 && y < py(z) + 0.4) continue; K.sph('plain', [x, y, z], [0.07 + K.r() * 0.08, 0.05, 0.07 + K.r() * 0.08], 6, glowH(k % 3 ? '#7af0c8' : '#a8f07a')); }
  K.light([-2.6, yb + 1.2, -Z * 0.5], 10, [0.45, 0.95, 0.8]); K.light([-2.6, yb + 1.2, Z * 0.5], 10, [0.45, 0.95, 0.8]); for (const z of [-Z * 0.75, 0, Z * 0.75]) K.light([0, yb + 4, z], 12, [1, 0.78, 0.55]);
}
function bkPool(K, F) {
  const w = F.hw - 1.6, d = F.hd - 1.6; K.box('deck', -w - 0.4, -0.01, -d - 0.4, w + 0.4, 0.05, -d, '#ffffff'); K.box('deck', -w - 0.4, -0.01, d, w + 0.4, 0.05, d + 0.4, '#ffffff'); K.box('deck', -w - 0.4, -0.01, -d, -w, 0.05, d, '#ffffff'); K.box('deck', w, -0.01, -d, w + 0.4, 0.05, d, '#ffffff');
  const D = 0.9; K.box('deck', -w, -D - 0.2, -d, w, -D, d, '#7ab8d0', true); for (const sd of [-1, 1]) { K.box('deck', -w, -D, sd * d, w, 0, sd * (d + 0.3), '#8ac8dc', true); K.box('deck', sd * w, -D, -d, sd * (w + 0.3), 0, d, '#8ac8dc', true); }
  for (let k = 0; k < 3; k++) K.box('deck', -w, -D, -d + k * 0.5, -w + 1.6, -D + (3 - k) * 0.28, -d + (k + 1) * 0.5, '#e8f2f6', true); // steps out at one end
  K.box('plain', -w, -0.36, -d, w, -0.34, d, [0.3, 0.65, 0.85, 0.36]); for (let x = -w + 1; x < w; x += 2) K.box('deck', x, -D + 0.002, -d + 0.4, x + 0.12, -D + 0.006, d - 0.4, '#2a5a8a');
  K.light([0, -0.5, 0], 9, [0.3, 0.75, 1]);
  for (const s of [-1, 1]) { K.tube('metal', [[s * (w - 0.5), 0.05, -d - 0.25], [s * (w - 0.5), 1.0, -d - 0.25], [s * (w - 0.5), 1.0, -d + 0.2], [s * (w - 0.5), 0.0, -d + 0.25]], 0.035, 6, '#c8ccd4'); }
  for (const x of [-3, 0, 3]) if (F.free(x, F.hd - 0.7, 0.8)) { K.push([x, 0, F.hd - 0.7]); K.box('plain', -0.35, 0.3, -0.9, 0.35, 0.36, 0.5, '#ffffff'); K.m.plain.push([0, 0.36, 0.4], M4.rotX(-0.6)); K.m.plain.box(-0.35, 0, -0.05, 0.35, 0.7, 0.01, BKc('#ffffff')); K.m.plain.pop(); K.box('plain', -0.33, 0.37, -0.88, 0.33, 0.4, 0.45, x ? '#3a8ab8' : '#e8b83a'); for (const a of [-0.3, 0.3]) for (const b of [-0.8, 0.4]) K.box('metal', a - 0.02, 0, b - 0.02, a + 0.02, 0.3, b + 0.02, '#c8ccd4'); K.pop(); }
  K.light([-w * 0.5, 0.6, 0], 10, [0.4, 0.8, 1]); K.light([w * 0.5, 0.6, 0], 10, [0.4, 0.8, 1]); F.corner(K, 'plantbig', 0); F.corner(K, 'plantbig', 1); F.take(0, 0, Math.max(w, d));
}
function bkCinema(K, F) {
  const z = F.hd - 0.1; K.box('metal', -F.hw + 1, 0.8, z - 0.15, F.hw - 1, 4.0, z, '#1a1a1e'); K.box('plain', -F.hw + 1.2, 1.0, z - 0.16, F.hw - 1.2, 3.8, z - 0.15, glowH('#8ab8e8'));
  // something on the screen: a big planet over a horizon
  K.sph('plain', [-2, 2.8, z - 0.17], [1.1, 1.1, 0.002], 24, glowH('#e8a868')); K.box('plain', -F.hw + 1.2, 1.0, z - 0.171, F.hw - 1.2, 1.7, z - 0.165, glowH('#2a3a5a'));
  for (const s of [-1, 1]) K.box('plain', s * (F.hw - 0.9) - 0.4, 0.8, z - 0.3, s * (F.hw - 0.9) + 0.4, 4.1, z - 0.05, '#5a1a1e');
  for (let r = 0; r < 3; r++) { const zz = -0.5 - r * 1.5, y = r * 0.25; if (r) K.box('wood', -F.hw + 0.2, 0, zz - 0.7, F.hw - 0.2, y, zz + 0.8, '#3a2a24', true); for (let x = -F.hw + 1.4; x < F.hw - 1; x += 1.3) { K.push([x, y, zz], M4.rotY(Math.PI)); K.rbox('plain', -0.5, 0.2, -0.45, 0.5, 0.5, 0.4, '#8a1a24'); K.rbox('plain', -0.5, 0.45, 0.2, 0.5, 1.2, 0.45, '#7a1820'); for (const s of [-1, 1]) K.rbox('plain', s * 0.55 - 0.08, 0.2, -0.45, s * 0.55 + 0.08, 0.72, 0.45, '#2a1a1a'); K.pop(); } K.solid(-F.hw + 1, y, zz - 0.5, F.hw - 1, y + 0.5, zz + 0.45); }
  K.light([0, 2.4, z - 2], 9, [0.5, 0.65, 0.9]); K.light([0, 3, -3], 6, [0.6, 0.35, 0.3]); F.take(0, 0, 9);
}

// ----- going up and down: stairs, ladders, elevators -----
// a floor (top at y) over the whole cell, with a hole x0..x1, z0..z1
function bkHoleSlab(K, m, col, y, x0, x1, z0, z1, solid = true) {
  const h = BK.C / 2; K.box(m, -h, y - 0.3, -h, h, y, z0, col, solid); K.box(m, -h, y - 0.3, z1, h, y, h, col, solid); K.box(m, -h, y - 0.3, z0, x0, y, z1, col, solid); K.box(m, x1, y - 0.3, z0, h, y, z1, col, solid);
}
function bkStairs(K, F) {
  const L = F.L, LV = BK.LV, H = BK.H, hw = F.hw, h = BK.C / 2, Z0 = -BK.C, Z1 = BK.C, top = Z0 + 2, bot = Z1 - 2, n = 20, run = (bot - top) / n, rise = LV / n;
  K.box(L.fm, -h, -0.3, Z0, h, 0, top, L.fc, true); // the landing at the top
  K.box(L.fm, -h, -LV - 0.3, Z0, h, -LV, Z1, L.fc, true); // the floor at the bottom
  if (!F.open) K.box(L.cm, -h, H, Z0, h, H + 0.3, Z1, L.cc, true);
  // the steps, with a runner down the middle, and a smooth slope over their noses to roll on
  for (let k = 0; k < n; k++) { const z = top + k * run, y = -(k + 1) * rise; K.box('wood', -hw, -LV, z, hw, y, z + run, k & 1 ? '#7a5638' : '#80593a'); K.box('wood', -hw, y - 0.02, z + run - 0.05, hw, y + 0.015, z + run + 0.02, '#4a3020'); K.box('plain', -1.3, y, z, 1.3, y + 0.012, z + run, '#7a2a2a'); }
  K.box('plain', -1.3, 0, top - 1.2, 1.3, 0.012, top, '#7a2a2a');
  K.slope([-hw, 0, top], [hw, 0, top], [hw, -LV, bot], [-hw, -LV, bot]);
  // handrails along both walls
  for (const s of [-1, 1]) { const x = s * (hw - 0.12); K.tube('wood', [[x, 0.95, top - 1.5], [x, 0.95, top], [x, 0.95 - LV, bot], [x, 0.95 - LV, bot + 1.5]], 0.045, 6, '#5a3c28');
    for (let k = 0; k <= n; k += 4) { const z = top + k * run, y = -k * rise; K.cyl('metal', x, y, z, 0.025, 0.025, 0.95, 6, '#c8a050'); } }
  if (!F.open) { K.push([0, H, -2]); bkLamp(K, 'chandelier'); K.pop(); }
  K.light([0, H - 1.5, -5], 12, L.lc); K.light([0, -LV + 2.6, 6], 12, L.lc);
  for (const s of [-1, 1]) bkStuff(K, 'plant', s * (hw - 0.55), bot + 1.2, 0, -LV);
}
function bkLadder(K, F) {
  const L = F.L, LV = BK.LV, H = BK.H, h = BK.C / 2, x0 = -1, x1 = 1, z0 = -4.6, z1 = -2.6;
  bkHoleSlab(K, L.fm, L.fc, 0, x0, x1, z0, z1); // the top floor, with the hatch in it
  K.box(L.fm, -h, -LV - 0.3, -h, h, -LV, h, L.fc, true); // the bottom floor
  if (!F.open) { K.box(L.cm, -h, H, -h, h, H + 0.3, h, L.cc, true); bkHoleSlab(K, L.cm, L.cc, -LV + H + 0.3, x0, x1, z0, z1); }
  // the shaft through the rock between the floors
  const y0 = -LV + H, y1 = -0.3; K.box('metal', x0 - 0.1, y0, z0, x0, y1, z1, '#5a646e', true); K.box('metal', x1, y0, z0, x1 + 0.1, y1, z1, '#5a646e', true); K.box('metal', x0, y0, z0 - 0.1, x1, y1, z0, '#5a646e', true); K.box('metal', x0, y0, z1, x1, y1, z1 + 0.1, '#5a646e', true);
  // the hatch rim, yellow and black
  for (const [a, b, c, d] of [[x0 - 0.12, x1 + 0.12, z0 - 0.12, z0], [x0 - 0.12, x1 + 0.12, z1, z1 + 0.12], [x0 - 0.12, x0, z0, z1], [x1, x1 + 0.12, z0, z1]]) K.box('metal', a, 0, c, b, 0.03, d, '#e8b83a');
  // the ladder down the north side of the shaft
  for (const s of [-1, 1]) K.box('metal', s * 0.42 - 0.03, -LV, z0 + 0.05, s * 0.42 + 0.03, 1.1, z0 + 0.11, '#b8c0c8');
  for (let y = -LV + 0.3; y < 0.9; y += 0.32) { K.m.metal.push([0, y, z0 + 0.08], M4.rotZ(Math.PI / 2)); K.m.metal.cyl(0, -0.42, 0, 0.025, 0.025, 0.84, 6, BKc('#d8dce4')); K.m.metal.pop(); }
  // rails on the hatch's sides, so you come to it from the front
  for (const s of [-1, 1]) { const x = s * 1.12; K.solid(x - 0.04, 0, z0, x + 0.04, 1.0, z1); K.tube('metal', [[x, 0, z1], [x, 1.0, z1], [x, 1.0, z0]], 0.035, 6, '#c8ccd4'); K.cyl('metal', x, 0, (z0 + z1) / 2, 0.03, 0.03, 1.0, 6, '#c8ccd4'); }
  // the glowing rings you roll onto to climb
  for (const y of [0, -LV]) { K.cyl('metal', 0, y, -1.9, 0.62, 0.62, 0.04, 24, '#3a424a'); K.cyl('plain', 0, y + 0.04, -1.9, 0.5, 0.5, 0.01, 24, glowH('#8fd0ff')); }
  K.pad('climb', [0, 0, -1.9], { label: 'Ladder down', path: [[0, 0.1, -3.6], [0, -LV + 0.05, -3.6], [0, -LV, -0.8]].map(q => K.at(q)) });
  K.pad('climb', [0, -LV, -1.9], { label: 'Ladder up', path: [[0, -LV, -3.6], [0, 0.1, -3.6], [0, 0, -0.8]].map(q => K.at(q)) });
  if (!F.open) for (const y of [H, -LV + H]) { K.push([0, y, 1.5]); bkLamp(K, 'cage'); K.pop(); }
  K.light([0, H - 1.2, 1.5], 11, L.lc); K.light([0, -LV + H - 1.2, 1.5], 11, L.lc);
  F.take(0, -2.6, 2.4);
}
// an elevator: a glass shaft with its doorway on the +z side. The car is drawn and moved by bases.js (bkCar)
const BK_SHAFT = 1.6; // half its width
function bkElevator(K, F) {
  const L = F.L, LV = BK.LV, H = BK.H, h = BK.C / 2, S = BK_SHAFT, top = F.above ? LV : H;
  if (F.below) bkHoleSlab(K, L.fm, L.fc, 0, -S, S, -S, S); else { K.box(L.fm, -h, -0.3, -h, h, 0, h, L.fc, true); K.box('metal', -S, 0, -S, S, 0.01, S, '#2a3038'); }
  if (!F.open) { if (F.above) bkHoleSlab(K, L.cm, L.cc, H + 0.3, -S, S, -S, S); else K.box(L.cm, -h, H, -h, h, H + 0.3, h, L.cc, true); }
  if (F.above && !F.open) { const y0 = H + 0.3; for (const [a, b, c, d] of [[-S - 0.1, -S, -S, S], [S, S + 0.1, -S, S], [-S, S, -S - 0.1, -S], [-S, S, S, S + 0.1]]) K.box('metal', a, y0, c, b, LV, d, '#4a525c'); }
  // glass walls on three sides, and two short ones beside the doorway
  const g = glassC('#bfe6ff', 0.14), wall = (ax, az, bx, bz) => { K.quad('glass', [ax, 0, az], [bx, 0, bz], [bx, top, bz], [ax, top, az], g); K.solid(Math.min(ax, bx) - 0.03, 0, Math.min(az, bz) - 0.03, Math.max(ax, bx) + 0.03, top, Math.max(az, bz) + 0.03); };
  wall(-S, -S, S, -S); wall(-S, -S, -S, S); wall(S, -S, S, S); wall(-S, S, -BK.DW, S); wall(BK.DW, S, S, S);
  for (const [x, z] of [[-S, -S], [S, -S], [-S, S], [S, S], [-BK.DW, S], [BK.DW, S]]) K.box('metal', x - 0.06, 0, z - 0.06, x + 0.06, top, z + 0.06, '#c8ccd4');
  for (const y of [0.02, BK.DH]) { K.box('metal', -S - 0.06, y, -S - 0.06, S + 0.06, y + 0.08, -S + 0.06, '#c8ccd4'); K.box('metal', -S - 0.06, y, S - 0.06, S + 0.06, y + 0.08, S + 0.06, '#c8ccd4'); K.box('metal', -S - 0.06, y, -S, -S + 0.06, y + 0.08, S, '#c8ccd4'); K.box('metal', S - 0.06, y, -S, S + 0.06, y + 0.08, S, '#c8ccd4'); }
  // the call panel beside the doorway, and a light over it
  K.box('metal', BK.DW + 0.25, 1.0, S + 0.06, BK.DW + 0.55, 1.5, S + 0.12, '#3a3a40'); K.box('plain', BK.DW + 0.33, 1.15, S + 0.12, BK.DW + 0.47, 1.35, S + 0.13, glowH('#5ae07a'));
  K.box('plain', -0.6, BK.DH + 0.12, S + 0.07, 0.6, BK.DH + 0.3, S + 0.1, glowH('#eaf6ff'));
  if (!F.open) { K.push([0, H, 3.4]); bkLamp(K, 'panel'); K.pop(); }
  K.light([0, H - 1, 3.2], 11, L.lc); K.light([0, 2.4, 0], 6, [0.7, 0.9, 1]);
  F.take(0, 0, 2.8); F.take(0, 2.6, 1.6); F.corner(K, 'plant', 0); F.corner(K, 'plant', 1);
}
// the elevator car (its top at y = 0.04) and the doors that close the doorway when the car is on another floor
function bkCar(K) {
  const S = BK_SHAFT - 0.1; K.box('metal', -S, -0.25, -S, S, 0.04, S, '#5a646e'); K.box('metal', -S + 0.15, 0.04, -S + 0.15, S - 0.15, 0.05, S - 0.15, '#8a949e');
  K.box('plain', -S, -0.25, S - 0.04, S, -0.05, S, glowH('#8fd0ff'));
  for (const [a, b, c, d] of [[-S, S, -S, -S + 0.05], [-S, -S + 0.05, -S, S], [S - 0.05, S, -S, S]]) K.box('metal', a, 0.95, c, b, 1.0, d, '#c8ccd4');
  for (const [x, z] of [[-S, -S], [S, -S], [-S, S], [S, S]]) K.cyl('metal', x, 0.04, z, 0.03, 0.03, 0.96, 6, '#c8ccd4');
  K.box('metal', -0.3, 0.04, -S, 0.3, 1.2, -S + 0.2, '#3a3a40'); K.box('plain', -0.22, 0.8, -S + 0.2, 0.22, 1.1, -S + 0.21, glowH('#8fd0ff'));
}
function bkLiftDoor(K) {
  const S = BK_SHAFT; for (const s of [-1, 1]) { K.box('glass', s > 0 ? 0.01 : -BK.DW, 0.02, S - 0.04, s > 0 ? BK.DW : -0.01, BK.DH, S + 0.01, glassC('#9ad0f0', 0.35)); K.box('metal', s > 0 ? 0.01 : -0.05, 0.02, S - 0.05, s > 0 ? 0.05 : -0.01, BK.DH, S + 0.02, '#c8ccd4'); }
  K.box('metal', -BK.DW, 0.02, S - 0.05, BK.DW, 0.1, S + 0.02, '#c8ccd4');
}

// ---------- the builder ----------
// a placed piece: [k, i, j, r, l] (l: the floor it starts on; 0 = top, 1 = one floor down, ...; old saves have no l)
// the cells it covers: { W, H, L, cells: [[i, j, l, a, b, dl]] } (a, b, dl: the cell inside the piece before turning)
function bkFoot(p) {
  const P = BK_PIECES[p[0]]; if (!P) return null; const r = p[3] & 3, W = r & 1 ? P.h : P.w, H = r & 1 ? P.w : P.h, L = P.lv || 1, l0 = p[4] || 0, ci = p[1] + (W - 1) / 2, cj = p[2] + (H - 1) / 2, cells = [];
  for (let dl = 0; dl < L; dl++) for (let a = 0; a < P.w; a++) for (let b = 0; b < P.h; b++) { let u = a - (P.w - 1) / 2, v = b - (P.h - 1) / 2; for (let k = 0; k < r; k++) [u, v] = [-v, u]; cells.push([Math.round(ci + u), Math.round(cj + v), l0 + dl, a, b, dl]); }
  return { W, H, L, l0, ci, cj, cells };
}
const bkCellC = (i, j) => [(i - (BK.N - 1) / 2) * BK.C, (j - (BK.N - 1) / 2) * BK.C];
const bkFY = l => -l * BK.LV; // floor height of a floor (base-local)
const bkLvl = y => Math.round(-y / BK.LV) + 0; // which floor a base-local height is on
// which piece is in each cell, and which sides of each cell open up. No edges: a base can spread as far as you like, up and down.
function bkGrid(pieces) {
  const g = new Map(), bad = [], key = (i, j, l) => i + ',' + j + ',' + (l || 0);
  pieces.forEach((p, n) => { const f = bkFoot(p); if (!f) return; for (const c of f.cells) { const k = key(c[0], c[1], c[2]); if (g.has(k)) { bad.push(n); continue; } g.set(k, { n, c }); } });
  const cell = (i, j, l) => g.get(key(i, j, l)), at = (i, j, l) => { const e = cell(i, j, l); return e ? e.n : -1; };
  // does cell (i, j, l) open towards side s (world side)?
  const opens = (i, j, l, s) => { const e = cell(i, j, l); if (!e) return false; const p = pieces[e.n], P = BK_PIECES[p[0]], ls = (s - (p[3] & 3) + 4) % 4; if (p[5] && p[5].shut && p[5].shut.includes(i + ',' + j + ',' + l + ',' + s)) return false; if (P.cat === 'hall') return !!P.open[ls]; if (P.openAt) return P.openAt(e.c[3], e.c[4], e.c[5], ls); return true; };
  // how two cells meet across side s: 'same' (one piece), 'door', 'open' (hall to hall), 'wall'
  const join = (i, j, l, s) => { const n = at(i, j, l), [dx, dz] = BK_SIDES[s], m = at(i + dx, j + dz, l); if (n < 0) return 'none'; if (m === n) return 'same'; if (m < 0) return 'wall'; if (!opens(i, j, l, s) || !opens(i + dx, j + dz, l, (s + 2) % 4)) return 'wall'; const a = BK_PIECES[pieces[n][0]].cat === 'hall', b = BK_PIECES[pieces[m][0]].cat === 'hall'; return a && b ? 'open' : 'door'; };
  // a lift shaft: lift cells stacked straight up and down join
  const stacked = (i, j, l, d) => { const n = at(i, j, l), m = at(i, j, l + d); return n >= 0 && m >= 0 && BK_PIECES[pieces[n][0]].stack && pieces[m][0] === pieces[n][0]; };
  // which pieces you can get to from the main hatch
  const reach = new Set(), start = pieces.findIndex(p => BK_PIECES[p[0]] && BK_PIECES[p[0]].way === 'main');
  if (start >= 0) { const q = [start]; reach.add(start); while (q.length) { const n = q.pop(), f = bkFoot(pieces[n]); for (const [i, j, l] of f.cells) { for (let s = 0; s < 4; s++) { const J = join(i, j, l, s); if (J !== 'door' && J !== 'open') continue; const m = at(i + BK_SIDES[s][0], j + BK_SIDES[s][1], l); if (m >= 0 && !reach.has(m)) { reach.add(m); q.push(m); } }
    for (const d of [-1, 1]) if (stacked(i, j, l, d)) { const m = at(i, j, l + d); if (!reach.has(m)) { reach.add(m); q.push(m); } } } } }
  let lmin = 0, lmax = 0; for (const e of g.values()) { lmin = Math.min(lmin, e.c[2]); lmax = Math.max(lmax, e.c[2]); }
  return { g, key, cell, at, opens, join, stacked, reach, start, bad, lmin, lmax };
}
// is the base spot (x, z, base-local, on floor l) on a floor? (for stuff)
function bkOnFloor(pieces, x, z, rad = 0.4, Gr, l = 0) {
  Gr = Gr || bkGrid(pieces); const C = BK.C, i = Math.round(x / C + (BK.N - 1) / 2), j = Math.round(z / C + (BK.N - 1) / 2), n = Gr.at(i, j, l); if (n < 0) return false;
  const [cx, cz] = bkCellC(i, j), lx = x - cx, lz = z - cz, P = BK_PIECES[pieces[n][0]]; if (P.vert) return false;
  if (P.cave) { // a cave: only on its bottom, away from its rock walls
    const p = pieces[n], f = bkFoot(p); if (l !== f.l0 + (f.L - 1)) return false; const [mx, mz] = bkCellC(f.ci, f.cj), u = x - mx, v = z - mz;
    if (p[0] === 'ravine') { const w = p[3] & 1 ? v : u; return Math.abs(w) < 3.4 - rad; } const a = f.W * C / 2 - 2.6 - rad, b = f.H * C / 2 - 2.6 - rad; return a > 0 && b > 0 && (u / a) ** 2 + (v / b) ** 2 < 1; }
  if (P.cat !== 'hall') { const e = C / 2 - BK.T - rad; return (Math.abs(lx) <= e || Gr.join(i, j, l, lx > 0 ? 1 : 3) === 'same') && (Math.abs(lz) <= e || Gr.join(i, j, l, lz > 0 ? 2 : 0) === 'same'); }
  const hw = 2 - rad; if (Math.abs(lx) <= hw && Math.abs(lz) <= hw) return true;
  if (Math.abs(lx) <= hw) return Gr.opens(i, j, l, lz < 0 ? 0 : 2); if (Math.abs(lz) <= hw) return Gr.opens(i, j, l, lx < 0 ? 3 : 1); return false;
}

// build the whole base (in base-local coordinates; the caller moves it to the base's spot)
function bkBuild(pieces, stuff, opt = {}) {
  const K = opt.K || new BKit(!opt.noCollide), C = BK.C, H = BK.H, T = BK.T, Gr = bkGrid(pieces), open = !!(opt.open || opt.roofless), low = !!opt.open, only = opt.lv; BK.open = open; // open: no roof (and low walls in front, for pictures); lv: just that floor (the 3D editor)
  K.rnd = 12345; const DF0 = Object.assign({ frame: true, door: false, walls: true }, opt.df || BK.df || {}); let DF = DF0;
  // door settings are kept per room (as they were when it was placed); a doorway follows the newer of its two rooms
  const dfOf = n => n >= 0 && pieces[n][5] && pieces[n][5].df ? Object.assign({}, DF0, pieces[n][5].df) : DF0;
  const dfAt = (i, j, l, s) => dfOf(Math.max(Gr.at(i, j, l), Gr.at(i + BK_SIDES[s][0], j + BK_SIDES[s][1], l)));
  const look = n => bkLookOf(pieces[n]);
  // a window in this wall? (either side can have put it there)
  const winAt = (i, j, l, s) => { const k = (a, b, d) => a + ',' + b + ',' + l + ',' + d, n = Gr.at(i, j, l), [dx, dz] = BK_SIDES[s], m = Gr.at(i + dx, j + dz, l), c = n >= 0 && pieces[n][5], d = m >= 0 && pieces[m][5];
    return !!((c && c.win && c.win.includes(k(i, j, s))) || (d && d.win && d.win.includes(k(i + dx, j + dz, (s + 2) % 4)))); };
  // a wall seen from one side, along x from u0 to u1, its face at z = T (the cell is at +z). door: a gap in the middle
  const wallSide = (L, u0, u1, door, hh, win, niche, lead) => {
    const WW = 2.2, W0 = 1.0, W1 = 2.9, segs = door ? [[u0, -BK.DW], [BK.DW, u1]] : win ? [[u0, -WW], [WW, u1]] : [[u0, u1]];
    if (win) { // a window: wall under and over it, a frame, glass, and (into the rock) a lit hollow with crystals
      K.box(L.wm, -WW, 0, 0, WW, W0, T, L.wc, true); if (hh > W1) K.box(L.wm, -WW, W1, 0, WW, hh, T, L.wc, true);
      if (L.low) K.box(L.low[0], -WW, 0, T, WW, Math.min(W0, 1.05), T + 0.03, L.low[1]); if (L.trim) K.box('wood', -WW, 0, T, WW, 0.14, T + 0.04, L.trim);
      const fc = L.trim || '#5a3c28', fm = L.ribs ? 'metal' : 'wood';
      K.box(fm, -WW - 0.1, W0 - 0.1, -0.02, WW + 0.1, W0 + 0.02, T + 0.18, fc); K.box(fm, -WW - 0.1, W1 - 0.02, -0.02, WW + 0.1, W1 + 0.1, T + 0.06, fc);
      for (const sx of [-1, 1]) K.box(fm, sx * WW - 0.1, W0, -0.02, sx * WW + 0.1, W1, T + 0.06, fc); K.box(fm, -0.04, W0, T * 0.4, 0.04, W1, T * 0.6, fc);
      K.box('glass', -WW, W0, T * 0.45, WW, W1, T * 0.55, glassC('#cfe8f8', 0.14)); K.solid(-WW, W0, 0, WW, W1, T);
      if (niche) { const D = 1.4; K.box('rock', -WW - 0.3, W0 - 0.4, -D - 0.2, WW + 0.3, W0, 0, '#4a4452'); K.box('rock', -WW - 0.3, W1, -D - 0.2, WW + 0.3, W1 + 0.4, 0, '#3a3442'); K.box('rock', -WW - 0.3, W0, -D - 0.2, WW + 0.3, W1, -D, '#3a3442');
        for (const sx of [-1, 1]) K.box('rock', sx > 0 ? WW : -WW - 0.3, W0, -D, sx > 0 ? WW + 0.3 : -WW, W1, 0, '#3a3442');
        for (let k = 0; k < 7; k++) { const x = -WW + 0.4 + K.r() * (WW * 2 - 0.8), z = -D + 0.2 + K.r() * 0.8; K.ico('rock', x, W0 + 0.1, z, [0.25 + K.r() * 0.25, 0.2 + K.r() * 0.2, 0.25], 1, (p, q) => shadeC(BKc('#5a5466'), 0.7 + q * 0.3), (x2, y2, z2) => 0.04 * Math.sin(x2 * 13 + z2 * 7)); }
        const cc = ['#8fd0ff', '#c89aff', '#7af0c8'][Math.floor(K.r() * 3)]; for (let k = 0; k < 4; k++) { const x = -WW + 0.6 + K.r() * (WW * 2 - 1.2), z = -D + 0.3 + K.r() * 0.6, h = 0.4 + K.r() * 0.7; K.push([x, W0, z], M4.rotZ((K.r() - 0.5) * 0.6)); K.lathe('plain', [[0, 0], [0.09, 0.05], [0.07, h * 0.8], [0, h]], 6, glowH(cc)); K.pop(); }
        K.light([0, (W0 + W1) / 2, -0.6], 5, BKc(cc).slice(0, 3)); }
    }
    for (const [a, b] of segs) if (b - a > 0.01) {
      K.box(L.wm, a, 0, 0, b, hh, T, L.wc, true);
      if (L.low) { K.box(L.low[0], a, 0, T, b, Math.min(hh, 1.05), T + 0.03, L.low[1]); if (hh > 1.12) K.box('wood', a, 1.05, T, b, 1.12, T + 0.06, L.trim || '#5a3c28'); }
      if (L.trim) { K.box('wood', a, 0, T, b, 0.14, T + 0.04, L.trim); if (hh > 2) K.box('wood', a, hh - 0.16, T, b, hh, T + 0.07, L.trim); }
      if (L.rough) for (let u = a + 0.5; u < b - 0.3; u += 0.9 + K.r() * 0.5) K.ico('rock', u, 0.4 + K.r() * (hh - 1), T + 0.05, [0.45 + K.r() * 0.4, 0.4 + K.r() * 0.6, 0.25], 1, (p, q) => shadeC(BKc(L.rough), 0.7 + q * 0.35), (x, y, z) => 0.06 * Math.sin(x * 11 + y * 7));
      if (L.ribs) for (let u = Math.ceil(a / 2.5) * 2.5; u < b; u += 2.5) if (Math.abs(u) > BK.DW + 0.2 || !door) K.box('metal', u - 0.12, 0, T, u + 0.12, hh, T + 0.1, L.ribs);
    }
    if (door) { // the doorway: a frame (if you want one), the wall over it, and doors (if you want them)
      if (hh > BK.DH) K.box(L.wm, -BK.DW, BK.DH, 0, BK.DW, hh, T, L.wc, true); const fc = L.trim || '#4a4a4a', fm = L.wm === 'rock' ? 'rock' : L.ribs ? 'metal' : 'wood';
      if (DF.frame) { for (const s of [-1, 1]) K.box(fm, s * BK.DW - (s > 0 ? 0 : 0.14), 0, -0.02, s * BK.DW + (s > 0 ? 0.14 : 0), Math.min(hh, BK.DH + 0.14), T + 0.06, fc);
        if (hh > BK.DH) K.box(fm, -BK.DW - 0.14, BK.DH, -0.02, BK.DW + 0.14, BK.DH + 0.16, T + 0.06, fc); }
      if (DF.door && lead && hh > 2) bkDoors(K, L, Math.min(hh, BK.DH));
      if (DF.frame) K.box(L.fm, -BK.DW, -0.3, -0.001, BK.DW, 0.002, T + 0.001, L.trim || L.fc);
    }
  };
  // which side builds the doors of a doorway (only one of the two, and never a cave, which has no walls)
  const lead = (i, j, l, s) => { const m = Gr.at(i + BK_SIDES[s][0], j + BK_SIDES[s][1], l); return s < 2 || (m >= 0 && !!BK_PIECES[pieces[m][0]].cave); };
  // with walls between rooms off, two plain rooms joined by a doorway become one open space
  const plain = n => { const P = n >= 0 && BK_PIECES[pieces[n][0]]; return !!P && P.cat !== 'hall' && !P.vert && !P.cave && !P.way && !P.dome; };
  const noWall = (i, j, l, s) => !dfAt(i, j, l, s).walls && plain(Gr.at(i, j, l)) && plain(Gr.at(i + BK_SIDES[s][0], j + BK_SIDES[s][1], l));
  const roomWalls = (L, i, j, l, cx, cz, hh, wins) => { for (let s = 0; s < 4; s++) { const J = Gr.join(i, j, l, s); if (J === 'same' || (J === 'door' && noWall(i, j, l, s))) continue; DF = dfAt(i, j, l, s); const [dx, dz] = BK_SIDES[s], w = wins && J === 'wall' && winAt(i, j, l, s); K.push([cx + dx * C / 2, 0, cz + dz * C / 2], M4.rotY(BK_ANG[s])); wallSide(L, -C / 2, C / 2, J === 'door', low && (s === 1 || s === 2) ? 1.0 : hh, w && !(low && (s === 1 || s === 2)), w && Gr.at(i + dx, j + dz, l) < 0, lead(i, j, l, s)); K.pop(); } };
  K.push([0, 0, 0]);
  const cells = [...Gr.g.values()].sort((a, b) => a.c[2] - b.c[2] || a.c[1] - b.c[1] || a.c[0] - b.c[0]);
  for (const { n, c } of cells) {
    if (only != null && c[2] !== only) continue;
    const [i, j, l, , , dl] = c, p = pieces[n], P = BK_PIECES[p[0]], L = look(n), [cx, cz] = bkCellC(i, j), hall = P.cat === 'hall', hh = hall ? BK.HH : H;
    K.push([0, bkFY(l), 0]);
    if (P.cave) { // a cave room (geode, ravine): no walls, floor or roof of its own here, it builds its whole shape below
    } else if (P.vert) { // stairs, ladders, lifts: walls here, the rest in the piece's own frame below
      roomWalls(L, i, j, l, cx, cz, P.tall && dl > 0 ? BK.LV : H);
    } else if (!hall) { // a room cell: floor, ceiling, walls on its sides
      if (P.hole) { // a floor with a hole in the middle of the piece (lava window, pool)
        const f = bkFoot(p), mx = (f.ci - (BK.N - 1) / 2) * C, mz = (f.cj - (BK.N - 1) / 2) * C, hx = p[3] & 1 ? P.hole[1] : P.hole[0], hz = p[3] & 1 ? P.hole[0] : P.hole[1];
        const X0 = cx - C / 2, X1 = cx + C / 2, Z0 = cz - C / 2, Z1 = cz + C / 2, a0 = Math.max(X0, mx - hx), a1 = Math.min(X1, mx + hx), b0 = Math.max(Z0, mz - hz), b1 = Math.min(Z1, mz + hz);
        if (a0 >= a1 || b0 >= b1) K.box(L.fm, X0, -0.3, Z0, X1, 0, Z1, L.fc, true);
        else { if (b0 > Z0) K.box(L.fm, X0, -0.3, Z0, X1, 0, b0, L.fc, true); if (b1 < Z1) K.box(L.fm, X0, -0.3, b1, X1, 0, Z1, L.fc, true); if (a0 > X0) K.box(L.fm, X0, -0.3, b0, a0, 0, b1, L.fc, true); if (a1 < X1) K.box(L.fm, a1, -0.3, b0, X1, 0, b1, L.fc, true); }
      } else K.box(L.fm, cx - C / 2, -0.3, cz - C / 2, cx + C / 2, 0, cz + C / 2, L.fc, true);
      if (open) { } else if (!P.dome) { if (L.cm === 'glass') { K.box('plain', cx - C / 2, H + 0.6, cz - C / 2, cx + C / 2, H + 0.7, cz + C / 2, glowH('#cfe6f4')); for (let u = -C / 2; u < C / 2; u += 2.5) { K.box('metal', cx + u - 0.06, H - 0.1, cz - C / 2, cx + u + 0.06, H + 0.6, cz + C / 2, L.ribs || '#3a4a3a'); } K.box('glass', cx - C / 2, H, cz - C / 2, cx + C / 2, H + 0.02, cz + C / 2, glassC('#d8f0ff', 0.12)); K.solid(cx - C / 2, H, cz - C / 2, cx + C / 2, H + 0.3, cz + C / 2); }
        else K.box(L.cm, cx - C / 2, H, cz - C / 2, cx + C / 2, H + 0.3, cz + C / 2, L.cc, true); }
      else K.solid(cx - C / 2, H + 3, cz - C / 2, cx + C / 2, H + 3.3, cz + C / 2);
      if (L.beams && !P.dome && !open) for (let u = -C / 2 + 1.25; u < C / 2; u += 2.5) K.box('wood', cx - C / 2, H - 0.28, cz + u - 0.13, cx + C / 2, H, cz + u + 0.13, L.beams);
      if (L.ribs && L.cm !== 'glass' && !open) for (let u = -C / 2 + 1.25; u < C / 2; u += 2.5) K.box('metal', cx + u - 0.1, H - 0.2, cz - C / 2, cx + u + 0.1, H, cz + C / 2, L.ribs);
      roomWalls(L, i, j, l, cx, cz, H, true);
      if (P.dome && !open) { // the observatory's walls go up under its dome
        for (let s = 0; s < 4; s++) if (Gr.join(i, j, l, s) !== 'same') { const [dx, dz] = BK_SIDES[s]; K.push([cx + dx * C / 2, 0, cz + dz * C / 2], M4.rotY(BK_ANG[s])); K.box(L.wm, -C / 2, H, 0, C / 2, H + 3, T, L.wc, true); K.pop(); } }
      // a lamp in the middle of the ceiling
      const lp = L.lamp;
      if (open) { } else if (lp !== 'none' && lp !== 'grow' && !(P.cat === 'way' && P.way !== 'secret')) { K.push([cx, H, cz]); bkLamp(K, lp); K.pop(); K.light([cx, H - 1.3, cz], 12, L.lc); }
      else if ((lp === 'none' || lp === 'grow') && P.cat !== 'special') K.light([cx, H - 1, cz], 10, L.lc);
    } else { // a hall cell: a 4 m wide corridor shaped by its arms
      K.push([cx, 0, cz]);
      for (let s = 0; s < 4; s++) {
        const arm = Gr.opens(i, j, l, s), J = Gr.join(i, j, l, s), hw2 = low ? 1.0 : hh; K.push([0, 0, 0], M4.rotY(BK_ANG[s]));
        if (arm) {
          K.box(L.fm, -2, -0.3, -C / 2, 2, 0, -2, L.fc, true); if (!open) K.box(L.cm, -2.15, hh, -C / 2, 2.15, hh + 0.3, -2, L.cc, true);
          for (const sd of [-1, 1]) { K.push([sd * 2, 0, -3.5], M4.rotY(sd > 0 ? Math.PI / 2 : -Math.PI / 2)); wallSide(L, -1.5, 1.5, false, hw2); K.pop(); }
          // timber frames along it
          if (L.beams && !open) for (const z of [-4.2, -2.6]) { for (const sd of [-1, 1]) K.box('wood', sd * 2 - 0.14, 0, z - 0.14, sd * 2 + 0.14, hh, z + 0.14, L.beams); K.box('wood', -2, hh - 0.3, z - 0.15, 2, hh, z + 0.15, L.beams); }
          if (L.ribs && !open) for (const z of [-4.2, -2.6]) { for (const sd of [-1, 1]) K.box('metal', sd * 2 - 0.1, 0, z - 0.1, sd * 2 + 0.1, hh, z + 0.1, L.ribs); K.box('metal', -2, hh - 0.2, z - 0.1, 2, hh, z + 0.1, L.ribs); }
          // the end of the arm at the cell's edge
          if (J === 'door') { DF = dfAt(i, j, l, s); K.push([0, 0, -C / 2], I3); wallSide(L, -2, 2, true, hw2, false, false, lead(i, j, l, s)); K.pop(); }
          else if (J !== 'open') { K.push([0, 0, -C / 2], I3); wallSide(L, -2, 2, false, hw2); K.pop(); }
          // a runner rug
          if (L.fm === 'rock') K.box('plain', -0.9, 0.004, -C / 2, 0.9, 0.012, -2, '#7a3a32');
        } else { K.push([0, 0, -2], I3); wallSide(L, -2, 2, false, hw2); K.pop(); }
        K.pop();
      }
      K.box(L.fm, -2, -0.3, -2, 2, 0, 2, L.fc, true); if (!open) K.box(L.cm, -2, hh, -2, 2, hh + 0.3, 2, L.cc, true); if (L.fm === 'rock') K.box('plain', -0.9, 0.004, -0.9, 0.9, 0.012, 0.9, '#7a3a32');
      for (const [a, b] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) K.box(L.beams ? 'wood' : 'metal', a - 0.15, 0, b - 0.15, a + 0.15, low ? 1.0 : hh, b + 0.15, L.beams || L.ribs || '#5a5a5a');
      if (open) { } else if (L.lamp === 'wall') { K.cyl('metal', 0, hh - 0.7, 0, 0.012, 0.012, 0.7, 4, '#2a2a2a'); K.lathe('metal', [[0.05, hh - 0.62], [0.24, hh - 0.86], [0.05, hh - 0.86]], 14, '#2a2a2a'); K.sph('plain', [0, hh - 0.86, 0], 0.09, 10, glowH('#ffd890')); }
      else { K.box('metal', -0.5, hh - 0.06, -0.25, 0.5, hh, 0.25, '#c8ccd4'); K.box('plain', -0.44, hh - 0.07, -0.19, 0.44, hh - 0.06, 0.19, glowH('#eaf6ff')); }
      K.pop(); K.light([cx, hh - 1, cz], 9, L.lc);
    }
    K.pop();
  }
  // furnish each piece in its own frame
  pieces.forEach((p, n) => {
    const P = BK_PIECES[p[0]], f = bkFoot(p); if (!P || !P.fill || Gr.bad.includes(n) || (only != null && !f.cells.some(c => c[2] === only))) return;
    const mx = (f.ci - (BK.N - 1) / 2) * C, mz = (f.cj - (BK.N - 1) / 2) * C, fy = bkFY(f.l0), a = -(p[3] & 3) * Math.PI / 2, R = M4.rotY(a);
    // doors in the piece's own frame (on its top floor)
    const doors = []; for (const [i, j, l] of f.cells) { if (l !== f.l0 + (P.doorDl || 0)) continue; for (let s = 0; s < 4; s++) { const J = Gr.join(i, j, l, s); if (J !== 'door' && J !== 'open' && !(J === 'wall' && winAt(i, j, l, s))) continue; const [cx, cz] = bkCellC(i, j), wx = cx + BK_SIDES[s][0] * C / 2 - mx, wz = cz + BK_SIDES[s][1] * C / 2 - mz; const q = M4.apply3(M4.rotY(-a), [wx, 0, wz]); doors.push([q[0], q[2]]); } }
    const taken = [], hw = P.w * C / 2 - T - 0.05, hd = P.h * C / 2 - T - 0.05;
    const F = { hw, hd, doors, w: P.w, h: P.h, L: bkLookOf(p), open,
      // for lifts: is there more of the shaft above / below?
      above: Gr.stacked(f.cells[0][0], f.cells[0][1], f.l0, -1), below: Gr.stacked(f.cells[0][0], f.cells[0][1], f.l0, 1),
      free: (x, z, r) => doors.every(([dx, dz]) => Math.hypot(x - dx, z - dz) > r + 1.9) && taken.every(([tx, tz, tr]) => Math.hypot(x - tx, z - tz) > r + tr),
      take: (x, z, r) => taken.push([x, z, r]),
      // corner k (0..3): the stuff stands in that corner, its back to a wall (wall = put it along the wall instead of diagonal)
      corner(K2, k, c, wall) { const d = BK_STUFF[k]; if (!d) return; const sx = c === 0 || c === 3 ? -1 : 1, sz = c < 2 ? -1 : 1, m = Math.max(d.b[0], d.b[1]) + 0.1, x = sx * (hw - (wall ? d.b[0] + 0.05 : m)), z = sz * (hd - (wall ? d.b[1] + 0.05 : m)); if (!F.free(x, z, m)) return; bkStuff(K2, k, x, z, wall ? (sz > 0 ? 0 : Math.PI) : Math.atan2(sx, sz)); F.take(x, z, m); } };
    K.push([mx, fy, mz], R); P.fill(K, F); K.pop();
  });
  // the player's own stuff
  for (const s of stuff || []) if (BK_STUFF[s[0]] && (only == null || bkLvl(s[4] || 0) === only)) bkStuff(K, s[0], s[1], s[2], s[3] || 0, s[4] || 0);
  K.pop();
  return { K, Gr };
}
// what a room can be customized to in the 3D editor
const BK_CUST = {
  walls: [['', 'Style default'], ['plaster', 'Plaster'], ['brick', 'Brick'], ['wood', 'Wood planks'], ['metal', 'Metal'], ['hull', 'Hull plates'], ['rock', 'Rock'], ['deck', 'Tiles']],
  floors: [['', 'Style default'], ['wood', 'Wood'], ['deck', 'Tiles'], ['plain', 'Carpet'], ['brick', 'Brick'], ['metal', 'Metal'], ['rock', 'Rock'], ['dirt', 'Dirt'], ['sand', 'Sand']],
  ceils: [['', 'Style default'], ['plaster', 'Plaster'], ['wood', 'Wood'], ['metal', 'Metal'], ['rock', 'Rock'], ['glass', 'Glass with lights']],
  col: { plaster: '#e8e0d0', brick: '#a8705a', wood: '#9a7050', metal: '#9aa2ac', hull: '#7a8a9a', rock: '#6a6270', deck: '#d8d4c8', carpet: '#7a2a2a', dirt: '#7a5a40', sand: '#d8c090', glass: '#d8e8f0' },
  lights: [['#ffd8a0', 'Warm'], ['#fff4e8', 'White'], ['#a8d8ff', 'Cool blue'], ['#a0ffb0', 'Green'], ['#ffa8d8', 'Pink'], ['#c8a0ff', 'Purple'], ['#ffb060', 'Orange'], ['#ff7060', 'Red']],
};
const BK_CUST_COLS = ['#f4f0e8', '#e8e0d0', '#d8c8a8', '#c8a878', '#9a7050', '#6a4a32', '#3a2a20', '#a8705a', '#7a2a2a', '#c85a4a', '#e8a8a0', '#f0d070', '#a8c87a', '#5a8a5a', '#2a4a3a', '#8ac8d8', '#5a8ab8', '#2a3a6a', '#8a7ab8', '#4a3a5a', '#c8ccd4', '#8a929c', '#4a4e56', '#1e2024'];
// a piece's look: its style, with what you changed in the editor (p[5]) on top
const BK_LOWC = { wood: '#6a4a32', brick: '#8a5a48', metal: '#6a7078', rock: '#5a5262' };
function bkLookOf(p) {
  const P = BK_PIECES[p[0]], L0 = BK_LOOK[P.look] || BK_LOOK.plain, c = p[5]; if (!c) return L0; const L = Object.assign({}, L0);
  if (c.wm) { L.wm = c.wm; L.rough = c.wm === 'rock' ? (L0.rough || '#5a5466') : null; L.ribs = c.wm === 'metal' || c.wm === 'hull' ? (L0.ribs || '#4a525c') : null; if (c.wm !== L0.wm) L.beams = null; }
  if (c.wc) L.wc = c.wc; if (c.low !== undefined) L.low = c.low ? [c.low, c.lowc || BK_LOWC[c.low] || '#6a4a32'] : null;
  if (c.fm) L.fm = c.fm; if (c.fc) L.fc = c.fc; if (c.cm) L.cm = c.cm; if (c.cc) L.cc = c.cc; if (c.trim !== undefined) L.trim = c.trim || null;
  if (c.lamp) L.lamp = c.lamp; if (c.lc) { const v = BKc(c.lc), m = Math.max(v[0], v[1], v[2], 0.01); L.lc = [v[0] / m, v[1] / m, v[2] / m]; }
  return L;
}
// the lamps that hang in the middle of a ceiling (K is at the ceiling)
function bkLamp(K, lp) {
  if (lp === 'pendant') { K.cyl('metal', 0, -1.1, 0, 0.012, 0.012, 1.1, 4, '#2a2a2a'); K.lathe('plain', [[0.05, -1.05], [0.32, -1.25], [0.38, -1.4], [0.05, -1.4]], 18, '#2e4a3a'); K.sph('plain', [0, -1.35, 0], 0.11, 10, glowH('#fff0c8')); }
  else if (lp === 'chandelier') { K.cyl('metal', 0, -0.9, 0, 0.02, 0.02, 0.9, 4, '#3a2a1a'); K.tor('metal', [0, -0.95, 0], 0.6, 0.03, 24, 5, '#c8a050'); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.2832; K.cyl('plain', Math.cos(a) * 0.6, -0.95, Math.sin(a) * 0.6, 0.025, 0.025, 0.16, 6, '#f4efe0'); K.sph('plain', [Math.cos(a) * 0.6, -0.74, Math.sin(a) * 0.6], [0.025, 0.05, 0.025], 6, glowH('#ffd890')); } }
  else if (lp === 'dome') { K.lathe('plain', [[0.45, -0.01], [0.42, -0.12], [0.25, -0.22], [0, -0.24]], 20, glowH('#fff4e0')); K.tor('metal', [0, -0.02, 0], 0.46, 0.02, 20, 4, '#c8ccd4'); }
  else if (lp === 'panel') { K.box('metal', -0.8, -0.06, -0.35, 0.8, 0, 0.35, '#c8ccd4'); K.box('plain', -0.72, -0.07, -0.28, 0.72, -0.06, 0.28, glowH('#f4faff')); }
  else if (lp === 'cage') { K.cyl('metal', 0, -0.25, 0, 0.12, 0.08, 0.25, 8, '#3a3a40'); K.sph('plain', [0, -0.35, 0], 0.1, 10, glowH('#ffe0a0')); for (let k = 0; k < 4; k++) { const a = k / 4 * 6.2832; K.tube('metal', [[0, -0.25, 0], [Math.cos(a) * 0.14, -0.35, Math.sin(a) * 0.14], [0, -0.48, 0]], 0.008, 3, '#2a2a2a'); } }
}
