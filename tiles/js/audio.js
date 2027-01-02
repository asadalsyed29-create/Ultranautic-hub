// Extraterrestrial Tiles sound: plays the song's real recording
const Sound = (() => {
  let ctx = null, master, src = null;
  const bufs = new Map();
  function init() {
    if (ctx) return ctx;
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    return ctx;
  }
  // download and decode a song, with progress (0..1)
  async function load(url, onProg) {
    init();
    if (bufs.has(url)) { onProg && onProg(1); return bufs.get(url); }
    const r = await fetch(url); if (!r.ok) throw new Error('missing song');
    const total = +r.headers.get('content-length') || 0, rd = r.body && r.body.getReader ? r.body.getReader() : null;
    let ab;
    if (rd && total) { const parts = []; let got = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onProg && onProg(Math.min(0.95, got / total)); } const u = new Uint8Array(got); let o = 0; for (const p of parts) { u.set(p, o); o += p.length; } ab = u.buffer; }
    else ab = await r.arrayBuffer();
    const b = await new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej));
    bufs.set(url, b); onProg && onProg(1); return b;
  }
  function play(buf, when) { stop(); src = ctx.createBufferSource(); src.buffer = buf; src.connect(master); src.start(when); return src; }
  function stop() { if (src) { try { src.stop(); } catch (e) { } src.disconnect(); src = null; } }
  function fadeOut(sec) { if (!src) return; master.gain.setTargetAtTime(0, ctx.currentTime, sec / 4); const s = src; setTimeout(() => { if (src === s) stop(); master.gain.cancelScheduledValues(ctx.currentTime); master.gain.value = vol; }, sec * 1000 + 50); }
  let vol = 0.9;
  function setVolume(x) { init(); vol = 0.9 * x; master.gain.value = vol; }
  // testing helper (local only): record what comes out
  function tap() { const d = ctx.createMediaStreamDestination(); master.connect(d); return d.stream; }
  return { init, load, play, stop, fadeOut, setVolume, tap, get ctx() { return ctx; } };
})();
