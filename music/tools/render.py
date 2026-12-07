"""Render recorded-instrument sample sets for Nautic Music from MuseScore_General.sf2 (MIT) and Salamander piano (CC-BY 3.0).
usage: python3 render.py OUTDIR [set ...]"""
import struct, subprocess, sys, os, json, wave, math
import numpy as np

SF2 = '/home/user/sf/MuseScore_General.sf2'
SR = 44100
GRID = list(range(21, 109, 3))

# name: (bank, program, lo, hi, kind, hold)   kind: d = decays (one-shot), s = sustained (looped)
SETS = {
  'grand_bright': (0, 1, 21, 108, 'd', 9), 'honky': (0, 3, 21, 108, 'd', 8), 'egrand': (0, 2, 21, 108, 'd', 8), 'grand_mellow': (8, 0, 21, 108, 'd', 9),
  'tine': (0, 4, 27, 102, 'd', 7), 'fm_ep': (0, 5, 27, 102, 'd', 7), 'tine_det': (8, 4, 27, 102, 'd', 7), 'clav': (0, 7, 33, 96, 'd', 3),
  'harpsichord': (0, 6, 27, 93, 'd', 5), 'harpsi2': (8, 6, 27, 93, 'd', 5),
  'celesta': (0, 8, 54, 108, 'd', 4), 'glock': (0, 9, 66, 108, 'd', 4), 'musicbox': (0, 10, 54, 108, 'd', 4), 'vibes': (0, 11, 48, 93, 'd', 6),
  'marimba': (0, 12, 33, 96, 'd', 3), 'xylo': (0, 13, 54, 108, 'd', 2.5), 'tubular': (0, 14, 45, 84, 'd', 8), 'churchbell': (8, 14, 36, 84, 'd', 9),
  'dulcimer': (0, 15, 42, 96, 'd', 5), 'steeldrum': (0, 114, 48, 90, 'd', 3), 'kalimba': (0, 108, 45, 96, 'd', 3), 'timpani': (0, 47, 33, 63, 'd', 4),
  'tinkerbell': (0, 112, 66, 108, 'd', 4), 'taiko': (0, 116, 33, 66, 'd', 3), 'melotom': (0, 117, 33, 72, 'd', 2), 'woodblock': (0, 115, 48, 96, 'd', 1),
  'nylon': (0, 24, 39, 90, 'd', 5), 'steel': (0, 25, 39, 90, 'd', 5), 'jazzgtr': (0, 26, 39, 90, 'd', 4), 'cleangtr': (0, 27, 39, 90, 'd', 5),
  'mutegtr': (0, 28, 39, 84, 'd', 1.2), 'odgtr': (0, 29, 39, 90, 's', 3.5), 'distgtr': (0, 30, 39, 90, 's', 3.5), 'harmonics': (0, 31, 51, 96, 'd', 3),
  'gtr12': (8, 25, 39, 90, 'd', 5), 'hawaiian': (8, 26, 39, 90, 'd', 5), 'funkgtr': (8, 28, 39, 90, 'd', 2), 'uke': (8, 24, 57, 90, 'd', 3), 'mandolin': (16, 25, 54, 93, 'd', 3),
  'acbass': (0, 32, 24, 69, 'd', 4), 'fingerbass': (0, 33, 24, 69, 'd', 4), 'pickbass': (0, 34, 24, 69, 'd', 4), 'fretless': (0, 35, 24, 69, 'd', 4),
  'slapbass': (0, 36, 24, 69, 'd', 3), 'popbass': (0, 37, 24, 69, 'd', 3),
  'harp': (0, 46, 24, 102, 'd', 5), 'pizz': (0, 45, 30, 96, 'd', 1.5), 'cellopizz': (40, 45, 30, 72, 'd', 1.5),
  'sitar': (0, 104, 45, 87, 'd', 5), 'banjo': (0, 105, 45, 87, 'd', 3), 'shamisen': (0, 106, 45, 87, 'd', 3), 'koto': (0, 107, 45, 93, 'd', 4), 'taisho': (8, 107, 45, 93, 'd', 4),
  'drawbar': (0, 16, 30, 99, 's', 3), 'percorgan': (0, 17, 30, 99, 's', 3), 'rockorgan': (0, 18, 30, 99, 's', 3), 'church': (0, 19, 24, 99, 's', 3.5),
  'church2': (8, 19, 24, 99, 's', 3.5), 'reedorgan': (0, 20, 30, 99, 's', 3), 'detorgan': (8, 16, 30, 99, 's', 3),
  'accordion': (0, 21, 36, 93, 's', 3), 'accordion_it': (8, 21, 36, 93, 's', 3), 'harmonica': (0, 22, 54, 96, 's', 3), 'bandoneon': (0, 23, 36, 93, 's', 3),
  'violin': (0, 40, 54, 102, 's', 3.5), 'viola': (0, 41, 48, 90, 's', 3.5), 'cello': (0, 42, 33, 78, 's', 3.5), 'contrabass': (0, 43, 24, 63, 's', 3.5),
  'strtrem': (0, 44, 27, 99, 's', 3.5), 'strfast': (0, 48, 27, 99, 's', 3.5), 'strslow': (0, 49, 27, 99, 's', 4), 'vlnslow': (20, 49, 54, 102, 's', 4),
  'vlaslow': (30, 49, 48, 90, 's', 4), 'vcslow': (40, 49, 33, 78, 's', 4), 'cbslow': (50, 49, 24, 63, 's', 4), 'slowviolin': (8, 40, 54, 102, 's', 4), 'fiddle': (0, 110, 54, 99, 's', 3.5),
  'choir': (0, 52, 36, 87, 's', 4), 'oohs': (0, 53, 36, 87, 's', 4),
  'trumpet': (0, 56, 51, 87, 's', 3), 'trombone': (0, 57, 36, 75, 's', 3), 'tuba': (0, 58, 24, 60, 's', 3), 'mutetpt': (0, 59, 51, 87, 's', 3),
  'horns': (0, 60, 33, 78, 's', 3.5), 'brass': (0, 61, 33, 84, 's', 3), 'brass2': (8, 61, 33, 84, 's', 3),
  'sopsax': (0, 64, 54, 90, 's', 3), 'altosax': (0, 65, 48, 84, 's', 3), 'tenorsax': (0, 66, 42, 78, 's', 3), 'barisax': (0, 67, 33, 72, 's', 3),
  'oboe': (0, 68, 57, 93, 's', 3), 'ehorn': (0, 69, 51, 84, 's', 3), 'bassoon': (0, 70, 33, 75, 's', 3), 'clarinet': (0, 71, 48, 93, 's', 3),
  'piccolo': (0, 72, 72, 108, 's', 3), 'flute': (0, 73, 57, 99, 's', 3), 'recorder': (0, 74, 57, 99, 's', 3), 'panflute': (0, 75, 54, 96, 's', 3),
  'bottle': (0, 76, 54, 96, 's', 3), 'shakuhachi': (0, 77, 51, 90, 's', 3), 'whistle': (0, 78, 66, 102, 's', 3), 'ocarina': (0, 79, 57, 93, 's', 3),
  'bagpipe': (0, 109, 54, 84, 's', 3), 'shenai': (0, 111, 57, 93, 's', 3),
}
# drum kits: name -> sf2 kit program (bank 128)
KITS = {'standard': 0, 'standard1': 1, 'standard2': 2, 'standard3': 3, 'standard4': 4, 'standard5': 5, 'room': 8, 'room1': 9, 'room2': 10,
        'power': 16, 'power1': 17, 'electronic': 24, 'tr808': 25, 'jazz': 32, 'jazz1': 33, 'brush': 40, 'brush1': 41, 'orchestra': 48}
DRUM_NOTES = [36, 38, 37, 39, 42, 46, 41, 45, 48, 49, 51, 56, 70, 54, 64, 63]
FX = {'seashore': (0, 122, 60, 60, 'd', 6), 'birds': (0, 123, 60, 84, 'd', 2)}

def vlq(n):
    b = [n & 0x7f]; n >>= 7
    while n: b.insert(0, (n & 0x7f) | 0x80); n >>= 7
    return bytes(b)

def midi(events):  # events: (time_s, bytes)
    events.sort(key=lambda e: e[0]); out = b''; last = 0
    for t, ev in events:
        tk = int(round(t * 960)); out += vlq(tk - last) + ev; last = tk
    out += b'\x00\xff\x2f\x00'
    return b'MThd' + struct.pack('>IHHH', 6, 0, 1, 480) + b'MTrk' + struct.pack('>I', len(out)) + out

def fluid(mid, wav):
    subprocess.run(['fluidsynth', '-ni', '-q', '-g', '0.5', '-R', '0', '-C', '0', '-r', str(SR), '-F', wav, '-T', 'wav', SF2, mid], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

def readwav(p):
    w = wave.open(p); n = w.getnframes(); ch = w.getnchannels(); d = np.frombuffer(w.readframes(n), dtype='<i2').astype(np.float32) / 32768
    return d.reshape(-1, ch).T

def render_sf(bank, prog, notes, hold, gap, chan=0, vel=100):
    ev = []; t = 0.2; starts = []
    if chan == 9: ev.append((0, bytes([0xC9, prog])))
    else: ev += [(0, bytes([0xB0 | chan, 0, bank])), (0, bytes([0xB0 | chan, 32, 0])), (0.001, bytes([0xC0 | chan, prog]))]
    for m in notes:
        ev.append((t, bytes([0x90 | chan, m, vel]))); ev.append((t + hold, bytes([0x80 | chan, m, 0]))); starts.append(t); t += hold + gap
    ev.append((t + 0.5, bytes([0xB0 | chan, 123, 0])))
    open('/tmp/r.mid', 'wb').write(midi(ev)); fluid('/tmp/r.mid', '/tmp/r.wav')
    a = readwav('/tmp/r.wav')
    return [a[:, int(s * SR): int((s + hold + gap) * SR)] for s in starts]

def trim_start(x):
    env = np.abs(x).max(0); pk = env.max() + 1e-9
    i = int(np.argmax(env > pk * 0.003)); return x[:, max(0, i - int(0.002 * SR)):]

def trim_end(x, floor=0.0006):
    env = np.abs(x).max(0); pk = env.max() + 1e-9
    idx = np.nonzero(env > pk * floor)[0]; e = (idx[-1] if len(idx) else len(env) - 1) + int(0.05 * SR)
    x = x[:, :min(e, x.shape[1])].copy(); f = min(x.shape[1], int(0.08 * SR))
    x[:, -f:] *= np.linspace(1, 0, f) ** 2; return x

def make_loop(x, s0=1.1, e0=None):
    """crossfade loop. Picks the loop start/end whose crossfade windows line up best (in phase),
    so the blend neither dips nor clicks. Returns (audio up to loop end, loopStart s, loopEnd s)"""
    from scipy.signal import fftconvolve
    n = x.shape[1]; e0 = e0 or (n / SR - 0.25)
    mono = x.mean(0); X = int(0.25 * SR); best = (-9, 0, 0)
    for s0k in (s0, s0 + 0.15, s0 + 0.3):
        s = int(s0k * SR); T = mono[s - X:s]; T = T - T.mean(); tn = np.linalg.norm(T) + 1e-9
        lo, hi = int((s0k + 0.9) * SR), min(int(e0 * SR), n)
        if hi - lo < X: continue
        seg = mono[lo - X:hi]
        c = fftconvolve(seg, T[::-1], mode='valid')  # c[k] = dot(T, seg[k:k+X])
        e2 = fftconvolve(seg ** 2, np.ones(X), mode='valid'); c = c / (tn * np.sqrt(np.maximum(e2, 1e-12)))
        # prefer longer loops a little
        k = int(np.argmax(c + np.linspace(0, 0.02, len(c))))
        if c[k] > best[0]: best = (float(c[k]), s, lo - X + k + X)
    _, s, e = best
    y = x[:, :e].copy(); w = np.linspace(0, 1, X)
    cor = max(0.0, best[0]); p = 0.5 + 0.5 * cor  # in phase -> linear fade, unrelated -> equal power
    a = (1 - w) ** p if cor < 0.9 else (1 - w); b = w ** p if cor < 0.9 else w
    a = np.sqrt(1 - w) * (1 - cor) + (1 - w) * cor; b = np.sqrt(w) * (1 - cor) + w * cor
    y[:, e - X:e] = x[:, e - X:e] * a + x[:, s - X:s] * b
    return y, s / SR, e / SR

def enc(x, path):
    st = x.shape[0] == 2 and np.abs(x[0] - x[1]).max() > 0.02 * (np.abs(x).max() + 1e-9)
    y = x if st else x.mean(0, keepdims=True)
    pcm = (np.clip(y.T, -1, 1) * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', str(y.shape[0]), '-i', '-', '-c:a', 'libmp3lame', '-q:a', '3' if st else '2', path], input=pcm, check=True)

def level(x):  # loudness of the first 1.5 s
    seg = x[:, :int(1.5 * SR)]; return float(np.sqrt((seg ** 2).mean()) + 1e-9)

def finish(name, notes, clips, kind, outdir, hold=3, target=0.12):
    os.makedirs(os.path.join(outdir, name), exist_ok=True)
    clips = [trim_start(c) for c in clips]
    mid = clips[len(clips) // 2]; g = target / level(mid)
    pk = max(np.abs(c).max() for c in clips); g = min(g, 0.95 / pk)
    info = {'n': [], 'l': {}}
    for m, c in zip(notes, clips):
        c = c * g
        if kind == 's':
            c, ls, le = make_loop(c, e0=hold - 0.2); info['l'][m] = [round(ls, 5), round(le, 5)]
        else: c = trim_end(c)
        enc(c, os.path.join(outdir, name, '%d.mp3' % m)); info['n'].append(m)
    return info

def main():
    out = sys.argv[1]; only = set(sys.argv[2:]); meta = {}
    mp = os.path.join(out, 'meta.json')
    if os.path.exists(mp): meta = json.load(open(mp))
    for name, (bank, prog, lo, hi, kind, hold) in list(SETS.items()) + list(FX.items()):
        if only and name not in only: continue
        notes = [m for m in GRID if lo <= m <= hi] if lo != hi else [lo]
        gap = 1.5 if kind == 'd' else 0.6
        clips = render_sf(bank, prog, notes, hold, gap)
        meta[name] = finish(name, notes, clips, kind, out, hold); print(name, len(notes), flush=True)
        json.dump(meta, open(mp, 'w'))
    for name, prog in KITS.items():
        if only and 'kit_' + name not in only: continue
        clips = render_sf(128, prog, DRUM_NOTES, 2.5, 1.5, chan=9, vel=110)
        clips = [trim_end(trim_start(c)) for c in clips]
        pk = max(np.abs(c).max() for c in clips); g = 0.9 / pk
        os.makedirs(os.path.join(out, 'kit_' + name), exist_ok=True)
        for m, c in zip(DRUM_NOTES, clips): enc(c * g, os.path.join(out, 'kit_' + name, '%d.mp3' % m))
        meta['kit_' + name] = {'n': DRUM_NOTES, 'l': {}}; print('kit', name, flush=True)
        json.dump(meta, open(mp, 'w'))

if __name__ == '__main__': main()

NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
def readfile(p):
    d = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(d, np.float32).reshape(-1, 2).T.copy()

def cap(x, sec):
    n = int(sec * SR)
    if x.shape[1] <= n: return x
    x = x[:, :n].copy(); f = int(1.5 * SR); x[:, -f:] *= np.linspace(1, 0, f) ** 2; return x

def piano_set(out, name, pathfn, layers, meta):
    """pathfn(midi, layer) -> file path or None. Each layer normalised on its own (velocity picks the layer)."""
    info = {'n': [], 'l': {}, 'v': layers}
    os.makedirs(os.path.join(out, name), exist_ok=True)
    for li, lay in enumerate(layers):
        clips = {}
        for m in GRID:
            p = pathfn(m, lay)
            if p and os.path.exists(p): clips[m] = trim_start(readfile(p))
        ms = sorted(clips); mid = clips[ms[len(ms) // 2]]
        g = 0.13 / level(mid); pk = max(np.abs(c).max() for c in clips.values()); g = min(g, 0.95 / pk)
        for m in ms:
            c = trim_end(cap(clips[m] * g, 12 if m < 60 else 9 if m < 84 else 5))
            enc(c, os.path.join(out, name, '%d%s.mp3' % (m, '' if li == len(layers) - 1 else 's')))
        if li == len(layers) - 1: info['n'] = ms
    meta[name] = info; print(name, len(info['n']), flush=True)

def pianos(out):
    mp = os.path.join(out, 'meta.json'); meta = json.load(open(mp)) if os.path.exists(mp) else {}
    S = '/home/user/dl/salx/SalamanderGrandPiano-SFZ+FLAC-V3+20200602/samples/'
    piano_set(out, 'grand', lambda m, l: S + '%s%dv%d.flac' % (NAMES[m % 12], m // 12 - 1, l), [8, 13], meta)
    U = '/home/user/dl/upx/UprightPianoKW-SFZ+FLAC-20220221/samples/'
    def up(m, l):
        p = U + '%s%dv%s.flac' % (NAMES[m % 12], m // 12 - 1, l)
        return p if os.path.exists(p) else U + '%s%dvL.flac' % (NAMES[m % 12], m // 12 - 1)
    piano_set(out, 'upright', up, ['L', 'H'], meta)
    json.dump(meta, open(mp, 'w'))
