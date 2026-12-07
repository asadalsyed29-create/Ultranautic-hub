# Makes the Lorinix voices from js/lorinix-lines.js:   python3 tools/voices.py [who ...]
# Tobin = Piper (en_GB alan, medium); the Storm Band = Flite voices, pitched so each sounds like himself.
import json, os, subprocess, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PIPER_MODEL = os.environ.get('PIPER_MODEL', 'en_GB-alan-medium.onnx')
data = json.loads(subprocess.check_output(['node', '-e', "const fs=require('fs'),vm=require('vm'),c={};vm.createContext(c);vm.runInContext(fs.readFileSync('js/lorinix-lines.js','utf8')+';this.L=LOR_LINES',c);console.log(JSON.stringify(c.L))"], cwd=ROOT))
# flite voice, pitch factor (1 = as is), speed
VO = {'congestus': ('kal16', 0.86, 0.95), 'hailstorm': ('awb', 0.94, 0.95), 'balllightning': ('slt', 1.16, 1.05), 'pistorm': ('kal', 1.0, 1.12), 'supercell': ('rms', 0.88, 0.92)}
def lines(who):
    out = {}
    for k, v in data[who].items():
        if not isinstance(v, list): continue
        for e in v:
            for q in (e if e and isinstance(e[0], list) else [e]): out[q[0]] = q[1]
    return out
for who in (sys.argv[1:] or list(data)):
    d = os.path.join(ROOT, 'voice', who); os.makedirs(d, exist_ok=True)
    for n, text in sorted(lines(who).items()):
        wav = tempfile.mktemp(suffix='.wav'); dst = os.path.join(d, '%02d.mp3' % n)
        if who == 'tobin':
            subprocess.run(['piper', '-m', PIPER_MODEL, '-f', wav, '--length-scale', '1.02', '--sentence-silence', '0.25'], input=text.encode(), check=True, capture_output=True)
            af = 'highpass=f=70,loudnorm=I=-17:TP=-2'
        else:
            v, p, sp = VO[who]
            subprocess.run(['flite', '-voice', v, '-t', text, '-o', wav], check=True, stdin=subprocess.DEVNULL)
            sr = 16000 if v != 'kal' else 8000
            af = 'asetrate=%d,aresample=22050,atempo=%.4f,highpass=f=60,loudnorm=I=-17:TP=-2' % (int(sr * p), sp / p)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', af, '-ac', '1', '-ar', '22050', '-b:a', '56k', dst], check=True, stdin=subprocess.DEVNULL)
        os.remove(wav); print(who, n, os.path.getsize(dst))
