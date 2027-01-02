// Extraterrestrial Tiles: turns a song from songs.js into timed notes (tiles for the tune, plus the band playing along)
const Arrange = (() => {
  const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const LEN = { w: 4, h: 2, q: 1, e: 0.5, s: 0.25 };
  const pc = s => { let v = NAMES[s[0]]; for (const c of s.slice(1)) v += c === '#' ? 1 : c === 'b' ? -1 : 0; return (v + 12) % 12; };

  // ---- the tune ----
  function parseTune(str, beats, tr, errs, where) {
    const bars = String(str || '').split('|'), out = []; let oct = 5, t = 0;
    bars.forEach((bar, bi) => {
      let bt = 0;
      for (const tok of bar.trim().split(/\s+/).filter(Boolean)) {
        const m = tok.match(/^([A-GR][#b]?\d?(?:\+[A-G][#b]?\d?)*)([whqes])(\.?)$/);
        if (!m) { errs.push(where + ' bar ' + (bi + 1) + ': bad note "' + tok + '"'); continue; }
        const d = LEN[m[2]] * (m[3] ? 1.5 : 1);
        if (m[1] !== 'R') {
          const ps = m[1].split('+').map(n => { const k = n.match(/^([A-G])([#b]?)(\d?)$/); if (k[3]) oct = +k[3]; return 12 * (oct + 1) + NAMES[k[1]] + (k[2] === '#' ? 1 : k[2] === 'b' ? -1 : 0) + tr; });
          out.push({ t: t + bt, d, ps });
        }
        bt += d;
      }
      if (Math.abs(bt - beats) > 1e-6) errs.push(where + ' bar ' + (bi + 1) + ' has ' + bt + ' beats, needs ' + beats);
      t += beats;
    });
    return out;
  }

  // ---- chords ----
  const QUAL = { '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], m7b5: [0, 3, 6, 10], dim: [0, 3, 6], sus2: [0, 2, 7], sus4: [0, 5, 7], add9: [0, 4, 7, 14], '6': [0, 4, 7, 9], m6: [0, 3, 7, 9] };
  function parseChord(s, tr) {
    const m = s.match(/^([A-G][#b]?)([a-z0-9]*)(?:\/([A-G][#b]?))?$/);
    if (!m || !QUAL[m[2]]) return null;
    const root = (pc(m[1]) + tr + 12) % 12;
    return { root, iv: QUAL[m[2]], bass: m[3] ? (pc(m[3]) + tr + 12) % 12 : root };
  }
  // close voicing of the chord nearest the last one, inside lo..hi
  function voice(ch, prev, lo, hi, n) {
    const tones = ch.iv.map(i => (ch.root + i) % 12);
    let best = null, bestCost = 1e9;
    for (let base = lo; base <= lo + 11; base++) {
      if (!tones.includes(base % 12)) continue;
      const v = [base]; let cur = base;
      const order = tones.slice().sort((a, b) => ((a - base % 12 + 12) % 12) - ((b - base % 12 + 12) % 12));
      for (let k = 1; k < (n || tones.length); k++) { const tpc = order[k % order.length]; let x = cur + 1; while (x % 12 !== tpc) x++; v.push(x); cur = x; }
      if (v[v.length - 1] > hi) continue;
      const mid = prev ? prev.reduce((a, b) => a + b, 0) / prev.length : (lo + hi) / 2;
      const cost = Math.abs(v.reduce((a, b) => a + b, 0) / v.length - mid);
      if (cost < bestCost) { bestCost = cost; best = v; }
    }
    return best || tones.map(x => x + 60);
  }

  // drum patterns: 16 steps a bar (12 in 3/4). k kick s snare h hat o open hat r ride c crash t/m/f toms x side stick b cowbell a shaker
  const KIT = {
    pop: { k: 'x.......x.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
    rock: { k: 'x.....x.x.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
    brush: { k: 'x.......x.......', s: '....x.......x...', r: 'x...x..xx...x..x' },
    folk: { k: 'x.......x.......', x: '....x.......x...', a: 'x.x.x.x.x.x.x.x.' },
    soft: { k: 'x...............', a: '..x...x...x...x.' },
    shaker: { k: 'x.......x.......', a: 'xxxxxxxxxxxxxxxx', x: '....x.......x...' },
    toms: { k: 'x.....x...x.....', f: '....x.......x...', m: '..x.......x.....', t: '.............x.x', h: 'x...x...x...x...' },
    march: { k: 'x.......x.......', s: 'x.xxx.x.x.xxx.xx', c: '................' },
    chaos: { k: 'x.x...x.x.x...x.', s: '....x.......x..x', h: 'xxxxxxxxxxxxxxxx', b: 'x...x...x...x...' },
    power: null
  };
  const KIT3 = { soft: { k: 'x...........', a: '....x...x...' } };
  const DRUM = { k: 36, s: 38, h: 42, o: 46, r: 51, c: 49, t: 48, m: 45, f: 41, x: 37, b: 56, a: 70 };
  const FILL = [['t', 8], ['t', 9], ['m', 10], ['m', 11], ['f', 12], ['f', 13], ['s', 14], ['s', 15]];

  function build(song) {
    const errs = [], beats = song.beats || 4, spb = 60 / song.bpm;
    const tune = [], ev = []; // ev: { t, d (beats), part, m, v }
    let bar0 = 0, prevV = null, prevArp = null;
    const form = song.form.split(/\s+/);
    form.forEach((f, fi) => {
      const [name, ...opts] = f.split(':');
      const sec = song.sec[name]; if (!sec) { errs.push('missing section ' + name); return; }
      const soft = opts.includes('soft'), big = opts.includes('big');
      const tr = +(opts.find(o => /^[+-]\d+$/.test(o)) || 0);
      const chBars = sec.ch.split(/\s+/);
      const nb = chBars.length, t0 = bar0 * beats;
      const lead = song.lead || {};
      if (sec.m) {
        const mb = sec.m.split('|').length; if (mb !== nb) errs.push(name + ': ' + mb + ' tune bars but ' + nb + ' chord bars');
        for (const n of parseTune(sec.m, beats, tr + (lead.oct || 0), errs, song.id + ' ' + name)) tune.push({ t: t0 + n.t, d: n.d, ps: n.ps });
      }
      const P = song.parts || {};
      chBars.forEach((cb, bi) => {
        const chs = cb.split(',').map(c => parseChord(c, tr));
        if (chs.some(c => !c)) errs.push(song.id + ' ' + name + ': bad chord ' + cb);
        const per = beats / chs.length;
        chs.forEach((ch, ci) => {
          if (!ch) return;
          const ct = t0 + bi * beats + ci * per;
          // pad: held chord
          if (P.pad) { const v = voice(ch, prevV, 53, 72, 3); for (const m of v) ev.push({ t: ct, d: per, part: 'pad', m, v: soft ? 0.5 : big ? 0.85 : 0.7 }); }
          // comp
          if (P.comp) {
            const st = P.comp.style, v = voice(ch, prevV, 55, 74, st === 'power' ? 2 : 3);
            prevV = v;
            const add = (dt, d, ms, vel) => ms.forEach((m, k) => ev.push({ t: ct + dt, d, part: 'comp', m, v: vel * (soft ? 0.7 : 1), strum: st === 'strum' ? k * 0.012 : 0 }));
            if (st === 'pad') add(0, per, v, 0.7);
            else if (st === 'arp') {
              const lowRoot = 48 + ((ch.root - 48 % 12 + 12) % 12), a = [lowRoot, v[0] < lowRoot + 7 ? v[0] + 12 : v[0], v[1] + 12 > 84 ? v[1] : v[1] + 12, v[2] + 12 > 88 ? v[2] : v[2] + 12];
              const pat = beats === 3 ? [0, 1, 2, 3, 2, 1] : [0, 1, 2, 3, 2, 1, 2, 1];
              for (let i = 0; i < per * 2; i++) { const m = a[pat[i % pat.length]]; ev.push({ t: ct + i * 0.5, d: soft ? 1.5 : 1, part: 'comp', m, v: (i % 2 ? 0.55 : 0.7) * (soft ? 0.8 : 1) }); }
              prevArp = a;
            } else if (st === 'strum') {
              const pat = [1, 0, 1, 0.6, 0, 0.6, 1, 0.6];
              for (let i = 0; i < per * 2; i++) if (pat[i % 8]) { const up = pat[i % 8] < 1; const ms = up ? v.slice().reverse() : v; ms.forEach((m, k) => ev.push({ t: ct + i * 0.5 + k * 0.011, d: 0.9, part: 'comp', m, v: pat[i % 8] * 0.6 * (soft ? 0.7 : 1) })); }
            } else if (st === 'pulse') { for (let i = 0; i < per * 2; i++) add(i * 0.5, 0.35, v, i % 2 ? 0.45 : 0.62); }
            else if (st === 'power') { const r = 40 + ((ch.root - 40 % 12 + 12) % 12); for (let i = 0; i < per * 2; i++) [r, r + 7, r + 12].forEach(m => ev.push({ t: ct + i * 0.5, d: 0.45, part: 'comp', m, v: i % 2 ? 0.5 : 0.65 })); }
            else if (st === 'march') { for (let i = 0; i < per; i++) add(i, 0.4, v, i % 2 ? 0.45 : 0.6); }
            else if (st === 'comp') { [[0, 0.6], [1.5, 0.5], [2.5, 0.45]].forEach(([dt, vel]) => { if (dt < per) add(dt, 0.6, v, vel); }); }
          }
          // bass
          if (P.bass) {
            const st = P.bass.style, r = 31 + ((ch.bass - 31 % 12 + 12) % 12), f5 = r + 7 > 52 ? r - 5 : r + 7;
            const B = (dt, d, m, vel) => ev.push({ t: ct + dt, d, part: 'bass', m, v: vel * (soft ? 0.75 : 1) });
            if (st === 'whole') B(0, per, r, 0.75);
            else if (st === 'half') { B(0, per / 2, r, 0.8); if (per >= 2) B(per / 2, per / 2, f5, 0.65); }
            else if (st === 'rootfifth') for (let i = 0; i < per; i++) B(i, 0.9, i % 2 ? f5 : r, i % 2 ? 0.6 : 0.8);
            else if (st === 'root8') for (let i = 0; i < per * 2; i++) B(i * 0.5, 0.45, r, i % 2 ? 0.55 : 0.75);
            else if (st === 'oct8') for (let i = 0; i < per * 2; i++) B(i * 0.5, 0.45, i % 2 ? r + 12 : r, i % 2 ? 0.5 : 0.8);
            else if (st === 'walk') {
              const third = r + ch.iv[1], steps = [r, third, r + 7, r + 7 + (ch.iv[1] === 3 ? 1 : 2)];
              for (let i = 0; i < per; i++) B(i, 0.95, steps[i % 4], i ? 0.6 : 0.78);
            }
          }
        });
        // drums
        if (P.kit && !soft) {
          const style = P.kit.style, pat = beats === 3 ? KIT3[style] || KIT3.soft : KIT[style] || KIT.pop, n = beats === 3 ? 12 : 16;
          const lastBar = bi === nb - 1 && fi < form.length - 1 && beats === 4 && style !== 'soft';
          for (const k in pat) for (let i = 0; i < n; i++) {
            if (pat[k][i] !== 'x') continue;
            if (lastBar && i >= 8 && k !== 'h' && k !== 'a' && k !== 'r') continue;
            const acc = i % 4 === 0 ? 1 : 0.7;
            ev.push({ t: t0 + bi * beats + i * 0.25, d: 0.5, part: 'kit', m: DRUM[k], v: acc * (k === 'h' || k === 'a' ? 0.45 : 0.85) * (big ? 1.08 : 1) });
          }
          if (lastBar) for (const [k, i] of FILL) ev.push({ t: t0 + bi * beats + i * 0.25, d: 0.5, part: 'kit', m: DRUM[k], v: 0.6 + (i - 8) * 0.04 });
          if ((bi === 0 && (big || fi === 0 || style === 'chaos')) || (style === 'chaos' && bi % 2 === 0)) ev.push({ t: t0 + bi * beats, d: 2, part: 'kit', m: 49, v: 0.8 });
        }
        if (P.hit && bi === 0 && !soft) { const ch = parseChord(cb.split(',')[0], tr); if (ch) { const r = P.hit.set === 'timpani' ? 36 + ((ch.root - 36 % 12 + 12) % 12) : 60 + ch.root; ev.push({ t: t0, d: 3, part: 'hit', m: r, v: 0.8 }); if (P.hit.set !== 'timpani') ev.push({ t: t0, d: 3, part: 'hit', m: r + ch.iv[1], v: 0.6 }, { t: t0, d: 3, part: 'hit', m: r + 7, v: 0.6 }); } }
      });
      bar0 += nb;
    });
    // count-in on the side stick when the song starts with the tune
    const lenBeats = bar0 * beats;
    tune.sort((a, b) => a.t - b.t); ev.sort((a, b) => a.t - b.t);
    return { errs, spb, beats, lenBeats, tune, ev };
  }

  // lanes: follow the tune's shape (up = right, down = left), never the same lane twice in a row
  function lanes(tune, seed) {
    let lane = 1, prev = null, r = seed || 7;
    const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    return tune.map(n => {
      const p = n.ps[0];
      if (n.ps.length > 1) { const a = lane <= 1 ? 2 : 0; lane = a; prev = p; return [a, a + 1 + (n.ps.length > 2 && a === 0 ? 1 : 0)].concat(n.ps.length > 2 ? [a === 0 ? 3 : 1] : []).slice(0, n.ps.length); }
      let nl;
      if (prev == null) nl = 1;
      else {
        const d = p - prev, step = Math.abs(d) >= 5 ? 2 : 1;
        if (d > 0) nl = lane + step; else if (d < 0) nl = lane - step; else nl = lane + (rnd() < 0.5 ? 1 : -1);
        if (nl > 3) nl = lane - 1 - (rnd() < 0.4 ? 1 : 0); if (nl < 0) nl = lane + 1 + (rnd() < 0.4 ? 1 : 0);
        nl = Math.max(0, Math.min(3, nl)); if (nl === lane) nl = lane === 3 ? 2 : lane + 1;
      }
      lane = nl; prev = p; return [nl];
    });
  }
  return { build, lanes, parseChord };
})();
if (typeof module !== 'undefined') module.exports = Arrange;
