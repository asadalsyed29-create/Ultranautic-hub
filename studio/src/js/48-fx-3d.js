/* ================= Studio Prism: 3D effects, 3D textures and 3D brushes ================= */
/* Every effect turns the picture into a height map, lights it like a real surface and keeps its colours
   (or swaps them for a material such as chrome, gold, clay, glass, stone or a circuit board).
   They live in FILT, so Photo's Filter menu lists them; Draw gets them from its Effects button. */

/* ---------- shared tools ---------- */
function f3BoxH(s, o, W, H, r) { const k = 1 / (2 * r + 1); for (let y = 0; y < H; y++) { const b = y * W; let a = s[b] * (r + 1); for (let i = 1; i <= r; i++) a += s[b + Math.min(i, W - 1)]; for (let x = 0; x < W; x++) { o[b + x] = a * k; a += s[b + Math.min(x + r + 1, W - 1)] - s[b + Math.max(x - r, 0)]; } } }
function f3BoxV(s, o, W, H, r) { const k = 1 / (2 * r + 1); for (let x = 0; x < W; x++) { let a = s[x] * (r + 1); for (let i = 1; i <= r; i++) a += s[Math.min(i, H - 1) * W + x]; for (let y = 0; y < H; y++) { o[y * W + x] = a * k; a += s[Math.min(y + r + 1, H - 1) * W + x] - s[Math.max(y - r, 0) * W + x]; } } }
// soft blur of a number map (three box passes look like a real blur)
function f3Blur(a, W, H, r) {
  r = Math.round(r / 1.7); if (r < 1) return a;
  let s = a; const t = new Float32Array(a.length);
  for (let i = 0; i < 3; i++) { const o = new Float32Array(a.length); f3BoxH(s, t, W, H, r); f3BoxV(t, o, W, H, r); s = o; }
  return s;
}
// blur along x only (brushed metal, fibres)
function f3BlurX(a, W, H, r) { r = Math.round(r); if (r < 1) return a; const t = new Float32Array(a.length), o = new Float32Array(a.length); f3BoxH(a, t, W, H, r); f3BoxH(t, o, W, H, r); return o; }
// distance from every inside pixel to the nearest outside pixel (exact)
function f3Edt(inside, W, H) {
  const INF = 1e20, n = Math.max(W, H), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1), g = new Float64Array(W * H);
  for (let i = 0; i < g.length; i++) g[i] = inside[i] ? INF : 0;
  const dt = len => { let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 1; q < len; q++) { let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); } k++; v[k] = q; z[k] = s; z[k + 1] = INF; } k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; } };
  for (let x = 0; x < W; x++) { for (let y = 0; y < H; y++) f[y] = g[y * W + x]; dt(H); for (let y = 0; y < H; y++) g[y * W + x] = d[y]; }
  const out = new Float32Array(W * H);
  for (let y = 0; y < H; y++) { for (let x = 0; x < W; x++) f[x] = g[y * W + x]; dt(W); for (let x = 0; x < W; x++) out[y * W + x] = Math.sqrt(d[x]); }
  return out;
}
function f3Hash(i, j, s) { let h = (i * 374761393 + j * 668265263 + (s | 0) * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
// smooth value noise that never repeats (hash based)
function f3Noise(seed) { return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), a = f3Hash(xi, yi, seed), b = f3Hash(xi + 1, yi, seed), c = f3Hash(xi, yi + 1, seed), d = f3Hash(xi + 1, yi + 1, seed); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; }; }
function f3Fbm(n, x, y, o) { let v = 0, a = .5, f = 1, t = 0; for (let i = 0; i < (o || 4); i++) { v += n(x * f + i * 17.3, y * f - i * 9.1) * a; t += a; a *= .5; f *= 2.03; } return v / t; }
// jittered-grid cells: nearest and second-nearest seed, and the cell id
function f3Cells(x, y, s, seed, jit) {
  const gx = Math.floor(x / s), gy = Math.floor(y / s); let f1 = 1e9, f2 = 1e9, id = 0, cx = 0, cy = 0; jit = jit == null ? .9 : jit;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = gx + i, b = gy + j, px = (a + .5 + (f3Hash(a, b, seed) - .5) * jit) * s, py = (b + .5 + (f3Hash(a, b, seed + 7) - .5) * jit) * s, d = Math.hypot(x - px, y - py); if (d < f1) { f2 = f1; f1 = d; id = a * 7919 + b; cx = px; cy = py; } else if (d < f2) f2 = d; }
  return { f1, f2, id, cx, cy };
}
const f3Lum = (d, i) => (d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114) / 255;
function f3HasAlpha(d) { let n = 0; const step = Math.max(4, (d.length / 4 / 20000 | 0) * 4); let t = 0; for (let i = 3; i < d.length; i += step) { t++; if (d[i] < 250) n++; } return n > t * .02; }
// light from an angle (0 = from the right, 90 = from the top) and a height above the picture
function f3Light(a, e) { a *= Math.PI / 180; e *= Math.PI / 180; const L = [Math.cos(e) * Math.cos(a), -Math.cos(e) * Math.sin(a), Math.sin(e)], hz = L[2] + 1, hl = Math.hypot(L[0], L[1], hz); return { L, H: [L[0] / hl, L[1] / hl, hz / hl] }; }
// walks every pixel with its surface normal; height is in pixels
function f3Each(h, W, H, fn) {
  for (let y = 0; y < H; y++) { const yu = y > 0 ? -W : 0, yd = y < H - 1 ? W : 0; for (let x = 0; x < W; x++) { const i = y * W + x, dx = (h[i + (x < W - 1 ? 1 : 0)] - h[i - (x > 0 ? 1 : 0)]) * .5, dy = (h[i + yd] - h[i + yu]) * .5, l = 1 / Math.sqrt(dx * dx + dy * dy + 1); fn(i, -dx * l, -dy * l, l); } }
}
// a studio room reflected in shiny metal: bright sky, a hard horizon, a dark floor
function f3Env(rx, ry, rz) { const t = -ry + .15; let v; if (t > 0) v = t < .05 ? 1 : .86 - .5 * Math.pow(t, .7); else v = .1 + .28 * Math.pow(-t, .8); return v * (.88 + .12 * rx); }
const F3_METALS = { chrome: [235, 240, 248], silver: [214, 216, 222], steel: [170, 176, 186], gold: [255, 196, 86], rosegold: [236, 160, 140], copper: [222, 130, 86], bronze: [190, 132, 72] };
const c255 = v => v < 0 ? 0 : v > 255 ? 255 : v;
// the height map every effect starts from
function f3Height(d, W, H, src, soft, bevel, prof) {
  const n = W * H; let h = new Float32Array(n);
  if (src === 'auto') { if (f3HasAlpha(d)) src = 'shape'; else { let m = 0, c = 0; for (let i = 0; i < d.length; i += 4 * 37) { m += f3Lum(d, i); c++; } src = m / c > .5 ? 'dark' : 'bright'; } }
  if (src === 'shape') {
    const ins = new Uint8Array(n); for (let i = 0; i < n; i++) ins[i] = d[i * 4 + 3] > 127 ? 1 : 0;
    const e = f3Edt(ins, W, H), b = Math.max(1, bevel);
    for (let i = 0; i < n; i++) { const t = Math.min(1, e[i] / b); h[i] = prof === 'flat' ? t : prof === 'pillow' ? Math.sin(t * Math.PI / 2) * (1 - .25 * t) : Math.sqrt(Math.max(0, t * (2 - t))); }
  } else for (let i = 0; i < n; i++) { const l = f3Lum(d, i * 4), a = d[i * 4 + 3] / 255; h[i] = (src === 'dark' ? 1 - l : l) * a; }
  return soft > 0 ? f3Blur(h, W, H, soft) : h;
}
// light a height map, keep the picture's colours
function f3Shade(d, h, W, H, o) {
  const { L, H: Hv } = f3Light(o.a, o.e == null ? 40 : o.e), amb = o.amb == null ? .35 : o.amb, shin = o.shin || 30, sk = o.spec == null ? .3 : o.spec, lz = L[2], mix = o.mix == null ? 1 : o.mix;
  f3Each(h, W, H, (i, nx, ny, nz) => {
    const p = i * 4, dif = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]), m = amb + (1 - amb) * dif / lz, nh = Math.max(0, nx * Hv[0] + ny * Hv[1] + nz * Hv[2]), sp = sk * Math.pow(nh, shin) * 255;
    for (let c = 0; c < 3; c++) { const v = d[p + c] * m + sp; d[p + c] = c255(d[p + c] + (v - d[p + c]) * mix); }
  });
}
// light a height map as polished metal
function f3Metal(d, h, W, H, o) {
  const { L, H: Hv } = f3Light(o.a, o.e == null ? 45 : o.e), tint = o.tint, keep = o.keep || 0, pol = o.polish == null ? 1 : o.polish;
  f3Each(h, W, H, (i, nx, ny, nz) => {
    const p = i * 4, rx = 2 * nz * nx, ry = 2 * nz * ny, rz = 2 * nz * nz - 1, env = f3Env(rx, ry, rz), dif = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]), nh = Math.max(0, nx * Hv[0] + ny * Hv[1] + nz * Hv[2]), sp = Math.pow(nh, 18 + pol * 60) * (.5 + pol * .6);
    const e = env * pol + (.25 + .6 * dif) * (1 - pol);
    for (let c = 0; c < 3; c++) { const base = keep ? tint[c] * (1 - keep) + d[p + c] * keep : tint[c]; d[p + c] = c255(base * (.12 + e * .95) + sp * 255 * (.55 + .45 * base / 255)); }
  });
}
function f3Seed() { return 1234; }
const F3A = (v) => P_('a', 'Light angle', -180, 180, v == null ? 135 : v, '°'), F3E = P_('e', 'Light height', 10, 85, 40, '°');
const F3SRC = PS('src', 'Raise', 'auto', [['auto', 'Auto'], ['bright', 'Bright'], ['dark', 'Dark'], ['shape', 'Shapes']]);

/* ---------- 3D effects ---------- */
Object.assign(FILT, {
  f3dify: { g: '3D', n: '3D-ify (make it 3D)', ps: [F3SRC, P_('h', 'Depth', 0, 100, 35), P_('s', 'Softness', 0, 60, 6, 'px'), F3A(), F3E, P_('sh', 'Shine', 0, 100, 30)],
    f(d, W, H, p, sc) { const h = f3Height(d, W, H, p.src, p.s * sc, p.s * sc * 1.5 + 2), k = p.h * .45 * sc; for (let i = 0; i < h.length; i++) h[i] *= k; f3Shade(d, h, W, H, { a: p.a, e: p.e, spec: p.sh / 100 * .6, shin: 24 }); } },
  f3relief: { g: '3D', n: 'Relief', ps: [P_('h', 'Depth', 0, 100, 50), F3A(), P_('k', 'Colors', 0, 100, 100, '%'), PK('inv', 'Dark parts stick out', false)],
    f(d, W, H, p, sc) { const h = f3Height(d, W, H, p.inv ? 'dark' : 'bright', .8 * sc), k = p.h * .12 * sc + .5; for (let i = 0; i < h.length; i++) h[i] *= k; if (p.k < 100) for (let i = 0; i < d.length; i += 4) { const l = f3Lum(d, i) * 255, t = p.k / 100; d[i] = l + (d[i] - l) * t; d[i + 1] = l + (d[i + 1] - l) * t; d[i + 2] = l + (d[i + 2] - l) * t; } f3Shade(d, h, W, H, { a: p.a, e: 35, amb: .25, spec: .12, shin: 20 }); } },
  f3emboss: { g: '3D', n: 'Emboss (smooth gray)', ps: [P_('h', 'Depth', 1, 100, 40), P_('s', 'Softness', 0, 20, 1.5, 'px', .5), F3A(), PK('col', 'Keep colors', false)],
    f(d, W, H, p, sc) { const h = f3Height(d, W, H, 'bright', p.s * sc), k = p.h * .15 * sc + .3, { L } = f3Light(p.a, 35); for (let i = 0; i < h.length; i++) h[i] *= k; f3Each(h, W, H, (i, nx, ny, nz) => { const q = i * 4, v = (nx * L[0] + ny * L[1] + nz * L[2]) / L[2]; if (p.col) { for (let c = 0; c < 3; c++) d[q + c] = c255(d[q + c] * (.35 + .65 * v) + (v - 1) * 60); } else d[q] = d[q + 1] = d[q + 2] = c255(128 * v); }); } },
  f3stamp: { g: '3D', n: 'Stamped metal', ps: [PS('m', 'Metal', 'steel', [['steel', 'Steel'], ['silver', 'Silver'], ['gold', 'Gold'], ['copper', 'Copper'], ['bronze', 'Bronze']]), P_('h', 'Depth', 1, 100, 45), P_('s', 'Softness', 0, 20, 2, 'px', .5), P_('b', 'Brushed lines', 0, 100, 60), F3A()],
    f(d, W, H, p, sc) {
      const n = W * H, h = f3Height(d, W, H, 'dark', p.s * sc), k = p.h * .2 * sc + .5, r = tipRand(77), br = new Float32Array(n); for (let i = 0; i < n; i++) br[i] = r();
      const bl = f3BlurX(br, W, H, 14 * sc); for (let i = 0; i < n; i++) h[i] = -h[i] * k + (bl[i] - .5) * p.b / 100 * 1.2;
      f3Metal(d, h, W, H, { a: p.a, tint: F3_METALS[p.m], polish: .55 });
    } },
  f3chrome: { g: '3D', n: 'Chrome', ps: [F3SRC, P_('h', 'Depth', 0, 100, 45), P_('s', 'Softness', 0, 60, 8, 'px'), P_('k', 'Picture colors', 0, 100, 0, '%'), F3A()],
    f(d, W, H, p, sc) { const h = f3Height(d, W, H, p.src, p.s * sc, p.s * sc * 1.5 + 3), k = p.h * .5 * sc; for (let i = 0; i < h.length; i++) h[i] *= k; f3Metal(d, h, W, H, { a: p.a, tint: F3_METALS.chrome, keep: p.k / 100, polish: 1 }); } },
  f3metal: { g: '3D', n: 'Gold and metals', ps: [PS('m', 'Metal', 'gold', [['gold', 'Gold'], ['silver', 'Silver'], ['rosegold', 'Rose gold'], ['copper', 'Copper'], ['bronze', 'Bronze']]), F3SRC, P_('h', 'Depth', 0, 100, 40), P_('s', 'Softness', 0, 60, 6, 'px'), P_('po', 'Polish', 0, 100, 75, '%'), F3A()],
    f(d, W, H, p, sc) { const h = f3Height(d, W, H, p.src, p.s * sc, p.s * sc * 1.5 + 3), k = p.h * .5 * sc; for (let i = 0; i < h.length; i++) h[i] *= k; f3Metal(d, h, W, H, { a: p.a, tint: F3_METALS[p.m], polish: p.po / 100 }); } },
  f3plastic: { g: '3D', n: 'Shiny plastic', ps: [F3SRC, P_('h', 'Depth', 0, 100, 40), P_('s', 'Softness', 0, 60, 8, 'px'), P_('sh', 'Shine', 0, 100, 80), F3A()],
    f(d, W, H, p, sc) { const h = f3Height(d, W, H, p.src, p.s * sc, p.s * sc * 1.5 + 3), k = p.h * .5 * sc; for (let i = 0; i < h.length; i++) h[i] *= k; f3Shade(d, h, W, H, { a: p.a, e: 45, amb: .45, spec: p.sh / 100 * 1.1, shin: 60 }); } },
  f3glass: { g: '3D', n: 'Glass', ps: [F3SRC, P_('h', 'Depth', 0, 100, 45), P_('s', 'Softness', 0, 60, 10, 'px'), P_('r', 'Bend light', 0, 100, 50), P_('t', 'Tint', 0, 100, 25, '%'), F3A()],
    f(d, W, H, p, sc) {
      const s0 = d.slice(), h = f3Height(d, W, H, p.src, p.s * sc, p.s * sc * 1.5 + 3), k = p.h * .5 * sc, { L, H: Hv } = f3Light(p.a, 45), bend = p.r * .6 * sc, t = p.t / 100; for (let i = 0; i < h.length; i++) h[i] *= k;
      f3Each(h, W, H, (i, nx, ny, nz) => { const x = i % W, y = (i / W) | 0, sx = clamp(Math.round(x - nx * bend), 0, W - 1), sy = clamp(Math.round(y - ny * bend), 0, H - 1), q = (sy * W + sx) * 4, o = i * 4, fr = Math.pow(1 - nz, 1.5), nh = Math.max(0, nx * Hv[0] + ny * Hv[1] + nz * Hv[2]), sp = Math.pow(nh, 90) * 1.4 + Math.pow(nh, 12) * .12;
        for (let c = 0; c < 3; c++) { const g = s0[q + c] * (1 - t) + (c === 2 ? 235 : c === 1 ? 240 : 225) * t; d[o + c] = c255(g * (1 - fr * .5) + fr * 200 + sp * 255); } });
    } },
  f3clay: { g: '3D', n: 'Clay', ps: [F3SRC, P_('h', 'Depth', 0, 100, 40), P_('s', 'Softness', 0, 60, 10, 'px'), P_('f', 'Finger marks', 0, 100, 45), F3A()],
    f(d, W, H, p, sc) {
      const n = W * H, h = f3Height(d, W, H, p.src, p.s * sc, p.s * sc * 1.5 + 3), k = p.h * .5 * sc, nz = f3Noise(31), s = 26 * sc;
      for (let i = 0; i < n; i++) { const x = i % W, y = (i / W) | 0; h[i] = h[i] * k + (f3Fbm(nz, x / s, y / s, 3) - .5) * p.f / 100 * 6 * sc; }
      const cc = [0, 1, 2].map(c => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = d[i * 4 + c]; return f3Blur(a, W, H, 2.5 * sc); }); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) d[i * 4 + c] = cc[c][i];
      f3Shade(d, h, W, H, { a: p.a, e: 45, amb: .42, spec: .06, shin: 8 });
    } },
  f3bevel: { g: '3D', n: 'Bevel (3D shapes)', ps: [P_('b', 'Bevel size', 1, 120, 14, 'px'), P_('h', 'Depth', 0, 100, 50), PS('pr', 'Edge', 'round', [['round', 'Round'], ['flat', 'Sharp'], ['pillow', 'Pillow']]), F3A(), P_('sh', 'Shine', 0, 100, 40)],
    f(d, W, H, p, sc) { const h = f3Height(d, W, H, 'shape', 0, p.b * sc, p.pr), k = p.h * .6 * sc; for (let i = 0; i < h.length; i++) h[i] *= k * Math.max(1, p.b / 14); f3Shade(d, h, W, H, { a: p.a, e: 40, spec: p.sh / 100 * .7, shin: 30 }); } },
  f3puffy: { g: '3D', n: 'Puffy (balloon)', ps: [P_('b', 'Puff size', 2, 300, 40, 'px'), P_('h', 'Depth', 0, 100, 60), P_('sh', 'Shine', 0, 100, 70), F3A()],
    f(d, W, H, p, sc) { const h = f3Height(d, W, H, 'shape', 0, p.b * sc, 'round'), k = p.h * .02 * p.b * sc; for (let i = 0; i < h.length; i++) h[i] *= k; f3Shade(d, h, W, H, { a: p.a, e: 45, amb: .4, spec: p.sh / 100, shin: 45 }); } },
  f3sticker: { g: '3D', n: 'Sticker (3D)', ps: [P_('w', 'White border', 0, 60, 10, 'px'), P_('h', 'Puff', 0, 100, 35), P_('sd', 'Shadow', 0, 100, 50), F3A()],
    c(cv, p, sc) {
      const W = cv.width, H = cv.height, x0 = cv.getContext('2d'), src = x0.getImageData(0, 0, W, H), d = src.data, n = W * H, out = new ImageData(W, H), o = out.data, bw = p.w * sc;
      const outs = new Uint8Array(n); for (let i = 0; i < n; i++) outs[i] = d[i * 4 + 3] > 127 ? 0 : 1; const ed = f3Edt(outs, W, H);
      for (let i = 0; i < n; i++) { const a = d[i * 4 + 3] / 255, b = ed[i] <= bw ? Math.min(1, bw - ed[i] + 1) : 0; const A = a + b * (1 - a); if (A <= 0) continue; for (let c = 0; c < 3; c++) o[i * 4 + c] = (d[i * 4 + c] * a + 255 * b * (1 - a)) / A; o[i * 4 + 3] = A * 255; }
      const h = f3Height(o, W, H, 'shape', 0, (bw + 10 * sc) * 1.5, 'round'), k = p.h * .35 * sc; for (let i = 0; i < n; i++) h[i] *= k; f3Shade(o, h, W, H, { a: p.a, e: 45, amb: .45, spec: .5, shin: 40 });
      const lay = newLayerCanvas(W, H); lay.getContext('2d').putImageData(out, 0, 0); const res = newLayerCanvas(W, H), x = res.getContext('2d'), { L } = f3Light(p.a, 45);
      if (p.sd > 0) { x.shadowColor = `rgba(0,0,0,${p.sd / 100 * .6})`; x.shadowBlur = 14 * sc; x.shadowOffsetX = -L[0] * 10 * sc; x.shadowOffsetY = -L[1] * 10 * sc; }
      x.drawImage(lay, 0, 0); return res;
    } },
  f3extrude: { g: '3D', n: 'Extrude (3D depth)', ps: [P_('l', 'Length', 1, 200, 24, 'px'), P_('an', 'Direction', -180, 180, -45, '°'), P_('k', 'Side shade', 0, 100, 55, '%'), PK('blk', 'Dark sides', false)],
    c(cv, p, sc) { const W = cv.width, H = cv.height, res = newLayerCanvas(W, H), x = res.getContext('2d'), side = newLayerCanvas(W, H), sx = side.getContext('2d'), n = Math.max(1, Math.round(p.l * sc)), a = p.an * Math.PI / 180, dx = Math.cos(a), dy = -Math.sin(a);
      sx.filter = p.blk ? 'brightness(0.12)' : `brightness(${1 - p.k / 100 * .8})`; sx.drawImage(cv, 0, 0); sx.filter = 'none';
      for (let i = n; i >= 1; i--) { x.globalAlpha = 1; x.drawImage(side, dx * i, dy * i); }
      x.globalAlpha = 1; x.drawImage(cv, 0, 0); return res; } },
  f3longshadow: { g: '3D', n: 'Long shadow', ps: [P_('l', 'Length', 5, 600, 160, 'px'), P_('an', 'Direction', -180, 180, -45, '°'), P_('k', 'Darkness', 0, 100, 45, '%'), PK('fade', 'Fade out', true)],
    c(cv, p, sc) { const W = cv.width, H = cv.height, res = newLayerCanvas(W, H), x = res.getContext('2d'), sh = newLayerCanvas(W, H), s = sh.getContext('2d'), n = Math.max(1, Math.round(p.l * sc)), a = p.an * Math.PI / 180, dx = Math.cos(a), dy = -Math.sin(a), step = Math.max(1, n / 300);
      s.drawImage(cv, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#000'; s.fillRect(0, 0, W, H);
      for (let i = n; i >= 1; i -= step) { x.globalAlpha = p.k / 100 * (p.fade ? 1 - i / n : 1) * Math.min(1, step); x.drawImage(sh, dx * i, dy * i); }
      x.globalAlpha = 1; x.drawImage(cv, 0, 0); return res; } },
  f3anaglyph: { g: '3D', n: 'Red-cyan 3D (for 3D glasses)', ps: [P_('s', 'Depth', 0, 40, 8, 'px'), PK('dark', 'Dark parts come forward', false)],
    f(d, W, H, p, sc) { const s0 = d.slice(), k = p.s * sc; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, l = f3Lum(s0, i), z = (p.dark ? 1 - l : l) - .5, o = Math.round(z * k), xr = clamp(x + o, 0, W - 1), xc = clamp(x - o, 0, W - 1), ir = (y * W + xr) * 4, ic = (y * W + xc) * 4; d[i] = f3Lum(s0, ir) * 255 * .85 + s0[ir] * .15; d[i + 1] = s0[ic + 1]; d[i + 2] = s0[ic + 2]; } } },
  f3paper: { g: '3D', n: 'Paper cut layers', ps: [P_('n', 'Paper layers', 2, 9, 5), PS('col', 'Colors', 'pic', [['pic', 'Picture'], ['pastel', 'Pastel'], ['mono', 'Gray']]), P_('sd', 'Shadow', 0, 100, 60), P_('sz', 'Shadow size', 1, 60, 10, 'px'), F3A()],
    f(d, W, H, p, sc) {
      const n = W * H, N = p.n, lv = new Uint8Array(n), h = new Float32Array(n), sum = Array.from({ length: N }, () => [0, 0, 0, 0]);
      for (let i = 0; i < n; i++) { const l = f3Lum(d, i * 4), k = Math.min(N - 1, Math.floor(l * N)); lv[i] = k; h[i] = k; const s = sum[k]; s[0] += d[i * 4]; s[1] += d[i * 4 + 1]; s[2] += d[i * 4 + 2]; s[3]++; }
      const PAST = [[74, 88, 140], [110, 140, 190], [150, 190, 200], [240, 200, 170], [250, 225, 200], [250, 240, 225], [255, 248, 240], [230, 180, 190], [190, 160, 210]];
      const col = sum.map((s, k) => p.col === 'pastel' ? PAST[Math.round(k / Math.max(1, N - 1) * 8)] : p.col === 'mono' ? [1, 1, 1].map(() => 70 + 185 * k / Math.max(1, N - 1)) : null);
      const { L } = f3Light(p.a, 40), ox = Math.round(-L[0] * p.sz * sc), oy = Math.round(-L[1] * p.sz * sc), sh = new Float32Array(n);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const sx = clamp(x - ox, 0, W - 1), sy = clamp(y - oy, 0, H - 1); sh[y * W + x] = h[sy * W + sx]; }
      const bs = f3Blur(sh, W, H, p.sz * sc * .9), nz = f3Noise(5), edge = f3Blur(h, W, H, 1.2 * sc);
      for (let i = 0; i < n; i++) { const x = i % W, y = (i / W) | 0, c = col[lv[i]] || [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]], shadow = Math.max(0, bs[i] - h[i]), m = (1 - Math.min(.75, shadow * .45 * p.sd / 100)) * (.96 + .06 * f3Fbm(nz, x / (3 * sc), y / (3 * sc), 2)); d[i * 4] = c255(c[0] * m); d[i * 4 + 1] = c255(c[1] * m); d[i * 4 + 2] = c255(c[2] * m); }
      const eh = new Float32Array(n); for (let i = 0; i < n; i++) eh[i] = edge[i] * 3 * sc; f3Shade(d, eh, W, H, { a: p.a, e: 50, amb: .6, spec: .05, shin: 10 });
    } },
  f3carve: { g: '3D', n: 'Carved into stone or wood', ps: [PS('m', 'Material', 'stone', [['stone', 'Stone'], ['marble', 'Marble'], ['wood', 'Wood'], ['sand', 'Sand'], ['slate', 'Slate']]), P_('h', 'Depth', 0, 100, 50), P_('s', 'Softness', 0, 20, 1.5, 'px', .5), PK('out', 'Stick out instead', false), F3A()],
    f(d, W, H, p, sc) {
      const n = W * H, h = f3Height(d, W, H, 'dark', p.s * sc), k = p.h * .2 * sc + .5, nz = f3Noise(11), nz2 = f3Noise(23), s = 60 * sc, tex = new Float32Array(n);
      const BASE = { stone: [150, 146, 138], marble: [228, 226, 222], wood: [160, 110, 66], sand: [210, 176, 130], slate: [78, 84, 92] }[p.m];
      for (let i = 0; i < n; i++) {
        const x = i % W, y = (i / W) | 0; let t, al;
        if (p.m === 'wood') { const w = Math.sin((y / s * 6 + f3Fbm(nz, x / (s * 3), y / (s * .6), 3) * 5) * Math.PI); t = w * .3 + f3Fbm(nz2, x / (2 * sc), y / (30 * sc), 2) * .3; al = .8 + .2 * w; }
        else if (p.m === 'marble') { const v = Math.abs(Math.sin((x + y) / s * 2 + f3Fbm(nz, x / s, y / s, 5) * 7)); t = f3Fbm(nz2, x / (4 * sc), y / (4 * sc), 2) * .2; al = .72 + .28 * Math.pow(v, .25); }
        else { const f = f3Fbm(nz, x / (s * .3), y / (s * .3), 5); t = f * .8 + f3Fbm(nz2, x / (1.5 * sc), y / (1.5 * sc), 2) * .35; al = .82 + .3 * f; }
        tex[i] = t * 3 * sc; const inside = h[i]; const dim = p.out ? 1 : 1 - inside * .25;
        for (let c = 0; c < 3; c++) d[i * 4 + c] = c255(BASE[c] * al * dim); h[i] = (p.out ? inside : -inside) * k + tex[i];
      }
      f3Shade(d, h, W, H, { a: p.a, e: 40, amb: .3, spec: p.m === 'marble' ? .35 : .05, shin: p.m === 'marble' ? 40 : 10 });
    } },
  f3neon: { g: '3D', n: 'Neon tubes', ps: [P_('w', 'Tube size', 1, 30, 4, 'px'), P_('t', 'Edge finding', 1, 100, 35), P_('g', 'Glow', 0, 100, 70), PK('col', 'Picture colors', true), PC('c', 'Tube color', '#38e1ff'), P_('bg', 'Background darkness', 0, 100, 85, '%')],
    f(d, W, H, p, sc) {
      const n = W * H, s0 = d.slice(), l = new Float32Array(n); for (let i = 0; i < n; i++) l[i] = f3Lum(s0, i * 4); const lb = f3Blur(l, W, H, 1.5 * sc), m = new Uint8Array(n), th = (101 - p.t) / 400;
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x, gx = lb[i + 1] - lb[i - 1], gy = lb[i + W] - lb[i - W]; m[i] = Math.hypot(gx, gy) > th ? 1 : 0; }
      const out = new Uint8Array(n); for (let i = 0; i < n; i++) out[i] = m[i] ? 0 : 1; const e = f3Edt(out, W, H), R = p.w * sc, tc = hexToRgba(p.c);
      const cr = new Float32Array(n), cg = new Float32Array(n), cb = new Float32Array(n), core = new Float32Array(n);
      for (let i = 0; i < n; i++) { const t = Math.max(0, 1 - e[i] / R); core[i] = t; let c = p.col ? [s0[i * 4], s0[i * 4 + 1], s0[i * 4 + 2]] : tc; if (p.col) { const mx = Math.max(c[0], c[1], c[2], 1); c = c.map(v => v / mx * 255); } cr[i] = c[0] * t; cg[i] = c[1] * t; cb[i] = c[2] * t; }
      const gr = f3Blur(cr, W, H, 10 * sc), gg = f3Blur(cg, W, H, 10 * sc), gb = f3Blur(cb, W, H, 10 * sc), g2 = [f3Blur(cr, W, H, 3 * sc), f3Blur(cg, W, H, 3 * sc), f3Blur(cb, W, H, 3 * sc)], bgk = 1 - p.bg / 100, G = p.g / 100 * 2.2;
      for (let i = 0; i < n; i++) { const t = core[i], wt = Math.pow(t, 3) * 255; const ch = [[cr, gr, g2[0]], [cg, gg, g2[1]], [cb, gb, g2[2]]]; for (let c = 0; c < 3; c++) { const [tube, glow, g3] = ch[c]; d[i * 4 + c] = c255(s0[i * 4 + c] * bgk * (1 - t) + tube[i] * .8 + wt * .8 + glow[i] * G + g3[i] * G * .6); } d[i * 4 + 3] = 255; }
    } }
});

/* ---------- tiles and blocks made of the picture ---------- */
function f3Grid(d, W, H, s) { const gw = Math.ceil(W / s), gh = Math.ceil(H / s), cv = newLayerCanvas(W, H); cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(d), W, H), 0, 0); const t = newLayerCanvas(gw, gh), x = t.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(cv, 0, 0, gw, gh); return { gw, gh, c: x.getImageData(0, 0, gw, gh).data }; }
// one tile's height, repeated: fn(u, v) with u, v from 0 to 1 gives height in 0..1
function f3TileFilter(d, W, H, s, hk, a, fn, opt = {}) {
  const G = f3Grid(d, W, H, s), h = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const gx = Math.floor(x / s), gy = Math.floor(y / s), i = y * W + x, q = (gy * G.gw + gx) * 4, u = (x - gx * s) / s, v = (y - gy * s) / s, hv = fn(u, v, gx, gy, G); h[i] = hv * hk; const k = opt.gap && hv <= 0 ? opt.gap : 1; d[i * 4] = G.c[q] * k; d[i * 4 + 1] = G.c[q + 1] * k; d[i * 4 + 2] = G.c[q + 2] * k; d[i * 4 + 3] = G.c[q + 3] > 100 ? 255 : 0; }
  f3Shade(d, h, W, H, { a, e: 45, amb: .4, spec: opt.spec == null ? .45 : opt.spec, shin: opt.shin || 40 });
}
const f3Sm = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
function f3Hex(x, y, s) { // pointy-top hex cells: centre and distance to the edge (0 at edge, 1 at centre)
  const q = (Math.sqrt(3) / 3 * x - y / 3) / s, r = (2 / 3 * y) / s; let rx = Math.round(q), rz = Math.round(r), ry = Math.round(-q - r); const dx = Math.abs(rx - q), dz = Math.abs(rz - r), dy = Math.abs(ry + q + r); if (dx > dy && dx > dz) rx = -ry - rz; else if (dy <= dz) rz = -rx - ry;
  const cx = s * Math.sqrt(3) * (rx + rz / 2), cy = s * 1.5 * rz, px = x - cx, py = y - cy, ang = Math.atan2(py, px); const ax = Math.abs(px), ay = Math.abs(py), e = Math.max(ax * Math.sqrt(3) / 2 + ay / 2, ay) / (s * Math.sqrt(3) / 2);
  return { cx, cy, px, py, ang, e: 1 - e, q: rx, r: rz };
}
Object.assign(FILT, {
  f3bricks: { g: '3D tiles', n: 'Toy bricks', ps: [P_('s', 'Brick size', 6, 120, 24, 'px'), F3A()],
    f(d, W, H, p, sc) { const s = Math.max(4, p.s * sc); f3TileFilter(d, W, H, s, s * .22, p.a, (u, v) => { const e = Math.min(u, v, 1 - u, 1 - v), base = f3Sm(0, .07, e) * .5, r = Math.hypot(u - .5, v - .5); return r < .3 ? base + .5 * f3Sm(.3, .26, r) + (r < .26 ? .05 * (1 - r / .26) : 0) : base; }, { spec: .5, shin: 35 }); } },
  f3pix: { g: '3D tiles', n: '3D pixels', ps: [P_('s', 'Pixel size', 4, 120, 16, 'px'), P_('b', 'Bevel', 0, 50, 18, '%'), F3A()],
    f(d, W, H, p, sc) { const s = Math.max(3, p.s * sc), b = Math.max(.01, p.b / 100); f3TileFilter(d, W, H, s, s * .35, p.a, (u, v) => f3Sm(0, b, Math.min(u, v, 1 - u, 1 - v)), { spec: .35 }); } },
  f3mosaic: { g: '3D tiles', n: 'Mosaic tiles', ps: [P_('s', 'Tile size', 4, 120, 18, 'px'), P_('gp', 'Gap', 0, 40, 10, '%'), F3A()],
    f(d, W, H, p, sc) { const s = Math.max(3, p.s * sc), g = p.gp / 200; f3TileFilter(d, W, H, s, s * .3, p.a, (u, v, gx, gy) => { const e = Math.min(u, v, 1 - u, 1 - v) - g; if (e <= 0) return 0; const tx = (f3Hash(gx, gy, 3) - .5) * .25, ty = (f3Hash(gx, gy, 4) - .5) * .25; return f3Sm(0, .12, e) * .8 + tx * (u - .5) + ty * (v - .5) + .1; }, { gap: .35, spec: .6, shin: 50 }); } },
  f3hex: { g: '3D tiles', n: 'Hexagon tiles', ps: [P_('s', 'Tile size', 4, 120, 16, 'px'), P_('gp', 'Gap', 0, 40, 8, '%'), F3A()],
    f(d, W, H, p, sc) { const s = Math.max(3, p.s * sc), src = d.slice(), h = new Float32Array(W * H), g = p.gp / 100; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = f3Hex(x, y, s), i = y * W + x, sx = clamp(Math.round(X.cx), 0, W - 1), sy = clamp(Math.round(X.cy), 0, H - 1), q = (sy * W + sx) * 4, e = X.e - g, in_ = e > 0; h[i] = in_ ? (f3Sm(0, .25, e) * .8 + .2) * s * .3 : 0; const k = in_ ? 1 : .3; d[i * 4] = src[q] * k; d[i * 4 + 1] = src[q + 1] * k; d[i * 4 + 2] = src[q + 2] * k; d[i * 4 + 3] = src[q + 3]; } f3Shade(d, h, W, H, { a: p.a, e: 45, amb: .4, spec: .5, shin: 45 }); } },
  f3cubes: { g: '3D tiles', n: 'Cube pattern', ps: [P_('s', 'Cube size', 4, 120, 16, 'px'), P_('k', 'Side shading', 0, 100, 60, '%')],
    f(d, W, H, p, sc) { const s = Math.max(3, p.s * sc), src = d.slice(), k = p.k / 100; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = f3Hex(x, y, s), i = (y * W + x) * 4, sx = clamp(Math.round(X.cx), 0, W - 1), sy = clamp(Math.round(X.cy), 0, H - 1), q = (sy * W + sx) * 4, a = (X.ang * 180 / Math.PI + 360) % 360; let m = a >= 210 && a < 330 ? 1 + .25 * k : a >= 330 || a < 90 ? 1 - .45 * k : 1 - .18 * k; if (X.e < .04) m *= .8; d[i] = c255(src[q] * m); d[i + 1] = c255(src[q + 1] * m); d[i + 2] = c255(src[q + 2] * m); d[i + 3] = src[q + 3]; } } },
  f3balls: { g: '3D tiles', n: 'Balls', ps: [P_('s', 'Ball size', 4, 120, 16, 'px'), PK('bysize', 'Bright parts make bigger balls', false), P_('bg', 'Background darkness', 0, 100, 80, '%'), F3A()],
    f(d, W, H, p, sc) { const s = Math.max(3, p.s * sc), bg = 1 - p.bg / 100; f3TileFilter(d, W, H, s, s * .5, p.a, (u, v, gx, gy, G) => { let R = .48; if (p.bysize) R = .1 + .4 * f3Lum(G.c, (gy * G.gw + gx) * 4); const r = Math.hypot(u - .5, v - .5) / R; return r < 1 ? Math.sqrt(1 - r * r) : 0; }, { gap: bg, spec: .7, shin: 50 }); } }
});

/* ---------- circuit board made from the picture ---------- */
FILT.f3circuit = { g: '3D', n: 'Circuit board', ps: [PS('st', 'Style', 'pcb', [['pcb', 'Green'], ['metal', 'Metal'], ['gold', 'Gold'], ['blue', 'Blue'], ['glow', 'Glow']]), P_('s', 'Trace size', 3, 60, 10, 'px'), P_('f', 'Follow the picture', 0, 100, 70, '%'), P_('k', 'Picture colors', 0, 100, 45, '%'), P_('h', 'Depth', 0, 100, 50), F3A(), P_('seed', 'Pattern', 1, 99, 1)],
  c(cv, p, sc) {
    const W = cv.width, H = cv.height, s = Math.max(3, p.s * sc), gw = Math.ceil(W / s) + 1, gh = Math.ceil(H / s) + 1, rnd = tipRand(p.seed * 977 + 5), src = cv.getContext('2d').getImageData(0, 0, W, H).data;
    // how strongly each grid cell belongs to the picture (dark ink on a light page, or the colours on a shape)
    const sm = newLayerCanvas(gw, gh), smx = sm.getContext('2d'); smx.drawImage(cv, 0, 0, W / s, H / s); const sd = smx.getImageData(0, 0, gw, gh).data, hasA = f3HasAlpha(src);
    const lv = new Float32Array(gw * gh), bgc = [0, 0, 0]; let cnt = 0;
    // the page colour is what the border of the picture mostly is
    for (let i = 0; i < gw; i++) for (const j of [0, gh - 2]) { const q = (j * gw + i) * 4; bgc[0] += sd[q]; bgc[1] += sd[q + 1]; bgc[2] += sd[q + 2]; cnt++; } bgc[0] /= cnt; bgc[1] /= cnt; bgc[2] /= cnt;
    for (let i = 0; i < gw * gh; i++) lv[i] = hasA ? sd[i * 4 + 3] / 255 : Math.min(1, Math.hypot(sd[i * 4] - bgc[0], sd[i * 4 + 1] - bgc[1], sd[i * 4 + 2] - bgc[2]) / 110);
    const occ = new Uint8Array(gw * gh), mat = newLayerCanvas(W, H), x = mat.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.lineCap = 'round'; x.lineJoin = 'round';
    const tw = s * .36, pad = s * .42, C = (i) => (i + .5) * s, F = p.f / 100, want = i => rnd() < (1 - F) * .55 + F * lv[i];
    // copper pours where the picture is strongest
    x.fillStyle = 'rgb(150,0,0)'; for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const k = j * gw + i; if (F > 0 && lv[k] > .6 && rnd() < F) { x.fillRect(i * s + s * .12, j * s + s * .12, s * .76, s * .76); if (i + 1 < gw && lv[k + 1] > .6) x.fillRect(i * s + s * .5, j * s + s * .12, s, s * .76); if (j + 1 < gh && lv[k + gw] > .6) x.fillRect(i * s + s * .12, j * s + s * .5, s * .76, s); occ[k] = 2; } }
    // chips
    const nch = Math.round(gw * gh / 500 * (p.f < 100 ? 1 : .5)); for (let c = 0; c < nch; c++) { const cw = 4 + (rnd() * 5 | 0), ch = 3 + (rnd() * 3 | 0), ci = 1 + (rnd() * (gw - cw - 2) | 0), cj = 1 + (rnd() * (gh - ch - 2) | 0); let ok = true; for (let j = cj - 1; j <= cj + ch && ok; j++) for (let i = ci - 1; i <= ci + cw; i++) if (occ[j * gw + i]) { ok = false; break; } if (!ok) continue; for (let j = cj; j < cj + ch; j++) for (let i = ci; i < ci + cw; i++) occ[j * gw + i] = 3; x.fillStyle = 'rgb(0,200,0)'; x.fillRect(ci * s + s * .1, cj * s + s * .1, cw * s - s * .2, ch * s - s * .2); x.fillStyle = 'rgb(255,0,0)'; for (let i = ci; i < ci + cw; i++) { x.fillRect(C(i) - s * .14, cj * s - s * .25, s * .28, s * .4); x.fillRect(C(i) - s * .14, (cj + ch) * s - s * .15, s * .28, s * .4); } }
    // traces: wander in straight runs and 45° turns, end on round pads
    const DIR = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], tries = gw * gh * .5;
    x.strokeStyle = 'rgb(255,0,0)'; x.lineWidth = tw;
    for (let t = 0; t < tries; t++) {
      const i0 = rnd() * gw | 0, j0 = rnd() * gh | 0, k0 = j0 * gw + i0; if (occ[k0] || !want(k0)) continue;
      let i = i0, j = j0, dir = (rnd() * 4 | 0) * 2 + (rnd() < .3 ? 1 : 0); const path = [[i, j]]; occ[k0] = 1; const maxL = 3 + (rnd() * Math.max(4, Math.min(gw, gh) * .35) | 0);
      for (let st = 0; st < maxL; st++) { if (rnd() < .18) dir = (dir + (rnd() < .5 ? 1 : 7)) % 8; const ni = i + DIR[dir][0], nj = j + DIR[dir][1]; if (ni < 0 || nj < 0 || ni >= gw || nj >= gh) break; const nk = nj * gw + ni; if (occ[nk] === 1 || occ[nk] === 3) break; if (dir % 2 && (occ[j * gw + ni] === 1 && occ[nj * gw + i] === 1)) break; i = ni; j = nj; path.push([i, j]); if (occ[nk] === 2) break; occ[nk] = 1; }
      if (path.length < 2) { occ[k0] = 0; continue; }
      x.beginPath(); path.forEach(([a, b], n) => n ? x.lineTo(C(a), C(b)) : x.moveTo(C(a), C(b))); x.stroke();
      for (const [a, b] of [path[0], path[path.length - 1]]) { x.fillStyle = 'rgb(255,0,0)'; x.beginPath(); x.arc(C(a), C(b), pad, 0, Math.PI * 2); x.fill(); x.fillStyle = 'rgb(0,0,255)'; x.beginPath(); x.arc(C(a), C(b), pad * .42, 0, Math.PI * 2); x.fill(); }
    }
    // light it
    const md = x.getImageData(0, 0, W, H).data, n = W * H, cop = new Float32Array(n), chip = new Float32Array(n), hole = new Float32Array(n);
    for (let i = 0; i < n; i++) { cop[i] = md[i * 4] / 255; chip[i] = md[i * 4 + 1] / 255; hole[i] = md[i * 4 + 2] / 255; }
    const cb = f3Blur(cop, W, H, tw * .35), hk = p.h * .06 * s + .3, h = new Float32Array(n), nz = f3Noise(p.seed + 40), weave = s * .7;
    for (let i = 0; i < n; i++) { const xx = i % W, yy = (i / W) | 0; h[i] = (cb[i] * (1 - hole[i]) - hole[i] * .6 + chip[i] * 1.3) * hk + ((Math.sin(xx / weave * 6.28) * Math.sin(yy / weave * 6.28)) * .04 + (f3Fbm(nz, xx / (2 * sc), yy / (2 * sc), 2) - .5) * .12) * sc; }
    const out = new ImageData(W, H), o = out.data, { L, H: Hv } = f3Light(p.a, 42), st = p.st, K = p.k / 100;
    const BOARD = { pcb: [24, 86, 44], metal: [120, 126, 134], gold: [18, 17, 16], blue: [22, 48, 110], glow: [6, 16, 24] }[st], TR = { pcb: [62, 150, 72], metal: [190, 196, 204], gold: [232, 184, 86], blue: [60, 110, 200], glow: [40, 230, 255] }[st], PADC = st === 'glow' ? [120, 250, 255] : st === 'metal' ? [225, 228, 234] : [226, 190, 96];
    const brushed = st === 'metal' ? f3BlurX(Float32Array.from({ length: n }, () => rnd()), W, H, 12 * sc) : null;
    f3Each(h, W, H, (i, nx, ny, nz_) => {
      const q = i * 4, c = cop[i], ch = chip[i], ho = hole[i], dif = Math.max(0, nx * L[0] + ny * L[1] + nz_ * L[2]) / L[2], nh = Math.max(0, nx * Hv[0] + ny * Hv[1] + nz_ * Hv[2]);
      let rgb = [0, 0, 0];
      for (let k = 0; k < 3; k++) { let b = BOARD[k] * (1 - c) + TR[k] * c; if (ch > .5) b = st === 'metal' ? 70 : 22; if (ho > .5) b = 8; if (brushed) b *= .85 + .3 * brushed[i]; rgb[k] = b; }
      let spec = Math.pow(nh, st === 'metal' || st === 'gold' ? 30 : 50) * (st === 'metal' || st === 'gold' ? .9 : .55);
      if (st === 'metal' || st === 'gold') { const env = f3Env(2 * nz_ * nx, 2 * nz_ * ny, 0); rgb = rgb.map(v => v * (.35 + .9 * env)); }
      for (let k = 0; k < 3; k++) { let v = rgb[k] * (.3 + .7 * dif) + spec * 255; if (K > 0 && ho < .5) v = v * (1 - K) + v * (src[q + k] / 255) * 1.6 * K; o[q + k] = c255(v); }
      o[q + 3] = src[q + 3];
    });
    if (st === 'glow') { const gl = f3Blur(cop, W, H, 6 * sc); for (let i = 0; i < n; i++) { const g = gl[i] * 180; o[i * 4] = c255(o[i * 4] + g * .15); o[i * 4 + 1] = c255(o[i * 4 + 1] + g * .9); o[i * 4 + 2] = c255(o[i * 4 + 2] + g); } }
    const res = newLayerCanvas(W, H); res.getContext('2d').putImageData(out, 0, 0); return res;
  } };

/* ---------- 3D textures: the picture gets a real surface ---------- */
// each maker returns { h: height 0..1, al: how light the surface is there (0..1) }
const F3_CRN = [0, 1, 2, 3].map(i => f3Noise(50 + i));
const F3_TEX = {
  canvas: ['Canvas', 6, (x, y, s) => { const u = x / s, v = y / s, cu = Math.floor(u), cv_ = Math.floor(v), over = (cu + cv_) & 1, fu = u - cu, fv = v - cv_, th = over ? Math.sin(fv * Math.PI) : Math.sin(fu * Math.PI); return [.2 + .8 * th * (over ? .9 : 1), .85 + .15 * th]; }],
  bricks: ['Bricks', 30, (x, y, s, n) => { const row = Math.floor(y / s), off = row & 1 ? s : 0, bx = ((x + off) % (2 * s) + 2 * s) % (2 * s), by = y - row * s, e = Math.min(bx, 2 * s - bx, by, s - by) / s, m = f3Sm(.02, .09, e); const id = f3Hash(Math.floor((x + off) / (2 * s)), row, 9); return [m * (.8 + .2 * f3Fbm(n, x / (s * .3), y / (s * .3), 3)), m > .3 ? .8 + .25 * id : .6]; }],
  stone: ['Stone wall', 46, (x, y, s, n) => { const c = f3Cells(x, y, s, 17, .8), e = (c.f2 - c.f1) / s; const bulge = Math.sqrt(Math.max(0, 1 - c.f1 / (s * .75))); return [f3Sm(0, .12, e) * (.55 + .45 * bulge) * (.85 + .2 * f3Fbm(n, x / (s * .2), y / (s * .2), 3)), e > .06 ? .75 + .35 * f3Hash(c.id, 1, 3) : .55]; }],
  cobbles: ['Cobblestones', 26, (x, y, s, n) => { const c = f3Cells(x, y, s, 29, .6), e = (c.f2 - c.f1) / s; return [f3Sm(0, .25, e) * Math.sqrt(Math.max(0, 1 - Math.pow(c.f1 / (s * .7), 2))) * (.9 + .1 * f3Fbm(n, x / 6, y / 6, 2)), e > .1 ? .8 + .3 * f3Hash(c.id, 2, 5) : .45]; }],
  wood: ['Wood grain', 40, (x, y, s, n) => { const w = Math.sin((y / s * 3 + f3Fbm(n, x / (s * 4), y / (s * .5), 3) * 4) * Math.PI), fine = f3Fbm(n, x / 3, y / (s * .8), 2); return [.5 + .3 * w + .2 * fine, .8 + .2 * w]; }],
  leather: ['Leather', 10, (x, y, s, n) => { const c = f3Cells(x, y, s, 41, 1), e = (c.f2 - c.f1) / s; return [f3Sm(0, .3, e) * .8 + .2 * f3Fbm(n, x / 3, y / 3, 2), .85 + .15 * f3Sm(0, .3, e)]; }],
  diamond: ['Metal tread plate', 22, (x, y, s) => { const gx = Math.floor(x / s), gy = Math.floor(y / s), u = x / s - gx - .5, v = y / s - gy - .5, flip = (gx + gy) & 1, a = flip ? (u + v) : (u - v), b = flip ? (u - v) : (u + v), r = Math.abs(a) / .42 + Math.abs(b) / .12; return [r < 1 ? Math.sqrt(1 - r * r) * .9 + .1 : .1, 1]; }],
  scales: ['Scales', 20, (x, y, s) => { let best = 0; for (let j = Math.floor(y / (s * .5)) - 2; j <= Math.floor(y / (s * .5)) + 1; j++) { const off = j & 1 ? s / 2 : 0, cx = Math.round((x - off) / s) * s + off, cy = j * s * .5, r = Math.hypot(x - cx, y - cy) / (s * .62); if (r < 1 && y >= cy - s * .1) best = Math.max(0, (1 - r) * .6 + .4 * Math.sqrt(1 - r * r)); } return [best, .8 + .2 * best]; }],
  bubbles: ['Bubble wrap', 24, (x, y, s) => { const row = Math.floor(y / (s * .87)), off = row & 1 ? s / 2 : 0, cx = Math.round((x - off) / s) * s + off, cy = (row + .5) * s * .87, r = Math.hypot(x - cx, y - cy) / (s * .4); return [r < 1 ? Math.sqrt(1 - r * r) : 0, 1]; }],
  carbon: ['Carbon fiber', 12, (x, y, s) => { const u = x / s, v = y / s, cu = Math.floor(u), cv_ = Math.floor(v), hor = ((cu + cv_ * 3) % 4 + 4) % 4 < 2, f = hor ? v - cv_ : u - cu; return [Math.sin(f * Math.PI) * .8 + .2 * Math.sin((hor ? u : v) * 40), hor ? 1 : .75]; }],
  knit: ['Knitted', 14, (x, y, s) => { const w = s, hh = s * .8, gx = Math.floor(x / w), gy = Math.floor(y / hh), u = x / w - gx, v = y / hh - gy, side = u < .5, uu = side ? u * 2 : (u - .5) * 2, t = side ? (uu - .5) + (v - .5) * .9 : (uu - .5) - (v - .5) * .9, r = Math.hypot(t * 1.6, (v - .5) * .55 * 2); return [Math.max(0, 1 - r) * .9, .85 + .15 * Math.max(0, 1 - r)]; }],
  concrete: ['Concrete', 30, (x, y, s, n) => { const f = f3Fbm(n, x / s, y / s, 5), pit = f3Hash(Math.floor(x / 3), Math.floor(y / 3), 8) > .985 ? -.4 : 0; return [f + pit, .85 + .2 * f]; }],
  crumpled: ['Crumpled paper', 60, (x, y, s) => { let v = 0, a = .6, f = 1; for (let i = 0; i < 4; i++) { v += (1 - Math.abs(F3_CRN[i](x * f / s, y * f / s) * 2 - 1)) * a; a *= .5; f *= 2.1; } return [v, .95 + .05 * v]; }],
  corrugated: ['Corrugated metal', 16, (x, y, s) => [.5 + .5 * Math.sin(x / s * Math.PI * 2), 1]],
  rivets: ['Riveted plates', 80, (x, y, s) => { const u = ((x % s) + s) % s, v = ((y % s) + s) % s, e = Math.min(u, v, s - u, s - v), seam = f3Sm(0, s * .02, e), rr = s * .04, cands = [[s * .08, s * .08], [s * .92, s * .08], [s * .08, s * .92], [s * .92, s * .92], [s * .5, s * .08], [s * .5, s * .92], [s * .08, s * .5], [s * .92, s * .5]]; let riv = 0; for (const [a, b] of cands) { const r = Math.hypot(u - a, v - b) / rr; if (r < 1) riv = Math.max(riv, Math.sqrt(1 - r * r)); } return [seam * .5 + riv * .5, .9 + .1 * seam]; }]
};
for (const k in F3_TEX) {
  const [nm, ds, fn] = F3_TEX[k];
  FILT['f3t_' + k] = { g: '3D textures', n: nm, ps: [P_('s', 'Size', 2, 300, ds, 'px'), P_('h', 'Depth', 0, 100, 45), P_('m', 'Texture color', 0, 100, 40, '%'), P_('sh', 'Shine', 0, 100, k === 'carbon' || k === 'diamond' || k === 'corrugated' || k === 'rivets' || k === 'bubbles' ? 60 : 15), F3A()],
    f(d, W, H, p, sc) {
      const n = W * H, s = Math.max(2, p.s * sc), nz = f3Noise(7), h = new Float32Array(n), hk = p.h * .012 * s + .2, mk = p.m / 100;
      for (let i = 0; i < n; i++) { const x = i % W, y = (i / W) | 0, r = fn(x, y, s, nz); h[i] = r[0] * hk; const a = 1 + (r[1] - 1) * mk; d[i * 4] *= a; d[i * 4 + 1] *= a; d[i * 4 + 2] *= a; }
      f3Shade(d, h, W, H, { a: p.a, e: 45, amb: .4, spec: p.sh / 100 * .8, shin: 30 + p.sh * .4 });
    } };
}

/* ---------- 3D brushes: strokes that come out raised, shiny, metal, glass or carved ---------- */
[['Gel pen 3D', 'gel', 10], ['Puffy paint', 'icing', 16], ['Chrome pen', 'chrome', 12], ['Gold pen', 'gold', 12], ['Clay roll', 'clay', 22], ['Glass tube', 'glass', 16], ['Neon tube 3D', 'neon', 10], ['Impasto 3D', 'paint', 26], ['Carved line', 'carve', 12], ['Metal wire', 'wire', 4], ['Embossed ink', 'emboss', 10], ['Candy', 'candy', 18]]
  .forEach(([n, st, sz]) => B('3D', n, { tip: st === 'paint' ? 'bristle' : 'round', hard: 1, sz, sp: .04, fl: 1, grain: 0, d3: st, am: st === 'paint' ? 'follow' : 'fixed' }));
if (!BRUSH_CATS.includes('3D')) BRUSH_CATS.push('3D');
// shade a flat stroke picture (colour + alpha) as one of the 3D brush styles; size is the brush size
function f3StrokeStyle(img, W, H, style, size) {
  const d = img.data, n = W * H, R = Math.max(1.5, size / 2), ins = new Uint8Array(n); for (let i = 0; i < n; i++) ins[i] = d[i * 4 + 3] > 100 ? 1 : 0;
  const e = f3Edt(ins, W, H), h = new Float32Array(n), a = 135;
  const tube = t => Math.sqrt(Math.max(0, t * (2 - t)));
  for (let i = 0; i < n; i++) { const t = Math.min(1, e[i] / R); h[i] = style === 'paint' ? 0 : style === 'emboss' ? Math.min(1, e[i] / Math.max(1, R * .35)) * R * .5 : style === 'carve' ? -tube(t) * R * .9 : tube(t) * R * (style === 'icing' ? 1.1 : style === 'clay' ? .8 : 1); }
  if (style === 'paint') { const al = new Float32Array(n); for (let i = 0; i < n; i++) al[i] = d[i * 4 + 3] / 255; const b = f3Blur(al, W, H, R * .5), r = tipRand(5); for (let i = 0; i < n; i++) h[i] = b[i] * R * .9 + (r() - .5) * 1.2 * ins[i]; }
  if (style === 'clay') { const nz = f3Noise(3); for (let i = 0; i < n; i++) h[i] += (f3Fbm(nz, (i % W) / 6, ((i / W) | 0) / 6, 2) - .5) * 2 * ins[i]; }
  if (style === 'candy') { for (let i = 0; i < n; i++) { const x = i % W, y = (i / W) | 0; if (Math.sin((x + y) / Math.max(2, R * .9)) > .2) { d[i * 4] = d[i * 4] * .25 + 191; d[i * 4 + 1] = d[i * 4 + 1] * .25 + 191; d[i * 4 + 2] = d[i * 4 + 2] * .25 + 191; } } }
  if (style === 'chrome' || style === 'wire') f3Metal(d, h, W, H, { a, tint: F3_METALS.chrome, polish: 1 });
  else if (style === 'gold') { const t = [d[0], d[1], d[2]]; let sr = 0, sg = 0, sb = 0, c = 0; for (let i = 0; i < n; i += 7) if (ins[i]) { sr += d[i * 4]; sg += d[i * 4 + 1]; sb += d[i * 4 + 2]; c++; } const tint = c ? [sr / c, sg / c, sb / c] : t, l = Math.max(tint[0], tint[1], tint[2], 1); f3Metal(d, h, W, H, { a, tint: l < 40 ? F3_METALS.gold : tint.map(v => v / l * 255), polish: .85 }); }
  else if (style === 'glass') { f3Shade(d, h, W, H, { a, e: 45, amb: .6, spec: 1.3, shin: 80 }); for (let i = 0; i < n; i++) if (ins[i]) { const t = Math.min(1, e[i] / R); d[i * 4 + 3] = d[i * 4 + 3] * (.35 + .65 * Math.pow(1 - t, 2) + .2); } }
  else if (style === 'neon') { f3Shade(d, h, W, H, { a, e: 60, amb: .85, spec: .9, shin: 20 }); for (let i = 0; i < n; i++) if (ins[i]) { const t = Math.min(1, e[i] / R), w = Math.pow(t, 4) * 200; for (let c = 0; c < 3; c++) d[i * 4 + c] = c255(d[i * 4 + c] + w); } }
  else f3Shade(d, h, W, H, { a, e: style === 'carve' ? 35 : 45, amb: style === 'clay' ? .42 : .35, spec: style === 'gel' || style === 'candy' ? .9 : style === 'icing' ? .35 : style === 'paint' ? .25 : style === 'clay' ? .05 : .2, shin: style === 'gel' || style === 'candy' ? 60 : 25 });
  if (style === 'neon') { // soft glow around the tube
    const gr = new Float32Array(n), gg = new Float32Array(n), gb = new Float32Array(n), ga = new Float32Array(n); for (let i = 0; i < n; i++) { const al = d[i * 4 + 3] / 255; ga[i] = al; gr[i] = d[i * 4] * al; gg[i] = d[i * 4 + 1] * al; gb[i] = d[i * 4 + 2] * al; }
    const r = R * 2.5, A = f3Blur(ga, W, H, r), Rr = f3Blur(gr, W, H, r), Gg = f3Blur(gg, W, H, r), Bb = f3Blur(gb, W, H, r);
    for (let i = 0; i < n; i++) { const al = d[i * 4 + 3] / 255, g = Math.min(1, A[i] * .9); if (al >= .99 || g <= 0) continue; const oa = al + g * (1 - al), k = A[i] > 0 ? 1 / A[i] : 0; for (let c = 0; c < 3; c++) { const gc = [Rr, Gg, Bb][c][i] * k; d[i * 4 + c] = (d[i * 4 + c] * al + gc * g * (1 - al)) / oa; } d[i * 4 + 3] = oa * 255; }
  }
  return img;
}
function f3StrokeCv(st) {
  const bb = st.f3bb; if (!bb) return DW.stroke;
  if (st.f3cache && st.f3ver === st.n) return st.f3cache;
  const pad = Math.ceil(st.size * (st.b.d3 === 'neon' ? 3.5 : 1.2)) + 4, x0 = Math.max(0, Math.floor(bb[0] - pad)), y0 = Math.max(0, Math.floor(bb[1] - pad)), x1 = Math.min(DW.w, Math.ceil(bb[2] + pad)), y1 = Math.min(DW.h, Math.ceil(bb[3] + pad)), w = x1 - x0, hh = y1 - y0;
  const out = st.f3out || (st.f3out = newLayerCanvas(DW.w, DW.h)), ox = out.getContext('2d'); ox.clearRect(0, 0, DW.w, DW.h);
  if (w > 0 && hh > 0) { const img = DW.stroke.getContext('2d').getImageData(x0, y0, w, hh); ox.putImageData(f3StrokeStyle(img, w, hh, st.b.d3, st.size), x0, y0); }
  st.f3cache = out; st.f3ver = st.n; return out;
}
function f3Grow(st, x, y) { const r = st.size * 1.5 + 4; if (!st.f3bb) st.f3bb = [x - r, y - r, x + r, y + r]; else { st.f3bb[0] = Math.min(st.f3bb[0], x - r); st.f3bb[1] = Math.min(st.f3bb[1], y - r); st.f3bb[2] = Math.max(st.f3bb[2], x + r); st.f3bb[3] = Math.max(st.f3bb[3], y + r); } }
dwStartStroke = (orig => function (t, p, e) { const st = orig.apply(this, arguments); if (st && st.b && st.b.d3 && st.t === 'brush' && !st.direct) { st.d3 = true; f3Grow(st, p.x, p.y); } return st; })(dwStartStroke);
dwMoveStroke = (orig => function (st, x, y) { if (st && st.d3) { f3Grow(st, x, y); st.n = (st.n || 0) + 1e-6; } return orig.apply(this, arguments); })(dwMoveStroke);
dwLiveFor = (orig => function (st) { const base = orig.apply(this, arguments); if (!st || !st.d3) return base; return L => { const real = DW.stroke; DW.stroke = f3StrokeCv(st); try { return base(L); } finally { DW.stroke = real; } }; })(dwLiveFor);
dwEndStroke = (orig => function (st) { if (st && st.d3) { st.f3ver = -1; const sh = f3StrokeCv(st), sx = DW.stroke.getContext('2d'); if (sh !== DW.stroke) { sx.clearRect(0, 0, DW.w, DW.h); sx.drawImage(sh, 0, 0); } } return orig.apply(this, arguments); })(dwEndStroke);
brushPreview = (orig => function (cv, b, color) { orig.apply(this, arguments); if (!b || !b.d3) return; const x = cv.getContext('2d'), img = x.getImageData(0, 0, cv.width, cv.height); x.putImageData(f3StrokeStyle(img, cv.width, cv.height, b.d3, clamp(b.sz, 3, 22)), 0, 0); })(brushPreview);

/* ---------- Draw: an Effects button with every filter, searchable ---------- */
function f3EffectsBrowser() {
  if (!DW.on) return; const L = DW.layers[DW.cur]; if (!needPixels(L)) return;
  const body = h('div', { class: 'fxb' }), list = h('div', { class: 'fxblist' }); let m_;
  const search = h('input', { class: 'txt', placeholder: 'Search effects (relief, chrome, circuit…)' });
  const groups = []; for (const k of Object.keys(FILT)) { const g = FILT[k].g; let G = groups.find(x => x.g === g); if (!G) groups.push(G = { g, ks: [] }); G.ks.push(k); }
  const ORDER = ['3D', '3D tiles', '3D textures']; groups.sort((a, b) => (ORDER.includes(a.g) ? ORDER.indexOf(a.g) : 9) - (ORDER.includes(b.g) ? ORDER.indexOf(b.g) : 9));
  const draw = () => { const q = search.value.trim().toLowerCase(); list.innerHTML = ''; for (const G of groups) { const ks = G.ks.filter(k => !q || FILT[k].n.toLowerCase().includes(q) || G.g.toLowerCase().includes(q)); if (!ks.length) continue; list.append(h('div', { class: 'sect' }, G.g)); const g = h('div', { class: 'fxbgrid' }); for (const k of ks) g.append(h('button', { class: 'btn sm', onclick: () => { m_.close(); const def = FILT[k]; if (def.ps.length || def.usesColors) phOpenOp('filter', k); else { dwSnap(L); phApplyOp(def, L, {}); } } }, FILT[k].n)); list.append(g); } };
  search.addEventListener('input', draw); search.addEventListener('keydown', e => e.stopPropagation()); draw();
  body.append(search, list); m_ = modal('Effects', body, [{ l: 'Close' }], { width: 560 });
}
buildDrawUI = (orig => function () {
  orig.apply(this, arguments);
  if (DW.mode === 'photo') return; const top = $('.dwtop', DW.root); if (!top) return; const sp = $('.sp', top);
  top.insertBefore(h('button', { class: 'tb', title: 'Effects (3D, relief, emboss, circuit board…)', html: icon('effect'), onclick: f3EffectsBrowser }, h('span', { class: 'hide-m' }, 'Effects')), sp);
})(buildDrawUI);
