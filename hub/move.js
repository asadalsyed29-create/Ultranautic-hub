// UltraNautic Hub is moving from GitHub (asadalsyed29-create.github.io) to Cloudflare (ultranautic.asadalsyed29.workers.dev).
// Saves live in the browser per website, so the old hub hands everything (localStorage + IndexedDB: games,
// Nautic Online saves, mods, music, editor projects, the signed-in account) to the new hub, browser to browser.
// No server is involved: the old page opens the new one and sends the data with postMessage.
(() => {
  const OLD = 'https://asadalsyed29-create.github.io', NEW = 'https://ultranautic.asadalsyed29.workers.dev';
  const NEW_HUB = NEW + '/', OLD_HUB = OLD + '/Ultranautic-hub/';
  const KNOWN_DBS = ['nautic-music', 'framewright', 'firebaseLocalStorageDb'];
  const $ = id => document.getElementById(id);

  // ---------- reading and writing everything ----------
  function readLS() { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; }
  const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  async function dbNames() {
    let names = [];
    try { if (indexedDB.databases) names = (await indexedDB.databases()).map(d => d.name).filter(Boolean); } catch (e) { }
    if (!names.length) names = KNOWN_DBS; // older browsers can't list them: open the ones the hub's apps use
    return [...new Set(names)];
  }
  async function dumpDB(name) {
    let made = false;
    const d = await new Promise((res, rej) => { const r = indexedDB.open(name); r.onupgradeneeded = () => { made = true; }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    if (made || !d.objectStoreNames.length) { d.close(); if (made) indexedDB.deleteDatabase(name); return null; }
    const out = { name, version: d.version, stores: [] };
    for (const sn of d.objectStoreNames) {
      const t = d.transaction(sn), s = t.objectStore(sn);
      const keys = await req(s.getAllKeys()), vals = await req(s.getAll());
      out.stores.push({ name: sn, keyPath: s.keyPath, auto: s.autoIncrement, indexes: [...s.indexNames].map(n => { const ix = s.index(n); return { name: n, keyPath: ix.keyPath, unique: ix.unique, multi: ix.multiEntry }; }), keys, vals });
    }
    d.close(); return out;
  }
  async function gather() {
    const dbs = [];
    for (const n of await dbNames()) { try { const x = await dumpDB(n); if (x) dbs.push(x); } catch (e) { } }
    return { t: 'ultranautic-move', ls: readLS(), dbs };
  }
  async function loadDB(x) {
    const d = await new Promise((res, rej) => {
      const r = indexedDB.open(x.name);
      r.onupgradeneeded = () => { // not on this website yet: build it the same way it was built on the old one
        const db = r.result;
        for (const st of x.stores) { const s = db.createObjectStore(st.name, { keyPath: st.keyPath, autoIncrement: st.auto }); for (const ix of st.indexes) s.createIndex(ix.name, ix.keyPath, { unique: ix.unique, multiEntry: ix.multi }); }
      };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    // an app may have made an empty copy at version 1 already; if the old one is newer or has stores this one lacks, start it fresh
    if (d.version < x.version || x.stores.some(st => !d.objectStoreNames.contains(st.name))) {
      d.close(); await req(indexedDB.deleteDatabase(x.name)).catch(() => { });
      const r = indexedDB.open(x.name, x.version);
      r.onupgradeneeded = () => { const db = r.result; for (const st of x.stores) { const s = db.createObjectStore(st.name, { keyPath: st.keyPath, autoIncrement: st.auto }); for (const ix of st.indexes) s.createIndex(ix.name, ix.keyPath, { unique: ix.unique, multiEntry: ix.multi }); } };
      return loadInto(await req(r), x);
    }
    return loadInto(d, x);
  }
  function loadInto(d, x) {
    return new Promise(res => {
      const t = d.transaction(x.stores.map(s => s.name), 'readwrite');
      for (const st of x.stores) {
        const s = t.objectStore(st.name);
        st.vals.forEach((v, i) => { const r = st.keyPath == null ? s.add(v, st.keys[i]) : s.add(v); r.onerror = e => { e.preventDefault(); e.stopPropagation(); }; }); // something already saved here wins
      }
      t.oncomplete = t.onerror = t.onabort = () => { d.close(); res(); };
    });
  }
  async function apply(data) {
    for (const [k, v] of Object.entries(data.ls || {})) { try { localStorage.setItem(k, v); } catch (e) { } }
    for (const x of data.dbs || []) { try { await loadDB(x); } catch (e) { } }
    try { localStorage.setItem('ultranautic.moved', String(Date.now())); } catch (e) { }
  }

  // ---------- a file, for when the two pages can't talk (blobs become text) ----------
  async function pack(v) {
    if (v instanceof Blob) { const b = new Uint8Array(await v.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return { $blob: btoa(s), type: v.type, file: v instanceof File ? v.name : null }; }
    if (v instanceof ArrayBuffer) return { $buf: (await pack(new Blob([v]))).$blob };
    if (ArrayBuffer.isView(v)) return { $view: v.constructor.name, data: (await pack(new Blob([v]))).$blob };
    if (v instanceof Date) return { $date: v.getTime() };
    if (Array.isArray(v)) { const a = []; for (const x of v) a.push(await pack(x)); return a; }
    if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = await pack(v[k]); return o; }
    return v;
  }
  function unpack(v) {
    if (Array.isArray(v)) return v.map(unpack);
    if (v && typeof v === 'object') {
      const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
      if ('$blob' in v) { const b = new Blob([bytes(v.$blob)], { type: v.type || '' }); return v.file ? new File([b], v.file, { type: v.type || '' }) : b; }
      if ('$buf' in v) return bytes(v.$buf).buffer;
      if ('$view' in v) { const C = self[v.$view] || Uint8Array, u = bytes(v.data); return new C(u.buffer, 0, u.byteLength / (C.BYTES_PER_ELEMENT || 1)); }
      if ('$date' in v) return new Date(v.$date);
      const o = {}; for (const k in v) o[k] = unpack(v[k]); return o;
    }
    return v;
  }

  // ---------- the screens ----------
  function screen(html) {
    let s = $('moveScr');
    if (!s) {
      s = document.createElement('div'); s.id = 'moveScr';
      s.style.cssText = 'position:fixed;inset:0;z-index:50;background:#071a33;color:#e8f1ff;display:flex;align-items:center;justify-content:center;padding:20px;font:15px system-ui,sans-serif';
      document.body.appendChild(s);
    }
    s.innerHTML = '<div style="width:min(460px,100%)"><img src="icons/hub1-192.png" alt="" style="width:64px;height:64px;display:block;margin-bottom:12px">' + html + '</div>';
    s.querySelectorAll('button').forEach(b => b.style.cssText = 'display:block;width:100%;margin-top:10px;padding:12px;font:inherit;border:1px solid #2a4a70;background:#0f2a4a;color:#e8f1ff');
    const p = s.querySelector('.pri'); if (p) p.style.background = '#3fd6c0', p.style.color = '#04201c', p.style.borderColor = '#3fd6c0';
    s.querySelectorAll('p').forEach(x => x.style.color = '#a9bcd6');
    return s;
  }
  const doneScr = () => screen('<h2 style="margin:0 0 8px">All moved</h2><p>Your games, saves and settings are in the new UltraNautic Hub. From now on use <b>' + NEW_HUB.replace('https://', '').replace(/\/$/, '') + '</b>.</p><p>If you downloaded the hub, open the new one and tap Download there, then you can remove this old one.</p><button class="pri" id="mvGo">Open the new hub</button><button id="mvAgain">Move my stuff again</button>');
  function done() { const s = doneScr(); s.querySelector('#mvGo').onclick = () => { location.href = NEW_HUB; }; s.querySelector('#mvAgain').onclick = () => { try { localStorage.removeItem('ultranautic.moved'); } catch (e) { } oldSide(); }; }

  // gzip + base64url, so most people's stuff fits in the link itself
  const b64u = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64u = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  async function zip(text) { return new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); }
  async function unzip(u) { return await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
  const LINK_MAX = 1500000; // characters; browsers handle links up to about 2 MB

  // old website: send everything to the new one
  function oldSide() {
    let moved = null; try { moved = localStorage.getItem('ultranautic.moved'); } catch (e) { }
    if (moved) { done(); return; }
    const s = screen('<h2 style="margin:0 0 8px">UltraNautic Hub has moved</h2><p>The hub has a new home at <b>' + NEW_HUB.replace('https://', '').replace(/\/$/, '') + '</b>. Tap below to take all your games, saves and settings with you.</p><button class="pri" id="mvGo">Move my stuff</button><button id="mvFile">Save my stuff as a file instead</button><p id="mvSt" style="margin-top:12px"></p>');
    const st = t => { const e = $('mvSt'); if (e) e.textContent = t; };
    const mark = () => { try { localStorage.setItem('ultranautic.moved', String(Date.now())); } catch (er) { } };
    s.querySelector('#mvGo').onclick = async () => {
      st('Packing your stuff…');
      const data = await gather();
      let link = null;
      try { const t = b64u(await zip(JSON.stringify(await pack(data)))); if (t.length < LINK_MAX) link = t; } catch (e) { }
      if (link) { mark(); location.href = NEW_HUB + '?move=1#d=' + link; return; } // fits in a link: go straight there with it
      // too big: send the saves (games, Nautic Online, sign-in) in the link, and get music and editor projects after
      try { const small = { t: 'ultranautic-move', part: true, ls: data.ls, dbs: data.dbs.filter(x => x.name === 'firebaseLocalStorageDb') }; const t = b64u(await zip(JSON.stringify(await pack(small)))); if (t.length < LINK_MAX) { mark(); location.href = NEW_HUB + '?move=1&pull=1#d=' + t; return; } } catch (e) { }
      // still too big for a link (lots of music or editor projects): go to the new hub, which asks this old one for it
      // (a phone app can't keep a link to a page it opens, so the new hub does the asking)
      location.href = NEW_HUB + '?move=1&pull=1';
    };
    s.querySelector('#mvFile').onclick = async () => {
      st('Packing your stuff…');
      const data = await pack(await gather());
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' })); a.download = 'my-ultranautic-stuff.json'; document.body.appendChild(a); a.click(); a.remove();
      st('Saved. Now open ' + NEW_HUB.replace('https://', '').replace(/\/$/, '') + '?move=1 and tap "Load a file".');
    };
  }

  // new website, opened by the old one: take the stuff in
  function newSide() {
    const hash = location.hash;
    history.replaceState(null, '', location.pathname);
    const s = screen('<h2 style="margin:0 0 8px">Moving your stuff</h2><p id="mvSt">Getting your games, saves and settings from the old hub…</p><button id="mvFile">Load a file</button><input type="file" id="mvIn" accept=".json,application/json" style="display:none">');
    const st = t => { $('mvSt').textContent = t; };
    let busy = false;
    const take = async (data, back) => {
      if (busy) return; busy = true; st('Saving your stuff here…');
      await apply(data);
      if (back) try { back.postMessage({ t: 'ultranautic-move-done' }, OLD); } catch (e) { }
      if (data.part) { busy = false; st('Your games and saves are here. Music and Nautic Editor projects were too big for the link: tap Get my stuff to bring them too, or open the hub.'); showPull(); const o = document.createElement('button'); o.textContent = 'Open the hub'; o.style.cssText = 'display:block;width:100%;margin-top:10px;padding:12px;font:inherit;border:1px solid #2a4a70;background:#0f2a4a;color:#e8f1ff'; o.onclick = () => location.replace(location.pathname); s.querySelector('#mvFile').after(o); return; }
      st('All done! Opening the hub…'); setTimeout(() => location.replace(location.pathname), 900);
    };
    const m = hash.match(/^#d=([A-Za-z0-9_-]+)$/);
    const fromLink = () => unzip(unb64u(m[1])).then(t => { const d = unpack(JSON.parse(t)); if (!d || d.t !== 'ultranautic-move') throw 0; return take(d, null); }).catch(() => st('Something went wrong. Go back to the old hub and use "Save my stuff as a file".'));
    // a moving link replaces saves and the sign-in, so it only goes in by itself when the old hub really opened it;
    // a link from anywhere else (someone could send one in a chat) waits for the player to say yes
    if (m && document.referrer.startsWith(OLD + '/')) fromLink();
    else if (m) {
      st('This link puts games, saves and a sign-in from somewhere else into this hub, and they replace yours. Only tap Move if you just tapped "Move my stuff" in the old hub yourself.');
      const y = document.createElement('button'); y.textContent = 'Move'; y.className = 'pri'; const n = document.createElement('button'); n.textContent = 'Cancel';
      [y, n].forEach(b => { b.style.cssText = 'display:block;width:100%;margin-top:10px;padding:12px;font:inherit;border:1px solid #2a4a70;background:#0f2a4a;color:#e8f1ff'; s.querySelector('#mvFile').before(b); });
      y.onclick = () => { y.remove(); n.remove(); st('Getting your games, saves and settings from the old hub…'); fromLink(); };
      n.onclick = () => location.replace(location.pathname);
    }
    addEventListener('message', e => { if (e.origin === OLD && e.data && e.data.t === 'ultranautic-move') take(e.data, e.source); });
    let pulled = false;
    function showPull() {
      if (pulled) return; pulled = true;
      const g = document.createElement('button'); g.className = 'pri'; g.textContent = 'Get my stuff'; s.querySelector('#mvFile').before(g);
      g.style.cssText = 'display:block;width:100%;margin-top:10px;padding:12px;font:inherit;border:1px solid #3fd6c0;background:#3fd6c0;color:#04201c';
      g.onclick = () => { const w = window.open(OLD_HUB + '?send=1', '_blank'); if (!w) st('Your browser blocked it. Use "Load a file" instead.'); else st('Getting your stuff…'); };
    }
    if (!m) { st('Tap below to get your games, saves and settings from the old hub.'); showPull(); }
    s.querySelector('#mvFile').onclick = () => $('mvIn').click();
    $('mvIn').onchange = async () => { const f = $('mvIn').files[0]; if (!f) return; try { const data = unpack(JSON.parse(await f.text())); if (!data || data.t !== 'ultranautic-move') throw 0; take(data, null); } catch (e) { st('That file is not an UltraNautic Hub file.'); } };
  }

  if (location.origin === NEW && new URLSearchParams(location.search).has('move')) newSide();
  else if (location.origin === OLD && new URLSearchParams(location.search).has('send')) {
    // opened by the new hub's "Get my stuff": hand everything to it
    const s = screen('<h2 style="margin:0 0 8px">Sending your stuff</h2><p id="mvSt">Sending your games, saves and settings to the new hub…</p>');
    const st = t => { $('mvSt').textContent = t; };
    if (!window.opener) st('This page has to be opened by the new hub. Go back to ' + NEW_HUB.replace('https://', '').replace(/\/$/, '') + ' and tap "Get my stuff", or use "Save my stuff as a file" in the old hub.');
    else gather().then(d => { window.opener.postMessage(d, NEW); }).catch(() => st('That did not work. Use "Save my stuff as a file" in the old hub.'));
    addEventListener('message', e => { if (e.origin === NEW && e.data && e.data.t === 'ultranautic-move-done') { try { localStorage.setItem('ultranautic.moved', String(Date.now())); } catch (er) { } st('All done! You can close this page.'); setTimeout(() => window.close(), 800); } });
    void s;
  }
  // the old website only moves people: the hub's server (sign-in checks, YouTube linking, notifications) is not on it,
  // so its sign-in, YouTube and notification screens could never finish and sent players round in a loop
  else if (location.origin === OLD) oldSide();
  window.HubMove = { OLD_HUB, NEW_HUB, oldSite: location.origin === OLD, gather, apply, pack, unpack, zip, unzip }; // the Android app's move (hub/appmove.js) uses these too
})();
