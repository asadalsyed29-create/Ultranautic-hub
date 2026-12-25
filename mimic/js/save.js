// Mimic Planets progress: which mimics you've tamed, which seals you've cut, what you've found out, your upgrades,
// your base and your ship's fuel and paint. Kept on the phone (localStorage) and on the hub's server with your hub
// account (worker/social.js mimic-get / mimic-put, only ever your own), so any device you sign in on carries on.
const Save = (() => {
  const KEY = 'mimic.save.v1';
  const fresh = () => ({ v: 1, t: 0, uid: '', tamed: {}, seals: {}, known: {}, base: 'dock', fuel: 100, paint: '#d9682a', target: '', eaten: 0, intro: false });
  function clean(o) {
    const s = fresh(); if (!o || typeof o !== 'object') return s;
    const ids = Planets.LIST.map(p => p.id);
    s.t = +o.t || 0; s.uid = typeof o.uid === 'string' ? o.uid : '';
    for (const id of ids) {
      if (o.tamed && o.tamed[id] === true) s.tamed[id] = true;
      if (o.seals && Array.isArray(o.seals[id])) s.seals[id] = o.seals[id].slice(0, 12).map(Boolean);
      if (o.known && ['mimic', 'real'].includes(o.known[id])) s.known[id] = o.known[id];
    }
    s.base = o.base === 'dock' || (ids.includes(o.base) && s.tamed[o.base]) ? o.base : 'dock';
    s.fuel = Math.max(0, Math.min(1000, +o.fuel || 0)); if (!o.t) s.fuel = 100;
    if (/^#[0-9a-f]{6}$/i.test(o.paint || '')) s.paint = o.paint;
    if (ids.includes(o.target)) s.target = o.target;
    s.eaten = Math.max(0, +o.eaten | 0); s.intro = !!o.intro;
    return s;
  }
  let S = fresh(), timer = 0, status = '';
  function hubUser() { try { const A = window.parent !== window && window.parent.HubAccount; return A ? A.user() : Promise.resolve(null); } catch (e) { return Promise.resolve(null); } }
  async function call(what, body) {
    const u = await hubUser(); if (!u) throw new Error('signed out');
    const r = await fetch('../api/social/' + what, { method: 'POST', headers: { authorization: 'Bearer ' + await u.getIdToken(), 'content-type': 'application/json' }, body: JSON.stringify(body || {}), cache: 'no-store' });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Server error'); return { j, uid: u.uid };
  }
  const local = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
  async function load() {
    S = clean(local());
    try {
      const { j, uid } = await call('mimic-get');
      let srv = null; try { srv = j.data ? clean(JSON.parse(j.data)) : null; } catch (e) { }
      if (srv && (srv.t > S.t || (S.uid && S.uid !== uid))) S = srv;
      else if (S.uid && S.uid !== uid) S = fresh();
      S.uid = uid; status = 'Saved to your account';
      if (!srv || S.t > srv.t) push();
    } catch (e) { status = 'Saved on this device'; }
    keep(); return S;
  }
  function changed() { S.t = Date.now(); keep(); clearTimeout(timer); timer = setTimeout(push, 2500); }
  async function push() { clearTimeout(timer); timer = 0; try { await call('mimic-put', { data: JSON.stringify(S) }); status = 'Saved to your account'; } catch (e) { status = 'Saved on this device'; } }
  const flush = () => { if (timer) push(); };
  addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  addEventListener('pagehide', flush);
  return { load, changed, push, get S() { return S; }, get status() { return status; } };
})();
