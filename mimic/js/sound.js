// Mimic Planets sound: music loops that fade into each other (space, stalking, the brain network), recorded sound
// effects and looping sounds whose volume follows the game (engine, a mimic's breathing, wind). Starts on the first tap.
const Sound = (() => {
  const MUSIC = ['space', 'stalk', 'brain'];
  const FILES = [...MUSIC, 'click', 'open', 'jump', 'land', 'roll', 'petals', 'creak', 'eaten', 'growl', 'growl2', 'roar', 'cut', 'node', 'wrong', 'hatch', 'slam', 'iris', 'liftoff',
    'engine', 'idle', 'breath', 'wind', 'hum', 'crickets', 'rumble', 'tamed', 'chomp', 'seal', 'jolt', 'reward', 'megabase'];
  let ctx = null, musicG, sfxG, buf = {}, vol = { music: 0.6, sfx: 0.85 }, mus = {}, want = 'space';
  try { Object.assign(vol, JSON.parse(localStorage.getItem('mimic.sound') || '{}')); } catch (e) { }
  function start() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); musicG = ctx.createGain(); sfxG = ctx.createGain(); musicG.connect(ctx.destination); sfxG.connect(ctx.destination); set();
    const names = [...new Set(FILES)];
    for (const f of names) fetch('audio/' + f + '.mp3').then(r => r.arrayBuffer()).then(a => ctx.decodeAudioData(a)).then(b => { buf[f] = b; if (MUSIC.includes(f)) startMusic(f); }).catch(() => { });
  }
  // every music loop plays all the time; only the one the game wants is heard
  function startMusic(f) {
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[f]; s.loop = true; g.gain.value = f === want ? 1 : 0; s.connect(g); g.connect(musicG); s.start(); mus[f] = g;
  }
  function music(name) {
    if (name === want) return; want = name; if (!ctx) return;
    for (const [f, g] of Object.entries(mus)) g.gain.setTargetAtTime(f === name ? 1 : 0, ctx.currentTime, f === name ? 0.8 : 1.2);
  }
  function play(name, v = 1, rate = 1) { if (!ctx || !buf[name]) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[name]; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); g.connect(sfxG); s.start(); return s; }
  const loops = {};
  function loop(name, v, rate = 1) {
    if (!ctx || !buf[name]) return; let L = loops[name];
    if (!L) { if (v <= 0.001) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[name]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(sfxG); s.start(); L = loops[name] = { s, g }; }
    L.g.gain.setTargetAtTime(Math.max(0, v), ctx.currentTime, 0.08); L.s.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.08);
  }
  function set(o) { if (o) Object.assign(vol, o); localStorage.setItem('mimic.sound', JSON.stringify(vol)); if (musicG) { musicG.gain.value = vol.music * 0.55; sfxG.gain.value = vol.sfx; } }
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });
  return { start, play, loop, music, set, get vol() { return vol; } };
})();
