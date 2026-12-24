// Builds worker/ai/chess-engine.js from Chess Multiverse itself (chess/index.html), so the AI version of the hub
// always plays with the same engine and piece names as the real game. Runs before every deploy (wrangler.jsonc "build").
// If anything goes wrong the last built file is kept, so a deploy never fails because of this.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..'), out = path.join(__dirname, 'chess-engine.js');
try {
  const h = fs.readFileSync(path.join(root, 'chess', 'index.html'), 'utf8');
  const eng = (h.match(/<script id="eng">([\s\S]*?)<\/script>/) || [])[1];
  const grab = name => (h.match(new RegExp('\\nvar ' + name + '=(\\{[^\\n]*?\\});')) || [])[1];
  const TNAME = grab('TNAME'), TCH = grab('TCH');
  const PDESC = (h.match(/^var PDESC=.*$/m) || [''])[0] + '\n' + (h.match(/^Object\.assign\(PDESC,.*$/gm) || []).join('\n'); // what each piece does
  if (!eng || !TNAME || !TCH || !/function think\(/.test(eng) || !/function legal\(/.test(eng)) throw new Error('could not find the engine in chess/index.html');
  const body = eng.replace(/if\(typeof self!=='undefined'&&typeof window==='undefined'\)\{[\s\S]*$/, ''); // the page's bot-worker hook isn't needed here
  fs.writeFileSync(out, '// MADE BY worker/ai/extract.js FROM chess/index.html: DO NOT EDIT. Edit Chess Multiverse and this is rebuilt.\n' +
    body + '\nvar TNAME=' + TNAME + ';\nvar TCH=' + TCH + ';\n' + (PDESC.startsWith('var PDESC=') ? PDESC : 'var PDESC={};') + '\n' +
    'export { WALL, VAL, newGame, legal, make, unmake, inCheck, think, side, typ, TNAME, TCH, PDESC, Search };\n');
  console.log('AI hub: chess engine rebuilt from Chess Multiverse (' + body.length + ' bytes)');
} catch (e) {
  console.log('AI hub: kept the last chess engine (' + e.message + ')');
}
