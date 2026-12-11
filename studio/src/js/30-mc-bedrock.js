/* ================= Bedrock: the script that runs the NauticX rules inside Minecraft ================= */
function mcScript(id, prog, O) {
  // things that only happen when the mob dies go to the death list
  const P = JSON.parse(JSON.stringify(prog)), walk = list => list.filter(st => { if (st.o && st.ondeath) { P.death.push(st); return false; } if (st.body) st.body = walk(st.body); if (st.els) st.els = walk(st.els); return true; });
  for (const k of ['spawn', 'touch', 'click', 'timer', 'near', 'far']) P[k] = walk(P[k]);
  return `// Made in Nautic Studio. These rules are NauticX commands, run by this script.
import { world, system, MolangVariableMap } from "@minecraft/server";
const ID = ${JSON.stringify(id)}, NAME = ${JSON.stringify(O.name)}, P = ${JSON.stringify(P)};
const REACH = ${+O.reach || 1.6}, GRIEF = ${!!O.grief}, HPS = ${+O.hpScale || 5}, SIZES = ${JSON.stringify([.35, .6, 1, 1.6, 2.5])};
const V = {}, ONCE = new Set(), MOV = new Map(), TINT = new Map();
const sleep = t => new Promise(r => system.runTimeout(r, Math.max(1, Math.round(t))));
const ok = e => { try { return !!e && (typeof e.isValid === "function" ? e.isValid() : e.isValid !== false); } catch (x) { return false; } };
const dims = () => ["overworld", "nether", "the_end"].map(d => world.getDimension(d));
const mobs = () => dims().flatMap(d => { try { return d.getEntities({ type: ID }); } catch (e) { return []; } });
const hex = h => ({ red: parseInt(h.slice(0, 2), 16) / 255, green: parseInt(h.slice(2, 4), 16) / 255, blue: parseInt(h.slice(4, 6), 16) / 255 });
const run1 = (e, c) => { if (!c) return; try { (e.runCommand || e.runCommandAsync).call(e, c); } catch (x) { try { e.runCommandAsync(c); } catch (y) { } } };
function txt(s, ctx) { return String(s || "").replace(/\\{(\\w+)\\}/g, (m, k) => { const v = val(k, ctx); return v == null ? "" : String(v); }); }
function score(p, k) { try { const o = world.scoreboard.getObjective(k); return o ? o.getScore(p) || 0 : 0; } catch (e) { return 0; } }
function val(s, ctx) {
  s = String(s == null ? "" : s).trim(); if (s === "") return ""; const n = Number(s); if (s !== "" && isFinite(n)) return n;
  const k = s.toLowerCase(); if (k in V) return V[k];
  const p = ctx && ctx.p; if (p) { if (k === "health" || k === "hp") { const h = p.getComponent("minecraft:health"); return h ? Math.round(h.currentValue * HPS) : 0; } if (k === "x" || k === "y" || k === "z") return Math.round(p.location[k]); if (["coins", "gems", "score", "points", "lives", "kills"].includes(k)) return score(p, k); }
  if (k === "time") return Math.round(system.currentTick / 20); if (k === "random") return Math.random() * 100; if (k === "players") return world.getPlayers().length;
  if (/^[\\d\\s+\\-*/().%]+$/.test(s)) { try { return Function("return (" + s + ")")(); } catch (e) { } }
  return txt(s, ctx);
}
function cond(c, ctx) {
  c = String(c || "").trim(); if (!c) return true; const l = c.toLowerCase();
  if (/\\s+or\\s+/.test(l)) return l.split(/\\s+or\\s+/).some(x => cond(x, ctx)); if (/\\s+and\\s+/.test(l)) return l.split(/\\s+and\\s+/).every(x => cond(x, ctx)); if (l.startsWith("not ")) return !cond(c.slice(4), ctx);
  if (l === "true" || l === "always" || l.includes("touch") || l.includes("click")) return true; if (l === "false" || l === "never") return false;
  if (l === "night" || l === "day") { const t = world.getTimeOfDay(); const night = t > 13000 && t < 23000; return l === "night" ? night : !night; }
  const m = c.match(/^(.+?)\\s*(>=|<=|!=|==|=|>|<)\\s*(.+)$/);
  if (!m) { const v = val(c, ctx); return !!v && v !== "0"; }
  const a = val(m[1], ctx), b = val(m[3], ctx), na = Number(a), nb = Number(b), num = isFinite(na) && isFinite(nb) && String(a) !== "" && String(b) !== "";
  switch (m[2]) { case ">": return num && na > nb; case "<": return num && na < nb; case ">=": return num && na >= nb; case "<=": return num && na <= nb; case "!=": return num ? na !== nb : String(a).toLowerCase() !== String(b).toLowerCase(); default: return num ? na === nb : String(a).toLowerCase() === String(b).toLowerCase(); }
}
function who(op, ctx) {
  if (op.self) return ok(ctx.mob) ? [ctx.mob] : []; const t = op.all ? "all" : op.t;
  if (t === "self") return ok(ctx.mob) ? [ctx.mob] : []; if (t === "who") return ctx.p && ok(ctx.p) ? [ctx.p] : world.getPlayers();
  if (t === "near" && ok(ctx.mob)) { const n = nearest(ctx.mob); return n ? [n] : []; } return world.getPlayers();
}
function nearest(m) { let best = null, bd = 1e9; for (const p of world.getPlayers()) { if (p.dimension.id !== m.dimension.id) continue; const d = Math.hypot(p.location.x - m.location.x, p.location.y - m.location.y, p.location.z - m.location.z); if (d < bd) { bd = d; best = p; } } return best; }
function at(ctx) { if (ok(ctx.mob)) return { d: ctx.mob.dimension, l: ctx.mob.location }; if (ctx.where) return ctx.where; if (ctx.p && ok(ctx.p)) return { d: ctx.p.dimension, l: ctx.p.location }; return null; }
function particles(ctx, part, color, n) {
  const w = at(ctx); if (!w || !part) return; const { d, l } = w;
  for (let i = 0; i < Math.min(n || 12, 40); i++) { const p = { x: l.x + (Math.random() - .5) * 1.4, y: l.y + .3 + Math.random() * 1.6, z: l.z + (Math.random() - .5) * 1.4 }; try { d.spawnParticle(part[0], p); } catch (e) { } if (color) try { const mv = new MolangVariableMap(); mv.setColorRGB("variable.color", hex(color)); d.spawnParticle("minecraft:mobspell_emitter", p, mv); } catch (e) { } }
}
function tint(m, c, mode) {
  if (!ok(m)) return; const set = (r, g, b, a) => { try { m.setProperty("studio:r", r); m.setProperty("studio:g", g); m.setProperty("studio:b", b); m.setProperty("studio:a", a); } catch (e) { } };
  if (mode === "off") { TINT.delete(m.id); set(0, 0, 0, 0); return; }
  if (mode === "random") c = Math.floor(Math.random() * 16777215).toString(16).padStart(6, "0");
  const col = c ? hex(c) : { red: 1, green: 1, blue: 1 };
  if (mode === "set" || mode === "random") { TINT.delete(m.id); set(col.red, col.green, col.blue, .75); return; }
  TINT.set(m.id, { m, col, mode, t: 0 });
}
function note(ctx, op) {
  const w = at(ctx); if (!w) return; const play = (k, delay) => system.runTimeout(() => { let s = k; while (s < 54) s += 12; while (s > 78) s -= 12; const pitch = Math.pow(2, (s - 66) / 12); try { w.d.playSound(op.i[0], w.l, { pitch, volume: 1 }); } catch (e) { } }, delay);
  op.k.forEach((k, i) => play(k, op.arp ? i * 5 + 1 : 1));
}
function varop(op, ctx) {
  const k = op.v, x = op.x, cur = V[k], num = s => Number(val(s, ctx)) || 0, f = op.f;
  if (f === "set") V[k] = val(x, ctx); else if (f === "add") V[k] = (Number(cur) || 0) + num(x); else if (f === "sub") V[k] = (Number(cur) || 0) - num(x); else if (f === "mul") V[k] = (Number(cur) || 0) * num(x); else if (f === "div") V[k] = num(x) ? (Number(cur) || 0) / num(x) : 0;
  else if (f === "mod") V[k] = (Number(cur) || 0) % (num(x) || 1); else if (f === "pow") V[k] = Math.pow(Number(cur) || 0, num(x)); else if (f === "min") V[k] = Math.min(Number(cur) || 0, num(x)); else if (f === "max") V[k] = Math.max(Number(cur) || 0, num(x));
  else if (["round", "floor", "ceil", "abs", "sqrt"].includes(f)) V[k] = Math[f](Number(cur) || 0); else if (f === "negate") V[k] = -(Number(cur) || 0); else if (f === "inc") V[k] = (Number(cur) || 0) + 1; else if (f === "dec") V[k] = (Number(cur) || 0) - 1; else if (f === "toggle") V[k] = !cur;
  else if (f === "random") V[k] = Math.floor(Math.random() * (num(x) || 100)) + 1; else if (f === "clamp") { const [lo, hi] = String(x).split(":").map(s => num(s)); V[k] = Math.min(hi, Math.max(lo, Number(cur) || 0)); } else if (f === "concat") V[k] = String(cur == null ? "" : cur) + txt(x, ctx);
  else if (f === "reset") { for (const q in V) delete V[q]; } else if (f === "timer") V.timer = system.currentTick; else if (f === "timerstop") V.timer = Math.round((system.currentTick - (V.timer || 0)) / 2) / 10;
  else if (f === "save") { try { world.setDynamicProperty("studio:" + k, JSON.stringify(V)); } catch (e) { } }
  else if (f.startsWith("math:")) { const fn = f.slice(5), [a, b] = String(x).split(":").map(s => s.trim()), va = num(a); V.x = typeof Math[fn] === "function" ? Math[fn](va, b != null ? num(b) : undefined) : fn === "circle_area" ? Math.PI * va * va : fn === "roll_dice" ? 1 + Math.floor(Math.random() * (va || 6)) : fn === "is_negative" ? va < 0 : fn === "round_to" ? Math.round(va / (num(b) || 1)) * (num(b) || 1) : va; V.result = V.x; }
  else if (f.startsWith("text:")) { const fn = f.slice(5), s = txt(x, ctx), r = { upper: s.toUpperCase(), lower: s.toLowerCase(), trim: s.trim(), trim_end: s.trimEnd(), trim_start: s.trimStart(), reverse: [...s].reverse().join(""), swap_case: [...s].map(c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()).join(""), word_count: s.split(/\\s+/).filter(Boolean).length, count_text: s.length, is_empty: !s, only_numbers: s.replace(/\\D/g, ""), double_letters: [...s].map(c => c + c).join(""), shuffle_words: s.split(/\\s+/).sort(() => Math.random() - .5).join(" ") }; V.text = fn in r ? r[fn] : s; V.result = V.text; }
  else if (f.startsWith("list:")) { const fn = f.slice(5), L = Array.isArray(V.list) ? V.list : (V.list = []), a = txt(x, ctx); if (fn === "list_new" || fn === "list_clear") V.list = []; else if (fn === "list_add" || fn === "list_push") L.push(a); else if (fn === "list_sort") L.sort(); else if (fn === "list_sort_desc") L.sort().reverse(); else if (fn === "list_reverse") L.reverse(); else if (fn === "list_shuffle") L.sort(() => Math.random() - .5); else if (fn === "list_remove_at") L.splice(Number(a) - 1, 1); V.result = fn === "list_sum" ? L.reduce((s, v) => s + (Number(v) || 0), 0) : fn === "list_max" ? Math.max(...L.map(Number)) : fn === "list_min" ? Math.min(...L.map(Number)) : fn === "list_length" ? L.length : fn === "list_last" ? L[L.length - 1] : fn === "list_first" ? L[0] : fn === "list_has" ? L.includes(a) : V.result; }
  else if (f.startsWith("info:")) { const fn = f.slice(5), p = ctx.p; V[k] = fn.includes("hour") ? Math.floor(((world.getTimeOfDay() / 1000) + 6) % 24) : fn.includes("time") ? world.getTimeOfDay() : fn.includes("player") ? world.getPlayers().length : p && fn.includes("coins") ? score(p, "coins") : 0; }
}
async function act(op, ctx) {
  if (op.after) { const o2 = Object.assign({}, op, { after: 0 }); system.runTimeout(() => act(o2, ctx), Math.round(op.after * 20)); return; }
  const T = who(op, ctx), m = ctx.mob, w = at(ctx);
  switch (op.o) {
    case "eff": for (const t of T) try { t.addEffect(op.e, Math.min(20000000, Math.round(op.s * 20)), { amplifier: Math.min(255, op.a || 0), showParticles: false }); } catch (e) { } break;
    case "clear": for (const t of T) try { if (op.e) t.removeEffect(op.e); else for (const e of t.getEffects()) t.removeEffect(e.typeId); } catch (e) { } break;
    case "kill": for (const t of T) try { t.kill(); } catch (e) { } break;
    case "dmg": for (const t of T) try { t.applyDamage(op.n / HPS); } catch (e) { } break;
    case "heal": for (const t of T) try { const h = t.getComponent("minecraft:health"); h.setCurrentValue(Math.min(h.effectiveMax, h.currentValue + op.n / HPS)); } catch (e) { } break;
    case "hp": for (const t of T) try { const h = t.getComponent("minecraft:health"); h.setCurrentValue(Math.max(1, Math.min(h.effectiveMax, op.n / HPS))); } catch (e) { } break;
    case "msg": { const s = txt(op.s, ctx); if (op.k === "chat") { world.sendMessage("<" + (ok(m) && m.nameTag || NAME) + "> " + s); break; } for (const t of T) try { if (!t.onScreenDisplay) continue; if (op.k === "title") t.onScreenDisplay.setTitle(s); else t.onScreenDisplay.setActionBar(s); } catch (e) { } break; }
    case "countdown": for (let i = Math.min(10, op.n); i >= 1; i--) { for (const t of T) try { t.onScreenDisplay.setTitle(String(i)); } catch (e) { } await sleep(20); } for (const t of T) try { t.onScreenDisplay.setTitle("Go!"); } catch (e) { } break;
    case "snd": if (w) try { w.d.playSound(op.s[0], w.l); } catch (e) { } break;
    case "note": note(ctx, op); break;
    case "part": particles(ctx, op.p, op.c, op.n); break;
    case "tint": tint(m, op.c, op.m); break;
    case "name": if (ok(m)) m.nameTag = txt(op.s, ctx); break;
    case "knock": for (const t of T) try { let [x, y, z] = op.v; if (op.away && ok(m)) { const dx = t.location.x - m.location.x, dz = t.location.z - m.location.z, l = Math.hypot(dx, dz) || 1; x = dx / l * z; z = dz / l * z; } const l = Math.hypot(x, z); t.applyKnockback(l ? x / l : 0, l ? z / l : 0, l / 40, y / 80); } catch (e) { } break;
    case "speed": for (const t of T) try { if (op.n >= 16) t.addEffect("speed", 20000000, { amplifier: Math.min(10, Math.round((op.n - 16) / 8)), showParticles: false }); else t.addEffect("slowness", 20000000, { amplifier: Math.min(6, Math.round((16 - op.n) / 3)), showParticles: false }); } catch (e) { } break;
    case "jumpp": for (const t of T) try { t.addEffect("jump_boost", 20000000, { amplifier: Math.max(0, Math.min(10, Math.round((op.n - 50) / 15))), showParticles: false }); } catch (e) { } break;
    case "tp": for (const t of T) try { t.teleport({ x: op.v[0], y: op.v[1], z: op.v[2] }); } catch (e) { } break;
    case "tpmob": if (ok(m)) for (const t of T) try { t.teleport(m.location, { dimension: m.dimension }); } catch (e) { } break;
    case "tphome": for (const t of T) try { const sp = t.getSpawnPoint && t.getSpawnPoint(); if (sp) t.teleport({ x: sp.x + .5, y: sp.y, z: sp.z + .5 }, { dimension: sp.dimension }); else { const d = world.getDefaultSpawnLocation(), top = world.getDimension("overworld").getTopmostBlock({ x: d.x, z: d.z }); t.teleport({ x: d.x + .5, y: top ? top.location.y + 1 : 80, z: d.z + .5 }, { dimension: world.getDimension("overworld") }); } } catch (e) { } break;
    case "time": try { world.setTimeOfDay(op.v); } catch (e) { } break;
    case "weather": try { world.getDimension("overworld").setWeather(op.w === "rain" ? "Rain" : op.w === "thunder" ? "Thunder" : "Clear"); } catch (e) { } break;
    case "cmd": if (op.at === "self" && ok(m)) run1(m, op.b); else for (const t of T) run1(t, op.b); if (op.part) particles(ctx, op.part, null, 20); break;
    case "score": for (const t of T) try { const sb = world.scoreboard, ob = sb.getObjective(op.k) || sb.addObjective(op.k, op.k[0].toUpperCase() + op.k.slice(1)); if (op.set) ob.setScore(t, op.n); else ob.addScore(t, op.n); } catch (e) { } break;
    case "give": for (const t of T) { const it = String(op.it).toLowerCase().trim().replace(/\\s+/g, "_"); run1(t, "give @s " + (it.includes(":") ? it : "minecraft:" + it)); } break;
    case "win": for (const t of T) try { t.onScreenDisplay.setTitle("You win!"); t.playSound("random.levelup"); } catch (e) { } break;
    case "lose": for (const t of T) try { t.onScreenDisplay.setTitle("You lose"); t.playSound("mob.villager.no"); } catch (e) { } break;
    case "explode": if (w) try { w.d.createExplosion(w.l, op.r || 3, { breaksBlocks: GRIEF, causesFire: false }); } catch (e) { } break;
    case "destroy": if (op.part) particles(ctx, op.part, null, 20); if (ok(m)) try { m.remove(); } catch (e) { } break;
    case "clone": if (ok(m)) try { m.dimension.spawnEntity(ID, { x: m.location.x + 1, y: m.location.y, z: m.location.z }); } catch (e) { } break;
    case "summon": if (w) try { const e = w.d.spawnEntity(op.b, { x: w.l.x, y: w.l.y + (op.aim ? 1.4 : 0), z: w.l.z }); if (op.aim && ok(m)) { const n = nearest(m); if (n) { const dx = n.location.x - w.l.x, dy = n.location.y + 1 - w.l.y - 1.4, dz = n.location.z - w.l.z, l = Math.hypot(dx, dy, dz) || 1; e.applyImpulse({ x: dx / l * 1.6, y: dy / l * 1.6 + .1, z: dz / l * 1.6 }); } } } catch (e) { } break;
    case "size": if (ok(m)) try { m.triggerEvent("studio:size_" + op.z); } catch (e) { } break;
    case "var": varop(op, ctx); break;
    case "spin": case "turn": case "move": case "moveto": case "bob": case "shake": case "orbit": case "chase": case "face": case "stopmove": case "home": case "leap": case "blink": case "behind": motion(op, ctx); break;
  }
}
function motion(op, ctx) {
  const m = ctx.mob; if (!ok(m)) return; const s = MOV.get(m.id) || { m, base: Object.assign({}, m.location), t: 0 }; MOV.set(m.id, s); s.m = m;
  const l = m.location, rot = m.getRotation(), yaw = rot.y * Math.PI / 180;
  switch (op.o) {
    case "spin": s.spin = op.r; break;
    case "turn": try { m.setRotation({ x: rot.x, y: rot.y + op.r }); } catch (e) { } break;
    case "move": try { let [x, y, z] = op.v; if (op.local) { const fx = -Math.sin(yaw), fz = Math.cos(yaw); [x, z] = [fx * z, fz * z]; } m.teleport({ x: l.x + x, y: l.y + y, z: l.z + z }); s.base = Object.assign({}, m.location); } catch (e) { } break;
    case "moveto": try { m.teleport({ x: op.v[0], y: op.v[1], z: op.v[2] }); s.base = Object.assign({}, m.location); } catch (e) { } break;
    case "bob": s.bob = op.a || .2; s.base = Object.assign({}, l); break;
    case "shake": s.shake = 20; s.base = Object.assign({}, l); break;
    case "orbit": s.orbit = 1; s.base = Object.assign({}, l); break;
    case "chase": s.chase = op.d; break;
    case "face": { const n = nearest(m); if (n) try { m.teleport(l, { facingLocation: n.location }); } catch (e) { } break; }
    case "stopmove": s.spin = 0; s.bob = 0; s.orbit = 0; s.chase = 0; break;
    case "home": try { const h = JSON.parse(m.getDynamicProperty("studio:home") || "null"); if (h) m.teleport(h); } catch (e) { } break;
    case "leap": try { const n = nearest(m); let dx = -Math.sin(yaw), dz = Math.cos(yaw); if (n && !op.up) { dx = n.location.x - l.x; dz = n.location.z - l.z; const k = Math.hypot(dx, dz) || 1; dx /= k; dz /= k; } m.applyImpulse({ x: op.up ? 0 : dx * .7, y: .55, z: op.up ? 0 : dz * .7 }); } catch (e) { } break;
    case "blink": try { m.teleport({ x: l.x + (Math.random() - .5) * 8, y: l.y, z: l.z + (Math.random() - .5) * 8 }); } catch (e) { } break;
    case "behind": { const n = nearest(m); if (n) try { const r = n.getRotation().y * Math.PI / 180; m.teleport({ x: n.location.x + Math.sin(r) * 2, y: n.location.y, z: n.location.z - Math.cos(r) * 2 }, { facingLocation: n.location }); } catch (e) { } break; }
  }
}
// every tick: spinning, bobbing, chasing and colour effects
system.runInterval(() => {
  for (const [id, s] of MOV) {
    const m = s.m; if (!ok(m)) { MOV.delete(id); continue; } s.t++;
    try {
      if (s.spin) { const r = m.getRotation(); m.setRotation({ x: r.x, y: r.y + s.spin / 20 }); }
      if (s.bob) { const l = m.location; m.teleport({ x: l.x, y: s.base.y + Math.sin(s.t / 10) * s.bob, z: l.z }, { keepVelocity: false }); }
      if (s.shake > 0) { s.shake--; m.teleport({ x: s.base.x + (Math.random() - .5) * .2, y: s.base.y, z: s.base.z + (Math.random() - .5) * .2 }); }
      if (s.orbit) { const a = s.t / 40; m.teleport({ x: s.base.x + Math.cos(a) * 3, y: m.location.y, z: s.base.z + Math.sin(a) * 3 }); }
      if (s.chase && s.t % 2 === 0) { const n = nearest(m); if (n) { const l = m.location, dx = n.location.x - l.x, dz = n.location.z - l.z, d = Math.hypot(dx, dz); if (d > 1.6 && d < 40) m.applyImpulse({ x: dx / d * .08 * s.chase, y: 0, z: dz / d * .08 * s.chase }); } }
    } catch (e) { }
  }
  for (const [id, s] of TINT) {
    const m = s.m; if (!ok(m)) { TINT.delete(id); continue; } s.t++;
    let a = .75, c = s.col;
    if (s.mode === "flash") { a = Math.max(0, .9 - s.t / 12); if (s.t > 12) TINT.delete(id); }
    else if (s.mode === "pulse") a = .4 + .35 * Math.sin(s.t / 6);
    else if (s.mode === "fade") a = Math.min(.75, s.t / 30);
    else if (s.mode === "glow") { a = .6; if (s.t % 8 === 0) try { m.dimension.spawnParticle("minecraft:endrod", { x: m.location.x + (Math.random() - .5), y: m.location.y + Math.random() * 1.5, z: m.location.z + (Math.random() - .5) }); } catch (e) { } }
    else if (s.mode === "rainbow") { const h = (s.t * 4) % 360 / 60, x = 1 - Math.abs(h % 2 - 1), q = [[1, x, 0], [x, 1, 0], [0, 1, x], [0, x, 1], [x, 0, 1], [1, 0, x]][Math.floor(h) % 6]; c = { red: q[0], green: q[1], blue: q[2] }; }
    try { m.setProperty("studio:r", c.red); m.setProperty("studio:g", c.green); m.setProperty("studio:b", c.blue); m.setProperty("studio:a", a); } catch (e) { }
  }
}, 1);
async function runList(list, ctx) {
  for (const st of list) {
    if (ctx.stop || ctx.brk) return;
    if (st.wait) { await sleep(st.wait); continue; }
    if (st.waitc != null) { let k = 0; while (!!cond(st.waitc, ctx) === !!st.neg && k++ < 6000) await sleep(5); continue; }
    if (st.stop) { ctx[st.stop] = true; return; }
    if (st.blk === "repeat") { for (let i = 0; i < Math.min(st.n, 10000) && !ctx.stop; i++) { await runList(st.body, ctx); if (ctx.brk) { ctx.brk = false; break; } await sleep(1); } continue; }
    if (st.blk === "forever") { while (!ctx.stop && (!ctx.mob || ok(ctx.mob))) { await runList(st.body, ctx); if (ctx.brk) { ctx.brk = false; break; } await sleep(2); } continue; }
    if (st.blk === "while") { let k = 0; while (!ctx.stop && cond(st.c, ctx) !== !!st.neg && k++ < 100000) { await runList(st.body, ctx); if (ctx.brk) { ctx.brk = false; break; } await sleep(1); } continue; }
    if (st.blk === "if") { if (cond(st.c, ctx) !== !!st.neg) await runList(st.body, ctx); else if (st.els) await runList(st.els, ctx); continue; }
    if (st.blk === "once") { const key = st.key + (st.ever ? "" : ctx.mob ? ctx.mob.id : ""); if (ONCE.has(key)) continue; ONCE.add(key); if (st.ever) try { if (world.getDynamicProperty("studio:" + key)) continue; world.setDynamicProperty("studio:" + key, true); } catch (e) { } await runList(st.body, ctx); continue; }
    if (st.o) await act(st, ctx);
  }
}
const go = (list, ctx) => { if (list && list.length) runList(list, ctx).catch(() => { }); };
world.afterEvents.entitySpawn.subscribe(e => { const m = e.entity; if (!ok(m) || m.typeId !== ID) return; try { m.setDynamicProperty("studio:home", JSON.stringify(m.location)); } catch (x) { } go(P.spawn, { mob: m }); });
if (P.click.length) {
  const ev = world.afterEvents.playerInteractWithEntity; if (ev) ev.subscribe(e => { if (e.target.typeId === ID) go(P.click, { mob: e.target, p: e.player }); });
  world.afterEvents.entityHitEntity.subscribe(e => { if (e.hitEntity.typeId === ID && e.damagingEntity.typeId === "minecraft:player") go(P.click, { mob: e.hitEntity, p: e.damagingEntity }); });
}
if (P.death.length) world.afterEvents.entityDie.subscribe(e => { const m = e.deadEntity; if (m.typeId !== ID) return; let where = null; try { where = { d: m.dimension, l: m.location }; } catch (x) { } const k = e.damageSource && e.damageSource.damagingEntity; go(P.death, { where, p: k && k.typeId === "minecraft:player" ? k : null }); });
if (P.touch.length || P.near.length || P.far.length) {
  const last = new Map(), inside = new Set();
  system.runInterval(() => {
    const ms = mobs(); if (!ms.length) return;
    for (const p of world.getPlayers()) for (const m of ms) {
      if (m.dimension.id !== p.dimension.id) continue; const d = Math.hypot(p.location.x - m.location.x, p.location.y - m.location.y, p.location.z - m.location.z), k = m.id + "|" + p.id;
      if (P.touch.length && d <= REACH && (last.get(k) || 0) <= system.currentTick) { last.set(k, system.currentTick + 20); go(P.touch, { mob: m, p }); }
      for (const b of P.near) { const kk = k + "|n" + b.d, isIn = d <= b.d; if (isIn && !inside.has(kk)) { inside.add(kk); go(b.body, { mob: m, p }); } else if (!isIn) inside.delete(kk); }
      for (const b of P.far) { const kk = k + "|f" + b.d, isFar = d > b.d; if (isFar && !inside.has(kk)) { inside.add(kk); go(b.body, { mob: m, p }); } else if (!isFar) inside.delete(kk); }
    }
  }, 4);
}
for (const b of P.timer) system.runInterval(() => { for (const m of mobs()) go(b.body, { mob: m, p: nearest(m) }); }, Math.max(1, Math.round((b.every || 5) * 20)));
`;
}
// colour and size switches the rules use (entity properties, size groups and the render controller)
function mcTintParts(ns, idn, O) {
  const props = {}; for (const c of ['r', 'g', 'b', 'a']) props['studio:' + c] = { type: 'float', range: [0, 1], default: 0, client_sync: true };
  const groups = {}, events = {}; [.35, .6, 1, 1.6, 2.5].forEach((s, i) => { groups['studio:size_' + i] = { 'minecraft:scale': { value: +(s * (O.scale || 1)).toFixed(3) } }; events['studio:size_' + i] = { add: { component_groups: ['studio:size_' + i] }, remove: { component_groups: [0, 1, 2, 3, 4].filter(j => j !== i).map(j => 'studio:size_' + j) } }; });
  const rcId = 'controller.render.' + ns + '_' + idn;
  const rc = { format_version: '1.8.0', render_controllers: { [rcId]: { geometry: 'Geometry.default', materials: [{ '*': 'Material.default' }], textures: ['Texture.default'], overlay_color: { r: "q.property('studio:r')", g: "q.property('studio:g')", b: "q.property('studio:b')", a: "q.property('studio:a')" } } } };
  return { props, groups, events, rcId, rc };
}
