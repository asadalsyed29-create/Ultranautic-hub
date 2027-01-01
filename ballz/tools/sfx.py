# Ballz sound effects: real recordings only (no synth), all Creative Commons 0 from freesound.org.
# Each one is cut from where its sound starts (found from the recording's loudness), faded, levelled and saved as mp3.
# usage: python3 tools/sfx.py audio   (needs ffmpeg, numpy, curl)
import subprocess, sys, os, numpy as np, wave
OUT = sys.argv[1] if len(sys.argv) > 1 else 'audio'
RAW = os.environ.get('RAW', '/tmp/braw'); os.makedirs(RAW, exist_ok=True); os.makedirs(OUT, exist_ok=True)
SRC = {
  'rubber': '423/423778_8326967',     # Rubber ball bouncing
  'pingpong': '628/628637_9129912',   # Ping Pong - Ball on Table
  'pop': '415/415125_7047665',        # Balloon Pop
  'metal': '445/445771_8292592',      # Hitting metal
  'tink': '885/885685_6998158',       # Metallic Tinking
  'whoosh': '888/888081_14366052',    # quick whoosh
  'boom': '165/165910_1445941',       # Explosion 2
  'glass': '233/233607_3610778',      # Breaking Glass #1
  'scrap': '587/587443_5487341',      # Scrap metal dropping / crashing
  'bball': '505/505628_6512859',      # BasketballBounce
  'bball2': '859/859910_7414526',     # Bouncing Basketball
  'golf': '544/544365_12132050',      # golf ball
  'marble': '240/240313_3624044',     # marble drop
  'marble2': '682/682661_14220036',   # Marble Drop
  'wood': '218/218460_3344538',       # Wood block hit
  'wood2': '530/530437_9818404',      # Small wood Block
  'drop': '273/273870_1031833',       # water drop 1
  'clink': '349/349691_5632532',      # clink glasses
  'coin': '510/510735_11159163',      # Coin dropped on table 5
  'knock': '584/584941_13194336',     # Knock_wood
  'clap': '493/493717_8419061',       # HandClap14
  'snare': '673/673516_3130497',      # Flat & Fat Snare Drum Hit
}
SR = 44100
def load(k):
    p = os.path.join(RAW, SRC[k].split('/')[1] + '.ogg')
    if not os.path.exists(p):
        subprocess.run(['curl', '-sL', '--retry', '4', '-o', p, 'https://cdn.freesound.org/previews/%s-hq.ogg' % SRC[k]], check=True)
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '2', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(pcm, np.int16).reshape(-1, 2).astype(np.float32) / 32768
def onset(a, t0, thr=0.35):
    # the first moment after t0 where the sound gets loud (thr of the loudest 10 ms after t0)
    hop = SR // 100; s = a[int(t0 * SR):, 0]; n = len(s) // hop
    if n < 2: return t0
    e = np.sqrt((s[:n * hop].reshape(n, hop) ** 2).mean(1)); i = int(np.argmax(e > e.max() * thr))
    return t0 + max(0, i - 1) * hop / SR
def save(name, a, gain):
    rms = np.sqrt((a ** 2).mean()) + 1e-9; a = a * min(gain / rms, 0.89 / max(1e-6, np.abs(a).max()))
    wo = os.path.join(OUT, name + '.wav'); w = wave.open(wo, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((a * 32767).astype(np.int16).tobytes()); w.close()
    subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', wo, '-b:a', '160k', os.path.join(OUT, name + '.mp3')], check=True); os.remove(wo)
    print(name, round(len(a) / SR, 2), 's')
def resample(a, rate):
    if rate == 1.0: return a
    idx = np.arange(0, len(a) - 1, rate); return np.stack([np.interp(idx, np.arange(len(a)), a[:, c]) for c in range(2)], 1).astype(np.float32)
def cut(name, k, t0, dur, gain=0.1, fi=0.004, fo=0.1, rate=1.0, auto=True, thr=0.35):
    a = load(k); s = onset(a, t0, thr) if auto else t0
    a = resample(a[int(s * SR):int((s + dur * rate) * SR)].copy(), rate)
    n1, n2 = int(fi * SR), min(len(a) // 2, int(fo * SR))
    if n1: a[:n1] *= np.linspace(0, 1, n1)[:, None]
    if n2: a[-n2:] *= np.linspace(1, 0, n2)[:, None]
    save(name, a, gain)
def loop(name, k, t0, t1, gain=0.08, x=1.0, rate=1.0):
    a = resample(load(k)[int(t0 * SR):int((t1 + x) * SR)].copy(), rate)
    X = int(x / rate * SR); L = len(a) - X; out = a[:L].copy(); f = np.linspace(0, 1, X)[:, None]
    out[:X] = out[:X] * np.sqrt(f) + a[L:L + X] * np.sqrt(1 - f)
    save(name, out, gain)
if __name__ == '__main__':
    only = set(sys.argv[2:])
    W = lambda n: not only or n in only
if __name__ == '__main__':
    only = set(sys.argv[2:]); W = lambda n: not only or n in only
    for i, t in enumerate((0.0, 0.8, 1.5)):
        if W('rub%d' % i): cut('rub%d' % i, 'rubber', t, 0.28, 0.12, fo=0.12)
    for i, t in enumerate((0.35, 0.65, 1.0)):
        if W('pp%d' % i): cut('pp%d' % i, 'pingpong', t, 0.2, 0.12, fo=0.1)
    if W('pop'): cut('pop', 'pop', 0.0, 0.45, 0.14, fo=0.2)
    if W('spike'): cut('spike', 'metal', 0.15, 0.45, 0.11, fo=0.25)
    if W('tink'): cut('tink', 'tink', 0.05, 0.22, 0.1, fo=0.12)
    if W('whoosh'): cut('whoosh', 'whoosh', 0.1, 0.7, 0.1, fo=0.35, thr=0.15)
    if W('boom'): cut('boom', 'boom', 0.75, 4.5, 0.16, fo=1.8)
    if W('glass'): cut('glass', 'glass', 0.1, 0.85, 0.12, fo=0.3)
    # more bounce sounds
    if W('bb0'): cut('bb0', 'bball', 0.0, 0.25, 0.12, fo=0.1)
    if W('bb1'): cut('bb1', 'bball2', 1.0, 0.3, 0.12, fo=0.12)
    if W('bb2'): cut('bb2', 'bball2', 1.75, 0.3, 0.12, fo=0.12)
    if W('golf0'): cut('golf0', 'golf', 0.35, 0.25, 0.12, fo=0.1)
    if W('golf1'): cut('golf1', 'golf', 1.05, 0.25, 0.12, fo=0.1)
    if W('mar0'): cut('mar0', 'marble', 0.0, 0.3, 0.11, fo=0.12)
    if W('mar1'): cut('mar1', 'marble2', 0.0, 0.25, 0.11, fo=0.1)
    if W('wood0'): cut('wood0', 'wood', 0.0, 0.28, 0.12, fo=0.1)
    if W('wood1'): cut('wood1', 'wood2', 1.2, 0.25, 0.12, fo=0.1)
    if W('drip'): cut('drip', 'drop', 0.0, 0.38, 0.1, fo=0.15)
    if W('clink'): cut('clink', 'clink', 0.95, 0.55, 0.1, fo=0.25)
    if W('coin'): cut('coin', 'coin', 0.2, 0.6, 0.1, fo=0.3)
    if W('knock'): cut('knock', 'knock', 0.95, 0.3, 0.12, fo=0.12)
    if W('clap'): cut('clap', 'clap', 0.0, 0.45, 0.12, fo=0.2)
    if W('snare'): cut('snare', 'snare', 0.0, 0.5, 0.12, fo=0.25)
    if W('scrap'): cut('scrap', 'scrap', 2.4, 2.2, 0.12, fo=1.0)
