// Bringing a player's stuff from the hub in their phone's browser into the UltraNautic Hub Android app.
// The app keeps its own storage, apart from the browser's, so everything (all localStorage + IndexedDB: the
// signed-in account, Nautic Online saves, NauticX games and mods, Carrier Night, gardens, tracks, music,
// Nautic Studio projects, settings) is packed in the browser (app/send.html) and unpacked in the app (app/move.html).
// On the way it waits on the hub's server for a few minutes, LOCKED (AES-GCM) with a key that only travels inside
// the link from the browser to the app: the server never sees the key, so it can't read anything.
(() => {
  const M = window.HubMove, $ = id => document.getElementById(id);
  const PIECE = 1000000;
  const b64u = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64u = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const hex = u => [...u].map(x => x.toString(16).padStart(2, '0')).join('');
  const st = t => { const e = $('st'); if (e) e.textContent = t; };
  const show = (id, on) => { const e = $(id); if (e) e.style.display = on ? '' : 'none'; };
  async function retry(f, n = 4) { for (let i = 0; ; i++) { try { return await f(); } catch (e) { if (i >= n) throw e; await new Promise(r => setTimeout(r, 800 * (i + 1))); } } }

  // ---------- in the phone's browser: pack, lock, send, then open the app ----------
  async function send() {
    show('go', false); show('again', false);
    try {
      st('Packing your games, saves and settings…');
      const data = await M.pack(await M.gather());
      const zipped = await M.zip(JSON.stringify(data));
      const raw = crypto.getRandomValues(new Uint8Array(32)), code = hex(crypto.getRandomValues(new Uint8Array(16)));
      const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt']);
      const n = Math.max(1, Math.ceil(zipped.length / PIECE));
      for (let i = 0; i < n; i++) {
        st('Sending your stuff to the app… ' + Math.round(i / n * 100) + '%');
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const locked = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, zipped.subarray(i * PIECE, (i + 1) * PIECE)));
        const body = new Uint8Array(12 + locked.length); body.set(iv); body.set(locked, 12);
        await retry(async () => { const r = await fetch('../api/move/put?c=' + code + '&i=' + i + '&n=' + n, { method: 'POST', body }); if (!r.ok) throw new Error(r.status); });
      }
      const mb = zipped.length / 1048576;
      st('Ready (' + (mb < 0.1 ? 'less than 0.1' : mb.toFixed(1)) + ' MB). Tap Open the app to finish. This works for the next hour.');
      // Android app: an intent link; Windows app: an ultranautic-hub:// link (the app registers it when installed)
      const link = /android/i.test(navigator.userAgent) ? 'intent://move?c=' + code + '&k=' + b64u(raw) + '#Intent;scheme=ultranautic-hub;package=com.ultranautic.hub;end' : 'ultranautic-hub://move?c=' + code + '&k=' + b64u(raw);
      const go = $('go'); go.dataset.link = link; go.textContent = 'Open the app'; go.onclick = () => { location.href = link; }; show('go', true);
    } catch (e) {
      st('That did not work. Check your internet and try again.');
      show('again', true);
    }
  }

  // ---------- in the app: take the stuff, unlock it, put it in ----------
  async function take() {
    const h = new URLSearchParams(location.hash.slice(1)), code = h.get('c') || '', k = h.get('k') || '';
    history.replaceState(null, '', location.pathname);
    if (!window.NauticApp || !/^[a-f0-9]{32}$/.test(code) || !/^[A-Za-z0-9_-]{43}$/.test(k)) { location.replace('../'); return; }
    try {
      st('Getting your stuff…');
      const key = await crypto.subtle.importKey('raw', unb64u(k), 'AES-GCM', false, ['decrypt']);
      const parts = []; let n = 1;
      for (let i = 0; i < n; i++) {
        const r = await retry(async () => { const r = await fetch('../api/move/take?c=' + code + '&i=' + i, { cache: 'no-store' }); if (r.status === 404) return r; if (!r.ok) throw new Error(r.status); return r; });
        if (r.status === 404) throw { gone: true };
        n = +r.headers.get('x-pieces') || 1;
        const b = new Uint8Array(await r.arrayBuffer());
        parts.push(new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, key, b.subarray(12))));
        st('Getting your stuff… ' + Math.round((i + 1) / n * 100) + '%');
      }
      const all = new Uint8Array(parts.reduce((a, p) => a + p.length, 0)); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
      const data = M.unpack(JSON.parse(await M.unzip(all)));
      if (!data || data.t !== 'ultranautic-move') throw new Error('not a move');
      st('Putting your stuff in the app…');
      // the browser's sign-in replaces any sign-in already in the app, so the account and its saves always match
      if ((data.dbs || []).some(x => x.name === 'firebaseLocalStorageDb')) await new Promise(res => { const r = indexedDB.deleteDatabase('firebaseLocalStorageDb'); r.onsuccess = r.onerror = r.onblocked = () => res(); });
      await M.apply(data);
      try { localStorage.setItem('ultranautic.appmoved', String(Date.now())); localStorage.removeItem('ultranautic.moved'); } catch (e) { }
      fetch('../api/move/done?c=' + code, { method: 'POST' }).catch(() => { });
      st('All done! Opening the hub…');
      setTimeout(() => location.replace('../'), 700);
    } catch (e) {
      st(e && e.gone ? 'This was already used or is more than an hour old. In the hub app, tap Bring my stuff from my browser again.' : 'That did not work. In the hub app, tap Bring my stuff from my browser again.');
      const b = $('go'); b.textContent = 'Open the hub'; b.onclick = () => location.replace('../'); show('go', true);
    }
  }

  window.HubAppMove = { send, take };
})();
