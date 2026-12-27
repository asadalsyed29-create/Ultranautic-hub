// World 1: Pebblecove, a bright seaside town on an island. Four places, every one a real building you walk into:
// the Windmill on the west hill, the Clock Tower at the top of the high street, the Greenhouse to the east
// and the Old Mine in the cliff to the north east. The ship waits at the end of the pier.
window.Worlds = window.Worlds || {};
Worlds.cove = {
  name: 'Pebblecove', music: 'cove', fog: 0xbfdcf0,
  intro: ['Ahoy, little thruster! Captain Rivet here. Our ship ran dry on the way in.', 'Fuel drops are all over Pebblecove. Walk close and they fly right to you.', 'Spend fuel to open the town\'s places. Each one has a job, and each job gives a Fuel Core.', 'Bring all four cores back to the ship at the end of the pier and we\'ll fly on. Off you go!'],
  build(K, WD) {
    const B = K.B, C = K.C, PI = Math.PI;
    // ---------- the island ----------
    const sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
    const HILL = [-66, 6], TOWN = 2;
    function ground(x, z) {
      const r = Math.hypot(x * 0.95, (z - 8) * 1.05) + Math.sin(Math.atan2(z, x) * 5) * 5;
      let h = TOWN - 4.5 * sm((r - 96) / 26) - 1.0 * sm((r - 86) / 10);
      const dh = Math.hypot(x - HILL[0], z - HILL[1]); h += 6.4 * sm(1 - (dh - 13) / 20);
      return h;
    }
    K.ground(ground); WD.water = 0;
    const pathPts = [[[0, 0], [0, -58]], [[0, 0], [-46, 4]], [[0, 0], [50, 3]], [[0, 0], [0, 92]], [[30, -20], [39.5, -30]]];
    const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
    const pathD = (x, z) => Math.min(...pathPts.map(([a, b]) => segD(x, z, a, b)));
    B.terrain(340, 170, ground, (x, z, y) => {
      if (y < 0.9) return [0.95, 0.86, 0.66];                     // sand
      const pd = pathD(x, z); if (pd < 2.2) return [0.82, 0.74, 0.6]; // dirt paths
      const k = 0.85 + Math.sin(x * 0.07) * Math.cos(z * 0.06) * 0.08; return y < 1.4 ? [0.8, 0.82, 0.5] : [0.44 * k, 0.74 * k, 0.34 * k];
    });
    B.sea(0); B.sky(0x3f86dc, 0x8cc4f4, 0xd6ecfa, 20, 4);

    // ---------- the square ----------
    B.disc(14, 0.12, 'cobbles', 0, TOWN - 0.1, 0, { seg: 40, tile: 3 });
    B.box(5.6, 0.12, 46, 'cobbles', 0, TOWN - 0.1, -36, 0, { tile: 3 }); // high street
    // fountain
    B.disc(3.6, 0.7, 'stone', 0, TOWN, 0, { seg: 28, tile: 2 }); B.put(new THREE.CylinderGeometry(3.3, 3.3, 0.1, 28), 'water', 0, TOWN + 0.6, 0);
    B.cyl(0.5, 2.0, 'stone', 0, TOWN + 0.7, 0, { seg: 12 }); B.cyl(1.4, 0.25, 'stone', 0, TOWN + 2.6, 0, { seg: 20, solid: false }); B.put(new THREE.CylinderGeometry(1.25, 1.25, 0.06, 20), 'water', 0, TOWN + 2.86, 0);
    for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2 + 0.2, x = Math.cos(a) * 10.5, z = Math.sin(a) * 10.5; if (k % 2) B.lamp(x, TOWN, z); else B.bench(x, TOWN, z, -a + PI / 2); }
    // ---------- houses round the town (closed homes with real doors you can't open, two shops) ----------
    const walls = ['plasterSalmon', 'plasterTeal', 'plasterCream', 'plasterLilac', 'plasterSky', 'plasterButter', 'plasterWhite'];
    const roofs = ['roofPurple', 'roofBlue', 'roofRed', 'roofTeal'];
    const rnd = Art.rng(11);
    const HOUSES = [
      [-19, -8, 7, 6, 5.6, 0.95], [-21, 9, 8, 7, 8.4, 1.55], [-12, 21, 6, 6, 5.6, 2.6], [-9, -21, 6, 6, 8.4, 0.25], [-30, -2, 6, 7, 11.2, 1.3],
      [19, -8, 7, 6, 8.4, -0.95], [21, 9, 7, 7, 5.6, -1.55], [12, 21, 6, 6, 5.6, -2.6], [9, -21, 6, 6, 5.6, -0.25], [31, 0, 6, 6, 11.2, -1.4],
      [-8, -31, 6, 7, 5.6, PI / 2], [8, -33, 6, 7, 8.4, -PI / 2], [-8, -43, 6, 6, 5.6, PI / 2], [8, -45, 6, 6, 5.6, -PI / 2],
      [-9, 32, 6, 6, 5.6, PI * 0.85], [9, 33, 6, 6, 8.4, -PI * 0.85], [-38, 18, 7, 6, 5.6, 2.0], [38, 18, 7, 6, 5.6, -2.0], [-40, -18, 6, 6, 8.4, 1.0], [40, -18, 6, 6, 5.6, -1.0]
    ];
    const tops = [];
    HOUSES.forEach(([x, z, w, d, h, ry], i) => {
      const flat = i % 5 === 3, wall = walls[i % walls.length], rec = B.house({ x, z, w, d, h, ry, y: TOWN - 0.05, wall, roof: flat ? 'flat' : 'gable', roofMat: roofs[i % 4], rise: Math.min(d * 0.42, 2.8), windows: true });
      // a closed front door (a real door in a frame, just shut) and a step
      const c = Math.cos(ry), s = Math.sin(ry), fx = x + (d / 2 + 0.06) * s, fz = z + (d / 2 + 0.06) * c;
      B.put(B.boxGeo(1.3, 2.35, 0.08, 1.2), 'door', fx, TOWN + 1.12, fz, ry); B.put(B.boxGeo(1.6, 2.6, 0.06, 1), 'woodDark', fx - s * 0.02, TOWN + 1.25, fz - c * 0.02, ry);
      B.put(new THREE.SphereGeometry(0.06, 8, 6), 'brass', fx + c * 0.45 + s * 0.06, TOWN + 1.05, fz - s * 0.45 + c * 0.06);
      B.box(1.8, 0.16, 0.7, 'stone', x + (d / 2 + 0.35) * s, TOWN - 0.05, z + (d / 2 + 0.35) * c, ry, { solid: false });
      if (rnd() < 0.5) B.awning(x + (d / 2 + 0.65) * s, TOWN + 2.85, z + (d / 2 + 0.65) * c, ry, 2.2, ['#c8423a', '#3a86d0', '#e8b830', '#3a9a6a'][i % 4]);
      // window boxes with flowers
      // a big crate against the back wall of the low houses: the way up onto the roof
      if (h < 6) B.crate(x + w * 0.25 * c - (d / 2 + 0.62) * s, TOWN - 0.05, z - w * 0.25 * s - (d / 2 + 0.62) * c, 1.1, ry);
      tops.push({ x, z, w, d, h, ry, flat, rise: Math.min(d * 0.42, 2.8) });
    });
    // flags across the lanes between neighbours
    for (const [i, j] of [[0, 4], [5, 9], [10, 11], [12, 13], [14, 15], [1, 2], [6, 7]]) { const a = tops[i], b = tops[j], y = TOWN + Math.min(a.h, b.h) - 0.6, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, ra = Math.min(a.w, a.d) / 2 + 0.05, rb = Math.min(b.w, b.d) / 2 + 0.05; B.bunting([a.x + ux * ra, y, a.z + uz * ra], [b.x - ux * rb, y, b.z - uz * rb], 0.8 + l * 0.04); }
    // fuel on the rooftops (ridges of pitched roofs, middle of flat ones)
    for (const t of tops) { const c = Math.cos(t.ry), s = Math.sin(t.ry), y = TOWN + t.h + (t.flat ? 0.5 : t.rise) + 0.75; for (const u of [-0.3, 0, 0.3]) K.fuel(t.x + u * t.w * c, y, t.z - u * t.w * s); }
    // palms, bushes, trees, rocks
    const palms = [[-6, 15], [6, -13], [-16, 30], [16, 42], [-26, 60], [26, 64], [60, 30], [-58, 36], [70, -8], [-50, -32], [36, 82], [-36, 84], [80, 50], [-84, 42], [90, 12], [-92, -8], [52, 70], [-60, 70], [22, -48], [-22, -50]];
    palms.forEach(([x, z], i) => B.palm(x, ground(x, z) - 0.1, z, 5.5 + (i % 3) * 0.8, 0.15 + (i % 4) * 0.05, i + 1));
    for (let k = 0; k < 46; k++) { const a = rnd() * 6.28, r = 26 + rnd() * 62, x = Math.cos(a) * r, z = Math.sin(a) * r; if (pathD(x, z) > 2.5 && ground(x, z) > 1.5 && !tops.some(t => Math.hypot(t.x - x, t.z - z) < 6) && Math.hypot(x - HILL[0], z - HILL[1]) > 13 && !(Math.abs(x - 64) < 13 && Math.abs(z - 3) < 17) && !(Math.abs(x - 46) < 28 && Math.abs(z + 54) < 25) && !(Math.abs(x) < 7 && Math.abs(z + 66) < 7)) B.bush(x, ground(x, z), z, 0.8 + rnd() * 0.5); }
    for (let k = 0; k < 30; k++) { const a = rnd() * 6.28, r = 100 + rnd() * 18, x = Math.cos(a) * r, z = Math.sin(a) * r + 8; if (Math.abs(x) > 6 || z < 80) B.rockAt(x, ground(x, z) - 0.3, z, 0.8 + rnd() * 1.6, 'rock', k + 3); }

    // ---------- the pier and the ship ----------
    const PZ0 = 88, PZ1 = 128, PY = 1.6;
    B.box(4, 0.3, PZ1 - PZ0, 'deck', 0, PY - 0.3, (PZ0 + PZ1) / 2, 0, { tile: 2 });
    for (let z = PZ0 + 2; z < PZ1; z += 4) for (const sx of [-1.8, 1.8]) B.cyl(0.18, 4.5, 'wood', sx, PY - 4.8, z, { seg: 8, solid: false });
    B.fence([[-2, PZ0 + 2], [-2, PZ1 - 8]], PY, 'woodPale'); B.fence([[2, PZ0 + 2], [2, PZ1 - 8]], PY, 'woodPale');
    B.box(12, 0.3, 10, 'deck', 0, PY - 0.3, PZ1 + 4, 0, { tile: 2 });
    for (let x = -5; x <= 5; x += 2.5) for (const z of [PZ1, PZ1 + 8]) B.cyl(0.2, 4.6, 'wood', x, PY - 4.9, z, { seg: 8, solid: false });
    // the ship: a little round rocket-boat with fins, sitting on its landing legs
    const sx0 = 0, sz0 = PZ1 + 5, sy0 = PY + 1.6;
    B.put(new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(1.5, 3.6, 8, 20) : new THREE.CylinderGeometry(1.5, 1.5, 5, 20), 'paint:#d8dce2', sx0, sy0 + 1.0, sz0, 0, PI / 2);
    B.put(new THREE.CylinderGeometry(1.53, 1.53, 0.5, 20), 'paint:#d0562e', sx0, sy0 + 1.0, sz0 + 0.6, 0, PI / 2);
    B.put(new THREE.SphereGeometry(0.85, 16, 10, 0, PI * 2, 0, PI / 2), 'glass', sx0, sy0 + 2.25, sz0 - 1.2);
    for (const [fx, fy, rz] of [[1.5, 0.3, -0.5], [-1.5, 0.3, 0.5], [0, 2.4, 0]]) B.put(B.boxGeo(0.12, 1.4, 1.6, 1), 'paint:#d0562e', sx0 + fx, sy0 + 1 + fy, sz0 + 2.4, 0, 0, rz);
    B.put(new THREE.CylinderGeometry(0.55, 0.8, 0.8, 16, 1, true), 'iron', sx0, sy0 + 1.0, sz0 + 3.6, 0, PI / 2);
    for (const [lx, lz] of [[1.2, -1.4], [-1.2, -1.4], [1.2, 1.6], [-1.2, 1.6]]) { B.rod([sx0 + lx * 0.7, sy0 + 0.5, sz0 + lz], [sx0 + lx * 1.15, PY, sz0 + lz * 1.1], 0.08, 0.08, 'steel'); }
    C.add({ x: sx0, y: sy0 + 1, z: sz0, hx: 1.5, hy: 1.6, hz: 3.2, cam: true });
    K.ship({ x: sx0, y: PY, z: sz0 - 3.6 });
    B.sign('Your ship', 2.6, PY + 2.2, PZ1 - 0.5, 0, 2);
    K.npc({ id: 'rivet', name: 'Captain Rivet', x: 2.4, z: PZ1 + 0.5, y: PY, yaw: PI, look: { paint: 0x2e4a6e, trim: 0xe8e0c8, head: 'thruster', face: 'sky', hat: 'cap' }, talk: (G) => { const n = Object.keys(G.ws().cores).length; return n >= 4 ? ['All four cores! Climb aboard, the ship is ready.'] : [`${n} of 4 Fuel Cores so far. Every place in town has a job that gives one.`, 'The Windmill is cheapest to open. Try there first.']; } });
    K.spawn(0, PY, PZ1 - 6, PI);
    K.trail([[0, PY, PZ1 - 9], [0, PY, PZ0 + 1]], 1.6, 0.9); K.trail([[0, null, PZ0 - 2], [0, null, 24]], 1.8, 0.9);

    // ---------- the Windmill (west hill) ----------
    const MX = HILL[0], MZ = HILL[1], MY = ground(MX, MZ), MR = 10.5;
    // the climb inside: platforms round the wall, most a single jump up, every 4th a big step that needs the double jump
    const plats = 14, SPR = 8.6, MPL = []; { let y = MY + 1.5; for (let k = 0; k < plats; k++) { if (k) y += k % 4 === 0 ? 3.4 : 1.6; const a = k * (340 / 13) * PI / 180; MPL.push([MX + Math.sin(a) * SPR, y, MZ + Math.cos(a) * SPR, a]); } }
    const topY = MPL[plats - 1][1] + 1.6, MH = Math.ceil(topY - MY + 5);
    (WD.dbg = WD.dbg || {}).mill = { plats: MPL, topY, lever: [MX + 6.5, MZ - 2.5], core: [MX + 3, MZ + 2.5], door: [MX + MR, MZ] };
    const mill = B.tower({ x: MX, z: MZ, y: MY, r: MR, h: MH, wall: 'plasterWhite', trim: 'woodDark', roof: true, roofMat: 'roofRed', rise: 4.5, windows: true, doors: [{ a: PI / 2, h: 3.2 }], name: 'Windmill' });
    // sails on the front (east) at the top, turning once the brake is off
    const sail = new THREE.Group(); sail.position.set(MX + MR + 0.7, MY + MH - 2.5, MZ); K.scene.add(sail);
    B.put(new THREE.CylinderGeometry(0.5, 0.5, 1.4, 12), 'woodDark', MX + MR + 0.3, MY + MH - 2.5, MZ, 0, 0, PI / 2);
    for (let k = 0; k < 4; k++) { const arm = new THREE.Group(); arm.rotation.x = k * PI / 2; sail.add(arm); const spar = new THREE.Mesh(B.boxGeo(0.15, 7, 0.15, 1), Art.mat('woodDark')); spar.position.y = 3.6; arm.add(spar); const cloth = new THREE.Mesh(B.boxGeo(0.05, 5.6, 1.5, 2), Art.mat('cloth')); cloth.position.set(0.05, 4.2, 0.8); arm.add(cloth); for (let j = 0; j < 5; j++) { const slat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.6), Art.mat('woodDark')); slat.position.set(0.06, 1.6 + j * 1.25, 0.8); arm.add(slat); } }
    { const sq = B.squash(sail); sail.clear(); sq.children.slice().forEach(c => sail.add(c)); sail.scale.setScalar(1.5); }
    let sailSpeed = 0; K.anim((t, dt, G) => { const want = G.area('mill').done ? 1.2 : 0.0; sailSpeed += (want - sailSpeed) * Math.min(1, dt * 0.6); sail.rotation.x += sailSpeed * dt; });
    // inside: a spiral of wooden platforms up the wall to the top floor, where the brake lever is
    for (const [px, y, pz, a] of MPL) { B.box(2.5, 0.3, 2.6, 'deck', px, y - 0.3, pz, a, { tile: 1.5 }); B.rod([px - Math.sin(a) * 1.0, y - 0.3, pz - Math.cos(a) * 1.0], [px + Math.sin(a) * 1.5, y - 1.5, pz + Math.cos(a) * 1.5], 0.07, 0.07, 'woodDark'); K.fuel(px, y + 0.8, pz); }
    B.discFloor(MX, MZ, MR - 0.15, topY, 0.3, 'deck', 0.2, MR - 0.15);
    // big gears and the main shaft (dressing)
    B.cyl(0.4, MH - 2, 'wood', MX - 0.2, MY, MZ, { seg: 10 }); B.put(new THREE.CylinderGeometry(2.0, 2.0, 0.35, 18), 'woodDark', MX - 0.2, topY + 2.4, MZ);
    const lever = new THREE.Group(); lever.position.set(MX + 6.5, topY, MZ - 2.5); K.scene.add(lever); const lb = new THREE.Mesh(B.boxGeo(0.4, 0.6, 0.4, 1), Art.mat('iron')); lb.position.y = 0.3; lever.add(lb); const stick = new THREE.Group(); stick.position.y = 0.55; lever.add(stick); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8), Art.mat('iron')); st.position.y = 0.5; stick.add(st); const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), Art.mat('#c8423a')); knob.position.y = 1.0; stick.add(knob); stick.rotation.z = 0.6;
    K.anim((t, dt, G) => { stick.rotation.z += ((G.area('mill').done ? -0.6 : 0.6) - stick.rotation.z) * Math.min(1, dt * 5); });
    K.action({ x: MX + 6.5, y: topY, z: MZ - 2.5, r: 1.8, label: 'Pull the brake lever', when: G => G.area('mill').open && !G.area('mill').done, run: G => { G.Sound.play('gear', 0.9); G.done('mill', 'The sails are turning! A Fuel Core appeared.'); } });
    K.core('mill', MX + 3, topY + 1.0, MZ + 2.5);
    K.npc({ id: 'grist', name: 'Miller Grist', x: MX + MR + 3, z: MZ + 3, yaw: -PI / 2, look: { paint: 0xd8c8a0, trim: 0xf6f0e0, hat: 'straw', head: 'box', face: 'amber', wide: 1.15 }, talk: G => G.area('mill').done ? ['Listen to her turn! Thank you, little one.'] : G.area('mill').open ? ['The brake lever is right at the top. Climb the platforms round the wall.', 'Press Jump again in the air for a thruster boost if a gap is too big.'] : ['My mill\'s brake jammed on and the sails won\'t turn.', 'Open the door for 20 fuel and climb up inside to let the brake off. Please!'] });
    K.place({ id: 'mill', name: 'Windmill', cost: 20, door: mill.doors[0], building: mill, music: 'mill', quest: () => 'Climb up and let the brake off' });
    K.trail([[-46, null, 4], [MX + MR + 2, null, MZ]], 1.8, 0.9);
    K.sign('Windmill', MX + MR + 0.32, MY + 3.85, MZ, PI / 2, 2);

    // ---------- the Clock Tower (top of the high street) ----------
    const TX = 0, TZ = -68, TY = TOWN, TW = 19;
    // the climb inside: 12 platforms a lap round the walls, a single jump up each, every 5th a big double-jump step; some are pistons
    const Q = 7.5, T = 2.5, SP = [[Q, T], [Q, -T], [Q, -Q], [T, -Q], [-T, -Q], [-Q, -Q], [-Q, -T], [-Q, T], [-Q, Q], [-T, Q], [T, Q], [Q, Q]];
    const NP = 20, slide = { 7: 1, 12: 1, 16: 1, 18: 1 }, CPL = []; { let y = TY + 1.5; for (let k = 0; k < NP; k++) { if (k) y += k % 5 === 0 ? 3.4 : 1.6; const [lx, lz] = SP[k % 12]; CPL.push([TX + lx, y, TZ + lz, !!slide[k]]); } }
    const bellY = CPL[NP - 1][1] + 1.6, TH = Math.ceil(bellY - TY + 8);
    WD.dbg.clock = { plats: CPL, bellY, ring: [TX, TZ + 1.5], core: [TX + 2, TZ - 2], door: [TX, TZ + TW / 2] };
    const tower = B.house({ x: TX, z: TZ, y: TY, w: TW, d: TW, h: TH, wall: 'plasterCream', trim: 'woodDark', roof: 'point', roofMat: 'roofBlue', rise: 8, doors: [{ side: 's', at: 0, w: 2.2, h: 3.2 }], windows: true, arch: true, name: 'Clock Tower' });
    // clock faces on all four sides, hands that move
    const faceTex = (() => { const c = Art.canvas(256, 256), x = c.getContext('2d'); x.fillStyle = '#f4ecd8'; x.beginPath(); x.arc(128, 128, 120, 0, 7); x.fill(); x.lineWidth = 10; x.strokeStyle = '#3a2a1c'; x.stroke(); x.fillStyle = '#3a2a1c'; for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2; x.save(); x.translate(128 + Math.sin(a) * 98, 128 - Math.cos(a) * 98); x.rotate(a); x.fillRect(-3, -10, 6, 20); x.restore(); } const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; })();
    const hands = [];
    for (let k = 0; k < 4; k++) { const a = k * PI / 2, fx = TX + Math.sin(a) * (TW / 2 + 0.05), fz = TZ + Math.cos(a) * (TW / 2 + 0.05); const f = new THREE.Mesh(new THREE.CircleGeometry(3.4, 32), new THREE.MeshBasicMaterial({ map: faceTex })); f.position.set(fx, TY + TH - 4.5, fz); f.rotation.y = a; K.scene.add(f); for (const [L, wd] of [[2.0, 0.16], [1.4, 0.24]]) { const h = new THREE.Mesh(new THREE.BoxGeometry(wd, L, 0.04), Art.mat('#2a1e14')); h.geometry.translate(0, L / 2 - 0.15, 0); h.position.set(fx + Math.sin(a) * 0.05, TY + TH - 4.5, fz + Math.cos(a) * 0.05); h.rotation.y = a; K.scene.add(h); hands.push([h, L > 1.6 ? 1 : 12]); } }
    K.anim(t => { for (const [h, k] of hands) h.rotation.z = -t * 0.05 * k; });
    // inside: the platforms, some sliding in and out of the wall
    CPL.forEach(([px, y, pz, sl], k) => {
      if (sl) {
        // a piston: slides from the wall out towards the middle and back
        const lx = px - TX, lz = pz - TZ, nx = Math.abs(lx) > Math.abs(lz) ? Math.sign(lx) : 0, nz = nx ? 0 : Math.sign(lz);
        const mesh = new THREE.Mesh(B.boxGeo(3.0, 0.3, 3.0, 1), Art.mat('iron')); K.scene.add(mesh); mesh.castShadow = true;
        const b = C.add({ x: px, y: y - 0.15, z: pz, hx: 1.5, hy: 0.15, hz: 1.5, move: true, cam: false }); b.mesh = mesh; const ph = k * 0.7;
        K.mover(b, t => { const o = (Math.sin(t * 1.5 + ph) * 0.5 + 0.5) * 2.0; return [px - nx * o, y - 0.15, pz - nz * o]; });
      } else B.box(3.0, 0.3, 3.0, 'deck', px, y - 0.3, pz, 0, { tile: 1.5 });
      K.fuel(px, y + 0.8, pz);
    });
    // the bell floor: a square in the middle, a jump in from the last platform
    B.box(7, 0.3, 7, 'deck', TX, bellY - 0.3, TZ, 0, { tile: 2 });
    // turning gears on the walls (dressing)
    const gears = []; for (const [gx, gy, gz, r, ry] of [[TX - TW / 2 + 0.35, 13, TZ, 2.6, PI / 2], [TX + TW / 2 - 0.35, 24, TZ - 1, 2.1, -PI / 2], [TX, 32, TZ - TW / 2 + 0.35, 2.8, 0]]) { const g = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.25, 20), Art.mat('brass')); g.rotation.set(PI / 2, 0, 0); const holder = new THREE.Group(); holder.position.set(gx, TY + gy, gz); holder.rotation.y = ry; holder.add(g); for (let i = 0; i < 12; i++) { const tth = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.3), Art.mat('brass')); const a = i / 12 * PI * 2; tth.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); g.add(tth); } const sq = B.squash(g); g.clear(); sq.children.slice().forEach(c => g.add(c)); K.scene.add(holder); gears.push(g); }
    K.anim((t, dt) => gears.forEach((g, i) => g.rotation.y += dt * (i % 2 ? -0.4 : 0.5)));
    // the bell
    const bell = new THREE.Group(); bell.position.set(TX, bellY + 4.6, TZ); bell.scale.setScalar(1.4); K.scene.add(bell);
    const bm = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.5, -0.05], [0.62, -0.5], [0.78, -1.1], [1.0, -1.45], [1.05, -1.5]].map(([a, b]) => new THREE.Vector2(a, b)), 24), Art.mat('brass')); bm.material.side = THREE.DoubleSide; bell.add(bm);
    B.box(TW - 0.6, 0.4, 0.4, 'woodDark', TX, bellY + 4.7, TZ, 0, { solid: false });
    let ringT = 0; K.anim((t, dt) => { ringT = Math.max(0, ringT - dt); bell.rotation.x = Math.sin(t * 9) * 0.35 * ringT / 3; });
    K.action({ x: TX, y: bellY, z: TZ + 1.5, r: 2.6, label: 'Ring the bell', when: G => G.area('clock').open, run: G => { ringT = 3; G.Sound.play('ring', 1); if (!G.area('clock').done) G.done('clock', 'DONG! A Fuel Core appeared.'); } });
    K.core('clock', TX + 2, bellY + 1.0, TZ - 2);
    K.npc({ id: 'tock', name: 'Old Tock', x: TX + 4, z: TZ + TW / 2 + 3.5, yaw: PI, look: { paint: 0x5a6a8a, trim: 0xd8c890, head: 'tall', face: 'white', legs: 1.2 }, talk: G => G.area('clock').done ? ['Right on time. Thank you!'] : G.area('clock').open ? ['Up and up, round the walls. Watch the pistons: they slide in and out.', 'Ring the bell at the very top.'] : ['Nobody has rung the bell in years. The way up is all inside.', 'It costs 50 fuel to open the door.'] });
    K.place({ id: 'clock', name: 'Clock Tower', cost: 50, door: tower.doors[0], building: tower, music: 'clock', quest: () => 'Climb to the top and ring the bell' });
    K.trail([[0, null, -14], [0, null, TZ + TW / 2 + 2]], 2, 0.9);

    // ---------- the Greenhouse (east) ----------
    const GX = 64, GZ = 3, GY = ground(GX, GZ) - 0.05, GW = 26, GD = 16, GH = 6.5;
    const green = B.house({ x: GX, z: GZ, y: GY, w: GW, d: GD, h: GH, ry: -PI / 2, wall: 'glass', trim: 'paint:#f0f0ea', roof: 'gable', roofMat: 'glass', rise: 3.4, windows: false, plinthMat: 'bricks', doors: [{ side: 's', at: 0, w: 2.2, h: 3.0 }], floorMat: 'stone', name: 'Greenhouse' });
    // white frame bars over the glass
    for (let k = 0; k <= 8; k++) { const u = -GW / 2 + k * GW / 8; for (const sd of [-1, 1]) if (!(sd < 0 && Math.abs(u) < 1.8)) B.put(new THREE.BoxGeometry(0.1, GH, 0.12), 'paint:#f0f0ea', GX + sd * (GD / 2), GY + GH / 2, GZ + u); }
    for (let k = 0; k <= 6; k++) { const u = -GD / 2 + k * GD / 6; for (const sd of [-1, 1]) B.put(new THREE.BoxGeometry(0.12, GH, 0.1), 'paint:#f0f0ea', GX + u, GY + GH / 2, GZ + sd * GW / 2); }
    C.all.filter(b => Math.abs(b.x - GX) < GD && Math.abs(b.z - GZ) < GW && b.y > GY && b.y < GY + GH).forEach(b => b.cam = false);
    // planters with drooping plants; water them and they bloom
    const PLANTS = []; const pots = [[-5, -8], [-5, 8], [5, -9], [5, -3], [5, 3], [5, 9]]; // the west row leaves the doorway clear
    pots.forEach(([lx, lz], i) => {
      const px = GX + lx, pz = GZ + lz; B.box(2.4, 0.7, 3.0, 'wood', px, GY, pz, 0, { tile: 1 }); B.put(new THREE.BoxGeometry(2.2, 0.05, 2.8), '#5a3c28', px, GY + 0.68, pz);
      const g = new THREE.Group(); g.position.set(px, GY + 0.7, pz); K.scene.add(g);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 6), Art.mat('#4a8a3a')); stem.position.y = 0.45; g.add(stem);
      for (let j = 0; j < 4; j++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), Art.mat('#5aa04a')); lf.scale.set(1, 0.3, 0.55); lf.position.set(Math.cos(j * 1.6) * 0.2, 0.3 + j * 0.12, Math.sin(j * 1.6) * 0.2); lf.rotation.y = j * 1.6; g.add(lf); }
      const flower = new THREE.Group(); flower.position.y = 0.95; g.add(flower); const col = ['#e04060', '#f0a030', '#c060d0', '#ff6040', '#f4f0f0', '#e8d040'][i];
      for (let j = 0; j < 6; j++) { const pt = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), Art.mat(col)); pt.scale.set(1, 0.35, 0.6); pt.position.set(Math.cos(j * 1.05) * 0.13, 0, Math.sin(j * 1.05) * 0.13); pt.rotation.y = -j * 1.05; flower.add(pt); }
      const mid = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), Art.mat('#f0c030')); flower.add(mid);
      { const f2 = B.squash(flower); flower.clear(); f2.children.slice().forEach(c => flower.add(c)); g.remove(flower); const s2 = B.squash(g); g.clear(); s2.children.slice().forEach(c => g.add(c)); g.add(flower); }
      PLANTS.push({ i, x: px, z: pz, g, flower, bloom: 0 });
    });
    // a pump in the corner and a watering can on the bench
    const PUMP = [GX - 6.5, GZ - 11.8]; B.box(0.5, 0.8, 0.5, 'iron', PUMP[0], GY, PUMP[1]); B.cyl(0.08, 1.2, 'iron', PUMP[0], GY + 0.8, PUMP[1], { solid: false }); B.put(new THREE.BoxGeometry(0.6, 0.08, 0.08), 'iron', PUMP[0] + 0.3, GY + 1.95, PUMP[1]); B.put(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 6), 'iron', PUMP[0], GY + 1.0, PUMP[1] - 0.3, 0, PI / 2);
    B.box(2.4, 0.9, 0.9, 'woodPale', GX, GY, GZ + 11.5, 0, { tile: 1 });
    const CAN = { pours: 0 };
    K.item({ kind: 'can', label: 'watering can', x: GX, y: GY + 0.9, z: GZ + 11.5, lift: 0, model: () => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.34, 14), Art.mat('paint:#3a8a6a')); b.position.y = 0.17; g.add(b); const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.42, 8), Art.mat('paint:#3a8a6a')); sp.position.set(0, 0.27, 0.27); sp.rotation.x = 0.9; g.add(sp); const h = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 6, 12, PI), Art.mat('paint:#3a8a6a')); h.position.set(0, 0.36, -0.02); h.rotation.y = PI / 2; g.add(h); return g; }, when: G => G.area('green').open });
    K.action({ x: PUMP[0], y: GY, z: PUMP[1], r: 1.6, label: () => 'Fill the can', when: G => G.carry() && G.carry().kind === 'can', run: G => { CAN.pours = 3; G.Sound.play('pump', 0.8); G.toast('The can is full: 3 pours.'); } });
    PLANTS.forEach(pl => K.action({ x: pl.x, y: GY, z: pl.z, r: 2.3, label: () => CAN.pours > 0 ? 'Water the plant' : 'The can is empty', when: G => G.carry() && G.carry().kind === 'can' && !(G.area('green').prog.w || []).includes(pl.i), run: G => {
      if (CAN.pours <= 0) { G.toast('Fill the can at the pump in the corner.'); G.Sound.play('nope', 0.4); return; }
      CAN.pours--; const pr = G.area('green').prog; pr.w = pr.w || []; pr.w.push(pl.i); G.Sound.play('pour', 0.9); G.changed();
      if (pr.w.length >= PLANTS.length) G.done('green', 'Every plant is blooming! A Fuel Core appeared.'); else G.toast(`${pr.w.length} of ${PLANTS.length} plants watered. ${CAN.pours} pours left.`);
    } }));
    K.anim((t, dt, G) => { const w = G.area('green').prog.w || [], all = G.area('green').done; for (const pl of PLANTS) { const want = all || w.includes(pl.i) ? 1 : 0; pl.bloom += (want - pl.bloom) * Math.min(1, dt * 2); pl.g.rotation.z = (1 - pl.bloom) * 0.5; pl.g.scale.setScalar(0.75 + pl.bloom * 0.35); pl.flower.scale.setScalar(0.05 + pl.bloom); } });
    K.core('green', GX, GY + 1.2, GZ);
    K.npc({ id: 'fern', name: 'Fern', x: GX - GD / 2 - 3, z: GZ - 3, yaw: PI / 2, look: { paint: 0x6aa86a, trim: 0xf0e8c8, head: 'dome', face: 'mint', hat: 'straw' }, talk: G => G.area('green').done ? ['Look at them all! You\'re a natural.'] : G.area('green').open ? ['Pick up the watering can on the bench, fill it at the pump, then water every plant.', 'A full can waters three plants.'] : ['My plants are wilting in the heat. Open the Greenhouse for 100 fuel and help me water them?'] });
    WD.dbg.green = { pots, pump: PUMP, bench: [GX, GZ + 11.5], door: [GX - GD / 2, GZ], GX, GZ };
    K.place({ id: 'green', name: 'Greenhouse', cost: 100, door: green.doors[0], building: green, music: 'green', quest: G => `Watered ${(G.area('green').prog.w || []).length} of 6` + (G.carry() && G.carry().kind === 'can' ? ` · can: ${CAN.pours} pours` : '') });
    K.trail([[14, null, 2], [GX - GD / 2 - 2, null, GZ]], 1.8, 0.9);

    // ---------- the Old Mine (inside the cliff, north east) ----------
    const NX = 46, NZ = -54, NY = TOWN, NW = 50, ND = 42, NH = 17, WT = 2.4, MS = 1.25; // MS: the inside is laid out this much bigger // the inside is laid out big enough to run about
    const into = new Map(), mine = { x: NX, z: NZ, roofMap: into, doors: [], name: 'Old Mine', top: NY + NH };
    // the cliff: thick rock walls round a big cave, a thick rock roof you can walk on
    const mineDoorX = NX - 6.5;
    B.box(NW, NH + 5.5, WT, 'cliff', NX, NY - 6, NZ - ND / 2 + WT / 2, 0, { tile: 4 }); // walls reach down into the ground where the island slopes away
    B.box(mineDoorX - 1.2 - (NX - NW / 2), NH + 5.5, WT, 'cliff', (NX - NW / 2 + mineDoorX - 1.2) / 2, NY - 6, NZ + ND / 2 - WT / 2, 0, { tile: 4 });
    B.box(NX + NW / 2 - (mineDoorX + 1.2), NH + 5.5, WT, 'cliff', (mineDoorX + 1.2 + NX + NW / 2) / 2, NY - 6, NZ + ND / 2 - WT / 2, 0, { tile: 4 });
    B.box(2.4, NH - 3.4, WT, 'cliff', mineDoorX, NY + 2.9, NZ + ND / 2 - WT / 2, 0, { tile: 4 });
    for (const sx of [-1, 1]) B.box(WT, NH + 5.5, ND - WT * 2, 'cliff', NX + sx * (NW / 2 - WT / 2), NY - 6, NZ, 0, { tile: 4 });
    B.box(NW, 2, ND, 'cliff', NX, NY + NH - 2.5, NZ, 0, { tile: 4, into });
    B.box(NW + 0.2, 0.3, ND + 0.2, 'grass', NX, NY + NH - 0.5, NZ, 0, { tile: 3, into, solid: false });
    B.box(NW - WT * 2, 0.2, ND - WT * 2, 'mine', NX, NY - 0.15, NZ, 0, { tile: 3 });
    // timber frame round the entrance
    for (const sx of [-1, 1]) B.box(0.35, 3.0, 0.4, 'woodDark', mineDoorX + sx * 1.15, NY - 0.1, NZ + ND / 2 + 0.1, 0, { solid: false }); B.box(2.9, 0.35, 0.45, 'woodDark', mineDoorX, NY + 2.85, NZ + ND / 2 + 0.1, 0, { solid: false });
    mine.doors.push({ x: mineDoorX, z: NZ + ND / 2 - 0.05, y: NY - 0.1, ry: 0, w: 1.9, h: 2.9 });
    mine.inside = (px, py, pz) => Math.abs(px - NX) < NW / 2 - WT && Math.abs(pz - NZ) < ND / 2 - WT && py < NY + NH - 2.6;
    B.addBuilding(mine);
    for (let k = 0; k < 14; k++) { const a = k / 14 * PI * 2, rx = NX + Math.cos(a) * (NW / 2 + 1), rz = NZ + Math.sin(a) * (ND / 2 + 1); if (Math.abs(rx - mineDoorX) < 4 && rz > NZ) continue; B.rockAt(rx, ground(rx, rz) - 0.4, rz, 1.4 + (k % 3) * 0.6, 'cliff', k + 40); }
    // inside: lamps, rails, the four lost miners in hard-to-reach spots
    const IY = NY - 0.05, M = v => v * MS;
    // 1) an upper ledge along the back wall: up a crate, a rock block, then a double jump
    B.box(M(13), 5.2, 3.4, 'mine', NX - M(7.8), IY, NZ - M(10.4) - 0.3, 0, { tile: 2 }); B.crate(NX - M(16.38), IY, NZ - M(7.15), 1.2); B.box(1.8, 2.8, 1.8, 'mine', NX - M(13.52), IY, NZ - M(9.36) + 0.6, 0);
    // 2) a closed little room on the east side; the only way in is a low tunnel you roll through
    const RZ0 = NZ + M(0.65), RZ1 = NZ + M(8.45), RX = NX + M(7.8), TWD = 2.0, SL = (RZ1 - RZ0 - TWD) / 2; // room spans z RZ0..RZ1, from the wall at RX to the east cave wall
    B.box(1.2, 4, SL, 'mine', RX, IY, RZ0 + SL / 2, 0); B.box(1.2, 4, SL, 'mine', RX, IY, RZ1 - SL / 2, 0); // west wall either side of the tunnel
    B.box(1.2, 3.05, TWD + 0.02, 'mine', RX, IY + 0.95, (RZ0 + RZ1) / 2, 0);                              // over the tunnel: 0.95 high gap
    const RE = NX + NW / 2 - WT; for (const z of [RZ0 - 0.6, RZ1 + 0.6]) B.box(RE - RX + 0.6, 4, 1.2, 'mine', (RX + RE) / 2, IY, z, 0, { tile: 2 }); // north and south walls
    B.box(RE - RX + 0.6, 0.6, RZ1 - RZ0 + 2.4, 'mine', (RX + RE) / 2, IY + 3.4, (RZ0 + RZ1) / 2, 0);    // its ceiling
    // 3) two rock shelves, a double jump up; one lost miner waits on the west one
    B.box(3.6, 2.4, 5.4, 'mine', NX - M(13), IY, NZ + M(5.85), 0); B.box(3.8, 2.4, 5.4, 'mine', NX + M(2.34), IY, NZ + M(5.85), 0);
    // 4) a raised cart track up a flight of steps on the north east
    B.stairs(2, 10, 0.36, 0.6, 'deck', NX + M(10.4), IY, NZ - M(1.95), PI); B.box(5, 3.6, 7.8, 'deck', NX + M(12.35), IY, NZ - M(1.95) - 6 - 3.9, 0, { tile: 1.5 });
    for (let x = NX - M(15.6); x < NX + M(15.6); x += 1) B.put(new THREE.BoxGeometry(0.12, 0.08, 1.4), 'woodDark', x, IY + 0.12, NZ + M(12.35));
    for (const sz of [-0.5, 0.5]) B.put(new THREE.BoxGeometry(M(31), 0.07, 0.08), 'iron', NX, IY + 0.18, NZ + M(12.35) + sz);
    for (const [lx, lz] of [[-15.6, -2.6], [-2.6, -13], [13, 7.8], [0, 10.4], [-10.4, 11.7]]) { B.put(new THREE.SphereGeometry(0.18, 10, 8), 'glow', NX + M(lx), IY + 3.2, NZ + M(lz)); B.cyl(0.08, 3.2, 'woodDark', NX + M(lx), IY, NZ + M(lz), { solid: false, seg: 6 }); }
    const MINERS = [['dig', NX - M(10.4), IY + 5.2, NZ - M(11.05) - 0.3], ['bolt', NX + M(13), IY + 0.1, NZ + M(4.55)], ['cog', NX - M(13), IY + 2.4, NZ + M(5.85)], ['nug', NX + M(12.35) + 1, IY + 3.6, NZ - 14.6]];
    for (const [id, x, y, z] of MINERS) K.npc({ id, name: 'Lost miner', x, y, z, yaw: 0, look: { paint: 0x9a7a52, trim: 0xe8c030, head: 'box', face: 'gold', hat: 'helmet', s: 0.85 }, label: G => G.area('mine').open && !(G.area('mine').prog.saved || []).includes(id) && !G.area('mine').done ? 'Come with me' : false, talk: (G, o) => { G.follow(o); G.Sound.play('beep', 0.6); return ['Oh thank goodness! I\'ll follow you. Take me to the Foreman by the entrance.']; }, hideWhen: G => (G.area('mine').prog.saved || []).includes(id) });
    const FORE = [mineDoorX + 3, NZ + ND / 2 - WT - 1.5];
    K.npc({ id: 'ore', name: 'Foreman Ore', x: FORE[0], z: FORE[1], yaw: PI, look: { paint: 0x8a6a4a, trim: 0xe8c030, head: 'box', face: 'gold', hat: 'helmet', wide: 1.2 }, talk: G => G.area('mine').done ? ['Everyone is safe. You\'re a hero!'] : ['Four of my miners got lost in here. One is up on the high ledge, one is past the low tunnel, one is over the pit, one is up by the cart track.', 'Talk to them and they\'ll follow you. Bring them back to me.'] });
    K.anim((t, dt, G) => {
      if (!G.area('mine').open || G.area('mine').done) return;
      for (const o of G.followers().slice()) { if (!MINERS.some(m => m[0] === o.n.id)) continue; if (Math.hypot(o.R.root.position.x - FORE[0], o.R.root.position.z - FORE[1]) < 6 && Math.hypot(G.p.x - FORE[0], G.p.z - FORE[1]) < 4.5) { const pr = G.area('mine').prog; pr.saved = pr.saved || []; pr.saved.push(o.n.id); G.unfollow(o); o.hidden = true; o.R.root.visible = false; G.Sound.play('beep', 0.8, 1.2); G.changed(); if (pr.saved.length >= 4) G.done('mine', 'All four miners are safe! A Fuel Core appeared.'); else G.toast(`${pr.saved.length} of 4 miners back safe.`); } }
    });
    K.core('mine', FORE[0] - 2, IY + 1.2, FORE[1] - 2);
    WD.dbg.mine = { M, NX, NZ, IY, door: [mineDoorX, NZ + ND / 2], fore: FORE, miners: MINERS, RX, RZ: (RZ0 + RZ1) / 2, crate: [NX - M(16.38), NZ - M(7.15)], block: [NX - M(13.52), NZ - M(9.36) + 0.6] };
    K.npc({ id: 'oreOut', name: 'Foreman Ore', x: mineDoorX + 3.2, z: NZ + ND / 2 + 2.5, yaw: PI, look: { paint: 0x8a6a4a, trim: 0xe8c030, head: 'box', face: 'gold', hat: 'helmet', wide: 1.2 }, hideWhen: G => G.area('mine').open, talk: () => ['My miners are lost in the old mine! Open it for 160 fuel and help me find them.'] });
    K.place({ id: 'mine', name: 'Old Mine', cost: 160, door: mine.doors[0], building: mine, music: 'mine', quest: G => `Miners rescued: ${(G.area('mine').prog.saved || []).length} of 4` + (G.followers().length ? ` · ${G.followers().length} following` : '') });
    K.trail([[30, null, -20], [mineDoorX, null, NZ + ND / 2 + 4]], 1.8, 0.9);
    // fuel inside the mine
    K.trail([[mineDoorX, IY, NZ + M(10.4)], [NX - M(15.6), IY, NZ + M(10.4)]], 1.6, 0.9); K.trail([[NX + M(10.4), IY + 0.1, NZ - M(1.3)], [NX + M(10.4), IY + 3.6, NZ - M(1.95) - 10 * 0.6 + 0.3]], 1.0, 0.9);

    // ---------- shops in the square ----------
    const stall = (x, z, ry, col) => { const c = Math.cos(ry), s = Math.sin(ry); B.box(2.6, 1.0, 1.0, 'woodPale', x, TOWN, z, ry, { tile: 1 }); for (const sx of [-1.2, 1.2]) B.cyl(0.06, 2.6, 'woodDark', x + c * sx - s * 0.4, TOWN, z - s * sx - c * 0.4, { solid: false, seg: 6 }); B.put(new THREE.BoxGeometry(3.0, 0.06, 1.8), 'awn:' + col, x - s * 0.2, TOWN + 2.65, z - c * 0.2, ry, 0.12); };
    stall(-8.5, 5.5, 2.2, '#c060a0'); K.npc({ id: 'dabble', name: 'Dabble', x: -9.6, z: 6.6, yaw: 2.2, shop: 'paint', look: { paint: 0xc060a0, trim: 0x40c0c0, head: 'box', face: 'rose', hat: 'beanie', hatCol: 0x40a0c0 } });
    stall(8.5, 5.5, -2.2, '#7a6a58'); K.npc({ id: 'rusk', name: 'Rusk', x: 9.6, z: 6.6, yaw: -2.2, shop: 'scrap', look: { paint: 0x7a6a58, trim: 0xc89040, head: 'box', face: 'amber', hat: 'goggles', wide: 1.1 } });
    // the Face Machine: a booth with a big screen
    B.box(1.8, 2.6, 1.3, 'paint:#c8423a', 9, TOWN, -7, -0.7); B.box(2.0, 0.3, 1.5, 'brass', 9, TOWN + 2.6, -7, -0.7);
    const fm = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.62), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(Robot.facePic('classic', 'happy', 1)) })); fm.material.map.encoding = THREE.sRGBEncoding; fm.position.set(9 - Math.sin(0.7) * 0.66, TOWN + 1.75, -7 + Math.cos(0.7) * 0.66); fm.rotation.y = -0.7; K.scene.add(fm);
    K.sign('Face Machine', 9 - Math.sin(0.7) * 0.67, TOWN + 2.35, -7 + Math.cos(0.7) * 0.67, -0.7, 1.6);
    K.action({ x: 9 - Math.sin(0.7) * 1.2, y: TOWN, z: -7 + Math.cos(0.7) * 1.2, r: 1.8, label: 'Face Machine', run: G => G.openFaces() });
    K.npc({ id: 'pip', name: 'Pip', x: 4, z: 12, yaw: -2.4, look: { paint: 0xe8c040, trim: 0xf0f0f0, head: 'dome', face: 'pink', s: 0.7 }, lines: ['Did you know you can roll under low gaps? Press Roll!', 'There are bits of scrap hidden all round. Rusk swaps them for cool stuff.', 'I saw something shiny on top of the tallest house.'] });
    // fuel round the square and along the paths
    K.ring(0, TOWN + 0.9, 0, 7, 16);
    K.trail([[-14, null, 0], [-46, null, 4]], 2, 0.9); K.trail([[14, null, 0], [50, null, 3]], 2, 0.9);
    K.trail([[-12, null, 40], [-30, null, 70], [-50, null, 76]], 2.2, 0.9); K.trail([[12, null, 40], [30, null, 70], [52, null, 60]], 2.2, 0.9);
    K.trail([[60, null, 40], [80, null, 20], [84, null, -10]], 2.4, 0.9); K.trail([[-62, null, -20], [-80, null, 10], [-82, null, 40]], 2.4, 0.9);
    K.trail([[24, null, -40], [10, null, -52]], 2, 0.9);
    // ---------- scrap and face chips ----------
    const tall = tops[4], tall2 = tops[9];
    K.scrap(tall2.x, TOWN + tall2.h + tall2.rise + 0.6, tall2.z);
    K.scrap(MX - MR - 1.5, ground(MX - MR - 1.5, MZ) + 0.5, MZ + 0.5);
    K.scrap(4.5, ground(4.5, PZ0 - 4) + 0.5, PZ0 - 4);
    K.scrap(TX, TY + TH + 8.2, TZ);
    K.scrap(NX + M(12.1), IY + 4.4, NZ + M(4.55));
    K.scrap(GX, GY + GH + 3.7, GZ);
    K.scrap(-90, ground(-90, 30) + 0.6, 30);
    K.scrap(NX, NY + NH + 0.5, NZ);
    K.scrap(MX + 1.5, topY + 0.6, MZ - 7.4);
    K.scrap(-12, TOWN + 0.6, -50);
    K.chip('amber', tall.x, TOWN + tall.h + tall.rise + 0.7, tall.z);
    K.chip('mint', GX + 6.5, GY + 0.5, GZ - 11.5);
    K.chip('rose', 0, PY + 0.7, PZ1 + 8.5);
    K.chip('gold', TX - 2.8, bellY + 0.8, TZ + 2.8);
    K.chip('lime', NX - M(15.6), IY + 0.6, NZ - M(12.35));
  },
  // things that depend on progress (used after loading and after each change)
  refresh(G) { }
};
