// Space Fruit Garden drinks: the Fruit Blender on the middle island turns 1 to 3 picked fruits into a smoothie.
// What it does comes from the space kinds in the fruits (a Lunar fruit makes you float, a Comet fruit makes you fast...).
// A drink is kept as an id: its effects and its colour, "float.fast~a4c860".
const Drinks = (() => {
  const FX = {
    float: { adj: 'Floaty', what: 'Low gravity' },
    glow: { adj: 'Glowing', what: 'You glow' },
    fast: { adj: 'Zoomy', what: 'Faster rolling' },
    jump: { adj: 'Springy', what: 'Super jumps' },
    tiny: { adj: 'Shrinking', what: 'You shrink' },
    big: { adj: 'Growing', what: 'You grow big' },
    bouncy: { adj: 'Bouncy', what: 'You bounce' },
    rainbow: { adj: 'Rainbow', what: 'Rainbow colours' },
    slippery: { adj: 'Slippery', what: 'Slippery like ice' }
  };
  const NAMES = Object.keys(FX), TIME = 60; // seconds a drink lasts
  // space kind (by index in Seeds.K) -> effect
  const BY_KIND = {
    Lunar: 'float', Gravity: 'float', Orbit: 'float', Nebula: 'float',
    Solar: 'glow', Nova: 'glow', Uranium: 'glow', Pulsar: 'glow', Quasar: 'glow',
    Comet: 'fast', Meteor: 'fast', Ion: 'fast', Ember: 'fast',
    Zenith: 'jump', Tentacle: 'jump',
    Void: 'tiny', Eclipse: 'tiny', Eyeball: 'tiny', Blinking: 'tiny',
    Furry: 'big', Toothy: 'big',
    Heartbeat: 'bouncy', Veined: 'bouncy',
    Prism: 'rainbow', Aurora: 'rainbow',
    Ice: 'slippery',
    Golden: 'glow', Ghost: 'float', Crystal: 'slippery', Galaxy: 'rainbow', Starheart: 'jump'
  };
  const kindFx = i => BY_KIND[Seeds.K[i][0]] || 'float';
  // how much of each space kind is in a seed (every part of a mix counts the same)
  function kinds(key, w, m) { if (Seeds.isBase(key)) { const i = Math.floor(+key / Seeds.F.length); w[i] = (w[i] || 0) + m; return w; } const kids = Seeds.children(key); for (const k of kids) kinds(k, w, m / kids.length); return w; }
  // the drink 1 to 3 fruits make
  function blend(keys) {
    if (!keys.length) return null;
    const w = {}; for (const k of keys) kinds(k, w, 1);
    const fx = {}; for (const i in w) { const e = kindFx(+i); fx[e] = (fx[e] || 0) + w[i]; }
    let L = Object.entries(fx).sort((a, b) => b[1] - a[1] || NAMES.indexOf(a[0]) - NAMES.indexOf(b[0]));
    if (L[0][0] === 'big' || L[0][0] === 'tiny') L = L.filter(e => e[0] === L[0][0] || (e[0] !== 'big' && e[0] !== 'tiny'));
    const tot = keys.length, out = [L[0][0]]; if (L[1] && L[1][1] >= tot * 0.2) out.push(L[1][0]);
    let r = 0, g = 0, b = 0; for (const k of keys) { const p = Seeds.fruit(k).pal[0]; r += p[0]; g += p[1]; b += p[2]; }
    r /= keys.length; g /= keys.length; b /= keys.length;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), mid = (mx + mn) / 2; // a little juicier than the skins
    const sat = c => Math.max(0, Math.min(255, Math.round(mid + (c - mid) * 1.25 + 10)));
    return id(out, [sat(r), sat(g), sat(b)]);
  }
  const hex = c => c.map(v => v.toString(16).padStart(2, '0')).join('');
  const id = (fx, col) => fx.join('.') + '~' + hex(col);
  function parse(d) {
    const m = /^([a-z.]{3,40})~([0-9a-f]{6})$/.exec(String(d || '')); if (!m) return null;
    const fx = m[1].split('.'); if (!fx.length || fx.length > 2 || fx.some(f => !FX[f]) || fx[0] === fx[1]) return null;
    const c = m[2]; return { fx, col: [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)] };
  }
  const isDrink = d => !!parse(d);
  const name = d => { const p = parse(d); return p ? p.fx.map(f => FX[f].adj).join(' ') + ' smoothie' : ''; };
  const what = d => { const p = parse(d); return p ? p.fx.map(f => FX[f].what).join(', ') : ''; };
  // a present from a visitor: two random effects that go together
  function gift() {
    const a = NAMES[Math.floor(Math.random() * NAMES.length)]; let b;
    do { b = NAMES[Math.floor(Math.random() * NAMES.length)]; } while (b === a || (a === 'big' && b === 'tiny') || (a === 'tiny' && b === 'big'));
    const hue = Math.random(), f = (n, k = (n + hue * 12) % 12) => Math.round(255 * (0.62 - 0.38 * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
    return id([a, b], [f(0), f(8), f(4)]);
  }

  // ---------- the picture of a drink: a glass of smoothie with a straw ----------
  const pics = new Map();
  function pic(d) {
    if (pics.has(d)) return pics.get(d);
    const p = parse(d) || { col: [200, 200, 200], fx: [] }, S = 192, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d');
    const [r, g, b] = p.col, rgb = (k, a = 1) => `rgba(${Math.round(Math.min(255, r * k))},${Math.round(Math.min(255, g * k))},${Math.round(Math.min(255, b * k))},${a})`;
    const top = 44, bot = 170, wt = 50, wb = 38, cx = 96; // glass: wider at the top
    const edge = (y, side) => cx + side * (wb + (wt - wb) * (bot - y) / (bot - top));
    // shadow on the table
    x.fillStyle = 'rgba(0,0,0,0.22)'; x.beginPath(); x.ellipse(cx + 4, bot + 6, wb + 14, 8, 0, 0, Math.PI * 2); x.fill();
    // straw (behind the front of the glass)
    x.save(); x.translate(cx + 14, 92); x.rotate(0.32); x.fillStyle = '#e8e2d6'; x.fillRect(-4, -78, 8, 120); x.fillStyle = '#c84a3c'; for (let k = 0; k < 6; k++) x.fillRect(-4, -78 + k * 20, 8, 9); x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(-3, -78, 2, 120); x.restore();
    // the smoothie
    const lv = 62; x.save(); x.beginPath(); x.moveTo(edge(lv, -1) + 3, lv); x.lineTo(edge(bot, -1) + 3, bot - 4); x.quadraticCurveTo(cx, bot + 2, edge(bot, 1) - 3, bot - 4); x.lineTo(edge(lv, 1) - 3, lv); x.closePath(); x.clip();
    const gr = x.createLinearGradient(0, lv, 0, bot); gr.addColorStop(0, rgb(1.12)); gr.addColorStop(0.55, rgb(0.92)); gr.addColorStop(1, rgb(0.62)); x.fillStyle = gr; x.fillRect(0, 0, S, S);
    const sg = x.createLinearGradient(cx - wt, 0, cx + wt, 0); sg.addColorStop(0, 'rgba(0,0,0,0.25)'); sg.addColorStop(0.35, 'rgba(0,0,0,0)'); sg.addColorStop(0.8, 'rgba(0,0,0,0.05)'); sg.addColorStop(1, 'rgba(0,0,0,0.3)'); x.fillStyle = sg; x.fillRect(0, 0, S, S);
    const rr = Tex.rng(r * 7 + g * 3 + b); for (let k = 0; k < 70; k++) { x.fillStyle = rr() < 0.5 ? rgb(1.25, 0.35) : rgb(0.6, 0.3); x.beginPath(); x.arc(cx - wt + rr() * wt * 2, lv + 6 + rr() * (bot - lv - 8), 0.8 + rr() * 2.2, 0, Math.PI * 2); x.fill(); } // pulp
    if (p.fx.includes('glow')) { const gl = x.createRadialGradient(cx, 120, 4, cx, 120, 60); gl.addColorStop(0, 'rgba(255,255,230,0.45)'); gl.addColorStop(1, 'rgba(255,255,230,0)'); x.fillStyle = gl; x.fillRect(0, 0, S, S); }
    if (p.fx.includes('rainbow')) { x.globalAlpha = 0.28; ['#ff5050', '#ffb040', '#f0f050', '#50d070', '#4090ff', '#a060ff'].forEach((c, k) => { x.fillStyle = c; x.fillRect(0, lv + k * (bot - lv) / 6, S, (bot - lv) / 6 + 1); }); x.globalAlpha = 1; }
    x.restore();
    // its top: a lighter oval with froth
    x.fillStyle = rgb(1.3); x.beginPath(); x.ellipse(cx, lv, edge(lv, 1) - cx - 3, 6, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.35)'; for (let k = 0; k < 9; k++) { x.beginPath(); x.arc(cx - 34 + rr() * 68, lv - 1 + rr() * 3, 1.5 + rr() * 2.5, 0, Math.PI * 2); x.fill(); }
    // the glass itself
    x.strokeStyle = 'rgba(225,238,245,0.75)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(edge(top, -1), top); x.lineTo(edge(bot, -1), bot - 4); x.quadraticCurveTo(cx, bot + 4, edge(bot, 1), bot - 4); x.lineTo(edge(top, 1), top); x.stroke();
    x.beginPath(); x.ellipse(cx, top, wt, 7, 0, 0, Math.PI * 2); x.stroke();
    x.fillStyle = 'rgba(215,232,240,0.14)'; x.beginPath(); x.moveTo(edge(top, -1), top); x.lineTo(edge(bot, -1), bot - 4); x.quadraticCurveTo(cx, bot + 4, edge(bot, 1), bot - 4); x.lineTo(edge(top, 1), top); x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.55)'; x.lineWidth = 5; x.beginPath(); x.moveTo(edge(top + 14, -1) + 9, top + 14); x.lineTo(edge(bot - 26, -1) + 8, bot - 26); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,0.25)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(edge(top + 20, 1) - 10, top + 20); x.lineTo(edge(bot - 40, 1) - 9, bot - 40); x.stroke();
    // thick glass bottom
    x.fillStyle = 'rgba(220,236,244,0.35)'; x.beginPath(); x.ellipse(cx, bot - 3, wb - 2, 5, 0, 0, Math.PI * 2); x.fill();
    const url = cv.toDataURL('image/png'); pics.set(d, url); return url;
  }
  return { FX, NAMES, TIME, blend, parse, isDrink, name, what, gift, pic, kindFx };
})();
