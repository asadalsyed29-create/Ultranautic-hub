// Frame counter for the hub's three.js games (Thrustwalker, Mimic Planets, Star Garden, Gulper Night, Cosmic Coaster),
// shown to everyone: frames a second, the time each frame's drawing takes, how sharp it draws, the screen size,
// draw calls and triangles, shadows, and the graphics chip. Tap it to switch between all of that and just the frames.
// Load it after three.min.js and before the game: it keeps hold of the renderer the game makes.
(() => {
  const T = window.THREE; if (!T || !T.WebGLRenderer || T.WebGLRenderer.__hubFps) return;
  const Orig = T.WebGLRenderer, all = []; let R = null, el = null, n = 0, t0 = 0, work = 0, gpu = '';
  let full = true; try { full = localStorage.getItem('hub.fps.full') !== '0'; } catch (e) { }
  function Wrapped(o) {
    const r = new Orig(o); r.__fps = { calls: 0, tris: 0 }; all.push(r);
    const draw = r.render.bind(r);
    r.render = (scene, cam) => {
      const w = performance.now(); draw(scene, cam); work += performance.now() - w;
      if (scene && scene.isScene) { const f = r.__fps; f.calls = Math.max(f.calls, r.info.render.calls); f.tris = Math.max(f.tris, r.info.render.triangles); f.used = true; }
    };
    return r;
  }
  Wrapped.prototype = Orig.prototype; Wrapped.__hubFps = true;
  try { T.WebGLRenderer = Wrapped; } catch (e) { return; }
  function box() {
    el = document.createElement('div');
    el.style.cssText = 'position:fixed;left:50%;top:2px;transform:translateX(-50%);z-index:9999;font:11px/1.3 monospace;color:#fff;background:rgba(0,0,0,.55);padding:1px 6px;white-space:pre;text-align:center;pointer-events:auto;user-select:none;-webkit-user-select:none';
    el.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); full = !full; try { localStorage.setItem('hub.fps.full', full ? '1' : '0'); } catch (er) { } });
    document.body.appendChild(el);
  }
  function chip() {
    if (gpu || !R) return gpu; try { const gl = R.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String((x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) || '?').replace(/\s*\(.*$/, '').slice(0, 40); } catch (e) { gpu = '?'; } return gpu;
  }
  function tick(now) {
    requestAnimationFrame(tick);
    // the game's main picture is the biggest canvas that drew this second (small preview renderers don't count)
    let best = null, area = 0; for (const r of all) { const c = r.domElement, a = c.width * c.height; if (r.__fps.used !== false && a > area) { area = a; best = r; } }
    if (best) R = best; if (!R) return; if (!el) { if (!document.body) return; box(); }
    n++; if (!t0) t0 = now; if (now - t0 < 1000) return;
    const fps = Math.round(n * 1000 / (now - t0)), ms = (work / n).toFixed(1), cv = R.domElement, pr = R.getPixelRatio(), calls = R.__fps.calls, tris = R.__fps.tris;
    el.textContent = !full ? fps + ' fps' : fps + ' fps · ' + ms + ' ms drawing · ' + Math.round(pr * 100) + '% sharp' + (R.shadowMap && !R.shadowMap.enabled ? ' · no shadows' : '') + '\n' + chip() + ' · ' + cv.width + 'x' + cv.height + ' · ' + calls + ' draws · ' + Math.round(tris / 1000) + 'k tris';
    n = 0; work = 0; t0 = now; for (const r of all) { r.__fps.calls = r.__fps.tris = 0; r.__fps.used = false; }
  }
  requestAnimationFrame(tick);
})();
