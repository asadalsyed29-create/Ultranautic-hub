// World 2: Frostpeak, a snowy mountain valley at dusk, with a frozen lake, a log village, an ice rink hall, an
// observatory up on the west hill, a soup lodge, and the Windshaft: a cave with warm updrafts up to the top of the
// mountain. Your ship lands on the stone pad in the south. Four Fuel Cores = the Mk III upgrade (a third jump).
window.Worlds = window.Worlds || {};
Worlds.frost = (() => {
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const nz = Tex.makeNoise(29, 64), fb = (x, z) => nz(x, z) * 0.6 + nz(x * 2.1, z * 2.1) * 0.3 + nz(x * 4.3, z * 4.3) * 0.1;
  const LAKE = [0, -6, 26];
  function ground(x, z) {
    const r = Math.hypot(x, z), a = Math.atan2(z, x);
    let h = 3 + (fb(x * 0.025 + 3, z * 0.025 + 3) - 0.5) * 3;
    const rim = 92 + 12 * Math.sin(a * 4 + 1) + 6 * Math.sin(a * 9); h += sm(rim - 20, rim + 30, r) * (40 + 25 * fb(x * 0.01, z * 0.01));
    h += 70 * Math.exp(-((x - 6) ** 2 + (z + 135) ** 2) / (2 * 30 ** 2));
    h += 9 * Math.exp(-((x + 62) ** 2 + (z + 20) ** 2) / (2 * 14 ** 2)); // observatory hill
    const lk = Math.hypot(x - LAKE[0], z - LAKE[1]); h = h + (1.6 - h) * sm(LAKE[2] + 6, LAKE[2] - 2, lk);
    const vf = sm(44, 30, Math.hypot(x - 8, z - 30)); h = h + (3 - h) * vf * 0.85; // the village flat
    return h;
  }
  function weights(x, z, y) {
    const e = 0.02, sl = Math.hypot(ground(x + e, z) - ground(x - e, z), ground(x, z + e) - ground(x, z - e)) / (2 * e);
    const rock = sm(0.7, 1.2, sl), path = sm(1.6, 0, pathD(x, z)) * (1 - rock); return [Math.max(0, 1 - rock - path), 0, rock, path];
  }
  const PATHS = [[[0, 70], [0, 40], [10, 26], [44, 8], [58, 2]], [[0, 40], [-30, 40]], [[10, 26], [-20, 14], [-48, -14]], [[0, 22], [8, -40], [10, -72]]];
  function pathD(x, z) { let d = 1e9; for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz))); d = Math.min(d, Math.hypot(x - ax - vx * t, z - az - vz * t) - 2); } return d; }

  // a log chalet with a steep snowy roof you can walk on (ridge along local z)
  function chalet(K, x, z, w, d, h, ry, o = {}) {
    const y0 = ground(x, z) - 0.3, c = Math.cos(ry), s = Math.sin(ry), L = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    K.box(w, h, d, 'logs', x, y0, z, ry, { tile: 2 });
    const rh = w * 0.42, g = new THREE.BufferGeometry(), hw = w / 2 + 0.5, hd = d / 2 + 0.5;
    const P = [[-hw, 0, -hd], [hw, 0, -hd], [0, rh, -hd], [-hw, 0, hd], [hw, 0, hd], [0, rh, hd]];
    const tri = [[0, 2, 5], [0, 5, 3], [1, 4, 5], [1, 5, 2], [0, 1, 2], [3, 5, 4]], pos = [], uv = [];
    for (const t of tri) for (const i of t) { pos.push(...P[i]); uv.push((P[i][2] + hd) / 2, (P[i][1] + Math.abs(P[i][0])) / 2); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    K.mesh(g, K.mat('snow'), x, y0 + h, z, ry);
    const eave = K.mesh(K.boxGeo(w + 1.2, 0.25, d + 1.2, 2), K.mat('woodDark'), x, y0 + h - 0.05, z, ry); eave.castShadow = true;
    const [X, Y, Zz] = K.P(x, y0 + h, z); Phys.add({ x: X, y: Y - 0.05, z: Zz, hx: hw, hy: 0.05, hz: hd, r: ry, zone: K.zoneId, top: (lx) => rh * (1 - Math.abs(lx) / hw), slip: 0 });
    const [dx, dz] = L(0, d / 2 + 0.03); K.mesh(K.boxGeo(1.2, 2.2, 0.1, 1), K.mat(o.door || 'red'), dx, y0 + 1.1 + 0.3, dz, ry).castShadow = false;
    for (const sx of [-1, 1]) { const [wx, wz] = L(sx * w * 0.3, d / 2 + 0.04); const wm = K.mesh(new THREE.PlaneGeometry(0.9, 1), new THREE.MeshStandardMaterial({ color: 0xffc070, emissive: 0xffa040, emissiveIntensity: 0.9 }), wx, y0 + 1.9, wz, ry); wm.castShadow = false; const [fx, fz] = L(sx * w * 0.3, d / 2 + 0.06); K.mesh(K.boxGeo(1.1, 0.12, 0.1, 1), K.mat('woodDark'), fx, y0 + 1.9, fz, ry).castShadow = false; }
    const [cx, cz] = L(w * 0.22, -d * 0.2); K.box(0.8, rh + 1.6, 0.8, 'bricksGrey', cx, y0 + h, cz, ry);
    return y0 + h;
  }

  function build(K, q) {
    const W = K.W; W.ground = ground; W.water = null; Phys.setGround(ground);
    K.zone('out', [0, 0, 0], { sun: 1.25, sunCol: 0xffc8a0, hemi: [0xa8b8e0, 0x6a6a80, 0.65], fog: [0xc8cce0, 90, 520], music: 'frost', bg: 0xc8cce0, sunDir: [-0.7, 0.45, -0.4] });
    K.terrain(420, q === 'low' ? 140 : 220, ground, weights, { tex: ['snow', 'snow', 'cliff', 'cobbles'] });
    K.sky({ top: '70,90,150', mid: '196,170,190', low: '236,200,180', sunCol: '255,190,140', sunU: 0.62, sunV: 0.44, clouds: 16, cloudY: 70, seed: 9, cloudTint: [255, 226, 214], cloudShade: [150, 150, 186] });
    // the frozen lake: slippery ice
    const ice = K.cylinder(LAKE[2], 0.4, 'ice', LAKE[0], 1.2, LAKE[1], { seg: 48 }); ice.userData.phys.slip = 1; Phys.remove(ice.userData.phys);
    const [lx, , lz] = K.P(LAKE[0], 0, LAKE[1]); W.iceAt = (x, z) => Math.hypot(x - lx, z - lz) < LAKE[2]; Phys.addCyl({ x: lx, z: lz, r: LAKE[2], y0: 0, y1: 1.6, zone: 'out', slip: 1 });
    // snowfall: soft flakes drifting round you
    const N = 1400, pos = new Float32Array(N * 3), r = Tex.rng(5); for (let i = 0; i < N; i++) { pos[i * 3] = (r() - 0.5) * 80; pos[i * 3 + 1] = r() * 40; pos[i * 3 + 2] = (r() - 0.5) * 80; }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const flake = Tex.glow('255,255,255'), snowP = new THREE.Points(fg, new THREE.PointsMaterial({ size: 0.22, map: flake, transparent: true, opacity: 0.9, depthWrite: false })); snowP.frustumCulled = false; K.grp().add(snowP);
    W.snowFollow = snowP; K.anim((t, dt) => { const a = fg.attributes.position; for (let i = 0; i < N; i++) { let y = a.getY(i) - dt * (1.2 + (i % 7) * 0.15); if (y < 0) y += 40; a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(t * 0.7 + i) * dt * 0.3); } a.needsUpdate = true; });
    // the landing pad
    K.cylinder(9, 0.6, 'bricksGrey', 0, ground(0, 76) - 0.4, 76, { seg: 40 }); K.spot('ship', 0, ground(0, 76) + 0.2, 73);
    // the village
    const CH = [[16, 36, 7, 8, 4, 0.2], [26, 22, 6, 7, 3.6, -0.6], [-14, 30, 6, 7, 4, 0.5], [-24, 48, 7, 6, 3.6, 0.9], [30, 44, 6, 6, 3.6, -0.3], [36, 10, 6, 7, 4, -1.2], [-2, 52, 6, 6, 3.6, 0], [20, 58, 6, 6, 4, -0.4]];
    const roofs = CH.map(([x, z, w, d, h, ry]) => [x, chalet(K, x, z, w, d, h, ry) + w * 0.42, z]);
    for (let k = 0; k < 110; k++) { const a = K.rand() * 6.28, rr = 30 + K.rand() * 75, x = Math.cos(a) * rr, z = Math.sin(a) * rr; if (pathD(x, z) > 3 && Math.hypot(x - LAKE[0], z - LAKE[1]) > LAKE[2] + 4 && !CH.some(c => Math.hypot(c[0] - x, c[1] - z) < 8) && Math.hypot(x, z - 76) > 14 && ground(x, z) < 16) K.pine(x, z, 6 + K.rand() * 6); }
    for (let k = 0; k < 18; k++) { const a = K.rand() * 6.28, rr = 40 + K.rand() * 50; K.rockAt(Math.cos(a) * rr, Math.sin(a) * rr, 1 + K.rand() * 2); }
    for (const [x, z] of [[6, 30], [-6, 40], [14, 14], [32, 30]]) K.lamp(x, z);

    // ---------- the places ----------
    // ice rink hall (east)
    const rx = 62, rz = 0, ry0 = ground(rx, rz) - 0.3;
    K.box(18, 7, 14, 'logs', rx, ry0, rz, -Math.PI / 2, { tile: 2 }); const rr0 = K.mesh(new THREE.CylinderGeometry(8, 8, 18.6, 24, 1, false, 0, Math.PI), K.mat('snow'), rx, ry0 + 7, rz); rr0.rotation.set(0, 0, Math.PI / 2); rr0.scale.set(1, 1, 0.45);
    K.sign('Ice Rink', rx - 7.2, ry0 + 5.6, rz, -Math.PI / 2, 3);
    K.door({ id: 'rinkDoor', to: 'rink', area: 'rink', x: rx - 7.1, y: ry0 + 0.3, z: rz, ry: -Math.PI / 2, label: 'Ice Rink', cost: 50 });
    K.npc({ id: 'glide', name: 'Glide', x: rx - 10, z: rz + 4, yaw: -Math.PI / 2, look: { paint: 0x4a8ad0, trim: 0xf0f0ff, head: 'dome', face: 'sky', hat: 'beanie' } });
    // observatory (west hill)
    const ox = -62, oz = -20, oy = ground(ox, oz) - 0.3;
    K.cylinder(7, 6, 'bricksGrey', ox, oy, oz, { seg: 32 });
    const dome = K.mesh(new THREE.SphereGeometry(7.2, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), K.mat('steel'), ox, oy + 6, oz); dome.castShadow = true;
    const slot = K.mesh(new THREE.BoxGeometry(1.4, 0.4, 7.4), K.mat('dark'), ox, oy + 12.2, oz - 2.5); slot.rotation.x = -0.5;
    const tube = K.mesh(new THREE.CylinderGeometry(0.5, 0.7, 6, 16), K.mat('brass'), ox, oy + 12.5, oz - 4.5); tube.rotation.x = -0.9;
    K.door({ id: 'obsDoor', to: 'obs', area: 'obs', x: ox + 6.4, y: oy + 0.3, z: oz + 2.4, ry: 1.2, label: 'Observatory', cost: 100 });
    K.npc({ id: 'vega', name: 'Vega', x: ox + 9, z: oz + 5, yaw: 1.2, look: { paint: 0x3a3a6a, trim: 0xd8c890, head: 'tall', face: 'violet', legs: 1.1 } });
    for (let i = 0; i < 26; i++) { const t = i / 25, x = -20 + (ox + 8 + 20) * t, z = 14 + (oz + 6 - 14) * t; K.drop(x, ground(x, z) + 1, z); }
    // soup lodge (south-west)
    const sx = -36, sz = 22; chalet(K, sx, sz, 12, 10, 5.5, 0.6, { door: 'green' });
    K.sign('Soup Lodge', sx + Math.sin(0.6) * 5.6, ground(sx, sz) + 4.5, sz + Math.cos(0.6) * 5.6, 0.6, 3);
    K.door({ id: 'lodgeDoor', to: 'lodge', area: 'lodge', x: sx + Math.sin(0.6) * 5.3, y: ground(sx, sz) - 0.3, z: sz + Math.cos(0.6) * 5.3, ry: 0.6, label: 'Soup Lodge', cost: 170 });
    K.npc({ id: 'ladle', name: 'Chef Ladle', x: sx + 5, z: sz + 7, yaw: 0.6, look: { paint: 0xe8e0d0, trim: 0xc04030, head: 'box', face: 'amber', hat: 'chef', wide: 1.2 } });
    // the Windshaft cave (north, at the foot of the big mountain)
    const wx = 10, wz = -76, wy = ground(wx, wz);
    K.box(8, 7, 2, 'cliff', wx, wy - 1, wz - 2, 0, { tile: 4 }); const mouth = K.mesh(new THREE.CircleGeometry(2.6, 24, 0, Math.PI), K.mat('dark'), wx, wy - 0.2, wz - 0.95); mouth.castShadow = false;
    for (const s of [-1, 1]) K.rockAt(wx + s * 4, wz, 2.4, wy - 0.5);
    K.sign('Windshaft', wx, wy + 3.6, wz - 0.9, 0, 2.6, { bg: '#2a3a4a' });
    K.door({ id: 'shaftDoor', to: 'shaft', area: 'shaft', x: wx, y: wy, z: wz - 0.6, ry: 0, label: 'Windshaft', cost: 250 });
    K.npc({ id: 'gust', name: 'Gust', x: wx + 4.5, z: wz + 4, yaw: Math.PI * 0.9, look: { paint: 0x8ab0c8, trim: 0xf0f0f0, head: 'thruster', face: 'ice', hat: 'goggles' } });

    // ---------- townsfolk, fun stuff, chips ----------
    K.npc({ id: 'rusk2', name: 'Rusk', x: -6, z: 63, yaw: 0.8, shop: 'scrap', look: { paint: 0x7a6a58, trim: 0xc89040, head: 'box', face: 'amber', hat: 'beanie', wide: 1.1 } });
    K.box(0.9, 0.9, 0.9, 'crate', -7.6, ground(-7.6, 62), 62, 0.3);
    K.npc({ id: 'rivet', name: 'Captain Rivet', x: 5, z: 70, yaw: Math.PI, look: { paint: 0x2e4a6e, trim: 0xe8e0c8, head: 'thruster', face: 'sky', hat: 'cap' } });
    K.npc({ id: 'tumble', name: 'Tumble', x: -4, z: 28, yaw: 0.4, look: { paint: 0xd85a8a, trim: 0xffffff, head: 'dome', face: 'rose', hat: 'beanie', s: 0.7 } });
    K.npc({ id: 'sleet', name: 'Coach Sleet', x: 12, z: 16, yaw: -2.6, look: { paint: 0xf0f4f8, trim: 0x3a7ad8, head: 'thruster', face: 'lime', hat: 'scarf' } });
    K.npc({ id: 'dabble', name: 'Dabble', x: 4, z: 46, yaw: 2.6, shop: 'paint', look: { paint: 0xc060a0, trim: 0x40c0c0, head: 'box', face: 'rose', hat: 'beanie' } });
    // the Face Machine by the pad
    const fmx = -9, fmz = 64; K.box(1.8, 2.6, 1.4, 'red', fmx, ground(fmx, fmz), fmz, 0.6); K.box(2, 0.3, 1.6, 'brass', fmx, ground(fmx, fmz) + 2.6, fmz, 0.6);
    K.sign('Face Machine', fmx + Math.sin(0.6) * 0.75, ground(fmx, fmz) + 3.1, fmz + Math.cos(0.6) * 0.75, 0.6, 2, { bg: '#5a1e1a' });
    K.spot('faceMachine', fmx + Math.sin(0.6) * 1.6, ground(fmx, fmz), fmz + Math.cos(0.6) * 1.6);
    // Tumble's mitten, on top of the tall ice pillar by the lake
    const px = -30, pz = -12; for (let k = 0; k < 4; k++) K.cylinder(1.6 - k * 0.25, 2.4, 'ice', px + k * 0.2, ground(px, pz) + k * 2.4, pz);
    K.item({ id: 'mitten', kind: 'mitten', quest: 'tumble', x: px + 0.6, y: ground(px, pz) + 9.6, z: pz });
    for (const [x, z, y] of [[px + 4, pz + 3, 1.4], [px + 3, pz - 1, 3.6], [px + 2, pz - 3.5, 6]]) K.box(1.8, 0.4, 1.8, 'ice', x, ground(x, z) + y, z, 0.3);
    // lake rings (Coach Sleet)
    const LR = []; for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28 + 1.4; LR.push([LAKE[0] + Math.cos(a) * 18, 3.2 + (k % 3) * 1.4, LAKE[1] + Math.sin(a) * 18]); }
    K.ringsAt('lake', LR, { time: 45, quest: 'sleet' });
    // hidden chips
    K.chip('visor', roofs[3][0], roofs[3][1] + 1.2, roofs[3][2]);
    K.chip('ember', 54, ground(54, -30) + 1.2, -30);
    K.chip('rose', -62, ground(-62, -20) + 13.6, -20);
    K.box(3, 11.6, 3, 'cliff', -62, ground(-62, -20) - 0.5, -20); // a rock spire to climb up to it
    K.chip('sun', 0, 2.8, -6);
    // ---------- fuel drops ----------
    K.trail([[0, 66], [0, 40], [10, 26], [44, 8], [54, 2]], 1.8); K.trail([[0, 40], [-28, 38]], 1.8); K.trail([[10, 26], [-20, 14], [-44, -12]], 1.8); K.trail([[2, 22], [8, -40], [10, -70]], 2);
    K.circle(LAKE[0], 2.6, LAKE[1], LAKE[2] - 4, 30); K.circle(LAKE[0], 2.6, LAKE[1], 8, 12);
    for (const [x, y, z] of roofs) { K.drop(x, y + 0.9, z - 1); K.drop(x, y + 0.9, z + 1); }
    K.circle(0, 0, 76, 6, 14, true); K.circle(rx - 12, 0, rz, 5, 10, true); K.circle(wx, 0, wz + 8, 5, 10, true);
    K.trail([[60, 40], [40, 64], [10, 84], [-30, 76], [-56, 46], [-70, 10]], 2.2); K.trail([[-60, -48], [-30, -66], [40, -60], [70, -30]], 2.4);
    for (const [x, z] of [[20, 48], [-10, 22], [34, 2], [-46, 34], [6, -30], [-8, 58], [44, 30], [-20, -30], [26, -50], [-52, 0]]) K.crate(x, ground(x, z), z, 5, K.rand());
    return { spawn: [0, ground(0, 68) + 0.3, 68, Math.PI], ...interiors(K, q) };
  }

  // ---------- inside ----------
  function interiors(K, q) {
    const W = K.W;
    // ===== the ice rink: race the skater round the rings =====
    K.zone('rink', [3000, 0, 0], { sun: 0.9, sunCol: 0xe8f0ff, hemi: [0xd8e4f8, 0x6a7a90, 0.9], fog: [0x9aaac0, 40, 140], music: 'rink', bg: 0x9aaac0, bounds: 40 });
    K.box(62, 0.4, 36, 'ice', 0, -0.4, 0, 0, { slip: 1, tile: 4 });
    for (const [x, z, w, d] of [[0, -18, 62, 1], [0, 18, 62, 1], [-31, 0, 1, 36], [31, 0, 1, 36]]) K.box(w, 12, d, 'logs', x, 0, z, 0, { tile: 2 });
    for (const [x, z, w, d] of [[0, -14, 50, 0.4], [0, 14, 50, 0.4], [-25, 0, 0.4, 28], [25, 0, 0.4, 28]]) K.box(w, 1, d, 'woodPale', x, 0, z, 0, { solid: false });
    for (let k = -5; k <= 5; k++) K.box(1, 0.3, 36, 'woodDark', k * 6, 11.5, 0, 0, { solid: false });
    K.box(4, 1.2, 10, 'woodPale', -28, 0, 0); // benches by the door
    const RR = []; for (let k = 0; k < 12; k++) { const a = k / 12 * 6.28 + Math.PI * 0.5, x = Math.cos(a) * 20, z = Math.sin(a) * 9.5; RR.push([x, 1.4 + (k % 4 === 2 ? 1.6 : 0), z]); }
    K.ringsAt('rinkRings', RR, {});
    K.npc({ id: 'skate', name: 'Skate', x: RR[11][0] + 1, z: RR[11][2] + 3, yaw: Math.PI / 2, look: { paint: 0x4a8ad0, trim: 0xf0f0ff, head: 'dome', face: 'sky', hat: 'beanie' } });
    K.spot('rinkCore', 0, 1.6, 0); K.circle(0, 1.4, 0, 6, 12); K.circle(0, 1.4, 0, 14, 20);
    K.door({ id: 'rinkOut', to: 'out', x: -30, y: 0, z: 6, ry: Math.PI / 2, label: 'Outside', exit: [48, null, 3, -Math.PI / 2] });
    for (const x of [-18, 0, 18]) K.light(0xf0f4ff, 1.4, 40, x, 9, 0);

    // ===== the observatory: turn the mirrors so the starlight reaches the telescope =====
    K.zone('obs', [3400, 0, 0], { sun: 0, hemi: [0x6a6aa0, 0x2a2030, 0.55], fog: [0x0c0c18, 30, 80], music: 'obs', bg: 0x0c0c18, bounds: 14 });
    K.cylinder(13, 0.4, 'planks', 0, -0.4, 0, { seg: 40 });
    for (let k = 0; k < 28; k++) { const a = k / 28 * 6.28; K.box(3.1, 7, 0.8, 'bricksGrey', Math.cos(a) * 13.2, 0, Math.sin(a) * 13.2, -a + Math.PI / 2); }
    const dm = K.mesh(new THREE.SphereGeometry(13.4, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ map: starTex(), side: THREE.BackSide, emissive: 0xffffff, emissiveIntensity: 0.25, emissiveMap: null, roughness: 1 }), 0, 7, 0); dm.material.emissiveMap = dm.material.map; dm.castShadow = false;
    const u = 1.2, src = [0, 10.4], target = [-7.2, -7.2];
    // the star window (source) on the south wall and the telescope (target)
    K.box(1.6, 1.6, 0.4, 'brass', src[0], 0.6, src[1] + 0.6); const sw = K.mesh(new THREE.CircleGeometry(0.5, 20), new THREE.MeshBasicMaterial({ color: 0xcfe8ff }), src[0], 1.4, src[1] + 0.38, Math.PI); sw.castShadow = false;
    const tel = new THREE.Group(); const [tX, , tZ] = K.P(target[0], 0, target[1]); tel.position.set(tX, 0, tZ); K.grp().add(tel);
    const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.75, 5, 20), K.mat('brass')); tb.position.set(0, 3.2, 0); tb.rotation.z = 0.7; tb.rotation.y = 0.6; tb.castShadow = true; tel.add(tb);
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 10), new THREE.MeshStandardMaterial({ color: 0x223040, emissive: 0x000000, roughness: 0.05 })); lens.position.set(0, 1.4, 0); tel.add(lens); W.lens = lens;
    K.cylinder(0.9, 1, 'iron', target[0], 0, target[1]);
    const mirrorsAt = [[0, 3.6, 2], [7.2, 3.6, 1], [7.2, -7.2, 0], [0, -7.2, 0], [-7.2, 3.6, 2]];
    for (const [x, z, turn] of mirrorsAt) {
      K.cylinder(0.5, 0.8, 'iron', x, 0, z); const g = new THREE.Group(); const [X, , Zz] = K.P(x, 0, z); g.position.set(X, 1.4, Zz); K.grp().add(g);
      const fr = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.3, 0.14), K.mat('brass')); g.add(fr); const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), new THREE.MeshStandardMaterial({ color: 0xdfeaf0, metalness: 1, roughness: 0.04 })); gl.position.z = 0.08; g.add(gl); const gl2 = gl.clone(); gl2.rotation.y = Math.PI; gl2.position.z = -0.08; g.add(gl2);
      W.mirrors.push({ x: X, z: Zz, gx: x, gz: z, zone: 'obs', turn, g });
    }
    W.beamInfo = { src, target, u, off: K.off };
    K.spot('obsCore', 0, 1.6, 0); K.circle(0, 1.4, 0, 10, 16);
    K.door({ id: 'obsOut', to: 'out', x: 11, y: 0, z: 5, ry: -1.2, label: 'Outside', exit: [-52, null, -14, 1.2] });
    K.npc({ id: 'vegaIn', name: 'Vega', x: 4, z: 8, yaw: Math.PI, look: { paint: 0x3a3a6a, trim: 0xd8c890, head: 'tall', face: 'violet', legs: 1.1 } });
    K.light(0xb0b8ff, 1.6, 30, 0, 6, 0);

    // ===== the soup lodge: find four ingredients round the lodge and drop them in the pot =====
    K.zone('lodge', [3800, 0, 0], { sun: 0, hemi: [0xffd8b0, 0x4a3020, 0.6], fog: [0x2a1a12, 30, 80], music: 'lodge', bg: 0x2a1a12, bounds: 16 });
    K.box(28, 0.4, 20, 'planks', 0, -0.4, 0);
    for (const [x, z, w, d] of [[0, -10, 28, 0.8], [0, 10, 28, 0.8], [-14, 0, 0.8, 20], [14, 0, 0.8, 20]]) K.box(w, 12, d, 'logs', x, 0, z, 0, { tile: 2 });
    K.box(14, 0.4, 20, 'planks', 7, 5.2, 0); // upstairs (east half)
    for (let i = 0; i < 14; i++) K.box(2.2, 0.4 + i * 0.37, 0.7, 'woodPale', -1.4, 0, -8.6 + i * 0.7);
    K.box(0.8, 5.6, 8, 'logs', 0, 0, 5); // a wall between the kitchen and the hall downstairs
    // kitchen: the big pot on a stove
    K.box(3, 1, 2, 'bricksGrey', -9, 0, 6); const pot = K.mesh(Bot.lathe([[0, 0], [1.0, 0], [1.1, 0.2], [1.1, 1.0], [1.18, 1.05], [1.0, 1.05], [0, 0.9]], 24), K.mat('iron'), -9, 1, 6); pot.castShadow = true;
    const soup = K.mesh(new THREE.CircleGeometry(0.98, 24), new THREE.MeshStandardMaterial({ color: 0xd88a40, roughness: 0.3, emissive: 0x401800 }), -9, 1.9, 6); soup.rotation.x = -Math.PI / 2;
    K.light(0xff8a40, 2.2, 14, -9, 1.6, 6.5);
    K.spot('pot', -9, 0, 6, { r: 2.8, label: 'pot' });
    for (const [x, z] of [[-12, -4], [-12, -2.8]]) K.box(1.6, 3.4, 1, 'woodDark', x, 0, z);
    K.box(4, 0.25, 1, 'woodPale', -11.5, 3.6, -8.8); // high shelf
    // ingredient spots: behind crates, on the high shelf, upstairs, in the hall corner
    for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) K.crate(9 + j * 1.1, k * 1.1, -7.6, 3);
    const ING = [['mushroom', 'Fire mushroom', 10.1, 0, -8.9], ['carrot', 'Snow carrot', -11.5, 3.85, -8.8], ['pepper', 'Hot pepper', 11, 5.4, 7.5], ['berries', 'Frost berries', -12.4, 0, -9]];
    K.box(2, 0.4, 2, 'woodDark', 10.1, -0.4, -8.9, 0, { solid: false });
    for (const [kind, label, x, y, z] of ING) K.item({ kind, label, bag: true, quest: 'lodge', x, y, z });
    K.box(3.2, 3, 0.3, 'woodDark', -12.4, 0, -6.6); // the berries hide behind a cupboard in the corner
    K.spot('lodgeCore', 3, 1.6, -2);
    K.trail([[-1.4, 1, -8], [-1.4, 6, 0.5]], 1.2, 0, false); K.circle(7, 6.4, 0, 4, 10); K.circle(-6, 1.3, -2, 3, 8);
    K.door({ id: 'lodgeOut', to: 'out', x: 3.5, y: 0, z: 9.2, ry: Math.PI, label: 'Outside', exit: [-30, null, 30, 0.6] });
    K.npc({ id: 'ladleIn', name: 'Chef Ladle', x: -6, z: 7.5, yaw: Math.PI, look: { paint: 0xe8e0d0, trim: 0xc04030, head: 'box', face: 'amber', hat: 'chef', wide: 1.2 } });
    K.light(0xffc890, 1.8, 30, 4, 4, 0); K.light(0xffc890, 1.6, 20, 7, 9.5, 0);

    // ===== the Windshaft: warm updrafts carry you up; icy ledges are slippery; reach the top =====
    K.zone('shaft', [4200, 0, 0], { sun: 0, hemi: [0x9ab8d8, 0x302838, 0.5], fog: [0x101820, 30, 100], music: 'shaft', bg: 0x101820, bounds: 12, floor: -10 });
    for (let k = 0; k < 20; k++) { const a = k / 20 * 6.28; K.box(4.2, 64, 1.2, 'cliff', Math.cos(a) * 12, -2, Math.sin(a) * 12, -a + Math.PI / 2, { tile: 4 }); }
    K.cylinder(12, 0.4, 'cliff', 0, -0.4, 0, { seg: 32 });
    const ledges = [[6, 2, 6, 0], [9, 4.5, 0, 1], [6, 7, -6, 0], [0, 9, -9, 1], [-6, 12, -6, 0], [-9, 15, 0, 1], [-6, 18, 6, 0], [0, 20, 9, 1], [6, 24, 6, 0], [9, 27, -1, 1], [4, 30, -8, 0], [-4, 33, -8, 1], [-9, 36, -2, 0], [-6, 39, 6, 1], [2, 42, 8, 0], [8, 45, 2, 1], [5, 48, -5, 0]];
    for (const [x, y, z, slip] of ledges) K.box(2.8, 0.5, 2.8, slip ? 'ice' : 'cliff', x, y, z, Math.atan2(x, z), { slip });
    const vents = [[0, 0, 0, 0, 14], [-2, 20.5, 2, 20, 34], [1, 42.5, -1, 42, 52]];
    for (const [x, y, z, y0, y1] of vents) {
      K.cylinder(2.2, 0.5, 'iron', x, y, z); const grate = K.mesh(new THREE.CircleGeometry(1.9, 24), new THREE.MeshStandardMaterial({ color: 0x2a2018, emissive: 0xff6a20, emissiveIntensity: 0.7 }), x, y + 0.52, z); grate.rotation.x = -Math.PI / 2; grate.castShadow = false;
      const col = K.mesh(new THREE.CylinderGeometry(2, 2, y1 - y0, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd0a0, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false }), x, (y0 + y1) / 2, z); col.castShadow = false;
      const [X, Y, Zz] = K.P(x, y0, z); W.fans.push({ x: X, z: Zz, y0: Y, y1: Y + (y1 - y0), r: 2, zone: 'shaft' });
    }
    // moving icicle platforms near the top
    const mp = K.box(2.4, 0.4, 2.4, 'ice', -2, 50, -2); const mb = mp.userData.phys; mb.slip = 1; mb.move = (t, b) => { b.x = 4200 - 2 + Math.sin(t * 0.8) * 4; mp.position.x = b.x; };
    K.box(6, 0.5, 6, 'cliff', -4, 53, 4); K.spot('shaftCore', -4, 54.6, 4);
    K.trail(ledges.map(([x, y, z]) => [x, y + 1.4, z]), 2.2, 0, false);
    K.door({ id: 'shaftOut', to: 'out', x: 0, y: 0, z: 10.6, ry: Math.PI, label: 'Outside', exit: [10, null, -70, 0] });
    K.npc({ id: 'gustIn', name: 'Gust', x: 4, z: 8, yaw: Math.PI, look: { paint: 0x8ab0c8, trim: 0xf0f0f0, head: 'thruster', face: 'ice', hat: 'goggles' } });
    for (const y of [6, 22, 40, 52]) K.light(0xffb070, 2, 24, 0, y, 0);
    K.zone('out');
    return {};
  }
  function starTex() {
    const W = 1024, H = 512, c = Tex.canvas(W, H), x = c.getContext('2d'), r = Tex.rng(3); x.fillStyle = '#05060e'; x.fillRect(0, 0, W, H);
    for (let k = 0; k < 1600; k++) { const s = r() < 0.04 ? 2 : 1; x.fillStyle = `rgba(${200 + r() * 55},${210 + r() * 45},255,${0.4 + r() * 0.6})`; x.fillRect(r() * W, r() * H * 0.9, s, s); }
    const g = x.createRadialGradient(W * 0.6, H * 0.4, 0, W * 0.6, H * 0.4, 260); g.addColorStop(0, 'rgba(120,90,180,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  // the beam of starlight: from the window, reflected by the mirrors on a grid ('/' turn 0, '\' turn 2, edge-on 1 and 3 let it pass)
  const beam = {
    segs: [],
    trace(W) {
      const B = W.beamInfo; let [x, z] = B.src, dx = 0, dz = -1; const pts = [[x, z]]; let hit = false;
      for (let step = 0; step < 200; step++) {
        x += dx * 0.6; z += dz * 0.6;
        if (Math.hypot(x, z) > 12.4) { pts.push([x, z]); break; }
        if (Math.hypot(x - B.target[0], z - B.target[1]) < 0.45) { pts.push([B.target[0], B.target[1]]); hit = true; break; }
        const mi = W.mirrors.find(m => Math.hypot(m.gx - x, m.gz - z) < 0.3);
        if (mi && (mi.turn === 0 || mi.turn === 2)) { x = mi.gx; z = mi.gz; pts.push([x, z]); const ndx = mi.turn === 0 ? -dz : dz, ndz = mi.turn === 0 ? -dx : dx; dx = ndx; dz = ndz; x += dx * 0.31; z += dz * 0.31; }
      }
      return { pts, hit };
    },
    update(W) {
      const B = W.beamInfo, zg = Kit.zones.obs.g; for (const s of beam.segs) zg.remove(s); beam.segs = [];
      for (const m of W.mirrors) m.g.rotation.y = Math.PI / 4 + m.turn * Math.PI / 4 + Math.PI / 2;
      const { pts, hit } = beam.trace(W);
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < 0.01) continue;
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, L), new THREE.MeshBasicMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
        m.position.set(B.off[0] + (ax + bx) / 2, 1.4, B.off[2] + (az + bz) / 2); m.rotation.y = Math.atan2(bx - ax, bz - az); zg.add(m); beam.segs.push(m);
      }
      W.lens.material.emissive.setHex(hit ? 0x9fd0ff : 0); W.lens.material.emissiveIntensity = hit ? 2 : 0;
      return hit;
    },
    solved(W) { return beam.trace(W).hit; }
  };
  const AREAS = [
    { id: 'rink', name: 'Ice Rink', cost: 50, zone: 'rink', quest: { type: 'race', rings: 'rinkRings', rival: 'skate', speed: 5.4 }, core: 'rinkCore', start: [-27, 0.2, 6, Math.PI / 2] },
    { id: 'obs', name: 'Observatory', cost: 100, zone: 'obs', quest: { type: 'beam' }, core: 'obsCore', start: [9, 0.2, 4, -1.9] },
    { id: 'lodge', name: 'Soup Lodge', cost: 170, zone: 'lodge', quest: { type: 'deliver', bag: true, item: 'ingredient', count: 4, target: 'pot' }, core: 'lodgeCore', start: [3.5, 0.2, 7.2, Math.PI] },
    { id: 'shaft', name: 'Windshaft', cost: 250, zone: 'shaft', quest: { type: 'reach' }, core: 'shaftCore', start: [0, 0.2, 9, Math.PI] }
  ];
  const SIDE = [
    { id: 'tumble', type: 'fetch', item: 'mitten', giver: 'tumble', reward: { chip: 'frost' } },
    { id: 'sleet', type: 'race', rings: 'lake', giver: 'sleet', reward: { chip: 'lime', drops: 30 } }
  ];
  function talk(id, G) {
    const A = G.area, n = G.coresHere();
    switch (id) {
      case 'rivet': return n >= 4 ? ['All four cores! Climb aboard and upgrade.'] : [`Brr! Fuel Cores loaded: ${n} of 4.`, 'Same as before: fuel drops open the places, each place has a core.', 'The Windshaft up north is tall. Your new longer hover will help.'];
      case 'glide': return A('rink').open ? ['Skate is waiting inside!'] : ['My friend Skate is the fastest on the ice. Beat them in a race and win a Fuel Core.', 'The rink door costs 50 fuel.'];
      case 'skate': return A('rink').done ? ['You\'re faster than me. Wow.'] : ['Race me! Through every ring, in order. Ice is slippery, so steer early!', 'Ready? Go!'];
      case 'vega': return A('obs').open ? ['The telescope is waiting for starlight.'] : ['My telescope can\'t see a thing. The starlight needs bouncing to it.', 'Open the Observatory for 100 fuel.'];
      case 'vegaIn': return A('obs').done ? ['Look at all those stars! Thank you.'] : ['Starlight comes in through the little window by the door.', 'Turn the mirrors so it bounces all the way to the telescope.'];
      case 'ladle': return A('lodge').open ? ['The pot\'s bubbling inside.'] : ['I\'m making my famous warm-up soup, but I lost four ingredients.', 'The lodge door is 170 fuel.'];
      case 'ladleIn': return A('lodge').done ? ['Mmm. Soup for the whole valley!'] : ['A fire mushroom, a snow carrot, a hot pepper and frost berries.', 'They\'re hidden round the lodge. Dash through crates, look up high and upstairs. Bring them to the pot.'];
      case 'gust': return A('shaft').open ? ['Ride the warm air up!'] : ['The Windshaft goes all the way up inside the mountain.', 'Warm air blows up from the vents. It\'s 250 fuel to open.'];
      case 'gustIn': return A('shaft').done ? ['You made it to the top!'] : ['Stand over a glowing vent and the warm air lifts you. Hover to ride it higher.', 'Blue ledges are ice. Don\'t run off them!'];
      case 'tumble': return G.side('tumble') === 'done' ? ['My hand is warm again!'] : G.holding('mitten') ? ['My mitten!'] : ['I lost my mitten. It\'s on top of the tall ice pillar by the lake.', 'Can you get it? I\'ll give you a face chip!'];
      case 'sleet': return G.side('sleet') === 'done' ? ['Smooth flying, champ.'] : ['Ten rings round the frozen lake in 45 seconds. Jump, hover and dash!', 'Talk to me again when you\'re ready.'];
      case 'dabble': return ['Fresh paint, even up here in the snow!'];
    }
    return ['...'];
  }
  return { id: 'frost', name: 'Frostpeak', build, AREAS, SIDE, talk, beam, next: null, upgrade: { name: 'Thruster Mk III', text: 'New ability: Jet Flight! Hold Hover (F) and steer to fly fast through the air until the thruster bar runs out.' }, faces: ['visor', 'ember', 'frost', 'lime', 'rose', 'sun'], groundSlip: null };
})();
