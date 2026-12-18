// Flying the ships from the hangar (js/ships.js): call one and it lands next to you with its door facing you,
// walk up the ramp, roll onto the pilot seat to fly. Get up (U) to walk about inside, even while it hovers or
// floats in space. Fly straight up and the sky turns to space; fly down into a planet to land on it.
// The owner's little ship (id null) still uses the old code in app.js.
const Flight = (() => {
  let A = null, S = null, pend = null, fadeEl = null, hudOn = false, lastG = null, keep = false;
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = v => Math.hypot(v[0], v[1], v[2]), nz = v => { const l = len(v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const G = () => A && A.G();
  const snd = n => { try { A.Sound.play(n); } catch (e) {} }, engine = l => { try { if (A.Sound.engine) A.Sound.engine(l); } catch (e) {} };
  const game = () => G() && G().game;
  // the ship's own frame: x to the nose, y up, z to the right (the door is on the -z side)
  const toW = (s, q) => { const c = Math.cos(s.hd), n = Math.sin(s.hd); return [s.p[0] + q[0] * c - q[2] * n, s.p[1] + q[1], s.p[2] + q[0] * n + q[2] * c]; };
  const toL = (s, w) => { const c = Math.cos(s.hd), n = Math.sin(s.hd), d = sub(w, s.p); return [d[0] * c + d[2] * n, d[1], -d[0] * n + d[2] * c]; };
  const angTo = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };

  function fade(on, ms = 350) { if (!fadeEl || SOL.on) return; /* the solar system never fades to black */ fadeEl.style.transition = 'opacity ' + ms + 'ms'; fadeEl.style.opacity = on ? 1 : 0; }
  function init(api) {
    A = api;
    fadeEl = document.createElement('div'); fadeEl.id = 'shipFade'; fadeEl.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:40;transition:opacity .35s';
    document.body.appendChild(fadeEl);
  }
  // ---------- where the ground is under the ship ----------
  function groundAt(x, z) {
    const g = game(), R = g.realm;
    if (R && R.kind === 'rift') return riftGround(R, x, z);
    if (R) return -1e9;
    return Math.max(g.T.ground(x, z), SEA);
  }
  function groundUnder(s) { // highest ground under the nose, middle and tail (so long ships don't sink into hills)
    const D = shipDesign(s.id), L = D.L * 0.42; let g = -1e9;
    for (const q of [[0, 0, 0], [L, 0, 0], [-L, 0, 0], [0, 0, D.Wmax], [0, 0, -D.Wmax]]) { const w = toW(s, q); g = Math.max(g, groundAt(w[0], w[2])); }
    return g;
  }
  const inOrbit = () => { const R = game() && game().realm; return !!(R && R.kind === 'orbit'); };

  // ---------- the ship you can walk in: its solid triangles in the world, made when it stops ----------
  function solidify(s) {
    const g = game(), X = g.rigFor('shipx:' + s.id, gl => shipExterior(gl, s.id)), I = g.rigFor('shipi:' + s.id + ':' + s.ver, gl => shipInterior(gl, s.id)), out = [];
    for (const t of X.tris) out.push([toW(s, t[0]), toW(s, t[1]), toW(s, t[2])]);
    for (const t of I.tris) out.push([toW(s, t[0]), toW(s, t[1]), toW(s, t[2])]);
    s.grid = new TriGrid(); s.grid.add(out, { k: 'ship' }); s.gridAt = [...s.p];
  }
  // how far down and how long the ramp must be to reach the ground outside the door (hills fall away)
  function rampFit(s, space) {
    const D = s.D, h = toW(s, [D.door.x, D.door.f ?? D.f, D.door.hz]), out = [Math.sin(s.hd), -Math.cos(s.hd)]; // local -z, out of the door
    // first try a ramp that needs no extra length (steeper, up to about 30 degrees), then the gentlest one that reaches
    if (!space) for (const pick of [1, 0]) for (const a of [0.3, 0.4, 0.5, 0.6, 0.7, 0.8]) { const lim = a === 0.8 ? 34 : 6 + a * 20;
      const dy = Math.sin(a), dh = Math.cos(a);
      for (let l = 0.5; l <= lim; l += 0.5) { const x = h[0] + out[0] * dh * l, z = h[2] + out[1] * dh * l, y = h[1] - dy * l;
        if (y <= groundAt(x, z) + 0.05) { if (!pick || (l <= D.ramp + 0.3 && a <= 0.55)) { s.extFit = Math.max(0, Math.ceil(l - D.ramp)); s.rampOpen = -a; return; } break; } }
    }
    s.extFit = 0; s.rampOpen = -0.04; // in the air (or nothing below): it lies flat like a little deck
  }
  // the ramp as two triangles (it moves, so it's made fresh each frame)
  function rampTris(s) {
    const D = shipDesign(s.id), w = D.door.w + 0.18, L2 = D.ramp + (s.ext || 0), a = s.ramp, dy = Math.sin(a), dz = -Math.cos(a), h = [D.door.x, (D.door.f ?? D.f) + 0.02, D.door.hz - 0.15];
    const P = (x, l) => toW(s, [h[0] + x, h[1] + dy * l, h[2] + dz * l]);
    const a0 = P(-w, 0), a1 = P(w, 0), b0 = P(-w, L2), b1 = P(w, L2); return [[a0, b0, b1], [a0, b1, a1]];
  }

  // ---------- calling a ship ----------
  function call(id) {
    const g = game(); if (!g || !SHIPS[id]) return;
    if (SHIPS[id].space && !inOrbit()) { beamUp(id); return; }
    if (S) { if (S.id === id && S.st !== 'away') { A.showToast('Your ' + SHIPS[id].name + ' is already here', 1500); return; } sendAway(true); }
    const D = shipDesign(id), b = G().body, f0 = g.forward(), side0 = D.halfW(D.door.x, D.door.f ?? D.f) + D.ramp + 7;
    // the door (local x = door.x) lines up with you; the ship stands side-on in front of you,
    // on the flattest ground nearby (on a hillside one end would hang high in the air)
    const place = (da, side) => { const f = [f0[0] * Math.cos(da) - f0[1] * Math.sin(da), f0[0] * Math.sin(da) + f0[1] * Math.cos(da)], hd = Math.atan2(-f[0], f[1]), c = Math.cos(hd), n = Math.sin(hd);
      return { hd, c, n, p: [b.p[0] + f[0] * side - c * D.door.x, 0, b.p[2] + f[1] * side - n * D.door.x] }; };
    let best = place(0, side0);
    if (!inOrbit()) { let bs = 1e9; const L = D.L * 0.45;
      for (const side of [side0, side0 + 8, side0 + 20]) for (const da of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) {
        const P = place(da, side), s0 = { id, hd: P.hd, p: P.p }; let lo = 1e9, hi = -1e9;
        for (const q of [[0, 0, 0], [L, 0, 0], [-L, 0, 0], [L * 0.5, 0, D.Wmax], [-L * 0.5, 0, -D.Wmax], [D.door.x, 0, D.door.hz - D.ramp], [0, 0, D.Wmax]]) { const w = toW(s0, q), y = groundAt(w[0], w[2]); lo = Math.min(lo, y); hi = Math.max(hi, y); }
        const sc = (hi - lo) + Math.abs(da) * 0.6 + (side - side0) * 0.12; if (sc < bs) { bs = sc; best = P; } } }
    const { hd, c, n, p } = best;
    S = { id, st: 'arrive', t: 0, hd, p, v: [0, 0, 0], legs: 0, ramp: Math.PI / 2, ext: 0, thr: 0.7, pitch: 0, roll: 0, ver: 0, cruise: 0, armed: true };
    const gy = inOrbit() ? b.p[1] - D.f + 1 : groundUnder(S) + D.rest;
    S.to = [p[0], gy, p[2]]; S.from = [p[0] - c * (D.L * 3 + 120), gy + 140 + D.L * 1.5, p[2] - n * (D.L * 3 + 120)]; S.p = [...S.from];
    snd('shipArrive'); A.showToast('Here comes your ' + SHIPS[id].name + '!', 1800);
  }
  function sendAway(quiet) {
    if (!S) return; const b = G().body;
    if (S.st === 'fly' || S.inside) { A.showToast('Get out of your ship first', 1500); return false; }
    S.st = 'away'; S.t = 0; S.grid = null; snd('shipTakeoff'); G().me.ship = false; if (!quiet) A.showToast('Bye ship!', 1000); void b; return true;
  }
  // ---------- motherships: too big to land, they wait above your planet and beam you up and down ----------
  function placeAbove(s) { // over the side of your planet that your region is on
    const g = game(), R = g.realmGet('orbit'), name = planetHere(), k = Math.max(0, SPACE_PLANETS.findIndex(q => q.name === name)), P = SPACE_PLANETS[k], regs = regionsOf(name), i = Math.max(0, regs.indexOf(G().region || 'berekor'));
    const lng = i / Math.max(1, regs.length) * Math.PI * 2 + 0.4, dir = nz([Math.cos(lng) * 0.55, 0.84, Math.sin(lng) * 0.55]), D = shipDesign(s.id);
    s.p = P.at.map((v, j) => v + dir[j] * (P.r + D.L * 0.7 + 500)); s.hd = lng + Math.PI / 2; return R;
  }
  function beamUp(id) {
    if (S && S.id !== id) { if (S.st === 'fly' || S.inside) { A.showToast('Get out of your ship first', 1500); return; } S = null; }
    fade(true, 450); snd('beamUp');
    setTimeout(() => { const g = game(); if (!g) return; const b = G().body;
      G().spaceFrom = { region: G().region || 'berekor', x: b.p[0], z: b.p[2] };
      if (!S) S = { id, st: 'parked', t: 0, hd: 0, p: [0, 0, 0], v: [0, 0, 0], legs: 0, ramp: Math.PI / 2, ext: 0, thr: 0, pitch: 0, roll: 0, ver: 0, cruise: 0, armed: true, D: shipDesign(id) };
      const R = placeAbove(S), D = S.D, e = D.rooms.find(r => r.entry) || D.rooms[0]; S.st = 'parked'; S.v = [0, 0, 0]; g.realm = R; solidify(S);
      b.p = toW(S, D.spawn || [(e.x0 + e.x1) / 2, D.f + 1, 0]); b.v = [0, 0, 0]; b.tpCool = 1; S.inside = true; S.ride = null; g.cam.dist = 7; g.cam.pitch = 0.25; g.cam.yaw = Math.atan2(Math.cos(S.hd), Math.sin(S.hd));
      A.banner(SHIPS[id].name, 'Beamed aboard!', D.decks ? 'You are on the Command deck. Roll onto a belt in the lift room to pick a deck, or out an airlock to float in space.' : 'Walk to the bridge and roll onto the seat to fly. Walk out the door to float in space.', 5000); fade(false, 900); }, 480);
  }
  function nearPlanet() { if (!S) return -1; let best = -1, bd = 1e9; SPACE_PLANETS.forEach((P, k) => { if (!P.at) return; const d = len(sub(S.p, P.at)) / P.r; if (d < bd) { bd = d; best = k; } }); return bd < 2.2 + S.D.L / 2000 ? best : -1; }
  function beamDown() {
    if (!S || !S.inside || !inOrbit()) return; const k = nearPlanet(); if (k < 0) { A.showToast('Fly close to a planet to beam down to it', 2000); return; }
    const P = SPACE_PLANETS[k], regs = regionsOf(P.name); if (!regs.length) { A.showToast(P.name + ' is not ready to land on yet', 2000); return; }
    const away = sub(S.p, P.at), lng = Math.atan2(away[2], away[0]) - 0.4, n = regs.length, id = regs[((Math.round(lng / (Math.PI * 2) * n) % n) + n) % n];
    fade(true, 450); snd('beamDown');
    setTimeout(() => { const g = game(); if (!g) return;
      if (id === (G().region || 'berekor')) { const f = G().spaceFrom && G().spaceFrom.region === id ? G().spaceFrom : { x: 0, z: 12 }, b = G().body; g.realm = null; S.inside = false; b.p = [f.x, Math.max(g.T.ground(f.x, f.z), SEA) + 2, f.z]; b.v = [0, 0, 0]; b.tpCool = 1; g.cam.dist = 6; fade(false, 900); A.banner(P.name, REGIONS[id].name, 'Call your ship from the hangar to beam back up', 3500); return; }
      const was = S; S = null; if (!A.travel(id, null)) { S = was; fade(false); return; } setTimeout(() => fade(false, 1200), 1800); }, 480);
  }
  // ---------- sitting down and getting up ----------
  function sit() {
    const g = game(); S.st = 'fly'; S.t = 0; S.grid = null; S.inside = false; G().me.ship = S.id; S.camWas = g.cam.dist; g.cam.dist = Math.max(9, S.D.L * 1.25); g.cam.pitch = 0.18; g.cam.yaw = Math.atan2(-Math.cos(S.hd), -Math.sin(S.hd));
    snd('seat'); A.showToast('Flying! Steer with the camera, W/joystick to go, jump to climb, Shift to drop, U to get up', 4500);
  }
  function getUp() {
    if (!S || S.st !== 'fly') return; const g = game(), alt = S.p[1] - S.D.rest - groundUnder(S);
    if (!g.realm && alt < 300 && alt > 2) { S.st = 'landing'; A.showToast('Landing…', 1200); return; }
    if (g.realm && g.realm.kind === 'rift' && alt < 300 && alt > 2) { S.st = 'landing'; A.showToast('Landing…', 1200); return; }
    standUp();
  }
  function standUp() {
    const g = game(), b = G().body, D = S.D; S.st = 'parked'; S.v = [0, 0, 0]; S.pitch = 0; S.roll = 0; S.thr = 0; S.armed = false; G().me.ship = false; engine(0);
    g.cam.dist = S.camWas || 6; g.cam.pitch = 0.3; solidify(S);
    b.p = toW(S, [D.seat[0] - 1.9, D.seat[1] + 0.6, 0]); b.v = [0, 0, 0]; b.tpCool = 1; S.inside = true;
    A.showToast(inOrbit() ? 'Walk out the door to float in space. Roll onto the seat to fly again' : 'Walk about your ship. Roll onto the seat to fly again', 3000);
  }

  // ---------- going to space and down to planets ----------
  const planetHere = () => (REGIONS[G().region || 'berekor'] || {}).planet || 'Nautara';
  const regionsOf = name => Object.keys(REGIONS).filter(r => REGIONS[r].planet === name && REGIONS[r].built);
  function goSpace() {
    S.busy = true; fade(true);
    setTimeout(() => { const g = game(); if (!g || !S) return;
      const R = g.realmGet('orbit'), name = planetHere(), k = Math.max(0, SPACE_PLANETS.findIndex(q => q.name === name)), P = SPACE_PLANETS[k], regs = regionsOf(name), i = Math.max(0, regs.indexOf(G().region || 'berekor'));
      const lng = i / Math.max(1, regs.length) * Math.PI * 2 + 0.4, dir = nz([Math.cos(lng) * 0.55, 0.84, Math.sin(lng) * 0.55]);
      G().spaceFrom = { region: G().region || 'berekor', x: S.p[0], z: S.p[2] };
      S.p = P.at.map((v, j) => v + dir[j] * (P.r + 320)); S.hd = lng + Math.PI / 2; S.v = dir.map(v => v * 60); S.pitch = 0; g.realm = R;
      G().body.p = [...S.p]; g.cam.yaw = Math.atan2(-Math.cos(S.hd), -Math.sin(S.hd)); g.cam.pitch = 0.32;
      A.banner('Outer space', 'You flew off ' + P.name + '!', 'Fly down into a planet to land on it. Somewhere out here is the Rip…', 5000); snd('spaceEnter');
      if (A.prog.mark('space', 'orbit')) setTimeout(() => { A.prog.give(500); A.prog.save(); A.showToast('First time in space! +' + A.coinsX(500) + ' coins', 3000); A.Sound.play('coin'); }, 1500);
      fade(false, 700); S.busy = false; }, 380);
  }
  function enterPlanet(k) {
    const P = SPACE_PLANETS[k], regs = regionsOf(P.name), away = sub(S.p, P.at), al = len(away);
    const push = msg => { S.p = P.at.map((v, j) => v + away[j] / al * P.r * 1.2); S.v = away.map(v => v / al * 40); game().shake = 0; A.showToast(msg, 2500); };
    if (!regs.length) { push(P.name + ' is not ready to land on yet'); return; }
    const lng = Math.atan2(away[2], away[0]) - 0.4, n = regs.length, i = ((Math.round(lng / (Math.PI * 2) * n) % n) + n) % n, id = regs[i];
    S.busy = true; fade(true, 500);
    setTimeout(() => {
      const g = game(); if (!g || !S) return;
      if (id === (G().region || 'berekor')) { // the region you are already in: just drop back into its sky
        const f = G().spaceFrom && G().spaceFrom.region === id ? G().spaceFrom : { x: G().body.p[0], z: G().body.p[2] };
        g.realm = null; S.p = [f.x, 1400, f.z]; S.v = [0, -60, 0]; G().body.p = [...S.p]; g.cam.pitch = 0.45; g.shake = 0; S.busy = false; fade(false, 900);
        A.banner('Welcome back to ' + P.name, REGIONS[id].name, 'Fly down to land', 3500); A.Sound.play('tp'); return;
      }
      pend = { id: S.id, ver: S.ver, region: id, planet: P.name, first: A.prog.mark('planets', P.name), at: performance.now() };
      const was = S; S = null; G().me.ship = false;
      if (!A.travel(id, null)) { S = was; pend = null; S.busy = false; fade(false); push('You can\'t land there yet'); }
    }, 520);
  }
  function arrived() { // after travelling down to a planet: you come out of the clouds still flying
    const g = game(), b = G().body, p = pend; pend = null;
    S = { id: p.id, st: 'fly', t: 0, hd: 0, p: [b.p[0], 1400, b.p[2]], v: [0, -70, 0], legs: 0, ramp: Math.PI / 2, ext: 0, thr: 0.4, pitch: 0, roll: 0, ver: p.ver, cruise: 0, armed: true, D: shipDesign(p.id) };
    G().me.ship = S.id; S.camWas = 6; g.cam.dist = Math.max(9, S.D.L * 1.25); g.cam.pitch = 0.45; b.p = [...S.p]; b.v = [0, 0, 0];
    A.banner('You landed on ' + p.planet, REGIONS[p.region].name, 'Fly down to the ground. Press U to get up once you land', 4500); A.Sound.play('discover'); fade(false, 1200);
    if (p.first) setTimeout(() => { A.prog.give(750); A.prog.save(); A.showToast('First visit to ' + p.planet + ' from space! +' + A.coinsX(750) + ' coins', 3000); }, 2500);
  }
  function warp(to) { // through the Rip and back
    S.busy = true; fade(true, 300); snd('warp'); const g0 = game(); g0.shake = 1.2;
    setTimeout(() => { const g = game(); if (!g || !S) return;
      if (to === 'rift') { const R = g.realmGet('rift'); g.realm = R; S.p = [...R.start]; S.hd = -Math.PI / 2; S.v = [0, 0, -60];
        A.banner('The Prism Reach', 'You went through the Rip!', 'Land on the shapes, or on Tessaron, the cube planet. The tear behind you goes back.', 6000); A.Sound.play('discover');
        if (A.prog.mark('space', 'rift')) setTimeout(() => { A.prog.give(1500); A.prog.save(); A.showToast('You found the Rip! +' + A.coinsX(1500) + ' coins', 3500); A.Sound.play('coin'); }, 2000); }
      else { const R = g.realmGet('orbit'), n = nz([-RIP.p[0], 0, -RIP.p[2]]); g.realm = R; S.p = R.ripP.map((v, j) => v + n[j] * (RIP.r * 2.2)); S.hd = Math.atan2(n[2], n[0]); S.v = n.map(v => v * 80); A.banner('Outer space', 'Back through the Rip', '', 3000); A.Sound.play('tp'); }
      G().body.p = [...S.p]; g.cam.yaw = Math.atan2(-Math.cos(S.hd), -Math.sin(S.hd)); g.cam.pitch = 0.15; g.shake = 0; S.busy = false; fade(false, 900); }, 320);
  }

  // ---------- the solar system: no fades, the same view on both sides ----------
  const camDir = g => { const c = g.cam; return [Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch), Math.cos(c.yaw) * Math.cos(c.pitch)]; };
  const setCamDir = (g, d) => { g.cam.yaw = Math.atan2(d[0], d[2]); g.cam.pitch = Math.asin(Math.max(-1, Math.min(1, d[1]))); };
  function shipFrame(map) { // the ship's nose, velocity and the camera turned by map (a 3x3 rotation)
    const g = game(), nose = M4.apply3(map, [Math.cos(S.hd), 0, Math.sin(S.hd)]), cd = M4.apply3(map, camDir(g));
    S.v = M4.apply3(map, S.v); S.hd = Math.atan2(nose[2], nose[0]); setCamDir(g, cd);
    const up = M4.apply3(map, [0, 1, 0]); g.camUp = up; // the horizon stays where it was, then slowly levels out
    const n = nz(nose), u0 = nz([-n[0] * n[1], 1 - n[1] * n[1], -n[2] * n[1]]), u1 = nz(sub(up, n.map(v => v * (up[0] * n[0] + up[1] * n[1] + up[2] * n[2]))));
    S.roll = Math.atan2((u0[1] * u1[2] - u0[2] * u1[1]) * n[0] + (u0[2] * u1[0] - u0[0] * u1[2]) * n[1] + (u0[0] * u1[1] - u0[1] * u1[0]) * n[2], u0[0] * u1[0] + u0[1] * u1[1] + u0[2] * u1[2]);
  }
  function toSpace() {
    const g = game(), id = G().region || 'berekor', W = SOL.surfToSpace(id, S.p[0], S.p[1], S.p[2]); if (!W) return;
    G().spaceFrom = { region: id, x: S.p[0], z: S.p[2] };
    g.realm = g.realmGet('orbit'); S.p = [...W.p]; shipFrame(W.B); G().body.p = [...S.p]; g.cam.target = [...S.p]; S.reentry = W.k;
    snd('spaceEnter'); A.showToast('Space! Fly to another planet, Vaelor the gas giant, or back down', 3500);
    if (A.prog.mark('space', 'orbit')) setTimeout(() => { A.prog.give(500); A.prog.save(); A.showToast('First time in space! +' + A.coinsX(500) + ' coins', 3000); A.Sound.play('coin'); }, 1500);
  }
  function toPlanet(k) {
    const P = SPACE_PLANETS[k], g = game(), at = SOL.spaceToSurf(k, S.p);
    if (!at.region) { // over the day side (or off the edge of its lands): no ground to come down to
      const n = nz(sub(S.p, P.at)); S.p = P.at.map((v, i) => v + n[i] * (P.r + SOL.HAND + 40)); const vr = S.v[0] * n[0] + S.v[1] * n[1] + S.v[2] * n[2]; if (vr < 0) S.v = S.v.map((v, i) => v - n[i] * vr * 1.3);
      const now = performance.now(); if (now - (S.dayT || 0) > 5000) { S.dayT = now; A.showToast(regionsOfP(P.name).length ? P.name + '\'s lands are all on its night side. Fly round to the dark side to come down.' : P.name + ' has no land to come down to yet', 4000); }
      return;
    }
    const W = SOL.surfToSpace(at.region, at.x, at.alt, at.z), BT = [W.B[0], W.B[3], W.B[6], W.B[1], W.B[4], W.B[7], W.B[2], W.B[5], W.B[8]];
    const first = A.prog.mark('planets', P.name);
    if (at.region === (G().region || 'berekor')) { g.realm = null; S.p = [at.x, at.alt, at.z]; shipFrame(BT); G().body.p = [...S.p]; g.cam.target = [...S.p]; snd('reentry'); A.showToast(P.name + ' · ' + REGIONS[at.region].name, 3000); }
    else { const was = S; shipFrame(BT); const v = S.v, cy = g.cam.yaw, cp = g.cam.pitch, up = g.camUp; S.busy = true; keep = true;
      if (!A.seam(at.region, [at.x, at.alt, at.z], v, { yaw: cy, pitch: cp }, G2 => { S = was; S.busy = false; S.p = [at.x, at.alt, at.z]; G2.body.p = [...S.p]; G2.me.ship = S.id; G2.game.realm = null; G2.game.camUp = up; G2.game.cam.target = [...S.p]; snd('reentry'); })) { keep = false; S.busy = false; } }
    if (first) setTimeout(() => { A.prog.give(750); A.prog.save(); A.showToast('First visit to ' + P.name + ' from space! +' + A.coinsX(750) + ' coins', 3000); }, 2500);
  }
  const regionsOfP = name => SOL.regionsOf(name);
  function seamEdge() { // flew off the edge of the region: carry on into the next one
    const id = G().region || 'berekor', X = SOL.across(id, S.p); if (!X || !X.id) return false;
    const was = S, np = X.p, g = game(), cy = g.cam.yaw, cp = g.cam.pitch; S.busy = true; keep = true;
    if (!A.seam(X.id, np, S.v, { yaw: cy, pitch: cp }, G2 => { S = was; S.busy = false; S.p = [...np]; G2.body.p = [...np]; G2.me.ship = S.id; G2.game.cam.target = [...np]; })) { keep = false; S.busy = false; return false; }
    return true;
  }

  // ---------- flying ----------
  function fly(dt, ix, iy, up, down) {
    const g = game(), R = g.realm, cam = g.cam, D = S.D, b = G().body, SP = SHIPS[S.id].speed, space = !!(R && R.kind === 'orbit');
    cam.yaw -= ix * dt * 1.3 / (1 + D.L / 160);
    const want = Math.atan2(-Math.cos(cam.yaw), -Math.sin(cam.yaw)), turn = Math.max(-1, Math.min(1, angTo(S.hd, want) * 2)) * (1.6 / (1 + D.L / 120));
    S.hd += turn * dt;
    const thr = Math.max(-0.4, -iy), pa = Math.max(-0.9, Math.min(0.9, -(cam.pitch - 0.18) * 1.2)), nose = [Math.cos(S.hd) * Math.cos(pa), Math.sin(pa), Math.sin(S.hd) * Math.cos(pa)];
    let mult = 1;
    if (!R) mult = SOL.on ? 1 + 5 * ss(150, 1100, S.p[1]) + 10 * ss(1100, SOL.HAND, S.p[1]) : 1 + 5 * ss(150, 1100, S.p[1]);
    else if (space) { S.cruise = thr > 0.6 ? Math.min(1, S.cruise + dt / 4) : Math.max(0, S.cruise - dt); mult = 6 * (1 + 2 * S.cruise); }
    let sp = SP * mult;
    if (space && SOL.on) { // far from everything you can go very fast; it slows you down as you come near something
      let dm = len(sub(S.p, R.sunAt)) - SUN_R; for (const P of SPACE_PLANETS) if (P.at) dm = Math.min(dm, Math.abs(len(sub(S.p, P.at)) - P.r)); const gd = len(sub(S.p, SOL.giantAt())) - SOL.GG.r; dm = Math.min(dm, Math.abs(gd));
      sp *= 1 + Math.min(40, Math.max(0, dm - 3000) / 2500) * (0.3 + S.cruise * 0.7); if (gd < 0) sp = SP * (2.5 + 6 * S.cruise) * (1 - 0.6 * SOL.giantDepth(S.p)); }
    else if (space) for (const P of SPACE_PLANETS) if (P.at) { const ds = len(sub(S.p, P.at)) - P.r; sp = Math.min(sp, Math.max(SP * 1.5, ds * 0.9)); }
    const vy = ((up ? 1 : 0) - (down ? 1 : 0)) * SP * 0.55 * (R ? 1 : 1 + 2.5 * ss(150, 1100, S.p[1]) + (SOL.on ? 12 * ss(1100, SOL.HAND, S.p[1]) : 0));
    const tv = [nose[0] * thr * sp, nose[1] * thr * sp + vy, nose[2] * thr * sp], k = Math.min(1, dt * (space ? 1.2 : 1.8));
    S.v = S.v.map((v, i) => v + (tv[i] - v) * k);
    for (let i = 0; i < 3; i++) S.p[i] += S.v[i] * dt;
    S.thr += (Math.max(Math.abs(thr), up ? 0.5 : 0, 0.12) - S.thr) * Math.min(1, dt * 3);
    S.pitch += (Math.max(-0.5, Math.min(0.5, Math.atan2(S.v[1], Math.hypot(S.v[0], S.v[2]) + 8) * 0.8)) - S.pitch) * Math.min(1, dt * 3);
    S.roll += (Math.max(-0.6, Math.min(0.6, -turn * 0.35 * Math.min(1, Math.hypot(S.v[0], S.v[2]) / 30))) - S.roll) * Math.min(1, dt * 2.5);
    // the ground: legs come down near it, and you settle on it
    if (!R || R.kind === 'rift') {
      const gy = groundUnder(S), alt = S.p[1] - D.rest - gy;
      S.legs += ((alt < 45 ? 1 : 0) - S.legs) * Math.min(1, dt * 2);
      if (alt < 0) { S.p[1] = gy + D.rest; if (S.v[1] < 0) S.v[1] = 0; if (Math.hypot(S.v[0], S.v[2]) < 4 && !thr) { S.v[0] *= 0.8; S.v[2] *= 0.8; } S.pitch *= 0.8; S.roll *= 0.8; }
    } else S.legs += (0 - S.legs) * Math.min(1, dt * 2);
    if (!R && SOL.on) { // the solar system: fly off the edge into the next region, or up into space, with nothing in between
      if (Math.abs(S.p[0]) > LIMIT || Math.abs(S.p[2]) > LIMIT) { if (!S.busy && !seamEdge()) { S.p[0] = Math.max(-LIMIT, Math.min(LIMIT, S.p[0])); S.p[2] = Math.max(-LIMIT, Math.min(LIMIT, S.p[2])); } }
      if (S.p[1] > SOL.HAND * 0.35 && !S.hint) { S.hint = 1; A.showToast('Keep climbing to reach space!', 2500); }
      if (S.p[1] >= SOL.HAND && !S.busy) toSpace();
    } else if (!R) { // edges of the world, and up into space
      S.p[0] = Math.max(-LIMIT, Math.min(LIMIT, S.p[0])); S.p[2] = Math.max(-LIMIT, Math.min(LIMIT, S.p[2]));
      if (S.p[1] > 900 && !S.hint) { S.hint = 1; A.showToast('Keep climbing to reach space!', 2500); }
      if (S.p[1] >= 1460 && !S.busy) goSpace();
      S.p[1] = Math.min(S.p[1], 1490);
    } else if (space) spaceRules(dt);
    else if (R.kind === 'rift') { if (len(sub(S.p, R.backP)) < RIFT_BACK.r * 1.4 && !S.busy) warp('orbit'); clampRealm(R); }
    b.p = [...S.p]; b.v = [0, 0, 0]; g.fpv = null; engine(Math.min(1, S.thr) + (S.cruise || 0) * 0.5);
  }
  function clampRealm(R) { const o = R.o, h = R.half; S.p[0] = Math.max(o[0] - h[0] + 50, Math.min(o[0] + h[0] - 50, S.p[0])); S.p[2] = Math.max(o[2] - h[0] + 50, Math.min(o[2] + h[0] - 50, S.p[2])); S.p[1] = Math.max(o[1] - h[1] + 50, Math.min(o[1] + h[1] - 50, S.p[1])); }
  function spaceRules(dt) {
    const g = game(), R = g.realm, now = performance.now(); clampRealm(R);
    // the sun pushes you back
    const ds = sub(S.p, R.sunAt), dl = len(ds); if (dl < SUN_R * 1.3) { S.p = R.sunAt.map((v, i) => v + ds[i] / dl * SUN_R * 1.3); S.v = ds.map(v => v / dl * 80); if (now - (S.hotT || 0) > 2500) { S.hotT = now; A.fx('ouch', 'Too hot! Fly away from the sun'); } }
    // diving into a planet: fire and shaking, then you're through the clouds
    let shake = 0;
    SPACE_PLANETS.forEach((P, k) => { if (!P.at || S.busy) return; const d = len(sub(S.p, P.at)), q = SOL.on ? 1 + (d - P.r - SOL.HAND) / 20000 : d / P.r;
      if (q > 1.2 && S.reentry === k) S.reentry = -1;
      if (q < 1.12 && S.reentry !== k) { S.reentry = k; snd('reentry'); }
      if (q < 1.12) { shake = Math.max(shake, ss(1.12, 1.04, q)); const n = S.v, sp = len(n); if (sp > 20 && Math.random() < 0.9) { const fw = n.map(v => v / sp), at = S.p.map((v, i) => v + fw[i] * S.D.L * 0.55); for (let j = 0; j < 3; j++) g.fx.emit(at.map(v => v + (Math.random() - 0.5) * S.D.Wmax * 2), { v: fw.map(v => -v * 30 + (Math.random() - 0.5) * 8), life: 0.5, size: S.D.Wmax * (0.8 + Math.random()), col: Math.random() < 0.5 ? [1, 0.55, 0.15] : [1, 0.85, 0.4], a: 0.8, shape: 20, drag: 1, grow: 1.5 }); } }
      if (SHIPS[S.id].space && q < 1.15) { const n = nz(sub(S.p, P.at)); S.p = P.at.map((v, i) => v + n[i] * (SOL.on ? P.r + SOL.HAND + 3000 : P.r * 1.15)); S.v = n.map(v => v * 20); if (now - (S.bigT || 0) > 4000) { S.bigT = now; A.showToast('Too big to land! Get up and tap Beam down to visit ' + P.name, 3500); } return; }
      if (SOL.on) { if (!S.busy && len(sub(S.p, P.at)) - P.r < SOL.HAND) toPlanet(k); return; }
      if (q < 1.03) enterPlanet(k); });
    if (SOL.on && SOL.insideGiant(S.p)) { const dg = SOL.giantDepth(S.p); g.shake = Math.max(g.shake || 0, 0.15 + dg * 0.5); if (Math.random() < 0.5) { const fw = nz(S.v), at = S.p.map((v, i) => v + fw[i] * (30 + Math.random() * 60) + (Math.random() - 0.5) * 60); g.fx.emit(at, { v: fw.map(v => -v * 20), life: 1.2, size: 8 + Math.random() * 14, col: Math.random() < 0.5 ? [0.85, 0.7, 0.5] : [0.6, 0.45, 0.32], a: 0.35, shape: 20, drag: 0.5, grow: 2 }); }
      if (!S.inGas) { S.inGas = true; A.showToast('Inside Vaelor: nothing but gas, all the way down', 3500); } } else if (S) S.inGas = false;
    g.shake = Math.max(g.shake || 0, shake * 1.4);
    if (!S.busy && len(sub(S.p, R.ripP)) < RIP.r * 0.9) warp('rift');
  }

  // ---------- each frame ----------
  // returns true while the ship is holding the ball (flying), so normal rolling is skipped
  function step(dt, ix, iy, up, down) {
    const g = game(); if (!g) return false;
    if (G() !== lastG) { lastG = G(); if (!pend && !keep) { S = null; } keep = false; }
    if (pend) { if (G().entered && G().body && (G().region || 'berekor') === pend.region && performance.now() - pend.at > 1500) arrived(); else return false; }
    if (!S) { hudOn = false; return false; }
    S.D = S.D || shipDesign(S.id); S.t += dt; const D = S.D, b = G().body, ease = x => x * x * (3 - 2 * x);
    if (S.st === 'arrive') { const k = ease(Math.min(1, S.t / 4.2)); S.p = S.from.map((v, i) => v + (S.to[i] - v) * k); S.legs = ss(0.55, 0.9, k); S.thr = 0.8 - 0.6 * k; S.pitch = -0.15 * (1 - k); if (S.t >= 4.2) { S.st = 'parked'; S.thr = 0; solidify(S); snd('shipLand'); } }
    if (S.st !== 'parked') { S.ramp += Math.min(dt * 1.6, (D.rampShut ?? Math.PI / 2) - S.ramp); if (S.ramp > Math.PI / 2 - 0.3) S.ext = Math.max(0, S.ext - dt * 6); }
    if (S.st === 'arrive') {} else if (S.st === 'fly') { fly(dt, ix, iy, up, down); hudOn = true; return true; }
    else if (S.st === 'landing') { const gy = groundUnder(S) + D.rest; S.v = [0, Math.max(-40, -(S.p[1] - gy) * 1.5 - 3), 0]; S.p[1] = Math.max(gy, S.p[1] + S.v[1] * dt); S.legs += (1 - S.legs) * Math.min(1, dt * 2); S.thr = 0.3; S.pitch *= 0.9; S.roll *= 0.9; b.p = [...S.p]; b.v = [0, 0, 0];
      if (S.p[1] - gy < 0.05) { S.p[1] = gy; standUp(); snd('shipLand'); } hudOn = true; return true; }
    else if (S.st === 'away') { S.ramp += ((D.rampShut ?? Math.PI / 2) - S.ramp) * Math.min(1, dt * 4); S.legs = Math.max(0, S.legs - dt); S.thr = 0.9; const k = 1 + D.L / 60; S.p[1] += dt * 30 * k * Math.min(1, S.t); S.p[0] += Math.cos(S.hd) * dt * 60 * k * S.t; S.p[2] += Math.sin(S.hd) * dt * 60 * k * S.t; if (S.t > 5) S = null; hudOn = false; return false; }
    hudOn = false;
    if (S.st === 'parked') {
      if (!b.p.every(isFinite) || !b.v.every(isFinite)) { b.p = S.goodP ? [...S.goodP] : toW(S, [D.door.x, (D.door.f ?? D.f) + 1, D.door.hz - D.ramp - 3]); b.v = [0, 0, 0]; } else S.goodP = [...b.p]; // never lose the ball
      const q = toL(S, b.p), inside = shipInside(D, q); S.inside = inside; S.thr += (0 - S.thr) * Math.min(1, dt * 2);
      // the ramp opens when you come close (on the ground it reaches down to the ground; in the air it lies flat)
      const door = toW(S, [D.door.x, D.door.f ?? D.f, D.door.hz]), dd = len(sub(b.p, door)), R = g.realm;
      const rk = S.p.map(Math.round).join(',') + ':' + S.hd.toFixed(2); if (S.rampKey !== rk) { S.rampKey = rk; rampFit(S, R && R.kind === 'orbit'); }
      const near = dd < Math.max(14, D.ramp + S.extFit + 9), want = near ? S.rampOpen : (D.rampShut ?? Math.PI / 2); if (near !== !!S.rampWas) { S.rampWas = near; snd(near ? 'rampOpen' : 'rampClose'); } S.ramp += Math.max(-dt * 1.4, Math.min(dt * 1.4, want - S.ramp));
      { const te = S.ramp < 1.25 ? S.extFit : 0; S.ext += Math.max(-dt * 6, Math.min(dt * 6, te - S.ext)); } // the extra length slides out once the ramp is down
      // motherships: roll onto a lift belt and it carries you into the glass shaft and up or down to that deck
      if (D.lifts && (S.ride || inside)) { if (ride(dt, q, b)) return true; }
      // roll onto the seat to fly (after you have stepped off it once)
      const sd = Math.hypot(q[0] - D.seat[0], q[2] - D.seat[2]);
      if (sd > 1.5) S.armed = true;
      if (S.armed && inside && sd < 1.15 && q[1] < D.seat[1] + 2.2 && q[1] > D.seat[1] - 0.5) { sit(); return true; }
      // floating away in space: a line pulls you back to your ship
      if (R && R.kind === 'orbit' && !inside) { const to = sub(S.p, b.p), tl = len(to); if (tl > 600) { const k = (tl - 600) * 0.02; b.v = b.v.map((v, i) => v + to[i] / tl * k); if (!S.tetherT || performance.now() - S.tetherT > 4000) { S.tetherT = performance.now(); A.showToast('Your safety line pulls you back to your ship', 2000); snd('tether'); } } }
    }
    return false;
  }
  function ride(dt, q, b) {
    const D = S.D, Lf = D.lifts;
    if (!S.ride) { const k = stationDeck(D, q[1]), f = D.decks[k].f; if (q[1] > f + 1.4 || q[2] > Lf.z0 || q[2] < Lf.z1) return false;
      const j = Lf.lanes.findIndex(x => Math.abs(q[0] - x) < 0.85); if (j < 0 || j === k) return false;
      S.ride = { j, k, ph: 0, y: q[1] - f, p: [...q] }; snd('beamUp'); A.showToast('Going to deck ' + (j + 1) + ', ' + D.decks[j].name, 1800); }
    const R = S.ride, x = Lf.lanes[R.j], p = R.p, to = D.decks[R.j].f + R.y, mv = (v, t, sp) => v + Math.max(-sp * dt, Math.min(sp * dt, t - v));
    if (R.ph === 0) { p[0] = mv(p[0], x, 2); p[2] = mv(p[2], Lf.zs, 3.2); if (Math.abs(p[2] - Lf.zs) < 0.01 && Math.abs(p[0] - x) < 0.01) R.ph = 1; } // along the belt into the shaft
    else if (R.ph === 1) { R.v = Math.min(9, (R.v || 0) + dt * 6); p[1] = mv(p[1], to, Math.max(1.2, Math.min(R.v, Math.abs(to - p[1]) * 1.6 + 1.2))); if (Math.abs(p[1] - to) < 0.01) { R.ph = 2; snd('rampOpen'); } } // up or down the shaft
    else { p[2] = mv(p[2], Lf.z0 + 1.2, 3.2); if (Math.abs(p[2] - (Lf.z0 + 1.2)) < 0.01) { S.ride = null; b.p = toW(S, p); b.v = toW(S, [0, 0, 1.5]).map((v, i) => v - S.p[i]); b.tpCool = 0.3; return true; } } // and out the other end
    b.p = toW(S, p); b.v = [0, 0, 0]; return true;
  }
  // extra settings for rolling about: no gravity out in space, normal gravity inside your ship
  function opts() { const g = game(); if (!g) return {}; const R = g.realm, inside = !!(S && S.st === 'parked' && S.inside); return { inShip: inside, eva: !!(R && R.kind === 'orbit' && !inside) }; }

  // ---------- hooks the game calls while drawing ----------
  const hook = {
    mine: () => !!(S && (S.st === 'fly' || S.st === 'landing')),
    aboard: () => S && ((S.st === 'parked' && S.inside) || S.st === 'fly' || S.st === 'landing') ? SHIPS[S.id].name : null,
    model() { return M4.model(S.p, M4.mul3(M4.rotY(-S.hd), M4.mul3(M4.rotZ(S.pitch || 0), M4.rotX(S.roll || 0))), 1); },
    lights(addL) { if (!S) return; const b = G().body; if (len(sub(b.p, S.p)) > S.D.L + 60) return; const ly = toL(S, b.p)[1]; for (const l of S.D.lights) if (!S.D.decks || Math.abs(l.p[1] - ly) < 7) addL(toW(S, l.p), l.r, l.c); }, // on a mothership, only the lights of your deck
    draw(Gx, t, c) { if (Flight.ghost) Flight.ghost(Gx, S); if (!S || !S.D) return; const b = G().body, near = len(sub(b.p, S.p)) < S.D.L + 40;
      game().drawShipV2(hook.model(), S.id, { legs: S.legs, ramp: S.ramp, ext: S.ext, thr: S.thr, inside: S.st === 'parked' && S.inside, open: near && S.st === 'parked' && S.ramp < 1.3, ver: S.ver });
    },
    tris(p, r, out) { if (!S || !S.grid || S.st !== 'parked') return; S.grid.near(p[0], p[2], r + 0.5, out); if (S.ramp < Math.PI / 2 - 0.05 && len(sub(p, S.p)) < S.D.L + 30) for (const t of rampTris(S)) { const ux = t[1][0] - t[0][0], uy = t[1][1] - t[0][1], uz = t[1][2] - t[0][2], vx = t[2][0] - t[0][0], vy = t[2][1] - t[0][1], vz = t[2][2] - t[0][2], n = nz([uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]); t.n = n; t.ylo = Math.min(t[0][1], t[1][1], t[2][1]); t.yhi = Math.max(t[0][1], t[1][1], t[2][1]); out.push(t); } },
    cam(target, dir, d) { // inside your ship the camera stays in the room
      if (!S || S.st !== 'parked') return d;
      if (!S.inside) { // outside, the camera never goes into the hull (you'd see the rooms through it)
        const D = S.D, inHull = q => (D.shape === 'saucer' || (q[0] > D.x0 && q[0] < D.x1)) && Math.abs(q[2]) < D.halfW(q[0], q[1]) + 0.35;
        if (inHull(toL(S, target))) return d;
        for (let s = 0.3; s < d; s += 0.2) if (inHull(toL(S, [target[0] + dir[0] * s, target[1] + dir[1] * s, target[2] + dir[2] * s]))) return Math.max(0.6, s - 0.35);
        return d; }
      const D = S.D, tq = toL(S, target), fl = D.decks ? D.decks[stationDeck(D, tq[1] - 0.6)].f : D.f, top = D.decks ? Math.max(fl + ST_HD, tq[1] + 1.2) : D.f + D.h, cell = D.decks && stationCell(D, tq);
      for (let s = 0.3; s < d; s += 0.25) { const q = toL(S, [target[0] + dir[0] * s, target[1] + dir[1] * s, target[2] + dir[2] * s]); if (cell && (q[0] < cell[0] + 0.3 || q[0] > cell[2] - 0.3 || q[2] < cell[1] + 0.3 || q[2] > cell[3] - 0.3)) return Math.max(0.5, s - 0.3); if (!shipInside(S.D, q) || q[1] > top - 0.25 || q[1] < fl + 0.25 || Math.abs(q[2]) > S.D.W(q[0]) - 0.25) return Math.max(0.5, s - 0.3); }
      return d;
    },
    overlay(g2, project) { // speed, height and the planets around you
      if (!S || !hudOn) return; const R = game().realm, sp = len(S.v), cv = g2.canvas, w = cv.width / (window.devicePixelRatio > 1 ? 1 : 1);
      g2.save(); g2.font = '600 13px system-ui'; g2.textAlign = 'center'; g2.fillStyle = 'rgba(8,12,20,.55)'; const tx = w / 2, ty = 70;
      const line = R && R.kind === 'orbit' ? Math.round(sp) + ' m/s' + (S.cruise > 0.05 ? '  ·  cruise ' + Math.round(S.cruise * 100) + '%' : '') : Math.round(sp * 3.6) + ' km/h  ·  ' + Math.round(R ? S.p[1] - R.o[1] : S.p[1]) + ' m up';
      const tw = g2.measureText(line).width + 24; g2.beginPath(); g2.roundRect ? g2.roundRect(tx - tw / 2, ty - 15, tw, 24, 6) : g2.rect(tx - tw / 2, ty - 15, tw, 24); g2.fill(); g2.fillStyle = '#e8f0ff'; g2.fillText(line, tx, ty + 2);
      if (!R && S.p[1] > 300) { const k = ss(300, SOL.on ? SOL.HAND : 1460, S.p[1]); g2.fillStyle = 'rgba(8,12,20,.45)'; g2.fillRect(tx - 80, ty + 14, 160, 4); g2.fillStyle = '#9ad8ff'; g2.fillRect(tx - 80, ty + 14, 160 * k, 4); g2.font = '11px system-ui'; g2.fillStyle = 'rgba(232,240,255,.85)'; g2.fillText(k > 0.98 ? 'Space!' : 'Space ' + Math.round(k * 100) + '%', tx, ty + 32); }
      if (R && R.kind === 'orbit') {
        const mark = (p, name, sub2, col) => { const s = project(p[0], p[1], p[2]); if (!s || s[0] < 0 || s[1] < 0 || s[0] > cv.width || s[1] > cv.height) return; g2.strokeStyle = col; g2.lineWidth = 1.5; g2.beginPath(); g2.arc(s[0], s[1], 7, 0, 7); g2.stroke(); g2.fillStyle = 'rgba(232,240,255,.92)'; g2.font = '600 12px system-ui'; g2.fillText(name, s[0], s[1] - 13); g2.font = '11px system-ui'; g2.fillStyle = 'rgba(232,240,255,.6)'; g2.fillText(sub2, s[0], s[1] + 20); };
        const km = d => d > 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m';
        SPACE_PLANETS.forEach(P => { if (!P.at) return; const d = len(sub(P.at, S.p)) - P.r; if (d > 600) mark(P.at, P.name, km(d), P.air); });
        if (SOL.on) { const ga = SOL.giantAt(), d = len(sub(ga, S.p)) - SOL.GG.r; if (d > 600) mark(ga, 'Vaelor', km(d), '#f2d29a'); }
        const dr = len(sub(R.ripP, S.p)); if (A.prog.has && A.prog.has('space', 'rift') || dr < 9000) mark(R.ripP, 'The Rip', km(dr), '#c08aff');
      }
      g2.restore();
    },
  };
  return {
    init, call, sendAway, getUp, step, opts, hook, beamDown,
    get canBeam() { return !!(S && S.inside && SHIPS[S.id].space && inOrbit() && nearPlanet() >= 0); },
    get ship() { return S; }, get busy() { return !!(S && S.busy); }, get flying() { return !!(S && S.st === 'fly'); }, get inside() { return !!(S && S.st === 'parked' && S.inside); },
    // decorating changed the furniture: rebuild the room and its walls
    redo() { if (!S) return; S.ver = (S.ver || 0) + 1; if (S.st === 'parked') solidify(S); },
    toW: (q) => S && toW(S, q), toL: (w) => S && toL(S, w), ghost: null,
  };
})();
