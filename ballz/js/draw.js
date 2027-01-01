// Ballz drawing: painted balls, a brushed-steel container, steel spikes, pops and the big explosion.
'use strict';
const PALETTE = ['#e5533d', '#f28c28', '#f2c230', '#8cc63f', '#2fa86b', '#1fa5a5', '#3a9ad9', '#3f5fd1', '#7b4fd0', '#c545a6', '#f07aa0', '#ece6da'];
const Draw = (() => {
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, t) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',') + ')';
  const sprites = new Map();
  // one painted ball picture per colour, drawn once and reused for every ball
  function sprite(col, style = 'glossy') {
    const key = col + style; let s = sprites.get(key); if (s) return s;
    if (style !== 'glossy') { s = styled(col, style); sprites.set(key, s); return s; }
    const S = 96, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), m = S / 2, r = S / 2 - 2;
    const base = hex(col), W = [255, 250, 240], K = [18, 16, 22];
    // body: light from the top left
    let gr = g.createRadialGradient(m - r * 0.38, m - r * 0.42, r * 0.04, m, m, r);
    gr.addColorStop(0, mix(base, W, 0.55)); gr.addColorStop(0.28, mix(base, W, 0.12)); gr.addColorStop(0.7, col); gr.addColorStop(0.93, mix(base, K, 0.42)); gr.addColorStop(1, mix(base, K, 0.6));
    g.fillStyle = gr; g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.fill();
    // light bouncing back from below
    gr = g.createRadialGradient(m + r * 0.35, m + r * 0.62, 0, m + r * 0.35, m + r * 0.62, r * 0.55);
    gr.addColorStop(0, 'rgba(255,255,255,0.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.save(); g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.clip(); g.fillStyle = gr; g.fillRect(0, 0, S, S);
    // fine texture so it doesn't look like flat plastic
    const id = g.getImageData(0, 0, S, S), d = id.data;
    for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const n = (Math.random() - 0.5) * 9; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    g.putImageData(id, 0, 0); g.restore();
    // shine
    g.save(); g.translate(m - r * 0.36, m - r * 0.44); g.rotate(-0.65); g.scale(1, 0.62);
    gr = g.createRadialGradient(0, 0, 0, 0, 0, r * 0.3); gr.addColorStop(0, 'rgba(255,255,255,0.92)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * 0.3, 0, Math.PI * 2); g.fill(); g.restore();
    // thin dark rim
    g.strokeStyle = mix(base, K, 0.72); g.globalAlpha = 0.55; g.lineWidth = 1.5; g.beginPath(); g.arc(m, m, r - 0.5, 0, Math.PI * 2); g.stroke();
    sprites.set(key, c); return c;
  }
  // the other ball looks: matte rubber, see-through glass, polished metal
  function styled(col, style) {
    const S = 96, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), m = S / 2, r = S / 2 - 2;
    const base = hex(col), W = [255, 250, 240], K = [18, 16, 22];
    let gr;
    if (style === 'plain') {
      g.fillStyle = col; g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.fill();
      return c;
    }
    if (style === 'matte') {
      gr = g.createRadialGradient(m - r * 0.3, m - r * 0.35, r * 0.1, m, m, r * 1.05);
      gr.addColorStop(0, mix(base, W, 0.22)); gr.addColorStop(0.6, col); gr.addColorStop(1, mix(base, K, 0.5));
      g.fillStyle = gr; g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.fill();
      const id = g.getImageData(0, 0, S, S), d = id.data;
      for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const n = (Math.random() - 0.5) * 22; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
      g.putImageData(id, 0, 0);
    } else if (style === 'glass') {
      gr = g.createRadialGradient(m, m, r * 0.2, m, m, r);
      gr.addColorStop(0, 'rgba(' + base.join(',') + ',0.16)'); gr.addColorStop(0.75, 'rgba(' + base.join(',') + ',0.32)'); gr.addColorStop(1, 'rgba(' + base.map(v => v * 0.6 | 0).join(',') + ',0.85)');
      g.fillStyle = gr; g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.fill();
      // light gathered on the far side
      gr = g.createRadialGradient(m + r * 0.3, m + r * 0.45, 0, m + r * 0.3, m + r * 0.45, r * 0.5); gr.addColorStop(0, 'rgba(' + mix(base, W, 0.6).slice(4, -1) + ',0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1.5; g.beginPath(); g.arc(m, m, r - 1.5, Math.PI * 1.05, Math.PI * 1.6); g.stroke();
    } else if (style === 'metal') {
      gr = g.createLinearGradient(0, m - r, 0, m + r);
      const L = mix(base, W, 0.75), M = mix(base, [120, 124, 132], 0.6), D = mix(base, K, 0.7);
      gr.addColorStop(0, L); gr.addColorStop(0.42, M); gr.addColorStop(0.5, D); gr.addColorStop(0.62, mix(base, W, 0.3)); gr.addColorStop(1, mix(base, K, 0.4));
      g.fillStyle = gr; g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.fill();
    }
    // shine (none on matte)
    if (style !== 'matte') {
      g.save(); g.translate(m - r * 0.36, m - r * 0.44); g.rotate(-0.65); g.scale(1, 0.62);
      gr = g.createRadialGradient(0, 0, 0, 0, 0, r * 0.3); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * 0.3, 0, Math.PI * 2); g.fill(); g.restore();
    }
    g.strokeStyle = mix(base, K, 0.72); g.globalAlpha = style === 'glass' ? 0.3 : 0.55; g.lineWidth = 1.5; g.beginPath(); g.arc(m, m, r - 0.5, 0, Math.PI * 2); g.stroke();
    return c;
  }
  const colorOf = (b, cfg) => cfg.colors === 'one' ? cfg.color : PALETTE[((b.col % PALETTE.length) + PALETTE.length) % PALETTE.length];
  const BGS = { slate: ['#2a2f38', '#1a1d24', '#0c0d11'], night: ['#1b2440', '#0e1428', '#05070f'], ocean: ['#1d4a5c', '#123240', '#081a22'], paper: ['#efe6d2', '#e2d6bd', '#c8b994'], black: ['#121212', '#080808', '#000000'], plum: ['#3a2440', '#24162a', '#120a16'] };
  const bgs = {};
  // the backdrop: a painted wall with soft light and grain
  function backdrop(W, H, kind = 'slate') {
    let bg = bgs[kind]; if (bg && bg.width === W && bg.height === H) return bg;
    bg = bgs[kind] = document.createElement('canvas'); bg.width = W; bg.height = H; const g = bg.getContext('2d');
    const C = BGS[kind] || BGS.slate;
    let gr = g.createRadialGradient(W * 0.45, H * 0.38, 0, W * 0.5, H * 0.5, Math.hypot(W, H) * 0.62);
    gr.addColorStop(0, C[0]); gr.addColorStop(0.55, C[1]); gr.addColorStop(1, C[2]);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const id = g.getImageData(0, 0, W, H), d = id.data;
    for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 10; d[i] += n; d[i + 1] += n; d[i + 2] += n * 1.1; }
    g.putImageData(id, 0, 0);
    // a few soft blotches, like a painted wall
    if (kind === 'night') for (let k = 0; k < W * H / 2500; k++) { const x = Math.random() * W, y = Math.random() * H, r = Math.random() < 0.93 ? 0.6 + Math.random() * 0.7 : 1.3 + Math.random(); g.fillStyle = 'rgba(255,' + (235 + Math.random() * 20 | 0) + ',' + (210 + Math.random() * 45 | 0) + ',' + (0.3 + Math.random() * 0.6) + ')'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
    for (let k = 0; k < 14; k++) { const x = Math.random() * W, y = Math.random() * H, r = (0.1 + Math.random() * 0.25) * Math.max(W, H); gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, Math.random() < 0.5 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.05)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    return bg;
  }
  const particles = [];
  function burst(x, y, col, n, speed, kind) {
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = speed * (0.3 + Math.random()); particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.5, max: 1, size: 0.006 + Math.random() * 0.012, col, kind }); }
  }
  const rings = [];
  let shake = 0, flash = 0;
  function onEvents(sim, events) {
    const cfg = sim.cfg;
    for (const e of events) {
      if (e.t === 'pop') { const col = cfg.colors === 'one' ? cfg.color : PALETTE[((e.v % PALETTE.length) + PALETTE.length) % PALETTE.length]; burst(e.x, e.y, col, 14, 1.1, 'bit'); rings.push({ x: e.x, y: e.y, r: 0.01, life: 0.35, max: 0.35, col }); }
      else if (e.t === 'spike') burst(e.x, e.y, '#ffe9b8', 5, 1.4, 'spark');
      else if (e.t === 'escape') rings.push({ x: e.x, y: e.y, r: 0.01, life: 0.4, max: 0.4, col: '#dfe6ee' });
      else if (e.t === 'dup') rings.push({ x: e.x, y: e.y, r: 0.005, life: 0.3, max: 0.3, col: '#ffffff', thin: 1 });
      else if (e.t === 'explode') { shake = 0.08; flash = 1; rings.push({ x: e.x, y: e.y, r: 0.4, life: 0.9, max: 0.9, col: '#fff3dc', big: 1 }); burst(e.x, e.y, '#ffd9a0', 60, 3.2, 'spark'); burst(e.x, e.y, '#9aa3ad', 40, 2.2, 'bit'); }
      else if (e.t === 'peg' && cfg.pegSparks) burst(e.x, e.y, '#ffffff', 2, 0.6, 'spark');
    }
  }
  // the container's wall: brushed steel, drawn just outside where the balls touch
  function wallPath(g, geo, R, T) {
    const RR = R + T / 2;
    if (!geo.N) {
      // join the little pieces into whole arcs so there are no seams
      const arcs = [];
      for (const s of geo.solids) { const l = arcs[arcs.length - 1]; if (l && Math.abs(l[1] - s[0]) < 1e-6) l[1] = s[1]; else arcs.push([s[0], s[1]]); }
      if (arcs.length > 1 && Math.abs(wrap(arcs[arcs.length - 1][1]) - wrap(arcs[0][0])) < 1e-6) { arcs[0][0] = arcs[arcs.length - 1][0] - TAU; arcs.pop(); }
      if (arcs.length === 1 && arcs[0][1] - arcs[0][0] > TAU - 1e-4) { g.beginPath(); g.arc(0, 0, RR, 0, TAU); g.stroke(); return; }
      for (const a of arcs) { g.beginPath(); g.arc(0, 0, RR, a[0], a[1]); g.stroke(); }
      return;
    }
    // polygon: solid pieces, pushed out by half the wall's thickness
    g.beginPath();
    for (let i = 0; i < geo.segs.length; i++) {
      const s = geo.segs[i], p1 = geo.ray(s.a1, R + T / 2 / Math.cos(Math.PI / geo.N)), p2 = geo.ray(s.a2, R + T / 2 / Math.cos(Math.PI / geo.N));
      const x1 = Math.cos(s.a1) * p1.d, y1 = Math.sin(s.a1) * p1.d, x2 = Math.cos(s.a2) * p2.d, y2 = Math.sin(s.a2) * p2.d;
      const prev = geo.segs[(i - 1 + geo.segs.length) % geo.segs.length], joined = Math.abs(wrap(prev.a2) - wrap(s.a1)) < 1e-6 && geo.segs.length > 1;
      if (!joined || i === 0) g.moveTo(x1, y1); g.lineTo(x2, y2);
    }
    g.stroke();
  }
  const WALLS = { steel: ['#e4e7eb', '#aab1ba', '#c9ced5', '#5d646e'], gold: ['#f8e7a6', '#c99d36', '#e9cd70', '#6e4f12'], copper: ['#f6c7a6', '#b86b3d', '#dc9364', '#5a2a12'],
    wood: ['#d6a86c', '#8d5b2d', '#ad7845', '#4a2d14'], dark: ['#7a808c', '#3a3f48', '#555b66', '#15171b'], white: ['#ffffff', '#d8d6d0', '#eceae4', '#8f8c86'], glass: ['rgba(230,245,255,0.75)', 'rgba(160,200,230,0.35)', 'rgba(200,230,250,0.55)', 'rgba(90,130,170,0.45)'] };
  function frame(g, sim, W, H, opts = {}) {
    const cfg = sim.cfg, dpr = opts.dpr || 1;
    const scale = Math.min(W, H) * (opts.fit || 0.42) * (opts.preview ? 1 : (cfg.zoom || 1));
    sim.view.hw = W / 2 / scale; sim.view.hh = H / 2 / scale;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(backdrop(W, H, cfg.bg), 0, 0);
    let sx = 0, sy = 0; if (shake > 0 && !opts.preview) { sx = (Math.random() - 0.5) * shake * scale; sy = (Math.random() - 0.5) * shake * scale; }
    const OY = opts.oy || 0; sim.view.oy = OY / scale;
    g.setTransform(scale, 0, 0, scale, W / 2 + sx, H / 2 + sy + OY);
    const geo = sim.geo, R = sim.R, T = 0.045;
    // the count in the middle
    if (cfg.showCount && !opts.preview) {
      const n = sim.inside; g.save(); g.setTransform(1, 0, 0, 1, W / 2 + sx, H / 2 + sy + OY);
      g.font = '700 ' + Math.round(scale * 0.42) + 'px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = cfg.bg === 'paper' ? 'rgba(40,30,20,0.1)' : 'rgba(236,230,218,0.08)'; g.fillText(String(n), sim.cx * scale, sim.cy * scale + scale * 0.02); g.restore();
    }
    if (!sim.exploded) {
      g.save(); g.translate(sim.cx, sim.cy); g.rotate(sim.theta);
      // a faint glassy floor inside the container
      g.beginPath();
      if (!geo.N) g.arc(0, 0, R, 0, Math.PI * 2); else for (let k = 0; k <= geo.N; k++) { const a = geo.off + k * TAU / geo.N, p = geo.ray(a + 1e-4); k ? g.lineTo(Math.cos(a) * p.d, Math.sin(a) * p.d) : g.moveTo(Math.cos(a) * p.d, Math.sin(a) * p.d); }
      g.fillStyle = cfg.bg === 'paper' ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.025)'; g.fill();
      g.lineCap = 'butt'; g.lineJoin = 'miter';
      // dark underside, steel body, bright edge line
      // the light stays at the top left while the container turns
      const ca = Math.cos(-sim.theta), sa = Math.sin(-sim.theta), rx = (x, y) => x * ca - y * sa, ry = (x, y) => x * sa + y * ca;
      const WC = WALLS[cfg.wall] || WALLS.steel;
      const st = g.createLinearGradient(rx(-R, -R), ry(-R, -R), rx(R, R), ry(R, R)); st.addColorStop(0, WC[0]); st.addColorStop(0.35, WC[1]); st.addColorStop(0.55, WC[2]); st.addColorStop(1, WC[3]);
      g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = T + 0.012; wallPath(g, geo, R + 0.004, T);
      g.strokeStyle = st; g.lineWidth = T; wallPath(g, geo, R, T);
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 0.004; wallPath(g, geo, R + T * 0.4, 0);
      g.strokeStyle = 'rgba(20,22,28,0.55)'; g.lineWidth = 0.004; wallPath(g, geo, R - T * 0.48 + 0.002, T);
      // spikes
      for (const s of geo.spikes) spikeShape(g, s.px, s.py, s.lx, s.ly, s.rx, s.ry, s.bx, s.by, cfg.wall);
      // pegs: short posts seen from above
      for (const p of geo.pegs) {
        const gr = g.createRadialGradient(p.x + rx(-p.r * 0.35, -p.r * 0.35), p.y + ry(-p.r * 0.35, -p.r * 0.35), p.r * 0.1, p.x, p.y, p.r);
        gr.addColorStop(0, WC[0]); gr.addColorStop(0.7, WC[1]); gr.addColorStop(1, WC[3]);
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(p.x, p.y, p.r + 0.005, 0, Math.PI * 2); g.fill();
        g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    }
    // shards of a burst container
    for (const s of sim.shards) {
      g.save(); g.translate(s.x, s.y); g.rotate(s.a); g.globalAlpha = Math.min(1, s.life);
      if (s.spike) spikeShape(g, s.p[0][0], s.p[0][1], s.p[1][0], s.p[1][1], s.p[2][0], s.p[2][1], (s.p[1][0] + s.p[2][0]) / 2, (s.p[1][1] + s.p[2][1]) / 2);
      else { g.beginPath(); g.moveTo(s.p[0][0], s.p[0][1]); for (let k = 1; k < s.p.length; k++) g.lineTo(s.p[k][0], s.p[k][1]); g.closePath(); const gr = g.createLinearGradient(-0.05, -0.05, 0.05, 0.05); gr.addColorStop(0, '#dfe3e8'); gr.addColorStop(1, '#646b75'); g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 0.003; g.stroke(); }
      g.restore();
    }
    // trails
    const B = sim.balls, trails = cfg.trails && B.length < 700;
    if (trails) {
      g.lineCap = 'round';
      for (const b of B) {
        if (!b.tr) { b.tr = new Float32Array(20); b.tn = 0; }
        const k = (b.tn % 10) * 2; b.tr[k] = b.x; b.tr[k + 1] = b.y; b.tn++;
        const n = Math.min(10, b.tn); if (n < 2) continue;
        g.strokeStyle = colorOf(b, cfg);
        for (let j = 1; j < n; j++) {
          const i0 = ((b.tn - j) % 10) * 2, i1 = ((b.tn - j - 1 + 10) % 10) * 2;
          g.globalAlpha = 0.28 * (1 - j / n); g.lineWidth = b.r * 1.5 * (1 - j / n);
          g.beginPath(); g.moveTo(b.tr[i0], b.tr[i0 + 1]); g.lineTo(b.tr[i1], b.tr[i1 + 1]); g.stroke();
        }
      }
      g.globalAlpha = 1;
    }
    // balls
    const bst = cfg.ballStyle || 'plain';
    for (const b of B) { const sp = sprite(colorOf(b, cfg), bst); g.drawImage(sp, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2); }
    // pops, sparks, rings
    const dt = opts.dt || 0.016;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]; p.life -= dt; if (p.life <= 0) { particles[i] = particles[particles.length - 1]; particles.pop(); continue; }
      p.vy += (p.kind === 'bit' ? 1.6 : 0.6) * dt; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt;
      g.globalAlpha = Math.min(1, p.life * 2); g.fillStyle = p.col;
      if (p.kind === 'spark') { g.strokeStyle = p.col; g.lineWidth = p.size * 0.5; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.025, p.y - p.vy * 0.025); g.stroke(); }
      else { g.beginPath(); g.arc(p.x, p.y, p.size, 0, Math.PI * 2); g.fill(); }
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i]; r.life -= dt; if (r.life <= 0) { rings.splice(i, 1); continue; }
      const t = 1 - r.life / r.max; g.globalAlpha = (1 - t) * (r.big ? 0.8 : 0.6); g.strokeStyle = r.col; g.lineWidth = r.big ? 0.05 * (1 - t) : r.thin ? 0.004 : 0.008;
      g.beginPath(); g.arc(r.x, r.y, r.r + t * (r.big ? 2.6 : r.thin ? 0.06 : 0.12), 0, Math.PI * 2); g.stroke();
    }
    g.globalAlpha = 1;
    if (flash > 0) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = 'rgba(255,244,225,' + (flash * 0.55) + ')'; g.fillRect(0, 0, W, H); flash = Math.max(0, flash - dt * 2.2); }
    shake = Math.max(0, shake - dt * 0.06);
    return scale;
  }
  const SPK = { steel: ['#d3d8de', '#7e8690'], gold: ['#f1d98a', '#9c7424'], copper: ['#eaa77c', '#8a4521'], wood: ['#d9d2c4', '#8f877a'], dark: ['#9aa0aa', '#3f444c'], white: ['#f4f2ee', '#a9a6a0'], glass: ['#e3eef6', '#8aa3b8'] };
  function spikeShape(g, px, py, lx, ly, rx, ry, bx, by, wall) {
    const C = SPK[wall] || SPK.steel;
    // two faces: the lit half and the shaded half
    g.beginPath(); g.moveTo(px, py); g.lineTo(lx, ly); g.lineTo(bx, by); g.closePath(); g.fillStyle = C[0]; g.fill();
    g.beginPath(); g.moveTo(px, py); g.lineTo(bx, by); g.lineTo(rx, ry); g.closePath(); g.fillStyle = C[1]; g.fill();
    g.beginPath(); g.moveTo(px, py); g.lineTo(lx, ly); g.lineTo(rx, ry); g.closePath(); g.strokeStyle = 'rgba(25,28,34,0.8)'; g.lineWidth = 0.0035; g.stroke();
  }
  function clear() { particles.length = 0; rings.length = 0; shake = 0; flash = 0; }
  return { frame, onEvents, sprite, clear, colorOf };
})();
