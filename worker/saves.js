// Cloud saves: every player's progress (the hub's and its apps' saves) kept on their account,
// so signing in on any phone, browser or the Play Store app brings it all back.
// One Durable Object per account (named by the Firebase uid), SQLite inside.
// A save is a list of items: key -> text, with the time it changed and a short fingerprint (h) made by the hub.
import { DurableObject } from 'cloudflare:workers';

const PART = 400000; // characters per stored piece (a SQLite row can hold up to 2 MB)
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export class SaveStore extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS items (k TEXT PRIMARY KEY, t INTEGER, h TEXT, n INTEGER, size INTEGER)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS parts (k TEXT, i INTEGER, v TEXT, PRIMARY KEY (k, i))`);
  }
  rows(q, ...a) { return [...this.sql.exec(q, ...a)]; }
  read(k) { return this.rows(`SELECT v FROM parts WHERE k = ? ORDER BY i`, k).map(r => r.v).join(''); }
  write(k, v, t, h) {
    this.sql.exec(`DELETE FROM parts WHERE k = ?`, k);
    let n = 0; for (let i = 0; i < v.length || i === 0; i += PART) this.sql.exec(`INSERT INTO parts VALUES (?, ?, ?)`, k, n++, v.slice(i, i + PART));
    this.sql.exec(`INSERT OR REPLACE INTO items VALUES (?, ?, ?, ?, ?)`, k, t, h, n, v.length);
  }
  async fetch(req) {
    const what = new URL(req.url).pathname.replace(/^\/api\/save\//, '');
    let b = {}; if (req.method === 'POST') { try { b = JSON.parse(await req.text() || '{}'); } catch (e) { return json({ error: 'Bad save.' }, 400); } }
    // what this account has saved: keys, times and fingerprints only
    if (what === 'list') return json({ items: this.rows(`SELECT k, t, h, size FROM items`) });
    // the saved text of some keys
    if (what === 'get' && req.method === 'POST') {
      const out = {}; for (const k of [].concat(b.keys || [])) { const r = this.rows(`SELECT t, h FROM items WHERE k = ?`, String(k))[0]; if (r) out[k] = { v: this.read(String(k)), t: r.t, h: r.h }; }
      return json({ items: out });
    }
    // save changed keys and forget removed ones
    if (what === 'put' && req.method === 'POST') {
      const now = Date.now();
      for (const it of [].concat(b.items || [])) {
        if (!it || typeof it.k !== 'string' || typeof it.v !== 'string' || !it.k) continue;
        this.write(it.k, it.v, Math.min(Number(it.t) || now, now), String(it.h || ''));
      }
      for (const k of [].concat(b.del || [])) { this.sql.exec(`DELETE FROM parts WHERE k = ?`, String(k)); this.sql.exec(`DELETE FROM items WHERE k = ?`, String(k)); }
      return json({ ok: true, at: now });
    }
    return json({ error: 'Not found' }, 404);
  }
}
