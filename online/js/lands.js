// Landmark islands for the themed regions. There are no plain islands: every island IS one huge landmark
// (a volcano, a spire that pokes above the clouds, a giant mesa, a cluster of floating isles, a special
// landmark blown up big, or the plaza you start on), with only a strip of beach round its foot.
// Each high landmark has a shooting elevator at its foot up to ONE cool place halfway up (a hangout,
// an observatory, hot springs, a café, a library...), and another elevator from there to the very top.

const LAND_GROUP = { dust: 'hot', cinder: 'hot', magma: 'hot', obsidian: 'hot', ashveil: 'hot', glacier: 'cold', aurora: 'cold', frostpeak: 'cold', snowdrift: 'cold' };
const LAND_ORDER = {
  hot: ['volcano', 'cloudspire', 'volcano', 'floating', 'mesa', 'volcano', 'cloudspire', 'floating', 'mesa', 'volcano'],
  cold: ['cloudspire', 'floating', 'mesa', 'cloudspire', 'volcano', 'floating', 'mesa', 'cloudspire', 'floating', 'mesa'],
  mild: ['cloudspire', 'floating', 'volcano', 'mesa', 'floating', 'cloudspire', 'mesa', 'volcano', 'floating', 'cloudspire'],
};
// H = how tall the landmark is, LR = how wide its foot is, R = the whole island (only a beach round the landmark)
const LAND_SIZE = { volcano: { H: 380, LR: 760, R: 860 }, cloudspire: { H: 620, LR: 520, R: 620 }, mesa: { H: 270, LR: 660, R: 760 }, floating: { H: 0, LR: 0, R: 620 }, plaza: { H: 60, LR: 470, R: 560 } };
// each kind comes in three shapes (v = 0, 1, 2), each its own height. Cloud spires go right up above every cloud.
const LAND_VH = { volcano: [380, 300, 470], cloudspire: [1180, 1320, 1250], mesa: [270, 200, 340] };
// how wide a volcano's crater is
const landRc = I => I.LR * (I.v === 1 ? 0.24 : 0.14);
const SPECIAL_BIG = 3; // the special landmarks (The Great Mushroom, The Shell...) are built this many times bigger
const LAND_NAMES = {
  volcano: ['Mount Scorch', 'Emberhorn', 'Smokecrown', 'Blazepeak', 'Cinder Crown', 'Ashfang', 'Firethroat', 'Magmaw', 'Heatwave Peak'],
  cloudspire: ['Above the Clouds', 'Skyneedle', 'Cloudpiercer', 'Highwind Spire', 'Stormtop', 'Heavenreach', 'Mistcrown', 'Windwhistle Peak', 'Sky Splitter'],
  mesa: ['Giant\'s Table', 'Sunshelf', 'Flattop', 'Broadcrown', 'Redwall', 'Highstep', 'Stonestack', 'Thunder Mesa', 'Tall Table'],
  floating: ['Floating Isles', 'Driftrocks', 'Skyscatter', 'Hovering Holm', 'Cloudstep Isles', 'Upfall', 'Airborne Keys', 'Levitas', 'Gravity Gap'],
};
const PLACE_KINDS = ['hangout', 'observatory', 'hotspring', 'cafe', 'library', 'garden', 'arcade', 'campsite', 'museum', 'shrine'];
const PLACE_NAMES = {
  hangout: ['The Comfy Ledge', 'Chill Shelf', 'The Cozy Nook'], observatory: ['Star Observatory', 'Skywatch Dome', 'Comet Lookout'],
  hotspring: ['Steamy Springs', 'Warm Pools', 'Cloud Baths'], cafe: ['Cliffside Café', 'Cloud Café', 'Sky High Café'],
  library: ['Hidden Library', 'Quiet Pages', 'Book Nook'], garden: ['Hanging Garden', 'Secret Garden', 'Bloom Ledge'],
  arcade: ['Glow Arcade', 'High Score Hall', 'Pixel Palace'], campsite: ['Ledge Camp', 'Starlight Camp', 'Cliff Camp'],
  museum: ['Relic Museum', 'Wonder Hall', 'Old Things Hall'], shrine: ['Bell Shrine', 'Lantern Shrine', 'Cliff Shrine'],
};
const PLACE_TXT = { shrine: 'a shrine with a giant bell', hangout: 'a comfy hangout', observatory: 'an observatory', hotspring: 'hot springs', cafe: 'a café', library: 'a library', garden: 'a garden', arcade: 'an arcade', campsite: 'a campsite', museum: 'a museum' };
const LAND_TXT = { volcano: 'a giant volcano with lava inside', cloudspire: 'a giant spire that pokes above the clouds', mesa: 'a giant flat-topped mesa', floating: 'giant rocks floating in the sky', plaza: 'the giant plaza where you start', hub: 'the plaza where you start, with the fun park, the arena and the station', special: 'a giant landmark' };
const LAND_DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

// the special landmarks move out from the plaza so each gets its own island, and are built big.
// Ones close together (the Broken Bridge and the Power Station) stay together on one island.
const SPECIAL_GROUPS = {};
for (const [th, C] of Object.entries(REGION_THEMES)) {
  const groups = [];
  for (const sp of C.specials) { const g = groups.find(q => q.some(o => Math.hypot(o.x - sp.x, o.z - sp.z) < 700)); if (g) g.push(sp); else groups.push([sp]); }
  SPECIAL_GROUPS[th] = groups.map(g => {
    const gx = g.reduce((a, q) => a + q.x, 0) / g.length, gz = g.reduce((a, q) => a + q.z, 0) / g.length, dl = Math.hypot(gx, gz) || 1, D = 2700, ox = gx / dl * D - gx, oz = gz / dl * D - gz;
    const S = g.length > 1 ? 1 : SPECIAL_BIG; // a pair joined by a bridge keeps its size, so the bridge still works
    for (const sp of g) { sp.x = Math.round(sp.x + ox); sp.z = Math.round(sp.z + oz); sp.gx = Math.round(gx + ox); sp.gz = Math.round(gz + oz); sp.bigS = S; }
    const cx = gx + ox, cz = gz + oz, far = Math.max(...g.map(sp => Math.hypot(sp.x - cx, sp.z - cz) * S + sp.r * 1.1 * (S > 1 ? 1.2 : 1)));
    return { list: g, x: Math.round(cx), z: Math.round(cz), R: Math.round(far + 120), flat: Math.round(far) };
  });
}

// Berekor (owner only for now): its plaza island keeps the plaza, the fun park, the arena and the station;
// every other island is one giant landmark, starting with the volcano
const BEREKOR_HUB = { ax: 0, az: 0, bx: 640, bz: -420, r: 620 };
function BEREKOR_HUB_LANDS() {
  const H = BEREKOR_HUB, V = LAND_SIZE.volcano;
  return [{ id: 'landing', kind: 'hub', name: 'Berekor Plaza', x: (H.ax + H.bx) / 2, z: (H.az + H.bz) / 2, R: H.r + 400, H: 0, LR: 0, dir: 0 },
    { id: 'volcano', kind: 'volcano', v: 0, name: 'Mount Scorch', x: VOLCANO.x, z: VOLCANO.z, R: V.R, H: V.H, LR: V.LR, dir: 3, place: 'hotspring', placeName: 'Steamy Springs' }];
}
// how far a spot is inside the plaza island (above 0 = on it)
function berekorHubE(x, z, wob) {
  const H = BEREKOR_HUB, vx = H.bx - H.ax, vz = H.bz - H.az, t = Math.max(0, Math.min(1, ((x - H.ax) * vx + (z - H.az) * vz) / (vx * vx + vz * vz)));
  return 1 - Math.hypot(x - H.ax - vx * t, z - H.az - vz * t) / (H.r * (1 + 0.35 * wob));
}
const _lands = {};
function landsOf(theme) {
  if (_lands[theme]) return _lands[theme];
  const C = theme === 'berekor' ? { landing: 'Berekor Plaza' } : REGION_THEMES[theme]; if (!C) return null;
  let s = 7; for (const ch of theme) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  let sh0 = 0; for (const ch of theme) sh0 = (sh0 * 33 + ch.charCodeAt(0)) >>> 0; sh0 %= SPIRE_SHAPES.length;
  const P = LAND_SIZE.plaza, out = theme === 'berekor' ? BEREKOR_HUB_LANDS() : [{ id: 'landing', kind: 'plaza', name: C.landing, x: 0, z: 0, R: P.R, H: P.H, LR: P.LR, dir: 0 }];
  for (const g of SPECIAL_GROUPS[theme] || []) out.push({ id: g.list[0].id, kind: 'special', name: g.list.map(q => q.name).join(' and '), x: g.x, z: g.z, R: g.R, flat: g.flat, sps: g.list });
  // (Berekor's volcano is already placed, so it has one random volcano fewer)
  const order = LAND_ORDER[LAND_GROUP[theme] || 'mild'].filter((k, i) => theme !== 'berekor' || i !== 2), nOff = Math.floor(rnd() * 9), pOff = Math.floor(rnd() * 9), used = {};
  let tries = 0, n = 0;
  while (n < order.length && tries < 6000) {
    tries++;
    const kind = order[n], S = LAND_SIZE[kind], a = rnd() * 6.2832, r = 2000 + rnd() * (6900 - S.R - 2000), x = Math.round(Math.cos(a) * r), z = Math.round(Math.sin(a) * r);
    if (out.some(q => Math.hypot(q.x - x, q.z - z) < (q.R + S.R) * 1.25 + 120)) continue;
    const kc = used[kind] = (used[kind] || 0) + 1; let pk = 0; while (pk < PLACE_KINDS.length && out.some(q => q.place === PLACE_KINDS[(pOff + n * 3 + pk) % PLACE_KINDS.length])) pk++; const place = PLACE_KINDS[(pOff + n * 3 + pk) % PLACE_KINDS.length]; // no two places alike
    const v = (kc + nOff) % 3; // landmarks of the same kind each get a different shape and height
    out.push({ id: 'land' + n, kind, v, name: LAND_NAMES[kind][(nOff + kc * 2) % LAND_NAMES[kind].length], x, z, R: S.R, H: (LAND_VH[kind] || [S.H])[v] || S.H, LR: S.LR, dir: Math.floor(rnd() * 4), place, placeName: PLACE_NAMES[place][(nOff + n) % 3], shape: kind === 'cloudspire' ? SPIRE_SHAPES[(sh0 + kc * 3) % SPIRE_SHAPES.length] : undefined, pal: kind === 'cloudspire' ? (sh0 * 5 + kc * 2 + 1) % SPIRE_ROCK.length : undefined });
    n++;
  }
  _lands[theme] = out; return out;
}
// how high a landmark's own rock is at distance d from its middle
function landProfile(I, d, N, x, z) {
  if (d >= I.LR) return -1e9;
  const ang = Math.atan2(z - I.z, x - I.x);
  if (I.kind === 'volcano') {
    // v0: a steep cone. v1: a broad shield with a wide crater. v2: tall and jagged, its rim broken into teeth.
    const rc = landRc(I), ex = [1.15, 0.75, 1.5][I.v || 0], dep = [60, 45, 80][I.v || 0], cone = q => I.H * Math.pow(Math.max(0, 1 - q / I.LR), ex);
    if (d < rc) return cone(rc) - dep * (1 - (d / rc) ** 2);
    const teeth = I.v === 2 ? 0.16 * Math.sin(ang * 5 + 1) * smooth(rc, rc + 50, d) * smooth(I.LR * 0.55, rc + 60, d) : 0;
    return cone(d) * (1 + teeth + 0.06 * Math.sin(ang * 11 + d / 50) * smooth(rc, rc + 60, d)) + (N.fbm(x / 60, z / 60, 235, 2) - 0.5) * 10 * smooth(rc, rc + 40, d);
  }
  if (I.kind === 'cloudspire' && I.shape) { // the spire is built as a real 3D shape (spireForm); the ground only has its rocky foot
    const n = (N.fbm(x / 70, z / 70, 238, 2) - 0.5) * 0.35; return 52 * smooth(I.LR * (0.5 + n), I.LR * 0.18, d) + (N.fbm(x / 30, z / 30, 239, 2) - 0.5) * 10 * smooth(I.LR * 0.5, I.LR * 0.3, d);
  }
  if (I.kind === 'cloudspire') {
    const n = (N.fbm(x / 90, z / 90, 233, 2) - 0.5) * 0.3, rough = (N.fbm(x / 40, z / 40, 236, 2) - 0.5) * 14 * smooth(I.LR * 0.4, I.LR * 0.6, d);
    if (I.v === 1) { // a stack of five giant rock drums, each with a ledge
      const t = smooth(I.LR * (1 + n), I.LR * 0.35, d), k = Math.floor(t * 5), f = t * 5 - k; return I.H * (k + smooth(0.7, 1, f)) / 5 + rough;
    }
    if (I.v === 2) { // a fluted column with deep grooves and a sharp pinnacle in the middle of its top
      const dd = d * (1 + 0.2 * Math.sin(ang * 7 + n * 4)); return I.H * smooth(I.LR * (1 + n), I.LR * 0.42, dd) + I.H * 0.06 * smooth(I.LR * 0.16, 0, d) + rough;
    }
    return I.H * smooth(I.LR * (1 + n), I.LR * 0.4, d) + rough;
  }
  if (I.kind === 'mesa') {
    const n = (N.fbm(x / 120, z / 120, 234, 2) - 0.5) * 0.2;
    if (I.v === 1) { const t = smooth(I.LR * (1 + n), I.LR * 0.9, d); return I.H * t + (N.fbm(x / 30, z / 30, 237, 2) - 0.5) * 6 * (1 - t); } // one sheer wall all round
    if (I.v === 2) { const lo = smooth(I.LR * (1 + n), I.LR * 0.92, d), hi = smooth(I.LR * (0.6 + n), I.LR * 0.52, d); return I.H * (0.45 * lo + 0.55 * hi); } // a big lower shelf, then the tall top
    const t = smooth(I.LR * (1 + n), I.LR * 0.72, d), h = I.H * t; return t > 0.98 ? I.H : Math.floor(h / 30) * 30 + smooth(0.6, 1, h / 30 % 1) * 30;
  }
  if (I.kind === 'plaza') {
    // four round tiers, each with ramps up on four sides
    const T = [[I.LR, 0], [I.LR * 0.78, 15], [I.LR * 0.56, 30], [I.LR * 0.34, 45], [I.LR * 0.18, 60]], dx = Math.abs(x - I.x), dz = Math.abs(z - I.z);
    let h = 0; for (let k = 1; k < T.length; k++) if (d < T[k][0]) h = T[k][1]; else { const ed = d - T[k][0]; if (ed < 4) h = Math.max(h, T[k][1] - (T[k][1] - T[k - 1][1]) * ed / 4); }
    if (Math.min(dx, dz) < 12) { const up = (I.LR * 0.97 - d) / (I.LR * 0.97 - I.LR * 0.18) * 60; h = Math.max(Math.min(h, 60), Math.max(0, Math.min(60, up))); }
    return h + 2.5;
  }
  return -1e9;
}
const landAt = (theme, x, z) => { const L = landsOf(theme); if (!L) return null; let best = null, bd = 1e18; for (const I of L) { const d = Math.hypot(x - I.x, z - I.z) / I.R; if (d < bd) { bd = d; best = I; } } return bd < 1.3 ? best : null; };

// ---------- the giant spires: each one its own real shape ----------
// Every spire in a region gets a different one: a straight column, an elbow, a corkscrew, a fork,
// a leaning tower or an hourglass with a wide table on top.
const SPIRE_SHAPES = ['straight', 'elbow', 'twist', 'fork', 'lean', 'hourglass'];
// each spire's own rock: its colour, the colour of its layers, how thick the layers are, and what grows or lies on its ledges
const SPIRE_ROCK = [
  { name: 'granite', rock: '#8d8f96', band: '#7a7c84', top: '#5f8a4a', bandH: 46 },
  { name: 'sandstone', rock: '#c9a878', band: '#b4895a', top: '#a8a05a', bandH: 22 },
  { name: 'basalt', rock: '#4e4c50', band: '#5e5b60', top: '#4f7a42', bandH: 70 },
  { name: 'limestone', rock: '#cfc9bb', band: '#b5ad9c', top: '#6f9a52', bandH: 34 },
  { name: 'ironstone', rock: '#9a5c44', band: '#7c4634', top: '#8a8a4a', bandH: 28 },
  { name: 'slate', rock: '#5d6872', band: '#4e5862', top: '#5a7448', bandH: 18 },
];
const SPIRE_TXT = { straight: 'a sheer straight column of rock', elbow: 'a rock tower bent like an elbow', twist: 'a rock tower twisted like a corkscrew', fork: 'a rock tower that splits into two prongs', lean: 'a huge leaning tower of rock', hourglass: 'an hourglass of rock with a wide table on top' };
// in local units: a = sideways, y = height, b = towards the side the cool place faces. Tubes are rings of rock along a path.
function spireForm(I, Y = 0) {
  const H = I.H, T = [], path = (f, n, rf, sides = 14) => { const pts = [], r = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push(f(t)); r.push(rf(t)); } T.push({ pts, r, sides }); };
  const L3 = (p, q) => t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  const chain = segs => { const pts = []; for (const [f, n] of segs) for (let i = pts.length ? 1 : 0; i <= n; i++) pts.push(f(i / n)); return pts; };
  const fromPts = (pts, rf, sides = 14) => T.push({ pts, r: pts.map((_, i) => rf(i / (pts.length - 1))), sides });
  const cub = (p0, p1, p2, p3) => t => { const u = 1 - t; return [0, 1, 2].map(k => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]); };
  // every spire rolls its own numbers from where it stands, so two of the same kind never match
  let sd = (Math.abs(Math.round(I.x * 7.31 + I.z * 3.17)) % 233280) + 17; const rn = (a, b) => { sd = (sd * 9301 + 49297) % 233280; return a + (b - a) * sd / 233280; };
  const sg = rn(0, 1) < 0.5 ? -1 : 1, th = rn(0.85, 1.18);
  let S;
  switch (I.shape) {
    case 'straight': { // one sheer column with shorter ones leaning on it, and a slow wander up the middle
      const wa = rn(-60, 60), wb = rn(-60, 60), r0 = rn(125, 170) * th, r1 = r0 * rn(0.55, 0.85);
      path(t => [wa * Math.sin(t * 3.14), Y + (H - Y) * t, wb * Math.sin(t * 2.2)], 40, t => r0 + (r1 - r0) * t, 7);
      const nb = 2 + Math.floor(rn(0, 3)), a0 = rn(0, 6.28);
      for (let k = 0; k < nb; k++) { const a = a0 + k * 6.28 / nb + rn(-0.5, 0.5), d = r0 * rn(1.05, 1.4), h = rn(0.25, 0.7), r = rn(40, 70); path(L3([Math.cos(a) * d, Y, Math.sin(a) * d], [Math.cos(a) * d * 0.9, H * h, Math.sin(a) * d * 0.9]), 14, t => r - 8 * t, 6); }
      S = { a: wa * Math.sin(3.14), b: wb * Math.sin(2.2), y: H, r: r1 * 0.8 }; break; }
    case 'elbow': { // up, a hard bend sideways, an arm, then up again
      const yb = H * rn(0.42, 0.64), R = rn(105, 165), L = rn(260, 470), rise = rn(-40, 90), r0 = rn(115, 145) * th, r1 = rn(70, 90);
      const top = Math.max(yb + 2 * R + rise + 40, H);
      fromPts(chain([[L3([0, Y, 0], [0, yb, 0]), Math.ceil((yb - Y) / 30)], [t => { const q = Math.PI * (1 - t / 2); return [R + R * Math.cos(q), yb + R * Math.sin(q), 0]; }, 8], [L3([R, yb + R, 0], [L, yb + R + rise, 0]), 8], [t => { const q = -Math.PI / 2 + t * Math.PI / 2; return [L + R * Math.cos(q), yb + rise + 2 * R + R * Math.sin(q), 0]; }, 8], [L3([L + R, yb + rise + 2 * R, 0], [L + R, top, 0]), Math.max(2, Math.ceil((top - yb - rise - 2 * R) / 30))]]), t => r0 + (r1 - r0) * t);
      S = { a: L + R, b: 0, y: top, r: r1 * 0.85 }; break; }
    case 'twist': { // a corkscrew; how wide, how many turns and which way it winds are its own
      const top = H - 110, cr = rn(80, 140), turns = rn(1.6, 3), sq = rn(0.6, 1), r0 = rn(90, 118) * th, pts = chain([[t => { const q = t * Math.PI * 2 * turns; return [cr * (Math.cos(q) - 1), Y + (top - Y) * t, sg * cr * Math.sin(q) * sq]; }, 64]]), e = pts[pts.length - 1];
      for (let k = 1; k <= 4; k++) pts.push([e[0], top + 110 * k / 4, e[2]]);
      fromPts(pts, t => r0 - 32 * t); S = { a: e[0], b: e[2], y: H, r: 64 }; break; }
    case 'fork': { // a thick trunk that splits into prongs of different heights
      const ys = H * rn(0.45, 0.62), r0 = rn(135, 165) * th, np = rn(0, 1) < 0.35 ? 3 : 2, a0 = rn(0, 6.28); let best = null;
      path(L3([0, Y, 0], [0, ys + 40, 0]), 30, t => r0 - 30 * t);
      for (let k = 0; k < np; k++) {
        const a = a0 + k * 6.28 / np + rn(-0.4, 0.4), d = rn(170, 240), hy = k === 0 ? H : H * rn(0.68, 0.88), px = Math.cos(a) * d, pz = Math.sin(a) * d, rr = rn(85, 105);
        fromPts(chain([[cub([0, ys - 20, 0], [0, ys + 120, 0], [px, ys + 110, pz], [px, ys + (hy - ys) * 0.75, pz]), 18], [L3([px, ys + (hy - ys) * 0.75, pz], [px, hy, pz]), 4]]), t => rr - 40 * t);
        if (k === 0) best = { a: px, b: pz, y: hy, r: (rr - 40) * 0.9 };
      }
      S = best; break; }
    case 'lean': { // one huge tower leaning over, sometimes with a bow in it
      const lx = rn(220, 420), bow = rn(-90, 90), e = [lx, H - 40, 0], r0 = rn(145, 185) * th, r1 = rn(85, 105);
      path(t => [lx * t + bow * Math.sin(t * 3.14), Y + (H - 40 - Y) * t, bow * 0.6 * Math.sin(t * 3.14)], 44, t => r0 + (r1 - r0) * t);
      const tilt = Math.atan2(lx, H - 40 - Y); S = { a: e[0], b: 0, y: H - 40 + r1 * Math.sin(tilt) * 1.15 + 4, r: r1 * 0.88, crown: 60 }; break; }
    default: { // hourglass: wide foot, thin waist, then a table hanging out over everything
      const wt = rn(0.32, 0.55), wr = rn(58, 88), fr = rn(90, 130), tr = rn(120, 175), ex = rn(1.8, 2.6);
      path(L3([0, Y, 0], [0, H, 0]), 56, t => t < wt ? wr + fr * (1 - t / wt) ** 2 : wr + tr * ((t - wt) / (1 - wt)) ** ex, 16);
      S = { a: 0, b: 0, y: H, r: (wr + tr) * 0.88 }; }
  }
  // and it faces its own way
  const yw = rn(-0.9, 0.9), cy = Math.cos(yw), sy = Math.sin(yw), rot = p => [p[0] * cy - p[2] * sy, p[1], p[0] * sy + p[2] * cy];
  for (const tb of T) tb.pts = tb.pts.map(rot);
  [S.a, , S.b] = rot([S.a, 0, S.b]);
  return { tubes: T, S };
}
// a tube of rough rock along a path: rings with a bumpy edge, flat faces (it looks cut by hand), a flat cap at the end
function rockTube(mb, W, tube, colFn, R, seed, capCol) {
  const { pts, r, sides } = tube, P = pts.map(W), n = P.length, rings = [];
  const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], nrm = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  let u = null;
  for (let i = 0; i < n; i++) {
    const t = nrm(sub(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]));
    if (!u) u = nrm(cross(t, Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])); else { const k = dot(u, t); u = nrm([u[0] - t[0] * k, u[1] - t[1] * k, u[2] - t[2] * k]); }
    const v = cross(t, u), ring = [];
    // crags and bulges that run round and up the rock, and every so often a jutting ledge
    const ledge = R(i, seed + 5) < 0.11 && i > 2 && i < n - 3 ? 1.13 : R(i - 1, seed + 5) < 0.11 && i > 3 && i < n - 2 ? 1.05 : 1;
    for (let k = 0; k < sides; k++) { const a = k / sides * 6.2832, rr = r[i] * ledge * (1 + 0.1 * Math.sin(a * 2 + i * 0.21 + seed) + 0.07 * Math.sin(a * 5 - i * 0.43 + seed * 2) + 0.05 * Math.sin(a * 9 + i * 0.9) + 0.07 * (R(i * 31 + k, seed) - 0.5)); ring.push([P[i][0] + (u[0] * Math.cos(a) + v[0] * Math.sin(a)) * rr, P[i][1] + (u[1] * Math.cos(a) + v[1] * Math.sin(a)) * rr, P[i][2] + (u[2] * Math.cos(a) + v[2] * Math.sin(a)) * rr]); }
    rings.push({ c: P[i], t, u, v, ring });
  }
  for (let i = 0; i + 1 < n; i++) for (let k = 0; k < sides; k++) { const A = rings[i].ring[k], B = rings[i].ring[(k + 1) % sides], C2 = rings[i + 1].ring[(k + 1) % sides], D = rings[i + 1].ring[k]; const u1 = sub(B, A), v1 = sub(D, A), nn = nrm(cross(u1, v1)); mb.quad(A, B, C2, D, colFn((A[1] + C2[1]) / 2, i, k, nn[1])); if (nn[1] > 0.55) (rings.ups = rings.ups || []).push([(A[0] + B[0] + C2[0] + D[0]) / 4, (A[1] + B[1] + C2[1] + D[1]) / 4, (A[2] + B[2] + C2[2] + D[2]) / 4]); }
  const e = rings[n - 1]; for (let k = 0; k < sides; k++) mb.tri(e.c, e.ring[k], e.ring[(k + 1) % sides], capCol);
  return rings;
}
// the face of a spire: big flat slabs of rock set round the core at slight angles, some sticking out like pillars, some
// turned on the slant, with gaps between them that show the dark core as cracks and chimneys. Grass or snow on the slab
// tops, ivy patches on the faces (ice crystals in the cold) and now and then an old wooden scaffold bolted on.
function slabSkin(mb, dmb, rings, r0, o) {
  const { R, seed } = o, n = rings.length, step = 2, C = h => hex(h), d3 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  const ivy = ['#3f7a32', '#4f8a3a', '#5e9a44', '#46803a'].map(C), ice = [0.8, 0.92, 1, 0.85], wood = C('#6a3a2a');
  let reach = 0;
  for (let i = 1; i + 1 < n; i += step) {
    const g = rings[i], r = r0[i], h0 = d3(rings[Math.min(n - 1, i + step)].c, g.c) || 30, N = Math.max(4, Math.min(10, Math.round(6.2832 * r / 62)));
    for (let k = 0; k < N; k++) {
      const q = i * 31 + k, a = (k + R(q, seed) * 0.3) / N * 6.2832 + i * 0.4;
      if (R(q, seed + 1) < 0.08) continue; // a gap: a dark chimney up the rock
      const ca = Math.cos(a), sa = Math.sin(a), oD = [g.u[0] * ca + g.v[0] * sa, g.u[1] * ca + g.v[1] * sa, g.u[2] * ca + g.v[2] * sa];
      const tg = [-g.u[0] * sa + g.v[0] * ca, -g.u[1] * sa + g.v[1] * ca, -g.u[2] * sa + g.v[2] * ca], t = g.t;
      const w = 6.2832 * r / N * (0.9 + R(q, seed + 2) * 0.22), h = h0 * (1.3 + R(q, seed + 3) * 1.4), d = r * (0.22 + R(q, seed + 4) * 0.34);
      const cr = r * 0.78 + d * 0.2 + (R(q, seed + 5) - 0.5) * 0.24 * r, off = (h - h0) * 0.5;
      const ctr = [g.c[0] + oD[0] * cr + t[0] * off, g.c[1] + oD[1] * cr + t[1] * off, g.c[2] + oD[2] * cr + t[2] * off];
      if (o.avoid && o.avoid(ctr, w, h)) continue;
      // big upright blocks, stepping in and out; now and then one turned 45 degrees like a wedge
      const tw = R(q, seed + 6) < 0.05 ? (R(q, seed + 7) < 0.5 ? -0.785 : 0.785) : (R(q, seed + 7) - 0.5) * 0.05, ln = (R(q, seed + 8) - 0.5) * 0.05;
      const c1 = Math.cos(tw), s1 = Math.sin(tw), ex = tg.map((x, j) => x * c1 + t[j] * s1), ey1 = tg.map((x, j) => -x * s1 + t[j] * c1);
      const c2 = Math.cos(ln), s2 = Math.sin(ln), ey = ey1.map((x, j) => x * c2 + oD[j] * s2), ez = ey1.map((x, j) => -x * s2 + oD[j] * c2);
      if (ctr[1] + Math.abs(ey[1]) * h * 0.5 + Math.abs(ex[1]) * w * 0.5 > o.topY - 3) continue; // keep the summit clear
      const A = [...ex, ...ey, ...ez], up = ey[1] > 0.7;
      let col = R(q, seed + 9) < 0.12 ? o.band : o.rock; col = shadeC(col, 0.84 + R(q, seed + 10) * 0.2); col = [col[0], col[1], col[2], 0.991]; // painted with the speckled rock texture
      mb.push(ctr, A); dmb.push(ctr, A);
      mb.box(-w / 2, -h / 2, -d / 2, w / 2, h / 2, d / 2, col);
      if (up && R(q, seed + 11) < 0.65) mb.box(-w / 2 + 0.4, h / 2, -d / 2 + 0.4, w / 2 - 0.4, h / 2 + 1.1, d / 2 - 0.4, shadeC(o.top, 0.92 + R(q, seed + 12) * 0.1)); // grass or snow on top
      if (!o.cold && R(q, seed + 13) < 0.24) { const m = 3 + Math.floor(R(q, seed + 14) * 5); for (let j = 0; j < m; j++) { const px = (R(q + j, seed + 15) - 0.5) * w * 0.8, py = (R(q + j, seed + 16) - 0.3) * h * 0.6, sz = 2.5 + R(q + j, seed + 17) * 4, z = d / 2 + 0.08; dmb.quad([px - sz, py, z], [px, py - sz, z], [px + sz, py, z], [px, py + sz, z], ivy[(q + j) % 4]); } } // ivy patches
      if (o.cold && up && R(q, seed + 18) < 0.3) for (let j = 0; j < 2 + Math.floor(R(q, seed + 19) * 3); j++) { const sz = 2 + R(q + j, seed + 20) * 4; dmb.push([(R(q + j, seed + 21) - 0.5) * w * 0.8, h / 2 + sz * 0.6, (R(q + j, seed + 22) - 0.2) * d * 0.6], M4.mul3(M4.rotZ(0.785 + R(q + j, seed + 23) * 0.4), M4.rotX(0.62))); dmb.box(-sz, -sz, -sz, sz, sz, sz, ice, false, true); dmb.pop(); } // ice crystals
      if (up && o.woodLeft > 0 && R(q, seed + 24) < 0.06) { o.woodLeft--; const z = d / 2 + 1.4, hh = Math.min(h * 0.35, 18); for (const x of [-w * 0.3, w * 0.3]) dmb.box(x - 0.7, -hh, z - 0.7, x + 0.7, hh, z + 0.7, wood); dmb.box(-w * 0.36, hh * 0.4 - 0.6, z - 0.6, w * 0.36, hh * 0.4 + 0.6, z + 0.6, shadeC(wood, 1.1)); dmb.push([0, -hh * 0.2, z], M4.rotZ(Math.atan2(hh * 1.2, w * 0.6))); dmb.box(-w * 0.34, -0.5, -0.5, w * 0.34, 0.5, 0.5, shadeC(wood, 0.9)); dmb.pop(); } // an old wooden scaffold
      mb.pop(); dmb.pop();
      reach = Math.max(reach, (ctr[0] - o.cx) * o.dx + (ctr[2] - o.cz) * o.dz + Math.max(w, h, d) * 0.5);
    }
  }
  return reach;
}

// ---------- mountain tops ----------
// an uneven rocky top: knolls, dips and outcrops instead of a flat lid. Returns the ground height at any x, z on it.
function summitGround(mb, dmb, c, r, seed, o) {
  const amp = Math.min(15, 4 + r * 0.13), ph = [0, 1, 2, 3, 4, 5].map(k => (Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453 % 1 + 1) % 1 * 6.2832);
  const kx = Math.cos(ph[4]) * r * 0.3, kz = Math.sin(ph[4]) * r * 0.3; // a knoll off to one side
  const hAt = (x, z) => { const dx = x - c[0], dz = z - c[2], d = Math.hypot(dx, dz) / r; if (d >= 1) return c[1] + 0.2; const e = 1 - d * d;
    const b = 0.5 + 0.22 * Math.sin(dx / r * 5.1 + ph[0]) * Math.cos(dz / r * 4.3 + ph[1]) + 0.16 * Math.sin((dx + dz) / r * 9.7 + ph[2]) + 0.1 * Math.cos((dx - dz) / r * 15 + ph[3]);
    const kn = Math.exp(-((dx - kx) ** 2 + (dz - kz) ** 2) / (r * r * 0.08)) * 0.7;
    return c[1] + 0.2 + amp * e * Math.max(0, b + kn); };
  const NR = 7, NA = 28, P = [];
  for (let i = 0; i <= NR; i++) for (let k = 0; k < NA; k++) { const rr = i / NR * r * 1.0, a = k / NA * 6.2832 + (i % 2) * 0.11, x = c[0] + Math.cos(a) * rr, z = c[2] + Math.sin(a) * rr; P.push([x, hAt(x, z), z]); }
  const at = (i, k) => P[i * NA + ((k % NA) + NA) % NA];
  const put = (A, B, Cc, col) => { const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [Cc[0] - A[0], Cc[1] - A[1], Cc[2] - A[2]], ny = u[2] * v[0] - u[0] * v[2]; if (ny >= 0) mb.tri(A, B, Cc, col); else mb.tri(A, Cc, B, col); };
  const colAt = (A, Cc, M, q) => { const steep = Math.abs(Cc[1] - A[1]) / (Math.hypot(Cc[0] - A[0], Cc[2] - A[2]) + 0.1) > 0.5;
    const n = Math.sin(M[0] * 0.07 + ph[5]) * Math.cos(M[2] * 0.06 + ph[0]) + Math.sin((M[0] + M[2]) * 0.13 + ph[1]) * 0.4 + (o.R(q, seed + 3) - 0.5) * 0.25;
    if (steep || n > 0.7) return shadeC(o.rock, 0.82 + o.R(q, seed + 4) * 0.22);
    return shadeC(o.top, 0.88 + o.R(q, seed + 5) * 0.16); };
  let q = 0;
  for (let i = 0; i < NR; i++) for (let k = 0; k < NA; k++) { const A = at(i, k), B = at(i, k + 1), Cc = at(i + 1, k + 1), D = at(i + 1, k); q++; const col = colAt(A, Cc, [(A[0] + B[0] + Cc[0] + D[0]) / 4, (A[1] + B[1] + Cc[1] + D[1]) / 4, (A[2] + B[2] + Cc[2] + D[2]) / 4], q); put(A, B, Cc, col); put(A, Cc, D, col); }
  // outcrops: tilted blocks of rock breaking through, and loose boulders
  const no = 2 + Math.floor(o.R(seed, 7) * 3);
  for (let t = 0; t < no; t++) { const a = o.R(t, seed + 8) * 6.2832, d = r * (0.35 + o.R(t, seed + 9) * 0.45), x = c[0] + Math.cos(a) * d, z = c[2] + Math.sin(a) * d, y = hAt(x, z), w = 2.5 + o.R(t, seed + 10) * 4, h = 2 + o.R(t, seed + 11) * 5;
    if (o.keep && o.keep.some(p => Math.hypot(p[0] - x, p[2] - z) < p[3] + w + 2)) continue;
    mb.push([x, y, z], M4.mul3(M4.rotY(a), M4.rotZ((o.R(t, seed + 12) - 0.5) * 0.5))); mb.box(-w, -2, -w * 0.7, w, h, w * 0.7, [...shadeC(o.rock, 0.8 + o.R(t, seed + 13) * 0.2).slice(0, 3), 0.991]); mb.pop(); }
  for (let t = 0; t < 10; t++) { const a = o.R(t, seed + 14) * 6.2832, d = r * (0.2 + o.R(t, seed + 15) * 0.75), x = c[0] + Math.cos(a) * d, z = c[2] + Math.sin(a) * d; if (o.keep && o.keep.some(p => Math.hypot(p[0] - x, p[2] - z) < p[3] + 2)) continue; dmb.ico(x, hAt(x, z) + 0.3, z, 0.6 + o.R(t, seed + 16) * 1.4, 0, () => shadeC(o.rock, 0.75 + o.R(t, seed + 17) * 0.25)); }
  return hAt;
}
// a small wooden cabin, each one its own size, wood, roof and chimney. p = the middle of its floor on the ground, yaw = which way the door faces.
// gAt gives the ground height so a stone base fills in under it on uneven ground.
function cabin(mb, dmb, p, yaw, seed, R, gAt, cold) {
  const r = k => R(k, seed), C = h => hex(h);
  const W = 7 + r(1) * 4, D = 6 + r(2) * 3, Hw = 3.2 + r(3) * 0.8, pitch = 0.5 + r(4) * 0.35, logH = 0.42 + r(5) * 0.12;
  const woods = ['#7a4e30', '#8a5a36', '#6a4428', '#9a6a40', '#5e3f2a', '#84603e'], roofs = ['#4a3a34', '#6a3a2e', '#3e4a4e', '#5a5040', '#7a4a32', '#4a4038'];
  const wood = C(woods[Math.floor(r(6) * 6)]), roof = C(roofs[Math.floor(r(7) * 6)]), stone = C('#7c7a76'), glass = glowC(C('#ffd89a'));
  const cy = Math.cos(yaw), sy = Math.sin(yaw), wp = (x, z) => [p[0] + x * cy + z * sy, p[2] - x * sy + z * cy];
  let lo = 1e9, hi = -1e9; for (const [x, z] of [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2], [0, 0]]) { const [wx, wz] = wp(x, z), g = gAt(wx, wz); lo = Math.min(lo, g); hi = Math.max(hi, g); }
  const fy = hi + 0.4, M = M4.rotY(yaw), base = [p[0], fy, p[2]];
  mb.push(base, M); dmb.push(base, M);
  mb.box(-W / 2 - 0.4, lo - fy - 3, -D / 2 - 0.4, W / 2 + 0.4, 0, D / 2 + 0.4, [...stone.slice(0, 3), 0.991]); // stone base down into the rock
  mb.box(-W / 2, 0, -D / 2, W / 2, 0.25, D / 2, shadeC(wood, 1.1)); // floor
  // log walls, the door gap on the front (+z), a window on each side
  const dw = 1.1, dh = 2.2, nL = Math.ceil(Hw / logH);
  for (let i = 0; i < nL; i++) { const y0 = 0.25 + i * logH, y1 = Math.min(Hw, y0 + logH), sh = i % 2 ? 0.92 : 1.04, col = shadeC(wood, sh * (0.95 + r(20 + i) * 0.1)), ov = 0.35;
    mb.box(-W / 2 - ov, y0, -D / 2, W / 2 + ov, y1, -D / 2 + 0.4, col); // back
    if (y0 < dh) { mb.box(-W / 2 - ov, y0, D / 2 - 0.4, -dw, y1, D / 2, col); mb.box(dw, y0, D / 2 - 0.4, W / 2 + ov, y1, D / 2, col); } else mb.box(-W / 2 - ov, y0, D / 2 - 0.4, W / 2 + ov, y1, D / 2, col); // front
    for (const sx of [-1, 1]) { const x0 = sx < 0 ? -W / 2 : W / 2 - 0.4; if (y0 > 1.1 && y0 < 2.2) { mb.box(x0, y0, -D / 2 - ov, x0 + 0.4, y1, -0.6, col); mb.box(x0, y0, 0.6, x0 + 0.4, y1, D / 2 + ov, col); } else mb.box(x0, y0, -D / 2 - ov, x0 + 0.4, y1, D / 2 + ov, col); } }
  for (const sx of [-1, 1]) { const x = sx * (W / 2 + 0.02); dmb.quad([x, 1.15, -0.6], [x, 1.15, 0.6], [x, 2.15, 0.6], [x, 2.15, -0.6], glass); dmb.quad([x, 1.15, 0.6], [x, 1.15, -0.6], [x, 2.15, -0.6], [x, 2.15, 0.6], glass); }
  dmb.box(-dw, 0.25, D / 2 - 0.1, dw, dh, D / 2 + 0.05, shadeC(wood, 0.6), true, true); // the door
  // gable ends and the roof
  const rh = (W / 2) * pitch, top = Hw + rh;
  for (const z of [-D / 2, D / 2 - 0.4]) for (let i = 0; i < Math.ceil(rh / logH); i++) { const y0 = Hw + i * logH, w = (W / 2) * (1 - (i + 0.5) * logH / rh); if (w > 0.3) mb.box(-w, y0, z, w, y0 + logH, z + 0.4, shadeC(wood, i % 2 ? 0.92 : 1.02)); }
  const ov = 0.8, sl = Math.hypot(W / 2 + ov, (W / 2 + ov) * pitch);
  for (const sx of [-1, 1]) { mb.push([sx * (W / 4 + ov / 2), Hw + rh / 2 - ov * pitch / 2 + 0.25, 0], M4.rotZ(-sx * Math.atan(pitch))); mb.box(-sl / 2, -0.15, -D / 2 - ov, sl / 2, 0.15, D / 2 + ov, roof); if (cold) mb.box(-sl / 2 + 0.1, 0.15, -D / 2 - ov + 0.1, sl / 2 - 0.1, 0.45, D / 2 + ov - 0.1, C('#eef2f6')); mb.pop(); }
  mb.box(-0.2, top - 0.1, -D / 2 - ov, 0.2, top + 0.2, D / 2 + ov, shadeC(roof, 0.8)); // ridge
  const chx = (r(8) < 0.5 ? -1 : 1) * W * (0.2 + r(9) * 0.15), chz = (r(10) - 0.5) * D * 0.5;
  mb.box(chx - 0.55, Hw - 1, chz - 0.55, chx + 0.55, top + 1.2 + r(11) * 1.2, chz + 0.55, [...shadeC(stone, 0.9).slice(0, 3), 0.991]); // chimney
  // a step and a little porch light
  mb.box(-dw - 0.4, -0.5, D / 2, dw + 0.4, 0.1, D / 2 + 1.2, shadeC(wood, 0.85));
  dmb.ico(dw + 0.6, dh + 0.3, D / 2 + 0.25, 0.22, 0, () => glass);
  mb.pop(); dmb.pop();
  return { p: [p[0], fy, p[2]], top, light: [p[0], fy + Hw - 0.5, p[2]], spec: { W, D, Hw, pitch, logH, dw, dh, wood, roof, chx, chz, chTop: top + 1.2 + r(11) * 1.2, cold: !!cold, lo: lo - fy, yaw } };
}

// a cabin in meshes of its own, solid on its own, so the detailed world (js/detail-structs.js, 'mcabin') can stand in for it
function cabinApart(gl, st, s, p, yaw, seed, R, gAt, cold) {
  const cmb = new MeshBuilder().collect(), cdmb = new MeshBuilder(), cab = cabin(cmb, cdmb, p, yaw, seed, R, gAt, cold);
  const c = { key: s.key + ':cab' + ((s.cabs || []).length), type: 'mcabin', x: cab.p[0], y: cab.p[1], z: cab.p[2], rot: yaw, seed, spec: cab.spec, lights: [], mesh: cmb.build(gl), deco: cdmb.build(gl) };
  st.grid.add(cmb.tris, c); (s.cabs = s.cabs || []).push(c); return cab;
}
// ---------- building them ----------
function buildLandIsles(gl, st, T, theme) {
  const out = []; let n = 0;
  for (const I of landsOf(theme) || []) {
    if (I.kind === 'hub') { n++; continue; } // Berekor's plaza island is built by its own code
    if (I.kind === 'special') { const s = specialLift(gl, st, T, I, n++); if (s) out.push(s); continue; }
    out.push(buildLand(gl, st, T, I, n++)); if (I.H > 100 && !I.shape) out.push(landFar(gl, T, I));
  }
  return out;
}
// build a special landmark big: everything its builder makes is blown up SPECIAL_BIG times round the island's middle
function buildSpecialBig(build, T, sp) {
  const B = bigStart(T, sp); let s; try { s = build(); } finally { MeshBuilder.BIG = null; }
  return bigEnd(s, B);
}
function bigStart(T, sp) { const S = sp.bigS || 1; if (S === 1) return null; const B = { c: [sp.gx ?? sp.x, T.h(sp.x, sp.z), sp.gz ?? sp.z], s: S, sp }; MeshBuilder.BIG = B; return B; }
function bigEnd(s, B) {
  MeshBuilder.BIG = null; if (s && B && B.sp) landSpecialTop(B.sp, s);
  if (!s || !B) return s; const S = B.s, sc = p => MeshBuilder.scaleAt(B, p);
  for (const it of s.items || []) it.p = sc(it.p);
  for (const l of s.lights || []) { l.p = sc(l.p); l.r *= S; }
  for (const t of s.triggers || []) { t.p = sc(t.p); if (t.r) t.r *= S; if (t.h) t.h *= S; if (t.back) t.back = sc(t.back); }
  for (const g of s.signs || []) g.p = sc(g.p);
  [s.x, , s.z] = sc([s.x, 0, s.z]); s.rad = (s.rad || 40) * S; s.far = Math.max(s.far || 0, 6500); landSpecialTop(B.sp, s); return s;
}
// remember the highest treasure of a special landmark: its elevator goes up there
function landSpecialTop(sp, s) {
  for (const th in SPECIAL_GROUPS) for (const g of SPECIAL_GROUPS[th]) if (g.list.includes(sp)) { const I = (landsOf(th) || []).find(q => q.sps === g.list), hi = (s.items || []).reduce((a, it) => !a || it.p[1] > a[1] ? it.p : a, null); if (I && hi && (!I.topP || hi[1] > I.topP[1])) I.topP = [...hi]; }
}
// a shooting elevator up the side of a special landmark, to its highest treasure
function specialLift(gl, st, T, I, idx) {
  const mb = new MeshBuilder().collect(), dmb = new MeshBuilder(), s = { key: 'L:' + I.id, items: [], lights: [], triggers: [], label: null, x: I.x, z: I.z, far: 6500, rad: I.R, signs: [], spots: [] };
  const H = landHelpers(mb, dmb, s, '#ffd27a'), dl = Math.hypot(I.x, I.z) || 1, ux = -I.x / dl, uz = -I.z / dl, pr = I.flat + 14, pb = [I.x + ux * pr, 0, I.z + uz * pr]; pb[1] = Math.max(T.h(pb[0], pb[2]), SEA) + 0.3;
  const top = I.topP; s.spots.push({ kind: 'lift', name: 'Elevator', p: [pb[0] + uz * 5, pb[1] + 2, pb[2] - ux * 5] });
  if (top && top[1] > pb[1] + 15) {
    const hi = top[1] + 10; H.pad(pb, hi - pb[1], 'Shooting elevator: up to the top of ' + I.name);
    H.lift(pb, [[pb[0], pb[1] + 2, pb[2]], [pb[0], hi, pb[2]], [top[0], hi, top[2]], [top[0], top[1] + 1.5, top[2]]]);
    s.spots.push({ kind: 'summit', name: 'Top of ' + I.name, p: [top[0], top[1] + 1.5, top[2]] });
  } else s.spots.length = 0;
  s.mesh = mb.build(gl); s.deco = dmb.build(gl); st.grid.add(mb.tris, s); return s;
}
// the landmark's rock as one mesh, so it shows from far away (the land itself is only made close to you)
function landFar(gl, T, I) {
  const mb = new MeshBuilder(), NA = 64, NR = 36, P = [], RR = I.LR * 1.08;
  for (let r = 0; r <= NR; r++) for (let a = 0; a < NA; a++) { const rr = (r / NR) * RR, th = a / NA * 6.2832, x = I.x + Math.cos(th) * rr, z = I.z + Math.sin(th) * rr; P.push([x, Math.max(T.info(x, z).h, SEA - 1) - 3.5, z]); }
  const at = (r, a) => P[r * NA + ((a % NA) + NA) % NA];
  for (let r = 0; r <= NR; r++) for (let a = 0; a < NA; a++) {
    const p = at(r, a), q0 = at(Math.max(0, r - 1), a), q1 = at(Math.min(NR, r + 1), a), w0 = at(r, a - 1), w1 = at(r, a + 1);
    const u = [q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]], v = [w1[0] - w0[0], w1[1] - w0[1], w1[2] - w0[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (r === 0) n = [0, 1, 0]; if (n[1] < 0) n = n.map(k => -k); const l = Math.hypot(...n) || 1;
    mb.vert(p, [n[0] / l, n[1] / l, n[2] / l], vertexColor(T, p[0], p[2], p[1] + 3.5, n[1] / l));
  }
  for (let r = 0; r < NR; r++) for (let a = 0; a < NA; a++) { const A = r * NA + a, B = r * NA + (a + 1) % NA, C = (r + 1) * NA + a, D = (r + 1) * NA + (a + 1) % NA; mb.i.push(A, B, C, C, B, D); }
  return { key: 'Lfar:' + I.id, items: [], lights: [], triggers: [], label: null, x: I.x, z: I.z, far: 7500, rad: RR, mesh: mb.build(gl) };
}
// glowing elevator pads and the lifts that shoot you along a path
function landHelpers(mb, dmb, s, col) {
  const C = h => hex(h), liftCol = C(col);
  return {
    pad(p, tube, txt) {
      mb.cyl(p[0], p[1] - 0.6, p[2], 3.2, 3.4, 0.75, 20, C('#4a4e58'));
      dmb.cyl(p[0], p[1] + 0.16, p[2], 2.6, 2.6, 0.04, 20, glowC(liftCol));
      for (let k = 0; k < 8; k++) { const a = k / 8 * 6.2832; dmb.box(p[0] + Math.cos(a) * 2.9 - 0.2, p[1] + 0.1, p[2] + Math.sin(a) * 2.9 - 0.2, p[0] + Math.cos(a) * 2.9 + 0.2, p[1] + 0.25, p[2] + Math.sin(a) * 2.9 + 0.2, glowC(C('#ffffff')), false, true); }
      if (tube > 0) {
        dmb.cyl(p[0], p[1], p[2], 2.3, 2.3, tube, 18, [0.6, 0.9, 1, 0.16], false);
        for (let y = 6; y < tube; y += 9) dmb.cyl(p[0], p[1] + y, p[2], 2.42, 2.42, 0.45, 18, glowC(liftCol), false);
        for (const a of [0.8, 2.4, 3.9, 5.5]) dmb.cyl(p[0] + Math.cos(a) * 2.5, p[1], p[2] + Math.sin(a) * 2.5, 0.18, 0.18, tube, 5, C('#5a5e68'), false);
      }
      if (txt) s.signs.push({ p: [p[0], p[1] + 4, p[2]], t: txt });
    },
    lift(p, path, name) { s.triggers.push({ lift: true, p: [p[0], p[1] + 1, p[2]], r: 2.6, path, name }); },
    arc(a, b, up) { const pts = []; for (let k = 1; k <= 24; k++) { const t = k / 24; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 4 * up * t * (1 - t), a[2] + (b[2] - a[2]) * t]); } return pts; },
  };
}
// where teleporting to a cool place puts you: its middle, but the arcade's claw machine stands there, so nearer the back
const PLACE_STAND = kind => kind === 'arcade' ? 0.28 : 0.5;
function buildLand(gl, st, T, I, idx) {
  const mb = new MeshBuilder().collect(), dmb = new MeshBuilder(), C = h => hex(h), R = (a, b) => T.N.hash(a, b, 3100 + idx * 13);
  const s = { key: 'L:' + I.id, items: [], lights: [], triggers: [], label: null, x: I.x, z: I.z, far: 7000, rad: (I.LR || 160) + 60, signs: [], spots: [] };
  const [dx, dz] = LAND_DIRS[I.dir], rot = M4.rotY(Math.atan2(-dz, dx)), cx = I.x, cz = I.z, gAt = (x, z) => Math.max(T.h(x, z), SEA);
  const along = (r, y) => [cx + dx * r, y, cz + dz * r];
  const sideOff = (p, k) => [p[0] - dz * k, p[1], p[2] + dx * k];
  const { pad, lift, arc } = landHelpers(mb, dmb, s, I.kind === 'volcano' ? '#ffb347' : I.kind === 'floating' ? '#9fffd0' : '#7fe0ff');
  const DS = 1.6; // the cool places are built this much bigger than normal

  if (I.kind === 'plaza') {
    // the plaza you start on: giant round tiers with ramps; a fountain, pillars and lamps on top; an elevator up from the beach
    const top = I.H + 2.5, stone = C('#d8d0c0'), gold = C('#e8b84a');
    mb.cyl(cx + 40, top, cz + 40, 9, 9, 1.4, 28, stone); dmb.cyl(cx + 40, top + 1.0, cz + 40, 8, 8, 0.5, 28, [0.45, 0.8, 1, 0.8]); mb.cyl(cx + 40, top, cz + 40, 1.4, 1, 6, 10, stone); dmb.sph([cx + 40, top + 6.6, cz + 40], 1.4, 10, [0.6, 0.9, 1, 0.35], 0);
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832, px = cx + Math.cos(a) * (I.LR * 0.18 - 8), pz = cz + Math.sin(a) * (I.LR * 0.18 - 8); mb.cyl(px, top, pz, 1.6, 1.4, 16, 12, stone); mb.box(px - 2.2, top + 16, pz - 2.2, px + 2.2, top + 17.4, pz + 2.2, stone); dmb.sph([px, top + 18.4, pz], 1, 8, glowC(gold), 0); }
    for (const [ax, az] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) for (let k = 1; k <= 4; k++) { const r = I.LR * (0.18 + k * 0.19) - 6, lx = cx + ax * r - az * 14, lz = cz + az * r + ax * 14; for (const sd of [1, -1]) { const qx = cx + ax * r - az * 14 * sd, qz = cz + az * r + ax * 14 * sd, gy = gAt(qx, qz); dmb.cyl(qx, gy, qz, 0.25, 0.2, 6, 6, C('#3a3c40')); dmb.sph([qx, gy + 6.3, qz], 0.6, 6, glowC(C('#ffd27a')), 0); } void lx; void lz; }
    const pb = along(I.LR + 30, 0); pb[1] = gAt(pb[0], pb[2]) + 0.3; const tp = [cx + dx * 30, top + 1.5, cz + dz * 30];
    pad(pb, top + 6 - pb[1], 'Shooting elevator: up to the plaza'); lift(pb, [[pb[0], pb[1] + 2, pb[2]], [pb[0], top + 6, pb[2]], [tp[0], top + 6, tp[2]], tp]);
    const dn = sideOff(along(60, top), 10); pad(dn, 0, 'Down to the beach'); const ob = sideOff(pb, 8); ob[1] = gAt(ob[0], ob[2]) + 1.5; lift(dn, [[dn[0], top + 4, dn[2]], [ob[0], top + 4, ob[2]], ob]);
    s.lights.push({ p: [cx + 40, top + 6, cz + 40], r: 40, c: [1, 0.9, 0.7] });
    s.spots.push({ kind: 'plaza', name: I.name, p: [cx + 20, top + 1.5, cz + 20] }, { kind: 'lift', name: 'Elevator', p: sideOff([pb[0], pb[1] + 2, pb[2]], 5) });
  } else if (I.kind === 'floating') {
    // giant rocks floating over the island, climbing higher and higher; hop pads between them; the cool place on the middle one
    // the isles float above the everyday clouds (their tops reach ~480 m) but stay under the thunderstorm tops (640 m and up)
    const base = gAt(cx, cz), fl = [], N = 7, grass = C(theme0(T).g), rock = C(theme0(T).rock);
    for (let k = 0; k < N; k++) { const a = I.dir * 1.57 + k * 0.95, d = 90 + k * 55, r = k === 3 ? 70 : 38 + R(k, 1) * 34; fl.push({ x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d, y: base + 500 + k * 20, r }); }
    fl.forEach((f, k) => {
      const top = f.y, r = f.r;
      const rim = floatIsle(mb, dmb, f.x, f.z, top, r, (k + idx) % 4, k * 31 + idx * 7, R, grass, rock); f.rim = rim;
      // trees, bushes and boulders: tiered pines, round leafy trees, low bushes (only round the edge of the isle with the cool place)
      for (let t = 0; t < 11; t++) { const a = R(k, t + 5) * 6.28, dd = r * (k === 3 ? 0.72 + 0.2 * R(t, k + 2) : 0.15 + 0.72 * R(t, k + 2)); const tx = f.x + Math.cos(a) * dd, tz = f.z + Math.sin(a) * dd, y0 = top + 0.15, sc = 1.2 + R(t, k) * 1.4, kind = Math.floor(R(t, k + 60) * 4);
        if (kind === 0) { dmb.cyl(tx, y0, tz, 0.3 * sc, 0.22 * sc, 2.2 * sc, 6, C('#5a3e2a')); for (let q = 0; q < 3; q++) dmb.cone(tx, y0 + (1.6 + q * 1.5) * sc, tz, (2.4 - q * 0.65) * sc, (2.6 - q * 0.3) * sc, 7, shadeC(C('#3f6b3c'), 0.85 + q * 0.07 + R(t, q) * 0.08)); }
        else if (kind === 1) { dmb.cyl(tx, y0, tz, 0.32 * sc, 0.24 * sc, 3.2 * sc, 6, C('#6a4a32')); for (let q = 0; q < 3; q++) { const b = q * 2.1 + t; dmb.ico(tx + Math.cos(b) * 0.9 * sc, y0 + (3.6 + R(q, t) * 0.8) * sc, tz + Math.sin(b) * 0.9 * sc, (1.5 + R(t, q + 3) * 0.6) * sc, 1, () => shadeC(grass, 0.72 + R(q, t + 7) * 0.2)); } }
        else if (kind === 2) dmb.ico(tx, y0 + 0.5 * sc, tz, 1.1 * sc, 1, () => shadeC(grass, 0.68 + R(t, 9) * 0.15));
        else dmb.ico(tx, y0 + 0.3 * sc, tz, 0.9 * sc, 0, () => shadeC(mixC(rock, hex('#a89a86'), 0.5), 0.8 + R(t, 11) * 0.2)); }
    });
    // a scatter of small broken-off isles drifting round the big ones, each with a grassy top and a jagged rock root
    for (let k = 0; k < 9; k++) { const a = R(k, 40) * 6.28, d = 120 + R(k, 41) * 360; floatIsle(mb, dmb, cx + Math.cos(a) * d, cz + Math.sin(a) * d, base + 380 + R(k, 42) * 220, 9 + R(k, 43) * 14, k % 4, 500 + k * 13 + idx, R, grass, rock); }
    const p0 = [cx, base, cz]; pad(p0, fl[0].y + 8 - base, 'Shooting elevator: up to ' + I.name);
    lift(p0, [[cx, base + 2, cz], [cx, fl[0].y + 8, cz], [fl[0].x, fl[0].y + 8, fl[0].z], [fl[0].x, fl[0].y + 1.5, fl[0].z]]);
    // bridges from isle to isle, climbing as they go; a hop pad on the last isle takes you back down
    for (let k = 0; k + 1 < N; k++) { const f = fl[k], g = fl[k + 1];
      isleBridge(mb, dmb, isleEnds(f.rim, f.x, f.z, Math.atan2(g.z - f.z, g.x - f.x), f.y), isleEnds(g.rim, g.x, g.z, Math.atan2(f.z - g.z, f.x - g.x), g.y), 2.4); }
    for (let k = N - 1; k < N; k++) {
      const f = fl[k], nx = fl[k + 1] || { x: cx + dx * 200, z: cz + dz * 200, y: gAt(cx + dx * 200, cz + dz * 200), r: 0 }, hd = Math.hypot(nx.x - f.x, nx.z - f.z), ux = (nx.x - f.x) / hd, uz = (nx.z - f.z) / hd;
      const pp = [f.x + ux * f.r * 0.7, f.y, f.z + uz * f.r * 0.7], to = [nx.x - ux * nx.r * 0.3, nx.y + 1.5, nx.z - uz * nx.r * 0.3];
      pad(pp, 0, k < N - 1 ? 'Hop to the next isle' : 'Back down');
      lift(pp, [[pp[0], pp[1] + 2, pp[2]], ...arc([pp[0], pp[1] + 2, pp[2]], to, k < N - 1 ? 30 : 40)]);
    }
    const f3 = fl[3], o3 = [f3.x - dx * 11 * DS, f3.y, f3.z - dz * 11 * DS];
    mb.push(o3, rot, DS); dmb.push(o3, rot, DS); buildPlace(mb, dmb, I.place, 22, 18, s, R, false); mb.pop(); dmb.reset();
    const hiF = fl[N - 1];
    s.spots.push({ kind: I.place, name: I.placeName, p: [f3.x, f3.y + 2, f3.z] }, { kind: 'summit', name: 'Highest isle', p: [hiF.x, hiF.y + 2, hiF.z] }, { kind: 'lift', name: 'Elevator', p: [cx + 6, base + 2, cz] });
    s.signs.push({ p: [f3.x, f3.y + 12, f3.z], t: I.placeName });
    s.items.push({ id: s.key + ':top', type: 'relic', p: [hiF.x, hiF.y + 1.5, hiF.z] });
    s.lights.push({ p: [f3.x, f3.y + 8, f3.z], r: 40, c: [1, 0.85, 0.6] });
    s.rad = Math.max(...fl.map(f => Math.hypot(f.x - cx, f.z - cz) + f.r)) + 40; // the isles reach far past the island's middle: count all of them, or they vanish when the middle is off screen
  } else if (I.kind === 'cloudspire' && I.shape) {
    // the spire's own shape, the cool place stuck on its side, elevators that keep clear of the rock, and its top
    const px = -dz, pz = dx, base = gAt(cx, cz) - 18, W = q => [cx + px * q[0] + dx * q[2], q[1], cz + pz * q[0] + dz * q[2]];
    const PR = SPIRE_ROCK[I.pal || 0], cold = LAND_GROUP[T.theme] === 'cold', F = spireForm(I, base), rockC = cold ? mixC(C(PR.rock), C('#cfdde9'), 0.5) : C(PR.rock), bandC = cold ? mixC(C(PR.band), C('#b8cad9'), 0.5) : C(PR.band), topC = C(cold ? '#eef2f6' : PR.top), capC = topC;
    const colFn = (y, i, k, ny = 0) => {
      if (ny > 0.35 && R(i * 13 + k, 91) < 0.75) return shadeC(topC, 0.9 + R(i, k + 3) * 0.12); // moss, grass or snow on ledges and anything facing up
      let c = Math.floor((y + R(k >> 2, 92) * PR.bandH * 0.4) / PR.bandH) % 2 ? bandC : rockC; // layers, slightly wavy
      if (R(k, 93 + (i >> 3)) < 0.1) c = shadeC(c, 0.66); // dark cracks running down the rock
      else if (R(i * 7 + k, 94) < 0.05) c = mixC(c, hex('#d8dcc0'), 0.35); // lichen
      if (y > I.H * 0.82 && cold && R(i + k * 3, 95) < 0.35) c = mixC(c, hex('#eef2f6'), 0.6); // snow dusting up high
      return shadeC(c, 0.82 + R(i * 7 + k, 77) * 0.14 + Math.min(0.1, (y - base) / I.H * 0.12));
    };
    const coreFn = (y, i, k, ny = 0) => ny > 0.35 && R(i * 13 + k, 91) < 0.6 ? shadeC(topC, 0.85) : shadeC(rockC, 0.5 + R(i * 7 + k, 78) * 0.12); // the rock deep in the cracks
    const ringsOf = F.tubes.map((tb, q) => rockTube(mb, W, { ...tb, r: tb.r.map(x => x * 0.8) }, coreFn, R, q * 1.7 + idx, capC));
    // a solid rocky foot under the spire, so there's no gap or tunnel between the ground and where the shape starts (twists and bends lift off it)
    { const tb = F.tubes[0], yTop = base + I.H * 0.26, low = tb.pts.map((p, k) => [p, tb.r[k]]).filter(([p]) => p[1] < yTop);
      const ma = low.reduce((a, [p]) => a + p[0], 0) / low.length, mbb = low.reduce((a, [p]) => a + p[2], 0) / low.length;
      const rb = Math.max(...low.map(([p, r]) => Math.hypot(p[0] - ma, p[2] - mbb) + r * 0.85)), pts = [], rr = [];
      for (let k = 0; k <= 7; k++) { const f = k / 7; pts.push([ma, base - 12 + (yTop - base + 12) * f, mbb]); rr.push(rb * (1.05 - 0.5 * Math.pow(f, 1.6))); }
      rockTube(mb, W, { pts, r: rr, sides: 14 }, colFn, R, 50 + idx, shadeC(rockC, 0.8)); }
    // little wind-bent pines, bushes and loose boulders on the ledges, so the rock looks lived on
    { let n = 0; for (const rs of ringsOf) for (const [q, p] of (rs.ups || []).entries()) { if (n > 26 || R(q, 96 + n) > 0.45) continue; n++;
      const sc = 1.2 + R(q, 97) * 1.6, kind = cold ? 2 : Math.floor(R(q, 98) * 3);
      if (kind === 0) { dmb.cyl(p[0], p[1] - 0.5, p[2], 0.35 * sc, 0.25 * sc, 3 * sc, 5, C('#5a4030')); dmb.cone(p[0], p[1] + 2 * sc, p[2], 2 * sc, 5 * sc, 7, shadeC(C('#3e6a3a'), 0.85 + R(q, 99) * 0.25)); }
      else if (kind === 1) dmb.ico(p[0], p[1] + 0.8 * sc, p[2], 1.6 * sc, 1, () => shadeC(C(PR.top), 0.75 + R(q, 100) * 0.2));
      else dmb.ico(p[0], p[1] + 0.6 * sc, p[2], 1.8 * sc, 0, () => shadeC(rockC, 0.8 + R(q, 101) * 0.2)); } }
    const deckY = Math.round(I.H * 0.42), L = 26, Wd = 20, LW = L * DS, WW = Wd * DS;
    // where the side of the rock is at the cool place's height, going out in the direction it faces
    let ca, cb, rIn;
    { const rs = ringsOf[0]; let bi = 0; for (let i = 0; i < rs.length; i++) if (Math.abs(rs[i].c[1] - deckY) < Math.abs(rs[bi].c[1] - deckY)) bi = i;
      const c0 = rs[bi].c; ca = (c0[0] - cx) * px + (c0[2] - cz) * pz; cb = (c0[0] - cx) * dx + (c0[2] - cz) * dz; let m = 0; for (const v of rs[bi].ring) m = Math.max(m, (v[0] - c0[0]) * dx + (v[2] - c0[2]) * dz); rIn = m * 0.9 - 5; }
    const d0 = W([ca, deckY, cb + rIn]), mid = W([ca, deckY, cb + rIn + LW * 0.5]), stand = W([ca, deckY, cb + rIn + LW * PLACE_STAND(I.place)]);
    mb.push(d0, rot, DS); dmb.push(d0, rot, DS);
    placeBase(mb, dmb, I.place, L, Wd, R, rockC, () => -26 / DS); // its floor (it had none on the spires, so you fell straight through)
    buildPlace(mb, dmb, I.place, L, Wd, s, R, I.place === 'hangout');
    mb.pop(); dmb.reset();
    for (const sd of [-1, 1]) dmb.caps(W([ca + sd * WW * 0.35, deckY - 1, cb + rIn + LW * 0.75]), W([ca + sd * WW * 0.3, deckY - 26, cb + rIn - 4]), 1.1, 1.4, 6, shadeC(rockC, 0.7)); // braces under the deck
    // the slab face, leaving a hollow in the rock where the cool place sits
    const slabReach = F.tubes.map((tb, q) => slabSkin(mb, dmb, ringsOf[q], tb.r, { R, seed: 300 + q * 40 + idx * 7, rock: rockC, band: bandC, top: topC, cold, topY: F.S.y, cx, cz, dx, dz, woodLeft: 8,
      avoid: (p, w, h) => Math.abs(p[1] - (deckY + 10)) < 24 + h * 0.5 && Math.hypot(p[0] - d0[0], p[2] - d0[2]) < 40 + w * 0.5 })).reduce((a, b) => Math.max(a, b), 0);
    // how far out the rock reaches anywhere: every lift rises in a clear column past that
    let reach = slabReach; for (const rs of ringsOf) for (const g of rs) for (const v of g.ring) reach = Math.max(reach, (v[0] - cx) * dx + (v[2] - cz) * dz);
    const bOut = Math.max(reach + 30, I.LR * 0.55 + 20), col = (y, side = 0) => W([ca + side, y, bOut]);
    const pb = col(0); pb[1] = Math.max(gAt(pb[0], pb[2]) + 0.3, SEA + 1.2); // out in the sea the stone dock stands above the water
    for (let k = -3; k <= 3; k++) for (let q = -3; q <= 3; q++) mb.box(pb[0] + k * 2 - 1, Math.min(pb[1] - 3, T.h(pb[0], pb[2]) - 1), pb[2] + q * 2 - 1, pb[0] + k * 2 + 1, pb[1] - 0.6, pb[2] + q * 2 + 1, C(R(k + 9, q + 9) > 0.5 ? '#8a8a86' : '#7a7a76')); // solid, so you can stand on the dock
    pad(pb, deckY + 6 - pb[1], 'Shooting elevator: up to ' + I.placeName);
    lift(pb, [[pb[0], pb[1] + 2, pb[2]], [pb[0], deckY + 6, pb[2]], [mid[0], deckY + 6, mid[2]], [mid[0], deckY + 1.5, mid[2]]]);
    // the top: a flat crown where the shape needs one, the flag, the relic, its own summit thing
    const top = W([F.S.a, F.S.y, F.S.b]);
    if (F.S.crown) { mb.cyl(top[0], F.S.y - F.S.crown, top[2], F.S.r, F.S.r * 1.04, F.S.crown, 16, shadeC(rockC, 0.86)); mb.cyl(top[0], F.S.y - 0.6, top[2], F.S.r * 0.97, F.S.r * 0.97, 0.6, 16, capC); }
    // an uneven top with knolls and outcrops, and a cabin on it
    const cabOff = Math.max(16, F.S.r * 0.5), cabP = [top[0] + px * cabOff - dx * 4, 0, top[2] + pz * cabOff - dz * 4];
    const hAt = summitGround(mb, dmb, [top[0], F.S.y, top[2]], F.S.r * 0.98, idx * 31 + 7, { R, rock: rockC, top: topC, keep: [[top[0], 0, top[2], 6], [top[0] + dx * 10 + px * 6, 0, top[2] + dz * 10 + pz * 6, 5], [cabP[0], 0, cabP[2], 8], [top[0] - px * 5, 0, top[2] - pz * 5, 3], [top[0] - px * Math.min(24, F.S.r * 0.45), 0, top[2] - pz * Math.min(24, F.S.r * 0.45), 8]] });
    const cab = cabinApart(gl, st, s, cabP, Math.atan2(-px, -pz), idx * 13 + 5, R, hAt, cold); s.lights.push({ p: cab.light, r: 14, c: [1, 0.8, 0.5] });
    top[1] = hAt(top[0], top[2]) + 1.5;
    const hi = Math.max(...ringsOf.flat().map(g => g.c[1]), F.S.y) + 40, up = W([ca + WW / 2 - 5, deckY, cb + rIn + LW - 7]), dn = W([ca - WW / 2 + 5, deckY, cb + rIn + LW - 7]);
    pad(up, 0, 'Up to the top'); pad(dn, 0, 'Back down');
    const cu = col(deckY + 2, WW / 2 - 5), cd = col(deckY + 3, -WW / 2 + 5);
    lift(up, [[up[0], deckY + 2, up[2]], cu, [cu[0], hi, cu[2]], [top[0], hi, top[2]], top]);
    const out2 = W([ca - 9, 0, bOut + 4]); out2[1] = gAt(out2[0], out2[2]) + 1.5;
    lift(dn, [[dn[0], deckY + 3, dn[2]], cd, [out2[0], deckY + 3, out2[2]], out2]);
    const tp = [top[0] + dx * 10 + px * 6, 0, top[2] + dz * 10 + pz * 6]; tp[1] = hAt(tp[0], tp[2]) + 0.3;
    pad(tp, 0, 'Back down to ' + I.placeName);
    lift(tp, [[tp[0], tp[1] + 3, tp[2]], [tp[0], hi, tp[2]], [cu[0], hi, cu[2]], [cu[0], deckY + 6, cu[2]], [mid[0], deckY + 6, mid[2]], [mid[0], deckY + 1.5, mid[2]]]);
    const fp = [top[0] - px * 5, 0, top[2] - pz * 5]; fp[1] = hAt(fp[0], fp[2]);
    mb.cyl(fp[0], fp[1] - 0.5, fp[2], 0.3, 0.24, 14, 6, C('#d8d8d0'));
    dmb.quad([fp[0], fp[1] + 13.4, fp[2]], [fp[0] + 6, fp[1] + 12.4, fp[2] + 0.4], [fp[0] + 6, fp[1] + 10.2, fp[2] + 0.4], [fp[0], fp[1] + 9.6, fp[2]], C('#ff4a4a'));
    dmb.quad([fp[0], fp[1] + 9.6, fp[2]], [fp[0] + 6, fp[1] + 10.2, fp[2] + 0.4], [fp[0] + 6, fp[1] + 12.4, fp[2] + 0.4], [fp[0], fp[1] + 13.4, fp[2]], C('#d83a3a'));
    s.signs.push({ p: [fp[0], fp[1] + 15, fp[2]], t: 'Top of ' + I.name });
    const sq = [top[0] - px * Math.min(24, F.S.r * 0.45), 0, top[2] - pz * Math.min(24, F.S.r * 0.45)]; sq[1] = hAt(sq[0], sq[2]); summitThing(mb, dmb, s, SUMMIT_KINDS[(idx * 3 + (I.v || 0)) % SUMMIT_KINDS.length], sq, R, C);
    s.items.push({ id: s.key + ':top', type: 'relic', p: [top[0], top[1] + 0.5, top[2]] });
    s.spots.push({ kind: I.place, name: I.placeName, p: [stand[0], deckY + 2, stand[2]] }, { kind: 'summit', name: 'Top of ' + I.name, p: [top[0], top[1] + 1, top[2]] }, { kind: 'lift', name: 'Elevator', p: [pb[0] - px * 5, pb[1] + 2, pb[2] - pz * 5] });
    s.signs.push({ p: [mid[0], deckY + 12, mid[2]], t: I.placeName });
    let ext = 0; for (const rs of ringsOf) for (const g of rs) for (const v of g.ring) ext = Math.max(ext, Math.hypot(v[0] - cx, v[2] - cz));
    const P2 = []; for (let k = 0; k < 70; k++) { const a = k / 70 * 6.2832 + R(k, 80) * 0.08, d = Math.min(ext, 420) + 60 + R(k, 81) * 170, hh = R(k, 82); P2.push(Math.cos(a) * d, hh * 40, Math.sin(a) * d, 38 + R(k, 83) * 30 - hh * 10, 0.45 + hh * 0.6, 1); }
    s.ring = { kind: 'cumulus', x: cx, y: I.H * 0.66, z: cz, s: 1, rot: 0, ph: 0, puffs: new Float32Array(P2) };
    s.rad = Math.max(s.rad, reach + 80); s.far = 9000;
  } else {
    // where the cool place sits: half way up, sticking out of the side the landmark faces
    const deckY = Math.round(I.H * 0.5), L = 26, W = 20, LW = L * DS, WW = W * DS;
    let rEdge = I.kind === 'volcano' ? landRc(I) + 20 : 0; while (rEdge < I.LR && T.h(cx + dx * rEdge, cz + dz * rEdge) > deckY + 3) rEdge += 2;
    const rIn = rEdge - 8, d0 = along(rIn, deckY), mid = along(rIn + LW * 0.5, deckY), stand = along(rIn + LW * PLACE_STAND(I.place), deckY);
    mb.push(d0, rot, DS); dmb.push(d0, rot, DS);
    // the deck, its rails, posts down to the rock and a rock roof over the back so it sits in the mountain
    const rockC = C(theme0(T).rock);
    placeBase(mb, dmb, I.place, L, W, R, rockC, (xx, zz) => { const w = mb.tf([xx, 0, zz]); return (gAt(w[0], w[2]) - deckY) / DS; });
    buildPlace(mb, dmb, I.place, L, W, s, R, I.place === 'hangout');
    mb.pop(); dmb.reset();
    // the elevator at the foot, outside the rock, that shoots you up beside the deck and onto it
    const rP = I.LR + 14, pb = along(rP, 0); pb[1] = Math.max(gAt(pb[0], pb[2]) + 0.3, SEA + 1.2); // out in the sea the stone dock stands above the water
    for (let k = -3; k <= 3; k++) for (let q = -3; q <= 3; q++) mb.box(pb[0] + k * 2 - 1, Math.min(pb[1] - 3, T.h(pb[0], pb[2]) - 1), pb[2] + q * 2 - 1, pb[0] + k * 2 + 1, pb[1] - 0.6, pb[2] + q * 2 + 1, C(R(k + 9, q + 9) > 0.5 ? '#8a8a86' : '#7a7a76')); // solid, so you can stand on the dock
    pad(pb, deckY + 6 - pb[1], 'Shooting elevator: up to ' + I.placeName);
    lift(pb, [[pb[0], pb[1] + 2, pb[2]], [pb[0], deckY + 6, pb[2]], [mid[0], deckY + 6, mid[2]], [mid[0], deckY + 1.5, mid[2]]]);
    // from the deck: on to the top, or back down
    const rc = landRc(I), topR = I.kind === 'volcano' ? rc + 14 : 0, top = along(topR, 0); top[1] = gAt(top[0], top[2]) + 1.5;
    const hi = I.H + 24, up = sideOff(along(rIn + LW - 7, deckY), WW / 2 - 5), dn = sideOff(along(rIn + LW - 7, deckY), -WW / 2 + 5);
    pad(up, 0, 'Up to the top'); pad(dn, 0, 'Back down');
    lift(up, [[up[0], deckY + 2, up[2]], [up[0], hi, up[2]], [top[0], hi, top[2]], top]);
    const out2 = sideOff(pb, 7); out2[1] = gAt(out2[0], out2[2]) + 1.5;
    lift(dn, [[dn[0], deckY + 3, dn[2]], [out2[0], deckY + 3, out2[2]], out2]);
    // the top: a flag, the relic, and a pad back down to the deck
    const tp = sideOff(along(topR + 10, 0), 6); tp[1] = gAt(tp[0], tp[2]) + 0.3;
    pad(tp, 0, 'Back down to ' + I.placeName);
    lift(tp, [[tp[0], tp[1] + 3, tp[2]], [tp[0], hi, tp[2]], [mid[0], hi, mid[2]], [mid[0], deckY + 1.5, mid[2]]]);
    const fp = sideOff(top, -5); fp[1] = gAt(fp[0], fp[2]);
    mb.cyl(fp[0], fp[1] - 0.5, fp[2], 0.3, 0.24, 14, 6, C('#d8d8d0'));
    dmb.quad([fp[0], fp[1] + 13.4, fp[2]], [fp[0] + 6, fp[1] + 12.4, fp[2] + 0.4], [fp[0] + 6, fp[1] + 10.2, fp[2] + 0.4], [fp[0], fp[1] + 9.6, fp[2]], C('#ff4a4a'));
    dmb.quad([fp[0], fp[1] + 9.6, fp[2]], [fp[0] + 6, fp[1] + 10.2, fp[2] + 0.4], [fp[0] + 6, fp[1] + 12.4, fp[2] + 0.4], [fp[0], fp[1] + 13.4, fp[2]], C('#d83a3a'));
    s.signs.push({ p: [fp[0], fp[1] + 15, fp[2]], t: 'Top of ' + I.name });
    // every top has its own thing on it
    { const cp = I.kind === 'volcano' ? sideOff(along(topR + 30, 0), 20) : sideOff(top, 22); const cab = cabinApart(gl, st, s, cp, Math.atan2(cp[0] - cx, cp[2] - cz) + (I.kind === 'volcano' ? 0 : Math.PI), idx * 13 + 5, R, gAt, LAND_GROUP[T.theme] === 'cold'); s.lights.push({ p: cab.light, r: 14, c: [1, 0.8, 0.5] }); } // a cabin up top
    const sq = sideOff(top, -24); sq[1] = gAt(sq[0], sq[2]); summitThing(mb, dmb, s, SUMMIT_KINDS[(idx * 3 + (I.v || 0)) % SUMMIT_KINDS.length], sq, R, C);
    s.items.push({ id: s.key + ':top', type: 'relic', p: [top[0], top[1] + 0.5, top[2]] });
    s.spots.push({ kind: I.place, name: I.placeName, p: [stand[0], deckY + 2, stand[2]] }, { kind: 'summit', name: 'Top of ' + I.name, p: [top[0], top[1] + 1, top[2]] }, { kind: 'lift', name: 'Elevator', p: sideOff([pb[0], pb[1] + 2, pb[2]], 5) });
    s.signs.push({ p: [mid[0], deckY + 12, mid[2]], t: I.placeName });
    if (I.kind === 'volcano') {
      const fy = gAt(cx, cz);
      dmb.cyl(cx, fy + 1.2, cz, rc * 0.85, rc * 0.85, 0.3, 32, glowC(C('#ff6a1a')));
      for (let k = 0; k < 24; k++) { const a = R(k, 70) * 6.28, d = R(k, 71) * rc * 0.75; dmb.ico(cx + Math.cos(a) * d, fy + 1.6, cz + Math.sin(a) * d, 1.5 + R(k, 72) * 3, 0, () => C('#2a1a14')); }
      (s.plumes = s.plumes || []).push({ p: [cx, fy + 20, cz], r0: rc * 0.25, r1: rc * 0.9, h: I.H * 1.3, n: 40, b: 0.28, sp: 16, wind: 0.5 }); // smoke that really rises and drifts (game.js)
      s.triggers.push({ kill: true, p: [cx, fy, cz], r: rc * 0.8, h: 4, back: [top[0], top[1] + 1, top[2]], msg: 'Too hot! The lava threw you back onto the rim' });
      s.lights.push({ p: [cx, fy + 12, cz], r: 140, c: [1, 0.45, 0.15] });
    }
    if (I.kind === 'cloudspire') {
      // a ring of clouds around the spire, above the cool place and below the top
      const cyy = I.H * 0.72;
      // a ring of real clouds (drawn with the sky's clouds) that slowly turns round the spire
      const P = []; for (let k = 0; k < 70; k++) { const a = k / 70 * 6.2832 + R(k, 80) * 0.08, d = I.LR * 0.55 + 40 + R(k, 81) * 170, hh = R(k, 82); P.push(Math.cos(a) * d, hh * 40, Math.sin(a) * d, 38 + R(k, 83) * 30 - hh * 10, 0.45 + hh * 0.6, 1); }
      s.ring = { kind: 'cumulus', x: cx, y: cyy, z: cz, s: 1, rot: 0, ph: 0, puffs: new Float32Array(P) };
    }
  }
  s.mesh = mb.build(gl); s.deco = dmb.build(gl); st.grid.add(mb.tris, s); return s;
}
// the different things that stand on the tops of the landmarks
const SUMMIT_KINDS = ['beacon', 'crystal', 'henge', 'turbine', 'dish', 'tree', 'ruin', 'statue'];
function summitThing(mb, dmb, s, kind, p, R, C) {
  const [x, y, z] = p, L = (px, py, pz, r, c) => s.lights.push({ p: [px, py, pz], r, c });
  if (kind === 'beacon') { // a stone tower with a big fire burning on top
    for (let k = 0; k < 5; k++) mb.cyl(x, y - 1 + k * 3.2, z, 4.2 - k * 0.35, 4 - k * 0.35, 3.2, 10, shadeC(C('#8e8a80'), 0.85 + (k % 2) * 0.12));
    mb.cyl(x, y + 15, z, 3.6, 3.6, 1, 12, C('#5a5650')); dmb.cone(x, y + 16, z, 2.6, 6, 8, glowC(C('#ff8a2a'))); dmb.cone(x, y + 16, z, 1.6, 8.5, 7, glowC(C('#ffd23a'))); L(x, y + 19, z, 60, [1, 0.6, 0.25]);
    (s.plumes = s.plumes || []).push({ p: [x, y + 22, z], r0: 1.5, r1: 7, h: 60, n: 16, b: 0.35, sp: 5, wind: 0.6, a: 0.5 });
  } else if (kind === 'crystal') { // a cluster of huge glowing crystals
    for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28, d = k ? 4 + R(k, 300) * 3 : 0, h = k ? 7 + R(k, 301) * 7 : 18, tilt = k ? 0.35 : 0; dmb.push([x + Math.cos(a) * d, y - 1, z + Math.sin(a) * d], M4.mul3(M4.rotY(a), M4.rotZ(-tilt))); mb.push([x + Math.cos(a) * d, y - 1, z + Math.sin(a) * d], M4.mul3(M4.rotY(a), M4.rotZ(-tilt)));
      mb.cyl(0, 0, 0, k ? 1.3 : 2.6, k ? 1.1 : 2.2, h, 6, [0.55, 0.85, 1, 0.75]); mb.cone(0, h, 0, k ? 1.1 : 2.2, k ? 2.5 : 5, 6, [0.75, 0.95, 1, 0.8]); mb.pop(); dmb.pop(); }
    L(x, y + 8, z, 50, [0.5, 0.8, 1]);
  } else if (kind === 'henge') { // a ring of standing stones with lintels
    for (let k = 0; k < 10; k++) { const a = k / 10 * 6.2832, px = x + Math.cos(a) * 11, pz = z + Math.sin(a) * 11; mb.push([px, y - 1, pz], M4.rotY(-a)); mb.box(-1, 0, -1.8, 1, 7.5 + R(k, 310) * 1.5, 1.8, shadeC(C('#9a968a'), 0.85 + R(k, 311) * 0.2)); mb.pop(); if (k % 2 === 0) { const b = a + 0.63, qx = x + Math.cos(a + 0.31) * 11.2, qz = z + Math.sin(a + 0.31) * 11.2; mb.push([qx, y + 7.5, qz], M4.rotY(-(a + 0.31))); mb.box(-0.9, 0, -4, 0.9, 1.4, 4, C('#8a867a')); mb.pop(); } }
    mb.cyl(x, y - 0.5, z, 2.4, 2.6, 1.6, 10, C('#7a766a')); dmb.sph([x, y + 2.2, z], 0.8, 8, glowC(C('#bfa8ff')), 0); L(x, y + 3, z, 25, [0.75, 0.65, 1]);
  } else if (kind === 'turbine') { // a tall wind turbine
    mb.cyl(x, y - 1, z, 1.6, 0.9, 34, 10, C('#eef0f2')); mb.box(x - 1.4, y + 32, z - 1.4, x + 3.6, y + 34.5, z + 1.4, C('#dfe2e6'));
    for (let k = 0; k < 3; k++) { const a = k / 3 * 6.2832 + 0.4; dmb.push([x - 1.6, y + 33.2, z], M4.rotX(a)); dmb.box(-0.15, 0, -0.9, 0.15, 17, 0.6, C('#f4f6f8')); dmb.pop(); }
    dmb.sph([x - 1.7, y + 33.2, z], 1.1, 8, C('#d0d4d8'), 0.2); dmb.sph([x + 3.7, y + 33.2, z], 0.35, 6, glowC(C('#ff3a3a')), 0);
  } else if (kind === 'dish') { // a big radio dish pointing at the sky
    mb.box(x - 4, y - 1, z - 4, x + 4, y + 3, z + 4, C('#c8ccd2')); mb.cyl(x, y + 3, z, 1.2, 1.2, 6, 8, C('#9aa0a8'));
    const prof = []; for (let k = 0; k <= 6; k++) { const r = k / 6 * 11; prof.push([r + 0.1, y + 9 + r * r * 0.05]); } ringSurf(dmb, x, z, prof, 28, () => C('#e8ecf0'));
    for (const a of [0, 2.1, 4.2]) dmb.cyl(x + Math.cos(a) * 6, y + 10, z + Math.sin(a) * 6, 0.12, 0.12, 8, 4, C('#7a808a')); dmb.sph([x, y + 17, z], 0.9, 8, glowC(C('#ff5a5a')), 0);
  } else if (kind === 'tree') { // one huge old tree, bent by the wind
    mb.cyl(x, y - 1, z, 2.6, 1.6, 16, 9, C('#5a4030')); for (const [a, l] of [[0.5, 9], [2.6, 8], [4.4, 10]]) { mb.push([x, y + 12, z], M4.mul3(M4.rotY(a), M4.rotZ(-0.9))); mb.cyl(0, 0, 0, 1.1, 0.5, l, 6, C('#5a4030')); mb.pop(); }
    for (let k = 0; k < 9; k++) dmb.ico(x + (R(k, 320) - 0.5) * 18, y + 18 + R(k, 321) * 6, z + (R(k, 322) - 0.5) * 18, 5 + R(k, 323) * 3, 1, () => shadeC(C('#4a8a3a'), 0.85 + R(k, 324) * 0.3));
  } else if (kind === 'ruin') { // the broken arches of an old temple
    for (let k = 0; k < 4; k++) { const zz = z - 9 + k * 6, h = [9, 6, 9, 4][k]; mb.box(x - 7, y - 1, zz - 1, x - 5, y + h, zz + 1, C('#b0a690')); mb.box(x + 5, y - 1, zz - 1, x + 7, y + (k === 1 ? 3 : h), zz + 1, C('#b0a690')); if (h > 8) mb.box(x - 7, y + h, zz - 1.2, x + 7, y + h + 1.6, zz + 1.2, C('#a49a84')); }
    mb.box(x - 7, y - 1.2, z - 11, x + 7, y - 0.4, z + 11, C('#9a907a')); for (let k = 0; k < 6; k++) mb.box(x - 3 + R(k, 330) * 6, y - 0.4, z - 8 + R(k, 331) * 16, x - 1.6 + R(k, 330) * 6, y + 0.8, z - 6.6 + R(k, 331) * 16, C('#b0a690'));
  } else if (kind === 'statue') { // a giant stone statue of a ball on a plinth
    mb.box(x - 5, y - 1, z - 5, x + 5, y + 4, z + 5, C('#a8a49a')); mb.box(x - 6, y + 4, z - 6, x + 6, y + 5, z + 6, C('#9a968c'));
    dmb.sph([x, y + 11, z], 6, 16, C('#c8c4ba'), 0.25); mb.cyl(x, y + 5, z, 3, 3, 6, 10, C('#c8c4ba')); dmb.sph([x - 2, y + 13, z + 5], 0.9, 8, C('#2a2a2a'), 0); dmb.sph([x + 2, y + 13, z + 5], 0.9, 8, C('#2a2a2a'), 0);
  }
}
// the theme's colours for grass and rock
function theme0(T) { const C = REGION_THEMES[T.theme], B = C ? BIOMES[C.kinds[Object.keys(C.kinds)[0]].b] || {} : { ground: '#6cbf55', rock: '#8c8a90' }; return { g: B.ground || '#6a9a4a', rock: B.rock || '#7a7670' }; }

// what each cool place is built on, so no two look alike: its floor, its edge and its roof.
// Floor at y = 0, x from 0 (the rock) to L (the open edge), z from -W/2 to W/2. gy(x, z) = how far below the floor the rock is.
function placeBase(mb, dmb, kind, L, W, R, rockC) {
  const C = h => hex(h), gy = arguments[7];
  const posts = (col, r) => { for (const zz of [-W / 2 + 1, W / 2 - 1]) for (const xx of [L * 0.45, L - 1]) { const g = gy(xx, zz); if (g < -1) dmb.cyl(xx, g, zz, r, r * 0.8, -g - 1.2, 6, C(col)); } };
  const rockRoof = () => { mb.box(-8, 10, -W / 2 - 4, 9, 14, W / 2 + 4, rockC); for (let k = 0; k < 9; k++) dmb.ico(-2 + R(k, 60) * 12, 10 + R(k, 61) * 2, -W / 2 - 3 + k * (W + 6) / 8, 2.2 + R(k, 62) * 1.8, 0, () => shadeC(rockC, 0.8 + R(k, 63) * 0.3)); };
  const rockLump = (x, y, z, r, sd) => dmb.ico(x, y, z, r, 0, () => shadeC(rockC, 0.75 + R(sd, 64) * 0.35));
  if (kind === 'hangout') { // a wooden deck with a rail, under a rock roof
    const plank = C('#a8784c'); mb.box(0, -1.2, -W / 2, L, 0, W / 2, plank);
    for (let k = 0; k < 13; k++) dmb.box(k * 2 + 0.05, 0.01, -W / 2, k * 2 + 0.12, 0.03, W / 2, shadeC(plank, 0.7), false, true);
    mb.box(L - 0.4, 0, -W / 2, L, 1.1, W / 2, C('#6a4a2e')); mb.box(8, 0, -W / 2, L, 1.1, -W / 2 + 0.4, C('#6a4a2e')); mb.box(8, 0, W / 2 - 0.4, L, 1.1, W / 2, C('#6a4a2e'));
    for (let k = 0; k < 6; k++) dmb.cyl(L - 0.2, 0, -W / 2 + 0.2 + k * (W - 0.4) / 5, 0.18, 0.18, 1.3, 6, C('#4a3220'));
    rockRoof(); posts('#5a3e26', 0.5);
  } else if (kind === 'observatory') { // a round white stone platform sticking out on a stone arm, open to the sky
    mb.box(0, -1.5, -W / 2, L * 0.5, 0, W / 2, C('#cfd2da')); mb.cyl(L * 0.55, -1.5, 0, 12, 12, 1.5, 32, C('#dcdfe6'));
    dmb.cyl(L * 0.55, 0.01, 0, 11.2, 11.2, 0.03, 32, C('#3a4a7a')); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.2832; dmb.box(L * 0.55 + Math.cos(a) * 9 - 0.15, 0.04, Math.sin(a) * 9 - 0.15, L * 0.55 + Math.cos(a) * 9 + 0.15, 0.06, Math.sin(a) * 9 + 0.15, glowC(C('#bfe0ff')), false, true); }
    for (let k = 0; k < 28; k++) { const a = k / 28 * 6.2832; if (Math.cos(a) < -0.6) continue; mb.cyl(L * 0.55 + Math.cos(a) * 11.6, 0, Math.sin(a) * 11.6, 0.12, 0.12, 1.2, 5, C('#9aa2b4')); }
    for (let k = 0; k < 3; k++) dmb.cyl(L * 0.55, -1.5 - k * 2.5, 0, 6 - k * 1.6, 7 - k * 1.6, 2.5, 16, C('#b8bcc8'));
  } else if (kind === 'hotspring') { // no deck: a natural rock shelf with pools, steam and a lip of boulders
    mb.box(0, -3, -W / 2 - 1, L, 0, W / 2 + 1, shadeC(rockC, 0.9));
    for (let k = 0; k < 26; k++) rockLump(L - 0.5 + (R(k, 66) - 0.5) * 2, 0.2, -W / 2 + k * W / 25, 1 + R(k, 67) * 1.2, k);
    for (let k = 0; k < 10; k++) rockLump(R(k, 68) * L, -2.4, (R(k, 69) - 0.5) * W, 2.5 + R(k, 70) * 2, k + 40);
    for (const [x, z, r] of [[4, -6, 2.4], [6, 6, 2.8]]) { dmb.cyl(x, 0.02, z, r, r, 0.12, 16, [0.45, 0.85, 0.95, 0.85]); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28; rockLump(x + Math.cos(a) * (r + 0.5), 0.2, z + Math.sin(a) * (r + 0.5), 0.55, k + 80); } }
    rockRoof();
  } else if (kind === 'cafe') { // a tiled terrace with glass walls round the edge and a striped awning
    mb.box(0, -1, -W / 2, L, 0, W / 2, C('#e8e0d0'));
    for (let i = 0; i < 13; i++) for (let j = 0; j < 10; j++) if ((i + j) % 2) dmb.box(i * 2, 0.01, -W / 2 + j * 2, i * 2 + 2, 0.02, -W / 2 + j * 2 + 2, C('#3a3a3a'), false, true);
    dmb.box(L - 0.15, 0, -W / 2, L, 1.4, W / 2, [0.7, 0.9, 1, 0.3], false, true); dmb.box(4, 0, -W / 2, L, 1.4, -W / 2 + 0.15, [0.7, 0.9, 1, 0.3], false, true); dmb.box(4, 0, W / 2 - 0.15, L, 1.4, W / 2, [0.7, 0.9, 1, 0.3], false, true);
    mb.box(L - 0.25, 0, -W / 2, L, 0.25, W / 2, C('#c0c4c8')); dmb.box(L - 0.25, 1.4, -W / 2, L, 1.5, W / 2, C('#c0c4c8'), false, true);
    for (let k = 0; k < 10; k++) dmb.box(0, 5.5, -W / 2 + k * W / 10, 9, 5.7, -W / 2 + (k + 1) * W / 10, C(k % 2 ? '#ffffff' : '#e84a4a'), false, true);
    for (const z of [-W / 2 + 0.5, W / 2 - 0.5]) dmb.cyl(9, 0, z, 0.12, 0.12, 5.6, 6, C('#2a2a2a'));
    posts('#8a8e96', 0.4);
  } else if (kind === 'library') { // a room cut into the rock: rock walls, a rock ceiling and one big window over the drop
    mb.box(0, -1, -W / 2, L, 0, W / 2, C('#8a6a4a')); dmb.box(3, 0.01, -5, L - 4, 0.03, 5, C('#7a2a2a'), false, true);
    mb.box(0, 0, -W / 2 - 1.5, L, 7, -W / 2, rockC); mb.box(0, 0, W / 2, L, 7, W / 2 + 1.5, rockC); mb.box(-1, 7, -W / 2 - 1.5, L, 9, W / 2 + 1.5, rockC);
    mb.box(L - 0.6, 0, -W / 2, L, 1, W / 2, rockC); mb.box(L - 0.6, 6, -W / 2, L, 7, W / 2, rockC);
    for (const z of [-3.4, 3.4]) mb.box(L - 0.6, 1, z - 0.4, L, 6, z + 0.4, C('#5a3a22'));
    dmb.box(L - 0.3, 1, -W / 2, L - 0.25, 6, W / 2, [0.75, 0.9, 1, 0.22], false, true);
    for (let k = 0; k < 12; k++) rockLump(R(k, 71) * L, 9, (R(k, 72) - 0.5) * (W + 2), 1.6 + R(k, 73), k + 90);
  } else if (kind === 'garden') { // a grassy ledge with a hedge round it and a flower arch at the way in
    mb.box(0, -2.5, -W / 2, L, 0, W / 2, C('#6a4a32')); dmb.box(0, 0.01, -W / 2, L, 0.06, W / 2, C('#5aae4a'), false, true);
    for (let k = 0; k < 40; k++) { const t = k / 39, x = t < 0.3 ? 4 + t / 0.3 * (L - 5) : L - 0.8, z = t < 0.3 ? -W / 2 + 0.8 : -W / 2 + 0.8 + (t - 0.3) / 0.7 * (W - 1.6); dmb.sph([x, 0.7, z], 0.9, 6, C('#3a8a3a'), 0.3); }
    for (let k = 0; k < 14; k++) dmb.sph([4 + k * (L - 5) / 13, 0.7, W / 2 - 0.8], 0.9, 6, C('#3a8a3a'), 0.3);
    for (let k = 0; k <= 10; k++) { const a = k / 10 * Math.PI; dmb.sph([2, 4 * Math.sin(a), -2.5 * Math.cos(a)], 0.55, 6, C(['#ff5a8a', '#ffd23a', '#ffffff'][k % 3]), 0.2); }
    for (let k = 0; k < 8; k++) rockLump(R(k, 74) * L, -2.6, (R(k, 75) - 0.5) * W, 2 + R(k, 76) * 1.5, k + 120);
    dmb.ico(-2, 6, 0, 7, 1, () => C('#4a9a4a'));
  } else if (kind === 'arcade') { // a dark metal platform with a glowing grid floor, neon rails and a metal canopy
    mb.box(0, -0.8, -W / 2, L, 0, W / 2, C('#24242e'));
    for (let k = 0; k <= 13; k++) dmb.box(k * 2 - 0.05, 0.01, -W / 2, k * 2 + 0.05, 0.03, W / 2, glowC(C('#5ad8ff')), false, true);
    for (let k = 0; k <= 10; k++) dmb.box(0, 0.01, -W / 2 + k * 2 - 0.05, L, 0.03, -W / 2 + k * 2 + 0.05, glowC(C('#ff5ad8')), false, true);
    for (const [x0, z0, x1, z1] of [[L - 0.3, -W / 2, L, W / 2], [2, -W / 2, L, -W / 2 + 0.3], [2, W / 2 - 0.3, L, W / 2]]) { mb.box(x0, 0, z0, x1, 1.1, z1, C('#3a3a48')); dmb.box(x0 - 0.02, 1.1, z0 - 0.02, x1 + 0.02, 1.2, z1 + 0.02, glowC(C('#ffd25a')), false, true); }
    mb.box(-1, 6, -W / 2 - 0.5, L * 0.6, 6.4, W / 2 + 0.5, C('#3a3a48')); dmb.box(0, 5.9, -W / 2, L * 0.6, 5.95, W / 2, glowC(C('#9a5aff')), false, true);
    for (const z of [-W / 2 + 0.3, W / 2 - 0.3]) mb.cyl(L * 0.6 - 0.5, 0, z, 0.25, 0.25, 6, 8, C('#3a3a48'));
    posts('#3a3a48', 0.45);
  } else if (kind === 'campsite') { // a rough dirt ledge with a log edge and boulders, nothing built
    mb.box(0, -2, -W / 2 - 1, L, 0, W / 2 + 1, C('#7a5a3a'));
    for (let k = 0; k < 30; k++) dmb.sph([R(k, 77) * L, 0.02, (R(k, 78) - 0.5) * W], [0.8, 0.05, 0.8], 5, C('#5aa04a'), 0);
    for (let k = 0; k < 4; k++) { dmb.push([L - 0.8, 0.4, -W / 2 + 2.5 + k * (W - 5) / 3], M4.rotX(Math.PI / 2)); dmb.cyl(0, -2.4, 0, 0.45, 0.45, 4.8, 8, C('#6a4a2e')); dmb.pop(); }
    for (let k = 0; k < 7; k++) rockLump(1 + R(k, 79) * 6, 0.5, (R(k, 80) - 0.5) * W, 1 + R(k, 81) * 1.4, k + 150);
    for (let k = 0; k < 8; k++) rockLump(R(k, 82) * L, -2.2, (R(k, 83) - 0.5) * W, 2.4 + R(k, 84) * 1.6, k + 170);
  } else if (kind === 'shrine') { // grey stone slabs with a big red gate at the edge, and stone steps down into the rock
    mb.box(0, -2, -W / 2, L, 0, W / 2, C('#9a968c'));
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) dmb.box(i * L / 6 + 0.1, 0.01, -W / 2 + j * W / 5 + 0.1, (i + 1) * L / 6 - 0.1, 0.04, -W / 2 + (j + 1) * W / 5 - 0.1, C(R(i, j) > 0.5 ? '#aaa69c' : '#8e8a80'), false, true);
    for (const z of [-5, 5]) mb.cyl(L - 3, 0, z, 0.6, 0.55, 8, 10, C('#c8322a'));
    mb.box(L - 3.8, 7.2, -7.5, L - 2.2, 8, 7.5, C('#c8322a')); mb.box(L - 4, 8.6, -8.5, L - 2, 9.3, 8.5, C('#2a2a2a')); mb.box(L - 3.6, 5.6, -5.5, L - 2.4, 6.1, 5.5, C('#c8322a'));
    for (let k = 0; k < 9; k++) rockLump(R(k, 85) * L, -2.4, (R(k, 86) - 0.5) * W, 2.4 + R(k, 87) * 1.6, k + 200);
    rockRoof();
  } else if (kind === 'museum') { // a white marble hall: a stepped floor, a row of columns and a roof with a pointed front
    mb.box(0, -1.5, -W / 2, L, -0.5, W / 2, C('#e8e4dc')); mb.box(0, -0.5, -W / 2 + 0.6, L - 0.6, 0, W / 2 - 0.6, C('#f2efe8'));
    for (let k = 0; k < 6; k++) { const z = -W / 2 + 1.6 + k * (W - 3.2) / 5; mb.cyl(L - 1.6, 0, z, 0.55, 0.5, 7, 12, C('#f4f2ec')); mb.box(L - 2.4, 7, z - 0.8, L - 0.8, 7.5, z + 0.8, C('#e8e4dc')); }
    mb.box(-1, 7.5, -W / 2, L, 8.5, W / 2, C('#e8e4dc'));
    dmb.tri([L, 8.5, -W / 2], [L, 8.5, W / 2], [L, 11.5, 0], C('#f4f2ec')); dmb.tri([L, 8.5, W / 2], [L, 8.5, -W / 2], [L, 11.5, 0], C('#f4f2ec'));
    dmb.quad([-1, 8.5, -W / 2], [L, 8.5, -W / 2], [L, 11.5, 0], [-1, 11.5, 0], C('#b8a890')); dmb.quad([L, 8.5, W / 2], [-1, 8.5, W / 2], [-1, 11.5, 0], [L, 11.5, 0], C('#b8a890'));
    for (let k = 0; k < 3; k++) dmb.cyl(L * 0.5, -4 - k * 2.5, 0, 6 - k * 1.5, 7 - k * 1.5, 2.5, 6, C('#d8d4cc'));
  }
}
// the one cool place on a landmark. Built on a floor at y = 0, x from 0 (the rock) to L (the open edge), z from -W/2 to W/2.
function buildPlace(mb, dmb, kind, L, W, s, R, onCliff) {
  const C = h => hex(h), light = (x, y, z, r, c) => s.lights.push({ p: mb.tf([x, y, z]), r, c });
  const fire = (x, z) => { for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; mb.ico(x + Math.cos(a) * 1.1, 0.25, z + Math.sin(a) * 1.1, 0.4, 0, () => C('#6a6a6a')); } dmb.ico(x, 0.5, z, 0.6, 0, () => glowC(C('#ffb347'))); dmb.cone(x, 0.3, z, 0.7, 1.6, 6, glowC(C('#ff7a2a'))); light(x, 2, z, 18, [1, 0.6, 0.3]); };
  const sofa = (x, z, w, face, col) => { const c = C(col); if (face) { mb.box(x - w / 2, 0, z, x + w / 2, 0.55, z + 1.2 * face, c); mb.box(x - w / 2, 0, z + 1.2 * face - 0.35 * face, x + w / 2, 1.3, z + 1.2 * face, shadeC(c, 0.85)); } };
  const lamp = (x, z, h, col) => { dmb.cyl(x, 0, z, 0.08, 0.08, h, 5, C('#2a2a2a')); dmb.sph([x, h + 0.2, z], 0.4, 6, glowC(C(col)), 0); };
  if (onCliff) for (let k = 0; k < 9; k++) dmb.sph([L - 0.2, 1.6 + Math.sin(k) * 0.1, -W / 2 + 1 + k * (W - 2) / 8], 0.18, 5, glowC(C(['#ffd27a', '#ff8ad8', '#7fe0ff'][k % 3])), 0); // string lights on the rail
  const cxp = L * 0.5;
  if (kind === 'hangout') {
    dmb.box(cxp - 5, 0.01, -4, cxp + 5, 0.05, 4, C('#a83a4a'), false, true); dmb.box(cxp - 4.3, 0.06, -3.3, cxp + 4.3, 0.07, 3.3, C('#e8c07a'), false, true);
    sofa(cxp, -5, 6, -1, '#4a6ab0'); sofa(cxp, 5, 6, 1, '#4a6ab0'); fire(cxp, 0);
    for (const [x, z, c] of [[cxp - 6, -2, '#ffb347'], [cxp - 6, 2.4, '#7fd0ff'], [cxp + 6, 0, '#ff7ab0']]) dmb.sph([x, 0.5, z], [1, 0.6, 1], 8, C(c), 0.3);
    lamp(2, -W / 2 + 2, 3, '#ffd27a'); lamp(2, W / 2 - 2, 3, '#ffd27a');
  } else if (kind === 'observatory') {
    const ox = 9; for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; mb.cyl(ox + Math.cos(a) * 6.5, 0, Math.sin(a) * 6.5, 0.3, 0.3, 4.5, 8, C('#d8d8e0')); }
    const dome = []; for (let k = 0; k <= 6; k++) { const a = k / 6 * 1.45; dome.push([Math.cos(a) * 7 + 0.1, 4.5 + Math.sin(a) * 7]); }
    ringSurf(dmb, ox, 0, dome, 24, (i, q) => q === 0 || q === 1 ? C('#1a1e2a') : shadeC(C('#e8ecf4'), 0.9 + (i % 2) * 0.06));
    dmb.push([ox, 1.2, 0], M4.rotZ(-0.75)); dmb.cyl(0, 0, 0, 0.55, 0.8, 7, 12, C('#3a4a6a')); dmb.cyl(0, 6.6, 0, 0.85, 0.85, 0.5, 12, C('#c8a040')); dmb.pop();
    dmb.push([ox, 0, 0]); for (const a of [0, 2.1, 4.2]) dmb.cyl(Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8, 0.12, 0.1, 1.6, 5, C('#2a2a2a')); dmb.pop();
    dmb.box(1, 1, -W / 2 + 1, 1.2, 4, -W / 2 + 6, glowC(C('#2a3a8a')), false, true);
    for (let k = 0; k < 12; k++) dmb.sph([1.25, 1.4 + R(k, 90) * 2.4, -W / 2 + 1.4 + R(k, 91) * 4.2], 0.08, 4, glowC(C('#ffffff')), 0);
    mb.box(L - 6, 0, W / 2 - 3, L - 2, 0.5, W / 2 - 2, C('#6a4a2e')); mb.box(L - 6, 0, -W / 2 + 2, L - 2, 0.5, -W / 2 + 3, C('#6a4a2e'));
    light(ox, 6, 0, 20, [0.7, 0.8, 1]);
  } else if (kind === 'hotspring') {
    for (let k = 0; k < 22; k++) { const a = k / 22 * 6.28; mb.ico(cxp + Math.cos(a) * 6.2, 0.35, Math.sin(a) * 6.2, 0.7 + R(k, 92) * 0.4, 0, () => shadeC(C('#8a8478'), 0.85 + R(k, 93) * 0.2)); }
    dmb.cyl(cxp, 0.15, 0, 5.8, 5.8, 0.2, 24, [0.45, 0.85, 0.95, 0.85]);
    (s.plumes = s.plumes || []).push({ p: mb.tf([cxp, 0.6, 0]), r0: 1.5, r1: 6, h: 22, n: 14, b: 1, sp: 2.5, wind: 0.3, a: 0.35 }); // rising steam
    for (const [z, c] of [[-W / 2 + 2, '#ff8a8a'], [-W / 2 + 4, '#8ad0ff']]) dmb.box(3, 0.02, z, 6, 0.06, z + 1.2, C(c), false, true);
    lamp(2, W / 2 - 2, 2.4, '#ffe0a0'); light(cxp, 3, 0, 18, [0.7, 0.9, 1]);
  } else if (kind === 'cafe') {
    mb.box(1, 0, -6, 3, 1.2, 6, C('#6a4a2e')); dmb.box(0.9, 1.2, -6.1, 3.1, 1.32, 6.1, C('#e8dcc8'), false, true);
    dmb.box(0.2, 2.2, -3, 0.4, 4.4, 3, glowC(C('#2a6a4a')), false, true);
    for (let k = 0; k < 4; k++) dmb.cyl(2, 1.32, -4.5 + k * 3, 0.25, 0.22, 0.4, 8, C(['#ffffff', '#e86a4a', '#ffd27a', '#7fd0ff'][k]));
    for (const [x, z] of [[11, -5], [11, 5], [18, -4], [18, 4]]) {
      mb.cyl(x, 0, z, 1.3, 1.3, 1, 14, C('#f4f0e8')); for (const a of [0, 1.57, 3.14, 4.71]) mb.cyl(x + Math.cos(a) * 2, 0, z + Math.sin(a) * 2, 0.45, 0.45, 0.6, 8, C('#c86a3a'));
      dmb.cyl(x, 1, z, 0.07, 0.07, 2.5, 4, C('#dcdcdc')); dmb.cone(x, 3.4, z, 2.6, 1, 10, C(R(x, z) > 0.5 ? '#e84a4a' : '#4ab0e8'));
    }
    light(10, 3, 0, 20, [1, 0.85, 0.6]);
  } else if (kind === 'library') {
    for (const z0 of [-W / 2 + 0.5, W / 2 - 1.5]) { mb.box(1, 0, z0, 12, 5, z0 + 1, C('#5a3a22')); for (let r = 0; r < 4; r++) for (let k = 0; k < 20; k++) dmb.box(1.3 + k * 0.53, 0.3 + r * 1.2, z0 - 0.02, 1.7 + k * 0.53, 1.1 + r * 1.2 - R(k, r) * 0.3, z0 + 1.02, C(['#a83a3a', '#3a6aa8', '#3a8a4a', '#d8a83a', '#6a3a8a'][(k + r * 3) % 5]), false, true); }
    mb.box(0.5, 0, -6, 1.5, 5, 6, C('#5a3a22'));
    for (const [x, z] of [[10, -2.5], [10, 2.5], [16, 0]]) { mb.box(x - 1, 0, z - 1, x + 1, 0.6, z + 1, C('#8a3a2a')); mb.box(x - 1, 0.6, z - 1, x - 0.6, 1.6, z + 1, C('#7a3222')); }
    dmb.sph([19, 1.5, -6], 1.2, 12, C('#3a7ac8'), 0.3); dmb.cyl(19, 0, -6, 0.1, 0.4, 0.4, 6, C('#c8a040'));
    lamp(7, 0, 2.8, '#ffe0a0'); lamp(14, -4, 2.8, '#ffe0a0'); light(10, 3, 0, 18, [1, 0.85, 0.6]);
  } else if (kind === 'garden') {
    for (const [x0, z0] of [[2, -8], [2, 4], [12, -8], [12, 5]]) { mb.box(x0, 0, z0, x0 + 6, 0.6, z0 + 3, C('#6a4a2e')); for (let k = 0; k < 14; k++) dmb.sph([x0 + 0.5 + R(k, x0) * 5, 0.9, z0 + 0.5 + R(k, z0 + 50) * 2], 0.35, 5, C(['#ff5a8a', '#ffd23a', '#ffffff', '#b05aff', '#ff8a3a'][k % 5]), 0.2); }
    mb.cyl(L * 0.55, 0, 0, 2.4, 2.4, 0.8, 16, C('#c8c4b8')); dmb.cyl(L * 0.55, 0.8, 0, 2, 2, 0.05, 16, [0.5, 0.8, 1, 0.8]); dmb.cyl(L * 0.55, 0.8, 0, 0.3, 0.2, 2, 8, C('#c8c4b8')); dmb.sph([L * 0.55, 3, 0], 0.6, 8, [0.6, 0.9, 1, 0.3], 0);
    for (const z of [-5.5, 5.5]) { dmb.cyl(L - 4, 0, z, 0.3, 0.25, 2.5, 6, C('#6a4a32')); dmb.sph([L - 4, 3.2, z], 1.8, 8, C('#4a9a4a'), 0.3); }
    light(L * 0.55, 3, 0, 18, [0.9, 1, 0.8]);
  } else if (kind === 'arcade') {
    for (let k = 0; k < 6; k++) { const z = -7.5 + k * 3; mb.box(1, 0, z - 0.9, 2.6, 2.6, z + 0.9, C(['#2a2a8a', '#8a2a6a', '#2a6a8a'][k % 3])); dmb.box(2.62, 1.4, z - 0.6, 2.66, 2.3, z + 0.6, glowC(C(['#5aff8a', '#ff5ad8', '#5ad8ff', '#ffd25a'][k % 4])), false, true); dmb.box(2.6, 1.1, z - 0.6, 3.1, 1.2, z + 0.6, C('#1a1a1a'), false, true); }
    mb.box(12, 0, -2, 15, 3.4, 2, C('#e84a4a')); dmb.box(12.2, 1.4, -1.8, 14.8, 3.2, 1.8, [0.7, 0.9, 1, 0.3], false, true); for (let k = 0; k < 8; k++) dmb.sph([12.6 + R(k, 1) * 1.8, 1.6, -1.4 + R(k, 2) * 2.8], 0.3, 5, C(['#ffd23a', '#5ad8ff', '#ff5ad8'][k % 3]), 0.3);
    dmb.box(0.3, 3.2, -9, 0.5, 3.5, 9, glowC(C('#ff5ad8')), false, true); dmb.box(0.3, 3.8, -9, 0.5, 4.1, 9, glowC(C('#5ad8ff')), false, true);
    light(6, 3, 0, 20, [0.9, 0.5, 1]);
  } else if (kind === 'campsite') {
    const tent = (x, z, c) => { const col = C(c); mb.quad([x - 2, 0, z - 2], [x - 2, 0, z + 2], [x, 2.6, z + 2], [x, 2.6, z - 2], col); mb.quad([x + 2, 0, z + 2], [x + 2, 0, z - 2], [x, 2.6, z - 2], [x, 2.6, z + 2], shadeC(col, 0.8)); mb.tri([x - 2, 0, z - 2], [x, 2.6, z - 2], [x + 2, 0, z - 2], shadeC(col, 0.9)); dmb.tri([x - 2, 0, z + 2.01], [x + 2, 0, z + 2.01], [x, 2.6, z + 2.01], C('#2a2a2a')); };
    tent(5, -5, '#e8a03a'); tent(5, 5, '#3a8ae8'); fire(14, 0);
    for (const [z, a] of [[-3, 0], [3, 0]]) { dmb.push([14, 0.4, z], M4.rotZ(Math.PI / 2)); dmb.cyl(0, -2, 0, 0.4, 0.4, 4, 8, C('#6a4a2e')); dmb.pop(); mb.box(12, 0, z - 0.4, 16, 0.6, z + 0.4, C('#6a4a2e'), true, false); }
    lamp(9, 0, 2, '#ffd27a');
  } else if (kind === 'shrine') {
    const bx = 7; for (const z of [-3, 3]) mb.box(bx - 0.3, 0, z - 0.3, bx + 0.3, 6, z + 0.3, C('#5a3a22')); mb.box(bx - 0.6, 6, -3.6, bx + 0.6, 6.6, 3.6, C('#5a3a22'));
    const bell = []; for (let k = 0; k <= 6; k++) { const t = k / 6; bell.push([0.4 + 1.7 * Math.pow(t, 0.7), 5.6 - t * 3.4]); } ringSurf(dmb, bx, 0, bell, 20, () => C('#b8863a'));
    dmb.cyl(bx, 1.6, 0, 0.25, 0.25, 0.6, 8, C('#8a5a2a'));
    for (const [x, z] of [[3, -7], [3, 7], [13, -7], [13, 7], [19, -7], [19, 7]]) { mb.box(x - 0.6, 0, z - 0.6, x + 0.6, 1.4, z + 0.6, C('#8e8a80')); dmb.box(x - 0.5, 1.4, z - 0.5, x + 0.5, 2.3, z + 0.5, glowC(C('#ffc46a')), false, true); mb.box(x - 0.8, 2.3, z - 0.8, x + 0.8, 2.6, z + 0.8, C('#6e6a60')); light(x, 2, z, 10, [1, 0.75, 0.4]); }
    mb.cyl(14, 0, 0, 1.4, 1.1, 0.9, 12, C('#6e6a60')); dmb.cyl(14, 0.9, 0, 1.1, 1.1, 0.05, 12, [0.5, 0.8, 1, 0.8]);
    for (let k = 0; k < 10; k++) dmb.sph([2 + R(k, 88) * 18, 3 + R(k, 89) * 3, (R(k, 90) - 0.5) * 14], 0.12, 4, glowC(C('#ffe0a0')), 0);
  } else if (kind === 'museum') {
    for (let k = 0; k < 5; k++) { const x = 4 + (k % 3) * 7, z = k < 3 ? -4.5 : 4.5; mb.box(x - 1, 0, z - 1, x + 1, 1.2, z + 1, C('#e8e4dc')); dmb.ico(x, 2, z, 0.7, 1, () => glowC(C(['#ff5a5a', '#5aff8a', '#5ab0ff', '#ffd25a', '#d85aff'][k]))); light(x, 2.4, z, 6, [1, 1, 1]); }
    for (const z of [-2.4, 2.4]) { for (let k = 0; k < 6; k++) dmb.cyl(3 + k * 3.4, 0, z, 0.1, 0.1, 1, 5, C('#c8a040')); dmb.box(3, 0.85, z - 0.05, 20, 0.95, z + 0.05, C('#a82a2a'), false, true); }
    dmb.box(0.6, 1, -6, 0.8, 4, 6, C('#2a2a3a'), false, true); for (let k = 0; k < 3; k++) dmb.box(0.82, 1.5, -5 + k * 3.6, 0.86, 3.5, -2.4 + k * 3.6, C(['#d8c8a8', '#a8c8d8', '#c8d8a8'][k]), false, true);
  }
}

// the ground of a landmark island isn't flat: rolling hills, sharp ridges, tall rock pillars and ravines cut down to the water.
// Kept off the beach, the landmark's own foot and its elevator, so everything you need to walk to stays reachable.
// one floating isle: a grassy top with a ragged outline, a dirt lip, then a jagged layered rock underside that narrows
// to a point, with a few rock stalactites and roots hanging off it. shape 0 = deep cone, 1 = bowl, 2 = thin slab, 3 = long drip
// where Tobin's balloon hangs: just off an island's edge, tied with a short rope to a post at the rim
function balloonSpot(mb, rim, cx, cz, a, C) {
  let e = rim[0], bd = 9; for (const q of rim) { const d = Math.abs(((Math.atan2(q[2] - cz, q[0] - cx) - a) % 6.2832 + 9.4248) % 6.2832 - 3.1416); if (d < bd) { bd = d; e = q; } }
  const dx = e[0] - cx, dz = e[2] - cz, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, an = [cx + dx * 1.01 - uz * 2.5, e[1] - 0.3, cz + dz * 1.01 + ux * 2.5]; // the rim ring is at 0.97 of the isle, its lip at about 1.02
  mb.cyl(an[0], an[1] - 0.3, an[2], 0.35, 0.3, 1.9, 8, C('#6a4a32')); mb.cyl(an[0], an[1] + 1.4, an[2], 0.42, 0.42, 0.25, 8, C('#4a3424'));
  const p = [cx + dx * 1.06 + ux * 4, e[1] + 2.4, cz + dz * 1.06 + uz * 4];
  return { p, anchor: [an[0], an[1] + 1.5, an[2]], yaw: Math.atan2(cx - p[0], cz - p[2]), e, u: [ux, uz] };
}
function floatIsle(mb, dmb, x, z, top, r, shape, sd, R, grass, rock0, raw) { // raw: use rock0 as it is (not warmed towards sandstone)
  const rock = raw ? rock0 : mixC(mixC(rock0, hex('#a89a86'), 0.55), hex('#ffffff'), 0.08), M = 30, P = [R(sd, 1) * 6.28, R(sd, 2) * 6.28, R(sd, 3) * 6.28], dirt = hex('#6b4a32'), dirt2 = hex('#58402c'), band = shadeC(rock, 0.78);
  const out = i => { const a = i / M * 6.283; return 1 + 0.1 * Math.sin(2 * a + P[0]) + 0.07 * Math.sin(3 * a + P[1]) + 0.045 * Math.sin(5 * a + P[2]) + (R(i, sd + 4) - 0.5) * 0.06; };
  const D = r * [1.25, 0.62, 0.32, 1.9][shape];
  // rings: [radius share, depth below the top, kind 0 grass / 1 dirt / 2 rock, how jagged]
  const S = shape === 1 ? [0.97, 0.9, 0.72, 0.46, 0.2, 0.04] : shape === 2 ? [0.98, 0.9, 0.6, 0.25, 0.03] : shape === 3 ? [0.9, 0.62, 0.48, 0.3, 0.2, 0.1, 0.03] : [0.94, 0.78, 0.58, 0.38, 0.18, 0.04];
  const rings = [[0, 0.4, 0, 0], [0.35, 0.3, 0, 0.02], [0.7, 0.15, 0, 0.02], [0.97, 0, 0, 0], [1.0, -0.35, 0, 0], [1.02, -1.6, 1, 0.02], [0.99, -4.5, 1, 0.03]];
  S.forEach((q, j) => rings.push([q, -4.5 - D * (j + 1) / S.length, 2, 0.16]));
  const V = rings.map(([q, dy, kind, jag], j) => { const row = []; for (let i = 0; i < M; i++) { const a = i / M * 6.283, o = out(i) * q * r * (1 + (R(i * 7 + j, sd + 5) - 0.5) * jag * 2), yy = top + dy + (kind === 2 ? (R(i + j * 31, sd + 6) - 0.5) * D * 0.14 : j > 0 && j < 3 ? (R(i + j * 31, sd + 16) - 0.5) * 0.5 : 0); row.push([x + Math.cos(a) * o, yy, z + Math.sin(a) * o]); } return row; });
  const colOf = (kind, y, i, j) => kind === 0 ? shadeC(grass, 0.92 + R(i, j + sd) * 0.12) : kind === 1 ? shadeC(j % 2 ? dirt : dirt2, 0.9 + R(i, j + sd + 1) * 0.15)
    : (c => [c[0], c[1], c[2], 0.991])(shadeC(Math.floor((top - y) / 6 + R(i >> 2, sd + 7) * 0.6) % 3 === 1 ? band : Math.floor((top - y) / 6 + R(i >> 2, sd + 7) * 0.6) % 3 === 2 ? mixC(rock, hex('#b58a62'), 0.25) : rock, 0.8 + R(i * 5 + j, sd + 8) * 0.22));
  for (let j = 0; j + 1 < V.length; j++) for (let i = 0; i < M; i++) {
    const a = V[j][i], b = V[j][(i + 1) % M], c = V[j + 1][(i + 1) % M], d = V[j + 1][i], kind = Math.max(rings[j][2], j + 1 < rings.length ? (rings[j + 1][2] === 2 ? 2 : rings[j][2]) : 2);
    const col = colOf(j <= 3 ? 0 : kind, (a[1] + c[1]) / 2, i, j);
    if (j === 0) mb.tri(a, c, d, col); else mb.quad(a, b, c, d, col);
  }
  const L = V[V.length - 1]; let cxp = 0, czp = 0; for (const p of L) { cxp += p[0]; czp += p[2]; } const tip = [cxp / M, top - 4.5 - D * 1.08, czp / M];
  for (let i = 0; i < M; i++) mb.tri(L[i], L[(i + 1) % M], tip, colOf(2, tip[1], i, 99));
  // stalactites of rock hanging from the underside
  const ns = 2 + Math.floor(R(sd, 9) * 4);
  for (let t = 0; t < ns; t++) {
    const j = 8 + Math.floor(R(t, sd + 10) * Math.max(1, S.length - 2)), i = Math.floor(R(t, sd + 11) * M), p = V[Math.min(j, V.length - 1)][i], len = D * (0.25 + R(t, sd + 12) * 0.5), w = r * (0.08 + R(t, sd + 13) * 0.08);
    const q = [p[0] + (x - p[0]) * 0.15, p[1] + 2, p[2] + (z - p[2]) * 0.15], tp = [q[0] + (R(t, sd + 14) - 0.5) * w, q[1] - len, q[2] + (R(t, sd + 15) - 0.5) * w], six = [];
    for (let e = 0; e < 6; e++) { const a = e / 6 * 6.283 + t; six.push([q[0] + Math.cos(a) * w * (0.8 + R(e, t + sd) * 0.4), q[1], q[2] + Math.sin(a) * w * (0.8 + R(e, t + sd) * 0.4)]); }
    for (let e = 0; e < 6; e++) mb.tri(six[e], six[(e + 1) % 6], tp, colOf(2, q[1] - len * 0.5, e, t + 40), true);
  }
  // roots and vines hanging over the lip
  const nr = Math.round(r / 4);
  for (let t = 0; t < nr; t++) {
    const i = Math.floor(R(t, sd + 20) * M), p = V[4][i], len = 3 + R(t, sd + 21) * (r * 0.25), wv = 0.25 + R(t, sd + 22) * 0.3, a = i / M * 6.283 + 1.57, ox = Math.cos(a) * wv, oz = Math.sin(a) * wv;
    const col = R(t, sd + 23) < 0.5 ? hex('#3f5a2e') : hex('#4a3626'), sway = (R(t, sd + 24) - 0.5) * 2, nx = (p[0] - x) / r * 0.6, nz = (p[2] - z) / r * 0.6;
    let prev = [p[0] + nx, p[1] + 0.5, p[2] + nz];
    for (let g = 1; g <= 3; g++) { const cur = [p[0] + nx * (1 + g * 0.3) + sway * g * 0.4, p[1] + 0.5 - len * g / 3, p[2] + nz * (1 + g * 0.3) + sway * g * 0.3], w = 1 - g * 0.25;
      dmb.tri2([prev[0] - ox, prev[1], prev[2] - oz], [prev[0] + ox, prev[1], prev[2] + oz], [cur[0] + ox * w, cur[1], cur[2] + oz * w], col); dmb.tri2([prev[0] - ox, prev[1], prev[2] - oz], [cur[0] + ox * w, cur[1], cur[2] + oz * w], [cur[0] - ox * w, cur[1], cur[2] - oz * w], col); prev = cur; }
  }
  return V[3]; // the rim, for walls and anything placed along the edge
}
function landRelief(N, x, z, e, I0, h) {
  if (!I0 || e <= 0.04 || I0.kind === 'special' || I0.kind === 'plaza' || I0.kind === 'hub') return h;
  const r = Math.hypot(x - I0.x, z - I0.z), foot = (I0.LR || 0) * (I0.kind === 'floating' ? 0 : 1.05) + 34;
  const dir = LAND_DIRS[I0.dir || 0], px = I0.x + dir[0] * ((I0.LR || 0) + 14), pz = I0.z + dir[1] * ((I0.LR || 0) + 14);
  const keep = Math.min(smooth(foot, foot + 60, r), smooth(40, 90, Math.hypot(x - px, z - pz)), smooth(12, 70, Math.hypot(x - I0.x, z - I0.z) - (I0.kind === 'floating' ? 0 : 1e9)) || 1, smooth(0.04, 0.22, e));
  if (keep <= 0) return h;
  const sd = (I0.id || '').length * 7 + Math.round(I0.x * 0.013) % 97; let add = 0;
  // hills and ridges
  add += (N.fbm(x / 230, z / 230, 240 + sd, 3) - 0.42) * 26;
  const rg = 1 - Math.abs(2 * N.fbm(x / 180 + 9, z / 180, 241 + sd, 3) - 1); add += rg * rg * rg * 38;
  // tall rock pillars, each its own height and width, with a ledge or two
  const S = 170, ci = Math.floor(x / S), cj = Math.floor(z / S);
  for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) {
    if (N.hash(i, j, 250 + sd) > 0.42) continue;
    const qx = (i + 0.2 + N.hash(i, j, 251) * 0.6) * S, qz = (j + 0.2 + N.hash(i, j, 252) * 0.6) * S, R0 = 14 + N.hash(i, j, 253) * 18, H0 = 40 + N.hash(i, j, 254) * 90;
    const d = Math.hypot(x - qx, z - qz) * (1 + 0.18 * Math.sin(Math.atan2(z - qz, x - qx) * 5 + i)), t = smooth(R0 + 5, R0 - 1, d);
    if (t > 0) { const ledge = smooth(R0 * 0.55, R0 * 0.35, d); add = Math.max(add, H0 * (0.62 + 0.38 * ledge) * t + (N.v(x / 6, z / 6, 255) - 0.5) * 3 * t); }
  }
  h += add * keep;
  // ravines: narrow winding dry cracks with steep sides and a stony floor just above the sea
  const rv = Math.abs(N.fbm(x / 320, z / 320, 260 + sd, 3) - 0.5), w = 0.018;
  if (rv < w * 1.6) { const k = smooth(w * 1.6, w * 0.5, rv) * keep; h = h + (2.2 + (N.v(x / 9, z / 9, 262) - 0.5) * 1.2 - h) * k; }
  return h;
}
// Berekor's land when every island is a landmark (owner only): the plaza island is the old mainland round the
// plaza, cut round with a beach; everywhere else is sea with the giant landmark islands in it
Terrain.prototype.infoBerekorLands = function (x, z) {
  const N = this.N, LI = landsOf('berekor'), wob = N.fbm(x / 420, z / 420, 231, 3) - 0.5;
  const eh = berekorHubE(x, z, wob); let e = -2, I0 = null;
  for (const I of LI) { if (I.kind === 'hub') continue; const dd = Math.hypot(x - I.x, z - I.z); if (dd > I.R * 1.9) continue; const ee = 1 - dd / (I.R * (1 + 0.45 * wob)); if (ee > e) { e = ee; I0 = I; } }
  if (eh >= e) {
    // the plaza island: the land as it always was, sloping into the sea at the edge
    if (eh < -0.05) return { h: Math.max(-36, eh * 90 - 6), b: 0, temp: 0.5, moist: 0.5, vol: 0 };
    this.raw = true; const o = this.info(x, z); this.raw = false;
    const k = smooth(-0.05, 0.22, eh); o.h = o.h * k + Math.min(o.h, Math.max(-36, eh * 90 - 6)) * (1 - k);
    if (o.b !== 9 && o.b !== 10) { if (o.h < -1.5) o.b = 0; else if (o.h < 1.6) o.b = 1; }
    return o;
  }
  let h = e > 0 ? 1.7 + 3.5 * smooth(0, 0.3, e) + (N.fbm(x / 60, z / 60, 207, 2) - 0.5) * 1.6 * smooth(0, 0.1, e) : Math.max(-36, e * 90);
  h = landRelief(N, x, z, e, I0, h);
  let lmk = false;
  if (I0 && I0.H) { const p = landProfile(I0, Math.hypot(x - I0.x, z - I0.z), N, x, z); if (p > h && p > 0.5) { h = p; lmk = p > 6; } }
  let b;
  if (h < -1.5) b = 0; else if (h < 1.6) b = 1;
  else if (lmk && I0.kind === 'volcano') b = h > 20 ? 11 : 2;
  else if (lmk && I0.kind === 'cloudspire') b = h > I0.H * 0.55 ? 5 : h > 40 ? 6 : 3;
  else if (lmk && I0.kind === 'mesa') b = h > 25 ? 12 : 2;
  else b = N.v(x / 260, z / 260, 219) > 0.55 ? 3 : 2;
  return { h, b, temp: 0.5, moist: 0.5, vol: lmk && I0.kind === 'volcano' ? 1 : 0, special: lmk ? I0.id : null };
};
