/* ================= NauticX commands for Minecraft: every command gets a Minecraft version ================= */
/* Each command becomes one small step (an "op"). "same" = it does what it does in NauticX. "near" = Minecraft can't do
   exactly that, so it does the closest thing it can. "none" = there is nothing like it in Minecraft (it is skipped). */
let NX_CMDS = null, NX_COL = {};
async function nxCmds() {
  if (NX_CMDS) return NX_CMDS;
  const d = await (await fetch('lib/nx-cmds.json')).json(); NX_CMDS = new Map(); NX_COL = d.$colors || {};
  for (const cat in d) if (cat[0] !== '$') for (const n of d[cat]) NX_CMDS.set(n, cat);
  return NX_CMDS;
}
const hexRgb = h => [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
// particles: Bedrock id, Java id
const NX_PART = {
  light: ['minecraft:endrod', 'end_rod'], sparkles: ['minecraft:villager_happy', 'happy_villager'], glitter: ['minecraft:totem_particle', 'totem_of_undying'], stars: ['minecraft:critical_hit_emitter', 'crit'],
  bubbles: ['minecraft:bubble_column_up_particle', 'bubble_pop'], fire: ['minecraft:basic_flame_particle', 'flame'], smoke: ['minecraft:basic_smoke_particle', 'large_smoke'], shockwave: ['minecraft:sonic_explosion', 'sonic_boom'],
  beam: ['minecraft:endrod', 'end_rod'], hearts: ['minecraft:heart_particle', 'heart'], snow: ['minecraft:snowflake_particle', 'snowflake'], leaves: ['minecraft:cherry_leaves_particle', 'cherry_leaves'],
  music_notes: ['minecraft:note_particle', 'note'], money: ['minecraft:villager_happy', 'happy_villager'], rain: ['minecraft:rain_splash_particle', 'splash'], zzz: ['minecraft:villager_happy', 'happy_villager'],
  lightning: ['minecraft:electric_spark_particle', 'electric_spark'], confetti: ['minecraft:totem_particle', 'totem_of_undying'], fireworks: ['minecraft:totem_particle', 'firework'], embers: ['minecraft:lava_particle', 'lava'],
  flame: ['minecraft:basic_flame_particle', 'flame'], drip: ['minecraft:water_drip_particle', 'dripping_water'], dust: ['minecraft:falling_dust_sand_particle', 'white_ash'], magic: ['minecraft:mobspell_emitter', 'witch'],
  poison: ['minecraft:mobspell_emitter', 'entity_effect'], splash: ['minecraft:water_splash_particle', 'splash'], lava: ['minecraft:lava_particle', 'lava'], electric: ['minecraft:electric_spark_particle', 'electric_spark'],
  ice: ['minecraft:snowflake_particle', 'snowflake'], poof: ['minecraft:basic_smoke_particle', 'poof'], ink: ['minecraft:basic_smoke_particle', 'squid_ink'], feathers: ['minecraft:villager_happy', 'cloud'],
  glass: ['minecraft:critical_hit_emitter', 'crit'], rocks: ['minecraft:falling_dust_sand_particle', 'white_ash'], petals: ['minecraft:cherry_leaves_particle', 'cherry_leaves'], coins: ['minecraft:villager_happy', 'happy_villager'],
  gold: ['minecraft:totem_particle', 'wax_on'], steam: ['minecraft:basic_smoke_particle', 'cloud'], explosion: ['minecraft:huge_explosion_emitter', 'explosion_emitter']
};
const NX_PART_WORD = [['music_notes', 'music_notes'], ['spark', 'sparkles'], ['star', 'stars'], ['heart', 'hearts'], ['snow', 'snow'], ['leaf', 'leaves'], ['leaves', 'leaves'], ['bubble', 'bubbles'], ['fire', 'fire'], ['flame', 'flame'], ['ember', 'embers'], ['smoke', 'smoke'], ['steam', 'steam'], ['fog', 'smoke'], ['gas', 'poison'], ['dust', 'dust'], ['sand', 'dust'], ['confetti', 'confetti'], ['firework', 'fireworks'], ['lightning', 'lightning'], ['electric', 'electric'], ['crackle', 'electric'], ['glitter', 'glitter'], ['magic', 'magic'], ['holy', 'light'], ['light', 'light'], ['beam', 'beam'], ['shock', 'shockwave'], ['earthquake', 'shockwave'], ['drip', 'drip'], ['water', 'splash'], ['fountain', 'splash'], ['splash', 'splash'], ['lava', 'lava'], ['ice', 'ice'], ['poof', 'poof'], ['ink', 'ink'], ['feather', 'feathers'], ['glass', 'glass'], ['rock', 'rocks'], ['petal', 'petals'], ['coin', 'coins'], ['gold', 'gold'], ['money', 'money'], ['rain', 'rain'], ['zzz', 'zzz'], ['heat', 'smoke'], ['trail', 'sparkles'], ['highlight', 'light']];
// sounds: Bedrock id, Java id
const NX_SND = {
  boing: ['mob.slime.big', 'entity.slime.jump'], coin: ['random.orb', 'entity.experience_orb.pickup'], jump: ['mob.slime.small', 'entity.slime.jump_small'], win: ['random.levelup', 'entity.player.levelup'], lose: ['mob.villager.no', 'entity.villager.no'],
  oof: ['game.player.hurt', 'entity.player.hurt'], explosion: ['random.explode', 'entity.generic.explode'], click: ['random.click', 'ui.button.click'], ding: ['note.bell', 'block.note_block.bell'], buzz: ['note.didgeridoo', 'block.note_block.didgeridoo'],
  laser: ['mob.guardian.attack', 'entity.guardian.attack'], whoosh: ['mob.phantom.swoop', 'entity.phantom.swoop'], pop: ['random.pop', 'entity.item.pickup'], bell: ['block.bell.hit', 'block.bell.use'], drum: ['note.bd', 'block.note_block.basedrum'],
  horn: ['raid.horn', 'event.raid.horn'], siren: ['raid.horn', 'event.raid.horn'], alarm: ['raid.horn', 'event.raid.horn'], beep: ['note.bit', 'block.note_block.bit'], chime: ['note.chime', 'block.note_block.chime'], magic: ['mob.evocation_illager.cast_spell', 'entity.evoker.cast_spell'],
  powerup: ['beacon.activate', 'block.beacon.activate'], powerdown: ['beacon.deactivate', 'block.beacon.deactivate'], splash: ['random.splash', 'entity.generic.splash'], thunder: ['ambient.weather.thunder', 'entity.lightning_bolt.thunder'],
  wind: ['mob.breeze.wind_burst', 'entity.breeze.wind_burst'], music: ['note.harp', 'block.note_block.harp'], applause: ['firework.blast', 'entity.firework_rocket.blast'], laugh: ['mob.witch.celebrate', 'entity.witch.celebrate'], meow: ['mob.cat.meow', 'entity.cat.ambient'],
  woof: ['mob.wolf.bark', 'entity.wolf.ambient'], quack: ['mob.chicken.say', 'entity.chicken.ambient'], honk: ['mob.goat.ambient', 'entity.goat.ambient'], zap: ['random.fizz', 'block.fire.extinguish'], hurt: ['game.player.hurt', 'entity.player.hurt'],
  error: ['note.bass', 'block.note_block.bass'], success: ['random.levelup', 'entity.player.levelup'], tick: ['random.click', 'ui.button.click'], gong: ['block.bell.hit', 'block.bell.use'], cash: ['random.orb', 'entity.experience_orb.pickup'],
  slide: ['mob.slime.small', 'entity.slime.squish_small'], punch: ['game.player.attack.strong', 'entity.player.attack.strong'], swoosh: ['mob.phantom.swoop', 'entity.phantom.swoop'], victory: ['random.totem', 'item.totem.use'],
  gameover: ['mob.wither.death', 'entity.wither.death'], levelup: ['random.levelup', 'entity.player.levelup'], rain: ['ambient.weather.rain', 'weather.rain'], ocean: ['ambient.weather.rain', 'ambient.underwater.loop'], fire: ['fire.fire', 'block.fire.ambient'],
  cave: ['ambient.cave', 'ambient.cave'], crowd: ['mob.villager.idle', 'entity.villager.ambient'], stream: ['liquid.water', 'block.water.ambient'], heartbeat: ['mob.warden.heartbeat', 'entity.warden.heartbeat'], door: ['random.door_open', 'block.wooden_door.open'],
  glass: ['random.glass', 'block.glass.break'], typing: ['random.click', 'ui.button.click'], footsteps: ['step.stone', 'block.stone.step'], bird: ['mob.parrot.idle', 'entity.parrot.ambient'], engine: ['mob.ravager.roar', 'entity.ravager.roar'],
  shutter: ['random.click', 'ui.button.click'], balloon: ['random.pop', 'entity.item.pickup'], bubble: ['bubble.pop', 'block.bubble_column.bubble_pop'], spooky: ['ambient.cave', 'ambient.cave'], robot: ['note.bit', 'block.note_block.bit'],
  trombone: ['note.didgeridoo', 'block.note_block.didgeridoo'], fanfare: ['random.totem', 'item.totem.use'], drumroll: ['note.snare', 'block.note_block.snare'], cymbal: ['note.hat', 'block.note_block.hat'], scratch: ['note.guitar', 'block.note_block.guitar'],
  slot: ['random.orb', 'entity.experience_orb.pickup'], record: ['note.guitar', 'block.note_block.guitar'], drip: ['liquid.water', 'block.pointed_dripstone.drip_water'], dial: ['note.pling', 'block.note_block.pling'], blip: ['note.pling', 'block.note_block.pling']
};
// note block instruments: Bedrock, Java
const NX_INST = { note: ['note.harp', 'harp'], piano: ['note.harp', 'harp'], bell: ['note.bell', 'bell'], organ: ['note.flute', 'flute'], pluck: ['note.guitar', 'guitar'], bass: ['note.bass', 'bass'], flute: ['note.flute', 'flute'], marimba: ['note.xylophone', 'xylophone'], synth: ['note.bit', 'bit'] };
const NX_CHORD = { maj: [0, 4, 7], major: [0, 4, 7], min: [0, 3, 7], minor: [0, 3, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], maj7: [0, 4, 7, 11], min7: [0, 3, 7, 10], m7: [0, 3, 7, 10], dim: [0, 3, 6], aug: [0, 4, 8], sus2: [0, 2, 7], sus4: [0, 5, 7], '6': [0, 4, 7, 9], '9': [0, 4, 7, 10, 14], add9: [0, 4, 7, 14], dim7: [0, 3, 6, 9], power: [0, 7], '5': [0, 7] };
const NX_KEY = { c: 0, cs: 1, d: 2, ds: 3, e: 4, f: 5, fs: 6, g: 7, gs: 8, a: 9, as: 10, b: 11 };
const NX_MAT = { plastic: 'a3a2a5', smoothplastic: 'b0b0b0', neon: 'ffffff', glass: 'cfe6ff', metal: '9aa0a8', wood: '8a5a2b', woodplanks: 'a0703a', brick: 'a0442c', concrete: '9a9a9a', grass: '4b974b', sand: 'd7c59a', marble: 'e8e6e0', granite: '8a7a70', slate: '5b5d69', diamondplate: 'b8bcc2', cobblestone: '7a7a7a', fabric: '6e7fa8', foil: 'd8d8d8', corrodedmetal: '7a6a50', pebble: '9a948a', studs: 'a3a2a5', rock: '6f6a64', carpet: '8a3a3a', ceramictiles: 'e8e8e8', leather: '6b4428', lava: 'ff5a1f', grid: '9aa0a8' };
const NX_WORLD_SKY = { sky_day: 1000, sky_sunset: 12000, sky_night: 18000, sky_storm: 6000, sky_space: 18000, sky_desert: 6000, sky_arctic: 6000, sky_lava: 13000, sky_ocean: 6000, sky_void: 18000, morning: 1000, noon: 6000, afternoon: 9000, sunset: 12000, evening: 13000, night: 14000, midnight: 18000, sunrise: 23000 };
// effect shortcuts
const NXE = (e, s, a, q) => ({ o: 'eff', e, s: s == null ? 30 : s, a: a || 0, q: q || 'near' }), NXS = o => Object.assign(o, { q: 'same' });
function nxSecs(s, d) { const m = String(s || '').trim().match(/^(-?[\d.]+)\s*(ms|s|m|sec|secs|seconds|min)?$/i); if (!m) return d; const v = parseFloat(m[1]); return m[2] === 'ms' ? v / 1000 : /^m(in)?$/.test(m[2] || '') ? v * 60 : v; }
function nxVec(s) { const v = String(s || '').split(/[\s,]+/).map(Number).filter(isFinite); return v.length >= 3 ? v.slice(0, 3) : v.length === 1 ? [0, v[0], 0] : null; }
// the big table: one command -> one op
function nxOp(name, args) {
  const a0 = String(args[0] || '').trim(), num = d => { const v = parseFloat(a0); return isFinite(v) ? v : d; }, txt = args.join(' = ').trim(), cat = NX_CMDS.get(name);
  let m;
  // colours (the mob's colour)
  if (NX_COL[name]) return NXS({ o: 'tint', c: NX_COL[name], m: 'set' });
  if ((m = name.match(/^(glow|tint|fade_to|flash|pulse)_(.+)$/)) && NX_COL[m[2]]) return NXS({ o: 'tint', c: NX_COL[m[2]], m: { glow: 'glow', tint: 'set', fade_to: 'fade', flash: 'flash', pulse: 'pulse' }[m[1]] });
  // music
  if ((m = name.match(/^(note|piano|bell|organ|pluck|bass|flute|marimba|synth)_([a-g]s?)(\d)$/))) return NXS({ o: 'note', i: NX_INST[m[1]], k: [12 * (+m[3] + 1) + NX_KEY[m[2]]] });
  if ((m = name.match(/^chord_([a-g]s?)_(.+)$/))) { const iv = NX_CHORD[m[2]] || NX_CHORD.maj; return NXS({ o: 'note', i: NX_INST.piano, k: iv.map(x => 60 + NX_KEY[m[1]] + x) }); }
  if (name === 'play_note' || name === 'play_tone') return NXS({ o: 'note', i: NX_INST.piano, k: [60 + (NX_KEY[a0.toLowerCase()] || 0)] });
  if (name === 'play_melody' || name === 'arpeggio') return { o: 'note', i: NX_INST.piano, k: [60, 64, 67, 72], arp: 1, q: 'near' };
  if (name === 'play_rhythm' || name === 'metronome_on' || name === 'countdown_beeps') return { o: 'note', i: ['note.bd', 'basedrum'], k: [60, 60, 60, 60], arp: 1, q: 'near' };
  // sounds
  if ((m = name.match(/^sound_(.+)$/)) && NX_SND[m[1]]) return NXS({ o: 'snd', s: NX_SND[m[1]] });
  if (name === 'sound') return { o: 'snd', s: NX_SND[a0.toLowerCase().replace(/^sound_/, '')] || NX_SND.ding, q: NX_SND[a0.toLowerCase()] ? 'same' : 'near' };
  if (cat === 'Audio') { if (/^stop_|_off$/.test(name)) return NXS({ o: 'cmd', b: 'stopsound @s', j: 'stopsound @s' }); if (name === 'say_out_loud') return { o: 'msg', k: 'chat', s: txt, q: 'near' }; const w = Object.keys(NX_SND).find(k => name.includes(k)) || 'ding'; return { o: 'snd', s: NX_SND[w], q: 'near' }; }
  // particles
  if ((m = name.match(/^(light|sparkles|glitter|stars|bubbles|fire|smoke|shockwave|beam|hearts|snow|leaves|music_notes|money)(?:_(.+))?$/)) && (!m[2] || NX_COL[m[2]])) return NXS({ o: 'part', p: NX_PART[m[1]], c: m[2] ? NX_COL[m[2]] : null, n: 16 });
  if (cat === 'Effects' || cat === 'Weather' && !/^weather_|^clear|thunder|lightning_strike|cycle|rain_hurts|amount|wind/.test(name)) {
    if (/^stop_|^no_|^clear/.test(name)) return NXS({ o: 'nop' });
    if (name === 'lightning' || name === 'lightning_bolts' || name === 'lightning_strike') return NXS({ o: 'summon', b: 'minecraft:lightning_bolt', j: 'minecraft:lightning_bolt' });
    if (name === 'earthquake') return { o: 'cmd', b: 'camerashake add @a 0.6 2 positional', j: '', part: NX_PART.shockwave, q: 'near' };
    const w = NX_PART_WORD.find(([k]) => name.includes(k)); const burst = name.startsWith('burst_');
    return { o: 'part', p: NX_PART[w ? w[1] : 'sparkles'], c: name.endsWith('_color') && /^[0-9a-f]{6}$/i.test(a0.replace('#', '')) ? a0.replace('#', '') : null, n: burst ? 40 : 16, q: 'near' };
  }
  if ((m = name.match(/^fog_(.+)$/)) && NX_COL[m[1]]) return { o: 'cmd', b: 'fog @a push minecraft:fog_hell studio_fog', j: '', q: 'near' };
  // straight ones
  const T = NX_TABLE[name]; if (T) return typeof T === 'function' ? T(a0, args, num, txt) : Object.assign({}, T);
  if ((m = name.match(/^wait(_ms|_m)?$/))) return NXS({ o: 'wait' });
  // the rest: read the words in the name
  return nxGuess(name, cat, a0, num, txt);
}
const NX_TABLE = {
  kill: NXS({ o: 'kill' }), damage: (a0, A, num) => NXS({ o: 'dmg', n: num(25) }), heal: (a0, A, num) => NXS({ o: 'heal', n: num(25) }), heal_full: NXS({ o: 'heal', n: 9999 }), set_health: (a, A, num) => NXS({ o: 'hp', n: num(100) }), max_health: (a, A, num) => ({ o: 'eff', e: 'health_boost', s: 99999, a: Math.max(0, Math.round((num(100) - 100) / 20)), q: 'near' }),
  say: (a, A, n, txt) => NXS({ o: 'msg', k: 'chat', s: txt }), chat: (a, A, n, txt) => NXS({ o: 'msg', k: 'chat', s: txt }), message: (a, A, n, txt) => NXS({ o: 'msg', k: 'title', s: txt }), announce: (a, A, n, txt) => NXS({ o: 'msg', k: 'title', s: txt }), show_message: (a, A, n, txt) => NXS({ o: 'msg', k: 'title', s: txt }),
  print: (a, A, n, txt) => NXS({ o: 'msg', k: 'bar', s: txt }), set_text: (a, A, n, txt) => ({ o: 'msg', k: 'bar', s: txt, q: 'near' }), add_text: (a, A, n, txt) => ({ o: 'msg', k: 'bar', s: txt, q: 'near' }), win_message: (a, A, n, txt) => NXS({ o: 'msg', k: 'title', s: txt }), lose_message: (a, A, n, txt) => NXS({ o: 'msg', k: 'title', s: txt }),
  countdown: (a, A, num) => NXS({ o: 'countdown', n: num(3) }), countdown_to_start: (a, A, num) => NXS({ o: 'countdown', n: num(3) }), timer_start: NXS({ o: 'var', f: 'timer', v: 'timer' }), timer_stop: NXS({ o: 'var', f: 'timerstop', v: 'timer' }),
  explode: NXS({ o: 'explode', r: 3 }), explosion: NXS({ o: 'explode', r: 3 }), explode_on_hit: NXS({ o: 'explode', r: 3 }), destroy: NXS({ o: 'destroy' }), delete: NXS({ o: 'destroy' }), destroy_self: NXS({ o: 'destroy' }), remove: NXS({ o: 'destroy' }), hide_self: NXE('invisibility', 99999, 0, 'same'), show_self: NXS({ o: 'clear', e: 'invisibility', self: 1 }),
  destroy_after: (a, A, n) => NXS({ o: 'destroy', after: nxSecs(a, 5) }), delete_after: (a, A, n) => NXS({ o: 'destroy', after: nxSecs(a, 5) }), kill_after: (a) => NXS({ o: 'kill', after: nxSecs(a, 5) }),
  teleport: (a) => { const v = nxVec(a); return v ? NXS({ o: 'tp', v }) : { o: 'tpmob', q: 'near' }; }, tp: (a) => { const v = nxVec(a); return v ? NXS({ o: 'tp', v }) : { o: 'tpmob', q: 'near' }; },
  launch: (a) => NXS({ o: 'knock', v: nxVec(a) || [0, 80, 60] }), fling: (a) => NXS({ o: 'knock', v: nxVec(a) || [0, 120, 80] }), push: (a) => NXS({ o: 'knock', v: nxVec(a) || [0, 0, 40] }), knockback: (a, A, num) => NXS({ o: 'knock', v: [0, 20, num(60)], away: 1 }), bounce: NXS({ o: 'knock', v: [0, 90, 0] }), trampoline: NXS({ o: 'knock', v: [0, 140, 0] }), launch_up: NXS({ o: 'knock', v: [0, 120, 0] }), rocket_boost: NXS({ o: 'knock', v: [0, 160, 60] }),
  jump: (a, A, num) => NXS({ o: 'knock', v: [0, num(90), 0] }), speed: (a, A, num) => ({ o: 'speed', n: num(40), q: 'same' }), walk_speed: (a, A, num) => ({ o: 'speed', n: num(24), q: 'same' }), jump_power: (a, A, num) => ({ o: 'jumpp', n: num(80), q: 'same' }),
  freeze: (a) => NXS({ o: 'eff', e: 'slowness', s: nxSecs(a, 3), a: 255 }), unfreeze: NXS({ o: 'clear', e: 'slowness' }), stun: (a) => NXS({ o: 'eff', e: 'slowness', s: nxSecs(a, 2), a: 255 }), stop_moving_player: NXS({ o: 'eff', e: 'slowness', s: 2, a: 255 }),
  shield: (a) => NXS({ o: 'eff', e: 'resistance', s: nxSecs(a, 5), a: 4 }), forcefield: (a) => NXS({ o: 'eff', e: 'resistance', s: nxSecs(a, 10), a: 4 }), god: NXE('resistance', 99999, 4, 'same'), immortal: NXE('resistance', 99999, 4, 'same'), mortal: NXS({ o: 'clear', e: 'resistance' }), invincible_for: (a) => NXS({ o: 'eff', e: 'resistance', s: nxSecs(a, 5), a: 4 }),
  ghost: (a) => ({ o: 'eff', e: 'invisibility', s: nxSecs(a, 5), q: 'near' }), invisible_player: NXE('invisibility', 99999, 0, 'same'), visible_player: NXS({ o: 'clear', e: 'invisibility' }), invisible_for: (a) => NXS({ o: 'eff', e: 'invisibility', s: nxSecs(a, 5) }),
  poison: NXS(NXE('poison', 5, 0)), regen: NXS(NXE('regeneration', 10, 1)), fast_regen: NXS(NXE('regeneration', 30, 3)), stop_regen: NXS({ o: 'clear', e: 'regeneration' }), slow: NXE('slowness', 10, 1, 'same'), fast: NXE('speed', 10, 2, 'same'),
  walk_slow: NXE('slowness', 99999, 1, 'same'), walk_normal: NXS({ o: 'clear', e: 'speed' }), walk_fast: NXE('speed', 99999, 1, 'same'), walk_super: NXE('speed', 99999, 3, 'same'), walk_sonic: NXE('speed', 99999, 6, 'same'), super_speed: NXE('speed', 99999, 4, 'same'),
  jump_low: NXE('jump_boost', 99999, 0), jump_normal: NXS({ o: 'clear', e: 'jump_boost' }), jump_high: NXE('jump_boost', 99999, 2, 'same'), jump_mega: NXE('jump_boost', 99999, 5, 'same'), super_jump: NXE('jump_boost', 99999, 4, 'same'), moon_jump: NXE('jump_boost', 99999, 3), big_jump_for: (a) => NXS({ o: 'eff', e: 'jump_boost', s: nxSecs(a, 5), a: 3 }),
  speed_for: (a) => NXS({ o: 'eff', e: 'speed', s: nxSecs(a, 5), a: 2 }), slow_for: (a) => NXS({ o: 'eff', e: 'slowness', s: nxSecs(a, 5), a: 2 }), fly_for: (a) => ({ o: 'eff', e: 'levitation', s: nxSecs(a, 5), a: 1, q: 'near' }), ghost_for: (a) => ({ o: 'eff', e: 'invisibility', s: nxSecs(a, 5), q: 'near' }),
  glide: NXE('slow_falling', 99999), parachute: NXE('slow_falling', 99999, 0, 'same'), no_parachute: NXS({ o: 'clear', e: 'slow_falling' }), feather_fall: NXE('slow_falling', 99999, 0, 'same'), float_up: NXE('levitation', 5, 1, 'same'), stop_floating: NXS({ o: 'clear', e: 'levitation' }), hover_player: NXE('levitation', 5, 0), jetpack: NXE('levitation', 10, 2), fly: NXE('levitation', 99999, 1), stop_flying: NXS({ o: 'clear', e: 'levitation' }),
  confuse: NXS(NXE('nausea', 10)), drunk_walk: NXE('nausea', 20), night_vision: NXS(NXE('night_vision', 99999)), tunnel_vision: NXE('darkness', 20), screen_dim: NXE('darkness', 10), screen_blur: NXE('blindness', 5), screen_normal: NXS({ o: 'clear' }), clear_screen_effects: NXS({ o: 'clear' }), remove_abilities: NXS({ o: 'clear' }), stop_cheats: NXS({ o: 'clear' }), normal_controls: NXS({ o: 'clear', e: 'nausea' }),
  infinite_health: NXE('regeneration', 99999, 9, 'same'), stop_infinite_health: NXS({ o: 'clear', e: 'regeneration' }), strength: NXE('strength', 99999, 1, 'same'), defense: NXE('resistance', 99999, 1), hunger: NXE('hunger', 30), eat: NXS(NXE('saturation', 1, 4)), drink: NXE('saturation', 1, 2), oxygen: NXE('water_breathing', 99999), cold: NXE('slowness', 10, 0), warm_up: NXS({ o: 'clear', e: 'slowness' }), restore_stamina: NXE('saturation', 1, 4), half_health: { o: 'dmg', n: 50, q: 'near' }, double_max_health: NXE('health_boost', 99999, 4), hp_to_full_after: (a) => NXS({ o: 'heal', n: 9999, after: nxSecs(a, 5) }),
  give_xp: (a, A, num) => NXS({ o: 'cmd', b: 'xp ' + Math.round(num(10)) + ' @s', j: 'xp add @s ' + Math.round(num(10)) }), set_level: (a, A, num) => NXS({ o: 'cmd', b: 'xp ' + Math.round(num(1)) + 'L @s', j: 'xp set @s ' + Math.round(num(1)) + ' levels' }),
  coins: (a, A, num) => NXS({ o: 'score', k: 'coins', n: num(10) }), coin: NXS({ o: 'score', k: 'coins', n: 1 }), gem: NXS({ o: 'score', k: 'gems', n: 1 }), add_stat: (a, A) => NXS({ o: 'score', k: (A[0] || 'points').split(':')[0].trim().replace(/\W/g, '').slice(0, 16) || 'points', n: parseFloat((A[0] || '').split(':')[1]) || 1 }), set_stat: (a, A) => NXS({ o: 'score', k: (A[0] || 'points').split(':')[0].trim().replace(/\W/g, '').slice(0, 16) || 'points', n: parseFloat((A[0] || '').split(':')[1]) || 0, set: 1 }),
  give: (a) => NXS({ o: 'give', it: a || 'stick' }), give_tool: (a) => ({ o: 'give', it: a || 'iron_sword', q: 'near' }), take_tool: NXS({ o: 'cmd', b: 'clear @s', j: 'clear @s' }), take: (a) => NXS({ o: 'cmd', b: 'clear @s ' + mcItem(a || 'stick'), j: 'clear @s ' + mcItem(a || 'stick') }), add_item: (a) => NXS({ o: 'give', it: a || 'stick' }), give_item_to: (a) => NXS({ o: 'give', it: a || 'stick' }), remove_item: (a) => NXS({ o: 'cmd', b: 'clear @s ' + mcItem(a || 'stick') + ' 0 1', j: 'clear @s ' + mcItem(a || 'stick') + ' 1' }), clear_bag: NXS({ o: 'cmd', b: 'clear @s', j: 'clear @s' }),
  key: (a) => ({ o: 'give', it: 'tripwire_hook', q: 'near' }), checkpoint: NXS({ o: 'cmd', b: 'spawnpoint @s ~ ~ ~', j: 'spawnpoint @s ~ ~ ~' }), save_checkpoint: NXS({ o: 'cmd', b: 'spawnpoint @s ~ ~ ~', j: 'spawnpoint @s ~ ~ ~' }), spawn: NXS({ o: 'cmd', b: 'spawnpoint @s ~ ~ ~', j: 'spawnpoint @s ~ ~ ~' }), respawn: NXS({ o: 'tphome' }), send_home: NXS({ o: 'tphome' }),
  win: NXS({ o: 'win' }), lose: NXS({ o: 'lose' }), win_game: NXS({ o: 'win', all: 1 }), lose_game: NXS({ o: 'lose', all: 1 }), end_game: NXS({ o: 'msg', k: 'title', s: 'Game over', all: 1 }), restart: { o: 'tphome', all: 1, q: 'near' },
  sky_day: NXS({ o: 'time', v: 1000 }), day_cycle: NXS({ o: 'cmd', b: 'gamerule dodaylightcycle true', j: 'gamerule doDaylightCycle true' }), stop_day_cycle: NXS({ o: 'cmd', b: 'gamerule dodaylightcycle false', j: 'gamerule doDaylightCycle false' }), time: (a, A, num) => NXS({ o: 'time', v: Math.round(((num(14) + 18) % 24) * 1000) }),
  weather_rain: NXS({ o: 'weather', w: 'rain' }), thunderstorm: NXS({ o: 'weather', w: 'thunder' }), weather_snow: { o: 'weather', w: 'rain', q: 'near' }, blizzard: { o: 'weather', w: 'thunder', q: 'near' }, hail: { o: 'weather', w: 'thunder', q: 'near' }, sleet: { o: 'weather', w: 'rain', q: 'near' }, clear_weather: NXS({ o: 'weather', w: 'clear' }), weather_cycle: NXS({ o: 'cmd', b: 'gamerule doweathercycle true', j: 'gamerule doWeatherCycle true' }), stop_weather_cycle: NXS({ o: 'cmd', b: 'gamerule doweathercycle false', j: 'gamerule doWeatherCycle false' }),
  zero_gravity: NXE('levitation', 99999, 0), low_gravity_world: NXE('slow_falling', 99999), gravity_moon: NXE('slow_falling', 99999), gravity_space: NXE('levitation', 99999, 0), gravity_mars: NXE('jump_boost', 99999, 1), gravity_jupiter: NXE('slowness', 99999, 1), gravity_earth: NXS({ o: 'clear' }), normal_gravity: NXS({ o: 'clear' }),
  camera_shake: NXS({ o: 'cmd', b: 'camerashake add @s 0.5 1 positional', j: '' }), first_person: NXS({ o: 'cmd', b: 'camera @s set minecraft:first_person', j: '' }), third_person: NXS({ o: 'cmd', b: 'camera @s set minecraft:third_person', j: '' }), camera_reset: NXS({ o: 'cmd', b: 'camera @s clear', j: '' }), camera_release: NXS({ o: 'cmd', b: 'camera @s clear', j: '' }),
  camera_behind: NXS({ o: 'cmd', b: 'camera @s set minecraft:third_person', j: '' }), camera_front: NXS({ o: 'cmd', b: 'camera @s set minecraft:third_person_front', j: '' }), top_down: { o: 'cmd', b: 'camera @s set minecraft:free pos ~ ~20 ~ rot 90 0', j: '', q: 'near' }, camera_birdseye: { o: 'cmd', b: 'camera @s set minecraft:free pos ~ ~25 ~ rot 90 0', j: '', q: 'near' },
  screen_flash: NXS({ o: 'cmd', b: 'camera @s fade time 0.05 0.1 0.3 color 255 255 255', j: '' }), screen_fade: NXS({ o: 'cmd', b: 'camera @s fade time 0.5 0.5 0.5', j: '' }), fade_from_black: NXS({ o: 'cmd', b: 'camera @s fade time 0 0.3 1 color 0 0 0', j: '' }), flash_screen_color: NXS({ o: 'cmd', b: 'camera @s fade time 0.05 0.1 0.3 color 255 80 80', j: '' }),
  spin: (a, A, num) => NXS({ o: 'spin', r: num(90) }), rotate: (a, A, num) => NXS({ o: 'turn', r: num(90) }), stop_spin: NXS({ o: 'spin', r: 0 }), spin_slow: NXS({ o: 'spin', r: 45 }), spin_fast: NXS({ o: 'spin', r: 360 }), spin_crazy: NXS({ o: 'spin', r: 900 }), turn_left: NXS({ o: 'turn', r: -90 }), turn_right: NXS({ o: 'turn', r: 90 }), turn_around: NXS({ o: 'turn', r: 180 }),
  move_up: (a, A, num) => NXS({ o: 'move', v: [0, num(4) / 4, 0] }), move_down: (a, A, num) => NXS({ o: 'move', v: [0, -num(4) / 4, 0] }), move_left: (a, A, num) => NXS({ o: 'move', v: [-num(4) / 4, 0, 0] }), move_right: (a, A, num) => NXS({ o: 'move', v: [num(4) / 4, 0, 0] }), move_forward: (a, A, num) => NXS({ o: 'move', v: [0, 0, num(4) / 4], local: 1 }), move_back: (a, A, num) => NXS({ o: 'move', v: [0, 0, -num(4) / 4], local: 1 }),
  move: (a) => NXS({ o: 'move', v: (nxVec(a) || [0, 0, 4]).map(x => x / 4) }), goto: (a) => NXS({ o: 'moveto', v: (nxVec(a) || [0, 0, 0]).map(x => x / 4) }), move_to: (a) => NXS({ o: 'moveto', v: (nxVec(a) || [0, 0, 0]).map(x => x / 4) }), home: NXS({ o: 'home' }), go_home: NXS({ o: 'home' }), bot_teleport_home: NXS({ o: 'home' }),
  bob: NXS({ o: 'bob', a: .3 }), hover: NXS({ o: 'bob', a: .15 }), shake: NXS({ o: 'shake' }), orbit: NXS({ o: 'orbit' }), follow_player: NXS({ o: 'chase', d: 1 }), chase_player: NXS({ o: 'chase', d: 1 }), chase: NXS({ o: 'chase', d: 1 }), follow: NXS({ o: 'chase', d: 1 }), flee_player: NXS({ o: 'chase', d: -1 }), flee: NXS({ o: 'chase', d: -1 }), look_at: NXS({ o: 'face' }), face: NXS({ o: 'face' }), face_player: NXS({ o: 'face' }), turn_to_player: NXS({ o: 'face' }), stop_moving: NXS({ o: 'stopmove' }), bot_stop: NXS({ o: 'stopmove' }), stop_motion: NXS({ o: 'stopmove' }), reset_motion: NXS({ o: 'stopmove' }),
  size_tiny: NXS({ o: 'size', z: 0 }), size_small: NXS({ o: 'size', z: 1 }), size_medium: NXS({ o: 'size', z: 2 }), size_big: NXS({ o: 'size', z: 3 }), size_huge: NXS({ o: 'size', z: 4 }), size_giant: NXS({ o: 'size', z: 4 }), size_mega: NXS({ o: 'size', z: 4 }), grow: { o: 'size', z: 3, q: 'near' }, shrink: { o: 'size', z: 1, q: 'near' },
  tiny: { o: 'eff', e: 'slowness', s: 30, a: 0, q: 'near', pscale: .5 }, giant: { o: 'eff', e: 'strength', s: 30, a: 0, q: 'near', pscale: 2 }, normal_size: { o: 'clear', q: 'near', pscale: 1 },
  clone: NXS({ o: 'clone' }), clone_at: NXS({ o: 'clone' }), bot_clone: NXS({ o: 'clone' }), bot_split: { o: 'clone', q: 'near' }, spawn_bot: { o: 'clone', q: 'near' }, spawn_block: (a) => ({ o: 'cmd', b: 'setblock ~ ~ ~ stone', j: 'setblock ~ ~ ~ stone', q: 'near', at: 'self' }), spawn_ball: { o: 'summon', b: 'minecraft:snowball', j: 'minecraft:snowball', q: 'near' },
  restart_after: (a) => ({ o: 'tphome', all: 1, after: nxSecs(a, 5), q: 'near' }), heal_everyone: NXS({ o: 'heal', n: 9999, all: 1 }), sudden_death: { o: 'hp', n: 5, all: 1, q: 'near' },
  rainbow: NXS({ o: 'tint', m: 'rainbow' }), stop_rainbow: NXS({ o: 'tint', m: 'off' }), color_random: NXS({ o: 'tint', m: 'random' }), glow: { o: 'tint', c: 'ffffff', m: 'glow', q: 'near' }, unglow: NXS({ o: 'tint', m: 'off' }), neon_glow: { o: 'tint', c: 'ffffff', m: 'glow', q: 'near' }, blink: NXS({ o: 'tint', c: 'ffffff', m: 'flash' }), flash: NXS({ o: 'tint', c: 'ffffff', m: 'flash' }), pulse: NXS({ o: 'tint', c: 'ffffff', m: 'pulse' }), flicker: { o: 'tint', c: '000000', m: 'flash', q: 'near' },
  color: (a) => { const c = NX_COL[a.toLowerCase().replace(/\s+/g, '')] || (/^#?[0-9a-f]{6}$/i.test(a) ? a.replace('#', '') : null); return c ? NXS({ o: 'tint', c, m: 'set' }) : { o: 'tint', m: 'random', q: 'near' }; }, paint: (a) => NX_TABLE.color(a),
  invisible: NXE('invisibility', 99999, 0, 'same'), visible: NXS({ o: 'clear', e: 'invisibility', self: 1 }), fade_out: { o: 'eff', e: 'invisibility', s: 99999, q: 'near', self: 1 }, fade_in: { o: 'clear', e: 'invisibility', self: 1, q: 'near' }, transparency: { o: 'nop', q: 'near' },
  sit: { o: 'eff', e: 'slowness', s: 3, a: 255, q: 'near' }, unseat: NXS({ o: 'cmd', b: 'ride @s stop_riding', j: 'ride @s dismount' }), team: (a) => NXS({ o: 'cmd', b: 'tag @s add team_' + (a || 'red').replace(/\W/g, ''), j: 'tag @s add team_' + (a || 'red').replace(/\W/g, '') }), join_team: (a) => NXS({ o: 'cmd', b: 'tag @s add team_' + (a || 'red').replace(/\W/g, ''), j: 'tag @s add team_' + (a || 'red').replace(/\W/g, '') }),
  nametag: (a, A, n, txt) => NXS({ o: 'name', s: txt }), bot_name: (a, A, n, txt) => NXS({ o: 'name', s: txt }), label: (a, A, n, txt) => NXS({ o: 'name', s: txt }), no_label: NXS({ o: 'name', s: '' }),
  light_on: { o: 'part', p: NX_PART.light, n: 8, q: 'near' }, light_off: NXS({ o: 'nop' }), shoot: NXS({ o: 'summon', b: 'minecraft:arrow', j: 'minecraft:arrow', aim: 1 }), bot_shoot: NXS({ o: 'summon', b: 'minecraft:arrow', j: 'minecraft:arrow', aim: 1 }), bot_shoot_now: NXS({ o: 'summon', b: 'minecraft:arrow', j: 'minecraft:arrow', aim: 1 }), bot_throw: NXS({ o: 'summon', b: 'minecraft:snowball', j: 'minecraft:snowball', aim: 1 }), throw_at_player: NXS({ o: 'summon', b: 'minecraft:snowball', j: 'minecraft:snowball', aim: 1 }),
  bot_explode_on_death: NXS({ o: 'explode', r: 3, ondeath: 1 }), bot_drop_coins: NXS({ o: 'score', k: 'coins', n: 5 }), bot_steal_coins: NXS({ o: 'score', k: 'coins', n: -5 }), bot_leap: NXS({ o: 'leap' }), bot_leap_now: NXS({ o: 'leap' }), bot_jump: NXS({ o: 'leap', up: 1 }), leap: NXS({ o: 'leap' }), hop_chase: { o: 'chase', d: 1, q: 'near' }, zigzag_chase: { o: 'chase', d: 1, q: 'near' },
  bot_heal_aura: { o: 'eff', e: 'regeneration', s: 5, a: 1, q: 'near', all: 1 }, bot_aura: { o: 'part', p: NX_PART.magic, n: 16, q: 'near' }, bot_slow_hit: NXE('slowness', 3, 2, 'same'), bot_freeze_hit: NXE('slowness', 3, 255, 'same'), bot_poison_hit: NXE('poison', 4, 0, 'same'), bot_knockback: NXS({ o: 'knock', v: [0, 20, 60], away: 1 }), bot_lifesteal: { o: 'dmg', n: 10, q: 'near' },
  bot_greet: (a, A, n, txt) => NXS({ o: 'msg', k: 'chat', s: txt || 'Hello!' }), bot_chatter: (a, A, n, txt) => NXS({ o: 'msg', k: 'chat', s: txt || 'Hmm.' }), bot_ouch: (a, A, n, txt) => NXS({ o: 'msg', k: 'chat', s: txt || 'Ouch!' }), bot_last_words: (a, A, n, txt) => NXS({ o: 'msg', k: 'chat', s: txt || 'Goodbye!', ondeath: 1 }),
  bot_blink: NXS({ o: 'blink' }), blink_forward: NXS({ o: 'knock', v: [0, 10, 120] }), random_teleport: NXS({ o: 'cmd', b: 'spreadplayers ~ ~ 0 20 @s', j: 'spreadplayers ~ ~ 0 20 false @s' }), bring_to_me: NXS({ o: 'tpmob' }), swap_places: { o: 'tpmob', q: 'near' }, bot_appear_behind: NXS({ o: 'behind' }),
  pause_game: { o: 'eff', e: 'slowness', s: 99999, a: 255, all: 1, q: 'near' }, resume_game: { o: 'clear', e: 'slowness', all: 1, q: 'near' }, freeze_all_bots: { o: 'stopmove', q: 'near' }, starting_coins: (a, A, num) => NXS({ o: 'score', k: 'coins', n: num(0), set: 1 }), lives: (a, A, num) => NXS({ o: 'score', k: 'lives', n: num(3), set: 1 }), add_life: NXS({ o: 'score', k: 'lives', n: 1 }),
  set: (a, A) => nxVarOp('set', A), var: (a, A) => nxVarOp('set', A), score: (a, A, num) => NXS({ o: 'score', k: 'score', n: num(1) }), set_score: (a, A, num) => NXS({ o: 'score', k: 'score', n: num(0), set: 1 }), print_var: (a) => NXS({ o: 'msg', k: 'bar', s: '{' + a + '}' }), reset_vars: NXS({ o: 'var', f: 'reset' }),
  mute: NXS({ o: 'cmd', b: 'stopsound @s', j: 'stopsound @s' }), say_out_loud: (a, A, n, txt) => ({ o: 'msg', k: 'chat', s: txt, q: 'near' }), equip: (a) => ({ o: 'give', it: a || 'iron_sword', q: 'near' }), unequip: { o: 'cmd', b: 'clear @s', j: 'clear @s', q: 'near' }, drop_everything: { o: 'cmd', b: 'clear @s', j: 'clear @s', q: 'near' },
  play_animation: { o: 'nop', q: 'near' }, stop_animation: { o: 'nop', q: 'near' }, gravity: { o: 'nop', q: 'near' }, anchored: NXS({ o: 'stopmove' }), anchor: NXS({ o: 'stopmove' }), unanchor: { o: 'nop', q: 'near' }, physics: { o: 'nop', q: 'near' }
};
['add', 'sub', 'mul', 'div', 'mod', 'pow', 'min', 'max', 'round', 'floor', 'ceil', 'abs', 'sqrt', 'negate', 'inc', 'dec', 'toggle', 'random', 'clamp', 'concat'].forEach(f => NX_TABLE[f] = (a, A) => nxVarOp(f, A));
function nxVarOp(f, A) { const parts = A.join(':').split(':').map(s => s.trim()); return NXS({ o: 'var', f, v: (parts[0] || 'x').toLowerCase().replace(/\W/g, '_'), x: parts.slice(1).join(':') }); }
function mcItem(s) { const it = String(s || 'stick').toLowerCase().trim().replace(/\s+/g, '_'); return it.includes(':') ? it : 'minecraft:' + it; }
// the rest of the commands: understand the words in the name and do the nearest thing
function nxGuess(name, cat, a0, num, txt) {
  const has = (...w) => w.some(x => name.includes(x)), secs = nxSecs(a0, 10), stop = /^(stop_|no_|un|normal_)/.test(name);
  if (cat === 'Math') { const fn = name.replace(/^math_/, ''); return typeof Math[fn] === 'function' || ['round_to', 'average_with', 'circle_area', 'roll_dice', 'is_negative', 'trunc'].includes(fn) ? { o: 'var', f: 'math:' + fn, v: 'x', x: a0, q: 'same' } : { o: 'var', f: 'math:' + fn, v: 'x', x: a0, q: 'near' }; }
  if (cat === 'Text') return { o: 'var', f: 'text:' + name, v: 'text', x: txt, q: ['upper', 'lower', 'trim', 'trim_end', 'trim_start', 'reverse', 'swap_case', 'word_count', 'count_text', 'is_empty', 'pad_start', 'pad_end', 'shuffle_words', 'only_numbers', 'double_letters', 'keep_last', 'letter_number'].includes(name) ? 'same' : 'near' };
  if (cat === 'Lists') return { o: 'var', f: 'list:' + name, v: 'list', x: txt, q: ['list_new', 'list_add', 'list_remove_at', 'list_sort', 'list_sort_desc', 'list_sum', 'list_max', 'list_min', 'list_last', 'list_first', 'list_concat', 'list_swap', 'list_shuffle', 'list_length', 'list_clear', 'list_reverse', 'list_has'].includes(name) ? 'same' : 'near' };
  if (cat === 'Info') return { o: 'var', f: 'info:' + name, v: name.replace(/^get_|^is_/, ''), x: a0, q: 'near' };
  if (cat === 'Variables') return nxVarOp(name, [txt]);
  if (cat === 'Events' || cat === 'Control') return { o: 'nop', q: 'same' };
  if (cat === 'GUI') return /hide|show|toggle|enable|disable|set_|move|turn|leaderboard/.test(name) ? { o: 'msg', k: 'bar', s: txt, q: 'near' } : { o: 'msg', k: 'bar', s: txt, q: 'near' };
  if (cat === 'Game passes') return { o: 'msg', k: 'chat', s: 'Everything is free here', q: 'near' };
  if (cat === 'Materials') return { o: 'tint', c: NX_MAT[name] || 'a3a2a5', m: 'set', q: 'near' };
  if (cat === 'Lights') return stop ? { o: 'nop', q: 'near' } : { o: 'part', p: NX_PART.light, n: 10, q: 'near', loop: /flicker|strobe|police|disco|breathing|broken/.test(name) ? 1 : 0 };
  if (cat === 'Camera') return name.includes('shake') ? { o: 'cmd', b: 'camerashake add @s 0.5 1 positional', j: '', q: 'same' } : /reset|release|stop|no_|unroll|level|behind/.test(name) ? { o: 'cmd', b: 'camera @s clear', j: '', q: 'near' } : { o: 'cmd', b: 'camera @s set minecraft:third_person', j: '', q: 'near' };
  if (cat === 'Screen') return stop || has('normal', 'straight', 'clear') ? { o: 'clear', q: 'near' } : has('night', 'thermal') ? NXE('night_vision', 60) : has('blur', 'dream', 'washed', 'grain', 'scanline', 'underwater', 'vignette') ? NXE('blindness', 3) : has('dim', 'tunnel', 'letterbox', 'sepia', 'gray', 'grey') ? NXE('darkness', 10) : has('tilt', 'upside', 'mirror', 'invert', 'hue') ? NXE('nausea', 10) : { o: 'cmd', b: 'camera @s fade time 0.1 0.2 0.4 color 255 220 200', j: '', q: 'near' };
  if (cat === 'World') { if (NX_WORLD_SKY[name] != null) return { o: 'time', v: NX_WORLD_SKY[name], q: 'same' }; if (has('slow_motion')) return NXE('slowness', 99999, 2); if (has('fast_forward')) return NXE('speed', 99999, 2); return { o: 'nop', q: 'near' }; }
  if (cat === 'Weather') return has('rain', 'storm', 'snow', 'hail', 'sleet', 'blizzard') ? { o: 'weather', w: has('storm') ? 'thunder' : 'rain', q: 'near' } : has('clear') ? { o: 'weather', w: 'clear', q: 'same' } : has('wind') ? { o: 'knock', v: [30, 0, 0], q: 'near' } : { o: 'part', p: NX_PART.sparkles, n: 20, q: 'near' };
  if (cat === 'Zones') { if (has('heal')) return NXE('regeneration', 3, 2); if (has('damage')) return { o: 'dmg', n: 10, q: 'near' }; if (has('speed', 'conveyor', 'slippery', 'ice', 'treadmill')) return NXE('speed', 3, 2); if (has('lowgravity')) return NXE('slow_falling', 5); if (has('ladder')) return NXE('levitation', 2, 1); if (has('jump_boost')) return NXE('jump_boost', 5, 3); if (has('no_jump', 'sticky', 'quicksand', 'magnet')) return NXE('slowness', 3, 3); if (has('water')) return NXE('water_breathing', 10); if (has('safe')) return NXE('resistance', 3, 4); if (has('coin', 'points', 'hill', 'capture')) return { o: 'score', k: has('coin') ? 'coins' : 'points', n: 1, q: 'near' }; if (has('spawn')) return { o: 'cmd', b: 'spawnpoint @s ~ ~ ~', j: 'spawnpoint @s ~ ~ ~', q: 'same' }; if (has('wind')) return { o: 'knock', v: [40, 10, 0], q: 'near' }; if (has('timer')) return { o: 'msg', k: 'bar', s: has('stop') ? 'Timer stopped' : 'Timer started', q: 'near' }; if (has('spin')) return NXE('nausea', 3); return NXE('slowness', 2, 255); }
  if (cat === 'Rules' || cat === 'Game') { if (has('win')) return { o: 'msg', k: 'bar', s: name.replace(/_/g, ' '), q: 'near' }; if (has('save', 'load', 'high_score', 'best_time')) return { o: 'var', f: 'save', v: name, q: 'near' }; if (has('heal')) return { o: 'heal', n: 9999, all: 1, q: 'near' }; if (has('bot')) return { o: 'nop', q: 'near' }; return { o: 'msg', k: 'bar', s: name.replace(/_/g, ' '), q: 'near' }; }
  if (cat === 'Items') return has('give', 'add', 'buy', 'craft', 'trade', 'hold', 'collect') ? { o: 'give', it: a0 || 'stick', q: 'near' } : has('remove', 'clear', 'drop', 'sell', 'steal', 'use') ? { o: 'cmd', b: 'clear @s ' + mcItem(a0 || 'stick') + ' 0 1', j: 'clear @s ' + mcItem(a0 || 'stick') + ' 1', q: 'near' } : { o: 'nop', q: 'near' };
  if (cat === 'Useful') return has('portal', 'camera', 'control') ? { o: 'nop', q: 'near' } : has('weld', 'copy') ? { o: 'clone', q: 'near' } : { o: 'nop', q: 'near' };
  // the player (Touch, Abilities, Cheats, Stats)
  if (['Touch', 'Abilities', 'Cheats', 'Stats'].includes(cat)) {
    if (stop) return { o: 'clear', q: 'near' };
    if (has('jump', 'pogo', 'hop', 'bounc')) return NXE('jump_boost', has('_for') ? secs : 99999, has('triple', 'infinite', 'mega') ? 3 : 1);
    if (has('dash', 'sprint', 'speed', 'run', 'fast')) return NXE('speed', has('_for') ? secs : 30, 2);
    if (has('slow', 'heavy', 'stun', 'drain')) return NXE('slowness', 10, 1);
    if (has('fly', 'float', 'hover', 'glide', 'jetpack', 'rocket', 'parachute', 'feather')) return NXE(has('glide', 'parachute', 'feather') ? 'slow_falling' : 'levitation', 10, 0);
    if (has('grow', 'giant', 'big', 'double_max')) return NXE('health_boost', 60, 2);
    if (has('shrink', 'tiny', 'small')) return NXE('weakness', 30, 0);
    if (has('invisible', 'ghost', 'noclip')) return NXE('invisibility', 30, 0);
    if (has('heal', 'regen', 'hp', 'health', 'restore', 'eat', 'drink', 'mana')) return NXE('regeneration', 10, 1);
    if (has('invincible', 'shield', 'god', 'defense', 'immortal')) return NXE('resistance', 10, 3);
    if (has('strength', 'power')) return NXE('strength', 30, 1);
    if (has('confuse', 'drunk', 'backwards', 'mirror', 'spin')) return NXE('nausea', 10, 0);
    if (has('wall', 'climb')) return NXE('levitation', 2, 0);
    if (has('pound', 'knock', 'pull', 'push', 'throw', 'launch', 'blink')) return { o: 'knock', v: [0, 40, 60], q: 'near' };
    if (has('teleport', 'home', 'swap', 'bring')) return { o: 'tphome', q: 'near' };
    if (has('trail', 'sparkle')) return { o: 'part', p: NX_PART[has('fire') ? 'fire' : 'sparkles'], n: 12, q: 'near' };
    if (has('magnet', 'coin')) return { o: 'score', k: 'coins', n: 1, q: 'near' };
    if (has('xp', 'level')) return { o: 'cmd', b: 'xp 10 @s', j: 'xp add @s 10', q: 'near' };
    if (has('hunger', 'thirst', 'stamina', 'oxygen', 'cold', 'warm')) return NXE(has('oxygen') ? 'water_breathing' : 'hunger', 10, 0);
    if (has('shirt', 'pants', 'skin', 'color', 'head', 'arm', 'face')) return { o: 'part', p: NX_PART.sparkles, n: 10, q: 'near' };
    if (has('size')) return NXE('health_boost', 30, 1);
    if (has('stop', 'dime', 'still')) return NXE('slowness', 1, 255);
    return NXE('speed', 5, 0);
  }
  // the mob itself (Move, Bots, Motion, Look, Physics)
  if (has('spin', 'propeller', 'windmill', 'carousel', 'tumble', 'roll', 'moonwalk', 'dance')) return { o: 'spin', r: stop ? 0 : has('fast', 'crazy', 'propeller') ? 360 : 120, q: 'near' };
  if (has('chase', 'follow', 'approach', 'stalk', 'seek', 'charge', 'lead', 'crowd', 'swarm', 'herd', 'ambush', 'revenge', 'attack', 'hunt', 'mirror_player', 'copy_player', 'jump_with', 'protect', 'guard', 'kite')) return { o: 'chase', d: 1, q: 'near' };
  if (has('flee', 'avoid', 'run_far', 'coward', 'shy', 'scatter', 'keep_distance', 'repel', 'push_away', 'hide')) return { o: 'chase', d: -1, q: 'near' };
  if (has('orbit', 'circle', 'figure_eight', 'spiral', 'pendulum', 'swing', 'seesaw', 'patrol', 'pace', 'zigzag', 'path', 'waypoint', 'wander', 'roam', 'random_walk', 'drift', 'strafe', 'sway', 'wave_motion')) return { o: 'orbit', q: 'near' };
  if (has('bob', 'hover', 'breathe', 'heartbeat', 'float', 'buoyant', 'wobble', 'wiggle', 'squash', 'jitter', 'shake', 'metronome')) return { o: has('shake', 'jitter') ? 'shake' : 'bob', a: .2, q: 'near' };
  if (has('rise', 'rocket_up', 'float_away', 'elevator', 'anti_gravity', 'up')) return { o: 'move', v: [0, 2, 0], q: 'near' };
  if (has('sink', 'down', 'fall', 'melt', 'dissolve', 'crumble', 'shrink_away', 'pop', 'burn_up', 'shatter')) return has('pop', 'burn_up', 'dissolve', 'crumble', 'shatter', 'melt') ? { o: 'destroy', q: 'near', part: NX_PART.poof } : { o: 'move', v: [0, -1, 0], q: 'near' };
  if (has('jump', 'leap', 'hop', 'bounce')) return { o: 'leap', up: 1, q: 'near' };
  if (has('teleport', 'blink', 'random_position', 'appear', 'step_forward', 'slide', 'sliding_door', 'drawbridge')) return { o: 'move', v: [0, 0, 1], local: 1, q: 'near' };
  if (has('face', 'look', 'turn', 'stare', 'tilt', 'flip', 'random_rotation', 'straighten')) return { o: 'face', q: 'near' };
  if (has('size', 'grow', 'scale')) return { o: 'size', z: has('grow') ? 3 : 2, q: 'near' };
  if (has('glow', 'color', 'material', 'shape', 'petrify', 'freeze_solid', 'invert', 'gray', 'sepia', 'reflect')) return { o: 'tint', c: has('freeze') ? 'a8d8ff' : has('petrify') ? '8a8a8a' : 'ffffff', m: has('glow') ? 'glow' : 'set', q: 'near' };
  if (has('explode', 'debris')) return { o: 'explode', r: 3, q: 'near' };
  if (has('regen', 'heal', 'armor', 'health', 'dodge')) return { o: 'eff', e: 'resistance', s: 30, a: 1, self: 1, q: 'near' };
  if (has('speed')) return { o: 'eff', e: 'speed', s: 99999, a: 1, self: 1, q: 'near' };
  if (has('trail', 'summon')) return { o: has('summon') ? 'clone' : 'part', p: NX_PART.sparkles, n: 10, q: 'near' };
  if (has('stop', 'idle', 'brain_off', 'sentry', 'sleep', 'stop_dead', 'anchor')) return { o: 'stopmove', q: 'near' };
  return { o: 'nop', q: 'near' };
}

/* ---------- reading the lines into a little program ---------- */
const NX_TRIG = { on_touch: 'touch', ontouch: 'touch', on_touch_end: 'touch', on_click: 'click', on_start: 'spawn', on_spawn: 'spawn', on_death: 'death', on_bot_death: 'death', on_timer: 'timer', on_near: 'near', on_far: 'far', on_respawn: 'spawn' };
const NX_WHO = { toucher: 'who', touched: 'who', who: 'who', them: 'who', clicker: 'who', user: 'who', killer: 'who', self: 'self', this: 'self', it: 'self', player_main: 'all', player: 'all', me: 'all', everyone: 'all', all: 'all', everybody: 'all', players: 'all', all_players: 'all', nearest: 'near', anyone: 'who', someone: 'who' };
async function nxCheck(text) {
  const C = await nxCmds(), errs = [], skipped = [], prog = { spawn: [], touch: [], click: [], death: [], timer: [], near: [], far: [] }, stack = [], stats = { same: 0, near: 0, none: 0 };
  let flat = []; // for Java and the counts
  const cur = () => stack.length ? stack[stack.length - 1].body : null;
  const push = (trig, st) => { const c = cur(); if (c) c.push(st); else prog[trig].push(st); };
  String(text || '').split('\n').forEach((raw, i) => {
    const s = raw.trim(), L = `Line ${i + 1}`; if (!s || s.startsWith('--') || s.startsWith('//')) return;
    if (!s.startsWith('#')) { errs.push(`${L}: starts without #`); return; }
    let p = s.slice(1).split('=').map(x => x.trim()), name = p[0].toLowerCase().replace(/\s+/g, '_');
    if (/^line\d+$/.test(name)) { p = p.slice(2); name = (p[0] || '').toLowerCase(); }
    if (!C.has(name)) { errs.push(`${L}: #${p[0]} is not a NauticX command`); return; }
    let trig = 'spawn', args = p.slice(1), cmd = name, to = null;
    // blocks
    const top = stack.length ? stack[stack.length - 1] : null;
    if (name === 'end') { if (!stack.length) { skipped.push(`${L}: #end with nothing to end`); return; } const b = stack.pop(); if (!stack.length) prog[b.trig].push(b.st); else stack[stack.length - 1].body.push(b.st); return; }
    if (name === 'else' || name === 'elseif') { if (!top || top.st.blk !== 'if') { skipped.push(`${L}: #${name} outside an #if`); return; } const nb = []; if (name === 'elseif') { const st = { blk: 'if', c: args.join(' = '), body: nb, els: [] }; top.st.els = [st]; top.body = nb; top.st = st; } else { top.st.els = nb; top.body = nb; } return; }
    if (NX_TRIG[name] && args.length <= (name === 'on_timer' || name === 'on_near' || name === 'on_far' ? 1 : 0)) { const st = { blk: 'trig', body: [] }; stack.push({ trig: NX_TRIG[name], st, body: st.body, every: nxSecs(args[0], 5), d: parseFloat(args[0]) || 8, isTrig: 1 }); stats.same++; return; }
    if (['repeat', 'times', 'forever', 'loop', 'while', 'loop_while', 'loop_until', 'unless', 'once', 'once_ever'].includes(name) || (name === 'if' && !/touch|click/i.test(args[1] || '') && !(args.length >= 3 && C.has((args[2] || '').toLowerCase())))) {
      const st = name === 'repeat' || name === 'times' ? { blk: 'repeat', n: parseInt(args[0], 10) || 2, body: [] } : name === 'forever' || name === 'loop' ? { blk: 'forever', body: [] } : name === 'once' || name === 'once_ever' ? { blk: 'once', key: 'o' + i, ever: name === 'once_ever', body: [] } : { blk: name === 'if' || name === 'unless' ? 'if' : 'while', c: args.join(' = '), neg: name === 'unless' || name === 'loop_until', body: [], els: [] };
      stack.push({ trig: top ? top.trig : 'spawn', st, body: st.body }); stats.same++; return;
    }
    // one-line forms with a trigger
    if (name === 'if' && args.length >= 3) { const cond = (args[1] || '').toLowerCase(); trig = /click/.test(cond) ? 'click' : /touch/.test(cond) ? 'touch' : 'spawn'; cmd = (args[2] || '').toLowerCase(); args = args.slice(3); to = NX_WHO[(args[args.length - 1] || '').toLowerCase()]; if (to) args = args.slice(0, -1); else to = 'who'; if (!C.has(cmd)) { errs.push(`${L}: #${cmd} is not a NauticX command`); return; } }
    else if (name === 'on' && args.length >= 2) { trig = /click/.test(args[0].toLowerCase()) ? 'click' : /touch/.test(args[0].toLowerCase()) ? 'touch' : 'spawn'; cmd = (args[1] || '').toLowerCase(); args = args.slice(2); to = 'who'; if (!C.has(cmd)) { errs.push(`${L}: #${cmd} is not a NauticX command`); return; } }
    else {
      const low = args.map(a => a.toLowerCase()), j = low.indexOf('if'), k = low.indexOf('on');
      if (j >= 0 && /touch/.test(low[j + 1] || '')) { trig = 'touch'; args = args.slice(0, j); to = 'who'; }
      else if (k >= 0 && /click/.test(low[k + 1] || '')) { trig = 'click'; args = args.slice(0, k); to = 'who'; }
      const w = NX_WHO[(args[0] || '').toLowerCase().replace(/\s+/g, '_')]; if (w && !['say', 'chat', 'message', 'announce', 'print'].includes(name)) { to = w; args = args.slice(1); }
    }
    if (top) trig = top.trig;
    if (cmd === 'wait' || cmd === 'wait_ms' || cmd === 'wait_m') { const t = cmd === 'wait_ms' ? (parseFloat(args[0]) || 500) / 1000 : cmd === 'wait_m' ? (parseFloat(args[0]) || 1) * 60 : nxSecs(args[0], 1); push(trig, { wait: Math.max(1, Math.round(t * 20)) }); stats.same++; return; }
    if (cmd === 'wait_until' || cmd === 'wait_while') { push(trig, { waitc: args.join(' = '), neg: cmd === 'wait_while' }); stats.same++; return; }
    if (cmd === 'stop' || cmd === 'return' || cmd === 'break') { push(trig, { stop: cmd === 'break' ? 'brk' : 'stop' }); stats.same++; return; }
    const op = nxOp(cmd, args); if (!op) { stats.none++; skipped.push(`${L}: #${cmd} has nothing like it in Minecraft`); return; }
    if (op.o === 'nop' && op.q === 'near') { stats.none++; skipped.push(`${L}: #${cmd} has nothing like it in Minecraft, it is skipped`); return; }
    op.t = to || (trig === 'touch' || trig === 'click' ? 'who' : 'all'); stats[op.q || 'near']++;
    if (op.q === 'near') skipped.push(`${L}: #${cmd} does the nearest thing Minecraft can do`);
    op.L = i + 1; op.n_ = cmd; push(trig, op); flat.push({ trig, op, src: s });
  });
  while (stack.length) { const b = stack.pop(); if (b.isTrig) { b.st.every = b.every; b.st.d = b.d; } if (!stack.length) prog[b.trig].push(b.isTrig ? b.st : b.st); else stack[stack.length - 1].body.push(b.st); }
  // event blocks: their bodies belong to their trigger
  for (const k in prog) prog[k] = prog[k].flatMap(st => st.blk === 'trig' ? (k === 'timer' || k === 'near' || k === 'far' ? [st] : st.body) : [st]);
  const lines = flat; return { lines, errs, skipped, prog, stats };
}
// how many NauticX commands have a Minecraft version (shown in the panel)
async function nxCoverage() {
  const C = await nxCmds(); const r = { same: 0, near: 0, none: 0 };
  for (const name of C.keys()) { if (['if', 'on', 'end', 'else', 'elseif', 'repeat', 'times', 'forever', 'loop', 'while', 'loop_while', 'loop_until', 'unless', 'once', 'once_ever', 'wait', 'wait_ms', 'wait_m', 'wait_until', 'wait_while', 'stop', 'return', 'break', 'line'].includes(name) || NX_TRIG[name]) { r.same++; continue; } const op = nxOp(name, []); if (!op || op.o === 'nop' && op.q === 'near') r.none++; else r[op.q || 'near']++; }
  return r;
}
