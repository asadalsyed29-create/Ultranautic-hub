// Riebeck and the ship: two finished 3D models the owner was given permission to use, standing near the main plaza.
// Owner only for now. Loaded only when needed (they are big files) and drawn straight into the Three.js scene.
// Ship model: "Outer Wilds : The ship" by courgeon (https://sketchfab.com/courgeon), CC-BY-NC-4.0.
// Riebeck model: the rigged model the owner was sent (models/riebeck.glb).
// the detailed zone round him and the ship: the world leaves its own trees, bushes and flowers out of this circle (see terrain.js)
// (the detailed grass and trees all round you are off since 2026-12-25 for speed, so this zone is always the detailed one)
if (window.NAUTIC_BETA) window.RB_ZONE = { x: 51, z: 4.5, r: 22 };
const Riebeck = window.Riebeck = {
  maskU: { value: 1 }, on: false, h: null, gfx: null, group: null, rb: null, ship: null, p: null, yaw: 0, near: false, talking: false,
  // where they stand in Berekor: on the grass east of the main plaza, the ship behind him
  AT: { x: 45, z: 7, shipX: 57, shipZ: 2, shipScale: 2.2, scale: 1, shipYaw: -2.2, zoneX: 51, zoneZ: 4.5, zoneR: 22, },
  LINES: [[1, "I don't know why I'm here but the dev wanted me here"]],
  init(h) {
    this.h = h; this.on = !!window.NAUTIC_BETA; if (!this.on) return;
    this.btn = Talk.asker('Talk to Riebeck', () => this.talk());
    // no voice: his words only show in the box (no recording and no phone voice)
    this.who = { name: 'Riebeck', title: '', draw: (g, S) => { if (this.pic) g.drawImage(this.pic, 0, 0, S, S); } };
  },
  // ---------- loading ----------
  load(gfx) {
    if (this.loading || !gfx || !gfx.scenes || !window.THREE) return; this.loading = true;
    const T = THREE, go = () => {
      const L = new T.GLTFLoader();
      L.load('models/riebeck.glb?v2', g => { this.rb = this.prep(g.scene, true); this.portrait(); this.attach(); }, undefined, e => console.warn('riebeck', e));
      L.load('models/ship.glb?v1', g => { this.ship = this.prep(g.scene, false); this.attach(); }, undefined, e => console.warn('ship', e));
    };
    if (T.GLTFLoader) go(); else { const s = document.createElement('script'); s.src = 'js/lib/GLTFLoader.js?v=r147'; s.onload = go; document.head.append(s); }
  },
  prep(o, rigged) {
    const T = THREE;
    if (rigged) { // the model comes in a T-pose: sit him down (thighs forward, knees bent) and let the arms hang
      const turn = (n, ax, a) => {
        o.updateMatrixWorld(true); const b = o.getObjectByName(n); if (!b) return;
        const pq = new T.Quaternion(); b.parent.getWorldQuaternion(pq);
        const w = new T.Quaternion().setFromAxisAngle(new T.Vector3(...ax), a);
        b.quaternion.premultiply(pq.clone().invert().multiply(w).multiply(pq));
      };
      for (const sd of ['L', 'R']) { turn('Bone003' + sd, [1, 0, 0], -1.3); turn('Bone006' + sd, [1, 0, 0], 2.1); turn('Bone008' + sd, [0, 0, 1], sd === 'L' ? -1.0 : 1.0); }
    }
    o.traverse(m => {
      if (!m.isMesh) return;
      m.castShadow = true; m.receiveShadow = true; m.frustumCulled = !m.isSkinnedMesh;
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
        // there's no reflection map in the game, so the ship's fully metal parts would look black: keep them mostly painted
        if (!rigged && mat.metalness > 0.35) mat.metalness = 0.35;
        // colours exactly as in the files: pictures read as sRGB, lit in linear, turned back to sRGB at the end (the game's own output does no conversion)
        // the picture's alpha is the game's glow mask: only the ship's lamps glow
        mat.onBeforeCompile = sh => { sh.uniforms.uRbMask = this.maskU; sh.fragmentShader = 'uniform float uRbMask;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb = LinearTosRGB(vec4(gl_FragColor.rgb, 1.0)).rgb;\ngl_FragColor.a = mix(1.0, ' + (mat.emissive && mat.emissive.getHex() ? 'clamp(max(totalEmissiveRadiance.r,max(totalEmissiveRadiance.g,totalEmissiveRadiance.b)),0.0,1.0)' : '0.0') + ', uRbMask);'); };
        mat.needsUpdate = true;
      }
    });
    o.matrixAutoUpdate = true;
    return o;
  },
  // the picture in the talking box: his head and shoulders, from the model itself
  portrait() {
    try {
      const T = THREE, S = 156, c = document.createElement('canvas'); c.width = c.height = S;
      const R = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: false }); R.outputEncoding = T.LinearEncoding;
      const sc = new T.Scene(); sc.add(new T.HemisphereLight(0xeef2ff, 0x6a5a48, 0.95)); const d = new T.DirectionalLight(0xffffff, 0.8); d.position.set(1.5, 3, 4); sc.add(d);
      sc.add(this.rb); this.rb.position.set(0, 0, 0); this.rb.rotation.set(0, 0, 0); this.rb.scale.setScalar(1); this.rb.updateMatrixWorld(true);
      const cam = new T.PerspectiveCamera(30, 1, 0.05, 50); cam.position.set(0.35, 2.05, 3.1); cam.lookAt(0, 1.75, 0);
      R.setClearColor(0xdce8f2, 1); this.maskU.value = 0; R.render(sc, cam); this.maskU.value = 1;
      const out = document.createElement('canvas'); out.width = out.height = S; out.getContext('2d').drawImage(c, 0, 0); this.pic = out;
      sc.remove(this.rb); R.dispose(); R.forceContextLoss();
    } catch (e) { console.warn('riebeck picture', e); }
  },
  // put them in this game's scene (a new one is made when you travel)
  attach() {
    const gfx = this.gfx; if (!gfx || !gfx.scenes) return; const T = THREE;
    if (!this.group) {
      // his log, in detail (js/riebeck-zone.js)
      this.log = RbZone.log((o, r) => this.prep(o, r));
      this.group = new T.Group(); this.group.matrixAutoUpdate = true;
      this.hemi = new T.HemisphereLight(0xffffff, 0x444444, 1);
    }
    if (this.group.parent !== gfx.scenes[0]) { gfx.scenes[0].add(this.group); gfx.scenes[0].add(this.hemi); }
    if (this.rb && this.rb.parent !== this.group) this.group.add(this.rb, this.log);
    if (this.ship && this.ship.parent !== this.group) this.group.add(this.ship);
  },
  // the ship's shadow from a simpler copy of each detailed part (points closer than one shadow-map pixel merged), drawn
  // only into the sun's shadow (gl3.js shadowOnly): the same shadow for far less work
  shadowCopies(root) {
    const T = THREE, GX = this.gfx; if (!GX || !GX.shadowOnly || !GX.sun) return;
    root.updateMatrixWorld(true);
    const texel = GX.shR * 2 / GX.sun.shadow.mapSize.x, list = [];
    root.traverse(m => { if (m.isMesh && !m.isSkinnedMesh && m.castShadow && m.geometry && m.geometry.attributes.position) list.push(m); });
    for (const m of list) {
      const g = m.geometry, pa = g.attributes.position, nV = pa.count, nT = g.index ? g.index.count : nV;
      if (nT / 3 < 3000 || (m.material && m.material.transparent)) continue;
      const cell = texel / Math.max(1e-6, m.matrixWorld.getMaxScaleOnAxis()), id = new Int32Array(nV), keys = new Map(), sum = [];
      for (let v = 0; v < nV; v++) {
        const x = pa.getX(v), y = pa.getY(v), z = pa.getZ(v), k = (Math.floor(x / cell) + 65536) * 17179869184 + (Math.floor(y / cell) + 65536) * 131072 + (Math.floor(z / cell) + 65536);
        let j = keys.get(k); if (j === undefined) { j = sum.length / 4; keys.set(k, j); sum.push(0, 0, 0, 0); }
        sum[j * 4] += x; sum[j * 4 + 1] += y; sum[j * 4 + 2] += z; sum[j * 4 + 3]++; id[v] = j;
      }
      const I = [], ix = g.index;
      for (let t = 0; t < nT; t += 3) { const a = id[ix ? ix.getX(t) : t], b = id[ix ? ix.getX(t + 1) : t + 1], c = id[ix ? ix.getX(t + 2) : t + 2]; if (a !== b && b !== c && a !== c) I.push(a, b, c); }
      if (I.length > nT * 0.8) continue; // hardly simpler
      const nC = sum.length / 4, P = new Float32Array(nC * 3);
      for (let j = 0; j < nC; j++) { const n = sum[j * 4 + 3]; P[j * 3] = sum[j * 4] / n; P[j * 3 + 1] = sum[j * 4 + 1] / n; P[j * 3 + 2] = sum[j * 4 + 2] / n; }
      const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(P, 3)); sg.setIndex(nC > 65535 ? new T.Uint32BufferAttribute(I, 1) : new T.Uint16BufferAttribute(I, 1)); sg.computeBoundingSphere();
      const side = (m.material && m.material.side) || 0; this.shM = this.shM || {};
      const s = new T.Mesh(sg, this.shM[side] || (this.shM[side] = new T.MeshBasicMaterial({ side })));
      s.castShadow = true; s.receiveShadow = false; s.matrixAutoUpdate = false; s.visible = false; s.frustumCulled = true;
      m.add(s); GX.shadowOnly.add(s); (this.shProx || (this.shProx = [])).push(s); m.castShadow = false;
    }
  },
  // ---------- each frame ----------
  tick(G, dt) {
    const gm = G && G.game, here = this.on && gm && !gm.realm && !gm.cave && !G.region && !(gm.shipHook && gm.shipHook.aboard && gm.shipHook.aboard());
    if (gm && gm.gfx !== this.gfx) { this.gfx = gm.gfx; if (this.shProx && this.gfx.shadowOnly) this.shProx.forEach(s => this.gfx.shadowOnly.add(s)); if (here) this.load(this.gfx); this.attach(); }
    if (!here) { this.hide(); return; }
    if (!this.loading) this.load(this.gfx);
    const T = gm.T, A = this.AT;
    if (!this.p) { this.p = [A.x, T.ground(A.x, A.z), A.z]; this.sp = [A.shipX, T.ground(A.shipX, A.shipZ), A.shipZ]; this.yaw = Math.atan2(-A.x, -A.z); }
    // the detailed zone: a circle round him and the ship where the ground and grass are drawn in fine detail
    if (!this.zone && this.group && window.RB_ZONE) { this.zone = RbZone.build(T, (x, z) => T.ground(x, z), A.zoneX, A.zoneZ, A.zoneR, (o, r) => this.prep(o, r)); this.group.add(this.zone.group); }
    if (this.zone) { this.zone.wind.value += dt; this.zone.leafW.value += dt; }
    const me = G.body.p, d = Math.hypot(me[0] - this.p[0], me[1] - this.p[1] - 1.2, me[2] - this.p[2]);
    // he turns to look at you when you come close
    if (this.group) {
      const dd = Math.hypot(me[0] - this.p[0], me[2] - this.p[2]), far = dd > 450;
      this.group.visible = !far && !gm.under;
      if (this.zone) this.zone.group.visible = dd < 260; // the detailed grass round him only when you're near enough to see it
      if (this.rb) { this.rb.position.set(this.p[0], this.p[1], this.p[2]); this.rb.rotation.set(0, this.yaw, 0); this.rb.scale.setScalar(A.scale); }
      // the log he sits on: across under him, a little behind his knees
      if (this.log) { const bx = -Math.sin(this.yaw) * 0.12, bz = -Math.cos(this.yaw) * 0.12; this.log.position.set(this.p[0] + bx, this.p[1] + 0.27, this.p[2] + bz); this.log.rotation.set(0, this.yaw, Math.PI / 2); }
      if (this.ship) { this.ship.position.set(this.sp[0], this.sp[1] - 0.2, this.sp[2]); this.ship.rotation.set(0, A.shipYaw, 0); this.ship.scale.setScalar(A.shipScale); if (!this.shipSh) { this.shipSh = true; this.shadowCopies(this.ship); } }
      // light them like the world around them: the game's own sky, ground and sun colours
      const S = this.gfx.S; if (S) { const lo = v => Math.max(v, 0.2); this.hemi.color.setRGB(lo(S.sky[0]), lo(S.sky[1]), lo(S.sky[2]) + 0.04).convertSRGBToLinear(); this.hemi.groundColor.setRGB(S.ground[0], S.ground[1], S.ground[2]).convertSRGBToLinear(); this.hemi.intensity = 1.1;
        const sun = this.gfx.sun; sun.color.setRGB(Math.min(1, S.sunC[0]), Math.min(1, S.sunC[1]), Math.min(1, S.sunC[2])).convertSRGBToLinear(); sun.intensity = 1.6; }
    }
    this.near = d < 9 && !Talk.on; this.show(this.near);
    if (this.talking && d > 20) Talk.close();
  },
  hide() { if (this.group) this.group.visible = false; this.show(false); },
  show(v) { if (!this.btn) return; const want = v ? '' : 'none'; if (this.btn.style.display !== want) this.btn.style.display = want; },
  talk() { this.talking = true; this.show(false); Talk.say(this.who, this.LINES, [{ t: 'Bye', alt: true, f: () => Talk.close() }], () => { this.talking = false; }); },
};
