// Ballz sound: recorded sounds and real instrument notes (MuseScore General samples), played with Web Audio.
// Files load only when a setup needs them.
'use strict';
const Sound = (() => {
  let ctx = null, master = null, musicGain = null, fxGain = null, music = null, musicName = '', wantMusic = '';
  const buf = {}, loading = {};
  const NOTE_LO = 48, NOTE_STEP = 2, SLOT = 1.2;
  // bounce sounds: instruments play notes, recorded ones are real objects
  const INSTR = ['piano', 'marimba', 'harp', 'musicbox', 'xylo', 'glock', 'vibes', 'celesta', 'guitar', 'pizz', 'koto', 'kalimba', 'steeldrum', 'bells', 'dulcimer', 'timpani'];
  const REC = { rubber: ['rub0', 'rub1', 'rub2'], pingpong: ['pp0', 'pp1', 'pp2'], basketball: ['bb0', 'bb1', 'bb2'], golf: ['golf0', 'golf1'], marble: ['mar0', 'mar1'], wood: ['wood0', 'wood1'],
    drip: ['drip'], clink: ['clink'], coin: ['coin'], knock: ['knock'], clap: ['clap'], snare: ['snare'], metal: ['tink'], pop: ['pop'], spike: ['spike'], whoosh: ['whoosh'] };
  // public-domain tunes, as note numbers (60 = middle C)
  const TUNES = {
    scale: [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 81, 79, 76, 74, 72, 69, 67, 64, 62],
    ode: [64, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62, 64, 64, 62, 62, 64, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62, 64, 62, 60, 60, 62, 62, 64, 60, 62, 64, 65, 64, 60, 62, 64, 65, 64, 62, 60, 62, 55, 64, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62, 64, 62, 60, 60],
    twinkle: [60, 60, 67, 67, 69, 69, 67, 65, 65, 64, 64, 62, 62, 60, 67, 67, 65, 65, 64, 64, 62, 67, 67, 65, 65, 64, 64, 62, 60, 60, 67, 67, 69, 69, 67, 65, 65, 64, 64, 62, 62, 60],
    elise: [76, 75, 76, 75, 76, 71, 74, 72, 69, 48, 52, 57, 60, 64, 69, 71, 52, 56, 64, 68, 71, 72, 52, 57, 64, 76, 75, 76, 75, 76, 71, 74, 72, 69, 48, 52, 57, 60, 64, 69, 71, 52, 56, 64, 72, 71, 69],
    canon: [78, 76, 74, 73, 71, 69, 71, 73, 74, 73, 71, 69, 67, 66, 67, 64, 62, 66, 69, 67, 66, 62, 66, 64, 62, 59, 62, 69, 67, 71, 69, 67],
    mary: [64, 62, 60, 62, 64, 64, 64, 62, 62, 62, 64, 67, 67, 64, 62, 60, 62, 64, 64, 64, 64, 62, 62, 64, 62, 60],
    frere: [60, 62, 64, 60, 60, 62, 64, 60, 64, 65, 67, 64, 65, 67, 67, 69, 67, 65, 64, 60, 67, 69, 67, 65, 64, 60, 60, 55, 60, 60, 55, 60],
    greensleeves: [57, 60, 62, 64, 65, 64, 62, 59, 55, 57, 59, 60, 57, 57, 56, 57, 59, 56, 52, 57, 60, 62, 64, 65, 64, 62, 59, 55, 57, 59, 60, 59, 57, 56, 54, 56, 57, 57],
    mountain: [59, 61, 62, 64, 66, 62, 66, 65, 61, 65, 64, 60, 64, 59, 61, 62, 64, 66, 62, 66, 71, 69, 66, 62, 66, 69],
    lullaby: [64, 64, 67, 64, 64, 67, 64, 67, 72, 71, 69, 69, 67, 62, 64, 65, 62, 62, 64, 65, 62, 65, 71, 69, 67, 71, 72],
    minuet: [74, 67, 69, 71, 72, 74, 67, 67, 76, 72, 74, 76, 78, 79, 67, 67, 72, 74, 72, 71, 69, 71, 72, 71, 69, 67, 66, 67, 69, 71, 67, 69],
    rowboat: [60, 60, 60, 62, 64, 64, 62, 64, 65, 67, 72, 72, 72, 67, 67, 67, 64, 64, 64, 60, 60, 60, 67, 65, 64, 62, 60],
  };
  const PENTA = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81];
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.connect(master);
    fxGain = ctx.createGain(); fxGain.connect(comp); musicGain = ctx.createGain(); musicGain.gain.value = 0.55; musicGain.connect(master);
    for (const f of ['pop', 'spike', 'tink', 'whoosh']) load(f);
  }
  function load(f) {
    if (!ctx || buf[f] || loading[f]) return loading[f];
    return loading[f] = fetch('audio/' + f + '.mp3').then(r => r.arrayBuffer()).then(a => new Promise((ok, no) => ctx.decodeAudioData(a, ok, no))).then(b => { buf[f] = b; if (wantMusic === f) playMusic(f); }).catch(() => { delete loading[f]; });
  }
  const filesOf = k => INSTR.includes(k) ? ['n_' + k] : REC[k] || [];
  // load every file this setup will use
  function prep(c) {
    if (!ctx) return;
    for (const k of [c.sound, c.popSound, c.spikeSound, c.escapeSound, c.dupSound, c.pegSound, c.clackSound]) for (const f of filesOf(k)) load(f);
    if (c.explodeSound) for (const f of ['boom', 'glass', 'scrap']) load(f);
  }
  const last = {}; let voices = 0;
  function play(name, vol = 1, rate = 1, offset = 0, dur = 0, gap = 0.03) {
    if (!ctx) return; if (!buf[name]) { load(name); return; }
    const now = ctx.currentTime, key = name + (offset ? '@' + offset : '');
    if (last[key] && now - last[key] < gap) return; if (voices > 16) return;
    last[key] = now; voices++;
    const s = ctx.createBufferSource(); s.buffer = buf[name]; s.playbackRate.value = rate;
    const g = ctx.createGain(); g.gain.value = vol; s.connect(g); g.connect(fxGain);
    if (dur) { g.gain.setValueAtTime(vol, now + dur * 0.8 / rate); g.gain.linearRampToValueAtTime(0, now + dur / rate); s.start(now, offset, dur); }
    else s.start(now);
    s.onended = () => { voices--; g.disconnect(); };
  }
  let noteIx = 0, rise = 0, lastNote = 0;
  function noteNum(c, b) {
    if (c.tune === 'random') return PENTA[(Math.random() * PENTA.length) | 0];
    if (c.tune === 'perball') return PENTA[((b ? b.id : 0) * 3) % PENTA.length];
    if (c.tune === 'rising') return PENTA[rise++ % PENTA.length];
    const t = TUNES[c.tune] || TUNES.scale; return t[noteIx++ % t.length];
  }
  function inst(k, m, vol, gap = 0.05) {
    m += 0; while (m < NOTE_LO) m += 12; while (m > 84) m -= 12;
    const i = Math.floor((m - NOTE_LO) / NOTE_STEP), rate = Math.pow(2, (m - NOTE_LO - i * NOTE_STEP) / 12);
    play('n_' + k, vol, rate, i * SLOT, SLOT - 0.05, gap);
  }
  // a recorded sound, with the pitch rule for bounces
  function rec(k, vol, c, b, gap = 0.035, pitchRule = true) {
    const l = REC[k]; if (!l) return;
    let rate = 0.94 + Math.random() * 0.12;
    if (pitchRule && c) {
      if (c.pitch === 'random') rate = 0.7 + Math.random() * 0.7;
      else if (c.pitch === 'up') rate = 0.75 + (rise++ % 16) * 0.05;
      else if (c.pitch === 'size' && b) rate = Math.max(0.5, Math.min(2, 0.03 / b.r));
      else if (c.pitch === 'speed' && b) rate = Math.max(0.6, Math.min(1.8, 0.75 + Math.hypot(b.vx, b.vy) * 0.18));
    }
    play(l[(Math.random() * l.length) | 0], vol, rate, 0, 0, gap);
  }
  // any sound choice: an instrument note, a recorded sound, or nothing
  function any(k, vol, c, b, high) {
    if (!k || k === 'off') return;
    if (INSTR.includes(k)) inst(k, (high ? 72 + PENTA[(Math.random() * 5) | 0] - 57 : PENTA[(Math.random() * PENTA.length) | 0]) + (c.octave || 0) * 12, vol, 0.04);
    else rec(k, vol, c, b, 0.04, false);
  }
  function resetTune() { noteIx = 0; rise = 0; }
  // what each thing in the game sounds like
  function events(sim, list) {
    const c = sim.cfg; if (!ctx || c.volume <= 0) return;
    fxGain.gain.value = c.volume / 100;
    let bounces = 0;
    for (const e of list) {
      if (e.t === 'bounce') {
        if (c.sound === 'off') continue;
        if (c.bounceWhich === 'hard' && e.v < 1.0) continue;
        if (c.bounceWhich === 'first' && !(e.b && e.b.id === 0)) continue;
        if (bounces++ > 3) continue;
        const st = Math.min(1, e.v / 2.2), vol = c.volByHit ? 0.3 + 0.7 * st : 0.85;
        if (INSTR.includes(c.sound)) { const now = ctx.currentTime; if (now - lastNote < 0.05) continue; lastNote = now; inst(c.sound, noteNum(c, e.b) + (c.octave || 0) * 12, vol, 0); }
        else rec(c.sound, vol, c, e.b);
      }
      else if (e.t === 'clack') any(c.clackSound, Math.min(0.6, e.v * 0.3), c);
      else if (e.t === 'peg') any(c.pegSound, 0.5, c, null, true);
      else if (e.t === 'pop') any(c.popSound, 0.8, c);
      else if (e.t === 'spike' || e.t === 'stick') any(c.spikeSound, 0.7, c);
      else if (e.t === 'escape') any(c.escapeSound, 0.6, c, null, true);
      else if (e.t === 'dup') any(c.dupSound, 0.45, c, null, true);
      else if (e.t === 'explode' && c.explodeSound) { play('boom', 1, 1, 0, 0, 0); play('glass', 0.8, 0.9, 0, 0, 0); play('scrap', 0.7, 1, 0, 0, 0); }
    }
  }
  // try a sound in the setup screen
  function sample(k, c) { init(); if (INSTR.includes(k)) inst(k, noteNum(c) + (c.octave || 0) * 12, 0.85, 0); else if (k !== 'off') rec(k, 0.85, c, null, 0.02); }
  function playMusic(name) {
    wantMusic = name; if (!ctx) return;
    if (musicName === name && music) return;
    if (music) { const old = music, og = old._g; og.gain.setTargetAtTime(0, ctx.currentTime, 0.4); setTimeout(() => { try { old.stop(); } catch (e) { } }, 2500); music = null; musicName = ''; }
    if (!name) return;
    if (!buf[name]) { load(name); return; }
    const s = ctx.createBufferSource(); s.buffer = buf[name]; s.loop = true; const g = ctx.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(1, ctx.currentTime, 0.5);
    s.connect(g); g.connect(musicGain); s.start(); s._g = g; music = s; musicName = name;
  }
  function setMusicVol(v) { if (musicGain) musicGain.gain.value = v; }
  return { init, prep, events, sample, playMusic, setMusicVol, resetTune, INSTR, get ready() { return !!ctx; } };
})();
