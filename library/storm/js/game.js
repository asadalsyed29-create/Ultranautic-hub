// Storm Tamer: you are a tornado. Drive over the map and suck up everything small enough; every thing you swallow
// makes you bigger, until you can lift the towers downtown and the whole map is gone.
(() => {
  const T = THREE, $ = id => document.getElementById(id);
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), TEST = LOCAL && /[?&]test/.test(location.search);
  let account = null; try { account = JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); } catch (e) { }
  const OWNER = LOCAL || (!!account && String(account.name || '').toLowerCase() === 'outernautica');
  if (!OWNER) { $('loading').classList.add('hidden'); $('gate').classList.remove('hidden'); return; }
  const phone = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || matchMedia('(pointer: coarse)').matches;
  const SAVE = 'library.storm.v1'; let best = {}; try { best = JSON.parse(localStorage.getItem(SAVE) || '{}'); } catch (e) { }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  Sound.init(['wind', 'rain', 'thunder', 'thunder2', 'wood', 'metal', 'glass', 'tree', 'house', 'clank', 'thud', 'leaves', 'tower', 'grow', 'done'], 'library.storm.sound');

  // ---------- renderer and scene ----------
  const renderer = new T.WebGLRenderer({ canvas: $('game'), antialias: !phone, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.5 : 2)); renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = phone ? T.PCFShadowMap : T.PCFSoftShadowMap;
  if (window.HubPerf) HubPerf.wrap(renderer);
  const scene = new T.Scene(); scene.fog = new T.FogExp2(0x6c736c, 0.0042);
  const camera = new T.PerspectiveCamera(55, 1, 0.5, 1800);
  const hemi = new T.HemisphereLight(0x9aa49e, 0x3c3528, 0.85); scene.add(hemi);
  const sun = new T.DirectionalLight(0xe6dcc4, 1.25); sun.castShadow = true; sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.4; scene.add(sun, sun.target);
  const flashLight = new T.HemisphereLight(0xdde6ff, 0x404050, 0); scene.add(flashLight);

  function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();

  // ---------- the world ----------
  const K = Models.all(), L = Layout.make(K);
  const groundMat = new T.MeshStandardMaterial({ map: Art.ground(L), roughness: 0.95 });
  const detailTex = Art.detail(); detailTex.repeat.set(1, 1);
  groundMat.onBeforeCompile = sh => { // fine grain tiled over the painted map so it stays sharp up close
    sh.uniforms.uDetail = { value: detailTex };
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\nuniform sampler2D uDetail;').replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= 0.7 + 0.6 * texture2D(uDetail, vUv * 160.0).r;');
  };
  const ground = new T.Mesh(new T.PlaneGeometry(L.size, L.size), groundMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // the land beyond the map edge, so the world doesn't stop
  const farTex = Art.leaves(80); farTex.repeat.set(220, 220);
  const far = new T.Mesh(new T.PlaneGeometry(4800, 4800), new T.MeshStandardMaterial({ color: 0x5d6b45, map: farTex, roughness: 1 })); far.rotation.x = -Math.PI / 2; far.position.y = -0.08; scene.add(far);
  const edgeTrees = [], er = Art.rng(4);
  for (let i = 0; i < 260; i++) { const a = er() * 6.283, d = L.size * 0.53 + er() * 90; let x = Math.cos(a) * d, z = Math.sin(a) * d; x = clamp(x, -L.size * 0.6 - 60, L.size * 0.6 + 60); z = clamp(z, -L.size * 0.6 - 60, L.size * 0.6 + 60); if (Math.abs(x) < L.size / 2 + 6 && Math.abs(z) < L.size / 2 + 6) continue; edgeTrees.push([x, z, er() < 0.5 ? 'pine' : 'bigtree']); }

  // instanced things: one InstancedMesh per kind and material
  const things = [], groups = {};
  for (const t of L.things) (groups[t.k] = groups[t.k] || []).push(t);
  const etGroups = {}; for (const e of edgeTrees) (etGroups[e[2]] = etGroups[e[2]] || []).push(e);
  const m4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3(1, 1, 1), up = new T.Vector3(0, 1, 0), col = new T.Color();
  const ZERO = new T.Matrix4().makeScale(0, 0, 0);
  for (const k in groups) {
    const kd = K[k], list = groups[k], meshes = kd.parts.map(p => { const im = new T.InstancedMesh(p.geo, p.mat, list.length); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); return { im, tint: p.tint }; });
    kd.meshes = meshes; kd.dirty = false;
    list.forEach((t, i) => {
      const o = { k, kd, i, x: t.x, z: t.z, rot: t.rot, r: kd.r, size: kd.size, mass: kd.size * kd.size, state: 0, cell: null };
      m4.compose(v3.set(t.x, 0, t.z), q4.setFromAxisAngle(up, t.rot), s3.set(1, 1, 1));
      for (const M of meshes) { M.im.setMatrixAt(i, m4); if (M.im.instanceColor || M.tint) M.im.setColorAt(i, col.set(M.tint && t.col != null ? t.col : 0xffffff)); }
      things.push(o);
    });
    for (const M of meshes) if (M.im.instanceColor) M.im.instanceColor.needsUpdate = true;
  }
  for (const k in etGroups) { const kd = K[k], list = etGroups[k]; for (const p of kd.parts) { const im = new T.InstancedMesh(p.geo, p.mat, list.length); im.frustumCulled = false; list.forEach((e, i) => { const sc = 1 + (i % 5) * 0.15; im.setMatrixAt(i, m4.compose(v3.set(e[0], 0, e[1]), q4.setFromAxisAngle(up, i), s3.set(sc, sc, sc))); }); scene.add(im); } }

  // spatial grid of standing things
  const CELL = 16, grid = new Map(), gk = (i, j) => i * 4099 + j;
  for (const o of things) { const key = gk(Math.floor(o.x / CELL), Math.floor(o.z / CELL)); if (!grid.has(key)) grid.set(key, []); grid.get(key).push(o); o.cell = key; }
  const unGrid = o => { const c = grid.get(o.cell); if (c) { const i = c.indexOf(o); if (i >= 0) c.splice(i, 1); } };
  const TOTAL = things.length, TOTALMASS = things.reduce((a, o) => a + o.mass, 0);
  // growth: size = 1 + C * eaten^0.5, set so eating everything but the towers is just enough for the towers
  const preTower = things.filter(o => o.size < 26).reduce((a, o) => a + o.mass, 0);
  const C = 30 / Math.sqrt(preTower * 0.94);

  // ---------- the storm ----------
  const FXS = FX.make(scene, Art.cloud(), Art.puff());
  const S = { x: L.start.x, z: L.start.z, vx: 0, vz: 0, sz: 1, show: 1, eaten: 0, mass: 0, t: 0, done: false, flash: 0, bend: new T.Vector2(), nextBolt: 6, fly: [], shake: 0 };
  function dims(sz) { const rg = 1.1 + sz * 1.3; return { rg, rt: 16 + rg * 1.5, H: 210 + sz * 4, exp: clamp(3.2 - sz * 0.06, 1.6, 3.2) }; }

  // ---------- input ----------
  const keys = {}, joy = { x: 0, y: 0, id: null, cx: 0, cy: 0 }, cam = { yaw: 0, pitch: 0.55, look: null };
  addEventListener('keydown', e => { keys[e.code] = true; Sound.start(); });
  addEventListener('keyup', e => { keys[e.code] = false; });
  const view = $('view');
  view.addEventListener('pointerdown', e => {
    Sound.start();
    if ((phone && e.clientX < innerWidth * 0.45) && joy.id === null) { joy.id = e.pointerId; joy.cx = e.clientX; joy.cy = e.clientY; const j = $('joy'); j.style.left = (e.clientX - 60) + 'px'; j.style.top = (e.clientY - 60) + 'px'; j.classList.add('on'); }
    else if (!cam.look) cam.look = { id: e.pointerId, x: e.clientX, y: e.clientY };
    view.setPointerCapture(e.pointerId);
  });
  view.addEventListener('pointermove', e => {
    if (e.pointerId === joy.id) { let dx = e.clientX - joy.cx, dy = e.clientY - joy.cy; const l = Math.hypot(dx, dy), m = 50; if (l > m) { dx *= m / l; dy *= m / l; } joy.x = dx / m; joy.y = dy / m; $('joyKnob').style.transform = `translate(${dx}px,${dy}px)`; }
    else if (cam.look && e.pointerId === cam.look.id) { cam.yaw -= (e.clientX - cam.look.x) * 0.006; cam.pitch = clamp(cam.pitch + (e.clientY - cam.look.y) * 0.003, 0.12, 1.1); cam.look.x = e.clientX; cam.look.y = e.clientY; }
  });
  const endPtr = e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; $('joy').classList.remove('on'); $('joyKnob').style.transform = ''; } if (cam.look && e.pointerId === cam.look.id) cam.look = null; };
  view.addEventListener('pointerup', endPtr); view.addEventListener('pointercancel', endPtr);
  if (!phone) view.addEventListener('wheel', e => { cam.pitch = clamp(cam.pitch + e.deltaY * 0.0008, 0.12, 1.1); }, { passive: true });

  // ---------- HUD ----------
  let toastT = 0; function toast(s, sec = 2.4) { const el = $('toast'); el.textContent = s; el.classList.add('on'); toastT = sec; }
  const fmt = s => { s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const mini = $('mini'), mx = mini.getContext('2d');
  function drawMini() {
    const W = mini.width, k = W / L.size; mx.fillStyle = '#2a3226'; mx.fillRect(0, 0, W, W);
    mx.fillStyle = '#3d4038'; for (const r of L.roads) if (!r.dirt) { mx.save(); mx.strokeStyle = '#555850'; mx.lineWidth = Math.max(1, r.w * k * 0.7); mx.beginPath(); mx.moveTo((r.a[0] + L.size / 2) * k, (r.a[1] + L.size / 2) * k); mx.lineTo((r.b[0] + L.size / 2) * k, (r.b[1] + L.size / 2) * k); mx.stroke(); mx.restore(); }
    for (const o of things) if (o.state === 0) { const big = o.size > S.sz; mx.fillStyle = big ? '#8a6a5a' : '#e8d8a0'; const d = o.size > 5 ? 3 : 1.5; mx.fillRect((o.x + L.size / 2) * k - d / 2, (o.z + L.size / 2) * k - d / 2, d, d); }
    const px = (S.x + L.size / 2) * k, pz = (S.z + L.size / 2) * k; mx.fillStyle = '#ffffff'; mx.beginPath(); mx.arc(px, pz, 3.5, 0, 7); mx.fill();
    mx.strokeStyle = '#ffffff'; mx.lineWidth = 1.5; mx.beginPath(); mx.moveTo(px, pz); mx.lineTo(px - Math.sin(cam.yaw) * 10, pz - Math.cos(cam.yaw) * 10); mx.stroke();
  }
  function hud() {
    const pct = S.eaten / TOTAL * 100;
    $('pctShow').textContent = (pct >= 99.95 ? 100 : pct < 10 ? pct.toFixed(1) : Math.floor(pct)) + '%';
    $('pctBar').style.width = pct + '%';
    $('sizeShow').textContent = S.sz.toFixed(1);
    $('liftShow').textContent = Models.canLift(S.sz);
    const nx = Models.next(S.sz); $('nextShow').textContent = nx ? 'Next: ' + nx[1] + ' at size ' + nx[0] : '';
    $('timeShow').textContent = fmt(S.t);
  }

  // ---------- swallowing ----------
  let sndBudget = 0, lastBig = 0;
  function lift(o) {
    o.state = 1; unGrid(o);
    const dx = o.x - S.x, dz = o.z - S.z; const ax = new T.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
    S.fly.push({ o, a: Math.atan2(dz, dx), rad: Math.hypot(dx, dz), y: 0, ax, spin: (0.8 + Math.random() * 2.5) / Math.sqrt(Math.max(1, o.size)), ang: 0, base: o.rot, tilt: 0 });
    const heavy = o.size > 4;
    if (sndBudget < 6 || heavy) { sndBudget++; const n = o.kd.snd === 'house' && o.size >= 13 ? 'tower' : o.kd.snd; const v = clamp(0.35 + o.size / 12, 0.3, 1); Sound.play(n, v, (0.92 + Math.random() * 0.16) * (heavy ? 0.95 : 1.05)); }
    if (o.size >= 5 && S.t - lastBig > 0.3) { S.shake = Math.min(1.2, S.shake + o.size / 25); lastBig = S.t; }
  }
  function grow(o) {
    S.eaten++; S.mass += o.mass; const before = S.sz; S.sz = Math.min(32, Math.max(S.sz, 1 + C * Math.sqrt(S.mass)));
    const nb = Models.next(before); if (nb && S.sz >= nb[0]) { toast('Size ' + nb[0] + ': you can lift ' + nb[1]); Sound.play('grow', 0.8); }
    if (S.eaten >= TOTAL && !S.done) finish();
  }
  function finish() {
    S.done = true; const t = S.t, prev = best.time; if (!prev || t < prev) best.time = t; best.wins = (best.wins || 0) + 1; try { localStorage.setItem(SAVE, JSON.stringify(best)); } catch (e) { }
    Sound.play('done', 0.9); Sound.music('end');
    setTimeout(() => { $('endTime').textContent = fmt(t); $('endBest').textContent = prev && prev < t ? 'Best: ' + fmt(prev) : 'A new best time'; $('end').classList.remove('hidden'); }, 2500);
  }

  // ---------- main loop ----------
  let mode = 'menu', last = performance.now(), fps = 60, tick = 0;
  const camPos = new T.Vector3(), camLook = new T.Vector3();
  function step(dt) {
    S.t += dt; sndBudget = Math.max(0, sndBudget - dt * 8);
    const D = dims(S.show); S.show += (S.sz - S.show) * Math.min(1, dt * 1.6);
    // move (stick and keys turn with the camera)
    let ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), iz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
    ix += joy.x; iz += joy.y; const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
    if (keys.KeyQ) cam.yaw += dt * 1.6; if (keys.KeyE) cam.yaw -= dt * 1.6;
    const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), wx = ix * c + iz * s, wz = -ix * s + iz * c;
    const spd = 8 + S.show * 0.95, acc = 3.2;
    S.vx += (wx * spd - S.vx) * Math.min(1, dt * acc); S.vz += (wz * spd - S.vz) * Math.min(1, dt * acc);
    // a little wander so it never stands dead still
    S.vx += Math.sin(S.t * 0.7) * 0.6 * dt; S.vz += Math.cos(S.t * 0.53) * 0.6 * dt;
    S.x += S.vx * dt; S.z += S.vz * dt; const lim = L.size / 2 - 4; S.x = clamp(S.x, -lim, lim); S.z = clamp(S.z, -lim, lim);
    // the top trails behind the foot
    S.bend.x += ((-S.vx * 2.2 + Math.sin(S.t * 0.3) * 12) - S.bend.x) * dt * 0.6; S.bend.y += ((-S.vz * 2.2 + Math.cos(S.t * 0.23) * 12) - S.bend.y) * dt * 0.6;
    if (!S.done) cam.yaw += 0; // the camera only turns when you drag
    // pull things in
    const pull = D.rg * 1.55 + 2.5, i0 = Math.floor((S.x - pull - 30) / CELL), i1 = Math.floor((S.x + pull + 30) / CELL), j0 = Math.floor((S.z - pull - 30) / CELL), j1 = Math.floor((S.z + pull + 30) / CELL);
    let blocked = null, nearBig = null;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const cl = grid.get(gk(i, j)); if (!cl) continue;
      for (let n = cl.length - 1; n >= 0; n--) {
        const o = cl[n], d = Math.hypot(o.x - S.x, o.z - S.z);
        if (o.size <= S.sz) { if (d < pull + o.r * 0.6) lift(o); }
        else if (d < D.rg * 0.75 + o.r * 0.85) { blocked = o; }
        else if (d < pull + o.r) nearBig = o;
      }
    }
    if (blocked) { blocked.wob = 1; nearBig = blocked; } // too big: it shakes while the storm passes over it
    if (nearBig && toastT <= 0 && !S.done) { const need = nearBig.size; toast('Too big to lift yet: grow to size ' + need, 1.6); nearBig.wob = Math.max(nearBig.wob || 0, 0.5); }
    // flying things spiral up and vanish into the cloud
    const top = Math.min(D.H * 0.55, 34 + S.show * 7), v = 14 + S.show * 1.6;
    for (let f = S.fly.length - 1; f >= 0; f--) {
      const F = S.fly[f], o = F.o, heavy = Math.sqrt(o.size / Math.max(1, S.sz));
      F.rad += (D.rg * (0.55 + 0.3 * Math.sin(F.a)) - F.rad) * Math.min(1, dt * 1.3);
      F.a += dt * v / Math.max(1.2, F.rad) * (1 - heavy * 0.35);
      F.y += dt * (3 + S.show * 1.1 + F.y * 0.55) * (1.15 - heavy * 0.55);
      F.ang += dt * F.spin * 6; F.tilt = Math.min(1, F.tilt + dt * 0.8);
      const hb = Math.pow(Math.min(1, F.y / D.H), 1.4), x = S.x + Math.cos(F.a) * F.rad + S.bend.x * hb, z = S.z + Math.sin(F.a) * F.rad + S.bend.y * hb;
      q4.setFromAxisAngle(up, F.base + F.ang * 0.4); const tq = new T.Quaternion().setFromAxisAngle(F.ax, F.ang * F.tilt); q4.premultiply(tq);
      const sc = F.y > top * 0.8 ? Math.max(0, 1 - (F.y - top * 0.8) / (top * 0.2)) : 1;
      m4.compose(v3.set(x, F.y + (1 - F.tilt) * 0, z), q4, s3.set(sc, sc, sc));
      for (const M of o.kd.meshes) M.im.setMatrixAt(o.i, m4); o.kd.dirty = true;
      if (F.y >= top) { for (const M of o.kd.meshes) M.im.setMatrixAt(o.i, ZERO); o.state = 2; S.fly.splice(f, 1); grow(o); }
    }
    // things that shake because they're nearly liftable
    for (const o of things) if (o.wob > 0 && o.state === 0) {
      o.wob -= dt * 1.5; const a = Math.sin(S.t * 40 + o.i) * 0.02 * Math.max(0, o.wob);
      m4.compose(v3.set(o.x, 0, o.z), q4.setFromEuler(new T.Euler(a, o.rot, -a)), s3.set(1, 1, 1)); for (const M of o.kd.meshes) M.im.setMatrixAt(o.i, m4); o.kd.dirty = true;
    }
    for (const k in K) if (K[k].dirty) { for (const M of K[k].meshes) M.im.instanceMatrix.needsUpdate = true; K[k].dirty = false; }
    // lightning now and then, thunder after its flash (sound travels slower than light)
    S.nextBolt -= dt; S.flash = Math.max(0, S.flash - dt * 3.2);
    if (S.nextBolt <= 0) {
      S.nextBolt = 5 + Math.random() * 9; const a = cam.yaw + Math.PI + (Math.random() - 0.5) * 1.8, d = 180 + Math.random() * 420, bx = S.x + Math.sin(a) * d * -1, bz = S.z + Math.cos(a) * d * -1;
      FXS.strike(bx, bz, D.H, 1.2 + d / 300); S.flash = 1; Sound.play(Math.random() < 0.5 ? 'thunder' : 'thunder2', clamp(1.1 - d / 700, 0.35, 1), 0.9 + Math.random() * 0.2, d / 340 * 0.5);
    }
    flashLight.intensity = S.flash * 1.6;
    // camera behind and above, further out as the storm grows
    const dist = 20 + S.show * 5.2, ch = Math.sin(cam.pitch) * dist + 4 + S.show * 1.4, hd = Math.cos(cam.pitch) * dist;
    const sk = S.shake * (0.4 + S.show * 0.05); S.shake = Math.max(0, S.shake - dt * 1.4);
    camPos.set(S.x + Math.sin(cam.yaw) * hd, ch, S.z + Math.cos(cam.yaw) * hd);
    camera.position.lerp(camPos, Math.min(1, dt * 4)); camera.position.x += (Math.random() - 0.5) * sk; camera.position.y += (Math.random() - 0.5) * sk;
    camLook.set(S.x, 3 + S.show * 2.6, S.z); camera.lookAt(camLook);
    camera.far = 1800; camera.updateProjectionMatrix();
    scene.fog.density = 0.0042 / (1 + S.show * 0.06);
    // sun shadow box follows the storm
    const sb = 50 + S.show * 7; sun.position.set(S.x - 120, 160, S.z + 60); sun.target.position.set(S.x, 0, S.z); const sc2 = sun.shadow.camera; sc2.left = -sb; sc2.right = sb; sc2.top = sb; sc2.bottom = -sb; sc2.near = 10; sc2.far = 420; sc2.updateProjectionMatrix();
    FX.update(FXS, { x: S.x, z: S.z, rg: D.rg, rt: D.rt, H: D.H, bend: S.bend, exp: D.exp, flash: S.flash, px: innerHeight * renderer.getPixelRatio() * 0.9 }, S.t, dt, camera);
    // sound: the roar grows with the storm
    Sound.loop('wind', clamp(0.35 + S.show * 0.03, 0, 0.95), clamp(1.15 - S.show * 0.012, 0.78, 1.15)); Sound.loop('rain', 0.32);
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('on'); }
  }
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000; last = now; if (dt > 0.1) dt = 0.1; fps += ((1 / Math.max(dt, 0.001)) - fps) * 0.05;
    if (mode === 'play') step(dt); else idle(dt);
    if (++tick % 6 === 0 && mode === 'play') { hud(); drawMini(); }
    renderer.render(scene, camera);
  }
  // the menu shows the storm turning slowly in place
  function idle(dt) {
    S.t += dt * 0.5; const D = dims(S.show); cam.yaw += dt * 0.08;
    const dist = 34, ch = 14;
    camera.position.set(S.x + Math.sin(cam.yaw) * dist, ch, S.z + Math.cos(cam.yaw) * dist); camera.lookAt(S.x, 12, S.z);
    sun.position.set(S.x - 120, 160, S.z + 60); sun.target.position.set(S.x, 0, S.z);
    FX.update(FXS, { x: S.x, z: S.z, rg: D.rg, rt: D.rt, H: D.H, bend: S.bend, exp: D.exp, flash: 0, px: innerHeight * renderer.getPixelRatio() * 0.9 }, S.t, dt, camera);
  }

  function start() {
    mode = 'play'; $('menu').classList.add('hidden'); $('hud').classList.remove('hidden'); Sound.start(); Sound.music('storm');
    cam.yaw = 0; toast(phone ? 'Drag on the left to move. Drag on the right to look round.' : 'WASD or arrows to move. Drag to look round.', 4);
    if (window.HubWarm && !TEST) HubWarm.run({ renderer, scene, camera });
  }
  function restart() { location.reload(); }
  $('playBtn').onclick = start;
  $('howBtn').onclick = $('howBtn2').onclick = () => $('how').classList.remove('hidden');
  $('howClose').onclick = () => $('how').classList.add('hidden');
  $('backBtn').onclick = $('menuBack').onclick = $('endBack').onclick = () => { location.href = '../'; };
  $('againBtn').onclick = restart;
  $('soundBtn').onclick = () => { $('snd').classList.remove('hidden'); $('musVol').value = Sound.vol.music; $('sfxVol').value = Sound.vol.sfx; };
  $('sndClose').onclick = () => $('snd').classList.add('hidden');
  $('musVol').oninput = e => Sound.set({ music: +e.target.value }); $('sfxVol').oninput = e => Sound.set({ sfx: +e.target.value });
  $('bestShow').textContent = best.time ? 'Best time to swallow the whole map: ' + fmt(best.time) : '';
  $('loading').classList.add('hidden'); $('menu').classList.remove('hidden');
  requestAnimationFrame(frame);
  if (TEST) window.__s = { S, K, L, things, keys, joy, cam, start, get mode() { return mode; }, step, renderer, scene, camera, C, TOTAL, TOTALMASS, get fps() { return fps; }, lift, grow, dims };
})();
