/* ================= type letters, get music =================
   Lines written under each other play at the same time (a kick line under a snare line); an empty line moves on to the next bar.
   In a line each word is one beat; inside a word every letter that starts a new sound splits the beat
   (Tata = two quick hits, Bb = a double hit). A lone . or - is a rest beat. Capital letters hit harder.
   Drum tracks: deep letters (B D G M N O U W) are kicks, sharp ones (T K P C Q J R L V and A E I Y) snares,
   hissing ones (S Z X F H) hi-hats. Instrument tracks: every letter has its own note in the song's key. */
const LET_KICK = 'BDGMNOUW', LET_HAT = 'SZXFH', VOW = 'AEIOUY';
function lettersToNotes(text, tr) {
  const drum = tr.kind === 'drum', sig = song.sig, out = [];
  const pcs = song.scale && song.scale !== 'none' ? SCALES[song.scale].s : SCALES.major.s;
  const root = 60 + (song.key || 0);
  const noteOf = ch => { const i = ch.toUpperCase().charCodeAt(0) - 65, deg = i % 14; return root + Math.floor(deg / pcs.length) * 12 + pcs[deg % pcs.length]; };
  const drumOf = ch => { const u = ch.toUpperCase(); return LET_KICK.includes(u) ? 36 : LET_HAT.includes(u) ? 42 : 38; };
  // blocks of lines: lines touching each other play together, an empty line starts the next bar
  const blocks = []; let cur = null;
  for (const l of text.replace(/\r/g, '').split('\n')) { if (l.trim() === '') { cur = null; continue; } if (!cur) blocks.push(cur = []); cur.push(l); }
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
  const ta = h('textarea', { class: 'txt', rows: 5, wrap: 'off', spellcheck: 'false', style: { width: '100%', height: '130px', fontFamily: 'ui-monospace,monospace', fontSize: '15px', resize: 'vertical', whiteSpace: 'pre', overflowX: 'auto', overflowWrap: 'normal' }, onkeydown: e => e.stopPropagation() });
  ta.value = localStorage.getItem('nm-letters') || 'T. T. Tata\nB. Bb';
  const help = h('div', { class: 'note', style: { marginTop: '8px', lineHeight: '1.5' } },
    'Lines under each other play at the same time. Leave an empty line to go to the next bar. Each word is one beat, and ' + (tr.kind === 'drum' ? 'the sounds inside a word split it (Tata = two quick hits).' : 'its letters split it into quick notes.') + ' A lone . or - is a rest. Capital letters hit harder. ',
    tr.kind === 'drum' ? 'On this drum track B D G M N O U W are kicks, S Z X F H are hi-hats and the other letters are snares.' : 'On this track every letter plays its own note in the song\'s key, on ' + getPreset(tr.preset).name + '.');
  modal('Letters into music', h('div', null, ta, help), [{ l: 'Cancel' }, { l: 'Make music', pri: 1, onClick: () => { lettersGo(ta.value); } }], { width: 460 });
  setTimeout(() => ta.focus(), 30);
  async function lettersGo(text) {
    localStorage.setItem('nm-letters', text);
    const r = lettersToNotes(text, tr); if (!r.notes.length) { toast('Type some letters first'); return; }
    if (c.notes.length && !(await confirmBox('Put the letters\' music in this clip in place of its notes? Undo brings your notes back.', 'Put it in'))) return;
    c.notes = r.notes; c.len = Math.max(song.sig, r.bars * song.sig); if (lenF) lenF.set(c.len / song.sig);
    Sel.notes.clear(); if (tr.kind !== 'drum') { const ms = r.notes.map(n => n.m); R.sy = (127 - (Math.min(...ms) + Math.max(...ms)) / 2) * R.kh - 120; } R.sx = 0;
    commit(); draw(); drawTimeline();
    if (T.playing) stop(false); T.pos = c.start; play();
    toast(r.notes.length + ' notes from your letters');
  }
}
