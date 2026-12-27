// Thrustwalker collision: the robot is an upright cylinder (radius R, height H, feet at y). The world is
// a ground height function plus solid boxes turned round Y (some with a sloped or curved top: ramps, roofs),
// upright cylinders, and moving boxes that carry you when you stand on them.
const Phys = (() => {
  let boxes = [], cyls = [], groundFn = () => -1e9;
  const STEP = 0.42;
  function setGround(f) { groundFn = f; }
  function clear() { boxes = []; cyls = []; }
  // b: {x,y,z,hx,hy,hz,r, zone, top?(lx,lz)->extra height above y+hy (>=0 inside), slip?, move?, tag}
  function add(b) { b.r = b.r || 0; b.c = Math.cos(b.r); b.s = Math.sin(b.r); b.zone = b.zone || 'out'; b.on = b.on !== false; boxes.push(b); return b; }
  function addCyl(c) { c.zone = c.zone || 'out'; c.on = c.on !== false; cyls.push(c); return c; }
  function remove(b) { boxes = boxes.filter(x => x !== b); cyls = cyls.filter(x => x !== b); }
  function turn(b, r) { b.r = r; b.c = Math.cos(r); b.s = Math.sin(r); }
  const toL = (b, x, z) => { const dx = x - b.x, dz = z - b.z; return [dx * b.c - dz * b.s, dx * b.s + dz * b.c]; };
  const toW = (b, lx, lz) => [b.x + lx * b.c + lz * b.s, b.z - lx * b.s + lz * b.c];
  function topAt(b, lx, lz) { return b.y + b.hy + (b.top ? b.top(Math.max(-b.hx, Math.min(b.hx, lx)), Math.max(-b.hz, Math.min(b.hz, lz))) : 0); }
  // ground under a point (boxes and terrain), for shadows, respawn and camera
  function heightAt(x, z, zone, below = 1e9) {
    let h = zone === 'out' ? groundFn(x, z) : -1e9;
    for (const b of boxes) { if (!b.on || b.zone !== zone || b.ghost) continue; const [lx, lz] = toL(b, x, z); if (Math.abs(lx) <= b.hx && Math.abs(lz) <= b.hz) { const t = topAt(b, lx, lz); if (t <= below + 0.01 && t > h) h = t; } }
    for (const c of cyls) { if (!c.on || c.zone !== zone) continue; if ((x - c.x) ** 2 + (z - c.z) ** 2 <= c.r * c.r && c.y1 <= below + 0.01 && c.y1 > h) h = c.y1; }
    return h;
  }
  // moving boxes: call before step with the time; a box's move(t) sets x,y,z,r. Carries whoever stands on it.
  function moveAll(t, p) {
    for (const b of boxes) {
      if (!b.move) continue;
      const ox = b.x, oy = b.y, oz = b.z, or = b.r; b.move(t, b); b.c = Math.cos(b.r); b.s = Math.sin(b.r);
      if (p && p.ground === b) {
        // carry: turn the robot's offset round the box's centre, then move with it
        const dr = b.r - or, dx = p.x - ox, dz = p.z - oz, c = Math.cos(dr), s = Math.sin(dr);
        p.x = b.x + dx * c + dz * s; p.z = b.z - dx * s + dz * c; p.y += b.y - oy; p.yaw += dr;
      }
    }
  }
  // move the robot by its velocity and push it out of everything; sets p.onGround, p.ground, p.slip, p.hitHead, p.bumped
  function step(p, dt, zone) {
    const R = p.R, H = p.H, prevY = p.y, wasG = p.onGround;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    p.onGround = false; p.ground = null; p.slip = 0; p.hitHead = false; p.bumped = null; p.wall = null;
    for (let pass = 0; pass < 2; pass++) {
      for (const b of boxes) {
        if (!b.on || b.zone !== zone || b.ghost) continue;
        const [lx, lz] = toL(b, p.x, p.z);
        if (Math.abs(lx) > b.hx + R || Math.abs(lz) > b.hz + R) continue;
        const cx = Math.max(-b.hx, Math.min(b.hx, lx)), cz = Math.max(-b.hz, Math.min(b.hz, lz));
        const ddx = lx - cx, ddz = lz - cz, d2 = ddx * ddx + ddz * ddz; if (d2 > R * R) continue;
        const inside = d2 === 0, top = topAt(b, inside ? lx : cx, inside ? lz : cz), bot = b.y - b.hy;
        if (p.y >= top - 0.0001 || p.y + H <= bot) continue;
        // stand on it (also step up small ledges); the top must be under the feet's centre or close to it
        if (p.vy <= 0.5 && ((p.y >= top - STEP && (inside || d2 < R * R * 0.5 || prevY >= top - 0.05 || (wasG && top - prevY <= STEP))) || (prevY >= top - 0.05 && (inside || d2 < R * R * 0.5)))) { p.y = top; if (p.vy < 0) p.vy = 0; p.onGround = true; p.ground = b; p.slip = b.slip || 0; continue; }
        if (prevY + H <= bot + 0.05 && p.vy > 0) { p.y = bot - H; p.vy = 0; p.hitHead = true; continue; }
        // push out sideways
        let nx, nz, push;
        if (inside) { const ex = b.hx - Math.abs(lx), ez = b.hz - Math.abs(lz); if (ex < ez) { nx = Math.sign(lx) || 1; nz = 0; push = ex + R; } else { nx = 0; nz = Math.sign(lz) || 1; push = ez + R; } }
        else { const d = Math.sqrt(d2); nx = ddx / d; nz = ddz / d; push = R - d; }
        const wx = nx * b.c + nz * b.s, wz = -nx * b.s + nz * b.c;
        p.x += wx * push; p.z += wz * push; const vn = p.vx * wx + p.vz * wz; if (vn < 0) { p.vx -= vn * wx; p.vz -= vn * wz; }
        p.bumped = b; p.wall = [wx, wz];
      }
      for (const c of cyls) {
        if (!c.on || c.zone !== zone) continue;
        const dx = p.x - c.x, dz = p.z - c.z, d2 = dx * dx + dz * dz, rr = c.r + R; if (d2 > rr * rr) continue;
        if (p.y >= c.y1 || p.y + H <= c.y0) continue;
        if (p.vy <= 0.5 && p.y >= c.y1 - STEP && d2 < c.r * c.r) { p.y = c.y1; if (p.vy < 0) p.vy = 0; p.onGround = true; p.ground = c; p.slip = c.slip || 0; continue; }
        if (prevY + H <= c.y0 + 0.05 && p.vy > 0) { p.y = c.y0 - H; p.vy = 0; p.hitHead = true; continue; }
        const d = Math.sqrt(d2) || 1e-4, nx = dx / d, nz = dz / d; p.x = c.x + nx * rr; p.z = c.z + nz * rr; const vn = p.vx * nx + p.vz * nz; if (vn < 0) { p.vx -= vn * nx; p.vz -= vn * nz; }
        p.bumped = c; p.wall = [nx, nz];
      }
    }
    if (zone === 'out') { const g = groundFn(p.x, p.z); if (p.y <= g + 0.02 && p.vy <= 0.5 && p.y > g - 3) { p.y = g; if (p.vy < 0) p.vy = 0; p.onGround = true; p.ground = 'terrain'; p.slip = p.groundSlip ? p.groundSlip(p.x, p.z) : 0; } else if (p.y < g - 3) p.y = g; }
  }
  // is a point inside anything solid (camera)
  function solidAt(x, y, z, zone) {
    for (const b of boxes) { if (!b.on || b.zone !== zone || b.ghost || b.noCam) continue; const [lx, lz] = toL(b, x, z); if (Math.abs(lx) < b.hx && Math.abs(lz) < b.hz && y > b.y - b.hy && y < topAt(b, lx, lz)) return true; }
    if (zone === 'out' && y < groundFn(x, z) + 0.2) return true;
    return false;
  }
  return { add, addCyl, remove, clear, step, moveAll, heightAt, solidAt, setGround, turn, toL, toW, topAt, get boxes() { return boxes; } };
})();
