// Star Garden: the game. You are a rolling ball on a garden island in space. Walk up to the Seed Storage
// booth for seeds (all free), to the Seed Combiner to mix them, and to the beds on your own plot to plant and pick.
// Growing takes 5 seconds (user's choice). Servers like Gulper Night: one plot per player, up to 6 players.
(() => {
  const $ = id => document.getElementById(id), PI = Math.PI;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // ---------- who can play: Outernautica only while it is a beta ----------
  let account = null; try { account = JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); } catch (e) { }
  const OWNER = !!account && ['outernautica', 'giggle_n5u'].includes(String(account.name || '').toLowerCase()); // giggle: sneak peek (Outernautica, 2026-12-25)
  const params = new URLSearchParams(location.search), TEST = params.has('test') && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const RELEASE = Date.UTC(2027, 0, 25, 21, 0, 0); // 26 January 2027, 00:00 in Riyadh: opens to everyone with Gulper Night
  if (!OWNER && !TEST && Date.now() < RELEASE) { $('loading').classList.add('hidden'); $('gate').classList.remove('hidden'); return; }
  const inHub = window.parent !== window;
  if (inHub) { $('hubBtn').classList.remove('hidden'); $('menuHub').classList.remove('hidden'); }
  const isPhone = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 900);
  if (isPhone) document.body.classList.add('phone');

  // ---------- renderer ----------
  let settings = { q: 'medium' }; try { Object.assign(settings, JSON.parse(localStorage.getItem('garden.settings') || '{}')); } catch (e) { }
  const canvas = $('game'), renderer = new THREE.WebGLRenderer({ canvas, antialias: settings.q !== 'low', powerPreference: 'high-performance', preserveDrawingBuffer: TEST });
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = settings.q !== 'low'; renderer.shadowMap.type = isPhone && settings.q !== 'high' ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; if (window.HubPerf) HubPerf.wrap(renderer); // phones: cheaper shadow edges; nothing under a pixel drawn (hub/perf3d.js)
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x0a0c1a, 0.004);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 2000);
  function resize() {
    const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, settings.q === 'high' ? 2 : settings.q === 'low' ? 1 : 1.5);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  // no post effects: the bloom pass drew the scene without tone mapping, which made it nearly black on phones
  resize(); addEventListener('resize', resize);
  World.build(scene, settings.q);
  // the islands' still pieces merged per material (hub/perf3d.js); what World keeps a hold of or moves stays apart
  if (window.HubPerf && HubPerf.bakeStill) HubPerf.bakeStill(scene, World, () => World.tick(5.3, 0.4, null));

  // ---------- the ball you play as ----------
  function ballMaterial(c1, c2) {
    const S = 256, cv = document.createElement('canvas'); cv.width = S; cv.height = S / 2; const x = cv.getContext('2d');
    x.fillStyle = c1; x.fillRect(0, 0, S, S / 2); x.fillStyle = c2; x.fillRect(0, S / 4 - 10, S, 20);
    for (let i = 0; i < 4; i++) x.fillRect(i * S / 4 + S / 8 - 7, 0, 14, S / 2);
    const r = Tex.rng(c1.length * 13 + c2.charCodeAt(1)); for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(0,0,0,${r() * 0.12})`; x.fillRect(r() * S, r() * S / 2, 1 + r() * 3, 1); }
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.35, metalness: 0.1 });
  }
  const okCol = c => /^#[0-9a-f]{6}$/i.test(c);
  function ball(c1, c2) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 20), ballMaterial(okCol(c1) ? c1 : '#888888', okCol(c2) ? c2 : '#eeeeee')); m.castShadow = true; return m; }
  // a player: Horizons's wardrobe look (skin, hat, trail) when it loaded, else the plain striped ball
  function playerMesh(c1, c2, w) { const L = Wardrobe.ok && (w ? Wardrobe.clean(w) : null); return L ? Wardrobe.avatar(L) : ball(c1, c2); }
  Wardrobe.setOwner(!!account && String(account.name || '').toLowerCase() === 'outernautica'); Wardrobe.attach(scene);
  function nameTag(text) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
    let fs = 30; x.font = `bold ${fs}px Arial, sans-serif`; while (x.measureText(text).width > 244 && fs > 14) x.font = `bold ${--fs}px Arial, sans-serif`;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,0.7)'; x.strokeText(text, 128, 32); x.fillStyle = '#fff'; x.fillText(text, 128, 32);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true })); s.scale.set(2.4, 0.6, 1); s.position.y = 1.1; return s;
  }

  // ---------- pictures of fruits (for the booth, seeds, combiner and fruit book) ----------
  const Thumbs = (() => {
    const S = 192, c = document.createElement('canvas'); c.width = c.height = S;
    const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.setClearColor(0, 0);
    const sc = new THREE.Scene(), cm = new THREE.PerspectiveCamera(28, 1, 0.01, 50);
    sc.add(new THREE.HemisphereLight(0xe8eeff, 0x50402c, 0.75)); const k = new THREE.DirectionalLight(0xfff2e0, 1.6); k.position.set(2, 3, 3); sc.add(k); const rim = new THREE.DirectionalLight(0xa0b8ff, 0.8); rim.position.set(-3, 1, -2); sc.add(rim);
    const done = new Map(), queue = [], waiting = new Map(); let busy = false;
    function shoot(key) { const o = Fruit.display(key), s = o.userData.size; o.rotation.set(0.12, 0.6, 0); sc.add(o); cm.position.set(0, s * 0.25, s * 2.6); cm.lookAt(0, 0, 0); r.render(sc, cm); sc.remove(o); return c.toDataURL('image/png'); }
    function pump() { if (busy) return; busy = true; requestAnimationFrame(() => { const t0 = performance.now(); while (queue.length && performance.now() - t0 < 24) { const key = queue.shift(); if (done.has(key)) continue; const url = shoot(key); done.set(key, url); for (const img of waiting.get(key) || []) img.src = url; waiting.delete(key); } busy = false; if (queue.length) pump(); }); }
    function set(img, key) { if (done.has(key)) { img.src = done.get(key); return; } img.removeAttribute('src'); if (!waiting.has(key)) { waiting.set(key, []); queue.push(key); } waiting.get(key).push(img); pump(); }
    return { set, get: key => done.get(key) || (done.set(key, shoot(key)), done.get(key)) };
  })();
  const pic = key => `<img data-k="${esc(key)}" alt="">`;
  function fillPics(root) { root.querySelectorAll('img[data-k]').forEach(img => { if (!img.src) Thumbs.set(img, img.dataset.k); }); }

  // ---------- state ----------
  let S = null; // your save (pack, beds, comb, book)
  const BEDS = World.plots[0].beds.length;
  const me = { p: new THREE.Vector3(), v: new THREE.Vector3(), mesh: null, plot: 0, grounded: false, lastGround: 0 };
  const others = new Map(); // id -> { name, c1, c2, plot, beds, mesh, tp }
  // what is growing on each plot: for your plot it's your save, for others what they sent
  const plotBeds = World.plots.map(() => Array(BEDS).fill(null)); // [{ k, at }]
  const shown = World.plots.map(() => Array.from({ length: BEDS }, () => ({ group: null, step: -1, key: null, took: 0 }))); // what's drawn
  const total = () => Object.values(S.pack).reduce((a, b) => a + b, 0);
  function give(key, n = 1) { S.pack[key] = (S.pack[key] || 0) + n; }
  function take(key, n = 1) { if (!S.pack[key]) return false; S.pack[key] -= n; if (S.pack[key] <= 0) delete S.pack[key]; return true; }
  const progress = b => b ? Math.min(1, (Date.now() - b.at) / Seeds.fruit(b.k).grow) : 0;

  // ---------- plants on the beds ----------
  function syncBed(pi, i) {
    const b = plotBeds[pi][i], P = shown[pi][i], bed = World.plots[pi].beds[i];
    const step = b ? Math.min(10, Math.floor(progress(b) * 10)) : -1;
    const took = b ? b.took || 0 : 0;
    if (P.key === (b && b.k) && P.step === step && P.took === took) return;
    if (P.group) { bed.group.remove(P.group); Fruit.dispose(P.group); P.group = null; }
    P.key = b ? b.k : null; P.step = step; P.took = took;
    if (!b) return;
    const g = Fruit.plant(b.k, step / 10, pi * 100 + i, took); g.position.y = bed.top; bed.group.add(g); P.group = g; P.n = g.userData.nFruit || 1;
    if (pi === me.plot && step === 10 && P.wasGrowing) { Sound.play('grown', 0.6); P.wasGrowing = false; } if (step < 10) P.wasGrowing = true;
  }
  function myBedsChanged() { plotBeds[me.plot] = S.beds.slice(0, BEDS); sendBeds(); }
  function plant(i, key) {
    if (S.beds[i] || !take(key)) return false;
    S.beds[i] = { k: key, at: Date.now() }; shown[me.plot][i].wasGrowing = true; Sound.play('plant', 0.9); Save.changed(); myBedsChanged(); syncBed(me.plot, i); return true;
  }
  // pick one fruit off a grown plant; the plant stays and grows new fruit once every fruit is picked
  function pickFruit(i) {
    const b = S.beds[i]; if (!b || progress(b) < 1) return; const f = Seeds.fruit(b.k), P = shown[me.plot][i];
    const n = P.n || 1; b.took = (b.took || 0) + 1;
    S.fruits[b.k] = (S.fruits[b.k] || 0) + 1;
    const isNew = !S.book[b.k]; S.book[b.k] = S.book[b.k] || { n: 0, t: Date.now() }; S.book[b.k].n++;
    if (b.took >= n) { b.took = 0; b.at = Date.now() - Seeds.fruit(b.k).grow * 0.6; } // all picked: flowers, then new fruit
    Sound.play('harvest', 0.9); Save.changed(); myBedsChanged(); paintTop();
    if (isNew) discover(b.k, 1); else toast('Picked a ' + f.name + '. ' + (b.took ? (n - b.took) + ' left on the plant.' : 'It will grow more.'));
  }
  // dig a plant up: its seed comes back
  function digUp(i) {
    const b = S.beds[i]; if (!b) return; const P = shown[me.plot][i];
    give(b.k, 1); S.beds[i] = null;
    if (P.group) { fly.push({ g: P.group, t0: performance.now(), bed: World.plots[me.plot].beds[i] }); P.group = null; } P.key = null; P.step = -1;
    Sound.play('plant', 0.7); Save.changed(); myBedsChanged(); toast('Dug up the ' + Seeds.fruit(b.k).name + '. Its seed is back in your seeds.');
  }
  const fly = []; // picked plants shrinking away
  function tickFly(now) { for (let k = fly.length - 1; k >= 0; k--) { const o = fly[k], t = (now - o.t0) / 450; if (t >= 1) { o.bed.group.remove(o.g); Fruit.dispose(o.g); fly.splice(k, 1); continue; } o.g.scale.setScalar(1 - t * t); o.g.position.y = o.bed.top + t * 0.6; } }

  // ---------- camera: follows the ball, drag to look round ----------
  let camYaw = 0, camPitch = 0.38, camDist = 7;
  const camTarget = new THREE.Vector3(), tmpV = new THREE.Vector3(), tmpD = new THREE.Vector3();
  function updateCamera(dt) {
    camTarget.lerp(tmpV.copy(me.p).add({ x: 0, y: 0.8, z: 0 }), Math.min(1, dt * 12));
    const cp = Math.cos(camPitch); tmpD.set(Math.sin(camYaw) * cp, Math.sin(camPitch), Math.cos(camYaw) * cp);
    let d = Phys.ray(camTarget, tmpD, camDist); d = Math.max(0.8, d - 0.3);
    camera.position.copy(camTarget).addScaledVector(tmpD, d);
    if (camera.position.y < 0.3) camera.position.y = 0.3;
    camera.lookAt(camTarget);
  }

  // ---------- input: joystick on the left of a phone screen, drag anywhere else to look; WASD, Space, E on a PC ----------
  const keys = {}, joy = { x: 0, y: 0, id: null, cx: 0, cy: 0 }; let jumpReq = false;
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return; keys[e.code] = true;
    if (e.code === 'Space') { jumpReq = true; e.preventDefault(); } if (e.code === 'KeyE' && !panel) actionBtn.click();
    if (e.code === 'Escape') { closePanels(); $('card').classList.add('hidden'); }
  });
  addEventListener('keyup', e => { keys[e.code] = false; });
  const view = $('view'); let drag = null;
  view.addEventListener('pointerdown', e => {
    Sound.start();
    if (isPhone && e.pointerType === 'touch' && e.clientX < innerWidth * 0.4 && joy.id === null) { joy.id = e.pointerId; joy.cx = e.clientX; joy.cy = e.clientY; $('joy').style.left = (e.clientX - 60) + 'px'; $('joy').style.top = (e.clientY - 60) + 'px'; $('joy').classList.add('on'); view.setPointerCapture(e.pointerId); return; }
    if (!drag) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; view.setPointerCapture(e.pointerId); }
  });
  view.addEventListener('pointermove', e => {
    if (e.pointerId === joy.id) { let dx = e.clientX - joy.cx, dy = e.clientY - joy.cy; const l = Math.hypot(dx, dy); if (l > 50) { dx *= 50 / l; dy *= 50 / l; } joy.x = dx / 50; joy.y = dy / 50; $('joyKnob').style.transform = `translate(${dx}px,${dy}px)`; return; }
    if (drag && e.pointerId === drag.id) { camYaw -= (e.clientX - drag.x) * 0.0055; camPitch = Math.max(-0.2, Math.min(1.3, camPitch + (e.clientY - drag.y) * 0.0055)); drag.x = e.clientX; drag.y = e.clientY; }
  });
  const endPtr = e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; $('joyKnob').style.transform = ''; $('joy').classList.remove('on'); } if (drag && e.pointerId === drag.id) drag = null; };
  view.addEventListener('pointerup', endPtr); view.addEventListener('pointercancel', endPtr);
  view.addEventListener('wheel', e => { camDist = Math.max(3, Math.min(14, camDist + e.deltaY * 0.01)); }, { passive: true });
  $('jumpBtn').addEventListener('pointerdown', e => { jumpReq = true; e.preventDefault(); });

  // ---------- things you walk up to ----------
  const actionBtn = $('actionBtn'), actionBtn2 = $('actionBtn2'); let action = null, action2 = null;
  const near = (s, r) => Math.hypot(me.p.x - s.x, me.p.z - s.z) < r;
  function findAction() {
    action2 = null;
    if (panel || !me.mesh) return null;
    const tray = World.traySpot(me.plot);
    if (S.out && near(tray, 1.6)) return { label: 'Take the new seed', run: takeOut };
    if (near(World.boothSpot(), 2.2)) return { label: 'Seed Storage', run: () => openPanel('booth') };
    if (near(World.carveSpot(), 2.2)) return { label: 'Statue Maker', run: () => openPanel('carve') };
    if (near(World.blendSpot(), 2.0)) return { label: 'Fruit Blender', run: () => openPanel('blend') };
    if (near(World.alienSpot(), 2.0)) return { label: "Mib's order", run: () => openPanel('alien') };
    if (near(World.combSpot(me.plot), 2.9)) return { label: S.out ? 'Combiner (your new seed is on the tray)' : 'Seed Combiner', run: () => openPanel('comb') };
    // the nearest bed on your own plot
    const beds = World.plots[me.plot].beds; let best = -1, bd = 1.75;
    for (let i = 0; i < beds.length; i++) { const d = Math.hypot(me.p.x - beds[i].x, me.p.z - beds[i].z); if (d < bd) { bd = d; best = i; } }
    // a statue you put up
    const st = nearStatue(); if (st >= 0 && (best < 0 || Math.hypot(me.p.x - decoWorld(S.deco[st])[0], me.p.z - decoWorld(S.deco[st])[1]) < bd)) return { label: 'Pick up the statue', run: () => liftStatue(st) };
    if (best < 0) {
      for (let pi = 0; pi < World.plots.length; pi++) if (pi !== me.plot) for (const b of World.plots[pi].beds) if (Math.hypot(me.p.x - b.x, me.p.z - b.z) < 1.75) return { label: 'Not your garden', off: true };
      return null;
    }
    const b = S.beds[best];
    if (!b) return { label: 'Plant', run: () => { planting = best; openPanel('pack', 'seeds'); } };
    action2 = { label: 'Dig up', run: () => digUp(best) };
    const p = progress(b);
    if (p < 1) return { label: 'Growing, ' + Math.ceil((1 - p) * Seeds.fruit(b.k).grow / 1000) + ' s', off: true };
    return { label: 'Pick a ' + Seeds.fruit(b.k).name, run: () => pickFruit(best) };
  }
  actionBtn.addEventListener('click', () => { if (action && action.run) { Sound.play('click', 0.6); action.run(); action = null; } });
  actionBtn2.addEventListener('click', () => { if (action2 && action2.run) { Sound.play('click', 0.6); action2.run(); action2 = null; } });

  // ---------- panels ----------
  let panel = null, planting = null, boothQ = '', boothPage = 0, bookSel = null;
  let packTab = 'seeds';
  function openPanel(name, tab) {
    if (tab) packTab = tab;
    closePanels(true); panel = name; Sound.play('open', 0.5); actionBtn.classList.add('hidden'); actionBtn2.classList.add('hidden');
    $(name + 'Panel').classList.remove('hidden');
    if (name === 'booth') paintBooth(); if (name === 'pack') paintPack(); if (name === 'carve') paintCarve(); if (name === 'comb') paintComb(); if (name === 'book') paintBook(); if (name === 'set') paintSet(); if (name === 'blend') paintBlend(); if (name === 'quest') paintQuests(); if (name === 'alien') { skipSure = false; $('orderSkip').textContent = 'Ask for another'; paintAlien(); }
  }
  function closePanels(keep) { blendIn = []; document.querySelectorAll('.panel').forEach(p => p.classList.add('hidden')); if (!keep) planting = null; panel = null; }
  document.querySelectorAll('.closeX').forEach(b => b.onclick = () => { Sound.play('click', 0.5); closePanels(); });
  $('packBtn').onclick = () => { planting = null; openPanel('pack', 'seeds'); }; $('bookBtn').onclick = () => openPanel('book'); $('questBtn').onclick = () => openPanel('quest'); $('setBtn').onclick = () => openPanel('set');
  const back = () => { try { if (inHub && window.parent.history) window.parent.history.back(); } catch (e) { } };
  $('hubBtn').onclick = back; $('menuHub').onclick = back;

  // Seed Storage: all 650 seeds, free, as many as you like
  const PER = 60;
  function boothList() { const q = boothQ.trim().toLowerCase(); const L = []; for (let i = 0; i < Seeds.BASE; i++) if (!q || Seeds.baseName(i).toLowerCase().includes(q)) L.push(i); return L; }
  function paintBooth() {
    const L = boothList(), pages = Math.max(1, Math.ceil(L.length / PER)); boothPage = Math.min(boothPage, pages - 1);
    const part = L.slice(boothPage * PER, boothPage * PER + PER);
    $('boothGrid').innerHTML = part.length ? part.map(i => { const k = String(i), have = S.pack[k] || 0; return `<div class="item" data-k="${k}">${pic(k)}<b>${esc(Seeds.baseName(i))}</b><small>${have ? 'You have ' + have : 'Seed ' + (i + 1)}</small><span class="two"><button data-take="1">Take 1</button><button data-take="10">Take 10</button></span></div>`; }).join('') : '<p class="empty">No seed has that name.</p>';
    $('boothPages').innerHTML = pages > 1 ? `<button id="bpPrev" ${boothPage ? '' : 'disabled'}>Back</button><span>Page ${boothPage + 1} of ${pages} (${L.length} seeds)</span><button id="bpNext" ${boothPage < pages - 1 ? '' : 'disabled'}>Next</button>` : `<span>${L.length} seeds</span>`;
    if ($('bpPrev')) { $('bpPrev').onclick = () => { boothPage--; paintBooth(); $('boothGrid').scrollTop = 0; }; $('bpNext').onclick = () => { boothPage++; paintBooth(); $('boothGrid').scrollTop = 0; }; }
    fillPics($('boothGrid'));
  }
  $('boothSearch').oninput = e => { boothQ = e.target.value; boothPage = 0; paintBooth(); };
  $('boothGrid').onclick = e => { const b = e.target.closest('button[data-take]'); if (!b) return; const k = b.closest('.item').dataset.k, n = +b.dataset.take; give(k, n); Sound.play('take', 0.8); Save.changed(); b.closest('.item').querySelector('small').textContent = 'You have ' + S.pack[k]; toast('Took ' + n + ' ' + Seeds.baseName(+k) + ' seed' + (n > 1 ? 's' : '') + '.'); };

  // your bag: seeds (plant them, or throw them away), fruits you picked, and statues to put up on your plot
  const byName = o => Object.keys(o).sort((a, b) => Seeds.fruit(a).name.localeCompare(Seeds.fruit(b).name));
  let sureK = null;
  function paintPack() {
    if (planting != null) packTab = 'seeds';
    document.querySelectorAll('#packTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === packTab));
    const n = o => Object.values(o).reduce((a, b) => a + b, 0);
    $('packCount').textContent = packTab === 'seeds' ? (total() ? total() + ' seeds' : '') : packTab === 'fruits' ? (n(S.fruits) ? n(S.fruits) + ' fruits' : '') : packTab === 'drinks' ? (n(S.drinks) ? n(S.drinks) + ' drinks' : '') : (n(S.statues) ? n(S.statues) + ' statues' : '');
    let html = '', hint = '';
    if (packTab === 'seeds') {
      hint = planting != null ? 'Pick a seed to plant in this bed.' : 'Your seeds. Roll up to an empty bed on your plot to plant one, or to your combiner to mix them.';
      const L = byName(S.pack);
      html = L.length ? L.map(k => { const f = Seeds.fruit(k); return `<div class="item" data-k="${esc(k)}">${pic(k)}<b>${esc(f.name)}</b><small>${f.gen ? 'Mix ' + f.gen + ' of ' + Seeds.MAX_MIX : 'Base seed'} &middot; x${S.pack[k]}</small>${planting != null ? '<span class="two"><button data-a="plant" class="pri">Plant</button></span>' : `<span class="two"><button data-a="throw1">Throw 1 away</button><button data-a="throwAll"${sureK === k ? ' class="warn"' : ''}>${sureK === k ? 'Sure? Tap again' : 'Throw all'}</button></span>`}</div>`; }).join('')
        : '<p class="empty">No seeds yet. Roll over to the Seed Storage booth on the middle island. They are all free.</p>';
    } else if (packTab === 'fruits') {
      hint = 'Fruits you picked. Take them to the Statue Maker on the middle island to turn one into a statue.';
      const L = byName(S.fruits);
      html = L.length ? L.map(k => `<div class="item" data-k="${esc(k)}">${pic(k)}<b>${esc(Seeds.fruit(k).name)}</b><small>x${S.fruits[k]}</small><span class="two"><button data-a="eat">Throw 1 away</button></span></div>`).join('') : '<p class="empty">No fruits yet. Grow a plant and pick its fruits.</p>';
    } else if (packTab === 'drinks') {
      hint = 'Smoothies from the Fruit Blender. A drink lasts ' + Drinks.TIME + ' seconds. Drinking a new one ends the last one.';
      const L = Object.keys(S.drinks).sort((a, b) => Drinks.name(a).localeCompare(Drinks.name(b)));
      html = L.length ? L.map(d => `<div class="item" data-k="${esc(d)}"><img src="${Drinks.pic(d)}" alt=""><b>${esc(Drinks.name(d))}</b><small>${esc(Drinks.what(d))} &middot; x${S.drinks[d]}</small><span class="two"><button data-a="drink" class="pri">Drink</button><button data-a="dthrow">Throw 1 away</button></span></div>`).join('') : '<p class="empty">No drinks yet. Blend some fruits at the Fruit Blender on the middle island.</p>';
    } else {
      const here = onMyPlot();
      hint = here ? 'Tap Put up to see the statue in front of you, then pick its size and place it.' : 'Go to your own plot to put a statue up.';
      const L = byName(S.statues);
      html = L.length ? L.map(k => `<div class="item" data-k="${esc(k)}">${pic(k)}<b>${esc(Seeds.fruit(k).name)} statue</b><small>x${S.statues[k]}</small><span class="two"><button data-a="place" class="pri"${here ? '' : ' disabled'}>Put up</button></span><span class="two"><button data-a="sthrow1">Throw 1 away</button><button data-a="sthrowAll">${sureK === 'st:' + k ? 'Sure? Tap again' : 'Throw all'}</button></span></div>`).join('') : '<p class="empty">No statues yet. Make one at the Statue Maker from a fruit you picked.</p>';
    }
    $('packHint').textContent = hint; $('packGrid').innerHTML = html; fillPics($('packGrid'));
  }
  document.querySelectorAll('#packTabs button').forEach(b => b.onclick = () => { if (planting != null && b.dataset.t !== 'seeds') planting = null; packTab = b.dataset.t; sureK = null; Sound.play('click', 0.4); paintPack(); $('packGrid').scrollTop = 0; });
  $('packGrid').onclick = e => {
    const b = e.target.closest('button[data-a]'); if (!b) return; const k = b.closest('.item').dataset.k, a = b.dataset.a;
    if (a === 'plant' && planting != null) { if (plant(planting, k)) { closePanels(); toast('Planted ' + Seeds.fruit(k).name + '.'); } return; }
    if (a === 'throw1') { take(k); sureK = null; Sound.play('click', 0.5); Save.changed(); paintPack(); return; }
    if (a === 'throwAll') { if (sureK !== k) { sureK = k; paintPack(); return; } delete S.pack[k]; sureK = null; Sound.play('click', 0.5); Save.changed(); paintPack(); toast('Threw away every ' + Seeds.fruit(k).name + ' seed.'); return; }
    if (a === 'eat') { if (S.fruits[k] && --S.fruits[k] <= 0) delete S.fruits[k]; Save.changed(); paintPack(); return; }
    if (a === 'place') { startPlacing(k); return; }
    if (a === 'drink') { drink(k); return; }
    if (a === 'dthrow') { if (S.drinks[k] && --S.drinks[k] <= 0) delete S.drinks[k]; Sound.play('click', 0.5); Save.changed(); paintPack(); return; }
    if (a === 'sthrow1') { if (S.statues[k] && --S.statues[k] <= 0) delete S.statues[k]; sureK = null; Sound.play('click', 0.5); Save.changed(); paintPack(); return; }
    if (a === 'sthrowAll') { if (sureK !== 'st:' + k) { sureK = 'st:' + k; paintPack(); return; } delete S.statues[k]; sureK = null; Sound.play('click', 0.5); Save.changed(); paintPack(); toast('Threw away every ' + Seeds.fruit(k).name + ' statue.'); return; }
  };

  // the Statue Maker: one picked fruit in, a marble statue of it out
  function paintCarve() {
    const L = byName(S.fruits);
    $('carveGrid').innerHTML = L.length ? L.map(k => `<div class="item" data-k="${esc(k)}">${pic(k)}<b>${esc(Seeds.fruit(k).name)}</b><small>You have ${S.fruits[k]}</small><span class="two"><button data-a="carve" class="pri">Make a statue</button></span></div>`).join('') : '<p class="empty">Pick some fruits from your plants first. Each statue takes one fruit.</p>';
    fillPics($('carveGrid'));
  }
  $('carveGrid').onclick = e => {
    const b = e.target.closest('button[data-a=carve]'); if (!b) return; const k = b.closest('.item').dataset.k; if (!S.fruits[k]) return;
    if (--S.fruits[k] <= 0) delete S.fruits[k]; S.statues[k] = (S.statues[k] || 0) + 1; S.stats.carve = (S.stats.carve || 0) + 1; Save.changed();
    World.carveGo(Seeds.fruit(k).pal[0]); Sound.play('combine', 0.7); closePanels();
    toast('Carving a ' + Seeds.fruit(k).name + ' statue. It is in your bag under Statues.');
  };

  // ---------- statues on the plots ----------
  // a statue's spot is kept in its plot's own frame (so it stays put whichever plot you get in a server)
  const decoShown = World.plots.map(() => []); // per plot: [{ obj, box, d }]
  const plotDeco = World.plots.map(() => []);
  function decoWorld(d, pi = me.plot) { return World.toWorld(World.plots[pi], d.x, d.z); }
  function onMyPlot() { return !!me.mesh && World.onPlot(me.plot, me.p.x, me.p.z); }
  function showDeco(pi) {
    for (const o of decoShown[pi]) { scene.remove(o.obj); Phys.remove(o.box); Fruit.dispose(o.obj); } decoShown[pi] = [];
    for (const d of plotDeco[pi]) {
      const s = d.s || 1, obj = Fruit.statue(d.k), [x, z] = decoWorld(d, pi); obj.position.set(x, 0, z); obj.rotation.y = World.plots[pi].a + d.r; obj.scale.setScalar(s); scene.add(obj);
      decoShown[pi].push({ obj, d, box: Phys.add({ x, y: 0.8 * s, z, hx: 0.5 * s, hy: 0.8 * s, hz: 0.5 * s, r: World.plots[pi].a + d.r }) });
    }
  }
  function myDecoChanged() { plotDeco[me.plot] = S.deco.slice(); showDeco(me.plot); sendBeds(); }
  // putting a statue up: a see-through copy floats in front of you until you press Place
  const SIZES = [['Small', 0.6], ['Normal', 1], ['Big', 1.5], ['Huge', 2.2]];
  let placing = null; // { k, ghost, si, ok, x, z }
  function spotFor(s) { const f = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw)), d = 1.1 + 0.55 * s; return [me.p.x + f.x * d, me.p.z + f.z * d]; }
  function spotOK(wx, wz, s) {
    const P = World.plots[me.plot], r = 0.55 * s;
    if (!onMyPlot() || !World.onPlot(me.plot, wx, wz) || !World.onPlot(me.plot, wx + r, wz) || !World.onPlot(me.plot, wx - r, wz) || !World.onPlot(me.plot, wx, wz + r) || !World.onPlot(me.plot, wx, wz - r)) return false;
    if (P.beds.some(b => Math.hypot(wx - b.x, wz - b.z) < 1.0 + r)) return false;
    if (S.deco.some(d => { const [x, z] = decoWorld(d); return Math.hypot(wx - x, wz - z) < r + 0.55 * (d.s || 1); })) return false;
    return Math.hypot(wx - World.combSpot(me.plot).x, wz - World.combSpot(me.plot).z) > 1.7 + r;
  }
  function startPlacing(k) {
    if (!S.statues[k] || !onMyPlot()) return;
    if (S.deco.length >= 40) { toast('Your plot has 40 statues. Pick one up first.'); return; }
    stopPlacing(); closePanels();
    const ghost = Fruit.statue(k); ghost.traverse(c => { if (c.isMesh) { c.material = c.material.clone(); c.material.transparent = true; c.material.opacity = 0.55; c.material.depthWrite = false; c.castShadow = false; } }); scene.add(ghost);
    placing = { k, ghost, si: 1, ok: false }; $('placeBar').classList.remove('hidden'); paintPlace(); movePlacing();
  }
  function stopPlacing() { if (!placing) return; scene.remove(placing.ghost); placing.ghost.traverse(c => { if (c.isMesh) c.material.dispose(); }); Fruit.dispose(placing.ghost); placing = null; $('placeBar').classList.add('hidden'); }
  function paintPlace() { if (!placing) return; $('placeSize').textContent = 'Size: ' + SIZES[placing.si][0]; $('placeGo').disabled = !placing.ok; }
  function movePlacing() {
    if (!placing) return; if (!onMyPlot() || !S.statues[placing.k]) { stopPlacing(); return; }
    const s = SIZES[placing.si][1], [x, z] = spotFor(s), ok = spotOK(x, z, s); placing.x = x; placing.z = z;
    placing.ghost.position.set(x, 0, z); placing.ghost.rotation.y = camYaw; placing.ghost.scale.setScalar(s);
    if (ok !== placing.ok) { placing.ok = ok; placing.ghost.traverse(c => { if (c.isMesh) { c.material.emissive && c.material.emissive.setHex(ok ? 0x000000 : 0x8a1010); } }); paintPlace(); }
  }
  $('placeSize').onclick = () => { if (!placing) return; placing.si = (placing.si + 1) % SIZES.length; placing.ok = null; Sound.play('click', 0.5); movePlacing(); paintPlace(); };
  $('placeCancel').onclick = () => { stopPlacing(); Sound.play('click', 0.4); };
  $('placeGo').onclick = () => {
    if (!placing) return; movePlacing(); if (!placing || !placing.ok) { toast('Too close to something. Find a clear spot.'); return; }
    const { k, x, z } = placing, s = SIZES[placing.si][1], P = World.plots[me.plot], dx = x - P.x, dz = z - P.z;
    const lx = dx * Math.cos(P.a) - dz * Math.sin(P.a), lz = dx * Math.sin(P.a) + dz * Math.cos(P.a);
    if (--S.statues[k] <= 0) delete S.statues[k];
    S.deco.push({ k, x: +lx.toFixed(2), z: +lz.toFixed(2), r: +(camYaw - P.a).toFixed(2), s });
    stopPlacing(); Save.changed(); myDecoChanged(); Sound.play('plant', 0.9); toast('Put up a ' + Seeds.fruit(k).name + ' statue.');
  };
  // tests: put one straight up where you stand
  function placeStatue(k, si = 1) { startPlacing(k); if (!placing) return; placing.si = si; placing.ok = null; movePlacing(); $('placeGo').onclick(); }
  function nearStatue() { let best = -1, bd = 1.6; S.deco.forEach((d, i) => { const [x, z] = decoWorld(d), dd = Math.hypot(me.p.x - x, me.p.z - z) - 0.55 * ((d.s || 1) - 1); if (dd < bd) { bd = dd; best = i; } }); return best; }
  function liftStatue(i) { const d = S.deco[i]; if (!d) return; S.deco.splice(i, 1); S.statues[d.k] = (S.statues[d.k] || 0) + 1; Save.changed(); myDecoChanged(); Sound.play('take', 0.8); toast('The ' + Seeds.fruit(d.k).name + ' statue is back in your bag.'); }
  const cleanDeco = a => Array.isArray(a) ? a.filter(d => d && Seeds.isKey(d.k) && isFinite(d.x) && isFinite(d.z)).slice(0, 40).map(d => ({ k: d.k, x: Math.max(-14, Math.min(14, +d.x)), z: Math.max(-14, Math.min(14, +d.z)), r: +d.r || 0, s: Math.max(0.5, Math.min(2.5, +d.s || 1)) })) : [];

  // the combiner: 2 to 10 seeds in, one new seed rolls out onto the tray
  const combKey = () => S.comb.length ? Seeds.combine(S.comb) : null;
  const showComb = () => World.setCombSeeds(me.plot, S.comb.map(k => Seeds.fruit(k).pal[0]));
  function addComb(k) {
    if (S.comb.length >= 10) { toast('The combiner holds 10 seeds.'); return false; }
    if (Seeds.depth(k) + 1 > Seeds.MAX_MIX) { toast('That seed was already mixed ' + Seeds.MAX_MIX + ' times. It can\'t be mixed again.'); return false; }
    if (!take(k)) return false; S.comb.push(k); Sound.play('click', 0.7); Save.changed(); showComb(); return true;
  }
  function paintComb() {
    const key = combKey(), ok = key && Seeds.isKey(key), f = ok && Seeds.fruit(key);
    $('combSlots').innerHTML = Array.from({ length: 10 }, (_, i) => S.comb[i] ? `<div class="slot full" data-i="${i}">${pic(S.comb[i])}</div>` : '<div class="slot"></div>').join('');
    $('combOut').innerHTML = S.out ? `${pic(S.out)}<div><b>${esc(Seeds.fruit(S.out).name)}</b><small>Your new seed is on the tray. Roll up to the tray to take it.</small></div>`
      : f ? `${pic(key)}<div><b>${esc(f.name)}</b><small>${esc(Seeds.recipe(key))}</small>${f.gen ? '<small>Mix ' + f.gen + ' of ' + Seeds.MAX_MIX + '</small>' : ''}${S.book[key] ? '<em>You have grown this one</em>' : '<em class="new">A fruit you have not grown yet</em>'}</div>`
      : key ? '<p class="empty">Those seeds were mixed too many times to mix again.</p>' : '<p class="empty">Put 2 to 10 seeds in. The same seed can go in many times. Mixed seeds can be mixed again, up to ' + Seeds.MAX_MIX + ' times. Tap a seed in a slot to take it back out.</p>';
    $('combGo').disabled = !f || S.comb.length < 2 || !!S.out;
    const L = Object.keys(S.pack).sort((a, b) => Seeds.fruit(a).name.localeCompare(Seeds.fruit(b).name));
    $('combPack').innerHTML = L.length ? L.map(k => `<button class="chip" data-k="${esc(k)}">${pic(k)}<span>${esc(Seeds.fruit(k).name)}</span><small>x${S.pack[k]}</small></button>`).join('') : '<p class="empty">No seeds. Take some from the Seed Storage booth.</p>';
    fillPics($('combPanel')); showComb();
  }
  $('combSlots').onclick = e => { const s = e.target.closest('.slot.full'); if (!s) return; const i = +s.dataset.i, k = S.comb[i]; S.comb.splice(i, 1); give(k); Sound.play('click', 0.5); Save.changed(); paintComb(); };
  $('combPack').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; if (addComb(b.dataset.k)) paintComb(); };
  $('combGo').onclick = () => {
    const key = combKey(); if (!key || !Seeds.isKey(key) || S.comb.length < 2 || S.out) return; const f = Seeds.fruit(key);
    S.comb = []; S.out = key; Sound.play('combine', 0.9); World.burst(me.plot, f.pal[1]); showComb(); Save.changed(); closePanels();
    const pl = me.plot; setTimeout(() => { if (S.out === key) World.showOutSeed(pl, f.pal[0]); }, 900);
    toast('The combiner is making a ' + f.name + ' seed. Take it from the tray.');
  };
  function takeOut() { if (!S.out) return; const k = S.out; give(k); S.out = null; World.showOutSeed(me.plot, null); Sound.play('take', 0.9); Save.changed(); toast('Took the ' + Seeds.fruit(k).name + ' seed. It is in your seeds.'); }
  $('combClear').onclick = () => { for (const k of S.comb) give(k); S.comb = []; Save.changed(); paintComb(); };

  // ---------- the Fruit Blender: 1 to 3 picked fruits make a smoothie ----------
  let blendIn = [];
  const leftOf = k => (S.fruits[k] || 0) - blendIn.filter(x => x === k).length;
  function paintBlend() {
    $('blendSlots').innerHTML = Array.from({ length: 3 }, (_, i) => blendIn[i] ? `<div class="slot full" data-i="${i}">${pic(blendIn[i])}</div>` : '<div class="slot"></div>').join('');
    const d = blendIn.length ? Drinks.blend(blendIn) : null;
    $('blendOut').innerHTML = d ? `<img src="${Drinks.pic(d)}" alt=""><div><b>${esc(Drinks.name(d))}</b><small>${esc(Drinks.what(d))}</small><small>Lasts ${Drinks.TIME} seconds</small></div>`
      : '<p class="empty">Put 1 to 3 fruits in. What the smoothie does comes from the fruits: try Lunar, Comet, Solar or Zenith fruits and see.</p>';
    $('blendGo').disabled = !d;
    const L = byName(S.fruits).filter(k => leftOf(k) > 0);
    $('blendPack').innerHTML = L.length ? L.map(k => `<button class="chip" data-k="${esc(k)}">${pic(k)}<span>${esc(Seeds.fruit(k).name)}</span><small>x${leftOf(k)}</small></button>`).join('') : '<p class="empty">' + (blendIn.length ? 'No more fruits.' : 'No fruits. Pick some from your plants first.') + '</p>';
    fillPics($('blendPanel'));
  }
  $('blendSlots').onclick = e => { const s = e.target.closest('.slot.full'); if (!s) return; blendIn.splice(+s.dataset.i, 1); Sound.play('click', 0.5); paintBlend(); };
  $('blendPack').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; if (blendIn.length >= 3) { toast('The blender takes 3 fruits at most.'); return; } if (leftOf(b.dataset.k) <= 0) return; blendIn.push(b.dataset.k); Sound.play('click', 0.5); paintBlend(); };
  $('blendClear').onclick = () => { blendIn = []; paintBlend(); };
  $('blendGo').onclick = () => {
    if (!blendIn.length || blendIn.some(k => leftOf(k) < 0)) return; const d = Drinks.blend(blendIn);
    for (const k of blendIn) if (--S.fruits[k] <= 0) delete S.fruits[k];
    S.drinks[d] = (S.drinks[d] || 0) + 1; S.stats.blend = (S.stats.blend || 0) + 1; Save.changed(); World.blendGo(Drinks.parse(d).col); Sound.play('combine', 0.8); closePanels();
    toast('Blending a ' + Drinks.name(d) + '. It is in your bag under Drinks.');
  };

  // ---------- drinks: what they do to your ball ----------
  const fx = { on: [], until: 0, col: [255, 255, 255] };
  const fxHas = f => fx.on.includes(f) && Date.now() < fx.until;
  const glowLight = new THREE.PointLight(0xffffff, 0, 7, 2); scene.add(glowLight);
  function drink(d) {
    const p = Drinks.parse(d); if (!p || !S.drinks[d]) return;
    if (--S.drinks[d] <= 0) delete S.drinks[d]; Save.changed();
    fx.on = p.fx; fx.col = p.col; fx.until = Date.now() + Drinks.TIME * 1000; closePanels();
    Sound.play('take', 0.9, 0.8); toast(Drinks.name(d) + ': ' + Drinks.what(d).toLowerCase() + ' for ' + Drinks.TIME + ' seconds.');
  }
  let ballR = 0.5;
  function fxTick(dt, now) {
    const live = Date.now() < fx.until; if (!live && fx.on.length) { fx.on = []; toast('Your drink wore off.'); }
    const want = fxHas('tiny') ? 0.25 : fxHas('big') ? 1.0 : 0.5;
    if (Math.abs(ballR - want) > 0.001) { const nr = ballR + (want - ballR) * Math.min(1, dt * 4); me.p.y += nr - ballR; ballR = Math.abs(nr - want) < 0.002 ? want : nr; }
    if (me.mesh) {
      me.mesh.scale.setScalar(ballR / 0.5); const m = Wardrobe.ballOf(me.mesh).material;
      if (fxHas('rainbow')) { m.emissive.setHSL((now / 1000 * 0.25) % 1, 0.9, 0.45); m.emissiveIntensity = 0.7; }
      else if (fxHas('glow')) { m.emissive.setRGB(fx.col[0] / 255, fx.col[1] / 255, fx.col[2] / 255).convertSRGBToLinear(); m.emissiveIntensity = 1.1 + Math.sin(now / 300) * 0.15; }
      else m.emissiveIntensity = 0;
    }
    const gl = fxHas('glow') || fxHas('rainbow'); glowLight.intensity = gl ? 2.2 : 0;
    if (gl && me.mesh) { glowLight.position.copy(me.p); glowLight.color.copy(Wardrobe.ballOf(me.mesh).material.emissive); }
    const left = Math.max(0, Math.ceil((fx.until - Date.now()) / 1000));
    $('fxShow').textContent = live && fx.on.length ? fx.on.map(f => Drinks.FX[f].adj).join(', ') + ' ' + left + ' s' : '';
  }

  // ---------- Mib's orders: a visitor asks for a fruit, and you work out which seeds make it ----------
  function newOrder() {
    const done = S.done || 0, n = Math.min(4, 2 + Math.floor(done / 4)), parts = new Set();
    while (parts.size < n) parts.add(String(Math.floor(Math.random() * Seeds.BASE)));
    const p = [...parts], k = Seeds.combine(p); S.order = { k, p: p.sort((a, b) => +a - +b), h: 0 }; Save.changed(); World.alienWant(Seeds.fruit(k).pal[0]);
  }
  // Mib takes any fruit mixed once from seeds of the same fruit families (user, 2026-12-24: "just the families"), any space kind
  const famSig = k => Seeds.isBase(k) || Seeds.depth(k) !== 1 ? null : Seeds.children(k).map(c => Seeds.famOf(+c)).sort().join('|');
  function orderFruit(o) { if (S.fruits[o.k]) return o.k; const sig = famSig(o.k); return Object.keys(S.fruits).find(k => S.fruits[k] > 0 && famSig(k) === sig) || null; }
  function paintAlien() {
    if (!S.order) newOrder(); const o = S.order, f = Seeds.fruit(o.k), got = orderFruit(o);
    $('alienDone').textContent = (S.done || 0) + (S.done === 1 ? ' order done' : ' orders done');
    // the first seed's family is always shown; every hint shows the next hidden seed's family
    const seeds = o.p.map((k, i) => { const open = i === 0 || o.h >= i, fam = Seeds.famOf(+k);
      return open ? `<div class="chip">${pic(k)}<span>Any ${esc(fam)} seed</span><small>Like ${esc(Seeds.baseName(+k))}</small></div>` : `<div class="chip unknown"><i>?</i><span>A secret seed</span><small>Use a hint</small></div>`; }).join('');
    $('orderBox').innerHTML = `<div class="out">${pic(o.k)}<div><b>${esc(f.name)}</b><small>Mib wants a fruit like this: a mix of ${o.p.length} seeds, one from each of these fruit families. Any space kind counts.</small>${got ? '<em class="new">You have a ' + esc(Seeds.fruit(got).name) + '. Give it to Mib.</em>' : '<em>Mix the seeds in your combiner, grow it, and bring one here.</em>'}</div></div><p class="hint">The seeds that make it:</p><div class="chips">${seeds}</div>`;
    const hidden = o.p.length - 1 - o.h; $('orderHint').disabled = hidden <= 0; $('orderHint').textContent = hidden > 0 ? 'Hint' : 'No more hints';
    $('orderGive').disabled = !got; fillPics($('alienPanel'));
  }
  $('orderHint').onclick = () => { if (!S.order) return; S.order.h++; Save.changed(); Sound.play('click', 0.5); paintAlien(); };
  let skipSure = false;
  $('orderSkip').onclick = () => { if (!skipSure) { skipSure = true; $('orderSkip').textContent = 'Sure? Tap again'; return; } skipSure = false; $('orderSkip').textContent = 'Ask for another'; newOrder(); Sound.play('click', 0.5); paintAlien(); };
  $('orderGive').onclick = () => {
    const o = S.order, k = o && orderFruit(o); if (!k) return; const f = Seeds.fruit(k);
    if (--S.fruits[k] <= 0) delete S.fruits[k]; S.done = (S.done || 0) + 1;
    const d = Drinks.gift(); S.drinks[d] = (S.drinks[d] || 0) + 1; S.order = null; newOrder();
    World.alienHappy(); Sound.play('discover', 0.9); closePanels();
    toast('Mib loved the ' + f.name + ' and gave you a ' + Drinks.name(d) + '. Mib has a new order.');
  };

  // ---------- secret seeds hidden round the islands (giggle's idea, 2026-12-25) ----------
  // four lie in the world; the fifth is the reward for finding the other four
  const SECRETS = [
    { id: 's1', key: String(26 * 25 + 1), hint: 'Where the seeds are stored, look round the back.' },
    { id: 's2', key: String(27 * 25 + 11), hint: 'Past the Statue Maker, close to the edge of the middle island.' },
    { id: 's3', key: String(28 * 25 + 24), hint: 'On a garden island far across from yours, behind its back fence.' },
    { id: 's4', key: String(29 * 25 + 13), hint: 'Beside the fence of a garden island, away from its bridge.' }
  ], STARHEART = String(30 * 25 + 9);
  const spots = World.secretSpots(); SECRETS.forEach((s, i) => { s.spot = spots[i]; s.obj = World.addSecret(spots[i][0], spots[i][1], Seeds.fruit(s.key).pal[0]); });
  const secretsFound = () => SECRETS.filter(s => S.secrets[s.id]).length;
  function showSecrets() { SECRETS.forEach(s => { World.secrets[s.obj].g.visible = !S.secrets[s.id]; }); }
  function secretTick() {
    for (const s of SECRETS) if (!S.secrets[s.id] && Math.hypot(me.p.x - s.spot[0], me.p.z - s.spot[1]) < 0.75 + ballR && me.p.y < 2.5) {
      S.secrets[s.id] = 1; give(s.key); Save.changed(); showSecrets(); Sound.play('discover', 1); paintQuestBtn();
      toast('You found a secret seed: ' + Seeds.baseName(+s.key) + '! It is in your seeds. ' + secretsFound() + ' of ' + SECRETS.length + ' found.');
    }
  }

  // ---------- quests ----------
  const bookN = () => Object.keys(S.book).length, maxGen = () => Object.keys(S.book).reduce((m, k) => Math.max(m, Seeds.depth(k)), 0);
  const QUESTS = [
    { id: 'grow1', name: 'Grow your first fruit', goal: 1, val: bookN, gift: 1 },
    { id: 'book10', name: 'Find 10 different fruits', goal: 10, val: bookN, gift: 1 },
    { id: 'book50', name: 'Find 50 different fruits', goal: 50, val: bookN, gift: 2 },
    { id: 'book150', name: 'Find 150 different fruits', goal: 150, val: bookN, gift: 3 },
    { id: 'mix3', name: 'Grow a Mutant fruit (mixed 3 times)', goal: 1, val: () => maxGen() >= 3 ? 1 : 0, gift: 1 },
    { id: 'mix5', name: 'Grow an Ultimate fruit (mixed 5 times)', goal: 1, val: () => maxGen() >= 5 ? 1 : 0, gift: 3 },
    { id: 'mib1', name: 'Finish an order for Mib', goal: 1, val: () => S.done || 0, gift: 1 },
    { id: 'mib10', name: 'Finish 10 orders for Mib', goal: 10, val: () => S.done || 0, gift: 2 },
    { id: 'mib25', name: 'Finish 25 orders for Mib', goal: 25, val: () => S.done || 0, gift: 3 },
    { id: 'statue', name: 'Make a statue and put it up on your plot', goal: 1, val: () => S.deco.length ? 1 : 0, gift: 1 },
    { id: 'blend5', name: 'Blend 5 smoothies', goal: 5, val: () => S.stats.blend || 0, gift: 1 },
    { id: 'secret4', name: 'Find the 4 secret seeds hidden on the islands', goal: 4, val: secretsFound, seed: STARHEART }
  ];
  const canClaim = q => !S.quests[q.id] && q.val() >= q.goal;
  function paintQuestBtn() { const n = S ? QUESTS.filter(canClaim).length : 0; $('questBtn').textContent = n ? 'Quests (' + n + ')' : 'Quests'; $('questBtn').classList.toggle('pri', n > 0); }
  function paintQuests() {
    const done = QUESTS.filter(q => S.quests[q.id]).length; $('questCount').textContent = done + ' of ' + QUESTS.length + ' done';
    const reward = q => q.seed ? 'A secret seed nobody can find' : q.gift > 1 ? q.gift + ' smoothies from Mib' : 'A smoothie from Mib';
    const rows = QUESTS.map(q => { const v = Math.min(q.goal, q.val()), c = canClaim(q), got = S.quests[q.id];
      return `<div class="quest${got ? ' got' : ''}" data-q="${q.id}"><div><b>${esc(q.name)}</b><small>${got ? 'Done' : v + ' / ' + q.goal} &middot; Reward: ${reward(q)}</small><div class="bar"><i style="width:${Math.round(v / q.goal * 100)}%"></i></div></div>${got ? '' : `<button data-a="claim"${c ? ' class="pri"' : ' disabled'}>Claim</button>`}</div>`; }).join('');
    const hints = SECRETS.map((s, i) => `<div class="quest${S.secrets[s.id] ? ' got' : ''}"><div><b>Secret seed ${i + 1}${S.secrets[s.id] ? ': ' + esc(Seeds.baseName(+s.key)) : ''}</b><small>${S.secrets[s.id] ? 'Found' : 'Hint: ' + esc(s.hint)}</small></div></div>`).join('');
    $('questList').innerHTML = rows + '<p class="hint">Secret seeds glow and sparkle. Roll over one to pick it up.</p>' + hints;
  }
  $('questList').onclick = e => {
    const b = e.target.closest('button[data-a=claim]'); if (!b) return; const q = QUESTS.find(x => x.id === b.closest('.quest').dataset.q); if (!q || !canClaim(q)) return;
    S.quests[q.id] = 1; let msg;
    if (q.seed) { give(q.seed); msg = 'You got the ' + Seeds.baseName(+q.seed) + ' seed. It is in your seeds.'; }
    else { const names = []; for (let k = 0; k < q.gift; k++) { const d = Drinks.gift(); S.drinks[d] = (S.drinks[d] || 0) + 1; names.push(Drinks.name(d)); } msg = 'Mib sent you ' + names.join(', ') + '. They are in your bag under Drinks.'; }
    Save.changed(); Sound.play('discover', 0.8); paintQuests(); paintQuestBtn(); toast(msg);
  };

  // the fruit book: every fruit you have grown
  function paintBook() {
    const L = Object.keys(S.book).sort((a, b) => S.book[b].t - S.book[a].t);
    $('bookCount').textContent = L.length ? L.length + (L.length === 1 ? ' fruit' : ' fruits') : '';
    $('bookGrid').innerHTML = L.length ? L.map(k => { const f = Seeds.fruit(k); return `<div class="item" data-k="${esc(k)}">${pic(k)}<b>${esc(f.name)}</b><small>Picked ${S.book[k].n}</small></div>`; }).join('') : '<p class="empty">Grow a fruit and it shows up here.</p>';
    fillPics($('bookGrid'));
  }
  $('bookGrid').onclick = e => { const it = e.target.closest('.item'); if (!it) return; showFruit(it.dataset.k, false); };
  function showFruit(k, isNew, n) {
    const f = Seeds.fruit(k); bookSel = k;
    $('cardTag').textContent = isNew ? 'New fruit' : 'Fruit book';
    $('cardName').textContent = f.name; $('cardLine').textContent = f.line ? '"' + f.line + '"' : ''; $('cardRecipe').textContent = f.gen ? Seeds.recipe(k) : '';
    $('cardInfo').textContent = isNew ? 'You picked ' + n + '. Its seed is back in your seeds.' : 'Picked ' + (S.book[k] ? S.book[k].n : 0) + ' so far.';
    $('cardPic').src = Thumbs.get(k); $('card').classList.remove('hidden');
  }
  function discover(k, n) { Sound.play('discover', 0.9); showFruit(k, true, n); }
  $('cardClose').onclick = () => { Sound.play('click', 0.5); $('card').classList.add('hidden'); };
  $('cardSeed').onclick = () => { give(bookSel); Save.changed(); Sound.play('take', 0.8); toast('Added a ' + Seeds.fruit(bookSel).name + ' seed to your seeds.'); };

  // settings
  function paintSet() {
    document.querySelectorAll('#qRow button').forEach(b => b.classList.toggle('on', b.dataset.q === settings.q));
    $('musicVol').value = Sound.vol.music; $('sfxVol').value = Sound.vol.sfx; $('saveState').textContent = Save.status;
  }
  document.querySelectorAll('#qRow button').forEach(b => b.onclick = () => { settings.q = b.dataset.q; localStorage.setItem('garden.settings', JSON.stringify(settings)); paintSet(); $('qNote').textContent = 'Reopen the garden to use the new graphics.'; });
  $('musicVol').oninput = e => Sound.set({ music: +e.target.value }); $('sfxVol').oninput = e => Sound.set({ sfx: +e.target.value });
  $('leaveBtn').onclick = () => { closePanels(); leaveWorld(); };

  // ---------- top bar ----------
  function paintTop() { const n = S ? Object.keys(S.book).length : 0; $('found').textContent = n + (n === 1 ? ' fruit found' : ' fruits found'); }
  function paintOnline() { $('online').textContent = Net.role === 'solo' ? 'Playing on your own' : (others.size + 1) + ' in this garden'; }
  let toastT = 0; function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2800); }

  // ---------- players ----------
  function spawnAtHome() { const P = World.plots[me.plot]; const [x, z] = World.toWorld(P, 0, -7.6); me.p.set(x, 1.2, z); me.v.set(0, 0, 0); camYaw = Math.atan2(-(P.x - x), -(P.z - z)); camTarget.copy(me.p); }
  function setOwner(pi, name) { World.setPlotName(pi, name); }
  function cleanBeds(a) { const out = Array(BEDS).fill(null); if (!Array.isArray(a)) return out; const now = Date.now(); for (let i = 0; i < BEDS; i++) { const b = a[i]; if (Array.isArray(b) && Seeds.isKey(b[0])) out[i] = { k: b[0], at: now - Math.max(0, Math.min(1e9, +b[1] || 0)), took: Math.max(0, Math.min(99, +b[2] || 0)) }; } return out; }
  const bedsMsg = () => S.beds.slice(0, BEDS).map(b => b ? [b.k, Date.now() - b.at, b.took || 0] : null);
  function addOther(id, d) {
    let o = others.get(id); if (o) scene.remove(o.mesh);
    o = { name: String(d.name || 'Player').replace(/[<>]/g, '').slice(0, 16), c1: d.c1, c2: d.c2, w: Wardrobe.clean(d.w), plot: d.plot, tp: null };
    o.mesh = playerMesh(o.c1, o.c2, o.w); o.mesh.add(o.tag = nameTag(o.name)); tagUp(o); o.mesh.visible = false; scene.add(o.mesh); others.set(id, o);
    if (o.plot >= 0 && o.plot < World.NPLOT) { setOwner(o.plot, o.name); plotBeds[o.plot] = cleanBeds(d.beds); plotDeco[o.plot] = cleanDeco(d.deco); showDeco(o.plot); }
    paintOnline();
  }
  const tagUp = o => { if (o.tag) o.tag.position.y = o.w && o.w.hat !== 'none' ? 1.45 : 1.1; };
  // someone changed their look in the wardrobe
  function lookOther(id, m) {
    const o = others.get(id); if (!o) return; const w = Wardrobe.clean(m.w); if (!w) return;
    o.w = w; if (okCol(m.c1)) o.c1 = m.c1; if (okCol(m.c2)) o.c2 = m.c2;
    const old = o.mesh; o.mesh = playerMesh(o.c1, o.c2, o.w); o.mesh.position.copy(old.position); o.mesh.visible = old.visible; old.remove(o.tag); o.mesh.add(o.tag); tagUp(o); scene.remove(old); scene.add(o.mesh);
  }
  function dropOther(id) {
    const o = others.get(id); if (!o) return; scene.remove(o.mesh); others.delete(id);
    if (o.plot >= 0 && o.plot < World.NPLOT && o.plot !== me.plot) { setOwner(o.plot, null); plotBeds[o.plot] = Array(BEDS).fill(null); plotDeco[o.plot] = []; showDeco(o.plot); }
    paintOnline();
  }

  // ---------- networking (PeerJS, the same server system as Horizons and Gulper Night) ----------
  Net.role = 'off';
  const plotOf = new Map(); // keeper: id -> plot ('host' is the keeper)
  function freePlot() { const used = new Set(plotOf.values()); for (let i = 0; i < World.NPLOT; i++) if (!used.has(i)) return i; return -1; }
  function sendBeds() { if (Net.role === 'guest') Net.toKeeper({ t: 'beds', beds: bedsMsg(), deco: S.deco }); else if (Net.role === 'keeper') Net.toAll({ t: 'beds', id: 'host', beds: bedsMsg(), deco: S.deco }); }
  const hello = () => ({ name: myName(), ...myCols(), w: Wardrobe.look(), beds: bedsMsg(), deco: S.deco });
  Net.on({
    join() { },
    leave(id) { plotOf.delete(id); dropOther(id); Net.toAll({ t: 'leave', id }); },
    closed() { for (const id of [...others.keys()]) dropOther(id); Net.leave(); toast('Reconnecting...'); setTimeout(() => connect(true), 800 + Math.random() * 1200); },
    message(from, m) {
      if (!m || typeof m !== 'object') return;
      if (Net.role === 'keeper') {
        if (m.t === 'hi') {
          let pl = plotOf.get(from); if (pl == null) pl = freePlot();
          if (pl < 0) { Net.toOne(from, { t: 'full' }); Net.drop(from); return; }
          plotOf.set(from, pl);
          const players = { host: { ...hello(), plot: me.plot } };
          for (const [id, o] of others) players[id] = { name: o.name, c1: o.c1, c2: o.c2, w: o.w, plot: o.plot, beds: plotBeds[o.plot].map(b => b ? [b.k, Date.now() - b.at, b.took || 0] : null), deco: plotDeco[o.plot] };
          Net.toOne(from, { t: 'welcome', you: pl, id: from, players });
          const d = { name: m.name, c1: m.c1, c2: m.c2, w: m.w, plot: pl, beds: m.beds, deco: cleanDeco(m.deco) };
          addOther(from, d); Net.toAll({ t: 'join', id: from, d }, from);
        } else if (m.t === 'st') { const o = others.get(from); if (o && Array.isArray(m.p)) o.tp = (o.tp || new THREE.Vector3()).set(+m.p[0] || 0, +m.p[1] || 0, +m.p[2] || 0); }
        else if (m.t === 'beds') { const o = others.get(from); if (o) { plotBeds[o.plot] = cleanBeds(m.beds); const dc = cleanDeco(m.deco); if (JSON.stringify(dc) !== JSON.stringify(plotDeco[o.plot])) { plotDeco[o.plot] = dc; showDeco(o.plot); } Net.toAll({ t: 'beds', id: from, beds: m.beds, deco: dc }, from); } }
        else if (m.t === 'look') { lookOther(from, m); const o = others.get(from); if (o) Net.toAll({ t: 'look', id: from, w: o.w, c1: o.c1, c2: o.c2 }, from); }
        return;
      }
      if (m.t === 'welcome') {
        Net.myId = m.id; me.plot = +m.you || 0; setOwner(me.plot, myName()); plotBeds[me.plot] = S.beds.slice(0, BEDS);
        for (const [id, d] of Object.entries(m.players || {})) if (id !== m.id) addOther(id, d);
        spawnAtHome(); entered();
      } else if (m.t === 'full') { toast('This garden is full (6 players). Try another server.'); leaveWorld(); }
      else if (m.t === 'join') { if (m.id !== Net.myId) addOther(m.id, m.d); }
      else if (m.t === 'leave') dropOther(m.id);
      else if (m.t === 'look') { if (m.id !== Net.myId) lookOther(m.id, m); }
      else if (m.t === 'st') { for (const a of m.all || []) { if (a[0] === Net.myId) continue; const o = others.get(a[0]); if (o) o.tp = (o.tp || new THREE.Vector3()).set(a[1], a[2], a[3]); } }
      else if (m.t === 'beds') { const o = others.get(m.id); if (o) { plotBeds[o.plot] = cleanBeds(m.beds); const dc = cleanDeco(m.deco); if (JSON.stringify(dc) !== JSON.stringify(plotDeco[o.plot])) { plotDeco[o.plot] = dc; showDeco(o.plot); } } }
    },
  });
  let netTimer = 0;
  function netTick(dt) {
    netTimer += dt; if (netTimer < 0.1) return; netTimer = 0;
    const r2 = v => +v.toFixed(2);
    if (Net.role === 'guest') Net.toKeeper({ t: 'st', p: [r2(me.p.x), r2(me.p.y), r2(me.p.z)] });
    else if (Net.role === 'keeper' && Net.count()) {
      const all = [['host', r2(me.p.x), r2(me.p.y), r2(me.p.z)]];
      for (const [id, o] of others) if (o.tp) all.push([id, r2(o.tp.x), r2(o.tp.y), r2(o.tp.z)]);
      Net.toAll({ t: 'st', all });
    }
  }

  // ---------- menu, colours and servers ----------
  const COLS = ['#d8452e', '#e8862a', '#f0c63c', '#6fae3c', '#2e8a5a', '#2fa8b8', '#3f6fd8', '#6a4ab8', '#c04a98', '#f2f0e8', '#8a8a86', '#2a2c30'];
  const look = (() => { try { return Object.assign({ c1: '#e8862a', c2: '#2e8a5a', name: '' }, JSON.parse(localStorage.getItem('garden.look') || '{}')); } catch (e) { return { c1: '#e8862a', c2: '#2e8a5a', name: '' }; } })();
  const saveLook = () => { try { localStorage.setItem('garden.look', JSON.stringify(look)); } catch (e) { } };
  // your colours: from the wardrobe (the same as Horizons), or the old swatches if it didn't load
  const myCols = () => { const L = Wardrobe.look(); return L ? { c1: L.color, c2: L.color2 } : { c1: look.c1, c2: look.c2 }; };
  function wardrobeWorn() {
    paintSwatches();
    if (!me.mesh) return;
    const old = me.mesh; me.mesh = playerMesh(look.c1, look.c2, Wardrobe.look()); me.mesh.position.copy(old.position); scene.remove(old); scene.add(me.mesh);
    const c = myCols(), w = Wardrobe.look();
    if (Net.role === 'guest') Net.toKeeper({ t: 'look', w, ...c }); else if (Net.role === 'keeper') Net.toAll({ t: 'look', id: 'host', w, ...c });
  }
  const openWardrobe = () => { Wardrobe.open({ onWear: wardrobeWorn }); Sound.play('click', 0.5); };
  if (Wardrobe.ok) { $('sw1').parentElement.classList.add('hidden'); $('wardBtn').classList.remove('hidden'); $('wardBtn').onclick = openWardrobe; $('wardBtn2').classList.remove('hidden'); $('wardBtn2').onclick = () => { if (Wardrobe.isOpen()) Wardrobe.close(); else { closePanels(); openWardrobe(); } }; }
  function paintSwatches() {
    if (Wardrobe.ok) { Wardrobe.preview($('ballPrev')); return; }
    for (const [el, k] of [[$('sw1'), 'c1'], [$('sw2'), 'c2']]) {
      el.innerHTML = COLS.map(c => `<button class="sw${look[k] === c ? ' on' : ''}" data-c="${c}" style="background:${c}"></button>`).join('');
      el.onclick = e => { const b = e.target.closest('.sw'); if (!b) return; look[k] = b.dataset.c; saveLook(); paintSwatches(); Sound.play('click', 0.5); };
    }
    const prev = $('ballPrev'), x = prev.getContext('2d'); x.clearRect(0, 0, 64, 64);
    x.save(); x.beginPath(); x.arc(32, 32, 28, 0, PI * 2); x.clip(); x.fillStyle = look.c1; x.fillRect(0, 0, 64, 64); x.fillStyle = look.c2; x.fillRect(0, 27, 64, 10); x.fillRect(20, 0, 8, 64); x.fillRect(44, 0, 6, 64);
    const g = x.createRadialGradient(22, 20, 4, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(0.6, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.45)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.restore();
  }
  function myName() { return (account && account.name) || look.name || 'Gardener'; }
  $('nameShow').textContent = myName();
  let server = null, entering = false;
  async function connect(quiet) {
    $('menuMsg').textContent = quiet ? '' : 'Finding the garden...';
    try {
      const role = await Net.connect(server ? Servers.worldId(server.id) : null);
      Net.role = role;
      if (role === 'keeper') { plotOf.clear(); plotOf.set('host', me.plot = 0); setOwner(0, myName()); plotBeds[0] = S.beds.slice(0, BEDS); spawnAtHome(); entered(); }
      else Net.toKeeper({ t: 'hi', ...hello() });
    } catch (e) { solo(); toast("Couldn't reach the servers. Playing on your own for now."); }
  }
  function solo() { Net.role = 'solo'; me.plot = 0; setOwner(0, myName()); plotBeds[0] = S.beds.slice(0, BEDS); spawnAtHome(); entered(); }
  function entered() { for (let i = 0; i < World.NPLOT; i++) { World.setCombSeeds(i, []); World.showOutSeed(i, null); } $('menu').classList.add('hidden'); $('srvPanel').classList.add('hidden'); $('hud').classList.remove('hidden'); entering = false; paintOnline(); showComb(); World.showOutSeed(me.plot, S.out ? Seeds.fruit(S.out).pal[0] : null); plotDeco[me.plot] = S.deco.slice(); showDeco(me.plot); if (!S.order) newOrder(); World.alienWant(Seeds.fruit(S.order.k).pal[0]);  if (window.HubWarm) HubWarm.run({ renderer, scene, camera }); }
  function play(srv) {
    if (entering) return; entering = true; server = srv || null; Sound.start();
    if (me.mesh) scene.remove(me.mesh); me.mesh = playerMesh(look.c1, look.c2, Wardrobe.look()); scene.add(me.mesh); Wardrobe.close();
    if (TEST && params.has('solo')) { solo(); return; }
    connect();
  }
  function leaveWorld() {
    Net.leave(); Net.role = 'off'; for (const id of [...others.keys()]) dropOther(id);
    for (let i = 0; i < World.NPLOT; i++) { setOwner(i, null); plotBeds[i] = Array(BEDS).fill(null); plotDeco[i] = []; showDeco(i); World.setCombSeeds(i, []); World.showOutSeed(i, null); }
    if (me.mesh) { scene.remove(me.mesh); me.mesh = null; }
    $('hud').classList.add('hidden'); $('menu').classList.remove('hidden'); $('menuMsg').textContent = '';
  }
  $('playBtn').onclick = () => play(server && params.get('server') ? server : null);
  $('srvBtn').onclick = () => { $('srvPanel').classList.remove('hidden'); listServers(); };
  $('srvClose').onclick = () => $('srvPanel').classList.add('hidden');
  let srvVis = 'public';
  document.querySelectorAll('#srvVis button').forEach(b => b.onclick = () => { srvVis = b.dataset.v; document.querySelectorAll('#srvVis button').forEach(x => x.classList.toggle('on', x === b)); });
  async function listServers() {
    const box = $('srvList'); box.innerHTML = '<p class="empty">Looking for servers...</p>';
    let list = Servers.lastList(); try { list = await Servers.list(); } catch (e) { }
    box.innerHTML = '';
    const mine = Object.values(Servers.all());
    const add = (s, n, note) => { const b = document.createElement('button'); b.className = 'srv'; b.innerHTML = `<b>${esc(s.name)}</b><span>${note || (n != null ? n + ' playing' : '')}</span>`; b.onclick = () => { $('srvPanel').classList.add('hidden'); play(s); }; box.appendChild(b); };
    for (const s of mine) add(s, null, s.vis === 'public' ? 'Your server' : 'Your server, link only');
    for (const s of list) if (!mine.find(m => m.id === s.id)) add(s, s.n);
    if (!box.children.length) box.innerHTML = '<p class="empty">No servers yet. Make one below, or play in the main garden.</p>';
  }
  $('srvMake').onclick = () => {
    const name = ($('srvName').value || '').trim().replace(/[<>]/g, '').slice(0, 30) || (myName() + "'s garden");
    const s = Servers.put({ id: Servers.newId(), name, vis: srvVis, made: Date.now(), owner: myName() });
    try { navigator.clipboard.writeText(Servers.link(s.id)); toast('Server made. Its link is copied.'); } catch (e) { toast('Server made.'); }
    listServers();
  };
  setInterval(() => { if (server && Net.role === 'keeper') Servers.advertise(server, others.size + 1); }, 20000);
  if (params.get('server')) { const id = params.get('server').split('.')[0]; if (/^[a-z0-9]{6,16}$/.test(id)) { server = Servers.get(id) || Servers.put({ id, name: 'Server', vis: 'link', made: Date.now() }); $('playBtn').textContent = 'Join server'; } }
  try { Servers.warm(); } catch (e) { }
  // leave when the app goes to the background for a while, rejoin on return (like Gulper Night)
  let hiddenT = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenT = setTimeout(() => { if (Net.role === 'keeper' || Net.role === 'guest') { Net.leave(); try { Servers.lobbyLeave(true); } catch (e) { } Net.role = 'away'; } }, 15000); }
    else { clearTimeout(hiddenT); if (Net.role === 'away') { for (const id of [...others.keys()]) dropOther(id); connect(true); } }
  });

  // ---------- movement ----------
  const axis = new THREE.Vector3(), q = new THREE.Quaternion(); let wasGround = true;
  function step(dt) {
    let ix = 0, iz = 0;
    if (!panel) { if (keys.KeyW || keys.ArrowUp) iz -= 1; if (keys.KeyS || keys.ArrowDown) iz += 1; if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1; ix += joy.x; iz += joy.y; }
    const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
    const s = Math.sin(camYaw), c = Math.cos(camYaw), wx = ix * c + iz * s, wz = -ix * s + iz * c;
    const slip = fxHas('slippery'), accel = me.grounded ? (slip ? 9 : 34) : 12, max = fxHas('fast') ? 15 : 8;
    me.v.x += wx * accel * dt; me.v.z += wz * accel * dt;
    const hv = Math.hypot(me.v.x, me.v.z); if (hv > max) { me.v.x *= max / hv; me.v.z *= max / hv; }
    if (me.grounded && il < 0.05) { const f = Math.max(0, 1 - (slip ? 0.25 : 5) * dt); me.v.x *= f; me.v.z *= f; }
    me.v.y -= (fxHas('float') ? 7 : 24) * dt;
    if (jumpReq && me.grounded && !panel) { me.v.y = fxHas('jump') ? 15 : 8.2; Sound.play('jump', 0.5); }
    jumpReq = false;
    me.p.addScaledVector(me.v, dt);
    const vy = me.v.y, r = Phys.collide(me.p, me.v, ballR);
    if (r.grounded && !wasGround && performance.now() - me.lastGround > 300) Sound.play('land', 0.35);
    if (r.grounded && fxHas('bouncy') && vy < -3) { me.v.y = -vy * 0.78; r.grounded = false; }
    me.grounded = r.grounded; wasGround = me.grounded; if (me.grounded) me.lastGround = performance.now();
    if (me.p.y < -30) { spawnAtHome(); toast('You fell off the island. Back to your garden.'); }
  }

  // ---------- loop ----------
  let last = performance.now(), acc = 0, frames = 0;
  function loop(now) {
    requestAnimationFrame(loop); const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const playing = !!me.mesh && $('menu').classList.contains('hidden');
    if (playing) {
      acc += dt; while (acc > 1 / 60) { step(1 / 60); acc -= 1 / 60; }
      me.mesh.position.copy(me.p);
      const hv = Math.hypot(me.v.x, me.v.z);
      if (me.grounded && hv > 0.01) { axis.set(me.v.z, 0, -me.v.x).normalize(); q.setFromAxisAngle(axis, hv * dt / ballR); Wardrobe.roll(me.mesh, q); }
      Wardrobe.step(me.mesh, dt, me.grounded);
      Sound.loop('roll', me.grounded ? Math.min(0.6, hv / 12) : 0, 0.75 + hv / 18);
      updateCamera(dt); fxTick(dt, now); secretTick(); if ((frames & 63) === 0) paintQuestBtn();
      if (placing) { movePlacing(); action = action2 = null; actionBtn.classList.add('hidden'); actionBtn2.classList.add('hidden'); } else if ((frames & 7) === 0) { action = findAction(); actionBtn.classList.toggle('hidden', !action); if (action) { actionBtn.textContent = action.label; actionBtn.disabled = !!action.off; } actionBtn2.classList.toggle('hidden', !action2); if (action2) actionBtn2.textContent = action2.label; }
      netTick(dt);
    } else { // menu: a slow turn over the island
      const t = now / 1000 * 0.05; camera.position.set(Math.cos(t) * 62, 30, Math.sin(t) * 62); camera.lookAt(0, -2, 0); Sound.loop('roll', 0);
    }
    for (const o of others.values()) {
      if (!o.tp) continue; o.mesh.visible = true;
      const bx = o.mesh.position.x, bz = o.mesh.position.z; o.mesh.position.lerp(o.tp, Math.min(1, dt * 10));
      const mx = o.mesh.position.x - bx, mz = o.mesh.position.z - bz, l = Math.hypot(mx, mz); if (l > 0.001) { axis.set(mz, 0, -mx).normalize(); q.setFromAxisAngle(axis, l / 0.5); Wardrobe.roll(o.mesh, q); }
      Wardrobe.step(o.mesh, dt, true);
    }
    Wardrobe.update(dt, camera);
    if (S) { if (playing) plotBeds[me.plot] = S.beds.slice(0, BEDS); for (let pi = 0; pi < World.NPLOT; pi++) for (let i = 0; i < BEDS; i++) syncBed(pi, i); }
    tickFly(now); World.tick(now / 1000, dt, playing ? me.p : null); Fruit.tickLive(now / 1000, dt, playing ? me.p : null);
    renderer.render(scene, camera);
    if (++frames === 3) $('loading').classList.add('hidden');
  }
  Save.load().then(s => {
    S = s; if (!Seeds.isKey(S.out || '')) S.out = null; paintTop(); showSecrets(); paintQuestBtn(); paintSwatches(); showComb();
    requestAnimationFrame(loop);
    if (TEST) window.__g = { S: () => S, me, plant, pickFruit, digUp, placeStatue, liftStatue, openPanel, give, addComb, takeOut, Save, play, others, cam: v => { if (v) { camYaw = v[0]; camPitch = v[1]; camDist = v[2]; } return [camYaw, camPitch, camDist]; }, action: () => action, World, drink, newOrder, fx, SECRETS, QUESTS };
  });
  addEventListener('pointerdown', () => Sound.start(), { once: true });
})();
