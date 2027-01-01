/* ================= Overdrive Guitar (easy) =================
   A recorded clean electric guitar (samples/egtr, tonejs-instruments, CC-BY 3.0) played through an amp on the track:
   gain (0-10) pushes the signal into a soft clipper like a tube amp, then a speaker cabinet shapes it.
   Palm mute uses the recorded muted electric guitar (samples/mutegtr). Power chords add the fifth and the octave to every note.
   Settings live on the track: tr.od = { gain, tone, power, pm: 'off' | 'short' | 'all' }. */
const OD_DEF = { gain: 6, tone: 6, power: true, pm: 'short' };
const odOf = tr => Object.assign({}, OD_DEF, tr && tr.od || {});
(function () {
  const f = FAMILIES.find(x => x.id === 'guitar');
  const pr = { id: 'guitar.25', name: 'Overdrive Guitar (easy)', fam: 'guitar', e: 'smp', p: { set: 'egtr', hp: 70 }, a: 0.002, rel: 0.12, vf: 0.25, gain: 0.9, od: true, tfx: { rev: 0.08 } };
  PRESETS[pr.id] = pr; f.items.unshift(pr); // first in the Guitar list so it is easy to find
  PRESETS['guitar.25m'] = { id: 'guitar.25m', name: pr.name, fam: 'guitar', e: 'smp', p: { set: 'mutegtr', hp: 70, lp: 3200, dec: 0.045 }, a: 0.002, rel: 0.03, vf: 0.3, gain: 1.25, od: true };
})();
// amp clipping curve: smooth and a little uneven (like a tube), harder as the gain goes up
const OD_CURVES = new Map();
function odCurve(k) {
  k = Math.round(k * 2) / 2; if (OD_CURVES.has(k)) return OD_CURVES.get(k);
  const n = 4096, c = new Float32Array(n), b = 0.18, n0 = Math.tanh(k * (1 + b)) - Math.tanh(k * b), z = Math.tanh(k * b);
  for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; const y = x >= 0 ? (Math.tanh(k * (x + b)) - z) / n0 : (Math.tanh(k * (x * 0.85 + b)) - z) / n0 * 1.05; c[i] = Math.max(-1, Math.min(1, y)); }
  OD_CURVES.set(k, c); return c;
}
// the amp block of a track strip: input -> amp -> the track effects. Built only for tracks that play the Overdrive Guitar,
// so other tracks cost nothing extra (phones crackle when every track carries an amp).
function odAmp(ctx, s) {
  const bq = (type, f, q, g) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q; if (g != null) b.gain.value = g; return b; };
  s.odIn = ctx.createGain(); s.odOut = ctx.createGain();
  s.odTight = bq('highpass', 110, 0.7); s.odMid = bq('peaking', 760, 0.9, 7); s.odPreLp = bq('lowpass', 6500, 0.6);
  s.odPre = ctx.createGain();
  s.odSh1 = ctx.createWaveShaper(); s.odSh1.oversample = '2x';
  s.odSh2 = ctx.createWaveShaper(); s.odSh2.curve = odCurve(1.6);
  // speaker cabinet: no deep lows, a dip in the boxy mids, a bump where the pick bites, nothing above the speaker
  s.odCab = [bq('highpass', 75, 0.8), bq('peaking', 420, 1.1, -4), bq('peaking', 2300, 1.2, 3), bq('lowpass', 5200, 0.9), bq('peaking', 120, 1, 2.5), bq('lowpass', 7000, 0.5)];
  s.odIn.connect(s.odTight).connect(s.odMid).connect(s.odPreLp).connect(s.odPre).connect(s.odSh1).connect(s.odSh2);
  let n = s.odSh2; for (const b of s.odCab) { n.connect(b); n = b; }
  n.connect(s.odOut);
}
function odUpdate(s, tr) {
  if (!s.odSum) return;
  const on = !!getPreset(tr.preset).od;
  if (on && !s.odIn) { odAmp(s.input.context, s); s.input.disconnect(s.odSum); s.input.connect(s.odIn); s.odOut.connect(s.odSum); }
  else if (!on && s.odIn) { s.input.disconnect(s.odIn); s.odOut.disconnect(); s.input.connect(s.odSum); s.odIn = null; }
  if (!on) return;
  const o = odOf(tr), g = clamp(o.gain, 0, 10), t = clamp(o.tone, 0, 10);
  s.odPre.gain.value = 1.2 + g * g * 0.55; // 0 = almost clean, 5 = crunchy, 10 = heavy
  s.odSh1.curve = odCurve(1 + g * 0.9);
  s.odMid.gain.value = 3 + g * 0.5;
  s.odCab[2].gain.value = -2 + t * 0.9; // presence
  s.odCab[3].frequency.value = 2600 + t * 420; // tone: dark to bright
  s.odOut.gain.value = 0.55 / (1 + g * 0.06);
}
// one played note -> the guitar notes that really sound (power chord, palm mute)
function odParts(tr, pr, m, v, dur, spb) {
  const o = odOf(tr);
  const mute = o.pm === 'all' || (o.pm === 'short' && dur != null && dur <= spb * 0.55);
  const p = mute ? PRESETS['guitar.25m'] : pr;
  const d = mute && dur != null ? Math.min(dur * 0.75, 0.3) : dur;
  const notes = o.power ? [[m, 0, 1], [m + 7, 0.007, 0.85], [m + 12, 0.014, 0.7]] : [[m, 0, 1]];
  return notes.map(([mm, off, vv]) => ({ pr: p, m: mm, v: v * vv, off, d }));
}
