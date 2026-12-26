# Thrustwalker sound effects: real recordings only (no synth), all CC0 from freesound.org (modern recordings with
# full high end; the old film-era library recordings sounded dull). Each one is cut from where its sound starts (found
# from the recording's loudness), faded, levelled and saved as an mp3. Loops get a crossfade so they repeat smoothly.
# usage: python3 tools/sfx.py audio   (needs ffmpeg, numpy, curl)
import subprocess, sys, os, numpy as np, wave
OUT = sys.argv[1] if len(sys.argv) > 1 else 'audio'
RAW = os.environ.get('RAW', '/tmp/thrust-raw2'); os.makedirs(RAW, exist_ok=True); os.makedirs(OUT, exist_ok=True)
# freesound sound id -> preview path (all Creative Commons 0)
SRC = {
  'metalstep': '144/144103_16776',      # FootstepsOnMetal-07
  'bigland': '669/669714_14100561',     # single big impact, large creature jumping down
  'valve': '185/185515_2127539',        # Air compressor valve
  'ignite': '587/587173_13123807',      # firework rocket ignition
  'airrel': '131/131933_1542102',       # air release
  'torch': '547/547880_10034199',       # small blowtorch
  'rocket': '840/840511_71257',         # Rocket Launch
  'clink': '828/828848_16550613',       # Bottle_Clink_1
  'crystal': '614/614833_1951924',      # crystal bell
  'crate': '241/241601_4336114',        # Smashing a Wooden Container
  'splash': '189/189504_1970026',       # water splash
  'door': '637/637491_612689',          # door wood interior open close
  'lock': '734/734641_13973196',        # Lock - strong door
  'buzzer': '164/164090_2975503',       # buzzer
  'typekey': '380/380137_3249786',      # Typewriter - single key
  'pickup': '51/51160_179538',          # Picking Something Up From A Table
  'mug': '495/495645_1380624',          # mug on wood
  'pour': '455/455394_4439836',         # pouring
  'pump': '832/832471_71257',           # Handcar Pump
  'pin': '759/759010_16236894',         # PIN beep
  'winch': '454/454148_612689',         # ratchet pulley winch
  'bell': '611/611113_1629501',         # bell ding
  'socket': '551/551497_1282865',       # ratchet socket wrench
  'button': '629/629020_12471724',      # Button click
  'typing': '852/852747_147298',        # Olimpia typewriter typing
  'aerosol': '267/267709_3666787',      # Aerosol Spray
  'waves': '177/177699_612689',         # ocean waves crashing on beach
  'wind': '117/117611_854782',          # wind howl (stereo)
}
SR = 44100
def load(k):
    p = os.path.join(RAW, k + '.ogg')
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
    if W('step'): cut('step', 'metalstep', 0.0, 0.3, 0.12, fo=0.12, rate=0.9)
    if W('jump'): cut('jump', 'valve', 0.0, 0.4, 0.1, fo=0.2)
    if W('burst'): cut('burst', 'ignite', 0.0, 0.75, 0.13, fo=0.35)
    if W('dash'): cut('dash', 'airrel', 0.0, 0.55, 0.13, fo=0.3)
    if W('hover'): loop('hover', 'torch', 0.4, 2.4, 0.09, 0.5)
    if W('land'): cut('land', 'bigland', 0.0, 0.6, 0.12, fo=0.3)
    if W('liftoff'): cut('liftoff', 'rocket', 0.0, 3.6, 0.12, fi=0.3, fo=0.8)
    if W('drop'): cut('drop', 'clink', 0.0, 0.5, 0.08, fo=0.3)
    if W('chip'): cut('chip', 'crystal', 0.0, 1.3, 0.09, fo=0.6)
    if W('crate'): cut('crate', 'crate', 0.0, 1.1, 0.13, fo=0.4)
    if W('splash'): cut('splash', 'splash', 0.0, 1.6, 0.12, fo=0.6)
    if W('door'): cut('door', 'door', 0.0, 1.8, 0.1, fo=0.4)
    if W('unlock'): cut('unlock', 'lock', 0.0, 1.4, 0.1, fo=0.4)
    if W('nope'): cut('nope', 'buzzer', 0.0, 0.35, 0.07, fo=0.1)
    if W('talk'): cut('talk', 'typekey', 0.0, 0.12, 0.08, fo=0.06)
    if W('pick'): cut('pick', 'pickup', 0.0, 0.4, 0.1, fo=0.2)
    if W('put'): cut('put', 'mug', 0.0, 0.25, 0.1, fo=0.12)
    if W('pour'): cut('pour', 'pour', 0.4, 1.8, 0.1, fi=0.05, fo=0.6)
    if W('pump'): cut('pump', 'pump', 0.0, 1.1, 0.1, fi=0.02, fo=0.4)
    if W('beep'): cut('beep', 'pin', 0.0, 0.45, 0.08, fo=0.15)
    if W('lift'): cut('lift', 'winch', 0.0, 1.8, 0.11, fo=0.6)
    if W('ring'): cut('ring', 'bell', 0.0, 1.0, 0.08, fo=0.6)
    if W('gear'): cut('gear', 'socket', 0.0, 0.7, 0.11, fo=0.3)
    if W('click'): cut('click', 'button', 0.0, 0.2, 0.08, fo=0.08)
    if W('print'): cut('print', 'typing', 0.0, 1.6, 0.1, fo=0.4)
    if W('spray'): cut('spray', 'aerosol', 0.0, 1.0, 0.08, fo=0.4)
    if W('sea'): loop('sea', 'waves', 2.0, 30.0, 0.07, 2.0)
    if W('wind'): loop('wind', 'wind', 2.0, 28.0, 0.07, 2.0)
