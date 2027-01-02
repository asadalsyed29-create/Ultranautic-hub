// Code cracker: tries chains of up to 3 languages backwards and keeps the ones that give real English words
const Crack = (() => {
  const C = [];
  const add = (id, o) => C.push({ id, o: Object.assign(Langs.defaults(id), o || {}) });
  ['symbols', 'reverse', 'revwords', 'wordorder', 'pairs', 'mirror', 'dvorak', 'atbash', 'rot13', 'vowels', 'leet', 'swapcase', 'upside', 'full', 'small', 'circle', 'braille', 'star', 'strike', 'glitch',
    'morse', 'binary', 'hex', 'octal', 'decimal', 'a1z26', 'base64', 'bacon', 'tap', 'nato', 'phone',
    'rot5', 'rot18', 'rot47', 'trithemius', 'polybius', 'morsesound', 'roman', 'kenny', 'base32', 'url', 'html', 'unicode', 'piglatin', 'ubbi', 'eggy', 'ob', 'greek', 'runes', 'ogham', 'mirrorw',
    'bold', 'italic', 'bolditalic', 'script', 'fraktur', 'double', 'sans', 'sansbold', 'mono', 'super', 'boxed', 'paren'].forEach(id => add(id));
  [[1, 0], [0, 1], [2, 0], [0, 2], [3, 0], [0, 3]].forEach(([right, left]) => add('keys', { right, left }));
  [[1, 1, 'right'], [1, 1, 'left'], [2, 2, 'right'], [2, 2, 'left'], [1, 2, 'right'], [2, 1, 'right']].forEach(([right, left, start]) => add('keys', { right, left, start }));
  for (let n = 1; n < 26; n++) if (n !== 13) add('caesar', { n });
  // word list is in order of use, so common words count more
  const RANK = new Map(); let i = 0; WORDS.forEach(w => RANK.set(w, i++));
  function score(t) {
    if (!t) return 0;
    const letters = (t.match(/[a-z]/gi) || []).length; if (!letters) return 0;
    const other = (t.match(/[^a-z\s.,!?'-]/gi) || []).length;
    let good = 0;
    for (const w of t.toLowerCase().match(/[a-z]+/g)) { const r = RANK.get(w); if (r != null) good += w.length * (w.length > 2 ? 1 : 0.5) * (1 - r / 20000); }
    return good / letters - other / (letters + other) * 0.8;
  }
  // run(text, onDone(results), onProgress(0..1)); returns a stop function
  function run(text, done, prog) {
    let stop = false;
    const depth = text.length <= 120 ? 3 : 2;
    const seen = new Map([[text, []]]), best = [];
    const keep = (t, chain) => { const s = score(t); if (s < 0.6) return; best.push({ text: t, chain, s: s - chain.length * 0.02 }); };
    keep(text, []);
    let layer = [[text, []]], d = 0, next = [], li = 0;
    const total = C.length ** depth;
    let doneN = 0;
    function step() {
      if (stop) return;
      const t0 = performance.now();
      while (performance.now() - t0 < 30) {
        if (li >= layer.length) {
          d++; if (d >= depth || !next.length) return finish();
          layer = next; next = []; li = 0; continue;
        }
        const [t, chain] = layer[li++];
        for (const c of C) {
          doneN++;
          const L = Langs.byId[c.id]; let r;
          try { r = L.dec(t, c.o); } catch (e) { r = null; }
          if (r == null || r === t || seen.has(r)) continue;
          // steps are listed in the order they were made, so the one undone first goes last
          const ch = [c].concat(chain);
          seen.set(r, ch); keep(r, ch); next.push([r, ch]);
        }
      }
      prog && prog(Math.min(0.99, doneN / Math.max(1, Math.min(total, seen.size * C.length))));
      setTimeout(step, 0);
    }
    function finish() {
      best.sort((a, b) => b.s - a.s || a.chain.length - b.chain.length);
      const out = [], texts = new Set();
      for (const b of best) { const k = b.text.toLowerCase(); if (texts.has(k)) continue; texts.add(k); out.push(b); if (out.length >= 8) break; }
      done(out);
    }
    setTimeout(step, 0);
    return () => { stop = true; };
  }
  return { run, score };
})();
if (typeof module !== 'undefined') module.exports = Crack;
