// Carrier Night: survive on a grounded carrier. Grab things from the depot by day, build and furnish your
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
  const PACK_MAX = 6;
  let settings = (() => { try { return Object.assign({ q: isPhone ? 'medium' : 'high', look: 1 }, JSON.parse(localStorage.getItem('carrier.settings') || '{}')); } catch (e) { return { q: isPhone ? 'medium' : 'high', look: 1 }; } })();

  // ---------- gate ----------
  if (!OPEN) { $('gate').classList.remove('hidden'); $('menu').classList.add('hidden'); return; }
  if (OWNER && Date.now() < RELEASE) $('betaTag').classList.remove('hidden');

  // ---------- renderer ----------
  const canvas = $('game');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: settings.q !== 'low', powerPreference: 'high-performance' });
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = settings.q !== 'low'; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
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
    for (const b of insides) { const [lx, lz] = Phys.toLocal(b, p.x, p.z); if (Math.abs(lx) <= b.hx && Math.abs(lz) <= b.hz && Math.abs(p.y - b.y) <= b.hy + 0.6) return true; }
    return false;
  }
  function setWorld(obj, plot, lx, ly, lz, lr) { const [wx, wz] = World.toWorld(plot, lx, lz); obj.position.set(wx, ly, wz); obj.rotation.set(0, plot.a + lr, 0); }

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
  const depotKit = Models.depot(); scene.add(depotKit.build());
  for (const c of depotKit.cols) Phys.add(Object.assign({}, c));
  const stands = Models.DEPOT.stands.map((s, i) => ({ ...s, i, obj: null, label: null, id: null, qty: 0 }));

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
  const plotObjs = World.plots.map((plot, i) => {
    const g = new THREE.Group(); scene.add(g);
    // pad
    const padG = new THREE.PlaneGeometry(P.W, P.D); padG.rotateX(-PI / 2);
    const uv = padG.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * P.W, uv.getY(k) * P.D);
    const pad = new THREE.Mesh(padG, M.pad); pad.receiveShadow = true; setWorld(pad, plot, 0, 0.03, P.D / 2, 0); g.add(pad);
    // border posts with small lamps
    const postG = new THREE.CylinderGeometry(0.09, 0.12, 1.2, 8), capG = new THREE.SphereGeometry(0.13, 8, 6);
    const posts = new THREE.InstancedMesh(postG, M.steelDark, 64), caps = new THREE.InstancedMesh(capG, M.lightAmber, 64), mm = new THREE.Matrix4(); let n = 0;
    const edge = []; for (let z = 0; z <= P.D; z += 8) { edge.push([-P.W / 2, z], [P.W / 2, z]); } for (let x = -P.W / 2 + 8; x < P.W / 2; x += 8) edge.push([x, P.D]);
    for (const [x, z] of edge) { if (n >= 64) break; const [wx, wz] = World.toWorld(plot, x, z); mm.makeTranslation(wx, 0.6, wz); posts.setMatrixAt(n, mm); mm.makeTranslation(wx, 1.25, wz); caps.setMatrixAt(n, mm); n++; }
    posts.count = caps.count = n; posts.castShadow = true; g.add(posts); g.add(caps);
    // carrier (shares geometry; its own hull number)
    const car = carrierProto.clone();
    const nm = hullNumberMat('CV-' + (i + 1)), ng = new THREE.PlaneGeometry(7, 2.7);
    for (const [x, z, ry] of [[-14, -8.6 - 0.27, PI], [14, -8.6 - 0.27, PI], [-14, 8.6 + 0.27, 0], [14, 8.6 + 0.27, 0]]) { const d = new THREE.Mesh(ng, nm); d.position.set(x, 4.6, z); d.rotation.y = ry; car.add(d); }
    setWorld(car, plot, 0, 0, P.CARRIER_Z, 0); g.add(car);
    placeKit(carrierKit, plot, 0, 0, P.CARRIER_Z, 0);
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
    x.font = 'bold 30px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,0.7)'; x.strokeText(text, 128, 32); x.fillStyle = '#fff'; x.fillText(text, 128, 32);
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
    const g = World.height(camera.position.x, camera.position.z) + 0.4; if (camera.position.y < g) camera.position.y = g;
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
    if (drag && e.pointerId === drag.id) { const s = 0.0055 * settings.look; camYaw -= (e.clientX - drag.x) * s; camPitch = Math.max(-0.35, Math.min(1.25, camPitch + (e.clientY - drag.y) * s)); drag.x = e.clientX; drag.y = e.clientY; }
  });
  const endPtr = e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; $('joyKnob').style.transform = ''; $('joy').classList.remove('on'); } if (drag && e.pointerId === drag.id) drag = null; };
  view.addEventListener('pointerup', endPtr); view.addEventListener('pointercancel', endPtr);
  view.addEventListener('wheel', e => { camDist = Math.max(3, Math.min(16, camDist + e.deltaY * 0.01)); }, { passive: true });
  $('jumpBtn').addEventListener('pointerdown', e => { jumpReq = true; e.preventDefault(); });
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
      Sound.sting('dawn', 0.9); refreshShop(); spawnSalvage();
    }
    if (clk.day !== lastDay) { lastDay = clk.day; refreshShop(); spawnSalvage(); }
    lastNight = clk.night;
    // HUD
    const m = Math.floor(clk.left / 60), s = Math.floor(clk.left % 60);
    $('clock').textContent = (clk.night ? 'Night ' : 'Day ') + (clk.day % 1000) + ' · ' + (clk.night ? 'dawn in ' : 'night in ') + m + ':' + String(s).padStart(2, '0');
    $('clockBar').style.width = ((clk.night ? 1 - clk.f : 1 - clk.f) * 100).toFixed(1) + '%';
    $('hud').classList.toggle('night', clk.night);
  }

  // ---------- shop (depot) ----------
  // today's stock: every stand gets one kind of furniture and a few of it. Same for every player.
  let taken = { day: -1, shop: {}, salv: {} }; // shop: slot -> how many taken; salv: id -> 1
  function stockFor(day) { const r = Tex.rng(day * 104729 + 77), out = []; for (let i = 0; i < 12; i++) { const id = Models.FURN_IDS[Math.floor(r() * Models.FURN_IDS.length)]; out.push({ id, qty: 1 + Math.floor(r() * Models.FURN[id].stock) }); } return out; }
  function refreshShop() {
    const clk = World.clock();
    if (taken.day !== clk.day) taken = { day: clk.day, shop: {}, salv: {} };
    const stock = stockFor(clk.day);
    stands.forEach((s, i) => {
      const left = clk.night ? 0 : stock[i].qty - (taken.shop[i] || 0);
      if (s.id !== stock[i].id || (s.qty > 0) !== (left > 0)) {
        if (s.obj) { scene.remove(s.obj); s.obj = null; }
        if (left > 0) { const o = cloneOf('f', stock[i].id), inf = Models.FURN[stock[i].id], sc = Math.min(1, 1.9 / Math.max(inf.w, inf.d, inf.h)); o.scale.setScalar(sc); o.position.set(s.x, s.y, s.z); scene.add(o); s.obj = o; }
      }
      s.id = stock[i].id; s.qty = Math.max(0, left);
      const txt = clk.night ? 'Closed' : left > 0 ? `${Models.FURN[s.id].name} (${left})` : 'Sold out';
      if (s.txt !== txt) { if (s.label) scene.remove(s.label); s.label = nameTag(txt); s.label.position.set(s.x, 3.1, s.z); s.label.scale.set(2.8, 0.7, 1); scene.add(s.label); s.txt = txt; }
    });
  }
  // ---------- salvage crates ----------
  let salvage = [];
  const salvageProto = Models.salvage();
  function spawnSalvage() {
    for (const s of salvage) { scene.remove(s.obj); if (s.col) Phys.remove(s.col); }
    const clk = World.clock(); if (taken.day !== clk.day) taken = { day: clk.day, shop: {}, salv: {} };
    salvage = World.salvageSpots(clk.day).filter(s => !taken.salv[s.id]).map(s => { const o = salvageProto.clone(); o.position.set(s.x, s.y, s.z); o.rotation.y = s.x; scene.add(o); return { ...s, obj: o, col: Phys.add({ x: s.x, y: s.y + 0.35, z: s.z, hx: 0.6, hy: 0.35, hz: 0.4, r: s.x }) }; });
  }

  // ---------- context action (the big button) ----------
  const actionBtn = $('actionBtn'); let action = null;
  function findAction() {
    if (placing || !me.alive) return null;
    const clk = World.clock();
    if (Math.hypot(me.p.x, me.p.z) < 20) {
      let best = null, bd = 3.2;
      for (const s of stands) { const d = Math.hypot(s.x - me.p.x, s.z - me.p.z); if (d < bd) { bd = d; best = s; } }
      if (best) {
        if (clk.night) return { label: 'Closed at night', off: true };
        if (best.qty <= 0) return { label: 'Sold out', off: true };
        if (save.pack.length >= PACK_MAX) return { label: 'Your pack is full', off: true };
        return { label: 'Take ' + Models.FURN[best.id].name, run: () => requestTake(best.i) };
      }
    }
    for (const s of salvage) if (Math.hypot(s.x - me.p.x, s.z - me.p.z) < 2.6) return { label: 'Open salvage crate', run: () => requestSalvage(s.id) };
    if (editMode) {
      const po = plotObjs[me.plot]; let best = null, bd = 3.5;
      for (const b of po.built) { const [wx, wz] = World.toWorld(po.plot, b.e.x, b.e.z); const d = Math.hypot(wx - me.p.x, wz - me.p.z); if (d < bd && Math.abs(b.e.y - (me.p.y - 0.5)) < 4.5) { bd = d; best = b; } }
      if (best) return { label: 'Pick up ' + infoOf(best.e.t, best.e.id).name, run: () => pickUp(best) };
    }
    return null;
  }
  actionBtn.addEventListener('click', () => { if (action && action.run) { Sound.play('click', 0.6); action.run(); } });

  function requestTake(slot) {
    if (Net.role === 'guest') Net.toKeeper({ t: 'take', day: taken.day, slot }); else grantTake('host', slot);
  }
  function gotTake(slot) {
    const id = stands[slot].id; save.pack.push({ t: 'f', id }); store(); Sound.play('take', 0.9); toast(Models.FURN[id].name + ' added to your pack'); renderPack();
  }
  function grantTake(who, slot) {
    const clk = World.clock(); if (clk.night) return; if (taken.day !== clk.day) taken = { day: clk.day, shop: {}, salv: {} };
    const stock = stockFor(clk.day)[slot]; if (!stock || (taken.shop[slot] || 0) >= stock.qty) return;
    taken.shop[slot] = (taken.shop[slot] || 0) + 1; broadcastTaken(); refreshShop();
    if (who === 'host') gotTake(slot); else Net.toOne(who, { t: 'took', slot });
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
    if (save.pack.length >= PACK_MAX) { toast('Your pack is full'); return; }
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
  function closePanels() { for (const p of ['pack', 'build', 'settings']) $(p + 'Panel').classList.add('hidden'); }
  function renderPack() {
    $('packCount').textContent = `${save.pack.length} / ${PACK_MAX}`;
    const g = $('packGrid'); g.innerHTML = '';
    if (!save.pack.length) { g.innerHTML = '<p class="empty">Your pack is empty. Take things from the Supply Depot in the middle.</p>'; return; }
    save.pack.forEach((p, i) => {
      const inf = infoOf(p.t, p.id), b = document.createElement('button'); b.className = 'item';
      b.innerHTML = `<img src="${thumb(p.t, p.id)}" alt=""><span>${inf.name}</span>`;
      b.onclick = () => { if (!onMyPlot()) { toast('Go to your own plot to place things'); return; } Sound.play('click', 0.6); startPlace(p.t, p.id, i); };
      g.appendChild(b);
    });
  }
  function renderBuild() {
    $('buildCoins').textContent = save.coins + ' coins';
    const g = $('buildGrid'); g.innerHTML = '';
    for (const id of Models.EXT_IDS) {
      const inf = Models.EXT[id], b = document.createElement('button'); b.className = 'item wide';
      b.innerHTML = `<img src="${thumb('e', id)}" alt=""><span><b>${inf.name}</b><small>${inf.desc}</small><em>${inf.cost} coins</em></span>`;
      b.disabled = save.coins < inf.cost;
      b.onclick = () => { if (!onMyPlot()) { toast('Go to your own plot to build'); return; } if (save.coins < inf.cost) return; save.coins -= inf.cost; store(); Sound.play('buy', 0.8); startPlace('e', id, null, inf.cost); };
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

  let toastT = 0;
  function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3200); }

  // ---------- the Space Gulper ----------
  const gul = Models.gulper(); scene.add(gul.group);
  const G = { p: new THREE.Vector3(0, 600, -800), d: new THREE.Vector3(0, 0, 1), open: 0, mode: 'away', tgt: null, t: 0, hp: new THREE.Vector3(0, 600, -800), hd: new THREE.Vector3(0, 0, 1), lastRoar: 0, seenDive: 0 };
  gul.teleport(G.p);
  function gulperBrain(dt, clk) { // runs on the keeper (or alone)
    G.t += dt;
    const night = clk.night;
    const want = new THREE.Vector3();
    if (!night) { G.mode = 'away'; G.tgt = null; want.set(G.p.x * 1.01, 700, G.p.z * 1.01); steer(want, 40, dt, 1.2); G.open = Math.max(0, G.open - dt); return; }
    if (G.mode === 'away') { G.mode = 'patrol'; G.p.set(-300, 260, -200); gul.teleport(G.p); }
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
      const a = G.t * 0.11; want.set(Math.cos(a) * 140, 48 + Math.sin(G.t * 0.3) * 12, Math.sin(a * 1.3) * 140);
      steer(want, 17, dt, 1.0); G.open = Math.max(0, G.open - dt);
    }
    // never below the ground or through the tops of the carriers
    const gh = World.height(G.p.x, G.p.z) + 3; if (G.p.y < gh) G.p.y = gh;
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
      const mouth = tmpD.copy(G.hp).addScaledVector(G.hd, 3.2);
      if (mouth.distanceTo(me.p) < 4.2) die();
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
    o.mesh = Models.ball(/^#[0-9a-f]{6}$/i.test(o.c1) ? o.c1 : '#888888', /^#[0-9a-f]{6}$/i.test(o.c2) ? o.c2 : '#eeeeee'); o.tag = nameTag(o.name, true); o.mesh.add(o.tag); o.tag.position.y = 1.1; o.mesh.visible = false; scene.add(o.mesh);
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
    return b.slice(0, 400).filter(e => e && (e.t === 'f' || e.t === 'e') && infoOf(e.t, e.id) && isFinite(e.x) && isFinite(e.z) && isFinite(e.y) && isFinite(e.r)).map(e => ({ t: e.t, id: e.id, x: Math.max(-40, Math.min(40, +e.x)), z: Math.max(-5, Math.min(130, +e.z)), y: Math.max(0, Math.min(40, +e.y)), r: +e.r }));
  }
  const hello = () => ({ name: save.name, c1: save.c1, c2: save.c2, build: save.build });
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
          for (const [id, o] of others) players[id] = { name: o.name, c1: o.c1, c2: o.c2, plot: o.plot, build: o.build };
          Net.toOne(from, { t: 'welcome', you: pl, id: from, players, taken, gul: gulMsg() });
          const d = { name: m.name, c1: m.c1, c2: m.c2, plot: pl, build: cleanBuild(m.build) };
          addOther(from, d); Net.toAll({ t: 'join', id: from, d }, from);
        } else if (m.t === 'st') { const o = others.get(from); if (o && Array.isArray(m.p)) { o.tp = (o.tp || new THREE.Vector3()).set(+m.p[0] || 0, +m.p[1] || 0, +m.p[2] || 0); o.inside = !!m.in; o.alive = m.al !== 0; } }
        else if (m.t === 'build') { const o = others.get(from); if (o) { o.build = cleanBuild(m.build); showBuild(o.plot, o.build); Net.toAll({ t: 'build', id: from, build: o.build }, from); } }
        else if (m.t === 'take') { if (m.day === taken.day) grantTake(from, +m.slot); }
        else if (m.t === 'salv') { if (m.day === taken.day) grantSalvage(from, +m.id); }
        return;
      }
      // guest
      if (m.t === 'welcome') {
        Net.myId = m.id; me.plot = m.you; plotObjs[me.plot].owner = 'me'; setSign(me.plot, save.name); showBuild(me.plot, save.build);
        for (const [id, d] of Object.entries(m.players || {})) if (id !== m.id) addOther(id, d);
        if (m.taken) { taken = m.taken; refreshShop(); spawnSalvage(); }
        spawnAtHome(); entered();
      } else if (m.t === 'full') { toast('This world is full (6 players). Try another server.'); showMenu(); }
      else if (m.t === 'join') { if (m.id !== Net.myId) addOther(m.id, m.d); }
      else if (m.t === 'leave') dropOther(m.id);
      else if (m.t === 'st') { for (const a of m.all || []) { if (a[0] === Net.myId) continue; const o = others.get(a[0]); if (o) { o.tp = (o.tp || new THREE.Vector3()).set(a[1], a[2], a[3]); o.inside = !!a[4]; o.alive = a[5] !== 0; } } }
      else if (m.t === 'build') { const o = others.get(m.id); if (o) { o.build = cleanBuild(m.build); showBuild(o.plot, o.build); } }
      else if (m.t === 'taken') { taken = m.taken; refreshShop(); spawnSalvage(); }
      else if (m.t === 'took') gotTake(+m.slot);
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
  let entering = false;
  async function connect(quiet) {
    $('menuMsg').textContent = quiet ? '' : 'Finding the world...';
    try {
      const role = await Net.connect(server ? Servers.worldId(server.id) : null);
      Net.role = role;
      if (role === 'keeper') { plotOf.clear(); plotOf.set('host', me.plot = 0); plotObjs[0].owner = 'me'; setSign(0, save.name); showBuild(0, save.build); refreshShop(); spawnSalvage(); spawnAtHome(); entered(); }
      else Net.toKeeper({ t: 'hi', ...hello() });
    } catch (e) {
      console.log('net failed', e && e.message);
      Net.role = 'solo'; me.plot = 0; setSign(0, save.name); showBuild(0, save.build); refreshShop(); spawnSalvage(); spawnAtHome(); entered();
      toast("Couldn't reach the servers. Playing on your own for now.");
    }
  }
  function entered() { $('menu').classList.add('hidden'); $('hud').classList.remove('hidden'); entering = false; $('online').textContent = (others.size + 1) + ' online'; }
  function showMenu() { $('menu').classList.remove('hidden'); $('hud').classList.add('hidden'); }
  function play(srv) {
    if (entering) return; const n = myName(); if (!n) { $('menuMsg').textContent = 'Type your name first.'; return; }
    if (!OWNER && /outer\s*nautica/i.test(n.replace(/[^a-z]/gi, ''))) { $('menuMsg').textContent = 'That name is taken.'; return; }
    save.name = n; save.c1 = $('c1').value; save.c2 = $('c2').value; store();
    if (me.mesh) scene.remove(me.mesh); me.mesh = Models.ball(save.c1, save.c2); scene.add(me.mesh);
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
  // leave when the app goes to the background for a while, rejoin on return (like Nautic Online)
  let hiddenT = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenT = setTimeout(() => { if (Net.role !== 'solo') { Net.leave(); Servers.lobbyLeave(true); Net.role = 'away'; } }, 15000); }
    else { clearTimeout(hiddenT); if (Net.role === 'away') { for (const id of [...others.keys()]) dropOther(id); connect(true); } }
  });

  // ---------- main loop ----------
  const UP = new THREE.Vector3(0, 1, 0), axis = new THREE.Vector3(), q = new THREE.Quaternion();
  const roomLight = new THREE.PointLight(0xffe2b8, 0, 16, 2); scene.add(roomLight);
  let last = performance.now(), acc = 0, clkT = 0, wasGround = true, frame = 0;
  function step(dt) {
    // movement relative to the camera
    let ix = 0, iz = 0;
    if (keys.KeyW || keys.ArrowUp) iz -= 1; if (keys.KeyS || keys.ArrowDown) iz += 1; if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
    ix += joy.x; iz += joy.y; const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
    if (!me.alive) { ix = iz = 0; }
    const s = Math.sin(camYaw), c = Math.cos(camYaw);
    const wx = ix * c + iz * s, wz = -ix * s + iz * c;
    const accel = me.grounded ? 34 : 12, max = 9.5;
    me.v.x += wx * accel * dt; me.v.z += wz * accel * dt;
    const hv = Math.hypot(me.v.x, me.v.z); if (hv > max) { me.v.x *= max / hv; me.v.z *= max / hv; }
    if (me.grounded && il < 0.05) { const f = Math.max(0, 1 - 5 * dt); me.v.x *= f; me.v.z *= f; }
    me.v.y -= 24 * dt;
    if (jumpReq && me.grounded && me.alive) { me.v.y = 8.6; Sound.play('jump', 0.5); }
    jumpReq = false;
    me.p.addScaledVector(me.v, dt);
    const r = Phys.collide(me.p, me.v, 0.5);
    if (r.grounded && !wasGround && me.v.y > -1 && performance.now() - me.lastGround > 300) Sound.play('land', 0.35);
    me.grounded = r.grounded; wasGround = r.grounded; if (r.grounded) me.lastGround = performance.now();
    const rr = Math.hypot(me.p.x, me.p.z); if (rr > World.EDGE) { me.p.x *= World.EDGE / rr; me.p.z *= World.EDGE / rr; }
    if (me.p.y < -20) spawnAtHome();
  }
  function loop() {
    requestAnimationFrame(loop);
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
      const hv = Math.hypot(me.v.x, me.v.z); if (hv > 0.01) { axis.set(me.v.z, 0, -me.v.x).normalize(); q.setFromAxisAngle(axis, hv * dt / 0.5); me.mesh.quaternion.premultiply(q); }
      const onMetal = me.p.y > 0.8 || Math.hypot(me.p.x, me.p.z) < 20;
      Sound.loop(onMetal ? 'rollmetal' : 'roll', me.grounded ? Math.min(0.7, hv / 12) : 0, 0.7 + hv / 18); Sound.loop(onMetal ? 'roll' : 'rollmetal', 0);
    }
    for (const o of others.values()) {
      if (!o.tp) continue; o.mesh.visible = o.alive !== false;
      const before = o.mesh.position.clone(); o.mesh.position.lerp(o.tp, Math.min(1, dt * 10));
      const mv = o.mesh.position.clone().sub(before), l = Math.hypot(mv.x, mv.z); if (l > 0.001) { axis.set(mv.z, 0, -mv.x).normalize(); q.setFromAxisAngle(axis, l / 0.5); o.mesh.quaternion.premultiply(q); }
    }
    // stands turn slowly
    for (const s of stands) if (s.obj) s.obj.rotation.y += dt * 0.3;
    updatePlace(); updateCamera(dt);
    const sk = World.updateSky(camera, clk, me.p);
    M.window.emissiveIntensity = 1.4 * (1 - sk.dayAmt);
    roomLight.intensity = me.inside ? 1.3 : 0; roomLight.position.set(me.p.x, me.p.y + 2.4, me.p.z);
    // music and beds
    Sound.track(clk.night ? (me.inside ? 'home' : 'night') : (me.inside ? 'home' : 'day'));
    Sound.loop('wind', me.inside ? 0.05 : 0.22 + 0.15 * (1 - sk.dayAmt)); Sound.loop('hum', me.inside ? 0.25 : 0);
    clkT -= dt; if (clkT <= 0) { clkT = 0.25; clockTick(clk); $('coins').textContent = save.coins + ' coins'; $('status').textContent = me.inside ? 'Inside, safe' : (clk.night ? 'OUTSIDE' : 'Outside'); $('status').classList.toggle('danger', !me.inside && clk.night); }
    // action button
    if ((frame++ & 7) === 0) { action = findAction(); actionBtn.classList.toggle('hidden', !action); if (action) { actionBtn.textContent = action.label; actionBtn.disabled = !!action.off; } }
    netTick(dt);
    draw();
  }
  const NODRAW = /[?&]nodraw/.test(location.search);
  function draw() { if (NODRAW) return; if (composer) composer.render(); else renderer.render(scene, camera); }
  if (/[?&]debug/.test(location.search)) window.__cn = { me, G, gul, save, scene, renderer, cam: v => { if (v) { camYaw = v[0]; camPitch = v[1]; camDist = v[2]; } return [camYaw, camPitch, camDist]; }, plotObjs, startPlace, confirmPlace, World, others };
  refreshShop(); spawnSalvage();
  $('loading').classList.add('hidden');
  loop();
  // first touch starts the sound (browsers need a tap)
  addEventListener('pointerdown', () => Sound.start(), { once: true });
})();
