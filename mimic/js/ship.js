// Mimic Planets: your ship, built by hand from shapes. Nose points to -z, up is +y, about 7 m long.
// Ship.build(paint) gives a group with userData { flames: [...], setPaint(hex), seat }.
const Ship = (() => {
  const PI = Math.PI;
  function build(paint = '#d9682a') {
    const g = new THREE.Group();
    const pl = Tex.plates(131, [196, 198, 204], 3);
    const hull = new THREE.MeshStandardMaterial({ map: pl.map, bumpMap: pl.bump, bumpScale: 0.015, color: 0xe6e8ec, metalness: 0.45, roughness: 0.42 });
    const paintM = new THREE.MeshStandardMaterial({ color: paint, metalness: 0.35, roughness: 0.38 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x2c3036, metalness: 0.6, roughness: 0.45 });
    const glass = new THREE.MeshPhysicalMaterial({ color: 0x9fd6ff, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.32, clearcoat: 1, depthWrite: false });
    for (const mm of [hull, paintM, dark, glass]) mm.color.convertSRGBToLinear();
    const add = (geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
    // body: a lathe turned along z
    // profile from the tail (bottom) to the nose (top), then laid down so the nose points to -z
    const prof = [[0, -3.05], [0.8, -3.0], [0.95, -2.6], [1.1, -1.4], [1.15, 0.2], [1.05, 1.5], [0.75, 2.6], [0.35, 3.3], [0, 3.6]].map(([r, y]) => new THREE.Vector2(r, y));
    const bodyG = new THREE.LatheGeometry(prof, 28); bodyG.rotateX(-PI / 2); bodyG.scale(1, 0.72, 1);
    add(bodyG, hull, 0, 0, 0);
    // a painted band and nose tip
    const band = new THREE.CylinderGeometry(1.17, 1.13, 0.5, 28, 1, true); band.rotateX(PI / 2); band.scale(1, 0.72, 1); add(band, paintM, 0, 0, -0.5);
    const nose = new THREE.SphereGeometry(0.36, 16, 10); add(nose, paintM, 0, 0, -3.3);
    // cockpit
    const dome = new THREE.SphereGeometry(0.78, 24, 14, 0, PI * 2, 0, PI / 2); dome.scale(0.95, 0.75, 1.6);
    const canopy = add(dome, glass, 0, 0.5, -1.0); canopy.castShadow = false; canopy.renderOrder = 2;
    add(new THREE.TorusGeometry(0.76, 0.06, 8, 28), dark, 0, 0.5, -1.0, PI / 2).scale.set(0.95, 1.6, 1);
    // wings: swept, with painted tips
    const ws = new THREE.Shape(); ws.moveTo(0, 0.9); ws.lineTo(3.2, -0.6); ws.lineTo(3.4, -1.5); ws.lineTo(2.9, -1.6); ws.lineTo(0, -1.8); ws.lineTo(0, 0.9);
    const wg = new THREE.ExtrudeGeometry(ws, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 }); wg.rotateX(-PI / 2);
    for (const s of [1, -1]) {
      const w = add(wg, hull, s * 0.7, -0.05, 0.6); w.scale.x = s; w.rotation.z = s * -0.08;
      add(new THREE.BoxGeometry(0.22, 0.2, 1.1), paintM, s * 3.85, -0.1, 1.7);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: s > 0 ? 0x40ff70 : 0xff3030 })); lamp.position.set(s * 3.98, -0.1, 1.15); g.add(lamp);
    }
    // tail fin
    const fs = new THREE.Shape(); fs.moveTo(0, 0); fs.lineTo(1.3, 0); fs.lineTo(1.9, 1.3); fs.lineTo(1.3, 1.35); fs.lineTo(0, 0);
    const fg = new THREE.ExtrudeGeometry(fs, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 }); fg.rotateY(-PI / 2);
    add(fg, paintM, 0.05, 0.55, 1.2);
    // two engines with glowing nozzles
    const flames = [];
    for (const s of [1, -1]) {
      add(new THREE.CylinderGeometry(0.42, 0.5, 2.4, 18), hull, s * 1.25, -0.15, 1.6, PI / 2);
      add(new THREE.CylinderGeometry(0.52, 0.44, 0.5, 18, 1, true), dark, s * 1.25, -0.15, 3.0, PI / 2);
      add(new THREE.TorusGeometry(0.46, 0.06, 8, 18), paintM, s * 1.25, -0.15, 0.5);
      const inner = new THREE.Mesh(new THREE.CircleGeometry(0.4, 18), new THREE.MeshBasicMaterial({ color: 0x9fe4ff })); inner.position.set(s * 1.25, -0.15, 3.2); g.add(inner);
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.38, 2.4, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x8fdcff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
      fl.rotation.x = PI / 2; fl.position.set(s * 1.25, -0.15, 4.4); g.add(fl); flames.push(fl);
    }
    // landing legs
    for (const [x, z] of [[0.7, -1.8], [-0.7, -1.8], [1.25, 1.8], [-1.25, 1.8]]) {
      const top = z > 0 ? -0.55 : -0.62, s = Math.sign(x);
      add(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 10), dark, x, top, z, 0, 0, PI / 2);                   // hinge on the hull
      add(new THREE.CylinderGeometry(0.09, 0.09, -top + -1.0 + 1.34 - 0.3, 8), dark, x + s * 0.1, (top - 1.3) / 2, z, 0, 0, s * 0.14); // strut
      add(new THREE.CylinderGeometry(0.055, 0.055, 0.7, 8), hull, x + s * 0.16, -1.05, z, 0, 0, s * 0.14);    // shiny piston
      const br = add(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 6), dark, x - s * 0.15, -0.85, z + (z > 0 ? -0.28 : 0.28), z > 0 ? 0.6 : -0.6, 0, s * -0.2); // knee brace
      add(new THREE.CylinderGeometry(0.24, 0.3, 0.1, 12), dark, x + s * 0.2, -1.37, z);
      add(new THREE.SphereGeometry(0.08, 8, 6), dark, x + s * 0.2, -1.3, z);
    }
    const seat = new THREE.Group(); seat.position.set(0, 0.42, -1.0); g.add(seat);
    // engine pylons: each engine is held to the body by a swept strut
    for (const s of [1, -1]) {
      const py = new THREE.Shape(); py.moveTo(0, 0); py.lineTo(1.9, 0); py.lineTo(1.6, 0.34); py.lineTo(0.3, 0.34); py.lineTo(0, 0);
      const pg = new THREE.ExtrudeGeometry(py, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 }); pg.rotateY(PI / 2); pg.translate(-0.25, 0, 0);
      const p = add(pg, dark, s * 0.95, -0.3, 2.5); p.rotation.y = 0; p.scale.set(s, 1, 1);
      // air intake in front of each engine
      add(new THREE.TorusGeometry(0.4, 0.07, 8, 20), dark, s * 1.25, -0.15, 0.38);
      const iv = new THREE.Mesh(new THREE.CircleGeometry(0.36, 18), new THREE.MeshBasicMaterial({ color: 0x0c0d10 })); iv.position.set(s * 1.25, -0.15, 0.37); iv.rotation.y = PI; g.add(iv);
    }
    // a whip antenna and a small dish on the spine behind the canopy
    add(new THREE.CylinderGeometry(0.1, 0.14, 0.12, 10), dark, 0, 0.78, 0.4);
    add(new THREE.CylinderGeometry(0.018, 0.03, 1.1, 6), dark, 0, 1.33, 0.4, -0.25);
    add(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff4030 }), 0, 1.86, 0.54);
    const dsh = new THREE.SphereGeometry(0.22, 14, 6, 0, PI * 2, 0, 1.0); add(dsh, hull, 0.35, 0.82, 0.8, -1.2).material = new THREE.MeshStandardMaterial({ color: 0xd8dce0, metalness: 0.4, roughness: 0.4, side: THREE.DoubleSide });
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.25, 6), dark, 0.35, 0.7, 0.75);
    g.userData = { flames, seat, setPaint(c) { paintM.color.set(c).convertSRGBToLinear(); }, base: 1.42 }; // base: how far the feet are below the middle
    return g;
  }
  return { build };
})();
