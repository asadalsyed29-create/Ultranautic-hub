// Space Track Builder progress: your bag of parts and your track. Kept on the phone (IndexedDB, so a track of
// millions of parts still fits) and on the hub's server with your hub account (worker/social.js tracks-get /
// tracks-put, only ever your own), so any device you sign in on gets your track.
const Save = (() => {
  const DB = 'space-tracks', STORE = 'save', SERVER_MAX = 1800000; // one server row holds about 2 MB
  // slots (user, 2026-12-25 "give me multiple slots"): several tracks; the one in use lives in track, the others in slots[i].track
  const SLOTS = 20, B64 = /^[A-Za-z0-9+/=]*$/;
  const fresh = () => ({ v: 1, t: 0, bag: {}, track: '', uid: '', slot: 0, slots: [{ name: 'Track 1', track: '', n: 1 }] });
  function clean(o) {
    const s = fresh(); if (!o || typeof o !== 'object') return s;
    s.t = +o.t || 0; s.uid = typeof o.uid === 'string' ? o.uid : '';
    if (o.bag && typeof o.bag === 'object') for (const [k, n] of Object.entries(o.bag)) { const id = +k; if (Number.isInteger(id) && id > 0 && id < Parts.N && n > 0) s.bag[id] = Math.min(Parts.MAX, Math.floor(n)); }
    if (typeof o.track === 'string' && B64.test(o.track)) s.track = o.track;
    if (Array.isArray(o.slots) && o.slots.length) s.slots = o.slots.slice(0, SLOTS).map((x, i) => ({ name: String(x && x.name || 'Track ' + (i + 1)).slice(0, 24), track: x && typeof x.track === 'string' && B64.test(x.track) ? x.track : '', n: Math.max(1, +(x && x.n) || 1) }));
    s.slot = Math.max(0, Math.min(s.slots.length - 1, +o.slot || 0)); s.slots[s.slot].track = '';
    return s;
  }
  // a tiny IndexedDB wrapper (localStorage is too small for a big track)
  let dbp = null;
  function db() { if (!dbp) dbp = new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); return dbp; }
  async function idbGet() { try { const d = await db(); return await new Promise(res => { const q = d.transaction(STORE).objectStore(STORE).get('me'); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); } catch (e) { try { return JSON.parse(localStorage.getItem('tracks.save') || 'null'); } catch (e2) { return null; } } }
  async function idbPut(v) { try { const d = await db(); await new Promise((res, rej) => { const t = d.transaction(STORE, 'readwrite'); t.objectStore(STORE).put(v, 'me'); t.oncomplete = res; t.onerror = () => rej(t.error); }); } catch (e) { try { localStorage.setItem('tracks.save', JSON.stringify(v)); } catch (e2) { } } }

  let S = fresh(), timer = 0, ltimer = 0, status = '';
  function hubUser() { try { const A = window.parent !== window && window.parent.HubAccount; return A ? A.user() : Promise.resolve(null); } catch (e) { return Promise.resolve(null); } }
  async function call(what, body) {
    const u = await hubUser(); if (!u) throw new Error('signed out');
    const r = await fetch('../api/social/' + what, { method: 'POST', headers: { authorization: 'Bearer ' + await u.getIdToken(), 'content-type': 'application/json' }, body: JSON.stringify(body || {}), cache: 'no-store' });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Server error'); return { j, uid: u.uid };
  }
  // load: the phone's copy, then the server's if it is newer (or the phone's copy belongs to another account)
  async function load() {
    S = clean(await idbGet());
    try {
      const { j, uid } = await call('tracks-get');
      let srv = null; try { srv = j.data ? clean(JSON.parse(j.data)) : null; } catch (e) { }
      if (srv && (srv.t > S.t || (S.uid && S.uid !== uid))) S = srv;
      else if (S.uid && S.uid !== uid) S = fresh();
      S.uid = uid; status = 'Saved to your account';
      if (!srv || S.t > srv.t) push();
    } catch (e) { status = 'Saved on this device'; }
    await idbPut(S); return S;
  }
  function changed() { S.t = Date.now(); clearTimeout(ltimer); ltimer = setTimeout(() => idbPut(S), 400); clearTimeout(timer); timer = setTimeout(push, 3000); }
  async function push() {
    clearTimeout(timer); timer = 0; const data = JSON.stringify(S);
    if (data.length > SERVER_MAX) { status = 'Your track is too big for the account copy, it is saved on this device'; return; }
    try { await call('tracks-put', { data }); status = 'Saved to your account'; } catch (e) { status = 'Saved on this device'; }
  }
  const flush = () => { if (ltimer) { clearTimeout(ltimer); ltimer = 0; idbPut(S); } if (timer) push(); };
  addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  addEventListener('pagehide', flush);
  return { SLOTS, load, changed, push, get S() { return S; }, get status() { return status; } };
})();
