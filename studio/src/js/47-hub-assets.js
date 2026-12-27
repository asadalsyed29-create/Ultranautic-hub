/* ================= Assets: everything in the hub's Assets, from the tool bar ================= */
// Animate: an Assets tool in the tool bar adds pictures (as picture layers) and sounds (on an audio track).
// 3D Model and 3D Animate: an Assets tool adds models and animated models, every part with its name and code.
const HUBA_API = new URL('../api/mods/models/', location.href).href;
const HUBA_KL = { image: 'Picture', sound: 'Sound', model: 'Model', anim: 'Animated model', gui: 'GUI', code: 'Code' };
const hubaKind = m => ['image', 'sound', 'gui', 'code', 'anim'].includes(m.kind) ? m.kind : 'model';
const hubaPic = t => typeof t === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(t);
let HUBA = { list: null, win: null, flt: 'all', kinds: [], busy: false };
(() => {
  const st = document.createElement('style');
  st.textContent = '#hubassets{position:fixed;inset:0;z-index:9000;background:var(--bg,#121316);color:var(--tx);display:none;flex-direction:column}'
    + '#hubassets .at{display:flex;align-items:center;gap:8px;padding:8px 10px;border-bottom:1px solid var(--ln,#2a2c31)}#hubassets .at b{font-size:16px}'
    + '#hubassets .af{display:flex;gap:6px;flex-wrap:wrap;padding:10px 12px 0}#hubassets .af .btn.on{background:var(--acc);border-color:var(--acc);color:#fff}'
    + '#hubassets input{flex:1;min-width:120px;max-width:320px}'
    + '#hubassets .ag{flex:1;overflow:auto;padding:12px;display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px;align-content:start}'
    + '#hubassets .ac{background:var(--pn,#1b1c20);border:1px solid var(--ln,#2a2c31);cursor:pointer;display:flex;flex-direction:column;text-align:left;padding:0;color:inherit;font:inherit}#hubassets .ac:hover{border-color:var(--acc)}'
    + '#hubassets .ai{aspect-ratio:1;background:#0c0d10;display:flex;align-items:center;justify-content:center;font-size:34px;color:var(--dim);overflow:hidden}#hubassets .ai img{width:100%;height:100%;object-fit:cover}'
    + '#hubassets .an{padding:6px 7px 2px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#hubassets .ak{padding:0 7px 7px;color:var(--dim);font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '#hubassets .am{grid-column:1/-1;color:var(--dim);padding:20px 4px}'
    + '.hubabtn,.hubabtn:hover,#mobbar button[data-m=assets],#mobbar button[data-m=assets]:hover{background:#e8890c!important;color:#fff!important}.hubabtn span,.hubabtn svg,#mobbar button[data-m=assets] span,#mobbar button[data-m=assets] svg{color:#fff!important}';
  document.head.appendChild(st);
})();
async function hubaLoad() {
  try { const r = await fetch(HUBA_API, { cache: 'no-store' }); HUBA.list = ((await r.json()).models || []).sort((a, b) => b.at - a.at); }
  catch (e) { if (!HUBA.list && HUBA.win) $('.ag', HUBA.win).innerHTML = '<div class="am">Assets needs the internet. Check it, then open Assets again.</div>'; return; }
  hubaDraw();
}
// kinds: which kinds this part of Studio Prism can use
function hubaOpen(kinds) {
  HUBA.kinds = kinds; if (!kinds.includes(HUBA.flt)) HUBA.flt = 'all';
  if (!HUBA.win) {
    const q = h('input', { class: 'txt', placeholder: 'Search assets' }); q.addEventListener('input', hubaDraw); q.addEventListener('keydown', e => e.stopPropagation());
    HUBA.win = h('div', { id: 'hubassets' },
      h('div', { class: 'at' }, h('button', { class: 'btn pri', onclick: () => HUBA.win.style.display = 'none' }, '← Back'), h('b', null, 'Assets'), h('div', { style: { flex: 1 } }), q),
      h('div', { class: 'af' }), h('div', { class: 'ag' }));
    HUBA.win.q = q; document.body.append(HUBA.win);
  }
  HUBA.win.style.display = 'flex'; hubaDraw(); hubaLoad();
}
function hubaDraw() {
  const w = HUBA.win; if (!w) return;
  const F = [['all', 'All'], ['image', 'Pictures'], ['sound', 'Sounds'], ['model', 'Models'], ['anim', 'Animated models']].filter(([k]) => k === 'all' || HUBA.kinds.includes(k));
  const af = $('.af', w); af.innerHTML = '';
  for (const [k, n] of F) af.append(h('button', { class: 'btn sm' + (HUBA.flt === k ? ' on' : ''), onclick: () => { HUBA.flt = k; hubaDraw(); } }, n));
  const g = $('.ag', w);
  if (!HUBA.list) { g.innerHTML = '<div class="am">Loading the hub\'s Assets… (needs the internet)</div>'; return; }
  const q = w.q.value.trim().toLowerCase();
  const L = HUBA.list.filter(m => HUBA.kinds.includes(hubaKind(m)) && (HUBA.flt === 'all' || hubaKind(m) === HUBA.flt) && (!q || String(m.name).toLowerCase().includes(q) || String(m.by || '').toLowerCase().includes(q)));
  g.innerHTML = '';
  if (!L.length) { g.innerHTML = '<div class="am">' + (HUBA.list.some(m => HUBA.kinds.includes(hubaKind(m))) ? 'Nothing matches.' : 'Nothing that works here has been published to Assets yet.') + '</div>'; return; }
  for (const m of L) {
    const k = hubaKind(m), pic = h('div', { class: 'ai' });
    if (hubaPic(m.thumb)) pic.append(h('img', { src: m.thumb, alt: '' })); else pic.textContent = k === 'sound' ? '♪' : '▣';
    g.append(h('button', { class: 'ac', onclick: () => hubaAdd(m) }, pic, h('div', { class: 'an' }, m.name), h('div', { class: 'ak' }, HUBA_KL[k] + ' · by ' + (m.by || '?'))));
  }
}
async function hubaAdd(m) {
  if (HUBA.busy) return; HUBA.busy = true; toast('Getting ' + m.name + '…');
  try {
    const r = await fetch(HUBA_API + 'one/' + encodeURIComponent(m.id), { cache: 'no-store' }); const j = await r.json(); if (!r.ok) throw new Error(j.error || '');
    const d = JSON.parse(j.data), k = hubaKind(m);
    fetch(HUBA_API + 'use', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: m.id }) }).catch(() => { });
    HUBA.win.style.display = 'none';
    if (k === 'model' || k === 'anim') s3AddHubModel({ name: m.name, spec: d.spec });
    else {
      const url = k === 'image' ? d.image : d.sound; if (typeof url !== 'string' || !url.startsWith('data:')) throw new Error('That asset is empty');
      const blob = await (await fetch(url)).blob(), ext = (blob.type.split('/')[1] || (k === 'image' ? 'png' : 'mp3')).replace('jpeg', 'jpg').replace('mpeg', 'mp3');
      const md = await addMedia(blob, String(m.name).slice(0, 60) + '.' + ext); if (!md) throw new Error('Could not open it');
      renderLeft();
      if (k === 'image') addMediaClip(md, true); else addAudioClip(md);
      toast('Added ' + m.name);
    }
  } catch (e) { toast(e.message || 'Could not get it. Check your internet and try again.', 4000); }
  HUBA.busy = false;
}
// Animate: first in the tool bar when nothing is picked
railTools = (orig => function () {
  const t = orig.apply(this, arguments);
  if (!selClip() && MSEL.size <= 1) t.unshift({ id: 'assets', n: 'Assets', i: 'cube3', f: () => hubaOpen(['image', 'sound']) });
  return t;
})(railTools);
// 3D Model and 3D Animate: right after Add
s3Rail = (orig => function () {
  orig.apply(this, arguments);
  const r = $('.s3rail', S3.root); if (!r) return;
  const b = h('button', { class: 'hubabtn', html: icon('cube3'), title: 'Assets', onclick: () => hubaOpen(['model', 'anim']) }, h('span', null, 'Assets'));
  r.insertBefore(b, r.children[1] || null);
})(s3Rail);
