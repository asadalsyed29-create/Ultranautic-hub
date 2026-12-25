# Thrustwalker music: every note is a real recorded instrument from the MuseScore General sample set (guitars,
# piano, strings, woodwinds, horn, accordion, choir, timpani, a real drum kit) played through fluidsynth. No synth sounds.
# One seamless loop per world and per place, and two short stings (a Fuel Core, the upgrade).
# usage: SF=MuseScore_General.sf2 python3 tools/music.py audio   (needs: pip mido, apt fluidsynth, ffmpeg, numpy)
import mido, random, subprocess, sys, os, numpy as np, wave

OUT = sys.argv[1] if len(sys.argv) > 1 else 'out'
os.makedirs(OUT, exist_ok=True)
SF = os.environ.get('SF', 'MuseScore_General.sf2')  # ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/
TPB = 480
PIANO, NYLON, STEEL, HARP, STRINGS, SLOWSTR, TREM, PIZZ, CELLO, CONTRA, TIMP, HORN, CHOIR, OBOE, CLARINET, FLUTE, HARMONICA, CELESTA = 0, 24, 25, 46, 48, 49, 44, 45, 42, 43, 47, 60, 52, 68, 71, 73, 22, 8

def n(s):
    names = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
    k = names[s[0]]; i = 1
    while i < len(s) and s[i] in '#b': k += 1 if s[i] == '#' else -1; i += 1
    return k + 12 * (int(s[i:]) + 1)
def ch(*xs): return [n(x) for x in xs]

class Song:
    def __init__(s, bpm): s.bpm = bpm; s.parts = {}
    def part(s, name, prog, vol=100, pan=64, rev=60, drums=False):
        s.parts[name] = dict(prog=prog, vol=vol, pan=pan, rev=rev, ev=[], drums=drums); return s.parts[name]['ev']
    def midi(s, path):
        mid = mido.MidiFile(ticks_per_beat=TPB); t0 = mido.MidiTrack(); mid.tracks.append(t0); t0.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(s.bpm)))
        mel = 0
        for k, P in s.parts.items():
            if P.get('drums'): c = 9
            else: c = mel if mel < 9 else mel + 1; mel += 1  # skip the drum channel
            tr = mido.MidiTrack(); mid.tracks.append(tr)
            tr.append(mido.Message('program_change', channel=c, program=P['prog'], time=0))
            for cc, v in ((7, P['vol']), (91, P['rev']), (10, P['pan'])): tr.append(mido.Message('control_change', channel=c, control=cc, value=v, time=0))
            msgs = []
            for st, d, x, v in P['ev']:
                st = max(0, int(st)); msgs.append((st, 1, x, max(1, min(127, int(v))))); msgs.append((st + max(30, int(d)), 0, x, 0))
            msgs.sort(key=lambda m: (m[0], m[1])); now = 0
            for tt, on, x, v in msgs: tr.append(mido.Message('note_on' if on else 'note_off', channel=c, note=x, velocity=v, time=tt - now)); now = tt
        mid.save(path)

def render(name, song, loopS, tailS, gain=0.1):
    mp = os.path.join(OUT, name + '.mid'); song.midi(mp)
    wv = os.path.join(OUT, name + '.raw.wav')
    subprocess.run(['fluidsynth', '-ni', '-g', '0.6', '-r', '44100', '-F', wv, '-o', 'synth.reverb.room-size=0.8', '-o', 'synth.reverb.level=0.65', SF, mp], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    w = wave.open(wv); sr = w.getframerate(); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).astype(np.float32) / 32768; w.close()
    L, X = int(loopS * sr), int(tailS * sr)
    a = np.pad(a, ((0, max(0, L + X - len(a))), (0, 0)))
    if X > 0:
        out = a[:L].copy(); f = np.linspace(0, 1, X)[:, None]
        out[:X] = out[:X] * np.sqrt(f) + a[L:L + X] * np.sqrt(1 - f)
    else:
        out = a[:L + int(sr * 2.5)].copy()  # stings keep their ring-out
        fo = int(sr * 0.8); out[-fo:] *= np.linspace(1, 0, fo)[:, None]
    rms = np.sqrt((out ** 2).mean()) + 1e-9; out *= min(gain / rms, 0.89 / max(1e-6, np.abs(out).max()))
    wo = os.path.join(OUT, name + '.wav'); w = wave.open(wo, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767).astype(np.int16).tobytes()); w.close()
    subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', wo, '-ar', '44100', '-b:a', '112k', os.path.join(OUT, name + '.mp3')], check=True)
    os.remove(wv); os.remove(wo); os.remove(mp)
    print(name, round(loopS, 1), 's')



BAR = 4 * TPB
FAG, ACC, VIOLIN, TRUMPET, BASSOON, ACBASS, TROMBONE = 70, 21, 40, 56, 70, 32, 57
SCALES = {'maj': [0, 2, 4, 5, 7, 9, 11], 'min': [0, 2, 3, 5, 7, 8, 10], 'dor': [0, 2, 3, 5, 7, 9, 10]}

def scale_notes(root, mode, lo, hi):
    return [n for n in range(lo, hi + 1) if (n - root) % 12 in SCALES[mode]]

def melody(rnd, prog, bars, root, mode, lo, hi, beats=4, dens=0.6):
    # a tune made from 2-bar ideas: an idea, the idea again with a new ending, a second idea, the first idea back
    sc = scale_notes(root, mode, lo, hi); out = []
    def idea(start_bar, seed_note):
        notes = []; cur = seed_note; t = 0.0
        rhythms = [[1, 1, 1, 1], [1.5, 0.5, 1, 1], [0.5, 0.5, 1, 2], [1, 0.5, 0.5, 2], [2, 1, 1], [1, 1, 2], [0.5, 0.5, 0.5, 0.5, 2]]
        if beats == 3: rhythms = [[1, 1, 1], [2, 1], [1.5, 0.5, 1], [1, 2], [3]]
        for b in range(2):
            ch_ = prog[(start_bar + b) % len(prog)]; tones = [x % 12 for x in ch_]
            for i, d in enumerate(rnd.choice(rhythms)):
                if i == 0 or rnd.random() < dens:
                    if i == 0: cands = [n for n in sc if n % 12 in tones and abs(n - cur) <= 7] or sc
                    else: cands = [n for n in sc if 0 < abs(n - cur) <= 3] or sc
                    cur = min(cands, key=lambda n: abs(n - cur) + rnd.random() * 3)
                    notes.append(((start_bar + b) * beats + t, d, cur))
                t += d
            t = 0.0
        return notes
    mid = sc[len(sc) // 2]
    A = idea(0, mid); B = idea(4 % bars, mid + 2)
    for rep in range(bars // 8):
        base = rep * 8
        for k, src in enumerate([A, A, B, A]):
            off = (k * 2) * beats
            for (st, d, nn) in src:
                rel = st - (0 if src is A else (4 % bars) * beats)
                nn2 = nn
                if k == 1 and rel >= beats * 1.5: nn2 = min(sc, key=lambda x: abs(x - nn) + (0 if x % 12 == root % 12 else 2))
                out.append(((base * beats) + off + rel, d, nn2))
    return out

def loop_piece(name, bpm, prog, root, mode, parts, bars=16, beats=4, tail=2, gain=0.085, seed=1, mel=None):
    rnd = random.Random(seed); hum = lambda k=10: int(rnd.gauss(0, k)); S = Song(bpm); bt = TPB; bar = beats * bt
    tracks = {k: S.part(k, *v[:2], **(v[2] if len(v) > 2 else {})) for k, v in parts.items()}
    for b in range(bars + tail):
        bb = b % bars; c = prog[bb % len(prog)]; t0 = b * bar; sec = bb // (bars // 4)
        for k, v in parts.items():
            ev = tracks[k]; style = v[3] if len(v) > 3 else 'pad'; lv = v[4] if len(v) > 4 else (0, 1, 2, 3)
            if sec not in lv: continue
            if style == 'pad': [ev.append((t0 + abs(hum(20)), bar + 60, x, 44 + sec * 3)) for x in c[1:4]]
            elif style == 'padhi': [ev.append((t0 + abs(hum(20)), bar + 60, x + 12, 40 + sec * 3)) for x in c[2:5]]
            elif style == 'bass': ev.append((t0 + hum(6), bar - 40, c[0], 70)); ev.append((t0 + bt * (beats // 2) + hum(6), bt * 2 - 30, c[0] + (7 if beats == 4 else 0), 60)) if beats == 4 else None
            elif style == 'walk':
                for i in range(beats): ev.append((t0 + i * bt + hum(6), bt - 40, [c[0], c[0] + 7, c[0] + 12, c[0] + 7][i % 4], 74 - i * 3))
            elif style == 'arp':
                pat = [0, 2, 3, 4, 3, 2, 4, 3] if beats == 4 else [0, 2, 3, 4, 3, 2]
                for i, j in enumerate(pat): ev.append((t0 + i * bt // 2 + hum(10), bt * 2, c[min(j, len(c) - 1)] + 12, 50 + rnd.randint(-6, 6) + (8 if i == 0 else 0)))
            elif style == 'strum':
                for i, acc in enumerate(([1, 0, 1, 1, 0, 1, 1, 0] if beats == 4 else [1, 0, 1, 0, 1, 0])):
                    if acc: [ev.append((t0 + i * bt // 2 + j * 14 + hum(5), bt, x + 12, (62 if i % 4 == 0 else 48) - j * 2)) for j, x in enumerate(c[1:5])]
            elif style == 'waltz':
                ev.append((t0 + hum(6), bt - 20, c[0], 72)); [ev.append((t0 + i * bt + hum(6), bt - 60, x + 12, 50)) for i in (1, 2) for x in c[1:4]]
            elif style == 'pizz':
                for i in range(beats * 2):
                    if i % 2 == 0 or rnd.random() < 0.4: ev.append((t0 + i * bt // 2 + hum(6), bt // 2, c[[0, 2, 1, 3][i % 4] % len(c)] + 12, 58 + (8 if i == 0 else 0)))
            elif style == 'tick':
                for i in range(beats * 2): ev.append((t0 + i * bt // 2, 60, 76 if i % 2 == 0 else 77, 60 if i % 2 == 0 else 44))
            elif style == 'kit':
                for i in range(beats * 2):
                    if i % 4 == 0: ev.append((t0 + i * bt // 2 + hum(4), 120, 36, 70))
                    if i % 4 == 2: ev.append((t0 + i * bt // 2 + hum(4), 120, 38, 54))
                    ev.append((t0 + i * bt // 2 + hum(4), 80, 42, 34 + (10 if i % 2 == 0 else 0)))
            elif style == 'shaker':
                for i in range(beats * 2): ev.append((t0 + i * bt // 2 + hum(5), 80, 70, 30 + (14 if i % 2 else 0)))
            elif style == 'brush':
                for i in range(beats): ev.append((t0 + i * bt + hum(5), 120, 38 if i % 2 else 36, 30 if i % 2 else 44))
            elif style == 'toms':
                for i in range(beats * 2):
                    if i in (0, 3, 6) or (i == 7 and b % 2): ev.append((t0 + i * bt // 2 + hum(4), 120, [41, 43, 45, 47][i % 4], 66))
            elif style == 'timp':
                ev.append((t0, bar, c[0] + 12 if c[0] < 40 else c[0], 60)); ev.append((t0 + bt * (beats - 1), bt, c[0] + 12 if c[0] < 40 else c[0], 50)) if bb % 2 else None
            elif style == 'drone': ev.append((t0, bar + 60, c[0], 52)); ev.append((t0, bar + 60, c[0] + 7, 44))
            elif style == 'bell':
                if bb % 2 == 0: ev.append((t0 + hum(8), bar * 2, c[3] + 24, 34))
    # the tune: first played by one instrument, then another
    if mel:
        notes = melody(rnd, prog, bars, root, mode, mel['lo'], mel['hi'], beats, mel.get('dens', 0.6))
        for (st, d, nn) in notes:
            sec = int(st // beats) // (bars // 4); inst = mel['who'][sec % len(mel['who'])]
            if inst is None: continue
            tracks[inst].append((int(st * bt) + hum(10), int(d * bt) - 30, nn + mel.get('shift', {}).get(inst, 0), mel.get('vel', 70)))
    render(name, S, bars * beats * 60 / bpm, tail * beats * 60 / bpm, gain=gain)

def sting(name, bpm, notes_by_part, parts, length_beats, gain=0.1):
    S = Song(bpm); tr = {k: S.part(k, *v[:2], **(v[2] if len(v) > 2 else {})) for k, v in parts.items()}
    for k, ev in notes_by_part.items():
        for st, d, nn, v in ev: tr[k].append((int(st * TPB), int(d * TPB), n(nn) if isinstance(nn, str) else nn, v))
    render(name, S, length_beats * 60 / bpm, 0, gain=gain)

def P(*xs): return ch(*xs)
if __name__ == '__main__':
    only = sys.argv[2:] or None
    def want(k): return not only or k in only
    # Pebblecove: sunny harbour town. Nylon guitar, accordion, pizzicato bass, clarinet tune, shaker. D major, 104 BPM
    if want('cove'): loop_piece('cove', 104, [P('D2', 'A2', 'D3', 'F#3', 'A3'), P('B1', 'F#2', 'D3', 'F#3', 'B3'), P('G1', 'D2', 'B2', 'D3', 'G3'), P('A1', 'E2', 'C#3', 'E3', 'A3')], n('D4'), 'maj',
        {'gtr': (NYLON, 92, {'pan': 50}, 'strum'), 'bass': (PIZZ, 92, {'pan': 64}, 'walk'), 'acc': (ACC, 62, {'pan': 80}, 'padhi', (1, 2, 3)), 'cl': (CLARINET, 92, {'pan': 70}), 'vln': (VIOLIN, 80, {'pan': 76}), 'shk': (0, 70, {'drums': True}, 'shaker', (1, 2, 3)), 'str': (STRINGS, 52, {'pan': 64}, 'pad', (2, 3))},
        mel={'lo': n('A4'), 'hi': n('B5'), 'who': [None, 'cl', 'vln', 'cl'], 'shift': {'cl': -12}}, seed=11)
    # the windmill: cosy and wooden. Steel guitar picking, bassoon, oboe tune. G major, 90 BPM
    if want('mill'): loop_piece('mill', 90, [P('G2', 'D3', 'G3', 'B3', 'D4'), P('C3', 'G3', 'C4', 'E4', 'G4'), P('E2', 'B2', 'E3', 'G3', 'B3'), P('D2', 'A2', 'D3', 'F#3', 'A3')], n('G4'), 'maj',
        {'gtr': (STEEL, 90, {'pan': 50}, 'arp'), 'fag': (BASSOON, 84, {'pan': 70}, 'bass'), 'ob': (OBOE, 84, {'pan': 74}), 'str': (SLOWSTR, 46, {}, 'pad', (2, 3)), 'br': (0, 60, {'drums': True}, 'brush', (1, 2, 3))},
        mel={'lo': n('G4'), 'hi': n('A5'), 'who': [None, 'ob', 'ob', 'ob']}, seed=22)
    # the clock tower: ticking woodblocks, pizzicato ostinato, clarinet and bassoon. A minor, 112 BPM
    if want('clock'): loop_piece('clock', 112, [P('A2', 'E3', 'A3', 'C4', 'E4'), P('F2', 'C3', 'F3', 'A3', 'C4'), P('D2', 'A2', 'D3', 'F3', 'A3'), P('E2', 'B2', 'E3', 'G#3', 'B3')], n('A4'), 'min',
        {'pz': (PIZZ, 90, {'pan': 50}, 'pizz'), 'tk': (0, 70, {'drums': True}, 'tick'), 'fag': (BASSOON, 86, {'pan': 70}, 'walk'), 'cl': (CLARINET, 86, {'pan': 76}), 'pno': (PIANO, 70, {'pan': 60}, 'arp', (2, 3)), 'str': (STRINGS, 50, {}, 'pad', (1, 3))},
        mel={'lo': n('E4'), 'hi': n('E5'), 'who': ['cl', 'cl', 'pno', 'cl'], 'dens': 0.75}, seed=33)
    # the greenhouse: warm and gentle. Piano, strings, oboe. F major, 80 BPM
    if want('green'): loop_piece('green', 80, [P('F2', 'C3', 'F3', 'A3', 'C4'), P('D2', 'A2', 'D3', 'F3', 'A3'), P('A#1', 'F2', 'A#2', 'D3', 'F3'), P('C2', 'G2', 'C3', 'E3', 'G3')], n('F4'), 'maj',
        {'pno': (PIANO, 84, {'pan': 56}, 'arp'), 'cb': (CONTRA, 70, {}, 'bass'), 'str': (SLOWSTR, 56, {}, 'pad', (1, 2, 3)), 'ob': (OBOE, 80, {'pan': 74}), 'vc': (CELLO, 70, {'pan': 44})},
        mel={'lo': n('F4'), 'hi': n('G5'), 'who': [None, 'ob', 'vc', 'ob'], 'shift': {'vc': -12}}, seed=44)
    # the old mine: dark and slow. Cello drone, double bass, a lonely piano, soft timpani. E minor, 68 BPM
    if want('mine'): loop_piece('mine', 68, [P('E2', 'B2', 'E3', 'G3', 'B3'), P('C2', 'G2', 'C3', 'E3', 'G3'), P('A1', 'E2', 'A2', 'C3', 'E3'), P('B1', 'F#2', 'B2', 'D#3', 'F#3')], n('E4'), 'min',
        {'vc': (CELLO, 70, {'pan': 44}, 'drone'), 'cb': (PIZZ, 80, {}, 'bass'), 'pno': (PIANO, 70, {'pan': 70}), 'tm': (TIMP, 70, {}, 'timp', (1, 2, 3)), 'trm': (TREM, 44, {}, 'pad', (2, 3))},
        mel={'lo': n('B3'), 'hi': n('B4'), 'who': ['pno', 'pno', 'pno', 'pno'], 'dens': 0.35, 'vel': 56}, seed=55, gain=0.075)
    # Frostpeak: snowy valley at dusk. Piano, strings, horn tune, soft shaker. C major, 84 BPM
    if want('frost'): loop_piece('frost', 84, [P('C2', 'G2', 'C3', 'E3', 'G3'), P('A1', 'E2', 'A2', 'C3', 'E3'), P('F1', 'C2', 'F2', 'A2', 'C3'), P('G1', 'D2', 'G2', 'B2', 'D3')], n('C4'), 'maj',
        {'pno': (PIANO, 84, {'pan': 56}, 'arp'), 'cb': (CONTRA, 74, {}, 'bass'), 'str': (SLOWSTR, 58, {}, 'padhi', (1, 2, 3)), 'hn': (HORN, 74, {'pan': 76}), 'vln': (VIOLIN, 74, {'pan': 70}), 'shk': (0, 56, {'drums': True}, 'shaker', (2, 3))},
        mel={'lo': n('G4'), 'hi': n('A5'), 'who': [None, 'hn', 'vln', 'hn'], 'shift': {'hn': -12}}, seed=66)
    # the ice rink: a waltz. Strings, oboe and clarinet tune. Bb major, 3/4, 150 BPM
    if want('rink'): loop_piece('rink', 150, [P('A#1', 'F2', 'A#2', 'D3', 'F3'), P('D#2', 'A#2', 'D#3', 'G3', 'A#3'), P('F2', 'C3', 'F3', 'A3', 'C4'), P('A#1', 'F2', 'A#2', 'D3', 'F3'), P('G1', 'D2', 'G2', 'A#2', 'D3'), P('C2', 'G2', 'C3', 'E3', 'G3'), P('F2', 'C3', 'F3', 'A3', 'C4'), P('F2', 'C3', 'F3', 'A3', 'D#4')], n('A#4'), 'maj',
        {'w': (STRINGS, 74, {'pan': 56}, 'waltz'), 'pz': (PIZZ, 70, {}, 'pad', ()), 'ob': (OBOE, 86, {'pan': 74}), 'cl': (CLARINET, 82, {'pan': 50}), 'hn': (HORN, 50, {}, 'pad', (2, 3))},
        mel={'lo': n('F4'), 'hi': n('G5'), 'who': ['ob', 'cl', 'ob', 'ob']}, beats=3, bars=24, seed=77)
    # the observatory: wonder. Choir, piano, strings. D minor (dorian), 66 BPM
    if want('obs'): loop_piece('obs', 66, [P('D2', 'A2', 'D3', 'F3', 'A3'), P('A#1', 'F2', 'A#2', 'D3', 'F3'), P('C2', 'G2', 'C3', 'E3', 'G3'), P('G1', 'D2', 'G2', 'A#2', 'D3')], n('D4'), 'dor',
        {'ch': (CHOIR, 56, {'pan': 64}, 'padhi'), 'pno': (PIANO, 78, {'pan': 56}, 'arp', (1, 2, 3)), 'cb': (CONTRA, 64, {}, 'bass'), 'str': (SLOWSTR, 54, {}, 'pad', (2, 3)), 'vln': (VIOLIN, 70, {'pan': 74})},
        mel={'lo': n('A4'), 'hi': n('D6'), 'who': [None, 'vln', 'vln', 'vln'], 'dens': 0.4}, seed=88)
    # the soup lodge: warm folk. Strummed guitar, cello, fiddle tune, brushes. G major, 100 BPM
    if want('lodge'): loop_piece('lodge', 100, [P('G2', 'D3', 'G3', 'B3', 'D4'), P('E2', 'B2', 'E3', 'G3', 'B3'), P('C3', 'G3', 'C4', 'E4', 'G4'), P('D2', 'A2', 'D3', 'F#3', 'A3')], n('G4'), 'maj',
        {'gtr': (STEEL, 86, {'pan': 50}, 'strum'), 'vc': (CELLO, 80, {'pan': 44}, 'walk'), 'vln': (VIOLIN, 86, {'pan': 76}), 'acc': (ACC, 56, {'pan': 70}, 'padhi', (2, 3)), 'br': (0, 64, {'drums': True}, 'brush')},
        mel={'lo': n('G4'), 'hi': n('B5'), 'who': ['vln', 'vln', 'acc', 'vln'], 'dens': 0.75}, seed=99)
    # the Windshaft: climbing! Strings ostinato, horns, toms and timpani. E minor, 120 BPM
    if want('shaft'): loop_piece('shaft', 120, [P('E2', 'B2', 'E3', 'G3', 'B3'), P('C2', 'G2', 'C3', 'E3', 'G3'), P('D2', 'A2', 'D3', 'F#3', 'A3'), P('B1', 'F#2', 'B2', 'D#3', 'F#3')], n('E4'), 'min',
        {'ost': (STRINGS, 84, {'pan': 56}, 'arp'), 'cb': (CONTRA, 80, {}, 'walk'), 'hn': (HORN, 84, {'pan': 74}), 'tm': (TIMP, 74, {}, 'timp', (1, 2, 3)), 'toms': (0, 66, {'drums': True}, 'toms', (2, 3)), 'tb': (TROMBONE, 60, {'pan': 40}, 'pad', (3,))},
        mel={'lo': n('B3'), 'hi': n('B4'), 'who': [None, 'hn', 'hn', 'hn'], 'dens': 0.7}, seed=111)
    # stings
    if want('core'): sting('core', 120, {'hn': [(0, 1, 'D4', 90), (1, 1, 'F#4', 90), (2, 1, 'A4', 94), (3, 3, 'D5', 100)], 'str': [(0, 6, 'D3', 70), (0, 6, 'A3', 70), (3, 3, 'F#4', 76)], 'tm': [(3, 2, 'D3', 90)]},
        {'hn': (HORN, 100), 'str': (STRINGS, 90), 'tm': (TIMP, 100)}, 6, gain=0.11)
    if want('upgrade'): sting('upgrade', 108, {'tp': [(0, 0.5, 'C4', 90), (0.5, 0.5, 'E4', 90), (1, 0.5, 'G4', 94), (1.5, 1.5, 'C5', 100), (3, 0.5, 'A4', 90), (3.5, 0.5, 'B4', 92), (4, 4, 'C5', 104)], 'hn': [(0, 4, 'G3', 80), (4, 4, 'E4', 84)], 'str': [(0, 8, 'C3', 76), (0, 8, 'G3', 72), (4, 4, 'E4', 76)], 'tm': [(0, 1, 'C3', 90), (4, 1, 'C3', 100)]},
        {'tp': (TRUMPET, 96), 'hn': (HORN, 90), 'str': (STRINGS, 90), 'tm': (TIMP, 100)}, 8, gain=0.11)
