// My Games on every device: NauticX's My Games ('buildx-library') and the mod maker's mods ('nauticx-mod-library')
// are kept with your hub account by the hub's Cloudflare Worker (/api/mygames/, worker/mygames.js), so signing in on
// another phone or computer brings them back. No Firebase storage, no size cap.
// The hub syncs when it opens; NauticX (inside the hub) asks it to sync after every save, copy and delete.
// 'nauticx-cloud' on the device remembers which account it last synced with and the date of each game the account had,
// so a game deleted on one device is deleted everywhere, and a newer save always wins over an older one.
const HubMyGames = (() => {
  const API = new URL('api/mygames/', location.href).href;
  const LIBS = { games: 'buildx-library', mods: 'nauticx-mod-library' }, SK = 'nauticx-cloud';
  const getL = key => { try { const L = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(L) ? L : []; } catch (e) { return []; } };
  const putL = (key, L) => { try { localStorage.setItem(key, JSON.stringify(L)); return true; } catch (e) { return false; } };
  const state = () => { try { return JSON.parse(localStorage.getItem(SK) || 'null') || {}; } catch (e) { return {}; } };
  const putState = s => { try { localStorage.setItem(SK, JSON.stringify(s)); } catch (e) { } };
  let tok = null;
  async function call(path, body) {
    const r = await fetch(API + path, { method: 'POST', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify(body || {}), cache: 'no-store' });
    let j = {}; try { j = await r.json(); } catch (e) { }
    if (!r.ok) throw new Error(j.error || 'Could not reach your account.');
    return j;
  }
  const listeners = new Set();
  let status = { busy: false, full: false, error: '' };
  const tell = () => listeners.forEach(f => { try { f(status); } catch (e) { } });

  async function run() {
    const u = await HubAccount.user(); if (!u) return;
    tok = await u.getIdToken();
    let s = state();
    if (s.uid !== u.uid) {
      // another account used this device before: its games are safe in its own account, so take them off this device
      // (a game it never got to send up stays, and goes to this account)
      if (s.uid) for (const lib in LIBS) { const kn = s[lib] || {}, L = getL(LIBS[lib]), keep = L.filter(g => !g || kn[g.id] !== (g.date || 0)); if (keep.length !== L.length) putL(LIBS[lib], keep); }
      s = { uid: u.uid, games: {}, mods: {} }; putState(s);
    }
    const all = (await call('list')).games || [];
    let full = false;
    for (const lib in LIBS) {
      const key = LIBS[lib], kn = s[lib] || (s[lib] = {});
      const C = new Map(all.filter(c => c.lib === lib).map(c => [c.id, c]));
      // NauticX can save while this runs, so every change reads the device's list again right before writing it
      const apply = f => { const L = getL(key), L2 = f(L); return L2 ? putL(key, L2) : true; };
      // what the account has: deleted games, games saved on another device, newer copies
      for (const c of C.values()) {
        const g = getL(key).find(x => x.id === c.id);
        if (c.del) { apply(L => L.some(x => x.id === c.id && (x.date || 0) <= c.del) ? L.filter(x => !(x.id === c.id && (x.date || 0) <= c.del)) : null); delete kn[c.id]; continue; }
        if (g && (g.date || 0) >= c.date) continue;
        if (!g && kn[c.id] != null && c.date <= kn[c.id]) { // deleted on this device while it had no internet
          await call('del', { lib, id: c.id, date: Date.now() }).catch(() => { }); delete kn[c.id]; continue;
        }
        let j; try { j = await call('get', { lib, id: c.id }); } catch (e) { continue; }
        const ok = apply(L => {
          const n = { name: c.name, date: c.date, thumb: c.thumb, data: j.data, parts: c.parts, bots: c.bots }, i = L.findIndex(x => x.id === c.id);
          if (i < 0) return [Object.assign({ id: c.id }, n)].concat(L).sort((a, b) => (b.date || 0) - (a.date || 0));
          if ((L[i].date || 0) >= c.date) return null;
          L[i] = Object.assign({}, L[i], n); return L;
        });
        if (ok) kn[c.id] = c.date; else full = true; // this device has no room left for it
      }
      const L = getL(key);
      // what only this device has, or has newer: send it up
      for (const g of L) {
        if (!g || !g.id || !g.data) continue;
        const c = C.get(g.id), d = g.date || 0;
        if (c && (c.del ? c.del >= d : c.date >= d)) { if (!c.del) kn[g.id] = d; continue; }
        try { const r = await call('put', { lib, id: g.id, name: g.name, date: d, thumb: g.thumb || '', parts: g.parts | 0, bots: g.bots | 0, data: g.data }); if (!r.older) kn[g.id] = d; } catch (e) { }
      }
      putState(s);
    }
    status.full = full;
  }
  let busy = null, again = false;
  // sync now (or right after the one that is running)
  function sync() {
    if (busy) { again = true; return busy; }
    status.busy = true; status.error = ''; tell();
    busy = run().catch(e => { status.error = e.message || 'Could not reach your account.'; }).then(() => {
      busy = null; status.busy = false; tell();
      if (again) { again = false; return sync(); }
    });
    return busy;
  }
  function onChange(f) { listeners.add(f); f(status); return () => listeners.delete(f); }
  return { sync, onChange, get status() { return status; } };
})();
window.HubMyGames = HubMyGames;
