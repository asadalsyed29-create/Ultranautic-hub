// Space Fruit Garden progress: kept on the phone and on the hub's server with your hub account
// (worker/social.js garden-get / garden-put, only ever your own), so any device you sign in on gets your garden.
const Save = (() => {
  const KEY = 'garden.save.v1', BEDS = 12; // 12 beds on your plot
  const fresh = () => ({ v: 1, t: 0, pack: {}, beds: Array(BEDS).fill(null), comb: [], out: null, book: {}, fruits: {}, statues: {}, deco: [], drinks: {}, order: null, done: 0, secrets: {}, quests: {}, stats: {}, uid: '' });
  function clean(o) { // only keep what makes sense (a save from the server is checked the same way)
    const s = fresh(); if (!o || typeof o !== 'object') return s;
    s.t = +o.t || 0; s.uid = typeof o.uid === 'string' ? o.uid : '';
    if (o.pack && typeof o.pack === 'object') for (const [k, n] of Object.entries(o.pack)) if (Seeds.isKey(k) && n > 0) s.pack[k] = Math.min(1e6, Math.floor(n));
    if (Array.isArray(o.beds)) for (let i = BEDS; i < o.beds.length; i++) { const b = o.beds[i]; if (b && Seeds.isKey(b.k)) s.pack[b.k] = (s.pack[b.k] || 0) + 1; }
    if (Array.isArray(o.beds)) for (let i = 0; i < BEDS; i++) { const b = o.beds[i]; if (b && Seeds.isKey(b.k) && +b.at > 0) s.beds[i] = { k: b.k, at: +b.at, took: Math.max(0, Math.min(99, Math.floor(+b.took || 0))) }; }
    for (const f of ['fruits', 'statues']) if (o[f] && typeof o[f] === 'object') for (const [k, n] of Object.entries(o[f])) if (Seeds.isKey(k) && n > 0) s[f][k] = Math.min(1e6, Math.floor(n));
    if (Array.isArray(o.deco)) s.deco = o.deco.filter(d => d && Seeds.isKey(d.k) && isFinite(d.x) && isFinite(d.z)).slice(0, 40).map(d => ({ k: d.k, x: Math.max(-14, Math.min(14, +d.x)), z: Math.max(-14, Math.min(14, +d.z)), r: +d.r || 0, s: Math.max(0.5, Math.min(2.5, +d.s || 1)) }));
    if (o.drinks && typeof o.drinks === 'object') for (const [d, n] of Object.entries(o.drinks)) if (Drinks.isDrink(d) && n > 0) s.drinks[d] = Math.min(1e6, Math.floor(n));
    if (o.order && Seeds.isKey(o.order.k) && Array.isArray(o.order.p) && o.order.p.length >= 2 && o.order.p.every(Seeds.isBase) && Seeds.combine(o.order.p.map(String)) === o.order.k) s.order = { k: o.order.k, p: o.order.p.map(String), h: Math.max(0, Math.min(10, Math.floor(+o.order.h || 0))) };
    for (const f of ['secrets', 'quests']) if (o[f] && typeof o[f] === 'object') for (const k of Object.keys(o[f]).slice(0, 100)) if (/^[a-z0-9]{1,20}$/.test(k) && o[f][k]) s[f][k] = 1;
    if (o.stats && typeof o.stats === 'object') for (const k of ['blend', 'carve']) if (+o.stats[k] > 0) s.stats[k] = Math.min(1e6, Math.floor(+o.stats[k]));
    s.done = Math.max(0, Math.min(1e6, Math.floor(+o.done || 0)));
    if (typeof o.out === 'string' && Seeds.isKey(o.out)) s.out = o.out;
    if (Array.isArray(o.comb)) s.comb = o.comb.filter(Seeds.isKey).slice(0, 10);
    if (o.book && typeof o.book === 'object') for (const [k, b] of Object.entries(o.book)) if (Seeds.isKey(k) && b) s.book[k] = { n: Math.max(1, Math.floor(+b.n || 1)), t: +b.t || 0 };
    return s;
  }
  let S = fresh(), timer = 0, onChange = null, status = '';
  function local() { try { return clean(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { return fresh(); } }
  function hubUser() { try { const A = window.parent !== window && window.parent.HubAccount; return A ? A.user() : Promise.resolve(null); } catch (e) { return Promise.resolve(null); } }
  async function call(what, body) {
    const u = await hubUser(); if (!u) throw new Error('signed out');
    const r = await fetch('../api/social/' + what, { method: 'POST', headers: { authorization: 'Bearer ' + await u.getIdToken(), 'content-type': 'application/json' }, body: JSON.stringify(body || {}), cache: 'no-store' });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Server error'); return { j, uid: u.uid };
  }
  // load: the phone's copy, then the server's if it is newer (or the phone's copy belongs to another account)
  async function load() {
    S = local();
    try {
      const { j, uid } = await call('garden-get');
      let srv = null; try { srv = j.data ? clean(JSON.parse(j.data)) : null; } catch (e) { }
      if (srv && (srv.t > S.t || (S.uid && S.uid !== uid))) S = srv;
      else if (S.uid && S.uid !== uid) S = fresh();
      S.uid = uid; status = 'Saved to your account';
      if (!srv || S.t > srv.t) push();
    } catch (e) { status = 'Saved on this device'; }
    localStorage.setItem(KEY, JSON.stringify(S)); return S;
  }
  function changed() { S.t = Date.now(); localStorage.setItem(KEY, JSON.stringify(S)); clearTimeout(timer); timer = setTimeout(push, 2500); if (onChange) onChange(); }
  async function push() { clearTimeout(timer); timer = 0; try { await call('garden-put', { data: JSON.stringify(S) }); status = 'Saved to your account'; } catch (e) { status = 'Saved on this device'; } }
  addEventListener('visibilitychange', () => { if (document.hidden && timer) push(); });
  addEventListener('pagehide', () => { if (timer) push(); });
  return { load, changed, push, get S() { return S; }, get status() { return status; }, set onChange(f) { onChange = f; } };
})();
