// The moon: ground, rocks, sky, sun and planet, the plots in a ring around the depot, salvage crates.
const World = (() => {
  const PI = Math.PI;
  // ---------- ground height ----------
  const hash = (i, j) => { let h = (i * 374761393 + j * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function vnoise(x, z) { const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
    const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz; }
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const CRATERS = []; { const r = Tex.rng(404); for (let i = 0; i < 22; i++) { const a = r() * PI * 2, d = 235 + r() * 160; CRATERS.push([Math.cos(a) * d, Math.sin(a) * d, 10 + r() * 26]); } }
  function height(x, z) {
    const r = Math.hypot(x, z);
    if (r < 205) return 0;
    let h = 0;
    const dunes = (vnoise(x / 60, z / 60) * 0.65 + vnoise(x / 22, z / 22) * 0.35) * 7;
    h += ss(205, 270, r) * dunes;
    for (const [cx, cz, cr] of CRATERS) { const d = Math.hypot(x - cx, z - cz) / cr; if (d < 1.6) h += (d < 1 ? (d * d - 1) * cr * 0.18 : 0) + Math.exp(-Math.pow((d - 1) * 3.4, 2)) * cr * 0.12; }
    const m = ss(380, 470, r); if (m > 0) h += m * (30 + vnoise(x / 40, z / 40) * 70 + vnoise(x / 13, z / 13) * 14);
    return h;
  }
  const EDGE = 400; // you can't roll past this

  // ---------- plots ----------
  // six plots in a ring. Local frame: +z points away from the depot; the plot runs z 0..120, x -32..32.
  const PLOT = { N: 6, R0: 70, W: 64, D: 120, CARRIER_Z: 22 };
  const plots = [];
  for (let i = 0; i < PLOT.N; i++) { const a = i / PLOT.N * PI * 2; plots.push({ i, a, x: Math.sin(a) * PLOT.R0, z: Math.cos(a) * PLOT.R0, c: Math.cos(a), s: Math.sin(a) }); }
  // plot-local <-> world (rotation a about y; local (0,0,1) -> (sin a, 0, cos a))
  const toWorld = (p, lx, lz) => [p.x + lx * p.c + lz * p.s, p.z - lx * p.s + lz * p.c];
  const toLocal = (p, x, z) => { const dx = x - p.x, dz = z - p.z; return [dx * p.c - dz * p.s, dx * p.s + dz * p.c]; };
  function plotAt(x, z) { for (const p of plots) { const [lx, lz] = toLocal(p, x, z); if (Math.abs(lx) <= PLOT.W / 2 && lz >= 0 && lz <= PLOT.D) return p; } return null; }
  const inPlot = (p, x, z, m) => { const [lx, lz] = toLocal(p, x, z); m = m || 0; return Math.abs(lx) <= PLOT.W / 2 - m && lz >= m && lz <= PLOT.D - m; };

  // ---------- sky ----------
  const SKY_VS = `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }`;
  const SKY_FS = `uniform vec3 uSun; uniform float uDay; uniform float uDusk; varying vec3 vDir;
    float h3(vec3 p){ p = fract(p*0.3183099+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    void main(){
      vec3 d = normalize(vDir); float up = max(d.y, 0.0);
      vec3 dayTop = vec3(0.05,0.075,0.15), dayHor = vec3(0.40,0.36,0.32), nightTop = vec3(0.006,0.008,0.02), nightHor = vec3(0.03,0.035,0.06);
      vec3 col = mix(mix(nightHor, dayHor, uDay), mix(nightTop, dayTop, uDay), pow(up, 0.55));
      float sd = max(dot(d, uSun), 0.0);
      col += vec3(1.0,0.55,0.25) * uDusk * pow(1.0 - up, 4.0) * (0.35 + 0.65*pow(sd, 3.0));
      col += vec3(1.0,0.9,0.75) * pow(sd, 900.0) * 30.0 * step(-0.02, uSun.y) + vec3(1.0,0.8,0.6) * pow(sd, 12.0) * 0.25 * uDay;
      // stars
      vec3 sp = d * 420.0; vec3 ip = floor(sp); float st = h3(ip); vec3 fp = fract(sp) - 0.5;
      float star = step(0.985, st) * smoothstep(0.32, 0.0, length(fp)) * (0.5 + 0.5*h3(ip+7.0));
      float band = exp(-pow(dot(d, normalize(vec3(0.3,0.5,0.8)))*3.0, 2.0));
      star += step(0.95, st) * smoothstep(0.25, 0.0, length(fp)) * 0.4 * band;
      col += vec3(0.85,0.9,1.0) * star * (1.0 - uDay) * smoothstep(0.0, 0.15, d.y + 0.05);
      col += vec3(0.10,0.08,0.14) * band * (1.0 - uDay) * 0.5;
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }`;

  // ---------- day and night ----------
  // everyone shares one clock (the real time), so every server and every player has night at the same moment
  const CYCLE = 540, DAY = 360; // 6 minutes of day, 3 of night
  function clock(now) {
    const t = (now || Date.now()) / 1000, ph = t % CYCLE, day = Math.floor(t / CYCLE);
    return { day, ph, night: ph >= DAY, left: ph < DAY ? DAY - ph : CYCLE - ph, f: ph < DAY ? ph / DAY : (ph - DAY) / (CYCLE - DAY) };
  }

  let scene, sky, skyU, sun, hemi, planetLight, planet, groundMesh;
  let rendererRef = null, envMats = null;
  function build(sc, quality, renderer) {
    rendererRef = renderer;
    scene = sc;
    const M = Mats.M;
    // ground
    const SIZE = 1100, SEG = quality === 'low' ? 140 : 220, g = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG); g.rotateX(-PI / 2);
    const p = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = height(x, z); p.setY(i, y); uv.setXY(i, x, z);
      const v = 0.86 + vnoise(x / 30, z / 30) * 0.2 - Math.min(0.12, Math.max(0, -y) * 0.02); col[i * 3] = v; col[i * 3 + 1] = v * 0.98; col[i * 3 + 2] = v * 0.96;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    M.ground.vertexColors = true;
    groundMesh = new THREE.Mesh(g, M.ground); groundMesh.receiveShadow = true; sc.add(groundMesh);
    Phys.setGround(height);
    // rocks (instanced, three shapes)
    const rr = Tex.rng(9090);
    for (let shape = 0; shape < 3; shape++) {
      const rg = new THREE.SphereGeometry(1, 16, 11), rp = rg.attributes.position;
      for (let i = 0; i < rp.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(rp, i), n = 0.72 + vnoise(v.x * 2.2 + shape * 9, v.z * 2.2 + v.y * 1.7) * 0.5; v.multiplyScalar(n); v.y *= 0.62; rp.setXYZ(i, v.x, v.y, v.z); }
      rg.computeVertexNormals(); const uvs = rg.attributes.uv; for (let i = 0; i < rp.count; i++) uvs.setXY(i, rp.getX(i) * 2, rp.getY(i) * 2 + rp.getZ(i));
      const n = 130, inst = new THREE.InstancedMesh(rg, M.rock, n), m = new THREE.Matrix4(), q = new THREE.Quaternion();
      let k = 0;
      while (k < n) {
        const a = rr() * PI * 2, d = 30 + rr() * 370, x = Math.cos(a) * d, z = Math.sin(a) * d;
        if (plotAt(x, z) || Math.hypot(x, z) < 26) continue;
        const s = rr() < 0.85 ? 0.3 + rr() * 1.4 : 2 + rr() * 4;
        q.setFromEuler(new THREE.Euler(rr() * 0.4, rr() * 6.3, rr() * 0.4)); m.compose(new THREE.Vector3(x, height(x, z) - s * 0.15, z), q, new THREE.Vector3(s, s * (0.7 + rr() * 0.6), s * (0.8 + rr() * 0.5)));
        inst.setMatrixAt(k++, m);
        if (s > 1.2) Phys.add({ x, y: height(x, z) + s * 0.25, z, hx: s * 0.7, hy: s * 0.4, hz: s * 0.7, r: 0 });
      }
      inst.castShadow = true; inst.receiveShadow = true; sc.add(inst);
    }
    // sky dome
    skyU = { uSun: { value: new THREE.Vector3(0, 1, 0) }, uDay: { value: 1 }, uDusk: { value: 0 } };
    sky = new THREE.Mesh(new THREE.SphereGeometry(4400, 32, 16), new THREE.ShaderMaterial({ uniforms: skyU, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false }));
    sky.renderOrder = -10; sc.add(sky);
    // the gas giant hanging low in the sky, with thin rings
    const pm = new THREE.MeshLambertMaterial({ map: Tex.gasGiant(), fog: false, emissive: new THREE.Color(0x1a1410), emissiveIntensity: 1 });
    planet = new THREE.Group();
    const ball = new THREE.Mesh(new THREE.SphereGeometry(520, 48, 32), pm); ball.rotation.z = 0.32; planet.add(ball);
    const ringG = new THREE.RingGeometry(640, 980, 96, 1), rpos = ringG.attributes.position, ruv = ringG.attributes.uv;
    for (let i = 0; i < rpos.count; i++) { const r = Math.hypot(rpos.getX(i), rpos.getY(i)); ruv.setXY(i, (r - 640) / 340, 0.5); }
    const rc = document.createElement('canvas'); rc.width = 512; rc.height = 4; const rx = rc.getContext('2d'); const rrr = Tex.rng(12);
    for (let i = 0; i < 512; i++) { const a = (0.15 + rrr() * 0.6) * (i < 30 || i > 490 ? 0.3 : 1) * (i > 300 && i < 320 ? 0.1 : 1); rx.fillStyle = `rgba(${200 + rrr() * 40 | 0},${180 + rrr() * 30 | 0},${150 + rrr() * 30 | 0},${a})`; rx.fillRect(i, 0, 1, 4); }
    const rt = new THREE.CanvasTexture(rc); rt.encoding = THREE.sRGBEncoding;
    const ring = new THREE.Mesh(ringG, new THREE.MeshLambertMaterial({ map: rt, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false })); ring.rotation.x = -PI / 2 + 0.36; ring.rotation.y = 0.32; planet.add(ring);
    planet.position.set(-1900, 900, -2600); sc.add(planet);
    // lights
    hemi = new THREE.HemisphereLight(0xbfc8d8, 0x4a4238, 0.55); sc.add(hemi);
    sun = new THREE.DirectionalLight(0xfff0dc, 2.4); sc.add(sun); sc.add(sun.target);
    if (quality !== 'low') { sun.castShadow = true; const s = quality === 'high' ? 2048 : 1024; sun.shadow.mapSize.set(s, s); const c = sun.shadow.camera; c.left = c.bottom = -45; c.right = c.top = 45; c.near = 1; c.far = 400; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.09; }
    planetLight = new THREE.DirectionalLight(0xffc9a0, 0.0); planetLight.position.copy(planet.position).normalize().multiplyScalar(100); sc.add(planetLight);
    sc.fog = new THREE.FogExp2(0x8a8478, 0.0022);

    // distant wrecks on the horizon, so the moon feels lived in
    const wr = Tex.rng(55);
    for (let i = 0; i < 5; i++) {
      const a = 0.4 + i * 1.25 + wr() * 0.3, d = 300 + wr() * 60, x = Math.cos(a) * d, z = Math.sin(a) * d;
      const k = new Kit(); const L = 30 + wr() * 30;
      k.geo(Mats.M.hullDark, new THREE.BoxGeometry(L, 7, 10), 0, 2.5, 0, 0, 0, 0.12 + wr() * 0.2); k.geo(Mats.M.hullRed, new THREE.BoxGeometry(L * 0.4, 5, 8), -L * 0.4, 7, 1, 0.3, 0.2, -0.2);
      k.geo(Mats.M.steelDark, new THREE.CylinderGeometry(2, 2.6, 6, 14), L * 0.5, 3, 0, 0, 0, PI / 2 + 0.3);
      const g2 = k.build(); g2.position.set(x, height(x, z) - 1, z); g2.rotation.y = wr() * 6; sc.add(g2);
      Phys.add({ x, y: height(x, z) + 2, z, hx: L / 2, hy: 4, hz: 5, r: g2.rotation.y });
    }
  }

  const tmpC = new THREE.Color();
  function updateSky(cam, clk, playerPos) {
    let el, az;
    if (!clk.night) { el = Math.sin(clk.f * PI) * 1.05; az = clk.f * PI; } else { el = -0.4 - Math.sin(clk.f * PI) * 0.4; az = PI + clk.f * PI; }
    const sd = new THREE.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el) * 0.5 + 0.3).normalize();
    const dayAmt = Math.max(0, Math.min(1, (sd.y + 0.05) / 0.3));
    const dusk = Math.max(0, 1 - Math.abs(sd.y - 0.05) / 0.22) * (sd.y > -0.15 ? 1 : 0);
    skyU.uSun.value.copy(sd); skyU.uDay.value = dayAmt; skyU.uDusk.value = dusk;
    sky.position.copy(cam.position);
    sun.position.copy(playerPos).addScaledVector(sd, 150); sun.target.position.copy(playerPos);
    sun.intensity = 2.1 * dayAmt; sun.color.setRGB(1, 0.86 + 0.14 * (1 - dusk), 0.72 + 0.28 * (1 - dusk));
    hemi.intensity = 0.22 + 0.5 * dayAmt; hemi.color.setRGB(0.55 + 0.2 * dayAmt, 0.6 + 0.2 * dayAmt, 0.85);
    planetLight.intensity = 0.32 * (1 - dayAmt) + 0.05;
    tmpC.setRGB(0.04 + 0.30 * dayAmt + 0.16 * dusk, 0.045 + 0.28 * dayAmt + 0.06 * dusk, 0.07 + 0.26 * dayAmt); scene.fog.color.copy(tmpC);
    scene.fog.density = 0.0011 + 0.0016 * (1 - dayAmt);
    return { dayAmt, dusk };
  }

  // salvage crates for today: scattered in the wilds, same places for everyone
  function salvageSpots(day) {
    const r = Tex.rng(day * 7919 + 13), out = [];
    while (out.length < 14) { const a = r() * PI * 2, d = 40 + r() * 330, x = Math.cos(a) * d, z = Math.sin(a) * d; if (plotAt(x, z) || Math.hypot(x, z) < 30) continue; out.push({ id: out.length, x, z, y: height(x, z), coins: 15 + Math.floor(r() * 30) }); }
    return out;
  }

  return { height, EDGE, PLOT, plots, toWorld, toLocal, plotAt, inPlot, build, updateSky, clock, CYCLE, DAY, salvageSpots, vnoise };
})();
