# Mimic Planets sound effects: real recordings only, cut from the USC "Red Library" sound effects on archive.org
# (the same free recorded library used for the hub's shorts). Downloads each recording, cuts the part we use,
# fades it, sets its loudness and saves an mp3. Loops get a crossfade so they repeat without a click.
# usage: python3 tools/sfx.py audio   (needs ffmpeg, numpy, curl)
import subprocess, sys, os, urllib.parse, numpy as np, wave
OUT = sys.argv[1] if len(sys.argv) > 1 else 'audio'
RAW = os.environ.get('RAW', '/tmp/mimic-raw'); os.makedirs(RAW, exist_ok=True); os.makedirs(OUT, exist_ok=True)
SRC = {
  'creak': ('Red_Library_Foley_Props_3', 'R22-45-Big Wood Creaks.mp3'),
  'gurgle': ('Red_Library_Water_1', 'R13-57-Heavy Water Gurgles.mp3'),
  'suck': ('Red_Library_Sci-Fi', 'R15-53-Blood Sucking.mp3'),
  'growl': ('Red_Library_Animals_Misc', 'R01-06-Big Animal Growling Performed by Human.mp3'),
  'roar': ('Red_Library_Animals_Misc', 'R19-12-Fantasy Animal Roars.mp3'),
  'jetstart': ('Red_Library_Aircraft_Jets', 'R02-42-Jet Start Up.mp3'),
  'jettaxi': ('Red_Library_Aircraft_Jets', 'R02-38-Astrojet Taxi.mp3'),
  'eerie': ('Red_Library_Nature_Wind', 'R22-12-Eerie Whistling Wind.mp3'),
  'hum': ('Red_Library_Sci-Fi', 'R21-41-Electric Light Hum.mp3'),
  'crunch': ('Red_Library_Foley_Props_4', 'R04-38-Crackling and Crunching.mp3'),
  'pluck': ('Red_Library_Foley_Props_3', 'R25-15-Pluck Giant Rubber Band.mp3'),
  'drawbridge': ('Red_Library_Doors', 'R18-08-Drawbridge Opens or Closes.mp3'),
  'slam': ('Red_Library_Doors', 'R09-01-Metal Door Slam.mp3'),
  'crickets': ('Red_Library_Animals_Misc', 'R01-26-Crickets Chirping at Night.mp3'),
  'drag': ('Red_Library_Foley_Props_1', 'R10-52-Large Object Dragged on Ground.mp3'),
  'bones': ('Red_Library_Foley_Props_4', 'R27-09-Sticks or Bones Break.mp3'),
  'hinge': ('Red_Library_Doors', 'R18-51-Door Hinge Squeaks.mp3'),
}
SR = 44100
def load(k):
    p = os.path.join(RAW, k + '.mp3')
    if not os.path.exists(p):
        ident, name = SRC[k]
        subprocess.run(['curl', '-sL', '--retry', '4', '-o', p, 'https://archive.org/download/%s/%s' % (ident, urllib.parse.quote(name))], check=True)
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '2', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(pcm, np.int16).reshape(-1, 2).astype(np.float32) / 32768

def save(name, a, gain):
    rms = np.sqrt((a ** 2).mean()) + 1e-9; a = a * min(gain / rms, 0.89 / max(1e-6, np.abs(a).max()))
    wo = os.path.join(OUT, name + '.wav'); w = wave.open(wo, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((a * 32767).astype(np.int16).tobytes()); w.close()
    subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', wo, '-b:a', '112k', os.path.join(OUT, name + '.mp3')], check=True); os.remove(wo)
    print(name, round(len(a) / SR, 2), 's')

def cut(name, k, t0, t1, gain=0.1, fi=0.01, fo=0.15, rate=1.0):
    a = load(k)[int(t0 * SR):int(t1 * SR)].copy()
    if rate != 1.0:  # slower = deeper (plain resample of the recording)
        idx = np.arange(0, len(a) - 1, rate); a = np.stack([np.interp(idx, np.arange(len(a)), a[:, c]) for c in range(2)], 1).astype(np.float32)
    n1, n2 = int(fi * SR), int(fo * SR)
    if n1: a[:n1] *= np.linspace(0, 1, n1)[:, None]
    if n2: a[-n2:] *= np.linspace(1, 0, n2)[:, None]
    save(name, a, gain)

def loop(name, k, t0, t1, gain=0.08, x=1.0, rate=1.0):
    a = load(k)[int(t0 * SR):int((t1 + x) * SR)].copy()
    if rate != 1.0:
        idx = np.arange(0, len(a) - 1, rate); a = np.stack([np.interp(idx, np.arange(len(a)), a[:, c]) for c in range(2)], 1).astype(np.float32)
    X = int(x / rate * SR); L = len(a) - X; out = a[:L].copy(); f = np.linspace(0, 1, X)[:, None]
    out[:X] = out[:X] * np.sqrt(f) + a[L:L + X] * np.sqrt(1 - f)
    save(name, out, gain)

if __name__ == '__main__':
    cut('petals', 'creak', 15.0, 22.5, 0.12, 0.05, 1.2, rate=0.8)     # big wood creaks, slowed: the petals peel open
    cut('creak', 'creak', 0.0, 1.6, 0.12, 0.005, 0.4, rate=0.85)        # one heavy creak (petals shut)
    cut('eaten', 'suck', 14.2, 19.2, 0.14, 0.02, 0.8)                   # swallowed
    cut('growl', 'growl', 0.45, 3.7, 0.13, 0.03, 0.4, rate=0.8)         # the mimic has seen you
    cut('growl2', 'growl', 11.2, 14.5, 0.13, 0.03, 0.4, rate=0.75)
    cut('roar', 'roar', 2.0, 4.2, 0.15, 0.05, 0.5, rate=0.7)            # the Colossus
    cut('cut', 'crunch', 4.15, 5.4, 0.13, 0.005, 0.25)                  # a nerve seal snapped
    cut('node', 'pluck', 13.85, 15.75, 0.12, 0.003, 0.5)                # a giant rubber band plucked: a nerve node (0-1.8 s of the file is the spoken slate)
    cut('wrong', 'bones', 1.85, 2.6, 0.12, 0.003, 0.2)
    cut('hatch', 'drawbridge', 2.6, 7.6, 0.12, 0.05, 0.8)               # the back hatch grinds open
    cut('slam', 'slam', 0.95, 2.4, 0.12, 0.003, 0.5)
    cut('iris', 'hinge', 5.8, 8.3, 0.1, 0.01, 0.4, rate=0.7)
    cut('liftoff', 'jetstart', 19.6, 23.5, 0.12, 0.6, 0.6)
    loop('engine', 'jetstart', 21.2, 25.6, 0.1, 0.8)                    # the ship's engine (real jet), pitched by thrust in the game
    loop('idle', 'jettaxi', 20.0, 27.5, 0.07, 1.0)
    loop('breath', 'gurgle', 0.4, 10.4, 0.08, 1.2, rate=0.6)            # a mimic breathing, deep and wet
    loop('wind', 'eerie', 0.3, 14.0, 0.07, 1.2)
    loop('hum', 'hum', 6.0, 18.0, 0.07, 1.0, rate=0.85)                 # the brain network's hum
    loop('crickets', 'crickets', 1.5, 22.0, 0.06, 1.2)                  # a real planet's night
    loop('rumble', 'drag', 2.0, 12.0, 0.08, 1.0, rate=0.6)              # the mimic turning its whole body
