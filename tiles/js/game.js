// Extraterrestrial Tiles: the playing screen. Tiles fall down four lanes; tap each one as it reaches the glowing line to play the tune.
const Game = (() => {
  const EARLY = 0.3, LATE = 0.17, PERFECT = 0.055, GREAT = 0.11;
  const PART_VOL = { pad: 0.34, comp: 0.5, bass: 0.78, kit: 0.72, hit: 0.55 }, SEND = { pad: 0.55, comp: 0.35, bass: 0.06, kit: 0.14, hit: 0.4, lead: 0.3 };
  let cv, g, W = 0, H = 0, dpr = 1, sc = 1;
  let S = null; // the running song
  let raf = 0, onEnd = null;

  function setup(canvas) {
    cv = canvas; g = cv.getContext('2d');
    addEventListener('resize', resize); resize();
    cv.addEventListener('pointerdown', down, { passive: false });
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    addEventListener('keydown', e => { if (!S || e.repeat) return; const l = 'dfjk'.indexOf(e.key.toLowerCase()); if (l >= 0) { press(l, 'k' + l); e.preventDefault(); } if (e.key === 'Escape' || e.key === ' ') { pause(); e.preventDefault(); } });
    addEventListener('keyup', e => { const l = 'dfjk'.indexOf(e.key.toLowerCase()); if (l >= 0) release('k' + l); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && S && !S.paused && !S.over) pause(); });
  }
  function resize() {
    W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2.5); sc = Math.min(dpr, 1.5);
    cv.width = W * dpr | 0; cv.height = H * dpr | 0; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    if (S) { S.scene = Scenes.make(S.song.scene, W * sc, H * sc); layout(); }
  }
  function layout() {
    S.fw = Math.min(W * 0.96, H * 0.62, 560); S.x0 = (W - S.fw) / 2; S.lw = S.fw / 4; S.hy = H * 0.82;
    // scroll speed: the closest notes still get tall enough tiles
    const gaps = []; for (let i = 1; i < S.tiles.length; i++) { const d = S.tiles[i].t - S.tiles[i - 1].t; if (d > 0.01) gaps.push(d); }
    gaps.sort((a, b) => a - b); const g10 = gaps[Math.floor(gaps.length * 0.1)] || 0.3;
    S.pps = Math.max(H * 0.5, Math.min(H * 1.35, H * 0.12 / g10));
  }

  // what a song needs loaded before it can play
  function needs(song) {
    const a = Arrange.build(song), keys = [];
    for (const n of a.tune) for (const p of n.ps) keys.push(...Sound.need(song.lead.set, p));
    for (const e of a.ev) { const set = song.parts[e.part].set; keys.push(...Sound.need(set, e.m)); }
    keys.push(...Sound.need(song.parts.kit ? song.parts.kit.set : 'kit_standard', 37));
    return [...new Set(keys)];
  }

  function start(song, opts, done) {
    onEnd = done; Sound.init(); Sound.stopAll();
    const a = Arrange.build(song), speed = opts.speed || 1, spb = a.spb / speed;
    const lanes = Arrange.lanes(a.tune, song.id.length * 97 + 13);
    const tiles = [];
    a.tune.forEach((n, i) => {
      const d = n.d * spb, hold = d >= Math.max(0.62, spb * 1.5);
      lanes[i].forEach((ln, k) => tiles.push({ t: n.t * spb, d, lane: ln, ps: k === 0 ? n.ps : [], hold, st: 0, grp: i }));
    });
    // each tile's height: up to the next note
    for (let i = 0; i < tiles.length; i++) { let j = i + 1; while (j < tiles.length && tiles[j].grp === tiles[i].grp) j++; tiles[i].gap = j < tiles.length ? tiles[j].t - tiles[i].t : 1; }
    const ev = a.ev.map(e => Object.assign({}, e, { t: e.t * spb, d: e.d * spb }));
    const endT = a.lenBeats * spb;
    S = { song, a, spb, tiles, ev, endT, ei: 0, speed, off: opts.off || 0, lives: opts.lives || 3, maxLives: opts.lives || 3, score: 0, combo: 0, best: 0, hits: 0, perfect: 0, misses: 0, total: tiles.length,
      holds: {}, fx: { flash: 0, boltNew: 0 }, pops: [], sparks: [], judge: null, laneFlash: [0, 0, 0, 0], laneBad: [0, 0, 0, 0], paused: false, over: false, fade: 0 };
    S.scene = Scenes.make(song.scene, W * sc, H * sc); layout();
    const ctx = Sound.ctx;
    // the first tile starts at the top of the screen
    const lead = Math.max(1.2, S.hy / S.pps - (tiles[0] ? tiles[0].t : 0) + 0.6);
    S.T0 = ctx.currentTime + lead;
    if (ctx.state === 'suspended') ctx.resume();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  const lat = () => { const c = Sound.ctx; return (c.outputLatency || 0) + (c.baseLatency || 0) * 0.5; };
  const now = () => Sound.ctx.currentTime - S.T0 - lat();

  function schedule() {
    const c = Sound.ctx, horizon = c.currentTime - S.T0 + 0.35, P = S.song.parts;
    while (S.ei < S.ev.length && S.ev[S.ei].t < horizon) {
      const e = S.ev[S.ei++], set = P[e.part].set, vol = PART_VOL[e.part] * (P[e.part].vol || 1);
      const hum = e.part === 'kit' ? (Math.random() - 0.5) * 0.008 : (Math.random() - 0.5) * 0.01;
      Sound.play(set, e.m, S.T0 + e.t + hum, Math.min(1, e.v * (0.93 + Math.random() * 0.12)), e.part === 'kit' ? 0 : e.d, vol, SEND[e.part]);
      if (S.scene.storm && e.part === 'kit' && e.m === 49) { const d = (S.T0 + e.t - c.currentTime) * 1000; setTimeout(() => { if (S) { S.fx.flash = 1; S.fx.boltNew = 1; } }, Math.max(0, d)); }
      if (e.part === 'hit' || (S.song.scene === 'forge' && e.part === 'kit' && e.m === 41)) { const d = (S.T0 + e.t - c.currentTime) * 1000; setTimeout(() => { if (S) S.fx.flash = Math.max(S.fx.flash, 0.6); }, Math.max(0, d)); }
    }
  }

  // ---- input ----
  function laneAt(x) { const l = Math.floor((x - S.x0) / S.lw); return l < 0 || l > 3 ? -1 : l; }
  function down(e) {
    if (!S) return; e.preventDefault();
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (x > W - 64 && y < 64) { pause(); return; }
    if (S.paused || S.over) return;
    let l = laneAt(x); if (l < 0) l = x < S.x0 ? 0 : 3;
    press(l, e.pointerId);
  }
  function up(e) { if (S) release(e.pointerId); }
  function press(l, id) {
    if (!S || S.paused || S.over) return;
    const t = now() - S.off; let best = null;
    for (const tl of S.tiles) { if (tl.st || tl.lane !== l) continue; const dt = tl.t - t; if (dt > EARLY) break; if (dt >= -LATE) { best = tl; break; } }
    if (!best) { S.combo = 0; S.laneBad[l] = 1; return; }
    const dt = Math.abs(best.t - t), kind = dt < PERFECT ? 'Perfect' : dt < GREAT ? 'Great' : 'Good';
    best.st = 1; best.ht = t; S.hits++; if (kind === 'Perfect') S.perfect++;
    S.combo++; S.best = Math.max(S.best, S.combo);
    S.score += Math.round((kind === 'Perfect' ? 300 : kind === 'Great' ? 200 : 100) * (1 + Math.min(1, Math.floor(S.combo / 20) * 0.1)));
    S.judge = { kind, at: performance.now() }; S.laneFlash[l] = 1;
    const vel = kind === 'Perfect' ? 0.82 : 0.74, voices = [];
    for (const p of best.ps) voices.push(Sound.play(S.song.lead.set, p, 0, vel + Math.random() * 0.06, best.hold ? best.d : Math.max(best.d, 0.25) * 1.05, 1.05, SEND.lead));
    if (best.hold) { best.st = 2; S.holds[id] = { tile: best, voices }; }
    burst(l, best);
  }
  function release(id) {
    const h = S && S.holds[id]; if (!h) return; delete S.holds[id];
    const tl = h.tile, t = now() - S.off, done = Math.min(1, (t - tl.t) / tl.d);
    if (done < 0.92) { h.voices.forEach(v => Sound.stop(v, 0, 0.25)); }
    S.score += Math.round(Math.max(0, done) * tl.d / S.spb * 60); tl.st = 3; tl.prog = done;
  }
  function burst(l, tl) {
    const x = S.x0 + S.lw * (l + 0.5);
    S.pops.push({ x, y: S.hy, t: performance.now() });
    for (let i = 0; i < 14; i++) { const a = Math.random() * Math.PI * 2, v = 80 + Math.random() * 260; S.sparks.push({ x, y: S.hy - 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, life: 1 }); }
  }

  // ---- loop ----
  let lastF = 0;
  function frame(ts) {
    raf = requestAnimationFrame(frame);
    if (!S) return;
    const dt = Math.min(0.05, (ts - lastF) / 1000 || 0); lastF = ts;
    const t = now();
    if (!S.paused && !S.over) {
      schedule();
      if (API.auto) for (const tl of S.tiles) { if (tl.t - (t - S.off) > 0.004) break; if (!tl.st) press(tl.lane, 'auto' + tl.lane); }
      for (const tl of S.tiles) { if (tl.t - t > 0) break; if (!tl.st && t - S.off - tl.t > LATE) { tl.st = 9; miss(tl); } if (tl.st === 2 && t >= tl.t + tl.d) { for (const id in S.holds) if (S.holds[id].tile === tl) release(id); } }
      if (t > S.endT + 1.6) finish(false);
    }
    draw(t, dt);
  }
  function miss(tl) {
    S.misses++; S.combo = 0; S.judge = { kind: 'Miss', at: performance.now() }; S.laneBad[tl.lane] = 1;
    if (S.maxLives < 99 && --S.lives <= 0) finish(true);
  }
  function finish(failed) {
    if (S.over) return; S.over = true; S.failed = failed;
    if (failed) { Sound.stopAll(); }
    const pct = S.total ? S.hits / S.total : 0, stars = failed ? 0 : pct >= 0.95 ? 3 : pct >= 0.8 ? 2 : pct >= 0.6 ? 1 : 0;
    const res = { id: S.song.id, score: S.score, pct, stars, best: S.best, perfect: S.perfect, misses: S.misses, failed, full: !failed && S.misses === 0, total: S.total, hits: S.hits, reached: Math.min(1, Math.max(0, now() / S.endT)) };
    setTimeout(() => onEnd && onEnd(res), failed ? 900 : 300);
  }
  function pause() { if (!S || S.over) return; S.paused = true; Sound.ctx.suspend(); App.showPause(); }
  function resume() { if (!S) return; S.paused = false; Sound.ctx.resume(); }
  function quit() { if (Sound.ctx) { Sound.stopAll(); if (Sound.ctx.state === 'suspended') Sound.ctx.resume(); } S = null; cancelAnimationFrame(raf); }

  // ---- drawing ----
  function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); }
  function draw(t, dt) {
    const sn = S.scene, wall = performance.now() / 1000;
    g.setTransform(dpr / sc, 0, 0, dpr / sc, 0, 0);
    g.drawImage(sn.bg, 0, 0);
    sn.tick(g, wall, S.fx);
    S.fx.flash = Math.max(0, S.fx.flash - dt * 2.2);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const { x0, fw, lw, hy, pps } = S, beat = t / S.spb, pulse = Math.pow(1 - (((beat % 1) + 1) % 1), 3);
    // the field
    g.fillStyle = 'rgba(4,6,16,0.42)'; g.fillRect(x0, 0, fw, H);
    const fg = g.createLinearGradient(0, 0, 0, H); fg.addColorStop(0, 'rgba(0,0,0,0.35)'); fg.addColorStop(0.2, 'rgba(0,0,0,0)'); g.fillStyle = fg; g.fillRect(x0, 0, fw, H);
    g.fillStyle = 'rgba(255,255,255,0.1)'; for (let i = 0; i <= 4; i++) g.fillRect(Math.round(x0 + i * lw) - 0.5, 0, 1, H);
    for (let l = 0; l < 4; l++) {
      if (S.laneFlash[l] > 0) { const q = g.createLinearGradient(0, hy, 0, hy - H * 0.5); q.addColorStop(0, sn.glow.replace('A', 0.35 * S.laneFlash[l])); q.addColorStop(1, sn.glow.replace('A', 0)); g.fillStyle = q; g.fillRect(x0 + l * lw, 0, lw, hy); S.laneFlash[l] = Math.max(0, S.laneFlash[l] - dt * 4); }
      if (S.laneBad[l] > 0) { g.fillStyle = `rgba(255,60,70,${0.28 * S.laneBad[l]})`; g.fillRect(x0 + l * lw, 0, lw, H); S.laneBad[l] = Math.max(0, S.laneBad[l] - dt * 3); }
    }
    // the line
    const lg = g.createLinearGradient(0, hy - 30, 0, hy + 30); lg.addColorStop(0, sn.glow.replace('A', 0)); lg.addColorStop(0.5, sn.glow.replace('A', 0.25 + 0.25 * pulse)); lg.addColorStop(1, sn.glow.replace('A', 0)); g.fillStyle = lg; g.fillRect(x0, hy - 30, fw, 60);
    g.fillStyle = sn.edge; g.globalAlpha = 0.75 + 0.25 * pulse; g.fillRect(x0, hy - 1.5, fw, 3); g.globalAlpha = 1;
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x0, hy + 30, fw, H - hy);
    // tiles
    const pad = Math.max(3, lw * 0.05);
    for (const tl of S.tiles) {
      const yb = hy - (tl.t - t) * pps;
      if (yb < -20) break;
      const full = tl.hold ? tl.d * pps : Math.min(lw * 1.35, Math.max(26, tl.gap * pps - 5));
      const yt = yb - full; if (yt > H) continue;
      const x = x0 + tl.lane * lw + pad, w = lw - pad * 2;
      if (tl.st === 1 || tl.st === 3) { // tapped: a quick bright fade at the line
        const age = performance.now() / 1000 - (tl.hw || (tl.hw = performance.now() / 1000)); if (age > 0.22) continue; const a = 1 - age / 0.22, hh = Math.min(full, lw * 0.9);
        g.globalAlpha = a * 0.55; g.fillStyle = sn.hit; rr(x - age * 30, hy - hh - age * 40, w + age * 60, hh, 6); g.fill(); g.globalAlpha = 1; continue;
      }
      if (tl.st === 2) { // being held: the tile is eaten at the line
        if (yt >= hy) continue; const hh = hy - yt, q2 = g.createLinearGradient(0, yt, 0, hy); q2.addColorStop(0, sn.tile[1]); q2.addColorStop(1, sn.glow.replace('A', 0.85));
        g.shadowColor = sn.glow.replace('A', 0.9); g.shadowBlur = 24; g.fillStyle = q2; rr(x, yt, w, hh, 6); g.fill(); g.shadowBlur = 0;
        g.lineWidth = 1.5; g.strokeStyle = sn.edge; g.stroke(); g.fillStyle = sn.hit; g.fillRect(x, hy - 3, w, 3); continue;
      }
      if (tl.st === 9) { g.globalAlpha = 0.55; g.fillStyle = '#ff4656'; rr(x, yt, w, full, 6); g.fill(); g.globalAlpha = 1; continue; }
      const q = g.createLinearGradient(0, yt, 0, yb); q.addColorStop(0, sn.tile[1]); q.addColorStop(1, sn.tile[0]);
      const near = !tl.st && Math.abs(tl.t - t) < 0.45;
      if (near) { g.shadowColor = sn.glow.replace('A', 0.9); g.shadowBlur = 18; }
      g.fillStyle = q; rr(x, yt, w, full, 6); g.fill(); g.shadowBlur = 0;
      g.lineWidth = 1.5; g.strokeStyle = sn.edge; g.globalAlpha = near ? 1 : 0.7; g.stroke(); g.globalAlpha = 1;
      // glassy top edge
      const hl = g.createLinearGradient(0, yt, 0, yt + Math.min(full, 26)); hl.addColorStop(0, 'rgba(255,255,255,0.28)'); hl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = hl; rr(x + 2, yt + 2, w - 4, Math.min(full - 4, 24), 4); g.fill();
      if (tl.hold) {
        g.fillStyle = sn.edge; g.globalAlpha = 0.5; g.fillRect(x + w / 2 - 1.5, yt + 10, 3, full - 20); g.globalAlpha = 1;
        g.fillStyle = sn.edge; g.beginPath(); g.arc(x + w / 2, yb - 14, 5, 0, 7); g.fill();
      } else { g.fillStyle = sn.edge; g.globalAlpha = 0.85; g.fillRect(x + w * 0.3, yb - 7, w * 0.4, 2); g.globalAlpha = 1; }
    }
    // hit rings and sparks
    const nowMs = performance.now();
    S.pops = S.pops.filter(p => { const a = (nowMs - p.t) / 380; if (a > 1) return false; g.strokeStyle = sn.glow.replace('A', 1 - a); g.lineWidth = 3 * (1 - a) + 1; g.beginPath(); g.ellipse(p.x, p.y, lw * (0.3 + a * 0.6), lw * (0.12 + a * 0.25), 0, 0, 7); g.stroke(); return true; });
    g.globalCompositeOperation = 'lighter';
    S.sparks = S.sparks.filter(s => { s.life -= dt * 1.8; if (s.life <= 0) return false; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 500 * dt; g.fillStyle = sn.glow.replace('A', s.life); g.fillRect(s.x - 1.5, s.y - 1.5, 3, 3); return true; });
    g.globalCompositeOperation = 'source-over';
    // numbers
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (S.combo >= 3) { g.font = '700 ' + Math.round(Math.min(64, fw * 0.14)) + 'px system-ui,sans-serif'; g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillText(S.combo, W / 2, H * 0.3); }
    if (S.judge) { const a = (nowMs - S.judge.at) / 600; if (a < 1) { g.globalAlpha = 1 - a * a; g.font = '700 ' + Math.round(Math.min(30, fw * 0.07)) + 'px system-ui,sans-serif'; g.fillStyle = S.judge.kind === 'Miss' ? '#ff6470' : S.judge.kind === 'Perfect' ? sn.hit : '#ffffff'; g.fillText(S.judge.kind, W / 2, hy - 60 - a * 16); g.globalAlpha = 1; } }
    // top bar
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 0, W, 4); g.fillStyle = sn.edge; g.fillRect(0, 0, W * Math.max(0, Math.min(1, t / S.endT)), 4);
    g.textAlign = 'left'; g.font = '700 22px system-ui,sans-serif'; g.fillStyle = '#fff'; g.fillText(S.score.toLocaleString(), 14, 30);
    g.font = '13px system-ui,sans-serif'; g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillText(S.song.title, 14, 52);
    if (S.maxLives < 99) for (let i = 0; i < S.maxLives; i++) { const cx = W - 84 - i * 18, cy = 30; g.fillStyle = i < S.lives ? sn.edge : 'rgba(255,255,255,0.2)'; g.beginPath(); g.moveTo(cx, cy - 7); g.lineTo(cx + 6, cy); g.lineTo(cx, cy + 7); g.lineTo(cx - 6, cy); g.fill(); }
    // pause button
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(W - 52, 12, 40, 36); g.fillStyle = '#fff'; g.fillRect(W - 40, 21, 5, 18); g.fillRect(W - 29, 21, 5, 18);
    if (t < 0 && !S.paused) { g.textAlign = 'center'; g.font = '600 18px system-ui,sans-serif'; g.fillStyle = 'rgba(255,255,255,' + Math.min(1, -t) + ')'; g.fillText('Tap the tiles on the line', W / 2, hy + (H - hy) / 2); }
  }
  const API = { setup, start, needs, pause, resume, quit, auto: false, get running() { return !!S; }, get state() { return S; } };
  return API;
})();
