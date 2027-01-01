// Storm Tamer: every picture in the game is painted here on canvases at load time (ground map, walls, roofs, glass,
// bark, leaves, straw, the cloud noise the funnel and the sky are made of). Nothing is downloaded.
const Art = (() => {
  const T = THREE;
  // small seeded random so the town is the same every time
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const R = rng(7);
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const tex = (c, rep = true) => { const t = new T.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.encoding = T.sRGBEncoding; return t; };
  const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

  // value noise that tiles, used for grain and for the clouds
  function noiseField(n, cells, seed) {
    const r = rng(seed), g = []; for (let i = 0; i < cells * cells; i++) g.push(r());
    const out = new Float32Array(n * n), sm = t => t * t * (3 - 2 * t);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const fx = x / n * cells, fy = y / n * cells, ix = Math.floor(fx), iy = Math.floor(fy), tx = sm(fx - ix), ty = sm(fy - iy);
      const a = g[(iy % cells) * cells + ix % cells], b = g[(iy % cells) * cells + (ix + 1) % cells], c = g[((iy + 1) % cells) * cells + ix % cells], d = g[((iy + 1) % cells) * cells + (ix + 1) % cells];
      out[y * n + x] = (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
    }
    return out;
  }
  function fbm(n, seed, oct = 5, base = 4) {
    const out = new Float32Array(n * n); let amp = 0.5, tot = 0;
    for (let o = 0; o < oct; o++) { const f = noiseField(n, base << o, seed + o * 31); for (let i = 0; i < out.length; i++) out[i] += f[i] * amp; tot += amp; amp *= 0.5; }
    for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
  }

  // grey cloud noise (RGBA, white with alpha in red) for the funnel, wall cloud and cloud deck shaders
  function cloud() {
    const n = 256, f = fbm(n, 11, 6, 4), c = cv(n, n), x = c.getContext('2d'), im = x.createImageData(n, n);
    const g = fbm(n, 97, 4, 8);
    for (let i = 0; i < n * n; i++) { const v = Math.max(0, Math.min(255, f[i] * 255)), w = Math.max(0, Math.min(255, g[i] * 255)); im.data[i * 4] = v; im.data[i * 4 + 1] = w; im.data[i * 4 + 2] = (v + w) / 2; im.data[i * 4 + 3] = 255; }
    x.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  }

  // a soft round puff for dust and spray
  function puff() {
    const n = 64, c = cv(n, n), x = c.getContext('2d'), f = fbm(n, 5, 4, 4), im = x.createImageData(n, n);
    for (let y = 0; y < n; y++) for (let X = 0; X < n; X++) { const d = Math.hypot(X - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2), a = Math.max(0, 1 - d) ** 1.6 * (0.55 + f[y * n + X] * 0.9); const i = (y * n + X) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.min(255, a * 255); }
    x.putImageData(im, 0, 0); return new T.CanvasTexture(c);
  }

  // speckle grain painted over a filled canvas
  function grain(x, w, h, n, alpha, light = 255) { for (let i = 0; i < n; i++) { const v = R() < 0.5 ? 0 : light; x.fillStyle = `rgba(${v},${v},${v},${R() * alpha})`; x.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); } }

  // walls: siding planks (houses), brick, red barn boards, concrete floors with windows (flats, offices), glass towers
  function siding() {
    const c = cv(256, 256), x = c.getContext('2d'); x.fillStyle = '#f2efe6'; x.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) { const g = x.createLinearGradient(0, y, 0, y + 16); g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(0.8, 'rgba(0,0,0,0.04)'); g.addColorStop(1, 'rgba(0,0,0,0.28)'); x.fillStyle = g; x.fillRect(0, y, 256, 16); }
    grain(x, 256, 256, 2500, 0.06); return tex(c);
  }
  function brick() {
    const c = cv(256, 256), x = c.getContext('2d'); x.fillStyle = '#b9b2a6'; x.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 16; r++) for (let k = -1; k < 5; k++) { const ox = (r % 2) * 32 + k * 64; x.fillStyle = hsl(10 + R() * 14, 38 + R() * 18, 34 + R() * 12); x.fillRect(ox + 2, r * 16 + 2, 60, 13); }
    grain(x, 256, 256, 4000, 0.12); return tex(c);
  }
  function barnWood() {
    const c = cv(256, 256), x = c.getContext('2d'); x.fillStyle = '#8e2a1f'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 16; i++) { x.fillStyle = hsl(5 + R() * 6, 55 + R() * 12, 26 + R() * 9); x.fillRect(i * 16 + 1, 0, 14, 256); x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(i * 16, 0, 1.5, 256); }
    for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(0,0,0,${0.05 + R() * 0.1})`; x.beginPath(); const X = R() * 256, Y = R() * 256; x.moveTo(X, Y); x.lineTo(X + (R() - 0.5) * 2, Y + 10 + R() * 30); x.stroke(); }
    grain(x, 256, 256, 2500, 0.1); return tex(c);
  }
  // floors of windows: px = pixels per storey; one tile = 1 storey tall, 2 window bays wide
  function windows(kind) {
    const W = 256, H = 128, c = cv(W, H), x = c.getContext('2d');
    const wall = { flat: '#c9c2b4', office: '#8f9397', tower: '#2b3a46' }[kind];
    x.fillStyle = wall; x.fillRect(0, 0, W, H); grain(x, W, H, 1800, 0.1);
    if (kind === 'tower') {
      // glass curtain wall: thin mullions, a sky reflection, the odd lit office
      for (let b = 0; b < 4; b++) {
        const g = x.createLinearGradient(0, 8, 0, H - 4); g.addColorStop(0, '#5f7482'); g.addColorStop(0.5, '#33454f'); g.addColorStop(1, '#22303a');
        x.fillStyle = g; x.fillRect(b * 64 + 2, 10, 60, H - 14);
        if (R() < 0.3) { x.fillStyle = 'rgba(255,214,150,0.55)'; x.fillRect(b * 64 + 4, 14, 56, H - 22); }
        x.fillStyle = 'rgba(200,220,230,0.12)'; x.beginPath(); x.moveTo(b * 64 + 2, 10); x.lineTo(b * 64 + 30, 10); x.lineTo(b * 64 + 2, 60); x.fill();
      }
      x.fillStyle = '#9aa4aa'; x.fillRect(0, 0, W, 9); for (let b = 0; b <= 4; b++) x.fillRect(b * 64 - 1, 0, 3, H);
    } else {
      const bays = kind === 'flat' ? 2 : 4, bw = W / bays;
      for (let b = 0; b < bays; b++) {
        const wx = b * bw + bw * 0.18, ww = bw * 0.64, wy = kind === 'flat' ? 30 : 22, wh = kind === 'flat' ? 66 : 80;
        x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(wx - 3, wy - 3, ww + 6, wh + 8);
        const lit = R() < 0.22, g = x.createLinearGradient(0, wy, 0, wy + wh);
        if (lit) { g.addColorStop(0, '#ffe2a6'); g.addColorStop(1, '#d99a52'); } else { g.addColorStop(0, '#6d7f8c'); g.addColorStop(1, '#2c3740'); }
        x.fillStyle = g; x.fillRect(wx, wy, ww, wh);
        x.fillStyle = kind === 'flat' ? '#efeae0' : '#c8ccce'; x.fillRect(wx + ww / 2 - 1.5, wy, 3, wh); x.fillRect(wx - 4, wy + wh, ww + 8, 5);
        if (kind === 'flat' && R() < 0.5) { x.fillStyle = 'rgba(240,236,226,0.85)'; x.fillRect(wx + 2, wy + 2, ww * 0.3, wh - 4); }
      }
      x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(0, H - 6, W, 6);
    }
    return tex(c);
  }
  function shingles(h, s, l) {
    const c = cv(256, 256), x = c.getContext('2d'); x.fillStyle = hsl(h, s, l - 6); x.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 16; r++) for (let k = -1; k < 9; k++) { x.fillStyle = hsl(h + (R() - 0.5) * 8, s, l + (R() - 0.5) * 10); x.fillRect(k * 32 + (r % 2) * 16 + 1, r * 16, 30, 14); x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(k * 32 + (r % 2) * 16, r * 16 + 13, 32, 3); }
    grain(x, 256, 256, 3000, 0.12); return tex(c);
  }
  function metalRoof() {
    const c = cv(128, 128), x = c.getContext('2d'); x.fillStyle = '#7d8388'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 16; i++) { const g = x.createLinearGradient(i * 8, 0, i * 8 + 8, 0); g.addColorStop(0, '#9aa0a5'); g.addColorStop(0.5, '#6c7277'); g.addColorStop(1, '#8b9196'); x.fillStyle = g; x.fillRect(i * 8, 0, 8, 128); }
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(120,70,30,${R() * 0.18})`; x.fillRect(R() * 128, R() * 128, 2 + R() * 8, 4 + R() * 20); }
    return tex(c);
  }
  function concrete(base = '#9b9a95') { const c = cv(128, 128), x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, 128, 128); grain(x, 128, 128, 3000, 0.12); return tex(c); }
  function bark() {
    const c = cv(64, 128), x = c.getContext('2d'); x.fillStyle = '#4a3627'; x.fillRect(0, 0, 64, 128);
    for (let i = 0; i < 50; i++) { x.strokeStyle = `rgba(${R() < 0.5 ? 0 : 120},${R() < 0.5 ? 0 : 90},${R() < 0.5 ? 0 : 60},${0.2 + R() * 0.3})`; x.lineWidth = 1 + R() * 2; x.beginPath(); const X = R() * 64; x.moveTo(X, 0); x.bezierCurveTo(X + (R() - 0.5) * 8, 40, X + (R() - 0.5) * 8, 90, X + (R() - 0.5) * 6, 128); x.stroke(); }
    return tex(c);
  }
  function leaves(hue) {
    const c = cv(128, 128), x = c.getContext('2d'); x.fillStyle = hsl(hue, 34, 20); x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) { x.fillStyle = hsl(hue + (R() - 0.5) * 20, 30 + R() * 25, 16 + R() * 26); x.beginPath(); x.ellipse(R() * 128, R() * 128, 2 + R() * 3, 1 + R() * 2, R() * 3, 0, 7); x.fill(); }
    return tex(c);
  }
  function straw() {
    const c = cv(128, 128), x = c.getContext('2d'); x.fillStyle = '#b8954e'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 700; i++) { x.strokeStyle = hsl(38 + R() * 10, 45 + R() * 20, 38 + R() * 28); x.lineWidth = 0.8 + R(); x.beginPath(); const X = R() * 128, Y = R() * 128, a = (R() - 0.5) * 0.6; x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * 14, Y + Math.sin(a) * 14); x.stroke(); }
    return tex(c);
  }
  function strawEnd() {
    const c = cv(128, 128), x = c.getContext('2d'); x.fillStyle = '#a7843f'; x.fillRect(0, 0, 128, 128);
    for (let r = 4; r < 64; r += 2.2) { x.strokeStyle = hsl(38 + R() * 8, 45, 30 + R() * 30); x.lineWidth = 1.4; x.beginPath(); x.arc(64, 64, r, R() * 6, R() * 6 + 4 + R() * 2); x.stroke(); }
    return tex(c, false);
  }
  function carPaint() {
    // white body (tinted per car), dark side windows painted along the cabin band
    const c = cv(128, 64), x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 64);
    const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.25)'); x.fillStyle = g; x.fillRect(0, 0, 128, 64);
    x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(0, 30, 128, 1.5); return tex(c, false);
  }
  function glassDark() { const c = cv(64, 64), x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 64, 64); g.addColorStop(0, '#516672'); g.addColorStop(0.5, '#1c262d'); g.addColorStop(1, '#33424c'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return tex(c, false); }
  function tyre() { const c = cv(64, 64), x = c.getContext('2d'); x.fillStyle = '#1b1b1b'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#9a9a9a'; x.beginPath(); x.arc(32, 32, 14, 0, 7); x.fill(); x.fillStyle = '#5a5a5a'; x.beginPath(); x.arc(32, 32, 6, 0, 7); x.fill(); return tex(c, false); }
  function door() { const c = cv(64, 128), x = c.getContext('2d'); x.fillStyle = '#5b3a24'; x.fillRect(0, 0, 64, 128); x.strokeStyle = 'rgba(0,0,0,0.4)'; x.lineWidth = 3; x.strokeRect(10, 12, 44, 46); x.strokeRect(10, 70, 44, 46); x.fillStyle = '#d8b25a'; x.beginPath(); x.arc(50, 70, 3, 0, 7); x.fill(); grain(x, 64, 128, 400, 0.15); return tex(c, false); }
  function clock() {
    const c = cv(128, 128), x = c.getContext('2d'); x.fillStyle = '#efe9d8'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.strokeStyle = '#2a2622'; x.lineWidth = 4; x.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.lineWidth = i % 3 ? 2 : 4; x.beginPath(); x.moveTo(64 + Math.sin(a) * 50, 64 - Math.cos(a) * 50); x.lineTo(64 + Math.sin(a) * 58, 64 - Math.cos(a) * 58); x.stroke(); }
    x.lineCap = 'round'; x.lineWidth = 5; x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + 26, 64 - 14); x.stroke(); x.lineWidth = 3; x.beginPath(); x.moveTo(64, 64); x.lineTo(64 - 8, 64 - 44); x.stroke();
    x.fillStyle = '#2a2622'; x.beginPath(); x.arc(64, 64, 4, 0, 7); x.fill(); return tex(c, false);
  }
  function sign(text, bg, fg) { const c = cv(256, 64), x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 256, 64); x.fillStyle = fg; x.font = 'bold 34px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 34); return tex(c, false); }

  // the whole map's ground as one big painting: fields, grass, roads with lines, pavements, car parks
  function ground(L) {
    const N = 2048, S = L.size, c = cv(N, N), x = c.getContext('2d'), k = N / S;
    const P = v => (v + S / 2) * k;
    // grass first with big soft patches and fine grain
    const f = fbm(256, 3, 5, 4), small = cv(256, 256), sx = small.getContext('2d'), im = sx.createImageData(256, 256);
    for (let i = 0; i < 256 * 256; i++) { const v = f[i]; im.data[i * 4] = 62 + v * 40; im.data[i * 4 + 1] = 86 + v * 42; im.data[i * 4 + 2] = 44 + v * 18; im.data[i * 4 + 3] = 255; }
    sx.putImageData(im, 0, 0); x.imageSmoothingEnabled = true; x.drawImage(small, 0, 0, N, N);
    // fields: rows of crops, ploughed soil, wheat
    for (const F of L.fields) {
      x.save(); x.translate(P(F.x), P(F.z)); x.rotate(F.rot); const w = F.w * k, h = F.h * k;
      const col = { wheat: ['#b59a52', '#9c8243'], soil: ['#5b4330', '#4a3625'], green: ['#5d7a37', '#4b662b'], corn: ['#6e8a3a', '#55702c'] }[F.kind];
      x.fillStyle = col[0]; x.fillRect(-w / 2, -h / 2, w, h);
      const gap = F.kind === 'wheat' ? 3 : 4.5; x.strokeStyle = col[1]; x.lineWidth = F.kind === 'wheat' ? 1 : 2;
      for (let yy = -h / 2; yy < h / 2; yy += gap) { x.beginPath(); x.moveTo(-w / 2, yy); x.lineTo(w / 2, yy + (R() - 0.5) * 1.5); x.stroke(); }
      for (let i = 0; i < w * h / 60; i++) { x.fillStyle = `rgba(${R() < 0.5 ? 0 : 255},${R() < 0.5 ? 0 : 240},0,${R() * 0.08})`; x.fillRect(-w / 2 + R() * w, -h / 2 + R() * h, 2 + R() * 6, 2 + R() * 6); }
      x.strokeStyle = 'rgba(40,30,20,0.35)'; x.lineWidth = 2; x.strokeRect(-w / 2, -h / 2, w, h); x.restore();
    }
    // dirt farm yards
    for (const Y of L.yards) { const g = x.createRadialGradient(P(Y.x), P(Y.z), 0, P(Y.x), P(Y.z), Y.r * k); g.addColorStop(0, 'rgba(112,92,62,0.95)'); g.addColorStop(0.75, 'rgba(112,92,62,0.7)'); g.addColorStop(1, 'rgba(112,92,62,0)'); x.fillStyle = g; x.beginPath(); x.arc(P(Y.x), P(Y.z), Y.r * k, 0, 7); x.fill(); }
    // pavements and plazas in town
    for (const B of L.pads) { x.fillStyle = B.c || '#a9a59c'; x.fillRect(P(B.x - B.w / 2), P(B.z - B.h / 2), B.w * k, B.h * k); grainRect(x, P(B.x - B.w / 2), P(B.z - B.h / 2), B.w * k, B.h * k, 0.08); if (B.lines) { x.strokeStyle = 'rgba(240,240,230,0.7)'; x.lineWidth = 1.2; for (let xx = B.x - B.w / 2 + 3; xx < B.x + B.w / 2 - 2; xx += 3) { x.beginPath(); x.moveTo(P(xx), P(B.z - B.h / 2 + 1)); x.lineTo(P(xx), P(B.z - B.h / 2 + 6)); x.stroke(); x.beginPath(); x.moveTo(P(xx), P(B.z + B.h / 2 - 1)); x.lineTo(P(xx), P(B.z + B.h / 2 - 6)); x.stroke(); } } }
    // dirt tracks then asphalt roads, then their lines
    for (const r of L.roads) if (r.dirt) { x.strokeStyle = '#7a6748'; x.lineWidth = r.w * k; x.lineCap = 'round'; x.beginPath(); x.moveTo(P(r.a[0]), P(r.a[1])); x.lineTo(P(r.b[0]), P(r.b[1])); x.stroke(); }
    for (const r of L.roads) if (!r.dirt) { x.strokeStyle = r.walk ? '#b0aca2' : '#3d3f41'; x.lineWidth = (r.w + (r.walk ? 0 : 0)) * k; x.lineCap = 'square'; x.beginPath(); x.moveTo(P(r.a[0]), P(r.a[1])); x.lineTo(P(r.b[0]), P(r.b[1])); x.stroke(); }
    for (const r of L.roads) if (!r.dirt && !r.walk) {
      const dx = r.b[0] - r.a[0], dz = r.b[1] - r.a[1], len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
      // cracks and patches
      for (let i = 0; i < len / 3; i++) { const t = R() * len, o = (R() - 0.5) * r.w * 0.9; x.strokeStyle = `rgba(0,0,0,${0.15 + R() * 0.2})`; x.lineWidth = 1; x.beginPath(); const px = r.a[0] + ux * t - uz * o, pz = r.a[1] + uz * t + ux * o; x.moveTo(P(px), P(pz)); x.lineTo(P(px + (R() - 0.5) * 3), P(pz + (R() - 0.5) * 3)); x.stroke(); }
      for (let i = 0; i < len / 25; i++) { const t = R() * len, o = (R() - 0.5) * r.w * 0.6; x.fillStyle = `rgba(${R() < 0.5 ? 30 : 90},${R() < 0.5 ? 30 : 90},${R() < 0.5 ? 32 : 92},0.35)`; x.fillRect(P(r.a[0] + ux * t - uz * o) - 4, P(r.a[1] + uz * t + ux * o) - 3, 6 + R() * 8, 4 + R() * 6); }
      // centre line (dashed yellow) and white edges
      x.setLineDash([3 * k, 3 * k]); x.strokeStyle = '#d9b33c'; x.lineWidth = 0.25 * k; x.beginPath(); x.moveTo(P(r.a[0]), P(r.a[1])); x.lineTo(P(r.b[0]), P(r.b[1])); x.stroke(); x.setLineDash([]);
      x.strokeStyle = 'rgba(230,230,222,0.8)'; x.lineWidth = 0.18 * k; const e = r.w / 2 - 0.5;
      for (const sgn of [-1, 1]) { x.beginPath(); x.moveTo(P(r.a[0] - uz * e * sgn), P(r.a[1] + ux * e * sgn)); x.lineTo(P(r.b[0] - uz * e * sgn), P(r.b[1] + ux * e * sgn)); x.stroke(); }
    }
    // tyre marks of past storms, a few dark wet patches
    for (let i = 0; i < 70; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); x.save(); x.translate(R() * N, R() * N); x.scale(20 + R() * 60, 10 + R() * 30); g.addColorStop(0, 'rgba(20,24,16,0.18)'); g.addColorStop(1, 'rgba(20,24,16,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore(); }
    const t = tex(c, false); t.anisotropy = 8; return t;
  }
  function grainRect(x, X, Y, w, h, a) { const n = Math.min(4000, w * h / 30); for (let i = 0; i < n; i++) { const v = R() < 0.5 ? 0 : 255; x.fillStyle = `rgba(${v},${v},${v},${R() * a})`; x.fillRect(X + R() * w, Y + R() * h, 1.5, 1.5); } }
  // fine grass detail tiled on top of the map painting up close
  function detail() {
    const n = 256, f = fbm(n, 77, 4, 16), c = cv(n, n), x = c.getContext('2d'), im = x.createImageData(n, n);
    for (let i = 0; i < n * n; i++) { const v = 128 + (f[i] - 0.5) * 120 + (R() - 0.5) * 40; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
    x.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  }

  return { rng, cloud, puff, siding, brick, barnWood, windows, shingles, metalRoof, concrete, bark, leaves, straw, strawEnd, carPaint, glassDark, tyre, door, sign, clock, ground, detail };
})();
