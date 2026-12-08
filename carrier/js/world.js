// Space: the carriers float on mooring decks in a ring around the supply station, high above a ringed gas
// giant. Day is when the sun is out; night is when the station swings into the planet's shadow and the
// sun goes behind it. No ground: outside your carrier you are spacewalking.
const World = (() => {
  const PI = Math.PI;
  const hash = (i, j) => { let h = (i * 374761393 + j * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function vnoise(x, z) { const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
    const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz; }
  const EDGE = 800; // how far from the station you can drift
  const height = () => -1e9; // there is no ground

  // ---------- plots ----------
  // six mooring decks in a ring. Local frame: +z points away from the station; the deck runs z 0..180, x -48..48, top at y = 0.
  // The ring sits at the far end of the space highway (HZ metres from the station along +z), round a junction.
  const PLOT = { N: 6, R0: 110, W: 96, D: 180, CARRIER_Z: 30, HZ: 420 };
  const plots = [];
  for (let i = 0; i < PLOT.N; i++) { const a = (i + 0.5) / PLOT.N * PI * 2; plots.push({ i, a, x: Math.sin(a) * PLOT.R0, z: PLOT.HZ + Math.cos(a) * PLOT.R0, c: Math.cos(a), s: Math.sin(a) }); }
  const toWorld = (p, lx, lz) => [p.x + lx * p.c + lz * p.s, p.z - lx * p.s + lz * p.c];
  const toLocal = (p, x, z) => { const dx = x - p.x, dz = z - p.z; return [dx * p.c - dz * p.s, dx * p.s + dz * p.c]; };
  function plotAt(x, z) { for (const p of plots) { const [lx, lz] = toLocal(p, x, z); if (Math.abs(lx) <= PLOT.W / 2 && lz >= 0 && lz <= PLOT.D) return p; } return null; }
  const inPlot = (p, x, z, m) => { const [lx, lz] = toLocal(p, x, z); m = m || 0; return Math.abs(lx) <= PLOT.W / 2 - m && lz >= m && lz <= PLOT.D - m; };

  // ---------- the sky: painted once into a cube (stars, the galaxy band, faint nebulae) ----------
  const SKY_VS = `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
  const SKY_FS = `varying vec3 vDir;
    float h3(vec3 p){ p = fract(p*0.3183099+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
      return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x), mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x), f.y), mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x), mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x), f.y), f.z); }
    float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 6; i++){ s += a*n3(p); p = p*2.03+1.7; a *= 0.5; } return s; }
    float stars(vec3 d, float scale, float th){ vec3 p = d*scale; vec3 i = floor(p); float h = h3(i); vec3 o = vec3(h3(i+3.1), h3(i+5.7), h3(i+9.2)) - 0.5; float r = length(fract(p) - 0.5 - o*0.6);
      return step(th, h) * smoothstep(0.16, 0.0, r) * (0.35 + 0.65*h3(i+1.3)); }
    void main(){
      vec3 d = normalize(vDir);
      vec3 bandN = normalize(vec3(0.35, 0.82, 0.45));
      float bd = dot(d, bandN), band = exp(-bd*bd*9.0), core = exp(-bd*bd*40.0);
      float n1 = fbm(d*3.2), n2 = fbm(d*7.5+4.0), n3v = fbm(d*1.6+9.0);
      vec3 col = vec3(0.0016, 0.0019, 0.0034);
      col += band * vec3(0.030, 0.028, 0.036) * (0.35 + n1*1.2) + core * vec3(0.05, 0.042, 0.036) * n1;
      col *= 1.0 - band * smoothstep(0.48, 0.66, n2) * 0.8; // dark dust lanes
      col += vec3(0.050, 0.012, 0.032) * smoothstep(0.52, 0.8, n3v) * (0.5 + n2);
      col += vec3(0.010, 0.030, 0.050) * smoothstep(0.55, 0.85, fbm(d*2.1+21.0)) * (0.5 + n1);
      float s = stars(d, 180.0, 0.92) * 0.6 + stars(d, 420.0, 0.95) * (0.35 + band*1.2) + stars(d, 90.0, 0.985) * 2.2;
      vec3 tint = mix(vec3(1.0,0.82,0.66), vec3(0.72,0.84,1.0), h3(floor(d*180.0)+2.0));
      col += tint * s;
      gl_FragColor = vec4(col, 1.0);
    }`;
  // planet atmosphere: a thin glowing rim, brighter on the sunlit side and in sunsets
  const ATM_VS = `varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = normalize(w.xyz - (modelMatrix*vec4(0,0,0,1)).xyz); vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
  const ATM_FS = `uniform vec3 uSun; varying vec3 vN; varying vec3 vV; varying vec3 vW;
    void main(){ float rim = pow(1.0 - abs(dot(vN, vV)), 3.0); float lit = smoothstep(-0.35, 0.4, dot(vW, uSun)); float back = pow(max(0.0, dot(-vV, uSun)), 6.0);
      vec3 c = mix(vec3(0.9,0.45,0.2), vec3(0.45,0.65,1.0), lit) * rim * (0.15 + lit*1.1 + back*3.0);
      gl_FragColor = vec4(c, rim * (lit + back)); }`;

  // ---------- day and night ----------
  const CYCLE = 540, DAY = 360; // 6 minutes of day, 3 of night
  function clock(now) {
    const t = (now || Date.now()) / 1000, ph = t % CYCLE, day = Math.floor(t / CYCLE);
    return { day, ph, night: ph >= DAY, left: ph < DAY ? DAY - ph : CYCLE - ph, f: ph < DAY ? ph / DAY : (ph - DAY) / (CYCLE - DAY) };
  }

  const PD = new THREE.Vector3(-0.55, -0.42, -0.72).normalize(); // toward the planet
  const PB = new THREE.Vector3().crossVectors(PD, new THREE.Vector3(0, 1, 0)).cross(PD).normalize(); // the sun passes overhead
  const P_DIST = 3000, P_RAD = 1350, LIMB = Math.asin(P_RAD / P_DIST);
  let ringMat, scene, sun, sunSprite, sunHalo, hemi, planetLight, fill, planet, atmU, rocks = [];
  function glowTex(size, stops) {
    const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    for (const [o, col] of stops) g.addColorStop(o, col); x.fillStyle = g; x.fillRect(0, 0, size, size); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  function build(sc, quality, renderer) {
    scene = sc;
    const M = Mats.M;
    Phys.setGround(height);
    // sky cube
    const size = quality === 'low' ? 512 : 1024;
    const crt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: false });
    const cubeCam = new THREE.CubeCamera(1, 100, crt), skyScene = new THREE.Scene();
    skyScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 64, 32), new THREE.ShaderMaterial({ vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false })));
    const oldTM = renderer.toneMapping, oldEnc = renderer.outputEncoding; renderer.toneMapping = THREE.NoToneMapping; renderer.outputEncoding = THREE.LinearEncoding;
    cubeCam.update(renderer, skyScene); renderer.toneMapping = oldTM; renderer.outputEncoding = oldEnc;
    sc.background = crt.texture;
    // the sun: a hard white disc and a soft glow (both hide behind the planet)
    sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(128, [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,250,235,1)'], [0.5, 'rgba(255,230,190,0.5)'], [1, 'rgba(255,200,150,0)']]), color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    sunSprite.scale.setScalar(220); sc.add(sunSprite);
    sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(256, [[0, 'rgba(255,236,200,0.55)'], [0.2, 'rgba(255,210,160,0.18)'], [1, 'rgba(255,180,120,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    sunHalo.scale.setScalar(1500); sc.add(sunHalo);
    // the gas giant, its rings and a thin atmosphere
    planet = new THREE.Group();
    const pm = new THREE.MeshStandardMaterial({ map: Tex.gasGiant(), color: 0x6a6460, roughness: 1, metalness: 0, fog: false });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(P_RAD, 96, 64), pm); ball.rotation.z = 0.3; planet.add(ball);
    atmU = { uSun: { value: new THREE.Vector3(0, 1, 0) } };
    const atm = new THREE.Mesh(new THREE.SphereGeometry(P_RAD * 1.035, 96, 64), new THREE.ShaderMaterial({ uniforms: atmU, vertexShader: ATM_VS, fragmentShader: ATM_FS, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide }));
    planet.add(atm);
    const R0 = P_RAD * 1.28, R1 = P_RAD * 1.85, ringG = new THREE.RingGeometry(R0, R1, 160, 1), rpos = ringG.attributes.position, ruv = ringG.attributes.uv;
    for (let i = 0; i < rpos.count; i++) { const r = Math.hypot(rpos.getX(i), rpos.getY(i)); ruv.setXY(i, (r - R0) / (R1 - R0), 0.5); }
    const rc = document.createElement('canvas'); rc.width = 1024; rc.height = 4; const rx = rc.getContext('2d'); const rrr = Tex.rng(12);
    let a0 = 0.4; for (let i = 0; i < 1024; i++) { const u = i / 1024; a0 += (rrr() - 0.5) * 0.12; a0 = Math.max(0.15, Math.min(0.7, a0)); const a = a0 * (u < 0.05 || u > 0.96 ? 0.25 : 1) * (u > 0.58 && u < 0.62 ? 0.06 : 1) * (0.8 + 0.2 * Math.sin(u * 300)); rx.fillStyle = `rgba(${200 + rrr() * 40 | 0},${178 + rrr() * 30 | 0},${150 + rrr() * 30 | 0},${a})`; rx.fillRect(i, 0, 1, 4); }
    const rt = new THREE.CanvasTexture(rc); rt.encoding = THREE.sRGBEncoding;
    ringMat = new THREE.MeshBasicMaterial({ map: rt, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false, opacity: 0.8 }); const ring = new THREE.Mesh(ringG, ringMat); ring.rotation.x = -PI / 2 + 0.45; ring.rotation.y = 0.35; planet.add(ring);
    planet.position.copy(PD).multiplyScalar(P_DIST); sc.add(planet);
    // lights: sun (shadows), cold starlight, warm light thrown back by the planet
    hemi = new THREE.HemisphereLight(0x8fa4c8, 0x3a2e26, 0.2); sc.add(hemi);
    sun = new THREE.DirectionalLight(0xfff2e0, 2.6); sc.add(sun); sc.add(sun.target);
    if (quality !== 'low') { sun.castShadow = true; const s = quality === 'high' ? 2048 : 1024; sun.shadow.mapSize.set(s, s); const c = sun.shadow.camera; c.left = c.bottom = -45; c.right = c.top = 45; c.near = 1; c.far = 400; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.09; }
    planetLight = new THREE.DirectionalLight(0xffc89a, 0.2); planetLight.position.copy(PD).multiplyScalar(100); sc.add(planetLight);
    fill = new THREE.DirectionalLight(0x7fa8ff, 0.0); fill.position.set(0.4, 1, 0.3).multiplyScalar(100); sc.add(fill);
    sc.fog = null;

    // asteroids and drifting rocks around the field (never on the decks or the station)
    const rr = Tex.rng(9090);
    // each shape comes in a detailed version for the big rocks and a light one for the many small ones
    const rockGeo = (shape, ws, hs) => { const rg = new THREE.SphereGeometry(1, ws, hs), rp = rg.attributes.position;
      for (let i = 0; i < rp.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(rp, i), n = 0.7 + vnoise(v.x * 2.2 + shape * 9, v.z * 2.2 + v.y * 1.7) * 0.45 + vnoise(v.x * 6 + v.y * 3, v.z * 6 + shape) * 0.12; v.multiplyScalar(n); rp.setXYZ(i, v.x, v.y, v.z); }
      rg.computeVertexNormals(); const uvs = rg.attributes.uv; for (let i = 0; i < rp.count; i++) uvs.setXY(i, rp.getX(i) * 2 + rp.getZ(i), rp.getY(i) * 2 + rp.getZ(i)); return rg; };
    for (let shape = 0; shape < 3; shape++) {
      const n = 70, big = [], small = [], m = new THREE.Matrix4(), q = new THREE.Quaternion();
      while (big.length + small.length < n) {
        const a = rr() * PI * 2, d = 200 + rr() * 380, x = Math.cos(a) * d, z = Math.sin(a) * d, y = (rr() - 0.5) * 260 * (0.3 + d / 450);
        if ((plotAt(x, z) && Math.abs(y) < 40) || Math.hypot(x, z) < 80 || (Math.abs(x) < 45 && Math.abs(y) < 40) || Math.hypot(x, z - PLOT.HZ) < 150) continue;
        const s = rr() < 0.8 ? 0.6 + rr() * 3 : 6 + rr() * 16;
        const e = new THREE.Euler(rr() * 6.3, rr() * 6.3, rr() * 6.3), sv = new THREE.Vector3(s, s * (0.6 + rr() * 0.5), s * (0.7 + rr() * 0.5));
        q.setFromEuler(e); (s > 5 ? big : small).push(m.compose(new THREE.Vector3(x, y, z), q, sv).clone());
        if (s > 2) Phys.add({ x, y, z, hx: s * 0.7, hy: s * 0.5, hz: s * 0.7, r: 0 });
      }
      for (const [list, ws, hs, sh] of [[big, 30, 20, true], [small, 14, 10, false]]) {
        if (!list.length) continue;
        const inst = new THREE.InstancedMesh(rockGeo(shape, ws, hs), M.rock, list.length); list.forEach((mm, i) => inst.setMatrixAt(i, mm));
        inst.castShadow = sh; inst.receiveShadow = true; sc.add(inst); rocks.push({ inst });
      }
    }
    // dead ships drifting far out
    const wr = Tex.rng(55);
    for (let i = 0; i < 6; i++) {
      const a = 0.4 + i * 1.05 + wr() * 0.3, d = 420 + wr() * 120, x = Math.cos(a) * d, z = Math.sin(a) * d, y = (wr() - 0.5) * 120;
      const k = new Kit(); const L = 30 + wr() * 40;
      k.geo(Mats.M.hullDark, new THREE.BoxGeometry(L, 7, 10), 0, 0, 0, 0, 0, 0.12 + wr() * 0.2); k.geo(Mats.M.hullRed, new THREE.BoxGeometry(L * 0.4, 5, 8), -L * 0.4, 4.5, 1, 0.3, 0.2, -0.2);
      k.geo(Mats.M.steelDark, new THREE.CylinderGeometry(2, 2.6, 6, 14), L * 0.5, 0.5, 0, 0, 0, PI / 2 + 0.3);
      for (let j = 0; j < 8; j++) k.geo(Mats.M.steelDark, new THREE.BoxGeometry(1 + wr() * 4, 0.4 + wr(), 0.4 + wr() * 2), (wr() - 0.5) * L * 1.4, (wr() - 0.5) * 14, (wr() - 0.5) * 18, wr() * 6, wr() * 6, wr() * 6);
      const g2 = k.build(); g2.position.set(x, y, z); g2.rotation.set(wr() * 1.2, wr() * 6, wr() * 1.2); sc.add(g2);
    }
  }

  // the sun's path: it comes out from behind one side of the planet, climbs high as it circles the sky,
  // and sinks behind the other side; at night it stays hidden behind the planet
  const sd = new THREE.Vector3(), AZP = Math.atan2(PD.x, PD.z), ELP = Math.asin(PD.y);
  function updateSky(cam, clk, playerPos) {
    const dAz = (LIMB + 0.06) / Math.cos(ELP);
    let az, el;
    if (clk.night) { az = AZP - dAz + clk.f * 2 * dAz; el = ELP; }
    else { const w = Math.pow(Math.sin(clk.f * PI), 0.7); az = AZP + dAz + clk.f * (PI * 2 - 2 * dAz); el = ELP * (1 - w) + 0.95 * w; }
    sd.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const ang = Math.acos(Math.max(-1, Math.min(1, sd.dot(PD))));
    const dayAmt = Math.max(0, Math.min(1, (ang - (LIMB - 0.03)) / 0.12)), dusk = Math.max(0, 1 - Math.abs(ang - LIMB) / 0.16);
    atmU.uSun.value.copy(sd);
    sunSprite.position.copy(cam.position).addScaledVector(sd, 4300); sunHalo.position.copy(sunSprite.position);
    sunHalo.material.opacity = 0.3 + 0.7 * dayAmt;
    sun.position.copy(playerPos).addScaledVector(sd, 150); sun.target.position.copy(playerPos);
    sun.intensity = 2.6 * dayAmt; sun.color.setRGB(1, 0.8 + 0.2 * (1 - dusk), 0.66 + 0.34 * (1 - dusk));
    hemi.intensity = 0.2 + 0.14 * dayAmt; ringMat.color.setScalar(0.12 + 0.6 * dayAmt);
    planetLight.intensity = 0.12 + 0.28 * dayAmt;
    fill.intensity = 0.38 * (1 - dayAmt);
    for (const R of rocks) { /* static */ }
    return { dayAmt, dusk, sun: sd };
  }

  // salvage pods for today: drifting in the open, same places for everyone
  function salvageSpots(day) {
    const r = Tex.rng(day * 7919 + 13), out = [];
    while (out.length < 14) { const a = r() * PI * 2, d = 50 + r() * 460, x = Math.cos(a) * d, z = Math.sin(a) * d, y = -30 + r() * 90; if ((plotAt(x, z) && Math.abs(y) < 25) || (Math.hypot(x, z) < 50 && y > -110 && y < 220) || (Math.abs(x) < 12 && Math.abs(y) < 12) || Math.hypot(x, z - PLOT.HZ) < 30) continue; out.push({ id: out.length, x, z, y, coins: 15 + Math.floor(r() * 30) }); }
    return out;
  }

  return { height, EDGE, PLOT, plots, toWorld, toLocal, plotAt, inPlot, build, updateSky, clock, CYCLE, DAY, salvageSpots, vnoise, PD };
})();
