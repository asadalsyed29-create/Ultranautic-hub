import json
m=json.load(open('/home/user/smp/meta.json'))
out={}
for k,v in m.items():
    e={'n':v['n']}
    if v['l']: e['s']=1; e['l']={int(a):b for a,b in v['l'].items()}
    if v.get('v'): e['v']=1
    out[k]=e
js='/* sample sets made by music/tools/render.py: n = recorded notes (every 3 semitones), s = sustained (looped, l = loop start/end seconds), v = has a soft layer */\nconst SMPSETS = '+json.dumps(out,separators=(',',':'))+';\n'
open('/home/user/ultranautic-hub/music/src/js/03a-smpsets.js','w').write(js)
