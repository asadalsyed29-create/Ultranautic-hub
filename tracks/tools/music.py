# Space Track Builder music and sounds: every note and every effect is a real recording, from the MuseScore General
# sample set (recorded instruments, drum kits and its recorded sound effects) played through fluidsynth.
# A seamless music loop, short stings, and the sound effects (clicks, snaps, the ship's wind and rail rattle).
# usage: python3 tools/music.py audio   (needs: pip mido, apt fluidsynth fluid-soundfont-gm, ffmpeg, numpy)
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
rnd = random.Random(1225)
hum = lambda k=10: int(rnd.gauss(0, k))
TRUMPET, TROMBONE, TUBA, BRASS, SPICC = 56, 57, 58, 61, 48
KICK, SIDE, SNARE, CHH, OHH, RIDE, CRASH, TOMLO, TOMHI, SHAKER, TAMB, RCYM = 36, 37, 38, 42, 46, 51, 49, 45, 50, 82, 54, 119

# ---------- the track music: driving and grown-up. short strings pushing eighths, low brass, piano, a real drum kit, E minor, 112 BPM ----------
def tracks():
    S = Song(112)
    # Em, C, G, D / Em, C, Am, B7sus-B7
    prog = [ch('E2', 'B2', 'E3', 'G3', 'B3'), ch('C2', 'G2', 'C3', 'E3', 'G3'), ch('G1', 'D2', 'B2', 'D3', 'G3'), ch('D2', 'A2', 'D3', 'F#3', 'A3'),
            ch('E2', 'B2', 'E3', 'G3', 'B3'), ch('C2', 'G2', 'C3', 'E3', 'G3'), ch('A1', 'E2', 'A2', 'C3', 'E3'), ch('B1', 'F#2', 'B2', 'D#3', 'A3')]
    vln, vla, vc, cb = S.part('vln', SPICC, 84, 76, 70), S.part('vla', SPICC, 76, 56, 70), S.part('vc', CELLO, 78, 48, 74), S.part('cb', CONTRA, 84, 64, 60)
    pno, hn, tbn, tpt, pad, timp = S.part('pno', PIANO, 82, 70, 76), S.part('hn', HORN, 70, 58, 92), S.part('tbn', TROMBONE, 60, 70, 80), S.part('tpt', TRUMPET, 52, 80, 92), S.part('pad', SLOWSTR, 56, 64, 100), S.part('timp', TIMP, 80, 64, 80)
    dr = S.part('dr', 0, 92, 64, 40, drums=True)
    BARS, TAIL = 32, 2
    e8 = TPB // 2
    mel = [('B4', 0, 3), ('A4', 3, 1), ('G4', 4, 2), ('E4', 6, 2), ('G4', 8, 3), ('A4', 11, 1), ('B4', 12, 4), ('D5', 16, 3), ('C5', 19, 1), ('B4', 20, 2), ('A4', 22, 2), ('G4', 24, 2), ('A4', 26, 2), ('F#4', 28, 4)]
    for b in range(BARS + TAIL):
        bb = b % BARS; c = prog[bb % 8]; t0 = b * BAR; sec = bb // 8  # 0 quiet, 1 builds, 2 full, 3 full with trumpets
        full = sec >= 2
        # strings: eighth notes pushing on the chord, accents on 1 and the and of 2
        for k in range(8):
            acc = 14 if k in (0, 3, 6) else 0
            if sec == 0 and k % 2: continue
            vln.append((t0 + k * e8 + hum(6), e8 - 40, c[4] + 12 if k % 4 != 2 else c[3] + 12, 52 + acc + sec * 5 + rnd.randint(-4, 4)))
            vla.append((t0 + k * e8 + hum(6), e8 - 40, c[3], 46 + acc + sec * 4 + rnd.randint(-4, 4)))
        vc.append((t0 + hum(8), BAR - 60, c[1] + 12, 58 + sec * 5)); cb.append((t0 + hum(8), BAR // 2, c[0] + 12, 66 + sec * 4)); cb.append((t0 + 3 * e8 + hum(8), BAR // 2 - e8, c[0] + 12, 56 + sec * 4))
        # piano: low octave on 1, a syncopated chord on the and of 2 and on 4
        pno.append((t0 + hum(8), BAR, c[0] + 12, 58)); pno.append((t0 + 3 * e8 + hum(8), e8 * 3, c[2] + 12, 46)); pno.append((t0 + 3 * e8 + hum(8), e8 * 3, c[3] + 12, 44)); pno.append((t0 + 3 * e8 + hum(8), e8 * 3, c[4] + 12, 44))
        pno.append((t0 + 6 * e8 + hum(8), e8 * 2, c[3] + 12, 42)); pno.append((t0 + 6 * e8 + hum(8), e8 * 2, c[4] + 12, 42))
        if sec >= 1: pad.append((t0 + abs(hum(20)), BAR + 60, c[2] + 12, 34 + sec * 4)); pad.append((t0 + abs(hum(20)), BAR + 60, c[4] + 12, 32 + sec * 4))
        # brass: low trombones on the chord in the full half, the horn tune over the top
        if full: tbn.append((t0 + hum(8), BAR - 80, c[1], 56)); tbn.append((t0 + hum(8), BAR - 80, c[2], 52))
        if bb % 2 == 0 and b < BARS: timp.append((t0, TPB, c[0] + (12 if c[0] < 40 else 0), 70 if full else 52))
        # drums: a quiet ride and side-stick to start, the full kit once it builds
        for k in range(8):
            if sec == 0: dr.append((t0 + k * e8 + hum(5), 60, SHAKER, 34 + (10 if k % 2 == 0 else 0)))
            else: dr.append((t0 + k * e8 + hum(5), 60, CHH if sec < 3 else RIDE, 44 + (12 if k % 2 == 0 else 0)))
        if sec >= 1:
            dr.append((t0 + hum(4), 80, KICK, 84)); dr.append((t0 + 5 * e8 + hum(4), 80, KICK, 70))
            dr.append((t0 + TPB + hum(4), 80, SNARE if full else SIDE, 72 if full else 60)); dr.append((t0 + 3 * TPB + hum(4), 80, SNARE if full else SIDE, 74 if full else 62))
        if bb % 8 == 7 and sec >= 1: # a fill into the next section
            for k, x in enumerate([TOMHI, TOMHI, TOMLO, TOMLO]): dr.append((t0 + 2 * TPB + k * e8 + hum(4), 80, x, 70 + k * 4))
        if bb % 8 == 0 and sec >= 1: dr.append((t0, 200, CRASH, 76))
    for sec in (2, 3):
        base = sec * 8 * BAR; inst = hn if sec == 2 else tpt
        for nn, at, d in mel:
            inst.append((base + at * TPB + hum(8), d * TPB - 40, n(nn), 68 if sec == 2 else 62))
            if sec == 3: hn.append((base + at * TPB + hum(8), d * TPB - 40, n(nn) - 12, 56))
    render('tracks', S, BARS * 4 * 60 / 112, TAIL * 4 * 60 / 112, gain=0.09)

# ---------- sound effects, all real recordings from the same sample set ----------
def fx(name, events, length, gain=0.12, bpm=120):
    """events: list of (prog or 'drum', at_ticks, dur_ticks, note, vel)"""
    S = Song(bpm); parts = {}
    for prog, at, d, x, v in events:
        key = str(prog)
        if key not in parts: parts[key] = S.part(key, 0 if prog == 'drum' else prog, 110, 64, 30, drums=prog == 'drum')
        parts[key].append((at, d, x, v))
    render(name, S, length, 0, gain)

def loop_fx(name, events, loopS, gain=0.12, bpm=120):
    S = Song(bpm); parts = {}
    for prog, at, d, x, v in events:
        key = str(prog)
        if key not in parts: parts[key] = S.part(key, 0 if prog == 'drum' else prog, 110, 64, 20, drums=prog == 'drum')
        parts[key].append((at, d, x, v))
    render(name, S, loopS, 0.25, gain)

SEASHORE, HELI, BREATH = 122, 125, 121
def sfx():
    q = TPB // 4
    fx('click', [('drum', 0, 60, 76, 70)], 0.35, 0.05)                                    # hi wood block
    fx('open', [('drum', 0, 60, 77, 60), ('drum', q, 60, 76, 40)], 0.45, 0.045)            # two wood blocks
    fx('take', [('drum', 0, 80, 75, 80), ('drum', q // 2, 80, 69, 60)], 0.45, 0.07)        # claves and a cabasa
    fx('snap', [('drum', 0, 60, SIDE, 110), ('drum', 0, 60, CHH, 70), ('drum', q // 3, 60, 75, 70)], 0.5, 0.1)   # side stick, hi-hat, claves: a clack
    fx('remove', [('drum', 0, 60, 77, 90), ('drum', q // 2, 60, SIDE, 70)], 0.45, 0.08)
    fx('portal', [(RCYM, 0, TPB * 2, 60, 110), ('drum', TPB * 2 - 20, 200, 52, 60)], 2.0, 0.12)  # a reverse cymbal into a soft china
    fx('spawn', [(TIMP, 0, TPB, 40, 100), (TIMP, q, TPB, 47, 80), ('drum', 0, 300, 55, 70)], 1.6, 0.12)
    fx('boost', [(RCYM, 0, TPB, 66, 120), ('drum', TPB - 40, 120, KICK, 120), ('drum', TPB - 40, 200, CRASH, 90)], 1.6, 0.13, bpm=220)
    fx('brake', [('drum', 0, 400, 71, 90), ('drum', 0, 400, 72, 70)], 0.9, 0.08)           # whistles: a short squeal
    fx('jump', [('drum', 0, 60, 63, 70)], 0.4, 0.06)                                         # open high conga
    fx('land', [('drum', 0, 80, KICK, 80), ('drum', 0, 80, 64, 50)], 0.45, 0.08)
    # loops: wind (recorded surf, pitched by speed in the game), the rail rattle (side-stick and hi-hat clacks of the rail joints), rolling
    loop_fx('wind', [(SEASHORE, 0, TPB * 20, 48, 110), (BREATH, 0, TPB * 20, 60, 60)], 8.0, 0.1, bpm=120)
    ev = []
    for k in range(32):
        at = k * TPB // 2; ev.append(('drum', at + hum(6), 60, SIDE, 70 + rnd.randint(-12, 10))); ev.append(('drum', at + TPB // 8 + hum(6), 60, CHH, 40 + rnd.randint(-10, 10)))
        if k % 4 == 2: ev.append(('drum', at + TPB // 5, 60, SHAKER, 40))
    loop_fx('rattle', ev, 8.0, 0.09, bpm=120)
    loop_fx('roll', [(SEASHORE, 0, TPB * 20, 36, 90)], 8.0, 0.07, bpm=120)

if __name__ == '__main__':
    tracks(); sfx()
