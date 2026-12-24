# Space Fruit Garden music: played by real recorded instruments (the MuseScore General sample set through fluidsynth).
# A seamless garden loop plus short stings for growing, combining and finding a new fruit.
# usage: python3 tools/music.py audio   (needs: pip mido, apt fluidsynth fluid-soundfont-gm, ffmpeg, numpy)
import mido, random, subprocess, sys, os, numpy as np, wave

OUT = sys.argv[1] if len(sys.argv) > 1 else 'out'
os.makedirs(OUT, exist_ok=True)
SF = os.environ.get('SF', '/usr/share/sounds/sf2/FluidR3_GM.sf2')  # MuseScore_General.sf2 sounds better (ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/)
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

# ---------- garden: slow, quiet and grown-up. a felt-soft piano over warm strings and a low cello, in D minor (dorian), lots of space ----------
def garden():
    S = Song(60)
    # Dm9, Bbmaj7, Fmaj7/A, Gm9 / Dm9, Bbmaj7#11, C6/9sus, A7sus
    prog = [ch('D2','A2','F3','C4','E4'), ch('A#1','F2','D3','A3','C4'), ch('A1','E2','C3','A3','E4'), ch('G1','D2','A#2','F3','A3'),
            ch('D2','A2','F3','C4','E4'), ch('A#1','F2','D3','A3','E4'), ch('C2','G2','D3','F3','A3'), ch('A1','E2','D3','G3','C#4')]
    pno, strn, cello, horn, vio = S.part('pno', PIANO, 92, 60, 72), S.part('str', SLOWSTR, 60, 64, 96), S.part('vc', CELLO, 66, 50, 80), S.part('hn', HORN, 40, 76, 100), S.part('vn', 40, 58, 74, 96)
    BARS, TAIL = 32, 4
    # a short piano idea that keeps coming back, played softly and not always the same
    motif = [[(0, 'A4'), (1.5, 'E5'), (2, 'D5'), (3, 'C5')], [(0, 'F4'), (1, 'C5'), (2.5, 'A4')], [(0, 'E4'), (1.5, 'A4'), (2, 'C5'), (3.5, 'E5')], [(0, 'D4'), (2, 'F4'), (3, 'A4')]]
    vmel = [('A4', 3), ('C5', 1), ('D5', 4), ('E5', 2), ('D5', 2), ('C5', 4), ('A4', 6), ('G4', 2), ('A4', 8)]
    for b in range(BARS + TAIL):
        c = prog[b % 8]; t0 = b * BAR; sec = (b % BARS) // 8
        # strings: a long soft chord every bar
        for x in c[2:]: strn.append((t0 + abs(hum(30)), BAR + TPB // 3, x, 30 + (6 if sec == 2 else 0) + rnd.randint(-3, 3)))
        cello.append((t0 + abs(hum(20)), BAR, c[0] + 12, 40 + rnd.randint(-3, 3)))
        # piano: low root then the motif, sparse in the first section
        pno.append((t0 + hum(10), BAR, c[0] + 12, 36)); pno.append((t0 + TPB // 3 + hum(10), BAR, c[1] + 12, 30))
        if sec != 0 or b % 2 == 0:
            for at, nn in motif[b % 4]:
                if sec == 3 and at > 2: continue
                x = n(nn) + (0 if sec != 2 else -12)
                pno.append((t0 + int(at * TPB) + hum(14), int(TPB * 1.8), x, 40 + rnd.randint(-6, 6)))
        if sec == 2 and b % 4 == 0: horn.append((t0 + TPB, BAR * 2, c[2], 34))
    # a slow violin line in the third quarter
    at = 2 * 8 * BAR
    for nn, d in vmel: vio.append((at + hum(10), d * TPB - 30, n(nn), 44)); at += d * TPB
    render('garden', S, BARS * 4 * 60 / 60, TAIL * 4 * 60 / 60, gain=0.085)

def sting(name, notes, bpm=70, gain=0.12, length=2.2):
    S = Song(bpm)
    for prog, vol, ev in notes: p = S.part(str(len(S.parts)), prog, vol, 64, 70); p.extend(ev)
    render(name, S, length, 0, gain)

def stings():
    q = TPB // 4
    # a new fruit: a soft open piano chord and a string swell under it
    sting('discover', [(PIANO, 96, [(0, TPB * 4, n('D3'), 52), (q, TPB * 4, n('A3'), 46), (2 * q, TPB * 4, n('E4'), 46), (3 * q, TPB * 4, n('F4'), 44), (4 * q, TPB * 4, n('C5'), 50), (6 * q, TPB * 4, n('A5'), 48)]),
                       (SLOWSTR, 80, [(0, TPB * 4, n('D3'), 50), (0, TPB * 4, n('A3'), 46), (0, TPB * 4, n('E4'), 44)])], gain=0.11, length=3.0)
    # combining: two low piano notes and a cello swell
    sting('combine', [(PIANO, 96, [(0, TPB * 2, n('D2'), 56), (0, TPB * 2, n('D3'), 50), (2 * q, TPB * 3, n('A3'), 44), (4 * q, TPB * 3, n('E4'), 42)]),
                      (CELLO, 90, [(0, TPB * 3, n('D3'), 56)])], gain=0.11, length=2.2)
    # picking fruit: two soft piano notes
    sting('harvest', [(PIANO, 96, [(0, TPB * 2, n('A4'), 50), (q * 2, TPB * 2, n('D5'), 46)])], gain=0.08, length=1.3)
    # a plant is ready: one quiet piano note with a fifth
    sting('grown', [(PIANO, 90, [(0, TPB * 2, n('D5'), 40), (0, TPB * 2, n('A4'), 34)])], gain=0.055, length=1.3)
    # opening a panel: a very soft low piano note
    sting('open', [(PIANO, 70, [(0, TPB, n('A3'), 36)])], gain=0.035, length=0.6)

if __name__ == '__main__':
    garden(); stings()
