// Text to Shape: turns text into a 3D shape. Soft-sounding letters (b, o, m, l, u) make round lumps,
// sharp-sounding letters (k, t, z, x, p) make spikes. The same text always makes the same shape.
const TextShape = (() => {
  // how sharp each letter sounds, 0 = round, 1 = sharp
  const SHARP = { k: 1, t: .95, z: 1, x: 1, q: .9, p: .8, c: .75, s: .65, f: .6, v: .55, j: .5, i: .6, e: .45, r: .45, y: .45, h: .35, g: .3, d: .25, a: .2, n: .15, w: .1, u: .05, l: 0, m: 0, b: 0, o: 0,
    1: .9, 4: .95, 7: .95, 2: .5, 5: .55, 0: 0, 3: .15, 6: .1, 8: .05, 9: .15 };
  const SHARP_SYM = '!/\\^<>*#+|{}[]~';
  function sharpOf(ch) {
    const c = ch.toLowerCase();
    if (c in SHARP) return SHARP[c];
    if (SHARP_SYM.includes(c)) return 1;
    if ('.,;:-_\'"`()&%$@?='.includes(c)) return .35;
    const map = { 'à': 'a', 'á': 'a', 'â': 'a', 'ä': 'a', 'ã': 'a', 'å': 'a', 'è': 'e', 'é': 'e', 'ê': 'e', 'ë': 'e', 'ì': 'i', 'í': 'i', 'î': 'i', 'ï': 'i', 'ò': 'o', 'ó': 'o', 'ô': 'o', 'ö': 'o', 'õ': 'o', 'ù': 'u', 'ú': 'u', 'û': 'u', 'ü': 'u', 'ñ': 'n', 'ç': 'c', 'ß': 's', 'ý': 'y', 'ÿ': 'y' };
    if (map[c]) return SHARP[map[c]];
    return (hash(c) % 100) / 100; // any other letter: fixed but unknown
  }
  // a word's sharpness: its sharpest letter counts most, so "koala" is spiky and "bob" is lumpy
  function wordSharp(w) {
    const v = [...w].map(sharpOf); if (!v.length) return 0;
    const mx = Math.max(...v), mean = v.reduce((a, b) => a + b, 0) / v.length;
    return Math.min(1, 0.7 * mx + 0.3 * mean);
  }
  const FEEL = s => s < 0.2 ? 'lumpy' : s < 0.35 ? 'bumpy' : s < 0.5 ? 'knobbly' : s < 0.7 ? 'jagged' : 'spiky';
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const lerp = (a, b, t) => a + (b - a) * t;

  // one bump: q = distance / width. Lumps are soft bells, spikes are cones with a sharp tip.
  function profile(q, s) {
    const lump = Math.exp(-2.6 * q * q);
    const spike = q < 1 ? Math.pow(1 - q, 2.3) : 0;
    return lump + (spike - lump) * s;
  }
  // bumps on one spot: the highest counts fully, the rest half, so lumps merge into blobs and spikes stay sharp
  const mix = (sum, max) => max + (sum - max) * 0.5;

  // the words in the text, with where each letter sits
  function words(text) {
    const out = []; let cur = null;
    [...text].forEach((ch, i) => {
      if (/\s/.test(ch)) { cur = null; return; }
      if (!cur) { cur = { w: '', from: i, to: i }; out.push(cur); }
      cur.w += ch; cur.to = i;
    });
    out.forEach(o => { o.s = wordSharp(o.w); o.feel = FEEL(o.s); });
    return out;
  }

  // ---------- LINE: a tube, each letter gets its own stretch ----------
  function line(text, perWord, detail) {
    const chars = [...text.replace(/\s+/g, ' ').trim()];
    const n = Math.max(1, chars.length), SLOT = 0.62, R = 0.34, L = n * SLOT;
    const feats = []; // {x, a(angle), w, h, s}
    const necks = [];
    chars.forEach((ch, i) => { if (ch === ' ') necks.push((i + 0.5) * SLOT); });
    if (perWord) {
      const ws = words(chars.join(''));
      ws.forEach(o => {
        const r = rng(hash('w:' + o.w + ':' + o.from)), x0 = o.from * SLOT + 0.08, x1 = (o.to + 1) * SLOT - 0.08, len = o.to - o.from + 1;
        const cnt = Math.round(len * lerp(2.4, 8, o.s));
        // spread evenly: rows along the word, turning round the tube, then nudged a little
        for (let k = 0; k < cnt; k++) {
          const t = (k + 0.5) / cnt, a = k * 2.39996 + r() * 0.5, x = lerp(x0, x1, t) + (r() - 0.5) * SLOT * 0.5;
          feats.push({ x: Math.min(x1, Math.max(x0, x)), a, s: o.s, w: lerp(0.36, 0.15, o.s) * lerp(0.85, 1.15, r()), h: lerp(0.24, 0.52, o.s) * lerp(0.75, 1.2, r()) });
        }
      });
    } else {
      chars.forEach((ch, i) => {
        if (ch === ' ') return;
        const s = sharpOf(ch), r = rng(hash('c:' + ch + ':' + i)), xc = (i + 0.5) * SLOT;
        const cnt = Math.round(lerp(3, 8, s)), turn = r() * Math.PI * 2;
        for (let k = 0; k < cnt; k++) {
          feats.push({ x: xc + (r() - 0.5) * SLOT * 0.35, a: turn + (k / cnt) * Math.PI * 2 + (r() - 0.5) * 0.4, s, w: lerp(0.36, 0.15, s) * lerp(0.85, 1.1, r()), h: lerp(0.24, 0.52, s) * lerp(0.8, 1.15, r()) });
        }
      });
    }
    // rings along the tube (finer for short text, coarser for very long text)
    const x0 = -R, x1 = L + R, around = detail >= 2 ? 128 : 96;
    const step = Math.max(0.016, (x1 - x0) / (detail >= 2 ? 2600 : 1800)), rings = Math.ceil((x1 - x0) / step) + 1;
    // each ring only checks bumps near it
    const reach = 0.55, buckets = new Map(), bw = 0.5;
    feats.forEach(f => { for (let b = Math.floor((f.x - reach) / bw); b <= Math.floor((f.x + reach) / bw); b++) { if (!buckets.has(b)) buckets.set(b, []); buckets.get(b).push(f); } });
    const pos = new Float32Array(rings * around * 3);
    for (let i = 0; i < rings; i++) {
      const x = x0 + (x1 - x0) * (i / (rings - 1));
      const end = x < 0 ? -x : x > L ? x - L : 0, cap = Math.sqrt(Math.max(0, 1 - (end / R) * (end / R)));
      let neck = 1; for (const nx of necks) { const d = (x - nx) / 0.2; neck -= 0.42 * Math.exp(-d * d); }
      const rb = R * cap * neck, near = buckets.get(Math.floor(x / bw)) || [];
      for (let j = 0; j < around; j++) {
        const a = (j / around) * Math.PI * 2;
        let sum = 0, max = 0;
        for (const f of near) {
          const dx = x - f.x; if (dx > reach || dx < -reach) continue;
          let da = Math.abs(a - f.a) % (Math.PI * 2); if (da > Math.PI) da = Math.PI * 2 - da;
          const d = Math.sqrt(dx * dx + (da * R) * (da * R)), q = d / f.w; if (q > 2.2) continue;
          const v = profile(q, f.s) * f.h; sum += v; if (v > max) max = v;
        }
        const r = rb + mix(sum, max) * cap * neck, o = (i * around + j) * 3;
        pos[o] = x - L / 2; pos[o + 1] = Math.cos(a) * r; pos[o + 2] = Math.sin(a) * r;
      }
    }
    const idx = [];
    for (let i = 0; i < rings - 1; i++) for (let j = 0; j < around; j++) {
      const a = i * around + j, b = i * around + (j + 1) % around, c = a + around, d = b + around;
      idx.push(a, c, b, b, c, d);
    }
    return { pos, idx, size: [L + 2 * R, 2 * (R + 0.55)] };
  }

  // ---------- SPHERE and CUBE: one bump for every letter, spread over the whole surface ----------
  // a welded grid on the outside of a cube, N squares per side
  function cubeGrid(N) {
    const key = new Map(), lat = [], idx = [], h = N / 2;
    const vid = (x, y, z) => { const k = (x + h) * 1e6 + (y + h) * 1e3 + (z + h); let v = key.get(k); if (v === undefined) { v = lat.length / 3; key.set(k, v); lat.push(x / h, y / h, z / h); } return v; };
    const faces = [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]];
    for (const [ua, va, na, sgn] of faces) {
      const ids = [];
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const c = [0, 0, 0]; c[ua] = i - h; c[va] = j - h; c[na] = sgn * h; ids.push(vid(c[0], c[1], c[2])); }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const a = ids[j * (N + 1) + i], b = ids[j * (N + 1) + i + 1], c = ids[(j + 1) * (N + 1) + i], d = ids[(j + 1) * (N + 1) + i + 1];
        if (sgn > 0) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
      }
    }
    return { lat: new Float32Array(lat), idx };
  }
  const GRIDS = {};
  function solid(text, base, detail) {
    const N = detail >= 2 ? 150 : 110, g = GRIDS[N] || (GRIDS[N] = cubeGrid(N));
    const chars = [...text].filter(c => !/\s/.test(c)).slice(0, 400), n = chars.length;
    // directions: spread evenly (a golden spiral), turned by the text so every text sits differently
    const r0 = rng(hash('turn:' + text)), ax = r0() * 6.283, ay = r0() * 6.283, az = r0() * 6.283;
    const rot = (v) => { let [x, y, z] = v; let c = Math.cos(ax), s = Math.sin(ax); [y, z] = [y * c - z * s, y * s + z * c]; c = Math.cos(ay); s = Math.sin(ay); [x, z] = [x * c + z * s, -x * s + z * c]; c = Math.cos(az); s = Math.sin(az); [x, y] = [x * c - y * s, x * s + y * c]; return [x, y, z]; };
    // short text: each letter makes a few bumps, so the surface still gets busy
    const reps = n ? Math.max(1, Math.ceil(26 / n)) : 0, list = [];
    chars.forEach((ch, i) => { for (let k = 0; k < reps; k++) list.push([ch, i, k]); });
    const m = list.length, shrink = Math.sqrt(16 / Math.max(16, m));
    // spread each letter's copies round the ball instead of side by side
    const order = list.map((_, j) => j).sort((a, b) => (a % reps) - (b % reps) || a - b);
    const feats = order.map((j, slot) => {
      const [ch, i, k] = list[j], s = sharpOf(ch), r = rng(hash('l:' + ch + ':' + i + ':' + k));
      const y = 1 - 2 * (slot + 0.5) / m, rr = Math.sqrt(1 - y * y), t = slot * 2.39996 + (r() - 0.5) * 0.35 / Math.sqrt(m);
      const d = rot([Math.cos(t) * rr, y, Math.sin(t) * rr]);
      const w = lerp(0.62, 0.3, s) * shrink * lerp(0.85, 1.15, r()), h = lerp(0.2, 0.62, s) * lerp(0.8, 1.15, r()) * lerp(1, 0.7, 1 - shrink);
      return { d, s, w, h, cw: Math.cos(Math.min(Math.PI, w * 2.2)) };
    });
    const lat = g.lat, V = lat.length / 3, pos = new Float32Array(V * 3);
    const RC = 0.16; // how round the cube's edges are
    for (let v = 0; v < V; v++) {
      let x = lat[v * 3], y = lat[v * 3 + 1], z = lat[v * 3 + 2], px, py, pz, nx, ny, nz;
      if (base === 'sphere') {
        // warp the grid so the squares come out even on the ball
        x = Math.tan(x * Math.PI / 4); y = Math.tan(y * Math.PI / 4); z = Math.tan(z * Math.PI / 4);
        const l = Math.hypot(x, y, z); nx = x / l; ny = y / l; nz = z / l; px = nx; py = ny; pz = nz;
      } else {
        const k = 0.86, ix = Math.max(-(k - RC), Math.min(k - RC, x * k)), iy = Math.max(-(k - RC), Math.min(k - RC, y * k)), iz = Math.max(-(k - RC), Math.min(k - RC, z * k));
        let dx = x * k - ix, dy = y * k - iy, dz = z * k - iz; const l = Math.hypot(dx, dy, dz) || 1; nx = dx / l; ny = dy / l; nz = dz / l;
        px = ix + nx * RC; py = iy + ny * RC; pz = iz + nz * RC;
      }
      const l2 = Math.hypot(px, py, pz), ux = px / l2, uy = py / l2, uz = pz / l2;
      let sum = 0, max = 0;
      for (const f of feats) {
        const c = ux * f.d[0] + uy * f.d[1] + uz * f.d[2]; if (c < f.cw) continue;
        const v2 = profile(Math.acos(Math.min(1, c)) / f.w, f.s) * f.h; sum += v2; if (v2 > max) max = v2;
      }
      const m = mix(sum, max);
      pos[v * 3] = px + nx * m; pos[v * 3 + 1] = py + ny * m; pos[v * 3 + 2] = pz + nz * m;
    }
    return { pos, idx: g.idx, size: [2.6, 2.6] };
  }

  function build(text, base, perWord, detail) { return base === 'line' ? line(text, perWord, detail) : solid(text, base, detail); }
  return { build, words, sharpOf, wordSharp, FEEL };
})();
