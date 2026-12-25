// Space Fruit Garden: the 650 base seeds and how seeds combine into fruits.
// A base seed = one of 25 alien fruit families (plus space orange, watermelon and banana, the user's picks) x one of 20 space kinds. A combined seed is any 1 to 10 base seeds
// (repeats allowed); its key is the sorted list of base numbers, e.g. "12.12.305". Everything about the fruit
// (shape, skin, colours, pattern, glow, plant, name) comes from that key, so the same recipe always grows the same fruit.
const Seeds = (() => {
  // ---------- fruit families: shape, skin and plant ----------
  // h height/width, bulge where it is widest (0 bottom..1 top), pt/pb pointed top/bottom (1 = round), dt/db dimples,
  // groove = pumpkin grooves, star = starfruit ridges (count rid), bend = banana curve, cl = fruits per bunch,
  // size = radius in metres, skin, crown = what sits on top, plant = how it grows, col = its own colour
  const F = [
    ['Ringlo', 'Ring', 'lo', { h: 0.95, bulge: 0.5, pt: 1, pb: 1, size: 0.1, skin: 'gloss', crown: 'ring', plant: 'tree', col: '#c89a5a' }],
    ['Orange', 'Or', 'ange', { h: 0.95, bulge: 0.5, pt: 0.95, pb: 0.95, dt: 0.04, db: 0.03, size: 0.09, skin: 'pores', crown: 'stem', plant: 'tree', col: '#e88420' }],
    ['Moonlet', 'Moon', 'let', { h: 1.0, bulge: 0.5, pt: 1, pb: 1, size: 0.09, skin: 'smooth', crown: 'moons', plant: 'bush', col: '#8a9ab8' }],
    ['Glimmet', 'Glim', 'met', { h: 1.3, bulge: 0.45, pt: 1.4, pb: 1.2, size: 0.08, skin: 'gem', crown: 'none', plant: 'bush', col: '#6ac8d8' }],
    ['Urchion', 'Urch', 'ion', { h: 1.0, bulge: 0.5, pt: 1, pb: 1, size: 0.075, skin: 'smooth', crown: 'spikes', plant: 'bush', col: '#8a3a9a' }],
    ['Starpod', 'Star', 'pod', { h: 1.5, bulge: 0.5, pt: 1.3, pb: 1.3, star: 0.62, rid: 5, size: 0.075, skin: 'gloss', crown: 'none', plant: 'tree', col: '#e8d040' }],
    ['Cubloom', 'Cub', 'loom', { h: 1.0, bulge: 0.5, pt: 0.35, pb: 0.35, square: 1, size: 0.08, skin: 'smooth', crown: 'stem', plant: 'stalk', col: '#5aa8e0' }],
    ['Twistel', 'Twis', 'tel', { h: 1.8, bulge: 0.42, pt: 1.6, pb: 1.0, groove: 0.22, rid: 4, twist: 1.4, size: 0.07, skin: 'gloss', crown: 'none', plant: 'vine', col: '#d06ab0' }],
    ['Crescentine', 'Cres', 'centine', { h: 3.0, bulge: 0.5, pt: 2.4, pb: 2.4, bend: 1.0, size: 0.06, skin: 'smooth', crown: 'none', plant: 'stalk', col: '#f0e8b0' }],
    ['Watermelon', 'Water', 'melon', { h: 1.25, bulge: 0.5, pt: 0.9, pb: 0.9, size: 0.24, skin: 'gloss', crown: 'stem', plant: 'vine', ground: 1, col: '#2e6a2a', stripe: 1 }],
    ['Dangler', 'Dang', 'ler', { h: 0.9, bulge: 0.55, pt: 0.9, pb: 1.1, size: 0.08, skin: 'smooth', crown: 'tendrils', plant: 'tree', col: '#5ab06a' }],
    ['Jellune', 'Jel', 'lune', { h: 1.0, bulge: 0.5, pt: 1, pb: 1, size: 0.09, skin: 'jelly', crown: 'none', plant: 'bush', col: '#7ae0c8' }],
    ['Trilob', 'Tri', 'lob', { h: 1.0, bulge: 0.5, pt: 1, pb: 1, groove: 0.38, rid: 3, size: 0.1, skin: 'gloss', crown: 'stem', plant: 'vine', ground: 1, col: '#e06a4a' }],
    ['Saucerine', 'Sau', 'cerine', { h: 0.32, bulge: 0.5, pt: 0.7, pb: 0.7, size: 0.13, skin: 'gloss', crown: 'saucer', plant: 'vine', ground: 1, col: '#a8b0c0' }],
    ['Banana', 'Ban', 'ana', { h: 3.6, bulge: 0.5, pt: 2.2, pb: 1.8, bend: 0.5, size: 0.042, cl: 5, skin: 'smooth', crown: 'none', plant: 'stalk', facets: 5, col: '#f0d040' }],
    ['Cometail', 'Comet', 'ail', { h: 1.2, bulge: 0.3, pt: 2.4, pb: 0.9, size: 0.07, skin: 'gloss', crown: 'tail', plant: 'tree', col: '#7ab0f0' }],
    ['Hourgem', 'Hour', 'gem', { h: 1.9, bulge: 0.25, pt: 1.0, pb: 0.9, neck: 0.62, size: 0.08, skin: 'gem', crown: 'none', plant: 'stalk', col: '#e0a0f0' }],
    ['Donutia', 'Don', 'utia', { h: 1.0, bulge: 0.5, pt: 1, pb: 1, donut: 1, size: 0.1, skin: 'smooth', crown: 'none', plant: 'tree', col: '#e8b070' }],
    ['Segmo', 'Seg', 'mo', { h: 2.1, bulge: 0.5, pt: 1.3, pb: 1.3, seg: 5, size: 0.06, skin: 'gloss', crown: 'none', plant: 'vine', col: '#5ad0a0' }],
    ['Blinkberry', 'Blink', 'berry', { h: 1.0, bulge: 0.5, pt: 1, pb: 1, size: 0.035, cl: 10, skin: 'jelly', crown: 'none', plant: 'vine', col: '#f0f080' }],
    ['Nebulb', 'Neb', 'ulb', { h: 1.05, bulge: 0.5, pt: 1, pb: 1, lump: 0.32, size: 0.1, skin: 'smooth', crown: 'none', plant: 'bush', col: '#b07ad0' }],
    ['Pulsepod', 'Pulse', 'pod', { h: 3.6, bulge: 0.5, pt: 2.0, pb: 2.0, bend: 0.25, flat: 0.45, seg: 7, size: 0.04, cl: 3, skin: 'smooth', crown: 'none', plant: 'vine', col: '#40e0a0' }],
    ['Spindle', 'Spin', 'dle', { h: 1.6, bulge: 0.5, pt: 2.6, pb: 2.6, size: 0.08, skin: 'gem', crown: 'none', plant: 'tree', col: '#f06a8a' }],
    ['Corona', 'Coro', 'na', { h: 0.9, bulge: 0.5, pt: 1, pb: 1, size: 0.08, skin: 'gloss', crown: 'corona', plant: 'stalk', col: '#ffb030' }],
    ['Geode', 'Ge', 'ode', { h: 1.0, bulge: 0.5, pt: 1, pb: 1, lump: 0.12, size: 0.1, skin: 'rock', crown: 'crystals', plant: 'bush', col: '#6a6058' }]
  ];

  // ---------- space kinds: colours, pattern and glow ----------
  // pal = [base, second, pattern colour], glow = how much the pattern shines, leaf = leaf colour
  const K = [
    ['Lunar', 'Lu', 'nar', { pal: ['#b9bcc4', '#e8e8ea', '#7d8088'], pat: 'craters', glow: 0, leaf: '#6c8a74', line: "One small bite for man" }],
    ['Solar', 'Sol', 'ar', { pal: ['#f0a020', '#ffd85a', '#ff6a10'], pat: 'flares', glow: 0.25, leaf: '#6a8a2a', line: "Well that's the sun" }],
    ['Comet', 'Com', 'et', { pal: ['#3a6ab8', '#d8eaff', '#ffffff'], pat: 'streaks', glow: 0.1, leaf: '#3a7a6a', line: "Brain freeze in 3, 2, 1" }],
    ['Nebula', 'Neb', 'ula', { pal: ['#6a2a8a', '#e06aa8', '#40c8c0'], pat: 'marble', glow: 0.2, leaf: '#4a6a5a', line: "Mmm crunchy" }],
    ['Quasar', 'Qua', 'sar', { pal: ['#1a2a6a', '#3a6ae0', '#f0f8ff'], pat: 'rings', glow: 0.5, leaf: '#2a5a6a', line: "TOO HOOOOOT" }],
    ['Void', 'Vo', 'id', { pal: ['#0e0c16', '#2a1a3a', '#c8a0ff'], pat: 'stars', glow: 0.7, leaf: '#2a3a3a', line: 'Very dark yes?' }],
    ['Ion', 'I', 'on', { pal: ['#0a4a5a', '#1aa8b8', '#80fff8'], pat: 'veins', glow: 0.8, leaf: '#2a7a7a', line: "Do not lick. Ok you licked it" }],
    ['Aurora', 'Au', 'rora', { pal: ['#1a8a5a', '#8af0a0', '#d050c0'], pat: 'waves', glow: 0.35, leaf: '#3a8a5a', line: "Tastes like the northern lights, whatever that tastes like" }],
    ['Meteor', 'Me', 'teor', { pal: ['#7a3a1a', '#b8602a', '#3a1a0a'], pat: 'speckle', glow: 0, leaf: '#5a6a2a', line: "Fell from the sky, still good" }],
    ['Pulsar', 'Pul', 'sar', { pal: ['#d8e4ff', '#8aa8ff', '#ffffff'], pat: 'pulse', glow: 0.55, leaf: '#4a6a8a', line: "Well that's an issue" }],
    ['Eyeball', 'Eye', 'ball', { pal: ['#ece6dc', '#f4ece6', '#3a8a5a'], pat: 'eyes', glow: 0, leaf: '#6a5a4a', line: 'Crunchy on the outside and full of regrets on the inside' }], // weird seeds (user, 2026-12-23)
    ['Orbit', 'Or', 'bit', { pal: ['#1a7a7a', '#5ac8b8', '#f0e8c0'], pat: 'orbits', glow: 0.15, leaf: '#3a7a5a', line: "Maybe a planet undercover" }],
    ['Nova', 'No', 'va', { pal: ['#e83a6a', '#ffb050', '#fff0a0'], pat: 'blush', glow: 0.4, leaf: '#6a7a3a', line: "SUPERNOVA" }],
    ['Veined', 'Vei', 'ned', { pal: ['#e8a8a0', '#f4c8bc', '#8a1018'], pat: 'bloodveins', glow: 0, leaf: '#7a4a4a', line: "You are eating something that's in you" }],
    ['Ice', 'I', 'ce', { pal: ['#a8d8f0', '#f0faff', '#5aa0d0'], pat: 'frost', glow: 0.1, leaf: '#5a8a9a', line: "So that's how my teeth broke" }],
    ['Ember', 'Em', 'ber', { pal: ['#2a0e08', '#5a1a0a', '#ff7a1a'], pat: 'cracks', glow: 0.9, leaf: '#5a3a2a', line: "HOT POTATO!" }],
    ['Gravity', 'Gra', 'vity', { pal: ['#2a1a5a', '#5a3aa8', '#a890ff'], pat: 'spiral', glow: 0.3, leaf: '#3a4a6a', line: "Why is there a planet in my garden" }],
    ['Prism', 'Pri', 'sm', { pal: ['#e84a4a', '#4ae8a8', '#4a6ae8'], pat: 'rainbow', glow: 0.2, leaf: '#4a8a6a', line: "Taste the actual rainbow" }],
    ['Eclipse', 'Ec', 'lipse', { pal: ['#141210', '#e8b030', '#fff0c0'], pat: 'half', glow: 0.45, leaf: '#3a4a3a', line: "Well that's a wrap" }],
    ['Zenith', 'Ze', 'nith', { pal: ['#3a8ae0', '#e8f4ff', '#ffffff'], pat: 'bands', glow: 0.05, leaf: '#4a8a7a', line: "I need a ladder to eat this" }],
    // creepy living kinds and their Fruit book lines, both the user's (2026-12-23). x = what grows on the fruit itself
    ['Toothy', 'Too', 'thy', { pal: ['#d88a8a', '#f2c8bc', '#fff6e4'], pat: 'speckle', glow: 0, leaf: '#6a5a4a', x: 'teeth', line: 'Tastes like calcium. And yellow decay.' }],
    ['Tentacle', 'Ten', 'tacle', { pal: ['#6a2a7a', '#b070c0', '#f0c0e0'], pat: 'spots', glow: 0.1, leaf: '#4a3a5a', x: 'tentacles', line: "Well that's uh weird" }],
    ['Blinking', 'Blin', 'king', { pal: ['#6a9a5a', '#c8e0a0', '#d8a020'], pat: 'speckle', glow: 0, leaf: '#4a6a3a', x: 'blink', line: "I think it's alive" }],
    ['Furry', 'Fur', 'ry', { pal: ['#e8964a', '#fff0e0', '#ff9ab0'], pat: 'blush', glow: 0, leaf: '#5a7a3a', x: 'fur', line: 'Meow' }],
    ['Heartbeat', 'Heart', 'beat', { pal: ['#a81424', '#e04050', '#5a0610'], pat: 'bloodveins', glow: 0.12, leaf: '#6a2a2a', x: 'beat', line: 'Full of red liquid' }],
    ['Uranium', 'Ura', 'nium', { pal: ['#1e3a14', '#58d830', '#b8ff60'], pat: 'cracks', glow: 0.95, leaf: '#4a6a2a', line: 'The sky is very green now' }],
    // secret kinds (2026-12-25, giggle's idea "finding a secret seed"): not in the Seed Storage; found hidden on the islands or won from a quest
    ['Golden', 'Gol', 'den', { pal: ['#b07a10', '#ffd84a', '#fff4c0'], pat: 'bands', glow: 0.6, leaf: '#8a7a2a', secret: true }],
    ['Ghost', 'Gho', 'st', { pal: ['#c8d4ec', '#ffffff', '#8a9ac8'], pat: 'waves', glow: 0.55, leaf: '#8a9aa8', secret: true }],
    ['Crystal', 'Crys', 'tal', { pal: ['#3ab8d0', '#d8ffff', '#1a6ab0'], pat: 'frost', glow: 0.6, leaf: '#4a8a9a', secret: true }],
    ['Galaxy', 'Gala', 'xy', { pal: ['#120a2e', '#6a48d0', '#ffffff'], pat: 'stars', glow: 0.8, leaf: '#3a3a6a', secret: true }],
    ['Starheart', 'Star', 'heart', { pal: ['#e02a58', '#ffd0e0', '#ffe060'], pat: 'pulse', glow: 0.9, leaf: '#7a3a4a', secret: true }]
  ];
  const COUNT = F.length * K.length, BASE = F.length * K.filter(k => !k[3].secret).length; // 775 seeds, 650 of them in the Seed Storage (secret kinds come last)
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
    // shape: the main family gives the body; every other family in the mix passes on its own features
    // (lobes, star ridges, twist, segments, lumps, bend, crowns...), and each mix adds mutations of its own,
    // so two different recipes never come out looking the same
    const avg = (p, d) => { let t = 0; for (const [i, x] of W) t += (fam(i)[3][p] != null ? fam(i)[3][p] : d) * x; return t; };
    const fw = fams[0][1], famsIn = fams.filter(([, x]) => x >= fw * 0.2 - 1e-9).slice(0, 4);
    const feat = (p) => { let m = 0; for (const [fi, x] of famsIn) { const v = F[fi][3][p] || 0; m = Math.max(m, v * (0.65 + 0.35 * x / fw)); } return m; };
    const body = (p, d) => { const v = F1[p] != null ? F1[p] : d; return gen ? v + (avg(p, d) - v) * 0.45 : v; };
    const jit = (v, a) => gen ? v * (1 + (r() - 0.5) * a * (1 + gen * 0.4)) : v;
    const ridOf = () => { let best = 0, rid = 0; for (const [fi] of famsIn) { const d = F[fi][3]; const v = (d.groove || 0) + (d.star || 0); if (v > best && d.rid) { best = v; rid = d.rid; } } return rid; };
    const s = {
      h: jit(body('h', 1), 0.12), bulge: body('bulge', 0.5), pt: jit(body('pt', 1), 0.1), pb: jit(body('pb', 1), 0.1),
      dt: feat('dt'), db: feat('db'), nip: feat('nip'), neck: feat('neck'), groove: feat('groove'), star: feat('star'), square: feat('square'), twist: feat('twist'), seg: Math.round(feat('seg')), lump: feat('lump'), donut: F1.donut ? 1 : 0,
      bend: feat('bend'), flat: body('flat', 0), facets: F1.facets || 0,
      rid: ridOf() || F1.rid || 0, size: avg('size', 0.08) * (1 + 0.045 * (n - 1)) * (1 + 0.08 * Math.max(0, gen - 1)),
      cl: F1.cl || 1, skin: F1.skin, crown: F1.crown, plant: F1.plant, ground: F1.ground ? 1 : 0, stripe: feat('stripe')
    };
    // crowns: one on top (stem, leaves, crystals, dome...) plus things around it (rings, moons, spikes...) from every family in it
    const AROUND = ['ring', 'moons', 'spikes', 'tendrils', 'tail', 'corona'];
    const crowns = []; const addC = c => { if (!c || c === 'none' || crowns.includes(c)) return; if (!AROUND.includes(c) && crowns.some(x => !AROUND.includes(x))) return; if (crowns.length < 3) crowns.push(c); };
    addC(F1.crown); for (const [fi] of famsIn) addC(F[fi][3].crown);
    // skins: a strong second family can bring its skin (gem, jelly, rock...)
    if (gen && famsIn[1] && famsIn[1][1] >= fw * 0.5 && r() < 0.5) s.skin = F[famsIn[1][0]][3].skin;
    // mutations: every mix gets its own (more each time it is re-mixed), picked from the recipe, so the same recipe always gives the same fruit
    if (gen) {
      const MUT = [() => addC(AROUND[Math.floor(r() * AROUND.length)]), () => { s.twist += 0.6 + r() * 0.8; }, () => { s.lump += 0.14 + r() * 0.14; },
        () => { s.seg = s.seg || 3 + Math.floor(r() * 4); }, () => { s.groove += 0.22 + r() * 0.15; s.rid = s.rid || 3 + Math.floor(r() * 4); },
        () => { s.star += 0.35 + r() * 0.2; s.rid = s.rid || 5 + Math.floor(r() * 3); }, () => { s.square = Math.max(s.square, 0.55 + r() * 0.4); },
        () => { s.neck += 0.3 + r() * 0.25; }, () => { s.h *= r() < 0.5 ? 1.45 + r() * 0.4 : 0.62; }, () => { s.bend += 0.35 + r() * 0.4; },
        () => addC(['crystals', 'leafstem', 'crown', 'saucer'][Math.floor(r() * 4)]), () => { s.stripe = 1; }];
      const used = new Set(), nm = Math.min(4, gen + (n >= 4 ? 1 : 0));
      for (let k = 0; k < nm; k++) { let j = Math.floor(r() * MUT.length); while (used.has(j)) j = (j + 1) % MUT.length; used.add(j); MUT[j](); }
      if (s.donut) { s.seg = 0; s.square = 0; }
      if (s.cl > 1) { s.twist = Math.min(s.twist, 0.8); }
    }
    s.crowns = crowns; s.crown = crowns[0] || 'none';
    if (s.cl > 1 && gen && r() < 0.3) s.cl = Math.max(1, Math.round(s.cl * (0.6 + r() * 0.8)));
    // colours: the main space kind's colours, mixed with the next one's and with the fruit families' own colours
    let p0 = hex2(K1.pal[0]), p1 = hex2(K1.pal[1]), p2 = hex2(K1.pal[2]);
    const famCol = mixC(hex2(F1.col), hex2(fams[1] ? F[fams[1][0]][3].col : F1.col), 0.35);
    const own = K1.pat === 'eyes' || K1.pat === 'bloodveins' || K1.x ? 0.12 : 1; p0 = mixC(p0, famCol, 0.5 * own); p1 = mixC(p1, famCol, 0.3 * own);
    if (K2) { p1 = mixC(p1, hex2(K2.pal[1]), 0.55); p2 = mixC(p2, hex2(K2.pal[2]), 0.35); }
    if (K3) p0 = mixC(p0, hex2(K3.pal[0]), 0.25);
    if (gen) { const d = (r() - 0.5) * (24 + gen * 14); p0 = hueShift(p0, d); p1 = hueShift(p1, d * 0.6); }
    let glow = 0; for (const [i, x] of W) glow += kind(i)[3].glow * x; glow = Math.min(1, glow + Math.max(0, gen - 1) * 0.06);
    const leaf = mixC(hex2(K1.leaf), K2 ? hex2(K2.leaf) : hex2(K1.leaf), 0.4);
    const f = { key, n, gen, list: L, shape: s, pal: [p0, p1, p2], pat: K1.pat, kx: [K1.x, K2 && K2.x !== K1.x ? K2.x : null].filter(Boolean), line: K1.line || (K2 && K2.line) || '', pat2: K2 && K2.pat !== K1.pat ? K2.pat : null, glow, leaf, seed: hash('skin:' + key), name: nameOf(key, L, gen, fams, kinds, r), grow: growTime(n) };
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

  return { F, K, COUNT, BASE, MAX_MIX, baseName, parse, isKey, isBase, depth, children, combine, fruit, recipe, hash, rng, famOf: i => fam(i)[0], kindOf: i => kind(i)[0], growTime };
})();
