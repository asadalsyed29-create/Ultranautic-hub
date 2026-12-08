// Painted textures, made once at load on small canvases (no image files).
// Each surface gets a colour map, and most also get a bump map so light catches seams, rivets and grit.
const Tex = (() => {
  // ---------- noise ----------
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function makeNoise(seed, n) { // tileable value noise on an n x n lattice
    const r = rng(seed), g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = r();
    return (x, y) => { // x,y in lattice units, wraps
      const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const a = ((xi % n) + n) % n, b = ((yi % n) + n) % n, a1 = (a + 1) % n, b1 = (b + 1) % n;
      const v00 = g[b * n + a], v10 = g[b * n + a1], v01 = g[b1 * n + a], v11 = g[b1 * n + a1];
      return (v00 + (v10 - v00) * sx) + ((v01 + (v11 - v01) * sx) - (v00 + (v10 - v00) * sx)) * sy;
    };
  }
  // fractal noise sampled on a size x size grid, tileable; returns Float32Array 0..1
  function fbm(size, seed, base, oct, gain) {
    const out = new Float32Array(size * size); let amp = 1, tot = 0, f = base;
    for (let o = 0; o < oct; o++) {
      const nz = makeNoise(seed + o * 977, f);
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) out[y * size + x] += nz(x / size * f, y / size * f) * amp;
      tot += amp; amp *= gain; f *= 2;
    }
    for (let i = 0; i < out.length; i++) out[i] /= tot;
    return out;
  }
  const canvas = s => { const c = document.createElement('canvas'); c.width = c.height = s; return c; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  function fromFloats(size, f) { // grey bump canvas
    const c = canvas(size), x = c.getContext('2d'), im = x.createImageData(size, size);
    for (let i = 0; i < f.length; i++) { const v = clamp(f[i] * 255, 0, 255); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
    x.putImageData(im, 0, 0); return c;
  }
  function tex(c, rep, srgb) {
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep, rep);
    t.anisotropy = 4; if (srgb !== false) t.encoding = THREE.sRGBEncoding; return t;
  }
  function paint(size, fn) { // fn(i, x, y) -> [r,g,b]
    const c = canvas(size), x = c.getContext('2d'), im = x.createImageData(size, size);
    for (let y = 0; y < size; y++) for (let xx = 0; xx < size; xx++) { const i = y * size + xx, p = fn(i, xx, y); im.data[i * 4] = p[0]; im.data[i * 4 + 1] = p[1]; im.data[i * 4 + 2] = p[2]; im.data[i * 4 + 3] = 255; }
    x.putImageData(im, 0, 0); return c;
  }
  const mix = (a, b, t) => a + (b - a) * t;

  // ---------- moon dust ----------
  function regolith() {
    const S = 512, n1 = fbm(S, 11, 4, 6, 0.55), n2 = fbm(S, 29, 16, 4, 0.5), n3 = fbm(S, 41, 64, 2, 0.5);
    const h = new Float32Array(S * S);
    const col = paint(S, (i) => {
      const v = n1[i], d = n2[i], g = n3[i];
      const t = clamp((v - 0.35) * 2.2, 0, 1);
      h[i] = v * 0.5 + d * 0.3 + g * 0.2;
      const k = 0.78 + d * 0.32 + (g - 0.5) * 0.22;
      return [mix(92, 124, t) * k, mix(88, 116, t) * k, mix(82, 106, t) * k];
    });
    const x = col.getContext('2d'), r = rng(7), hc = fromFloats(S, h), hx = hc.getContext('2d');
    // pebbles and tiny craters
    for (let k = 0; k < 600; k++) {
      const px = r() * S, py = r() * S, rad = 0.6 + r() * r() * 3.4;
      const gv = 50 + r() * 50 | 0; x.fillStyle = `rgba(${gv},${gv - 3},${gv - 6},${0.5 + r() * 0.4})`; x.beginPath(); x.arc(px, py, rad, 0, 7); x.fill();
      x.fillStyle = 'rgba(200,192,180,0.22)'; x.beginPath(); x.arc(px - rad * 0.3, py - rad * 0.3, rad * 0.45, 0, 7); x.fill();
      hx.fillStyle = 'rgba(255,255,255,0.6)'; hx.beginPath(); hx.arc(px, py, rad, 0, 7); hx.fill();
    }
    for (let k = 0; k < 12; k++) {
      const px = r() * S, py = r() * S, rad = 4 + r() * 14;
      const g1 = x.createRadialGradient(px, py, rad * 0.2, px, py, rad);
      g1.addColorStop(0, 'rgba(60,55,50,0.16)'); g1.addColorStop(0.75, 'rgba(70,64,58,0.07)'); g1.addColorStop(0.9, 'rgba(225,212,195,0.12)'); g1.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g1; x.beginPath(); x.arc(px, py, rad, 0, 7); x.fill();
      const g2 = hx.createRadialGradient(px, py, rad * 0.2, px, py, rad);
      g2.addColorStop(0, 'rgba(0,0,0,0.5)'); g2.addColorStop(0.85, 'rgba(0,0,0,0.1)'); g2.addColorStop(0.93, 'rgba(255,255,255,0.5)'); g2.addColorStop(1, 'rgba(0,0,0,0)');
      hx.fillStyle = g2; hx.beginPath(); hx.arc(px, py, rad, 0, 7); hx.fill();
    }
    return { map: tex(col), bump: tex(hc, 0, false) };
  }

  // ---------- painted hull plating ----------
  // tone: [r,g,b] paint colour. Panels with seams, rivets, chipped paint, grime run down from seams.
  function plating(seed, tone, opts) {
    opts = opts || {};
    const S = 512, r = rng(seed), n = fbm(S, seed, 8, 5, 0.55), grime = fbm(S, seed + 3, 4, 4, 0.6), chips = fbm(S, seed + 9, 32, 3, 0.5);
    const h = new Float32Array(S * S).fill(0.5);
    // a few soft grime runs down from the seams
    const cols = new Float32Array(S); for (let k = 0; k < 14; k++) { const cx = r() * S, w = 2 + r() * 10, a = 0.2 + r() * 0.5; for (let x = Math.floor(cx - w * 2); x < cx + w * 2; x++) cols[(x + S) % S] = Math.max(cols[(x + S) % S], a * Math.exp(-Math.pow((x - cx) / w, 2))); }
    const col = paint(S, (i, x, y) => {
      const k = 0.9 + (n[i] - 0.5) * 0.25, gr = clamp((grime[i] - 0.45) * 2, 0, 1) * 0.35;
      // grime streaks running down
      const streak = cols[x] * Math.max(0, 1 - ((y % (S / (opts.rows || 4))) / (S / (opts.rows || 4))) * (1.2 - cols[x])) * (0.6 + n[i] * 0.6);
      const chip = chips[i] > 0.83 ? 1 : 0;
      if (chip) { h[i] = 0.42; return [tone[0] * 1.15 * k, tone[1] * 1.12 * k, tone[2] * 1.1 * k]; }
      const d = 1 - gr - streak * 0.35;
      return [tone[0] * k * d, tone[1] * k * d, tone[2] * k * d];
    });
    const x = col.getContext('2d'), hc = fromFloats(S, h), hx = hc.getContext('2d');
    // panel layout: rows of uneven plates
    const rows = opts.rows || 4, ph = S / rows;
    for (let row = 0; row < rows; row++) {
      let px = 0; const y0 = row * ph;
      while (px < S) {
        const w = Math.min(S - px, (opts.minW || 70) + Math.floor(r() * (opts.varW || 120)));
        // slight tint per plate
        x.fillStyle = r() < 0.5 ? `rgba(255,255,250,${0.02 + r() * 0.05})` : `rgba(0,0,0,${0.03 + r() * 0.07})`; x.fillRect(px, y0, w, ph);
        // seams
        x.fillStyle = 'rgba(10,12,14,0.75)'; x.fillRect(px, y0, w, 2); x.fillRect(px, y0, 2, ph);
        x.fillStyle = 'rgba(255,255,255,0.10)'; x.fillRect(px + 2, y0 + 2, w - 2, 1); x.fillRect(px + 2, y0 + 2, 1, ph - 2);
        hx.fillStyle = '#202020'; hx.fillRect(px, y0, w, 2); hx.fillRect(px, y0, 2, ph);
        // rivets along the seams
        for (let q = 8; q < w - 4; q += 14) for (const yy of [y0 + 7, y0 + ph - 6]) {
          x.fillStyle = 'rgba(20,22,24,0.55)'; x.beginPath(); x.arc(px + q + 0.6, yy + 0.6, 2.1, 0, 7); x.fill();
          x.fillStyle = 'rgba(205,205,200,0.45)'; x.beginPath(); x.arc(px + q - 0.4, yy - 0.4, 1.3, 0, 7); x.fill();
          hx.fillStyle = '#d0d0d0'; hx.beginPath(); hx.arc(px + q, yy, 2, 0, 7); hx.fill();
        }
        // the odd access hatch / vent
        if (r() < 0.18 && w > 60) {
          const hw = 26 + r() * 20, hh = 18 + r() * 16, hx0 = px + 10 + r() * (w - hw - 20), hy0 = y0 + 14 + r() * (ph - hh - 28);
          x.strokeStyle = 'rgba(12,14,16,0.7)'; x.lineWidth = 2; x.strokeRect(hx0, hy0, hw, hh);
          hx.strokeStyle = '#303030'; hx.lineWidth = 2; hx.strokeRect(hx0, hy0, hw, hh);
          if (r() < 0.5) for (let v = hy0 + 4; v < hy0 + hh - 2; v += 4) { x.fillStyle = 'rgba(8,9,10,0.6)'; x.fillRect(hx0 + 4, v, hw - 8, 2); hx.fillStyle = '#222'; hx.fillRect(hx0 + 4, v, hw - 8, 2); }
        }
        px += w;
      }
    }
    if (opts.stripe) { // hazard band along the bottom
      const by = S - 34; x.save(); x.beginPath(); x.rect(0, by, S, 22); x.clip();
      for (let s = -40; s < S + 40; s += 32) { x.fillStyle = 'rgba(214,160,40,0.9)'; x.beginPath(); x.moveTo(s, by); x.lineTo(s + 16, by); x.lineTo(s + 38, by + 22); x.lineTo(s + 22, by + 22); x.fill(); }
      x.restore(); x.fillStyle = 'rgba(30,28,26,0.35)'; x.fillRect(0, by, S, 22);
      // wear the stripe
      for (let k = 0; k < 300; k++) { x.fillStyle = 'rgba(40,38,36,0.5)'; x.fillRect(r() * S, by + r() * 22, 1 + r() * 4, 1 + r() * 2); }
    }
    if (opts.number) { // big stencilled hull number
      x.font = 'bold 150px Impact, "Arial Narrow", sans-serif'; x.fillStyle = 'rgba(225,222,210,0.62)'; x.textAlign = 'center'; x.fillText(opts.number, S / 2, S * 0.62);
      for (let k = 0; k < 500; k++) { x.fillStyle = `rgba(${tone[0]},${tone[1]},${tone[2]},0.7)`; x.fillRect(r() * S, S * 0.3 + r() * S * 0.4, 1 + r() * 3, 1 + r() * 2); }
    }
    return { map: tex(col), bump: tex(hc, 0, false) };
  }

  // ---------- floors ----------
  function deckPlate() { // tread plate with worn walking paths
    const S = 512, wear = fbm(S, 51, 4, 4, 0.6), n = fbm(S, 52, 32, 3, 0.5), h = new Float32Array(S * S);
    const col = paint(S, (i, x, y) => {
      const u = (x % 32) / 32, v = (y % 32) / 32, a = ((Math.floor(x / 32) + Math.floor(y / 32)) & 1);
      // raised diagonal lozenge
      const du = a ? u - v : u + v - 1, dv = a ? u + v - 1 : u - v;
      const lz = Math.abs(du) < 0.09 && Math.abs(dv) < 0.42 ? 1 : 0;
      h[i] = 0.4 + lz * 0.5;
      const w = clamp((wear[i] - 0.4) * 1.6, 0, 1), k = 0.9 + n[i] * 0.14;
      const base = mix(74, 98, w) * k, hi = lz ? 1.18 : 1;
      return [base * hi, base * hi * 1.01, base * hi * 1.04];
    });
    const x = col.getContext('2d');
    x.strokeStyle = 'rgba(15,15,16,0.7)'; x.lineWidth = 3; x.strokeRect(1, 1, S - 2, S - 2);
    return { map: tex(col), bump: tex(fromFloats(S, h), 0, false) };
  }
  function concrete(seed, marks) {
    const S = 512, n = fbm(S, seed, 4, 6, 0.55), sp = fbm(S, seed + 5, 64, 2, 0.5), r = rng(seed), h = new Float32Array(S * S);
    const col = paint(S, (i) => { const k = 0.82 + n[i] * 0.28 + (sp[i] - 0.5) * 0.12; h[i] = n[i] * 0.6 + sp[i] * 0.4; return [118 * k, 115 * k, 109 * k]; });
    const x = col.getContext('2d'), hc = fromFloats(S, h), hx = hc.getContext('2d');
    // slab joints
    x.fillStyle = 'rgba(40,38,36,0.7)'; x.fillRect(0, 0, S, 3); x.fillRect(0, 0, 3, S); x.fillRect(0, S / 2, S, 2); x.fillRect(S / 2, 0, 2, S);
    hx.fillStyle = '#000'; hx.fillRect(0, 0, S, 3); hx.fillRect(0, 0, 3, S); hx.fillRect(0, S / 2, S, 2); hx.fillRect(S / 2, 0, 2, S);
    // stains and cracks
    for (let k = 0; k < 14; k++) { const px = r() * S, py = r() * S, rr = 10 + r() * 50, g = x.createRadialGradient(px, py, 0, px, py, rr); g.addColorStop(0, 'rgba(50,44,38,0.22)'); g.addColorStop(1, 'rgba(50,44,38,0)'); x.fillStyle = g; x.fillRect(px - rr, py - rr, rr * 2, rr * 2); }
    for (let k = 0; k < 4; k++) { let px = r() * S, py = r() * S, dir = r() * 6.28; x.strokeStyle = 'rgba(40,38,36,0.35)'; hx.strokeStyle = '#333'; x.lineWidth = hx.lineWidth = 0.8; x.beginPath(); hx.beginPath(); x.moveTo(px, py); hx.moveTo(px, py); for (let s = 0; s < 9; s++) { dir += (r() - 0.5) * 0.9; px += Math.cos(dir) * 7; py += Math.sin(dir) * 7; x.lineTo(px, py); hx.lineTo(px, py); } x.stroke(); hx.stroke(); }
    if (marks) { x.fillStyle = 'rgba(220,190,70,0.55)'; x.fillRect(S * 0.08, S * 0.06, 8, S * 0.38); x.fillRect(S * 0.08, S * 0.06, S * 0.3, 8); for (let k = 0; k < 200; k++) { x.fillStyle = 'rgba(140,136,128,0.8)'; x.fillRect(S * 0.08 + r() * S * 0.3, S * 0.06 + r() * 8, 2, 2); } }
    return { map: tex(col), bump: tex(hc, 0, false) };
  }
  function wallPanel(tone) { // interior wall: tall light panels with a dado rail and scuffs
    const S = 512, n = fbm(S, 61, 8, 4, 0.5), r = rng(61), h = new Float32Array(S * S).fill(0.5);
    const col = paint(S, (i, x, y) => { const k = 0.93 + (n[i] - 0.5) * 0.12, low = y > S * 0.72 ? 0.78 : 1; return [tone[0] * k * low, tone[1] * k * low, tone[2] * k * low]; });
    const x = col.getContext('2d'), hc = fromFloats(S, h), hx = hc.getContext('2d');
    for (let px = 0; px < S; px += 128) { x.fillStyle = 'rgba(30,32,36,0.55)'; x.fillRect(px, 0, 3, S); x.fillStyle = 'rgba(255,255,255,0.15)'; x.fillRect(px + 3, 0, 1, S); hx.fillStyle = '#222'; hx.fillRect(px, 0, 3, S); }
    x.fillStyle = 'rgba(40,42,46,0.8)'; x.fillRect(0, S * 0.72 - 6, S, 10); hx.fillStyle = '#eee'; hx.fillRect(0, S * 0.72 - 6, S, 10);
    x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(0, S * 0.72 - 6, S, 2);
    for (let k = 0; k < 60; k++) { x.fillStyle = 'rgba(40,40,40,0.18)'; x.fillRect(r() * S, S * 0.75 + r() * S * 0.25, 4 + r() * 30, 1 + r() * 2); }
    return { map: tex(col), bump: tex(hc, 0, false) };
  }

  // ---------- furniture materials ----------
  function wood(seed, tone) {
    const S = 256, n = fbm(S, seed, 4, 4, 0.5);
    const col = paint(S, (i, x, y) => {
      // straight-ish grain running along the board, gently wavy, low contrast like sanded, oiled wood
      const ring = Math.sin((x * 0.11 + n[i] * 3.2) * 3.1) * 0.5 + 0.5, fine = Math.sin(x * 1.9 + n[i] * 8) * 0.5 + 0.5;
      const k = 0.8 + ring * 0.13 + fine * 0.05 + (n[i] - 0.5) * 0.06;
      return [tone[0] * k, tone[1] * k, tone[2] * k];
    });
    const x = col.getContext('2d'); for (let px = 0; px < S; px += 64) { x.fillStyle = 'rgba(30,18,10,0.28)'; x.fillRect(px, 0, 1, S); }
    return { map: tex(col), bump: tex(fromFloats(S, n), 0, false) };
  }
  function fabric(seed, tone) {
    const S = 256, n = fbm(S, seed, 16, 3, 0.5);
    const col = paint(S, (i, x, y) => { const weave = ((x + y) & 3) === 0 ? 0.9 : (((x - y) & 3) === 0 ? 1.06 : 1), k = (0.92 + n[i] * 0.12) * (1 + (weave - 1) * 0.5); return [tone[0] * k, tone[1] * k, tone[2] * k]; });
    return { map: tex(col), bump: tex(fromFloats(S, n), 0, false) };
  }
  // ---------- creature skin ----------
  function gulperSkin() { // dark ink-blue hide with ridged bands and glowing freckles (emissive map)
    const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H;
    const e = document.createElement('canvas'); e.width = W; e.height = H; const ex = e.getContext('2d'); ex.fillStyle = '#000'; ex.fillRect(0, 0, W, H);
    const b = document.createElement('canvas'); b.width = W; b.height = H; const bx = b.getContext('2d');
    const x = c.getContext('2d'), nz = makeNoise(91, 16), nz2 = makeNoise(93, 64), r = rng(95);
    const im = x.createImageData(W, H), bim = bx.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
      const i = (y * W + xx) * 4, u = xx / W, v = y / H;
      const n1 = nz(u * 16, v * 8) * 0.6 + nz2(u * 64, v * 32) * 0.4;
      const belly = Math.pow(Math.abs(Math.cos(v * Math.PI)), 3); // v=0/1 top? v=0.5 is the side; belly where cos is 1 (v=0 or 1)
      const band = Math.pow(Math.sin(u * 110 + n1 * 2) * 0.5 + 0.5, 6);
      const k = 0.55 + n1 * 0.6 - band * 0.25;
      im.data[i] = mix(18, 62, belly) * k + 8; im.data[i + 1] = mix(22, 58, belly) * k + 6; im.data[i + 2] = mix(44, 70, belly) * k + 14; im.data[i + 3] = 255;
      const hv = (0.5 + n1 * 0.4 - band * 0.45) * 255; bim.data[i] = bim.data[i + 1] = bim.data[i + 2] = hv; bim.data[i + 3] = 255;
    }
    x.putImageData(im, 0, 0); bx.putImageData(bim, 0, 0);
    // freckle rows along the flanks
    for (let k = 0; k < 520; k++) {
      const u = r(), side = r() < 0.5 ? 0.3 : 0.7, v = side + (r() - 0.5) * 0.16, rad = 0.8 + r() * 2.4;
      const px = u * W, py = v * H, g = ex.createRadialGradient(px, py, 0, px, py, rad * 2.2);
      const hue = r() < 0.8 ? '120,235,255' : '190,140,255';
      g.addColorStop(0, `rgba(${hue},1)`); g.addColorStop(0.4, `rgba(${hue},0.6)`); g.addColorStop(1, 'rgba(0,0,0,0)');
      ex.fillStyle = g; ex.fillRect(px - rad * 3, py - rad * 3, rad * 6, rad * 6);
      x.fillStyle = 'rgba(140,220,240,0.5)'; x.beginPath(); x.arc(px, py, rad * 0.8, 0, 7); x.fill();
    }
    const t = tex(c), te = tex(e), tb = tex(b, 0, false);
    return { map: t, emissive: te, bump: tb };
  }
  // ---------- planet in the sky ----------
  function gasGiant() {
    const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const nz = makeNoise(131, 32), nz2 = makeNoise(133, 8), im = x.createImageData(W, H);
    const bands = [[214, 176, 136], [188, 140, 102], [232, 210, 178], [160, 112, 86], [226, 196, 160], [196, 152, 118], [238, 222, 196], [176, 128, 98]];
    for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
      const u = xx / W, v = y / H, warp = (nz2(u * 8, v * 8) - 0.5) * 0.06 + (nz(u * 32, v * 16) - 0.5) * 0.012;
      const bv = (v + warp) * bands.length * 1.6, bi = Math.floor(bv), bt = bv - bi, a = bands[((bi % bands.length) + bands.length) % bands.length], b = bands[((bi + 1) % bands.length + bands.length) % bands.length];
      const t = bt * bt * (3 - 2 * bt), k = 0.9 + nz(u * 64, v * 32) * 0.16, i = (y * W + xx) * 4;
      im.data[i] = mix(a[0], b[0], t) * k; im.data[i + 1] = mix(a[1], b[1], t) * k; im.data[i + 2] = mix(a[2], b[2], t) * k; im.data[i + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    // a big storm
    const sx = W * 0.62, sy = H * 0.62, g = x.createRadialGradient(sx, sy, 2, sx, sy, 46); g.addColorStop(0, 'rgba(200,96,70,0.9)'); g.addColorStop(0.6, 'rgba(210,120,90,0.6)'); g.addColorStop(1, 'rgba(210,150,110,0)');
    x.save(); x.translate(sx, sy); x.scale(1.9, 1); x.translate(-sx, -sy); x.fillStyle = g; x.beginPath(); x.arc(sx, sy, 46, 0, 7); x.fill(); x.restore();
    const t = tex(c); t.wrapT = THREE.ClampToEdgeWrapping; return t;
  }
  // labels painted on signs
  function label(text, w, h, opts) {
    opts = opts || {};
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    x.fillStyle = opts.bg || '#20262c'; x.fillRect(0, 0, w, h);
    x.strokeStyle = opts.edge || 'rgba(220,200,120,0.9)'; x.lineWidth = Math.max(4, h * 0.05); x.strokeRect(x.lineWidth / 2, x.lineWidth / 2, w - x.lineWidth, h - x.lineWidth);
    x.fillStyle = opts.fg || '#e8e2d0'; x.textAlign = 'center'; x.textBaseline = 'middle';
    let fs = opts.size || h * 0.5; x.font = `bold ${fs}px "Arial Narrow", Arial, sans-serif`;
    while (x.measureText(text).width > w * 0.9 && fs > 8) { fs -= 2; x.font = `bold ${fs}px "Arial Narrow", Arial, sans-serif`; }
    x.fillText(text, w / 2, h / 2 + 2);
    const r = rng(text.length * 31 + 7); for (let k = 0; k < w * h / 300; k++) { x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(r() * w, r() * h, 1 + r() * 2, 1); }
    return tex(c);
  }

  return { regolith, plating, deckPlate, concrete, wallPanel, wood, fabric, gulperSkin, gasGiant, label, fbm, rng, makeNoise, tex };
})();
