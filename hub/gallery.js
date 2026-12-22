// Gallery tab: the drawings and photos saved with Done in Nautic Studio (Draw / Photo), kept on this device.
// Nautic Studio writes them to IndexedDB 'nautic-studio-gallery' (same site), store 'art'.
(() => {
  const $ = id => document.getElementById(id);
  const db = () => new Promise((res, rej) => { const r = indexedDB.open('nautic-studio-gallery', 1); r.onupgradeneeded = () => r.result.createObjectStore('art', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const req = async (mode, f) => { const d = await db(); return new Promise((res, rej) => { const tx = d.transaction('art', mode), q = f(tx.objectStore('art')); tx.oncomplete = () => { res(q && q.result); d.close(); }; tx.onerror = () => { rej(tx.error); d.close(); }; }); };
  const urls = [];
  function build() {
    if ($('p-gallery')) return;
    const st = document.createElement('style');
    st.textContent = '#galGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-top:14px}.galItem{border:1px solid rgba(255,255,255,.14);background:rgba(0,0,0,.35);display:flex;flex-direction:column}.galItem img{width:100%;aspect-ratio:1;object-fit:contain;background:#d9dce0;display:block;cursor:pointer}.galItem b{font-size:13px;padding:6px 8px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.galItem small{font-size:11px;opacity:.65;padding:0 8px 6px}.galItem .row{display:flex;flex-wrap:wrap;gap:4px;padding:0 6px 6px}.galItem .row button{flex:1;padding:6px 4px;font-size:12px}';
    document.head.appendChild(st);
    const b = document.createElement('button'); b.dataset.tab = 'gallery'; b.textContent = 'Gallery';
    $('tabs').insertBefore(b, $('tabs').querySelector('[data-tab="updates"]'));
    const nb = document.createElement('button'); nb.dataset.tab = 'gallery';
    nb.innerHTML = '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16"/><path d="M3 17l5-5 4 4 3-3 6 6"/><circle cx="15.5" cy="8.5" r="1.5"/></svg>Gallery';
    $('bnav').appendChild(nb);
    const p = document.createElement('div'); p.className = 'page'; p.id = 'p-gallery';
    p.innerHTML = '<h2 style="margin:0">Gallery</h2><p style="opacity:.75;margin:6px 0 0">Your drawings and photos from Nautic Studio. Press Done in Draw or Photo to save one here.</p><div id="galGrid"></div>';
    $('p-help').parentNode.insertBefore(p, $('p-help'));
    for (const x of [b, nb]) x.addEventListener('click', page);
  }
  async function page() {
    const g = $('galGrid'); if (!g) return;
    let list = [];
    try { list = ((await req('readonly', s => s.getAll())) || []).sort((a, b) => b.at - a.at); } catch (e) { g.innerHTML = '<p>The gallery could not be opened on this device.</p>'; return; }
    while (urls.length) URL.revokeObjectURL(urls.pop());
    g.innerHTML = '';
    if (!list.length) { g.innerHTML = '<p style="opacity:.75">Nothing here yet.</p>'; return; }
    for (const r of list) {
      const card = document.createElement('div'); card.className = 'galItem';
      const img = document.createElement('img'); img.alt = ''; img.src = URL.createObjectURL(r.thumb); urls.push(img.src);
      const nm = document.createElement('b'); nm.textContent = r.name;
      const dt = document.createElement('small'); dt.textContent = (r.mode === 'photo' ? 'Photo' : 'Drawing') + ' · ' + new Date(r.at).toLocaleDateString();
      const row = document.createElement('div'); row.className = 'row';
      const btn = (t, f, pri) => { const x = document.createElement('button'); x.textContent = t; if (pri) x.className = 'pri'; x.onclick = f; row.appendChild(x); };
      const edit = () => openApp('studio/?gal=' + encodeURIComponent(r.id));
      img.onclick = edit;
      btn('Edit', edit, true);
      btn('Save', () => { const u = URL.createObjectURL(r.flat || r.thumb), a = document.createElement('a'); a.href = u; a.download = (r.name.replace(/[^\w\- ]+/g, '').trim() || 'drawing') + '.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); });
      btn('Delete', async () => { if (await confirmBox('Delete "' + r.name + '" from your gallery?')) { await req('readwrite', s => s.delete(r.id)); page(); } });
      card.append(img, nm, dt, row); g.appendChild(card);
    }
  }
  build();
  // coming back from Nautic Studio: show what was just saved
  addEventListener('popstate', () => setTimeout(() => { if ($('p-gallery') && $('p-gallery').classList.contains('on')) page(); }, 50));
  window.HubGallery = { page };
})();
