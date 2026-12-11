/* ================= 3D: send models to Nautic Online ================= */
/* ---------- the real NauticX command list (every command in the model code is checked) ---------- */
let NX_CMDS = null;
async function nxCmds() {
  if (NX_CMDS) return NX_CMDS;
  const d = await (await fetch('lib/nx-cmds.json')).json(); NX_CMDS = new Map();
  for (const cat in d) if (cat[0] !== '$') for (const n of d[cat]) NX_CMDS.set(n, cat);
  return NX_CMDS;
}
async function nxCheck(text) {
  const C = await nxCmds(), errs = [];
  String(text || '').split('\n').forEach((raw, i) => { const s = raw.trim(); if (!s || s.startsWith('--') || s.startsWith('//')) return; if (!s.startsWith('#')) { errs.push(`Line ${i + 1}: starts without #`); return; }
    let p = s.slice(1).split('=').map(x => x.trim()), name = p[0].toLowerCase().replace(/\s+/g, '_'); if (/^line\d+$/.test(name)) name = (p[2] || '').toLowerCase();
    if (!C.has(name)) { errs.push(`Line ${i + 1}: #${p[0]} is not a NauticX command`); return; }
    if ((name === 'if' || name === 'on') && p.length >= 4) { const c = (p[name === 'if' ? 3 : 2] || '').toLowerCase(); if (c && !C.has(c)) errs.push(`Line ${i + 1}: #${c} is not a NauticX command`); } });
  return { errs };
}
/* ---------- the scene as blocks (for the Blocky Nautic Online export) ---------- */
// each visible object becomes cubes in world space; same-colour cubes are joined into bigger boxes
function s3SceneBoxes(res) {
  const out = [];
  for (const o of S3.scene.objs) {
    if (o.vis === false || s3IsHelper(o)) continue; const me = S3T.meshes.get(o.id); if (!me) continue;
    const M = s3BaseMesh(o), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...o.rot.map(a => a * Math.PI / 180))), v3 = new THREE.Vector3();
    const V = M.v.map(p => { v3.set(p[0] * o.scl[0], p[1] * o.scl[1], p[2] * o.scl[2]).applyQuaternion(q); return [v3.x + o.pos[0], v3.y + o.pos[1], v3.z + o.pos[2]]; });
    const G = s3Voxelize(V, M.t, 1 / res, s3Painter(o, M), 256);
    out.push({ o, boxes: s3Greedy(G), G });
  }
  return out;
}
function s3Greedy(G) {
  const { fill, col, N, g0, cell, I } = G, [nx, ny, nz] = N, used = new Uint8Array(fill.length), boxes = [];
  const ok = (x, y, z, c) => { const k = I(x, y, z); return fill[k] && !used[k] && col[k] === c; };
  for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
    const k = I(x, y, z); if (!fill[k] || used[k]) continue; const c = col[k];
    let w = 1; while (x + w < nx && ok(x + w, y, z, c)) w++;
    let d = 1; grow: while (z + d < nz) { for (let i = 0; i < w; i++) if (!ok(x + i, y, z + d, c)) break grow; d++; }
    let hh = 1; up: while (y + hh < ny) { for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) if (!ok(x + i, y + hh, z + j, c)) break up; hh++; }
    for (let a = 0; a < hh; a++) for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) used[I(x + i, y + a, z + j)] = 1;
    boxes.push({ x: g0[0] + x * cell, y: g0[1] + y * cell, z: g0[2] + z * cell, w: w * cell, h: hh * cell, d: d * cell, c });
  }
  return boxes;
}

function s3NxPick(onPick) {
  nxCmds().then(C => {
    const box = h('div'), q = h('input', { class: 'txt', placeholder: 'Search NauticX commands' }), list = h('div', { class: 'nxlist' }); let m_;
    const fill = () => { list.innerHTML = ''; const s = q.value.toLowerCase().trim(); let n = 0; const names = [...C.keys()].sort(); for (const k of names) { if (s && !k.includes(s)) continue; if (n++ > 150) break; list.append(h('div', { class: 'opt', onclick: () => { m_.close(); onPick('#' + k); } }, '#' + k, h('small', null, C.get(k)))); } };
    q.addEventListener('input', fill); q.addEventListener('keydown', e => e.stopPropagation()); box.append(q, list); fill();
    m_ = modal('NauticX commands (' + C.size + ')', box, [{ l: 'Close' }], { width: 440 });
  }).catch(() => toast('Could not load the command list'));
}

/* ---------- Nautic Online: the model becomes a NauticX mod, which Nautic Online runs ---------- */
async function s3OnlineExport() {
  const objs = S3.scene.objs.filter(o => o.vis !== false && !s3IsHelper(o)); if (!objs.length) { toast('Add a shape first'); return; }
  let code = ''; try { code = (JSON.parse(await dbGet('kv', 'mcopts') || '{}').rules) || ''; } catch (e) { }
  let name = (s3SelObj() || objs[0]).name, U = 4;
  const ta = h('textarea', { class: 'nxcode', spellcheck: 'false' }); ta.value = code; ta.addEventListener('keydown', e => e.stopPropagation());
  const msg = h('div', { class: 'nxmsg' }), check = async () => { const r = await nxCheck(ta.value); msg.innerHTML = ''; for (const e of r.errs) msg.append(h('div', { class: 'bad' }, e)); if (!r.errs.length) msg.append(h('div', { class: 'ok' }, 'All commands are real NauticX commands')); };
  ta.addEventListener('input', () => { clearTimeout(ta._t); ta._t = setTimeout(check, 300); }); check();
  const ni = h('input', { class: 'txt', value: name }); ni.addEventListener('input', () => name = ni.value); ni.addEventListener('keydown', e => e.stopPropagation());
  modal('Make it a Nautic Online model', h('div', null, row('Name', ni), rangeRow('Studs per unit', { min: 1, max: 20, step: .5, value: U, dec: 1, onInput: v => U = v }),
    h('div', { class: 'hint' }, 'NauticX code for the model (every command is checked). It runs in Nautic Online and NauticX.'), ta, h('div', { class: 'brow' }, h('button', { class: 'btn sm', onclick: () => s3NxPick(c => { ta.value += (ta.value && !ta.value.endsWith('\n') ? '\n' : '') + c; check(); }) }, 'Insert a NauticX command')), msg,
    h('div', { class: 'hint' }, 'It is saved to My Mods, so you can turn it on in Nautic Online (and open it in NauticX). Blocky models become block parts, Normal and Low poly models become mesh parts.')),
    [{ l: 'Cancel' }, { l: 'Save to My Mods', pri: 1, onClick: async () => { const r = await nxCheck(ta.value); if (r.errs.length) { toast(r.errs[0]); return; } s3OnlineSave(name, U, ta.value); } }], { width: 520 });
}
function s3OnlineSave(name, U, code) {
  let nid = 1; const items = [], model = { id: nid++, cls: 'Model', name: name || 'Model', parent: 'Workspace', props: {}, code: code || '' }; items.push(model);
  const base = { Anchored: true, CanCollide: true, CanTouch: true, Locked: false, Transparency: 0, Reflectance: 0, Material: 'Plastic', Density: .7, Friction: .3, Elasticity: .5 };
  let minY = Infinity;
  if (s3Style() === 'block') {
    for (const g of s3SceneBoxes(S3.scene.vox || 16)) for (const b of g.boxes) { minY = Math.min(minY, b.y); items.push({ id: nid++, cls: 'Part', name: g.o.name, parent: model.id, props: Object.assign({}, base, { Shape: 'Block', Position: [(b.x + b.w / 2) * U, (b.y + b.h / 2) * U, (b.z + b.d / 2) * U], Size: [b.w * U, b.h * U, b.d * U], Orientation: [0, 0, 0], Color: '#' + b.c.toString(16).padStart(6, '0') }), code: '' }); }
    if (items.length > 3001) { toast('Too many blocks for Nautic Online. Lower Cubes per unit in World.'); return; }
  } else {
    for (const o of S3.scene.objs) {
      if (o.vis === false || s3IsHelper(o)) continue; const M = s3MeshFor(o); let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const p of M.v) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); }
      const sz = mx.map((v, k) => Math.max(1e-4, v - mn[k])), mid = mx.map((v, k) => (v + mn[k]) / 2), r3 = x => Math.round(x * 1e4) / 1e4;
      const me = S3T.meshes.get(o.id); me.updateMatrixWorld(); const wc = new THREE.Vector3(...mid).applyMatrix4(me.matrixWorld), bb = new THREE.Box3().setFromObject(me); minY = Math.min(minY, bb.min.y);
      const size = sz.map((v, k) => v * o.scl[k] * U);
      items.push({ id: nid++, cls: 'Part', name: o.name, parent: model.id, props: Object.assign({}, base, { Shape: 'Mesh', Mesh: { v: M.v.map(p => p.map((x, k) => r3((x - mid[k]) / sz[k]))), t: M.t, o: M.o ? 1 : undefined }, MeshRef: size.slice(), Position: [wc.x * U, wc.y * U, wc.z * U], Size: size, Orientation: o.rot.slice(), Color: o.mat.color, Transparency: 1 - o.mat.opacity / 100, Material: o.mat.metal > 50 ? 'Metal' : o.mat.tex === 'wood' || o.mat.tex === 'planks' ? 'Wood' : o.mat.tex === 'bricks' ? 'Brick' : 'Plastic' }), code: '' });
    }
  }
  for (const it of items) if (it.cls === 'Part') it.props.Position[1] -= minY * U - .01;
  const S = { items, lighting: { ClockTime: 14, Brightness: 1, Ambient: '#8a8f99', SunColor: '#fff8ea', FogStart: 300, FogEnd: 1400, FogColor: '', Sky: 'Day' }, workspace: { Gravity: 196.2, RespawnTime: 3, FallenPartsDestroyHeight: -500 }, startergui: { ShowHealth: true, ShowLeaderboard: true }, nextId: nid, gameName: name };
  const id = 'g' + Date.now().toString(36); S.gameId = id;
  let L = []; try { L = JSON.parse(localStorage.getItem('nauticx-mod-library') || '[]'); } catch (e) { }
  const thumb = (() => { try { const c = s3Shot(320, 180); return c.toDataURL('image/jpeg', .62); } catch (e) { return ''; } })();
  L.unshift({ id, name: name || 'Model', date: Date.now(), thumb, data: JSON.stringify({ S, nextId: nid }), parts: items.length - 1, bots: 0 });
  try { localStorage.setItem('nauticx-mod-library', JSON.stringify(L)); toast('Saved to My Mods. Turn it on in Nautic Online.', 4000); } catch (e) { toast('Not enough space on this device to save it'); }
}
// File menu and Send get the Nautic Online choice
s3FileMenu = (orig => function (anchor) { orig.apply(this, arguments); const list = $('.phmenu', curPop && curPop.el || document); if (!list) return; list.prepend(h('div', { class: 'opt', onclick: () => { closePop(); s3OnlineExport(); } }, 'Make it a Nautic Online model')); })(s3FileMenu);
s3SendMenu = (orig => function () { orig.apply(this, arguments); const g = $('.modal:last-of-type .ebigs') || [...$$('.modal .ebigs')].pop(); if (!g) return; const big = (ic, l, sub, f) => h('button', { class: 'ebig', onclick: () => { const bg = g.closest('.modal-bg'); if (bg) bg.remove(); f(); } }, h('span', { html: icon(ic) }), h('b', null, l), h('small', null, sub)); g.append(big('cube3', 'Nautic Online', 'As a model in My Mods', s3OnlineExport)); })(s3SendMenu);
