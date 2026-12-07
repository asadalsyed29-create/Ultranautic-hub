# Carrier Night music: played by real recorded instruments (the FluidR3 GM sample set through fluidsynth).
# Seamless loops: day (out on the moon), home (inside your carrier), night (the Gulper is out), plus short stings.
# usage: python3 tools/music.py audio   (needs: pip mido, apt fluidsynth fluid-soundfont-gm, ffmpeg, numpy)
import mido, random, subprocess, sys, os, numpy as np, wave

OUT = sys.argv[1] if len(sys.argv) > 1 else 'out'
os.makedirs(OUT, exist_ok=True)
SF = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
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
    def part(s, name, prog, vol=100, pan=64, rev=60):
        s.parts[name] = dict(prog=prog, vol=vol, pan=pan, rev=rev, ev=[]); return s.parts[name]['ev']
    def midi(s, path):
        mid = mido.MidiFile(ticks_per_beat=TPB); t0 = mido.MidiTrack(); mid.tracks.append(t0); t0.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(s.bpm)))
        for ci, (k, P) in enumerate(s.parts.items()):
            c = ci if ci < 9 else ci + 1  # skip the drum channel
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
rnd = random.Random(2027)
hum = lambda k=14: int(rnd.gauss(0, k))

# ---------- day: alone on a dusty moon. nylon guitar picking, cello, slow strings, a harmonica that comes and goes ----------
def day():
    S = Song(72)
    prog = [ch('D2','A2','D3','F#3','A3','E4'), ch('B1','F#2','D3','F#3','A3','D4'), ch('G1','D2','B2','D3','G3','A3'), ch('A1','E2','C#3','E3','A3','E4'),
            ch('D2','A2','D3','F#3','A3','F#4'), ch('F#1','C#2','A2','C#3','F#3','E4'), ch('G1','D2','B2','D3','G3','B3'), ch('A1','E2','G2','D3','E3','A3')]
    gtr, cel, strn, harm, bass = S.part('gtr', NYLON, 104, 50, 50), S.part('cello', CELLO, 78, 80, 70), S.part('str', SLOWSTR, 62, 64, 85), S.part('harm', HARMONICA, 70, 70, 75), S.part('bass', CONTRA, 76, 64, 50)
    BARS, TAIL = 32, 4
    for b in range(0, BARS + TAIL, 2):
        c = prog[(b // 2) % 8]; t0 = b * BAR; sec = (b % BARS) / BARS
        bass.append((t0, 2 * BAR - 60, c[0], 56))
        for x in c[3:]: strn.append((t0 + abs(hum(20)), 2 * BAR, x, 40 + rnd.randint(-4, 4)))
        # travis-style picking: thumb on 1 and 3, fingers between
        pat = [(0, 1), (1, 4), (2, 2), (3, 5), (4, 1), (5, 4), (6, 3), (7, 5)]
        for bb in range(2):
            for e8, idx in pat:
                if rnd.random() < 0.07: continue
                gtr.append((t0 + bb * BAR + e8 * TPB // 2 + hum(10), TPB * 2, c[min(idx, len(c) - 1)] + (12 if idx == 1 else 0) - (0 if idx > 1 else 0), 62 + rnd.randint(-8, 6) - (6 if e8 % 2 else 0)))
        # cello: a slow line on chord tones in the second half
        if sec >= 0.5:
            cel.append((t0 + hum(), BAR * 1.5, c[2], 58)); cel.append((t0 + BAR * 1.5 + hum(), BAR * 0.5, c[3] if rnd.random() < 0.5 else c[2] + 2, 50))
    # harmonica phrases, sparse, in bars 8-15 and 24-29
    scale = [62, 64, 66, 69, 71, 74, 76]
    for b in list(range(8, 16, 2)) + list(range(24, 30, 2)):
        if rnd.random() < 0.3: continue
        t0 = b * BAR; last = rnd.choice(scale[1:5])
        for beat, dur in rnd.choice([[(0, 1.5), (1.5, 0.5), (2, 3)], [(0, 3), (3, 1), (4, 3)], [(1, 1), (2, 1), (3, 4)]]):
            cand = sorted(scale, key=lambda x: abs(x - last))[:3]; last = rnd.choice(cand)
            harm.append((t0 + beat * TPB + hum(), dur * TPB * 0.95, last, 64 + rnd.randint(-6, 6)))
    render('day', S, BARS * 4 * 60 / 72, TAIL * 4 * 60 / 72)

# ---------- home: inside your carrier. soft piano and steel guitar, warm strings ----------
def home():
    S = Song(66)
    prog = [ch('F2','C3','A3','E4','G4'), ch('D2','A2','F3','C4','E4'), ch('Bb1','F2','D3','A3','C4'), ch('C2','G2','E3','Bb3','D4'),
            ch('A1','E2','C3','G3','B3'), ch('D2','A2','F3','A3','C4'), ch('G1','D2','F3','A3','C4'), ch('C2','G2','E3','G3','D4')]
    pno, gtr, strn, bass = S.part('pno', PIANO, 92, 70, 70), S.part('gtr', STEEL, 70, 46, 60), S.part('str', SLOWSTR, 58, 64, 90), S.part('bass', CONTRA, 70, 64, 50)
    BARS, TAIL = 32, 4
    for b in range(0, BARS + TAIL, 2):
        c = prog[(b // 2) % 8]; t0 = b * BAR; sec = (b % BARS) / BARS
        bass.append((t0, 2 * BAR - 60, c[0], 50))
        for x in c[2:]: strn.append((t0 + abs(hum(20)), 2 * BAR, x, 36))
        for bb in range(2):  # guitar: gentle strums on 1 and the and of 2
            for st in (0, 1.5, 3):
                if rnd.random() < 0.2: continue
                for i, x in enumerate(c[1:]): gtr.append((t0 + bb * BAR + st * TPB + i * 25 + hum(6), TPB * 1.4, x, 44 + rnd.randint(-6, 4)))
        if 0.125 <= sec < 0.875 and rnd.random() > 0.2:
            tones = sorted(set(x + 12 for x in c[2:])); last = rnd.choice(tones)
            for beat, dur in rnd.choice([[(0, 2), (2, 1), (3, 1), (4, 4)], [(0, 3), (3, 1), (4, 4)], [(2, 2), (4, 3), (7, 1)]]):
                cand = sorted(tones + [t + 2 for t in tones], key=lambda x: abs(x - last))[:3]; last = rnd.choice(cand)
                pno.append((t0 + beat * TPB + hum(), dur * TPB * 0.95, last, 54 + rnd.randint(-6, 6)))
                if rnd.random() < 0.5: pno.append((t0 + beat * TPB + hum(), dur * TPB, last - 12, 38))
    render('home', S, BARS * 4 * 60 / 66, TAIL * 4 * 60 / 66)

# ---------- night: the Gulper is out. tremolo strings, pizzicato pulse, timpani heartbeat, horn swells, low choir ----------
def night():
    S = Song(84)
    roots = ['D2', 'D2', 'Eb2', 'D2', 'Bb1', 'C2', 'D2', 'Eb2']
    trem, pizz, timp, horn, choir, cello = S.part('trem', TREM, 84, 54, 70), S.part('pizz', PIZZ, 96, 72, 45), S.part('timp', TIMP, 96, 64, 55), S.part('horn', HORN, 80, 64, 85), S.part('choir', CHOIR, 64, 64, 95), S.part('cello', CELLO, 86, 84, 60)
    BARS, TAIL = 32, 3
    for b in range(BARS + TAIL):
        r = n(roots[(b // 4) % 8]); t0 = b * BAR; sec = (b % BARS) / BARS
        # tremolo cluster: root, minor third, fifth, flat sixth creeping in
        for x in (r + 12, r + 15, r + 19) + ((r + 20,) if b % 4 == 3 else ()): trem.append((t0 + abs(hum(8)), BAR, x, 52 + (8 if sec > 0.5 else 0)))
        # pizzicato ostinato in eighths
        for e in range(8):
            x = [r, r + 12, r + 7, r + 12, r + 3, r + 12, r + 7, r + 13 if b % 2 else r + 12][e]
            pizz.append((t0 + e * TPB // 2 + hum(6), TPB // 2, x, 66 + (10 if e == 0 else 0) + rnd.randint(-6, 4)))
        # heartbeat
        for q in (0, 0.55, 2, 2.55): timp.append((t0 + q * TPB, TPB, r - 12 + 24 if r < 40 else r, 70 if q % 2 == 0 else 52))
        # cello stabs every other bar
        if b % 2 == 1: cello.append((t0 + 3 * TPB, TPB * 0.9, r + 1, 72)); cello.append((t0 + 3.5 * TPB, TPB * 0.5, r, 64))
    for b in range(4, BARS, 8):  # horn calls and choir swells
        t0 = b * BAR; r = n(roots[(b // 4) % 8])
        for beat, dur, iv in [(0, 2, 7), (2, 1, 8), (3, 5, 7), (8, 2, 3), (10, 6, 2)]: horn.append((t0 + beat * TPB + hum(), dur * TPB, r + 12 + iv, 66))
        for x in (r + 12, r + 15, r + 19): choir.append((t0 + hum(), 8 * BAR // 2, x, 46))
    render('night', S, BARS * 4 * 60 / 84, TAIL * 4 * 60 / 84)

# ---------- stings ----------
def dusk():  # horn call that night is coming
    S = Song(70); horn, trem, timp = S.part('horn', HORN, 100, 64, 80), S.part('trem', TREM, 80, 64, 80), S.part('timp', TIMP, 100, 64, 60)
    for beat, dur, x in [(0, 1, 'A3'), (1, 0.5, 'A3'), (1.5, 2.5, 'D4'), (4, 1, 'C4'), (5, 3, 'Bb3'), (8, 6, 'A3')]: horn.append((beat * TPB, dur * TPB, n(x), 84))
    for x in ('D3', 'F3', 'A3'): trem.append((4 * TPB, 10 * TPB, n(x), 60))
    for q in (8, 8.5, 9, 12): timp.append((q * TPB, TPB, n('D3'), 90))
    render('dusk', S, 14 * 60 / 70, 0)
def dawn():  # relief: strings and harp open up
    S = Song(72); strn, harp, horn = S.part('str', STRINGS, 96, 64, 90), S.part('harp', HARP, 100, 56, 80), S.part('horn', HORN, 80, 70, 90)
    for i, x in enumerate(ch('D3', 'F#3', 'A3', 'D4', 'F#4', 'A4', 'D5', 'F#5', 'A5')): harp.append((i * TPB // 3, 6 * TPB, x, 70))
    for x in ch('D3', 'A3', 'D4', 'F#4'): strn.append((0, 4 * TPB, x, 66))
    for x in ch('G2', 'B3', 'D4', 'G4'): strn.append((4 * TPB, 4 * TPB, x, 62))
    for x in ch('D3', 'A3', 'D4', 'F#4', 'A4'): strn.append((8 * TPB, 6 * TPB, x, 66))
    for beat, dur, x in [(4, 2, 'B3'), (6, 2, 'C#4'), (8, 6, 'D4')]: horn.append((beat * TPB, dur * TPB, n(x), 70))
    render('dawn', S, 14 * 60 / 72, 0)
def gulped():  # low brass hit when you get eaten
    S = Song(60); horn, timp, cello, choir = S.part('horn', HORN, 110, 64, 70), S.part('timp', TIMP, 110, 64, 60), S.part('cello', CONTRA, 110, 64, 60), S.part('choir', CHOIR, 90, 64, 90)
    for x in ch('D2', 'Eb3', 'A3'): horn.append((0, 3 * TPB, x, 100))
    for x in ch('D1', 'D2'): cello.append((0, 4 * TPB, x, 110))
    for q in (0, 0.25, 0.5, 2): timp.append((q * TPB, TPB, n('D2'), 110))
    for x in ch('D3', 'Eb3', 'A3'): choir.append((TPB, 5 * TPB, x, 70))
    render('gulped', S, 6, 0)

which = sys.argv[2:] or ['day', 'home', 'night', 'dusk', 'dawn', 'gulped']
for w in which: globals()[w]()
