// The ship at the end of each world's pier: a small boxy cargo ship you walk into up its back steps. Inside: the
// cockpit at the front, the rack that holds the Fuel Cores on the left wall, the ship computer on the right, bunks
// and cargo at the back. The roof hides while you're inside. Built from plain pieces, every one placed by hand.
window.Worlds = window.Worlds || {};
Worlds.buildShip = function (K, PY, PZ1) {
  const B = K.B, C = K.C, PI = Math.PI;
  const X0 = 0, FY = PY + 2.24, Zc = PZ1 + 11, zb = Zc - 6.5, zf = Zc + 6.5, H = 3.2, CK = 2; // CK: the cockpit's length past the cabin
  const HULL = 'paint:#e4dccb', RED = 'paint:#b5412e', DARK = 'paint:#3a4048', roofMap = new Map();
  // the landing pad it stands on
  B.box(18, 0.3, 22, 'deck', 0, PY - 0.3, PZ1 + 10, 0, { tile: 2 });
  for (let x = -7.5; x <= 7.5; x += 3) for (const z of [PZ1, PZ1 + 10, PZ1 + 20]) B.cyl(0.22, 4.6, 'wood', x, PY - 4.9, z, { seg: 8, solid: false });
  // floor and belly
  B.box(7, 0.3, 13, 'iron', X0, FY - 0.3, Zc, 0, { tile: 1.5 });
  B.box(7.4, 0.7, 13.4, DARK, X0, FY - 1.0, Zc, 0, { solid: false });
  // side walls with three windows each
  const WIN = [-3.5, 0, 3.5];
  for (const sx of [-1, 1]) {
    const x = X0 + sx * 3.35;
    B.box(0.3, 1.1, 13, HULL, x, FY, Zc, 0, { cam: false }); B.box(0.3, H - 2.3, 13, HULL, x, FY + 2.3, Zc, 0, { cam: false });
    let z = zb; for (const wz of WIN) { const a = Zc + wz - 0.8; B.box(0.3, 1.2, a - z, HULL, x, FY + 1.1, (z + a) / 2, 0, { cam: false }); B.box(0.08, 1.2, 1.6, 'glass', x, FY + 1.1, Zc + wz, 0, { cam: false }); for (const e of [-0.84, 0.84]) B.box(0.36, 1.3, 0.08, DARK, x, FY + 1.05, Zc + wz + e, 0, { solid: false }); z = a + 1.6; }
    B.box(0.3, 1.2, zf - z, HULL, x, FY + 1.1, (z + zf) / 2, 0, { cam: false });
    // a red band and panel seams on the outside
    B.box(0.05, 0.32, 13.2, RED, X0 + sx * 3.52, FY + 0.5, Zc, 0, { solid: false });
    for (let k = -2; k <= 2; k++) if (k) B.box(0.04, H - 0.1, 0.04, DARK, X0 + sx * 3.52, FY, Zc + k * 2.6 + (k > 0 ? -0.9 : 0.9), 0, { solid: false });
  }
  // back wall with the doorway, a dark frame round it
  for (const sx of [-1, 1]) B.box(2.5, H, 0.3, HULL, X0 + sx * 2.25, FY, zb, 0, { cam: false });
  B.box(2.0, H - 2.6, 0.3, HULL, X0, FY + 2.6, zb, 0, { cam: false });
  for (const sx of [-1, 1]) B.box(0.16, 2.7, 0.4, DARK, X0 + sx * 1.08, FY, zb, 0, { solid: false }); B.box(2.32, 0.16, 0.4, DARK, X0, FY + 2.6, zb, 0, { solid: false });
  // steps down to the pad, with handrails
  B.stairs(2, 7, 0.32, 0.6, 'iron', X0, PY, zb - 4.35, 0);
  for (const sx of [-1, 1]) { B.rod([X0 + sx * 1.05, PY + 0.9, zb - 4.3], [X0 + sx * 1.05, FY + 0.9, zb - 0.2], 0.03, 0.03, 'steel'); for (const t of [0.03, 0.5, 0.97]) B.rod([X0 + sx * 1.05, PY + t * 2.24, zb - 4.3 + t * 4.1], [X0 + sx * 1.05, PY + t * 2.24 + 0.9, zb - 4.3 + t * 4.1], 0.02, 0.02, 'steel'); }
  // the cockpit: narrows to the front, glass all round above the dash
  B.box(5.8, 0.3, CK, 'iron', X0, FY - 0.3, zf + CK / 2, 0, { tile: 1.5 });
  for (const sx of [-1, 1]) { const ax = X0 + sx * 3.35, bx = X0 + sx * 2.75, L = Math.hypot(bx - ax, CK), ry = Math.atan2(bx - ax, CK), mx = (ax + bx) / 2, mz = zf + CK / 2; B.box(0.3, 1.1, L, HULL, mx, FY, mz, ry, { cam: false }); B.box(0.08, 1.5, L, 'glass', mx, FY + 1.1, mz, ry, { cam: false }); B.box(0.3, 0.6, L, HULL, mx, FY + 2.6, mz, ry, { cam: false }); }
  B.box(5.8, 1.1, 0.3, HULL, X0, FY, zf + CK, 0, { cam: false }); B.box(5.8, 1.4, 0.08, 'glass', X0, FY + 1.1, zf + CK, 0, { cam: false }); B.box(5.8, 0.7, 0.3, HULL, X0, FY + 2.5, zf + CK, 0, { cam: false });
  // the roof: flat, inside the hull
  B.box(7.0, 0.3, 13, HULL, X0, FY + H, Zc, 0, { into: roofMap }); B.box(5.8, 0.3, CK, HULL, X0, FY + H, zf + CK / 2, 0, { into: roofMap });
  // the hull: a long rounded shell over the cabin, open at the back where the door and engines are. It's the outside
  // look only, so it hides when you're inside. Its profile is drawn point by point: straight sides, a blunt nose.
  const HY = FY + 1.6, HR = 4.8, HS = 0.63, prof = [];
  for (let i = 0; i <= 4; i++) prof.push([HR, -6.8 + i * 2.95]);
  for (let i = 1; i <= 10; i++) { const a = i / 10 * PI / 2; prof.push([HR * Math.cos(a) + 0.0001, 5 + Math.sin(a) * 5.4]); }
  const lat = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 40); lat.rotateX(PI / 2); lat.scale(1, HS, 1);
  // the lathe runs round y; turned, its seam is underneath
  B.put(lat, HULL, X0, HY, Zc, 0, 0, 0, null, roofMap);
  // seams round the hull and a red band near the nose
  for (const [z, mk, w] of [[-6.8, DARK, 0.1], [-2.2, DARK, 0.03], [2.2, DARK, 0.03], [5.0, RED, 0.16]]) B.put(new THREE.TorusGeometry(HR + 0.02, w, 6, 40), mk, X0, HY, Zc + z, 0, 0, 0, new THREE.Vector3(1, HS, 1), roofMap);
  // dark window strips on the hull where the cabin windows are, and the cockpit glass on the nose
  for (const sx of [-1, 1]) for (const wz of WIN) B.put(B.boxGeo(0.06, 0.9, 1.5, 1), 'glass', X0 + sx * (HR - 0.03), FY + 1.7, Zc + wz, 0, 0, 0, null, roofMap);
  B.put(new THREE.SphereGeometry(1, 24, 14), 'glass', X0, HY + 1.55, Zc + 6.9, 0, -0.18, 0, new THREE.Vector3(1.7, 0.85, 2.3), roofMap); // the cockpit bubble
  // the back plate: fills the hull's open end round the cabin's back wall
  { const sh = new THREE.Shape(); sh.absellipse(0, 0, HR, HR * HS, 0, PI * 2, false, 0); const hole = new THREE.Path(); const hy0 = FY - 0.3 - HY, hy1 = FY + H + 0.3 - HY; hole.moveTo(-3.5, hy0); hole.lineTo(3.5, hy0); hole.lineTo(3.5, hy1); hole.lineTo(-3.5, hy1); hole.lineTo(-3.5, hy0); sh.holes.push(hole);
    const pg = new THREE.ShapeGeometry(sh, 32); B.put(pg, HULL, X0, HY, zb - 0.16, PI, 0, 0, null, roofMap); B.put(pg, HULL, X0, HY, zb - 0.16, 0, 0, 0, null, roofMap); }
  // a dark keel along the belly
  B.put(B.boxGeo(2.6, 0.5, 15, 2), DARK, X0, HY - HR * HS + 0.15, Zc + 0.8, 0, 0, 0, null, roofMap);
  // engine pods on short pylons either side
  for (const sx of [-1, 1]) { const px = X0 + sx * 6.1, py = FY + 0.7, pz = Zc - 2.2;
    B.put(new THREE.CapsuleGeometry(0.9, 4.6, 6, 18), HULL, px, py, pz, 0, PI / 2, 0, null, roofMap);
    for (const [z, mk] of [[1.6, RED], [-1.4, DARK]]) B.put(new THREE.TorusGeometry(0.91, 0.06, 6, 24), mk, px, py, pz + z, 0, 0, 0, null, roofMap);
    B.put(new THREE.CylinderGeometry(0.75, 0.6, 0.8, 18, 1, true), DARK, px, py, pz - 3.2, 0, PI / 2, 0, null, roofMap); B.put(new THREE.CircleGeometry(0.6, 18), 'paint:#ff8a2a', px, py, pz - 3.0, PI, 0, 0, null, roofMap);
    C.add({ x: px, y: py, z: pz, hx: 0.9, hy: 0.9, hz: 3.2, cam: false }); }

  // something to stand on up top, and a fin and antenna
  C.add({ x: X0, y: HY + HR * HS - 0.35, z: Zc, hx: 2.2, hy: 0.3, hz: 5.5, cam: false });
  B.put(B.boxGeo(0.3, 2.2, 3.0, 1), RED, X0, HY + HR * HS + 0.9, zb + 1.2, 0, 0, 0, null, roofMap);
  B.cyl(0.05, 1.4, 'steel', X0 + 1.4, HY + HR * HS - 0.15, Zc + 2.6, { solid: false, into: roofMap, seg: 6 }); B.put(new THREE.SphereGeometry(0.09, 8, 6), 'paint:#c8423a', X0 + 1.4, HY + HR * HS + 1.27, Zc + 2.6, 0, 0, 0, null, roofMap);
  // two big engines at the back
  for (const sx of [-1, 1]) {
    const ex = X0 + sx * 2.4, ey = FY + 1.5, ez = zb - 0.9;
    B.put(new THREE.CylinderGeometry(0.85, 0.95, 2.2, 20), 'steel', ex, ey, ez + 0.4, 0, PI / 2);
    B.put(new THREE.CylinderGeometry(0.9, 0.9, 0.18, 20), RED, ex, ey, ez + 1.2, 0, PI / 2);
    B.put(new THREE.CylinderGeometry(1.05, 0.75, 0.9, 20, 1, true), DARK, ex, ey, ez - 1.0, 0, PI / 2);
    B.put(new THREE.CircleGeometry(0.72, 20), 'paint:#ff8a2a', ex, ey, ez - 0.4, PI); B.put(new THREE.CircleGeometry(0.4, 16), 'glow', ex, ey, ez - 0.42, PI);
    C.add({ x: ex, y: ey, z: ez, hx: 0.95, hy: 0.95, hz: 1.5, cam: false });
  }
  // short wings with red tips
  for (const sx of [-1, 1]) B.box(2.0, 0.3, 2.8, HULL, X0 + sx * 4.8, FY + 0.55, Zc - 2.2, 0); // pylons to the pods
  // landing legs
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const lx = X0 + sx * 2.9, lz = Zc + sz * 4.6; B.rod([lx, FY - 0.7, lz], [lx + sx * 0.8, PY + 0.12, lz + sz * 0.5], 0.1, 0.08, 'steel'); B.rod([lx, FY - 0.7, lz - sz * 1.2], [lx + sx * 0.8, PY + 0.3, lz + sz * 0.5], 0.05, 0.05, 'steel'); B.cyl(0.42, 0.14, DARK, lx + sx * 0.8, PY, lz + sz * 0.5, { seg: 12, solid: false }); }

  // ---------- inside ----------
  // ceiling lamps
  for (const z of [-3.5, 0, 3.5]) { B.put(new THREE.BoxGeometry(1.2, 0.08, 0.4), 'glow', X0, FY + H - 0.06, Zc + z); B.put(new THREE.BoxGeometry(1.36, 0.06, 0.56), DARK, X0, FY + H - 0.02, Zc + z); }
  // cockpit: pilot seat, the dash with screens and switches, a steering yoke
  B.box(0.9, 0.5, 0.9, DARK, X0, FY, zf - 0.4, 0); B.put(B.boxGeo(0.9, 1.0, 0.16, 1), 'paint:#6a3a2e', X0, FY + 1.0, zf - 0.88, 0, -0.12); B.put(B.boxGeo(0.86, 0.12, 0.86, 1), 'paint:#6a3a2e', X0, FY + 0.56, zf - 0.4);
  B.box(4.6, 0.95, 0.7, DARK, X0, FY, zf + 1.45, 0); B.put(B.boxGeo(4.6, 0.08, 0.9, 1), DARK, X0, FY + 1.0, zf + 1.35, 0, -0.35);
  for (const [u, col] of [[-1.5, 'paint:#2f7a8e'], [0, 'paint:#3a8a5e'], [1.5, 'paint:#2f7a8e']]) B.put(new THREE.BoxGeometry(0.9, 0.5, 0.04), col, X0 + u, FY + 1.3, zf + 1.75, 0, -0.35);
  for (let k = 0; k < 7; k++) B.put(new THREE.BoxGeometry(0.08, 0.05, 0.12), k % 3 ? 'paint:#d8c040' : 'paint:#c8423a', X0 - 1.8 + k * 0.6, FY + 1.06, zf + 1.15, 0, -0.35);
  B.rod([X0, FY + 0.95, zf + 1.05], [X0, FY + 1.15, zf + 0.6], 0.04, 0.04, 'steel'); B.put(new THREE.TorusGeometry(0.2, 0.035, 6, 16), 'dark', X0, FY + 1.18, zf + 0.58, 0, 0.6);
  // the core rack on the left wall: four sockets that light up as you bring cores
  const RX = X0 - 3.0, RZ = Zc + 1.2; B.box(0.36, 2.0, 3.4, DARK, RX, FY + 0.3, RZ, 0);
  B.sign('Fuel Cores', RX + 0.2, FY + 2.55, RZ, PI / 2, 1.6);
  const slots = [-1.2, -0.4, 0.4, 1.2].map(dz => {
    B.put(new THREE.TorusGeometry(0.3, 0.05, 8, 20), 'brass', RX + 0.2, FY + 1.3, RZ + dz, PI / 2);
    B.put(new THREE.CircleGeometry(0.27, 18), 'dark', RX + 0.19, FY + 1.3, RZ + dz, PI / 2);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 14), new THREE.MeshStandardMaterial({ color: 0xffc050, emissive: 0xff8a10, emissiveIntensity: 0.9, roughness: 0.2 }));
    m.position.set(RX + 0.42, FY + 1.3, RZ + dz); m.rotation.z = PI / 2; m.visible = false; K.scene.add(m); return m;
  });
  K.anim((t, dt, G) => { const n = Object.keys(G.ws().cores).length; slots.forEach((m, i) => { m.visible = i < n; if (m.visible) m.material.emissiveIntensity = 0.7 + Math.sin(t * 3 + i) * 0.25; }); });
  // the ship computer on the right wall
  const CX = X0 + 2.95, CZ = Zc + 1.2; B.box(0.7, 1.05, 1.8, DARK, CX, FY, CZ, 0); B.put(B.boxGeo(0.06, 0.7, 1.4, 1), 'paint:#2f7a8e', CX - 0.32, FY + 1.4, CZ, 0, 0, 0.35);
  B.put(new THREE.BoxGeometry(0.04, 0.5, 1.2), 'glow', CX - 0.36, FY + 1.42, CZ, 0, 0, 0.35);
  B.sign('Ship computer', CX - 0.2, FY + 2.4, CZ, -PI / 2, 1.6);
  K.ship({ x: CX - 1.0, y: FY, z: CZ, r: 1.6 });
  // bunks at the back left, cargo at the back right
  for (const y of [0, 1.2]) { B.box(1.1, 0.25, 2.3, 'woodDark', X0 - 2.6, FY + y + 0.3, zb + 1.55, 0, { solid: y === 0 }); B.put(B.boxGeo(1.0, 0.16, 2.1, 1), 'paint:#5a76a0', X0 - 2.6, FY + y + 0.63, zb + 1.55); B.put(B.boxGeo(0.7, 0.14, 0.4, 1), 'paint:#ece6d8', X0 - 2.6, FY + y + 0.78, zb + 0.6); }
  for (const z of [zb + 0.42, zb + 2.68]) B.cyl(0.05, 1.8, 'steel', X0 - 2.08, FY, z, { solid: false, seg: 6 });
  B.crate(X0 + 2.5, FY, zb + 0.9, 1.0); B.crate(X0 + 2.6, FY + 1.0, zb + 0.9, 0.7, 0.4); B.barrel(X0 + 2.6, FY, zb + 2.3);
  B.addBuilding({ x: X0, z: Zc, roofMap, doors: [], name: 'Your ship', top: FY + H, inside: (px, py, pz) => Math.abs(px - X0) < 3.2 && pz > zb && pz < zf + CK && py > FY - 0.6 && py < FY + H });
  return { FY, Zc, zb, zf, roofY: HY + HR * HS };
};
