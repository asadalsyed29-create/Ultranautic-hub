// Thrustwalker collision. Every solid thing is a box turned round Y (an "OBB"), optionally with a shaped top
// (roof slopes). The robot is an upright cylinder standing on its feet. Moves are cut into small steps so
// nothing is skipped at speed, walls take away the part of your speed that goes into them, and low ledges
// (stairs) are stepped up without jumping.
const Col = (() => {
  const CELL = 4, grid = new Map(), all = [], movers = [];
  let ground = () => -1e9;
  const key = (i, j) => i * 73856093 ^ j * 19349663;
  function add(b) {
    // b: {x, y, z (centre), hx, hy, hz, ry, top(lx, lz) optional extra height above y+hy, cam (blocks the camera, default true)}
    b.ry = b.ry || 0; b.c = Math.cos(b.ry); b.s = Math.sin(b.ry); if (b.cam === undefined) b.cam = true; b.on = b.on !== false;
    b.rad = Math.hypot(b.hx, b.hz);
    if (b.move) { movers.push(b); all.push(b); return b; }
    const i0 = Math.floor((b.x - b.rad) / CELL), i1 = Math.floor((b.x + b.rad) / CELL), j0 = Math.floor((b.z - b.rad) / CELL), j1 = Math.floor((b.z + b.rad) / CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = key(i, j); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(b); }
    all.push(b); return b;
  }
  function clear() { grid.clear(); all.length = 0; movers.length = 0; }
  function setGround(f) { ground = f; }
  let stamp = 0;
  function near(x, z, r, out) {
    out.length = 0; stamp++;
    const i0 = Math.floor((x - r) / CELL), i1 = Math.floor((x + r) / CELL), j0 = Math.floor((z - r) / CELL), j1 = Math.floor((z + r) / CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const a = grid.get(key(i, j)); if (a) for (const b of a) if (b._s !== stamp && b.on) { b._s = stamp; out.push(b); } }
    for (const b of movers) if (b.on) out.push(b);
    return out;
  }
  // world -> box local (x, z)
  function toL(b, x, z) { const dx = x - b.x, dz = z - b.z; return [dx * b.c - dz * b.s, dx * b.s + dz * b.c]; }
  function toW(b, lx, lz) { return [b.x + lx * b.c + lz * b.s, b.z - lx * b.s + lz * b.c]; }
  function topAt(b, lx, lz) { return b.y + b.hy + (b.top ? b.top(Math.max(-b.hx, Math.min(b.hx, lx)), Math.max(-b.hz, Math.min(b.hz, lz))) : 0); }
  const bottom = b => b.y - b.hy;
  const tmp = [];
  // highest standable surface under (x, z) that is at or below y (with a little slack)
  function floorAt(x, z, y, r = 0) {
    let h = ground(x, z), hit = null; if (h > y + 0.05) h = -1e9;
    near(x, z, r + 0.1, tmp);
    for (const b of tmp) {
      const [lx, lz] = toL(b, x, z); if (Math.abs(lx) > b.hx + r || Math.abs(lz) > b.hz + r) continue;
      const t = topAt(b, lx, lz); if (t <= y + 0.05 && t > h) { h = t; hit = b; }
    }
    return { h, hit };
  }
  function solidAt(x, y, z) {
    near(x, z, 0.1, tmp);
    for (const b of tmp) { const [lx, lz] = toL(b, x, z); if (Math.abs(lx) < b.hx && Math.abs(lz) < b.hz && y > bottom(b) && y < topAt(b, lx, lz)) return b; }
    return y < ground(x, z) ? 'ground' : null;
  }
  // move the robot p {x, y, z, vx, vy, vz, R, H, onGround}; returns nothing, fills p.hits with {n:[nx,nz], b, speed}
  const STEP = 0.45;
  function move(p, dt) {
    p.hits = []; const wasG = p.onGround; p.onGround = false; p.floor = null; p.headHit = false;
    // riding a moving box: go with it
    if (wasG && p.ride && p.ride.move && p.ride.dx !== undefined) { p.x += p.ride.dx; p.y += p.ride.dy; p.z += p.ride.dz; }
    const dist = Math.hypot(p.vx * dt, p.vy * dt, p.vz * dt), n = Math.max(1, Math.ceil(dist / 0.12));
    const h = dt / n;
    let grounded = wasG;
    for (let k = 0; k < n; k++) {
      // ---- across ----
      p.x += p.vx * h; p.z += p.vz * h;
      for (let pass = 0; pass < 3; pass++) {
        let pushed = false;
        near(p.x, p.z, p.R + 0.2, tmp);
        for (const b of tmp) {
          const bot = bottom(b); if (p.y + p.H <= bot + 0.001) continue;
          const [lx, lz] = toL(b, p.x, p.z);
          const cx = Math.max(-b.hx, Math.min(b.hx, lx)), cz = Math.max(-b.hz, Math.min(b.hz, lz));
          let dx = lx - cx, dz = lz - cz, d2 = dx * dx + dz * dz;
          if (d2 >= p.R * p.R) continue;
          const top = topAt(b, cx, cz); if (p.y >= top - 0.001) continue;
          // a low step: walk up onto it
          if (top - p.y <= STEP && (grounded || p.vy <= 0) && !roofOver(p, top)) { if (d2 < p.R * p.R * 0.6 || lx === cx && lz === cz) { p.y = top; p.vy = Math.max(p.vy, 0); grounded = true; } continue; }
          let nx, nz, pen;
          if (d2 > 1e-9) { const d = Math.sqrt(d2); nx = dx / d; nz = dz / d; pen = p.R - d; }
          else { // centre inside the box: out along the nearest side
            const ex = b.hx - Math.abs(lx), ez = b.hz - Math.abs(lz);
            if (ex < ez) { nx = Math.sign(lx) || 1; nz = 0; pen = ex + p.R; } else { nx = 0; nz = Math.sign(lz) || 1; pen = ez + p.R; }
          }
          // local normal -> world
          const wx = nx * b.c + nz * b.s, wz = -nx * b.s + nz * b.c;
          p.x += wx * pen; p.z += wz * pen; pushed = true;
          const vn = p.vx * wx + p.vz * wz;
          if (vn < 0) { const bounce = p.bounce || 0; p.vx -= wx * vn * (1 + bounce); p.vz -= wz * vn * (1 + bounce); p.hits.push({ n: [wx, wz], b, speed: -vn }); }
          else p.hits.push({ n: [wx, wz], b, speed: 0 });
        }
        if (!pushed) break;
      }
      // ---- up and down ----
      const y0 = p.y; p.y += p.vy * h;
      if (p.vy > 0) { // head
        near(p.x, p.z, p.R, tmp);
        for (const b of tmp) { const [lx, lz] = toL(b, p.x, p.z); if (Math.abs(lx) > b.hx + p.R * 0.3 || Math.abs(lz) > b.hz + p.R * 0.3) continue; const bot = bottom(b); if (y0 + p.H <= bot + 0.01 && p.y + p.H > bot) { p.y = Math.max(bot - p.H, y0); p.vy = 0; p.headHit = true; } }
      }
      const f = floorAt(p.x, p.z, Math.max(y0, p.y) + 0.001, p.R * 0.55);
      if (p.vy <= 0 && p.y <= f.h + 0.001) { p.y = f.h; p.vy = 0; grounded = true; p.floor = f.hit; }
      else if (p.vy <= 0 && grounded && y0 - f.h < STEP && y0 - f.h > 0) { p.y = f.h; p.vy = 0; p.floor = f.hit; } // down stairs and slopes without leaving the ground
      else grounded = false;
      // the ground itself is never something you go under
      const gh = ground(p.x, p.z); if (p.y < gh) { p.y = gh; if (p.vy < 0) p.vy = 0; grounded = true; p.floor = null; }
    }
    p.onGround = grounded; p.ride = p.onGround ? p.floor : null;
  }
  // is there a ceiling right over a step that would not let you stand on it
  function roofOver(p, top) {
    for (const b of tmp) { const bot = bottom(b); if (bot > top + 0.01 && bot < top + p.H) { const [lx, lz] = toL(b, p.x, p.z); if (Math.abs(lx) < b.hx + p.R && Math.abs(lz) < b.hz + p.R) return true; } }
    return false;
  }
  // is there room for an upright robot (radius r, height H) standing at (x, y, z)
  function room(x, y, z, r, H) {
    near(x, z, r + 0.1, tmp);
    for (const b of tmp) { const [lx, lz] = toL(b, x, z); const cx = Math.max(-b.hx, Math.min(b.hx, lx)), cz = Math.max(-b.hz, Math.min(b.hz, lz)); if ((lx - cx) ** 2 + (lz - cz) ** 2 >= r * r) continue; if (y + H > bottom(b) + 0.01 && y < topAt(b, cx, cz) - 0.01) return false; }
    return true;
  }
  // camera: how far along a ray from (ox,oy,oz) in direction d (unit) until something solid, up to len
  function ray(o, d, len) {
    let best = len; const midx = o[0] + d[0] * len / 2, midz = o[2] + d[2] * len / 2;
    near(midx, midz, len / 2 + 1, tmp);
    for (const b of tmp) {
      if (!b.cam) continue;
      const [lx, lz] = toL(b, o[0], o[2]); const dlx = d[0] * b.c - d[2] * b.s, dlz = d[0] * b.s + d[2] * b.c;
      const top = b.y + b.hy + (b.top ? b.top(0, 0) * 0.6 : 0), bot = bottom(b);
      let t0 = 0, t1 = best;
      for (const [oo, dd, lo, hi] of [[lx, dlx, -b.hx, b.hx], [o[1], d[1], bot, top], [lz, dlz, -b.hz, b.hz]]) {
        if (Math.abs(dd) < 1e-9) { if (oo < lo || oo > hi) { t0 = 1; t1 = 0; break; } continue; }
        let a = (lo - oo) / dd, c = (hi - oo) / dd; if (a > c) [a, c] = [c, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) break;
      }
      if (t0 <= t1 && t0 < best) best = t0;
    }
    const g = ground(o[0] + d[0] * best, o[2] + d[2] * best); if (o[1] + d[1] * best < g + 0.3) { for (let t = 0; t < best; t += 0.25) if (o[1] + d[1] * t < ground(o[0] + d[0] * t, o[2] + d[2] * t) + 0.3) { best = t; break; } }
    return best;
  }
  // moving boxes: call before move() each frame with their new centres
  function moveTo(b, x, y, z) { b.dx = x - b.x; b.dy = y - b.y; b.dz = z - b.z; b.x = x; b.y = y; b.z = z; }
  return { add, clear, setGround, floorAt, solidAt, move, room, ray, moveTo, toL, toW, topAt, get all() { return all; }, STEP, ground: (x, z) => ground(x, z) };
})();
