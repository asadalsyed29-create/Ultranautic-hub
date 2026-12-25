// Space Track Builder sound: one looping music track and short sound effects (Web Audio, starts on the first tap).
const Sound = (() => {
  const FILES = ['tracks', 'click', 'open', 'take', 'snap', 'remove', 'portal', 'spawn', 'boost', 'brake', 'wind', 'rattle', 'jump', 'land', 'roll'];
  let ctx = null, musicG, sfxG, buf = {}, music = null, vol = { music: 0.6, sfx: 0.8 };
  try { Object.assign(vol, JSON.parse(localStorage.getItem('tracks.sound') || '{}')); } catch (e) { }
  function start() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); musicG = ctx.createGain(); sfxG = ctx.createGain(); musicG.connect(ctx.destination); sfxG.connect(ctx.destination); set();
    for (const f of FILES) fetch('audio/' + f + '.mp3').then(r => r.arrayBuffer()).then(a => ctx.decodeAudioData(a)).then(b => { buf[f] = b; if (f === 'tracks') playMusic(); }).catch(() => { });
  }
  function playMusic() { if (!ctx || !buf.tracks || music) return; music = ctx.createBufferSource(); music.buffer = buf.tracks; music.loop = true; music.connect(musicG); music.start(); }
  function play(name, v = 1, rate = 1) { if (!ctx || !buf[name]) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[name]; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); g.connect(sfxG); s.start(); }
  // a looping sound whose volume and speed follow the game (the ball rolling, the ship's wind and rails)
  const loops = {};
  function loop(name, v, rate = 1) {
    if (!ctx || !buf[name]) return; let L = loops[name];
    if (!L) { if (v <= 0.001) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[name]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(sfxG); s.start(); L = loops[name] = { s, g }; }
    L.g.gain.setTargetAtTime(Math.max(0, v), ctx.currentTime, 0.06); L.s.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.06);
  }
  function set(o) { if (o) Object.assign(vol, o); localStorage.setItem('tracks.sound', JSON.stringify(vol)); if (musicG) { musicG.gain.value = vol.music * 0.55; sfxG.gain.value = vol.sfx; } }
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });
  return { start, play, loop, set, get vol() { return vol; } };
})();
