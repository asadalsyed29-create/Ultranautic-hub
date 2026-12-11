/* ================= 3D: send models to Minecraft (Bedrock add-on) and to Nautic Online ================= */
/* ---------- zip files (made and opened on the phone) ---------- */
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zipMake(files) { // files: [{name, data: Uint8Array|string}]
  const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
  for (const f of files) {
    const nm = enc.encode(f.name), d = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(d), lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint32(14, crc, true); lh.setUint32(18, d.length, true); lh.setUint32(22, d.length, true); lh.setUint16(26, nm.length, true);
    parts.push(new Uint8Array(lh.buffer), nm, d);
    const ch = new DataView(new ArrayBuffer(46)); ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint32(16, crc, true); ch.setUint32(20, d.length, true); ch.setUint32(24, d.length, true); ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
    cen.push(new Uint8Array(ch.buffer), nm); off += 30 + nm.length + d.length;
  }
  const csize = cen.reduce((s, a) => s + a.length, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, csize, true); end.setUint32(16, off, true);
  return new Blob([...parts, ...cen, new Uint8Array(end.buffer)], { type: 'application/zip' });
}
async function zipRead(blob) {
  const b = new Uint8Array(await blob.arrayBuffer()), dv = new DataView(b.buffer), out = []; let e = b.length - 22;
  while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('Not a zip file');
  let p = dv.getUint32(e + 16, true); const n = dv.getUint16(e + 10, true), dec = new TextDecoder();
  for (let i = 0; i < n; i++) {
    const meth = dv.getUint16(p + 10, true), cs = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true), name = dec.decode(b.subarray(p + 46, p + 46 + nl));
    const ds = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true), raw = b.subarray(ds, ds + cs);
    let data = raw; if (meth === 8) data = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    if (!name.endsWith('/')) out.push({ name, data }); p += 46 + nl + xl + cl;
  }
  return out;
}
function b64of(u8) { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); }
function uuid4() { const r = crypto.getRandomValues(new Uint8Array(16)); r[6] = r[6] & 15 | 64; r[8] = r[8] & 63 | 128; const x = [...r].map(v => v.toString(16).padStart(2, '0')).join(''); return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`; }

/* ---------- the scene as blocks (for Minecraft and the Blocky Nautic Online export) ---------- */
// each visible object becomes cubes in world space; same-colour cubes are joined into bigger boxes
function s3SceneBoxes(res) {
  const out = [];
  for (const o of S3.scene.objs) {
    if (o.vis === false) continue; const me = S3T.meshes.get(o.id); if (!me) continue;
    const M = s3BaseMesh(o), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...o.rot.map(a => a * Math.PI / 180))), v3 = new THREE.Vector3();
    const V = M.v.map(p => { v3.set(p[0] * o.scl[0], p[1] * o.scl[1], p[2] * o.scl[2]).applyQuaternion(q); return [v3.x + o.pos[0], v3.y + o.pos[1], v3.z + o.pos[2]]; });
    const G = s3Voxelize(V, M.t, 1 / res, s3Painter(o, M), 256);
    out.push({ o, boxes: s3Greedy(G), G });
  }
  return out;
}
// Normal and Low poly: the real triangles, one list per object
function s3SceneMeshes() {
  const out = [];
  for (const o of S3.scene.objs) {
    if (o.vis === false) continue; const M = s3MeshFor(o); if (!M || !M.t.length) continue;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...o.rot.map(a => a * Math.PI / 180))), v3 = new THREE.Vector3();
    const V = M.v.map(p => { v3.set(p[0] * o.scl[0], p[1] * o.scl[1], p[2] * o.scl[2]).applyQuaternion(q); return [v3.x + o.pos[0], v3.y + o.pos[1], v3.z + o.pos[2]]; });
    const paint = s3Painter(o, M), tc = M.t.map((t, i) => { const c = paint(i, 1 / 3, 1 / 3, 1 / 3); return (c[0] & 0xf8) << 16 | (c[1] & 0xf8) << 8 | (c[2] & 0xf8); });
    let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const p of V) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); }
    out.push({ o, tris: M.t, V, tc, boxes: [{ x: mn[0], y: mn[1], z: mn[2], w: mx[0] - mn[0], h: mx[1] - mn[1], d: mx[2] - mn[2], c: tc[0] }] });
  }
  return out;
}
// a Bedrock poly_mesh: points in pixels (x mirrored like the boxes), one normal per triangle, one uv per colour tile
function mcPolyMesh(g, P, slot, TW) {
  const positions = g.V.map(p => P(p).map(x => Math.round(x * 1000) / 1000)), normals = [], nIdx = new Map(), uvs = [], ui = new Map(), polys = [], r3 = x => Math.round(x * 1000) / 1000;
  // face normals (x is mirrored, so the cross product is turned round)
  const fn = g.tris.map(([a, b, c]) => { const A = positions[a], B = positions[b], C = positions[c], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]]; const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; return n.map(x => -x / l); });
  // smooth shading like the 3D view: points in the same place share a normal unless the edge is sharp
  const smooth = !s3Flat(g.o), at = new Map(); if (smooth) g.tris.forEach((t, i) => t.forEach(vi => { const k = positions[vi].join(','); if (!at.has(k)) at.set(k, []); at.get(k).push(i); }));
  const cosT = Math.cos(50 * Math.PI / 180), nOf = n => { const k = n.map(r3).join(','); if (!nIdx.has(k)) { normals.push(n.map(r3)); nIdx.set(k, normals.length - 1); } return nIdx.get(k); };
  const corner = (vi, i) => { const f = fn[i]; if (!smooth) return nOf(f); let x = 0, y = 0, z = 0; for (const j of at.get(positions[vi].join(','))) { const q = fn[j]; if (f[0] * q[0] + f[1] * q[1] + f[2] * q[2] >= cosT) { x += q[0]; y += q[1]; z += q[2]; } } const l = Math.hypot(x, y, z) || 1; return nOf([x / l, y / l, z / l]); };
  g.tris.forEach(([a, b, c], i) => {
    const col = g.tc[i]; if (!ui.has(col)) { const [su, sv] = slot.get(col); uvs.push([(su + 1.5) / TW, (sv + 1.5) / TW]); ui.set(col, uvs.length - 1); }
    const k = ui.get(col), na = corner(a, i), nb = corner(b, i), nc = corner(c, i); polys.push([[a, na, k], [c, nc, k], [b, nb, k], [b, nb, k]]);
  });
  return { normalized_uvs: true, positions, normals, uvs, polys };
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

/* ---------- the export settings (a lot of them) ---------- */
const MC_OPT = [
  // tab, key, label, kind, default, extra
  ['Pack', 'packName', 'Pack name', 'txt', 'My Studio pack'], ['Pack', 'packDesc', 'Description', 'txt', 'Made in Nautic Studio'], ['Pack', 'ns', 'Short name (letters only)', 'txt', 'studio'], ['Pack', 'ver', 'Version', 'txt', '1.0.0'],
  ['Pack', 'edition', 'Edition', 'sel', 'bedrock', [['bedrock', 'Bedrock (phone, tablet, console, Windows)'], ['java', 'Java (PC, 1.21.5 or newer)'], ['both', 'Both']]],
  ['Pack', 'into', 'Put it in', 'sel', 'new', [['new', 'A new pack'], ['mine', 'My Studio pack (keeps earlier models)'], ['file', 'A pack I already have (.mcaddon / .mcpack / .zip)']]],
  ['Pack', 'kind', 'Make it a', 'sel', 'mob', [['mob', 'Mob (moves, has health, spawn egg)'], ['thing', 'Thing that stands still (statue, prop)'], ['block', 'Block you can place']]],
  ['Size', 'shape', 'Model shape', 'sel', 'real', [['real', 'Real shape (Normal and Low poly stay smooth)'], ['boxes', 'Boxes like Minecraft mobs']]], ['Size', 'res', 'Pixels per unit', 'num', 16, [4, 32, 1]], ['Size', 'scale', 'Scale in game', 'num', 1, [.1, 8, .05]], ['Size', 'texPx', 'Pixel texture size', 'sel', '16', [['4', '4 x 4'], ['8', '8 x 8'], ['16', '16 x 16 (Minecraft look)']]], ['Size', 'noise', 'Pixel texture roughness', 'num', 20, [0, 60, 1]], ['Size', 'boxW', 'Hit box width (blocks)', 'num', 0, [0, 10, .1]], ['Size', 'boxH', 'Hit box height (blocks, 0 = from model)', 'num', 0, [0, 20, .1]], ['Size', 'shadow', 'Shadow under it', 'chk', true],
  ['Mob', 'name', 'Name in game', 'txt', 'Studio mob'], ['Mob', 'health', 'Health', 'num', 20, [1, 1000, 1]], ['Mob', 'speed', 'Walk speed', 'num', .25, [0, 1.5, .01]], ['Mob', 'egg1', 'Spawn egg color', 'col', '#4c9dff'], ['Mob', 'egg2', 'Spawn egg spots', 'col', '#ffffff'], ['Mob', 'family', 'Family tags', 'txt', 'studio, mob'], ['Mob', 'nameable', 'Name tags work', 'chk', true], ['Mob', 'leash', 'Can be leashed', 'chk', true], ['Mob', 'persist', 'Never despawns', 'chk', true], ['Mob', 'baby', 'Is a baby (smaller)', 'chk', false], ['Mob', 'xp', 'XP when killed', 'num', 3, [0, 500, 1]], ['Mob', 'knock', 'Knockback resistance', 'num', 0, [0, 1, .05]], ['Mob', 'pushable', 'Can be pushed', 'chk', true], ['Mob', 'pushOthers', 'Pushes others', 'chk', true], ['Mob', 'boss', 'Boss bar', 'chk', false], ['Mob', 'glowEyes', 'Always bright (no dark sides)', 'chk', false],
  ['Moves', 'stroll', 'Walks around', 'chk', true], ['Moves', 'look', 'Looks at players', 'chk', true], ['Moves', 'lookAround', 'Looks around', 'chk', true], ['Moves', 'float', 'Swims up in water', 'chk', true], ['Moves', 'panic', 'Runs when hurt', 'chk', false], ['Moves', 'follow', 'Follows players', 'chk', false], ['Moves', 'tempt', 'Follows food in hand', 'chk', false], ['Moves', 'temptItem', 'Food item', 'txt', 'wheat'], ['Moves', 'jumpH', 'Jump power', 'num', .42, [0, 3, .01]], ['Moves', 'climb', 'Climbs walls', 'chk', false], ['Moves', 'fly', 'Flies', 'chk', false], ['Moves', 'swim', 'Lives in water', 'chk', false], ['Moves', 'water', 'Walks on water', 'chk', false], ['Moves', 'doors', 'Opens doors', 'chk', false], ['Moves', 'avoid', 'Avoids players', 'chk', false], ['Moves', 'sit', 'Sits when told (tamed)', 'chk', false], ['Moves', 'anim', 'Plays my 3D Animate moves', 'chk', true], ['Moves', 'animLoop', 'Moves loop', 'chk', true],
  ['Fight', 'attack', 'Attacks players', 'chk', false], ['Fight', 'dmg', 'Hit damage', 'num', 3, [0, 100, 1]], ['Fight', 'attackMobs', 'Attacks other mobs', 'chk', false], ['Fight', 'range', 'Sees players from (blocks)', 'num', 16, [2, 64, 1]], ['Fight', 'fireImmune', 'Fire and lava do not hurt it', 'chk', false], ['Fight', 'noFall', 'No fall damage', 'chk', true], ['Fight', 'sunBurn', 'Burns in sunlight', 'chk', false], ['Fight', 'breathWater', 'Breathes under water', 'chk', true], ['Fight', 'invul', 'Cannot be hurt at all', 'chk', false],
  ['Friends', 'tame', 'Can be tamed', 'chk', false], ['Friends', 'tameItem', 'Tame with', 'txt', 'bone'], ['Friends', 'tameChance', 'Tame chance', 'num', .33, [.01, 1, .01]], ['Friends', 'ride', 'Can be ridden', 'chk', false], ['Friends', 'seats', 'Seats', 'num', 1, [1, 6, 1]], ['Friends', 'steer', 'Rider steers it', 'chk', true], ['Friends', 'breed', 'Can have babies', 'chk', false], ['Friends', 'breedItem', 'Breed with', 'txt', 'wheat'], ['Friends', 'trade', 'Gives an item when fed', 'chk', false], ['Friends', 'tradeGive', 'Gives', 'txt', 'emerald'],
  ['Spawning', 'spawnNat', 'Shows up in the world by itself', 'chk', false], ['Spawning', 'biomes', 'Where', 'sel', 'any', [['any', 'Anywhere'], ['plains', 'Plains'], ['forest', 'Forests'], ['desert', 'Deserts'], ['ocean', 'Oceans'], ['taiga', 'Snowy places'], ['jungle', 'Jungles'], ['mountain', 'Mountains'], ['nether', 'The Nether'], ['the_end', 'The End']]], ['Spawning', 'when', 'When', 'sel', 'any', [['any', 'Day and night'], ['day', 'Day only'], ['night', 'Night only']]], ['Spawning', 'weight', 'How often', 'num', 10, [1, 100, 1]], ['Spawning', 'herdMin', 'Group size from', 'num', 1, [1, 10, 1]], ['Spawning', 'herdMax', 'Group size to', 'num', 3, [1, 16, 1]], ['Spawning', 'maxNear', 'Most at once nearby', 'num', 8, [1, 64, 1]], ['Spawning', 'under', 'Also underground', 'chk', false],
  ['Drops', 'drop1', 'Drops', 'txt', ''], ['Drops', 'drop1n', 'How many', 'num', 1, [1, 64, 1]], ['Drops', 'drop2', 'Also drops', 'txt', ''], ['Drops', 'drop2n', 'How many', 'num', 1, [1, 64, 1]], ['Drops', 'dropChance', 'Chance of the second drop', 'num', .5, [0, 1, .05]],
  ['Block', 'bHard', 'Seconds to mine', 'num', 1, [0, 60, .1]], ['Block', 'bLight', 'Gives light', 'num', 0, [0, 15, 1]], ['Block', 'bSlip', 'Slippery (friction)', 'num', .4, [0, .9, .05]], ['Block', 'bSolid', 'Solid (you bump into it)', 'chk', true], ['Block', 'bExplode', 'Explosion resistance', 'num', 3, [0, 1200, 1]], ['Block', 'bMap', 'Map color', 'col', '#808080'], ['Block', 'bTab', 'Creative tab', 'sel', 'construction', [['construction', 'Construction'], ['nature', 'Nature'], ['equipment', 'Equipment'], ['items', 'Items']]],
  ['Rules', 'rules', 'NauticX commands', 'code', '#if = toucher = touch = coins = 1 = toucher'], ['Rules', 'reach', 'Touch reach (blocks)', 'num', 1.6, [.5, 6, .1]], ['Rules', 'hpScale', 'NauticX health per heart', 'num', 5, [1, 20, 1]], ['Rules', 'grief', 'Explosions break blocks', 'chk', false]
];
function mcDefaults() { const o = {}; for (const [, k, , , d] of MC_OPT) o[k] = d; return o; }
async function s3McDialog() {
  if (!S3.scene.objs.some(o => o.vis !== false)) { toast('Add a shape first'); return; }
  let saved = null; try { saved = JSON.parse(await dbGet('kv', 'mcopts') || 'null'); } catch (e) { }
  const O = Object.assign(mcDefaults(), saved || {}); if (!saved) O.name = (s3SelObj() || S3.scene.objs[0]).name;
  const tabs = [...new Set(MC_OPT.map(x => x[0]))], nav = h('nav', { class: 's3tabs' }), body = h('div', { class: 'mcbody' }), info = h('div', { class: 'note' });
  let cur = 'Pack', packFile = null;
  const show = () => {
    nav.innerHTML = ''; for (const t of tabs) nav.append(h('button', { class: t === cur ? 'on' : '', onclick: () => { cur = t; show(); } }, t));
    body.innerHTML = '';
    for (const [tab, k, label, kind, , ex] of MC_OPT) {
      if (tab !== cur) continue;
      if (kind === 'chk') body.append(row('', checkBox(label, O[k], v => O[k] = v)));
      else if (kind === 'num') body.append(rangeRow(label, { min: ex[0], max: ex[1], step: ex[2], value: O[k], dec: ex[2] < 1 ? 2 : 0, onInput: v => O[k] = v }));
      else if (kind === 'sel') body.append(srow(label, ex.map(([v, l]) => ({ v, l })), O[k], v => { O[k] = v; if (k === 'into' && v === 'file') phPickFile(f => { packFile = f; toast('Will add to ' + f.name); }, '.mcaddon,.mcpack,.zip'); }));
      else if (kind === 'col') body.append(row(label, colorBtn({ value: O[k] + 'ff', alpha: false, onInput: v => O[k] = v.slice(0, 7) })));
      else if (kind === 'txt') { const i = h('input', { class: 'txt', value: O[k] }); i.addEventListener('input', () => O[k] = i.value); i.addEventListener('keydown', e => e.stopPropagation()); body.append(row(label, i)); }
      else if (kind === 'code') {
        const ta = h('textarea', { class: 'nxcode', spellcheck: 'false' }); ta.value = O[k]; const msg = h('div', { class: 'nxmsg' });
        const check = async () => { const r = await nxCheck(ta.value); msg.innerHTML = ''; const st = r.stats, n = st.same + st.near; if (!r.errs.length) msg.append(h('div', { class: 'ok' }, n ? `${n} command${n > 1 ? 's' : ''} ready for Minecraft: ${st.same} work the same, ${st.near} do the nearest thing` + (st.none ? `, ${st.none} skipped` : '') : 'No rules')); for (const e of r.errs) msg.append(h('div', { class: 'bad' }, e)); for (const e of r.skipped.slice(0, 40)) msg.append(h('div', { class: 'warn' }, e)); if (r.skipped.length > 40) msg.append(h('div', { class: 'warn' }, `and ${r.skipped.length - 40} more`)); };
        ta.addEventListener('input', () => { O[k] = ta.value; clearTimeout(ta._t); ta._t = setTimeout(check, 300); }); ta.addEventListener('keydown', e => e.stopPropagation());
        const add = h('button', { class: 'btn sm', onclick: () => s3NxPick(cmd => { ta.value += (ta.value && !ta.value.endsWith('\n') ? '\n' : '') + cmd; O[k] = ta.value; check(); }) }, 'Insert a NauticX command');
        const cov = h('div', { class: 'hint' }); nxCoverage().then(c => cov.textContent = `Every one of the ${c.same + c.near + c.none} NauticX commands is allowed. ${c.same} work the same in Minecraft, ${c.near} do the nearest thing Minecraft can do, ${c.none} have nothing like it and are skipped.`);
        body.append(h('div', { class: 'hint' }, 'Write NauticX commands, one per line. Only real NauticX commands are allowed. They are the main rules of your mob: on touch (#if = toucher = touch = ...), on click (#on = click = ...), #on_timer = 5s ... #end, or when it appears. #repeat, #if, #wait and variables work too.'), cov, ta, h('div', { class: 'brow' }, add), msg); check();
      }
    }
  };
  show();
  const m = modal('Export for Minecraft', h('div', { class: 'mcdlg' }, nav, body, h('div', { class: 'hint mchint' }, 'Bedrock: open the .mcaddon and turn the pack on in your world. Java: a data pack and a resource pack (1.21.5 or newer). Normal and Low poly keep their real shape in Bedrock; Java models are boxes.')),
    [{ l: 'Cancel' }, { l: 'Export', pri: 1, onClick: () => { s3McExport(O, packFile); } }], { width: 620 });
}
function s3NxPick(onPick) {
  nxCmds().then(C => {
    const box = h('div'), q = h('input', { class: 'txt', placeholder: 'Search NauticX commands' }), list = h('div', { class: 'nxlist' }); let m_;
    const Q = new Map(); for (const k of C.keys()) { const op = nxOp(k, []); Q.set(k, !op || op.o === 'nop' && op.q === 'near' ? 0 : op.q === 'same' ? 2 : 1); }
    const LBL = ['NauticX only', 'nearest in Minecraft', 'same in Minecraft'];
    const fill = () => { list.innerHTML = ''; const s = q.value.toLowerCase().trim(); let n = 0; const names = [...C.keys()].sort((a, b) => (Q.get(b) - Q.get(a)) || a.localeCompare(b)); for (const k of names) { if (s && !k.includes(s)) continue; if (n++ > 150) break; list.append(h('div', { class: 'opt', onclick: () => { m_.close(); onPick('#' + k); } }, '#' + k, h('small', null, C.get(k) + ' · ' + LBL[Q.get(k)]))); } };
    q.addEventListener('input', fill); q.addEventListener('keydown', e => e.stopPropagation()); box.append(q, list); fill();
    m_ = modal('NauticX commands (' + C.size + ')', box, [{ l: 'Close' }], { width: 440 });
  }).catch(() => toast('Could not load the command list'));
}

/* ---------- making the add-on ---------- */
async function s3McExport(O, packFile) {
  try { await dbPut('kv', 'mcopts', JSON.stringify(O)); } catch (e) { }
  const rules = await nxCheck(O.rules); if (rules.errs.length) { toast(rules.errs[0]); return; }
  toast('Making the add-on…', 60000); await sleep(30);
  const ns = (O.ns || 'studio').toLowerCase().replace(/[^a-z0-9_]/g, '') || 'studio', idn = (O.name || 'mob').toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_|_$/g, '') || 'mob', ID = ns + ':' + idn;
  const res = O.kind === 'block' ? 16 : O.res, MESH = O.kind !== 'block' && O.shape !== 'boxes' && s3Style() !== 'block', groups = MESH ? s3SceneMeshes() : s3SceneBoxes(res);
  if (MESH) { const nt = groups.reduce((s, g) => s + g.tris.length, 0); if (nt > 40000) { toast(`That is ${nt} triangles, too many for Minecraft. Use Low poly or fewer details.`); return; } }
  // put the model on the ground, in the middle
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const g of groups) for (const b of g.boxes) { mn = [Math.min(mn[0], b.x), Math.min(mn[1], b.y), Math.min(mn[2], b.z)]; mx = [Math.max(mx[0], b.x + b.w), Math.max(mx[1], b.y + b.h), Math.max(mx[2], b.z + b.d)]; }
  const cx = (mn[0] + mx[0]) / 2, cz = (mn[2] + mx[2]) / 2, PX = v => Math.round(v * res * 1000) / 1000;
  let fit = 1; if (O.kind === 'block') { const big = Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) * res; if (big > 16) fit = 16 / big; }
  const total = groups.reduce((s, g) => s + g.boxes.length, 0); if (total > 6000) { toast(`That is ${total} boxes, too many for Minecraft. Lower Pixels per unit.`); return; } if (!total) { toast('Nothing to export'); return; }
  // texture: one little pixel tile per colour
  const T = MESH ? 3 : +O.texPx, colors = [...new Set(groups.flatMap(g => g.tc || g.boxes.map(b => b.c)))], per = Math.ceil(Math.sqrt(colors.length)), rows = Math.ceil(colors.length / per), nt = Math.max(per, MESH ? rows * 2 : rows, Math.ceil(16 / T)), TW = nt * T, tex = newLayerCanvas(TW, TW), tx = tex.getContext('2d'), r = rng(5), slot = new Map();
  // smooth models read each colour from the middle of its tile; the tile is also drawn upside down so it reads right either way up
  colors.forEach((c, i) => { const u = (i % per) * T, v = Math.floor(i / per) * T; slot.set(c, [u, v]); for (const vv of MESH ? [v, (nt - 1) * T - v] : [v]) for (let a = 0; a < T; a++) for (let b2 = 0; b2 < T; b2++) { const k = MESH ? 1 : 1 + (r() - .5) * O.noise / 50; tx.fillStyle = `rgb(${clamp255((c >> 16 & 255) * k)},${clamp255((c >> 8 & 255) * k)},${clamp255((c & 255) * k)})`; tx.fillRect(u + a, vv + b2, 1, 1); } });
  const png = new Uint8Array(await (await canvasBlob(tex)).arrayBuffer());
  const faces = c => { const [u, v] = slot.get(c), f = { uv: [u, v], uv_size: [T, T] }; return { north: f, south: f, east: f, west: f, up: f, down: f }; };
  // one bone per object (so 3D Animate moves can play), boxes in pixels, x is mirrored the way Bedrock draws models
  const bones = groups.map((g, i) => { const o = g.o, piv = [-PX((o.pos[0] - cx) * fit), PX((o.pos[1] - mn[1]) * fit), PX((o.pos[2] - cz) * fit)]; const bn = 'b' + i + '_' + o.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 20); if (g.tris) return { name: bn, pivot: piv, poly_mesh: mcPolyMesh(g, p => [-PX((p[0] - cx) * fit), PX((p[1] - mn[1]) * fit), PX((p[2] - cz) * fit)], slot, TW) }; return { name: bn, pivot: piv, cubes: g.boxes.map(b => ({ origin: [-PX((b.x + b.w - cx) * fit), PX((b.y - mn[1]) * fit), PX((b.z - cz) * fit)], size: [PX(b.w * fit), PX(b.h * fit), PX(b.d * fit)], uv: faces(b.c) })) }; });
  const W = (mx[0] - mn[0]) * fit, H = (mx[1] - mn[1]) * fit, D = (mx[2] - mn[2]) * fit;
  const geoId = 'geometry.' + ns + '.' + idn, geo = { format_version: '1.12.0', 'minecraft:geometry': [{ description: { identifier: geoId, texture_width: TW, texture_height: TW, visible_bounds_width: Math.ceil(Math.max(W, D) * 1.5 + 1), visible_bounds_height: Math.ceil(H * 1.2 + 1), visible_bounds_offset: [0, H / 2, 0] }, bones }] };
  // 3D Animate keys become a Bedrock animation (moves are relative to where things stand)
  let anim = null;
  if (O.anim && O.kind !== 'block' && groups.some(g => Object.keys(g.o.kf || {}).some(k => (g.o.kf[k] || []).length > 1))) {
    const bAnim = {};
    groups.forEach((g, i) => { const o = g.o, b = {}, kf = o.kf || {};
      if (kf.pos && kf.pos.length) { b.position = {}; for (const k of kf.pos) b.position[k.t.toFixed(3)] = [-PX((k.v[0] - o.pos[0]) * fit), PX((k.v[1] - o.pos[1]) * fit), PX((k.v[2] - o.pos[2]) * fit)]; }
      if (kf.rot && kf.rot.length) { b.rotation = {}; for (const k of kf.rot) b.rotation[k.t.toFixed(3)] = [-(k.v[0] - o.rot[0]), -(k.v[1] - o.rot[1]), k.v[2] - o.rot[2]]; }
      if (kf.scl && kf.scl.length) { b.scale = {}; for (const k of kf.scl) b.scale[k.t.toFixed(3)] = k.v.map((x, j) => x / (o.scl[j] || 1)); }
      if (Object.keys(b).length) bAnim[bones[i].name] = b; });
    anim = { format_version: '1.8.0', animations: { ['animation.' + ns + '.' + idn + '.studio']: { loop: !!O.animLoop, animation_length: S3.scene.dur, bones: bAnim } } };
  }
  const files = [], RP = 'RP_' + ns + '/', BP = 'BP_' + ns + '/', tPath = (O.kind === 'block' ? 'textures/blocks/' : 'textures/entity/') + ns + '_' + idn;
  files.push({ name: RP + 'models/' + (O.kind === 'block' ? 'blocks/' : 'entity/') + idn + '.geo.json', data: JSON.stringify(geo) }, { name: RP + tPath + '.png', data: png });
  const lang = [];
  if (O.kind === 'block') {
    files.push({ name: BP + 'blocks/' + idn + '.json', data: JSON.stringify(mcBlock(ID, geoId, ns, idn, O, W, H, D)) });
    files.push({ name: RP + 'textures/terrain_texture.json', data: JSON.stringify({ resource_pack_name: ns, texture_name: 'atlas.terrain', texture_data: { [ns + '_' + idn]: { textures: tPath } } }), merge: 'terrain' });
    lang.push(`tile.${ID}.name=${O.name}`);
  } else {
    const TP = mcTintParts(ns, idn, O);
    const ce = { format_version: '1.10.0', 'minecraft:client_entity': { description: { identifier: ID, materials: { default: 'entity_alphatest' }, textures: { default: tPath }, geometry: { default: geoId }, render_controllers: [TP.rcId], spawn_egg: { base_color: O.egg1, overlay_color: O.egg2 } } } };
    if (anim) { ce['minecraft:client_entity'].description.animations = { studio: 'animation.' + ns + '.' + idn + '.studio' }; ce['minecraft:client_entity'].description.scripts = { animate: ['studio'] }; files.push({ name: RP + 'animations/' + idn + '.animation.json', data: JSON.stringify(anim) }); }
    files.push({ name: RP + 'entity/' + idn + '.entity.json', data: JSON.stringify(ce) }, { name: RP + 'render_controllers/' + idn + '.render_controllers.json', data: JSON.stringify(TP.rc) });
    files.push({ name: BP + 'entities/' + idn + '.json', data: JSON.stringify(mcEntity(ID, O, W, H, D, TP)) });
    if (O.spawnNat && O.kind === 'mob') files.push({ name: BP + 'spawn_rules/' + idn + '.json', data: JSON.stringify(mcSpawn(ID, O)) });
    if (O.drop1 || O.drop2) files.push({ name: BP + 'loot_tables/entities/' + ns + '_' + idn + '.json', data: JSON.stringify(mcLoot(O)) });
    lang.push(`entity.${ID}.name=${O.name}`, `item.spawn_egg.entity.${ID}.name=${O.name} spawn egg`);
  }
  if (O.kind !== 'block' && Object.values(rules.prog).some(l => l.length)) files.push({ name: BP + 'scripts/' + idn + '.js', data: mcScript(ID, rules.prog, O), script: idn });
  files.push({ name: RP + 'texts/en_US.lang', data: lang.join('\n') + '\n', merge: 'lang' });
  // earlier models in "My Studio pack" come along
  let all = files;
  if (O.into === 'mine') { let prev = []; try { prev = JSON.parse(await dbGet('kv', 'mcpack') || '[]'); } catch (e) { } prev = prev.filter(p => p.id !== ID); prev.push({ id: ID, files: files.map(f => ({ ...f, data: typeof f.data === 'string' ? f.data : 'b64:' + b64of(f.data) })) }); try { await dbPut('kv', 'mcpack', JSON.stringify(prev)); } catch (e) { } all = prev.flatMap(p => p.files.map(f => ({ ...f, data: typeof f.data === 'string' && f.data.startsWith('b64:') ? Uint8Array.from(atob(f.data.slice(4)), ch => ch.charCodeAt(0)) : f.data }))); }
  let out;
  if (O.into === 'file' && packFile) out = await mcMergeInto(packFile, all, O, ns);
  else out = mcPack(all, O, ns);
  downloadBlob(out, (O.packName || 'pack').replace(/[\\/:*?"<>|]+/g, '').trim() + '.mcaddon');
  toast(MESH ? `Made a smooth model with ${groups.reduce((s, g) => s + g.tris.length, 0)} triangles. Open the .mcaddon file to add it to Minecraft.` : `Made ${total} boxes. Open the .mcaddon file to add it to Minecraft.`, 5000);
}
function mcMerge(files) { // the same file from several models (lang, terrain textures) becomes one
  const map = new Map(), out = [];
  for (const f of files) { if (!f.merge) { out.push(f); continue; } const prev = map.get(f.name); if (!prev) { const c = { ...f }; map.set(f.name, c); out.push(c); continue; } if (f.merge === 'lang') prev.data = prev.data + f.data; else { const a = JSON.parse(prev.data), b = JSON.parse(f.data); Object.assign(a.texture_data, b.texture_data); prev.data = JSON.stringify(a); } }
  return out;
}
function mcManifests(O, ns, scripts, bpU, rpU) {
  const v = String(O.ver || '1.0.0').split('.').map(n => parseInt(n, 10) || 0).concat([0, 0, 0]).slice(0, 3), me = [1, 21, 40];
  const rp = { format_version: 2, header: { name: O.packName + ' (looks)', description: O.packDesc, uuid: rpU[0], version: v, min_engine_version: me }, modules: [{ type: 'resources', uuid: rpU[1], version: v }] };
  const bp = { format_version: 2, header: { name: O.packName, description: O.packDesc, uuid: bpU[0], version: v, min_engine_version: me }, modules: [{ type: 'data', uuid: bpU[1], version: v }], dependencies: [{ uuid: rpU[0], version: v }] };
  if (scripts.length) { bp.modules.push({ type: 'script', language: 'javascript', uuid: bpU[2], version: v, entry: 'scripts/main.js' }); bp.dependencies.push({ module_name: '@minecraft/server', version: '1.16.0' }); }
  return { rp, bp };
}
async function mcIds(ns) { let ids = null; try { ids = JSON.parse(await dbGet('kv', 'mcids-' + ns) || 'null'); } catch (e) { } if (!ids) { ids = { bp: [uuid4(), uuid4(), uuid4()], rp: [uuid4(), uuid4()] }; try { await dbPut('kv', 'mcids-' + ns, JSON.stringify(ids)); } catch (e) { } } return ids; }
function mcMain(scripts) { return scripts.map(s => `import "./${s}.js";`).join('\n') + '\n'; }
let MC_IDS = null;
function mcPack(files, O, ns) {
  files = mcMerge(files); const scripts = files.filter(f => f.script).map(f => f.script), ids = MC_IDS;
  const { rp, bp } = mcManifests(O, ns, scripts, ids.bp, ids.rp), RP = 'RP_' + ns + '/', BP = 'BP_' + ns + '/';
  const icon = s3PackIcon(); const all = files.map(f => ({ name: f.name, data: f.data }));
  all.push({ name: RP + 'manifest.json', data: JSON.stringify(rp, null, 1) }, { name: BP + 'manifest.json', data: JSON.stringify(bp, null, 1) }, { name: RP + 'pack_icon.png', data: icon }, { name: BP + 'pack_icon.png', data: icon });
  if (scripts.length) all.push({ name: BP + 'scripts/main.js', data: mcMain(scripts) });
  return zipMake(all);
}
s3McExport = (orig => async function (O) { MC_IDS = await mcIds((O.ns || 'studio').toLowerCase().replace(/[^a-z0-9_]/g, '') || 'studio'); S3.iconPng = await s3IconPng(); return orig.apply(this, arguments); })(s3McExport);
async function s3IconPng() { const c = s3Shot(256, 256); return new Uint8Array(await (await canvasBlob(c)).arrayBuffer()); }
function s3PackIcon() { return S3.iconPng; }
// adds the new files to a pack the player already has (keeps its own ids and files)
async function mcMergeInto(file, files, O, ns) {
  let have; try { have = await zipRead(file); } catch (e) { toast('That pack could not be opened, so a new one was made'); return mcPack(files, O, ns); }
  const dec = new TextDecoder(), mans = have.filter(f => /(^|\/)manifest\.json$/i.test(f.name)).map(f => { let j = null; try { j = JSON.parse(dec.decode(f.data).replace(/\/\/.*$/gm, '')); } catch (e) { } return { f, j, dir: f.name.replace(/manifest\.json$/i, '') }; }).filter(x => x.j);
  const bpM = mans.find(x => (x.j.modules || []).some(m => m.type === 'data' || m.type === 'script')), rpM = mans.find(x => (x.j.modules || []).some(m => m.type === 'resources'));
  if (!bpM && !rpM) { toast('No Minecraft pack found in that file, so a new one was made'); return mcPack(files, O, ns); }
  files = mcMerge(files); const out = new Map(have.map(f => [f.name, f.data])), scripts = [];
  for (const f of files) {
    const isRP = f.name.startsWith('RP_'), m = isRP ? rpM : bpM; if (!m) continue; const name = m.dir + f.name.replace(/^(RP|BP)_[^/]+\//, '');
    if (f.merge && out.has(name)) { const old = dec.decode(out.get(name)); if (f.merge === 'lang') out.set(name, old.replace(/\n?$/, '\n') + f.data); else { try { const a = JSON.parse(old), b = JSON.parse(f.data); a.texture_data = Object.assign(a.texture_data || {}, b.texture_data); out.set(name, JSON.stringify(a)); } catch (e) { out.set(name, f.data); } } }
    else out.set(name, f.data);
    if (f.script) scripts.push(f.script);
  }
  if (bpM && scripts.length) {
    const j = bpM.j; let sm = (j.modules || []).find(m => m.type === 'script');
    if (!sm) { sm = { type: 'script', language: 'javascript', uuid: uuid4(), version: j.header.version, entry: 'scripts/main.js' }; j.modules.push(sm); j.dependencies = (j.dependencies || []).concat([{ module_name: '@minecraft/server', version: '1.16.0' }]); }
    const entry = bpM.dir + sm.entry, old = out.has(entry) ? dec.decode(out.get(entry)) : '', rel = sm.entry.split('/').slice(0, -1).length;
    const add = scripts.map(s => `import "${'../'.repeat(Math.max(0, rel - 1)) || './'}${s}.js";`).filter(l => !old.includes(l)).join('\n');
    out.set(entry, old + (old && !old.endsWith('\n') ? '\n' : '') + add + '\n');
    out.set(bpM.f.name, JSON.stringify(j, null, 1));
  }
  // a newer version number so Minecraft takes the update
  for (const m of [bpM, rpM]) if (m) { const v = m.j.header.version; if (Array.isArray(v)) v[2] = (v[2] || 0) + 1; out.set(m.f.name, JSON.stringify(m.j, null, 1)); }
  return zipMake([...out].map(([name, data]) => ({ name, data })));
}
function mcEntity(ID, O, W, H, D, TP) {
  const c = {}, mob = O.kind === 'mob', fam = String(O.family || '').split(/[\s,]+/).filter(Boolean);
  c['minecraft:type_family'] = { family: fam.length ? fam : ['studio'] };
  c['minecraft:health'] = { value: O.health, max: O.health };
  c['minecraft:collision_box'] = { width: +(O.boxW || Math.max(.2, Math.min(W, D) * O.scale)).toFixed(2), height: +(O.boxH || Math.max(.2, H * O.scale)).toFixed(2) };
  c['minecraft:physics'] = {}; if (O.scale !== 1) c['minecraft:scale'] = { value: O.scale };
  if (O.pushable) c['minecraft:pushable'] = { is_pushable: true, is_pushable_by_piston: true };
  if (O.nameable) c['minecraft:nameable'] = {}; if (O.persist) c['minecraft:persistent'] = {}; if (O.baby) c['minecraft:is_baby'] = {};
  if (O.knock) c['minecraft:knockback_resistance'] = { value: O.knock };
  if (O.xp) c['minecraft:experience_reward'] = { on_death: String(O.xp) };
  if (O.boss) c['minecraft:boss'] = { should_darken_sky: false, hud_range: 55, name: O.name };
  if (O.fireImmune) c['minecraft:fire_immune'] = true;
  if (O.sunBurn) c['minecraft:burns_in_daylight'] = {};
  c['minecraft:breathable'] = O.swim ? { breathes_water: true, breathes_air: false, generates_bubbles: false } : { total_supply: 15, suffocate_time: 0, breathes_water: !!O.breathWater };
  const dmg = []; if (O.noFall) dmg.push({ cause: 'fall', deals_damage: false }); if (O.invul) dmg.push({ cause: 'all', deals_damage: false }); if (dmg.length) c['minecraft:damage_sensor'] = { triggers: dmg };
  if (O.drop1 || O.drop2) c['minecraft:loot'] = { table: 'loot_tables/entities/' + ID.replace(':', '_') + '.json' };
  if (O.leash) c['minecraft:leashable'] = { soft_distance: 4, hard_distance: 6, max_distance: 10 };
  if (mob) {
    c['minecraft:movement'] = { value: O.speed }; c['minecraft:jump.static'] = { jump_power: O.jumpH };
    if (O.fly) { c['minecraft:navigation.fly'] = { can_path_over_water: true, can_path_from_air: true }; c['minecraft:movement.fly'] = {}; c['minecraft:can_fly'] = {}; c['minecraft:behavior.random_fly'] = { priority: 6, xz_dist: 12, y_dist: 6 }; }
    else if (O.swim) { c['minecraft:navigation.generic'] = { can_path_over_water: false, can_swim: true, can_walk: false, can_breach: true }; c['minecraft:movement.sway'] = {}; c['minecraft:underwater_movement'] = { value: O.speed }; c['minecraft:behavior.random_swim'] = { priority: 6, speed_multiplier: 1, xz_dist: 12, y_dist: 6 }; }
    else { c['minecraft:navigation.walk'] = { can_path_over_water: true, avoid_water: !O.water, can_open_doors: !!O.doors, can_walk_in_lava: !!O.fireImmune }; c['minecraft:movement.basic'] = {}; c['minecraft:jump.static'] = { jump_power: O.jumpH }; if (O.stroll) c['minecraft:behavior.random_stroll'] = { priority: 6, speed_multiplier: 1 }; }
    if (O.climb) c['minecraft:can_climb'] = {}; if (O.water) c['minecraft:walk_on_water'] = true; if (O.doors) c['minecraft:annotation.open_door'] = {};
    if (O.float && !O.swim) c['minecraft:behavior.float'] = { priority: 0 };
    if (O.panic) c['minecraft:behavior.panic'] = { priority: 1, speed_multiplier: 1.4 };
    if (O.look) c['minecraft:behavior.look_at_player'] = { priority: 7, look_distance: 6, probability: .02 };
    if (O.lookAround) c['minecraft:behavior.random_look_around'] = { priority: 8 };
    if (O.tempt) c['minecraft:behavior.tempt'] = { priority: 4, speed_multiplier: 1.2, items: [O.temptItem] };
    if (O.follow) c['minecraft:behavior.follow_mob'] = { priority: 5, speed_multiplier: 1, stop_distance: 3, search_range: O.range };
    if (O.avoid) c['minecraft:behavior.avoid_mob_type'] = { priority: 3, entity_types: [{ filters: { test: 'is_family', subject: 'other', value: 'player' }, max_dist: 8, walk_speed_multiplier: 1, sprint_speed_multiplier: 1.4 }] };
    if (O.attack || O.attackMobs) {
      c['minecraft:attack'] = { damage: O.dmg }; c['minecraft:behavior.melee_attack'] = { priority: 2, speed_multiplier: 1.2, track_target: true };
      const t = []; if (O.attack) t.push({ filters: { test: 'is_family', subject: 'other', value: 'player' }, max_dist: O.range }); if (O.attackMobs) t.push({ filters: { all_of: [{ test: 'is_family', subject: 'other', value: 'mob' }, { test: 'is_family', subject: 'other', operator: '!=', value: fam[0] || 'studio' }] }, max_dist: O.range });
      c['minecraft:behavior.nearest_attackable_target'] = { priority: 2, must_see: true, reselect_targets: true, entity_types: t }; c['minecraft:behavior.hurt_by_target'] = { priority: 1 };
    }
    if (O.tame) { c['minecraft:tameable'] = { probability: O.tameChance, tame_items: O.tameItem, tame_event: { event: 'studio:tamed', target: 'self' } }; c['minecraft:behavior.follow_owner'] = { priority: 4, speed_multiplier: 1, start_distance: 10, stop_distance: 2 }; if (O.sit) { c['minecraft:sittable'] = {}; c['minecraft:behavior.stay_while_sitting'] = { priority: 3 }; } }
    if (O.ride) { c['minecraft:rideable'] = { seat_count: O.seats, family_types: ['player'], interact_text: 'action.interact.ride.horse', seats: Array.from({ length: O.seats }, (_, i) => ({ position: [0, +(H * O.scale * .9).toFixed(2), +(-i * .6).toFixed(2)] })) }; if (O.steer) { c['minecraft:input_ground_controlled'] = {}; c['minecraft:behavior.player_ride_tamed'] = {}; } }
    if (O.breed) { c['minecraft:breedable'] = { require_tame: !!O.tame, breed_items: [O.breedItem], breeds_with: { mate_type: ID, baby_type: ID } }; c['minecraft:behavior.breed'] = { priority: 3 }; }
    if (O.trade) c['minecraft:interact'] = { interactions: [{ on_interact: { filters: { test: 'has_equipment', subject: 'other', domain: 'hand', value: O.temptItem } }, use_item: true, spawn_items: { table: 'loot_tables/entities/' + ID.replace(':', '_') + '_gift.json' }, interact_text: 'Feed' }] };
  } else { c['minecraft:movement'] = { value: 0 }; c['minecraft:knockback_resistance'] = { value: 1 }; c['minecraft:pushable'] = { is_pushable: false, is_pushable_by_piston: true }; }
  const desc = { identifier: ID, is_spawnable: true, is_summonable: true, is_experimental: false }, groups = {}, events = { 'studio:tamed': {} };
  if (TP) { desc.properties = TP.props; Object.assign(groups, TP.groups); Object.assign(events, TP.events); }
  const e = { description: desc, components: c, events }; if (Object.keys(groups).length) e.component_groups = groups;
  return { format_version: '1.20.60', 'minecraft:entity': e };
}
function mcSpawn(ID, O) {
  const cond = { 'minecraft:spawns_on_surface': {}, 'minecraft:weight': { default: O.weight }, 'minecraft:herd': { min_size: O.herdMin, max_size: Math.max(O.herdMin, O.herdMax) }, 'minecraft:density_limit': { surface: O.maxNear, underground: O.maxNear } };
  if (O.under) cond['minecraft:spawns_underground'] = {};
  if (O.biomes !== 'any') cond['minecraft:biome_filter'] = { test: 'has_biome_tag', value: O.biomes };
  if (O.when === 'night') cond['minecraft:brightness_filter'] = { min: 0, max: 7, adjust_for_weather: true }; else if (O.when === 'day') cond['minecraft:brightness_filter'] = { min: 8, max: 15, adjust_for_weather: true };
  return { format_version: '1.8.0', 'minecraft:spawn_rules': { description: { identifier: ID, population_control: 'animal' }, conditions: [cond] } };
}
function mcLoot(O) {
  const it = s => s.includes(':') ? s : 'minecraft:' + s.trim().toLowerCase().replace(/\s+/g, '_'), pools = [];
  if (O.drop1) pools.push({ rolls: 1, entries: [{ type: 'item', name: it(O.drop1), weight: 1, functions: [{ function: 'set_count', count: O.drop1n }] }] });
  if (O.drop2) pools.push({ rolls: 1, conditions: [{ condition: 'random_chance', chance: O.dropChance }], entries: [{ type: 'item', name: it(O.drop2), weight: 1, functions: [{ function: 'set_count', count: O.drop2n }] }] });
  return { pools };
}
function mcBlock(ID, geoId, ns, idn, O, W, H, D) {
  const c = { 'minecraft:geometry': geoId, 'minecraft:material_instances': { '*': { texture: ns + '_' + idn, render_method: 'alpha_test' } }, 'minecraft:destructible_by_mining': { seconds_to_destroy: O.bHard }, 'minecraft:destructible_by_explosion': { explosion_resistance: O.bExplode }, 'minecraft:friction': O.bSlip, 'minecraft:map_color': O.bMap };
  if (O.bLight) c['minecraft:light_emission'] = O.bLight;
  c['minecraft:collision_box'] = O.bSolid ? true : false;
  return { format_version: '1.21.40', 'minecraft:block': { description: { identifier: ID, menu_category: { category: O.bTab } }, components: c } };
}

/* ---------- Nautic Online: the model becomes a NauticX mod, which Nautic Online runs ---------- */
async function s3OnlineExport() {
  const objs = S3.scene.objs.filter(o => o.vis !== false); if (!objs.length) { toast('Add a shape first'); return; }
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
      if (o.vis === false) continue; const M = s3MeshFor(o); let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const p of M.v) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); }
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
// File menu gets the new choices
s3FileMenu = (orig => function (anchor) { orig.apply(this, arguments); const list = $('.phmenu', curPop && curPop.el || document); if (!list) return; const it = (l, f) => list.prepend(h('div', { class: 'opt', onclick: () => { closePop(); f(); } }, l)); it('Make it a Nautic Online model', s3OnlineExport); it('Export for Minecraft', s3McDialog); })(s3FileMenu);
s3SendMenu = (orig => function () { orig.apply(this, arguments); const g = $('.modal:last-of-type .ebigs') || [...$$('.modal .ebigs')].pop(); if (!g) return; const big = (ic, l, sub, f) => h('button', { class: 'ebig', onclick: () => { const bg = g.closest('.modal-bg'); if (bg) bg.remove(); f(); } }, h('span', { html: icon(ic) }), h('b', null, l), h('small', null, sub)); g.append(big('mc', 'Minecraft', 'Mob, prop or block add-on', s3McDialog), big('cube3', 'Nautic Online', 'As a model in My Mods', s3OnlineExport)); })(s3SendMenu);
