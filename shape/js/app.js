// Text to Shape: type, pick Line / Sphere / Cube, and turn the shape around with a finger
(() => {
  const $ = id => document.getElementById(id);
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  let acct = null; try { acct = JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); } catch (e) { }
  const KEY = 'text-to-shape';

  $('hubBtn').onclick = () => { try { parent.postMessage({ t: 'ultranautic', close: true }, location.origin); } catch (e) { } if (window.parent === window) location.href = '../'; else history.back(); };
  if (!LOCAL && !(acct && String(acct.name || '').toLowerCase() === 'outernautica')) { $('app').classList.add('hidden'); $('gate').classList.remove('hidden'); return; }

  let S = { text: 'bob koala', base: 'line', perWord: true };
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || 'null') || {}); } catch (e) { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
  const touch = matchMedia('(pointer: coarse)').matches, DETAIL = touch ? 1 : 2;

  // ---------- 3D ----------
  const cv = $('cv'), view = cv.parentElement;
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio || 1, touch ? 2 : 2.5));
  R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 0.9;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, 0.05, 200);

  // studio lighting for reflections: a dim room with a few soft light panels
  (function studio() {
    const env = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1);
    const room = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: 0x1c1f27, side: THREE.BackSide })); room.scale.set(20, 12, 20); room.position.y = 4; env.add(room);
    const panel = (x, y, z, sx, sy, sz, c) => { const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(c) })); m.position.set(x, y, z); m.scale.set(sx, sy, sz); env.add(m); return m; };
    panel(0, 9.8, 0, 7, 0.1, 5, 0xffffff).material.color.multiplyScalar(5);      // big soft top light
    panel(-9.8, 4, 1, 0.1, 5, 6, 0xfff1e0).material.color.multiplyScalar(3.2);   // warm side
    panel(9.8, 3, -2, 0.1, 3, 5, 0xdfe9ff).material.color.multiplyScalar(2.2);   // cool side
    panel(0, 2, -9.8, 8, 2, 0.1, 0xffffff).material.color.multiplyScalar(1.4);   // back strip
    panel(0, -1.9, 0, 30, 0.1, 30, 0x2a2d35);                                    // floor
    const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(env, 0.035).texture; pm.dispose();
  })();
  const key = new THREE.DirectionalLight(0xfff4e8, 1.6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
  scene.add(key, key.target);
  scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x30281f, 0.25));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.32 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xc98f6e, roughness: 0.38, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.22, sheen: 0.25, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xfff2e6) });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);

  // camera orbits round the shape
  const O = { yaw: -0.5, pitch: 0.38, dist: 6, fit: 6, vy: 0, vp: 0 };
  let dirty = true, radius = 1.5, extent = [2.6, 2.6];
  function place() {
    O.pitch = Math.max(-0.12, Math.min(1.35, O.pitch)); O.dist = Math.max(O.fit * 0.3, Math.min(O.fit * 3, O.dist));
    const cp = Math.cos(O.pitch);
    cam.position.set(Math.sin(O.yaw) * cp * O.dist, Math.sin(O.pitch) * O.dist, Math.cos(O.yaw) * cp * O.dist); cam.lookAt(0, 0, 0);
    dirty = true;
  }
  function fit() {
    const a = cam.aspect, t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const byH = (extent[1] / 2) / t, byW = (extent[0] / 2) / (t * a);
    O.fit = Math.max(byH, byW) * (S.base === "line" ? 1.25 : 1.4); O.dist = O.fit; place();
  }
  function resize() {
    const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return;
    R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); fit();
  }
  addEventListener('resize', resize); new ResizeObserver(resize).observe(view);

  function rebuild() {
    const g = TextShape.build(S.text, S.base, S.perWord, DETAIL);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(g.pos, 3));
    geo.setIndex(g.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(g.idx, 1) : new THREE.Uint16BufferAttribute(g.idx, 1));
    geo.computeVertexNormals(); geo.computeBoundingBox(); geo.computeBoundingSphere();
    mesh.geometry.dispose(); mesh.geometry = geo;
    const bb = geo.boundingBox; floor.position.y = bb.min.y - 0.002;
    // the shape sits in the middle of the view
    mesh.position.y = 0; radius = geo.boundingSphere.radius;
    extent = [Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z), bb.max.y - bb.min.y];
    const span = Math.max(radius, 1.5); key.position.set(span * 0.9, span * 2.2, span * 1.2); key.target.position.set(0, 0, 0);
    const sc = key.shadow.camera; sc.left = -span * 1.3; sc.right = span * 1.3; sc.top = span * 1.3; sc.bottom = -span * 1.3; sc.near = 0.1; sc.far = span * 6; sc.updateProjectionMatrix();
    fit();
  }

  // ---------- drag to turn, pinch or wheel to zoom ----------
  const pts = new Map(); let pinch = 0, last = 0;
  view.addEventListener('pointerdown', e => { if (e.target.id === 'resetView') return; view.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); O.vy = O.vp = 0; });
  view.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return;
    if (pts.size === 1) { const dx = e.clientX - p[0], dy = e.clientY - p[1]; O.vy = -dx * 0.008; O.vp = dy * 0.006; O.yaw += O.vy; O.pitch += O.vp; last = performance.now(); place(); }
    p[0] = e.clientX; p[1] = e.clientY;
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) { O.dist *= pinch / d; place(); } pinch = d; }
  });
  const up = e => { pts.delete(e.pointerId); pinch = 0; if (performance.now() - last > 80) O.vy = O.vp = 0; };
  view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
  view.addEventListener('wheel', e => { e.preventDefault(); O.dist *= Math.exp(e.deltaY * 0.0012); place(); }, { passive: false });
  $('resetView').onclick = () => { O.yaw = -0.5; O.pitch = 0.38; O.vy = O.vp = 0; fit(); };

  (function loop() {
    requestAnimationFrame(loop);
    if (!pts.size && (Math.abs(O.vy) > 1e-4 || Math.abs(O.vp) > 1e-4)) { O.yaw += O.vy; O.pitch += O.vp; O.vy *= 0.93; O.vp *= 0.93; place(); }
    if (dirty) { dirty = false; R.render(scene, cam); }
  })();

  // ---------- panel ----------
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function ui() {
    document.querySelectorAll('#base button').forEach(b => b.classList.toggle('on', b.dataset.b === S.base));
    $('lineOpts').classList.toggle('hidden', S.base !== 'line');
    $('perWord').classList.toggle('on', S.perWord);
    $('perHelp').textContent = S.perWord ? 'Each word decides the shape of its part of the line: soft words like "bob" go lumpy, sharp words like "koala" go spiky.' : 'Off: every letter makes its own bumps, soft letters round and sharp letters spiky.';
    const ws = TextShape.words(S.text), show = ws.slice(0, 40);
    $('feel').innerHTML = show.map(o => `<div class="w"><b>${esc(o.w)}</b><span>${o.feel}</span><u><em style="width:${Math.round(8 + o.s * 92)}%"></em></u></div>`).join('') + (ws.length > show.length ? `<div class="more">and ${ws.length - show.length} more</div>` : '');
  }
  let tm = 0;
  const later = () => { clearTimeout(tm); tm = setTimeout(() => { rebuild(); save(); }, 110); };
  $('txt').value = S.text;
  $('txt').addEventListener('input', () => { S.text = $('txt').value; ui(); later(); });
  document.querySelectorAll('#base button').forEach(b => b.onclick = () => { if (S.base === b.dataset.b) return; S.base = b.dataset.b; O.yaw = -0.5; O.pitch = 0.38; ui(); rebuild(); save(); });
  $('perWord').onclick = () => { S.perWord = !S.perWord; ui(); rebuild(); save(); };

  ui(); resize(); rebuild();
  if (LOCAL && /[?&]test\b/.test(location.search)) window.__s = { S, rebuild, ui, O, place, render: () => R.render(scene, cam) };
})();
