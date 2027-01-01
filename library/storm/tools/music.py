# Storm Tamer music: every note is a real recorded instrument from the MuseScore General sample set (strings,
# brass, timpani, a real drum kit) played through fluidsynth. No synth sounds.
# A driving storm loop, a calm loop for the end, and two short stings (growing, winning).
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
TRUMPET, TROMBONE, TUBA, VIOLIN, VIOLA = 56, 57, 58, 40, 41
E8 = TPB // 2

def storm():
    # D minor, 116 bpm, 32 bars: low strings drive in eighths, tremolo strings hold the chords, horns and trombones
    # carry the tune, timpani and a real kit push it on
    s = Song(116); bars = 32
    prog = [ch('D2', 'A2', 'D3', 'F3'), ch('Bb1', 'F2', 'Bb2', 'D3'), ch('C2', 'G2', 'C3', 'E3'), ch('A1', 'E2', 'A2', 'C#3')]
    cel = s.part('cello', CELLO, 112, 52, 40); cb = s.part('bass', CONTRA, 104, 64, 40); tr = s.part('trem', TREM, 78, 76, 70)
    hn = s.part('horns', HORN, 100, 44, 70); tb = s.part('bones', TROMBONE, 88, 84, 60); vn = s.part('violins', VIOLIN, 86, 30, 70)
    tp = s.part('timp', TIMP, 110, 64, 50); dr = s.part('kit', 0, 96, 64, 40, drums=True)
    for b in range(bars):
        c = prog[(b // 2) % 4]; t0 = b * BAR; root = c[0]
        pat = [0, 0, 12, 0, 7, 0, 12, 10] if b % 2 == 0 else [0, 0, 12, 0, 3, 5, 7, 12]
        for i, iv in enumerate(pat):
            acc = 100 if i in (0, 3, 6) else 74
            cel.append((t0 + i * E8, E8 * 0.7, root + 12 + iv, acc)); cb.append((t0 + i * E8, E8 * 0.7, root + iv * (i in (0, 3, 6)), acc - 6))
        if b % 2 == 0:
            for x in c[1:]: tr.append((t0, BAR * 2 - 60, x + 12, 70))
        tp.append((t0, E8, root + 12 if root + 12 >= 40 else root + 24, 110)); tp.append((t0 + 3 * E8, E8, root + 12 if root + 12 >= 40 else root + 24, 88)); tp.append((t0 + 6 * E8, E8, root + 19 if root + 19 >= 40 else root + 31, 96))
        if b >= 4:
            for i in range(8): dr.append((t0 + i * E8, 60, 42, 70 if i % 2 else 92))
            dr.append((t0, 120, 36, 112)); dr.append((t0 + 3 * E8, 120, 36, 96)); dr.append((t0 + 4 * E8, 120, 38, 104)); dr.append((t0 + 6 * E8, 120, 36, 100))
            if b % 8 == 7: [dr.append((t0 + 4 * E8 + i * E8 // 2, 60, 38, 80 + i * 6)) for i in range(8)]; dr.append((t0 + BAR, 400, 49, 110))
    # the tune: two 8-bar phrases on horns, the answer on trombones, violins soar over the second half
    A = [('D4', 2), ('F4', 1), ('A4', 1), ('G4', 3), ('F4', 1), ('E4', 2), ('F4', 1), ('G4', 1), ('A4', 4), ('Bb4', 2), ('A4', 1), ('G4', 1), ('F4', 2), ('E4', 2), ('D4', 3), ('E4', 1), ('C#4', 4)]
    B = [('A4', 2), ('C5', 1), ('D5', 1), ('C5', 3), ('Bb4', 1), ('A4', 2), ('G4', 1), ('F4', 1), ('E4', 4), ('F4', 2), ('G4', 1), ('A4', 1), ('Bb4', 2), ('G4', 2), ('A4', 4), ('A4', 4)]
    def tune(part, notes, start, oct=0, vel=96):
        t = start
        for nn, d in notes: part.append((t, d * TPB - 40, n(nn) + oct, vel)); t += d * TPB
    tune(hn, A, 8 * BAR); tune(tb, A, 8 * BAR, -12, 80); tune(hn, B, 16 * BAR); tune(vn, B, 16 * BAR, 12, 84); tune(hn, A, 24 * BAR, 0, 100); tune(vn, A, 24 * BAR, 12, 88); tune(tb, A, 24 * BAR, -12, 86)
    render('storm', s, bars * BAR / TPB * 60 / 116, 2.5, 0.095)

def calm():
    # after the storm: D major, slow strings, harp and a solo horn, 16 bars
    s = Song(72); bars = 16
    prog = [ch('D3', 'A3', 'D4', 'F#4'), ch('B2', 'F#3', 'B3', 'D4'), ch('G2', 'D3', 'G3', 'B3'), ch('A2', 'E3', 'A3', 'C#4')]
    st = s.part('str', SLOWSTR, 82, 64, 80); hp = s.part('harp', HARP, 80, 40, 80); hn = s.part('horn', HORN, 86, 80, 80); cb = s.part('cb', CONTRA, 80, 64, 70)
    for b in range(bars):
        c = prog[b % 4]; t0 = b * BAR
        for x in c: st.append((t0, BAR - 30, x, 64))
        cb.append((t0, BAR - 30, c[0] - 12, 70))
        for i, x in enumerate(c + [c[1] + 12, c[2] + 12, c[3] + 12, c[2] + 12]): hp.append((t0 + i * E8, TPB * 2, x + 12, 60 + (i == 0) * 14))
    mel = [('F#4', 3), ('E4', 1), ('D4', 4), ('D4', 2), ('E4', 1), ('F#4', 1), ('G4', 4), ('B4', 3), ('A4', 1), ('G4', 2), ('F#4', 2), ('E4', 8)]
    t = 4 * BAR
    for nn, d in mel: hn.append((t, d * TPB - 40, n(nn), 78)); t += d * TPB
    render('end', s, bars * BAR / TPB * 60 / 72, 3.0, 0.08)

def stings():
    s = Song(120); hn = s.part('h', HORN, 110, 50, 60); tb = s.part('t', TRUMPET, 96, 78, 60); tp = s.part('k', TIMP, 112, 64, 50); st = s.part('s', STRINGS, 90, 64, 70)
    for i, x in enumerate(ch('D4', 'F4', 'A4')): hn.append((i * E8, E8 - 20 if i < 2 else TPB * 3, x, 100))
    for x in ch('A4', 'D5'): tb.append((2 * E8, TPB * 3, x, 96))
    tp.append((0, E8, n('D3'), 100)); tp.append((2 * E8, TPB * 2, n('A2'), 120)); [st.append((2 * E8, TPB * 3, x, 86)) for x in ch('D3', 'A3', 'D4', 'F4')]
    render('grow', s, 2.0, 0, 0.11)
    s = Song(96); hn = s.part('h', HORN, 110, 50, 70); tb = s.part('t', TRUMPET, 100, 78, 70); tp = s.part('k', TIMP, 112, 64, 60); st = s.part('s', STRINGS, 96, 64, 80); cy = s.part('c', 0, 100, 64, 60, drums=True)
    seq = [('A3', 'D4', 'F4'), ('Bb3', 'D4', 'G4'), ('C4', 'E4', 'A4'), ('D4', 'F#4', 'A4', 'D5')]
    for i, c in enumerate(seq):
        t = i * TPB * (1 if i < 3 else 1); d = TPB - 20 if i < 3 else TPB * 5
        for x in c: hn.append((t, d, n(x), 104)); st.append((t, d, n(x) - 12, 90))
        tp.append((t, TPB // 2, n('D3') if i % 2 == 0 else n('A2'), 104))
    for x in ch('D5', 'F#5', 'A5'): tb.append((3 * TPB, TPB * 5, x, 100))
    cy.append((3 * TPB, 800, 49, 110)); tp.extend([(3 * TPB + i * 60, 60, n('D3'), 70 + i * 2) for i in range(16)])
    render('done', s, 5.5, 0, 0.11)

storm(); calm(); stings()
