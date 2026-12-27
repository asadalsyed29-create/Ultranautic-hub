// Thrustwalker robots, built by hand from shapes: the player's walking thruster (legs, arms, a body, and a thruster
// head whose front is an LED display that shows its face) and the townsfolk robots, which share the same body plan
// with their own proportions, colours and hats. Faces are drawn dot by dot on the display.
const Bot = (() => {
  // ---------- shapes ----------
  // a box with rounded edges: a subdivided box whose points are pulled onto a rounded shell
  function rbox(w, h, d, r, seg = 4) {
    const g = new THREE.BoxGeometry(w, h, d, seg * 2, seg * 2, seg * 2), p = g.attributes.position, v = new THREE.Vector3(), n = new THREE.Vector3();
    const ix = w / 2 - r, iy = h / 2 - r, iz = d / 2 - r;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const c = new THREE.Vector3(Math.max(-ix, Math.min(ix, v.x)), Math.max(-iy, Math.min(iy, v.y)), Math.max(-iz, Math.min(iz, v.z)));
      n.subVectors(v, c); if (n.lengthSq() < 1e-9) n.set(0, 1, 0); n.normalize(); v.copy(c).addScaledVector(n, r); p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals(); return g;
  }
  const lathe = (pts, seg = 28) => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[0], q[1])), seg);
  const cyl = (rt, rb, h, seg = 20) => new THREE.CylinderGeometry(rt, rb, h, seg);
  const sph = (r, seg = 16) => new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.75 | 0));
  function M(geo, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; }
  const G = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (parent) parent.add(g); return g; };

  // ---------- shared materials ----------
  let base = null;
  function mats() {
    if (base) return base;
    const pt = Paint.enamel(21), dk = Paint.enamel(23), ht = Paint.heat(9);
    base = {
      coat: pt, steel: new THREE.MeshStandardMaterial({ color: 0x8a8f96, metalness: 0.8, roughness: 0.38, map: dk.map }),
      dark: new THREE.MeshStandardMaterial({ color: 0x3a3e44, metalness: 0.55, roughness: 0.55, map: dk.map, bumpMap: dk.bump, bumpScale: 0.04 }),
      rubber: new THREE.MeshStandardMaterial({ color: 0x24262a, metalness: 0, roughness: 0.92 }),
      chrome: new THREE.MeshStandardMaterial({ color: 0xd8dde2, metalness: 1, roughness: 0.16 }),
      bell: new THREE.MeshStandardMaterial({ map: ht.map, metalness: 0.85, roughness: 0.34, side: THREE.DoubleSide }),
      bezel: new THREE.MeshStandardMaterial({ color: 0x1c1f24, metalness: 0.4, roughness: 0.4 }),
      glassFuel: new THREE.MeshStandardMaterial({ color: 0xffb040, emissive: 0xff8a20, emissiveIntensity: 1.6, roughness: 0.2 }),
      gaugeBack: new THREE.MeshStandardMaterial({ color: 0x101214, roughness: 0.3, metalness: 0.2 }),
      hose: new THREE.MeshStandardMaterial({ color: 0x2c2e33, roughness: 0.7, metalness: 0.2 })
    };
    return base;
  }
  function coat(color, worn = 1) { const m = mats(); return new THREE.MeshStandardMaterial({ color, map: m.coat.map, bumpMap: m.coat.bump, bumpScale: 0.05 * worn, metalness: 0.2, roughness: 0.42 }); }

  // ---------- the LED face ----------
  const GW = 32, GH = 20, PX = 6;
  const COLORS = { cyan: '120,236,255', amber: '255,180,70', mint: '120,255,190', pink: '255,130,200', white: '240,246,255', gold: '255,214,90', sky: '130,180,255', violet: '196,140,255', red: '255,96,80', ice: '190,240,255', lime: '196,255,90', rose: '255,150,160' };
  // every face you can show: eye shape + colour. id -> [name, shape, colour]
  const FACES = {
    classic: ['Classic', 'round', 'cyan'],
    amber: ['Amber Tall', 'tall', 'amber'], mint: ['Mint Dots', 'dot', 'mint'], pink: ['Pink Wide', 'wide', 'pink'], blocky: ['White Blocks', 'square', 'white'], star: ['Gold Stars', 'star', 'gold'], cat: ['Sky Cat', 'cat', 'sky'],
    visor: ['Violet Visor', 'visor', 'violet'], ember: ['Ember Blocks', 'square', 'red'], frost: ['Frost Round', 'round', 'ice'], lime: ['Lime Tall', 'tall', 'lime'], rose: ['Rose Cat', 'cat', 'rose'], sun: ['Sun Visor', 'visor', 'gold']
  };
  function cells(expr, shape, t) {
    const on = new Uint8Array(GW * GH), set = (x, y) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < GW && y < GH) on[y * GW + x] = 1; };
    const ell = (cx, cy, rx, ry, cut) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (d <= 1.05 && (!cut || cut(x, y))) set(x, y); } };
    const ring = (cx, cy, r) => { for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const d = Math.hypot(x - cx, y - cy); if (d > r - 0.8 && d < r + 0.5) set(x, y); } };
    const line = (x0, y0, x1, y1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2 + 1; for (let i = 0; i <= n; i++) set(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); };
    const rect = (x0, y0, w, h, cut) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (!cut || cut(x, y)) set(x, y); };
    const eye = (cx, cy, side, cut) => {
      if (shape === 'round') ell(cx, cy, 3, 3.6, cut);
      else if (shape === 'tall') rect(cx - 1, cy - 4, 3, 9, cut);
      else if (shape === 'square') rect(cx - 3, cy - 3, 7, 7, cut);
      else if (shape === 'dot') ell(cx, cy + 1, 1.7, 1.7, cut);
      else if (shape === 'wide') ell(cx, cy + 1, 4.4, 2.4, cut);
      else if (shape === 'cat') ell(cx, cy, 2.6, 4, (x, y) => Math.abs(x - cx) > 0.6 && (!cut || cut(x, y)));
      else if (shape === 'star') { line(cx - 3, cy, cx + 3, cy); line(cx, cy - 3, cx, cy + 3); line(cx - 2, cy - 2, cx + 2, cy + 2); line(cx - 2, cy + 2, cx + 2, cy - 2); }
      else if (shape === 'visor') { if (side < 0) rect(5, cy - 1, 22, 4, cut); }
    };
    const L = 10, R = 21, E = 7;
    const mouth = kind => {
      if (kind === 'smile') { for (let x = -3; x <= 3; x++) set(15.5 + x, 16 - Math.round(x * x / 5)); }
      else if (kind === 'big') { for (let x = -4; x <= 4; x++) set(15.5 + x, 14); for (let x = -3; x <= 3; x++) set(15.5 + x, 17 - Math.round(x * x / 4)); for (let x = -3; x <= 3; x++) for (let y = 15; y < 17 - Math.round(x * x / 4); y++) set(15.5 + x, y); }
      else if (kind === 'flat') line(13, 15, 18, 15);
      else if (kind === 'o') ring(15.5, 15, 1.6);
      else if (kind === 'open') ell(15.5, 15, 2.5, 1.6);
      else if (kind === 'sad') { for (let x = -3; x <= 3; x++) set(15.5 + x, 15 + Math.round(x * x / 5)); }
      else if (kind === 'wave') { for (let x = -4; x <= 4; x++) set(15.5 + x, 15 + (x % 2 ? 1 : 0)); }
    };
    switch (expr) {
      case 'blink': line(L - 3, E + 1, L + 3, E + 1); line(R - 3, E + 1, R + 3, E + 1); mouth('smile'); break;
      case 'happy': for (const c of [L, R]) { line(c - 3, E + 2, c, E - 1); line(c, E - 1, c + 3, E + 2); } mouth('big'); break;
      case 'wow': ring(L, E, 3.4); ring(R, E, 3.4); mouth('o'); break;
      case 'focus': eye(L, E + 1, -1, (x, y) => y >= E - 2 + (x - (L - 3)) * 0.6); eye(R, E + 1, 1, (x, y) => y >= E - 2 + ((R + 3) - x) * 0.6); mouth('flat'); break;
      case 'dizzy': for (const c of [L, R]) { line(c - 2.5, E - 2.5, c + 2.5, E + 2.5); line(c - 2.5, E + 2.5, c + 2.5, E - 2.5); } mouth('wave'); break;
      case 'sleepy': eye(L, E, -1, (x, y) => y >= E + 1); eye(R, E, 1, (x, y) => y >= E + 1); line(26, 2, 29, 2); line(29, 2, 26, 5); line(26, 5, 29, 5); mouth('flat'); break;
      case 'love': for (const c of [L, R]) { ell(c - 1.5, E - 1, 1.7, 1.6); ell(c + 1.5, E - 1, 1.7, 1.6); for (let y = 0; y < 4; y++) line(c - 3 + y, E + y, c + 3 - y, E + y); } mouth('big'); break;
      case 'sad': eye(L, E + 1, -1, (x, y) => y >= E - 1 + ((L + 3) - x) * 0.5); eye(R, E + 1, 1, (x, y) => y >= E - 1 + (x - (R - 3)) * 0.5); mouth('sad'); break;
      case 'talk': eye(L, E, -1); eye(R, E, 1); mouth(Math.floor(t * 8) % 2 ? 'open' : 'smile'); break;
      default: eye(L, E, -1); eye(R, E, 1); mouth('smile');
    }
    return on;
  }
  const grid = () => Paint.screenGrid(GW * PX, GH * PX, PX);
  let gridC = null;
  function drawFace(ctx, expr, faceId, t = 0) {
    const f = FACES[faceId] || FACES.classic, col = COLORS[f[2]], on = cells(expr, f[1], t);
    if (!gridC) gridC = grid(); ctx.drawImage(gridC, 0, 0);
    ctx.save(); ctx.shadowColor = `rgba(${col},0.9)`; ctx.shadowBlur = 7; ctx.fillStyle = `rgb(${col})`;
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (on[y * GW + x]) { ctx.beginPath(); ctx.arc(x * PX + PX / 2, y * PX + PX / 2, PX * 0.42, 0, 6.28); ctx.fill(); }
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.beginPath(); ctx.ellipse(GW * PX * 0.3, GH * PX * 0.15, GW * PX * 0.35, GH * PX * 0.12, -0.15, 0, 6.28); ctx.fill();
  }
  // a little picture of a face (menus)
  function facePic(faceId, expr = 'idle', scale = 1) { const c = document.createElement('canvas'); c.width = GW * PX * scale; c.height = GH * PX * scale; const x = c.getContext('2d'); x.scale(scale, scale); drawFace(x, expr, faceId); return c; }

  // ---------- the body ----------
  // o: { paint, trim, face, s (size), legs, armLen, head ('thruster'|'dome'|'box'|'tall'), hat, npc }
  function make(o = {}) {
    const m = mats(), s = o.s || 1, paintM = coat(o.paint || 0xe07a3a), trimM = coat(o.trim || 0xf1ede2, 0.6);
    const root = G(), body = G(root), legL = o.legs || 1, aL = o.armLen || 1;
    const shinL = 0.34 * legL, thighL = 0.32 * legL, footH = 0.1, hipY = footH + shinL + thighL + 0.02;
    body.position.y = hipY;
    // pelvis + waist
    M(rbox(0.38, 0.16, 0.28, 0.025, 2), m.dark, 0, 0.02, 0, body);
    const torso = G(body, 0, 0.1, 0);
    M(cyl(0.12, 0.14, 0.12, 16), m.steel, 0, 0.04, 0, torso); // waist joint
    const chest = M(rbox(0.6 * (o.wide || 1), 0.5, 0.42, 0.035, 2), paintM, 0, 0.34, 0, torso);
    // trim band and chest plate with the fuel gauge (shows how much fuel you've gathered in this world)
    M(rbox(0.62 * (o.wide || 1), 0.07, 0.44, 0.012, 1), m.dark, 0, 0.16, 0, torso);
    M(rbox(0.3, 0.24, 0.06, 0.012, 1), m.bezel, 0, 0.38, 0.2, torso);
    for (const [sx, sy] of [[-0.125, 0.1], [0.125, 0.1], [-0.125, -0.1], [0.125, -0.1]]) M(cyl(0.012, 0.012, 0.012, 6), m.steel, sx, 0.38 + sy, 0.234, torso).rotation.x = Math.PI / 2;
    const gaugeBack = M(new THREE.PlaneGeometry(0.22, 0.16), m.gaugeBack, 0, 0.38, 0.238, torso);
    const fuel = M(new THREE.PlaneGeometry(0.22, 0.16), m.glassFuel.clone(), 0, 0.38, 0.242, torso); fuel.castShadow = false;
    for (const x of [-0.11, 0.11]) M(cyl(0.012, 0.012, 0.2, 6), m.chrome, x, 0.38, 0.235, torso);
    // back: twin fuel tanks with hoses up to the head
    const back = G(torso, 0, 0.34, -0.24);
    for (const x of [-0.12, 0.12]) { M(lathe([[0, -0.2], [0.07, -0.19], [0.085, -0.15], [0.085, 0.15], [0.07, 0.19], [0, 0.2]], 18), trimM, x, 0, 0, back); M(cyl(0.088, 0.088, 0.03, 18), m.dark, x, 0.08, 0, back); M(cyl(0.088, 0.088, 0.03, 18), m.dark, x, -0.08, 0, back); }
    for (const x of [-0.12, 0.12]) { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(x, 0.2, 0), new THREE.Vector3(x * 0.9, 0.34, 0.02), new THREE.Vector3(x * 0.6, 0.46, 0.14)]); M(new THREE.TubeGeometry(c, 12, 0.02, 8), m.hose, 0, 0, 0, back); }
    // neck: a ribbed hose
    const neck = G(torso, 0, 0.6, 0);
    for (let i = 0; i < 3; i++) M(new THREE.TorusGeometry(0.07, 0.022, 8, 16), m.dark, 0, i * 0.035, 0, neck).rotation.x = Math.PI / 2;
    // ---------- head ----------
    const head = G(neck, 0, 0.1, 0), kind = o.head || 'thruster';
    let screen = null, flame = null, nozzle = null, hw = 0.62, hh = 0.44;
    if (kind === 'thruster' || kind === 'box' || kind === 'tall') {
      if (kind === 'tall') { hw = 0.46; hh = 0.56; } if (kind === 'box') { hw = 0.56; hh = 0.4; }
      if (kind === 'thruster') {
        // an engine casing: a short steel drum with chamfered rims, two bolted bands and a filler cap on top
        const prof = [[0, 0], [0.27, 0], [0.3, 0.015], [0.31, 0.045], [0.31, 0.455], [0.3, 0.485], [0.25, 0.5], [0, 0.5]];
        const cas = M(lathe(prof, 40), paintM, 0, 0, 0, head); cas.scale.z = 0.9; hh = 0.5;
        for (const y of [0.075, 0.425]) {
          const band = M(cyl(0.318, 0.318, 0.04, 40, 1, true), m.dark, 0, y, 0, head); band.scale.z = 0.9;
          for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2 + 0.22; if (Math.abs(Math.sin(a)) < 0.12 && Math.cos(a) > 0) continue; M(sph(0.011, 6), m.steel, Math.sin(a) * 0.322, y, Math.cos(a) * 0.322 * 0.9, head); }
        }
        M(cyl(0.07, 0.08, 0.05, 6), m.dark, 0, 0.52, -0.05, head); M(cyl(0.05, 0.05, 0.03, 16), m.steel, 0, 0.555, -0.05, head);
      } else {
        M(rbox(hw, hh, 0.5, 0.13, 4), paintM, 0, hh / 2, 0, head);
        M(rbox(hw + 0.02, 0.06, 0.52, 0.03, 2), trimM, 0, hh - 0.02, 0, head);
      }
      // screen: bezel + glowing display
      M(rbox(hw * 0.76, hh * 0.58, kind === 'thruster' ? 0.13 : 0.06, kind === 'thruster' ? 0.014 : 0.028, kind === 'thruster' ? 1 : 3), m.bezel, 0, hh * 0.5, kind === 'thruster' ? 0.235 : 0.24, head);
      if (kind === 'thruster') for (const [sx, sy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) M(cyl(0.013, 0.013, 0.012, 6), m.steel, sx * hw * 0.35, hh * 0.5 + sy * hh * 0.25, 0.302, head).rotation.x = Math.PI / 2;
      const c = document.createElement('canvas'); c.width = GW * PX; c.height = GH * PX; const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
      const sm = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 1.25, roughness: 0.12, metalness: 0.1 });
      screen = M(new THREE.PlaneGeometry(hw * 0.64, hh * 0.46), sm, 0, hh * 0.5, kind === 'thruster' ? 0.302 : 0.282, head); screen.castShadow = false; screen.userData = { c, t, ctx: c.getContext('2d'), expr: '', faceId: '' };
      // side intakes: little fans in rings
      for (const sx of [-1, 1]) {
        const ear = G(head, sx * (kind === 'thruster' ? 0.33 : hw / 2 + 0.01), hh * 0.5, -0.02); ear.rotation.z = sx * Math.PI / 2;
        M(cyl(0.1, 0.1, 0.05, 20), m.dark, 0, 0.0, 0, ear); M(new THREE.TorusGeometry(0.1, 0.018, 8, 20), m.chrome, 0, 0.026, 0, ear).rotation.x = Math.PI / 2;
        const fan = G(ear, 0, 0.03, 0); for (let k = 0; k < 6; k++) { const b = M(new THREE.BoxGeometry(0.075, 0.006, 0.026), m.steel, 0, 0, 0, fan); b.rotation.y = k * Math.PI / 3; b.position.set(Math.cos(k * Math.PI / 3) * 0.04, 0, -Math.sin(k * Math.PI / 3) * 0.04); b.rotation.x = 0.4; }
        ear.userData.fan = fan; head.userData['fan' + sx] = fan;
      }
      if (kind === 'thruster') {
        // the thruster: a collar and a bell nozzle at the back of the head, pointing down and back
        nozzle = G(head, 0, hh * 0.5, -0.27); nozzle.rotation.x = 1.05; nozzle.scale.setScalar(1.15);
        M(cyl(0.13, 0.15, 0.08, 24), m.dark, 0, 0.0, 0, nozzle); M(new THREE.TorusGeometry(0.135, 0.02, 8, 24), m.chrome, 0, 0.04, 0, nozzle).rotation.x = Math.PI / 2;
        M(lathe([[0.11, 0.02], [0.09, -0.05], [0.11, -0.12], [0.17, -0.25], [0.25, -0.38], [0.26, -0.39]], 32), m.bell, 0, 0, 0, nozzle);
        // the flame: two nested cones, white-hot inside, orange-blue outside; scaled by thrust
        flame = G(nozzle, 0, -0.38, 0);
        const fo = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xff7a30, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        fo.position.y = -0.45; fo.rotation.x = Math.PI; flame.add(fo);
        const fi = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.55, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        fi.position.y = -0.28; fi.rotation.x = Math.PI; flame.add(fi);
        const ring = new THREE.Mesh(new THREE.CircleGeometry(0.19, 24), new THREE.MeshBasicMaterial({ color: 0x80b8ff, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        ring.rotation.x = Math.PI / 2; flame.add(ring);
        flame.visible = false; flame.userData = { fo, fi, ring };
      }
    } else if (kind === 'dome') {
      M(lathe([[0, 0], [0.26, 0], [0.28, 0.08], [0.27, 0.2], [0.2, 0.32], [0.1, 0.37], [0, 0.38]], 28), paintM, 0, 0, 0, head);
      M(rbox(0.34, 0.2, 0.06, 0.028, 3), m.bezel, 0, 0.17, 0.25, head);
      const c = document.createElement('canvas'); c.width = GW * PX; c.height = GH * PX; const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
      screen = M(new THREE.PlaneGeometry(0.3, 0.18), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 1.2, roughness: 0.12 }), 0, 0.17, 0.29, head); screen.castShadow = false; screen.userData = { c, t, ctx: c.getContext('2d'), expr: '', faceId: '' };
      hh = 0.38; hw = 0.56;
    }
    // hats for the townsfolk
    if (o.hat) hat(o.hat, head, hh, hw, m);
    // ---------- arms ----------
    const arms = [];
    for (const sx of [-1, 1]) {
      const sh = G(torso, sx * (0.33 * (o.wide || 1)), 0.5, 0);
      M(sph(0.085, 14), m.steel, 0, 0, 0, sh); M(rbox(0.16, 0.12, 0.2, 0.018, 1), paintM, sx * 0.02, 0.03, 0, sh); // shoulder cap
      const up = G(sh, sx * 0.03, -0.02, 0);
      M(cyl(0.05, 0.045, 0.22 * aL, 12), m.dark, 0, -0.11 * aL, 0, up);
      const el = G(up, 0, -0.23 * aL, 0); M(sph(0.055, 12), m.steel, 0, 0, 0, el);
      M(rbox(0.11, 0.24 * aL, 0.11, 0.016, 1), trimM, 0, -0.12 * aL, 0, el);
      const hand = G(el, 0, -0.26 * aL, 0);
      M(rbox(0.09, 0.07, 0.08, 0.025, 2), m.dark, 0, -0.02, 0, hand);
      const fingers = [];
      for (const [fx, fz, ry] of [[-0.03, 0.03, 0], [0.03, 0.03, 0], [0, -0.04, Math.PI]]) { const f = G(hand, fx, -0.05, fz); f.rotation.y = ry; M(cyl(0.016, 0.013, 0.08, 8), m.steel, 0, -0.04, 0, f); M(sph(0.016, 8), m.steel, 0, -0.08, 0, f); fingers.push(f); }
      arms.push({ sh, up, el, hand, fingers, sx });
    }
    // ---------- legs ----------
    const legs = [];
    for (const sx of [-1, 1]) {
      const hip = G(body, sx * 0.12, -0.02, 0);
      M(sph(0.075, 12), m.steel, 0, 0, 0, hip);
      M(rbox(0.14, thighL, 0.15, 0.018, 1), paintM, 0, -thighL / 2, 0, hip);
      const knee = G(hip, 0, -thighL, 0); M(sph(0.07, 12), m.steel, 0, 0, 0, knee);
      M(rbox(0.12, 0.08, 0.04, 0.02, 2), m.dark, 0, 0, 0.065, knee); // knee guard
      M(cyl(0.055, 0.045, shinL, 12), m.dark, 0, -shinL / 2, 0, knee);
      const ankle = G(knee, 0, -shinL, 0);
      M(rbox(0.16, footH, 0.28, 0.016, 1), trimM, 0, -footH / 2 + 0.01, 0.04, ankle);
      M(rbox(0.17, 0.03, 0.29, 0.012, 1), m.rubber, 0, -footH + 0.02, 0.04, ankle);
      legs.push({ hip, knee, ankle, sx });
    }
    root.scale.setScalar(s);
    const B = { root, body, torso, head, neck, arms, legs, screen, flame, nozzle, fuel, paintM, trimM, hipY, phase: Math.random() * 6, blinkT: 2 + Math.random() * 3, face: o.face || 'classic', expr: 'idle', exprT: 0, talkT: 0, height: (hipY + 0.1 + 0.6 + 0.1 + hh) * s, s };
    setFace(B, 'idle'); setFuel(B, 0);
    return B;
  }
  function hat(kind, head, hh, hw, m) {
    const top = hh + 0.005;
    if (kind === 'straw') { const g = G(head, 0, top, 0); M(cyl(0.42, 0.44, 0.03, 28), coat(0xd8b46a, 0.4), 0, 0, 0, g); M(cyl(0.22, 0.25, 0.16, 24), coat(0xd8b46a, 0.4), 0, 0.09, 0, g); M(cyl(0.252, 0.252, 0.04, 24), coat(0xa83a2a, 0.3), 0, 0.03, 0, g); }
    else if (kind === 'helmet') { const g = G(head, 0, top - 0.02, 0); M(lathe([[0, 0.2], [0.18, 0.18], [0.3, 0.08], [0.34, 0.0], [0.4, -0.01], [0.4, 0.01], [0, 0.01]], 24), coat(0xe8c030, 0.8), 0, 0, 0, g); const lamp = M(cyl(0.06, 0.07, 0.06, 16), m.chrome, 0, 0.1, 0.25, g); lamp.rotation.x = Math.PI / 2; M(new THREE.CircleGeometry(0.05, 16), new THREE.MeshBasicMaterial({ color: 0xfff4c0 }), 0, 0.1, 0.282, g); }
    else if (kind === 'beanie') { const g = G(head, 0, top - 0.06, 0); M(lathe([[0.3, 0], [0.31, 0.06], [0.28, 0.14], [0.2, 0.22], [0.1, 0.26], [0, 0.27]], 24), coat(0xc0402e, 0.2), 0, 0, 0, g); M(cyl(0.32, 0.32, 0.08, 24), coat(0xf0e8d8, 0.2), 0, 0.03, 0, g); M(sph(0.08, 12), coat(0xf0e8d8, 0.2), 0, 0.3, 0, g); }
    else if (kind === 'cap') { const g = G(head, 0, top - 0.02, 0); M(lathe([[0.27, 0], [0.26, 0.08], [0.2, 0.14], [0, 0.16]], 24), coat(0x2e5a8a, 0.3), 0, 0, 0, g); const v = M(cyl(0.2, 0.2, 0.02, 20, 1), coat(0x2e5a8a, 0.3), 0, 0.01, 0.22, g); v.scale.z = 0.7; }
    else if (kind === 'goggles') { const g = G(head, 0, top - 0.1, 0); M(new THREE.TorusGeometry(hw * 0.52, 0.025, 8, 28), m.rubber, 0, 0, 0, g).rotation.x = Math.PI / 2; for (const x of [-0.1, 0.1]) { const l = M(cyl(0.07, 0.07, 0.05, 16), m.chrome, x, 0.03, 0.26, g); l.rotation.x = Math.PI / 2; } }
    else if (kind === 'chef') { const g = G(head, 0, top, 0); M(cyl(0.24, 0.24, 0.12, 24), coat(0xf6f4ee, 0.1), 0, 0.06, 0, g); for (let k = 0; k < 6; k++) M(sph(0.12, 12), coat(0xf6f4ee, 0.1), Math.cos(k) * 0.12, 0.2, Math.sin(k) * 0.12, g); }
    else if (kind === 'scarf') { const g = G(head, 0, -0.08, 0); M(new THREE.TorusGeometry(0.16, 0.06, 10, 20), coat(0x3a8a6a, 0.2), 0, 0, 0, g).rotation.x = Math.PI / 2; }
  }
  function setFace(B, expr, faceId) {
    if (!B.screen) return; const u = B.screen.userData; faceId = faceId || B.face;
    if (u.expr === expr && u.faceId === faceId && expr !== 'talk') return; u.expr = expr; u.faceId = faceId;
    drawFace(u.ctx, expr, faceId, B.talkT); u.t.needsUpdate = true;
  }
  function setFuel(B, f) { if (!B.fuel) return; f = Math.max(0.02, Math.min(1, f)); B.fuel.scale.y = f; B.fuel.position.y = 0.38 - 0.08 * (1 - f); }
  function setPaint(B, col) { B.paintM.color.set(col); }
  const ease = (cur, to, k) => cur + (to - cur) * k;
  // st: { speed 0..1, air, vy, hover, dash, carry, wave, sit, look, thrust 0..1 }
  function tick(B, dt, st, t) {
    const k = Math.min(1, dt * 12), sp = st.speed || 0;
    B.phase += dt * (3 + sp * 8.5);
    const ph = B.phase, sw = Math.sin(ph), cw = Math.cos(ph);
    const [L, R] = B.legs, [AL, AR] = B.arms;
    let lean = 0, bob = 0;
    if (st.dive) {
      // diving flat out: the whole robot tips forward from the hips, arms out in front, legs straight behind
      const kd = Math.min(1, dt * 14);
      for (const a of B.arms) { a.sh.rotation.x = ease(a.sh.rotation.x, -2.95, kd); a.sh.rotation.z = ease(a.sh.rotation.z, a.sx * 0.18, kd); a.el.rotation.x = ease(a.el.rotation.x, -0.1, kd); }
      B.legs.forEach((g, i) => { g.hip.rotation.x = ease(g.hip.rotation.x, 0.12 + (i ? 0.08 : -0.04), kd); g.knee.rotation.x = ease(g.knee.rotation.x, 0.15, kd); g.ankle.rotation.x = ease(g.ankle.rotation.x, 0.5, kd); });
      lean = 0;
    } else if (st.hang) {
      // hanging by the hands from a ledge, legs dangling
      const kh = Math.min(1, dt * 16);
      for (const a of B.arms) { a.sh.rotation.x = ease(a.sh.rotation.x, -2.95, kh); a.sh.rotation.z = ease(a.sh.rotation.z, a.sx * 0.3, kh); a.el.rotation.x = ease(a.el.rotation.x, -0.15, kh); }
      B.legs.forEach((g, i) => { const w = Math.sin(t * 2.2 + i * 0.8) * 0.12; g.hip.rotation.x = ease(g.hip.rotation.x, -0.15 + w, kh); g.knee.rotation.x = ease(g.knee.rotation.x, 0.35 - w, kh); g.ankle.rotation.x = ease(g.ankle.rotation.x, 0.3, kh); });
      lean = 0.05;
    } else if (st.climb) {
      // scrambling up a wall: hands reach up one after the other, knees kick in turn
      const c = t * 11, kc = Math.min(1, dt * 22), sliding = st.climb === 'slide';
      B.arms.forEach((a, i) => { const ph = Math.sin(c + i * Math.PI); a.sh.rotation.x = ease(a.sh.rotation.x, sliding ? -2.75 : -2.55 + ph * 0.6, kc); a.sh.rotation.z = ease(a.sh.rotation.z, a.sx * (sliding ? 0.45 : 0.22), kc); a.el.rotation.x = ease(a.el.rotation.x, sliding ? -0.25 : -0.55 - ph * 0.45, kc); });
      B.legs.forEach((g, i) => { const ph = Math.sin(c + i * Math.PI + Math.PI); g.hip.rotation.x = ease(g.hip.rotation.x, sliding ? -0.45 : -0.85 + ph * 0.6, kc); g.knee.rotation.x = ease(g.knee.rotation.x, sliding ? 0.8 : 1.25 - ph * 0.55, kc); g.ankle.rotation.x = ease(g.ankle.rotation.x, 0.3, kc); });
      lean = sliding ? 0.12 : 0.22;
    } else if (st.air) {
      const up = st.vy > 0;
      for (const [g, sgn] of [[L, 1], [R, -1]]) { g.hip.rotation.x = ease(g.hip.rotation.x, st.hover ? 0.15 * sgn : up ? -0.7 : -0.2, k); g.knee.rotation.x = ease(g.knee.rotation.x, st.hover ? 0.25 : up ? 1.1 : 0.4, k); g.ankle.rotation.x = ease(g.ankle.rotation.x, st.hover ? 0.4 : 0.2, k); }
      for (const a of B.arms) { a.sh.rotation.x = ease(a.sh.rotation.x, st.dash ? 1.2 : st.carry ? -1.3 : up ? -2.4 : -0.6, k); a.sh.rotation.z = ease(a.sh.rotation.z, a.sx * (st.hover ? 1.2 : 0.35), k); a.el.rotation.x = ease(a.el.rotation.x, st.carry ? -0.9 : -0.4, k); }
      lean = st.dash ? 0.6 : 0.1;
    } else if (st.sit) {
      for (const g of [L, R]) { g.hip.rotation.x = ease(g.hip.rotation.x, -1.5, k); g.knee.rotation.x = ease(g.knee.rotation.x, 1.5, k); g.ankle.rotation.x = ease(g.ankle.rotation.x, 0, k); }
      for (const a of B.arms) { a.sh.rotation.x = ease(a.sh.rotation.x, -0.4, k); a.sh.rotation.z = ease(a.sh.rotation.z, a.sx * 0.15, k); a.el.rotation.x = ease(a.el.rotation.x, -0.6, k); }
    } else {
      const a = 0.75 * sp, kn = 1.1 * sp;
      L.hip.rotation.x = ease(L.hip.rotation.x, -sw * a, k); R.hip.rotation.x = ease(R.hip.rotation.x, sw * a, k);
      L.knee.rotation.x = ease(L.knee.rotation.x, Math.max(0, -cw) * kn + 0.05, k); R.knee.rotation.x = ease(R.knee.rotation.x, Math.max(0, cw) * kn + 0.05, k);
      L.ankle.rotation.x = ease(L.ankle.rotation.x, sw * 0.3 * sp, k); R.ankle.rotation.x = ease(R.ankle.rotation.x, -sw * 0.3 * sp, k);
      if (st.carry) { for (const a2 of B.arms) { a2.sh.rotation.x = ease(a2.sh.rotation.x, -1.25, k); a2.sh.rotation.z = ease(a2.sh.rotation.z, a2.sx * 0.12, k); a2.el.rotation.x = ease(a2.el.rotation.x, -0.85, k); } }
      else if (st.wave) { AR.sh.rotation.z = ease(AR.sh.rotation.z, 2.6 + Math.sin(t * 9) * 0.3, k); AR.sh.rotation.x = ease(AR.sh.rotation.x, 0, k); AR.el.rotation.x = ease(AR.el.rotation.x, -0.3, k); AL.sh.rotation.x = ease(AL.sh.rotation.x, 0, k); AL.sh.rotation.z = ease(AL.sh.rotation.z, -0.12, k); }
      else { AL.sh.rotation.x = ease(AL.sh.rotation.x, sw * 0.8 * sp, k); AR.sh.rotation.x = ease(AR.sh.rotation.x, -sw * 0.8 * sp, k); for (const a2 of B.arms) { a2.sh.rotation.z = ease(a2.sh.rotation.z, a2.sx * (0.12 + (1 - sp) * 0.04 * Math.sin(t * 1.6)), k); a2.el.rotation.x = ease(a2.el.rotation.x, -0.25 - sp * 0.4, k); } }
      bob = Math.abs(cw) * 0.05 * sp + (1 - sp) * Math.sin(t * 2) * 0.008;
      lean = sp * 0.12;
    }
    B.body.position.y = B.hipY + bob - (st.sit ? 0.32 : 0);
    B.body.rotation.x = ease(B.body.rotation.x, st.dive ? 1.4 : st.fly ? 0.8 : 0, Math.min(1, dt * 12));
    if (st.fly) for (const a of B.arms) { a.sh.rotation.x = ease(a.sh.rotation.x, 0.5, k); a.sh.rotation.z = ease(a.sh.rotation.z, a.sx * 0.25, k); }
    if (st.dive === 'slide') B.body.position.y = 0.3;
    // rolled up into a ball: knees to the chest, arms hugging them, head tucked, the whole robot tumbling forward
    if (st.roll > 0 || st.rolled) {
      const kr = Math.min(1, dt * 20);
      B.legs.forEach(g => { g.hip.rotation.x = ease(g.hip.rotation.x, -2.3, kr); g.knee.rotation.x = ease(g.knee.rotation.x, 2.5, kr); g.ankle.rotation.x = ease(g.ankle.rotation.x, 0.4, kr); });
      for (const a of B.arms) { a.sh.rotation.x = ease(a.sh.rotation.x, -0.9, kr); a.sh.rotation.z = ease(a.sh.rotation.z, -a.sx * 0.15, kr); a.el.rotation.x = ease(a.el.rotation.x, -1.9, kr); }
      B.rollA = (B.rollA || 0) + dt * (st.roll || 0) / 0.55;
      const a = B.rollA, c = 0.32; B.body.rotation.x = a; B.body.position.y = 0.6 - c * Math.cos(a); B.body.position.z = -c * Math.sin(a);
    } else if (B.rollA) { B.body.position.z = 0; B.body.rotation.x = 0; B.rollA = 0; }
    // cheering: both arms thrown up over the head, pumping, with a little bounce
    if (st.cheer) { const pump = Math.sin(t * 11); for (const a of B.arms) { a.sh.rotation.x = ease(a.sh.rotation.x, -2.75 + pump * 0.22, k); a.sh.rotation.z = ease(a.sh.rotation.z, a.sx * 0.45, k); a.el.rotation.x = ease(a.el.rotation.x, -0.25 - pump * 0.2, k); } B.body.position.y += Math.abs(Math.sin(t * 5.5)) * 0.06; }
    B.torso.rotation.x = ease(B.torso.rotation.x, lean, k);
    B.head.rotation.x = ease(B.head.rotation.x, st.look ? st.look : -lean * 0.6 + (sp < 0.1 && !st.air ? Math.sin(t * 0.7) * 0.05 : 0), k);
    if (st.roll > 0 || st.rolled) { B.torso.rotation.x = ease(B.torso.rotation.x, 0.75, Math.min(1, dt * 20)); B.head.rotation.x = ease(B.head.rotation.x, 0.5, Math.min(1, dt * 20)); }
    B.head.rotation.y = ease(B.head.rotation.y, st.turn || (sp < 0.1 && !st.air ? Math.sin(t * 0.37) * 0.25 : 0), k * 0.4);
    if (B.head.userData.fan1) { B.head.userData.fan1.rotation.y += dt * (6 + 30 * (st.thrust || 0)); B.head.userData['fan-1'].rotation.y -= dt * (6 + 30 * (st.thrust || 0)); }
    // the flame
    if (B.flame) {
      const th = st.thrust || 0; B.flame.visible = th > 0.02;
      if (B.flame.visible) { const f = B.flame.userData, fl = 0.85 + Math.random() * 0.3; B.flame.scale.set(0.7 + th * 0.4, th * fl * 1.4, 0.7 + th * 0.4); f.fo.material.opacity = 0.35 + th * 0.3; }
    }
    // face: blinking, and expressions that wear off
    B.talkT += dt;
    if (B.exprT > 0) { B.exprT -= dt; if (B.exprT <= 0) B.expr = 'idle'; }
    B.blinkT -= dt; let e = B.expr;
    if (e === 'idle' && B.blinkT < 0.12) e = 'blink'; if (B.blinkT < 0) B.blinkT = 2 + Math.random() * 4;
    if (st.face) e = st.face;
    setFace(B, e);
  }
  function show(B, expr, secs = 1.5) { B.expr = expr; B.exprT = secs; }
  return { make, tick, setFace, setFuel, setPaint, show, facePic, FACES, COLORS, rbox, lathe, coat, mats };
})();
