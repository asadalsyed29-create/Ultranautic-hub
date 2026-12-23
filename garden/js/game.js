// Space Fruit Garden: the game. Camera round your plot, tapping beds / the booth / the combiner, the panels,
// planting, growing (5 seconds, user's choice), harvesting and the fruit book.
(() => {
  const $ = id => document.getElementById(id), PI = Math.PI;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // ---------- who can play: Outernautica only while it is a beta ----------
  let account = null; try { account = JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); } catch (e) { }
  const OWNER = !!account && String(account.name || '').toLowerCase() === 'outernautica';
  const params = new URLSearchParams(location.search), TEST = params.has('test') && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (!OWNER && !TEST) { $('loading').classList.add('hidden'); $('gate').classList.remove('hidden'); return; }
  if (window.parent !== window) $('hubBtn').classList.remove('hidden');

  // ---------- renderer ----------
  let settings = { q: 'medium' }; try { Object.assign(settings, JSON.parse(localStorage.getItem('garden.settings') || '{}')); } catch (e) { }
  const canvas = $('game'), renderer = new THREE.WebGLRenderer({ canvas, antialias: settings.q !== 'low', powerPreference: 'high-performance', preserveDrawingBuffer: TEST });
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = settings.q !== 'low'; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x0a0c1a, 0.0035);
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 2000);
  let composer = null, bloom = null;
  function resize() {
    const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, settings.q === 'high' ? 2 : settings.q === 'low' ? 1 : 1.5);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    if (composer) { composer.setPixelRatio(dpr); composer.setSize(w, h); }
  }
  if (settings.q === 'high' && THREE.EffectComposer) { composer = new THREE.EffectComposer(renderer); composer.addPass(new THREE.RenderPass(scene, camera)); bloom = new THREE.UnrealBloomPass(new THREE.Vector2(512, 512), 0.45, 0.5, 0.92); composer.addPass(bloom); }
  resize(); addEventListener('resize', resize);
  World.build(scene, settings.q);

  // ---------- camera: drag to turn, pinch or wheel to zoom, two fingers to move ----------
  const cam = { yaw: 0.25, pitch: 0.42, dist: 19.5, target: new THREE.Vector3(0, 0.4, 2.2), goal: null };
  function placeCam(dt) {
    if (cam.goal) { const k = 1 - Math.pow(0.002, dt); cam.target.lerp(cam.goal.t, k); cam.dist += (cam.goal.d - cam.dist) * k; cam.pitch += (cam.goal.p - cam.pitch) * k; if (cam.target.distanceTo(cam.goal.t) < 0.01 && Math.abs(cam.goal.d - cam.dist) < 0.02) cam.goal = null; }
    const c = Math.cos(cam.pitch); camera.position.set(cam.target.x + Math.sin(cam.yaw) * c * cam.dist, cam.target.y + Math.sin(cam.pitch) * cam.dist, cam.target.z + Math.cos(cam.yaw) * c * cam.dist);
    camera.lookAt(cam.target);
  }
  const ptrs = new Map(); let downAt = null, moved = 0, pinch0 = 0, mid0 = null;
  canvas.addEventListener('pointerdown', e => { Sound.start(); canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptrs.size === 1) { downAt = { x: e.clientX, y: e.clientY, t: performance.now() }; moved = 0; } else { downAt = null; const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); mid0 = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; } });
  canvas.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if (ptrs.size === 1) { cam.goal = null; cam.yaw -= dx * 0.006; cam.pitch = Math.max(0.18, Math.min(1.35, cam.pitch + dy * 0.005)); }
    else if (ptrs.size === 2) { cam.goal = null; const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (pinch0) cam.dist = Math.max(3, Math.min(34, cam.dist * pinch0 / d)); pinch0 = d;
      if (mid0) pan(m.x - mid0.x, m.y - mid0.y); mid0 = m; }
  });
  function pan(dx, dy) { const s = cam.dist * 0.0016, fx = Math.cos(cam.yaw), fz = -Math.sin(cam.yaw); cam.target.x -= (dx * fx - dy * Math.sin(cam.yaw)) * s; cam.target.z -= (dx * fz - dy * Math.cos(cam.yaw)) * s; const r = Math.hypot(cam.target.x, cam.target.z); if (r > 12) cam.target.multiplyScalar(12 / r); cam.target.y = 0.4; }
  const up = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) { pinch0 = 0; mid0 = null; } if (downAt && moved < 10 && performance.now() - downAt.t < 600) tap(e.clientX, e.clientY); downAt = null; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); downAt = null; });
  canvas.addEventListener('wheel', e => { cam.goal = null; cam.dist = Math.max(3, Math.min(34, cam.dist * (1 + Math.sign(e.deltaY) * 0.1))); e.preventDefault(); }, { passive: false });
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  function tap(x, y) {
    v2.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(v2, camera);
    const hit = ray.intersectObjects(World.targets(), false)[0]; if (!hit) return;
    const u = hit.object.userData;
    if (u.bed != null) tapBed(u.bed); else if (u.act === 'booth') { focus(World.BOOTH.x, World.BOOTH.z, 9, 0.5); openPanel('booth'); } else if (u.act === 'combiner') { focus(World.COMB.x, World.COMB.z, 9, 0.5); openPanel('comb'); }
  }
  function focus(x, z, d, p) { cam.goal = { t: new THREE.Vector3(x, 0.6, z), d, p }; }

  // ---------- pictures of fruits (for the booth, pack, combiner and fruit book) ----------
  const Thumbs = (() => {
    const S = 192, c = document.createElement('canvas'); c.width = c.height = S;
    const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.setClearColor(0, 0);
    const sc = new THREE.Scene(), cm = new THREE.PerspectiveCamera(28, 1, 0.01, 50);
    sc.add(new THREE.HemisphereLight(0xe8eeff, 0x50402c, 0.75)); const k = new THREE.DirectionalLight(0xfff2e0, 1.6); k.position.set(2, 3, 3); sc.add(k); const rim = new THREE.DirectionalLight(0xa0b8ff, 0.8); rim.position.set(-3, 1, -2); sc.add(rim);
    const done = new Map(), queue = [], waiting = new Map(); let busy = false;
    function shoot(key) {
      const o = Fruit.display(key), s = o.userData.size; o.rotation.set(0.12, 0.6, 0); sc.add(o);
      cm.position.set(0, s * 0.25, s * 2.35); cm.lookAt(0, 0, 0); r.render(sc, cm); sc.remove(o);
      return c.toDataURL('image/png');
    }
    function pump() { if (busy) return; busy = true; requestAnimationFrame(() => { const t0 = performance.now(); while (queue.length && performance.now() - t0 < 24) { const key = queue.shift(); if (done.has(key)) continue; const url = shoot(key); done.set(key, url); for (const img of waiting.get(key) || []) img.src = url; waiting.delete(key); } busy = false; if (queue.length) pump(); }); }
    function set(img, key) { if (done.has(key)) { img.src = done.get(key); return; } img.removeAttribute('src'); if (!waiting.has(key)) { waiting.set(key, []); queue.push(key); } waiting.get(key).push(img); pump(); }
    return { set, get: key => done.get(key) || (done.set(key, shoot(key)), done.get(key)) };
  })();
  const pic = key => `<img data-k="${esc(key)}" alt="">`;
  function fillPics(root) { root.querySelectorAll('img[data-k]').forEach(img => { if (!img.src) Thumbs.set(img, img.dataset.k); }); }

  // ---------- state ----------
  let S = null;
  const plants = World.BEDS.map(() => ({ group: null, step: -1, key: null }));
  const total = () => Object.values(S.pack).reduce((a, b) => a + b, 0);
  function give(key, n = 1) { S.pack[key] = (S.pack[key] || 0) + n; }
  function take(key, n = 1) { if (!S.pack[key]) return false; S.pack[key] -= n; if (S.pack[key] <= 0) delete S.pack[key]; return true; }
  const progress = b => b ? Math.min(1, (Date.now() - b.at) / Seeds.fruit(b.k).grow) : 0;

  // ---------- plants on the beds ----------
  function syncBed(i) {
    const b = S.beds[i], P = plants[i], bed = World.BEDS[i];
    const step = b ? Math.min(10, Math.floor(progress(b) * 10)) : -1;
    if (P.key === (b && b.k) && P.step === step) return;
    if (P.group) { bed.group.remove(P.group); Fruit.dispose(P.group); P.group = null; }
    P.key = b ? b.k : null; P.step = step;
    if (!b) return;
    const g = Fruit.plant(b.k, step / 10, i); g.position.y = bed.top; bed.group.add(g); P.group = g;
    if (step === 10 && P.wasGrowing) { Sound.play('grown', 0.6); P.wasGrowing = false; } if (step < 10) P.wasGrowing = true;
  }
  function tapBed(i) {
    const b = S.beds[i];
    if (!b) { planting = i; openPanel('pack'); return; }
    const p = progress(b);
    if (p < 1) { toast(Seeds.fruit(b.k).name + ' is growing. Ready in ' + Math.ceil((1 - p) * Seeds.fruit(b.k).grow / 1000) + ' s.'); return; }
    harvest(i);
  }
  function plant(i, key) {
    if (S.beds[i] || !take(key)) return false;
    S.beds[i] = { k: key, at: Date.now() }; plants[i].wasGrowing = true; Sound.play('plant', 0.9); Save.changed(); syncBed(i); return true;
  }
  function harvest(i) {
    const b = S.beds[i]; if (!b) return; const f = Seeds.fruit(b.k), P = plants[i];
    let n = 0; if (P.group) P.group.traverse(o => { if (o.isMesh && o.geometry === Fruit.parts(b.k).geo) n++; }); n = Math.max(1, n);
    const isNew = !S.book[b.k]; S.book[b.k] = S.book[b.k] || { n: 0, t: Date.now() }; S.book[b.k].n += n;
    give(b.k, 1); // a plant gives its seed back, so you can grow it again
    S.beds[i] = null;
    if (P.group) { const g = P.group, t0 = performance.now(); fly.push({ g, t0, bed: World.BEDS[i] }); P.group = null; } P.key = null; P.step = -1;
    Sound.play('harvest', 0.9); Save.changed(); paintTop();
    if (isNew) discover(b.k, n); else toast('Picked ' + n + ' ' + f.name + (n > 1 ? ' fruits' : '') + '. You got its seed back too.');
  }
  const fly = []; // harvested plants shrinking away
  function tickFly(now) { for (let k = fly.length - 1; k >= 0; k--) { const o = fly[k], t = (now - o.t0) / 450; if (t >= 1) { o.bed.group.remove(o.g); Fruit.dispose(o.g); fly.splice(k, 1); continue; } o.g.scale.setScalar(1 - t * t); o.g.position.y = o.bed.top + t * 0.6; } }

  // ---------- panels ----------
  let panel = null, planting = null, boothQ = '', boothPage = 0, bookSel = null;
  function openPanel(name) {
    closePanels(true); panel = name; Sound.play('open', 0.5);
    $(name + 'Panel').classList.remove('hidden');
    if (name === 'booth') paintBooth(); if (name === 'pack') paintPack(); if (name === 'comb') paintComb(); if (name === 'book') paintBook(); if (name === 'set') paintSet();
  }
  function closePanels(keep) { document.querySelectorAll('.panel').forEach(p => p.classList.add('hidden')); if (!keep) planting = null; panel = null; }
  document.querySelectorAll('.closeX').forEach(b => b.onclick = () => { Sound.play('click', 0.5); closePanels(); });
  $('packBtn').onclick = () => { planting = null; openPanel('pack'); }; $('combBtn').onclick = () => openPanel('comb'); $('bookBtn').onclick = () => openPanel('book'); $('setBtn').onclick = () => openPanel('set'); $('boothBtn').onclick = () => openPanel('booth');
  const back = () => { try { if (window.parent !== window && window.parent.history) window.parent.history.back(); } catch (e) { } };
  $('hubBtn').onclick = back;

  // Seed Storage: all 500 seeds, free, as many as you like
  const PER = 60;
  function boothList() { const q = boothQ.trim().toLowerCase(); const L = []; for (let i = 0; i < Seeds.COUNT; i++) if (!q || Seeds.baseName(i).toLowerCase().includes(q)) L.push(i); return L; }
  function paintBooth() {
    const L = boothList(), pages = Math.max(1, Math.ceil(L.length / PER)); boothPage = Math.min(boothPage, pages - 1);
    const part = L.slice(boothPage * PER, boothPage * PER + PER);
    $('boothGrid').innerHTML = part.length ? part.map(i => { const k = String(i), have = S.pack[k] || 0; return `<div class="item" data-k="${k}">${pic(k)}<b>${esc(Seeds.baseName(i))}</b><small>${have ? 'You have ' + have : 'Seed ' + (i + 1)}</small><span class="two"><button data-take="1">Take 1</button><button data-take="10">Take 10</button></span></div>`; }).join('') : '<p class="empty">No seed has that name.</p>';
    $('boothPages').innerHTML = pages > 1 ? `<button id="bpPrev" ${boothPage ? '' : 'disabled'}>Back</button><span>Page ${boothPage + 1} of ${pages} (${L.length} seeds)</span><button id="bpNext" ${boothPage < pages - 1 ? '' : 'disabled'}>Next</button>` : `<span>${L.length} seeds</span>`;
    if ($('bpPrev')) { $('bpPrev').onclick = () => { boothPage--; paintBooth(); $('boothGrid').scrollTop = 0; }; $('bpNext').onclick = () => { boothPage++; paintBooth(); $('boothGrid').scrollTop = 0; }; }
    fillPics($('boothGrid'));
  }
  $('boothSearch').oninput = e => { boothQ = e.target.value; boothPage = 0; paintBooth(); };
  $('boothGrid').onclick = e => { const b = e.target.closest('button[data-take]'); if (!b) return; const k = b.closest('.item').dataset.k, n = +b.dataset.take; give(k, n); Sound.play('take', 0.8); Save.changed(); const it = b.closest('.item'); it.querySelector('small').textContent = 'You have ' + S.pack[k]; toast('Took ' + n + ' ' + Seeds.baseName(+k) + ' seed' + (n > 1 ? 's' : '') + '.'); };

  // your seeds
  function paintPack() {
    const L = Object.keys(S.pack).sort((a, b) => Seeds.fruit(a).name.localeCompare(Seeds.fruit(b).name));
    $('packHint').textContent = planting != null ? 'Pick a seed to plant in this bed.' : 'Your seeds. Tap one to plant it, or put it in the combiner.';
    $('packCount').textContent = total() ? total() + ' seeds' : '';
    $('packGrid').innerHTML = L.length ? L.map(k => { const f = Seeds.fruit(k); return `<div class="item" data-k="${esc(k)}">${pic(k)}<b>${esc(f.name)}</b><small>${f.gen ? 'Mix ' + f.gen + ' of ' + Seeds.MAX_MIX : 'Base seed'} &middot; x${S.pack[k]}</small><span class="two">${planting != null ? '<button data-a="plant" class="pri">Plant</button>' : '<button data-a="plantAny">Plant</button><button data-a="comb">Combiner</button>'}</span></div>`; }).join('')
      : '<p class="empty">No seeds yet. Take some from the Seed Storage booth, they are all free.</p><button id="packToBooth">Open Seed Storage</button>';
    if ($('packToBooth')) $('packToBooth').onclick = () => openPanel('booth');
    fillPics($('packGrid'));
  }
  $('packGrid').onclick = e => {
    const b = e.target.closest('button[data-a]'); if (!b) return; const k = b.closest('.item').dataset.k, a = b.dataset.a;
    if (a === 'plant') { const i = planting; if (plant(i, k)) { closePanels(); toast('Planted ' + Seeds.fruit(k).name + '.'); } return; }
    if (a === 'plantAny') { const i = S.beds.findIndex(x => !x); if (i < 0) { toast('Every bed is full. Pick some fruit first.'); return; } plant(i, k); paintPack(); const bd = World.BEDS[i]; focus(bd.x, bd.z, 7, 0.6); toast('Planted ' + Seeds.fruit(k).name + ' in bed ' + (i + 1) + '.'); return; }
    if (a === 'comb') { addComb(k); paintPack(); }
  };

  // the combiner: 1 to 10 seeds in, one new seed out
  const combKey = () => S.comb.length ? Seeds.combine(S.comb) : null;
  function addComb(k) {
    if (S.comb.length >= 10) { toast('The combiner holds 10 seeds.'); return false; }
    if (Seeds.depth(k) + 1 > Seeds.MAX_MIX && S.comb.length) { toast('That seed was already mixed ' + Seeds.MAX_MIX + ' times. It can\'t be mixed again.'); return false; }
    if (!take(k)) return false; S.comb.push(k); Sound.play('click', 0.7); Save.changed(); World.setCombLamps(S.comb.length); return true;
  }
  function paintComb() {
    const key = combKey(), ok = key && Seeds.isKey(key), f = ok && Seeds.fruit(key);
    $('combSlots').innerHTML = Array.from({ length: 10 }, (_, i) => S.comb[i] ? `<div class="slot full" data-i="${i}">${pic(S.comb[i])}</div>` : '<div class="slot"></div>').join('');
    $('combOut').innerHTML = f ? `${pic(key)}<div><b>${esc(f.name)}</b><small>${esc(Seeds.recipe(key))}</small>${f.gen ? '<small>Mix ' + f.gen + ' of ' + Seeds.MAX_MIX + '</small>' : ''}${S.book[key] ? '<em>You have grown this one</em>' : '<em class="new">A fruit you have not grown yet</em>'}</div>`
      : key ? '<p class="empty">Those seeds were mixed too many times to mix again.</p>' : '<p class="empty">Put 2 to 10 seeds in. The same seed can go in many times. Mixed seeds can be mixed again, up to ' + Seeds.MAX_MIX + ' times. Tap a seed in a slot to take it back out.</p>';
    $('combGo').disabled = !f || S.comb.length < 2;
    const L = Object.keys(S.pack).sort((a, b) => Seeds.fruit(a).name.localeCompare(Seeds.fruit(b).name));
    $('combPack').innerHTML = L.length ? L.map(k => `<button class="chip" data-k="${esc(k)}">${pic(k)}<span>${esc(Seeds.fruit(k).name)}</span><small>x${S.pack[k]}</small></button>`).join('') : '<p class="empty">No seeds. Take some from the Seed Storage booth.</p>';
    fillPics($('combPanel')); World.setCombLamps(S.comb.length);
  }
  $('combSlots').onclick = e => { const s = e.target.closest('.slot.full'); if (!s) return; const i = +s.dataset.i, k = S.comb[i]; S.comb.splice(i, 1); give(k); Sound.play('click', 0.5); Save.changed(); paintComb(); };
  $('combPack').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; if (addComb(b.dataset.k)) paintComb(); };
  $('combGo').onclick = () => {
    const key = combKey(); if (!key || !Seeds.isKey(key) || S.comb.length < 2) return; const f = Seeds.fruit(key);
    S.comb = []; give(key); Sound.play('combine', 0.9); World.burst(f.pal[1]); Save.changed(); paintComb();
    toast('Made a ' + f.name + ' seed. It is in your seeds.');
  };
  $('combClear').onclick = () => { for (const k of S.comb) give(k); S.comb = []; Save.changed(); paintComb(); };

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
    $('cardName').textContent = f.name; $('cardRecipe').textContent = f.gen ? Seeds.recipe(k) : '';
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
  $('hubBtn2').onclick = back; if (window.parent !== window) $('hubBtn2').classList.remove('hidden');

  // ---------- top bar ----------
  function paintTop() { const n = S ? Object.keys(S.book).length : 0; $('found').textContent = n + (n === 1 ? ' fruit found' : ' fruits found'); }
  let toastT = 0; function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }

  // ---------- loop ----------
  let last = performance.now(), frames = 0;
  function loop(now) {
    requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (S) for (let i = 0; i < S.beds.length; i++) syncBed(i);
    tickFly(now); World.tick(now / 1000, dt); placeCam(dt);
    if (composer) composer.render(); else renderer.render(scene, camera);
    if (++frames === 3) $('loading').classList.add('hidden');
  }
  window.addEventListener('keydown', e => { if (e.key === 'Escape') { closePanels(); $('card').classList.add('hidden'); } });
  Save.load().then(s => { S = s; paintTop(); World.setCombLamps(S.comb.length); $('hud').classList.remove('hidden'); requestAnimationFrame(loop); if (TEST) window.__g = { S: () => S, plant, harvest, openPanel, tapBed, cam, Thumbs, give, addComb, Save }; });
})();
