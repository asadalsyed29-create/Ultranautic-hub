// Mimic Planets: the game. You fly a little ship round a sector of planets. Some are mimics: they breathe, they
// have petal seams and a ring of eyes round their mouth, and if their open eyes see you move they peel open like a
// flower and eat you. Land round the blind back, cut the nerve seals, go down the hatch and calm the brain by
// touching its nodes in the order it shows you. A tamed mimic is a base: you come back there, your ship fills up
// there, and it gives you an upgrade. Tame all six and the Colossus in the middle unlocks: tame it for the megabase.
(() => {
  const $ = id => document.getElementById(id), PI = Math.PI, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  // ---------- who can play: Outernautica only while it is a beta ----------
  let account = null; try { account = JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); } catch (e) { }
  const OWNER = !!account && String(account.name || '').toLowerCase() === 'outernautica';
  const params = new URLSearchParams(location.search), TEST = params.has('test') && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (!OWNER && !TEST) { $('loading').classList.add('hidden'); $('gate').classList.remove('hidden'); return; }
  const inHub = window.parent !== window;
  if (inHub) { $('hubBtn').classList.remove('hidden'); $('menuHub').classList.remove('hidden'); }
  const isPhone = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 900);
  if (isPhone) document.body.classList.add('phone');

  // ---------- renderer and the sky ----------
  let settings = { q: isPhone ? 'medium' : 'high', inv: 0 }; try { Object.assign(settings, JSON.parse(localStorage.getItem('mimic.settings') || '{}')); } catch (e) { }
  const saveSettings = () => localStorage.setItem('mimic.settings', JSON.stringify(settings));
  const canvas = $('game'), renderer = new THREE.WebGLRenderer({ canvas, antialias: settings.q !== 'low', powerPreference: 'high-performance', preserveDrawingBuffer: TEST });
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = settings.q !== 'low'; renderer.shadowMap.type = isPhone && settings.q !== 'high' ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; if (window.HubPerf) HubPerf.wrap(renderer); // phones: cheaper shadow edges; nothing under a pixel drawn (hub/perf3d.js)
  const scene = new THREE.Scene(); scene.userData.renderer = renderer;
  const camera = new THREE.PerspectiveCamera(62, 1, 0.15, 14000);
  function resize() { const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, settings.q === 'high' ? 2 : settings.q === 'low' ? 1 : 1.5); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  resize(); addEventListener('resize', resize);

  const skyT = Tex.sky(64, settings.q === 'high' && !matchMedia('(pointer: coarse)').matches);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(10000, 48, 24), new THREE.MeshBasicMaterial({ map: skyT, color: 0x6a6a72, side: THREE.BackSide, depthWrite: false, fog: false })); sky.rotation.set(0.4, 2.2, 0.1); sky.renderOrder = -10; scene.add(sky);
  { const pm = new THREE.PMREMGenerator(renderer); const e = skyT.clone(); e.mapping = THREE.EquirectangularReflectionMapping; e.needsUpdate = true; scene.environment = pm.fromEquirectangular(e).texture; pm.dispose(); }
  const sunDir = V(0.55, 0.42, 0.72).normalize();
  const sun = new THREE.DirectionalLight(0xfff0dc, 1.9); scene.add(sun, sun.target);
  sun.castShadow = settings.q !== 'low'; { const sm = settings.q === 'high' ? 2048 : 1024; sun.shadow.mapSize.set(sm, sm); Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 260 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04; }
  const hemi = new THREE.HemisphereLight(0xa8b8ff, 0x3a3040, 0.6); scene.add(hemi);
  const glowT = Tex.glow('255,236,200');
  const sunSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xfff2dc, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sunSp.scale.setScalar(1500); scene.add(sunSp);
  const sunCore = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sunCore.scale.setScalar(380); scene.add(sunCore);
  // one light that goes into whichever brain chamber you're in
  const caveLight = new THREE.PointLight(0xff8a70, 0, 90, 1.6); scene.add(caveLight);
  // the glow in an open mouth: one light, moved to whichever mimic's mouth is open widest (each planet keeps its own
  // settings in P.throatLight, hidden), so there are 2 lights for every pixel to work out instead of 8
  const throatLight = new THREE.PointLight(0xff4020, 0, 10, 2); scene.add(throatLight);
  // floating dust round you, so you can feel your speed in space
  const dust = (() => { const N = 500, pos = new Float32Array(N * 3), r = Tex.rng(9); for (let i = 0; i < N * 3; i++) pos[i] = (r() - 0.5) * 240; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.35, color: 0xb8c8e0, transparent: true, opacity: 0.55, depthWrite: false })); scene.add(p); return p; })();

  // ---------- the planets and the home dock ----------
  const planets = Planets.build(scene, settings.q);
  const byId = id => planets.find(p => p.def.id === id);
  const boss = byId('colossus');
  const DOCK = V(260, 90, 2420), PAD_Y = DOCK.y + 7.2, PAD_R = 11;
  const dock = (() => {
    const g = new THREE.Group(); g.position.copy(DOCK); scene.add(g);
    const pl = Tex.plates(141, [170, 176, 186], 4), hz = Tex.hazard(111);
    const hull = new THREE.MeshStandardMaterial({ map: pl.map, bumpMap: pl.bump, bumpScale: 0.02, metalness: 0.5, roughness: 0.5 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x30353c, metalness: 0.6, roughness: 0.45 });
    const lamp = new THREE.MeshStandardMaterial({ color: 0x1c1408, emissive: 0xffc070, emissiveIntensity: 2.4 });
    const add = (geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    add(new THREE.CylinderGeometry(8, 9, 14, 32), hull);
    add(new THREE.CylinderGeometry(PAD_R, PAD_R, 0.6, 40), dark, 0, 7.0, 0);
    const pp = Tex.plates(151, [78, 82, 90], 3); add(new THREE.CircleGeometry(PAD_R - 0.4, 40), new THREE.MeshStandardMaterial({ map: pp.map, bumpMap: pp.bump, bumpScale: 0.02, roughness: 0.6, metalness: 0.5 }), 0, 7.31, 0, -PI / 2);
    const ringG = new THREE.RingGeometry(PAD_R - 1.6, PAD_R - 0.6, 48, 1), rp = ringG.attributes.position, ru = ringG.attributes.uv; for (let i = 0; i < rp.count; i++) { const a = Math.atan2(rp.getY(i), rp.getX(i)); ru.setXY(i, a / TAU * 24, Math.hypot(rp.getX(i), rp.getY(i)) > PAD_R - 1.1 ? 1 : 0); }
    hz.wrapS = hz.wrapT = THREE.RepeatWrapping; add(ringG, new THREE.MeshStandardMaterial({ map: hz, roughness: 0.7, metalness: 0.2 }), 0, 7.33, 0, -PI / 2);
    add(new THREE.RingGeometry(2.2, 2.6, 32), new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: 0.6 }), 0, 7.33, 0, -PI / 2);
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; add(new THREE.SphereGeometry(0.25, 8, 6), lamp, Math.cos(a) * (PAD_R - 0.6), 7.4, Math.sin(a) * (PAD_R - 0.6)); }
    add(new THREE.TorusGeometry(30, 2.2, 14, 64), hull, 0, -2, 0, PI / 2);
    for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + PI / 4; add(new THREE.CylinderGeometry(0.8, 0.8, 22, 10), dark, Math.cos(a) * 19, -2, Math.sin(a) * 19, 0, -a, PI / 2); }
    for (const s of [1, -1]) { const p = add(new THREE.BoxGeometry(26, 0.3, 9), new THREE.MeshStandardMaterial({ color: 0x1a2a5a, metalness: 0.7, roughness: 0.3, emissive: 0x061030 }), s * 50, -2, 0); add(new THREE.CylinderGeometry(0.4, 0.4, 16, 8), dark, s * 40, -2, 0, 0, 0, PI / 2); }
    add(new THREE.CylinderGeometry(3, 5, 6, 20), dark, 0, -10, 0);
    add(new THREE.CylinderGeometry(0.3, 0.3, 10, 8), dark, 0, -15, 0);
    const bl = add(new THREE.SphereGeometry(0.7, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff4040 }), 0, -20.5, 0);
    return { g, blink: bl };
  })();

  // ---------- the player ----------
  const ballR = 0.5;
  function plainBall() { const m = new THREE.Mesh(new THREE.SphereGeometry(ballR, 32, 20), new THREE.MeshStandardMaterial({ color: 0x5aa9ff, roughness: 0.35, metalness: 0.1 })); m.castShadow = true; return m; }
  Wardrobe.setOwner(OWNER);
  function avatar() { const L = Wardrobe.ok && Wardrobe.look(); return L ? Wardrobe.avatar(L, ballR) : plainBall(); }
  const holder = new THREE.Group(); scene.add(holder); // oriented to the ground you stand on
  let ball = avatar(); holder.add(ball);
  const ballInner = () => Wardrobe.ok && ball.userData && ball.userData.wd ? Wardrobe.ballOf(ball) : ball;

  // ---------- state ----------
  let S = null, mode = 'menu';
  const me = { P: null, p: V(), v: V(), grounded: false, inside: false, camF: V(1, 0, 0), lastT: 0 };
  const ship = { obj: Ship.build('#d9682a'), p: V(), v: V(), q: new THREE.Quaternion(), landed: null, thrust: 0 };
  scene.add(ship.obj);
  const seat = avatar(); seat.scale.setScalar(0.55); ship.obj.userData.seat.add(seat);
  let cam = { yaw: 0, pitch: 0.35, dist: 6.5 }, shipCam = { yaw: 0, pitch: 0.18, dist: 17 };
  let eat = null; // the eaten sequence
  const ups = () => { const t = S ? S.tamed : {}, has = r => (planets.some(P => t[P.def.id] && P.def.reward === r) || !!t.colossus); return { tank: has('tank'), engine: has('engine'), scanner: has('scanner'), garage: has('garage'), quiet: has('quiet'), boots: has('boots'), mega: !!t.colossus }; };

  // ---------- frames ----------
  const tmpM = new THREE.Matrix4(), tq = new THREE.Quaternion(), tv = V(), tv2 = V(), tv3 = V();
  const toWorld = (P, p, out = V()) => out.copy(p).applyMatrix4(P.body.matrixWorld);
  const toLocal = (P, p, out = V()) => out.copy(p).applyMatrix4(tmpM.copy(P.body.matrixWorld).invert());
  const dirWorld = (P, d, out = V()) => out.copy(d).applyQuaternion(P.body.quaternion);
  const dirLocal = (P, d, out = V()) => out.copy(d).applyQuaternion(tq.copy(P.body.quaternion).invert());
  function nearest(pos) { let best = null, bd = 1e12; for (const P of planets) { const d = pos.distanceTo(P.group.position) - P.R; if (d < bd) { bd = d; best = P; } } return { P: best, alt: bd }; }

  // ---------- input: joystick on the left, drag on the right to look; WASD + mouse drag on a PC ----------
  const keys = {}, joy = { x: 0, y: 0, id: null, cx: 0, cy: 0 }; let jumpReq = false, thrustHeld = false, brakeHeld = false;
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; keys[e.code] = true; if (e.code === 'Space') jumpReq = true; if (e.code === 'KeyE' || e.code === 'Enter') doAction(); if (e.code === 'KeyF') { if (mode === 'ship') getOut(); } Sound.start(); });
  addEventListener('keyup', e => { keys[e.code] = false; });
  const view = $('view'); let drag = null;
  view.addEventListener('pointerdown', e => {
    Sound.start();
    if (isPhone && e.pointerType === 'touch' && e.clientX < innerWidth * 0.42 && joy.id === null) { joy.id = e.pointerId; joy.cx = e.clientX; joy.cy = e.clientY; $('joy').style.left = (e.clientX - 60) + 'px'; $('joy').style.top = (e.clientY - 60) + 'px'; $('joy').classList.add('on'); view.setPointerCapture(e.pointerId); return; }
    if (!drag) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; view.setPointerCapture(e.pointerId); }
  });
  view.addEventListener('pointermove', e => {
    if (e.pointerId === joy.id) { let dx = e.clientX - joy.cx, dy = e.clientY - joy.cy; const l = Math.hypot(dx, dy); if (l > 50) { dx *= 50 / l; dy *= 50 / l; } joy.x = dx / 50; joy.y = dy / 50; $('joyKnob').style.transform = `translate(${dx}px,${dy}px)`; return; }
    if (drag && e.pointerId === drag.id) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
      const c = mode === 'ship' ? shipCam : cam; c.yaw -= dx * 0.006; c.pitch = clamp(c.pitch + dy * 0.006, mode === 'ship' ? -1.2 : -0.35, 1.35);
    }
  });
  const endPtr = e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; $('joyKnob').style.transform = ''; $('joy').classList.remove('on'); } if (drag && e.pointerId === drag.id) drag = null; };
  view.addEventListener('pointerup', endPtr); view.addEventListener('pointercancel', endPtr);
  view.addEventListener('wheel', e => { const c = mode === 'ship' ? shipCam : cam; c.dist = clamp(c.dist * (e.deltaY > 0 ? 1.1 : 0.9), mode === 'ship' ? 9 : 3, mode === 'ship' ? 60 : 16); }, { passive: true });
  $('jumpBtn').addEventListener('pointerdown', e => { jumpReq = true; e.preventDefault(); });
  const hold = (id, set) => { const b = $(id); b.addEventListener('pointerdown', e => { set(true); b.classList.add('held'); b.setPointerCapture(e.pointerId); e.preventDefault(); Sound.start(); }); const up = () => { set(false); b.classList.remove('held'); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up); };
  hold('thrustBtn', v => { thrustHeld = v; if (!v) thrustLook = null; }); hold('brakeBtn', v => brakeHeld = v);
  // the Thrust button is a look stick too: hold it and slide your finger to turn the camera round the ship
  let thrustLook = null;
  const tKnob = $('thrustKnob');
  $('thrustBtn').addEventListener('pointerdown', e => { thrustLook = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; });
  const knobBack = () => { tKnob.style.transform = ''; }; ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => $('thrustBtn').addEventListener(ev, knobBack));
  $('thrustBtn').addEventListener('pointermove', e => {
    if (!thrustLook || !thrustHeld) return; const dx = e.clientX - thrustLook.x, dy = e.clientY - thrustLook.y; thrustLook.x = e.clientX; thrustLook.y = e.clientY;
    shipCam.yaw -= dx * 0.008; shipCam.pitch = clamp(shipCam.pitch + dy * 0.008, -1.2, 1.35); thrustLook.moved = true;
    let kx = e.clientX - thrustLook.x0, ky = e.clientY - thrustLook.y0; const kl = Math.hypot(kx, ky); if (kl > 26) { kx *= 26 / kl; ky *= 26 / kl; } tKnob.style.transform = `translate(${kx}px,${ky}px)`;
  });
  $('outBtn').onclick = () => getOut();
  $('actionBtn').onclick = () => doAction();

  // ---------- messages ----------
  let toastT = 0; function toast(t, s = 3) { $('toast').textContent = t; $('toast').classList.add('on'); toastT = s; }

  // ---------- ship ----------
  function placeShipAtDock() {
    ship.landed = 'dock'; ship.v.set(0, 0, 0);
    ship.p.set(DOCK.x, PAD_Y + ship.obj.userData.base, DOCK.z);
    const to = byId('verdance').group.position.clone().sub(ship.p); to.y = 0; to.normalize();
    ship.q.setFromRotationMatrix(tmpM.lookAt(V(), to, V(0, 1, 0))); // -z towards Verdance
    shipCam.yaw = 0; shipCam.pitch = 0.18;
  }
  // land the ship on a planet at a direction in its body frame, keeping a heading
  function landOn(P, d, headingLocal) {
    const up = d.clone().normalize(), r = P.ground(up) + ship.obj.userData.base;
    let f = headingLocal ? headingLocal.clone() : V(1, 0, 0); f.addScaledVector(up, -f.dot(up)); if (f.lengthSq() < 1e-4) { f = V(0, 0, 1).addScaledVector(up, -up.z); } f.normalize();
    const bk = f.clone().negate(), right = up.clone().cross(bk).normalize(), m = tmpM.makeBasis(right, up, bk); // x = right, y = up, z = back
    ship.landed = { P, p: up.multiplyScalar(r), q: new THREE.Quaternion().setFromRotationMatrix(m) };
    ship.v.set(0, 0, 0);
  }
  function landGarage(P, pl, headingLocal) {
    const up = V(0, 1, 0); let f = headingLocal ? headingLocal.clone() : V(0, 0, -1); f.y = 0; if (f.lengthSq() < 1e-4) f.set(0, 0, -1); f.normalize();
    const bk = f.clone().negate(), right = up.clone().cross(bk).normalize(), m = tmpM.makeBasis(right, up, bk);
    ship.landed = { P, p: V(pl.x, P.gy + 0.06 + ship.obj.userData.base, pl.z), q: new THREE.Quaternion().setFromRotationMatrix(m), garage: true }; ship.v.set(0, 0, 0);
  }
  function shipPose() {
    if (ship.landed && ship.landed !== 'dock') { const L = ship.landed; toWorld(L.P, L.p, ship.p); ship.q.copy(L.P.body.quaternion).multiply(L.q); }
    ship.obj.position.copy(ship.p); ship.obj.quaternion.copy(ship.q);
    for (const f of ship.obj.userData.flames) { const k = 0.25 + ship.thrust * 0.95; f.scale.set(0.7 + ship.thrust * 0.4, k, 0.7 + ship.thrust * 0.4); f.position.z = 3.2 + 1.2 * k; f.material.opacity = 0.35 + ship.thrust * 0.5; }
  }
  const fwdOf = (q, out = V()) => out.set(0, 0, -1).applyQuaternion(q), upOf = (q, out = V()) => out.set(0, 1, 0).applyQuaternion(q), rightOf = (q, out = V()) => out.set(1, 0, 0).applyQuaternion(q);
  function stepShip(dt) {
    const U = ups(), vmax = U.engine ? 240 : 170, acc = U.engine ? 90 : 62;
    let ix = 0, iy = 0;
    ix += joy.x; iy += joy.y; if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1; if (keys.ArrowUp) iy -= 1; if (keys.ArrowDown) iy += 1;
    const thrust = (thrustHeld || keys.KeyW || keys.ShiftLeft), brake = brakeHeld || keys.KeyS;
    ship.thrust += ((thrust ? 1 : 0) - ship.thrust) * Math.min(1, dt * 4);
    if (ship.landed) {
      if (thrust) { // lift off
        const up = upOf(ship.q); if (ship.landed !== 'dock') { ship.p.addScaledVector(up, 0.8); } else ship.p.y += 0.8;
        ship.v.copy(up).multiplyScalar(9).addScaledVector(fwdOf(ship.q), 6); ship.landed = null; Sound.play('liftoff', 0.6);
      } else { shipPose(); return; }
    }
    // steer: the stick turns and tilts the nose; the ship rolls a little into turns
    const inv = settings.inv ? -1 : 1;
    if (!drag && !(thrustLook && thrustLook.moved) && (Math.abs(ix) > 0.08 || Math.abs(iy) > 0.08)) { const k = Math.min(1, dt * 2.5); shipCam.yaw -= shipCam.yaw * k; shipCam.pitch += (0.18 - shipCam.pitch) * k; }
    tq.setFromAxisAngle(V(0, 1, 0), -ix * 1.25 * dt); ship.q.multiply(tq);
    tq.setFromAxisAngle(V(1, 0, 0), -iy * inv * 1.0 * dt); ship.q.multiply(tq);
    const f = fwdOf(ship.q);
    if (thrust) ship.v.addScaledVector(f, acc * dt);
    if (brake) ship.v.multiplyScalar(Math.max(0, 1 - dt * 1.6));
    ship.v.multiplyScalar(1 - dt * 0.06);
    // keep the ship moving the way it points, like a plane, so it's easy to fly
    const sp = ship.v.length(); if (sp > 1) { const along = f.clone().multiplyScalar(sp); ship.v.lerp(along, Math.min(1, dt * 0.9)); }
    if (ship.v.length() > vmax) ship.v.setLength(vmax);
    // planets pull gently when you're close, and the ship levels itself to their ground
    const { P, alt } = nearest(ship.p);
    let up = null;
    if (alt < P.R * 1.6) {
      const radial = ship.p.clone().sub(P.group.position).normalize(); ship.v.addScaledVector(radial, -5 * dt * clamp(1 - alt / (P.R * 1.6), 0, 1)); up = radial;
    }
    // dock pad
    const dx = ship.p.x - DOCK.x, dz = ship.p.z - DOCK.z, hd = Math.hypot(dx, dz);
    if (hd < 60 && Math.abs(ship.p.y - DOCK.y) < 60) up = V(0, 1, 0);
    if (up) { // roll towards level
      const cu = upOf(ship.q), want = up.clone().addScaledVector(f, -up.dot(f)).normalize();
      const ang = Math.atan2(cu.clone().cross(want).dot(f), cu.dot(want)); tq.setFromAxisAngle(V(0, 0, -1), -ang * Math.min(1, dt * 1.8)); ship.q.multiply(tq);
    }
    ship.q.normalize();
    ship.p.addScaledVector(ship.v, dt);
    // collisions: planets
    const base = ship.obj.userData.base;
    const pl = toLocal(P, ship.p), r = pl.length(), d = pl.clone().divideScalar(r), g = P.ground(d), a2 = r - g - base;
    if (P.garage && P.open > 0.05) { // an open, tamed mimic: you fly down through its mouth into the hangar inside it
      const hzz = Math.hypot(pl.x, pl.z), upW = dirWorld(P, V(0, 1, 0)), WR = P.R * 0.92, th = Math.acos(clamp(d.y, -1, 1));
      const inside = pl.y < 0.5 && pl.y > P.gy - 3 && r < WR;
      if (inside && hzz < P.floorR && pl.y < P.gy + 1.2 + base) {
        if (pl.y < P.gy + 0.06 + base) { pl.y = P.gy + 0.06 + base; toWorld(P, pl, ship.p); }
        const vin = ship.v.dot(upW);
        if (ship.v.length() < (U.tank ? 45 : 30) && !thrust) { landGarage(P, pl, dirLocal(P, f)); Sound.play('land', 0.7, 0.6); }
        else if (vin < 0) ship.v.addScaledVector(upW, -vin * 1.4);
      } else if (inside && r > WR - base - 1) { // the flesh wall, from inside
        const radialW = dirWorld(P, d), vout = ship.v.dot(radialW); pl.copy(d).multiplyScalar(WR - base - 1); toWorld(P, pl, ship.p); if (vout > 0) ship.v.addScaledVector(radialW, -vout * 1.4);
      } else if (!inside && pl.y < 0.5) { // outside: the back cap, or the outside of the open mouth
        const gg = th >= Planets.THETA_H ? g : WR + 0.5;
        if (r < gg + base) { const radialW = dirWorld(P, d), vin = ship.v.dot(radialW); pl.copy(d).multiplyScalar(gg + base); toWorld(P, pl, ship.p); if (vin < 0) ship.v.addScaledVector(radialW, -vin * 1.4); }
      }
    } else if (a2 < 1.2 && P.open < 0.05) {
      const radialW = dirWorld(P, d), vin = ship.v.dot(radialW);
      if (a2 < 0) { pl.copy(d).multiplyScalar(g + base); toWorld(P, pl, ship.p); }
      if (ship.v.length() < (U.tank ? 45 : 26) && !thrust) { landOn(P, d, dirLocal(P, f)); Sound.play('land', 0.7, 0.6); learnLand(P); }
      else if (vin < 0) { ship.v.addScaledVector(radialW, -vin * 1.4); if (vin < -12) { Sound.play('slam', 0.6); toast('Careful! Slow down before you land.', 2); } }
    }
    // the dock: land on the pad from above, bump off the rest
    if (hd < PAD_R && ship.p.y - base < PAD_Y + 0.6 && ship.p.y > DOCK.y) {
      if (ship.v.length() < 22 && !thrust) { placeShipAtDockKeepHeading(); Sound.play('land', 0.7, 0.6); }
      else { ship.p.y = PAD_Y + base + 0.6; if (ship.v.y < 0) ship.v.y *= -0.4; }
    } else if (hd < 10 && Math.abs(ship.p.y - DOCK.y) < 7 + base) { const n = V(dx, 0, dz).normalize(); ship.p.x = DOCK.x + n.x * (10 + 0.01); ship.p.z = DOCK.z + n.z * 10.01; ship.v.addScaledVector(n, -Math.min(0, ship.v.dot(n)) * 1.5); }
    else { const ringD = Math.hypot(hd - 30, ship.p.y - (DOCK.y - 2)); if (ringD < 2.2 + 2.2) { const n = V(dx / hd * (hd - 30), ship.p.y - (DOCK.y - 2), dz / hd * (hd - 30)).normalize(); ship.p.addScaledVector(n, 4.4 - ringD); ship.v.addScaledVector(n, -Math.min(0, ship.v.dot(n)) * 1.5); } }
    shipPose();
  }
  function placeShipAtDockKeepHeading() { const f = fwdOf(ship.q); f.y = 0; if (f.lengthSq() < 0.01) f.set(0, 0, -1); f.normalize(); ship.landed = 'dock'; ship.v.set(0, 0, 0); ship.p.y = PAD_Y + ship.obj.userData.base; ship.q.setFromRotationMatrix(tmpM.lookAt(V(), f, V(0, 1, 0))); }

  // ---------- on foot ----------
  function getOut() {
    if (mode !== 'ship' || !ship.landed) return;
    if (ship.landed === 'dock') { toast('This is your home dock. Fly to a planet and land there to get out.'); return; }
    const L = ship.landed, up = L.p.clone().normalize(), right = V(1, 0, 0).applyQuaternion(L.q);
    if (L.garage) { me.P = L.P; me.p.copy(L.p).addScaledVector(right, 4.5); me.p.y = L.P.gy + 0.06 + ballR + 0.2; me.v.set(0, 0, 0); me.inside = false; me.camF.copy(V(0, 0, -1).applyQuaternion(L.q)); cam.yaw = 0; cam.pitch = 0.35; mode = 'foot'; Sound.play('open', 0.4); setHud(); return; }
    const d = up.clone().multiplyScalar(L.P.R).addScaledVector(right, 4.2).normalize();
    me.P = L.P; me.p.copy(d).multiplyScalar(L.P.ground(d) + ballR + 0.2); me.v.set(0, 0, 0); me.inside = false;
    me.camF.copy(V(0, 0, -1).applyQuaternion(L.q)); cam.yaw = 0; cam.pitch = 0.35;
    mode = 'foot'; Sound.play('open', 0.4); setHud(); learnLand(L.P);
  }
  function getIn() { mode = 'ship'; shipCam.yaw = 0; shipCam.pitch = 0.2; Sound.play('click', 0.6); setHud(); }
  function learnLand(P) {
    if (!P.def.mimic && S.known[P.def.id] !== 'real') { S.known[P.def.id] = 'real'; Save.changed(); toast(P.def.name + ' is a real planet. Nothing here wants to eat you.', 5); }
  }
  // up, gravity and ground for where you are on (or in) the planet
  function zoneOf(P, p) {
    if (!P.def.mimic) return 'surface';
    if (me.inside) return 'chamber';
    if (P.garage && P.open > 0.9 && p.y > P.gy - 1.5 && p.y < 2 && Math.hypot(p.x, p.z) < P.floorR + 0.5) return 'garage';
    const horiz = Math.hypot(p.x, p.z);
    if (P.hatchOpen > 0.85 && horiz < P.hatchR - 0.35 && p.y < 0 && p.y > -P.R - 3) { const g = P.ground(V(0, -1, 0)); if (-p.y < g + 1.2) return 'shaft'; }
    return 'surface';
  }
  function stepFoot(dt) {
    const P = me.P, U = ups(), zone = zoneOf(P, me.p);
    const G = 16, up = zone === 'surface' ? me.p.clone().normalize() : zone === 'garage' ? V(0, 1, 0) : V(0, -1, 0);
    // move relative to the camera
    let ix = 0, iz = 0; if (!panelOpen()) { if (keys.KeyW || keys.ArrowUp) iz -= 1; if (keys.KeyS || keys.ArrowDown) iz += 1; if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1; ix += joy.x; iz += joy.y; }
    const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
    if (!drag && Math.abs(ix) > 0.08) cam.yaw -= ix * dt * 1.7 * (iz > 0.3 ? -1 : 1);
    // keep the camera's forward lying on the ground as you walk round the planet
    me.camF.addScaledVector(up, -me.camF.dot(up)); if (me.camF.lengthSq() < 1e-4) me.camF.copy(V(1, 0, 0)).addScaledVector(up, -up.x); me.camF.normalize();
    const fwd = me.camF.clone().applyAxisAngle(up, cam.yaw), right = fwd.clone().cross(up).normalize();
    const vmax = U.boots ? 10 : 8, acc = me.grounded ? 34 : 12;
    const vt = me.v.clone().addScaledVector(up, -me.v.dot(up)), vn = me.v.dot(up);
    const want = fwd.clone().multiplyScalar(-iz).addScaledVector(right, ix).multiplyScalar(vmax);
    const dv = want.sub(vt), step = acc * dt * (il > 0.05 ? 1 : 1.4); if (dv.length() > step) dv.setLength(step); vt.add(dv);
    me.v.copy(vt).addScaledVector(up, vn - G * dt);
    if (jumpReq && me.grounded) { me.v.addScaledVector(up, U.boots ? 10.5 : 7); Sound.play('jump', 0.5); me.grounded = false; }
    jumpReq = false;
    const before = me.p.clone();
    me.p.addScaledVector(me.v, dt);
    let gnd = false;
    const z2 = zoneOf(P, me.p);
    if (z2 === 'garage') { // the hangar floor in an open, tamed mimic
      const fy = P.gy + 0.06 + ballR; if (me.p.y < fy + 0.04) { if (me.p.y < fy) me.p.y = fy; if (me.v.y < 0) { if (me.v.y < -7) Sound.play('land', 0.6, 0.9); me.v.y = 0; } gnd = true; }
      const h = Math.hypot(me.p.x, me.p.z), lim = P.floorR - 1.2; if (h > lim) { me.p.x *= lim / h; me.p.z *= lim / h; }
      for (const c of P.garageCol) { const dx = me.p.x - c.x, dz = me.p.z - c.z, dd = Math.hypot(dx, dz), mm = c.r + ballR; if (dd < mm && dd > 1e-4 && me.p.y < 4) { me.p.x = c.x + dx / dd * mm; me.p.z = c.z + dz / dd * mm; } }
    } else if (z2 === 'surface') {
      if (P.garage && P.open > 0.05) { const th = Math.acos(clamp(me.p.y / me.p.length(), -1, 1)), tmin = Planets.THETA_H + 0.03; if (th < tmin) { const l = me.p.length(), hz = Math.hypot(me.p.x, me.p.z) || 1; me.p.set(me.p.x / hz * Math.sin(tmin) * l, Math.cos(tmin) * l, me.p.z / hz * Math.sin(tmin) * l); } }
      const r = me.p.length(), d = me.p.clone().divideScalar(r), gr = P.ground(d) + ballR;
      if (r < gr + 0.04) { const vr = me.v.dot(d); if (r < gr) me.p.copy(d).multiplyScalar(gr); if (vr < 0) { if (vr < -7) Sound.play('land', Math.min(1, -vr / 14), 0.9); me.v.addScaledVector(d, -vr); } gnd = true; }
      // bump into rocks, trees and pillars (only while the mimic is shut)
      if (P.open < 0.01) for (const c of P.colliders) { const dd = me.p.distanceTo(c.p), m = c.r + ballR; if (dd < m) { const n = me.p.clone().sub(c.p); n.addScaledVector(d, -n.dot(d)); if (n.lengthSq() < 1e-6) continue; n.normalize(); me.p.addScaledVector(n, m - dd); const vn2 = me.v.dot(n); if (vn2 < 0) me.v.addScaledVector(n, -vn2); } }
      for (const s of P.seals) { const dd = me.p.distanceTo(s.pos), m = (P.def.boss ? 2.4 : 1.8) + ballR; if (dd < m) { const n = me.p.clone().sub(s.pos); n.addScaledVector(d, -n.dot(d)).normalize(); me.p.addScaledVector(n, m - dd); } }
    } else if (z2 === 'shaft') {
      const h = Math.hypot(me.p.x, me.p.z), lim = P.hatchR - 0.35 - ballR; if (h > lim) { me.p.x *= lim / h; me.p.z *= lim / h; }
      if (me.p.y > P.ceilY) { me.inside = true; Sound.play('slam', 0.4, 0.7); if (P.tamed) toast(P === boss ? 'Your megabase. Every machine is here.' : 'Your base. You come back here if you get eaten.', 4); }
    } else { // in the chamber: the floor is towards the planet's middle (+y in the body frame)
      const fy = P.floorY - ballR;
      if (me.p.y > fy - 0.04) { if (me.p.y > fy) me.p.y = fy; if (me.v.y > 0) { if (me.v.y > 7) Sound.play('land', 0.6, 0.9); me.v.y = 0; } gnd = true; }
      const hx = me.p.x - P.cx, hz = me.p.z, hh = Math.hypot(hx, hz), lim = P.Rc * 0.9 - ballR; if (hh > lim) { me.p.x = P.cx + hx * lim / hh; me.p.z = hz * lim / hh; }
      const overShaft = Math.hypot(me.p.x, me.p.z) < P.hatchR - 0.3; if (!overShaft && me.p.y < P.ceilY + ballR) { me.p.y = P.ceilY + ballR; if (me.v.y < 0) me.v.y = 0; }
      if (overShaft && me.p.y < P.ceilY - 0.5) { me.p.y = P.ceilY - 0.5; if (me.v.y < 0) me.v.y = 0; }
      const sr = P.brainS * 0.45 + ballR, bx = me.p.x - P.cx, bd = Math.hypot(bx, me.p.z); if (bd < sr) { me.p.x = P.cx + bx / bd * sr; me.p.z = me.p.z / bd * sr; }
      for (const n of P.nodes) if (!n.deco) { const dd = Math.hypot(me.p.x - n.p.x, me.p.z - n.p.z); if (dd < 0.9 + ballR) { const k = (0.9 + ballR) / dd; me.p.x = n.p.x + (me.p.x - n.p.x) * k; me.p.z = n.p.z + (me.p.z - n.p.z) * k; } }
    }
    me.grounded = gnd;
    // rolling: turn the ball the way it moves
    const moved = me.p.clone().sub(before), mv = moved.addScaledVector(up, -moved.dot(up));
    if (me.grounded && mv.length() > 1e-4) { const ax = up.clone().cross(mv).normalize(); dirWorld(P, ax, ax); tq.setFromAxisAngle(ax, mv.length() / ballR); ballInner().quaternion.premultiply(tq); }
    Sound.loop('roll', me.grounded ? clamp(mv.length() / dt / vmax, 0, 1) * 0.5 : 0, 0.8 + mv.length() / dt / vmax * 0.4);
    // where you are, in the world
    toWorld(P, me.p, holder.position);
    const upW = dirWorld(P, up); holder.quaternion.setFromUnitVectors(V(0, 1, 0), upW);
  }
  function climbOut() {
    const P = me.P, d = V(P.hatchR + 3.2, -P.R, 0).normalize();
    me.inside = false; me.p.copy(d).multiplyScalar(P.ground(d) + ballR + 0.3); me.v.set(0, 0, 0); Sound.play('liftoff', 0.4, 1.3);
  }

  // ---------- being seen and being eaten ----------
  function stepMimics(dt, t) {
    const focusW = mode === 'foot' ? holder.position : ship.p;
    for (const P of planets) {
      if (P.def.mimic) P.hatchWant = mode === 'foot' && me.P === P && (me.inside || Math.hypot(me.p.x, me.p.z) < 16 && me.p.y < -P.R * 0.7);
      Planets.update(P, dt, t);
      if (!P.def.mimic) continue;
      P.body.updateMatrixWorld(true);
      if (P.tamed) { // a tamed mimic greets your ship by opening a little, and shuts when you come close
        P.openTo = 1; P.look = mode === 'ship' ? ship.p.clone() : holder.position.clone();
        continue;
      }
      if (P === boss) { const n = planets.filter(x => x !== boss && x.def.mimic && x.tamed).length; P.bossReady = n >= 6; P.bossLocks.forEach((m, i) => { m.material.emissive.setHex(i < n ? 0x40ffd0 : 0x404040); m.material.emissiveIntensity = i < n ? 2.2 : 0.6; }); }
      if (eat && eat.P === P) continue;
      let seen = false, rate = 0, target = null;
      if (mode === 'foot' && me.P === P && !me.inside) {
        const moving = me.v.length() > 1.4 || !me.grounded; seen = P.sees(me.p, moving);
        const th = Math.acos(clamp(me.p.y / me.p.length(), -1, 1)); rate = 0.5 + (th < 0.6 ? 1.2 : 0) + clamp(me.v.length() / 8, 0, 1) * 0.5; target = holder.position;
      } else if (mode === 'ship' && !(ship.landed && ship.landed.P === P)) {
        const pl = toLocal(P, ship.p), dist = pl.length() - P.R, range = (P.R * 2.2 + 140) * (ups().quiet ? 0.5 : 1);
        if (dist < range) { seen = P.sees(pl, true); rate = 0.35 + (1 - dist / range) * 0.9 + ship.thrust * 0.3; target = ship.p; }
      } else if (mode === 'ship' && ship.landed && ship.landed.P === P) { seen = P.sees(ship.landed.p, false); rate = 0.8; target = ship.p; }
      P.alert = clamp(P.alert + (seen ? rate * dt : -0.28 * dt), 0, 1);
      P.look = seen && target ? target.clone() : null;
      // a slow drift back to how it sat before it turned on you
      if (!P.lunge && P.alert < 0.05) P.body.quaternion.slerp(P.baseQuat, Math.min(1, dt * 0.01));
      if (P.alert >= 1 && !P.lunge) lunge(P);
      if (P.lunge) {
        P.lunge.t += dt;
        if (P.lunge.ship) { // turn its mouth to your ship; if you're close it gets you
          const to = ship.p.clone().sub(P.group.position).normalize(), want = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), to);
          const cur = P.body.quaternion.clone(), axisNow = V(0, 1, 0).applyQuaternion(cur);
          const rot = new THREE.Quaternion().setFromUnitVectors(axisNow, to); const goal = rot.multiply(cur); P.body.quaternion.slerp(goal, Math.min(1, dt * 1.1));
          Sound.loop('rumble', 0.5);
          if (ship.p.distanceTo(P.group.position) < P.R * 2.3 && P.open > 0.45 && mode === 'ship') startEat(P, 'ship');
          else if (P.lunge.t > 4.5) { P.lunge = null; P.openTo = 0; P.alert = 0.55; Sound.play('creak', 0.6); Sound.play('growl2', 0.5); }
        }
      }
    }
    if (!planets.some(P => P.lunge && P.lunge.ship)) Sound.loop('rumble', 0);
  }
  function lunge(P) {
    P.lunge = { t: 0, ship: mode === 'ship' }; P.openTo = 1; P.openSpeed = 1.1;
    Sound.play(P === boss ? 'roar' : 'growl', 0.9); Sound.play('petals', 0.9);
    if (S.known[P.def.id] !== 'mimic') { S.known[P.def.id] = 'mimic'; Save.changed(); }
    if (mode === 'foot') startEat(P, 'foot');
    else toast(P.def.name + ' is a mimic! Get away from its mouth!', 3);
  }
  function startEat(P, who) {
    if (eat) return;
    eat = { P, who, t: 0, at: performance.now(), from: (who === 'foot' ? holder.position : ship.p).clone() };
    P.openTo = 1; P.openSpeed = 1.3; mode = 'eaten'; setHud();
    if (who === 'foot') { // which petal you're on, so you go up with it
      const th = Math.acos(clamp(me.p.y / me.p.length(), -1, 1)); let ph = Math.atan2(me.p.z, me.p.x); if (ph < 0) ph += TAU;
      eat.petal = th < Planets.THETA_H ? P.petals[Math.floor(ph / (TAU / P.N)) % P.N] : null; eat.local = me.p.clone();
    }
  }
  function stepEat(dt) {
    const e = eat, P = e.P; e.t += dt; e.real = (performance.now() - e.at) / 1000;
    const throatW = toWorld(P, P.throatPos), mouthW = toWorld(P, V(0, P.R * 0.6, 0));
    let pos;
    if (e.t < 1.1) { pos = e.who === 'foot' && e.petal ? e.local.clone().applyMatrix4(e.petal.holder.matrixWorld) : e.from.clone(); if (e.who === 'ship') pos.lerp(mouthW, e.t / 1.1 * 0.5); }
    else { const k = clamp((e.t - 1.1) / 1.2, 0, 1), s = k * k; const a = e.who === 'foot' && e.petal ? e.local.clone().applyMatrix4(e.petal.holder.matrixWorld) : e.from.clone().lerp(mouthW, 0.5); pos = a.lerp(mouthW, Math.min(1, s * 1.6)).lerp(throatW, Math.max(0, s * 1.6 - 0.6)); }
    if (e.who === 'foot') { holder.position.copy(pos); } else { ship.p.copy(pos); ship.obj.position.copy(pos); ship.obj.rotateZ(dt * 2); }
    if (e.t > 1.0 && !e.sucked) { e.sucked = true; Sound.play('eaten', 0.9); }
    if (e.t > 2.3 && !e.shut) { e.shut = true; P.openTo = 0; P.openSpeed = 1.6; Sound.play('creak', 0.9); Sound.play('chomp', 0.9); $('fade').classList.add('red'); $('fade').style.opacity = 1; }
    if ((e.t > 3.4 || e.real > 8) && !e.done) {
      e.done = true; S.eaten++; Save.changed();
      const lines = ['It saw you move. Stand still while its eyes are open, or hide behind something.', 'Mimics only see you on their front side. The back, where the open hatch is, is blind.', 'Its lids twitch just before the eyes open. That\'s your warning.', 'From your ship, come in from behind where its eyes can\'t see.'];
      respawn(); toast(lines[S.eaten % lines.length], 5); return;
    }
    // the camera watches it happen
        // the camera follows you in: first it pulls back to show the flower opening, then it goes in behind you
    const upW = dirWorld(P, V(0, 1, 0)), k = clamp((e.t - 0.9) / 1.4, 0, 1), near = e.who === 'foot' ? 7 : 26;
    const wide = mouthW.clone().addScaledVector(upW, P.R * 0.9).addScaledVector(dirWorld(P, V(1, 0, 0.3).normalize()), P.R * 0.4);
    const close = pos.clone().addScaledVector(pos.clone().sub(throatW).normalize(), near).addScaledVector(upW, near * 0.3);
    camera.position.lerp(wide.lerp(close, k * k), Math.min(1, dt * 2.5)); camera.up.copy(upW); camera.lookAt(k > 0.3 ? throatW.clone().lerp(pos, 0.5) : pos);
  }
  function respawn() {
    eat = null;
    for (const P of planets) { P.open = 0; P.openTo = 0; P.alert = 0; P.lunge = null; P.look = null; if (!P.tamed) { P.eyeState = 'closed'; P.eyeT = 5; } }
    const B = S.base !== 'dock' && byId(S.base);
    if (B && B.tamed && B.garage) { B.open = B.openTo = 1; landGarage(B, V(0, B.gy, 0), V(0, 0, -1)); } else if (B && B.tamed) { landOn(B, V(-0.2, -1, 0.12).normalize(), V(1, 0, 0)); } else placeShipAtDock();
    shipPose(); mode = 'ship'; setHud(); setTimeout(() => { $('fade').style.opacity = 0; setTimeout(() => $('fade').classList.remove('red'), 700); }, 60);
  }

  // ---------- seals, the hatch and the brain ----------
  let action = null;
  function findAction() {
    action = null;
    if (mode === 'ship') return;
    if (mode !== 'foot') return;
    const P = me.P;
    // your ship
    if (ship.landed && ship.landed !== 'dock' && ship.landed.P === P && !me.inside && holder.position.distanceTo(ship.p) < 5) { action = { label: 'Get in', go: getIn }; return; }
    if (!P.def.mimic) return;
    if (!me.inside) {
      for (const [i, s] of P.seals.entries()) if (!s.cut && me.p.distanceTo(s.pos) < (P.def.boss ? 6.5 : 5.5)) { action = { label: 'Cut the nerve', go: () => cutSeal(P, i) }; return; }
      const nearHatch = Math.hypot(me.p.x, me.p.z) < P.hatchR + 4 && me.p.y < 0;
      if (nearHatch && !P.canEnter()) {
        const left = P.seals.filter(s => !s.cut).length;
        action = { label: left ? left + (left === 1 ? ' seal left' : ' seals left') : '6 locks: ' + planets.filter(x => x !== boss && x.def.mimic && x.tamed).length + ' of 6 open', off: true, go: () => toast(left ? '' : 'The Colossus has a lock for each of the six mimics. Tame them all first.', 4) };
      }
      return;
    }
    // inside the chamber
    if (Math.hypot(me.p.x, me.p.z) < P.hatchR + 1.2) { action = { label: 'Climb out', go: climbOut }; return; }
    const bd = Math.hypot(me.p.x - P.cx, me.p.z);
    if (!P.tamed && bd < P.brainS * 0.45 + 3.5 && (!P.puz || P.puz.phase === 'idle')) action = { label: 'Wake the brain', go: () => wakeBrain(P) };
  }
  function doAction() { if (action && !action.off) action.go(); else if (action && action.off) action.go(); }
  function cutSeal(P, i) {
    const s = P.seals[i]; if (s.cut) return; s.cut = true;
    (S.seals[P.def.id] = S.seals[P.def.id] || [])[i] = true; S.known[P.def.id] = 'mimic'; Save.changed();
    Sound.play('cut', 0.9); Sound.play('seal', 0.6);
    const left = P.seals.filter(x => !x.cut).length;
    if (left) toast('Nerve cut. ' + left + (left === 1 ? ' seal' : ' seals') + ' left.', 3);
    else if (P === boss && !P.bossReady) toast('Every seal is cut. The hatch still has six locks: tame the six mimics.', 5);
    else { toast('Every seal is cut. The hatch is open!', 4); Sound.play('hatch', 0.8); Sound.play('open', 0.6); }
  }
  function wakeBrain(P) {
    const NN = P.nodes.filter(n => !n.deco).length, order = []; const r = Math.random;
    while (order.length < P.def.seq) { const k = Math.floor(r() * NN); if (order[order.length - 1] !== k) order.push(k); }
    P.puz = { phase: 'show', order, step: 0, t: -0.6, last: -1 }; Sound.play('hum', 0); toast('Watch the order the nodes light up in.', 3);
  }
  function stepPuzzle(dt) {
    if (mode !== 'foot' || !me.inside) return;
    const P = me.P, z = P.puz; if (!z || P.tamed) return;
    const nodes = P.nodes.filter(n => !n.deco);
    if (z.phase === 'show') {
      z.t += dt; const i = Math.floor(z.t / 0.85);
      if (z.t >= 0 && i < z.order.length && i !== z.shown) { z.shown = i; nodes[z.order[i]].flash = 1.2; Sound.play('node', 0.8, 0.75 + z.order[i] * 0.07); }
      if (i >= z.order.length + 0.5) { z.phase = 'input'; z.step = 0; z.last = -1; z.shown = -1; toast('Now roll into the nodes in the same order.', 3); }
    } else if (z.phase === 'input') {
      let on = -1; nodes.forEach((n, k) => { if (Math.hypot(me.p.x - n.p.x, me.p.z - n.p.z) < 2.1) on = k; });
      if (on >= 0 && on !== z.last) {
        z.last = on;
        if (on === z.order[z.step]) { nodes[on].hit = true; nodes[on].flash = 1; Sound.play('node', 0.9, 0.75 + on * 0.07); z.step++; if (z.step >= z.order.length) tame(P); }
        else {
          Sound.play('wrong', 0.9); Sound.play('jolt', 0.7); P.jolt = 1.4; nodes.forEach(n => n.hit = false);
          const away = V(me.p.x - P.cx, 0, me.p.z).normalize(); me.v.copy(away.multiplyScalar(9)); me.v.y = -4;
          z.phase = 'wait'; z.t = 0; toast('Wrong node! Watch again.', 2.5);
        }
      } else if (on < 0) z.last = -1;
    } else if (z.phase === 'wait') { z.t += dt; if (z.t > 1.8) { z.phase = 'show'; z.t = -0.4; z.shown = -1; } }
  }
  function tame(P) {
    P.tamed = true; P.puz = { phase: 'done' }; P.alert = 0; P.lunge = null;
    S.tamed[P.def.id] = true; S.known[P.def.id] = 'mimic'; S.base = P.def.id; Save.changed();
    Planets.furnish(P, P === boss ? ['tank', 'engine', 'scanner', 'garage', 'quiet', 'boots'] : [P.def.reward]); Planets.buildGarage(P, P === boss ? ['tank', 'engine', 'scanner', 'garage', 'quiet', 'boots'] : [P.def.reward]);
    beacon(P); P.openTo = 1; P.openSpeed = 0.25;
    Sound.play(P === boss ? 'megabase' : 'tamed', 0.9); setTimeout(() => Sound.play('reward', 0.6), 1400);
    const R = Planets.REWARDS[P.def.reward];
    $('rewardTitle').textContent = P.def.name + ' is tamed!';
    $('rewardName').textContent = (P === boss ? 'Your megabase: ' : 'It\'s your base now. You got: ') + R.name;
    $('rewardLine').textContent = R.line + ' If you get eaten, you come back here.';
    $('rewardPanel').classList.remove('hidden'); paintPaint();
  }
  $('rewardOk').onclick = () => { $('rewardPanel').classList.add('hidden'); Sound.play('click', 0.5); };
  // a tall light by the hatch of each of your bases, so you can find them
  function beacon(P) {
    if (P.beacon) return;
    const g = new THREE.Group(), y = -P.ground(V(0, -1, 0)), H = P.def.boss ? 40 : 14;
    // a lattice mast on a bolted footing, three legs tied with rings, a caged lamp on top
    const mm = Models.mats(), k = H / 14;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(1.1 * k, 1.3 * k, 0.4, 12), mm.dark); foot.position.y = 0.0; g.add(foot);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2, p0 = V(Math.cos(a) * 0.9 * k, 0.2, Math.sin(a) * 0.9 * k), p1 = V(Math.cos(a) * 0.15 * k, H - 0.4, Math.sin(a) * 0.15 * k), len = p0.distanceTo(p1);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * k, 0.09 * k, len, 6), mm.dark); leg.position.copy(p0).add(p1).multiplyScalar(0.5); leg.quaternion.setFromUnitVectors(V(0, 1, 0), p1.clone().sub(p0).normalize()); leg.castShadow = true; g.add(leg); }
    for (let j = 1; j < 7; j++) { const t = j / 7, rr = (0.9 - 0.75 * t) * k; const ring = new THREE.Mesh(new THREE.TorusGeometry(rr * 0.5 + rr * 0.5, 0.035 * k, 5, 12), mm.dark); ring.rotation.x = Math.PI / 2; ring.position.y = 0.2 + t * (H - 0.6); g.add(ring); }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.35 * k, 0.3 * k, 0.25, 10), mm.dark); cap.position.y = H - 0.4; g.add(cap);
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2, bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * k, 0.025 * k, 1.1 * k, 5), mm.dark); bar.position.set(Math.cos(a) * 0.45 * k, H + 0.15 * k, Math.sin(a) * 0.45 * k); g.add(bar); }
    const top = new THREE.Mesh(new THREE.ConeGeometry(0.55 * k, 0.35 * k, 10), mm.dark); top.position.y = H + 0.85 * k; g.add(top);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.38 * k, 12, 8), new THREE.MeshBasicMaterial({ color: 0x70ffd8 })); lamp.position.y = H + 0.15 * k; g.add(lamp);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0x70ffd8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(P.def.boss ? 30 : 10); glow.position.y = H + 0.15 * k; g.add(glow);
    g.position.set(P.hatchR + 5, y, 0); g.rotation.x = PI; P.body.add(g); P.beacon = { g, glow };
  }

  // ---------- camera ----------
  function stepCamera(dt) {
    if (mode === 'eaten') return;
    if (mode === 'foot') {
      const P = me.P, zz = zoneOf(P, me.p), zone = zz === 'garage' ? 'garage' : me.inside || zz === 'shaft' ? 'in' : 'out', up = zone === 'out' ? me.p.clone().normalize() : zone === 'garage' ? V(0, 1, 0) : V(0, -1, 0);
      const fwd = me.camF.clone().applyAxisAngle(up, cam.yaw), right = fwd.clone().cross(up).normalize();
      const dist = me.inside ? Math.min(cam.dist, 6) : cam.dist;
      const back = fwd.clone().negate().applyAxisAngle(right, -cam.pitch);
      const target = me.p.clone().addScaledVector(up, 0.9);
      let cp = target.clone().addScaledVector(back, dist);
      if (zone === 'out') { const r = cp.length(), d = cp.clone().divideScalar(r), g = P.ground(d) + 0.7; if (r < g) cp.copy(d).multiplyScalar(g); }
      else if (zone === 'garage') { cp.y = Math.max(cp.y, P.gy + 0.7); const ch = Math.hypot(cp.x, cp.z), cl = P.floorR - 0.5; if (ch > cl) { cp.x *= cl / ch; cp.z *= cl / ch; } }
      else if (me.inside) { cp.y = clamp(cp.y, P.ceilY + 0.8, P.floorY - 0.8); const hx = cp.x - P.cx, hh = Math.hypot(hx, cp.z), lim = P.Rc * 0.85; if (hh > lim) { cp.x = P.cx + hx * lim / hh; cp.z *= lim / hh; } }
      else { cp = target.clone().addScaledVector(up, 4); }
      toWorld(P, cp, tv); toWorld(P, target, tv2);
      camera.position.lerp(tv, Math.min(1, dt * 12)); camera.up.copy(dirWorld(P, up)); camera.lookAt(tv2);
      camera.near = 0.15;
    } else {
      const f = fwdOf(ship.q), u = upOf(ship.q), r = rightOf(ship.q);
      const back = f.clone().negate().applyAxisAngle(u, shipCam.yaw); const rr = back.clone().cross(u).normalize(); back.applyAxisAngle(rr, shipCam.pitch);
      const want = ship.p.clone().addScaledVector(back, shipCam.dist).addScaledVector(u, 2.5);
      // don't go into the ground
      const { P } = nearest(want); const pl = toLocal(P, want), rl = pl.length(), g = P.ground(pl.clone().normalize()) + 1.2; if (rl < g) { pl.setLength(g); toWorld(P, pl, want); }
      camera.position.lerp(want, ship.landed ? 1 : Math.min(1, dt * 7)); camera.up.lerp(u, Math.min(1, dt * 4)).normalize(); camera.lookAt(ship.p.clone().addScaledVector(u, 1.5).addScaledVector(f, 4));
      camera.near = 0.4;
    }
    camera.updateProjectionMatrix();
  }
  // when you leave the ship, the camera starts behind you
  if (!shipCam.dist) shipCam.dist = 17;

  // ---------- HUD ----------
  const PANELS = ['mapPanel', 'setPanel', 'howPanel'];
  const panelOpen = () => PANELS.some(p => !$(p).classList.contains('hidden'));
  function closePanels() { PANELS.forEach(p => $(p).classList.add('hidden')); if (Wardrobe.ok) Wardrobe.close(); }
  function openPanel(p) { const was = !$(p).classList.contains('hidden'); closePanels(); if (was) return; $(p).classList.remove('hidden'); Sound.play('click', 0.5); if (p === 'mapPanel') paintMap(); if (p === 'setPanel') paintSet(); }
  document.querySelectorAll('.panel .closeX').forEach(b => b.onclick = () => { closePanels(); Sound.play('click', 0.4); });
  $('mapBtn').onclick = () => openPanel('mapPanel'); $('setBtn').onclick = () => openPanel('setPanel');
  $('howBtn').onclick = () => { $('hud').classList.remove('hidden'); openPanel('howPanel'); };
  const back = () => { try { if (inHub && window.parent.history) window.parent.history.back(); } catch (e) { } };
  $('hubBtn').onclick = back; $('menuHub').onclick = back;
  function setHud() {
    const s = mode === 'ship';
    $('shipBtns').classList.toggle('hidden', !s); $('footBtns').classList.toggle('hidden', mode !== 'foot'); $('speedBox').classList.toggle('hidden', !s);
  }
  const fmtD = m => m >= 1000 ? (m / 1000).toFixed(1) + ' km' : Math.round(m) + ' m';
  function kindOf(P) {
    const id = P.def.id;
    if (P.tamed) return { c: 'tamed', t: P === boss ? 'Your megabase' : 'Your base' };
    if (ups().scanner) return P.def.mimic ? { c: 'mimic', t: 'Mimic, eyes ' + (P.eyeOpen > 0.5 ? 'open' : 'shut') } : { c: 'real', t: 'Real planet' };
    if (S.known[id] === 'mimic') return { c: 'mimic', t: 'Mimic' };
    if (S.known[id] === 'real') return { c: 'real', t: 'Real planet' };
    if (P === boss) return { c: 'mimic', t: 'Something huge' };
    return { c: '', t: 'Unknown' };
  }
  const markEls = new Map();
  function paintMarkers() {
    const W = innerWidth, H = innerHeight, from = camera.position, list = [...planets.map(P => ({ id: P.def.id, name: P.def.name, pos: P.group.position, R: P.R, P })), { id: 'dock', name: 'Home dock', pos: DOCK, R: 12 }];
    let tgtOff = null;
    for (const it of list) {
      let el = markEls.get(it.id); if (!el) { el = document.createElement('div'); el.className = 'mk'; $('markers').appendChild(el); markEls.set(it.id, el); }
      const d = from.distanceTo(it.pos) - it.R;
      const onIt = (mode === 'foot' && me.P && me.P.def.id === it.id) || (eat && eat.P.def.id === it.id) || d < Math.max(30, it.R * 0.9);
      tv.copy(it.pos).addScaledVector(camera.up, it.R * 1.05).project(camera);
      const vis = tv.z < 1 && Math.abs(tv.x) < 1.1 && Math.abs(tv.y) < 1.1 && !onIt && mode !== 'eaten';
      // hidden behind the planet you're standing on
      if (mode === 'foot' && me.P && it.P !== me.P) { const c = me.P.group.position, dir = tv3.copy(it.pos).sub(from).normalize(), oc = tv2.copy(c).sub(from), tca = oc.dot(dir); if (tca > 0 && oc.lengthSq() - tca * tca < me.P.R * me.P.R * 0.98) { el.style.display = 'none'; if (S.target === it.id) tgtOff = it.pos; continue; } }
      const isT = S.target === it.id;
      if (isT && !vis && !onIt) tgtOff = it.pos;
      if (!vis) { el.style.display = 'none'; continue; }
      const k = it.P ? kindOf(it.P) : { c: 'tamed', t: 'Home dock' };
      el.style.display = ''; el.className = 'mk ' + k.c + (isT ? ' target' : '');
      el.innerHTML = `${it.name}<small>${k.t} · ${fmtD(Math.max(0, d))}</small>`;
      el.style.left = ((tv.x + 1) / 2 * W) + 'px'; el.style.top = ((1 - tv.y) / 2 * H) + 'px';
    }
    const ar = $('arrow');
    if (tgtOff) { // an arrow at the edge of the screen pointing to the planet you picked
      tv.copy(tgtOff).applyMatrix4(camera.matrixWorldInverse); let ax = tv.x, ay = tv.y; if (tv.z > 0) { ax = -ax; ay = -ay; }
      const a = Math.atan2(ay, ax), cx = W / 2 + Math.cos(a) * (Math.min(W, H) * 0.42), cy = H / 2 - Math.sin(a) * (Math.min(W, H) * 0.42);
      ar.classList.remove('hidden'); ar.style.left = (cx - 11) + 'px'; ar.style.top = (cy - 11) + 'px'; ar.style.transform = `rotate(${PI / 2 - a}rad)`;
    } else ar.classList.add('hidden');
  }
  // on a mimic: point the way round the back, to the next seal and then the hatch
  function paintGoal() {
    const el = $('goal'), P = me.P;
    if (mode !== 'foot' || !P || !P.def.mimic || P.tamed || me.inside || !(S.known[P.def.id] === 'mimic' || ups().scanner)) { el.classList.add('hidden'); return; }
    const hatchL = V(0, -P.ground(V(0, -1, 0)), 0); let goal = hatchL, name = P.hatchOpen > 0.85 ? 'Hatch (open): drop in' : 'Hatch';
    const left = P.seals.filter(s => !s.cut);
    if (left.length && P.hatchOpen < 0.85) { let best = null, bd = 1e9; for (const s of left) { const d = s.pos.distanceTo(me.p); if (d < bd) { bd = d; best = s; } } goal = best.pos; name = 'Seal (' + left.length + ' left)'; }
    const dist = goal.distanceTo(me.p);
    if (dist < 4) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    const up = me.p.clone().normalize(), t = goal.clone().sub(me.p); t.addScaledVector(up, -t.dot(up)); if (t.lengthSq() < 1e-6) t.set(1, 0, 0); t.normalize();
    const here = toWorld(P, me.p), ahead = toWorld(P, me.p.clone().addScaledVector(t, 6));
    const W = innerWidth, H = innerHeight, a = here.clone().project(camera), c = ahead.project(camera);
    const ang = Math.atan2(-(c.y - a.y) * H, (c.x - a.x) * W), px = (a.x + 1) / 2 * W + Math.cos(ang) * 90, py = (1 - a.y) / 2 * H + Math.sin(ang) * 90;
    el.style.left = px + 'px'; el.style.top = py + 'px';
    $('goalArrow').style.transform = `rotate(${ang + PI / 2}rad)`;
    $('goalText').textContent = name + ' · ' + fmtD(dist);
  }
  function paintHud() {
    let place = '';
    if (mode === 'foot') place = me.inside ? 'Inside ' + me.P.def.name : zoneOf(me.P, me.p) === 'garage' ? 'In the garage of ' + me.P.def.name : 'On ' + me.P.def.name;
    else if (mode === 'ship') { if (ship.landed === 'dock') place = 'Docked at home'; else if (ship.landed) place = (ship.landed.garage ? 'In the garage of ' : 'Landed on ') + ship.landed.P.def.name; else { const { P, alt } = nearest(ship.p); place = alt < P.R * 2 ? 'Near ' + P.def.name : 'In space'; } }
    $('placeShow').textContent = place;
    if (mode === 'ship') { $('speedBox').textContent = Math.round(ship.v.length()) + ' m/s'; $('outBtn').classList.toggle('hidden', !(ship.landed && ship.landed !== 'dock')); }
    // the mimic watching you
    const focus = mode === 'foot' ? holder.position : ship.p; let w = null, wd = 1e9;
    for (const P of planets) if (P.def.mimic && !P.tamed) { const d = focus.distanceTo(P.group.position) - P.R; if (d < P.R * 2.6 + 120 && d < wd) { wd = d; w = P; } }
    if (w && mode !== 'eaten' && !(mode === 'foot' && me.inside)) {
      $('watch').classList.remove('hidden'); $('watchName').textContent = kindOf(w).c === 'mimic' || w.lunge ? w.def.name + ' (mimic)' : w.def.name;
      const known = kindOf(w).c === 'mimic';
      const st = w.lunge ? ['It\'s opening!', 'open'] : w.eyeOpen > 0.5 ? ['Its eyes are open', 'open'] : w.twitch ? ['Its lids are twitching', 'twitch'] : ['Its eyes are shut', ''];
      $('watchEyes').textContent = known ? st[0] : (w.twitch || w.eyeOpen > 0.5 ? 'Something moved on it' : 'It looks like a planet'); $('watchEyes').className = known ? st[1] : '';
      $('alertFill').style.width = (w.alert * 100) + '%';
    } else $('watch').classList.add('hidden');
    // the action button
    findAction();
    const ab = $('actionBtn'); if (action && mode === 'foot') { ab.classList.remove('hidden'); ab.textContent = action.label; ab.disabled = !!action.off; } else ab.classList.add('hidden');
    if (toastT > 0) { toastT -= 1 / 30; if (toastT <= 0) $('toast').classList.remove('on'); }
  }
  // ---------- map ----------
  function paintMap() {
    const L = $('mapList'), tamedN = planets.filter(P => P.tamed).length;
    $('mapCount').textContent = tamedN + ' of 7 mimics tamed';
    const from = mode === 'foot' ? holder.position : ship.p;
    L.innerHTML = [...planets.map(P => { const k = kindOf(P), d = Math.max(0, from.distanceTo(P.group.position) - P.R), rw = P.tamed ? Planets.REWARDS[P.def.reward].name : '';
      return `<button class="pl${S.target === P.def.id ? ' on' : ''}" data-id="${P.def.id}"><b>${P.def.name}</b><em class="${k.c || 'real'}">${k.t}</em><span>${fmtD(d)}${rw ? ' · ' + rw : ''}${P.def.mimic && !P.tamed && S.known[P.def.id] === 'mimic' ? ' · ' + P.seals.filter(s => s.cut).length + ' of ' + P.seals.length + ' seals cut' : ''}</span></button>`; }),
      `<button class="pl${S.target === '' ? ' on' : ''}" data-id=""><b>No arrow</b><span>Hide the arrow</span></button>`].join('');
    L.querySelectorAll('.pl').forEach(b => b.onclick = () => { S.target = b.dataset.id; Save.changed(); Sound.play('click', 0.5); paintMap(); });
    // a top-down picture of the sector
    const c = $('mapCanvas'), x = c.getContext('2d'), W = c.width, H = c.height; x.fillStyle = '#080a12'; x.fillRect(0, 0, W, H);
    const sc = Math.min(W, H) / 5600, px = p => W / 2 + p.x * sc, pz = p => H / 2 + p.z * sc;
    const rr = Tex.rng(3); for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(255,255,255,${rr() * 0.5})`; x.fillRect(rr() * W, rr() * H, 1, 1); }
    for (const P of planets) { const k = kindOf(P), col = k.c === 'tamed' ? '#70f0c8' : k.c === 'mimic' ? '#ff8a6a' : k.c === 'real' ? '#b8b4a8' : '#7a8290'; x.fillStyle = col; x.beginPath(); x.arc(px(P.group.position), pz(P.group.position), Math.max(3, P.R * sc * 2.2), 0, TAU); x.fill(); x.fillStyle = '#dfe6ea'; x.font = '11px Arial'; x.textAlign = 'center'; x.fillText(P.def.name, px(P.group.position), pz(P.group.position) - Math.max(6, P.R * sc * 2.2) - 3); }
    x.fillStyle = '#80ffd8'; x.fillRect(px(DOCK) - 3, pz(DOCK) - 3, 6, 6); x.fillText('Home dock', px(DOCK), pz(DOCK) + 14);
    x.fillStyle = '#ffffff'; x.beginPath(); x.arc(px(from), pz(from), 3.5, 0, TAU); x.fill(); x.strokeStyle = '#ffffff'; x.beginPath(); x.arc(px(from), pz(from), 7, 0, TAU); x.stroke();
  }
  // ---------- settings ----------
  const PAINTS = ['#d9682a', '#d8452e', '#f0c63c', '#6fae3c', '#2e8a5a', '#2fa8b8', '#3f6fd8', '#6a4ab8', '#c04a98', '#f2f0e8', '#8a8a86', '#2a2c30'];
  function paintPaint() {
    $('paintBox').classList.toggle('hidden', !ups().garage);
    $('paintRow').innerHTML = PAINTS.map(c => `<button class="sw${S.paint === c ? ' on' : ''}" data-c="${c}" style="background:${c}"></button>`).join('');
    $('paintRow').querySelectorAll('.sw').forEach(b => b.onclick = () => { S.paint = b.dataset.c; ship.obj.userData.setPaint(S.paint); Save.changed(); Sound.play('click', 0.5); paintPaint(); });
  }
  function paintSet() {
    $('qRow').querySelectorAll('button').forEach(b => { b.classList.toggle('on', b.dataset.q === settings.q); b.onclick = () => { settings.q = b.dataset.q; saveSettings(); $('qNote').textContent = 'Changes when you open Mimic Planets again.'; paintSet(); }; });
    $('invRow').querySelectorAll('button').forEach(b => { b.classList.toggle('on', +b.dataset.i === settings.inv); b.onclick = () => { settings.inv = +b.dataset.i; saveSettings(); paintSet(); }; });
    $('musicVol').value = Sound.vol.music; $('sfxVol').value = Sound.vol.sfx;
    $('musicVol').oninput = e => Sound.set({ music: +e.target.value }); $('sfxVol').oninput = e => Sound.set({ sfx: +e.target.value });
    $('saveState').textContent = Save.status || 'Saved on this device'; paintPaint();
  }
  let sure = 0;
  $('restartBtn').onclick = () => {
    if (Date.now() - sure > 4000) { sure = Date.now(); $('restartBtn').textContent = 'Tap again to start again (every base is lost)'; return; }
    localStorage.removeItem('mimic.save.v1'); const u = S.uid; Object.assign(S, { tamed: {}, seals: {}, known: {}, base: 'dock', target: '', eaten: 0 }); S.uid = u; Save.changed(); location.reload();
  };

  // ---------- music and sounds that follow the game ----------
  function stepAudio() {
    let m = 'space', breath = 0, crick = 0, wind = 0, hum = 0;
    const focus = mode === 'foot' ? holder.position : ship.p;
    if (mode === 'foot' && me.inside) { m = 'brain'; hum = 0.55; }
    for (const P of planets) {
      const d = focus.distanceTo(P.group.position) - P.R;
      if (P.def.mimic && !P.tamed) { breath = Math.max(breath, clamp(1 - d / (P.R * 1.5 + 60), 0, 1) * 0.7); if (d < P.R * 2.4 + 100 && (P.eyeOpen > 0.5 || P.alert > 0.15 || P.lunge)) if (m !== 'brain') m = 'stalk'; }
      if (mode === 'foot' && me.P === P && !me.inside) { wind = 0.35; if (!P.def.mimic) crick = 0.5; }
    }
    if (mode === 'foot' && me.inside) breath = 0.25;
    Sound.music(eat ? 'stalk' : m);
    Sound.loop('breath', breath, 0.9); Sound.loop('crickets', crick); Sound.loop('wind', wind); Sound.loop('hum', hum, me.P && me.P.tamed ? 0.8 : 1);
    const inShip = mode === 'ship';
    Sound.loop('engine', inShip ? ship.thrust * 0.55 : 0, 0.8 + ship.thrust * 0.3 + ship.v.length() / 300);
    Sound.loop('idle', inShip && !ship.landed ? 0.22 : inShip ? 0.12 : 0, 0.9 + ship.v.length() / 400);
  }

  // ---------- each frame ----------
  let last = performance.now() / 1000, T = 0, hudT = 0;
  function frame() {
    const now = performance.now() / 1000, dt = Math.min(0.05, now - last); last = now; T += dt;
    if (mode !== 'menu' && S) {
      if (mode === 'ship') stepShip(dt);
      else if (mode === 'foot') { stepFoot(dt); shipPose(); }
      stepMimics(dt, T);
      { let best = null; for (const P of planets) if (P.throatLight && P.throatLight.intensity > (best ? best.throatLight.intensity : 0)) best = P;
        if (best) { const L = best.throatLight; best.body.updateMatrixWorld(); L.getWorldPosition(throatLight.position); throatLight.intensity = L.intensity; throatLight.distance = L.distance; throatLight.decay = L.decay; throatLight.color.copy(L.color); } else throatLight.intensity = 0; }
      if (mode === 'foot') { toWorld(me.P, me.p, holder.position); }
      if (mode === 'eaten') stepEat(dt);
      stepPuzzle(dt);
      stepCamera(dt);
      // what's drawn: the chamber you're in or looking into, decorations near you, seas when close
      for (const P of planets) {
        const d = camera.position.distanceTo(P.group.position) - P.R;
        const deco = d < 700; P.near = d < 450 || (mode === 'foot' && me.P === P); for (const g of P.decoGroups) g.visible = deco; if (P.capDeco) for (const h of P.capDeco) h.visible = deco; if (!P.def.mimic) P.body.children.forEach(c => { if (c.isInstancedMesh) c.visible = deco; });
        if (P.seaMesh) P.seaMesh.visible = P.seaMesh.visible && d < 900;
        if (P.chamber) P.chamber.visible = mode === 'foot' && me.P === P && (me.inside || (P.hatchOpen > 0.05 && Math.hypot(me.p.x, me.p.z) < 30 && me.p.y < 0));
        if (P.beacon) P.beacon.glow.material.opacity = 0.6 + Math.sin(T * 3) * 0.4;
      }
      const inside = mode === 'foot' && me.inside;
      if (inside) { toWorld(me.P, V(me.P.cx, me.P.chamberY, 0), caveLight.position); caveLight.intensity = 2.2; caveLight.distance = me.P.Rc * 3; caveLight.color.setHex(me.P.tamed ? 0xffd2a0 : 0xff7a60); }
      else caveLight.intensity = 0;
      sun.intensity += ((inside ? 0.0 : 1.9) - sun.intensity) * Math.min(1, dt * 4); hemi.intensity += ((inside ? 0.14 : 0.6) - hemi.intensity) * Math.min(1, dt * 4);
      // the sun follows where you are, so shadows are sharp round you
      const focus = mode === 'foot' ? holder.position : ship.p; sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(sunDir, 140); sun.target.updateMatrixWorld();
      if (Wardrobe.ok) Wardrobe.update(dt, camera);
      dust.position.copy(camera.position).set(Math.floor(camera.position.x / 240) * 240, Math.floor(camera.position.y / 240) * 240, Math.floor(camera.position.z / 240) * 240);
      dock.blink.visible = Math.sin(T * 3) > 0;
      holder.visible = mode === 'foot' || (eat && eat.who === 'foot'); seat.visible = mode !== 'foot';
      hudT += dt; if (hudT > 1 / 30) { hudT = 0; paintHud(); }
      paintMarkers(); paintGoal(); stepAudio();
    } else { camera.position.set(Math.cos(T * 0.04) * 900 + 300, 260, Math.sin(T * 0.04) * 900 + 1800); camera.up.set(0, 1, 0); camera.lookAt(0, 0, 0); for (const P of planets) Planets.update(P, dt, T); }
    sunSp.position.copy(camera.position).addScaledVector(sunDir, 9000); sunCore.position.copy(camera.position).addScaledVector(sunDir, 8990); sky.position.copy(camera.position);
    renderer.render(scene, camera);
    if (!TEST || !window.__hold) requestAnimationFrame(frame);
  }

  // ---------- start ----------
  function myName() { return (account && account.name) || 'Explorer'; }
  $('nameShow').textContent = myName();
  if (Wardrobe.ok) { $('wardBtn').classList.remove('hidden'); $('wardBtn2').classList.remove('hidden'); const ow = () => Wardrobe.open({ onWear: () => { holder.remove(ball); ball = avatar(); holder.add(ball); const s2 = avatar(); s2.scale.setScalar(0.55); ship.obj.userData.seat.remove(ship.obj.userData.seat.children[0]); ship.obj.userData.seat.add(s2); Wardrobe.preview($('ballPrev')); } }); $('wardBtn').onclick = ow; $('wardBtn2').onclick = () => { if (Wardrobe.isOpen()) Wardrobe.close(); else { closePanels(); ow(); } }; Wardrobe.preview($('ballPrev')); }
  function applySave() {
    for (const P of planets) {
      const id = P.def.id; if (S.tamed[id]) { P.tamed = true; P.puz = { phase: 'done' }; P.seals.forEach(s => s.cut = true); Planets.furnish(P, P === boss ? ['tank', 'engine', 'scanner', 'garage', 'quiet', 'boots'] : [P.def.reward]); Planets.buildGarage(P, P === boss ? ['tank', 'engine', 'scanner', 'garage', 'quiet', 'boots'] : [P.def.reward]); beacon(P); P.hatchOpen = 1; P.open = P.openTo = 1; }
      else (S.seals[id] || []).forEach((c, i) => { if (c && P.seals[i]) P.seals[i].cut = true; });
    }
    ship.obj.userData.setPaint(S.paint);
    const n = planets.filter(P => P.tamed).length; $('progShow').textContent = n ? n + ' of 7 mimics tamed' : '';
  }
  $('playBtn').onclick = () => {
    Sound.start(); Sound.play('click', 0.5);
    $('menu').classList.add('hidden'); $('hud').classList.remove('hidden');
    respawn(); camera.position.copy(ship.p).add(V(0, 8, 20));
    if (!S.intro) { S.intro = true; Save.changed(); openPanel('howPanel'); }
    if (!S.target) { S.target = 'verdance'; Save.changed(); }
    if (window.HubWarm) HubWarm.run({ renderer, scene, camera });
  };
  (async () => {
    S = await Save.load(); applySave();
    $('loading').classList.add('hidden'); $('menu').classList.remove('hidden');
    mode = 'menu'; requestAnimationFrame(frame);
    if (TEST) window.__m = { planets, me, ship, S: () => S, get mode() { return mode; }, set mode(v) { mode = v; setHud(); }, camera, renderer, scene, frame, respawn, landOn, getOut, getIn, tame, cutSeal, wakeBrain, stepFoot, stepShip, cam, shipCam, toWorld, toLocal, setHud, doAction, lunge, get action() { return action; }, keys, joy, setThrust: v => thrustHeld = v, startEat, climbOut };
  })();
  addEventListener('pointerdown', () => Sound.start(), { once: true });
})();
