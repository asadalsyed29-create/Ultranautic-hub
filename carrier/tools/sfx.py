# Ship and space sounds for Nautic Online, made offline so they can be rich (layers, real-room echo, metal resonances).
# usage: python3 tools/sfx.py audio/sfx   (needs numpy, scipy, ffmpeg)
import numpy as np, sys, os, subprocess, wave
from scipy.signal import butter, sosfilt, fftconvolve
SR = 44100; OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); R = np.random.default_rng(7)
T = lambda s: np.arange(int(s * SR)) / SR
def noise(s): return R.standard_normal(int(s * SR))
def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f): return sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)
def hp(x, f): return sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)
def sweep_lp(x, f0, f1, curve=1.0):  # a low-pass that opens or closes over time, done in blocks
    y = np.zeros_like(x); n = 1024; zi = None
    for i in range(0, len(x), n):
        k = (i / len(x)) ** curve; f = f0 * (f1 / f0) ** k
        sos = butter(2, min(f, SR * 0.45), 'low', fs=SR, output='sos')
        if zi is None: zi = np.zeros((sos.shape[0], 2))
        y[i:i + n], zi = sosfilt(sos, x[i:i + n], zi=zi)
    return y
def env(n, a, d, s=0.0, curve=2.0):  # attack, then decay; s = seconds held flat before decay
    t = np.arange(n) / SR; e = np.minimum(1, t / max(a, 1e-4))
    dd = np.clip((t - a - s) / max(d, 1e-4), 0, 1); return e * (1 - dd) ** curve
def fm(t, f): return np.cumsum(f) / SR * 2 * np.pi  # phase from a changing frequency
def metal(s, base, hits=1, damp=4.0):  # struck steel plate: a few inharmonic modes
    t = T(s); y = np.zeros_like(t)
    for r, g in [(1, 1), (2.32, 0.7), (4.25, 0.45), (6.63, 0.3), (9.38, 0.2), (12.7, 0.12)]:
        f = base * r * (1 + R.uniform(-0.01, 0.01)); y += g * np.sin(2 * np.pi * f * t + R.uniform(0, 6)) * np.exp(-t * damp * (0.6 + r * 0.25))
    return y
def room(x, size=0.6, wet=0.25):  # small hangar-like echo
    n = int(SR * size * 2.2); ir = R.standard_normal(n) * np.exp(-np.arange(n) / (SR * size * 0.35)); ir = lp(ir, 5000)
    ir /= np.sqrt((ir ** 2).sum()); w = fftconvolve(x, ir)[:len(x) + n // 2]
    return np.pad(x, (0, len(w) - len(x))) * (1 - wet) + w * wet
def mix(*parts):
    n = max(len(p) for p in parts); y = np.zeros(n)
    for p in parts: y[:len(p)] += p
    return y
def at(x, s): return np.concatenate([np.zeros(int(s * SR)), x])
def save(name, x, peak=0.85, loop=False):
    x = x / (np.abs(x).max() + 1e-9) * peak
    if not loop:
        f = min(len(x), int(0.02 * SR)); x[-f:] *= np.linspace(1, 0, f)
    p = os.path.join(OUT, name + '.wav'); w = wave.open(p, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes()); w.close()
    subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', p, '-b:a', '96k', os.path.join(OUT, name + '.mp3')], check=True); os.remove(p)
    print(name, round(len(x) / SR, 2), 's')

# a ship's engine: low turbine hum and rushing air, looped (game changes its speed and loudness)
def engine():
    L = 4.0; t = T(L)
    hum = sum(g * np.sin(2 * np.pi * f * t) for f, g in [(55, 1), (110, 0.5), (165, 0.25), (220, 0.18), (330, 0.07)])  # whole cycles in 4 s, so it loops

# ---------------- Carrier Night sounds ----------------
def roll():  # ball rolling on grit: loop, the game changes speed/volume
    L = 3.0; x = noise(L + 1)
    grit = bp(x, 300, 2500) * (0.6 + 0.4 * np.abs(lp(noise(L + 1), 18)) * 6)
    crack = np.zeros(len(x)); 
    for i in range(160): p = R.integers(0, len(x) - 400); crack[p:p + 300] += R.uniform(0.2, 1) * np.exp(-np.arange(300) / 40) * R.standard_normal(300)
    rumble = lp(noise(L + 1), 120) * 4
    y = (grit * 0.6 + hp(crack, 1500) * 0.5 + rumble)[SR // 2: SR // 2 + int(L * SR)]
    X = int(0.4 * SR); f = np.linspace(0, 1, X); y[:X] = y[:X] * np.sqrt(f) + y[-X:] * np.sqrt(1 - f); y = y[:-X]
    save('roll', y, 0.6, loop=True)
def rollmetal():  # rolling on a steel deck
    L = 3.0; t = T(L + 1); x = noise(L + 1)
    y = bp(x, 150, 900) * 0.5 + lp(noise(L + 1), 80) * 5
    ring = sum(g * np.sin(2 * np.pi * f * t) for f, g in [(97, 1), (211, 0.5), (433, 0.25)]) * 0.04 * (1 + 0.5 * lp(noise(L + 1), 4) * 30)
    y = (y + ring)[SR // 2: SR // 2 + int(L * SR)]
    X = int(0.4 * SR); f = np.linspace(0, 1, X); y[:X] = y[:X] * np.sqrt(f) + y[-X:] * np.sqrt(1 - f); y = y[:-X]
    save('rollmetal', y, 0.6, loop=True)
def jump():
    s = 0.35; y = bp(noise(s), 200, 1400) * env(int(s * SR), 0.005, 0.25) + metal(s, 180, damp=14)[:int(s*SR)] * 0.15
    save('jump', room(y, 0.2, 0.1), 0.5)
def land():
    s = 0.5; y = lp(noise(s), 300) * env(int(s * SR), 0.002, 0.25) * 4 + bp(noise(s), 400, 3000) * env(int(s * SR), 0.001, 0.08) * 0.6
    save('land', y, 0.6)
def take():  # lifting something off a stand: a clank and a slide
    y = mix(metal(0.6, 320, damp=9) * 0.5, at(bp(noise(0.3), 800, 4000) * env(int(0.3 * SR), 0.02, 0.25) * 0.4, 0.05), lp(noise(0.2), 200) * env(int(0.2 * SR), 0.001, 0.1) * 3)
    save('take', room(y, 0.4, 0.2), 0.6)
def place():  # setting a heavy thing down
    y = mix(lp(noise(0.7), 160) * env(int(0.7 * SR), 0.002, 0.4) * 6, metal(0.7, 140, damp=10) * 0.3, at(bp(noise(0.2), 1000, 5000) * env(int(0.2 * SR), 0.001, 0.12) * 0.3, 0.01))
    save('place', room(y, 0.5, 0.25), 0.7)
def build():  # a room bolting together: ratchet clicks then a deep clunk
    parts = []
    for i in range(7): parts.append(at(mix(hp(noise(0.05), 2000) * env(int(0.05 * SR), 0.001, 0.04) * 0.6, metal(0.12, 900 + R.uniform(-60, 60), damp=40) * 0.3), i * 0.07))
    parts.append(at(mix(lp(noise(1.0), 140) * env(int(1.0 * SR), 0.002, 0.6) * 7, metal(1.2, 90, damp=4) * 0.4), 0.55))
    save('build', room(mix(*parts), 0.6, 0.3), 0.75)
def coins():  # salvage: a latch pops, then coins clatter
    parts = [metal(0.3, 520, damp=16) * 0.5, hp(noise(0.06), 1500) * env(int(0.06 * SR), 0.001, 0.05)]
    for i in range(14):
        tt = 0.12 + i * 0.035 + R.uniform(0, 0.03); f = R.uniform(2800, 4200)
        parts.append(at(np.sin(2 * np.pi * f * T(0.25)) * np.exp(-T(0.25) * 22) * R.uniform(0.2, 0.5) + np.sin(2 * np.pi * f * 2.7 * T(0.25)) * np.exp(-T(0.25) * 40) * 0.2, tt))
    save('coins', room(mix(*parts), 0.3, 0.2), 0.6)
def buy():  # register: two notes of a struck bell bar
    y = mix(metal(1.2, 1320, damp=3) * 0.6, at(metal(1.2, 1760, damp=3) * 0.6, 0.12))
    save('buy', room(y, 0.4, 0.2), 0.5)
def roar():  # the Gulper calling across the moon: a huge groan, slowed whale-like moan with grit
    s = 4.5; t = T(s); f = 38 + 30 * np.sin(np.pi * t / s) ** 2 + 6 * np.sin(2 * np.pi * 0.7 * t)
    ph = fm(t, f); tone = np.sin(ph) + 0.6 * np.sin(2 * ph + 0.3) + 0.35 * np.sin(3 * ph) + 0.2 * np.sin(5 * ph)
    grit = bp(noise(s), 80, 900) * (0.5 + 0.5 * np.sin(2 * np.pi * 23 * t))
    e = env(int(s * SR), 0.9, 2.6, 0.8, 1.6)
    y = (tone * 0.7 + grit * 0.9) * e
    y = sweep_lp(y, 400, 2200, 0.6)
    save('roar', room(y, 1.4, 0.45), 0.85)
def dive():  # rushing past overhead
    s = 2.6; y = sweep_lp(noise(s), 150, 3500, 0.7) * env(int(s * SR), 1.6, 0.9, 0, 1.5) + lp(noise(s), 70) * env(int(s * SR), 1.8, 0.7) * 6
    save('dive', y, 0.8)
def gulp():  # a wet chomp and a swallow
    s = 1.4; parts = [lp(noise(0.4), 250) * env(int(0.4 * SR), 0.003, 0.3) * 8]
    parts.append(at(bp(noise(0.25), 300, 1500) * env(int(0.25 * SR), 0.01, 0.2) * 1.5, 0.05))
    t = T(0.8); parts.append(at(np.sin(fm(t, 140 - 90 * t)) * env(len(t), 0.05, 0.6) * 0.8 + lp(noise(0.8), 400) * env(len(t), 0.1, 0.6) * 2, 0.35))
    save('gulp', room(mix(*parts), 0.8, 0.35), 0.9)
def wind():  # thin dusty wind, loop
    L = 8.0; x = noise(L + 2); y = bp(x, 180, 1400)
    m = lp(noise(L + 2), 0.6); m = 0.5 + 0.5 * m / (np.abs(m).max() + 1e-9)
    y = (y * m + bp(noise(L + 2), 2000, 5000) * 0.15 * m)[SR: SR + int(L * SR)]
    X = int(1.0 * SR); f = np.linspace(0, 1, X); y[:X] = y[:X] * np.sqrt(f) + y[-X:] * np.sqrt(1 - f); y = y[:-X]
    save('wind', y, 0.5, loop=True)
def hum():  # inside the carrier: life support hum and air vents, loop
    L = 4.0; t = T(L)
    y = sum(g * np.sin(2 * np.pi * f * t) for f, g in [(60, 1), (120, 0.6), (180, 0.3), (240, 0.15)]) * 0.25 + bp(noise(L + 1), 300, 3000)[SR // 2: SR // 2 + len(t)] * 0.35
    X = int(0.4 * SR); f = np.linspace(0, 1, X); y2 = y.copy(); y2[:X] = y[:X] * np.sqrt(f) + y[-X:] * np.sqrt(1 - f); y2 = y2[:-X]
    save('hum', y2, 0.4, loop=True)
def click():  # menu tap: a small switch
    y = mix(hp(noise(0.03), 2500) * env(int(0.03 * SR), 0.0005, 0.02), metal(0.08, 2200, damp=60) * 0.3)
    save('click', y, 0.4)
def loopfade(y, X):
    f = np.linspace(0, 1, X); y2 = y.copy(); y2[:X] = y[:X] * np.sqrt(f) + y[-X:] * np.sqrt(1 - f); return y2[:-X]
def jet():  # suit thrusters: a tight hiss of gas, loop
    L = 3.0; x = noise(L + 1)
    y = bp(x, 1400, 7000) + bp(noise(L + 1), 400, 1200) * 0.35
    m = 1 + 0.12 * np.sin(2 * np.pi * 13 * T(L + 1)) + 0.08 * lp(noise(L + 1), 30) * 4
    y = (y * m)[SR // 2: SR // 2 + int(L * SR) + int(0.3 * SR)]
    save('jet', loopfade(y, int(0.3 * SR)), 0.5, loop=True)
def suit():  # inside the helmet: a fan and slow breathing, loop
    L = 8.0; t = T(L + 0.5)
    fan = lp(noise(L + 0.5), 220) * 0.6 + sum(g * np.sin(2 * np.pi * f * t) for f, g in [(87, 0.05), (174, 0.025)])
    br = np.zeros_like(t)
    for c0 in (0.2, 4.2):
        for a, d, lo, hi, g in [(c0, 1.5, 350, 1600, 0.9), (c0 + 1.8, 2.0, 250, 1100, 0.7)]:
            n = int(d * SR); i = int(a * SR); e = np.sin(np.linspace(0, np.pi, n)) ** 2
            br[i:i + n] += bp(noise(d), lo, hi) * e * g
    y = (fan + br * 0.35)[: int(L * SR) + int(0.5 * SR)]
    save('suit', loopfade(y, int(0.5 * SR)), 0.35, loop=True)
def lock():  # airlock cycle: a latch, air rushing with a pump under it, then the seal clunks
    s = 2.7; parts = []
    parts.append(mix(metal(0.5, 140, damp=9) * 0.6, lp(noise(0.25), 180) * env(int(0.25 * SR), 0.002, 0.2) * 4))
    n = int(2.1 * SR); e = np.sin(np.linspace(0, np.pi, n)) ** 1.5
    parts.append(at(bp(noise(2.1), 600, 6000) * e * 0.9 + lp(noise(2.1), 400) * e * 1.2, 0.15))
    t = T(2.1); parts.append(at(np.sin(2 * np.pi * 48 * t) * (0.6 + 0.4 * np.sin(2 * np.pi * 6 * t)) * e * 0.35, 0.15))
    parts.append(at(mix(metal(0.6, 110, damp=7) * 0.7, lp(noise(0.3), 160) * env(int(0.3 * SR), 0.002, 0.25) * 5), 2.25))
    save('lock', room(mix(*parts), 0.4, 0.3), 0.8)
def door():  # heavy sliding door: servo whine, a rumble, a thud at the end
    t = T(1.0); f = 260 + 140 * np.minimum(1, t / 0.3)
    whine = (np.sin(fm(t, f)) + 0.4 * np.sin(fm(t, f * 2)) + 0.2 * np.sin(fm(t, f * 3.01))) * env(len(t), 0.05, 0.25, s=0.6) * 0.18
    rum = bp(noise(1.0), 80, 500) * env(len(t), 0.06, 0.2, s=0.65) * 0.9
    thud = at(mix(lp(noise(0.25), 150) * env(int(0.25 * SR), 0.002, 0.2) * 4, metal(0.4, 95, damp=10) * 0.4), 0.88)
    save('door', room(mix(whine, rum, thud), 0.35, 0.25), 0.75)
ALL = dict(roll=roll, rollmetal=rollmetal, jump=jump, land=land, take=take, place=place, build=build, coins=coins, buy=buy, roar=roar, dive=dive, gulp=gulp, hum=hum, click=click, jet=jet, suit=suit, lock=lock, door=door)
for k in (sys.argv[2:] or ALL): ALL[k]()
