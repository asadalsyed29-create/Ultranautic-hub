/* ================= note editor helpers =================
   - hear before you place: holding a new note keeps it sounding; slide up/down to try other notes, let go to place it
   - good-note glow: rows that fit the chord playing at that moment (from the other tracks) and the song's key light up
   - drag to hear: sliding on the keys plays each note and lights its row across the grid
   - melody ideas: one button writes a short melody that fits the chords, on the track's own instrument */
const GLOW = { on: localStorage.getItem('nm-glow') !== '0', cache: null, key: '' };
const PC = m => ((m % 12) + 12) % 12;
// held preview notes (they keep sounding until let go)
function holdStart(tr, ms, v) {
  ensureAudio(); const pr = getPreset(tr.preset), dest = strip(AC, tr).input;
  const vs = ms.map(m => fire(tr, pr, m + (pr.e === 'drum' ? 0 : tr.oct * 12), v, AC.currentTime + 0.005, null, dest, true)).filter(Boolean);
  vs.t0 = AC.currentTime; return vs;
}
// a quick tap still sounds for 0.3 s, like before
function holdStop(vs, now) { if (!vs || !AC) return; const t = now ? AC.currentTime + 0.01 : Math.max(AC.currentTime + 0.01, (vs.t0 || 0) + 0.3); for (const v of vs) try { v.stop(t); } catch (e) { } }

/* ---------- harmony: the song's key and the chord at each beat ---------- */
const KK_MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], KK_MIN = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
function harmony(tr) {
  const k = (typeof Hist !== 'undefined' && Hist.cur ? Hist.cur.length + ':' + Hist.past.length : '') + '|' + (tr && tr.id) + '|' + song.key + song.scale;
  if (GLOW.cache && GLOW.key === k) return GLOW.cache;
  const others = [], all = [];
  for (const c of song.clips) {
    if (c.sid || !c.notes) continue; const t = trackOf(c); if (!t || t.kind !== 'inst') continue;
    for (const n of c.notes) { if (n.t >= c.len) continue; const x = { a: c.start + n.t, b: c.start + Math.min(n.t + n.d, c.len), m: n.m + (t.oct || 0) * 12 }; all.push(x); if (t !== tr) others.push(x); }
  }
  // key: the song setting if there is one, otherwise a guess from all the notes
  let key = null;
  if (song.scale && song.scale !== 'none') key = { root: song.key, pcs: SCALES[song.scale].s.map(s => (s + song.key) % 12) };
  else if (all.length >= 4) {
    const h = new Array(12).fill(0); for (const x of all) h[PC(x.m)] += Math.max(0.1, x.b - x.a);
    let best = -1e9;
    for (let r = 0; r < 12; r++) for (const [prof, sc] of [[KK_MAJ, SCALES.major.s], [KK_MIN, SCALES.minor.s]]) {
      let s = 0; for (let i = 0; i < 12; i++) s += h[(i + r) % 12] * prof[i];
      if (s > best) { best = s; key = { root: r, pcs: sc.map(x => (x + r) % 12), minor: prof === KK_MIN }; }
    }
  }
  const memo = new Map();
  const at = b => { // chord sounding in song beat b (from the other tracks), or null
    const bi = Math.floor(b); if (memo.has(bi)) return memo.get(bi);
    const w = new Array(12).fill(0); let low = 999, lowPc = -1;
    for (const x of others) { const o = Math.min(bi + 1, x.b) - Math.max(bi, x.a); if (o <= 0) continue; w[PC(x.m)] += o; if (x.m < low) { low = x.m; lowPc = PC(x.m); } }
    let res = null;
    if (w.some(v => v > 0)) {
      let best = 0;
      for (let r = 0; r < 12; r++) for (const iv of [[0, 4, 7], [0, 3, 7]]) {
        const pcs = iv.map(i => (i + r) % 12); let s = 0;
        for (let p = 0; p < 12; p++) s += pcs.includes(p) ? w[p] : -0.6 * w[p];
        if (lowPc === r) s += 0.5; if (key && key.pcs.includes(pcs[1])) s += 0.05;
        if (s > best) { best = s; res = { root: r, pcs }; }
      }
    }
    memo.set(bi, res); return res;
  };
  GLOW.cache = { at, key, has: others.length > 0 }; GLOW.key = k;
  return GLOW.cache;
}
// the glow under the notes, drawn per beat column
function drawGlow(g, c, tr, W, mTop, mBot, ny, nx, kh, gh) {
  if (!GLOW.on) return;
  const hm = harmony(tr); if (!hm.has && !hm.key) return;
  const b0 = Math.max(0, Math.floor(R.sx / R.rz)), b1 = Math.ceil((R.sx + W) / R.rz);
  for (let b = b0; b <= b1; b++) {
    const x0 = Math.max(KW, nx(b)), x1 = Math.min(W, nx(b + 1)); if (x1 <= x0) continue;
    const ch = hm.at(c.start + b);
    for (let m = mTop; m >= mBot - 1; m--) {
      const p = PC(m); let a = 0;
      if (ch && ch.pcs.includes(p)) a = p === ch.root ? 0.2 : 0.13;
      else if (hm.key && hm.key.pcs.includes(p) && !ch && (!song.scale || song.scale === 'none')) a = 0.055;
      if (!a) continue;
      g.fillStyle = `rgba(63,214,192,${a})`; g.fillRect(x0, ny(m), x1 - x0, kh - 1);
    }
  }
}
// the row being played (keys or a new note being slid), with its name by the finger
function drawRowHint(g, W, ny, kh) {
  if (R.down == null) return;
  const y = ny(R.down); g.fillStyle = 'rgba(63,214,192,0.18)'; g.fillRect(KW, y, W - KW, kh);
  if (R.hint) { const t = noteName(R.down); g.font = '600 13px system-ui,sans-serif'; const w = g.measureText(t).width + 14, x = Math.min(W - w - 4, Math.max(KW + 4, R.hint.x + 18)), yy = Math.max(RT + 2, y - 26);
    g.fillStyle = '#3fd6c0'; g.fillRect(x, yy, w, 22); g.fillStyle = '#04201b'; g.textBaseline = 'middle'; g.fillText(t, x + 7, yy + 11); }
}

/* ---------- melody ideas ---------- */
const RHY4 = [[[0, 1], [1, 1], [2, 1.5], [3.5, 0.5]], [[0, 0.5], [0.5, 0.5], [1, 1], [2, 0.5], [2.5, 0.5], [3, 1]], [[0, 1.5], [1.5, 0.5], [2, 2]], [[0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 2]],
  [[0, 1], [1, 0.5], [1.5, 1.5], [3, 1]], [[0.5, 0.5], [1, 1], [2, 1], [3, 0.5], [3.5, 0.5]], [[0, 0.75], [0.75, 0.75], [1.5, 0.5], [2, 1], [3, 1]]];
const ENDS4 = [[[0, 1], [1, 3]], [[0, 0.5], [0.5, 0.5], [1, 3]], [[0, 2], [2, 2]], [[0, 1], [1, 1], [2, 2]]];
function melodyIdea(c, tr) {
  const rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)], sig = song.sig, bars = Math.max(1, Math.min(8, Math.round(c.len / sig)));
  const hm = harmony(tr), key = hm.key || { root: song.key || 0, pcs: SCALES.major.s.map(s => (s + (song.key || 0)) % 12) };
  // chord per beat: from the other tracks, or a common progression in the key (I V vi IV, or i VI III VII)
  const deg = key.minor ? [0, 5, 2, 6] : [0, 4, 5, 3];
  const sc = SCALES.major.s; const minorSc = SCALES.minor.s;
  const triad = d => { const s = key.minor ? minorSc : sc; return [0, 2, 4].map(k => (s[(d + k) % 7] + key.root) % 12); };
  const chordAt = b => { const ch = hm.at(c.start + b); if (ch) return ch.pcs; return triad(deg[Math.floor(b / sig) % 4]); };
  const lo = 64, hi = 84; const scaleNotes = []; for (let m = lo; m <= hi; m++) if (key.pcs.includes(PC(m))) scaleNotes.push(m);
  const near = (prev, pcs, maxJump) => { let best = null, bd = 1e9; for (const m of scaleNotes) { if (!pcs.includes(PC(m))) continue; const d = Math.abs(m - prev) + (Math.abs(m - prev) > maxJump ? 20 : 0) + rnd() * 1.5; if (d < bd) { bd = d; best = m; } } return best == null ? prev : best; };
  const step = (prev, dir) => { const i = scaleNotes.indexOf(prev); const j = clamp((i < 0 ? scaleNotes.findIndex(m => m >= prev) : i) + dir, 0, scaleNotes.length - 1); return scaleNotes[j]; };
  // rhythm: a two-bar idea, repeated with small changes, ending on a long note
  const barRhy = () => sig === 4 ? pick(RHY4) : Array.from({ length: sig }, (_, i) => [i, 1]);
  const A = [barRhy(), barRhy()], rhythm = [];
  for (let b = 0; b < bars; b++) { let r = A[b % 2]; if (b === bars - 1 && sig === 4) r = pick(ENDS4); else if (b >= 2 && rnd() < 0.3) r = barRhy(); rhythm.push(r.map(([t, d]) => [b * sig + t, d])); }
  const notes = []; let prev = near(72, chordAt(0), 12), dir = rnd() < 0.5 ? 1 : -1;
  rhythm.flat().forEach(([t, d], i, arr) => {
    const strong = Math.abs(t % 1) < 1e-6 && (Math.abs(t % 2) < 1e-6 || d >= 1), last = i === arr.length - 1, pcs = chordAt(t);
    let m;
    if (last) m = near(prev, [pcs[0]], 7);
    else if (strong) m = near(prev, pcs, 5);
    else { if (rnd() < 0.25) dir = -dir; if (prev >= hi - 2) dir = -1; if (prev <= lo + 2) dir = 1; m = step(prev, dir * (rnd() < 0.8 ? 1 : 2)); }
    notes.push({ t, d: Math.min(d, c.len - t) * (strong || last ? 0.95 : 0.9), m, v: +(Math.abs(t % sig) < 1e-6 ? 0.88 : 0.72 + rnd() * 0.1).toFixed(2) });
    prev = m;
  });
  return notes.filter(n => n.t < c.len && n.d > 0);
}
async function addMelodyIdea(c, tr, draw, lenF) {
  if (c.len < song.sig) { c.len = song.sig * 2; if (lenF) lenF.set(c.len / song.sig); }
  const mine = R.idea && R.idea.clip === c.id ? R.idea.notes : null;
  const own = c.notes.filter(n => !(mine && mine.some(x => x.t === n.t && x.m === n.m && x.d === n.d)));
  if (own.length && !(await confirmBox('Put a melody idea in this clip in place of its notes? Undo brings your notes back.', 'Put the idea in'))) return;
  const notes = melodyIdea(c, tr);
  c.notes = notes.map(n => ({ ...n })); Sel.notes.clear();
  R.idea = { clip: c.id, notes: notes.map(n => ({ ...n })) };
  const ms = notes.map(n => n.m), mid = (Math.min(...ms) + Math.max(...ms)) / 2; R.sy = (127 - mid) * R.kh - 120; R.sx = 0;
  commit(); draw(); drawTimeline();
  // hear it right away
  if (T.playing) stop(false); T.pos = c.start; play();
  toast('Melody idea added. Tap Melody idea again for another one.');
}
