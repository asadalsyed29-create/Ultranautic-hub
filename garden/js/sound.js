// Space Fruit Garden sound: one looping music track and short sound effects (Web Audio, starts on the first tap).
const Sound = (() => {
  const FILES = ['garden', 'take', 'plant', 'harvest', 'combine', 'discover', 'click', 'open', 'grown'];
  let ctx = null, musicG, sfxG, buf = {}, music = null, vol = { music: 0.6, sfx: 0.8 };
  try { Object.assign(vol, JSON.parse(localStorage.getItem('garden.sound') || '{}')); } catch (e) { }
  function start() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); musicG = ctx.createGain(); sfxG = ctx.createGain(); musicG.connect(ctx.destination); sfxG.connect(ctx.destination); set();
    for (const f of FILES) fetch('audio/' + f + '.mp3').then(r => r.arrayBuffer()).then(a => ctx.decodeAudioData(a)).then(b => { buf[f] = b; if (f === 'garden') playMusic(); }).catch(() => { });
  }
  function playMusic() { if (!ctx || !buf.garden || music) return; music = ctx.createBufferSource(); music.buffer = buf.garden; music.loop = true; music.connect(musicG); music.start(); }
  function play(name, v = 1, rate = 1) { if (!ctx || !buf[name]) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[name]; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); g.connect(sfxG); s.start(); }
  function set(o) { if (o) Object.assign(vol, o); localStorage.setItem('garden.sound', JSON.stringify(vol)); if (musicG) { musicG.gain.value = vol.music * 0.55; sfxG.gain.value = vol.sfx; } }
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });
  return { start, play, set, get vol() { return vol; } };
})();
