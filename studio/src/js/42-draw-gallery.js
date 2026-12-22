/* ================= Nautic Studio: Draw / Photo gallery (shown in the UltraNautic Hub's Gallery tab too) ================= */
/* Done saves the picture (all its layers) to the Gallery on this device. It only goes into the video when you
   press "Add to video", or when it came from the video in the first place (Draw on picture / Edit drawing).
   Gallery = IndexedDB 'nautic-studio-gallery', store 'art': { id, name, mode, w, h, at, thumb, flat (the finished picture), anim, layers: [{ ...meta, png, maskPng }] } */

let GAL_DB = null;
function galDb() {
  if (GAL_DB) return GAL_DB;
  GAL_DB = new Promise((res, rej) => { const r = indexedDB.open('nautic-studio-gallery', 1); r.onupgradeneeded = () => r.result.createObjectStore('art', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => { GAL_DB = null; rej(r.error); }; });
  return GAL_DB;
}
async function galReq(mode, f) { const db = await galDb(); return new Promise((res, rej) => { const tx = db.transaction('art', mode), q = f(tx.objectStore('art')); tx.oncomplete = () => res(q && q.result); tx.onerror = () => rej(tx.error); }); }
const galAll = async () => ((await galReq('readonly', s => s.getAll())) || []).sort((a, b) => b.at - a.at);
const galGet = id => galReq('readonly', s => s.get(id));
const galPut = rec => galReq('readwrite', s => s.put(rec));
const galDel = id => galReq('readwrite', s => s.delete(id));

// the picture in the editor, saved to the gallery (a new entry, or the one it was opened from)
async function galSaveCurrent() {
  if (DW.tf) phTfApply();
  const layers = [];
  for (const L of DW.layers) layers.push({ id: L.id, name: L.name, vis: L.vis, op: L.op, blend: L.blend, lock: L.lock, kind: L.kind, adj: L.adj, text: L.text, fx: L.fx, clip: L.clip, hold: L.hold, maskOff: L.maskOff,
    png: L.kind === 'adj' ? null : await canvasBlob(L.cv), maskPng: L.mask ? await canvasBlob(L.mask) : null });
  const flat = docFlat(), s = Math.min(1, 320 / Math.max(DW.w, DW.h)), th = newLayerCanvas(Math.max(1, Math.round(DW.w * s)), Math.max(1, Math.round(DW.h * s)));
  th.getContext('2d').drawImage(flat, 0, 0, th.width, th.height);
  let id = DW.galId || (DW.clip && DW.clip.galId), old = id ? await galGet(id) : null;
  if (!old) id = uid();
  const n = old ? old.name : DW.clip && DW.clip.name ? DW.clip.name : (DW.mode === 'photo' ? (DW.name || 'Photo') : 'Drawing') + ' ' + ((await galAll()).length + 1);
  const flatBlob = await canvasBlob(flat);
  await galPut({ id, name: n, mode: DW.mode, w: DW.w, h: DW.h, at: Date.now(), thumb: await canvasBlob(th), flat: flatBlob, anim: DW.anim && DW.anim.on ? { on: true, fps: DW.anim.fps, loop: DW.anim.loop } : null, layers: JSON.parse(JSON.stringify(layers.map(l => ({ ...l, png: null, maskPng: null })))).map((l, i) => ({ ...l, png: layers[i].png, maskPng: layers[i].maskPng })) });
  DW.galId = id; if (DW.clip) DW.clip.galId = id; else try { localStorage.setItem('studio-last-art', id); } catch (e) { }
  return { n, flat: flatBlob };
}
async function galOpen(rec, mode) {
  toast('Opening…', 6000);
  const load = async b => { const c = newLayerCanvas(rec.w, rec.h); if (b) { const bm = await createImageBitmap(b); c.getContext('2d').drawImage(bm, 0, 0, rec.w, rec.h); } return c; };
  const layers = [];
  for (const l of rec.layers) { const L = { ...l, cv: await load(l.png) }; delete L.png; delete L.maskPng; if (l.maskPng) L.mask = await load(l.maskPng); layers.push(L); }
  await openDraw(null, { src: layers[0].cv, w: rec.w, h: rec.h, layers, mode: mode || rec.mode, name: rec.name, galId: rec.id });
  if (rec.anim) DW.anim = Object.assign({}, rec.anim);
  toast(rec.name);
}

openDraw = (orig => function (c, opts) { DW.galId = opts && opts.galId || null; return orig.apply(this, arguments); })(openDraw);

// Done = save to the gallery; "Add to video" = save and put it on the timeline
closeDraw = (orig => async function (save, toVideo) {
  if (!save) return orig.apply(this, arguments);
  let r;
  try { toast('Saving…', 8000); r = await galSaveCurrent(); } catch (e) { toast('Could not save to the gallery'); return; }
  if (DW.clip || toVideo) return orig.call(this, true);
  DW.on = false; DW.root.remove(); toast('Saved');
  // saved; the picture can also go to the phone
  const fname = r.n.replace(/[^\w\- ]+/g, '').trim() || 'drawing';
  modal('Saved to your gallery', h('div', { class: 'note', style: { color: 'var(--tx)', fontSize: '13px' } }, '"' + r.n + '" is in your Gallery here and in the UltraNautic Hub. Open it again any time to keep drawing.'),
    [{ l: 'Save picture to phone', onClick: () => { downloadBlob(r.flat, fname + '.png'); } }, { l: 'OK', pri: 1 }]);
})(closeDraw);

buildDrawUI = (orig => function () {
  orig.apply(this, arguments);
  const done = $('.dwtop .btn.pri', DW.root); if (!done) return;
  if (!DW.clip) done.before(h('button', { class: 'btn dwvid', onclick: () => closeDraw(true, true) }, h('span', { class: 'lg' }, 'Add to video'), h('span', { class: 'sm' }, 'Video')));
})(buildDrawUI);

// the gallery on the Draw / Photo start screen
editorStart = (orig => function (mode) {
  orig.apply(this, arguments);
  const all = $$('.estart'), body = all[all.length - 1]; if (!body) return;
  const bg = body.closest('.modal-bg'), box = h('div');
  body.querySelector('.ebigs').after(box);
  const fill = async () => {
    let list = []; try { list = await galAll(); } catch (e) { }
    box.innerHTML = '';
    box.append(h('div', { class: 'sect' }, 'Gallery'));
    if (!list.length) { box.append(h('div', { class: 'note' }, 'Nothing saved yet. Press Done in the editor to save a picture here.')); return; }
    const g = h('div', { class: 'grid' });
    for (const r of list) {
      const url = URL.createObjectURL(r.thumb);
      g.append(h('div', { class: 'tile media', onclick: () => { if (bg) bg.remove(); closeSheets(); galOpen(r, mode); } },
        h('img', { src: url, alt: '' }),
        h('div', { class: 'nm' }, r.name),
        h('button', { class: 'galdel', title: 'Delete', html: icon('trash'), onclick: async e => { e.stopPropagation(); if (await confirmBox('Delete "' + r.name + '" from the gallery?', 'Delete', 'Keep')) { await galDel(r.id); fill(); } } })));
    }
    box.append(g);
  };
  fill();
  const hint = $('.hint', body); if (hint) hint.textContent = 'Draw, Photo and Animate share your work: switch at the top of the editor any time, and your layers come along. Done saves the picture to the Gallery. Add to video puts it on the video.';
})(editorStart);

// the hub's Gallery tab opens a picture here with studio/?gal=<id>
(function galFromLink() {
  const id = new URLSearchParams(location.search).get('gal'); if (!id) return;
  const go = async () => { try { const r = await galGet(id); if (r) { history.replaceState(null, '', location.pathname); await galOpen(r); } else toast('That picture is not in the gallery any more'); } catch (e) { toast('Could not open the gallery'); } };
  if (document.readyState === 'complete') setTimeout(go, 400); else addEventListener('load', () => setTimeout(go, 400));
})();

/* ---------- keep the last picture: Draw and Photo save by themselves and open where you left off ---------- */
const GAL_LAST = 'studio-last-art';
let GAL_N = 0; const GAL_TAG = new WeakMap();
// what the picture looks like now, as a short mark: changes whenever an edit, undo or redo happens
const galMark = () => { const t = DW.undo[DW.undo.length - 1]; if (t && !GAL_TAG.has(t)) GAL_TAG.set(t, ++GAL_N); return DW.undo.length + ':' + DW.redo.length + ':' + (t ? GAL_TAG.get(t) : 0); };
let GAL_SAVED = null, GAL_BUSY = false;
async function galAutoSave() {
  if (!DW.on || DW.clip || DW.tf || DW.stroking || GAL_BUSY) return;
  const m = galMark(); if (m === GAL_SAVED || !DW.undo.length && !DW.galId) return;
  GAL_BUSY = true;
  try { await galSaveCurrent(); GAL_SAVED = m; } catch (e) { }
  GAL_BUSY = false;
}
setInterval(galAutoSave, 3000);
document.addEventListener('visibilitychange', () => { if (document.hidden) galAutoSave(); });
openDraw = (orig => async function (c, opts) {
  const r = await orig.apply(this, arguments);
  GAL_SAVED = galMark(); if (DW.galId && !DW.clip) localStorage.setItem(GAL_LAST, DW.galId);
  return r;
})(openDraw);
// Cancel no longer throws work away (it is saved already): it closes the picture and shows the start screen
closeDraw = (orig => async function (save) {
  if (save || DW.clip) return orig.apply(this, arguments);
  const mode = DW.mode; GAL_SAVED = null; await galAutoSave();
  DW.on = false; DW.root.remove(); if (DW.galId) toast('Saved to your gallery');
  editorStart(mode, true);
})(closeDraw);
// opening Draw or Photo picks up the last picture you worked on
editorStart = (orig => function (mode, pick) {
  const id = localStorage.getItem(GAL_LAST), sc = selClip();
  if (pick || !id || (sc && sc.type === 'image')) return orig.apply(this, arguments);
  galGet(id).then(rec => { if (rec && !DW.on) galOpen(rec, mode); else orig.call(this, mode); }, () => orig.call(this, mode));
})(editorStart);
