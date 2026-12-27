// Frostpeak: a snowy village by the sea, under a mountain. Four places, each a real building you walk into:
// the Ice Rink (east), the Observatory (west hill), the Soup Lodge (north west) and the Wind Shaft (north,
// at the foot of the mountain). The ship lands at the end of the pier in the south.
window.Worlds = window.Worlds || {};
Worlds.frost = {
  name: 'Frostpeak', music: 'frost', fog: 0xdfe8f2, hemi: [0xe8f0ff, 0x8e9aae],
  intro: ['Brr! Welcome to Frostpeak, little thruster.', 'Same as before: grab the fuel, open the places, do their jobs and bring me the four Fuel Cores.', 'Mind the ice. It\'s slippery!'],
  build(K, WD) {
    const B = K.B, C = K.C, PI = Math.PI;
    const sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
    const dot = Worlds.frost.dot();
    const TOWN = 2, OB = [-62, 0], LAKE = [52, 50];
    // ---------- the island ----------
    function ground(x, z) {
      const r = Math.hypot(x * 0.95, (z - 8) * 1.05) + Math.sin(Math.atan2(z, x) * 5) * 5;
      let h = TOWN - 4.5 * sm((r - 96) / 26) - 1.0 * sm((r - 86) / 10);
      h += 7 * sm(1 - (Math.hypot(x - OB[0], z - OB[1]) - 13) / 22);                       // the observatory hill
      h += 30 * sm((-z - 68) / 36) * (1 - 0.4 * sm((Math.abs(x) - 50) / 40)) + Math.sin(x * 0.13) * 2.2 * sm((-z - 72) / 20); // the mountain
      const dl = Math.hypot(x - LAKE[0], z - LAKE[1]); h += (TOWN - 1.2 - h) * sm(1 - (dl - 12) / 6);  // the frozen lake
      return h;
    }
    K.ground(ground); WD.water = 0;
    const pathPts = [[[0, 0], [0, -52]], [[0, 0], [-48, 0]], [[0, 0], [29, -4]], [[0, 0], [0, 92]], [[0, 0], [-20, -17]], [[0, 0], [40, 38]]];
    const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
    const pathD = (x, z) => Math.min(...pathPts.map(([a, b]) => segD(x, z, a, b)));
    B.terrain(340, 170, ground, (x, z, y) => {
      if (y < 0.9) return [0.66, 0.68, 0.7];                                   // pebbly shore
      if (Math.hypot(x - LAKE[0], z - LAKE[1]) < 13) return [0.7, 0.78, 0.84];
      const pd = pathD(x, z); if (pd < 2.2) return [0.74, 0.72, 0.7];          // trodden paths
      if (y > 14) return [0.62, 0.64, 0.7].map((v, i) => v + (Math.sin(x * 0.3 + z * 0.2) > 0.3 ? 0.3 : 0));  // rocky mountain with snow patches
      const k = 0.96 + Math.sin(x * 0.05) * Math.cos(z * 0.07) * 0.04; return [0.9 * k, 0.93 * k, 0.98 * k];
    });
    B.sea(0, 1800, 0x2a7aa6); B.sky(0x5a86c4, 0xaec6e4, 0xe6edf6, 18, 7, true);

    // ---------- the square ----------
    B.disc(13, 0.12, 'cobbles', 0, TOWN - 0.1, 0, { seg: 40, tile: 3 });
    // a stone fire pit in the middle with a real-looking flame
    B.disc(1.6, 0.45, 'stone', 0, TOWN, 0, { seg: 16, tile: 1.5 });
    for (let k = 0; k < 3; k++) B.rod([Math.cos(k * 2.1) * 0.7, TOWN + 0.5, Math.sin(k * 2.1) * 0.7], [-Math.cos(k * 2.1) * 0.5, TOWN + 0.6, -Math.sin(k * 2.1) * 0.5], 0.12, 0.12, 'woodDark');
    const flame = new THREE.Group(); flame.position.set(0, TOWN + 0.55, 0); K.scene.add(flame);
    for (const [r, h, col, y] of [[0.55, 1.3, 0xff7a1a, 0], [0.35, 0.95, 0xffc040, 0.05], [0.18, 0.55, 0xfff0a0, 0.08]]) { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), new THREE.MeshBasicMaterial({ color: col })); m.position.y = y + h / 2; flame.add(m); }
    K.anim(t => { flame.scale.set(1 + Math.sin(t * 13) * 0.06, 1 + Math.sin(t * 9.3) * 0.12 + Math.sin(t * 23) * 0.05, 1 + Math.cos(t * 11) * 0.06); flame.rotation.y = t * 0.7; });
    for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2 + 0.2, x = Math.cos(a) * 9.5, z = Math.sin(a) * 9.5; if (k % 2) B.lamp(x, TOWN, z); else B.bench(x, TOWN, z, -a + PI / 2); }

    // ---------- the four places' spots (houses keep clear of these) ----------
    const RX = 48, RZ = -4, RW = 46, RD = 32;                 // rink (long side along z)
    const LX0 = -28, LZ0 = -24, LRY = 0.86;                   // lodge
    const SX = 0, SZ = -58;                                   // shaft
    const busy = [[RX, RZ, 29], [OB[0], OB[1], 20], [LX0, LZ0, 18], [SX, SZ, 14], [LAKE[0], LAKE[1], 18], [0, 0, 15]];

    // ---------- snow houses: closed homes with real shut doors; roofs fit their walls ----------
    const walls = ['plasterSalmon', 'plasterTeal', 'plasterCream', 'plasterLilac', 'plasterSky', 'plasterButter', 'plasterWhite'];
    const rnd = Art.rng(29), tops = [];
    const cand = [];
    for (const [R, n, a0] of [[22, 14, 0.1], [35, 18, 0.3], [48, 20, 0.05]]) for (let i = 0; i < n; i++) { const a = a0 + i / n * PI * 2; cand.push([Math.sin(a) * R, Math.cos(a) * R]); }
    for (const [x, z] of cand) {
      if (tops.length >= 16) break;
      if (pathD(x, z) < 6.5 || busy.some(([bx, bz, br]) => Math.hypot(x - bx, z - bz) < br + 4) || tops.some(t => Math.hypot(t.x - x, t.z - z) < 11) || ground(x, z) < 1.6 || Math.abs(ground(x, z) - TOWN) > 0.6) continue;
      const i = tops.length, w = 6 + (i % 3 === 0 ? 1 : 0), d = 6, h = i % 4 === 1 ? 8.4 : 5.6, ry = Math.atan2(-x, -z), y = ground(x, z) - 0.05;
      B.house({ x, z, w, d, h, ry, y, wall: walls[i % walls.length], roof: 'gable', roofMat: 'roofSnow', rise: Math.min(d * 0.42, 2.6), windows: true });
      const c = Math.cos(ry), s = Math.sin(ry), fx = x + (d / 2 + 0.06) * s, fz = z + (d / 2 + 0.06) * c;
      B.put(B.boxGeo(1.3, 2.35, 0.08, 1.2), 'door', fx, y + 1.17, fz, ry); B.put(B.boxGeo(1.6, 2.6, 0.06, 1), 'woodDark', fx - s * 0.02, y + 1.3, fz - c * 0.02, ry);
      B.put(new THREE.SphereGeometry(0.06, 8, 6), 'brass', fx + c * 0.45 + s * 0.06, y + 1.1, fz - s * 0.45 + c * 0.06);
      B.box(1.8, 0.16, 0.7, 'stone', x + (d / 2 + 0.35) * s, y, z + (d / 2 + 0.35) * c, ry, { solid: false });
      if (h < 6) B.crate(x + w * 0.25 * c - (d / 2 + 0.62) * s, y, z - w * 0.25 * s - (d / 2 + 0.62) * c, 1.1, ry); // the way up onto the roof
      tops.push({ x, z, w, d, h, ry, y, rise: Math.min(d * 0.42, 2.6) });
    }
    for (const t of tops) { const c = Math.cos(t.ry), s = Math.sin(t.ry), y = t.y + t.h + t.rise + 0.75; for (const u of [-0.3, 0, 0.3]) K.fuel(t.x + u * t.w * c, y, t.z - u * t.w * s); }
    // snowy pines and rocks
    for (let k = 0; k < 70; k++) { const a = rnd() * 6.28, r = 24 + rnd() * 70, x = Math.cos(a) * r, z = Math.sin(a) * r; if (pathD(x, z) > 3 && ground(x, z) > 1.5 && !tops.some(t => Math.hypot(t.x - x, t.z - z) < 6.5) && !busy.some(([bx, bz, br]) => Math.hypot(x - bx, z - bz) < br + 1)) B.pine(x, ground(x, z) - 0.1, z, 0.9 + rnd() * 0.7, true); }
    for (let k = 0; k < 26; k++) { const a = rnd() * 6.28, r = 100 + rnd() * 18, x = Math.cos(a) * r, z = Math.sin(a) * r + 8; if (Math.abs(x) > 6 || z < 80) B.rockAt(x, ground(x, z) - 0.3, z, 0.8 + rnd() * 1.6, 'rock', k + 61); }

    // ---------- the pier and the ship ----------
    const PZ0 = 88, PZ1 = 128, PY = 1.6;
    B.box(4, 0.3, PZ1 - PZ0, 'deck', 0, PY - 0.3, (PZ0 + PZ1) / 2, 0, { tile: 2 });
    for (let z = PZ0 + 2; z < PZ1; z += 4) for (const sx of [-1.8, 1.8]) B.cyl(0.18, 4.5, 'wood', sx, PY - 4.8, z, { seg: 8, solid: false });
    B.fence([[-2, PZ0 + 2], [-2, PZ1 - 8]], PY, 'woodPale'); B.fence([[2, PZ0 + 2], [2, PZ1 - 8]], PY, 'woodPale');
    B.box(12, 0.3, 10, 'deck', 0, PY - 0.3, PZ1 + 4, 0, { tile: 2 });
    for (let x = -5; x <= 5; x += 2.5) for (const z of [PZ1, PZ1 + 8]) B.cyl(0.2, 4.6, 'wood', x, PY - 4.9, z, { seg: 8, solid: false });
    const sx0 = 0, sz0 = PZ1 + 5, sy0 = PY + 1.6;
    B.put(new THREE.CapsuleGeometry(1.5, 3.6, 8, 20), 'paint:#d8dce2', sx0, sy0 + 1.0, sz0, 0, PI / 2);
    B.put(new THREE.CylinderGeometry(1.53, 1.53, 0.5, 20), 'paint:#d0562e', sx0, sy0 + 1.0, sz0 + 0.6, 0, PI / 2);
    B.put(new THREE.SphereGeometry(0.85, 16, 10, 0, PI * 2, 0, PI / 2), 'glass', sx0, sy0 + 2.25, sz0 - 1.2);
    for (const [fx, fy, rz] of [[1.5, 0.3, -0.5], [-1.5, 0.3, 0.5], [0, 2.4, 0]]) B.put(B.boxGeo(0.12, 1.4, 1.6, 1), 'paint:#d0562e', sx0 + fx, sy0 + 1 + fy, sz0 + 2.4, 0, 0, rz);
    B.put(new THREE.CylinderGeometry(0.55, 0.8, 0.8, 16, 1, true), 'iron', sx0, sy0 + 1.0, sz0 + 3.6, 0, PI / 2);
    for (const [lx, lz] of [[1.2, -1.4], [-1.2, -1.4], [1.2, 1.6], [-1.2, 1.6]]) B.rod([sx0 + lx * 0.7, sy0 + 0.5, sz0 + lz], [sx0 + lx * 1.15, PY, sz0 + lz * 1.1], 0.08, 0.08, 'steel');
    C.add({ x: sx0, y: sy0 + 1, z: sz0, hx: 1.5, hy: 1.6, hz: 3.2, cam: true });
    K.ship({ x: sx0, y: PY, z: sz0 - 3.6 });
    B.sign('Your ship', 2.6, PY + 2.2, PZ1 - 0.5, 0, 2);
    K.npc({ id: 'rivet', name: 'Captain Rivet', x: 2.4, z: PZ1 + 0.5, y: PY, yaw: PI, look: { paint: 0x2e4a6e, trim: 0xe8e0c8, head: 'thruster', face: 'sky', hat: 'beanie', hatCol: 0xc8423a }, talk: G => { const n = Object.keys(G.ws().cores).length; return n >= 4 ? ['All four cores! Climb aboard for your last upgrade.'] : [`${n} of 4 Fuel Cores so far.`, 'The Ice Rink, the Observatory, the Soup Lodge and the Wind Shaft. Each one needs a hand.']; } });
    K.spawn(0, PY, PZ1 - 6, PI);
    K.trail([[0, PY, PZ1 - 9], [0, PY, PZ0 + 1]], 1.6, 0.9); K.trail([[0, null, PZ0 - 2], [0, null, 16]], 1.8, 0.9);

    // ---------- the Ice Rink (east) ----------
    const RY = -PI / 2, rc = Math.cos(RY), rs = Math.sin(RY), RL = (lx, lz) => [RX + lx * rc + lz * rs, RZ - lx * rs + lz * rc];
    const rink = B.house({ x: RX, z: RZ, y: TOWN - 0.05, w: RW, d: RD, h: 10, ry: RY, wall: 'plasterSky', trim: 'woodDark', roof: 'gable', roofMat: 'roofSnow', rise: 5.2, windows: true, doors: [{ side: 's', at: 0, w: 2.4, h: 3.2 }], floorMat: 'deck', name: 'Ice Rink' });
    const IYr = TOWN + 0.07;
    { const [x, z] = RL(0, -3); B.box(44, 0.1, 24, 'ice', x, IYr, z, RY, { slip: true, tile: 4 }); }
    // boards round the ice, a gap to step on in the middle of the near side
    const board = (x0, z0, x1, z1) => { const [ax, az] = RL(x0, z0), [bx, bz] = RL(x1, z1), L = Math.hypot(bx - ax, bz - az); B.box(L, 1.0, 0.16, 'paint:#e8e4dc', (ax + bx) / 2, IYr, (az + bz) / 2, Math.atan2(-(bz - az), bx - ax), { tile: 1 }); };
    board(-22.1, -15.1, 22.1, -15.1); board(-22.1, 9.1, -1.5, 9.1); board(1.5, 9.1, 22.1, 9.1); board(-22.1, -15.1, -22.1, 9.1); board(22.1, -15.1, 22.1, 9.1);
    // the race: eight flag gates in a loop
    const GL = [[-15.8, -10.6], [0, -11.8], [15.8, -10.6], [19, -3], [15.8, 4.7], [0, 5.8], [-15.8, 4.7], [-19, -3]];
    const GATES = GL.map(([lx, lz], i) => { const [x, z] = RL(lx, lz), [px, pz] = RL(...GL[(i + 7) % 8]), [nx, nz] = RL(...GL[(i + 1) % 8]), dx = nx - px, dz = nz - pz, l = Math.hypot(dx, dz), ux = -dz / l, uz = dx / l;
      for (const sd of [-1, 1]) { B.cyl(0.06, 1.7, 'iron', x + ux * sd * 1.3, IYr + 0.1, z + uz * sd * 1.3, { solid: false, seg: 6 }); B.put(B.boxGeo(0.02, 0.4, 0.55, 1), sd > 0 ? 'paint:#d0402e' : 'paint:#2e6ad0', x + ux * sd * 1.3 + dx / l * 0.28, IYr + 1.55, z + uz * sd * 1.3 + dz / l * 0.28, Math.atan2(dx, dz)); }
      return { x, z, a: Math.atan2(dx, dz) }; });
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.06, 6, 28), new THREE.MeshBasicMaterial({ color: 0xffd040 })); hoop.visible = false; K.scene.add(hoop);
    let race = null;
    { const [x, z] = RL(0, 12.5); K.action({ x, y: TOWN, z, r: 1.7, label: () => 'Start the race', when: G => G.area('rink').open && !race, run: G => { race = { i: 0, t: 70 }; G.Sound.play('beep', 0.8); G.toast('Go! Skate through all 8 flags in 70 seconds.'); } }); }
    K.anim((t, dt, G) => {
      hoop.visible = !!race; if (!race) return; const g = GATES[race.i]; hoop.position.set(g.x, IYr + 1.0, g.z); hoop.rotation.y = g.a; hoop.scale.setScalar(1 + Math.sin(t * 6) * 0.04);
      race.t -= dt; const p = G.p;
      if (Math.hypot(p.x - g.x, p.z - g.z) < 1.6 && p.y < IYr + 3) { race.i++; G.Sound.play('chip', 0.6); if (race.i >= GATES.length) { const left = race.t; race = null; if (!G.area('rink').done) G.done('rink', `Finished with ${Math.ceil(left)} seconds to spare! A Fuel Core appeared.`); else G.toast(`Finished with ${Math.ceil(left)} seconds to spare!`); return; } }
      if (race.t <= 0) { race = null; G.toast('Out of time! Talk to the start post to try again.'); G.Sound.play('nope', 0.6); }
    });
    { const [x, z] = RL(0, -3); K.core('rink', x, IYr + 1.2, z); }
    { const [x, z] = RL(4, 13); K.npc({ id: 'glide', name: 'Coach Glide', x, z, y: TOWN + 0.07, yaw: RY + PI, look: { paint: 0x3a7ac8, trim: 0xf0f0f0, head: 'dome', face: 'ice', hat: 'beanie', hatCol: 0xf0f0f0 }, talk: G => G.area('rink').done ? ['What a skater! Race again any time.'] : G.area('rink').open ? ['Press the start post by the door, then skate through the glowing hoop at each flag.', 'Ice is slippery: start turning early!'] : ['The rink is all frozen and ready, but nobody has raced in ages.', 'Open it for 30 fuel?'] }); }
    WD.dbg = { rink: { RL, GL: GL.map(g => RL(...g)), start: RL(0, 12.5), door: RL(0, RD / 2), core: RL(0, -3), gap: RL(0, 9.1) } };
    K.place({ id: 'rink', name: 'Ice Rink', cost: 30, door: rink.doors[0], building: rink, music: 'rink', quest: G => race ? `Flag ${race.i + 1} of 8 · ${Math.ceil(race.t)} s` : 'Win the race on the ice' });
    { const pts = []; for (let k = 0; k < 18; k++) { const a = k / 18 * PI * 2, [x, z] = RL(Math.cos(a) * 17.5, -3 + Math.sin(a) * 8.8); K.fuel(x, IYr + 0.9, z); } }
    K.trail([[14, null, -1], [RX - RD / 2 - 2, null, RZ]], 2, 0.9);

    // ---------- the Observatory (west hill) ----------
    const OX = OB[0], OZ = OB[1], OY = ground(OX, OZ), OR = 11, a0 = PI / 2, oc = Math.cos(a0), os = Math.sin(a0);
    const OL = (lx, lz) => [OX + lx * oc + lz * os, OZ - lx * os + lz * oc];
    const OH = 19, obs = B.tower({ x: OX, z: OZ, y: OY, r: OR, h: OH, seg: 36, ry: a0, wall: 'stone', trim: 'woodDark', roof: false, windows: true, doors: [{ a: 0, h: 3.0 }], floorMat: 'deck', name: 'Observatory' });
    // the dome, with the open slit facing the landing side
    obs.roofMap = new Map();
    B.put(new THREE.SphereGeometry(OR + 0.4, 36, 14, 0, PI * 2, 0, PI / 2), 'paint:#c8ccd6', OX, OY + OH, OZ, 0, 0, 0, null, obs.roofMap);
    B.put(new THREE.SphereGeometry(OR + 0.43, 4, 10, -0.2, 0.4, 0.05, PI / 2 - 0.25), 'dark', OX, OY + OH, OZ, a0 - PI / 2, 0, 0, null, obs.roofMap);
    // stairs round the wall: 24 steps of 0.36 m (walk up, no jumping), from beside the door round to the landing
    const NS = 24, SR = 0.36, LANDY = OY + NS * SR;
    for (let k = 0; k < NS; k++) { const al = -0.6 - k * (3.09 / (NS - 1)), A = al + a0, rr = 9.6; B.box(1.6, (k + 1) * SR, 2.4, 'deck', OX + Math.sin(A) * rr, OY + 0.06, OZ + Math.cos(A) * rr, A, { tile: 1 }); K.fuel(OX + Math.sin(A) * rr, OY + (k + 1) * SR + 0.9, OZ + Math.cos(A) * rr); }
    B.discFloor(OX, OZ, OR - 0.2, LANDY, 0.25, 'deck', 5.0, OR - 0.2, a0);
    { const [ax, az] = OL(5.0, -5.3), [bx, bz] = OL(5.0, 8.1); B.rod([ax, LANDY + 0.95, az], [bx, LANDY + 0.95, bz], 0.04, 0.04, 'brass'); for (const u of [-5.3, 1.4, 8.1]) { const [x, z] = OL(5.0, u); B.rod([x, LANDY, z], [x, LANDY + 0.95, z], 0.03, 0.03, 'brass'); } }
    // the telescope on the landing, pointing up through the slit
    const EYE = [...OL(5.4, 1.4)], EYEY = LANDY + 1.15;
    { const [px, pz] = OL(6.6, 1.4); B.cyl(0.22, 1.0, 'iron', px, LANDY, pz, { seg: 10 }); const g = new THREE.Group(); g.position.set(px, LANDY + 1.1, pz); g.rotation.y = a0 + PI / 2; const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 2.8, 14), Art.mat('paint:#34466e')); tube.rotation.z = -0.8; tube.position.set(0.25, 0.7, 0); g.add(tube); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.05, 6, 14), Art.mat('brass')); ring.rotation.set(0, PI / 2, -0.8 + PI / 2); ring.position.set(0.95, 1.6, 0); g.add(ring); K.scene.add(g); const sq = B.squash(g); g.clear(); sq.children.slice().forEach(c => g.add(c)); }
    // three mirrors bounce the starlight from the slit to the telescope
    const MIR = [OL(-4.6, -3.8), OL(-4.6, 4.1), OL(0.5, 1.4)].map(([x, z]) => ({ x, z, y: OY + 1.3 }));
    const SKY = { x: OX, y: OY + OH + 8, z: OZ }, EYEP = { x: EYE[0], y: EYEY, z: EYE[1] };
    const chain = [SKY, ...MIR, EYEP];
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.8, depthWrite: false });
    const beams = []; for (let i = 0; i < 4; i++) { const a = chain[i], b = chain[i + 1], L = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, L, 6), beamMat); m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(b.x - a.x, b.y - a.y, b.z - a.z).normalize()); m.visible = false; K.scene.add(m); beams.push(m); }
    const START = [1, 3, 2], mir = MIR.map((m, i) => {
      const a = chain[i], b = chain[i + 2], din = new THREE.Vector3(a.x - m.x, a.y - m.y, a.z - m.z).normalize(), dout = new THREE.Vector3(b.x - m.x, b.y - m.y, b.z - m.z).normalize(), nrm = din.add(dout).normalize();
      const g = new THREE.Group(); g.position.set(m.x, OY + 0.06, m.z); K.scene.add(g);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 1.25, 8), Art.mat('iron')); post.position.y = 0.62; g.add(post);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.08, 12), Art.mat('iron')); foot.position.y = 0.04; g.add(foot);
      const head = new THREE.Group(); head.position.y = 1.24; g.add(head);
      const glassM = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20), new THREE.MeshStandardMaterial({ color: 0xdfe8f0, metalness: 0.9, roughness: 0.15, side: THREE.DoubleSide })); head.add(glassM);
      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.04, 6, 20), Art.mat('brass')); head.add(frame);
      head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), nrm);
      C.add({ x: m.x, y: OY + 0.7, z: m.z, hx: 0.2, hy: 0.6, hz: 0.2, cam: false });
      return { g, k: START[i] };
    });
    const mirrorsRight = G => (G.area('obs').prog.m || START).every(k => k === 0);
    mir.forEach((m, i) => K.action({ x: MIR[i].x, y: OY, z: MIR[i].z, r: 1.5, label: 'Turn the mirror', when: G => G.area('obs').open && !G.area('obs').done, run: G => {
      const pr = G.area('obs').prog; pr.m = (pr.m || START).slice(); pr.m[i] = (pr.m[i] + 1) % 4; G.Sound.play('click', 0.7); G.changed();
      if (mirrorsRight(G)) { G.Sound.play('unlock', 0.7); G.toast('The starlight reaches the telescope! Climb up and look through it.'); }
    } }));
    K.anim((t, dt, G) => {
      const ar = G.area('obs'), ks = ar.done ? [0, 0, 0] : (ar.prog.m || START);
      mir.forEach((m, i) => { const want = ks[i] * PI / 2; m.g.rotation.y += (want - m.g.rotation.y) * Math.min(1, dt * 8); });
      beams[0].visible = ar.open; beams[1].visible = ar.open && ks[0] === 0; beams[2].visible = beams[1].visible && ks[1] === 0; beams[3].visible = beams[2].visible && ks[2] === 0;
    });
    K.action({ x: EYE[0], y: LANDY, z: EYE[1], r: 1.8, label: G => mirrorsRight(G) ? 'Look through the telescope' : 'The telescope is dark', when: G => G.area('obs').open && !G.area('obs').done, run: G => {
      if (!mirrorsRight(G)) { G.toast('No light yet. Turn the three mirrors downstairs so the starlight bounces up here.'); G.Sound.play('nope', 0.4); return; }
      G.done('obs', 'You can see the whole sky! A Fuel Core appeared.');
    } });
    { const [x, z] = OL(7.8, -2.4); K.core('obs', x, LANDY + 1.0, z); }
    { const [x, z] = OL(-5, 15); K.npc({ id: 'lens', name: 'Professor Lens', x, z, yaw: a0, look: { paint: 0x6a4a8a, trim: 0xe0d8f0, head: 'tall', face: 'violet', hat: 'goggles' }, talk: G => G.area('obs').done ? ['The stars are so clear tonight. Thank you!'] : G.area('obs').open ? ['Starlight falls through the slit onto the first mirror.', 'Turn each mirror until the light bounces to the next one, then go up and look through the telescope.'] : ['Someone knocked my mirrors about and now my telescope sees nothing.', 'Open the Observatory for 60 fuel and help me line them up?'] }); }
    WD.dbg.obs = { OL, OX, OZ, OY, OR, LANDY, NS, a0, mir: MIR, eye: EYE, core: OL(7.8, -2.4) };
    K.place({ id: 'obs', name: 'Observatory', cost: 60, door: obs.doors[0], building: obs, music: 'obs', quest: G => { const ks = G.area('obs').prog.m || START; return mirrorsRight(G) ? 'Look through the telescope' : `Mirrors lined up: ${ks.findIndex(k => k !== 0) < 0 ? 3 : ks.findIndex(k => k !== 0)} of 3`; } });
    K.trail([[-14, null, 0], [-48, null, 0]], 2, 0.9); K.trail([[OX + OR + 4, null, OZ + 6], [OX + OR + 4, null, OZ - 6]], 1.6, 0.9);
    for (let k = 0; k < 20; k++) { const a = k / 20 * PI * 2, x = OX + Math.cos(a) * (OR + 5), z = OZ + Math.sin(a) * (OR + 5); K.fuel(x, ground(x, z) + 0.9, z); }

    // ---------- the Soup Lodge (north west) ----------
    const lc = Math.cos(LRY), ls = Math.sin(LRY), LL = (lx, lz) => [LX0 + lx * lc + lz * ls, LZ0 - lx * ls + lz * lc], LY = ground(LX0, LZ0) - 0.05;
    const lodge = B.house({ x: LX0, z: LZ0, y: LY, w: 22, d: 16, h: 6.5, ry: LRY, wall: 'logs', trim: 'woodDark', roof: 'gable', roofMat: 'roofSnow', rise: 4.4, windows: true, arch: false, plinthMat: 'stone', doors: [{ side: 's', at: 0, w: 2.2, h: 3.0 }], floorMat: 'deck', name: 'Soup Lodge' });
    // a big soup pot on a stone ring in the middle, a fire under it, tables either side
    const POT = LL(0, -2.4);
    B.disc(0.95, 0.4, 'stone', POT[0], LY + 0.1, POT[1], { seg: 14, tile: 1 });
    B.put(new THREE.CylinderGeometry(0.62, 0.5, 0.7, 18, 1, true), 'iron', POT[0], LY + 0.86, POT[1]); B.put(new THREE.CircleGeometry(0.58, 18), 'paint:#c8823a', POT[0], LY + 1.1, POT[1], 0, -PI / 2);
    B.put(new THREE.TorusGeometry(0.62, 0.05, 6, 18), 'iron', POT[0], LY + 1.21, POT[1], 0, PI / 2);
    const fire2 = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.5, 8), new THREE.MeshBasicMaterial({ color: 0xff8a2a })); fire2.position.set(POT[0], LY + 0.62, POT[1]); K.scene.add(fire2); K.anim(t => fire2.scale.set(1, 0.8 + Math.sin(t * 14) * 0.2, 1));
    for (const sd of [-1, 1]) { const [tx, tz] = LL(sd * 7, 3); B.box(1.0, 0.08, 2.0, 'woodPale', tx, LY + 0.76, tz, LRY, { tile: 1 }); for (const [u, v] of [[0.4, 0.85], [-0.4, 0.85], [0.4, -0.85], [-0.4, -0.85]]) { const [qx, qz] = LL(sd * 7 + u, 3 + v); B.cyl(0.04, 0.76, 'woodDark', qx, LY, qz, { solid: false, seg: 6 }); } C.add({ x: tx, y: LY + 0.4, z: tz, hx: 0.5, hy: 0.4, hz: 1.0, ry: LRY, cam: false }); for (const v of [-0.85, 0.85]) { const [bx, bz] = LL(sd * 7 + v, 3); B.box(0.35, 0.45, 1.8, 'woodPale', bx, LY, bz, LRY, { tile: 1 }); } }
    // shelves of jars on the back wall
    { const [x, z] = LL(0, -7.5); B.box(5, 0.08, 0.4, 'woodDark', x, LY + 1.9, z, LRY, { solid: false }); for (let k = 0; k < 8; k++) { const [jx, jz] = LL(-2.2 + k * 0.62, -7.5); B.put(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 10), ['paint:#c8423a', 'paint:#e8b830', 'paint:#3a9a6a'][k % 3], jx, LY + 2.1, jz); } }
    // the three ingredients, out in the village
    const ING = { carrot: 'carrot', mushroom: 'mushroom', fish: 'fish' };
    const usedIng = (G, id) => (G.area('lodge').prog.ing || []).includes(id);
    const GARD = LL(0, -17.5);
    B.fence([LL(-3, -15), LL(3, -15), LL(3, -20), LL(-3, -20), LL(-3, -15)], null, 'woodPale');
    for (let k = 0; k < 3; k++) { const [x, z] = LL(-1.8 + k * 1.8, -17.5); B.box(1.0, 0.3, 3.8, 'snow', x, ground(x, z) - 0.05, z, LRY, { solid: false, tile: 1 }); }
    K.item({ id: 'carrot', kind: 'ing', label: 'carrot', x: GARD[0], y: ground(GARD[0], GARD[1]) + 0.3, z: GARD[1], lift: 0, model: () => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 9), Art.mat('paint:#e8782a')); c.rotation.x = PI; c.position.y = 0.21; g.add(c); for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.26, 5), Art.mat('#4a9a3a')); l.position.set(Math.cos(i * 2.1) * 0.03, 0.52, Math.sin(i * 2.1) * 0.03); l.rotation.set(Math.cos(i * 2.1) * 0.4, 0, Math.sin(i * 2.1) * 0.4); g.add(l); } return g; }, when: G => G.area('lodge').open && !usedIng(G, 'carrot') });
    // mushroom on top of a rocky outcrop near the mountain
    const RK = [-52, -46]; const rkY = ground(RK[0], RK[1]);
    for (const [dx, dz, h] of [[4.4, 2.6, 1.6], [1.4, 0.4, 3.2], [-1.6, -1.8, 6.6]]) B.box(2.4, h + 0.6, 2.4, 'cliff', RK[0] + dx, rkY - 0.6, RK[1] + dz, 0.3, { tile: 2 });
    const MUSH = [RK[0] - 1.6, rkY + 6.6, RK[1] - 1.8];
    K.item({ id: 'mushroom', kind: 'ing', label: 'mushroom', x: MUSH[0], y: MUSH[1], z: MUSH[2], lift: 0, model: () => { const g = new THREE.Group(); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.25, 8), Art.mat('#efe6d4')); st.position.y = 0.12; g.add(st); const cap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 6, 0, PI * 2, 0, PI / 2), Art.mat('paint:#8a5a3a')); cap.position.y = 0.22; cap.scale.y = 0.7; g.add(cap); return g; }, when: G => G.area('lodge').open && !usedIng(G, 'mushroom') });
    // fish: catch it through a hole in the frozen lake
    { const [x, z] = LAKE; B.disc(12.6, 0.12, 'ice', x, TOWN - 1.2, z, { seg: 36, tile: 4, slip: true }); }
    const HOLE = [LAKE[0] - 3, LAKE[1] + 2], ICEY = TOWN - 1.08;
    B.put(new THREE.CircleGeometry(0.6, 18), 'water', HOLE[0], ICEY + 0.012, HOLE[1], 0, -PI / 2); B.put(new THREE.TorusGeometry(0.62, 0.08, 6, 18), 'snow', HOLE[0], ICEY + 0.02, HOLE[1], 0, PI / 2);
    B.cyl(0.18, 0.4, 'woodPale', HOLE[0] + 1.1, ICEY, HOLE[1], { seg: 8 }); B.rod([HOLE[0] + 1.1, ICEY + 0.4, HOLE[1]], [HOLE[0] + 0.2, ICEY + 1.3, HOLE[1]], 0.02, 0.015, 'woodDark');
    K.action({ x: HOLE[0], y: ICEY, z: HOLE[1], r: 1.6, label: 'Fish through the hole', when: G => G.area('lodge').open && !G.area('lodge').prog.fished && !usedIng(G, 'fish'), run: G => { G.area('lodge').prog.fished = true; G.changed(); G.Sound.play('splash', 0.7); G.toast('You caught a fish! Pick it up and take it to the pot.'); } });
    K.item({ id: 'fish', kind: 'ing', label: 'fish', x: HOLE[0] + 0.9, y: ICEY + 0.05, z: HOLE[1] + 0.9, lift: 0, model: () => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), Art.mat('paint:#7a96b0')); b.scale.set(1.6, 0.6, 0.5); b.position.y = 0.12; g.add(b); const tl = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.2, 4), Art.mat('paint:#5a7690')); tl.rotation.z = PI / 2; tl.position.set(-0.38, 0.12, 0); g.add(tl); return g; }, when: G => G.area('lodge').open && G.area('lodge').prog.fished && !usedIng(G, 'fish') });
    K.anim((t, dt, G) => { for (const it of G.item('ing')) { if (it.held) { it.g.visible = true; continue; } it.g.visible = !usedIng(G, it.id) && (it.id !== 'fish' || !!G.area('lodge').prog.fished); } });
    K.action({ x: POT[0], y: LY, z: POT[1], r: 2.0, label: G => 'Put the ' + G.carry().label + ' in the pot', when: G => G.carry() && G.carry().kind === 'ing', run: G => {
      const it = G.carry(), pr = G.area('lodge').prog; pr.ing = pr.ing || []; G.drop(); if (!pr.ing.includes(it.id)) pr.ing.push(it.id); G.Sound.play('pour', 0.8); G.changed();
      if (pr.ing.length >= 3) G.done('lodge', 'The soup is ready and it smells amazing! A Fuel Core appeared.'); else G.toast(`${pr.ing.length} of 3 in the pot.`);
    } });
    { const [x, z] = LL(4.6, -4.6); K.core('lodge', x, LY + 1.2, z); }
    { const [x, z] = LL(-3.8, -4.8); K.npc({ id: 'ladle', name: 'Chef Ladle', x, z, y: LY + 0.12, yaw: LRY, look: { paint: 0xe8e4dc, trim: 0xc8423a, head: 'box', face: 'ember', hat: 'chef', wide: 1.2 }, talk: G => G.area('lodge').done ? ['Best soup in Frostpeak, thanks to you!'] : G.area('lodge').open ? ['I need a carrot from my garden out back, a mushroom from the rocks by the mountain, and a fish from the frozen lake.', 'Carry each one here and drop it in the pot.'] : ['My soup pot is empty and everyone is cold.', 'Open the lodge for 100 fuel and help me cook?'] }); }
    WD.dbg.lodge = { LL, POT, GARD, door: LL(0, 8), RK, rkY, MUSH, HOLE };
    K.place({ id: 'lodge', name: 'Soup Lodge', cost: 100, door: lodge.doors[0], building: lodge, music: 'lodge', quest: G => `Soup: ${(G.area('lodge').prog.ing || []).length} of 3 in the pot` + (G.carry() && G.carry().kind === 'ing' ? ` · carrying a ${G.carry().label}` : '') });
    K.trail([[-8, null, -7], [LL(0, 11)[0], null, LL(0, 11)[1]]], 2, 0.9);

    // ---------- the Wind Shaft (north, at the foot of the mountain) ----------
    const SY = TOWN, SH = 42;
    const shaft = B.house({ x: SX, z: SZ, y: SY - 0.05, w: 15, d: 15, h: SH, wall: 'stone', trim: 'woodDark', roof: 'none', windows: true, plinthMat: 'stone', doors: [{ side: 's', at: 0, w: 2.2, h: 3.0 }], floorMat: 'stone', name: 'Wind Shaft' });
    // the roof, with a hole the top updraft blows you out of
    const RT = SY + SH - 0.05;
    for (const [x0, x1, z0, z1] of [[-7.6, 3.4, -7.6, 7.6], [6.2, 7.6, -7.6, 7.6], [3.4, 6.2, -7.6, 2.4], [3.4, 6.2, 5.2, 7.6]]) B.box(x1 - x0, 0.3, z1 - z0, 'stone', SX + (x0 + x1) / 2, RT, SZ + (z0 + z1) / 2, 0, { tile: 2 });
    for (const [x, z, w, d] of [[0, -7.5, 15.2, 0.3], [0, 7.5, 15.2, 0.3], [-7.5, 0, 0.3, 15.2], [7.5, 0, 0.3, 15.2]]) B.box(w, 0.8, d, 'stone', SX + x, RT + 0.3, SZ + z, 0, { tile: 2 });
    // two ledges inside
    B.box(14.4, 0.4, 4.8, 'deck', SX, SY + 13.6, SZ - 4.8, 0, { tile: 2 });
    B.box(4.8, 0.4, 14.4, 'deck', SX + 4.8, SY + 27.6, SZ, 0, { tile: 2 });
    // updrafts: fans in the floor and on the ledges
    const VENTS = [{ x: SX, z: SZ, y: SY + 0.07, top: SY + 17 }, { x: SX - 1.5, z: SZ - 4.8, y: SY + 14, top: SY + 31 }, { x: SX + 4.8, z: SZ + 3.8, y: SY + 28, top: SY + 46 }];
    const fans = [], puffs = [];
    for (const v of VENTS) {
      B.put(new THREE.TorusGeometry(1.2, 0.1, 6, 24), 'iron', v.x, v.y + 0.06, v.z, 0, PI / 2); B.put(new THREE.CircleGeometry(1.15, 24), 'dark', v.x, v.y + 0.02, v.z, 0, -PI / 2);
      const f = new THREE.Group(); f.position.set(v.x, v.y + 0.08, v.z); K.scene.add(f); for (let k = 0; k < 4; k++) { const bl = new THREE.Mesh(B.boxGeo(1.0, 0.03, 0.26, 1), Art.mat('steel')); bl.position.x = 0.55; bl.rotation.x = 0.4; const arm = new THREE.Group(); arm.rotation.y = k * PI / 2; arm.add(bl); f.add(arm); } { const sq = B.squash(f); f.clear(); sq.children.slice().forEach(c => f.add(c)); } fans.push(f);
      const n = 40, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = Math.random() * 1.15; pos[i * 3] = v.x + Math.cos(a) * r; pos[i * 3 + 1] = v.y + Math.random() * (v.top - v.y); pos[i * 3 + 2] = v.z + Math.sin(a) * r; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.07, map: dot, alphaTest: 0.3, transparent: true, opacity: 0.8, depthWrite: false })); pts.frustumCulled = false; K.scene.add(pts); puffs.push({ pts, v });
    }
    K.anim((t, dt, G) => {
      const on = G.area('shaft').open; fans.forEach(f => f.rotation.y += dt * (on ? 14 : 0.3));
      for (const { pts, v } of puffs) { pts.visible = on; if (!on) continue; const a = pts.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) + dt * 6; if (y > v.top) y = v.y; a.setY(i, y); } a.needsUpdate = true; }
      if (!on) return; const p = G.p;
      for (const v of VENTS) if (Math.hypot(p.x - v.x, p.z - v.z) < 1.3 && p.y > v.y - 0.3 && p.y < v.top) { p.vy = Math.min(Math.max(p.vy, 0) + 48 * dt, 7.5); p.onGround = false; const k = Math.max(0, 1 - 3 * dt); p.vx *= k; p.vz *= k; } // the wind holds you in the column unless you steer out
    });
    // the wind turbine on the roof, and its switch
    const tb = new THREE.Group(); tb.position.set(SX - 3.8, RT + 6.3, SZ - 3.8); K.scene.add(tb);
    B.cyl(0.22, 6.3, 'paint:#e8e8e4', SX - 3.8, RT + 0.3, SZ - 3.8, { seg: 10 }); B.put(B.boxGeo(0.5, 0.5, 1.0, 1), 'paint:#e8e8e4', SX - 3.8, RT + 6.3, SZ - 3.8 - 0.2);
    for (let k = 0; k < 3; k++) { const arm = new THREE.Group(); arm.rotation.z = k * PI * 2 / 3; const bl = new THREE.Mesh(B.boxGeo(0.28, 2.6, 0.06, 1), Art.mat('paint:#f4f4f0')); bl.position.y = 1.4; arm.add(bl); tb.add(arm); }
    { const sq = B.squash(tb); tb.clear(); sq.children.slice().forEach(c => tb.add(c)); } tb.position.z += 0.36;
    K.anim((t, dt, G) => { tb.rotation.z += dt * (G.area('shaft').done ? 2.2 : 0.05); });
    const SW = [SX - 3, SZ + 3.5]; B.box(0.6, 1.0, 0.4, 'iron', SW[0], RT + 0.3, SW[1]);
    const lev = new THREE.Mesh(B.boxGeo(0.08, 0.6, 0.08, 1), Art.mat('paint:#d0402e')); lev.geometry.translate(0, 0.3, 0); lev.position.set(SW[0], RT + 1.3, SW[1]); K.scene.add(lev);
    K.anim((t, dt, G) => { lev.rotation.x += ((G.area('shaft').done ? -0.7 : 0.7) - lev.rotation.x) * Math.min(1, dt * 5); });
    K.action({ x: SW[0], y: RT + 0.3, z: SW[1], r: 1.7, label: 'Start the turbine', when: G => G.area('shaft').open && !G.area('shaft').done, run: G => { G.Sound.play('gear', 0.9); G.done('shaft', 'The turbine is spinning! A Fuel Core appeared.'); } });
    K.core('shaft', SX + 1.9, RT + 1.3, SZ - 4.9);
    K.npc({ id: 'gusty', name: 'Gusty', x: SX + 5, z: SZ + 11, yaw: PI, look: { paint: 0x8aa0b8, trim: 0xe8eef4, head: 'thruster', face: 'sky', hat: 'goggles' }, talk: G => G.area('shaft').done ? ['Hear that hum? The whole village has power again!'] : G.area('shaft').open ? ['Stand on a fan and the wind lifts you. Drift off sideways onto the ledge.', 'The last fan blows you right out through the roof. The turbine switch is up there.'] : ['The wind turbine on top of the shaft has stopped.', 'Open the shaft for 150 fuel and I\'ll switch the fans on for you.'] });
    WD.dbg.shaft = { SX, SZ, SY, RT, vents: VENTS, sw: SW, core: [SX + 1.9, SZ - 4.9], door: [SX, SZ + 7.5] };
    K.place({ id: 'shaft', name: 'Wind Shaft', cost: 150, door: shaft.doors[0], building: shaft, music: 'shaft', quest: () => 'Ride the wind up and start the turbine' });
    K.trail([[0, null, -14], [0, null, -50]], 2, 0.9);
    K.trail([[SX + 1, SY + 14.9, SZ - 4.8], [SX + 6, SY + 14.9, SZ - 4.8]], 1.2, 0); K.trail([[SX + 4.8, SY + 28.9, SZ - 6], [SX + 4.8, SY + 28.9, SZ + 1]], 1.2, 0);
    K.trail([[SX - 5.6, RT + 1.2, SZ + 6], [SX - 5.6, RT + 1.2, SZ - 1.5]], 1.4, 0);

    // ---------- shops by the square ----------
    const stall = (x, z, ry, col) => { const c = Math.cos(ry), s = Math.sin(ry); B.box(2.6, 1.0, 1.0, 'woodPale', x, TOWN, z, ry, { tile: 1 }); for (const sx of [-1.2, 1.2]) B.cyl(0.06, 2.6, 'woodDark', x + c * sx - s * 0.4, TOWN, z - s * sx - c * 0.4, { solid: false, seg: 6 }); B.put(new THREE.BoxGeometry(3.0, 0.06, 1.8), 'awn:' + col, x - s * 0.2, TOWN + 2.65, z - c * 0.2, ry, 0.12); };
    stall(-7.5, 8.0, 2.4, '#c060a0'); K.npc({ id: 'dabble', name: 'Dabble', x: -8.4, z: 9.2, yaw: 2.4, shop: 'paint', look: { paint: 0xc060a0, trim: 0x40c0c0, head: 'box', face: 'rose', hat: 'beanie', hatCol: 0x40a0c0 } });
    stall(7.5, -8.0, -0.74, '#7a6a58'); K.npc({ id: 'rusk', name: 'Rusk', x: 8.4, z: -9.2, yaw: -0.74, shop: 'scrap', look: { paint: 0x7a6a58, trim: 0xc89040, head: 'box', face: 'amber', hat: 'goggles', wide: 1.1 } });

    // ---------- fuel round the village ----------
    K.ring(0, TOWN + 0.9, 0, 6, 14);
    K.ring(LAKE[0], TOWN - 1.2 + 0.9, LAKE[1], 9, 18);
    K.trail([[8, null, 8], [40, null, 38]], 2, 0.9);
    K.trail([[-12, null, 40], [-30, null, 66], [-52, null, 70]], 2.2, 0.9); K.trail([[12, null, 30], [26, null, 70], [44, null, 80]], 2.2, 0.9);
    K.trail([[70, null, 30], [84, null, 6], [80, null, -26]], 2.4, 0.9); K.trail([[-70, null, -26], [-84, null, 10], [-76, null, 44]], 2.4, 0.9);
    K.trail([[-40, null, -48], [-14, null, -56]], 2.2, 0.9); K.trail([[14, null, -56], [40, null, -46], [62, null, -30]], 2.2, 0.9);

    // ---------- scrap and face chips ----------
    { const [x, z] = RL(20.5, -14.2); K.scrap(x, IYr + 0.5, z); }
    { const [x, z] = OL(8.9, 4.3); K.scrap(x, LANDY + 0.5, z); }
    { const [x, z] = LL(7, 3); K.scrap(x, LY + 1.25, z); }
    K.scrap(SX + 6, RT + 0.8, SZ - 6);
    K.scrap(RK[0] + 1.4, rkY + 3.8, RK[1] + 0.4);
    { const [x, z] = LL(2.4, -19); K.scrap(x, ground(x, z) + 0.5, z); }
    K.scrap(LAKE[0] + 6, ICEY + 0.5, LAKE[1] - 4);
    K.scrap(-36, ground(-36, 60) + 0.5, 60);
    K.scrap(70, ground(70, -30) + 0.5, -30);
    K.scrap(0, TOWN + 0.6, 30);
    { const [x, z] = RL(-20, 8); K.chip('ice', x, IYr + 0.6, z); }
    K.chip('ember', MUSH[0] + 0.7, MUSH[1] + 0.5, MUSH[2] + 0.3);
    { const [x, z] = OL(6.2, -6.2); K.chip('violet', x, LANDY + 0.6, z); }
    K.chip('sky', SX + 6, SY + 28.6, SZ + 6);
  },
  refresh(G) { },
  // a soft round dot for snowflakes and wind specks
  dot() { if (this._dot) return this._dot; const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 2, 16, 16, 15); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(16, 16, 15, 0, 7); x.fill(); return this._dot = new THREE.CanvasTexture(c); }
};

// falling snow round the player (one small draw)
(function () {
  const old = Worlds.frost.build;
  Worlds.frost.build = function (K, WD) {
    old.call(this, K, WD);
    const N = 700, pos = new Float32Array(N * 3), BX = 50, BY = 26;
    for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * BX; pos[i * 3 + 1] = Math.random() * BY; pos[i * 3 + 2] = (Math.random() - 0.5) * BX; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.08, map: Worlds.frost.dot(), alphaTest: 0.3, transparent: true, opacity: 0.9, depthWrite: false })); pts.frustumCulled = false; K.scene.add(pts);
    const wrap = (v, c, s) => c + ((((v - c + s / 2) % s) + s) % s) - s / 2;
    K.anim((t, dt, G) => { const p = G.p, a = g.attributes.position; for (let i = 0; i < N; i++) { let x = a.getX(i) + Math.sin(t * 0.7 + i) * dt * 0.3, y = a.getY(i) - dt * (1.2 + (i % 5) * 0.15), z = a.getZ(i); a.setXYZ(i, wrap(x, p.x, BX), wrap(y, p.y + 8, BY), wrap(z, p.z, BX)); } a.needsUpdate = true; });
  };
})();
