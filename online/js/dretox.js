// The Dretox: a fast little submarine you call with the submarine button (solar system beta).
// It skims the sea, dives under it and hovers over land, and it can drive itself to the marker you set
// on the planet map, across regions, with nothing in between.
const Dretox = (() => {
  let A = null, D = null, lastG = null, wrapped = null, wrapBase = undefined;
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const angTo = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
  const G = () => A && A.G(), game = () => G() && G().game;
  const snd = n => { try { A.Sound.play(n); } catch (e) {} }, engine = l => { try { if (A.Sound.engine) A.Sound.engine(l); } catch (e) {} };
  const SPEED = { sea: 190, deep: 110, land: 140 }, SEAT = [0.9, 0.62, 0], LEN = 9.6;
  // the Dretox's own frame: x to the nose, y up, z to the right
  const toW = q => { const c = Math.cos(D.hd), n = Math.sin(D.hd); return [D.p[0] + q[0] * c - q[2] * n, D.p[1] + q[1], D.p[2] + q[0] * n + q[2] * c]; };

  // ---------- the marker (set on the planet map) ----------
  const MK = 'nautic.marker';
  function marker() { try { const m = JSON.parse(localStorage.getItem(MK) || 'null'); return m && m.region && isFinite(m.x) && isFinite(m.z) ? m : null; } catch (e) { return null; } }
  function setMarker(m) { if (m) localStorage.setItem(MK, JSON.stringify({ region: m.region, x: Math.round(m.x), z: Math.round(m.z) })); else localStorage.removeItem(MK); syncWay(true); }
  // where the marker is, in the coordinates of the region you are in (regions sit side by side on the planet)
  function markerHere() {
    const m = marker(), id = (G() && G().region) || 'berekor'; if (!m) return null;
    const a = SOL.cell(id), b = SOL.cell(m.region); if (!a || !b || a.name !== b.name) return null;
    return [(b.col - a.col) * 2 * LIMIT + m.x, (b.row - a.row) * 2 * LIMIT + m.z];
  }
  function syncWay(force) { // the game's own waypoint shows the marker when it is in your region
    const g = game(), m = marker(); if (!g) return; const here = m && m.region === ((G().region) || 'berekor');
    if (here && (force || !g.waypoint || g.waypoint.x !== m.x || g.waypoint.z !== m.z)) g.waypoint = { x: m.x, z: m.z, dx: true };
    else if (!here && g.waypoint && g.waypoint.dx) g.waypoint = null;
  }

  // ---------- the model (built by hand from simple pieces) ----------
  function build(gl) {
    const hull = new MeshBuilder(), trim = new MeshBuilder(), glass = new MeshBuilder(), glow = new MeshBuilder(), prop = new MeshBuilder();
    for (const m of [hull, trim, glass, glow, prop]) m.lowpoly = false;
    const ivory = [0.86, 0.84, 0.78], graphite = [0.16, 0.18, 0.21], amber = [0.95, 0.56, 0.16], steel = [0.42, 0.45, 0.5], dark = [0.08, 0.09, 0.11];
    const along = M4.rotZ(-Math.PI / 2); // the lathe's up axis becomes the nose (+x)
    // main hull: a long rounded body, flatter than it is wide
    const prof = [[0, -4.7], [0.32, -4.6], [0.62, -4.2], [0.86, -3.3], [0.98, -2.1], [1.02, -0.6], [1.0, 0.9], [0.92, 2.1], [0.74, 3.2], [0.48, 4.05], [0.22, 4.55], [0, 4.72]];
    hull.push([0, 0, 0], along, [0.78, 1, 1.18]);
    hull.lathe(prof, 40, (t, ph) => { const up = -Math.cos(ph), side = Math.abs(Math.cos(ph));
      if (side < 0.1 && t > 0.12 && t < 0.86) return amber; // the stripe down each side
      if (up > 0.05) return ivory; return mixC(graphite, steel, Math.max(0, up + 0.6) * 0.3); }, 0);
    hull.pop();
    // the spine behind the canopy and a little air scoop
    hull.push([-1.6, 0.58, 0], along, [0.3, 1, 0.42]); hull.lathe([[0, -1.5], [0.6, -1.1], [0.8, 0], [0.7, 1.0], [0, 1.6]], 20, ivory, 0); hull.pop();
    // side pods with the thrusters, held on by swept struts
    for (const sd of [-1, 1]) {
      hull.push([-1.4, -0.32, sd * 1.62], along, [1, 1, 1]);
      hull.lathe([[0, -2.0], [0.3, -1.9], [0.42, -1.3], [0.44, 0.6], [0.36, 1.5], [0.16, 2.05], [0, 2.2]], 24, (t, ph) => -Math.cos(ph) > 0.2 ? steel : graphite, 0);
      hull.pop();
      trim.quad([-0.4, -0.05, sd * 1.12], [-2.2, -0.12, sd * 1.12], [-2.4, -0.3, sd * 1.5], [-0.8, -0.22, sd * 1.5], steel);
      trim.quad([-0.8, -0.22, sd * 1.5], [-2.4, -0.3, sd * 1.5], [-2.2, -0.12, sd * 1.12], [-0.4, -0.05, sd * 1.12], steel);
      // thruster glow rings at the back of each pod
      glow.push([-3.38, -0.32, sd * 1.62], along, 1); glow.tor([0, 0, 0], 0.27, 0.06, 20, 6, [0.45, 0.9, 1.0, 0.9]); glow.pop();
      trim.push([-3.36, -0.32, sd * 1.62], along, 1); trim.lathe([[0, -0.05], [0.25, -0.03], [0.25, 0.02], [0, 0.05]], 18, dark, 0); trim.pop();
      // headlights in the nose
      glow.sph([3.85, 0.06, sd * 0.5], [0.1, 0.07, 0.1], 10, [1.0, 0.95, 0.8, 0.9]);
      // dive planes at the front
      trim.quad([2.6, 0.0, sd * 0.95], [1.9, 0.0, sd * 0.98], [1.7, 0.0, sd * 1.7], [2.2, 0.0, sd * 1.7], ivory);
      trim.quad([2.2, 0.0, sd * 1.7], [1.7, 0.0, sd * 1.7], [1.9, 0.0, sd * 0.98], [2.6, 0.0, sd * 0.98], graphite);
    }
    // tail: one tall fin and two low ones
    const fin = (a, b, c, d, col) => { trim.quad(a, b, c, d, col); trim.quad(d, c, b, a, col); };
    fin([-3.3, 0.5, 0], [-4.6, 0.3, 0], [-4.9, 1.75, 0], [-4.2, 1.8, 0], ivory);
    fin([-4.2, 1.8, 0], [-4.9, 1.75, 0], [-4.95, 1.86, 0], [-4.25, 1.9, 0], amber);
    for (const sd of [-1, 1]) fin([-3.5, -0.1, sd * 0.55], [-4.5, -0.15, sd * 0.4], [-4.8, -0.55, sd * 1.2], [-4.1, -0.5, sd * 1.25], graphite);
    // the shroud round the propeller
    trim.push([-4.55, 0, 0], along, 1); trim.tor([0, 0, 0], 0.62, 0.09, 28, 8, steel); trim.pop();
    // the propeller (spun when drawn)
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), c2 = Math.cos(a + 0.5), s2 = Math.sin(a + 0.5);
      prop.quad([0, c * 0.08, s * 0.08], [0.06, c2 * 0.08, s2 * 0.08], [0.1, c2 * 0.56, s2 * 0.56], [0, c * 0.56, s * 0.56], steel);
      prop.quad([0, c * 0.56, s * 0.56], [0.1, c2 * 0.56, s2 * 0.56], [0.06, c2 * 0.08, s2 * 0.08], [0, c * 0.08, s * 0.08], steel); }
    prop.sph([0, 0, 0], [0.16, 0.12, 0.12], 10, dark);
    // the cockpit: a seat for your ball under a clear bubble
    trim.push([SEAT[0] - 0.15, 0.32, 0], I3, 1); trim.lathe([[0, 0], [0.52, 0.02], [0.6, 0.22], [0.58, 0.3], [0, 0.3]], 20, dark, 0); trim.pop();
    glass.sph([1.0, 0.62, 0], [1.55, 0.72, 0.78], 22, [0.55, 0.78, 0.9, 0.32], 0);
    // the canopy frame
    trim.push([1.0, 0.6, 0], M4.rotX(Math.PI / 2), [1.55, 0.78, 1]); trim.tor([0, 0, 0], 1.0, 0.035, 36, 6, graphite); trim.pop();
    return { hull: hull.build(gl), trim: trim.build(gl), glass: glass.build(gl), glow: glow.build(gl), prop: prop.build(gl) };
  }
  function model() { return M4.model(D.p, M4.mul3(M4.rotY(-D.hd), M4.mul3(M4.rotZ(D.pitch || 0), M4.rotX(D.roll || 0))), 1); }
  function drawMe(Gx, t) {
    if (!D) return; const g = game(), X = g.rigFor('dretox', build), M = model();
    Gx.flat(0); Gx.objTex(1); Gx.tex(22); Gx.mat(0, 0.25, 0.7); Gx.draw(X.hull, M); Gx.tex(0); Gx.mat(0, 0.2, 0.5); Gx.draw(X.trim, M);
    D.spin = (D.spin || 0) + (0.6 + Math.abs(D.sp) * 0.25) * 0.016;
    Gx.draw(X.prop, M4.mul(M, M4.model([-4.62, 0, 0], M4.rotX(D.spin), 1)));
    Gx.mat(0, 0, 0); Gx.draw(X.glow, M, 1, null, 0.35 + Math.min(1, Math.abs(D.sp) / 120) * 0.65);
    Gx.blend(true); Gx.depthWrite(false); Gx.mat(0, 0.3, 1.4); Gx.draw(X.glass, M, 0.42); Gx.depthWrite(true); Gx.blend(false); Gx.objTex(0);
  }

  // ---------- calling it, getting in and out ----------
  function init(api) { A = api; }
  function ground(x, z) { return game().T.ground(x, z); }
  function call() {
    const g = game(), b = G().body; if (!g) return false;
    if (g.realm || g.cave) { A.showToast('The Dretox only works on a planet\'s lands and seas', 2000); return false; }
    if (typeof Flight !== 'undefined' && (Flight.flying || Flight.inside)) { A.showToast('Get out of your ship first', 1500); return false; }
    if (D) { if (D.st === 'drive') getOut(); return true; }
    const f = g.forward(), hd = Math.atan2(f[1], f[0]), x = b.p[0] + f[0] * 7, z = b.p[2] + f[1] * 7, gy = ground(x, z), wet = gy < SEA - 1.5;
    const y = wet ? SEA + 0.15 : gy + 1.3;
    D = { st: 'arrive', t: 0, hd, p: [x, wet ? y - 6 : y + 22, z], to: [x, y, z], sp: 0, depth: 0, pitch: 0, roll: 0, wet, b0: null, auto: false };
    snd(wet ? 'splash' : 'shipArrive'); return true;
  }
  function getOut() {
    if (!D || D.st !== 'drive') return;
    if (D.depth > 0.6) { D.st = 'surface'; D.auto = false; A.showToast('Coming up to the surface…', 1400); return; }
    leave();
  }
  function leave() {
    const g = game(), b = G().body, side = toW([0.6, 0, -2.6]), gy = ground(side[0], side[2]);
    b.p = [side[0], Math.max(gy, SEA) + 1.2, side[2]]; b.v = [0, 3, 0]; b.tpCool = 0.5; G().me.ship = false;
    g.cam.dist = D.camWas || 6; D.st = 'away'; D.t = 0; engine(0); hud(false); snd('jump');
  }

  // ---------- driving ----------
  function drive(dt, ix, iy, up, down) {
    const g = game(), cam = g.cam, b = G().body, id = G().region || 'berekor';
    let steer = 0, thr = 0; // it only drives itself to your marker
    const mh = markerHere(), m = marker();
    if (D.auto && m && m.region !== id && !D.trip && D.t > 2.5 && !G().seamReq) trip(m); // the marker is in another region: off it goes
    if (D.auto && !D.trip) {
      if (!mh) D.auto = false;
      else { const dx = mh[0] - D.p[0], dz = mh[1] - D.p[2], dist = Math.hypot(dx, dz);
        steer = Math.max(-1, Math.min(1, angTo(D.hd, Math.atan2(dz, dx)) * 1.8)); thr = Math.min(1, Math.max(0.12, dist / 500)) * (1 - Math.min(0.6, Math.abs(steer) * 0.5));
        if (dist < 22) { D.auto = false; thr = 0; D.doneT = D.t; setMarker(null); A.showToast('You\'re at your marker!', 2500); snd('discover'); } }
    }
    if (!D.auto && !D.trip && D.st === 'drive' && D.doneT !== undefined && D.t - D.doneT > 1.6 && Math.abs(D.sp) < 8) { D.doneT = undefined; getOut(); } // there: you hop out
    const turnK = 1.7 / (1 + Math.abs(D.sp) / 160);
    D.hd += steer * turnK * dt * (D.sp < -1 ? -1 : 1);
    const gy = ground(D.p[0], D.p[2]), wet = gy < SEA - 1.5;
    if (wet !== D.wet) { D.wet = wet; snd('splash'); if (!wet) D.depth = 0; }
    let ty;
    if (wet) {
      const maxD = Math.max(0, SEA - gy - 2.6);
      D.depth = Math.max(0, Math.min(maxD, D.depth + ((down ? 1 : 0) - (up ? 1 : 0)) * 16 * dt));
      ty = SEA + 0.15 - D.depth + (D.depth < 0.3 ? Math.sin(D.t * 2.1) * 0.12 : 0);
    } else {
      const f = [Math.cos(D.hd), Math.sin(D.hd)], la = Math.min(40, 6 + Math.abs(D.sp) * 0.2);
      ty = Math.max(gy, ground(D.p[0] + f[0] * la * 0.5, D.p[2] + f[1] * la * 0.5), ground(D.p[0] + f[0] * la, D.p[2] + f[1] * la) - 0.6, SEA) + 1.3;
    }
    const maxS = wet ? (D.depth > 1.2 ? SPEED.deep : SPEED.sea) : SPEED.land, want = thr * maxS;
    D.sp += (want - D.sp) * Math.min(1, dt * (Math.abs(want) > Math.abs(D.sp) ? 0.8 : 1.5));
    const oy = D.p[1]; D.p[1] += (ty - D.p[1]) * Math.min(1, dt * (ty > D.p[1] + 2 ? 10 : 5)); if (!wet) D.p[1] = Math.max(D.p[1], gy + 0.7);
    D.p[0] += Math.cos(D.hd) * D.sp * dt; D.p[2] += Math.sin(D.hd) * D.sp * dt;
    D.pitch += (Math.max(-0.4, Math.min(0.4, Math.atan2((D.p[1] - oy) / Math.max(dt, 1e-3), Math.abs(D.sp) + 6))) - D.pitch) * Math.min(1, dt * 4);
    D.roll += (-steer * 0.32 * Math.min(1, Math.abs(D.sp) / 50) - D.roll) * Math.min(1, dt * 3);
    // the edge of the region: drive on into the next one, with nothing in between
    if (Math.abs(D.p[0]) > LIMIT || Math.abs(D.p[2]) > LIMIT) {
      const X = SOL.across(id, D.p), keep = D, cy = cam.yaw, cp = cam.pitch;
      if (X && X.id && !G().seamReq && A.seam(X.id, X.p, [Math.cos(D.hd) * D.sp, 0, Math.sin(D.hd) * D.sp], { yaw: cy, pitch: cp }, G2 => { D = keep; D.p = [...X.p]; lastG = G2; G2.body.p = toW(SEAT); G2.me.ship = true; G2.game.cam.target = [...G2.body.p]; syncWay(true); })) { D.seaming = true; lastG = null; }
      else { D.p[0] = Math.max(-LIMIT, Math.min(LIMIT, D.p[0])); D.p[2] = Math.max(-LIMIT, Math.min(LIMIT, D.p[2])); D.sp *= 0.3; if (!X || !X.id) { if (!D.edgeT || D.t - D.edgeT > 6) { D.edgeT = D.t; A.showToast('This is the edge of ' + SOL.planetOf(id) + '\'s lands', 2200); } } }
    }
    // the camera follows behind
    const behind = Math.atan2(-Math.cos(D.hd), -Math.sin(D.hd)); cam.yaw += angTo(cam.yaw, behind) * Math.min(1, dt * 1.6);
    cam.dist += (11 + Math.min(6, Math.abs(D.sp) / 30) - cam.dist) * Math.min(1, dt * 2);
    b.p = toW(SEAT); b.v = [0, 0, 0]; g.fpv = null;
    engine(Math.min(1, 0.15 + Math.abs(D.sp) / maxS * 0.85) * 0.7);
  }
  function step(dt, ix, iy, up, down) {
    const g = game(); if (!g) return false;
    if (G() !== lastG) { const was = lastG; lastG = G(); if (D && D.seaming) D.seaming = false; else if (was) { D = null; hud(false); } }
    const now = performance.now(); if (now - (step.wayT || 0) > 500) { step.wayT = now; syncWay(false); }
    if (!D) return false;
    D.t += dt; const b = G().body, ease = x => x * x * (3 - 2 * x);
    if (D.st === 'arrive') { const k = ease(Math.min(1, D.t / 1.4)); D.p[1] = D.p[1] + (D.to[1] - D.p[1]) * Math.min(1, dt * 4); D.pitch = 0.2 * (1 - k);
      if (D.t >= 1.4) { D.st = 'board'; D.t = 0; D.b0 = [...b.p]; snd('jump'); } return false; }
    if (D.st === 'board') { const k = Math.min(1, D.t / 0.9), seat = toW(SEAT); b.p = D.b0.map((v, i) => v + (seat[i] - v) * ease(k)); b.p[1] += Math.sin(k * Math.PI) * 2.4; b.v = [0, 0, 0];
      if (D.t >= 0.95) { D.st = 'drive'; D.t = 0; G().me.ship = true; D.camWas = g.cam.dist; g.cam.pitch = 0.22; g.cam.yaw = Math.atan2(-Math.cos(D.hd), -Math.sin(D.hd)); snd('seat'); hud(true); if (D.goNext) { D.goNext = false; go(); return true; }
        A.showToast(Device.useTouch ? 'The Dretox drives itself. Up and down buttons to rise and dive' : 'The Dretox drives itself. Space to rise, Shift to dive, U to get out', 4000); }
      return true; }
    if (D.st === 'surface') { D.depth = Math.max(0, D.depth - dt * 18); drive(dt, 0, 0, true, false); if (D.depth <= 0.05) leave(); return D.st !== 'away'; }
    if (D.st === 'drive') { if (D.trip && !D.trip.swapped) { D.sp *= 0.9; b.p = toW(SEAT); b.v = [0, 0, 0]; return true; } drive(dt, ix, iy, up, down); return true; }
    if (D.st === 'away') { D.sp = Math.max(D.sp, 20) + dt * 30; D.p[0] += Math.cos(D.hd) * D.sp * dt; D.p[2] += Math.sin(D.hd) * D.sp * dt; if (D.wet) D.p[1] -= dt * 4; else D.p[1] += dt * 14; if (D.t > 3) D = null; return false; }
    return false;
  }
  // ---------- going to another region: a travel screen while the Dretox takes you there ----------
  function tripScreen() {
    let el = document.getElementById('dxTrip'); if (el) return el;
    el = document.createElement('div'); el.id = 'dxTrip';
    el.style.cssText = 'position:fixed;inset:0;z-index:60;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:radial-gradient(ellipse at 50% 60%,#0d2a4a 0%,#06101f 70%);color:#e8f0ff;opacity:0;transition:opacity .35s;font-family:system-ui';
    el.innerHTML = '<div style="width:64px;height:64px;color:#7fd8ff">' + icon('sub', 64) + '</div><div id="dxTripTo" style="font-size:22px;font-weight:800"></div><div id="dxTripSub" style="font-size:13px;opacity:.75"></div><div style="width:min(320px,70vw);height:8px;border-radius:4px;background:rgba(255,255,255,.12);overflow:hidden"><div id="dxTripBar" style="height:100%;width:0;background:linear-gradient(90deg,#3aa9d4,#8fe8ff)"></div></div>';
    document.body.appendChild(el); return el;
  }
  function trip(m) {
    const id = G().region || 'berekor', a = SOL.cell(id), b = SOL.cell(m.region); if (!a || !b) { D.auto = false; return; }
    // you come out a little way before the marker, still driving toward it
    const gx = (b.col - a.col) * 2 * LIMIT + m.x - D.p[0], gz = (b.row - a.row) * 2 * LIMIT + m.z - D.p[2], gl = Math.hypot(gx, gz) || 1, back = Math.min(420, gl * 0.5);
    const np = [Math.max(-LIMIT + 30, Math.min(LIMIT - 30, m.x - gx / gl * back)), 0, Math.max(-LIMIT + 30, Math.min(LIMIT - 30, m.z - gz / gl * back))], hd = Math.atan2(gz, gx);
    const el = tripScreen(), name = (REGIONS[m.region] || {}).name || m.region, t0 = performance.now(), MIN = 3200;
    document.getElementById('dxTripTo').textContent = 'Travelling to ' + name; document.getElementById('dxTripSub').textContent = SOL.planetOf(m.region) + '  ·  ' + (gl / 1000).toFixed(1) + ' km by Dretox';
    el.style.display = 'flex'; requestAnimationFrame(() => { el.style.opacity = 1; }); D.trip = { swapped: false }; snd('warp');
    const keep = D, bar = document.getElementById('dxTripBar');
    const tick = () => {
      const k = Math.min(1, (performance.now() - t0) / MIN); bar.style.width = (k * 100).toFixed(1) + '%';
      if (k > 0.35 && !keep.trip.swapped) { keep.trip.swapped = true; const g = game(), cy = g.cam.yaw, cp = g.cam.pitch;
        const ok = A.seam(m.region, np, [0, 0, 0], { yaw: cy, pitch: cp }, G2 => { D = keep; D.hd = hd; D.p = [...np]; const gy = G2.game.T.ground(np[0], np[2]); D.wet = gy < SEA - 1.5; D.depth = D.wet ? Math.min(D.depth, Math.max(0, SEA - gy - 2.6)) : 0; D.p[1] = D.wet ? SEA + 0.15 - D.depth : gy + 1.3; D.sp = 40; lastG = G2;
          G2.body.p = toW(SEAT); G2.me.ship = true; G2.game.cam.yaw = Math.atan2(-Math.cos(hd), -Math.sin(hd)); G2.game.cam.target = [...G2.body.p]; syncWay(true); });
        if (ok) { keep.seaming = true; lastG = null; } else { keep.trip = null; el.style.opacity = 0; setTimeout(() => { el.style.display = 'none'; }, 400); A.showToast('Couldn\'t get to ' + name, 1800); keep.auto = false; return; } }
      if (k < 1 || (G() && G().seamReq)) { requestAnimationFrame(tick); return; }
      el.style.opacity = 0; setTimeout(() => { el.style.display = 'none'; }, 400); if (D === keep) D.trip = null;
    };
    requestAnimationFrame(tick);
  }
  // the submarine button: off to your marker, or out if you're already riding
  function button() {
    if (D && (D.st === 'drive' || D.st === 'surface')) { getOut(); return; }
    const m = marker(), id = (G() && G().region) || 'berekor';
    if (!m || SOL.planetOf(m.region) !== SOL.planetOf(id)) { A.showToast('Put a marker on the map, then the Dretox takes you there', 2400); if (typeof PlanetMap !== 'undefined') PlanetMap.open(); return; }
    travel();
  }
  function travel() { // from the planet map: get in (calling it if needed) and go to the marker
    if (D && D.st === 'drive') { if (!D.auto) go(); return; }
    if (D && (D.st === 'arrive' || D.st === 'board')) { D.goNext = true; return; }
    if (call() && D) D.goNext = true;
  }
  function go() { // drive yourself to the marker
    if (!D || D.st !== 'drive') return; const m = marker();
    if (!m) { A.showToast('Set a marker on the map first', 1800); return; }
    if (!markerHere()) { A.showToast('Your marker is on another planet', 1800); return; }
    D.auto = true; D.doneT = undefined; A.showToast('Off to your marker in ' + (REGIONS[m.region] || {}).name + '…', 1600); hud(true);
  }

  // ---------- the buttons and the speed display ----------
  function hud(on) {
    const $ = id => document.getElementById(id), out = $('dxOutBtn'), auto = $('dxGoBtn'); if (!out) return;
    out.classList.toggle('hidden', !on); auto.classList.add('hidden');
  }
  function overlay(g2) {
    if (!D || D.st !== 'drive') return; const cv = g2.canvas, tx = cv.width / 2, ty = 70;
    const mh = markerHere(), km = d => d > 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m';
    let line = Math.round(Math.abs(D.sp) * 3.6) + ' km/h  ·  ' + (D.wet ? (D.depth > 0.6 ? Math.round(D.depth) + ' m down' : 'on the sea') : 'over land');
    if (mh) line += '  ·  marker ' + km(Math.hypot(mh[0] - D.p[0], mh[1] - D.p[2]));
    g2.save(); g2.font = '600 13px system-ui'; g2.textAlign = 'center'; const tw = g2.measureText(line).width + 24;
    g2.fillStyle = 'rgba(8,12,20,.55)'; g2.beginPath(); g2.roundRect ? g2.roundRect(tx - tw / 2, ty - 15, tw, 24, 6) : g2.rect(tx - tw / 2, ty - 15, tw, 24); g2.fill(); g2.fillStyle = '#e8f0ff'; g2.fillText(line, tx, ty + 2);
    if (mh) { // a small arrow pointing to the marker
      const a = Math.atan2(mh[1] - D.p[2], mh[0] - D.p[0]) - D.hd; g2.translate(tx, ty + 30); g2.rotate(a + Math.PI / 2);
      g2.fillStyle = '#ffd36a'; g2.strokeStyle = 'rgba(8,12,20,.7)'; g2.lineWidth = 2; g2.beginPath(); g2.moveTo(0, -11); g2.lineTo(8, 8); g2.lineTo(0, 3); g2.lineTo(-8, 8); g2.closePath(); g2.stroke(); g2.fill(); }
    g2.restore();
  }
  function lights(addL) { if (!D) return; addL(toW([5.5, 0, 0.5]), 22, [1.0, 0.93, 0.78]); addL(toW([5.5, 0, -0.5]), 22, [1.0, 0.93, 0.78]); } // headlights (it is always night)
  // the game has one hook for things you ride: share it with the ships
  function wrap(base) {
    if (!D) return base;
    if (wrapped && wrapBase === base) return wrapped; wrapBase = base;
    wrapped = {
      mine: () => !!(base && base.mine()),
      aboard: () => D && (D.st === 'drive' || D.st === 'surface') ? 'Dretox' : base && base.aboard ? base.aboard() : null,
      lights(addL) { if (base) base.lights(addL); lights(addL); },
      draw(Gx, t, c) { if (base) base.draw(Gx, t, c); drawMe(Gx, t); },
      tris(p, r, out) { if (base) base.tris(p, r, out); },
      cam(target, dir, d) { return base && base.cam ? base.cam(target, dir, d) : d; },
      overlay(g2, project) { if (base && base.overlay) base.overlay(g2, project); overlay(g2); },
    };
    return wrapped;
  }
  return { init, call, button, getOut, go, drive: travel, step, wrap, marker, setMarker, markerHere,
    get driving() { return !!(D && (D.st === 'drive' || D.st === 'surface' || D.st === 'board')); }, get out() { return !!D }, get state() { return D; } };
})();
