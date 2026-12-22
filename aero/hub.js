// Frutiger Aero (owner beta): a few clear bubbles drift slowly up over the painted sky (aero/sky-*.jpg) on the hub's #sky canvas.
(() => {
  function start() {
    const c = document.getElementById('sky'); if (!c) return;
    const x = c.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, D = 1, bubs = [], last = 0;
    const rnd = (a, b) => a + Math.random() * (b - a);
    // one bubble drawn once, then scaled: rim, coloured film, highlight window, bounce light
    const S = 128, spr = document.createElement('canvas'); spr.width = spr.height = S;
    {
      const n = spr.getContext('2d'), r = S / 2 - 2, cx = S / 2, cy = S / 2;
      let g = n.createRadialGradient(cx, cy, r * .2, cx, cy, r);
      g.addColorStop(0, 'rgba(255,255,255,.02)'); g.addColorStop(.75, 'rgba(200,240,255,.12)'); g.addColorStop(.93, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      n.fillStyle = g; n.beginPath(); n.arc(cx, cy, r, 0, 7); n.fill();
      g = n.createLinearGradient(cx - r, cy + r, cx + r, cy - r * .2);
      g.addColorStop(0, 'rgba(120,255,200,0)'); g.addColorStop(.3, 'rgba(120,255,200,.3)'); g.addColorStop(.55, 'rgba(255,170,240,.22)'); g.addColorStop(.8, 'rgba(120,200,255,.28)'); g.addColorStop(1, 'rgba(120,200,255,0)');
      n.strokeStyle = g; n.lineWidth = r * .09; n.beginPath(); n.arc(cx, cy, r * .93, Math.PI * .1, Math.PI * 1.05); n.stroke();
      n.save(); n.translate(cx - r * .38, cy - r * .42); n.rotate(-.7); n.scale(1, .55);
      g = n.createRadialGradient(0, 0, 0, 0, 0, r * .42); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.45, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      n.fillStyle = g; n.beginPath(); n.arc(0, 0, r * .42, 0, 7); n.fill(); n.restore();
      g = n.createRadialGradient(cx + r * .45, cy + r * .5, 0, cx + r * .45, cy + r * .5, r * .25); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      n.fillStyle = g; n.beginPath(); n.arc(cx + r * .45, cy + r * .5, r * .25, 0, 7); n.fill();
    }
    const make = y => ({ x: rnd(0, W), y: y == null ? H + rnd(20, 200) : y, r: rnd(6, Math.random() < .15 ? 48 : 22), v: rnd(8, 22), ph: rnd(0, 7), sw: rnd(6, 22) });
    function size() {
      D = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
      c.width = Math.round(W * D); c.height = Math.round(H * D);
      bubs = []; const n = Math.round(Math.min(18, 6 + W * H / 90000)); for (let i = 0; i < n; i++) bubs.push(make(rnd(0, H)));
      draw(0);
    }
    function draw(dt) {
      x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, W, H);
      for (const b of bubs) {
        b.y -= b.v * dt; b.ph += dt * .8;
        if (b.y < -b.r * 2) Object.assign(b, make());
        const bx = b.x + Math.sin(b.ph) * b.sw;
        x.drawImage(spr, bx - b.r, b.y - b.r, b.r * 2, b.r * 2);
      }
    }
    function loop(t) {
      const dt = Math.min(.1, (t - (last || t)) / 1000); last = t;
      if (!document.hidden && !document.querySelector('#run.on')) draw(dt);
      requestAnimationFrame(loop);
    }
    addEventListener('resize', size); size();
    if (!still) requestAnimationFrame(loop);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
