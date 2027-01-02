// Extraterrestrial Tiles sound: plays the recorded instrument samples (music/samples/), with a room reverb
const Sound = (() => {
  const URL0 = '../music/samples/';
  let ctx = null, master, comp, rev, revIn, dry;
  const bufs = new Map(), live = new Set();

  function init() {
    if (ctx) return ctx;
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 3; comp.attack.value = 0.004; comp.release.value = 0.2;
    master = ctx.createGain(); master.gain.value = 0.8;
    dry = ctx.createGain(); revIn = ctx.createGain(); revIn.gain.value = 1;
    rev = ctx.createConvolver(); rev.buffer = room(2.4);
    const revOut = ctx.createGain(); revOut.gain.value = 0.32;
    dry.connect(comp); revIn.connect(rev); rev.connect(revOut); revOut.connect(comp); comp.connect(master); master.connect(ctx.destination);
    return ctx;
  }
  // a room's echo tail: decaying noise, darker as it fades
  function room(sec) {
    const n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const x = i / n, k = 0.55 - 0.45 * x; lp = lp * k + (Math.random() * 2 - 1) * (1 - k); d[i] = lp * Math.pow(1 - x, 2.2) * (i < ctx.sampleRate * 0.012 ? i / (ctx.sampleRate * 0.012) : 1); } }
    return b;
  }
  const isKit = s => s.startsWith('kit_');
  // nearest recorded note (keeps notes out of range inside it by octaves)
  function zone(set, m) {
    const S = SETS[set]; if (!S) return null;
    const n = S.n; if (isKit(set)) return n.includes(m) ? [m, m] : [n[0], n[0]];
    let mm = m; while (mm < n[0] - 2) mm += 12; while (mm > n[n.length - 1] + 2) mm -= 12;
    let best = n[0]; for (const z of n) if (Math.abs(z - mm) < Math.abs(best - mm)) best = z;
    return [best, mm];
  }
  const keyOf = (set, z, soft) => set + '/' + z + (soft ? 's' : '');
  function need(set, m, vel) {
    const zz = zone(set, m); if (!zz) return [];
    const S = SETS[set], out = [keyOf(set, zz[0])];
    if (S.v) out.push(keyOf(set, zz[0], true));
    return out;
  }
  async function load(keys, onStep) {
    init(); let done = 0;
    await Promise.all([...new Set(keys)].map(async k => {
      if (!bufs.has(k)) {
        try { const r = await fetch(URL0 + k + '.mp3'); if (!r.ok) throw 0; const ab = await r.arrayBuffer(); bufs.set(k, await new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej))); } catch (e) { bufs.set(k, null); }
      }
      done++; onStep && onStep(done);
    }));
  }
  // play one note: set, midi, when (ctx time), velocity 0..1, length in seconds (0 = let it ring), volume, reverb send
  function play(set, m, when, vel, len, vol, send) {
    const S = SETS[set], zz = zone(set, m); if (!zz) return null;
    const soft = S.v && vel < 0.55, b = bufs.get(keyOf(set, zz[0], soft)) || bufs.get(keyOf(set, zz[0])); if (!b) return null;
    const src = ctx.createBufferSource(); src.buffer = b;
    if (!isKit(set)) src.playbackRate.value = Math.pow(2, (zz[1] - zz[0]) / 12);
    const lp = S.l && S.l[zz[0]];
    if (lp) { src.loop = true; src.loopStart = lp[0]; src.loopEnd = Math.min(lp[1], b.duration); }
    const g = ctx.createGain(), peak = (S.g || 1) * (0.25 + 0.75 * vel * vel) * (vol == null ? 1 : vol);
    const t = Math.max(when, ctx.currentTime);
    if (lp) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.04); } else g.gain.setValueAtTime(peak, t);
    src.connect(g); g.connect(dry);
    if (send) { const s = ctx.createGain(); s.gain.value = send; g.connect(s); s.connect(revIn); }
    src.start(t);
    const v = { src, g, lp: !!lp, end: null };
    const rel = isKit(set) ? 0.08 : lp ? 0.35 : 0.5;
    if (len > 0) stop(v, t + len, rel); else { const e = t + (lp ? 6 : b.duration / src.playbackRate.value); src.stop(e + 0.05); v.end = e; }
    live.add(v); src.onended = () => live.delete(v);
    return v;
  }
  function stop(v, at, rel) {
    if (!v || v.stopped) return; v.stopped = true;
    const t = Math.max(at || ctx.currentTime, ctx.currentTime);
    v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, (rel || 0.3) / 4);
    try { v.src.stop(t + (rel || 0.3) * 1.6); } catch (e) { }
  }
  function stopAll() { for (const v of live) { try { v.g.gain.cancelScheduledValues(ctx.currentTime); v.g.gain.setTargetAtTime(0, ctx.currentTime, 0.03); v.src.stop(ctx.currentTime + 0.15); } catch (e) { } } live.clear(); }
  function setVolume(x) { init(); master.gain.value = 0.8 * x; }
  // testing helper (local only): record what comes out
  function tap() { const d = ctx.createMediaStreamDestination(); master.connect(d); return d.stream; }
  return { init, tap, get ctx() { return ctx; }, need, load, play, stop, stopAll, setVolume, zone };
})();
