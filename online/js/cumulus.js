// Cumulus from the Storm Band Rework: a black fair-weather cloud in two halves who floats near where you start,
// talks (out loud, with the phone's own voice) and gives you a quest: find the puffs the wind blew onto the mountain tops.
// For everyone since v7.7.8 (window.NAUTIC_NEW).
const CU_PROF = [[-4.5,0.87,0.75],[-4.43,1.1,0.12],[-4.36,1.21,0.02],[-4.29,1.29,0.0],[-4.22,1.35,0.0],[-4.14,1.54,0.0],[-4.07,1.65,0.0],[-4.0,1.72,0.0],[-3.93,1.77,0.0],[-3.86,1.8,0.0],[-3.79,1.84,0.0],[-3.72,1.86,0.0],[-3.65,1.9,0.0],[-3.58,2.0,0.0],[-3.5,2.08,0.0],[-3.43,2.12,0.0],[-3.36,2.15,0.0],[-3.29,2.17,0.0],[-3.22,2.18,0.0],[-3.15,2.24,0.0],[-3.08,2.34,0.0],[-3.01,2.41,0.0],[-2.93,2.47,0.0],[-2.86,2.5,0.0],[-2.79,2.54,0.0],[-2.72,2.56,0.0],[-2.65,2.57,0.0],[-2.58,2.58,0.0],[-2.51,2.58,0.0],[-2.44,2.57,0.0],[-2.37,2.56,0.0],[-2.29,2.54,0.0],[-2.22,2.55,0.0],[-2.15,2.57,0.0],[-2.08,2.58,0.0],[-2.01,2.62,0.0],[-1.94,2.67,0.0],[-1.87,2.86,0.0],[-1.8,2.95,0.0],[-1.73,3.02,0.0],[-1.65,3.08,0.0],[-1.58,3.12,0.0],[-1.51,3.14,0.0],[-1.44,3.17,0.0],[-1.37,3.18,0.0],[-1.3,3.25,0.0],[-1.23,3.32,0.0],[-1.16,3.37,0.0],[-1.08,3.4,0.0],[-1.01,3.43,0.0],[-0.94,3.45,0.0],[-0.87,3.45,0.0],[-0.8,3.45,0.0],[-0.73,3.44,0.0],[-0.66,3.42,0.0],[-0.59,3.45,0.0],[-0.52,3.49,0.0],[-0.44,3.51,0.0],[-0.37,3.53,0.0],[-0.3,3.55,0.0],[-0.23,3.59,0.0],[-0.16,3.62,0.0],[-0.09,3.64,0.0],[-0.02,3.65,0.0],[0.05,3.64,0.0],[0.12,3.63,0.0],[0.2,3.59,0.0],[0.27,3.6,0.0],[0.34,3.63,0.0],[0.41,3.65,0.0],[0.48,3.68,0.0],[0.55,3.68,0.0],[0.62,3.68,0.0],[0.69,3.66,0.0],[0.76,3.65,0.0],[0.84,3.63,0.0],[0.91,3.59,0.0],[0.98,3.55,0.0],[1.05,3.49,0.0],[1.12,3.4,0.0],[1.19,3.32,0.0],[1.26,3.3,0.0],[1.33,3.27,0.0],[1.41,3.24,0.0],[1.48,3.19,0.0],[1.55,3.13,0.0],[1.62,3.04,0.0],[1.69,2.96,0.0],[1.76,2.93,0.0],[1.83,2.88,0.0],[1.9,2.82,0.0],[1.97,2.74,0.0],[2.05,2.61,0.0],[2.12,2.54,0.0],[2.19,2.44,0.0],[2.26,2.29,0.0],[2.33,2.22,0.0],[2.4,2.22,0.0],[2.47,2.22,0.0],[2.54,2.25,0.0],[2.61,2.28,0.0],[2.69,2.3,0.0],[2.76,2.31,0.0],[2.83,2.31,0.0],[2.9,2.31,0.0],[2.97,2.3,0.0],[3.04,2.28,0.0],[3.11,2.25,0.0],[3.18,2.22,0.0],[3.25,2.17,0.0],[3.33,2.11,0.0],[3.4,2.04,0.0],[3.47,1.93,0.0],[3.54,1.9,0.0],[3.61,1.87,0.0],[3.68,1.84,0.0],[3.75,1.79,0.0],[3.82,1.73,0.0],[3.9,1.65,0.0],[3.97,1.51,0.0],[4.04,1.33,0.0],[4.11,1.29,0.0],[4.18,1.25,0.0],[4.25,1.17,0.0],[4.32,1.06,0.04],[4.39,0.75,0.12],[4.46,0.62,0.24]];
var Cumulus = window.Cumulus = {
  on: false, p: null, yaw: 0, a: 0, aV: 0, aT: 0, sep: 0, sepV: 0, sepT: 0, bob: 0, talking: false, lines: null, li: 0, near: false, puffs: [], regionKey: null,
  // [number of the recording in voice/cumulus/, words]
  LINES: {
    meet: [[1, "Oh! Hi. I'm Cumulus. Fair-weather cloud."], [2, "No rain. No thunder. Just a sunny day."], [3, "Every storm starts out as a cumulus, you know. That's why I'm in the band."],
      [4, "But there's a problem. The wind blew my puffs right off me, and they landed on the tops of the mountains."], [5, "Could you bring five of them back? Take the elevators up and look at the very top."]],
    ask: [[6, "So, will you look for my puffs?"]], yes: [[7, "Thank you! Look on the very tops of the mountains. I'll wait right here."]],
    going: n => [n === 0 ? [8, "No puffs yet? They're up on the mountain tops. Ride the shooting elevators, then go up to the top."] : [8 + n, "You've found " + ['one', 'two', 'three', 'four'][n - 1] + " of my puffs. " + ['Four', 'Three', 'Two', 'One'][n - 1] + " to go."],
      [13, "They're small and black, like me. A bit shy, too. Look on the highest ground."]],
    done: [[14, "That's all five! I feel whole again."], [15, "Thank you. I put some coins in your bag."], [16, "And if you ever see a cumulus that keeps growing taller and taller... maybe get inside."]],
    chat: [[[17, "Nice weather today. I might have something to do with that."]], [[18, "Congestus keeps telling me to grow up. I like being small."]], [[19, "Have you seen the giant spires? I float round them sometimes. The view is great."]],
      [[20, "When the band plays, I split in half on every note. It tickles."]], [[21, "The lightning out there? Not me. I'm the friendly one."]]],
    // things you can ask him (beta: the one about the band's new home is only for those who can go there)
    open: [[[29, "Sure. What do you want to know?"]], [[30, "Ask away. I'm a very open cloud."]]],
    qs: [
      { q: 'Who are you?', a: [[22, "I'm Cumulus. The smallest cloud in the Storm Band. Also the fluffiest. Nobody argues about that."]] },
      { q: "What's the Storm Band?", a: [[23, "We're a band of storms. Congestus, Supercell, Hailstorm, Ball Lightning, Pi Storm, and me. We play songs. Loud ones, mostly. Not mine, though."]] },
      { q: 'Why are you black?', a: [[24, "I'm not really black. I'm a cutout. It's a style thing. Very artistic."]] },
      { q: 'Can you make rain?', a: [[25, "Me? No. I'm too small. If I tried really hard, maybe one drop. It would be a very sad drop."]] },
      { q: 'Where is the rest of the band?', a: [[26, "Most of them went to Lorinix. A planet made of floating islands. You need a pass from Tobin, the balloon man. His balloon is tied up next to the main plaza."]], beta: true },
      { q: 'Any tips?', a: [[27, "Shooting elevators are faster than climbing. And if the sky turns dark green, go inside. Trust me."]] },
      { q: 'What happens when you grow up?', a: [[28, "I become Congestus. Then maybe a big thunderstorm. But I'd rather stay like this. Small clouds have more fun."]] },
      { q: 'Are you scared of anything?', a: [[31, "The sun at noon. It shrinks me. And dry air. Dry air is the worst."]] },
      { q: "What's your favourite place?", a: [[32, "The top of a cloud spire. Up there, everyone else is below me for once."]] },
      { q: 'Do you have friends?', a: [[33, "The whole band. And you, now. You count. I decided."]] },
      { q: 'What do you eat?', a: [[34, "Water vapour. Warm, rising, fresh. Breakfast is my favourite. The morning sun makes it just right."]] },
      { q: 'Where do clouds come from?', a: [[35, "Warm air goes up, it cools down, and the water in it turns into tiny drops. Lots of tiny drops. That's me."]] },
      { q: 'Do you ever sleep?', a: [[36, "At night I go flat and quiet. Some people call that fog. I call it a nap."]] },
      { q: "What's the scariest storm you know?", a: [[37, "Supercell. Don't tell him I said that. He'd be too pleased."]] },
      { q: 'Can I hug you?', a: [[38, "You'd go straight through me. But it's the thought that counts. Consider me hugged."]] },
    ],
  },
  st() { try { return JSON.parse(localStorage.getItem('nautic.cu') || '{}'); } catch (e) { return {}; } },
  save(s) { try { localStorage.setItem('nautic.cu', JSON.stringify(s)); } catch (e) {} },
  init(h) {
    this.h = h; this.on = !!window.NAUTIC_NEW; if (!this.on) return;
    if (typeof QUESTS !== 'undefined' && !QUESTS.find(q => q.id === 'cumulus')) QUESTS.push({ id: 'cumulus', name: "Cumulus's lost puffs", desc: 'Find 5 cloud puffs on the mountain tops for Cumulus', stat: 'cuPuffs', goal: 5, coins: 150 });
    this.tBtn = Talk.asker('Talk to Cumulus', () => this.talk());
    // who he is in the talking box: his own cutout as the picture, his own recorded voice
    this.who = { name: 'Cumulus', title: 'Storm Band', voice: n => 'voice/cumulus/' + String(n).padStart(2, '0') + '.mp3?kal3', ttsVoice: /microsoft david|david|daniel|en-us-x-iom|en-gb-x-rjs/i, pitch: 0.95,
      draw: (g, S) => { const k = S * 0.095, ox = S / 2, oy = S * 0.7; g.fillStyle = '#151515'; g.beginPath(); g.moveTo(ox + CU_PROF[0][0] * k, oy - CU_PROF[0][2] * k); for (const q of CU_PROF) g.lineTo(ox + q[0] * k, oy - q[1] * k); for (let i = CU_PROF.length - 1; i >= 0; i--) g.lineTo(ox + CU_PROF[i][0] * k, oy - CU_PROF[i][2] * k); g.closePath(); g.fill(); } };
  },
  // ---------- his look: flat, 2D, exactly the black cutout from the Storm Band Rework (traced from its picture) ----------
  // two halves that meet at x = 0; each is drawn as thin upright strips following the scalloped top edge, both sides
  model(gl) {
    const half = side => {
      const mb = new MeshBuilder(), col = [0.067, 0.067, 0.067, 1], pts = CU_PROF.filter(q => side < 0 ? q[0] <= 0.04 : q[0] >= -0.04);
      const q2 = (a, b, c, d) => { mb.quad(a, b, c, d, col, true); mb.quad(a, d, c, b, col, true); };
      for (let k = 0; k + 1 < pts.length; k++) { const [x0, t0, b0] = pts[k], [x1, t1, b1] = pts[k + 1]; q2([x0, b0, 0], [x1, b1, 0], [x1, t1, 0], [x0, t0, 0]); }
      // the inner edge, only seen when he splits: round bumps like the rest of him
      const top = side < 0 ? pts[pts.length - 1][1] : pts[0][1];
      for (let k = 0; k < 4; k++) { const cy = 0.32 + k * (top - 0.5) / 3.4, r = 0.34, cx = side < 0 ? -r * 0.55 : r * 0.55, n = 14;
        for (let j = 0; j < n; j++) { const a0 = j / n * 6.2832, a1 = (j + 1) / n * 6.2832, A = [cx, cy, 0], B = [cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, 0], C2 = [cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, 0]; mb.tri(A, B, C2, col, true); mb.tri(A, C2, B, col, true); } }
      return mb.build(gl);
    };
    return [half(-1), half(1)];
  },
  // ---------- each frame ----------
  tick(G, dt, now) {
    if (!this.on || !G || !G.game || G.game.realm || G.game.cave || G.region === 'lorinix') { this.show(false); return; }
    const T = G.game.T, key = (G.region || 'berekor');
    if (this.regionKey !== key || !this.p) {
      this.regionKey = key; const x = 14, z = 20; this.p = [x, Math.max(T.ground(x, z), typeof SEA === 'number' ? SEA : 0) + 1.6, z];
      this.puffs = []; this.puffsAt = now;
    }
    if (!this.puffs.length && now - (this.puffsAt || 0) > 1500) { this.puffsAt = now; this.findPuffs(G); }
    const me = G.body.p, d = Math.hypot(me[0] - this.p[0], me[2] - this.p[2], me[1] - this.p[1]);
    // turn to face you, bob, and the springy halves
        this.bob += dt;
    const k = 120, c = 11; this.sepV += (-(this.sep - this.sepT) * k - this.sepV * c) * dt; this.sep += this.sepV * dt; this.aV += (-(this.a - this.aT) * k - this.aV * c) * dt; this.a += this.aV * dt;
    if (this.wordAt && now - this.wordAt > 600) { this.wordAt = 0; this.together(); }
    this.near = d < 14; this.show(this.near && !this.talking);
    if (this.talking && d > 26) this.close();
    // the puffs: picked up when you touch them
    const s = this.st();
    if (s.q && !s.done) for (const pf of this.puffs) if (!pf.got && Math.hypot(me[0] - pf.p[0], me[1] - pf.p[1], me[2] - pf.p[2]) < 4.5) {
      pf.got = true; const h = this.h; if (h.prog.mark('cuPuffs', pf.id)) { const n = Math.min(5, h.prog.count('cuPuffs')); h.Sound.play('pickup'); h.toast(n < 5 ? "Cumulus's puff! " + n + ' of 5' : 'All 5 puffs! Go back to Cumulus', 2500); h.prog.save && h.prog.save(); h.questCheck(); if (n >= 5) { s.done = true; this.save(s); } }
    }
  },
  findPuffs(G) {
    const got = (this.h.prog.sets && this.h.prog.sets.cuPuffs) || {};
    for (const L of G.game.landmarks || []) for (const sp of (L && L.spots) || []) if (sp.kind === 'summit') { const id = (this.regionKey + ':' + L.key).slice(0, 60); this.puffs.push({ id, p: [sp.p[0] + 3, sp.p[1] + 2.5, sp.p[2] - 3], got: !!got[id] }); }
  },
  show(v) { if (!this.tBtn) return; const want = v ? '' : 'none'; if (this.tBtn.style.display !== want) this.tBtn.style.display = want; },
  // ---------- drawing (called from the game's render) ----------
  draw(game, G, vis) {
    if (!this.on || !this.p || game.realm || game.cave || game.region === 'lorinix') return;
    if (!this.mesh) this.mesh = this.model(game.gfx);
    const e = game.cam.eye, face = (p) => Math.atan2(e[0] - p[0], e[2] - p[2]);
    G.mat(0, 0, 0); G.tex(0);
    const place = (P, yaw, sc, sep, orb, squash) => {
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cx0 = 0, cy0 = 0.9;
      for (const [i, m] of this.mesh.entries()) {
        const sd = i ? 1 : -1, ox = sd * sep * 1.3, oy = 0, ro = sd > 0 ? orb : orb, lx = cx0 + ox * Math.cos(ro) - oy * Math.sin(ro), ly = cy0 + ox * Math.sin(ro) + oy * Math.cos(ro) - cy0;
        const tilt = -sd * sep * 0.22; // the halves lean outwards as they come apart, like the band video
        const wp = [P[0] + lx * sc * cy, P[1] + ly * sc, P[2] - lx * sc * sy];
        const M = M4.model(wp, M4.mul3(M4.rotY(yaw), M4.rotZ(tilt)), sc); if (squash) { M[0] *= 1 + squash; M[1] *= 1 + squash; M[2] *= 1 + squash; M[4] *= 1 - squash; M[5] *= 1 - squash; M[6] *= 1 - squash; }
        G.draw(m, M);
      }
    };
    if (vis(this.p[0], this.p[2], 500, 8)) { const y = this.p[1] + Math.sin(this.bob * 1.6) * 0.3, sq = Math.sin(this.bob * 3.2) * 0.02 + Math.min(0.25, Math.max(-0.2, -this.sepV * 0.04)); place([this.p[0], y, this.p[2]], face(this.p), 0.62, Math.max(0, this.sep), this.a, sq); }
    // his lost puffs: little black clouds bobbing on the mountain tops
    const s = this.st(); if (!s.q || s.done || !this.puffs.length) return;
    for (const pf of this.puffs) if (!pf.got && vis(pf.p[0], pf.p[2], 1800, 10)) { const t = this.bob + pf.p[0] * 0.01; place([pf.p[0], pf.p[1] + Math.sin(t * 2) * 0.4, pf.p[2]], face(pf.p), 0.22, 0, 0, Math.sin(t * 3) * 0.05); }
  },
  // ---------- talking (the shared talking box, js/talk.js) ----------
  talk() {
    const s = this.st(), prog = this.h.prog, bye = { t: 'Bye', f: () => Talk.close(), alt: true };
    // questions: three you haven't asked yet each time, then the next three
    const ask = (first) => { const all = this.LINES.qs.filter(q => !q.beta || window.NAUTIC_BETA || window.NAUTIC_LOR); this.qi = this.qi || 0; const pick = []; for (let k = 0; k < 3; k++) pick.push(all[(this.qi + k) % all.length]);
      const ch = pick.map(q => ({ t: q.q, f: () => { this.qi = (all.indexOf(q) + 1) % all.length; Talk.say(this.who, q.a, [{ t: 'Ask something else', f: () => ask(false) }, bye], () => this.close()); } }));
      ch.push({ t: 'Other questions', alt: true, f: () => { this.qi = (this.qi + 3) % all.length; ask(false); } }, bye);
      const o = this.LINES.open; Talk.say(this.who, first ? o[Math.floor(Math.random() * o.length)] : o[0], ch, () => this.close()); };
    const qBtn = { t: 'Ask him something', f: () => ask(true) };
    const offer = [{ t: "I'll find them", f: () => { const s = this.st(); s.q = true; this.save(s); Talk.say(this.who, this.LINES.yes, [qBtn, bye], () => this.close()); } }, qBtn, { t: 'Not now', f: () => Talk.close(), alt: true }];
    const chat = () => { const c = this.LINES.chat, i = (this.ci = ((this.ci ?? Math.floor(Math.random() * c.length)) + 1) % c.length); Talk.say(this.who, c[i], [{ t: 'Tell me more', f: chat }, qBtn, bye], () => this.close()); };
    let lines, ch = [qBtn, bye];
    if (!s.met) { lines = this.LINES.meet; ch = offer; }
    else if (!s.q) { lines = this.LINES.ask; ch = offer; }
    else if (!s.done && prog.count('cuPuffs') < 5) lines = this.LINES.going(Math.min(5, prog.count('cuPuffs')));
    else if (!s.thanked) { lines = this.LINES.done; s.thanked = true; s.done = true; this.save(s); ch = [{ t: 'Chat', f: chat }, qBtn, bye]; }
    else { s.met = true; this.save(s); this.talking = true; this.show(false); chat(); return; }
    s.met = true; this.save(s);
    this.talking = true; this.show(false); Talk.say(this.who, lines, ch, () => this.close());
  },
  close() { if (Talk.on && Talk.who === this.who) { Talk.close(); return; } this.talking = false; this.together(); },
};
