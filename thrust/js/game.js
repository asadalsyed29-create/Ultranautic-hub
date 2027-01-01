// Thrustwalker: you're a little walking robot with a thruster on your head. Pick up fuel round each world, spend
// it to open its places, do each place's job for a Fuel Core, and bring every core to the ship to upgrade and
// fly on to the next world. Places are real buildings: you walk in through their doorways.
(() => {
  const $ = id => document.getElementById(id), PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const params = new URLSearchParams(location.search), LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), TEST = LOCAL && params.has('test');
  // owner-only for now
  let account = null; try { account = JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); } catch (e) { }
  const OWNER = LOCAL || (!!account && String(account.name || '').toLowerCase() === 'outernautica');
  if (!OWNER) { $('loading').classList.add('hidden'); $('gate').classList.remove('hidden'); return; }
  const IN_HUB = window.parent !== window;
  if (!IN_HUB) { $('hubBtn').classList.add('hidden'); $('menuHub').classList.add('hidden'); }

  // ---------- settings ----------
  const settings = { q: /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ? 'medium' : 'high' };
  try { Object.assign(settings, JSON.parse(localStorage.getItem('thrust.settings') || '{}')); } catch (e) { }
  const saveSettings = () => { try { localStorage.setItem('thrust.settings', JSON.stringify(settings)); } catch (e) { } };
  Art.setQuality(settings.q === 'high' ? 'high' : 'low');
  const phone = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || matchMedia('(pointer: coarse)').matches;

  // ---------- renderer ----------
  const canvas = $('game');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: settings.q !== 'low', powerPreference: 'high-performance' });
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = settings.q !== 'low'; renderer.shadowMap.type = settings.q === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  const maxDpr = settings.q === 'high' ? 2 : settings.q === 'medium' ? 1.25 : 1;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.1, 900);
  function resize() { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, maxDpr)); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();
  const hemi = new THREE.HemisphereLight(0xdcecff, 0x8a7656, 0.75), sun = new THREE.DirectionalLight(0xfff0d8, 1.15);
  sun.castShadow = renderer.shadowMap.enabled; const SH = settings.q === 'high' ? 2048 : 1024; sun.shadow.mapSize.set(SH, SH);
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 160 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;

  // ---------- save ----------
  const WORLDS = ['cove', 'frost'];
  const Save = (() => {
    const KEY = 'thrust.save.v2';
    const fresh = () => ({ v: 2, t: 0, world: 'cove', mk: 1, unlocked: ['cove'], worlds: {}, faces: ['classic'], face: 'classic', paints: ['#e07a3a'], paint: '#e07a3a', scrap: 0, ups: [], intro: false });
    const freshW = () => ({ fuel: 0, got: '', open: {}, done: {}, cores: {}, given: 0, prog: {}, scrap: {}, chips: {} });
    function clean(o) {
      const s = fresh(); if (!o || typeof o !== 'object' || o.v !== 2) return s;
      s.t = +o.t || 0; if (WORLDS.includes(o.world)) s.world = o.world; s.mk = clamp(o.mk | 0, 1, 3);
      if (Array.isArray(o.unlocked)) s.unlocked = [...new Set(['cove', ...o.unlocked.filter(w => WORLDS.includes(w))])];
      for (const w of WORLDS) if (o.worlds && o.worlds[w]) { const x = o.worlds[w], y = freshW(); y.fuel = Math.max(0, x.fuel | 0); y.got = typeof x.got === 'string' ? x.got.slice(0, 4000) : ''; for (const k of ['open', 'done', 'cores', 'scrap', 'chips']) if (x[k] && typeof x[k] === 'object') for (const j in x[k]) if (/^[\w-]{1,24}$/.test(j)) y[k][j] = true; y.given = clamp(x.given | 0, 0, 8); if (x.prog && typeof x.prog === 'object') for (const j in x.prog) if (/^\w{1,24}$/.test(j) && x.prog[j] && typeof x.prog[j] === 'object') y.prog[j] = JSON.parse(JSON.stringify(x.prog[j]).slice(0, 2000)); s.worlds[w] = y; }
      if (Array.isArray(o.faces)) s.faces = [...new Set(['classic', ...o.faces.filter(f => Robot.FACES[f])])]; if (s.faces.includes(o.face)) s.face = o.face;
      if (Array.isArray(o.paints)) s.paints = [...new Set(['#e07a3a', ...o.paints.filter(c => /^#[0-9a-f]{6}$/i.test(c))])]; if (s.paints.includes(o.paint)) s.paint = o.paint;
      s.scrap = Math.max(0, o.scrap | 0); if (Array.isArray(o.ups)) s.ups = [...new Set(o.ups.filter(u => ['wheel', 'sail', 'coil'].includes(u)))];
      s.intro = !!o.intro; return s;
    }
    let S = fresh(), timer = 0, status = 'Saved on this device.';
    function hubUser() { try { const A = IN_HUB && window.parent.HubAccount; return A ? A.user() : Promise.resolve(null); } catch (e) { return Promise.resolve(null); } }
    async function call(what, body) { const u = await hubUser(); if (!u) throw new Error('signed out'); const r = await fetch('../api/social/' + what, { method: 'POST', headers: { authorization: 'Bearer ' + await u.getIdToken(), 'content-type': 'application/json' }, body: JSON.stringify(body || {}), cache: 'no-store' }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Server error'); return j; }
    const local = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
    const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
    async function load() {
      S = clean(local());
      try { const j = await call('thrust-get'); if (j.data) { const o = clean(JSON.parse(j.data)); if (o.t > S.t) S = o; } status = 'Saved to your hub account.'; } catch (e) { }
      keep(); return S;
    }
    function changed() { S.t = Date.now(); keep(); clearTimeout(timer); timer = setTimeout(() => call('thrust-put', { data: JSON.stringify(S) }).then(() => status = 'Saved to your hub account.').catch(() => status = 'Saved on this device.'), 1500); }
    return { load, changed, fresh, freshW, get S() { return S; }, set S(v) { S = v; }, get status() { return status; } };
  })();
  let S = null;
  const ws = () => { if (!S.worlds[S.world]) S.worlds[S.world] = Save.freshW(); return S.worlds[S.world]; };
  const has = u => S.ups.includes(u);

  // ---------- input ----------
  const keys = {}, joy = { x: 0, y: 0, id: null, cx: 0, cy: 0 };
  let jumpReq = false, jumpHeld = false, hoverHeld = false, rollReq = false, boostReq = false, actReq = false, look = null;
  const view = $('view');
  view.addEventListener('pointerdown', e => {
    Sound.start();
    if (e.clientX < innerWidth * 0.42 && joy.id === null && phone) { joy.id = e.pointerId; joy.cx = e.clientX; joy.cy = e.clientY; const j = $('joy'); j.style.left = (e.clientX - 60) + 'px'; j.style.top = (e.clientY - 60) + 'px'; j.classList.add('on'); }
    else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY };
    view.setPointerCapture(e.pointerId);
  });
  view.addEventListener('pointermove', e => {
    if (e.pointerId === joy.id) { let dx = e.clientX - joy.cx, dy = e.clientY - joy.cy; const l = Math.hypot(dx, dy), m = 50; if (l > m) { dx *= m / l; dy *= m / l; } joy.x = dx / m; joy.y = dy / m; $('joyKnob').style.transform = `translate(${dx}px,${dy}px)`; }
    else if (look && e.pointerId === look.id) { cam.yaw -= (e.clientX - look.x) * 0.006; cam.pitch = clamp(cam.pitch + (e.clientY - look.y) * 0.004, -0.35, 1.2); look.x = e.clientX; look.y = e.clientY; cam.lastTouch = 0; }
  });
  const endPtr = e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; $('joy').classList.remove('on'); $('joyKnob').style.transform = ''; } if (look && e.pointerId === look.id) look = null; };
  view.addEventListener('pointerup', endPtr); view.addEventListener('pointercancel', endPtr);
  view.addEventListener('wheel', e => { cam.dist = clamp(cam.dist + e.deltaY * 0.01, 3, 12); }, { passive: true });
  function holdBtn(id, down, up) { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Sound.start(); b.classList.add('held'); try { b.setPointerCapture(e.pointerId); } catch (er) { } down(); }); const u = () => { b.classList.remove('held'); if (up) up(); }; b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); b.addEventListener('lostpointercapture', u); }
  holdBtn('jumpBtn', () => { jumpReq = true; jumpHeld = true; }, () => jumpHeld = false);
  holdBtn('hoverBtn', () => hoverHeld = true, () => hoverHeld = false);
  holdBtn('rollBtn', () => rollReq = true);
  holdBtn('boostBtn', () => boostReq = true);
  holdBtn('actBtn', () => actReq = true);
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return; keys[e.code] = true; Sound.start();
    if (e.code === 'Space' && !e.repeat) { jumpReq = true; jumpHeld = true; e.preventDefault(); }
    if ((e.code === 'KeyC' || e.code === 'ShiftLeft') && !e.repeat) rollReq = true;
    if (e.code === 'KeyF') hoverHeld = true;
    if (e.code === 'KeyR' && !e.repeat) boostReq = true;
    if (e.code === 'KeyE' && !e.repeat) { if (talk) talkNext(); else actReq = true; }
    if (e.code === 'Escape') closeAll();
  });
  addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'Space') jumpHeld = false; if (e.code === 'KeyF') hoverHeld = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; jumpHeld = hoverHeld = false; });
  if (phone) document.body.classList.add('phone');
  else { $('rollBtn').title = 'C'; $('jumpBtn').title = 'Space'; $('hoverBtn').title = 'F'; }

  // ---------- the player ----------
  const p = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, R: 0.36, H: 1.5, onGround: false, jumps: 0, hover: 3, coyote: 0, rolling: false, diving: false, hang: null, pull: null, climbT: 0, carry: null, safe: [0, 0, 0], boosted: false, gliding: false, thrust: 0, bonkT: 0 };
  let me = null, mode = 'menu';
  const hoverMax = () => S.mk >= 3 ? 8 : S.mk >= 2 ? 5 : 3;
  const cam = { yaw: 0, pitch: 0.32, dist: 6.5, cur: 6.5, x: 0, y: 0, z: 0, lastTouch: 99 };

  // ---------- world state ----------
  let WD = null, world = null, T = 0;
  const dyn = { drops: [], dropMesh: null, scraps: [], chips: [], cores: {}, npcs: [], doors: [], items: [], actions: [], movers: [], anims: [], markers: [], followers: [], buildings: [], trail: [] };
  const area = id => { const w = ws(); return { open: !!w.open[id], done: !!w.done[id], core: !!w.cores[id], prog: w.prog[id] || (w.prog[id] = {}) }; };
  const bitGet = (s, i) => { const c = s.charCodeAt(i >> 2) - 48; return c >= 0 && (c >> (i & 3) & 1) === 1; };
  const bitSet = (s, i) => { const k = i >> 2; while (s.length <= k) s += '0'; const c = (s.charCodeAt(k) - 48) | (1 << (i & 3)); return s.slice(0, k) + String.fromCharCode(48 + c) + s.slice(k + 1); };

  // the kit a world file builds with
  function kit() {
    const K = {
      B: Build, C: Col, scene,
      ground(f) { WD.ground = f; Col.setGround(f); },
      spawn(x, y, z, yaw) { WD.spawn = [x, y, z, yaw]; },
      fuel(x, y, z) { WD.drops.push({ x, y, z, i: WD.drops.length }); },
      trail(pts, step = 1.6, lift = 0.9) { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2], b[1] - a[1]), n = Math.max(1, Math.round(L / step)); for (let k = (i ? 1 : 0); k <= n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t; let y = a[1] + (b[1] - a[1]) * t; if (a[1] == null) y = Col.floorAt(x, z, 200).h; K.fuel(x, y + lift, z); } } },
      ring(cx, cy, cz, r, n) { for (let k = 0; k < n; k++) { const a = k / n * PI * 2; K.fuel(cx + Math.cos(a) * r, cy, cz + Math.sin(a) * r); } },
      scrap(x, y, z) { WD.scraps.push({ x, y, z, id: 'S' + WD.scraps.length }); },
      chip(face, x, y, z) { WD.chips.push({ face, x, y, z }); },
      npc(o) { WD.npcs.push(o); return o; },
      place(o) { WD.places.push(o); return o; },
      action(o) { WD.actions.push(o); return o; },
      item(o) { WD.items.push(o); return o; },
      mover(b, f) { WD.movers.push({ b, f }); return b; },
      anim(f) { WD.anims.push(f); },
      ship(o) { WD.ship = o; },
      core(id, x, y, z) { WD.coreAt[id] = [x, y, z]; },
      sign: Build.sign
    };
    return K;
  }

  // ---------- building a world ----------
  function clearScene() { while (scene.children.length) scene.remove(scene.children[0]); }
  const fuelGeo = (() => { const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10, a = t * PI; pts.push(new THREE.Vector2(Math.sin(a) * 0.2 * (1 - t * 0.55) + (t > 0.7 ? 0 : 0), -Math.cos(a) * 0.22 + t * 0.12)); } pts.push(new THREE.Vector2(0, 0.36)); return new THREE.LatheGeometry(pts, 12); })();
  const fuelMat = new THREE.MeshStandardMaterial({ color: 0xff9a2a, emissive: 0x803000, roughness: 0.35, metalness: 0.1 });
  function startWorld() {
    clearScene(); Col.clear(); Build.begin(scene);
    cut = null; puffs.splice(0).forEach(q => scene.remove(q.m));
    for (const k of Object.keys(dyn)) dyn[k] = Array.isArray(dyn[k]) ? [] : k === 'cores' ? {} : null;
    world = Worlds[S.world];
    WD = { ground: () => 0, spawn: [0, 2, 0, 0], drops: [], scraps: [], chips: [], npcs: [], places: [], actions: [], items: [], movers: [], anims: [], ship: null, coreAt: {}, water: null };
    const K = kit(); world.build(K, WD);
    scene.add(hemi); scene.add(sun); scene.add(sun.target);
    hemi.color.set(world.hemi ? world.hemi[0] : 0xdcecff); hemi.groundColor.set(world.hemi ? world.hemi[1] : 0x8a7656);
    scene.fog = new THREE.Fog(world.fog || 0xbfdcf0, 90, 420);
    const done = Build.finish(sun.castShadow); dyn.buildings = done.buildings; WD.anims.push(...done.anims);
    // fuel: one instanced mesh
    const w = ws(); dyn.drops = WD.drops.map(d => ({ ...d, live: !bitGet(w.got, d.i), hx: d.x, hy: d.y, hz: d.z, pull: false }));
    const im = new THREE.InstancedMesh(fuelGeo, fuelMat, Math.max(1, dyn.drops.length)); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; scene.add(im); dyn.dropMesh = im;
    // scrap: a bent gear and a bolt
    for (const s of WD.scraps) { const g = scrapModel(); g.position.set(s.x, s.y, s.z); scene.add(g); dyn.scraps.push({ ...s, g, got: !!w.scrap[s.id] }); g.visible = !w.scrap[s.id]; }
    // face chips: a little card with the face on it
    for (const c of WD.chips) { const g = chipModel(c.face); g.position.set(c.x, c.y, c.z); scene.add(g); const got = S.faces.includes(c.face) || !!w.chips[c.face]; dyn.chips.push({ ...c, g, got }); g.visible = !got; }
    // cores (shown when a place's job is done, until you pick them up)
    for (const id in WD.coreAt) { const g = coreModel(); const [x, y, z] = WD.coreAt[id]; g.position.set(x, y, z); scene.add(g); dyn.cores[id] = { id, g, x, y, z }; }
    // NPCs
    for (const n of WD.npcs) { const R = Robot.make(n.look || {}); R.root.position.set(n.x, n.y != null ? n.y : Col.floorAt(n.x, n.z, 200).h, n.z); R.root.rotation.y = n.yaw || 0; scene.add(R.root); dyn.npcs.push({ n, R, home: [n.x, n.z], follow: false, saved: false }); }
    // doors of places
    for (const pl of WD.places) if (pl.door) dyn.doors.push(makeDoor(pl));
    for (const b of WD.extraDoors || []) dyn.doors.push(makeDoor(null, b));
    // carryable items
    for (const it of WD.items) { const g = it.model(); g.position.set(it.x, it.y, it.z); scene.add(g); dyn.items.push({ ...it, g, home: [it.x, it.y, it.z], held: false }); }
    dyn.actions = WD.actions.slice(); dyn.movers = WD.movers; dyn.anims = WD.anims;
    if (WD.ship) buildShipActions();
    // the player
    me = Robot.make({ paint: S.paint, face: S.face, head: 'thruster', legs: 0.5 }); scene.add(me.root); addSail();
    const sp = WD.spawn; Object.assign(p, { x: sp[0], y: sp[1], z: sp[2], vx: 0, vy: 0, vz: 0, yaw: sp[3], rolling: false, diving: false, hang: null, pull: null, carry: null, H: 1.5, R: 0.36 }); p.safe = [p.x, p.y, p.z]; cam.yaw = sp[3] + PI; cam.x = p.x; cam.z = p.z; cam.y = p.y + 1.5;
    refresh(); Sound.music(world.music);
    if (window.HubWarm) HubWarm.run({ renderer, scene, camera });
  }
  // merge meshes (with their transforms) that share a material into one, under a fresh group
  const squash = Build.squash;
  let scrapProto = null;
  function scrapModel() {
    if (!scrapProto) { const g = new THREE.Group(), st = Art.mat('steel'); const gear = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.07, 14), st); gear.rotation.x = 1.2; g.add(gear); for (let t = 0; t < 10; t++) { const a = t / 10 * PI * 2, tt = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.08), st); tt.position.set(Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22); tt.rotation.y = -a; gear.add(tt); } const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.09, 6), Art.mat('brass')); bolt.position.set(0.12, 0.2, 0.06); bolt.rotation.z = 0.5; g.add(bolt); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.28, 8), Art.mat('brass')); sh.position.y = -0.17; bolt.add(sh); scrapProto = squash(g); }
    return scrapProto.clone();
  }
  function chipModel(face) { const g = new THREE.Group(), card = new THREE.Mesh(Build.rbox(0.62, 0.42, 0.06, 0.025, 2), new THREE.MeshStandardMaterial({ color: 0x20262c, metalness: 0.6, roughness: 0.3 })); g.add(card); const t = new THREE.CanvasTexture(Robot.facePic(face, 'happy', 1)); t.encoding = THREE.sRGBEncoding; for (const s of [1, -1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.33), new THREE.MeshBasicMaterial({ map: t })); f.position.z = 0.032 * s; if (s < 0) f.rotation.y = PI; g.add(f); } return g; }
  function coreModel() { const g = new THREE.Group(); const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.62, 16), new THREE.MeshStandardMaterial({ color: 0xffc050, emissive: 0xff8a10, emissiveIntensity: 0.9, roughness: 0.2 })); g.add(glass); for (const y of [-0.36, 0.36]) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.12, 16), Art.mat('steel')); cap.position.y = y; g.add(cap); } for (let k = 0; k < 4; k++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.05), Art.mat('steel')); const a = k / 4 * PI * 2; bar.position.set(Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3); g.add(bar); } const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.035, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffd070 })); ring.rotation.x = PI / 2.4; g.add(ring); g.userData.ring = ring; g.visible = false; return g; }
  // a place's doorway gets two wooden doors that swing open; while the place is locked they stay shut and solid
  function makeDoor(pl, dq) {
    dq = dq || pl.door; const g = new THREE.Group(); g.position.set(dq.x, dq.y, dq.z); g.rotation.y = dq.ry; scene.add(g);
    const w = dq.w, h = dq.h, leaves = [], wood = Art.mat('planks' in {} ? 'wood' : 'wood'), dark = Art.mat('woodDark');
    for (const sx of [-1, 1]) {
      const hinge = new THREE.Group(); hinge.position.set(sx * w / 2, 0, 0); g.add(hinge);
      const lw = w / 2 - 0.02, leaf = new THREE.Mesh(Build.boxGeo(lw, h - 0.05, 0.08, 1.2), wood); leaf.position.set(-sx * lw / 2, (h - 0.05) / 2, 0); leaf.castShadow = true; hinge.add(leaf);
      for (const yy of [0.45, h - 0.6]) { const band = new THREE.Mesh(new THREE.BoxGeometry(lw - 0.04, 0.09, 0.02), dark); band.position.set(-sx * lw / 2, yy, 0.05); hinge.add(band); const b2 = band.clone(); b2.position.z = -0.05; hinge.add(b2); }
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), Art.mat('brass')); knob.position.set(-sx * (lw - 0.12), 1.05, 0.07); hinge.add(knob);
      leaves.push({ hinge, sx });
    }
    // a dark wooden frame round the doorway: covers the wall's cut edges
    { const fr = new THREE.Group(); for (const sx of [-1, 1]) { const j = new THREE.Mesh(Build.boxGeo(0.2, h + 0.12, 0.62, 1), dark); j.position.set(sx * (w / 2 + 0.08), (h + 0.12) / 2, 0); fr.add(j); } const l = new THREE.Mesh(Build.boxGeo(w + 0.36, 0.22, 0.62, 1), dark); l.position.y = h + 0.1; fr.add(l); fr.children.forEach(m => m.castShadow = true); g.add(fr); }
    // a solid slab while it's locked
    const col = Col.add({ x: dq.x, y: dq.y + h / 2, z: dq.z, hx: w / 2, hy: h / 2, hz: 0.12, ry: dq.ry, cam: false });
    let label = null;
    if (pl) { label = document.createElement('div'); label.className = 'mk'; $('markers').appendChild(label); }
    for (const l of leaves) { const sq = squash(l.hinge); l.hinge.clear(); sq.children.slice().forEach(c => l.hinge.add(c)); }
    return { pl, dq, g, leaves, col, open: 0, label };
  }
  function addSail() {
    const sail = new THREE.Group(); sail.position.set(0, 0.4, -0.34); me.torso.add(sail); sail.userData.w = [];
    for (const sd of [-1, 1]) { const w = new THREE.Group(); sail.add(w); const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.025, 0.5), Art.mat('roofRed')); cloth.position.x = sd * 0.5; w.add(cloth); const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.0, 6), Art.mat('woodDark')); spar.rotation.z = PI / 2; spar.position.set(sd * 0.5, 0.02, 0.24); w.add(spar); sail.userData.w.push([w, sd]); }
    me.sail = sail; me.sailOpen = 0; sail.visible = false;
  }

  // ---------- refresh world state after a change ----------
  function refresh() {
    const w = ws();
    for (const d of dyn.doors) { if (!d.pl) { d.col.on = false; continue; } d.col.on = !w.open[d.pl.id]; }
    for (const id in dyn.cores) { const c = dyn.cores[id]; c.g.visible = !!w.done[id] && !w.cores[id]; }
    for (const n of dyn.npcs) { n.hidden = !!(n.n.hideWhen && n.n.hideWhen(api)); if (n.hidden) n.R.root.visible = false; }
    if (world.refresh) world.refresh(api);
    hud(); Robot.setFuel(me, WD.drops.length ? dyn.drops.filter(d => !d.live).length / WD.drops.length : 0);
  }

  // ---------- the API worlds use for their jobs ----------
  const api = {
    get p() { return p; }, get me() { return me; }, get T() { return T; }, area, ws: () => ws(), S: () => S,
    toast, say, popup, refresh: () => refresh(), Sound,
    done(id, msg) { const w = ws(); if (w.done[id]) return; w.done[id] = true; Sound.play('core', 0.9); toast(msg || 'A Fuel Core appeared!'); Robot.show(me, 'wow', 2); refresh(); Save.changed(); },
    carry: () => p.carry, drop: () => dropCarry(),
    npc: id => dyn.npcs.find(n => n.n.id === id), follow: n => { n.follow = true; n.body = null; dyn.followers.push(n); },
    followers: () => dyn.followers, unfollow(n) { n.follow = false; dyn.followers = dyn.followers.filter(x => x !== n); },
    item: kind => dyn.items.filter(i => i.kind === kind),
    changed: () => Save.changed(), openFaces: () => openFaces()
  };

  // ---------- frame ----------
  let last = performance.now(), fps = 60;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now; fps += (1 / Math.max(dt, 1e-3) - fps) * 0.05;
    if (!world || mode === 'menu' && !WD) { renderer.render(scene, camera); return; }
    T += dt;
    for (const m of dyn.movers) { const [x, y, z] = m.f(T); Col.moveTo(m.b, x, y, z); if (m.b.mesh) m.b.mesh.position.set(x, y - m.b.hy, z); }
    if (mode === 'play') stepPlayer(dt); else { p.vx *= 0.8; p.vz *= 0.8; }
    for (const f of dyn.anims) f(T, dt, api);
    stepWorld(dt);
    stepCamera(dt);
    if (cut) cutTick(dt);
    stepPuffs(dt);
    me.root.position.set(p.x, p.y, p.z); me.root.rotation.y = p.yaw;
    Robot.tick(me, dt, { speed: clamp(Math.hypot(p.vx, p.vz) / 7, 0, 1.3), air: !p.onGround, vy: p.vy, thrust: p.thrust, roll: p.rolling ? Math.hypot(p.vx, p.vz) : 0, rolled: p.rolling, hang: !!p.hang && !p.pull, climb: p.climbT > 0 && p.climbT < 0.7 || !!p.pull, carry: !!p.carry, cheer: p.cheerT > 0, dive: p.diving });
    if (me.sail) { me.sail.visible = has('sail'); me.sailOpen += ((p.gliding ? 1 : 0) - me.sailOpen) * Math.min(1, dt * 10); for (const [w, sd] of me.sail.userData.w) { w.rotation.z = sd * ((1 - me.sailOpen) * 1.35 + me.sailOpen * 0.15); } }
    // shadows follow you
    sun.position.set(p.x + 30, p.y + 50, p.z + 18); sun.target.position.set(p.x, p.y, p.z);
    renderer.render(scene, camera);
    markers();
  }

  // ---------- moving the robot ----------
  let stepPh = 0;
  function stepPlayer(dt) {
    p.cheerT = Math.max(0, (p.cheerT || 0) - dt); p.bonkT = Math.max(0, p.bonkT - dt);
    // stick / keys -> a direction relative to the camera
    let ix = 0, iz = 0;
    if (keys.KeyW || keys.ArrowUp) iz -= 1; if (keys.KeyS || keys.ArrowDown) iz += 1; if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
    ix += joy.x; iz += joy.y; let il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; il = 1; }
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), dx = -(ix * cy + iz * sy) * -1, dz = (-ix * sy + iz * cy);
    // world direction: forward on the stick goes away from the camera
    const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
    const wx = rx * ix - fx * iz, wz = rz * ix - fz * iz;
    const heavy = p.carry && p.carry.heavy;
    if (p.onGround) { p.jumps = 0; p.hover = hoverMax(); p.boosted = false; p.coyote = 0.12; p.climbT = 0; } else p.coyote = Math.max(0, p.coyote - dt);

    // ---- hanging from a ledge, pulling up ----
    if (p.pull) {
      const q = p.pull; q.t += dt; const a = Math.min(1, q.t / 0.32), b = clamp((q.t - 0.3) / 0.2, 0, 1), sm = a * a * (3 - 2 * a);
      p.y = q.y0 + (q.top - q.y0) * sm; p.x = q.x0 + (q.tx - q.x0) * b; p.z = q.z0 + (q.tz - q.z0) * b; p.vx = p.vy = p.vz = 0;
      if (q.t >= 0.5) { p.pull = null; p.y = q.top + 0.01; p.onGround = true; Sound.play('land', 0.4); }
      jumpReq = rollReq = false; return;
    }
    if (p.hang) {
      const h = p.hang; p.vx = p.vy = p.vz = 0; p.yaw = Math.atan2(-h.nx, -h.nz);
      const away = il > 0.3 && (wx * h.nx + wz * h.nz) > 0.5;
      if (jumpReq) { jumpReq = false; p.pull = { t: 0, x0: p.x, y0: p.y, z0: p.z, top: h.top, tx: p.x - h.nx * 0.9, tz: p.z - h.nz * 0.9 }; p.hang = null; Sound.play('step', 0.6, 0.9); }
      else if (away || rollReq) { p.hang = null; p.hangCd = 0.4; rollReq = false; p.vx = h.nx * 2; p.vz = h.nz * 2; }
      return;
    }
    p.hangCd = Math.max(0, (p.hangCd || 0) - dt);

    // ---- Roll button: curl up on the ground, dive in the air ----
    if (rollReq) {
      rollReq = false;
      if (heavy) { }
      else if (p.rolling) { if (Col.room(p.x, p.y, p.z, 0.36, 1.5)) standUp(); else { toast('No room to stand up here.'); Sound.play('nope', 0.4); } }
      else if (p.onGround) curl(Math.max(9, Math.hypot(p.vx, p.vz)));
      else if (!p.diving) { const s = Math.max(12.5, Math.hypot(p.vx, p.vz)); p.vx = Math.sin(p.yaw) * s; p.vz = Math.cos(p.yaw) * s; p.vy = Math.max(p.vy, 3.5); p.diving = true; Sound.play('dash', 0.7, 0.95); Robot.show(me, 'focus', 1); }
    }
    // ---- moving ----
    const maxV = (p.onGround && p.floor && p.floor.slip && !p.rolling) ? 9 : heavy ? 5.5 : p.rolling ? (has('wheel') ? 15 : 11.5) : p.gliding ? 8.5 : p.flying ? 15 : 7;
    const ice = p.onGround && p.floor && p.floor.slip; // ice: slow to speed up, slow to stop, a bit faster
    const acc = p.rolling ? (p.onGround ? (has('wheel') ? 20 : 15) : 6) : ice ? 7 : p.onGround ? 45 : p.flying ? 25 : 18;
    if (p.diving) { /* keep the throw */ }
    else if (il > 0.05) { p.rollStop = false; const tvx = wx * maxV, tvz = wz * maxV; const k = Math.min(1, acc * dt / maxV); p.vx += (tvx - p.vx) * k; p.vz += (tvz - p.vz) * k; }
    else if (p.rolling && !p.rollStop) { const k = Math.min(1, acc * dt / maxV); p.vx += (Math.sin(p.yaw) * maxV - p.vx) * k; p.vz += (Math.cos(p.yaw) * maxV - p.vz) * k; } // the thruster keeps the ball going on its own
    else if (p.rolling) { const f = Math.max(0, 1 - 6 * dt); p.vx *= f; p.vz *= f; }
    else if (p.onGround) { const f = Math.max(0, 1 - (ice ? 0.6 : 14) * dt); p.vx *= f; p.vz *= f; }
    else { const f = Math.max(0, 1 - 1.5 * dt); p.vx *= f; p.vz *= f; }
    if (il > 0.1 && !p.diving) { const want = Math.atan2(wx, wz); let d = want - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); p.yaw += d * Math.min(1, dt * (p.rolling ? 6 : 13)); }
    // ---- jumping ----
    if (jumpReq) {
      jumpReq = false;
      if (p.rolling && !Col.room(p.x, p.y, p.z, 0.36, 1.5)) { Sound.play('nope', 0.3); }
      else {
        if (p.rolling) standUp();
        if (p.diving) p.diving = false;
        if (p.onGround || p.coyote > 0) { p.vy = 9.8; p.onGround = false; p.coyote = 0; p.jumps = 1; Sound.play('jump', 0.6, 0.95 + Math.random() * 0.1); }
        else if (p.jumps < 2 && !heavy) { p.vy = 14; p.vx *= 0.45; p.vz *= 0.45; p.jumps = 2; p.burst = 0.45; me.flipT = 0.5; Sound.play('burst', 0.85); Robot.show(me, 'focus', 0.6); }
      }
    }
    // ---- Rocket Boost (Mk II) ----
    if (boostReq) { boostReq = false; if (S.mk >= 2 && !p.boosted && !heavy) { if (p.rolling) standUp(); p.vy = 21; p.onGround = false; p.boosted = true; p.diving = false; p.burst = 0.9; Sound.play('liftoff', 0.8); Robot.show(me, 'wow', 1.2); } else Sound.play('nope', 0.3); }
    // ---- hover, glide, jet flight ----
    let thrust = 0;
    p.flying = S.mk >= 3 && hoverHeld && !p.onGround && p.hover > 0 && !heavy && !p.rolling;
    p.hovering = !p.onGround && hoverHeld && p.hover > 0 && !heavy && !p.rolling && !p.diving && p.vy < 1;
    if (p.hovering) { p.vy = Math.max(p.vy, 0); p.hover -= dt; thrust = 0.75; }
    p.gliding = has('sail') && jumpHeld && !p.onGround && p.vy < -1 && !p.hovering && !p.rolling && !p.diving && !heavy;
    if (p.rolling) thrust = 0.55; // rolling rides on the thruster
    if (p.burst > 0) { p.burst -= dt; thrust = 1; }
    p.thrust += (thrust - p.thrust) * Math.min(1, dt * 14);
    // ---- gravity ----
    if (!p.onGround) p.vy -= 25 * dt; else if (p.vy < 0) p.vy = 0;
    p.vy = Math.max(p.vy, p.gliding ? -2.3 : -30);
    // ---- climbing a wall: push into it in the air and you scramble up a little; near the top you grab the edge ----
    const wall = p.lastWall;
    if (!p.onGround && wall && !p.rolling && !p.diving && !heavy && p.hangCd <= 0 && il > 0.3 && (wx * wall[0] + wz * wall[1]) < -0.5) {
      p.climbT += dt; if (p.climbT < 1.1) { p.vy = Math.max(p.vy, 6.8); stepPh += dt * 6; if (stepPh > 1) { stepPh = 0; Sound.play('step', 0.4, 1.15); } }
      else p.vy = Math.max(p.vy, -2.2);
    }
    // ---- move through the world ----
    const prevVy = p.vy, wasG = p.onGround;
    p.bounce = 0;
    p.R = p.rolling ? 0.42 : 0.36; p.H = p.rolling ? 0.84 : 1.5;
    const sp0 = Math.hypot(p.vx, p.vz);
    Col.move(p, dt);
    p.lastWall = null;
    for (const h of p.hits) {
      p.lastWall = h.n;
      // rolling into something stops you dead with a thump, and you stand up if there's room
      if (p.rolling && h.speed > 2.5) { p.vx = 0; p.vz = 0; p.rollStop = true; if (Col.room(p.x, p.y, p.z, 0.36, 1.5)) standUp(); if (p.bonkT <= 0) { Sound.play('land', clamp(h.speed / 12, 0.3, 0.9), 0.8); p.bonkT = 0.25; if (h.speed > 7) Robot.show(me, 'dizzy', 1); } }
      if (p.diving && h.speed > 2) { p.diving = false; p.vx *= 0.2; p.vz *= 0.2; Sound.play('land', 0.5); Robot.show(me, 'dizzy', 1); }
    }
    if (p.headHit && p.climbT > 0) p.climbT = 2;
    // grab a ledge: falling (or climbing) next to a wall whose top is just above your hands, with room up there
    if (!p.onGround && p.lastWall && !p.rolling && !p.diving && !heavy && p.hangCd <= 0 && (p.vy < 2 || p.climbT > 0)) {
      const [nx, nz] = p.lastWall, tx = p.x - nx * 0.55, tz = p.z - nz * 0.55, f = Col.floorAt(tx, tz, p.y + 2.1, 0.05).h;
      if (f > p.y + 1.05 && f < p.y + 2.1 && Col.room(tx, f + 0.02, tz, 0.3, 1.5) && Col.room(p.x, p.y + 0.4, p.z, 0.3, Math.max(0.1, Math.min(1.1, f - 0.6 - p.y - 0.4)))) {
        p.hang = { top: f, nx, nz }; p.y = f - 1.45; p.vx = p.vy = p.vz = 0; p.climbT = 0; Sound.play('step', 0.6, 0.8);
      }
    }
    // land from a dive: you roll
    if (p.diving && p.onGround) { p.diving = false; curl(Math.max(10, Math.hypot(p.vx, p.vz))); }
    if (p.onGround && !wasG && prevVy < -7) Sound.play('land', clamp(-prevVy / 20, 0.25, 0.8));
    // Spin Wheel: roll fast and you skim the sea
    p.skim = false;
    if (has('wheel') && p.rolling && WD.water != null && p.y < WD.water + 0.05 && p.y > WD.water - 1.2 && Col.ground(p.x, p.z) < WD.water && Math.hypot(p.vx, p.vz) > 6) { p.y = WD.water; if (p.vy < 0) p.vy = 0; p.onGround = true; p.skim = true; }
    // footsteps
    const hs = Math.hypot(p.vx, p.vz);
    if (p.onGround && !p.rolling && hs > 1) { stepPh += dt * hs * 0.5; if (stepPh > 1) { stepPh = 0; Sound.play('step', 0.3, 0.9 + Math.random() * 0.2); } }
    Sound.loop('hover', p.thrust > 0.05 ? 0.25 + p.thrust * 0.45 : 0, 0.9 + p.thrust * 0.3);
    // a safe spot to come back to
    if (p.onGround && !p.skim && (!p.floor || !p.floor.move) && (WD.water == null || p.y > WD.water + 0.3)) { p.safeT = (p.safeT || 0) + dt; if (p.safeT > 0.6) { p.safe = [p.x, p.y, p.z]; p.safeT = 0; } }
    const floor = WD.water != null ? WD.water - 1.4 : (WD.floorY != null ? WD.floorY : -40);
    if (p.y < floor) { Sound.play(WD.water != null ? 'splash' : 'land', 0.8); toast(WD.water != null ? 'Splash! Back to dry land.' : 'Back you go.'); Object.assign(p, { x: p.safe[0], y: p.safe[1] + 0.1, z: p.safe[2], vx: 0, vy: 0, vz: 0, diving: false }); if (p.rolling) standUp(); Robot.show(me, 'dizzy', 1.2); }
  }
  function curl(sp) { p.rolling = true; p.rollStop = false; const a = p.yaw; const cur = Math.hypot(p.vx, p.vz); if (cur < sp) { p.vx = Math.sin(a) * sp; p.vz = Math.cos(a) * sp; } Sound.play('dash', 0.4, 1.2); }
  function standUp() { p.rolling = false; p.R = 0.36; p.H = 1.5; }

  // ---------- camera ----------
  const tmpV = new THREE.Vector3();
  function stepCamera(dt) {
    cam.lastTouch += dt;
    // swing round behind you when you've been moving for a bit and not touching the camera
    const hs = Math.hypot(p.vx, p.vz);
    if (cam.lastTouch > 1.6 && hs > 2 && mode === 'play' && !p.hang) { const want = Math.atan2(-p.vx, -p.vz); let d = want - cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); cam.yaw += d * Math.min(1, dt * 0.9); }
    const ty = p.y + (p.rolling ? 0.9 : 1.45);
    cam.x += (p.x - cam.x) * Math.min(1, dt * 12); cam.z += (p.z - cam.z) * Math.min(1, dt * 12); cam.y += (ty - cam.y) * Math.min(1, dt * 7);
    // indoors: a closer camera, and the roof of the building you're in is hidden
    let inside = null; for (const b of dyn.buildings) { const isIn = b.inside(p.x, p.y + 0.5, p.z); if (b.roof) b.roof.visible = !isIn; if (isIn) inside = b; }
    const want = inside ? Math.min(cam.dist, 5) : cam.dist;
    const d = [Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), Math.cos(cam.yaw) * Math.cos(cam.pitch)];
    const hit = Col.ray([cam.x, cam.y, cam.z], d, want + 0.3) - 0.3;
    const L = clamp(hit, 0.6, want); cam.cur += (L - cam.cur) * Math.min(1, dt * (L < cam.cur ? 20 : 4));
    camera.position.set(cam.x + d[0] * cam.cur, cam.y + d[1] * cam.cur, cam.z + d[2] * cam.cur);
    camera.lookAt(cam.x, cam.y, cam.z);
  }

  // ---------- the world each frame: pickups, doors, NPCs, actions ----------
  const dummy = new THREE.Object3D();
  let near = null;
  function stepWorld(dt) {
    // remember where you walked, for followers
    { const tr = dyn.trail, l = tr[tr.length - 1]; if (p.onGround && !p.hang && (!l || Math.hypot(p.x - l.x, p.z - l.z) > 0.3 || Math.abs(p.y - l.y) > 0.3)) { tr.push({ x: p.x, y: p.y, z: p.z }); if (tr.length > 80) tr.shift(); } }
    const w = ws(), cx = p.x, cy = p.y + 0.7, cz = p.z, pullR2 = has('coil') ? 49 : 10;
    // fuel drops spin, fly to you when you're close
    let n = 0, gotAny = false;
    for (const d of dyn.drops) {
      if (!d.live) continue;
      const dd = (d.hx - cx) ** 2 + (d.hy - cy) ** 2 + (d.hz - cz) ** 2;
      if (dd < pullR2 && mode === 'play') d.pull = true;
      if (d.pull) { const l = Math.sqrt(dd) || 1, st = Math.min(l, dt * (9 + 30 / (l + 0.5))); d.hx += (cx - d.hx) / l * st; d.hy += (cy - d.hy) / l * st; d.hz += (cz - d.hz) / l * st; if (l < 0.6) { d.live = false; w.got = bitSet(w.got, d.i); w.fuel++; gotAny = true; continue; } }
      dummy.position.set(d.hx, d.hy + (d.pull ? 0 : Math.sin(T * 2.5 + d.i) * 0.1), d.hz); dummy.rotation.set(0, T * 2 + d.i, 0); dummy.updateMatrix(); dyn.dropMesh.setMatrixAt(n++, dummy.matrix);
    }
    dyn.dropMesh.count = n; dyn.dropMesh.instanceMatrix.needsUpdate = true;
    if (gotAny) { Sound.play('drop', 0.5, 0.95 + Math.random() * 0.15); hud(); Robot.setFuel(me, dyn.drops.filter(d => !d.live).length / Math.max(1, dyn.drops.length)); Save.changed(); }
    // scrap and face chips
    for (const s of dyn.scraps) { if (s.got) continue; s.g.rotation.y = T * 1.4; s.g.position.y = s.y + Math.sin(T * 2 + s.x) * 0.1; if ((s.x - cx) ** 2 + (s.y - cy) ** 2 + (s.z - cz) ** 2 < 1.4) { s.got = true; s.g.visible = false; w.scrap[s.id] = true; S.scrap++; Sound.play('gear', 0.8, 1.3); const left = dyn.scraps.filter(q => !q.got).length; toast(`Scrap: ${S.scrap}. ${left ? left + ' more hidden in this world.' : 'That was the last one here!'} Rusk trades scrap for upgrades.`); hud(); Save.changed(); } }
    for (const c of dyn.chips) { if (c.got) continue; c.g.rotation.y = T * 1.6; c.g.position.y = c.y + Math.sin(T * 2) * 0.1; if ((c.x - cx) ** 2 + (c.y - cy) ** 2 + (c.z - cz) ** 2 < 1.4) { c.got = true; c.g.visible = false; w.chips[c.face] = true; Sound.play('chip', 0.9); popup('Face chip!', `${Robot.FACES[c.face][0]} face. Print it at the Face Machine to wear it.`, Robot.facePic(c.face, 'happy', 1)); Save.changed(); } }
    // cores
    for (const id in dyn.cores) { const c = dyn.cores[id]; if (!c.g.visible) continue; if (cut && cut.c === c) continue; c.g.rotation.y = T * 1.5; c.g.userData.ring.rotation.z = T * 2; c.g.position.y = c.y + Math.sin(T * 2) * 0.12; if ((c.x - cx) ** 2 + (c.y - cy) ** 2 + (c.z - cz) ** 2 < 2.4 && mode === 'play') gotCore(id); }
    // doors swing open as you come up to an open place, and you walk straight in
    for (const d of dyn.doors) {
      const open = !d.pl || w.open[d.pl.id], dx = p.x - d.dq.x, dz = p.z - d.dq.z, dist = Math.hypot(dx, dz);
      const wantOpen = open && dist < 3.6 && Math.abs(p.y - d.dq.y) < 3 ? 1 : 0, was = d.open;
      d.open += (wantOpen - d.open) * Math.min(1, dt * 6); if (was < 0.05 && d.open >= 0.05) Sound.play('door', 0.45);
      // swing away from you
      const side = Math.sign(dx * Math.sin(d.dq.ry) + dz * Math.cos(d.dq.ry)) || 1; if (wantOpen && was < 0.05) d.swing = side;
      for (const l of d.leaves) l.hinge.rotation.y = l.sx * d.open * 1.7 * (d.swing || 1) * -1;
    }
    // NPCs: look at you when close, followers walk after you
    for (const o of dyn.npcs) {
      if (o.hidden) continue;
      const R = o.R, dx = p.x - R.root.position.x, dz = p.z - R.root.position.z, dist = Math.hypot(dx, dz);
      R.root.visible = dist < 55 || o.follow; if (!R.root.visible) continue;
      let speed = 0;
      if (o.follow) {
        // followers walk your own path (a trail of spots you stood on) and bump into walls like you do
        const i = dyn.followers.indexOf(o), tr = dyn.trail, k = Math.max(0, tr.length - 1 - (i + 1) * 4), tg = tr[k] || { x: p.x, y: p.y, z: p.z };
        const b = o.body || (o.body = { x: R.root.position.x, y: R.root.position.y, z: R.root.position.z, vx: 0, vy: 0, vz: 0, R: 0.3, H: 0.8, onGround: true });
        const ddx = tg.x - b.x, ddz = tg.z - b.z, l = Math.hypot(ddx, ddz), want = l > 0.35 ? Math.min(l * 3, 7.5) : 0;
        b.vx = l > 0.01 ? ddx / l * want : 0; b.vz = l > 0.01 ? ddz / l * want : 0;
        if (b.onGround && tg.y - b.y > 0.5 && l < 2.2) b.vy = 9.5; // hop up after you
        b.vy -= 25 * dt; Col.move(b, dt);
        if (l > 7 || b.y < WD.water - 3) { b.x = tg.x; b.y = tg.y; b.z = tg.z; b.vx = b.vy = b.vz = 0; } // lost you: catch up along your path
        R.root.position.set(b.x, b.y, b.z); if (want > 0.5) R.root.rotation.y = Math.atan2(ddx, ddz); speed = want / 7;
        // duck under low ceilings instead of poking through them
        const low = !Col.room(b.x, b.y + 0.05, b.z, 0.25, 1.25); R.root.scale.y += ((low ? 0.62 : 1) * (o.sy || (o.sy = R.root.scale.y)) - R.root.scale.y) * Math.min(1, dt * 12);
      } else if (dist < 5 && !o.n.still) { let d = Math.atan2(dx, dz) - R.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); R.root.rotation.y += d * Math.min(1, dt * 3); }
      Robot.tick(R, dt, { speed, wave: dist < 4 && !o.follow && Math.sin(T * 0.5 + R.phase) > 0.85 });
    }
    // carried things follow your hands
    if (p.carry) { const g = p.carry.g; g.position.set(p.x + Math.sin(p.yaw) * 0.42, p.y + (p.carry.heavy ? 1.25 : 0.95), p.z + Math.cos(p.yaw) * 0.42); g.rotation.y = p.yaw; }
    // what the Action button does here
    near = mode === 'play' ? nearAction() : null;
    const ab = $('actBtn'); if (near) { ab.textContent = near.label; ab.classList.remove('hidden'); } else ab.classList.add('hidden');
    if (actReq) { actReq = false; if (near && mode === 'play') near.run(); }
    $('rollBtn').textContent = p.rolling ? 'Stop' : p.onGround ? 'Roll' : 'Dive';
    $('boostBtn').classList.toggle('hidden', S.mk < 2); $('boostBtn').classList.toggle('used', p.boosted);
    const hb = $('hoverBox'); hb.classList.toggle('show', p.hover < hoverMax() - 0.01); $('hoverBar').style.width = (p.hover / hoverMax() * 100) + '%';
    // ambient sound
    if (WD.water != null) Sound.loop('sea', 0.18); if (world.wind) Sound.loop('wind', 0.2);
  }
  function nearAction() {
    const list = [], add = (d, label, run) => list.push({ d, label, run }), w = ws();
    for (const d of dyn.doors) { if (!d.pl || w.open[d.pl.id]) continue; const dd = Math.hypot(p.x - d.dq.x, p.z - d.dq.z); if (dd < 2.6 && Math.abs(p.y - d.dq.y) < 2) add(dd, `Open: ${d.pl.cost} fuel`, () => buyPlace(d.pl)); }
    for (const o of dyn.npcs) { if (o.hidden || !o.R.root.visible || o.follow) continue; const dd = Math.hypot(p.x - o.R.root.position.x, p.z - o.R.root.position.z); if (dd < 2.4 && Math.abs(p.y - o.R.root.position.y) < 1.8) { const lab = o.n.label ? o.n.label(api) : null; if (lab === false) continue; add(dd, lab || (o.n.shop ? shopName(o.n.shop) : 'Talk'), () => npcAction(o)); } }
    for (const a of dyn.actions) { if (a.when && !a.when(api)) continue; const dd = Math.hypot(p.x - a.x, p.z - a.z); if (dd < (a.r || 1.8) && Math.abs(p.y - a.y) < 2) add(dd - 0.3, typeof a.label === 'function' ? a.label(api) : a.label, () => a.run(api)); }
    for (const it of dyn.items) { if (it.held || p.carry || (it.when && !it.when(api))) continue; const dd = Math.hypot(p.x - it.g.position.x, p.z - it.g.position.z); if (dd < 1.6 && Math.abs(p.y - it.g.position.y) < 1.6) add(dd, 'Pick up ' + it.label, () => pickUp(it)); }
    if (p.carry && !p.carry.noDrop) add(9, 'Put down', () => dropCarry());
    list.sort((a, b) => a.d - b.d); return list[0] || null;
  }
  const shopName = s => ({ paint: 'Paint shop', scrap: 'Scrap shop', face: 'Face Machine' })[s] || 'Talk';
  function npcAction(o) { if (o.n.shop === 'paint') return openPaint(); if (o.n.shop === 'scrap') return openScrap(); if (o.n.shop === 'face') return openFaces(); if (o.n.talk) { const r = o.n.talk(api, o); if (r) say(o.n.name, r, o); return; } say(o.n.name, o.n.lines || ['Hello!'], o); }
  function pickUp(it) { if (p.rolling) standUp(); it.held = true; p.carry = it; Sound.play('pick', 0.7); if (it.onPick) it.onPick(api); }
  function dropCarry(silent) { const it = p.carry; if (!it) return; p.carry = null; it.held = false; const f = Col.floorAt(it.g.position.x, it.g.position.z, p.y + 1.5); it.g.position.y = f.h + (it.lift || 0); if (!silent) Sound.play('put', 0.6); if (it.onDrop) it.onDrop(api, it); }
  function buyPlace(pl) {
    const w = ws(); if (w.fuel < pl.cost) { toast(`You need ${pl.cost} fuel to open the ${pl.name}. You have ${w.fuel}.`); Sound.play('nope', 0.5); return; }
    w.fuel -= pl.cost; w.open[pl.id] = true; Sound.play('unlock', 0.9); Robot.show(me, 'happy', 1.5); toast(`The ${pl.name} is open!`); refresh(); Save.changed();
  }
  // grabbing a Fuel Core: it lifts over your head spinning, you cheer, then it drops into your chest with a puff of smoke
  let cut = null; const puffs = [];
  function gotCore(id) {
    if (cut) return;
    const w = ws(), c = dyn.cores[id]; w.cores[id] = true; Sound.play('core', 1); Robot.show(me, 'love', 3); Save.changed();
    if (p.carry) dropCarry(true); if (p.rolling) standUp();
    cut = { t: 0, id, c, x0: c.g.position.x, y0: c.g.position.y, z0: c.g.position.z }; mode = 'cut'; p.vx = p.vz = 0; p.cheerT = 2.4;
  }
  function cutTick(dt) {
    const c = cut, o = c.c.g; c.t += dt; jumpReq = rollReq = boostReq = actReq = false;
    const hx = p.x, hy = p.y + 2.7, hz = p.z, sm = k => k * k * (3 - 2 * k);
    if (c.t < 1) { const k = sm(c.t); o.position.set(c.x0 + (hx - c.x0) * k, c.y0 + (hy - c.y0) * k, c.z0 + (hz - c.z0) * k); o.scale.setScalar(1 + 0.4 * k); }
    else if (c.t < 1.7) o.position.set(hx, hy + Math.sin((c.t - 1) * 9) * 0.08, hz);
    else { const k = sm(Math.min(1, (c.t - 1.7) / 0.4)); o.position.set(hx, hy - 1.6 * k, hz); o.scale.setScalar(1.4 * (1 - k) + 0.15); }
    o.rotation.y += dt * (3 + c.t * 9); o.userData.ring.rotation.z += dt * 12;
    // the camera swings round to look at the robot's face
    let d = p.yaw - cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); cam.yaw += d * Math.min(1, dt * 2.5); cam.pitch += (0.12 - cam.pitch) * Math.min(1, dt * 2.5);
    if (c.t >= 2.1 && !c.done) { c.done = true; o.visible = false; o.scale.setScalar(1); puff(p.x, p.y + 1.1, p.z, 14); Sound.play('burst', 0.8); Robot.show(me, 'love', 2); }
    if (c.t >= 2.6) {
      cut = null; mode = 'play'; refresh();
      const w = ws(), n = Object.keys(w.cores).length, N = WD.places.length;
      popup('Fuel Core!', `${n} of ${N} Fuel Cores in ${world.name}. ${n >= N ? 'Take them all to the ship!' : 'Bring them to the ship at the pier.'}`, null);
    }
  }
  // soft grey puffs that swell, rise and fade
  const puffMat = new THREE.MeshLambertMaterial({ color: 0xe8e4dc, transparent: true, opacity: 0.85, depthWrite: false }), puffGeo = new THREE.IcosahedronGeometry(0.22, 1);
  function puff(x, y, z, n) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(puffGeo, puffMat.clone()); const a = Math.random() * PI * 2, s = 1.2 + Math.random() * 1.6; m.position.set(x, y, z); scene.add(m); puffs.push({ m, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 0.6 + Math.random() * 1.4, t: 0, life: 0.7 + Math.random() * 0.5 }); } }
  function stepPuffs(dt) { for (let i = puffs.length - 1; i >= 0; i--) { const q = puffs[i]; q.t += dt; const k = q.t / q.life; q.m.position.x += q.vx * dt; q.m.position.y += q.vy * dt; q.m.position.z += q.vz * dt; q.vx *= 0.92; q.vz *= 0.92; q.m.scale.setScalar(1 + k * 2.2); q.m.material.opacity = 0.85 * (1 - k); if (k >= 1) { scene.remove(q.m); q.m.material.dispose(); puffs.splice(i, 1); } } }
  // the ship: hand in cores, upgrade, fly on
  function buildShipActions() {
    const sh = WD.ship;
    dyn.actions.push({ x: sh.x, y: sh.y, z: sh.z, r: sh.r || 3, label: () => 'Ship computer', run: () => openShip() });
  }

  // ---------- markers over doors and people ----------
  function markers() {
    const w = ws(), v = new THREE.Vector3();
    for (const d of dyn.doors) {
      if (!d.label) continue; const show = Math.hypot(p.x - d.dq.x, p.z - d.dq.z) < 28;
      v.set(d.dq.x, d.dq.y + d.dq.h + 0.6, d.dq.z).project(camera);
      if (!show || v.z > 1) { d.label.style.display = 'none'; continue; }
      d.label.style.display = ''; d.label.style.left = ((v.x + 1) / 2 * innerWidth) + 'px'; d.label.style.top = ((1 - v.y) / 2 * innerHeight) + 'px';
      const txt = d.pl.name + (w.open[d.pl.id] ? (w.done[d.pl.id] ? '' : '') : `<small>${d.pl.cost} fuel</small>`); if (d.label._t !== txt) { d.label.innerHTML = txt; d.label._t = txt; }
    }
  }

  // ---------- UI ----------
  let toastT = 0;
  function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3500); }
  function hud() {
    if (!S || !WD) return; const w = ws();
    $('fuelShow').textContent = w.fuel; $('scrapShow').textContent = S.scrap;
    $('coreShow').textContent = `${Object.keys(w.cores).length} / ${WD.places.length}`;
    let inPlace = null; for (const pl of WD.places) if (pl.building && pl.building.inside(p.x, p.y + 0.5, p.z)) inPlace = pl;
    $('placeShow').textContent = inPlace ? inPlace.name : world.name;
    $('questShow').textContent = inPlace && w.open[inPlace.id] && !w.done[inPlace.id] && inPlace.quest ? inPlace.quest(api) : '';
    const mus = inPlace && inPlace.music ? inPlace.music : world.music; Sound.music(mus);
  }
  setInterval(() => { if (mode === 'play') hud(); }, 400);
  let talk = null;
  function say(name, lines, o) { talk = { name, lines: Array.isArray(lines) ? lines : [lines], i: 0, o }; mode = 'talk'; $('talk').classList.remove('hidden'); showLine(); }
  function showLine() { $('talkName').textContent = talk.name; const l = talk.lines[talk.i]; $('talkText').textContent = typeof l === 'string' ? l : l.text; Sound.play('talk', 0.45, 0.9 + Math.random() * 0.2); if (talk.o) Robot.show(talk.o.R, 'talk', 2.5); $('talkNext').textContent = talk.i < talk.lines.length - 1 ? 'Next' : 'OK'; }
  function talkNext() { if (!talk) return; const l = talk.lines[talk.i]; if (l && l.then) l.then(api); talk.i++; if (talk.i >= talk.lines.length) { const after = talk.after; talk = null; $('talk').classList.add('hidden'); if (mode === 'talk') mode = 'play'; if (after) after(); return; } showLine(); }
  $('talkNext').onclick = () => talkNext();
  function popup(title, text, pic) { $('popTitle').textContent = title; $('popText').textContent = text || ''; const pp = $('popPic'); pp.innerHTML = ''; if (pic) pp.appendChild(pic); $('pop').classList.remove('hidden'); if (mode === 'play') mode = 'pop'; }
  $('popOk').onclick = () => { $('pop').classList.add('hidden'); if (mode === 'pop') mode = 'play'; Sound.play('click', 0.4); };
  let panelT = 0;
  function openPanel(title, html) { $('panelTitle').textContent = title; $('panelBody').innerHTML = ''; if (typeof html === 'string') $('panelBody').innerHTML = html; else $('panelBody').appendChild(html); $('panel').classList.remove('hidden'); panelT = performance.now(); if (mode === 'play') mode = 'panel'; Sound.play('click', 0.4); }
  function closePanel() { $('panel').classList.add('hidden'); if (mode === 'panel') mode = 'play'; }
  $('panelClose').onclick = closePanel;
  // a tap that opened a panel must not also press what appears under the finger
  $('panel').addEventListener('click', e => { if (performance.now() - panelT < 500 && e.target.closest('#panelBody')) { e.stopPropagation(); e.preventDefault(); } }, true);
  function closeAll() { closePanel(); if (talk) { talk = null; $('talk').classList.add('hidden'); } if (mode !== 'menu') mode = 'play'; }
  function grid(items) { const g = document.createElement('div'); g.className = 'grid'; for (const it of items) { const b = document.createElement('button'); b.innerHTML = it.html; if (it.on) b.classList.add('on'); b.onclick = it.click; g.appendChild(b); } return g; }
  const PAINTS = [['Orange', '#e07a3a'], ['Red', '#c8423a'], ['Sky', '#4a8ad0'], ['Mint', '#4ab08a'], ['Lemon', '#e8c040'], ['Plum', '#8a5ac0'], ['Snow', '#e8e6e0'], ['Coal', '#3a3d42'], ['Pink', '#e07aa8'], ['Teal', '#2a9a9a']];
  function openPaint() {
    const items = PAINTS.map(([n, c]) => { const own = S.paints.includes(c); return { on: S.paint === c, html: `<i class="sw" style="background:${c}"></i><span>${n}</span><small>${own ? (S.paint === c ? 'Wearing' : 'Wear') : '25 fuel'}</small>`, click: () => { if (!own) { if (ws().fuel < 25) { toast('A new colour costs 25 fuel.'); Sound.play('nope', 0.4); return; } ws().fuel -= 25; S.paints.push(c); } S.paint = c; Robot.setPaint(me, c); Sound.play('spray', 0.8); Robot.show(me, 'happy', 1.2); Save.changed(); hud(); openPaint(); } }; });
    openPanel("Dabble's paint shop", grid(items));
  }
  function openFaces() {
    const w = ws(); const found = Object.keys(Robot.FACES).filter(f => !S.faces.includes(f) && Object.values(S.worlds).some(x => x.chips && x.chips[f]));
    if (found.length) { for (const f of found) S.faces.push(f); Sound.play('print', 0.9); toast(`Printed ${found.length} new face${found.length > 1 ? 's' : ''}!`); Save.changed(); }
    const items = S.faces.map(f => ({ on: S.face === f, html: '', click: () => { S.face = f; Robot.setFace(me, f); Robot.show(me, 'happy', 1); Sound.play('beep', 0.6); Save.changed(); openFaces(); }, f }));
    const g = grid(items); [...g.children].forEach((b, i) => { const c = Robot.facePic(items[i].f, 'happy', 0.6); b.appendChild(c); const s = document.createElement('span'); s.textContent = Robot.FACES[items[i].f][0]; b.appendChild(s); });
    const wrap = document.createElement('div'); const hint = document.createElement('p'); hint.className = 'hint'; hint.textContent = `Face chips are hidden round each world. You have ${S.faces.length} of ${Object.keys(Robot.FACES).length} faces.`; wrap.appendChild(hint); wrap.appendChild(g);
    openPanel('Face Machine', wrap);
  }
  const UPS = [{ id: 'wheel', name: 'Spin Wheel', cost: 6, text: 'Roll a lot faster, and roll right across water while you keep your speed up.' }, { id: 'sail', name: 'Glide Sail', cost: 10, text: 'Hold Jump while you fall to open a sail and glide down slowly.' }, { id: 'coil', name: 'Pull Coil', cost: 14, text: 'Fuel flies to you from more than twice as far away.' }];
  function openScrap() {
    const items = UPS.map(u => { const own = has(u.id); return { on: own, html: `<b>${u.name}</b><span>${u.text}</span><small>${own ? 'Fitted' : u.cost + ' scrap'}</small>`, click: () => { if (own) return; if (S.scrap < u.cost) { toast(`That needs ${u.cost} scrap. Find more hidden round the world.`); Sound.play('nope', 0.4); return; } S.scrap -= u.cost; S.ups.push(u.id); Sound.play('upgrade', 0.8); Robot.show(me, 'wow', 1.5); Save.changed(); hud(); openScrap(); } }; });
    const wrap = document.createElement('div'); const hint = document.createElement('p'); hint.className = 'hint'; hint.textContent = `You have ${S.scrap} scrap.`; wrap.appendChild(hint); wrap.appendChild(grid(items)); openPanel("Rusk's scrap shop", wrap);
  }
  function openShip() {
    const w = ws(), n = Object.keys(w.cores).length, N = WD.places.length, wrap = document.createElement('div');
    if (n > w.given) { w.given = n; Sound.play('lift', 0.7); Save.changed(); }
    const next = WORLDS[WORLDS.indexOf(S.world) + 1], nextName = next && Worlds[next] ? Worlds[next].name : null;
    const up = S.world === 'cove' ? 'Thruster Mk II: Rocket Boost (a huge blast straight up, once per jump) and a bigger thruster tank.' : 'Thruster Mk III: Jet Flight (hold Hover in the air and steer to fly).';
    let html = `<p>${n} of ${N} Fuel Cores loaded.</p>`;
    if (n < N) html += `<p class="hint">Do the jobs in every place in ${world.name} for the rest. Then: ${up}</p>`;
    const row = document.createElement('div'); row.className = 'row';
    if (n >= N) { html += `<p>The ship is full. ${S.mk < (S.world === 'cove' ? 2 : 3) ? up : 'Your thruster is upgraded.'}</p>`; const b = document.createElement('button'); b.className = 'pri'; b.textContent = S.mk < (S.world === 'cove' ? 2 : 3) ? 'Upgrade' + (nextName ? ' and fly to ' + nextName : '') : nextName ? 'Fly to ' + nextName : 'Done'; b.onclick = () => { const want = S.world === 'cove' ? 2 : 3; if (S.mk < want) { S.mk = want; Sound.play('upgrade', 0.9); } if (nextName) { if (!S.unlocked.includes(next)) S.unlocked.push(next); travel(next); } else closePanel(); Save.changed(); }; row.appendChild(b); }
    for (const wid of S.unlocked) if (wid !== S.world && Worlds[wid]) { const b = document.createElement('button'); b.textContent = 'Fly to ' + Worlds[wid].name; b.onclick = () => travel(wid); row.appendChild(b); }
    wrap.innerHTML = html; wrap.appendChild(row); openPanel('Your ship', wrap);
  }
  function travel(wid) { closePanel(); fade(() => { S.world = wid; Save.changed(); startWorld(); mode = 'play'; const w = ws(); if (world.intro && !w.fuel && !Object.keys(w.open).length && !w.got.replace(/0/g, '')) say('Captain Rivet', world.intro); }); Sound.play('liftoff', 0.8); }
  function fade(f) { const el = $('fade'); el.style.opacity = 1; setTimeout(() => { f(); setTimeout(() => el.style.opacity = 0, 200); }, 450); }
  $('setBtn').onclick = () => {
    const d = document.createElement('div'); d.className = 'set';
    d.innerHTML = `<label>Music</label><input type="range" id="mv" min="0" max="1" step="0.05" value="${Sound.vol.music}"><label>Sound effects</label><input type="range" id="sv" min="0" max="1" step="0.05" value="${Sound.vol.sfx}"><label>Graphics</label><div class="row" id="qrow">${['low', 'medium', 'high'].map(q => `<button data-q="${q}" class="${settings.q === q ? 'pri' : ''}">${q[0].toUpperCase() + q.slice(1)}</button>`).join('')}</div><p class="hint" id="qnote"></p><p class="hint">${Save.status}</p><div class="row"><button id="restart">Start the whole game again</button></div>`;
    openPanel('Settings', d);
    d.querySelector('#mv').oninput = e => Sound.set({ music: +e.target.value }); d.querySelector('#sv').oninput = e => Sound.set({ sfx: +e.target.value });
    d.querySelectorAll('#qrow button').forEach(b => b.onclick = () => { settings.q = b.dataset.q; saveSettings(); d.querySelectorAll('#qrow button').forEach(x => x.className = x === b ? 'pri' : ''); d.querySelector('#qnote').textContent = 'Close and open the game again to use it.'; });
    const rb = d.querySelector('#restart'); rb.onclick = () => { if (rb.dataset.sure) { Save.S = Save.fresh(); S = Save.S; Save.changed(); closePanel(); startWorld(); mode = 'play'; return; } rb.dataset.sure = '1'; rb.textContent = 'Tap again to start over'; };
  };
  const HOW = `<div class="how"><p><b>Move.</b> Stick on the left (or WASD). Drag on the right to look round.</p><p><b>Jump.</b> Jump (Space). Press it again in the air to fire your thruster for a double jump.</p><p><b>Hover.</b> Hold Hover (F) in the air to float until the thruster bar runs out.</p><p><b>Roll.</b> On the ground, Roll (C) tucks you up small and you glide along just over the ground on your thruster, low enough to fit under gaps. Steer with the stick. Hit something and you stop. Press it again, or Jump, to stop.</p><p><b>Dive.</b> In the air, Roll (C) dives you forward. You roll when you land.</p><p><b>Climb.</b> Jump at a wall and keep pushing into it to scramble up. Reach an edge and you grab it; press Jump to pull yourself up.</p><p><b>Fuel.</b> Get close and it flies to you. Spend it to open places: walk up to a locked door and press the Action button.</p><p><b>Places.</b> Walk in through the door. Each place has a job; do it and a Fuel Core appears. Bring every core to the ship.</p><p><b>Scrap and face chips.</b> Hidden round each world. Rusk trades scrap for upgrades. Print chips at the Face Machine.</p><p><b>Action (E).</b> Talk, open, pick up, put down, use.</p></div>`;
  $('howBtn').onclick = $('howBtn2').onclick = () => openPanel('How to play', HOW);
  const toHub = () => { try { parent.postMessage({ t: 'ultranautic', close: true }, location.origin); } catch (e) { } history.back(); };
  $('hubBtn').onclick = toHub; $('menuHub').onclick = toHub;
  $('playBtn').onclick = () => { Sound.start(); $('menu').classList.add('hidden'); $('hud').classList.remove('hidden'); mode = 'play'; if (!S.intro) { S.intro = true; Save.changed(); say('Captain Rivet', world.intro || ['Welcome!']); } };

  // ---------- start ----------
  (async () => {
    $('loadMsg').textContent = 'Loading your progress...';
    S = await Save.load();
    $('loadMsg').textContent = 'Building the world...';
    await new Promise(r => setTimeout(r, 30));
    if (!Worlds[S.world]) S.world = 'cove';
    startWorld();
    $('loading').classList.add('hidden');
    const w = ws(); $('progShow').textContent = Object.keys(w.cores).length || w.fuel ? `${world.name}: ${w.fuel} fuel, ${Object.keys(w.cores).length} of ${WD.places.length} Fuel Cores.` : '';
    if (params.has('go') || TEST) { $('menu').classList.add('hidden'); $('hud').classList.remove('hidden'); mode = 'play'; } else $('menu').classList.remove('hidden');
    requestAnimationFrame(frame);
  })();
  if (TEST) window.__t = { p, cam, keys, joy, get S() { return S; }, get WD() { return WD; }, dyn, area, ws, api, startWorld, refresh, set mode(v) { mode = v; }, get mode() { return mode; }, Col, nearAction, scene, camera, renderer, travel, get fps() { return fps; }, press: k => { if (k === 'jump') { jumpReq = true; jumpHeld = true; } if (k === 'roll') rollReq = true; if (k === 'act') actReq = true; if (k === 'boost') boostReq = true; }, release: k => { if (k === 'jump') jumpHeld = false; if (k === 'hover') hoverHeld = false; }, hold: k => { if (k === 'hover') hoverHeld = true; }, talkNext, closeAll };
})();
