// Extraterrestrial Tiles backgrounds: every scene is painted in code, layer by layer (sky, light, clouds, land, weather)
const Scenes = (() => {
  // ---- tools ----
  function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  const P = new Uint8Array(512); (() => { const r = rng(1234), p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1));[p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; })();
  const fade = t => t * t * (3 - 2 * t);
  function noise(x, y) { const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, a = P[(P[X & 255] + Y) & 511] / 255, b = P[(P[(X + 1) & 255] + Y) & 511] / 255, c = P[(P[X & 255] + Y + 1) & 511] / 255, d = P[(P[(X + 1) & 255] + Y + 1) & 511] / 255, u = fade(fx), v = fade(fy); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  function fbm(x, y, o) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < (o || 5); i++) { s += a * noise(x * f, y * f); a *= 0.5; f *= 2.03; } return s; }
  const can = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  function grad(g, x0, y0, x1, y1, stops) { const l = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => l.addColorStop(o, c)); return l; }
  function glow(g, x, y, r, col, a) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col.replace('A', a)); q.addColorStop(0.35, col.replace('A', a * 0.45)); q.addColorStop(1, col.replace('A', 0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  function stars(g, w, h, n, seed, maxY, bright) { const r = rng(seed); for (let i = 0; i < n; i++) { const x = r() * w, y = Math.pow(r(), 1.3) * (maxY || h), s = r(), a = (0.25 + 0.75 * s * s) * (bright || 1); g.fillStyle = `rgba(${230 + r() * 25 | 0},${230 + r() * 25 | 0},255,${a})`; const z = s > 0.97 ? 1.8 : s > 0.85 ? 1.2 : 0.7; g.fillRect(x, y, z * (w / 700 + 0.6), z * (w / 700 + 0.6)); if (s > 0.985) glow(g, x, y, 8 * w / 700 + 3, 'rgba(200,220,255,A)', 0.5); } }
  // a silhouette line of hills or dunes
  function ridge(g, w, h, y0, amp, freq, fill, seed, rough) {
    g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w + 4; x += 3) { const n = fbm(x / w * freq + seed, seed * 0.37, rough || 5); g.lineTo(x, y0 - (n - 0.5) * 2 * amp); }
    g.lineTo(w, h); g.closePath(); g.fillStyle = fill; g.fill();
  }
  // a cloud: a heap of round billows makes a density map, noise roughens it, and light is traced through it from one side
  function cloud(w, h, seed, light, shade, dir) {
    const c = can(w, h), g = c.getContext('2d'), r = rng(seed), W = c.width, H = c.height;
    const den = new Float32Array(W * H);
    const add = (cx, cy, rad, a) => { const x0 = Math.max(0, cx - rad | 0), x1 = Math.min(W - 1, cx + rad | 0), y0 = Math.max(0, cy - rad | 0), y1 = Math.min(H - 1, cy + rad | 0), r2 = rad * rad; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const d2 = (x - cx) * (x - cx) + (y - cy) * (y - cy); if (d2 < r2) { const q = 1 - d2 / r2; den[y * W + x] += a * q * q; } } };
    // big body billows along a dome, then smaller ones sitting on its top edge
    const body = [], n = 9 + (r() * 5 | 0);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, bump = Math.sin(t * Math.PI), rad = Math.min(W * 0.2, H * (0.14 + 0.2 * bump) * (0.8 + r() * 0.3)), x = Math.max(rad * 1.5, Math.min(W - rad * 1.5, W * (0.1 + 0.8 * t) + (r() - 0.5) * W * 0.04)), y = H * 0.93 - rad * 0.8 - H * 0.15 * bump * bump; body.push([x, y, rad]); add(x, y, rad, 1.1); }
    for (const [bx, by, br] of body) { const m = 3 + (r() * 3 | 0); for (let k = 0; k < m; k++) { const a = -Math.PI * (0.15 + r() * 0.7), rad = br * (0.3 + r() * 0.3); add(bx + Math.cos(a) * br * 0.8, by + Math.sin(a) * br * 0.75, rad, 0.9); } }
    for (let i = 0; i < 22; i++) { const t = i / 21; add(W * (0.1 + 0.8 * t), H * 0.84, H * (0.1 + 0.08 * Math.sin(t * Math.PI)), 1); }
    for (const [bx, by, br] of body) for (let yy = by + br * 0.5; yy < H * 0.84; yy += br * 0.5) add(bx, yy, br * 0.9, 0.9);
    const sx = seed * 3.1, f1 = 9 / H, f2 = 30 / H;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; const v = den[i]; if (v <= 0.001) continue; const nz = fbm(x * f1 + sx, y * f1, 4) * 0.7 + noise(x * f2 + sx, y * f2) * 0.3; den[i] = v * (0.55 + nz * 0.9) - 0.12; }
    const lc = light.match(/[\d.]+/g).map(Number), scl = shade.match(/[\d.]+/g).map(Number);
    const la = lc[3] == null ? 1 : lc[3], sa = scl[3] == null ? 1 : scl[3];
    const dx = (dir == null ? -0.6 : dir), dy = -0.8, L = Math.hypot(dx, dy), stp = H * 0.025, ux = dx / L * stp, uy = dy / L * stp;
    const id = g.createImageData(W, H), d = id.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, v = den[i]; if (v <= 0) continue;
      let acc = 0; const jt = P[(x * 7 + y * 13) & 511] / 255; for (let s2 = 1; s2 <= 8; s2++) { const px = x + ux * (s2 - jt) | 0, py = y + uy * (s2 - jt) | 0; if (px < 0 || py < 0 || px >= W || py >= H) break; const dv = den[py * W + px]; if (dv > 0) acc += dv; }
      let lit = Math.exp(-acc * 0.13); lit = 0.1 + 0.9 * lit;
      lit *= 0.8 + 0.2 * (1 - y / H);
      const edge = Math.max(0, 1 - v * 6), rim = edge * Math.exp(-acc * 0.3) * 0.5; lit = Math.min(1.15, lit + rim);
      const a = Math.min(1, v * 4), k = i * 4, l2 = Math.min(1, lit);
      d[k] = Math.min(255, scl[0] + (lc[0] - scl[0]) * lit); d[k + 1] = Math.min(255, scl[1] + (lc[1] - scl[1]) * lit); d[k + 2] = Math.min(255, scl[2] + (lc[2] - scl[2]) * lit);
      d[k + 3] = 255 * a * (la * l2 + sa * (1 - l2));
    }
    g.putImageData(id, 0, 0);
    return c;
  }
  function blurred(c, px) { const o = can(c.width, c.height), g = o.getContext('2d'); g.filter = 'blur(' + px + 'px)'; g.drawImage(c, 0, 0); return o; }
  function grain(g, w, h, a) { const c = can(160, 160), x = c.getContext('2d'), id = x.createImageData(160, 160), r = rng(99); for (let i = 0; i < id.data.length; i += 4) { const v = r() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255 * a; } x.putImageData(id, 0, 0); g.save(); g.globalCompositeOperation = 'overlay'; g.fillStyle = g.createPattern(c, 'repeat'); g.fillRect(0, 0, w, h); g.restore(); }
  function planet(g, x, y, r, bands, ring, light) {
    g.save(); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.clip();
    const pc = can(r * 2, r * 2), pg = pc.getContext('2d'); pg.fillStyle = grad(pg, 0, 0, 0, r * 2, bands); pg.fillRect(0, 0, r * 2, r * 2);
    // swirls
    const id = pg.getImageData(0, 0, pc.width, pc.height), d = id.data, W = id.width;
    for (let j = 0; j < id.height; j++) for (let i = 0; i < W; i++) { const k = (j * W + i) * 4, n = fbm(i / r * 3 + fbm(j / r * 8, i / r, 3) * 2, j / r * 14, 4) - 0.5; d[k] += n * 50; d[k + 1] += n * 40; d[k + 2] += n * 34; }
    pg.putImageData(id, 0, 0); g.drawImage(pc, x - r, y - r);
    // shadow side
    const s = g.createRadialGradient(x + r * (light || -0.5), y - r * 0.4, r * 0.2, x, y, r * 1.15); s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(0.6, 'rgba(0,0,10,0.25)'); s.addColorStop(1, 'rgba(0,0,12,0.92)'); g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2);
    g.restore();
    const a = g.createRadialGradient(x, y, r * 0.95, x, y, r * 1.12); a.addColorStop(0, 'rgba(180,210,255,0.18)'); a.addColorStop(1, 'rgba(180,210,255,0)'); g.fillStyle = a; g.beginPath(); g.arc(x, y, r * 1.12, 0, Math.PI * 2); g.fill();
    if (ring) {
      for (let i = 0; i < 38; i++) { const rr = r * (1.35 + i * 0.022), al = ring * (0.18 + 0.5 * noise(i * 0.7, 3.3)); g.strokeStyle = `rgba(230,215,190,${al})`; g.lineWidth = r * 0.02; g.beginPath(); g.ellipse(x, y, rr, rr * 0.22, -0.32, Math.PI * 0.98, Math.PI * 2.02); g.stroke(); }
      g.save(); g.beginPath(); g.rect(x - r * 3, y - r * 3, r * 6, r * 3 + 0); g.clip();
      g.restore();
    }
  }
  function ringFront(g, x, y, r, ring) { for (let i = 0; i < 38; i++) { const rr = r * (1.35 + i * 0.022), al = ring * (0.18 + 0.5 * noise(i * 0.7, 3.3)); g.strokeStyle = `rgba(235,220,195,${al})`; g.lineWidth = r * 0.02; g.beginPath(); g.ellipse(x, y, rr, rr * 0.22, -0.32, 0.02, Math.PI * 0.98); g.stroke(); } }
  function island(g, x, y, w, rock, grass, seed) {
    const r = rng(seed), h = w * 0.55;
    g.beginPath(); g.moveTo(x - w / 2, y);
    for (let i = 0; i <= 20; i++) { const t = i / 20, px = x + w / 2 - t * w, d = Math.sin(t * Math.PI); g.lineTo(px, y + d * h * (0.6 + 0.4 * fbm(t * 4 + seed, 1, 3)) * (0.7 + (i % 3 === 0 ? r() * 0.5 : 0.3))); }
    g.closePath(); g.fillStyle = grad(g, 0, y, 0, y + h, [[0, rock[0]], [1, rock[1]]]); g.fill();
    g.fillStyle = grass; g.beginPath(); g.ellipse(x, y, w / 2 * 1.02, w * 0.06, 0, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 5; i++) { const tx = x + (r() - 0.5) * w * 0.8, th = w * (0.08 + r() * 0.08); g.fillStyle = grass; g.beginPath(); g.ellipse(tx, y - th, th * 0.55, th * 0.75, 0, 0, Math.PI * 2); g.fill(); g.fillRect(tx - 1, y - th, 2, th); }
  }
  function bolt(x0, y0, x1, y1, r) { const pts = [[x0, y0]]; const n = 14; for (let i = 1; i < n; i++) { const t = i / n; pts.push([x0 + (x1 - x0) * t + (r() - 0.5) * 60, y0 + (y1 - y0) * t + (r() - 0.5) * 20]); } pts.push([x1, y1]); return pts; }

  // ---- particles ----
  function parts(kind, n, w, h, seed) { const r = rng(seed); return Array.from({ length: n }, () => ({ x: r() * w, y: r() * h, z: 0.3 + r() * 0.7, p: r() * 6.28, k: r() })); }

  // ---- scenes ----
  // each returns { bg (painted once), tick(g, w, h, t, fx) for moving things, tile colours }
  const DEF = {};
  DEF.sun = (w, h) => ({
    tile: ['#1c2a4f', '#0e1630'], edge: '#ffcf7a', glow: 'rgba(255,190,110,A)', hit: '#ffe3a8',
    paint(g) {
      const hz = h * 0.66;
      g.fillStyle = grad(g, 0, 0, 0, hz, [[0, '#0b1538'], [0.35, '#2a2f6a'], [0.62, '#8a4a78'], [0.82, '#e8805a'], [1, '#ffc27a']]); g.fillRect(0, 0, w, hz);
      stars(g, w, h, 160, 3, hz * 0.45, 0.8);
      [[0.78, 0.13, 0.03], [0.86, 0.2, 0.014]].forEach(([mx, my, mr]) => { const R = Math.min(w, h) * mr; glow(g, w * mx, h * my, R * 4, 'rgba(255,220,220,A)', 0.25); g.fillStyle = grad(g, w * mx - R, h * my - R, w * mx + R, h * my + R, [[0, '#fbe8e0'], [1, '#b89aa8']]); g.beginPath(); g.arc(w * mx, h * my, R, 0, 7); g.fill(); });
      const sx = w * 0.42, sr = Math.min(w, h) * 0.11;
      glow(g, sx, hz - sr * 0.35, sr * 7, 'rgba(255,170,90,A)', 0.55);
      g.fillStyle = grad(g, 0, hz - sr * 1.4, 0, hz, [[0, '#fff3cf'], [1, '#ffb45c']]); g.beginPath(); g.arc(sx, hz - sr * 0.35, sr, 0, Math.PI * 2); g.fill();
      glow(g, sx, hz - sr * 0.35, sr * 1.6, 'rgba(255,240,200,A)', 0.7);
      // thin cloud bands across the sun
      for (let i = 0; i < 7; i++) { const y = hz - h * (0.03 + i * 0.045), r = rng(40 + i); g.fillStyle = `rgba(${120 + i * 12},${60 + i * 6},${90},${0.25 + r() * 0.2})`; for (let k = 0; k < 6; k++) { const x = r() * w, ww = w * (0.2 + r() * 0.35); g.beginPath(); g.ellipse(x, y + r() * 8, ww, 3 + r() * 5, 0, 0, Math.PI * 2); g.fill(); } }
      // sea
      g.fillStyle = grad(g, 0, hz, 0, h, [[0, '#d88660'], [0.08, '#6a4a6a'], [0.4, '#1d2a52'], [1, '#080f26']]); g.fillRect(0, hz, w, h - hz);
      // islands
      ridge(g, w, h, hz + 2, h * 0.025, 3, '#2a1c3a', 11, 4);
      g.fillStyle = '#2a1c3a'; g.fillRect(0, hz, w, 3);
      // sun path on the water
      for (let i = 0; i < 260; i++) { const r = rng(500 + i), y = hz + Math.pow(r(), 1.6) * (h - hz), sp = (y - hz) / (h - hz), ww = (8 + r() * 60) * (0.3 + sp * 1.6); const x = sx + (r() - 0.5) * (30 + sp * w * 0.35); g.fillStyle = `rgba(255,${200 + r() * 40 | 0},${140 + r() * 60 | 0},${(1 - sp) * 0.6 + 0.08})`; g.fillRect(x - ww / 2, y, ww, 1 + sp * 2.5); }
      grain(g, w, h, 0.05);
    },
    init() { this.sh = parts('s', 90, w, h, 7); this.cl = [cloud(w * 0.5, h * 0.12, 5, 'rgba(255,190,160,0.5)', 'rgba(110,60,110,0.2)', 0.9), cloud(w * 0.4, h * 0.1, 6, 'rgba(255,180,150,0.45)', 'rgba(100,50,100,0.15)', 0.9)].map(c => blurred(c, 2)); },
    tick(g, t) {
      const hz = h * 0.66, sx = w * 0.42;
      this.cl.forEach((c, i) => { const x = ((t * (6 + i * 4) + i * w * 0.6) % (w + c.width)) - c.width; g.drawImage(c, x, h * (0.3 + i * 0.12)); });
      for (const p of this.sh) { const y = hz + p.y / h * (h - hz), sp = (y - hz) / (h - hz), a = Math.max(0, Math.sin(t * (1 + p.k * 2) + p.p)) * (1 - sp) * 0.8; if (a < 0.05) continue; g.fillStyle = `rgba(255,236,190,${a})`; g.fillRect(sx + (p.x / w - 0.5) * (30 + sp * w * 0.4), y, 6 + sp * 30, 1.5); }
    }
  });
  DEF.meadow = (w, h) => ({
    tile: ['#23461f', '#132a12'], edge: '#f5f0b0', glow: 'rgba(255,250,190,A)', hit: '#fffbd0',
    paint(g) {
      g.fillStyle = grad(g, 0, 0, 0, h * 0.7, [[0, '#3f7fc8'], [0.6, '#8fc0e6'], [1, '#e7f0e0']]); g.fillRect(0, 0, w, h);
      glow(g, w * 0.82, h * 0.12, Math.min(w, h) * 0.5, 'rgba(255,250,220,A)', 0.6);
      g.fillStyle = '#fffbe8'; g.beginPath(); g.arc(w * 0.82, h * 0.12, Math.min(w, h) * 0.045, 0, 7); g.fill();
      ridge(g, w, h, h * 0.58, h * 0.06, 2.2, '#8aa7b8', 21, 4);
      ridge(g, w, h, h * 0.64, h * 0.05, 3, '#6f9a6a', 22, 5);
      ridge(g, w, h, h * 0.72, h * 0.05, 2.5, '#4f8a45', 23, 5);
      ridge(g, w, h, h * 0.82, h * 0.06, 2, '#3a7535', 24, 5);
      // trees along the hills
      const r = rng(77);
      for (let i = 0; i < 40; i++) { const x = r() * w, base = h * (0.66 + r() * 0.2), s = (base / h - 0.6) * h * 0.18; g.fillStyle = `rgb(${30 + r() * 20 | 0},${70 + r() * 30 | 0},${35})`; g.beginPath(); g.ellipse(x, base - s * 0.9, s * 0.35, s * 0.6, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,200,0.15)'; g.beginPath(); g.ellipse(x + s * 0.1, base - s * 1.05, s * 0.18, s * 0.3, 0, 0, 7); g.fill(); g.fillStyle = '#3b2a1a'; g.fillRect(x - s * 0.04, base - s * 0.4, s * 0.08, s * 0.4); }
      g.fillStyle = grad(g, 0, h * 0.85, 0, h, [[0, '#2f6a2c'], [1, '#1c4519']]); g.fillRect(0, h * 0.88, w, h);
      grain(g, w, h, 0.05);
    },
    init() { this.cl = [0, 1, 2].map(i => cloud(w * (0.35 + i * 0.08), h * 0.13, 30 + i, 'rgba(255,255,255,0.97)', 'rgba(170,190,215,0.9)', 0.7)); this.gr = parts('g', 60, w, h, 3); },
    tick(g, t) {
      this.cl.forEach((c, i) => { const x = ((t * (8 + i * 3) + i * w * 0.45) % (w + c.width)) - c.width; g.drawImage(c, x, h * (0.08 + i * 0.1)); });
      g.strokeStyle = 'rgba(120,180,90,0.55)'; g.lineWidth = 1.2;
      for (const p of this.gr) { const bx = p.x, by = h - p.z * h * 0.1, sw = Math.sin(t * 1.4 + p.x * 0.02) * 6; g.beginPath(); g.moveTo(bx, h); g.quadraticCurveTo(bx, by + 10, bx + sw, by); g.stroke(); }
    }
  });
  DEF.isles = (w, h) => ({
    tile: ['#3b4f8a', '#25315e'], edge: '#ffffff', glow: 'rgba(220,235,255,A)', hit: '#ffffff',
    paint(g) {
      g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#6f8fd6'], [0.5, '#b9c9ef'], [0.75, '#f3d6e2'], [1, '#fbe9dc']]); g.fillRect(0, 0, w, h);
      glow(g, w * 0.25, h * 0.2, Math.min(w, h) * 0.6, 'rgba(255,245,230,A)', 0.5);
      // cloud sea
      for (let i = 0; i < 4; i++) { const c = cloud(w * 1.2, h * 0.22, 60 + i, 'rgba(255,250,252,0.96)', 'rgba(200,190,225,0.9)', -0.5); g.drawImage(c, -w * 0.1 + (i % 2) * w * 0.1 - w * 0.05, h * (0.68 + i * 0.07)); }
      const s = Math.min(w, h);
      island(g, w * 0.18, h * 0.36, s * 0.3, ['#8a7a78', '#3f3450'], '#5d9a5a', 3);
      island(g, w * 0.8, h * 0.28, s * 0.22, ['#907f7c', '#463a57'], '#6aa664', 4);
      island(g, w * 0.55, h * 0.5, s * 0.14, ['#9a8985', '#4d4160'], '#72ad6a', 5);
      // waterfalls
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(w * 0.18 + s * 0.05, h * 0.36, 3, s * 0.32); g.fillRect(w * 0.8 - s * 0.03, h * 0.28, 2, s * 0.25);
      grain(g, w, h, 0.04);
    },
    init() { this.cl = [0, 1, 2, 3].map(i => blurred(cloud(w * 0.3, h * 0.09, 80 + i, 'rgba(255,255,255,0.9)', 'rgba(210,200,235,0.6)', -0.5), 1.5)); },
    tick(g, t) { this.cl.forEach((c, i) => { const x = w - ((t * (10 + i * 5) + i * w * 0.4) % (w + c.width)); g.drawImage(c, x, h * (0.1 + i * 0.15)); }); }
  });
  DEF.night = (w, h) => ({
    tile: ['#1a1638', '#0c0a1f'], edge: '#9fd0ff', glow: 'rgba(140,190,255,A)', hit: '#d8ecff',
    paint(g) {
      g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#04050f'], [0.5, '#0d1030'], [0.75, '#1b1c48'], [1, '#05060f']]); g.fillRect(0, 0, w, h);
      stars(g, w, h, 500, 9, h * 0.75, 1);
      // milky band
      for (let i = 0; i < 900; i++) { const r = rng(900 + i), t = r(), x = t * w, y = h * (0.1 + t * 0.35) + (r() - 0.5) * h * 0.12 * (1 + noise(t * 6, 2)); g.fillStyle = `rgba(200,190,255,${r() * 0.2})`; g.fillRect(x, y, 1.3, 1.3); }
      g.globalCompositeOperation = 'lighter';
      for (let band = 0; band < 3; band++) for (let x = 0; x < w; x += 2) { const base = h * (0.32 + band * 0.08) + Math.sin(x / w * 5 + band * 2) * h * 0.05 + (fbm(x / w * 4, band, 3) - 0.5) * h * 0.08, len = h * (0.12 + 0.14 * fbm(x / w * 9 + band * 5, 2, 3)), col = band === 1 ? '120,255,190' : '90,220,170', a = 0.05 + 0.08 * fbm(x / w * 20, band * 3, 2); const q = g.createLinearGradient(0, base - len, 0, base); q.addColorStop(0, `rgba(170,110,255,0)`); q.addColorStop(0.6, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(x, base - len, 2, len); }
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#f2f0e6'; g.beginPath(); g.arc(w * 0.8, h * 0.14, Math.min(w, h) * 0.03, 0, 7); g.fill(); glow(g, w * 0.8, h * 0.14, Math.min(w, h) * 0.15, 'rgba(220,230,255,A)', 0.3);
      // city lights on the far shore and the sea
      ridge(g, w, h, h * 0.78, h * 0.012, 4, '#05060e', 5, 3);
      const r = rng(5); for (let i = 0; i < 140; i++) { const x = r() * w, y = h * 0.775 + r() * h * 0.015; g.fillStyle = `rgba(255,${190 + r() * 60 | 0},${120 + r() * 80 | 0},${0.5 + r() * 0.5})`; g.fillRect(x, y, 1.5, 1.5); }
      g.fillStyle = grad(g, 0, h * 0.79, 0, h, [[0, '#121436'], [1, '#04050c']]); g.fillRect(0, h * 0.79, w, h);
      grain(g, w, h, 0.05);
    },
    init() { this.tw = parts('t', 60, w, h * 0.7, 4); },
    tick(g, t) {
      for (const p of this.tw) { const a = 0.5 + 0.5 * Math.sin(t * (1 + p.k * 3) + p.p); g.fillStyle = `rgba(220,230,255,${a * 0.9})`; g.fillRect(p.x, p.y, 2, 2); }
      for (let i = 0; i < 40; i++) { const y = h * 0.8 + i * (h * 0.2 / 40), a = 0.12 * Math.max(0, Math.sin(t * 1.3 + i * 1.7)); g.fillStyle = `rgba(120,255,190,${a})`; g.fillRect(w * 0.5 - 30 - i * 2 + Math.sin(t + i) * 10, y, 60 + i * 4, 1.2); }
    }
  });
  DEF.dunes = (w, h) => ({
    tile: ['#4a2a2a', '#2a1418'], edge: '#ffb870', glow: 'rgba(255,160,90,A)', hit: '#ffd9a8',
    paint(g) {
      g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#2a1840'], [0.45, '#8a3c58'], [0.62, '#e8845a'], [0.7, '#f4b070'], [1, '#6a3030']]); g.fillRect(0, 0, w, h);
      stars(g, w, h, 100, 21, h * 0.3, 0.6);
      const s = Math.min(w, h);
      g.fillStyle = '#f7e6d2'; g.beginPath(); g.arc(w * 0.75, h * 0.18, s * 0.05, 0, 7); g.fill(); glow(g, w * 0.75, h * 0.18, s * 0.3, 'rgba(255,220,200,A)', 0.35);
      g.fillStyle = '#e8c8c0'; g.beginPath(); g.arc(w * 0.62, h * 0.25, s * 0.022, 0, 7); g.fill();
      const cols = ['#c0704e', '#a0523e', '#7e3c34', '#5a2a2a', '#3a1a1e'];
      cols.forEach((c, i) => { ridge(g, w, h, h * (0.64 + i * 0.07), h * (0.05 + i * 0.01), 1.5 + i * 0.3, c, 40 + i, 3); });
      // lit crests
      g.globalCompositeOperation = 'lighter'; cols.forEach((c, i) => { g.strokeStyle = 'rgba(255,170,110,0.18)'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= w; x += 3) { const n = fbm(x / w * (1.5 + i * 0.3) + 40 + i, (40 + i) * 0.37, 3); const y = h * (0.64 + i * 0.07) - (n - 0.5) * 2 * h * (0.05 + i * 0.01); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }); g.globalCompositeOperation = 'source-over';
      grain(g, w, h, 0.06);
    },
    init() { this.d = parts('d', 120, w, h, 8); },
    tick(g, t) { for (const p of this.d) { const x = (p.x + t * 60 * p.z) % w, y = h * 0.55 + p.y / h * h * 0.45 + Math.sin(t * 2 + p.p) * 4; g.fillStyle = `rgba(255,200,150,${0.25 * p.z})`; g.fillRect(x, y, 2 + p.z * 6, 1); } }
  });
  DEF.cumulus = (w, h) => ({
    tile: ['#2a5ea8', '#173a72'], edge: '#ffffff', glow: 'rgba(255,255,255,A)', hit: '#ffffff',
    paint(g) {
      g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#1d5cc2'], [0.55, '#5c9ae4'], [1, '#c7def2']]); g.fillRect(0, 0, w, h);
      glow(g, w * 0.15, h * 0.08, Math.min(w, h) * 0.6, 'rgba(255,255,235,A)', 0.55);
      const big = cloud(w * 0.9, h * 0.55, 111, 'rgba(255,255,255,1)', 'rgba(150,170,200,1)', -0.8);
      g.drawImage(big, w * 0.05, h * 0.38);
      const c2 = cloud(w * 0.5, h * 0.3, 112, 'rgba(255,255,255,1)', 'rgba(160,180,210,1)', -0.8); g.drawImage(c2, w * 0.55, h * 0.58);
      const c3 = cloud(w * 0.45, h * 0.25, 113, 'rgba(255,255,255,1)', 'rgba(160,180,210,1)', -0.8); g.drawImage(c3, -w * 0.1, h * 0.68);
      // sun rays
      g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const a = 0.35 + i * 0.13; g.fillStyle = 'rgba(255,255,230,0.045)'; g.beginPath(); g.moveTo(w * 0.15, h * 0.08); g.lineTo(w * 0.15 + Math.cos(a) * w * 2, h * 0.08 + Math.sin(a) * w * 2); g.lineTo(w * 0.15 + Math.cos(a + 0.05) * w * 2, h * 0.08 + Math.sin(a + 0.05) * w * 2); g.fill(); } g.globalCompositeOperation = 'source-over';
      grain(g, w, h, 0.04);
    },
    init() { this.cl = [0, 1, 2].map(i => cloud(w * (0.25 + i * 0.05), h * 0.1, 140 + i, 'rgba(255,255,255,0.95)', 'rgba(180,200,225,0.85)', -0.8)); },
    tick(g, t) { this.cl.forEach((c, i) => { const x = ((t * (12 + i * 6) + i * w * 0.5) % (w + c.width)) - c.width; g.drawImage(c, x, h * (0.08 + i * 0.11)); }); }
  });
  const stormTick = function (g, t, fx, col) {
    if (fx.flash > 0) { g.fillStyle = `rgba(${col},${fx.flash * 0.35})`; g.fillRect(0, 0, w0(g), h0(g)); if (this.bolt && fx.flash > 0.4) { g.strokeStyle = `rgba(255,255,255,${fx.flash})`; g.lineWidth = 2.2; g.shadowColor = `rgb(${col})`; g.shadowBlur = 20; g.beginPath(); this.bolt.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.shadowBlur = 0; } }
  };
  const w0 = g => g.canvas.width, h0 = g => g.canvas.height;
  DEF.supercell = (w, h) => ({
    tile: ['#25302c', '#111816'], edge: '#b8ffd8', glow: 'rgba(160,255,210,A)', hit: '#e0fff0', storm: 1,
    paint(g) {
      g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#1a2220'], [0.5, '#34463f'], [0.7, '#56705e'], [1, '#1c2420']]); g.fillRect(0, 0, w, h);
      // rotating cloud base: stacked dark striated discs
      for (let i = 0; i < 14; i++) { const y = h * (0.18 + i * 0.025), rx = w * (0.75 - i * 0.025), r = rng(300 + i); g.fillStyle = `rgba(${20 + i * 4},${30 + i * 5},${28 + i * 4},0.55)`; g.beginPath(); g.ellipse(w * 0.5 + (r() - 0.5) * 30, y, rx, h * 0.05, 0, 0, 7); g.fill(); g.strokeStyle = `rgba(160,190,170,${0.05 + r() * 0.08})`; g.lineWidth = 1.5; g.beginPath(); g.ellipse(w * 0.5, y + 4, rx * 0.98, h * 0.048, 0, 0.2, Math.PI - 0.2); g.stroke(); }
      // wall cloud + funnel
      g.drawImage(cloud(w * 0.5, h * 0.14, 321, 'rgba(70,88,80,1)', 'rgba(18,24,22,1)', 0.2), w * 0.25, h * 0.42);
      for (let y = h * 0.52; y < h * 0.8; y += 1) { const t = (y - h * 0.52) / (h * 0.28), cx = w * 0.5 + Math.sin(t * 2.2) * w * 0.03, hw = w * (0.05 * Math.pow(1 - t, 1.6) + 0.006) * (0.85 + 0.3 * noise(y * 0.05, 4)); const q = g.createLinearGradient(cx - hw, 0, cx + hw, 0); q.addColorStop(0, 'rgba(30,38,35,0)'); q.addColorStop(0.3, 'rgba(34,42,39,0.9)'); q.addColorStop(0.7, 'rgba(60,72,66,0.9)'); q.addColorStop(1, 'rgba(30,38,35,0)'); g.fillStyle = q; g.fillRect(cx - hw, y, hw * 2, 1.2); }
      // bright inflow under the storm
      g.fillStyle = grad(g, 0, h * 0.7, 0, h * 0.8, [[0, 'rgba(200,220,170,0)'], [1, 'rgba(210,230,180,0.5)']]); g.fillRect(0, h * 0.7, w, h * 0.1);
      ridge(g, w, h, h * 0.8, h * 0.01, 5, '#0f1512', 3, 3);
      grain(g, w, h, 0.07);
    },
    init() { this.rain = parts('r', 220, w, h, 5); this.r = rng(3); },
    tick(g, t, fx) {
      g.strokeStyle = 'rgba(190,220,210,0.22)'; g.lineWidth = 1; g.beginPath();
      for (const p of this.rain) { const y = (p.y + t * 900 * p.z) % h, x = (p.x + y * 0.15) % w; g.moveTo(x, y); g.lineTo(x + 4, y + 18 * p.z); } g.stroke();
      if (fx.boltNew) { fx.boltNew = 0; const x = w * (0.1 + this.r() * 0.8); this.bolt = bolt(x, h * 0.3, x + (this.r() - 0.5) * w * 0.3, h * 0.8, this.r); }
      stormTick.call(this, g, t, fx, '200,255,230');
    }
  });
  DEF.fizz = (w, h) => ({
    tile: ['#3a1a52', '#1f0c30'], edge: '#ff9ef0', glow: 'rgba(255,140,240,A)', hit: '#ffe0fb', storm: 1,
    paint(g) {
      g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#1a0a3a'], [0.5, '#4a1a6a'], [0.8, '#2a8a9a'], [1, '#0a2a3a']]); g.fillRect(0, 0, w, h);
      for (let i = 0; i < 3; i++) g.drawImage(cloud(w * 0.8, h * 0.3, 170 + i, 'rgba(230,140,230,0.95)', 'rgba(70,30,110,0.95)', 0.5), w * (-0.1 + i * 0.25), h * (0.05 + i * 0.12));
      grain(g, w, h, 0.05);
    },
    init() { this.b = parts('b', 200, w, h, 11); this.r = rng(8); },
    tick(g, t, fx) {
      g.strokeStyle = 'rgba(230,200,255,0.25)'; g.lineWidth = 1; g.beginPath(); for (const p of this.b) { const y = (p.y + t * 800 * p.z) % h, x = (p.x - y * 0.1 + w) % w; g.moveTo(x, y); g.lineTo(x - 3, y + 16 * p.z); } g.stroke();
      if (fx.boltNew) { fx.boltNew = 0; const x = w * (0.1 + this.r() * 0.8); this.bolt = bolt(x, h * 0.2, x + (this.r() - 0.5) * w * 0.3, h * 0.6, this.r); }
      stormTick.call(this, g, t, fx, '255,160,250');
    }
  });
  DEF.lunar = (w, h) => ({
    tile: ['#1e2848', '#0f152c'], edge: '#d8e6ff', glow: 'rgba(200,220,255,A)', hit: '#f0f6ff',
    paint(g) {
      g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#05081a'], [0.6, '#1a2650'], [1, '#2a3a6a']]); g.fillRect(0, 0, w, h);
      stars(g, w, h, 300, 31, h * 0.7, 0.9);
      const s = Math.min(w, h), mx = w * 0.62, my = h * 0.25, mr = s * 0.13;
      glow(g, mx, my, mr * 5, 'rgba(190,210,255,A)', 0.4);
      g.fillStyle = grad(g, mx - mr, my - mr, mx + mr, my + mr, [[0, '#fbfbf4'], [1, '#c8ccd8']]); g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill();
      g.save(); g.beginPath(); g.arc(mx, my, mr, 0, 7); g.clip(); const r = rng(600); for (let i = 0; i < 18; i++) { const cx = mx + (r() - 0.5) * mr * 1.6, cy = my + (r() - 0.5) * mr * 1.6, cr = mr * (0.05 + r() * 0.18); g.fillStyle = 'rgba(140,145,165,0.35)'; g.beginPath(); g.arc(cx, cy, cr, 0, 7); g.fill(); } g.restore();
      for (let i = 0; i < 3; i++) g.drawImage(blurred(cloud(w * 0.9, h * 0.25, 190 + i, 'rgba(120,140,190,0.9)', 'rgba(20,28,60,0.95)', 0.6), 1), w * (-0.2 + i * 0.3), h * (0.55 + i * 0.1));
      grain(g, w, h, 0.05);
    },
    init() { this.sn = parts('s', 160, w, h, 13); this.cl = [0, 1].map(i => blurred(cloud(w * 0.5, h * 0.12, 210 + i, 'rgba(160,175,215,0.7)', 'rgba(40,50,90,0.6)', 0.6), 2)); },
    tick(g, t) {
      this.cl.forEach((c, i) => { const x = ((t * (5 + i * 3) + i * w * 0.5) % (w + c.width)) - c.width; g.drawImage(c, x, h * (0.18 + i * 0.12)); });
      g.strokeStyle = 'rgba(200,215,255,0.2)'; g.lineWidth = 1; g.beginPath(); for (const p of this.sn) { const y = (p.y + t * 420 * p.z) % h, x = p.x; g.moveTo(x, y); g.lineTo(x - 1, y + 12 * p.z); } g.stroke();
    }
  });
  DEF.hail = (w, h) => ({
    tile: ['#123a6a', '#082040'], edge: '#8fe8ff', glow: 'rgba(120,220,255,A)', hit: '#e0faff', storm: 1,
    paint(g) {
      g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#0a1a3a'], [0.5, '#1d4a8a'], [1, '#3a7ab0']]); g.fillRect(0, 0, w, h);
      for (let i = 0; i < 3; i++) g.drawImage(cloud(w, h * 0.32, 230 + i, 'rgba(150,190,230,0.95)', 'rgba(20,40,80,0.95)', 0.3), w * (-0.2 + i * 0.2), h * (-0.05 + i * 0.08));
      // ice crystals on the ground
      const r = rng(44); for (let i = 0; i < 30; i++) { const x = r() * w, y = h * (0.88 + r() * 0.12), s = 6 + r() * 20; g.fillStyle = `rgba(${120 + r() * 80 | 0},${200 + r() * 55 | 0},255,0.5)`; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.3, y); g.lineTo(x - s * 0.3, y); g.fill(); }
      grain(g, w, h, 0.05);
    },
    init() { this.h = parts('h', 110, w, h, 17); this.r = rng(9); },
    tick(g, t, fx) {
      for (const p of this.h) { const y = (p.y + t * 500 * p.z) % h, x = (p.x + y * 0.05) % w, s = 1.5 + p.z * 3; g.fillStyle = `rgba(220,245,255,${0.7 * p.z})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.fillStyle = `rgba(120,200,255,${0.3 * p.z})`; g.fillRect(x - 0.5, y - s * 4, 1, s * 3); }
      if (fx.boltNew) { fx.boltNew = 0; const x = w * (0.1 + this.r() * 0.8); this.bolt = bolt(x, h * 0.2, x + (this.r() - 0.5) * w * 0.3, h * 0.7, this.r); }
      stormTick.call(this, g, t, fx, '170,230,255');
    }
  });
  DEF.thunder = (w, h) => ({
    tile: ['#3a2a10', '#1e1406'], edge: '#ffd96a', glow: 'rgba(255,210,100,A)', hit: '#fff2c0', storm: 1,
    paint(g) {
      g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#1a1030'], [0.45, '#4a2a5a'], [0.7, '#c07a3a'], [1, '#3a2010']]); g.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) g.drawImage(cloud(w * 0.7, h * 0.28, 250 + i, 'rgba(230,170,120,0.95)', 'rgba(50,25,60,0.95)', 0.4), w * (-0.15 + i * 0.25), h * (0.02 + (i % 2) * 0.1));
      ridge(g, w, h, h * 0.86, h * 0.03, 3, '#20120a', 7, 4);
      grain(g, w, h, 0.06);
    },
    init() { this.r = rng(12); },
    tick(g, t, fx) { if (fx.boltNew) { fx.boltNew = 0; const x = w * (0.1 + this.r() * 0.8); this.bolt = bolt(x, h * 0.2, x + (this.r() - 0.5) * w * 0.3, h * 0.86, this.r); } stormTick.call(this, g, t, fx, '255,220,150'); }
  });
  DEF.forge = (w, h) => ({
    tile: ['#3a1a10', '#1c0a06'], edge: '#ffa04a', glow: 'rgba(255,150,60,A)', hit: '#ffd9b0', storm: 1,
    paint(g) {
      g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#2a1a3a'], [0.4, '#7a3a4a'], [0.7, '#e88a4a'], [0.85, '#f8c070'], [1, '#5a2a1a']]); g.fillRect(0, 0, w, h);
      g.drawImage(cloud(w * 1.1, h * 0.18, 281, 'rgba(255,200,160,1)', 'rgba(110,60,80,1)', -0.9), -w * 0.05, h * 0.08);
      g.drawImage(cloud(w * 0.9, h * 0.5, 282, 'rgba(255,190,140,1)', 'rgba(90,50,70,1)', -0.9), w * 0.05, h * 0.2);
      g.drawImage(cloud(w * 0.8, h * 0.2, 283, 'rgba(250,170,120,1)', 'rgba(80,45,65,1)', -0.9), w * 0.1, h * 0.55);
      ridge(g, w, h, h * 0.86, h * 0.03, 3, '#1a0c08', 13, 5);
      grain(g, w, h, 0.06);
    },
    init() { this.r = rng(6); },
    tick(g, t, fx) { if (fx.boltNew) { fx.boltNew = 0; const x = w * (0.3 + this.r() * 0.4); this.bolt = bolt(x, h * 0.6, x + (this.r() - 0.5) * w * 0.2, h * 0.86, this.r); } stormTick.call(this, g, t, fx, '255,200,150'); }
  });
  DEF.derecho = (w, h) => ({
    tile: ['#2a2e3a', '#14161e'], edge: '#ffe0a0', glow: 'rgba(255,220,150,A)', hit: '#fff0d0', storm: 1,
    paint(g) {
      g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#14161e'], [0.35, '#2a2e3a'], [0.55, '#5a5a62'], [0.7, '#c8a878'], [1, '#4a3a2a']]); g.fillRect(0, 0, w, h);
      // shelf cloud arc
      for (let i = 0; i < 10; i++) { g.fillStyle = `rgba(${40 + i * 6},${44 + i * 6},${56 + i * 5},0.75)`; g.beginPath(); g.moveTo(0, h * (0.25 + i * 0.02)); g.quadraticCurveTo(w * 0.5, h * (0.6 + i * 0.012), w, h * (0.28 + i * 0.02)); g.lineTo(w, 0); g.lineTo(0, 0); g.fill(); }
      g.strokeStyle = 'rgba(220,210,200,0.18)'; for (let i = 0; i < 12; i++) { g.lineWidth = 1 + (i % 3); g.beginPath(); g.moveTo(0, h * (0.3 + i * 0.022)); g.quadraticCurveTo(w * 0.5, h * (0.62 + i * 0.012), w, h * (0.32 + i * 0.022)); g.stroke(); }
      ridge(g, w, h, h * 0.82, h * 0.02, 6, '#1a140e', 17, 4);
      const r = rng(55); for (let i = 0; i < 25; i++) { const x = r() * w, y = h * 0.82, s = h * (0.02 + r() * 0.04); g.fillStyle = '#1a140e'; g.beginPath(); g.ellipse(x + s * 0.3, y - s, s * 0.5, s * 0.35, -0.5, 0, 7); g.fill(); g.fillRect(x, y - s, 2, s); }
      grain(g, w, h, 0.07);
    },
    init() { this.d = parts('d', 160, w, h, 23); this.r = rng(4); },
    tick(g, t, fx) {
      g.strokeStyle = 'rgba(210,190,160,0.25)'; g.lineWidth = 1; g.beginPath();
      for (const p of this.d) { const x = (p.x + t * 700 * p.z) % (w + 60) - 60, y = h * 0.4 + p.y / h * h * 0.6; g.moveTo(x, y); g.lineTo(x + 20 + p.z * 40, y + 3); } g.stroke();
      if (fx.boltNew) { fx.boltNew = 0; const x = w * (0.1 + this.r() * 0.8); this.bolt = bolt(x, h * 0.4, x + (this.r() - 0.5) * w * 0.3, h * 0.82, this.r); }
      stormTick.call(this, g, t, fx, '255,240,210');
    }
  });
  DEF.deep = (w, h) => ({
    tile: ['#0c1a22', '#040a0e'], edge: '#6affd8', glow: 'rgba(80,255,210,A)', hit: '#c8fff0',
    paint(g) {
      g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#02060a'], [0.6, '#061820'], [1, '#020507']]); g.fillRect(0, 0, w, h);
      stars(g, w, h, 160, 41, h, 0.35);
      // a huge shape far away: only its outline catches the light
      const s = Math.min(w, h);
      g.fillStyle = grad(g, 0, 0, 0, h * 0.5, [[0, 'rgba(40,120,150,0.55)'], [1, 'rgba(40,120,150,0)']]); g.fillRect(0, 0, w, h * 0.5);
      g.globalCompositeOperation = 'lighter'; const rr2 = rng(8); for (let i = 0; i < 12; i++) { const x = rr2() * w, ww = s * (0.03 + rr2() * 0.08); g.fillStyle = grad(g, 0, 0, 0, h * 0.8, [[0, 'rgba(120,220,230,0.12)'], [1, 'rgba(120,220,230,0)']]); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + ww, 0); g.lineTo(x + ww * 3 + s * 0.2, h * 0.8); g.lineTo(x + s * 0.2, h * 0.8); g.fill(); } g.globalCompositeOperation = 'source-over';
      ridge(g, w, h, h * 0.9, h * 0.03, 3, '#02080b', 9, 4);
      grain(g, w, h, 0.06);
    },
    init() { this.p = parts('p', 90, w, h, 29); },
    tick(g, t, fx) {
      g.globalCompositeOperation = 'lighter';
      for (const p of this.p) { const x = (p.x + Math.sin(t * 0.3 + p.p) * 30) % w, y = (p.y - t * 8 * p.z + h * 10) % h, a = (0.3 + 0.7 * Math.max(0, Math.sin(t * (0.5 + p.k) + p.p))) * p.z * 0.6; g.fillStyle = `rgba(90,255,210,${a})`; g.beginPath(); g.arc(x, y, 1 + p.z * 1.6, 0, 7); g.fill(); }
      g.globalCompositeOperation = 'source-over';
    }
  });
  DEF.garden = (w, h) => ({
    tile: ['#1a2a3a', '#0c1622'], edge: '#ffe98a', glow: 'rgba(255,230,120,A)', hit: '#fff8d0',
    paint(g) {
      g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#060818'], [0.6, '#15204a'], [1, '#2a1a3a']]); g.fillRect(0, 0, w, h);
      stars(g, w, h, 350, 51, h * 0.75, 1);
      // nebula
      for (let i = 0; i < 6; i++) glow(g, w * (0.2 + i * 0.13), h * (0.2 + (i % 3) * 0.08), Math.min(w, h) * 0.35, i % 2 ? 'rgba(120,80,200,A)' : 'rgba(60,140,200,A)', 0.18);
      // planet surface with glowing plants
      g.fillStyle = grad(g, 0, h * 0.78, 0, h, [[0, '#2a2a48'], [1, '#121224']]); g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * 0.82); g.quadraticCurveTo(w * 0.5, h * 0.74, w, h * 0.82); g.lineTo(w, h); g.fill();
      const r = rng(61); for (let i = 0; i < 18; i++) { const x = r() * w, y = h * (0.8 + r() * 0.12), s = h * (0.05 + r() * 0.08); g.strokeStyle = '#3a5a4a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * s, y - s * 0.6, x + (r() - 0.5) * s * 0.5, y - s); g.stroke(); const col = ['255,120,160', '255,220,110', '130,230,255', '190,140,255'][i % 4]; glow(g, x, y - s, s * 0.4, `rgba(${col},A)`, 0.6); g.fillStyle = `rgb(${col})`; g.beginPath(); g.arc(x, y - s, s * 0.08, 0, 7); g.fill(); }
      grain(g, w, h, 0.05);
    },
    init() { this.f = parts('f', 50, w, h, 31); },
    tick(g, t) { g.globalCompositeOperation = 'lighter'; for (const p of this.f) { const x = p.x + Math.sin(t * 0.5 + p.p) * 40, y = h * 0.5 + p.y / h * h * 0.4 + Math.cos(t * 0.7 + p.p) * 20, a = 0.5 + 0.5 * Math.sin(t * 2 + p.p); glow(g, x, y, 10 * p.z + 4, 'rgba(255,240,150,A)', a * 0.6); } g.globalCompositeOperation = 'source-over'; }
  });
  DEF.coaster = (w, h) => ({
    tile: ['#2a1040', '#140620'], edge: '#7af0ff', glow: 'rgba(120,240,255,A)', hit: '#e0fcff',
    paint(g) {
      g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#07041a'], [0.6, '#1c0c3a'], [1, '#3a1040']]); g.fillRect(0, 0, w, h);
      stars(g, w, h, 400, 71, h, 1);
      planet(g, w * 0.8, h * 0.78, Math.min(w, h) * 0.3, [[0, '#ff9a6a'], [0.4, '#d85a7a'], [0.7, '#8a3a8a'], [1, '#4a1a5a']], 0, -0.7);
      glow(g, w * 0.15, h * 0.2, Math.min(w, h) * 0.3, 'rgba(255,120,200,A)', 0.2);
      grain(g, w, h, 0.05);
    },
    init() { this.s = parts('s', 140, w, h, 44); },
    tick(g, t) {
      g.globalCompositeOperation = 'lighter';
      const cx = w / 2, cy = h * 0.35;
      for (const p of this.s) { const k = (p.k + t * 0.5 * p.z) % 1, a = p.p, R = Math.pow(k, 2) * Math.max(w, h) * 0.9, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R, L = 4 + k * 60 * p.z; g.strokeStyle = `rgba(180,230,255,${k * 0.8})`; g.lineWidth = 0.6 + k * 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
      g.globalCompositeOperation = 'source-over';
    }
  });
  DEF.epicz = (w, h) => ({
    tile: ['#3a0a4a', '#12041e'], edge: '#ffef5a', glow: 'rgba(255,90,220,A)', hit: '#ffffff', storm: 1,
    paint(g) {
      g.fillStyle = grad(g, 0, 0, w, h, [[0, '#2a00ff'], [0.35, '#c000ff'], [0.65, '#ff0080'], [1, '#ff8a00']]); g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'multiply'; g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#3a3a6a'], [1, '#2a1030']]); g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
      stars(g, w, h, 500, 81, h, 1.2);
      // comic burst lines from the middle
      const cx = w / 2, cy = h * 0.4; for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; g.fillStyle = i % 2 ? 'rgba(255,255,120,0.07)' : 'rgba(255,80,220,0.06)'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * w * 2, cy + Math.sin(a) * w * 2); g.lineTo(cx + Math.cos(a + 0.065) * w * 2, cy + Math.sin(a + 0.065) * w * 2); g.fill(); }
      planet(g, w * 0.2, h * 0.75, Math.min(w, h) * 0.18, [[0, '#5affc8'], [0.5, '#3a8aff'], [1, '#8a3aff']], 0.9, 0.5);
      ringFront(g, w * 0.2, h * 0.75, Math.min(w, h) * 0.18, 0.9);
      grain(g, w, h, 0.06);
    },
    init() { this.s = parts('s', 70, w, h, 91); this.r = rng(2); },
    tick(g, t, fx) {
      g.globalCompositeOperation = 'lighter';
      for (const p of this.s) { const a = (t * (0.3 + p.z) + p.p), R = (t * 120 * p.z + p.y) % (Math.max(w, h) * 0.8), x = w / 2 + Math.cos(a) * R, y = h * 0.4 + Math.sin(a) * R; g.fillStyle = `hsla(${(p.k * 360 + t * 90) % 360},100%,70%,${0.8 * p.z})`; g.fillRect(x, y, 3, 3); }
      g.globalCompositeOperation = 'source-over';
      if (fx.boltNew) { fx.boltNew = 0; const x = w * (0.1 + this.r() * 0.8); this.bolt = bolt(x, 0, x + (this.r() - 0.5) * w * 0.4, h * 0.7, this.r); }
      stormTick.call(this, g, t, fx, `255,${150 + (t * 300 % 100) | 0},255`);
    }
  });

  function make(name, w, h) {
    const s = (DEF[name] || DEF.sun)(w, h);
    const bg = can(w, h); s.paint(bg.getContext('2d')); s.init && s.init(); s.bg = bg;
    return s;
  }
  // a small still picture of a scene for the song list
  const thumbs = {};
  function thumb(name, w, h) { const k = name + w + 'x' + h; if (!thumbs[k]) { const s = make(name, w, h), c = can(w, h), g = c.getContext('2d'); g.drawImage(s.bg, 0, 0); try { s.tick(g, 3, { flash: 0 }); } catch (e) { } thumbs[k] = c; } return thumbs[k]; }
  return { make, thumb, glow, rng, can, __cloud: cloud };
})();
