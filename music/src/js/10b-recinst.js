/* ================= record a sound straight into an instrument =================
   Record with the microphone (up to 6 s). The silence before and after is cut, the level is evened out,
   and the note it was sung or played at is found, so every key plays it in tune. Then the track plays it. */
function findPitch(buf) { // YIN on a few windows after the attack; returns { m, ok }
  const sr = buf.sampleRate, d = buf.getChannelData(0), N = 2048, maxT = Math.floor(sr / 60), minT = Math.floor(sr / 1200), res = [];
  for (const st of [0.06, 0.14, 0.24, 0.36]) {
    const i0 = Math.floor(st * sr); if (i0 + N + maxT >= d.length) break;
    let e = 0; for (let i = 0; i < N; i++) e += d[i0 + i] * d[i0 + i]; if (e / N < 1e-5) continue;
    const df = new Float32Array(maxT + 1);
    for (let t = minT; t <= maxT; t++) { let s = 0; for (let i = 0; i < N; i++) { const x = d[i0 + i] - d[i0 + i + t]; s += x * x; } df[t] = s; }
    let run = 0, tau = -1; const cm = new Float32Array(maxT + 1); cm[minT] = 1;
    for (let t = minT + 1; t <= maxT; t++) { run += df[t]; cm[t] = df[t] * (t - minT) / (run || 1); }
    for (let t = minT + 1; t < maxT; t++) if (cm[t] < 0.15) { while (t + 1 < maxT && cm[t + 1] < cm[t]) t++; tau = t; break; }
    if (tau < 0) continue;
    const a = cm[tau - 1], b = cm[tau], c = cm[tau + 1], sh = (a - c) / (2 * (a - 2 * b + c) || 1);
    res.push(69 + 12 * Math.log2(sr / (tau + (isFinite(sh) ? sh : 0)) / 440));
  }
  if (res.length < 2) return { m: 60, ok: false };
  res.sort((x, y) => x - y); const med = res[Math.floor(res.length / 2)];
  const close = res.filter(x => Math.abs(x - med) < 0.7).length;
  return { m: Math.round(med), ok: close >= Math.ceil(res.length * 0.6) };
}
function tidyRecording(buf) { // cut the silence around the sound, fade the end, even the level
  const sr = buf.sampleRate, ch = buf.numberOfChannels, n = buf.length, mono = new Float32Array(n);
  for (let c = 0; c < ch; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) mono[i] += d[i] / ch; }
  let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(mono[i]));
  if (pk < 0.003) return null;
  const th = pk * 0.06; let a = 0, b = n - 1;
  while (a < n && Math.abs(mono[a]) < th) a++; while (b > a && Math.abs(mono[b]) < th * 0.5) b--;
  a = Math.max(0, a - Math.floor(0.008 * sr)); b = Math.min(n - 1, b + Math.floor(0.12 * sr));
  const len = b - a + 1, out = new AudioBuffer({ numberOfChannels: 1, length: len, sampleRate: sr }), o = out.getChannelData(0), g = 0.9 / pk, fo = Math.min(len, Math.floor(0.05 * sr)), fi = Math.min(len, Math.floor(0.003 * sr));
  for (let i = 0; i < len; i++) { let v = mono[a + i] * g; if (i < fi) v *= i / fi; if (i > len - fo) v *= (len - i) / fo; o[i] = v; }
  return out;
}
function recordInstrument() {
  const tr = selTrack();
  const st = { stream: null, rec: null, chunks: [], buf: null, pitch: null, t0: 0, timer: null, an: null };
  const msg = h('div', { class: 'note', style: { color: 'var(--tx)', fontSize: '13px', marginBottom: '10px' } }, 'Sing, hum or play one note (or make any sound). Up to 6 seconds.');
  const met = h('div', { class: 'rimet' }, h('i')); const time = h('div', { class: 'note' }, '');
  const recB = h('button', { class: 'btn pri', onclick: () => st.rec ? stopRec() : startRec() }, 'Record');
  const listen = h('button', { class: 'btn', disabled: true, onclick: () => { if (st.buf) { ensureAudio(); const s = AC.createBufferSource(); s.buffer = st.buf; s.connect(BUS.get(AC).input); s.start(); } } }, 'Listen');
  const use = h('button', { class: 'btn pri', disabled: true, onclick: () => useIt() }, 'Use as instrument');
  const body = h('div', null, msg, h('div', { class: 'btnrow' }, recB, listen), met, time, h('div', { class: 'btnrow', style: { marginTop: '12px' } }, use));
  const m = modal('Record a sound into an instrument', body, [], { width: 420, onClose: () => { clearInterval(st.timer); if (st.rec) try { st.rec.stop(); } catch (e) { } if (st.stream) st.stream.getTracks().forEach(t => t.stop()); } });
  async function startRec() {
    ensureAudio();
    try { st.stream = st.stream || await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); }
    catch (e) { msg.textContent = 'The microphone could not be opened. Allow microphone access for this page and try again.'; return; }
    if (!st.an) { st.an = AC.createAnalyser(); st.an.fftSize = 1024; AC.createMediaStreamSource(st.stream).connect(st.an); }
    st.chunks = []; const mr = new MediaRecorder(st.stream); st.rec = mr;
    mr.ondataavailable = e => st.chunks.push(e.data); mr.onstop = done;
    mr.start(); st.t0 = performance.now(); recB.textContent = 'Stop'; listen.disabled = use.disabled = true; msg.textContent = 'Recording…';
    const a = new Float32Array(1024);
    st.timer = setInterval(() => { st.an.getFloatTimeDomainData(a); let p = 0; for (const x of a) p = Math.max(p, Math.abs(x)); met.firstChild.style.width = clamp((20 * Math.log10(p + 1e-6) + 50) / 50, 0, 1) * 100 + '%'; const s = (performance.now() - st.t0) / 1000; time.textContent = s.toFixed(1) + ' s'; if (s >= 6) stopRec(); }, 50);
  }
  function stopRec() { clearInterval(st.timer); met.firstChild.style.width = '0'; if (st.rec) { const r = st.rec; st.rec = null; recB.textContent = 'Record again'; try { r.stop(); } catch (e) { } } }
  async function done() {
    try {
      const blob = new Blob(st.chunks, { type: st.chunks[0] && st.chunks[0].type || 'audio/webm' });
      const ab = await blob.arrayBuffer(), raw = await new Promise((res, rej) => AC.decodeAudioData(ab, res, rej));
      st.buf = tidyRecording(raw);
      if (!st.buf) { msg.textContent = 'That was too quiet. Try again closer to the microphone.'; return; }
      st.pitch = findPitch(st.buf);
      msg.textContent = st.pitch.ok ? 'Got it. Its note is ' + noteName(st.pitch.m) + ', so every key will play it in tune.' : 'Got it. It has no clear note, so C4 plays it as it is and other keys make it higher or lower.';
      time.textContent = st.buf.duration.toFixed(1) + ' s'; listen.disabled = use.disabled = false;
    } catch (e) { msg.textContent = 'The recording could not be read. Try again.'; }
  }
  async function useIt() {
    const n = Sounds.list().filter(s => /^My sound \d+$/.test(s.name)).length + 1;
    const s = Sounds.fromBuffer(st.buf, 'My sound ' + n); s.root = st.pitch.ok ? st.pitch.m : 60; await Sounds.save(s);
    m.close();
    const id = 'user:' + s.id; let t = tr;
    if (!t || t.kind === 'audio') { t = newTrack('inst', id, s.name); song.tracks.push(t); if (AC) strip(AC, t); }
    else { t.preset = id; t.kind = 'inst'; t.name = s.name; if (AC) updateStrip(AC, t); }
    Sel.track = t.id; commit(); drawAll(); renderSounds && renderSounds();
    setTab('edit'); if (!selClip()) { Ed.kbd = true; renderPanel(); }
    toast(s.name + ' is now an instrument. Play it on the keys.');
  }
}
