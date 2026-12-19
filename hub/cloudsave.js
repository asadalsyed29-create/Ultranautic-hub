// Cloud saves: keeps every save of the hub and its apps (Nautic Online, Carrier Night, NauticX games, Nautic Studio
// and Nautic Music projects, badges, mods...) on the player's account (worker/saves.js).
// Signing in on another phone, another browser or the Play Store app loads it all back.
// - On start and on sign-in: compare with the account and bring both sides up to date.
// - While the hub is open: send whatever changed every minute, and when the hub goes to the background.
// Left on the phone: the sign-in itself, locked-chat keys, notification settings, graphics settings,
// and big imported files (videos, sounds, fonts) in Nautic Studio and Nautic Music.
const HubCloud = (() => {
  const META = 'ultranautic.cloud';
  const SKIP = k => k === META || k === 'ultranautic.account' || k === 'ultranautic.push' || k === 'ultranautic.moved' ||
    k.startsWith('ultranautic.chatkey') || k.startsWith('firebase') || /^(buildx-gfx|buildx-device|buildx-split|funz\.gfx|funz\.engine|nautic\.detail)$/.test(k);
  // app projects kept in IndexedDB (only text, never imported media)
  const DBS = [
    { db: 'nautic-studio', v: 1, store: 'kv', text: true, make: d => { d.createObjectStore('kv'); d.createObjectStore('media'); } },
    { db: 'nautic-music', v: 1, store: 'songs', json: true, make: d => { d.createObjectStore('songs', { keyPath: 'id' }); d.createObjectStore('sounds', { keyPath: 'id' }); d.createObjectStore('meta'); } },
    { db: 'nautic-music', v: 1, store: 'meta', json: true }
  ];
  const BATCH = 3000000;
  let running = false, synced = false, lastFull = 0, uid = null;

  const hash = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36) + '.' + s.length.toString(36); };
  const loadMeta = () => { try { return JSON.parse(localStorage.getItem(META)) || null; } catch (e) { return null; } };
  const saveMeta = m => { try { localStorage.setItem(META, JSON.stringify(m)); } catch (e) { } };
  const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

  // ---------- IndexedDB, without ever making an app's database the wrong way ----------
  async function hasDB(name) { try { if (indexedDB.databases) return (await indexedDB.databases()).some(d => d.name === name); } catch (e) { } return null; }
  async function openDB(spec, make) {
    const have = await hasDB(spec.db);
    if (have === false && !make) return null;
    return new Promise(res => {
      let fresh = false; const r = indexedDB.open(spec.db, spec.v);
      r.onupgradeneeded = e => { fresh = true; if (e.oldVersion === 0 && make && spec.make) spec.make(r.result); else if (e.oldVersion === 0) { try { r.transaction.abort(); } catch (x) { } } };
      r.onsuccess = () => { const d = r.result; if (!d.objectStoreNames.contains(spec.store)) { d.close(); return res(null); } res(d); };
      r.onerror = () => res(null);
    });
  }
  const dbKey = (spec, key) => 'idb:' + spec.db + ':' + spec.store + ':' + JSON.stringify(key);
  const specOf = k => DBS.find(s => k.startsWith('idb:' + s.db + ':' + s.store + ':'));

  // everything to keep, as key -> text
  async function collect() {
    const out = new Map();
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && !SKIP(k)) out.set('ls:' + k, localStorage.getItem(k)); }
    for (const spec of DBS) {
      const d = await openDB(spec, false); if (!d) continue;
      try {
        const s = d.transaction(spec.store).objectStore(spec.store);
        const keys = await req(s.getAllKeys()), vals = await req(s.getAll());
        keys.forEach((key, i) => {
          const v = vals[i];
          if (spec.text) { if (typeof v === 'string') out.set(dbKey(spec, key), v); }
          else { try { const j = JSON.stringify(v); if (j !== undefined) out.set(dbKey(spec, key), j); } catch (e) { } }
        });
      } catch (e) { }
      d.close();
    }
    return out;
  }
  async function putLocal(k, v) {
    if (k.startsWith('ls:')) { try { v == null ? localStorage.removeItem(k.slice(3)) : localStorage.setItem(k.slice(3), v); } catch (e) { } return; }
    const spec = specOf(k); if (!spec) return;
    const key = JSON.parse(k.slice(('idb:' + spec.db + ':' + spec.store + ':').length));
    const d = await openDB(spec, v != null); if (!d) return;
    try {
      const s = d.transaction(spec.store, 'readwrite').objectStore(spec.store);
      if (v == null) await req(s.delete(key));
      else { const val = spec.json ? JSON.parse(v) : v; await req(s.keyPath == null ? s.put(val, key) : s.put(val)); }
    } catch (e) { }
    d.close();
  }

  // ---------- talking to the account ----------
  async function api(path, body) {
    const u = await HubAccount.user(); if (!u) throw new Error('signed out');
    const r = await fetch(new URL('api/save/' + path, location.href), { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + await u.getIdToken(), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
    if (!r.ok) throw new Error('save ' + r.status);
    return r.json();
  }
  async function upload(list, del, local, meta) {
    let items = [], size = 0;
    const flush = async (d) => {
      if (!items.length && !d.length) return;
      await api('put', { items, del: d });
      items.forEach(it => { meta.items[it.k] = { h: it.h }; }); d.forEach(k => { delete meta.items[k]; });
      items = []; size = 0;
    };
    for (const k of list) { const v = local.get(k); items.push({ k, v, h: hash(v), t: Date.now() }); size += v.length; if (size > BATCH) await flush([]); }
    await flush(del);
  }

  // full check: brings this phone and the account up to date in both directions
  async function full() {
    const acc = HubAccount.get(); if (!acc || !acc.uid) return false;
    let meta = loadMeta(); if (!meta || meta.uid !== acc.uid) meta = { uid: acc.uid, items: {} };
    const server = new Map((await api('list')).items.map(i => [i.k, i]));
    const local = await collect();
    const down = [], up = [], del = [], gone = [];
    for (const [k, s] of server) {
      const lv = local.get(k), lh = lv == null ? null : hash(lv), m = meta.items[k];
      if (lh === s.h) { meta.items[k] = { h: lh }; continue; }
      if (lv == null) { if (m && m.h === s.h) del.push(k); else down.push(k); continue; } // removed here since the last check, or new from another phone
      if (!m || lh === m.h) down.push(k); // never checked on this phone, or only changed on another phone: the account's copy wins
      else up.push(k); // changed here (if it changed on both, this phone wins)
    }
    for (const [k, v] of local) if (!server.has(k)) { const m = meta.items[k]; if (m && m.h === hash(v)) gone.push(k); else up.push(k); } // removed on another phone, or new here
    // bring down what's newer on the account
    for (let i = 0; i < down.length; i += 40) {
      const got = (await api('get', { keys: down.slice(i, i + 40) })).items || {};
      for (const k in got) { await putLocal(k, got[k].v); meta.items[k] = { h: got[k].h }; }
    }
    for (const k of gone) { await putLocal(k, null); delete meta.items[k]; }
    await upload(up, del, local, meta);
    saveMeta(meta);
    if (down.length || gone.length) changedHere();
    return true;
  }
  // quick send of what changed on this phone since the last check
  async function quick() {
    const meta = loadMeta(); if (!meta) return;
    const local = await collect(), up = [], del = [];
    for (const [k, v] of local) { const m = meta.items[k]; if (!m || m.h !== hash(v)) up.push(k); }
    for (const k in meta.items) if (!local.has(k)) del.push(k);
    if (up.length || del.length) { await upload(up, del, local, meta); saveMeta(meta); }
  }
  // saves came in from the account: an open app reloads so it doesn't keep (and save over them with) the old ones
  function changedHere() {
    document.querySelectorAll('#run iframe').forEach(f => { try { f.contentWindow.location.reload(); } catch (e) { f.src = f.src; } });
    dispatchEvent(new CustomEvent('hubcloud'));
  }

  async function sync(force) {
    const acc = HubAccount.get(); if (!acc || !acc.uid || running || !navigator.onLine) return;
    if (acc.uid !== uid) { uid = acc.uid; synced = false; }
    running = true;
    try {
      if (!synced || force || Date.now() - lastFull > 120000) { if (await full()) { synced = true; lastFull = Date.now(); } }
      else await quick();
    } catch (e) { } finally { running = false; }
  }

  addEventListener('hubaccount', () => sync());
  addEventListener('online', () => sync());
  document.addEventListener('visibilitychange', () => sync());
  addEventListener('pagehide', () => sync());
  setInterval(() => { if (!document.hidden) sync(); }, 60000);
  setTimeout(() => sync(), 1500);
  return { sync: () => sync(true) };
})();
