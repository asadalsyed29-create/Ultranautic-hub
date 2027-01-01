// Offline Library sound for every game: recorded effects and music loops (mp3 files in the game's audio/ folder).
// Nothing plays until the first tap (browsers need one). Sound.init(list of effect names, song names, save key).
const Sound = (() => {
  let ac = null, mg, fg, FX = [], want = null, cur = {}, bufs = {}, busy = {}, KEY = 'library.sound';
  const vol = { music: 0.7, sfx: 0.9 };
  function init(fx, key) { FX = fx; KEY = key || KEY; try { Object.assign(vol, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { } }
  function load(n) { if (bufs[n] || busy[n] || !ac) return; busy[n] = true; fetch('audio/' + n + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(a => ac.decodeAudioData(a)).then(b => { bufs[n] = b; if (n === want) song(n); }).catch(() => { busy[n] = false; }); }
  function start() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C(); mg = ac.createGain(); fg = ac.createGain(); mg.connect(ac.destination); fg.connect(ac.destination); apply();
    FX.forEach(load); if (want) load(want);
  }
  function song(n) { if (cur[n] || !bufs[n]) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bufs[n]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(mg); s.start(); g.gain.setTargetAtTime(1, ac.currentTime, 0.7); cur[n] = { s, g }; }
  function music(n) {
    if (n === want) return; want = n; if (!ac) return;
    for (const k in cur) if (k !== n) { const { s, g } = cur[k]; g.gain.setTargetAtTime(0, ac.currentTime, 0.5); setTimeout(() => { try { s.stop(); } catch (e) { } }, 2600); delete cur[k]; }
    if (n) { if (bufs[n]) song(n); else load(n); }
  }
  // one-shot: v = loudness, rate = speed/pitch, delay in seconds
  function play(n, v = 1, rate = 1, delay = 0) { if (!ac || !bufs[n]) return null; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bufs[n]; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); g.connect(fg); s.start(ac.currentTime + delay); return s; }
  const loops = {};
  function loop(n, v, rate = 1) {
    if (!ac || !bufs[n]) return; let L = loops[n];
    if (!L) { if (v < 0.002) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bufs[n]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(fg); s.start(); L = loops[n] = { s, g }; }
    L.g.gain.setTargetAtTime(Math.max(0, v), ac.currentTime, 0.12); L.s.playbackRate.setTargetAtTime(rate, ac.currentTime, 0.15);
  }
  function apply() { if (mg) { mg.gain.value = vol.music * 0.55; fg.gain.value = vol.sfx; } }
  function set(o) { Object.assign(vol, o); try { localStorage.setItem(KEY, JSON.stringify(vol)); } catch (e) { } apply(); }
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  return { init, start, play, loop, music, set, vol, get ready() { return !!ac; } };
})();
