// Thrustwalker: the game. You're a walking thruster robot with a display for a face. Pick up the fuel drops lying all
// over a world, spend them to open its places, finish each place's quest for a Fuel Core, and when every core of the
// world is in the ship, it upgrades you and flies you to the next world. Face chips are hidden around for new faces.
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
  const WORLDS = ['cove', 'frost'];

  // ---------- renderer ----------
  if (THREE.ColorManagement) THREE.ColorManagement.legacyMode = false; // colours are given in sRGB
  let settings = { q: isPhone ? 'medium' : 'high' }; try { Object.assign(settings, JSON.parse(localStorage.getItem('thrust.settings') || '{}')); } catch (e) { }
  const saveSettings = () => localStorage.setItem('thrust.settings', JSON.stringify(settings));
  const canvas = $('game'), renderer = new THREE.WebGLRenderer({ canvas, antialias: settings.q !== 'low', powerPreference: 'high-performance', preserveDrawingBuffer: TEST });
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.82;
  renderer.shadowMap.enabled = settings.q !== 'low'; renderer.shadowMap.type = isPhone && settings.q !== 'high' ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; if (window.HubPerf) HubPerf.wrap(renderer); // phones: cheaper shadow edges; nothing under a pixel drawn (hub/perf3d.js)
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, 1, 0.12, 2400);
  function resize() { const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, settings.q === 'high' ? 2 : settings.q === 'low' ? 1 : 1.5); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  resize(); addEventListener('resize', resize);
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.2); scene.add(sun, sun.target);
  sun.castShadow = settings.q !== 'low'; { const sm = settings.q === 'high' ? 2048 : 1024, e = settings.q === 'high' ? 34 : 24; sun.shadow.mapSize.set(sm, sm); Object.assign(sun.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: 1, far: 200 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; }
  const hemi = new THREE.HemisphereLight(0xbcd8f0, 0x8a7a5a, 0.9); scene.add(hemi);
  const headLight = new THREE.PointLight(0xc8f0ff, 0, 16, 1.6); scene.add(headLight);
  const glowT = Tex.glow('255,236,200');

  // ---------- state ----------
  let S = null, w = null, WD = null, W = null, zone = 'out', mode = 'menu', T = 0;
  const p = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, R: 0.4, H: 1.5, yaw: 0, onGround: false, jumps: 0, coyote: 0, hover: 0, dashT: 0, dashCd: 0, airDash: false, thrust: 0, safe: [0, 0, 0], carry: null, burst: 0, stepT: 0, landV: 0 };
  let me = null; // the robot
  const cam = { yaw: PI, pitch: 0.32, dist: 6.6, auto: 0 };
  const mk = () => S ? S.mk : 1;
  // movement upgrades Rusk trades you for scrap
  const UPS = [
    { id: 'wheel', name: 'Spin Wheel', cost: 6, text: 'Roll a lot faster, and roll right across water without sinking (keep up your speed).' },
    { id: 'sail', name: 'Glide Sail', cost: 10, text: 'Hold Jump while you fall to open a sail and glide down slowly.' },
    { id: 'coil', name: 'Pull Coil', cost: 14, text: 'Fuel flies to you from more than twice as far away.' }
  ];
  const has = id => !!(S && S.ups.includes(id));
  const hoverMax = () => mk() >= 3 ? 8 : mk() >= 2 ? 5 : 3, maxJumps = () => 2;
  const wst = () => S.worlds[w];
  function area(id) { const st = wst(); if (!st.areas[id]) st.areas[id] = { open: false, done: false, core: false, prog: {} }; return st.areas[id]; }
  const side = id => wst().side[id] || '';
  const coresHere = () => WD.AREAS.filter(a => area(a.id).core).length;

  // ---------- save ----------
  const Save = (() => {
    const KEY = 'thrust.save.v1';
    const fresh = () => ({ v: 1, t: 0, uid: '', world: 'cove', mk: 1, worlds: {}, faces: ['classic'], face: 'classic', chips: {}, paints: ['#e07a3a'], paint: '#e07a3a', intro: false, unlocked: ['cove'], scrap: 0, scrapGot: {}, ups: [] });
    function clean(o) {
      const s = fresh(); if (!o || typeof o !== 'object') return s;
      s.t = +o.t || 0; s.uid = typeof o.uid === 'string' ? o.uid : ''; if (WORLDS.includes(o.world)) s.world = o.world; s.mk = clamp(o.mk | 0, 1, 3);
      if (o.worlds && typeof o.worlds === 'object') for (const k of WORLDS) if (o.worlds[k]) { const x = o.worlds[k]; s.worlds[k] = { got: typeof x.got === 'string' ? x.got : '', crates: typeof x.crates === 'string' ? x.crates : '', fuel: Math.max(0, +x.fuel || 0), total: Math.max(0, +x.total || 0), areas: typeof x.areas === 'object' && x.areas ? x.areas : {}, side: typeof x.side === 'object' && x.side ? x.side : {}, upgraded: !!x.upgraded }; }
      if (Array.isArray(o.faces)) s.faces = [...new Set(['classic', ...o.faces.filter(f => Bot.FACES[f])])];
      if (Bot.FACES[o.face] && s.faces.includes(o.face)) s.face = o.face;
      if (o.chips && typeof o.chips === 'object') for (const k in o.chips) if (Bot.FACES[k]) s.chips[k] = true;
      if (Array.isArray(o.paints)) s.paints = [...new Set(['#e07a3a', ...o.paints.filter(c => /^#[0-9a-f]{6}$/i.test(c))])];
      if (s.paints.includes(o.paint)) s.paint = o.paint;
      if (Array.isArray(o.unlocked)) s.unlocked = [...new Set(['cove', ...o.unlocked.filter(x => WORLDS.includes(x))])];
      s.scrap = Math.max(0, o.scrap | 0);
      if (o.scrapGot && typeof o.scrapGot === 'object') for (const k in o.scrapGot) if (/^[a-z]+:\d+$/.test(k)) s.scrapGot[k] = true;
      if (Array.isArray(o.ups)) s.ups = [...new Set(o.ups.filter(u => UPS.some(x => x.id === u)))];
      s.intro = !!o.intro; return s;
    }
    let st = fresh(), timer = 0, status = '';
    function hubUser() { try { const A = window.parent !== window && window.parent.HubAccount; return A ? A.user() : Promise.resolve(null); } catch (e) { return Promise.resolve(null); } }
    async function call(what, body) {
      const u = await hubUser(); if (!u) throw new Error('signed out');
      const r = await fetch('../api/social/' + what, { method: 'POST', headers: { authorization: 'Bearer ' + await u.getIdToken(), 'content-type': 'application/json' }, body: JSON.stringify(body || {}), cache: 'no-store' });
      const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Server error'); return { j, uid: u.uid };
    }
    const local = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
    const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } };
    async function load() {
      st = clean(local());
      try {
        const { j, uid } = await call('thrust-get');
        let srv = null; try { srv = j.data ? clean(JSON.parse(j.data)) : null; } catch (e) { }
        if (srv && (srv.t > st.t || (st.uid && st.uid !== uid))) st = srv; else if (st.uid && st.uid !== uid) st = fresh();
        st.uid = uid; status = 'Saved to your account'; if (!srv || st.t > srv.t) push();
      } catch (e) { status = 'Saved on this device'; }
      keep(); return st;
    }
    function changed() { st.t = Date.now(); keep(); clearTimeout(timer); timer = setTimeout(push, 2500); }
    async function push() { clearTimeout(timer); timer = 0; try { await call('thrust-put', { data: JSON.stringify(st) }); status = 'Saved to your account'; } catch (e) { status = 'Saved on this device'; } }
    const flush = () => { if (timer) push(); };
    addEventListener('visibilitychange', () => { if (document.hidden) flush(); }); addEventListener('pagehide', flush);
    return { load, changed, push, fresh, get S() { return st; }, set S(v) { st = v; }, get status() { return status; } };
  })();
  // bitsets kept as base64 strings
  const bits = { get(str, i) { const b = bits.dec(str); return !!(b[i >> 3] & (1 << (i & 7))); }, dec(str) { try { const s = atob(str || ''); const a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; } catch (e) { return new Uint8Array(0); } }, enc(a) { let s = ''; for (const v of a) s += String.fromCharCode(v); return btoa(s); } };
  let gotB = null, crateB = null;
  const setBit = (arr, i) => { if ((i >> 3) >= arr.length) { const n = new Uint8Array((i >> 3) + 1); n.set(arr); arr = n; } arr[i >> 3] |= 1 << (i & 7); return arr; };
  const hasBit = (arr, i) => (i >> 3) < arr.length && !!(arr[i >> 3] & (1 << (i & 7)));

  // ---------- building a world ----------
  let dropMeshes = {}, dropLive = [], scrapObjs = [], chipObjs = [], itemObjs = [], coreObjs = {}, npcObjs = [], crateObjs = [], ringObjs = null, doorMarks = [], plantObjs = [], debris = [], puffs = [];
  function clearScene() {
    for (const c of [...scene.children]) if (c !== sun && c !== sun.target && c !== hemi && c !== headLight && c !== camera) { scene.remove(c); c.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    dropMeshes = {}; dropLive = []; scrapObjs = []; chipObjs = []; itemObjs = []; coreObjs = {}; npcObjs = []; crateObjs = []; ringObjs = null; doorMarks = []; plantObjs = []; debris = []; puffs = []; $('markers').innerHTML = '';
  }
  function buildWorld(id) {
    clearScene(); w = id; WD = Worlds[id];
    if (!S.worlds[w]) S.worlds[w] = { got: '', crates: '', fuel: 0, total: 0, areas: {}, side: {}, upgraded: false };
    W = Kit.begin(scene, settings.q); const info = WD.build(Kit, settings.q); WD.info = info;
    gotB = bits.dec(wst().got); crateB = bits.dec(wst().crates);
    // environment light for shiny metal: the world's own sky
    const zo = Kit.zones.out.o, skyMesh = Kit.zones.out.g.children.find(c => c.geometry && c.geometry.type === 'SphereGeometry' && c.material && c.material.side === THREE.BackSide);
    if (skyMesh) { const pm = new THREE.PMREMGenerator(renderer); const e = skyMesh.material.map.clone(); e.mapping = THREE.EquirectangularReflectionMapping; e.needsUpdate = true; scene.environment = pm.fromEquirectangular(e).texture; pm.dispose(); }
    // thousands of still boxes, posts and stones: merged per material and per patch of ground into a few dozen meshes
    // (hub/perf3d.js). Pieces the game moves or changes (everything listed in W) and what the world's animations move stay apart.
    if (window.HubPerf && HubPerf.bakeStill) Object.values(Kit.zones).forEach(z => HubPerf.bakeStill(z.g, W, () => Kit.tick(7.3, 0.4, z.id)));
    buildDoors();
    // the player's robot
    me = Bot.make({ paint: S.paint, trim: 0xf1ede2, face: S.face, head: 'thruster', legs: 0.5 }); scene.add(me.root); me.face = S.face;
    // the Glide Sail: two cloth wings on wooden spars folded flat on your back, spread out while you glide
    { const sail = new THREE.Group(); sail.position.set(0, 0.42, -0.3); me.torso.add(sail); sail.userData.w = [];
      for (const sd of [-1, 1]) { const w = new THREE.Group(); sail.add(w); const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.025, 0.55), Kit.mat('red')); cloth.position.x = sd * 0.52; w.add(cloth);
        const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.06, 6), Kit.mat('woodDark')); spar.rotation.z = PI / 2; spar.position.set(sd * 0.52, 0.02, 0.27); w.add(spar); sail.userData.w.push([w, sd]); }
      me.sail = sail; sail.visible = false; me.sailOpen = 0; }
    // fuel drops: one instanced mesh per zone
    const dg = Bot.lathe([[0, -0.26], [0.1, -0.22], [0.17, -0.12], [0.19, 0], [0.15, 0.1], [0.08, 0.2], [0.02, 0.3], [0, 0.32]], 14);
    const dm = new THREE.MeshStandardMaterial({ color: 0xff8410, emissive: 0xff4a00, emissiveIntensity: 0.45, roughness: 0.12, metalness: 0.0 });
    const byZone = {}; W.drops.forEach(d => (byZone[d.zone] = byZone[d.zone] || []).push(d));
    for (const z in byZone) { const list = byZone[z], im = new THREE.InstancedMesh(dg, dm, list.length); im.castShadow = false; im.frustumCulled = false; Kit.zones[z].g.add(im); dropMeshes[z] = { im, list }; }
    dropLive = W.drops.map(d => !hasBit(gotB, d.i));
    // scrap: a bent gear and a bolt, hidden at spots spread right round the world (picked from the fuel spots,
    // so every one can be reached), a dozen per world
    {
      const pool = W.drops.filter((d, i) => i % 3 === 0), picks = [], N = 12;
      if (pool.length) {
        picks.push(pool[Math.floor(pool.length * 0.37)]);
        const dist = d => Math.min(...picks.map(q => (q.zone === d.zone ? 0 : 400) + Math.hypot(q.x - d.x, q.y - d.y, q.z - d.z)));
        while (picks.length < Math.min(N, pool.length)) { let best = null, bd = -1; for (const d of pool) { if (picks.includes(d)) continue; const v = dist(d); if (v > bd) { bd = v; best = d; } } picks.push(best); }
      }
      const gearG = new THREE.CylinderGeometry(0.2, 0.2, 0.07, 14), toothG = new THREE.BoxGeometry(0.08, 0.07, 0.08), boltG = new THREE.CylinderGeometry(0.07, 0.07, 0.09, 6), shankG = new THREE.CylinderGeometry(0.035, 0.035, 0.28, 8);
      picks.forEach((d, k) => {
        const id = S.world + ':' + k, g = new THREE.Group(); g.position.set(d.x, d.y + 0.15, d.z); Kit.zones[d.zone].g.add(g);
        const gear = new THREE.Mesh(gearG, Kit.mat('steel')); gear.rotation.x = 1.2; g.add(gear);
        for (let t = 0; t < 10; t++) { const a = t / 10 * PI * 2, tt = new THREE.Mesh(toothG, Kit.mat('steel')); tt.position.set(Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22); tt.rotation.y = -a; gear.add(tt); }
        const bolt = new THREE.Mesh(boltG, Kit.mat('brass')); bolt.position.set(0.12, 0.2, 0.06); bolt.rotation.z = 0.5; g.add(bolt); const sh = new THREE.Mesh(shankG, Kit.mat('iron')); sh.position.y = -0.17; bolt.add(sh);
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xffe0a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 })); sp.scale.setScalar(1.1); g.add(sp);
        scrapObjs.push({ id, d, g, y: d.y + 0.15 }); g.visible = !S.scrapGot[id];
      });
    }
    // face chips: a small glowing card with a face on it
    for (const c of W.chips) {
      const g = new THREE.Group(); g.position.set(c.x, c.y, c.z); Kit.zones[c.zone].g.add(g);
      const t = new THREE.CanvasTexture(Bot.facePic(c.id, 'happy', 0.5)); t.encoding = THREE.sRGBEncoding;
      const card = new THREE.Mesh(Bot.rbox(0.62, 0.42, 0.06, 0.028, 2), [new THREE.MeshStandardMaterial({ color: 0x20262c, metalness: 0.6, roughness: 0.3 })]); g.add(card);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.33), new THREE.MeshBasicMaterial({ map: t })); face.position.z = 0.035; g.add(face); const back = face.clone(); back.rotation.y = PI; back.position.z = -0.035; g.add(back);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0x9ff0ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(1.6); g.add(sp);
      chipObjs.push({ c, g, got: !!S.chips[c.id] }); g.visible = !S.chips[c.id];
    }
    // crates
    for (const c of W.crates) { const gone = hasBit(crateB, c.i); crateObjs.push({ c, gone }); if (gone) { c.mesh.visible = false; c.mesh.userData.phys.on = false; } }
    // carryable things
    for (const it of W.items) { const o = itemMesh(it.kind); o.position.set(it.x, it.y, it.z); Kit.zones[it.zone].g.add(o); itemObjs.push({ it, o, gone: false }); }
    // Fuel Cores (one per place)
    for (const a of WD.AREAS) { const sp = W.spots[a.core]; if (!sp) continue; const o = coreMesh(); o.position.set(sp.x, sp.y, sp.z); Kit.zones[sp.zone].g.add(o); coreObjs[a.id] = { o, sp }; }
    // townsfolk
    for (const n of W.npcs) {
      const B = Bot.make(n.look || {}); const y = n.y != null ? n.y : Phys.heightAt(n.x, n.z, n.zone); B.root.position.set(n.x, y, n.z); B.root.rotation.y = n.yaw || 0; Kit.zones[n.zone].g.add(B.root);
      npcObjs.push({ n, B, yaw0: n.yaw || 0, y0: y, follow: false, saved: false, trailI: 0 });
    }
    // the greenhouse plants
    for (const pl of W.plants) { const o = plantMesh(); o.position.set(pl.x, pl.y, pl.z); Kit.zones[pl.zone].g.add(o); plantObjs.push({ pl, o, bloom: 0 }); }
    // the ship model on its spot
    if (W.spots.ship) { const s = shipMesh(); s.position.set(W.spots.ship.x, W.spots.ship.y - 0.4, W.spots.ship.z + 3); Kit.zones.out.g.add(s); W.shipObj = s; }
    if (WD.beam && W.beamInfo) WD.beam.update(W);
    refreshWorldState(); applyZone('out');
  }
  function refreshWorldState() {
    for (const o of chipObjs) o.g.visible = !S.chips[o.c.id];
    for (const a of WD.AREAS) { const st = area(a.id), co = coreObjs[a.id]; if (!co) continue; co.o.visible = !st.core && (st.done || (a.quest.type === 'reach' && st.open)); }
    for (const io of itemObjs) {
      const it = io.it, a = WD.AREAS.find(x => x.id === it.quest), pr = a ? area(a.id).prog : null;
      if (a && pr && (pr.items || []).includes(itemObjs.filter(x => x.it.quest === it.quest).indexOf(io))) io.gone = true;
      if (a && area(a.id).done) io.gone = true;
      if (it.quest && !a && side(it.quest) === 'done') io.gone = true;
      io.o.visible = !io.gone && p.carry !== io;
    }
    for (const po of plantObjs) { const a = WD.AREAS.find(x => x.zone === po.pl.zone); const pr = a ? area(a.id).prog : {}; po.bloom = (a && area(a.id).done) || (pr.watered || []).includes(po.pl.i) ? 1 : po.bloom ? po.bloom : 0; setPlant(po); }
    for (const no of npcObjs) if (no.n.lost) { const a = WD.AREAS.find(x => x.zone === no.n.zone), pr = a ? area(a.id).prog : {}; no.saved = (a && area(a.id).done) || (pr.saved || []).includes(no.n.id); if (no.saved) { no.B.root.visible = false; } }
    if (W.shipObj) W.shipObj.userData.setCores(coresHere(), wst().upgraded);
    Bot.setFuel(me, W.drops.length ? W.drops.filter((d, i) => !dropLive[i]).length / W.drops.length : 0);
    hud();
  }

  // ---------- models made here: items, cores, plants, the ship ----------
  function itemMesh(kind) {
    const g = new THREE.Group();
    if (kind === 'sack') { const m = new THREE.Mesh(Bot.lathe([[0, 0], [0.32, 0.02], [0.4, 0.25], [0.38, 0.55], [0.22, 0.72], [0.1, 0.78], [0.14, 0.86], [0, 0.88]], 16), Kit.mat('cloth')); m.scale.z = 0.75; m.castShadow = true; g.add(m); const s = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 6, 12), Kit.mat('rope')); s.position.y = 0.76; s.rotation.x = PI / 2; g.add(s); }
    else if (kind === 'ball') { const t = Tex.canvas(128), x = t.getContext('2d'); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#e8402e' : '#f4f0e4'; x.fillRect(i * 16, 0, 16, 128); } const tx = new THREE.CanvasTexture(t); tx.encoding = THREE.sRGBEncoding; const m = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 14), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.4 })); m.position.y = 0.32; m.castShadow = true; g.add(m); }
    else if (kind === 'can') { const m = new THREE.Mesh(Bot.lathe([[0, 0], [0.2, 0], [0.22, 0.05], [0.2, 0.4], [0.14, 0.44], [0, 0.45]], 18), Kit.mat('green')); m.castShadow = true; g.add(m); const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.5, 8), Kit.mat('green')); sp.position.set(0, 0.3, 0.26); sp.rotation.x = 1.0; g.add(sp); const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.03, 0.06, 10), Kit.mat('brass')); rose.position.set(0, 0.45, 0.47); rose.rotation.x = 1.0; g.add(rose); const h = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 6, 14, PI), Kit.mat('green')); h.position.set(0, 0.42, -0.05); h.rotation.y = PI / 2; g.add(h); }
    else if (kind === 'mushroom' || kind === 'carrot' || kind === 'pepper' || kind === 'berries' || kind === 'mitten') { const cols = { mushroom: 0xc8402e, carrot: 0xe8802a, pepper: 0xd8302a, berries: 0x5a3aa8, mitten: 0x3a7ad8 }; const m = new THREE.Mesh(kind === 'carrot' ? new THREE.ConeGeometry(0.12, 0.55, 10) : kind === 'mushroom' ? new THREE.SphereGeometry(0.24, 14, 8, 0, TAU, 0, PI / 2) : new THREE.IcosahedronGeometry(0.2, 1), new THREE.MeshStandardMaterial({ color: cols[kind], roughness: 0.6 })); m.position.y = kind === 'carrot' ? 0.3 : 0.25; if (kind === 'carrot') m.rotation.x = PI; m.castShadow = true; g.add(m); if (kind === 'mushroom') { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.25, 8), new THREE.MeshStandardMaterial({ color: 0xf0e8d8 })); st.position.y = 0.13; g.add(st); } }
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xfff0b0, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(1.6); sp.position.y = 0.4; g.add(sp); g.userData.glow = sp;
    return g;
  }
  function coreMesh() {
    const g = new THREE.Group(), steel = Kit.mat('steel');
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.9, 24), new THREE.MeshStandardMaterial({ color: 0xffc860, emissive: 0xff9a20, emissiveIntensity: 2.2, roughness: 0.1, transparent: true, opacity: 0.92 })); g.add(glass);
    for (const y of [-0.5, 0.5]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 24), steel); c.position.y = y; c.castShadow = true; g.add(c); }
    for (let k = 0; k < 4; k++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.06), steel); r.position.set(Math.cos(k * PI / 2) * 0.38, 0, Math.sin(k * PI / 2) * 0.38); g.add(r); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.035, 8, 40), new THREE.MeshBasicMaterial({ color: 0xffd080 })); ring.rotation.x = PI / 2; g.add(ring); g.userData.ring = ring;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xffb040, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(4); g.add(sp);
    const l = new THREE.PointLight(0xffa040, 2.4, 10, 2); g.add(l);
    return g;
  }
  function plantMesh() {
    const g = new THREE.Group(); const pot = new THREE.Mesh(Bot.lathe([[0, 0], [0.22, 0], [0.3, 0.38], [0.33, 0.42], [0, 0.42]], 16), Kit.mat('tiles')); pot.castShadow = true; g.add(pot);
    const stem = new THREE.Group(); stem.position.y = 0.4; g.add(stem); g.userData.stem = stem;
    const leafM = Kit.mat('broad');
    for (let k = 0; k < 5; k++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.5), leafM); l.geometry.translate(0, 0.25, 0); l.rotation.y = k * 1.26; l.rotation.x = 0.6; stem.add(l); }
    const flowers = new THREE.Group(); stem.add(flowers); g.userData.flowers = flowers;
    const cols = [0xff5a7a, 0xffb83a, 0xb070ff, 0xff7040, 0xf4f0ff];
    for (let k = 0; k < 4; k++) { const fl = new THREE.Group(); fl.position.set(Math.cos(k * 1.7) * 0.16, 0.45 + k * 0.08, Math.sin(k * 1.7) * 0.16); for (let j = 0; j < 6; j++) { const pt = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshStandardMaterial({ color: cols[k % cols.length], roughness: 0.6 })); pt.scale.set(1, 0.4, 1.6); pt.position.set(Math.cos(j) * 0.07, 0, Math.sin(j) * 0.07); pt.rotation.y = -j; fl.add(pt); } const c = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffe060 })); fl.add(c); flowers.add(fl); }
    return g;
  }
  function setPlant(po) { const b = po.bloom, st = po.o.userData.stem; st.rotation.x = (1 - b) * 0.9; st.scale.setScalar(0.7 + b * 0.5); po.o.userData.flowers.visible = b > 0.05; po.o.userData.flowers.scale.setScalar(Math.max(0.01, b)); st.children.forEach((l, i) => { if (l.isMesh) l.material = Kit.mat('broad'); }); }
  function shipMesh() {
    // your ship: a squat lander with four legs, a cockpit dome, two big thruster bells and four core sockets
    const g = new THREE.Group(), hullM = Bot.coat(0xd6dade, 1), trimM = Bot.coat(0xe07a3a, 0.8), dark = Kit.mat('iron'), m = Bot.mats();
    const hull = new THREE.Mesh(Bot.lathe([[0, -0.4], [2.6, -0.4], [3.4, 0.4], [3.6, 1.6], [3.2, 2.8], [2.2, 3.6], [0, 3.8]], 40), hullM); hull.position.y = 2.6; hull.castShadow = hull.receiveShadow = true; g.add(hull);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(3.62, 3.62, 0.5, 40), trimM); band.position.y = 4.2; band.castShadow = true; g.add(band);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.6, 28, 16, 0, TAU, 0, PI / 2), new THREE.MeshStandardMaterial({ color: 0x88c8e8, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.6 })); dome.position.y = 6.3; g.add(dome);
    for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + PI / 4, leg = new THREE.Group(); leg.position.set(Math.cos(a) * 3, 2.6, Math.sin(a) * 3); g.add(leg); const up = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 3.2, 10), dark); up.position.set(Math.cos(a) * 0.7, -1.2, Math.sin(a) * 0.7); up.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); up.castShadow = true; leg.add(up); const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 0.2, 16), dark); foot.position.set(Math.cos(a) * 1.4, -2.5, Math.sin(a) * 1.4); foot.castShadow = true; leg.add(foot); }
    const bells = [];
    for (const x of [-1.3, 1.3]) { const b = new THREE.Mesh(Bot.lathe([[0.4, 0], [0.32, -0.3], [0.5, -0.9], [0.9, -1.6], [0.95, -1.65]], 28), m.bell); b.position.set(x, 2.3, -2.4); b.rotation.x = -0.5; b.castShadow = true; g.add(b); bells.push(b); }
    const big = new THREE.Mesh(Bot.lathe([[0.6, 0], [0.5, -0.4], [0.8, -1.2], [1.4, -2.2], [1.5, -2.26]], 32), m.bell); big.position.set(0, 2.4, -2.8); big.rotation.x = -0.5; big.castShadow = true; big.visible = false; g.add(big);
    const sockets = [];
    for (let k = 0; k < 4; k++) { const a = PI * 0.75 + k * 0.17, s = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.9, 16), new THREE.MeshStandardMaterial({ color: 0x302820, emissive: 0x000000, roughness: 0.2 })); s.position.set(Math.cos(a) * 3.45, 4.2 - 1.1, Math.sin(a) * 3.45); g.add(s); const r = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 6, 16), dark); r.position.copy(s.position); r.position.y += 0.45; r.rotation.x = PI / 2; g.add(r); sockets.push(s); }
    const stairs = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.15, 3.6), dark); stairs.position.set(0, 1.4, 4); stairs.rotation.x = 0.45; stairs.castShadow = true; g.add(stairs);
    g.userData.setCores = (n, up) => { sockets.forEach((s, i) => { s.material.emissive.setHex(i < n ? 0xff9a20 : 0); s.material.emissiveIntensity = i < n ? 2 : 0; s.material.color.setHex(i < n ? 0xffc860 : 0x302820); }); big.visible = !!up; };
    Phys.addCyl({ x: 0, z: 0, r: 0.01, y0: 0, y1: 0, zone: 'none' });
    return g;
  }
  // put the ship's body into the collision once its spot is known
  function shipSolid() { const s = W.spots.ship; if (!s) return; Phys.addCyl({ x: s.x, z: s.z + 3, r: 3.6, y0: s.y - 0.4 + 2.2, y1: s.y - 0.4 + 6.4, zone: 'out' }); }

  // ---------- zones (outside / each place) ----------
  const fade = $('fade');
  function applyZone(id) {
    zone = id; refreshWorldState(); const Zo = Kit.zones[id]; for (const k in Kit.zones) Kit.zones[k].g.visible = k === id;
    const o = Zo.o || {};
    sun.intensity = o.sun != null ? o.sun : 2.2; sun.color.setHex(o.sunCol || 0xfff0dc); sun.visible = sun.intensity > 0.01;
    const hm = o.hemi || [0xbcd8f0, 0x8a7a5a, 0.9]; hemi.color.setHex(hm[0]); hemi.groundColor.setHex(hm[1]); hemi.intensity = hm[2];
    const f = o.fog || [0xbcd6e4, 120, 620]; scene.fog = new THREE.Fog(f[0], f[1], f[2]); scene.background = new THREE.Color(o.bg || f[0]);
    headLight.intensity = o.dark ? 2.2 : 0;
    me.root.parent !== scene && scene.add(me.root);
    Sound.music(o.music || 'cove'); Sound.loop('sea', 0); Sound.loop('wind', 0);
    hud();
  }
  function goZone(id, x, y, z, yaw) {
    if (mode === 'fading') return; mode = 'fading'; fade.style.opacity = 1; Sound.play('door', 0.8);
    setTimeout(() => {
      dropCarry(true); applyZone(id); p.x = x; p.z = z; p.y = y != null ? y : Phys.heightAt(x, z, id) + 0.05; p.vx = p.vy = p.vz = 0; p.yaw = yaw; cam.yaw = yaw + PI; p.safe = [p.x, p.y, p.z];
      for (const no of npcObjs) if (no.follow) { no.follow = false; no.B.root.position.set(no.n.x, no.y0, no.n.z); }
      trail.length = 0; mode = 'play'; setTimeout(() => fade.style.opacity = 0, 60);
    }, 450);
  }

  // ---------- input: joystick on the left, drag on the right to look; WASD + mouse on a PC ----------
  const keys = {}, joy = { x: 0, y: 0, id: null, cx: 0, cy: 0 }; let jumpHeld = false, hoverHeld = false, jumpReq = false, dashReq = false, diveReq = false, boostReq = false, drag = null, lastDrag = 0;
  const view = $('view');
  view.addEventListener('pointerdown', e => {
    Sound.start(); if (mode !== 'play') return;
    if (isPhone && e.pointerType === 'touch' && e.clientX < innerWidth * 0.42 && joy.id === null) { joy.id = e.pointerId; joy.cx = e.clientX; joy.cy = e.clientY; $('joy').style.left = (e.clientX - 60) + 'px'; $('joy').style.top = (e.clientY - 60) + 'px'; $('joy').classList.add('on'); view.setPointerCapture(e.pointerId); return; }
    if (!drag) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; view.setPointerCapture(e.pointerId); }
  });
  view.addEventListener('pointermove', e => {
    if (e.pointerId === joy.id) { let dx = e.clientX - joy.cx, dy = e.clientY - joy.cy; const l = Math.hypot(dx, dy); if (l > 50) { dx *= 50 / l; dy *= 50 / l; } joy.x = dx / 50; joy.y = dy / 50; $('joyKnob').style.transform = `translate(${dx}px,${dy}px)`; return; }
    if (drag && e.pointerId === drag.id) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; cam.yaw -= dx * 0.0065; cam.pitch = clamp(cam.pitch + dy * 0.005, -0.35, 1.25); lastDrag = T; }
  });
  const endPtr = e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; $('joyKnob').style.transform = ''; $('joy').classList.remove('on'); } if (drag && e.pointerId === drag.id) drag = null; };
  view.addEventListener('pointerup', endPtr); view.addEventListener('pointercancel', endPtr);
  view.addEventListener('wheel', e => { cam.dist = clamp(cam.dist + e.deltaY * 0.005, 3.5, 12); }, { passive: true });
  const jb = $('jumpBtn'); jb.addEventListener('pointerdown', e => { e.preventDefault(); Sound.start(); jumpReq = true; jumpHeld = true; jb.classList.add('held'); jb.setPointerCapture(e.pointerId); });
  const jUp = () => { jumpHeld = false; jb.classList.remove('held'); }; jb.addEventListener('pointerup', jUp); jb.addEventListener('pointercancel', jUp); jb.addEventListener('lostpointercapture', jUp);
  const hb = $('hoverBtn'); hb.addEventListener('pointerdown', e => { e.preventDefault(); Sound.start(); hoverHeld = true; hb.classList.add('held'); try { hb.setPointerCapture(e.pointerId); } catch (er) { } });
  const hUp = () => { hoverHeld = false; hb.classList.remove('held'); }; hb.addEventListener('pointerup', hUp); hb.addEventListener('pointercancel', hUp); hb.addEventListener('lostpointercapture', hUp);
  $('boostBtn').addEventListener('pointerdown', e => { e.preventDefault(); Sound.start(); boostReq = true; });
  $('diveBtn').addEventListener('pointerdown', e => { e.preventDefault(); Sound.start(); diveReq = true; });
  $('dashBtn').addEventListener('pointerdown', e => { e.preventDefault(); Sound.start(); dashReq = true; });
  $('actionBtn').addEventListener('pointerdown', e => { e.preventDefault(); Sound.start(); doAction(); });
  addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'INPUT') return; keys[e.code] = true;
    if (mode === 'talk' && (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter')) { nextLine(); e.preventDefault(); return; }
    if (mode !== 'play') return;
    if (e.code === 'Space' && !e.repeat) { jumpReq = true; jumpHeld = true; e.preventDefault(); }
    if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyQ') && !e.repeat) dashReq = true;
    if ((e.code === 'KeyC' || e.code === 'ControlLeft') && !e.repeat) diveReq = true;
    if (e.code === 'KeyR' && !e.repeat) boostReq = true;
    if (e.code === 'KeyE' && !e.repeat) doAction();
    if (e.code === 'KeyF') hoverHeld = true;
  });
  addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'Space') jumpHeld = false; if (e.code === 'KeyF') hoverHeld = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; jumpHeld = false; hoverHeld = false; });
  // mouse drag on a PC (the view takes it), right-drag too
  view.addEventListener('contextmenu', e => e.preventDefault());

  // ---------- the robot moving ----------
  const trail = []; // where you've walked, for followers
  let tAct = null, stepPhase = 0;
  // rolled up you are a ball 0.9 m tall, so you fit under low things; standing up needs room for the whole robot
  function startRoll(sp) { p.rolling = true; p.H = 0.9; p.rollA = p.rollA || 0; const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), now = Math.hypot(p.vx, p.vz); if (now < sp) { p.vx = fx * sp; p.vz = fz * sp; } Sound.play('dash', 0.35, 1.2); }
  function standUp(force) {
    if (!p.rolling) return true;
    if (!force) for (const y of [1.0, 1.25, 1.45]) for (const [ox, oz] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) if (Phys.solidAt(p.x + ox, p.y + y, p.z + oz, zone)) return false;
    p.rolling = false; p.H = 1.5; return true;
  }
  // does the robot's whole body fit standing at (x, top, z), and is the way straight up from y0 to y1 free of ceilings
  const room = (x, z, top) => { for (const h of [0.15, 0.75, 1.4]) if (Phys.solidAt(x, top + h, z, zone)) return false; return true; };
  const clearUp = (x, z, y0, y1) => { for (let y = y0; y <= y1 + 0.01; y += 0.25) for (const [ox, oz] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) if (Phys.solidAt(x + ox, y, z + oz, zone)) return false; return true; };
  function stepPlayer(dt) {
    let ix = 0, iz = 0;
    if (mode === 'play') { if (keys.KeyW || keys.ArrowUp) iz -= 1; if (keys.KeyS || keys.ArrowDown) iz += 1; if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1; ix += joy.x; iz += joy.y; }
    const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
    // camera-relative
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
    const dx = ix * cy + iz * sy, dz = -ix * sy + iz * cy; // pushing up walks away from the camera
    wishX = dx; wishZ = dz;
    const carrying = !!p.carry && p.carry.heavy, slip = p.slip || 0;
    // Jet Flight (Thruster Mk III): holding Hover in the air flies you fast wherever you steer
    p.flying = mk() >= 3 && hoverHeld && !p.onGround && p.hover > 0 && !carrying && !p.hang && !p.diving;
    const maxV = carrying ? 6 : p.flying ? 15 : p.rolling ? (has('wheel') ? 15.5 : 11.5) : p.gliding ? 9 : 7.6, acc = p.rolling ? (p.onGround ? (has('wheel') ? 22 : 16) : 10) : p.onGround ? (slip ? 9 : 46) : p.flying ? 26 : 20;
    const tvx = dx * maxV, tvz = dz * maxV;
    if (p.dashT > 0) { p.dashT -= dt; }
    else if (p.diving || p.hang) { if (p.diving === 'slide') { const f = Math.max(0, 1 - 2.6 * dt); p.vx *= f; p.vz *= f; } }
    else {
      const k = Math.min(1, acc * dt / Math.max(0.001, maxV));
      if (p.rolling && il <= 0.05) { const f = Math.max(0, 1 - (p.onGround ? 1.1 : 0.4) * dt); p.vx *= f; p.vz *= f; } // a rolling ball keeps going when you let go
      else if (il > 0.05 || p.onGround) { p.vx += (tvx - p.vx) * (il > 0.05 ? k : (slip ? 0.6 : 8) * dt); p.vz += (tvz - p.vz) * (il > 0.05 ? k : (slip ? 0.6 : 8) * dt); }
      else { const f = Math.max(0, 1 - 3 * dt); p.vx *= f; p.vz *= f; } // let go of the stick in the air and you stop drifting
    }
    if (il > 0.1 && p.dashT <= 0 && !p.diving && !p.hang) { const want = Math.atan2(dx, dz); let d = want - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); p.yaw += d * Math.min(1, dt * (p.rolling ? 5 : 12)); }
    // gravity, jumping, the head thruster
    const wasGround = p.onGround; p.coyote = p.onGround ? 0.12 : Math.max(0, p.coyote - dt);
    if (p.onGround) { p.jumps = 0; p.hover = hoverMax(); p.airDash = false; p.climbT = 0; p.boosted = false; }
    let thrust = 0;
    // hanging from a ledge: you stay there until you press Jump to pull yourself up; pulling away (or Dash or Dive) lets go
    p.hangCd = Math.max(0, (p.hangCd || 0) - dt);
    const pulling = !!p.pull;
    if (p.pull) {
      // pulling up: arms lift the body to the top, then a step forward onto it
      const q = p.pull; q.t += dt; const a = Math.min(1, q.t / 0.34), b = clamp((q.t - 0.34) / 0.2, 0, 1), sm = a * a * (3 - 2 * a);
      p.y = q.y0 + (q.top + 0.02 - q.y0) * sm; p.x = q.x0 + (q.tx - q.x0) * b; p.z = q.z0 + (q.tz - q.z0) * b;
      p.vx = p.vy = p.vz = 0; p.onGround = false; p.jumps = 1; jumpReq = dashReq = diveReq = boostReq = false;
      if (q.t >= 0.54) { p.pull = null; p.y = q.top + 0.02; Sound.play('land', 0.45); Bot.show(me, 'happy', 0.8); }
    } else if (p.hang) {
      const h = p.hang; p.x = h.x; p.z = h.z; p.y = h.top - 1.45; p.vx = p.vy = p.vz = 0; p.yaw = Math.atan2(-h.wx, -h.wz); p.onGround = false; p.jumps = 1;
      const push = il > 0.3 ? (dx * h.wx + dz * h.wz) / Math.max(il, 1e-3) : 0;
      if (jumpReq) { jumpReq = false; p.pull = { t: 0, x0: p.x, z0: p.z, y0: p.y, top: h.top, tx: h.x - h.wx * 0.75, tz: h.z - h.wz * 0.75 }; p.hang = null; p.hangCd = 0.6; Sound.play('step', 0.6, 0.9); }
      else if (push > 0.5 || dashReq || diveReq) { p.hang = null; p.hangCd = 0.45; dashReq = diveReq = false; p.vx = h.wx * 2; p.vz = h.wz * 2; }
    } else if (!p.onGround && p.wall && p.vy < 1.5 && !p.diving && !p.rolling && p.hangCd <= 0 && !(p.carry && p.carry.heavy)) {
      const mx = p.x - p.wall[0] * 0.7, mz = p.z - p.wall[1] * 0.7, top = Phys.heightAt(mx, mz, zone, p.y + 1.9);
      if (top > p.y + 1.15 && room(p.x - p.wall[0] * 0.75, p.z - p.wall[1] * 0.75, top) && clearUp(p.x, p.z, p.y + p.H, top + p.H)) { p.hang = { x: p.x, z: p.z, top, wx: p.wall[0], wz: p.wall[1] }; p.climbT = 0; Sound.play('step', 0.6, 0.8); }
    }
    // Roll: on the ground the Dive button curls you into a ball that rolls fast (press it again, or Jump, to stand up)
    if (diveReq && p.onGround && !p.diving && !p.hang && !(p.carry && p.carry.heavy)) {
      diveReq = false;
      if (!p.rolling) { startRoll(Math.max(9, Math.hypot(p.vx, p.vz))); }
      else standUp();
    }
    // Dive: in the air, throw yourself forward, flat out like a superhero; you roll when you land
    if (diveReq) {
      diveReq = false; if (p.rolling) standUp(true);
      if (!p.diving && !p.hang && !(p.carry && p.carry.heavy)) { const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw); p.vx = fx * 15.5; p.vz = fz * 15.5; p.vy = p.onGround ? 6.5 : Math.max(p.vy, 4); p.onGround = false; p.diving = 'air'; p.dashT = 0; p.burst = Math.max(p.burst || 0, 0.25); Sound.play('dash', 0.8, 0.9); puff(4); Bot.show(me, 'wow', 0.8); }
    }
    // Rocket Boost (Thruster Mk II): one huge blast straight up, once per jump
    if (boostReq) {
      boostReq = false;
      if (mk() >= 2 && !p.boosted && !(p.carry && p.carry.heavy)) { p.hang = null; p.diving = null; p.vy = 21; p.onGround = false; p.boosted = true; p.jumps = Math.max(p.jumps, 1); p.burst = 0.9; Sound.play('liftoff', 0.8); puff(10, true); Bot.show(me, 'wow', 1.2); }
      else if (mk() >= 2) Sound.play('nope', 0.4);
    }
    if (jumpReq && p.diving) { p.diving = null; } // Jump cancels a dive (and still jumps if you have one left)
    if (jumpReq && p.rolling && !standUp()) jumpReq = false; // no room to stand up: you stay rolled up
    if (jumpReq) {
      jumpReq = false;
      if (p.onGround || p.coyote > 0) { p.vy = 9.6; p.onGround = false; p.coyote = 0; p.jumps = 1; Sound.play('jump', 0.6, 0.95 + Math.random() * 0.1); Bot.show(me, 'happy', 0.5); }
      else if (p.jumps < maxJumps() && !(p.carry && p.carry.heavy)) { p.vy = 14; p.vx *= 0.45; p.vz *= 0.45; p.jumps = Math.max(2, p.jumps + 1); p.burst = 0.5; Sound.play('burst', 0.9, 0.95 + Math.random() * 0.1); puff(6); Bot.show(me, 'focus', 0.6); }
    }
    // the Hover button: hold it in the air to float on the head thruster until the thruster bar runs out
    if (!p.onGround && hoverHeld && p.vy < 0.5 && p.hover > 0 && !(p.carry && p.carry.heavy)) { p.vy = Math.max(p.vy, 0); p.hover -= dt; thrust = 0.75; p.hovering = true; } else p.hovering = false;
    // Glide Sail: hold Jump while falling and the sail opens
    p.gliding = has('sail') && jumpHeld && !p.onGround && p.vy < -1 && !p.hovering && !p.flying && !p.diving && !p.hang && !p.pull && !p.rolling && !p.wall && !(p.carry && p.carry.heavy);
    // walls: push into one in the air to scramble up it for a moment, then you slide back down it
    const intoWall = !p.hang && !p.pull && !p.diving && !p.rolling && !p.onGround && p.wall && il > 0.3 && (dx * p.wall[0] + dz * p.wall[1]) / Math.max(il, 1e-3) < -0.5 && !(p.carry && p.carry.heavy);
    if (intoWall && !p.hovering && !p.hang && !p.pull) {
      p.climbT = (p.climbT || 0) + dt;
      p.yaw = Math.atan2(-p.wall[0], -p.wall[1]);
      // near the top: pull yourself up onto it
      { const mx = p.x - p.wall[0] * 0.7, mz = p.z - p.wall[1] * 0.7, top = Phys.heightAt(mx, mz, zone, p.y + 2.3);
        if (top > p.y + 0.25 && top < p.y + 2.3 && room(p.x - p.wall[0] * 0.75, p.z - p.wall[1] * 0.75, top) && clearUp(p.x, p.z, p.y + p.H, top + p.H)) {
          if (top > p.y + 0.9) { p.hang = { x: p.x, z: p.z, top, wx: p.wall[0], wz: p.wall[1] }; p.climbT = 0; p.climbing = false; Sound.play('step', 0.6, 0.8); }
          else { p.pull = { t: 0.2, x0: p.x, z0: p.z, y0: p.y, top, tx: mx, tz: mz }; p.climbT = 0; }
        } }
      if (p.climbT < 1.1) { p.vy = 6.8; p.wallSlide = false; p.climbing = true; p.climbStep = (p.climbStep || 0) + dt * 5.5; if (p.climbStep > 1) { p.climbStep = 0; Sound.play('step', 0.45, 1.1 + Math.random() * 0.2); } }
      else { p.vy = clamp(p.vy, -2.2, 0); p.wallSlide = true; p.climbing = false; }
    } else { p.wallSlide = false; p.climbing = false; }
    if (dashReq) {
      dashReq = false;
      if (p.dashCd <= 0 && !p.diving && !p.hang && !(p.carry && p.carry.heavy) && (p.onGround || !p.airDash)) { const sp = mk() >= 2 ? 20 : 17; p.vx = Math.sin(p.yaw) * sp; p.vz = Math.cos(p.yaw) * sp; p.dashT = mk() >= 2 ? 0.3 : 0.22; p.dashCd = 0.55; if (!p.onGround) { p.airDash = true; p.vy = Math.max(p.vy, 1.5); } p.burst = Math.max(p.burst, 0.3); Sound.play('dash', 0.8); puff(4); Bot.show(me, 'focus', 0.5); }
    }
    p.dashCd -= dt; if (p.burst > 0) { p.burst -= dt; thrust = Math.max(thrust, 1); }
    if (p.dashT > 0) thrust = Math.max(thrust, 0.9);
    p.thrust += (thrust - p.thrust) * Math.min(1, dt * 14);
    if (p.hang || p.pull || p.hovering) { if (p.hang || p.pull) p.vy = 0; else p.vy = Math.max(0, p.vy - 25 * dt); } else if (!p.onGround || p.vy > 0) p.vy -= (p.dashT > 0 ? 8 : p.wallSlide ? 6 : 25) * dt; else p.vy = -2;
    p.vy = Math.max(p.vy, p.gliding ? -2.4 : -30);
    // warm updrafts (the Windshaft's vents)
    for (const f of W.fans) if (f.zone === zone && (p.x - f.x) ** 2 + (p.z - f.z) ** 2 < f.r * f.r && p.y > f.y0 - 0.5 && p.y < f.y1) { p.vy = Math.min(p.vy + 46 * dt, 8.5); p.hover = Math.max(p.hover, hoverMax() * 0.5); thrust = Math.max(thrust, 0.2); }
    const prevVy = p.vy;
    p.groundSlip = WD.groundSlip || null;
    if (!pulling) Phys.step(p, dt, zone);
    // steep ground: slide back down
    if (zone === 'out' && p.ground === 'terrain') { const e = 0.3, gx = (W.ground(p.x + e, p.z) - W.ground(p.x - e, p.z)) / (2 * e), gz = (W.ground(p.x, p.z + e) - W.ground(p.x, p.z - e)) / (2 * e), sl = Math.hypot(gx, gz); if (sl > 1.05) { p.vx -= gx / sl * 30 * dt; p.vz -= gz / sl * 30 * dt; p.coyote = 0; if (sl > 1.3) p.onGround = false; } }
    // Spin Wheel: roll fast enough and you skim across the sea
    p.skim = false;
    if (has('wheel') && p.rolling && zone === 'out' && W.water != null && W.ground(p.x, p.z) < W.water && p.y < W.water + 0.05 && p.y > W.water - 1 && Math.hypot(p.vx, p.vz) > 6) { p.y = W.water; if (p.vy < 0) p.vy = 0; p.onGround = true; p.skim = true; if (Math.random() < dt * 8) puff(1, true); }
    if (p.diving === 'air' && p.wall) { p.diving = null; p.vx *= 0.2; p.vz *= 0.2; Sound.play('land', 0.5); Bot.show(me, 'dizzy', 1); }
    if (p.diving === 'air' && p.onGround) { p.diving = null; Sound.play('land', 0.6); puff(5, true); if (!(p.carry && p.carry.heavy)) startRoll(Math.max(10, Math.hypot(p.vx, p.vz))); }
    else if (p.diving === 'slide') { p.slideT -= dt; if (p.slideT <= 0 || !p.onGround) p.diving = null; }
    if (p.onGround && !wasGround) { if (prevVy < -6) { Sound.play('land', clamp(-prevVy / 18, 0.25, 0.9)); puff(3, true); } }
    // footsteps
    const hs = Math.hypot(p.vx, p.vz);
    if (p.onGround && hs > 1 && !p.rolling) { stepPhase += dt * hs * 0.55; if (stepPhase > 1) { stepPhase = 0; Sound.play('step', 0.35, 0.9 + Math.random() * 0.2); } }
    // hover sound + flame
    Sound.loop('hover', p.thrust > 0.05 ? 0.3 + p.thrust * 0.5 : 0, 0.9 + p.thrust * 0.3);
    // safe spot for respawns
    if (p.onGround && p.ground && (p.ground === 'terrain' ? W.ground(p.x, p.z) > (W.water || 0) + 0.2 : !p.ground.move)) { p.safeT = (p.safeT || 0) + dt; if (p.safeT > 0.5) { p.safe = [p.x, p.y, p.z]; p.safeT = 0; } }
    // into the water / off the bottom
    const floor = zone === 'out' ? (W.water != null ? W.water - 1.3 : -50) : (Kit.zones[zone].o.floor != null ? Kit.zones[zone].o.floor : -20);
    if (p.y < floor) { if (zone === 'out' && W.water != null) Sound.play('splash', 0.8); else Sound.play('land', 0.5); Bot.show(me, 'dizzy', 1.4); toast(zone === 'out' && W.water != null ? 'Splash! Your thruster sputtered. Back to dry land.' : 'Back you go.'); p.x = p.safe[0]; p.y = p.safe[1] + 0.2; p.z = p.safe[2]; p.vx = p.vy = p.vz = 0; dropCarry(false, true); }
    // crates break when you dash into them
    if (p.dashT > 0 || (p.bumped && p.bumped.crate)) for (const co of crateObjs) { if (co.gone || co.c.zone !== zone) continue; const d = Math.hypot(co.c.x - p.x, co.c.z - p.z), dy = co.c.y - (p.y + 0.6); if (d < 1.4 && Math.abs(dy) < 1.4 && p.dashT > 0) breakCrate(co); }
    // trail for followers
    const last = trail[trail.length - 1]; if (!last || Math.hypot(last[0] - p.x, last[2] - p.z) + Math.abs(last[1] - p.y) > 0.45) { trail.push([p.x, p.y, p.z]); if (trail.length > 400) trail.shift(); }
    // place the robot
    me.root.position.set(p.x, p.y, p.z); me.root.rotation.y = p.yaw;
    Bot.tick(me, dt, { speed: clamp(hs / 7.6, 0, 1), air: !p.onGround, vy: p.vy, hover: thrust > 0.5 && p.dashT <= 0 && p.burst <= 0, climb: p.wallSlide ? 'slide' : p.climbing || p.pull ? 'up' : null, hang: !!p.hang && !p.pull, roll: p.rolling ? Math.hypot(p.vx, p.vz) : 0, rolled: !!p.rolling, cheer: !!cut && cut.t < 2.3, dive: p.diving || null, fly: p.flying && hs > 3, dash: p.dashT > 0, carry: !!p.carry, thrust: p.thrust, face: mode === 'talk' ? 'talk' : !p.onGround && p.vy < -14 ? 'wow' : null }, T);
    headLight.position.set(p.x + Math.sin(p.yaw) * 0.8, p.y + 1.8, p.z + Math.cos(p.yaw) * 0.8);
    if (p.carry) { const c = p.carry.o; c.position.set(p.x + Math.sin(p.yaw) * 0.5, p.y + 0.62, p.z + Math.cos(p.yaw) * 0.5); c.rotation.y = p.yaw; }
  }
  // thruster smoke puffs
  const puffMat = new THREE.SpriteMaterial({ map: glowT, color: 0xdcd6cc, transparent: true, opacity: 0.5, depthWrite: false });
  function puff(n, ground = false) {
    for (let k = 0; k < n; k++) {
      const s = new THREE.Sprite(puffMat.clone()); const nx = me.nozzle ? new THREE.Vector3().setFromMatrixPosition(me.nozzle.matrixWorld) : V(p.x, p.y + 1.7, p.z);
      s.position.copy(ground ? V(p.x, p.y + 0.1, p.z) : nx); s.scale.setScalar(0.4); scene.add(s);
      puffs.push({ s, v: V((Math.random() - 0.5) * 2, ground ? 0.6 : -2 - Math.random() * 2, (Math.random() - 0.5) * 2), life: 0.8 });
    }
  }
  function stepPuffs(dt) { for (let i = puffs.length - 1; i >= 0; i--) { const q = puffs[i]; q.life -= dt; q.s.position.addScaledVector(q.v, dt); q.v.multiplyScalar(1 - dt * 2); q.s.scale.setScalar(0.4 + (0.8 - q.life) * 2.2); q.s.material.opacity = Math.max(0, q.life * 0.6); if (q.life <= 0) { scene.remove(q.s); q.s.material.dispose(); puffs.splice(i, 1); } } if (p.thrust > 0.3 && Math.random() < p.thrust * 0.5) puff(1); }
  function breakCrate(co) {
    co.gone = true; co.c.mesh.visible = false; co.c.mesh.userData.phys.on = false; crateB = setBit(crateB, co.c.i); wst().crates = bits.enc(crateB);
    addFuel(co.c.worth); Sound.play('crate', 0.9, 0.9 + Math.random() * 0.2);
    for (let k = 0; k < 8; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5 + Math.random() * 0.4, 0.12, 0.2), Kit.mat('crate')); m.position.set(co.c.x, co.c.y, co.c.z); m.castShadow = true; scene.add(m); debris.push({ m, v: V((Math.random() - 0.5) * 8, 4 + Math.random() * 5, (Math.random() - 0.5) * 8), r: V(Math.random() * 9, Math.random() * 9, 0), life: 1.6 }); }
    Save.changed();
  }
  function stepDebris(dt) { for (let i = debris.length - 1; i >= 0; i--) { const d = debris[i]; d.life -= dt; d.v.y -= 22 * dt; d.m.position.addScaledVector(d.v, dt); d.m.rotation.x += d.r.x * dt; d.m.rotation.y += d.r.y * dt; if (d.life < 0.4) d.m.scale.setScalar(Math.max(0.01, d.life / 0.4)); if (d.life <= 0) { scene.remove(d.m); debris.splice(i, 1); } } }

  // ---------- picking things up ----------
  function addFuel(n) { const st = wst(); st.fuel += n; st.total += n; hudFuel(true); }
  function stepPickups(dt) {
    const cx = p.x, cy = p.y + 0.75, cz = p.z;
    const dmz = dropMeshes[zone];
    if (dmz) {
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = V(1, 1, 1), pos = V(), e = new THREE.Euler();
      dmz.list.forEach((d, k) => {
        if (dropLive[d.i]) { const dd = (d.x - cx) ** 2 + (d.y - cy) ** 2 + (d.z - cz) ** 2; if (dd < (has('coil') ? 50 : 10)) d.pull = true; if (d.pull) { const l = Math.sqrt(dd) || 1, st = Math.min(l, dt * (10 + 30 / (l + 0.5))); d.x += (cx - d.x) / l * st; d.y += (cy - d.y) / l * st; d.z += (cz - d.z) / l * st; } }
        if (dropLive[d.i] && (d.x - cx) ** 2 + (d.y - cy) ** 2 + (d.z - cz) ** 2 < 1.45) { dropLive[d.i] = false; gotB = setBit(gotB, d.i); addFuel(1); Sound.play('drop', 0.42, 0.95 + Math.random() * 0.15); pickT = 0.6; }
        const live = dropLive[d.i]; e.set(0, T * 2.2 + d.i, 0); q.setFromEuler(e); pos.set(d.x, d.y + (d.pull ? 0 : Math.sin(T * 2.6 + d.i * 0.7) * 0.12), d.z); sc.setScalar(live ? 1 : 0); m4.compose(pos, q, sc); dmz.im.setMatrixAt(k, m4);
      });
      dmz.im.instanceMatrix.needsUpdate = true;
    }
    if (pickT > 0) { pickT -= dt; if (pickT <= 0) { wst().got = bits.enc(gotB); Bot.setFuel(me, W.drops.filter((d, i) => !dropLive[i]).length / W.drops.length); Save.changed(); } }
    // chips
    for (const o of scrapObjs) { if (o.d.zone !== zone || S.scrapGot[o.id]) continue; o.g.rotation.y = T * 1.3; o.g.position.y = o.y + Math.sin(T * 2.2 + o.d.x) * 0.1; if ((o.d.x - cx) ** 2 + (o.y - cy) ** 2 + (o.d.z - cz) ** 2 < 1.6) gotScrap(o); }
    for (const o of chipObjs) { if (o.c.zone !== zone || S.chips[o.c.id]) continue; o.g.rotation.y = T * 1.6; o.g.position.y = o.c.y + Math.sin(T * 2) * 0.12; if ((o.c.x - cx) ** 2 + (o.c.y - cy) ** 2 + (o.c.z - cz) ** 2 < 2) gotChip(o.c.id); }
    // cores
    for (const a of WD.AREAS) { const co = coreObjs[a.id]; if (!co || cut || !co.o.visible || co.sp.zone !== zone) continue; co.o.rotation.y = T; co.o.userData.ring.rotation.z = T * 2; co.o.position.y = co.sp.y + Math.sin(T * 2) * 0.15; if ((co.sp.x - cx) ** 2 + (co.sp.y - cy) ** 2 + (co.sp.z - cz) ** 2 < 2.4) gotCore(a); }
    // bag items (touch to collect)
    for (const io of itemObjs) { if (io.gone || io.it.zone !== zone) continue; io.o.userData.glow.material.opacity = 0.3 + Math.sin(T * 3) * 0.15; if (io.it.bag && (io.it.x - cx) ** 2 + (io.it.y + 0.3 - cy) ** 2 + (io.it.z - cz) ** 2 < 2.2) { io.gone = true; io.o.visible = false; const a = WD.AREAS.find(x => x.id === io.it.quest); if (a) { const pr = area(a.id).prog; pr.bag = (pr.bag || 0) + 1; pr.items = pr.items || []; pr.items.push(itemObjs.filter(x => x.it.quest === io.it.quest).indexOf(io)); } Sound.play('pick', 0.8); toast(`${io.it.label || 'Got it'}! (${area(a.id).prog.bag} of ${a.quest.count})`); Save.changed(); hud(); } }
  }
  let pickT = 0;
  function gotScrap(o) {
    S.scrapGot[o.id] = true; S.scrap++; o.g.visible = false; Sound.play('gear', 0.8, 1.3); Bot.show(me, 'happy', 1);
    const left = scrapObjs.filter(x => !S.scrapGot[x.id]).length;
    toast(`Scrap: ${S.scrap}. ${left ? left + ' more hidden in this world.' : 'That was the last one here!'} Rusk in town trades it for upgrades.`); Save.changed();
  }
  function gotChip(id) { S.chips[id] = true; Sound.play('chip', 0.9); Bot.show(me, 'love', 2); popup('Face chip found!', `${Bot.FACES[id][0]}. Print it at the Face Machine to wear it.`, Bot.facePic(id, 'happy', 1)); refreshWorldState(); Save.changed(); }
  // grabbing a Fuel Core: it lifts over your head spinning, you cheer, then it drops into your chest with a burst of smoke
  let cut = null;
  function gotCore(a) {
    if (cut) return;
    const st = area(a.id); st.core = true; Sound.play('core', 1); Bot.show(me, 'love', 3); Save.changed();
    const co = coreObjs[a.id]; cut = { t: 0, a, o: co.o, x0: co.o.position.x, y0: co.o.position.y, z0: co.o.position.z, yaw0: cam.yaw };
    mode = 'cut'; if (p.carry) dropCarry(true);
  }
  function stepCut(dt) {
    if (!cut) return;
    const c = cut, o = c.o; c.t += dt; jumpReq = dashReq = diveReq = boostReq = false;
    const hx = p.x, hy = p.y + 2.7, hz = p.z, sm = k => k * k * (3 - 2 * k);
    if (c.t < 1) { const k = sm(c.t); o.position.set(c.x0 + (hx - c.x0) * k, c.y0 + (hy - c.y0) * k, c.z0 + (hz - c.z0) * k); o.scale.setScalar(1 + 0.4 * k); }
    else if (c.t < 1.7) { o.position.set(hx, hy + Math.sin((c.t - 1) * 9) * 0.08, hz); }
    else { const k = sm(Math.min(1, (c.t - 1.7) / 0.4)); o.position.set(hx, hy - 1.6 * k, hz); o.scale.setScalar(1.4 * (1 - k) + 0.15); }
    o.rotation.y += dt * (3 + c.t * 9); if (o.userData.ring) o.userData.ring.rotation.z += dt * 12;
    // the camera swings round to look at the robot's face
    let d = p.yaw - cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); cam.yaw += d * Math.min(1, dt * 2.5); cam.pitch += (0.12 - cam.pitch) * Math.min(1, dt * 2.5);
    if (c.t >= 2.1 && !c.done) { c.done = true; o.visible = false; o.scale.setScalar(1); puff(14, true); Sound.play('burst', 0.8); Bot.show(me, 'love', 2); }
    if (c.t >= 2.6) {
      cut = null; mode = 'play'; refreshWorldState();
      const n = coresHere(); popup('Fuel Core!', n >= WD.AREAS.length ? `That's all ${n}! Take them to the ship and upgrade.` : `${n} of ${WD.AREAS.length} cores for the ship.`);
    }
  }

  // ---------- doing things: talk, open, go in, pick up, put down, water, follow ----------
  function nearAction() {
    if (mode !== 'play') return null; const cx = p.x, cz = p.z, best = []; const add = (d, label, f) => best.push({ d, label, f });
    for (const no of npcObjs) { if (no.n.zone !== zone || no.saved || no.follow) continue; const d = Math.hypot(no.B.root.position.x - cx, no.B.root.position.z - cz); if (d < 2.6 && Math.abs(no.B.root.position.y - p.y) < 2) add(d, no.n.lost ? 'Come with me' : no.n.shop === 'scrap' ? 'Scrap shop' : no.n.shop ? 'Paint shop' : 'Talk', () => no.n.lost ? follow(no) : no.n.shop === 'scrap' ? openScrap() : no.n.shop ? openPaint() : talkTo(no)); }
    for (const dr of W.doors) { if (dr.zone !== zone) continue; const d = Math.hypot(dr.x - cx, dr.z - cz); if (d > 2.8 || Math.abs(dr.y - p.y) > 2.5) continue; if (dr.to === 'out') add(d, 'Go outside', () => { const e = dr.exit; goZone('out', e[0], e[1], e[2], e[3] + PI); }); else { const st = area(dr.area); if (st.open) add(d, 'Go in', () => enterArea(dr.area)); else add(d, `Open: ${dr.cost} fuel`, () => openArea(dr)); } }
    for (const io of itemObjs) { if (io.gone || io.it.bag || io.it.zone !== zone || p.carry) continue; const d = Math.hypot(io.it.x - cx, io.it.z - cz); if (d < 1.8 && Math.abs(io.it.y - p.y) < 1.6) add(d, 'Pick up', () => pickUp(io)); }
    if (p.carry) { add(9, 'Put down', () => dropCarry(false)); }
    for (const k in W.spots) { const s = W.spots[k]; if (s.zone !== zone) continue; const d = Math.hypot(s.x - cx, s.z - cz); if (d > (s.r || 3.2) || Math.abs(s.y - p.y) > 3) continue; const act = spotAction(k, s); if (act) add(d - 0.5, act[0], act[1]); }
    for (const po of plantObjs) { if (po.pl.zone !== zone || po.bloom > 0 || !(p.carry && p.carry.it.kind === 'can')) continue; const d = Math.hypot(po.pl.x - cx, po.pl.z - cz); if (d < 1.9 && Math.abs(po.pl.y - p.y) < 1.8) add(d - 1, canLeft() > 0 ? 'Water' : 'The can is empty', () => water(po)); }
    for (const mi of W.mirrors) { if (mi.zone !== zone) continue; const d = Math.hypot(mi.x - cx, mi.z - cz); if (d < 2.2) add(d, 'Turn mirror', () => turnMirror(mi)); }
    best.sort((a, b) => a.d - b.d); return best[0] || null;
  }
  function doAction() { if (mode === 'talk') { nextLine(); return; } const a = nearAction(); if (a) a.f(); }
  function spotAction(k, s) {
    if (k === 'ship') return ['Ship', openShip];
    if (k === 'faceMachine') return ['Face Machine', openFaces];
    for (const a of WD.AREAS) {
      if (a.quest.target === k && p.carry && p.carry.it.quest === a.id && !area(a.id).done) return [`Put in the ${s.label || 'hopper'}`, () => deliver(a)];
      if (a.quest.target === k && a.quest.bag && (area(a.id).prog.bag || 0) > 0 && !area(a.id).done) return [`Put in the ${s.label}`, () => deliverBag(a)];
      if (a.quest.type === 'escort' && a.quest.target === k && npcObjs.some(n => n.follow)) return ['Bring them in', () => rescue(a)];
      if (a.quest.type === 'water' && k === 'pump' && p.carry && p.carry.it.kind === 'can' && (area(a.id).prog.pours || 0) > 0) return ['Fill up', () => fillCan(a)];
    }
    return null;
  }
  function openArea(dr) {
    const st = wst(), a = area(dr.area);
    if (st.fuel < dr.cost) { Sound.play('nope', 0.6); toast(`You need ${dr.cost} fuel to open the ${dr.label}. You have ${Math.floor(st.fuel)}.`); Bot.show(me, 'sad', 1.2); return; }
    st.fuel -= dr.cost; a.open = true; Sound.play('unlock', 0.9); Bot.show(me, 'happy', 1.5); toast(`The ${dr.label} is open!`); hudFuel(true); refreshWorldState(); Save.changed();
  }
  // ---------- real doors: a frame and two wooden doors on the wall at every way in and out; they swing open as you
  // come up to one (if the place is open) and you walk straight through ----------
  let doorObjs = [];
  function buildDoors() {
    doorObjs = [];
    const wood = Kit.mat('woodDark'), leafM = Kit.mat('planks'), brass = Kit.mat('brass'), dark = new THREE.MeshBasicMaterial({ color: 0x080706 });
    const bx = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    for (const dr of W.doors) {
      const zg = Kit.zones[dr.zone] && Kit.zones[dr.zone].g; if (!zg) continue;
      const fx = Math.sin(dr.ry || 0), fz = Math.cos(dr.ry || 0);
      // find the wall face behind the door spot (step back until we hit something solid at waist height)
      let back = 0.1; for (let b = 0; b <= 3; b += 0.05) { if (Phys.solidAt(dr.x - fx * b, dr.y + 1, dr.z - fz * b, dr.zone)) { back = b; break; } }
      const g = new THREE.Group(); g.position.set(dr.x - fx * (back - 0.04), dr.y, dr.z - fz * (back - 0.04)); g.rotation.y = dr.ry || 0; zg.add(g);
      const W2 = 1.7, H = 2.5;
      const hole = new THREE.Mesh(new THREE.PlaneGeometry(W2 - 0.1, H - 0.08), dark); hole.position.set(0, (H - 0.08) / 2, 0.005); g.add(hole);
      for (const sx of [-1, 1]) { const post = bx(0.16, H + 0.1, 0.16, wood); post.position.set(sx * (W2 / 2 + 0.03), (H + 0.1) / 2, 0.06); post.castShadow = true; g.add(post); }
      const top = bx(W2 + 0.4, 0.2, 0.2, wood); top.position.set(0, H + 0.12, 0.07); top.castShadow = true; g.add(top);
      const step = bx(W2 + 0.3, 0.08, 0.4, wood); step.position.set(0, 0.04, 0.2); g.add(step);
      const leaves = [];
      for (const sx of [-1, 1]) {
        const hinge = new THREE.Group(); hinge.position.set(sx * (W2 / 2 - 0.05), 0, 0.05); g.add(hinge);
        const lw = W2 / 2 - 0.06, leaf = bx(lw, H - 0.1, 0.07, leafM); leaf.position.set(-sx * lw / 2, (H - 0.1) / 2, 0); leaf.castShadow = true; hinge.add(leaf);
        for (const yy of [0.5, 1.6]) { const band = bx(lw - 0.06, 0.08, 0.02, wood); band.position.set(-sx * lw / 2, yy, 0.045); hinge.add(band); }
        const win = new THREE.Mesh(new THREE.PlaneGeometry(lw * 0.5, 0.42), dark); win.position.set(-sx * lw / 2, 1.95, 0.037); hinge.add(win);
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), brass); knob.position.set(-sx * (lw - 0.1), 1.1, 0.07); hinge.add(knob);
        leaves.push({ hinge, sx });
      }
      doorObjs.push({ dr, g, leaves, open: 0, fx, fz, x: g.position.x, z: g.position.z });
    }
  }
  function stepSail(dt) {
    if (!me || !me.sail) return; me.sail.visible = has('sail');
    me.sailOpen += ((p.gliding ? 1 : 0) - me.sailOpen) * Math.min(1, dt * 10);
    for (const [w, sd] of me.sail.userData.w) { w.rotation.z = sd * ((1 - me.sailOpen) * 1.35 + me.sailOpen * 0.18); w.rotation.y = sd * (1 - me.sailOpen) * 0.3; }
  }
  let doorCd = 0, wishX = 0, wishZ = 0;
  function stepDoors(dt) {
    doorCd = Math.max(0, doorCd - dt);
    for (const d of doorObjs) {
      if (d.dr.zone !== zone) continue;
      const rx = p.x - d.x, rz = p.z - d.z, along = rx * d.fx + rz * d.fz, side = Math.abs(rx * d.fz - rz * d.fx);
      const can = d.dr.to === 'out' || area(d.dr.area).open, near = along > -0.5 && along < 3.2 && side < 2.2 && Math.abs(p.y - d.dr.y) < 2;
      const want = can && near && mode === 'play' ? 1 : 0, was = d.open;
      d.open += (want - d.open) * Math.min(1, dt * 6);
      if (was < 0.05 && d.open >= 0.05) Sound.play('door', 0.5);
      for (const l of d.leaves) l.hinge.rotation.y = l.sx * d.open * 1.75;
      // walk into an open doorway and you go through
      const toward = Math.max(-(p.vx * d.fx + p.vz * d.fz), -(wishX * d.fx + wishZ * d.fz) * 3);
      if (can && d.open > 0.7 && along < 0.85 && side < 0.75 && toward > 1 && doorCd <= 0 && mode === 'play') {
        doorCd = 1.5;
        if (d.dr.to === 'out') { const e = d.dr.exit; goZone('out', e[0], e[1], e[2], e[3] + PI); } else enterArea(d.dr.area);
      }
    }
  }
  function enterArea(id) {
    const a = WD.AREAS.find(x => x.id === id), zo = Kit.zones[a.zone], s = a.start;
    goZone(a.zone, zo.off[0] + s[0], s[1] != null ? zo.off[1] + s[1] : null, zo.off[2] + s[2], s[3]);
    if (a.quest.type === 'race') setTimeout(() => toast('Talk to the skater to start the race.'), 900);
  }
  function pickUp(io) { if (p.carry) return; p.carry = io; io.heavy = io.it.kind === 'sack'; Sound.play('pick', 0.8); toast(io.it.kind === 'sack' ? 'Heavy! No hovering or dashing while you carry it.' : io.it.kind === 'can' ? 'Watering can: ' + canLeft() + ' pours left.' : 'Got it!'); hud(); }
  function dropCarry(silent, home) {
    const io = p.carry; if (!io) return; p.carry = null;
    if (home || io.it.zone !== zone) { io.it.x = io.it.home[0]; io.it.y = io.it.home[1]; io.it.z = io.it.home[2]; }
    else { io.it.x = p.x + Math.sin(p.yaw) * 0.8; io.it.z = p.z + Math.cos(p.yaw) * 0.8; io.it.y = Phys.heightAt(io.it.x, io.it.z, zone, p.y + 0.5); if (io.it.y < p.y - 3) { io.it.x = p.x; io.it.z = p.z; io.it.y = p.y; } }
    io.o.position.set(io.it.x, io.it.y, io.it.z); io.o.rotation.set(0, 0, 0); if (!silent) Sound.play('put', 0.7); hud();
  }
  function deliver(a) {
    const io = p.carry, pr = area(a.id).prog; p.carry = null; io.gone = true; io.o.visible = false;
    pr.items = pr.items || []; pr.items.push(itemObjs.filter(x => x.it.quest === a.id).indexOf(io)); pr.n = pr.items.length;
    Sound.play('put', 0.9); Sound.play('pour', 0.6);
    if (pr.n >= a.quest.count) questDone(a); else toast(`${pr.n} of ${a.quest.count} in!`);
    Save.changed(); hud();
  }
  function deliverBag(a) { const pr = area(a.id).prog; pr.n = (pr.n || 0) + pr.bag; pr.bag = 0; Sound.play('pour', 0.8); if (pr.n >= a.quest.count) questDone(a); else toast(`${pr.n} of ${a.quest.count} in the pot. Find the rest!`); Save.changed(); hud(); }
  const canLeft = () => { const a = WD.AREAS.find(x => x.quest.type === 'water'); return a ? a.quest.pours - (area(a.id).prog.pours || 0) : 0; };
  function water(po) {
    const a = WD.AREAS.find(x => x.zone === po.pl.zone), pr = area(a.id).prog;
    if (canLeft() <= 0) { Sound.play('nope', 0.5); toast('The can is empty. Fill it up at the pump.'); return; }
    pr.pours = (pr.pours || 0) + 1; pr.watered = pr.watered || []; pr.watered.push(po.pl.i); po.growing = true; Sound.play('pour', 0.9);
    const n = pr.watered.length; if (n >= a.quest.plants) questDone(a); else toast(`${n} of ${a.quest.plants} plants watered. ${canLeft()} pours left in the can.`);
    Save.changed(); hud();
  }
  function fillCan(a) { area(a.id).prog.pours = 0; Sound.play('pump', 0.9); toast('The can is full: 3 pours.'); Save.changed(); hud(); }
  function follow(no) { no.follow = true; no.trailI = trail.length - 1; no.B.root.visible = true; Sound.play('beep', 0.7); Bot.show(no.B, 'happy', 3); toast('A lost mine bot is following you. Lead it to the lift!'); hud(); }
  function rescue(a) {
    const pr = area(a.id).prog; pr.saved = pr.saved || [];
    for (const no of npcObjs) if (no.follow) { no.follow = false; no.saved = true; pr.saved.push(no.n.id); no.B.root.visible = false; }
    Sound.play('lift', 0.9); const n = pr.saved.length;
    if (n >= a.quest.count) questDone(a); else toast(`${n} of ${a.quest.count} mine bots are safe.`);
    Save.changed(); hud();
  }
  function questDone(a) {
    const st = area(a.id); st.done = true; Sound.play('unlock', 1); Bot.show(me, 'love', 2.5);
    if (p.carry && p.carry.it.quest === a.id) { p.carry.gone = true; p.carry.o.visible = false; p.carry = null; }
    toast('Done! A Fuel Core appeared. Go and grab it!'); refreshWorldState(); Save.changed();
  }
  function stepFollowers(dt) {
    let k = 0;
    for (const no of npcObjs) {
      if (!no.follow || no.n.zone !== zone) continue; k++;
      const want = Math.max(0, trail.length - 1 - k * 4), tp = trail[want]; if (!tp) continue;
      const r = no.B.root.position, dx = tp[0] - r.x, dz = tp[2] - r.z, d = Math.hypot(dx, dz);
      const sp = Math.min(d, (d > 3 ? 12 : 6.5) * dt); if (d > 0.05) { r.x += dx / d * sp; r.z += dz / d * sp; r.y += (tp[1] - r.y) * Math.min(1, dt * 8); no.B.root.rotation.y = Math.atan2(dx, dz); }
      if (d > 14) r.set(tp[0], tp[1], tp[2]);
      Bot.tick(no.B, dt, { speed: clamp(sp / dt / 6, 0, 1), air: Math.abs(tp[1] - r.y) > 0.4 }, T);
    }
  }

  // ---------- rings (time trials and races) ----------
  let race = null;
  function startRace(id, giver, rival) {
    const R = W.rings.find(r => r.id === id); if (!R) return;
    if (ringObjs) { ringObjs.forEach(o => o.parent && o.parent.remove(o)); }
    ringObjs = R.pts.map((pt, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.16, 10, 36), new THREE.MeshStandardMaterial({ color: 0xffd070, emissive: 0xffa030, emissiveIntensity: 1.2, roughness: 0.3, metalness: 0.4 })); m.position.set(pt[0], pt[1], pt[2]); const nx = R.pts[(i + 1) % R.pts.length]; m.lookAt(nx[0], nx[1], nx[2]); Kit.zones[R.zone].g.add(m); return m; });
    race = { R, i: 0, t: R.time || 60, giver, rival: rival || null, rt: 0 }; Sound.play('beep', 0.8); toast(`Go! ${R.pts.length} rings${R.time ? ` in ${R.time} seconds` : ''}.`); setRingLook();
  }
  function setRingLook() { ringObjs.forEach((m, i) => { m.visible = i >= race.i; m.material.emissive.setHex(i === race.i ? 0x60ff90 : 0xffa030); m.scale.setScalar(i === race.i ? 1.1 : 0.9); }); }
  function stepRace(dt) {
    if (!race || mode !== 'play') return;
    const R = race.R, pt = R.pts[race.i], d = Math.hypot(pt[0] - p.x, pt[1] - (p.y + 0.9), pt[2] - p.z);
    if (d < 2.4) { race.i++; Sound.play('ring', 0.8, 1 + race.i * 0.03); if (race.i >= R.pts.length) return endRace(true); setRingLook(); }
    if (race.rival) { const rv = race.rival; race.rt += dt; const seg = R.pts, sp = rv.speed; let need = race.rt * sp; let k = 0, pos = null; while (k < seg.length) { const a = k === 0 ? rv.start : seg[k - 1], b = seg[k], L = Math.hypot(b[0] - a[0], b[2] - a[2]); if (need <= L) { const t = need / L; pos = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; rv.no.B.root.rotation.y = Math.atan2(b[0] - a[0], b[2] - a[2]); break; } need -= L; k++; } if (!pos) return endRace(false, true); rv.no.B.root.position.set(pos[0], Phys.heightAt(pos[0], pos[2], zone), pos[2]); Bot.tick(rv.no.B, dt, { speed: 1 }, T); }
    else { race.t -= dt; if (race.t <= 0) endRace(false); }
    $('raceShow').textContent = `Ring ${race.i + 1} of ${R.pts.length}` + (race.rival ? '' : ` · ${Math.ceil(race.t)} s`);
  }
  function endRace(won, rivalWon) {
    const r = race; race = null; ringObjs.forEach(o => o.parent && o.parent.remove(o)); ringObjs = null; $('raceShow').textContent = '';
    if (r.rival) { const n = r.rival.no; n.B.root.position.set(n.n.x, n.y0, n.n.z); n.B.root.rotation.y = n.yaw0; }
    if (!won) { Sound.play('nope', 0.7); Bot.show(me, 'sad', 1.5); toast(rivalWon ? 'The skater won this time. Talk to them to try again!' : 'Out of time! Try again.'); return; }
    Sound.play('core', 0.6); Bot.show(me, 'love', 2);
    const a = WD.AREAS.find(x => x.quest.type === 'race' && x.zone === zone && r.rival); if (a) { questDone(a); return; }
    const sq = WD.SIDE.find(x => x.id === r.giver); if (sq) finishSide(sq);
  }
  function finishSide(sq) {
    wst().side[sq.id] = 'done'; const rw = sq.reward || {};
    if (rw.drops) addFuel(rw.drops);
    if (rw.chip) { const c = W.chips.find(x => x.id === rw.chip); if (!S.chips[rw.chip]) gotChip(rw.chip); }
    else popup('Well done!', rw.drops ? `+${rw.drops} fuel` : '');
    Save.changed(); refreshWorldState();
  }

  // ---------- the mirror puzzle (beam of starlight) ----------
  function turnMirror(mi) { mi.turn = (mi.turn + 1) % 4; Sound.play('gear', 0.7); WD.beam && WD.beam.update(W, mi); const a = WD.AREAS.find(x => x.quest.type === 'beam'); if (a && !area(a.id).done && WD.beam.solved(W)) { questDone(a); } }

  // ---------- talking ----------
  let talkQ = null;
  function talkTo(no) {
    const id = no.n.id, G = { area, side, coresHere, holding: kind => p.carry && p.carry.it.kind === kind, S: wst() };
    let lines = WD.talk(id, G);
    const sq = WD.SIDE.find(x => x.giver === id);
    let after = null;
    if (sq && side(sq.id) !== 'done') {
      if (sq.type === 'fetch' && p.carry && p.carry.it.quest === sq.id) after = () => { const io = p.carry; p.carry = null; io.gone = true; io.o.visible = false; finishSide(sq); };
      if (sq.type === 'race') after = () => startRace(sq.rings, sq.id);
    }
    const ar = WD.AREAS.find(x => x.quest.type === 'race' && x.quest.rival === id);
    if (ar && area(ar.id).open && !area(ar.id).done) after = () => { const R = W.rings.find(r => r.id === ar.quest.rings); startRace(ar.quest.rings, null, { no, speed: ar.quest.speed || 7, start: [no.n.x, 0, no.n.z] }); };
    if (id === 'rivet' && !S.intro) { S.intro = true; Save.changed(); }
    talkQ = { no, lines, i: 0, after }; mode = 'talk'; $('talk').classList.remove('hidden'); $('talkName').textContent = no.n.name; showLine();
    no.B.root.rotation.y = Math.atan2(p.x - no.B.root.position.x, p.z - no.B.root.position.z);
  }
  function showLine() { $('talkText').textContent = talkQ.lines[talkQ.i]; Sound.play('talk', 0.5, 0.9 + Math.random() * 0.2); Bot.show(talkQ.no.B, 'talk', 2.5); }
  function nextLine() { if (!talkQ) return; talkQ.i++; if (talkQ.i >= talkQ.lines.length) { $('talk').classList.add('hidden'); const f = talkQ.after; Bot.show(talkQ.no.B, 'happy', 1.2); talkQ = null; mode = 'play'; if (f) f(); return; } showLine(); }
  $('talk').addEventListener('pointerdown', e => { e.preventDefault(); nextLine(); });

  // ---------- panels ----------
  const panels = ['scrapPanel', 'shipPanel', 'facePanel', 'paintPanel', 'setPanel', 'howPanel'];
  const panelOpen = () => panels.some(id => !$(id).classList.contains('hidden'));
  // a tap that opens a panel must not also press the button that appears under your finger
  let panelT = 0;
  document.addEventListener('click', e => { if (performance.now() - panelT < 500 && panels.some(x => e.target.closest && e.target.closest('#' + x))) { e.stopPropagation(); e.preventDefault(); } }, true);
  function openPanel(id) { if ($(id).classList.contains('hidden')) panelT = performance.now(); panels.forEach(x => $(x).classList.toggle('hidden', x !== id)); if (mode === 'play') mode = 'panel'; Sound.play('click', 0.5); }
  function closePanels() { panels.forEach(x => $(x).classList.add('hidden')); if (mode === 'panel') mode = 'play'; }
  document.querySelectorAll('.closeX').forEach(b => b.onclick = closePanels);
  function openShip() {
    const n = coresHere(), N = WD.AREAS.length, st = wst();
    $('shipCores').textContent = `Fuel Cores loaded: ${n} of ${N}`;
    const up = $('upgradeBtn'); up.classList.toggle('hidden', st.upgraded || n < N); up.textContent = `Upgrade: ${WD.upgrade.name}`;
    $('shipUp').textContent = st.upgraded ? `Upgraded: ${WD.upgrade.name}. ${WD.upgrade.text}` : n < N ? `Bring all ${N} cores to upgrade: ${WD.upgrade.name}. ${WD.upgrade.text}` : `Ready! ${WD.upgrade.text}`;
    const list = $('worldList'); list.innerHTML = '';
    WORLDS.filter(id => Worlds[id]).forEach(id => { const D = Worlds[id], row = document.createElement('div'); row.className = 'row'; const open = S.unlocked.includes(id); row.innerHTML = `<span>${open ? D.name : 'Locked world'}</span>`; const b = document.createElement('button'); b.textContent = id === w ? 'You are here' : open ? 'Fly there' : 'Locked'; b.disabled = id === w || !open; b.onclick = () => travel(id); row.appendChild(b); list.appendChild(row); });
    const more = document.createElement('p'); more.className = 'hint'; more.textContent = 'More worlds are on the way.'; list.appendChild(more);
    openPanel('shipPanel');
  }
  $('upgradeBtn').onclick = () => {
    const st = wst(); st.upgraded = true; const i = WORLDS.indexOf(w); S.mk = Math.max(S.mk, i + 2); if (WD.next && !S.unlocked.includes(WD.next)) S.unlocked.push(WD.next);
    Sound.play('upgrade', 1); Bot.show(me, 'love', 3); refreshWorldState(); Save.changed(); closePanels();
    popup(WD.upgrade.name + '!', WD.upgrade.text + (WD.next ? ` The ship can fly to ${Worlds[WD.next].name} now.` : ''));
  };
  function travel(id) { closePanels(); mode = 'fading'; fade.style.opacity = 1; Sound.play('liftoff', 0.9); setTimeout(() => { S.world = id; Save.changed(); startWorld(); setTimeout(() => fade.style.opacity = 0, 100); }, 900); }
  function openFaces() {
    const list = $('faceList'); list.innerHTML = '';
    const pending = Object.keys(S.chips).filter(k => !S.faces.includes(k));
    $('printBtn').classList.toggle('hidden', !pending.length); $('printBtn').textContent = `Print ${pending.length} new face${pending.length > 1 ? 's' : ''}`;
    for (const id of Object.keys(Bot.FACES)) {
      const own = S.faces.includes(id), b = document.createElement('button'); b.className = 'face' + (S.face === id ? ' on' : '') + (own ? '' : ' locked');
      const c = own ? Bot.facePic(id, 'idle', 0.5) : null; if (c) b.appendChild(c); else { const s = document.createElement('div'); s.className = 'q'; s.textContent = '?'; b.appendChild(s); }
      const l = document.createElement('span'); l.textContent = own ? Bot.FACES[id][0] : 'Hidden chip'; b.appendChild(l);
      if (own) b.onclick = () => { S.face = id; me.face = id; Bot.show(me, 'happy', 1.2); Save.changed(); openFaces(); };
      list.appendChild(b);
    }
    $('faceCount').textContent = `${S.faces.length} of ${Object.keys(Bot.FACES).length} faces`;
    openPanel('facePanel');
  }
  $('printBtn').onclick = () => { for (const k of Object.keys(S.chips)) if (!S.faces.includes(k)) S.faces.push(k); Sound.play('print', 0.9); Save.changed(); openFaces(); };
  const PAINTS = [['Ember', '#e07a3a'], ['Sea Blue', '#2f74b8'], ['Mint', '#4fb08a'], ['Lemon', '#e8c440'], ['Cherry', '#c8343a'], ['Lilac', '#9a74d0'], ['Snow', '#e8ecef'], ['Graphite', '#3a3e44'], ['Bubblegum', '#e87ab0'], ['Moss', '#6a8a3a'], ['Copper', '#b8703a'], ['Teal', '#2a9aa8']];
  function openScrap() {
    const list = $('scrapList'); list.innerHTML = ''; $('scrapHave').textContent = `You have ${S.scrap} scrap.`;
    for (const u of UPS) {
      const own = has(u.id), b = document.createElement('button'); b.className = 'paint';
      b.innerHTML = `<span><b>${u.name}</b><br>${u.text}</span><small>${own ? 'Fitted' : u.cost + ' scrap'}</small>`;
      b.onclick = () => { if (own) return; if (S.scrap < u.cost) { toast(`That needs ${u.cost} scrap. Find more hidden round the world.`); Sound.play('nope', 0.5); return; } S.scrap -= u.cost; S.ups.push(u.id); Sound.play('upgrade', 0.8); Bot.show(me, 'wow', 1.5); Save.changed(); openScrap(); };
      list.appendChild(b);
    }
    openPanel('scrapPanel');
  }
  function openPaint() {
    const list = $('paintList'); list.innerHTML = '';
    for (const [name, col] of PAINTS) {
      const own = S.paints.includes(col), b = document.createElement('button'); b.className = 'paint' + (S.paint === col ? ' on' : '');
      b.innerHTML = `<i style="background:${col}"></i><span>${name}</span><small>${own ? (S.paint === col ? 'Wearing' : 'Wear') : '25 fuel'}</small>`;
      b.onclick = () => { if (!own) { if (wst().fuel < 25) { toast('That costs 25 fuel.'); Sound.play('nope', 0.5); return; } wst().fuel -= 25; S.paints.push(col); hudFuel(true); } S.paint = col; Bot.setPaint(me, col); Sound.play('spray', 0.8); Bot.show(me, 'happy', 1.2); Save.changed(); openPaint(); };
      list.appendChild(b);
    }
    openPanel('paintPanel');
  }
  $('setBtn').onclick = () => { $('saveState').textContent = Save.status; $('musicVol').value = Sound.vol.music; $('sfxVol').value = Sound.vol.sfx; $('qRow').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.q === settings.q)); openPanel('setPanel'); };
  $('lagBtn').classList.toggle('hidden', !OWNER); $('lagBtn').onclick = () => lagTest();
  $('qRow').querySelectorAll('button').forEach(b => b.onclick = () => { settings.q = b.dataset.q; saveSettings(); $('qNote').textContent = 'Restart the game to use the new graphics setting.'; $('qRow').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); });
  $('musicVol').oninput = e => Sound.set({ music: +e.target.value }); $('sfxVol').oninput = e => Sound.set({ sfx: +e.target.value });
  $('howBtn').onclick = () => openPanel('howPanel'); $('howBtn2').onclick = () => openPanel('howPanel');
  const toHub = () => { try { parent.postMessage({ t: 'ultranautic', close: true }, location.origin); } catch (e) { } history.back(); };
  $('hubBtn').onclick = toHub; $('menuHub').onclick = toHub;
  $('restartBtn').onclick = () => { if ($('restartBtn').dataset.sure) { Save.S = Save.fresh(); S = Save.S; Save.changed(); $('restartBtn').dataset.sure = ''; closePanels(); startWorld(); return; } $('restartBtn').dataset.sure = '1'; $('restartBtn').textContent = 'Tap again to start over'; setTimeout(() => { $('restartBtn').dataset.sure = ''; $('restartBtn').textContent = 'Start the whole game again'; }, 3000); };
  function popup(title, text, pic) { $('popTitle').textContent = title; $('popText').textContent = text || ''; const pp = $('popPic'); pp.innerHTML = ''; if (pic) pp.appendChild(pic); $('pop').classList.remove('hidden'); if (mode === 'play') mode = 'pop'; }
  $('popOk').onclick = () => { $('pop').classList.add('hidden'); if (mode === 'pop') mode = 'play'; Sound.play('click', 0.5); };

  // ---------- HUD ----------
  let toastT = 0;
  function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3200); }
  function hudFuel(pop) { $('fuelShow').textContent = Math.floor(wst().fuel); if (pop) { const f = $('fuelBox'); f.classList.remove('pop'); void f.offsetWidth; f.classList.add('pop'); } }
  function hud() {
    if (!S || !WD) return; hudFuel();
    $('coreShow').textContent = `${coresHere()} / ${WD.AREAS.length}`;
    $('placeShow').textContent = zone === 'out' ? WD.name : (WD.AREAS.find(a => a.zone === zone) || {}).name || '';
    let q = '';
    const a = WD.AREAS.find(x => x.zone === zone);
    if (a && !area(a.id).done) { const pr = area(a.id).prog, Q = a.quest; q = Q.type === 'deliver' ? (Q.bag ? `Found ${(pr.n || 0) + (pr.bag || 0)} of ${Q.count}` : `Delivered ${pr.n || 0} of ${Q.count}`) : Q.type === 'water' ? `Watered ${(pr.watered || []).length} of ${Q.plants}` + (p.carry && p.carry.it.kind === 'can' ? ` · can: ${canLeft()} of ${Q.pours}` : '') : Q.type === 'escort' ? `Rescued ${(pr.saved || []).length} of ${Q.count}` + (npcObjs.some(n => n.follow) ? ` · ${npcObjs.filter(n => n.follow).length} following` : '') : Q.type === 'reach' ? 'Climb to the Fuel Core' : Q.type === 'race' ? 'Beat the skater round the rings' : Q.type === 'beam' ? 'Turn the mirrors to light the telescope' : ''; }
    else if (a && area(a.id).done && !area(a.id).core) q = 'Grab the Fuel Core!';
    $('questShow').textContent = q;
  }
  // labels over doors and people when you're close
  function stepMarkers() {
    const box = $('markers'); let html = ''; const v = V();
    const lab = (x, y, z, txt, cls = '') => { v.set(x, y, z).project(camera); if (v.z > 1 || v.z < -1) return; const sx = (v.x * 0.5 + 0.5) * innerWidth, sy = (-v.y * 0.5 + 0.5) * innerHeight; html += `<div class="mk ${cls}" style="left:${sx | 0}px;top:${sy | 0}px">${txt}</div>`; };
    for (const dr of W.doors) { if (dr.zone !== zone) continue; const d = Math.hypot(dr.x - p.x, dr.z - p.z); if (d < 22 && d > 1) lab(dr.x, dr.y + 3.4, dr.z, dr.to === 'out' ? 'Exit' : `${dr.label}<small>${area(dr.area).open ? (area(dr.area).core ? 'Done' : 'Open') : dr.cost + ' fuel'}</small>`, dr.to === 'out' ? '' : area(dr.area).open ? 'open' : 'locked'); }
    for (const no of npcObjs) { if (no.n.zone !== zone || no.saved || !no.B.root.visible) continue; const r = no.B.root.position, d = Math.hypot(r.x - p.x, r.z - p.z); if (d < 9 && d > 1.2) lab(r.x, r.y + no.B.height + 0.35, r.z, no.n.name); }
    if (W.spots.ship && zone === 'out') { const s = W.spots.ship, d = Math.hypot(s.x - p.x, s.z - p.z); if (d < 40 && d > 3) lab(s.x, s.y + 8, s.z + 3, 'Ship'); }
    if (W.spots.faceMachine && zone === 'out') { const s = W.spots.faceMachine, d = Math.hypot(s.x - p.x, s.z - p.z); if (d < 14 && d > 2) lab(s.x, s.y + 3.6, s.z, 'Face Machine'); }
    box.innerHTML = html;
  }

  // ---------- camera ----------
  const camT = V(), camP = V();
  function stepCamera(dt) {
    const tx = p.x, ty = p.y + 1.3, tz = p.z;
    camT.x += (tx - camT.x) * Math.min(1, dt * 14); camT.y += (ty - camT.y) * Math.min(1, dt * 7); camT.z += (tz - camT.z) * Math.min(1, dt * 14);
    // drift behind the robot while walking when you haven't looked round for a bit
    const hs = Math.hypot(p.vx, p.vz); if (T - lastDrag > 1.6 && hs > 2 && mode === 'play') { let d = (p.yaw + PI) - cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); cam.yaw += d * Math.min(1, dt * 0.7); }
    const cp = Math.cos(cam.pitch), dir = V(Math.sin(cam.yaw) * cp, Math.sin(cam.pitch), Math.cos(cam.yaw) * cp);
    let dist = cam.dist; const n = 14;
    for (let i = 1; i <= n; i++) { const d = cam.dist * i / n; if (Phys.solidAt(camT.x + dir.x * d, camT.y + dir.y * d, camT.z + dir.z * d, zone)) { dist = Math.max(1.2, d - 0.5); break; } }
    camP.set(camT.x + dir.x * dist, camT.y + dir.y * dist, camT.z + dir.z * dist);
    camera.position.lerp(camP, Math.min(1, dt * 18)); camera.lookAt(camT);
    // the sun follows you so shadows stay sharp near you
    const sd = (Kit.zones[zone].o.sunDir || [0.5, 0.9, 0.35]); sun.position.set(p.x + sd[0] * 80, p.y + sd[1] * 80, p.z + sd[2] * 80); sun.target.position.set(p.x, p.y, p.z);
  }

  // ---------- townsfolk idling ----------
  function stepNpcs(dt) {
    for (const no of npcObjs) {
      if (no.n.zone !== zone || no.follow || no.saved || (race && race.rival && race.rival.no === no)) continue;
      const r = no.B.root.position, d = Math.hypot(r.x - p.x, r.z - p.z); if (d > 50) continue;
      if (d < 5 && !no.n.sit) { const want = Math.atan2(p.x - r.x, p.z - r.z); let dd = want - no.B.root.rotation.y; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); no.B.root.rotation.y += dd * Math.min(1, dt * 4); }
      else { let dd = no.yaw0 - no.B.root.rotation.y; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); no.B.root.rotation.y += dd * Math.min(1, dt * 2); }
      Bot.tick(no.B, dt, { speed: 0, sit: no.n.sit, wave: d < 7 && d > 3 && !no.n.sit && !no.n.lost && Math.sin(T * 0.5 + r.x) > 0.6 }, T);
      if (no.n.lost && !no.follow) { no.B.root.position.y = no.y0 + Math.abs(Math.sin(T * 3)) * 0.15; }
    }
    for (const po of plantObjs) if (po.growing && po.bloom < 1) { po.bloom = Math.min(1, po.bloom + dt * 0.8); setPlant(po); }
  }

  // ---------- main loop ----------
  let last = performance.now();
  // ---------- the owner's lag test (Settings): frames a second with one thing taken away at a time ----------
  let lagSkip = false, lagOn = false;
  async function lagTest() {
    if (lagOn || !me) return; lagOn = true; closePanels();
    const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:50%;top:40px;transform:translateX(-50%);z-index:9998;font:12px/1.4 monospace;color:#fff;background:rgba(0,0,0,.8);padding:6px 10px;white-space:pre;pointer-events:auto;max-height:80vh;overflow:auto';
    document.body.appendChild(box); const lines = [];
    const fps = async () => { await new Promise(r => setTimeout(r, 700)); let n = 0; const t0 = performance.now(); while (performance.now() - t0 < 1800) { await new Promise(r => requestAnimationFrame(r)); n++; } return n / ((performance.now() - t0) / 1000); };
    const Zg = Kit.zones[zone].g, kind = o => o.geometry && o.geometry.attributes.splat ? 'ground' : o.isMesh && o.material && o.material.vertexColors && o.geometry.attributes.color ? 'sea' : o.isSprite || (o.geometry && o.geometry.type === 'SphereGeometry' && o.geometry.parameters.radius >= 800) ? 'sky' : 'stuff';
    const parts = { ground: [], sea: [], sky: [], stuff: [] };
    for (const c of Zg.children) { let k = kind(c); if (c.isGroup && c.children.length && c.children.every(x => x.isSprite)) k = 'sky'; parts[k].push(c); }
    const vis = (L, on) => L.forEach(o => o.visible = on);
    const dropM = dropMeshes[zone], npcs = npcObjs.filter(n => n.n.zone === zone).map(n => n.B.root);
    const pr = renderer.getPixelRatio();
    const tests = [
      ['Everything', () => { }, () => { }],
      ['No shadows', () => { sun.castShadow = false; }, () => { sun.castShadow = settings.q !== 'low'; }],
      ['Half sharpness', () => renderer.setPixelRatio(pr * 0.5), () => renderer.setPixelRatio(pr)],
      ['No buildings + scenery', () => vis(parts.stuff, false), () => vis(parts.stuff, true)],
      ['No ground', () => vis(parts.ground, false), () => vis(parts.ground, true)],
      ['No sea', () => vis(parts.sea, false), () => vis(parts.sea, true)],
      ['No sky + clouds', () => vis(parts.sky, false), () => vis(parts.sky, true)],
      ['No fuel drops', () => { if (dropM) dropM.visible = false; }, () => { if (dropM) dropM.visible = true; }],
      ['No townsfolk', () => vis(npcs, false), () => vis(npcs, true)],
      ['No game code (draw only)', () => { lagSkip = true; }, () => { lagSkip = false; }],
      ['Only your robot', () => { Zg.visible = false; }, () => { Zg.visible = true; }]
    ];
    const head = `Lag test, stand still (about ${tests.length * 2.5 | 0} s)\n${renderer.domElement.width}x${renderer.domElement.height} at ${pr.toFixed(2)}x, graphics ${settings.q}\n`;
    let base = 0;
    for (const [name, off, on] of tests) {
      box.textContent = head + lines.join('\n') + '\n' + name + ' ...';
      off(); let f = 0; try { f = await fps(); } finally { on(); }
      if (!base) base = f;
      lines.push(name.padEnd(26) + f.toFixed(1).padStart(5) + ' fps' + (base && name !== 'Everything' ? '  (' + (f >= base ? '+' : '') + Math.round((f / base - 1) * 100) + '%)' : ''));
    }
    box.textContent = head + lines.join('\n') + '\n\nThe biggest + is what costs the most. Tap to close.';
    box.onclick = () => box.remove();
    try { fetch('../api/move/log?c=7a1e0c4b9d2f4e6a8b3c5d7e9f1a2b3c', { method: 'POST', body: JSON.stringify({ kind: 'thrust-lagtest', ua: navigator.userAgent, who: account && account.name, zone, text: head + lines.join('\n') }), keepalive: true }).catch(() => { }); } catch (e) { }
    lagOn = false;
  }
  function frame() {
    requestAnimationFrame(frame); const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
    if (mode === 'menu' || !me || lagSkip) { renderer.render(scene, camera); return; }
    // 2 physics steps per frame keeps fast dashes from passing through thin things
    Phys.moveAll(T, p);
    const sub = 2; for (let i = 0; i < sub; i++) stepPlayer(dt / sub);
    stepCut(dt); stepDoors(dt); stepSail(dt); stepPickups(dt); stepFollowers(dt); stepNpcs(dt); stepRace(dt); stepPuffs(dt); stepDebris(dt); Kit.tick(T, dt, zone); stepCamera(dt);
    const a = nearAction(); const ab = $('actionBtn'); if (a) { ab.textContent = a.label; ab.classList.remove('hidden'); } else ab.classList.add('hidden');
    { const lb = p.onGround ? (p.rolling ? 'Stand' : 'Roll') : 'Dive'; const db = $('diveBtn'); if (db.textContent !== lb) db.textContent = lb; }
    $('boostBtn').classList.toggle('hidden', mk() < 2); $('boostBtn').classList.toggle('used', !!p.boosted);
    $('hoverBar').style.width = (clamp(p.hover / hoverMax(), 0, 1) * 100) + '%'; $('hoverBox').classList.toggle('show', !p.onGround && p.hover < hoverMax() - 0.01);
    if (zone === 'out' && W.water != null) Sound.loop('sea', 0.25 * clamp(1 - (Math.hypot(p.x, p.z) < 70 ? 0.6 : 0), 0, 1)); if (zone === 'out' && W.water == null) Sound.loop('wind', 0.25);
    if (W.snowFollow) W.snowFollow.position.set(p.x, p.y - 8, p.z);
    if (frameN++ % 3 === 0) stepMarkers();
    renderer.render(scene, camera);
  }
  let frameN = 0;

  // ---------- starting ----------
  function startWorld() {
    buildWorld(S.world); shipSolid();
    const sp = WD.info.spawn; p.x = sp[0]; p.y = sp[1]; p.z = sp[2]; p.yaw = sp[3]; p.vx = p.vy = p.vz = 0; p.safe = [p.x, p.y, p.z]; cam.yaw = p.yaw + PI; camT.set(p.x, p.y + 1.3, p.z);
    camera.position.set(p.x - Math.sin(p.yaw) * 7, p.y + 3.5, p.z - Math.cos(p.yaw) * 7);
    mode = 'play'; $('hud').classList.remove('hidden'); $('menu').classList.add('hidden'); hud();
    if (!S.intro) setTimeout(() => toast('Talk to Captain Rivet by the ship.'), 1200);
    p.hang = p.pull = null; p.rolling = false; p.H = 1.5; if (cut) { cut.o.scale.setScalar(1); cut = null; }
    if (window.HubWarm) HubWarm.run({ renderer, scene, camera });
  }
  $('playBtn').onclick = () => { Sound.start(); startWorld(); };
  (async () => {
    $('loadMsg').textContent = 'Loading your progress...';
    S = await Save.load();
    $('loading').classList.add('hidden'); $('menu').classList.remove('hidden');
    const pc = $('facePrev'); pc.getContext('2d').drawImage(Bot.facePic(S.face, 'happy', 0.5), 0, 0);
    const tot = WORLDS.reduce((n, id) => n + (S.worlds[id] ? Object.values(S.worlds[id].areas || {}).filter(a => a.core).length : 0), 0);
    $('progShow').textContent = tot ? `${tot} Fuel Core${tot > 1 ? 's' : ''} found · Thruster Mk ${['I', 'II', 'III'][S.mk - 1]}` : 'New game';
    if (TEST && params.has('go')) startWorld();
  })();
  frame();
  addEventListener('pointerdown', () => Sound.start(), { once: true });
  if (TEST) window.__t = { p, get S() { return S; }, get W() { return W; }, get WD() { return WD; }, get zone() { return zone; }, set mode(v) { mode = v; }, get mode() { return mode; }, cam, camera, renderer, scene, keys, joy, goZone, enterArea, area, startWorld, refreshWorldState, lagTest, get npcObjs() { return npcObjs; }, get itemObjs() { return itemObjs; }, get plantObjs() { return plantObjs; }, get coreObjs() { return coreObjs; }, get race() { return race; }, startRace, frame: () => { }, applyZone, me: () => me, Phys, travel, openShip, openFaces, openPaint, openScrap, talkTo, doAction, nearAction, addFuel, get scrapObjs() { return scrapObjs; } };
})();
