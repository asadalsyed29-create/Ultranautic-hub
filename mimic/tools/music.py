# Mimic Planets music: every note is a real recorded instrument from the MuseScore General sample set
# (piano, strings, cello, double bass, horn, timpani) played through fluidsynth. No synth sounds.
# Three seamless loops (space, stalking, the brain network) and short stings.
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
rnd = random.Random(2512)
hum = lambda k=10: int(rnd.gauss(0, k))
CHOIRV = 48  # was the choir: the user heard it as voices, so those lines are played on strings now

# ---------- space: slow and wide, a lonely piano over strings, D dorian, 66 BPM ----------
def space():
    S = Song(66)
    # Dm9, Bbmaj7, F/A, C, Dm, Gm7, Bb, A(sus)
    prog = [ch('D2', 'A2', 'F3', 'C4', 'E4'), ch('A#1', 'F2', 'D3', 'A3', 'C4'), ch('A1', 'F2', 'C3', 'A3', 'C4'), ch('C2', 'G2', 'E3', 'G3', 'C4'),
            ch('D2', 'A2', 'D3', 'F3', 'A3'), ch('G1', 'D2', 'A#2', 'F3', 'A3'), ch('A#1', 'F2', 'D3', 'F3', 'A#3'), ch('A1', 'E2', 'A2', 'D3', 'E3')]
    pno, strs, vc, cb, hn, ch_ = S.part('pno', PIANO, 86, 66, 90), S.part('str', SLOWSTR, 62, 64, 104), S.part('vc', CELLO, 70, 44, 90), S.part('cb', CONTRA, 76, 72, 80), S.part('hn', HORN, 60, 80, 100), S.part('ch', CHOIRV, 46, 56, 110)
    BARS, TAIL = 32, 3
    mel = [('A4', 0, 2), ('C5', 2, 1), ('D5', 3, 3), ('E5', 6, 1), ('F5', 7, 1), ('E5', 8, 3), ('C5', 11, 1), ('D5', 12, 4),
           ('F5', 16, 2), ('E5', 18, 1), ('D5', 19, 1), ('C5', 20, 3), ('A4', 23, 1), ('A#4', 24, 3), ('A4', 27, 1), ('E4', 28, 4)]
    for b in range(BARS + TAIL):
        bb = b % BARS; c = prog[bb % 8]; t0 = b * BAR; sec = bb // 8
        strs.append((t0 + abs(hum(30)), BAR + 80, c[2] + 12, 40 + sec * 4)); strs.append((t0 + abs(hum(30)), BAR + 80, c[3] + 12, 36 + sec * 4)); strs.append((t0 + abs(hum(30)), BAR + 80, c[4] + 12, 34 + sec * 4))
        cb.append((t0 + hum(8), BAR + 40, c[0] + 12, 52 + sec * 3))
        if sec >= 1: vc.append((t0 + hum(10), BAR * 2 // 2, c[1] + 12, 50 + sec * 3))
        # piano: broken chord in eighths, slow and uneven like a person playing
        pat = [0, 2, 3, 4, 3, 2, 4, 3] if bb % 2 == 0 else [0, 2, 4, 3, 4, 2, 3, 1]
        for k, j in enumerate(pat):
            if sec == 0 and k % 2 and k > 4: continue
            pno.append((t0 + k * TPB // 2 + hum(14), TPB * 2, c[j] + 12 + (12 if j >= 3 and sec >= 2 else 0), 38 + rnd.randint(-6, 6) + (10 if k == 0 else 0)))
        if sec >= 2: ch_.append((t0 + abs(hum(20)), BAR + 60, c[2] + 24, 34)); ch_.append((t0 + abs(hum(20)), BAR + 60, c[4] + 12, 32))
    for sec, inst, v in ((1, pno, 56), (2, hn, 62), (3, strs, 64)):
        base = sec * 8 * BAR
        for nn, at, d in mel:
            inst.append((base + at * TPB + hum(10), d * TPB - 30, n(nn) + (0 if inst is not strs else 12), v))
    render('space', S, BARS * 4 * 60 / 66, TAIL * 4 * 60 / 66, gain=0.08)

# ---------- stalk: when a mimic's eyes are open. low tremolo strings, a slow heartbeat on timpani, D minor, 72 BPM ----------
def stalk():
    S = Song(72)
    trem, cb, timp, vc, hn, pno = S.part('trem', TREM, 74, 64, 90), S.part('cb', PIZZ, 84, 70, 60), S.part('timp', TIMP, 92, 64, 60), S.part('vc', CELLO, 72, 46, 80), S.part('hn', HORN, 56, 84, 100), S.part('pno', PIANO, 74, 60, 90)
    prog = [ch('D2', 'A2', 'D3', 'F3'), ch('D#2', 'A#2', 'D#3', 'G3'), ch('D2', 'A2', 'D3', 'F3'), ch('C#2', 'A2', 'C#3', 'E3')]
    BARS, TAIL = 16, 2
    for b in range(BARS + TAIL):
        bb = b % BARS; c = prog[bb % 4]; t0 = b * BAR
        trem.append((t0 + hum(6), BAR + 40, c[2], 50 + (bb % 8) * 2)); trem.append((t0 + hum(6), BAR + 40, c[3], 46 + (bb % 8) * 2))
        for k in (0, 1):  # lub-dub
            timp.append((t0 + k * 2 * TPB + hum(4), TPB, n('D2'), 74)); timp.append((t0 + k * 2 * TPB + TPB // 3 + hum(4), TPB, n('D2'), 56))
        cb.append((t0 + TPB * 3 + hum(6), TPB, c[0] + 12, 66))
        if bb >= 8: vc.append((t0 + hum(10), BAR, c[1] + 12, 56))
        if bb % 4 == 3: pno.append((t0 + TPB * 2 + hum(10), TPB * 2, n('A#5') if bb % 8 == 3 else n('G#5'), 44))
        if bb in (11, 15): hn.append((t0 + hum(10), BAR, n('A#3') if bb == 11 else n('A3'), 58))
    render('stalk', S, BARS * 4 * 60 / 72, TAIL * 4 * 60 / 72, gain=0.08)

# ---------- brain: inside the brain network. far strings and a slow piano, cello underneath, 58 BPM ----------
def brain():
    S = Song(58)
    pno, ch_, vc, strs, cb = S.part('pno', PIANO, 80, 70, 110), S.part('ch', CHOIRV, 56, 50, 120), S.part('vc', CELLO, 66, 40, 100), S.part('str', SLOWSTR, 54, 80, 110), S.part('cb', CONTRA, 66, 64, 90)
    prog = [ch('E2', 'B2', 'G3', 'B3', 'F#4'), ch('C2', 'G2', 'E3', 'B3', 'D4'), ch('A1', 'E2', 'C3', 'G3', 'B3'), ch('B1', 'F#2', 'D#3', 'A3', 'B3')]
    BARS, TAIL = 16, 3
    for b in range(BARS + TAIL):
        bb = b % BARS; c = prog[bb % 4]; t0 = b * BAR
        ch_.append((t0 + abs(hum(30)), BAR + 100, c[2] + 12, 40)); ch_.append((t0 + abs(hum(30)), BAR + 100, c[3] + 12, 36))
        cb.append((t0 + hum(8), BAR + 40, c[0] + 12, 48)); strs.append((t0 + abs(hum(30)), BAR + 80, c[4] + 12, 30 + (bb // 4) * 3))
        if bb >= 4: vc.append((t0 + hum(10), BAR, c[1] + 12, 46))
        for k, j in enumerate([4, 3, 2, 3]):
            pno.append((t0 + k * TPB + hum(16), TPB * 3, c[j] + 24, 34 + rnd.randint(-6, 6)))
    render('brain', S, BARS * 4 * 60 / 58, TAIL * 4 * 60 / 58, gain=0.075)

# ---------- stings ----------
def sting(name, parts, gain=0.1, bpm=60):
    S = Song(bpm); P = {}
    for prog, at, d, x, v in parts:
        if prog not in P: P[prog] = S.part(str(prog), prog, 100, 64, 90)
        P[prog].append((at, d, x, v))
    render(name, S, max(at + d for _, at, d, _, _ in parts) / TPB * 60 / bpm, 0, gain)

def stings():
    T = TPB
    # tamed: a warm D major arrival, strings, horn and piano
    sting('tamed', [(SLOWSTR, 0, T * 6, x, 60) for x in ch('D3', 'A3', 'F#4', 'A4', 'D5')] + [(HORN, T, T * 5, n('F#4'), 66), (HORN, T, T * 5, n('A3'), 60), (CONTRA, 0, T * 6, n('D2'), 70)]
          + [(PIANO, k * T // 2, T * 4, x, 60 - k * 3) for k, x in enumerate(ch('D4', 'F#4', 'A4', 'D5', 'F#5', 'A5'))], 0.1)
    # eaten: low brass cluster and a timpani roll falling quiet
    sting('chomp', [(TIMP, k * T // 8, T // 4, n('D2'), 100 - k * 4) for k in range(14)] + [(57, 0, T * 4, x, 90) for x in ch('D2', 'D#2', 'A2')] + [(CONTRA, 0, T * 4, n('D1') + 12, 90)], 0.12)
    # a seal cut: plucked strings and a low piano note
    sting('seal', [(PIZZ, 0, T, n('D3'), 90), (PIZZ, T // 2, T, n('A3'), 80), (PIANO, 0, T * 3, n('D2'), 70), (PIANO, 0, T * 3, n('A2'), 60)], 0.09)
    # all seals cut, the hatch is open
    sting('open', [(PIZZ, 0, T, n('D3'), 90), (PIZZ, T // 2, T, n('F3'), 86), (PIZZ, T, T, n('A3'), 86), (SLOWSTR, T * 3 // 2, T * 4, n('D4'), 64), (SLOWSTR, T * 3 // 2, T * 4, n('A4'), 60), (HORN, T * 3 // 2, T * 4, n('D3'), 64)], 0.09)
    # wrong node: a low cello stab and piano cluster
    sting('jolt', [(CELLO, 0, T, n('C#2') + 12, 100), (PIANO, 0, T, n('C2'), 90), (PIANO, 0, T, n('C#2'), 90)], 0.09)
    # upgrade at a base
    sting('reward', [(PIANO, k * T // 3, T * 3, x, 64) for k, x in enumerate(ch('A4', 'D5', 'E5', 'F#5', 'A5'))] + [(SLOWSTR, 0, T * 3, n('D4'), 50), (SLOWSTR, 0, T * 3, n('F#4'), 50)], 0.08)
    # the megabase: full orchestra
    sting('megabase', [(SLOWSTR, 0, T * 10, x, 70) for x in ch('D3', 'A3', 'D4', 'F#4', 'A4', 'D5')] + [(HORN, T, T * 9, x, 74) for x in ch('D3', 'A3', 'F#4')] + [(57, T, T * 9, n('D2'), 70), (TIMP, 0, T, n('D2'), 110), (TIMP, T * 2, T, n('A1') + 12, 90), (CHOIRV, T * 2, T * 8, n('A4'), 64), (CHOIRV, T * 2, T * 8, n('D5'), 60)], 0.11)

if __name__ == '__main__':
    space(); stalk(); brain(); stings()
