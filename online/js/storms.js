// Living thunderstorms. Each one is born, grows and dies over about half an hour, and travels across the world the
// whole time (mostly eastward, each at its own speed and heading). Everyone sees the same storms in the same places,
// because they are worked out from the clock.
//
// A storm's life:
//   a small cumulus with a flat base that widens -> towering cumulus rising in heaps -> the top hits the ceiling and
//   spreads into an anvil downwind -> mature thunderstorm: dark base, rain curtain under the core, a shelf cloud along
//   its front edge, an overshooting top, mammatus under the anvil, lightning -> the tower falls apart, the rain and
//   shelf go, and the anvil drifts on and thins out.
// Big supercells live the same life at about three times the size, with a lowered wall cloud at the back.
const Storms = window.Storms = {
  LIFE: 1800,        // seconds from first puff to last
  CELL: 3000,        // one possible storm per cell per lifetime
  VIEW: 9000,        // how far away a storm is still worked out
  now() { return Date.now() / 1000; },
  h(a, b, c) { let x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); },
  ss(a, b, x) { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); },
  // the puffs of a full-grown storm, each with when it appears and when it goes (x is the way it travels)
  plan(seed, big) {
    const P = [], r = k => this.h(seed, k, 31);
    // put(x, y, z, radius, brightness, alpha, appear-from, appear-to, go-from, go-to)
    const put = (x, y, z, rad, b, a, a0, a1, d0, d1) => P.push([x, y, z, rad, b, a, a0, a1, d0, d1]);
    // the flat base: starts small in the middle and widens
    for (let k = 0; k < 46; k++) { const an = r(k) * 6.283, d = Math.sqrt(r(k + 100)); put(Math.cos(an) * d * 210, r(k + 200) * 22, Math.sin(an) * d * 170, 52 + r(k + 300) * 26, 0.14 + r(k + 400) * 0.16, 0.9, 0.0 + d * 0.26, 0.06 + d * 0.3, 0.8 + r(k + 500) * 0.08, 0.92); }
    // the tower: heaps stacked higher and higher as it grows, narrowing towards the top
    for (let k = 0; k < 130; k++) { const hh = Math.pow(r(k + 600), 0.9), an = r(k + 700) * 6.283, d = Math.sqrt(r(k + 800)) * 150 * (1 - hh * 0.35), rad = (62 + r(k + 900) * 30) * (1 - hh * 0.3);
      put(Math.cos(an) * d - hh * 20, 28 + hh * 370, Math.sin(an) * d, rad, 0.36 + hh * 0.62, 0.9, 0.04 + hh * 0.3, 0.1 + hh * 0.32, 0.76 + r(k + 1000) * 0.1 + hh * 0.04, 0.9 + hh * 0.05); }
    // cauliflower turrets on the growing top; they are swallowed once the anvil forms
    for (let t = 0; t < 7; t++) { const an = r(t + 1100) * 6.283, d = r(t + 1200) * 70, top = 0.12 + t * 0.03;
      for (let q = 0; q < 6; q++) put(Math.cos(an) * d + (r(t * 9 + q + 1300) - 0.5) * 30, 150 + t * 34 + q * 16, Math.sin(an) * d + (r(t * 9 + q + 1400) - 0.5) * 30, 34 - q * 3, 0.9, 0.9, top + q * 0.012, top + 0.05 + q * 0.012, 0.36 + t * 0.012, 0.44 + t * 0.012); }
    // the overshooting top above the anvil while the storm is strongest
    for (let k = 0; k < 14; k++) { const an = r(k + 1500) * 6.283, d = r(k + 1600) * 70; put(-20 + Math.cos(an) * d, 420 + r(k + 1700) * 45, Math.sin(an) * d, 40 + r(k + 1800) * 18, 1, 0.9, 0.44, 0.52, 0.7, 0.8); }
    // the anvil: flattens out at the top and spreads downwind, wider the further it goes
    for (let k = 0; k < 190; k++) { const an = r(k + 1900) * 6.283, d = Math.sqrt(r(k + 2000)), ax = 60 + Math.cos(an) * d * 420 + d * 260, az = Math.sin(an) * d * 260 * (0.5 + 0.5 * Math.max(0, ax) / 700);
      put(ax, 400 + r(k + 2100) * 18 - d * 22, az, 58 + r(k + 2200) * 34, 0.72 + r(k + 2300) * 0.28, d > 0.85 ? 0.55 : 0.88, 0.3 + d * 0.22, 0.36 + d * 0.26, 0.88 + r(k + 2400) * 0.06, 0.99); }
    // mammatus pouches hanging under the anvil
    for (let k = 0; k < 24; k++) { const an = r(k + 2500) * 6.283, d = 0.35 + r(k + 2600) * 0.5; put(120 + Math.cos(an) * d * 260, 362, Math.sin(an) * d * 160, 26 + r(k + 2700) * 10, 0.42, 0.85, 0.55, 0.62, 0.82, 0.9); }
    // the shelf cloud: a long low wedge curving round the front edge, in steps, dark underneath
    for (let t = 0; t < 5; t++) for (let k = 0; k < 36; k++) { const an = (k / 35 - 0.5) * 2.3, R0 = 300 - t * 22, wob = (r(k * 4 + t + 2800) - 0.5) * 14, c = Math.abs(k / 35 - 0.5);
      put(Math.cos(an) * R0 + wob, -70 + t * 22 + wob * 0.3, Math.sin(an) * R0 * 1.15, 40 - t * 2 + r(k + t + 2900) * 8, 0.04 + t * 0.12, 0.92, 0.44 + c * 0.12, 0.5 + c * 0.14, 0.74 + c * 0.06, 0.84 + c * 0.04); }
    // the rain curtain under the core, behind the shelf
    for (let k = 0; k < 70; k++) put(20 + r(k + 3000) * 230, -r(k + 3100) * 230, (r(k + 3200) - 0.5) * 340, 46 + r(k + 3300) * 22, 0.1, 0.58, 0.38 + r(k + 3400) * 0.05, 0.46, 0.82 + r(k + 3500) * 0.04, 0.9);
    // a supercell's lowered wall cloud at the back of the updraft
    if (big) for (let k = 0; k < 22; k++) { const an = r(k + 3600) * 6.283, d = r(k + 3700) * 60, hh = r(k + 3800); put(-120 + Math.cos(an) * d, -20 - hh * 50, 70 + Math.sin(an) * d * 0.8, 40 - hh * 10, 0.06, 0.92, 0.5, 0.56, 0.78, 0.86); }
    const f = new Float32Array(P.length * 10); P.forEach((p, i) => f.set(p, i * 10)); return f;
  },
  // the storms whose path brings them near (x, z) right now
  list(T, x, z) {
    if (this.test) return [Object.assign({ sp: 0, key: 'test', seed: 1.23, big: false, rot: 0, age: 0.6, s: 1.2, y: 235 }, this.test)]; // for looking at one storm while working on it
    const now = this.now(), C = this.CELL, maxRun = 15 * this.LIFE, V = this.VIEW, out = [];
    const i0 = Math.floor((x - maxRun - V) / C), i1 = Math.floor((x + V) / C), j0 = Math.floor((z - maxRun * 0.6 - V) / C), j1 = Math.floor((z + maxRun * 0.6 + V) / C);
    const spires = typeof landsOf === 'function' ? (landsOf(T.theme || (typeof VOLCANO !== 'undefined' && VOLCANO.on ? 'berekor' : '')) || []).filter(I => I.kind === 'cloudspire') : [];
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const off = this.h(i, j, 1) * this.LIFE, cyc = Math.floor((now + off) / this.LIFE), age = (now + off) / this.LIFE - cyc;
      const sx = (i + 0.2 + this.h(i, j, cyc + 2) * 0.6) * C, sz = (j + 0.2 + this.h(i, j, cyc + 3) * 0.6) * C;
      const w = typeof weatherAt === 'function' ? weatherAt(T.N, sx, sz) : 0.5, roll = this.h(i, j, cyc + 4);
      if (roll > (w > 0.74 ? 0.8 : w > 0.6 ? 0.22 : 0.04)) continue;
      const nearSpire = spires.some(I => Math.hypot(I.x - sx, I.z - sz) < 2600);
      const big = !nearSpire && w > 0.86 && this.h(i, j, cyc + 5) < 0.35;
      const hd = (this.h(i, j, cyc + 6) - 0.5) * 1.2, sp = 8 + this.h(i, j, cyc + 7) * 7, run = age * this.LIFE * sp;
      const px = sx + Math.cos(hd) * run, pz = sz + Math.sin(hd) * run;
      const reach = V * (big ? 1.5 : 1); if (Math.abs(px - x) > reach || Math.abs(pz - z) > reach) continue;
      out.push({ sp, key: i + ',' + j + ',' + cyc, seed: i * 7.13 + j * 3.71 + cyc * 0.917, big, x: px, z: pz, rot: hd, age, s: big ? 3.4 + this.h(i, j, cyc + 8) * 0.6 : 1.5 + this.h(i, j, cyc + 8) * 0.7, y: nearSpire ? 200 : 235 });
    }
    return out;
  },
  // add the storms near the camera to the clouds being drawn this frame
  add(near, T, at, t) {
    if (!T || !T.N) return;
    const now = this.now();
    if (!this.cache || this.cacheT !== T || now - this.cacheAt > 1 || Math.hypot(at[0] - this.cacheX, at[2] - this.cacheZ) > 400) { this.cache = this.list(T, at[0], at[2]); this.cacheT = T; this.cacheAt = now; this.cacheX = at[0]; this.cacheZ = at[2]; }
    this.plans = this.plans || new Map(); this.bufs = this.bufs || new Map();
    const seen = new Set();
    for (const S of this.cache) {
      const dt = now - this.cacheAt, age = S.age + dt / this.LIFE; seen.add(S.key);
      let pl = this.plans.get(S.key); if (!pl) { pl = this.plan(S.seed, S.big); this.plans.set(S.key, pl); }
      const n = pl.length / 10; let buf = this.bufs.get(S.key); if (!buf || buf.length !== n * 6) { buf = new Float32Array(n * 6); this.bufs.set(S.key, buf); }
      let m = 0, minY = 1e9;
      for (let q = 0; q < n; q++) {
        const o = q * 10, g = this.ss(pl[o + 6], pl[o + 7], age) * (1 - this.ss(pl[o + 8], pl[o + 9], age)); if (g < 0.02) continue;
        const boil = 1 + 0.06 * Math.sin(t * 0.35 + q * 1.7), rise = 0.75 + 0.25 * g; // puffs swell into place and churn slowly
        buf[m * 6] = pl[o]; buf[m * 6 + 1] = pl[o + 1] * (pl[o + 1] > 0 ? rise : 1); buf[m * 6 + 2] = pl[o + 2]; buf[m * 6 + 3] = pl[o + 3] * g * boil; buf[m * 6 + 4] = pl[o + 4]; buf[m * 6 + 5] = pl[o + 5];
        minY = Math.min(minY, buf[m * 6 + 1]); m++;
      }
      if (!m) continue;
      const puffs = buf.subarray(0, m * 6); puffs.mY = minY;
      // how it behaves: raining and flashing only while it's a real thunderstorm
      const mature = this.ss(0.4, 0.48, age) * (1 - this.ss(0.8, 0.9, age)), heading = [Math.cos(S.rot), Math.sin(S.rot)], mv = dt * S.sp;
      near.push({ kind: mature > 0.05 ? (S.big ? 'supercell' : 'cb') : 'congestus', storm: 1, v: 0, x: S.x + heading[0] * mv, y: S.y, z: S.z + heading[1] * mv, s: S.s, rot: S.rot, ph: 0, puffs, rk: Math.max(0.05, mature), bolt: mature > 0.5, ageK: age, shelfOff: 0 });
    }
    for (const k of this.plans.keys()) if (!seen.has(k)) { this.plans.delete(k); this.bufs.delete(k); }
  },
};
