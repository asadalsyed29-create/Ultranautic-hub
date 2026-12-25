// Space Track Builder: the game. You are a rolling ball on a plaza in space. Every player gets a base
// platform with a gate showing whose it is; the gate is a portal to that player's track. Take track parts
// from the Track Storage booth (free, never runs out), snap them onto your track (up to 5 million parts, no
// height or width limit), then spawn a little spaceship at the start station and ride it.
// Servers like Space Fruit Garden: one base per player, up to 6 players.
(() => {
  const $ = id => document.getElementById(id), PI = Math.PI;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const fmt = n => Math.round(n).toLocaleString('en-US');
  // ---------- who can play: Outernautica only while it is a beta ----------
  let account = null; try { account = JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); } catch (e) { }
  const OWNER = !!account && String(account.name || '').toLowerCase() === 'outernautica';
  const params = new URLSearchParams(location.search), TEST = params.has('test') && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (!OWNER && !TEST) { $('loading').classList.add('hidden'); $('gate').classList.remove('hidden'); return; }
  const inHub = window.parent !== window;
  if (inHub) { $('hubBtn').classList.remove('hidden'); $('menuHub').classList.remove('hidden'); }
  const isPhone = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 900);
  if (isPhone) document.body.classList.add('phone');

  // ---------- renderer ----------
  let settings = { q: 'medium', cam: 'behind' }; try { Object.assign(settings, JSON.parse(localStorage.getItem('tracks.settings') || '{}')); } catch (e) { }
  const saveSettings = () => localStorage.setItem('tracks.settings', JSON.stringify(settings));
  const canvas = $('game'), renderer = new THREE.WebGLRenderer({ canvas, antialias: settings.q !== 'low', powerPreference: 'high-performance', preserveDrawingBuffer: TEST, logarithmicDepthBuffer: false });
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = settings.q !== 'low'; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.userData.renderer = renderer; scene.fog = new THREE.FogExp2(0x070814, 0.0011);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 9000);
  function resize() {
    const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, settings.q === 'high' ? 2 : settings.q === 'low' ? 1 : 1.5);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  resize(); addEventListener('resize', resize);
  const { sun } = World.build(scene, settings.q);
  const VIEW = settings.q === 'high' ? 1100 : settings.q === 'low' ? 420 : 720; // how far the full track model is drawn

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
  function ball(c1, c2, r = 0.5) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), ballMaterial(okCol(c1) ? c1 : '#888888', okCol(c2) ? c2 : '#eeeeee')); m.castShadow = true; return m; }
  // a player: Nautic Online's wardrobe look (skin, hat, trail) when it loaded, else the plain striped ball
  function playerMesh(c1, c2, w, r = 0.5) { const L = Wardrobe.ok && (w ? Wardrobe.clean(w) : null); return L ? Wardrobe.avatar(L, r) : ball(c1, c2, r); }
  Wardrobe.setOwner(OWNER); Wardrobe.attach(scene);
  function nameTag(text) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
    let fs = 30; x.font = `bold ${fs}px Arial, sans-serif`; while (x.measureText(text).width > 244 && fs > 14) x.font = `bold ${--fs}px Arial, sans-serif`;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,0.7)'; x.strokeText(text, 128, 32); x.fillStyle = '#fff'; x.fillText(text, 128, 32);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true })); s.scale.set(2.4, 0.6, 1); s.position.y = 1.1; return s;
  }
  const ballR = 0.5;

  // ---------- pictures of the parts (booth, bag and build bar) ----------
  const Thumbs = (() => {
    const S = 160, c = document.createElement('canvas'); c.width = c.height = S;
    const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.setClearColor(0, 0);
    const sc = new THREE.Scene(), cm = new THREE.PerspectiveCamera(30, 1, 0.1, 2000); sc.environment = scene.environment;
    sc.add(new THREE.HemisphereLight(0xdde6ff, 0x40383a, 0.8)); const k = new THREE.DirectionalLight(0xfff2e0, 2.0); k.position.set(3, 5, 2); sc.add(k);
    const done = new Map(), box3 = new THREE.Box3(), sph = new THREE.Sphere();
    function shoot(t) {
      const g = TrackMesh.single(t), P = Parts.def(t); if (P.group === 'Straights' && P.L > 24) g.scale.z = 24 / P.L; sc.add(g); g.updateMatrixWorld(true); box3.setFromObject(g); box3.getBoundingSphere(sph);
      const d = sph.radius / Math.sin(15 * PI / 180) * 1.02; cm.position.set(sph.center.x + d * 0.72, sph.center.y + d * 0.45, sph.center.z - d * 0.52); cm.lookAt(sph.center);
      r.render(sc, cm); sc.remove(g); TrackMesh.dispose(g); return c.toDataURL('image/png');
    }
    return { get: t => done.get(t) || (done.set(t, shoot(t)), done.get(t)) };
  })();

  // ---------- state ----------
  let S = null; // your save (bag, track)
  const me = { p: new THREE.Vector3(), v: new THREE.Vector3(), mesh: null, plot: 0, grounded: false, lastGround: 0, space: -1, ride: null };
  const others = new Map(); // id -> { name, c1, c2, plot, mesh, tp, space, ride, ship }
  const tracks = Array.from({ length: World.NPLOT }, () => Parts.Track()); // every base's track (yours is tracks[me.plot])
  const owners = Array(World.NPLOT).fill(null); // name on each base
  const myTrack = () => tracks[me.plot];
  const bagCount = () => Object.values(S.bag).reduce((a, b) => a + b, 0);

  // ---------- drawing the track you are looking at ----------
  const View = (() => {
    const built = new Map(); let T = null, ver = -1, scanT = 0, line = null, lineVer = -1, lineT = 0, dirtyFrom = Infinity;
    const lineM = new THREE.LineBasicMaterial({ color: 0xff9a50, transparent: true, opacity: 0.4, fog: false });
    function clear() { for (const [c, g] of built) { scene.remove(g); TrackMesh.dispose(g); } built.clear(); if (line) { scene.remove(line); line.geometry.dispose(); line = null; } }
    function show(track) { if (T === track) return; clear(); T = track; ver = -1; lineVer = -1; }
    // a part changed at index i: everything from its chunk on is drawn again
    function edited(i) { dirtyFrom = Math.min(dirtyFrom, Math.floor(i / Parts.CH)); }
    function makeLine() {
      const n = T.n, pts = [], f0 = T.origin;
      if (n < 200000) { const fine = n < 5000; let f = f0; for (let i = 0; i < n; i++) { const t = T.types[i], L = Parts.def(t).L, k = fine ? Math.max(1, Math.round(L / 2)) : 1; for (let j = 1; j <= k; j++) { const a = Parts.at(f, t, L * j / k); const d = Parts.qRot(a.q, [0, -0.5, 0]); pts.push(a.p[0] + d[0], a.p[1] + d[1], a.p[2] + d[2]); } f = Parts.step(f, t); } }
      else { const nc = T.chunks(); for (let c = 0; c <= nc; c++) { const f = c < nc ? T.chunkStart(c) : T.endF; const d = Parts.qRot(f.q, [0, -0.5, 0]); pts.push(f.p[0] + d[0], f.p[1] + d[1], f.p[2] + d[2]); } }
      if (line) { scene.remove(line); line.geometry.dispose(); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); line = new THREE.Line(g, lineM); line.frustumCulled = false; scene.add(line); lineVer = T.ver;
    }
    function update(cam, dt) {
      if (!T) return;
      if (dirtyFrom < Infinity) { for (const [c, g] of [...built]) if (c >= dirtyFrom) { scene.remove(g); TrackMesh.dispose(g); built.delete(c); } dirtyFrom = Infinity; scanT = 0; }
      lineT -= dt; if (T.ver !== lineVer && lineT <= 0) { makeLine(); lineT = T.n > 200000 ? 2 : 0.4; }
      scanT -= dt; if (scanT > 0 && ver === T.ver) return; scanT = 0.3; ver = T.ver;
      const nc = T.chunks(), B = T.bounds, want = [];
      for (let c = 0; c < nc; c++) { const d = Math.hypot(B[c * 4] - cam.x, B[c * 4 + 1] - cam.y, B[c * 4 + 2] - cam.z) - B[c * 4 + 3]; if (d < VIEW) want.push([d, c]); }
      want.sort((a, b) => a[0] - b[0]); const keep = new Set(want.slice(0, 260).map(w => w[1]));
      for (const [c, g] of [...built]) if (!keep.has(c)) { scene.remove(g); TrackMesh.dispose(g); built.delete(c); }
      let made = 0; for (const [d, c] of want) { if (!keep.has(c) || built.has(c)) continue; if (made++ >= (d < 80 ? 6 : 2)) { scanT = 0; break; } const g = TrackMesh.chunk(T, c, d > 260); g.position.set(...g.userData.o); scene.add(g); built.set(c, g); }
    }
    return { show, clear, update, edited, get track() { return T; } };
  })();

  // ---------- the ship ----------
  const SPEEDS = [['fast', 'Fast', 46], ['normal', 'Normal', 22], ['slow', 'Slow', 9], ['stop', 'Stopped', 0], ['rev', 'Reverse', -12], ['frev', 'Fast reverse', -34]];
  const ride = { on: false, ship: null, i: 0, d: 1, v: 0, mode: 'normal', boost: 0, end: '' , seat: null };
  function spawnShip() {
    const T = tracks[me.space]; if (!T) return;
    if (ride.ship) { scene.remove(ride.ship); }
    const mc = myCols(); ride.ship = Ship.build(mc.c1, mc.c2, 3); ride.seat = playerMesh(mc.c1, mc.c2, Wardrobe.look(), 0.27); ride.seat.position.set(0, 1.12, -0.2); ride.ship.add(ride.seat);
    scene.add(ride.ship); ride.on = true; ride.i = 0; ride.d = 9; ride.v = 0; ride.boost = 0; ride.mode = 'stop'; ride.end = ''; ride.fly = null;
    me.mesh.visible = false; camLag = null; Sound.play('spawn', 0.9); paintSpeed(); showHud();
    toast(T.n < 2 ? 'Your track is only the start station so far. Build some parts first, then the ship has somewhere to go.' : 'Pick a speed on the right to go.');
  }
  function getOut() {
    ride.fly = null;
    if (ride.ship) { scene.remove(ride.ship); ride.ship = null; } ride.on = false; Sound.loop('wind', 0); Sound.loop('rattle', 0);
    me.mesh.visible = true; me.p.set(1.6, 1.2, -6); me.v.set(0, 0, 0); camYaw = PI; camTarget.copy(me.p); showHud();
  }
  const tmpQ = new THREE.Quaternion(), tmpQ2 = new THREE.Quaternion();
  // a point on the track some metres ahead of (or behind) the ship, so the camera always sits above the rails
  function trackPoint(off) { const T = tracks[me.space]; let i = ride.i, d = ride.d + off; while (d < 0 && i > 0) { i--; d += Parts.def(T.types[i]).L; } while (i < T.n - 1 && d > Parts.def(T.types[i]).L) { d -= Parts.def(T.types[i]).L; i++; } const a = Parts.at(T.frame(i), T.types[i], Math.max(0, Math.min(Parts.def(T.types[i]).L, d))), L = Parts.def(T.types[i]).L, over = d < 0 ? d : d > L ? d - L : 0;
    if (over) { const f = Parts.qRot(a.q, [0, 0, over]); a.p = [a.p[0] + f[0], a.p[1] + f[1], a.p[2] + f[2]]; } return a; }
  // off the end of the track: the ship keeps going, tumbles away into the void, then a new one waits at the station
  const flyV = new THREE.Vector3(), flySpin = new THREE.Vector3(), flyQ = new THREE.Quaternion();
  function startFly(f, v) {
    const fw = Parts.qRot(f.q, [0, 0, 1]); flyV.set(fw[0], fw[1], fw[2]).multiplyScalar(Math.max(8, v));
    flySpin.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(1.2 + Math.random() * 1.5);
    ride.fly = { t: 0 }; Sound.play('boost', 1, 0.7); toast('Off the end of the track and into the void!');
  }
  function stepFly(dt) {
    const fl = ride.fly; fl.t += dt; flyV.y -= 7 * dt; ride.ship.position.addScaledVector(flyV, dt); ride.v = flyV.length();
    const a = flySpin.length(); if (a) { flyQ.setFromAxisAngle(tmpV.copy(flySpin).divideScalar(a), a * dt); ride.ship.quaternion.premultiply(flyQ); }
    if (fl.t > 4.5) { ride.fly = null; ride.i = 0; ride.d = 9; ride.v = 0; ride.mode = 'stop'; ride.end = ''; camLag = null; paintSpeed(); Sound.play('spawn', 0.9); toast('A new ship is waiting at the start station.'); stepRide(0); }
  }
  function stepRide(dt) {
    const T = tracks[me.space]; if (!T || !ride.ship) return;
    if (ride.fly) { stepFly(dt); return; }
    if (ride.i >= T.n) { ride.i = T.n - 1; ride.d = Parts.def(T.types[ride.i]).L; }
    const t0 = T.types[ride.i], P = Parts.def(t0);
    const target = SPEEDS.find(s => s[0] === ride.mode)[2], dirS = Math.sign(ride.v || target);
    // slopes help or hold back a little, then the ship's own drive pulls back to the speed you picked
    const f = Parts.at(T.frame(ride.i), t0, ride.d), fwd = Parts.qRot(f.q, [0, 0, 1]);
    ride.v += -9.8 * fwd[1] * dt * 0.55;
    const rate = target === 0 ? 18 : 14; ride.v += Math.max(-rate * dt, Math.min(rate * dt, target - ride.v));
    if (P.flag === 'boost' && target !== 0) { if (ride.boost <= 0) Sound.play('boost', 0.9); ride.boost = 3; }
    if (P.flag === 'mega' && target !== 0) { if (ride.boost <= 0) Sound.play('boost', 1, 1.2); ride.boost = 3; ride.v += Math.sign(target) * 60 * dt; }
    if (P.flag === 'launch' && target !== 0) { if (ride.boost <= 0) Sound.play('boost', 1, 0.8); ride.boost = 3; ride.v += Math.sign(target) * 40 * dt; }
    if (ride.boost > 0) { ride.boost -= dt; ride.v += dirS * 18 * dt * Math.max(0, ride.boost / 3); }
    if (P.flag === 'brake' && Math.abs(ride.v) > 7) { ride.v -= Math.sign(ride.v) * 30 * dt; if (!ride.braking) Sound.play('brake', 0.8); ride.braking = true; } else ride.braking = false;
    ride.v = Math.max(-120, Math.min(160, ride.v));
    // move along, part by part
    ride.d += ride.v * dt; let end = ''; const vWas = ride.v;
    while (ride.d > Parts.def(T.types[ride.i]).L) { if (ride.i + 1 >= T.n) { ride.d = Parts.def(T.types[ride.i]).L - 0.01; end = 'end'; break; } ride.d -= Parts.def(T.types[ride.i]).L; ride.i++; }
    while (ride.d < 0) { if (ride.i === 0) { ride.d = 0.01; end = 'start'; break; } ride.i--; ride.d += Parts.def(T.types[ride.i]).L; }
    if (end === 'end' && vWas > 0) { const L = Parts.def(T.types[ride.i]).L, a = Parts.at(T.frame(ride.i), T.types[ride.i], L); ride.ship.position.set(...a.p); ride.ship.quaternion.set(...a.q); ride.end = ''; startFly(a, vWas); return; }
    if (end) { if (Math.abs(ride.v) > 3) Sound.play('land', 0.9, 0.7); ride.v = 0; if (ride.end !== end) toast('Back at the start station.'); }
    ride.end = end;
    const a = Parts.at(T.frame(ride.i), T.types[ride.i], ride.d);
    ride.ship.position.set(a.p[0], a.p[1], a.p[2]); tmpQ.set(a.q[0], a.q[1], a.q[2], a.q[3]); ride.ship.quaternion.copy(tmpQ);
  }
  function paintSpeed() {
    $('speedBox').innerHTML = SPEEDS.map(s => `<button data-m="${s[0]}" class="${ride.mode === s[0] ? 'on' : ''}">${s[1]}</button>`).join('');
    $('rideCam').textContent = 'Camera: ' + ({ behind: 'behind', cockpit: 'cockpit', free: 'free look' }[settings.cam] || 'behind');
  }
  $('speedBox').onclick = e => { const b = e.target.closest('button'); if (!b || ride.fly) return; ride.mode = b.dataset.m; Sound.play('click', 0.6); paintSpeed(); };
  $('rideOut').onclick = () => { Sound.play('click', 0.6); getOut(); };
  const CAMS = ['behind', 'cockpit', 'free'];
  $('rideCam').onclick = () => {
    settings.cam = CAMS[(CAMS.indexOf(settings.cam) + 1) % CAMS.length]; saveSettings(); paintSpeed(); Sound.play('click', 0.5); camLag = null;
    if (settings.cam === 'free') { freeCam(); toast('Drag to look around the ship. Pinch or scroll to zoom.'); }
  };
  function freeCam() { rideCam.dist = 9; rideCam.pitch = 0.35; if (ride.ship) { tmpV.set(0, 0, 1).applyQuaternion(ride.ship.quaternion); rideCam.yaw = Math.atan2(-tmpV.x, -tmpV.z); } }
  const rideCam = { yaw: 0, pitch: 0.35, dist: 9 };

  // ---------- building ----------
  const build = { on: false, cur: 0, sel: 0, ghost: null, ghostT: -1, mark: null };
  const ghostM = new THREE.MeshStandardMaterial({ color: 0x7ae8ff, emissive: 0x2ab8d8, emissiveIntensity: 0.6, transparent: true, opacity: 0.42, depthWrite: false });
  const markG = new THREE.Group(); { const r = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.05, 8, 48), new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0.9, depthWrite: false })); markG.add(r); const a = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.6, 16), r.material); a.rotation.x = PI / 2; a.position.z = 0.8; markG.add(a); markG.visible = false; scene.add(markG); }
  function startBuild() {
    if (me.space !== me.plot) return; build.on = true; const T = myTrack(); build.cur = T.n - 1; pickFirst(); camDist = 26; camPitch = 0.55; camYaw = PI * 0.8; buildFocus.set(...T.frame(build.cur + 1).p); showHud(); paintBuild(); placeGhost(); Sound.play('open', 0.6);
  }
  function stopBuild() { build.on = false; if (build.ghost) { scene.remove(build.ghost); TrackMesh.dispose(build.ghost); build.ghost = null; build.ghostT = -1; } markG.visible = false; showHud(); camDist = 7; camPitch = 0.38; }
  function pickFirst() { if (!S.bag[build.sel]) { const k = Object.keys(S.bag).map(Number).sort((a, b) => a - b)[0]; build.sel = k || 0; } }
  function placeGhost() {
    const T = myTrack(), f = T.frame(build.cur + 1);
    markG.visible = true; markG.position.set(...f.p); markG.quaternion.set(...f.q);
    if (build.ghostT !== build.sel) { if (build.ghost) { scene.remove(build.ghost); TrackMesh.dispose(build.ghost); build.ghost = null; } if (build.sel) { build.ghost = TrackMesh.single(build.sel, ghostM); scene.add(build.ghost); } build.ghostT = build.sel; }
    if (build.ghost) { build.ghost.position.set(...f.p); build.ghost.quaternion.set(...f.q); build.ghost.visible = !!S.bag[build.sel]; }
    buildFocus.set(...f.p);
    const P = T.n, tl = build.cur > 0 ? Parts.tiltOf(T.types[build.cur]) * 15 : 0;
    $('buildInfo').textContent = `Part ${fmt(build.cur + 1)} of ${fmt(P)}${tl ? `  ·  rotated ${tl > 0 ? 'up' : 'down'} ${Math.abs(tl)}°` : ''}  ·  ${fmt(P)} / ${fmt(Parts.MAX)} parts  ·  ${fmt(T.length())} m`;
  }
  function paintBuild() {
    pickFirst(); const ids = Object.keys(S.bag).map(Number).filter(k => S.bag[k] > 0).sort((a, b) => a - b);
    $('buildParts').innerHTML = ids.length ? ids.map(k => `<button class="bp${k === build.sel ? ' on' : ''}" data-k="${k}"><img src="${Thumbs.get(k)}" alt=""><div><span>${esc(Parts.LIST[k].name)}</span><small>${fmt(S.bag[k])}</small></div></button>`).join('') : '<p class="empty">Your bag is empty. Take parts from the Track Storage booth on your start pad.</p>';
    const n = S.bag[build.sel] || 0; for (const [id, c] of [['bPlace', 1], ['bPlace10', 10], ['bPlace100', 100]]) $(id).disabled = n < 1;
    for (const id of ['bRemove', 'bRemove10', 'bTiltUp', 'bTiltDown', 'bFlat']) $(id).disabled = build.cur <= 0;
  }
  $('buildParts').onclick = e => { const b = e.target.closest('.bp'); if (!b) return; build.sel = +b.dataset.k; Sound.play('click', 0.5); paintBuild(); placeGhost(); };
  function place(count) {
    const T = myTrack(), n = Math.min(count, S.bag[build.sel] || 0, Parts.MAX - T.n); if (n <= 0) { if (T.n >= Parts.MAX) toast('Your track has 5,000,000 parts, the most it can have.'); return; }
    const at = build.cur + 1; T.insert(at, build.sel, n); S.bag[build.sel] -= n; if (S.bag[build.sel] <= 0) delete S.bag[build.sel];
    build.cur = at + n - 1; View.edited(at); trackChanged(); Sound.play('snap', 0.9, 0.95 + Math.random() * 0.1); paintBuild(); placeGhost();
  }
  function removeAt(count) {
    const T = myTrack(); if (build.cur <= 0) return; const from = Math.max(1, build.cur - count + 1), gone = T.remove(from, build.cur - from + 1);
    for (const k of gone) { const t = Parts.base(k); S.bag[t] = (S.bag[t] || 0) + 1; } build.cur = from - 1; View.edited(from); trackChanged(); Sound.play('remove', 0.8); paintBuild(); placeGhost();
  }
  const move = d => { const T = myTrack(); build.cur = Math.max(0, Math.min(T.n - 1, build.cur + d)); Sound.play('click', 0.35); paintBuild(); placeGhost(); };
  $('bPlace').onclick = () => place(1); $('bPlace10').onclick = () => place(10); $('bPlace100').onclick = () => place(100);
  $('bRemove').onclick = () => removeAt(1); $('bRemove10').onclick = () => removeAt(10);
  $('bBack').onclick = () => move(-1); $('bNext').onclick = () => move(1); $('bBack10').onclick = () => move(-10); $('bNext10').onclick = () => move(10);
  $('bStart').onclick = () => move(-1e9); $('bEnd').onclick = () => move(1e9);
  // Rotate: tilts the part at the cursor up or down 15° a step (it bends smoothly along the part), so a straight after a climb can level it out
  function setTilt(tl) {
    const T = myTrack(), i = build.cur; if (i <= 0) return; const k = T.types[i], b = Parts.base(k);
    tl = Math.max(-Parts.TILT, Math.min(Parts.TILT, tl)); if (tl === Parts.tiltOf(k)) { toast(tl ? 'That part is rotated as far as it goes.' : 'That part is already flat.'); return; }
    T.setKind(i, Parts.kindOf(b, tl)); View.edited(i); trackChanged(); Sound.play('snap', 0.6, 0.8 + tl * 0.01); paintBuild(); placeGhost();
  }
  function makeFlat() {
    // the rotation that leaves the end of this part level and the right way up
    const T = myTrack(), i = build.cur; if (i <= 0) return; const f = T.frame(i), b = Parts.base(T.types[i]); let best = 0, bs = 1e9;
    for (let tl = -Parts.TILT; tl <= Parts.TILT; tl++) { const e = Parts.step(f, Parts.kindOf(b, tl)), fy = Parts.qRot(e.q, [0, 0, 1])[1], uy = Parts.qRot(e.q, [0, 1, 0])[1], sc = Math.abs(fy) + (uy < 0 ? 2 : 0) + Math.abs(tl) * 1e-4; if (sc < bs) { bs = sc; best = tl; } }
    if (bs > 0.2) toast('This part can\'t level the track out on its own. Try a straight or a climb after it.');
    setTilt(best);
  }
  $('bTiltUp').onclick = () => setTilt(Parts.tiltOf(myTrack().types[build.cur]) + 1);
  $('bTiltDown').onclick = () => setTilt(Parts.tiltOf(myTrack().types[build.cur]) - 1);
  $('bFlat').onclick = makeFlat;
  $('bDone').onclick = () => { Sound.play('click', 0.5); stopBuild(); };
  let sendT = 0;
  function trackChanged() { S.track = myTrack().pack(); S.slots[S.slot].n = myTrack().n; Save.changed(); clearTimeout(sendT); sendT = setTimeout(sendTrack, 700); }

  // ---------- camera ----------
  let camYaw = 0, camPitch = 0.38, camDist = 7, camLag = null;
  const camTarget = new THREE.Vector3(), tmpV = new THREE.Vector3(), tmpD = new THREE.Vector3(), buildFocus = new THREE.Vector3(), upV = new THREE.Vector3();
  function updateCamera(dt) {
    if (ride.on && ride.ship) {
      const s = ride.ship, q = s.quaternion;
      ride.seat.visible = settings.cam !== 'cockpit';
      if (settings.cam === 'cockpit') { camera.position.copy(s.position).add(tmpV.set(0, 1.45, 0.05).applyQuaternion(q)); camera.quaternion.copy(q).multiply(tmpQ.setFromAxisAngle(tmpD.set(0, 1, 0), PI)); camera.rotateX(-0.08); camera.up.set(0, 1, 0).applyQuaternion(q); return; }
      if (ride.fly && settings.cam === 'behind') {
        const want = tmpV.copy(s.position).addScaledVector(tmpD.copy(flyV).normalize(), -11).add(tmpD.set(0, 3, 0));
        if (!camLag) camLag = want.clone(); else camLag.lerp(want, Math.min(1, dt * 4));
        camera.position.copy(camLag); camera.up.lerp(upV.set(0, 1, 0), Math.min(1, dt * 3)).normalize(); camera.lookAt(s.position); return;
      }
      if (settings.cam === 'free') {
        const cp = Math.cos(rideCam.pitch); tmpD.set(Math.sin(rideCam.yaw) * cp, Math.sin(rideCam.pitch), Math.cos(rideCam.yaw) * cp);
        const want = tmpV.copy(s.position).addScaledVector(tmpD, rideCam.dist); camera.up.set(0, 1, 0); camera.position.copy(want); camera.lookAt(s.position); return;
      }
      // behind the ship, along the track's own up, smoothed so loops and rolls swing round nicely
      const back = ride.v < -0.5 ? -1 : 1, b = trackPoint(-7 * back), want = tmpV.set(b.p[0], b.p[1], b.p[2]).add(tmpD.set(0, 2.5, 0).applyQuaternion(tmpQ2.set(...b.q)));
      if (!camLag) camLag = want.clone(); else camLag.lerp(want, Math.min(1, dt * 10));
      camera.position.copy(camLag); upV.set(0, 1, 0).applyQuaternion(q); camera.up.lerp(upV, Math.min(1, dt * 5)).normalize();
      camera.lookAt(tmpD.set(0, 0.9, 3 * back).applyQuaternion(q).add(s.position)); return;
    }
    camera.up.set(0, 1, 0);
    const focus = build.on ? buildFocus : tmpV.copy(me.p).add({ x: 0, y: 0.8, z: 0 });
    camTarget.lerp(focus, Math.min(1, dt * (build.on ? 8 : 12)));
    const cp = Math.cos(camPitch); tmpD.set(Math.sin(camYaw) * cp, Math.sin(camPitch), Math.cos(camYaw) * cp);
    let d = build.on ? camDist : Math.max(0.8, Phys.ray(camTarget, tmpD, camDist) - 0.3);
    camera.position.copy(camTarget).addScaledVector(tmpD, d);
    if (!build.on && camera.position.y < 0.3 && (me.space === -1 ? World.onPlaza(camera.position.x, camera.position.z) : World.onPad(camera.position.x, camera.position.z))) camera.position.y = 0.3;
    camera.lookAt(camTarget);
  }

  // ---------- input: joystick on the left of a phone screen, drag anywhere else to look; WASD, Space, E on a PC ----------
  const keys = {}, joy = { x: 0, y: 0, id: null, cx: 0, cy: 0 }; let jumpReq = false;
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return; keys[e.code] = true;
    if (e.code === 'Space') { jumpReq = true; e.preventDefault(); } if (e.code === 'KeyE' && !panel) actionBtn.click();
    if (e.code === 'Escape') closePanels();
  });
  addEventListener('keyup', e => { keys[e.code] = false; });
  const view = $('view'); let drag = null; const touches = new Map(); let pinch = 0;
  view.addEventListener('pointerdown', e => {
    Sound.start(); touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (touches.size === 2) { const [a, b] = [...touches.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); }
    if (!build.on && !ride.on && isPhone && e.pointerType === 'touch' && e.clientX < innerWidth * 0.4 && joy.id === null) { joy.id = e.pointerId; joy.cx = e.clientX; joy.cy = e.clientY; $('joy').style.left = (e.clientX - 60) + 'px'; $('joy').style.top = (e.clientY - 60) + 'px'; $('joy').classList.add('on'); view.setPointerCapture(e.pointerId); return; }
    if (!drag) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; view.setPointerCapture(e.pointerId); }
  });
  view.addEventListener('pointermove', e => {
    if (touches.has(e.pointerId)) touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (touches.size === 2 && ride.on) { const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) rideCam.dist = Math.max(3, Math.min(80, rideCam.dist * pinch / d)); pinch = d; return; }
    if (touches.size === 2 && build.on) { const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) camDist = Math.max(5, Math.min(400, camDist * pinch / d)); pinch = d; return; }
    if (e.pointerId === joy.id) { let dx = e.clientX - joy.cx, dy = e.clientY - joy.cy; const l = Math.hypot(dx, dy); if (l > 50) { dx *= 50 / l; dy *= 50 / l; } joy.x = dx / 50; joy.y = dy / 50; $('joyKnob').style.transform = `translate(${dx}px,${dy}px)`; return; }
    if (drag && e.pointerId === drag.id && ride.on) { rideCam.yaw -= (e.clientX - drag.x) * 0.0065; rideCam.pitch = Math.max(-1.45, Math.min(1.45, rideCam.pitch + (e.clientY - drag.y) * 0.0065)); drag.x = e.clientX; drag.y = e.clientY; if (settings.cam !== 'free' && Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) > 30) { settings.cam = 'free'; freeCam(); saveSettings(); paintSpeed(); } return; }
    if (drag && e.pointerId === drag.id) { camYaw -= (e.clientX - drag.x) * 0.0055; camPitch = Math.max(build.on ? -1.2 : -0.2, Math.min(build.on ? 1.5 : 1.3, camPitch + (e.clientY - drag.y) * 0.0055)); drag.x = e.clientX; drag.y = e.clientY; }
  });
  const endPtr = e => { touches.delete(e.pointerId); pinch = 0; if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; $('joyKnob').style.transform = ''; $('joy').classList.remove('on'); } if (drag && e.pointerId === drag.id) drag = null; };
  view.addEventListener('pointerup', endPtr); view.addEventListener('pointercancel', endPtr);
  view.addEventListener('wheel', e => { if (ride.on) rideCam.dist = Math.max(3, Math.min(80, rideCam.dist * (1 + e.deltaY * 0.001))); else if (build.on) camDist = Math.max(5, Math.min(400, camDist * (1 + e.deltaY * 0.001))); else camDist = Math.max(3, Math.min(14, camDist + e.deltaY * 0.01)); }, { passive: true });
  $('jumpBtn').addEventListener('pointerdown', e => { jumpReq = true; e.preventDefault(); });

  // ---------- things you walk up to ----------
  const actionBtn = $('actionBtn'), actionBtn2 = $('actionBtn2'); let action = null, action2 = null, gateCool = 0;
  const near = (s, r) => Math.hypot(me.p.x - s.x, me.p.z - s.z) < r;
  function findAction() {
    action2 = null;
    if (panel || !me.mesh || build.on || ride.on) return null;
    if (me.space === -1) {
      if (World.plazaBooth.some(b => near(b, 2.4))) return { label: 'Track Storage', run: () => openPanel('booth') };
      return null;
    }
    if (World.padBooth.some(b => near(b, 2.4))) return { label: 'Track Storage', run: () => openPanel('booth') };
    // by the start station: spawn the ship, and build if it's your track
    if (me.p.x > -0.4 && me.p.x < 7.4 && me.p.z > -9 && me.p.z < 9) {
      if (me.space === me.plot) action2 = { label: 'Build', run: startBuild };
      return { label: 'Spawn ship', run: spawnShip };
    }
    if (me.space === me.plot) return { label: 'Build', run: startBuild };
    return null;
  }
  actionBtn.addEventListener('click', () => { if (action && action.run) { Sound.play('click', 0.6); action.run(); action = null; } });
  actionBtn2.addEventListener('click', () => { if (action2 && action2.run) { Sound.play('click', 0.6); action2.run(); action2 = null; } });
  // gates: walk into the portal
  function checkGates(dt) {
    gateCool -= dt; if (gateCool > 0 || build.on || ride.on) return;
    if (me.space === -1) { for (const B of World.bases) if (owners[B.i] && Math.hypot(me.p.x - B.gateSpot.x, me.p.z - B.gateSpot.z) < 1.05 && me.p.y < 4) { goSpace(B.i); return; } }
    else { const b = World.padBack(); if (Math.hypot(me.p.x - b.x, me.p.z - b.z) < 1.05 && me.p.y < 4) goPlaza(me.space); }
  }
  function fade() { const f = $('fade'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
  function goSpace(pi) {
    fade(); Sound.play('portal', 0.9); me.space = pi; World.setPlace(pi); World.setPadName(owners[pi] || 'Empty'); View.show(tracks[pi]);
    me.p.set(-1.2, 1.0, -PAD_IN); me.v.set(0, 0, 0); camYaw = PI; camTarget.copy(me.p); gateCool = 1.2; others.forEach(syncOther); showHud();
    if (pi === me.plot && !bagCount() && myTrack().n <= 1) toast('This is your track. Take parts at the Track Storage booth, then press Build.');
    else toast(pi === me.plot ? 'Your track' : (owners[pi] || 'A') + "'s track");
  }
  const PAD_IN = 0; // you arrive in the middle of the start pad, facing away from the gate
  function goPlaza(from) {
    if (ride.on) getOut(); if (build.on) stopBuild();
    fade(); Sound.play('portal', 0.8); me.space = -1; World.setPlace(-1); View.clear(); View.show(null);
    const B = World.bases[from >= 0 ? from : me.plot], w = World.toW(B, 0, World.BASE_R * 0.55 - 2.4); me.p.set(w.x, 1.0, w.z); me.v.set(0, 0, 0); camYaw = Math.atan2(w.x - B.gateSpot.x, w.z - B.gateSpot.z); camTarget.copy(me.p); gateCool = 1.2; others.forEach(syncOther); showHud();
  }
  function showHud() {
    const building = build.on, riding = ride.on;
    $('buildBar').classList.toggle('hidden', !building); $('rideBar').classList.toggle('hidden', !riding);
    $('jumpBtn').classList.toggle('hidden', building || riding);
    $('placeShow').textContent = me.space === -1 ? 'Plaza' : me.space === me.plot ? 'Your track' : (owners[me.space] || 'Someone') + "'s track";
    $('partsShow').textContent = me.space >= 0 && tracks[me.space] ? fmt(tracks[me.space].n) + ' parts, ' + fmt(tracks[me.space].length()) + ' m' : '';
  }

  // ---------- panels ----------
  let panel = null;
  function openPanel(name) {
    closePanels(); panel = name; Sound.play('open', 0.5); actionBtn.classList.add('hidden'); actionBtn2.classList.add('hidden');
    $(name + 'Panel').classList.remove('hidden');
    if (name === 'booth') paintBooth(); if (name === 'pack') paintPack(); if (name === 'set') paintSet(); if (name === 'slots') paintSlots();
  }
  function closePanels() { document.querySelectorAll('.panel').forEach(p => p.classList.add('hidden')); panel = null; }
  document.querySelectorAll('.closeX').forEach(b => b.onclick = () => { Sound.play('click', 0.5); closePanels(); });
  // ---------- track slots: several tracks, one in use behind your gate ----------
  function paintSlots() {
    S.slots[S.slot].n = myTrack().n; $('slotsCount').textContent = `${S.slots.length} of ${Save.SLOTS}`; $('slotName').value = S.slots[S.slot].name;
    $('slotList').innerHTML = S.slots.map((s, i) => `<div class="slotRow${i === S.slot ? ' on' : ''}"><div><b>${esc(s.name)}</b><small>${fmt(s.n)} part${s.n === 1 ? "" : "s"}${i === S.slot ? ' · in use' : ''}</small></div>${i === S.slot ? '' : `<button data-use="${i}">Use</button><button data-del="${i}">Delete</button>`}</div>`).join('');
    $('slotNew').disabled = S.slots.length >= Save.SLOTS;
  }
  function useSlot(i) {
    if (i === S.slot || !S.slots[i]) return; if (build.on) stopBuild(); if (ride.on) getOut();
    const T = myTrack(); S.slots[S.slot].track = S.track || T.pack(); S.slots[S.slot].n = T.n;
    S.slot = i; S.track = S.slots[i].track; S.slots[i].track = ''; if (!S.track || !T.unpack(S.track)) T.reset();
    if (View.track === T) View.edited(0); trackChanged(); showHud(); Sound.play('portal', 0.6); toast('Now using ' + S.slots[i].name + '.');
  }
  $('slotList').onclick = e => {
    const u = e.target.closest('[data-use]'), d = e.target.closest('[data-del]');
    if (u) { useSlot(+u.dataset.use); paintSlots(); return; }
    if (d) { if (!d.dataset.sure) { d.dataset.sure = 1; d.textContent = 'Tap again'; return; } const i = +d.dataset.del, s = S.slots[i];
      // its parts go back in your bag
      const tmp = Parts.Track(); if (s.track && tmp.unpack(s.track)) for (let k = 1; k < tmp.n; k++) { const t = Parts.base(tmp.types[k]); S.bag[t] = Math.min(Parts.MAX, (S.bag[t] || 0) + 1); }
      S.slots.splice(i, 1); if (i < S.slot) S.slot--; Save.changed(); Sound.play('remove', 0.7); toast(s.name + ' deleted. Its parts are back in your bag.'); paintSlots(); }
  };
  $('slotNew').onclick = () => { if (S.slots.length >= Save.SLOTS) return; let k = S.slots.length + 1; while (S.slots.some(s => s.name === 'Track ' + k)) k++; S.slots.push({ name: 'Track ' + k, track: '', n: 1 }); useSlot(S.slots.length - 1); paintSlots(); };
  $('slotRename').onclick = () => { const v = $('slotName').value.trim().slice(0, 24); if (!v) return; S.slots[S.slot].name = v; Save.changed(); Sound.play('click', 0.5); paintSlots(); };
  $('slotsBtn').onclick = () => openPanel('slots');
  $('packBtn').onclick = () => openPanel('pack'); $('setBtn').onclick = () => openPanel('set');
  const back = () => { try { if (inHub && window.parent.history) window.parent.history.back(); } catch (e) { } };
  $('hubBtn').onclick = back; $('menuHub').onclick = back;
  // Track Storage: every part, free, never runs out
  let boothG = 'Straights';
  function paintBooth() {
    $('boothTabs').innerHTML = Parts.GROUPS.map(g => `<button data-g="${g}" class="${g === boothG ? 'on' : ''}">${g}</button>`).join('');
    $('boothGrid').innerHTML = Parts.LIST.filter(p => p.group === boothG).map(p => `<div class="item"><img src="${Thumbs.get(p.id)}" alt=""><b>${esc(p.name)}</b><small>${p.L} m · in your bag: ${fmt(S.bag[p.id] || 0)}</small><div class="two">${[1, 10, 100, 1000].map(n => `<button data-k="${p.id}" data-n="${n}">Take ${fmt(n)}</button>`).join('')}</div></div>`).join('');
  }
  $('boothTabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; boothG = b.dataset.g; Sound.play('click', 0.4); paintBooth(); };
  $('boothGrid').onclick = e => { const b = e.target.closest('button[data-k]'); if (!b) return; const k = +b.dataset.k, n = +b.dataset.n; S.bag[k] = Math.min(Parts.MAX, (S.bag[k] || 0) + n); Save.changed(); Sound.play('take', 0.8, 0.95 + Math.random() * 0.1); toast('Took ' + fmt(n) + ' ' + Parts.LIST[k].name + (n === 1 ? '' : ' parts') + '.'); paintBooth(); };
  function paintPack() {
    const ids = Object.keys(S.bag).map(Number).filter(k => S.bag[k] > 0).sort((a, b) => a - b);
    $('packCount').textContent = fmt(bagCount()) + ' parts';
    $('packGrid').innerHTML = ids.length ? ids.map(k => `<div class="item"><img src="${Thumbs.get(k)}" alt=""><b>${esc(Parts.LIST[k].name)}</b><small>${fmt(S.bag[k])} in your bag</small><div class="two"><button data-k="${k}" data-n="1">Put 1 back</button><button data-k="${k}" data-n="all">Put all back</button></div></div>`).join('') : '<p class="empty">Your bag is empty. The Track Storage booth has every part, free.</p>';
  }
  $('packGrid').onclick = e => { const b = e.target.closest('button[data-k]'); if (!b) return; const k = +b.dataset.k; if (b.dataset.n === 'all') delete S.bag[k]; else { S.bag[k]--; if (S.bag[k] <= 0) delete S.bag[k]; } Save.changed(); Sound.play('take', 0.6, 0.8); paintPack(); };
  function paintSet() {
    document.querySelectorAll('#qRow button').forEach(b => b.classList.toggle('on', b.dataset.q === settings.q));
    $('musicVol').value = Sound.vol.music; $('sfxVol').value = Sound.vol.sfx; $('saveState').textContent = Save.status;
  }
  document.querySelectorAll('#qRow button').forEach(b => b.onclick = () => { settings.q = b.dataset.q; saveSettings(); paintSet(); $('qNote').textContent = 'Reopen the game to use the new graphics.'; });
  $('musicVol').oninput = e => Sound.set({ music: +e.target.value }); $('sfxVol').oninput = e => Sound.set({ sfx: +e.target.value });
  $('leaveBtn').onclick = () => { closePanels(); leaveWorld(); };
  $('clearBtn').onclick = () => { const b = $('clearBtn'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to put every part back'; return; } delete b.dataset.sure; b.textContent = 'Take my whole track apart';
    const T = myTrack(); for (let i = 1; i < T.n; i++) { const t = Parts.base(T.types[i]); S.bag[t] = Math.min(Parts.MAX, (S.bag[t] || 0) + 1); } T.reset(); View.edited(0); trackChanged(); toast('Your track is back in your bag.'); showHud(); };

  let toastT = 0; function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3000); }
  function paintOnline() { $('online').textContent = Net.role === 'solo' ? 'Playing on your own' : (others.size + 1) + ' on this server'; }

  // ---------- players ----------
  function spawnAtHome() { const B = World.bases[me.plot], w = World.toW(B, 0, -3); me.p.set(w.x, 1.2, w.z); me.v.set(0, 0, 0); camYaw = Math.atan2(w.x - B.gateSpot.x, w.z - B.gateSpot.z); camTarget.copy(me.p); me.space = -1; World.setPlace(-1); View.show(null); }
  function setOwner(pi, name) { owners[pi] = name || null; World.setGateName(pi, name); if (!name && pi !== me.plot) tracks[pi].reset(); }
  function addOther(id, d) {
    let o = others.get(id); if (o) { scene.remove(o.mesh); if (o.ship) scene.remove(o.ship); }
    o = { name: String(d.name || 'Player').replace(/[<>]/g, '').slice(0, 16), c1: d.c1, c2: d.c2, w: Wardrobe.clean(d.w), plot: d.plot, tp: null, space: -1, ride: null, ship: null };
    o.mesh = playerMesh(o.c1, o.c2, o.w); o.mesh.add(o.tag = nameTag(o.name)); tagUp(o); o.mesh.visible = false; scene.add(o.mesh); others.set(id, o);
    if (o.plot >= 0 && o.plot < World.NPLOT) { setOwner(o.plot, o.name); if (d.trk) { tracks[o.plot].unpack(d.trk); if (View.track === tracks[o.plot]) View.edited(0); } }
    paintOnline();
  }
  const tagUp = o => { if (o.tag) o.tag.position.y = o.w && o.w.hat !== 'none' ? 1.45 : 1.1; };
  // someone changed their look in the wardrobe
  function lookOther(id, m) {
    const o = others.get(id); if (!o) return; const w = Wardrobe.clean(m.w); if (!w) return;
    o.w = w; if (okCol(m.c1)) o.c1 = m.c1; if (okCol(m.c2)) o.c2 = m.c2;
    const old = o.mesh; o.mesh = playerMesh(o.c1, o.c2, o.w); o.mesh.position.copy(old.position); o.mesh.visible = old.visible; old.remove(o.tag); o.mesh.add(o.tag); tagUp(o); scene.remove(old); scene.add(o.mesh);
    if (o.ship) { scene.remove(o.ship); o.ship = null; }
  }
  function dropOther(id) {
    const o = others.get(id); if (!o) return; scene.remove(o.mesh); if (o.ship) scene.remove(o.ship); others.delete(id);
    if (o.plot >= 0 && o.plot < World.NPLOT && o.plot !== me.plot) { setOwner(o.plot, null); if (me.space === o.plot) { toast(o.name + ' left, so their track closed.'); goPlaza(o.plot); } }
    paintOnline();
  }
  // show another player only if they're in the same place as you, in their ship if they're riding
  function syncOther(o) {
    const here = o.space === me.space; o.mesh.visible = here && !!o.tp && !o.ride;
    if (here && o.ride && tracks[o.space]) {
      if (!o.ship) { o.ship = Ship.build(o.c1, o.c2, 5); const b = playerMesh(o.c1, o.c2, o.w, 0.27); b.position.set(0, 1.12, -0.2); o.ship.add(b); const tg = nameTag(o.name); tg.position.y = 2.2; o.ship.add(tg); scene.add(o.ship); }
      const T = tracks[o.space], i = Math.max(0, Math.min(T.n - 1, o.ride[0] | 0)), a = Parts.at(T.frame(i), T.types[i], +o.ride[1] || 0);
      o.ship.visible = true; o.ship.position.set(...a.p); o.ship.quaternion.set(...a.q); Ship.tick(o.ship, +o.ride[2] || 0, performance.now() / 1000);
    } else if (o.ship) o.ship.visible = false;
  }

  // ---------- networking (PeerJS, the same server system as Nautic Online and Space Fruit Garden) ----------
  Net.role = 'off';
  const plotOf = new Map(); // keeper: id -> plot ('host' is the keeper)
  const plotTrk = Array(World.NPLOT).fill(''); // keeper: each base's packed track, for players who join later
  function freePlot() { const used = new Set(plotOf.values()); for (let i = 0; i < World.NPLOT; i++) if (!used.has(i)) return i; return -1; }
  function sendTrack() { const d = S.track || myTrack().pack(); if (Net.role === 'guest') Net.toKeeper({ t: 'trk', d }); else if (Net.role === 'keeper') { plotTrk[me.plot] = d; Net.toAll({ t: 'trk', id: 'host', d }); } }
  const hello = () => ({ name: myName(), ...myCols(), w: Wardrobe.look(), trk: S.track || myTrack().pack() });
  const cleanTrk = d => typeof d === 'string' && d.length < 12000000 && /^[A-Za-z0-9+/=]*$/.test(d) ? d : '';
  function gotTrack(o, d) { d = cleanTrk(d); if (!o || !d || o.plot < 0 || o.plot >= World.NPLOT || o.plot === me.plot) return; tracks[o.plot].unpack(d); if (View.track === tracks[o.plot]) View.edited(0); if (me.space === o.plot) showHud(); }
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
          for (const [id, o] of others) players[id] = { name: o.name, c1: o.c1, c2: o.c2, w: o.w, plot: o.plot, trk: plotTrk[o.plot] };
          Net.toOne(from, { t: 'welcome', you: pl, id: from, players });
          const trk = cleanTrk(m.trk); plotTrk[pl] = trk;
          const d = { name: m.name, c1: m.c1, c2: m.c2, w: m.w, plot: pl, trk };
          addOther(from, d); Net.toAll({ t: 'join', id: from, d }, from);
        } else if (m.t === 'st') { const o = others.get(from); if (o) readSt(o, m); }
        else if (m.t === 'trk') { const o = others.get(from); if (o) { const d = cleanTrk(m.d); plotTrk[o.plot] = d; gotTrack(o, d); Net.toAll({ t: 'trk', id: from, d }, from); } }
        else if (m.t === 'look') { lookOther(from, m); const o = others.get(from); if (o) Net.toAll({ t: 'look', id: from, w: o.w, c1: o.c1, c2: o.c2 }, from); }
        return;
      }
      if (m.t === 'welcome') {
        Net.myId = m.id; me.plot = +m.you || 0; setupMine();
        for (const [id, d] of Object.entries(m.players || {})) if (id !== m.id) addOther(id, d);
        spawnAtHome(); entered();
      } else if (m.t === 'full') { toast('This server is full (6 players). Try another server.'); leaveWorld(); }
      else if (m.t === 'join') { if (m.id !== Net.myId) addOther(m.id, m.d); }
      else if (m.t === 'leave') dropOther(m.id);
      else if (m.t === 'look') { if (m.id !== Net.myId) lookOther(m.id, m); }
      else if (m.t === 'st') { for (const a of m.all || []) { if (a.id === Net.myId) continue; const o = others.get(a.id); if (o) readSt(o, a); } }
      else if (m.t === 'trk') gotTrack(others.get(m.id), m.d);
    },
  });
  function readSt(o, m) {
    if (Array.isArray(m.p)) o.tp = (o.tp || new THREE.Vector3()).set(+m.p[0] || 0, +m.p[1] || 0, +m.p[2] || 0);
    o.space = Number.isInteger(m.s) && m.s >= -1 && m.s < World.NPLOT ? m.s : -1;
    o.ride = Array.isArray(m.r) ? [+m.r[0] || 0, +m.r[1] || 0, +m.r[2] || 0] : null;
  }
  const myState = () => ({ p: [+me.p.x.toFixed(2), +me.p.y.toFixed(2), +me.p.z.toFixed(2)], s: me.space, r: ride.on && !ride.fly ? [ride.i, +ride.d.toFixed(2), +ride.v.toFixed(1)] : null });
  let netTimer = 0;
  function netTick(dt) {
    netTimer += dt; if (netTimer < 0.1) return; netTimer = 0;
    if (Net.role === 'guest') Net.toKeeper({ t: 'st', ...myState() });
    else if (Net.role === 'keeper' && Net.count()) {
      const all = [{ id: 'host', ...myState() }];
      for (const [id, o] of others) if (o.tp) all.push({ id, p: [o.tp.x, o.tp.y, o.tp.z], s: o.space, r: o.ride });
      Net.toAll({ t: 'st', all });
    }
  }

  // ---------- menu, colours and servers ----------
  const COLS = ['#d8452e', '#e8862a', '#f0c63c', '#6fae3c', '#2e8a5a', '#2fa8b8', '#3f6fd8', '#6a4ab8', '#c04a98', '#f2f0e8', '#8a8a86', '#2a2c30'];
  const look = (() => { try { return Object.assign({ c1: '#3f6fd8', c2: '#f2f0e8' }, JSON.parse(localStorage.getItem('tracks.look') || '{}')); } catch (e) { return { c1: '#3f6fd8', c2: '#f2f0e8' }; } })();
  const saveLook = () => { try { localStorage.setItem('tracks.look', JSON.stringify(look)); } catch (e) { } };
  // your colours: from the wardrobe (the same as Nautic Online), or the old swatches if it didn't load
  const myCols = () => { const L = Wardrobe.look(); return L ? { c1: L.color, c2: L.color2 } : { c1: look.c1, c2: look.c2 }; };
  function wardrobeWorn() {
    paintSwatches();
    if (!me.mesh) return;
    const old = me.mesh; me.mesh = playerMesh(look.c1, look.c2, Wardrobe.look()); me.mesh.position.copy(old.position); me.mesh.visible = old.visible; scene.remove(old); scene.add(me.mesh);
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
  function myName() { return (account && account.name) || 'Builder'; }
  $('nameShow').textContent = myName();
  // your own track goes on whichever base you got on this server
  function setupMine() { const T = tracks[me.plot]; if (!S.track || !T.unpack(S.track)) T.reset(); setOwner(me.plot, myName()); }
  let server = null, entering = false;
  async function connect(quiet) {
    $('menuMsg').textContent = quiet ? '' : 'Finding the server...';
    try {
      const role = await Net.connect(server ? Servers.worldId(server.id) : null);
      Net.role = role;
      if (role === 'keeper') { plotOf.clear(); plotOf.set('host', me.plot = 0); setupMine(); plotTrk[0] = S.track; spawnAtHome(); entered(); }
      else Net.toKeeper({ t: 'hi', ...hello() });
    } catch (e) { solo(); toast("Couldn't reach the servers. Playing on your own for now."); }
  }
  function solo() { Net.role = 'solo'; me.plot = 0; setupMine(); spawnAtHome(); entered(); }
  function entered() { $('menu').classList.add('hidden'); $('srvPanel').classList.add('hidden'); $('hud').classList.remove('hidden'); entering = false; paintOnline(); showHud(); }
  function play(srv) {
    if (entering) return; entering = true; server = srv || null; Sound.start();
    if (me.mesh) scene.remove(me.mesh); me.mesh = playerMesh(look.c1, look.c2, Wardrobe.look()); scene.add(me.mesh); Wardrobe.close();
    if (TEST && params.has('solo')) { solo(); return; }
    connect();
  }
  function leaveWorld() {
    if (ride.on) getOut(); if (build.on) stopBuild();
    Net.leave(); Net.role = 'off'; for (const id of [...others.keys()]) dropOther(id);
    for (let i = 0; i < World.NPLOT; i++) setOwner(i, null);
    if (me.mesh) { scene.remove(me.mesh); me.mesh = null; } me.space = -1; World.setPlace(-1); View.clear(); View.show(null);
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
    if (!box.children.length) box.innerHTML = '<p class="empty">No servers yet. Make one below, or play on the main server.</p>';
  }
  $('srvMake').onclick = () => {
    const name = ($('srvName').value || '').trim().replace(/[<>]/g, '').slice(0, 30) || (myName() + "'s tracks");
    const s = Servers.put({ id: Servers.newId(), name, vis: srvVis, made: Date.now(), owner: myName() });
    try { navigator.clipboard.writeText(Servers.link(s.id)); toast('Server made. Its link is copied.'); } catch (e) { toast('Server made.'); }
    listServers();
  };
  setInterval(() => { if (server && Net.role === 'keeper') Servers.advertise(server, others.size + 1); }, 20000);
  if (params.get('server')) { const id = params.get('server').split('.')[0]; if (/^[a-z0-9]{6,16}$/.test(id)) { server = Servers.get(id) || Servers.put({ id, name: 'Server', vis: 'link', made: Date.now() }); $('playBtn').textContent = 'Join server'; } }
  try { Servers.warm(); } catch (e) { }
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
    const accel = me.grounded ? 34 : 12, max = 8;
    me.v.x += wx * accel * dt; me.v.z += wz * accel * dt;
    const hv = Math.hypot(me.v.x, me.v.z); if (hv > max) { me.v.x *= max / hv; me.v.z *= max / hv; }
    if (me.grounded && il < 0.05) { const f = Math.max(0, 1 - 5 * dt); me.v.x *= f; me.v.z *= f; }
    me.v.y -= 24 * dt;
    if (jumpReq && me.grounded && !panel) { me.v.y = 8.2; Sound.play('jump', 0.5); }
    jumpReq = false;
    me.p.addScaledVector(me.v, dt);
    const r = Phys.collide(me.p, me.v, ballR);
    if (r.grounded && !wasGround && performance.now() - me.lastGround > 300) Sound.play('land', 0.35);
    me.grounded = r.grounded; wasGround = me.grounded; if (me.grounded) me.lastGround = performance.now();
    if (me.p.y < -40) { if (me.space === -1) spawnAtHome(); else { me.p.set(0, 1.2, -PAD_IN); me.v.set(0, 0, 0); } toast('You fell off. Back on the deck.'); }
  }

  // ---------- loop ----------
  let last = performance.now(), acc = 0, frames = 0;
  function loop(now) {
    requestAnimationFrame(loop); const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const playing = !!me.mesh && $('menu').classList.contains('hidden');
    if (playing) {
      if (ride.on) { stepRide(dt); Ship.tick(ride.ship, ride.v, now / 1000); const sp = Math.abs(ride.v); Sound.loop('wind', Math.min(0.9, sp / 40), 0.6 + sp / 70); Sound.loop('rattle', sp > 0.5 ? Math.min(0.8, 0.25 + sp / 60) : 0, 0.55 + sp / 45); Sound.loop('roll', 0); }
      else if (!build.on) {
        acc += dt; while (acc > 1 / 60) { step(1 / 60); acc -= 1 / 60; }
        me.mesh.position.copy(me.p);
        const hv = Math.hypot(me.v.x, me.v.z);
        if (me.grounded && hv > 0.01) { axis.set(me.v.z, 0, -me.v.x).normalize(); q.setFromAxisAngle(axis, hv * dt / ballR); Wardrobe.roll(me.mesh, q); }
        Wardrobe.step(me.mesh, dt, me.grounded);
        Sound.loop('roll', me.grounded ? Math.min(0.5, hv / 14) : 0, 0.7 + hv / 18); checkGates(dt);
      } else Sound.loop('roll', 0);
      updateCamera(dt);
      if ((frames & 7) === 0) { action = findAction(); actionBtn.classList.toggle('hidden', !action); if (action) { actionBtn.textContent = action.label; actionBtn.disabled = !!action.off; } actionBtn2.classList.toggle('hidden', !action2); if (action2) actionBtn2.textContent = action2.label; }
      if ((frames & 31) === 0 && me.space >= 0) showHud();
      netTick(dt);
    } else { const t = now / 1000 * 0.05; camera.up.set(0, 1, 0); camera.position.set(Math.cos(t) * 78, 34, Math.sin(t) * 78); camera.lookAt(0, -4, 0); Sound.loop('roll', 0); }
    for (const o of others.values()) { if (o.tp) { const bx = o.mesh.position.x, bz = o.mesh.position.z; o.mesh.position.lerp(o.tp, Math.min(1, dt * 10)); const mx = o.mesh.position.x - bx, mz = o.mesh.position.z - bz, l = Math.hypot(mx, mz); if (l > 0.001) { axis.set(mz, 0, -mx).normalize(); q.setFromAxisAngle(axis, l / 0.5); Wardrobe.roll(o.mesh, q); } } syncOther(o); Wardrobe.step(o.mesh, dt, true); }
    Wardrobe.update(dt, camera);
    // the sun's shadows follow whatever you are looking at
    const focus = ride.on && ride.ship ? ride.ship.position : build.on ? buildFocus : me.p;
    sun.position.copy(focus).addScaledVector(sun.userData.dir, 80); sun.target.position.copy(focus); sun.target.updateMatrixWorld();
    View.update(camera.position, dt); World.tick(now / 1000, dt, camera.position);
    renderer.render(scene, camera);
    if (++frames === 3) $('loading').classList.add('hidden');
  }
  Save.load().then(s => {
    S = s; paintSwatches(); requestAnimationFrame(loop);
    if (TEST) window.__t = { S: () => S, me, ride, build, tracks, View, openPanel, play, goSpace, goPlaza, spawnShip, getOut, startBuild, stopBuild, place, removeAt, move, cam: v => { if (v) { camYaw = v[0]; camPitch = v[1]; camDist = v[2]; } return [camYaw, camPitch, camDist]; }, Save, World, settings, camera, others };
  });
  addEventListener('pointerdown', () => Sound.start(), { once: true });
})();
