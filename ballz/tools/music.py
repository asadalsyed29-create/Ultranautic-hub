# Ballz music and note sounds: every note is a real recorded instrument from the MuseScore General sample set
# (piano, marimba, harp, music box, strings, pizzicato, cello, bass) played through fluidsynth. No synth sounds.
# usage: SF=/tmp/sf/MuseScore_General.sf2 python3 tools/music.py audio   (needs: pip mido, apt fluidsynth, ffmpeg, numpy)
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
rnd = random.Random(101)
hum = lambda k=10: int(rnd.gauss(0, k))
MARIMBA, MUSICBOX, VIBES = 12, 10, 11
# bounce-note instruments (General MIDI numbers in the MuseScore General sample set)
INSTR = [('n_piano', 0), ('n_marimba', 12), ('n_harp', 46), ('n_musicbox', 10), ('n_xylo', 13), ('n_glock', 9), ('n_vibes', 11), ('n_celesta', 8),
         ('n_guitar', 24), ('n_pizz', 45), ('n_koto', 107), ('n_kalimba', 108), ('n_steeldrum', 114), ('n_bells', 14), ('n_dulcimer', 15), ('n_timpani', 47)]

# ---------- note banks: one file per instrument, a note every 1.2 s from C3 to C6 in whole tones ----------
NOTE_LO, NOTE_HI, NOTE_STEP, SLOT = 48, 84, 2, 1.2
def bank(name, prog, vel=88):
    S = Song(60); p = S.part('x', prog, 110, 64, 40)
    for i, x in enumerate(range(NOTE_LO, NOTE_HI + 1, NOTE_STEP)):
        p.append((int(i * SLOT * TPB), int(TPB * 0.9), x, vel))
    cnt = len(range(NOTE_LO, NOTE_HI + 1, NOTE_STEP))
    mp = os.path.join(OUT, name + '.mid'); S.midi(mp); wv = os.path.join(OUT, name + '.raw.wav')
    subprocess.run(['fluidsynth', '-ni', '-g', '0.7', '-r', '44100', '-F', wv, '-o', 'synth.reverb.active=0', '-o', 'synth.chorus.active=0', SF, mp], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    w = wave.open(wv); sr = w.getframerate(); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).astype(np.float32) / 32768; w.close()
    L = int(cnt * SLOT * sr); a = np.pad(a, ((0, max(0, L - len(a))), (0, 0)))[:L].copy()
    fo = int(0.25 * sr)
    for i in range(cnt):  # every note fades out before the next slot so none bleeds into the next
        e = int((i + 1) * SLOT * sr); a[e - fo:e] *= np.linspace(1, 0, fo)[:, None]
    a *= 0.85 / max(1e-6, np.abs(a).max())
    wo = os.path.join(OUT, name + '.wav'); w = wave.open(wo, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((a * 32767).astype(np.int16).tobytes()); w.close()
    subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', wo, '-ac', '1', '-b:a', '64k', os.path.join(OUT, name + '.mp3')], check=True)
    os.remove(wv); os.remove(wo); os.remove(mp); print(name, cnt, 'notes')

# ---------- menu: the setup screen. a light piano waltz-feel over soft strings and pizzicato bass, F major, 92 BPM ----------
def menu():
    S = Song(92)
    pno, strs, pz, mb = S.part('pno', PIANO, 90, 60, 70), S.part('str', SLOWSTR, 56, 70, 96), S.part('pz', PIZZ, 80, 50, 60), S.part('mb', MARIMBA, 64, 84, 60)
    # Fmaj7, Dm7, Bbmaj7, C(sus4 -> C), Am7, Dm7, Gm7, C7
    prog = [ch('F2', 'C3', 'A3', 'E4', 'C4'), ch('D2', 'A2', 'F3', 'C4', 'A3'), ch('A#1', 'F2', 'D3', 'A3', 'F3'), ch('C2', 'G2', 'E3', 'G3', 'C4'),
            ch('A1', 'E2', 'C3', 'G3', 'E3'), ch('D2', 'A2', 'F3', 'C4', 'A3'), ch('G1', 'D2', 'A#2', 'F3', 'D3'), ch('C2', 'G2', 'E3', 'A#3', 'G3')]
    mel = [('C5', 0, 1), ('A4', 1, 1), ('C5', 2, 1), ('F5', 3, 3), ('E5', 6, 1), ('D5', 7, 1), ('C5', 8, 2), ('A4', 10, 1), ('A#4', 11, 1), ('C5', 12, 4),
           ('D5', 16, 1), ('C5', 17, 1), ('A4', 18, 1), ('G4', 19, 3), ('A4', 22, 1), ('A#4', 23, 1), ('D5', 24, 2), ('C5', 26, 1), ('A#4', 27, 1), ('G4', 28, 4)]
    BARS, TAIL = 24, 2
    for b in range(BARS + TAIL):
        bb = b % BARS; c = prog[bb % 8]; t0 = b * BAR; sec = bb // 8
        for j in (2, 3): strs.append((t0 + abs(hum(24)), BAR + 60, c[j] + 12, 34 + sec * 4))
        pz.append((t0 + hum(6), TPB, c[0] + 12, 70)); pz.append((t0 + 2 * TPB + hum(6), TPB, c[1] + 12, 58))
        # piano left hand off-beats, a little uneven like a person
        for k in (1, 3):
            for j in (2, 3, 4): pno.append((t0 + k * TPB + hum(10), TPB - 40, c[j], 34 + rnd.randint(-5, 5)))
        if sec == 2:
            for k in range(8): mb.append((t0 + k * TPB // 2 + hum(8), TPB // 2, c[(2, 4, 3, 4)[k % 4]] + 12, 40 + rnd.randint(-6, 6)))
    for sec, inst, v, sh in ((0, pno, 58, 0), (1, pno, 62, 0), (2, strs, 50, 0)):
        base = sec * 8 * BAR
        for nn, at, d in mel: inst.append((base + at * TPB + hum(10), d * TPB - 40, n(nn) + sh, v + rnd.randint(-4, 4)))
    render('menu', S, BARS * 4 * 60 / 92, TAIL * 4 * 60 / 92, gain=0.075)

# ---------- sim: while the balls run. steady pizzicato and music box over a slow string bed, A minor, 100 BPM ----------
def sim():
    S = Song(100)
    pz, mbx, strs, vc, pno = S.part('pz', PIZZ, 82, 58, 60), S.part('mbx', MUSICBOX, 60, 80, 80), S.part('str', SLOWSTR, 52, 64, 100), S.part('vc', CELLO, 66, 44, 80), S.part('pno', PIANO, 70, 66, 80)
    prog = [ch('A1', 'E2', 'A2', 'C3', 'E3'), ch('F1', 'C2', 'A2', 'C3', 'F3'), ch('C2', 'G2', 'C3', 'E3', 'G3'), ch('G1', 'D2', 'B2', 'D3', 'G3')]
    BARS, TAIL = 16, 2
    for b in range(BARS + TAIL):
        bb = b % BARS; c = prog[bb % 4]; t0 = b * BAR; sec = bb // 4
        for k in range(8): pz.append((t0 + k * TPB // 2 + hum(6), TPB // 2, c[(0, 2, 3, 4, 1, 2, 3, 2)[k]] + 12, 58 + (8 if k == 0 else 0) + rnd.randint(-4, 4)))
        for j in (2, 3, 4): strs.append((t0 + abs(hum(24)), BAR + 60, c[j] + 12, 30 + sec * 3))
        if sec >= 1: vc.append((t0 + hum(8), BAR, c[0] + 12, 52))
        if sec >= 2:
            for k, j in enumerate((4, 3, 4, 2)): mbx.append((t0 + k * TPB + hum(8), TPB, c[j] + 24, 44 + rnd.randint(-5, 5)))
        if sec == 3 and bb % 2 == 1: pno.append((t0 + 2 * TPB + hum(10), TPB * 2, c[4] + 24, 46))
    render('sim', S, BARS * 4 * 60 / 100, TAIL * 4 * 60 / 100, gain=0.07)

if __name__ == '__main__':
    only = set(sys.argv[2:]); W = lambda k: not only or k in only
    for k, p in INSTR:
        if W(k): bank(k, p)
    if W('menu'): menu()
    if W('sim'): sim()
