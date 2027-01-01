# Storm Tamer sound effects: real recordings only, cut from the USC "Red Library" sound effects on archive.org.
# Several of those recordings start with a spoken slate ("FX-15 take two..."): every cut below starts after it
# (checked with faster-whisper). Each cut is faded, levelled and saved as an mp3; loops get a crossfade.
# usage: python3 tools/sfx.py audio   (needs ffmpeg, numpy, curl)
import subprocess, sys, os, urllib.parse, numpy as np, wave
OUT = sys.argv[1] if len(sys.argv) > 1 else 'audio'
RAW = os.environ.get('RAW', '/tmp/st/raw'); os.makedirs(RAW, exist_ok=True); os.makedirs(OUT, exist_ok=True)
SRC = {
  'wind': ('Red_Library_Nature_Wind', 'R27-28-Big Cold Winter Wind.mp3'),
  'rain': ('Red_Library_Nature_Rain', 'R10-04-Heavy Rain and Wind.mp3'),
  'clap1': ('Red_Library_Nature_Rain', 'R30-28-Classic Thunder Clap.mp3'),
  'clap2': ('Red_Library_Nature_Rain', 'R30-29-Classic Thunder Clap.mp3'),
  'treefall': ('Red_Library_Nature_Rain', 'R22-33-Tree Falls and Hits Ground.mp3'),
  'woodglass': ('Red_Library_Crashes', 'R27-24-Crashes - Wood and Glass.mp3'),
  'windows': ('Red_Library_Crashes', 'R28-11-Glass Windows Break.mp3'),
  'vehicle': ('Red_Library_Crashes', 'R29-28-Large Metal Vehicle Crashes.mp3'),
  'collapse': ('Red_Library_Crashes', 'R29-04-Crashing Collapse of Wood Building.mp3'),
  'structure': ('Red_Library_Crashes', 'R16-01-Structure Falling.mp3'),
  'clankring': ('Red_Library_Metal', 'R16-31-Metal Clank and Ring.mp3'),
  'sandbag': ('Red_Library_Impacts', 'R28-56-Sand Bags Dropped onto Wood Floor.mp3'),
  'crunch': ('Red_Library_Foley_Props_4', 'R04-38-Crackling and Crunching.mp3'),
}
SR = 44100
def load(k):
    ident, name = SRC[k]; p = os.path.join(RAW, name.replace(' ', '_'))
    if not os.path.exists(p): subprocess.run(['curl', '-sL', '--retry', '4', '-o', p, 'https://archive.org/download/%s/%s' % (ident, urllib.parse.quote(name))], check=True)
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '2', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(pcm, np.int16).reshape(-1, 2).astype(np.float32) / 32768
def save(name, a, gain):
    rms = np.sqrt((a ** 2).mean()) + 1e-9; a = a * min(gain / rms, 0.89 / max(1e-6, np.abs(a).max()))
    wo = os.path.join(OUT, name + '.wav'); w = wave.open(wo, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((a * 32767).astype(np.int16).tobytes()); w.close()
    subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', wo, '-b:a', '128k', os.path.join(OUT, name + '.mp3')], check=True); os.remove(wo)
    print(name, round(len(a) / SR, 2), 's')
def cut(name, k, t0, dur, gain=0.12, fi=0.006, fo=0.25):
    a = load(k)[int(t0 * SR):int((t0 + dur) * SR)].copy(); n = len(a)
    a[:int(fi * SR)] *= np.linspace(0, 1, int(fi * SR))[:, None]; f = int(fo * SR); a[n - f:] *= np.linspace(1, 0, f)[:, None]
    save(name, a, gain)
def loop(name, k, t0, dur, xf=3.0, gain=0.1):
    a = load(k); L, X = int(dur * SR), int(xf * SR); seg = a[int(t0 * SR):int(t0 * SR) + L + X].copy()
    out = seg[:L].copy(); f = np.linspace(0, 1, X)[:, None]; out[:X] = out[:X] * np.sqrt(f) + seg[L:L + X] * np.sqrt(1 - f)
    save(name, out, gain)
loop('wind', 'wind', 2.0, 40.0, 4.0, 0.14)
loop('rain', 'rain', 5.0, 60.0, 3.0, 0.1)
cut('thunder', 'clap1', 0.45, 9.0, 0.16, fo=1.5)
cut('thunder2', 'clap2', 1.05, 6.0, 0.16, fo=1.2)
cut('wood', 'woodglass', 4.05, 1.0, 0.14)
cut('glass', 'windows', 0.6, 2.2, 0.13, fo=0.5)
cut('metal', 'vehicle', 7.9, 3.5, 0.14, fo=0.8)
cut('clank', 'clankring', 0.25, 1.5, 0.12, fo=0.4)
cut('tree', 'treefall', 5.2, 2.2, 0.14, fo=0.5)
cut('house', 'collapse', 0.3, 4.5, 0.14, fo=1.0)
cut('tower', 'structure', 0.3, 5.0, 0.15, fo=1.2)
cut('thud', 'sandbag', 6.4, 0.7, 0.13, fo=0.2)
cut('leaves', 'crunch', 4.3, 1.0, 0.11, fo=0.3)
