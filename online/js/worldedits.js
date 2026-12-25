// Changes a mod makes to the Nautic Online world itself (made in the NauticX mod editor's Terrain tools):
// shaping the ground, painting the ground with materials, clearing trees and plants, and planting trees.
// They only touch Berekor (the main world) and only while a mod that has them is running (or in the mod editor).
// Everything is in Nautic Online units. A mod keeps them in S.worldEdits = { g, p, c, t }:
//   g: ground strokes [op, x, z, r, amount, height]   op 0 raise, 1 lower, 2 flatten (to height), 3 smooth (towards height)
//   p: paint strokes  [material, x, z, r]
//   c: clear strokes  [x, z, r]   (no trees, rocks, plants or grass there)
//   t: trees          [kind, x, z, size, turn]
window.WorldEdits = (() => {
  const W = { on: false, g: [], p: [], c: [], t: [], ver: 0 };
  const CS = 32, key = (i, j) => i + ',' + j;
  let gG = new Map(), gP = new Map(), gC = new Map(), gT = new Map();
  const index = (list, rOf, xOf, zOf) => {
    const m = new Map();
    list.forEach((s, n) => {
      const r = rOf(s), x = xOf(s), z = zOf(s);
      for (let i = Math.floor((x - r) / CS); i <= Math.floor((x + r) / CS); i++) for (let j = Math.floor((z - r) / CS); j <= Math.floor((z + r) / CS); j++) { const k = key(i, j); let a = m.get(k); if (!a) m.set(k, a = []); a.push(n); }
    });
    return m;
  };
  const at = (m, x, z) => m.get(key(Math.floor(x / CS), Math.floor(z / CS)));
  // soft edge: 1 in the middle, 0 at the rim
  const fall = (d, r) => { if (d >= r) return 0; const t = d / r; return 1 - t * t * (3 - 2 * t); };
  const num = v => (typeof v === 'number' && isFinite(v) ? v : 0);
  const clean = e => {
    const A = (a, n) => (Array.isArray(a) ? a.filter(s => Array.isArray(s) && s.length >= n).map(s => s.map(num)) : []);
    return { g: A(e && e.g, 6), p: A(e && e.p, 4), c: A(e && e.c, 3), t: A(e && e.t, 5) };
  };
  // put in a new set of changes (or none) and redraw the world where they are
  W.set = (e, game, quick) => {
    const old = { g: W.g, p: W.p, c: W.c, t: W.t };
    const n = clean(e);
    W.g = n.g; W.p = n.p; W.c = n.c; W.t = n.t; W.on = !!(W.g.length || W.p.length || W.c.length || W.t.length); W.ver++;
    gG = index(W.g, s => s[3], s => s[1], s => s[2]);
    gP = index(W.p, s => s[3], s => s[1], s => s[2]);
    gC = index(W.c, s => s[2], s => s[0], s => s[1]);
    gT = index(W.t, s => 3 * (s[3] || 1), s => s[1], s => s[2]);
    if (game) W.refresh(game, old, quick);
  };
  // how many changes are new compared with before (only those parts of the world get rebuilt)
  W.refresh = (game, old, quick) => {
    if (!game || !game.T || game.T.theme) return;
    const boxes = [];
    const add = (x, z, r) => boxes.push([x - r - 8, z - r - 8, x + r + 8, z + r + 8]);
    const diff = (a, b, f) => { const s = new Set(b.map(q => q.join(','))); a.forEach(q => { if (!s.has(q.join(','))) f(q); }); };
    for (const [a, b] of [[W.g, old.g], [old.g, W.g]]) diff(a, b, s => add(s[1], s[2], s[3]));
    for (const [a, b] of [[W.p, old.p], [old.p, W.p]]) diff(a, b, s => add(s[1], s[2], s[3]));
    for (const [a, b] of [[W.c, old.c], [old.c, W.c]]) diff(a, b, s => add(s[0], s[1], s[2]));
    for (const [a, b] of [[W.t, old.t], [old.t, W.t]]) diff(a, b, s => add(s[1], s[2], 4 * (s[3] || 1)));
    if (!boxes.length) { if (!quick && W.waitDetail && window.Detail && Detail.active) { W.waitDetail = false; Detail.dirty = true; } return; }
    game.T.cache.clear(); game.chunkJob = null; // a chunk half built from before the change is started again
    const G = game.gfx;
    for (const [k, ch] of [...game.chunks]) {
      const [cx, cz] = k.split(',').map(Number), x0 = cx * CHUNK, z0 = cz * CHUNK, x1 = x0 + CHUNK, z1 = z0 + CHUNK;
      if (!boxes.some(b => b[0] < x1 && b[2] > x0 && b[1] < z1 && b[3] > z0)) continue;
      G.free(ch.mesh); G.free(ch.deco); G.free(ch.decoLo); G.free(ch.decoT); G.free(ch.decoG); game.chunks.delete(k);
    }
    if (window.Detail && Detail.active) { if (quick) W.waitDetail = true; else { W.waitDetail = false; Detail.dirty = true; } } // the detailed world round you is made again (after a drag ends)
  };
  // ---------- the ground's height ----------
  W.apply = (T, x, z, o) => {
    if (!W.on || T.theme) return;
    const L = at(gG, x, z); if (!L) return;
    for (const n of L) {
      const s = W.g[n], f = fall(Math.hypot(x - s[1], z - s[2]), s[3]); if (!f) continue;
      const op = s[0], a = s[4];
      if (op === 0) o.h += a * f;
      else if (op === 1) o.h -= a * f;
      else o.h += (s[5] - o.h) * Math.min(1, a * f);
    }
    if (o.h > 2 && o.b === 0) o.b = 2;           // raised out of the sea: grass instead of sea floor
  };
  // ---------- painted ground ----------
  // material colours (one or two shades, mixed by a little noise so they don't look flat)
  W.MATS = [
    { n: 'Grass', c: ['#5cb04c', '#84c255'], grass: true },
    { n: 'Dark grass', c: ['#3f8f45', '#57983e'], grass: true },
    { n: 'Sand', c: ['#e8d49c', '#d8c088'] },
    { n: 'Dirt', c: ['#8a6440', '#76543a'] },
    { n: 'Mud', c: ['#5a4632', '#4a3a2a'] },
    { n: 'Stone', c: ['#8a8a92', '#9a9aa2'], seams: 3 },
    { n: 'Rock', c: ['#6e6a66', '#857f78'] },
    { n: 'Gravel', c: ['#a09a90', '#7c766e'], speck: true },
    { n: 'Snow', c: ['#eef3f9', '#dfe8f2'] },
    { n: 'Ice', c: ['#bfe0f2', '#d8eefa'] },
    { n: 'Salt', c: ['#f2eee6', '#e4dccc'] },
    { n: 'Red sand', c: ['#c4683c', '#d98a52'] },
    { n: 'Ash', c: ['#4a4440', '#5a524c'] },
    { n: 'Moss', c: ['#4f7a34', '#6a9440'], grass: true },
    { n: 'Brick', c: ['#a85434', '#b8643e'], seams: 2 },
    { n: 'Wood planks', c: ['#9a6e44', '#b08050'], planks: true },
    { n: 'Concrete', c: ['#b4b4b0', '#a8a8a4'] },
    { n: 'Asphalt', c: ['#3a3a3e', '#444448'], speck: true },
  ];
  const hexC = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255, 1];
  const MC = W.MATS.map(m => m.c.map(hexC));
  const hash = (i, j) => { let h = (i * 374761393 + j * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const matColor = (T, k, x, z) => {
    const m = W.MATS[k], c2 = MC[k], t = T.N ? T.N.v(x / 30, z / 30, 97) : 0.5;
    let c = c2[0].map((v, i) => v + (c2[1][i] - v) * t);
    if (m.seams) { const sx = Math.abs(((x / m.seams) % 1 + 1) % 1 - 0.5), sz = Math.abs(((z / (m.seams * (m.n === 'Brick' ? 0.5 : 1))) % 1 + 1) % 1 - 0.5); if (Math.max(sx, sz) > 0.45) c = c.map((v, i) => (i < 3 ? v * 0.78 : v)); }
    if (m.planks) { const px = Math.abs(((z / 0.8) % 1 + 1) % 1 - 0.5); if (px > 0.46) c = c.map((v, i) => (i < 3 ? v * 0.72 : v)); else c = c.map((v, i) => (i < 3 ? v * (0.94 + hash(Math.floor(z / 0.8), Math.floor(x / 3)) * 0.1) : v)); }
    if (m.speck) { const s = hash(Math.floor(x * 2), Math.floor(z * 2)); c = c.map((v, i) => (i < 3 ? v * (0.88 + s * 0.24) : v)); }
    return c;
  };
  // the strongest paint at a spot: [material, how much 0..1] or null
  W.paintAt = (x, z) => {
    if (!W.on) return null;
    const L = at(gP, x, z); if (!L) return null;
    let best = null;
    for (const n of L) { const s = W.p[n], f = fall(Math.hypot(x - s[1], z - s[2]), s[3] * 1.15); if (f > 0) best = [s[0] | 0, Math.min(1, f * 1.6)]; } // later strokes paint over earlier ones
    return best && W.MATS[best[0]] ? best : null;
  };
  W.color = (T, x, z, c) => {
    if (!W.on || T.theme) return c;
    const p = W.paintAt(x, z); if (!p) return c;
    const m = matColor(T, p[0], x, z);
    return c.map((v, i) => (i < 3 ? v + (m[i] - v) * p[1] : v));
  };
  // ---------- trees and plants ----------
  // nothing grows here: cleared, or painted with something that isn't grass
  W.bare = (T, x, z) => {
    if (!W.on || T.theme) return false;
    const L = at(gC, x, z);
    if (L) for (const n of L) { const s = W.c[n]; if (Math.hypot(x - s[0], z - s[1]) < s[2]) return true; }
    const p = W.paintAt(x, z); return !!(p && p[1] > 0.5 && !W.MATS[p[0]].grass);
  };
  W.TREES = ['Round tree', 'Pine', 'Snowy pine', 'Birch', 'Blossom', 'Willow', 'Palm', 'Dead tree', 'Bush', 'Rock', 'Cactus', 'Fruit tree'];
  // the trees a mod planted in one chunk, drawn into the chunk's decorations (and solid)
  W.plant = (T, mb, col, cx, cz) => {
    if (!W.on || T.theme || !W.t.length) return;
    const x0 = cx * CHUNK, z0 = cz * CHUNK, seen = new Set();
    for (let i = Math.floor(x0 / CS); i <= Math.floor((x0 + CHUNK - 0.001) / CS); i++) for (let j = Math.floor(z0 / CS); j <= Math.floor((z0 + CHUNK - 0.001) / CS); j++) {
      const L = gT.get(key(i, j)); if (!L) continue;
      for (const n of L) {
        if (seen.has(n)) continue; seen.add(n);
        const t = W.t[n], k = t[0] | 0, x = t[1], z = t[2], s = Math.max(0.3, Math.min(4, t[3] || 1)), rot = t[4] || 0;
        if (x < x0 || x >= x0 + CHUNK || z < z0 || z >= z0 + CHUNK) continue;
        const y = T.ground(x, z), r2 = hash(Math.round(x * 7), Math.round(z * 7));
        try {
          if (k === 0) roundTree(mb, x, y, z, s, '#4fae4a', r2 * 0.8);
          else if (k === 1) pine(mb, x, y, z, s, false, r2);
          else if (k === 2) pine(mb, x, y, z, s, true, r2);
          else if (k === 3) birch(mb, x, y, z, s, r2);
          else if (k === 4) blossom(mb, x, y, z, s, r2);
          else if (k === 5) willow(mb, x, y, z, s, r2);
          else if (k === 6) palm(mb, x, y, z, s, rot);
          else if (k === 7) deadTree(mb, x, y, z, s, rot);
          else if (k === 8) bush(mb, x, y, z, s, '#3f8f45', r2);
          else if (k === 9) rock(mb, x, y, z, s, '#8a857c', r2);
          else if (k === 10) cactus(mb, x, y, z, s, rot, r2);
          else if (k === 11) roundTree(mb, x, y, z, s, '#4fae4a', 0.9);
        } catch (e) { continue; }
        if (k === 8) continue; // bushes are soft
        col.push({ x, z, y0: y - 1, y1: y + (k === 9 ? 1.4 : 6) * s, r: (k === 9 ? 1.1 : 0.4) * s });
      }
    }
  };
  // everything as one list again (what the mod editor saves)
  W.get = () => ({ g: W.g.slice(), p: W.p.slice(), c: W.c.slice(), t: W.t.slice() });
  return W;
})();
