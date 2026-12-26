// Thrustwalker textures: painted at load on small canvases (no image files), on top of the shared painters in tex.js.
// Every surface gets brush-stroke colour variation so it reads as painted by hand, and most get a bump map.
const Paint = (() => {
  const { rng, fbm, paint, grey, tex, clamp, canvas } = Tex;
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const out = (col, bump) => ({ map: tex(col), bump: bump ? tex(bump, 0, false) : null });
  // short dabs of colour laid over a canvas, like a brush going over it
  function dabs(c, n, cols, seed, size = [2, 9], alpha = [0.04, 0.12]) {
    const x = c.getContext('2d'), r = rng(seed), W = c.width, H = c.height; x.lineCap = 'round';
    for (let k = 0; k < n; k++) {
      const col = cols[(r() * cols.length) | 0]; x.strokeStyle = `rgba(${col},${alpha[0] + r() * (alpha[1] - alpha[0])})`;
      x.lineWidth = size[0] + r() * (size[1] - size[0]); const px = r() * W, py = r() * H, a = r() * 6.28, L = 3 + r() * 14;
      for (const [ox, oy] of [[0, 0], [W, 0], [-W, 0], [0, H], [0, -H]]) { x.beginPath(); x.moveTo(px + ox, py + oy); x.lineTo(px + ox + Math.cos(a) * L, py + oy + Math.sin(a) * L); x.stroke(); }
    }
  }
  // whitewashed plaster: soft lumps, hairline cracks, a little grime at the bottom when tall
  function plaster(seed = 1, base = [236, 230, 216]) {
    const S = 256, n = fbm(S, S, seed, 3, 5, 0.55), f = fbm(S, S, seed + 3, 24, 3, 0.5), bump = new Float32Array(S * S);
    const col = paint(S, S, (x, y, i) => { bump[i] = n[i] * 0.6 + f[i] * 0.4; return base.map(v => v * (0.94 + n[i] * 0.07 + (f[i] - 0.5) * 0.03)); });
    dabs(col, 220, ['255,252,240', '200,190,170', '226,214,190'], seed, [3, 12], [0.03, 0.08]);
    const x = col.getContext('2d'), r = rng(seed + 9); x.strokeStyle = 'rgba(120,110,95,0.35)'; x.lineWidth = 0.7;
    for (let k = 0; k < 6; k++) { let px = r() * S, py = r() * S; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 7; j++) { px += (r() - 0.5) * 16; py += r() * 12; x.lineTo(px, py); } x.stroke(); }
    return out(col, grey(S, S, bump));
  }
  // terracotta roof tiles in rows (for porches, chimneys, the windmill cap)
  function tiles(seed = 2, base = [178, 86, 52]) {
    const S = 256, n = fbm(S, S, seed, 4, 4, 0.5), r = rng(seed), bump = new Float32Array(S * S), rows = 8, cols = 6, tone = [];
    for (let k = 0; k < rows * cols; k++) tone.push(0.82 + r() * 0.3);
    const col = paint(S, S, (x, y, i) => {
      const ry = Math.floor(y / (S / rows)), off = ry % 2 ? S / cols / 2 : 0, cx = Math.floor(((x + off) % S) / (S / cols)), fy = (y % (S / rows)) / (S / rows), fx = (((x + off) % S) % (S / cols)) / (S / cols);
      const arch = Math.sin(fx * Math.PI), edge = fy > 0.86 ? 0.55 : 1; bump[i] = arch * 0.7 * (1 - fy * 0.4) + n[i] * 0.2;
      return base.map(v => v * tone[ry * cols + cx] * (0.7 + arch * 0.35) * edge * (0.9 + n[i] * 0.2));
    });
    dabs(col, 300, ['90,40,20', '230,150,100', '120,130,90'], seed, [2, 6], [0.04, 0.1]);
    return out(col, grey(S, S, bump));
  }
  // cobbles for the square: rounded stones with mortar, worn and uneven
  function cobbles(seed = 3, base = [150, 140, 126]) {
    const S = 256, r = rng(seed), pts = [], n = fbm(S, S, seed, 6, 4, 0.5), bump = new Float32Array(S * S);
    for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) pts.push([(i + 0.2 + r() * 0.6) * S / 9, (j + 0.2 + r() * 0.6) * S / 9, 0.75 + r() * 0.4, [r(), r()]]);
    const col = paint(S, S, (x, y, i) => {
      let d1 = 1e9, d2 = 1e9, best = null;
      for (const p of pts) { let dx = Math.abs(x - p[0]); dx = Math.min(dx, S - dx); let dy = Math.abs(y - p[1]); dy = Math.min(dy, S - dy); const d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; best = p; } else if (d < d2) d2 = d; }
      const e = Math.sqrt(d2) - Math.sqrt(d1), m = clamp(e / 4, 0, 1); bump[i] = m * (0.6 + n[i] * 0.4);
      const c = base.map((v, k) => v * best[2] * (0.88 + n[i] * 0.24) * (k === 0 ? 1 + best[3][0] * 0.08 : k === 2 ? 1 + best[3][1] * 0.06 : 1));
      return mix([70, 64, 56], c, Math.pow(m, 0.6));
    });
    return out(col, grey(S, S, bump));
  }
  // warm sand with ripples and specks
  function sand(seed = 4, base = [226, 204, 160]) {
    const S = 256, n = fbm(S, S, seed, 4, 5, 0.55), f = fbm(S, S, seed + 7, 48, 2, 0.5), r = rng(seed), bump = new Float32Array(S * S);
    const col = paint(S, S, (x, y, i) => { const rip = Math.sin((y + n[i] * 40) * 0.25) * 0.5 + 0.5; bump[i] = rip * 0.4 + f[i] * 0.6; return base.map(v => v * (0.88 + n[i] * 0.16 + rip * 0.04 + (f[i] - 0.5) * 0.1)); });
    const x = col.getContext('2d'); for (let k = 0; k < 900; k++) { x.fillStyle = r() < 0.5 ? 'rgba(120,100,80,0.35)' : 'rgba(255,250,235,0.4)'; x.fillRect(r() * S, r() * S, 1, 1); }
    return out(col, grey(S, S, bump));
  }
  // meadow grass seen from above: many painted blade strokes over a mottled base
  function grass(seed = 5, base = [96, 140, 64], tip = [170, 196, 104]) {
    const S = 256, n = fbm(S, S, seed, 3, 5, 0.55), bump = new Float32Array(S * S);
    const col = paint(S, S, (x, y, i) => { bump[i] = n[i]; return mix(base.map(v => v * 0.75), base, n[i]); });
    const x = col.getContext('2d'), r = rng(seed); x.lineCap = 'round';
    for (let k = 0; k < 2600; k++) {
      const px = r() * S, py = r() * S, t = r(), c = mix(base.map(v => v * 0.7), tip, t); x.strokeStyle = `rgba(${c.map(Math.round)},${0.35 + r() * 0.4})`; x.lineWidth = 0.8 + r() * 1.2;
      const L = 3 + r() * 7, bend = (r() - 0.5) * 4; for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) { x.beginPath(); x.moveTo(px + ox, py + oy); x.quadraticCurveTo(px + ox + bend * 0.5, py + oy - L * 0.6, px + ox + bend, py + oy - L); x.stroke(); }
    }
    const bc = grey(S, S, bump); return out(col, bc);
  }
  // fresh snow: blue-white with soft drifts and sparkle specks
  function snow(seed = 6) {
    const S = 256, n = fbm(S, S, seed, 3, 5, 0.55), f = fbm(S, S, seed + 5, 32, 3, 0.5), r = rng(seed), bump = new Float32Array(S * S);
    const col = paint(S, S, (x, y, i) => { bump[i] = n[i] * 0.7 + f[i] * 0.3; return mix([196, 210, 230], [248, 250, 255], clamp(n[i] * 1.3 - 0.1 + (f[i] - 0.5) * 0.3, 0, 1)); });
    const x = col.getContext('2d'); for (let k = 0; k < 500; k++) { x.fillStyle = `rgba(255,255,255,${0.5 + r() * 0.5})`; x.fillRect(r() * S, r() * S, 1, 1); }
    dabs(col, 200, ['170,190,225', '255,255,255'], seed, [4, 14], [0.03, 0.07]);
    return out(col, grey(S, S, bump));
  }
  // lake ice: deep blue-green with white cracks and trapped bubbles
  function ice(seed = 7) {
    const S = 256, n = fbm(S, S, seed, 3, 5, 0.55), c2 = fbm(S, S, seed + 2, 10, 4, 0.5), r = rng(seed);
    const col = paint(S, S, (x, y, i) => { const cr = Math.abs(c2[i] - 0.5) < 0.012 ? 1 : 0; return mix([92, 150, 176], [190, 226, 236], n[i]).map(v => v * (1 + cr * 0.4)).map(v => Math.min(255, v)); });
    const x = col.getContext('2d'); for (let k = 0; k < 120; k++) { x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 0.6; x.beginPath(); x.arc(r() * S, r() * S, 0.6 + r() * 2.2, 0, 6.28); x.stroke(); }
    dabs(col, 160, ['255,255,255', '60,110,140'], seed, [6, 20], [0.03, 0.06]);
    return out(col);
  }
  // painted metal: a colour coat over steel, chipped at the edges of the canvas tiles, scuffed and streaked
  function painted(base = [214, 110, 54], seed = 8, wear = 1) {
    const S = 256, n = fbm(S, S, seed, 3, 4, 0.5), chip = fbm(S, S, seed + 4, 16, 4, 0.55), r = rng(seed), bump = new Float32Array(S * S);
    const col = paint(S, S, (x, y, i) => {
      const bare = chip[i] > 0.8 - 0.03 * wear ? 1 : 0; bump[i] = bare ? 0.2 : 0.6 + n[i] * 0.2;
      return bare ? mix([96, 98, 102], [150, 150, 152], n[i]) : base.map(v => v * (0.92 + n[i] * 0.1));
    });
    const x = col.getContext('2d');
    for (let k = 0; k < 50 * wear; k++) { x.strokeStyle = `rgba(${r() < 0.6 ? '255,255,255' : '30,25,20'},${0.03 + r() * 0.07})`; x.lineWidth = 0.6 + r(); const px = r() * S, py = r() * S; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 18, py + (r() - 0.5) * 18); x.stroke(); }
    for (let k = 0; k < 12 * wear; k++) { const px = r() * S, g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, 'rgba(60,40,20,0)'); g.addColorStop(1, 'rgba(60,40,20,0.12)'); x.fillStyle = g; x.fillRect(px, r() * S * 0.5, 1 + r() * 3, S); }
    return out(col, grey(S, S, bump));
  }
  // enamel paint on sheet metal, as on a hand-textured model: one flat coat with faint brush marks, chipped back to
  // bare steel only along the edges of each panel (the UVs of a box run 0..1 across every face), a few scratches
  function enamel(seed = 21) {
    const S = 256, n = fbm(S, S, seed, 2, 3, 0.5), ch = fbm(S, S, seed + 3, 10, 4, 0.55), r = rng(seed), bump = new Float32Array(S * S);
    const col = paint(S, S, (x, y, i) => {
      const e = Math.min(x, y, S - 1 - x, S - 1 - y) / S; // 0 at a panel edge
      const lim = 0.008 + ch[i] * 0.034, bare = e < lim && ch[i] > 0.54, rim = !bare && e < lim + 0.008 && ch[i] > 0.5;
      bump[i] = bare ? 0.35 : 0.62 + n[i] * 0.05;
      if (bare) return mix([118, 120, 124], [168, 170, 172], n[i]);
      if (rim) return [200, 198, 194];
      return [246, 244, 240].map(v => v * (0.965 + n[i] * 0.05 - (y / S) * 0.025));
    });
    const x = col.getContext('2d');
    // brush marks running one way, barely there
    for (let k = 0; k < 90; k++) { x.strokeStyle = `rgba(${r() < 0.5 ? '255,255,255' : '120,110,100'},${0.025 + r() * 0.035})`; x.lineWidth = 2 + r() * 4; const px = r() * S, py = r() * S; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 14 + r() * 30, py + (r() - 0.5) * 3); x.stroke(); }
    // a few scratches down to the metal
    for (let k = 0; k < 7; k++) { x.strokeStyle = `rgba(150,150,154,${0.35 + r() * 0.3})`; x.lineWidth = 0.8; const px = 20 + r() * (S - 40), py = 20 + r() * (S - 40), a = r() * 6.28, L = 6 + r() * 16; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * L * 0.5 + 2, py + Math.sin(a) * L * 0.5, px + Math.cos(a) * L, py + Math.sin(a) * L); x.stroke(); }
    // a little grime settled along the bottom edge
    const g = x.createLinearGradient(0, S * 0.86, 0, S); g.addColorStop(0, 'rgba(70,60,50,0)'); g.addColorStop(1, 'rgba(70,60,50,0.16)'); x.fillStyle = g; x.fillRect(0, S * 0.86, S, S * 0.14);
    const t = out(col, grey(S, S, bump)); t.map.wrapS = t.map.wrapT = THREE.ClampToEdgeWrapping; if (t.bump) t.bump.wrapS = t.bump.wrapT = THREE.ClampToEdgeWrapping; return t;
  }
  // dark bluish steel heated to straw and blue near one end (the thruster bells)
  function heat(seed = 9) {
    const W = 64, H = 256, n = fbm(W, H, seed, 2, 3, 0.5);
    const col = paint(W, H, (x, y, i) => { const t = y / H; const c = t < 0.35 ? mix([62, 66, 76], [120, 96, 140], t / 0.35) : t < 0.7 ? mix([120, 96, 140], [70, 110, 190], (t - 0.35) / 0.35) : mix([70, 110, 190], [214, 170, 92], (t - 0.7) / 0.3); return c.map(v => v * (0.85 + n[i] * 0.3)); });
    const t = tex(col); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return { map: t };
  }
  // rough grey-brown cliff rock with strata and lichen
  function cliff(seed = 10, base = [138, 124, 108]) {
    const S = 256, n = fbm(S, S, seed, 4, 6, 0.55), st = fbm(S, S, seed + 1, 2, 3, 0.5), li = fbm(S, S, seed + 2, 12, 3, 0.5), bump = new Float32Array(S * S);
    const col = paint(S, S, (x, y, i) => {
      const band = Math.sin((y + st[i] * 60) * 0.12) * 0.5 + 0.5; bump[i] = n[i] * 0.7 + band * 0.3;
      let c = base.map(v => v * (0.7 + n[i] * 0.45 + band * 0.08)); if (li[i] > 0.66) c = mix(c, [150, 160, 96], (li[i] - 0.66) * 2.2); return c;
    });
    dabs(col, 200, ['60,50,40', '210,200,180'], seed, [2, 8], [0.04, 0.1]);
    return out(col, grey(S, S, bump));
  }
  // brass for gears and the clock: warm, polished on edges, darker in recesses
  function brass(seed = 11) { const m = Tex.metal([196, 150, 70], seed, 1); return m; }
  // the robot's display face background: dark glass with a fine LED grid (the face itself is drawn by Bot)
  function screenGrid(W, H, px) {
    const c = canvas(W, H), x = c.getContext('2d'); x.fillStyle = '#05070a'; x.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += px) for (let X = 0; X < W; X += px) { x.fillStyle = 'rgba(70,90,100,0.18)'; x.beginPath(); x.arc(X + px / 2, y + px / 2, px * 0.34, 0, 6.28); x.fill(); }
    return c;
  }
  // sky dome: a vertical gradient with sun haze, drawn into an equirectangular strip
  function skyGrad(top, mid, low, sunCol, sunU = 0.25, sunV = 0.4) {
    const W = 1024, H = 512, c = canvas(W, H), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, `rgb(${top})`); g.addColorStop(0.42, `rgb(${mid})`); g.addColorStop(0.5, `rgb(${low})`); g.addColorStop(1, `rgb(${low})`); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (const off of [0, -W, W]) { const rg = x.createRadialGradient(sunU * W + off, sunV * H, 0, sunU * W + off, sunV * H, H * 0.6); rg.addColorStop(0, `rgba(${sunCol},0.55)`); rg.addColorStop(0.3, `rgba(${sunCol},0.18)`); rg.addColorStop(1, `rgba(${sunCol},0)`); x.fillStyle = rg; x.fillRect(0, 0, W, H); }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.mapping = THREE.EquirectangularReflectionMapping; return t;
  }
  // a painted cumulus cloud on transparent: soft lobes, lit from above, shaded underneath
  function cloud(seed = 12, tint = [255, 250, 244], shade = [176, 186, 206]) {
    const W = 512, H = 256, c = canvas(W, H), x = c.getContext('2d'), r = rng(seed), lobes = [];
    for (let k = 0; k < 16; k++) { const t = k / 15; lobes.push([W * (0.15 + t * 0.7) + (r() - 0.5) * 40, H * (0.62 - Math.sin(t * Math.PI) * (0.18 + r() * 0.16)), 40 + r() * 46 * Math.sin(t * Math.PI + 0.3)]); }
    for (const pass of [0, 1]) for (const [px, py, rad] of lobes) {
      const g = x.createRadialGradient(px, py - rad * 0.3, rad * 0.1, px, py, rad);
      const top = pass ? tint : shade; g.addColorStop(0, `rgba(${top},${pass ? 0.95 : 0.9})`); g.addColorStop(0.7, `rgba(${pass ? tint : shade},${pass ? 0.55 : 0.6})`); g.addColorStop(1, `rgba(${shade},0)`);
      x.fillStyle = g; x.beginPath(); x.arc(px, py - (pass ? rad * 0.18 : 0), rad * (pass ? 0.86 : 1), 0, 6.28); x.fill();
    }
    x.globalCompositeOperation = 'destination-in'; const fade = x.createLinearGradient(0, 0, 0, H); fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(0.78, 'rgba(0,0,0,1)'); fade.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = fade; x.fillRect(0, 0, W, H);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  // wooden chalet logs: horizontal logs with dark gaps and end grain feel
  function logs(seed = 13, base = [134, 92, 58]) {
    const S = 256, n = fbm(S, S, seed, 2, 4, 0.5), g = fbm(S, S, seed + 3, 32, 2, 0.5), bump = new Float32Array(S * S), r = rng(seed), rows = 8, tone = [];
    for (let k = 0; k < rows; k++) tone.push(0.82 + r() * 0.28);
    const col = paint(S, S, (x, y, i) => { const ry = Math.floor(y / (S / rows)), fy = (y % (S / rows)) / (S / rows), round = Math.sin(fy * Math.PI); bump[i] = round * 0.8 + g[i] * 0.2; const gap = round < 0.25 ? 0.4 : 1; return base.map(v => v * tone[ry] * gap * (0.7 + round * 0.35) * (0.88 + n[i] * 0.2 + (g[i] - 0.5) * 0.15)); });
    return out(col, grey(S, S, bump));
  }
  // old bricks with soft mortar lines, each brick its own tone, worn corners and soot
  function bricks(seed = 17, base = [168, 96, 70]) {
    const S = 256, rows = 8, cols = 4, n = fbm(S, S, seed, 6, 4, 0.5), r = rng(seed), tone = [], bump = new Float32Array(S * S);
    for (let k = 0; k < rows * cols * 2; k++) tone.push([0.8 + r() * 0.35, (r() - 0.5) * 0.12]);
    const col = paint(S, S, (x, y, i) => {
      const bh = S / rows, ry = Math.floor(y / bh), off = ry % 2 ? S / cols / 2 : 0, bw = S / cols, xx = (x + off) % S, cx = Math.floor(xx / bw), fx = (xx % bw) / bw, fy = (y % bh) / bh;
      const m = Math.min(fx * bw, (1 - fx) * bw, fy * bh, (1 - fy) * bh), edge = clamp((m - 1.5) / 3, 0, 1); bump[i] = edge * (0.7 + n[i] * 0.3);
      const t = tone[ry * cols + cx]; const c = base.map((v, k) => v * t[0] * (1 + (k === 0 ? t[1] : -t[1] * 0.5)) * (0.86 + n[i] * 0.26));
      return mix([150, 140, 124], c, edge);
    });
    dabs(col, 160, ['40,30,25', '230,210,190'], seed, [3, 10], [0.03, 0.08]);
    return out(col, grey(S, S, bump));
  }
  // dark mine rock with wet sheen and ore flecks
  function mineRock(seed = 14) {
    const S = 256, n = fbm(S, S, seed, 4, 6, 0.55), f = fbm(S, S, seed + 8, 20, 3, 0.5), r = rng(seed), bump = new Float32Array(S * S);
    const col = paint(S, S, (x, y, i) => { bump[i] = n[i]; return mix([34, 30, 30], [96, 84, 74], n[i]).map(v => v * (0.9 + (f[i] - 0.5) * 0.3)); });
    const x = col.getContext('2d'); for (let k = 0; k < 160; k++) { x.fillStyle = r() < 0.7 ? 'rgba(200,160,90,0.6)' : 'rgba(120,200,220,0.5)'; x.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2); }
    return out(col, grey(S, S, bump));
  }
  // glass panes with a faint frost/dirt and reflections streaks
  function glass(seed = 15) {
    const S = 128, c = canvas(S), x = c.getContext('2d'), r = rng(seed); x.fillStyle = 'rgba(200,230,230,0.25)'; x.fillRect(0, 0, S, S);
    for (let k = 0; k < 8; k++) { x.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.1})`; x.save(); x.translate(r() * S, 0); x.rotate(0.5); x.fillRect(0, -20, 4 + r() * 10, S * 2); x.restore(); }
    x.strokeStyle = 'rgba(60,70,60,0.8)'; x.lineWidth = 5; x.strokeRect(0, 0, S, S);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  // wooden crate: planks with a cross brace, stencil marks
  function crate(seed = 16) {
    const W = 256, c = canvas(W), x = c.getContext('2d'), w = Tex.wood(seed, [150, 108, 64], 5); x.drawImage(w.map.image, 0, 0, W, W);
    x.strokeStyle = '#5a3a20'; x.lineWidth = 22; x.strokeRect(11, 11, W - 22, W - 22); x.beginPath(); x.moveTo(20, 20); x.lineTo(W - 20, W - 20); x.stroke();
    x.strokeStyle = 'rgba(255,220,170,0.18)'; x.lineWidth = 3; x.strokeRect(4, 4, W - 8, W - 8);
    x.fillStyle = 'rgba(40,24,12,0.8)'; for (const [px, py] of [[22, 22], [W - 22, 22], [22, W - 22], [W - 22, W - 22]]) { x.beginPath(); x.arc(px, py, 4, 0, 6.28); x.fill(); }
    return Tex.tex(c);
  }
  return { enamel, bricks, plaster, tiles, cobbles, sand, grass, snow, ice, painted, heat, cliff, brass, screenGrid, skyGrad, cloud, logs, mineRock, glass, crate, dabs, mix };
})();
