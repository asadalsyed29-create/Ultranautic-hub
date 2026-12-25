// Thrustwalker sound: music loops that fade into each other (one per world and per place), recorded sound effects,
// and looping sounds whose volume follows the game (the head thruster, the sea, the wind). Starts on the first tap.
const Sound = (() => {
  const MUSIC = ['cove', 'mill', 'clock', 'green', 'mine', 'frost', 'rink', 'obs', 'lodge', 'shaft'];
  const FX = ['step', 'jump', 'burst', 'hover', 'dash', 'land', 'drop', 'crate', 'splash', 'door', 'unlock', 'nope', 'talk', 'pick', 'put', 'pour', 'pump', 'beep', 'lift', 'ring', 'gear', 'click', 'chip', 'core', 'upgrade', 'liftoff', 'print', 'spray', 'sea', 'wind'];
  let ctx = null, musicG, sfxG, buf = {}, vol = { music: 0.6, sfx: 0.85 }, mus = {}, want = 'cove', loading = {};
  try { Object.assign(vol, JSON.parse(localStorage.getItem('thrust.sound') || '{}')); } catch (e) { }
  function get(f) { if (buf[f] || loading[f]) return; loading[f] = 1; fetch('audio/' + f + '.mp3').then(r => r.arrayBuffer()).then(a => ctx.decodeAudioData(a)).then(b => { buf[f] = b; if (MUSIC.includes(f) && f === want) startMusic(f); }).catch(() => { loading[f] = 0; }); }
  function start() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); musicG = ctx.createGain(); sfxG = ctx.createGain(); musicG.connect(ctx.destination); sfxG.connect(ctx.destination); set();
    FX.forEach(get); get(want);
  }
  // only the music the game wants is loaded and heard; the old one fades out
  function startMusic(f) { if (mus[f]) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[f]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(musicG); s.start(); mus[f] = { s, g }; g.gain.setTargetAtTime(1, ctx.currentTime, 0.6); }
  function music(name) {
    if (name === want) return; want = name; if (!ctx) return;
    for (const [f, m] of Object.entries(mus)) if (f !== name) { m.g.gain.setTargetAtTime(0, ctx.currentTime, 0.5); const s = m.s; setTimeout(() => { try { s.stop(); } catch (e) { } }, 2500); delete mus[f]; }
    if (buf[name]) startMusic(name); else get(name);
  }
  function play(name, v = 1, rate = 1) { if (!ctx || !buf[name]) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[name]; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); g.connect(sfxG); s.start(); return s; }
  const loops = {};
  function loop(name, v, rate = 1) {
    if (!ctx || !buf[name]) return; let L = loops[name];
    if (!L) { if (v <= 0.001) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[name]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(sfxG); s.start(); L = loops[name] = { s, g }; }
    L.g.gain.setTargetAtTime(Math.max(0, v), ctx.currentTime, 0.08); L.s.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.08);
  }
  function set(o) { if (o) Object.assign(vol, o); localStorage.setItem('thrust.sound', JSON.stringify(vol)); if (musicG) { musicG.gain.value = vol.music * 0.55; sfxG.gain.value = vol.sfx; } }
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });
  return { start, play, loop, music, set, MUSIC, FX, get vol() { return vol; } };
})();
