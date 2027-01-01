// Storm Tamer: the storm itself. The funnel (two layers of turning cloud drawn by a shader), the dust skirt and
// flying junk at its foot, the wall cloud and the turning cloud deck above, the sky, rain and lightning.
const FX = (() => {
  const T = THREE;
  const NOISE = `
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`;
  function funnelMat(cloudTex, o) {
    return new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, fog: true,
      uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { uTime: { value: 0 }, uRg: { value: 2 }, uRt: { value: 30 }, uH: { value: 200 }, uExp: { value: 2.5 }, uBend: { value: new T.Vector2() }, uTex: { value: cloudTex }, uDen: { value: o.den }, uAsp: { value: 1 }, uSpin: { value: o.spin }, uScale: { value: o.scale }, uLight: { value: new T.Vector3(-0.6, 0.5, 0.3).normalize() }, uFlash: { value: 0 }, uDust: { value: new T.Color(0x6e5a44) } }]),
      vertexShader: `
        uniform float uTime, uRg, uRt, uH, uExp, uScale; uniform vec2 uBend;
        varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying float vY;
        #include <fog_pars_vertex>
        void main(){
          float y = position.y, ang = atan(position.z, position.x);
          float r = mix(uRg, uRt, pow(y, uExp)) * uScale;
          r *= 1.0 + 0.05 * sin(y * 7.0 - uTime * 1.7 + ang * 2.0) + 0.04 * sin(y * 13.0 + ang * 5.0 + uTime * 1.1);
          vec2 off = uBend * pow(y, 1.4) + vec2(sin(y * 5.0 + uTime * 0.7), cos(y * 4.0 + uTime * 0.6)) * uRg * 0.35 * sin(y * 3.14159);
          vec3 p = vec3(cos(ang) * r + off.x, y * uH, sin(ang) * r + off.y);
          vUv = vec2(ang / 6.28318 + 0.5, y); vY = y; vN = normalize(vec3(cos(ang), (uRt - uRg) / uH * 0.6, sin(ang)));
          vec4 wp = modelMatrix * vec4(p, 1.0); vW = wp.xyz;
          vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `
        uniform float uTime, uDen, uSpin, uFlash, uRg, uAsp; uniform sampler2D uTex; uniform vec3 uLight, uDust;
        varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying float vY;
        #include <fog_pars_fragment>
        void main(){
          float sp = uTime * uSpin + sin(uTime * 0.37) * (1.0 - vY) * 0.35;
          float a1 = texture2D(uTex, vec2((vUv.x + sp) * uAsp * 1.3 + vY * 0.5, vY * 1.3 - uTime * 0.08)).r;
          float a2 = texture2D(uTex, vec2((vUv.x + sp * 1.6) * uAsp * 3.2 + vY * 1.2, vY * 3.2 - uTime * 0.3)).g;
          float streak = texture2D(uTex, vec2((vUv.x + sp * 1.2) * max(1.0, uAsp * 0.6) + vY * 0.3, vY * 0.45 + 0.3)).b;
          float n = a1 * 0.62 + a2 * 0.38;
          vec3 V = normalize(cameraPosition - vW);
          float edge = 1.0 - abs(dot(normalize(vN), V));
          float alpha = smoothstep(0.26, 0.68, n * 0.8 + streak * 0.35) * uDen * (0.45 + 0.85 * edge);
          alpha *= 1.0 - smoothstep(0.78, 0.98, edge) * (1.0 - smoothstep(0.35, 0.7, n)) ;
          alpha *= smoothstep(0.0, 0.03, vY) * (1.0 - smoothstep(0.82, 1.0, vY));
          float lit = 0.55 + 0.45 * max(0.0, dot(normalize(vN), uLight));
          vec3 col = mix(vec3(0.13, 0.14, 0.15), vec3(0.66, 0.67, 0.66), pow(n, 1.2) * lit) * (0.75 + 0.45 * streak);
          col += vec3(0.12, 0.12, 0.11) * pow(edge, 3.0) * lit;
          col = mix(col, uDust * (0.7 + n * 0.6), pow(1.0 - vY, 14.0) * 0.85);
          col += vec3(0.75, 0.8, 1.0) * uFlash * 0.6;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
          #include <fog_fragment>
        }`
    });
  }

  function make(scene, cloudTex, puffTex) {
    const F = {};
    // funnel: inner dense core, outer wispy sheath
    const geo = new T.CylinderGeometry(1, 1, 1, 56, 60, true); geo.translate(0, 0.5, 0);
    // each layer is drawn as its far side first, then its near side (one double-sided draw sorts badly into stripes)
    const layer = (o, back, front) => { const mb = funnelMat(cloudTex, o), mf = mb.clone(); mf.uniforms = mb.uniforms; mb.side = T.BackSide; mf.side = T.FrontSide;
      const b = new T.Mesh(geo, mb), f = new T.Mesh(geo, mf); b.frustumCulled = f.frustumCulled = false; b.renderOrder = back; f.renderOrder = front; scene.add(b, f); return [b, f]; };
    F.funnel = [...layer({ den: 0.62, spin: 0.35, scale: 1.12 }, 1, 7), ...layer({ den: 2.4, spin: 0.55, scale: 0.8 }, 3, 6)];

    // dust skirt: points that whirl round the foot, rise and spread out (all done on the graphics chip)
    const N = 1400, pa = new Float32Array(N * 3), sd = new Float32Array(N * 4); const r = Art.rng(9);
    for (let i = 0; i < N; i++) sd.set([r() * 6.283, 0.5 + r() * 1.9, r(), 0.6 + r() * 0.8], i * 4);
    const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(pa, 3)); dg.setAttribute('aSeed', new T.BufferAttribute(sd, 4));
    const dm = new T.ShaderMaterial({
      transparent: true, depthWrite: false, fog: true,
      uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { uTime: { value: 0 }, uRg: { value: 2 }, uTex: { value: puffTex }, uPx: { value: 600 }, uFlash: { value: 0 } }]),
      vertexShader: `uniform float uTime, uRg, uPx; attribute vec4 aSeed; varying float vA; varying float vR;
        #include <fog_pars_vertex>
        void main(){
          float life = fract(aSeed.z + uTime * 0.12 * aSeed.w);
          float rad = uRg * (aSeed.y * 0.8 + life * 1.6);
          float ang = aSeed.x + uTime * (9.0 / (1.0 + rad * 0.12)) * aSeed.w;
          float y = uRg * (0.05 + life * 1.2 * aSeed.y);
          vec4 mvPosition = modelViewMatrix * vec4(cos(ang) * rad, y, sin(ang) * rad, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = uPx * pow(uRg, 0.8) * (0.5 + life * 1.0) / -mvPosition.z;
          vA = sin(life * 3.14159); vR = aSeed.w;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform sampler2D uTex; uniform float uFlash; varying float vA; varying float vR;
        #include <fog_pars_fragment>
        void main(){ vec4 t = texture2D(uTex, gl_PointCoord); vec3 c = mix(vec3(0.33,0.27,0.2), vec3(0.5,0.44,0.36), vR - 0.6) + uFlash * 0.4; gl_FragColor = vec4(c, t.a * vA * 0.34);
          #include <fog_fragment>
        }`
    });
    const dust = new T.Points(dg, dm); dust.frustumCulled = false; dust.renderOrder = 2; scene.add(dust); F.dust = dust;

    // flying junk: planks, shingles and bits that orbit the foot
    const DN = 220, jg = new T.BoxGeometry(1, 0.12, 0.35), jm = new T.MeshStandardMaterial({ color: 0x6a5642, roughness: 0.9 });
    const junk = new T.InstancedMesh(jg, jm, DN); junk.frustumCulled = false; junk.castShadow = true; scene.add(junk);
    const jc = [0x6a5642, 0x4a4038, 0x8a7a64, 0x3a3a3c, 0x7a3a2c, 0x9a9a92, 0x5a6a44];
    const J = []; for (let i = 0; i < DN; i++) { J.push({ a: r() * 6.28, rf: 0.6 + r() * 1.6, hf: r(), w: 0.7 + r() * 0.7, s: 0.25 + r() * 0.9, ax: new T.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), sp: 3 + r() * 8 }); junk.setColorAt(i, new T.Color(jc[i % jc.length])); }
    F.junk = junk; F.J = J;

    // sky dome: lighter green-grey band at the horizon, dark storm overhead
    const sky = new T.Mesh(new T.SphereGeometry(900, 32, 16), new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false, uniforms: { uFlash: { value: 0 } },
      vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uFlash; varying vec3 vP; void main(){ float h = vP.y;
        vec3 c = mix(vec3(0.56, 0.60, 0.52), vec3(0.20, 0.22, 0.23), smoothstep(-0.02, 0.25, h));
        c = mix(c, vec3(0.74, 0.70, 0.56), smoothstep(0.08, 0.0, abs(h - 0.01)) * 0.35);
        gl_FragColor = vec4(c + uFlash * vec3(0.5, 0.55, 0.7), 1.0); }`
    }));
    sky.renderOrder = -10; scene.add(sky); F.sky = sky;

    // cloud deck: turning round the tornado, darker near it, with lumpy underside shading
    const deckM = new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, fog: false,
      uniforms: { uTime: { value: 0 }, uTex: { value: cloudTex }, uC: { value: new T.Vector2() }, uFlash: { value: 0 }, uR: { value: 40 } },
      vertexShader: `varying vec2 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uTime, uFlash, uR; uniform sampler2D uTex; uniform vec2 uC; varying vec2 vW;
        void main(){ vec2 d = vW - uC; float r = length(d); float a = atan(d.y, d.x) + uTime * 0.6 * uR / (uR + r * 0.8);
          vec2 p = vec2(cos(a), sin(a)) * r; float n = texture2D(uTex, p / 420.0 + uTime * 0.004).r * 0.6 + texture2D(uTex, p / 130.0).g * 0.4;
          float spiral = 0.5 + 0.5 * sin(a * 2.0 - r * 0.02);
          vec3 c = mix(vec3(0.13, 0.14, 0.15), vec3(0.42, 0.44, 0.43), n * (0.7 + 0.3 * spiral));
          c *= mix(0.55, 1.0, smoothstep(uR * 0.6, uR * 4.0, r));
          float fade = 1.0 - smoothstep(900.0, 1500.0, r);
          gl_FragColor = vec4(c + uFlash * vec3(0.6, 0.65, 0.8), fade); }`
    });
    const deck = new T.Mesh(new T.PlaneGeometry(3200, 3200, 1, 1), deckM); deck.rotation.x = Math.PI / 2; deck.renderOrder = -5; scene.add(deck); F.deck = deck;
    // wall cloud: a lowered, turning lump under the deck right above the funnel
    const wg = new T.CylinderGeometry(1, 1, 1, 48, 6, true); wg.translate(0, 0.5, 0);
    const wall = new T.Mesh(wg, funnelMat(cloudTex, { den: 0.95, spin: 0.08, scale: 1 })); wall.material.uniforms.uExp.value = 1; wall.frustumCulled = false; wall.renderOrder = 5; scene.add(wall); F.wall = wall;

    // rain: streaks in a box that follows the camera
    const RN = 2600, rp = new Float32Array(RN * 6), rs = new Float32Array(RN * 6);
    for (let i = 0; i < RN; i++) { const x = (r() - 0.5) * 140, y = r() * 90, z = (r() - 0.5) * 140; rp.set([x, y, z, x, y, z], i * 6); rs.set([0, 0, 0, 1, 1, 1], i * 6); }
    const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.BufferAttribute(rp, 3)); rg.setAttribute('aEnd', new T.BufferAttribute(rs, 3));
    const rain = new T.LineSegments(rg, new T.ShaderMaterial({
      transparent: true, depthWrite: false, fog: true, uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { uTime: { value: 0 }, uC: { value: new T.Vector3() }, uWind: { value: new T.Vector2(4, 2) } }]),
      vertexShader: `uniform float uTime; uniform vec3 uC; uniform vec2 uWind; attribute vec3 aEnd; varying float vE;
        #include <fog_pars_vertex>
        void main(){ vec3 p = position; float y = mod(p.y - uTime * 34.0, 90.0); vec3 w = vec3(mod(p.x - uC.x + 70.0, 140.0) - 70.0, y - 10.0, mod(p.z - uC.z + 70.0, 140.0) - 70.0) + vec3(uC.x, uC.y, uC.z);
          w.xz += uWind * (y / 90.0); w += aEnd.x * vec3(uWind.x * 0.06, 1.3, uWind.y * 0.06); vE = aEnd.x;
          vec4 mvPosition = viewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `varying float vE;
        #include <fog_pars_fragment>
        void main(){ gl_FragColor = vec4(0.72, 0.76, 0.8, 0.28 * (1.0 - vE * 0.6));
          #include <fog_fragment>
        }`
    }));
    rain.frustumCulled = false; scene.add(rain); F.rain = rain;

    // lightning bolt (one at a time)
    const bolt = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: 0xeef2ff, fog: false, transparent: true, side: T.DoubleSide }));
    bolt.visible = false; bolt.frustumCulled = false; scene.add(bolt); F.bolt = bolt;
    F.strike = (x, z, top, w) => {
      // a jagged ribbon from cloud to ground with two side branches, wide enough to read from far away
      const pos = [], idx = [], rr = Math.random;
      const ribbon = (pts, wd) => { const b = pos.length / 3; for (let i = 0; i < pts.length; i++) { const [px, py, pz] = pts[i]; pos.push(px - wd, py, pz, px + wd, py, pz); if (i) { const k = b + i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } } };
      const main = []; let cx = x, cz = z; for (let i = 0; i <= 24; i++) { main.push([cx, top * (1 - i / 24), cz]); cx += (rr() - 0.5) * 18; cz += (rr() - 0.5) * 18; }
      ribbon(main, w); for (let b = 0; b < 2; b++) { const s = 4 + Math.floor(rr() * 10), br = []; let [bx, by, bz] = main[s]; for (let i = 0; i < 8; i++) { br.push([bx, by, bz]); bx += (rr() - 0.5) * 24; bz += (rr() - 0.5) * 24; by -= top / 30; } ribbon(br, w * 0.5); }
      bolt.geometry.dispose(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); bolt.geometry = g; bolt.visible = true;
    };
    return F;
  }

  // per frame: move everything to where the storm is
  function update(F, s, t, dt, cam) {
    const { x, z, rg, rt, H, bend, exp, flash } = s;
    for (const m of F.funnel) { m.position.set(x, 0, z); const u = m.material.uniforms; u.uTime.value = t; u.uRg.value = rg; u.uRt.value = rt; u.uH.value = H; u.uExp.value = exp; u.uBend.value.copy(bend); u.uFlash.value = flash; u.uAsp.value = Math.max(0.6, 6.283 * (rg * 0.7 + rt * 0.3) * m.material.uniforms.uScale.value / H * 2.5); }
    F.dust.position.set(x, 0, z); F.dust.material.uniforms.uTime.value = t; F.dust.material.uniforms.uRg.value = rg; F.dust.material.uniforms.uFlash.value = flash;
    F.dust.material.uniforms.uPx.value = s.px;
    const W = F.wall, wh = Math.max(12, H * 0.09); W.position.set(x + bend.x, H - wh, z + bend.y); W.scale.set(rt * 1.9, 1, rt * 1.9); const wu = W.material.uniforms; wu.uTime.value = t; wu.uRg.value = 0.7; wu.uRt.value = 1.05; wu.uH.value = wh; wu.uFlash.value = flash; wu.uBend.value.set(0, 0); wu.uScale.value = 1;
    F.deck.position.set(cam.position.x, H, cam.position.z); F.deck.material.uniforms.uTime.value = t; F.deck.material.uniforms.uC.value.set(x + bend.x, z + bend.y); F.deck.material.uniforms.uFlash.value = flash; F.deck.material.uniforms.uR.value = rt * 2;
    F.sky.position.copy(cam.position); F.sky.material.uniforms.uFlash.value = flash * 0.6;
    const ru = F.rain.material.uniforms; ru.uTime.value = t; ru.uC.value.set(cam.position.x, Math.max(0, cam.position.y - 40), cam.position.z);
    // junk orbit
    const m = new T.Matrix4(), q = new T.Quaternion(), p = new T.Vector3(), sc = new T.Vector3();
    for (let i = 0; i < F.J.length; i++) {
      const j = F.J[i], rad = rg * j.rf * 1.1; j.a += dt * (22 + rg) / Math.max(1.5, rad) * j.w;
      const hh = (j.hf + t * 0.05 * j.w) % 1, y = rg * (0.2 + hh * 3.2) + Math.sin(t * 2 + i) * rg * 0.1;
      p.set(x + Math.cos(j.a) * rad + bend.x * Math.pow(Math.min(1, y / H), 1.4), y, z + Math.sin(j.a) * rad + bend.y * Math.pow(Math.min(1, y / H), 1.4));
      q.setFromAxisAngle(j.ax, t * j.sp + i); const k = j.s * Math.max(0.6, Math.sqrt(rg) * 0.6) * Math.sin(hh * Math.PI); sc.set(k * 1.4, k, k);
      m.compose(p, q, sc); F.junk.setMatrixAt(i, m);
    }
    F.junk.instanceMatrix.needsUpdate = true;
    F.bolt.material.opacity = Math.min(1, flash * 1.4);
    if (flash < 0.05) F.bolt.visible = false;
  }
  return { make, update };
})();
