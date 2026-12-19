// The detailed zone round Riebeck and his ship (owner only, used by js/riebeck.js).
// Inside a circle round them the ground, the grass and his log are drawn in much finer detail than the rest of the world:
// painted soil and grass with real bumps, thousands of separate grass blades that sway in the wind, a log with deep bark and growth rings.
// At the edge of the circle it all thins out and fades back into the normal world.
const RbZone = window.RbZone = {
  // ---------- noise (tileable: p is the repeat period in cells) ----------
  h2(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; },
  vn(x, y, p, s) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const w = (a, b) => this.h2(((a % p) + p) % p, ((b % p) + p) % p, s);
    const a = w(xi, yi), b = w(xi + 1, yi), c = w(xi, yi + 1), d = w(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  },
  fbm(x, y, p, s, oct = 5) { let t = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < oct; i++) { t += a * this.vn(x * f, y * f, p * f, s + i * 17); n += a; a *= 0.5; f *= 2; } return t / n; },
  mix(a, b, t) { return a + (b - a) * t; },
  clamp(v, a = 0, b = 1) { return v < a ? a : v > b ? b : v; },
  // ---------- pictures ----------
  // makes a colour picture and a bump (normal) picture from a painter that gives [r, g, b, height] for each pixel
  paint(W, H, f, bump) {
    const T = THREE, col = new Uint8Array(W * H * 4), ht = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = y * W + x, c = f(x / W, y / H); col[o * 4] = c[0]; col[o * 4 + 1] = c[1]; col[o * 4 + 2] = c[2]; col[o * 4 + 3] = 255; ht[o] = c[3]; }
    const nor = new Uint8Array(W * H * 4), at = (x, y) => ht[((y + H) % H) * W + ((x + W) % W)];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * bump, dy = (at(x, y + 1) - at(x, y - 1)) * bump, l = Math.hypot(dx, dy, 1), o = (y * W + x) * 4;
      nor[o] = (-dx / l * 0.5 + 0.5) * 255; nor[o + 1] = (dy / l * 0.5 + 0.5) * 255; nor[o + 2] = (1 / l * 0.5 + 0.5) * 255; nor[o + 3] = 255;
    }
    const mk = (d, srgb) => { const t = new T.DataTexture(d, W, H, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.flipY = false; if (srgb) t.encoding = T.sRGBEncoding; t.needsUpdate = true; return t; };
    return { map: mk(col, true), normalMap: mk(nor, false) };
  },
  // grass and soil seen from close up: three greens in drifts, clover leaves, thin dry blades, bits of bare soil
  groundPics(S) {
    const P = 8, rnd = (i, s) => this.h2(i, s, 91);
    // the little things drawn over the base: clover leaves and dry blades, put down once
    const clover = [], blades = [];
    for (let i = 0; i < 140; i++) clover.push([rnd(i, 1), rnd(i, 2), 0.006 + rnd(i, 3) * 0.006, rnd(i, 4) * 6.283]);
    for (let i = 0; i < 900; i++) blades.push([rnd(i, 5), rnd(i, 6), 0.012 + rnd(i, 7) * 0.02, rnd(i, 8) * 6.283, rnd(i, 9)]);
    const grid = new Map(), key = (x, y) => (Math.floor(x * 24) & 23) + ',' + (Math.floor(y * 24) & 23);
    const put = (list, kind) => list.forEach((b, i) => { for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) { const k = ((Math.floor(b[0] * 24) + ox + 24) % 24) + ',' + ((Math.floor(b[1] * 24) + oy + 24) % 24); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([kind, b]); } });
    put(clover, 'c'); put(blades, 'b');
    const wrapD = (a, b) => { let d = a - b; d -= Math.round(d); return d; };
    return this.paint(S, S, (u, v) => {
      const big = this.fbm(u * P, v * P, P, 3, 4), mid = this.fbm(u * P * 4, v * P * 4, P * 4, 7, 3), fine = this.vn(u * 180, v * 180, 180, 11);
      let r = this.mix(66, 100, big), g = this.mix(132, 172, big), b = this.mix(38, 56, big), h = 0.5 + (fine - 0.5) * 0.4 + (mid - 0.5) * 0.3;
      // patches of yellower, sun-dried grass
      const dry = this.clamp((mid - 0.62) * 4); r = this.mix(r, 140, dry * 0.55); g = this.mix(g, 150, dry * 0.4); b = this.mix(b, 60, dry * 0.4);
      // bare soil where the grass is thin
      const soil = this.clamp((0.33 - big) * 6) * this.clamp((0.45 - mid) * 4); r = this.mix(r, 96, soil); g = this.mix(g, 74, soil); b = this.mix(b, 48, soil); h -= soil * 0.25;
      // tiny shading from the fine noise, like the gaps between blades
      const sh = 0.82 + fine * 0.3; r *= sh; g *= sh; b *= sh;
      for (const [kind, it] of grid.get(key(u, v)) || []) {
        const dx = wrapD(u, it[0]), dy = wrapD(v, it[1]);
        if (kind === 'c') { // a clover: three round leaves
          for (let k = 0; k < 3; k++) { const a = it[3] + k * 2.094, cx = Math.cos(a) * it[2] * 0.9, cy = Math.sin(a) * it[2] * 0.9, d = Math.hypot(dx - cx, dy - cy) / it[2];
            if (d < 1) { const e = 1 - d; r = this.mix(r, 52, 0.85); g = this.mix(g, 122 + e * 40, 0.85); b = this.mix(b, 40, 0.85); h += e * 0.25; } }
        } else { // a thin blade lying across the others
          const c = Math.cos(it[3]), s = Math.sin(it[3]), al = dx * c + dy * s, ac = -dx * s + dy * c;
          if (Math.abs(al) < it[2] && Math.abs(ac) < 0.0016 * (1 - Math.abs(al) / it[2])) { const lt = it[4] > 0.7 ? [160, 168, 90] : [70 + it[4] * 40, 140 + it[4] * 40, 50]; r = this.mix(r, lt[0], 0.8); g = this.mix(g, lt[1], 0.8); b = this.mix(b, lt[2], 0.8); h += 0.3; }
        }
      }
      return [r, g, b, h];
    }, 3.2);
  },
  // bark: deep furrows running along the log, rough plates between them, a few patches of moss
  barkPics(W, H) {
    return this.paint(W, H, (u, v) => {
      const warp = this.fbm(u * 6, v * 2, 6, 21, 3) * 0.08, ridge = this.fbm((u + warp) * 18, v * 3, 18, 23, 4);
      const fur = Math.pow(this.clamp(1 - Math.abs(ridge - 0.5) * 3.2), 1.6), plate = this.fbm(u * 40, v * 14, 40, 29, 3);
      let h = 1 - fur * 0.9 + (plate - 0.5) * 0.25;
      let r = this.mix(46, 112, h * 0.9), g = this.mix(34, 88, h * 0.9), b = this.mix(26, 66, h * 0.9);
      const grey = this.clamp((plate - 0.6) * 3) * h; r = this.mix(r, 128, grey * 0.4); g = this.mix(g, 118, grey * 0.4); b = this.mix(b, 104, grey * 0.4);
      const moss = this.clamp((this.fbm(u * 5, v * 2.5, 5, 31, 4) - 0.6) * 5) * (0.5 + h * 0.5); r = this.mix(r, 70, moss * 0.85); g = this.mix(g, 104, moss * 0.85); b = this.mix(b, 38, moss * 0.85); h += moss * 0.15;
      return [r, g, b, h];
    }, 6);
  },
  // the cut ends: growth rings, a dark heart, cracks from the middle, bark round the rim
  ringPics(S) {
    const cracks = [0.4, 2.3, 4.1].map((a, i) => [a + this.h2(i, 1, 41) * 0.5, 0.55 + this.h2(i, 2, 41) * 0.35]);
    return this.paint(S, S, (u, v) => {
      const x = u - 0.5, y = v - 0.5, d = Math.hypot(x, y) * 2, a = Math.atan2(y, x);
      if (d > 0.985) return [60, 45, 32, 0.3];
      if (d > 0.9) { const n = this.fbm(a * 6, d * 30, 1000, 43, 3); return [this.mix(54, 96, n), this.mix(40, 74, n), this.mix(30, 54, n), 0.4 + n * 0.4]; }
      const wob = (this.fbm(Math.cos(a) * 2 + 5, Math.sin(a) * 2 + 5, 1000, 47, 3) - 0.5) * 0.06, rr = d + wob, ring = rr * 26, fr = ring - Math.floor(ring);
      const late = Math.pow(this.clamp((fr - 0.72) / 0.28), 1.5), grain = this.vn(u * 260, v * 260, 1000, 53);
      let r = this.mix(196, 150, late) * (0.93 + grain * 0.1), g = this.mix(160, 112, late) * (0.93 + grain * 0.1), b = this.mix(112, 72, late) * (0.93 + grain * 0.1), h = 0.6 - late * 0.25;
      const heart = this.clamp((0.42 - d) * 3); r = this.mix(r, 150, heart * 0.6); g = this.mix(g, 104, heart * 0.6); b = this.mix(b, 64, heart * 0.6);
      r *= this.mix(0.82, 1, d); g *= this.mix(0.82, 1, d); b *= this.mix(0.82, 1, d); // weathered grey-brown towards the middle
      for (const [ca, len] of cracks) { let da = a - ca; da = Math.atan2(Math.sin(da), Math.cos(da)); const wdt = 0.025 * (1 - d / len); if (d < len && Math.abs(da * d) < wdt) { r *= 0.35; g *= 0.33; b *= 0.32; h = 0.05; } }
      return [r, g, b, h];
    }, 4);
  },
  // ---------- the zone ----------
  // the faded edge: past 72% of the radius, more and more of the ground is left out (a steady world-space pattern, so it doesn't flicker)
  edge(mat, cx, cz, R) {
    const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = sh => {
      if (prev) prev(sh);
      sh.uniforms.uZone = { value: new THREE.Vector3(cx, cz, R) };
      sh.vertexShader = 'varying vec3 vZW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvZW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'uniform vec3 uZone;varying vec3 vZW;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n  { float zd = length(vZW.xz - uZone.xy) / uZone.z; vec2 c = floor(vZW.xz * 14.0); float n = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); if (zd > 1.0 || (zd > 0.72 && (zd - 0.72) / 0.28 > n)) discard; }');
    };
  },
  build(T3, ground, cx, cz, R, prep) {
    const T = THREE, g = new T.Group(), q = window.Device && Device.type === 'computer' ? 1 : 0.6;
    // the ground: a fine mesh that follows the land, a little above it
    const gp = this.groundPics(512), N = 90, geo = new T.PlaneGeometry(R * 2, R * 2, N, N); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) + cx, z = pos.getZ(i) + cz; pos.setXYZ(i, x, ground(x, z) + 0.06, z); uv.setXY(i, x / 3.5, z / 3.5); }
    geo.computeVertexNormals();
    const gm = new T.MeshStandardMaterial({ map: gp.map, normalMap: gp.normalMap, normalScale: new T.Vector2(1.2, 1.2), roughness: 0.92 });
    const gmesh = new T.Mesh(geo, gm); prep(gmesh, false); gmesh.castShadow = false; gmesh.receiveShadow = true; this.edge(gm, cx, cz, R); g.add(gmesh);
    // the grass: separate bent blades, dark at the root and light at the tip, thinning out towards the edge
    const bg = new T.BufferGeometry(), bw = 0.022, bp = [-bw, 0, 0, bw, 0, 0, -bw * 0.75, 0.5, 0.03, bw * 0.75, 0.5, 0.03, 0, 1, 0.11], bc = [0.62, 0.62, 0.85, 0.85, 1.08];
    bg.setAttribute('position', new T.Float32BufferAttribute(bp, 3)); bg.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
    bg.setAttribute('color', new T.Float32BufferAttribute(bc.flatMap(c => [c, c, c]), 3)); bg.computeVertexNormals();
    const bn = bg.attributes.normal; for (let i = 0; i < bn.count; i++) bn.setXYZ(i, 0, 0.6, 0.8); // softer light on the thin blades
    const bm = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: T.DoubleSide });
    const count = Math.round(42000 * q), blades = new T.InstancedMesh(bg, bm, count), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), Sv = new T.Vector3(), C = new T.Color();
    let n = 0;
    for (let i = 0; n < count && i < count * 3; i++) {
      const a = this.h2(i, 1, 61) * 6.283, rr = Math.sqrt(this.h2(i, 2, 61)) * R, x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr, t = rr / R;
      if (t > 0.72 && this.h2(i, 3, 61) < (t - 0.72) / 0.28) continue;
      const dense = this.fbm(x * 0.15 + 50, z * 0.15 + 50, 1000, 67, 3), hgt = (0.1 + this.h2(i, 4, 61) * 0.2) * (0.6 + dense * 0.8);
      E.set((this.h2(i, 5, 61) - 0.5) * 0.5, this.h2(i, 6, 61) * 6.283, (this.h2(i, 7, 61) - 0.5) * 0.5); Q.setFromEuler(E);
      V.set(x, ground(x, z) + 0.05, z); Sv.set(0.8 + this.h2(i, 8, 61) * 0.5, hgt, 1); M.compose(V, Q, Sv); blades.setMatrixAt(n, M);
      const k = this.h2(i, 9, 61); C.setRGB(this.mix(0.26, 0.42, k), this.mix(0.5, 0.64, k), this.mix(0.14, 0.2, k)); if (this.h2(i, 10, 61) > 0.94) C.setRGB(0.6, 0.6, 0.32); blades.setColorAt(n, C); n++;
    }
    blades.count = n; blades.receiveShadow = true; prep(blades, false); blades.frustumCulled = false; blades.castShadow = false;
    // a light wind: the tips sway, each blade a little out of step with its neighbours
    const wind = { value: 0 }, prevB = bm.onBeforeCompile;
    bm.onBeforeCompile = sh => { prevB(sh); sh.uniforms.uWind = wind; sh.vertexShader = 'uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec3 ip = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]); float s = sin(uWind * 1.6 + ip.x * 0.7 + ip.z * 0.5) + 0.4 * sin(uWind * 3.7 + ip.x * 2.1); transformed.x += s * 0.07 * position.y * position.y; transformed.z += s * 0.04 * position.y * position.y; }'); };
    g.add(blades);
    return { group: g, wind };
  },
  // his log, in detail: a slightly uneven trunk with deep bark and two sawn ends with growth rings
  log(prep) {
    const T = THREE, bark = this.barkPics(256, 512), ring = this.ringPics(256);
    const geo = new T.CylinderGeometry(0.28, 0.3, 1.7, 40, 14, false), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < 0.2) continue; // only the bark side gets lumps
      const a = Math.atan2(z, x), k = 1 + (this.fbm(a * 1.3 + 3, y * 2 + 3, 1000, 71, 3) - 0.5) * 0.12; p.setXYZ(i, x * k, y + 0 * a, z * k); }
    geo.computeVertexNormals();
    const bm = new T.MeshStandardMaterial({ map: bark.map, normalMap: bark.normalMap, normalScale: new T.Vector2(1.6, 1.6), roughness: 0.95 });
    bark.map.repeat.set(2, 1); bark.normalMap.repeat.set(2, 1);
    const cm = new T.MeshStandardMaterial({ map: ring.map, normalMap: ring.normalMap, normalScale: new T.Vector2(0.8, 0.8), roughness: 0.85 });
    const m = new T.Mesh(geo, [bm, cm, cm]); m.castShadow = m.receiveShadow = true; prep(m, false); return m;
  },
};
