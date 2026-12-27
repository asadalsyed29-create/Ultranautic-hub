// UltraNautic Hub on Cloudflare: every file of the hub is served as it is (the "assets"),
// and /api/mods/... keeps mod review requests and the Mod Gallery in a Durable Object (free plan, SQLite inside).
// Who is asking is checked with the hub's Firebase sign-in token; only Outernautica can accept or decline.
import { DurableObject } from 'cloudflare:workers';
import TEST_MOD from './testmod.json';
export { SocialStore } from './social.js';
import { verifiedName } from './names.js';
import { filterText } from './filter.js';

const PROJECT = 'ultranautic-a5f48';
const OWNER = 'outernautica';
const MAX_DATA = 1500000, MAX_THUMB = 200000;
// the account that gets the Admin tag: the SHA-256 of its Google email (so the email itself isn't written here)
const ADMIN_HASHES = ['5b131c2a1a1ed5a049363e990c33e91da8e114c4c1ad0077f4c035019d205d9d'];
async function isAdmin(t) {
  if (!t || !t.email || t.email_verified !== true) return false;
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(t.email).trim().toLowerCase()));
  return ADMIN_HASHES.includes([...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join(''));
}

// ---------- checking a Firebase sign-in token ----------
let keys = null, keysUntil = 0;
async function googleKeys() {
  if (keys && Date.now() < keysUntil) return keys;
  const r = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
  const j = await r.json();
  const age = +((r.headers.get('cache-control') || '').match(/max-age=(\d+)/) || [0, 3600])[1];
  keys = {}; for (const k of j.keys || []) keys[k.kid] = k;
  keysUntil = Date.now() + age * 1000;
  return keys;
}
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
async function checkToken(tok) {
  const p = String(tok || '').split('.'); if (p.length !== 3) return null;
  let head, body; try { head = JSON.parse(new TextDecoder().decode(b64(p[0]))); body = JSON.parse(new TextDecoder().decode(b64(p[1]))); } catch (e) { return null; }
  if (head.alg !== 'RS256') return null;
  const now = Date.now() / 1000;
  if (body.aud !== PROJECT || body.iss !== 'https://securetoken.google.com/' + PROJECT || !body.sub || body.exp < now || body.iat > now + 300) return null;
  let jwk = (await googleKeys())[head.kid];
  if (!jwk) { keysUntil = 0; jwk = (await googleKeys())[head.kid]; } if (!jwk) return null;
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64(p[2]), new TextEncoder().encode(p[0] + '.' + p[1]));
  return ok ? body : null;
}
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    // the old separate UltraNautic Tools app is gone (every tool is in UltraNautic Hub): its download and update links stay blocked
    if (u.pathname.startsWith('/tools/') || /ultranautic-?tools/i.test(u.pathname)) return new Response('UltraNautic Tools is gone. Every tool is inside UltraNautic Hub, on the Tools tab.', { status: 410, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
    // chat, friends and profiles (worker/social.js); the live connection can't send headers, so its token comes as ?t=
    if (u.pathname.startsWith('/api/social/')) {
      // phone notifications: the push key and the notes a phone fetches with its own push address (no sign-in on a phone's helper)
      if (u.pathname === '/api/social/vapid' || u.pathname === '/api/social/inbox' || u.pathname === '/api/social/namekey' || u.pathname === '/api/social/fcm-setup') return env.SOCIAL.get(env.SOCIAL.idFromName('social')).fetch(new Request(u.origin + u.pathname, { method: req.method, body: req.method === 'POST' ? await req.text() : undefined }));
      let t = null; try { t = await checkToken((req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '') || u.searchParams.get('t')); } catch (e) { }
      if (!t) return json({ error: 'Your sign-in ran out. Sign in again.' }, 401);
      const h = new Headers(req.headers); h.set('x-uid', t.sub); h.set('x-admin', (await isAdmin(t)) ? '1' : '0');
      u.searchParams.delete('t');
      return env.SOCIAL.get(env.SOCIAL.idFromName('social')).fetch(new Request(u.toString(), { method: req.method, headers: h, body: req.method === 'POST' ? await req.text() : undefined }));
    }
    // moving a player's stuff from the browser into the Android app (no sign-in: saves exist before signing in)
    if (u.pathname.startsWith('/api/move/')) return env.SOCIAL.get(env.SOCIAL.idFromName('moves')).fetch(new Request(u.toString(), { method: req.method, body: req.method === 'POST' ? await req.arrayBuffer() : undefined }));
    if (!u.pathname.startsWith('/api/mods/')) return env.ASSETS.fetch(req);
    const h = new Headers();
    const auth = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    if (auth) {
      let uid = null; try { uid = (await checkToken(auth) || {}).sub || null; } catch (e) { }
      if (!uid) return json({ error: 'Your sign-in ran out. Sign in again.' }, 401);
      let name; try { name = await verifiedName(uid); } catch (e) { return json({ error: 'Could not check your account. Try again in a minute.' }, 503); }
      if (!name) return json({ error: 'Your account has no username yet.' }, 401);
      h.set('x-uid', uid); h.set('x-name', name); if (name.toLowerCase() === OWNER) h.set('x-owner', '1');
    }
    const stub = env.MODS.get(env.MODS.idFromName('mods'));
    return stub.fetch(new Request(u.toString(), { method: req.method, headers: h, body: req.method === 'POST' ? await req.text() : undefined }));
  }
};

// ---------- the one place where requests and the gallery are kept ----------
export class ModStore extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS requests (rid TEXT PRIMARY KEY, uid TEXT, by TEXT, mod_id TEXT, name TEXT, about TEXT, parts INTEGER, bots INTEGER, thumb TEXT, data TEXT, at INTEGER, status TEXT)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS gallery (id TEXT PRIMARY KEY, rid TEXT, uid TEXT, by TEXT, name TEXT, about TEXT, parts INTEGER, bots INTEGER, thumb TEXT, data TEXT, at INTEGER)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)`);
    // games made in BuildX that players publish to the hub: they wait for Outernautica's review like mods,
    // then everyone can play them. A game's data is kept in pieces (no size limit), by key 'r:<rid>' or 'g:<id>'.
    this.sql.exec(`CREATE TABLE IF NOT EXISTS greqs (rid TEXT PRIMARY KEY, uid TEXT, by TEXT, game_id TEXT, name TEXT, about TEXT, icon TEXT, parts INTEGER, bots INTEGER, at INTEGER, status TEXT)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS games (id TEXT PRIMARY KEY, uid TEXT, by TEXT, name TEXT, about TEXT, icon TEXT, parts INTEGER, bots INTEGER, at INTEGER, plays INTEGER DEFAULT 0)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS gdata (k TEXT, n INTEGER, part TEXT, PRIMARY KEY (k, n)) WITHOUT ROWID`);
    // likes (one per player per game) and comments on published games
    this.sql.exec(`CREATE TABLE IF NOT EXISTS glikes (gid TEXT, uid TEXT, at INTEGER, PRIMARY KEY (gid, uid)) WITHOUT ROWID`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS gcomments (cid TEXT PRIMARY KEY, gid TEXT, uid TEXT, by TEXT, text TEXT, at INTEGER)`);
    this.sql.exec(`CREATE INDEX IF NOT EXISTS gcomments_gid ON gcomments (gid, at)`);
    // Browse Models: models players publish from BuildX, the mod editor or Studio Prism. Like games, they wait for
    // Outernautica's review first. A model's data (its parts, names and code) is kept in gdata by key 'mr:<rid>' or 'm:<id>'.
    this.sql.exec(`CREATE TABLE IF NOT EXISTS mreqs (rid TEXT PRIMARY KEY, uid TEXT, by TEXT, model_id TEXT, name TEXT, about TEXT, thumb TEXT, parts INTEGER, scripts INTEGER, src TEXT, at INTEGER, status TEXT)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS models (id TEXT PRIMARY KEY, uid TEXT, by TEXT, name TEXT, about TEXT, thumb TEXT, parts INTEGER, scripts INTEGER, src TEXT, at INTEGER, uses INTEGER DEFAULT 0)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS mlikes (mid TEXT, uid TEXT, at INTEGER, PRIMARY KEY (mid, uid)) WITHOUT ROWID`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS mcomments (cid TEXT PRIMARY KEY, mid TEXT, uid TEXT, by TEXT, text TEXT, at INTEGER)`);
    this.sql.exec(`CREATE INDEX IF NOT EXISTS mcomments_mid ON mcomments (mid, at)`);
    // Assets (was Browse Models): each entry has a kind: model, anim (a model with part animations), image, gui or code
    for (const t of ['mreqs', 'models']) if (!this.rows(`PRAGMA table_info(${t})`).some(c => c.name === 'kind')) this.sql.exec(`ALTER TABLE ${t} ADD COLUMN kind TEXT DEFAULT 'model'`);
    // models sent before kinds existed: the ones with part animations are animated models (checked once)
    if (!this.rows(`SELECT v FROM meta WHERE k = 'kinds1'`).length) {
      for (const r of this.rows(`SELECT id FROM models WHERE kind IS NULL OR kind = 'model'`)) if (this.animData(this.getData('m:' + r.id))) this.sql.exec(`UPDATE models SET kind = 'anim' WHERE id = ?`, r.id);
      for (const r of this.rows(`SELECT rid FROM mreqs WHERE status = 'wait' AND (kind IS NULL OR kind = 'model')`)) if (this.animData(this.getData('mr:' + r.rid))) this.sql.exec(`UPDATE mreqs SET kind = 'anim' WHERE rid = ?`, r.rid);
      this.sql.exec(`INSERT OR REPLACE INTO meta VALUES ('kinds1', '1')`);
    }
    // one test request, made once, so Outernautica can try accepting a mod
    // (bump SEED to send the test request again)
    const SEED = 'seeded2';
    if (!this.rows(`SELECT v FROM meta WHERE k = ?`, SEED).length) {
      this.sql.exec(`INSERT OR REPLACE INTO requests VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'wait')`, 'rtest1', 'test', 'Test player', 'gtest1', 'Lookout Tower (test)',
        'A test request: a small wooden lookout tower with a lamp on top, next to the spawn. Accept it to see it in the Mod Gallery.', TEST_MOD.S.items.filter(o => o.cls === 'Part').length, 0, '', JSON.stringify(TEST_MOD), Date.now());
      this.sql.exec(`INSERT OR REPLACE INTO meta VALUES (?, '1')`, SEED);
    }
    this.last = new Map();
  }
  rows(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  animData(data) { try { const d = JSON.parse(data); return !!(d && d.spec && Array.isArray(d.spec.anims) && d.spec.anims.length); } catch (e) { return false; } }
  // a player banned from the hub (worker/social.js keeps the bans) can't send mods or games, like or comment
  async banned(uid) { try { return await this.env.SOCIAL.get(this.env.SOCIAL.idFromName('social')).isBanned(uid); } catch (e) { return false; } }
  // kept here for SocialStore's one-time friend-chat rescue (2026-12-18); only callable from the Worker's own code
  rescueGet() { this.sql.exec(`CREATE TABLE IF NOT EXISTS rescue (k TEXT PRIMARY KEY, v TEXT)`); const r = this.rows(`SELECT v FROM rescue WHERE k = 'state'`)[0]; return r ? JSON.parse(r.v) : {}; }
  rescueSet(st) { this.sql.exec(`CREATE TABLE IF NOT EXISTS rescue (k TEXT PRIMARY KEY, v TEXT)`); this.sql.exec(`INSERT OR REPLACE INTO rescue VALUES ('state', ?)`, JSON.stringify(st)); }
  rescuePut(L) { this.sql.exec(`CREATE TABLE IF NOT EXISTS rescue_rows (room TEXT, last INTEGER, first INTEGER, msgs TEXT, PRIMARY KEY (room, last))`); for (const b of L) this.sql.exec(`INSERT OR REPLACE INTO rescue_rows VALUES (?, ?, ?, ?)`, b.room, b.last, b.first, b.msgs); }
  rescueTake() { this.sql.exec(`CREATE TABLE IF NOT EXISTS rescue_rows (room TEXT, last INTEGER, first INTEGER, msgs TEXT, PRIMARY KEY (room, last))`); const L = this.rows(`SELECT room, last, first, msgs FROM rescue_rows`); return L; }

  putData(k, data) { this.sql.exec(`DELETE FROM gdata WHERE k = ?`, k); for (let i = 0, n = 0; i < data.length; i += 900000, n++) this.sql.exec(`INSERT INTO gdata VALUES (?, ?, ?)`, k, n, data.slice(i, i + 900000)); }
  getData(k) { return this.rows(`SELECT part FROM gdata WHERE k = ? ORDER BY n`, k).map(r => r.part).join(''); }
  moveData(from, to) { this.sql.exec(`DELETE FROM gdata WHERE k = ?`, to); this.sql.exec(`UPDATE gdata SET k = ? WHERE k = ?`, to, from); }
  // everything about published games: /api/mods/games/...
  async games(req, u, path, b, uid, by, owner) {
    const [, what, id] = path, G = 'id, uid, by, name, about, icon, parts, bots, at, plays';
    const LC = `(SELECT COUNT(*) FROM glikes WHERE gid = games.id) AS likes, (SELECT COUNT(*) FROM gcomments WHERE gid = games.id) AS comments`;
    if (req.method === 'GET' && !what) return json({ games: this.rows(`SELECT ${G}, ${LC} FROM games ORDER BY at DESC`) });
    // a game's likes and comments (newest first); signed in, it also says if you liked it
    if (req.method === 'GET' && what === 'talk' && id) {
      if (!this.rows(`SELECT 1 FROM games WHERE id = ?`, id).length) return json({ error: 'That game is not in the hub any more.' }, 404);
      return json({ likes: this.rows(`SELECT COUNT(*) AS n FROM glikes WHERE gid = ?`, id)[0].n, liked: !!uid && this.rows(`SELECT 1 FROM glikes WHERE gid = ? AND uid = ?`, id, uid).length > 0,
        comments: this.rows(`SELECT cid, uid, by, text, at FROM gcomments WHERE gid = ? ORDER BY at DESC`, id) });
    }
    if (req.method === 'GET' && what === 'one' && id) { const r = this.rows(`SELECT ${G} FROM games WHERE id = ?`, id)[0]; return r ? json(Object.assign(r, { data: this.getData('g:' + id) })) : json({ error: 'That game is not in the hub any more.' }, 404); }
    if (req.method === 'POST' && what === 'play') { this.sql.exec(`UPDATE games SET plays = plays + 1 WHERE id = ?`, String(b.id || '')); return json({ ok: true }); }
    if (!uid) return json({ error: 'Sign in first.' }, 401);
    if (req.method === 'POST' && ['send', 'like', 'comment'].includes(what) && await this.banned(uid)) return json({ error: 'You are banned from UltraNautic Hub.' }, 403);
    if (req.method === 'POST' && what === 'send') {
      const gameId = String(b.id || '').slice(0, 40), name = String(b.name || '').trim().slice(0, 60), about = String(b.about || '').trim().slice(0, 500);
      const data = typeof b.data === 'string' ? b.data : '', icon = typeof b.icon === 'string' && /^data:image\/(png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(b.icon) ? b.icon : '';
      if (!gameId || !name || !data) return json({ error: 'Save the game in My Games first.' }, 400);
      if (!icon) return json({ error: 'Pick an icon for your game first.' }, 400);
      try { const d = JSON.parse(data); if (!d || !d.S || !Array.isArray(d.S.items)) throw 0; } catch (e) { return json({ error: 'This game could not be read.' }, 400); }
      const old = this.rows(`SELECT rid FROM greqs WHERE uid = ? AND game_id = ? AND status = 'wait'`, uid, gameId)[0];
      const rid = old ? old.rid : 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      this.sql.exec(`INSERT OR REPLACE INTO greqs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'wait')`, rid, uid, by, gameId, name, about, icon, b.parts | 0, b.bots | 0, Date.now());
      this.putData('r:' + rid, data);
      return json({ ok: true, rid, again: !!old });
    }
    if (req.method === 'GET' && what === 'mine') return json({ sent: this.rows(`SELECT game_id, status, at FROM greqs WHERE uid = ? ORDER BY at`, uid) });
    if (req.method === 'POST' && (what === 'like' || what === 'comment')) {
      const gid = String(b.id || ''), g = this.rows(`SELECT uid FROM games WHERE id = ?`, gid)[0];
      if (!g) return json({ error: 'That game is not in the hub any more.' }, 404);
      if (what === 'like') {
        if (b.on) this.sql.exec(`INSERT OR IGNORE INTO glikes VALUES (?, ?, ?)`, gid, uid, Date.now()); else this.sql.exec(`DELETE FROM glikes WHERE gid = ? AND uid = ?`, gid, uid);
        return json({ ok: true, liked: !!b.on, likes: this.rows(`SELECT COUNT(*) AS n FROM glikes WHERE gid = ?`, gid)[0].n });
      }
      const raw = String(b.text || '').replace(/\r/g, '').trim();
      if (!raw) return json({ error: 'Write something first.' }, 400);
      const c = { cid: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), uid, by, text: filterText(raw).text, at: Date.now() };
      this.sql.exec(`INSERT INTO gcomments VALUES (?, ?, ?, ?, ?, ?)`, c.cid, gid, c.uid, c.by, c.text, c.at);
      return json({ ok: true, comment: c });
    }
    // a comment can be taken down by the one who wrote it, the game's maker, or Outernautica
    if (req.method === 'POST' && what === 'uncomment') {
      const c = this.rows(`SELECT gcomments.uid, games.uid AS maker FROM gcomments LEFT JOIN games ON games.id = gcomments.gid WHERE cid = ?`, String(b.cid || ''))[0];
      if (!c) return json({ ok: true });
      if (!owner && c.uid !== uid && c.maker !== uid) return json({ error: 'You can only delete your own comments, or comments on your game.' }, 403);
      this.sql.exec(`DELETE FROM gcomments WHERE cid = ?`, String(b.cid));
      return json({ ok: true });
    }
    if (!owner) return json({ error: 'Only Outernautica can do that.' }, 403);
    if (req.method === 'GET' && what === 'requests' && !id) return json({ requests: this.rows(`SELECT rid, by, game_id, name, about, icon, parts, bots, at FROM greqs WHERE status = 'wait' ORDER BY at`) });
    // Outernautica's Open in editor: a published game's data for a look-only copy in BuildX (no play counted)
    if (req.method === 'GET' && what === 'edit' && id) { const r = this.rows(`SELECT ${G} FROM games WHERE id = ?`, id)[0]; return r ? json(Object.assign(r, { data: this.getData('g:' + id) })) : json({ error: 'That game is not in the hub any more.' }, 404); }
    if (req.method === 'GET' && what === 'requests') { const r = this.rows(`SELECT rid, by, name, about, icon, at FROM greqs WHERE rid = ?`, id)[0]; return r ? json(Object.assign(r, { data: this.getData('r:' + id) })) : json({ error: 'That request is gone.' }, 404); }
    if (req.method === 'POST' && (what === 'accept' || what === 'decline')) {
      const r = this.rows(`SELECT * FROM greqs WHERE rid = ? AND status = 'wait'`, String(b.rid || ''))[0];
      if (!r) return json({ error: 'That request is gone.' }, 404);
      if (what === 'accept') {
        // one hub entry per game: a newer version replaces it and keeps its plays
        const gid = 'p_' + r.uid.slice(0, 10) + '_' + r.game_id, had = this.rows(`SELECT plays FROM games WHERE id = ?`, gid)[0];
        this.sql.exec(`INSERT OR REPLACE INTO games VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, gid, r.uid, r.by, r.name, r.about, r.icon, r.parts, r.bots, Date.now(), had ? had.plays : 0);
        this.moveData('r:' + r.rid, 'g:' + gid);
        this.sql.exec(`UPDATE greqs SET status = 'yes', icon = '' WHERE rid = ?`, r.rid);
        return json({ ok: true, id: gid });
      }
      this.sql.exec(`DELETE FROM gdata WHERE k = ?`, 'r:' + r.rid);
      this.sql.exec(`UPDATE greqs SET status = 'no', icon = '' WHERE rid = ?`, r.rid);
      return json({ ok: true });
    }
    if (req.method === 'POST' && what === 'remove') { const g = String(b.id || ''); this.sql.exec(`DELETE FROM games WHERE id = ?`, g); this.sql.exec(`DELETE FROM gdata WHERE k = ?`, 'g:' + g); this.sql.exec(`DELETE FROM glikes WHERE gid = ?`, g); this.sql.exec(`DELETE FROM gcomments WHERE gid = ?`, g); return json({ ok: true }); }
    return json({ error: 'Not found' }, 404);
  }

  // everything about Browse Models: /api/mods/models/...
  async models(req, u, path, b, uid, by, owner) {
    const [, what, id] = path, G = 'id, uid, by, name, about, thumb, parts, scripts, src, at, uses, kind';
    const LC = `(SELECT COUNT(*) FROM mlikes WHERE mid = models.id) AS likes, (SELECT COUNT(*) FROM mcomments WHERE mid = models.id) AS comments`;
    const gone = () => json({ error: 'That is not in Assets any more.' }, 404);
    if (req.method === 'GET' && !what) return json({ models: this.rows(`SELECT ${G}, ${LC} FROM models ORDER BY at DESC`) });
    if (req.method === 'GET' && what === 'talk' && id) {
      if (!this.rows(`SELECT 1 FROM models WHERE id = ?`, id).length) return gone();
      return json({ likes: this.rows(`SELECT COUNT(*) AS n FROM mlikes WHERE mid = ?`, id)[0].n, liked: !!uid && this.rows(`SELECT 1 FROM mlikes WHERE mid = ? AND uid = ?`, id, uid).length > 0,
        comments: this.rows(`SELECT cid, uid, by, text, at FROM mcomments WHERE mid = ? ORDER BY at DESC`, id) });
    }
    if (req.method === 'GET' && what === 'one' && id) { const r = this.rows(`SELECT ${G} FROM models WHERE id = ?`, id)[0]; return r ? json(Object.assign(r, { data: this.getData('m:' + id) })) : gone(); }
    if (req.method === 'POST' && what === 'use') { this.sql.exec(`UPDATE models SET uses = uses + 1 WHERE id = ?`, String(b.id || '')); return json({ ok: true }); }
    if (!uid) return json({ error: 'Sign in first.' }, 401);
    if (req.method === 'POST' && ['send', 'like', 'comment'].includes(what) && await this.banned(uid)) return json({ error: 'You are banned from UltraNautic Hub.' }, 403);
    if (req.method === 'POST' && what === 'send') {
      const modelId = String(b.id || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40), name = String(b.name || '').trim().slice(0, 60), about = String(b.about || '').trim().slice(0, 500);
      const data = typeof b.data === 'string' ? b.data : '', thumb = typeof b.thumb === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(b.thumb) && b.thumb.length <= MAX_THUMB ? b.thumb : '';
      const src = ['buildx', 'mod', 'studio', 'hub'].includes(b.src) ? b.src : 'buildx';
      if (!modelId || !name || !data) return json({ error: 'Give it a name first.' }, 400);
      if (data.length > MAX_DATA * 6) return json({ error: 'This is too big to send.' }, 400);
      // parts = parts (models), things on screen (GUIs) or lines (code); scripts = parts with code
      let parts = 0, scripts = 0, kind = 'model';
      try {
        const d = JSON.parse(data); if (!d) throw 0;
        if (d.kind === 'image') { if (typeof d.image !== 'string' || !/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(d.image)) throw 0; kind = 'image'; parts = 1; }
        else if (d.kind === 'gui') { if (!d.gui || !Array.isArray(d.gui.els)) throw 0; kind = 'gui'; parts = d.gui.els.length; scripts = d.gui.els.filter(e => e && e.code && String(e.code).trim()).length; }
        else if (d.kind === 'sound') { if (typeof d.sound !== 'string' || !/^data:audio\/(mpeg|mp3|wav|x-wav|wave|ogg|webm|mp4|aac|x-m4a|m4a|flac);base64,[A-Za-z0-9+/=]+$/.test(d.sound)) throw 0; kind = 'sound'; parts = Math.max(1, Math.round(+d.dur || 1)); }
        else if (d.kind === 'code') { if (typeof d.code !== 'string' || !d.code.trim()) throw 0; kind = 'code'; parts = d.code.split('\n').filter(l => l.trim()).length; scripts = 1; }
        else {
          if (!d.spec || !['Model', 'Part'].includes(d.spec.cls)) throw 0;
          const walk = (o, depth) => { if (!o || depth > 40) throw 0; if (o.code && String(o.code).trim()) scripts++; if (o.cls === 'Model') (o.parts || []).forEach(k => walk(k, depth + 1)); else parts++; };
          walk(d.spec, 0); if (Array.isArray(d.spec.anims) && d.spec.anims.length) kind = 'anim';
        }
      } catch (e) { return json({ error: 'This could not be read.' }, 400); }
      if (!parts) return json({ error: kind === 'gui' ? 'This GUI is empty.' : 'This model has no parts.' }, 400);
      const old = this.rows(`SELECT rid FROM mreqs WHERE uid = ? AND model_id = ? AND status = 'wait'`, uid, modelId)[0];
      const rid = old ? old.rid : 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      this.sql.exec(`INSERT OR REPLACE INTO mreqs (rid, uid, by, model_id, name, about, thumb, parts, scripts, src, at, status, kind) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'wait', ?)`, rid, uid, by, modelId, name, about, thumb, parts, scripts, src, Date.now(), kind);
      this.putData('mr:' + rid, data);
      return json({ ok: true, rid, again: !!old });
    }
    if (req.method === 'GET' && what === 'mine') return json({ sent: this.rows(`SELECT model_id, name, status, at FROM mreqs WHERE uid = ? ORDER BY at`, uid) });
    if (req.method === 'POST' && (what === 'like' || what === 'comment')) {
      const mid = String(b.id || ''); if (!this.rows(`SELECT 1 FROM models WHERE id = ?`, mid).length) return gone();
      if (what === 'like') {
        if (b.on) this.sql.exec(`INSERT OR IGNORE INTO mlikes VALUES (?, ?, ?)`, mid, uid, Date.now()); else this.sql.exec(`DELETE FROM mlikes WHERE mid = ? AND uid = ?`, mid, uid);
        return json({ ok: true, liked: !!b.on, likes: this.rows(`SELECT COUNT(*) AS n FROM mlikes WHERE mid = ?`, mid)[0].n });
      }
      const raw = String(b.text || '').replace(/\r/g, '').trim().slice(0, 1000);
      if (!raw) return json({ error: 'Write something first.' }, 400);
      const c = { cid: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), uid, by, text: filterText(raw).text, at: Date.now() };
      this.sql.exec(`INSERT INTO mcomments VALUES (?, ?, ?, ?, ?, ?)`, c.cid, mid, c.uid, c.by, c.text, c.at);
      return json({ ok: true, comment: c });
    }
    // a comment can be taken down by the one who wrote it, the model's maker, or Outernautica
    if (req.method === 'POST' && what === 'uncomment') {
      const c = this.rows(`SELECT mcomments.uid, models.uid AS maker FROM mcomments LEFT JOIN models ON models.id = mcomments.mid WHERE cid = ?`, String(b.cid || ''))[0];
      if (!c) return json({ ok: true });
      if (!owner && c.uid !== uid && c.maker !== uid) return json({ error: 'You can only delete your own comments, or comments on your model.' }, 403);
      this.sql.exec(`DELETE FROM mcomments WHERE cid = ?`, String(b.cid));
      return json({ ok: true });
    }
    // the maker (or Outernautica) can take a model out of Browse Models
    if (req.method === 'POST' && what === 'remove') {
      const mid = String(b.id || ''), m = this.rows(`SELECT uid FROM models WHERE id = ?`, mid)[0];
      if (!m) return json({ ok: true });
      if (!owner && m.uid !== uid) return json({ error: 'Only the maker or Outernautica can take this down.' }, 403);
      this.sql.exec(`DELETE FROM models WHERE id = ?`, mid); this.sql.exec(`DELETE FROM gdata WHERE k = ?`, 'm:' + mid); this.sql.exec(`DELETE FROM mlikes WHERE mid = ?`, mid); this.sql.exec(`DELETE FROM mcomments WHERE mid = ?`, mid);
      return json({ ok: true });
    }
    if (!owner) return json({ error: 'Only Outernautica can do that.' }, 403);
    if (req.method === 'GET' && what === 'requests' && !id) return json({ requests: this.rows(`SELECT rid, uid, by, model_id, name, about, thumb, parts, scripts, src, at, kind FROM mreqs WHERE status = 'wait' ORDER BY at`) });
    if (req.method === 'GET' && what === 'requests') { const r = this.rows(`SELECT rid, uid, by, name, about, thumb, parts, scripts, src, at, kind FROM mreqs WHERE rid = ?`, id)[0]; return r ? json(Object.assign(r, { data: this.getData('mr:' + id) })) : json({ error: 'That request is gone.' }, 404); }
    if (req.method === 'POST' && (what === 'accept' || what === 'decline')) {
      const r = this.rows(`SELECT * FROM mreqs WHERE rid = ? AND status = 'wait'`, String(b.rid || ''))[0];
      if (!r) return json({ error: 'That request is gone.' }, 404);
      if (what === 'accept') {
        // one entry per model: a newer version replaces it and keeps its uses
        const mid = 'm_' + r.uid.slice(0, 10) + '_' + r.model_id, had = this.rows(`SELECT uses FROM models WHERE id = ?`, mid)[0];
        if ((!r.kind || r.kind === 'model') && this.animData(this.getData('mr:' + r.rid))) r.kind = 'anim';
        this.sql.exec(`INSERT OR REPLACE INTO models (id, uid, by, name, about, thumb, parts, scripts, src, at, uses, kind) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, mid, r.uid, r.by, r.name, r.about, r.thumb, r.parts, r.scripts, r.src, Date.now(), had ? had.uses : 0, r.kind || 'model');
        this.moveData('mr:' + r.rid, 'm:' + mid);
        this.sql.exec(`UPDATE mreqs SET status = 'yes', thumb = '' WHERE rid = ?`, r.rid);
        return json({ ok: true, id: mid });
      }
      this.sql.exec(`DELETE FROM gdata WHERE k = ?`, 'mr:' + r.rid);
      this.sql.exec(`UPDATE mreqs SET status = 'no', thumb = '' WHERE rid = ?`, r.rid);
      return json({ ok: true });
    }
    return json({ error: 'Not found' }, 404);
  }

  async fetch(req) {
    const u = new URL(req.url), path = u.pathname.replace(/^\/api\/mods\//, '').split('/');
    const uid = req.headers.get('x-uid'), by = req.headers.get('x-name'), owner = req.headers.get('x-owner') === '1';
    let b = {}; if (req.method === 'POST') { try { b = JSON.parse(await req.text() || '{}'); } catch (e) { return json({ error: 'Bad request' }, 400); } }
    const [what, id] = path;
    if (what === 'games') return this.games(req, u, path, b, uid, by, owner);
    if (what === 'models') return this.models(req, u, path, b, uid, by, owner);
    const LIST = 'id, by, name, about, parts, bots, thumb, at';

    // everyone: the Mod Gallery
    // ?uid= : only one player's accepted mods (their profile shows them)
    if (req.method === 'GET' && what === 'gallery' && !id && u.searchParams.get('uid')) return json({ mods: this.rows(`SELECT ${LIST} FROM gallery WHERE uid = ? ORDER BY at DESC`, u.searchParams.get('uid')) });
    if (req.method === 'GET' && what === 'gallery' && !id) return json({ mods: this.rows(`SELECT ${LIST} FROM gallery ORDER BY at DESC`) });
    if (req.method === 'GET' && what === 'gallery') { const r = this.rows(`SELECT ${LIST}, data FROM gallery WHERE id = ?`, id)[0]; return r ? json(r) : json({ error: 'That mod is not in the gallery any more.' }, 404); }

    if (!uid) return json({ error: 'Sign in first.' }, 401);

    // a player sends a mod to review
    if (req.method === 'POST' && what === 'send' && await this.banned(uid)) return json({ error: 'You are banned from UltraNautic Hub.' }, 403);
    if (req.method === 'POST' && what === 'send') {
      const modId = String(b.id || '').slice(0, 40), name = String(b.name || '').trim().slice(0, 60), about = String(b.about || '').trim().slice(0, 300);
      const data = typeof b.data === 'string' ? b.data : '', thumb = typeof b.thumb === 'string' && b.thumb.startsWith('data:image/') && b.thumb.length <= MAX_THUMB ? b.thumb : '';
      if (!modId || !name || !data) return json({ error: 'Save the mod in My Mods first.' }, 400);
      if (data.length > MAX_DATA) return json({ error: 'This mod is too big to send (the most is 1.5 MB).' }, 400);
      try { const d = JSON.parse(data); if (!d || !d.S || !Array.isArray(d.S.items)) throw 0; } catch (e) { return json({ error: 'This mod could not be read.' }, 400); }
      if (Date.now() - (this.last.get(uid) || 0) < 20000) return json({ error: 'Wait a few seconds before sending again.' }, 429);
      const old = this.rows(`SELECT rid FROM requests WHERE uid = ? AND mod_id = ? AND status = 'wait'`, uid, modId)[0];
      if (!old && this.rows(`SELECT COUNT(*) AS n FROM requests WHERE uid = ? AND status = 'wait'`, uid)[0].n >= 10) return json({ error: 'You already have 10 mods waiting for review.' }, 429);
      const rid = old ? old.rid : 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      this.sql.exec(`INSERT OR REPLACE INTO requests VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'wait')`, rid, uid, by, modId, name, about, b.parts | 0, b.bots | 0, thumb, data, Date.now());
      this.last.set(uid, Date.now());
      return json({ ok: true, rid, again: !!old });
    }
    // a player sees what happened to the mods they sent
    if (req.method === 'GET' && what === 'mine') return json({ sent: this.rows(`SELECT mod_id, status, at FROM requests WHERE uid = ? ORDER BY at`, uid) });

    // only Outernautica from here on
    if (!owner) return json({ error: 'Only Outernautica can do that.' }, 403);
    if (req.method === 'GET' && what === 'requests' && !id) return json({ requests: this.rows(`SELECT rid, by, mod_id, name, about, parts, bots, thumb, at FROM requests WHERE status = 'wait' ORDER BY at`) });
    if (req.method === 'GET' && what === 'requests') { const r = this.rows(`SELECT rid, by, name, about, parts, bots, data, at FROM requests WHERE rid = ?`, id)[0]; return r ? json(r) : json({ error: 'That request is gone.' }, 404); }
    if (req.method === 'POST' && (what === 'accept' || what === 'decline')) {
      const r = this.rows(`SELECT * FROM requests WHERE rid = ? AND status = 'wait'`, String(b.rid || ''))[0];
      if (!r) return json({ error: 'That request is gone.' }, 404);
      if (what === 'accept') {
        // one gallery entry per mod: sending a newer version replaces it
        const gid = 'g_' + r.uid.slice(0, 10) + '_' + r.mod_id;
        this.sql.exec(`INSERT OR REPLACE INTO gallery VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, gid, r.rid, r.uid, r.by, r.name, r.about, r.parts, r.bots, r.thumb, r.data, Date.now());
        this.sql.exec(`UPDATE requests SET status = 'yes', data = '', thumb = '' WHERE rid = ?`, r.rid);
        return json({ ok: true, id: gid });
      }
      this.sql.exec(`UPDATE requests SET status = 'no', data = '', thumb = '' WHERE rid = ?`, r.rid);
      return json({ ok: true });
    }
    if (req.method === 'POST' && what === 'remove') { this.sql.exec(`DELETE FROM gallery WHERE id = ?`, String(b.id || '')); return json({ ok: true }); }
    return json({ error: 'Not found' }, 404);
  }
}
