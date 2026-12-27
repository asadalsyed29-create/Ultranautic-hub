// Thrustwalker sound: recorded effects (audio/*.mp3, CC0) and one music loop per world and place that cross-fade.
// Nothing plays until the first tap (browsers need one).
const Sound = (() => {
  const FX = ['step', 'jump', 'burst', 'hover', 'dash', 'land', 'drop', 'crate', 'splash', 'door', 'unlock', 'nope', 'talk', 'pick', 'put', 'pour', 'pump', 'beep', 'lift', 'ring', 'gear', 'click', 'chip', 'core', 'upgrade', 'liftoff', 'print', 'spray', 'sea', 'wind'];
  let ac = null, mg, fg, want = 'cove', cur = {}, bufs = {}, busy = {};
  const vol = { music: 0.6, sfx: 0.85 };
  try { Object.assign(vol, JSON.parse(localStorage.getItem('thrust.sound') || '{}')); } catch (e) { }
  function load(n) { if (bufs[n] || busy[n] || !ac) return; busy[n] = true; fetch('audio/' + n + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(a => ac.decodeAudioData(a)).then(b => { bufs[n] = b; if (n === want) song(n); }).catch(() => { busy[n] = false; }); }
  function start() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C(); mg = ac.createGain(); fg = ac.createGain(); mg.connect(ac.destination); fg.connect(ac.destination); apply();
    FX.forEach(load); load(want);
  }
  function song(n) { if (cur[n] || !bufs[n]) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bufs[n]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(mg); s.start(); g.gain.setTargetAtTime(1, ac.currentTime, 0.7); cur[n] = { s, g }; }
  function music(n) {
    if (n === want) return; want = n; if (!ac) return;
    for (const k in cur) if (k !== n) { const { s, g } = cur[k]; g.gain.setTargetAtTime(0, ac.currentTime, 0.5); setTimeout(() => { try { s.stop(); } catch (e) { } }, 2600); delete cur[k]; }
    if (bufs[n]) song(n); else load(n);
  }
  function play(n, v = 1, rate = 1) { if (!ac || !bufs[n]) return null; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bufs[n]; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); g.connect(fg); s.start(); return s; }
  const loops = {};
  function loop(n, v, rate = 1) {
    if (!ac || !bufs[n]) return; let L = loops[n];
    if (!L) { if (v < 0.002) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bufs[n]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(fg); s.start(); L = loops[n] = { s, g }; }
    L.g.gain.setTargetAtTime(Math.max(0, v), ac.currentTime, 0.08); L.s.playbackRate.setTargetAtTime(rate, ac.currentTime, 0.1);
  }
  function apply() { if (mg) { mg.gain.value = vol.music * 0.55; fg.gain.value = vol.sfx; } }
  function set(o) { Object.assign(vol, o); try { localStorage.setItem('thrust.sound', JSON.stringify(vol)); } catch (e) { } apply(); }
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  return { start, play, loop, music, set, vol };
})();
