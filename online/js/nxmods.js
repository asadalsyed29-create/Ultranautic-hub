// NauticX mods inside Nautic Online: the mod runs in a see-through NauticX frame over the game.
// The game draws the map and moves the player; the mod's parts, bots, code and buttons come from NauticX.
window.NXRun = (() => {
  let fr = null, run = null, sig = '';
  const R = { on: false };
  // every NauticX mod of the server runs together in one frame
  R.load = (mods, game, api) => {
    mods = (mods || []).filter(m => m && typeof m.nx === 'string');
    const s = mods.map(m => m.id + ':' + (m.edited || 0) + ':' + m.nx.length).join('|');
    if (s === sig && (fr || !mods.length)) return; R.stop(); sig = s; if (!mods.length) return;
    window.NXHOST = { api, map: makeNMap(game), datas: mods.map(m => m.nx), names: mods.map(m => m.name), ready: r => { run = r; R.on = true; } };
    fr = document.createElement('iframe');
    fr.src = '../nauticx/?app=1&mod=1&run=1&v=1';
    fr.setAttribute('tabindex', '-1'); fr.setAttribute('aria-hidden', 'true'); fr.allowTransparency = true;
    fr.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;pointer-events:none;background:transparent;color-scheme:normal';
    const ov = document.getElementById('ov'); ov.parentNode.insertBefore(fr, ov);
    game.nx = { collide: (b, push) => { if (run) run.collide(b, push); } };
    R.game = game;
  };
  R.stop = () => { if (run) try { run.stop(); } catch (e) {} run = null; R.on = false; sig = ''; if (fr) fr.remove(); fr = null; if (R.game) R.game.nx = null; };
  // one frame: returns what the mod did to the player (or null)
  R.frame = (dt, game, body, grounded, players) => {
    if (!run) return null; const c = game.cam;
    try { return run.frame(dt, { eye: c.eye, tgt: c.target, fov: game.fov }, { p: body.p, v: body.v, r: body.r, grounded }, (players || []).filter(q => q && q.p).map(q => [q.p[0], q.p[1], q.p[2], q.r || 0.45])); } catch (e) { console.error('NauticX mod', e); return null; }
  };
  R.tap = (x, y) => { if (!run) return false; try { return run.tap(x, y); } catch (e) { return false; } };
  return R;
})();
