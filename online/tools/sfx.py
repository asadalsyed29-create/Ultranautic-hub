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
    hum *= 0.85 + 0.15 * np.sin(2 * np.pi * 3 * t)
    whine = 0.12 * np.sin(2 * np.pi * 880 * t + 0.6 * np.sin(2 * np.pi * 0.5 * t)) + 0.05 * np.sin(2 * np.pi * 1320 * t)
    air = noise(L + 1); air = bp(air, 200, 1800)[SR // 2: SR // 2 + len(t)]
    rumble = lp(noise(L + 1), 90)[SR // 2: SR // 2 + len(t)] * 6
    y = hum * 0.5 + whine + air * 0.5 + rumble * 0.6
    X = int(0.5 * SR); f = np.linspace(0, 1, X)  # crossfade the noise seam
    y2 = y.copy(); y2[:X] = y[:X] * np.sqrt(f) + y[-X:] * np.sqrt(1 - f); y2 = y2[:-X]
    save('engine', y2, 0.6, loop=True)

def whoosh(s, f0, f1, curve=1.0):
    return sweep_lp(noise(s), f0, f1, curve)

def shipArrive():  # a ship flies in overhead and slows to a hover
    s = 3.2; t = T(s)
    w = whoosh(s, 300, 2200, 0.6) * env(len(t), 1.6, 1.6, 0, 1.5)
    f = 140 * (1 - 0.35 * np.clip(t / 2.2, 0, 1)); dop = np.sin(fm(t, f)) * env(len(t), 1.8, 1.4, 0, 1.4)
    save('shipArrive', room(w * 0.7 + dop * 0.35 + lp(noise(s), 70) * 4 * env(len(t), 1.5, 1.7), 0.5, 0.2))

def shipLand():  # skids touch down: heavy thump, metal creak, engines spool down, hiss
    thud = lp(noise(0.6), 120) * 8 * env(int(0.6 * SR), 0.004, 0.5, 0, 3) + np.sin(2 * np.pi * 48 * T(0.6)) * env(int(0.6 * SR), 0.003, 0.5, 0, 3)
    clank = metal(1.0, 180, damp=5) * 0.35
    t = T(2.0); down = np.sin(fm(t, 220 * np.exp(-t * 1.2) + 40)) * env(len(t), 0.01, 1.9) * 0.3
    hiss = hp(noise(1.4), 3000) * env(int(1.4 * SR), 0.05, 1.3) * 0.25
    save('shipLand', room(mix(thud, at(clank, 0.03), down, at(hiss, 0.35)), 0.6, 0.22))

def shipTakeoff():  # engines spool up into a roar and lift away
    s = 3.0; t = T(s)
    up = np.sin(fm(t, 60 + 260 * (t / s) ** 1.4)) * 0.35 + 0.15 * np.sin(fm(t, 2 * (60 + 260 * (t / s) ** 1.4)))
    roar = whoosh(s, 150, 3500, 0.7) * np.minimum(1, t / 1.6) * 1.2
    rum = lp(noise(s), 80) * 6 * np.minimum(1, t / 1.2)
    y = (up + roar + rum) * env(len(t), 0.4, 1.0, 1.6, 1.5)
    save('shipTakeoff', room(y, 0.6, 0.2))

def ramp(open_):  # hydraulic ramp: pump whine, motor, then a heavy clunk at the end
    s = 1.6; t = T(s)
    k = t / s if open_ else 1 - t / s
    whine = np.sin(fm(t, 300 + 160 * k)) * 0.18 + np.sin(fm(t, 600 + 320 * k)) * 0.06
    motor = bp(noise(s), 80, 400) * 0.6 * (0.8 + 0.2 * np.sin(2 * np.pi * 23 * t))
    body = (whine + motor) * env(len(t), 0.08, 0.2, s - 0.35, 1)
    hiss = hp(noise(0.5), 2500) * env(int(0.5 * SR), 0.005, 0.45) * 0.3
    clunk = mix(lp(noise(0.5), 200) * 6 * env(int(0.5 * SR), 0.002, 0.4, 0, 3), metal(0.8, 120 if open_ else 150, damp=7) * 0.4)
    save('rampOpen' if open_ else 'rampClose', room(mix(hiss if open_ else np.zeros(1), body, at(clunk, s - 0.15)), 0.5, 0.25))

def seat():  # dropping into a padded seat, buckle click
    s = 0.5; t = T(s)
    cush = lp(noise(s), 400) * env(len(t), 0.01, 0.3, 0, 2) * 2 + np.sin(2 * np.pi * 70 * t) * env(len(t), 0.005, 0.2, 0, 3) * 0.5
    cloth = bp(noise(0.3), 1500, 5000) * env(int(0.3 * SR), 0.02, 0.25) * 0.15
    click = mix(metal(0.15, 2400, damp=40) * 0.4, hp(noise(0.01), 4000) * 0.5)
    click2 = metal(0.12, 2900, damp=45) * 0.3
    save('seat', room(mix(cush, cloth, at(click, 0.33), at(click2, 0.38)), 0.3, 0.15))

def reentry():  # hitting the air from space: rising fiery roar with crackle, then it eases off
    s = 4.0; t = T(s)
    roar = sweep_lp(noise(s), 200, 2500, 0.5) * env(len(t), 1.2, 2.2, 0.6, 1.4) * 1.3
    rum = lp(noise(s), 60) * 8 * env(len(t), 1.0, 2.5, 0.5, 1.5)
    crack = np.zeros(len(t))
    for _ in range(140):
        i = int(R.uniform(0.3, 3.2) * SR); n = int(R.uniform(0.004, 0.02) * SR)
        crack[i:i + n] += hp(R.standard_normal(n), 1500) * R.uniform(0.3, 1) * np.exp(-np.arange(n) / (n / 4))
    crack *= env(len(t), 1.0, 2.2, 0.4, 1.2)
    save('reentry', roar + rum + crack * 0.7)

def warp():  # the Rip pulls you through: a reversed swell into a deep whoomp, then a ringing tail
    s = 1.4; t = T(s)
    swell = sweep_lp(noise(s), 100, 6000, 2.5) * (t / s) ** 2.5 * 1.2
    tone = np.sin(fm(t, 80 + 900 * (t / s) ** 3)) * (t / s) ** 2 * 0.4
    s2 = 2.6; t2 = T(s2)
    boom = np.sin(fm(t2, 30 + 90 * np.exp(-t2 * 5))) * env(len(t2), 0.005, 2.2, 0, 2.5) * 1.2 + lp(noise(s2), 150) * 5 * env(len(t2), 0.003, 1.2, 0, 3)
    ring = sum(np.sin(2 * np.pi * f * t2) * g for f, g in [(220, 0.3), (330, 0.2), (495, 0.15), (660, 0.1)]) * env(len(t2), 0.05, 2.4, 0, 2) * 0.4
    save('warp', room(mix(swell + tone, at(boom + ring, s)), 0.9, 0.35))

def spaceEnter():  # leaving the atmosphere: the roar thins out to silence and a low hum
    s = 3.4; t = T(s)
    air = sweep_lp(noise(s), 3000, 120, 0.7) * env(len(t), 0.02, 3.2, 0, 1.2) * 1.3
    hum = (np.sin(2 * np.pi * 55 * t) + 0.4 * np.sin(2 * np.pi * 82.5 * t)) * np.clip((t - 1.2) / 1.0, 0, 1) * env(len(t), 0.01, 1.4, 1.9, 2) * 0.3
    pad = sum(np.sin(2 * np.pi * f * t + p) * g for f, g, p in [(220, 0.12, 0), (277.2, 0.09, 1), (329.6, 0.08, 2), (440, 0.04, 3)]) * np.clip((t - 1.0) / 1.2, 0, 1) * env(len(t), 0.01, 1.6, 1.7, 1.5)
    save('spaceEnter', room(air + hum + pad, 1.2, 0.3))

def tether():  # a magnetic clamp locks on and the cable pulls taut
    c = mix(metal(1.2, 260, damp=4) * 0.6, lp(noise(0.3), 300) * 4 * env(int(0.3 * SR), 0.002, 0.25, 0, 3))
    s = 0.9; t = T(s)
    twang = np.sin(fm(t, 95 + 30 * np.exp(-t * 8))) * env(len(t), 0.005, 0.85, 0, 2) * 0.5 + np.sin(fm(t, 190 + 60 * np.exp(-t * 8))) * env(len(t), 0.005, 0.6, 0, 2) * 0.2
    mag = np.sin(2 * np.pi * 120 * T(0.6)) * env(int(0.6 * SR), 0.01, 0.5) * 0.15
    save('tether', room(mix(c, mag, at(twang, 0.12)), 0.5, 0.22))

def beam(up):  # a beam of light lifts you to the mothership (up) or sets you down on a planet (down)
    s = 2.4; t = T(s); k = t / s if up else 1 - t / s
    sh = np.zeros(len(t))
    for i, base in enumerate([523.3, 659.3, 784, 1046.5, 1318.5]):  # a shimmering chord, each note trembling a little
        f = base * (0.75 + 0.5 * k) * (1 + 0.004 * np.sin(2 * np.pi * (6 + i) * t + i))
        sh += np.sin(fm(t, f)) * (0.5 + 0.5 * np.sin(2 * np.pi * (11 + 3 * i) * t + i)) * (0.35 - i * 0.04)
    sparkle = np.zeros(len(t))
    for _ in range(90):
        i = int(R.uniform(0.05, 2.1) * SR); n = int(0.06 * SR); f = R.uniform(2500, 6000)
        sparkle[i:i + n] += np.sin(2 * np.pi * f * np.arange(n) / SR) * np.exp(-np.arange(n) / (n / 5)) * R.uniform(0.05, 0.2)
    air = sweep_lp(noise(s), 400 if up else 4000, 4000 if up else 400, 1) * 0.35
    y = (sh + sparkle + air) * env(len(t), 0.35, 0.9, 1.1, 1.6)
    if not up:  # feet touch the ground
        y = mix(y, at(lp(noise(0.4), 150) * 4 * env(int(0.4 * SR), 0.003, 0.35, 0, 3), 2.1))
    save('beamUp' if up else 'beamDown', room(y, 0.8, 0.3))

engine(); shipArrive(); shipLand(); shipTakeoff(); ramp(True); ramp(False); seat(); reentry(); warp(); spaceEnter(); tether(); beam(True); beam(False)
