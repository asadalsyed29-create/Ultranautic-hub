// Chat word filter: bad words are replaced with stars. Normal words ("wow", "lol", "class", "assessment", "Scunthorpe")
// pass, because words are matched whole or by their start, never as a piece in the middle of a normal word.
// It also catches tricks: f.u.c.k, f u c k, fu ck, fuuuuck, fvck, sh1t, $hit, and a word split over several short messages.

// matched at the start of a word (and in the middle of these joined words): fucking, motherfucker, bullshit...
const STEMS = ['fuck', 'fuk', 'fck', 'fvck', 'phuck', 'motherf', 'shit', 'sh1t', 'bitch', 'biatch', 'nigg', 'faggot', 'whore', 'slut', 'cunt', 'pussy', 'asshole', 'dickhead', 'wanker', 'bastard', 'retard', 'porn',
  'شرموط', 'قحب', 'منيوك', 'منيك', 'كسمك', 'كس_امك'];
// whole words only (they are parts of normal words, like "class" or "cocktail")
const WORDS = ['ass', 'arse', 'dick', 'cock', 'fag', 'fags', 'twat', 'prick', 'kys', 'jackass', 'dumbass', 'bullshit', 'horseshit', 'nigga', 'niga', 'stfu', 'kos', 'kuss', 'sharmouta', 'sharmuta', 'manyok',
  'كس', 'زب', 'طيز', 'زق', 'خرا'];
// stems that also count inside a word (nobody's normal word has these inside)
const ANYWHERE = ['fuck', 'motherf', 'bullshit', 'nigger', 'nigga', 'faggot'];
const ENDS = ['', 's', 'es', 'ed', 'er', 'ers', 'ing', 'in', 'y', 'ty', 'ie', 'ies', 'head', 'face'];

const LEET = { '0': 'o', '1': 'i', '!': 'i', '|': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't', '8': 'b', '9': 'g', '+': 't', 'v': 'v' };
// a piece of text -> plain lower-case letters (accents off, look-alike numbers and signs turned into letters)
export function plain(s) {
  s = String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f\u0640]/g, '');
  let o = ''; for (const c of s) o += LEET[c] || (/[\p{L}]/u.test(c) ? c : '');
  return o.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه');
}
const squeeze = w => w.replace(/(.)\1+/g, '$1');
const P_STEMS = STEMS.map(plain), P_WORDS = new Set(WORDS.map(plain)), P_ANY = ANYWHERE.map(plain);
const SQ_STEMS = P_STEMS.map(squeeze), SQ_WORDS = new Set([...P_WORDS].map(squeeze)), SQ_ANY = P_ANY.map(squeeze);
// a stem at the start of the word, followed by nothing or a short ending (fucking, shits, bitchy)
const stemFits = (w, s) => w.startsWith(s) && (ENDS.includes(w.slice(s.length)) || w.length - s.length <= 3);
// is this whole word (already plain) a bad one? Letters typed many times ("fuuuck") are squeezed, but only when the
// word really has doubled letters, so "as", "night" or "pas" never turn into a match.
export function badWord(w) {
  if (!w) return false;
  if (P_WORDS.has(w) || P_STEMS.some(s => stemFits(w, s)) || P_ANY.some(s => w.includes(s))) return true;
  const q = squeeze(w);
  if (q === w) return false;
  return SQ_WORDS.has(q) || SQ_STEMS.some(s => stemFits(q, s)) || SQ_ANY.some(s => q.includes(s));
}
// is this joined run of pieces exactly a bad word (plus a common ending)? used for "f u c k", "fu ck" and split messages
function badJoin(j) {
  if (P_WORDS.has(j) || P_STEMS.some(s => j.startsWith(s) && ENDS.includes(j.slice(s.length)))) return true;
  const q = squeeze(j);
  return q !== j && (SQ_WORDS.has(q) || SQ_STEMS.some(s => q.startsWith(s) && ENDS.includes(q.slice(s.length))));
}

// the word-like pieces of a message, with where they are
function pieces(text) {
  const out = []; const re = /[\p{L}\p{N}@$!|+]+/gu; let m;
  while ((m = re.exec(text))) { const p = plain(m[0]); if (p) out.push({ i: m.index, end: m.index + m[0].length, p }); }
  return out;
}
const stars = n => '*'.repeat(Math.max(1, Math.min(n, 12)));

// filters one message. recent = the same player's last few short messages in this chat (oldest first), so a word
// typed in pieces over several messages is caught. Returns the text to keep and whether recent pieces must go.
export function filterText(text, recent = []) {
  const ps = pieces(text); const hits = new Array(ps.length).fill(false);
  ps.forEach((x, k) => { if (badWord(x.p)) hits[k] = true; });
  // runs of short pieces next to each other: "f u c k", "f.u.c.k", "fu ck", "sh it"
  for (let a = 0; a < ps.length; a++) {
    let j = '';
    for (let b = a; b < ps.length && b < a + 8; b++) {
      if (ps[b].p.length > 3) break;
      if (b > a && text.slice(ps[b - 1].end, ps[b].i).length > 3) break;
      j += ps[b].p;
      if (b > a && badJoin(j)) for (let k = a; k <= b; k++) hits[k] = true;
    }
  }
  let out = '', at = 0;
  ps.forEach((x, k) => { if (hits[k]) { out += text.slice(at, x.i) + stars(x.end - x.i); at = x.end; } });
  out += text.slice(at);
  // a word split over messages: this message is short, and with the end of the last short messages it makes a bad word
  let joined = false;
  const mine = plain(text);
  if (mine && mine.length <= 6 && !hits.some(Boolean)) {
    const prev = recent.map(r => plain(r.text)).filter(p => p && p.length <= 6);
    let j = mine;
    for (let k = prev.length - 1; k >= 0 && k >= prev.length - 5; k--) {
      j = prev[k] + j;
      if (badJoin(j)) { joined = prev.length - k; out = stars(text.length); break; }
    }
  }
  return { text: out, hit: out !== text, joined };
}
