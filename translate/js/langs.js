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

  // ---- helpers for the extra ciphers ----
  const kNums = key => Array.isArray(key) ? key : chars(String(key || '').toLowerCase()).map(c => AB.indexOf(c)).filter(i => i >= 0);
  const letters = (s, f) => chars(s).map(c => { const i = AB.indexOf(c.toLowerCase()); return i < 0 ? c : keep(c, AB[f(i)]); }).join('');
  const keyed = (s, key, f) => { const k = kNums(key); if (!k.length) return s; let j = 0; return letters(s, p => f(p, k[j++ % k.length])); };
  const digitsKey = key => chars(String(key || '')).filter(c => /\d/.test(c)).map(Number);
  const porta = (p, k) => { const pair = Math.floor(k / 2); return p < 13 ? 13 + mod(p + pair, 13) : mod(p - 13 - pair, 13); };
  const autokey = (s, key, back) => { const st = kNums(key); if (!st.length) return s; let j = 0; return letters(s, p => { const k = st[j++]; const out = back ? mod(p - k, 26) : mod(p + k, 26); st.push(back ? out : p); return out; }); };
  const affA = a => { let x = mod(int(a, 5), 26); while (x % 2 === 0 || x === 13) x = mod(x + 1, 26); return x; };
  const inv26 = a => { for (let x = 1; x < 26; x++) if (a * x % 26 === 1) return x; return 1; };
  const uniq = s => Array.from(new Set(chars(s))).join('');
  const kwT = key => { const a = uniq(chars(String(key || '').toLowerCase()).filter(c => AB.includes(c)).join('') + AB); return table(AB + AB.toUpperCase(), a + a.toUpperCase()); };
  const SQ = 'abcdefghiklmnopqrstuvwxyz';
  const kwSquare = key => uniq(chars(String(key || '').toLowerCase().replace(/j/g, 'i')).filter(c => SQ.includes(c)).join('') + SQ);
  const colOrder = key => { const k = chars(String(key || '').toLowerCase()).filter(c => /[a-z0-9]/.test(c)); const kk = k.length >= 2 ? k : chars('star'); return kk.map((c, i) => i).sort((a, b) => kk[a] < kk[b] ? -1 : kk[a] > kk[b] ? 1 : a - b); };
  const columnar = (s, order, back) => { const a = chars(s), n = order.length, cols = order.map(j => { const L = []; for (let i = j; i < a.length; i += n) L.push(i); return L; }); const out = []; let k = 0; cols.forEach(L => L.forEach(i => { if (back) out[i] = a[k++]; else out.push(a[i]); })); return out.join(''); };
  const bifid = (s, key, back) => { const sq = kwSquare(key), a = chars(s), pos = []; a.forEach((c, i) => { const l = c.toLowerCase().replace('j', 'i'); if (sq.includes(l)) pos.push(i); }); const rc = pos.map(i => { const x = sq.indexOf(a[i].toLowerCase().replace('j', 'i')); return [Math.floor(x / 5), x % 5]; }); let seq; if (!back) seq = rc.map(p => p[0]).concat(rc.map(p => p[1])); else { const flat = rc.flat(), n = rc.length; seq = []; for (let i = 0; i < n; i++) seq.push(flat[i]); for (let i = 0; i < n; i++) seq.push(flat[n + i]); } const out = a.slice(); pos.forEach((i, k) => { let r, c; if (!back) { r = seq[2 * k]; c = seq[2 * k + 1]; } else { r = seq[k]; c = seq[rc.length + k]; } out[i] = keep(a[i], sq[r * 5 + c]); }); return out.join(''); };
  const playfair = (s, key, back) => { const sq = kwSquare(key), t = chars(s.toLowerCase().replace(/j/g, 'i')).filter(c => sq.includes(c)); const pairs = []; if (back) { for (let i = 0; i < t.length; i += 2) pairs.push([t[i], t[i + 1] || 'x']); } else { for (let i = 0; i < t.length;) { const a = t[i]; let b = t[i + 1]; if (!b || a === b) { b = a === 'x' ? 'q' : 'x'; i += 1; } else i += 2; pairs.push([a, b]); } } const d = back ? -1 : 1; return pairs.map(([a, b]) => { const x = sq.indexOf(a), y = sq.indexOf(b), ra = Math.floor(x / 5), ca = x % 5, rb = Math.floor(y / 5), cb = y % 5; if (ra === rb) return sq[ra * 5 + mod(ca + d, 5)] + sq[rb * 5 + mod(cb + d, 5)]; if (ca === cb) return sq[mod(ra + d, 5) * 5 + ca] + sq[mod(rb + d, 5) * 5 + cb]; return sq[ra * 5 + cb] + sq[rb * 5 + ca]; }).join(back ? '' : ' ').toUpperCase(); };
  const rot5 = s => s.replace(/\d/g, c => String((+c + 5) % 10));
  const rot47 = s => chars(s).map(c => { const n = c.charCodeAt(0); return n >= 33 && n <= 126 ? String.fromCharCode(33 + (n - 33 + 47) % 94) : c; }).join('');
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII', 'XXIII', 'XXIV', 'XXV', 'XXVI'];
  const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const b32e = bytes => { let bits = 0, v = 0, out = ''; for (const b of bytes) { v = (v << 8) | b; bits += 8; while (bits >= 5) { out += B32[(v >>> (bits - 5)) & 31]; bits -= 5; } } if (bits > 0) out += B32[(v << (5 - bits)) & 31]; while (out.length % 8) out += '='; return out; };
  const b32d = t => { let bits = 0, v = 0; const out = []; for (const c of t.replace(/=+$/, '')) { const i = B32.indexOf(c); if (i < 0) return null; v = (v << 5) | i; bits += 5; if (bits >= 8) { out.push((v >>> (bits - 8)) & 255); bits -= 8; } } return out; };
  const GREEK = table(AB, 'αβψδεφγηιξκλμνοπθρστυϑωχϒζ');
  const RUNES = table(AB, 'ᚨᛒᚲᛞᛖᚠᚷᚺᛁᛃᚴᛚᛗᚾᛟᛈᛩᚱᛊᛏᚢᚡᚹᛪᛦᛉ');
  const OGHAM = table(AB, 'ᚐᚁᚉᚇᚓᚃᚌᚆᚔᚘᚕᚂᚋᚅᚑᚚᚊᚏᚄᚈᚒᚖᚗᚙᚍᚎ');
  const MIRW = table(AB, 'ɒdɔbɘꟻǫʜiꞁʞlmnoqpɿꙅƚuvwxyƹ');
  // fancy letters from Unicode's maths alphabets; a few letters live elsewhere
  const font = (up, lo, dig, holes) => { let f = '', t = ''; for (let i = 0; i < 26; i++) { const U = AB[i].toUpperCase(), l = AB[i]; f += U + l; t += (holes[U] || String.fromCodePoint(up + i)) + (holes[l] || String.fromCodePoint(lo + i)); } if (dig) for (let i = 0; i < 10; i++) { f += i; t += String.fromCodePoint(dig + i); } return table(f, t); };
  const FONTS = [
    ['bold', 'Bold', font(0x1D400, 0x1D41A, 0x1D7CE, {})],
    ['italic', 'Italic', font(0x1D434, 0x1D44E, 0, { h: 'ℎ' })],
    ['bolditalic', 'Bold italic', font(0x1D468, 0x1D482, 0, {})],
    ['script', 'Handwriting', font(0x1D49C, 0x1D4B6, 0, { B: 'ℬ', E: 'ℰ', F: 'ℱ', H: 'ℋ', I: 'ℐ', L: 'ℒ', M: 'ℳ', R: 'ℛ', e: 'ℯ', g: 'ℊ', o: 'ℴ' })],
    ['fraktur', 'Old English', font(0x1D504, 0x1D51E, 0, { C: 'ℭ', H: 'ℌ', I: 'ℑ', R: 'ℜ', Z: 'ℨ' })],
    ['double', 'Outline', font(0x1D538, 0x1D552, 0x1D7D8, { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' })],
    ['sans', 'Clean', font(0x1D5A0, 0x1D5BA, 0x1D7E2, {})],
    ['sansbold', 'Clean bold', font(0x1D5D4, 0x1D5EE, 0x1D7EC, {})],
    ['mono', 'Typewriter', font(0x1D670, 0x1D68A, 0x1D7F6, {})],
    ['super', 'Tiny raised', table(AB + '0123456789', 'ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖ𐞥ʳˢᵗᵘᵛʷˣʸᶻ⁰¹²³⁴⁵⁶⁷⁸⁹'), s => s.toLowerCase()],
    ['boxed', 'Boxed', table(AB.toUpperCase(), chars(AB).map((c, i) => String.fromCodePoint(0x1F130 + i)).join('')), s => s.toUpperCase()],
    ['paren', 'In brackets', table(AB, chars(AB).map((c, i) => String.fromCodePoint(0x249C + i)).join('')), s => s.toLowerCase()]
  ];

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
    { id: 'glitch', name: 'Glitch', group: 'Looks', help: 'Marks stacked above and below every letter. Decoding takes them off.', label: o => `Glitch ${Math.max(1, int(o.n, 3))}`, opts: [{ k: 'n', label: 'Marks per letter', type: 'num', def: 3, min: 1 }], enc: (s, o) => { const r = rnd('glitch'), n = Math.min(60, Math.max(1, int(o.n, 3))); return chars(s).map(c => /\s/.test(c) ? c : c + Array.from({ length: n }, () => MARKS[Math.floor(r() * MARKS.length)]).join('')).join(''); }, dec: s => s.replace(/[\u0300-\u036f]/g, '') },
    // ---- ciphers with a key ----
    { id: 'keyword', name: 'Keyword alphabet', group: 'Ciphers', help: 'The alphabet starts with a keyword (no repeats), then the rest of the letters, and each letter swaps for its partner.', label: o => `Keyword alphabet "${o.key || ''}"`, opts: [{ k: 'key', label: 'Keyword', type: 'text', def: 'galaxy' }], enc: (s, o) => mapEnc(kwT(o.key))(s), dec: (s, o) => mapDec(kwT(o.key))(s) },
    { id: 'affine', name: 'Affine', group: 'Ciphers', help: 'Each letter number is multiplied by A and B is added. A must be odd and not 13.', label: o => `Affine A ${affA(o.a)} B ${int(o.b, 8)}`, opts: [{ k: 'a', label: 'A (multiply)', type: 'num', def: 5, min: 1 }, { k: 'b', label: 'B (add)', type: 'num', def: 8 }], enc: (s, o) => letters(s, i => mod(affA(o.a) * i + int(o.b, 8), 26)), dec: (s, o) => { const ia = inv26(affA(o.a)); return letters(s, i => mod(ia * (i - int(o.b, 8)), 26)); } },
    { id: 'beaufort', name: 'Beaufort', group: 'Ciphers', help: 'Like the secret word cipher, but each letter is taken away from the key letter. Doing it twice gives the text back.', label: o => `Beaufort "${o.key || ''}"`, opts: [{ k: 'key', label: 'Secret word', type: 'text', def: 'galaxy' }], enc: (s, o) => keyed(s, o.key, (p, k) => mod(k - p, 26)), dec: (s, o) => keyed(s, o.key, (p, k) => mod(k - p, 26)) },
    { id: 'autokey', name: 'Autokey', group: 'Ciphers', help: 'A secret word starts the key, then the message itself carries the key on.', label: o => `Autokey "${o.key || ''}"`, opts: [{ k: 'key', label: 'Secret word', type: 'text', def: 'galaxy' }], enc: (s, o) => autokey(s, o.key), dec: (s, o) => autokey(s, o.key, true) },
    { id: 'gronsfeld', name: 'Number key', group: 'Ciphers', help: 'A number key: each digit says how far to shift the next letter (Gronsfeld cipher).', label: o => `Number key ${o.key || ''}`, opts: [{ k: 'key', label: 'Number key', type: 'text', def: '31415' }], enc: (s, o) => keyed(s, digitsKey(o.key), (p, k) => mod(p + k, 26)), dec: (s, o) => keyed(s, digitsKey(o.key), (p, k) => mod(p - k, 26)) },
    { id: 'trithemius', name: 'Growing shift', group: 'Ciphers', help: 'The 1st letter moves 0, the 2nd moves 1, the 3rd moves 2, and so on (Trithemius cipher).', enc: s => { let n = 0; return letters(s, i => mod(i + n++, 26)); }, dec: s => { let n = 0; return letters(s, i => mod(i - n++, 26)); } },
    { id: 'porta', name: 'Porta', group: 'Ciphers', help: 'An old secret word cipher where the same steps both make and undo the code.', label: o => `Porta "${o.key || ''}"`, opts: [{ k: 'key', label: 'Secret word', type: 'text', def: 'galaxy' }], enc: (s, o) => keyed(s, o.key, porta), dec: (s, o) => keyed(s, o.key, porta) },
    { id: 'columnar', name: 'Column swap', group: 'Ciphers', help: 'The text is written in rows under a keyword, then read down the columns in the keyword\'s alphabet order (columnar transposition).', label: o => `Column swap "${o.key || ''}"`, opts: [{ k: 'key', label: 'Keyword', type: 'text', def: 'star' }], enc: (s, o) => columnar(s, colOrder(o.key)), dec: (s, o) => columnar(s, colOrder(o.key), true) },
    { id: 'scytale', name: 'Scytale', group: 'Ciphers', help: 'A strip wound round a stick: the text is written in rows and read down the columns.', label: o => `Scytale ${Math.max(2, int(o.n, 4))}`, opts: [{ k: 'n', label: 'Stick sides', type: 'num', def: 4, min: 2 }], enc: (s, o) => columnar(s, [...Array(Math.max(2, int(o.n, 4))).keys()]), dec: (s, o) => columnar(s, [...Array(Math.max(2, int(o.n, 4))).keys()], true) },
    { id: 'bifid', name: 'Bifid', group: 'Ciphers', help: 'Letters are split into square row and column numbers, mixed, and joined back into letters. J counts as I.', label: o => `Bifid "${o.key || ''}"`, opts: [{ k: 'key', label: 'Keyword (can be empty)', type: 'text', def: '' }], enc: (s, o) => bifid(s, o.key), dec: (s, o) => bifid(s, o.key, true) },
    { id: 'playfair', name: 'Playfair', group: 'Ciphers', help: 'Letter pairs are swapped using a 5 by 5 square. It takes out spaces, J becomes I, and X goes between double letters, so decoding can show extra Xs.', label: o => `Playfair "${o.key || ''}"`, opts: [{ k: 'key', label: 'Keyword', type: 'text', def: 'galaxy' }], enc: (s, o) => playfair(s, o.key), dec: (s, o) => playfair(s, o.key, true) },
    { id: 'polybius', name: 'Polybius square', group: 'Codes', help: 'Each letter as its row and column in a 5 by 5 square (J counts as I): A = 11, B = 12.', enc: s => spellEnc(s, c => { const i = SQ.indexOf(c === 'j' ? 'i' : c); return i < 0 ? null : `${Math.floor(i / 5) + 1}${i % 5 + 1}`; }), dec: s => /\b[1-5]{2}\b/.test(s) ? spellDec(s, t => /^[1-5]{2}$/.test(t) ? SQ[(t[0] - 1) * 5 + (t[1] - 1)] : null, /^[1-5]{2}$/) : null },
    { id: 'rot5', name: 'ROT5 (numbers)', group: 'Letters', help: 'Only numbers move: 0 becomes 5, 1 becomes 6.', enc: rot5, dec: rot5 },
    { id: 'rot18', name: 'ROT18', group: 'Letters', help: 'ROT13 for letters and ROT5 for numbers together.', enc: s => rot5(caesar(s, 13)), dec: s => rot5(caesar(s, 13)) },
    { id: 'rot47', name: 'ROT47', group: 'Letters', help: 'Every letter, number and symbol on the keyboard moves 47 places. Doing it twice gives the text back.', enc: rot47, dec: rot47 },
    // ---- more codes ----
    { id: 'morsesound', name: 'Morse sounds', group: 'Codes', help: 'Morse code said out loud: dit for a dot, dah for a dash.', enc: s => spellEnc(s, c => MORSE[c] && chars(MORSE[c]).map(x => x === '.' ? 'dit' : 'dah').join('-')), dec: s => /\bd[ia][th]\b/i.test(s) ? spellDec(s, t => /^(dit|dah|di)(-(dit|dah|di))*$/.test(t) ? MORSE_D[t.split('-').map(x => x === 'dah' ? '-' : '.').join('')] ?? null : null, /^d/) : null },
    { id: 'roman', name: 'Roman numerals', group: 'Codes', help: 'A1Z26 with Roman numerals: A = I, B = II ... Z = XXVI.', enc: s => s.split(/(\s+)/).map(w => /\s/.test(w) ? w : chars(w).map(c => { const i = AB.indexOf(c.toLowerCase()); return i < 0 ? c : ROMAN[i]; }).join('-')).join(''), dec: s => /^[ivxIVX\-\s\W\d]*$/.test(s) && /[ivx]/i.test(s) ? s.split(/(\s+)/).map(w => /\s/.test(w) ? w : w.split('-').map(t => { const i = ROMAN.indexOf(t.toUpperCase()); return i < 0 ? t : AB[i]; }).join('')).join('') : null },
    { id: 'kenny', name: 'Muffled', group: 'Codes', help: 'Every letter is three muffled sounds made of m, p and f.', enc: s => chars(s).map(c => { const i = AB.indexOf(c.toLowerCase()); if (i < 0) return c; const t = 'mpf'[Math.floor(i / 9)] + 'mpf'[Math.floor(i / 3) % 3] + 'mpf'[i % 3]; return isUp(c) ? t[0].toUpperCase() + t.slice(1) : t; }).join(''), dec: s => /^([mpf]{3}|[^a-z])*$/i.test(s) && /[mpf]{3}/i.test(s) ? s.replace(/[mpf]{3}/gi, t => { const l = t.toLowerCase(), i = 'mpf'.indexOf(l[0]) * 9 + 'mpf'.indexOf(l[1]) * 3 + 'mpf'.indexOf(l[2]); return i > 25 ? t : keep(t[0], AB[i]); }) : null },
    { id: 'base32', name: 'Base32', group: 'Codes', help: 'Like Base64 but only capital letters and the numbers 2 to 7.', enc: s => b32e(utf8(s)), dec: s => { const t = s.replace(/\s+/g, '').toUpperCase(); if (!/^[A-Z2-7]+=*$/.test(t)) return null; const b = b32d(t); return b && fromBytes(b); } },
    { id: 'url', name: 'Web address code', group: 'Codes', help: 'How web addresses write special letters: a space becomes %20.', enc: s => Array.from(utf8(s)).map(b => '%' + b.toString(16).toUpperCase().padStart(2, '0')).join(''), dec: s => { if (!/%[0-9a-f]{2}/i.test(s)) return null; try { return decodeURIComponent(s); } catch (e) { return null; } } },
    { id: 'html', name: 'Web page code', group: 'Codes', help: 'Each letter as the number a web page uses for it, like &#72;.', enc: s => chars(s).map(c => '&#' + c.codePointAt(0) + ';').join(''), dec: s => /&#x?[0-9a-f]+;/i.test(s) ? s.replace(/&#(x?)([0-9a-f]+);/gi, (m, x, n) => { const v = parseInt(n, x ? 16 : 10); return v < 0x110000 ? String.fromCodePoint(v) : m; }) : null },
    { id: 'unicode', name: 'Unicode numbers', group: 'Codes', help: 'Each letter as its Unicode number, like U+0048.', enc: s => chars(s).map(c => 'U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')).join(' '), dec: s => /U\+[0-9a-f]{4}/i.test(s) ? s.replace(/U\+([0-9a-f]{4,6})\s?/gi, (m, n) => { const v = parseInt(n, 16); return v < 0x110000 ? String.fromCodePoint(v) : m; }) : null },
    // ---- secret talk ----
    { id: 'piglatin', name: 'Pig Latin', group: 'Secret talk', help: 'The first sounds of each word move to the end with "ay": hello becomes ello-hay, apple becomes apple-ay.', enc: s => s.replace(/[a-z]+/gi, w => { const m = w.match(/^([^aeiou]*)(.*)$/i); if (!m[2]) return w + '-ay'; const out = m[2] + '-' + m[1].toLowerCase() + 'ay'; return isUp(w[0]) ? out[0].toUpperCase() + out.slice(1) : out; }), dec: s => /[a-z]-[a-z]*ay\b/i.test(s) ? s.replace(/([a-z]+)-([a-z]*)ay\b/gi, (m, b, mv) => { const out = mv + b; return isUp(b[0]) && mv ? out[0].toUpperCase() + out.slice(1).toLowerCase() : out; }) : null },
    { id: 'ubbi', name: 'Ubbi Dubbi', group: 'Secret talk', help: '"ub" is said before every vowel sound: hello becomes hubellubo.', enc: s => s.replace(/[aeiou]+/gi, v => (isUp(v[0]) ? 'Ub' : 'ub') + v.toLowerCase()), dec: s => /ub[aeiou]/i.test(s) ? s.replace(/ub([aeiou])/gi, (m, v) => m[0] === 'U' ? v.toUpperCase() : v) : null },
    { id: 'eggy', name: 'Egg language', group: 'Secret talk', help: '"egg" is said before every vowel sound: hello becomes heggelleggo.', enc: s => s.replace(/[aeiou]+/gi, v => (isUp(v[0]) ? 'Egg' : 'egg') + v.toLowerCase()), dec: s => /egg[aeiou]/i.test(s) ? s.replace(/egg([aeiou])/gi, (m, v) => m[0] === 'E' ? v.toUpperCase() : v) : null },
    { id: 'ob', name: 'Ob language', group: 'Secret talk', help: '"ob" is said before every vowel sound: hello becomes hobellobo.', enc: s => s.replace(/[aeiou]+/gi, v => (isUp(v[0]) ? 'Ob' : 'ob') + v.toLowerCase()), dec: s => /ob[aeiou]/i.test(s) ? s.replace(/ob([aeiou])/gi, (m, v) => m[0] === 'O' ? v.toUpperCase() : v) : null },
    // ---- alphabets ----
    { id: 'greek', name: 'Greek letters', group: 'Alphabets', help: 'Each letter swaps for a Greek letter.', enc: mapEnc(GREEK, true), dec: mapDec(GREEK) },
    { id: 'runes', name: 'Runes', group: 'Alphabets', help: 'Old Norse runes.', enc: mapEnc(RUNES, true), dec: mapDec(RUNES) },
    { id: 'ogham', name: 'Ogham', group: 'Alphabets', help: 'The old Irish stroke alphabet.', enc: mapEnc(OGHAM, true), dec: mapDec(OGHAM) },
    { id: 'mirrorw', name: 'Mirror writing', group: 'Alphabets', help: 'Backwards writing you read in a mirror.', enc: s => chars(mapEnc(MIRW, true)(s)).reverse().join(''), dec: s => mapDec(MIRW)(chars(s).reverse().join('')) },
    // ---- fonts ----
    ...FONTS.map(([id, name, T, pre]) => ({ id, name, group: 'Fonts', help: `${name} letters.`, enc: s => mapEnc(T)(pre ? pre(s) : s), dec: mapDec(T) }))
  ];
  const byId = Object.fromEntries(L.map(l => [l.id, l]));
  const defaults = id => Object.fromEntries((byId[id].opts || []).map(o => [o.k, o.def]));
  const label = st => { const l = byId[st.id]; return l.label ? l.label(st.o) : l.name; };
  const encode = (s, chain) => chain.reduce((t, st) => byId[st.id].enc(t, st.o), s);
  const decode = (s, chain) => { let t = s; for (let i = chain.length - 1; i >= 0; i--) { const r = byId[chain[i].id].dec(t, chain[i].o); t = r == null ? t : r; } return t; };
  return { L, byId, defaults, label, encode, decode, int };
})();
if (typeof module !== 'undefined') module.exports = Langs;
