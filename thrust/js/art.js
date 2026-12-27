// Thrustwalker art: every texture is painted at load on a small canvas (no image files). Each one is a base
// colour with soft value noise, then many short brush dabs in nearby colours so it reads as painted by hand.
const Art = (() => {
  let Q = 'high';
  // ---------- small helpers ----------
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  // tiling value noise, 0..1
  function noise(W, H, seed, cells, oct = 4) {
    const out = new Float32Array(W * H); let amp = 1, sum = 0;
    for (let o = 0; o < oct; o++) {
      const n = cells << o, r = rng(seed * 31 + o * 7), g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = r();
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const fx = x / W * n, fy = y / H * n, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
        const a = g[(y0 % n) * n + x0 % n], b = g[(y0 % n) * n + (x0 + 1) % n], c = g[((y0 + 1) % n) * n + x0 % n], d = g[((y0 + 1) % n) * n + (x0 + 1) % n];
        out[y * W + x] += (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy) * amp;
      }
      sum += amp; amp *= 0.5;
    }
    for (let i = 0; i < out.length; i++) out[i] /= sum; return out;
  }
  function fill(W, H, f) { const c = canvas(W, H), x = c.getContext('2d'), im = x.createImageData(W, H); for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) { const [r, g, b] = f(i, y, y * W + i); const k = (y * W + i) * 4; im.data[k] = r; im.data[k + 1] = g; im.data[k + 2] = b; im.data[k + 3] = 255; } x.putImageData(im, 0, 0); return c; }
  // short brush dabs that wrap round the edges so the texture still tiles
  function dabs(c, n, cols, seed, size = [2, 8], alpha = [0.04, 0.12], len = [3, 14]) {
    const x = c.getContext('2d'), r = rng(seed), W = c.width, H = c.height; x.lineCap = 'round';
    for (let k = 0; k < n; k++) {
      const col = cols[(r() * cols.length) | 0]; x.strokeStyle = `rgba(${col},${alpha[0] + r() * (alpha[1] - alpha[0])})`; x.lineWidth = size[0] + r() * (size[1] - size[0]);
      const px = r() * W, py = r() * H, a = r() * 6.283, L = len[0] + r() * (len[1] - len[0]);
      for (const [ox, oy] of [[0, 0], [W, 0], [-W, 0], [0, H], [0, -H]]) { x.beginPath(); x.moveTo(px + ox, py + oy); x.lineTo(px + ox + Math.cos(a) * L, py + oy + Math.sin(a) * L); x.stroke(); }
    }
    return c;
  }
  const rgb = a => a.map(v => Math.round(v)).join(',');
  const shade = (c, k) => c.map(v => Math.max(0, Math.min(255, v * k)));
  function tex(c, srgb = true) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.encoding = THREE.sRGBEncoding; return t; }

  // ---------- painters ----------
  function plaster(base, seed) {
    const S = 256, n = noise(S, S, seed, 3, 4), f = noise(S, S, seed + 5, 20, 2);
    const c = fill(S, S, (x, y, i) => shade(base, 0.93 + n[i] * 0.1 + (f[i] - 0.5) * 0.04));
    dabs(c, 260, [rgb(shade(base, 1.08)), rgb(shade(base, 0.9)), rgb(shade(base, 1.0))], seed, [4, 14], [0.05, 0.12], [6, 20]);
    // a few worn patches near the bottom edge of the tile show plaster under the paint
    const x = c.getContext('2d'), r = rng(seed + 2);
    for (let k = 0; k < 3; k++) { x.fillStyle = `rgba(${rgb(shade(base, 0.82))},0.25)`; x.beginPath(); const px = r() * S, py = r() * S; x.ellipse(px, py, 6 + r() * 14, 3 + r() * 6, r() * 3, 0, 7); x.fill(); }
    return c;
  }
  function rooftiles(base, seed) {
    const S = 256, rows = 8, cols = 8, r = rng(seed), tone = []; for (let k = 0; k < rows * cols; k++) tone.push(0.86 + r() * 0.24);
    const n = noise(S, S, seed, 4, 3);
    const c = fill(S, S, (x, y, i) => {
      const ry = Math.floor(y / (S / rows)), off = ry % 2 ? S / cols / 2 : 0, cx = Math.floor(((x + off) % S) / (S / cols)) % cols, fy = (y % (S / rows)) / (S / rows), fx = (((x + off) % S) % (S / cols)) / (S / cols);
      const arch = Math.sin(fx * Math.PI), lip = fy > 0.82 ? 0.62 : 1;
      return shade(base, tone[ry * cols + cx] * (0.74 + arch * 0.32) * lip * (0.94 + n[i] * 0.12));
    });
    dabs(c, 200, [rgb(shade(base, 1.2)), rgb(shade(base, 0.7))], seed, [2, 5], [0.05, 0.12], [3, 9]);
    return c;
  }
  function planks(base, seed, rows = 4) {
    const S = 256, r = rng(seed), n = noise(S, S, seed, 2, 3), grain = noise(S, S, seed + 9, 24, 2), tone = [], cut = [];
    for (let k = 0; k < rows; k++) { tone.push(0.85 + r() * 0.25); cut.push(r() * S); }
    const c = fill(S, S, (x, y, i) => {
      const row = Math.floor(y / (S / rows)), fy = (y % (S / rows)) / (S / rows), gap = fy < 0.04 || Math.abs(x - cut[row]) < 1.5 ? 0.45 : 1;
      const g = 0.9 + Math.sin((x * 0.02 + grain[i] * 6 + row * 3)) * 0.06;
      return shade(base, tone[row] * g * gap * (0.94 + n[i] * 0.12));
    });
    dabs(c, 160, [rgb(shade(base, 1.15)), rgb(shade(base, 0.75))], seed, [1, 3], [0.06, 0.14], [10, 30]);
    return c;
  }
  function cobbles(base, seed) {
    const S = 256, r = rng(seed), pts = [];
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) pts.push([(i + 0.15 + r() * 0.7) * S / 8, (j + 0.15 + r() * 0.7) * S / 8, 0.82 + r() * 0.3]);
    const n = noise(S, S, seed, 6, 3);
    const c = fill(S, S, (x, y, i) => {
      let d1 = 1e9, d2 = 1e9, t = 1;
      for (const [px, py, tt] of pts) for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) { const d = (x - px - ox) ** 2 + (y - py - oy) ** 2; if (d < d1) { d2 = d1; d1 = d; t = tt; } else if (d < d2) d2 = d; }
      const edge = Math.sqrt(d2) - Math.sqrt(d1); const m = edge < 3 ? 0.55 : edge < 7 ? 0.8 + (edge - 3) * 0.05 : 1;
      return shade(base, t * m * (0.92 + n[i] * 0.14));
    });
    dabs(c, 120, ['255,250,240', '90,80,70'], seed, [2, 6], [0.04, 0.08], [3, 8]);
    return c;
  }
  function grass(base, seed) {
    const S = 256, n = noise(S, S, seed, 3, 4);
    const c = fill(S, S, (x, y, i) => shade(base, 0.86 + n[i] * 0.24));
    const x = c.getContext('2d'), r = rng(seed + 1); x.lineCap = 'round';
    for (let k = 0; k < 2200; k++) { const px = r() * S, py = r() * S, l = 3 + r() * 6, a = -1.57 + (r() - 0.5) * 0.9, k2 = 0.8 + r() * 0.5; x.strokeStyle = `rgba(${rgb(shade(base, k2))},${0.25 + r() * 0.35})`; x.lineWidth = 1 + r() * 1.4; for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) { x.beginPath(); x.moveTo(px + ox, py + oy); x.lineTo(px + ox + Math.cos(a) * l, py + oy + Math.sin(a) * l); x.stroke(); } }
    return c;
  }
  function rock(base, seed) {
    const S = 256, n = noise(S, S, seed, 4, 5), m = noise(S, S, seed + 4, 2, 2);
    const c = fill(S, S, (x, y, i) => { const strata = 0.92 + Math.sin(y * 0.09 + m[i] * 8) * 0.05; return shade(base, (0.78 + n[i] * 0.36) * strata); });
    dabs(c, 220, [rgb(shade(base, 1.25)), rgb(shade(base, 0.6))], seed, [2, 7], [0.05, 0.12], [4, 16]);
    return c;
  }
  function sand(base, seed) { const S = 256, n = noise(S, S, seed, 4, 4), r = rng(seed); const c = fill(S, S, (x, y, i) => shade(base, 0.92 + n[i] * 0.12 + (r() - 0.5) * 0.06)); dabs(c, 120, [rgb(shade(base, 1.08)), rgb(shade(base, 0.86))], seed, [3, 10], [0.04, 0.1], [8, 24]); return c; }
  function bricks(base, seed) {
    const S = 256, rows = 8, cols = 4, r = rng(seed), tone = []; for (let k = 0; k < rows * cols; k++) tone.push(0.8 + r() * 0.32); const n = noise(S, S, seed, 5, 3);
    return dabs(fill(S, S, (x, y, i) => { const ry = Math.floor(y / (S / rows)), off = ry % 2 ? S / cols / 2 : 0, fx = ((x + off) % S) % (S / cols), fy = y % (S / rows), cx = Math.floor(((x + off) % S) / (S / cols)); if (fx < 4 || fy < 4) return [196, 186, 170].map(v => v * (0.9 + n[i] * 0.12)); return shade(base, tone[ry * cols + cx] * (0.9 + n[i] * 0.16)); }), 120, ['255,230,200', '60,30,20'], seed, [2, 5], [0.05, 0.1]);
  }
  function metal(base, seed) { const S = 128, n = noise(S, S, seed, 3, 3); return dabs(fill(S, S, (x, y, i) => shade(base, 0.92 + n[i] * 0.12)), 90, [rgb(shade(base, 1.2)), rgb(shade(base, 0.7))], seed, [1, 3], [0.05, 0.12], [6, 18]); }
  function snow(seed) { const S = 256, n = noise(S, S, seed, 3, 4); return dabs(fill(S, S, (x, y, i) => [236, 242, 250].map(v => v * (0.94 + n[i] * 0.07))), 160, ['255,255,255', '190,206,228'], seed, [4, 14], [0.05, 0.12], [8, 24]); }
  function ice(seed) { const S = 256, n = noise(S, S, seed, 2, 4), c = fill(S, S, (x, y, i) => [168, 214, 236].map(v => v * (0.9 + n[i] * 0.16))); const x = c.getContext('2d'), r = rng(seed); x.strokeStyle = 'rgba(255,255,255,0.45)'; x.lineWidth = 1; for (let k = 0; k < 40; k++) { let px = r() * 256, py = r() * 256; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 4; j++) { px += (r() - 0.5) * 50; py += (r() - 0.5) * 50; x.lineTo(px, py); } x.stroke(); } return dabs(c, 80, ['255,255,255'], seed, [6, 18], [0.04, 0.1], [20, 60]); }
  function logs(base, seed) {
    const S = 256, rows = 6, r = rng(seed), n = noise(S, S, seed, 3, 3), tone = []; for (let k = 0; k < rows; k++) tone.push(0.85 + r() * 0.25);
    return dabs(fill(S, S, (x, y, i) => { const row = Math.floor(y / (S / rows)), fy = (y % (S / rows)) / (S / rows), round = Math.sin(fy * Math.PI) ** 0.6; return shade(base, tone[row] * (0.5 + round * 0.55) * (0.92 + n[i] * 0.14)); }), 200, [rgb(shade(base, 1.2)), rgb(shade(base, 0.7))], seed, [1, 3], [0.05, 0.12], [14, 40]);
  }
  // a window as a picture: dark wood frame, glazing bars and warm light (night-lit look, read by day too)
  function windowPic(arch, seed) {
    const W = 128, H = 192, c = canvas(W, H), x = c.getContext('2d'), r = rng(seed);
    const shape = inset => { x.beginPath(); if (arch) { x.moveTo(inset, H - inset); x.lineTo(inset, W / 2); x.arc(W / 2, W / 2, W / 2 - inset, Math.PI, 0); x.lineTo(W - inset, H - inset); } else x.rect(inset, inset, W - inset * 2, H - inset * 2); x.closePath(); };
    x.fillStyle = '#4a3020'; shape(1); x.fill();
    const g = x.createLinearGradient(0, 12, 0, H - 12); g.addColorStop(0, '#e9a85a'); g.addColorStop(0.6, '#ffcf7e'); g.addColorStop(1, '#ffe0a2'); x.fillStyle = g; shape(13); x.fill();
    for (let k = 0; k < 50; k++) { x.fillStyle = `rgba(${200 + r() * 55},${120 + r() * 80},${40 + r() * 40},${0.05 + r() * 0.12})`; x.fillRect(14 + r() * (W - 28), 20 + r() * (H - 34), 4 + r() * 12, 3 + r() * 8); }
    x.strokeStyle = '#4a3020'; x.lineWidth = 6; x.beginPath(); x.moveTo(W / 2, 12); x.lineTo(W / 2, H - 12); x.moveTo(12, H * 0.58); x.lineTo(W - 12, H * 0.58); if (arch) { x.moveTo(12, W / 2 + 4); x.lineTo(W - 12, W / 2 + 4); } x.stroke();
    return c;
  }
  function awning(col, seed) { const W = 256, H = 64, c = canvas(W, H), x = c.getContext('2d'); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f3efe4' : col; x.fillRect(i * W / 8, 0, W / 8 + 1, H); } return dabs(c, 120, ['255,255,255', '60,40,30'], seed, [2, 6], [0.03, 0.07]); }
  function leaves(base, seed) {
    // a clump of leaves on transparent, for bushes and tree crowns cards
    const S = 256, c = canvas(S, S), x = c.getContext('2d'), r = rng(seed);
    for (let k = 0; k < 420; k++) { const a = r() * 6.28, d = Math.sqrt(r()) * S * 0.44, px = S / 2 + Math.cos(a) * d, py = S / 2 + Math.sin(a) * d, k2 = 0.7 + (1 - d / (S * 0.44)) * 0.25 + r() * 0.2; x.fillStyle = `rgb(${rgb(shade(base, k2))})`; x.beginPath(); x.ellipse(px, py, 7 + r() * 7, 4 + r() * 4, r() * 3, 0, 7); x.fill(); }
    const t = tex(c); return t;
  }

  function seaPic(seed) { const S = 256, n = noise(S, S, seed, 3, 3); const c = fill(S, S, (x, y, i) => [44 + n[i] * 30, 150 + n[i] * 40, 196 + n[i] * 30]); const x = c.getContext('2d'), r = rng(seed); x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineCap = 'round'; for (let k = 0; k < 90; k++) { const px = r() * S, py = r() * S, l = 6 + r() * 16; x.lineWidth = 1 + r() * 1.5; for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) { x.beginPath(); x.moveTo(px + ox - l / 2, py + oy); x.quadraticCurveTo(px + ox, py + oy - 2, px + ox + l / 2, py + oy); x.stroke(); } } return c; }
  // ---------- materials ----------
  const mats = {};
  const PAL = {
    plasterSalmon: [226, 150, 122], plasterTeal: [126, 190, 182], plasterCream: [242, 220, 174], plasterLilac: [184, 166, 212], plasterSky: [158, 198, 232], plasterWhite: [240, 236, 226], plasterButter: [240, 206, 120],
    roofPurple: [130, 98, 190], roofBlue: [66, 102, 206], roofRed: [190, 84, 56], roofTeal: [54, 142, 142], roofSlate: [96, 104, 120], roofSnow: [230, 236, 244]
  };
  function std(o) { if (Q === 'high') return new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.88, metalness: 0 }, o)); const l = {}; for (const k of ['map', 'color', 'transparent', 'opacity', 'alphaTest', 'side', 'depthWrite', 'emissive', 'emissiveMap', 'vertexColors']) if (o[k] !== undefined) l[k] = o[k]; return new THREE.MeshLambertMaterial(l); }
  const defs = {
    grass: () => std({ map: tex(grass([110, 178, 82], 5)) }), grassDark: () => std({ map: tex(grass([84, 150, 70], 6)) }),
    sand: () => std({ map: tex(sand([232, 214, 168], 7)) }), path: () => std({ map: tex(sand([206, 186, 150], 8)) }),
    cobbles: () => std({ map: tex(cobbles([186, 176, 160], 9)) }), rock: () => std({ map: tex(rock([150, 140, 128], 10)) }), cliff: () => std({ map: tex(rock([168, 150, 126], 11)) }), mine: () => std({ map: tex(rock([110, 96, 86], 12)) }),
    wood: () => std({ map: tex(planks([150, 104, 64], 13)) }), woodDark: () => std({ map: tex(planks([96, 64, 42], 14, 5)) }), woodPale: () => std({ map: tex(planks([196, 160, 112], 15)) }), deck: () => std({ map: tex(planks([168, 120, 76], 16, 6)) }),
    bricks: () => std({ map: tex(bricks([176, 90, 66], 17)) }), stone: () => std({ map: tex(cobbles([170, 168, 160], 18)) }),
    iron: () => std({ map: tex(metal([70, 74, 82], 19)), metalness: 0.5, roughness: 0.5 }), steel: () => std({ map: tex(metal([170, 176, 184], 20)), metalness: 0.7, roughness: 0.35 }), brass: () => std({ map: tex(metal([206, 160, 70], 21)), metalness: 0.85, roughness: 0.3 }), copper: () => std({ map: tex(metal([196, 110, 70], 22)), metalness: 0.7, roughness: 0.4 }),
    snow: () => std({ map: tex(snow(23)) }), ice: () => std({ map: tex(ice(24)), roughness: 0.1, metalness: 0.1 }), logs: () => std({ map: tex(logs([128, 82, 48], 25)) }),
    glass: () => std({ color: 0xcfe8f0, transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide }),
    win: () => new THREE.MeshBasicMaterial({ map: tex(windowPic(false, 31)) }), winArch: () => new THREE.MeshBasicMaterial({ map: tex(windowPic(true, 32)), transparent: true, alphaTest: 0.5 }),
    dark: () => new THREE.MeshBasicMaterial({ color: 0x0b0a09 }), water: () => std({ color: 0x2aa6c8, transparent: true, opacity: 0.85, roughness: 0.1, metalness: 0.2 }),
    cloth: () => std({ map: tex(plaster([224, 210, 176], 33)) }), rope: () => std({ color: 0xb59466 }),
    bush: () => std({ map: leaves([88, 160, 70], 34), alphaTest: 0.5, side: THREE.DoubleSide }), crown: () => std({ map: leaves([70, 140, 64], 35), alphaTest: 0.5, side: THREE.DoubleSide }), pine: () => std({ map: leaves([52, 104, 74], 36), alphaTest: 0.5, side: THREE.DoubleSide }),
    bark: () => std({ map: tex(planks([110, 78, 52], 37, 2)) }), palmBark: () => std({ map: tex(logs([150, 116, 80], 38)) }),
    glow: () => new THREE.MeshBasicMaterial({ color: 0xffd890 }),
    terrain: () => std({ map: tex(grass([236, 236, 230], 42)), vertexColors: true }),
    sea: () => std({ map: tex(seaPic(43)), transparent: true, opacity: 0.9, roughness: 0.15, metalness: 0.1 }),
    door: () => std({ map: tex(planks([120, 80, 50], 44, 1)) }),
  };
  function mat(k) {
    if (mats[k]) return mats[k];
    if (defs[k]) return mats[k] = defs[k]();
    if (PAL[k] && k.startsWith('plaster')) return mats[k] = std({ map: tex(plaster(PAL[k], k.length * 13)) });
    if (PAL[k] && k.startsWith('roof')) return mats[k] = std({ map: tex(rooftiles(PAL[k], k.length * 17)) });
    if (k.startsWith('awn:')) return mats[k] = std({ map: tex(awning(k.slice(4), 40)), side: THREE.DoubleSide });
    if (k.startsWith('#')) return mats[k] = std({ color: new THREE.Color(k) });
    if (k.startsWith('paint:')) return mats[k] = std({ map: tex(metal(new THREE.Color(k.slice(6)).toArray().map(v => v * 255), 41)), roughness: 0.6 });
    throw new Error('no material ' + k);
  }
  return { mat, setQuality(q) { Q = q; }, rng, canvas, noise, dabs, tex, PAL, get Q() { return Q; } };
})();
