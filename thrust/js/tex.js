// Mimic Planets textures (the base painters are shared with Cosmic Coaster and Star Garden): every texture is painted
// here at load on small canvases (no image files).
// Each surface gets a colour map and most get a bump map so light catches grain, cracks and soil clods.
const Tex = (() => {
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function makeNoise(seed, n) { // tileable value noise on an n x n lattice
    const r = rng(seed), g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = r();
    return (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const a = ((xi % n) + n) % n, b = ((yi % n) + n) % n, a1 = (a + 1) % n, b1 = (b + 1) % n;
      const v00 = g[b * n + a], v10 = g[b * n + a1], v01 = g[b1 * n + a], v11 = g[b1 * n + a1];
      const top = v00 + (v10 - v00) * sx; return top + ((v01 + (v11 - v01) * sx) - top) * sy;
    };
  }
  // tileable fractal noise on a w x h grid (0..1); base = lattice cells across the width
  function fbm(w, h, seed, base, oct, gain) {
    const out = new Float32Array(w * h); let amp = 1, tot = 0, f = base;
    for (let o = 0; o < oct; o++) {
      const fy = Math.max(1, Math.round(f * h / w)), nz = makeNoise(seed + o * 977, Math.max(f, fy));
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * w + x] += nz(x / w * f, y / h * fy) * amp;
      tot += amp; amp *= gain; f *= 2;
    }
    for (let i = 0; i < out.length; i++) out[i] /= tot;
    return out;
  }
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  function tex(c, rep, srgb = true) {
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    if (srgb) t.encoding = THREE.sRGBEncoding; if (rep) t.repeat.set(rep, rep); return t;
  }
  function grey(w, h, f) { const c = canvas(w, h), x = c.getContext('2d'), im = x.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = clamp(f[i] * 255, 0, 255); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); return c; }
  function paint(w, h, fn) { // fn(x, y, i) -> [r,g,b]
    const c = canvas(w, h), x = c.getContext('2d'), im = x.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) { const i = y * w + X, p = fn(X, y, i); im.data[i * 4] = p[0]; im.data[i * 4 + 1] = p[1]; im.data[i * 4 + 2] = p[2]; im.data[i * 4 + 3] = p[3] == null ? 255 : p[3]; }
    x.putImageData(im, 0, 0); return c;
  }
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  // garden soil: dark crumbly earth with clods, little stones and bits of straw
  function soil(seed = 11) {
    const S = 256, n1 = fbm(S, S, seed, 4, 5, 0.55), n2 = fbm(S, S, seed + 50, 32, 3, 0.6), r = rng(seed);
    const bump = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) bump[i] = n1[i] * 0.5 + n2[i] * 0.5;
    const pebbles = []; for (let k = 0; k < 70; k++) pebbles.push([r() * S, r() * S, 1.5 + r() * 3.5, 0.5 + r() * 0.5]);
    const col = paint(S, S, (x, y, i) => {
      let c = mix([46, 32, 22], [88, 64, 44], clamp(n1[i] * 1.6 - 0.3, 0, 1));
      c = mix(c, [30, 21, 15], clamp((0.5 - n2[i]) * 2.2, 0, 0.7));
      for (const p of pebbles) { let dx = Math.abs(x - p[0]); dx = Math.min(dx, S - dx); let dy = Math.abs(y - p[1]); dy = Math.min(dy, S - dy); const d = Math.hypot(dx, dy) / p[2]; if (d < 1) { c = mix(c, [120 * p[3] + 40, 110 * p[3] + 36, 96 * p[3] + 30], 0.9 * (1 - d * d)); bump[i] += 0.5 * (1 - d * d); } }
      return c;
    });
    const x = col.getContext('2d'); x.lineCap = 'round';
    for (let k = 0; k < 40; k++) { x.strokeStyle = `rgba(${170 + r() * 40},${140 + r() * 30},${70 + r() * 20},${0.35 + r() * 0.3})`; x.lineWidth = 0.8 + r() * 0.8; const a = r() * 6.28, L = 4 + r() * 9, px = r() * S, py = r() * S; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * L, py + Math.sin(a) * L); x.stroke(); }
    return { map: tex(col), bump: tex(grey(S, S, bump), 0, false) };
  }
  // planks: wood grain along x, board seams, knots
  function wood(seed = 3, base = [128, 88, 52], boards = 4) {
    const W = 256, H = 256, r = rng(seed), g = fbm(W, H, seed, 2, 4, 0.5), fine = fbm(W, H, seed + 9, 64, 2, 0.5);
    const bump = new Float32Array(W * H), tones = []; for (let b = 0; b < boards; b++) tones.push(0.82 + r() * 0.3);
    const knots = []; for (let k = 0; k < 5; k++) knots.push([r() * W, r() * H, 4 + r() * 6]);
    const col = paint(W, H, (x, y, i) => {
      const bh = H / boards, b = Math.floor(y / bh), yy = y - b * bh;
      let gy = y + g[i] * 26; for (const k of knots) { const dx = x - k[0], dy = y - k[1], d = Math.hypot(dx * 0.35, dy); if (d < k[2] * 3) gy += (k[2] * 3 - d) * 1.4 * Math.sign(dy || 1); }
      const ring = 0.5 + 0.5 * Math.sin(gy * 0.55 + Math.sin(x * 0.02 + b) * 2);
      let t = tones[b] * (0.86 + ring * 0.16 + (fine[i] - 0.5) * 0.18);
      let c = base.map(v => v * t);
      for (const k of knots) { const d = Math.hypot((x - k[0]) * 0.9, y - k[1]); if (d < k[2]) c = mix(c, base.map(v => v * 0.45), 1 - d / k[2]); }
      const seam = yy < 1.5 || yy > bh - 1.5; if (seam) c = c.map(v => v * 0.45);
      bump[i] = seam ? 0 : 0.6 + ring * 0.15 + fine[i] * 0.2;
      return c;
    });
    return { map: tex(col), bump: tex(grey(W, H, bump), 0, false) };
  }
  // tree bark: vertical ridges and cracks
  function bark(seed = 5) {
    const W = 128, H = 256, n = fbm(W, H, seed, 6, 4, 0.55), v = fbm(W, H, seed + 3, 3, 3, 0.5), bump = new Float32Array(W * H);
    const col = paint(W, H, (x, y, i) => {
      const ridge = Math.abs(Math.sin((x + v[i] * 40) * 0.3)); const d = Math.pow(ridge, 0.6) * 0.7 + n[i] * 0.3;
      bump[i] = d; const c = mix([42, 30, 22], [112, 86, 62], d); return c;
    });
    return { map: tex(col), bump: tex(grey(W, H, bump), 0, false) };
  }
  // flagstones for the paths
  function stones(seed = 21) {
    const S = 256, r = rng(seed), pts = []; for (let k = 0; k < 14; k++) pts.push([r() * S, r() * S, 0.75 + r() * 0.35]);
    const n = fbm(S, S, seed, 8, 4, 0.55), bump = new Float32Array(S * S);
    const col = paint(S, S, (x, y, i) => {
      let d1 = 1e9, d2 = 1e9, t = 1;
      for (const p of pts) { let dx = Math.abs(x - p[0]); dx = Math.min(dx, S - dx); let dy = Math.abs(y - p[1]); dy = Math.min(dy, S - dy); const d = Math.hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d; t = p[2]; } else if (d < d2) d2 = d; }
      const edge = d2 - d1, gap = edge < 4; bump[i] = gap ? 0.1 : 0.6 + n[i] * 0.4 - (edge < 9 ? (9 - edge) * 0.03 : 0);
      if (gap) return mix([48, 52, 34], [70, 80, 44], n[i]);
      return [150, 146, 136].map((v, j) => v * t * (0.8 + n[i] * 0.35) + (j === 0 ? 6 : 0));
    });
    return { map: tex(col), bump: tex(grey(S, S, bump), 0, false) };
  }
  // short mossy grass seen from above
  function moss(seed = 31) {
    const S = 256, n = fbm(S, S, seed, 4, 5, 0.55), f = fbm(S, S, seed + 7, 64, 2, 0.6), bump = new Float32Array(S * S);
    const col = paint(S, S, (x, y, i) => { bump[i] = f[i] * 0.7 + n[i] * 0.3; return mix(mix([38, 62, 30], [92, 118, 52], n[i]), [24, 40, 22], clamp((0.45 - f[i]) * 2, 0, 0.6)); });
    const x = col.getContext('2d'), r = rng(seed);
    for (let k = 0; k < 900; k++) { const px = r() * S, py = r() * S; x.strokeStyle = `rgba(${110 + r() * 60},${140 + r() * 50},${60 + r() * 30},${0.25 + r() * 0.3})`; x.lineWidth = 0.7; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 3, py - 2 - r() * 4); x.stroke(); }
    return { map: tex(col), bump: tex(grey(S, S, bump), 0, false) };
  }
  // asteroid rock (the island's underside)
  function rock(seed = 41) {
    const S = 256, n = fbm(S, S, seed, 4, 6, 0.55), c2 = fbm(S, S, seed + 4, 16, 3, 0.5), bump = new Float32Array(S * S);
    const col = paint(S, S, (x, y, i) => { const cr = Math.abs(c2[i] - 0.5) < 0.03 ? 1 : 0; bump[i] = n[i] - cr * 0.3; return mix([58, 52, 50], [128, 116, 104], n[i]).map(v => v * (1 - cr * 0.4)); });
    return { map: tex(col), bump: tex(grey(S, S, bump), 0, false) };
  }
  // brushed brass and painted metal for the machines
  function metal(base = [176, 140, 70], seed = 51, scratch = 0.6) {
    const S = 128, n = fbm(S, S, seed, 2, 3, 0.5), r = rng(seed);
    const col = paint(S, S, (x, y, i) => base.map(v => v * (0.82 + n[i] * 0.3)));
    const x = col.getContext('2d'); for (let k = 0; k < 120 * scratch; k++) { x.strokeStyle = `rgba(255,255,255,${0.04 + r() * 0.08})`; x.lineWidth = 0.6; const px = r() * S, py = r() * S; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 6 + r() * 20, py + (r() - 0.5) * 2); x.stroke(); }
    return { map: tex(col) };
  }
  // the night sky: nebula clouds and stars, an equirectangular picture for a big sphere
  // the space sky: a wide river of glowing nebula (violet, rose, teal and gold, with bright cores and dark dust
  // lanes), a far spiral galaxy, and thousands of stars, the bright ones with soft halos and little spikes
  function sky(seed = 61, big = false) {
    const W = big ? 4096 : 2048, H = W / 2, c = canvas(W, H), x = c.getContext('2d'), r = rng(seed);
    const w = 768, h = 384, a = fbm(w, h, seed, 3, 7, 0.55), b = fbm(w, h, seed + 9, 5, 6, 0.55), d = fbm(w, h, seed + 21, 9, 5, 0.55), e = fbm(w, h, seed + 33, 4, 6, 0.6), f2 = fbm(w, h, seed + 47, 14, 4, 0.5);
    const S = W / 2048;
    const small = paint(w, h, (X, Y, i) => {
      const lat = Y / h, wav = Math.sin(X / w * 6.283) * 0.12 + Math.sin(X / w * 6.283 * 2 + 1) * 0.04;
      const band = Math.exp(-Math.pow((lat - 0.5 + wav) / 0.17, 2)), wide = Math.exp(-Math.pow((lat - 0.5 + wav) / 0.32, 2));
      const neb = clamp((a[i] - 0.4) * 2.3, 0, 1) * (0.2 + band * 0.95), neb2 = clamp((b[i] - 0.48) * 2.6, 0, 1) * (0.15 + band), neb3 = clamp((e[i] - 0.52) * 3, 0, 1) * wide;
      let col = mix([3, 4, 12], [10, 8, 26], wide);
      col = mix(col, [96, 34, 120], neb * 0.85);           // violet
      col = mix(col, [26, 110, 140], neb2 * 0.6);          // teal
      col = mix(col, [210, 90, 140], clamp(neb * neb2 * 2.4, 0, 0.6)); // rose where they meet
      col = mix(col, [40, 60, 150], neb3 * 0.45);          // a faint blue veil further out
      const core = clamp((a[i] + b[i] - 1.18) * 4, 0, 1) * band; col = mix(col, [255, 214, 170], core * 0.7); // glowing cores
      const dust = clamp((d[i] - 0.53) * 3.2, 0, 1) * band * (0.6 + f2[i] * 0.6); col = col.map(v => v * (1 - dust * 0.75));
      return col;
    });
    x.imageSmoothingEnabled = true; x.drawImage(small, 0, 0, W, H);
    // a far spiral galaxy, drawn arm by arm out of tiny dots
    { const gx = W * 0.72, gy = H * 0.3, R = 70 * S, tilt = 0.45;
      const g0 = x.createRadialGradient(gx, gy, 0, gx, gy, R * 0.5); g0.addColorStop(0, 'rgba(255,236,200,0.9)'); g0.addColorStop(1, 'rgba(255,200,160,0)'); x.fillStyle = g0; x.beginPath(); x.ellipse(gx, gy, R * 0.5, R * 0.5 * tilt, 0.4, 0, 6.283); x.fill();
      for (let k = 0; k < 2600; k++) { const arm = k % 2, t = r(), ang = t * 9 + arm * Math.PI + (r() - 0.5) * 0.5, rad = t * R; const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad * tilt; const ca = Math.cos(0.4), sa = Math.sin(0.4);
        x.fillStyle = t < 0.3 ? `rgba(255,230,200,${0.5 * (1 - t)})` : `rgba(${150 + r() * 60},${170 + r() * 60},255,${0.45 * (1 - t)})`; x.fillRect(gx + px * ca - py * sa, gy + px * sa + py * ca, S * (0.8 + r()), S * (0.8 + r())); } }
    for (let k = 0; k < 5200 * S * S; k++) { // stars, more along the band
      const px = r() * W; let py = r() * H; if (r() < 0.5) py = H * (0.5 + (r() + r() + r() - 1.5) * 0.17 + Math.sin(px / W * 6.283) * 0.12);
      const m = Math.pow(r(), 9), sz = (0.28 + m * 1.3) * S, t = r();
      const cc = t < 0.14 ? [255, 206, 160] : t < 0.3 ? [170, 196, 255] : t < 0.34 ? [255, 160, 150] : [255, 255, 255];
      x.fillStyle = `rgba(${cc},${0.3 + m * 0.7})`; x.beginPath(); x.arc(px, py, sz, 0, 6.283); x.fill();
      if (m > 0.5) { const g = x.createRadialGradient(px, py, 0, px, py, sz * 4); g.addColorStop(0, `rgba(${cc},0.4)`); g.addColorStop(1, `rgba(${cc},0)`); x.fillStyle = g; x.fillRect(px - sz * 4, py - sz * 4, sz * 8, sz * 8); }
      if (m > 2) { x.strokeStyle = `rgba(${cc},0.35)`; x.lineWidth = 0.7 * S; x.beginPath(); x.moveTo(px - sz * 9, py); x.lineTo(px + sz * 9, py); x.moveTo(px, py - sz * 9); x.lineTo(px, py + sz * 9); x.stroke(); }
    }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
  }
  // a grey cratered moon
  function moon(seed = 81) {
    const W = 512, H = 256, n = fbm(W, H, seed, 8, 5, 0.55), r = rng(seed), c = paint(W, H, (X, Y, i) => { const v = 120 + n[i] * 90; return [v, v - 4, v - 10]; }), x = c.getContext('2d');
    for (let k = 0; k < 90; k++) { const px = r() * W, py = 20 + r() * (H - 40), rr = 2 + Math.pow(r(), 3) * 22; const g = x.createRadialGradient(px - rr * 0.2, py - rr * 0.2, 0, px, py, rr); g.addColorStop(0, 'rgba(40,36,34,0.45)'); g.addColorStop(0.75, 'rgba(60,56,50,0.25)'); g.addColorStop(0.9, 'rgba(230,224,210,0.35)'); g.addColorStop(1, 'rgba(230,224,210,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(px, py, rr, rr * 0.9, 0, 0, 6.283); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  // a banded gas giant and its ring
  function planet(seed = 71) {
    const W = 512, H = 256, n = fbm(W, H, seed, 6, 5, 0.55), r = rng(seed);
    const bands = []; for (let k = 0; k < 14; k++) bands.push([r(), [180 + r() * 60, 130 + r() * 60, 90 + r() * 50]]);
    const col = paint(W, H, (x, y, i) => {
      const lat = y / H + (n[i] - 0.5) * 0.06 + Math.sin(x / W * 6.283 * 3 + y * 0.05) * 0.008;
      const k = Math.floor(clamp(lat, 0, 0.999) * bands.length), k2 = Math.min(bands.length - 1, k + 1), f = lat * bands.length - k;
      let c = mix(bands[k][1], bands[k2][1], Math.pow(f, 3)); c = c.map(v => v * (0.85 + n[i] * 0.25));
      const spot = Math.hypot((x - W * 0.3) / 26, (y - H * 0.62) / 12); if (spot < 1) c = mix(c, [200, 110, 70], (1 - spot) * 0.8);
      return c;
    });
    const ring = canvas(512, 8), rx = ring.getContext('2d');
    for (let i = 0; i < 512; i++) { const t = i / 512, a = clamp(0.25 + 0.55 * Math.abs(Math.sin(t * 40 + Math.sin(t * 9) * 2)) - (Math.abs(t - 0.62) < 0.025 ? 0.7 : 0), 0, 1) * Math.sin(t * Math.PI); rx.fillStyle = `rgba(${200 + t * 30},${180 + t * 20},${150},${a})`; rx.fillRect(i, 0, 1, 8); }
    const rt = new THREE.CanvasTexture(ring); rt.encoding = THREE.sRGBEncoding;
    return { map: tex(col), ring: rt };
  }
  // a hand-lettered sign: dark painted board, cream letters
  function sign(text, w = 512, h = 128, bg = '#2e3b30', fg = '#efe4c4') {
    const c = canvas(w, h), x = c.getContext('2d'), r = rng(7);
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    for (let k = 0; k < 400; k++) { x.fillStyle = `rgba(0,0,0,${r() * 0.12})`; x.fillRect(r() * w, r() * h, 1 + r() * 30, 1); }
    x.strokeStyle = 'rgba(239,228,196,0.55)'; x.lineWidth = 4; x.strokeRect(10, 10, w - 20, h - 20);
    x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `600 ${Math.round(h * 0.42)}px Georgia, "Times New Roman", serif`;
    x.fillText(text, w / 2, h / 2 + 2);
    // worn paint
    x.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 260; k++) { x.fillStyle = `rgba(0,0,0,${r() * 0.5})`; x.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2); }
    x.globalCompositeOperation = 'destination-over'; x.fillStyle = bg; x.fillRect(0, 0, w, h);
    return tex(c);
  }
  // leaves: drawn shape with a midrib and side veins, on transparent
  function leaf(kind = 'broad', seed = 81) {
    const W = 128, H = 256, c = canvas(W, H), x = c.getContext('2d'), r = rng(seed);
    const shapes = { broad: [0.46, 0.55], long: [0.22, 0.5], round: [0.5, 0.45], palm: [0.16, 0.5] }, [wd, mid] = shapes[kind] || shapes.broad;
    x.translate(W / 2, H);
    const path = () => { x.beginPath(); x.moveTo(0, -4); x.bezierCurveTo(W * wd * 1.25, -H * mid * 0.6, W * wd * 0.9, -H * 0.85, 0, -H + 4); x.bezierCurveTo(-W * wd * 0.9, -H * 0.85, -W * wd * 1.25, -H * mid * 0.6, 0, -4); x.closePath(); };
    path(); const g = x.createLinearGradient(-W / 2, 0, W / 2, 0); g.addColorStop(0, '#9ccf86'); g.addColorStop(0.5, '#d4f0bc'); g.addColorStop(1, '#8cc07a'); x.fillStyle = g; x.fill();
    x.save(); path(); x.clip();
    for (let k = 0; k < 600; k++) { x.fillStyle = `rgba(${r() < 0.5 ? '40,70,30' : '230,250,210'},${r() * 0.08})`; x.fillRect((r() - 0.5) * W, -r() * H, 2 + r() * 6, 2 + r() * 6); }
    x.strokeStyle = 'rgba(240,255,220,0.75)'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, -2); x.quadraticCurveTo(2, -H * 0.5, 0, -H + 8); x.stroke();
    x.lineWidth = 1.4; x.strokeStyle = 'rgba(235,252,215,0.55)';
    for (let k = 1; k < 11; k++) { const y = -H * k / 12; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, y); x.quadraticCurveTo(s * W * 0.16, y - 10, s * W * wd * 0.95, y - 26 - k); x.stroke(); } }
    x.restore();
    x.strokeStyle = 'rgba(40,70,30,0.5)'; x.lineWidth = 1.5; path(); x.stroke();
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  // a soft round glow for sprites
  function glow(col = '255,240,200') {
    const c = canvas(128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, `rgba(${col},1)`); g.addColorStop(0.25, `rgba(${col},0.45)`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  // seed drawer fronts for the storage booth: rows of small drawers with brass pulls and label cards
  function drawers(seed = 91) {
    const W = 512, H = 512, c = canvas(W, H), x = c.getContext('2d'), r = rng(seed), wd = wood(seed, [120, 80, 48], 8);
    x.drawImage(wd.map.image, 0, 0, W, H);
    const cols = 8, rows = 8, cw = W / cols, ch = H / rows;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const X = i * cw, Y = j * ch;
      x.fillStyle = 'rgba(20,10,4,0.75)'; x.fillRect(X, Y, cw, 3); x.fillRect(X, Y, 3, ch);
      x.fillStyle = `rgba(255,230,190,${0.05 + r() * 0.06})`; x.fillRect(X + 4, Y + 4, cw - 8, ch - 8);
      x.fillStyle = '#efe6cc'; x.fillRect(X + cw * 0.22, Y + ch * 0.18, cw * 0.56, ch * 0.24);
      x.strokeStyle = '#8a6a30'; x.lineWidth = 2; x.strokeRect(X + cw * 0.22, Y + ch * 0.18, cw * 0.56, ch * 0.24);
      x.strokeStyle = 'rgba(60,50,40,0.7)'; x.lineWidth = 1.2; x.beginPath(); for (let k = 0; k < 2; k++) { const ly = Y + ch * (0.25 + k * 0.08); x.moveTo(X + cw * 0.28, ly); x.lineTo(X + cw * (0.5 + r() * 0.2), ly); } x.stroke();
      const g = x.createRadialGradient(X + cw / 2 - 2, Y + ch * 0.65 - 2, 1, X + cw / 2, Y + ch * 0.65, 8); g.addColorStop(0, '#fff0b0'); g.addColorStop(0.5, '#c8962e'); g.addColorStop(1, '#5a3a10');
      x.fillStyle = g; x.beginPath(); x.arc(X + cw / 2, Y + ch * 0.65, 7, 0, 6.283); x.fill();
    }
    return tex(c);
  }

  // deck plates: grey steel plates with dark seams, rows of bolts, scuffs and worn walk lines; with a bump map
  function plates(seed = 101, base = [118, 122, 130], cells = 4) {
    const S = 512, n = fbm(S, S, seed, 6, 5, 0.55), n2 = fbm(S, S, seed + 5, 24, 3, 0.5), r = rng(seed), cw = S / cells;
    const bump = new Float32Array(S * S).fill(0.6);
    const col = paint(S, S, (x, y, i) => {
      const cx = Math.floor(x / cw), cy = Math.floor(y / cw), tint = 0.92 + ((cx * 7 + cy * 13) % 5) * 0.025;
      const v = tint * (0.86 + n[i] * 0.22 + (n2[i] - 0.5) * 0.08); return base.map(c => c * v);
    });
    const x = col.getContext('2d');
    for (let k = 0; k < 160; k++) { x.strokeStyle = `rgba(${r() < 0.5 ? '255,255,255' : '20,20,24'},${0.04 + r() * 0.07})`; x.lineWidth = 0.5 + r(); const px = r() * S, py = r() * S, a = r() * 6.28, l = 4 + r() * 30; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
    for (let k = 0; k < 40; k++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(30,24,18,0.18)'); g.addColorStop(1, 'rgba(30,24,18,0)'); x.save(); x.translate(r() * S, r() * S); x.scale(10 + r() * 40, 6 + r() * 20); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 6.283); x.fill(); x.restore(); }
    for (let j = 0; j <= cells; j++) { x.fillStyle = 'rgba(14,15,18,0.85)'; x.fillRect(j * cw - 2, 0, 4, S); x.fillRect(0, j * cw - 2, S, 4); x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(j * cw + 2, 0, 1, S); x.fillRect(0, j * cw + 2, S, 1); }
    for (let cy = 0; cy < cells; cy++) for (let cx = 0; cx < cells; cx++) for (const [bx, by] of [[10, 10], [cw - 10, 10], [10, cw - 10], [cw - 10, cw - 10], [cw / 2, 10], [cw / 2, cw - 10], [10, cw / 2], [cw - 10, cw / 2]]) {
      const X = cx * cw + bx, Y = cy * cw + by, g = x.createRadialGradient(X - 1, Y - 1, 0.5, X, Y, 4); g.addColorStop(0, '#e8eaee'); g.addColorStop(0.6, '#7a7e86'); g.addColorStop(1, '#2a2c30'); x.fillStyle = g; x.beginPath(); x.arc(X, Y, 3.6, 0, 6.283); x.fill(); }
    for (let y = 0; y < S; y++) for (let xx = 0; xx < S; xx++) { const mx = xx % cw, my = y % cw; if (mx < 3 || my < 3 || mx > cw - 3 || my > cw - 3) bump[y * S + xx] = 0.15; }
    return { map: tex(col), bump: tex(grey(S, S, bump), 0, false) };
  }
  // yellow and black warning stripes along deck edges, scuffed
  function hazard(seed = 111) {
    const W = 512, H = 64, c = canvas(W, H), x = c.getContext('2d'), r = rng(seed);
    x.fillStyle = '#d8a828'; x.fillRect(0, 0, W, H); x.fillStyle = '#1c1c1e';
    for (let k = -2; k < 18; k++) { x.beginPath(); x.moveTo(k * 32, H); x.lineTo(k * 32 + 16, H); x.lineTo(k * 32 + 16 + H, 0); x.lineTo(k * 32 + H, 0); x.fill(); }
    for (let k = 0; k < 500; k++) { x.fillStyle = `rgba(${r() < 0.6 ? '60,56,50' : '240,230,200'},${r() * 0.25})`; x.fillRect(r() * W, r() * H, 1 + r() * 8, 1 + r() * 2); }
    return tex(c);
  }
  // a lit sign: dark glass board with glowing letters (used with emissiveMap)
  function lit(text, w = 1024, h = 192, fg = '#9ff4ff', sub = '') {
    const c = canvas(w, h), x = c.getContext('2d');
    x.fillStyle = '#05070c'; x.fillRect(0, 0, w, h);
    x.strokeStyle = fg; x.globalAlpha = 0.5; x.lineWidth = 3; x.strokeRect(8, 8, w - 16, h - 16); x.globalAlpha = 1;
    let fs = Math.round(h * (sub ? 0.4 : 0.5)); x.font = `600 ${fs}px "Segoe UI", Roboto, Arial, sans-serif`; while (x.measureText(text).width > w - 60 && fs > 12) x.font = `600 ${--fs}px "Segoe UI", Roboto, Arial, sans-serif`;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = fg; x.shadowBlur = h * 0.08; x.fillStyle = fg; x.fillText(text, w / 2, sub ? h * 0.4 : h / 2 + 2);
    if (sub) { x.shadowBlur = 0; x.font = `400 ${Math.round(h * 0.18)}px "Segoe UI", Roboto, Arial, sans-serif`; x.globalAlpha = 0.85; x.fillText(sub, w / 2, h * 0.76); }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
  }

  // ---------- Mimic Planets ----------
  // ground detail laid over a planet's own colours: painted grain, and strokes that suit the ground
  // (grass tufts, sand ripples, ice cracks, coral pores, cinders, moss). Light grey so the planet's colours show through.
  function grain(kind = 'grass', seed = 201) {
    const S = 512, a = fbm(S, S, seed, 8, 5, 0.55), b = fbm(S, S, seed + 3, 32, 3, 0.5), bump = new Float32Array(S * S);
    const col = paint(S, S, (x, y, i) => { const v = 196 + a[i] * 46 + (b[i] - 0.5) * 30; bump[i] = a[i] * 0.6 + b[i] * 0.4; return [v, v, v]; });
    const g = col.getContext('2d'), r = rng(seed + 11), bc = grey(S, S, bump), bg = bc.getContext('2d');
    const both = f => { f(g, false); f(bg, true); };
    if (kind === 'grass') both((x, isB) => { for (let k = 0; k < 3400; k++) { const px = r() * S, py = r() * S, l = 4 + r() * 9, lean = (r() - 0.5) * 5, s = r(); x.strokeStyle = isB ? `rgba(255,255,255,${0.2 + s * 0.25})` : (s < 0.5 ? `rgba(255,255,236,${0.06 + s * 0.12})` : `rgba(40,46,30,${0.06 + s * 0.1})`); x.lineWidth = 0.8 + r() * 0.9; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + lean * 0.3, py - l * 0.6, px + lean, py - l); x.stroke(); } });
    if (kind === 'sand') both((x, isB) => { for (let k = 0; k < 90; k++) { const py = r() * S, amp = 2 + r() * 5, fr = 0.02 + r() * 0.03, ph = r() * 6; x.strokeStyle = isB ? 'rgba(255,255,255,0.4)' : `rgba(${r() < 0.5 ? '255,250,230' : '120,96,70'},${0.12 + r() * 0.12})`; x.lineWidth = 1 + r() * 2; x.beginPath(); for (let X = -4; X <= S + 4; X += 6) x.lineTo(X, py + Math.sin(X * fr + ph) * amp); x.stroke(); } for (let k = 0; k < 2600; k++) { x.fillStyle = isB ? 'rgba(255,255,255,0.5)' : `rgba(${r() < 0.5 ? '90,70,50' : '255,245,220'},${0.2 + r() * 0.3})`; x.fillRect(r() * S, r() * S, 1 + r(), 1 + r()); } });
    if (kind === 'ice') both((x, isB) => { for (let k = 0; k < 70; k++) { let px = r() * S, py = r() * S; x.strokeStyle = isB ? 'rgba(0,0,0,0.6)' : `rgba(${r() < 0.6 ? '60,90,120' : '255,255,255'},${0.2 + r() * 0.3})`; x.lineWidth = 0.6 + r() * 1.2; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 8; j++) { px += (r() - 0.5) * 40; py += (r() - 0.5) * 40; x.lineTo(px, py); } x.stroke(); } });
    if (kind === 'coral') both((x, isB) => { for (let k = 0; k < 1800; k++) { const px = r() * S, py = r() * S, rr = 1 + r() * 3.5; x.fillStyle = isB ? 'rgba(0,0,0,0.55)' : `rgba(60,20,30,${0.15 + r() * 0.2})`; x.beginPath(); x.arc(px, py, rr, 0, 6.283); x.fill(); if (!isB) { x.strokeStyle = 'rgba(255,240,230,0.18)'; x.lineWidth = 0.7; x.stroke(); } } });
    if (kind === 'ember') both((x, isB) => { for (let k = 0; k < 160; k++) { let px = r() * S, py = r() * S; x.strokeStyle = isB ? 'rgba(0,0,0,0.7)' : `rgba(20,12,10,${0.3 + r() * 0.3})`; x.lineWidth = 1 + r() * 2; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 5; j++) { px += (r() - 0.5) * 30; py += (r() - 0.5) * 30; x.lineTo(px, py); } x.stroke(); } for (let k = 0; k < 2000; k++) { x.fillStyle = isB ? 'rgba(255,255,255,0.4)' : `rgba(30,24,22,${0.2 + r() * 0.3})`; x.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2); } });
    if (kind === 'moss') both((x, isB) => { for (let k = 0; k < 3200; k++) { const px = r() * S, py = r() * S; x.fillStyle = isB ? `rgba(255,255,255,${0.2 + r() * 0.3})` : `rgba(${r() < 0.5 ? '255,250,255' : '30,20,40'},${0.1 + r() * 0.2})`; x.beginPath(); x.arc(px, py, 0.8 + r() * 2.4, 0, 6.283); x.fill(); } });
    if (kind === 'rock' || kind === 'moon') both((x, isB) => { for (let k = 0; k < (kind === 'moon' ? 160 : 60); k++) { const px = r() * S, py = r() * S, rr = 2 + Math.pow(r(), 3) * 26; const gr = x.createRadialGradient(px, py, rr * 0.4, px, py, rr); gr.addColorStop(0, isB ? 'rgba(0,0,0,0.5)' : 'rgba(40,36,34,0.22)'); gr.addColorStop(0.8, isB ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,0)'); gr.addColorStop(0.92, isB ? 'rgba(255,255,255,0.5)' : 'rgba(255,250,240,0.2)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(px - rr, py - rr, rr * 2, rr * 2); } });
    return { map: tex(col), bump: tex(bc, 0, false) };
  }
  // the inside of a mimic: wet pink-red flesh with darker folds and blue-purple veins
  function flesh(seed = 301, base = [168, 64, 72]) {
    const S = 512, a = fbm(S, S, seed, 6, 6, 0.55), b = fbm(S, S, seed + 5, 18, 4, 0.5), bump = new Float32Array(S * S);
    const col = paint(S, S, (x, y, i) => { const fold = Math.abs(b[i] - 0.5) < 0.04 ? 1 - Math.abs(b[i] - 0.5) / 0.04 : 0; bump[i] = a[i] * 0.7 - fold * 0.35; return mix(mix(base.map(v => v * 0.55), base, a[i]), [255, 170, 170], clamp((a[i] - 0.7) * 1.5, 0, 0.35)).map(v => v * (1 - fold * 0.45)); });
    const g = col.getContext('2d'), r = rng(seed + 9), bc = grey(S, S, bump), bg = bc.getContext('2d');
    for (let k = 0; k < 46; k++) { let px = r() * S, py = r() * S, w = 2.4 + r() * 2.4, ang = r() * 6.283; for (let j = 0; j < 26 && w > 0.4; j++) { const nx = px + Math.cos(ang) * 9, ny = py + Math.sin(ang) * 9; for (const [x, c, lw] of [[g, `rgba(${70 + r() * 30},${40 + r() * 20},${120 + r() * 40},0.55)`, w], [bg, 'rgba(255,255,255,0.8)', w * 1.2]]) { x.strokeStyle = c; x.lineWidth = lw; x.lineCap = 'round'; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); } px = nx; py = ny; ang += (r() - 0.5) * 0.9; w *= 0.93; if (r() < 0.12) ang += (r() < 0.5 ? 1 : -1) * 0.8; } }
    return { map: tex(col), bump: tex(bc, 0, false) };
  }
  // an eyeball: yellowed white with red veins, a coloured iris with fibres and a tall slit pupil, centred on the +y pole
  function eye(seed = 401, iris = [214, 150, 40]) {
    const W = 512, H = 256, r = rng(seed), n = fbm(W, H, seed, 8, 4, 0.5), f = fbm(W, H, seed + 3, 64, 2, 0.5);
    const col = paint(W, H, (X, Y, i) => {
      const lat = Y / H * Math.PI, lon = X / W * Math.PI * 2, px = Math.sin(lat) * Math.cos(lon), pz = Math.sin(lat) * Math.sin(lon), py = Math.cos(lat);
      const d = lat; // angle from the pole
      let c = mix([236, 226, 196], [214, 190, 150], n[i] * 0.8 + d * 0.15);
      if (d < 0.62) { const t = d / 0.62; c = mix(iris.map(v => v * (1.25 - t * 0.6)), iris.map(v => v * 0.5), Math.pow(t, 3)); c = c.map(v => v * (0.75 + f[i] * 0.5)); if (d > 0.56) c = c.map(v => v * 0.35); }
      if (Math.abs(px) < 0.055 + (1 - Math.min(1, d / 0.5)) * 0.05 && d < 0.5 && py > 0) c = [8, 6, 6];
      return c;
    });
    const g = col.getContext('2d');
    for (let k = 0; k < 40; k++) { let x = r() * W, y = H * (0.55 + r() * 0.4); g.strokeStyle = `rgba(${150 + r() * 60},20,20,${0.35 + r() * 0.3})`; g.lineWidth = 0.6 + r() * 1.2; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 8; j++) { x += (r() - 0.5) * 14; y -= 3 + r() * 8; g.lineTo(x, y); } g.stroke(); }
    const t = new THREE.CanvasTexture(col); t.encoding = THREE.sRGBEncoding; return t;
  }
  // bone-like shell plates for the back hatch
  function chitin(seed = 501) {
    const S = 256, a = fbm(S, S, seed, 4, 5, 0.55), b = fbm(S, S, seed + 7, 24, 3, 0.5), bump = new Float32Array(S * S);
    const col = paint(S, S, (x, y, i) => { const pit = b[i] < 0.32 ? 1 : 0; bump[i] = a[i] * 0.7 + b[i] * 0.3 - pit * 0.3; return mix([112, 92, 70], [206, 188, 156], a[i]).map(v => v * (1 - pit * 0.3)); });
    return { map: tex(col), bump: tex(grey(S, S, bump), 0, false) };
  }
  return { grain, flesh, eye, chitin, plates, hazard, lit, rng, fbm, makeNoise, canvas, paint, grey, tex, clamp, soil, wood, bark, stones, moss, rock, metal, sky, moon, planet, sign, leaf, glow, drawers };
})();
