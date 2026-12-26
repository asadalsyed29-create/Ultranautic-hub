// Gulper Night: survive on a grounded carrier. Grab things from the depot by day, build and furnish your
// carrier, and be inside before night, when the Space Gulper comes down for anyone still outside.
(() => {
  const $ = id => document.getElementById(id);
  const PI = Math.PI, P = World.PLOT;
  const RELEASE = Date.UTC(2027, 0, 25, 21, 0, 0); // 26 January 2027, 00:00 in Riyadh
  const account = (() => { try { return JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); } catch (e) { return null; } })();
  const OWNER = !!account && String(account.name || '').toLowerCase() === 'outernautica';
  const OPEN = OWNER || Date.now() >= RELEASE;
  const isPhone = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 900);

  // ---------- saved progress ----------
  const SAVE_KEY = 'carrier.save.v1';
  const save = (() => { try { return Object.assign({ coins: 120, nights: 0, pack: [], build: [], c1: '#3f6fd8', c2: '#f2f0e8', name: '' }, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { return { coins: 120, nights: 0, pack: [], build: [], c1: '#3f6fd8', c2: '#f2f0e8', name: '' }; } })();
  const store = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };
  let settings = (() => { try { return Object.assign({ q: isPhone ? 'medium' : 'high', look: 1 }, JSON.parse(localStorage.getItem('carrier.settings') || '{}')); } catch (e) { return { q: isPhone ? 'medium' : 'high', look: 1 }; } })();

  // ---------- gate ----------
  if (!OPEN) { $('gate').classList.remove('hidden'); $('menu').classList.add('hidden'); return; }
  if (OWNER && Date.now() < RELEASE) $('betaTag').classList.remove('hidden');

  // ---------- renderer ----------
  const canvas = $('game');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: settings.q !== 'low', powerPreference: 'high-performance' });
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = settings.q !== 'low'; renderer.shadowMap.type = isPhone && settings.q !== 'high' ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; if (window.HubPerf) HubPerf.wrap(renderer); // phones: cheaper shadow edges; nothing under a pixel drawn (hub/perf3d.js)
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, 1, 0.25, 4600);
  let composer = null, bloom = null;
  function resize() {
    const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, settings.q === 'high' ? 2 : settings.q === 'medium' ? 1.5 : 1);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    if (composer) { composer.setPixelRatio(dpr); composer.setSize(w, h); }
  }
  if (settings.q === 'high' && THREE.EffectComposer) {
    const rtc = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType });
    composer = new THREE.EffectComposer(renderer, rtc); composer.addPass(new THREE.RenderPass(scene, camera));
    bloom = new THREE.UnrealBloomPass(new THREE.Vector2(512, 512), 0.5, 0.5, 0.9); composer.addPass(bloom);
    // last step: the same tone mapping and colour space as drawing straight to the screen
    composer.addPass(new THREE.ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tDiffuse, vUv);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' }));
  }
  addEventListener('resize', resize); resize();

  const M = Mats.init();
  World.build(scene, settings.q, renderer);

  // ---------- placing kits in the world ----------
  // a kit's colliders and 'inside' boxes are in its own frame; put them in the world through a plot + local spot
  const insides = new Set();
  function placeKit(kit, plot, lx, ly, lz, lr) {
    const cols = [], ins = [];
    const rot = (x, z) => [x * Math.cos(lr) + z * Math.sin(lr), -x * Math.sin(lr) + z * Math.cos(lr)];
    for (const c of kit.cols) { const [ax, az] = rot(c.x, c.z), [wx, wz] = World.toWorld(plot, lx + ax, lz + az); cols.push(Phys.add({ x: wx, y: ly + c.y, z: wz, hx: c.hx, hy: c.hy, hz: c.hz, r: plot.a + lr + c.r })); }
    for (const c of kit.insides) { const [ax, az] = rot(c.x, c.z), [wx, wz] = World.toWorld(plot, lx + ax, lz + az); const b = { x: wx, y: ly + c.y, z: wz, hx: c.hx, hy: c.hy, hz: c.hz, r: plot.a + lr + c.r }; b.c = Math.cos(b.r); b.s = Math.sin(b.r); insides.add(b); ins.push(b); }
    return { cols, ins, remove() { cols.forEach(Phys.remove); ins.forEach(b => insides.delete(b)); } };
  }
  function isInside(p) {
    { const S = Models.STATION; if (Math.hypot(p.x, p.z) < S.SHAFT + 0.3 && p.y > S.BOT - 1 && p.y < S.TOP + 1) return true; } // in the elevator shaft
    const L = inLock(p); if (L) return L.doors.outer.f < 0.05;
    for (const b of insides) { const [lx, lz] = Phys.toLocal(b, p.x, p.z); if (Math.abs(lx) <= b.hx && Math.abs(lz) <= b.hz && Math.abs(p.y - b.y) <= b.hy + 0.6) return true; }
    return false;
  }
  function setWorld(obj, plot, lx, ly, lz, lr) { const [wx, wz] = World.toWorld(plot, lx, lz); obj.position.set(wx, ly, wz); obj.rotation.set(0, plot.a + lr, 0); }

  // ---------- airlocks ----------
  // Every airlock runs itself from where the players are: roll up to a door and the lock cycles for you.
  // Outer door opens to space, inner door to the air; only one is ever open, with a pressure cycle between.
  const locks = [];
  const lampOn = (L, col) => { if (L.lampCol !== col) { L.lampCol = col; L.lamp.color.setHex(col); L.lamp.emissive.setHex(col); } };
  function makeLocks(specs, parent, yaw0) {
    for (const o of specs || []) {
      const g = new THREE.Group(); g.position.set(o.ox, 0, o.oz); g.rotation.y = o.ry; parent.add(g); g.updateMatrixWorld(true);
      const wp = new THREE.Vector3(); g.getWorldPosition(wp); const yaw = yaw0 + o.ry;
      const L = { o, g, wx: wp.x, wy: wp.y, wz: wp.z, c: Math.cos(yaw), s: Math.sin(yaw), yaw, pres: true, state: 'idle', open: null, phase: null, t: 0, doors: {} };
      for (const [name, w, h, lz, th] of [['inner', o.iw, o.ih, -0.25, 0.4], ['outer', o.ow, o.oh, o.L + o.T / 2, 0.3]]) {
        const leaves = [-1, 1].map(sx => { const lf = Models.doorLeaf(w / 2 + 0.04, h); lf.position.set(sx * w / 4, o.F, lz); if (sx < 0) lf.rotation.y = PI; g.add(lf); return { lf, sx }; });
        L.doors[name] = { w, h, lz, th, leaves, f: 0, col: null };
      }
      L.lamp = new THREE.MeshStandardMaterial({ color: 0xff3020, emissive: new THREE.Color(0xff3020), emissiveIntensity: 2.4 }); L.lampCol = 0xff3020;
      const lg = new THREE.BoxGeometry(0.5, 0.16, 0.08);
      for (const [y, lz] of [[o.F + o.ih + 0.35, -0.55], [o.F + o.ih + 0.3, 0.1], [o.F + o.oh + 0.3, o.L - 0.1], [o.F + o.oh + 0.4, o.L + o.T + 0.1]]) { const m = new THREE.Mesh(lg, L.lamp); m.position.set(0, y, lz); g.add(m); }
      locks.push(L);
      setDoor(L, 'inner'); setDoor(L, 'outer');
    }
  }
  function setDoor(L, name) {
    const d = L.doors[name], e = d.f * d.f * (3 - 2 * d.f);
    for (const { lf, sx } of d.leaves) lf.position.x = sx * (d.w / 4 + e * d.w / 2 * 0.96);
    const solid = d.f < 0.55;
    if (solid && !d.col) { const lz = d.lz; d.col = Phys.add({ x: L.wx + lz * L.s, y: L.wy + L.o.F + d.h / 2, z: L.wz + lz * L.c, hx: d.w / 2, hy: d.h / 2, hz: d.th, r: L.yaw }); }
    else if (!solid && d.col) { Phys.remove(d.col); d.col = null; }
  }
  function lockLocal(L, p) { const dx = p.x - L.wx, dz = p.z - L.wz; return [dx * L.c - dz * L.s, p.y - L.wy, dx * L.s + dz * L.c]; }
  function lockSound(L, name, vol) { const d = Math.hypot(L.wx - me.p.x, L.wz - me.p.z); if (d < 40) Sound.play(name, vol * (1 - d / 40), pan({ x: L.wx, y: L.wy + 2, z: L.wz })); }
  function openDoor(L, name, phase) { L.open = name; L.state = 'open'; L.phase = phase; L.t = 0; lockSound(L, 'door', 0.8); }
  function startCycle(L, toPres, then) { L.state = 'cycle'; L.cyTo = toPres; L.after = then; L.t = 0; lockSound(L, 'lock', 0.9); }
  const lockBodies = [];
  function lockTick(L, dt) {
    const o = L.o; let nearOut = false, nearIn = false, inCh = false, zoneIn = false, zoneOut = false;
    for (const p of lockBodies) {
      const [lx, ly, lz] = lockLocal(L, p);
      if (Math.abs(lx) > o.W / 2 + 3 || ly < o.F - 3 || ly > o.F + o.H + 2) continue;
      if (lz > o.L + o.T && lz < o.L + o.T + 4.5 && Math.abs(lx) < o.ow / 2 + 2) nearOut = true;
      else if (lz < -0.6 && lz > -4.5 && Math.abs(lx) < o.iw / 2 + 1.5) nearIn = true;
      else if (lz >= -0.6 && lz <= o.L + o.T && Math.abs(lx) < o.W / 2) { inCh = true; if (lz < 1.0) zoneIn = true; if (lz > o.L - 1.0) zoneOut = true; }
    }
    L.t += dt;
    for (const nm of ['inner', 'outer']) { const d = L.doors[nm], want = L.open === nm ? 1 : 0; if (d.f !== want) { d.f += Math.sign(want - d.f) * Math.min(Math.abs(want - d.f), dt / 0.85); setDoor(L, nm); } }
    const shut = L.doors.inner.f === 0 && L.doors.outer.f === 0;
    if (L.state === 'idle') {
      lampOn(L, 0x30d060);
      if (inCh) openDoor(L, L.pres ? 'inner' : 'outer', 'exit');
      else if (nearOut) { if (L.pres) { L.enterSide = 'outer'; startCycle(L, false, 'outer'); } else openDoor(L, 'outer', 'enter'); }
      else if (nearIn) { if (!L.pres) { L.enterSide = 'inner'; startCycle(L, true, 'inner'); } else openDoor(L, 'inner', 'enter'); }
    } else if (L.state === 'cycle') {
      lampOn(L, (L.t * 4 | 0) % 2 ? 0xffa020 : 0x301804);
      if (L.t > 2.4) { L.pres = L.cyTo; openDoor(L, L.after, L.after === L.enterSide ? 'enter' : 'exit'); }
    } else if (L.state === 'open') {
      lampOn(L, 0x30d060);
      const nm = L.open, busy = nm === 'outer' ? (nearOut || zoneOut) : (nearIn || zoneIn);
      if (busy) L.t = Math.min(L.t, 0.2);
      if (L.doors[nm].f >= 1) {
        if (L.phase === 'enter' && inCh && !busy && L.t > 0.6) { L.open = null; L.state = 'closing'; L.next = nm === 'outer' ? 'inner' : 'outer'; L.t = 0; lockSound(L, 'door', 0.7); }
        else if (!inCh && !busy && L.t > (L.phase === 'enter' ? 4 : 2)) { L.open = null; L.state = 'closing'; L.next = null; L.t = 0; lockSound(L, 'door', 0.7); }
        else if (L.phase === 'exit' && inCh && L.t > 12) { L.open = null; L.state = 'closing'; L.next = nm === 'outer' ? 'inner' : 'outer'; L.t = 0; lockSound(L, 'door', 0.7); }
      }
    } else if (L.state === 'closing') {
      lampOn(L, 0xff3020);
      if (shut) { if (L.next) { L.enterSide = null; startCycle(L, L.next === 'inner', L.next); } else L.state = 'idle'; }
    }
  }
  function inLock(p) {
    for (const L of locks) { const o = L.o, [lx, ly, lz] = lockLocal(L, p); if (Math.abs(lx) < o.W / 2 && lz > -0.8 && lz < o.L + 0.1 && ly > o.F - 0.3 && ly < o.F + o.H) return L; }
    return null;
  }

  // ---------- prototypes (built once, cloned for every copy) ----------
  const protos = {};
  function proto(kind, id) {
    const key = kind + ':' + id; if (protos[key]) return protos[key];
    const kit = kind === 'f' ? Models.furn(id) : Models.ext(id);
    return protos[key] = { kit, group: kit.build() };
  }
  const cloneOf = (kind, id) => proto(kind, id).group.clone();
  const infoOf = (kind, id) => kind === 'f' ? Models.FURN[id] : Models.EXT[id];

  // ---------- the depot ----------
  const stationKit = Models.station(), stationObj = stationKit.build(); scene.add(stationObj);
  // the space highway from the station out to the junction by the home decks, and the traffic on it
  const hwKit = Models.highway(P.HZ, P.R0), hwObj = hwKit.build(); scene.add(hwObj); for (const c of hwKit.cols) Phys.add(Object.assign({}, c));
  const HWY = Models.HW, laneTex = Models.laneMaterial().map;
  const traffic = (() => {
    const k = new Kit(), Mm = Mats.M;
    k.box(Mm.hull, 2.4, 1.3, 6.4, 0, 0, 0); k.box(Mm.hullDark, 2.6, 0.5, 5.6, 0, -0.6, 0.2); k.box(Mm.hullRed, 2.42, 0.18, 6.0, 0, 0.25, 0);
    k.geo(Mm.glass, new THREE.SphereGeometry(0.9, 16, 8, 0, PI * 2, 0, PI / 2), 0, 0.6, -2.2, 0, 0, 0, 1, 0.6, 1.4);
    for (const sx of [-1, 1]) { k.box(Mm.hullDark, 1.6, 0.16, 2.4, sx * 1.9, -0.2, 1.2); k.cyl(Mm.steelDark, 0.4, 0.5, 1.0, sx * 0.7, 0, 3.6, 12, PI / 2); k.cyl(Mm.lightCool, 0.36, 0.36, 0.05, sx * 0.7, 0, 4.12, 12, PI / 2); }
    k.box(Mm.lightAmber, 0.2, 0.2, 0.1, 0, 0.1, -3.25);
    const N = 18, g = k.build(false), meshes = g.children.map(m => { const im = new THREE.InstancedMesh(m.geometry, m.material, N); im.frustumCulled = false; scene.add(im); return im; });
    const ships = []; for (let i = 0; i < N; i++) ships.push({ dir: i % 2 ? 1 : -1, z0: -HWY.FAR + (i / N) * 2 * HWY.FAR, sp: 30 + (i * 7) % 14, y: 11 + (i % 3) * 3 });
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), pos = new THREE.Vector3();
    const xAt = (z, side) => { const b = Math.abs(z) < 70 ? 0.5 * (1 + Math.cos(PI * z / 70)) : 0; return side * (5 + 36 * b); };
    return { tick(t) { const span = 2 * HWY.FAR; ships.forEach((s, i) => {
      let z = ((s.z0 + s.dir * s.sp * t) % span + span) % span - HWY.FAR; const side = s.dir > 0 ? 1 : -1, x = xAt(z, side), x2 = xAt(z + s.dir, side);
      e.set(0, Math.atan2(x - x2, -s.dir) , 0); q.setFromEuler(e); pos.set(x, s.y, z); m4.compose(pos, q, one); for (const im of meshes) im.setMatrixAt(i, m4); });
      for (const im of meshes) im.instanceMatrix.needsUpdate = true; } };
  })();
  for (const c of stationKit.cols) Phys.add(Object.assign({}, c));
  for (const c of stationKit.insides) { const b = Object.assign({}, c); b.c = Math.cos(b.r); b.s = Math.sin(b.r); insides.add(b); }
  stationObj.updateMatrixWorld(true); makeLocks(stationKit.locks, stationObj, 0);
  // what's inside each deck (stands, showroom furniture, signs) is only drawn near you
  const deckObjs = stationKit.decks.map(dk => { const g = dk.kit.build(); g.traverse(o => { o.castShadow = false; }); g.visible = false; scene.add(g); return { g, y0: dk.y0, d: dk.d }; });
  const stands = Models.DEPOT.stands;

  // ---------- plots and carriers ----------
  const carrierKit = Models.carrier('CV-0');
  const carrierProto = carrierKit.build();
  // stencilled hull number, painted on and worn
  function hullNumberMat(text) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 200; const x = c.getContext('2d');
    x.font = 'bold 170px Impact, "Arial Narrow", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(226,222,208,0.9)'; x.fillText(text, 256, 104);
    // stencil bridges and wear
    x.globalCompositeOperation = 'destination-out'; const r = Tex.rng(text.charCodeAt(3) * 17);
    for (let i = 0; i < 6; i++) x.fillRect(40 + i * 80 + r() * 30, 0, 6, 200);
    for (let i = 0; i < 1400; i++) { x.globalAlpha = 0.3 + r() * 0.7; x.fillRect(r() * 512, r() * 200, 1 + r() * 5, 1 + r() * 3); }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.7, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
  }
  const deckKit = Models.deck(P.W, P.D, P.CARRIER_Z), deckProto = deckKit.build();
  const plotObjs = World.plots.map((plot, i) => {
    const g = new THREE.Group(); scene.add(g);
    // mooring deck
    const dk = deckProto.clone(); setWorld(dk, plot, 0, 0, 0, 0); g.add(dk); placeKit(deckKit, plot, 0, 0, 0, 0);
    // carrier (shares geometry; its own hull number)
    const car = carrierProto.clone();
    const nm = hullNumberMat('CV-' + (i + 1)), ng = new THREE.PlaneGeometry(7, 2.7);
    for (const [x, z, ry] of [[-14, -8.6 - 0.27, PI], [14, -8.6 - 0.27, PI], [-14, 8.6 + 0.27, 0], [14, 8.6 + 0.27, 0]]) { const d = new THREE.Mesh(ng, nm); d.position.set(x, 4.6, z); d.rotation.y = ry; car.add(d); }
    setWorld(car, plot, 0, 0, P.CARRIER_Z, 0); g.add(car);
    placeKit(carrierKit, plot, 0, 0, P.CARRIER_Z, 0);
    car.updateMatrixWorld(true); makeLocks(carrierKit.locks, car, plot.a);
    // sign at the front
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.1), Mats.label('EMPTY PLOT', 512, 96)); const signPost = new THREE.Mesh(new THREE.BoxGeometry(6.3, 1.4, 0.15), M.hullDark);
    setWorld(signPost, plot, 0, 2.2, 1.5, 0); setWorld(sign, plot, 0, 2.2, 1.42, 0); sign.rotation.y += PI; g.add(signPost); g.add(sign);
    for (const sx of [-2.8, 2.8]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.6, 0.15), M.steelDark); setWorld(leg, plot, sx, 0.8, 1.5, 0); g.add(leg); }
    return { plot, g, sign, built: [], owner: null };
  });
  function setSign(i, name) { const s = plotObjs[i].sign; s.material.map.dispose(); s.material.dispose(); s.material = Mats.label(name ? name.toUpperCase() + "'S CARRIER" : 'EMPTY PLOT', 512, 96, name ? {} : { fg: '#9a9a90', edge: '#5a5a55' }); }

  // ---------- builds on a plot ----------
  // build entries: { t: 'f'|'e', id, x, z, y, r } in plot space
  function showBuild(i, list) {
    const po = plotObjs[i];
    for (const b of po.built) { po.g.remove(b.obj); b.handle.remove(); }
    po.built = [];
    for (const e of (list || [])) {
      if (!infoOf(e.t, e.id)) continue;
      const obj = cloneOf(e.t, e.id); setWorld(obj, po.plot, e.x, e.y, e.z, e.r); po.g.add(obj);
      po.built.push({ e, obj, handle: placeKit(proto(e.t, e.id).kit, po.plot, e.x, e.y, e.z, e.r) });
    }
  }

  // ---------- players ----------
  const me = { p: new THREE.Vector3(), v: new THREE.Vector3(), mesh: null, plot: 0, alive: true, inside: false, grounded: false, nightAlive: false, lastGround: 0 };
  const others = new Map(); // id -> { name, c1, c2, plot, build, mesh, tag, tp, inside }
  function nameTag(text, see) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
    let fs = 30; x.font = `bold ${fs}px Arial, sans-serif`; while (x.measureText(text).width > 244 && fs > 14) x.font = `bold ${--fs}px Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,0.7)'; x.strokeText(text, 128, 32); x.fillStyle = '#fff'; x.fillText(text, 128, 32);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: !see, transparent: true })); s.scale.set(2.4, 0.6, 1); s.renderOrder = 5; return s;
  }
  function spawnAtHome() { const pl = World.plots[me.plot]; const [x, z] = World.toWorld(pl, 0, P.CARRIER_Z + 2); me.p.set(x, 2.2, z); me.v.set(0, 0, 0); camYaw = pl.a + PI; }

  // ---------- camera ----------
  let camYaw = 0, camPitch = 0.32, camDist = 7.5;
  const camTarget = new THREE.Vector3(), tmpV = new THREE.Vector3(), tmpD = new THREE.Vector3();
  function updateCamera(dt) {
    camTarget.lerp(tmpV.copy(me.p).add({ x: 0, y: 0.9, z: 0 }), Math.min(1, dt * 12));
    const cp = Math.cos(camPitch); tmpD.set(Math.sin(camYaw) * cp, Math.sin(camPitch), Math.cos(camYaw) * cp);
    let d = Phys.ray(camTarget, tmpD, camDist);
    d = Math.max(0.6, d - 0.35);
    camera.position.copy(camTarget).addScaledVector(tmpD, d);
    camera.lookAt(camTarget);
  }

  // ---------- input ----------
  const keys = {}; const joy = { x: 0, y: 0, id: null, cx: 0, cy: 0 };
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; keys[e.code] = true; if (e.code === 'Space') { jumpReq = true; e.preventDefault(); } if (e.code === 'KeyE') actionBtn.click(); if (e.code === 'KeyB') togglePanel('build'); if (e.code === 'KeyI') togglePanel('pack'); if (e.code === 'KeyR' && placing) rotatePlace(1); if (e.code === 'Escape') closePanels(); });
  addEventListener('keyup', e => { keys[e.code] = false; });
  let jumpReq = false;
  const view = $('view'); let drag = null;
  view.addEventListener('pointerdown', e => {
    if (isPhone && e.pointerType === 'touch' && e.clientX < innerWidth * 0.4 && joy.id === null) { joy.id = e.pointerId; joy.cx = e.clientX; joy.cy = e.clientY; $('joy').style.left = (e.clientX - 60) + 'px'; $('joy').style.top = (e.clientY - 60) + 'px'; $('joy').classList.add('on'); view.setPointerCapture(e.pointerId); return; }
    if (!drag) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; view.setPointerCapture(e.pointerId); }
  });
  view.addEventListener('pointermove', e => {
    if (e.pointerId === joy.id) { let dx = e.clientX - joy.cx, dy = e.clientY - joy.cy; const l = Math.hypot(dx, dy); if (l > 50) { dx *= 50 / l; dy *= 50 / l; } joy.x = dx / 50; joy.y = dy / 50; $('joyKnob').style.transform = `translate(${dx}px,${dy}px)`; return; }
    if (drag && e.pointerId === drag.id) { const s = 0.0055 * settings.look; camYaw -= (e.clientX - drag.x) * s; camPitch = Math.max(me.inside ? -0.35 : -1.3, Math.min(me.inside ? 1.25 : 1.35, camPitch + (e.clientY - drag.y) * s)); drag.x = e.clientX; drag.y = e.clientY; }
  });
  const endPtr = e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; $('joyKnob').style.transform = ''; $('joy').classList.remove('on'); } if (drag && e.pointerId === drag.id) drag = null; };
  view.addEventListener('pointerup', endPtr); view.addEventListener('pointercancel', endPtr);
  view.addEventListener('wheel', e => { camDist = Math.max(3, Math.min(16, camDist + e.deltaY * 0.01)); }, { passive: true });
  const hold = { up: false, down: false };
  $('jumpBtn').addEventListener('pointerdown', e => { jumpReq = true; hold.up = true; e.preventDefault(); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) { $('jumpBtn').addEventListener(ev, () => { hold.up = false; }); $('downBtn').addEventListener(ev, () => { hold.down = false; }); }
  $('downBtn').addEventListener('pointerdown', e => { hold.down = true; e.preventDefault(); });
  if (isPhone) document.body.classList.add('phone');

  // ---------- day / night ----------
  let lastNight = null, lastDay = null, duskWarned = false;
  function clockTick(clk) {
    if (lastNight === null) { lastNight = clk.night; lastDay = clk.day; me.nightAlive = false; }
    if (!clk.night && clk.left < 30 && !duskWarned) { duskWarned = true; Sound.sting('dusk', 0.9); toast('Night is coming. Get inside your carrier.'); }
    if (clk.night && !lastNight) { // night falls
      duskWarned = false; me.nightAlive = me.alive; toast('Night. The Space Gulper is out. Stay inside.');
      setTimeout(() => Sound.play('roar', 0.8), 1500);
    }
    if (!clk.night && lastNight) { // dawn
      if (me.nightAlive && me.alive) { const reward = 100 + Math.min(10, save.nights) * 10; save.coins += reward; save.nights++; store(); toast(`You survived the night. +${reward} coins`); }
      Sound.sting('dawn', 0.9); spawnSalvage();
    }
    if (clk.day !== lastDay) { lastDay = clk.day; spawnSalvage(); }
    lastNight = clk.night;
    // HUD
    const m = Math.floor(clk.left / 60), s = Math.floor(clk.left % 60);
    $('clock').textContent = (clk.night ? 'Night ' : 'Day ') + (clk.day % 1000) + ' · ' + (clk.night ? 'dawn in ' : 'night in ') + m + ':' + String(s).padStart(2, '0');
    $('clockBar').style.width = ((clk.night ? 1 - clk.f : 1 - clk.f) * 100).toFixed(1) + '%';
    $('hud').classList.toggle('night', clk.night);
  }

  // ---------- the station (a furniture store where everything is free) ----------
  // Every deck's name tags are painted into one texture, made when you step onto that deck. Only the few
  // most recent decks keep theirs, so a phone doesn't fill up with textures.
  let taken = { day: -1, salv: {} }; // salv: id -> 1 (salvage crates opened today)
  const tagGroups = {}, tagOrder = [];
  function buildTags(d) {
    const list = Models.DEPOT.tags[d]; if (!list || tagGroups[d]) return;
    const rows = Math.ceil(list.length / 4), H = rows * 80 <= 1024 ? 1024 : 2048, c = document.createElement('canvas'); c.width = 1024; c.height = H; const x = c.getContext('2d');
    const col = '#' + ST.SECTIONS[d].color.toString(16).padStart(6, '0'), k = new Kit();
    x.fillStyle = '#20262c'; x.fillRect(0, 0, 1024, H); x.textAlign = 'center'; x.textBaseline = 'middle';
    const fit = (t, size, bold, max) => { let fs = size; x.font = `${bold ? 'bold ' : ''}${fs}px "Arial Narrow", Arial, sans-serif`; while (x.measureText(t).width > max && fs > 10) x.font = `${bold ? 'bold ' : ''}${--fs}px "Arial Narrow", Arial, sans-serif`; };
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    const mat = new THREE.MeshStandardMaterial({ map: t, emissive: new THREE.Color(0xffffff), emissiveMap: t, emissiveIntensity: 0.3, roughness: 0.6 });
    list.forEach((g, n) => {
      const cx = (n % 4) * 256, cy = Math.floor(n / 4) * 80; if (cy + 80 > H) return;
      x.fillStyle = '#f2efe6'; x.fillRect(cx + 2, cy + 2, 252, 76); x.fillStyle = col; x.fillRect(cx + 2, cy + 2, 252, 8);
      x.fillStyle = '#1c2024';
      if (g.b) { fit(g.a, 32, true, 236); x.fillText(g.a, cx + 128, cy + 34); fit(g.b, 19, false, 236); x.fillStyle = '#4d5359'; x.fillText(g.b, cx + 128, cy + 62); }
      else { fit(g.a, 34, true, 236); x.fillText(g.a, cx + 128, cy + 44); }
      const pg = new THREE.PlaneGeometry(g.w, g.h), uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (cx + 2 + uv.getX(i) * 252) / 1024, 1 - (cy + 2 + (1 - uv.getY(i)) * 76) / H);
      k.geo(mat, pg, g.x, g.y, g.z, 0, g.ry, 0);
    });
    t.needsUpdate = true; const grp = k.build(false); scene.add(grp);
    tagGroups[d] = { g: grp, t, mat }; tagOrder.push(d);
    while (tagOrder.length > 3) { const o = tagOrder.shift(), G = tagGroups[o]; scene.remove(G.g); G.g.traverse(m => { if (m.isMesh) m.geometry.dispose(); }); G.t.dispose(); G.mat.dispose(); delete tagGroups[o]; }
  }
  // ---------- the station elevator ----------
  // One car in a glass shaft. Roll in and pick a deck, or call it from any deck. Gates close the shaft
  // wherever the car isn't. Each player runs the car on their own screen.
  const ST = Models.STATION;
  const lift = { y: 0, deck: ST.BASE, target: ST.BASE, moving: false, car: Models.liftCar(), col: null, gates: [] };
  scene.add(lift.car);
  // The car's floor is round (radius 2.45), so it's made of three turned boxes that cover all of it: one
  // square box left gaps by the walls you could roll into and drop down the shaft. While it moves, a wall
  // closes the door side so you can't roll out between decks.
  function liftCol() {
    if (lift.col) for (const c of lift.col) Phys.remove(c);
    lift.col = [0, PI / 3, 2 * PI / 3].map(r => Phys.add({ x: 0, y: lift.y - 0.15, z: 0, hx: 2.45, hy: 0.15, hz: 1.42, r }));
    if (lift.moving) lift.col.push(Phys.add({ x: 0, y: lift.y + 1.6, z: ST.SHAFT - 0.25, hx: 1.5, hy: 1.6, hz: 0.12, r: 0 }));
    lift.car.position.y = lift.y;
  }
  for (let d = 0; d < ST.N; d++) {
    const g = new THREE.Group(); g.position.set(0, ST.y0(d), ST.SHAFT + 0.05); scene.add(g);
    const leaves = [-1, 1].map(sx => { const lf = Models.doorLeaf(1.45, 3.0); lf.position.set(sx * 0.72, 0, 0); if (sx < 0) lf.rotation.y = PI; g.add(lf); return { lf, sx }; });
    lift.gates.push({ g, leaves, f: d === ST.BASE ? 1 : 0, col: null, d });
  }
  function gateSet(G) {
    for (const { lf, sx } of G.leaves) lf.position.x = sx * (0.72 + G.f * 1.4);
    const solid = G.f < 0.6;
    if (solid && !G.col) G.col = Phys.add({ x: 0, y: ST.y0(G.d) + 1.5, z: ST.SHAFT + 0.05, hx: 1.5, hy: 1.5, hz: 0.2, r: 0 });
    else if (!solid && G.col) { Phys.remove(G.col); G.col = null; }
  }
  lift.gates.forEach(gateSet); liftCol();
  Phys.add({ x: 0, y: ST.BOT - 0.6, z: 0, hx: ST.SHAFT + 0.2, hy: 0.3, hz: ST.SHAFT + 0.2, r: 0 }); // the shaft has a bottom
  const inCar = p => Math.hypot(p.x, p.z) < ST.SHAFT - 0.2 && p.y > lift.y - 0.3 && p.y < lift.y + 3;
  function liftGo(d) {
    if (d === lift.deck && !lift.moving) return;
    lift.target = d; lift.moving = true; lift.wait = 0.7; Sound.play('door', 0.6); closePanels();
  }
  function liftAction() {
    if (inCar(me.p)) return lift.moving ? { label: 'Going to ' + ST.label(lift.target).toLowerCase(), off: true } : { label: 'Elevator', run: openLift };
    const d = Math.round((me.p.y - 0.5) / ST.DH) + ST.BASE; if (d < 0 || d >= ST.N || Math.abs(me.p.y - 0.5 - ST.y0(d)) > 1.2) return null;
    if (Math.hypot(me.p.x, me.p.z - (ST.SHAFT + 1.4)) > 2.4) return null;
    if (lift.deck === d && !lift.moving) return null;
    return lift.moving && lift.target === d ? { label: 'Elevator coming', off: true } : { label: 'Call elevator', run: () => liftGo(d) };
  }
  function openLift() {
    closePanels(); const box = $('liftList'); box.innerHTML = '';
    ST.SECTIONS.map((sec, d) => [sec, d]).reverse().forEach(([sec, d]) => { const b = document.createElement('button'); if (d === lift.deck) b.className = 'here'; b.style.setProperty('--c', '#' + sec.color.toString(16).padStart(6, '0')); b.innerHTML = `<b>${ST.label(d)}${d === lift.deck ? '  (you are here)' : ''}</b><span>${sec.name}</span>`; b.onclick = () => { Sound.play('click', 0.6); liftGo(d); }; box.appendChild(b); });
    const here = box.querySelector('.here'); if (here) setTimeout(() => here.scrollIntoView({ block: 'center' }), 0);
    $('liftPanel').classList.remove('hidden');
  }
  // draw the insides of only the deck you're on (or the few you can see into from outside)
  function deckView() {
    const v = DBG.cam ? camera.position : me.p, edge = Math.hypot(Math.max(0, Math.abs(v.x) - ST.W2), Math.max(0, Math.abs(v.z) - ST.D2)), inSt = ST.inside(v.x, v.z) && v.y > ST.BOT - 1 && v.y < ST.TOP;
    for (const D of deckObjs) D.g.visible = edge < 60 && Math.abs(v.y - (D.y0 + 3.5)) < (inSt ? 4.6 : 9);
    for (const D of deckObjs) { if (D.g.visible && inSt && !tagGroups[D.d]) buildTags(D.d); const G = tagGroups[D.d]; if (G) G.g.visible = D.g.visible; }
    const c = camera.position; for (const L of locks) L.g.visible = Math.hypot(L.wx - c.x, L.wy - c.y, L.wz - c.z) < 150; // far airlock doors aren't worth drawing
  }
  function liftTick(dt) {
    for (const G of lift.gates) { const want = !lift.moving && lift.deck === G.d ? 1 : 0; if (G.f !== want) { G.f += Math.sign(want - G.f) * Math.min(Math.abs(want - G.f), dt / 0.7); gateSet(G); } }
    if (!lift.moving) return;
    if (lift.wait > 0) { lift.wait -= dt; return; } // let the gates shut first
    const ty = ST.y0(lift.target), dy = ty - lift.y, riding = inCar(me.p);
    const step = Math.sign(dy) * Math.min(Math.abs(dy), dt * Math.min(20, 1.5 + Math.abs(dy) * 1.6));
    lift.y += step; liftCol();
    if (riding) { me.p.y = lift.y + 0.5; me.v.y = 0; me.grounded = true; }
    if (Math.abs(ty - lift.y) < 0.002) { lift.y = ty; lift.moving = false; liftCol(); lift.deck = lift.target; Sound.play('door', 0.6); Sound.play('click', 0.5); }
  }

  // ---------- salvage crates ----------
  let salvage = [];
  const salvageProto = Models.salvage();
  function spawnSalvage() {
    for (const s of salvage) { scene.remove(s.obj); if (s.col) Phys.remove(s.col); }
    const clk = World.clock(); if (taken.day !== clk.day) taken = { day: clk.day, salv: {} };
    salvage = World.salvageSpots(clk.day).filter(s => !taken.salv[s.id]).map(s => { const o = salvageProto.clone(); o.position.set(s.x, s.y, s.z); o.rotation.set(s.z * 0.1, s.x, s.y * 0.1); scene.add(o); return { ...s, obj: o, col: Phys.add({ x: s.x, y: s.y + 0.35, z: s.z, hx: 0.7, hy: 0.5, hz: 0.7, r: 0 }) }; });
  }

  // ---------- context action (the big button) ----------
  const actionBtn = $('actionBtn'); let action = null;
  function findAction() {
    if (placing || !me.alive) return null;
    const clk = World.clock();
    if (ST.inside(me.p.x, me.p.z, 1) && me.p.y > ST.BOT - 1 && me.p.y < ST.TOP) {
      const la = liftAction(); if (la) return la;
      let best = null, bd = 99;
      for (const s of stands) { if (Math.abs(s.y - me.p.y) > 2) continue; const d = Math.hypot(s.x - me.p.x, s.z - me.p.z); if (d < s.r && d / s.r < bd) { bd = d / s.r; best = s; } }
      if (best) return { label: 'Take ' + infoOf(best.t, best.id).name, run: () => takeItem(best) };
    }
    for (const s of salvage) if (Math.hypot(s.x - me.p.x, s.y + 0.35 - me.p.y, s.z - me.p.z) < 3.0) return { label: 'Open salvage crate', run: () => requestSalvage(s.id) };
    if (editMode) {
      const po = plotObjs[me.plot]; let best = null, bd = 3.5;
      for (const b of po.built) { const [wx, wz] = World.toWorld(po.plot, b.e.x, b.e.z); const d = Math.hypot(wx - me.p.x, wz - me.p.z); if (d < bd && Math.abs(b.e.y - (me.p.y - 0.5)) < 4.5) { bd = d; best = b; } }
      if (best) return { label: 'Pick up ' + infoOf(best.e.t, best.e.id).name, run: () => pickUp(best) };
    }
    return null;
  }
  actionBtn.addEventListener('click', () => { if (action && action.run) { Sound.play('click', 0.6); action.run(); } });

  // everything in the station is free and never runs out: take as many as you like
  function takeItem(s) {
    save.pack.push({ t: s.t, id: s.id }); store(); Sound.play('take', 0.9);
    const n = save.pack.filter(p => p.t === s.t && p.id === s.id).length;
    toast(infoOf(s.t, s.id).name + ' added to your pack' + (n > 1 ? ` (you have ${n})` : '')); renderPack();
  }
  function requestSalvage(id) { if (Net.role === 'guest') Net.toKeeper({ t: 'salv', day: taken.day, id }); else grantSalvage('host', id); }
  function grantSalvage(who, id) {
    if (taken.salv[id]) return; taken.salv[id] = 1; broadcastTaken();
    const s = World.salvageSpots(taken.day)[id]; removeSalvage(id);
    if (who === 'host') gotSalvage(s.coins); else Net.toOne(who, { t: 'salvok', coins: s.coins });
  }
  function gotSalvage(c) { save.coins += c; store(); Sound.play('coins', 0.9); toast(`+${c} coins`); }
  function removeSalvage(id) { const k = salvage.findIndex(s => s.id === id); if (k >= 0) { scene.remove(salvage[k].obj); Phys.remove(salvage[k].col); salvage.splice(k, 1); } }

  // ---------- placing things ----------
  let placing = null, editMode = false;
  function startPlace(t, id, fromPack, paid) {
    closePanels();
    const ghost = cloneOf(t, id); ghost.traverse(o => { if (o.isMesh) { o.material = M.ghostOk; o.castShadow = false; } }); scene.add(ghost);
    placing = { t, id, ghost, r: Math.round((camYaw + PI - World.plots[me.plot].a) / (PI / 2)) * (PI / 2), fromPack, paid, ok: false }; // door faces you
    $('placeBar').classList.remove('hidden'); $('placeName').textContent = infoOf(t, id).name;
  }
  function rotatePlace(d) { if (placing) { placing.r += d * PI / 12; Sound.play('click', 0.4); } }
  function updatePlace() {
    if (!placing) return;
    const inf = infoOf(placing.t, placing.id), pl = World.plots[me.plot];
    const ahead = (placing.t === 'f' ? 1.6 : 1.5) + Math.max(inf.w, inf.d) / 2;
    const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
    const wx = me.p.x + fx * ahead, wz = me.p.z + fz * ahead;
    let [lx, lz] = World.toLocal(pl, wx, wz);
    if (placing.t === 'e') { lx = Math.round(lx * 2) / 2; lz = Math.round(lz * 2) / 2; }
    const lr = placing.r; // turns only with the buttons
    const [cx, cz] = World.toWorld(pl, lx, lz);
    const maxY = inf.upper ? 99 : me.p.y + 0.4;
    const sup = Phys.supportAt(cx, cz, maxY);
    let ok = true;
    // every corner on your plot
    const c = Math.cos(lr), s = Math.sin(lr);
    for (const [ax, az] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const px = ax * inf.w / 2, pz = az * inf.d / 2, qx = lx + px * c + pz * s, qz = lz - px * s + pz * c; if (Math.abs(qx) > P.W / 2 - 0.3 || qz < 0.3 || qz > P.D - 0.3) ok = false; }
    if (inf.upper && sup.y < 2.5) ok = false;
    // extensions on the ground can't overlap the carrier
    if (placing.t === 'e' && !inf.upper && sup.y < 1 && Math.abs(lx) < 26 + 9 + inf.w / 2 && Math.abs(lz - P.CARRIER_Z) < 9 + inf.d / 2) ok = false;
    placing.ok = ok; placing.lx = lx; placing.lz = lz; placing.y = sup.y; placing.lr = lr;
    setWorld(placing.ghost, pl, lx, sup.y + 0.01, lz, lr);
    const mat = ok ? M.ghostOk : M.ghostBad; placing.ghost.traverse(o => { if (o.isMesh) o.material = mat; });
    $('placeOk').disabled = !ok;
  }
  function confirmPlace() {
    if (!placing || !placing.ok) return;
    const e = { t: placing.t, id: placing.id, x: +placing.lx.toFixed(2), z: +placing.lz.toFixed(2), y: +placing.y.toFixed(3), r: +placing.lr.toFixed(4) };
    if (placing.fromPack != null) { const k = save.pack.findIndex(p => p.t === placing.t && p.id === placing.id); if (k >= 0) save.pack.splice(k, 1); }
    save.build.push(e); store(); scene.remove(placing.ghost); placing = null; $('placeBar').classList.add('hidden');
    showBuild(me.plot, save.build); sendBuild(); Sound.play(e.t === 'e' ? 'build' : 'place', 0.9); renderPack();
  }
  function cancelPlace() {
    if (!placing) return;
    if (placing.paid) { save.coins += placing.paid; store(); toast('Refunded ' + placing.paid + ' coins'); }
    scene.remove(placing.ghost); placing = null; $('placeBar').classList.add('hidden');
  }
  function pickUp(b) {
    const k = save.build.indexOf(b.e); if (k < 0) return;
    // a room with things standing on it: those come too
    save.build.splice(k, 1); save.pack.push({ t: b.e.t, id: b.e.id }); store();
    showBuild(me.plot, save.build); sendBuild(); Sound.play('take', 0.8); renderPack(); toast(infoOf(b.e.t, b.e.id).name + ' is in your pack');
  }
  $('placeOk').onclick = confirmPlace; $('placeCancel').onclick = cancelPlace; $('rotL').onclick = () => rotatePlace(-1); $('rotR').onclick = () => rotatePlace(1);

  // ---------- panels ----------
  const thumbs = {};
  const rt = new THREE.WebGLRenderTarget(160, 160, { encoding: THREE.sRGBEncoding });
  function thumb(t, id) {
    const key = t + id; if (thumbs[key]) return thumbs[key];
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x555555, 1.1)); const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(3, 5, -4); sc.add(dl);
    const o = cloneOf(t, id); sc.add(o); const box = new THREE.Box3().setFromObject(o), c = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length() * 0.55;
    const cam = new THREE.PerspectiveCamera(35, 1, 0.1, 200); cam.position.set(c.x - r * 1.5, c.y + r * 1.2, c.z - r * 2.2); cam.lookAt(c);
    const oldBg = scene.background; renderer.setRenderTarget(rt); renderer.setClearColor(0x2a3038, 1); renderer.clear(); renderer.render(sc, cam); renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 1);
    const px = new Uint8Array(160 * 160 * 4); renderer.readRenderTargetPixels(rt, 0, 0, 160, 160, px);
    const cv = document.createElement('canvas'); cv.width = cv.height = 160; const x = cv.getContext('2d'), im = x.createImageData(160, 160);
    for (let y = 0; y < 160; y++) im.data.set(px.subarray((159 - y) * 640, (160 - y) * 640), y * 640);
    x.putImageData(im, 0, 0); return thumbs[key] = cv.toDataURL();
  }
  function togglePanel(which) { const el = $(which + 'Panel'), open = el.classList.contains('hidden'); closePanels(); if (open) { el.classList.remove('hidden'); if (which === 'pack') renderPack(); if (which === 'build') renderBuild(); } }
  function closePanels() { for (const p of ['pack', 'build', 'settings', 'lift']) $(p + 'Panel').classList.add('hidden'); Wardrobe.close(); }
  // the pack has no limit; the same things are shown once with how many you have
  function packGroups() { const m = new Map(); save.pack.forEach((p, i) => { const key = p.t + ':' + p.id; if (!m.has(key)) m.set(key, { t: p.t, id: p.id, i, n: 0 }); m.get(key).n++; }); return [...m.values()]; }
  function renderPack() {
    $('packCount').textContent = save.pack.length + (save.pack.length === 1 ? ' thing' : ' things');
    const g = $('packGrid'); g.innerHTML = '';
    if (!save.pack.length) { g.innerHTML = '<p class="empty">Your pack is empty. Everything in the Supply Station is free: walk up to anything and take it.</p>'; return; }
    for (const p of packGroups()) {
      const inf = infoOf(p.t, p.id), b = document.createElement('button'); b.className = 'item';
      b.innerHTML = `<img src="${thumb(p.t, p.id)}" alt=""><span>${inf.name}${p.n > 1 ? ` <i class="count">x${p.n}</i>` : ''}</span>`;
      b.onclick = () => { if (!onMyPlot()) { toast('Go to your own plot to place things'); return; } Sound.play('click', 0.6); startPlace(p.t, p.id, p.i); };
      g.appendChild(b);
    }
  }
  function renderBuild() {
    $('buildCoins').textContent = '';
    const g = $('buildGrid'); g.innerHTML = '';
    const mine = Models.EXT_IDS.filter(id => save.pack.some(p => p.t === 'e' && p.id === id)); // only expansions you have
    if (!mine.length) g.innerHTML = `<p class="empty">You have no expansions yet. Take them free from the Outside modules deck of the Supply Station (${ST.label(Models.STATION.SECTIONS.findIndex(s => s.ext)).toLowerCase()}).</p>`;
    for (const id of mine) {
      const inf = Models.EXT[id], b = document.createElement('button'); b.className = 'item wide';
      const dk = ST.label(Models.STATION.SECTIONS.findIndex(s => s.ext && s.ext.includes(id))).toLowerCase(), have = save.pack.findIndex(p => p.t === 'e' && p.id === id), n = save.pack.filter(p => p.t === 'e' && p.id === id).length;
      b.innerHTML = `<img src="${thumb('e', id)}" alt=""><span><b>${inf.name}</b><small>${inf.desc}</small><em>${n ? `In your pack: ${n}. Tap to place` : `Free at the station, ${dk}`}</em></span>`;
      b.onclick = () => { Sound.play('click', 0.5); if (have < 0) { toast(`Take the ${inf.name} from ${dk} of the Supply Station. It's free, take as many as you like.`); return; } if (!onMyPlot()) { toast('Go to your own plot to place things'); return; } startPlace('e', id, have); };
      g.appendChild(b);
    }
    $('editBtn').textContent = editMode ? 'Stop moving things' : 'Move things';
  }
  $('editBtn').onclick = () => { editMode = !editMode; renderBuild(); toast(editMode ? 'Roll up to something you placed and pick it up' : 'Done moving things'); closePanels(); };
  const onMyPlot = () => World.inPlot(World.plots[me.plot], me.p.x, me.p.z);
  $('packBtn').onclick = () => togglePanel('pack'); $('buildBtn').onclick = () => togglePanel('build'); $('setBtn').onclick = () => { togglePanel('settings'); };
  document.querySelectorAll('.closeP').forEach(b => b.onclick = closePanels);
  $('homeBtn').onclick = () => { if (!me.alive) return; if (World.clock().night && !me.inside) { toast("You can't warp home at night. Run!"); return; } spawnAtHome(); toast('Back home'); };
  // settings
  $('qSel').value = settings.q; $('qSel').onchange = () => { settings.q = $('qSel').value; localStorage.setItem('carrier.settings', JSON.stringify(settings)); toast('Restart the game to use the new graphics'); };
  $('musicVol').value = Sound.music; $('musicVol').oninput = () => Sound.setMusic(+$('musicVol').value);
  $('sfxVol').value = Sound.sfx; $('sfxVol').oninput = () => Sound.setSfx(+$('sfxVol').value);
  $('lookSpd').value = settings.look; $('lookSpd').oninput = () => { settings.look = +$('lookSpd').value; localStorage.setItem('carrier.settings', JSON.stringify(settings)); };
  $('leaveBtn').onclick = () => { Net.leave(); location.reload(); };
  // inside UltraNautic Hub: Hub buttons go back to the hub (from a world it leaves first)
  if (parent !== window) {
    const toHub = () => { try { parent.postMessage({ t: 'ultranautic' }, location.origin); } catch (e) { } };
    $('hubBtn').classList.remove('hidden'); $('hubBtn2').classList.remove('hidden');
    $('hubBtn').onclick = toHub; $('hubBtn2').onclick = () => { try { Net.leave(); } catch (e) { } toHub(); };
  }

  let toastT = 0;
  function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3200); }

  // ---------- the Space Gulper ----------
  const gul = Gulper.make(); scene.add(gul.group);
  const G = { p: new THREE.Vector3(0, 600, -800), d: new THREE.Vector3(0, 0, 1), open: 0, mode: 'away', tgt: null, t: 0, hp: new THREE.Vector3(0, 600, -800), hd: new THREE.Vector3(0, 0, 1), lastRoar: 0, seenDive: 0 };
  gul.teleport(G.p);
  function gulperBrain(dt, clk) { // runs on the keeper (or alone)
    G.t += dt;
    const night = clk.night;
    const want = new THREE.Vector3();
    if (!night) { G.mode = 'away'; G.tgt = null; want.copy(World.PD).multiplyScalar(2600); steer(want, 60, dt, 0.8); G.open = Math.max(0, G.open - dt); return; }
    if (G.mode === 'away') { G.mode = 'patrol'; G.p.set(-320, -120, -260); gul.teleport(G.p); }
    // targets: every player outside, alive, within reach
    const cands = [];
    if (me.alive && !me.inside) cands.push(['host', me.p]);
    for (const [id, o] of others) if (!o.inside && o.alive !== false && o.tp) cands.push([id, o.tp]);
    let best = null, bd = 320;
    for (const [id, p] of cands) { const d = p.distanceTo(G.p); if (d < bd && Math.hypot(p.x, p.z) < World.EDGE) { bd = d; best = [id, p]; } }
    if (best && (G.mode !== 'hunt' || G.tgt !== best[0])) { G.mode = 'hunt'; G.tgt = best[0]; }
    if (!best) { G.mode = 'patrol'; G.tgt = null; }
    if (G.mode === 'hunt') {
      want.copy(best[1]); want.y += 0.4; const d = want.distanceTo(G.p);
      steer(want, 25 + Math.min(10, d * 0.05), dt, 2.6);
      G.open = Math.min(1, Math.max(0, G.open + (d < 22 ? dt * 3 : -dt * 2)));
    } else {
      const a = G.t * 0.11; want.set(Math.cos(a) * 220, 25 + Math.sin(G.t * 0.23) * 55, P.HZ + Math.sin(a * 1.3) * 220);
      steer(want, 17, dt, 1.0); G.open = Math.max(0, G.open - dt);
    }
    // keep out of the station
    const sr = Math.hypot(G.p.x, G.p.z); if (sr < 60 && G.p.y > Models.STATION.BOT - 40 && G.p.y < Models.STATION.TOP + 40) { const k = 60 / Math.max(1, sr); G.p.x *= k; G.p.z *= k; }
  }
  function steer(want, speed, dt, turn) {
    const to = tmpV.copy(want).sub(G.p); const l = to.length(); if (l < 0.01) return; to.divideScalar(l);
    G.d.lerp(to, Math.min(1, dt * turn)).normalize(); G.p.addScaledVector(G.d, Math.min(l, speed * dt));
  }
  function gulperView(dt) { // everyone: smooth the shown monster toward the real one
    G.hp.lerp(G.p, Math.min(1, dt * (Net.role === 'guest' ? 6 : 30))); G.hd.lerp(G.d, Math.min(1, dt * 6)).normalize();
    gul.update(G.hp, G.hd, G.open, dt);
    const dist = G.hp.distanceTo(me.p);
    gul.glow.intensity = World.clock().night ? 2.5 : 0;
    // sounds
    const now = performance.now() / 1000, vol = Math.max(0, 1 - dist / 400);
    if (vol > 0.05 && now - G.lastRoar > 11 + Math.random() * 8) { G.lastRoar = now; Sound.play('roar', vol * 0.9, pan(G.hp)); }
    if (G.tgt && G.open > 0.3 && dist < 60 && now - G.seenDive > 4) { G.seenDive = now; Sound.play('dive', Math.max(0.2, 1 - dist / 60), pan(G.hp)); }
    // gulped? (each player checks for themself)
    if (me.alive && !me.inside && World.clock().night) {
      const mouth = tmpD.copy(G.hp).addScaledVector(G.hd, 5.5);
      if (mouth.distanceTo(me.p) < (G.open > 0.25 ? 5 : 3.2)) die();
    }
  }
  function pan(p) { const r = tmpD.copy(p).sub(camera.position); const right = new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw)); return Math.max(-0.9, Math.min(0.9, r.normalize().dot(right))); }
  function die() {
    me.alive = false; me.nightAlive = false; Sound.play('gulp', 1); Sound.sting('gulped', 1);
    if (me.mesh) me.mesh.visible = false;
    $('fade').classList.add('on'); $('fadeText').textContent = 'The Space Gulper got you';
    setTimeout(() => { spawnAtHome(); me.alive = true; if (me.mesh) me.mesh.visible = true; $('fade').classList.remove('on'); toast('You woke up in your carrier. No reward for this night.'); }, 3500);
  }

  // ---------- networking ----------
  Net.role = 'solo';
  const plotOf = new Map(); // keeper: id -> plot ('host' is the keeper)
  function freePlot() { const used = new Set(plotOf.values()); for (let i = 0; i < P.N; i++) if (!used.has(i)) return i; return -1; }
  function broadcastTaken() { if (Net.role === 'keeper') Net.toAll({ t: 'taken', taken }); }
  function sendBuild() { if (Net.role === 'guest') Net.toKeeper({ t: 'build', build: save.build }); else if (Net.role === 'keeper') Net.toAll({ t: 'build', id: 'host', build: save.build }); }
  function addOther(id, d) {
    let o = others.get(id); if (o) { scene.remove(o.mesh); }
    o = { name: String(d.name || 'Player').slice(0, 16), c1: d.c1, c2: d.c2, plot: d.plot, build: d.build || [], tp: null, inside: false, alive: true };
    o.w = Wardrobe.clean(d.w); o.mesh = playerMesh(o.c1, o.c2, o.w); o.tag = nameTag(o.name, true); o.mesh.add(o.tag); tagUp(o); o.mesh.visible = false; scene.add(o.mesh);
    others.set(id, o);
    if (o.plot >= 0 && o.plot < P.N) { plotObjs[o.plot].owner = id; setSign(o.plot, o.name); showBuild(o.plot, cleanBuild(o.build)); }
    $('online').textContent = (others.size + 1) + ' online';
  }
  function dropOther(id) {
    const o = others.get(id); if (!o) return; scene.remove(o.mesh); others.delete(id);
    if (o.plot >= 0 && o.plot < P.N && plotObjs[o.plot].owner === id) { plotObjs[o.plot].owner = null; setSign(o.plot, null); showBuild(o.plot, []); }
    $('online').textContent = (others.size + 1) + ' online';
  }
  function cleanBuild(b) {
    if (!Array.isArray(b)) return [];
    return b.slice(0, 400).filter(e => e && (e.t === 'f' || e.t === 'e') && infoOf(e.t, e.id) && isFinite(e.x) && isFinite(e.z) && isFinite(e.y) && isFinite(e.r)).map(e => ({ t: e.t, id: e.id, x: Math.max(-P.W / 2 - 8, Math.min(P.W / 2 + 8, +e.x)), z: Math.max(-5, Math.min(P.D + 10, +e.z)), y: Math.max(0, Math.min(40, +e.y)), r: +e.r }));
  }
  const hello = () => ({ name: save.name, c1: save.c1, c2: save.c2, w: Wardrobe.look(), build: save.build });
  // a player: Horizons's wardrobe look (skin, hat, trail) when it loaded, else the plain striped ball
  const okCol = c => /^#[0-9a-f]{6}$/i.test(c);
  function playerMesh(c1, c2, w) { const L = Wardrobe.ok && (w ? Wardrobe.clean(w) : null); return L ? Wardrobe.avatar(L) : Models.ball(okCol(c1) ? c1 : '#888888', okCol(c2) ? c2 : '#eeeeee'); }
  Wardrobe.setOwner(OWNER); Wardrobe.attach(scene);
  const tagUp = o => { if (o.tag) o.tag.position.y = o.w && o.w.hat !== 'none' ? 1.45 : 1.1; };
  // someone changed their look in the wardrobe
  function lookOther(id, m) {
    const o = others.get(id); if (!o) return; const w = Wardrobe.clean(m.w); if (!w) return;
    o.w = w; if (okCol(m.c1)) o.c1 = m.c1; if (okCol(m.c2)) o.c2 = m.c2;
    const old = o.mesh; o.mesh = playerMesh(o.c1, o.c2, o.w); o.mesh.position.copy(old.position); o.mesh.visible = old.visible; old.remove(o.tag); o.mesh.add(o.tag); tagUp(o); scene.remove(old); scene.add(o.mesh);
  }
  Net.on({
    join(id) { /* waits for 'hi' */ },
    leave(id) { plotOf.delete(id); dropOther(id); Net.toAll({ t: 'leave', id }); },
    closed() { // the keeper left: someone else takes over
      for (const id of [...others.keys()]) dropOther(id);
      Net.leave(); toast('Reconnecting...'); setTimeout(() => connect(true), 800 + Math.random() * 1200);
    },
    message(from, m) {
      if (!m || typeof m !== 'object') return;
      if (Net.role === 'keeper') {
        if (m.t === 'hi') {
          let pl = plotOf.get(from); if (pl == null) pl = freePlot();
          if (pl < 0) { Net.toOne(from, { t: 'full' }); Net.drop(from); return; }
          plotOf.set(from, pl);
          const players = { host: { ...hello(), plot: me.plot } };
          for (const [id, o] of others) players[id] = { name: o.name, c1: o.c1, c2: o.c2, w: o.w, plot: o.plot, build: o.build };
          Net.toOne(from, { t: 'welcome', you: pl, id: from, players, taken, gul: gulMsg() });
          const d = { name: m.name, c1: m.c1, c2: m.c2, w: m.w, plot: pl, build: cleanBuild(m.build) };
          addOther(from, d); Net.toAll({ t: 'join', id: from, d }, from);
        } else if (m.t === 'st') { const o = others.get(from); if (o && Array.isArray(m.p)) { o.tp = (o.tp || new THREE.Vector3()).set(+m.p[0] || 0, +m.p[1] || 0, +m.p[2] || 0); o.inside = !!m.in; o.alive = m.al !== 0; } }
        else if (m.t === 'build') { const o = others.get(from); if (o) { o.build = cleanBuild(m.build); showBuild(o.plot, o.build); Net.toAll({ t: 'build', id: from, build: o.build }, from); } }
        else if (m.t === 'salv') { if (m.day === taken.day) grantSalvage(from, +m.id); }
        else if (m.t === 'look') { lookOther(from, m); const o = others.get(from); if (o) Net.toAll({ t: 'look', id: from, w: o.w, c1: o.c1, c2: o.c2 }, from); }
        return;
      }
      // guest
      if (m.t === 'welcome') {
        Net.myId = m.id; me.plot = m.you; plotObjs[me.plot].owner = 'me'; setSign(me.plot, save.name); showBuild(me.plot, save.build);
        for (const [id, d] of Object.entries(m.players || {})) if (id !== m.id) addOther(id, d);
        if (m.taken) { taken = m.taken; if (!taken.salv) taken.salv = {}; spawnSalvage(); }
        spawnAtHome(); entered();
      } else if (m.t === 'full') { toast('This world is full (6 players). Try another server.'); showMenu(); }
      else if (m.t === 'join') { if (m.id !== Net.myId) addOther(m.id, m.d); }
      else if (m.t === 'leave') dropOther(m.id);
      else if (m.t === 'look') { if (m.id !== Net.myId) lookOther(m.id, m); }
      else if (m.t === 'st') { for (const a of m.all || []) { if (a[0] === Net.myId) continue; const o = others.get(a[0]); if (o) { o.tp = (o.tp || new THREE.Vector3()).set(a[1], a[2], a[3]); o.inside = !!a[4]; o.alive = a[5] !== 0; } } }
      else if (m.t === 'build') { const o = others.get(m.id); if (o) { o.build = cleanBuild(m.build); showBuild(o.plot, o.build); } }
      else if (m.t === 'taken') { taken = m.taken; if (!taken.salv) taken.salv = {}; spawnSalvage(); }
      else if (m.t === 'salvok') gotSalvage(+m.coins || 0);
      else if (m.t === 'gul') { G.p.fromArray(m.p); G.d.fromArray(m.d); G.open = m.o; G.tgt = m.g ? 1 : null; if (m.tp) { G.hp.copy(G.p); gul.teleport(G.p); } }
    },
  });
  const gulMsg = tp => ({ t: 'gul', p: G.p.toArray().map(v => +v.toFixed(2)), d: G.d.toArray().map(v => +v.toFixed(3)), o: +G.open.toFixed(2), g: G.tgt ? 1 : 0, tp: tp ? 1 : 0 });
  let netTimer = 0;
  function netTick(dt) {
    netTimer += dt; if (netTimer < 0.1) return; netTimer = 0;
    if (Net.role === 'guest') Net.toKeeper({ t: 'st', p: [+me.p.x.toFixed(2), +me.p.y.toFixed(2), +me.p.z.toFixed(2)], in: me.inside ? 1 : 0, al: me.alive ? 1 : 0 });
    else if (Net.role === 'keeper' && Net.count()) {
      const all = [['host', +me.p.x.toFixed(2), +me.p.y.toFixed(2), +me.p.z.toFixed(2), me.inside ? 1 : 0, me.alive ? 1 : 0]];
      for (const [id, o] of others) if (o.tp) all.push([id, +o.tp.x.toFixed(2), +o.tp.y.toFixed(2), +o.tp.z.toFixed(2), o.inside ? 1 : 0, o.alive ? 1 : 0]);
      Net.toAll({ t: 'st', all }); Net.toAll(gulMsg(G.mode === 'patrol' && G.t < 0.2));
    }
  }

  // ---------- menu / joining ----------
  let server = null; // null = main world
  const params = new URLSearchParams(location.search);
  function myName() { return (OWNER ? account.name : ($('nameInput').value || '').trim().replace(/[<>]/g, '').slice(0, 16)) || ''; }
  if (account && account.name) { $('nameInput').value = account.name; $('nameInput').disabled = true; } else $('nameInput').value = save.name || '';
  $('c1').value = save.c1; $('c2').value = save.c2;
  // the wardrobe: the same look, coins and unlocks as Horizons (the colour boxes stay only if it didn't load)
  function wardrobeWorn() {
    const L = Wardrobe.look(); save.c1 = L.color; save.c2 = L.color2; store(); Wardrobe.preview($('ballPrev'));
    if (!me.mesh) return;
    const old = me.mesh; me.mesh = playerMesh(save.c1, save.c2, L); me.mesh.position.copy(old.position); me.mesh.visible = old.visible; scene.remove(old); scene.add(me.mesh);
    const c = { c1: save.c1, c2: save.c2 };
    if (Net.role === 'guest') Net.toKeeper({ t: 'look', w: L, ...c }); else if (Net.role === 'keeper') Net.toAll({ t: 'look', id: 'host', w: L, ...c });
  }
  const openWardrobe = () => { Wardrobe.open({ onWear: wardrobeWorn }); Sound.play('click', 0.5); };
  if (Wardrobe.ok) {
    $('oldCols').classList.add('hidden'); $('wardLook').classList.remove('hidden'); Wardrobe.preview($('ballPrev'));
    $('wardBtn').onclick = openWardrobe; $('wardBtn2').classList.remove('hidden'); $('wardBtn2').onclick = () => { if (Wardrobe.isOpen()) Wardrobe.close(); else { closePanels(); openWardrobe(); } };
  }
  let entering = false;
  async function connect(quiet) {
    $('menuMsg').textContent = quiet ? '' : 'Finding the world...';
    try {
      const role = await Net.connect(server ? Servers.worldId(server.id) : null);
      Net.role = role;
      if (role === 'keeper') { plotOf.clear(); plotOf.set('host', me.plot = 0); plotObjs[0].owner = 'me'; setSign(0, save.name); showBuild(0, save.build); spawnSalvage(); spawnAtHome(); entered(); }
      else Net.toKeeper({ t: 'hi', ...hello() });
    } catch (e) {
      console.log('net failed', e && e.message);
      Net.role = 'solo'; me.plot = 0; setSign(0, save.name); showBuild(0, save.build); spawnSalvage(); spawnAtHome(); entered();
      toast("Couldn't reach the servers. Playing on your own for now.");
    }
  }
  function entered() { $('menu').classList.add('hidden'); $('hud').classList.remove('hidden'); entering = false; $('online').textContent = (others.size + 1) + ' online';  if (window.HubWarm) HubWarm.run({ renderer, scene, camera }); }
  function showMenu() { $('menu').classList.remove('hidden'); $('hud').classList.add('hidden'); }
  function play(srv) {
    if (entering) return; const n = myName(); if (!n) { $('menuMsg').textContent = 'Type your name first.'; return; }
    if (!OWNER && /outer\s*nautica/i.test(n.replace(/[^a-z]/gi, ''))) { $('menuMsg').textContent = 'That name is taken.'; return; }
    save.name = n; if (Wardrobe.ok) { const L = Wardrobe.look(); save.c1 = L.color; save.c2 = L.color2; } else { save.c1 = $('c1').value; save.c2 = $('c2').value; } store();
    if (me.mesh) scene.remove(me.mesh); me.mesh = playerMesh(save.c1, save.c2, Wardrobe.look()); scene.add(me.mesh); Wardrobe.close();
    entering = true; server = srv || null; Sound.start(); connect();
  }
  $('playBtn').onclick = () => play(null);
  $('srvBtn').onclick = () => { $('srvPanel').classList.remove('hidden'); listServers(); };
  $('srvClose').onclick = () => $('srvPanel').classList.add('hidden');
  async function listServers() {
    const box = $('srvList'); box.innerHTML = '<p class="empty">Looking for servers...</p>';
    let list = Servers.lastList(); try { list = await Servers.list(); } catch (e) {}
    box.innerHTML = '';
    const mine = Object.values(Servers.all());
    const add = (s, n, note) => { const b = document.createElement('button'); b.className = 'srv'; b.innerHTML = `<b>${s.name.replace(/</g, '')}</b><span>${note || (n != null ? n + ' playing' : '')}</span>`; b.onclick = () => { $('srvPanel').classList.add('hidden'); play(s); }; box.appendChild(b); };
    for (const s of mine) add(s, null, s.vis === 'public' ? 'Your server' : 'Your server, link only');
    for (const s of list) if (!mine.find(m => m.id === s.id)) add(s, s.n);
    if (!box.children.length) box.innerHTML = '<p class="empty">No servers yet. Make one below, or play in the main world.</p>';
  }
  $('srvMake').onclick = () => {
    const name = ($('srvName').value || '').trim().slice(0, 30) || (myName() + "'s server"); const vis = $('srvVis').value;
    const s = Servers.put({ id: Servers.newId(), name, vis, made: Date.now(), owner: myName() });
    try { navigator.clipboard.writeText(Servers.link(s.id)); toast('Link copied'); } catch (e) {}
    listServers();
  };
  setInterval(() => { if (server && Net.role === 'keeper') Servers.advertise(server, others.size + 1); }, 20000);
  if (params.get('server')) { const id = params.get('server').split('.')[0]; if (/^[a-z0-9]{6,16}$/.test(id)) server = Servers.get(id) || Servers.put({ id, name: 'Server', vis: 'link', made: Date.now() }); $('playBtn').textContent = 'Join server'; $('playBtn').onclick = () => play(server); }
  Servers.warm();
  // leave when the app goes to the background for a while, rejoin on return (like Horizons)
  let hiddenT = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenT = setTimeout(() => { if (Net.role !== 'solo') { Net.leave(); Servers.lobbyLeave(true); Net.role = 'away'; } }, 15000); }
    else { clearTimeout(hiddenT); if (Net.role === 'away') { for (const id of [...others.keys()]) dropOther(id); connect(true); } }
  });

  // ---------- main loop ----------
  const UP = new THREE.Vector3(0, 1, 0), axis = new THREE.Vector3(), q = new THREE.Quaternion();
  const roomLight = new THREE.PointLight(0xffe2b8, 0, 16, 2); scene.add(roomLight);
  let lastInside = null, puffT = 0;
  // jet puffs: a small pool of soft sprites
  const puffMat = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(235,242,255,0.9)'); g.addColorStop(0.5, 'rgba(200,215,235,0.35)'); g.addColorStop(1, 'rgba(200,215,235,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t; })();
  const puffs = []; for (let i = 0; i < 28; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffMat, transparent: true, depthWrite: false, opacity: 0 })); sp.visible = false; scene.add(sp); puffs.push({ sp, v: new THREE.Vector3(), life: 0 }); }
  let puffI = 0;
  function puff(p, dir) { const P = puffs[puffI++ % puffs.length]; P.life = 0.55; P.sp.visible = true; P.sp.position.copy(p).addScaledVector(dir, -0.55); P.v.copy(dir).multiplyScalar(-4).add(me.v).addScaledVector(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5), 0.8); }
  function stepPuffs(dt) { for (const P of puffs) { if (P.life <= 0) continue; P.life -= dt; P.sp.position.addScaledVector(P.v, dt); const k = Math.max(0, P.life / 0.55); P.sp.material.opacity = k * 0.5; P.sp.scale.setScalar(0.25 + (1 - k) * 0.9); if (P.life <= 0) P.sp.visible = false; } }
  let last = performance.now(), acc = 0, clkT = 0, wasGround = true, frame = 0;
  const thrust = new THREE.Vector3(); let edgeWarn = 0;
  function step(dt) {
    // movement relative to the camera
    let ix = 0, iz = 0, iy = 0;
    if (keys.KeyW || keys.ArrowUp) iz -= 1; if (keys.KeyS || keys.ArrowDown) iz += 1; if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
    if (keys.Space || hold.up) iy += 1; if (keys.ShiftLeft || keys.ShiftRight || keys.KeyC || hold.down) iy -= 1;
    ix += joy.x; iz += joy.y; const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
    if (!me.alive) { ix = iz = iy = 0; }
    const s = Math.sin(camYaw), c = Math.cos(camYaw);
    if (me.inside) { // air and gravity: roll and jump
      const wx = ix * c + iz * s, wz = -ix * s + iz * c;
      const accel = me.grounded ? 34 : 12, max = 9.5;
      me.v.x += wx * accel * dt; me.v.z += wz * accel * dt;
      const hv = Math.hypot(me.v.x, me.v.z); if (hv > max) { me.v.x *= max / hv; me.v.z *= max / hv; }
      if (me.grounded && il < 0.05) { const f = Math.max(0, 1 - 5 * dt); me.v.x *= f; me.v.z *= f; }
      me.v.y -= 24 * dt;
      if (jumpReq && me.grounded && me.alive) { me.v.y = 8.6; Sound.play('jump', 0.5); }
      thrust.set(0, 0, 0);
    } else { // spacewalk: the suit's jets push you where the camera looks; they slow you down when you let go
      const cp = Math.cos(camPitch);
      thrust.set(-s * cp * -iz + c * ix, -Math.sin(camPitch) * -iz + iy, -c * cp * -iz - s * ix);
      if (thrust.lengthSq() > 1) thrust.normalize();
      me.v.addScaledVector(thrust, 11 * dt);
      // the highway's fast lanes carry you along: x > 0 toward the homes, x < 0 toward the station
      const side = me.p.x > 0 ? 1 : -1, inLane = Math.abs(Math.abs(me.p.x) - HWY.LANE) < 2.6 && me.p.y > HWY.Y - 0.5 && me.p.y < HWY.Y + 5 && me.p.z > ST.D2 + 6 && me.p.z < P.HZ - HWY.JR - 1;
      const sp = me.v.length(), max = inLane ? 30 : 9; if (sp > max) me.v.multiplyScalar(max / sp);
      if (inLane) { me.v.z += (side * 26 - me.v.z) * Math.min(1, dt * 2.2); me.v.x += (side * HWY.LANE - me.p.x) * dt * 2; me.v.y += (HWY.Y + 1.2 - me.p.y) * dt * 2; if (!me.lane) toast(side > 0 ? 'Fast lane to the home decks' : 'Fast lane to the Supply Station'); }
      else if (thrust.lengthSq() < 0.01) me.v.multiplyScalar(Math.max(0, 1 - 1.1 * dt));
      me.lane = inLane;
    }
    jumpReq = false;
    me.p.addScaledVector(me.v, dt);
    const r = Phys.collide(me.p, me.v, 0.5);
    if (r.grounded && !wasGround && me.v.y > -1 && performance.now() - me.lastGround > 300) Sound.play('land', 0.35);
    me.grounded = r.grounded && me.inside; wasGround = me.grounded; if (me.grounded) me.lastGround = performance.now();
    const rr = me.p.length(); if (rr > World.EDGE) { me.p.multiplyScalar(World.EDGE / rr); const vn = me.v.dot(me.p) / rr; if (vn > 0) me.v.addScaledVector(me.p, -vn / rr); if (performance.now() - edgeWarn > 6000) { edgeWarn = performance.now(); toast('Too far out. Head back to the station.'); } }
  }
  const DBG = { pause: false };
  function loop() {
    requestAnimationFrame(loop);
    if (DBG.pause) return;
    const now = performance.now(); let dt = Math.min(0.1, (now - last) / 1000); last = now;
    if ($('hud').classList.contains('hidden')) { // menu: slow orbit over the field
      const t = now / 1000 * 0.04; camera.position.set(Math.cos(t) * 120, 40, Math.sin(t) * 120); camera.lookAt(0, 6, 0);
      World.updateSky(camera, World.clock(), camera.position); gul.update(G.hp, G.hd, 0, dt); draw(); return;
    }
    acc += dt; while (acc > 1 / 60) { step(1 / 60); acc -= 1 / 60; }
    const clk = World.clock();
    me.inside = isInside(me.p);
    if (Net.role !== 'guest') gulperBrain(dt, clk);
    gulperView(dt);
    // ball rolling look
    if (me.mesh) {
      me.mesh.position.copy(me.p);
      const hv = Math.hypot(me.v.x, me.v.z);
      if (me.grounded) { if (hv > 0.01) { axis.set(me.v.z, 0, -me.v.x).normalize(); q.setFromAxisAngle(axis, hv * dt / 0.5); Wardrobe.roll(me.mesh, q); } }
      else if (!me.inside) { axis.set(0.3, 1, 0.2).normalize(); q.setFromAxisAngle(axis, dt * (0.15 + me.v.length() * 0.05)); Wardrobe.roll(me.mesh, q); } // a slow tumble in space
      Wardrobe.step(me.mesh, dt, me.grounded);
      Sound.loop('rollmetal', me.grounded ? Math.min(0.7, hv / 12) : 0, 0.7 + hv / 18); Sound.loop('roll', 0);
      // suit jets: a hiss and little puffs of gas
      const th = thrust.length(); Sound.loop('jet', me.alive && !me.inside ? th * 0.5 : 0, 0.9 + th * 0.2);
      puffT -= dt; if (th > 0.1 && puffT <= 0 && !me.inside) { puffT = 0.05; puff(me.p, thrust); }
    }
    for (const o of others.values()) {
      if (!o.tp) continue; o.mesh.visible = o.alive !== false;
      const before = o.mesh.position.clone(); o.mesh.position.lerp(o.tp, Math.min(1, dt * 10));
      const mv = o.mesh.position.clone().sub(before), l = Math.hypot(mv.x, mv.z); if (l > 0.001) { axis.set(mv.z, 0, -mv.x).normalize(); q.setFromAxisAngle(axis, l / 0.5); Wardrobe.roll(o.mesh, q); }
      Wardrobe.step(o.mesh, dt, true);
    }
    Wardrobe.update(dt, camera);
    // stands turn slowly; salvage pods drift round
    if ((frame & 3) === 0) deckView();
    for (const s of salvage) { s.obj.rotation.y += dt * 0.25; s.obj.rotation.x += dt * 0.11; }
    // airlocks
    lockBodies.length = 0; if (me.alive) lockBodies.push(me.p); for (const o of others.values()) if (o.tp && o.alive !== false) lockBodies.push(o.mesh.position);
    for (const L of locks) lockTick(L, dt);
    liftTick(dt);
    laneTex.offset.y -= dt * 1.6; traffic.tick(now / 1000);
    stepPuffs(dt);
    updatePlace(); updateCamera(dt); if (DBG.cam) { camera.position.set(DBG.cam[0], DBG.cam[1], DBG.cam[2]); camera.lookAt(DBG.cam[3], DBG.cam[4], DBG.cam[5]); }
    const sk = World.updateSky(camera, clk, me.p);
    M.window.emissiveIntensity = 1.4 * (1 - sk.dayAmt);
    if (me.inside) { const inSt = Models.STATION.inside(me.p.x, me.p.z, 1); roomLight.color.setHex(0xffe2b8); roomLight.intensity = inSt ? 1.8 : 1.3; roomLight.distance = inSt ? 26 : 16; roomLight.position.set(me.p.x, me.p.y + 3.2, me.p.z); }
    else { roomLight.color.setHex(0xd6e8ff); roomLight.intensity = 0.4 + 1.6 * (1 - sk.dayAmt); roomLight.distance = 28; roomLight.position.set(me.p.x, me.p.y + 1.2, me.p.z); } // suit lamp
    // music and beds
    Sound.track(clk.night ? (me.inside ? 'home' : 'night') : (me.inside ? 'home' : 'day'));
    Sound.loop('suit', me.inside ? 0 : 0.35); Sound.loop('hum', me.inside ? 0.25 : 0);
    if (me.inside !== lastInside) { lastInside = me.inside; $('jumpBtn').textContent = me.inside ? 'Jump' : 'Up'; $('downBtn').classList.toggle('hidden', me.inside); }
    clkT -= dt; if (clkT <= 0) { clkT = 0.25; clockTick(clk); $('coins').textContent = save.coins + ' coins'; $('status').textContent = me.inside ? 'Inside, safe' : (clk.night ? 'OUTSIDE' : 'Outside'); $('status').classList.toggle('danger', !me.inside && clk.night); }
    // action button
    if ((frame++ & 7) === 0) { action = findAction(); actionBtn.classList.toggle('hidden', !action); if (action) { actionBtn.textContent = action.label; actionBtn.disabled = !!action.off; } }
    netTick(dt);
    draw();
  }
  const NODRAW = /[?&]nodraw/.test(location.search);
  function draw() { if (NODRAW) return; if (composer) composer.render(); else renderer.render(scene, camera); }
  if (/[?&]debug/.test(location.search)) window.__cn = { lift, liftGo, locks, camera, DBG, me, G, gul, save, scene, renderer, cam: v => { if (v) { camYaw = v[0]; camPitch = v[1]; camDist = v[2]; } return [camYaw, camPitch, camDist]; }, plotObjs, startPlace, confirmPlace, World, others };
  spawnSalvage();
  $('loading').classList.add('hidden');
  loop();
  // first touch starts the sound (browsers need a tap)
  addEventListener('pointerdown', () => Sound.start(), { once: true });
})();
