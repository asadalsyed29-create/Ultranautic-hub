// Assets (was Browse Models): things players publish from BuildX, the mod editor or Studio Prism, in sections:
// Images and textures, Models, Animated models (models with part animations), GUI and Code.
// A model waits in Outernautica's Inbox until it is accepted; then everyone can see it here, like it, comment on it,
// and use it in BuildX, the mod editor, or Studio Prism's 3D Model and 3D Animate. A model keeps its real parts,
// their names and their code. Kept by the hub's Cloudflare Worker at /api/mods/models/ (worker/worker.js, ModStore).
// Using a model puts it in this phone's model shelf (IndexedDB 'nauticx-studio-models', the one Studio Prism already
// sends models to): BuildX and the mod editor list it in the Toolbox under "Browse Models", Studio Prism under File.
const HubModels = (() => {
  const $ = id => document.getElementById(id);
  const API = new URL('api/mods/models/', location.href).href;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const account = () => { try { return JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); } catch (e) { return null; } };
  const owner = () => String((account() || {}).name || '').toLowerCase() === 'outernautica';
  const okPic = s => typeof s === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s);
  async function call(path, body, signed) {
    const h = {};
    if (signed || body) { const u = await HubAccount.user(); if (!u) { HubAccount.needSignIn(); throw new Error('Sign in first.'); } h.authorization = 'Bearer ' + await u.getIdToken(); }
    if (body) h['content-type'] = 'application/json';
    let r; try { r = await fetch(API + path, { method: body ? 'POST' : 'GET', headers: h, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' }); } catch (e) { throw new Error('No internet. Try again.'); }
    let j = {}; try { j = await r.json(); } catch (e) { }
    if (!r.ok) throw new Error(j.error || 'Something went wrong. Try again.');
    return j;
  }
  let list = null, loading = null;
  function all(fresh) { if (list && !fresh) return Promise.resolve(list); if (!loading) loading = call('').then(j => (list = j.models || [])).finally(() => { loading = null; }); return loading; }

  // ---------- the model shelf on this phone (shared with BuildX and Studio Prism) ----------
  const DBN = 'nauticx-studio-models';
  const db = () => new Promise((res, rej) => { const r = indexedDB.open(DBN, 1); r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('models')) r.result.createObjectStore('models', { keyPath: 'key' }); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  async function shelfPut(rec) {
    const d = await db();
    await new Promise((res, rej) => { const tx = d.transaction('models', 'readwrite'); tx.objectStore('models').put(rec); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    d.close(); try { const bc = new BroadcastChannel(DBN); bc.postMessage('changed'); bc.close(); } catch (e) { }
  }
  const APPS = {
    buildx: { url: 'nauticx/index.html', name: 'BuildX' },
    mod: { url: 'nauticx/index.html?app=1&mod=1', name: 'the mod editor' },
    model3d: { url: 'studio/index.html?s3=model', name: 'Studio Prism 3D Model' },
    anim3d: { url: 'studio/index.html?s3=anim', name: 'Studio Prism 3D Animate' }
  };
  // put the model on the shelf, then open the app; the app adds it to what you are making (sessionStorage 'hub-add-model')
  async function use(m, data, app) {
    let d; try { d = JSON.parse(data); } catch (e) { throw new Error('This model could not be read.'); }
    const key = (m.rid ? 'hubreq:' : 'hub:') + (m.rid || m.id), k = kindOf(m, d);
    const rec = { key, name: m.name, by: m.by, date: Date.now(), thumb: okPic(m.thumb) ? m.thumb : '', parts: m.parts | 0, hub: true };
    // pictures, GUIs and code have no spec, so Studio Prism and the Toolbox's model lists leave them out
    if (k === 'image') Object.assign(rec, { asset: 'image', data: d.image, tex: d.tex === 'template' ? 'template' : 'side' });
    else if (k === 'sound') Object.assign(rec, { asset: 'sound', data: d.sound, dur: +d.dur || 0 });
    else if (k === 'gui') Object.assign(rec, { asset: 'gui', gui: d.gui, anims: d.anims || [], els: (d.gui.els || []).length });
    else if (k === 'code') Object.assign(rec, { asset: 'code', code: d.code });
    else rec.spec = d.spec;
    await shelfPut(rec);
    if (!m.rid) call('use', { id: m.id }).catch(() => { });
    try { sessionStorage.setItem('hub-add-model', key); } catch (e) { }
    openApp(APPS[app].url);
  }

  // the kind of an asset: model, anim, image, gui or code (older entries have none and are models)
  function kindOf(m, d) { const k = (m && m.kind) || (d && d.kind) || ''; if (['image', 'sound', 'gui', 'code', 'anim'].includes(k)) return k; return d && d.spec && d.spec.anims && d.spec.anims.length ? 'anim' : 'model'; }
  const KINDS = [['image', 'Images and textures'], ['sound', 'Sounds'], ['model', 'Models'], ['anim', 'Animated models'], ['gui', 'GUI'], ['code', 'Code']];
  const KNAME = { sound: 'sound', image: 'picture', model: 'model', anim: 'animated model', gui: 'GUI', code: 'code' };
  const mmss = n => Math.floor((n | 0) / 60) + ':' + String((n | 0) % 60).padStart(2, '0');
  const sizeOf = m => { const k = kindOf(m); return k === 'sound' ? 'Sound, ' + mmss(m.parts) : k === 'image' ? 'Picture' : k === 'gui' ? count(m.parts, 'thing on screen', 'things on screen') : k === 'code' ? count(m.parts, 'line', 'lines') : count(m.parts, 'part', 'parts'); };

  // BuildX and Studio Prism call these (they run inside the hub, on the same site)
  async function send(m) {
    if (!account()) throw new Error('Sign in to the hub first.');
    const j = await call('send', { id: m.id, name: m.name, about: m.about || '', data: m.data, thumb: m.thumb || '', src: m.src });
    return j.again ? 'Sent again. The newer version replaces the one waiting for review.' : 'Sent! Outernautica will look at it. If it is accepted, everyone can find it in Assets in the hub.';
  }
  const mine = () => call('mine', null, true).then(j => j.sent || []);

  const count = (n, one, many) => ((n | 0) >= 1000 ? (Math.round((n | 0) / 100) / 10) + 'k' : (n | 0)) + ' ' + ((n | 0) === 1 ? one : many);
  const SRC = { buildx: 'BuildX', mod: 'Mod editor', studio: 'Studio Prism', hub: 'the hub' };
  const WAVE = '<svg class="mdWave" viewBox="0 0 64 32"><path d="M2 16h4M10 10v12M16 4v24M22 12v8M28 7v18M34 13v6M40 5v22M46 10v12M52 14v4M58 16h4"/></svg>';
  const tile = m => `<button class="gmTile" data-model="${esc(m.id)}"><div class="im">${okPic(m.thumb) ? `<img src="${esc(m.thumb)}" alt="">` : kindOf(m) === 'code' ? '<b class="mdHash">#</b>' : kindOf(m) === 'sound' ? WAVE : ''}${Date.now() - m.at < 7 * 86400000 ? '<span>NEW</span>' : ''}</div><b>${esc(m.name)}</b><i>by ${esc(m.by)} · ${sizeOf(m)}${m.likes ? ' · ' + count(m.likes, 'like', 'likes') : ''}</i></button>`;

  // ---------- the Models page ----------
  let sort = 'new', q = '', sec = 'model';
  async function page() {
    const el = $('p-models'); if (!el) return;
    el.innerHTML = `<div class="hmHead"><h3>Assets</h3></div>
      <p class="note" style="margin:0 0 10px">Pictures, sounds, models, animated models, GUIs and code made by players. Tap one to see it, like it, comment, or use it in BuildX, the mod editor or Studio Prism.</p>
      <div class="seg mdSecs" id="mdSec">${KINDS.map(([k, t]) => `<button data-sec="${k}" class="${sec === k ? 'on' : ''}">${t}</button>`).join('')}</div>
      <div class="mdAdd"><button class="pri" data-up="image">Add a picture</button><button class="pri" data-up="sound">Add a sound</button></div>
      <div id="mdUp"></div>
      <details class="mdHow"><summary>How to add your own pictures, sounds, models, GUIs and code</summary>
        <p><b>Models and animated models:</b> in BuildX or the mod editor, pick your model in the Explorer (group parts into a model first), then tap <b>Publish model</b> in Properties. A model whose parts have part animations (like a door that opens) keeps them and goes in Animated models. In Studio Prism, tap <b>Send</b> in 3D Model, then <b>Assets</b>.</p>
        <p><b>Pictures and sounds from your phone:</b> tap <b>Add a picture</b> or <b>Add a sound</b> above.</p>
        <p><b>Sounds from Studio Prism:</b> in Music, tap <b>Song to Assets</b>.</p>
        <p><b>Images and textures:</b> pick a part that has a picture or texture, then tap <b>Publish picture</b> in Properties.</p>
        <p><b>GUI:</b> in the Explorer's GUI tab, tap <b>Publish</b> next to the GUI.</p>
        <p><b>Code:</b> pick a part, model or script with code, then tap <b>Publish code</b> in Properties.</p>
        <p>Outernautica looks at everything first. When it is accepted, everyone can find it here.</p></details>
      <div class="mdTools"><input id="mdQ" type="search" placeholder="Search" value="${esc(q)}"><div class="seg" id="mdSort">${[['new', 'Newest'], ['likes', 'Most liked'], ['uses', 'Most used']].map(([k, t]) => `<button data-sort="${k}" class="${sort === k ? 'on' : ''}">${t}</button>`).join('')}</div></div>
      <div class="gmGrid" id="mdAll"><p class="note">Loading…</p></div>`;
    el.onclick = e => { const t = e.target.closest('[data-model],[data-sort],[data-sec],[data-up]'); if (!t) return; if (t.dataset.model) return show(t.dataset.model);
      if (t.dataset.up) return upload(t.dataset.up);
      if (t.dataset.sec) { sec = t.dataset.sec; el.querySelectorAll('#mdSec button').forEach(b => b.classList.toggle('on', b.dataset.sec === sec)); return grid(); }
      sort = t.dataset.sort; el.querySelectorAll('#mdSort button').forEach(b => b.classList.toggle('on', b.dataset.sort === sort)); grid(); };
    $('mdQ').oninput = () => { q = $('mdQ').value; grid(); };
    try { await all(true); grid(); } catch (e) { $('mdAll').innerHTML = `<p class="note">${esc(e.message)}</p>`; }
  }
  function grid() {
    const box = $('mdAll'); if (!box || !list) return;
    const w = q.trim().toLowerCase();
    const L = list.filter(m => kindOf(m) === sec).filter(m => !w || (m.name + ' ' + m.by + ' ' + (m.about || '')).toLowerCase().includes(w)).sort((a, b) => sort === 'likes' ? (b.likes | 0) - (a.likes | 0) || b.at - a.at : sort === 'uses' ? (b.uses | 0) - (a.uses | 0) || b.at - a.at : b.at - a.at);
    const here = list.filter(m => kindOf(m) === sec).length;
    box.innerHTML = L.length ? L.map(tile).join('') : `<p class="note">${here ? 'Nothing matches that search.' : 'Nothing here yet. Be the first to publish one!'}</p>`;
  }

  // ---------- add a picture or a sound straight from this phone ----------
  function upload(kind) {
    if (!account()) { if (window.HubAccount) HubAccount.needSignIn(); return; }
    const f = document.createElement('input'); f.type = 'file'; f.accept = kind === 'image' ? 'image/*' : 'audio/*';
    f.onchange = () => { const file = f.files[0]; if (file) (kind === 'image' ? upPic : upSound)(file); };
    f.click();
  }
  const readURL = file => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(file); });
  const loadImg = src => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('That file is not a picture.')); im.src = src; });
  async function upPic(file) {
    let im; try { im = await loadImg(await readURL(file)); } catch (e) { upSay(e.message); return; }
    const k = Math.min(1, 1024 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    const png = /png|gif|webp/i.test(file.type), image = c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.9);
    const t = document.createElement('canvas'); t.width = t.height = 320; const tk = Math.max(320 / im.width, 320 / im.height), g = t.getContext('2d'); g.fillStyle = '#0b1a2e'; g.fillRect(0, 0, 320, 320); g.drawImage(im, (320 - im.width * tk) / 2, (320 - im.height * tk) / 2, im.width * tk, im.height * tk);
    upForm('image', file.name, `<img src="${image}" alt="" class="mdUpPic">`, { image }, t.toDataURL('image/jpeg', 0.85));
  }
  async function upSound(file) {
    if (file.size > 6 * 1024 * 1024) { upSay('That sound is too big. Up to 6 MB works; MP3 keeps it small.'); return; }
    let url; try { url = await readURL(file); } catch (e) { upSay('That file could not be read.'); return; }
    if (!/^data:audio\//.test(url)) url = url.replace(/^data:[^;,]*/, 'data:audio/mpeg');
    const dur = await new Promise(res => { const a = new Audio(); a.preload = 'metadata'; a.onloadedmetadata = () => res(isFinite(a.duration) ? a.duration : 0); a.onerror = () => res(-1); a.src = url; setTimeout(() => res(0), 8000); });
    if (dur < 0) { upSay('That file is not a sound this phone can play.'); return; }
    upForm('sound', file.name, `<audio controls src="${url}" style="width:100%"></audio>`, { sound: url, dur: Math.round(dur * 10) / 10 }, '');
  }
  function upSay(t) { const b = $('mdUp'); if (b) b.innerHTML = `<p class="note">${esc(t)}</p>`; }
  function upForm(kind, fname, preview, payload, thumb) {
    const b = $('mdUp'); if (!b) return;
    b.innerHTML = `<div class="mdUpBox"><b>${kind === 'image' ? 'Add a picture' : 'Add a sound'}</b>${preview}
      ${kind === 'image' ? `<div class="seg" id="mdUpTex"><button data-t="side" class="on">Picture (on every side)</button><button data-t="template">Texture (wraps the part)</button></div>` : ''}
      <input id="mdUpName" maxlength="60" placeholder="Name"><textarea id="mdUpAbout" rows="2" maxlength="500" placeholder="What is it? (you can leave this empty)"></textarea>
      <p class="note" id="mdUpErr" style="display:none"></p>
      <div class="bar"><button id="mdUpNo">Cancel</button><button class="pri" id="mdUpGo">Send to review</button></div></div>`;
    $('mdUpName').value = fname.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim().slice(0, 60);
    let tex = 'side';
    b.querySelectorAll('#mdUpTex button').forEach(x => x.onclick = () => { tex = x.dataset.t; b.querySelectorAll('#mdUpTex button').forEach(y => y.classList.toggle('on', y === x)); });
    $('mdUpNo').onclick = () => { b.innerHTML = ''; };
    $('mdUpGo').onclick = async () => {
      const name = $('mdUpName').value.trim(), e = $('mdUpErr'); if (!name) { e.textContent = 'Give it a name first.'; e.style.display = ''; return; }
      const go = $('mdUpGo'); go.disabled = true; go.textContent = 'Sending…';
      try {
        const data = JSON.stringify(Object.assign({ v: 1, kind }, payload, kind === 'image' ? { tex } : {}));
        const id = 'up_' + kind + '_' + Date.now().toString(36);
        const j = await call('send', { id, name, about: $('mdUpAbout').value.trim(), data, thumb, src: 'hub' });
        b.innerHTML = `<p class="note">Sent! Outernautica will look at "${esc(name)}". If it is accepted, everyone can find it in ${kind === 'image' ? 'Images and textures' : 'Sounds'}.</p>`;
      } catch (er) { go.disabled = false; go.textContent = 'Send to review'; e.textContent = er.message; e.style.display = ''; }
    };
  }

  // ---------- a model's own page (also used by Outernautica to look at a request) ----------
  let cur = null, talk = null, data = null, stop3d = null;
  const ago = t => { const s = Math.max(0, (Date.now() - t) / 1000); if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago'; const d = Math.floor(s / 86400); return d === 1 ? 'yesterday' : d < 30 ? d + ' days ago' : new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); };
  function ov() {
    let d = $('mdOv'); if (d) return d;
    d = document.createElement('div'); d.id = 'mdOv'; d.className = 'ov';
    d.innerHTML = `<div class="hd"><button data-x="close">Back</button><h3 id="mdOvT"></h3></div><div class="bd" id="mdOvB"></div>`;
    document.body.append(d);
    d.addEventListener('click', onOv);
    addEventListener('popstate', () => { if (history.state && history.state.ov === 'model' || !d.classList.contains('on')) return; close(); });
    return d;
  }
  function close() { const d = $('mdOv'); if (d) d.classList.remove('on'); if (stop3d) { stop3d(); stop3d = null; } }
  function open() { const d = ov(); if (stop3d) { stop3d(); stop3d = null; } cur = null; talk = null; data = null; $('mdOvT').textContent = ''; $('mdOvB').innerHTML = '<p class="note">Loading…</p>'; if (!d.classList.contains('on')) { d.classList.add('on'); history.pushState({ ov: 'model' }, ''); } }
  async function show(id) {
    open();
    let L = []; try { L = await all(); } catch (e) { }
    let m = L.find(x => x.id === id); if (!m) { try { L = await all(true); } catch (e) { } m = L.find(x => x.id === id); }
    if (!m) { $('mdOvB').innerHTML = '<p class="note">That is not in Assets any more.</p>'; return; }
    cur = m; paint();
    const [one, t] = await Promise.all([call('one/' + encodeURIComponent(id)).catch(e => ({ error: e.message })), call('talk/' + encodeURIComponent(id), null, !!account()).catch(e => ({ likes: m.likes | 0, liked: false, comments: [], error: e.message }))]);
    if (cur !== m) return;
    data = one.data || null; talk = t; if (one.error) talk.dataError = one.error;
    paint(true); mount3d();
  }
  async function showReq(rid) {
    open();
    let r; try { r = await call('requests/' + encodeURIComponent(rid), null, true); } catch (e) { $('mdOvB').innerHTML = `<p class="note">${esc(e.message)}</p>`; return; }
    cur = Object.assign(r, { req: true }); data = r.data; paint(true); mount3d();
  }
  function spec() { try { return JSON.parse(data).spec; } catch (e) { return null; } }
  function dat() { try { return JSON.parse(data); } catch (e) { return null; } }
  // the model's parts, names and code, as a tree
  function tree(o, depth) {
    if (!o || depth > 40) return '';
    const code = o.code && String(o.code).trim() ? `<pre class="mdCode">${esc(String(o.code).slice(0, 4000))}</pre>` : '';
    if (o.cls === 'Model') return `<div class="mdNode"><div class="mdRow"><span class="mdK">Model</span><b>${esc(o.name)}</b></div>${code}<div class="mdKids">${(o.parts || []).map(k => tree(k, depth + 1)).join('')}</div></div>`;
    const p = o.props || {}, col = /^#[0-9a-f]{6}$/i.test(p.Color || '') ? p.Color : '#999999';
    return `<div class="mdNode"><div class="mdRow"><i class="mdSw" style="background:${col}"></i><b>${esc(o.name)}</b><span class="mdK">${esc(p.Shape || 'Block')}${p.Material ? ', ' + esc(p.Material) : ''}</span></div>${code}</div>`;
  }
  function paint(full) {
    const m = cur, me = account(), T = talk, D = full ? dat() : null, S = D ? D.spec : null, K = kindOf(m, D), isM = K === 'model' || K === 'anim';
    $('mdOvT').textContent = m.name;
    const C = T ? T.comments : null, n = T ? T.likes : m.likes | 0;
    const canDel = c => me && (c.uid === me.uid || m.uid === me.uid || owner());
    const useBar = data ? `<div class="hmHead"><h3>Use it in</h3></div><div class="mdUse">${Object.keys(APPS).filter(k => isM || k === 'buildx' || k === 'mod').map(k => `<button class="${k === 'buildx' ? 'pri' : ''}" data-use="${k}">${k === 'buildx' ? 'BuildX' : k === 'mod' ? 'Mod editor' : k === 'model3d' ? 'Studio Prism 3D Model' : 'Studio Prism 3D Animate'}</button>`).join('')}</div>` : '';
    const nums = m.req ? `${KINDS.find(x => x[0] === K)[1]} · ${sizeOf(m)}${isM ? ' · ' + count(m.scripts, 'part with code', 'parts with code') : ''} · from ${SRC[m.src] || 'BuildX'}`
      : `${sizeOf(m)} · ${count(m.uses, 'use', 'uses')} · <span>${count(n, 'like', 'likes')}</span> · ${count(T && C ? C.length : m.comments, 'comment', 'comments')}`;
    const big = K === 'image' && D && typeof D.image === 'string' && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(D.image) ? D.image : '';
    const body = !full ? '<p class="note">Loading…</p>' : !D ? `<p class="note">${esc((T && T.dataError) || 'This could not be read.')}</p>`
      : isM ? (S ? tree(S, 0) + (S.anims && S.anims.length ? `<div class="mdNode"><div class="mdRow"><span class="mdK">Animations</span><b>${S.anims.map(a => esc(a.name)).join(', ')}</b></div></div>` : '') : '<p class="note">The parts could not be read.</p>')
      : K === 'gui' ? ((D.gui && D.gui.els) || []).map(e => `<div class="mdNode"><div class="mdRow"><span class="mdK">${esc(e.type || 'Thing')}</span><b>${esc(e.name || '')}</b>${e.text ? `<span class="mdK">${esc(String(e.text).slice(0, 60))}</span>` : ''}</div>${e.code && String(e.code).trim() ? `<pre class="mdCode">${esc(String(e.code).slice(0, 4000))}</pre>` : ''}</div>`).join('')
      : K === 'sound' ? (typeof D.sound === 'string' && /^data:audio\//.test(D.sound) ? `<audio controls preload="metadata" src="${esc(D.sound)}" style="width:100%"></audio><p class="note">Use it in BuildX with <b>#play_sound = ${esc(m.name)}</b></p>` : '<p class="note">This sound could not be read.</p>')
      : K === 'code' ? `<pre class="mdCode">${esc(String(D.code || '').slice(0, 20000))}</pre>`
      : `<p class="note">${D.tex === 'template' ? 'A texture: it wraps the whole part.' : 'A picture: it goes on every side of a part.'}</p>`;
    const head = { model: 'Parts', anim: 'Parts', gui: 'Things on screen', code: 'Code', image: 'About it', sound: 'Listen' }[K];
    $('mdOvB').innerHTML = `<div class="mdView" id="mdView">${big ? `<img src="${big}" alt="" style="object-fit:contain">` : okPic(m.thumb) ? `<img src="${esc(m.thumb)}" alt="">` : K === 'code' ? '<b class="mdHash">#</b>' : K === 'sound' ? WAVE : ''}</div>
      <div class="mdTop"><div class="t"><h2>${esc(m.name)}</h2><button class="gmBy" data-uid="${esc(m.uid || '')}">by ${esc(m.by)}</button>
        <div class="gmNums">${nums}</div>
        <div class="bar">${m.req ? `<button class="pri" data-acc="${esc(m.rid)}">Accept</button><button data-dec="${esc(m.rid)}">Decline</button>`
          : `<button id="mdLike" class="${T && T.liked ? 'on' : ''}" ${T ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"/></svg>${T && T.liked ? 'Liked' : 'Like'}</button>${me && (me.uid === m.uid || owner()) ? '<button class="bad" id="mdDown">Take it down</button>' : ''}`}</div></div></div>
      ${m.about ? `<p class="gmAbout">${esc(m.about)}</p>` : ''}
      <p class="note" id="mdErr" style="display:none"></p>
      ${useBar}
      <div class="hmHead"><h3>${head}</h3></div>
      <div class="mdTree">${body}</div>
      ${m.req ? '' : `<div class="hmHead"><h3>Comments</h3></div>
      <div class="gmWrite"><textarea id="mdText" placeholder="${me ? 'Write a comment' : 'Sign in to write a comment'}" rows="2"></textarea><button class="pri" id="mdSend">Post</button></div>
      <div id="mdList">${!C ? '<p class="note">Loading comments…</p>' : T.error ? `<p class="note">${esc(T.error)}</p>` : !C.length ? '<p class="note">No comments yet. Be the first!</p>'
        : C.map(c => `<div class="gmCom"><div class="h"><button class="gmBy" data-uid="${esc(c.uid)}">${esc(c.by)}</button><span>${ago(c.at)}</span>${canDel(c) ? `<button class="gmDel" data-del="${esc(c.cid)}">Delete</button>` : ''}</div><p>${esc(c.text)}</p></div>`).join('')}</div>`}`;
  }
  // the turning 3D picture (once per page)
  function mount3d() { const S = spec(), box = $('mdView'), mine = cur; if (!S || !['model', 'anim'].includes(kindOf(cur, dat())) || !box || stop3d) return; HubModel3D.mount(box, S).then(s => { if (cur === mine && box.isConnected && !stop3d) stop3d = s; else s(); }).catch(() => { }); }
  const err = m => { const e = $('mdErr'); if (e) { e.textContent = m || ''; e.style.display = m ? '' : 'none'; } };
  async function onOv(e) {
    const t = e.target.closest('[data-x],[data-use],[data-uid],[data-del],[data-acc],[data-dec],#mdLike,#mdSend,#mdDown'); if (!t) return;
    if (t.dataset.x) return history.back();
    if (!cur) return;
    const m = cur; err('');
    if (t.dataset.uid) { if (window.HubChat && t.dataset.uid) HubChat.profile(t.dataset.uid); return; }
    if (t.dataset.use) { if (!data) return;
      // close this page first and wait for it: opening the app while the back step is still going made the hub close the app again at once
      try { await new Promise(r => { let done = false; const go = () => { if (!done) { done = true; removeEventListener('popstate', go); setTimeout(r, 30); } }; addEventListener('popstate', go); history.back(); setTimeout(go, 700); }); await use(m, data, t.dataset.use); } catch (er) { show2(er.message); } return; }
    if (t.dataset.acc || t.dataset.dec) {
      t.disabled = true;
      try { await call(t.dataset.acc ? 'accept' : 'decline', { rid: m.rid }); dispatchEvent(new Event('hubfeedback')); toast2(t.dataset.acc ? '"' + m.name + '" is in Assets now.' : '"' + m.name + '" was declined.'); list = null; history.back(); }
      catch (er) { t.disabled = false; err(er.message); }
      return;
    }
    if (t.id === 'mdLike') {
      if (!talk) return; const on = !talk.liked; t.disabled = true;
      try { const j = await call('like', { id: m.id, on }); talk.liked = j.liked; talk.likes = j.likes; m.likes = j.likes; } catch (er) { err(er.message); }
      return cur === m && repaint();
    }
    if (t.id === 'mdSend') {
      const text = $('mdText').value.trim(); if (!text) return;
      t.disabled = true;
      try { const j = await call('comment', { id: m.id, text }); if (talk) talk.comments.unshift(j.comment); m.comments = (m.comments | 0) + 1; if (cur === m) repaint(); }
      catch (er) { t.disabled = false; err(er.message); }
      return;
    }
    if (t.id === 'mdDown' || t.dataset.del) {
      // two taps, so a slip of the finger doesn't delete it
      if (!t.classList.contains('sure')) { t.classList.add('sure'); t.textContent = 'Tap again to ' + (t.id === 'mdDown' ? 'take it down' : 'delete'); return; }
      t.disabled = true;
      if (t.id === 'mdDown') { try { await call('remove', { id: m.id }); list = null; history.back(); setTimeout(page, 60); } catch (er) { t.disabled = false; err(er.message); } return; }
      try { await call('uncomment', { cid: t.dataset.del }); if (talk) talk.comments = talk.comments.filter(c => c.cid !== t.dataset.del); m.comments = Math.max(0, (m.comments | 0) - 1); } catch (er) { err(er.message); }
      if (cur === m) repaint();
    }
  }
  // repaint the words but keep the turning 3D picture
  function repaint() { const v = $('mdView'), keep = v ? [...v.childNodes] : []; paint(!!data); const nv = $('mdView'); if (nv && keep.length) { nv.innerHTML = ''; nv.append(...keep); } }
  const toast2 = t => { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 3000); };
  const show2 = t => show('Could not do that', t);

  // ---------- model requests (Outernautica, shown in the Inbox) ----------
  const waiting = () => owner() ? call('requests', null, true).then(j => (j.requests || []).length).catch(() => 0) : Promise.resolve(0);
  async function requests(box) {
    const say = t => { box.innerHTML = `<p class="note">${esc(t)}</p>`; };
    say('Loading…');
    let j; try { j = await call('requests', null, true); } catch (e) { say(e.message); return; }
    if (!box.isConnected) return;
    if (!j.requests.length) { say('No asset requests right now.'); return; }
    box.innerHTML = j.requests.map(r => `<section class="gmReq">${okPic(r.thumb) ? `<img src="${esc(r.thumb)}" alt="">` : '<div></div>'}<div class="t"><b>${esc(r.name)}</b><div>${KINDS.find(x => x[0] === kindOf(r))[1]} · by ${esc(r.by)} · ${sizeOf(r)} · from ${SRC[r.src] || 'BuildX'} · ${ago(r.at)}</div>${r.about ? `<p>${esc(r.about)}</p>` : ''}
      <div class="bar"><button data-look="${esc(r.rid)}">Look at it</button><button class="pri" data-racc="${esc(r.rid)}">Accept</button><button data-rdec="${esc(r.rid)}">Decline</button></div></div></section>`).join('');
    box.onclick = async e => {
      const t = e.target.closest('[data-look],[data-racc],[data-rdec]'); if (!t) return;
      if (t.dataset.look) return showReq(t.dataset.look);
      t.disabled = true;
      try { await call(t.dataset.racc ? 'accept' : 'decline', { rid: t.dataset.racc || t.dataset.rdec }); list = null; dispatchEvent(new Event('hubfeedback')); } catch (er) { t.disabled = false; show2(er.message); return; }
      requests(box);
    };
  }
  // after Outernautica accepts or declines from a request's own page, the Inbox list updates
  addEventListener('popstate', () => { const b = $('fbModelReq'); if (b && b.style.display !== 'none' && !($('mdOv') || {}).classList?.contains('on')) requests(b); });

  return { all, send, mine, page, show, showReq, requests, waiting, use, tile };
})();
window.HubModels = HubModels;
