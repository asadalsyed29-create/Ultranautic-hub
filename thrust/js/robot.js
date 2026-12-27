// Thrustwalker robots: you and everyone you meet. Rounded painted parts, a screen for a face drawn live on a
// canvas, a thruster bell on the back of the head that fires down when you hover or double jump, and a
// ball shell you curl up into to roll.
const Robot = (() => {
  // face styles (face chips unlock more); each draws eyes and a mouth for an expression
  const FACES = {
    classic: ['Classic', '#7af0ff'], amber: ['Amber', '#ffc04a'], mint: ['Mint', '#7cf0a8'], rose: ['Rose', '#ff8ab8'],
    sky: ['Sky', '#8ab8ff'], lime: ['Lime', '#c8f060'], violet: ['Violet', '#c09aff'], ice: ['Ice', '#d8f4ff'], gold: ['Gold', '#ffe070'], ember: ['Ember', '#ff7a4a']
  };
  const g0 = new THREE.SphereGeometry(1, 16, 12);
  function M(geo, mt, x, y, z, parent) { const m = new THREE.Mesh(geo, mt); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; }
  function G(parent, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
  const std = o => Art.Q === 'high' ? new THREE.MeshStandardMaterial(o) : new THREE.MeshLambertMaterial({ color: o.color, map: o.map, emissive: o.emissive, emissiveMap: o.emissiveMap });
  let shared = null;
  function mats() {
    if (shared) return shared;
    shared = {
      dark: std({ color: 0x2a2d33, roughness: 0.6, metalness: 0.3 }), joint: std({ color: 0x55595f, roughness: 0.4, metalness: 0.6 }),
      steel: std({ color: 0xb8bec6, roughness: 0.3, metalness: 0.8 }), rubber: std({ color: 0x24262a, roughness: 0.9 }),
      bezel: std({ color: 0x1b1d21, roughness: 0.35, metalness: 0.2 }), nozzle: std({ color: 0x8a8f96, roughness: 0.35, metalness: 0.85 }),
      flame: new THREE.MeshBasicMaterial({ color: 0xffb050, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }),
      core: new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending })
    };
    return shared;
  }
  function coat(col, rough = 0.5) { return std({ color: new THREE.Color(col), roughness: rough, metalness: 0.15 }); }
  // the face: a small canvas, redrawn when the expression changes
  function drawFace(ctx, style, expr, t, blink) {
    const W = ctx.canvas.width, H = ctx.canvas.height, col = (FACES[style] || FACES.classic)[1];
    ctx.fillStyle = '#0d1418'; ctx.fillRect(0, 0, W, H);
    // faint scan lines so it reads as a screen
    ctx.fillStyle = 'rgba(255,255,255,0.035)'; for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
    ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.shadowColor = col; ctx.shadowBlur = 6;
    const ex = W * 0.3, ey = H * 0.42, gap = W * 0.4, ew = W * 0.1, eh = H * 0.26;
    const eye = (x, y) => {
      if (blink || expr === 'happy' || expr === 'love' && false) { ctx.lineWidth = 5; ctx.beginPath(); if (blink) { ctx.moveTo(x - ew, y); ctx.lineTo(x + ew, y); } else { ctx.moveTo(x - ew, y + 3); ctx.quadraticCurveTo(x, y - eh * 0.9, x + ew, y + 3); } ctx.stroke(); return; }
      if (expr === 'dizzy') { ctx.lineWidth = 4; ctx.beginPath(); for (let a = 0; a < 12; a += 0.3) { const rr = a * 1.3; ctx.lineTo(x + Math.cos(a + t * 6) * rr, y + Math.sin(a + t * 6) * rr); } ctx.stroke(); return; }
      if (expr === 'love') { ctx.beginPath(); const s = ew * 1.1; ctx.moveTo(x, y + s * 0.9); ctx.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.6, y - s * 1.4, x, y - s * 0.4); ctx.bezierCurveTo(x + s * 0.6, y - s * 1.4, x + s * 1.6, y - s * 0.2, x, y + s * 0.9); ctx.fill(); return; }
      const k = expr === 'wow' ? 1.25 : expr === 'focus' ? 0.6 : 1; ctx.beginPath(); ctx.ellipse(x, y, ew * (expr === 'wow' ? 1.2 : 1), eh / 2 * k, 0, 0, 7); ctx.fill();
      if (style === 'gold' || style === 'violet') { ctx.fillStyle = '#0d1418'; ctx.beginPath(); ctx.arc(x + 2, y - 3, ew * 0.35, 0, 7); ctx.fill(); ctx.fillStyle = col; }
    };
    eye(ex, ey); eye(ex + gap, ey);
    ctx.lineWidth = 4; ctx.beginPath(); const my = H * 0.74, mx = W / 2;
    if (expr === 'happy' || expr === 'love') { ctx.moveTo(mx - 12, my - 3); ctx.quadraticCurveTo(mx, my + 9, mx + 12, my - 3); }
    else if (expr === 'wow') { ctx.ellipse(mx, my, 5, 7, 0, 0, 7); }
    else if (expr === 'sad' || expr === 'dizzy') { ctx.moveTo(mx - 10, my + 4); ctx.quadraticCurveTo(mx, my - 5, mx + 10, my + 4); }
    else if (expr === 'talk') { const o = 2 + Math.abs(Math.sin(t * 14)) * 6; ctx.ellipse(mx, my, 8, o, 0, 0, 7); }
    else { ctx.moveTo(mx - 8, my); ctx.quadraticCurveTo(mx, my + 4, mx + 8, my); }
    ctx.stroke(); ctx.shadowBlur = 0;
  }
  function facePic(style, expr = 'happy', scale = 1) { const c = Art.canvas(128 * scale, 80 * scale), x = c.getContext('2d'); x.scale(scale, scale); drawFace(x, style, expr, 0, false); return c; }
  // o: {paint, trim, face, head: 'thruster'|'box'|'dome'|'tall', hat, s (size), wide, legs}
  function make(o = {}) {
    const m = mats(), s = o.s || 1, paint = coat(o.paint || 0xe07a3a), trim = coat(o.trim || 0xf1ede2, 0.6), wide = o.wide || 1, legL = o.legs || 1;
    const root = new THREE.Group(), body = G(root), rb = Build.rbox;
    // legs: hip ball, thigh, knee, shin and a big rounded boot
    const thigh = 0.2 * legL, shin = 0.2 * legL, bootH = 0.16, hipY = bootH + shin + thigh + 0.05;
    body.position.y = hipY;
    const legs = [];
    for (const sx of [-1, 1]) {
      const hip = G(body, sx * 0.15 * wide, 0, 0); M(new THREE.SphereGeometry(0.075, 12, 8), m.joint, 0, 0, 0, hip);
      M(new THREE.CylinderGeometry(0.065, 0.06, thigh, 10), m.dark, 0, -thigh / 2, 0, hip);
      const knee = G(hip, 0, -thigh, 0); M(new THREE.SphereGeometry(0.07, 12, 8), trim, 0, 0, 0, knee);
      M(new THREE.CylinderGeometry(0.07, 0.085, shin, 10), paint, 0, -shin / 2, 0, knee);
      const ankle = G(knee, 0, -shin, 0); const boot = M(rb(0.2, bootH, 0.3, 0.06, 2), m.rubber, 0, -bootH / 2 + 0.01, 0.04, ankle);
      M(rb(0.21, 0.05, 0.31, 0.02, 1), trim, 0, -0.005, 0.04, ankle);
      legs.push({ hip, knee, ankle, sx });
    }
    // pelvis and torso
    M(rb(0.4 * wide, 0.14, 0.28, 0.05, 2), m.dark, 0, 0.02, 0, body);
    const torso = G(body, 0, 0.08, 0);
    M(rb(0.6 * wide, 0.5, 0.42, 0.11, 3), paint, 0, 0.3, 0, torso);
    M(rb(0.62 * wide, 0.08, 0.44, 0.04, 2), trim, 0, 0.08, 0, torso);
    // chest plate with the fuel gauge (fills as you gather this world's fuel)
    M(rb(0.32, 0.22, 0.05, 0.03, 2), m.bezel, 0, 0.33, 0.2, torso);
    const gauge = M(new THREE.PlaneGeometry(0.24, 0.05), new THREE.MeshBasicMaterial({ color: 0xffb040 }), -0.12, 0.33, 0.227, torso); gauge.geometry.translate(0.12, 0, 0); gauge.castShadow = false;
    M(new THREE.PlaneGeometry(0.26, 0.07), new THREE.MeshBasicMaterial({ color: 0x302010 }), 0, 0.33, 0.225, torso).castShadow = false;
    for (const x of [-0.1, 0, 0.1]) M(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 8), m.steel, x, 0.39, 0.225, torso).rotation.x = Math.PI / 2;
    // back pack: a fuel tank
    M(rb(0.36, 0.34, 0.14, 0.06, 2), trim, 0, 0.32, -0.25, torso); M(new THREE.CylinderGeometry(0.05, 0.05, 0.36, 10), m.steel, 0, 0.32, -0.33, torso).rotation.z = Math.PI / 2;
    // arms: shoulder ball, upper arm, elbow, forearm, round mitten
    const arms = [];
    for (const sx of [-1, 1]) {
      const sh = G(torso, sx * (0.33 * wide + 0.04), 0.44, 0); M(new THREE.SphereGeometry(0.09, 12, 10), trim, 0, 0, 0, sh);
      M(new THREE.CylinderGeometry(0.055, 0.05, 0.2, 10), m.dark, 0, -0.12, 0, sh);
      const el = G(sh, 0, -0.22, 0); M(new THREE.SphereGeometry(0.06, 10, 8), m.joint, 0, 0, 0, el);
      M(new THREE.CylinderGeometry(0.065, 0.075, 0.18, 10), paint, 0, -0.1, 0, el);
      const hand = M(new THREE.SphereGeometry(0.085, 12, 10), trim, 0, -0.23, 0.01, el); hand.scale.set(1, 1.05, 0.9);
      M(new THREE.SphereGeometry(0.035, 8, 6), trim, sx * -0.06, -0.2, 0.05, el);
      arms.push({ sh, el, sx });
    }
    // neck and head
    const neck = G(torso, 0, 0.56, 0); M(new THREE.CylinderGeometry(0.07, 0.09, 0.08, 12), m.joint, 0, 0.02, 0, neck);
    const head = G(neck, 0, 0.06, 0), kind = o.head || 'thruster';
    const hw = kind === 'tall' ? 0.5 : kind === 'box' ? 0.6 : 0.68, hh = kind === 'tall' ? 0.6 : kind === 'box' ? 0.42 : 0.48, hd = 0.5;
    let nozzle = null, flame = null;
    if (kind === 'dome') { M(new THREE.SphereGeometry(0.34, 20, 14), paint, 0, 0.3, 0, head).scale.set(1, 0.92, 0.92); }
    else { M(rb(hw, hh, hd, 0.11, 3), paint, 0, hh / 2 + 0.02, 0, head); M(rb(hw + 0.02, 0.07, hd + 0.02, 0.03, 2), trim, 0, 0.05, 0, head); }
    const sw = kind === 'dome' ? 0.4 : hw * 0.76, shh = kind === 'dome' ? 0.26 : hh * 0.62, sy = kind === 'dome' ? 0.3 : hh / 2 + 0.04, sz = kind === 'dome' ? 0.3 : hd / 2 + 0.005;
    M(rb(sw + 0.06, shh + 0.06, 0.04, 0.03, 2), m.bezel, 0, sy, sz, head);
    const fc = Art.canvas(128, 80), fctx = fc.getContext('2d'), ftex = new THREE.CanvasTexture(fc); ftex.encoding = THREE.sRGBEncoding;
    const screen = M(new THREE.PlaneGeometry(sw, shh), new THREE.MeshBasicMaterial({ map: ftex }), 0, sy, sz + 0.034, head); screen.castShadow = false;
    if (kind === 'thruster') {
      // thruster bell on the back of the head, aimed down and back, with cooling rings
      nozzle = G(head, 0, hh * 0.5, -hd / 2 - 0.03); nozzle.rotation.x = 0.95;
      M(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 14), m.joint, 0, 0.03, 0, nozzle);
      const bell = new THREE.LatheGeometry([0.07, 0.08, 0.1, 0.13, 0.165, 0.19].map((r, i) => new THREE.Vector2(r, -i * 0.05)), 18); M(bell, m.nozzle, 0, 0, 0, nozzle).material = m.nozzle;
      bell.computeVertexNormals(); const inner = new THREE.Mesh(bell, m.dark); inner.scale.set(0.94, 1, 0.94); inner.material = new THREE.MeshBasicMaterial({ color: 0x1a1210, side: THREE.BackSide }); nozzle.add(inner);
      M(new THREE.TorusGeometry(0.15, 0.015, 6, 18), trim, 0, -0.17, 0, nozzle).rotation.x = Math.PI / 2;
      flame = G(nozzle, 0, -0.26, 0); const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.6, 14, 1, true), m.flame); f1.rotation.x = Math.PI; f1.position.y = -0.22; flame.add(f1); const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.35, 10, 1, true), m.core); f2.rotation.x = Math.PI; f2.position.y = -0.12; flame.add(f2); flame.visible = false;
      // little side vents
      for (const sx of [-1, 1]) M(rb(0.05, 0.18, 0.22, 0.02, 1), m.dark, sx * (hw / 2 + 0.015), hh / 2, -0.02, head);
    } else if (kind === 'box') { for (const sx of [-1, 1]) M(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 12), m.steel, sx * (hw / 2 + 0.02), hh / 2, 0, head).rotation.z = Math.PI / 2; }
    else if (kind === 'tall') { M(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6), m.steel, 0.12, hh + 0.13, 0, head); M(new THREE.SphereGeometry(0.035, 8, 6), coat(0xff5040), 0.12, hh + 0.25, 0, head); }
    // hats
    const top = kind === 'dome' ? 0.6 : hh + 0.02;
    if (o.hat === 'straw') { const h = coat(0xe0c070, 0.95); M(new THREE.CylinderGeometry(0.42, 0.44, 0.03, 20), h, 0, top + 0.02, 0, head); M(new THREE.CylinderGeometry(0.22, 0.25, 0.18, 16), h, 0, top + 0.12, 0, head); M(new THREE.CylinderGeometry(0.255, 0.255, 0.05, 16), coat(0xb04030), 0, top + 0.06, 0, head); }
    if (o.hat === 'cap') { const h = coat(0x2e4a7e, 0.8); M(new THREE.SphereGeometry(0.25, 16, 8, 0, 6.29, 0, 1.6), h, 0, top - 0.02, 0, head).scale.set(1.15, 0.8, 1.1); M(rb(0.3, 0.03, 0.2, 0.012, 1), h, 0, top, hd / 2 + 0.06, head); }
    if (o.hat === 'helmet') { const h = coat(0xe8b830, 0.4); M(new THREE.SphereGeometry(0.33, 18, 10, 0, 6.29, 0, 1.5), h, 0, top - 0.06, 0, head); M(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 10), new THREE.MeshBasicMaterial({ color: 0xfff0b0 }), 0, top + 0.12, 0.3, head).rotation.x = Math.PI / 2; }
    if (o.hat === 'beanie') { const h = coat(o.hatCol || 0xc04848, 0.95); M(new THREE.SphereGeometry(0.3, 16, 10, 0, 6.29, 0, 1.5), h, 0, top - 0.05, 0, head).scale.set(1.1, 0.75, 1.0); M(new THREE.SphereGeometry(0.07, 10, 8), coat(0xf0ece0), 0, top + 0.18, 0, head); }
    if (o.hat === 'goggles') { M(new THREE.TorusGeometry(0.34, 0.025, 6, 24), m.dark, 0, top - 0.05, 0, head).rotation.x = Math.PI / 2; for (const sx of [-1, 1]) M(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 14), coat(0x80c8e0, 0.1), sx * 0.12, top - 0.02, hd / 2 - 0.02, head).rotation.x = 1.2; }
    if (o.hat === 'chef') { const h = coat(0xf4f2ec, 0.95); M(new THREE.CylinderGeometry(0.2, 0.2, 0.18, 16), h, 0, top + 0.09, 0, head); M(new THREE.SphereGeometry(0.25, 16, 10), h, 0, top + 0.26, 0, head).scale.set(1, 0.7, 1); }
    // the ball you curl up into: two half shells with a trim band, hidden until you roll
    const ball = G(root, 0, 0.42, 0); ball.visible = false;
    M(new THREE.SphereGeometry(0.42, 22, 16), paint, 0, 0, 0, ball); M(new THREE.TorusGeometry(0.42, 0.04, 8, 28), trim, 0, 0, 0, ball);
    const bscreen = M(new THREE.PlaneGeometry(0.34, 0.2), new THREE.MeshBasicMaterial({ map: ftex }), 0, 0, 0.415, ball); bscreen.castShadow = false;
    screen.userData.keep = bscreen.userData.keep = gauge.userData.keep = true;
    compact(root);
    root.scale.setScalar(s);
    const R = { root, body, torso, head, neck, legs, arms, nozzle, flame, ball, gauge, fctx, ftex, face: o.face || 'classic', paint, trim, hipY, s, expr: 'idle', exprT: 0, blinkT: 2 + Math.random() * 3, blink: false, phase: Math.random() * 6, rollA: 0, lastDraw: '', t: 0, height: (hipY + 0.6 + hh + 0.1) * s };
    drawFaceNow(R); return R;
  }
  // fewer draw calls: within each moving part, meshes that share a material become one mesh
  function compact(root) {
    const nodes = []; root.traverse(o => { if (!o.isMesh) nodes.push(o); });
    for (const n of nodes) {
      const by = new Map();
      for (const c of n.children) if (c.isMesh && !c.children.length && !c.userData.keep && !c.material.transparent) { const k = c.material.uuid; if (!by.has(k)) by.set(k, []); by.get(k).push(c); }
      for (const list of by.values()) {
        if (list.length < 2) continue;
        const geos = list.map(c => { c.updateMatrix(); let g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone(); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g.applyMatrix4(c.matrix); });
        const m = new THREE.Mesh(Build.merge(geos), list[0].material); m.castShadow = true; n.add(m); for (const c of list) n.remove(c);
      }
    }
  }
  function drawFaceNow(R) { const k = R.face + R.expr + (R.blink ? 'b' : '') + (R.expr === 'talk' || R.expr === 'dizzy' ? Math.floor(R.t * 12) : ''); if (k === R.lastDraw) return; R.lastDraw = k; drawFace(R.fctx, R.face, R.expr, R.t, R.blink); R.ftex.needsUpdate = true; }
  function show(R, expr, secs) { R.expr = expr; R.exprT = secs; }
  function setFace(R, f) { R.face = f; R.lastDraw = ''; }
  function setPaint(R, col) { R.paint.color.set(col); }
  function setFuel(R, f) { R.gauge.scale.x = Math.max(0.01, Math.min(1, f)); }
  const ease = (a, b, k) => a + (b - a) * k;
  // st: {speed 0..1, air, vy, thrust 0..1, roll (m/s) or 0, hang, climb, carry, cheer, wave, dive}
  function tick(R, dt, st) {
    R.t += dt; const t = R.t, k = Math.min(1, dt * 12);
    R.exprT -= dt; if (R.exprT <= 0 && R.expr !== 'idle') R.expr = 'idle';
    R.blinkT -= dt; if (R.blinkT <= 0) { R.blink = !R.blink; R.blinkT = R.blink ? 0.12 : 2 + Math.random() * 3.5; }
    drawFaceNow(R);
    if (R.flame) { R.flame.visible = st.thrust > 0.05; if (R.flame.visible) { const f = 0.6 + st.thrust * 0.6 + Math.sin(t * 50) * 0.08; R.flame.scale.set(1, f, 1); } }
    // rolling: the robot hides in its ball, which spins with your speed
    const rolling = !!(st.roll > 0 || st.rolled);
    R.ball.visible = rolling; R.body.visible = !rolling;
    if (rolling) { R.rollA += (st.roll || 0) * dt / 0.42; R.ball.rotation.x = R.rollA; return; }
    R.ball.rotation.x = 0;
    const sp = st.speed || 0; R.phase += dt * (3 + sp * 9);
    const sw = Math.sin(R.phase), cw = Math.cos(R.phase);
    let hipA = 0, kneeA = 0, armA = 0, armOut = 0.12, elbow = -0.25, lean = 0, bob = 0;
    if (st.hang) { armA = -2.9; elbow = -0.1; hipA = 0.1; kneeA = 0.3; armOut = 0.15; }
    else if (st.climb) { armA = -2.4 + sw * 0.5; elbow = -0.4; hipA = -0.6 - sw * 0.4; kneeA = 1.0; }
    else if (st.dive) { armA = -3.0; armOut = 0.05; elbow = 0; hipA = 0.3; kneeA = 0.1; lean = 1.25; }
    else if (st.air) { const up = st.vy > 0; hipA = up ? -0.8 : -0.3; kneeA = up ? 1.3 : 0.6; armA = up ? -0.6 : -1.2; armOut = up ? 0.35 : 0.8; elbow = -0.5; lean = 0.1; if (st.thrust > 0.3) { armOut = 0.6; armA = 0.3; hipA = 0.15; kneeA = 0.3; } }
    else if (sp > 0.02) { hipA = sw * 0.75 * Math.min(1, sp * 1.4); kneeA = Math.max(0, -cw) * 1.1 * sp + 0.1; armA = -sw * 0.8 * sp; elbow = -0.35 - sp * 0.4; lean = sp * 0.18; bob = Math.abs(cw) * 0.05 * sp; }
    else { armA = Math.sin(t * 1.6) * 0.04; bob = Math.sin(t * 2.2) * 0.008; }
    if (st.carry) { armA = -1.4; elbow = -0.5; armOut = 0.05; }
    if (st.cheer) { armA = -2.8 + Math.sin(t * 12) * 0.25; armOut = 0.5; elbow = -0.2; bob = Math.abs(Math.sin(t * 8)) * 0.12; }
    if (st.wave) { /* right arm waves */ }
    for (const L of R.legs) { const ph = L.sx > 0 ? 1 : -1; L.hip.rotation.x = ease(L.hip.rotation.x, sp > 0.02 && !st.air && !st.hang && !st.climb && !st.dive ? -hipA * ph : -hipA, k); L.knee.rotation.x = ease(L.knee.rotation.x, sp > 0.02 && !st.air && !st.hang && !st.climb ? (ph > 0 ? Math.max(0, cw) : Math.max(0, -cw)) * 1.1 * sp + 0.1 : kneeA, k); L.ankle.rotation.x = -L.hip.rotation.x - L.knee.rotation.x * 0.6 + (st.air ? 0 : 0); }
    for (const A of R.arms) { const ph = A.sx > 0 ? 1 : -1; let a = sp > 0.02 && !st.air && !st.hang && !st.climb && !st.carry && !st.cheer && !st.dive ? armA * ph : armA; if (st.wave && A.sx > 0) a = -2.6 + Math.sin(t * 9) * 0.3; A.sh.rotation.x = ease(A.sh.rotation.x, a, k); A.sh.rotation.z = ease(A.sh.rotation.z, A.sx * armOut, k); A.el.rotation.x = ease(A.el.rotation.x, elbow, k); }
    R.body.position.y = R.hipY + bob; R.body.rotation.x = ease(R.body.rotation.x, lean, k);
    R.head.rotation.x = ease(R.head.rotation.x, st.look || (st.air ? -0.1 : 0), k * 0.5);
    R.head.rotation.y = ease(R.head.rotation.y, st.turn || (sp < 0.05 && !st.air ? Math.sin(t * 0.4) * 0.25 : 0), k * 0.3);
  }
  return { make, tick, show, setFace, setPaint, setFuel, facePic, FACES };
})();
