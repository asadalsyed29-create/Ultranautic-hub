/* ================= Nautic Studio: layer groups ================= */
/* a group is an invisible layer that its members follow: move, turn, size, fade or keyframe the group and
   every layer in it goes along. Pick two or more layers and tap Group. Ungroup keeps them where they are. */

Object.assign(VISUAL, { group: 1 }); TYPE_ICON.group = 'layers';
clipLabel = (orig => function (c) { return c.type === 'group' ? (c.name || 'Group') : orig(c); })(clipLabel);
function groupMembers(g) { return allClips().filter(c => c.parent === g.id); }
// groups draw nothing themselves
drawClip = (orig => function (x, c) { if (c.type === 'group') return; return orig.apply(this, arguments); })(drawClip);
// a group's fade reaches its members
propsAt = (orig => function (c, lt) {
  const r = orig.apply(this, arguments);
  if (c && c.parent) { let q = findClip(c.parent), n = 0; const t = c.start + lt; while (q && n++ < 8) { if (q.type === 'group') r.opacity *= clamp(evalProp(q, 'opacity', clamp(t - q.start, 0, q.dur)), 0, 100) / 100; q = q.parent ? findClip(q.parent) : null; } }
  return r;
})(propsAt);
// taps on the picture go to the layers, not to the group over them
hitClip = (orig => function () {
  const hid = []; for (const tr of visualTracks()) { const c = clipAt(tr, T); if (c && c.type === 'group' && !tr.hidden) { tr.hidden = true; hid.push(tr); } }
  try { return orig.apply(this, arguments); } finally { for (const tr of hid) tr.hidden = false; }
})(hitClip);
// the group's box is the box around its members
contentSize = (orig => function (c) {
  if (!c || c.type !== 'group') return orig.apply(this, arguments);
  const ms = groupMembers(c).filter(m => m.start <= T + 1e-6 && T < m.start + m.dur); if (!ms.length) return { w: P.w, h: P.h, x: -P.w / 2, y: -P.h / 2 };
  const W_ = (x, a) => ((x.parent && parentMatrixAt(x, T)) || new DOMMatrix()).multiply(clipMatrix(x, clamp(T - x.start, 0, x.dur), a)), inv = W_(c, false).inverse(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const m of ms) { const b = orig(m), M = W_(m, true); for (const [px, py] of [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]]) { const q = inv.transformPoint(M.transformPoint(new DOMPoint(px, py))); x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); } }
  return { x: x0, y: y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) };
})(contentSize);

function opGroup() {
  const cs = [...MSEL].map(findClip).filter(c => c && VISUAL[c.type] && !['effect', 'filter', 'adjust', 'camera'].includes(c.type));
  if (cs.length < 2) { toast('Pick two or more layers to group'); return; }
  const start = Math.min(...cs.map(c => c.start)), end = Math.max(...cs.map(c => c.start + c.dur)), n = allClips().filter(c => c.type === 'group').length + 1;
  const g = baseClip('group', { start, dur: end - start, name: 'Group ' + n });
  const shared = cs.every(c => c.parent && c.parent === cs[0].parent) ? cs[0].parent : null;
  placeOverlay(g); if (shared) setParent(g, shared);
  let moved = 0; for (const c of cs) { if (c.parent && c.parent !== shared) moved++; setParent(c, g.id); }
  MSEL.clear(); TL.multi = false; SEL = g.id; commit(); refreshAll();
  toast(moved ? 'Grouped. ' + moved + ' layer' + (moved > 1 ? 's' : '') + ' stopped following another layer.' : 'Grouped ' + cs.length + ' layers');
}
// ungroup: work the group's moves into each member so nothing jumps
function opUngroup(g) {
  const ms = groupMembers(g), base = { x: P.w / 2, y: P.h / 2, rot: 0, scale: 1 };
  const bake = (c, lt) => { const t = c.start + lt, gl = clamp(t - g.start, 0, g.dur), gp = propsAt(g, gl), b = g.parentBase ? base : base; const own = { x: evalProp(c, 'x', lt), y: evalProp(c, 'y', lt), rot: evalProp(c, 'rot', lt), scale: evalProp(c, 'scale', lt), opacity: evalProp(c, 'opacity', lt) };
    const m = new DOMMatrix().translateSelf(gp.x, gp.y).rotateSelf(gp.rot).scaleSelf(gp.scale / (b.scale || 1)).translateSelf(-b.x, -b.y), q = m.transformPoint(new DOMPoint(own.x, own.y));
    return { x: q.x, y: q.y, rot: own.rot + gp.rot, scale: own.scale * gp.scale, opacity: own.opacity * clamp(evalProp(g, 'opacity', gl), 0, 100) / 100 }; };
  for (const c of ms) {
    const times = new Set([0]); for (const p of ['x', 'y', 'rot', 'scale', 'opacity']) for (const k of c.kf[p] || []) times.add(k.t);
    for (const p of ['x', 'y', 'rot', 'scale', 'opacity']) for (const k of g.kf[p] || []) { const lt = k.t + g.start - c.start; if (lt >= 0 && lt <= c.dur) times.add(lt); }
    const anyKeys = ['x', 'y', 'rot', 'scale', 'opacity'].some(p => (c.kf[p] || []).length) || ['x', 'y', 'rot', 'scale', 'opacity'].some(p => (g.kf[p] || []).length);
    const vals = [...times].sort((a, b) => a - b).map(lt => [lt, bake(c, lt)]);
    delete c.parent; delete c.parentBase;
    if (g.parent) setParent(c, g.parent);
    if (!anyKeys) { Object.assign(c.tf, vals[0][1]); continue; }
    for (const p of ['x', 'y', 'rot', 'scale', 'opacity']) { const old = c.kf[p] || []; c.kf[p] = vals.map(([lt, v]) => { const o = old.find(k => Math.abs(k.t - lt) < 1e-4); const k = o ? Object.assign({}, o) : newKey(lt, v[p]); k.v = v[p]; return k; }); }
  }
  const tr = trackOf(g); tr.clips = tr.clips.filter(c => c !== g); if (!tr.clips.length && !tr.main) P.tracks = P.tracks.filter(t => t !== tr);
  SEL = null; commit(); refreshAll(); toast('Ungrouped');
}
function insGroupLayer(b, g) {
  b.append(row('Name', (() => { const i = h('input', { class: 'txt', value: g.name || '' }); i.addEventListener('change', () => { g.name = i.value; chg(true); refreshAll(); }); i.addEventListener('keydown', e => e.stopPropagation()); return i; })()));
  const ks = h('div', { id: 'keysec', class: 'grp' }, h('h4', null, 'Keyframes')); insKeys(ks, g); b.append(ks);
  b.append(grp('Move the whole group', [propRow(g, 'x'), propRow(g, 'y'), propRow(g, 'scale'), ...rotationRows(g), propRow(g, 'opacity')]));
  const ms = groupMembers(g);
  b.append(grp('In this group (' + ms.length + ')', ms.map(c => h('div', { class: 'lrow', onclick: () => { SEL = c.id; refreshAll(); } }, h('span', { html: icon(TYPE_ICON[c.type] || 'media') }), h('div', { class: 'lname' }, clipLabel(c), h('small', null, fmtTime(c.start, P.fps)))))));
  b.append(h('div', { class: 'brow' }, h('button', { class: 'btn sm', onclick: () => opUngroup(g) }, 'Ungroup'), h('button', { class: 'btn sm', onclick: () => { MSEL.clear(); for (const c of ms) MSEL.add(c.id); TL.multi = true; SEL = null; refreshAll(); } }, 'Pick all its layers')));
  b.append(h('div', { class: 'hint' }, 'Effects and Colour on this group touch only its layers, as if they were one picture. The group draws nothing. Its members follow its place, turn, size and fade. To add a layer, open that layer\'s Motion tab and set Follow to this group.'));
}
tabsFor = (orig => function (c) { return c && c.type === 'group' ? [['group', 'Group']] : orig(c); })(tabsFor);
renderInspector = (orig => function () {
  const c = selClip();
  if (MSEL.size <= 1 && c && c.type === 'group' && RTAB !== 'effects' && RTAB !== 'adjust') {
    RTAB = 'group'; lastInsKind = 'group'; const nav = $('#rtabs'); nav.innerHTML = ''; for (const [id, n] of tabsFor(c)) nav.append(h('button', { class: id === RTAB ? 'on' : '', onclick: () => { RTAB = id; renderInspector(); } }, n));
    const b = $('#rbody'), st = b.scrollTop; b.innerHTML = ''; INS.live = []; insGroupLayer(b, c); b.scrollTop = st; return;
  }
  return orig.apply(this, arguments);
})(renderInspector);
railTools = (orig => function () {
  const t = orig.apply(this, arguments);
  if (MSEL.size > 1) t.splice(1, 0, { id: 'group', n: 'Group', i: 'layers', f: opGroup });
  else { const c = selClip(); if (c && c.type === 'group') return [t[0], { id: 'gedit', n: 'Group', i: 'sliders', f: () => { renderInspector(); if (isMob()) openSheet('right'); } }, { id: 'ungroup', n: 'Ungroup', i: 'layers', f: () => opUngroup(c) }, ...t.filter(x => ['split', 'key', 'del', 'dup'].includes(x.id))]; }
  return t;
})(railTools);

/* ---------- effects on a whole group (pre-compose): members are drawn together, then the group's effects, colour and blend touch only them ---------- */
function groupHasFx(g, lt) { return (g.effects && g.effects.length) || (g.filter && g.filter.id !== 'none') || !gradeIsIdentity(gradeParams(g, lt)) || (g.blend && g.blend !== 'source-over'); }
renderFrame = (orig => function (x, t) {
  const hid = [];
  for (const g of allClips()) if (g.type === 'group' && t >= g.start - 1e-9 && t < g.start + g.dur - 1e-9 && groupHasFx(g, t - g.start)) { g._pre = true; for (const m of groupMembers(g)) if (!m._hide) { m._hide = true; hid.push(m); } }
  try { return orig.apply(this, arguments); } finally { for (const m of hid) m._hide = false; for (const g of allClips()) if (g._pre) delete g._pre; }
})(renderFrame);
let GRP_DEPTH = 0;
drawClip = (orig => function (x, c, lt, k) {
  if (!c || c.type !== 'group' || !c._pre || GRP_DEPTH > 4) return orig.apply(this, arguments);
  const W = x.canvas.width, H = x.canvas.height, kk = W / P.w, t = c.start + lt, L = layerCanvas('grp' + GRP_DEPTH, W, H);
  GRP_DEPTH++;
  try {
    L.clearRect(0, 0, W, H);
    const ms = new Set(groupMembers(c).map(m => m.id));
    for (const tr of P.tracks) {
      if (tr.kind !== 'visual' || tr.hidden) continue; const m = clipAt(tr, t); if (!m || !ms.has(m.id)) continue;
      const was = m._hide; m._hide = false;
      try { if (m.type === 'effect' || m.type === 'filter' || m.type === 'adjust') applyLayerFx(L, m, t - m.start, W, H, kk); else drawClipFull(L, m, t - m.start, kk, W, H); } finally { m._hide = was; }
    }
    const op = c.tf.opacity, ks = c.kf.opacity; c.tf.opacity = 100; c.kf.opacity = [];
    try { applyLayerFx(L, c, lt, W, H, kk); } finally { c.tf.opacity = op; c.kf.opacity = ks; }
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = c.blend || 'source-over'; x.drawImage(L.canvas, 0, 0); x.restore();
  } finally { GRP_DEPTH--; }
})(drawClip);
tabsFor = (orig => function (c) { return c && c.type === 'group' ? [['group', 'Group'], ['effects', 'Effects'], ['adjust', 'Colour']] : orig(c); })(tabsFor);
renderInspector = (orig => function () {
  const c = selClip();
  if (MSEL.size <= 1 && c && c.type === 'group' && RTAB !== 'group' && (RTAB === 'effects' || RTAB === 'adjust')) {
    // the normal Effects and Colour panels, with this group's tab bar
    const r = orig.apply(this, arguments); const nav = $('#rtabs'); nav.innerHTML = '';
    for (const [id, n] of tabsFor(c)) nav.append(h('button', { class: id === RTAB ? 'on' : '', onclick: () => { RTAB = id; renderInspector(); } }, n));
    return r;
  }
  return orig.apply(this, arguments);
})(renderInspector);
