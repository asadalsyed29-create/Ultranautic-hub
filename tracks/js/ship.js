// Space Track Builder: the little spaceship you ride the track in. Modelled by hand out of turned,
// extruded and boxed pieces: a rounded hull, an open cockpit under a glass canopy, swept wings with
// nav lights, a tail fin, two engines with flames that grow with speed, and wheel bogies that clamp the rails.
// Its origin is the middle of the track between the rails, z forward.
const Ship = (() => {
  const PI = Math.PI;
  function hullTex(c1, c2, seed) {
    const W = 512, H = 256, c = Tex.canvas(W, H), x = c.getContext('2d'), r = Tex.rng(seed);
    x.fillStyle = c1; x.fillRect(0, 0, W, H);
    const n = Tex.fbm(128, 64, seed, 4, 4, 0.5), sm = Tex.paint(128, 64, (X, Y, i) => { const v = (n[i] - 0.5) * 40; return [128 + v, 128 + v, 128 + v]; });
    x.globalCompositeOperation = 'overlay'; x.globalAlpha = 0.5; x.drawImage(sm, 0, 0, W, H); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    // a stripe along each side and round the nose
    x.fillStyle = c2; x.fillRect(0, H * 0.3, W, H * 0.07); x.fillRect(0, H * 0.63, W, H * 0.07); x.fillRect(W * 0.86, 0, W * 0.05, H);
    // panel lines and rivets
    x.strokeStyle = 'rgba(0,0,0,0.38)'; x.lineWidth = 1.2;
    for (const u of [0.18, 0.36, 0.55, 0.72, 0.9]) { x.beginPath(); x.moveTo(u * W, 0); x.lineTo(u * W, H); x.stroke(); }
    for (const v of [0.16, 0.5, 0.84]) { x.beginPath(); x.moveTo(0, v * H); x.lineTo(W, v * H); x.stroke(); }
    x.fillStyle = 'rgba(255,255,255,0.25)'; for (const u of [0.18, 0.36, 0.55, 0.72, 0.9]) for (let k = 0; k < 18; k++) { x.fillRect(u * W + 3, k / 18 * H + 4, 1.5, 1.5); }
    for (let k = 0; k < 260; k++) { x.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.07})`; x.fillRect(r() * W, r() * H, 2 + r() * 14, 1 + r() * 2); }
    // soot round the back
    const g = x.createLinearGradient(0, 0, W * 0.16, 0); g.addColorStop(0, 'rgba(20,16,14,0.55)'); g.addColorStop(1, 'rgba(20,16,14,0)'); x.fillStyle = g; x.fillRect(0, 0, W * 0.16, H);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
  }
  const okCol = c => /^#[0-9a-f]{6}$/i.test(c || '');
  function build(c1, c2, seed = 1) {
    c1 = okCol(c1) ? c1 : '#3f6fd8'; c2 = okCol(c2) ? c2 : '#f2f0e8';
    const g = new THREE.Group(), std = o => new THREE.MeshStandardMaterial(o);
    const hullM = std({ map: hullTex(c1, c2, seed), metalness: 0.45, roughness: 0.32 });
    const dark = std({ color: 0x24272e, metalness: 0.8, roughness: 0.4 }), steel = std({ color: 0xc4c8d0, metalness: 1, roughness: 0.25 });
    const trim = std({ color: new THREE.Color(c2).convertSRGBToLinear(), metalness: 0.4, roughness: 0.35 });
    const seat = std({ color: 0x2c2a30, roughness: 0.85 }), glass = new THREE.MeshPhysicalMaterial({ color: 0xd8eeff, roughness: 0.03, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
    const add = (geo, m, x = 0, y = 0, z = 0) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; g.add(me); return me; };
    // hull: turned on a lathe along z, flattened, open on top for the cockpit
    const prof = [[0.001, 1.8], [0.22, 1.66], [0.42, 1.38], [0.56, 1.0], [0.65, 0.5], [0.68, 0.0], [0.66, -0.55], [0.6, -1.05], [0.52, -1.38], [0.44, -1.52], [0.001, -1.56]];
    const lg = new THREE.LatheGeometry(prof.slice().reverse().map(p => new THREE.Vector2(p[0], p[1])), 40); lg.rotateX(PI / 2); lg.scale(1, 0.62, 1);
    const hull = add(lg, hullM, 0, 0.66, 0);
    // cockpit tub, seat, headrest and dashboard
    add(new THREE.CylinderGeometry(0.42, 0.38, 0.3, 24, 1, true), dark, 0, 0.92, -0.05).scale.set(1, 1, 1.5);
    add(new THREE.BoxGeometry(0.62, 0.12, 0.6), seat, 0, 0.82, -0.25); add(new THREE.BoxGeometry(0.6, 0.5, 0.12), seat, 0, 1.05, -0.58); add(new THREE.BoxGeometry(0.4, 0.2, 0.1), seat, 0, 1.38, -0.62);
    const dash = add(new THREE.BoxGeometry(0.66, 0.14, 0.26), dark, 0, 1.0, 0.45); dash.rotation.x = -0.4;
    for (const [x, col] of [[-0.18, 0x38e8ff], [0.02, 0xffb050], [0.2, 0x7aff9a]]) { const s = add(new THREE.PlaneGeometry(0.12, 0.07), std({ color: 0, emissive: col, emissiveIntensity: 1.6 }), x, 1.07, 0.4); s.rotation.x = -PI / 2 + 0.75; }
    // glass canopy, swung over the front of the cockpit
    const cg = new THREE.SphereGeometry(0.5, 32, 16, 0, PI * 2, 0, PI / 2); cg.scale(0.95, 0.62, 1.15); const can = add(cg, glass, 0, 0.98, 0.25); can.castShadow = false; can.renderOrder = 2;
    add(new THREE.TorusGeometry(0.47, 0.025, 6, 40), trim, 0, 0.99, 0.25).scale.set(1, 1.22, 1); g.children[g.children.length - 1].rotation.x = PI / 2;
    // wings: a swept shape extruded with soft edges
    const ws = new THREE.Shape(); ws.moveTo(0, 0.55); ws.lineTo(1.25, -0.05); ws.lineTo(1.32, -0.42); ws.lineTo(0, -0.62); ws.closePath();
    const wg = new THREE.ExtrudeGeometry(ws, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.03, bevelSegments: 2, curveSegments: 6 }); wg.rotateX(PI / 2); wg.translate(0, 0.02, 0);
    for (const s of [1, -1]) { const w = add(wg.clone(), hullM, s * 0.5, 0.6, -0.45); w.scale.x = s; w.rotation.z = s * 0.1;
      const tip = add(new THREE.SphereGeometry(0.05, 10, 8), std({ color: 0, emissive: s > 0 ? 0xff2a20 : 0x20ff60, emissiveIntensity: 2.5 }), s * 1.82, 0.78, -0.72); tip.castShadow = false; }
    // tail fin
    const fs = new THREE.Shape(); fs.moveTo(0, 0); fs.lineTo(0.62, 0); fs.lineTo(0.2, 0.62); fs.lineTo(0.02, 0.6); fs.closePath();
    const fg = new THREE.ExtrudeGeometry(fs, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }); fg.rotateY(-PI / 2); fg.translate(0.02, 0, 0);
    add(fg, trim, 0, 0.92, -1.45);
    // two engines with glowing nozzles and flames
    const flames = [];
    for (const s of [1, -1]) {
      const eg = new THREE.LatheGeometry([[0.001, 0.5], [0.12, 0.44], [0.18, 0.2], [0.2, -0.3], [0.17, -0.5], [0.001, -0.5]].reverse().map(p => new THREE.Vector2(p[0], p[1])), 24); eg.rotateX(PI / 2);
      add(eg, dark, s * 0.62, 0.62, -1.15); add(new THREE.TorusGeometry(0.17, 0.03, 6, 24), steel, s * 0.62, 0.62, -1.66);
      const noz = add(new THREE.CircleGeometry(0.15, 24), std({ color: 0, emissive: 0x6ad8ff, emissiveIntensity: 2.6 }), s * 0.62, 0.62, -1.655); noz.rotation.y = PI; noz.castShadow = false;
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x7ad8ff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
      fl.geometry.translate(0, -0.5, 0); fl.rotation.x = -PI / 2; fl.position.set(s * 0.62, 0.62, -1.68); g.add(fl); flames.push(fl);
    }
    // bogies: a frame under the hull with wheels running on and under each rail
    for (const z of [0.9, -0.9]) {
      add(new THREE.BoxGeometry(1.5, 0.12, 0.5), dark, 0, 0.3, z);
      for (const s of [1, -1]) {
        add(new THREE.BoxGeometry(0.14, 0.48, 0.6), dark, s * 0.78, 0.06, z);
        for (const y of [0.17, -0.17]) { const wh = add(new THREE.CylinderGeometry(0.075, 0.075, 0.08, 16), steel, s * 0.6, y, z); wh.rotation.z = PI / 2; }
        const side = add(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 14), steel, s * 0.71, 0, z); side.rotation.z = PI / 2;
      }
    }
    g.userData = { flames, hull };
    return g;
  }
  // flames grow with speed (forward) and come out of small front jets going backwards
  function tick(g, speed, t) { const f = g.userData.flames, k = Math.min(1, Math.abs(speed) / 40), j = 0.85 + Math.sin(t * 40) * 0.1; for (const fl of f) { fl.visible = speed > 0.5; fl.scale.set(0.8 + k * 0.4, (0.3 + k * 1.6) * j, 0.8 + k * 0.4); fl.material.opacity = 0.35 + k * 0.5; } }
  return { build, tick };
})();
