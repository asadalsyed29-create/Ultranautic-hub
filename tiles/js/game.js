// Extraterrestrial Tiles: the playing screen. The real song plays; tiles fall down four lanes in time with it.
// Tap a tile anywhere on it before it leaves the screen. The closer it is to the line, the better the score.
const Game = (() => {
  const PERFECT = 0.09, GREAT = 0.2, EARLY = 0.35;
  const C = { tile: '#14161c', edge: 'rgba(255,255,255,0.85)', done: '#ffffff', line: 'rgba(255,255,255,0.75)', bad: '#e5484d' };
  let cv, g, W = 0, H = 0, dpr = 1, S = null, raf = 0, onEnd = null;

  function setup(canvas) {
    cv = canvas; g = cv.getContext('2d');
    addEventListener('resize', resize); resize();
    cv.addEventListener('pointerdown', down, { passive: false });
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    addEventListener('keydown', e => { if (!S || e.repeat) return; const l = 'dfjk'.indexOf(e.key.toLowerCase()); if (l >= 0) { press(l, null, 'k' + l); e.preventDefault(); } if (e.key === 'Escape' || e.key === ' ') { pause(); e.preventDefault(); } });
    addEventListener('keyup', e => { const l = 'dfjk'.indexOf(e.key.toLowerCase()); if (l >= 0) release('k' + l); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && S && !S.paused && !S.over) pause(); });
  }
  function resize() {
    W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2.5);
    cv.width = W * dpr | 0; cv.height = H * dpr | 0; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    if (S) layout();
  }
  function layout() {
    S.fw = Math.min(W, H * 0.6, 560); S.x0 = (W - S.fw) / 2; S.lw = S.fw / 4; S.hy = H * 0.82;
    S.pps = H * 0.55 * S.speed; // about 1.5 seconds from the top to the line
  }

  function start(song, map, buf, img, opts, done) {
    onEnd = done; Sound.init();
    const speed = opts.speed || 1;
    const tiles = map.notes.map((n, i) => ({ t: n[0], lane: n[1], d: n[2] || 0, hold: (n[2] || 0) > 0, st: 0, gap: (map.notes[i + 1] ? map.notes[i + 1][0] : n[0] + 1) - n[0] }));
    S = { song, tiles, buf, img, endT: buf.duration, speed, off: opts.off || 0, lives: opts.lives || 3, maxLives: opts.lives || 3,
      score: 0, combo: 0, best: 0, hits: 0, perfect: 0, misses: 0, total: tiles.length, holds: {}, judge: null, bad: [0, 0, 0, 0], paused: false, over: false };
    layout();
    const ctx = Sound.ctx; if (ctx.state === 'suspended') ctx.resume();
    S.T0 = ctx.currentTime + 2; // two seconds for the first tiles to fall in
    Sound.play(buf, S.T0);
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  const lat = () => { const c = Sound.ctx; return (c.outputLatency || 0) + (c.baseLatency || 0) * 0.5; };
  const now = () => Sound.ctx.currentTime - S.T0 - lat();
  const tileRect = (tl, t) => { const yb = S.hy - (tl.t - t) * S.pps, h = tl.hold ? Math.max(tl.d * S.pps, S.lw) : Math.min(S.lw * 1.3, Math.max(S.lw * 0.75, tl.gap * S.pps - 6)); return [yb - h, yb]; };

  // ---- input ----
  function down(e) {
    if (!S) return; e.preventDefault();
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (x > W - 64 && y < 64) { pause(); return; }
    if (S.paused || S.over) return;
    let l = Math.floor((x - S.x0) / S.lw); if (l < 0) l = 0; if (l > 3) l = 3;
    press(l, y, e.pointerId);
  }
  function up(e) { if (S) release(e.pointerId); }
  function press(l, y, id) {
    if (!S || S.paused || S.over) return;
    const t = now() - S.off; let best = null;
    // the tile under the finger (with a little room around it); otherwise the lowest tile near the line
    for (const tl of S.tiles) {
      if (tl.st || tl.lane !== l) continue;
      const [yt, yb] = tileRect(tl, t);
      if (yb < -10) break;
      if (y == null || (y >= yt - 24 && y <= yb + 24) || Math.abs(tl.t - t) < EARLY) { best = tl; break; }
    }
    if (!best) { S.combo = 0; S.bad[l] = 1; return; }
    const dt = Math.abs(best.t - t), kind = dt < PERFECT ? 'Perfect' : dt < GREAT ? 'Great' : 'Good';
    best.st = 1; best.ht = performance.now(); S.hits++; if (kind === 'Perfect') S.perfect++;
    S.combo++; S.best = Math.max(S.best, S.combo);
    S.score += Math.round((kind === 'Perfect' ? 300 : kind === 'Great' ? 200 : 100) * (1 + Math.min(1, Math.floor(S.combo / 20) * 0.1)));
    S.judge = { kind, at: performance.now() };
    if (best.hold) { best.st = 2; S.holds[id] = best; }
  }
  function release(id) {
    const tl = S && S.holds[id]; if (!tl) return; delete S.holds[id];
    const done = Math.max(0, Math.min(1, (now() - S.off - tl.t) / tl.d));
    S.score += Math.round(done * tl.d * 150); tl.st = 3; tl.ht = performance.now();
  }

  // ---- loop ----
  function frame() {
    raf = requestAnimationFrame(frame);
    if (!S) return;
    const t = now();
    if (!S.paused && !S.over) {
      if (API.auto) for (const tl of S.tiles) { if (tl.t - (t - S.off) > 0.004) break; if (!tl.st) press(tl.lane, null, 'auto' + tl.lane); }
      const gone = (H - S.hy) / S.pps + 0.05; // a tile is missed once it has left the screen
      for (const tl of S.tiles) {
        if (tl.t - t > 0) break;
        if (!tl.st && t - S.off - tl.t > gone) { tl.st = 9; tl.ht = performance.now(); miss(tl); }
        if (tl.st === 2 && t - S.off >= tl.t + tl.d) { for (const id in S.holds) if (S.holds[id] === tl) release(id); }
      }
      if (t > S.endT + 0.5) finish(false);
    }
    draw(t);
  }
  function miss(tl) {
    S.misses++; S.combo = 0; S.judge = { kind: 'Miss', at: performance.now() }; S.bad[tl.lane] = 1;
    if (S.maxLives < 99 && --S.lives <= 0) finish(true);
  }
  function finish(failed) {
    if (S.over) return; S.over = true;
    if (failed) Sound.fadeOut(0.6);
    const pct = S.total ? S.hits / S.total : 0, stars = failed ? 0 : pct >= 0.95 ? 3 : pct >= 0.8 ? 2 : pct >= 0.6 ? 1 : 0;
    const res = { id: S.song.id, score: S.score, pct, stars, best: S.best, perfect: S.perfect, misses: S.misses, failed, full: !failed && S.misses === 0, total: S.total, hits: S.hits, reached: Math.min(1, Math.max(0, now() / S.endT)) };
    setTimeout(() => onEnd && onEnd(res), failed ? 700 : 200);
  }
  function pause() { if (!S || S.over) return; S.paused = true; Sound.ctx.suspend(); App.showPause(); }
  function resume() { if (!S) return; S.paused = false; Sound.ctx.resume(); }
  function quit() { if (Sound.ctx) { Sound.stop(); if (Sound.ctx.state === 'suspended') Sound.ctx.resume(); } S = null; cancelAnimationFrame(raf); }

  // ---- drawing: the game's own screenshot behind, plain tiles in front ----
  function cover(img) { const s = Math.max(W / img.width, H / img.height), w = img.width * s, h = img.height * s; g.drawImage(img, (W - w) / 2, (H - h) / 2, w, h); }
  function draw(t) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (S.img) cover(S.img); else { g.fillStyle = '#20242e'; g.fillRect(0, 0, W, H); }
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 0, W, H);
    const { x0, fw, lw, hy } = S, ms = performance.now();
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x0, 0, fw, H);
    g.fillStyle = 'rgba(255,255,255,0.18)'; for (let i = 0; i <= 4; i++) g.fillRect(Math.round(x0 + i * lw) - 0.5, 0, 1, H);
    for (let l = 0; l < 4; l++) if (S.bad[l] > 0) { g.fillStyle = `rgba(229,72,77,${0.3 * S.bad[l]})`; g.fillRect(x0 + l * lw, 0, lw, H); S.bad[l] = Math.max(0, S.bad[l] - 0.05); }
    g.fillStyle = C.line; g.fillRect(x0, hy - 1, fw, 2);
    const pad = 2;
    for (const tl of S.tiles) {
      const [yt, yb] = tileRect(tl, t);
      if (yb < 0) break;
      if (yt > H) continue;
      const x = x0 + tl.lane * lw + pad, w = lw - pad * 2;
      if (tl.st === 1 || tl.st === 3) { const a = 1 - (ms - tl.ht) / 180; if (a <= 0) continue; g.globalAlpha = a * 0.6; g.fillStyle = C.done; g.fillRect(x, yt, w, yb - yt); g.globalAlpha = 1; continue; }
      if (tl.st === 9) { const a = 1 - (ms - tl.ht) / 400; if (a <= 0) continue; g.globalAlpha = a; g.fillStyle = C.bad; g.fillRect(x, yt, w, yb - yt); g.globalAlpha = 1; continue; }
      if (tl.st === 2) { // held: the part that has crossed the line is used up
        const top = yt, bot = Math.min(yb, hy); if (bot <= top) continue;
        g.fillStyle = '#d9dde6'; g.fillRect(x, top, w, bot - top); g.strokeStyle = C.edge; g.lineWidth = 1; g.strokeRect(x + 0.5, top + 0.5, w - 1, bot - top - 1); continue;
      }
      g.fillStyle = C.tile; g.fillRect(x, yt, w, yb - yt);
      g.strokeStyle = C.edge; g.lineWidth = 2; g.strokeRect(x + 1, yt + 1, w - 2, yb - yt - 2);
      if (tl.hold) { g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(x + w / 2 - 1, yt + 8, 2, yb - yt - 16); }
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (S.combo >= 3) { g.font = '600 ' + Math.round(Math.min(56, fw * 0.12)) + 'px system-ui,sans-serif'; g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillText(S.combo, W / 2, H * 0.28); }
    if (S.judge) { const a = (ms - S.judge.at) / 500; if (a < 1) { g.globalAlpha = 1 - a; g.font = '600 ' + Math.round(Math.min(24, fw * 0.06)) + 'px system-ui,sans-serif'; g.fillStyle = S.judge.kind === 'Miss' ? '#ff8a8d' : '#fff'; g.fillText(S.judge.kind, W / 2, hy + (H - hy) / 2); g.globalAlpha = 1; } }
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, 0, W, 3); g.fillStyle = '#fff'; g.fillRect(0, 0, W * Math.max(0, Math.min(1, t / S.endT)), 3);
    g.textAlign = 'left'; g.font = '600 20px system-ui,sans-serif'; g.fillStyle = '#fff'; g.fillText(S.score.toLocaleString(), 12, 26);
    g.font = '13px system-ui,sans-serif'; g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillText(S.song.title, 12, 46);
    if (S.maxLives < 99) { g.textAlign = 'right'; g.font = '600 14px system-ui,sans-serif'; g.fillStyle = '#fff'; g.fillText('Lives ' + S.lives, W - 62, 30); }
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(W - 52, 12, 40, 36); g.fillStyle = '#fff'; g.fillRect(W - 40, 21, 5, 18); g.fillRect(W - 29, 21, 5, 18);
    if (t < 0 && !S.paused) { g.textAlign = 'center'; g.font = '600 17px system-ui,sans-serif'; g.fillStyle = 'rgba(255,255,255,' + Math.min(1, -t) + ')'; g.fillText('Tap the tiles', W / 2, hy + (H - hy) / 2); }
  }
  const API = { setup, start, pause, resume, quit, auto: false, get running() { return !!S; }, get state() { return S; } };
  return API;
})();
