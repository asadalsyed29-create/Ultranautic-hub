// Chat, friends and profiles for UltraNautic Hub, kept in one Durable Object (free plan, SQLite inside).
// Everything runs over one WebSocket per open hub. The socket "hibernates": the object sleeps between messages,
// pings are answered without waking it, and incoming messages count 20 to 1 against the free daily requests.
// Messages are saved in groups (one row per chat every few seconds), so the free daily row writes go a long way.
// The Worker (worker.js) checks the Firebase sign-in first and passes x-uid and x-admin.
import { DurableObject } from 'cloudflare:workers';
import { verifiedName } from './names.js';
import { filterText } from './filter.js';

const PROJECT = 'ultranautic-a5f48', OWNER = 'outernautica';
// Outernautica's supporters (Galactic citizens): their badge and the live liquid star banner. Usernames, lower case.
const SUPPORTERS = ['giggle_n5u', 'real_goldpipe', 'tangent_frommathband'];
// no caps on messages, friends or search; MAX_TEXT only keeps one message inside a database row (rows hold up to 2 MB)
const MAX_TEXT = 100000, PAGE = 50, FLUSH_MS = 4000, BATCH = 200, BATCH_BYTES = 1000000;
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const roomOf = (a, b) => b === 'all' ? 'all' : 'dm:' + [a, b].sort().join(':');
const COLS = 'uid, name, photo, yt, admin, ytid, ytname, ytpic, ytat, nameok, pub, here, hereat';
// profile extras: a banner picture (a small JPEG/WebP), badges earned in the apps, and where you are playing right now
const okBanner = b => typeof b === 'string' && b.length <= 400000 && /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(b);
const BADGE = /^(studio|music|nauticx|online|carrier)\.[a-z0-9-]{2,24}$/;
// every app badge (hub/badges.js LIST), and players the owner gave all of them to (usernames, lower case).
// Galactic owner is never given; Galactic citizens comes from SUPPORTERS.
const ALL_BADGES = ['studio.import','studio.text','studio.effect','studio.transition','studio.shape','studio.camera','studio.draw','studio.photo','studio.3d','studio.export','music.play','music.track','music.notes','music.drums','music.import','music.record','music.cut','music.mixer','music.save','music.export','nauticx.play','nauticx.save','nauticx.builder','nauticx.megabuilder','nauticx.coder','nauticx.model','nauticx.bot','nauticx.animator','nauticx.gui','nauticx.roblox','online.roll','online.swim','online.chests','online.biomes','online.explorer','online.space','online.sea','online.chaser','online.intercept','online.legend','carrier.night1','carrier.night5','carrier.night10','carrier.night30','carrier.furnish','carrier.decorator','carrier.extend','carrier.architect','carrier.rich','carrier.home'];
const BADGE_GIFTS = ['giggle_n5u']; // 2026-12-25: Outernautica gave giggle every badge
const HERE_MS = 10 * 60 * 1000; // someone who comes back within 10 minutes doesn't wake their followers again
const okPhoto = p => typeof p === 'string' && p.length <= 30000 && (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p) || /^https:\/\/lh\d\.googleusercontent\.com\/[^\s"'()<>]+$/.test(p));

// "@name", "youtube.com/@name" or "youtube.com/channel/UC..." -> "@name" or "channel/UC..."; '' clears it; null = can't be read
export function cleanYouTube(s) {
  s = String(s || '').trim();
  if (!s) return '';
  s = s.replace(/^https?:\/\//i, '').replace(/^(www\.|m\.)/i, '').replace(/[?#].*$/, '').replace(/\/+$/, '');
  let m = s.match(/^(?:youtube\.com\/)?@([A-Za-z0-9._-]{3,30})(?:\/.*)?$/i);
  if (m) return '@' + m[1];
  m = s.match(/^youtube\.com\/channel\/(UC[A-Za-z0-9_-]{22})(?:\/.*)?$/i);
  if (m) return 'channel/' + m[1];
  return null;
}

// reads a channel's public page: its id, @handle, name and description (no YouTube sign-in, no API, no daily quota)
async function readChannel(ch) {
  let r;
  try { r = await fetch('https://www.youtube.com/' + ch + '?hl=en', { headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'accept-language': 'en', cookie: 'SOCS=CAI; CONSENT=YES+1' }, cf: { cacheTtl: 0 } }); }
  catch (e) { throw new Error('YouTube could not be reached. Try again in a minute.'); }
  if (r.status === 404) throw new Error('That channel was not found on YouTube. Check the name.');
  if (!r.ok) throw new Error('YouTube could not be reached. Try again in a minute.');
  const html = await r.text(), i = html.indexOf('"channelMetadataRenderer":');
  if (i < 0) throw new Error('That channel was not found on YouTube. Check the name.');
  const part = html.slice(i, i + 20000);
  const str = k => { const m = part.match(new RegExp('"' + k + '":"((?:[^"\\\\]|\\\\.)*)"')); try { return m ? JSON.parse('"' + m[1] + '"') : ''; } catch (e) { return ''; } };
  const id = str('externalId'); if (!/^UC[A-Za-z0-9_-]{22}$/.test(id)) throw new Error('That channel was not found on YouTube. Check the name.');
  const own = (part.match(/"ownerUrls":\["https?:\/\/www\.youtube\.com\/(@[A-Za-z0-9._-]+)"/) || [])[1];
  let pic = (part.match(/"avatar":\{"thumbnails":\[\{"url":"(https:\/\/yt3\.(?:googleusercontent\.com|ggpht\.com)\/[^"\s]+)"/) || [])[1] || '';
  pic = pic.replace(/=s\d+[^"]*$/, '=s176-c-k-c0x00ffffff-no-rj');
  return { id, title: str('title').slice(0, 100), description: str('description'), handle: own || (ch[0] === '@' ? ch : 'channel/' + id), pic };
}

// ---------- phone notifications (Web Push) ----------
// A push carries no text at all: the phone wakes, asks /api/social/inbox for its new notes (names only, never
// message text) and shows them. Only real push services may be saved as addresses.
const PUSH_HOSTS = /^(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com|web\.push\.apple\.com|[a-z0-9.-]+\.push\.apple\.com)$/;
const okEndpoint = e => { try { const u = new URL(e); return typeof e === 'string' && e.length <= 1000 && u.protocol === 'https:' && PUSH_HOSTS.test(u.hostname); } catch (x) { return false; } };
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const NOTE_TEXT = { bug: ' sent you a bug report.', freport: ' reported a player.', idea: ' sent you an app idea.', reply: ' answered your bug report or idea.', ask: ' sent you a friend request.', yes: ' accepted your friend request.', msg: ' sent you a message.', report: ' reported something in chat.', online: ' is in Horizons now.', appeal: ' sent you a ban appeal.', appealdone: ' answered your ban appeal.', warned: ' sent you a warning.', invite: ' invited you to play Horizons! Tap to join.' };
// what a banned player can't do (they still read, and can send a ban appeal)
const BANNED_NO = ['say', 'ask', 'accept', 'report', 'banner', 'watch', 'here', 'feedback-send', 'key-set'];

// players the owner asked to put back on their hub username in Horizons (2026-12-23: giggle lost their save)
const NAME_SWITCH = new Set(['giggle_n5u']);

export class SocialStore extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS people (uid TEXT PRIMARY KEY, name TEXT, low TEXT, photo TEXT, yt TEXT, admin INTEGER)`);
    this.sql.exec(`CREATE INDEX IF NOT EXISTS people_low ON people (low)`);
    // each player's Star Garden (seeds, beds, fruit book), so it follows their hub account to any device
    this.sql.exec(`CREATE TABLE IF NOT EXISTS gardens (uid TEXT PRIMARY KEY, data TEXT, at INTEGER)`);
    // each player's Cosmic Coaster track and bag of parts
    this.sql.exec(`CREATE TABLE IF NOT EXISTS tracks (uid TEXT PRIMARY KEY, data TEXT, at INTEGER)`);
    // each player's Mimic Planets progress (tamed mimics, cut seals, upgrades)
    this.sql.exec(`CREATE TABLE IF NOT EXISTS mimics (uid TEXT PRIMARY KEY, data TEXT, at INTEGER)`);
    // each player's Thrustwalker progress (fuel, opened places, cores, upgrades, face chips)
    this.sql.exec(`CREATE TABLE IF NOT EXISTS thrusts (uid TEXT PRIMARY KEY, data TEXT, at INTEGER)`);
    // the YouTube channel each player linked (proved by a code in the channel description); one channel = one account
    const cols = this.rows(`PRAGMA table_info(people)`).map(c => c.name);
    if (!cols.includes('ytid')) { this.sql.exec(`ALTER TABLE people ADD COLUMN ytid TEXT`); this.sql.exec(`ALTER TABLE people ADD COLUMN ytname TEXT`); this.sql.exec(`UPDATE people SET yt = ''`); }
    // the channel's picture, its name in lower case (for search) and when they were last read from YouTube
    if (!cols.includes('ytpic')) { this.sql.exec(`ALTER TABLE people ADD COLUMN ytpic TEXT`); this.sql.exec(`ALTER TABLE people ADD COLUMN ytlow TEXT`); this.sql.exec(`ALTER TABLE people ADD COLUMN ytat INTEGER`); }
    this.sql.exec(`CREATE INDEX IF NOT EXISTS people_ytlow ON people (ytlow)`);
    // 1 once the username was checked against usernames/{name} (names.js)
    if (!cols.includes('nameok')) this.sql.exec(`ALTER TABLE people ADD COLUMN nameok INTEGER`);
    // private chats are locked on the players' phones (hub/chat.js): pub = the player's public key, box = their secret key,
    // itself locked with their password, so this server can't open it (only a device that knows the password can)
    if (!cols.includes('pub')) { this.sql.exec(`ALTER TABLE people ADD COLUMN pub TEXT`); this.sql.exec(`ALTER TABLE people ADD COLUMN box TEXT`); }
    if (!cols.includes('banner')) { this.sql.exec(`ALTER TABLE people ADD COLUMN banner TEXT`); this.sql.exec(`ALTER TABLE people ADD COLUMN badges TEXT`); this.sql.exec(`ALTER TABLE people ADD COLUMN here TEXT`); this.sql.exec(`ALTER TABLE people ADD COLUMN hereat INTEGER`); }
    // which hub app someone has open right now ('' = just the hub), for the Home screen
    if (!cols.includes('app')) this.sql.exec(`ALTER TABLE people ADD COLUMN app TEXT`);
    // what friends did (played, earned a badge, made a friend), shown on the Home screen to their friends
    this.sql.exec(`CREATE TABLE IF NOT EXISTS acts (id INTEGER PRIMARY KEY, at INTEGER, uid TEXT, kind TEXT, ref TEXT)`);
    this.sql.exec(`CREATE INDEX IF NOT EXISTS acts_uid ON acts (uid, id)`);
    // "tell me when they're in Horizons": a = who wants to know, b = who they follow
    this.sql.exec(`CREATE TABLE IF NOT EXISTS watch (a TEXT, b TEXT, PRIMARY KEY (a, b)) WITHOUT ROWID`);
    this.sql.exec(`CREATE INDEX IF NOT EXISTS watch_b ON watch (b)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT) WITHOUT ROWID`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS links (ytid TEXT PRIMARY KEY, uid TEXT) WITHOUT ROWID`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS codes (uid TEXT PRIMARY KEY, code TEXT, at INTEGER) WITHOUT ROWID`);
    if (!this.rows(`PRAGMA table_info(codes)`).some(c => c.name === 'channel')) this.sql.exec(`ALTER TABLE codes ADD COLUMN channel TEXT`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS friends (a TEXT, b TEXT, state TEXT, at INTEGER, PRIMARY KEY (a, b)) WITHOUT ROWID`);
    // one row holds a group of messages of one chat (first..last are message ids)
    this.sql.exec(`CREATE TABLE IF NOT EXISTS batches (room TEXT, last INTEGER, first INTEGER, msgs TEXT, PRIMARY KEY (room, last)) WITHOUT ROWID`);
    // phone notification addresses (one per phone), the notes they fetch, and the hub's own push key
    this.sql.exec(`CREATE TABLE IF NOT EXISTS subs (ep TEXT PRIMARY KEY, uid TEXT, seen INTEGER, at INTEGER) WITHOUT ROWID`);
    this.sql.exec(`CREATE INDEX IF NOT EXISTS subs_uid ON subs (uid)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, uid TEXT, at INTEGER, kind TEXT, who TEXT, name TEXT)`);
    this.sql.exec(`CREATE INDEX IF NOT EXISTS notes_uid ON notes (uid, id)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS pushkey (k TEXT PRIMARY KEY, v TEXT) WITHOUT ROWID`);
    // keeping chat safe: who blocked whom (a blocked b), banned players, and reports for Outernautica and admins
    this.sql.exec(`CREATE TABLE IF NOT EXISTS blocks (a TEXT, b TEXT, at INTEGER, PRIMARY KEY (a, b)) WITHOUT ROWID`);
    this.sql.exec(`CREATE INDEX IF NOT EXISTS blocks_b ON blocks (b)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS bans (uid TEXT PRIMARY KEY, at INTEGER, by TEXT, why TEXT) WITHOUT ROWID`);
    // warnings from Outernautica or an admin (seen = when the player tapped I understand) and ban appeals (status: wait, yes = unbanned, no = ban kept)
    this.sql.exec(`CREATE TABLE IF NOT EXISTS warns (id INTEGER PRIMARY KEY, at INTEGER, uid TEXT, by TEXT, why TEXT, seen INTEGER)`);
    this.sql.exec(`CREATE INDEX IF NOT EXISTS warns_uid ON warns (uid)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS appeals (id INTEGER PRIMARY KEY, at INTEGER, uid TEXT, text TEXT, status TEXT DEFAULT 'wait', reply TEXT, rat INTEGER, by TEXT)`);
    this.sql.exec(`CREATE INDEX IF NOT EXISTS appeals_uid ON appeals (uid)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS reports (id INTEGER PRIMARY KEY, at INTEGER, by TEXT, who TEXT, room TEXT, msgid INTEGER, text TEXT, context TEXT, why TEXT, done INTEGER DEFAULT 0)`);
    // bug reports and app ideas that players send to Outernautica (status: new, seen, done; reply = Outernautica's answer)
    this.sql.exec(`CREATE TABLE IF NOT EXISTS feedback (id INTEGER PRIMARY KEY, at INTEGER, uid TEXT, kind TEXT, app TEXT, text TEXT, pic TEXT, device TEXT, status TEXT DEFAULT 'new', reply TEXT, rat INTEGER, who TEXT)`);
    try { this.sql.exec(`ALTER TABLE feedback ADD COLUMN who TEXT`); } catch (e) { }
    this.sql.exec(`CREATE INDEX IF NOT EXISTS feedback_uid ON feedback (uid)`);
    // 2026-12-18: the friend-chat lock (07:14 UTC) deleted the older friend chats. The lock is gone again, and this brings
    // those chats back from Cloudflare's point-in-time backup, once, in three restarts (see rescue()).
    // (the copy from before the wipe has no 'dmwipe' row: if something fails while that old copy is loaded, it must not be
    // used for real, so the error is thrown and the next request starts over)
    ctx.blockConcurrencyWhile(async () => {
      const inOld = !this.rows(`SELECT v FROM meta WHERE k = 'dmwipe'`).length;
      let go = false; try { go = await this.rescue(); } catch (e) { console.log('rescue', e && e.stack); if (inOld && this.rescuePhase !== 0) throw e; }
      if (go) ctx.abort('rescue');
    });
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    this.pending = new Map(); // room -> messages not saved yet
    this.seq = 0;
  }
  rows(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  // 1: note "now", go back to just before the wipe. 2: copy the old friend chats out (into ModStore), go back to "now".
  // 3: put the old friend chats in next to the newer ones. Where it is up to is kept in ModStore, which isn't rolled back.
  async rescue() { // true = restart now (the backup to load is already chosen)
    if (this.rows(`SELECT v FROM meta WHERE k = 'dmrescued'`).length) return false;
    const R = this.env.MODS.get(this.env.MODS.idFromName('mods')), st = await R.rescueGet(), S = this.ctx.storage;
    this.rescuePhase = st.phase || 0;
    if (!st.phase) {
      const now = await S.getCurrentBookmark(), old = await S.getBookmarkForTime(Date.UTC(2026, 11, 18, 7, 13));
      await R.rescueSet({ phase: 1, now });
      await S.onNextSessionRestoreBookmark(old); return true;
    }
    if (st.phase === 1) {
      // whatever happens here, the next start goes back to "now"
      await S.onNextSessionRestoreBookmark(st.now);
      let n = 0; try { const L = this.rows(`SELECT room, last, first, msgs FROM batches WHERE room LIKE 'dm:%'`); await R.rescuePut(L); n = L.length; } catch (e) { console.log('rescue copy', e && e.stack); }
      await R.rescueSet({ phase: 2, n }); return true;
    }
    if (st.phase === 2) for (const b of await R.rescueTake()) this.sql.exec(`INSERT OR IGNORE INTO batches VALUES (?, ?, ?, ?)`, b.room, b.last, b.first, b.msgs);
    this.sql.exec(`INSERT OR REPLACE INTO meta VALUES ('dmrescued', ?)`, String(st.n || 0));
    if (st.phase === 2) await R.rescueSet({ phase: 3, n: st.n });
    return false;
  }


  person(uid) { return this.rows(`SELECT ${COLS} FROM people WHERE uid = ?`, uid)[0] || null; }

  // a player's username, checked against usernames/{name} so nobody can pretend to be someone else (see names.js);
  // a row checked once is trusted after that (a username never changes)
  async nameOf(uid) {
    const p = this.rows(`SELECT name, nameok FROM people WHERE uid = ?`, uid)[0];
    if (p && p.nameok) return p.name;
    const n = await verifiedName(uid);
    if (!n) { if (p) this.sql.exec(`UPDATE people SET admin = 0, nameok = 0 WHERE uid = ?`, uid); return null; }
    if (p) this.sql.exec(`UPDATE people SET name = ?, low = ?, nameok = 1, admin = CASE WHEN name = ? THEN admin ELSE 0 END WHERE uid = ?`, n, n.toLowerCase(), n, uid);
    return n;
  }
  // once after each start: rows that have the Admin tag but were never checked are checked now
  // (before 2026-12-18 a made-up name could get the Admin tag), and lose it if their name was not really theirs
  async sweep() {
    if (this.swept) return; this.swept = true;
    for (const r of this.rows(`SELECT uid, badges FROM people WHERE low IN (${BADGE_GIFTS.map(() => '?').join(',')}) AND nameok IS NOT 0`, ...BADGE_GIFTS)) {
      let have = []; try { have = JSON.parse(r.badges || '[]'); } catch (e) { }
      const add = ALL_BADGES.filter(id => !have.includes(id));
      if (add.length) this.sql.exec(`UPDATE people SET badges = ? WHERE uid = ?`, JSON.stringify(have.concat(add).slice(0, 200)), r.uid);
    }
    for (const r of this.rows(`SELECT uid FROM people WHERE (admin = 1 OR low = ?) AND nameok IS NULL`, OWNER)) { try { await this.nameOf(r.uid); } catch (e) { this.swept = false; break; } }
  }
  // keeps a person's row up to date (writes only when something changed)
  // (the Admin tag stays once given, so it isn't lost when that account signs in a different way)
  meet(uid, name, admin, photo) {
    const p = this.person(uid);
    // Outernautica's own account always has the Admin tag too
    admin = !!admin || !!(p && p.admin) || String(name).toLowerCase() === OWNER;
    const ph = okPhoto(photo) ? photo : photo === '' ? '' : (p ? p.photo : '');
    if (!p) this.sql.exec(`INSERT INTO people (uid, name, low, photo, yt, admin, nameok) VALUES (?, ?, ?, ?, '', ?, 1)`, uid, name, name.toLowerCase(), ph, admin ? 1 : 0);
    else if (p.name !== name || p.photo !== ph || !!p.admin !== admin) this.sql.exec(`UPDATE people SET name = ?, low = ?, photo = ?, admin = ? WHERE uid = ?`, name, name.toLowerCase(), ph, admin ? 1 : 0, uid);
    return this.person(uid);
  }
  async refresh(p) {
    this.sql.exec(`UPDATE people SET ytat = ? WHERE uid = ?`, Date.now(), p.uid);
    try { const i = await readChannel('channel/' + p.ytid); if (i.id === p.ytid) this.sql.exec(`UPDATE people SET ytname = ?, ytpic = ?, ytlow = ?, yt = ? WHERE uid = ?`, i.title, i.pic, i.title.toLowerCase(), i.handle, p.uid); } catch (e) { }
  }
  state(me, them) {
    const f = this.rows(`SELECT a, state FROM friends WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)`, me, them, them, me);
    if (f.some(r => r.state === 'yes')) return 'friend';
    if (f.some(r => r.a === me)) return 'asked';     // I asked them
    if (f.some(r => r.a === them)) return 'asks-me';  // they asked me
    return '';
  }
  card(p, me) { return p && { uid: p.uid, name: p.ytid && p.ytname ? p.ytname : p.name, user: p.name, photo: p.ytid && p.ytpic ? p.ytpic : p.photo || '', yt: p.ytid ? p.yt || '' : '', ytname: p.ytid ? p.ytname || '' : '', linked: !!p.ytid, admin: !!p.admin, locks: !!p.pub, blocked: p.uid !== me && this.didBlock(me, p.uid), banned: this.isBanned(p.uid), owner: p.nameok !== 0 && p.name.toLowerCase() === OWNER, supporter: p.nameok !== 0 && SUPPORTERS.includes(p.name.toLowerCase()), online: !!p.here, state: p.uid === me ? 'me' : this.state(me, p.uid) }; }
  // everything a profile page shows on top of the card
  full(p, me) {
    const x = this.rows(`SELECT banner, badges, here FROM people WHERE uid = ?`, p.uid)[0] || {};
    let badges = []; try { badges = JSON.parse(x.badges || '[]'); } catch (e) { }
    return Object.assign(this.card(p, me), { banner: x.banner || '', badges, here: x.here || '', watching: me !== p.uid && !!this.rows(`SELECT a FROM watch WHERE a = ? AND b = ?`, me, p.uid).length });
  }
  // where someone is playing (a Horizons server link, without its password); '' = not playing
  setHere(uid, link, shown) {
    const p = this.rows(`SELECT here, hereat FROM people WHERE uid = ?`, uid)[0]; if (!p) return;
    link = String(link || '').replace(/^.*#online=/, '').slice(0, 2000);
    if (link && link !== 'main' && !/^[a-z0-9]{6,16}(\.[A-Za-z0-9_-]+)?$/.test(link)) return;
    if ((p.here || '') === link) return;
    const wake = link && !p.here && Date.now() - (p.hereat || 0) > HERE_MS;
    this.sql.exec(`UPDATE people SET here = ?, hereat = ? WHERE uid = ?`, link, Date.now(), uid);
    if (link && !p.here) this.act(uid, 'play', link.split('.')[0]);
    if (!wake) return;
    const L = this.rows(`SELECT a FROM watch WHERE b = ?`, uid).map(r => r.a).filter(a => !this.blockedEither(a, uid));
    this.push(L, { t: 'news', text: shown + ' is in Horizons now.', who: uid });
    return Promise.all(L.map(a => this.notify(a, 'online', uid, shown)));
  }
  act(uid, kind, ref) { this.sql.exec(`INSERT INTO acts (at, uid, kind, ref) VALUES (?, ?, ?, ?)`, Date.now(), uid, kind, String(ref || '').slice(0, 200)); }
  // the Home screen: how many people are in the hub and in each app now, your friends and what they're doing, and what they did lately
  home(uid) {
    const where = new Map();
    for (const w of this.ctx.getWebSockets()) { if (w.readyState !== 1) continue; const a = w.deserializeAttachment() || {}; if (!a.uid) continue; if (!where.has(a.uid) || a.app) where.set(a.uid, a.app || ''); }
    const counts = { hub: where.size };
    for (const a of where.values()) if (a) counts[a] = (counts[a] || 0) + 1;
    // the owner also sees who is in each app (names only, nobody else gets this)
    let who;
    const me = this.person(uid);
    if (me && String(me.name || '').toLowerCase() === OWNER && me.nameok !== 0) {
      who = {};
      for (const [u, a] of where) { if (!a) continue; const p = this.person(u); (who[a] = who[a] || []).push(p ? p.name : 'Someone'); }
    }
    const fr = this.rows(`SELECT p.uid, p.name, p.photo, p.yt, p.admin, p.ytid, p.ytname, p.ytpic, p.ytat, p.nameok, p.pub, p.here, p.hereat FROM friends f JOIN people p ON p.uid = f.b WHERE f.a = ? AND f.state = 'yes'`, uid)
      .map(p => Object.assign(this.card(p, uid), { inHub: where.has(p.uid), app: where.get(p.uid) || '', here: p.here || '' }));
    const ids = [uid].concat(fr.map(f => f.uid)), cards = new Map(fr.map(f => [f.uid, f]));
    cards.set(uid, this.card(this.person(uid), uid));
    const acts = [];
    for (let i = 0; i < ids.length; i += 90) { const part = ids.slice(i, i + 90); acts.push(...this.rows(`SELECT id, at, uid, kind, ref FROM acts WHERE uid IN (${part.map(() => '?').join(',')}) ORDER BY id DESC LIMIT 40`, ...part)); }
    acts.sort((a, b) => b.id - a.id);
    const out = [];
    for (const a of acts.slice(0, 40)) {
      const o = { at: a.at, kind: a.kind, ref: a.ref, who: cards.get(a.uid) };
      if (a.kind === 'friend') { const b = cards.get(a.ref) || this.card(this.person(a.ref), uid); if (!b) continue; o.with = { uid: b.uid, name: b.name }; }
      out.push(o);
    }
    const day = Date.now() - 86400000;
    const stats = { badges: this.rows(`SELECT COUNT(*) AS n FROM acts WHERE kind = 'badge' AND at > ?`, day)[0].n, players: this.rows(`SELECT COUNT(*) AS n FROM people WHERE nameok IS NOT 0`)[0].n };
    return { counts, friends: fr, acts: out, stats, who };
  }
  didBlock(a, b) { return this.rows(`SELECT 1 FROM blocks WHERE a = ? AND b = ?`, a, b).length > 0; }
  // either one blocked the other: no friend requests and no messages between them
  blockedEither(a, b) { return this.rows(`SELECT 1 FROM blocks WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)`, a, b, b, a).length > 0; }
  isBanned(uid) { return this.rows(`SELECT 1 FROM bans WHERE uid = ?`, uid).length > 0; }
  // a player's warnings, newest first, with who sent them
  warnList(uid) {
    const names = {};
    return this.rows(`SELECT id, at, by, why, seen FROM warns WHERE uid = ? ORDER BY id DESC`, uid).map(w => {
      if (!(w.by in names)) { const p = this.person(w.by); names[w.by] = p ? (p.ytid && p.ytname ? p.ytname : p.name) : 'An admin'; }
      return { id: w.id, at: w.at, why: w.why, by: names[w.by], seen: w.seen || 0 };
    });
  }
  // what a player needs to know about themselves: banned or not, their last ban appeal, and warnings they haven't tapped I understand on
  standing(uid) {
    const a = this.rows(`SELECT id, at, text, status, reply, rat FROM appeals WHERE uid = ? ORDER BY id DESC LIMIT 1`, uid)[0] || null;
    return { banned: this.isBanned(uid), appeal: a, warns: this.warnList(uid).filter(w => !w.seen).reverse() };
  }
  owners() { return this.rows(`SELECT uid FROM people WHERE low = ? AND nameok IS NOT 0`, OWNER).map(r => r.uid); }
  admins() { return this.rows(`SELECT uid FROM people WHERE admin = 1 OR (low = ? AND nameok IS NOT 0)`, OWNER).map(r => r.uid); }
  // takes all of a player's messages out of the Everyone chat (when they are banned)
  wipeAll(uid) {
    const gone = [];
    const p = this.pending.get('all'); if (p) { const keep = p.filter(m => m.uid !== uid); p.forEach(m => m.uid === uid && gone.push(m.id)); this.pending.set('all', keep); }
    for (const r of this.rows(`SELECT last, msgs FROM batches WHERE room = 'all'`)) {
      const list = JSON.parse(r.msgs), left = list.filter(m => m.uid !== uid);
      if (left.length === list.length) continue;
      list.forEach(m => m.uid === uid && gone.push(m.id));
      this.sql.exec(`DELETE FROM batches WHERE room = 'all' AND last = ?`, r.last);
      if (left.length) this.sql.exec(`INSERT OR REPLACE INTO batches VALUES ('all', ?, ?, ?)`, left[left.length - 1].id, left[0].id, JSON.stringify(left));
    }
    for (const id of gone) this.everyone({ t: 'del', to: 'all', id });
    return gone.length;
  }
  // sends to every open hub of these people
  push(uids, o) { const s = JSON.stringify(o); for (const u of new Set(uids)) for (const ws of this.ctx.getWebSockets(u)) { try { ws.send(s); } catch (e) { } } }
  // the hub's push key, made once and kept (no secret to set up anywhere)
  // the hub's name key: it signs "this Horizons name is this player's hub username, on this phone".
  // Made once and kept here; every game checks the notes with the public half (GET /api/social/namekey).
  async namekey() {
    if (this.nk) return this.nk;
    let row = this.rows(`SELECT v FROM pushkey WHERE k = 'names'`)[0], v;
    if (row) v = JSON.parse(row.v);
    else {
      const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
      const j = await crypto.subtle.exportKey('jwk', k.privateKey);
      v = { priv: j, pub: { x: j.x, y: j.y } };
      this.sql.exec(`INSERT OR REPLACE INTO pushkey VALUES ('names', ?)`, JSON.stringify(v));
    }
    v.key = await crypto.subtle.importKey('jwk', v.priv, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    this.nk = v; return v;
  }
  async vapid() {
    if (this.vk) return this.vk;
    let row = this.rows(`SELECT v FROM pushkey WHERE k = 'vapid'`)[0], v;
    if (row) v = JSON.parse(row.v);
    else {
      const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
      v = { priv: await crypto.subtle.exportKey('jwk', k.privateKey), pub: b64u(await crypto.subtle.exportKey('raw', k.publicKey)) };
      this.sql.exec(`INSERT OR REPLACE INTO pushkey VALUES ('vapid', ?)`, JSON.stringify(v));
    }
    v.key = await crypto.subtle.importKey('jwk', v.priv, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    v.jwt = new Map();
    return (this.vk = v);
  }
  async pushAuth(ep) {
    const v = await this.vapid(), aud = new URL(ep).origin, now = Math.floor(Date.now() / 1000), c = v.jwt.get(aud);
    if (c && c.exp - now > 3600) return c.h;
    const enc = o => b64u(new TextEncoder().encode(JSON.stringify(o)));
    const exp = now + 12 * 3600, body = enc({ typ: 'JWT', alg: 'ES256' }) + '.' + enc({ aud, exp, sub: 'https://ultranautic.asadalsyed29.workers.dev/' });
    const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, v.key, new TextEncoder().encode(body));
    const h = 'vapid t=' + body + '.' + b64u(sig) + ', k=' + v.pub;
    v.jwt.set(aud, { exp, h });
    return h;
  }
  // ---------- notifications for the Android app (Firebase Cloud Messaging, free with no limits) ----------
  // The app's address is saved in subs as "fcm:<token>". Google's key for sending (a Firebase service account) is kept
  // here, given once through /api/social/fcm-setup: only a real key of the hub's own Firebase project is taken.
  fcmKey() { const r = this.rows(`SELECT v FROM pushkey WHERE k = 'fcm'`)[0]; return r ? JSON.parse(r.v) : null; }
  async fcmAuth(sa) {
    const now = Math.floor(Date.now() / 1000);
    if (!sa && this.ft && this.ft.exp - now > 300) return this.ft.t;
    sa = sa || this.fcmKey(); if (!sa) return null;
    const enc = o => b64u(new TextEncoder().encode(JSON.stringify(o)));
    const body = enc({ alg: 'RS256', typ: 'JWT' }) + '.' + enc({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
    const der = Uint8Array.from(atob(String(sa.private_key).replace(/-----[A-Z ]+-----|\s/g, '')), c => c.charCodeAt(0));
    const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
    const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(body));
    const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + body + '.' + b64u(sig) });
    const j = await r.json().catch(() => ({}));
    if (!j.access_token) return null;
    this.ft = { t: j.access_token, exp: now + (j.expires_in || 3600) };
    return j.access_token;
  }
  async fcmSend(ep, kind, who, name) {
    const t = await this.fcmAuth(); if (!t) return;
    const go = kind === 'msg' ? 'chat=' + who : ['bug', 'idea', 'reply', 'report', 'freport', 'appeal'].includes(kind) ? 'feedback' : ['appealdone', 'warned'].includes(kind) ? 'apps' : kind === 'invite' ? 'join=' + who : kind === 'online' ? 'u=' + who : 'friends';
    const text = String(name) + (NOTE_TEXT[kind] || '');
    // data only: the app shows it itself (black hole sound, the UltraNautic Notifications ball, opens the right place)
    const message = { token: ep.slice(4), data: { title: 'UltraNautic Hub', body: text, go, who: String(who || ''), tag: kind + ':' + who }, android: { priority: 'HIGH', ttl: '86400s' } };
    const r = await fetch('https://fcm.googleapis.com/v1/projects/ultranautic-a5f48/messages:send', { method: 'POST', headers: { authorization: 'Bearer ' + t, 'content-type': 'application/json' }, body: JSON.stringify({ message }) });
    if (r.status === 404 || r.status === 400) { const e = await r.text(); if (/UNREGISTERED|INVALID_ARGUMENT|not a valid FCM/.test(e)) this.sql.exec(`DELETE FROM subs WHERE ep = ?`, ep); }
    else if (!r.ok) console.log('fcm', r.status, await r.text());
  }
  // tells someone's phones that something happened, unless they are looking at the hub right now
  async notify(uid, kind, who, name) {
    if (this.ctx.getWebSockets(uid).some(ws => (ws.deserializeAttachment() || {}).vis)) return;
    let subs = this.rows(`SELECT ep FROM subs WHERE uid = ?`, uid);
    if (!subs.length) return;
    // someone with the app gets the app's notifications, not the browser's too (they open in the browser), except on
    // iPhone/iPad (Apple's push service), which has no app and keeps its web notifications (owner's rule, 25 Dec 2026)
    if (subs.some(x => x.ep.startsWith('fcm:'))) subs = subs.filter(x => x.ep.startsWith('fcm:') || /^https:\/\/[a-z0-9.-]*push\.apple\.com\//.test(x.ep));
    this.sql.exec(`INSERT INTO notes (uid, at, kind, who, name) VALUES (?, ?, ?, ?, ?)`, uid, Date.now(), kind, who, String(name).slice(0, 100));
    if (Math.random() < 0.02) this.sql.exec(`DELETE FROM notes WHERE at < ?`, Date.now() - 2 * 86400000);
    await Promise.all(subs.map(async ({ ep }) => {
      try {
        if (ep.startsWith('fcm:')) return await this.fcmSend(ep, kind, who, name);
        const r = await fetch(ep, { method: 'POST', headers: { TTL: '86400', Urgency: 'high', Authorization: await this.pushAuth(ep), 'Content-Length': '0' } });
        if (r.status === 404 || r.status === 410) this.sql.exec(`DELETE FROM subs WHERE ep = ?`, ep);
        else if (!r.ok) console.log('push', r.status, await r.text());
      } catch (e) { console.log('push', e && e.message); }
    }));
  }
  everyone(o) { const s = JSON.stringify(o); for (const ws of this.ctx.getWebSockets()) { try { ws.send(s); } catch (e) { } } }

  // ---------- saving messages in groups ----------
  async flush() {
    for (const [room, list] of this.pending) {
      if (!list.length) continue;
      this.sql.exec(`INSERT OR REPLACE INTO batches VALUES (?, ?, ?, ?)`, room, list[list.length - 1].id, list[0].id, JSON.stringify(list));
    }
    this.pending.clear();
  }
  async alarm() { await this.flush(); }
  async add(room, msg) {
    const list = this.pending.get(room) || []; list.push(msg); this.pending.set(room, list);
    list.bytes = (list.bytes || 0) + msg.text.length * 3 + 200;
    if (list.length >= BATCH || list.bytes >= BATCH_BYTES) { this.sql.exec(`INSERT OR REPLACE INTO batches VALUES (?, ?, ?, ?)`, room, list[list.length - 1].id, list[0].id, JSON.stringify(list)); this.pending.delete(room); }
    else if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + FLUSH_MS);
  }
  history(room, before) {
    let out = (this.pending.get(room) || []).filter(m => m.id < before);
    for (const r of this.rows(`SELECT msgs FROM batches WHERE room = ? AND first < ? ORDER BY last DESC`, room, before)) {
      if (out.length >= PAGE) break;
      out = JSON.parse(r.msgs).filter(m => m.id < before).concat(out);
    }
    return out.slice(-PAGE);
  }
  removeMsg(room, id) {
    const p = this.pending.get(room); if (p && p.some(m => m.id === id)) { this.pending.set(room, p.filter(m => m.id !== id)); return true; }
    const r = this.rows(`SELECT last, msgs FROM batches WHERE room = ? AND first <= ? AND last >= ?`, room, id, id)[0]; if (!r) return false;
    const left = JSON.parse(r.msgs).filter(m => m.id !== id);
    if (left.length === JSON.parse(r.msgs).length) return false;
    this.sql.exec(`DELETE FROM batches WHERE room = ? AND last = ?`, room, r.last);
    if (left.length) this.sql.exec(`INSERT OR REPLACE INTO batches VALUES (?, ?, ?, ?)`, room, left[left.length - 1].id, left[0].id, JSON.stringify(left));
    return true;
  }

  // ---------- moving a player's stuff from their browser into the Android app ----------
  // Runs in its own copy of this store (idFromName('moves')), so it never touches chat or friends.
  // The browser locks the stuff with a key that only goes to the app inside the link, so this only ever
  // holds locked bytes it can't read. Pieces are 1 MB; everything is gone after the app takes it, or after an hour.
  async move(req) {
    const u = new URL(req.url), path = u.pathname, c = String(u.searchParams.get('c') || ''), i = +u.searchParams.get('i');
    if (!/^[a-f0-9]{32}$/.test(c)) return json({ error: 'bad code' }, 400);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS moves (c TEXT, i INTEGER, n INTEGER, at INTEGER, data BLOB, PRIMARY KEY (c, i)) WITHOUT ROWID`);
    this.sql.exec(`DELETE FROM moves WHERE at < ?`, Date.now() - 3600000);
    if (path === '/api/move/put' && req.method === 'POST') {
      const n = +u.searchParams.get('n');
      if (!Number.isInteger(n) || n < 1 || n > 200 || !Number.isInteger(i) || i < 0 || i >= n) return json({ error: 'bad piece' }, 400);
      const b = await req.arrayBuffer();
      if (b.byteLength > 1100000) return json({ error: 'piece too big' }, 413);
      this.sql.exec(`INSERT OR REPLACE INTO moves VALUES (?, ?, ?, ?, ?)`, c, i, n, Date.now(), b);
      return json({ ok: true });
    }
    if (path === '/api/move/take') {
      const r = this.rows(`SELECT n, data FROM moves WHERE c = ? AND i = ?`, c, Number.isInteger(i) ? i : 0)[0];
      if (!r) return json({ error: 'gone' }, 404);
      return new Response(r.data, { headers: { 'content-type': 'application/octet-stream', 'cache-control': 'no-store', 'x-pieces': String(r.n) } });
    }
    // what the Android app sends when something goes wrong on a phone (errors, WebView version, screen), last 400 kept
    if (path === '/api/move/log') {
      this.sql.exec(`CREATE TABLE IF NOT EXISTS applog (id INTEGER PRIMARY KEY, at INTEGER, text TEXT)`);
      if (req.method === 'POST') { const t = (await req.text()).slice(0, 6000); this.sql.exec(`INSERT INTO applog (at, text) VALUES (?, ?)`, Date.now(), t); this.sql.exec(`DELETE FROM applog WHERE id <= (SELECT MAX(id) FROM applog) - 400`); return json({ ok: true }); }
      return json({ log: this.rows(`SELECT at, text FROM applog ORDER BY id DESC LIMIT 200`) });
    }
    if (path === '/api/move/done' && req.method === 'POST') { this.sql.exec(`DELETE FROM moves WHERE c = ?`, c); return json({ ok: true }); }
    return json({ error: 'not found' }, 404);
  }

  // ---------- HTTP: opening the live connection, and the hello that puts you in search ----------
  async fetch(req) {
    const path = new URL(req.url).pathname;
    if (path.startsWith('/api/move/')) return this.move(req);
    // these two need no sign-in: the phone's notification helper has no sign-in, only its own secret push address
    if (path === '/api/social/vapid') return json({ key: (await this.vapid()).pub });
    if (path === '/api/social/namekey') return json((await this.namekey()).pub);
    // the Firebase key for app notifications: taken only if Google accepts it as a key of the hub's own project
    if (path === '/api/social/fcm-setup' && req.method === 'POST') {
      let sa = null; try { sa = JSON.parse(await req.text()); } catch (e) { }
      if (!sa || !/@ultranautic-a5f48\.iam\.gserviceaccount\.com$/.test(String(sa.client_email || '')) || !sa.private_key) return json({ error: 'not a key of this project' }, 400);
      sa = { client_email: sa.client_email, private_key: sa.private_key };
      let t = null; try { t = await this.fcmAuth(sa); } catch (e) { }
      if (!t) return json({ error: 'Google did not accept this key' }, 400);
      this.sql.exec(`INSERT OR REPLACE INTO pushkey VALUES ('fcm', ?)`, JSON.stringify(sa));
      return json({ ok: true });
    }
    if (path === '/api/social/inbox' && req.method === 'POST') {
      let ep = ''; try { ep = String(JSON.parse(await req.text() || '{}').ep || ''); } catch (e) { }
      const s = this.rows(`SELECT uid, seen FROM subs WHERE ep = ?`, ep)[0];
      if (!s) return json({ notes: [], gone: true });
      const notes = this.rows(`SELECT id, kind, who, name, at FROM notes WHERE uid = ? AND id > ? AND at > ? ORDER BY id LIMIT 20`, s.uid, s.seen || 0, Date.now() - 86400000);
      if (notes.length) this.sql.exec(`UPDATE subs SET seen = ? WHERE ep = ?`, notes[notes.length - 1].id, ep);
      return json({ notes: notes.map(n => ({ kind: n.kind, who: n.who, text: n.name + (NOTE_TEXT[n.kind] || ''), at: n.at })) });
    }
    const uid = req.headers.get('x-uid'), admin = req.headers.get('x-admin') === '1';
    if (!uid) return json({ error: 'Sign in first.' }, 401);
    await this.sweep();
    let name; try { name = await this.nameOf(uid); } catch (e) { return json({ error: 'Could not check your account. Try again in a minute.' }, 503); }
    if (!name) return json({ error: 'Your account has no username yet.' }, 401);
    const what = new URL(req.url).pathname.replace(/^\/api\/social\//, '').split('/')[0];
    if (what === 'ws') {
      if (req.headers.get('upgrade') !== 'websocket') return json({ error: 'Use a WebSocket.' }, 426);
      const p = this.meet(uid, name, admin);
      const [client, server] = Object.values(new WebSocketPair());
      this.ctx.acceptWebSocket(server, [uid]);
      server.serializeAttachment({ uid, name, admin: !!p.admin, vis: true });
      return new Response(null, { status: 101, webSocket: client });
    }
    let b = {}; if (req.method === 'POST') { try { b = JSON.parse(await req.text() || '{}'); } catch (e) { } }
    // your hub username is your Horizons name too: a signed note says it belongs to the phone you play on
    // (so a lost save never loses it). NAME_SWITCH: players the owner asked to be moved onto their hub username once.
    if (what === 'namegrant' && req.method === 'POST') {
      const fp = String(b.fp || ''); if (!/^[0-9a-f]{16}$/.test(fp)) return json({ error: 'Bad phone key.' }, 400);
      const k = name.toLowerCase(), t = Date.now(), nk = await this.namekey();
      const s = b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, nk.key, new TextEncoder().encode('name:' + k + ':' + fp + ':' + t)));
      return json({ k, f: fp, t, s, n: name, h: 1, use: NAME_SWITCH.has(k) });
    }
    if (what === 'hello' && req.method === 'POST') { const p = this.meet(uid, name, admin, b.photo); if (p.ytid && Date.now() - (p.ytat || 0) > 86400000) await this.refresh(p); return json({ me: this.card(this.person(uid), uid) }); }

    // linking your YouTube channel: get a code, put it in your channel description, then check
    if (what === 'link-start' && req.method === 'POST') {
      const ch = cleanYouTube(b.channel);
      if (!ch) return json({ error: 'Type your channel like @YourName, or paste your channel link.' }, 400);
      let code = 'UNH-'; const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', r = crypto.getRandomValues(new Uint8Array(6)); for (const x of r) code += A[x % A.length];
      this.meet(uid, name, admin);
      // the code is locked to this one channel: Check only ever looks at it
      this.sql.exec(`INSERT OR REPLACE INTO codes (uid, code, at, channel) VALUES (?, ?, ?, ?)`, uid, code, Date.now(), ch);
      return json({ code, channel: ch });
    }
    if (what === 'link-check' && req.method === 'POST') {
      const c = this.rows(`SELECT code, at, channel FROM codes WHERE uid = ?`, uid)[0], ch = c && c.channel;
      if (!c || !ch) return json({ error: 'Start again: tap Back and then Next.' }, 400);
      // a code works for one hour only
      if (Date.now() - c.at > 3600000) { this.sql.exec(`DELETE FROM codes WHERE uid = ?`, uid); return json({ error: 'That code ran out after an hour. Tap Back and Next to get a new one.' }, 400); }
      let info; try { info = await readChannel(ch); } catch (e) { return json({ error: e.message }, 400); }
      if (!info.description.toUpperCase().includes(c.code)) return json({ error: 'The code is not in that channel\'s description yet. Save the description on YouTube, wait a minute, then tap Check again.' }, 400);
      // the newest proof wins: whoever can edit the channel's description owns it, so it moves off any older account
      const other = this.rows(`SELECT uid FROM links WHERE ytid = ?`, info.id)[0];
      if (other && other.uid !== uid) { this.sql.exec(`UPDATE people SET ytid = NULL, yt = '', ytname = '', ytpic = '', ytlow = '' WHERE uid = ?`, other.uid); this.push([other.uid], { t: 'unlinked' }); }
      const p = this.meet(uid, name, admin);
      if (p.ytid && p.ytid !== info.id) this.sql.exec(`DELETE FROM links WHERE ytid = ?`, p.ytid);
      this.sql.exec(`INSERT OR REPLACE INTO links VALUES (?, ?)`, info.id, uid);
      this.sql.exec(`UPDATE people SET ytid = ?, yt = ?, ytname = ?, ytpic = ?, ytlow = ?, ytat = ? WHERE uid = ?`, info.id, info.handle, info.title, info.pic, info.title.toLowerCase(), Date.now(), uid);
      this.sql.exec(`DELETE FROM codes WHERE uid = ?`, uid);
      return json({ me: this.card(this.person(uid), uid) });
    }
    // Star Garden progress (garden/js/save.js): only ever your own
    if (what === 'garden-get' && req.method === 'POST') { const r = this.rows(`SELECT data, at FROM gardens WHERE uid = ?`, uid)[0]; return json(r ? { data: r.data, at: r.at } : { data: null }); }
    if (what === 'garden-put' && req.method === 'POST') {
      const d = typeof b.data === 'string' ? b.data : '';
      try { const o = JSON.parse(d); if (!o || typeof o !== 'object' || Array.isArray(o)) throw 0; } catch (e) { return json({ error: 'Bad save.' }, 400); }
      if (d.length > 1800000) return json({ error: 'Save too big.' }, 413); // one row can hold about 2 MB; a garden is a few KB
      const at = Date.now(); this.sql.exec(`INSERT OR REPLACE INTO gardens (uid, data, at) VALUES (?, ?, ?)`, uid, d, at); return json({ at });
    }
    // Cosmic Coaster progress (tracks/js/save.js): only ever your own
    if (what === 'tracks-get' && req.method === 'POST') { const r = this.rows(`SELECT data, at FROM tracks WHERE uid = ?`, uid)[0]; return json(r ? { data: r.data, at: r.at } : { data: null }); }
    if (what === 'tracks-put' && req.method === 'POST') {
      const d = typeof b.data === 'string' ? b.data : '';
      try { const o = JSON.parse(d); if (!o || typeof o !== 'object' || Array.isArray(o)) throw 0; } catch (e) { return json({ error: 'Bad save.' }, 400); }
      if (d.length > 1800000) return json({ error: 'Save too big.' }, 413); // a packed track is small; a huge one stays on the device
      const at = Date.now(); this.sql.exec(`INSERT OR REPLACE INTO tracks (uid, data, at) VALUES (?, ?, ?)`, uid, d, at); return json({ at });
    }
    // Mimic Planets progress (mimic/js/save.js): only ever your own, a few KB
    if (what === 'mimic-get' && req.method === 'POST') { const r = this.rows(`SELECT data, at FROM mimics WHERE uid = ?`, uid)[0]; return json(r ? { data: r.data, at: r.at } : { data: null }); }
    if (what === 'mimic-put' && req.method === 'POST') {
      const d = typeof b.data === 'string' ? b.data : '';
      try { const o = JSON.parse(d); if (!o || typeof o !== 'object' || Array.isArray(o)) throw 0; } catch (e) { return json({ error: 'Bad save.' }, 400); }
      if (d.length > 200000) return json({ error: 'Save too big.' }, 413);
      const at = Date.now(); this.sql.exec(`INSERT OR REPLACE INTO mimics (uid, data, at) VALUES (?, ?, ?)`, uid, d, at); return json({ at });
    }
    // Thrustwalker progress (thrust/js/game.js Save): only ever your own, a few KB
    if (what === 'thrust-get' && req.method === 'POST') { const r = this.rows(`SELECT data, at FROM thrusts WHERE uid = ?`, uid)[0]; return json(r ? { data: r.data, at: r.at } : { data: null }); }
    if (what === 'thrust-put' && req.method === 'POST') {
      const d = typeof b.data === 'string' ? b.data : '';
      try { const o = JSON.parse(d); if (!o || typeof o !== 'object' || Array.isArray(o)) throw 0; } catch (e) { return json({ error: 'Bad save.' }, 400); }
      if (d.length > 200000) return json({ error: 'Save too big.' }, 413);
      const at = Date.now(); this.sql.exec(`INSERT OR REPLACE INTO thrusts (uid, data, at) VALUES (?, ?, ?)`, uid, d, at); return json({ at });
    }
    return json({ error: 'Not found' }, 404);
  }

  // ---------- everything else arrives over the live connection ----------
  async webSocketMessage(ws, data) {
    const me = ws.deserializeAttachment() || {};
    let m; try { m = JSON.parse(data); } catch (e) { return; }
    if (!m || !me.uid) return;
    const re = o => { try { ws.send(JSON.stringify(Object.assign({ t: 're', tag: m.tag }, o))); } catch (e) { } };
    const uid = me.uid, owner = String(me.name).toLowerCase() === OWNER;
    const mine = this.person(uid) || {}, shown = mine.ytid && mine.ytname ? mine.ytname : me.name;
    try {
      // chatting and adding friends need a linked YouTube channel
      if (['say', 'ask', 'accept'].includes(m.t) && !mine.ytid) return re({ error: 'Link your YouTube channel first.' });
      const mod = owner || !!me.admin;
      if (BANNED_NO.includes(m.t) && !mod && this.isBanned(uid)) return re({ error: 'You are banned from UltraNautic Hub.' });
      if (['ask', 'accept'].includes(m.t) && this.blockedEither(uid, String(m.uid || ''))) return re({ error: 'You can\'t add this player.' });
      if (m.t === 'say' && String(m.to || 'all') !== 'all' && this.blockedEither(uid, String(m.to))) return re({ error: 'You can\'t message this player.' });
      switch (m.t) {
        case 'hello': { const p = this.meet(uid, me.name, !!me.admin, m.photo); if (p.ytid && Date.now() - (p.ytat || 0) > 86400000) await this.refresh(p); return re({ me: this.card(this.person(uid), uid) }); }

        // find players by the start of their username
        case 'search': {
          const q = String(m.q || '').toLowerCase().trim().slice(0, 100);
          // no search words: browse every player, 50 at a time
          if (!q) { const L = this.rows(`SELECT ${COLS}, low FROM people WHERE low > ? AND uid != ? AND nameok IS NOT 0 ORDER BY low LIMIT 51`, String(m.after || ''), uid); return re({ people: L.slice(0, 50).map(p => this.card(p, uid)), more: L.length > 50 ? L[49].low : '' }); }
          // 50 at a time; "Show more" asks for the next 50 after the last name shown
          const after = String(m.after || '');
          const L = this.rows(`SELECT ${COLS}, low FROM people WHERE low > ? AND uid != ? AND nameok IS NOT 0 AND ((low >= ? AND low < ?) OR (ytid IS NOT NULL AND ytlow >= ? AND ytlow < ?)) ORDER BY low LIMIT 51`, after, uid, q, q + '\uffff', q, q + '\uffff');
          return re({ people: L.slice(0, 50).map(p => this.card(p, uid)), more: L.length > 50 ? L[49].low : '' });
        }
        // phone notifications: save or forget this phone's push address; vis = the hub is on screen right now
        case 'push-on': {
          const ep = String(m.ep || '');
          if (!okEndpoint(ep) && !/^fcm:[A-Za-z0-9_:-]{60,400}$/.test(ep)) return re({ error: 'This browser can\'t get notifications.' });
          const top = this.rows(`SELECT MAX(id) AS n FROM notes WHERE uid = ?`, uid)[0];
          const s = this.rows(`SELECT uid FROM subs WHERE ep = ?`, ep)[0];
          if (!s || s.uid !== uid) this.sql.exec(`INSERT OR REPLACE INTO subs VALUES (?, ?, ?, ?)`, ep, uid, (top && top.n) || 0, Date.now());
          return re({ on: true });
        }
        // the app's "Send a test notification": straight to this account's app(s), even while the hub is open
        case 'push-test': {
          const subs = this.rows(`SELECT ep FROM subs WHERE uid = ? AND ep LIKE 'fcm:%'`, uid);
          if (!subs.length) return re({ sent: 0 });
          if (!this.fcmKey()) return re({ sent: 0, error: 'no key' });
          await Promise.all(subs.map(({ ep }) => this.fcmSend(ep, 'test', '', 'This is a test notification from UltraNautic Hub.').catch(() => { })));
          return re({ sent: subs.length });
        }
        case 'push-off': { this.sql.exec(`DELETE FROM subs WHERE ep = ? AND uid = ?`, String(m.ep || ''), uid); return re({ on: false }); }
        case 'vis': { me.vis = !!m.on; ws.serializeAttachment(me); return; }
        // a profile: by uid, or by username (profile links)
        case 'profile': {
          let p = m.uid ? this.person(String(m.uid)) : null;
          if (!p && m.name) p = this.rows(`SELECT ${COLS} FROM people WHERE low = ? AND nameok IS NOT 0`, String(m.name).toLowerCase().slice(0, 40))[0] || null;
          if (!p) return re({ error: 'That player was not found.' });
          const out = this.full(p, uid);
          // Outernautica and admins see a player's warnings on their profile
          if (mod && p.uid !== uid) out.warns = this.warnList(p.uid);
          return re({ person: out });
        }
        // your banner picture ('' takes it off)
        case 'banner': {
          const b = String(m.img || '');
          if (b && !okBanner(b)) return re({ error: 'That picture could not be used. Try a different one.' });
          if (b && this.isBanned(uid)) return re({ error: 'You were banned, so you can\'t change your banner.' });
          this.sql.exec(`UPDATE people SET banner = ? WHERE uid = ?`, b, uid); return re({ ok: true });
        }
        // badges earned in the apps: the server keeps all of them, from every device
        case 'badges': {
          const p = this.rows(`SELECT badges FROM people WHERE uid = ?`, uid)[0]; if (!p) return re({ badges: [] });
          let have = []; try { have = JSON.parse(p.badges || '[]'); } catch (e) { }
          const add = (Array.isArray(m.ids) ? m.ids : []).map(String).filter(id => BADGE.test(id) && !have.includes(id));
          if (add.length) { have = have.concat(add).slice(0, 200); this.sql.exec(`UPDATE people SET badges = ? WHERE uid = ?`, JSON.stringify(have), uid); if (!m.first) for (const id of add) this.act(uid, 'badge', id); }
          return re({ badges: have });
        }
        // playing in Horizons now (the hub says so when the game joins or leaves a server)
        case 'here': { await this.setHere(uid, m.link, shown); return re({}); }
        // a player invites their friends (Outernautica can invite every player) to the Horizons server they're on: a banner for anyone in the hub
        // right now, a phone notification for everyone else
        case 'invite': {
          if (m.to === 'all' && !owner) return re({ error: 'Only Outernautica can invite everyone.' });
          if (!owner) { this.invAt = this.invAt || new Map(); if (Date.now() - (this.invAt.get(uid) || 0) < 60000) return re({ error: 'You just sent an invite. Wait a minute.' }); this.invAt.set(uid, Date.now()); }
          const link = String(m.link || '').slice(0, 200); if (!link) return re({ error: 'Join a Horizons server first, then invite.' });
          await this.setHere(uid, link, shown);
          const to = (m.to === 'all' ? this.rows(`SELECT uid FROM people WHERE nameok IS NOT 0 AND uid != ?`, uid) : this.rows(`SELECT b AS uid FROM friends WHERE a = ? AND state = 'yes'`, uid)).map(r => r.uid);
          this.push(to, { t: 'invite', who: uid, name: shown, link });
          for (let i = 0; i < to.length; i += 25) await Promise.all(to.slice(i, i + 25).map(t => this.notify(t, 'invite', uid, shown).catch(() => { })));
          return re({ sent: to.length });
        }
        // which hub app is open on this phone ('' = the hub itself)
        case 'app': { const a = String(m.app || ''); me.app = /^(online|studio|nautic|music|nauticx|carrier|garden|tracks|mimic|thrust|modmaker)$/.test(a) ? a : ''; ws.serializeAttachment(me); return re({}); }
        case 'home': return re(this.home(uid));
        // tell me when they're in Horizons
        case 'watch': {
          const them = String(m.uid || ''); if (!this.person(them) || them === uid) return re({ error: 'That player was not found.' });
          if (m.on && this.blockedEither(uid, them)) return re({ error: 'You can\'t do that with a player who is blocked.' });
          if (m.on) this.sql.exec(`INSERT OR IGNORE INTO watch VALUES (?, ?)`, uid, them); else this.sql.exec(`DELETE FROM watch WHERE a = ? AND b = ?`, uid, them);
          return re({ on: !!m.on });
        }

        // your friends, the requests sent to you, and the ones you sent
        case 'friends': {
          const pick = (q, ...a) => this.rows(`SELECT p.uid, p.name, p.photo, p.yt, p.admin, p.ytid, p.ytname, p.ytpic, p.ytat, p.nameok, p.pub, p.here, p.hereat FROM friends f JOIN people p ON p.uid = ${q} ORDER BY p.low`, ...a).map(p => this.card(p, uid));
          return re({ friends: pick(`f.b WHERE f.a = ? AND f.state = 'yes'`, uid), asks: pick(`f.a WHERE f.b = ? AND f.state = 'ask'`, uid), sent: pick(`f.b WHERE f.a = ? AND f.state = 'ask'`, uid) });
        }
        case 'ask': case 'accept': case 'decline': case 'remove': {
          const them = String(m.uid || ''), p = this.person(them);
          if (!p || them === uid) return re({ error: 'That player was not found.' });
          const st = this.state(uid, them);
          if (m.t === 'ask' || m.t === 'accept') {
            if (st === 'friend' || st === 'asked') return re({ state: st });
            if (st === 'asks-me') {
              this.sql.exec(`DELETE FROM friends WHERE a = ? AND b = ?`, them, uid);
              this.sql.exec(`INSERT OR REPLACE INTO friends VALUES (?, ?, 'yes', ?), (?, ?, 'yes', ?)`, uid, them, Date.now(), them, uid, Date.now());
              this.act(uid, 'friend', them);
              this.push([them], { t: 'friends', news: shown + ' is your friend now.' }); this.push([uid], { t: 'friends' });
              re({ state: 'friend' }); return this.notify(them, 'yes', uid, shown);
            }
            if (m.t === 'accept') return re({ error: 'That friend request is gone.' });
            this.sql.exec(`INSERT OR REPLACE INTO friends VALUES (?, ?, 'ask', ?)`, uid, them, Date.now());
            this.push([them], { t: 'friends', news: shown + ' sent you a friend request.' });
            this.push([uid], { t: 'friends' });
            re({ state: 'asked' }); return this.notify(them, 'ask', uid, shown);
          }
          // decline a request, take back your own, or stop being friends
          this.sql.exec(`DELETE FROM friends WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)`, uid, them, them, uid);
          this.push([them, uid], { t: 'friends' });
          return re({ state: '' });
        }

        // your locked secret key (only your password opens it) and setting it up the first time
        case 'key': { const p = this.rows(`SELECT pub, box FROM people WHERE uid = ?`, uid)[0] || {}; return re({ pub: p.pub || '', box: p.box || '' }); }
        case 'key-set': {
          const pub = String(m.pub || ''), box = String(m.box || '');
          if (!/^[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{43}$/.test(pub) || box.length > 2000 || !/^\{"v":1,/.test(box)) return re({ error: 'That key could not be read.' });
          const p = this.rows(`SELECT pub, box FROM people WHERE uid = ?`, uid)[0];
          if (!p) return re({ error: 'Open the hub again first.' });
          if (p.pub) return re({ pub: p.pub, box: p.box }); // already made on another device: use that one
          this.sql.exec(`UPDATE people SET pub = ?, box = ? WHERE uid = ?`, pub, box, uid);
          return re({ pub, box });
        }
        // a friend's public key, to lock messages for them
        case 'pubkey': {
          const them = String(m.uid || '');
          if (this.state(uid, them) !== 'friend') return re({ error: 'You can only chat with friends.' });
          const p = this.rows(`SELECT pub FROM people WHERE uid = ?`, them)[0];
          return re({ pub: (p && p.pub) || '' });
        }
        // the messages of a chat ("all" = everyone, or a friend's uid), newest last
        case 'room': {
          const to = String(m.to || 'all');
          if (to !== 'all' && this.state(uid, to) !== 'friend') return re({ error: 'You can only chat with friends.' });
          return re({ msgs: this.history(roomOf(uid, to), +m.before || 9e18) });
        }
        case 'say': {
          const to = String(m.to || 'all'); let text = String(m.text || '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, MAX_TEXT);
          if (!text) return re({});
          if (to !== 'all' && this.state(uid, to) !== 'friend') return re({ error: 'You can only chat with friends.' });
          // the word filter looks at this player's last few messages here too, so a word split over messages is caught
          const room = roomOf(uid, to), recent = this.history(room, 9e18).filter(x => x.uid === uid && Date.now() - x.at < 120000).slice(-5);
          const f = filterText(text, recent);
          if (f.joined) for (const x of recent.slice(-f.joined)) if (this.removeMsg(room, x.id)) { if (to === 'all') this.everyone({ t: 'del', to: 'all', id: x.id }); else this.push([uid, to], { t: 'del', to: 'dm', id: x.id }); }
          text = f.text;
          const now = Date.now();
          const msg = { id: now * 1000 + (this.seq = (this.seq + 1) % 1000), uid, name: shown, admin: !!me.admin, owner, text, at: now };
          await this.add(roomOf(uid, to), msg);
          if (to === 'all') this.everyone({ t: 'msg', to: 'all', msg });
          else { this.push([to], { t: 'msg', to: uid, msg }); this.push([uid], { t: 'msg', to, msg }); }
          re({ id: msg.id });
          if (to !== 'all') await this.notify(to, 'msg', uid, shown);
          return;
        }
        // block: they can't friend you or message you, and you stop being friends; unblock undoes it
        case 'block': case 'unblock': {
          const them = String(m.uid || '');
          if (!this.person(them) || them === uid) return re({ error: 'That player was not found.' });
          if (m.t === 'block') { this.sql.exec(`INSERT OR REPLACE INTO blocks VALUES (?, ?, ?)`, uid, them, Date.now()); this.sql.exec(`DELETE FROM friends WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)`, uid, them, them, uid); this.push([them, uid], { t: 'friends' }); }
          else this.sql.exec(`DELETE FROM blocks WHERE a = ? AND b = ?`, uid, them);
          return re({ blocks: this.rows(`SELECT b FROM blocks WHERE a = ?`, uid).map(r => r.b) });
        }
        case 'blocks': {
          return re({ blocks: this.rows(`SELECT b FROM blocks WHERE a = ?`, uid).map(r => r.b), people: this.rows(`SELECT ${COLS} FROM blocks k JOIN people p ON p.uid = k.b WHERE k.a = ? ORDER BY p.low`, uid).map(p => this.card(p, uid)) });
        }
        // report a message (or a player): Outernautica and admins get it, with the messages around it, read from the chat itself
        case 'report': {
          const who = String(m.uid || ''), to = String(m.to || ''), id = +m.id || 0, why = String(m.why || '').slice(0, 500);
          if (!this.person(who) || who === uid) return re({ error: 'That player was not found.' });
          let text = '', context = [], room = '';
          if (id && to) {
            room = to === 'all' ? 'all' : roomOf(uid, to);
            if (to !== 'all' && this.state(uid, to) !== 'friend' && to !== who) return re({ error: 'That message was not found.' });
            const all = this.history(room, id + 1), hit = all.find(x => x.id === id);
            if (!hit || hit.uid !== who) return re({ error: 'That message was not found.' });
            text = hit.text; context = all.filter(x => x.id < id).slice(-6);
          } else context = this.history('all', 9e18).filter(x => x.uid === who).slice(-6);
          this.sql.exec(`INSERT INTO reports (at, by, who, room, msgid, text, context, why) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, Date.now(), uid, who, room, id, text, JSON.stringify(context.map(x => ({ name: x.name, uid: x.uid, text: x.text, at: x.at }))), why);
          re({ ok: true });
          const ads = this.rows(`SELECT uid FROM people WHERE low = ? AND nameok IS NOT 0`, OWNER).map(r => r.uid).filter(a => a !== uid);
          this.push(ads, { t: 'report' });
          for (const a of ads) await this.notify(a, 'report', uid, shown);
          return;
        }
        // ---------- bug reports and app ideas: any player sends them, only Outernautica reads them ----------
        case 'feedback-send': {
          const kind = m.kind === 'idea' ? 'idea' : m.kind === 'report' ? 'report' : 'bug', text = String(m.text || '').trim(), pic = String(m.pic || '');
          if (!text && !pic) return re({ error: 'Write what happened or what your idea is first.' });
          if (kind === 'report' && !String(m.who || '').trim()) return re({ error: 'Type who you are reporting.' });
          if (pic && !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(pic)) return re({ error: 'That picture can\'t be sent. Try another one.' });
          this.sql.exec(`INSERT INTO feedback (at, uid, kind, app, text, pic, device, who) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, Date.now(), uid, kind, kind === 'report' ? '' : String(m.app || '').slice(0, 40), text, pic, String(m.device || '').slice(0, 600), kind === 'report' ? String(m.who || '').trim().slice(0, 100) : null);
          re({ ok: true });
          const owners = this.rows(`SELECT uid FROM people WHERE low = ? AND nameok IS NOT 0`, OWNER).map(r => r.uid).filter(a => a !== uid);
          this.push(owners, { t: 'feedback' });
          for (const a of owners) await this.notify(a, kind === 'report' ? 'freport' : kind, uid, shown);
          return;
        }
        case 'feedback-mine': return re({ sent: this.rows(`SELECT id, at, kind, app, who, text, status, reply, rat FROM feedback WHERE uid = ? ORDER BY id DESC`, uid) });
        case 'feedback-list': {
          if (!owner) return re({ error: 'Only Outernautica can do that.' });
          const L = this.rows(`SELECT id, at, uid, kind, app, who, text, device, status, reply, rat, length(pic) > 0 AS haspic FROM feedback ORDER BY id DESC`);
          const cards = {}; for (const r of L) if (!(r.uid in cards)) cards[r.uid] = this.card(this.person(r.uid), uid);
          // opening the inbox tells players their message was seen
          if (!m.peek) this.sql.exec(`UPDATE feedback SET status = 'seen' WHERE status = 'new'`);
          return re({ list: L.map(r => Object.assign(r, { from: cards[r.uid], haspic: !!r.haspic })) });
        }
        case 'feedback-pic': { if (!owner) return re({ error: 'Only Outernautica can do that.' }); const r = this.rows(`SELECT pic FROM feedback WHERE id = ?`, +m.id || 0)[0]; return re({ pic: r ? r.pic : '' }); }
        case 'feedback-set': { if (!owner) return re({ error: 'Only Outernautica can do that.' }); this.sql.exec(`UPDATE feedback SET status = ? WHERE id = ?`, m.status === 'done' ? 'done' : 'seen', +m.id || 0); return re({}); }
        case 'feedback-del': { if (!owner) return re({ error: 'Only Outernautica can do that.' }); this.sql.exec(`DELETE FROM feedback WHERE id = ?`, +m.id || 0); return re({}); }
        case 'feedback-reply': {
          if (!owner) return re({ error: 'Only Outernautica can do that.' });
          const r = this.rows(`SELECT uid FROM feedback WHERE id = ?`, +m.id || 0)[0]; if (!r) return re({ error: 'That message is gone.' });
          const text = String(m.text || '').trim(); if (!text) return re({ error: 'Write an answer first.' });
          this.sql.exec(`UPDATE feedback SET reply = ?, rat = ?, status = CASE WHEN status = 'new' THEN 'seen' ELSE status END WHERE id = ?`, text, Date.now(), +m.id);
          re({});
          if (r.uid !== uid) { this.push([r.uid], { t: 'feedback-reply' }); await this.notify(r.uid, 'reply', uid, shown); }
          return;
        }
        // ---------- Outernautica and admins ----------
        case 'reports': {
          if (!mod) return re({ error: 'Only Outernautica and admins can do that.' });
          const L = this.rows(`SELECT * FROM reports WHERE done = 0 ORDER BY id DESC LIMIT 100`);
          const cards = {}; for (const r of L) for (const u of [r.by, r.who]) if (!cards[u]) cards[u] = this.card(this.person(u), uid);
          return re({ reports: L.map(r => ({ id: r.id, at: r.at, by: cards[r.by], who: cards[r.who], room: r.room === 'all' ? 'all' : r.room ? 'dm' : '', msgid: r.msgid, text: r.text, why: r.why, context: JSON.parse(r.context || '[]') })) });
        }
        case 'report-done': { if (!mod) return re({ error: 'Only Outernautica and admins can do that.' }); this.sql.exec(`UPDATE reports SET done = 1 WHERE id = ?`, +m.id || 0); return re({}); }
        case 'ban': case 'unban': {
          if (!mod) return re({ error: 'Only Outernautica and admins can do that.' });
          const them = String(m.uid || ''), p = this.person(them);
          if (!p) return re({ error: 'That player was not found.' });
          if (m.t === 'unban') {
            this.sql.exec(`DELETE FROM bans WHERE uid = ?`, them);
            // an appeal still waiting is answered by the unban
            this.sql.exec(`UPDATE appeals SET status = 'yes', rat = ?, by = ? WHERE uid = ? AND status = 'wait'`, Date.now(), uid, them);
            this.push([them], { t: 'unbanned' });
            return re({ banned: false });
          }
          if (p.admin || (p.nameok !== 0 && p.name.toLowerCase() === OWNER)) return re({ error: 'Admins can\'t be banned.' });
          this.sql.exec(`INSERT OR REPLACE INTO bans VALUES (?, ?, ?, ?)`, them, Date.now(), uid, String(m.why || '').slice(0, 500));
          this.sql.exec(`UPDATE reports SET done = 1 WHERE who = ?`, them);
          const n = m.wipe ? this.wipeAll(them) : 0;
          this.push([them], { t: 'banned' });
          return re({ banned: true, removed: n });
        }
        // a warning: the player sees it the next time the hub is open and must tap I understand
        case 'warn': {
          if (!mod) return re({ error: 'Only Outernautica and admins can do that.' });
          const them = String(m.uid || ''), p = this.person(them), why = String(m.why || '').trim().slice(0, 1000);
          if (!p || them === uid) return re({ error: 'That player was not found.' });
          if (p.admin || (p.nameok !== 0 && p.name.toLowerCase() === OWNER)) return re({ error: 'Admins can\'t be warned.' });
          if (!why) return re({ error: 'Write why you are warning them. They will see it.' });
          this.sql.exec(`INSERT INTO warns (at, uid, by, why) VALUES (?, ?, ?, ?)`, Date.now(), them, uid, why);
          re({ warns: this.warnList(them) });
          this.push([them], { t: 'warned' });
          return this.notify(them, 'warned', uid, shown);
        }
        case 'standing': return re(this.standing(uid));
        case 'warn-ok': { this.sql.exec(`UPDATE warns SET seen = ? WHERE id = ? AND uid = ? AND seen IS NULL`, Date.now(), +m.id || 0, uid); return re(this.standing(uid)); }
        // a banned player asks to be unbanned (one appeal waiting at a time); only Outernautica reads appeals, in the Inbox
        case 'appeal-send': {
          if (!this.isBanned(uid)) return re({ error: 'You are not banned.' });
          if (this.rows(`SELECT 1 FROM appeals WHERE uid = ? AND status = 'wait'`, uid).length) return re({ error: 'Your appeal is already waiting for Outernautica.' });
          const raw = String(m.text || '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, 5000);
          if (!raw) return re({ error: 'Write why you should be unbanned first.' });
          this.sql.exec(`INSERT INTO appeals (at, uid, text) VALUES (?, ?, ?)`, Date.now(), uid, filterText(raw).text);
          re(this.standing(uid));
          const owners = this.owners().filter(a => a !== uid);
          this.push(owners, { t: 'feedback' });
          for (const a of owners) await this.notify(a, 'appeal', uid, shown);
          return;
        }
        case 'appeal-list': {
          if (!owner) return re({ error: 'Only Outernautica can do that.' });
          const L = this.rows(`SELECT a.id, a.at, a.uid, a.text, a.status, a.reply, a.rat, b.at AS bat, b.why AS bwhy FROM appeals a LEFT JOIN bans b ON b.uid = a.uid ORDER BY a.id DESC`);
          const cards = {}; for (const r of L) if (!(r.uid in cards)) cards[r.uid] = this.card(this.person(r.uid), uid);
          return re({ list: L.map(r => Object.assign(r, { from: cards[r.uid] })) });
        }
        // Unban (yes) or Keep ban (no), with an answer the player sees if Outernautica writes one
        case 'appeal-decide': {
          if (!owner) return re({ error: 'Only Outernautica can do that.' });
          const a = this.rows(`SELECT uid FROM appeals WHERE id = ? AND status = 'wait'`, +m.id || 0)[0];
          if (!a) return re({ error: 'That appeal was already answered.' });
          const yes = !!m.yes, reply = String(m.reply || '').trim().slice(0, 5000);
          this.sql.exec(`UPDATE appeals SET status = ?, reply = ?, rat = ?, by = ? WHERE id = ?`, yes ? 'yes' : 'no', reply, Date.now(), uid, +m.id);
          if (yes) this.sql.exec(`DELETE FROM bans WHERE uid = ?`, a.uid);
          re({ ok: true });
          this.push([a.uid], { t: yes ? 'unbanned' : 'appeal' });
          return this.notify(a.uid, 'appealdone', uid, shown);
        }
        // Outernautica and admins can take a message out of the Everyone chat
        case 'delete': {
          if (!(owner || me.admin)) return re({ error: 'Only Outernautica and admins can do that.' });
          const id = +m.id || 0;
          if (this.removeMsg('all', id)) this.everyone({ t: 'del', to: 'all', id });
          return re({});
        }
      }
    } catch (e) { console.log('social', e && e.stack); return re({ error: 'Something went wrong. Try again.' }); }
  }
  async webSocketClose(ws, code) {
    try { ws.close(code === 1005 || code === 1006 ? 1000 : code, 'bye'); } catch (e) { }
    // their last hub closed: they aren't playing any more
    const me = ws.deserializeAttachment() || {};
    if (me.uid && !this.ctx.getWebSockets(me.uid).some(w => w !== ws && w.readyState === 1)) this.sql.exec(`UPDATE people SET here = '', hereat = ? WHERE uid = ? AND here != ''`, Date.now(), me.uid);
  }
  async webSocketError() { }
}
