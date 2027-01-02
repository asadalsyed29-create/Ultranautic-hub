/* ================= type letters, get music =================
   Lines written under each other play at the same time (a kick line under a snare line); an empty line moves on to the next bar.
   In a line each word is one beat; inside a word every letter that starts a new sound splits the beat
   (Tata = two quick hits, Bb = a double hit). A lone . or - is a rest beat. Capital letters hit harder.
   Drum tracks: deep letters (B D G M N O U W) are kicks, sharp ones (T K P C Q J R L V and A E I Y) snares,
   hissing ones (S Z X F H) hi-hats. Instrument tracks: every letter has its own note in the song's key. */
const LET_KICK = 'BDGMNOUW', LET_HAT = 'SZXFH', VOW = 'AEIOUY';
function lettersToNotes(text, tr, loop) {
  const drum = tr.kind === 'drum', sig = song.sig, out = [];
  const pcs = song.scale && song.scale !== 'none' ? SCALES[song.scale].s : SCALES.major.s;
  const root = 60 + (song.key || 0);
  const noteOf = ch => { const i = ch.toUpperCase().charCodeAt(0) - 65, deg = i % 14; return root + Math.floor(deg / pcs.length) * 12 + pcs[deg % pcs.length]; };
  const drumOf = ch => { const u = ch.toUpperCase(); return LET_KICK.includes(u) ? 36 : LET_HAT.includes(u) ? 42 : 38; };
  // blocks of lines: lines touching each other play together, an empty line starts the next bar
  const blocks = []; let cur = null;
  for (const l of text.replace(/\r/g, '').split('\n')) { if (l.trim() === '') { cur = null; continue; } if (!cur) blocks.push(cur = []); cur.push(l); }
  // loop: bars a..b (counted from 1) play n times in a row, the bars after them move along
  if (loop && loop.on && loop.n > 1 && blocks.length) {
    const a = clamp(loop.a, 1, blocks.length) - 1, b = clamp(loop.b, a + 1, blocks.length), part = blocks.slice(a, b);
    blocks.splice(a, b - a, ...Array.from({ length: loop.n }, () => part).flat());
  }
  const seen = new Set();
  blocks.forEach((blk, bar) => blk.forEach(line => {
    const words = line.trim().split(/\s+/).flatMap(w => /^[.\-_]+$/.test(w) ? ['.'] : [w.replace(/[^A-Za-z]/g, '')]).filter(w => w !== '');
    if (!words.length) return;
    const beat = sig / Math.max(sig, words.length); // more words than beats: they share the bar
    words.forEach((w, wi) => {
      if (w === '.') return;
      const L = w.split(''), hits = [];
      L.forEach((ch, i) => {
        const up = ch.toUpperCase(), vow = VOW.includes(up), prev = L[i - 1], next = L[i + 1];
        const start = i === 0 || (!vow && ((next && VOW.includes(next.toUpperCase())) || (prev && prev.toUpperCase() === up)));
        if (start || !drum) hits.push(ch); // instruments: every letter is its own note
      });
      const t0 = bar * sig + wi * beat, step = beat / hits.length;
      hits.forEach((ch, k) => {
        const n = { t: +(t0 + k * step).toFixed(4), m: drum ? drumOf(ch) : noteOf(ch), d: drum ? Math.min(0.25, step) : +(step * 0.95).toFixed(4), v: ch === ch.toUpperCase() ? 0.95 : 0.72 };
        const id = n.t + ':' + n.m; if (seen.has(id)) return; seen.add(id); out.push(n); // the same hit written twice sounds once
      });
    });
  }));
  out.sort((a, b) => a.t - b.t || a.m - b.m);
  return { notes: out, bars: blocks.length };
}
function lettersBox(c, tr, draw, lenF) {
  const ta = h('textarea', { class: 'txt', rows: 5, wrap: 'off', spellcheck: 'false', style: { width: '100%', height: 'min(130px, 30vh)', fontFamily: 'ui-monospace,monospace', fontSize: '15px', resize: 'vertical', whiteSpace: 'pre', overflowX: 'auto', overflowWrap: 'normal' }, onkeydown: e => e.stopPropagation() });
  ta.value = localStorage.getItem('nm-letters') || 'T. T. Tata\nB. Bb';
  const help = h('div', { class: 'note', style: { marginTop: '8px', lineHeight: '1.5' } },
    'Lines under each other play at the same time. Leave an empty line to go to the next bar. Each word is one beat, and ' + (tr.kind === 'drum' ? 'the sounds inside a word split it (Tata = two quick hits).' : 'its letters split it into quick notes.') + ' A lone . or - is a rest. Capital letters hit harder. ',
    tr.kind === 'drum' ? 'On this drum track B D G M N O U W are kicks, S Z X F H are hi-hats and the other letters are snares.' : 'On this track every letter plays its own note in the song\'s key, on ' + getPreset(tr.preset).name + '.');
  // Loop setting: which bars repeat and how many times (saved)
  const LP = Object.assign({ on: false, a: 1, b: 1, n: 2 }, (() => { try { return JSON.parse(localStorage.getItem('nm-letters-loop')); } catch (e) { return null; } })() || {});
  const saveLP = () => localStorage.setItem('nm-letters-loop', JSON.stringify(LP));
  const barCount = () => { let n = 0, inB = false; for (const l of ta.value.replace(/\r/g, '').split('\n')) { if (l.trim() === '') inB = false; else if (!inB) { inB = true; n++; } } return Math.max(1, n); };
  const barOpts = () => Array.from({ length: barCount() }, (_, i) => ({ v: i + 1, l: 'Bar ' + (i + 1) }));
  const lpBtn = h('button', { class: 'tb', type: 'button' }), fromS = h('span'), toS = h('span'), row2 = h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginTop: '8px' } });
  const timesS = selectBox({ value: LP.n, options: Array.from({ length: 31 }, (_, i) => ({ v: i + 2, l: (i + 2) + ' times' })), onChange: v => { LP.n = v; saveLP(); } });
  const fixLP = () => { const n = barCount(); LP.a = clamp(LP.a, 1, n); LP.b = clamp(LP.b, LP.a, n); };
  const buildSel = () => {
    fixLP(); fromS.replaceChildren(selectBox({ value: LP.a, options: barOpts(), onChange: v => { LP.a = v; if (LP.b < v) LP.b = v; saveLP(); buildSel(); } }));
    toS.replaceChildren(selectBox({ value: LP.b, options: barOpts().filter(o => o.v >= LP.a), onChange: v => { LP.b = v; saveLP(); } }));
  };
  // the lines picked (selected) in the box become the looped bars
  const pickBtn = h('button', { class: 'tb', type: 'button', onclick: () => {
    const v = ta.value.replace(/\r/g, ''), s0 = ta.selectionStart, s1 = Math.max(s0, ta.selectionEnd - 1); let bar = 0, inB = false, pos = 0, a = null, b = null;
    for (const l of v.split('\n')) { if (l.trim() === '') inB = false; else { if (!inB) { inB = true; bar++; } if (pos + l.length >= s0 && pos <= s1) { if (a == null) a = bar; b = bar; } } pos += l.length + 1; }
    if (a == null) { toast('Select some lines in the box first'); return; } LP.a = a; LP.b = b; saveLP(); buildSel(); toast(a === b ? 'Bar ' + a + ' will loop' : 'Bars ' + a + ' to ' + b + ' will loop'); } }, 'Use selected lines');
  const paintLP = () => { lpBtn.textContent = 'Loop: ' + (LP.on ? 'on' : 'off'); lpBtn.classList.toggle('on', LP.on); row2.style.display = LP.on ? 'flex' : 'none'; if (LP.on) buildSel(); };
  lpBtn.onclick = () => { LP.on = !LP.on; saveLP(); paintLP(); };
  ta.addEventListener('input', () => { if (LP.on) buildSel(); });
  row2.append(h('span', null, 'Loop'), fromS, h('span', null, 'to'), toS, timesS, pickBtn);
  const loopBox = h('div', { style: { marginTop: '10px' } }, lpBtn, row2); paintLP();
  modal('Letters into music', h('div', null, ta, loopBox, help), [{ l: 'Cancel' }, { l: 'Make music', pri: 1, onClick: () => { lettersGo(ta.value); } }], { width: 460 });
  setTimeout(() => ta.focus(), 30);
  async function lettersGo(text) {
    localStorage.setItem('nm-letters', text);
    const r = lettersToNotes(text, tr, LP); if (!r.notes.length) { toast('Type some letters first'); return; }
    if (c.notes.length && !(await confirmBox('Put the letters\' music in this clip in place of its notes? Undo brings your notes back.', 'Put it in'))) return;
    c.notes = r.notes; c.len = Math.max(song.sig, r.bars * song.sig); if (lenF) lenF.set(c.len / song.sig);
    Sel.notes.clear(); if (tr.kind !== 'drum') { const ms = r.notes.map(n => n.m); R.sy = (127 - (Math.min(...ms) + Math.max(...ms)) / 2) * R.kh - 120; } R.sx = 0;
    commit(); draw(); drawTimeline();
    if (T.playing) stop(false); T.pos = c.start; play();
    toast(r.notes.length + ' notes from your letters');
  }
}
