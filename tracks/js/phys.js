// Collision for the rolling ball: the ground (a height function) plus boxes that can be turned around
// the up axis (walls, floors, steps, furniture). Boxes live in a grid so each step only checks nearby ones.
const Phys = (() => {
  const CELL = 8, grid = new Map(), all = new Set();
  // two places share these coordinates: the plaza (-1) and the start pad of a track space ('pad'); only the one you are in collides
  let SP = -1; const setSpace = s => { SP = s; };
  const key = (i, j) => i * 73856093 ^ j * 19349663;
  // box: { x,y,z centre, hx,hy,hz half sizes, r rotation (radians about y), tag }
  function cellsOf(b) {
    const ext = Math.abs(b.hx * Math.cos(b.r)) + Math.abs(b.hz * Math.sin(b.r)), ezt = Math.abs(b.hx * Math.sin(b.r)) + Math.abs(b.hz * Math.cos(b.r));
    const out = [];
    for (let i = Math.floor((b.x - ext) / CELL); i <= Math.floor((b.x + ext) / CELL); i++)
      for (let j = Math.floor((b.z - ezt) / CELL); j <= Math.floor((b.z + ezt) / CELL); j++) out.push(key(i, j));
    return out;
  }
  function add(b) {
    if (b.sp === undefined) b.sp = -1; b.c = Math.cos(b.r || 0); b.s = Math.sin(b.r || 0); b.r = b.r || 0; b.cells = cellsOf(b);
    for (const k of b.cells) { let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(b); }
    all.add(b); return b;
  }
  function remove(b) {
    if (!all.has(b)) return; all.delete(b);
    for (const k of b.cells) { const a = grid.get(k); if (a) { const i = a.indexOf(b); if (i >= 0) a.splice(i, 1); } }
  }
  function near(x, z, rad) {
    const out = new Set();
    for (let i = Math.floor((x - rad) / CELL); i <= Math.floor((x + rad) / CELL); i++)
      for (let j = Math.floor((z - rad) / CELL); j <= Math.floor((z + rad) / CELL); j++) { const a = grid.get(key(i, j)); if (a) for (const b of a) if (b.sp === SP) out.add(b); }
    return out;
  }
  // to box space and back (rotation about y by b.r: world = R * local)
  const toLocal = (b, x, z) => { const dx = x - b.x, dz = z - b.z; return [dx * b.c - dz * b.s, dx * b.s + dz * b.c]; };
  const toWorld = (b, lx, lz) => [b.x + lx * b.c + lz * b.s, b.z - lx * b.s + lz * b.c];

  let ground = () => 0;
  function setGround(fn) { ground = fn; }

  // push a sphere out of everything. p: THREE.Vector3-like (x,y,z), v: velocity. returns { grounded, ny }
  function collide(p, v, rad) {
    let grounded = false, bestNy = 0;
    for (let pass = 0; pass < 2; pass++) {
      for (const b of near(p.x, p.z, rad + 2)) {
        const [lx, lz] = toLocal(b, p.x, p.z), ly = p.y - b.y;
        const cx = Math.max(-b.hx, Math.min(b.hx, lx)), cy = Math.max(-b.hy, Math.min(b.hy, ly)), cz = Math.max(-b.hz, Math.min(b.hz, lz));
        let dx = lx - cx, dy = ly - cy, dz = lz - cz, d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > rad * rad) continue;
        let nx, ny, nz, pen;
        if (d2 > 1e-8) { const d = Math.sqrt(d2); nx = dx / d; ny = dy / d; nz = dz / d; pen = rad - d; }
        else { // centre inside the box: leave by the nearest face
          const fx = b.hx - Math.abs(lx), fy = b.hy - Math.abs(ly), fz = b.hz - Math.abs(lz);
          if (fy <= fx && fy <= fz) { nx = 0; ny = Math.sign(ly) || 1; nz = 0; pen = fy + rad; }
          else if (fx <= fz) { nx = Math.sign(lx) || 1; ny = 0; nz = 0; pen = fx + rad; }
          else { nx = 0; ny = 0; nz = Math.sign(lz) || 1; pen = fz + rad; }
        }
        // a low ledge (a step) lifts you up onto it instead of stopping you
        const top = b.y + b.hy, foot = p.y - rad;
        if (ny < 0.7 && top - foot > 0 && top - foot < 0.42 && ny > -0.1) { p.y = top + rad + 0.001; if (v.y < 0) v.y = 0; grounded = true; bestNy = 1; continue; }
        const wx = nx * b.c + nz * b.s, wz = -nx * b.s + nz * b.c;
        p.x += wx * pen; p.y += ny * pen; p.z += wz * pen;
        const vn = v.x * wx + v.y * ny + v.z * wz;
        if (vn < 0) { v.x -= wx * vn; v.y -= ny * vn; v.z -= wz * vn; }
        if (ny > 0.55) { grounded = true; bestNy = Math.max(bestNy, ny); }
      }
    }
    const g = ground(p.x, p.z);
    if (p.y - rad < g) { p.y = g + rad; if (v.y < 0) v.y = 0; grounded = true; bestNy = 1; }
    return { grounded, ny: bestNy };
  }

  // ray against all boxes near a segment: returns the nearest hit distance (for the camera)
  function ray(o, d, maxD, skip) {
    let best = maxD;
    const steps = Math.ceil(maxD / CELL) + 1, seen = new Set();
    for (let s = 0; s <= steps; s++) {
      const t = Math.min(maxD, s * CELL);
      for (const b of near(o.x + d.x * t, o.z + d.z * t, CELL)) {
        if (seen.has(b)) continue; seen.add(b);
        if (skip && skip(b)) continue;
        const [lox, loz] = toLocal(b, o.x, o.z), loy = o.y - b.y;
        const ldx = d.x * b.c - d.z * b.s, ldz = d.x * b.s + d.z * b.c, ldy = d.y;
        let t0 = 0, t1 = best, ok = true;
        for (const [oo, dd, h] of [[lox, ldx, b.hx], [loy, ldy, b.hy], [loz, ldz, b.hz]]) {
          if (Math.abs(dd) < 1e-9) { if (oo < -h || oo > h) { ok = false; break; } continue; }
          let a = (-h - oo) / dd, c = (h - oo) / dd; if (a > c) { const q = a; a = c; c = q; }
          t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) { ok = false; break; }
        }
        if (ok && t0 < best) best = t0;
      }
    }
    return best;
  }

  // the highest box top under (x,z) that is no higher than maxY (for setting furniture and rooms down)
  function supportAt(x, z, maxY) {
    let best = ground(x, z), hit = null;
    for (const b of near(x, z, 1)) {
      const [lx, lz] = toLocal(b, x, z); if (Math.abs(lx) > b.hx || Math.abs(lz) > b.hz) continue;
      const top = b.y + b.hy; if (top <= maxY && top > best) { best = top; hit = b; }
    }
    return { y: best, box: hit };
  }

  return { setSpace, add, remove, near, collide, ray, supportAt, setGround, toLocal, toWorld, ground: (x, z) => ground(x, z) };
})();
