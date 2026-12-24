// UltraNautic Hub for AIs: a text version of the hub that ChatGPT, Claude and other AIs can read and play.
// Everything is read from the hub's own files every time it is deployed (the apps from index.html, the updates,
// Nautic Online's regions and characters, Chess Multiverse's engine), so it updates by itself with the real hub.
// Nothing is stored: a game's moves and where you are travel in the link itself, so there are no accounts and no limits.
// Owner-only betas never show here. Only for Outernautica (user, 2026-12-24): it works only with their key in the link
// (?k=...; only its SHA-256 is written here), it is never linked from the hub, and search engines are told to stay out.
import * as E from './chess-engine.js';

const TEXT = { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*', 'x-robots-tag': 'noindex, nofollow' };
const text = s => new Response(s.replace(/\n{3,}/g, '\n\n').trim() + '\n', { headers: TEXT });
const jsonOut = o => new Response(JSON.stringify(o, null, 1), { headers: { ...TEXT, 'content-type': 'application/json; charset=utf-8' } });

// ---------- reading the hub's own files (once per deploy) ----------
const files = {};
async function file(env, origin, p) {
  if (files[p] !== undefined) return files[p];
  try { const r = await env.ASSETS.fetch(new Request(origin + '/' + p)); files[p] = r.ok ? await r.text() : ''; } catch (e) { files[p] = ''; }
  return files[p];
}
const unq = s => s.replace(/\\(.)/g, '$1');
const strip = s => s.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const slug = s => String(s).toLowerCase().replace(/^the /, '').replace(/[^a-z0-9]+/g, '');

// a small reader for plain JavaScript data ({ a: 'x', b: [1, "y"] }) so no code from the files is ever run
function readData(src, i0) {
  let i = i0;
  const ws = () => { for (;;) { while (/\s/.test(src[i])) i++; if (src.startsWith('//', i)) { while (i < src.length && src[i] !== '\n') i++; } else return; } };
  function val() {
    ws(); const c = src[i];
    if (c === '{') { i++; const o = {}; for (;;) { ws(); if (src[i] === '}') { i++; return o; } let k; if (src[i] === "'" || src[i] === '"') k = str(); else { const m = /^[\w$]+/.exec(src.slice(i, i + 80)); if (!m) throw 0; k = m[0]; i += k.length; } ws(); if (src[i++] !== ':') throw 0; o[k] = val(); ws(); if (src[i] === ',') i++; } }
    if (c === '[') { i++; const a = []; for (;;) { ws(); if (src[i] === ']') { i++; return a; } a.push(val()); ws(); if (src[i] === ',') i++; } }
    if (c === "'" || c === '"') return str();
    const m = /^(-?\d+(\.\d+)?|true|false|null)/.exec(src.slice(i, i + 30)); if (!m) throw 0; i += m[0].length; return JSON.parse(m[0]);
  }
  function str() { const q = src[i++]; let s = ''; while (src[i] !== q) { if (src[i] === '\\') { s += src[i + 1]; i += 2; } else s += src[i++]; if (i > src.length) throw 0; } i++; return s; }
  return val();
}

// the apps everyone can see, from the hub's own page
async function apps(env, origin) {
  const h = await file(env, origin, 'index.html'), out = [];
  const carrierOpen = (() => { const m = /CARRIER_OPEN = Date\.UTC\(([\d, ]+)\)/.exec(h); if (!m) return Infinity; const a = m[1].split(',').map(Number); return Date.UTC(a[0], a[1], a[2], a[3] || 0, a[4] || 0, a[5] || 0); })();
  const studio = /function studioShown\(\) \{ return true; \}/.test(h);
  // tiles hidden in the page are owner-only, except these, which the page turns on for everyone
  const forAll = { chessApp: /function showChess\(\)[^\n]*const on = true;/.test(h), carrierApp: Date.now() >= carrierOpen };
  for (const m of h.matchAll(/<section class="app"( id="(\w+)")?( style="display:none")?>([\s\S]*?)<\/section>/g)) {
    const id = m[2] || '', hidden = !!m[3], body = m[4];
    if (hidden && !forAll[id]) continue;
    if (id === 'musicApp' && studio) continue; // Nautic Studio has the music maker inside it
    let name = strip((/<h2[^>]*>([\s\S]*?)<\/h2>/.exec(body) || [])[1] || ''), kind = strip((/<div class="kind">([\s\S]*?)<\/div>/.exec(body) || [])[1] || ''), about = strip((/<p[^>]*>([\s\S]*?)<\/p>/.exec(body) || [])[1] || '');
    const open = (/data-open="([^"]+)"/.exec(body) || [])[1] || '';
    if (id === 'nauticApp' && studio) { name = 'Nautic Studio'; const d = /nauticDesc'\)\.textContent = on \? '((?:[^'\\]|\\.)*)'/.exec(h); if (d) about = unq(d[1]); }
    if (name) out.push({ name, kind, about, open: origin + '/' + (id === 'nauticApp' && studio ? 'studio/' : open.replace(/\?app=1$/, '')) });
  }
  return out;
}

// the hub's Updates tab and Nautic Online's update list (updates not released yet are left out)
async function updates(env, origin) {
  const h = await file(env, origin, 'index.html'), hub = [];
  const log = (h.split('id="p-updates"')[1] || '').split('id="p-help"')[0];
  for (const m of log.matchAll(/<section>\s*<div class="d">([\s\S]*?)<\/div>\s*<h3>([\s\S]*?)<\/h3>([\s\S]*?)<\/section>/g))
    hub.push({ date: strip(m[1]), name: strip(m[2]), what: [...m[3].matchAll(/<li>([\s\S]*?)<\/li>/g)].map(x => strip(x[1])) });
  const u = await file(env, origin, 'online/js/updates.js'), online = [];
  const at = u.indexOf('NAUTIC_UPDATES = [');
  if (at >= 0) try { for (const x of readData(u, at + 'NAUTIC_UPDATES = '.length)) if (!x.gc) online.push({ version: x.v || '', name: x.name, date: x.date, what: x.what || [] }); } catch (e) { }
  return { hub, online };
}

// the hub's Help tab
async function help(env, origin) {
  const h = await file(env, origin, 'index.html'), out = [];
  const log = (h.split('id="p-help"')[1] || '').split('<div id="acct">')[0];
  for (const m of log.matchAll(/<section>\s*<h3>([\s\S]*?)<\/h3>([\s\S]*?)<\/section>/g)) out.push({ topic: strip(m[1]), tips: [...m[2].matchAll(/<li>([\s\S]*?)<\/li>/g)].map(x => strip(x[1])) });
  return out;
}

// ---------- Nautic Online as a place you can walk round in words ----------
// Regions, planets, landing spots and landmarks come from the game's own files; owner-only regions are left out.
async function world(env, origin) {
  if (files._world) return files._world;
  const T = await file(env, origin, 'online/js/terrain.js'), W = await file(env, origin, 'online/js/worlds.js');
  const L = await file(env, origin, 'online/js/lorinix-lines.js'), C = await file(env, origin, 'online/js/cumulus.js');
  const regions = {}, order = [];
  const block = (T.split('const REGIONS = {')[1] || '').split('\n};')[0];
  for (const line of block.split('\n')) {
    const m = /^\s+(\w+): \{ name: '((?:[^'\\]|\\.)*)', planet: '((?:[^'\\]|\\.)*)', about: '((?:[^'\\]|\\.)*)'.*?(theme: '(\w[\w-]*)')?/.exec(line);
    if (!m || /beta: true/.test(line)) continue;
    const theme = (/theme: '([\w-]+)'/.exec(line) || [])[1] || null;
    regions[m[1]] = { id: m[1], name: unq(m[2]), planet: unq(m[3]), about: unq(m[4]), theme, pass: (/pass: '(\w+)'/.exec(line) || [])[1] || null, places: [] };
    order.push(m[1]);
  }
  // each themed region's landing spot, its saying, and its landmarks
  const themes = {}, tb = (W.split('const REGION_THEMES = {')[1] || '').split('\n};')[0];
  for (const part of tb.split(/\n  (?=[\w]+: \{)/)) {
    const k = (/^(\w+): \{/.exec(part) || [])[1]; if (!k) continue;
    themes[k] = { landing: unq((/landing: '((?:[^'\\]|\\.)*)'/.exec(part) || [])[1] || ''), tag: unq((/tag: '((?:[^'\\]|\\.)*)'/.exec(part) || [])[1] || ''), specials: [...((/specials: \[([^\]]*)\]/.exec(part) || [])[1] || '').matchAll(/name: '((?:[^'\\]|\\.)*)'/g)].map(x => unq(x[1])) };
  }
  const dust = /REGION_THEMES\.dust = [\s\S]*?landing: '((?:[^'\\]|\\.)*)', tag: '((?:[^'\\]|\\.)*)'/.exec(W);
  if (dust) themes.dust = { landing: unq(dust[1]), tag: unq(dust[2]), specials: [...((W.split('const DUST_SPECIALS = [')[1] || '').split('];')[0]).matchAll(/name: '((?:[^'\\]|\\.)*)'/g)].map(x => unq(x[1])) };
  // who you can talk to: Tobin and the Storm Band (their real lines), and Cumulus
  let people = {};
  const li = L.indexOf('LOR_LINES = {'); if (li >= 0) try { people = readData(L, li + 'LOR_LINES = '.length); } catch (e) { people = {}; }
  let quests = [];
  const qi = L.indexOf('LOR_QUESTS = ['); if (qi >= 0) try { quests = readData(L, qi + 'LOR_QUESTS = '.length); } catch (e) { }
  const cuMeet = [...((/LINES: \{\s*meet: \[([\s\S]*?)\]\],/.exec(C) || [])[1] || '').matchAll(/\[\d+, "((?:[^"\\]|\\.)*)"/g)].map(x => unq(x[1]));
  if (cuMeet.length) people.cumulus = { name: 'Cumulus', title: 'Storm Band', meet: cuMeet.map((s, n) => [n + 1, s]) };
  const say = a => (a || []).map(x => Array.isArray(x[0]) ? x[0][1] : x[1]).filter(Boolean);
  const band = Object.keys(people).filter(k => k !== 'tobin' && k !== 'cumulus');

  for (const id of order) {
    const R = regions[id], th = themes[R.theme] || {};
    if (id === 'berekor') {
      R.places.push({ id: 'plaza', name: 'Berekor Plaza', about: 'The main plaza, where every player arrives: a stone hall with a glass dome, a big tree in the middle, market stalls, a fireplace and benches. Open the map from here to travel to the other regions and planets.', people: people.cumulus ? ['cumulus'] : [] });
      if (people.tobin) R.places.push({ id: 'balloon', name: "Tobin's balloon", about: 'A patched hot air balloon tied to a post on the grass just north of the main plaza. Tobin the balloon merchant sells the pass to planet Lorinix here.', people: ['tobin'] });
      R.places.push({ id: 'skyisles', name: 'The sky islands', about: 'Islands floating high over the land. Cannons shoot you up to them.', people: [] });
      R.places.push({ id: 'portals', name: 'The portals', about: 'Portals to three special pocket worlds far from the main land: the Star garden out in space, the Coral kingdom under the sea, and the Crystal hollow deep underground.', people: [] });
    } else if (id === 'lorinix') {
      R.places.push({ id: 'plaza', name: 'The Floating Plaza', about: 'A huge plaza island floating over a sea of cloud. The Storm Band hang out here, and each of them has a quest. Tobin ties up his balloon here too.', people: [...band, ...(people.tobin ? ['tobin'] : [])] });
      R.places.push({ id: 'home', name: 'The Home Islands', about: 'East of the plaza: little houses, windmills and waterfalls pouring off the edges into the clouds. Rope bridges join the islands.', people: [] });
      R.places.push({ id: 'rocks', name: 'The Floating Rocks', about: 'West of the plaza: huge snowy chunks of rock climbing up into the sky. Cold up there.', people: [] });
    } else {
      if (th.landing) R.places.push({ id: 'landing', name: th.landing, about: (th.tag ? th.tag + '. ' : '') + 'This is where you arrive in ' + R.name + '.', people: [] });
      for (const s of th.specials || []) R.places.push({ id: slug(s), name: s, about: 'One of the landmark islands of ' + R.name + ' (' + R.about + ').', people: [] });
    }
  }
  return (files._world = { regions, order, people, quests, say });
}

async function online(u, origin, env) {
  const Wd = await world(env, origin), R0 = Wd.regions;
  const pass = u.searchParams.get('pass') === '1';
  let [rid, pid] = String(u.searchParams.get('at') || 'berekor.plaza').toLowerCase().split('.');
  if (!R0[rid]) rid = 'berekor';
  const R = R0[rid];
  if (R.pass && !pass) return text(`You don't have a pass to ${R.planet} yet.\n\nGo to Tobin's balloon in Berekor and buy one: ${link(origin, 'berekor.balloon', false)}\n`);
  const P = R.places.find(p => p.id === pid) || R.places[0];
  const here = (rid + '.' + P.id), talk = u.searchParams.get('talk');
  const go = at => link(origin, at, pass);
  const out = [];
  out.push(`# Nautic Online, in words`, `This is a text tour of Nautic Online, the online world in UltraNautic Hub. Every place and every character's words come from the real game, and new regions show up here when the game gets them. To play it for real (in 3D, with other players), open ${origin}/ and tap Nautic Online.`, '');
  out.push(`## You are at: ${P.name}`, `Planet ${R.planet}, region ${R.name}.`, '', P.about, '');
  if (talk && Wd.people[talk] && P.people.includes(talk)) {
    const who = Wd.people[talk];
    out.push(`## ${who.name} (${who.title})`);
    for (const s of Wd.say(who.meet)) out.push(`"${s}"`);
    if (talk === 'tobin') {
      for (const s of Wd.say(who.about)) out.push(`"${s}"`);
      if (!pass) { for (const s of Wd.say(who.price)) out.push(`"${s}"`); out.push('', `Buy the pass (in the real game it costs 400 coins): ${link(origin, here, true)}&talk=tobin`); }
      else { for (const s of Wd.say(who.has || who.bought)) out.push(`"${s}"`); out.push('', `Ride to Lorinix: ${link(origin, 'lorinix.plaza', true)}`); }
    }
    const q = Wd.quests.find(x => x.who === talk);
    if (q) { for (const s of Wd.say(who.yes)) out.push(`"${s}"`); out.push('', `Quest: ${q.name}. ${q.desc}. Reward: ${q.coins} coins.`); }
    if (talk === 'cumulus') out.push('', 'Quest: find the five puffs the wind blew onto the mountain tops. Ride the shooting elevators up the mountains.');
    out.push('');
  }
  if (P.people.length) { out.push('## People here'); for (const k of P.people) { const w = Wd.people[k]; if (w) out.push(`- Talk to ${w.name} (${w.title}): ${go(here)}&talk=${k}`); } out.push(''); }
  if (R.places.length > 1) { out.push(`## Places in ${R.name}`); for (const p of R.places) if (p !== P) out.push(`- ${p.name}: ${go(rid + '.' + p.id)}`); out.push(''); }
  out.push('## Travel (open the map)');
  const planets = {}; for (const id of Wd.order) (planets[R0[id].planet] = planets[R0[id].planet] || []).push(R0[id]);
  for (const pl in planets) { out.push(`Planet ${pl}:`); for (const r of planets[pl]) if (r.id !== rid) out.push(`- ${r.name}: ${r.about}. ${r.pass && !pass ? "Needs a pass from Tobin's balloon in Berekor." : go(r.id)}`); }
  return text(out.join('\n'));
}
const link = (origin, at, pass) => `${origin}/ai/online?at=${at}${pass ? '&pass=1' : ''}`;

// ---------- Chess Multiverse ----------
// The real Chess Multiverse engine (worker/ai/chess-engine.js is rebuilt from chess/index.html on every deploy).
// Every move so far is in the link (?moves=e2e4,e7e5), so a game needs nothing kept anywhere.
const LET = 'abcdefghijklmnop';
const MAX_NODES = 1500; // keeps each bot move quick (the free plan gives a request very little thinking time)
const ab0 = E.Search.prototype.ab;
E.Search.prototype.ab = function () { if (this.nodes > MAX_NODES) this.stop = true; return ab0.apply(this, arguments); };
const q0 = E.Search.prototype.q;
E.Search.prototype.q = function (a, be, ply) { if (this.nodes > MAX_NODES * 2) { this.nodes++; return a; } return q0.apply(this, arguments); };

const STARTS = {
  classic: { name: 'Classic chess', row: [4, 2, 3, 5, 6, 3, 2, 4], pawn: 1 },
  exotic: { name: 'Exotic pieces', row: [24, 17, 11, 14, 6, 13, 16, 4], pawn: 10 },
};
function startGame(kind) {
  const S = STARTS[kind] || STARTS.classic, G = E.newGame(8, 8);
  for (let x = 0; x < 8; x++) { G.b[x] = S.row[x]; G.b[56 + x] = -S.row[x]; G.b[8 + x] = S.pawn; G.b[48 + x] = -S.pawn; }
  return G;
}
const sq = (G, i) => LET[i % G.W] + (((i / G.W) | 0) + 1);
const letter = t => (E.TCH[t] || 'P') || 'P';
const pname = v => E.TNAME[E.typ(v)] || 'Piece';
function tokens(G, ms) { // a name for every legal move, like e2e4, e7e8q, or e5d6.2 when two moves share squares
  const base = m => sq(G, m.f) + sq(G, m.t) + (m.p ? letter(m.p).toLowerCase() : '');
  const n = {}; for (const m of ms) n[base(m)] = (n[base(m)] || 0) + 1;
  return ms.map(m => n[base(m)] > 1 ? base(m) + '.' + (m.k || 0) : base(m));
}
function status(G) {
  const ms = E.legal(G, G.turn), chk = E.inCheck(G, G.turn), who = G.turn > 0 ? 'White' : 'Black';
  if (!ms.length) return { over: true, text: chk ? `Checkmate. ${G.turn > 0 ? 'Black' : 'White'} wins.` : 'Stalemate. It is a draw.', ms };
  return { over: false, text: `${who} to move${chk ? ' (in check)' : ''}.`, ms };
}
function boardText(G) {
  const rows = [];
  for (let y = G.H - 1; y >= 0; y--) {
    let r = String(y + 1).padStart(2) + ' ';
    for (let x = 0; x < G.W; x++) { const v = G.b[y * G.W + x]; let c = v === E.WALL || v === -E.WALL ? '#' : v ? letter(E.typ(v)) : ((x + y) % 2 ? '.' : ' '); if (v < 0 && v !== -E.WALL) c = c.toLowerCase(); r += ' ' + c.padEnd(2); }
    rows.push(r);
  }
  rows.push('    ' + [...LET.slice(0, G.W)].join('  '));
  return rows.join('\n');
}
async function chess(u, origin) {
  const start = STARTS[u.searchParams.get('start')] ? u.searchParams.get('start') : 'classic';
  const ai = u.searchParams.get('ai') === 'black' ? -1 : 1, botOn = u.searchParams.get('bot') !== 'off';
  const elo = Math.max(100, Math.min(1600, +u.searchParams.get('elo') || 1000));
  const fmt = u.searchParams.get('format');
  const list = String(u.searchParams.get('moves') || '').split(/[\s,]+/).filter(Boolean).slice(0, 600);
  const G = startGame(start), played = [];
  let error = null;
  for (const tk of list) {
    const ms = E.legal(G, G.turn), names = tokens(G, ms), i = names.indexOf(tk.toLowerCase());
    if (i < 0) { error = `"${tk}" is not a legal move here (move ${played.length + 1}). The moves so far stop before it.`; break; }
    E.make(G, ms[i]); played.push(names[i]);
  }
  let st = status(G), botMove = null;
  if (!error && botOn && !st.over && G.turn === -ai) {
    const r = E.think(G, { elo }); const m = r.move;
    if (m) { const names = tokens(G, st.ms), i = st.ms.findIndex(x => x.f === m.f && x.t === m.t && (x.p || 0) === (m.p || 0) && (x.k || 0) === (m.k || 0)); botMove = { name: names[i], piece: pname(G.b[m.f]) }; E.make(G, st.ms[i]); played.push(names[i]); st = status(G); }
  }
  const q = (extra) => `${origin}/ai/chess?start=${start}${ai < 0 ? '&ai=black' : ''}${botOn ? '' : '&bot=off'}${elo !== 1000 ? '&elo=' + elo : ''}&moves=${[...played, ...(extra ? [extra] : [])].join(',')}`;
  const legalNow = st.over || (botOn && G.turn !== ai) ? [] : tokens(G, st.ms).map((n, i) => ({ move: n, piece: pname(G.b[st.ms[i].f]), url: q(n) }));
  const onBoard = [...new Set([...G.b].filter(v => v && v !== E.WALL && v !== -E.WALL).map(v => E.typ(v)))];
  if (fmt === 'json') return jsonOut({ start, you: ai > 0 ? 'white' : 'black', bot: botOn ? { elo, lastMove: botMove } : null, moves: played, turn: G.turn > 0 ? 'white' : 'black', status: st.text, over: st.over, error, board: boardText(G).split('\n'), legal: legalNow, pieces: onBoard.map(t => ({ letter: letter(t), name: E.TNAME[t], moves: E.PDESC[t] || '' })) });
  const out = [`# Chess Multiverse, in words`, `${STARTS[start].name}. ${botOn ? `You play ${ai > 0 ? 'White' : 'Black'} against the Chess Multiverse bot (Elo ${elo}).` : 'Both sides are played by typing moves.'} This uses the real Chess Multiverse engine, so it plays by the same rules as the game in UltraNautic Hub.`, ''];
  if (error) out.push(`Problem: ${error}`, '');
  if (botMove) out.push(`The bot played ${botMove.name} (${botMove.piece}).`, '');
  out.push('```', boardText(G), '```', 'White pieces are capital letters, Black pieces are small letters. Rank 1 is at the bottom.', '', `Status: ${st.text}`, '');
  if (played.length) { const pairs = []; for (let i = 0; i < played.length; i += 2) pairs.push(`${i / 2 + 1}. ${played[i]}${played[i + 1] ? ' ' + played[i + 1] : ''}`); out.push(`Moves so far: ${pairs.join('  ')}`, ''); }
  out.push('Pieces on the board:'); for (const t of onBoard) out.push(`- ${letter(t)} = ${E.TNAME[t]}: ${E.PDESC[t] || ''}`); out.push('');
  if (legalNow.length) { out.push('## Your moves (open one to play it)'); for (const m of legalNow) out.push(`- ${m.move} (${m.piece}): ${m.url}`); }
  else if (st.over) out.push(`Game over. New game: ${origin}/ai/chess?start=${start}${ai < 0 ? '&ai=black' : ''}`);
  out.push('', `Other ways to play: play Black ${origin}/ai/chess?ai=black , exotic pieces ${origin}/ai/chess?start=exotic , a stronger or weaker bot with &elo=100 to 1600, no bot with &bot=off, and the same page as data with &format=json.`);
  return text(out.join('\n'));
}

// ---------- the Mod Gallery (accepted Nautic Online mods; already public in the hub) ----------
async function mods(env, origin) {
  try {
    const r = await env.MODS.get(env.MODS.idFromName('mods')).fetch(new Request(origin + '/api/mods/gallery'));
    const j = await r.json(); return (j.mods || []).map(m => ({ name: m.name, by: m.by, about: m.about, parts: m.parts, bots: m.bots, added: new Date(m.at).toISOString().slice(0, 10) }));
  } catch (e) { return []; }
}

// ---------- the pages ----------
function openapi(origin) {
  const p = (summary, params) => ({ get: { summary, operationId: summary.replace(/[^a-zA-Z]/g, ''), parameters: [['k', 'Your key (required)'], ...params].map(([name, d]) => ({ name, in: 'query', required: false, schema: { type: 'string' }, description: d })), responses: { 200: { description: 'OK' } } } });
  return { openapi: '3.1.0', info: { title: 'UltraNautic Hub for AIs', version: '1', description: 'Read UltraNautic Hub and play its games: Chess Multiverse and a text tour of Nautic Online. Free, no key.' }, servers: [{ url: origin }],
    paths: { '/ai/apps': p('List the apps', [['format', 'json for data']]), '/ai/updates': p('Latest updates', [['format', 'json for data']]), '/ai/help': p('Help', [['format', 'json for data']]), '/ai/mods': p('Mod Gallery', [['format', 'json for data']]),
      '/ai/chess': p('Play Chess Multiverse', [['moves', 'Every move so far, comma separated, like e2e4,e7e5. The bot answers by itself.'], ['start', 'classic or exotic'], ['ai', 'white or black: the side you play'], ['elo', 'bot strength, 100 to 1600'], ['bot', 'off for no bot'], ['format', 'json for data']]),
      '/ai/online': p('Explore Nautic Online', [['at', 'region.place, like berekor.plaza'], ['talk', 'a character at this place'], ['pass', '1 once you have the Lorinix pass']]) } };
}

const KEY_HASH = '318054044db02c3fc7430c32ae0363795ccc7ef9d9af82bf3048922bbc9b7859';
async function keyOk(k) {
  if (!k) return false;
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(k)));
  return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join('') === KEY_HASH;
}
export async function handleAI(req, env) {
  const k = new URL(req.url).searchParams.get('k');
  if (!(await keyOk(k))) return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain', 'x-robots-tag': 'noindex, nofollow' } });
  const r = await page(req, env);
  // every link on the page carries the key, so the AI can keep following them
  const origin = new URL(req.url).origin, esc = origin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const body = (await r.text()).replace(new RegExp(esc + '/ai(/[\\w.-]+)?(\\?[^\\s"]*)?', 'g'), (m, p, q) => origin + '/ai' + (p || '') + (q ? q + '&' : '?') + 'k=' + encodeURIComponent(k));
  return new Response(body, { status: r.status, headers: r.headers });
}
async function page(req, env) {
  const u = new URL(req.url), origin = u.origin, path = u.pathname.replace(/\/+$/, '') || '/', fmt = u.searchParams.get('format');
  if (req.method === 'OPTIONS') return new Response(null, { headers: { ...TEXT, 'access-control-allow-methods': 'GET', 'access-control-allow-headers': '*' } });
  if (req.method !== 'GET' && req.method !== 'HEAD') return text('Only GET works here.');
  if (path === '/ai/openapi.json') return jsonOut(openapi(origin));
  if (path === '/ai/chess') return chess(u, origin);
  if (path === '/ai/online') return online(u, origin, env);
  if (path === '/ai/apps') { const a = await apps(env, origin); if (fmt === 'json') return jsonOut(a); return text(['# The apps in UltraNautic Hub', ...a.map(x => `\n## ${x.name} (${x.kind})\n${x.about}\nOpen it (for people, in a browser): ${x.open}`)].join('\n')); }
  if (path === '/ai/updates') {
    const up = await updates(env, origin); if (fmt === 'json') return jsonOut(up);
    const n = Math.max(1, Math.min(50, +u.searchParams.get('n') || 8));
    return text(['# What\'s new in UltraNautic Hub', ...up.hub.slice(0, n).map(x => `\n## ${x.name} (${x.date})\n${x.what.map(w => '- ' + w).join('\n')}`), '\n# Nautic Online updates', ...up.online.slice(0, n).map(x => `\n## ${x.version ? 'v' + x.version + ' ' : ''}${x.name} (${x.date})\n${x.what.map(w => '- ' + w).join('\n')}`), `\nMore: ${origin}/ai/updates?n=50`].join('\n'));
  }
  if (path === '/ai/help') { const hp = await help(env, origin); if (fmt === 'json') return jsonOut(hp); return text(['# UltraNautic Hub help', ...hp.map(x => `\n## ${x.topic}\n${x.tips.map(t => '- ' + t).join('\n')}`)].join('\n')); }
  if (path === '/ai/mods') { const m = await mods(env, origin); if (fmt === 'json') return jsonOut(m); return text(['# Nautic Online Mod Gallery', 'Mods made by players and accepted by Outernautica. They can be played in Nautic Online.', ...(m.length ? m.map(x => `\n## ${x.name} by ${x.by} (${x.added})\n${x.about || ''}\n${x.parts} parts, ${x.bots} bots`) : ['\nNo mods in the gallery yet.'])].join('\n')); }
  // the front page
  const a = await apps(env, origin), up = await updates(env, origin), last = up.hub[0];
  return text(`# UltraNautic Hub, for AIs

UltraNautic Hub is a free app made by Outernautica that holds a set of apps and games. This is the hub's version for AIs like ChatGPT and Claude: plain text you can read, and games you can play by opening links. It is built from the real hub's files, so it updates by itself whenever the hub does.

How to play: every page lists links. Open a link to do that thing (make a move, go somewhere, talk to someone). Nothing needs an account or a key.

## Play
- Chess Multiverse (play the real Chess Multiverse bot by opening move links): ${origin}/ai/chess
- Chess Multiverse with exotic pieces: ${origin}/ai/chess?start=exotic
- Nautic Online, in words (walk round the world, travel to other planets, talk to Tobin and the Storm Band): ${origin}/ai/online

## Read
- The apps: ${origin}/ai/apps
- What's new: ${origin}/ai/updates${last ? ` (latest: ${last.name}, ${last.date})` : ''}
- Help: ${origin}/ai/help
- Mod Gallery (Nautic Online mods made by players): ${origin}/ai/mods

## Apps right now
${a.map(x => `- ${x.name}: ${x.about}`).join('\n')}

## For developers
Add format=json to any page for data. OpenAPI (for ChatGPT GPT actions and other tools): ${origin}/ai/openapi.json

People: the real hub is at ${origin}/
`);
}
