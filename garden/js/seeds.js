// Space Fruit Garden: the 500 base seeds and how seeds combine into fruits.
// A base seed = one of 25 fruit families x one of 20 space kinds. A combined seed is any 1 to 10 base seeds
// (repeats allowed); its key is the sorted list of base numbers, e.g. "12.12.305". Everything about the fruit
// (shape, skin, colours, pattern, glow, plant, name) comes from that key, so the same recipe always grows the same fruit.
const Seeds = (() => {
  // ---------- fruit families: shape, skin and plant ----------
  // h height/width, bulge where it is widest (0 bottom..1 top), pt/pb pointed top/bottom (1 = round), dt/db dimples,
  // groove = pumpkin grooves, star = starfruit ridges (count rid), bend = banana curve, cl = fruits per bunch,
  // size = radius in metres, skin, crown = what sits on top, plant = how it grows, col = its own colour
  const F = [
    ['Apple', 'Ap', 'ple', { h: 0.92, bulge: 0.58, pt: 0.9, pb: 1.15, dt: 0.16, db: 0.1, size: 0.11, skin: 'gloss', crown: 'stem', plant: 'tree', col: '#b8322a' }],
    ['Pear', 'Pe', 'ar', { h: 1.45, bulge: 0.3, pt: 1.6, pb: 0.9, dt: 0.03, db: 0.05, size: 0.1, skin: 'smooth', crown: 'stem', plant: 'tree', col: '#b8b04a' }],
    ['Plum', 'Pl', 'um', { h: 1.12, bulge: 0.5, pt: 1.05, pb: 1.05, dt: 0.05, db: 0.02, groove: 0.04, rid: 1, size: 0.07, skin: 'bloom', crown: 'stem', plant: 'tree', col: '#5a2a5c' }],
    ['Cherry', 'Cher', 'ry', { h: 0.92, bulge: 0.5, pt: 0.95, pb: 1.05, dt: 0.12, db: 0.02, size: 0.045, cl: 2, skin: 'gloss', crown: 'longstem', plant: 'tree', col: '#8e1420' }],
    ['Lemon', 'Le', 'mon', { h: 1.35, bulge: 0.5, pt: 1.7, pb: 1.7, nip: 0.12, size: 0.07, skin: 'pores', crown: 'none', plant: 'tree', col: '#e8c838' }],
    ['Orange', 'Or', 'ange', { h: 0.95, bulge: 0.5, pt: 0.95, pb: 0.95, dt: 0.04, db: 0.03, size: 0.09, skin: 'pores', crown: 'stem', plant: 'tree', col: '#e88420' }],
    ['Peach', 'Pea', 'ch', { h: 1.0, bulge: 0.48, pt: 1.15, pb: 0.95, dt: 0.06, db: 0.02, groove: 0.07, rid: 1, size: 0.09, skin: 'fuzz', crown: 'leafstem', plant: 'tree', col: '#f0a070' }],
    ['Grape', 'Gr', 'ape', { h: 1.05, bulge: 0.5, pt: 1, pb: 1, size: 0.032, cl: 16, skin: 'bloom', crown: 'none', plant: 'vine', col: '#4a3a7a' }],
    ['Berry', 'Ber', 'ry', { h: 1.1, bulge: 0.42, pt: 1.1, pb: 0.9, dt: 0.0, db: 0.08, size: 0.035, cl: 5, skin: 'drupe', crown: 'calyx', plant: 'bush', col: '#c22a4a' }],
    ['Strawberry', 'Straw', 'berry', { h: 1.2, bulge: 0.72, pt: 0.85, pb: 1.9, size: 0.05, cl: 3, skin: 'seeds', crown: 'calyx', plant: 'bush', col: '#d0202a' }],
    ['Melon', 'Mel', 'on', { h: 1.0, bulge: 0.5, pt: 1, pb: 1, dt: 0.04, db: 0.04, groove: 0.03, rid: 10, size: 0.2, skin: 'net', crown: 'stem', plant: 'vine', ground: 1, col: '#b8a060' }],
    ['Watermelon', 'Water', 'melon', { h: 1.25, bulge: 0.5, pt: 0.9, pb: 0.9, size: 0.24, skin: 'gloss', crown: 'stem', plant: 'vine', ground: 1, col: '#2e6a2a', stripe: 1 }],
    ['Pumpkin', 'Pump', 'kin', { h: 0.72, bulge: 0.5, pt: 0.75, pb: 0.8, dt: 0.2, db: 0.12, groove: 0.12, rid: 10, size: 0.22, skin: 'smooth', crown: 'thickstem', plant: 'vine', ground: 1, col: '#e07818' }],
    ['Gourd', 'Gou', 'rd', { h: 2.0, bulge: 0.25, pt: 1.0, pb: 0.85, neck: 0.45, size: 0.12, skin: 'smooth', crown: 'thickstem', plant: 'vine', ground: 1, col: '#c8b468' }],
    ['Banana', 'Ban', 'ana', { h: 3.6, bulge: 0.5, pt: 2.2, pb: 1.8, bend: 0.5, size: 0.042, cl: 5, skin: 'smooth', crown: 'none', plant: 'stalk', facets: 5, col: '#f0d040' }],
    ['Fig', 'F', 'ig', { h: 1.2, bulge: 0.3, pt: 1.9, pb: 0.9, db: 0.05, size: 0.055, skin: 'bloom', crown: 'stem', plant: 'bush', col: '#5c3a50' }],
    ['Kiwi', 'Ki', 'wi', { h: 1.3, bulge: 0.5, pt: 1.0, pb: 1.0, size: 0.055, cl: 2, skin: 'fuzz', crown: 'none', plant: 'vine', col: '#8a6a3a' }],
    ['Mango', 'Man', 'go', { h: 1.4, bulge: 0.55, pt: 1.2, pb: 1.3, bend: 0.12, size: 0.085, skin: 'smooth', crown: 'stem', plant: 'tree', col: '#e8a030' }],
    ['Starfruit', 'Star', 'fruit', { h: 1.7, bulge: 0.5, pt: 1.3, pb: 1.3, star: 0.42, rid: 5, size: 0.065, skin: 'gloss', crown: 'none', plant: 'tree', col: '#e8d040' }],
    ['Lychee', 'Ly', 'chee', { h: 1.05, bulge: 0.5, pt: 1.05, pb: 1.0, size: 0.035, cl: 6, skin: 'scale', crown: 'none', plant: 'tree', col: '#c83a40' }],
    ['Pineapple', 'Pine', 'apple', { h: 1.55, bulge: 0.45, pt: 0.8, pb: 0.8, size: 0.1, skin: 'scale', crown: 'crown', plant: 'stalk', col: '#c89030' }],
    ['Pod', 'P', 'od', { h: 4.2, bulge: 0.5, pt: 2.0, pb: 2.0, bend: 0.3, flat: 0.55, size: 0.03, cl: 3, skin: 'smooth', crown: 'none', plant: 'vine', col: '#5a9a3a' }],
    ['Date', 'Da', 'te', { h: 1.8, bulge: 0.5, pt: 1.1, pb: 1.1, size: 0.025, cl: 9, skin: 'gloss', crown: 'none', plant: 'stalk', col: '#7a3a18' }],
    ['Coconut', 'Coco', 'nut', { h: 1.12, bulge: 0.45, pt: 1.2, pb: 0.9, star: 0.08, rid: 3, size: 0.13, skin: 'fiber', crown: 'none', plant: 'stalk', col: '#6a4a2a' }],
    ['Dragonfruit', 'Dra', 'gonfruit', { h: 1.3, bulge: 0.5, pt: 1.3, pb: 1.1, size: 0.08, skin: 'flaps', crown: 'flaps', plant: 'stalk', col: '#d82a7a' }]
  ];
  // ---------- space kinds: colours, pattern and glow ----------
  // pal = [base, second, pattern colour], glow = how much the pattern shines, leaf = leaf colour
  const K = [
    ['Lunar', 'Lu', 'nar', { pal: ['#b9bcc4', '#e8e8ea', '#7d8088'], pat: 'craters', glow: 0, leaf: '#6c8a74' }],
    ['Solar', 'Sol', 'ar', { pal: ['#f0a020', '#ffd85a', '#ff6a10'], pat: 'flares', glow: 0.25, leaf: '#6a8a2a' }],
    ['Comet', 'Com', 'et', { pal: ['#3a6ab8', '#d8eaff', '#ffffff'], pat: 'streaks', glow: 0.1, leaf: '#3a7a6a' }],
    ['Nebula', 'Neb', 'ula', { pal: ['#6a2a8a', '#e06aa8', '#40c8c0'], pat: 'marble', glow: 0.2, leaf: '#4a6a5a' }],
    ['Quasar', 'Qua', 'sar', { pal: ['#1a2a6a', '#3a6ae0', '#f0f8ff'], pat: 'rings', glow: 0.5, leaf: '#2a5a6a' }],
    ['Void', 'Vo', 'id', { pal: ['#0e0c16', '#2a1a3a', '#c8a0ff'], pat: 'stars', glow: 0.7, leaf: '#2a3a3a' }],
    ['Ion', 'I', 'on', { pal: ['#0a4a5a', '#1aa8b8', '#80fff8'], pat: 'veins', glow: 0.8, leaf: '#2a7a7a' }],
    ['Aurora', 'Au', 'rora', { pal: ['#1a8a5a', '#8af0a0', '#d050c0'], pat: 'waves', glow: 0.35, leaf: '#3a8a5a' }],
    ['Meteor', 'Me', 'teor', { pal: ['#7a3a1a', '#b8602a', '#3a1a0a'], pat: 'speckle', glow: 0, leaf: '#5a6a2a' }],
    ['Pulsar', 'Pul', 'sar', { pal: ['#d8e4ff', '#8aa8ff', '#ffffff'], pat: 'pulse', glow: 0.55, leaf: '#4a6a8a' }],
    ['Eyeball', 'Eye', 'ball', { pal: ['#ece6dc', '#f4ece6', '#3a8a5a'], pat: 'eyes', glow: 0, leaf: '#6a5a4a' }], // weird seeds (user, 2026-12-23)
    ['Orbit', 'Or', 'bit', { pal: ['#1a7a7a', '#5ac8b8', '#f0e8c0'], pat: 'orbits', glow: 0.15, leaf: '#3a7a5a' }],
    ['Nova', 'No', 'va', { pal: ['#e83a6a', '#ffb050', '#fff0a0'], pat: 'blush', glow: 0.4, leaf: '#6a7a3a' }],
    ['Veined', 'Vei', 'ned', { pal: ['#e8a8a0', '#f4c8bc', '#8a1018'], pat: 'bloodveins', glow: 0, leaf: '#7a4a4a' }],
    ['Ice', 'I', 'ce', { pal: ['#a8d8f0', '#f0faff', '#5aa0d0'], pat: 'frost', glow: 0.1, leaf: '#5a8a9a' }],
    ['Ember', 'Em', 'ber', { pal: ['#2a0e08', '#5a1a0a', '#ff7a1a'], pat: 'cracks', glow: 0.9, leaf: '#5a3a2a' }],
    ['Gravity', 'Gra', 'vity', { pal: ['#2a1a5a', '#5a3aa8', '#a890ff'], pat: 'spiral', glow: 0.3, leaf: '#3a4a6a' }],
    ['Prism', 'Pri', 'sm', { pal: ['#e84a4a', '#4ae8a8', '#4a6ae8'], pat: 'rainbow', glow: 0.2, leaf: '#4a8a6a' }],
    ['Eclipse', 'Ec', 'lipse', { pal: ['#141210', '#e8b030', '#fff0c0'], pat: 'half', glow: 0.45, leaf: '#3a4a3a' }],
    ['Zenith', 'Ze', 'nith', { pal: ['#3a8ae0', '#e8f4ff', '#ffffff'], pat: 'bands', glow: 0.05, leaf: '#4a8a7a' }]
  ];
  const COUNT = F.length * K.length; // 500
  const fam = i => F[i % F.length], kind = i => K[Math.floor(i / F.length)];
  const baseName = i => kind(i)[0] + ' ' + fam(i)[0];

  // ---------- small helpers ----------
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const hex2 = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mixC = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  function hueShift(c, deg) { // rotate a colour's hue a little
    let [r, g, b] = c.map(v => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
    if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
    h = (h + deg / 360 + 1) % 1;
    const f = (p, q, t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
    if (!s) return [l, l, l].map(v => Math.round(v * 255));
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    return [f(p, q, h + 1 / 3), f(p, q, h), f(p, q, h - 1 / 3)].map(v => Math.round(v * 255));
  }

  // ---------- keys ----------
  // a base seed is its number ("12"). A mixed seed lists the 1 to 10 seeds that went into it, sorted, joined by dots;
  // a mixed seed inside another mix is wrapped in brackets: "5.11" is a first mix, "14.(5.11)" mixes that again.
  // Seeds can be mixed again and again, up to 5 mixes deep (user, 2026-12-23).
  const MAX_MIX = 5;
  function split(key) { // top-level parts of a key
    const out = []; let depth = 0, cur = '';
    for (const ch of String(key)) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === '.' && depth === 0) { out.push(cur); cur = ''; } else cur += ch; if (depth < 0) return null; }
    if (depth) return null; out.push(cur); return out;
  }
  const unwrap = p => p[0] === '(' && p[p.length - 1] === ')' ? p.slice(1, -1) : p;
  const children = key => { const p = split(key); return p && p.length > 1 ? p.map(unwrap) : [String(key)]; };
  const isBase = key => /^\d{1,3}$/.test(key) && +key < COUNT;
  const memo = new Map();
  function info(key) { // { ok, depth, w: Map(base -> weight) }; every part of a mix counts the same
    key = String(key); if (memo.has(key)) return memo.get(key);
    let o = { ok: false };
    if (key.length <= 4000) {
      if (isBase(key)) o = { ok: true, depth: 0, w: new Map([[+key, 1]]) };
      else { const p = split(key); if (p && p.length >= 2 && p.length <= 10) {
        const kids = p.map(x => ({ raw: x, k: unwrap(x) })); let ok = true, depth = 0; const w = new Map();
        for (const c of kids) { const sub = info(c.k); if (!sub.ok || (isBase(c.k) ? c.raw !== c.k : c.raw !== '(' + c.k + ')')) { ok = false; break; } depth = Math.max(depth, sub.depth); for (const [b, x] of sub.w) w.set(b, (w.get(b) || 0) + x / kids.length); }
        const sorted = kids.map(c => c.raw).slice().sort(cmp).join('.');
        if (ok && sorted === key && depth + 1 <= MAX_MIX) o = { ok: true, depth: depth + 1, w };
      } }
    }
    if (memo.size > 5000) memo.clear(); memo.set(key, o); return o;
  }
  const cmp = (a, b) => (isBase(a) && isBase(b)) ? (+a - +b) : isBase(a) ? -1 : isBase(b) ? 1 : (a < b ? -1 : a > b ? 1 : 0);
  // the seed a combiner makes from these seeds (one seed in = that same seed back)
  function combine(keys) { if (keys.length === 1) return keys[0]; return keys.map(k => isBase(k) ? k : '(' + k + ')').sort(cmp).join('.'); }
  const isKey = key => typeof key === 'string' && info(key).ok;
  const depth = key => info(key).depth;
  const parse = key => { const w = info(key).w; return w ? [...w.keys()].sort((a, b) => a - b) : []; };
  // weights, most first (ties: the lower number first)
  function counts(w, f) { const m = new Map(); for (const [b, x] of w) { const k = f(b); m.set(k, (m.get(k) || 0) + x); } return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]); }

  // ---------- the fruit a key grows ----------
  const cache = new Map();
  function fruit(key) {
    if (cache.has(key)) return cache.get(key);
    const I = info(key), W = I.w, L = parse(key), kids = children(key), n = isBase(key) ? 1 : kids.length, gen = I.depth, r = rng(hash('fruit:' + key));
    const fams = counts(W, i => i % F.length), kinds = counts(W, i => Math.floor(i / F.length));
    const F1 = F[fams[0][0]][3], K1 = K[kinds[0][0]][3], K2 = kinds[1] ? K[kinds[1][0]][3] : null, K3 = kinds[2] ? K[kinds[2][0]][3] : null;
    // shape: the average of every base seed's shape, nudged a little by the recipe itself
    const avg = (p, d) => { let t = 0; for (const [i, x] of W) t += (fam(i)[3][p] != null ? fam(i)[3][p] : d) * x; return t; };
    const jit = (v, a) => gen ? v * (1 + (r() - 0.5) * a * (1 + gen * 0.4)) : v;
    const s = {
      h: jit(avg('h', 1), 0.12), bulge: avg('bulge', 0.5), pt: jit(avg('pt', 1), 0.1), pb: jit(avg('pb', 1), 0.1),
      dt: avg('dt', 0), db: avg('db', 0), nip: avg('nip', 0), neck: avg('neck', 0), groove: avg('groove', 0), star: avg('star', 0),
      bend: avg('bend', 0), flat: avg('flat', 0), facets: F1.facets || 0,
      rid: F1.rid || Math.round(avg('rid', 0)) || 0, size: avg('size', 0.08) * (1 + 0.045 * (n - 1)) * (1 + 0.08 * Math.max(0, gen - 1)),
      cl: F1.cl || 1, skin: F1.skin, crown: F1.crown, plant: F1.plant, ground: F1.ground ? 1 : 0, stripe: avg('stripe', 0)
    };
    if (s.cl > 1 && gen && r() < 0.3) s.cl = Math.max(1, Math.round(s.cl * (0.6 + r() * 0.8)));
    // colours: the main space kind's colours, mixed with the next one's and with the fruit families' own colours
    let p0 = hex2(K1.pal[0]), p1 = hex2(K1.pal[1]), p2 = hex2(K1.pal[2]);
    const famCol = mixC(hex2(F1.col), hex2(fams[1] ? F[fams[1][0]][3].col : F1.col), 0.35);
    const own = K1.pat === 'eyes' || K1.pat === 'bloodveins' ? 0.12 : 1; p0 = mixC(p0, famCol, 0.5 * own); p1 = mixC(p1, famCol, 0.3 * own);
    if (K2) { p1 = mixC(p1, hex2(K2.pal[1]), 0.55); p2 = mixC(p2, hex2(K2.pal[2]), 0.35); }
    if (K3) p0 = mixC(p0, hex2(K3.pal[0]), 0.25);
    if (gen) { const d = (r() - 0.5) * (24 + gen * 14); p0 = hueShift(p0, d); p1 = hueShift(p1, d * 0.6); }
    let glow = 0; for (const [i, x] of W) glow += kind(i)[3].glow * x; glow = Math.min(1, glow + Math.max(0, gen - 1) * 0.06);
    const leaf = mixC(hex2(K1.leaf), K2 ? hex2(K2.leaf) : hex2(K1.leaf), 0.4);
    const f = { key, n, gen, list: L, shape: s, pal: [p0, p1, p2], pat: K1.pat, pat2: K2 && K2.pat !== K1.pat ? K2.pat : null, glow, leaf, seed: hash('skin:' + key), name: nameOf(key, L, gen, fams, kinds, r), grow: growTime(n) };
    cache.set(key, f); return f;
  }
  const growTime = n => 5000; // user (2026-12-23): every plant is fully grown 5 seconds after planting

  // ---------- names ----------
  const BIG = ['Twin', 'Wild', 'Grand', 'Royal', 'Giant', 'Mega', 'Hyper', 'Ancient', 'Mythic'];
  const GEN = ['', '', 'Hybrid ', 'Mutant ', 'Cosmic ', 'Ultimate ']; // how many times it was mixed
  function nameOf(key, L, gen, fams, kinds, r) {
    if (gen === 0) return baseName(+key);
    const kids = children(key), same = kids.every(k => k === kids[0]);
    if (same && gen === 1) return (kids.length === 2 ? 'Double ' : kids.length === 3 ? 'Triple ' : 'Super ') + baseName(+kids[0]);
    const k1 = K[kinds[0][0]], k2 = kinds[1] ? K[kinds[1][0]] : null, f1 = F[fams[0][0]], f2 = fams[1] ? F[fams[1][0]] : null;
    const cap = s => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
    const kn = k2 ? cap(k1[1] + k2[2]) : k1[0], fn = f2 ? cap(f1[1] + f2[2]) : f1[0];
    const distinct = L.length;
    const pre = distinct >= 3 ? BIG[Math.min(BIG.length - 1, Math.floor((kids.length - 2) * 0.9 + r() * 1.2))] + ' ' : '';
    return (GEN[gen] + pre + kn + ' ' + fn).replace(/\s+/g, ' ');
  }
  // what went into it: "2 x Comet Plum + Nebula Pear"
  function recipe(key) { if (isBase(key)) return baseName(+key); const m = new Map(); for (const k of children(key)) m.set(k, (m.get(k) || 0) + 1); return [...m.entries()].map(([k, c]) => (c > 1 ? c + ' x ' : '') + fruit(k).name).join(' + '); }

  return { F, K, COUNT, MAX_MIX, baseName, parse, isKey, isBase, depth, children, combine, fruit, recipe, hash, rng, famOf: i => fam(i)[0], kindOf: i => kind(i)[0], growTime };
})();
