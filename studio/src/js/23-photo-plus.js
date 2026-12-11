/* ================= Nautic Studio: Photo extras ================= */
/* one-panel light and color edit, color mixer, color grading, looks, retouch brushes, portrait blur, perspective fix,
   sky, borders, collage, before / after */

const clamp255 = v => v < 0 ? 0 : v > 255 ? 255 : v;
const smooth01 = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function boxBlurGray(src, W, H, r) { const out = new Float32Array(W * H), tmp = new Float32Array(W * H); r = Math.max(1, Math.round(r)); for (let y = 0; y < H; y++) { let s = 0; const o = y * W; for (let x = -r; x <= r; x++) s += src[o + clamp(x, 0, W - 1)]; for (let x = 0; x < W; x++) { tmp[o + x] = s / (2 * r + 1); s += src[o + Math.min(W - 1, x + r + 1)] - src[o + Math.max(0, x - r)]; } } for (let x = 0; x < W; x++) { let s = 0; for (let y = -r; y <= r; y++) s += tmp[clamp(y, 0, H - 1) * W + x]; for (let y = 0; y < H; y++) { out[y * W + x] = s / (2 * r + 1); s += tmp[Math.min(H - 1, y + r + 1) * W + x] - tmp[Math.max(0, y - r) * W + x]; } } return out; }
function hueW(hh, c) { let d = Math.abs(((hh - c + 540) % 360) - 180); return clamp(1 - d / 45, 0, 1); }
const MIX_COLS = [['red', 'Red', 0], ['orange', 'Orange', 30], ['yellow', 'Yellow', 60], ['green', 'Green', 120], ['aqua', 'Aqua', 180], ['blue', 'Blue', 225], ['purple', 'Purple', 275], ['magenta', 'Magenta', 320]];

// the whole light / color / effects edit in one pass
function developRun(d, W, H, p) {
  const e = Math.pow(2, (p.exp || 0) / 50), con = 1 + (p.con || 0) / 100, hi = (p.hi || 0) / 100, sh = (p.sh || 0) / 100, wh = (p.wh || 0) / 100, bl = (p.bl || 0) / 100;
  const tmp = (p.temp || 0) / 100, tin = (p.tint || 0) / 100, vib = (p.vib || 0) / 100, sat = 1 + (p.sat || 0) / 100, fade = (p.fade || 0) / 100;
  let local = null; const cl = (p.clar || 0) / 100, dh = (p.dehaze || 0) / 100, tex = (p.tex || 0) / 100;
  if (cl || dh || tex) { const g = new Float32Array(W * H); for (let i = 0, j = 0; i < d.length; i += 4, j++) g[j] = lumN(d[i], d[i + 1], d[i + 2]); local = { big: cl || dh ? boxBlurGray(g, W, H, Math.max(W, H) / 60) : null, small: tex ? boxBlurGray(g, W, H, 2) : null, g }; }
  const vig = (p.vig || 0) / 100, grain = (p.grain || 0) / 100, r0 = rng(1234), cx = W / 2, cy = H / 2, R = Math.hypot(cx, cy);
  const tone = lutOf(v => { let x = v / 255 * e; x = (x - .5) * con + .5; const l = clamp(x, 0, 1); x += hi * smooth01(.45, 1, l) * (hi > 0 ? (1 - l) : l) * 1.2; x += sh * smooth01(.55, 0, l) * (sh > 0 ? (1 - l) : l) * 1.2; x += wh * smooth01(.7, 1, l) * .25; x += bl * smooth01(.3, 0, l) * .25; x = fade + x * (1 - fade * .85); return clamp(x, 0, 1) * 255; });
  for (let i = 0, j = 0; i < d.length; i += 4, j++) {
    let r = tone[d[i]], g = tone[d[i + 1]], b = tone[d[i + 2]];
    if (local) { const L0 = local.g[j]; let add = 0; if (local.big) add += (L0 - local.big[j]) * (cl * 1.4 + dh * .6); if (local.small) add += (L0 - local.small[j]) * tex * 2.2; r += add; g += add; b += add; if (dh) { const m = Math.min(r, g, b); const k = dh * .5; r = (r - m * k) / (1 - k * .55); g = (g - m * k) / (1 - k * .55); b = (b - m * k) / (1 - k * .55); } }
    r += tmp * 30 + tin * 8; g -= tin * 18; b -= tmp * 30 - tin * 8;
    const L = lumN(r, g, b), mx = Math.max(r, g, b), mn = Math.min(r, g, b), cur = (mx - mn) / 255, k = sat * (1 + vib * (1 - cur));
    r = L + (r - L) * k; g = L + (g - L) * k; b = L + (b - L) * k;
    if (vig) { const x = (j % W) - cx, y = ((j / W) | 0) - cy, f = 1 - vig * smooth01(.45, 1.05, Math.hypot(x, y) / R); r *= f; g *= f; b *= f; }
    if (grain) { const n = (r0() - .5) * 60 * grain; r += n; g += n; b += n; }
    d[i] = clamp255(r); d[i + 1] = clamp255(g); d[i + 2] = clamp255(b);
  }
}
function mixRun(d, p) {
  const any = MIX_COLS.some(([k]) => p[k + 'H'] || p[k + 'S'] || p[k + 'L']); if (!any) return;
  for (let i = 0; i < d.length; i += 4) {
    let [hh, s, l] = rgb2hsl(d[i], d[i + 1], d[i + 2]); if (s < .02) continue;
    let dh = 0, ds = 0, dl = 0; for (const [k, , c] of MIX_COLS) { const w = hueW(hh, c); if (!w) continue; dh += (p[k + 'H'] || 0) * w * .3; ds += (p[k + 'S'] || 0) * w / 100; dl += (p[k + 'L'] || 0) * w / 100; }
    hh += dh; s = clamp(s * (1 + ds), 0, 1); l = clamp(l + dl * .3 * s, 0, 1);
    const [r, g, b] = hsl2rgb(hh, s, l); d[i] = r; d[i + 1] = g; d[i + 2] = b;
  }
}
function gradeRun(d, p) {
  const tint = (hh, s) => { const [r, g, b] = hsl2rgb(hh, 1, .5); return [(r - 127.5) * s / 100, (g - 127.5) * s / 100, (b - 127.5) * s / 100]; };
  const S = tint(p.shH || 0, p.shS || 0), M = tint(p.miH || 0, p.miS || 0), Hh = tint(p.hiH || 0, p.hiS || 0), bal = (p.bal || 0) / 100;
  if (!p.shS && !p.miS && !p.hiS) return;
  for (let i = 0; i < d.length; i += 4) { const l = clamp(lumN(d[i], d[i + 1], d[i + 2]) / 255 - bal * .3, 0, 1), ws = Math.pow(1 - l, 2), wh = l * l, wm = 1 - ws - wh; for (let c = 0; c < 3; c++) d[i + c] = clamp255(d[i + c] + (S[c] * ws + M[c] * wm + Hh[c] * wh) * .6); }
}
const P_DEV = [P_('exp', 'Exposure', -100, 100, 0), P_('con', 'Contrast', -100, 100, 0), P_('hi', 'Highlights', -100, 100, 0), P_('sh', 'Shadows', -100, 100, 0), P_('wh', 'Whites', -100, 100, 0), P_('bl', 'Blacks', -100, 100, 0),
  P_('temp', 'Temperature', -100, 100, 0), P_('tint', 'Tint', -100, 100, 0), P_('vib', 'Vibrance', -100, 100, 0), P_('sat', 'Saturation', -100, 100, 0),
  P_('tex', 'Texture', -100, 100, 0), P_('clar', 'Clarity', -100, 100, 0), P_('dehaze', 'Remove haze', -100, 100, 0), P_('fade', 'Fade', 0, 100, 0), P_('vig', 'Vignette', -100, 100, 0), P_('grain', 'Grain', 0, 100, 0)];
ADJ.develop = { n: 'Light and color', ps: P_DEV, hist: true, f(d, W, H, p) { developRun(d, W, H, p); } };
ADJ.hslmix = { n: 'Color mixer', ps: MIX_COLS.flatMap(([k, l]) => [P_(k + 'H', l + ': hue', -100, 100, 0), P_(k + 'S', l + ': saturation', -100, 100, 0), P_(k + 'L', l + ': brightness', -100, 100, 0)]), f(d, W, H, p) { mixRun(d, p); } };
ADJ.grading = { n: 'Color grading', ps: [P_('shH', 'Shadows: color', 0, 360, 210, '°'), P_('shS', 'Shadows: amount', 0, 100, 0), P_('miH', 'Middle: color', 0, 360, 40, '°'), P_('miS', 'Middle: amount', 0, 100, 0), P_('hiH', 'Lights: color', 0, 360, 40, '°'), P_('hiS', 'Lights: amount', 0, 100, 0), P_('bal', 'Balance', -100, 100, 0)], f(d, W, H, p) { gradeRun(d, p); } };

/* ---------- looks: ready-made edits, each one is develop + grading settings ---------- */
const LOOKS = [
  ['natural', 'Natural', { vib: 18, con: 8, clar: 8 }], ['vivid', 'Vivid', { vib: 40, sat: 15, con: 15, clar: 12 }], ['warm', 'Warm sun', { temp: 35, vib: 15, hi: -10 }], ['cool', 'Cool morning', { temp: -30, tint: 5, con: 6 }],
  ['golden', 'Golden hour', { temp: 45, tint: 10, sh: 20, hi: -20, vib: 20 }, { hiH: 38, hiS: 30 }], ['teal', 'Teal and orange', { con: 18, sat: 5 }, { shH: 190, shS: 45, hiH: 30, hiS: 40 }], ['film', 'Old film', { fade: 25, grain: 30, con: -8, temp: 12, sat: -15 }, { shH: 200, shS: 15 }], ['matte', 'Matte', { fade: 35, con: -10, sat: -8 }],
  ['moody', 'Moody', { exp: -12, con: 20, sat: -25, vig: 35, clar: 15 }, { shH: 215, shS: 25 }], ['bright', 'Bright and airy', { exp: 18, sh: 35, hi: -15, con: -12, vib: 10, temp: 6 }], ['bw', 'Black and white', { sat: -100, con: 15, clar: 10 }], ['bwhard', 'Hard black and white', { sat: -100, con: 45, bl: -30, wh: 30, grain: 15 }],
  ['sepia', 'Sepia', { sat: -100, fade: 10 }, { miH: 35, miS: 45, shH: 25, shS: 25 }], ['cyber', 'Night city', { con: 25, temp: -20, tint: 25, vib: 30 }, { shH: 260, shS: 40, hiH: 320, hiS: 30 }], ['forest', 'Deep forest', { con: 12, vib: 10, greenL: 0 }, { shH: 140, shS: 25, miH: 100, miS: 10 }], ['beach', 'Beach day', { exp: 10, temp: 10, vib: 30, dehaze: 15 }, { hiH: 50, hiS: 15 }],
  ['dusk', 'Dusk', { exp: -8, temp: 20, tint: 20, con: 10 }, { shH: 250, shS: 35, hiH: 20, hiS: 35 }], ['frost', 'Frost', { temp: -45, sat: -20, exp: 8, fade: 15 }], ['retro', 'Retro', { fade: 20, con: 10, temp: 18, grain: 20, vig: 25 }, { shH: 170, shS: 20, hiH: 45, hiS: 25 }], ['punch', 'Punchy', { con: 30, clar: 25, vib: 25, bl: -15 }],
  ['soft', 'Soft', { con: -18, clar: -20, hi: -10, fade: 8 }], ['drama', 'Drama', { con: 35, clar: 40, hi: -40, sh: 30, sat: -10, vig: 30 }], ['haze', 'Hazy summer', { dehaze: -25, temp: 15, fade: 15, vib: 10 }], ['clear', 'Clear sky', { dehaze: 35, vib: 15, hi: -15 }],
  ['noir', 'Noir', { sat: -100, con: 40, exp: -10, vig: 50, grain: 20 }], ['pastel', 'Pastel', { sat: -25, exp: 12, fade: 25, con: -15 }, { hiH: 330, hiS: 15, shH: 190, shS: 15 }], ['autumn', 'Autumn', { temp: 30, vib: 20 }, { miH: 25, miS: 25 }], ['ocean', 'Ocean', { temp: -25, vib: 25, clar: 10 }, { shH: 200, shS: 30 }],
  ['desert', 'Desert', { temp: 35, sat: -10, con: 15, dehaze: 10 }, { hiH: 35, hiS: 20 }], ['neon', 'Neon', { con: 25, sat: 35, vib: 30, bl: -10 }, { shH: 280, shS: 30, hiH: 180, hiS: 25 }], ['faded', 'Faded memory', { fade: 45, sat: -30, con: -20, grain: 25 }], ['crisp', 'Crisp', { tex: 35, clar: 20, con: 10 }],
  ['cine', 'Cinema', { con: 15, sat: -10, vig: 20 }, { shH: 185, shS: 30, hiH: 35, hiS: 25, bal: 10 }], ['polar', 'Polar night', { exp: -15, temp: -35, sat: -20, vig: 30 }, { shH: 225, shS: 35 }], ['candy', 'Candy', { vib: 45, exp: 8, con: 5 }, { hiH: 330, hiS: 20 }], ['rust', 'Rust', { temp: 25, sat: -20, con: 20, clar: 20 }, { miH: 20, miS: 30 }],
  ['infra', 'Faded red', { sat: -40, con: 10 }, { shH: 0, shS: 25, hiH: 10, hiS: 15 }], ['spring', 'Spring', { vib: 25, exp: 6, temp: 5 }, { miH: 90, miS: 12 }], ['sunset', 'Sunset glow', { temp: 40, tint: 15, sh: 15, vib: 25 }, { hiH: 25, hiS: 40, shH: 280, shS: 20 }], ['storm', 'Storm', { exp: -15, con: 25, sat: -35, clar: 30, dehaze: 20 }, { shH: 210, shS: 25 }]
];
const LOOK_BY = Object.fromEntries(LOOKS.map(l => [l[0], l]));
ADJ.look = { n: 'Look', ps: [{ k: 'id', type: 'hidden', v: 'natural' }, P_('amt', 'Strength', 0, 200, 100, '%')], f(d, W, H, p) {
  const L = LOOK_BY[p.id]; if (!L) return; const a = (p.amt == null ? 100 : p.amt) / 100, dv = {}, gr = {};
  for (const k in L[2]) dv[k] = L[2][k] * a; for (const k in (L[3] || {})) gr[k] = /H$/.test(k) ? L[3][k] : L[3][k] * a;
  const orig = a < 1 ? new Uint8ClampedArray(d) : null; developRun(d, W, H, dv); gradeRun(d, gr);
} };
FILT.studioSkin = { g: 'Retouch', n: 'Smooth skin (whole picture)', ps: [P_('a', 'Smoothness', 0, 100, 50, '%'), P_('k', 'Keep detail', 0, 100, 35, '%')], c(cv, p, sc) {
  const W = cv.width, H = cv.height, b = blurCv(cv, Math.max(2, Math.max(W, H) / 220) * sc), o = copyCv(cv), x = o.getContext('2d'), A = x.getImageData(0, 0, W, H), B = b.getContext('2d').getImageData(0, 0, W, H), d = A.data, e = B.data, a = p.a / 100, keep = p.k / 100;
  for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], bb = d[i + 2]; const skin = r > 60 && g > 30 && bb > 20 && r > g && r > bb && r - Math.min(g, bb) > 12 && Math.abs(r - g) > 8 ? 1 : 0; if (!skin) continue; const diff = Math.abs(lumN(r, g, bb) - lumN(e[i], e[i + 1], e[i + 2])) / 255, w = a * (1 - smooth01(.02, .02 + keep * .2, diff)); for (let c = 0; c < 3; c++) d[i + c] = d[i + c] + (e[i + c] - d[i + c]) * w; }
  x.putImageData(A, 0, 0); return o; } };
FILT.studioPortrait = { g: 'Retouch', n: 'Portrait blur (blur the background)', ps: [P_('r', 'Blur', 1, 120, 24, 'px'), P_('f', 'Edge softness', 0, 60, 12, 'px')], c(cv, p, sc) {
  const keep = DW.layers, W = cv.width, H = cv.height; const m = subjectMask(); const b = blurCv(cv, p.r * sc), o = copyCv(b), x = o.getContext('2d');
  if (!m) return b; const mm = blurCv(m, p.f * sc), s = copyCv(cv), sx = s.getContext('2d'); sx.globalCompositeOperation = 'destination-in'; sx.drawImage(mm, 0, 0, W, H); x.drawImage(s, 0, 0); return o; } };
FILT.studioPersp = { g: 'Lens', n: 'Fix perspective (straighten buildings)', ps: [P_('v', 'Up and down', -100, 100, 0), P_('hz', 'Side to side', -100, 100, 0), P_('r', 'Turn', -45, 45, 0, '°', .1), P_('z', 'Zoom in to fill', 100, 200, 100, '%')], c(cv, p) {
  const W = cv.width, H = cv.height, o = newLayerCanvas(W, H), S = cv.getContext('2d').getImageData(0, 0, W, H).data, D = o.getContext('2d').createImageData(W, H), d = D.data;
  const v = p.v / 250, hz = p.hz / 250, a = p.r * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), z = 100 / p.z;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let u = (x / W - .5) * z, w = (y / H - .5) * z; const ru = u * ca - w * sa, rw = u * sa + w * ca; u = ru; w = rw;
    const kv = 1 + v * (w * 2), kh = 1 + hz * (u * 2); u = u * kv / 1; w = w * kh;
    const sxp = (u + .5) * W, syp = (w + .5) * H; if (sxp < 0 || syp < 0 || sxp >= W - 1 || syp >= H - 1) continue;
    const x0 = sxp | 0, y0 = syp | 0, fx = sxp - x0, fy = syp - y0, i0 = (y0 * W + x0) * 4, i1 = i0 + 4, i2 = i0 + W * 4, i3 = i2 + 4, j = (y * W + x) * 4;
    for (let c = 0; c < 4; c++) d[j + c] = (S[i0 + c] * (1 - fx) + S[i1 + c] * fx) * (1 - fy) + (S[i2 + c] * (1 - fx) + S[i3 + c] * fx) * fy;
  }
  o.getContext('2d').putImageData(D, 0, 0); return o; } };
FILT.studioHdr = { g: 'Lens', n: 'HDR look', ps: [P_('a', 'Strength', 0, 100, 50)], f(d, W, H, p) { const a = p.a; developRun(d, W, H, { sh: a * .8, hi: -a * .8, clar: a * .7, vib: a * .3, tex: a * .3 }); } };
FILT.studioGlow = { g: 'Lens', n: 'Soft glow', ps: [P_('a', 'Glow', 0, 100, 40), P_('r', 'Size', 2, 80, 20, 'px')], c(cv, p, sc) { const b = blurCv(cv, p.r * sc), o = copyCv(cv), x = o.getContext('2d'); x.globalCompositeOperation = 'screen'; x.globalAlpha = p.a / 100; x.drawImage(b, 0, 0); return o; } };
FILT.studioSky = { g: 'Retouch', n: 'New sky', ps: [PS('k', 'Sky', 'blue', [['blue', 'Blue'], ['sunset', 'Sunset'], ['dusk', 'Dusk'], ['storm', 'Storm'], ['night', 'Night']]), P_('t', 'Find sky', 5, 90, 40), P_('f', 'Edge softness', 0, 80, 16, 'px'), P_('a', 'Strength', 0, 100, 100, '%')], c(cv, p, sc) {
  const W = cv.width, H = cv.height, x0 = cv.getContext('2d').getImageData(0, 0, W, H).data, m = newLayerCanvas(W, H), mx = m.getContext('2d'), M = mx.createImageData(W, H), md = M.data;
  // sky = bright or blue areas joined to the top edge
  const ok = new Uint8Array(W * H), tol = p.t; for (let i = 0, j = 0; i < x0.length; i += 4, j++) { const r = x0[i], g = x0[i + 1], b = x0[i + 2], L = lumN(r, g, b); ok[j] = (b > r + 8 && b >= g - 10 && L > 70) || (L > 255 - tol * 1.6 && Math.max(r, g, b) - Math.min(r, g, b) < 40 + tol) ? 1 : 0; }
  const seen = new Uint8Array(W * H), q = []; for (let x = 0; x < W; x++) if (ok[x]) { seen[x] = 1; q.push(x); }
  while (q.length) { const j = q.pop(), x = j % W, y = (j / W) | 0; for (const n of [x > 0 ? j - 1 : -1, x < W - 1 ? j + 1 : -1, y > 0 ? j - W : -1, y < H - 1 ? j + W : -1]) if (n >= 0 && !seen[n] && ok[n]) { seen[n] = 1; q.push(n); } }
  for (let j = 0; j < W * H; j++) if (seen[j]) { md[j * 4 + 3] = 255; }
  mx.putImageData(M, 0, 0); const mb = blurCv(m, p.f * sc);
  const s = newLayerCanvas(W, H), sx = s.getContext('2d'), G = { blue: ['#2f6fd6', '#7fb3f0', '#cfe3f7'], sunset: ['#2b2a63', '#d9576b', '#f7b267'], dusk: ['#141a3a', '#4a3f7a', '#c27a8e'], storm: ['#2b3138', '#55606b', '#8a939b'], night: ['#03060f', '#0b1530', '#1c2a4d'] }[p.k];
  const g = sx.createLinearGradient(0, 0, 0, H * .7); g.addColorStop(0, G[0]); g.addColorStop(.6, G[1]); g.addColorStop(1, G[2]); sx.fillStyle = g; sx.fillRect(0, 0, W, H);
  if (p.k === 'night') { const r = rng(9); sx.fillStyle = '#fff'; for (let i = 0; i < W * H / 3000; i++) { sx.globalAlpha = .3 + r() * .7; sx.fillRect(r() * W, r() * H * .7, 1 + r() * 1.5, 1 + r() * 1.5); } sx.globalAlpha = 1; }
  if (p.k === 'blue' || p.k === 'storm') { const r = rng(4); for (let i = 0; i < 26; i++) { const cx = r() * W, cy = r() * H * .45, rr = W * (.04 + r() * .08); const gg = sx.createRadialGradient(cx, cy, 0, cx, cy, rr); gg.addColorStop(0, p.k === 'storm' ? 'rgba(160,168,176,.5)' : 'rgba(255,255,255,.55)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); sx.fillStyle = gg; sx.beginPath(); sx.ellipse(cx, cy, rr * 1.8, rr * .7, 0, 0, 7); sx.fill(); } }
  sx.globalCompositeOperation = 'destination-in'; sx.drawImage(mb, 0, 0);
  const o = copyCv(cv), ox = o.getContext('2d'); ox.globalAlpha = p.a / 100; ox.drawImage(s, 0, 0); return o; } };

// retouch brushes
PH_H.whiten = { brush: true, ui(o) { brushRows(o, true); o.append(h('div', { class: 'hint' }, 'Paint over teeth or eyes to make them whiter.')); }, down: p => pixelBrush(p, (d, b, cx, cy, r, k) => each(d, b, cx, cy, r, (i, w) => { const a = k * w * .25, L = lumN(d[i], d[i + 1], d[i + 2]); for (let c = 0; c < 3; c++) d[i + c] += (L - d[i + c]) * a * .8 + (255 - d[i + c]) * a * .25; })) };
PH_H.smoothb = { brush: true, ui(o) { brushRows(o, true); o.append(h('div', { class: 'hint' }, 'Paint over skin to smooth it. Edges stay sharp.')); }, down: p => pixelBrush(p, (d, b, cx, cy, r, k) => { const W = b.w, H = b.h, src = new Uint8ClampedArray(d), R = Math.max(2, Math.round(r / 10)); each(d, b, cx, cy, r, (i, w) => { const j = i / 4, x = j % W, y = (j / W) | 0; let s = [0, 0, 0], n = 0; for (let dy = -R; dy <= R; dy += Math.max(1, R >> 1)) for (let dx = -R; dx <= R; dx += Math.max(1, R >> 1)) { const xx = clamp(x + dx, 0, W - 1), yy = clamp(y + dy, 0, H - 1), q = (yy * W + xx) * 4; if (Math.abs(src[q] - src[i]) + Math.abs(src[q + 1] - src[i + 1]) + Math.abs(src[q + 2] - src[i + 2]) < 60) { s[0] += src[q]; s[1] += src[q + 1]; s[2] += src[q + 2]; n++; } } if (n) for (let c = 0; c < 3; c++) d[i + c] += (s[c] / n - d[i + c]) * k * w * .5; }); }) };
PH_H.eyes = { brush: true, ui(o) { brushRows(o, true); o.append(h('div', { class: 'hint' }, 'Paint over eyes to make them brighter and clearer.')); }, down: p => pixelBrush(p, (d, b, cx, cy, r, k) => each(d, b, cx, cy, r, (i, w) => { const a = k * w * .15, L = lumN(d[i], d[i + 1], d[i + 2]); for (let c = 0; c < 3; c++) { d[i + c] += (255 - d[i + c]) * a * .5; d[i + c] += (d[i + c] - L) * a; } })) };
PH_TOOLS.push(['smoothb', 'Smooth skin', 'retouch'], ['whiten', 'Whiten', 'pdodge'], ['eyes', 'Bright eyes', 'eye']);

/* ---------- borders ---------- */
function phBorder() {
  let kind = 'plain', w = 4, col = '#ffffffff';
  const body = h('div', null, row('Style', selectBox({ options: [['plain', 'Plain'], ['instant', 'Instant photo'], ['film', 'Film strip'], ['double', 'Double line'], ['thin', 'Thin line'], ['wide', 'Wide (letterbox)']].map(([v, l]) => ({ v, l })), value: kind, onChange: v => kind = v })),
    rangeRow('Width', { min: 1, max: 20, step: .5, value: w, suf: '%', onInput: v => w = v }), row('Color', colorBtn({ value: col, onInput: v => col = v })));
  phDialog('Border', [body], () => {
    const L = dwLayer('Border'), x = L.cv.getContext('2d'), W = DW.w, H = DW.h, b = Math.round(Math.min(W, H) * w / 100);
    x.fillStyle = css(col);
    const frame = (t, r, bo, l) => { x.fillRect(0, 0, W, t); x.fillRect(0, H - bo, W, bo); x.fillRect(0, 0, l, H); x.fillRect(W - r, 0, r, H); };
    if (kind === 'plain') frame(b, b, b, b);
    else if (kind === 'instant') frame(b, b, b * 4, b);
    else if (kind === 'wide') { x.fillRect(0, 0, W, b * 2); x.fillRect(0, H - b * 2, W, b * 2); }
    else if (kind === 'thin') { x.strokeStyle = css(col); x.lineWidth = Math.max(1, b / 4); x.strokeRect(b, b, W - b * 2, H - b * 2); }
    else if (kind === 'double') { x.strokeStyle = css(col); x.lineWidth = Math.max(1, b / 5); x.strokeRect(b * .6, b * .6, W - b * 1.2, H - b * 1.2); x.strokeRect(b * 1.2, b * 1.2, W - b * 2.4, H - b * 2.4); }
    else if (kind === 'film') { x.fillStyle = '#0c0c0c'; x.fillRect(0, 0, W, b * 2); x.fillRect(0, H - b * 2, W, b * 2); x.fillStyle = '#f2f2f2'; const hw = b * .7, hh = b * .9, st = hw * 2; for (let xx = st / 2; xx < W; xx += st) { x.fillRect(xx, b * .55, hw, hh); x.fillRect(xx, H - b * .55 - hh, hw, hh); } }
    phSnapDoc(); DW.layers.push(L); DW.cur = DW.layers.length - 1; dirty(L); dwToolUI(); dwRender(); toast('Border added as its own layer');
  }, 'Add border');
}

/* ---------- collage: several photos in a grid, each on its own layer ---------- */
const COLLAGES = { c2: ['2 side by side', [[0, 0, .5, 1], [.5, 0, 1, 1]]], c2r: ['2 stacked', [[0, 0, 1, .5], [0, .5, 1, 1]]], c3: ['3 across', [[0, 0, 1 / 3, 1], [1 / 3, 0, 2 / 3, 1], [2 / 3, 0, 1, 1]]], c3b: ['1 big + 2', [[0, 0, .6, 1], [.6, 0, 1, .5], [.6, .5, 1, 1]]], c4: ['2 by 2', [[0, 0, .5, .5], [.5, 0, 1, .5], [0, .5, .5, 1], [.5, .5, 1, 1]]], c5: ['1 big + 4', [[0, 0, 1, .55], [0, .55, .25, 1], [.25, .55, .5, 1], [.5, .55, .75, 1], [.75, .55, 1, 1]]], c6: ['3 by 2', [[0, 0, 1 / 3, .5], [1 / 3, 0, 2 / 3, .5], [2 / 3, 0, 1, .5], [0, .5, 1 / 3, 1], [1 / 3, .5, 2 / 3, 1], [2 / 3, .5, 1, 1]]], c9: ['3 by 3', Array.from({ length: 9 }, (_, i) => [(i % 3) / 3, Math.floor(i / 3) / 3, (i % 3 + 1) / 3, (Math.floor(i / 3) + 1) / 3])] };
function phCollage() {
  let lay = 'c4', gap = 2, bg = '#ffffffff', size = 'sq';
  const sizes = { sq: [2048, 2048, 'Square'], story: [1080, 1920, 'Phone story'], wide: [1920, 1080, 'Wide'], post: [1080, 1350, 'Post (4:5)'] };
  phDialog('Collage', [row('Layout', selectBox({ options: Object.keys(COLLAGES).map(k => ({ v: k, l: COLLAGES[k][0] })), value: lay, onChange: v => lay = v })), row('Size', selectBox({ options: Object.keys(sizes).map(k => ({ v: k, l: sizes[k][2] })), value: size, onChange: v => size = v })), rangeRow('Gap', { min: 0, max: 10, step: .5, value: gap, suf: '%', onInput: v => gap = v }), row('Background', colorBtn({ value: bg, onInput: v => bg = v })), h('div', { class: 'hint' }, 'Next you pick the photos. Each photo goes on its own layer, so you can move it later.')], () => {
    const inp = h('input', { type: 'file', accept: 'image/*', multiple: true });
    inp.onchange = async () => {
      const files = [...inp.files]; if (!files.length) return; const [W, H] = sizes[size], cells = COLLAGES[lay][1], g = Math.round(Math.min(W, H) * gap / 100);
      if (DW.on) { DW.on = false; DW.root.remove(); }
      openDraw(null, { mode: 'photo', blank: true, w: W, h: H, fill: bg, name: 'Collage' });
      for (let i = 0; i < cells.length && i < files.length; i++) {
        const img = await loadImageFile(files[i]); const [a, b, c, d] = cells[i], X = Math.round(a * W + g / (a ? 2 : 1)), Y = Math.round(b * H + g / (b ? 2 : 1)), X2 = Math.round(c * W - g / (c < 1 ? 2 : 1)), Y2 = Math.round(d * H - g / (d < 1 ? 2 : 1)), cw = X2 - X, ch = Y2 - Y;
        const L = dwLayer('Photo ' + (i + 1)), x = L.cv.getContext('2d'), iw = img.width || img.naturalWidth, ih = img.height || img.naturalHeight, s = Math.max(cw / iw, ch / ih);
        x.save(); x.beginPath(); x.rect(X, Y, cw, ch); x.clip(); x.drawImage(img, X + (cw - iw * s) / 2, Y + (ch - ih * s) / 2, iw * s, ih * s); x.restore();
        DW.layers.push(L); dirty(L);
      }
      DW.cur = DW.layers.length - 1; dwToolUI(); dwRender(); toast('Collage made with ' + Math.min(cells.length, files.length) + ' photos');
    };
    inp.click();
  }, 'Pick photos');
}

/* ---------- before / after: hold to see the photo as it was when you opened it ---------- */
docRender = (orig => function (live) { if (DW.comparing && DW.orig && live) return DW.orig; return orig.apply(this, arguments); })(docRender);

/* ---------- the photo panel: Tools / Edit / Looks / Retouch / More ---------- */
let PH_TAB = 'tools';
function phTabs() {
  const bar = $('.dwbar.ph', DW.root); if (!bar || $('.phtabs', bar)) return;
  const tabs = h('div', { class: 'phtabs' });
  const set = id => { PH_TAB = id; for (const b of $$('button', tabs)) b.classList.toggle('on', b.dataset.t === id); $('.dwtools', bar).style.display = id === 'tools' ? '' : 'none'; if (id === 'tools') { DW.panel = null; dwToolUI(); } else phTabPanel(id); };
  for (const [id, n] of [['tools', 'Tools'], ['edit', 'Edit'], ['looks', 'Looks'], ['retouch', 'Retouch'], ['more', 'More']]) tabs.append(h('button', { 'data-t': id, class: id === PH_TAB ? 'on' : '', onclick: () => set(id) }, n));
  bar.prepend(tabs); set(PH_TAB);
}
function phTabPanel(id) {
  const big = (ic, l, sub, f) => h('button', { class: 'phbig', onclick: f }, h('span', { html: icon(ic) }), h('b', null, l), sub ? h('small', null, sub) : '');
  const show = (title, build) => { DW.panel = { title, build }; dwToolUI(); };
  if (id === 'edit') show('Edit', o => {
    o.append(h('div', { class: 'phbigs' }, big('sliders', 'Light and color', 'Exposure, contrast, white balance, clarity', () => phOpenAdj('develop')), big('looks', 'Color mixer', 'Change each color on its own', () => phOpenAdj('hslmix')), big('blend', 'Color grading', 'Tint shadows, middle and lights', () => phOpenAdj('grading')),
      big('curve', 'Curves', null, () => phOpenAdj('curves')), big('adjust', 'Levels', null, () => phOpenAdj('levels')), big('effect', 'Auto fix', 'One tap', () => phOpenAdj('autotone')),
      big('crop', 'Crop and turn', null, () => { DW.panel = null; DW_PREF.tool = 'crop'; PH_TAB = 'tools'; $$('.phtabs button', DW.root).forEach(b => b.classList.toggle('on', b.dataset.t === 'tools')); $('.dwbar.ph .dwtools', DW.root).style.display = ''; dwToolUI(); }),
      big('persfix', 'Fix perspective', null, () => phOpenOp('filter', 'studioPersp')), big('effect', 'HDR look', null, () => phOpenOp('filter', 'studioHdr')), big('sky', 'Soft glow', null, () => phOpenOp('filter', 'studioGlow'))));
    o.append(h('div', { class: 'hint' }, 'Every edit can be applied, or added As a layer so you can change it later.'));
  });
  else if (id === 'looks') show('Looks', o => {
    const g = h('div', { class: 'lookgrid' }); o.append(g);
    const src = docFlat(), sc = 150 / Math.max(src.width, src.height), tw = Math.max(1, Math.round(src.width * sc)), th = Math.max(1, Math.round(src.height * sc)), small = newLayerCanvas(tw, th); small.getContext('2d').drawImage(src, 0, 0, tw, th);
    const smallData = small.getContext('2d').getImageData(0, 0, tw, th);
    let i = 0; const next = () => { if (i >= LOOKS.length || !g.isConnected) return; const [k, n] = LOOKS[i++]; const c = newLayerCanvas(tw, th), x = c.getContext('2d'), im = new ImageData(new Uint8ClampedArray(smallData.data), tw, th); ADJ.look.f(im.data, tw, th, { id: k, amt: 100 }); x.putImageData(im, 0, 0); g.append(h('button', { class: 'lookb', onclick: () => { const L = phAddAdjLayer('look', { id: k, amt: 100 }); L.name = n; phOpenAdj('look', { layer: L }); } }, c, h('span', null, n))); setTimeout(next, 0); };
    next();
    o.append(h('div', { class: 'hint' }, 'A look goes on as a layer. Change its strength, or paint on its mask to keep parts as they were.'));
  });
  else if (id === 'retouch') show('Retouch', o => {
    const tool = t => () => { DW.panel = null; DW_PREF.tool = t; savePref(); PH_TAB = 'tools'; $$('.phtabs button', DW.root).forEach(b => b.classList.toggle('on', b.dataset.t === 'tools')); $('.dwbar.ph .dwtools', DW.root).style.display = ''; dwToolUI(); };
    o.append(h('div', { class: 'phbigs' }, big('retouch', 'Smooth skin brush', null, tool('smoothb')), big('retouch', 'Smooth all skin', 'Finds skin by itself', () => phOpenOp('filter', 'studioSkin')), big('pdodge', 'Whiten teeth', null, tool('whiten')), big('eye', 'Bright eyes', null, tool('eyes')),
      big('pheal', 'Remove spots', null, tool('spot')), big('phealb', 'Healing brush', null, tool('healb')), big('pclone', 'Clone', null, tool('clone')), big('predeye', 'Red eye', null, tool('redeye')),
      big('image', 'Portrait blur', 'Blurs behind the person', () => phOpenOp('filter', 'studioPortrait')), big('sky', 'New sky', null, () => phOpenOp('filter', 'studioSky')), big('pliq', 'Reshape (liquify)', null, tool('liquify')), big('trash', 'Remove background', null, () => phRemoveBg())));
  });
  else if (id === 'more') show('More', o => {
    o.append(h('div', { class: 'phbigs' }, big('border', 'Border', 'Plain, instant photo, film', phBorder), big('collage', 'Collage', 'Up to 9 photos', phCollage), big('layers', 'Double exposure', 'Blend in another photo', () => phPickFile(async f => { await phOpenFile(f, false); const L = DW.layers[DW.cur]; L.blend = 'screen'; L.op = 75; dirty(L); dwRender(); toast('Blended in with Screen at 75%. Change it in Layers.'); })),
      big('text', 'Text', null, () => { DW.panel = null; DW_PREF.tool = 'text'; PH_TAB = 'tools'; $$('.phtabs button', DW.root).forEach(b => b.classList.toggle('on', b.dataset.t === 'tools')); $('.dwbar.ph .dwtools', DW.root).style.display = ''; dwToolUI(); }),
      big('download', 'Save picture', 'PNG, JPG, WebP', phSavePicture), big('video', 'Send to Animate', 'Put it on the video', () => closeDraw(true))));
  });
}
buildDrawUI = (orig => function () {
  orig.apply(this, arguments);
  if (DW.mode === 'photo') {
    phTabs();
    if (!DW.orig) DW.orig = copyCv(docRender(false));
    const top = $('.dwtop', DW.root), cmp = h('button', { class: 'tb', title: 'Hold to see the photo as it was', html: icon('compare') }, h('span', { class: 'hide-m' }, 'Before'));
    const on = e => { e.preventDefault(); DW.comparing = true; dwRender(); }, off = () => { DW.comparing = false; dwRender(); };
    cmp.addEventListener('pointerdown', on); cmp.addEventListener('pointerup', off); cmp.addEventListener('pointerleave', off); cmp.addEventListener('pointercancel', off);
    const sp = $('.sp', top); if (sp) sp.before(cmp);
  }
})(buildDrawUI);
openDraw = (orig => async function () { DW.orig = null; DW.comparing = false; return orig.apply(this, arguments); })(openDraw);
