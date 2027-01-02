// Galaxy Translator languages. Each one turns normal text into code (enc) and code back into text (dec).
// dec returns null when the text can't be that language (the cracker uses this to skip it).
const Langs = (() => {
  const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  const AB = 'abcdefghijklmnopqrstuvwxyz';
  const isUp = c => c !== c.toLowerCase();
  const keep = (c, n) => isUp(c) ? n.toUpperCase() : n;
  const int = (v, d) => { const n = Math.round(Number(v)); return isFinite(n) ? n : d; };
  const mod = (a, n) => ((a % n) + n) % n;
  const chars = s => Array.from(s);
  // seeded random so a code made with "random" can still be decoded with the same key
  const rnd = seed => { let h = 1779033703 ^ String(seed).length; for (const c of String(seed)) { h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = h << 13 | h >>> 19; } let a = h >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const keyPos = {}; ROWS.forEach((r, ri) => chars(r).forEach((c, i) => keyPos[c] = [ri, i]));
  const keyShift = (c, n) => { const p = keyPos[c.toLowerCase()]; if (!p) return c; const r = ROWS[p[0]]; return keep(c, r[mod(p[1] + n, r.length)]); };
  // a one-to-one swap table, both ways
  const table = (from, to) => { const f = chars(from), t = chars(to), e = {}, d = {}; f.forEach((c, i) => { e[c] = t[i]; d[t[i]] = c; }); return { e, d }; };
  const mapEnc = (T, lower) => s => chars(s).map(c => T.e[c] ?? (lower && T.e[c.toLowerCase()]) ?? c).join('');
  const mapDec = T => s => chars(s).map(c => T.d[c] ?? c).join('');

  // the phone keyboard's symbol layer: the symbol on the same key as each letter
  const SYM = table('qwertyuiopasdfghjklzxcvbnm', '1234567890@#$_&-+()*"\':;!?');
  const caesar = (s, n) => chars(s).map(c => { const i = AB.indexOf(c.toLowerCase()); return i < 0 ? c : keep(c, AB[mod(i + n, 26)]); }).join('');
  const ATB = table(AB + AB.toUpperCase(), chars(AB).reverse().join('') + chars(AB).reverse().join('').toUpperCase());
  const VOW = table('aeiouAEIOU', 'eiouaEIOUA');
  const MIR = table('qwertyuiopasdfghjklzxcvbnmQWERTYUIOPASDFGHJKLZXCVBNM', 'poiuytrewqlkjhgfdsamnbvcxzPOIUYTREWQLKJHGFDSAMNBVCXZ');
  // QWERTY keys typed on a phone set to Dvorak
  const DV = table("qwertyuiopasdfghjkl;zxcvbnm,./QWERTYUIOPASDFGHJKL:ZXCVBNM<>?", "',.pyfgcrlaoeuidhtns;qjkxbmwvz\"<>PYFGCRLAOEUIDHTNS:QJKXBMWVZ");
  const LEET = table('aeiostbg', '43105789');
  const UPS = table("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?'\"()[]{}<>&_;", "ɐqɔpǝɟƃɥᴉɾʞlɯuodbɹsʇnʌʍxʎz∀ᗺƆᗡƎℲ⅁HIſꓘ˥WNOԀῸᴚS⊥∩ΛMX⅄Z0ƖᄅƐㄣϛ9ㄥ86˙'¡¿,„)(][}{><⅋‾؛");
  const FULL = table(chars('!"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~ ').join(''), chars('！＂＃＄％＆＇（）＊＋，－．／０１２３４５６７８９：；＜＝＞？＠ＡＢＣＤＥＦＧＨＩＪＫＬＭＮＯＰＱＲＳＴＵＶＷＸＹＺ［＼］＾＿｀ａｂｃｄｅｆｇｈｉｊｋｌｍｎｏｐｑｒｓｔｕｖｗｘｙｚ｛｜｝～　').join(''));
  const SMALL = table(AB, 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ');
  const CIRC = table(AB + AB.toUpperCase() + '0123456789', 'ⓐⓑⓒⓓⓔⓕⓖⓗⓘⓙⓚⓛⓜⓝⓞⓟⓠⓡⓢⓣⓤⓥⓦⓧⓨⓩⒶⒷⒸⒹⒺⒻⒼⒽⒾⒿⓀⓁⓂⓃⓄⓅⓆⓇⓈⓉⓊⓋⓌⓍⓎⓏ⓪①②③④⑤⑥⑦⑧⑨');
  const BRA = table(AB, '⠁⠃⠉⠙⠑⠋⠛⠓⠊⠚⠅⠇⠍⠝⠕⠏⠟⠗⠎⠞⠥⠧⠺⠭⠽⠵');
  // Galaxy Translator's own star alphabet
  const STAR = table(AB, '⊙⊕⊗⊘⊚⊛⊜◈◇◆△▽⟡✦✧⋆☉☽⊹⌬⏣⎔⌖⍟⎊⏂');
  const MORSE = { a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---', k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.', '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--', '/': '-..-.', '(': '-.--.', ')': '-.--.-', '&': '.-...', ':': '---...', ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-', '_': '..--.-', '"': '.-..-.', '$': '...-..-', '@': '.--.-.' };
  const NATO = { a: 'Alfa', b: 'Bravo', c: 'Charlie', d: 'Delta', e: 'Echo', f: 'Foxtrot', g: 'Golf', h: 'Hotel', i: 'India', j: 'Juliett', k: 'Kilo', l: 'Lima', m: 'Mike', n: 'November', o: 'Oscar', p: 'Papa', q: 'Quebec', r: 'Romeo', s: 'Sierra', t: 'Tango', u: 'Uniform', v: 'Victor', w: 'Whiskey', x: 'Xray', y: 'Yankee', z: 'Zulu', 0: 'Zero', 1: 'One', 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Nine' };
  const PHONE = { a: '2', b: '22', c: '222', d: '3', e: '33', f: '333', g: '4', h: '44', i: '444', j: '5', k: '55', l: '555', m: '6', n: '66', o: '666', p: '7', q: '77', r: '777', s: '7777', t: '8', u: '88', v: '888', w: '9', x: '99', y: '999', z: '9999' };
  const TAP = 'abcdefghijlmnopqrstuvwxyz'; // K is sent as C
  const inv = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [v.toLowerCase(), k]));
  const MORSE_D = inv(MORSE), NATO_D = inv(NATO), PHONE_D = inv(PHONE);
  // spelled codes: letters become tokens split by spaces, words split by " / "
  const spellEnc = (s, f) => s.split(/\s+/).filter(Boolean).map(w => chars(w).map(c => f(c.toLowerCase()) ?? c).join(' ')).join(' / ');
  const spellDec = (s, f, strict) => { if (!s.trim()) return ''; let bad = 0, good = 0; const out = s.trim().split(/\s*\/\s*|\s{3,}/).map(w => w.split(/\s+/).filter(Boolean).map(t => { const r = f(t.toLowerCase()); if (r == null) { if (strict && strict.test(t)) bad++; return t; } good++; return r; }).join('')).join(' '); return strict && (bad || !good) ? null : out; };
  const utf8 = s => new TextEncoder().encode(s);
  const fromBytes = b => { try { return new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(b)); } catch (e) { return null; } };
  const numEnc = (base, w) => s => Array.from(utf8(s)).map(b => b.toString(base).padStart(w, '0')).join(' ');
  const numDec = (base, re) => s => { const t = s.trim().split(/[\s,]+/).filter(Boolean); if (!t.length) return ''; if (!t.every(x => re.test(x))) return null; const b = t.map(x => parseInt(x, base)); return b.some(x => x > 255) ? null : fromBytes(b); };
  const rail = (s, n, back) => { const a = chars(s); n = Math.max(2, int(n, 3)); if (n >= a.length) return s; const idx = a.map((_, i) => { const c = 2 * (n - 1), p = i % c; return p < n ? p : c - p; }); const order = a.map((_, i) => i).sort((x, y) => idx[x] - idx[y] || x - y); const out = []; if (!back) order.forEach(i => out.push(a[i])); else order.forEach((i, k) => out[i] = a[k]); return out.join(''); };
  const vig = (s, key, back) => { const k = chars(String(key).toLowerCase()).map(c => AB.indexOf(c)).filter(i => i >= 0); if (!k.length) return s; let j = 0; return chars(s).map(c => { const i = AB.indexOf(c.toLowerCase()); if (i < 0) return c; const n = k[j++ % k.length]; return keep(c, AB[mod(i + (back ? -n : n), 26)]); }).join(''); };
  const scrambleT = key => { const r = rnd('mix:' + key), a = chars(AB); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } const s = a.join(''); return table(AB + AB.toUpperCase(), s + s.toUpperCase()); };
  const MARKS = chars('\u0300\u0301\u0302\u0303\u0304\u0306\u0307\u0308\u030A\u030B\u030C\u0310\u0311\u0312\u031B\u0323\u0324\u0325\u0326\u0327\u0328\u032D\u032E\u0330\u0331\u0334\u0335\u0336\u0337\u0338\u0346\u034A\u0350\u0357');

  // Right / Left: each letter moves along its keyboard row, wrapping round at the ends
  const keysDirs = (s, o) => { const R = Math.max(0, int(o.right, 1)), L = Math.max(0, int(o.left, 0)); const r = o.random ? rnd('keys:' + (o.seed ?? '')) : null; let k = 0; return chars(s).map(c => { if (!keyPos[c.toLowerCase()]) return 0; let right; if (R && L) right = r ? r() < 0.5 : ((k % 2 === 0) === (o.start !== 'left')); else right = R > 0; k++; return right ? R : -L; }); };
  const keysRun = (s, o, back) => { const d = keysDirs(s, o); return chars(s).map((c, i) => d[i] ? keyShift(c, back ? -d[i] : d[i]) : c).join(''); };
  const keysName = o => { const R = Math.max(0, int(o.right, 1)), L = Math.max(0, int(o.left, 0)); if (R && L) return (o.random ? 'Random ' : '') + `Right ${R} + Left ${L}`; return R ? `Right ${R}` : L ? `Left ${L}` : 'Right / Left (off)'; };

  const L = [
    { id: 'keys', name: 'Right / Left', group: 'Keyboard', help: 'Each letter moves along its keyboard row. Set both to take turns: right, left, right... Random picks right or left at random for each letter (the same key number always gives the same code).', label: keysName,
      opts: [{ k: 'right', label: 'Right', type: 'num', def: 1, min: 0 }, { k: 'left', label: 'Left', type: 'num', def: 0, min: 0 }, { k: 'start', label: 'Start with', type: 'seg', def: 'right', choices: [['right', 'Right'], ['left', 'Left']], when: o => int(o.right, 1) > 0 && int(o.left, 0) > 0 && !o.random }, { k: 'random', label: 'Random instead of taking turns', type: 'chk', def: false, when: o => int(o.right, 1) > 0 && int(o.left, 0) > 0 }, { k: 'seed', label: 'Random key', type: 'text', def: '1', when: o => o.random && int(o.right, 1) > 0 && int(o.left, 0) > 0 }],
      enc: (s, o) => keysRun(s, o), dec: (s, o) => keysRun(s, o, true) },
    { id: 'symbols', name: 'Symbols', group: 'Keyboard', help: 'Each letter becomes the symbol on the same key of the phone keyboard (q to p = 1 to 0, a to l = @ # $ _ & - + ( ), z to m = * " \' : ; ! ?).', enc: mapEnc(SYM, true), dec: mapDec(SYM) },
    { id: 'mirror', name: 'Keyboard mirror', group: 'Keyboard', help: 'Each letter swaps with the key on the other end of its row (q and p, a and l, z and m).', enc: mapEnc(MIR), dec: mapDec(MIR) },
    { id: 'dvorak', name: 'Dvorak keyboard', group: 'Keyboard', help: 'What you get when you type on a keyboard set to Dvorak.', enc: mapEnc(DV), dec: mapDec(DV) },
    { id: 'phone', name: 'Phone keypad', group: 'Keyboard', help: 'Old phone typing: press 2 once for A, twice for B.', enc: s => spellEnc(s, c => PHONE[c]), dec: s => spellDec(s, t => PHONE_D[t], /^[2-9]+$/) },

    { id: 'reverse', name: 'Reversed', group: 'Order', help: 'The whole text read backwards.', enc: s => chars(s).reverse().join(''), dec: s => chars(s).reverse().join('') },
    { id: 'revwords', name: 'Each word backwards', group: 'Order', help: 'Every word is spelled backwards but stays in its place.', enc: s => s.replace(/\S+/g, w => chars(w).reverse().join('')), dec: s => s.replace(/\S+/g, w => chars(w).reverse().join('')) },
    { id: 'wordorder', name: 'Word order flipped', group: 'Order', help: 'The last word comes first.', enc: s => s.split(/(\s+)/).reverse().join(''), dec: s => s.split(/(\s+)/).reverse().join('') },
    { id: 'pairs', name: 'Swap pairs', group: 'Order', help: 'Every two letters swap places: hello becomes ehllo.', enc: s => { const a = chars(s); for (let i = 0; i + 1 < a.length; i += 2) [a[i], a[i + 1]] = [a[i + 1], a[i]]; return a.join(''); }, dec: s => { const a = chars(s); for (let i = 0; i + 1 < a.length; i += 2) [a[i], a[i + 1]] = [a[i + 1], a[i]]; return a.join(''); } },
    { id: 'rail', name: 'Zigzag', group: 'Order', help: 'The letters are written in a zigzag over a few lines, then read line by line.', label: o => `Zigzag ${Math.max(2, int(o.n, 3))} lines`, opts: [{ k: 'n', label: 'Lines', type: 'num', def: 3, min: 2 }], enc: (s, o) => rail(s, o.n), dec: (s, o) => rail(s, o.n, true) },

    { id: 'caesar', name: 'Alphabet shift', group: 'Letters', help: 'Each letter moves along the alphabet, wrapping from Z back to A.', label: o => `Alphabet shift ${int(o.n, 3)}`, opts: [{ k: 'n', label: 'Shift by', type: 'num', def: 3 }], enc: (s, o) => caesar(s, int(o.n, 3)), dec: (s, o) => caesar(s, -int(o.n, 3)) },
    { id: 'rot13', name: 'ROT13', group: 'Letters', help: 'Alphabet shift by 13. Doing it twice gives the text back.', enc: s => caesar(s, 13), dec: s => caesar(s, 13) },
    { id: 'atbash', name: 'Backwards alphabet', group: 'Letters', help: 'A swaps with Z, B with Y, and so on.', enc: mapEnc(ATB), dec: mapDec(ATB) },
    { id: 'vigenere', name: 'Secret word', group: 'Letters', help: 'A secret word shifts each letter by a different amount. Only someone with the same word can decode it.', label: o => `Secret word "${o.key || ''}"`, opts: [{ k: 'key', label: 'Secret word', type: 'text', def: 'galaxy' }], enc: (s, o) => vig(s, o.key), dec: (s, o) => vig(s, o.key, true) },
    { id: 'scramble', name: 'Scrambled alphabet', group: 'Letters', help: 'The alphabet is shuffled by a key, and each letter swaps for its shuffled partner.', label: o => `Scrambled alphabet (key ${o.key || ''})`, opts: [{ k: 'key', label: 'Key', type: 'text', def: 'star' }], enc: (s, o) => mapEnc(scrambleT(o.key))(s), dec: (s, o) => mapDec(scrambleT(o.key))(s) },
    { id: 'vowels', name: 'Vowel shift', group: 'Letters', help: 'Each vowel moves to the next one: a to e, e to i, i to o, o to u, u to a.', enc: mapEnc(VOW), dec: mapDec(VOW) },
    { id: 'swapcase', name: 'Swap capitals', group: 'Letters', help: 'Capitals become small and small become capitals.', enc: s => chars(s).map(c => isUp(c) ? c.toLowerCase() : c.toUpperCase()).join(''), dec: s => chars(s).map(c => isUp(c) ? c.toLowerCase() : c.toUpperCase()).join('') },
    { id: 'leet', name: 'Leet', group: 'Letters', help: 'Some letters become numbers that look like them: 4 for A, 3 for E, 0 for O.', enc: mapEnc(LEET, true), dec: mapDec(LEET) },

    { id: 'morse', name: 'Morse code', group: 'Codes', help: 'Dots and dashes. Letters are split by spaces, words by /.', enc: s => spellEnc(s, c => MORSE[c]), dec: s => /^[.\-\s/]*$/.test(s) ? spellDec(s, t => MORSE_D[t], /^[.-]+$/) : null },
    { id: 'binary', name: 'Binary', group: 'Codes', help: 'Each letter as eight 1s and 0s.', enc: numEnc(2, 8), dec: numDec(2, /^[01]{1,8}$/) },
    { id: 'hex', name: 'Hex', group: 'Codes', help: 'Each letter as a two-digit hex number.', enc: numEnc(16, 2), dec: numDec(16, /^[0-9a-f]{1,2}$/i) },
    { id: 'octal', name: 'Octal', group: 'Codes', help: 'Each letter as a three-digit octal number.', enc: numEnc(8, 3), dec: numDec(8, /^[0-7]{1,3}$/) },
    { id: 'decimal', name: 'Letter numbers (computer)', group: 'Codes', help: 'Each letter as the number a computer stores for it (A = 65).', enc: numEnc(10, 1), dec: numDec(10, /^\d{1,3}$/) },
    { id: 'a1z26', name: 'A1Z26', group: 'Codes', help: 'A = 1, B = 2 ... Z = 26. Letters split by -, words by spaces.', enc: s => s.split(/(\s+)/).map(w => /\s/.test(w) ? w : chars(w).map(c => { const i = AB.indexOf(c.toLowerCase()); return i < 0 ? c : String(i + 1); }).join('-')).join(''), dec: s => { let bad = 0; const out = s.split(/(\s+)/).map(w => /\s/.test(w) ? w : w.split('-').map(t => { const n = /^\d+$/.test(t) ? +t : 0; if (n >= 1 && n <= 26) return AB[n - 1]; bad++; return t; }).join('')).join(''); return bad && !/[a-z]/i.test(s) && /\d/.test(s) ? out : bad > chars(s).length / 2 ? null : out; } },
    { id: 'base64', name: 'Base64', group: 'Codes', help: 'The way computers send files as text.', enc: s => { let b = ''; utf8(s).forEach(x => b += String.fromCharCode(x)); return btoa(b); }, dec: s => { try { const t = s.replace(/\s+/g, ''); if (!/^[A-Za-z0-9+/]*={0,2}$/.test(t) || t.length % 4) return null; return fromBytes(chars(atob(t)).map(c => c.charCodeAt(0))); } catch (e) { return null; } } },
    { id: 'bacon', name: 'Bacon code', group: 'Codes', help: 'Each letter as five As and Bs.', enc: s => spellEnc(s, c => { const i = AB.indexOf(c); return i < 0 ? null : i.toString(2).padStart(5, '0').replace(/0/g, 'A').replace(/1/g, 'B'); }), dec: s => /[ab]{5}/i.test(s) ? spellDec(s, t => /^[ab]{5}$/.test(t) && parseInt(t.replace(/a/g, '0').replace(/b/g, '1'), 2) < 26 ? AB[parseInt(t.replace(/a/g, '0').replace(/b/g, '1'), 2)] : null, /^[ab]+$/i) : null },
    { id: 'tap', name: 'Tap code', group: 'Codes', help: 'Each letter is two groups of taps: the row, then the column (K is sent as C).', enc: s => spellEnc(s, c => { const i = TAP.indexOf(c === 'k' ? 'c' : c); return i < 0 ? null : '.'.repeat(Math.floor(i / 5) + 1) + ',' + '.'.repeat(i % 5 + 1); }), dec: s => /\.,\./.test(s) ? spellDec(s, t => { const m = t.match(/^(\.{1,5}),(\.{1,5})$/); return m ? TAP[(m[1].length - 1) * 5 + m[2].length - 1] : null; }, /^\.+,\.+$/) : null },
    { id: 'nato', name: 'Radio alphabet', group: 'Codes', help: 'Each letter as its radio word: Alfa, Bravo, Charlie...', enc: s => spellEnc(s, c => NATO[c]), dec: s => spellDec(s, t => NATO_D[t], /^[a-z]{3,}$/i) },

    { id: 'star', name: 'Star glyphs', group: 'Looks', help: 'The Galaxy Translator\'s own alphabet of star signs.', enc: mapEnc(STAR, true), dec: mapDec(STAR) },
    { id: 'upside', name: 'Upside down', group: 'Looks', help: 'Flipped upside down, so it reads from the other side.', enc: s => chars(mapEnc(UPS)(s)).reverse().join(''), dec: s => mapDec(UPS)(chars(s).reverse().join('')) },
    { id: 'full', name: 'Wide letters', group: 'Looks', help: 'Extra wide letters.', enc: mapEnc(FULL), dec: mapDec(FULL) },
    { id: 'small', name: 'Small capitals', group: 'Looks', help: 'Tiny capital letters.', enc: mapEnc(SMALL, true), dec: mapDec(SMALL) },
    { id: 'circle', name: 'Circled', group: 'Looks', help: 'Every letter and number in a circle.', enc: mapEnc(CIRC), dec: mapDec(CIRC) },
    { id: 'braille', name: 'Braille', group: 'Looks', help: 'Raised-dot letters.', enc: mapEnc(BRA, true), dec: mapDec(BRA) },
    { id: 'strike', name: 'Crossed out', group: 'Looks', help: 'A line through every letter.', enc: s => chars(s).map(c => /\s/.test(c) ? c : c + '\u0336').join(''), dec: s => s.replace(/\u0336/g, '') },
    { id: 'glitch', name: 'Glitch', group: 'Looks', help: 'Marks stacked above and below every letter. Decoding takes them off.', label: o => `Glitch ${Math.max(1, int(o.n, 3))}`, opts: [{ k: 'n', label: 'Marks per letter', type: 'num', def: 3, min: 1 }], enc: (s, o) => { const r = rnd('glitch'), n = Math.min(60, Math.max(1, int(o.n, 3))); return chars(s).map(c => /\s/.test(c) ? c : c + Array.from({ length: n }, () => MARKS[Math.floor(r() * MARKS.length)]).join('')).join(''); }, dec: s => s.replace(/[\u0300-\u036f]/g, '') }
  ];
  const byId = Object.fromEntries(L.map(l => [l.id, l]));
  const defaults = id => Object.fromEntries((byId[id].opts || []).map(o => [o.k, o.def]));
  const label = st => { const l = byId[st.id]; return l.label ? l.label(st.o) : l.name; };
  const encode = (s, chain) => chain.reduce((t, st) => byId[st.id].enc(t, st.o), s);
  const decode = (s, chain) => { let t = s; for (let i = chain.length - 1; i >= 0; i--) { const r = byId[chain[i].id].dec(t, chain[i].o); t = r == null ? t : r; } return t; };
  return { L, byId, defaults, label, encode, decode, int };
})();
if (typeof module !== 'undefined') module.exports = Langs;
