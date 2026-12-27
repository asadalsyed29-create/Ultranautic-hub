// World 1: Pebblecove, a white seaside town on an island, with a windmill on the west hill, a clock tower up on the
// north cliff, a greenhouse in the east and an old mine dug into the cliff. Your ship lands on the pier in the south.
// Four places to open with fuel drops; each one's quest gives a Fuel Core. Four cores = the Mk II upgrade.
window.Worlds = window.Worlds || {};
Worlds.cove = (() => {
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const nz = Tex.makeNoise(17, 64);
  const fb = (x, z) => nz(x, z) * 0.6 + nz(x * 2.1, z * 2.1) * 0.3 + nz(x * 4.3, z * 4.3) * 0.1;
  function edgeR(x, z) { const a = Math.atan2(z, x); return 112 + 10 * Math.sin(a * 3 + 1) + 6 * Math.sin(a * 7) + 4 * Math.sin(a * 13 + 2); }
  function ground(x, z) {
    const r = Math.hypot(x, z * 1.1), e = edgeR(x, z), land = sm(e, e - 24, r);
    let h = -8 + land * 10.5 + land * (fb(x * 0.03 + 5, z * 0.03 + 5) - 0.5) * 2.2;
    const ridge = sm(-36, -52, z) * sm(100, 76, Math.abs(x - 6)); h += ridge * 14 * sm(0.2, 0.6, land);
    h += 9.5 * Math.exp(-(((x + 74) ** 2) + ((z - 8) ** 2)) / (2 * 15 ** 2));
    const islet = Math.hypot(x - 136, z - 38); h = Math.max(h, 1.6 - islet * islet * 0.018 + (islet < 9 ? 0 : -9));
    const tf = sm(48, 34, Math.hypot(x, z - 4)); h = h + (2.5 - h) * tf;
    // the roads stay level with the town
    return h;
  }
  const PATHS = [[[0, 4], [0, 84]], [[0, 4], [-52, 8], [-66, 8]], [[0, 4], [44, 2], [58, 2]], [[0, 4], [-4, -30]], [[2, -56], [2, -64]], [[30, -24], [44, -38]]];
  function pathD(x, z) {
    let d = Math.hypot(x, z - 4) - 13; // the square
    for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz))); d = Math.min(d, Math.hypot(x - ax - vx * t, z - az - vz * t) - 2.4); }
    return d;
  }
  function weights(x, z, y) {
    const e = 0.02, sl = Math.hypot(ground(x + e, z) - ground(x - e, z), ground(x, z + e) - ground(x, z - e)) / (2 * e);
    const sand = sm(2.0, 0.9, y) * (1 - sm(0.9, 1.3, sl)), rock = sm(0.55, 1.0, sl), path = sm(1.2, -0.4, pathD(x, z)) * (1 - rock);
    const grass = Math.max(0, 1 - sand - rock - path); return [grass, sand * (1 - path), rock, path];
  }

  function build(K, q) {
    const W = K.W; W.ground = ground; W.water = 0; Phys.setGround(ground);
    K.zone('out', [0, 0, 0], { sun: 1.7, sunCol: 0xfff0dc, hemi: [0xbcd8f0, 0x8a7a5a, 0.6], fog: [0xbcd6e4, 120, 620], music: 'cove', bg: 0xbcd6e4, sunDir: [0.5, 0.9, 0.35] });
    K.terrain(360, q === 'low' ? 140 : 220, ground, weights);
    K.sea(1600, 180, ground, 0, { deep: 0x114e6e, shallow: 0x3cc4b8 });
    K.sky({ top: '52,128,222', mid: '138,196,244', low: '204,230,248', sunCol: '255,238,200', sunU: 0.18, sunV: 0.3, clouds: 22, cloudY: 50, seed: 3 });

    // ---------- the square: cobbles, fountain, benches, lamps ----------
    const fx = 0, fz = 4;
    K.cylinder(4.2, 0.7, 'stones', fx, 2.5, fz, { seg: 32 }); K.cylinder(3.8, 0.12, new THREE.MeshStandardMaterial({ color: 0x3aa6b8, roughness: 0.05, metalness: 0.2 }), fx, 3.1, fz, { solid: false, seg: 32 });
    K.cylinder(0.6, 2.6, 'stones', fx, 3.2, fz); K.cylinder(1.6, 0.3, 'stones', fx, 5.6, fz, { seg: 24 }); K.cylinder(0.3, 1.2, 'stones', fx, 5.9, fz);
    const spray = K.mesh(new THREE.ConeGeometry(1.4, 1.6, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xcfeff6, transparent: true, opacity: 0.35, roughness: 0.1, depthWrite: false, side: THREE.DoubleSide }), fx, 6.4, fz); spray.rotation.x = Math.PI; spray.castShadow = false;
    K.anim(t => { spray.scale.set(1 + Math.sin(t * 6) * 0.04, 1 + Math.sin(t * 5) * 0.06, 1 + Math.cos(t * 6) * 0.04); });
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28 + 0.3, x = fx + Math.cos(a) * 9.5, z = fz + Math.sin(a) * 9.5; if (k % 2) K.lamp(x, z, 2.5); else { K.box(2.2, 0.12, 0.6, 'woodPale', x, 2.95, z, -a + Math.PI / 2); K.box(0.15, 0.45, 0.5, 'iron', x + Math.cos(a + Math.PI / 2) * 0.9, 2.5, z + Math.sin(a + Math.PI / 2) * 0.9, -a + Math.PI / 2); K.box(0.15, 0.45, 0.5, 'iron', x - Math.cos(a + Math.PI / 2) * 0.9, 2.5, z - Math.sin(a + Math.PI / 2) * 0.9, -a + Math.PI / 2); } }
    // ---------- houses round the town ----------
    const H = [
      [-21, -9, 8, 7, 5.6, 0.9, { stair: true }], [-26, 9, 9, 8, 8.4, 1.6, { awning: 'red' }], [-19, 24, 7, 7, 5.6, 2.4], [-33, -4, 6, 7, 11.2, 1.2], [-12, -22, 8, 6, 5.6, 0.3, { stair: true }],
      [21, -9, 8, 7, 8.4, -0.9], [25, 10, 8, 8, 5.6, -1.6, { stair: true, awning: 'blue' }], [18, 24, 7, 7, 5.6, -2.4], [34, -2, 6, 6, 11.2, -1.4], [12, -22, 8, 6, 5.6, -0.3],
      [-9, 32, 6, 7, 5.6, 2.8, { awning: 'yellow' }], [9, 33, 6, 7, 8.4, -2.8, { stair: true }], [-10, 52, 7, 8, 5.6, Math.PI / 2], [10, 56, 7, 8, 5.6, -Math.PI / 2, { stair: true }], [-11, 68, 6, 6, 8.4, Math.PI / 2], [11, 72, 6, 6, 5.6, -Math.PI / 2],
      [-40, 22, 7, 7, 5.6, 2.0], [40, 22, 7, 7, 5.6, -2.0, { stair: true }], [-44, -16, 7, 6, 5.6, 1.0], [44, -14, 7, 6, 8.4, -1.0]
    ];
    const tops = [];
    for (const [x, z, w, d, h, ry, o] of H) { const g = ground(x, z); const hs = K.house(x, z, w, d, h, ry, Object.assign({ y: g - 0.3 }, o || {})); tops.push([x, hs.top, z, w, d, hs.drops]); }
    // flags strung across the lanes between neighbouring houses
    for (const [i, j] of [[0, 4], [5, 9], [10, 11], [12, 13], [14, 15], [1, 2], [6, 7]]) {
      const A = tops[i], B = tops[j], dx = B[0] - A[0], dz = B[2] - A[2], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, ra = Math.min(A[3], A[4]) / 2, rb = Math.min(B[3], B[4]) / 2;
      const y = Math.min(A[1], B[1]) - 0.6; K.bunting([A[0] + ux * ra, y, A[2] + uz * ra], [B[0] - ux * rb, y, B[2] - uz * rb], 0.9 + l * 0.04);
    }
    // palms, bushes, pots
    for (const [x, z, h] of [[-8, 18, 7], [8, -10, 8], [-6, -12, 6.5], [16, 40, 7], [-16, 44, 8], [26, 66, 6], [-26, 60, 7.5], [60, 30, 8], [-60, 34, 7], [70, -6, 6], [-50, -30, 7], [36, 82, 7], [-36, 84, 8], [80, 50, 7.5], [-84, 40, 7], [90, 10, 6.5], [-92, -10, 8], [52, 66, 7], [-58, 70, 7]]) K.palm(x, z, h);
    for (let k = 0; k < 40; k++) { const a = K.rand() * 6.28, r = 30 + K.rand() * 60, x = Math.cos(a) * r, z = Math.sin(a) * r; if (pathD(x, z) > 2 && ground(x, z) > 1.5 && ground(x, z) < 6 && !tops.some(t => Math.abs(t[0] - x) < 6 && Math.abs(t[2] - z) < 6)) K.bush(x, z, 0.8 + K.rand() * 0.6); }
    for (let k = 0; k < 26; k++) { const a = K.rand() * 6.28, r = 90 + K.rand() * 20, x = Math.cos(a) * r, z = Math.sin(a) * r / 1.1; if (Math.abs(x) > 8 || z < 60) K.rockAt(x, z, 1 + K.rand() * 2.2); }

    // ---------- the pier and your ship ----------
    for (let z = 80; z <= 118; z += 2) { K.box(5, 0.25, 2.05, 'planks', 0, 1.25, z, 0, { tile: 2 }); }
    for (let z = 82; z <= 118; z += 6) for (const x of [-2.4, 2.4]) K.cylinder(0.18, 3, 'woodDark', x, -1.6, z, { solid: false });
    K.box(16, 0.4, 16, 'planks', 0, 1.1, 126, 0, { tile: 2 });
    for (const [x, z] of [[-7.6, 119], [7.6, 119], [-7.6, 133], [7.6, 133]]) K.cylinder(0.35, 4.6, 'woodDark', x, -3, z);
    K.spot('ship', 0, 1.5, 126);
    // pier side ledge under the planks with a hidden chip
    K.box(3, 0.3, 3, 'planks', -5, 0.2, 96); K.chip('amber', -5, 1.3, 96);

    // ---------- Windmill Hill (west) ----------
    const mx = -74, mz = 8, my = ground(mx, mz) - 0.2;
    K.cylinder(5.2, 14, 'plaster', mx, my, mz, { rt: 4.2, seg: 32 });
    const cap = K.mesh(new THREE.ConeGeometry(4.8, 4.2, 32), K.withRep(K.mat('tiles'), 4, 2), mx, my + 16.1, mz); cap.castShadow = true;
    const blades = new THREE.Group(); blades.position.set(mx, my + 12.5, mz + 5.2); K.grp().add(blades);
    for (let k = 0; k < 4; k++) { const arm = new THREE.Group(); arm.rotation.z = k * Math.PI / 2; blades.add(arm); const sp = new THREE.Mesh(K.boxGeo(0.35, 9, 0.25, 2), K.mat('woodDark')); sp.position.y = 4.6; sp.castShadow = true; arm.add(sp); const sail = new THREE.Mesh(K.boxGeo(1.8, 7, 0.06, 2), K.mat('cloth')); sail.position.set(1.0, 5.2, 0.1); sail.castShadow = true; arm.add(sail); for (let j = 0; j < 6; j++) { const r = new THREE.Mesh(K.boxGeo(2.0, 0.08, 0.1, 1), K.mat('woodDark')); r.position.set(1.0, 2.2 + j * 1.2, 0.18); arm.add(r); } }
    const hubM = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.8, 16), K.mat('iron')); hubM.rotation.x = Math.PI / 2; blades.add(hubM);
    K.anim((t, dt) => { blades.rotation.z -= dt * 0.5; });
    K.door({ id: 'millDoor', to: 'mill', area: 'mill', x: mx, y: my, z: mz + 5.1, ry: 0, label: 'Windmill', cost: 20 });
    K.sign('Windmill', mx + 3.2, my + 2.6, mz + 6.2, 0, 2.2, { post: true, postY: my });
    K.npc({ id: 'grist', name: 'Miller Grist', x: mx + 4.5, z: mz + 8, yaw: Math.PI, look: { paint: 0xd8c8a0, trim: 0xf6f0e0, hat: 'straw', head: 'box', face: 'amber', wide: 1.15 } });
    // scaffold up the windmill's back: crates and planks to the top of the cap, where a chip waits
    K.crate(mx - 6, my, mz - 2); K.crate(mx - 6.2, my + 1.1, mz - 3.2, 5, 0.4); K.box(2.4, 0.3, 2.4, 'planks', mx - 7.4, my + 4.2, mz - 5.4); K.box(0.2, 4.2, 0.2, 'woodDark', mx - 7.4, my, mz - 5.4);
    K.box(2.4, 0.3, 2.4, 'planks', mx - 5, my + 7.4, mz - 7.6); K.box(0.2, 7.4, 0.2, 'woodDark', mx - 5, my, mz - 7.6);
    K.box(2.4, 0.3, 2.4, 'planks', mx - 1.8, my + 10.6, mz - 6.9); K.box(0.2, 10.6, 0.2, 'woodDark', mx - 1.8, my, mz - 6.9);
    K.box(2.4, 0.3, 2.4, 'planks', mx + 1.6, my + 13.6, mz - 5.6); K.box(0.2, 13.6, 0.2, 'woodDark', mx + 1.6, my, mz - 5.6);
    K.cylinder(1.1, 0.3, 'planks', mx, my + 18.2, mz); K.chip('mint', mx, my + 19.3, mz);
    K.trail([[mx - 7.4, my + 4.45, mz - 5.4], [mx - 5, my + 7.65, mz - 7.6], [mx - 1.8, my + 10.85, mz - 6.9], [mx + 1.6, my + 13.85, mz - 5.6]], 1.4, 1, false);

    // ---------- the clock tower up on the north cliff ----------
    const tx = 2, tz = -70, ty = ground(tx, tz) - 0.3;
    K.box(10, 4, 10, 'bricksGrey', tx, ty, tz, 0, { tile: 2.5 }); K.box(9.4, 22, 9.4, 'plasterWarm', tx, ty + 4, tz, 0, { tile: 3 }); for (const [cx, cz] of [[-4.5, -4.5], [4.5, -4.5], [-4.5, 4.5], [4.5, 4.5]]) K.box(1.2, 22, 1.2, 'bricksGrey', tx + cx, ty + 4, tz + cz, 0, { tile: 2.5 }); K.box(11, 1, 11, 'plasterWarm', tx, ty + 26, tz); K.box(8, 6, 8, 'plaster', tx, ty + 27, tz);
    const roof = K.mesh(new THREE.ConeGeometry(6.6, 6, 4), K.withRep(K.mat('tiles'), 3, 2), tx, ty + 36, tz, Math.PI / 4); roof.castShadow = true;
    const faceT = clockFace(), dial = K.mesh(new THREE.CircleGeometry(3.2, 48), new THREE.MeshStandardMaterial({ map: faceT, roughness: 0.6, emissive: 0xfff0d0, emissiveMap: faceT, emissiveIntensity: 0.25 }), tx, ty + 20, tz + 5.03); dial.castShadow = false;
    const hands = []; for (const [len, w] of [[2.4, 0.18], [1.6, 0.26]]) { const h = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.06), K.mat('iron')); h.geometry.translate(0, len / 2 - 0.2, 0); h.position.set(tx, ty + 20, tz + 5.1); K.grp().add(h); hands.push(h); }
    K.anim(t => { hands[0].rotation.z = -t * 0.2; hands[1].rotation.z = -t * 0.2 / 12; });
    K.door({ id: 'clockDoor', to: 'clock', area: 'clock', x: tx, y: ty + 0.3, z: tz + 5.1, ry: 0, label: 'Clock Tower', cost: 60 });
    K.npc({ id: 'tock', name: 'Old Tock', x: tx + 4, z: tz + 8, yaw: Math.PI, look: { paint: 0x5a6a8a, trim: 0xd8c890, head: 'tall', face: 'white', legs: 1.2 } });
    // stone stairs up the cliff from the town
    for (let i = 0; i < 44; i++) { const z = -31 - i * 0.5, yTop = 2.5 + (i + 1) * 0.33; K.box(4, yTop - 1, 0.52, 'stones', -4, 1, z, 0); }
    K.box(0.5, 1.2, 22, 'stones', -6.2, 2.5, -42, 0, { solid: false }); K.box(0.5, 1.2, 22, 'stones', -1.8, 2.5, -42, 0, { solid: false });
    K.box(6, 0.3, 4, 'stones', -4, 16.7, -55, 0);
    K.fenceLine([[-30, -56], [-10, -56]], null, 1); K.fenceLine([[8, -56], [40, -56]], null, 1);

    // ---------- the greenhouse (east) ----------
    const gx = 62, gz = 2, gy = ground(gx, gz) - 0.2;
    K.box(14, 0.5, 10, 'stones', gx, gy, gz);
    const gl = K.mat('glass');
    for (const [w, d, x, z] of [[14, 0.08, 0, -5], [0.08, 10, 7, 0], [0.08, 10, -7, 0]]) K.box(w, 5, d, gl, gx + x, gy + 0.5, gz + z, 0, { shadow: false });
    K.box(5.6, 5, 0.08, gl, gx - 4.2, gy + 0.5, gz + 5, 0, { shadow: false }); K.box(5.6, 5, 0.08, gl, gx + 4.2, gy + 0.5, gz + 5, 0, { shadow: false });
    for (const s of [-1, 1]) { const r = K.mesh(new THREE.BoxGeometry(14.4, 0.08, 6), gl, gx, gy + 6.9, gz + s * 2.6); r.rotation.x = s * 0.6; r.castShadow = false; }
    for (let k = -3; k <= 3; k++) { K.box(0.12, 5, 0.12, 'green', gx + k * 2.3, gy + 0.5, gz + 5, 0, { solid: false }); K.box(0.12, 5, 0.12, 'green', gx + k * 2.3, gy + 0.5, gz - 5, 0, { solid: false }); }
    K.box(14.2, 0.15, 0.15, 'green', gx, gy + 5.5, gz + 5, 0, { solid: false }); K.box(14.2, 0.15, 0.15, 'green', gx, gy + 5.5, gz - 5, 0, { solid: false }); K.box(14.2, 0.15, 0.15, 'green', gx, gy + 8.2, gz, 0, { solid: false });
    for (let k = 0; k < 10; k++) { const p = K.mesh(new THREE.IcosahedronGeometry(0.8 + K.rand() * 0.5, 1), new THREE.MeshStandardMaterial({ color: [0x4f9040, 0x6aa848, 0x3d7a3a][k % 3], flatShading: true, roughness: 0.9 }), gx - 5.5 + (k % 5) * 2.7, gy + 1.4, gz - 3 + (k > 4 ? 5.5 : 0)); p.castShadow = false; }
    K.door({ id: 'greenDoor', to: 'green', area: 'green', x: gx, y: gy + 0.5, z: gz + 5.1, ry: 0, label: 'Greenhouse', cost: 120 });
    K.npc({ id: 'fern', name: 'Fern', x: gx - 3.5, z: gz + 8, yaw: Math.PI, look: { paint: 0x6aa86a, trim: 0xf0e8c8, head: 'dome', face: 'mint', hat: 'straw' } });

    // ---------- the old mine in the cliff face (north-east) ----------
    const nx = 46, nzz = -40, ny = ground(nx, nzz + 3);
    K.box(7, 6, 1, 'woodDark', nx, ny - 0.5, nzz - 1.4, 0.65, { noCam: true }); K.box(1, 6, 6, 'woodDark', nx - 3.2, ny - 0.5, nzz - 1.8, 0.65); K.box(1, 6, 6, 'woodDark', nx + 2.4, ny - 0.5, nzz - 4.6, 0.65);
    const mouth = K.mesh(new THREE.PlaneGeometry(5, 4.4), K.mat('dark'), nx + Math.sin(0.65) * 0.55, ny + 2.0, nzz - 1.4 + Math.cos(0.65) * 0.55, 0.65); mouth.castShadow = false;
    K.box(7.4, 0.8, 1.2, 'woodDark', nx + Math.sin(0.65) * 0.3, ny + 4.4, nzz - 1.4 + Math.cos(0.65) * 0.3, 0.65);
    K.sign('Old Mine', nx + Math.sin(0.65) * 0.9, ny + 5.4, nzz - 1.4 + Math.cos(0.65) * 0.9, 0.65, 2.6);
    for (let k = 0; k < 6; k++) { const t = k / 5; K.box(0.3, 0.12, 1.6, 'woodDark', nx + 2 + t * 6 * Math.sin(0.65), ny + 0.02, nzz + 1 + t * 6 * Math.cos(0.65), 0.65 + Math.PI / 2, { solid: false }); }
    K.door({ id: 'mineDoor', to: 'mine', area: 'mine', x: nx + Math.sin(0.65) * 1.2, y: ny, z: nzz - 1.4 + Math.cos(0.65) * 1.2, ry: 0.65, label: 'Old Mine', cost: 200 });
    K.npc({ id: 'ore', name: 'Foreman Ore', x: nx + 4, z: nzz + 3.5, yaw: 0.65 + Math.PI, look: { paint: 0x8a6a4a, trim: 0xe8c030, head: 'box', face: 'gold', hat: 'helmet', wide: 1.2 } });
    for (let k = 0; k < 3; k++) K.crate(nx + 6 + k * 1.2, ny, nzz + 6 - k * 0.5, 5, 0.3 * k);

    // ---------- townsfolk and the fun stuff ----------
    K.npc({ id: 'rivet', name: 'Captain Rivet', x: 4, z: 121.5, yaw: Math.PI, look: { paint: 0x2e4a6e, trim: 0xe8e0c8, head: 'thruster', face: 'sky', hat: 'cap' } });
    K.npc({ id: 'salt', name: 'Old Salt', x: -1.9, z: 110, y: 1.5, yaw: -Math.PI / 2, sit: true, look: { paint: 0x8a9aa0, trim: 0xd8d0b8, head: 'dome', face: 'white', hat: 'cap' } });
    K.npc({ id: 'pip', name: 'Pip', x: 6, z: 12, yaw: -2.4, look: { paint: 0xe8c040, trim: 0xf0f0f0, head: 'dome', face: 'pink', s: 0.7 } });
    K.npc({ id: 'dabble', name: 'Dabble', x: -12, z: 2, yaw: 1.2, shop: 'paint', look: { paint: 0xc060a0, trim: 0x40c0c0, head: 'box', face: 'rose', hat: 'beanie' } });
    K.npc({ id: 'rusk', name: 'Rusk', x: -3, z: -9.5, yaw: 0.3, shop: 'scrap', look: { paint: 0x7a6a58, trim: 0xc89040, head: 'box', face: 'amber', hat: 'goggles', wide: 1.1 } });
    K.box(0.9, 0.9, 0.9, 'crate', -1.3, ground(-1.3, -10.6), -10.6, 0.3); K.box(0.7, 0.7, 0.7, 'crate', -1.2, ground(-1.3, -10.6) + 0.9, -10.5, 0.9); K.cylinder(0.45, 0.12, 'iron', -4.6, ground(-4.6, -10.4), -10.4);
    K.npc({ id: 'zip', name: 'Coach Zip', x: 48, z: 58, yaw: -0.8, look: { paint: 0xe04a3a, trim: 0xffffff, head: 'thruster', face: 'lime', hat: 'goggles' } });
    // the Face Machine: prints a new display face for each face chip you find
    const fmx = 11, fmz = -6; K.box(1.8, 2.6, 1.4, 'red', fmx, 2.5, fmz, -0.6); K.box(2, 0.3, 1.6, 'brass', fmx, 5.1, fmz, -0.6);
    const scr = K.mesh(new THREE.PlaneGeometry(1.2, 0.75), new THREE.MeshStandardMaterial({ map: (() => { const t = new THREE.CanvasTexture(Bot.facePic('classic', 'happy')); t.encoding = THREE.sRGBEncoding; return t; })(), emissive: 0xffffff, emissiveIntensity: 0.9, emissiveMap: null, roughness: 0.2 }), fmx + Math.sin(-0.6) * 0.71, 4.4, fmz + Math.cos(-0.6) * 0.71, -0.6); scr.material.emissiveMap = scr.material.map; scr.castShadow = false;
    K.sign('Face Machine', fmx + Math.sin(-0.6) * 0.75, 5.6, fmz + Math.cos(-0.6) * 0.75, -0.6, 2.0, { bg: '#5a1e1a' });
    K.spot('faceMachine', fmx + Math.sin(-0.6) * 1.6, 2.5, fmz + Math.cos(-0.6) * 1.6);
    // Pip's ball, up on the tall house's roof
    K.item({ id: 'ball', kind: 'ball', quest: 'pip', x: -33, y: ground(-33, -4) - 0.3 + 11.2 + 0.4, z: -4 });
    // the bay rings: a course out over the water from the beach (Coach Zip)
    const bay = [[52, 4, 64], [60, 5, 72], [70, 6, 76], [80, 5, 74], [88, 4, 66], [92, 6, 56], [90, 8, 46], [82, 7, 40], [74, 5, 44], [66, 4, 52]];
    K.ringsAt('bay', bay, { time: 50, quest: 'zip' });
    // wooden pilings between the rings to land on and jump from (the bay is too wide to cross in one hover)
    for (let i = 0; i < bay.length; i++) {
      const A = bay[i], B = bay[i + 1] || [54, 4, 57], mx = (A[0] + B[0]) / 2, mz = (A[2] + B[2]) / 2, g = ground(mx, mz); if (g > 0.3) continue;
      const top = Math.max(1.2, Math.min(A[1], B[1]) - 1.7); K.cylinder(0.9, top - g, 'woodDark', mx, g, mz, { seg: 14 }); K.cylinder(1.25, 0.25, 'planks', mx, top, mz, { seg: 18 });
    }
    // the islet off the east beach: a rock and a chip
    K.rockAt(138, 40, 1.6, 1.4); K.chip('blocky', 134, 2.6, 36);
    // a chip on the tall west house's roof terrace, and one on the cliff above the mine
    K.chip('cat', 34, ground(34, -2) - 0.3 + 11.2 + 1.0, -2);

    // ---------- fuel drops ----------
    K.circle(fx, 0, fz, 11, 22, true);
    K.trail([[0, 18], [0, 80]], 1.8); K.trail([[0, 82], [0, 117]].map(p => [p[0], 2.4, p[1]]), 1.8, 0, false);
    K.trail([[-12, 6], [-50, 8], [-64, 8]], 1.8); K.trail([[12, 3], [44, 2], [56, 2]], 1.8);
    K.trail([[-4, -14], [-4, -30]], 1.6); K.trail([[-4, -32, 3.6], [-4, -52, 16.4]].map(p => [p[0], p[2] + 0.1 + 0.9, p[1]]), 1.4, 0, false);
    K.trail([[-24, -58], [30, -58]], 2.0); K.trail([[2, -58], [2, -64]], 1.5);
    K.circle(mx, 0, mz, 9, 18, true); K.circle(mx, 0, mz, 15, 20, true);
    K.trail([[30, -24], [44, -36]], 1.6);
    for (const t of tops) for (const [x, y, z] of t[5]) K.drop(x, y, z);
    K.trail([[-60, 60], [-30, 92], [0, 98], [30, 92], [60, 60], [86, 30]], 2.2); K.trail([[-86, 30], [-96, 0], [-90, -30]], 2.2);
    K.trail([[100, 30], [110, 32], [120, 34]].map(p => [p[0], 3.0, p[2] ?? p[1]]), 2.2, 0, false);
    // stepping posts out to the islet
    for (const x of [106, 114, 122, 130]) { const z = 30 + (x - 100) * 0.2, g = ground(x, z); if (g < 0.3) { K.cylinder(0.9, 1.4 - g, 'woodDark', x, g, z, { seg: 14 }); K.cylinder(1.25, 0.25, 'planks', x, 1.4, z, { seg: 18 }); } }
    K.circle(gx, 0, gz + 9, 4, 10, true); K.circle(0, 0, 126, 6, 12, true);
    // crates round town: dash into them for 5 drops each
    for (const [x, z] of [[-14, 14], [15, -16], [-30, 30], [30, 34], [6, 60], [-6, 76], [3, 104], [-3, 104], [52, -8], [-48, 0], [-20, -48], [24, -60]]) K.crate(x, ground(x, z), z, 5, K.rand());
    return { spawn: [0, 1.6, 120, Math.PI], ...interiors(K, q) };
  }

  function clockFace() {
    const S = 512, c = Tex.canvas(S), x = c.getContext('2d'); x.fillStyle = '#f2e8d0'; x.fillRect(0, 0, S, S);
    Paint.dabs(c, 300, ['200,180,140', '255,250,236'], 5, [4, 16], [0.05, 0.12]);
    x.strokeStyle = '#3a3026'; x.lineWidth = 10; x.beginPath(); x.arc(S / 2, S / 2, S / 2 - 14, 0, 6.28); x.stroke();
    x.fillStyle = '#3a3026'; x.font = '600 54px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const R = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.28 - Math.PI / 2; x.fillText(R[k], S / 2 + Math.cos(a) * 190, S / 2 + Math.sin(a) * 190); }
    for (let k = 0; k < 60; k++) { const a = k / 60 * 6.28; x.lineWidth = k % 5 ? 2 : 5; x.beginPath(); x.moveTo(S / 2 + Math.cos(a) * 232, S / 2 + Math.sin(a) * 232); x.lineTo(S / 2 + Math.cos(a) * 220, S / 2 + Math.sin(a) * 220); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }

  // ---------- the places you go in ----------
  function interiors(K, q) {
    // ===== the windmill: four wooden floors round a turning shaft; grain sacks to carry down to the hopper =====
    K.zone('mill', [1000, 0, 0], { sun: 0.6, sunCol: 0xffe0b0, hemi: [0xffe6c0, 0x5a4026, 0.55], fog: [0x2a2018, 30, 90], music: 'mill', bg: 0x2a2018, bounds: 14 });
    const R = 10;
    for (let k = 0; k < 24; k++) { const a = k / 24 * 6.28; K.box(2.9, 22, 0.8, 'plaster', Math.cos(a) * R, 0, Math.sin(a) * R, -a + Math.PI / 2, { noCam: false }); }
    K.cylinder(R, 0.3, 'planks', 0, -0.3, 0, { seg: 32 });
    // floors at 5.5, 11, 16.5: rings with a gap so you can drop down
    for (const [y, gap] of [[5.5, 0], [11, 2.2], [16.5, 4.4]]) for (let k = 0; k < 12; k++) { if ((k + Math.round(gap)) % 12 === 0 || (k + Math.round(gap)) % 12 === 1) continue; const a = k / 12 * 6.28 + gap * 0.3; K.box(4.4, 0.3, 3, 'planks', Math.cos(a) * 5.6, y, Math.sin(a) * 5.6, -a + Math.PI / 2); }
    // spiral stair round the wall
    for (let i = 0; i < 55; i++) { const a = i * 0.2, y = i * 0.3; K.box(2.2, 0.25, 1.1, 'woodPale', Math.cos(a) * 8.6, y, Math.sin(a) * 8.6, -a); }
    // the shaft and its gears
    K.cylinder(0.7, 22, 'woodDark', 0, 0, 0);
    const gears = [];
    for (const y of [4, 10, 15.5]) { const g = new THREE.Group(); g.position.set(1000, y, 0); K.grp().add(g); const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.4, 24), K.mat('woodDark')); g.add(disc); for (let k = 0; k < 16; k++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.6), K.mat('wood')); t.position.set(Math.cos(k / 16 * 6.28) * 2.4, 0, Math.sin(k / 16 * 6.28) * 2.4); t.rotation.y = -k / 16 * 6.28; g.add(t); } gears.push(g); }
    K.anim((t, dt) => gears.forEach((g, i) => g.rotation.y += dt * (i % 2 ? -0.6 : 0.6)));
    // millstones and the hopper (a wooden funnel) on the ground floor
    K.cylinder(2.4, 0.6, 'stones', 3.6, 0, -3, { seg: 28 });
    const hop = K.mesh(new THREE.CylinderGeometry(1.5, 0.5, 1.6, 4, 1, true), K.mat('planks'), -3.8, 2.2, 2.6, Math.PI / 4); hop.material.side = THREE.DoubleSide; K.box(0.5, 1.4, 0.5, 'woodDark', -3.8, 0, 2.6);
    K.spot('hopper', -3.8, 0, 2.6, { r: 2.6, label: 'Hopper' });
    K.spot('millCore', 3.6, 1.6, -3);
    for (const [x, y, z] of [[-5.1, 5.8, -3.4], [5.4, 5.8, 2.5], [-4.3, 11.3, 3.8], [3.4, 11.3, -5.1], [0, 16.8, -5.6], [-5.4, 16.8, 0.9]]) K.item({ kind: 'sack', quest: 'mill', x, y, z });
    // rafters with drops up high
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; K.box(18, 0.3, 0.4, 'woodDark', 0, 20, 0, a); }
    K.circle(0, 21, 0, 6, 12); K.circle(0, 6.7, 0, 6.4, 10); K.circle(0, 12.2, 0, 6.4, 10);
    K.door({ id: 'millOut', to: 'out', x: 0, y: 0, z: R - 1.2, ry: Math.PI, label: 'Outside', exit: [-74, null, 15.5, 0] });
    K.npc({ id: 'gristIn', name: 'Miller Grist', x: -1, z: 6, yaw: Math.PI, look: { paint: 0xd8c8a0, trim: 0xf6f0e0, hat: 'straw', head: 'box', face: 'amber', wide: 1.15 } });
    K.light(0xffd8a0, 2.2, 40, 0, 9, 0); K.light(0xffd8a0, 1.6, 30, 0, 19, 0);

    // ===== the clock tower: climb the turning hands, pistons and pendulum to the bell =====
    K.zone('clock', [1400, 0, 0], { sun: 0.5, sunCol: 0xffe8c8, hemi: [0xd8d0c0, 0x40382c, 0.6], fog: [0x1e1a16, 40, 110], music: 'clock', bg: 0x1e1a16, bounds: 9 });
    const S = 16;
    for (const [x, z, w, d] of [[0, -S / 2, S, 1], [0, S / 2, S, 1], [-S / 2, 0, 1, S], [S / 2, 0, 1, S]]) K.box(w, 62, d, 'bricks', x, -1, z, 0, { tile: 2.5 });
    K.box(S, 0.4, S, 'stones', 0, -0.4, 0);
    // every jump here needs a real move (double jump, a ledge grab or a climb), and there's always room to stand up
    // section 1: ledges up the walls
    const led = [[-5.5, 2.2, 4.5], [-5.5, 4.6, 0], [-5.5, 7, -4.5], [-1, 9.4, -5.5], [6, 11.4, -2.5]];
    for (const [x, y, z] of led) K.box(2.4, 0.4, 2.4, 'brass', x, y, z);
    // a turning minute hand to ride across to the north walkway
    const hand1 = K.box(9, 0.35, 1.2, 'iron', 0, 13.2, 0); const hp1 = hand1.userData.phys; K.cylinder(0.6, 13.2, 'brass', 0, 0, 0);
    hp1.move = (t, b) => { b.r = t * 0.45; hand1.rotation.y = b.r; };
    K.box(S - 1, 0.5, 2.5, 'planks', 0, 14, -6.25); // walkway A (north wall, clear of the hand)
    K.drop(0, 15.6, -6.2); K.trail(led.map(([x, y, z]) => [x, y + 1.3, z]), 1.6, 0, false);
    // section 2: pistons that rise and fall, then a swinging pendulum
    const pist = [[-5.5, 15.5, -2, 0], [-5.5, 18, 2.5, 1.3], [-1, 20.5, 5.5, 2.6], [3.5, 23, 5.5, 3.9]];
    for (const [x, y, z, ph] of pist) { const p = K.box(2.2, 0.5, 2.2, 'brass', x, y, z); const b = p.userData.phys, by = b.y; b.move = (t, bb) => { bb.y = by + (Math.sin(t * 1.4 + ph) * 0.5 + 0.5) * 2.4; p.position.y = bb.y; }; K.box(0.5, 0.5, 0.5, 'iron', x, y - 0.5, z, 0, { solid: false }); }
    const pend = K.box(2.6, 0.4, 2.6, 'iron', 0, 25, 1.5); const pb = pend.userData.phys; const rodM = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 8, 8), K.mat('brass')); K.grp().add(rodM);
    pb.move = (t, b) => { const a = Math.sin(t * 1.1) * 0.7; b.x = 1400 + Math.sin(a) * 8; b.y = 33 - Math.cos(a) * 8; b.z = 1.5; pend.position.set(b.x, b.y, b.z); rodM.position.set((b.x + 1400) / 2, (b.y + 33) / 2, 1.5); rodM.rotation.z = -a; };
    K.box(S - 1, 0.5, 3, 'planks', 0, 28.5, -6); // walkway B (north wall): jump to it off the pendulum
    for (const [x, y, z] of pist) K.drop(x, y + 2, z); K.drop(0, 30.1, -6);
    // section 3: two hour hands turning opposite ways, then the bell
    const hA = K.box(10, 0.35, 1.2, 'iron', 0, 31.6, -1), hB = K.box(10, 0.35, 1.2, 'iron', 0, 36.2, -1);
    for (const [h, w] of [[hA, 0.5], [hB, -0.6]]) { const b = h.userData.phys; b.move = (t, bb) => { bb.r = t * w; h.rotation.y = bb.r; }; }
    K.cylinder(0.6, 37.6, 'brass', 0, 0, -1, { solid: false });
    const top = [[5.5, 38.7, -5.5], [2, 40.7, -6], [-2, 42.7, -6], [-5.5, 44.7, -4]];
    for (const [x, y, z] of top) K.box(2.4, 0.4, 2.4, 'brass', x, y, z);
    K.box(7, 0.5, 7, 'planks', -3.5, 46, 3.5); // the bell floor
    const bell = K.mesh(Bot.lathe([[0, 2.6], [0.6, 2.55], [1.1, 2.2], [1.3, 1.2], [1.6, 0.4], [2.0, 0], [1.9, -0.05], [0, 0.2]], 32), K.mat('brass'), -3.5, 50.5, 3.5); bell.castShadow = true;
    K.box(5, 0.4, 0.4, 'woodDark', -3.5, 53.2, 3.5);
    K.spot('clockCore', -3.5, 47.6, 2);
    K.trail(top.map(([x, y, z]) => [x, y + 1.3, z]), 1.4, 0, false);
    // a big lit dial on the north wall
    const dial2 = K.mesh(new THREE.CircleGeometry(5, 48), new THREE.MeshStandardMaterial({ map: clockFace(), emissive: 0xffe8c0, emissiveMap: clockFace(), emissiveIntensity: 0.6, transparent: true, opacity: 0.9 }), 0, 21.5, -7.45); dial2.castShadow = false;
    K.door({ id: 'clockOut', to: 'out', x: 0, y: 0, z: S / 2 - 1.2, ry: Math.PI, label: 'Outside', exit: [2, null, -62, 0] });
    K.npc({ id: 'tockIn', name: 'Old Tock', x: 3, z: 5, yaw: Math.PI, look: { paint: 0x5a6a8a, trim: 0xd8c890, head: 'tall', face: 'white', legs: 1.2 } });
    K.light(0xffe0b0, 2.2, 40, 0, 8, 0); K.light(0xffe0b0, 2, 40, 0, 26, 0); K.light(0xffd090, 2.4, 40, 0, 44, 0);

    // ===== the greenhouse: water the wilted plants (the can holds three pours; refill at the pump) =====
    K.zone('green', [1800, 0, 0], { sun: 1.8, sunCol: 0xfff4dc, hemi: [0xdaf0d0, 0x4a5a30, 0.9], fog: [0xcfe6d0, 40, 120], music: 'green', bg: 0xcfe6d0, bounds: 16, glassRoof: true });
    const GW2 = 34, GD = 20;
    K.box(GW2, 0.4, GD, 'stones', 0, -0.4, 0);
    for (const [x, z, w, d] of [[0, -GD / 2, GW2, 0.3], [0, GD / 2, GW2, 0.3], [-GW2 / 2, 0, 0.3, GD], [GW2 / 2, 0, 0.3, GD]]) K.box(w, 10, d, K.mat('glass'), x, 0, z, 0, { shadow: false });
    for (let k = -8; k <= 8; k++) { K.box(0.18, 10, 0.18, 'green', k * 2, 0, -GD / 2 + 0.2, 0, { solid: false }); K.box(0.18, 10, 0.18, 'green', k * 2, 0, GD / 2 - 0.2, 0, { solid: false }); }
    for (const s of [-1, 1]) { const r = K.mesh(new THREE.BoxGeometry(GW2, 0.1, GD * 0.6), K.mat('glass'), 0, 11.5, s * GD * 0.25); r.rotation.x = s * 0.45; r.castShadow = false; }
    // beds and shelves
    for (const z of [-5, 5]) { K.box(22, 0.8, 3, 'woodPale', 0, 0, z); K.box(21.6, 0.1, 2.6, 'soil', 0, 0.8, z, 0, { solid: false }); }
    K.box(10, 0.3, 2, 'woodPale', -10, 3, -8.6); K.box(10, 0.3, 2, 'woodPale', 10, 3, 8.6); K.box(6, 0.3, 2, 'woodPale', 10, 6, -8.6);
    for (const [x, z] of [[-14.5, -8.6], [-5.5, -8.6], [5.5, 8.6], [14.5, 8.6], [7.5, -8.6], [12.5, -8.6]]) K.box(0.2, z < 0 && x > 0 ? 6 : 3, 0.2, 'woodDark', x, 0, z, 0, { solid: false });
    // hanging baskets on chains (stand-on platforms high up)
    for (const [x, z, y] of [[-4, 0, 6.2], [4, 0, 7.4]]) { K.cylinder(0.9, 0.5, 'woodPale', x, y, z); const ch2 = K.mesh(new THREE.CylinderGeometry(0.03, 0.03, 11 - y, 4), K.mat('iron'), x, (y + 11) / 2, z); ch2.castShadow = false; }
    const plantSpots = [[-8, 0.9, -5], [0, 0.9, -5], [8, 0.9, -5], [-4, 0.9, 5], [6, 0.9, 5], [-12, 3.3, -8.6], [12, 3.3, 8.6], [10, 6.3, -8.6], [-4, 6.7, 0], [4, 7.9, 0]];
    [plantSpots[0], plantSpots[2], plantSpots[3], plantSpots[4], plantSpots[5], plantSpots[6], plantSpots[7], plantSpots[9]].forEach(([x, y, z], i) => K.W.plants.push({ i, x: x + 1800, y, z, zone: 'green' }));
    K.item({ kind: 'can', quest: 'green', x: -14, y: 0.95, z: 0 }); K.box(2.4, 0.9, 1.2, 'woodPale', -14, 0, 0);
    // the pump: cast iron with a handle and a stone trough
    K.box(2.6, 0.7, 1.2, 'stones', 14.5, 0, 0); K.cylinder(0.25, 2.2, 'green', 14.5, 0.7, -0.3); const spout = K.mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.8, 8), K.mat('green'), 14.5, 2.4, 0.1); spout.rotation.x = Math.PI / 2;
    K.spot('pump', 14.5, 0, 0, { r: 2.4, label: 'Pump' });
    K.spot('greenCore', 0, 1.8, 0);
    K.circle(0, 1.5, 0, 9, 18); K.trail([[-14, 4.3, -8.6], [-6, 4.3, -8.6]], 1.6, 0, false); K.trail([[8, 7.3, -8.6], [12, 7.3, -8.6]], 1.6, 0, false);
    K.door({ id: 'greenOut', to: 'out', x: 0, y: 0, z: GD / 2 - 1.2, ry: Math.PI, label: 'Outside', exit: [62, null, 10, 0] });
    K.npc({ id: 'fernIn', name: 'Fern', x: -12, z: 3, yaw: 2.2, look: { paint: 0x6aa86a, trim: 0xf0e8c8, head: 'dome', face: 'mint', hat: 'straw' } });

    // ===== the old mine: dark tunnels; find the three lost mine bots and lead them back to the lift =====
    K.zone('mine', [2200, 0, 0], { sun: 0, hemi: [0x5a6070, 0x201810, 0.28], fog: [0x050506, 10, 46], music: 'mine', bg: 0x050506, dark: true, bounds: 60 });
    const T = (x0, z0, x1, z1, y = 0, h = 5) => { // a tunnel along x or z, 4.4 wide
      const w = 4.4, horiz = Math.abs(x1 - x0) > Math.abs(z1 - z0), len = horiz ? Math.abs(x1 - x0) : Math.abs(z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      K.box(horiz ? len : w, 0.4, horiz ? w : len, 'mine', cx, y - 0.4, cz);
      K.box(horiz ? len : 0.8, h, horiz ? 0.8 : len, 'mine', horiz ? cx : cx - w / 2 - 0.4, y, horiz ? cz - w / 2 - 0.4 : cz, 0, { tile: 3 });
      K.box(horiz ? len : 0.8, h, horiz ? 0.8 : len, 'mine', horiz ? cx : cx + w / 2 + 0.4, y, horiz ? cz + w / 2 + 0.4 : cz, 0, { tile: 3 });
      K.box(horiz ? len : w + 1.6, 0.6, horiz ? w + 1.6 : len, 'mine', cx, y + h, cz, 0, { noCam: true });
      for (let k = 0; k <= len; k += 6) { const px = horiz ? Math.min(x0, x1) + k : cx, pz = horiz ? cz : Math.min(z0, z1) + k; for (const s of [-1, 1]) K.box(0.3, h, 0.3, 'woodDark', horiz ? px : px + s * 2.05, y, horiz ? pz + s * 2.05 : pz, 0, { solid: false }); K.box(horiz ? 0.3 : 4.4, 0.3, horiz ? 4.4 : 0.3, 'woodDark', px, y + h - 0.3, pz, 0, { solid: false }); }
    };
    // the hub cave with the lift
    K.box(18, 0.4, 18, 'mine', 0, -0.4, 0); K.box(18, 0.6, 18, 'mine', 0, 6, 0, 0, { noCam: true });
    for (const [x, z, w, d] of [[-9.4, -6, 0.8, 6], [-9.4, 6, 0.8, 6], [9.4, -6, 0.8, 6], [9.4, 6, 0.8, 6], [-6, -9.4, 6, 0.8], [6, -9.4, 6, 0.8], [0, 9.4, 18, 0.8]]) K.box(w, 6, d, 'mine', x, 0, z, 0, { tile: 3 });
    K.box(3, 4, 0.8, 'mine', 0, 2, -9.4); K.box(0.8, 4, 3, 'mine', -9.4, 2, 0); K.box(0.8, 4, 3, 'mine', 9.4, 2, 0);
    // lift cage
    K.box(4, 0.3, 4, 'iron', 5, 0, 5); for (const [x, z] of [[3.1, 3.1], [6.9, 3.1], [3.1, 6.9], [6.9, 6.9]]) K.box(0.15, 5.6, 0.15, 'iron', x, 0, z, 0, { solid: false }); K.box(4, 0.2, 4, 'iron', 5, 5.6, 5, 0, { solid: false });
    K.spot('lift', 5, 0, 5, { r: 3.2, label: 'Lift' }); K.spot('mineCore', -4, 1.6, 4);
    // north tunnel: a crate wall, then a pit with planks across
    T(0, -9, 0, -24); K.box(4.4, 0.4, 14, 'mine', 0, -8.4, -31); T(0, -38, 0, -52);
    for (const s of [-1, 1]) K.box(0.8, 13, 14, 'mine', s * 2.6, -8.4, -31); K.box(5.2, 0.6, 14, 'mine', 0, 5, -31, 0, { noCam: true });
    for (const [z, y] of [[-26.5, -0.4], [-29.5, 0.4], [-32.5, -0.2], [-35.5, 0.2]]) K.box(1.6, 0.3, 1.6, 'woodPale', (z % 2 ? 0.8 : -0.8), y, z);
    for (let k = 0; k < 3; k++) for (let j = 0; j < 4; j++) K.crate(-1.65 + j * 1.1, k * 1.1, -18, 2);
    // east tunnel: up a ramp to a high ledge
    T(9, 0, 24, 0); K.ramp(4.4, 8, 0, 3, 'mine', 28, 0, 0, Math.PI / 2); T(32, 0, 50, 0, 3, 8); K.box(0.8, 2.4, 5.2, 'mine', 32, 8.6, 0, 0, { noCam: true }); for (const s of [-1, 1]) K.box(8, 8, 0.8, 'mine', 28, 0, s * 2.6); K.box(8, 0.6, 5.2, 'mine', 28, 8, 0, 0, { noCam: true });
    K.box(3, 3.2, 4.4, 'mine', 44, 3, 0); K.box(3, 1.2, 4.4, 'mine', 47.5, 6.2, 0);
    // west tunnel: two crate walls, then a side room
    T(-9, 0, -30, 0); for (const xx of [-16, -24]) for (let k = 0; k < 3; k++) for (let j = 0; j < 4; j++) K.crate(xx, k * 1.1, -1.65 + j * 1.1, 2);
    T(-32, -2, -32, -20); K.box(10, 0.4, 10, 'mine', -32, -0.4, -26); for (const [x, z, w, d] of [[-37.4, -26, 0.8, 10], [-26.6, -26, 0.8, 10], [-32, -31.4, 10, 0.8]]) K.box(w, 5, d, 'mine', x, 0, z); K.box(10, 0.6, 10, 'mine', -32, 5, -26, 0, { noCam: true });
    K.box(0.8, 5, 6, 'mine', -30.6, 0, -2.6 + 0); // corner fill
    for (const [x, z, y] of [[0, -50, 0], [48, 0, 7.4], [-34, -28, 0]]) K.npc({ id: 'lost' + (K.W.npcs.filter(n => n.lost).length + 1), name: 'Lost mine bot', lost: true, x, z, y, yaw: Math.PI, look: { paint: 0x8a7a5a, trim: 0xe8c030, head: 'dome', face: 'sky', hat: 'helmet', s: 0.62 } });
    for (const [x, y, z] of [[0, 4, -48], [-2, 3.5, 0], [24, 3.5, 0], [-12, 3.5, 0], [-32, 3.5, -22], [0, 3.5, -14], [40, 6.5, 0]]) K.light(0xffb860, 3, 18, x, y, z);
    K.trail([[0, 1, -10], [0, 1, -16]], 1.5, 0, false); K.trail([[0, 1, -38], [0, 1, -46]], 1.5, 0, false); K.trail([[10, 1, 0], [23, 1, 0]], 1.6, 0, false); K.trail([[33, 4, 0], [42, 4, 0]], 1.6, 0, false); K.trail([[-10, 1, 0], [-14, 1, 0], [-18, 1, 0], [-22, 1, 0], [-28, 1, 0]], 1.6, 0, false); K.trail([[-32, 1, -6], [-32, 1, -18]], 1.6, 0, false);
    for (const [z, y] of [[-26.5, -0.4], [-29.5, 0.4], [-32.5, -0.2], [-35.5, 0.2]]) K.drop(z % 2 ? 0.8 : -0.8, y + 1.2, z);
    K.door({ id: 'mineOut', to: 'out', x: 0, y: 0, z: 8.2, ry: Math.PI, label: 'Outside', exit: [49, null, -34, 0.65] });
    K.npc({ id: 'oreIn', name: 'Foreman Ore', x: -3, z: 6, yaw: 2.6, look: { paint: 0x8a6a4a, trim: 0xe8c030, head: 'box', face: 'gold', hat: 'helmet', wide: 1.2 } });
    K.zone('out');
    return {};
  }

  // ---------- what the places, quests and people are ----------
  const AREAS = [
    { id: 'mill', name: 'Windmill', cost: 20, zone: 'mill', quest: { type: 'deliver', item: 'sack', count: 6, target: 'hopper' }, core: 'millCore', giver: 'gristIn', start: [0, 0.2, 7.4, Math.PI] },
    { id: 'clock', name: 'Clock Tower', cost: 60, zone: 'clock', quest: { type: 'reach' }, core: 'clockCore', giver: 'tockIn', start: [0, 0.2, 5.6, Math.PI] },
    { id: 'green', name: 'Greenhouse', cost: 120, zone: 'green', quest: { type: 'water', plants: 8, pours: 3 }, core: 'greenCore', giver: 'fernIn', start: [0, 0.2, 7.4, Math.PI] },
    { id: 'mine', name: 'Old Mine', cost: 200, zone: 'mine', quest: { type: 'escort', count: 3, target: 'lift' }, core: 'mineCore', giver: 'oreIn', start: [0, 0.2, 6, Math.PI] }
  ];
  const SIDE = [
    { id: 'pip', type: 'fetch', item: 'ball', giver: 'pip', reward: { chip: 'pink' } },
    { id: 'zip', type: 'race', rings: 'bay', giver: 'zip', reward: { chip: 'star', drops: 30 } }
  ];
  // what people say; S = this world's save, A(id) = an area's state
  function talk(id, G) {
    const A = G.area, n = G.coresHere();
    switch (id) {
      case 'rivet': return n >= 4 ? ['All four Fuel Cores are in! Come aboard and press Upgrade.'] : G.S.intro ? [`Fuel Cores loaded: ${n} of 4. Each place in town has one.`, 'Pick up fuel drops to open the places. The price is on each door.'] : ['Welcome to Pebblecove! Our ship ran dry right as we landed.', 'Gather the little fuel drops you see everywhere. Spend them to open the Windmill, the Clock Tower, the Greenhouse and the Old Mine.', 'Each one has a job to do and a big Fuel Core at the end. Bring me all four and I can upgrade us.', 'Tap Jump twice to fire your head thruster, and hold it in the air to hover. Dash smashes crates.'];
      case 'salt': return ['Mm. Fish don\'t bite for robots.', 'Somebody dropped a face chip down under this pier once. On the little ledge by the posts.'];
      case 'grist': return A('mill').open ? ['The sacks are inside, go on!'] : ['The wind blew my grain sacks all over the mill loft.', 'Open the Windmill door and I\'ll show you.'];
      case 'gristIn': return A('mill').done ? ['Fresh flour again, thanks to you!'] : ['Six sacks are up on the floors. Carry them down one at a time and drop them in the hopper.', 'You can\'t hover or dash with a sack in your arms. Jumping\'s fine.'];
      case 'tock': return A('clock').open ? ['Up you go. Mind the hands, they never stop.'] : ['The tower\'s bell has a Fuel Core stuck in it.', 'Climb up there if you dare. The door costs 60 fuel.'];
      case 'tockIn': return A('clock').done ? ['Ding dong! Ha. Well climbed.'] : ['Ride the turning hands, hop the pistons, then jump off the pendulum to the high walkway.', 'Every jump in here needs a double jump or a ledge grab. Catch an edge, then press Jump to pull up.'];
      case 'fern': return A('green').open ? ['My poor plants are waiting.'] : ['My greenhouse plants are all wilted. Open the door for 120 fuel and help me?'];
      case 'fernIn': return A('green').done ? ['Look at them bloom! Thank you!'] : ['Take the watering can from the bench. It holds three pours.', 'Fill it again at the pump. Some plants are up on the shelves and baskets.'];
      case 'ore': return A('mine').open ? ['Three of my lads are still down there.'] : ['My mine bots got lost in the old tunnels.', 'Open the mine for 200 fuel. It\'s dark down there, so your face screen will light the way.'];
      case 'oreIn': return A('mine').done ? ['Everyone\'s home. You\'re a hero.'] : ['Find my three lost bots. Walk up to one and it\'ll follow you.', 'Bring them back here to the lift. Dash through any crates in the way.'];
      case 'pip': return G.side('pip') === 'done' ? ['Thanks for my ball!'] : G.holding('ball') ? ['My ball! You found it!'] : ['I kicked my ball way too high. It landed on the roof of the tallest house.', 'Can you get it for me? I\'ll give you something shiny.'];
      case 'zip': return G.side('zip') === 'done' ? ['Fastest thruster on the island!'] : ['Fancy a flight? Ten rings over the bay in 50 seconds.', 'Hop along the wooden posts between the rings: jump, hover and dash. Talk to me again to start.'];
      case 'dabble': return ['Fresh paint for your body! Pick a colour, it costs a few fuel drops.'];
      case 'lost1': case 'lost2': case 'lost3': return ['Beep! You found me! I\'ll follow you.'];
    }
    return ['...'];
  }
  return { id: 'cove', name: 'Pebblecove', build, AREAS, SIDE, talk, next: 'frost', upgrade: { name: 'Thruster Mk II', text: 'New ability: Rocket Boost! Tap Boost (R) to blast high into the sky, once per jump. Your hover lasts longer too.' }, faces: ['amber', 'mint', 'pink', 'blocky', 'star', 'cat'] };
})();
