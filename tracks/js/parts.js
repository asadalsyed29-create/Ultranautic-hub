// Space Track Builder: the snap-on track parts and the maths of a track.
// A track is a list of part types. Each part starts where the one before it ends, so a part put in the
// middle moves everything after it along (that is the snap). Frames: x = right, y = up, z = forward.
const Parts = (() => {
  const D = Math.PI / 180, MAX = 5000000, CH = 64; // part limit (user: 5 million), parts per drawn chunk
  const ss = u => u * u * (3 - 2 * u), bell = u => Math.sin(Math.PI * u);
  // each part: length (m), and how far it has pitched up / yawed left / rolled right at u (0..1), in degrees,
  // plus a sideways/up shift in the start frame (loops step aside so the way out misses the way in)
  const P = (id, name, group, L, o) => Object.assign({ id, name, group, L, pitch: () => 0, yaw: () => 0, roll: () => 0, shift: null, flag: '' }, o);
  const LIST = [
    P(0, 'Start station', 'Station', 16, { flag: 'station' }),
    P(1, 'Straight', 'Straights', 8),
    P(2, 'Short straight', 'Straights', 2),
    P(3, 'Long straight', 'Straights', 24),
    P(4, 'Gentle climb', 'Hills', 10, { pitch: u => 15 * ss(u) }),
    P(5, 'Gentle drop', 'Hills', 10, { pitch: u => -15 * ss(u) }),
    P(6, 'Steep climb', 'Hills', 12, { pitch: u => 45 * ss(u) }),
    P(7, 'Steep drop', 'Hills', 12, { pitch: u => -45 * ss(u) }),
    P(8, 'Level out from climb', 'Hills', 10, { pitch: u => -15 * ss(u) }),
    P(9, 'Level out from drop', 'Hills', 10, { pitch: u => 15 * ss(u) }),
    P(10, 'Camelback hill', 'Hills', 30, { pitch: u => 28 * Math.sin(2 * Math.PI * u) }),
    P(11, 'Vertical up', 'Vertical', 14, { pitch: u => 90 * ss(u) }),
    P(12, 'Vertical down', 'Vertical', 14, { pitch: u => -90 * ss(u) }),
    P(13, 'Top hat', 'Vertical', 44, { pitch: u => u < 0.5 ? 90 * ss(u * 2) : 90 + 180 * ss((u - 0.5) * 2) }),
    P(14, 'Loop', 'Loops', 50, { pitch: u => 360 * (u * 0.7 + ss(u) * 0.3), shift: u => [3.2 * ss(u), 0] }),
    P(15, 'Half loop up', 'Loops', 26, { pitch: u => 180 * ss(u) }),
    P(16, 'Half loop down', 'Loops', 26, { pitch: u => -180 * ss(u) }),
    P(17, 'Corkscrew', 'Loops', 26, { roll: u => 360 * ss(u), shift: u => [0, 2.6 * bell(u)] }),
    P(18, 'Turn left', 'Turns', 18, { yaw: u => 90 * ss(u), roll: u => -28 * bell(u) }),
    P(19, 'Turn right', 'Turns', 18, { yaw: u => -90 * ss(u), roll: u => 28 * bell(u) }),
    P(20, 'Bend left', 'Turns', 10, { yaw: u => 45 * ss(u), roll: u => -18 * bell(u) }),
    P(21, 'Bend right', 'Turns', 10, { yaw: u => -45 * ss(u), roll: u => 18 * bell(u) }),
    P(22, 'U-turn left', 'Turns', 30, { yaw: u => 180 * ss(u), roll: u => -35 * bell(u) }),
    P(23, 'U-turn right', 'Turns', 30, { yaw: u => -180 * ss(u), roll: u => 35 * bell(u) }),
    P(24, 'Helix up left', 'Turns', 70, { yaw: u => 360 * u, roll: u => -30 * bell(u), pitch: u => 9 * bell(u) }),
    P(25, 'Helix up right', 'Turns', 70, { yaw: u => -360 * u, roll: u => 30 * bell(u), pitch: u => 9 * bell(u) }),
    P(26, 'Helix down left', 'Turns', 70, { yaw: u => 360 * u, roll: u => -30 * bell(u), pitch: u => -9 * bell(u) }),
    P(27, 'Helix down right', 'Turns', 70, { yaw: u => -360 * u, roll: u => 30 * bell(u), pitch: u => -9 * bell(u) }),
    P(28, 'S-bend', 'Turns', 22, { yaw: u => 15 * Math.sin(2 * Math.PI * u), roll: u => -18 * Math.sin(2 * Math.PI * u) }),
    P(29, 'Bank left', 'Rolls', 8, { roll: u => -45 * ss(u) }),
    P(30, 'Bank right', 'Rolls', 8, { roll: u => 45 * ss(u) }),
    P(31, 'Half roll', 'Rolls', 14, { roll: u => 180 * ss(u) }),
    P(32, 'Boost', 'Special', 8, { flag: 'boost' }),
    P(33, 'Brake', 'Special', 8, { flag: 'brake' }),
    P(34, 'Launch', 'Special', 24, { flag: 'launch' }),
    P(35, 'Tunnel', 'Special', 12, { flag: 'tunnel' }),
    P(36, 'Ring gate', 'Special', 8, { flag: 'ring' }),
    // more parts (user, 2026-12-25: "add more parts we need to build more")
    P(37, 'Very long straight', 'Straights', 64),
    P(38, 'Mega straight', 'Straights', 200),
    P(39, 'Tiny straight', 'Straights', 0.5),
    P(40, 'Medium climb', 'Hills', 11, { pitch: u => 30 * ss(u) }),
    P(41, 'Medium drop', 'Hills', 11, { pitch: u => -30 * ss(u) }),
    P(42, 'Level out from steep climb', 'Hills', 12, { pitch: u => -45 * ss(u) }),
    P(43, 'Level out from steep drop', 'Hills', 12, { pitch: u => 45 * ss(u) }),
    P(44, 'Bunny hop', 'Hills', 16, { pitch: u => 16 * Math.sin(2 * Math.PI * u) }),
    P(45, 'Airtime hill', 'Hills', 56, { pitch: u => 40 * Math.sin(2 * Math.PI * u) }),
    P(46, 'Wave hills', 'Hills', 60, { pitch: u => 20 * Math.sin(6 * Math.PI * u) }),
    P(47, 'Giant hill', 'Hills', 110, { pitch: u => 70 * Math.sin(2 * Math.PI * u) }),
    P(48, 'Big drop', 'Hills', 70, { pitch: u => -75 * bell(u) }),
    P(49, 'Valley', 'Hills', 40, { pitch: u => -32 * Math.sin(2 * Math.PI * u) }),
    P(50, 'Level out from vertical up', 'Vertical', 14, { pitch: u => -90 * ss(u) }),
    P(51, 'Level out from vertical down', 'Vertical', 14, { pitch: u => 90 * ss(u) }),
    P(52, 'Tower', 'Vertical', 90, { pitch: u => u < 0.5 ? 90 * ss(u * 2) : 90 - 180 * ss((u - 0.5) * 2) }),
    P(53, 'Over the top', 'Vertical', 40, { pitch: u => 180 * ss(u), roll: u => 180 * ss(Math.max(0, (u - 0.55) / 0.45)) }),
    P(54, 'Big loop', 'Loops', 90, { pitch: u => 360 * (u * 0.7 + ss(u) * 0.3), shift: u => [4.4 * ss(u), 0] }),
    P(55, 'Double loop', 'Loops', 100, { pitch: u => 720 * (u * 0.8 + ss(u) * 0.2), shift: u => [6.4 * ss(u), 0] }),
    P(56, 'Immelmann', 'Loops', 36, { pitch: u => 180 * ss(Math.min(1, u / 0.7)), roll: u => 180 * ss(Math.max(0, (u - 0.6) / 0.4)) }),
    P(57, 'Dive loop', 'Loops', 36, { pitch: u => -180 * ss(Math.max(0, (u - 0.3) / 0.7)), roll: u => 180 * ss(Math.min(1, u / 0.4)) }),
    P(58, 'Inline twist', 'Loops', 20, { roll: u => 360 * ss(u) }),
    P(59, 'Zero-g roll', 'Loops', 36, { roll: u => 360 * ss(u), shift: u => [0, 5 * bell(u)] }),
    P(60, 'Double corkscrew', 'Loops', 50, { roll: u => 720 * ss(u), shift: u => [0, 2.6 * Math.abs(Math.sin(2 * Math.PI * u))] }),
    P(61, 'Sharp turn left', 'Turns', 10, { yaw: u => 90 * ss(u), roll: u => -40 * bell(u) }),
    P(62, 'Sharp turn right', 'Turns', 10, { yaw: u => -90 * ss(u), roll: u => 40 * bell(u) }),
    P(63, 'Wide turn left', 'Turns', 44, { yaw: u => 90 * ss(u), roll: u => -18 * bell(u) }),
    P(64, 'Wide turn right', 'Turns', 44, { yaw: u => -90 * ss(u), roll: u => 18 * bell(u) }),
    P(65, 'Slight bend left', 'Turns', 8, { yaw: u => 15 * ss(u), roll: u => -8 * bell(u) }),
    P(66, 'Slight bend right', 'Turns', 8, { yaw: u => -15 * ss(u), roll: u => 8 * bell(u) }),
    P(67, 'Big helix up left', 'Turns', 140, { yaw: u => 720 * u, roll: u => -32 * bell(u), pitch: u => 9 * bell(u) }),
    P(68, 'Big helix down right', 'Turns', 140, { yaw: u => -720 * u, roll: u => 32 * bell(u), pitch: u => -9 * bell(u) }),
    P(69, 'Climbing turn left', 'Turns', 24, { yaw: u => 90 * ss(u), roll: u => -25 * bell(u), pitch: u => 14 * bell(u) }),
    P(70, 'Climbing turn right', 'Turns', 24, { yaw: u => -90 * ss(u), roll: u => 25 * bell(u), pitch: u => 14 * bell(u) }),
    P(71, 'Diving turn left', 'Turns', 24, { yaw: u => 90 * ss(u), roll: u => -25 * bell(u), pitch: u => -14 * bell(u) }),
    P(72, 'Diving turn right', 'Turns', 24, { yaw: u => -90 * ss(u), roll: u => 25 * bell(u), pitch: u => -14 * bell(u) }),
    P(73, 'Full roll', 'Rolls', 22, { roll: u => 360 * ss(u) }),
    P(74, 'Sideways left', 'Rolls', 10, { roll: u => -90 * ss(u) }),
    P(75, 'Sideways right', 'Rolls', 10, { roll: u => 90 * ss(u) }),
    P(76, 'Mega boost', 'Special', 12, { flag: 'mega' }),
    P(77, 'Long boost', 'Special', 32, { flag: 'boost' }),
    P(78, 'Long tunnel', 'Special', 48, { flag: 'tunnel' }),
    P(79, 'Long brake', 'Special', 24, { flag: 'brake' }),
    P(80, 'Jump ramp', 'Special', 14, { pitch: u => 30 * ss(u), flag: 'ramp' }), // put it last: the ship flies off into the void
  ];
  const N = LIST.length;
  const GROUPS = ['Straights', 'Hills', 'Vertical', 'Loops', 'Turns', 'Rolls', 'Special'];

  // ---------- quaternions as plain arrays [x,y,z,w] (doubles, so a track can go as far as it likes) ----------
  const qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const qAxis = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
  function qRot(q, v) { // rotate vector v by q
    const [x, y, z, w] = q, ix = w * v[0] + y * v[2] - z * v[1], iy = w * v[1] + z * v[0] - x * v[2], iz = w * v[2] + x * v[1] - y * v[0], iw = -x * v[0] - y * v[1] - z * v[2];
    return [ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x];
  }
  const qNorm = q => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
  // orientation of a part at u: yaw left (about up), then pitch up (about the side axis), then roll right (about forward)
  function orient(p, u) { return qMul(qMul(qAxis(0, 1, 0, p.yaw(u) * D), qAxis(1, 0, 0, -p.pitch(u) * D)), qAxis(0, 0, 1, p.roll(u) * D)); }

  // ---------- each part sampled once: local positions and orientations along it ----------
  // a placed part is a "kind": its type plus a tilt (Rotate in Build) in 15 degree steps. kind = type + N * z, where
  // z = 0 is no tilt (so plain type numbers are untilted parts), 1..12 tilt up, 13..24 tilt down
  // kind = type + S * z (S = 256 so new parts never change saved kinds; PR 196 saves used 37 and are converted on load)
  // a second step count turns the part left/right (user: "rotate tracks from side to side"): kind = type + S * (z + 25 * y)
  const TILT = 12, S = 256, Z = 2 * TILT + 1, KINDS = S * Z * Z;
  const enc = v => { v = Math.max(-TILT, Math.min(TILT, v | 0)); return v >= 0 ? v : TILT - v; }, dec = z => z <= TILT ? z : TILT - z;
  const kindOf = (t, tilt, turn = 0) => t + S * (enc(tilt) + Z * enc(turn));
  const def = k => LIST[k % S], base = k => k % S, tiltOf = k => dec(Math.floor(k / S) % Z), turnOf = k => dec(Math.floor(k / S / Z));
  const okKind = k => k >= 0 && k < KINDS && k % S < N;
  // each kind sampled once (when first used): local positions and orientations along it
  const SAMPS = new Array(KINDS);
  function samp(k) { return SAMPS[k] || (SAMPS[k] = sampleKind(k)); }
  function sampleKind(kind) {
    const b = def(kind), tl = tiltOf(kind) * 15, tn = turnOf(kind) * 15, p = tl || tn ? Object.assign({}, b, { pitch: u => b.pitch(u) + tl * ss(u), yaw: u => b.yaw(u) + tn * ss(u) }) : b;
    const n = Math.max(4, Math.ceil(p.L / 0.5)), pos = [[0, 0, 0]], rot = [[0, 0, 0, 1]], sub = 8;
    let x = 0, y = 0, z = 0;
    for (let k = 1; k <= n; k++) {
      for (let j = 0; j < sub; j++) { const u = (k - 1 + (j + 0.5) / sub) / n, f = qRot(orient(p, u), [0, 0, 1]), d = p.L / n / sub; x += f[0] * d; y += f[1] * d; z += f[2] * d; }
      const u = k / n, s = p.shift ? p.shift(u) : [0, 0];
      pos.push([x + s[0], y + s[1], z]); rot.push(orient(p, u));
    }
    const end = { p: pos[n], q: rot[n] };
    // clean the end of a whole turn so tiny errors don't add up over millions of parts
    end.q = end.q.map(v => Math.abs(v) < 1e-9 ? 0 : Math.abs(Math.abs(v) - 1) < 1e-9 ? Math.sign(v) : v);
    return { n, pos, rot, end };
  }

  // apply a part to a frame: returns the frame where it ends
  function step(f, t) { const e = samp(t).end, d = qRot(f.q, e.p); return { p: [f.p[0] + d[0], f.p[1] + d[1], f.p[2] + d[2]], q: qNorm(qMul(f.q, e.q)) }; }
  // a point along part t (frame f) at distance d along it
  function at(f, t, dist) {
    const S = samp(t), L = def(t).L, x = Math.max(0, Math.min(1, dist / L)) * S.n, k = Math.min(S.n - 1, Math.floor(x)), a = x - k;
    const p0 = S.pos[k], p1 = S.pos[k + 1], lp = [p0[0] + (p1[0] - p0[0]) * a, p0[1] + (p1[1] - p0[1]) * a, p0[2] + (p1[2] - p0[2]) * a];
    const q = slerp(S.rot[k], S.rot[k + 1], a), d = qRot(f.q, lp);
    return { p: [f.p[0] + d[0], f.p[1] + d[1], f.p[2] + d[2]], q: qMul(f.q, q) };
  }
  function slerp(a, b, t) {
    let c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], bb = b; if (c < 0) { c = -c; bb = b.map(v => -v); }
    if (c > 0.9995) return qNorm(a.map((v, i) => v + (bb[i] - v) * t));
    const th = Math.acos(c), s = Math.sin(th), wa = Math.sin((1 - t) * th) / s, wb = Math.sin(t * th) / s; return a.map((v, i) => v * wa + bb[i] * wb);
  }

  // ---------- a whole track ----------
  // types: Uint32Array of part kinds; chunk start frames are kept every CH parts so any part's frame is quick to find
  function Track() {
    const T = { n: 0, len: 0, types: new Uint32Array(256), ver: 0, starts: new Float64Array(8 * 4), bounds: new Float64Array(4 * 4), lens: null };
    T.origin = { p: [3.5, 0.72, -8], q: [0, 0, 0, 1] }; // where the start station sits on the start pad
    T.chunks = () => Math.ceil(T.n / CH);
    function grow(n) { if (n <= T.types.length) return; let c = T.types.length; while (c < n) c *= 2; const a = new Uint32Array(Math.min(c, MAX + 8)); a.set(T.types.subarray(0, T.n)); T.types = a; }
    // recompute chunk frames and bounds from chunk c0 on
    T.rebuild = (from = 0) => {
      const nc = T.chunks(); if (T.starts.length < nc * 8 + 8) { const a = new Float64Array(Math.max(nc * 2, 8) * 8); a.set(T.starts.subarray(0, Math.min(T.starts.length, a.length))); T.starts = a; const b = new Float64Array(Math.max(nc * 2, 8) * 4); b.set(T.bounds.subarray(0, Math.min(T.bounds.length, b.length))); T.bounds = b; }
      let c0 = Math.max(0, Math.floor(from / CH)), f = c0 === 0 ? T.origin : getStart(c0);
      for (let c = c0; c < nc; c++) {
        putStart(c, f);
        let mnx = f.p[0], mny = f.p[1], mnz = f.p[2], mxx = mnx, mxy = mny, mxz = mnz;
        const e = Math.min(T.n, (c + 1) * CH);
        for (let i = c * CH; i < e; i++) { const t = T.types[i]; // include the middle of big curves too
          const m = at(f, t, def(t).L / 2).p; f = step(f, t);
          for (const p of [m, f.p]) { if (p[0] < mnx) mnx = p[0]; if (p[0] > mxx) mxx = p[0]; if (p[1] < mny) mny = p[1]; if (p[1] > mxy) mxy = p[1]; if (p[2] < mnz) mnz = p[2]; if (p[2] > mxz) mxz = p[2]; } }
        const b = c * 4; T.bounds[b] = (mnx + mxx) / 2; T.bounds[b + 1] = (mny + mxy) / 2; T.bounds[b + 2] = (mnz + mxz) / 2; T.bounds[b + 3] = Math.hypot(mxx - mnx, mxy - mny, mxz - mnz) / 2 + 30;
      }
      T.endF = f; T.ver++;
    };
    function putStart(c, f) { const o = c * 8; T.starts[o] = f.p[0]; T.starts[o + 1] = f.p[1]; T.starts[o + 2] = f.p[2]; for (let k = 0; k < 4; k++) T.starts[o + 3 + k] = f.q[k]; }
    function getStart(c) { const o = c * 8, s = T.starts; return { p: [s[o], s[o + 1], s[o + 2]], q: [s[o + 3], s[o + 4], s[o + 5], s[o + 6]] }; }
    T.chunkStart = getStart;
    // start frame of part i
    T.frame = i => { if (i <= 0) return T.origin; if (i >= T.n) return T.endF; const c = Math.floor(i / CH); let f = getStart(c); for (let k = c * CH; k < i; k++) f = step(f, T.types[k]); return f; };
    T.set = (arr, n) => { T.n = Math.min(n, MAX); grow(T.n); T.types.set(arr.subarray ? arr.subarray(0, T.n) : arr.slice(0, T.n)); T.len = 0; for (let i = 0; i < T.n; i++) T.len += def(T.types[i]).L; if (!T.n || T.types[0] !== 0) { T.insert(0, 0, 1); return; } T.rebuild(0); };
    T.reset = () => { T.n = 0; T.len = 0; T.insert(0, 0, 1); };
    T.insert = (at, t, count = 1) => {
      count = Math.max(0, Math.min(count, MAX - T.n)); if (!count) return 0;
      at = Math.max(0, Math.min(T.n, at)); grow(T.n + count);
      T.types.copyWithin(at + count, at, T.n); T.types.fill(t, at, at + count); T.n += count; T.len += def(t).L * count; T.rebuild(at); return count;
    };
    T.remove = (at, count = 1) => {
      if (at <= 0 || at >= T.n) return []; count = Math.min(count, T.n - at);
      const gone = Array.from(T.types.subarray(at, at + count)); for (const t of gone) T.len -= def(t).L; T.types.copyWithin(at, at + count, T.n); T.n -= count; T.rebuild(at); return gone;
    };
    T.setKind = (i, k) => { if (i <= 0 || i >= T.n || !okKind(k)) return; T.types[i] = k; T.rebuild(i); };
    T.length = () => T.len; // metres, kept up to date by every change
    // run-length packed for saving and sending: [type, count as varint]... -> base64
    // packed for saving and sending: byte 255, then runs of [kind, count] as varints -> base64
    // (old saves without the 255 have one byte per type and no tilt; they still load)
    const vput = (out, c) => { do { let b = c & 127; c = Math.floor(c / 128); if (c) b |= 128; out.push(b); } while (c); };
    T.pack = () => {
      const out = [254]; let i = 0;
      while (i < T.n) { const t = T.types[i]; let j = i + 1; while (j < T.n && T.types[j] === t) j++; vput(out, t); vput(out, j - i); i = j; }
      let s = ''; const u = Uint8Array.from(out); for (let k = 0; k < u.length; k += 0x8000) s += String.fromCharCode.apply(null, u.subarray(k, k + 0x8000)); return btoa(s);
    };
    T.unpack = str => {
      try {
        // 254 = kinds with stride 256, 255 = kinds with stride 37 (one day only, PR 196), else one byte per type
        const b = atob(String(str || '')), m0 = b.charCodeAt(0), v3 = m0 === 254, v2 = v3 || m0 === 255; let i = v2 ? 1 : 0, n = 0; const parts = [];
        const vget = () => { let c = 0, m = 1, x; do { x = b.charCodeAt(i++); c += (x & 127) * m; m *= 128; } while (x & 128 && i < b.length); return c; };
        while (i < b.length) { let t = v2 ? vget() : b.charCodeAt(i++); const c0 = vget(); if (v2 && !v3) t = t >= 37 * 25 ? -1 : (t % 37) + S * Math.floor(t / 37); if (!okKind(t) || c0 <= 0) return false; const c = Math.min(c0, MAX - n); parts.push([t, c]); n += c; if (n >= MAX) break; }
        const a = new Uint32Array(n); let k = 0; for (const [t, c] of parts) { a.fill(t, k, k + c); k += c; }
        T.set(a, n); return true;
      } catch (e) { return false; }
    };
    T.reset();
    return T;
  }
  return { LIST, N, GROUPS, MAX, CH, TILT, KINDS, samp, def, base, tiltOf, turnOf, kindOf, Track, step, at, qRot, qMul, slerp };
})();
