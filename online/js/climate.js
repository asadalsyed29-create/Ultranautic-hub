// Seasons, the monsoon, temperatures and global warming/cooling (owner beta: window.NAUTIC_BETA).
// Ideas from the community ideas challenge: a monsoon season with more storms, and temperatures that show how cold and
// hot it is, with the whole planet slowly warming up and cooling down.
//
// Everything comes from the real clock, so every player has the same season and the same climate at the same time.
//   - A Nautic year has five seasons and each one lasts one real day: Spring, Summer, Monsoon, Autumn, Winter.
//   - In the monsoon the air is wet: much more rain cloud, and thunderstorms grow far more often (see wet()).
//   - The temperature where you are comes from the season, the time of day, the land (deserts are hot, snow is cold),
//     how high up you are, and rain. Below freezing, rain falls as snow.
//   - The planet's climate drifts over weeks: a warming spell adds heat everywhere and feeds more storms, a cooling
//     spell takes heat away and makes snow more likely.
// The owner can pin a season or push the climate warmer or cooler from the Admin panel (only on their own device).
const Climate = window.Climate = {
  on: !!window.NAUTIC_BETA,
  DAY: 86400,
  // midnight in Riyadh on 21 Dec 2026, so the first monsoon day is 23 Dec
  EPOCH: Date.UTC(2026, 11, 20, 21) / 1000,
  SEASONS: [
    { name: 'Spring', t: 17, wet: 0.02 },
    { name: 'Summer', t: 29, wet: -0.07 },
    { name: 'Monsoon', t: 26, wet: 0 }, // its rain comes from monsoon() below
    { name: 'Autumn', t: 14, wet: 0.03 },
    { name: 'Winter', t: 0, wet: -0.03 },
  ],
  // how much each kind of land changes the temperature
  LAND: { 0: -1, 1: 2, 3: -1.5, 4: 10, 5: -16, 6: -5, 7: 2, 8: 0, 11: 9, 12: 7, 13: 8, 14: 5, 16: -2, 17: -2, 18: -18, 19: 6, 20: 6 },
  pick: (() => { try { return JSON.parse(localStorage.getItem('nautic.climate') || 'null') || {}; } catch (e) { return {}; } })(),
  unit: (() => { try { return localStorage.getItem('nautic.tempUnit') || 'C'; } catch (e) { return 'C'; } })(),
  save() { try { localStorage.setItem('nautic.climate', JSON.stringify(this.pick)); } catch (e) {} },
  setSeason(i) { this.pick.season = i == null ? null : i; this.save(); this.changed(); },
  setPush(d) { this.pick.push = d || 0; this.save(); this.changed(); },
  setUnit(u) { this.unit = u; try { localStorage.setItem('nautic.tempUnit', u); } catch (e) {} },
  now() { return Date.now() / 1000; },
  ss(a, b, x) { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); },

  // where we are in the year: season number, how far through it (0..1), and the day of the year
  at(t = this.now()) {
    const d = (t - this.EPOCH) / this.DAY, n = this.SEASONS.length;
    if (this.pick.season != null) return { i: this.pick.season, f: 0.5, day: Math.floor(d), pinned: true };
    const k = Math.floor(d), i = ((k % n) + n) % n;
    return { i, f: d - k, day: k };
  },
  season(t) { return this.SEASONS[this.at(t).i]; },
  // a season blends into the next one over its last few hours
  blend(key, t) {
    const a = this.at(t), S = this.SEASONS, n = S.length, cur = S[a.i][key], nxt = S[(a.i + 1) % n][key];
    return a.pinned ? cur : cur + (nxt - cur) * this.ss(0.8, 1, a.f);
  },
  // how strong the monsoon is right now (0..1): it sets in over the first hours and fades at the end of its day
  monsoon(t) {
    const a = this.at(t); if (a.i !== 2) return 0;
    return a.pinned ? 1 : this.ss(0, 0.12, a.f) * (1 - this.ss(0.85, 1, a.f));
  },

  // the planet's climate: how much warmer or cooler than normal, in degrees (slow natural spells over weeks)
  globalAt(t = this.now()) {
    const d = (t - this.EPOCH) / this.DAY;
    return 2.1 * Math.sin(d * 6.2832 / 41 + 0.6) + 0.8 * Math.sin(d * 6.2832 / 11 + 2.1) + 0.25 * Math.sin(d * 6.2832 / 3.3);
  },
  global(t = this.now()) { return this.globalAt(t) + (this.pick.push || 0); },
  // warming or cooling: which way the last day went
  trend(t = this.now()) { return this.globalAt(t) - this.globalAt(t - this.DAY); },

  // the weather map (sky.js weatherAt, 0 clear .. 1 stormy) made wetter or drier by the season and the climate
  wet(w) {
    if (!this.on) return w;
    const now = this.now();
    if (this.woffAt == null || Math.abs(now - this.woffAt) > 2) { const g = this.global(now), m = this.monsoon(now); this.woff = this.blend('wet', now) + 0.3 * m + Math.max(-0.05, Math.min(0.08, g * 0.02)) * (0.4 + m); this.woffAt = now; }
    return Math.max(0, Math.min(1, w + this.woff));
  },
  // the owner changed something: work it all out again now
  changed() { this.woffAt = null; },
  // a number that changes when the clouds should be worked out again
  wetKey() { return this.on ? Math.round(this.wet(0.5) * 40) : 0; },

  // the temperature (°C) at a place. o: { b: land kind, h: height above the sea, dark: 0 day .. 0.72 night, rain: 0..1,
  // inside: in a station/ship/base, cave: in a cave, space: up in space, water: under water, cold: cloud-sea region }
  temp(o) {
    if (o.space) return -270;
    if (o.inside) return 21;
    const base = this.blend('t') + this.global();
    if (o.cave) return 10 + base * 0.15;
    if (o.water) return Math.max(1, base * 0.7 + 5);
    let T = base + (this.LAND[o.b] || 0);
    T -= Math.max(0, o.h || 0) * 0.045;                  // colder higher up
    T += 5 - (o.dark || 0) / 0.72 * 10;                  // warm in the day, cold at night
    T -= (o.rain || 0) * 5;                              // rain cools the air
    if (o.cold) T -= 6;                                  // the floating islands sit high above a sea of cloud
    if (o.hot) T += o.hot;                               // next to lava
    return T;
  },
  // what to show, in the unit the player picked
  fmt(c) { return this.unit === 'F' ? Math.round(c * 9 / 5 + 32) + '°F' : Math.round(c) + '°C'; },
  // a colour for a temperature: deep blue when freezing, white when mild, orange and red when hot
  colour(c) {
    const K = [[-20, [120, 160, 255]], [0, [170, 210, 255]], [15, [235, 240, 235]], [28, [255, 205, 120]], [38, [255, 140, 80]], [48, [255, 90, 70]]];
    if (c <= K[0][0]) return 'rgb(' + K[0][1] + ')';
    for (let k = 1; k < K.length; k++) if (c <= K[k][0]) { const [a0, A] = K[k - 1], [a1, B] = K[k], f = (c - a0) / (a1 - a0); return 'rgb(' + A.map((v, j) => Math.round(v + (B[j] - v) * f)) + ')'; }
    return 'rgb(' + K[K.length - 1][1] + ')';
  },
  feel(c) { return c < -10 ? 'Freezing cold' : c < 0 ? 'Freezing' : c < 8 ? 'Cold' : c < 16 ? 'Cool' : c < 24 ? 'Mild' : c < 31 ? 'Warm' : c < 38 ? 'Hot' : 'Scorching'; },

  // the temperature shown on screen glides towards the real one instead of jumping
  shown: null,
  step(c, dt) { if (this.shown == null || Math.abs(c - this.shown) > 40) this.shown = c; else this.shown += (c - this.shown) * Math.min(1, dt * 0.6); return this.shown; },

  // a line graph of the planet's climate over the last 40 days, for the climate panel
  graph(cv) {
    const W = cv.width, H = cv.height, x = cv.getContext('2d'), now = this.now(), DAYS = 40, push = this.pick.push || 0;
    x.clearRect(0, 0, W, H);
    const top = 5, bot = -5, Y = v => H - 16 - (v - bot) / (top - bot) * (H - 26), X = d => 30 + (d / DAYS) * (W - 38);
    x.font = '11px sans-serif'; x.fillStyle = 'rgba(255,255,255,.55)'; x.strokeStyle = 'rgba(255,255,255,.15)'; x.lineWidth = 1;
    for (const v of [-4, -2, 0, 2, 4]) { x.beginPath(); x.moveTo(30, Y(v) + 0.5); x.lineTo(W - 8, Y(v) + 0.5); x.stroke(); x.fillText((v > 0 ? '+' : '') + v + '°', 2, Y(v) + 4); }
    x.fillText(DAYS + ' days ago', 30, H - 2); x.fillText('now', W - 30, H - 2);
    // the line, coloured warm above normal and cool below
    for (let k = 0; k < DAYS * 4; k++) {
      const d0 = k / 4, d1 = (k + 1) / 4, v0 = this.globalAt(now - (DAYS - d0) * this.DAY) + push, v1 = this.globalAt(now - (DAYS - d1) * this.DAY) + push;
      x.strokeStyle = (v0 + v1) / 2 > 0 ? '#ff9a5a' : '#7fb8ff'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(X(d0), Y(v0)); x.lineTo(X(d1), Y(v1)); x.stroke();
    }
    x.fillStyle = '#fff'; x.beginPath(); x.arc(X(DAYS), Y(this.global(now)), 3.5, 0, 6.2832); x.fill();
  },
};
