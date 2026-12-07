/* ================= real recorded instruments =================
   Every acoustic and electric instrument plays recorded samples (music/samples/, see samples/CREDITS.txt).
   Only sounds that are synths by nature stay synthesized: Synth Lead, Synth Pad, Synth Keys & Plucks, Chiptune,
   the synth basses and synth brass, the Eight-bit kit and the made-up sound effects.
   A sampled sound: e 'smp', p.set = sample set, plus live tone shaping:
   lp / hp = low-pass / high-pass Hz, lo / hi = [Hz, dB] shelves, pk = [[Hz, dB, Q]], drv = drive, crush = bits,
   det = cents for a second, detuned copy (chorus), vib = [rate, cents], dec = seconds to fade a held note,
   tune = semitones (drum kits), soft = always the soft layer (felt piano). */
const SMP_URL = 'samples/';
// loudness of each sampled sound matched to the sound it replaced, so older songs keep their mix
const SMP_GAIN = {"piano.1":0.8,"piano.3":0.89,"piano.4":1.09,"piano.5":1.32,"piano.6":0.6,"piano.7":0.42,"piano.8":0.67,"piano.9":1.46,"piano.10":1.3,"piano.11":0.92,"piano.12":0.72,"piano.13":1.24,"piano.14":1.1,"piano.15":1.05,"piano.17":0.89,"piano.18":0.42,"piano.19":0.5,"piano.20":0.56,"piano.21":1.15,"piano.22":1.39,"piano.24":0.9,"ep.0":1.71,"ep.1":1.84,"ep.2":1.78,"ep.3":1.74,"ep.4":0.48,"ep.5":0.49,"ep.6":1.18,"ep.7":0.32,"ep.8":1.6,"ep.9":1.87,"ep.10":1.67,"ep.11":1.44,"ep.12":1.63,"ep.13":1.73,"ep.14":1.77,"ep.15":0.46,"ep.16":0.65,"ep.17":0.36,"ep.18":1.17,"ep.19":1.83,"ep.20":1.6,"ep.21":1.32,"ep.22":0.59,"ep.23":1.8,"ep.24":1.67,"organ.1":1.85,"organ.2":3.03,"organ.3":0.88,"organ.4":1.43,"organ.5":1.82,"organ.6":2.13,"organ.7":1.48,"organ.9":1.61,"organ.10":1.56,"organ.11":2.28,"organ.12":1.39,"organ.13":2.07,"organ.14":1.75,"organ.15":1.29,"organ.16":1.54,"organ.17":1.14,"organ.18":1.78,"organ.19":0.92,"organ.20":0.7,"organ.21":1.51,"organ.22":1.13,"organ.23":1.47,"organ.24":1.71,"guitar.0":0.56,"guitar.1":0.63,"guitar.2":0.51,"guitar.3":0.74,"guitar.4":0.61,"guitar.5":0.65,"guitar.6":1.2,"guitar.7":1.58,"guitar.8":0.9,"guitar.9":0.48,"guitar.10":0.25,"guitar.11":0.63,"guitar.12":0.74,"guitar.13":0.83,"guitar.14":0.25,"guitar.16":1.68,"guitar.17":1.48,"guitar.18":0.56,"guitar.19":0.93,"guitar.20":0.47,"guitar.21":1.19,"guitar.22":0.37,"guitar.23":0.58,"guitar.24":0.49,"bass.0":1.11,"bass.1":1.11,"bass.2":1.27,"bass.3":2.37,"bass.5":1.12,"bass.6":1.23,"bass.7":0.33,"bass.8":1.46,"strings.0":1.27,"strings.1":1.9,"strings.2":2.76,"strings.3":3.23,"strings.4":2.62,"strings.5":1.77,"strings.6":1.28,"strings.7":1.22,"strings.9":1.37,"strings.10":0.9,"strings.11":0.46,"strings.12":0.51,"strings.13":1.32,"strings.14":1.26,"strings.15":1.41,"strings.16":1.86,"strings.17":1.53,"strings.18":1.21,"strings.19":1.33,"strings.20":1.66,"strings.21":1.48,"strings.22":2.79,"strings.23":1.3,"strings.24":2.23,"brass.0":2.49,"brass.1":1.56,"brass.2":2.03,"brass.3":3.05,"brass.4":2.26,"brass.5":2.87,"brass.6":1.08,"brass.7":3.74,"brass.8":1.21,"brass.9":1.56,"brass.10":2.57,"brass.11":2.02,"brass.12":2.4,"brass.13":1.13,"brass.14":1.37,"brass.15":1.94,"brass.18":2.38,"brass.19":2.51,"brass.21":1.47,"brass.22":1.44,"brass.23":1.78,"brass.24":2.01,"winds.0":4,"winds.1":3.83,"winds.2":3.64,"winds.3":3.58,"winds.4":3.07,"winds.5":3.9,"winds.6":3.16,"winds.7":2.63,"winds.8":2.76,"winds.9":2.59,"winds.10":3.12,"winds.11":2.87,"winds.12":1.84,"winds.13":1.44,"winds.14":1.64,"winds.15":2.08,"winds.16":3.19,"winds.17":2.17,"winds.18":2.44,"winds.19":3.53,"winds.20":2.42,"winds.21":0.84,"winds.22":2.06,"winds.23":2.49,"winds.24":2.63,"choir.0":1.14,"choir.1":1.58,"choir.2":1.54,"choir.3":1.56,"choir.4":1.13,"choir.5":1.2,"choir.7":1.23,"choir.8":1.92,"choir.9":1.9,"choir.10":4,"choir.11":4,"choir.12":1.17,"choir.13":1.1,"choir.15":0.91,"choir.16":1.21,"choir.17":1.13,"choir.18":1.96,"choir.19":1.51,"choir.20":1.09,"choir.21":2.67,"choir.22":1.14,"choir.23":1.94,"choir.24":1.46,"bells.0":1.24,"bells.2":0.84,"bells.3":1.65,"bells.4":1.58,"bells.5":1.25,"bells.6":1.2,"bells.7":1.14,"bells.8":1.57,"bells.9":1.46,"bells.10":1.41,"bells.11":1.13,"bells.12":1.14,"bells.13":1.88,"bells.14":1.67,"bells.15":1.09,"bells.16":1.47,"bells.17":0.77,"bells.18":1.18,"bells.19":1.06,"bells.20":0.89,"bells.21":2.36,"bells.22":1.77,"bells.23":1.14,"bells.24":2.02,"mallets.0":1.06,"mallets.1":1.12,"mallets.2":1.26,"mallets.3":1.66,"mallets.4":1.77,"mallets.5":1.44,"mallets.6":1.88,"mallets.7":1.75,"mallets.8":1.9,"mallets.9":0.86,"mallets.11":0.36,"mallets.12":2.15,"mallets.13":1.08,"mallets.14":1.14,"mallets.15":2.03,"mallets.16":1.07,"mallets.17":1.14,"mallets.18":1.66,"mallets.19":0.89,"mallets.20":1.75,"mallets.21":1.56,"mallets.22":1.61,"mallets.23":1.08,"mallets.24":1.25,"plucked.0":0.79,"plucked.1":0.68,"plucked.2":0.44,"plucked.3":0.42,"plucked.4":0.33,"plucked.5":0.78,"plucked.6":0.47,"plucked.7":0.63,"plucked.8":0.91,"plucked.9":1.26,"plucked.10":0.53,"plucked.11":0.75,"plucked.12":0.49,"plucked.13":0.43,"plucked.15":0.76,"plucked.16":0.83,"plucked.17":0.47,"plucked.18":0.51,"plucked.19":0.39,"plucked.20":0.61,"plucked.21":0.83,"plucked.22":0.74,"plucked.23":1.36,"plucked.24":0.52,"reeds.1":1.68,"reeds.2":1.4,"reeds.3":1.48,"reeds.5":1.92,"reeds.6":2.01,"reeds.7":1.49,"reeds.8":1.59,"reeds.9":1.21,"reeds.10":1.13,"reeds.11":1.34,"reeds.12":1.06,"reeds.14":1.58,"reeds.15":1.28,"reeds.17":2.04,"reeds.18":1.82,"reeds.19":1.13,"reeds.20":1.41,"reeds.21":2,"reeds.22":1.41,"reeds.23":0.95,"reeds.24":2.04,"world.0":0.31,"world.1":1.68,"world.2":0.35,"world.4":1.07,"world.5":1.13,"world.6":0.5,"world.7":0.69,"world.8":0.52,"world.9":0.69,"world.10":1.9,"world.11":1.81,"world.12":2.31,"world.13":2.43,"world.14":3.8,"world.15":4,"world.16":1.93,"world.17":2.96,"world.18":0.89,"world.20":1.66,"world.21":1.09,"world.22":1.08,"world.23":3.71,"drums.0":1.65,"drums.1":0.92,"drums.2":1.41,"drums.4":1.35,"drums.5":1.38,"drums.6":1.17,"drums.7":0.7,"drums.8":0.55,"drums.9":1.12,"drums.10":0.87,"drums.11":0.78,"drums.12":0.67,"drums.13":0.25,"drums.14":1.36,"drums.15":1.26,"drums.16":0.47,"drums.18":2.19,"drums.21":1.16,"drums.22":1.1,"drums.23":1.34,"drums.24":1.25,"fx.6":0.47,"fx.23":0.27};
(function () {
  // [set, p, preset extras]; null keeps the sound as it is (synths)
  const X = (set, p, ex) => [set, p || {}, ex || {}];
  const SUS = { a: 0.012, rel: 0.3, vf: 0.55 }, DEC = { a: 0.002, rel: 0.25, vf: 0.6 }, ORG = { a: 0.006, rel: 0.08, vf: 0 };
  const MAP = {
    piano: [X('grand'), X('grand', { hi: [3000, 4], pk: [[2500, 2, 1]] }), X('grand', { hi: [4000, -5], lo: [200, 2] }), X('grand', { pk: [[2500, 2, 1]] }), X('grand', { hi: [5000, -2] }, { rel: 0.5 }),
      X('grand_mellow'), X('upright'), X('upright', { det: 8, hi: [5000, -6] }), X('honky'), X('grand', { soft: 1, lp: 2600 }),
      X('grand', { soft: 1, lp: 1800, lo: [200, 2] }), X('grand_bright'), X('grand_bright', { hi: [3000, 3], pk: [[2000, 3, 1]] }), X('grand_mellow', { hi: [4000, 1] }), X('grand'),
      X('grand', { lp: 2200 }), X('grand_bright', { hi: [6000, 5], lo: [200, -6] }), X('celesta', { hi: [3000, 3], dec: 0.6 }), X('upright', { lp: 3500, det: 12, vib: [0.6, 8] }), X('honky', { det: 15 }),
      X('upright', { hi: [4000, -3] }), X('grand', { dec: 0.35, lp: 3000 }), X('grand', { soft: 1, lo: [200, 2] }), X('grand'), X('grand', { hp: 300, lo: [250, -6] })],
    ep: [X('tine'), X('tine', { hi: [3000, 4] }), X('tine', { lp: 2500 }), X('tine'), X('tine', { drv: 0.35 }),
      X('tine', { pk: [[1200, 4, 1.2]], drv: 0.2 }), X('tine', { pk: [[1100, 3, 1.2]], lp: 2200 }), X('tine', { pk: [[1200, 4, 1.2]], drv: 0.5 }), X('fm_ep'), X('fm_ep', { hi: [4000, 4] }),
      X('fm_ep', { hp: 300, hi: [5000, 3] }), X('tine', { lp: 3000, hp: 120, vib: [0.6, 10] }), X('tine_det', { lp: 4000 }), X('tine_det', { vib: [0.4, 6] }), X('tine', { hi: [3000, 5] }),
      X('clav'), X('clav', { dec: 0.15 }), X('egrand'), X('celesta', { lp: 5000 }), X('tine', { lp: 1800, lo: [200, 2] }),
      X('fm_ep', { pk: [[3000, 4, 1]] }), X('tine', { lp: 2600, hp: 150 }), X('tine', { hi: [3000, 3], drv: 0.2 }), X('tine_det', { lp: 5000 }), X('tine_det')],
    organ: [X('drawbar', {}, ORG), X('percorgan', {}, ORG), X('rockorgan', {}, Object.assign({ trem: [6.5, 0.25] }, ORG)), X('rockorgan', { drv: 0.3 }, ORG), X('drawbar', { lp: 3000 }, Object.assign({ trem: [0.9, 0.2] }, ORG)),
      X('drawbar', { lp: 2000 }, ORG), X('percorgan', { hp: 600 }, ORG), X('detorgan', {}, Object.assign({ trem: [5, 0.2] }, ORG)), X('rockorgan', { drv: 0.2 }, ORG), X('drawbar', { vib: [6.8, 8] }, Object.assign({ trem: [6.8, 0.35] }, ORG)),
      X('drawbar', { vib: [0.8, 6] }, Object.assign({ trem: [0.8, 0.3] }, ORG)), X('percorgan', {}, ORG), X('church', {}, ORG), X('church2', { lp: 2500 }, ORG), X('church2', {}, ORG),
      X('church', { hi: [3000, 3] }, ORG), X('church2', { hp: 200, hi: [3000, 2] }, ORG), X('detorgan', { vib: [6, 15] }, ORG), X('percorgan', { hp: 300, hi: [3000, 4] }, ORG), X('percorgan', { hp: 400, hi: [3000, 6] }, ORG),
      X('reedorgan', {}, ORG), X('church2', { lp: 1500 }, ORG), X('church', { hi: [4000, 5] }, ORG), X('drawbar', { lp: 1500 }, ORG), X('percorgan', {}, ORG)],
    guitar: [X('steel'), X('nylon'), X('steel', { hi: [3000, 4] }), X('steel', { lp: 4000 }), X('gtr12'),
      X('jazzgtr'), X('cleangtr'), X('cleangtr', { hi: [3000, 4] }), X('jazzgtr', { lp: 3000 }), X('mutegtr'),
      X('mutegtr', { drv: 0.6, lp: 4000 }), X('odgtr', { lp: 4500 }, SUS), X('odgtr', {}, SUS), X('distgtr', {}, SUS), X('distgtr', { drv: 0.5, lp: 5000 }, SUS),
      X('funkgtr'), X('cleangtr', { det: 9 }), X('cleangtr', { hi: [3000, 4] }), X('nylon', { hi: [3000, 2] }), X('harmonics'),
      X('nylon', { lp: 3000, vib: [0.6, 10] }), X('cleangtr', {}, { a: 0.4 }), X('hawaiian', { pk: [[1000, 4, 1]] }), X('steel', { lp: 5000 }), X('steel', { hp: 150, lo: [200, -3] })],
    bass: [X('fingerbass'), X('pickbass'), X('slapbass'), X('fretless'), X('acbass'), X('acbass', { dec: 0.6 }), X('fingerbass', { dec: 0.3, lp: 1500 }), X('pickbass', { drv: 0.2 }), X('popbass')],
    strings: [X('strfast', {}, SUS), X('strfast', { lp: 6000 }, SUS), X('violin', {}, SUS), X('viola', {}, SUS), X('cello', {}, SUS),
      X('cbslow', {}, SUS), X('strslow', { lp: 4000 }, SUS), X('strfast', { hi: [3000, 3] }, SUS), X('strslow', {}, Object.assign({}, SUS, { rel: 0.8 })), X('strfast', {}, Object.assign({}, SUS, { rel: 0.2 })),
      X('strtrem', {}, SUS), X('pizz'), X('cellopizz'), X('strfast', { pk: [[2000, 2, 1]] }, Object.assign({}, SUS, { rel: 0.15 })), X('strslow', { lp: 3000 }, SUS),
      X('strfast', { hp: 500, hi: [4000, 5] }, SUS), X('strfast', {}, SUS), X('strslow', {}, Object.assign({}, SUS, { rel: 0.9 })), X('vcslow', {}, SUS), X('vlnslow', {}, SUS),
      X('vlaslow', {}, SUS), X('vcslow', {}, SUS), X('fiddle', {}, SUS), X('strslow', { lp: 2000 }, Object.assign({}, SUS, { a: 0.5 })), X('violin', { det: 6 }, SUS)],
    brass: [X('trumpet', {}, SUS), X('mutetpt', {}, SUS), X('trombone', {}, SUS), X('horns', {}, SUS), X('tuba', {}, SUS),
      X('trumpet', { lp: 2500 }, SUS), X('brass', {}, SUS), X('brass', { dec: 0.3 }, Object.assign({}, SUS, { rel: 0.1 })), X('brass2', { lp: 2500 }, SUS), X('horns', {}, SUS),
      X('trumpet', { lp: 4000 }, SUS), X('trombone', { lp: 2000, lo: [200, 2] }, SUS), X('trombone', { lo: [150, 3] }, SUS), X('brass2', { hi: [3000, 3] }, SUS), X('brass', { hi: [3000, 2] }, SUS),
      X('trumpet', { vib: [6, 15], hi: [3000, 2] }, SUS), null, null, X('trumpet', { hp: 300 }, SUS), X('horns', { hi: [3000, 2] }, SUS),
      X('trombone', { lp: 1200, pk: [[900, 4, 1.5]] }, SUS), X('horns', { lp: 1800 }, SUS), X('brass2', { lo: [200, 2] }, SUS), X('horns', { lo: [200, 3] }, SUS), X('trumpet', { hi: [3000, 4] }, SUS)],
    winds: [X('flute', {}, SUS), X('flute', { lp: 3000 }, SUS), X('piccolo', {}, SUS), X('flute', { pk: [[6000, 4, 1]] }, SUS), X('flute', { det: 8 }, SUS),
      X('recorder', {}, SUS), X('ocarina', {}, SUS), X('whistle', {}, SUS), X('panflute', {}, SUS), X('clarinet', {}, SUS),
      X('clarinet', { lp: 2500 }, SUS), X('clarinet', { det: 7 }, SUS), X('oboe', {}, SUS), X('ehorn', {}, SUS), X('bassoon', {}, SUS),
      X('bassoon', { lp: 1500 }, SUS), X('sopsax', {}, SUS), X('altosax', {}, SUS), X('tenorsax', {}, SUS), X('barisax', {}, SUS),
      X('altosax', { lp: 3500 }, SUS), X('tenorsax', { drv: 0.3 }, SUS), X('clarinet', { det: 8, lp: 4000 }, SUS), X('whistle', { lp: 4000 }, SUS), X('shakuhachi', { lp: 4000 }, SUS)],
    choir: [X('choir', {}, SUS), X('oohs', {}, SUS), X('oohs', { lp: 1200 }, SUS), X('choir', { pk: [[2500, 5, 1.2]] }, SUS), X('oohs', { pk: [[600, 3, 1]] }, SUS),
      X('choir', { hi: [3000, 3] }, SUS), X('choir', { hp: 250 }, SUS), X('oohs', { lo: [200, 2] }, SUS), X('oohs', { hp: 300, vib: [5.5, 10] }, SUS), X('choir', { lp: 3000 }, SUS),
      X('choir', { hp: 2500 }, SUS), X('oohs', { hp: 800 }, SUS), X('choir', { lp: 5000 }, SUS), X('choir', { det: 8 }, SUS), X('oohs', { lo: [200, 3], lp: 2500 }, SUS),
      X('oohs', { hi: [3000, 4] }, SUS), X('choir', { lp: 1800 }, SUS), X('choir', { hi: [3000, 4] }, SUS), X('oohs', {}, Object.assign({}, SUS, { a: 0.4 })), X('oohs', { lp: 900 }, SUS),
      X('choir', { pk: [[1500, 2, 1]] }, SUS), X('oohs', { hp: 400, hi: [3000, 3] }, SUS), X('choir', { lp: 2200 }, SUS), X('oohs', { pk: [[2000, 3, 1]] }, SUS), X('choir', { pk: [[1800, 4, 1.2]] }, SUS)],
    bells: [X('tubular'), X('churchbell'), X('churchbell', { hi: [3000, 3] }), X('tubular', { hp: 400 }), X('tubular', { lp: 3000, hp: 300 }),
      X('glock'), X('musicbox'), X('celesta'), X('glock', { hi: [4000, 3] }), X('tubular', { lp: 1500 }, { a: 0.08 }),
      X('churchbell', { lp: 2500 }), X('tinkerbell', { lp: 4000 }), X('vibes', { hp: 300 }), X('tinkerbell'), X('glock', { hp: 600 }),
      X('celesta', { hi: [4000, 4] }), X('tinkerbell', { hi: [4000, 3] }), X('musicbox'), X('tinkerbell', { lp: 5000 }), X('churchbell', { lo: [200, 3], lp: 3000 }),
      X('churchbell', { hp: 300 }), X('fm_ep', { pk: [[3000, 5, 1]] }), X('tubular', {}, { a: 0.3 }), X('glock', { hp: 1200 }), X('tubular', { det: 7 })],
    mallets: [X('marimba'), X('marimba', { lp: 2500 }), X('marimba', { lo: [200, 3] }), X('xylo'), X('vibes', {}, { trem: [5.2, 0.4] }),
      X('vibes'), X('vibes', { lp: 2500 }, { trem: [3.5, 0.3] }), X('kalimba'), X('kalimba', { det: 6 }), X('steeldrum'),
      X('steeldrum', { lo: [200, 3] }), X('marimba', { pk: [[1500, 3, 1]], drv: 0.15 }), X('woodblock', { lp: 1500 }), X('steeldrum', { lp: 2000 }), X('steeldrum', { lp: 1500 }),
      X('woodblock', { lp: 2000 }), X('marimba', { hi: [4000, 5] }), X('marimba', { lp: 1800 }), X('xylo'), X('marimba', { hp: 300, hi: [3000, 2] }),
      X('kalimba'), X('kalimba', { hi: [3000, 4] }), X('woodblock'), X('vibes', { hi: [3000, 3] }), X('marimba', { lo: [200, 3], lp: 3000 })],
    plucked: [X('harp'), X('harp', { hi: [3000, 2] }), X('harpsichord'), X('harpsichord', { lp: 2000 }), X('mandolin'),
      X('banjo'), X('uke'), X('nylon', { lp: 3000, hp: 150 }), X('dulcimer'), X('dulcimer'),
      X('harp', { det: 8 }), X('mandolin', { lo: [200, 2] }), X('harpsichord', { lp: 3000 }), X('harp', { lp: 3500 }), X('dulcimer', { lo: [200, 2] }),
      X('harp', { lp: 2000 }), X('dulcimer', { hp: 300 }), X('harpsi2'), X('uke', { lo: [200, 2] }), X('mandolin', { hp: 300 }),
      X('uke', { hi: [3000, 3], det: 6 }), X('nylon', { lp: 3500 }), X('harp', { hi: [3000, 4] }), X('harp', { hp: 500, hi: [3000, 3] }), X('pizz')],
    reeds: [X('accordion_it', {}, SUS), X('accordion', {}, SUS), X('bandoneon', {}, SUS), X('harmonica', {}, SUS), X('harmonica', { drv: 0.2 }, SUS),
      X('harmonica', { lp: 4000 }, SUS), X('harmonica', { lp: 3000 }, SUS), X('reedorgan', {}, SUS), X('reedorgan', {}, SUS), X('accordion', { hp: 300 }, SUS),
      X('accordion_it', {}, SUS), X('bandoneon', {}, SUS), X('accordion_it', {}, SUS), X('accordion', { hi: [3000, 3] }, SUS), X('reedorgan', { lp: 3000 }, SUS),
      X('accordion', { lo: [200, 3] }, SUS), X('accordion', { hp: 600 }, SUS), X('harmonica', { lp: 2000 }, SUS), X('harmonica', {}, SUS), X('reedorgan', { hp: 400, hi: [3000, 2] }, SUS),
      X('reedorgan', {}, Object.assign({}, SUS, { a: 0.3 })), X('accordion_it', {}, SUS), X('bandoneon', { lp: 2000 }, SUS), X('accordion', { hi: [3000, 4] }, SUS), X('harmonica', {}, SUS)],
    world: [X('sitar'), X('fiddle', { lp: 3000, vib: [5.5, 12] }, SUS), X('sitar', { lp: 2500 }), X('koto'), X('koto', { hi: [3000, 2] }),
      X('shamisen', { lp: 4000 }), X('shamisen'), X('nylon', { lp: 2500, lo: [200, 2] }), X('sitar', { hp: 300 }), X('harp', { hi: [3000, 2] }),
      X('slowviolin', { vib: [6, 18] }, SUS), X('ehorn', { lp: 2200 }, SUS), X('shakuhachi', { lp: 3000 }, SUS), X('shakuhachi', {}, SUS), X('flute', { hi: [3000, 4] }, SUS),
      X('bagpipe', {}, SUS), X('shenai', { lp: 3500 }, SUS), X('clarinet', { lp: 3000 }, SUS), X('hawaiian'), X('melotom', { hp: 200, hi: [3000, 3], dec: 0.4 }),
      X('melotom'), X('dulcimer', { hi: [3000, 2] }), X('bassoon', { lp: 900, pk: [[400, 6, 1.5]], vib: [0.3, 5] }, SUS), X('flute', { lp: 4000 }, SUS), X('koto', { lp: 3500 })],
    drums: [X('kit_standard'), X('kit_power'), X('kit_jazz'), X('kit_standard1'), X('kit_standard2'),
      X('kit_room'), X('kit_tr808'), X('kit_electronic'), X('kit_electronic', { tune: 2, hp: 100 }), X('kit_tr808'),
      X('kit_room1', { lp: 5000, crush: 8 }), X('kit_room2', { lp: 8000, drv: 0.2 }), X('kit_electronic'), X('kit_electronic', { drv: 0.3 }), X('kit_tr808', { tune: 1 }),
      X('kit_standard3'), X('kit_room2', { lp: 6000, hp: 80 }), X('kit_power1'), X('kit_brush'), null,
      X('kit_power', { drv: 0.6 }), X('kit_standard4', { tune: 1 }), X('kit_standard5'), X('kit_jazz1', { lp: 8000 }), X('kit_orchestra')],
    fx: { 6: X('seashore', {}, { a: 0.8, rel: 1.5, vf: 0 }), 23: X('birds', {}, { vf: 0 }) }
  };
  for (const f of FAMILIES) {
    const m = MAP[f.id]; if (!m) continue;
    f.items.forEach((pr, i) => {
      const x = m[i]; if (!x) return;
      const [set, p, ex] = x, drum = pr.e === 'drum', tfx = pr.tfx;
      for (const k of Object.keys(pr)) if (!['id', 'name', 'fam'].includes(k)) delete pr[k];
      Object.assign(pr, drum ? { rel: 0.05, vf: 0.3, a: 0.001 } : (SMPSETS[set] && SMPSETS[set].s ? SUS : DEC), ex, { e: drum ? 'drum' : 'smp', p: Object.assign({ set }, p), gain: ex.gain || SMP_GAIN[pr.id] || 1 });
      if (tfx) pr.tfx = tfx;
    });
  }
})();
