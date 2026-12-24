// Space Fruit Garden: builds a fruit (skin, shape, bunch) and the plant that grows it, from Seeds.fruit(key).
// Skins are painted per fruit on a 256x128 canvas wrapped round the fruit (left/right edges join).
const Fruit = (() => {
  const W = 256, H = 128, PI = Math.PI, TAU = PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const wrapD = (a, b) => { const d = Math.abs(a - b); return Math.min(d, W - d); };
  const hsl = (h, s, l) => { const f = n => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };

  // ---------- skin ----------
  // returns colour, bump, glow masks as arrays so the shape can also be pushed out by the bump (real drupelets, scales)
  function cells(r, n) { const p = []; for (let k = 0; k < n; k++) p.push([r() * W, r() * H]); return p; }
  function voro(pts, x, y) { let d1 = 1e9, d2 = 1e9, id = 0; for (let k = 0; k < pts.length; k++) { const dx = wrapD(x, pts[k][0]), dy = y - pts[k][1], d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; id = k; } else if (d < d2) d2 = d; } return [Math.sqrt(d1), Math.sqrt(d2), id]; }
  function pattern(name, f, r, x, y, u, v, nz, st) { // -> [amount 0..1, glows 0..1]
    switch (name) {
      case 'craters': { let a = 0; for (const c of st.cr) { const d = Math.hypot(wrapD(x, c[0]), (y - c[1]) * 1.6) / c[2]; if (d < 1.25) a = Math.max(a, d < 0.8 ? 0.55 * (1 - d) : 0.7 * (1 - Math.abs(d - 0.95) * 5)); } return [clamp(a, 0, 1), 0]; }
      case 'flares': { const a = Math.pow(Math.abs(Math.sin(u * TAU * 7 + nz * 5)), 12) * sm(0.2, 0.9, v) + sm(0.75, 1, v) * 0.6; return [clamp(a, 0, 1), a]; }
      case 'streaks': { const a = Math.pow(Math.abs(Math.sin((u * 6 + v * 1.4) * PI + nz * 3)), 18) * (0.4 + nz); return [clamp(a * 1.4, 0, 1), a * 0.6]; }
      case 'marble': { const a = sm(0.35, 0.65, 0.5 + 0.5 * Math.sin((v * 5 + nz * 6 + u * 2) * PI)); return [a * 0.85, a * 0.4]; }
      case 'rings': { const a = Math.pow(Math.abs(Math.sin(v * PI * 9 + nz)), 10); return [a, a]; }
      case 'stars': { let a = 0; for (const s of st.sp) { const d = Math.hypot(wrapD(x, s[0]), y - s[1]); if (d < s[2]) a = Math.max(a, 1 - d / s[2]); } return [a, a]; }
      case 'veins': { const [d1, d2] = voro(st.vc, x + nz * 20, y + nz * 10); const e = d2 - d1, a = e < 2.2 ? 1 - e / 2.2 : 0; return [a, a]; }
      case 'waves': { const a = sm(0.55, 0.9, Math.sin(u * TAU * 3 + Math.sin(v * 7) * 1.5 + nz * 2) * 0.5 + 0.5) * sm(0.15, 0.6, v); return [a * 0.8, a * 0.6]; }
      case 'speckle': { let a = 0; for (const s of st.sk) { const d = Math.hypot(wrapD(x, s[0]), y - s[1]); if (d < s[2]) { a = Math.max(a, 1 - d / s[2]); } } return [a * 0.9, 0]; }
      case 'pulse': { const a = 0.5 + 0.5 * Math.sin(v * PI * 6); return [Math.pow(a, 4) * 0.8, Math.pow(a, 6)]; }
      case 'spots': { let a = 0; for (const c of st.bl) { const d = Math.hypot(wrapD(x, c[0]), y - c[1]) / (c[2] * (0.8 + nz * 0.5)); if (d < 1) a = Math.max(a, sm(1, 0.7, d)); } return [a * 0.85, 0]; }
      case 'orbits': { let a = 0; for (let k = 0; k < 3; k++) { const yy = H * (0.3 + k * 0.2) + Math.sin(u * TAU + k * 2) * H * 0.14; a = Math.max(a, 1 - Math.abs(y - yy) / 1.6); } return [clamp(a, 0, 1), clamp(a, 0, 1)]; }
      case 'blush': { const d = Math.hypot(wrapD(x, st.bx) / W * 2.2, (v - 0.55) * 1.3); const a = sm(0.55, 0.05, d + (nz - 0.5) * 0.25); return [a * 0.9, a * 0.5]; }
      case 'frost': { const a = sm(0.5, 0.95, v + (nz - 0.5) * 0.4) * (0.6 + 0.4 * Math.abs(Math.sin(x * 1.7 + y * 2.3))); return [a * 0.85, a * 0.25]; }
      case 'cracks': { const [d1, d2] = voro(st.vc, x, y); const e = d2 - d1, a = e < 3 ? 1 - e / 3 : 0; return [a, a]; }
      case 'spiral': { const a = Math.pow(Math.abs(Math.sin((u * 2 + v * 4) * PI + nz)), 8); return [a, a * 0.7]; }
      case 'rainbow': return [0.85, 0.15];
      case 'half': { const t = Math.sin(u * TAU + nz * 0.5); const rim = Math.exp(-Math.pow(t / 0.08, 2)); return [t > 0 ? 1 : rim, rim]; }
      case 'eyes': { for (const e of st.ey) { const dx = wrapD(x, e[0]) / e[2], dy = (y - e[1]) / (e[2] * 0.55); const d = Math.hypot(dx, dy); if (d < 1) { // white, iris, pupil, a wet highlight
          if (d < 0.17) return [1, 0, 'pupil']; const hl = Math.hypot(dx + 0.22, dy + 0.3); if (hl < 0.12) return [1, 0, 'shine'];
          if (d < 0.42) { const ang = Math.atan2(dy, dx); return [1, 0, 'iris', 0.65 + 0.35 * Math.abs(Math.sin(ang * 9 + d * 12)) * (1 - d)]; }
          if (d > 0.88) return [0.6 * (1 - (d - 0.88) / 0.12), 0, 'lid']; return [0, 0]; } }
        const [d1, d2] = voro(st.vc, x + nz * 18, y + nz * 9); const e = d2 - d1; return [e < 1 ? (1 - e) * 0.5 : 0, 0, 'vein']; }
      case 'bloodveins': { const [d1, d2] = voro(st.vc, x + nz * 30, y + nz * 16); const e = d2 - d1; let a = e < 1.8 ? 1 - e / 1.8 : 0;
        const [f1, f2] = voro(st.vf, x + nz * 12, y); const e2 = f2 - f1; a = Math.max(a, e2 < 0.9 ? (1 - e2 / 0.9) * 0.6 : 0); return [a, 0, 'vein']; }
      case 'bands': { const a = sm(0.3, 0.7, 0.5 + 0.5 * Math.sin(v * PI * 5 + nz * 2)); return [a * 0.6, 0]; }
    }
    return [0, 0];
  }
  function skin(f) {
    const r = Seeds.rng(f.seed), s = f.shape;
    const N = Tex.fbm(W, H, f.seed % 9973, 4, 5, 0.55), Nf = Tex.fbm(W, H, (f.seed >> 3) % 9973, 24, 3, 0.6);
    const col = new Float32Array(W * H * 3), bump = new Float32Array(W * H), glow = new Float32Array(W * H);
    const st = { cr: [], sp: [], vc: cells(r, 26), vf: cells(r, 70), sk: [], bl: [], bx: r() * W, ey: [] };
    for (let k = 0, n = 3 + Math.floor(r() * 3); k < n; k++) st.ey.push([k / n * W + r() * 16, H * (0.32 + r() * 0.36), 22 + r() * 12]);
    for (let k = 0; k < 9; k++) st.cr.push([r() * W, H * (0.15 + r() * 0.7), 5 + r() * 12]);
    for (let k = 0; k < 90; k++) st.sp.push([r() * W, r() * H, 0.8 + r() * 1.8]);
    for (let k = 0; k < 240; k++) st.sk.push([r() * W, r() * H, 0.6 + r() * 1.3]);
    for (let k = 0; k < 16; k++) st.bl.push([r() * W, H * (0.1 + r() * 0.8), 4 + r() * 9]);
    // skin texture cells
    const dc = s.skin === 'drupe' ? (() => { const p = []; const rows = 9, cols = 18; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) p.push([(i + (j % 2) * 0.5) * W / cols, (j + 0.5) * H / rows]); return p; })() : null;
    const net = s.skin === 'net' ? cells(r, 220) : null;
    const [p0, p1, p2] = f.pal;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, u = x / W, v = 1 - y / H, nz = N[i];
      // base: two colours from bottom to top, mottled
      let c = mix(p0, p1, sm(0.05, 1, v * 0.75 + (nz - 0.5) * 0.7));
      c = c.map(q => q * (0.9 + (Nf[i] - 0.5) * 0.14));
      if (s.stripe > 0.3) { const sp = Math.sin(u * TAU * 9 + Math.sin(v * 9 + nz * 4) * 1.2); c = mix(c, c.map(q => q * 0.45), sm(0.1, 0.6, sp) * s.stripe); }
      let b = 0.5, g = 0;
      for (const [pn, k] of [[f.pat, 1], [f.pat2, 0.55]]) {
        if (!pn) continue;
        const [a, gl, part, sh] = pattern(pn, f, r, x, y, u, v, nz, st);
        if (part) { // eyeball and vein parts have their own colours
          if (part === 'pupil') { c = [12, 10, 12]; b = 0.45; } else if (part === 'shine') c = [250, 250, 250];
          else if (part === 'iris') { c = mix(p2.map(q => q * 0.35), p2.map(q => Math.min(255, q * 1.5)), sh); b = 0.5; }
          else if (part === 'lid') { c = mix(c, [150, 70, 70], a * k); b += a * 0.2; }
          else if (part === 'vein') { c = mix(c, pn === 'eyes' ? [190, 40, 40] : p2, a * k); b += a * 0.25 * k; }
          continue; }
        let pc = p2; if (pn === 'rainbow') pc = hsl((u * 3 + v * 0.3) % 1, 0.65, 0.58); if (pn === 'half') pc = a >= 1 ? p0.map(q => q * 0.35) : p2;
        if (pn === 'craters') { c = mix(c, c.map(q => q * 0.72), a * k); b -= a * 0.25 * k; continue; }
        c = mix(c, pc, a * k); g = Math.max(g, gl * k);
      }
      // surface
      switch (s.skin) {
        case 'pores': { const pr = Nf[i] > 0.62 ? (Nf[i] - 0.62) * 2.6 : 0; b -= pr; c = c.map(q => q * (1 - pr * 0.15)); break; }
        case 'fuzz': b += (Nf[i] - 0.5) * 0.2; c = mix(c, [255, 235, 210], 0.07); break;
        case 'bloom': c = mix(c, [210, 215, 230], clamp(0.18 + (nz - 0.5) * 0.3, 0, 0.35)); break;
        case 'drupe': { const [d1] = voro(dc, x, y); const q = clamp(1 - d1 / 8, 0, 1); b = 0.15 + Math.sqrt(q) * 0.85; c = c.map(z => z * (0.6 + q * 0.5)); c = mix(c, [255, 255, 255], Math.pow(q, 8) * 0.25); break; }
        case 'seeds': { const cw = W / 22, chh = H / 10, ix = Math.floor(x / cw), iy = Math.floor(y / chh), ox = (ix + (iy % 2) * 0.5) * cw, cx = x - ox - cw / 2, cy = y - (iy + 0.5) * chh; const d = Math.hypot(cx, cy * 1.3); if (d < 3.4) { b -= 0.3 * (1 - d / 3.4); } if (d < 1.7) { c = mix(c, [235, 205, 80], 0.9); b += 0.2; } break; }
        case 'net': { const [d1, d2] = voro(net, x, y); const e = d2 - d1; if (e < 1.6) { c = mix(c, [228, 214, 170], 0.75 * (1 - e / 1.6)); b += 0.35 * (1 - e / 1.6); } break; }
        case 'scale': { const cw = W / 16, chh = H / 9, iy = Math.floor(y / chh), ox = (iy % 2) * cw / 2, ix = Math.floor((x + ox) / cw), cx = (x + ox) - (ix + 0.5) * cw, cy = y - (iy + 0.5) * chh; const d = Math.hypot(cx / cw * 2, cy / chh * 2); const q = clamp(1 - d, 0, 1); b = 0.25 + q * 0.75; c = c.map(z => z * (0.62 + q * 0.5)); if (d > 0.82 && d < 1) c = mix(c, [60, 40, 20], 0.35); break; }
        case 'fiber': { const fl = Math.abs(Math.sin(x * 2.1 + Nf[i] * 9 + y * 0.3)); c = mix(c, [150, 110, 70], fl * 0.35); b += (fl - 0.5) * 0.2; break; }
        case 'flaps': b += (Nf[i] - 0.5) * 0.1; break;
        case 'rock': { const q = Nf[i] * 0.6 + nz * 0.4; b = q; c = mix(c, [60, 54, 50], 0.55 + (0.5 - q) * 0.4); break; }
        case 'gem': c = c.map(z => z * (0.85 + Nf[i] * 0.3)); break;
        default: b += (Nf[i] - 0.5) * 0.06;
      }
      col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2]; bump[i] = clamp(b, 0, 1); glow[i] = g * f.glow;
    }
    // canvases
    const cc = Tex.canvas(W, H), cx = cc.getContext('2d'), im = cx.createImageData(W, H);
    const bc = Tex.canvas(W, H), bx = bc.getContext('2d'), bim = bx.createImageData(W, H);
    let ec = null, ex, eim; const glows = f.glow > 0.04; if (glows) { ec = Tex.canvas(W, H); ex = ec.getContext('2d'); eim = ex.createImageData(W, H); }
    for (let i = 0; i < W * H; i++) {
      im.data[i * 4] = clamp(col[i * 3], 0, 255); im.data[i * 4 + 1] = clamp(col[i * 3 + 1], 0, 255); im.data[i * 4 + 2] = clamp(col[i * 3 + 2], 0, 255); im.data[i * 4 + 3] = 255;
      const bv = bump[i] * 255; bim.data[i * 4] = bim.data[i * 4 + 1] = bim.data[i * 4 + 2] = bv; bim.data[i * 4 + 3] = 255;
      if (glows) { const gv = glow[i]; eim.data[i * 4] = clamp(col[i * 3] * gv * 1.4, 0, 255); eim.data[i * 4 + 1] = clamp(col[i * 3 + 1] * gv * 1.4, 0, 255); eim.data[i * 4 + 2] = clamp(col[i * 3 + 2] * gv * 1.4, 0, 255); eim.data[i * 4 + 3] = 255; }
    }
    cx.putImageData(im, 0, 0); bx.putImageData(bim, 0, 0); if (glows) ex.putImageData(eim, 0, 0);
    return { color: cc, bump: bc, glow: ec, bumpData: bump };
  }
  function material(f, sk) {
    const s = f.shape, T = c => { const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
    const map = T(sk.color); map.encoding = THREE.sRGBEncoding;
    const rough = { rock: 0.95, gem: 0.12, jelly: 0.08, gloss: 0.28, smooth: 0.48, bloom: 0.72, pores: 0.5, fuzz: 0.92, drupe: 0.38, seeds: 0.42, net: 0.8, scale: 0.6, fiber: 1, flaps: 0.45 }[s.skin] || 0.5;
    const m = new THREE.MeshPhysicalMaterial({ map, bumpMap: T(sk.bump), bumpScale: s.skin === 'drupe' || s.skin === 'scale' ? 0.012 : 0.006, roughness: rough, metalness: 0 });
    if (s.skin === 'gloss') { m.clearcoat = 0.7; m.clearcoatRoughness = 0.18; }
    if (s.skin === 'gem') { m.flatShading = true; m.roughness = 0.12; m.metalness = 0.15; m.clearcoat = 1; m.clearcoatRoughness = 0.05; }
    if (s.skin === 'jelly') { m.transparent = true; m.opacity = 0.62; m.roughness = 0.08; m.clearcoat = 1; m.depthWrite = false; if (!m.emissiveMap) { m.emissive = new THREE.Color(`rgb(${f.pal[1].map(v => Math.round(v * 0.25)).join(',')})`); } }
    if (s.skin === 'rock') { m.roughness = 0.95; m.bumpScale = 0.02; }
    if (s.skin === 'fuzz') { m.sheen = 1; m.sheenRoughness = 0.6; m.sheenColor = new THREE.Color(0xffe8d0); }
    if (sk.glow) { const e = T(sk.glow); e.encoding = THREE.sRGBEncoding; m.emissiveMap = e; m.emissive = new THREE.Color(0xffffff); m.emissiveIntensity = 1.2; }
    return m;
  }

  // ---------- shape ----------
  function geometry(f, bumpData, seg) {
    const s = f.shape, gem = s.skin === 'gem', U = seg ? seg[0] : gem ? 6 : (s.skin === 'drupe' || s.skin === 'scale' || s.lump || s.twist ? 44 : 32), V = seg ? seg[1] : gem ? 8 : (s.skin === 'drupe' || s.skin === 'scale' || s.lump || s.twist ? 56 : 40);
    const disp = { drupe: 0.1, scale: 0.05, fiber: 0.02, net: 0.015, seeds: 0.02 }[s.skin] || 0;
    if (s.donut) { // a ring-shaped fruit
      const g = new THREE.TorusGeometry(1, 0.42, 24, 48); g.scale(s.size, s.size, s.size * 0.9); g.computeBoundingBox(); return g; }
    const lumpN = Tex.makeNoise(f.seed % 997, 6);
    const pos = [], uv = [], idx = [];
    for (let iu = 0; iu <= U; iu++) {
      const u = iu / U, th = PI * (u < s.bulge ? 0.5 * u / s.bulge : 0.5 + 0.5 * (u - s.bulge) / (1 - s.bulge));
      const e = th < PI / 2 ? s.pb : s.pt; let rr = Math.pow(Math.max(0, Math.sin(th)), e);
      let y = -Math.cos(th) * s.h;
      if (s.square) { const cy = -Math.cos(th); y = (Math.sign(cy) * Math.pow(Math.abs(cy), 1 - 0.75 * s.square)) * s.h; }
      if (s.neck) rr *= 1 - s.neck * Math.exp(-Math.pow((u - 0.66) / 0.13, 2));
      if (s.nip) y *= 1 + s.nip * Math.exp(-Math.pow(rr / 0.22, 2));
      if (s.dt && u > 0.5) y -= s.dt * 2 * Math.exp(-Math.pow(rr / 0.42, 2)) * s.h;
      if (s.db && u < 0.5) y += s.db * 2 * Math.exp(-Math.pow(rr / 0.42, 2)) * s.h;
      for (let iv = 0; iv <= V; iv++) {
        const vv = iv / V, ph = vv * TAU + (s.twist ? u * s.twist * TAU : 0); let R = rr;
        if (s.square) { const p = 2 + 6 * s.square; R *= Math.pow(Math.pow(Math.abs(Math.cos(vv * TAU)), p) + Math.pow(Math.abs(Math.sin(vv * TAU)), p), -1 / p); }
        if (s.seg) R *= 1 - 0.14 * Math.pow(1 - Math.abs(Math.sin(u * PI * s.seg)), 10);
        if (s.lump) R *= 1 + s.lump * (lumpN(vv * 6, u * 4) - 0.5);
        if (s.groove && s.rid) R *= 1 - s.groove * Math.pow(1 - Math.abs(Math.sin(s.rid * ph / 2)), 8) * Math.sin(th);
        if (s.star && s.rid) R *= (1 - s.star) + s.star * (1 - Math.pow(Math.abs(Math.sin(s.rid * ph / 2)), 0.8));
        if (s.facets) R *= 1 - 0.07 * (1 - Math.abs(Math.cos(s.facets * ph / 2)));
        if (disp && bumpData) { const bx = Math.min(W - 1, Math.floor(vv * W)) % W, by = Math.min(H - 1, Math.floor((1 - u) * H)); R *= 1 + disp * (bumpData[by * W + bx] - 0.5) * Math.sin(th); }
        let X = Math.cos(ph) * R, Z = Math.sin(ph) * R * (1 - s.flat);
        let Y = y;
        if (s.bend) { const t = Y / Math.max(0.5, s.h); X += s.bend * s.h * t * t * 0.9; }
        pos.push(X, Y, Z); uv.push(vv, 1 - u);
      }
    }
    for (let iu = 0; iu < U; iu++) for (let iv = 0; iv < V; iv++) { const a = iu * (V + 1) + iv, b = a + V + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    g.scale(s.size, s.size, s.size); g.computeVertexNormals(); g.computeBoundingBox();
    // the seam where the left and right edges of the skin meet: average its normals so no line shows
    const n = g.attributes.normal; for (let iu = 0; iu <= U; iu++) { const a = iu * (V + 1), b = a + V; const x = (n.getX(a) + n.getX(b)) / 2, y = (n.getY(a) + n.getY(b)) / 2, z = (n.getZ(a) + n.getZ(b)) / 2; n.setXYZ(a, x, y, z); n.setXYZ(b, x, y, z); }
    return g;
  }

  // ---------- shared plant materials ----------
  let M = null;
  function mats() {
    if (M) return M;
    const bk = Tex.bark(5), lf = { broad: Tex.leaf('broad', 81), long: Tex.leaf('long', 82), round: Tex.leaf('round', 83), palm: Tex.leaf('palm', 84) };
    bk.map.repeat.set(1, 2); bk.bump.repeat.set(1, 2);
    M = {
      bark: new THREE.MeshStandardMaterial({ map: bk.map, bumpMap: bk.bump, bumpScale: 0.01, roughness: 0.95 }),
      stem: new THREE.MeshStandardMaterial({ color: 0x5a7a34, roughness: 0.7 }),
      stemBrown: new THREE.MeshStandardMaterial({ color: 0x5a4428, roughness: 0.85 }),
      twine: new THREE.MeshStandardMaterial({ color: 0xa89062, roughness: 1 }),
      stake: new THREE.MeshStandardMaterial({ color: 0x8a6a44, roughness: 0.9 }),
      leafTex: lf, leaf: new Map(), petal: new Map()
    };
    return M;
  }
  function leafMat(kind, rgb) {
    const m = mats(), k = kind + rgb.join(',');
    if (!m.leaf.has(k)) m.leaf.set(k, new THREE.MeshStandardMaterial({ map: m.leafTex[kind], color: new THREE.Color(`rgb(${rgb.map(v => Math.round(v)).join(',')})`), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.62 }));
    return m.leaf.get(k);
  }
  function petalMat(rgb) {
    const m = mats(), k = rgb.join(',');
    if (!m.petal.has(k)) m.petal.set(k, new THREE.MeshStandardMaterial({ color: new THREE.Color(`rgb(${rgb.map(v => Math.round(v)).join(',')})`), roughness: 0.6, side: THREE.DoubleSide, emissive: new THREE.Color(`rgb(${rgb.map(v => Math.round(v * 0.15)).join(',')})`) }));
    return m.petal.get(k);
  }
  // a leaf: a gently cupped, bent plane with its stalk end at the origin, pointing up +y
  const leafGeos = {};
  function leafGeo(kind) {
    if (leafGeos[kind]) return leafGeos[kind];
    const g = new THREE.PlaneGeometry(1, 2, 4, 8); g.translate(0, 1, 0);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, x * x * 0.5 + y * y * 0.12); }
    g.computeVertexNormals(); g.userData.keep = true; return (leafGeos[kind] = g);
  }

  // ---------- the fruit (one, or a bunch) ----------
  const built = new Map(); // key -> {geo, mat}
  function parts(key) {
    if (built.has(key)) return built.get(key);
    const f = Seeds.fruit(key), sk = skin(f), geo = geometry(f, sk.bumpData), mat = material(f, sk); geo.userData.keep = true;
    const o = { f, geo, mat }; built.set(key, o);
    if (built.size > 80) { const [k0, v0] = built.entries().next().value; if (k0 !== key) { v0.geo.dispose(); for (const t of ['map', 'bumpMap', 'emissiveMap']) v0.mat[t] && v0.mat[t].dispose(); v0.mat.dispose(); built.delete(k0); } }
    return o;
  }
  // a whole fruit object hanging from its top (y = 0 at the stem); ground fruits sit on y = 0
  function object(key, opts = {}) {
    const { f, geo, mat } = parts(key), s = f.shape, m = mats(), g = new THREE.Group();
    const one = () => { const me = new THREE.Mesh(geo, mat); me.castShadow = true; return me; };
    const top = geo.boundingBox.max.y, bot = geo.boundingBox.min.y, len = top - bot;
    const n = opts.single ? 1 : s.cl;
    if (n <= 1 || opts.single) {
      const me = one(); me.position.y = -top; g.add(me); addCrown(g, f, 0, top); for (const x of f.kx || []) kindExtra(g, f, geo, top, x);
      if (s.skin === 'jelly') { const core = new THREE.Mesh(new THREE.SphereGeometry(s.size * 0.4, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(`rgb(${f.pal[2].map(Math.round).join(',')})`) })); core.position.y = -top; g.add(core); }
      if (s.ground && !opts.hang && !opts.upright) { g.rotation.x = s.h > 1.4 ? PI / 2 : 0; g.position.y = 0; }
    } else if (s.bend > 0.25 && s.facets) { // a hand of bananas fanned out, curving up
      const st = new THREE.Mesh(new THREE.CylinderGeometry(s.size * 0.4, s.size * 0.5, len * 0.5, 8), m.stem); st.position.y = -len * 0.2; g.add(st);
      for (let k = 0; k < n; k++) { const me = one(), a = (k / n) * TAU; me.rotation.set(0, a, PI); me.position.set(Math.cos(a) * s.size * 1.4, -len * 0.45, Math.sin(a) * s.size * 1.4); me.rotation.z = PI + 0.35; me.rotation.order = 'YZX'; g.add(me); }
    } else if (n <= 3) { // a pair or three on thin stems from one point
      for (let k = 0; k < n; k++) {
        const a = k / n * TAU + 0.4, L = s.size * 3.2, me = one(), dx = Math.cos(a) * s.size * 1.2, dz = Math.sin(a) * s.size * 1.2;
        const sg = new THREE.CylinderGeometry(s.size * 0.06, s.size * 0.08, L, 5); sg.translate(0, -L / 2, 0); const sm2 = new THREE.Mesh(sg, m.stem); sm2.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); g.add(sm2);
        me.position.set(dx, -L * 0.94 - top, dz); g.add(me);
      }
    } else { // a bunch: rings getting smaller towards the bottom, round a thin stalk
      const R = s.size, rows = Math.max(2, Math.round(Math.sqrt(n * 0.9))); let left = n, y = -len * 0.4;
      const st = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.08, R * 0.12, len * rows * 0.7, 5), m.stemBrown); st.position.y = -len * rows * 0.3; g.add(st);
      for (let j = 0; j < rows && left > 0; j++) {
        const cnt = j === rows - 1 ? left : Math.max(1, Math.round(left * (rows - j) / ((rows - j) * (rows - j + 1) / 2))), rad = R * (1.15 * (rows - j) / rows + 0.2);
        for (let k = 0; k < cnt; k++) { const a = k / cnt * TAU + j * 0.7, me = one(); me.position.set(Math.cos(a) * rad * (cnt > 1 ? 1 : 0), y - top * 0.2, Math.sin(a) * rad * (cnt > 1 ? 1 : 0)); me.rotation.set((Math.sin(a) * 0.3), 0, Math.cos(a) * 0.3); g.add(me); }
        left -= cnt; y -= len * 0.78;
      }
    }
    return g;
  }
  // ---------- living kinds: things that grow on the fruit itself ----------
  const live = new Set(); // blinking eyes and beating hearts that move while you play
  const cmat = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: new THREE.Color(c[0] / 255, c[1] / 255, c[2] / 255).convertSRGBToLinear(), roughness: 0.55 }, o || {}));
  let furTex = null;
  function kindExtra(g, f, geo, top, kx) {
    const bb = geo.boundingBox, R = Math.max(bb.max.x, bb.max.z), H = bb.max.y - bb.min.y, yc = -top + (bb.max.y + bb.min.y) / 2, fz = bb.max.z;
    const add = (geom, mat, x, y, z) => { const m = new THREE.Mesh(geom, mat); m.position.set(x, y, z); m.castShadow = true; m.userData.fx = 1; g.add(m); return m; };
    if (kx === 'teeth') { // a wide grin full of teeth, hugging the front of the fruit
      const my = yc - H * 0.04, rr = Math.max(fz, R) * 1.004, ang = (x, h) => [Math.sin(x) * Math.cos(h) * rr, my + Math.sin(h) * rr, Math.cos(x) * Math.cos(h) * rr];
      const pg = new THREE.PlaneGeometry(2, 2, 28, 8), pp = pg.attributes.position; // a lens-shaped mouth patch on the skin
      for (let i = 0; i < pp.count; i++) { const u = pp.getX(i), v = pp.getY(i), w = 0.85 * u, hh = 0.3 * Math.sqrt(Math.max(0, 1 - u * u)) * (v > 0 ? 0.55 : 1); const p = ang(w, v * hh); pp.setXYZ(i, p[0], p[1], p[2]); }
      pg.computeVertexNormals(); add(pg, cmat([50, 8, 14], { roughness: 0.35, side: THREE.DoubleSide }), 0, 0, 0);
      const tm = cmat([252, 246, 230], { roughness: 0.22 }), tg = new THREE.ConeGeometry(R * 0.07, R * 0.17, 10); tg.translate(0, -R * 0.085, 0);
      for (const row of [1, -1]) for (let k = 0; k < 8; k++) { const u = (k - 3.5) / 4.2, w = 0.85 * u, hh = 0.3 * Math.sqrt(1 - u * u) * (row > 0 ? 0.55 : 1), p = ang(w, row * hh * 0.92);
        const t = add(tg, tm, p[0] * 0.985, p[1], p[2] * 0.985); t.rotation.set(row > 0 ? 0 : PI, 0, 0); t.rotation.y = w; t.scale.y = (k === 1 || k === 6) ? 0.95 : 0.6; }
    } else if (kx === 'tentacles') { // curling tentacles with suckers, hanging from the bottom half
      const tmat = cmat(f.pal[0].map(v => v * 0.9), { roughness: 0.35 }), smat = cmat(f.pal[2], { roughness: 0.5 }), sg = new THREE.CylinderGeometry(R * 0.035, R * 0.035, R * 0.015, 10);
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.3, pts = [];
        for (let j = 0; j <= 10; j++) { const t = j / 10, c = a + Math.sin(t * 3 + k) * 0.6; pts.push(new THREE.Vector3(Math.cos(c) * R * (0.55 + t * 0.9), yc - H * 0.15 - t * R * 1.4 + Math.sin(t * PI * 1.5) * R * 0.35 * t, Math.sin(c) * R * (0.55 + t * 0.9))); }
        const cv = new THREE.CatmullRomCurve3(pts), tg = new THREE.TubeGeometry(cv, 24, R * 0.13, 8); const pp = tg.attributes.position; // taper to a point
        for (let i = 0; i < pp.count; i++) { const t = Math.floor(i / 9) / 24, cp = cv.getPointAt(Math.min(1, t)), q = 1 - t * 0.85; pp.setXYZ(i, cp.x + (pp.getX(i) - cp.x) * q, cp.y + (pp.getY(i) - cp.y) * q, cp.z + (pp.getZ(i) - cp.z) * q); } tg.computeVertexNormals();
        add(tg, tmat, 0, 0, 0);
        for (let j = 2; j < 9; j++) { const t = j / 10, p = cv.getPointAt(t), tn = cv.getTangentAt(t); const su = add(sg, smat, p.x, p.y - R * 0.12 * (1 - t * 0.85), p.z); su.scale.setScalar(1 - t * 0.7); su.lookAt(su.position.clone().add(new THREE.Vector3(0, -1, 0).add(tn.multiplyScalar(0.2)))); su.rotateX(PI / 2); } }
    } else if (kx === 'blink') { // one big eye that opens when someone rolls close
      const eye = new THREE.Group(); eye.position.set(0, yc + H * 0.08, fz * 0.62); eye.userData.fx = 1; g.add(eye); const er = R * 0.5;
      const ball = new THREE.Mesh(new THREE.SphereGeometry(er, 24, 16), cmat([246, 242, 232], { roughness: 0.2 })); eye.add(ball);
      const cap = (a, m) => { const c = new THREE.Mesh(new THREE.SphereGeometry(er * 1.004, 24, 6, 0, TAU, 0, a), m); c.rotation.x = PI / 2; eye.add(c); return c; };
      cap(0.5, cmat(f.pal[2], { roughness: 0.3 })); const pup = cap(0.22, cmat([10, 8, 10], { roughness: 0.2 })); pup.scale.set(1, 1.003, 1); pup.scale.x = 0.7;
      const sh = new THREE.Mesh(new THREE.SphereGeometry(er * 0.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); sh.position.set(er * 0.18, er * 0.2, er * 0.97); eye.add(sh);
      const lm = cmat(f.pal[0].map(v => v * 0.72), { roughness: 0.6, side: THREE.DoubleSide }), lg = new THREE.SphereGeometry(er * 1.1, 24, 12, 0, TAU, 0, PI / 2);
      const up = new THREE.Mesh(lg, lm), lo = new THREE.Mesh(lg, lm); { const sm = new THREE.Mesh(new THREE.TorusGeometry(er * 1.1, er * 0.04, 6, 32), cmat([30, 20, 20], { roughness: 0.5 })); sm.rotation.x = PI / 2; up.add(sm); } lo.rotation.x = PI; eye.add(up); eye.add(lo);
      eye.userData.live = { kind: 'blink', up, lo, open: 0, want: 0, next: 2 + Math.random() * 3 }; setLids(eye.userData.live, 0);
    } else if (kx === 'fur') { // a fursona: a standing cartoon fox with a muzzle, big ears, arms, feet, a bandana and a huge fluffy tail
      if (!furTex) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), im = x.createImageData(128, 128); for (let i = 0; i < 128 * 128; i++) { const v = Math.random(); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v > 0.55 ? 255 : 0; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); furTex = new THREE.CanvasTexture(c); furTex.wrapS = furTex.wrapT = THREE.RepeatWrapping; furTex.repeat.set(10, 5); furTex.magFilter = THREE.NearestFilter; }
      const furC = mix(f.pal[0], [214, 104, 38], 0.65), cream = mix(f.pal[1], [255, 248, 236], 0.4), darkC = furC.map(v => v * 0.28);
      const shells = (mesh, geom, col, len) => { for (let k = 1; k <= 4; k++) { const t = k / 4, s = new THREE.Mesh(geom, cmat(mix(col, cream, t * 0.12), { alphaMap: furTex, alphaTest: 0.45 + t * 0.15, roughness: 1 })); s.scale.setScalar(1 + t * len); s.userData.fx = 1; mesh.add(s); } };
      const fur = cmat(furC, { roughness: 0.95 }), crm = cmat(cream, { roughness: 0.9 }), dk = cmat(darkC, { roughness: 0.8 }), ink = cmat([18, 14, 16], { roughness: 0.15 }), white = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const band = cmat([40, 150, 150], { roughness: 0.7 }), body = g.children.find(c => c.isMesh && c.geometry === geo);
      if (body) { body.material = cmat(furC, { roughness: 0.95 }); shells(body, geo, furC, 0.035); }
      const bodyTop = -top + bb.max.y, bodyBot = -top + bb.min.y, hr = R * 0.62, hy = bodyTop + hr * 0.55;
      // belly patch
      { const bp = add(new THREE.SphereGeometry(R * 0.5, 20, 14), crm, 0, yc - H * 0.04, fz * 0.74); bp.scale.set(0.95, 1.2, 0.5); }
      // head with a pointed muzzle, cheek fluff and big ears
      const hg = new THREE.SphereGeometry(hr, 24, 18), head = add(hg, fur, 0, hy, R * 0.05); shells(head, hg, furC, 0.05);
      { const mz = add(new THREE.SphereGeometry(hr * 0.5, 18, 12), crm, 0, hy - hr * 0.22, R * 0.05 + hr * 0.78); mz.scale.set(0.85, 0.62, 1.15);
        const mt = add(new THREE.ConeGeometry(hr * 0.34, hr * 0.55, 14), crm, 0, hy - hr * 0.2, R * 0.05 + hr * 1.12); mt.rotation.x = PI / 2; mt.scale.set(1, 1, 0.65);
        add(new THREE.SphereGeometry(hr * 0.11, 12, 8), ink, 0, hy - hr * 0.13, R * 0.05 + hr * 1.38).scale.set(1.3, 0.85, 1); // nose
        { const mc = new THREE.CatmullRomCurve3([[-0.16, 0.02], [-0.08, -0.06], [0, 0], [0.08, -0.06], [0.16, 0.02]].map(([x, y]) => new THREE.Vector3(x * hr, y * hr + hy - hr * 0.36, R * 0.05 + hr * 1.08))); add(new THREE.TubeGeometry(mc, 16, hr * 0.018, 5), ink, 0, 0, 0); } }
      for (const sx of [-1, 1]) {
        const ey = add(new THREE.SphereGeometry(hr * 0.17, 16, 12), ink, sx * hr * 0.36, hy + hr * 0.12, R * 0.05 + hr * 0.9); ey.scale.set(0.85, 1.2, 0.6);
        add(new THREE.SphereGeometry(hr * 0.055, 8, 6), white, sx * hr * 0.36 + hr * 0.05, hy + hr * 0.2, R * 0.05 + hr * 1.0);
        const ck = add(new THREE.ConeGeometry(hr * 0.22, hr * 0.5, 8), crm, sx * hr * 0.86, hy - hr * 0.25, R * 0.05 + hr * 0.25); ck.rotation.z = sx * PI / 2.3; // cheek fluff
        const ear = add(new THREE.ConeGeometry(hr * 0.36, hr * 0.95, 4), fur, sx * hr * 0.52, hy + hr * 1.05, R * 0.05); ear.rotation.set(0, PI / 4, -sx * 0.32);
        { const tip = new THREE.Mesh(new THREE.ConeGeometry(hr * 0.155, hr * 0.41, 4), dk); tip.position.y = hr * 0.28; tip.scale.setScalar(1.04); ear.add(tip); }
        { const inr = new THREE.Mesh(new THREE.ConeGeometry(hr * 0.22, hr * 0.62, 3), crm); inr.position.set(0, -hr * 0.1, hr * 0.12); inr.rotation.y = -PI / 4; inr.rotation.x = 0.1; ear.add(inr); }
        // arms with dark mitts
        const ac = new THREE.CatmullRomCurve3([new THREE.Vector3(sx * R * 0.78, yc + H * 0.2, R * 0.1), new THREE.Vector3(sx * R * 1.08, yc, R * 0.2), new THREE.Vector3(sx * R * 0.98, yc - H * 0.2, R * 0.45)]);
        add(new THREE.TubeGeometry(ac, 12, R * 0.13, 10), fur, 0, 0, 0); const hand = add(new THREE.SphereGeometry(R * 0.16, 12, 10), dk, 0, 0, 0); hand.position.copy(ac.getPoint(1));
        // legs and big feet with dark socks
        add(new THREE.SphereGeometry(R * 0.3, 14, 10), fur, sx * R * 0.42, bodyBot + R * 0.22, R * 0.05).scale.set(1, 1.1, 1.1);
        const ft = add(new THREE.SphereGeometry(R * 0.22, 14, 10), dk, sx * R * 0.42, bodyBot - R * 0.1, R * 0.25); ft.scale.set(0.9, 0.55, 1.5);
      }
      { const sc = add(new THREE.TorusGeometry(hr * 0.78, hr * 0.13, 10, 28), band, 0, bodyTop - R * 0.02, R * 0.05); sc.rotation.x = PI / 2 - 0.1; // bandana
        const kn = add(new THREE.ConeGeometry(hr * 0.35, hr * 0.5, 3), band, 0, bodyTop - R * 0.22, R * 0.05 + hr * 0.72); kn.rotation.x = PI; }
      { // a huge fluffy tail curling up behind, with a cream tip
        const tp = []; for (let j = 0; j <= 12; j++) { const t = j / 12; tp.push(new THREE.Vector3(R * 0.35 + Math.sin(t * 2.4) * R * 1.0, bodyBot + R * 0.35 + t * R * 1.5, -fz * 0.6 - Math.sin(t * PI * 0.8) * R * 0.5)); }
        const tc = new THREE.CatmullRomCurve3(tp), sg = new THREE.SphereGeometry(1, 16, 12);
        for (let j = 0; j <= 16; j++) { const t = j / 16, r = R * (0.18 + Math.sin(Math.min(1, t * 1.15) * PI) * 0.32 + (t > 0.8 ? 0.08 : 0)), s = add(sg, t > 0.78 ? crm : fur, 0, 0, 0); s.position.copy(tc.getPoint(t)); s.scale.setScalar(r); } }
    } else if (kx === 'beat') { // the fruit beats like a heart: lub-dub
      g.userData.live = { kind: 'beat', ph: Math.random() * 2 };
    }
  }
  function setLids(L, o) { L.up.rotation.x = -o * 1.25; L.lo.rotation.x = PI + o * 0.7; }
  const _wp = new THREE.Vector3();
  // move the living fruits: called every frame with where you are
  function tickLive(t, dt, you) {
    for (const o of live) {
      if (!o.parent) { live.delete(o); continue; } const L = o.userData.live;
      if (L.kind === 'beat') { const p = ((t + L.ph) % 1.1) / 1.1, b = Math.exp(-Math.pow((p - 0.08) / 0.05, 2)) + 0.6 * Math.exp(-Math.pow((p - 0.28) / 0.06, 2)); o.scale.setScalar((o.userData.s0 || (o.userData.s0 = o.scale.x)) * (1 + 0.08 * b)); continue; }
      if (L.kind === 'blink') {
        o.getWorldPosition(_wp); L.want = you && _wp.distanceTo(you) < 4.5 ? 1 : 0;
        if (L.want) { L.next -= dt; if (L.next < 0) { L.next = 2 + Math.random() * 3; L.shut = 0.18; } }
        if (L.shut > 0) L.shut -= dt; const target = L.want && !(L.shut > 0) ? 1 : 0;
        L.open += (target - L.open) * Math.min(1, dt * (target ? 6 : 14)); setLids(L, L.open);
        if (you && L.open > 0.3) { o.lookAt(you); o.rotation.x *= 0.5; o.rotation.y = Math.max(-0.6, Math.min(0.6, o.rotation.y)); }
      }
    }
  }
  function addCrown(g, f, x, top) {
    const s = f.shape; for (const c of (s.crowns || [s.crown])) addCrownOne(g, Object.assign({}, f, { shape: Object.assign({}, s, { crown: c }) }), x, top);
  }
  function addCrownOne(g, f, x, top) {
    top = top || 0;
    const s = f.shape, m = mats(), R = s.size;
    const leafC = f.leaf;
    switch (s.crown) {
      case 'stem': case 'leafstem': case 'thickstem': case 'longstem': {
        const thick = s.crown === 'thickstem', L = R * (thick ? 0.5 : s.crown === 'longstem' ? 1.4 : 0.45);
        const sg = new THREE.CylinderGeometry(R * (thick ? 0.12 : 0.04), R * (thick ? 0.2 : 0.06), L, thick ? 7 : 5); sg.translate(0, L / 2, 0);
        const st = new THREE.Mesh(sg, thick ? m.stemBrown : m.stemBrown); st.position.y = -R * s.dt * 1.2; st.rotation.z = 0.25; g.add(st);
        if (s.crown === 'leafstem') { const lf = new THREE.Mesh(leafGeo('broad'), leafMat('broad', leafC)); lf.scale.setScalar(R * 0.55); lf.position.y = L * 0.6; lf.rotation.set(0.2, 0.4, -1.1); g.add(lf); }
        break;
      }
      case 'ring': { // a planet ring round the middle
        const rg = new THREE.RingGeometry(R * 1.35, R * 1.95, 48, 1), mt = new THREE.MeshStandardMaterial({ color: new THREE.Color(`rgb(${f.pal[2].map(Math.round).join(',')})`), side: THREE.DoubleSide, roughness: 0.5, transparent: true, opacity: 0.85, emissive: new THREE.Color(`rgb(${f.pal[2].map(v => Math.round(v * f.glow * 0.5)).join(',')})`) });
        const ring = new THREE.Mesh(rg, mt); ring.position.y = -top; ring.rotation.set(-PI / 2 + 0.45, 0, 0.2); g.add(ring); break; }
      case 'moons': { const mm = new THREE.MeshStandardMaterial({ color: new THREE.Color(`rgb(${f.pal[1].map(Math.round).join(',')})`), roughness: 0.6 }); const sg = new THREE.SphereGeometry(R * 0.22, 12, 8);
        for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.5, mo = new THREE.Mesh(sg, mm); mo.position.set(Math.cos(a) * R * 1.7, -top + Math.sin(a * 2) * R * 0.5, Math.sin(a) * R * 1.7); g.add(mo); } g.userData.moons = true; break; }
      case 'spikes': { const cm = new THREE.MeshStandardMaterial({ color: new THREE.Color(`rgb(${f.pal[2].map(Math.round).join(',')})`), roughness: 0.4, emissive: new THREE.Color(`rgb(${f.pal[2].map(v => Math.round(v * f.glow * 0.6)).join(',')})`) }), cg = new THREE.ConeGeometry(R * 0.12, R * 0.7, 6); cg.translate(0, R * 0.35, 0);
        const n = 30, ga = PI * (3 - Math.sqrt(5)); for (let k = 0; k < n; k++) { const yy = 1 - (k + 0.5) / n * 2, rr = Math.sqrt(1 - yy * yy), a = k * ga; const d = new THREE.Vector3(Math.cos(a) * rr, yy * s.h, Math.sin(a) * rr); const sp = new THREE.Mesh(cg, cm); sp.position.copy(d).multiplyScalar(R * 0.92); sp.position.y -= top; sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(sp); } break; }
      case 'tendrils': { const tm = new THREE.MeshStandardMaterial({ color: new THREE.Color(`rgb(${f.pal[0].map(v => Math.round(v * 0.8)).join(',')})`), roughness: 0.5 });
        for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, pts = []; for (let j = 0; j <= 6; j++) { const t = j / 6; pts.push(new THREE.Vector3(Math.cos(a) * R * (0.4 + t * 0.5) + Math.sin(t * 6 + k) * R * 0.15, -top - R * s.h * 0.8 - t * R * 2.2, Math.sin(a) * R * (0.4 + t * 0.5))); }
          g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, R * 0.05, 5), tm)); } break; }
      case 'tail': { // a soft glowing comet tail streaming behind it
        const tg = new THREE.ConeGeometry(R * 0.75, R * 3.4, 20, 6, true); tg.translate(0, -R * 1.7, 0);
        const pc = f.pal[1], cols = [], pa = tg.attributes.position; for (let k = 0; k < pa.count; k++) { const t = Math.max(0, 1 + pa.getY(k) / (R * 3.4)); cols.push(pc[0] / 255 * t * 0.45, pc[1] / 255 * t * 0.45, pc[2] / 255 * t * 0.45); }
        tg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
        const tm = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
        const tl = new THREE.Mesh(tg, tm); tl.position.y = -top - R * s.h * 0.2; tl.rotation.z = 0.5; g.add(tl); break; }
      case 'saucer': { const dm = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(`rgb(${f.pal[1].map(Math.round).join(',')})`), roughness: 0.05, transparent: true, opacity: 0.55, clearcoat: 1, emissive: new THREE.Color(`rgb(${f.pal[2].map(v => Math.round(v * 0.3)).join(',')})`) });
        const dome = new THREE.Mesh(new THREE.SphereGeometry(R * 0.45, 20, 10, 0, TAU, 0, PI / 2), dm); dome.position.y = -top + R * s.h * 0.75; g.add(dome);
        const lm = new THREE.MeshBasicMaterial({ color: new THREE.Color(`rgb(${f.pal[2].map(Math.round).join(',')})`) }); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, l = new THREE.Mesh(new THREE.SphereGeometry(R * 0.06, 6, 4), lm); l.position.set(Math.cos(a) * R * 0.98, -top, Math.sin(a) * R * 0.98); g.add(l); } break; }
      case 'corona': { for (let k = 0; k < 10; k++) { const lf = new THREE.Mesh(leafGeo('long'), petalMat(f.pal[2])); const a = k / 10 * TAU; lf.scale.setScalar(R * 0.42); lf.position.set(Math.cos(a) * R * 0.8, -top, Math.sin(a) * R * 0.8); lf.rotation.set(0, -a + PI / 2, 0); lf.rotateX(PI / 2 + 0.15); g.add(lf); } break; }
      case 'crystals': { const cm = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(`rgb(${f.pal[2].map(Math.round).join(',')})`), roughness: 0.1, flatShading: true, clearcoat: 1, emissive: new THREE.Color(`rgb(${f.pal[2].map(v => Math.round(v * (0.15 + f.glow * 0.5))).join(',')})`) });
        for (let k = 0; k < 5; k++) { const a = k / 5 * TAU, cg = new THREE.OctahedronGeometry(R * (0.22 + (k % 2) * 0.1), 0); cg.scale(0.6, 1.8, 0.6); const c = new THREE.Mesh(cg, cm); c.position.set(Math.cos(a) * R * 0.35, -top + R * s.h * 0.95, Math.sin(a) * R * 0.35); c.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); g.add(c); } break; }
      case 'calyx': case 'flaps': {
        const n = s.crown === 'flaps' ? 6 : 6;
        for (let k = 0; k < n; k++) { const lf = new THREE.Mesh(leafGeo('long'), leafMat('long', s.crown === 'flaps' ? mix(f.pal[1], [120, 200, 80], 0.5) : leafC)); const a = k / n * TAU; lf.scale.setScalar(R * (s.crown === 'flaps' ? 0.28 : 0.45)); lf.position.set(Math.cos(a) * R * 0.15, -R * 0.05, Math.sin(a) * R * 0.15); lf.rotation.set(0, -a + PI / 2, 0); lf.rotateX(s.crown === 'flaps' ? -0.6 : 1.9); g.add(lf); }
        if (s.crown === 'flaps') { // pointed scale flaps all over the dragonfruit
          for (let k = 0; k < 14; k++) { const a = k * 2.4, yy = -R * s.h * (0.3 + (k % 5) * 0.32); const lf = new THREE.Mesh(leafGeo('long'), leafMat('long', mix(f.pal[1], [140, 210, 90], 0.45))); lf.scale.setScalar(R * 0.3); const rr = R * 0.9 * Math.sin(PI * ((k % 5) * 0.18 + 0.15)); lf.position.set(Math.cos(a) * rr, yy - R * 0.1, Math.sin(a) * rr); lf.rotation.set(0, -a + PI / 2, 0); lf.rotateX(-0.5); g.add(lf); }
        }
        break;
      }
      case 'crown': { // pineapple leaves
        for (let k = 0; k < 16; k++) { const a = k * 2.4, t = k / 16; const lf = new THREE.Mesh(leafGeo('palm'), leafMat('palm', mix(leafC, [70, 110, 60], 0.5))); lf.scale.set(R * 0.35, R * (0.9 + (1 - t) * 0.5), R * 0.35); lf.position.set(0, R * 0.02, 0); lf.rotation.set(0, a, 0); lf.rotateX(0.25 + t * 0.8); g.add(lf); }
        break;
      }
    }
  }

  // ---------- plants ----------
  // stage from progress p (0..1): 0 seed, then sprout, young, flowering, fruit growing, ripe at 1
  function plant(key, p, rnd, took = 0) { // took = how many fruits were already picked off it
    const f = Seeds.fruit(key), s = f.shape, m = mats(), g = new THREE.Group(), r = Seeds.rng(Seeds.hash('plant:' + key + rnd));
    const grow = clamp(p / 0.6, 0, 1), sz = 0.15 + 0.85 * sm(0, 1, grow);
    const leafC = f.leaf.map(v => v * 0.82), lmat = k => leafMat(k, mix(leafC, [50, 80, 34], 0.15 + r() * 0.3));
    const flowers = p > 0.55 && p < 0.92, fruitT = sm(0.75, 1, p);
    const fruits = []; // spots where fruit goes: [x, y, z, hang]
    const tube = (pts, r0, r1, mat) => { const c = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))); const tg = new THREE.TubeGeometry(c, 12, r0, 7, false); const pp = tg.attributes.position; // taper
      for (let i = 0; i < pp.count; i++) { const t = Math.floor(i / 8) / 12; const cp = c.getPointAt(Math.min(1, t)); const k = (r0 + (r1 - r0) * t) / r0; pp.setXYZ(i, cp.x + (pp.getX(i) - cp.x) * k, cp.y + (pp.getY(i) - cp.y) * k, cp.z + (pp.getZ(i) - cp.z) * k); }
      tg.computeVertexNormals(); const me = new THREE.Mesh(tg, mat); me.castShadow = true; g.add(me); return c; };
    const addLeaf = (kind, pos, dir, scale) => { const lf = new THREE.Mesh(leafGeo(kind), lmat(kind)); lf.position.set(...pos); lf.scale.setScalar(scale); lf.lookAt(lf.position.clone().add(new THREE.Vector3(...dir))); lf.rotateX(PI / 2); lf.rotateY(r() * 6); lf.castShadow = true; g.add(lf); };
    const addFlower = pos => { const pm = petalMat(mix(f.pal[1], [255, 250, 240], 0.55)), cm = petalMat(f.pal[2]); for (let k = 0; k < 5; k++) { const pe = new THREE.Mesh(leafGeo('round'), pm); pe.scale.setScalar(0.022); pe.position.set(...pos); pe.rotation.set(0, k / 5 * TAU, 0); pe.rotateX(1.25); g.add(pe); } const c = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), cm); c.position.set(...pos); g.add(c); };
    if (p < 0.08) { // a little mound with the seed showing
      const mnd = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 6, 0, TAU, 0, PI / 2), new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 1 })); mnd.scale.y = 0.35; g.add(mnd);
      const sd = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), petalMat(f.pal[0])); sd.scale.set(1, 0.6, 0.8); sd.position.set(0.02, 0.035, 0); g.add(sd);
      return g;
    }
    if (p < 0.3) { // sprout: a stalk and two seed leaves
      const h = 0.05 + (p - 0.08) / 0.22 * 0.14; tube([[0, 0, 0], [0.01, h * 0.6, 0], [0, h, 0.01]], 0.006, 0.004, m.stem);
      addLeaf('round', [0, h, 0.01], [1, 0.6, 0], 0.035 + p * 0.1); addLeaf('round', [0, h, 0.01], [-1, 0.6, 0], 0.035 + p * 0.1);
      return g;
    }
    const style = s.plant;
    if (style === 'tree') { // a small fruit tree with a few branches
      const H = 1.35 * sz, trunk = tube([[0, 0, 0], [0.03, H * 0.4, 0.01], [-0.02, H * 0.75, 0]], 0.05 * sz + 0.01, 0.025 * sz + 0.006, m.bark);
      const nb = 5;
      for (let k = 0; k < nb; k++) {
        const a = k / nb * TAU + r() * 0.6, y0 = H * (0.5 + k * 0.08), L = (0.35 + r() * 0.2) * sz;
        const end = [Math.cos(a) * L, y0 + L * 0.55, Math.sin(a) * L];
        tube([[0, y0, 0], [end[0] * 0.5, y0 + L * 0.35, end[2] * 0.5], end], 0.018 * sz + 0.004, 0.008 * sz + 0.002, m.bark);
        for (let j = 0; j < 13; j++) { const t = 0.3 + r() * 0.8; addLeaf('broad', [end[0] * t + (r() - 0.5) * 0.12, end[1] * (0.9 + t * 0.12) + (r() - 0.3) * 0.1, end[2] * t + (r() - 0.5) * 0.12], [Math.cos(a) + (r() - 0.5), 0.5 + r(), Math.sin(a) + (r() - 0.5)], 0.075 * sz + 0.02); }
        fruits.push([end[0] * 0.75, end[1] * 0.96 - 0.04, end[2] * 0.75, 1]); if (k % 2 === 0) fruits.push([end[0] * 0.45, end[1] * 0.9 - 0.06, end[2] * 0.45, 1]);
        if (flowers) addFlower([end[0] * 0.85, end[1] + 0.02, end[2] * 0.85]);
      }
      for (let j = 0; j < 18; j++) addLeaf('broad', [(r() - 0.5) * 0.35, H * (0.85 + r() * 0.25), (r() - 0.5) * 0.25], [r() - 0.5, 1, r() - 0.5], 0.06 * sz + 0.02);
    } else if (style === 'bush') { // a round leafy bush
      const R = 0.32 * sz;
      for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + r() * 0.4, L = R * (0.8 + r() * 0.4); tube([[0, 0, 0], [Math.cos(a) * L * 0.4, L * 0.7, Math.sin(a) * L * 0.4], [Math.cos(a) * L, L * 1.1, Math.sin(a) * L]], 0.01 * sz + 0.003, 0.004, m.stem); }
      for (let j = 0; j < 70; j++) { const a = r() * TAU, el = r() * 1.2, rr = R * (0.7 + r() * 0.5); const pos = [Math.cos(a) * Math.cos(el) * rr, R * 0.45 + Math.sin(el) * rr * 0.9, Math.sin(a) * Math.cos(el) * rr]; addLeaf(s.skin === 'seeds' ? 'round' : 'broad', pos, [pos[0], pos[1] - R * 0.2, pos[2]], 0.05 * sz + 0.015); }
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.3; fruits.push([Math.cos(a) * R * 1.0, R * (0.55 + (k % 2) * 0.3), Math.sin(a) * R * 1.0, 1]); if (flowers) addFlower([Math.cos(a) * R * 1.05, R * (0.7 + (k % 2) * 0.3), Math.sin(a) * R * 1.05]); }
    } else if (style === 'vine') {
      if (s.ground) { // runners along the soil with big leaves; the fruit rests on the soil
        for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + r(), L = 0.55 * sz; const pts = []; for (let j = 0; j <= 5; j++) { const t = j / 5; pts.push([Math.cos(a + Math.sin(t * 4) * 0.3) * L * t, 0.02 + Math.sin(t * PI) * 0.04, Math.sin(a + Math.sin(t * 4) * 0.3) * L * t]); } tube(pts, 0.012, 0.006, m.stem);
          for (let j = 1; j <= 5; j++) { const t = j / 5, q = pts[j]; addLeaf('round', [q[0], 0.03, q[2]], [Math.cos(a + 1.2), 1.4, Math.sin(a + 1.2)], 0.08 * sz + 0.02); if (flowers && j === 3) addFlower([q[0], 0.08, q[2]]); }
          if (k < 2) fruits.push([Math.cos(a + 0.5) * L * 0.55, 0, Math.sin(a + 0.5) * L * 0.55, 0]); }
      } else { // a climbing vine on its own: a few curling stems that hold each other up, fruit hanging off their tips
        const H = 0.95 * sz, ns = 3;
        for (let k = 0; k < ns; k++) {
          const a0 = k / ns * TAU + r() * 0.5, pts = [];
          for (let j = 0; j <= 12; j++) { const t = j / 12, a = a0 + t * 5.5; pts.push([Math.cos(a) * (0.05 + t * 0.07) + Math.cos(a0) * t * 0.12, t * H * (0.85 + k * 0.08), Math.sin(a) * (0.05 + t * 0.07) + Math.sin(a0) * t * 0.12]); }
          tube(pts, 0.014, 0.006, m.stemBrown);
          // little coiled tendrils off the stem
          for (let j = 0; j < 3; j++) { const q = pts[3 + j * 3], tp = []; for (let i = 0; i <= 8; i++) { const t = i / 8, a = t * 9 + j; tp.push([q[0] + Math.cos(a) * 0.025 * (1 - t) + Math.cos(a0) * t * 0.06, q[1] + t * 0.05, q[2] + Math.sin(a) * 0.025 * (1 - t) + Math.sin(a0) * t * 0.06]); } tube(tp, 0.003, 0.0015, m.stem); }
          for (let j = 0; j < 9; j++) { const q = pts[2 + Math.floor(r() * 10)]; addLeaf('round', [q[0] + (r() - 0.5) * 0.05, q[1], q[2] + (r() - 0.5) * 0.05], [Math.cos(a0) + r() - 0.5, 0.6 + r() * 0.5, Math.sin(a0) + r() - 0.5], 0.07 * sz + 0.02); }
          const tip = pts[12]; fruits.push([tip[0] * 1.15, tip[1] - 0.04, tip[2] * 1.15, 1]);
          if (flowers) addFlower([tip[0], tip[1] + 0.02, tip[2]]);
        }
      }
    } else { // stalk: a thick stem with long leaves at the top; fruit hangs beneath them (pineapple sits on its rosette)
      if (s.crown === 'crown') {
        for (let k = 0; k < 22; k++) { const a = k * 2.4, t = k / 22; addLeaf('palm', [0, 0.02, 0], [Math.cos(a) * (1.2 - t * 0.6), 1, Math.sin(a) * (1.2 - t * 0.6)], 0.14 * sz + 0.04); }
        const st = tube([[0, 0, 0], [0, 0.22 * sz, 0]], 0.02, 0.016, m.stem); fruits.push([0, 0.22 * sz, 0, 2]);
      } else {
        const H = 1.45 * sz; tube([[0, 0, 0], [0.02, H * 0.5, 0], [0, H, 0.02]], 0.055 * sz + 0.01, 0.035 * sz + 0.006, s.crown === 'flaps' ? m.stem : m.bark);
        for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + r() * 0.3; addLeaf(s.crown === 'flaps' ? 'long' : 'palm', [0, H, 0], [Math.cos(a), 0.35 + r() * 0.5, Math.sin(a)], 0.24 * sz + 0.05); }
        const n = s.cl > 1 ? 2 : 3; for (let k = 0; k < n; k++) { const a = k / n * TAU + 0.5; fruits.push([Math.cos(a) * 0.08, H * 0.88, Math.sin(a) * 0.08, 1]); }
        if (flowers) addFlower([0.06, H * 0.9, 0]);
      }
    }
    g.userData.nFruit = fruits.length;
    if (fruitT > 0) for (const q of fruits.slice(Math.min(took, fruits.length))) {
      const o = object(key, { hang: q[3] === 1 }); o.scale.setScalar(0.25 + 0.75 * fruitT);
      if (q[3] === 2) { o.rotation.z = PI; o.position.set(q[0], q[1] + (o.children[0] ? 0 : 0), q[2]); const b = parts(key).geo.boundingBox; o.position.y = q[1] + (b.max.y - b.min.y) * o.scale.y; }
      else if (q[3] === 0) { const b = parts(key).geo.boundingBox; o.position.set(q[0], (s.h > 1.4 ? (b.max.x - b.min.x) / 2 : -b.min.y) * o.scale.y, q[2]); if (!(s.h > 1.4)) o.children[0].position.y = 0; }
      else o.position.set(q[0], q[1], q[2]);
      o.rotation.y = r() * TAU; g.add(o); g.userData.ripe = p >= 1; o.traverse(c => { if (c.userData.live) live.add(c); });
    }
    return g;
  }
  // a statue of a fruit: the fruit carved big in marble, on a stone plinth with a brass plate
  let marble = null;
  function statue(key) {
    if (!marble) { const nz = Tex.makeNoise(7, 8), nz2 = Tex.makeNoise(8, 16); const t = Tex.tex(Tex.paint(256, 256, (x, y) => { const v = Math.pow(Math.abs(Math.sin(x / 256 * 6.28 * 2 + nz(x / 32, y / 32) * 5)), 0.25), c = 196 + v * 44 + (nz2(x / 16, y / 16) - 0.5) * 14; return [c, c - 3, c - 9]; })); marble = { stone: new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.32, clearcoat: 0.4, clearcoatRoughness: 0.3 }), plinth: new THREE.MeshStandardMaterial({ map: t, color: 0x6e6a64, roughness: 0.85 }), brass: new THREE.MeshStandardMaterial({ color: 0xc8a050, roughness: 0.3, metalness: 0.9 }) }; }
    const g = new THREE.Group(), o = display(key);
    const sp = []; o.traverse(c => { if (c.isSprite || c.isPoints || (c.material && c.material.alphaMap)) sp.push(c); if (c.isMesh) { c.material = marble.stone; c.castShadow = true; } }); sp.forEach(c => c.parent.remove(c));
    g.add(o); { const bx = new THREE.Box3().setFromObject(o), sz = bx.getSize(new THREE.Vector3()), k = Math.min(1.15 / sz.y, 0.95 / Math.max(sz.x, sz.z)); o.scale.setScalar(k); o.updateMatrixWorld(true); const b2 = new THREE.Box3().setFromObject(o); o.position.y = 0.63 - b2.min.y; o.position.x -= (b2.min.x + b2.max.x) / 2; o.position.z -= (b2.min.z + b2.max.z) / 2; }
    const pl = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.9), marble.plinth); pl.position.y = 0.275; pl.castShadow = pl.receiveShadow = true; g.add(pl);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 1.0), marble.plinth); cap.position.y = 0.59; g.add(cap);
    const pt = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.02), marble.brass); pt.position.set(0, 0.3, 0.455); g.add(pt);
    g.userData.statue = true; return g;
  }
  // a fruit on its own, sitting upright and centred, for pictures and the discovery card
  function display(key) {
    const o = object(key, { upright: true }), box = new THREE.Box3().setFromObject(o), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
    o.position.sub(c); const g = new THREE.Group(); g.add(o); g.userData.size = Math.max(sz.x, sz.y, sz.z); return g;
  }
  // free a plant's own shapes (the shared leaf and fruit shapes stay)
  function dispose(g) { g.traverse(o => { if (o.userData.live) live.delete(o); if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); }); }
  return { parts, object, plant, display, statue, skin, dispose, tickLive };
})();
