// My Games in NauticX, kept with each hub account so they show on every device the player signs in on.
// One Durable Object per account (idFromName('u:' + uid)), so nobody's games can mix with anyone else's
// and there is no shared size cap. A game's data is kept in pieces (a row holds about 2 MB), so any size fits.
// /api/mygames/list, /get, /put, /del (all POST, signed in; the Worker checks the sign-in and passes x-uid).
// lib is 'games' (NauticX's My Games) or 'mods' (the mod maker's library).
import { DurableObject } from 'cloudflare:workers';

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const LIBS = ['games', 'mods'];
const okId = s => typeof s === 'string' && /^[A-Za-z0-9_.-]{1,80}$/.test(s);

export class GameStore extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    // del = when the game was deleted (kept so other devices delete it too); date = when it was last saved
    this.sql.exec(`CREATE TABLE IF NOT EXISTS games (k TEXT PRIMARY KEY, lib TEXT, id TEXT, name TEXT, date INTEGER, thumb TEXT, parts INTEGER, bots INTEGER, del INTEGER DEFAULT 0, size INTEGER DEFAULT 0)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS gdata (k TEXT, n INTEGER, part TEXT, PRIMARY KEY (k, n)) WITHOUT ROWID`);
  }
  rows(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  async fetch(req) {
    if (!req.headers.get('x-uid')) return json({ error: 'Sign in first.' }, 401);
    if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);
    const what = new URL(req.url).pathname.replace(/^\/api\/mygames\//, '');
    let b = {}; try { b = JSON.parse(await req.text() || '{}'); } catch (e) { return json({ error: 'Bad request.' }, 400); }
    if (what === 'list') return json({ games: this.rows(`SELECT lib, id, name, date, thumb, parts, bots, del FROM games ORDER BY date DESC`) });
    const lib = LIBS.includes(b.lib) ? b.lib : null;
    if (!lib || !okId(b.id)) return json({ error: 'Bad game.' }, 400);
    const k = lib + ':' + b.id;
    if (what === 'get') {
      const g = this.rows(`SELECT name, date, del FROM games WHERE k = ?`, k)[0];
      if (!g || g.del) return json({ error: 'That game is not in your account.' }, 404);
      return json({ date: g.date, data: this.rows(`SELECT part FROM gdata WHERE k = ? ORDER BY n`, k).map(r => r.part).join('') });
    }
    const date = Math.max(0, Math.min(+b.date || 0, Date.now() + 86400000)); // a phone's clock can be a bit ahead, not years
    const cur = this.rows(`SELECT date, del FROM games WHERE k = ?`, k)[0];
    if (what === 'put') {
      const data = typeof b.data === 'string' ? b.data : '';
      try { const o = JSON.parse(data); if (!o || typeof o !== 'object') throw 0; } catch (e) { return json({ error: 'Bad game data.' }, 400); }
      // an older copy never replaces a newer one (two devices saving the same game)
      if (cur && Math.max(cur.date, cur.del || 0) > date) return json({ older: true, date: cur.date, del: cur.del || 0 });
      const thumb = typeof b.thumb === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]*$/.test(b.thumb) && b.thumb.length < 400000 ? b.thumb : '';
      this.sql.exec(`DELETE FROM gdata WHERE k = ?`, k);
      for (let i = 0, n = 0; i < data.length; i += 900000, n++) this.sql.exec(`INSERT INTO gdata VALUES (?, ?, ?)`, k, n, data.slice(i, i + 900000));
      this.sql.exec(`INSERT OR REPLACE INTO games (k, lib, id, name, date, thumb, parts, bots, del, size) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
        k, lib, b.id, String(b.name || 'My Game').slice(0, 100), date, thumb, b.parts | 0, b.bots | 0, data.length);
      return json({ ok: true, date });
    }
    if (what === 'del') {
      if (cur && cur.date > date) return json({ older: true, date: cur.date }); // saved again on another device after this delete
      this.sql.exec(`DELETE FROM gdata WHERE k = ?`, k);
      this.sql.exec(`INSERT OR REPLACE INTO games (k, lib, id, name, date, thumb, parts, bots, del, size) VALUES (?, ?, ?, '', 0, '', 0, 0, ?, 0)`, k, lib, b.id, date || Date.now());
      return json({ ok: true });
    }
    return json({ error: 'Not found' }, 404);
  }
}
