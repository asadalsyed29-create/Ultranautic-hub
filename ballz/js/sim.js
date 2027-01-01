// Ballz simulation: balls bouncing inside a spinning container. World units: the container's size is 1.
// Everything the player can set lives in the setup object (see DEFAULTS in app.js).
'use strict';
const TAU = Math.PI * 2;
const MAX_BALLS = 4000;          // balls alive at once, inside and flying away (the phone's limit)
const SHAPES = { circle: 0, triangle: 3, square: 4, pentagon: 5, hexagon: 6, octagon: 8 };
const SHAPE_TURN = { triangle: -Math.PI / 2, square: Math.PI / 4, pentagon: -Math.PI / 2, hexagon: 0, octagon: Math.PI / 8 };
const wrap = a => { a %= TAU; return a < 0 ? a + TAU : a; };

// the container's outline, worked out in its own (unspun) frame
function shapeGeo(cfg, R) {
  const N = SHAPES[cfg.shape] || 0, off = SHAPE_TURN[cfg.shape] || 0;
  const apo = N ? R * Math.cos(Math.PI / N) : R;
  // distance from the middle to the wall along angle a, and the wall's outward normal there
  const ray = (a, RR = R) => {
    if (!N) return { d: RR, nx: Math.cos(a), ny: Math.sin(a) };
    const ap = N ? RR * Math.cos(Math.PI / N) : RR;
    const k = Math.floor(wrap(a - off) / (TAU / N)); const na = off + (k + 0.5) * TAU / N;
    return { d: ap / Math.cos(a - na), nx: Math.cos(na), ny: Math.sin(na) };
  };
  // gaps: angular openings, the first at the top; they turn with the container
  const gaps = [];
  const hasGap = cfg.mode === 'escape' || cfg.mode === 'both';
  if (hasGap) {
    const G = Math.max(1, cfg.gaps | 0), h = Math.min(cfg.gapSize, 340 / G) * Math.PI / 360;
    for (let i = 0; i < G; i++) gaps.push({ c: wrap(-Math.PI / 2 + i * TAU / G), h });
  }
  const inGap = (a, m = 0) => { for (const g of gaps) { let d = Math.abs(wrap(a - g.c + Math.PI) - Math.PI); if (d < g.h + m) return g; } return null; };
  // solid wall pieces as straight segments (polygons) between corner and gap angles
  const cuts = [];
  if (N) for (let k = 0; k < N; k++) cuts.push(wrap(off + k * TAU / N));
  else for (let k = 0; k < 160; k++) cuts.push(k * TAU / 160);
  for (const g of gaps) cuts.push(wrap(g.c - g.h), wrap(g.c + g.h));
  cuts.sort((a, b) => a - b);
  const segs = [], solids = [];
  for (let i = 0; i < cuts.length; i++) {
    const a1 = cuts[i], a2 = i + 1 < cuts.length ? cuts[i + 1] : cuts[0] + TAU;
    if (a2 - a1 < 1e-6) continue;
    const mid = (a1 + a2) / 2; if (inGap(mid)) continue;
    const r1 = ray(a1), r2 = ray(a2);
    const x1 = Math.cos(a1) * r1.d, y1 = Math.sin(a1) * r1.d, x2 = Math.cos(a2) * r2.d, y2 = Math.sin(a2) * r2.d;
    const rm = ray(mid);
    segs.push({ x1, y1, x2, y2, nx: rm.nx, ny: rm.ny, a1, a2 });
    solids.push([a1, a2]);
  }
  // lips: the wall ends beside each gap
  const lips = [];
  for (const g of gaps) for (const a of [g.c - g.h, g.c + g.h]) { const r = ray(a); lips.push({ x: Math.cos(a) * r.d, y: Math.sin(a) * r.d }); }
  // spikes stand on the solid wall, spread evenly, pointing inwards
  const spikes = [];
  if ((cfg.mode === 'spikes' || cfg.mode === 'both') && cfg.spikes > 0) {
    // merge the solid pieces into arcs so spikes spread evenly along the wall
    const arcs = []; let total = 0;
    const margin = hasGap ? 0.06 + cfg.spikeLen / 200 : 0;
    if (!hasGap) arcs.push([0, TAU]);
    else for (let i = 0; i < gaps.length; i++) {
      const g = gaps[i], nx = gaps[(i + 1) % gaps.length]; let s = g.c + g.h + margin, e = nx.c - nx.h - margin;
      while (e <= s) e += TAU; if (gaps.length === 1) e = g.c - g.h - margin + TAU;
      if (e - s > 0.02) arcs.push([s, e]);
    }
    for (const a of arcs) total += a[1] - a[0];
    const n = cfg.spikes | 0, L = cfg.spikeLen / 100 * R;
    for (let i = 0; i < n; i++) {
      let t = (i + 0.5) / n * total, a = 0;
      for (const ar of arcs) { const len = ar[1] - ar[0]; if (t <= len) { a = ar[0] + t; break; } t -= len; }
      if (!hasGap) a = -Math.PI / 2 + (i + 0.5) / n * TAU;
      const r = ray(a), bx = Math.cos(a) * r.d, by = Math.sin(a) * r.d;
      const ix = -r.nx, iy = -r.ny, tx = -iy, ty = ix, w = L * 0.42;
      spikes.push({ a, bx, by, px: bx + ix * L, py: by + iy * L, lx: bx - tx * w, ly: by - ty * w, rx: bx + tx * w, ry: by + ty * w });
    }
  }
  // pegs: round posts spread inside the container (sunflower pattern), turning with it
  const pegs = [], np = cfg.pegs | 0, pr = (cfg.pegSize || 3) / 100 * 0.6 * R;
  for (let i = 0; i < np; i++) { const rr = (np === 1 ? 0 : 0.62 * Math.sqrt((i + 0.5) / np)) * apo, a = i * 2.39996 - Math.PI / 2; pegs.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr, r: pr }); }
  return { N, off, R, apo, ray, gaps, inGap, segs, lips, spikes, solids, pegs };
}

class BallSim {
  constructor(cfg, opts = {}) { this.cfg = cfg; this.quiet = !!opts.quiet; this.reset(); }
  reset() {
    const c = this.cfg;
    this.balls = []; this.fx = []; this.events = [];
    this.t = 0; this.theta = 0; this.R = 1; this.baseR = 1; this.Rdot = 0; this.geo = shapeGeo(c, 1);
    this.w = (c.spin || 0) * (c.spinDir === 'left' ? -1 : 1); this.cx = 0; this.cy = 0; this.timer = 0;
    const md = Math.random() * TAU; this.cvx = Math.cos(md) * (c.move || 0) * 0.5; this.cvy = Math.sin(md) * (c.move || 0) * 0.5;
    this.stats = { escaped: 0, popped: 0, bounces: 0, spikeHits: 0, made: 0, most: 0, born: 0 };
    this.exploded = false; this.explodeT = 0; this.shards = []; this.full = false; this.over = null; this.serial = 0; this.noteIx = 0;
    this.round = { e: { tot: 0, done: 0 }, s: { tot: 0, done: 0 }, b: { tot: 0, done: 0 } };
    this.view = { hw: 2, hh: 2 };
    const n = Math.max(1, c.balls | 0);
    for (let i = 0; i < n; i++) {
      let x = 0, y = 0;
      if (c.startPos === 'random') { const a = Math.random() * TAU, rr = Math.sqrt(Math.random()) * 0.55; x = Math.cos(a) * rr; y = Math.sin(a) * rr; }
      else if (c.startPos === 'top') { x = (n === 1 ? 0 : (i / (n - 1) - 0.5) * 0.7); y = -0.55 + (Math.random() - 0.5) * 0.05; }
      else if (n > 1) { const a = Math.random() * TAU, rr = Math.sqrt(Math.random()) * 0.2; x = Math.cos(a) * rr; y = Math.sin(a) * rr; }
      let d = Math.random() * TAU;
      if (c.startDir === 'down') d = Math.PI / 2 + (Math.random() - 0.5) * 0.3; else if (c.startDir === 'up') d = -Math.PI / 2 + (Math.random() - 0.5) * 0.3; else if (c.startDir === 'side') d = (Math.random() < 0.5 ? 0 : Math.PI) + (Math.random() - 0.5) * 0.3;
      this.spawn(x, y, Math.cos(d) * c.speed, Math.sin(d) * c.speed, 0, null, true);
    }
  }
  get inside() { let k = 0; for (const b of this.balls) if (b.st !== 1) k++; return k; }
  ballRadius() { const c = this.cfg, base = c.size / 100 * 0.6; return c.sizeMode === 'mixed' ? base * (0.55 + Math.random() * 0.9) : base; }
  spawn(x, y, vx, vy, gen, parent, first) {
    if (this.balls.length >= MAX_BALLS) return null;
    if (!first && (this.full || this.exploded)) return null;
    const c = this.cfg; if (!first && c.maxGen > 0 && gen > c.maxGen) return null;
    let r = this.ballRadius(); if (parent && c.newSmaller) r = Math.max(0.006, parent.r * 0.82);
    x += this.cx; y += this.cy;
    const b = { x, y, vx, vy, r, st: 0, gen: gen || 0, id: this.serial++, hits: 0, f: { e: 0, s: 0, b: 0 }, lx: 0, ly: 0, tr: null, tn: 0, born: this.t };
    b.col = c.colors === 'one' ? -1 : c.colors === 'generation' ? b.gen : c.colors === 'random' ? (Math.random() * 1e3) | 0 : b.id;
    for (const k of this.activeAll()) this.round[k].tot++;
    this.balls.push(b); this.stats.made++;
    return b;
  }
  activeAll() { const d = this.cfg.dup, o = []; if (d.escapeAll) o.push('e'); if (d.spikeAll) o.push('s'); if (d.bounceAll) o.push('b'); return o; }
  // the ball finished the "all balls" goal of kind k for this round
  markDone(b, k) { if (!this.cfg.dup[{ e: 'escapeAll', s: 'spikeAll', b: 'bounceAll' }[k]]) return; if (b.f[k] === 0) { b.f[k] = 1; this.round[k].done++; } }
  // the ball can never reach the goal any more (it left, popped or got stuck)
  markGone(b, k) { if (!this.cfg.dup[{ e: 'escapeAll', s: 'spikeAll', b: 'bounceAll' }[k]]) return; if (b.f[k] === 0) { b.f[k] = 2; this.round[k].tot--; } }
  // new balls because of a rule; from = the ball that caused it (or null)
  makeNew(count, from, gen) {
    const c = this.cfg; let made = 0;
    for (let i = 0; i < count; i++) {
      let x = 0, y = 0;
      if (c.spawnAt === 'ball' && from && from.st !== 1) { x = from.x - this.cx; y = from.y - this.cy; }
      else if (c.spawnAt === 'random') { const a = Math.random() * TAU, rr = Math.sqrt(Math.random()) * 0.6 * this.R; x = Math.cos(a) * rr; y = Math.sin(a) * rr; }
      const d = Math.random() * TAU, sp = c.speed * (0.85 + Math.random() * 0.3);
      const b = this.spawn(x, y, Math.cos(d) * sp, Math.sin(d) * sp, gen, from);
      if (!b) break; made++;
    }
    if (made) { this.stats.born += made; this.ev('dup', from && from.st !== 1 ? from.x : this.cx, from && from.st !== 1 ? from.y : this.cy, made); }
    return made;
  }
  ev(t, x, y, v, b) { this.events.push({ t, x, y, v, b }); }
  removeBall(i) { const b = this.balls[i]; this.balls[i] = this.balls[this.balls.length - 1]; this.balls.pop(); return b; }
  checkRounds() {
    const c = this.cfg;
    for (const k of this.activeAll()) {
      const R = this.round[k];
      if (R.tot > 0 && R.done >= R.tot && R.done > 0) {
        const count = R.done * c.copies; let g = 0;
        for (const b of this.balls) if (b.st !== 1) g = Math.max(g, b.gen);
        // new round: every ball still in the container starts again
        const mine = [];
        R.tot = 0; R.done = 0;
        for (const b of this.balls) if (b.st === 0 || (b.st === 2 && k !== 'b' && k !== 'e')) { b.f[k] = 0; R.tot++; mine.push(b); } else b.f[k] = 2;
        // stuck balls can't bounce or escape again, so they sit out
        let made = 0;
        for (let i = 0; i < count; i++) { const from = mine.length ? mine[(Math.random() * mine.length) | 0] : null; made += this.makeNew(1, from, g + 1); if (this.full || this.exploded) break; }
        if (!made && !mine.length) R.tot = 0;
      }
    }
  }
  explode() {
    if (this.exploded) return;
    this.exploded = true; this.explodeT = this.t;
    const ct = Math.cos(this.theta), stt = Math.sin(this.theta);
    // the wall breaks into pieces that fly off
    const geo = this.geo, T = 0.05, F = this.cfg.explodeForce || 1;
    for (const s of geo.segs) {
      const steps = geo.N ? 3 : 1;
      for (let k = 0; k < steps; k++) {
        const t1 = k / steps, t2 = (k + 1) / steps;
        const ax = s.x1 + (s.x2 - s.x1) * t1, ay = s.y1 + (s.y2 - s.y1) * t1, bx = s.x1 + (s.x2 - s.x1) * t2, by = s.y1 + (s.y2 - s.y1) * t2;
        const mx = (ax + bx) / 2, my = (ay + by) / 2, wx = mx * ct - my * stt, wy = mx * stt + my * ct;
        const len = Math.hypot(wx, wy) || 1, sp = (1.6 + Math.random() * 2.4) * F;
        this.shards.push({ x: wx + this.cx, y: wy + this.cy, vx: wx / len * sp + (Math.random() - 0.5), vy: wy / len * sp - Math.random() * 1.2, a: this.theta, va: (Math.random() - 0.5) * 14,
          p: [[ax - mx, ay - my], [bx - mx, by - my], [bx - mx + s.nx * T, by - my + s.ny * T], [ax - mx + s.nx * T, ay - my + s.ny * T]], life: 3.5 });
      }
    }
    for (const sp of geo.spikes) {
      const mx = (sp.lx + sp.rx + sp.px) / 3, my = (sp.ly + sp.ry + sp.py) / 3, wx = mx * ct - my * stt, wy = mx * stt + my * ct;
      const len = Math.hypot(wx, wy) || 1, v = (1.5 + Math.random() * 2) * F;
      this.shards.push({ spike: 1, x: wx + this.cx, y: wy + this.cy, vx: wx / len * v, vy: wy / len * v - 0.8, a: this.theta, va: (Math.random() - 0.5) * 10, p: [[sp.px - mx, sp.py - my], [sp.lx - mx, sp.ly - my], [sp.rx - mx, sp.ry - my]], life: 3.5 });
    }
    for (const b of this.balls) if (b.st !== 1) {
      const dx = b.x - this.cx, dy = b.y - this.cy, len = Math.hypot(dx, dy) || 1, kick = (1.2 + Math.random() * 1.8) * F;
      b.vx += dx / len * kick; b.vy += dy / len * kick - 0.6; b.st = 1;
    }
    this.ev('explode', this.cx, this.cy, this.stats.most);
  }
  // one small step of the physics
  step(dt) {
    const c = this.cfg; this.t += dt;
    // spin (can speed up over time)
    if (c.spinUp && !this.exploded) this.w *= 1 + c.spinUp / 100 / 10 * dt;
    if (Math.abs(this.w) > 12) this.w = Math.sign(this.w) * 12;
    const w = this.w;
    this.theta += w * dt;
    // shrinking and pulsing container
    if ((c.shrink > 0 || c.pulse > 0) && !this.exploded) {
      const R0 = this.R; if (c.shrink > 0) this.baseR = Math.max(0.3, this.baseR * (1 - c.shrink / 100 * dt));
      this.R = this.baseR * (1 + (c.pulse || 0) / 100 * Math.sin(this.t * 2.2)); this.Rdot = (this.R - R0) / dt;
      if (Math.abs(this.R - this.geo.R) > 0.002) this.geo = shapeGeo(c, this.R);
    } else this.Rdot = 0;
    // a container that drifts around the screen
    if (c.move > 0 && !this.exploded) {
      this.cx += this.cvx * dt; this.cy += this.cvy * dt; const mx = Math.max(0, this.view.hw - this.R - 0.06), my = Math.max(0, this.view.hh - this.R - 0.06);
      if (Math.abs(this.cx) > mx) { this.cx = Math.sign(this.cx) * mx; this.cvx = -this.cvx; } if (Math.abs(this.cy) > my) { this.cy = Math.sign(this.cy) * my; this.cvy = -this.cvy; }
    }
    // new balls every few seconds
    if (c.dup.timer && !this.exploded) { this.timer += dt; if (this.timer >= c.timerSec) { this.timer = 0; let g = 0; for (const b of this.balls) if (b.st !== 1) g = Math.max(g, b.gen); this.makeNew(c.copies, null, g + 1); } }
    const geo = this.geo, R = this.R, ct = Math.cos(this.theta), st = Math.sin(this.theta);
    const gs = c.gravity ? c.gravityStr : 0, wind = c.wind || 0, e = c.bounce, CX = this.cx, CY = this.cy, drag = 1 - (c.drag / 100) * dt, vmax = c.maxSpeed;
    const hw = this.view.hw + 0.3, hh = this.view.hh + 0.3;
    const B = this.balls;
    for (let i = B.length - 1; i >= 0; i--) {
      const b = B[i];
      if (b.st === 2) { b.x = CX + b.lx * ct - b.ly * st; b.y = CY + b.lx * st + b.ly * ct; b.vx = b.vy = 0; continue; }
      // gravity
      if (gs) {
        if (c.gravityDir === 'center' && b.st === 0) { const dx = b.x - CX, dy = b.y - CY, d = Math.hypot(dx, dy) + 0.05; b.vx -= dx / d * gs * dt; b.vy -= dy / d * gs * dt; }
        else if (c.gravityDir === 'up') b.vy -= gs * dt;
        else if (c.gravityDir !== 'center') b.vy += gs * dt;
        else if (b.st === 1) b.vy += gs * dt * 0.5;
      }
      if (wind) b.vx += wind * dt;
      if (drag < 1) { b.vx *= drag; b.vy *= drag; }
      // balls that have lived long enough pop
      if (c.life > 0 && b.st === 0 && this.t - b.born > c.life) { this.stats.popped++; this.ev('pop', b.x, b.y, b.col); this.markGone(b, 'e'); this.markGone(b, 's'); this.markGone(b, 'b'); this.removeBall(i); if (c.dup.popOne) this.makeNew(c.copies, null, b.gen + 1); continue; }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.st === 1) {
        if (Math.abs(b.x) > hw + b.r || b.y > hh + b.r || b.y < -hh - 3) { this.removeBall(i); }
        continue;
      }
      if (this.exploded) continue;
      // into the container's frame
      const ox = b.x - CX, oy = b.y - CY, qx = ox * ct + oy * st, qy = -ox * st + oy * ct, r = b.r;
      let hit = false, esc = false;
      if (!geo.N) {
        const d2 = qx * qx + qy * qy, lim = R - r;
        if (d2 > lim * lim) {
          const d = Math.sqrt(d2), a = wrap(Math.atan2(qy, qx)), g = geo.inGap(a);
          if (!g) hit = this.wall(b, qx / d, qy / d, d - lim, ct, st, e);
          else {
            for (const L of geo.lips) { const lx = L.x * R / geo.R, ly = L.y * R / geo.R, dx = lx - qx, dy = ly - qy, dd = Math.hypot(dx, dy); if (dd < r && dd > 1e-6) hit = this.wall(b, dx / dd, dy / dd, r - dd, ct, st, e) || hit; }
            if (d > R + r * 0.6) esc = true;
          }
        }
      } else {
        // is the ball near the wall at all? (cheap test first)
        const ray = geo.ray(Math.atan2(qy, qx));
        const out = qx * ray.nx + qy * ray.ny - geo.apo;
        if (out > -r - 0.001) {
          for (const s of geo.segs) {
            const ex = s.x2 - s.x1, ey = s.y2 - s.y1, L2 = ex * ex + ey * ey;
            let t = ((qx - s.x1) * ex + (qy - s.y1) * ey) / L2; const end = t <= 0 || t >= 1; t = t < 0 ? 0 : t > 1 ? 1 : t;
            const px = s.x1 + ex * t, py = s.y1 + ey * t, dx = px - qx, dy = py - qy, dd = Math.hypot(dx, dy);
            if (dd >= r) continue;
            const beyond = (qx - px) * s.nx + (qy - py) * s.ny;
            if (beyond > 0 && !end) { hit = this.wall(b, s.nx, s.ny, beyond + r, ct, st, e) || hit; }
            else if (dd > 1e-6) hit = this.wall(b, dx / dd, dy / dd, r - dd, ct, st, e) || hit;
          }
          if (geo.gaps.length && out > r * 0.6 && geo.inGap(wrap(Math.atan2(qy, qx)), 0.05)) esc = true;
        }
      }
      if (esc) {
        b.st = 1; this.stats.escaped++; this.ev('escape', b.x, b.y, 1);
        this.markDone(b, 'e'); this.markGone(b, 's'); this.markGone(b, 'b');
        if (c.dup.escapeOne) this.makeNew(c.copies, null, b.gen + 1);
        if (c.reverseOnEscape) this.w = -this.w;
        continue;
      }
      // pegs
      if (geo.pegs.length) {
        const px0 = b.x - CX, py0 = b.y - CY, qx3 = px0 * ct + py0 * st, qy3 = -px0 * st + py0 * ct;
        for (const pg of geo.pegs) { const dx = pg.x - qx3, dy = pg.y - qy3, dd = Math.hypot(dx, dy); if (dd < r + pg.r && dd > 1e-6) { if (this.wall(b, dx / dd, dy / dd, r + pg.r - dd, ct, st, e, false, true)) this.ev('peg', b.x, b.y, Math.hypot(b.vx, b.vy)); } }
      }
      // spikes
      if (geo.spikes.length) {
        const sx0 = b.x - CX, sy0 = b.y - CY, qx2 = sx0 * ct + sy0 * st, qy2 = -sx0 * st + sy0 * ct;
        for (const sp of geo.spikes) {
          const mx = (sp.lx + sp.rx) * 0.5, my = (sp.ly + sp.ry) * 0.5;
          if ((qx2 - mx) ** 2 + (qy2 - my) ** 2 > (c.spikeLen / 100 * R + r) ** 2 * 1.2) continue;
          let best = 1e9, nx = 0, ny = 0;
          for (const [ax, ay, bx2, by2] of [[sp.lx, sp.ly, sp.px, sp.py], [sp.px, sp.py, sp.rx, sp.ry]]) {
            const ex = bx2 - ax, ey = by2 - ay; let t = ((qx2 - ax) * ex + (qy2 - ay) * ey) / (ex * ex + ey * ey); t = t < 0 ? 0 : t > 1 ? 1 : t;
            const dx = ax + ex * t - qx2, dy = ay + ey * t - qy2, dd = Math.hypot(dx, dy);
            if (dd < best) { best = dd; nx = dx / (dd || 1); ny = dy / (dd || 1); }
          }
          if (best < r) {
            this.stats.spikeHits++;
            const wx = b.x, wy = b.y;
            this.markDone(b, 's');
            if (c.spikeAction === 'pop') {
              this.stats.popped++; this.ev('pop', wx, wy, b.col); this.markGone(b, 'e'); this.markGone(b, 'b');
              this.removeBall(i);
              if (c.dup.spikeOne) this.makeNew(c.copies, null, b.gen + 1);
              if (c.dup.popOne) this.makeNew(c.copies, null, b.gen + 1);
              b.dead = 1; break;
            }
            if (c.spikeAction === 'stick') {
              const k = r - best; b.lx = qx2 - nx * k; b.ly = qy2 - ny * k; b.st = 2; this.ev('stick', wx, wy, 1);
              this.markGone(b, 'e'); this.markGone(b, 'b');
              if (c.dup.spikeOne) this.makeNew(c.copies, b, b.gen + 1);
              break;
            }
            this.wall(b, nx, ny, r - best, ct, st, Math.max(e, 0.9), true); this.ev('spike', wx, wy, Math.hypot(b.vx, b.vy));
            if (c.dup.spikeOne) this.makeNew(c.copies, b, b.gen + 1);
            break;
          }
        }
        if (b.dead || b.st === 2) continue;
      }
      if (hit) {
        this.stats.bounces++; b.hits++;
        if (c.speedUp) { b.vx *= 1 + c.speedUp / 100; b.vy *= 1 + c.speedUp / 100; }
        if (c.grow) b.r = Math.max(0.005, Math.min(0.3 * this.R, b.r * (1 + c.grow / 100)));
        if (c.colorBounce) b.col++;
        this.markDone(b, 'b');
        if (c.dup.bounceOne) this.makeNew(c.copies, b, b.gen + 1);
        if (c.popAfter > 0 && b.hits >= c.popAfter) {
          this.stats.popped++; this.ev('pop', b.x, b.y, b.col); this.markGone(b, 'e'); this.markGone(b, 's');
          this.removeBall(i);
          if (c.dup.popOne) this.makeNew(c.copies, null, b.gen + 1);
          continue;
        }
      }
      const sp = b.vx * b.vx + b.vy * b.vy; if (sp > vmax * vmax) { const k = vmax / Math.sqrt(sp); b.vx *= k; b.vy *= k; }
    }
    if ((c.ballHits || c.dup.touch) && !this.exploded) this.ballBalls(e);
    this.checkRounds();
    // the container's limit
    const inside = this.inside; this.stats.most = Math.max(this.stats.most, inside);
    if (!this.exploded && inside >= c.limit) {
      if (c.atLimit === 'explode') this.explode();
      else if (c.atLimit === 'stop') this.full = true;
    }
    for (const s of this.shards) { s.vy += (gs || 1.2) * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.a += s.va * dt; s.life -= dt; }
    if (this.shards.length && this.shards[0].life < 0) this.shards = this.shards.filter(s => s.life > 0);
    if (!this.over && c.timeLimit > 0 && this.t >= c.timeLimit) this.over = 'time';
    if (!this.over) {
      if (this.exploded && this.t - this.explodeT > 2.6) this.over = 'explode';
      else if (!this.exploded && this.balls.length === 0) this.over = 'empty';
    }
  }
  // bounce off a wall: n = unit normal from the ball toward the wall (container frame), pen = overlap
  wall(b, nx, ny, pen, ct, st, e, spike, peg) {
    const wx = nx * ct - ny * st, wy = nx * st + ny * ct;
    b.x -= wx * pen; b.y -= wy * pen;
    // the wall's own speed where it touches (spinning, shrinking)
    const cx = b.x + wx * b.r - this.cx, cy = b.y + wy * b.r - this.cy, w = this.w, k = this.Rdot / (this.R || 1);
    const vwx = -w * cy + cx * k + (this.cfg.move ? this.cvx : 0), vwy = w * cx + cy * k + (this.cfg.move ? this.cvy : 0);
    let rx = b.vx - vwx, ry = b.vy - vwy; const vn = rx * wx + ry * wy;
    if (vn <= 0) return false;
    rx -= (1 + e) * vn * wx; ry -= (1 + e) * vn * wy;
    b.vx = rx + vwx; b.vy = ry + vwy;
    if (vn < 0.12) return false;           // resting on the wall, not a real bounce
    if (!spike && !peg) this.ev('bounce', b.x, b.y, vn, b);
    return true;
  }
  ballBalls(e) {
    const B = this.balls; if (B.length < 2 || B.length > 1800) return;
    let maxr = 0; for (const b of B) if (b.st === 0 && b.r > maxr) maxr = b.r;
    const cs = maxr * 2 + 1e-4, grid = new Map();
    for (let i = 0; i < B.length; i++) { const b = B[i]; if (b.st === 1) continue; const k = ((b.x / cs + 512) | 0) * 4096 + ((b.y / cs + 512) | 0); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(i); }
    const ee = Math.min(1, e); let touches = 0;
    for (let i = 0; i < B.length; i++) {
      const a = B[i]; if (a.st === 1) continue;
      const gx = (a.x / cs + 512) | 0, gy = (a.y / cs + 512) | 0;
      for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
        const cell = grid.get((gx + ox) * 4096 + gy + oy); if (!cell) continue;
        for (const j of cell) {
          if (j <= i) continue; const b = B[j];
          const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r, d2 = dx * dx + dy * dy;
          if (d2 >= rr * rr || d2 < 1e-12) continue;
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, ma = a.st === 2 ? 1e9 : a.r * a.r, mb = b.st === 2 ? 1e9 : b.r * b.r, tot = ma + mb, ov = rr - d;
          if (a.st !== 2) { a.x -= nx * ov * mb / tot; a.y -= ny * ov * mb / tot; }
          if (b.st !== 2) { b.x += nx * ov * ma / tot; b.y += ny * ov * ma / tot; }
          const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (vn >= 0) continue;
          const j2 = -(1 + ee) * vn / (1 / ma + 1 / mb);
          if (a.st !== 2) { a.vx -= j2 / ma * nx; a.vy -= j2 / ma * ny; }
          if (b.st !== 2) { b.vx += j2 / mb * nx; b.vy += j2 / mb * ny; }
          if (-vn > 0.35) this.ev('clack', (a.x + b.x) / 2, (a.y + b.y) / 2, -vn);
          if (this.cfg.dup.touch && -vn > 0.2 && touches < 20) { touches++; this.makeNew(this.cfg.copies, a, Math.max(a.gen, b.gen) + 1); }
        }
      }
    }
  }
  // drop a ball where the player tapped
  addAt(x, y) { const d = Math.random() * TAU, b = this.spawn(x - this.cx, y - this.cy, Math.cos(d) * this.cfg.speed, Math.sin(d) * this.cfg.speed, 0, null, false); if (b) this.ev('dup', x, y, 1); return b; }
}
