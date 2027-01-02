/* ================= sing (or make any sound) into notes =================
   In the note editor, tap Sing: the song plays from a bar before the clip and the microphone listens.
   Tap Stop: the voice is turned into notes on this track (pitch and timing found, snapped to the grid),
   played by the track's own instrument. Sounds with no note (claps, beatbox, taps) become hits:
   on a drum track low ones are kicks, middle ones snares and bright ones hi-hats; on an instrument track they play the chord's root. */
const Sing = { on: false };
async function singStart(c, tr, btn, draw) {
  ensureAudio();
  let stream;
  // the phone's own echo remover is off: on Android it switches to "phone call" sound and chops up the voice.
  // The song the mic picks up from the speaker is taken out here instead (singClean), because we know exactly what was played.
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); }
  catch (e) { msgBox('Microphone', 'The microphone could not be opened. Allow microphone access for this page and try again.'); return; }
  const bus = BUS.get(AC);
  // three lanes recorded side by side, sample for sample: 0 = microphone, 1 = the song as it goes to the speaker, 2 = a click at the song's start
  const src = AC.createMediaStreamSource(stream), mg = AC.createChannelMerger(3), sp = AC.createScriptProcessor(4096, 3, 1), mute = AC.createGain(); mute.gain.value = 0;
  const lanes = [[], [], []];
  sp.onaudioprocess = e => { if (!Sing.on) return; for (let k = 0; k < 3; k++) lanes[k].push(new Float32Array(e.inputBuffer.getChannelData(k))); };
  src.connect(mg, 0, 0); if (bus) bus.an.connect(mg, 0, 1);
  mg.connect(sp); sp.connect(mute).connect(AC.destination);
  if (T.playing) stop(false);
  Sing.on = true;
  T.pos = Math.max(0, c.start - (c.start >= song.sig ? song.sig : 0)); play();
  const mk = AC.createBuffer(1, 8, AC.sampleRate); mk.getChannelData(0)[0] = 1;
  const mks = AC.createBufferSource(); mks.buffer = mk; mks.connect(mg, 0, 2); mks.start(T.t0);
  Object.assign(Sing, { c, tr, stream, src, mg, sp, mute, mks, bus, lanes, t0: T.t0, b0: T.b0, lat: (AC.outputLatency || 0.02) + (AC.baseLatency || 0) + 0.02, btn, draw });
  btn.classList.add('on', 'singrec'); btn.lastChild.textContent = 'Stop';
  toast(c.start >= song.sig ? 'Sing or make sounds when the clip starts (after one bar)' : 'Sing or make sounds now');
}
function singStop() {
  if (!Sing.on) return; Sing.on = false;
  const S = Sing; stop(false);
  try { S.src.disconnect(); if (S.bus) S.bus.an.disconnect(S.mg); S.mks.disconnect(); S.mg.disconnect(); S.sp.disconnect(); S.mute.disconnect(); } catch (e) { } S.stream.getTracks().forEach(t => t.stop());
  S.btn.classList.remove('on', 'singrec'); S.btn.lastChild.textContent = 'Sing';
  const join = a => { const n = a.reduce((s, x) => s + x.length, 0), o = new Float32Array(n); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
  const mic = join(S.lanes[0]), ref = join(S.lanes[1]), mark = join(S.lanes[2]);
  if (mic.length < AC.sampleRate * 0.2) { toast('Nothing was heard'); return; }
  let im = -1; for (let i = 0; i < mark.length; i++) if (mark[i] > 0.5) { im = i; break; }
  // context time of sample 0: exact from the click; if the click was missed, guess from the buffer
  S.first = im >= 0 ? S.t0 - im / AC.sampleRate : S.t0 - 0.1;
  const cl = singClean(mic, ref, AC.sampleRate);
  if (cl.delay != null) S.lat = cl.delay; // the song's trip out of the speaker and back into the mic = how late you hear it + how late the mic is
  const notes = voiceToNotes(cl.x, AC.sampleRate, S);
  const c = S.c; if (!notes.length) { toast('No notes were heard. Sing a little louder or closer.'); return; }
  Sel.notes.clear(); for (const q of notes) { c.notes.push(q); Sel.notes.add(q); }
  const e2 = Math.max(...c.notes.map(q => q.t + q.d)); if (e2 > c.len) c.len = Math.ceil(e2 / song.sig) * song.sig;
  commit(); renderPanel(); drawTimeline();
  toast('Added ' + notes.length + (notes.length === 1 ? ' note' : ' notes') + '. Undo takes them away.');
}
// in-place FFT (re, im; length a power of two); inv = inverse without the 1/N
function fftIP(re, im, inv) {
  const N = re.length;
  for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= N; len <<= 1) {
    const a = (inv ? 2 : -2) * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a), hl = len >> 1;
    for (let i = 0; i < N; i += len) { let cr = 1, ci = 0; for (let k = 0; k < hl; k++) { const u = i + k, v = u + hl, tr = re[v] * cr - im[v] * ci, ti = re[v] * ci + im[v] * cr; re[v] = re[u] - tr; im[v] = im[u] - ti; re[u] += tr; im[u] += ti; const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; } }
  }
}
// take the song out of the microphone recording.
// 1. find how late the song shows up in the mic (cross-correlation, PHAT weighted so the delay peak is sharp)
// 2. per frequency, learn how loud the speaker-to-mic song is (least squares over the whole take; your voice doesn't match the song, so it averages out)
// 3. subtract it, and silence moments that are only song leftovers
function singClean(mic, ref, sr) {
  let rp = 0; for (let i = 0; i < ref.length; i++) rp = Math.max(rp, Math.abs(ref[i]));
  if (rp < 1e-3) return { x: mic, delay: null };
  // 1. delay, on a 4x lower rate copy (up to 0.6 s)
  const dn = 4, Ld = Math.floor(Math.min(mic.length, sr * 30) / dn); let P = 1; while (P < Ld * 2) P <<= 1;
  const ar = new Float64Array(P), ai = new Float64Array(P), br = new Float64Array(P), bi = new Float64Array(P);
  for (let i = 0; i < Ld; i++) { let s = 0, t = 0; for (let j = 0; j < dn; j++) { s += mic[i * dn + j]; t += ref[i * dn + j]; } ar[i] = s; br[i] = t; }
  fftIP(ar, ai); fftIP(br, bi);
  for (let i = 0; i < P; i++) { const xr = ar[i] * br[i] + ai[i] * bi[i], xi = ai[i] * br[i] - ar[i] * bi[i], m = Math.hypot(xr, xi) || 1; ar[i] = xr / m; ai[i] = xi / m; }
  fftIP(ar, ai, true);
  const maxLag = Math.floor(0.6 * sr / dn); let best = -1, bv = -1e9;
  for (let l = 0; l <= maxLag; l++) { if (ar[l] > bv) { bv = ar[l]; best = l; } }
  let second = 0; for (let l = 0; l <= maxLag; l++) if (Math.abs(l - best) > 12) second = Math.max(second, ar[l]);
  if (bv < second * 2.5) return { x: mic, delay: null }; // no clear echo of the song in the mic (headphones): nothing to take out
  const D = best * dn;
  // 2 + 3. STFT, 2048 window, quarter hops, Hann
  const N = 2048, H = N / 4, L = mic.length, nf = Math.floor((L - N) / H) + 1, win = new Float32Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
  const K = N / 2 + 1, spec = (sig, off, f) => { const re = new Float64Array(N), im = new Float64Array(N), a = f * H - off; for (let i = 0; i < N; i++) { const j = a + i; re[i] = j >= 0 && j < sig.length ? sig[j] * win[i] : 0; } fftIP(re, im); return [re, im]; };
  // learn the speaker-to-mic sound (pass 2 makes the spectra again, to stay light on memory)
  const num = new Float64Array(K * 2), den = new Float64Array(K);
  for (let f = 0; f < nf; f++) {
    const x = spec(mic, 0, f), r = spec(ref, D, f);
    for (let k = 0; k < K; k++) { const rr = r[0][k], ri = r[1][k], xr = x[0][k], xi = x[1][k]; num[2 * k] += xr * rr + xi * ri; num[2 * k + 1] += xi * rr - xr * ri; den[k] += rr * rr + ri * ri; }
  }
  const out = new Float32Array(L), norm = new Float32Array(L), yE = new Float64Array(nf), eE = new Float64Array(nf);
  for (let f = 0; f < nf; f++) {
    const [xr, xi] = spec(mic, 0, f), [rr, ri] = spec(ref, D, f), re = new Float64Array(N), im = new Float64Array(N);
    for (let k = 0; k < K; k++) {
      const d = den[k] || 1e-12, hr = num[2 * k] / d, hi = num[2 * k + 1] / d, er = rr[k] * hr - ri[k] * hi, ei = rr[k] * hi + ri[k] * hr;
      const yr = xr[k] - er, yi = xi[k] - ei; re[k] = yr; im[k] = yi; if (k > 0 && k < N / 2) { re[N - k] = yr; im[N - k] = -yi; }
      if (k > 2) { yE[f] += yr * yr + yi * yi; eE[f] += er * er + ei * ei; }
    }
    fftIP(re, im, true);
    const a = f * H; for (let i = 0; i < N; i++) { out[a + i] += re[i] / N * win[i]; norm[a + i] += win[i] * win[i]; }
  }
  for (let i = 0; i < L; i++) out[i] = norm[i] > 1e-3 ? out[i] / norm[i] : 0;
  // what is left of the song is never fully gone (a phone speaker rattles), so moments where what is left is no louder
  // than the usual leftover are silenced: only your own sounds stay
  let eMax = 0; for (let f = 0; f < nf; f++) eMax = Math.max(eMax, eE[f]);
  const ratios = []; for (let f = 0; f < nf; f++) if (eE[f] > eMax * 0.01) ratios.push(yE[f] / eE[f]);
  ratios.sort((p, q) => p - q); const rho = ratios.length ? ratios[Math.floor(ratios.length * 0.2)] : 0;
  const keep = new Float32Array(nf); for (let f = 0; f < nf; f++) keep[f] = yE[f] > 4 * rho * eE[f] ? 1 : 0;
  const g2 = new Float32Array(nf); for (let f = 0; f < nf; f++) g2[f] = Math.max(keep[f], keep[f - 1] || 0, keep[f + 1] || 0);
  for (let i = 0; i < L; i++) { const fp = (i - N / 2) / H, f0 = Math.max(0, Math.min(nf - 1, Math.floor(fp))), f1 = Math.min(nf - 1, f0 + 1), t = clamp(fp - f0, 0, 1); out[i] *= g2[f0] * (1 - t) + g2[f1] * t; }
  return { x: out, delay: D / sr };
}
// the note of a sound with no clear pitch: a resonant ring (glass, bottle, a hollow spot) gives its own note,
// a plain knock gives a note by brightness (deep thud = low, sharp tick = high)
function tapNote(x, sr, j0) {
  const N = 2048; if (j0 + N > x.length) j0 = Math.max(0, x.length - N); if (x.length < N) return null;
  const re = new Float32Array(N), im = new Float32Array(N);
  for (let i = 0; i < N; i++) re[i] = x[j0 + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)));
  for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; } }
  for (let len = 2; len <= N; len <<= 1) { const a = -2 * Math.PI / len; for (let i = 0; i < N; i += len) for (let k2 = 0; k2 < len / 2; k2++) { const c = Math.cos(a * k2), sn = Math.sin(a * k2), u = i + k2, v = u + len / 2, tr = re[v] * c - im[v] * sn, ti = re[v] * sn + im[v] * c; re[v] = re[u] - tr; im[v] = im[u] - ti; re[u] += tr; im[u] += ti; } }
  const bin = sr / N, lo = Math.ceil(70 / bin), hi = Math.floor(5000 / bin); let sum = 0, wsum = 0, pk = 0, pi = 0, tot = 0;
  for (let i = lo; i <= hi; i++) { const mg = Math.hypot(re[i], im[i]); tot += mg; sum += mg * i * bin; wsum += mg; if (mg > pk && i * bin < 2000) { pk = mg; pi = i; } }
  if (wsum < 1e-6) return null;
  const mean = tot / (hi - lo + 1);
  if (pk > mean * 8 && pi) { let pm = 69 + 12 * Math.log2(pi * bin / 440); while (pm > 84) pm -= 12; while (pm < 48) pm += 12; return pm; }
  const cen = sum / wsum, f = clamp(Math.log2(cen / 250) / Math.log2(4000 / 250), 0, 1);
  return 48 + f * 36;
}
function snapToPcs(m, pcs) { let best = Math.round(m), bd = 99; for (let d = -3; d <= 3; d++) { const c = Math.round(m) + d; if (pcs.includes(((c % 12) + 12) % 12) && Math.abs(c - m) < bd) { bd = Math.abs(c - m); best = c; } } return best; }
// the heart of it: mic samples -> notes in beats of the clip
function voiceToNotes(x, sr, S) {
  // 0. quiet takes (phone held away, soft humming) are turned up first, so soft singing still counts
  { let p = 0; for (let i = 0; i < x.length; i++) p = Math.max(p, Math.abs(x[i])); if (p < 0.0015) return []; if (p < 0.5) { const g = 0.5 / p, y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) y[i] = x[i] * g; x = y; } }
  // 1. down to 16 kHz (enough for voices), then a pitch and a loudness every 16 ms
  const R2 = 16000, k = sr / R2, L = Math.floor(x.length / k), y = new Float32Array(L);
  for (let i = 0; i < L; i++) { const a = Math.floor(i * k), b = Math.min(x.length, Math.floor((i + 1) * k)); let s = 0; for (let j = a; j < b; j++) s += x[j]; y[i] = s / Math.max(1, b - a); }
  const N = 512, HOP = 256, minT = 16, maxT = 240, F = Math.max(0, Math.floor((L - N - maxT) / HOP));
  const drum = S.tr.kind === 'drum';
  const rms = new Float32Array(F), f0 = new Float32Array(F), cen = new Float32Array(F), df = new Float32Array(maxT + 1), cm = new Float32Array(maxT + 1);
  for (let f = 0; f < F; f++) {
    const i0 = f * HOP; // loudness and brightness from the full-rate sound (hi-hats live above 8 kHz)
    const j0 = Math.floor(i0 * k), j1 = Math.min(x.length, Math.floor((i0 + N) * k)); let e = 0, zc = 0;
    for (let j = j0; j < j1; j++) { const v = x[j]; e += v * v; if (j > j0 && (v >= 0) !== (x[j - 1] >= 0)) zc++; }
    rms[f] = Math.sqrt(e / Math.max(1, j1 - j0)); cen[f] = zc / Math.max(1, j1 - j0); f0[f] = 0;
    if (drum) continue;
    if (rms[f] < 0.004) continue;
    for (let t = minT; t <= maxT; t++) { let s = 0; for (let i = 0; i < N; i += 2) { const d = y[i0 + i] - y[i0 + i + t]; s += d * d; } df[t] = s; }
    let run = 0, tau = -1; cm[minT] = 1;
    for (let t = minT + 1; t <= maxT; t++) { run += df[t]; cm[t] = df[t] * (t - minT) / (run || 1); }
    for (let t = minT + 1; t < maxT; t++) if (cm[t] < 0.18) { while (t + 1 < maxT && cm[t + 1] < cm[t]) t++; tau = t; break; }
    if (tau > 0) { const a = cm[tau - 1], b = cm[tau], c2 = cm[tau + 1], sh = (a - c2) / (2 * (a - 2 * b + c2) || 1); f0[f] = 69 + 12 * Math.log2(R2 / (tau + (isFinite(sh) ? Math.max(-1, Math.min(1, sh)) : 0)) / 440); }
  }
  let pk = 0; for (const v of rms) pk = Math.max(pk, v); const th = Math.max(0.006, pk * 0.1);
  const dt = HOP / R2;
  // time of frame f in beats of the clip (the song was playing while recording)
  const beatOf = f => S.b0 + (S.first + f * dt + N / 2 / R2 - S.lat - S.t0) / (60 / song.bpm) - S.c.start;
  const voiced = f => !drum && rms[f] > th && f0[f] > 35 && f0[f] < 90;
  // 2. cut into notes: a new note when the sound starts, when the pitch moves, or when the loudness jumps again
  const segs = []; let cur = null;
  const med = a => { const b = a.slice().sort((p, q) => p - q); return b[Math.floor(b.length / 2)]; };
  for (let f = 0; f < F; f++) {
    const loud = rms[f] > th, onset = f > 2 && rms[f] > th * 1.5 && rms[f] > 2.2 * Math.min(rms[f - 1], rms[f - 2], rms[f - 3]);
    if (!loud) { if (cur && ++cur.gap >= 2) { segs.push(cur); cur = null; } continue; }
    const p = voiced(f) ? f0[f] : null;
    if (cur && ((onset && cur.b - cur.a >= (drum ? 4 : 9)) || (p != null && cur.ps.length >= 3 && Math.abs(p - med(cur.ps)) > 0.8 && (f + 2 < F && voiced(f + 1) && voiced(f + 2) && Math.abs(f0[f + 1] - med(cur.ps)) > 0.8)))) { segs.push(cur); cur = null; }
    if (!cur) cur = { a: f, b: f, ps: [], cs: [], gap: 0 };
    cur.b = f; cur.gap = 0; if (p != null) cur.ps.push(p); cur.cs.push(cen[f]);
  }
  if (cur) segs.push(cur);
  // 3. notes: pitch from the middle of each piece, timing snapped to the grid
  const q = Ed.snap || 0.25, out = [], hm = drum ? null : harmony(S.tr), keyPcs = song.scale && song.scale !== 'none' ? SCALES[song.scale].s.map(s => (s + song.key) % 12) : null;
  let pkS = 0; for (const s of segs) for (let f = s.a; f <= s.b; f++) pkS = Math.max(pkS, rms[f]);
  for (const s of segs) {
    const len = (s.b - s.a + 1) * dt; if (len < (drum ? 0.025 : 0.06)) continue;
    let t = Math.round(beatOf(s.a) / q) * q; if (t < 0) continue;
    let d = Math.max(q, Math.round((beatOf(s.b + 1) - beatOf(s.a)) / q) * q);
    let top = 0; for (let f = s.a; f <= Math.min(s.b, s.a + 4); f++) top = Math.max(top, rms[f]);
    const v = +clamp(0.45 + 0.55 * top / (pkS || 1), 0.3, 1).toFixed(2);
    let m;
    if (drum) { const c0 = med(s.cs); m = c0 < 0.04 ? 36 : c0 < 0.2 ? 38 : 42; d = q; }
    else if (s.ps.length >= Math.max(3, (s.b - s.a + 1) * 0.4)) {
      m = Math.round(med(s.ps.length > 4 ? s.ps.slice(1, -1) : s.ps));
      if (keyPcs && !keyPcs.includes(((m % 12) + 12) % 12)) m += keyPcs.includes(((m + 1) % 12 + 12) % 12) ? 1 : -1;
    } else { // a tap or knock: its note comes from how deep or bright it sounds, kept in the song's key
      const tn = tapNote(x, sr, Math.floor(s.a * HOP * k));
      const pcs = keyPcs || (hm && hm.key && hm.key.pcs) || SCALES.major.s.map(v => (v + (song.key || 0)) % 12);
      m = tn == null ? 60 + (song.key || 0) : snapToPcs(tn, pcs); d = Math.min(d, q * 2);
    }
    if (out.length && Math.abs(out[out.length - 1].t - t) < 1e-6 && out[out.length - 1].m === m) continue;
    out.push({ t, d, m: clamp(m, 0, 127), v });
  }
  // a short piece glued to the same note right after it is one note (a wobbly start)
  out.sort((p, r) => p.t - r.t);
  for (let i = out.length - 2; i >= 0; i--) { const A = out[i], B = out[i + 1]; if (!drum && A.m === B.m && A.d <= q + 1e-6 && B.t - A.t <= q * 2 + 1e-6) { A.d = B.t + B.d - A.t; A.v = Math.max(A.v, B.v); out.splice(i + 1, 1); } }
  // a note never runs into the next one
  out.sort((p, r) => p.t - r.t); for (let i = 0; i + 1 < out.length; i++) if (!drum && out[i].t + out[i].d > out[i + 1].t) out[i].d = Math.max(q / 2, out[i + 1].t - out[i].t);
  return out;
}
