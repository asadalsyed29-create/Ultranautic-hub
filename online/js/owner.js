// Owner powers: the things only the owner (Outernautica) can do, and how everyone's screen shows them.
// The rules and network messages are in app.js (adminCommand); this file draws the events and the boss.

const OWNER_SIZES = { tiny: ['Tiny', 0.45], normal: ['Normal', 1], big: ['Big', 1.8], giant: ['Giant', 3.2] };
const OWNER_SPEEDS = { slow: ['Slow', 0.45], normal: ['Normal', 1], fast: ['Fast', 2], rocket: ['Super fast', 3.5] };
const OWNER_GRAVS = { normal: ['Normal', 1], low: ['Low', 0.4], moon: ['Moon', 0.17], none: ['None', 0.03] };
const OWNER_EVENTS = { meteors: ['Meteor shower', 60], aurora: ['Aurora night', 90], storm: ['Rolling storm', 120], fireworks: ['Fireworks show', 45], here: ['Owner is here', 9], photo: ['Group photo', 7] };
// the group photo: 3-2-1, then the picture is taken this many seconds after it starts
const PHOTO_AT = 4.2;
// no limit on how much the owner can spawn; above these numbers the Admin panel warns first
const OWNER_SPAWN_WARN = 1000, OWNER_CLOUD_WARN = 100;
const OWNER_TITLE_COLS = ['#ffd27a', '#ff7a6a', '#7ad6ff', '#9dff8a', '#d8a8ff', '#ffffff'];
// creatures the owner can turn into, or spawn as a boss
const ownerCreatures = () => Object.keys(CREATURES).filter(k => !CREATURES[k].like && !CREATURES[k].swim);

// one player's owner settings, as sent by the world keeper. Looks (title, morph, invisible, gold chat) only count for the owner
function cleanOw(o, admin) {
  o = o && typeof o === 'object' ? o : {};
  const sz = OWNER_SIZES[o.sz] ? o.sz : 'normal', sp = OWNER_SPEEDS[o.sp] ? o.sp : 'normal';
  const out = { sz, sp };
  if (admin) {
    out.inv = !!o.inv; out.gold = !!o.gold;
    out.ti = typeof o.ti === 'string' ? o.ti.replace(/[<>]/g, '').slice(0, 24) : '';
    out.tc = OWNER_TITLE_COLS.includes(o.tc) ? o.tc : OWNER_TITLE_COLS[0];
    out.mo = typeof o.mo === 'string' && CREATURES[o.mo] && !CREATURES[o.mo].like ? o.mo : '';
  }
  return out;
}
// the whole server's owner settings
function cleanSrvOw(o) {
  o = o && typeof o === 'object' ? o : {};
  const isle = {};
  if (o.isle && typeof o.isle === 'object') for (const [k, v] of Object.entries(o.isle).slice(0, 80)) if (typeof k === 'string' && k.length < 60 && ['clear', 'cloudy', 'rain', 'storm'].includes(v)) isle[k] = v;
  const cd = o.cd && isFinite(o.cd.end) ? { end: +o.cd.end, t: typeof o.cd.t === 'string' ? o.cd.t.replace(/[<>]/g, '').slice(0, 40) : '' } : null;
  return { grav: OWNER_GRAVS[o.grav] ? o.grav : 'normal', tf: isFinite(o.tf) && o.tf !== null ? Math.max(0, Math.min(1, +o.tf)) : null, lock: !!o.lock, isle, cd, wz: cleanWz(o.wz) };
}
const OWNER_WX = ['clear', 'cloudy', 'rain', 'storm'];
// weather for one area anywhere: a circle with its own weather
function cleanWz(L) {
  const out = []; if (!Array.isArray(L)) return out;
  for (const z of L.slice(0, 40)) { if (!z || ![z.x, z.z, z.r].every(v => typeof v === 'number' && isFinite(v)) || !OWNER_WX.includes(z.m)) continue; out.push({ x: Math.round(z.x), z: Math.round(z.z), r: Math.max(20, Math.min(4000, Math.round(z.r))), m: z.m }); }
  return out;
}

class OwnerScene {
  constructor(game) { this.game = game; this.ev = []; this.boss = null; this.shown = null; this.sky = new Particles(); } // sky: the events' own particles, drawn with a thin fog so the phones' near view doesn't hide them
  // an event everyone sees: kind, where it is centred, and when it started (world seconds)
  start(kind, at, t0) { if (!OWNER_EVENTS[kind]) return; if (kind === 'here') ownerBanner('Outernautica, the owner, is here!', 'discover'); if (kind === 'photo') ownerBanner('Group photo! Look at the owner', 'click'); for (const e of this.ev) if (e.kind === kind) this.drop(e); this.ev = this.ev.filter(e => e.kind !== kind); this.ev.push({ kind, at: [...at], t0, acc: 0, wave: 0 }); }
  stop(kind) { for (const e of this.ev) if (!kind || e.kind === kind) e.dead = true; }
  drop(e) { if (e.cl) { const L = this.game.extraClouds || [], i = L.indexOf(e.cl); if (i >= 0) L.splice(i, 1); e.cl = null; } }
  active(kind) { return this.ev.some(e => e.kind === kind); }
  update(dt, me, wt) {
    const fx = this.sky; fx.update(dt); this.wt = wt;
    for (const e of this.ev) if (wt - e.t0 >= OWNER_EVENTS[e.kind][1] || e.dead) this.drop(e);
    this.ev = this.ev.filter(e => wt - e.t0 < OWNER_EVENTS[e.kind][1] && !e.dead);
    const c = me.p;
    for (const e of this.ev) {
      e.acc += dt;
      if (e.kind === 'meteors') { // bright streaks falling at an angle, with a glowing tail and a flash where they land far away
        while (e.acc > 0.18) { e.acc -= 0.18;
          const a = Math.random() * 6.283, d = 70 + Math.random() * 110, h = 55 + Math.random() * 45, p = [c[0] + Math.cos(a) * d, c[1] + h, c[2] + Math.sin(a) * d];
          const v = [-35 - Math.random() * 25, -55 - Math.random() * 25, 18 - Math.random() * 36], warm = Math.random() < 0.5;
          for (let k = 0; k < 14; k++) fx.emit([p[0] - v[0] * k * 0.012, p[1] - v[1] * k * 0.012, p[2] - v[2] * k * 0.012], { v, life: 1.6, size: 2.6 - k * 0.14, col: k < 2 ? [1, 1, 0.95] : warm ? [1, 0.62 - k * 0.02, 0.25] : [0.6, 0.85, 1], a: 1 - k * 0.06, drag: 0, shrink: true, shape: 0 });
        }
      } else if (e.kind === 'aurora') { // soft green and violet curtains, high up, slowly waving
        while (e.acc > 0.05) { e.acc -= 0.05;
          const s = Math.random(), x = c[0] - 260 + s * 520, z = c[2] - 180 + Math.sin(s * 9 + wt * 0.15) * 70, y = c[1] + 50 + Math.random() * 35;
          const top = Math.random() < 0.35;
          fx.emit([x, y + (top ? 40 : 0), z], { v: [0, 6 + Math.random() * 4, 0], life: 4, size: 9 + Math.random() * 7, col: top ? [0.62, 0.38, 1] : [0.3, 1, 0.62], a: 0.32, drag: 0.2, grow: 0.4, wob: 0.6, shape: 20 });
        }
      } else if (e.kind === 'storm') { // a supercell that rolls across the map, the same place on every screen
        const g = this.game, L = g.extraClouds || (g.extraClouds = []), k = (wt - e.t0) / OWNER_EVENTS.storm[1];
        if (!e.cl && g.cloudM && g.cloudM.supercell) { e.cl = { kind: 'supercell', v: 0, x: 0, y: 200, z: e.at[2] - 60, s: 1.25, rot: 0, ph: 1.3, puffs: g.cloudM.supercell[0], own: 1 }; L.push(e.cl); }
        if (e.cl) e.cl.x = e.at[0] - 1500 + k * 3000;
        if (e.cl && Math.random() < dt * 0.35 && Math.hypot(e.cl.x - c[0], e.cl.z - c[2]) < 900) { g.flash = 1; setTimeout(() => window.Sound && Sound.play('thunder'), 700); }
      } else if (e.kind === 'here') { // a gold sparkle fountain and rings round where the owner arrived
        while (e.acc > 0.06) { e.acc -= 0.06; const a = Math.random() * 6.283, r = 1.5 + Math.random() * 2.5;
          fx.emit([e.at[0] + Math.cos(a) * r, e.at[1] + 0.2, e.at[2] + Math.sin(a) * r], { v: [Math.cos(a) * 0.6, 4 + Math.random() * 4, Math.sin(a) * 0.6], life: 2.2, size: 0.35, col: Math.random() < 0.7 ? [1, 0.82, 0.35] : [1, 1, 0.9], grav: 1.2, drag: 0.4, shrink: true, shape: 26 }); }
      } else if (e.kind === 'photo') { // the camera flash, and the owner's screen takes the picture
        const k = wt - e.t0; if (k >= PHOTO_AT && !e.shot) { e.shot = true; if (window.Sound) Sound.play('click'); if (!(this.onShot && this.onShot(e))) this.game.flash = 1; } // the owner's screen flashes after the picture, not in it
      } else if (e.kind === 'fireworks') { // shells shot up from around the players that burst into colours
        while (e.acc > 0.45) { e.acc -= 0.45;
          const a = Math.random() * 6.283, d = 30 + Math.random() * 35, p = [c[0] + Math.cos(a) * d, c[1] + 14 + Math.random() * 14, c[2] + Math.sin(a) * d];
          const sets = [['#ff5a5a', '#ffd27a'], ['#5ad6ff', '#ffffff'], ['#9dff8a', '#ffe27a'], ['#d8a8ff', '#ff8ad8'], ['#ffb04a', '#ff5a5a']], cols = sets[Math.floor(Math.random() * sets.length)];
          fx.burst(p, 110, { cols, speed: 15, life: 2.1, size: 1.5, grav: 0.35, drag: 1.1, shrink: true, up: 1, shape: 20 });
          fx.burst(p, 30, { col: [1, 1, 0.9], speed: 5, life: 0.5, size: 2.2, drag: 2, shrink: true, shape: 20 });
          this.game.flash = Math.max(this.game.flash || 0, 0.08);
          if (window.Sound) Sound.play('boost');
        }
      }
    }
    if (this.boss) { const B = this.boss; for (let i = 0; i < 3; i++) B.p[i] += (B.tp[i] - B.p[i]) * Math.min(1, dt * 5); B.walk = (B.walk || 0) + dt * 4; if (B.hitT > 0) B.hitT -= dt; }
  }
  draw(G, t) {
    const B = this.boss; if (!B || !CREATURES[B.type]) return;
    G.mat(1, 0.35, 0.45);
    const st = { t: t, walk: B.walk || 0, mv: 1, blink: (t * 0.37) % 4 < 0.13 ? 0.1 : 1, hop: 0, hopv: 1, seed: 3, graze: 0, calm: 0, flap: 10 };
    drawRig(G, this.game.creatureFor(B.type), M4.model(B.p, M4.rotY(-(B.yaw || 0)), B.s * (B.hitT > 0 ? 1.06 : 1)), st, true);
  }
  overlay(g, project, now) {
    if (this.gizmo) this.gizmo(g, project);
    for (const e of this.ev) if (e.kind === 'photo' && this.wt != null) { const k = this.wt - e.t0, n = Math.ceil(PHOTO_AT - k);
      if (n >= 1 && n <= 3) { const W = g.canvas.clientWidth || g.canvas.width, f = 1 - ((PHOTO_AT - k) % 1); g.save(); g.globalAlpha = 0.35 + 0.65 * (1 - f); g.font = '900 ' + Math.round(70 + f * 30) + 'px system-ui'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = 'rgba(60,35,0,.8)'; g.strokeText(String(n), W / 2, 130); g.fillStyle = '#ffd27a'; g.fillText(String(n), W / 2, 130); g.restore(); } }
    const B = this.boss;
    if (B) { // the boss health bar, above it
      const s = project(B.p[0], B.p[1] + B.s * 1.6 + 2, B.p[2]);
      if (s && s[2] < 260) { const w = 160, k = Math.max(0, B.hp / B.max); g.save(); g.translate(s[0], s[1]);
        g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(-w / 2 - 3, -6, w + 6, 30); g.fillStyle = '#3a1010'; g.fillRect(-w / 2, 8, w, 10); g.fillStyle = k > 0.3 ? '#e8433a' : '#ff8a3a'; g.fillRect(-w / 2, 8, w * k, 10);
        g.fillStyle = '#fff'; g.font = '700 12px system-ui'; g.textAlign = 'center'; g.fillText('Boss: ' + B.name + '  ' + Math.ceil(B.hp) + '/' + B.max, 0, 4); g.restore(); }
    }
  }
}

// a big gold banner across the top of the screen, with a sound (the owner arriving, a group photo)
function ownerBanner(text, sound) {
  if (typeof document === 'undefined') return; let el = document.getElementById('ownerBanner');
  if (!el) { el = document.createElement('div'); el.id = 'ownerBanner'; el.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%) scale(.6);opacity:0;z-index:60;padding:10px 26px;border-radius:14px;background:linear-gradient(#ffe7a3,#f2b93b);color:#4a2c00;font:900 20px system-ui;border:2px solid #a8720f;box-shadow:0 4px 18px rgba(0,0,0,.35);transition:transform .35s cubic-bezier(.2,1.6,.4,1),opacity .35s;pointer-events:none;white-space:nowrap;text-align:center'; document.body.appendChild(el); }
  el.textContent = '\u2605 ' + text + ' \u2605'; requestAnimationFrame(() => { el.style.opacity = '1'; el.style.transform = 'translateX(-50%) scale(1)'; });
  clearTimeout(el._t); el._t = setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateX(-50%) scale(.6)'; }, 4200);
  if (sound && window.Sound) try { Sound.play(sound); } catch (e) {}
}
