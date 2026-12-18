// Ships you can call down, fly around the world and out into space. 50 of them in 5 tiers: the bigger the
// ship, the more coins it costs. Every ship is a real hull (built from cross-sections along its length) with
// a real inside: you walk in up the ramp, look out of its windows, and sit in the pilot seat to fly it.
// Ships face +x (nose), y is up, z is across (the door is on the -z side). The floor inside is at D.f.
const SHIP_TIERS = [
  { name: 'Skiffs', about: 'Small and quick. A cockpit and a little cabin.', len: [16, 22], speed: [70, 86], cost: [120, 450] },
  { name: 'Runners', about: 'Fast ships with a lounge and bunks.', len: [26, 36], speed: [84, 104], cost: [700, 1800] },
  { name: 'Haulers', about: 'Big cargo ships with a lounge and a cargo hold to decorate.', len: [42, 60], speed: [72, 90], cost: [2500, 6000] },
  { name: 'Cruisers', about: 'Huge ships with a bridge, cabins and a mess hall.', len: [76, 110], speed: [90, 116], cost: [8000, 18000] },
  { name: 'Motherships', about: 'Giant ships that never land: they wait for you in space and beam you aboard. Five decks with hallways, named rooms, stairs, airlocks and belt lifts.', len: [700, 1300], speed: [70, 90], cost: [25000, 60000] },
];
// [id, name, shape, main colour, second colour, glow colour]
const SHIP_LIST = [
  // Skiffs
  ['dart', 'Dart', 'dart', '#e4e8ee', '#3a6ee8', '#5ff0e0'], ['hopper', 'Hopper', 'pod', '#e8b83a', '#2a2e38', '#ff9a3a'], ['minnow', 'Minnow', 'manta', '#4ab8e0', '#e8eef4', '#9ff0ff'],
  ['sparrow', 'Sparrow', 'dart', '#b8503a', '#e8dcc2', '#ffb04a'], ['pebble', 'Pebble', 'pod', '#8e9098', '#4a4c58', '#7affc0'], ['glider', 'Glider', 'manta', '#6aa858', '#28382a', '#d8ff7a'],
  ['bolt', 'Bolt', 'needle', '#e8c83a', '#34343e', '#ffe14a'], ['bubble', 'Bubble', 'saucer', '#e890c0', '#f2f2f4', '#ff9ad8'], ['scout', 'Scout', 'wedge', '#6a7458', '#c2b27a', '#ff7a3a'], ['comet', 'Comet', 'needle', '#eeeeee', '#d84a4a', '#ffd27a'],
  // Runners
  ['kestrel', 'Kestrel', 'dart', '#48546c', '#e8c040', '#5ad8ff'], ['stingray', 'Stingray', 'manta', '#2a364e', '#4ac0e8', '#5ad8ff'], ['jackal', 'Jackal', 'wedge', '#a8703c', '#2a2420', '#ff6a2a'],
  ['halo', 'Halo', 'ring', '#e4e8ee', '#c09a50', '#fff2a8'], ['nova', 'Nova', 'saucer', '#6a40d8', '#e8c040', '#c07aff'], ['viper', 'Viper', 'needle', '#3a904a', '#1e1e22', '#7affc0'],
  ['firefly', 'Firefly', 'beetle', '#3e342c', '#e8c040', '#ffe88a'], ['zephyr', 'Zephyr', 'manta', '#dce8f4', '#6a9cc8', '#bfe6ff'], ['ember', 'Ember', 'wedge', '#2c2020', '#e8641e', '#ff8a2a'], ['aurora', 'Aurora', 'dart', '#1e3a48', '#6ae8b0', '#7affc0'],
  // Haulers
  ['mule', 'Mule', 'block', '#86867a', '#e8a040', '#ffd27a'], ['tortoise', 'Tortoise', 'beetle', '#4a643c', '#9e9268', '#d8ff7a'], ['barge', 'Barge', 'block', '#56646e', '#dcdcdc', '#5ad8ff'],
  ['pelican', 'Pelican', 'whale', '#d4d0c8', '#e8784e', '#ffd27a'], ['lantern', 'Lantern', 'saucer', '#3a2c48', '#e8a040', '#ffd27a'], ['coral', 'Coral', 'beetle', '#e0705e', '#f2e6d8', '#ffb05a'],
  ['ironhide', 'Ironhide', 'block', '#4a4a50', '#b83838', '#ff5a5a'], ['nomad', 'Nomad', 'whale', '#ae9268', '#54463a', '#ffd27a'], ['frost', 'Frost', 'wedge', '#d4e4ee', '#6a9cc8', '#9ff0ff'], ['orbit', 'Orbit', 'ring', '#566480', '#e4e8ee', '#9ff0ff'],
  // Cruisers
  ['tempest', 'Tempest', 'wedge', '#3a4652', '#4ac0e8', '#5ad8ff'], ['leviathan', 'Leviathan', 'whale', '#2a4660', '#8ec8e0', '#7affc0'], ['citadel', 'Citadel', 'block', '#84849a', '#e8c040', '#ffe88a'],
  ['sunspear', 'Sunspear', 'needle', '#ece2cc', '#b88a32', '#ffd24a'], ['nebula', 'Nebula', 'saucer', '#2c2048', '#e070c0', '#c07aff'], ['basilisk', 'Basilisk', 'beetle', '#1e3a2c', '#6ac860', '#7affc0'],
  ['tidebreaker', 'Tidebreaker', 'manta', '#1e4660', '#dce8f4', '#5ad8ff'], ['warden', 'Warden', 'block', '#3a3a3c', '#e8702e', '#ff9a3a'], ['crown', 'Crown', 'ring', '#ece2cc', '#c89c3a', '#fff2a8'], ['stormcaller', 'Stormcaller', 'wedge', '#2c2c3a', '#8c70e8', '#c8b4ff'],
  // Motherships
  ['ark', 'Ark', 'whale', '#d4ccbc', '#56728e', '#9ff0ff'], ['bastion', 'Bastion', 'block', '#585862', '#c09a50', '#ffd27a'], ['halcyon', 'Halcyon', 'saucer', '#e4e8ee', '#6a9cc8', '#bfe6ff'],
  ['colossus', 'Colossus', 'wedge', '#4a4038', '#e8803a', '#ff9a3a'], ['eclipse', 'Eclipse', 'ring', '#1e1e28', '#e8c040', '#ffe14a'], ['hive', 'Hive', 'beetle', '#b89a40', '#3a2c1e', '#ffd24a'],
  ['starwhale', 'Star Whale', 'whale', '#3a4870', '#bcccf0', '#9ad8ff'], ['monolith', 'Monolith', 'block', '#18181c', '#7a40e8', '#c07aff'], ['seraph', 'Seraph', 'manta', '#eceaf4', '#c8a8f0', '#ffffff'],
  ['gyre', 'Gyre', 'gyre', '#cfd4dc', '#3a4a66', '#ffcf7a'],
  ['veker', 'Veker Mothership', 'veker', '#2e3440', '#c8d0dc', '#5ff0e0'],
];
const SHIPS = {};
SHIP_LIST.forEach(([id, name, shape, c1, c2, c3], i) => {
  const tier = Math.min(4, Math.floor(i / 10)), T = SHIP_TIERS[tier], k = id === 'veker' ? 1 : id === 'gyre' ? 0.96 : (i % 10) / 9, len = id === 'veker' ? 2400 : id === 'gyre' ? 1800 : Math.round(T.len[0] + (T.len[1] - T.len[0]) * k);
  SHIPS[id] = { id, name, shape, c1, c2, c3, tier, n: i, len, size: len / 10, speed: Math.round(T.speed[0] + (T.speed[1] - T.speed[0]) * k), cost: Math.round((T.cost[0] + (T.cost[1] - T.cost[0]) * k) / 50) * 50, cabin: true, space: tier === 4 };
});
const shipLen = id => SHIPS[id] ? SHIPS[id].len : 5;

// ---------- hull shapes ----------
const shSS = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const shNose = (u, a, p) => u < a ? 1 : Math.pow(Math.max(0, 1 - Math.pow((u - a) / (1 - a), 2)), p);
const shTail = (u, b, t0) => u < b ? t0 + (1 - t0) * shSS(0, b, u) : 1;
const shBump = (u, c, w) => Math.exp(-Math.pow((u - c) / w, 2));
// per shape: widths/heights as parts of the length (kw, kt, kb), the cross-section roundness n (2 round, 8 boxy),
// and how width (fw), top (ft) and bottom (fb) change from the tail (u=0) to the nose (u=1)
const SHIP_FAM = {
  dart: { kw: 0.1, kt: 0.068, kb: 0.055, n: 2.6, fw: u => shTail(u, 0.3, 0.8) * shNose(u, 0.45, 0.55), ft: u => shTail(u, 0.3, 0.75) * shNose(u, 0.4, 0.5) * (1 + 0.3 * shBump(u, 0.66, 0.12)), fb: u => shTail(u, 0.3, 0.8) * shNose(u, 0.45, 0.6) },
  needle: { kw: 0.06, kt: 0.055, kb: 0.048, n: 2.1, fw: u => shTail(u, 0.2, 0.85) * shNose(u, 0.4, 0.85), ft: u => shTail(u, 0.2, 0.85) * shNose(u, 0.38, 0.8) * (1 + 0.25 * shBump(u, 0.6, 0.1)), fb: u => shTail(u, 0.2, 0.85) * shNose(u, 0.4, 0.85) },
  pod: { kw: 0.19, kt: 0.17, kb: 0.14, n: 2.3, fw: u => u < 0.45 ? Math.max(0.62, Math.pow(1 - Math.pow((0.45 - u) / 0.45, 4), 0.35)) : Math.pow(Math.max(0, 1 - Math.pow((u - 0.45) / 0.55, 2.2)), 0.5), ft: u => SHIP_FAM.pod.fw(u), fb: u => SHIP_FAM.pod.fw(u) },
  beetle: { kw: 0.17, kt: 0.15, kb: 0.09, n: 3.2, fw: u => u < 0.4 ? Math.max(0.6, Math.pow(1 - Math.pow((0.4 - u) / 0.4, 4), 0.3)) : Math.pow(Math.max(0, 1 - Math.pow((u - 0.4) / 0.6, 2.4)), 0.45), ft: u => SHIP_FAM.beetle.fw(u) * (1 + 0.15 * shBump(u, 0.45, 0.2)), fb: u => SHIP_FAM.beetle.fw(u) },
  manta: { kw: 0.09, kt: 0.06, kb: 0.05, n: 2.3, fw: u => shTail(u, 0.25, 0.7) * shNose(u, 0.55, 0.5), ft: u => shTail(u, 0.25, 0.7) * shNose(u, 0.5, 0.5) * (1 + 0.2 * shBump(u, 0.62, 0.12)), fb: u => shTail(u, 0.25, 0.7) * shNose(u, 0.55, 0.55) },
  wedge: { kw: 0.26, kt: 0.07, kb: 0.05, n: 1.55, fw: u => 0.07 + 0.93 * Math.pow(1 - u, 0.85), ft: u => (0.35 + 0.65 * Math.pow(1 - u, 0.55)) * (u > 0.97 ? (1 - u) / 0.03 : 1), fb: u => (0.3 + 0.7 * Math.pow(1 - u, 0.6)) * (u > 0.97 ? (1 - u) / 0.03 : 1) },
  block: { kw: 0.13, kt: 0.12, kb: 0.1, n: 7, fw: u => u < 0.05 ? 0.9 + u * 2 : u > 0.84 ? 0.86 - Math.pow((u - 0.84) / 0.16, 2) * 0.5 : 1, ft: u => u > 0.84 ? 0.9 - Math.pow((u - 0.84) / 0.16, 1.5) * 0.55 : u < 0.05 ? 0.92 : 1, fb: u => u > 0.88 ? 1 - Math.pow((u - 0.88) / 0.12, 2) * 0.5 : 1 },
  whale: { kw: 0.12, kt: 0.13, kb: 0.1, n: 2.2, fw: u => shTail(u, 0.38, 0.32) * shNose(u, 0.72, 0.42), ft: u => shTail(u, 0.38, 0.35) * shNose(u, 0.7, 0.42) * (1 + 0.1 * shBump(u, 0.55, 0.2)), fb: u => shTail(u, 0.38, 0.3) * shNose(u, 0.72, 0.45) },
  veker: { kw: 0.105, kt: 0.05, kb: 0.045, n: 4.5, fw: u => u < 0.06 ? 0.84 : u > 0.6 ? Math.max(0.03, 1 - Math.pow((u - 0.6) / 0.4, 1.2) * 0.97) : 1, ft: u => u > 0.6 ? Math.max(0.05, 1 - (u - 0.6) / 0.4 * 0.9) : 1, fb: u => u > 0.62 ? Math.max(0.05, 1 - (u - 0.62) / 0.38 * 0.9) : 1 },
  gyre: { kw: 0.05, kt: 0.05, kb: 0.05, n: 2, fw: u => shTail(u, 0.12, 0.7) * shNose(u, 0.82, 0.5), ft: u => SHIP_FAM.gyre.fw(u), fb: u => SHIP_FAM.gyre.fw(u) },
  ring: { kw: 0.1, kt: 0.09, kb: 0.08, n: 2.4, fw: u => shTail(u, 0.3, 0.72) * shNose(u, 0.55, 0.5), ft: u => shTail(u, 0.3, 0.72) * shNose(u, 0.5, 0.5) * (1 + 0.2 * shBump(u, 0.65, 0.12)), fb: u => shTail(u, 0.3, 0.72) * shNose(u, 0.55, 0.55) },
};
// every ship gets its own build on top of its family: how its bulk sits along the length, humps, waists,
// a drooping or raised nose, and its own wings, tail, engines and extras. Picked so no two ships match.
const SHIP_WINGS = ['delta', 'swept', 'straight', 'forward', 'gull', 'stub', 'crescent', 'biplane', 'twinboom', 'none'];
const SHIP_FINS = ['single', 'twin', 'vee', 'triple', 'ventral', 'tall', 'none'];
const SHIP_ENG = ['single', 'twin', 'tri', 'quad', 'nacelles', 'stack', 'wingtips'];
const SHIP_EXTRA = ['spine', 'dish', 'boom', 'sponsons', 'chin', 'intakes', 'mast', 'toppod', 'strakes', 'canopy', 'keel', 'lamps'];
const SHIP_GENES = (() => {
  const out = {}, used = new Set();
  SHIP_LIST.forEach(([id, , shape], i) => {
    let h = 0; const r = k => { const v = Math.sin((i + 1) * 127.1 + k * 311.7 + h * 74.7) * 43758.5453; return v - Math.floor(v); }, pick = (A, k) => A[Math.floor(r(k) * A.length)];
    let G;
    for (h = 0; h < 40; h++) {
      const big = i >= 40;
      G = { sw: 0.8 + r(1) * 0.5, st: 0.75 + r(2) * 0.6, sb: 0.75 + r(3) * 0.55, nf: 0.75 + r(4) * 0.9, g: 0.7 + r(5) * 0.65,
        hc: 0.35 + r(6) * 0.45, hh: r(7) < 0.5 ? 0 : 0.15 + r(8) * 0.4, hw: 0.08 + r(9) * 0.14, wc: 0.3 + r(10) * 0.35, wd: r(11) < 0.6 ? 0 : 0.12 + r(12) * 0.2,
        sc: 0.3 + r(13) * 0.4, sbul: r(14) < 0.6 ? 0 : 0.12 + r(15) * 0.25, nd: (r(16) - 0.5) * 0.9, tr: (r(17) - 0.5) * 0.7, kb: r(18) < 0.65 ? 0 : 0.2 + r(19) * 0.3,
        wing: shape === 'gyre' ? 'none' : big ? pick(['stub', 'none', 'crescent', 'none', 'stub'], 20) : shape === 'saucer' ? 'none' : pick(SHIP_WINGS, 20),
        wingU: 0.15 + r(21) * 0.35, wingY: r(22) * 2 - 1, wingSpan: 0.6 + r(23) * 0.8, wingChord: 0.6 + r(24) * 0.7, dihedral: (r(25) - 0.4) * 0.5,
        fin: shape === 'saucer' || shape === 'gyre' ? 'none' : pick(SHIP_FINS, 26), finH: 0.6 + r(27) * 0.8, canard: !big && r(28) < 0.3,
        eng: shape === 'saucer' ? 'saucer' : pick(SHIP_ENG, 29), engR: 0.75 + r(30) * 0.6,
        extras: SHIP_EXTRA.filter((e, k) => r(40 + k) < 0.24), paint: Math.floor(r(31) * 6), stripeU: 0.2 + r(32) * 0.6 };
      if (G.wing === 'wingtips' || (G.eng === 'wingtips' && (G.wing === 'none' || G.wing === 'stub'))) G.eng = 'twin';
      const key = [shape, G.wing, G.fin, G.eng].join(); if (!used.has(key)) { used.add(key); break; }
    }
    out[id] = G;
  });
  return out;
})();
// every saucer has its own outline (spun round the middle) and its own parts on top and below
const SAUCER_KIT = {
  bubble: { ht: 0.3, hb: 0.06, prof: (R, t, b) => [[0, -b], [R * 0.55, -b], [R * 0.9, -b * 0.5], [R, -b * 0.05], [R * 0.98, b * 0.15], [R * 0.72, t * 0.2], [R * 0.66, t * 0.5], [R * 0.52, t * 0.82], [R * 0.3, t * 0.97], [0, t]] }, // a tall round bubble on a thin plate
  nova: { ht: 0.14, hb: 0.13, prof: (R, t, b) => [[0, -b], [R * 0.3, -b * 0.95], [R * 0.7, -b * 0.6], [R, -b * 0.04], [R, b * 0.04], [R * 0.7, t * 0.6], [R * 0.3, t * 0.95], [0, t]] }, // a lens, the same above and below
  lantern: { ht: 0.27, hb: 0.22, prof: (R, t, b) => [[0, -b], [R * 0.45, -b * 0.92], [R * 0.78, -b * 0.6], [R * 0.86, -b * 0.15], [R, -b * 0.02], [R, b * 0.1], [R * 0.84, t * 0.25], [R * 0.8, t * 0.6], [R * 0.55, t * 0.9], [0, t]] }, // fat, nearly round
  nebula: { ht: 0.075, hb: 0.05, prof: (R, t, b) => [[0, -b], [R * 0.62, -b], [R * 0.92, -b * 0.5], [R, -b * 0.08], [R * 0.99, b * 0.08], [R * 0.82, t * 0.32], [R * 0.4, t * 0.5], [R * 0.3, t * 0.8], [R * 0.15, t], [0, t]] }, // wide and flat
  halcyon: { ht: 0.13, hb: 0.1, prof: (R, t, b) => [[0, -b], [R * 0.4, -b], [R * 0.55, -b * 0.6], [R * 0.85, -b * 0.45], [R, -b * 0.08], [R, b * 0.1], [R * 0.82, t * 0.18], [R * 0.68, t * 0.22], [R * 0.6, t * 0.55], [R * 0.42, t * 0.6], [R * 0.32, t * 0.9], [0, t]] }, // stepped tiers
};
const SHIP_DESIGNS = new Map();
// everything about one ship's shape and rooms, worked out once
function shipDesign(id) {
  if (SHIP_DESIGNS.has(id)) return SHIP_DESIGNS.get(id);
  const S = SHIPS[id] || SHIPS.dart, L = S.len, D = { id, S, L, x0: -L / 2, x1: L / 2, shape: S.shape };
  const rnd = (k) => { const h = Math.sin(S.n * 91.7 + k * 37.3) * 43758.5453; return h - Math.floor(h); };
  D.rnd = rnd;
  if (S.shape === 'saucer') {
    const R = L / 2, K = SAUCER_KIT[id] || SAUCER_KIT.bubble, ht = Math.max(K.ht * L, 3.4), hb = Math.max(K.hb * L, 1.8);
    D.R = R; D.kit = K; D.prof = K.prof(R, ht, hb);
    const rAt = y => { const P = D.prof; if (y <= P[0][1] || y >= P[P.length - 1][1]) return 0; let best = 0; for (let i = 0; i < P.length - 1; i++) { const [r0, y0] = P[i], [r1, y1] = P[i + 1]; if ((y - y0) * (y - y1) <= 0 && y1 !== y0) best = Math.max(best, r0 + (r1 - r0) * (y - y0) / (y1 - y0)); } return best; };
    D.halfW = (x, y) => { const r = rAt(y); return r > Math.abs(x) ? Math.sqrt(r * r - x * x) : 0; };
    D.at = x => ({ w: D.halfW(x, 0), hT: ht, hB: hb, yc: 0, n: 2 });
    D.top = ht; D.bottom = -hb;
  } else {
    const F = SHIP_FAM[S.shape] || SHIP_FAM.dart, G = SHIP_GENES[id] || {}, gs = S.shape === 'veker' || S.shape === 'gyre' ? { sw: 1, st: 1, sb: 1, nf: 1, g: 1 } : G;
    const Wm = Math.max(F.kw * L * gs.sw, 2.4), Tm = Math.max(F.kt * L * gs.st, 2.5), Bm = Math.max(F.kb * L * gs.sb, 1.7), nn = Math.max(1.5, Math.min(8, F.n * gs.nf));
    D.F = F; D.n = nn; D.G = G;
    const bump = (u, c, w) => Math.exp(-Math.pow((u - c) / w, 2)), vk = S.shape === 'veker' || S.shape === 'gyre';
    D.at = x => { const u0 = Math.max(0, Math.min(1, (x - D.x0) / L)), u = Math.pow(u0, gs.g); // the bulk slides forward or back
      let w = F.fw(u), t = F.ft(u), b = F.fb(u), yc = 0;
      if (!vk) { t *= 1 + (G.hh || 0) * bump(u0, G.hc, G.hw); w *= (1 - (G.wd || 0) * bump(u0, G.wc, 0.07)) * (1 + (G.sbul || 0) * bump(u0, G.sc, 0.15)); b *= 1 + (G.kb || 0) * bump(u0, 0.5, 0.22);
        yc = Tm * ((G.nd || 0) * shSS(0.72, 1, u0) + (G.tr || 0) * (1 - shSS(0, 0.3, u0))) * 0.5; }
      return { w: Math.max(0.02, Wm * w), hT: Math.max(0.02, Tm * t), hB: Math.max(0.02, Bm * b), yc, n: nn }; };
    D.halfW = (x, y) => { const s = D.at(x), dy = y - s.yc, h = dy > 0 ? s.hT : s.hB, q = Math.abs(dy) / h; return q >= 1 ? 0 : s.w * Math.pow(1 - Math.pow(q, s.n), 1 / s.n); };
    D.top = -1e9; D.bottom = 1e9; for (let k = 0; k <= 60; k++) { const a = D.at(D.x0 + L * k / 60); D.top = Math.max(D.top, a.yc + a.hT); D.bottom = Math.min(D.bottom, a.yc - a.hB); }
  }
  // engines at the back: [x, y, z, radius]
  const s0 = D.at(D.x0 + L * 0.03), w0 = s0.w, h0 = Math.min(s0.hT, s0.hB), m = Math.min(w0, h0), E = [];
  const sh = S.shape;
  const ge = D.G && D.G.eng, er = (D.G && D.G.engR) || 1;
  if (sh === 'veker') { for (const z of [-1, 0, 1]) E.push([0, 0.05 * h0, z * w0 * 0.55, h0 * 0.55]); for (const z of [-1, 1]) E.push([0, -0.45 * h0, z * w0 * 0.3, h0 * 0.3]); }
  else if (sh === 'saucer') for (const z of [-1, -0.33, 0.33, 1]) E.push([-D.R * 0.86, -D.prof[0][1] * 0.1, z * D.R * 0.36, D.R * 0.07]);
  else if (ge === 'single') E.push([0, 0, 0, m * 0.72 * er]);
  else if (ge === 'tri') for (const z of [-1, 0, 1]) E.push([0, z ? -0.15 * h0 : 0.12 * h0, z * w0 * 0.55, m * 0.33 * er]);
  else if (ge === 'quad') for (const z of [-1, 1]) for (const y of [-1, 1]) E.push([0, y * h0 * 0.42, z * w0 * 0.46, m * 0.32 * er]);
  else if (ge === 'stack') for (const y of [-1, 1]) E.push([0, y * h0 * 0.42, 0, m * 0.4 * er]);
  else if (ge === 'nacelles') for (const z of [-1, 1]) E.push([L * 0.04, -h0 * 0.2, z * (w0 + m * 0.75 * er), m * 0.5 * er]);
  else for (const z of [-1, 1]) E.push([0, -0.08 * h0, z * w0 * 0.47, m * 0.42 * er]); // twin (and wingtip ships keep two small ones at the back)
  D.eng = E.map(([x, y, z, r]) => [sh === 'saucer' ? x : D.x0 + x + r * 0.1, y + (sh === 'saucer' ? 0 : D.at(D.x0 + L * 0.03).yc), z, Math.max(0.45, r)]);
  D.engFront = sh === 'saucer' ? -D.R : D.x0 + Math.max(...D.eng.map(e => e[3])) * 1.6;
  // the inside: one deck at height f, rooms from the back (xa) to the cockpit (xb)
  const mid = D.at(sh === 'saucer' ? 0 : D.x0 + L * 0.45), Hc = Math.max(2.9, Math.min(S.space ? 16 : 7, 2.4 + L * 0.022));
  D.f = sh === 'saucer' ? -D.prof[0][1] * -0.35 : mid.yc - mid.hB * 0.45;
  D.h = Math.max(2.7, Math.min(Hc, (sh === 'saucer' ? D.top * 0.8 : mid.yc + mid.hT * 0.82) - D.f));
  D.Wmax = Math.max(1.6, Math.min(S.space ? 44 : 16, L * 0.06));
  D.Wc = x => Math.min(D.Wmax, D.halfW(x, D.f + 0.05) - 0.3, D.halfW(x, D.f + D.h) - 0.3);
  const step = Math.max(0.4, L / 200); let xa = null, xb = null;
  // the inside runs along the longest stretch where the hull is wide enough to walk in
  for (let tries = 0; tries < 8; tries++) { if (tries) D.h = Math.max(2.2, D.h - 0.1); for (const need of [1.35, 1.15]) { let a = null, best = 0;
    for (let x = Math.max(D.engFront + 0.6, D.x0 + 0.5); x < D.x1 + step; x += step) { const ok = x < D.x1 && D.Wc(x) >= need; if (ok && a === null) a = x; if (!ok && a !== null) { if (x - step - a > best) { best = x - step - a; xa = a; xb = x - step; } a = null; } }
    if (best >= Math.min(8, L * 0.4)) { tries = 99; break; } } }
  D.xa = xa === null ? -2 : xa; D.xb = xb === null ? 2 : xb;
  D.ws = []; for (let x = D.xa; x < D.xb; x += step) D.ws.push([x, Math.max(1.3, D.Wc(x))]); D.ws.push([D.xb, Math.max(1.3, D.Wc(D.xb))]);
  D.W = x => { const A = D.ws; if (x <= A[0][0]) return A[0][1]; for (let i = 0; i < A.length - 1; i++) if (x <= A[i + 1][0]) { const k = (x - A[i][0]) / (A[i + 1][0] - A[i][0] || 1); return A[i][1] + (A[i + 1][1] - A[i][1]) * k; } return A[A.length - 1][1]; };
  const ROOMS = [[['cabin', 1], ['cockpit', 1]], [['engine', 0.6], ['lounge', 1.2], ['bunks', 0.8], ['cockpit', 0.8]], [['engine', 0.7], ['cargo', 1.4], ['lounge', 1], ['galley', 0.7], ['cockpit', 0.7]],
    [['engine', 0.8], ['cargo', 1.2], ['bunks', 1], ['mess', 1], ['lounge', 1], ['bridge', 0.9]], [['reactor', 0.8], ['hangar', 1.6], ['garden', 1.1], ['bunks', 0.8], ['observe', 1], ['bridge', 0.8]]][S.tier];
  const len = D.xb - D.xa, tot = ROOMS.reduce((a, r) => a + r[1], 0); let x = D.xa;
  D.rooms = ROOMS.map(([type, w]) => { const r = { type, x0: x, x1: x + len * w / tot }; x = r.x1; return r; });
  const entry = D.rooms.find(r => r.type === 'cargo' || r.type === 'hangar' || r.type === 'cabin' || r.type === 'lounge') || D.rooms[0]; entry.entry = true;
  D.door = { x: SHIP_DOOR_X.has(id) ? SHIP_DOOR_X.get(id) : Math.max(entry.x0 + 1.6, Math.min(entry.x1 - 1.6, entry.type === 'hangar' || entry.type === 'cargo' ? entry.x1 - Math.min(6, (entry.x1 - entry.x0) * 0.3) : (entry.x0 + entry.x1) / 2)), w: 1.05, h: Math.min(2.6, D.h - 0.25) };
  D.door.z = -D.W(D.door.x); { let m = 0; for (let k = 0; k <= 8; k++) m = Math.max(m, D.halfW(D.door.x, D.f + 0.1 + (D.door.h - 0.1) * k / 8)); D.door.hz = -m - 0.05; } // out at the widest point, so the hull never bulges past the ramp
  const ck = D.rooms[D.rooms.length - 1]; D.seat = [Math.max(ck.x0 + 1, D.xb - Math.min(2.6, (ck.x1 - ck.x0) * 0.45)), D.f, 0];
  // landing legs: the hull bottom stands this high off the ground; the ramp reaches down from the door
  D.door.f = D.f; D.ramp = D.door.h + 0.35; D.sill = D.f - D.bottom; D.legH = Math.max(0.7, Math.min(3 + L * 0.01, D.ramp * 0.5 - D.sill));
  D.rest = D.legH - D.bottom; // the ship's origin above the ground when it stands on its legs
  D.windows = [];
  const WIN = { cockpit: 1, bridge: 1, lounge: 1, bunks: 1, mess: 1, observe: 2, garden: 1, galley: 1, cabin: 1 };
  for (const r of D.rooms) { if (!WIN[r.type]) continue; const gap = Math.max(2.4, Math.min(5, D.h * 0.9)), wy0 = D.f + (WIN[r.type] === 2 ? 0.6 : 1.05), wy1 = D.f + Math.min(D.h - 0.45, WIN[r.type] === 2 ? D.h - 0.5 : 2.25);
    for (let x = r.x0 + 0.8; x + gap * 0.62 < r.x1 - 0.5; x += gap) for (const sd of [-1, 1]) { if (sd < 0 && Math.abs(x + gap * 0.31 - D.door.x) < D.door.w + 1.2) continue; D.windows.push({ x0: x, x1: x + gap * 0.62, y0: wy0, y1: wy1, sd }); } }
  // lights inside, where you can sit, and the box you count as "inside"
  D.lights = D.rooms.map(r => ({ p: [(r.x0 + r.x1) / 2, D.f + D.h - 0.6, 0], r: Math.max(9, (r.x1 - r.x0) * 0.9 + D.Wmax), c: r.type === 'reactor' || r.type === 'engine' ? [1, 0.62, 0.32] : r.type === 'cockpit' || r.type === 'bridge' ? [0.55, 0.85, 1] : r.type === 'garden' ? [0.85, 1, 0.7] : [1, 0.93, 0.82] }));
  if (S.space && typeof stationLayout === 'function') { stationLayout(D); D.ramp = D.door.h + 0.35; D.rampShut = Math.PI / 2; D.doorCut = false; SHIP_DESIGNS.set(id, D); return D; } // motherships: decks, see station.js
  SHIP_DESIGNS.set(id, D);
  // wings, engines and pods must not stand in front of the door: if they do, move the door along the hull to a clear spot
  if (!SHIP_DOOR_X.has(id)) {
    SHIP_DOOR_X.set(id, D.door.x);
    // (and not where a wall between two rooms would stand in the doorway)
    const X = shipExterior({ mesh: () => null }, id), roomOk = x => D.rooms.every((r, k) => !k || Math.abs(r.x0 - x) >= D.door.w + 0.65) && !/engine|reactor|cockpit|bridge/.test((D.rooms.find(r => x >= r.x0 && x < r.x1) || {}).type || ''), clearAt = x => roomOk(x) && shipDoorClear(D, X.tris, x);
    if (!clearAt(D.door.x)) {
      const c = []; for (let x = D.xa + 1.6; x <= D.xb - 1.6; x += 0.25) if (Math.abs(x - D.seat[0]) > 2.4) c.push(x);
      c.sort((a, b) => Math.abs(a - D.door.x) - Math.abs(b - D.door.x)); let x = c.find(clearAt), cut = false;
      if (x === undefined) { cut = true; x = roomOk(D.door.x) ? D.door.x : c.find(roomOk); } // wings all along the side: cut a gap in them in front of the door
      if (x !== undefined && x !== D.door.x) { SHIP_DOOR_X.set(id, x); if (cut) SHIP_DOOR_CUT.add(id); SHIP_DESIGNS.delete(id); return shipDesign(id); }
      if (cut) SHIP_DOOR_CUT.add(id);
    }
  }
  D.doorCut = SHIP_DOOR_CUT.has(id);
  if (!SHIP_DOOR_VER.has(id)) { SHIP_DOOR_VER.add(id); if (!D.doorCut && !shipDoorClear(D, shipExterior({ mesh: () => null }, id).tris, D.door.x)) { SHIP_DOOR_CUT.add(id); D.doorCut = true; } } // check again where the door ended up
  { const df = D.door.f ?? D.f, gap = Math.abs(D.door.hz) - D.halfW(D.door.x, df + D.ramp - 0.15); D.rampShut = Math.PI / 2 + Math.min(0.6, Math.atan2(Math.max(0, gap), D.ramp)); } // shut, it leans in to sit on the hull
  return D;
}
const SHIP_DOOR_X = new Map(), SHIP_DOOR_CUT = new Set(), SHIP_DOOR_VER = new Set();
function shipNoFlat(tris) {
  let n = 0; for (const t of tris) { const [a, b, c] = t, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    if (Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) > 1e-7) tris[n++] = t; }
  tris.length = n;
}
// nothing of the outside (wings, engines, pods) in the way of a door at x, its ramp, or the space you roll through
function shipDoorClear(D, tris, x) { const hit = shipDoorHit(D, x); for (const t of tris) if (hit(t)) return false; return true; }
// does a triangle (outside the hull) stand in the way of a door at x?
function shipDoorHit(D, x) {
  const w = D.door.w + 0.35, f = D.f, top = f + D.door.h + 0.2, far0 = (() => { let m = 0; for (let k = 0; k <= 8; k++) m = Math.max(m, D.halfW(x, f + 0.1 + (D.door.h - 0.1) * k / 8)); return m; })(), hz = -far0 - 0.05, far = hz - D.ramp - 5;
  const onHull = p => Math.abs(p[2]) <= D.halfW(p[0], p[1]) + 0.15;
  const inBox = p => Math.abs(p[0] - x) < w && p[2] < hz - 0.25 && p[2] > far && p[1] < top && p[1] > f - 0.4 - (hz - p[2]) * 0.5;
  return t => { if (onHull(t[0]) && onHull(t[1]) && onHull(t[2])) return false;
    if (Math.max(t[0][2], t[1][2], t[2][2]) < far || Math.min(t[0][2], t[1][2], t[2][2]) > hz) return false;
    for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4 - i; j++) { const u = i / 4, v = j / 4, k = 1 - u - v; if (inBox([0, 1, 2].map(n => t[0][n] * u + t[1][n] * v + t[2][n] * k))) return true; }
    return false; };
}
// take out the triangles in front of the door from a mesh being built (and its collision list)
function shipDoorCut(D, mbs, tris) {
  const hit = shipDoorHit(D, D.door.x);
  for (const mb of mbs) { const V = mb.v, I = mb.i, keep = [], P = k => [V[k * 10], V[k * 10 + 1], V[k * 10 + 2]];
    for (let a = 0; a < I.length; a += 3) if (!hit([P(I[a]), P(I[a + 1]), P(I[a + 2])])) keep.push(I[a], I[a + 1], I[a + 2]);
    mb.i = keep; }
  let n = 0; for (const t of tris) if (!hit(t)) tris[n++] = t; tris.length = n;
}

// ---------- building blocks ----------
const SHC = { metal: hex('#8e939c'), dark: hex('#30343c'), steel: hex('#b4b8be'), glass: [0.05, 0.1, 0.17, 0.995], black: hex('#16181c'), warn: hex('#e8b830'), white: hex('#eef0f2'), wood: hex('#8a6448'), panel: hex('#cfd3d8'), trim: hex('#5a6068') };
// an airfoil-shaped slab between a root chord (r0 front, r1 back) and a tip chord (t0, t1); up is the thickness direction
function shipWing(mb, r0, r1, t0, t1, up, th, col, edge, tris) {
  const N = 9, S = 3, P = [], C = [];
  const foil = f => 4 * f * (1 - f) * (1 - 0.35 * f);
  for (let s = 0; s <= S; s++) { const k = s / S, a = r0.map((v, i) => v + (t0[i] - v) * k), b = r1.map((v, i) => v + (t1[i] - v) * k), t = th * (1 - k * 0.6), ring = [];
    for (let j = 0; j <= N; j++) { const f = j / N, p = a.map((v, i) => v + (b[i] - v) * f); ring.push(p.map((v, i) => v + up[i] * t * foil(f))); }
    for (let j = N - 1; j >= 1; j--) { const f = j / N, p = a.map((v, i) => v + (b[i] - v) * f); ring.push(p.map((v, i) => v - up[i] * t * foil(f) * 0.55)); }
    P.push(ring); }
  const M = P[0].length;
  for (let s = 0; s < S; s++) for (let j = 0; j < M; j++) { const j2 = (j + 1) % M, a = P[s][j], b = P[s][j2], c = P[s + 1][j2], d = P[s + 1][j], top = j < N, lead = j === 0 || j === M - 1, cc = lead || (s === S - 1 && edge) ? edge || col : top ? col : shadeC(col, 0.78); mb.quad(a, b, c, d, cc, true); mb.quad(a, d, c, b, cc, true); if (tris) tris.push([a, b, c], [a, c, d]); }
  // close the tip
  const T = P[S]; for (let j = 1; j < M - 1; j++) { mb.tri(T[0], T[j], T[j + 1], edge || col, true); mb.tri(T[0], T[j + 1], T[j], edge || col, true); }
}
// an engine: housing, the nozzle bell and its glowing inside, pointing back (-x)
function shipEngine(mb, gm, x, y, z, r, col, glow) {
  mb.push([x, y, z], M4.rotZ(Math.PI / 2));
  mb.lathe([[r * 0.82, -r * 1.6], [r * 1.02, -r * 1.2], [r * 1.05, 0], [r * 0.98, r * 0.4], [r * 0.9, r * 0.55]], 18, col, 0.1);
  mb.lathe([[r * 0.88, r * 0.5], [r * 0.95, r * 0.75], [r * 0.98, r * 1.15], [r * 0.74, r * 1.1], [r * 0.52, r * 0.6]], 18, SHC.dark, 0);
  for (let k = 0; k < 3; k++) mb.lathe([[r * 1.04, -r * (0.2 + k * 0.38)], [r * 1.09, -r * (0.12 + k * 0.38)], [r * 1.04, -r * (0.04 + k * 0.38)]], 18, SHC.trim, 0);
  gm.push([x, y, z], M4.rotZ(Math.PI / 2)); gm.lathe([[0, r * 0.62], [r * 0.5, r * 0.6], [r * 0.7, r * 0.98], [0, r * 0.8]], 16, glow, 0); gm.pop();
  mb.pop();
}
// a box sitting on the hull surface
const onTop = (D, x) => { const s = D.at(x); return s.yc + s.hT; };

// ---------- the outside of a ship ----------
// returns meshes: body (hull, with plating texture), parts (wings, engines), glass, glow (engine light), lights (blinking),
// legs (landing legs, drawn lowered), ramp (the door/ramp, moved by the game), plus collision triangles (local)
function shipExterior(gl, id) {
  const D = shipDesign(id), S = D.S, L = D.L, c1 = hex(S.c1), c2 = hex(S.c2), c3 = hex(S.c3), belly = mixC(c1, SHC.dark, 0.55), glow = glowC(mixC(c3, [1, 1, 1, 1], 0.25));
  const mb = new MeshBuilder(), pm = new MeshBuilder(), gm = new MeshBuilder(), lm = new MeshBuilder(), lg = new MeshBuilder(), cm = new MeshBuilder(), tris = [];
  mb.lowpoly = false; pm.lowpoly = false; gm.lowpoly = false; lm.lowpoly = false; lg.lowpoly = false; cm.lowpoly = false;
  const style = D.G && D.G.paint !== undefined ? D.G.paint : S.n % 3, su = (D.G && D.G.stripeU) || 0.5, door = D.door, OPN = D.openings || [{ ...door, side: -1, f: D.f }],
    inDoor = (x, y, z) => OPN.some(o => z * o.side > 0 && Math.abs(x - o.x) < o.w && y > (o.f ?? D.f) - 0.05 && y < (o.f ?? D.f) + o.h);
  const wsx0 = D.xb - Math.min(1.6, L * 0.05), wsx1 = D.xb + Math.min(3.2, L * 0.08);
  const paint = (x, y, z, th) => {
    const u = (x - D.x0) / L, sn = Math.sin(th);
    if (x > wsx0 && x < wsx1 + (y - D.f) * 0.3 && y > D.f + 0.85 && y < D.f + D.h + 0.6) return SHC.glass;
    if (sn < -0.42) return u > 0.9 && style === 1 ? c2 : belly;
    if (style === 0 && Math.abs(sn - 0.05) < 0.1 && u > 0.08 && u < 0.86) return c2;
    if (style === 1 && sn > 0.93 && u > 0.04 && u < 0.92) return c2;
    if (style === 2 && sn > -0.2 && ((u > 0.6 && u < 0.64) || (u > 0.66 && u < 0.675))) return c2;
    if (style === 3 && u > 0.84) return c2;
    if (style === 4 && sn > 0.25) return c2;
    if (style === 5 && Math.abs(u - su) < 0.035) return c2;
    if (style === 5 && Math.abs(u - su) < 0.05) return SHC.white;
    if (sn < -0.3) return mixC(c1, belly, 0.5);
    return c1;
  };
  if (S.shape === 'saucer') {
    // spun round the middle; the cockpit glass is the front of the dome
    const P = D.prof, NS = 64;
    const ring = (k, a) => { const [r, y] = P[k]; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
    for (let k = 0; k < P.length - 1; k++) for (let j = 0; j < NS; j++) {
      const a0 = j / NS * 6.2832, a1 = (j + 1) / NS * 6.2832, A = ring(k, a0), B = ring(k, a1), C = ring(k + 1, a1), Dd = ring(k + 1, a0);
      const cx = (A[0] + C[0]) / 2, cy = (A[1] + C[1]) / 2, cz = (A[2] + C[2]) / 2, ylo = Math.min(A[1], C[1]), yhi = Math.max(A[1], C[1]);
      if (inDoor(cx, cy, cz) || OPN.some(o => cz * o.side > 0 && Math.min(A[0], B[0], C[0], Dd[0]) < o.x + o.w && Math.max(A[0], B[0], C[0], Dd[0]) > o.x - o.w && yhi > (o.f ?? D.f) + 0.3 && ylo < (o.f ?? D.f) + o.h)) continue; // the rim's big faces too
      let col = k === 0 ? belly : k === 1 ? mixC(c1, belly, 0.4) : k === 3 ? c2 : c1;
      if (cx > D.xb - 1 && cy > D.f + 0.8 && cy < D.f + D.h + 0.4 && Math.abs(cz) < D.W(D.xb) + 1.5) col = SHC.glass;
      if (k === 3 && j % 4 === 0) col = glowC(c3);
      const n = (p, kk) => { const [r0, y0] = P[Math.max(0, kk - 1)], [r1, y1] = P[Math.min(P.length - 1, kk + 1)]; let nr = y1 - y0, ny = -(r1 - r0); const l = Math.hypot(nr, ny) || 1, rr = Math.hypot(p[0], p[2]) || 1; return [p[0] / rr * nr / l, ny / l, p[2] / rr * nr / l]; };
      const i0 = mb.vert(A, n(A, k), col), i1 = mb.vert(B, n(B, k), col), i2 = mb.vert(C, n(C, k + 1), col), i3 = mb.vert(Dd, n(Dd, k + 1), col); mb.i.push(i0, i2, i1, i0, i3, i2); // wound to face outward (seen from outside)
      tris.push([A, B, C], [A, C, Dd]);
    }
    for (let j = 0; j < 12; j++) { const a = j / 12 * 6.2832; lm.sph([Math.cos(a) * D.R * 0.995, 0, Math.sin(a) * D.R * 0.995], D.L * 0.006 + 0.08, 8, glowC(j % 3 ? c3 : [1, 1, 1, 1]), 0); }
    saucerParts(D, pm, gm, lm, cm, c1, c2, c3);
  } else {
    // a loft: rings of points along the length; each square gets its own colour so stripes stay sharp
    const xs = new Set(); const dx = Math.max(0.35, L / 140);
    for (let x = D.x0; x < D.x1; x += dx) xs.add(+x.toFixed(3)); xs.add(D.x1); for (const v of [wsx0, wsx1, ...OPN.flatMap(o => [o.x - o.w, o.x + o.w])]) xs.add(+v.toFixed(3));
    const X = [...xs].sort((a, b) => a - b), NT = Math.round(Math.min(72, 40 + L * 0.12)), TH = [];
    for (let j = 0; j <= NT; j++) TH.push(j / NT * 6.2832);
    // extra rows at the door's top and bottom (on the -z side) so the doorway is cut cleanly
    for (const o of OPN) { const sd = D.at(o.x), fo = o.f ?? D.f; for (const y of [fo, fo + o.h]) { const dy = y - sd.yc, h = dy > 0 ? sd.hT : sd.hB, q = Math.min(0.999, Math.abs(dy) / h), s = Math.pow(q, sd.n / 2), a = Math.asin(s); TH.push(o.side < 0 ? Math.PI + (dy > 0 ? -a : a) : (dy > 0 ? a : 2 * Math.PI - a)); } }
    TH.sort((a, b) => a - b);
    const pt = (x, th) => { const s = D.at(x), c = Math.cos(th), sn = Math.sin(th), e = 2 / s.n; return [x, s.yc + (sn > 0 ? s.hT : s.hB) * Math.sign(sn) * Math.pow(Math.abs(sn), e), s.w * Math.sign(c) * Math.pow(Math.abs(c), e)]; };
    const G = X.map(x => TH.map(th => pt(x, th)));
    const nrm = (i, j) => { const a = G[Math.min(X.length - 1, i + 1)][j], b = G[Math.max(0, i - 1)][j], jj = j === TH.length - 1 ? 1 : j + 1, jm = j === 0 ? TH.length - 2 : j - 1, c = G[i][jj], d = G[i][jm];
      const u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - d[0], c[1] - d[1], c[2] - d[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const p = G[i][j], out = [0, p[1], p[2]]; if (n[1] * out[1] + n[2] * out[2] < 0) n = n.map(q => -q); const l = Math.hypot(...n); return l < 1e-6 ? [1, 0, 0] : n.map(q => q / l); };
    const N = G.map((r, i) => r.map((p, j) => nrm(i, j)));
    for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < TH.length - 1; j++) {
      const A = G[i][j], B = G[i][j + 1], C = G[i + 1][j + 1], Dd = G[i + 1][j], cx = (A[0] + C[0]) / 2, cy = (A[1] + B[1] + C[1] + Dd[1]) / 4, cz = (A[2] + B[2] + C[2] + Dd[2]) / 4;
      if (inDoor(cx, cy, cz)) continue;
      const col = paint(cx, cy, cz, (TH[j] + TH[j + 1]) / 2);
      const i0 = mb.vert(A, N[i][j], col), i1 = mb.vert(B, N[i][j + 1], col), i2 = mb.vert(C, N[i + 1][j + 1], col), i3 = mb.vert(Dd, N[i + 1][j], col);
      mb.i.push(i0, i2, i1, i0, i3, i2); tris.push([A, B, C], [A, C, Dd]); // wound to face outward, so the near side of the hull is drawn
    }
    // the flat back plate (round the engines) and the nose tip
    const tailC = [D.x0, D.at(D.x0).yc, 0], noseC = [D.x1, D.at(D.x1).yc, 0];
    for (let j = 0; j < TH.length - 1; j++) { mb.tri(tailC, G[0][j], G[0][j + 1], SHC.dark, true); tris.push([tailC, G[0][j + 1], G[0][j]]); const n = G[X.length - 1]; mb.tri(noseC, n[j + 1], n[j], paint(D.x1, n[j][1], n[j][2], TH[j]), true); }
    // greebles on the back: vents along the spine, a sensor mast, little thrusters
    const nv = Math.max(3, Math.round(L / 6));
    for (let k = 0; k < nv; k++) { const x = D.x0 + L * (0.12 + 0.5 * k / nv), y = onTop(D, x), w = Math.max(0.4, D.at(x).w * 0.18), l = Math.max(0.5, L * 0.022);
      mb.box(x - l, y - 0.15, -w, x + l, y + Math.max(0.12, L * 0.003), w, shadeC(SHC.metal, 0.9), true, true);
      for (let q = -2; q <= 2; q++) mb.box(x - l * 0.8, y + Math.max(0.12, L * 0.003), q * w * 0.36 - w * 0.08, x + l * 0.8, y + Math.max(0.14, L * 0.0036), q * w * 0.36 + w * 0.08, SHC.dark, true, true); }
    const mx = D.x0 + L * 0.3, my = onTop(D, mx);
    pm.cyl(mx, my - 0.2, 0, Math.max(0.06, L * 0.003), Math.max(0.03, L * 0.0015), Math.max(1.2, L * 0.05), 6, SHC.steel); pm.sph([mx, my + Math.max(1.2, L * 0.05), 0], Math.max(0.08, L * 0.003), 6, glowC(hex('#ff4a4a')), 0);
    const dmx = D.x0 + L * 0.42, dmy = onTop(D, dmx); pm.push([dmx, dmy + Math.max(0.3, L * 0.01), 0], M4.rotZ(0.5)); pm.lathe([[0.05, 0], [Math.max(0.5, L * 0.018), Math.max(0.12, L * 0.005)], [Math.max(0.56, L * 0.02), Math.max(0.2, L * 0.008)], [0, Math.max(0.04, L * 0.002)]], 14, SHC.white, 0.1); pm.pop();
    pm.cyl(dmx, dmy - 0.1, 0, Math.max(0.1, L * 0.004), Math.max(0.1, L * 0.004), Math.max(0.4, L * 0.012), 6, SHC.trim);
    for (const fx of [0.12, 0.88]) for (const zs of [-1, 1]) { const x = D.x0 + L * fx, s = D.at(x), r = Math.max(0.18, L * 0.007); pm.box(x - r, s.yc - r, zs * (s.w - 0.05), x + r, s.yc + r, zs * (s.w + r * 0.8), SHC.trim, true, true); pm.box(x - r * 0.5, s.yc - r * 0.5, zs * (s.w + r * 0.8), x + r * 0.5, s.yc + r * 0.5, zs * (s.w + r * 0.85), SHC.black, true, true); }
  }
  // windows (each with a frame), glowing a little on the big liners
  const lit = S.shape === 'whale' || S.shape === 'veker' || S.tier >= 3;
  for (const w of D.windows) {
    const sd = w.sd, N = 4, off = 0.035, F = 0.12;
    const P = (x, y, o) => [x, y, sd * (D.halfW(x, y) + o)];
    for (let a = 0; a < N; a++) for (let b = 0; b < 2; b++) {
      const x0 = w.x0 + (w.x1 - w.x0) * a / N, x1 = w.x0 + (w.x1 - w.x0) * (a + 1) / N, y0 = w.y0 + (w.y1 - w.y0) * b / 2, y1 = w.y0 + (w.y1 - w.y0) * (b + 1) / 2;
      const q = [P(x0, y0, off), P(x1, y0, off), P(x1, y1, off), P(x0, y1, off)], gc = lit ? [0.55, 0.62, 0.62, 0.9] : SHC.glass;
      if (sd > 0) cm.quad(q[0], q[1], q[2], q[3], gc, true); else cm.quad(q[0], q[3], q[2], q[1], gc, true);
    }
    const fr = (xa, xb, ya, yb) => { const q = [P(xa, ya, off * 0.6), P(xb, ya, off * 0.6), P(xb, yb, off * 0.6), P(xa, yb, off * 0.6)]; if (sd > 0) cm.quad(q[0], q[1], q[2], q[3], SHC.trim, true); else cm.quad(q[0], q[3], q[2], q[1], SHC.trim, true); };
    fr(w.x0 - F, w.x1 + F, w.y0 - F, w.y0); fr(w.x0 - F, w.x1 + F, w.y1, w.y1 + F); fr(w.x0 - F, w.x0, w.y0, w.y1); fr(w.x1, w.x1 + F, w.y0, w.y1);
  }
  // the doorways: a tunnel from the hull into the room, with a frame and warning stripes (motherships have an airlock
  // on each side of every deck as well; those are open to space behind a glowing field)
  for (const o of D.openings || [{ ...door, side: -1, main: true }]) {
    const sg = o.side, x0 = o.x - o.w, x1 = o.x + o.w, y0 = o.f ?? D.f, y1 = y0 + o.h, zi = sg * (Math.abs(o.z) + 0.02), zo = sg * (Math.abs(o.hz) + 0.12);
    const Qd = (a, b, c, d, col) => sg < 0 ? pm.quad(a, d, c, b, col, true) : pm.quad(a, b, c, d, col, true), Tq = (a, b, c, d) => { if (sg < 0) tris.push([a, b, c], [a, c, d]); else tris.push([a, c, b], [a, d, c]); };
    Qd([x0, y1, zi], [x1, y1, zi], [x1, y1, zo], [x0, y1, zo], SHC.trim); Qd([x0, y0, zo], [x1, y0, zo], [x1, y0, zi], [x0, y0, zi], SHC.metal);
    Qd([x0, y0, zi], [x0, y1, zi], [x0, y1, zo], [x0, y0, zo], SHC.trim); Qd([x1, y0, zo], [x1, y1, zo], [x1, y1, zi], [x1, y0, zi], SHC.trim);
    Tq([x0, y0, zo], [x1, y0, zo], [x1, y0, zi], [x0, y0, zi]);
    if (Math.abs(o.hz) - Math.abs(o.z) > 1) { Tq([x0, y1, zi], [x1, y1, zi], [x1, y1, zo], [x0, y1, zo]); Tq([x0, y0, zi], [x0, y1, zi], [x0, y1, zo], [x0, y0, zo]); Tq([x1, y0, zo], [x1, y1, zo], [x1, y1, zi], [x1, y0, zi]);
      for (let z = Math.abs(o.z) + 3; z < Math.abs(o.hz) - 1; z += 6) gm.box(x0 + 0.2, y1 - 0.06, sg * z - 0.4, x1 - 0.2, y1 - 0.01, sg * z + 0.4, glowC([1, 0.95, 0.85, 1]), false, true); } // a long airlock tunnel: walls, roof and lights
    const fz = sg * (Math.abs(o.hz) + 0.14), t = 0.22, za = Math.min(fz, fz + sg * 0.19), zb = Math.max(fz, fz + sg * 0.19);
    pm.box(x0 - t, y0 - t, za, x0, y1 + t, zb, SHC.dark); pm.box(x1, y0 - t, za, x1 + t, y1 + t, zb, SHC.dark); pm.box(x0 - t, y1, za, x1 + t, y1 + t, zb, SHC.dark);
    for (let k = 0; k < 6; k++) pm.box(x0 - t + k * (x1 - x0 + 2 * t) / 6, y1 + t, za - 0.01, x0 - t + (k + 0.5) * (x1 - x0 + 2 * t) / 6, y1 + t + 0.12, zb - 0.04, k % 2 ? SHC.black : SHC.warn, true, true);
    const zg = Math.min(fz - sg * 0.03, fz - sg * 0.07), zh = Math.max(fz - sg * 0.03, fz - sg * 0.07);
    gm.box(x0 - t - 0.02, y0, zg, x0 - t + 0.04, y1, zh, glowC(c3), false, true); gm.box(x1 + t - 0.04, y0, zg, x1 + t + 0.02, y1, zh, glowC(c3), false, true);
    if (!o.main) { const zf = sg * (Math.abs(o.hz) + 0.05); cm.quad([x0, y0, zf], [x1, y0, zf], [x1, y1, zf], [x0, y1, zf], [0.35, 0.8, 1, 0.22], true); cm.quad([x0, y0, zf], [x0, y1, zf], [x1, y1, zf], [x1, y0, zf], [0.35, 0.8, 1, 0.22], true); }
  }
  // engines
  for (const [x, y, z, r] of D.eng) {
    if (S.shape === 'saucer') { pm.push([x, y, z]); shipEngine(pm, gm, 0, 0, 0, r, SHC.metal, glow); pm.pop(); continue; }
    pm.cyl(x + r * 0.2, y, z, 0, 0, 0, 3, c1, false); shipEngine(pm, gm, x, y, z, r, mixC(c1, SHC.metal, 0.5), glow);
    // a pylon joins side engines to the hull
    const s = D.at(x + r), hw = s.w; if (Math.abs(z) + r > hw * 0.98) { const sg = Math.sign(z); pm.box(x - r * 0.4, y - r * 0.18, sg * hw * 0.6, x + r * 1.6, y + r * 0.18, z, mixC(c1, SHC.metal, 0.3)); }
  }
  // wings, fins and other shape parts
  const sh = S.shape, Ld = L, s0 = D.at(D.x0 + L * 0.2);
  const tipL = (x, y, z) => { lm.sph([x, y, z], Math.max(0.12, L * 0.004), 8, glowC(z < 0 ? hex('#ff3a3a') : hex('#3aff6a')), 0); };
  const wingPair = (xr0, xr1, yr, xt0, xt1, span, yt, th, edgeCol) => { for (const sd of [-1, 1]) { const zr = sd * D.halfW((xr0 + xr1) / 2, yr) * 0.9, zt = sd * span; shipWing(pm, [xr0, yr, zr], [xr1, yr, zr], [xt0, yt, zt], [xt1, yt, zt], [0, 1, 0], th, c1, edgeCol, tris); tipL((xt0 + xt1) / 2, yt, zt); } };
  const fin = (xr0, xr1, yr, z, xt0, xt1, yt, th, lean) => shipWing(pm, [xr0, yr, z], [xr1, yr, z], [xt0, yt, z + lean], [xt1, yt, z + lean], [0, 0, 1], th, c1, c2, tris);
  if (sh === 'ring') { const R0 = Ld * 0.44, rr = Math.max(0.6, Ld * 0.03), cx = D.x0 + Ld * 0.4; pm.push([cx, 0, 0], M4.rotZ(Math.PI / 2)); pm.tor([0, 0, 0], R0, rr, 80, 14, (a, b) => Math.cos(a * 10) > 0.92 ? glowC(c3) : Math.sin(b) > 0.3 ? c2 : c1); pm.pop(); for (let k = 0; k < 4; k++) { const a = k / 4 * 6.2832 + 0.785; pm.caps([cx, Math.cos(a) * D.at(cx).hT * 0.8, Math.sin(a) * D.at(cx).w * 0.8], [cx, Math.cos(a) * R0, Math.sin(a) * R0], rr * 0.4, rr * 0.4, 8, SHC.metal); } }
  if (sh === 'beetle') { for (const sd of [-1, 1]) { pm.push([D.x0 + Ld * 0.42, D.at(D.x0 + Ld * 0.42).hT * 0.55, sd * D.at(D.x0 + Ld * 0.42).w * 0.42], M4.rotX(sd * 0.35)); pm.sph([0, 0, 0], [Ld * 0.36, D.at(D.x0 + Ld * 0.42).hT * 0.5, D.at(D.x0 + Ld * 0.42).w * 0.6], 22, (x, y, z) => y > 0.2 ? c2 : shadeC(c2, 0.6), 0.15); pm.pop(); } }
  if (sh === 'block') { // cargo pods on the sides
    const n = Math.max(2, Math.round(Ld / 14)), w = D.at(D.x0 + Ld * 0.4).w, h = D.at(D.x0 + Ld * 0.4).hT;
    for (let k = 0; k < n; k++) for (const sd of [-1, 1]) { const x0 = D.x0 + Ld * (0.1 + 0.62 * k / n), x1 = x0 + Ld * 0.62 / n - Ld * 0.01, cc = [c2, c1, mixC(c2, SHC.white, 0.4)][(k + (sd > 0 ? 1 : 0)) % 3]; if (sd < 0 && x1 > door.x - door.w - 1 && x0 < door.x + door.w + 1) continue; const t = Math.max(0.8, Ld * 0.045), za = sd * w * 0.98, zb = sd * (w + t), zl = Math.min(za, zb), zh = Math.max(za, zb), fr = Math.max(0.12, t * 0.12);
      pm.rbox(x0 + fr, -h * 0.5, zl, x1 - fr, h * 0.5, zh, cc); // a rounded container held in a dark frame
      for (const xx of [x0, x1 - fr * 1.5]) pm.box(xx, -h * 0.56, zl - 0.02, xx + fr * 1.5, h * 0.56, zh + 0.02, SHC.dark);
      for (const yy of [-h * 0.56, h * 0.5]) pm.box(x0, yy, zl - 0.02, x1, yy + fr * 0.8, zh + 0.02, SHC.dark);
      pm.box(x0 + (x1 - x0) * 0.12, h * 0.12, sd > 0 ? zh : zl - 0.015, x0 + (x1 - x0) * 0.32, h * 0.3, sd > 0 ? zh + 0.015 : zl, SHC.warn, true, true); }
    for (const sd of [-1, 1]) tipL(D.x0 + Ld * 0.05, h * 0.8, sd * w); }
  // this ship's own wings, tail, engines and extras (see SHIP_GENES)
  const G = D.G || {}, ax = u => D.at(D.x0 + Ld * u), yAt = (u, k) => { const a = ax(u); return a.yc + (k > 0 ? a.hT * k : a.hB * k); };
  const colBox = (x0, y0, z0, x1, y1, z1) => { const c = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    for (const [a, b, cc, d] of [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]]) tris.push([c[a], c[b], c[cc]], [c[a], c[cc], c[d]]); };
  if (sh !== 'saucer' && sh !== 'veker') {
    const big = S.space, th = Math.max(0.22, Ld * (big ? 0.004 : 0.013)), cr = Ld * (big ? 0.1 : 0.26) * G.wingChord, u = G.wingU, xw = D.x0 + Ld * u;
    const yr = G.wingY > 0.35 ? yAt(u, 0.45) : G.wingY < -0.35 ? yAt(u, -0.55) : ax(u).yc, hw = D.halfW(xw, yr) || ax(u).w * 0.6, sp = hw + Ld * (big ? 0.06 : 0.3) * G.wingSpan, dh = (sp - hw) * G.dihedral;
    const tips = [];
    const W = (xr0, xr1, xt0, xt1, s, y0, y1, t = th, col = c2) => { wingPair(xr0, xr1, y0, xt0, xt1, s, y1, t, col); tips.push([(xt0 + xt1) / 2, y1, s]); };
    const g = G.wing;
    if (g === 'delta') W(xw + cr * 0.9, xw - cr * 0.3, xw - cr * 0.15, xw - cr * 0.32, sp, yr, yr + dh);
    else if (g === 'swept') W(xw + cr * 0.5, xw - cr * 0.5, xw - (sp - hw) * 0.65, xw - (sp - hw) * 0.65 - cr * 0.4, sp, yr, yr + dh);
    else if (g === 'straight') W(xw + cr * 0.4, xw - cr * 0.4, xw + cr * 0.3, xw - cr * 0.25, sp, yr, yr + dh * 0.5);
    else if (g === 'forward') W(xw + cr * 0.3, xw - cr * 0.55, xw + (sp - hw) * 0.45, xw + (sp - hw) * 0.45 - cr * 0.35, sp, yr, yr + dh);
    else if (g === 'gull') { const ms = hw + (sp - hw) * 0.4, my = yr + (sp - hw) * 0.28 * Math.sign(G.dihedral || 1); W(xw + cr * 0.45, xw - cr * 0.45, xw + cr * 0.3, xw - cr * 0.4, ms, yr, my);
      for (const sd of [-1, 1]) shipWing(pm, [xw + cr * 0.3, my, sd * ms], [xw - cr * 0.4, my, sd * ms], [xw - (sp - ms) * 0.4, my - (sp - ms) * 0.15, sd * sp], [xw - (sp - ms) * 0.4 - cr * 0.3, my - (sp - ms) * 0.15, sd * sp], [0, 1, 0], th * 0.8, c1, c2, tris);
      tips.push([xw - (sp - ms) * 0.4 - cr * 0.15, my - (sp - ms) * 0.15, sp]); }
    else if (g === 'stub') W(xw + cr * 0.35, xw - cr * 0.35, xw + cr * 0.15, xw - cr * 0.3, hw + (sp - hw) * 0.35, yr, yr + dh * 0.3, th * 1.6);
    else if (g === 'crescent') { const s1 = hw + (sp - hw) * 0.45; W(xw + cr * 0.5, xw - cr * 0.5, xw - cr * 0.05, xw - cr * 0.75, s1, yr, yr + dh * 0.4);
      for (const sd of [-1, 1]) shipWing(pm, [xw - cr * 0.05, yr + dh * 0.4, sd * s1], [xw - cr * 0.75, yr + dh * 0.4, sd * s1], [xw - cr * 0.85, yr + dh, sd * sp], [xw - cr * 1.05, yr + dh, sd * sp], [0, 1, 0], th * 0.7, c1, c2, tris);
      tips.push([xw - cr * 0.95, yr + dh, sp]); }
    else if (g === 'biplane') { const yt = yAt(u, 0.55), yb = yAt(u, -0.6); W(xw + cr * 0.4, xw - cr * 0.4, xw - cr * 0.1, xw - cr * 0.6, sp * 0.85, yt, yt + dh * 0.3); W(xw + cr * 0.2, xw - cr * 0.6, xw - cr * 0.3, xw - cr * 0.8, sp, yb, yb - dh * 0.3);
      for (const sd of [-1, 1]) pm.caps([xw - cr * 0.3, yt + dh * 0.3, sd * sp * 0.8], [xw - cr * 0.5, yb - dh * 0.2, sd * sp * 0.8], th * 0.5, th * 0.5, 6, SHC.metal); }
    else if (g === 'twinboom') { const bs = hw + (sp - hw) * 0.45, br = Math.max(0.3, Ld * 0.022), xb0 = xw + cr * 0.6, xb1 = D.x0 - Ld * 0.04;
      W(xw + cr * 0.4, xw - cr * 0.4, xw + cr * 0.3, xw - cr * 0.3, sp, yr, yr + dh * 0.3);
      for (const sd of [-1, 1]) { pm.caps([xb0, yr, sd * bs], [xb1, yr, sd * bs], br, br * 0.7, 12, c1); colBox(xb1, yr - br, sd * bs - br, xb0, yr + br, sd * bs + br);
        shipWing(pm, [xb1 + Ld * 0.12, yr + br * 0.5, sd * bs], [xb1, yr + br * 0.5, sd * bs], [xb1 + Ld * 0.03, yr + br + Ld * 0.1 * G.finH, sd * bs], [xb1 - Ld * 0.01, yr + br + Ld * 0.1 * G.finH, sd * bs], [0, 0, 1], th * 0.7, c1, c2, tris); }
      shipWing(pm, [xb1 + Ld * 0.08, yr + br, -bs], [xb1, yr + br, -bs], [xb1 + Ld * 0.08, yr + br, bs], [xb1, yr + br, bs], [0, 1, 0], th * 0.6, c1, c2, tris); }
    for (const [x, y, z] of tips) { tipL(x, y, -z); tipL(x, y, z); if (G.eng === 'wingtips') for (const sd of [-1, 1]) shipEngine(pm, gm, x - Ld * 0.02, y, sd * z, Math.max(0.35, Ld * 0.022), mixC(c1, SHC.metal, 0.5), glow); }
    if (G.canard) { const xc = D.x0 + Ld * 0.8, yc = ax(0.8).yc, h2 = D.halfW(xc, yc) || ax(0.8).w * 0.5; wingPair(xc + Ld * 0.05, xc - Ld * 0.03, yc, xc - Ld * 0.02, xc - Ld * 0.05, h2 + Ld * 0.09, yc + Ld * 0.01, th * 0.6, c2); }
    // the tail
    const ut = 0.1, xt = D.x0 + Ld * ut, a = ax(ut), fh = (a.hT + Ld * 0.1) * G.finH * (big ? 0.35 : 1), ft = Math.max(0.15, Ld * (big ? 0.003 : 0.008)), yt0 = a.yc + a.hT * 0.6;
    const F1 = (z, lean, hgt = fh, y0 = yt0) => fin(xt + Ld * 0.1, xt - Ld * 0.08, y0, z, xt - Ld * 0.02 - hgt * 0.4, xt - Ld * 0.08 - hgt * 0.45, y0 + hgt, ft, lean);
    const f = G.fin;
    if (f === 'single') F1(0, 0);
    else if (f === 'tall') F1(0, 0, fh * 1.5);
    else if (f === 'twin') for (const sd of [-1, 1]) F1(sd * a.w * 0.5, sd * fh * 0.25);
    else if (f === 'vee') for (const sd of [-1, 1]) F1(sd * a.w * 0.25, sd * fh * 0.85, fh * 0.9);
    else if (f === 'triple') { F1(0, 0); for (const sd of [-1, 1]) F1(sd * a.w * 0.7, sd * fh * 0.15, fh * 0.6); }
    else if (f === 'ventral') { F1(0, 0); fin(xt + Ld * 0.08, xt - Ld * 0.06, a.yc - a.hB * 0.6, 0, xt - Ld * 0.03, xt - Ld * 0.07, a.yc - a.hB * 0.6 - fh * 0.55, ft, 0); }
    // extras
    const E = G.extras || [], sz = Math.max(0.3, Ld * 0.012);
    if (E.includes('spine')) for (let k = 0; k < 14; k++) { const uu = 0.2 + k * 0.04, x = D.x0 + Ld * uu, y = onTop(D, x); pm.box(x - Ld * 0.012, y - sz * 0.5, -sz * 0.6, x + Ld * 0.012, y + sz * (0.8 + 0.4 * (k % 2)), sz * 0.6, k % 3 ? shadeC(c1, 0.8) : c2); }
    if (E.includes('dish')) { const x = D.x0 + Ld * 0.55, y = onTop(D, x); pm.cyl(x, y - 0.1, 0, sz * 0.3, sz * 0.3, sz * 2.2, 8, SHC.steel); pm.push([x, y + sz * 2.2, 0], M4.rotZ(0.6)); pm.lathe([[0, 0], [sz * 1.6, sz * 0.5], [sz * 2.4, sz * 1.3], [sz * 2.3, sz * 1.36], [0, sz * 0.2]], 20, SHC.white, 0.2); pm.pop(); lm.sph([x + sz * 0.6, y + sz * 3.3, 0], sz * 0.18, 6, glowC(c3), 0); }
    if (E.includes('boom')) { const a1 = ax(1), x = D.x1 - Ld * 0.01; pm.caps([x - Ld * 0.04, a1.yc, 0], [x + Ld * 0.12, a1.yc, 0], sz * 0.25, sz * 0.08, 8, SHC.steel); lm.sph([x + Ld * 0.12, a1.yc, 0], sz * 0.15, 6, glowC(hex('#ff4a4a')), 0); }
    if (E.includes('sponsons')) for (const sd of [-1, 1]) { const x = D.x0 + Ld * 0.45, a2 = ax(0.45), r = [Ld * 0.16, a2.hB * 0.55, Math.max(0.4, a2.w * 0.35)], z = sd * (a2.w * 0.92), y = a2.yc - a2.hB * 0.35;
      pm.sph([x, y, z], r, 20, (px, py) => py > 0.3 ? c2 : shadeC(c1, 0.75), 0.1); colBox(x - r[0] * 0.8, y - r[1] * 0.8, z - r[2] * 0.8, x + r[0] * 0.8, y + r[1] * 0.8, z + r[2] * 0.8); }
    if (E.includes('chin')) { const x = D.x0 + Ld * 0.8, y = yAt(0.8, -0.95); pm.sph([x, y, 0], sz * 1.3, 12, SHC.dark); for (const z of [-0.4, 0.4]) pm.caps([x, y - sz * 0.2, z * sz], [x + sz * 3, y - sz * 0.3, z * sz], sz * 0.18, sz * 0.15, 6, SHC.steel); }
    if (E.includes('intakes')) for (const sd of [-1, 1]) { const x = D.x0 + Ld * 0.55, a3 = ax(0.55), z = sd * a3.w * 0.96, d = sd * Math.max(0.3, a3.w * 0.18); pm.box(x - Ld * 0.08, a3.yc - a3.hB * 0.3, Math.min(z, z + d), x, a3.yc + a3.hT * 0.1, Math.max(z, z + d), shadeC(c1, 0.85)); pm.box(x - 0.02, a3.yc - a3.hB * 0.24, Math.min(z, z + d * 0.9), x + 0.01, a3.yc + a3.hT * 0.04, Math.max(z, z + d * 0.9), SHC.black, true, true); }
    if (E.includes('mast')) { const x = D.x0 + Ld * 0.35, y = onTop(D, x); pm.cyl(x, y - 0.1, 0, sz * 0.2, sz * 0.08, Ld * 0.08, 6, SHC.steel); for (let k = 1; k <= 3; k++) pm.box(x - sz * 0.05, y + Ld * 0.02 * k, -sz * (1.2 - k * 0.25), x + sz * 0.05, y + Ld * 0.02 * k + sz * 0.1, sz * (1.2 - k * 0.25), SHC.steel); lm.sph([x, y + Ld * 0.08, 0], sz * 0.2, 6, glowC(hex('#ff4a4a')), 0); }
    if (E.includes('toppod')) { const x = D.x0 + Ld * 0.4, y = onTop(D, x), r = Math.max(0.35, ax(0.4).w * 0.28); pm.caps([x - Ld * 0.12, y + r * 0.7, 0], [x + Ld * 0.1, y + r * 0.7, 0], r, r * 0.8, 14, c2); pm.box(x - Ld * 0.05, y - 0.1, -r * 0.3, x + Ld * 0.04, y + r * 0.4, r * 0.3, SHC.metal); }
    if (E.includes('strakes')) for (const sd of [-1, 1]) { const x0 = D.x0 + Ld * 0.3, x1 = D.x0 + Ld * 0.78, a4 = ax(0.5); shipWing(pm, [x1, a4.yc, sd * D.halfW(x1, ax(0.78).yc) * 0.95], [x0, a4.yc, sd * D.halfW(x0, ax(0.3).yc) * 0.95], [x0 + Ld * 0.05, a4.yc, sd * (a4.w + Ld * 0.04)], [x0, a4.yc, sd * (a4.w + Ld * 0.04)], [0, 1, 0], th * 0.4, c2, c2, tris); }
    if (E.includes('canopy')) { const x = D.xb - Ld * 0.04, y = onTop(D, x), r = [Math.max(1, Ld * 0.08), Math.max(0.5, Ld * 0.025), Math.max(0.5, ax((x - D.x0) / Ld).w * 0.4)]; cm.sph([x, y - r[1] * 0.3, 0], r, 18, [0.18, 0.3, 0.4, 0.9], 0.3); pm.box(x - r[0] * 0.1, y - 0.1, -r[2], x + r[0] * 0.1, y + r[1] * 0.75, r[2], SHC.dark); }
    if (E.includes('keel')) fin(D.x0 + Ld * 0.6, D.x0 + Ld * 0.25, yAt(0.45, -0.9), 0, D.x0 + Ld * 0.4, D.x0 + Ld * 0.28, yAt(0.45, -0.9) - Ld * 0.05, Math.max(0.12, Ld * 0.006), 0);
    if (E.includes('lamps')) for (let k = 0; k < 9; k++) for (const sd of [-1, 1]) { const uu = 0.15 + k * 0.08, x = D.x0 + Ld * uu, a5 = ax(uu); lm.sph([x, a5.yc, sd * (a5.w + 0.02)], Math.max(0.08, Ld * 0.003), 6, glowC(k % 2 ? c3 : [1, 1, 1, 1]), 0); }
  }
  if (sh === 'veker') { // the command tower, side hangar pods, and a spine of antennas
    const tx = D.x0 + Ld * 0.2, tw = D.at(tx).w * 0.35, ty = onTop(D, tx), th = Ld * 0.05;
    pm.box(tx - Ld * 0.06, ty - 1, -tw, tx + Ld * 0.04, ty + th, tw, c1); pm.box(tx - Ld * 0.03, ty + th, -tw * 0.75, tx + Ld * 0.045, ty + th * 1.5, tw * 0.75, c2);
    cm.box(tx + Ld * 0.045, ty + th * 1.1, -tw * 0.7, tx + Ld * 0.0455, ty + th * 1.4, tw * 0.7, [0.55, 0.62, 0.62, 0.9], false, true);
    for (const sd of [-1, 1]) { const w = D.at(D.x0 + Ld * 0.3).w; pm.box(D.x0 + Ld * 0.08, -D.at(D.x0 + Ld * 0.3).hB * 0.5, sd * w * 0.95, D.x0 + Ld * 0.5, D.at(D.x0 + Ld * 0.3).hT * 0.4, sd * (w + Ld * 0.05), shadeC(c1, 0.9)); for (let k = 0; k < 10; k++) gm.box(D.x0 + Ld * (0.1 + k * 0.04), -1, sd * (w + Ld * 0.05 + 0.02), D.x0 + Ld * (0.1 + k * 0.04) + Ld * 0.02, 1, sd * (w + Ld * 0.05 + 0.08), glowC(c3), false, true); }
    for (let k = 0; k < 5; k++) { const x = D.x0 + Ld * (0.3 + k * 0.08), y = onTop(D, x); pm.cyl(x, y, 0, 0.5, 0.3, Ld * 0.03, 6, SHC.steel); lm.sph([x, y + Ld * 0.03, 0], 0.5, 6, glowC(hex('#ff4a4a')), 0); } }
  // motherships: thousands of lit windows in decks, plating blocks, vents, gun-like turrets and antenna masts, so the size reads
  if (S.space && sh !== 'saucer') {
    const rnd = (a, b) => { const h = Math.sin(S.n * 7.1 + a * 12.9898 + b * 78.233) * 43758.5453; return h - Math.floor(h); }, deckH = 6, wl = glowC(hex('#ffe2a8')), wc = glowC(hex('#a8dcff'));
    for (let x = D.x0 + L * 0.08; x < D.x1 - L * 0.08; x += 3.2) { const sx = D.at(x); for (let y = sx.yc - sx.hB * 0.6; y < sx.yc + sx.hT * 0.7; y += deckH) { const z = D.halfW(x, y); if (z < 2) continue;
      for (const sd of [-1, 1]) { if (rnd(x, y * sd) < 0.55) continue; const zz = sd * (z + 0.05), c = rnd(y, x) < 0.8 ? wl : wc; gm.quad([x, y, zz], [x + 1.6, y, zz], [x + 1.6, y + 1.1, zz], [x, y + 1.1, zz], c, true); } } }
    for (let k = 0; k < Math.round(L * 0.9); k++) { // blocks, turrets and masts on the back of the hull
      const x = D.x0 + L * (0.06 + 0.86 * rnd(k, 1)), sx = D.at(x), z = (rnd(k, 2) - 0.5) * 1.5 * sx.w, q = Math.abs(z) / Math.max(0.1, sx.w); if (q >= 0.95) continue;
      const ty = sx.yc + sx.hT * Math.pow(1 - Math.pow(q, sx.n), 1 / sx.n) - 0.5, w = 2 + rnd(k, 3) * 16, d = 2 + rnd(k, 4) * 9 * (1 - q), h = 0.8 + rnd(k, 5) * 4;
      const cc = rnd(k, 6) < 0.15 ? hex(S.c2) : rnd(k, 6) < 0.6 ? SHC.metal : SHC.trim, kind = rnd(k, 7);
      if (kind < 0.1) { pm.cyl(x, ty, z, 0.3, 0.3, 8 + rnd(k, 8) * 16, 6, SHC.steel); lm.sph([x, ty + 8 + rnd(k, 8) * 16, z], 0.7, 6, glowC(hex('#ff4a4a')), 0); }
      else if (kind < 0.22) { pm.cyl(x, ty, z, 2.4, 2.8, 2, 12, SHC.dark); pm.box(x, ty + 1, z - 0.4, x + 8, ty + 1.8, z + 0.4, SHC.steel); }
      else { pm.box(x - w / 2, ty, z - d / 2, x + w / 2, ty + h, z + d / 2, cc); if (kind > 0.85) gm.box(x - w / 2 + 0.3, ty + h * 0.4, z - d / 2 - 0.05, x + w / 2 - 0.3, ty + h * 0.55, z - d / 2, glowC(hex(S.c3)), false, true); } }
  }
  if (S.space) megaParts(D, pm, gm, lm, cm, c1, c2, c3, tris, colBox);
  // landing legs (drawn lowered; the game slides them up into the hull while flying)
  { const pts = S.shape === 'saucer' ? [[D.R * 0.5, 0], [-D.R * 0.25, D.R * 0.43], [-D.R * 0.25, -D.R * 0.43]] : [[D.x0 + L * 0.18, 0.55], [D.x0 + L * 0.18, -0.55], [D.x0 + L * 0.72, 0.5], [D.x0 + L * 0.72, -0.5]];
    for (const [x, zz] of pts) { const z = S.shape === 'saucer' ? zz : zz * D.at(x).w, y0 = S.shape === 'saucer' ? D.bottom + 0.3 : D.at(x).yc - D.at(x).hB * 0.85, yb = D.bottom - D.legH, r = Math.max(0.15, L * 0.006);
      lg.cyl(x, yb + 0.3, z, r * 1.3, r * 1.3, y0 - yb, 8, SHC.steel); lg.cyl(x, yb + 0.25, z, r * 0.8, r * 0.8, Math.min(1, (y0 - yb) * 0.5), 8, SHC.metal);
      lg.cyl(x, yb, z, r * 3.2, r * 2.8, 0.3, 12, SHC.dark); lg.box(x - r * 2, (y0 + yb) / 2, z - r * 0.3, x + r * 2, (y0 + yb) / 2 + r, z + r * 0.3, SHC.warn); } }
  if (D.doorCut) shipDoorCut(D, [pm, gm, lm], tris);
  // nor inside the rooms (a wing root reaching in through the hull)
  if (!D.station) { const inC = q => q[0] > D.xa + 0.1 && q[0] < D.xb - 0.1 && q[1] > D.f + 0.02 && q[1] < D.f + D.h - 0.02 && Math.abs(q[2]) < D.W(q[0]) - 0.1;
    let n = 0; for (const t of tris) { let hit = false; for (let i = 0; i <= 6 && !hit; i++) for (let j = 0; j <= 6 - i; j++) { const u = i / 6, v = j / 6, k = 1 - u - v; if (inC([0, 1, 2].map(m => t[0][m] * u + t[1][m] * v + t[2][m] * k))) { hit = true; break; } } if (!hit) tris[n++] = t; } tris.length = n; }
  // nothing solid may stand inside a doorway's passage through the hull (a pod's box poking in, a wing root)
  for (const o of OPN) { const fo = o.f ?? D.f, zi = o.side * Math.max(0, Math.abs(o.z) - 0.2), zo = o.hz + o.side * 0.6, zl = Math.min(zi, zo), zh = Math.max(zi, zo);
    const inP = q => Math.abs(q[0] - o.x) < o.w - 0.05 && q[1] > fo + 0.05 && q[1] < fo + o.h - 0.05 && q[2] > zl && q[2] < zh;
    let n = 0; for (const t of tris) { let hit = false; for (let i = 0; i <= 6 && !hit; i++) for (let j = 0; j <= 6 - i; j++) { const u = i / 6, v = j / 6, k = 1 - u - v; if (inP([0, 1, 2].map(m => t[0][m] * u + t[1][m] * v + t[2][m] * k))) { hit = true; break; } } if (!hit) tris[n++] = t; } tris.length = n; }
  shipNoFlat(tris); // the saucer's middle point makes zero-size triangles, which break rolling
  return { body: mb.build(gl), parts: pm.build(gl), glass: cm.build(gl), glow: gm.build(gl), lights: lm.build(gl), legs: lg.build(gl), ramp: shipRampMesh(gl, D, S), tris, D };
}
// what sits on top of and under each saucer
function saucerParts(D, pm, gm, lm, cm, c1, c2, c3) {
  const R = D.R, t = D.top, b = D.bottom, id = D.id, L = D.L, red = glowC(hex('#ff4a4a')), g3 = glowC(c3);
  if (id === 'bubble') { cm.sph([0, t * 0.62, 0], [R * 0.5, t * 0.42, R * 0.5], 24, [0.55, 0.75, 0.9, 0.35], 0.3); pm.tor([0, t * 0.22, 0], R * 0.7, R * 0.03, 40, 6, c2); for (let k = 0; k < 3; k++) { const a = k * 2.094; pm.caps([Math.cos(a) * R * 0.3, b, Math.sin(a) * R * 0.3], [Math.cos(a) * R * 0.38, b - R * 0.08, Math.sin(a) * R * 0.38], R * 0.03, R * 0.04, 8, SHC.steel); } }
  else if (id === 'nova') { for (let k = 0; k < 3; k++) { const a = k * 2.094 + 1.05, x = Math.cos(a) * R * 1.12, z = Math.sin(a) * R * 1.12; pm.caps([Math.cos(a) * R * 0.85, 0, Math.sin(a) * R * 0.85], [x, 0, z], R * 0.04, R * 0.04, 8, SHC.metal); pm.sph([x, 0, z], [R * 0.14, R * 0.09, R * 0.14], 16, (px, py) => py > 0 ? c2 : c1, 0.2); gm.cyl(x, -R * 0.1, z, R * 0.06, R * 0.06, 0.05, 12, g3, false); }
    pm.tor([0, t * 0.9, 0], R * 0.12, R * 0.025, 24, 6, c2); pm.tor([0, b * 0.9, 0], R * 0.18, R * 0.03, 24, 6, c2); gm.cyl(0, b - 0.05, 0, R * 0.12, R * 0.12, 0.06, 20, g3, false); }
  else if (id === 'lantern') { pm.cyl(0, t - 0.1, 0, R * 0.18, R * 0.12, R * 0.2, 6, c2); cm.cyl(0, t + R * 0.1, 0, R * 0.16, R * 0.16, R * 0.1, 6, [1, 0.8, 0.4, 0.6], false); pm.cyl(0, t + R * 0.2, 0, R * 0.2, 0.05, R * 0.12, 6, c2);
    pm.cyl(0, b - R * 0.12, 0, R * 0.02, R * 0.02, R * 0.12, 6, SHC.steel); gm.sph([0, b - R * 0.2, 0], R * 0.1, 16, glowC(hex('#ffc860')), 0); for (let k = 0; k < 8; k++) { const a = k * 0.785; lm.sph([Math.cos(a) * R * 0.86, b * 0.2, Math.sin(a) * R * 0.86], L * 0.008, 8, glowC(hex('#ffc860')), 0); } }
  else if (id === 'nebula') { pm.tor([0, t * 0.15, 0], R * 1.1, R * 0.035, 64, 8, (a) => Math.cos(a * 12) > 0.9 ? g3 : c2); for (let k = 0; k < 6; k++) { const a = k * 1.047; pm.caps([Math.cos(a) * R * 0.95, t * 0.1, Math.sin(a) * R * 0.95], [Math.cos(a) * R * 1.1, t * 0.15, Math.sin(a) * R * 1.1], R * 0.015, R * 0.015, 6, SHC.metal); }
    for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.4; pm.caps([Math.cos(a) * R * 0.2, t * 0.95, Math.sin(a) * R * 0.2], [Math.cos(a) * R * 0.25, t + R * 0.25, Math.sin(a) * R * 0.25], R * 0.015, R * 0.004, 6, SHC.steel); lm.sph([Math.cos(a) * R * 0.25, t + R * 0.25, Math.sin(a) * R * 0.25], R * 0.012, 6, glowC(c3), 0); } }
  else if (id === 'halcyon') { // a tall spire with rings, a lower hanging tower, and lit tiers
    pm.cyl(0, t - 2, 0, R * 0.12, R * 0.05, R * 0.5, 16, c1); for (let k = 1; k <= 3; k++) pm.tor([0, t + R * 0.12 * k, 0], R * (0.2 - k * 0.04), R * 0.012, 40, 6, c2); pm.cyl(0, t + R * 0.5, 0, R * 0.01, 0.2, R * 0.2, 6, SHC.steel); lm.sph([0, t + R * 0.7, 0], R * 0.012, 8, red, 0);
    pm.cyl(0, b - R * 0.3, 0, R * 0.06, R * 0.15, R * 0.3, 16, c2); pm.sph([0, b - R * 0.3, 0], R * 0.06, 12, c2); pm.tor([0, b * 0.6, 0], R * 1.06, R * 0.02, 96, 6, c2);
    for (let k = 0; k < 8; k++) { const a = k * 0.785; pm.caps([Math.cos(a) * R * 0.98, b * 0.6, Math.sin(a) * R * 0.98], [Math.cos(a) * R * 1.06, b * 0.6, Math.sin(a) * R * 1.06], R * 0.008, R * 0.008, 6, SHC.metal); }
    for (let k = 0; k < 160; k++) { const a = k / 160 * 6.283, r = R * 0.83; gm.quad([Math.cos(a) * r, t * 0.19, Math.sin(a) * r], [Math.cos(a + 0.02) * r, t * 0.19, Math.sin(a + 0.02) * r], [Math.cos(a + 0.02) * r, t * 0.21, Math.sin(a + 0.02) * r], [Math.cos(a) * r, t * 0.21, Math.sin(a) * r], k % 3 ? glowC(hex('#ffe2a8')) : glowC(c3), true); } }
  else { pm.cyl(0, t - 0.1, 0, R * 0.08, R * 0.05, L * 0.04, 12, SHC.steel); pm.sph([0, t + L * 0.04, 0], L * 0.012, 8, red, 0); }
}
// each mothership's own big structures, so none of them is just a lit cigar
function megaParts(D, pm, gm, lm, cm, c1, c2, c3, tris, colBox) {
  const L = D.L, id = D.id, ax = u => D.at(D.x0 + L * u), X = u => D.x0 + L * u, top = u => { const a = ax(u); return a.yc + a.hT; }, red = glowC(hex('#ff4a4a')), g3 = glowC(c3), win = glowC(hex('#ffe2a8'));
  const air = D.openings ? D.openings[0].x : 1e9, clearX = x => Math.abs(x - air) > 22; // keep the airlocks free
  const ringX = (x, R, r, col) => { pm.push([x, ax((x - D.x0) / L).yc, 0], M4.rotZ(Math.PI / 2)); pm.tor([0, 0, 0], R, r, 96, 12, col); pm.pop(); };
  if (id === 'ark') { // three wide habitat rings on spokes, glass domes along the top
    for (const u of [0.32, 0.44, 0.56]) { const x = X(u); if (!clearX(x)) continue; const a = ax(u), R = Math.max(a.w, a.hT) * 1.7; ringX(x, R, L * 0.012, (p, q) => Math.cos(p * 24) > 0.85 ? win : Math.sin(q) > 0 ? c1 : c2);
      for (let k = 0; k < 6; k++) { const g = k * 1.047; pm.caps([x, a.yc + Math.sin(g) * a.hT * 0.8, Math.cos(g) * a.w * 0.8], [x, a.yc + Math.sin(g) * R, Math.cos(g) * R], L * 0.004, L * 0.004, 8, SHC.metal); } }
    for (const u of [0.24, 0.66, 0.74]) { const x = X(u), y = top(u); cm.sph([x, y - 2, 0], [L * 0.035, L * 0.025, L * 0.035], 20, [0.5, 0.85, 0.6, 0.45], 0.3); gm.sph([x, y, 0], L * 0.012, 10, glowC(hex('#7aff8a')), 0); } }
  else if (id === 'bastion') { // a stepped city of towers on top, hangar mouths along both sides
    for (let k = 0; k < 26; k++) { const u = 0.12 + (k % 13) * 0.055, x = X(u), a = ax(u), z = (k < 13 ? -1 : 1) * a.w * (0.15 + ((k * 7) % 5) * 0.1), h = L * (0.02 + ((k * 5) % 7) * 0.012), w = L * 0.02, y = top(u) - 2;
      pm.box(x - w, y, z - w, x + w, y + h, z + w, k % 4 ? c1 : c2); pm.box(x - w * 0.6, y + h, z - w * 0.6, x + w * 0.6, y + h * 1.3, z + w * 0.6, SHC.trim);
      for (let f = 1; f < 8; f++) gm.box(x - w - 0.05, y + h * f / 8, z - w * 0.8, x + w + 0.05, y + h * f / 8 + 1.2, z + w * 0.8, win, false, true); }
    for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) { const x = X(0.2 + k * 0.16); if (!clearX(x)) continue; const a = ax(0.2 + k * 0.16), z = sd * (a.w + 0.3); gm.box(x - L * 0.04, a.yc - a.hB * 0.5, Math.min(z, z + sd * 0.2), x + L * 0.04, a.yc + a.hT * 0.2, Math.max(z, z + sd * 0.2), glowC(hex('#ffcf7a')), false, true); } }
  else if (id === 'colossus') { // twin prongs reaching past the nose and a tall tiered bridge at the back
    for (const sd of [-1, 1]) { const a = ax(0.6), z = sd * a.w * 0.55, r = L * 0.03; pm.caps([X(0.55), a.yc, z], [X(1.12), a.yc - a.hB * 0.2, z * 0.8], r, r * 0.25, 16, c1); colBox(X(0.55), a.yc - r, Math.min(z, z * 0.8) - r, X(1.12), a.yc + r, Math.max(z, z * 0.8) + r); gm.caps([X(0.6), a.yc + r * 0.9, z], [X(1.05), a.yc + r * 0.3, z * 0.8], L * 0.002, L * 0.002, 6, g3); }
    const x = X(0.16), y = top(0.16) - 2; for (let k = 0; k < 4; k++) { const w = L * (0.07 - k * 0.012), h = L * 0.018; pm.box(x - w * 0.7, y + k * h, -w, x + w * 0.5, y + (k + 1) * h, w, k % 2 ? c2 : c1); gm.box(x + w * 0.5, y + k * h + h * 0.4, -w * 0.9, x + w * 0.5 + 0.1, y + k * h + h * 0.6, w * 0.9, win, false, true); } }
  else if (id === 'eclipse') { // a huge dark disc behind, with a burning ring at its edge
    const x = X(0.3), a = ax(0.3), R = Math.max(a.w, a.hT) * 2.6; pm.push([x, a.yc, 0], M4.rotZ(Math.PI / 2)); pm.cyl(0, -L * 0.006, 0, R, R, L * 0.012, 72, SHC.black); pm.pop(); ringX(x, R, L * 0.008, () => glowC(hex('#ffcf5a')));
    for (let k = 0; k < 4; k++) { const g = k * 1.571 + 0.785; pm.caps([x + L * 0.01, a.yc + Math.sin(g) * a.hT, Math.cos(g) * a.w], [x + L * 0.01, a.yc + Math.sin(g) * R, Math.cos(g) * R], L * 0.006, L * 0.006, 8, c2); } }
  else if (id === 'hive') { // honeycomb pods packed over the back
    for (let k = 0; k < 60; k++) { const u = 0.15 + (k % 12) * 0.05, a = ax(u), row = Math.floor(k / 12) - 2, z = row * L * 0.035 + (k % 2) * L * 0.017, q = Math.abs(z) / a.w; if (q > 0.85) continue; const x = X(u) + (row % 2) * L * 0.025, y = a.yc + a.hT * Math.pow(1 - Math.pow(q, a.n), 1 / a.n) - 3, r = L * 0.02, h = L * (0.01 + (k * 7 % 5) * 0.005);
      pm.cyl(x, y, z, r, r, h, 6, k % 5 ? c1 : c2); gm.cyl(x, y + h, z, r * 0.6, r * 0.6, 0.3, 6, k % 3 ? glowC(hex('#ffd24a')) : glowC(hex('#ffb030')), false); } }
  else if (id === 'starwhale') { // tail flukes, side fins, a glowing belly and eyes
    const a = ax(0.04), y = a.yc; for (const sd of [-1, 1]) { shipWing(pm, [X(0.08), y, 0], [X(-0.02), y, 0], [X(-0.06), y + L * 0.02, sd * L * 0.18], [X(-0.12), y + L * 0.03, sd * L * 0.2], [0, 1, 0], L * 0.006, c1, c2, tris);
      const b = ax(0.6); shipWing(pm, [X(0.64), b.yc - b.hB * 0.5, sd * b.w * 0.8], [X(0.52), b.yc - b.hB * 0.5, sd * b.w * 0.8], [X(0.5), b.yc - b.hB * 1.2, sd * (b.w + L * 0.12)], [X(0.44), b.yc - b.hB * 1.2, sd * (b.w + L * 0.12)], [0, 1, 0], L * 0.005, c1, c2, tris);
      const e = ax(0.86); gm.sph([X(0.86), e.yc + e.hT * 0.2, sd * e.w * 0.92], L * 0.008, 12, g3, 0); }
    for (let k = 0; k < 40; k++) { const u = 0.15 + k * 0.018, b = ax(u); gm.box(X(u), b.yc - b.hB - 0.1, -L * 0.006, X(u) + L * 0.01, b.yc - b.hB + 0.3, L * 0.006, g3, false, true); } }
  else if (id === 'monolith') { // violet seams down the slab and shards floating round it
    for (let k = 0; k < 9; k++) { const u = 0.1 + k * 0.095, a = ax(u); for (const sd of [-1, 1]) gm.box(X(u), a.yc - a.hB * 0.9, Math.min(sd * a.w, sd * (a.w + 0.3)), X(u) + L * 0.004, a.yc + a.hT * 0.9, Math.max(sd * a.w, sd * (a.w + 0.3)), g3, false, true); gm.box(X(u), top(u) - 0.2, -a.w * 0.9, X(u) + L * 0.004, top(u) + 0.2, a.w * 0.9, g3, false, true); }
    for (let k = 0; k < 14; k++) { const g = k * 0.449, u = 0.1 + (k * 0.37 % 1) * 0.8, a = ax(u), r = Math.max(a.w, a.hT) * (1.6 + (k % 3) * 0.3), y = a.yc + Math.sin(g) * r, z = Math.cos(g) * r, s = L * (0.015 + (k % 4) * 0.006);
      pm.sph([X(u), y, z], [s * 0.6, s * 1.6, s * 0.6], 4, SHC.black, 0); gm.sph([X(u), y, z], [s * 0.2, s * 1.65, s * 0.2], 4, g3, 0); } }
  else if (id === 'seraph') { // tall swept sails above and below and a halo over the middle
    for (const sd of [-1, 1]) { const a = ax(0.4), y0 = a.yc + sd * (sd > 0 ? a.hT : a.hB) * 0.8; shipWing(pm, [X(0.6), y0, 0], [X(0.25), y0, 0], [X(0.3), y0 + sd * L * 0.16, 0], [X(0.18), y0 + sd * L * 0.16, 0], [0, 0, 1], L * 0.004, c1, c2, tris); }
    const a = ax(0.5); pm.push([X(0.5), a.yc + a.hT + L * 0.06, 0]); pm.tor([0, 0, 0], L * 0.08, L * 0.006, 64, 8, () => glowC(hex('#fff2d0'))); pm.pop(); }
  else if (id === 'gyre') { // the spindle wrapped in a spiral of habitat decks, a docking ring at the front and a fan of vanes at the back
    const turns = 3.5, u0 = 0.16, u1 = 0.78, N = 140; let prev = null;
    for (let k = 0; k <= N; k++) { const t = k / N, u = u0 + (u1 - u0) * t, x = X(u), a = ax(u), g = t * turns * 6.283, R = Math.max(a.w, a.hT) * 1.55, y = a.yc + Math.sin(g) * R, z = Math.cos(g) * R, p = [x, y, z];
      if (prev && clearX(x)) { const w = L * 0.016; pm.caps(prev, p, w, w, 10, k % 6 < 3 ? c1 : c2); }
      if (k % 4 === 0) { pm.caps([x, a.yc + Math.sin(g) * a.hT * 0.8, Math.cos(g) * a.w * 0.8], p, L * 0.003, L * 0.003, 6, SHC.metal); for (let j = 0; j < 3; j++) lm.sph([x + (j - 1) * L * 0.004, y * 1.0 + Math.sin(g) * L * 0.017, z + Math.cos(g) * L * 0.017], L * 0.0018, 6, j % 2 ? win : g3, 0); }
      prev = p; }
    const xf = X(0.86), af = ax(0.86), Rf = Math.max(af.w, af.hT) * 1.5; ringX(xf, Rf, L * 0.01, (p, q) => Math.cos(p * 16) > 0.8 ? g3 : c2); for (let k = 0; k < 4; k++) { const g = k * 1.571; pm.caps([xf, af.yc + Math.sin(g) * af.hT * 0.8, Math.cos(g) * af.w * 0.8], [xf, af.yc + Math.sin(g) * Rf, Math.cos(g) * Rf], L * 0.004, L * 0.004, 8, SHC.metal); }
    for (let k = 0; k < 8; k++) { const g = k * 0.785, a = ax(0.05), r0 = Math.max(a.w, a.hT) * 0.9, r1 = r0 + L * 0.07; shipWing(pm, [X(0.1), a.yc + Math.sin(g) * r0, Math.cos(g) * r0], [X(0.01), a.yc + Math.sin(g) * r0, Math.cos(g) * r0], [X(0.02), a.yc + Math.sin(g) * r1, Math.cos(g) * r1], [X(-0.03), a.yc + Math.sin(g) * r1, Math.cos(g) * r1], [0, Math.cos(g), -Math.sin(g)], L * 0.003, c1, c2, tris); }
    pm.caps([X(0.98), ax(0.98).yc, 0], [X(1.08), ax(0.98).yc, 0], L * 0.004, L * 0.001, 8, SHC.steel); lm.sph([X(1.08), ax(0.98).yc, 0], L * 0.003, 8, red, 0); }
}
// the ramp door: hinge at the bottom of the doorway, built lying flat outward (-z); the game turns it up (closed) or down (open)
function shipRampMesh(gl, D, S) {
  const mb = new MeshBuilder(), w = D.door.w + 0.18, Lr = D.ramp, c1 = hex(S.c1);
  mb.box(-w, -0.16, -Lr, w, 0, 0, mixC(c1, SHC.metal, 0.4));
  mb.box(-w, 0, -Lr, w, 0.02, 0, hex('#5a5e66'), true, true);
  for (let k = 1; k < 10; k++) mb.box(-w * 0.9, 0.02, -Lr * k / 10 - 0.05, w * 0.9, 0.06, -Lr * k / 10 + 0.05, SHC.dark, true, true);
  for (const s of [-1, 1]) { mb.box(s * w - 0.06, 0, -Lr, s * w + 0.06, 0.18, 0, SHC.warn); mb.box(s * w - 0.03, 0.18, -Lr, s * w + 0.03, 0.24, 0, glowC(hex(S.c3)), false, true); }
  mb.box(-w, -0.3, -0.2, w, 0, 0, SHC.dark);
  return mb.build(gl);
}
// the extending part of the ramp for tall ships (slides out of the main ramp)
function shipRampExt(gl, D, S, len) {
  const mb = new MeshBuilder(), w = D.door.w + 0.05; mb.box(-w, -0.12, -len, w, -0.02, 0, hex('#5a5e66'));
  for (let k = 1; k < Math.max(2, len); k++) mb.box(-w * 0.9, -0.02, -k - 0.05, w * 0.9, 0.02, -k + 0.05, SHC.dark, true, true);
  return mb.build(gl);
}

// ---------- the inside ----------
// furniture you can put in your ship: each has a size for bumping into (half sizes x, z and height) and how it's built
const DECOR = {
  sofa: { name: 'Sofa', b: [1.5, 0.55, 1], f(m, C) { const a = C('#4e5e90'), b = shadeC(a, 0.85); m.rbox(-1.45, 0.15, -0.5, 1.45, 0.48, 0.5, a); m.rbox(-1.45, 0.42, 0.18, 1.45, 1.05, 0.52, b); for (const s of [-1, 1]) m.rbox(s * 1.52 - 0.12, 0.15, -0.5, s * 1.52 + 0.12, 0.72, 0.52, b); for (const s of [-1, 1]) m.rbox(s * 0.7 - 0.66, 0.46, -0.44, s * 0.7 + 0.66, 0.6, 0.18, shadeC(a, 1.08)); for (const [x, z] of [[-1.3, -0.4], [1.3, -0.4], [-1.3, 0.4], [1.3, 0.4]]) m.cyl(x, 0, z, 0.05, 0.04, 0.15, 6, SHC.dark); m.rbox(0.9, 0.6, -0.1, 1.3, 0.95, 0.2, C('#e8c060')); } },
  bed: { name: 'Bed', b: [1.05, 1.7, 0.9], f(m, C) { m.box(-1.05, 0, -1.7, 1.05, 0.4, 1.7, C('#6a5040')); m.rbox(-1, 0.4, -1.65, 1, 0.62, 1.65, C('#eceef2')); m.rbox(-0.85, 0.62, 1.05, -0.05, 0.82, 1.55, C('#ffffff')); m.rbox(0.05, 0.62, 1.05, 0.85, 0.82, 1.55, C('#ffffff')); m.rbox(-1.02, 0.6, -1.62, 1.02, 0.7, 0.55, C('#4a78b8')); m.box(-1.05, 0, 1.65, 1.05, 1.25, 1.8, C('#5a4232')); } },
  table: { name: 'Table', b: [0.9, 0.6, 0.9], f(m, C) { m.cyl(0, 0.78, 0, 0.9, 0.9, 0.06, 20, C('#d8dce2')); m.cyl(0, 0.84, 0, 0.82, 0.82, 0.005, 20, C('#9aa4b0')); m.cyl(0, 0, 0, 0.08, 0.08, 0.78, 8, SHC.steel); m.cyl(0, 0, 0, 0.45, 0.4, 0.06, 14, SHC.dark); } },
  chair: { name: 'Chair', b: [0.35, 0.35, 1], f(m, C) { const a = C('#c8503a'); m.rbox(-0.32, 0.42, -0.32, 0.32, 0.54, 0.32, a); m.push([0, 0.54, 0.3], M4.rotX(-0.12)); m.rbox(-0.3, 0, -0.06, 0.3, 0.62, 0.04, a); m.pop(); m.cyl(0, 0, 0, 0.05, 0.05, 0.42, 6, SHC.steel); for (let k = 0; k < 5; k++) { const q = k / 5 * 6.2832; m.box(Math.cos(q) * 0.3 - 0.03, 0, Math.sin(q) * 0.3 - 0.03, Math.cos(q) * 0.3 + 0.03, 0.04, Math.sin(q) * 0.3 + 0.03, SHC.dark); m.box(-0.03 + Math.cos(q) * 0.15, 0.02, -0.03 + Math.sin(q) * 0.15, 0.03 + Math.cos(q) * 0.15, 0.05, 0.03 + Math.sin(q) * 0.15, SHC.dark); } } },
  plant: { name: 'Plant', b: [0.35, 0.35, 1.3], f(m, C) { m.lathe([[0.22, 0], [0.32, 0.05], [0.36, 0.5], [0.3, 0.52], [0, 0.5]], 14, C('#e8ecf0'), 0); for (let k = 0; k < 9; k++) { const a = k * 2.4, l = 0.5 + (k % 3) * 0.2; MB.tube(m, [[0, 0.45, 0], [Math.cos(a) * 0.15, 0.8 + l * 0.3, Math.sin(a) * 0.15], [Math.cos(a) * 0.35 * l * 1.6, 0.75 + l * 0.6, Math.sin(a) * 0.35 * l * 1.6]], 0.05, 4, C(k % 2 ? '#3e8a3a' : '#56a84a')); m.sph([Math.cos(a) * 0.35 * l * 1.6, 0.75 + l * 0.6, Math.sin(a) * 0.35 * l * 1.6], [0.16, 0.05, 0.1], 6, C(k % 2 ? '#3e8a3a' : '#56a84a'), 0); } } },
  lamp: { name: 'Lamp', b: [0.25, 0.25, 1.7], light: [1, 0.85, 0.6], f(m, C) { m.cyl(0, 0, 0, 0.28, 0.3, 0.05, 14, SHC.dark); m.cyl(0, 0.05, 0, 0.025, 0.025, 1.45, 6, SHC.steel); m.lathe([[0.12, 1.4], [0.3, 1.5], [0.34, 1.72], [0.12, 1.72]], 16, glowC(C('#ffe0a0')), 0); } },
  rug: { name: 'Rug', b: [1.4, 1, 0], f(m, C) { m.box(-1.4, 0.005, -1, 1.4, 0.03, 1, C('#8a3a4a'), false, true); m.box(-1.25, 0.03, -0.85, 1.25, 0.035, 0.85, C('#c8a060'), false, true); m.box(-1.05, 0.035, -0.65, 1.05, 0.04, 0.65, C('#3a4a7a'), false, true); for (let k = -3; k <= 3; k++) m.box(k * 0.3 - 0.05, 0.04, -0.4, k * 0.3 + 0.05, 0.045, 0.4, C('#e8d0a0'), false, true); } },
  screen: { name: 'Big screen', b: [1.3, 0.2, 2.3], f(m, C) { m.box(-1.3, 0.85, -0.08, 1.3, 2.35, 0.08, SHC.black); m.box(-1.22, 0.92, -0.09, 1.22, 2.28, -0.085, glowC(C('#3a6ab0')), false, true); m.box(-1, 1.1, -0.095, 0.2, 1.9, -0.09, glowC(C('#7ad8ff')), false, true); m.box(0.35, 1.5, -0.095, 1.05, 2.1, -0.09, glowC(C('#ffd27a')), false, true); m.cyl(0, 0, 0, 0.35, 0.4, 0.05, 12, SHC.dark); m.box(-0.06, 0, -0.06, 0.06, 0.9, 0.06, SHC.steel); } },
  crate: { name: 'Crate', b: [0.55, 0.55, 1.1], f(m, C) { const a = C('#9a7250'); m.box(-0.55, 0, -0.55, 0.55, 1.1, 0.55, a); for (const y of [0.05, 1.0]) m.box(-0.57, y, -0.57, 0.57, y + 0.08, 0.57, shadeC(a, 0.7)); for (const s of [-1, 1]) m.box(-0.57, 0, s * 0.57 - 0.02, 0.57, 1.1, s * 0.57 + 0.02, shadeC(a, 0.85), true, true); m.box(-0.3, 0.45, -0.58, 0.3, 0.65, -0.57, SHC.warn, true, true); } },
  tank: { name: 'Fish tank', b: [0.85, 0.4, 1.5], light: [0.4, 0.8, 1], f(m, C) { m.box(-0.85, 0, -0.38, 0.85, 0.55, 0.38, SHC.dark); m.box(-0.82, 0.55, -0.35, 0.82, 1.45, 0.35, [0.45, 0.75, 0.95, 0.28]); m.box(-0.85, 1.45, -0.38, 0.85, 1.52, 0.38, SHC.dark); m.box(-0.8, 0.56, -0.33, 0.8, 0.66, 0.33, C('#d8c48f')); for (let k = 0; k < 4; k++) m.sph([-0.5 + k * 0.33, 0.85 + (k % 2) * 0.25, (k % 3 - 1) * 0.12], [0.1, 0.06, 0.035], 6, glowC(C(['#ffb04a', '#ff6a8a', '#ffe14a', '#5ad8ff'][k])), 0); for (let k = 0; k < 5; k++) MB.tube(m, [[-0.6 + k * 0.3, 0.6, 0.1], [-0.55 + k * 0.3, 0.9, 0.12], [-0.6 + k * 0.3, 1.2, 0.1]], 0.025, 4, C('#3aa84a')); } },
  shelf: { name: 'Shelf', b: [0.9, 0.25, 1.9], f(m, C) { const w = C('#7a5a42'); m.box(-0.9, 0, -0.25, -0.84, 1.9, 0.25, w); m.box(0.84, 0, -0.25, 0.9, 1.9, 0.25, w); m.box(-0.9, 0, 0.2, 0.9, 1.9, 0.25, shadeC(w, 0.8)); for (let k = 0; k < 4; k++) { m.box(-0.84, 0.05 + k * 0.6, -0.25, 0.84, 0.1 + k * 0.6, 0.2, w); if (k < 3) for (let q = 0; q < 7; q++) { const h = 0.32 + ((q * 7 + k * 3) % 5) * 0.04; m.box(-0.78 + q * 0.22, 0.1 + k * 0.6, -0.15, -0.62 + q * 0.22, 0.1 + k * 0.6 + h, 0.15, C(['#c83a3a', '#3a7ac8', '#e8c040', '#3aa84a', '#8a4ac8', '#e8e0d0', '#2a2a2a'][(q + k * 2) % 7])); } } } },
  globe: { name: 'Planet globe', b: [0.35, 0.35, 1.5], f(m, C) { m.cyl(0, 0, 0, 0.32, 0.36, 0.08, 14, C('#a8803a')); m.cyl(0, 0.08, 0, 0.04, 0.04, 0.85, 6, C('#c8a050')); m.push([0, 1.15, 0], M4.rotZ(0.4)); m.tor([0, 0, 0], 0.4, 0.02, 24, 6, C('#c8a050')); m.pop(); m.sph([0, 1.15, 0], 0.34, 18, (x, y, z) => { const e = Math.sin(x * 7 + z * 3) * Math.cos(y * 6 - x * 2); return e > 0.2 ? C(y > 0.75 || y < -0.75 ? '#f0f4f8' : '#4a8a3a') : C('#2a5aa8'); }, 0); } },
  arcade: { name: 'Arcade machine', b: [0.45, 0.45, 1.9], light: [0.6, 0.4, 1], f(m, C) { const a = C('#3a2a6a'); m.box(-0.45, 0, -0.4, 0.45, 1.9, 0.4, a); m.push([0, 1.05, -0.4], M4.rotX(0.35)); m.box(-0.36, 0, -0.02, 0.36, 0.5, 0.02, glowC(C('#5ad8ff')), false, true); m.pop(); m.box(-0.42, 0.88, -0.62, 0.42, 0.98, -0.3, SHC.black); m.cyl(-0.15, 0.98, -0.48, 0.03, 0.03, 0.12, 6, SHC.steel); m.sph([-0.15, 1.12, -0.48], 0.05, 6, C('#e83a3a'), 0); for (let k = 0; k < 3; k++) m.sph([0.08 + k * 0.1, 1.0, -0.46], 0.03, 6, glowC(C(['#ffe14a', '#5aff8a', '#ff5a8a'][k])), 0); m.box(-0.4, 1.65, -0.42, 0.4, 1.85, -0.39, glowC(C('#ff7ad9')), false, true); } },
  poster: { name: 'Poster', b: [0.6, 0.05, 2.2], f(m, C) { m.box(-0.62, 1.15, -0.03, 0.62, 2.25, 0.03, SHC.black); m.box(-0.56, 1.2, -0.04, 0.56, 2.2, -0.035, C('#1e2a5a'), false, true); m.sph([-0.1, 1.85, -0.045], [0.24, 0.24, 0.005], 14, C('#e8a050'), 0); m.sph([0.25, 1.55, -0.045], [0.1, 0.1, 0.005], 10, C('#c8d8ff'), 0); m.box(-0.45, 1.27, -0.046, 0.45, 1.36, -0.043, C('#ffffff'), false, true); } },
  trophy: { name: 'Trophy', b: [0.3, 0.3, 1.1], f(m, C) { m.box(-0.3, 0, -0.3, 0.3, 0.85, 0.3, C('#2a2a32')); m.box(-0.22, 0.85, -0.22, 0.22, 0.95, 0.22, C('#4a3a2a')); m.cyl(0, 0.95, 0, 0.05, 0.05, 0.12, 6, C('#ffd24a')); m.lathe([[0.04, 1.07], [0.18, 1.12], [0.22, 1.3], [0.2, 1.4], [0, 1.38]], 14, C('#ffd24a'), 0); for (const s of [-1, 1]) m.tor([s * 0.2, 1.26, 0], 0.06, 0.015, 10, 5, C('#ffd24a')); } },
  plantbig: { name: 'Tall palm', b: [0.45, 0.45, 3], f(m, C) { m.lathe([[0.32, 0], [0.45, 0.06], [0.48, 0.55], [0.4, 0.58], [0, 0.56]], 16, C('#eceef2'), 0); for (let k = 0; k < 8; k++) m.cyl(Math.sin(k * 0.5) * 0.03, 0.55 + k * 0.27, 0, 0.09 - k * 0.004, 0.085 - k * 0.004, 0.27, 7, shadeC(C('#8a6a4a'), 0.9 + (k % 2) * 0.12)); for (let k = 0; k < 8; k++) { const a = k * 0.785; MB.tube(m, [[0, 2.7, 0], [Math.cos(a) * 0.6, 3.0, Math.sin(a) * 0.6], [Math.cos(a) * 1.2, 2.6, Math.sin(a) * 1.2], [Math.cos(a) * 1.45, 2.25, Math.sin(a) * 1.45]], 0.07, 4, C(k % 2 ? '#3a8a3a' : '#4aa040')); } } },
  bench: { name: 'Bench', b: [1, 0.35, 0.6], f(m, C) { m.rbox(-1, 0.42, -0.32, 1, 0.52, 0.32, C('#a87a50')); for (const s of [-1, 1]) m.box(s * 0.85 - 0.05, 0, -0.28, s * 0.85 + 0.05, 0.42, 0.28, SHC.dark); } },
  fridge: { name: 'Fridge', b: [0.45, 0.4, 1.9], f(m, C) { m.rbox(-0.45, 0, -0.4, 0.45, 1.9, 0.4, C('#e8ecf0')); m.box(-0.46, 1.2, -0.41, 0.46, 1.22, 0.41, SHC.trim, true, true); m.box(0.3, 0.5, -0.43, 0.36, 1.1, -0.4, SHC.steel); m.box(0.3, 1.35, -0.43, 0.36, 1.75, -0.4, SHC.steel); } },
};
const DECOR_SOLID = k => DECOR[k] && DECOR[k].b && DECOR[k].b[2] > 0.1;
const cabinDecor = id => { try { const all = JSON.parse(localStorage.getItem('nautic.cabin2') || '{}'); return Array.isArray(all[id]) ? all[id].filter(d => Array.isArray(d) && DECOR[d[0]]) : []; } catch (e) { return []; } };
const saveCabinDecor = (id, list) => { try { const all = JSON.parse(localStorage.getItem('nautic.cabin2') || '{}'); all[id] = list.slice(0, 120); localStorage.setItem('nautic.cabin2', JSON.stringify(all)); } catch (e) {} };

// one seat; turned so you face +x (the front)
function shipSeatModel(m, x, y, z, col, big) {
  const k = big ? 1.15 : 1, a = col, b = shadeC(col, 0.8);
  m.cyl(x, y, z, 0.35 * k, 0.42 * k, 0.08, 14, SHC.dark); m.cyl(x, y + 0.08, z, 0.1, 0.1, 0.32, 8, SHC.steel);
  m.rbox(x - 0.36 * k, y + 0.4, z - 0.36 * k, x + 0.36 * k, y + 0.56, z + 0.36 * k, a);
  m.push([x - 0.36 * k, y + 0.5, z], M4.rotZ(0.16)); m.rbox(-0.12, 0, -0.36 * k, 0.04, 0.95 * k, 0.36 * k, b); m.rbox(-0.13, 0.98 * k, -0.2, 0.05, 1.22 * k, 0.2, a); m.pop();
  for (const s of [-1, 1]) { m.rbox(x - 0.3, y + 0.7, z + s * 0.4 * k - 0.07, x + 0.28, y + 0.8, z + s * 0.4 * k + 0.07, SHC.dark); m.box(x - 0.1, y + 0.56, z + s * 0.4 * k - 0.04, x - 0.04, y + 0.7, z + s * 0.4 * k + 0.04, SHC.steel); }
}
// a desk of controls with screens
function shipConsole(m, g, x0, x1, y, z0, z1, c3, rows) {
  m.box(x0, y, z0, x1, y + 0.75, z1, SHC.trim); m.push([x0, y + 0.75, (z0 + z1) / 2], M4.rotZ(0.38)); m.box(0, 0, z0 - (z0 + z1) / 2, x1 - x0 + 0.15, 0.1, z1 - (z0 + z1) / 2, SHC.dark);
  const n = Math.max(1, Math.round((z1 - z0) / 0.7));
  for (let k = 0; k < n; k++) { const za = z0 - (z0 + z1) / 2 + (z1 - z0) * (k + 0.12) / n, zb = z0 - (z0 + z1) / 2 + (z1 - z0) * (k + 0.88) / n; g.push([x0, y + 0.75, (z0 + z1) / 2], M4.rotZ(0.38)); g.box(0.12, 0.1, za, (x1 - x0) * 0.75, 0.115, zb, glowC([[0.3, 0.75, 1], [0.35, 1, 0.65], [1, 0.75, 0.3], [0.85, 0.5, 1]][(k + rows) % 4]), false, true);
    for (let q = 0; q < 4; q++) g.box((x1 - x0) * 0.8, 0.1, za + (zb - za) * q / 4, (x1 - x0) * 0.8 + 0.06, 0.13, za + (zb - za) * q / 4 + 0.05, glowC([[1, 0.3, 0.3], [0.3, 1, 0.4], [1, 0.85, 0.3]][(q + k) % 3]), false, true); g.pop(); }
  m.pop();
}
// builds the inside of a ship: walls, floor, rooms and furniture. Returns meshes and collision triangles (local)
function shipInterior(gl, id) {
  if (shipDesign(id).station) return shipStation(gl, id);
  const D = shipDesign(id), S = D.S, f = D.f, H = D.h, c1 = hex(S.c1), c2 = hex(S.c2), c3 = hex(S.c3);
  const fm = new MeshBuilder(), wm = new MeshBuilder(), dm = new MeshBuilder(), gm = new MeshBuilder(), col = new MeshBuilder().collect();
  for (const m of [fm, wm, dm, gm]) m.lowpoly = false;
  const wallC = mixC(hex('#dfe3e8'), c1, 0.12), ribC = mixC(hex('#9aa0a8'), c1, 0.15), floorC = hex('#6a6e76'), ceilC = hex('#e8eaee');
  const X = D.ws.map(w => w[0]), door = D.door, inWin = (x, sd) => D.windows.find(w => w.sd === sd && x >= w.x0 - 0.01 && x <= w.x1 + 0.01);
  // floor, ceiling, and the two side walls (with window holes and the doorway)
  const xs = new Set(X.map(v => +v.toFixed(3))); for (const w of D.windows) { xs.add(+w.x0.toFixed(3)); xs.add(+w.x1.toFixed(3)); } xs.add(+(door.x - door.w).toFixed(3)); xs.add(+(door.x + door.w).toFixed(3));
  const XX = [...xs].filter(x => x >= D.xa - 0.01 && x <= D.xb + 0.01).sort((a, b) => a - b);
  for (let i = 0; i < XX.length - 1; i++) {
    const xa = XX[i], xb = XX[i + 1], wa = D.W(xa), wb = D.W(xb), xm = (xa + xb) / 2;
    fm.quad([xa, f, -wa], [xa, f, wa], [xb, f, wb], [xb, f, -wb], floorC); col.quad([xa, f, -wa], [xa, f, wa], [xb, f, wb], [xb, f, -wb], floorC, false);
    wm.quad([xa, f + H, -wa], [xb, f + H, -wb], [xb, f + H, wb], [xa, f + H, wa], ceilC); col.tri([xa, f + H, -wa], [xb, f + H, -wb], [xb, f + H, wb], ceilC); col.tri([xa, f + H, -wa], [xb, f + H, wb], [xa, f + H, wa], ceilC);
    for (const sd of [-1, 1]) {
      const za = sd * wa, zb = sd * wb, Q = (y0, y1, c) => { if (sd > 0) wm.quad([xa, y0, za], [xa, y1, za], [xb, y1, zb], [xb, y0, zb], c); else wm.quad([xa, y0, za], [xb, y0, zb], [xb, y1, zb], [xa, y1, za], c); };
      const isDoor = sd < 0 && xm > door.x - door.w && xm < door.x + door.w, w = inWin(xm, sd);
      col.quad([xa, isDoor ? f + door.h : f, za], [xa, f + H, za], [xb, f + H, zb], [xb, isDoor ? f + door.h : f, zb], wallC, false); // solid, except the doorway
      if (isDoor) { Q(f + door.h, f + H, wallC); continue; }
      if (w) { Q(f, w.y0, wallC); Q(w.y1, f + H, wallC); continue; }
      Q(f, f + 0.12, shadeC(ribC, 0.7)); Q(f + 0.12, f + H, wallC);
    }
  }
  // the doorway's sides inside
  for (const x of [door.x - door.w, door.x + door.w]) { const z = -D.W(x); col.quad([x, f, z - 0.01], [x, f + door.h, z - 0.01], [x, f + door.h, door.hz], [x, f, door.hz], wallC, false); }
  // window frames and sills, and the strip lights along the walls
  for (const w of D.windows) { const sd = w.sd, za = sd * D.W(w.x0), zb = sd * D.W(w.x1), zi = sd * -0.12;
    dm.box(w.x0 - 0.08, w.y0 - 0.12, Math.min(za, za + zi), w.x1 + 0.08, w.y0, Math.max(za, za + zi), ribC); dm.box(w.x0 - 0.08, w.y1, Math.min(za, za + zi), w.x1 + 0.08, w.y1 + 0.1, Math.max(za, za + zi), ribC);
    for (const x of [w.x0, w.x1]) { const z = sd * D.W(x); dm.box(x - 0.08, w.y0, Math.min(z, z + zi), x + 0.08, w.y1, Math.max(z, z + zi), ribC); }
    col.quad([w.x0, w.y0, za], [w.x1, w.y0, zb], [w.x1, w.y1, zb], [w.x0, w.y1, za], ribC, false); } // you can't climb out of a window
  // ribs every couple of metres, a lit strip up high, and ceiling light panels
  for (let x = D.xa + 1.2; x < D.xb - 0.5; x += Math.max(2, Math.min(3.2, D.h * 0.8))) {
    if (Math.abs(x - door.x) < door.w + 0.3) continue; const w = D.W(x);
    for (const sd of [-1, 1]) { if (inWin(x, sd)) continue; const z = sd * w; dm.box(x - 0.1, f, Math.min(z, z - sd * 0.16), x + 0.1, f + H, Math.max(z, z - sd * 0.16), ribC); }
    dm.box(x - 0.1, f + H - 0.18, -w, x + 0.1, f + H, w, ribC);
    gm.box(x + 0.5, f + H - 0.03, -Math.min(0.8, w * 0.4), x + Math.min(1.6, D.h * 0.45), f + H - 0.015, Math.min(0.8, w * 0.4), glowC(hex('#fff4e0')), false, true);
  }
  for (let i = 0; i < X.length - 1; i++) for (const sd of [-1, 1]) { const xa = X[i], xb = X[i + 1]; if (inWin((xa + xb) / 2, sd) || (sd < 0 && Math.abs((xa + xb) / 2 - door.x) < door.w + 0.1)) continue; const za = sd * (D.W(xa) - 0.03), zb = sd * (D.W(xb) - 0.03); gm.quad([xa, f + H - 0.42, za], [xb, f + H - 0.42, zb], [xb, f + H - 0.36, zb], [xa, f + H - 0.36, za], glowC(c3), true); gm.quad([xa, f + H - 0.42, za], [xa, f + H - 0.36, za], [xb, f + H - 0.36, zb], [xb, f + H - 0.42, zb], glowC(c3), true); }
  // a lit line down the middle of the floor
  gm.box(D.xa + 0.5, f + 0.005, -0.04, D.xb - 0.5, f + 0.015, 0.04, glowC(mixC(c3, [1, 1, 1, 1], 0.3)), false, true);
  // the end walls: the back, and the front with the big windscreen
  const endWall = (x, front) => { const w = D.W(x), sg = front ? -1 : 1;
    const Q = (z0, z1, y0, y1, c) => { if (front) wm.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], c); else wm.quad([x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1], c); };
    col.quad([x, f, -w], [x, f + H, -w], [x, f + H, w], [x, f, w], wallC, false);
    if (!front) { Q(-w, w, f, f + H, wallC); return; }
    const y0 = f + 0.95, y1 = f + H - 0.3, zz = w - 0.35; Q(-w, w, f, y0, wallC); Q(-w, w, y1, f + H, wallC); Q(-w, -zz, y0, y1, wallC); Q(zz, w, y0, y1, wallC);
    for (let k = 0; k <= 4; k++) { const z = -zz + 2 * zz * k / 4; dm.box(x - 0.12, y0, z - 0.05, x, y1, z + 0.05, SHC.dark); } dm.box(x - 0.15, y0 - 0.08, -zz, x, y0, zz, SHC.dark); dm.box(x - 0.15, y1, -zz, x, y1 + 0.08, zz, SHC.dark); void sg; };
  endWall(D.xa, false); endWall(D.xb, true);
  // walls between rooms, with a doorway in the middle and glowing edges
  for (let k = 1; k < D.rooms.length; k++) { const x = D.rooms[k].x0, w = D.W(x), dw = Math.min(0.85 + D.h * 0.1, w - 0.4), dh = Math.min(2.5, H - 0.25);
    for (const [z0, z1, y0, y1] of [[-w, -dw, f, f + H], [dw, w, f, f + H], [-dw, dw, f + dh, f + H]]) { wm.box(x - 0.12, y0, z0, x + 0.12, y1, z1, wallC); col.box(x - 0.12, y0, z0, x + 0.12, y1, z1, wallC); }
    for (const s of [-1, 1]) gm.box(x - 0.14, f, s * dw - 0.03, x + 0.14, f + dh, s * dw + 0.03, glowC(c3), false, true); gm.box(x - 0.14, f + dh - 0.03, -dw, x + 0.14, f + dh + 0.03, dw, glowC(c3), false, true);
    if (H - dh > 0.45) for (const [sx, nx, rr] of [[x - 0.13, -1, D.rooms[k]], [x + 0.13, 1, D.rooms[k - 1]]]) { const nm = ROOM_TITLE[rr.type] || rr.type, px = Math.min(0.032, Math.min(1.7, w * 1.4) / (nm.length * 6)); // the name of the room through the doorway
      signText(gm, nm, [sx, f + dh + Math.min(0.32, (H - dh) / 2), 0], [nx, 0, 0], px, glowC(hex('#bfe6ff')), SHC.black); } }
  // the rooms
  const solid = (fn) => { fn(dm); fn(col); };
  const free = (x, z, r) => !(Math.abs(x - door.x) < door.w + r + 1.2 && z < -D.W(door.x) + 2 + r);
  for (const R of D.rooms) {
    const x0 = R.x0 + 0.4, x1 = R.x1 - 0.4, xm = (x0 + x1) / 2, rl = x1 - x0, W = Math.min(D.W(x0), D.W(x1), D.W(xm)) - 0.15, t = R.type;
    const along = (step, fn) => { for (let x = x0 + step * 0.5; x < x1 - step * 0.4; x += step) fn(x); };
    if (t === 'cockpit' || t === 'bridge') {
      const sx = D.seat[0]; shipSeatModel(dm, sx, f, 0, c2, t === 'bridge'); col.box(sx - 0.4, f, -0.4, sx + 0.4, f + 0.56, 0.4, c2);
      const cw = Math.min(W - 0.2, 1.6 + D.L * 0.01); shipConsole(dm, gm, sx + 0.9, sx + 1.4, f, -cw, cw, c3, 0); col.box(sx + 0.9, f, -cw, sx + 1.4, f + 0.85, cw, SHC.trim);
      gm.box(sx + 0.85, f + 1.2, -0.25, sx + 0.87, f + 1.55, 0.25, glowC(hex('#7ad8ff')), false, true);
      dm.cyl(sx, f + 0.005, 0, 1.1, 1.1, 0.01, 24, SHC.dark, false); gm.tor([sx, f + 0.02, 0], 1.1, 0.025, 32, 4, glowC(c3));
      if (t === 'bridge' || W > 2.6) for (const sd of [-1, 1]) { const z = sd * Math.min(W - 0.9, 2.2); if (Math.abs(z) < 1.2) continue; shipSeatModel(dm, sx - 0.4, f, z, shadeC(c2, 0.8)); shipConsole(dm, gm, sx + 0.5, sx + 0.95, f, z - 0.7, z + 0.7, c3, 1 + (sd > 0 ? 1 : 0)); col.box(sx + 0.5, f, z - 0.7, sx + 0.95, f + 0.85, z + 0.7, SHC.trim); }
      if (t === 'bridge') { const hx = Math.max(x0 + 1.5, sx - 3.5); dm.cyl(hx, f, 0, 0.9, 1.1, 0.9, 20, SHC.trim); col.box(hx - 1, f, -1, hx + 1, f + 0.9, 1, SHC.trim); gm.cyl(hx, f + 0.9, 0, 0.85, 0.85, 0.02, 24, glowC(hex('#5ad8ff')), false);
        gm.sph([hx, f + 1.6, 0], 0.45, 18, (x, y, z) => { const e = Math.sin(x * 6 + z * 3) * Math.cos(y * 5); return glowC(e > 0.2 ? [0.4, 0.9, 0.6] : [0.3, 0.6, 1]); }, 0); }
      for (const sd of [-1, 1]) { if (W > 1.8) { dm.box(x0, f, sd * W - 0.3, Math.min(x1, x0 + 1.4), f + 1.1, sd * W, SHC.trim); gm.box(x0 + 0.1, f + 1.1, sd * W - 0.25, Math.min(x1, x0 + 1.4) - 0.1, f + 1.11, sd * W - 0.05, glowC(hex('#ffb04a')), false, true); } }
    } else if (t === 'cabin') {
      if (W > 1.6) { solid(m => m.rbox(x0 + 0.2, f, W - 0.55, x0 + Math.min(2.4, rl * 0.6), f + 0.48, W, c2)); dm.rbox(x0 + 0.2, f + 0.48, W - 0.12, x0 + Math.min(2.4, rl * 0.6), f + 1.2, W, shadeC(c2, 0.85)); }
      for (let k = 0; k < 2; k++) { const x = x1 - 0.5 - k * 0.75; if (x < x0 + 0.5) break; solid(m => m.box(x - 0.35, f, W - 0.6, x + 0.35, f + 2, W, ribC)); dm.box(x - 0.33, f + 1.5, W - 0.61, x + 0.33, f + 1.6, W - 0.6, SHC.dark, true, true); gm.box(x + 0.2, f + 1.0, W - 0.62, x + 0.26, f + 1.08, W - 0.6, glowC(hex('#5aff8a')), false, true); }
      dm.box(x0 + 0.3, f + 1.4, -W + 0.01, x0 + 0.9, f + 1.9, -W + 0.12, hex('#e8e8e8')); dm.box(x0 + 0.55, f + 1.55, -W + 0.12, x0 + 0.65, f + 1.75, -W + 0.13, hex('#e83a3a'), true, true);
    } else if (t === 'lounge' || t === 'observe') {
      const sofaZ = W - 0.55; along(4, x => { if (x + 1.6 > x1) return; solid(m => { m.push([x, f, sofaZ]); DECOR.sofa.f(m, h => hex(h)); m.pop(); }); if (free(x, -sofaZ, 1)) { dm.push([x, f, -W + 0.6], M4.rotY(Math.PI)); DECOR.sofa.f(dm, h => hex(t === 'observe' ? '#5a4a3a' : h)); dm.pop(); col.box(x - 1.5, f, -W, x + 1.5, f + 1, -W + 1.1, c1); } dm.push([x, f, 0]); DECOR.rug.f(dm, h => hex(h)); dm.pop(); });
      if (t === 'lounge' && rl > 5 && free(x0 + rl / 2, sofaZ - 1.6, 0.9)) { const x = x0 + rl / 2; solid(m => { m.push([x, f, sofaZ - 1.6]); DECOR.table.f(m, h => hex(h)); m.pop(); }); if (W > 2.6) { dm.push([x0 + 0.13, f, -W * 0.55], M4.rotY(-Math.PI / 2)); DECOR.screen.f(dm, h => hex(h)); dm.pop(); } }
      if (t === 'observe') along(6, x => { solid(m => { m.push([x, f, 0]); DECOR.plant.f(m, h => hex(h)); m.pop(); }); });
    } else if (t === 'bunks') {
      const bunk = (x, sd) => { const z0 = sd * W, z1 = sd * (W - 1.1), zl = Math.min(z0, z1), zh = Math.max(z0, z1);
        for (const y of [0, 1.25]) { solid(m => m.box(x - 1.05, f + y + 0.3, zl, x + 1.05, f + y + 0.45, zh, SHC.trim)); dm.rbox(x - 1, f + y + 0.45, zl + 0.05, x + 1, f + y + 0.65, zh - 0.05, hex('#eceef2')); dm.rbox(x + 0.55, f + y + 0.65, zl + 0.2, x + 0.95, f + y + 0.8, zh - 0.2, hex('#ffffff')); dm.rbox(x - 1, f + y + 0.62, zl + 0.05, x + 0.3, f + y + 0.7, zh - 0.05, shadeC(c2, 0.9)); }
        if (H > 2.7) solid(m => m.box(x - 1.05, f + 2.5, zl, x + 1.05, f + 2.6, zh, SHC.trim)); for (const e of [-1, 1]) solid(m => m.box(x + e * 1.05 - 0.05, f, zl, x + e * 1.05 + 0.05, f + Math.min(H, 2.6), zh, ribC)); gm.box(x - 0.9, f + 1.15, sd > 0 ? zh - 0.02 : zl, x + 0.9, f + 1.18, sd > 0 ? zh : zl + 0.02, glowC(hex('#ffd8a0')), false, true); };
      along(2.6, x => { bunk(x, 1); if (free(x, -W, 1)) bunk(x, -1); });
    } else if (t === 'galley' || t === 'mess') {
      if (t === 'mess' && W > 2.6) { const tl = Math.min(rl - 2, 8); solid(m => m.box(xm - tl / 2, f + 0.75, -0.6, xm + tl / 2, f + 0.85, 0.6, hex('#d8dce2'))); dm.box(xm - tl / 2 + 0.2, f, -0.1, xm + tl / 2 - 0.2, f + 0.75, 0.1, SHC.steel); for (const sd of [-1, 1]) solid(m => m.box(xm - tl / 2, f + 0.42, sd * 1.05 - 0.22, xm + tl / 2, f + 0.5, sd * 1.05 + 0.22, hex('#a87a50'))); }
      const cz = W - 0.65; solid(m => m.box(x0 + 0.2, f, cz, x1 - 0.2, f + 0.95, W, hex('#e8ecf0'))); dm.box(x0 + 0.15, f + 0.95, cz - 0.05, x1 - 0.15, f + 1.02, W, hex('#3a3e46'));
      dm.box(x0 + 0.4, f + 1.02, cz + 0.1, x0 + 0.9, f + 1.04, W - 0.1, SHC.steel); dm.box(x0 + 0.2, f + 1.6, W - 0.4, x1 - 0.2, f + 2.2, W, hex('#e8ecf0'));
      if (rl > 3) { solid(m => { m.push([x1 - 0.7, f, W - 0.45], M4.rotY(Math.PI / 2)); DECOR.fridge.f(m, h => hex(h)); m.pop(); }); }
      dm.cyl(x0 + 1.4, f + 1.02, W - 0.35, 0.12, 0.12, 0.35, 10, SHC.dark); gm.box(x0 + 1.33, f + 1.25, W - 0.48, x0 + 1.47, f + 1.3, W - 0.47, glowC(hex('#ff5a3a')), false, true);
    } else if (t === 'cargo' || t === 'hangar') {
      const cc = ['#9a7250', '#5a6a7a', '#c87a3a', '#4a7a5a', '#8a8a92'];
      gm.box(x0, f + 0.006, -W + 0.15, x1, f + 0.014, -W + 0.3, glowC(hex('#ffc040')), false, true); gm.box(x0, f + 0.006, W - 0.3, x1, f + 0.014, W - 0.15, glowC(hex('#ffc040')), false, true);
      for (let x = x0 + 0.5; x < x1; x += 1.2) { dm.box(x, f + 0.004, -1.6, x + 0.6, f + 0.012, -1.45, SHC.warn, true, true); dm.box(x, f + 0.004, 1.45, x + 0.6, f + 0.012, 1.6, SHC.warn, true, true); }
      if (t === 'hangar' && W > 5) { // a little shuttle parked inside, and a crane on the ceiling
        const hx = xm - rl * 0.1; dm.push([hx, f + 0.9, 0], null, 0.6); DECOR_SHUTTLE(dm, c1, c2); dm.pop(); col.box(hx - 4.2, f, -2.4, hx + 4.2, f + 2.6, 2.4, c1);
        dm.cyl(hx, f + 0.004, 0, 5.5, 5.5, 0.01, 32, SHC.warn, false); dm.cyl(hx, f + 0.006, 0, 5.2, 5.2, 0.01, 32, floorC, false);
        for (const sd of [-1, 1]) dm.box(x0, f + H - 0.6, sd * (W - 1.2) - 0.2, x1, f + H - 0.3, sd * (W - 1.2) + 0.2, SHC.warn); dm.box(xm - 0.4, f + H - 0.7, -W + 1, xm + 0.4, f + H - 0.25, W - 1, SHC.dark);
      }
      // stacks of crates along both walls
      along(1.5, x => { for (const sd of [-1, 1]) { const z = sd * (W - 0.75); if (!free(x, z, 0.8) || (t === 'hangar' && Math.abs(x - (xm - rl * 0.1)) < 5.5)) continue; const n = 1 + Math.floor(D.rnd(x * 3 + sd) * Math.min(3, H / 1.15)), c = hex(cc[Math.floor(D.rnd(x + sd * 7) * cc.length)]);
        for (let q = 0; q < n; q++) solid(m => { m.push([x, f + q * 1.12, z], M4.rotY(D.rnd(x + q) * 0.2 - 0.1)); DECOR.crate.f(m, () => c); m.pop(); }); } });
    } else if (t === 'engine' || t === 'reactor') {
      const r = Math.min(W * 0.4, H * 0.3, rl * 0.3, t === 'reactor' ? 5 : 1.4), cx = xm;
      solid(m => m.cyl(cx, f, 0, r * 1.3, r * 1.3, 0.4, 20, SHC.trim)); dm.cyl(cx, f + H - 0.4, 0, r * 1.3, r * 1.3, 0.4, 20, SHC.trim);
      gm.cyl(cx, f + 0.4, 0, r * 0.62, r * 0.62, H - 0.8, 20, glowC(t === 'reactor' ? hex('#7ae8ff') : hex('#ff9a3a')), false);
      for (let y = f + 0.7; y < f + H - 0.6; y += Math.max(0.5, H / 7)) dm.tor([cx, y, 0], r * 0.8, r * 0.08, 28, 6, SHC.steel);
      for (let k = 0; k < 6; k++) { const a = k / 6 * 6.2832; dm.box(cx + Math.cos(a) * r - 0.06, f + 0.4, Math.sin(a) * r - 0.06, cx + Math.cos(a) * r + 0.06, f + H - 0.4, Math.sin(a) * r + 0.06, SHC.dark); }
      col.cyl(cx, f, 0, r * 1.05, r * 1.05, H, 10, SHC.dark);
      for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { const y = f + 0.5 + k * Math.min(0.5, H / 6); dm.box(x0, y, sd * (W - 0.15) - 0.1, x1, y + 0.18, sd * (W - 0.15) + 0.1, [SHC.warn, SHC.trim, hex('#3a7ac8')][k]); }
      if (rl > 4) { dm.box(x0 + 0.2, f, W - 0.6, x0 + 1.4, f + 1.2, W, SHC.trim); gm.box(x0 + 0.3, f + 0.8, W - 0.62, x0 + 1.3, f + 1.1, W - 0.6, glowC(hex('#ffb04a')), false, true); col.box(x0 + 0.2, f, W - 0.6, x0 + 1.4, f + 1.2, W, SHC.trim); }
    } else if (t === 'garden') {
      fm.quad([x0, f + 0.02, -W + 1.2], [x0, f + 0.02, W - 1.2], [x1, f + 0.02, W - 1.2], [x1, f + 0.02, -W + 1.2], hex('#4a8a3a'));
      for (let x = x0 + 2; x < x1 - 1.5; x += 4.5) for (const sd of [-1, 1]) { const z = sd * (W - 2.2); if (!free(x, z, 1.5)) continue; solid(m => m.box(x - 1.3, f, z - 1.3, x + 1.3, f + 0.6, z + 1.3, hex('#8a6a4a'))); dm.box(x - 1.2, f + 0.6, z - 1.2, x + 1.2, f + 0.62, z + 1.2, hex('#4a3a2a')); leafyTree(dm, x, f + 0.6, z, 0.8 + D.rnd(x) * 0.4, '#4f9e48', D.rnd(x + sd)); flowers(dm, x + 0.6, f + 0.62, z - 0.5, D.rnd(x * 2)); }
      for (let x = x0 + 4; x < x1 - 2; x += 9) solid(m => { m.push([x, f, 0], M4.rotY(Math.PI / 2)); DECOR.bench.f(m, h => hex(h)); m.pop(); });
    }
  }
  // more in every room: things along the walls, never in the middle where you roll through
  for (const R of D.rooms) {
    const x0 = R.x0 + 0.4, x1 = R.x1 - 0.4, xm = (x0 + x1) / 2, rl = x1 - x0, W = Math.min(D.W(x0), D.W(x1), D.W(xm)) - 0.15, t = R.type, rn = k => D.rnd(R.x0 * 3.1 + k);
    const put = (k, x, z, r = 0, hit = true) => { if (x < x0 + 0.3 || x > x1 - 0.3 || !free(x, z, DECOR[k].b[0])) return; const d = DECOR[k]; dm.push([x, f, z], M4.rotY(r)); d.f(dm, h => hex(h)); dm.pop(); if (hit && DECOR_SOLID(k)) { col.push([x, f, z], M4.rotY(r)); col.box(-d.b[0], 0, -d.b[1], d.b[0], d.b[2], d.b[1], SHC.dark); col.pop(); } };
    const wallPanel = (x, sd, c) => { if (inWin(x, sd) || !free(x, sd * W, 0.4)) return; const z = sd * (W - 0.02); dm.box(x - 0.35, f + 1.3, Math.min(z, z - sd * 0.06), x + 0.35, f + 1.9, Math.max(z, z - sd * 0.06), SHC.dark);
      for (let q = 0; q < 3; q++) gm.box(x - 0.28 + q * 0.2, f + 1.45 + (q % 2) * 0.15, Math.min(z - sd * 0.07, z - sd * 0.065), x - 0.16 + q * 0.2, f + 1.55 + (q % 2) * 0.15, Math.max(z - sd * 0.07, z - sd * 0.065), glowC(c), false, true); };
    if (W < 1.3 || rl < 1.6) continue;
    if (t === 'lounge') { if (W > 2.2) { put('plant', x0 + 0.5, W - 0.45); put('plant', x1 - 0.5, -W + 0.45); dm.push([xm, f, 0]); DECOR.rug.f(dm, h => hex(h)); dm.pop(); }
      if (rl > 5 && W > 2.4) { put('arcade', x1 - 0.6, -W + 0.55, Math.PI); put('lamp', x0 + 0.4, -W + 0.4); } if (W > 1.8) put('poster', xm + 1.2, -W + 0.06, Math.PI, false); }
    else if (t === 'bunks') { for (const sd of [-1, 1]) for (let x = x1 - 0.45; x > x1 - 1.4 && x > x0; x -= 0.5) { const z = sd * (W - 0.3); if (!free(x, z, 0.3)) continue; solid(m => m.box(x - 0.22, f, Math.min(z, z + sd * 0.3) - 0.01, x + 0.22, f + 2, Math.max(z, z + sd * 0.3), hex(['#5a6a7a', '#6a5a7a', '#4a6a5a'][Math.floor(rn(x) * 3)]))); }
      if (W > 1.6) { dm.box(x0 + 0.3, f + 0.004, -0.5, x1 - 0.3, f + 0.014, 0.5, hex('#3a4a6a'), false, true); } wallPanel(x0 + 0.5, 1, [1, 0.8, 0.5]); }
    else if (t === 'cabin') { put('plant', x0 + 0.4, -W + 0.4); if (W > 1.6) { dm.box(xm - 0.7, f + 0.004, -0.5, xm + 0.7, f + 0.014, 0.5, hex('#6a3a3a'), false, true); } wallPanel(xm, -1, [0.4, 0.9, 1]); }
    else if (t === 'galley' || t === 'mess') { const cz = W - 0.65; for (let x = x0 + 0.7; x < x1 - 0.5; x += 0.95) if (free(x, cz - 0.6, 0.3)) { dm.cyl(x, f, cz - 0.55, 0.05, 0.05, 0.62, 6, SHC.steel); dm.cyl(x, f + 0.62, cz - 0.55, 0.2, 0.2, 0.06, 12, hex('#c8503a')); dm.cyl(x, f, cz - 0.55, 0.18, 0.18, 0.03, 12, SHC.dark); }
      for (let x = x0 + 0.6; x < x1 - 0.4; x += 0.7) { dm.cyl(x, f + H - 0.45, W - 0.35, 0.01, 0.01, 0.35, 4, SHC.steel); dm.cyl(x, f + H - 0.62, W - 0.35, 0.12, 0.1, 0.17, 10, [SHC.steel, hex('#c8503a'), SHC.dark][Math.floor(rn(x) * 3)]); }
      put('plant', x1 - 0.4, -W + 0.4); wallPanel(x0 + 0.6, -1, [1, 0.6, 0.3]); }
    else if (t === 'cargo') { for (const [x, sd] of [[x0 + 0.5, 1], [x1 - 0.5, -1]]) { const z = sd * (W - 0.5); if (!free(x, z, 0.5)) continue; for (let q = 0; q < 2; q++) solid(m => m.cyl(x + (q ? 0.5 : 0) * (x < xm ? 1 : -1), f, z, 0.3, 0.3, 0.9, 12, hex(q ? '#3a7ac8' : '#c83a3a'))); }
      for (let x = x0 + 1; x < x1 - 0.6; x += 2.4) { dm.cyl(x, f + H - 0.5, 0, 0.18, 0.25, 0.25, 10, SHC.dark); gm.cyl(x, f + H - 0.52, 0, 0.16, 0.16, 0.02, 10, glowC(hex('#fff0d0')), false); }
      wallPanel(xm, -1, [1, 0.75, 0.2]); }
    else if (t === 'engine') { for (const sd of [-1, 1]) { const z = sd * (W - 0.35); dm.caps([x0, f + H - 0.45, z], [x1, f + H - 0.45, z], 0.12, 0.12, 8, sd > 0 ? hex('#3a7ac8') : SHC.warn); dm.caps([x0, f + H - 0.8, z - sd * 0.1], [x1, f + H - 0.8, z - sd * 0.1], 0.08, 0.08, 8, SHC.steel); }
      for (const sd of [-1, 1]) for (let x = x0 + 0.6; x < x1 - 0.4; x += 1.4) { if (inWin(x, sd) || !free(x, sd * W, 0.3)) continue; const z = sd * (W - 0.03); dm.cyl(x, f + 1.7, z, 0.16, 0.16, 0.05, 14, SHC.dark); gm.cyl(x, f + 1.72, z, 0.13, 0.13, 0.01, 14, glowC(hex(rn(x * sd) > 0.5 ? '#7aff8a' : '#ffb04a')), false); } }
    else if (t === 'cockpit' || t === 'bridge') { const sx = D.seat[0]; if (H > 2.4) { dm.box(sx - 0.6, f + H - 0.25, -0.6, sx + 0.9, f + H, 0.6, SHC.dark); for (let q = 0; q < 10; q++) gm.box(sx - 0.5 + (q % 5) * 0.28, f + H - 0.27, -0.45 + Math.floor(q / 5) * 0.5, sx - 0.4 + (q % 5) * 0.28, f + H - 0.26, -0.35 + Math.floor(q / 5) * 0.5, glowC([[1, 0.3, 0.3], [0.3, 1, 0.4], [1, 0.85, 0.3], [0.4, 0.8, 1]][q % 4]), false, true); }
      dm.cyl(sx + 1.1, f + 0.85, Math.min(1.2, W - 0.5), 0.05, 0.045, 0.1, 10, SHC.white); wallPanel(Math.max(x0 + 0.4, sx - 1.2), 1, [0.4, 0.9, 1]); wallPanel(Math.max(x0 + 0.4, sx - 1.2), -1, [1, 0.6, 0.3]); }
  }
  // the furniture you placed
  for (const [k, x, z, r] of cabinDecor(id)) { const d = DECOR[k], cx = Math.max(D.xa + 0.5, Math.min(D.xb - 0.5, x)), w = D.W(cx) - 0.4, cz = Math.max(-w, Math.min(w, z));
    dm.push([cx, f, cz], M4.rotY(r || 0)); d.f(dm, h => hex(h)); dm.pop();
    if (DECOR_SOLID(k)) { col.push([cx, f, cz], M4.rotY(r || 0)); col.box(-d.b[0], 0, -d.b[1], d.b[0], d.b[2], d.b[1], SHC.dark); col.pop(); } }
  shipNoFlat(col.tris);
  return { floor: fm.build(gl), walls: wm.build(gl), deco: dm.build(gl), glow: gm.build(gl), tris: col.tris, D };
}
// the little shuttle parked in a mothership's hangar
function DECOR_SHUTTLE(m, c1, c2) {
  m.sph([0, 0, 0], [6, 1.8, 2.4], 20, (x, y) => y > 0.3 ? c1 : y < -0.4 ? shadeC(c1, 0.6) : c2, 0.2);
  m.sph([3.6, 0.7, 0], [2, 0.9, 1.4], 14, [0.05, 0.1, 0.17, 0.995], 0);
  for (const s of [-1, 1]) { m.box(-2, -0.4, s * 2.2, 1.5, -0.1, s * 5.5, c1); m.cyl(-5.8, 0, s * 1.2, 0.7, 0.8, 0.01, 12, glowC(hex('#5ff0e0')), false); }
  for (const [x, z] of [[2.5, 0], [-2.5, 1.5], [-2.5, -1.5]]) m.cyl(x, -1.5, z, 0.12, 0.12, 0.6, 6, SHC.steel);
}
// is a point (local to the ship) inside its rooms?
function shipInside(D, q) { return q[0] > D.xa - 0.2 && q[0] < D.xb + 0.2 && q[1] > D.f - 0.6 && q[1] < D.f + D.h + 0.3 && Math.abs(q[2]) < D.W(Math.max(D.xa, Math.min(D.xb, q[0]))) + 0.2; }
// the exhaust: a soft cone that grows with the throttle
function shipPlumeMesh(gl) {
  const mb = new MeshBuilder(); mb.lowpoly = false;
  mb.push([0, 0, 0], M4.rotZ(Math.PI / 2)); mb.lathe([[0.7, 0], [0.62, 0.3], [0.4, 0.65], [0.12, 0.95], [0, 1]], 16, (t) => [0.7 + 0.3 * (1 - t), 0.85 + 0.15 * (1 - t), 1, 0.36 * (1 - t) + 0.02], 0); mb.pop();
  return mb.build(gl);
}
