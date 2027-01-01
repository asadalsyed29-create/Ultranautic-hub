/* ================= sing (or make any sound) into notes =================
   In the note editor, tap Sing: the song plays from a bar before the clip and the microphone listens.
   Tap Stop: the voice is turned into notes on this track (pitch and timing found, snapped to the grid),
   played by the track's own instrument. Sounds with no note (claps, beatbox, taps) become hits:
   on a drum track low ones are kicks, middle ones snares and bright ones hi-hats; on an instrument track they play the chord's root. */
const Sing = { on: false };
async function singStart(c, tr, btn, draw) {
  ensureAudio();
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false } }); }
  catch (e) { msgBox('Microphone', 'The microphone could not be opened. Allow microphone access for this page and try again.'); return; }
  const src = AC.createMediaStreamSource(stream), sp = AC.createScriptProcessor(2048, 1, 1), mute = AC.createGain(); mute.gain.value = 0;
  const chunks = []; Sing.first = null;
  sp.onaudioprocess = e => { if (!Sing.on) return; const d = e.inputBuffer.getChannelData(0); if (Sing.first == null) Sing.first = AC.currentTime - d.length / AC.sampleRate; chunks.push(new Float32Array(d)); };
  src.connect(sp); sp.connect(mute).connect(AC.destination);
  if (T.playing) stop(false);
  T.pos = Math.max(0, c.start - (c.start >= song.sig ? song.sig : 0)); play();
  Object.assign(Sing, { on: true, c, tr, stream, src, sp, mute, chunks, t0: T.t0, b0: T.b0, lat: (AC.outputLatency || 0.02) + (AC.baseLatency || 0), btn, draw });
  btn.classList.add('on', 'singrec'); btn.lastChild.textContent = 'Stop';
  toast(c.start >= song.sig ? 'Sing or make sounds when the clip starts (after one bar)' : 'Sing or make sounds now');
}
function singStop() {
  if (!Sing.on) return; Sing.on = false;
  const S = Sing; stop(false);
  try { S.src.disconnect(); S.sp.disconnect(); S.mute.disconnect(); } catch (e) { } S.stream.getTracks().forEach(t => t.stop());
  S.btn.classList.remove('on', 'singrec'); S.btn.lastChild.textContent = 'Sing';
  const n = S.chunks.reduce((a, x) => a + x.length, 0); if (!n || S.first == null) { toast('Nothing was heard'); return; }
  const all = new Float32Array(n); let o = 0; for (const x of S.chunks) { all.set(x, o); o += x.length; }
  const notes = voiceToNotes(all, AC.sampleRate, S);
  const c = S.c; if (!notes.length) { toast('No notes were heard. Sing a little louder or closer.'); return; }
  Sel.notes.clear(); for (const q of notes) { c.notes.push(q); Sel.notes.add(q); }
  const e2 = Math.max(...c.notes.map(q => q.t + q.d)); if (e2 > c.len) c.len = Math.ceil(e2 / song.sig) * song.sig;
  commit(); renderPanel(); drawTimeline();
  toast('Added ' + notes.length + (notes.length === 1 ? ' note' : ' notes') + '. Undo takes them away.');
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
