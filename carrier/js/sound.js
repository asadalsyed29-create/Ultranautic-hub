// Sound: recorded music loops (real instruments) that crossfade with where you are and the time of day,
// one-shot effects, and looping beds (wind outside, the carrier's hum inside, the ball rolling).
const Sound = {
  ctx: null, buf: {}, music: 0.7, sfx: 0.9, on: true,
  FILES: ['day', 'home', 'night', 'dusk', 'dawn', 'gulped', 'roll', 'rollmetal', 'jump', 'land', 'take', 'place', 'build', 'coins', 'buy', 'roar', 'dive', 'gulp', 'suit', 'jet', 'lock', 'door', 'hum', 'click'],
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { this.ctx = new AC({ latencyHint: 'playback' }); } catch (e) { this.ctx = new AC(); }
    const c = this.ctx;
    try { const s = JSON.parse(localStorage.getItem('carrier.sound') || 'null'); if (s) { this.music = s.music; this.sfx = s.sfx; } } catch (e) {}
    this.master = c.createGain(); const L = c.createDynamicsCompressor(); L.threshold.value = -6; L.ratio.value = 10; this.master.connect(L); L.connect(c.destination);
    this.mus = c.createGain(); this.mus.gain.value = this.music * 0.6; this.mus.connect(this.master);
    this.fx = c.createGain(); this.fx.gain.value = this.sfx; this.fx.connect(this.master);
    this.tracks = {}; this.loops = {};
    for (const f of this.FILES) this.load(f);
    document.addEventListener('visibilitychange', () => { if (!this.ctx) return; if (document.hidden) this.ctx.suspend(); else this.ctx.resume(); });
  },
  load(name) {
    return fetch('audio/' + name + '.mp3').then(r => r.arrayBuffer()).then(a => new Promise((res, rej) => this.ctx.decodeAudioData(a, res, rej))).then(b => { this.buf[name] = b; if (this.pending && this.pending === name) this.track(name); }).catch(() => {});
  },
  save() { try { localStorage.setItem('carrier.sound', JSON.stringify({ music: this.music, sfx: this.sfx })); } catch (e) {} },
  setMusic(v) { this.music = v; if (this.mus) this.mus.gain.setTargetAtTime(v * 0.6, this.ctx.currentTime, 0.2); this.save(); },
  setSfx(v) { this.sfx = v; if (this.fx) this.fx.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1); this.save(); },
  // music: one track at a time, 3 s crossfades
  cur: null,
  track(name) {
    if (!this.ctx || this.cur === name) return;
    const b = this.buf[name]; if (!b) { this.pending = name; return; } this.pending = null;
    const c = this.ctx, t = c.currentTime;
    if (this.curNode) { const o = this.curNode; o.g.gain.setTargetAtTime(0, t, 1.0); setTimeout(() => { try { o.s.stop(); } catch (e) {} }, 6000); }
    const s = c.createBufferSource(); s.buffer = b; s.loop = true; const g = c.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(1, t, 1.0); s.connect(g); g.connect(this.mus); s.start();
    this.curNode = { s, g }; this.cur = name;
  },
  sting(name, vol) { if (!this.ctx || !this.buf[name]) return; const s = this.ctx.createBufferSource(); s.buffer = this.buf[name]; const g = this.ctx.createGain(); g.gain.value = vol || 1; s.connect(g); g.connect(this.mus); s.start();
    if (this.curNode) { const t = this.ctx.currentTime; this.curNode.g.gain.cancelScheduledValues(t); this.curNode.g.gain.setTargetAtTime(0.25, t, 0.3); this.curNode.g.gain.setTargetAtTime(1, t + this.buf[name].duration - 2, 1.0); } },
  // effects; pan -1..1, vol 0..1
  play(name, vol, pan, rate) {
    if (!this.ctx || !this.buf[name]) return;
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.buf[name]; if (rate) s.playbackRate.value = rate;
    const g = c.createGain(); g.gain.value = vol == null ? 1 : vol; s.connect(g);
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); p.connect(this.fx); } else g.connect(this.fx);
    s.start(); return s;
  },
  // looping beds: level 0..1, rate
  loop(name, level, rate) {
    if (!this.ctx || !this.buf[name]) return;
    let L = this.loops[name];
    if (!L) { const s = this.ctx.createBufferSource(); s.buffer = this.buf[name]; s.loop = true; const g = this.ctx.createGain(); g.gain.value = 0; s.connect(g); g.connect(this.fx); s.start(); L = this.loops[name] = { s, g }; }
    L.g.gain.setTargetAtTime(level, this.ctx.currentTime, 0.12); if (rate) L.s.playbackRate.setTargetAtTime(rate, this.ctx.currentTime, 0.1);
  },
};
