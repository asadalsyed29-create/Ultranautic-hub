// UltraNautic Hub background, deep ocean (for everyone since 2026-12-19; hub/sky.js, the old space sky, now stands down).
// Deep water lit faintly from the surface: slow light shafts that sway, marine snow drifting down, now and then a few
// bubbles rising, and faint glowing specks far below. Drawn on the same #sky canvas.
(() => {
  window.HUB_OCEAN = true;
  document.documentElement.classList.add('ocean');
  const c = document.getElementById('sky'); if (!c) return;
  const x = c.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, D = 1, back = null, snow = [], rays = [], glows = [], bubbles = [], last = 0;
  const rnd = (p, q) => p + Math.random() * (q - p);

  // the water itself, drawn once: lighter near the surface, near black far down, with uneven murk
  function paintBack() {
    back = document.createElement('canvas'); back.width = Math.ceil(W / 2); back.height = Math.ceil(H / 2);
    const n = back.getContext('2d'), w = back.width, h = back.height;
    const g = n.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0f4c66'); g.addColorStop(.18, '#0a3753'); g.addColorStop(.5, '#06223a'); g.addColorStop(.82, '#03142a'); g.addColorStop(1, '#020b1a');
    n.fillStyle = g; n.fillRect(0, 0, w, h);
    // the surface glow, off to one side
    const sx = w * rnd(.3, .7), sg = n.createRadialGradient(sx, -h * .08, 0, sx, -h * .08, h * .75);
    sg.addColorStop(0, 'rgba(120,210,225,.32)'); sg.addColorStop(.4, 'rgba(60,150,180,.10)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    n.fillStyle = sg; n.fillRect(0, 0, w, h);
    // murk: soft uneven patches of darker and greener water
    for (let i = 0; i < 40; i++) {
      const cx = w * Math.random(), cy = h * Math.random(), r = Math.max(w, h) * rnd(.05, .2), rg = n.createRadialGradient(cx, cy, 0, cx, cy, r);
      const dark = Math.random() < .6;
      rg.addColorStop(0, dark ? `rgba(1,8,18,${rnd(.12, .3).toFixed(2)})` : `rgba(40,120,120,${rnd(.02, .05).toFixed(2)})`); rg.addColorStop(1, 'rgba(0,0,0,0)');
      n.fillStyle = rg; n.fillRect(0, 0, w, h);
    }
  }
  function size() {
    D = Math.min(2, devicePixelRatio || 1); W = c.clientWidth || innerWidth; H = c.clientHeight || innerHeight; c.width = Math.round(W * D); c.height = Math.round(H * D);
    paintBack();
    const top = W * rnd(.25, .75);
    rays = []; for (let i = 0; i < 7; i++) rays.push({ x: top + rnd(-W * .35, W * .35), w: rnd(24, 90), lean: rnd(-.28, .1), len: rnd(.45, .85), a: rnd(.025, .07), s: rnd(.15, .4), p: rnd(0, 6.3) });
    snow = []; const N = Math.round(W * H / 2600);
    for (let i = 0; i < N; i++) { const z = Math.random(); snow.push({ x: Math.random() * W, y: Math.random() * H, z, r: .4 + z * z * 1.8, vx: rnd(-.04, .04), wob: rnd(0, 6.3), ws: rnd(.3, 1) }); }
    glows = []; for (let i = 0; i < Math.round(W / 70); i++) glows.push({ x: Math.random() * W, y: H * rnd(.62, .98), r: rnd(.8, 1.8), p: rnd(0, 6.3), s: rnd(.2, .6), hue: Math.random() < .7 ? '90,230,210' : '120,170,255' });
    draw(0);
  }
  function draw(t) {
    const dt = last ? Math.min(64, t - last) : 16;
    // clear first: if the phone threw away the water picture while the hub was in the background, old frames must not pile up
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#041a2b'; x.fillRect(0, 0, c.width, c.height);
    x.setTransform(D, 0, 0, D, 0, 0); x.drawImage(back, 0, 0, W, H);
    // light shafts from the surface, swaying slowly
    x.globalCompositeOperation = 'lighter';
    for (const r of rays) {
      const sway = still ? 0 : Math.sin(t / 1000 * r.s + r.p) * 18, a = r.a * (still ? 1 : .65 + .35 * Math.sin(t / 1000 * r.s * 1.7 + r.p));
      const x0 = r.x + sway, y1 = H * r.len, x1 = x0 + r.lean * y1;
      const g = x.createLinearGradient(0, 0, 0, y1); g.addColorStop(0, `rgba(150,225,235,${a.toFixed(3)})`); g.addColorStop(1, 'rgba(150,225,235,0)');
      x.fillStyle = g; x.beginPath(); x.moveTo(x0 - r.w * .3, 0); x.lineTo(x0 + r.w * .3, 0); x.lineTo(x1 + r.w, y1); x.lineTo(x1 - r.w, y1); x.closePath(); x.fill();
    }
    // faint glowing specks far below
    for (const s of glows) {
      const a = (still ? .5 : .3 + .3 * Math.sin(t / 1000 * s.s + s.p)) * .8, g = x.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 3.5);
      g.addColorStop(0, `rgba(${s.hue},${a.toFixed(3)})`); g.addColorStop(1, `rgba(${s.hue},0)`); x.fillStyle = g; x.fillRect(s.x - s.r * 6, s.y - s.r * 3.5, s.r * 7, s.r * 7);
    }
    x.globalCompositeOperation = 'source-over';
    // marine snow: tiny bits sinking and drifting
    for (const s of snow) {
      if (!still) { s.y += (.006 + s.z * .014) * dt; s.x += (s.vx + Math.sin(t / 1000 * s.ws + s.wob) * .01) * dt; if (s.y > H + 3) { s.y = -3; s.x = Math.random() * W; } if (s.x < -3) s.x = W + 3; if (s.x > W + 3) s.x = -3; }
      const deep = s.y / H, a = (.12 + .45 * s.z) * (1 - deep * .55);
      x.fillStyle = `rgba(200,230,235,${a.toFixed(3)})`; x.beginPath(); x.arc(s.x, s.y, s.r, 0, 6.283); x.fill();
    }
    // now and then a few bubbles rise and wobble
    if (!still) {
      if (bubbles.length < 14 && Math.random() < .004) { const bx = rnd(W * .05, W * .95), by = H + 10; for (let i = 0, k = 3 + (Math.random() * 6 | 0); i < k; i++) bubbles.push({ x: bx + rnd(-6, 6), y: by + i * rnd(10, 22), r: rnd(1.2, 3.4), v: rnd(.05, .09), p: rnd(0, 6.3) }); }
      for (const b of bubbles) { b.y -= b.v * dt; b.x += Math.sin(t / 300 + b.p) * .15; }
      bubbles = bubbles.filter(b => b.y > -10);
      for (const b of bubbles) {
        const a = .22 * Math.min(1, (H - b.y) / 120 + .2);
        x.strokeStyle = `rgba(200,240,245,${a.toFixed(3)})`; x.lineWidth = .8; x.beginPath(); x.arc(b.x, b.y, b.r, 0, 6.283); x.stroke();
        x.fillStyle = `rgba(230,250,255,${(a * 1.2).toFixed(3)})`; x.beginPath(); x.arc(b.x - b.r * .35, b.y - b.r * .35, b.r * .28, 0, 6.283); x.fill();
      }
    }
    last = t;
  }
  function loop(t) {
    const run = document.getElementById('run');
    if (!document.hidden && !(run && run.classList.contains('on'))) draw(t); else last = 0;
    if (!still) requestAnimationFrame(loop);
  }
  const again = () => { clearTimeout(size.t); size.t = setTimeout(size, 150); };
  addEventListener('resize', again);
  // Android can drop canvas pictures while the hub is hidden: paint everything again on the way back
  document.addEventListener('visibilitychange', () => { if (!document.hidden) size(); });
  c.addEventListener('contextrestored', size); addEventListener('pageshow', e => { if (e.persisted) size(); });
  if (window.ResizeObserver) new ResizeObserver(() => { if (Math.abs(c.clientWidth - W) > 1 || Math.abs(c.clientHeight - H) > 1) again(); }).observe(c);
  size(); if (!still) requestAnimationFrame(loop);
})();
