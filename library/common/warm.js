// Warm-up loading screen for the hub's 3D games. Right after you go into a world the game is still building its
// shaders, sending textures to the graphics chip and finding its sharpness, so the first seconds are jerky.
// HubWarm.run({ renderer, scene, camera }) covers the screen, gets the shaders built up front (renderer.compile with
// everything in the scene shown for a moment), lets the game run behind the cover and lifts it once the frames are
// smooth (or have stopped getting better), and after 10 seconds at most.
window.HubWarm = (() => {
  let busy = false;
  function cover() {
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;inset:0;z-index:9990;background:#14181d;color:#ece8dc;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;font:15px/1.35 "Segoe UI",Roboto,Arial,sans-serif;pointer-events:auto;touch-action:none';
    el.innerHTML = '<b style="font-size:20px">Getting the world ready</b><div style="width:min(320px,60vw);height:6px;background:#2a3038"><div style="height:100%;width:0;background:#e08a3a"></div></div><span style="font-size:13px;color:#a8a598"></span>';
    document.body.appendChild(el); return { el, bar: el.children[1].firstChild, note: el.children[2] };
  }
  function compile(R, scene, camera) {
    if (!R || !scene || !camera || !R.compile) return;
    const shown = []; scene.traverse(o => { if (!o.visible) { o.visible = true; shown.push(o); } });
    try { R.compile(scene, camera); } catch (e) { } finally { for (const o of shown) o.visible = false; }
  }
  function run(o = {}) {
    if (busy) return Promise.resolve(); busy = true;
    const c = cover(), MIN = o.min || 1500, MAX = o.max || 10000, t0 = performance.now();
    compile(o.renderer, o.scene, o.camera);
    return new Promise(done => {
      const dts = [], secs = []; let last = performance.now(), secN = 0, secT = last;
      const step = now => {
        const dt = now - last; last = now; if (dt > 0 && dt < 1000) { dts.push(dt); if (dts.length > 20) dts.shift(); }
        secN++; if (now - secT >= 1000) { secs.push(secN * 1000 / (now - secT)); secN = 0; secT = now; }
        const el = now - t0, avg = dts.reduce((a, b) => a + b, 0) / (dts.length || 1), fps = 1000 / avg;
        c.bar.style.width = Math.min(100, el / MAX * 100) + '%'; c.note.textContent = dts.length > 5 ? Math.round(fps) + ' fps' : '';
        // smooth enough, or no longer getting better over the last three seconds
        const flat = secs.length >= 4 && Math.abs(secs[secs.length - 1] - secs[secs.length - 3]) <= Math.max(2, secs[secs.length - 3] * 0.06);
        if (el > MAX || (el > MIN && dts.length >= 20 && (fps >= 40 || flat))) { c.el.remove(); busy = false; done(); return; }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
  return { run };
})();
