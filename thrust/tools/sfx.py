# Thrustwalker sound effects: real recordings only, cut from the USC "Red Library" sound effects on archive.org
# (the same free recorded library the hub's other games use). Each one is cut from where its sound starts (found from
# the recording's loudness), faded, levelled and saved as an mp3. Loops get a crossfade so they repeat smoothly.
# usage: python3 tools/sfx.py audio   (needs ffmpeg, numpy, curl)
import subprocess, sys, os, urllib.parse, numpy as np, wave
OUT = sys.argv[1] if len(sys.argv) > 1 else 'audio'
RAW = os.environ.get('RAW', '/tmp/thrust-raw'); os.makedirs(RAW, exist_ok=True); os.makedirs(OUT, exist_ok=True)
SRC = {
  'boots': ('Red_Library_Footsteps_1', 'R10-09-Heavy Boots on Wooden Floor.mp3'),
  'metalthump': ('Red_Library_Metal', 'R16-35-Metal Thump.mp3'),
  'air': ('Red_Library_Air_Industry', 'R17-01-Pressurized Air.mp3'),
  'blast': ('Red_Library_Air_Industry', 'R28-07-Big Blasts of Air.mp3'),
  'blast2': ('Red_Library_Air_Industry', 'R28-35-Big Blasts of Air.mp3'),
  'torch': ('Red_Library_Air_Industry', 'R30-15-Gas Torch Lights and Burns.mp3'),
  'sandbag': ('Red_Library_Impacts', 'R28-56-Sand Bags Dropped onto Wood Floor.mp3'),
  'smallbell': ('Red_Library_Bells_Horns_Whistles', 'R04-36-Small Bell.mp3'),
  'brassbell': ('Red_Library_Bells_Horns_Whistles', 'R04-35-Brass Bell.mp3'),
  'bike': ('Red_Library_Bells_Horns_Whistles', 'R04-61-Bicycle Bell.mp3'),
  'chimes': ('Red_Library_Bells_Horns_Whistles', 'R04-40-Department Store Chimes.mp3'),
  'buzzer': ('Red_Library_Bells_Horns_Whistles', 'R04-26-Apartment Buzzer.mp3'),
  'smash': ('Red_Library_Foley_Props_2', 'R22-32-Chop and Smash Wood Objects.mp3'),
  'table': ('Red_Library_Foley_Props_2', 'R19-09-Putting Objects onto Wooden Table.mp3'),
  'treasure': ('Red_Library_Foley_Props_5', 'R27-31-Bag of Treasure Moves or Spills.mp3'),
  'jumpwater': ('Red_Library_Water_2', 'R23-45-Jumping Into Water.mp3'),
  'beach': ('Red_Library_Water_2', 'R23-46-Beach Waves.mp3'),
  'pourb': ('Red_Library_Water_1', 'R23-22-Water Poured from Bottle.mp3'),
  'pumpw': ('Red_Library_Machines_1', 'R11-43-Pumping Water from Basin.mp3'),
  'knob': ('Red_Library_Doors', 'R09-23-Door Open and Shut with Knob.mp3'),
  'key': ('Red_Library_Doors', 'R09-42-Unlocking a Door with Key Jingle.mp3'),
  'slide': ('Red_Library_Doors', 'R18-37-Sliding Metal Door Closes.mp3'),
  'handle': ('Red_Library_Doors', 'R09-83-Door Handle.mp3'),
  'typew': ('Red_Library_Communications', 'R20-02-Manual Typewriter.mp3'),
  'teletype': ('Red_Library_Communications', 'R19-50-Teletype Machine Printing.mp3'),
  'ratchet': ('Red_Library_Tools', 'R18-01-Large Ratchet Turn and Spin.mp3'),
  'steam': ('Red_Library_Air_Industry', 'R17-35-Steam or Compressed Air.mp3'),
  'jetstart': ('Red_Library_Aircraft_Jets', 'R02-42-Jet Start Up.mp3'),
  'winter': ('Red_Library_Nature_Wind', 'R27-28-Big Cold Winter Wind.mp3'),
}
SR = 44100
def load(k):
    p = os.path.join(RAW, k + '.mp3')
    if not os.path.exists(p):
        ident, name = SRC[k]
        subprocess.run(['curl', '-sL', '--retry', '4', '-o', p, 'https://archive.org/download/%s/%s' % (ident, urllib.parse.quote(name))], check=True)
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
    subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', wo, '-b:a', '112k', os.path.join(OUT, name + '.mp3')], check=True); os.remove(wo)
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
    cut('step', 'boots', 1.0, 0.32, 0.12, fo=0.12, rate=0.8)          # heavy boots on wood, slowed: a robot foot
    cut('jump', 'air', 0.5, 0.45, 0.09, fo=0.25, rate=0.9)            # a puff of pressurised air
    cut('burst', 'blast', 0.2, 0.7, 0.13, fo=0.35)                     # the head thruster firing
    cut('dash', 'blast2', 0.2, 0.55, 0.13, fo=0.3, rate=0.85)
    loop('hover', 'torch', 6.0, 12.0, 0.09, 0.8)                       # a gas torch burning: the hover flame
    cut('land', 'sandbag', 0.2, 0.6, 0.12, fo=0.3)
    cut('drop', 'smallbell', 0.0, 0.5, 0.07, fo=0.35, rate=0.7)       # a small bell, sped up: a fuel drop
    cut('crate', 'smash', 0.5, 1.0, 0.13, fo=0.4)
    cut('splash', 'jumpwater', 0.2, 1.6, 0.12, fo=0.6)
    cut('door', 'knob', 0.2, 1.2, 0.1, fo=0.4)
    cut('unlock', 'key', 0.2, 1.6, 0.1, fo=0.4)
    cut('nope', 'buzzer', 0.1, 0.35, 0.07, fo=0.1)
    cut('talk', 'typew', 0.5, 0.12, 0.08, fo=0.06)                     # one typewriter key: a robot speaking
    cut('pick', 'treasure', 0.2, 0.6, 0.1, fo=0.3)
    cut('put', 'table', 0.2, 0.5, 0.1, fo=0.25)
    cut('pour', 'pourb', 0.3, 1.8, 0.1, fi=0.05, fo=0.6)
    cut('pump', 'pumpw', 0.3, 2.2, 0.1, fi=0.02, fo=0.6)
    cut('beep', 'bike', 0.0, 0.8, 0.08, fo=0.4)                        # a bicycle bell: the lost mine bots
    cut('lift', 'slide', 0.2, 1.8, 0.11, fo=0.6)
    cut('ring', 'brassbell', 0.0, 1.0, 0.08, fo=0.6)
    cut('gear', 'ratchet', 0.2, 0.7, 0.11, fo=0.3)
    cut('click', 'handle', 0.0, 0.25, 0.08, fo=0.1)
    cut('chip', 'chimes', 0.0, 2.2, 0.09, fo=0.8)
    cut('liftoff', 'jetstart', 19.6, 3.9, 0.12, fi=0.6, fo=0.6, auto=False)
    cut('print', 'teletype', 1.0, 1.6, 0.1, fo=0.4)
    cut('spray', 'steam', 0.2, 1.0, 0.08, fo=0.4, rate=1.2)
    loop('sea', 'beach', 2.0, 22.0, 0.07, 1.5)
    loop('wind', 'winter', 2.0, 20.0, 0.07, 1.5)
