// Storm Tamer: the map plan. Farmland on the outside, houses in the middle ring, a downtown of flats, offices and
// towers in the centre. Same plan every game (seeded). Returns roads, fields, pads (pavements) and a list of things.
const Layout = (() => {
  function make(K) {
    const R = Art.rng(20261227), S = 640, H = S / 2, G = 35, TOWN = 105, SUB = 175;
    const L = { size: S, roads: [], fields: [], pads: [], yards: [], things: [] };
    const cells = new Map(), CS = 4; // occupancy hash, 4 m cells
    const key = (i, j) => i * 10007 + j;
    function free(x, z, r, onRoad) {
      if (Math.abs(x) > H - r - 2 || Math.abs(z) > H - r - 2) return false;
      if (!onRoad) for (const rd of L.roads) if (!rd.walk && !rd.soft) { // keep things off roads
        const ax = rd.a[0], az = rd.a[1], bx = rd.b[0], bz = rd.b[1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
        if (Math.hypot(x - ax - dx * t, z - az - dz * t) < rd.w / 2 + r * 0.8) return false;
      }
      const i0 = Math.floor((x - r) / CS), i1 = Math.floor((x + r) / CS), j0 = Math.floor((z - r) / CS), j1 = Math.floor((z + r) / CS);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const c = cells.get(key(i, j)); if (c) for (const o of c) if (Math.hypot(o.x - x, o.z - z) < o.r + r) return false; }
      return true;
    }
    function put(k, x, z, rot = R() * Math.PI * 2, force = false, col = null) {
      const kd = K[k]; if (!kd) return null; const r = kd.r * 0.9;
      if (!force && !free(x, z, r, VEH[k] && Math.abs(x) < SUB + 1 && Math.abs(z) < SUB + 1 || VEH[k] === 2)) return null;
      const o = { k, x, z, rot, r, col }; L.things.push(o);
      const i0 = Math.floor((x - r) / CS), i1 = Math.floor((x + r) / CS), j0 = Math.floor((z - r) / CS), j1 = Math.floor((z + r) / CS);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const kk = key(i, j); if (!cells.has(kk)) cells.set(kk, []); cells.get(kk).push(o); }
      return o;
    }
    const VEH = { car: 1, bus: 2, truck: 2 };
    const road = (a, b, w, o = {}) => L.roads.push(Object.assign({ a, b, w }, o));
    const pick = a => a[Math.floor(R() * a.length)];
    const CARS = [0xb8322c, 0x2c4f8a, 0xe8e6e0, 0x1e1f22, 0x8a8f94, 0x3d6b45, 0xd2a03a, 0x6b2a3a, 0x4a86b8];
    const HOUSE = [0xf0ece0, 0xc9d8de, 0xe8dcb8, 0xbfcfb4, 0xe2c8b6, 0xd0d4d8, 0xf4e6c8];

    // --- roads: town + suburb grid, two long country roads, a dirt track ---
    for (let v = -SUB; v <= SUB; v += G) { road([v, -SUB], [v, SUB], 10); road([-SUB, v], [SUB, v], 10); }
    road([0, SUB], [0, H], 9); road([0, -SUB], [0, -H], 9); road([SUB, 0], [H, 0], 9); road([-SUB, 0], [-H, 0], 9);
    road([-SUB, -SUB], [-H, -H], 6, { dirt: true, soft: true }); road([SUB, SUB], [H - 10, H - 30], 6, { dirt: true, soft: true });

    // --- downtown blocks ---
    const blocks = [];
    for (let bx = -SUB + G / 2; bx < SUB; bx += G) for (let bz = -SUB + G / 2; bz < SUB; bz += G) blocks.push([bx, bz]);
    for (const [bx, bz] of blocks) {
      const town = Math.abs(bx) < TOWN && Math.abs(bz) < TOWN, core = Math.abs(bx) < G && Math.abs(bz) < G;
      if (!town) continue;
      L.pads.push({ x: bx, z: bz, w: 25.5, h: 25.5, c: '#a6a299' });
      const roll = R(), ring = Math.max(Math.abs(bx), Math.abs(bz));
      if (core) put(pick(['tower', 'tower2']), bx, bz, (R() < 0.5 ? 0 : Math.PI / 2), true);
      else if (ring < 70 && roll < 0.3) put(pick(['tower', 'tower2']), bx, bz, (R() < 0.5 ? 0 : Math.PI / 2), true);
      else if (roll < 0.12) { // park
        L.pads.push({ x: bx, z: bz, w: 22, h: 22, c: '#4e6a35' });
        for (let i = 0; i < 9; i++) put(pick(['tree', 'bigtree', 'tree']), bx + (R() - 0.5) * 18, bz + (R() - 0.5) * 18);
        for (let i = 0; i < 10; i++) put('bush', bx + (R() - 0.5) * 20, bz + (R() - 0.5) * 20);
        for (let i = 0; i < 4; i++) put('bin', bx + (R() - 0.5) * 20, bz + (R() - 0.5) * 20);
      } else if (roll < 0.22) { // car park
        L.pads.push({ x: bx, z: bz, w: 23, h: 23, c: '#47494b', lines: true });
        for (let xx = -9; xx <= 9; xx += 3) for (const zz of [-8, 8]) if (R() < 0.75) put('car', bx + xx, bz + zz, (zz < 0 ? 0 : Math.PI) + (R() - 0.5) * 0.1, false, pick(CARS));
      } else if (ring < 70 || roll < 0.55) put(R() < 0.5 ? 'office' : 'office2', bx, bz, R() < 0.5 ? 0 : Math.PI / 2, true);
      else { put('flats', bx - 2, bz - 4, 0, true); put('flats', bx + 2, bz + 8.5, Math.PI, false) || put('tree', bx + 6, bz + 9); }
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, d = 11.5; put(R() < 0.5 ? 'bin' : 'bush', bx + Math.cos(a) * d + (R() - 0.5) * 12 * Math.abs(Math.sin(a)), bz + Math.sin(a) * d + (R() - 0.5) * 12 * Math.abs(Math.cos(a))); }
    }

    // --- suburbs: four houses per block with gardens, specials on a few blocks ---
    const specials = { '-52.5,157.5': 'church', '122.5,-17.5': 'gas', '-122.5,-52.5': 'water', '52.5,-122.5': 'flats', '157.5,52.5': 'gas', '-157.5,17.5': 'church', '122.5,122.5': 'flats', '-122.5,-157.5': 'flats' };
    for (const [bx, bz] of blocks) {
      const town = Math.abs(bx) < TOWN && Math.abs(bz) < TOWN; if (town) continue;
      const sp = specials[bx + ',' + bz];
      if (sp) { put(sp, bx, bz, sp === 'gas' ? (bx > 0 ? -Math.PI / 2 : Math.PI / 2) : (R() < 0.5 ? 0 : Math.PI), true); for (let i = 0; i < 6; i++) put(pick(['tree', 'bush', 'bin', 'car']), bx + (R() - 0.5) * 24, bz + (R() - 0.5) * 24, undefined, false, pick(CARS)); continue; }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const hx = bx + sx * 6.2, hz = bz + sz * 6.2, face = sz > 0 ? 0 : Math.PI; // house fronts face the nearest east-west road
        const kind = R() < 0.7 ? 'house' : 'houseB';
        put(kind, hx, hz, face, true, kind === 'house' ? pick(HOUSE) : null);
        const fz = hz + sz * 6.2; // front garden towards the road
        if (R() < 0.7) put('car', hx + sx * 2.5, fz - sz * 0.6, face + Math.PI / 2 * (R() < 0.5 ? 1 : 0), false, pick(CARS));
        put('mailbox', hx - sx * 3.5, fz + sz * 0.3, face); put('bin', hx + sx * 4.2, fz - sz * 1.8);
        if (R() < 0.6) put('bush', hx - sx * 2, fz - sz * 0.4); if (R() < 0.5) put(R() < 0.6 ? 'tree' : 'bigtree', hx - sx * 4.5, hz - sz * 4.5);
        if (R() < 0.35) put('shed', hx + sx * 4.6, hz - sz * 4.4, face);
      }
      // a fence down the middle between back gardens
      for (const sx of [-1, 1]) put('fence', bx + sx * 7, bz, 0); put('fence', bx, bz + 0.1, 0);
    }
    // street trees and parked cars along every town and suburb road
    for (let v = -SUB; v <= SUB; v += G) for (let t = -SUB + 6; t <= SUB - 6; t += 7) {
      if (Math.abs((t + SUB) % G) < 7 || Math.abs((t + SUB) % G - G) < 7) continue;
      const town = Math.abs(v) < TOWN && Math.abs(t) < TOWN;
      for (const s of [-1, 1]) {
        if (R() < (town ? 0.35 : 0.18)) put('car', v + s * 3.2, t, s > 0 ? 0 : Math.PI, false, pick(CARS));
        if (R() < (town ? 0.35 : 0.18)) put('car', t, v + s * 3.2, s > 0 ? Math.PI / 2 : -Math.PI / 2, false, pick(CARS));
        if (!town && R() < 0.3) put('tree', v + s * 6.4, t); if (!town && R() < 0.3) put('tree', t, v + s * 6.4);
        if (town && R() < 0.2) put('bin', v + s * 5.8, t); if (town && R() < 0.2) put('bin', t, v + s * 5.8);
      }
    }
    // a couple of buses and lorries on the big roads
    for (const [x, z, r] of [[3, 40, 0], [-3, -60, Math.PI], [50, 3, Math.PI / 2], [-90, -3, -Math.PI / 2], [3, 120, 0], [-3, -125, Math.PI], [143, 3, Math.PI / 2], [-3, 150, Math.PI]]) put('bus', x, z, r, false, pick([0xd8a62a, 0x3a6aa8, 0xc23a2e]));
    for (const [x, z, r] of [[3, 220, 0], [-3, -240, Math.PI], [215, 3, Math.PI / 2], [-205, -3, -Math.PI / 2], [-3, 98, Math.PI], [108, -3, -Math.PI / 2]]) put('truck', x, z, r, false, pick([0x2a5a9a, 0xb83228, 0x3a7048, 0xe8e2d6]));

    // --- farmland: fields, farms, hedges and woods ---
    const FC = 46; // field cells
    const farms = [[-240, 240], [215, 250], [250, -215], [-250, -150], [-75, 255], [110, -250], [255, 75], [-255, 50], [60, 250], [-250, -255]];
    for (let cx = -H + FC / 2; cx < H; cx += FC) for (let cz = -H + FC / 2; cz < H; cz += FC) {
      if (Math.abs(cx) < SUB + 12 && Math.abs(cz) < SUB + 12) continue; if (Math.abs(cx) < 14 || Math.abs(cz) < 14) continue;
      if (farms.some(([fx, fz]) => Math.hypot(fx - cx, fz - cz) < 36)) continue;
      const kind = pick(['wheat', 'wheat', 'soil', 'green', 'corn']), w = FC - 6 - R() * 4, h = FC - 6 - R() * 4;
      L.fields.push({ x: cx, z: cz, w, h, rot: 0, kind });
      if (kind === 'wheat' && R() < 0.75) for (let i = 0; i < 8; i++) put('hay', cx + (R() - 0.5) * (w - 6), cz + (R() - 0.5) * (h - 6), R() * Math.PI);
      // hedge/fence line along one edge, trees on the corners
      const fx = R() < 0.5;
      for (let t = -w / 2 + 2; t < w / 2 - 1; t += 3.3) put('fence', fx ? cx + t : cx - w / 2 - 1.2, fx ? cz - h / 2 - 1.2 : cz + t, fx ? 0 : Math.PI / 2, true);
      if (R() < 0.6) put(pick(['tree', 'bigtree', 'pine']), cx + w / 2 + 1.5, cz + h / 2 + 1.5);
      if (R() < 0.3) put('bush', cx - w / 2 - 1.5, cz + h / 2 + 1.5);
    }
    for (const [fx, fz] of farms) {
      L.yards.push({ x: fx, z: fz, r: 26 });
      const a = Math.atan2(-fz, -fx);
      put('barn', fx, fz, a + Math.PI / 2, true); put('silo', fx + Math.cos(a + 1.2) * 12, fz + Math.sin(a + 1.2) * 12, 0, true); put('silo', fx + Math.cos(a + 1.55) * 12.5, fz + Math.sin(a + 1.55) * 12.5, 0);
      put('house', fx + Math.cos(a - 1.3) * 16, fz + Math.sin(a - 1.3) * 16, a + Math.PI / 2, false, pick(HOUSE)); put('shed', fx + Math.cos(a + 2.6) * 13, fz + Math.sin(a + 2.6) * 13);
      for (let i = 0; i < 10; i++) put('hay', fx + (R() - 0.5) * 34, fz + (R() - 0.5) * 34, R() * 3);
      for (let i = 0; i < 4; i++) put('bin', fx + (R() - 0.5) * 22, fz + (R() - 0.5) * 22);
      for (let i = 0; i < 26; i++) { const t = i / 26 * Math.PI * 2; put('fence', fx + Math.cos(t) * 25, fz + Math.sin(t) * 25, -t, false); }
      put('truck', fx + Math.cos(a) * 18, fz + Math.sin(a) * 18, a, false, pick([0xb83228, 0x2a5a9a]));
      for (let i = 0; i < 3; i++) put('car', fx + (R() - 0.5) * 20, fz + (R() - 0.5) * 20, R() * 6, false, pick(CARS));
    }
    // woods in the far corners
    for (const [wx, wz] of [[-275, -275], [275, 275], [275, -120], [-140, -275], [150, 275], [-275, 150], [275, -275], [-275, 275]]) for (let i = 0; i < 40; i++) put(R() < 0.6 ? 'pine' : 'tree', wx + (R() - 0.5) * 40, wz + (R() - 0.5) * 40);
    // fences and post boxes along the country roads (the first food)
    for (const [ax, az, bx, bz] of [[0, SUB + 6, 0, H - 4], [0, -SUB - 6, 0, -H + 4], [SUB + 6, 0, H - 4, 0], [-SUB - 6, 0, -H + 4, 0]]) {
      const len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len;
      for (let t = 0; t < len; t += 3.4) for (const s of [-1, 1]) put('fence', ax + ux * t - uz * 7 * s, az + uz * t + ux * 7 * s, Math.atan2(-uz, ux), false);
      for (let t = 8; t < len; t += 22) { put('mailbox', ax + ux * t - uz * 5.4, az + uz * t + ux * 5.4, 0); put('bin', ax + ux * (t + 3) + uz * 5.4, az + uz * (t + 3) - ux * 5.4); }
      for (let t = 5; t < len; t += 9) for (const s of [-1, 1]) if (R() < 0.5) put('bush', ax + ux * t - uz * 9 * s, az + uz * t + ux * 9 * s);
    }
    put('radio', 200, 195, 0, true); put('radio', -210, -80, 0, true);
    L.start = { x: 0, z: 285 };
    return L;
  }
  return { make };
})();
