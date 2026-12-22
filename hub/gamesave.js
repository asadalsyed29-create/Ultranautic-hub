// Nautic Online progress backup. The game keeps everything on the phone (localStorage 'funz.*'): coins, items, quests,
// the look, the name. The hub copies those to the signed-in player's account on the hub's server (worker/social.js,
// table gamesaves) whenever they change, and puts them back on a new phone, after a reinstall or when the player signs
// in on a phone that has none. The game itself is not changed: it runs in the hub's frame and reads the phone as before.
const HubGameSave = (() => {
  // what is backed up. Not the owner's password ('pass'), the player's secret signing key ('idkey') or owner gadgets.
  const KEYS = ['name', 'inv', 'progress', 'skin', 'hat', 'gadget', 'color', 'color2', 'trail', 'look', 'spawn6'].map(k => 'funz.' + k);
  const META = 'ultranautic.gamesave'; // { uid: whose progress is on this phone, sig: what was last sent }
  const json = (s, d) => { try { const v = JSON.parse(s); return v == null ? d : v; } catch (e) { return d; } };
  const meta = () => json(localStorage.getItem(META), {});
  const setMeta = m => { try { localStorage.setItem(META, JSON.stringify(m)); } catch (e) { } };
  function collect() { const o = {}; for (const k of KEYS) { const v = localStorage.getItem(k); if (v != null) o[k] = v; } return o; }
  // how much someone has: coins, items and finished quests
  function amount(o) {
    const p = json(o['funz.progress'], {}) || {}, inv = json(o['funz.inv'], {}) || {};
    let n = (+p.coins || 0) + Object.keys(p.done || {}).length * 50 + Object.keys(p.own || {}).length * 20;
    for (const v of Object.values(inv)) n += +v || 0;
    return n;
  }
  function put(o) { for (const k of KEYS) { try { if (o[k] != null) localStorage.setItem(k, o[k]); else localStorage.removeItem(k); } catch (e) { } } }
  const gameOpen = () => !!document.querySelector('#run.on iframe[src^="online/"]');
  async function call(path, body) {
    const u = await HubAccount.user(); if (!u) return null;
    const r = await fetch('api/social/' + path, { method: 'POST', headers: { authorization: 'Bearer ' + await u.getIdToken(), 'content-type': 'application/json' }, body: JSON.stringify(body || {}), cache: 'no-store' });
    if (!r.ok) throw new Error('save ' + r.status);
    return r.json();
  }

  let checkedFor = null, busy = false;
  async function sync() {
    const a = HubAccount.get(); if (!a || !a.uid || busy) return;
    busy = true;
    try {
      // once per account: does the server have a save that should come onto this phone?
      if (checkedFor !== a.uid) {
        const s = await call('gamesave-get'); if (!s) return;
        if (gameOpen() && meta().uid === a.uid) { checkedFor = a.uid; } else { // never swap the save under a running game
        const m = meta(), local = collect(), theirs = s.data ? json(s.data, null) : null;
        if (theirs) {
          if (m.uid && m.uid !== a.uid) put(theirs); // another account's progress was on this phone: this account gets its own back
          else if (amount(theirs) > amount(local)) put(theirs); // a new phone, a reinstall, or less here than on the account
        }
        setMeta({ uid: a.uid, sig: theirs && m.uid !== a.uid ? JSON.stringify(theirs) : m.uid === a.uid ? m.sig : '' });
        checkedFor = a.uid; }
      }
      // then send it whenever it changed (an empty phone never wipes the account's save)
      const now = collect(), sig = JSON.stringify(now);
      if (sig !== meta().sig && amount(now) + Object.keys(now).length > 0) { await call('gamesave-put', { data: sig }); setMeta({ uid: a.uid, sig }); }
    } catch (e) { } finally { busy = false; }
  }
  let soon = 0;
  const later = () => { clearTimeout(soon); soon = setTimeout(sync, 3000); };
  addEventListener('storage', e => { if (e.key && KEYS.includes(e.key)) later(); }); // the game (in the hub's frame) saved something
  addEventListener('hubaccount', e => { const a = e.detail; if (!a || a.uid !== checkedFor) { checkedFor = null; later(); } });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') sync(); });
  setInterval(sync, 30000);
  setTimeout(sync, 2500);
  // before Nautic Online opens, make sure the account's save is on the phone (a few seconds at most)
  const beforeGame = () => checkedFor || !HubAccount.get() ? Promise.resolve() : Promise.race([sync(), new Promise(r => setTimeout(r, 4000))]);
  return { sync, beforeGame };
})();
