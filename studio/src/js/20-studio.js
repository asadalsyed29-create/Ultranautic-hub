/* ================= Nautic Studio: shell (name, storage, tool rail) ================= */
const STUDIO_VER = 12;
document.title = 'Nautic Studio';
Object.assign(ICONS, {
  shape: 'M4 4h7v7H4zM17.5 4.5l3.5 6h-7zM17.5 20a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM4 14h7v6H4z',
  cam: 'M3 7h11v10H3zM14 10l7-3v10l-7-3',
  parent: 'M6 4v6a4 4 0 0 0 4 4h8M14 10l4 4-4 4M6 4h0',
  mblur: 'M9 12h12M3 8h8M5 16h8M15 7l4 5-4 5',
  matte: 'M4 4h12v12H4zM8 8h12v12H8z',
  marker: 'M6 3h12v13l-6 5-6-5z',
  beat: 'M3 12h3l2-6 4 12 3-9 2 3h4',
  grid: 'M4 4h16v16H4zM9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16',
  voice: 'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3M3 8v6M21 8v6',
  canvasbg: 'M3 5h18v14H3zM3 15l5-5 4 4 3-3 6 6',
  opacity: 'M12 3l6 7a7 7 0 1 1-12 0z M6 14h12',
  rot90: 'M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4',
  blend: 'M9 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM15 21a6 6 0 1 0 0-12 6 6 0 0 0 0 12z',
  chroma: 'M4 20l6-14 4 9 2-4 4 9zM4 20h16',
  back2: 'M15 5l-7 7 7 7',
  sym: 'M12 3v18M8 7l-4 5 4 5M16 7l4 5-4 5',
  persp: 'M2 20L12 6l10 14M7 20l5-14 5 14M2 20h20',
  frames: 'M3 3h18v18H3zM3 11h10M13 3v18M13 14h8',
  tone: 'M6 6h.01M10 6h.01M14 6h.01M18 6h.01M8 10h.01M12 10h.01M16 10h.01M6 14h.01M10 14h.01M14 14h.01M18 14h.01M8 18h.01M12 18h.01M16 18h.01',
  refwin: 'M3 4h12v9H3zM9 13v4h12V8h-6',
  timelapse: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2M3 3l3 3',
  rotv: 'M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4',
  looks: 'M12 3a9 9 0 1 0 0 18 3 3 0 0 0 0-6 3 3 0 0 1 0-6 3 3 0 0 0 0-6z',
  retouch: 'M12 3l2.5 5.5L20 10l-4.2 3.8L17 20l-5-3-5 3 1.2-6.2L4 10l5.5-1.5z',
  border: 'M3 3h18v18H3zM7 7h10v10H7z',
  compare: 'M12 3v18M3 5h18v14H3z',
  sliders: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4',
  collage: 'M3 3h8v10H3zM13 3h8v6h-8zM13 11h8v10h-8zM3 15h8v6H3z',
  sky: 'M3 17h18M6 13a6 6 0 0 1 12 0M12 3v3M4.2 6.2l2 2M19.8 6.2l-2 2',
  persfix: 'M5 4h14l-3 16H8z',
  speedc: 'M3 18c4 0 4-12 9-12s5 12 9 12',
  reverse: 'M9 5L4 10l5 5M4 10h11a5 5 0 0 1 0 10h-3',
  tag: 'M3 12V3h9l9 9-9 9z'
});

/* ---------- storage: its own database; the first time it brings over the Nautic Editor project ---------- */
async function studioImportOld() {
  try {
    if (localStorage.getItem('studio-imported')) return;
    const have = await dbGet('kv', 'project'); if (have) { localStorage.setItem('studio-imported', '1'); return; }
    const old = await new Promise(res => { const r = indexedDB.open('framewright'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); r.onupgradeneeded = () => { try { r.transaction.abort(); } catch (e) { } res(null); }; });
    if (!old || !old.objectStoreNames.contains('kv')) { localStorage.setItem('studio-imported', '1'); return; }
    const get = (st, k) => new Promise(res => { const q = old.transaction(st).objectStore(st).get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(null); });
    const keys = st => new Promise(res => { const q = old.transaction(st).objectStore(st).getAllKeys(); q.onsuccess = () => res(q.result); q.onerror = () => res([]); });
    for (const k of await keys('kv')) { const v = await get('kv', k); if (v != null) await dbPut('kv', k, v); }
    if (old.objectStoreNames.contains('media')) for (const k of await keys('media')) { const v = await get('media', k); if (v) await dbPut('media', k, v); }
    old.close(); localStorage.setItem('studio-imported', '1');
  } catch (e) { console.warn('import', e); }
}
restore0 = (orig => async function () { await studioImportOld(); return orig.apply(this, arguments); })(restore0);

/* ---------- new clip kinds ---------- */
Object.assign(VISUAL, { shape: 1, camera: 1 });
TYPE_ICON.shape = 'shape'; TYPE_ICON.camera = 'cam';
clipLabel = (orig => function (c) { if (c.type === 'shape') return (SHAPE_KINDS[c.shape.kind] || 'Shape'); if (c.type === 'camera') return 'Camera'; return orig(c); })(clipLabel);
tabsFor = (orig => function (c) {
  if (c && c.type === 'shape') return [['shape', 'Shape'], ['clip', 'Transform'], ['anim', 'Animation'], ['motion', 'Motion'], ['effects', 'Effects']];
  if (c && c.type === 'camera') return [['camera', 'Camera']];
  const t = orig(c);
  if (c && ['video', 'image', 'text', 'sticker'].includes(c.type)) t.splice(Math.min(t.length, 3), 0, ['motion', 'Motion']);
  if (c && (c.type === 'video' || c.type === 'audio')) { const a = t.find(x => x[0] === 'audio'); if (a) a[1] = 'Audio'; }
  return t;
})(tabsFor);
renderInspector = (orig => function () {
  const c = selClip();
  if (MSEL.size <= 1 && c && ['shape', 'camera', 'motion'].includes(RTAB) || (MSEL.size <= 1 && c && (c.type === 'shape' || c.type === 'camera'))) {
    const tabs = tabsFor(c); if (!tabs.some(t => t[0] === RTAB) || (lastInsKind !== c.type && !KEYJUMP)) RTAB = tabs[0][0];
    lastInsKind = c.type;
    const own = { shape: insShape, camera: insCamera, motion: insMotion }[RTAB];
    if (own) {
      const nav = $('#rtabs'); nav.innerHTML = '';
      for (const [id, n] of tabs) nav.append(h('button', { class: id === RTAB ? 'on' : '', onclick: () => { RTAB = id; renderInspector(); } }, n));
      const b = $('#rbody'), st = b.scrollTop; b.innerHTML = ''; INS.live = []; own(b, c); b.scrollTop = st; return;
    }
  }
  return orig.apply(this, arguments);
})(renderInspector);

/* ---------- the tool rail: what you can do right now (changes with what is picked) ---------- */
let RAIL_BACK = false;
function railTools() {
  const c = MSEL.size > 1 ? null : selClip();
  const T_ = (id, n, i, f, on) => ({ id, n, i, f, on });
  const lib = id => () => { LTAB = id; renderLeftTabs(); renderLeft(); if (isMob()) { if ($('#left').classList.contains('open') && railOpen === id) { closeSheets(); railOpen = null; return; } openSheet('left'); railOpen = id; } };
  const ins = (tab, grp) => () => { RTAB = tab; renderInspector(); if (isMob()) openSheet('right'); railOpen = 'i:' + tab; if (grp) requestAnimationFrame(() => insScrollTo(grp)); };
  if (MSEL.size > 1) return [T_('back', 'Back', 'back2', () => { MSEL.clear(); TL.multi = false; SEL = null; refreshAll(); }), T_('edit', 'Change all', 'sliders', () => { renderInspector(); if (isMob()) openSheet('right'); }), T_('del', 'Delete', 'trash', opDelete), T_('dup', 'Duplicate', 'dup', opDuplicate)];
  if (!c) return [
    T_('media', 'Media', 'media', lib('media')), T_('audio', 'Audio', 'audio', lib('audio')), T_('text', 'Text', 'text', lib('text')), T_('stickers', 'Stickers', 'sticker', lib('stickers')),
    T_('shapes', 'Shapes', 'shape', lib('shapes')), T_('effects', 'Effects', 'effect', lib('effects')), T_('trans', 'Transitions', 'transition', lib('trans')), T_('filters', 'Filters', 'filter', lib('filters')),
    T_('adjust', 'Adjust', 'adjust', lib('adjust')), T_('camera', 'Camera', 'cam', () => addCameraClip()), T_('draw', 'Draw', 'dbrush', lib('draw')), T_('canvas', 'Canvas', 'canvasbg', () => { SEL = null; RTAB = 'project'; renderInspector(); if (isMob()) openSheet('right'); requestAnimationFrame(() => insScrollTo('Background')); }),
    T_('ratio', 'Ratio', 'ratio', () => { SEL = null; RTAB = 'project'; renderInspector(); if (isMob()) openSheet('right'); }), T_('rec', 'Voiceover', 'mic', opRecord), T_('marker', 'Marker', 'marker', () => toggleMarker(T)), T_('beats', 'Beats', 'beat', beatsDialog), T_('guides', 'Guides', 'grid', guidesMenu)];
  const vis = ['video', 'image', 'text', 'sticker', 'shape'].includes(c.type), med = c.type === 'video' || c.type === 'image';
  const out = [T_('back', 'Back', 'back2', () => { SEL = null; SELKF = null; MSEL.clear(); closeSheets(); refreshAll(); })];
  if (c.type === 'text') out.push(T_('tedit', 'Edit text', 'text', ins('text')), T_('font', 'Style', 'font', ins('text', 'Style')));
  if (c.type === 'sticker') out.push(T_('st', 'Sticker', 'sticker', ins('sticker')));
  if (c.type === 'shape') out.push(T_('sh', 'Shape', 'shape', ins('shape')), T_('shfill', 'Fill', 'dfill', ins('shape', 'Fill')), T_('shline', 'Outline', 'dline', ins('shape', 'Outline')), T_('trim', 'Trim path', 'curve', ins('shape', 'Trim path')));
  if (c.type === 'camera') out.push(T_('cam', 'Camera', 'cam', ins('camera')));
  out.push(T_('split', 'Split', 'split', opSplit));
  if (med || c.type === 'audio') out.push(T_('speed', 'Speed', 'speed', ins(c.type === 'audio' ? 'audio' : 'clip', 'Timing')));
  if (c.type === 'video' || c.type === 'audio') out.push(T_('vol', 'Volume', 'vol', ins('audio')), T_('vfx', 'Voice effects', 'voice', ins('audio', 'Voice effects')), T_('beats', 'Beats', 'beat', () => beatsFor(c)), T_('caps', 'Captions', 'text', () => capDialog(c)));
  if (vis || c.type === 'camera') out.push(T_('key', 'Keyframe', 'key', opKey));
  if (vis) out.push(T_('anim', 'Animation', 'transition', ins('anim')), T_('fx', 'Effects', 'effect', () => { APPLY_TO = 'clip'; lib('effects')(); }));
  if (med) out.push(T_('filt', 'Filters', 'filter', ins('adjust', 'Filter')), T_('adj', 'Adjust', 'adjust', ins('adjust', 'Adjust')), T_('mask', 'Mask', 'matte', ins('mask')), T_('chroma', 'Chroma key', 'chroma', ins('adjust', 'Chroma key')), T_('crop', 'Crop', 'crop', ins('clip', 'Crop')));
  if (vis) out.push(T_('mirror', 'Mirror', 'flipH', () => { c.flipH = !c.flipH; chg(true); renderInspector(); }), T_('rot90', 'Rotate', 'rot90', () => { setProp(c, 'rot', Math.round((propsAt(c, clamp(T - c.start, 0, c.dur)).rot + 90) / 90) * 90); chg(true); refreshInspectorValues(); }),
    T_('opac', 'Opacity', 'opacity', ins('clip', 'Transform')), T_('blend', 'Blend', 'blend', ins('clip', 'Transform')), T_('mblur', 'Motion blur', 'mblur', ins('motion', 'Motion blur')), T_('parent', 'Follow', 'parent', ins('motion', 'Follow another layer')), T_('track', 'Track', 'track', () => trackDialog(c)), T_('matte', 'Use as mask', 'matte', ins('motion', 'Mask the layer below')));
  if (c.type === 'image') out.push(T_('draw', 'Draw on it', 'dbrush', () => openDraw(c, { mode: 'draw' })), T_('photo', 'Photo edit', 'image', () => openDraw(c, { mode: 'photo' })));
  if (c.type === 'video') out.push(T_('freeze', 'Freeze', 'freeze', opFreeze), T_('detach', 'Extract audio', 'detach', opDetach));
  if (['effect', 'filter', 'adjust'].includes(c.type)) out.push(T_('lay', 'Settings', 'sliders', ins('layer')));
  out.push(T_('dup', 'Duplicate', 'dup', opDuplicate), T_('front', 'Bring up', 'fwd', () => moveLayer(1)), T_('backl', 'Send down', 'back', () => moveLayer(-1)), T_('del', 'Delete', 'trash', opDelete));
  return out;
}
let railOpen = null, railKey = '';
function renderRail() {
  const b = $('#mobbar'); if (!b) return;
  const tools = railTools(), key = tools.map(t => t.id).join(',') + '|' + (SEL || '') + MSEL.size;
  if (key === railKey && b.childElementCount) return;
  railKey = key; b.innerHTML = '';
  const c = selClip();
  if (c && MSEL.size <= 1) b.append(h('div', { class: 'railhd' }, clipLabel(c)));
  for (const t of tools) b.append(h('button', { 'data-m': t.id, class: t.id === 'back' ? 'railback' : t.id === 'del' ? 'raildel' : '', html: icon(t.i), title: t.n, onclick: () => { t.f(); renderRail(); } }, h('span', null, t.n)));
  b.scrollTop = 0; b.scrollLeft = 0;
}
renderMobBar = renderRail;
updMobBar = function () { };
refreshAll = (orig => function () { orig.apply(this, arguments); renderRail(); })(refreshAll);
function insScrollTo(title) {
  const b = $('#rbody'); if (!b) return;
  const hs = $$('h4, .grp > h4, .grp h4', b).concat($$('.row > label', b));
  const t = hs.find(e => e.textContent.trim().toLowerCase().startsWith(title.toLowerCase()));
  if (t) { const g = t.closest('.grp') || t.closest('.row') || t; b.scrollTop = g.offsetTop - b.offsetTop - 4; g.classList.add('flash'); setTimeout(() => g.classList.remove('flash'), 900); }
}

/* ---------- the header: name, version ---------- */
(function studioHeader() {
  const go = () => {
    const br = $('#top .brand span'); if (br) br.textContent = 'Nautic Studio';
    const v = h('span', { class: 'betatag' }, 'Beta'); const brand = $('#top .brand'); if (brand && !$('.betatag')) brand.append(v);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();

/* ---------- one control row between the picture and the timeline: time, play, and the timeline tools ---------- */
(function mergeBars() {
  const go = () => {
    const tl = $('#tltools'), tr = $('#transport'); if (!tl || !tr || tl.dataset.merged) return; tl.dataset.merged = 1;
    const left = h('div', { class: 'tlplay' }); left.append($('#tc'), $('#bStart'), $('#bPrevF'), $('#playBtn'), $('#bNextF'), $('#bEnd'));
    tl.prepend(left, h('div', { class: 'div' }));
    tl.append(h('div', { class: 'div' }), $('#bSnap'), $('#bFull'));
    tr.style.display = 'none';
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();

/* ---------- sound: phones start the audio engine only from a tap, so wake it on the first touch anywhere ---------- */
(function unlockAudio() {
  const go = () => { try { actx(); if (AC.state !== 'running') AC.resume().then(() => { if (PLAY.on) syncMedia(T, true); }); } catch (e) { } };
  addEventListener('pointerdown', go, true); addEventListener('keydown', go, true);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && AC && AC.state !== 'running') go(); });
})();
