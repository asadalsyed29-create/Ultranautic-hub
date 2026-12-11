/* ================= Nautic Studio: frame-by-frame animation in Draw ================= */
/* every layer is a frame unless it is marked "Show on every frame" (backgrounds, ground lines);
   onion skin shows the frame before in red and the frame after in blue; the result goes to Animate as a looping clip */

ICONS.fprev = 'M15 5l-7 7 7 7M6 5v14'; ICONS.fnext = 'M9 5l7 7-7 7M18 5v14';
ICONS.track = 'M12 3v4M12 17v4M3 12h4M17 12h4M8 8h8v8H8z';
ICONS.flipbook = 'M4 5h11v14H4zM8 3h11v14M7 9h5M7 13h4';
DW_TOOLS.push(['flipbook', 'Animation', 'flipbook']);
Object.assign(DW_PREF, Object.assign({ onB: 1, onA: 1, onOp: 30 }, DW_PREF));

const isFrameL = L => L && !L.hold && L.kind !== 'adj' && L.kind !== 'text';
function dwFrames() { return DW.layers.filter(isFrameL); }
function dwCurFrame() { const L = DW.layers[DW.cur]; if (isFrameL(L)) { DW.anim.last = L.id; return L; } const f = dwFrames(); return f.find(x => x.id === DW.anim.last) || f[f.length - 1]; }

// only the current frame shows (plus the always-shown layers)
docRender = (orig => function (live) {
  if (!DW.anim || !DW.anim.on) return orig.apply(this, arguments);
  const show = DW.anim.show || dwCurFrame(), saved = DW.layers.map(L => L.vis);
  for (const L of DW.layers) if (isFrameL(L) && L !== show) L.vis = false;
  try { return orig.apply(this, arguments); } finally { DW.layers.forEach((L, i) => { L.vis = saved[i]; }); }
})(docRender);

/* ---------- onion skin ---------- */
const ONION = new Map();
function onionImg(L, col) {
  const key = L.id + ':' + (L.ver || 0) + ':' + col; let c = ONION.get(key); if (c) return c;
  c = newLayerCanvas(DW.w, DW.h); const x = c.getContext('2d'); x.drawImage(L.cv, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, DW.w, DW.h);
  if (ONION.size > 40) ONION.clear(); ONION.set(key, c); return c;
}
dwDraw = (orig => function () {
  orig.apply(this, arguments);
  if (!DW.on || !DW.anim || !DW.anim.on || DW.anim.playing || !DW_PREF.onOp) return;
  const fr = dwFrames(), cur = dwCurFrame(), i = fr.indexOf(cur); if (i < 0) return;
  const x = DW.x, v = DW.view, d = DW.dpr, o = DW.off || { x: 0, y: 0 };
  x.save(); x.setTransform(d * v.z, 0, 0, d * v.z, d * (v.x + o.x), d * (v.y + o.y));
  for (let k = 1; k <= DW_PREF.onB; k++) { const L = fr[i - k] || (DW.anim.loop && fr.length > 2 ? fr[(i - k + fr.length) % fr.length] : null); if (L && L !== cur) { x.globalAlpha = DW_PREF.onOp / 100 / k; x.drawImage(onionImg(L, '#e0303a'), 0, 0); } }
  for (let k = 1; k <= DW_PREF.onA; k++) { const L = fr[i + k] || (DW.anim.loop && fr.length > 2 ? fr[(i + k) % fr.length] : null); if (L && L !== cur) { x.globalAlpha = DW_PREF.onOp / 100 / k; x.drawImage(onionImg(L, '#2f7cf0'), 0, 0); } }
  x.restore();
})(dwDraw);

/* ---------- frame bar ---------- */
function dwAnimBar() {
  let bar = DW.root && $('.dwanim', DW.root);
  if (!DW.anim || !DW.anim.on) { if (bar) bar.remove(); return; }
  if (!bar) { bar = h('div', { class: 'dwanim' }); DW.stageEl.append(bar); }
  bar.innerHTML = ''; const fr = dwFrames(), cur = dwCurFrame(), i = fr.indexOf(cur);
  const go = j => { const L = fr[(j + fr.length) % fr.length]; if (!L) return; DW.cur = DW.layers.indexOf(L); DW.anim.last = L.id; dwRender(); dwAnimBar(); if (typeof dwLayersSheetRefresh === 'function') dwLayersSheetRefresh(); };
  const tb = (ic, t, f) => h('button', { class: 'tb', title: t, html: icon(ic), onclick: f });
  bar.append(tb('fprev', 'Frame before', () => go(i - 1)), tb(DW.anim.playing ? 'pause' : 'play', 'Play', dwAnimPlay), tb('fnext', 'Frame after', () => go(i + 1)),
    h('span', { class: 'dwfnum' }, (i + 1) + ' / ' + fr.length),
    h('button', { class: 'btn sm', onclick: () => dwAddFrame(false) }, 'New frame'), h('button', { class: 'btn sm', onclick: () => dwAddFrame(true) }, 'Copy frame'));
}
function dwAddFrame(copy) {
  const cur = dwCurFrame(), at = cur ? DW.layers.indexOf(cur) + 1 : DW.layers.length, n = dwLayer('Frame ' + (dwFrames().length + 1));
  if (copy && cur) { n.cv.getContext('2d').drawImage(cur.cv, 0, 0); Object.assign(n, { op: cur.op, blend: cur.blend }); }
  DW.layers.splice(at, 0, n); DW.cur = at; DW.anim.last = n.id; dwRender(); dwAnimBar();
}
let dwAnimT = 0;
function dwAnimPlay() {
  const A = DW.anim; if (A.playing) { A.playing = false; A.show = null; clearInterval(dwAnimT); dwRender(); dwAnimBar(); return; }
  const fr = dwFrames(); if (fr.length < 2) { toast('Add a second frame first'); return; }
  A.playing = true; let k = Math.max(0, fr.indexOf(dwCurFrame()));
  dwAnimT = setInterval(() => { if (!DW.on || !A.playing) { clearInterval(dwAnimT); A.playing = false; A.show = null; return; } k = (k + 1) % fr.length; A.show = fr[k]; const s = $('.dwfnum', DW.root); if (s) s.textContent = (k + 1) + ' / ' + fr.length; dwRender(); }, 1000 / (A.fps || 12));
  dwAnimBar();
}

/* ---------- tool panel ---------- */
function flipbookUI(o) {
  if (!DW.anim) DW.anim = { on: false, fps: 12, loop: true };
  const A = DW.anim;
  o.append(h('div', { class: 'phtitle' }, 'Animation'));
  o.append(h('div', { class: 'dwo' }, h('label', null, ''), checkBox('Frame by frame animation', !!A.on, v => { A.on = v; if (!v && A.playing) dwAnimPlay(); if (v && !dwFrames().length) dwAddFrame(false); dwAnimBar(); dwRender(); dwToolUI(); })));
  if (!A.on) { o.append(h('div', { class: 'hint' }, 'Turn it on and every layer becomes a frame. Draw a frame, tap Copy frame or New frame, change it a little, and play.')); return; }
  o.append(rangeRow('Frame rate', { min: 1, max: 30, step: 1, value: A.fps, onInput: v => { A.fps = v; if (A.playing) { dwAnimPlay(); dwAnimPlay(); } } }));
  o.append(rangeRow('Onion skin', { min: 0, max: 80, step: 1, value: DW_PREF.onOp, suf: '%', onInput: v => { DW_PREF.onOp = v; savePref(); dwRender(); } }));
  o.append(rangeRow('Frames before', { min: 0, max: 3, step: 1, value: DW_PREF.onB, onInput: v => { DW_PREF.onB = v; savePref(); dwRender(); } }), rangeRow('Frames after', { min: 0, max: 3, step: 1, value: DW_PREF.onA, onInput: v => { DW_PREF.onA = v; savePref(); dwRender(); } }));
  o.append(h('div', { class: 'dwo' }, h('label', null, ''), checkBox('Loop (last frame leads to the first)', A.loop !== false, v => { A.loop = v; dwRender(); })));
  const cur = DW.layers[DW.cur];
  if (cur && cur.kind !== 'adj') o.append(h('div', { class: 'dwo' }, h('label', null, ''), checkBox('Show this layer on every frame', !!cur.hold, v => { cur.hold = v; dwRender(); dwAnimBar(); })));
  o.append(h('div', { class: 'dwo' }, h('label', null, ''), h('button', { class: 'btn pri sm', onclick: dwAnimToAnimate }, 'Send to Animate as a clip'), h('button', { class: 'btn sm', onclick: dwAnimSave }, 'Save as moving PNG')));
  o.append(h('div', { class: 'hint' }, 'Frames go bottom to top in the layer list. A background layer marked "on every frame" stays behind all of them. Red shows the frame before, blue the frame after.'));
}
dwToolUI = (orig => function () { orig.apply(this, arguments); if (DW_PREF.tool === 'flipbook' && !DW.panel) { DW.opts.innerHTML = ''; flipbookUI(DW.opts); } dwAnimBar(); })(dwToolUI);
PH_H.flipbook = { down() { toast('Pick a brush to draw on this frame'); return null; } };

/* ---------- making the moving picture (animated PNG, plays in Animate and in browsers) ---------- */
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function pngChunk(type, data) {
  const out = new Uint8Array(12 + data.length), dv = new DataView(out.buffer); dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i); out.set(data, 8); dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length))); return out;
}
function pngChunks(buf) { const u = new Uint8Array(buf), dv = new DataView(buf), out = []; let p = 8; while (p < u.length) { const len = dv.getUint32(p), type = String.fromCharCode(...u.subarray(p + 4, p + 8)); out.push({ type, data: u.subarray(p + 8, p + 8 + len) }); p += 12 + len; } return out; }
async function makeApng(canvases, fps) {
  const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])]; let seq = 0;
  const u32 = (a, o, v) => new DataView(a.buffer).setUint32(o, v), u16 = (a, o, v) => new DataView(a.buffer).setUint16(o, v);
  for (let f = 0; f < canvases.length; f++) {
    const cv = canvases[f], ch = pngChunks(await (await canvasBlob(cv)).arrayBuffer());
    if (f === 0) { parts.push(pngChunk('IHDR', ch.find(c => c.type === 'IHDR').data)); const ac = new Uint8Array(8); u32(ac, 0, canvases.length); u32(ac, 4, 0); parts.push(pngChunk('acTL', ac)); }
    const fc = new Uint8Array(26); u32(fc, 0, seq++); u32(fc, 4, cv.width); u32(fc, 8, cv.height); u32(fc, 12, 0); u32(fc, 16, 0); u16(fc, 20, 1); u16(fc, 22, fps); fc[24] = 1; fc[25] = 0; parts.push(pngChunk('fcTL', fc));
    for (const c of ch.filter(c => c.type === 'IDAT')) { if (f === 0) parts.push(pngChunk('IDAT', c.data)); else { const d = new Uint8Array(4 + c.data.length); u32(d, 0, seq++); d.set(c.data, 4); parts.push(pngChunk('fdAT', d)); } }
  }
  parts.push(pngChunk('IEND', new Uint8Array(0)));
  return new Blob(parts, { type: 'image/png' });
}
async function dwAnimFrames() {
  const A = DW.anim, fr = dwFrames(), out = [];
  if (A.playing) dwAnimPlay();
  try { for (const L of fr) { A.show = L; out.push(docFlat()); } } finally { A.show = null; }
  return out;
}
async function dwAnimToAnimate() {
  const fr = dwFrames(); if (fr.length < 2) { toast('Add a second frame first'); return; }
  toast('Making the clip…', 8000);
  const blob = await makeApng(await dwAnimFrames(), DW.anim.fps || 12), md = await addMedia(blob, (DW.name || 'Animation') + '.png');
  if (!md) { toast('Could not make the clip'); return; }
  addMediaClip(md, true, 1); const c = allClips().find(x => x.media === md.id); if (c) { c.name = 'Drawn animation'; c.dur = Math.max(c.dur, fr.length / (DW.anim.fps || 12) * 3); }
  commit(); refreshAll(); toast('Added to Animate as a looping clip. Your drawing stays open.');
}
async function dwAnimSave() {
  const fr = dwFrames(); if (fr.length < 2) { toast('Add a second frame first'); return; }
  const blob = await makeApng(await dwAnimFrames(), DW.anim.fps || 12), a = h('a', { href: URL.createObjectURL(blob), download: (DW.name || 'animation') + '.png' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
