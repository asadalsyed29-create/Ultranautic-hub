// Real caves in Berekor, cut into the land itself, so you just roll in: no jump to another level.
//   ravine: a deep winding gash in the ground, open to the sky, with sheer rock walls, ledges, boulders, crystals in
//           the walls and a rope bridge across. It opens out at its low end; its high end is a box canyon.
//   cavern: a huge hollow under a rocky hill. A sloping passage leads down from an arched mouth into a cave about
//           35 m high with tall stone spires, stalactites, glowing crystals, a glowing pool and giant mushrooms.
// The land's height is changed where they are (Terrain.info calls CaveSites.carve), so the ground, the collisions,
// the trees and the map all follow on their own. Each cave's rock, spires and things are a structure mesh.
const CaveSites = window.CaveSites = {
  // which cave (if any) a region has: the same plan the structures use, worked out on the uncut land
  site(T, rx, rz) {
    const C = T._caveSites || (T._caveSites = new Map()), k = rx * 65537 + rz;
    if (C.has(k)) return C.get(k);
    C.set(k, null); // (while it's being worked out)
    T.noCarve = (T.noCarve || 0) + 1; let p = null;
    try { p = Structures.prototype.plan.call({ T, N: T.N }, rx, rz); } finally { T.noCarve--; }
    const s = p && p.type === 'cave' ? this.shape(T, p) : null; C.set(k, s); if (C.size > 4000) C.delete(C.keys().next().value);
    return s;
  },
  shape(T, p) {
    // never below the sea (the sea would flood it): too low for a cavern, it's a ravine; too low for that, no cut
    const room = p.y - SEA - 2; if (room < 7) return null;
    const kind = room < 22 || p.seed % 5 < 2 ? 'ravine' : 'cavern', c = Math.cos(p.rot), s = Math.sin(p.rot), r = k => T.N.hash(p.seed, k, 1301);
    return { kind, x: p.x, z: p.z, y: p.y, rot: p.rot, c, s, seed: p.seed, ph: r(1) * 6.28, ph2: r(2) * 6.28, D: Math.min(room, kind === 'ravine' ? 22 + r(3) * 6 : 21), R: 40 };
  },
  local(S, x, z) { const X = x - S.x, Z = z - S.z; return [S.c * X - S.s * Z, S.s * X + S.c * Z]; },
  // the ravine's middle line wanders from side to side; its width changes along it
  rMid(S, lz) { return Math.sin(lz / 23 + S.ph) * 9 + Math.sin(lz / 9 + S.ph2) * 1.5; },
  rWid(S, lz) { return 15 + Math.sin(lz / 31 + S.ph2) * 5; },
  rFloor(S, lz) { const k = smooth(-95, -62, lz) * smooth(75, 40, lz); return S.y - S.D * k + Math.sin(lz / 7 + S.ph) * 0.6; },
  cFloor(S, lx, lz) { return S.y - S.D + Math.sin(lx / 9 + S.ph) * Math.cos(lz / 11 + S.ph2) * 1.2; },
  // the cut: lower the land at (x, z) and say it's a cave (no trees, no tufts)
  carve(T, x, z, out) {
    if (T.theme || T.noCarve || typeof REG === 'undefined') return;
    const rx = Math.floor(x / REG), rz = Math.floor(z / REG);
    for (let i = rx - 1; i <= rx + 1; i++) for (let j = rz - 1; j <= rz + 1; j++) {
      const S = this.site(T, i, j); if (!S || Math.abs(x - S.x) > 110 || Math.abs(z - S.z) > 110) continue;
      const [lx, lz] = this.local(S, x, z); let f = null;
      if (S.kind === 'ravine') {
        if (lz < -100 || lz > 95) continue;
        const q = Math.abs(lx - this.rMid(S, lz)), w = this.rWid(S, lz) / 2; if (q > w + 6) continue;
        const fl = this.rFloor(S, lz), t = smooth(w, w + 6, q); f = fl + t * Math.max(0, out.h - fl);
      } else {
        const d = Math.hypot(lx, lz); let fl = null;
        if (d < S.R + 4) { const t = smooth(S.R - 6, S.R + 4, d); fl = this.cFloor(S, lx, lz) + t * Math.max(0, out.h - this.cFloor(S, lx, lz)); }
        if (lz > 20 && lz < S.R + 60 && Math.abs(lx) < 12) { // the way in: a sloping passage up to the land outside
          const ramp = S.y - S.D + (lz - 20) * 0.42, side = smooth(5, 11, Math.abs(lx));
          const g = ramp + side * Math.max(0, out.h - ramp); fl = fl === null ? g : Math.min(fl, g);
        }
        if (fl !== null) f = fl;
      }
      if (f !== null && f < out.h - 0.05) { if (out.h - f > 1.5 && out.b !== 0 && out.b !== 1) out.b = 6; out.h = f; out.cave = S; } // bare rock and earth down there
    }
  },
  // the cavern you're inside (for its dark light), with how deep in you are (0 outside .. 1 inside)
  inside(T, p) {
    if (!T || T.theme) return null;
    const rx = Math.floor(p[0] / REG), rz = Math.floor(p[2] / REG);
    for (let i = rx - 1; i <= rx + 1; i++) for (let j = rz - 1; j <= rz + 1; j++) {
      const S = T._caveSites && T._caveSites.get(i * 65537 + j); if (!S || S.kind !== 'cavern') continue;
      const [lx, lz] = this.local(S, p[0], p[2]), d = Math.hypot(lx, lz);
      if (d < S.R + 30 && p[1] < S.y + 14) return { S, k: smooth(S.R + 8, S.R - 10, d) * smooth(S.y + 14, S.y + 4, p[1]) };
    }
    return null;
  },
  // ---------- the cave's rock and things (a structure mesh, in the cave's own frame: +z = out of the mouth) ----------
  build(mb, p, s, item, L, rnd, T) {
    const [rx, rz] = p.key.split(',').map(Number), S = this.site(T, rx, rz); if (!S) { s.label = null; return true; } // too low for a cave here: nothing
    s.caveKind = S.kind; s.label = S.kind === 'ravine' ? 'Deep ravine' : 'Great cavern';
    const G = (lx, lz) => { const w = L(lx, 0, lz); return T.ground(w[0], w[2]) - p.y; }; // the (cut) ground here, in local height
    const C = h => hex(h), rock = (c, a, b) => rockC(shadeC(C(c), a + b));
    if (S.kind === 'ravine') this.ravine(mb, S, p, s, item, L, rnd, G, C, rock); else this.cavern(mb, S, p, s, item, L, rnd, G, C, rock);
    return true;
  },
  ravine(mb, S, p, s, item, L, rnd, G, C, rock) {
    // ledges and jutting strata along both walls, boulders on the floor, crystals in the rock, hanging roots, a rope bridge
    for (let lz = -88; lz <= 70; lz += 6) {
      const m = this.rMid(S, lz), w = this.rWid(S, lz) / 2, fl = this.rFloor(S, lz) - p.y;
      for (const side of [-1, 1]) {
        const top = G(m + side * (w + 7), lz); if (top - fl < 3) continue;
        for (let k = 0; k < 2; k++) { if (rnd(lz * 3 + k + (side > 0 ? 700 : 800)) < 0.45) continue; const y = fl + (top - fl) * (0.3 + k * 0.35) + (rnd(lz * 7 + k + (side > 0 ? 300 : 0)) - 0.5) * 2, t = smooth(w, w + 6, w + 2.2), wx = m + side * (w + 2.6);
          mb.ico(wx, y, lz + (rnd(lz + k + 50) - 0.5) * 3, [2.2 + rnd(lz + k + 60) * 1.2, 0.45 + rnd(lz + k + 70) * 0.35, 3.5 + rnd(lz + k + 80) * 2.5], 0, (a, b) => rock('#7b746c', 0.7, b * 0.22 + a * 0.06)); }
        if (rnd(lz + (side > 0 ? 5 : 9)) < 0.18) crystals(mb, m + side * (w - 0.4), fl + 1 + rnd(lz + 11) * 6, lz, 0.9 + rnd(lz + 12) * 0.6, rnd(lz + 13) < 0.5 ? '#8ff6ff' : '#c08fff');
        if (rnd(lz + (side > 0 ? 15 : 19)) < 0.25) for (let q = 0; q < 4; q++) mb.caps([m + side * (w + 0.2), top - 0.5, lz + q * 0.6], [m + side * (w - 0.3), top - 3 - rnd(lz + q + 20) * 4, lz + q * 0.6 + 0.3], 0.06, 0.03, 4, C('#5a4632'));
      }
      if (rnd(lz + 30) < 0.5) { const bx = m + (rnd(lz + 31) - 0.5) * w * 1.4; mb.ico(bx, fl + 0.6, lz + rnd(lz + 32) * 4, [1.2 + rnd(lz + 33) * 1.6, 0.9 + rnd(lz + 34) * 1.1, 1.2 + rnd(lz + 35) * 1.4], 1, (a, b) => rock('#837b72', 0.7, b * 0.25)); }
      if (rnd(lz + 36) < 0.3) item(rnd(lz + 37) < 0.4 ? 'gem' : 'crystal', m + (rnd(lz + 38) - 0.5) * w, fl + 0.7, lz);
    }
    // the rope bridge across the middle, at the level of the land
    const bz = -10, m = this.rMid(S, bz), w = this.rWid(S, bz) / 2 + 7, yl = G(m - w, bz), yr = G(m + w, bz), wood = C(BC.woodD), rope = C('#8a7a5a');
    const n = Math.ceil(w * 2 / 0.55), sag = 1.6, Y = t => yl + (yr - yl) * t - Math.sin(t * Math.PI) * sag;
    for (let k = 0; k <= n; k++) { const t = k / n, x = m - w + t * w * 2; mb.box(x - 0.22, Y(t) - 0.05, bz - 1.0, x + 0.22, Y(t) + 0.05, bz + 1.0, shadeC(wood, 0.9 + rnd(k + 400) * 0.2)); }
    for (const sz of [-1.05, 1.05]) { let prev = null; for (let k = 0; k <= 16; k++) { const t = k / 16, q = [m - w + t * w * 2, Y(t) + 1.0, bz + sz]; if (prev) mb.caps(prev, q, 0.04, 0.04, 4, rope, 0); prev = q;
      if (k % 2 === 0) mb.caps([q[0], Y(t), bz + sz], q, 0.025, 0.025, 3, rope, 0); } }
    for (const [x, y] of [[m - w, yl], [m + w, yr]]) for (const sz of [-1.1, 1.1]) mb.caps([x, y - 1, bz + sz], [x, y + 1.5, bz + sz], 0.12, 0.1, 6, wood);
    s.lights.push({ p: L(m, this.rFloor(S, 0) - p.y + 2, 0), r: 14, c: [0.5, 0.85, 1] });
  },
  cavern(mb, S, p, s, item, L, rnd, G, C, rock) {
    const R = S.R + 4, top = 15, base = -7, NA = 56, NB = 14;
    // the shell: a rocky hill outside, a rough cave roof inside. A gap at the mouth (+z) for the arch.
    const rr = (a, t) => { const n = Math.sin(a * 5 + S.ph) * 0.06 + Math.sin(a * 13 + S.ph2) * 0.03 + Math.sin(t * 9 + a * 3) * 0.04; return 1 + n; };
    const pt = (a, t, inner) => { const e = t * Math.PI / 2, k = rr(a, t), off = inner ? 1.8 : 0; const rad = (R - off) * Math.cos(e) * k, y = base + (top - base + (inner ? -1.8 : 0)) * Math.sin(e) * k; return [Math.sin(a) * rad, y, Math.cos(a) * rad]; };
    const gap = (a, t) => { const aa = Math.atan2(Math.sin(a), Math.cos(a)); return Math.abs(aa) < 0.2 && t < 0.42; };
    for (let i = 0; i < NA; i++) for (let j = 0; j < NB; j++) {
      const a0 = i / NA * 6.2832, a1 = (i + 1) / NA * 6.2832, t0 = j / NB, t1 = (j + 1) / NB; if (gap((a0 + a1) / 2, (t0 + t1) / 2)) continue;
      const h = rnd(i * 31 + j), mossy = t1 > 0.6 && h < 0.7;
      const oc = mossy ? rockC(shadeC(C('#5f8a4a'), 0.85 + h * 0.2)) : rock('#7d766e', 0.74, h * 0.2), ic = rock('#2a272e', 0.8, h * 0.3);
      mb.quad(pt(a0, t0), pt(a1, t0), pt(a1, t1), pt(a0, t1), oc);
      mb.quad(pt(a0, t0, 1), pt(a0, t1, 1), pt(a1, t1, 1), pt(a1, t0, 1), ic);
    }
    // the mouth: a rough rock arch round the gap, and the passage's walls down to the cave floor
    for (let k = 0; k <= 16; k++) { const a = -0.21 + k * 0.42 / 16, t = 0.42 + (rnd(k + 450) - 0.5) * 0.03; const q = pt(a, t); mb.ico(q[0], q[1] + (rnd(k + 460) - 0.5) * 0.8, q[2], [1.3 + rnd(k + 470) * 0.8, 0.9 + rnd(k + 480) * 0.6, 1.6], 0, (aa, b) => rock('#6f6862', 0.72, b * 0.2 + aa * 0.06)); }
    for (const sx of [-1, 1]) for (let k = 0; k < 6; k++) { const q = pt(sx * (0.21 + (rnd(k + 490) - 0.5) * 0.02), 0.04 + k * 0.065); mb.ico(q[0], q[1], q[2], [1.2 + rnd(k + 500 + sx) * 0.7, 1.4, 1.5], 0, (aa, b) => rock('#6f6862', 0.72, b * 0.2 + aa * 0.06)); }
    for (let lz = 18; lz < R + 40; lz += 3.5) for (const sx of [-1, 1]) { const g = G(sx * 8, lz), fl = G(0, lz); if (g - fl < 1.2) continue;
      mb.ico(sx * (6.2 + rnd(lz + (sx > 0 ? 7 : 3)) * 0.8), fl + (g - fl) * 0.5, lz, [1.4, Math.max(1, (g - fl) * 0.55), 2.2], 1, (aa, b) => rock('#6a645e', 0.72, b * 0.2)); }
    // tall stone spires rising from the floor, stalactites hanging from the roof
    for (let k = 0; k < 16; k++) {
      const a = rnd(k + 500) * 6.2832, d = 8 + rnd(k + 510) * (S.R - 14), x = Math.sin(a) * d, z = Math.cos(a) * d; if (z > 12 && Math.abs(x) < 9) continue;
      const fy = G(x, z), roof = base + (top - base) * Math.sqrt(Math.max(0, 1 - (d / R) ** 2)) - 1.8, hh = Math.min(roof - fy - 1, 8 + rnd(k + 520) * 24), r0 = 1.4 + rnd(k + 530) * 2.6;
      let y = fy - 0.5, r = r0; const segs = 7;
      for (let q = 0; q < segs; q++) { const f = (q + 1) / segs, r1 = r0 * (1 - f * 0.92) + 0.05, h = hh / segs; mb.cyl(x + Math.sin(q * 1.7 + k) * 0.25, y, z + Math.cos(q * 2.1 + k) * 0.25, r, r1, h, 9, rock('#8a8178', 0.7, q * 0.03 + rnd(k * 9 + q) * 0.1), false); y += h; r = r1; }
      if (hh > 18 && rnd(k + 540) < 0.5) { const ry = fy + hh * 0.4; mb.ico(x, ry, z, [r0 * 1.3, 1.2, r0 * 1.3], 1, (aa, b) => rock('#7a7269', 0.7, b * 0.2)); } // a ledge part way up
    }
    for (let k = 0; k < 46; k++) { const a = rnd(k + 600) * 6.2832, d = 4 + rnd(k + 610) * (S.R - 6), x = Math.sin(a) * d, z = Math.cos(a) * d; if (z > S.R * 0.45 && Math.abs(x) < 16) continue; const  roof = base + (top - base) * Math.sqrt(Math.max(0, 1 - (d / R) ** 2)) - 1.6, l = 1.5 + rnd(k + 620) * 5;
      mb.cyl(x, roof - l, z, 0.02, 0.35 + rnd(k + 630) * 0.5, l + 0.4, 6, rock('#5a5560', 0.75, rnd(k + 640) * 0.2), false, 0); }
    // glowing crystals, a glowing pool, giant mushrooms, and things to find
    for (let k = 0; k < 9; k++) { const a = rnd(k + 700) * 6.2832, d = 10 + rnd(k + 710) * (S.R - 16), x = Math.sin(a) * d, z = Math.cos(a) * d; if (z > 12 && Math.abs(x) < 9) continue;
      const col = k % 3 === 0 ? '#c08fff' : '#8ff6ff'; crystals(mb, x, G(x, z), z, 1.3 + rnd(k + 720) * 0.9, col); s.lights.push({ p: L(x, G(x, z) + 2, z), r: 15, c: k % 3 === 0 ? [0.75, 0.5, 1] : [0.4, 0.9, 1] }); }
    { const px = -12, pz = -14, y = G(px, pz) + 0.25; mb.cyl(px, y - 0.3, pz, 6.5, 6.5, 0.3, 24, glowC(C('#2fb0c8')), true); for (let k = 0; k < 14; k++) { const a = k / 14 * 6.2832; mb.ico(px + Math.cos(a) * 6.8, y, pz + Math.sin(a) * 6.8, [1, 0.5, 1], 1, (aa, b) => rock('#5e5862', 0.72, b * 0.2)); } s.lights.push({ p: L(px, y + 2, pz), r: 18, c: [0.3, 0.8, 1] }); }
    for (let k = 0; k < 5; k++) { const a = rnd(k + 800) * 6.2832, d = 12 + rnd(k + 810) * (S.R - 18), x = Math.sin(a) * d, z = Math.cos(a) * d; if (z > 12 && Math.abs(x) < 9) continue; giantShroom(mb, x, G(x, z), z, 0.5, 0.9 + rnd(k + 820) * 0.7); }
    for (let k = 0; k < 7; k++) { const a = rnd(k + 900) * 6.2832, d = 6 + rnd(k + 910) * (S.R - 12), x = Math.sin(a) * d, z = Math.cos(a) * d; item(k % 3 === 0 ? 'gem' : 'crystal', x, G(x, z) + 0.7, z); }
    s.lights.push({ p: L(0, base + 3, R * 0.6), r: 12, c: [1, 0.85, 0.6] });
  },
};
