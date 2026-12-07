// The Nautic Online map, drawn for NauticX's mod mode.
// NauticX puts this page in a frame behind its own (see-through) 3D view and moves its camera every frame.
// Everything here is in Nautic Online units; NauticX scales by NMAP.K.
(() => {
  'use strict';
  const $ = id => document.getElementById(id), SEED = 20261115;
  const NMAP = window.NMAP = { K: 4, ready: false, game: null, error: null };
  const origResize = Game.prototype.resize;
  Game.prototype.resize = function () {
    if (!this.editor) return origResize.call(this);
    const dpr = Math.min(devicePixelRatio || 1, 2), gdpr = Math.min(dpr, this.maxDpr || 1.5) * (this.scale || 1);
    this.dpr = dpr; this.w = innerWidth; this.h = innerHeight;
    this.canvas.width = Math.round(this.w * gdpr); this.canvas.height = Math.round(this.h * gdpr); this.ov.width = Math.round(this.w * dpr); this.ov.height = Math.round(this.h * dpr);
    this.gfx.setSize(this.canvas.width, this.canvas.height); this.safeTop = 0; this.safeRight = 0;
  };
  let game;
  try { game = new Game($('game'), $('ov'), SEED, new Builds()); }
  catch (e) { console.error(e); NMAP.error = /^(webgl|webgl2|no three)$/.test(e && e.message) ? 'webgl' : 'code'; return; }
  game.editor = true; game.radius = Device.type === 'phone' ? 3 : Device.type === 'tablet' ? 4 : 5; game.near = Device.type === 'phone' ? 1.2 : 2;
  if (Device.type !== 'computer') { game.maxDpr = 1.25; game.maxClouds = 1000; game.maxLights = 6; } else game.maxDpr = 1.25;
  game.resize(); addEventListener('resize', () => game.resize());
  NMAP.game = game; NMAP.SEA = SEA; NMAP.LIMIT = LIMIT;
  game.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); NMAP.lost = true; });
  game.canvas.addEventListener('webglcontextrestored', () => location.reload());
  // ground height (land or sea) at x,z
  NMAP.ground = (x, z) => Math.max(game.T.ground(x, z), SEA);
  NMAP.land = (x, z) => game.T.ground(x, z);
  // solid triangles near x,z (terrain + landmarks and buildings)
  NMAP.tris = (x, z, r, out) => {
    out = out || [];
    const C = typeof CELL !== 'undefined' ? CELL : 4;
    for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++) game.T.cellTris(i, j, out);
    game.St.grid.near(x, z, r, out);
    return out;
  };
  NMAP.solids = (x, z, r, out) => { out = out || []; game.St.grid.near(x, z, r, out); return out; };
  // draw one frame from this camera (eye/target in map units, fov in radians)
  const TIMES = { day: { dark: 0, sun: 1.15 }, sunset: { dark: 0.36, sun: 2.95 }, night: { dark: 0.74, sun: 4.6 } };
  NMAP.time = 'day';
  let last = performance.now();
  NMAP.drawAt = (eye, target, fov, focus, dark, sun) => NMAP.draw(eye, target, fov, focus, null, dark, sun);
  NMAP.draw = (eye, target, fov, focus, players, dark, sun) => {
    if (NMAP.lost) return;
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    game.fov = fov; game.cam.eye = eye; game.cam.target = target;
    const d = [target[0] - eye[0], target[2] - eye[2]]; game.cam.yaw = Math.atan2(-d[0], -d[1]); game.cam.pitch = Math.atan2(eye[1] - target[1], Math.hypot(d[0], d[1]) || 1e-3);
    const T = dark != null ? { dark, sun } : TIMES[NMAP.time] || TIMES.day, me = { p: focus || target };
    try {
      game.updateCreatures(dt, me, players || [], T.dark > 0.5, (now / 1000) % 100000);
      game.render(players || [], me, { now, dt, dark: T.dark, sunAngle: T.sun, items: [], budget: Device.type === 'phone' ? 6 : 9 });
    } catch (e) { console.error(e); }
  };
  NMAP.ready = true;
  if (parent !== window && parent.NMAP_READY) try { parent.NMAP_READY(NMAP); } catch (e) {}
})();
