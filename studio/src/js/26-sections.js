/* ================= Studio Prism: sections (Animate, Draw, Photo, 3D Model, 3D Animate, Music) ================= */
const STUDIO_SECS = [['animate', 'Animate', 'video'], ['draw', 'Draw', 'dbrush'], ['photo', 'Photo', 'image'], ['model', '3D Model', 'cube3'], ['anim3d', '3D Animate', 'orbit3'], ['music', 'Music', 'audio']];
Object.assign(ICONS, {
  cube3: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
  orbit3: 'M12 8l4 2.3v4.4L12 17l-4-2.3v-4.4zM8 10.3l4 2.3 4-2.3M12 12.6V17M3 12a9 4 0 0018 0M3 12a9 4 0 0118 0',
  blocky: 'M4 4h8v8H4zM12 12h8v8h-8zM12 4h8v8h-8zM4 12h8v8H4z',
  lowpoly: 'M12 3l8 6-3 11H7L4 9zM4 9l8 4 8-4M12 13l-5 7M12 13l5 7M12 3v10',
  mc: 'M4 4h16v16H4zM8 8h3v3H8zM13 8h3v3h-3zM10 12h4v5h-1.5v-2h-1v2H10z'
});
function studioCur() { if (S3.on) return S3.mode === 'anim' ? 'anim3d' : 'model'; if (MUS.on) return 'music'; if (DW.on) return DW.mode; return 'animate'; }
// one button that shows where you are and opens the list of sections
function studioSections(cur) {
  const b = h('button', { class: 'secbtn', type: 'button' }), lab = () => { const c = cur || studioCur(), s = STUDIO_SECS.find(x => x[0] === c) || STUDIO_SECS[0]; b.innerHTML = icon(s[2]) + '<span>' + s[1] + '</span><i></i>'; };
  lab(); b.set = v => { cur = v; lab(); };
  b.addEventListener('click', () => {
    if (curPop && curPop.anchor === b) { closePop(); return; }
    const list = h('div', { class: 'seclist' }), now = cur || studioCur();
    for (const [id, l, ic] of STUDIO_SECS) list.append(h('div', { class: 'opt' + (id === now ? ' on' : ''), html: icon(ic) + '<span>' + l + '</span>', onclick: () => { closePop(); studioGo(id); } }));
    b.classList.add('open'); openPop(b, list, () => b.classList.remove('open'));
  });
  return b;
}
function studioMark() { $$('.secbtn').forEach(b => b.set && b.set(null)); }
async function studioGo(id) {
  if (id === studioCur()) return;
  if (id === 'model' || id === 'anim3d') { await open3D(id === 'anim3d' ? 'anim' : 'model'); return; }
  if (id === 'music') { await openMusic(); return; }
  close3D(); closeMusic();
  if (id === 'animate') { if (DW.on) await closeDraw(true); studioMark(); return; }
  if (DW.on) { phSetMode(id); return; }
  editorStart(id);
}
// header: replace the old Animate/Draw/Photo switch with the section button
(function () {
  const go = () => { const old = $('#edsw'); const btn = studioSections('animate'); btn.id = 'secMain'; if (old) old.replaceWith(btn); else { const br = $('#top .brand'); if (br) br.after(btn); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(go, 0)); else setTimeout(go, 0);
})();
// inside Draw and Photo: the same button in place of the three-way switch
phModeRow = (orig => function () { const r = orig.apply(this, arguments), seg = $('.seg', r); if (seg) seg.replaceWith(studioSections(DW.mode)); return r; })(phModeRow);
phSetMode = (orig => function (m) { if (m === 'model' || m === 'anim3d' || m === 'music') return studioGo(m); return orig.apply(this, arguments); })(phSetMode);

/* ---------- Music section: Nautic Music lives here now ---------- */
const MUS = { on: false, root: null, frame: null };
async function openMusic() {
  if (PLAY.on) pause();
  if (DW.on) await closeDraw(true);
  close3D();
  if (!MUS.root) {
    const top = h('div', { class: 's3top' }, studioSections('music'), h('div', { class: 'sp' }),
      h('button', { class: 'btn', onclick: () => musicToAnimate(false) }, 'Song to Animate'),
      h('button', { class: 'btn', onclick: () => musicToAnimate(true) }, 'Loop part to Animate'),
      h('button', { class: 'btn', onclick: () => musicToAssets() }, 'Song to Assets'));
    const fr = h('iframe', { class: 'musframe', src: '../music/?studio=1', allow: 'autoplay; microphone' });
    MUS.root = h('div', { id: 'smusic' }, top, fr); MUS.frame = fr; document.body.append(MUS.root);
  }
  MUS.root.style.display = ''; MUS.on = true; studioMark();
}
function closeMusic() { if (!MUS.root || !MUS.on) return; MUS.on = false; MUS.root.style.display = 'none'; try { const w = MUS.frame.contentWindow; if (w.T && w.T.playing) w.stop(false); } catch (e) { } studioMark(); }
// renders the song in Nautic Music (real instrument samples) and puts it on the Animate timeline
async function musicToAnimate(loop) {
  const w = MUS.frame && MUS.frame.contentWindow; if (!w || !w.runExport || !w.Exp) { toast('Music is still opening'); return; }
  if (w.songEnd() <= 0) { toast('Add some notes or sounds first'); return; }
  const keep = { fmt: w.Exp.fmt, range: w.Exp.range, stems: w.Exp.stems, bits: w.Exp.bits, sr: w.Exp.sr }, dl = w.download; let got = null;
  Object.assign(w.Exp, { fmt: 'wav', range: loop ? 'loop' : 'song', stems: false, bits: 16, sr: 48000 });
  w.download = (blob, name) => { got = { blob, name }; };
  try { await w.runExport(); } finally { w.download = dl; Object.assign(w.Exp, keep); }
  if (!got) return;
  const m = await addMedia(new File([got.blob], got.name, { type: 'audio/wav' }), got.name);
  closeMusic();
  if (m) { addAudioClip(m); toast('The song is on the timeline'); }
}

// renders the song as an MP3 and sends it to the hub's Assets (Sounds); once accepted, BuildX can play it with #play_sound
async function musicToAssets() {
  const H = (() => { try { return parent !== window && parent.HubModels ? parent.HubModels : null; } catch (e) { return null; } })();
  if (!H) { toast('Open Studio Prism from UltraNautic Hub to publish a sound'); return; }
  const w = MUS.frame && MUS.frame.contentWindow; if (!w || !w.runExport || !w.Exp) { toast('Music is still opening'); return; }
  if (w.songEnd() <= 0) { toast('Add some notes or sounds first'); return; }
  let name = 'My song', about = '', loop = false;
  const ni = h('input', { class: 'txt', value: name, maxlength: 60 }); ni.addEventListener('input', () => name = ni.value); ni.addEventListener('keydown', e => e.stopPropagation());
  const ai = h('textarea', { class: 'txt', rows: 3, maxlength: 500, placeholder: 'What is it? (you can leave this empty)', style: { width: '100%', resize: 'vertical' } }); ai.addEventListener('input', () => about = ai.value); ai.addEventListener('keydown', e => e.stopPropagation());
  const lp = h('label', { class: 'hint', style: { display: 'flex', gap: '6px', alignItems: 'center' } }, h('input', { type: 'checkbox', onchange: e => loop = e.target.checked }), 'Only the loop part');
  modal('Song to Assets', h('div', null, row('Name', ni), ai, lp,
    h('div', { class: 'hint' }, 'It goes to the hub\'s Assets, in Sounds. Outernautica looks at it first. Once accepted, anyone can use it in BuildX with #play_sound = its name.')),
    [{ l: 'Cancel' }, { l: 'Send to review', pri: 1, onClick: () => { const nm = (name || '').trim().slice(0, 60); if (!nm) { toast('Give it a name first'); return false; } send(nm); } }], { width: 460 });
  async function send(nm) {
    const keep = { fmt: w.Exp.fmt, range: w.Exp.range, stems: w.Exp.stems, bits: w.Exp.bits, sr: w.Exp.sr, kbps: w.Exp.kbps }, dl = w.download; let got = null;
    Object.assign(w.Exp, { fmt: 'mp3', range: loop ? 'loop' : 'song', stems: false, sr: 44100, kbps: 128 });
    w.download = (blob, name) => { got = { blob, name }; };
    toast('Making the sound…');
    try { await w.runExport(); } catch (e) { toast('The sound could not be made'); return; } finally { w.download = dl; Object.assign(w.Exp, keep); }
    if (!got) return;
    if (got.blob.size > 6 * 1024 * 1024) { toast('That song is too long to send (over 6 MB). Try the loop part.', 5000); return; }
    const url = await new Promise(res => { const r = new FileReader(); r.onload = () => res(String(r.result).replace(/^data:[^;,]*/, 'data:audio/mpeg')); r.readAsDataURL(got.blob); });
    let dur = 0; try { const ctx = new (window.AudioContext || window.webkitAudioContext)(); const b = await ctx.decodeAudioData(await got.blob.arrayBuffer()); dur = b.duration; ctx.close(); } catch (e) { }
    toast('Sending…');
    try { toast(await H.send({ id: 'snd_' + nm.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 34), name: nm, about: about.trim(), thumb: '', src: 'studio', data: JSON.stringify({ v: 1, kind: 'sound', sound: url, dur: Math.round(dur * 10) / 10 }) }), 5000); }
    catch (e) { toast(e.message || 'Could not send it. Try again.', 4500); }
  }
}
