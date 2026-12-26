// The Space Gulper: a giant eel that swims through space, built like the deep-sea gulper eel.
// A flat skull, a long lower jaw with a stretchy pouch that balloons open to swallow, tiny pale eyes near
// the snout, a whip of a body with ribbon fins along the back and belly, glowing lights down its flanks and
// a pulsing lure at the tip of the tail. The body is a tube that follows the head's path.
const Gulper = (() => {
  const PI = Math.PI;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  // piecewise smooth curve through keys [[u, value], ...]
  const curve = keys => u => {
    if (u <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) if (u <= keys[i][0]) { const [a, va] = keys[i - 1], [b, vb] = keys[i], t = (u - a) / (b - a), s = t * t * (3 - 2 * t); return va + (vb - va) * s; }
    return keys[keys.length - 1][1];
  };

  // ---------- textures ----------
  let T = null;
  function textures() {
    if (T) return T;
    const W = 1024, H = 256, nz = Tex.makeNoise(301, 32), nz2 = Tex.makeNoise(303, 128), nz3 = Tex.makeNoise(305, 8), r = Tex.rng(307);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H);
    const b = document.createElement('canvas'); b.width = W; b.height = H; const bx = b.getContext('2d'), bim = bx.createImageData(W, H);
    // v: 0 = top of the back, 0.25 / 0.75 = the sides, 0.5 = the belly
    for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
      const u = xx / W, v = y / H, i = (y * W + xx) * 4;
      const belly = Math.pow(Math.max(0, -Math.cos(v * PI * 2)), 1.6), back = Math.pow(Math.max(0, Math.cos(v * PI * 2)), 2);
      const big = nz3(u * 8, v * 8), mid = nz(u * 32, v * 32), fine = nz2(u * 128, v * 128);
      // fine pebbly hide and soft wrinkles that run around the body
      const wr = Math.pow(0.5 + 0.5 * Math.sin(u * 260 + mid * 5 + big * 3), 8);
      const k = 0.7 + big * 0.35 + mid * 0.2 + fine * 0.12 - wr * 0.18;
      const R = (14 + belly * 46 - back * 6) * k, G = (18 + belly * 40 - back * 6) * k, B = (34 + belly * 44 + mid * 10) * k;
      im.data[i] = R; im.data[i + 1] = G; im.data[i + 2] = B; im.data[i + 3] = 255;
      const h = (0.45 + fine * 0.35 + mid * 0.2 - wr * 0.35) * 255; bim.data[i] = bim.data[i + 1] = bim.data[i + 2] = h; bim.data[i + 3] = 255;
    }
    x.putImageData(im, 0, 0); bx.putImageData(bim, 0, 0);
    // light organs: two neat rows down each flank, a broken row along the back, a few scattered
    const e = document.createElement('canvas'); e.width = W; e.height = H; const ex = e.getContext('2d'); ex.fillStyle = '#000'; ex.fillRect(0, 0, W, H);
    const dot = (px, py, rad, col, a) => {
      for (const ox of [-W, 0, W]) { const g = ex.createRadialGradient(px + ox, py, 0, px + ox, py, rad * 2.6); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.35, `rgba(${col},${a * 0.55})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ex.fillStyle = g; ex.fillRect(px + ox - rad * 3, py - rad * 3, rad * 6, rad * 6); }
      x.fillStyle = 'rgba(150,200,215,0.55)'; x.beginPath(); x.arc(px, py, rad * 0.7, 0, 7); x.fill();
    };
    for (const row of [0.33, 0.67]) for (let px = 4; px < W; px += 16) { const jit = (r() - 0.5) * 2; dot(px + jit, row * H + Math.sin(px * 0.05) * 1.5, 2.3 + r() * 0.8, '130,236,255', 1); if (r() < 0.5) dot(px + 8, (row + (row < 0.5 ? 0.05 : -0.05)) * H, 1.4, '130,236,255', 0.8); }
    for (let px = 0; px < W; px += 22) if (r() < 0.7) for (const row of [0.06, 0.94]) dot(px + r() * 6, row * H, 1.6 + r() * 0.8, '170,150,255', 0.75);
    for (let k = 0; k < 90; k++) dot(r() * W, (0.15 + r() * 0.7) * H, 0.8 + r() * 1.2, r() < 0.7 ? '130,236,255' : '180,150,255', 0.5);
    const tx = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.encoding = THREE.sRGBEncoding; return t; };
    // ribbon fins: thin rays in a see-through membrane, brighter at the edge
    const f = document.createElement('canvas'); f.width = 256; f.height = 128; const fx = f.getContext('2d'), fim = fx.createImageData(256, 128);
    const fe = document.createElement('canvas'); fe.width = 256; fe.height = 128; const fex = fe.getContext('2d'), feim = fex.createImageData(256, 128);
    for (let y = 0; y < 128; y++) for (let xx = 0; xx < 256; xx++) {
      const i = (y * 256 + xx) * 4, v = y / 127, ray = Math.pow(Math.max(0, Math.cos((xx / 256) * PI * 2 * 12 + v * 0.8)), 30), n = nz(xx / 8, y / 4);
      const a = (0.55 - v * 0.3) + ray * 0.4 + (v > 0.9 ? (v - 0.9) * 4 : 0);
      fim.data[i] = 20 + ray * 40 + n * 10; fim.data[i + 1] = 30 + ray * 50 + n * 10; fim.data[i + 2] = 52 + ray * 60 + n * 16; fim.data[i + 3] = Math.min(255, a * 255);
      const g = Math.pow(Math.max(0, (v - 0.82) / 0.18), 2) * (0.6 + 0.4 * ray) + ray * 0.12; feim.data[i] = g * 110; feim.data[i + 1] = g * 220; feim.data[i + 2] = g * 255; feim.data[i + 3] = 255;
    }
    fx.putImageData(fim, 0, 0); fex.putImageData(feim, 0, 0);
    // the pouch: a thin stretched skin with dark veins
    const p = document.createElement('canvas'); p.width = 256; p.height = 256; const px = p.getContext('2d');
    px.fillStyle = '#2c1e2a'; px.fillRect(0, 0, 256, 256);
    const vr = Tex.rng(311);
    px.strokeStyle = 'rgba(12,6,12,0.8)';
    for (let k = 0; k < 26; k++) { let X = vr() * 256, Y = 0, w = 2.5; px.lineWidth = w; px.beginPath(); px.moveTo(X, Y); while (Y < 256) { X += (vr() - 0.5) * 18; Y += 6 + vr() * 10; px.lineTo(X, Y); if (vr() < 0.15) { px.stroke(); w *= 0.8; px.lineWidth = w; px.beginPath(); px.moveTo(X, Y); } } px.stroke(); }
    const pim = px.getImageData(0, 0, 256, 256); for (let i = 0; i < pim.data.length; i += 4) { const n = nz2((i / 4 % 256) / 2, (i / 4 / 256) / 2) * 30 - 15; pim.data[i] += n; pim.data[i + 1] += n * 0.6; pim.data[i + 2] += n; } px.putImageData(pim, 0, 0);
    T = { skin: tx(c, true), bump: tx(b, false), glow: tx(e, true), fin: tx(f, true), finGlow: tx(fe, true), pouch: tx(p, true) };
    return T;
  }

  // ---------- materials ----------
  let MAT = null;
  function materials() {
    if (MAT) return MAT;
    const t = textures(), time = { value: 0 }, rim = { value: new THREE.Color(0x061420) };
    const skin = new THREE.MeshStandardMaterial({ map: t.skin, bumpMap: t.bump, bumpScale: 0.05, emissiveMap: t.glow, emissive: new THREE.Color(0xffffff), emissiveIntensity: 1.6, roughness: 0.46, metalness: 0.05 });
    // the lights pulse in slow waves from head to tail, and a cold sheen runs along the edges of the body
    skin.onBeforeCompile = sh => {
      sh.uniforms.uTime = time; sh.uniforms.uRim = rim;
      sh.fragmentShader = 'uniform float uTime; uniform vec3 uRim;\n' + sh.fragmentShader
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= 0.25 + 0.95 * pow(0.5 + 0.5 * sin(vUv.x * 9.0 - uTime * 2.2), 3.0);')
        .replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n totalEmissiveRadiance += uRim * pow(1.0 - saturate(dot(geometry.normal, geometry.viewDir)), 3.0);');
    };
    MAT = {
      time, skin,
      flesh: new THREE.MeshStandardMaterial({ color: 0x0a0103, roughness: 0.55, metalness: 0, emissive: new THREE.Color(0x1a0306), emissiveIntensity: 0.3 }),
      pouch: new THREE.MeshStandardMaterial({ map: t.pouch, roughness: 0.4, color: 0x6a6070, emissive: new THREE.Color(0x0a0104), emissiveIntensity: 0.0 }),
      pouchIn: new THREE.MeshStandardMaterial({ color: 0x0a0203, roughness: 0.6, emissive: new THREE.Color(0x160205), emissiveIntensity: 0.25, side: THREE.BackSide }),
      tooth: new THREE.MeshStandardMaterial({ color: 0x5a6268, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 }),
      bone: new THREE.MeshStandardMaterial({ map: t.skin, roughness: 0.4, color: 0x9098a8 }),
      eye: new THREE.MeshStandardMaterial({ color: 0x05070a, roughness: 0.04, metalness: 0.3 }),
      pupil: new THREE.MeshStandardMaterial({ color: 0xdffaff, emissive: new THREE.Color(0x9ff0ff), emissiveIntensity: 3.2 }),
      fin: new THREE.MeshStandardMaterial({ map: t.fin, emissiveMap: t.finGlow, emissive: new THREE.Color(0xffffff), emissiveIntensity: 1.3, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 0.5 }),
      lure: new THREE.MeshStandardMaterial({ color: 0xffd0dc, emissive: new THREE.Color(0xff4a78), emissiveIntensity: 3, roughness: 0.3 }),
      lureStalk: new THREE.MeshStandardMaterial({ color: 0x302838, roughness: 0.4, emissive: new THREE.Color(0x601830), emissiveIntensity: 0.4 }),
    };
    return MAT;
  }

  // ---------- geometry helpers ----------
  // a surface through rings of points (each ring has the same count). uvs: u along the rings, v along each ring
  function loft(rings, uScale, flip) {
    const n = rings.length, m = rings[0].length, pos = new Float32Array(n * m * 3), uv = new Float32Array(n * m * 2), idx = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = rings[i][j], k = i * m + j; pos[k * 3] = p.x; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = p.z; uv[k * 2] = i / (n - 1) * (uScale || 1); uv[k * 2 + 1] = p.v != null ? p.v : j / (m - 1); }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; if (flip) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }

  // ---------- the head (local: +z back toward the body, -z forward, +y up; the jaw hinge sits at z = 0.6) ----------
  const ZB = 5.0, ZF = -12.5;
  const hw = curve([[0, 3.3], [0.2, 4.4], [0.5, 4.3], [0.72, 3.5], [0.88, 2.4], [0.97, 1.1], [1, 0.25]]);
  const hh = curve([[0, 3.1], [0.2, 3.2], [0.5, 2.2], [0.75, 1.6], [0.9, 1.1], [1, 0.3]]);
  const hy = curve([[0, 0.4], [0.5, 0.25], [0.9, 0.05], [1, -0.1]]);
  const hp = curve([[0, 1.0], [0.3, 0.55], [0.8, 0.35], [1, 0.1]]); // how far the palate bulges down
  const zAt = u => ZB + (ZF - ZB) * u;
  function headParts(Mt) {
    const g = new THREE.Group(), NU = 30, NT = 18;
    const top = [], pal = [];
    for (let i = 0; i <= NU; i++) {
      const u = i / NU, w = hw(u), h = hh(u), y0 = hy(u), z = zAt(u), rt = [], rp = [];
      const brow = Math.exp(-Math.pow((u - 0.74) / 0.07, 2)) * 0.35, ridge = 0.25 * Math.sin(PI * Math.min(1, u * 1.2));
      for (let j = 0; j <= NT; j++) {
        const th = j / NT * PI, s = Math.sin(th), cth = Math.cos(th);
        const browAt = brow * Math.exp(-Math.pow((Math.abs(cth) - 0.55) / 0.2, 2));
        const p = V(w * cth, y0 + h * Math.pow(s, 0.75) + ridge * Math.exp(-Math.pow(cth / 0.18, 2)) + browAt, z); p.v = (0.25 - th / (2 * PI) + 1) % 1; rt.push(p);
        const q = V(-w * cth * 0.985, y0 - hp(u) * Math.pow(s, 0.9), z); rp.push(q);
      }
      top.push(rt); pal.push(rp);
    }
    // the skull's skin faces out and the palate faces down into the mouth (both were turned inside out,
    // which let you see into the head)
    const topM = new THREE.Mesh(loft(top, 1.6, false), Mt.skin); topM.castShadow = true; g.add(topM);
    const palM = new THREE.Mesh(loft(pal, 1, false), Mt.flesh); g.add(palM);
    // close the back of the skull where it meets the body, and the tip of the snout
    for (const [i, zc] of [[0, 1], [NU, -1]]) {
      const ring = top[i].concat(pal[i].slice().reverse()), c = V(0, hy(i / NU) + hh(i / NU) * 0.3, zAt(i / NU)), pos = [];
      for (let j = 0; j < ring.length; j++) { const a2 = ring[j], b2 = ring[(j + 1) % ring.length]; if (zc > 0) pos.push(c.x, c.y, c.z, a2.x, a2.y, a2.z, b2.x, b2.y, b2.z); else pos.push(c.x, c.y, c.z, b2.x, b2.y, b2.z, a2.x, a2.y, a2.z); }
      const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); cg.computeVertexNormals();
      const cap = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: 0x0b1020, roughness: 0.5, side: THREE.DoubleSide })); g.add(cap);
    }
    // a hood behind the skull where it meets the body
    // eyes, small and pale, close to the snout, with a short trail of light organs behind
    for (const s of [-1, 1]) {
      const u = 0.75, w = hw(u), y = hy(u) + hh(u) * 0.62, z = zAt(u);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 14), Mt.eye); eye.position.set(s * w * 0.78, y, z); g.add(eye);
      const pu = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 6), Mt.pupil); pu.position.set(s * (w * 0.78 + 0.28), y + 0.06, z - 0.12); g.add(pu);
            for (let k = 0; k < 4; k++) { const uu = 0.66 - k * 0.07, o = new THREE.Mesh(new THREE.SphereGeometry(0.09 - k * 0.012, 8, 6), Mt.pupil); o.position.set(s * hw(uu) * 0.86, hy(uu) + hh(uu) * 0.45, zAt(uu)); g.add(o); }
    }
    // upper teeth: needles along the rim, longest near the front
    const tg = new THREE.ConeGeometry(0.08, 1, 6); tg.translate(0, -0.5, 0);
    const upper = new THREE.InstancedMesh(tg, Mt.tooth, 52); upper.count = 0; const _u = upper, mm = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), r = Tex.rng(77); let n = 0;
    for (const s of [-1, 1]) for (let k = 0; k < 26; k++) {
      if (r() < 0.3) continue; const u = 0.2 + k / 25 * 0.76 + (r() - 0.5) * 0.02, L = 0.3 + Math.pow(u, 2) * 1.0 + r() * 0.5;
      e.set((r() - 0.5) * 0.3 - 0.25, 0, s * (0.15 + r() * 0.15)); q.setFromEuler(e);
      mm.compose(V(s * hw(u) * 0.93, hy(u) - 0.05, zAt(u)), q, V(1, L, 1)); upper.setMatrixAt(n++, mm); upper.count = n;
    }
    g.add(upper);
    return g;
  }
  // the lower jaw: two thin bony rods meeting at the chin, a pouch of stretchy skin between them
  const JZ0 = 1.2, JZ1 = -12.2;
  function jawParts(Mt) {
    const g = new THREE.Group();
    const jw = u => hw(Math.max(0, Math.min(1, (zAt(0) - (JZ0 + (JZ1 - JZ0) * u)) / (ZB - ZF)))) * 0.94;
    const pts = s => { const a = []; for (let i = 0; i <= 24; i++) { const u = i / 24; a.push(V(s * jw(u), -0.1 - Math.sin(u * PI) * 0.12, JZ0 + (JZ1 - JZ0) * u)); } return a; };
    for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3(pts(s)), tube = new THREE.TubeGeometry(c, 48, 0.3, 10, false); const m = new THREE.Mesh(tube, Mt.bone); m.castShadow = true; g.add(m); }
    const chin = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), Mt.bone); chin.position.set(0, -0.12, JZ1 + 0.05); chin.scale.set(1.3, 0.8, 1.1); g.add(chin);
    // lower teeth: pointing up
    const tg = new THREE.ConeGeometry(0.07, 1, 6); tg.translate(0, 0.5, 0);
    const lower = new THREE.InstancedMesh(tg, Mt.tooth, 44), mm = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), r = Tex.rng(79); let n = 0;
    for (const s of [-1, 1]) for (let k = 0; k < 22; k++) {
      if (r() < 0.35) continue; const u = 0.12 + k / 21 * 0.84, L = 0.35 + u * 0.8 + r() * 0.2; e.set((r() - 0.5) * 0.3 + 0.15, 0, -s * (0.1 + r() * 0.15)); q.setFromEuler(e);
      mm.compose(V(s * jw(u) * 0.97, 0.12, JZ0 + (JZ1 - JZ0) * u), q, V(1, L, 1)); lower.setMatrixAt(n++, mm); lower.count = n;
    }
    g.add(lower);
    // pouch (rebuilt as it opens)
    const NU = 22, NP = 16, rings = [];
    for (let i = 0; i <= NU; i++) { const a = []; for (let j = 0; j <= NP; j++) a.push(V(0, 0, 0)); rings.push(a); }
    const geo = loft(rings, 2, true); const posA = geo.attributes.position;
    const outer = new THREE.Mesh(geo, Mt.pouch), inner = new THREE.Mesh(geo, Mt.pouchIn); outer.castShadow = true; g.add(outer); g.add(inner);
    function shape(open, t) {
      for (let i = 0; i <= NU; i++) {
        const u = i / NU, z = JZ0 + 0.6 + (JZ1 + 0.4 - JZ0 - 0.6) * u, w = jw(u) * (1 + open * 0.35 * Math.sin(u * PI)), sag = Math.sin(Math.min(1, u * 1.15) * PI);
        const D = (0.9 + 0.6 * (1 - u)) * sag + open * (1.6 + 6.5 * Math.pow(Math.sin(Math.min(1, u * 1.05) * PI), 0.8)) + Math.sin(t * 1.7 + u * 6) * 0.12 * (0.3 + open);
        for (let j = 0; j <= NP; j++) {
          const ph = j / NP * PI, x = w * Math.cos(ph), y = -0.05 - D * Math.pow(Math.sin(ph), 0.55), k = (i * (NP + 1) + j) * 3;
          posA.array[k] = x; posA.array[k + 1] = y - (1 - Math.abs(Math.cos(ph))) * 0.0; posA.array[k + 2] = z + Math.sin(ph) * open * 0.6 * u;
        }
      }
      posA.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
    }
    shape(0, 0);
    return { g, shape };
  }

  // ---------- the whole animal ----------
  function make() {
    const Mt = materials();
    const N = 60, RAD = 24, segLen = 2.0, SUB = 3;
    const group = new THREE.Group();
    // body tube
    const rings = []; for (let i = 0; i < N; i++) { const a = []; for (let j = 0; j <= RAD; j++) { const p = V(0, 0, 0); p.v = j / RAD; a.push(p); } rings.push(a); }
    const bg = loft(rings, 7); const bpos = bg.attributes.position;
    const body = new THREE.Mesh(bg, Mt.skin); body.frustumCulled = false; body.castShadow = true; group.add(body);
    const radius = curve([[0, 2.6], [0.06, 3.4], [0.16, 3.4], [0.45, 2.2], [0.75, 1.05], [0.92, 0.45], [1, 0.2]]);
    // ribbon fins (strips that ripple)
    function strip(n) { const pos = new Float32Array(n * 2 * 3), uv = new Float32Array(n * 2 * 2), idx = []; for (let i = 0; i < n; i++) { uv[i * 4] = i / (n - 1) * 14; uv[i * 4 + 1] = 0; uv[i * 4 + 2] = i / (n - 1) * 14; uv[i * 4 + 3] = 1; if (i < n - 1) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); return g; }
    const D0 = 4, D1 = N - 3, V0 = 20, V1 = N - 2;
    const dg = strip(D1 - D0 + 1), vg = strip(V1 - V0 + 1);
    const dorsal = new THREE.Mesh(dg, Mt.fin), ventral = new THREE.Mesh(vg, Mt.fin); dorsal.frustumCulled = ventral.frustumCulled = false; dorsal.renderOrder = ventral.renderOrder = 3; group.add(dorsal); group.add(ventral);
    const dH = curve([[0, 0.4], [0.12, 2.6], [0.4, 2.2], [0.8, 1.4], [1, 0.3]]), vH = curve([[0, 0.2], [0.15, 1.6], [0.7, 1.2], [1, 0.3]]);
    // small fan fins behind the head
    const fanShape = new THREE.Shape(); fanShape.moveTo(0, -0.6); fanShape.quadraticCurveTo(2.2, -1.6, 3.2, -0.4); fanShape.quadraticCurveTo(3.4, 0.6, 2.4, 1.3); fanShape.quadraticCurveTo(1.0, 1.0, 0, 0.6); fanShape.lineTo(0, -0.6);
    const fanG = new THREE.ShapeGeometry(fanShape, 12); { const uv = fanG.attributes.uv, p = fanG.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, Math.atan2(p.getY(i), p.getX(i) + 0.2) * 2, Math.min(1, Math.hypot(p.getX(i), p.getY(i)) / 3.3)); }
    const fans = [-1, 1].map(s => { const m = new THREE.Mesh(fanG, Mt.fin); m.renderOrder = 3; group.add(m); return { m, s }; });
    // tail lure
    const lure = new THREE.Group(); group.add(lure);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), Mt.lure); bulb.scale.set(1, 1, 1.5); bulb.position.z = 1.6; lure.add(bulb);
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.2, 1.4, 8), Mt.lureStalk); stalk.rotation.x = PI / 2; stalk.position.z = 0.7; lure.add(stalk);
    for (let k = 0; k < 3; k++) { const a = k / 3 * PI * 2, f = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.05, 1.6, 5), Mt.lureStalk); f.position.set(Math.cos(a) * 0.35, Math.sin(a) * 0.35, 2.6); f.rotation.set(PI / 2 + Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); lure.add(f); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), Mt.lure); tip.position.y = -0.8; f.add(tip); }
    // head + jaw
    const head = new THREE.Group(); group.add(head);
    head.add(headParts(Mt));
    const jawPivot = new THREE.Group(); jawPivot.position.set(0, -0.15, 0.6); head.add(jawPivot);
    const jaw = jawParts(Mt); jaw.g.position.z = -0.6; jawPivot.add(jaw.g);
    const glow = new THREE.PointLight(0x7fe8ff, 0, 70, 2); glow.position.set(0, 4, -4); head.add(glow);
    const maw = new THREE.PointLight(0xa01828, 0, 16, 2); maw.position.set(0, -2.5, -6); head.add(maw);

    // path the body follows
    const trail = []; for (let i = 0; i < N * SUB; i++) trail.push(V(0, 300, i * segLen / SUB));
    const hUp = V(0, 1, 0), X = V(), Y = V(), Z = V(), tmp = V(), tan = V(), side = V(), nrm = V(), basis = new THREE.Matrix4(), WUP = V(0, 1, 0);
    const sides = [], nrms = [], tans = []; for (let i = 0; i < N; i++) { sides.push(V(1, 0, 0)); nrms.push(V(0, 1, 0)); tans.push(V(0, 0, 1)); }
    let t = 0, openS = 0;
    function update(hp, dir, open, dt) {
      t += dt; openS += (open - openS) * Math.min(1, dt * 6);
      trail[0].copy(hp);
      for (let i = 1; i < trail.length; i++) { tmp.subVectors(trail[i], trail[i - 1]); const d = tmp.length(), want = segLen / SUB; if (d > want) trail[i].copy(trail[i - 1]).addScaledVector(tmp, want / d); }
      // head frame: Z points back, the up vector is carried along and eased back toward the sky
      Z.copy(dir).negate(); if (Z.lengthSq() < 1e-6) Z.set(0, 0, 1); Z.normalize();
      tmp.copy(WUP).addScaledVector(Z, -WUP.dot(Z)); if (tmp.lengthSq() > 1e-4) hUp.lerp(tmp.normalize(), Math.min(1, dt * 1.5));
      hUp.addScaledVector(Z, -hUp.dot(Z)).normalize();
      X.crossVectors(hUp, Z).normalize(); Y.crossVectors(Z, X);
      basis.makeBasis(X, Y, Z); head.quaternion.setFromRotationMatrix(basis); head.position.copy(hp);
      // a slow nod while it swims
      head.position.addScaledVector(Y, Math.sin(t * 1.3) * 0.15);
      jawPivot.rotation.x = -openS * 0.62;
      jaw.shape(openS, t);
      Mt.pouch.emissiveIntensity = openS * 0.6; maw.intensity = openS * 1.1;
      Mt.time.value = t;
      // body frames, carried down the body so it never twists
      let pS = X, pN = Y;
      for (let i = 0; i < N; i++) {
        const a = trail[Math.min(trail.length - 1, i * SUB)], b = trail[Math.min(trail.length - 1, i * SUB + 1)];
        tan.subVectors(b, a); if (tan.lengthSq() < 1e-8) tan.copy(i ? tans[i - 1] : Z); tan.normalize();
        if (i === 0) tan.copy(Z);
        side.copy(pS).addScaledVector(tan, -pS.dot(tan)); if (side.lengthSq() < 1e-6) side.copy(X); side.normalize(); nrm.crossVectors(tan, side);
        sides[i].copy(side); nrms[i].copy(nrm); tans[i].copy(tan); pS = sides[i]; pN = nrms[i];
      }
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1), p = trail[Math.min(trail.length - 1, i * SUB)], s = sides[i], n = nrms[i];
        const r = radius(u) * (1 + 0.035 * Math.sin(t * 2.4 - i * 0.4)), sway = Math.sin(t * 2.2 - i * 0.28) * (0.1 + 2.4 * Math.pow(u, 1.4));
        const keel = 0.25 * r;
        for (let j = 0; j <= RAD; j++) {
          const a = j / RAD * PI * 2, ca = Math.cos(a), sa = Math.sin(a), k = (i * (RAD + 1) + j) * 3;
          const x = sa * r * 0.9 + sway, y = ca * r * (ca > 0 ? 1.05 : 0.92) + Math.pow(Math.max(0, ca), 12) * keel;
          bpos.array[k] = p.x + s.x * x + n.x * y; bpos.array[k + 1] = p.y + s.y * x + n.y * y; bpos.array[k + 2] = p.z + s.z * x + n.z * y;
        }
      }
      bpos.needsUpdate = true; bg.computeVertexNormals(); bg.computeBoundingSphere();
      // fins
      const fin = (geo, i0, i1, H, down) => {
        const a = geo.attributes.position.array;
        for (let i = i0; i <= i1; i++) {
          const u = i / (N - 1), f = (i - i0) / (i1 - i0), p = trail[Math.min(trail.length - 1, i * SUB)], s = sides[i], n = nrms[i], tn = tans[i];
          const r = radius(u), sway = Math.sin(t * 2.2 - i * 0.28) * (0.1 + 2.4 * Math.pow(u, 1.4)), h = H(f) * (u < 0.2 ? 1 : 1);
          const sg = down ? -1 : 1, ripple = Math.sin(t * 3.4 - i * 0.55) * 0.35 * h, k = (i - i0) * 6;
          const bx = p.x + s.x * sway + n.x * sg * r * (down ? 0.86 : 1.02), by = p.y + s.y * sway + n.y * sg * r * (down ? 0.86 : 1.02), bz = p.z + s.z * sway + n.z * sg * r * (down ? 0.86 : 1.02);
          a[k] = bx; a[k + 1] = by; a[k + 2] = bz;
          a[k + 3] = bx + n.x * sg * h + tn.x * h * 0.35 + s.x * ripple; a[k + 4] = by + n.y * sg * h + tn.y * h * 0.35 + s.y * ripple; a[k + 5] = bz + n.z * sg * h + tn.z * h * 0.35 + s.z * ripple;
        }
        geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
      };
      fin(dg, D0, D1, dH, false); fin(vg, V0, V1, vH, true);
      for (const F of fans) {
        const i = 3, p = trail[i * SUB], s = sides[i], n = nrms[i], tn = tans[i], r = radius(i / (N - 1));
        F.m.position.copy(p).addScaledVector(s, F.s * r * 0.85).addScaledVector(n, -r * 0.3);
        tmp.copy(s).multiplyScalar(F.s); basis.makeBasis(tmp, n, tn); F.m.quaternion.setFromRotationMatrix(basis);
        F.m.rotateY(F.s * (-0.5 + Math.sin(t * 3 + F.s) * 0.35)); F.m.rotateX(-PI / 2);
        F.m.scale.set(F.s, 1, 1);
      }
      const last = N - 1; lure.position.copy(trail[Math.min(trail.length - 1, last * SUB)]).addScaledVector(sides[last], Math.sin(t * 2.2 - last * 0.28) * 2.5);
      basis.makeBasis(sides[last], nrms[last], tans[last]); lure.quaternion.setFromRotationMatrix(basis);
      Mt.lure.emissiveIntensity = 2 + 2.2 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.6), 2);
    }
    return { group, head, update, glow, mouth: (hp, hd, out) => out.copy(hp).addScaledVector(hd, 6), teleport(p) { for (const q of trail) q.copy(p); } };
  }
  return { make, mats: () => MAT };
})();
