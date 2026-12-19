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
  // lin: for the detailed world's own shader (js/detail-world.js): colours as painted, and the height kept in the alpha
  paint(W, H, f, bump, lin) {
    const T = THREE, col = new Uint8Array(W * H * 4), ht = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = y * W + x, c = f(x / W, y / H); col[o * 4] = c[0]; col[o * 4 + 1] = c[1]; col[o * 4 + 2] = c[2]; col[o * 4 + 3] = lin ? Math.max(0, Math.min(255, c[3] * 255)) : 255; ht[o] = c[3]; }
    const nor = new Uint8Array(W * H * 4), at = (x, y) => ht[((y + H) % H) * W + ((x + W) % W)];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * bump, dy = (at(x, y + 1) - at(x, y - 1)) * bump, l = Math.hypot(dx, dy, 1), o = (y * W + x) * 4;
      nor[o] = (-dx / l * 0.5 + 0.5) * 255; nor[o + 1] = (dy / l * 0.5 + 0.5) * 255; nor[o + 2] = (1 / l * 0.5 + 0.5) * 255; nor[o + 3] = 255;
    }
    const mk = (d, srgb) => { const t = new T.DataTexture(d, W, H, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.flipY = false; if (srgb && !lin) t.encoding = T.sRGBEncoding; t.needsUpdate = true; return t; };
    return { map: mk(col, true), normalMap: mk(nor, false) };
  },
  // grass and soil seen from close up: three greens in drifts, clover leaves, thin dry blades, bits of bare soil
  groundPics(S, lin) {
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
    }, 3.2, lin);
  },
  // bark: deep furrows running along the log, rough plates between them, a few patches of moss
  barkPics(W, H, lin) {
    return this.paint(W, H, (u, v) => {
      const warp = this.fbm(u * 6, v * 2, 6, 21, 3) * 0.08, ridge = this.fbm((u + warp) * 18, v * 3, 18, 23, 4);
      const fur = Math.pow(this.clamp(1 - Math.abs(ridge - 0.5) * 3.2), 1.6), plate = this.fbm(u * 40, v * 14, 40, 29, 3);
      let h = 1 - fur * 0.9 + (plate - 0.5) * 0.25;
      let r = this.mix(46, 112, h * 0.9), g = this.mix(34, 88, h * 0.9), b = this.mix(26, 66, h * 0.9);
      const grey = this.clamp((plate - 0.6) * 3) * h; r = this.mix(r, 128, grey * 0.4); g = this.mix(g, 118, grey * 0.4); b = this.mix(b, 104, grey * 0.4);
      const moss = this.clamp((this.fbm(u * 5, v * 2.5, 5, 31, 4) - 0.6) * 5) * (0.5 + h * 0.5); r = this.mix(r, 70, moss * 0.85); g = this.mix(g, 104, moss * 0.85); b = this.mix(b, 38, moss * 0.85); h += moss * 0.15;
      return [r, g, b, h];
    }, 6, lin);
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
    // the trees: the same spots where the world would have put its own (it leaves them out of this circle), now in detail
    const TN = T3.N, CELL = 4, spots = [];
    for (let gz = Math.floor((cz - R) / CELL); gz <= Math.ceil((cz + R) / CELL); gz++) for (let gx = Math.floor((cx - R) / CELL); gx <= Math.ceil((cx + R) / CELL); gx++) {
      const r = TN.hash(gx, gz, 501), x = gx * CELL + 0.6 + TN.hash(gx, gz, 502) * (CELL - 1.2), z = gz * CELL + 0.6 + TN.hash(gx, gz, 503) * (CELL - 1.2);
      if (Math.hypot(x - cx, z - cz) >= R || r >= 0.024 || T3.info(gx * CELL, gz * CELL).b !== 2) continue;
      spots.push({ kind: r < 0.018 ? 'leafy' : 'blossom', x, z, y: ground(x, z), s: (0.8 + TN.hash(gx, gz, 504) * 0.6) * (r < 0.018 ? 1.25 : 1.1), seed: TN.hash(gx, gz, 506) });
    }
    const leafW = { value: 0 };
    for (const sp of spots) g.add(this.tree(sp, prep, leafW));
    return { group: g, wind, leafW, spots };
  },
  // a single leaf (or a five-petal blossom) on a clear background, for the leaf cards
  leafPic(kind) {
    const T = THREE, S = 128, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
    if (kind === 'blossom') {
      for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283 - 1.57; x.save(); x.translate(64, 64); x.rotate(a); const gr = x.createRadialGradient(0, 30, 2, 0, 30, 30); gr.addColorStop(0, '#fff6fa'); gr.addColorStop(1, '#f6c2d8'); x.fillStyle = gr;
        x.beginPath(); x.moveTo(0, 6); x.bezierCurveTo(-26, 20, -20, 56, -4, 58); x.lineTo(0, 52); x.lineTo(4, 58); x.bezierCurveTo(20, 56, 26, 20, 0, 6); x.fill(); x.strokeStyle = 'rgba(200,110,150,0.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, 10); x.lineTo(0, 46); x.stroke(); x.restore(); }
      x.fillStyle = '#d8a038'; for (let k = 0; k < 9; k++) { const a = k * 0.7; x.beginPath(); x.arc(64 + Math.cos(a) * 7, 64 + Math.sin(a) * 7, 2.2, 0, 7); x.fill(); } x.fillStyle = '#b07a30'; x.beginPath(); x.arc(64, 64, 4, 0, 7); x.fill();
    } else {
      x.translate(64, 120); const gr = x.createLinearGradient(-30, 0, 30, -110); gr.addColorStop(0, '#5f9a3c'); gr.addColorStop(1, '#a6cf62'); x.fillStyle = gr;
      x.beginPath(); x.moveTo(0, -6); x.bezierCurveTo(-44, -40, -34, -96, 0, -116); x.bezierCurveTo(34, -96, 44, -40, 0, -6); x.fill();
      x.strokeStyle = 'rgba(40,70,20,0.55)'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -112); x.stroke(); x.lineWidth = 1.1;
      for (let k = 1; k < 7; k++) { const yy = -14 - k * 14; for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(0, yy); x.quadraticCurveTo(sd * 12, yy - 6, sd * (26 - k * 2.4), yy - 16); x.stroke(); } }
      x.strokeStyle = '#4a3a22'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 6); x.lineTo(0, -6); x.stroke();
    }
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
  },
  // a tree grown from its seed: a trunk that flares into roots, branches that split three times, twigs, and a few thousand leaves
  tree(sp, prep, leafW) {
    const T = THREE, rand = (() => { let a = Math.floor(sp.seed * 1e9) | 1; return () => { a ^= a << 13; a ^= a >>> 17; a ^= a << 5; return ((a >>> 0) % 100000) / 100000; }; })();
    const S = sp.s, bl = sp.kind === 'blossom', P = [], Nn = [], U = [], I = [], ends = [];
    // a bent, tapering tube along three points
    const tube = (a, m, b, r0, r1, vOff) => {
      const RS = 9, LS = 6, base = P.length / 3, A = new T.Vector3(...a), M = new T.Vector3(...m), B = new T.Vector3(...b), cur = new T.QuadraticBezierCurve3(A, M, B);
      let prevN = null;
      for (let i = 0; i <= LS; i++) {
        const t = i / LS, p = cur.getPoint(t), tg = cur.getTangent(t).normalize();
        let n = prevN ? prevN.clone().sub(tg.clone().multiplyScalar(prevN.dot(tg))).normalize() : new T.Vector3(1, 0, 0).cross(tg).lengthSq() > 0.01 ? new T.Vector3(1, 0, 0).cross(tg).normalize() : new T.Vector3(0, 0, 1).cross(tg).normalize();
        prevN = n; const bn = tg.clone().cross(n); let r = r0 + (r1 - r0) * t; if (vOff === 0 && t < 0.18) r *= 1 + (0.18 - t) * 4.5; // roots flare out at the foot
        for (let j = 0; j <= RS; j++) { const ang = j / RS * 6.283, lump = 1 + 0.08 * Math.sin(ang * 3 + t * 7 + sp.seed * 20), d = n.clone().multiplyScalar(Math.cos(ang)).add(bn.clone().multiplyScalar(Math.sin(ang)));
          P.push(p.x + d.x * r * lump, p.y + d.y * r * lump, p.z + d.z * r * lump); Nn.push(d.x, d.y, d.z); U.push(j / RS * Math.max(1, Math.round(r * 14)) * 0.5, vOff + t * A.distanceTo(B) / 1.6); }
      }
      for (let i = 0; i < LS; i++) for (let j = 0; j < RS; j++) { const k = base + i * (RS + 1) + j, k2 = k + RS + 1; I.push(k, k2, k + 1, k + 1, k2, k2 + 1); }
    };
    const grow = (from, dir, len, rad, depth) => {
      const to = from.clone().add(dir.clone().multiplyScalar(len)), mid = from.clone().lerp(to, 0.5).add(new T.Vector3(rand() - 0.5, rand() * 0.4, rand() - 0.5).multiplyScalar(len * 0.18));
      tube(from.toArray(), mid.toArray(), to.toArray(), rad, rad * 0.68, depth === 0 ? 0 : rand());
      if (depth >= 3) { ends.push([to, rad]); return; }
      const kids = depth === 0 ? 4 : 2 + (rand() < 0.5 ? 1 : 0);
      for (let k = 0; k < kids; k++) {
        const around = k / kids * 6.283 + rand() * 0.9, tilt = depth === 0 ? 0.75 + rand() * 0.35 : 0.45 + rand() * 0.5;
        const side = new T.Vector3(Math.cos(around), 0, Math.sin(around)), nd = dir.clone().multiplyScalar(Math.cos(tilt)).add(side.multiplyScalar(Math.sin(tilt))).add(new T.Vector3(0, 0.25, 0)).normalize();
        const at = depth === 0 ? from.clone().lerp(to, 0.82 + k * 0.05) : to;
        grow(at, nd, len * (depth === 0 ? 0.62 : 0.72) * (0.85 + rand() * 0.3), rad * 0.62, depth + 1);
      }
    };
    const trunkH = (bl ? 2.3 : 2.9) * S;
    grow(new T.Vector3(sp.x, sp.y - 0.3, sp.z), new T.Vector3((rand() - 0.5) * 0.12, 1, (rand() - 0.5) * 0.12).normalize(), trunkH, (bl ? 0.2 : 0.26) * S, 0);
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); geo.setIndex(I);
    if (!this.barkT) this.barkT = this.barkPics(256, 512);
    const wood = new T.Mesh(geo, new T.MeshStandardMaterial({ map: this.barkT.map, normalMap: this.barkT.normalMap, normalScale: new T.Vector2(1.4, 1.4), roughness: 0.95, color: bl ? 0xb89a92 : 0xffffff }));
    wood.castShadow = wood.receiveShadow = true; prep(wood, false);
    // the leaves: little cards gathered round every twig end, a dense crown
    const tex = bl ? (this.blossomT || (this.blossomT = this.leafPic('blossom'))) : (this.leafT || (this.leafT = this.leafPic('leaf')));
    const card = new T.PlaneGeometry(1, 1); card.translate(0, 0.5, 0);
    const lm = new T.MeshStandardMaterial({ map: tex, alphaTest: 0.45, side: T.DoubleSide, roughness: 0.8 });
    const per = Math.round((bl ? 150 : 210) * (window.Device && Device.type === 'computer' ? 1 : 0.65)), n = ends.length * per, leaves = new T.InstancedMesh(card, lm, n);
    const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), Sc = new T.Vector3(), C = new T.Color(); let i = 0;
    for (const [e] of ends) for (let k = 0; k < per; k++) {
      const u = rand() * 6.283, v = Math.acos(2 * rand() - 1), rr = Math.cbrt(rand()) * (bl ? 1.05 : 1.35) * S;
      V.set(e.x + Math.sin(v) * Math.cos(u) * rr, e.y + Math.cos(v) * rr * 0.7 + 0.15 * S, e.z + Math.sin(v) * Math.sin(u) * rr);
      E.set(rand() * 6.283, rand() * 6.283, rand() * 6.283); Q.setFromEuler(E); const sz = (bl ? 0.24 : 0.34) * (0.75 + rand() * 0.5); Sc.set(sz * (bl ? 1 : 0.75), sz, sz); M.compose(V, Q, Sc); leaves.setMatrixAt(i, M);
      const k2 = rand(); if (bl) C.setRGB(1, this.mix(0.85, 1, k2), this.mix(0.9, 1, k2)); else C.setRGB(this.mix(0.8, 1.1, k2), this.mix(0.85, 1.05, k2), this.mix(0.75, 0.95, k2)); if (!bl && rand() < 0.04) C.setRGB(1.25, 1.05, 0.55); leaves.setColorAt(i, C); i++;
    }
    leaves.castShadow = true; leaves.receiveShadow = true; prep(leaves, false); leaves.frustumCulled = false;
    // leaves flutter a little in the wind
    const prevL = lm.onBeforeCompile;
    lm.onBeforeCompile = sh => { prevL(sh); sh.uniforms.uLeafW = leafW; sh.vertexShader = 'uniform float uLeafW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float ph = instanceMatrix[3][0] * 1.3 + instanceMatrix[3][1] * 0.9 + instanceMatrix[3][2] * 1.7; transformed.x += sin(uLeafW * 2.3 + ph) * 0.06 * position.y; transformed.z += cos(uLeafW * 1.9 + ph) * 0.05 * position.y; }'); };
    const g = new T.Group(); g.add(wood, leaves);
    // fallen blossom petals under the cherry
    if (bl) { const pc = 160, pet = new T.InstancedMesh(new T.CircleGeometry(0.035, 5).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0xffd6e6, roughness: 0.9 }), pc);
      for (let k = 0; k < pc; k++) { const a = rand() * 6.283, d = Math.sqrt(rand()) * 2.6 * S, px = sp.x + Math.cos(a) * d, pz = sp.z + Math.sin(a) * d; E.set(0, rand() * 6.283, 0); Q.setFromEuler(E); V.set(px, sp.y + 0.09 + rand() * 0.02, pz); Sc.set(1, 1, 1); M.compose(V, Q, Sc); pet.setMatrixAt(k, M); }
      pet.receiveShadow = true; prep(pet, false); pet.frustumCulled = false; g.add(pet); }
    return g;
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
