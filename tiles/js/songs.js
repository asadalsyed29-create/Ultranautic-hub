// Extraterrestrial Tiles: our own songs. Every note here was written for this game.
// ch = one chord per bar (two chords in a bar: "Bb,C"); m = the tune you tap, bars split by |
// notes: C4 = middle C, octave sticks until changed; length w=4 h=2 q=1 e=1/2 s=1/4 beats, a dot adds half; R = rest; C5+E5 = two tiles at once
// form: sections in order; ":soft" = quiet (no drums), ":big" = everything plus a cymbal
const SONGS = [
{
  id: 'nautara-sun', title: "Under Nautara's Sun", group: 'Nautara', scene: 'sun', bpm: 92,
  lead: { set: 'grand' },
  parts: { comp: { set: 'harp', style: 'arp' }, pad: { set: 'strslow' }, bass: { set: 'acbass', style: 'half' }, kit: { set: 'kit_brush', style: 'brush' } },
  sec: {
    I: { ch: 'C G/B' },
    A: { ch: 'C G/B Am F C G F G', m: 'E5q G5q E5e D5e C5q | D5q. C5e B4q G4q | C5q E5q A5q G5e E5e | F5h. Rq | E5q G5q C6q B5e A5e | G5q. D5e D5h | C5q D5e E5e F5q A5q | G5h. Rq' },
    B: { ch: 'F G Em Am F G C C', m: 'A5q A5e G5e F5q C6q | B5q. A5e G5h | G5q G5e E5e B4q E5q | E5q A5h. | A5q C6q A5e G5e F5q | G5q D6q B5q G5q | E6h. D6e C6e | C6w' },
    C: { ch: 'Am F Dm G', m: 'A5e B5e C6q B5e A5e E5q | F5e G5e A5q G5e F5e C5q | D5e E5e F5q A5q D6q | B5h G5h' },
    O: { ch: 'C', m: 'C5+E5w' }
  },
  form: 'I:soft A:soft B A B C:soft B:big O:soft'
},
{
  id: 'berekor', title: 'Berekor Mainland', group: 'Nautara', scene: 'meadow', bpm: 112,
  lead: { set: 'mandolin' },
  parts: { comp: { set: 'steel', style: 'strum' }, bass: { set: 'acbass', style: 'rootfifth' }, kit: { set: 'kit_room', style: 'folk' } },
  sec: {
    I: { ch: 'G D' },
    A: { ch: 'G C G D G C D G', m: 'D5e B4e D5e G5e A5q G5q | E5e G5e E5e C5e E5h | D5e B4e D5e G5e B5q A5e G5e | F#5q A5h. | B5e A5e G5e B5e D6q B5q | C6e B5e A5e G5e E5q G5q | F#5e G5e A5e F#5e D5q A4q | G4h. Rq' },
    B: { ch: 'Em C G D Em C D D', m: 'G5q B5q E6q. D6e | C6q B5e A5e G5h | B5q D6e B5e G5q B5q | A5h. Rq | E5e F#5e G5e B5e E6q D6q | C6q E6q D6e C6e B5q | A5e B5e C6e A5e F#5q D6q | D6h Rh' },
    O: { ch: 'G', m: 'G5+B5w' }
  },
  form: 'I:soft A B A B:big A O:soft'
},
{
  id: 'lorinix', title: 'Lorinix, Above the Clouds', group: 'Nautara', scene: 'isles', bpm: 84,
  lead: { set: 'flute' },
  parts: { comp: { set: 'harp', style: 'arp' }, pad: { set: 'strslow' }, bass: { set: 'contrabass', style: 'whole' }, kit: { set: 'kit_orchestra', style: 'soft' } },
  sec: {
    I: { ch: 'D G' },
    A: { ch: 'D A/C# Bm G D A G A', m: 'F#5q. E5e D5q A5q | E5h. C#5q | D5q F#5q B5q. A5e | B5e A5e G5h. | F#5q. G5e A5q D6q | C#6q. B5e A5h | B5q A5e G5e F#5q E5q | E5h. Rq' },
    B: { ch: 'G A F#m Bm G A D D', m: 'B5q D6q G6q. F#6e | E6h C#6q A5q | A5q C#6q F#6q. E6e | D6h B5q A5q | G5q B5q D6q G6q | F#6q E6q C#6q A5q | D6w | Rw' },
    O: { ch: 'D', m: 'D6w' }
  },
  form: 'I:soft A:soft B A B:big O:soft'
},
{
  id: 'nights', title: 'Nautara Nights', group: 'Nautara', scene: 'night', bpm: 84,
  lead: { set: 'tine' },
  parts: { comp: { set: 'jazzgtr', style: 'comp' }, pad: { set: 'vcslow', vol: 0.5 }, bass: { set: 'acbass', style: 'walk' }, kit: { set: 'kit_brush', style: 'brush' } },
  sec: {
    I: { ch: 'Dm7 Gm7' },
    A: { ch: 'Dm7 Gm7 C7 Fmaj7 Bbmaj7 Em7b5 A7 Dm7', m: 'A5e F5e D5e C5e D5q. F5e | G5q F5e D5e Bb4q D5q | E5e G5e Bb5e A5e G5q E5q | A5h. Rq | D6q. C6e Bb5e A5e F5q | G5q. E5e Bb5q G5q | C#6e A5e E5e G5e F5q E5q | D5h. Rq' },
    B: { ch: 'Gm7 C7 Am7 Dm7 Gm7 A7 Dm7 Dm7', m: 'Bb5q D6q F6q. E6e | E6q C6q Bb5q G5q | C6q. A5e E5q G5q | F5h D5h | Bb5e A5e G5e F5e D5q G5q | A5q C#6q E6q G6q | F6h D6q A5q | D6w' },
    O: { ch: 'Dm7', m: 'D5+F5w' }
  },
  form: 'I:soft A:soft B A B:big O:soft'
},
{
  id: 'dunes', title: 'Golden Dunes', group: 'Nautara', scene: 'dunes', bpm: 100,
  lead: { set: 'oboe' },
  parts: { comp: { set: 'pizz', style: 'pulse' }, pad: { set: 'strslow', vol: 0.6 }, bass: { set: 'contrabass', style: 'half' }, kit: { set: 'kit_room', style: 'toms' } },
  sec: {
    I: { ch: 'D Eb' },
    A: { ch: 'D Eb D Cm D Eb Cm D', m: 'A5e Bb5e A5e F#5e D5q A5q | G5q Bb5e G5e Eb5h | F#5e G5e A5e Bb5e A5q F#5q | G5q Eb5q C5h | D6q. C6e Bb5e A5e F#5q | G5q Bb5q Eb6h | C6e Bb5e G5e Eb5e G5q C6q | F#5q A5h.' },
    B: { ch: 'Gm D Gm D Cm D Eb D', m: 'Bb5q D6q G6q. F#6e | F#6q D6q A5h | G5e A5e Bb5e C6e D6q G5q | F#5h D5h | Eb6q. D6e C6q G5q | A5e Bb5e A5e F#5e D5q F#5q | G5q Bb5q Eb6q G6q | F#6w' },
    O: { ch: 'D', m: 'D5+A5w' }
  },
  form: 'I:soft A B A:soft B:big O:soft'
},
{
  id: 'skies', title: 'Rising Skies', group: 'Storm Band', scene: 'cumulus', bpm: 120,
  lead: { set: 'grand_bright' },
  parts: { comp: { set: 'strfast', style: 'pulse' }, pad: { set: 'horns', vol: 0.5 }, bass: { set: 'fingerbass', style: 'oct8' }, kit: { set: 'kit_standard', style: 'pop' } },
  sec: {
    I: { ch: 'F C' },
    A: { ch: 'F C Dm Bb F C Bb C', m: 'C5e F5e A5e F5e C6q A5q | G5e E5e C5e E5e G5h | A5e F5e D5e F5e A5q D6q | Bb5q. A5e G5h | A5e C6e F6e C6e A5q F5q | G5q. E5e C5q E5q | D5e F5e Bb5e D6e C6q Bb5q | C6h. Rq' },
    B: { ch: 'Bb C Am Dm Bb C F F', m: 'D6q D6e C6e Bb5q F6q | E6q. D6e C6h | C6q C6e A5e E5q C6q | A5q D6h. | Bb5e C6e D6e F6e E6q D6q | C6q E6q G6q E6q | F6h. C6q | F6w' },
    C: { ch: 'Dm Bb F C Dm Bb C C', m: 'F5e G5e A5e D6e C6q A5q | D5e F5e Bb5e D6e Bb5h | A5e G5e F5e G5e A5q C6q | G5h E5h | D6e C6e A5e C6e D6q F6q | F6q. D6e Bb5h | C6e D6e E6e F6e G6q E6q | C6h Rh' },
    O: { ch: 'F', m: 'F5+A5+C6w' }
  },
  form: 'I:soft A B A B C:soft B:big O:soft'
},
{
  id: 'rotating', title: 'Rotating Sky', group: 'Storm Band', scene: 'supercell', bpm: 140,
  lead: { set: 'distgtr', oct: -12 },
  parts: { comp: { set: 'odgtr', style: 'power' }, bass: { set: 'pickbass', style: 'root8' }, kit: { set: 'kit_power', style: 'rock' } },
  sec: {
    R: { ch: 'Em C D Em', m: 'E5e E5e G5e E5e A5e E5e B5e A5e | G5e G5e E5e G5e C6e B5e G5e E5e | F#5e F#5e A5e F#5e D6e C6e A5e F#5e | E5q G5e A5e B5h' },
    A: { ch: 'Em Em C D Em Em C B', m: 'B5q. A5e G5q E5q | G5e A5e B5q E5h | E6q. D6e C6q B5q | A5q F#5q D5h | B5q. A5e G5q B5q | E6e D6e B5q G5h | C6q E6q G6q E6q | D#6h B5h' },
    B: { ch: 'C D Em Em C D B B', m: 'G6q. F#6e E6q C6q | D6q. E6e F#6h | G6q F#6q E6q B5q | E6w | C6e D6e E6e G6e E6q C6q | D6e E6e F#6e A6e F#6q D6q | D#6q F#6q B6q A6q | B6h F#6h' },
    O: { ch: 'Em', m: 'E5+B5w' }
  },
  form: 'R R A B:big R A B:big R O'
},
{
  id: 'anthem', title: 'Storm Band Anthem', group: 'Storm Band', scene: 'fizz', bpm: 128,
  lead: { set: 'pizz' },
  parts: { comp: { set: 'celesta', style: 'arp' }, pad: { set: 'clarinet', vol: 0.45 }, bass: { set: 'bassoon', style: 'rootfifth' }, kit: { set: 'kit_standard', style: 'pop' } },
  sec: {
    I: { ch: 'Bb F' },
    A: { ch: 'Bb F Gm Eb Bb F Eb F', m: 'F5e D5e F5e Bb5e D6q Bb5q | C6e A5e F5e A5e C6q F5q | G5e Bb5e D6e Bb5e G5q D5q | Eb5e G5e Bb5e G5e Eb6h | D6e C6e Bb5e C6e D6q F6q | Eb6e D6e C6e A5e F5q A5q | G5e F5e Eb5e G5e Bb5q Eb6q | C6h F5h' },
    B: { ch: 'Eb F Dm Gm Eb F Bb Bb', m: 'G5q G5e Bb5e Eb6q G6q | F6q. Eb6e C6h | D6e F6e A6e F6e D6q A5q | Bb5e D6e G6e D6e Bb5q G5q | Eb6e F6e G6e Eb6e Bb5q G5q | A5e Bb5e C6e F6e Eb6q C6q | D6q F6q Bb6q F6q | Bb6h Rh' },
    O: { ch: 'Bb', m: 'Bb5+D6w' }
  },
  form: 'I:soft A B A B:big A B:big O:soft'
},
{
  id: 'lullaby', title: 'Night Rain Lullaby', group: 'Storm Band', scene: 'lunar', bpm: 76, beats: 3,
  lead: { set: 'musicbox' },
  parts: { comp: { set: 'harp', style: 'arp' }, pad: { set: 'strslow' }, bass: { set: 'cello', style: 'whole', vol: 0.6 } },
  sec: {
    I: { ch: 'Am Am' },
    A: { ch: 'Am F C G Am F E E', m: 'E5q A5q B5q | C6h A5q | G5q E5q C5q | D5h. | E5q A5q C6q | C6q A5q F5q | G#5h B5q | E5h.' },
    B: { ch: 'F G Em Am F G C C', m: 'A5q C6q F6q | D6h B5q | E6q B5q G5q | A5h. | F5q A5q C6q | D6q G6q F6q | E6h. | C6q G5q E5q' },
    O: { ch: 'Am', m: 'A5+C6h.' }
  },
  form: 'I:soft A B A B A O'
},
{
  id: 'hail', title: 'Hailstones', group: 'Storm Band', scene: 'hail', bpm: 132,
  lead: { set: 'marimba' },
  parts: { comp: { set: 'vibes', style: 'pulse' }, pad: { set: 'strslow', vol: 0.5 }, bass: { set: 'fingerbass', style: 'oct8' }, kit: { set: 'kit_standard', style: 'pop' } },
  sec: {
    I: { ch: 'Em C' },
    A: { ch: 'Em C G D Em C Am B7', m: 'B5e G5e E5e G5e B5e E6e D6e B5e | C6e G5e E5e G5e C6e E6e D6e C6e | B5e G5e D5e G5e B5e D6e G6e D6e | F#6q D6q A5q F#5q | E6e B5e G5e B5e E6e G6e F#6e E6e | E6e C6e G5e C6e E6q G6q | A6q. G6e E6q C6q | D#6q F#6q B6h' },
    B: { ch: 'C D Bm Em C D G G', m: 'E6q. D6e C6q G5q | A5q. B5e C6e B5e A5e F#5e | D6q F#6q B6q A6q | G6q. F#6e E6h | C6e E6e G6e E6e C6q E6q | D6e F#6e A6e F#6e D6q A6q | B6h. A6q | G6w' },
    O: { ch: 'Em', m: 'E6+G6w' }
  },
  form: 'I:soft A B A B:big A B:big O:soft'
},
{
  id: 'thunder', title: 'Thunder Rolls In', group: 'Storm Band', scene: 'thunder', bpm: 112,
  lead: { set: 'trumpet', oct: -12 },
  parts: { comp: { set: 'brass', style: 'march' }, pad: { set: 'horns', vol: 0.55 }, bass: { set: 'tuba', style: 'rootfifth' }, kit: { set: 'kit_orchestra', style: 'march' } },
  sec: {
    I: { ch: 'Bb F' },
    A: { ch: 'Bb F Bb F Eb Bb C7 F', m: 'F5q. F5e Bb5q D6q | C6q. A5e F5h | D6q. D6e F6q D6q | C6h. Rq | Eb6q. D6e C6q Bb5q | D6q. C6e Bb5q F5q | E5q G5q Bb5q C6q | A5h F5h' },
    B: { ch: 'Eb Bb Eb F Gm Eb F Bb', m: 'G5q Bb5q Eb6q. G6e | F6h D6h | Eb6q. F6e G6q Eb6q | F6h. Rq | D6q G6q Bb6q. A6e | G6q. F6e Eb6h | F6q. Eb6e D6q C6q | Bb5h. Rq' },
    O: { ch: 'Bb', m: 'Bb5+D6w' }
  },
  form: 'I:soft A B A B:big A B:big O'
},
{
  id: 'anvil', title: 'Anvil Cloud', group: 'Storm Band', scene: 'forge', bpm: 96,
  lead: { set: 'cello' },
  parts: { comp: { set: 'strtrem', style: 'pad' }, pad: { set: 'horns', vol: 0.5 }, bass: { set: 'contrabass', style: 'root8' }, kit: { set: 'kit_room', style: 'toms' }, hit: { set: 'timpani' } },
  sec: {
    I: { ch: 'Cm Cm' },
    A: { ch: 'Cm Ab Eb Bb Cm Ab Fm G', m: 'C4q. D4e Eb4q G4q | Ab4h C5q Eb5q | Bb4q. G4e Eb4h | F4q. G4e D4h | C5q. D5e Eb5q G5q | Ab5h G5q F5q | F5q. Eb5e C5q Ab4q | B4h G4h' },
    B: { ch: 'Ab Bb Eb Cm Ab Bb G G', m: 'Eb4q Ab4q C5q. Bb4e | Bb4h F4h | G4q Bb4q Eb5q. D5e | C5h G4h | Ab4q C5q Eb5q C5q | D5q Bb4q F4q Bb4q | B4q D5q G5q F5q | G5w' },
    O: { ch: 'Cm', m: 'C4+G4w' }
  },
  form: 'I:soft A B A B:big O'
},
{
  id: 'wind', title: 'Wind Run', group: 'Storm Band', scene: 'derecho', bpm: 150,
  lead: { set: 'violin' },
  parts: { comp: { set: 'strfast', style: 'pulse' }, pad: { set: 'strtrem', vol: 0.4 }, bass: { set: 'fingerbass', style: 'root8' }, kit: { set: 'kit_power', style: 'rock' } },
  sec: {
    I: { ch: 'Dm Dm' },
    A: { ch: 'Dm Bb C A Dm Bb Gm A', m: 'D6e A5e F5e A5e D6e E6e F6e D6e | Bb5e F5e D5e F5e Bb5e C6e D6e Bb5e | C6e G5e E5e G5e C6e D6e E6e C6e | C#6q E6q A6h | F6e E6e D6e A5e F6e E6e D6e A5e | F6e D6e Bb5e F5e D6e C6e Bb5e F5e | G5e Bb5e D6e G6e F6e D6e Bb5e G5e | A5q C#6q E6q A6q' },
    B: { ch: 'Bb C Dm Dm Bb C A A', m: 'F6q. E6e D6q Bb5q | C6q. D6e E6h | F6q A6q D6q F6q | E6e F6e E6e D6e A5h | Bb5e D6e F6e D6e Bb6q F6q | G6e E6e C6e E6e G6q C7q | A6q. G6e E6q C#6q | A6h Rh' },
    O: { ch: 'Dm', m: 'D6+F6w' }
  },
  form: 'I A B A B:big A B:big O'
},
{
  id: 'deep', title: 'The Deep Blue', group: 'More', scene: 'deep', bpm: 70,
  lead: { set: 'grand_mellow' },
  parts: { pad: { set: 'vcslow' }, bass: { set: 'contrabass', style: 'whole' }, hit: { set: 'tubular' } },
  sec: {
    I: { ch: 'Bm Bm' },
    A: { ch: 'Bm G Em F# Bm G Em F#', m: 'F#5q. E5e D5q B4q | D5q. C#5e B4h | G5q. F#5e E5q B4q | A#4h. C#5q | F#5q. G5e A5q F#5q | B5q. A5e G5h | E5q G5q B5q A5q | A#5h F#5h' },
    B: { ch: 'G A D Bm Em F# Bm Bm', m: 'B5q D6q G6q. F#6e | E6h C#6h | D6q F#6q A6q. F#6e | F#6h D6h | E6q. D6e B5q G5q | A#5q C#6q F#6q E6q | D6h. C#6q | B5w' },
    O: { ch: 'Bm', m: 'B4+F#5w' }
  },
  form: 'I:soft A:soft B A B O:soft'
},
{
  id: 'fireflies', title: 'Firefly Night', group: 'More', scene: 'garden', bpm: 100,
  lead: { set: 'kalimba' },
  parts: { comp: { set: 'nylon', style: 'arp' }, pad: { set: 'strslow', vol: 0.45 }, bass: { set: 'acbass', style: 'half' }, kit: { set: 'kit_brush', style: 'shaker' } },
  sec: {
    I: { ch: 'F F' },
    A: { ch: 'F Am Bb C F Am Bb,C F', m: 'A5e C6e A5e F5e G5q A5q | E5e A5e C6e A5e E6h | D6e C6e Bb5e A5e F5q D5q | E5e G5e C6e E6e D6q C6q | A5e C6e F6e C6e A5q F5q | G5e A5e C6e E6e D6q C6q | D6q Bb5q C6q E6q | F6h. Rq' },
    B: { ch: 'Dm Bb F C Dm Bb C C', m: 'F6e E6e D6e A5e F5q A5q | Bb5e A5e G5e F5e D5h | C6e F6e A6e F6e C6q A5q | G5q E5q C5h | D6e F6e A6e F6e D6q A5q | Bb5q D6q F6q D6q | E6q. D6e C6q G5q | C6h. Rq' },
    O: { ch: 'F', m: 'F5+A5w' }
  },
  form: 'I:soft A B A B:big O:soft'
},
{
  id: 'hyperspeed', title: 'Hyperspeed', group: 'More', scene: 'coaster', bpm: 156,
  lead: { set: 'honky' },
  parts: { comp: { set: 'rockorgan', style: 'pulse' }, bass: { set: 'pickbass', style: 'rootfifth' }, kit: { set: 'kit_power', style: 'rock' } },
  sec: {
    I: { ch: 'A E' },
    A: { ch: 'A A D A E D A E', m: 'E5e A5e C#6e A5e E5e A5e C#6e E6e | D6e C#6e A5e C#6e A5q E5q | F#5e A5e D6e A5e F#6e D6e A5e F#5e | E5e A5e C#6e E6e A6h | G#5e B5e E6e B5e G#6e E6e B5e G#5e | A5e D6e F#6e D6e A6q F#6q | E6e C#6e A5e C#6e E6e A6e E6e C#6e | B5q G#5q E5h' },
    B: { ch: 'D E C#m F#m D E A A', m: 'F#6q. E6e D6q A5q | B5q. C#6e E6h | G#6q E6q C#6q E6q | F#6h C#6h | A6e F#6e D6e F#6e A6q D6q | B5e E6e G#6e E6e B6q G#6q | A6h. E6q | A6w' },
    O: { ch: 'A', m: 'A5+C#6+E6w' }
  },
  form: 'I A B A B:big A B:big O'
},
{
  id: 'epicz', title: 'Epicz_spacetiles!1!!!', group: 'Bonus', scene: 'epicz', bpm: 172,
  lead: { set: 'xylo' },
  parts: { comp: { set: 'rockorgan', style: 'power' }, pad: { set: 'brass', vol: 0.55 }, bass: { set: 'slapbass', style: 'oct8' }, kit: { set: 'kit_power', style: 'chaos' }, hit: { set: 'brass' } },
  sec: {
    I: { ch: 'E B' },
    A: { ch: 'E B C#m A E B A B', m: 'B5e G#5e E5e G#5e B5e E6e G#6e E6e | F#6e D#6e B5e D#6e F#6q B6q | G#6e E6e C#6e E6e G#6e C#7e B6e G#6e | A6q C#7q E7h | E6s F#6s G#6s A6s B6q E6q B5q | D#6e F#6e B6e F#6e D#6q B5q | C#6e E6e A6e C#7e B6e A6e E6e C#6e | B6q A6q G#6q F#6q' },
    B: { ch: 'A B G#m C#m A B E E', m: 'E6+A6q. E6+A6e C#6q E6q | F#6+B6h D#6+F#6h | G#6q D#6q B5q D#6q | E6+G#6w | A6e G#6e F#6e E6e C#6q A5q | B5e C#6e D#6e F#6e B6q F#6q | E6+G#6q B6q E7q B6q | E7h Rh' },
    O: { ch: 'E', m: 'E6+G#6+B6w' }
  },
  form: 'I A B A B:big A B:big B:big:+1 O:+1'
}
];
