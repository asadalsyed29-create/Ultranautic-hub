# Space Fruit Garden music: played by real recorded instruments (the FluidR3 GM sample set through fluidsynth).
# A seamless garden loop plus short stings for growing, combining and finding a new fruit.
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
rnd = random.Random(2412)
hum = lambda k=12: int(rnd.gauss(0, k))
GLOCK, MARIMBA, VIBES, PIZZ_ = 9, 12, 11, 45

# ---------- garden: a calm, warm loop. harp arpeggios, nylon guitar, flute melody, soft strings, pizzicato bass ----------
def garden():
    S = Song(76)
    prog = [ch('F2','C3','F3','A3','C4','E4'), ch('D2','A2','D3','F3','A3','C4'), ch('A#1','F2','A#2','D3','F3','A3'), ch('C2','G2','C3','E3','G3','A#3'),
            ch('F2','C3','F3','A3','C4','G4'), ch('A1','E2','A2','C#3','E3','G3'), ch('D2','A2','D3','F3','A3','D4'), ch('G1','D2','A#2','D3','G3','C4')]
    harp, gtr, fl, strn, pz, cel = S.part('harp', HARP, 92, 40, 70), S.part('gtr', NYLON, 82, 88, 55), S.part('fl', FLUTE, 80, 70, 80), S.part('str', SLOWSTR, 56, 64, 90), S.part('pz', PIZZ, 82, 60, 55), S.part('cel', CELESTA, 52, 84, 90)
    BARS, TAIL = 32, 4
    mel = [[('A4', 2), ('C5', 1), ('D5', 1), ('C5', 2), ('A4', 2)], [('F4', 3), ('G4', 1), ('A4', 4)], [('A#4', 2), ('A4', 1), ('G4', 1), ('F4', 2), ('D4', 2)], [('E4', 3), ('F4', 1), ('G4', 4)],
           [('C5', 2), ('A4', 1), ('C5', 1), ('F5', 2), ('E5', 2)], [('E5', 2), ('C#5', 2), ('A4', 4)], [('D5', 2), ('F5', 1), ('E5', 1), ('D5', 2), ('A4', 2)], [('A#4', 2), ('A4', 2), ('G4', 4)]]
    for b in range(BARS + TAIL):
        c = prog[b % 8]; t0 = b * BAR; sec = (b % BARS) // 8
        pz.append((t0 + hum(6), TPB, c[0], 64)); pz.append((t0 + 2 * TPB + hum(6), TPB, c[1], 54))
        if sec >= 1: [strn.append((t0 + abs(hum(20)), BAR, x, 34 + rnd.randint(-3, 3))) for x in c[3:5]]
        # harp: rising arpeggio in eighths
        arp = [c[1], c[2], c[3], c[4], c[5], c[4], c[3], c[2]]
        for e, x in enumerate(arp):
            if sec == 3 and e % 2: continue
            harp.append((t0 + e * TPB // 2 + hum(8), TPB * 2, x + 12, 54 + rnd.randint(-6, 6) - (8 if e % 2 else 0)))
        if sec in (1, 2): gtr.append((t0 + TPB + hum(), TPB * 2, c[3], 50)); gtr.append((t0 + 3 * TPB + hum(), TPB * 2, c[4], 46))
        # flute melody in the 2nd and 4th eight bars
        if sec in (1, 3) and b < BARS:
            at = 0
            for nn, d in mel[b % 8]: fl.append((t0 + at * TPB // 2 + hum(8), d * TPB // 2 - 20, n(nn), 66 + rnd.randint(-5, 5))); at += d
        if b % 4 == 3: cel.append((t0 + 3 * TPB + TPB // 2, TPB * 2, c[5] + 12, 40))
    render('garden', S, BARS * 4 * 60 / 76, TAIL * 4 * 60 / 76, gain=0.09)

def sting(name, notes, bpm=90, gain=0.12, length=2.2):
    S = Song(bpm)
    for prog, vol, ev in notes: p = S.part(str(len(S.parts)), prog, vol, 64, 60); p.extend(ev)
    render(name, S, length, 0, gain)

def stings():
    q = TPB // 4
    # a new fruit: harp sweep up and a celesta + glockenspiel chime
    sting('discover', [(HARP, 100, [(i * q, TPB * 3, n(x), 70) for i, x in enumerate(['F3','A3','C4','F4','A4','C5','F5','A5'])]),
                       (CELESTA, 96, [(8 * q, TPB * 4, n('C6'), 80), (8 * q, TPB * 4, n('F6'), 74), (8 * q, TPB * 4, n('A6'), 70)]),
                       (GLOCK, 70, [(8 * q, TPB * 3, n('F6'), 64), (10 * q, TPB * 3, n('C7'), 56)])], gain=0.14, length=2.6)
    # combining: harp glissando down then up, marimba knock
    sting('combine', [(HARP, 96, [(i * q // 2, TPB * 2, n(x), 64) for i, x in enumerate(['C6','A5','F5','C5','A4','F4','C4','F4','A4','C5','F5'])]),
                      (MARIMBA, 90, [(6 * q, TPB, n('F4'), 80), (8 * q, TPB, n('C5'), 80)])], gain=0.13, length=1.9)
    # picking fruit: two pizzicato plucks and a marimba
    sting('harvest', [(PIZZ, 110, [(0, TPB, n('C5'), 90), (q * 2, TPB, n('F5'), 96)]), (MARIMBA, 80, [(q * 2, TPB, n('A5'), 70)])], gain=0.12, length=1.0)
    # a plant is ready: one soft celesta note
    sting('grown', [(CELESTA, 90, [(0, TPB * 2, n('A5'), 64), (q, TPB * 2, n('E6'), 50)])], gain=0.07, length=1.3)
    # opening a panel: a short nylon guitar harmonic-like pluck
    sting('open', [(NYLON, 70, [(0, TPB, n('C5'), 60)])], gain=0.05, length=0.5)

if __name__ == '__main__':
    garden(); stings()
