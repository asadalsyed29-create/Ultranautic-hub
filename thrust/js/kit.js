// Thrustwalker world kit: the builders every world uses (terrain, sea, sky, houses, trees, fences, gates, doors,
// fuel drops, crates, face chips, townsfolk, carryable things and moving platforms). A world file calls these with
// its own layout. Each piece belongs to a zone: 'out' is the world outside, and every place you go in is its own zone
// built far away from the town (its offset), so only one zone is drawn at a time.
const Kit = (() => {
  let scene, Z = 'out', OFF = [0, 0, 0], zones = {}, mats = {}, anims = [], W = null, q = 'high';
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  function begin(sc, quality) {
    scene = sc; q = quality; Z = 'out'; OFF = [0, 0, 0]; zones = {}; anims = []; Phys.clear();
    W = { drops: [], crates: [], chips: [], npcs: [], gates: [], doors: [], items: [], targets: [], spots: {}, rings: [], triggers: [], fans: [], mirrors: [], plants: [], lights: [], signs: [] };
    zone('out', [0, 0, 0], {});
    return W;
  }
  // start building a zone; o = lighting/fog/music for it
  function zone(id, off = [0, 0, 0], o = {}) {
    Z = id; OFF = off;
    if (!zones[id]) { const g = new THREE.Group(); g.name = id; scene.add(g); zones[id] = { id, g, off, o, bounds: o.bounds || null }; g.visible = id === 'out'; }
    return zones[id];
  }
  const P = (x, y, z) => [x + OFF[0], y + OFF[1], z + OFF[2]];
  const grp = () => zones[Z].g;

  // ---------- materials (painted once, shared) ----------
  function mat(key) {
    if (mats[key]) return mats[key];
    // phones (Medium / Low graphics) get the same painted textures with simple matte lighting, which costs a
    // fraction of the full metal-and-roughness lighting; High keeps the full look
    const SM = o => { if (q === 'high') return new THREE.MeshStandardMaterial(o); const l = {}; for (const k of ['map', 'color', 'transparent', 'opacity', 'alphaTest', 'side', 'depthWrite']) if (o[k] !== undefined) l[k] = o[k]; return new THREE.MeshLambertMaterial(l); };
    const T = (t, o = {}) => SM(Object.assign({ map: t.map, bumpMap: t.bump || null, bumpScale: 0.25, roughness: 0.85, metalness: 0 }, o));
    const defs = {
      plaster: () => T(Paint.plaster(1)), plasterWarm: () => T(Paint.plaster(2, [240, 222, 190])), plasterPink: () => T(Paint.plaster(3, [236, 200, 190])), plasterBlue: () => T(Paint.plaster(4, [196, 214, 226])),
      plasterSalmon: () => T(Paint.plaster(5, [224, 146, 120])), plasterTeal: () => T(Paint.plaster(6, [128, 190, 180])), plasterCream: () => T(Paint.plaster(7, [240, 216, 168])), plasterLav: () => T(Paint.plaster(8, [182, 164, 210])), plasterSky: () => T(Paint.plaster(9, [156, 196, 230])),
      tilesPurple: () => T(Paint.tiles(5, [128, 96, 184])), tilesBlue: () => T(Paint.tiles(6, [62, 96, 200])), tilesTeal: () => T(Paint.tiles(7, [52, 140, 140])),
      archWin: () => new THREE.MeshBasicMaterial({ map: archWinTex(), transparent: true, alphaTest: 0.5 }),
      tiles: () => T(Paint.tiles(2)), bricks: () => T(Paint.bricks(17)), bricksGrey: () => T(Paint.bricks(18, [138, 130, 120])), cobbles: () => T(Paint.cobbles(3)), sand: () => T(Paint.sand(4)), grass: () => T(Paint.grass(5)), cliff: () => T(Paint.cliff(10)),
      wood: () => T(Tex.wood(3, [128, 88, 52], 4)), woodDark: () => T(Tex.wood(13, [84, 56, 36], 5)), woodPale: () => T(Tex.wood(23, [176, 140, 96], 4)), planks: () => T(Tex.wood(33, [140, 100, 62], 6)),
      stones: () => T(Tex.stones(21)), bark: () => T(Tex.bark(5)), rock: () => T(Tex.rock(41)),
      blue: () => T(Paint.painted([46, 104, 160], 31, 1.2), { roughness: 0.6 }), green: () => T(Paint.painted([60, 120, 90], 32, 1.2), { roughness: 0.6 }), red: () => T(Paint.painted([176, 58, 46], 33, 1), { roughness: 0.6 }), yellow: () => T(Paint.painted([228, 180, 60], 34, 1), { roughness: 0.6 }),
      iron: () => T(Paint.painted([62, 66, 72], 35, 0.8), { metalness: 0.6, roughness: 0.5 }), brass: () => T(Paint.brass(11), { metalness: 0.9, roughness: 0.32 }), steel: () => T(Paint.painted([150, 156, 164], 36, 0.5), { metalness: 0.8, roughness: 0.35 }),
      glass: () => SM({ map: Paint.glass(), transparent: true, opacity: 0.55, roughness: 0.05, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide }),
      window: () => SM({ color: 0x1d2a33, roughness: 0.08, metalness: 0.5 }),
      snow: () => T(Paint.snow(6), { roughness: 0.75 }), ice: () => T(Paint.ice(7), { roughness: 0.08, metalness: 0.1 }), logs: () => T(Paint.logs(13)), mine: () => T(Paint.mineRock(14)), crate: () => SM({ map: Paint.crate(16), roughness: 0.8 }),
      leaf: () => SM({ map: frondTex(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.75 }),
      broad: () => SM({ map: Tex.leaf('broad', 82), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.7 }),
      pine: () => SM({ map: pineTex(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.85 }),
      cloth: () => T(Paint.painted([226, 214, 180], 37, 0.3), { roughness: 0.95 }), soil: () => T(Tex.soil(11)), rope: () => SM({ color: 0xb09060, roughness: 1 }),
      dark: () => SM({ color: 0x15171a, roughness: 0.9 })
    };
    mats[key] = defs[key](); return mats[key];
  }
  // a palm frond: a bending rib with long narrow leaflets combed forward on both sides, drawn on transparent
  function frondTex() {
    const W = 256, H = 512, c = Tex.canvas(W, H), x = c.getContext('2d'), r = Tex.rng(71); x.lineCap = 'round';
    for (let k = 0; k < 70; k++) {
      const t = k / 70, y = H - 20 - t * (H - 30), len = Math.sin(Math.min(1, t * 1.15) * Math.PI) * W * 0.48 * (0.8 + r() * 0.3) + 8;
      for (const s of [-1, 1]) { const g = 90 + r() * 70; x.strokeStyle = `rgb(${40 + r() * 40},${g},${36 + r() * 30})`; x.lineWidth = 3 + r() * 2.5 * (1 - t); x.beginPath(); x.moveTo(W / 2, y); x.quadraticCurveTo(W / 2 + s * len * 0.5, y - 10, W / 2 + s * len, y + 18 + r() * 14); x.stroke(); x.strokeStyle = 'rgba(200,230,140,0.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(W / 2, y); x.quadraticCurveTo(W / 2 + s * len * 0.5, y - 10, W / 2 + s * len * 0.95, y + 16); x.stroke(); }
    }
    x.strokeStyle = '#8a7a40'; x.lineWidth = 5; x.beginPath(); x.moveTo(W / 2, H); x.lineTo(W / 2, 8); x.stroke();
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  // a tall arched window lit warm from inside: dark wooden frame, glazing bars, glow brighter at the bottom
  function archWinTex() {
    const W = 128, H = 192, c = Tex.canvas(W, H), x = c.getContext('2d'), r = Tex.rng(57);
    const shape = (inset) => { x.beginPath(); x.moveTo(inset, H - inset); x.lineTo(inset, W / 2); x.arc(W / 2, W / 2, W / 2 - inset, Math.PI, 0); x.lineTo(W - inset, H - inset); x.closePath(); };
    x.fillStyle = '#4a3020'; shape(2); x.fill();
    const g = x.createLinearGradient(0, 14, 0, H - 14); g.addColorStop(0, '#f0b060'); g.addColorStop(0.55, '#ffcf7a'); g.addColorStop(1, '#ffe2a0');
    x.fillStyle = g; shape(14); x.fill();
    for (let k = 0; k < 60; k++) { x.fillStyle = `rgba(${200 + r() * 55},${120 + r() * 80},${40 + r() * 50},${0.05 + r() * 0.1})`; x.fillRect(14 + r() * (W - 28), 30 + r() * (H - 44), 4 + r() * 10, 3 + r() * 8); }
    x.strokeStyle = '#4a3020'; x.lineWidth = 6; x.beginPath(); x.moveTo(W / 2, 14); x.lineTo(W / 2, H - 14); x.moveTo(14, H * 0.56); x.lineTo(W - 14, H * 0.56); x.moveTo(14, W / 2 + 4); x.lineTo(W - 14, W / 2 + 4); x.stroke();
    x.strokeStyle = 'rgba(255,240,200,0.5)'; x.lineWidth = 2; shape(16); x.stroke();
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  // a striped shop awning: white and one colour, with a scalloped edge drawn in
  function awningMat(col) {
    const k = 'awn' + col; if (mats[k]) return mats[k];
    const cols = { red: '#c8423a', blue: '#3a86d0', yellow: '#e8b830', green: '#3a9a6a', purple: '#8a5ac0' }, W = 256, H = 128, c = Tex.canvas(W, H), x = c.getContext('2d'), r = Tex.rng(col.length * 7);
    for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f4f0e6' : (cols[col] || col); x.fillRect(i * W / 8, 0, W / 8 + 1, H); }
    for (let k2 = 0; k2 < 200; k2++) { x.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '60,40,30'},${0.03 + r() * 0.05})`; x.fillRect(r() * W, r() * H, 2 + r() * 8, 1 + r() * 4); }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    mats[k] = q === 'high' ? new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide }) : new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }); return mats[k];
  }
  // pine boughs: a drooping branch of needles drawn on transparent
  function pineTex() {
    const W = 256, H = 256, c = Tex.canvas(W, H), x = c.getContext('2d'), r = Tex.rng(91); x.lineCap = 'round';
    x.strokeStyle = '#4a3424'; x.lineWidth = 5; x.beginPath(); x.moveTo(W / 2, H); x.quadraticCurveTo(W / 2 + 6, H / 2, W / 2, 6); x.stroke();
    for (let k = 0; k < 900; k++) { const t = r(), y = H - t * (H - 10), side = r() < 0.5 ? -1 : 1, len = (1 - t * 0.7) * (W * 0.42) * (0.5 + r() * 0.5); const g = 70 + r() * 60; x.strokeStyle = `rgba(${30 + r() * 30},${g},${50 + r() * 30},${0.6 + r() * 0.4})`; x.lineWidth = 1 + r() * 1.5; x.beginPath(); x.moveTo(W / 2, y); x.lineTo(W / 2 + side * len, y + 8 + r() * 14); x.stroke(); }
    for (let k = 0; k < 140; k++) { x.fillStyle = 'rgba(240,248,255,0.8)'; const t = r(); x.fillRect(W / 2 + (r() - 0.5) * W * 0.7 * (1 - t * 0.6), H - t * H, 3 + r() * 5, 2); }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  function withRep(m, rx, ry) {
    const k = m.uuid + rx.toFixed(2) + 'x' + ry.toFixed(2); if (mats[k]) return mats[k];
    const c = m.clone(); if (m.map) { c.map = m.map.clone(); c.map.needsUpdate = true; c.map.repeat.set(rx, ry); } if (m.bumpMap) { c.bumpMap = m.bumpMap.clone(); c.bumpMap.needsUpdate = true; c.bumpMap.repeat.set(rx, ry); }
    mats[k] = c; return c;
  }
  // ---------- meshes ----------
  function mesh(geo, m, x = 0, y = 0, z = 0, ry = 0, parent) {
    const o = new THREE.Mesh(geo, m); const [X, Y, Zz] = P(x, y, z); o.position.set(X, Y, Zz); o.rotation.y = ry; o.castShadow = q === 'high'; o.receiveShadow = true; (parent || grp()).add(o); return o;
  }
  // a box with world-sized UVs (textures keep their size whatever the box), optionally solid
  function boxGeo(w, h, d, tile = 2) {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal;
    for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); const [a, b] = ax > 0.5 ? [d, h] : ay > 0.5 ? [w, d] : [w, h]; uv.setXY(i, uv.getX(i) * a / tile, uv.getY(i) * b / tile); }
    return g;
  }
  function box(w, h, d, m, x, y, z, ry = 0, o = {}) {
    const me = mesh(boxGeo(w, h, d, o.tile || 2), typeof m === 'string' ? mat(m) : m, x, y + h / 2, z, ry);
    if (o.shadow === false) me.castShadow = false;
    if (o.solid !== false) { const [X, Y, Zz] = P(x, y + h / 2, z); me.userData.phys = Phys.add({ x: X, y: Y, z: Zz, hx: w / 2, hy: h / 2, hz: d / 2, r: ry, zone: Z, slip: o.slip, top: o.top, noCam: o.noCam }); }
    return me;
  }
  function cylinder(r, h, m, x, y, z, o = {}) {
    const me = mesh(new THREE.CylinderGeometry(o.rt || r, r, h, o.seg || 24), typeof m === 'string' ? mat(m) : m, x, y + h / 2, z);
    if (o.solid !== false) { const [X, Y, Zz] = P(x, y, z); me.userData.phys = Phys.addCyl({ x: X, z: Zz, r: Math.max(r, o.rt || 0), y0: Y, y1: Y + h, zone: Z }); }
    return me;
  }
  // a ramp: a box whose top slopes up along its local z (from back to front by rise)
  function ramp(w, d, h0, rise, m, x, y, z, ry = 0) {
    const g = new THREE.BoxGeometry(w, 1, d), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const py = p.getY(i), pz = p.getZ(i); p.setY(i, py > 0 ? h0 + rise * (pz / d + 0.5) : 0); }
    g.computeVertexNormals(); const me = mesh(g, typeof m === 'string' ? withRep(mat(m), w / 2, d / 2) : m, x, y, z, ry);
    const [X, Y, Zz] = P(x, y, z); Phys.add({ x: X, y: Y + h0 / 2, z: Zz, hx: w / 2, hy: h0 / 2, hz: d / 2, r: ry, zone: Z, top: (lx, lz) => rise * (lz / d + 0.5) });
    return me;
  }
  // stairs up along local z
  function stairs(w, n, stepH, stepD, m, x, y, z, ry = 0) {
    const c = Math.cos(ry), s = Math.sin(ry);
    for (let i = 0; i < n; i++) { const lz = i * stepD, hh = (i + 1) * stepH; box(w, hh, stepD, m, x + lz * s, y, z + lz * c, ry); }
  }
  function anim(f) { anims.push({ f, zone: Z }); }
  function tick(t, dt, zid) { for (const a of anims) if (a.zone === zid || a.zone === '*') a.f(t, dt); }

  // ---------- terrain: a height function drawn as a mesh, painted with grass, sand, rock and path by weight ----------
  function terrain(size, seg, h, weights, o = {}) {
    const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, sp = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = h(x, z); p.setY(i, y); const w = weights(x, z, y); sp.set(w, i * 4); }
    g.setAttribute('splat', new THREE.BufferAttribute(sp, 4)); g.computeVertexNormals();
    const texs = o.tex || ['grass', 'sand', 'cliff', 'cobbles'];
    const m = new THREE.MeshStandardMaterial({ map: mat(texs[0]).map, roughness: 0.92, metalness: 0 });
    const ts = texs.map(k => mat(k).map);
    m.onBeforeCompile = sh => {
      sh.uniforms.t1 = { value: ts[1] }; sh.uniforms.t2 = { value: ts[2] }; sh.uniforms.t3 = { value: ts[3] };
      sh.vertexShader = 'attribute vec4 splat;\nvarying vec4 vSplat;\nvarying vec3 vWP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSplat = splat; vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'uniform sampler2D t1, t2, t3;\nvarying vec4 vSplat;\nvarying vec3 vWP;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
        vec2 wuv = vWP.xz * 0.22; vec2 wuv2 = vWP.xz * 0.045;
        vec3 c0 = mix(texture2D(map, wuv).rgb, texture2D(map, wuv2).rgb, 0.35);
        vec3 c1 = texture2D(t1, wuv).rgb;
        vec3 c2 = mix(texture2D(t2, vec2(vWP.x + vWP.z, vWP.y * 1.6) * 0.12).rgb, texture2D(t2, wuv * 0.7).rgb, 0.4);
        vec3 c3 = texture2D(t3, wuv * 1.3).rgb;
        vec4 sw = vSplat / max(0.001, vSplat.x + vSplat.y + vSplat.z + vSplat.w);
        diffuseColor.rgb *= c0 * sw.x + c1 * sw.y + c2 * sw.z + c3 * sw.w;`);
    };
    const me = new THREE.Mesh(g, m); me.receiveShadow = true; me.castShadow = q === 'high'; grp().add(me); return me;
  }
  // the sea: a big gently moving surface, turquoise over the shallows and white where it meets the beach
  function sea(size, seg, ground, level = 0, cols = {}) {
    const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, c = new Float32Array(p.count * 3), deep = new THREE.Color(cols.deep || 0x0f4a6a), shal = new THREE.Color(cols.shallow || 0x2fb8b0), foam = new THREE.Color(0xeef8f4), col = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const gh = ground(p.getX(i), p.getZ(i)), d = level - gh; col.copy(deep).lerp(shal, Math.max(0, Math.min(1, 1 - d / 7))); if (d < 0.7) col.lerp(foam, Math.max(0, Math.min(1, 1 - d / 0.7)) * 0.8); c.set([col.r, col.g, col.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const nm = waterNormals(); nm.repeat.set(size / 14, size / 14);
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.15, normalMap: nm, normalScale: new THREE.Vector2(0.6, 0.6), transparent: true, opacity: 0.93 });
    const u = { time: { value: 0 } };
    m.onBeforeCompile = sh => { sh.uniforms.time = u.time; sh.vertexShader = 'uniform float time;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 wp0 = modelMatrix * vec4(transformed,1.0); transformed.y += sin(wp0.x*0.18 + time*1.1)*0.12 + sin(wp0.z*0.23 + time*0.8)*0.1;'); };
    const me = new THREE.Mesh(g, m); me.position.y = level; me.receiveShadow = true; grp().add(me);
    anim((t) => { u.time.value = t; nm.offset.set(t * 0.012, t * 0.007); });
    return me;
  }
  function waterNormals() {
    const S = 256, h = Tex.fbm(S, S, 77, 6, 4, 0.5), c = Tex.canvas(S), x = c.getContext('2d'), im = x.createImageData(S, S);
    for (let y = 0; y < S; y++) for (let X = 0; X < S; X++) { const i = y * S + X, dx = h[y * S + (X + 1) % S] - h[y * S + (X + S - 1) % S], dy = h[((y + 1) % S) * S + X] - h[((y + S - 1) % S) * S + X]; im.data[i * 4] = 128 - dx * 500; im.data[i * 4 + 1] = 128 - dy * 500; im.data[i * 4 + 2] = 255; im.data[i * 4 + 3] = 255; }
    x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  // sky: a painted dome, a sun glow and drifting painted clouds
  function sky(o) {
    const tx = Paint.skyGrad(o.top, o.mid, o.low, o.sunCol || '255,240,210', o.sunU, o.sunV);
    const s = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 20), new THREE.MeshBasicMaterial({ map: tx, side: THREE.BackSide, fog: false, depthWrite: false })); s.renderOrder = -10; grp().add(s);
    const clouds = new THREE.Group(); grp().add(clouds); const r = Tex.rng(o.seed || 5);
    const ctex = [0, 1, 2].map(k => Paint.cloud(30 + k + (o.seed || 0), o.cloudTint, o.cloudShade));
    for (let k = 0; k < (o.clouds || 18); k++) {
      const m = new THREE.SpriteMaterial({ map: ctex[k % 3], fog: false, depthWrite: false, transparent: true, opacity: 0.92 }), sp = new THREE.Sprite(m), a = r() * 6.28, d = 480 + r() * 260, sc = 140 + r() * 160;
      sp.position.set(Math.cos(a) * d, (o.cloudY || 60) + r() * 90, Math.sin(a) * d); sp.scale.set(sc, sc * 0.5, 1); sp.userData.a = a; sp.userData.d = d; clouds.add(sp);
    }
    anim((t, dt) => { clouds.rotation.y += dt * 0.004; });
    return { tex: tx, dome: s };
  }

  // ---------- town pieces ----------
  const r01 = Tex.rng(1234), rand = () => r01();
  // a white seaside house with a flat roof terrace, parapet, blue door, shuttered windows, sometimes an outside stair
  function house(x, z, w, d, h, ry = 0, o = {}) {
    const c = Math.cos(ry), s = Math.sin(ry), L = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c], y0 = o.y || 0;
    const wallKey = o.wall || ['plasterSalmon', 'plasterTeal', 'plasterCream', 'plasterLav', 'plasterSky', 'plasterWarm'][(rand() * 6) | 0], wall = mat(wallKey);
    box(w, h, d, wall, x, y0, z, ry, { tile: 3 });
    // a brick base round the bottom
    box(w + 0.14, 1.0, d + 0.14, 'bricks', x, y0, z, ry, { solid: false, tile: 2 });
    const roofed = !o.stair && !o.flat;
    // parapet round the roof terrace and a trim line
    const ph = 0.55, pt = 0.22, trim = mat('plasterWarm');
    if (!roofed) for (const [lx, lz, ww, dd] of [[0, d / 2 - pt / 2, w, pt], [0, -d / 2 + pt / 2, w, pt], [w / 2 - pt / 2, 0, pt, d], [-w / 2 + pt / 2, 0, pt, d]]) { const [px, pz] = L(lx, lz); box(ww, ph, dd, trim, px, y0 + h, pz, ry, { tile: 2 }); }
    // door on the front (local +z)
    const doorC = mat(o.door || ['blue', 'green', 'red', 'yellow', 'blue'][(rand() * 5) | 0]);
    const [dx, dz] = L(o.doorX || 0, d / 2 + 0.03); const door = mesh(boxGeo(1.1, 2.1, 0.1, 1), doorC, dx, y0 + 1.05, dz, ry); door.castShadow = false;
    const [fx, fz] = L(o.doorX || 0, d / 2 + 0.02); mesh(boxGeo(1.35, 2.3, 0.08, 1), mat('woodDark'), fx, y0 + 1.15, fz, ry).castShadow = false;
    const [sx, sz] = L(o.doorX || 0, d / 2 + 0.45); box(1.6, 0.18, 0.8, 'stones', sx, y0, sz, ry);
    // windows with shutters on every side
    
    const floors = Math.max(1, Math.floor(h / 2.8));
    for (let f = 0; f < floors; f++) {
      const wy = y0 + 1.5 + f * 2.8 + (f === 0 ? 0.1 : 0);
      for (const [side, len] of [[0, w], [1, d], [2, w], [3, d]]) {
        const n = Math.max(1, Math.floor(len / 3)); for (let k = 0; k < n; k++) {
          const u = (k + 0.5) / n * len - len / 2; if (side === 0 && f === 0 && Math.abs(u - (o.doorX || 0)) < 1.3) continue;
          const [lx, lz, rr] = side === 0 ? [u, d / 2, 0] : side === 1 ? [w / 2, u, Math.PI / 2] : side === 2 ? [u, -d / 2, Math.PI] : [-w / 2, u, -Math.PI / 2];
          const nx = Math.sin(rr), nz = Math.cos(rr), [wx, wz] = L(lx + nx * 0.02, lz + nz * 0.02);
          const wm = mesh(new THREE.PlaneGeometry(0.95, 1.42), mat('archWin'), wx, wy + 0.1, wz, ry + rr); wm.castShadow = false;
          const [bx, bz] = L(lx + nx * 0.1, lz + nz * 0.1); mesh(boxGeo(1.15, 0.1, 0.2, 1), mat('woodDark'), bx, wy - 0.64, bz, ry + rr).castShadow = false;
          if (rand() < 0.35) { const [px, pz] = L(lx + nx * 0.3, lz + nz * 0.3); flowerBox(px, wy - 0.5, pz, ry + rr); }
        }
      }
    }
    // an outside stair up the side to the roof terrace (local -x side)
    if (o.stair) { const n = Math.ceil(h / 0.35), sd = (d - 0.6) / n; for (let i = 0; i < n; i++) { const [px, pz] = L(-w / 2 - 0.6, d / 2 - 0.3 - sd * (i + 0.5)); box(1.2, (i + 1) * (h / n), sd, wall, px, y0, pz, ry, { tile: 3 }); } }
    // terrace bits: pots, a chimney, maybe an awning on the front
    const hz = d / 2 + 0.35, rise = Math.min(d * 0.42, 2.6), drops = [];
    if (roofed) {
      // a pitched roof of coloured tiles you can stand and run on, with the gable ends in the wall colour
      const roofM = mat(o.roof || ['tilesPurple', 'tilesBlue', 'tiles', 'tilesTeal', 'tilesPurple', 'tilesBlue'][(rand() * 6) | 0]), ang = Math.atan2(rise, hz), sl = Math.hypot(hz, rise);
      const [rx, rz] = L(0, 0); const [RX, RY, RZ] = P(rx, y0 + h, rz);
      Phys.add({ x: RX, y: RY - 0.1, z: RZ, hx: w / 2 + 0.3, hy: 0.1, hz, r: ry, zone: Z, top: (lx, lz) => rise * (1 - Math.min(1, Math.abs(lz) / hz)) });
      for (const sd of [1, -1]) {
        const [sx, sz] = L(0, sd * hz / 2); const sm = mesh(boxGeo(w + 0.6, 0.16, sl, 2), roofM, sx, y0 + h + rise / 2, sz, ry);
        sm.rotation.order = 'YXZ'; sm.rotation.x = sd * ang;
      }
      const [kx, kz] = L(0, 0); const ridge = mesh(new THREE.CylinderGeometry(0.13, 0.13, w + 0.7, 8), roofM, kx, y0 + h + rise + 0.04, kz, ry); ridge.rotation.order = 'YXZ'; ridge.rotation.z = Math.PI / 2;
      const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -d / 2, 0, 0, d / 2, 0, rise * (d / 2) / hz, 0], 3));
      tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, d / 3, 0, d / 6, rise / 3], 2)); tri.computeVertexNormals();
      for (const sd of [1, -1]) { const [gx, gz] = L(sd * w / 2, 0); const gm = mesh(tri, withRep(wall, 1, 1), gx, y0 + h, gz, ry + (sd > 0 ? 0 : Math.PI)); gm.material = wall.clone(); gm.material.side = THREE.DoubleSide; gm.castShadow = false; }
      const [cx, cz] = L(w / 2 - 1, -d / 4); box(0.7, rise + 1.0, 0.7, 'bricks', cx, y0 + h, cz, ry); box(0.85, 0.12, 0.85, 'stones', cx, y0 + h + rise + 1.0, cz, ry);
      for (const u of [-0.3, 0, 0.3]) { const [px, pz] = L(u * w, 0); drops.push([px, y0 + h + rise + 0.8, pz]); }
    } else {
      const [cx, cz] = L(w / 2 - 0.7, -d / 2 + 0.7); box(0.7, 1.1, 0.7, wall, cx, y0 + h, cz, ry); box(0.85, 0.12, 0.85, 'tiles', cx, y0 + h + 1.1, cz, ry);
      for (let k = 0; k < 2; k++) { const [px, pz] = L((rand() - 0.5) * (w - 1.5), (rand() - 0.5) * (d - 1.5)); pot(px, y0 + h, pz); }
      for (const [u, v] of [[-0.25, 0], [0.25, 0], [0, -0.25], [0, 0.25]]) { const [px, pz] = L(u * w, v * d); drops.push([px, y0 + h + 0.9, pz]); }
    }
    const awn = o.awning || (rand() < 0.45 ? ['red', 'blue', 'yellow', 'green', 'purple'][(rand() * 5) | 0] : null);
    if (awn) { const [ax, az] = L(o.doorX || 0, d / 2 + 0.65); const aw = mesh(new THREE.BoxGeometry(2.3, 0.05, 1.3), awningMat(awn), ax, y0 + 2.75, az, ry); aw.rotation.order = 'YXZ'; aw.rotation.x = 0.3; aw.castShadow = false; }
    return { top: y0 + h, L, drops, roofed };
  }
  // a string of little cloth flags sagging between two points
  function bunting(a, b, sag = 1.2) {
    const cols = [0xd8443a, 0xf0c040, 0x3a8ad8, 0x4aa86a, 0xf4f0e6, 0x9a62c8], n = Math.max(4, Math.floor(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.7)), pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t)); }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(v => { const [X, Y, Zz] = P(v.x, v.y, v.z); return new THREE.Vector3(X, Y, Zz); })), new THREE.LineBasicMaterial({ color: 0x6a5a48 })); grp().add(line);
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.22, 0, 0, 0.22, 0, 0, 0, -0.42, 0], 3)); tri.computeVertexNormals();
    const yaw = Math.atan2(b[0] - a[0], b[2] - a[2]) + Math.PI / 2;
    for (let i = 1; i < n; i++) { const v = pts[i], m = mesh(tri, flagMat(cols[i % cols.length]), v.x, v.y, v.z, yaw); m.castShadow = false; m.rotation.order = 'YXZ'; m.rotation.x = (rand() - 0.5) * 0.3; }
  }
  function flagMat(c) { const k = 'flag' + c; if (!mats[k]) mats[k] = new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }); return mats[k]; }
  function flowerBox(x, y, z, ry) {
    mesh(boxGeo(0.9, 0.22, 0.26, 1), mat('woodPale'), x, y, z, ry).castShadow = false;
    const cols = [0xe04060, 0xf0a030, 0xf4f0f0, 0xc060d0, 0xff6040];
    for (let k = 0; k < 6; k++) { const m = new THREE.MeshStandardMaterial({ color: cols[(rand() * cols.length) | 0], roughness: 0.8 }); const b = mesh(new THREE.SphereGeometry(0.07, 6, 5), m, x + Math.cos(ry) * (k - 2.5) * 0.14, y + 0.17, z - Math.sin(ry) * (k - 2.5) * 0.14); b.castShadow = false; }
  }
  function pot(x, y, z, big = false) {
    const s = big ? 1.6 : 1; const p = mesh(Bot.lathe([[0, 0], [0.22 * s, 0], [0.3 * s, 0.35 * s], [0.34 * s, 0.5 * s], [0.3 * s, 0.52 * s], [0, 0.5 * s]], 16), mat('tiles'), x, y, z);
    const bush = mesh(new THREE.IcosahedronGeometry(0.34 * s, 1), new THREE.MeshStandardMaterial({ color: 0x4c8a3c, roughness: 0.9, flatShading: true }), x, y + 0.7 * s, z); bush.scale.y = 0.8;
    return p;
  }
  // a palm: a curved ringed trunk and drooping fronds
  function palm(x, z, h = 7, y = null) {
    const y0 = y == null ? W.ground(x, z) : y, g = new THREE.Group(); const [X, Y, Zz] = P(x, y0, z); g.position.set(X, Y, Zz); grp().add(g);
    const lean = (rand() - 0.5) * 0.5, dir = rand() * 6.28, pts = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(V(Math.cos(dir) * lean * h * t * t, t * h, Math.sin(dir) * lean * h * t * t)); }
    const curve = new THREE.CatmullRomCurve3(pts), tm = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.2, 8), withRep(mat('bark'), 1, 6)); tm.castShadow = q === 'high'; g.add(tm);
    for (let i = 1; i < 10; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.035, 5, 10), mat('woodDark')); r.position.copy(curve.getPoint(i / 10)); r.rotation.x = Math.PI / 2; g.add(r); }
    const top = curve.getPoint(1), fr = new THREE.PlaneGeometry(2.2, 3.8, 1, 6); fr.translate(0, 1.8, 0);
    const pp = fr.attributes.position; for (let i = 0; i < pp.count; i++) { const yy = pp.getY(i) / 3.6; pp.setZ(i, -yy * yy * 1.6); } fr.computeVertexNormals();
    for (let k = 0; k < 9; k++) { const f = new THREE.Mesh(fr, mat('leaf')); f.position.copy(top); f.rotation.order = 'YXZ'; f.rotation.y = k / 9 * 6.28 + rand() * 0.3; f.rotation.x = -1.0 - rand() * 0.4; f.castShadow = q === 'high'; g.add(f); }
    for (let k = 0; k < 3; k++) { const n = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mat('woodDark')); n.position.copy(top).add(V(Math.cos(k * 2) * 0.2, -0.2, Math.sin(k * 2) * 0.2)); g.add(n); }
    Phys.addCyl({ x: X, z: Zz, r: 0.3, y0: Y - 1, y1: Y + h * 0.95, zone: Z });
    return g;
  }
  // a pine: stacked rings of drooping boughs, snow on top in the cold world
  function pine(x, z, h = 8, y = null) {
    const y0 = y == null ? W.ground(x, z) : y, g = new THREE.Group(); const [X, Y, Zz] = P(x, y0, z); g.position.set(X, Y, Zz); grp().add(g);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, h, 8), withRep(mat('bark'), 1, 3)); tr.position.y = h / 2; tr.castShadow = q === 'high'; g.add(tr);
    const bough = new THREE.PlaneGeometry(1, 1); bough.translate(0, 0.5, 0); bough.rotateX(-Math.PI / 2);
    const rings = Math.round(h / 1.1);
    for (let i = 0; i < rings; i++) {
      const t = i / rings, rad = (1 - t) * h * 0.32 + 0.4, yy = h * 0.18 + t * h * 0.8, n = Math.max(4, Math.round(rad * 4));
      for (let k = 0; k < n; k++) { const b = new THREE.Mesh(bough, mat('pine')); b.scale.set(rad * 0.9, 1, rad * 1.15); b.position.y = yy; b.rotation.order = 'YXZ'; b.rotation.y = k / n * 6.28 + i; b.rotation.x = 0.45 + t * 0.2; b.castShadow = q === 'high'; g.add(b); }
    }
    Phys.addCyl({ x: X, z: Zz, r: 0.35, y0: Y - 1, y1: Y + h, zone: Z });
    return g;
  }
  function bush(x, z, s = 1, y = null, col = 0x4f8c3e) {
    const y0 = y == null ? W.ground(x, z) : y, m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.9, flatShading: true });
    for (let k = 0; k < 4; k++) { const b = mesh(new THREE.IcosahedronGeometry((0.5 + rand() * 0.4) * s, 1), m, x + (rand() - 0.5) * s, y0 + 0.4 * s, z + (rand() - 0.5) * s); b.scale.y = 0.75; }
  }
  function rockAt(x, z, s = 1, y = null, m = 'cliff') {
    const y0 = y == null ? W.ground(x, z) : y, g = new THREE.IcosahedronGeometry(s, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 0.75 + Tex.rng(i * 7 + (x * 13 | 0))() * 0.5; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.7, p.getZ(i) * k); }
    g.computeVertexNormals(); const me = mesh(g, mat(m), x, y0 + s * 0.2, z, rand() * 6); const [X, Y, Zz] = P(x, y0, z); Phys.addCyl({ x: X, z: Zz, r: s * 0.85, y0: Y - 1, y1: Y + s * 0.8, zone: Z }); return me;
  }
  function lamp(x, z, y = null) {
    const y0 = y == null ? W.ground(x, z) : y; cylinder(0.07, 3.2, 'iron', x, y0, z);
    const head = mesh(new THREE.BoxGeometry(0.35, 0.45, 0.35), mat('glass'), x, y0 + 3.4, z); head.castShadow = false;
    const glow = mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd890 }), x, y0 + 3.4, z); glow.castShadow = false;
    mesh(new THREE.ConeGeometry(0.3, 0.25, 4), mat('iron'), x, y0 + 3.75, z, Math.PI / 4);
  }
  function sign(text, x, y, z, ry = 0, w = 2.4, o = {}) {
    const t = Tex.sign(text, 512, 128, o.bg, o.fg), m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
    const s = mesh(new THREE.BoxGeometry(w, w / 4, 0.06), [mat('woodDark'), mat('woodDark'), mat('woodDark'), mat('woodDark'), m, m], x, y, z, ry); s.castShadow = false;
    if (o.post) { cylinder(0.06, y - (o.postY || W.ground(x, z)), 'woodDark', x, o.postY || W.ground(x, z), z, { solid: false }); }
    W.signs.push(s); return s;
  }
  function fenceLine(pts, y = null, h = 1.0) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 2)), ry = Math.atan2(bx - ax, bz - az);
      for (let k = 0; k <= n; k++) { const t = k / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, gy = y == null ? W.ground(x, z) : y; mesh(boxGeo(0.12, h, 0.12, 1), mat('woodDark'), x, gy + h / 2, z, ry); }
      const mx = (ax + bx) / 2, mz = (az + bz) / 2, gy = y == null ? W.ground(mx, mz) : y;
      for (const yy of [0.4, 0.85]) mesh(boxGeo(0.06, 0.1, len, 1), mat('woodDark'), mx, gy + yy * h, mz, ry);
      const [X, Y, Zz] = P(mx, gy, mz); Phys.add({ x: X, y: Y + h / 2, z: Zz, hx: 0.08, hy: h / 2, hz: len / 2, r: ry, zone: Z });
    }
  }

  // ---------- things to collect ----------
  // fuel drops: glowing amber droplets, all drawn as one instanced mesh per zone
  function drop(x, y, z) { const [X, Y, Zz] = P(x, y, z); W.drops.push({ x: X, y: Y, z: Zz, zone: Z, i: W.drops.length }); }
  function trail(pts, step = 1.6, hover = 0.9, onGround = true) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], len = Math.hypot(b[0] - a[0], (b[2] ?? b[1]) - (a[2] ?? a[1])), n = Math.max(1, Math.round(len / step));
      for (let k = (i ? 1 : 0); k <= n; k++) { const t = k / n; let x = a[0] + (b[0] - a[0]) * t, z = (a.length > 2 ? a[2] + (b[2] - a[2]) * t : a[1] + (b[1] - a[1]) * t);
        // a trail along the ground never runs into the sea: pull a wet drop in toward the middle until it's on dry land
        if (onGround && W.water != null) for (let g = 0; g < 60 && Phys.heightAt(x + OFF[0], z + OFF[2], Z) - OFF[1] < W.water + 0.3; g++) { const r = Math.hypot(x, z) || 1; x -= x / r; z -= z / r; } const y = a.length > 2 && !onGround ? a[1] + (b[1] - a[1]) * t : Phys.heightAt(x + OFF[0], z + OFF[2], Z) - OFF[1]; drop(x, y + hover, z); }
    }
  }
  function circle(cx, cy, cz, r, n, onGround = false) { for (let k = 0; k < n; k++) { const a = k / n * 6.28, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; const y = onGround ? Phys.heightAt(x + OFF[0], z + OFF[2], Z) - OFF[1] + 0.9 : cy; drop(x, y, z); } }
  function crate(x, y, z, worth = 5, ry = 0) { const me = box(1.1, 1.1, 1.1, 'crate', x, y, z, ry); const [X, Y, Zz] = P(x, y, z); W.crates.push({ mesh: me, x: X, y: Y + 0.55, z: Zz, zone: Z, worth, i: W.crates.length }); return me; }
  function chip(id, x, y, z) { const [X, Y, Zz] = P(x, y, z); W.chips.push({ id, x: X, y: Y, z: Zz, zone: Z }); }
  // a spot something happens at (a core appears, a delivery target, ...)
  function spot(id, x, y, z, o = {}) { const [X, Y, Zz] = P(x, y, z); W.spots[id] = Object.assign({ id, x: X, y: Y, z: Zz, zone: Z }, o); return W.spots[id]; }
  function item(o) { const [X, Y, Zz] = P(o.x, o.y, o.z); W.items.push(Object.assign({}, o, { x: X, y: Y, z: Zz, zone: Z, home: [X, Y, Zz] })); }
  function npc(o) { const [X, Y, Zz] = P(o.x, o.y == null ? 0 : o.y, o.z); W.npcs.push(Object.assign({}, o, { x: X, y: o.y == null ? null : Y, z: Zz, zone: Z })); }
  function gate(o) { const [X, Y, Zz] = P(o.x, o.y || 0, o.z); W.gates.push(Object.assign({}, o, { x: X, y: Y, z: Zz, zone: Z })); }
  function door(o) { const [X, Y, Zz] = P(o.x, o.y || 0, o.z); W.doors.push(Object.assign({}, o, { x: X, y: Y, z: Zz, zone: Z })); }
  function ringsAt(id, list, o = {}) { W.rings.push(Object.assign({ id, zone: Z, pts: list.map(p => P(p[0], p[1], p[2]).concat([p[3] || 0])) }, o)); }
  function light(color, intensity, dist, x, y, z) { const l = new THREE.PointLight(color, intensity, dist, 2); const [X, Y, Zz] = P(x, y, z); l.position.set(X, Y, Zz); grp().add(l); W.lights.push(l); return l; }
  return { begin, zone, P, grp, mat, withRep, mesh, boxGeo, box, cylinder, ramp, stairs, anim, tick, terrain, sea, sky, house, bunting, flowerBox, pot, palm, pine, bush, rockAt, lamp, sign, fenceLine, drop, trail, circle, crate, chip, spot, item, npc, gate, door, ringsAt, light, rand, V, get zones() { return zones; }, get W() { return W; }, get zoneId() { return Z; }, get off() { return OFF; } };
})();
