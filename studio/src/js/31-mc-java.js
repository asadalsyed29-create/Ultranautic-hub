/* ================= Minecraft Java Edition: a resource pack (the model) and a data pack (the mob and its NauticX rules) ================= */
// Java 1.21.5 and newer. The model is an item model shown by an item display that rides along with an invisible mob.
const MCJ_RP = 55, MCJ_DP = 71;
function mcjMeta(desc, fmt) { return JSON.stringify({ pack: { description: desc, pack_format: fmt, supported_formats: [fmt, 999], min_format: fmt, max_format: 999 } }, null, 1); }
function mcjVehicle(O) {
  if (O.kind !== 'mob') return { id: 'minecraft:pig', w: .9, h: .9, still: 1 };
  if (O.attack) return { id: 'minecraft:husk', w: .6, h: 1.95 };
  if (O.fly) return { id: 'minecraft:allay', w: .35, h: .6 };
  if (O.swim) return { id: 'minecraft:axolotl', w: .75, h: .42 };
  return { id: 'minecraft:pig', w: .9, h: .9 };
}
const MCJ_EFF = { fatal_poison: 'poison', village_hero: 'hero_of_the_village', conduit_power: 'conduit_power' };
const jq = s => JSON.stringify(String(s));
function mcjText(s) { // {var} becomes the score of that variable
  const parts = []; String(s || '').split(/(\{\w+\})/).forEach(p => { if (!p) return; const m = p.match(/^\{(\w+)\}$/); if (m) { const k = m[1].toLowerCase(); parts.push(['coins', 'gems', 'score', 'points', 'lives', 'kills'].includes(k) ? { score: { name: '@p', objective: k } } : { score: { name: '#' + k, objective: 'ns_v' } }); } else parts.push({ text: p }); });
  return parts.length ? JSON.stringify(parts.length === 1 ? parts[0] : parts) : '""';
}
// turns the NauticX rules (already read by nxCheck) into .mcfunction files
function mcjCompile(prog, J) {
  const { ns, idn, fn, notes } = J; let k = 0;
  const F = J.F = {}; const name = s => ns + ':' + idn + '/' + s;
  const newFn = p => { const n = (p || 'f') + (k++); F[n] = []; return n; };
  const sel = t => t === 'self' ? '@s' : t === 'who' ? '@a[tag=ns_who]' : t === 'near' ? '@p' : '@a';
  const note = (op, why) => notes.push(`Line ${op.L || '?'}: #${op.n_ || op.o} ${why}`);
  const disp = c => ['scoreboard players operation #cur ns_id = @s ns_id', `execute as @e[tag=${ns}_${idn}_d] if score @s ns_id = #cur ns_id run ${c}`];
  const vv = x => { const s = String(x == null ? '' : x).trim(), n = Number(s); return s !== '' && isFinite(n) ? { n: Math.round(n) } : /^\w+$/.test(s) ? { v: '#' + s.toLowerCase() } : null; };
  const PS = ['coins', 'gems', 'score', 'points', 'lives', 'kills'];
  const sc = x => { const k = x.toLowerCase(); if (PS.includes(k)) { J.obj.add(k); return `@p[tag=ns_who] ${k}`; } if (k === 'health' || k === 'hp') return null; return `#${k} ns_v`; };
  const cond = c => { // returns execute parts like "if score ... matches 6.." or null when Java cannot check it
    c = String(c || '').trim(); const l = c.toLowerCase(); if (!c || l === 'true' || l === 'always' || /touch|click/.test(l)) return '';
    if (l === 'false' || l === 'never') return 'if score #never ns_c matches 1';
    if (/\s+and\s+/.test(l)) { const p = l.split(/\s+and\s+/).map(cond); return p.includes(null) ? null : p.join(' '); }
    if (l.startsWith('not ')) { const p = cond(c.slice(4)); return p == null ? null : p.replace(/^if /, 'unless ').replace(/ if /g, ' unless '); }
    if (l === 'night' || l === 'day') return `${l === 'night' ? 'if' : 'unless'} predicate {condition:"minecraft:time_check",value:{min:13000,max:23000},period:24000}`;
    const m = c.match(/^(\w+)\s*(>=|<=|!=|==|=|>|<)\s*(.+)$/); if (!m) { const s = sc(c); return s ? `unless score ${s} matches 0` : null; }
    const a = sc(m[1]), b = vv(m[3]); if (!a || !b) return null;
    if (b.n != null) { const n = b.n, r = { '>': `${n + 1}..`, '<': `..${n - 1}`, '>=': `${n}..`, '<=': `..${n}`, '=': `${n}`, '==': `${n}`, '!=': `${n}` }[m[2]]; return (m[2] === '!=' ? 'unless' : 'if') + ` score ${a} matches ${r}`; }
    const bs = sc(m[3].trim()); if (!bs) return null; const o = { '=': '=', '==': '=', '!=': '=' }[m[2]] || m[2]; return (m[2] === '!=' ? 'unless' : 'if') + ` score ${a} ${o} ${bs}`;
  };
  const C = c => { const r = cond(c); if (r == null) { notes.push(`#if/#while "${c}" cannot be checked in Java, it is treated as true`); return ''; } return r; };
  // a check is kept in its own flag, so "else" and "not" are simple
  const flag = (c, neg) => { const fl = `#k${k++}`, x = C(c), a = neg ? 0 : 1; return [fl, x ? [`scoreboard players set ${fl} ns_c ${1 - a}`, `execute ${x} run scoreboard players set ${fl} ns_c ${a}`] : [`scoreboard players set ${fl} ns_c ${a}`]]; };
  const hasWait = l => (l || []).some(s => s.wait || s.waitc != null || s.blk === 'forever' || s.blk === 'while' || hasWait(s.body) || hasWait(s.els));
  // a wait: remember who is waiting, then run the rest later
  const waitThen = (ticks, target) => { const w = newFn('w'), tag = `${ns}_${idn}_${w}`; F[w] = [`tag @e[tag=${tag}] add ${tag}r`, `tag @e[tag=${tag}r] remove ${tag}`, `tag @a[tag=${tag}p] add ns_who`, `tag @a[tag=${tag}p] remove ${tag}p`, `execute as @e[tag=${tag}r] at @s run function ${name(target)}`, `tag @e[tag=${tag}r] remove ${tag}r`, 'tag @a remove ns_who']; return [`tag @s add ${tag}`, `tag @a[tag=ns_who] add ${tag}p`, `schedule function ${name(w)} ${Math.max(1, ticks)}t append`]; };
  const after = (rest, cont) => { if (!rest.length && !cont) return null; const r = newFn('r'); comp(rest, F[r], cont); return r; };
  function comp(list, out, cont) {
    for (let i = 0; i < list.length; i++) {
      const st = list[i], rest = list.slice(i + 1);
      if (st.call) { out.push(`function ${name(st.call)}`); continue; }
      if (st.wait) { const r = after(rest, cont) || newFn('e'); out.push(...waitThen(st.wait, r)); return; }
      if (st.waitc != null) { const r = after(rest, cont) || newFn('e'), p = newFn('p'), q = newFn('q'), [fl, set] = flag(st.waitc, st.neg); F[q] = waitThen(5, p); F[p].push(...set, `execute if score ${fl} ns_c matches 1 run function ${name(r)}`, `execute if score ${fl} ns_c matches 0 run function ${name(q)}`); out.push(`function ${name(p)}`); return; }
      if (st.stop) { out.push('return 0'); return; }
      if (st.blk === 'repeat') { const n = Math.min(st.n, hasWait(st.body) ? 20 : 200); if (n < st.n) notes.push(`#repeat = ${st.n} runs ${n} times in Java`); if (hasWait(st.body)) { comp([].concat(...Array(n).fill(st.body), rest), out, cont); return; } const b = newFn('b'); comp(st.body, F[b], null); for (let j = 0; j < n; j++) out.push(`function ${name(b)}`); continue; }
      if (st.blk === 'forever') { const f = newFn('l'); comp(st.body.concat(hasWait(st.body) ? [] : [{ wait: 2 }], [{ call: f }]), F[f], null); out.push(`function ${name(f)}`); return; }
      if (st.blk === 'while') { const f = newFn('l'), r = after(rest, cont), b = newFn('b'), [fl, set] = flag(st.c, st.neg); comp(st.body.concat(hasWait(st.body) ? [] : [{ wait: 1 }], [{ call: f }]), F[b], null); F[f].push(...set, `execute if score ${fl} ns_c matches 1 run function ${name(b)}`); if (r) F[f].push(`execute if score ${fl} ns_c matches 0 run function ${name(r)}`); out.push(`function ${name(f)}`); return; }
      if (st.blk === 'if' || st.blk === 'once') {
        let fl, set = [], pre = [];
        if (st.blk === 'once') { const tag = `${ns}_${idn}_${st.key}`; fl = `#k${k++}`; if (st.ever) { set = [`scoreboard players set ${fl} ns_c 1`, `execute if score #${tag} ns_c matches 1 run scoreboard players set ${fl} ns_c 0`]; pre = [`scoreboard players set #${tag} ns_c 1`]; } else { set = [`scoreboard players set ${fl} ns_c 1`, `execute if entity @s[tag=${tag}] run scoreboard players set ${fl} ns_c 0`]; pre = [`tag @s add ${tag}`]; } }
        else [fl, set] = flag(st.c, st.neg);
        out.push(...set); const wt = hasWait(st.body) || hasWait(st.els), r = wt ? after(rest, cont) : null, b = newFn('b'); F[b].push(...pre); comp(st.body, F[b], r);
        out.push(`execute if score ${fl} ns_c matches 1 run function ${name(b)}`);
        if ((st.els && st.els.length) || r) { const e = newFn('b'); comp(st.els || [], F[e], r); out.push(`execute if score ${fl} ns_c matches 0 run function ${name(e)}`); }
        if (wt) return; continue;
      }
      if (st.o) out.push(...mcjOp(st, sel(st.t), J, disp, note));
    }
    if (cont) out.push(`function ${name(cont)}`);
  }
  const top = {};
  for (const key of ['spawn', 'touch', 'click', 'death']) { const n = 'on_' + key; F[n] = []; comp(prog[key] || [], F[n], null); top[key] = (prog[key] || []).length > 0; }
  J.timers = (prog.timer || []).map(b => { const n = newFn('timer'); comp(b.body, F[n], null); return { n, every: Math.max(1, Math.round((b.every || 5) * 20)) }; });
  J.near = (prog.near || []).map(b => { const n = newFn('near'); comp(b.body, F[n], null); return { n, d: b.d || 8 }; });
  J.far = (prog.far || []).map(b => { const n = newFn('far'); comp(b.body, F[n], null); return { n, d: b.d || 8 }; });
  return top;
}
function mcjOp(op, T, J, disp, note) {
  const { ns, idn } = J, R = [], s = x => Math.max(1, Math.round(x));
  switch (op.o) {
    case 'eff': { const e = MCJ_EFF[op.e] || op.e; R.push(`effect give ${T} minecraft:${e} ${op.s >= 100000 ? 'infinite' : s(op.s)} ${Math.min(255, op.a || 0)} true`); break; }
    case 'clear': R.push(`effect clear ${T}` + (op.e ? ' minecraft:' + (MCJ_EFF[op.e] || op.e) : '')); break;
    case 'kill': R.push(T === '@s' ? `function ${ns}:${idn}/remove` : `kill ${T}`); break;
    case 'dmg': R.push(`execute as ${T} run damage @s ${+(op.n / J.HPS).toFixed(2)} minecraft:generic`); break;
    case 'heal': case 'hp': R.push(`effect give ${T} minecraft:instant_health 1 ${Math.max(0, Math.min(10, Math.ceil(op.n / J.HPS / 4) - 1))} true`); break;
    case 'msg': { const t = op.k === 'chat' ? mcjText('<' + J.name + '> ' + (op.s || '')) : mcjText(op.s); R.push(op.k === 'chat' ? `tellraw @a ${t}` : `title ${T} ${op.k === 'title' ? 'title' : op.k === 'sub' ? 'subtitle' : 'actionbar'} ${t}`); break; }
    case 'countdown': R.push(`title ${T} title {"text":"Go!"}`); note(op, 'shows Go! without counting in Java'); break;
    case 'snd': R.push(`playsound minecraft:${op.s[1]} master @a ~ ~ ~ 1 1`); break;
    case 'note': for (const kk of op.k) { let n = kk; while (n < 54) n += 12; while (n > 78) n -= 12; R.push(`playsound minecraft:block.note_block.${op.i[1]} record @a ~ ~ ~ 1 ${Math.pow(2, (n - 66) / 12).toFixed(3)}`); } break;
    case 'part': { const p = op.p && op.p[1]; if (!p) break; if (op.c) { const c = op.c, f = i => (parseInt(c.slice(i, i + 2), 16) / 255).toFixed(2); R.push(`particle minecraft:dust{color:[${f(0)},${f(2)},${f(4)}],scale:1.5} ~ ~1 ~ .6 .7 .6 0 ${Math.min(op.n || 12, 40)}`); } else R.push(`particle minecraft:${p} ~ ~1 ~ .6 .7 .6 0.02 ${Math.min(op.n || 12, 40)}`); break; }
    case 'tint': { let c = op.c || 'ffffff'; if (op.m === 'off') c = 'ffffff'; if (op.m === 'random') c = Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0'); if (op.m !== 'set' && op.m !== 'off' && op.m !== 'random') note(op, 'sets the colour once in Java'); R.push(...disp(`data merge entity @s {item:{components:{"minecraft:custom_model_data":{colors:[${parseInt(c, 16)}]}}}}`)); break; }
    case 'name': R.push(`data merge entity @s {CustomName:${jq(op.s)},CustomNameVisible:1b}`); break;
    case 'knock': R.push(`effect give ${T} minecraft:levitation 1 3 true`); note(op, 'lifts players up in Java (Java cannot push players)'); break;
    case 'speed': R.push(op.n >= 16 ? `effect give ${T} minecraft:speed infinite ${Math.min(10, Math.round((op.n - 16) / 8))} true` : `effect give ${T} minecraft:slowness infinite ${Math.min(6, Math.round((16 - op.n) / 3))} true`); break;
    case 'jumpp': R.push(`effect give ${T} minecraft:jump_boost infinite ${Math.max(0, Math.min(10, Math.round((op.n - 50) / 15)))} true`); break;
    case 'tp': R.push(`tp ${T} ${op.v.join(' ')}`); break;
    case 'tpmob': case 'tphome': R.push(`tp ${T} @s`); if (op.o === 'tphome') note(op, 'brings players to the mob in Java'); break;
    case 'time': R.push(`time set ${op.v}`); break;
    case 'weather': R.push(`weather ${op.w === 'rain' ? 'rain' : op.w === 'thunder' ? 'thunder' : 'clear'}`); break;
    case 'cmd': if (!op.j) { note(op, 'has no Java version, it is skipped'); break; } R.push(op.at === 'self' ? op.j : `execute as ${T} at @s run ${op.j}`); if (op.part) R.push(`particle minecraft:${op.part[1]} ~ ~1 ~ 1 1 1 0 20`); break;
    case 'score': J.obj.add(op.k); R.push(`scoreboard players ${op.set ? 'set' : 'add'} ${T} ${op.k} ${Math.round(op.n)}`); break;
    case 'give': R.push(`give ${T} ${mcItem(op.it)}`); break;
    case 'win': R.push(`title ${T} title {"text":"You win!"}`, `execute as ${T} at @s run playsound minecraft:entity.player.levelup master @s`); break;
    case 'lose': R.push(`title ${T} title {"text":"You lose"}`, `execute as ${T} at @s run playsound minecraft:entity.villager.no master @s`); break;
    case 'explode': if (J.grief) R.push('summon minecraft:tnt ~ ~ ~ {fuse:0}'); else R.push('particle minecraft:explosion_emitter ~ ~1 ~', 'playsound minecraft:entity.generic.explode master @a ~ ~ ~', `execute as @a[distance=..${op.r || 3}] run damage @s 6 minecraft:explosion`); break;
    case 'destroy': if (op.part) R.push(`particle minecraft:${op.part[1]} ~ ~1 ~ .6 .7 .6 0 20`); R.push(`function ${ns}:${idn}/remove`); break;
    case 'clone': R.push(`execute positioned ~1 ~ ~ run function ${ns}:summon_${idn}`); break;
    case 'summon': R.push(`summon ${op.b} ~ ~1 ~`); break;
    case 'size': { const z = [.35, .6, 1, 1.6, 2.5][op.z] || 1; R.push(`attribute @s minecraft:scale base set ${+(J.vs * z).toFixed(3)}`, ...disp(`data merge entity @s {transformation:{scale:[${(J.ds * z).toFixed(3)}f,${(J.ds * z).toFixed(3)}f,${(J.ds * z).toFixed(3)}f],translation:[0f,${(J.ty * z).toFixed(3)}f,0f]}}`)); break; }
    case 'var': { const v = '#' + op.v, x = op.x, f = op.f, n = Number(x), num = String(x).trim() !== '' && isFinite(n), xv = /^\w+$/.test(String(x || '').trim()) ? '#' + String(x).trim().toLowerCase() : null;
      const opn = { add: '+=', sub: '-=', mul: '*=', div: '/=', mod: '%=', min: '<', max: '>' }[f];
      if (f === 'set' && num) R.push(`scoreboard players set ${v} ns_v ${Math.round(n)}`);
      else if (f === 'set' && xv) R.push(`scoreboard players operation ${v} ns_v = ${xv} ns_v`);
      else if ((f === 'add' || f === 'sub') && num) R.push(`scoreboard players ${f === 'add' ? 'add' : 'remove'} ${v} ns_v ${Math.round(n)}`);
      else if (opn && num) { J.consts.add(Math.round(n)); R.push(`scoreboard players operation ${v} ns_v ${opn} #${Math.round(n)} ns_c`); }
      else if (opn && xv) R.push(`scoreboard players operation ${v} ns_v ${opn} ${xv} ns_v`);
      else if (f === 'inc' || f === 'dec') R.push(`scoreboard players ${f === 'inc' ? 'add' : 'remove'} ${v} ns_v 1`);
      else if (f === 'negate') { J.consts.add(-1); R.push(`scoreboard players operation ${v} ns_v *= #-1 ns_c`); }
      else if (f === 'random') R.push(`execute store result score ${v} ns_v run random value 1..${Math.max(1, Math.round(num ? n : 100))}`);
      else if (f === 'reset') R.push('scoreboard players reset * ns_v');
      else note(op, 'works on text or lists, which Java scores cannot hold, it is skipped');
      break; }
    case 'spin': { const d = Math.round((op.r || 90) / 20); if (!d) break; J.spins.add(d); R.push(`function ${ns}:${idn}/stopmove`, `tag @s add ${ns}_sp${d}`); break; }
    case 'stopmove': R.push(`function ${ns}:${idn}/stopmove`); break;
    case 'turn': R.push(`tp @s ~ ~ ~ ~${Math.round(op.r || 90)} ~`); break;
    case 'move': { const [x, y, z] = op.v || [0, 0, 0]; R.push(op.local ? `tp @s ^ ^${y} ^${z}` : `tp @s ~${x} ~${y} ~${z}`); break; }
    case 'moveto': R.push(`tp @s ${op.v.join(' ')}`); break;
    case 'face': R.push('tp @s ~ ~ ~ facing entity @p eyes'); break;
    case 'blink': R.push('spreadplayers ~ ~ 0 4 false @s'); break;
    case 'leap': R.push('effect give @s minecraft:levitation 1 4 true'); note(op, 'floats up in Java'); break;
    case 'chase': R.push(`effect give @s minecraft:speed infinite ${Math.min(5, Math.round(op.d || 1))} true`); note(op, 'makes the mob faster in Java'); break;
    case 'nop': break;
    default: note(op, 'has no Java version, it is skipped');
  }
  return R;
}
// makes both Java packs for the current model
async function mcJavaFiles(O, rules) {
  const ns = (O.ns || 'studio').toLowerCase().replace(/[^a-z0-9_]/g, '') || 'studio', idn = (O.name || 'mob').toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_|_$/g, '') || 'mob';
  const res = O.kind === 'block' ? 16 : O.res, groups = s3SceneBoxes(res), notes = [];
  if (S3.scene.objs.some(o => o.vis !== false) && s3Style() !== 'block') notes.push('Java Edition models can only be made of boxes, so smooth and low poly models are boxes in Java');
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const g of groups) for (const b of g.boxes) { mn = [Math.min(mn[0], b.x), Math.min(mn[1], b.y), Math.min(mn[2], b.z)]; mx = [Math.max(mx[0], b.x + b.w), Math.max(mx[1], b.y + b.h), Math.max(mx[2], b.z + b.d)]; }
  const total = groups.reduce((s, g) => s + g.boxes.length, 0); if (!total) return null; if (total > 4000) { toast(`That is ${total} boxes, too many for a Java model. Lower Pixels per unit.`); return null; }
  const px = v => v * res, size = [0, 1, 2].map(k => px(mx[k] - mn[k])), big = Math.max(...size), kf = big > 47 ? 47 / big : 1, ctr = [0, 1, 2].map(k => px((mn[k] + mx[k]) / 2));
  const T = +O.texPx, colors = [...new Set(groups.flatMap(g => g.boxes.map(b => b.c)))], per = Math.ceil(Math.sqrt(colors.length)), nt = Math.max(per, Math.ceil(16 / T)), TW = nt * T, tex = newLayerCanvas(TW, TW), tx = tex.getContext('2d'), r = rng(5), slot = new Map();
  colors.forEach((c, i) => { const u = (i % per) * T, v = Math.floor(i / per) * T; slot.set(c, [u, v]); for (let a = 0; a < T; a++) for (let b2 = 0; b2 < T; b2++) { const k = 1 + (r() - .5) * O.noise / 50; tx.fillStyle = `rgb(${clamp255((c >> 16 & 255) * k)},${clamp255((c >> 8 & 255) * k)},${clamp255((c & 255) * k)})`; tx.fillRect(u + a, v + b2, 1, 1); } });
  const png = new Uint8Array(await (await canvasBlob(tex)).arrayBuffer()), q = x => Math.round(x * 1000) / 1000;
  const elements = groups.flatMap(g => g.boxes.map(b => { const [u, v] = slot.get(b.c), f = { uv: [q(u * 16 / TW), q(v * 16 / TW), q((u + T) * 16 / TW), q((v + T) * 16 / TW)], texture: '#0', tintindex: 0 };
    return { from: [0, 1, 2].map(k => q((px([b.x, b.y, b.z][k]) - ctr[k]) * kf + 8)), to: [0, 1, 2].map(k => q((px([b.x + b.w, b.y + b.h, b.z + b.d][k]) - ctr[k]) * kf + 8)), faces: { north: f, south: f, east: f, west: f, up: f, down: f } }; }));
  const model = { textures: { 0: `${ns}:item/${idn}`, particle: `${ns}:item/${idn}` }, elements };
  const itemDef = { model: { type: 'minecraft:model', model: `${ns}:item/${idn}`, tints: [{ type: 'minecraft:custom_model_data', index: 0, default: 16777215 }] } };
  // sizes: the model is drawn at scale ds, lifted so it stands on the ground; the invisible mob is sized to the model
  const veh = mcjVehicle(O), wBlocks = Math.max(size[0], size[2]) / 16 * O.scale, hBlocks = size[1] / 16 * O.scale;
  const J = { ns, idn, name: O.name, notes, HPS: +O.hpScale || 5, grief: !!O.grief, obj: new Set(), consts: new Set([20]), spins: new Set(), ds: O.scale / kf, ty: hBlocks / 2, vs: Math.max(.0625, Math.min(16, wBlocks / veh.w)) };
  J.spinTags = () => [...J.spins].map(d => `${ns}_sp${d}`);
  const top = mcjCompile(rules.prog, J), F = J.F, n = s => `${ns}:${idn}/${s}`, D = `data/${ns}/function/`, files = [];
  const loot = O.drop1 || O.drop2 ? `${ns}:entities/${idn}` : 'minecraft:empty';
  const attrs = [`{id:"minecraft:max_health",base:${O.health}}`, `{id:"minecraft:scale",base:${q(J.vs)}}`, `{id:"minecraft:movement_speed",base:${veh.still ? 0 : q(O.speed)}}`]; if (veh.id === 'minecraft:husk') attrs.push(`{id:"minecraft:attack_damage",base:${O.dmg}}`, `{id:"minecraft:follow_range",base:${O.range}}`);
  const nbt = `{Tags:["${ns}_spawn_${idn}"],Silent:1b,PersistenceRequired:1b,DeathLootTable:"${loot}",NoAI:${veh.still ? 1 : 0}b,CustomName:${jq(O.name)},active_effects:[{id:"minecraft:invisibility",duration:-1,show_particles:0b}],attributes:[${attrs.join(',')}],Health:${O.health}f${O.fireImmune ? ',Fire:-1s' : ''}${O.invul ? ',Invulnerable:1b' : ''}}`;
  const clickable = top.click || O.kind !== 'mob';
  F.adopt = [`tag @s remove ${ns}_spawn_${idn}`, `tag @s add ${ns}_m`, `tag @s add ${ns}_${idn}`, 'scoreboard players add #next ns_id 1', 'scoreboard players operation @s ns_id = #next ns_id',
    `summon minecraft:item_display ~ ~ ~ {Tags:["${ns}_d","${ns}_${idn}_d","ns_new"],teleport_duration:2,item:{id:"minecraft:stick",count:1,components:{"minecraft:item_model":"${ns}:${idn}"}},transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[0f,${q(J.ty)}f,0f],scale:[${q(J.ds)}f,${q(J.ds)}f,${q(J.ds)}f]}}`,
    clickable ? `summon minecraft:interaction ~ ~ ~ {Tags:["${ns}_i","${ns}_${idn}_i","ns_new"],width:${q(Math.max(.3, wBlocks))}f,height:${q(Math.max(.3, hBlocks))}f,response:1b}` : '',
    'scoreboard players operation @e[tag=ns_new] ns_id = #next ns_id', 'tag @e[tag=ns_new] remove ns_new', 'tag @a add ns_who', `function ${n('on_spawn')}`, 'tag @a remove ns_who'].filter(Boolean);
  const each = ['scoreboard players operation #cur ns_id = @s ns_id', 'scoreboard players add @s ns_t 1',
    `execute as @e[tag=${ns}_${idn}_d] if score @s ns_id = #cur ns_id run tp @s ~ ~ ~ ~ 0`, `execute as @e[tag=${ns}_${idn}_d] if score @s ns_id = #cur ns_id run tag @s add ns_ok`];
  if (clickable) each.push(`execute as @e[tag=${ns}_${idn}_i] if score @s ns_id = #cur ns_id run tp @s ~ ~ ~`, `execute as @e[tag=${ns}_${idn}_i] if score @s ns_id = #cur ns_id run tag @s add ns_ok`,
    `execute as @e[tag=${ns}_${idn}_i] if score @s ns_id = #cur ns_id run function ${n('read_i')}`,
    `execute if score #hit ns_c matches 1 unless entity @s[nbt={Invulnerable:1b}] run damage @s 3 minecraft:player_attack by @p[tag=ns_who]`,
    `execute if score #click ns_c matches 1 run function ${n('on_click')}`, 'scoreboard players set #click ns_c 0', 'scoreboard players set #hit ns_c 0', 'tag @a remove ns_who');
  F.read_i = ['execute if data entity @s interaction on target run tag @s add ns_who', 'execute if data entity @s interaction run scoreboard players set #click ns_c 1', 'data remove entity @s interaction',
    'execute if data entity @s attack on attacker run tag @s add ns_who', 'execute if data entity @s attack run scoreboard players set #hit ns_c 1', 'execute if data entity @s attack run scoreboard players set #click ns_c 1', 'data remove entity @s attack'];
  if (top.touch) each.push(`execute as @a[distance=..${q((+O.reach || 1.6) + wBlocks / 2)}] unless score @s ns_cd matches 1.. run tag @s add ns_who`, `execute if entity @a[tag=ns_who] run function ${n('on_touch')}`, 'scoreboard players set @a[tag=ns_who] ns_cd 20', 'tag @a remove ns_who');
  J.timers.forEach(t => { J.consts.add(t.every); each.push('scoreboard players operation #m ns_t = @s ns_t', `scoreboard players operation #m ns_t %= #${t.every} ns_c`, `execute if score #m ns_t matches 0 run tag @p add ns_who`, `execute if score #m ns_t matches 0 run function ${n(t.n)}`, 'tag @a remove ns_who'); });
  J.near.forEach((b, i) => { const tg = `${ns}_${idn}_n${i}`; each.push(`execute unless entity @s[tag=${tg}] if entity @a[distance=..${b.d}] run tag @p add ns_who`, `execute unless entity @s[tag=${tg}] if entity @a[distance=..${b.d}] run function ${n(b.n)}`, `execute if entity @a[distance=..${b.d}] run tag @s add ${tg}`, `execute unless entity @a[distance=..${b.d}] run tag @s remove ${tg}`, 'tag @a remove ns_who'); });
  J.far.forEach((b, i) => { const tg = `${ns}_${idn}_f${i}`; each.push(`execute unless entity @s[tag=${tg}] unless entity @a[distance=..${b.d}] run function ${n(b.n)}`, `execute unless entity @a[distance=..${b.d}] run tag @s add ${tg}`, `execute if entity @a[distance=..${b.d}] run tag @s remove ${tg}`); });
  for (const d of J.spins) each.push(`execute if entity @s[tag=${ns}_sp${d}] run tp @s ~ ~ ~ ~${d} ~`);
  F.each = each;
  F.stopmove = J.spinTags().map(t => `tag @s remove ${t}`); if (!F.stopmove.length) F.stopmove.push('return 0');
  F.remove = ['scoreboard players operation #cur ns_id = @s ns_id', `execute as @e[tag=${ns}_${idn}_i] if score @s ns_id = #cur ns_id run kill @s`, 'kill @s'];
  // the mob died: its model is left alone, so the death rules run there and the model goes away
  F.gone = ['tag @p add ns_who', `function ${n('on_death')}`, 'tag @a remove ns_who', 'scoreboard players operation #cur ns_id = @s ns_id', `execute as @e[tag=${ns}_${idn}_i] if score @s ns_id = #cur ns_id run kill @s`, 'kill @s'];
  const load = ['scoreboard objectives add ns_id dummy', 'scoreboard objectives add ns_t dummy', 'scoreboard objectives add ns_c dummy', 'scoreboard objectives add ns_v dummy', 'scoreboard objectives add ns_cd dummy', ...[...J.obj].map(o => `scoreboard objectives add ${o} dummy ${jq(o[0].toUpperCase() + o.slice(1))}`), ...[...J.consts].map(c => `scoreboard players set #${c} ns_c ${c}`)];
  const tick = ['scoreboard players remove @a[scores={ns_cd=1..}] ns_cd 1', `execute as @e[tag=${ns}_spawn_${idn}] at @s run function ${n('adopt')}`, `execute as @e[tag=${ns}_${idn}] at @s run function ${n('each')}`,
    `execute as @e[tag=${ns}_${idn}_d,tag=!ns_ok] at @s run function ${n('gone')}`, `execute as @e[tag=${ns}_${idn}_i,tag=!ns_ok] run kill @s`, `tag @e[tag=${ns}_${idn}_d] remove ns_ok`, `tag @e[tag=${ns}_${idn}_i] remove ns_ok`];
  for (const k in F) files.push({ name: D + idn + '/' + k + '.mcfunction', data: F[k].join('\n') + '\n' });
  files.push({ name: D + 'load_' + idn + '.mcfunction', data: load.join('\n') + '\n' }, { name: D + 'tick_' + idn + '.mcfunction', data: tick.join('\n') + '\n' });
  files.push({ name: D + 'summon_' + idn + '.mcfunction', data: `summon ${veh.id} ~ ~ ~ ${nbt}\n` });
  const egg = veh.id.replace('minecraft:', '') + '_spawn_egg';
  files.push({ name: D + 'give_' + idn + '.mcfunction', data: `give @s minecraft:${egg}[minecraft:entity_data={id:"${veh.id}",${nbt.slice(1, -1)}},minecraft:item_name=${jq(O.name + ' spawn egg')}]\n` });
  if (O.drop1 || O.drop2) { const it = mcItem, pools = []; if (O.drop1) pools.push({ rolls: 1, entries: [{ type: 'minecraft:item', name: it(O.drop1), functions: [{ function: 'minecraft:set_count', count: O.drop1n }] }] }); if (O.drop2) pools.push({ rolls: 1, conditions: [{ condition: 'minecraft:random_chance', chance: O.dropChance }], entries: [{ type: 'minecraft:item', name: it(O.drop2), functions: [{ function: 'minecraft:set_count', count: O.drop2n }] }] }); files.push({ name: `data/${ns}/loot_table/entities/${idn}.json`, data: JSON.stringify({ type: 'minecraft:entity', pools }) }); }
  files.push({ name: 'data/minecraft/tags/function/load.json', data: JSON.stringify({ values: [`${ns}:load_${idn}`] }), merge: 'tag' }, { name: 'data/minecraft/tags/function/tick.json', data: JSON.stringify({ values: [`${ns}:tick_${idn}`] }), merge: 'tag' });
  const rp = [{ name: `assets/${ns}/items/${idn}.json`, data: JSON.stringify(itemDef) }, { name: `assets/${ns}/models/item/${idn}.json`, data: JSON.stringify(model) }, { name: `assets/${ns}/textures/item/${idn}.png`, data: png }];
  if (O.kind === 'block') notes.push('Java Edition has no custom blocks, so in Java it is a thing that stands still');
  if (O.anim && S3.scene.objs.some(o => Object.keys(o.kf || {}).some(k => (o.kf[k] || []).length > 1))) notes.push('3D Animate moves only play in Bedrock; Java models stand still (the rules can still spin and move them)');
  return { id: ns + ':' + idn, ns, idn, dp: files, rp, notes };
}
function mcjMerge(files) { const map = new Map(), out = []; for (const f of files) { if (f.merge !== 'tag') { out.push(f); continue; } const prev = map.get(f.name); if (!prev) { const c = { ...f }; map.set(f.name, c); out.push(c); continue; } const a = JSON.parse(prev.data), b = JSON.parse(f.data); a.values = [...new Set(a.values.concat(b.values))]; prev.data = JSON.stringify(a); } return out; }
async function mcJavaExport(O, rules) {
  const J = await mcJavaFiles(O, rules); if (!J) return null; J.notes = [...new Set(J.notes)];
  let models = [J];
  if (O.into === 'mine') { let prev = []; try { prev = JSON.parse(await dbGet('kv', 'mcjpack') || '[]'); } catch (e) { } prev = prev.filter(p => p.id !== J.id); const enc = f => ({ ...f, data: typeof f.data === 'string' ? f.data : 'b64:' + b64of(f.data) }); prev.push({ id: J.id, dp: J.dp.map(enc), rp: J.rp.map(enc) }); try { await dbPut('kv', 'mcjpack', JSON.stringify(prev)); } catch (e) { }
    const dec = f => ({ ...f, data: typeof f.data === 'string' && f.data.startsWith('b64:') ? Uint8Array.from(atob(f.data.slice(4)), ch => ch.charCodeAt(0)) : f.data }); models = prev.map(p => ({ dp: p.dp.map(dec), rp: p.rp.map(dec) })); }
  const icon = S3.iconPng || await s3IconPng(), base = (O.packName || 'pack').replace(/[\\/:*?"<>|]+/g, '').trim();
  const howTo = `Made in Nautic Studio for Minecraft Java Edition 1.21.5 or newer.\nPut "${base} Java data pack.zip" in your world's datapacks folder and "${base} Java resource pack.zip" in resourcepacks, then turn the resource pack on.\nIn the game (cheats on): /function ${J.ns}:give_${J.idn} gives a spawn egg, /function ${J.ns}:summon_${J.idn} makes one where you stand.\n`;
  const dp = mcjMerge(models.flatMap(m => m.dp)).map(f => ({ name: f.name, data: f.data })); dp.push({ name: 'pack.mcmeta', data: mcjMeta(O.packDesc || 'Made in Nautic Studio', MCJ_DP) }, { name: 'pack.png', data: icon }, { name: 'how to use.txt', data: howTo });
  const rp = models.flatMap(m => m.rp).map(f => ({ name: f.name, data: f.data })); rp.push({ name: 'pack.mcmeta', data: mcjMeta((O.packDesc || 'Made in Nautic Studio') + ' (looks)', MCJ_RP) }, { name: 'pack.png', data: icon });
  downloadBlob(zipMake(dp), base + ' Java data pack.zip'); await sleep(400); downloadBlob(zipMake(rp), base + ' Java resource pack.zip');
  return J;
}
// the export button: Bedrock, Java or both
s3McExport = (orig => async function (O, packFile) {
  const ed = O.edition || 'bedrock'; if (ed === 'bedrock') return orig.apply(this, arguments);
  if (ed === 'both') await orig.apply(this, arguments);
  else { try { await dbPut('kv', 'mcopts', JSON.stringify(O)); } catch (e) { } }
  const rules = await nxCheck(O.rules); if (rules.errs.length) { if (ed === 'java') toast(rules.errs[0]); return; }
  S3.iconPng = S3.iconPng || await s3IconPng();
  const J = await mcJavaExport(O, rules); if (!J) return; S3.javaNotes = J.notes;
  if (J.notes.length) modal('Java Edition notes', h('div', { class: 'nxmsg' }, ...J.notes.map(t => h('div', { class: 'warn' }, t))), [{ l: 'OK' }], { width: 480 });
  toast(ed === 'both' ? 'Made the Bedrock add-on and the two Java packs.' : 'Made the Java data pack and resource pack. See "how to use.txt" inside the data pack.', 6000);
})(s3McExport);
