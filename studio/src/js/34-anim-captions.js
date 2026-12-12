/* ================= Nautic Studio: auto captions ================= */
/* speech to text runs on the phone (Whisper through transformers.js, downloaded once and kept by the browser),
   so it is free with no limits; each spoken line becomes a text layer on a captions track */

const CAP_LIB = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.5';
const CAP_MODELS = { quick: ['Xenova/whisper-tiny', 'Quick (about 40 MB download)'], good: ['Xenova/whisper-base', 'Better (about 80 MB download)'] };
const CAP_LANGS = [['auto', 'Find it myself'], ['english', 'English'], ['arabic', 'Arabic'], ['urdu', 'Urdu'], ['hindi', 'Hindi'], ['spanish', 'Spanish'], ['french', 'French'], ['german', 'German'], ['turkish', 'Turkish'], ['indonesian', 'Indonesian'], ['portuguese', 'Portuguese'], ['russian', 'Russian']];
const CAP_STYLES = {
  clean: { n: 'Clean', t: { weight: 800, color: '#ffffffff', stroke: { on: true, color: '#000000ff', w: 9 } } },
  boxed: { n: 'Boxed', t: { weight: 700, color: '#ffffffff', box: { on: true, color: '#000000b3', pad: 18, round: 0 } } },
  bold: { n: 'Bold yellow', t: { weight: 900, upper: true, color: '#ffe14dff', stroke: { on: true, color: '#111111ff', w: 12 }, ain: { id: 'pop', dur: .18 } } },
  soft: { n: 'Soft shadow', t: { weight: 700, color: '#ffffffff', shadow: { on: true, color: '#000000cc', blur: 14, x: 0, y: 4 } } }
};
const CAP_PIPE = {};
async function capPipe(kind) {
  if (CAP_PIPE[kind]) return CAP_PIPE[kind];
  const T = await import(CAP_LIB);
  T.env.allowLocalModels = false;
  CAP_PIPE[kind] = await T.pipeline('automatic-speech-recognition', CAP_MODELS[kind][0], {
    dtype: 'q8', progress_callback: p => { if (p.status === 'progress' && p.total) toast('Getting the speech model (once): ' + Math.round(p.loaded / p.total * 100) + '%', 60000); }
  });
  return CAP_PIPE[kind];
}
// the clip's sound as 16 kHz mono, plus how to turn file time into timeline time
async function capAudio(c) {
  const m = MEDIA[c.media]; if (!m || !m.audio) throw new Error('This clip has no sound');
  const sp = c.speed || 1, src0 = c.in, len = Math.min(clipSrcLen(c), m.audio.duration - src0), n = Math.max(1, Math.ceil(len * 16000));
  const oc = new OfflineAudioContext(1, n, 16000), s = oc.createBufferSource(); s.buffer = m.audio; s.connect(oc.destination); s.start(0, src0, len);
  const buf = await oc.startRendering();
  return { pcm: buf.getChannelData(0), toT: ft => c.start + ft / sp };
}
function capLines(chunks, maxWords) {
  // split long pieces into short lines, sharing their time by word length
  const out = [];
  for (const ch of chunks) {
    const txt = (ch.text || '').trim(); if (!txt || /^\[.*\]$|^\(.*\)$/.test(txt)) continue;
    const [a, b0] = ch.timestamp || [0, 0], b = b0 == null ? a + 2 : b0, words = txt.split(/\s+/);
    if (words.length <= maxWords) { out.push({ a, b, txt }); continue; }
    const groups = []; for (let i = 0; i < words.length; i += maxWords) groups.push(words.slice(i, i + maxWords).join(' '));
    const tot = groups.reduce((s, g) => s + g.length, 0); let t = a;
    for (const g of groups) { const d = (b - a) * g.length / tot; out.push({ a: t, b: t + d, txt: g }); t += d; }
  }
  return out;
}
async function capRun(c, o) {
  toast('Getting the sound…', 60000);
  const { pcm, toT } = await capAudio(c);
  const pipe = await capPipe(o.model);
  toast('Listening… this can take a minute', 600000);
  const opts = { return_timestamps: true, chunk_length_s: 30, stride_length_s: 5 }; if (o.lang !== 'auto') { opts.language = o.lang; opts.task = 'transcribe'; }
  const r = await pipe(pcm, opts);
  const lines = capLines(r.chunks || [{ text: r.text, timestamp: [0, pcm.length / 16000] }], o.words);
  if (!lines.length) { toast('No speech found'); return 0; }
  const st = CAP_STYLES[o.style] || CAP_STYLES.clean, tr = { id: uid(), kind: 'visual', clips: [], name: 'Captions' }, vt = visualTracks();
  P.tracks.splice(P.tracks.indexOf(vt[vt.length - 1]) + 1, 0, tr);
  for (const L of lines) {
    const start = toT(L.a), end = Math.max(start + .3, toT(L.b));
    const tx = defText(JSON.parse(JSON.stringify(st.t))); tx.txt = L.txt; tx.size = Math.round(Math.min(P.w, P.h) * .075);
    const k = baseClip('text', { start: round(start, 3), dur: round(end - start, 3), text: tx, name: 'Caption' });
    k.tf.x = P.w / 2; k.tf.y = P.h * (o.pos === 'top' ? .14 : o.pos === 'mid' ? .5 : .84);
    const fitW = P.w * 0.9 / Math.max(1, textLayout(tx).bb.w); if (fitW < 1) k.tf.scale = round(fitW, 3);
    const prev = tr.clips[tr.clips.length - 1]; if (prev && prev.start + prev.dur > k.start) prev.dur = Math.max(.1, k.start - prev.start);
    tr.clips.push(k);
  }
  commit(); refreshAll(); return lines.length;
}
function capDialog(c) {
  const sound = allClips().filter(x => (x.type === 'video' || x.type === 'audio') && MEDIA[x.media] && MEDIA[x.media].audio);
  if (!sound.length) { toast('Add a video or sound with talking first'); return; }
  if (!c || !sound.includes(c)) c = sound.find(x => trackOf(x).main) || sound[0];
  const o = { model: 'quick', lang: 'auto', style: 'clean', words: 6, pos: 'bottom' }; let id = c.id;
  const body = h('div');
  body.append(srow('Clip', sound.map(x => ({ v: x.id, l: clipLabel(x) + ' (' + fmtTime(x.start, P.fps) + ')' })), id, v => { id = v; }),
    srow('Language', CAP_LANGS.map(([v, l]) => ({ v, l })), o.lang, v => { o.lang = v; }),
    srow('Speech model', Object.keys(CAP_MODELS).map(k => ({ v: k, l: CAP_MODELS[k][1] })), o.model, v => { o.model = v; }),
    srow('Look', Object.keys(CAP_STYLES).map(k => ({ v: k, l: CAP_STYLES[k].n })), o.style, v => { o.style = v; }),
    srow('Place', [{ v: 'bottom', l: 'Bottom' }, { v: 'mid', l: 'Middle' }, { v: 'top', l: 'Top' }], o.pos, v => { o.pos = v; }),
    rangeRow('Words per line', { min: 1, max: 12, step: 1, value: o.words, onInput: v => { o.words = v; } }),
    h('div', { class: 'hint' }, 'Works on your phone, free with no limits. The speech model downloads once (needs internet that time), then it is kept. Each line becomes a text layer you can fix or restyle.'));
  modal('Auto captions', body, [{ l: 'Cancel' }, { l: 'Make captions', pri: 1, onClick: () => { (async () => {
    try { const n = await capRun(allClips().find(x => x.id === id), o); if (n) toast(n + ' caption lines added on a Captions track'); }
    catch (e) { console.error(e); toast('Captions stopped: ' + (e.message || e)); }
  })(); } }], { width: 480 });
}
panelText = (orig => function (b) { orig.apply(this, arguments); const first = b.firstChild; b.insertBefore(h('button', { class: 'btn wide', style: { marginTop: '6px' }, onclick: () => capDialog(selClip && selClip()) }, 'Auto captions from speech'), first ? first.nextSibling : null); })(panelText);
