// Horizons names: your hub username is always your name in Horizons, even after your Horizons save was lost.
// The hub asks its server to sign "this username belongs to this phone's Horizons key" and leaves the signed
// note where Horizons finds it (localStorage 'funz.namegrants'), so it works however Horizons is opened
// (inside the hub, from a bookmark, or in the app). A lost save also gets the name put back.
(() => {
  const nk = s => String(s || '').toLowerCase().replace(/\s+/g, '');
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  async function fingerprint(j) { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(j.x + '.' + j.y))); return [...h.slice(0, 8)].map(b => b.toString(16).padStart(2, '0')).join(''); }
  async function run() {
    try {
      const a = J('ultranautic.account', null); if (!a || !a.name || !window.HubAccount || !crypto.subtle) return;
      // Horizons' own phone key (made here the same way Horizons makes it, if Horizons hasn't made one yet)
      let key = J('funz.idkey', null);
      if (!key || !key.d) { const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']); const e = await crypto.subtle.exportKey('jwk', kp.privateKey); key = { d: e.d, x: e.x, y: e.y }; localStorage.setItem('funz.idkey', JSON.stringify(key)); }
      const fp = await fingerprint(key), k = nk(a.name);
      let list = J('funz.namegrants', []); if (!Array.isArray(list)) list = [];
      const have = list.find(g => g && g.k === k && g.h), cur = localStorage.getItem('funz.name') || '';
      const lost = !cur || /^explorer\d+$/i.test(cur);
      if (have && have.f === fp && !lost && localStorage.getItem('funz.hubnameset') === k) return;
      const u = await HubAccount.user(); if (!u) return;
      const r = await fetch('api/social/namegrant', { method: 'POST', headers: { authorization: 'Bearer ' + await u.getIdToken(), 'content-type': 'application/json' }, body: JSON.stringify({ fp }) });
      if (!r.ok) return;
      const g = await r.json(); if (!g || g.k !== k || g.f !== fp || typeof g.s !== 'string') return;
      list = list.filter(x => x && x.k !== k); list.push({ k: g.k, f: g.f, t: g.t, s: g.s, n: g.n, h: 1 });
      localStorage.setItem('funz.namegrants', JSON.stringify(list.slice(-300)));
      if (lost || (g.use && localStorage.getItem('funz.hubnameset') !== k)) localStorage.setItem('funz.name', g.n || k);
      localStorage.setItem('funz.hubnameset', k);
    } catch (e) { }
  }
  setTimeout(run, 3000);
})();
