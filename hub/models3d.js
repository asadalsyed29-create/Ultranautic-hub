// Browse Models: the turning 3D picture of a model on its page (drag to turn it, pinch or wheel to zoom).
// It draws the model's real parts, the same shapes BuildX uses, with three.js from Studio Prism's lib folder.
const HubModel3D = (() => {
  let loading = null;
  function three() {
    if (window.THREE) return Promise.resolve();
    if (!loading) loading = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'studio/lib/three.min.js'; s.onload = res; s.onerror = () => { loading = null; rej(new Error('Could not load the 3D picture.')); }; document.head.append(s); });
    return loading;
  }
  // BuildX's own shapes, as points and faces in a 1x1x1 box (same as nauticx/index.html GEO)
  const v = (x, y, z) => [x * .5, y * .5, z * .5];
  const POLY = {
    Wedge: () => [[v(-1, -1, -1), v(1, -1, -1), v(1, -1, 1), v(-1, -1, 1)].reverse(), [v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1)], [v(-1, -1, -1), v(-1, 1, 1), v(1, 1, 1), v(1, -1, -1)], [v(-1, -1, -1), v(-1, -1, 1), v(-1, 1, 1)], [v(1, -1, -1), v(1, 1, 1), v(1, -1, 1)]],
    CornerWedge: () => { const A = v(-1, -1, -1), B = v(1, -1, -1), C = v(1, -1, 1), D = v(-1, -1, 1), T = v(1, 1, 1); return [[A, B, C, D].reverse(), [B, T, C], [C, T, D], [A, T, B], [D, T, A]]; }
  };
  function polyGeo(faces) {
    const p = [];
    for (const f of faces) for (let k = 1; k < f.length - 1; k++) p.push(...f[0], ...f[k], ...f[k + 1]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
  }
  function meshGeo(M) {
    const p = []; for (const t of M.t || []) for (const i of t) { const q = M.v[i]; if (!q) return null; p.push(q[0], q[1], q[2]); }
    if (!p.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
  }
  // a part's shape in a 1x1x1 box; double: show both sides
  function geoOf(props) {
    const s = props.Shape;
    if (s === 'Ball') return { g: new THREE.SphereGeometry(.5, 32, 20) };
    if (s === 'Cylinder') { const g = new THREE.CylinderGeometry(.5, .5, 1, 32); g.rotateZ(-Math.PI / 2); return { g }; } // BuildX cylinders lie along X
    if (s === 'Cone') { const g = new THREE.ConeGeometry(.5, 1, 32); g.rotateZ(-Math.PI / 2); return { g }; }
    if (POLY[s]) return { g: polyGeo(POLY[s]()), double: true };
    if (s === 'Mesh' && props.Mesh && props.Mesh.v) { const g = meshGeo(props.Mesh); if (g) return { g, double: true }; }
    if (s === 'Gem' || s === 'EmeraldCut' || s === 'Crystal') return { g: new THREE.OctahedronGeometry(.5, 0) };
    return { g: new THREE.BoxGeometry(1, 1, 1) };
  }
  const MATS = { Metal: [.35, .85], DiamondPlate: [.4, .8], CorrodedMetal: [.7, .6], SmoothPlastic: [.3, 0], Glass: [.08, 0], Ice: [.15, 0], Marble: [.3, 0], Neon: [.5, 0], Plastic: [.55, 0] };
  function matOf(props) {
    const m = props.Material || 'Plastic', [rough, metal] = MATS[m] || [.85, 0];
    const col = new THREE.Color(/^#[0-9a-f]{6}$/i.test(props.Color || '') ? props.Color : '#a3a2a5');
    const op = 1 - Math.min(1, Math.max(0, +props.Transparency || 0));
    const M = new THREE.MeshStandardMaterial({ color: col, roughness: Math.max(.05, rough - (+props.Reflectance || 0) * .5), metalness: metal, transparent: op < 1 || m === 'Glass', opacity: m === 'Glass' ? Math.min(op, .55) : op });
    if (m === 'Neon') { M.emissive = col.clone(); M.emissiveIntensity = 1.1; }
    return M;
  }
  // every part of the model, with its place, size and turn (BuildX turns Y, then X, then Z, in degrees)
  function partsOf(spec) {
    const out = [], walk = (o, depth) => { if (!o || depth > 40) return; if (o.cls === 'Model') (o.parts || []).forEach(k => walk(k, depth + 1)); else if (o.props && o.props.Position && o.props.Size) out.push(o); };
    walk(spec, 0); return out;
  }

  // mount the picture in a box; returns a stop function
  async function mount(box, spec) {
    await three();
    if (!box.isConnected) return () => { };
    const W = () => Math.max(50, box.clientWidth), H = () => Math.max(50, box.clientHeight);
    THREE.ColorManagement.legacyMode = false; // part colours are normal (sRGB) colours, like in BuildX
    let R; try { R = new THREE.WebGLRenderer({ antialias: true, alpha: false }); } catch (e) { box.innerHTML = '<p class="note" style="padding:12px">This device can\'t show 3D pictures.</p>'; return () => { }; }
    R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.setSize(W(), H()); R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1;
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
    box.innerHTML = ''; box.append(R.domElement); R.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none';
    const sc = new THREE.Scene(); sc.background = new THREE.Color(0x0b1a2e);
    const cam = new THREE.PerspectiveCamera(40, W() / H(), .1, 20000);
    sc.add(new THREE.HemisphereLight(0xdfeaff, 0x30343a, .75));
    const sun = new THREE.DirectionalLight(0xfff1dc, 1.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sc.add(sun, sun.target);
    const fill = new THREE.DirectionalLight(0x9fc4ff, .35); sc.add(fill);
    // soft reflections for shiny parts
    const pm = new THREE.PMREMGenerator(R), envS = new THREE.Scene();
    envS.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12), new THREE.MeshBasicMaterial({ color: 0x8ea4c4, side: THREE.BackSide })));
    for (const [x, y, z] of [[8, 9, 4], [-9, 6, -5]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.4, 1.4), side: THREE.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); envS.add(p); }
    sc.environment = pm.fromScene(envS, .04).texture;
    const grp = new THREE.Group(); sc.add(grp);
    const parts = partsOf(spec), D2R = Math.PI / 180;
    for (const o of parts) {
      const p = o.props, { g, double } = geoOf(p), M = matOf(p); if (double) M.side = THREE.DoubleSide;
      const me = new THREE.Mesh(g, M); me.castShadow = me.receiveShadow = !(+p.Transparency >= .99);
      me.position.set(...p.Position.map(Number)); me.scale.set(...p.Size.map(x => Math.max(.001, Math.abs(+x || 0))));
      const r = (p.Orientation || [0, 0, 0]).map(a => (+a || 0) * D2R); me.rotation.set(r[0], r[1], r[2], 'YXZ');
      if (+p.Transparency >= .99) me.visible = false;
      grp.add(me);
    }
    const bb = new THREE.Box3().setFromObject(grp); if (bb.isEmpty()) bb.set(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 2, 1));
    const ctr = bb.getCenter(new THREE.Vector3()), size = bb.getSize(new THREE.Vector3()), rad = Math.max(1, size.length() / 2);
    // ground with a soft shadow
    const ground = new THREE.Mesh(new THREE.CircleGeometry(rad * 4, 64), new THREE.MeshStandardMaterial({ color: 0x24344a, roughness: .95 })); ground.rotation.x = -Math.PI / 2; ground.position.y = bb.min.y - .01; ground.receiveShadow = true; sc.add(ground);
    sun.position.set(ctr.x + rad * 1.6, ctr.y + rad * 2.4, ctr.z + rad * 1.2); sun.target.position.copy(ctr);
    const sh = sun.shadow.camera; sh.left = sh.bottom = -rad * 1.6; sh.right = sh.top = rad * 1.6; sh.near = .1; sh.far = rad * 8; sh.updateProjectionMatrix();
    fill.position.set(ctr.x - rad, ctr.y + rad * .5, ctr.z - rad * 1.5);
    let yaw = .7, pitch = .32, dist = rad / Math.sin(20 * D2R) * 1.05, spin = true, run = true, raf = 0, last = performance.now();
    const place = () => { cam.position.set(ctr.x + Math.sin(yaw) * Math.cos(pitch) * dist, ctr.y + Math.sin(pitch) * dist, ctr.z + Math.cos(yaw) * Math.cos(pitch) * dist); cam.lookAt(ctr); cam.near = Math.max(.05, dist / 500); cam.far = dist * 20; cam.updateProjectionMatrix(); };
    const frame = t => { if (!run) return; raf = requestAnimationFrame(frame); if (!box.isConnected) { stop(); return; } const dt = Math.min(.05, (t - last) / 1000); last = t; if (spin) yaw += dt * .35; place(); R.render(sc, cam); };
    raf = requestAnimationFrame(frame);
    const ptrs = new Map(); let pinch = 0;
    const el = R.domElement;
    el.addEventListener('pointerdown', e => { spin = false; el.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
    el.addEventListener('pointermove', e => {
      const p = ptrs.get(e.pointerId); if (!p) return;
      if (ptrs.size === 1) { yaw -= (e.clientX - p[0]) * .008; pitch = Math.max(-.2, Math.min(1.45, pitch + (e.clientY - p[1]) * .006)); }
      ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) dist = Math.max(rad * .6, Math.min(rad * 12, dist * pinch / d)); pinch = d; }
    });
    const up = e => { ptrs.delete(e.pointerId); pinch = 0; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { e.preventDefault(); spin = false; dist = Math.max(rad * .6, Math.min(rad * 12, dist * Math.exp(e.deltaY * .001))); }, { passive: false });
    const ro = new ResizeObserver(() => { R.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); }); ro.observe(box);
    function stop() { if (!run) return; run = false; cancelAnimationFrame(raf); ro.disconnect(); grp.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); }); pm.dispose(); R.dispose(); try { R.forceContextLoss(); } catch (e) { } }
    return stop;
  }
  return { mount, partsOf };
})();
window.HubModel3D = HubModel3D;
