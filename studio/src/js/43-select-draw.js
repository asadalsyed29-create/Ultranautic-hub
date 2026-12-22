/* ================= Select: draw around the part (freehand) by default, Box and Circle still there ================= */
{ const t = PH_TOOLS.find(t => t[0] === 'marquee'); if (t) t[1] = 'Select'; }
if (!DW_PREF.marqDraw) { DW_PREF.marqDraw = 1; DW_PREF.marq = 'free'; savePref(); }
PH_H.marquee.ui = o => {
  o.append(h('div', { class: 'dwo' }, h('label', null, 'Shape'), segBox({ options: [{ v: 'free', l: 'Draw' }, { v: 'rect', l: 'Box' }, { v: 'ellipse', l: 'Circle' }], value: DW_PREF.marq, onChange: v => { DW_PREF.marq = v; savePref(); dwToolUI(); } })));
  if (DW_PREF.marq !== 'free') o.append(h('div', { class: 'dwo' }, h('label', null, ''), checkBox('Keep even', !!DW_PREF.marqEven, v => { DW_PREF.marqEven = v; savePref(); })));
  selModeRow(o); selQuick(o);
  o.append(h('div', { class: 'hint' }, DW_PREF.marq === 'free' ? 'Draw around the part you want. Letting go closes the shape.' : 'Drag over the part you want. Tap outside it to drop the selection.'));
};
PH_H.marquee.down = (orig => function (p, e) {
  if (DW_PREF.marq !== 'free') return orig.apply(this, arguments);
  const keep = DW_PREF.lasso; DW_PREF.lasso = 'free';
  try { return PH_H.lasso.down(p, e); } finally { DW_PREF.lasso = keep; }
})(PH_H.marquee.down);
PH_H.marquee.overlay = (orig => function () { orig.apply(this, arguments); PH_H.lasso.overlay.apply(this, arguments); })(PH_H.marquee.overlay);
// Copy / Paste in Clone too (Clone paints a copy of a spot; Copy copies the selection or the whole layer)
PH_H.clone.ui = (orig => function (o) { orig.apply(this, arguments); o.append(h('div', { class: 'sect' }, 'Copy and paste')); selCopyRow(o); o.append(h('div', { class: 'hint' }, 'Copy takes what is selected (use Select to draw around it), or the whole layer.')); })(PH_H.clone.ui);

/* ---------- Clone and Healing made simple: the circle is where it copies from; drag it to move it, paint anywhere ---------- */
cloneUI = function (o, heal) {
  o.append(rangeRow('Size', { min: 1, max: 800, step: 1, value: DW_PREF.psize, suf: 'px', onInput: v => { DW_PREF.psize = v; savePref(); dwRender(); } }));
  if (!heal) o.append(rangeRow('Opacity', { min: 1, max: 100, step: 1, value: DW_PREF.op, suf: '%', onInput: v => { DW_PREF.op = v; savePref(); } }));
  o.append(h('div', { class: 'hint' }, DW.cloneSrc ? 'Drag the circle onto what you want to copy. Then paint where you want it.' : 'Tap what you want to copy. A circle shows it.'));
};
for (const k of ['clone', 'healb']) PH_H[k].down = (orig => function (p, e) {
  DW_PREF.caligned = false;
  const s = DW.cloneSrc;
  if (s && !DW.cloneSetMode) {
    const z = DW.view.z, r = Math.max(6, DW_PREF.psize / 2 * z);
    if (Math.hypot(p.x - s.x, p.y - s.y) * z < r + 24) {
      const o = { x: s.x - p.x, y: s.y - p.y };
      return { move: q => { DW.cloneSrc = { x: q.x + o.x, y: q.y + o.y }; DW.cloneOff = null; dwRender(); }, up: () => { }, cancel: () => { DW.cloneSrc = s; dwRender(); } };
    }
  }
  return orig.apply(this, arguments);
})(PH_H[k].down);
