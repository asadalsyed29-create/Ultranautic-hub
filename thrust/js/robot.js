// Thrustwalker robots, built by hand from shapes: the player's walking thruster (legs, arms, a body, and a thruster
// head whose front is an LED display that shows its face) and the townsfolk robots, which share the same body plan
// with their own proportions, colours and hats. Faces are drawn dot by dot on the display.
const Robot = (() => {
  // ---------- little painters for the robot's own textures ----------
  const T = (() => {
    function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
    function makeNoise(seed, n) { // tileable value noise on an n x n lattice
      const r = rng(seed), g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = r();
      return (x, y) => {
        const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
        const a = ((xi % n) + n) % n, b = ((yi % n) + n) % n, a1 = (a + 1) % n, b1 = (b + 1) % n;
        const v00 = g[b * n + a], v10 = g[b * n + a1], v01 = g[b1 * n + a], v11 = g[b1 * n + a1];
        const top = v00 + (v10 - v00) * sx; return top + ((v01 + (v11 - v01) * sx) - top) * sy;
      };
    }
    // tileable fractal noise on a w x h grid (0..1); base = lattice cells across the width
    function fbm(w, h, seed, base, oct, gain) {
      const out = new Float32Array(w * h); let amp = 1, tot = 0, f = base;
      for (let o = 0; o < oct; o++) {
        const fy = Math.max(1, Math.round(f * h / w)), nz = makeNoise(seed + o * 977, Math.max(f, fy));
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * w + x] += nz(x / w * f, y / h * fy) * amp;
        tot += amp; amp *= gain; f *= 2;
      }
      for (let i = 0; i < out.length; i++) out[i] /= tot;
      return out;
    }
    const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; };
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    function tex(c, rep, srgb = true) {
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
      if (srgb) t.encoding = THREE.sRGBEncoding; if (rep) t.repeat.set(rep, rep); return t;
    }
    function grey(w, h, f) { const c = canvas(w, h), x = c.getContext('2d'), im = x.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = clamp(f[i] * 255, 0, 255); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); return c; }
    function paint(w, h, fn) { // fn(x, y, i) -> [r,g,b]
      const c = canvas(w, h), x = c.getContext('2d'), im = x.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) { const i = y * w + X, p = fn(X, y, i); im.data[i * 4] = p[0]; im.data[i * 4 + 1] = p[1]; im.data[i * 4 + 2] = p[2]; im.data[i * 4 + 3] = p[3] == null ? 255 : p[3]; }
      x.putImageData(im, 0, 0); return c;
    }
    const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
      const out = (col, bump) => ({ map: tex(col), bump: bump ? tex(bump, 0, false) : null });
    function enamel(seed = 21) {
      const S = 256, n = fbm(S, S, seed, 2, 3, 0.5), ch = fbm(S, S, seed + 3, 10, 4, 0.55), r = rng(seed), bump = new Float32Array(S * S);
      const col = paint(S, S, (x, y, i) => {
        const e = Math.min(x, y, S - 1 - x, S - 1 - y) / S; // 0 at a panel edge
        const lim = 0.008 + ch[i] * 0.034, bare = e < lim && ch[i] > 0.54, rim = !bare && e < lim + 0.008 && ch[i] > 0.5;
        bump[i] = bare ? 0.35 : 0.62 + n[i] * 0.05;
        if (bare) return mix([118, 120, 124], [168, 170, 172], n[i]);
        if (rim) return [200, 198, 194];
        return [246, 244, 240].map(v => v * (0.965 + n[i] * 0.05 - (y / S) * 0.025));
      });
      const x = col.getContext('2d');
      // brush marks running one way, barely there
      for (let k = 0; k < 90; k++) { x.strokeStyle = `rgba(${r() < 0.5 ? '255,255,255' : '120,110,100'},${0.025 + r() * 0.035})`; x.lineWidth = 2 + r() * 4; const px = r() * S, py = r() * S; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 14 + r() * 30, py + (r() - 0.5) * 3); x.stroke(); }
      // a few scratches down to the metal
      for (let k = 0; k < 7; k++) { x.strokeStyle = `rgba(150,150,154,${0.35 + r() * 0.3})`; x.lineWidth = 0.8; const px = 20 + r() * (S - 40), py = 20 + r() * (S - 40), a = r() * 6.28, L = 6 + r() * 16; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * L * 0.5 + 2, py + Math.sin(a) * L * 0.5, px + Math.cos(a) * L, py + Math.sin(a) * L); x.stroke(); }
      // a little grime settled along the bottom edge
      const g = x.createLinearGradient(0, S * 0.86, 0, S); g.addColorStop(0, 'rgba(70,60,50,0)'); g.addColorStop(1, 'rgba(70,60,50,0.16)'); x.fillStyle = g; x.fillRect(0, S * 0.86, S, S * 0.14);
      const t = out(col, grey(S, S, bump)); t.map.wrapS = t.map.wrapT = THREE.ClampToEdgeWrapping; if (t.bump) t.bump.wrapS = t.bump.wrapT = THREE.ClampToEdgeWrapping; return t;
    }
    function heat(seed = 9) {
      const W = 64, H = 256, n = fbm(W, H, seed, 2, 3, 0.5);
      const col = paint(W, H, (x, y, i) => { const t = y / H; const c = t < 0.35 ? mix([62, 66, 76], [120, 96, 140], t / 0.35) : t < 0.7 ? mix([120, 96, 140], [70, 110, 190], (t - 0.35) / 0.35) : mix([70, 110, 190], [214, 170, 92], (t - 0.7) / 0.3); return c.map(v => v * (0.85 + n[i] * 0.3)); });
      const t = tex(col); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return { map: t };
    }
    function screenGrid(W, H, px) {
      const c = canvas(W, H), x = c.getContext('2d'); x.fillStyle = '#05070a'; x.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += px) for (let X = 0; X < W; X += px) { x.fillStyle = 'rgba(70,90,100,0.18)'; x.beginPath(); x.arc(X + px / 2, y + px / 2, px * 0.34, 0, 6.28); x.fill(); }
      return c;
    }
    return { enamel, heat, screenGrid };
  })();
  // ---------- shapes ----------
  // a box with rounded edges: a subdivided box whose points are pulled onto a rounded shell
  function rbox(w, h, d, r, seg = 4) {
    const g = new THREE.BoxGeometry(w, h, d, seg * 2, seg * 2, seg * 2), p = g.attributes.position, v = new THREE.Vector3(), n = new THREE.Vector3();
    const ix = w / 2 - r, iy = h / 2 - r, iz = d / 2 - r;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const c = new THREE.Vector3(Math.max(-ix, Math.min(ix, v.x)), Math.max(-iy, Math.min(iy, v.y)), Math.max(-iz, Math.min(iz, v.z)));
      n.subVectors(v, c); if (n.lengthSq() < 1e-9) n.set(0, 1, 0); n.normalize(); v.copy(c).addScaledVector(n, r); p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals(); return g;
  }
  const lathe = (pts, seg = 28) => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[0], q[1])), seg);
  const cyl = (rt, rb, h, seg = 20) => new THREE.CylinderGeometry(rt, rb, h, seg);
  const sph = (r, seg = 16) => new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.75 | 0));
  function M(geo, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; }
  const G = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (parent) parent.add(g); return g; };
  // ---------- shared materials ----------
  let base = null;
  const std = o => Art.Q === 'high' ? new THREE.MeshStandardMaterial(o) : new THREE.MeshLambertMaterial({ color: o.color, map: o.map, side: o.side });
  function mats() {
    if (base) return base;
    const pt = T.enamel(21), dk = T.enamel(23), ht = T.heat(9);
    base = {
      coat: pt, steel: std({ color: 0x8a8f96, metalness: 0.8, roughness: 0.38, map: dk.map }),
      dark: std({ color: 0x3a3e44, metalness: 0.55, roughness: 0.55, map: dk.map, bumpMap: dk.bump, bumpScale: 0.04 }),
      rubber: std({ color: 0x24262a, metalness: 0, roughness: 0.92 }),
      chrome: std({ color: 0xd8dde2, metalness: 1, roughness: 0.16 }),
      bell: std({ map: ht.map, metalness: 0.85, roughness: 0.34, side: THREE.DoubleSide }),
      bezel: std({ color: 0x1c1f24, metalness: 0.4, roughness: 0.4 }),
      glassFuel: std({ color: 0xffb040, emissive: 0xff8a20, emissiveIntensity: 1.6, roughness: 0.2 }),
      gaugeBack: std({ color: 0x101214, roughness: 0.3, metalness: 0.2 }),
      hose: std({ color: 0x2c2e33, roughness: 0.7, metalness: 0.2 }),
      jet: new THREE.MeshBasicMaterial({ color: 0xffb050, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })
    };
    return base;
  }
  function coat(color, worn = 1) { const m = mats(); return std({ color, map: m.coat.map, bumpMap: m.coat.bump, bumpScale: 0.05 * worn, metalness: 0.2, roughness: 0.42 }); }

  // ---------- the LED face ----------
  const GW = 32, GH = 20, PX = 6;
  const COLORS = { cyan: '120,236,255', amber: '255,180,70', mint: '120,255,190', pink: '255,130,200', white: '240,246,255', gold: '255,214,90', sky: '130,180,255', violet: '196,140,255', red: '255,96,80', ice: '190,240,255', lime: '196,255,90', rose: '255,150,160' };
  // every face you can show: eye shape + colour. id -> [name, shape, colour]
  const FACES = {
    classic: ['Classic', 'round', 'cyan'], amber: ['Amber Tall', 'tall', 'amber'], mint: ['Mint Dots', 'dot', 'mint'], rose: ['Rose Cat', 'cat', 'rose'],
    sky: ['Sky Cat', 'cat', 'sky'], lime: ['Lime Tall', 'tall', 'lime'], violet: ['Violet Visor', 'visor', 'violet'], ice: ['Frost Round', 'round', 'ice'],
    gold: ['Gold Stars', 'star', 'gold'], ember: ['Ember Blocks', 'square', 'red']
  };
  // faces only the townsfolk wear
  const MORE = { white: ['White', 'square', 'white'], pink: ['Pink Wide', 'wide', 'pink'] };
  function cells(expr, shape, t) {
    const on = new Uint8Array(GW * GH), set = (x, y) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < GW && y < GH) on[y * GW + x] = 1; };
    const ell = (cx, cy, rx, ry, cut) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (d <= 1.05 && (!cut || cut(x, y))) set(x, y); } };
    const ring = (cx, cy, r) => { for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const d = Math.hypot(x - cx, y - cy); if (d > r - 0.8 && d < r + 0.5) set(x, y); } };
    const line = (x0, y0, x1, y1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2 + 1; for (let i = 0; i <= n; i++) set(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); };
    const rect = (x0, y0, w, h, cut) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (!cut || cut(x, y)) set(x, y); };
    const eye = (cx, cy, side, cut) => {
      if (shape === 'round') ell(cx, cy, 3, 3.6, cut);
      else if (shape === 'tall') rect(cx - 1, cy - 4, 3, 9, cut);
      else if (shape === 'square') rect(cx - 3, cy - 3, 7, 7, cut);
      else if (shape === 'dot') ell(cx, cy + 1, 1.7, 1.7, cut);
      else if (shape === 'wide') ell(cx, cy + 1, 4.4, 2.4, cut);
      else if (shape === 'cat') ell(cx, cy, 2.6, 4, (x, y) => Math.abs(x - cx) > 0.6 && (!cut || cut(x, y)));
      else if (shape === 'star') { line(cx - 3, cy, cx + 3, cy); line(cx, cy - 3, cx, cy + 3); line(cx - 2, cy - 2, cx + 2, cy + 2); line(cx - 2, cy + 2, cx + 2, cy - 2); }
      else if (shape === 'visor') { if (side < 0) rect(5, cy - 1, 22, 4, cut); }
    };
    const L = 10, R = 21, E = 7;
    const mouth = kind => {
      if (kind === 'smile') { for (let x = -3; x <= 3; x++) set(15.5 + x, 16 - Math.round(x * x / 5)); }
      else if (kind === 'big') { for (let x = -4; x <= 4; x++) set(15.5 + x, 14); for (let x = -3; x <= 3; x++) set(15.5 + x, 17 - Math.round(x * x / 4)); for (let x = -3; x <= 3; x++) for (let y = 15; y < 17 - Math.round(x * x / 4); y++) set(15.5 + x, y); }
      else if (kind === 'flat') line(13, 15, 18, 15);
      else if (kind === 'o') ring(15.5, 15, 1.6);
      else if (kind === 'open') ell(15.5, 15, 2.5, 1.6);
      else if (kind === 'sad') { for (let x = -3; x <= 3; x++) set(15.5 + x, 15 + Math.round(x * x / 5)); }
      else if (kind === 'wave') { for (let x = -4; x <= 4; x++) set(15.5 + x, 15 + (x % 2 ? 1 : 0)); }
    };
    switch (expr) {
      case 'blink': line(L - 3, E + 1, L + 3, E + 1); line(R - 3, E + 1, R + 3, E + 1); mouth('smile'); break;
      case 'happy': for (const c of [L, R]) { line(c - 3, E + 2, c, E - 1); line(c, E - 1, c + 3, E + 2); } mouth('big'); break;
      case 'wow': ring(L, E, 3.4); ring(R, E, 3.4); mouth('o'); break;
      case 'focus': eye(L, E + 1, -1, (x, y) => y >= E - 2 + (x - (L - 3)) * 0.6); eye(R, E + 1, 1, (x, y) => y >= E - 2 + ((R + 3) - x) * 0.6); mouth('flat'); break;
      case 'dizzy': for (const c of [L, R]) { line(c - 2.5, E - 2.5, c + 2.5, E + 2.5); line(c - 2.5, E + 2.5, c + 2.5, E - 2.5); } mouth('wave'); break;
      case 'sleepy': eye(L, E, -1, (x, y) => y >= E + 1); eye(R, E, 1, (x, y) => y >= E + 1); line(26, 2, 29, 2); line(29, 2, 26, 5); line(26, 5, 29, 5); mouth('flat'); break;
      case 'love': for (const c of [L, R]) { ell(c - 1.5, E - 1, 1.7, 1.6); ell(c + 1.5, E - 1, 1.7, 1.6); for (let y = 0; y < 4; y++) line(c - 3 + y, E + y, c + 3 - y, E + y); } mouth('big'); break;
      case 'sad': eye(L, E + 1, -1, (x, y) => y >= E - 1 + ((L + 3) - x) * 0.5); eye(R, E + 1, 1, (x, y) => y >= E - 1 + (x - (R - 3)) * 0.5); mouth('sad'); break;
      case 'talk': eye(L, E, -1); eye(R, E, 1); mouth(Math.floor(t * 8) % 2 ? 'open' : 'smile'); break;
      default: eye(L, E, -1); eye(R, E, 1); mouth('smile');
    }
    return on;
  }
  const grid = () => T.screenGrid(GW * PX, GH * PX, PX);
  let gridC = null;
  function drawFace(ctx, expr, faceId, t = 0) {
    const f = FACES[faceId] || MORE[faceId] || FACES.classic, col = COLORS[f[2]], on = cells(expr, f[1], t);
    if (!gridC) gridC = grid(); ctx.drawImage(gridC, 0, 0);
    ctx.save(); ctx.shadowColor = `rgba(${col},0.9)`; ctx.shadowBlur = 7; ctx.fillStyle = `rgb(${col})`;
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (on[y * GW + x]) { ctx.beginPath(); ctx.arc(x * PX + PX / 2, y * PX + PX / 2, PX * 0.42, 0, 6.28); ctx.fill(); }
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.beginPath(); ctx.ellipse(GW * PX * 0.3, GH * PX * 0.15, GW * PX * 0.35, GH * PX * 0.12, -0.15, 0, 6.28); ctx.fill();
  }
  // a little picture of a face (menus)
  function facePic(faceId, expr = 'idle', scale = 1) { const c = document.createElement('canvas'); c.width = GW * PX * scale; c.height = GH * PX * scale; const x = c.getContext('2d'); x.scale(scale, scale); drawFace(x, expr, faceId); return c; }

  // ---------- the body ----------
  // o: { paint, trim, face, s (size), legs, armLen, head ('thruster'|'dome'|'box'|'tall'), hat, npc }
  function make(o = {}) {
    const m = mats(), s = o.s || 1, paintM = coat(o.paint || 0xe07a3a), trimM = coat(o.trim || 0xf1ede2, 0.6);
    const root = G(), body = G(root), legL = o.legs || 1, aL = o.armLen || 1;
    const shinL = 0.34 * legL, thighL = 0.32 * legL, footH = 0.1, hipY = footH + shinL + thighL + 0.02;
    body.position.y = hipY;
    // pelvis + waist
    M(rbox(0.38, 0.16, 0.28, 0.025, 2), m.dark, 0, 0.02, 0, body);
    const torso = G(body, 0, 0.1, 0);
    M(cyl(0.12, 0.14, 0.12, 16), m.steel, 0, 0.04, 0, torso); // waist joint
    const chest = M(rbox(0.6 * (o.wide || 1), 0.5, 0.42, 0.035, 2), paintM, 0, 0.34, 0, torso);
    // trim band and chest plate with the fuel gauge (shows how much fuel you've gathered in this world)
    M(rbox(0.62 * (o.wide || 1), 0.07, 0.44, 0.012, 1), m.dark, 0, 0.16, 0, torso);
    M(rbox(0.3, 0.24, 0.06, 0.012, 1), m.bezel, 0, 0.38, 0.2, torso);
    for (const [sx, sy] of [[-0.125, 0.1], [0.125, 0.1], [-0.125, -0.1], [0.125, -0.1]]) M(cyl(0.012, 0.012, 0.012, 6), m.steel, sx, 0.38 + sy, 0.234, torso).rotation.x = Math.PI / 2;
    const gaugeBack = M(new THREE.PlaneGeometry(0.22, 0.16), m.gaugeBack, 0, 0.38, 0.238, torso);
    const fuel = M(new THREE.PlaneGeometry(0.22, 0.16), m.glassFuel.clone(), 0, 0.38, 0.242, torso); fuel.castShadow = false; fuel.userData.keep = gaugeBack.userData.keep = true;
    for (const x of [-0.11, 0.11]) M(cyl(0.012, 0.012, 0.2, 6), m.chrome, x, 0.38, 0.235, torso);
    // back: twin fuel tanks with hoses up to the head
    const back = G(torso, 0, 0.34, -0.24);
    for (const x of [-0.12, 0.12]) { M(lathe([[0, -0.2], [0.07, -0.19], [0.085, -0.15], [0.085, 0.15], [0.07, 0.19], [0, 0.2]], 18), trimM, x, 0, 0, back); M(cyl(0.088, 0.088, 0.03, 18), m.dark, x, 0.08, 0, back); M(cyl(0.088, 0.088, 0.03, 18), m.dark, x, -0.08, 0, back); }
    for (const x of [-0.12, 0.12]) { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(x, 0.2, 0), new THREE.Vector3(x * 0.9, 0.34, 0.02), new THREE.Vector3(x * 0.6, 0.46, 0.14)]); M(new THREE.TubeGeometry(c, 12, 0.02, 8), m.hose, 0, 0, 0, back); }
    // neck: a ribbed hose
    const neck = G(torso, 0, 0.6, 0);
    for (let i = 0; i < 3; i++) M(new THREE.TorusGeometry(0.07, 0.022, 8, 16), m.dark, 0, i * 0.035, 0, neck).rotation.x = Math.PI / 2;
    // ---------- head ----------
    const head = G(neck, 0, 0.1, 0), kind = o.head || 'thruster';
    let screen = null, flame = null, nozzle = null, hw = 0.62, hh = 0.44;
    if (kind === 'thruster' || kind === 'box' || kind === 'tall') {
      if (kind === 'tall') { hw = 0.46; hh = 0.56; } if (kind === 'box') { hw = 0.56; hh = 0.4; }
      if (kind === 'thruster') {
        // an engine casing: a short steel drum with chamfered rims, two bolted bands and a filler cap on top
        const prof = [[0, 0], [0.27, 0], [0.3, 0.015], [0.31, 0.045], [0.31, 0.455], [0.3, 0.485], [0.25, 0.5], [0, 0.5]];
        const cas = M(lathe(prof, 40), paintM, 0, 0, 0, head); cas.scale.z = 0.9; hh = 0.5;
        for (const y of [0.075, 0.425]) {
          const band = M(cyl(0.318, 0.318, 0.04, 40, 1, true), m.dark, 0, y, 0, head); band.scale.z = 0.9;
          for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2 + 0.22; if (Math.abs(Math.sin(a)) < 0.12 && Math.cos(a) > 0) continue; M(sph(0.011, 6), m.steel, Math.sin(a) * 0.322, y, Math.cos(a) * 0.322 * 0.9, head); }
        }
        M(cyl(0.07, 0.08, 0.05, 6), m.dark, 0, 0.52, -0.05, head); M(cyl(0.05, 0.05, 0.03, 16), m.steel, 0, 0.555, -0.05, head);
      } else {
        M(rbox(hw, hh, 0.5, 0.13, 4), paintM, 0, hh / 2, 0, head);
        M(rbox(hw + 0.02, 0.06, 0.52, 0.03, 2), trimM, 0, hh - 0.02, 0, head);
      }
      // screen: bezel + glowing display
      M(rbox(hw * 0.76, hh * 0.58, kind === 'thruster' ? 0.13 : 0.06, kind === 'thruster' ? 0.014 : 0.028, kind === 'thruster' ? 1 : 3), m.bezel, 0, hh * 0.5, kind === 'thruster' ? 0.235 : 0.24, head);
      if (kind === 'thruster') for (const [sx, sy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) M(cyl(0.013, 0.013, 0.012, 6), m.steel, sx * hw * 0.35, hh * 0.5 + sy * hh * 0.25, 0.302, head).rotation.x = Math.PI / 2;
      const c = document.createElement('canvas'); c.width = GW * PX; c.height = GH * PX; const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
      const sm = new THREE.MeshBasicMaterial({ map: t });
      screen = M(new THREE.PlaneGeometry(hw * 0.64, hh * 0.46), sm, 0, hh * 0.5, kind === 'thruster' ? 0.302 : 0.282, head); screen.castShadow = false; screen.userData = { c, t, ctx: c.getContext('2d'), keep: true };
      // side intakes: little fans in rings
      for (const sx of [-1, 1]) {
        const ear = G(head, sx * (kind === 'thruster' ? 0.33 : hw / 2 + 0.01), hh * 0.5, -0.02); ear.rotation.z = sx * Math.PI / 2;
        M(cyl(0.1, 0.1, 0.05, 20), m.dark, 0, 0.0, 0, ear); M(new THREE.TorusGeometry(0.1, 0.018, 8, 20), m.chrome, 0, 0.026, 0, ear).rotation.x = Math.PI / 2;
        const fan = G(ear, 0, 0.03, 0); for (let k = 0; k < 6; k++) { const b = M(new THREE.BoxGeometry(0.075, 0.006, 0.026), m.steel, 0, 0, 0, fan); b.rotation.y = k * Math.PI / 3; b.position.set(Math.cos(k * Math.PI / 3) * 0.04, 0, -Math.sin(k * Math.PI / 3) * 0.04); b.rotation.x = 0.4; }
        ear.userData.fan = fan; head.userData['fan' + sx] = fan;
      }
      if (kind === 'thruster') {
        // the thruster: a collar and a bell nozzle at the back of the head, pointing down and back
        nozzle = G(head, 0, hh * 0.5, -0.27); nozzle.rotation.x = 1.05; nozzle.scale.setScalar(1.15);
        M(cyl(0.13, 0.15, 0.08, 24), m.dark, 0, 0.0, 0, nozzle); M(new THREE.TorusGeometry(0.135, 0.02, 8, 24), m.chrome, 0, 0.04, 0, nozzle).rotation.x = Math.PI / 2;
        M(lathe([[0.11, 0.02], [0.09, -0.05], [0.11, -0.12], [0.17, -0.25], [0.25, -0.38], [0.26, -0.39]], 32), m.bell, 0, 0, 0, nozzle);
        // the flame: two nested cones, white-hot inside, orange-blue outside; scaled by thrust
        flame = G(nozzle, 0, -0.38, 0);
        const fo = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xff7a30, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        fo.position.y = -0.45; fo.rotation.x = Math.PI; flame.add(fo);
        const fi = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.55, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        fi.position.y = -0.28; fi.rotation.x = Math.PI; flame.add(fi);
        const ring = new THREE.Mesh(new THREE.CircleGeometry(0.19, 24), new THREE.MeshBasicMaterial({ color: 0x80b8ff, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        ring.rotation.x = Math.PI / 2; flame.add(ring);
        flame.visible = false; flame.userData = { fo, fi, ring };
      }
    } else if (kind === 'dome') {
      M(lathe([[0, 0], [0.26, 0], [0.28, 0.08], [0.27, 0.2], [0.2, 0.32], [0.1, 0.37], [0, 0.38]], 28), paintM, 0, 0, 0, head);
      M(rbox(0.34, 0.2, 0.06, 0.028, 3), m.bezel, 0, 0.17, 0.25, head);
      const c = document.createElement('canvas'); c.width = GW * PX; c.height = GH * PX; const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
      screen = M(new THREE.PlaneGeometry(0.3, 0.18), new THREE.MeshBasicMaterial({ map: t }), 0, 0.17, 0.29, head); screen.castShadow = false; screen.userData = { c, t, ctx: c.getContext('2d'), keep: true };
      hh = 0.38; hw = 0.56;
    }
    // hats for the townsfolk
    if (o.hat) hat(o.hat, head, hh, hw, m);
    // ---------- arms ----------
    const arms = [];
    for (const sx of [-1, 1]) {
      const sh = G(torso, sx * (0.33 * (o.wide || 1)), 0.5, 0);
      M(sph(0.085, 14), m.steel, 0, 0, 0, sh); M(rbox(0.16, 0.12, 0.2, 0.018, 1), paintM, sx * 0.02, 0.03, 0, sh); // shoulder cap
      const up = G(sh, sx * 0.03, -0.02, 0);
      M(cyl(0.05, 0.045, 0.22 * aL, 12), m.dark, 0, -0.11 * aL, 0, up);
      const el = G(up, 0, -0.23 * aL, 0); M(sph(0.055, 12), m.steel, 0, 0, 0, el);
      M(rbox(0.11, 0.24 * aL, 0.11, 0.016, 1), trimM, 0, -0.12 * aL, 0, el);
      const hand = G(el, 0, -0.26 * aL, 0);
      M(rbox(0.09, 0.07, 0.08, 0.025, 2), m.dark, 0, -0.02, 0, hand);
      const fingers = [];
      for (const [fx, fz, ry] of [[-0.03, 0.03, 0], [0.03, 0.03, 0], [0, -0.04, Math.PI]]) { const f = G(hand, fx, -0.05, fz); f.rotation.y = ry; M(cyl(0.016, 0.013, 0.08, 8), m.steel, 0, -0.04, 0, f); M(sph(0.016, 8), m.steel, 0, -0.08, 0, f); fingers.push(f); }
      arms.push({ sh, up, el, hand, fingers, sx });
    }
    // ---------- legs ----------
    const legs = [];
    for (const sx of [-1, 1]) {
      const hip = G(body, sx * 0.12, -0.02, 0);
      M(sph(0.075, 12), m.steel, 0, 0, 0, hip);
      M(rbox(0.14, thighL, 0.15, 0.018, 1), paintM, 0, -thighL / 2, 0, hip);
      const knee = G(hip, 0, -thighL, 0); M(sph(0.07, 12), m.steel, 0, 0, 0, knee);
      M(rbox(0.12, 0.08, 0.04, 0.02, 2), m.dark, 0, 0, 0.065, knee); // knee guard
      M(cyl(0.055, 0.045, shinL, 12), m.dark, 0, -shinL / 2, 0, knee);
      const ankle = G(knee, 0, -shinL, 0);
      M(rbox(0.16, footH, 0.28, 0.016, 1), trimM, 0, -footH / 2 + 0.01, 0.04, ankle);
      M(rbox(0.17, 0.03, 0.29, 0.012, 1), m.rubber, 0, -footH + 0.02, 0.04, ankle);
      legs.push({ hip, knee, ankle, sx });
    }
    // the thruster jet used when you hover-glide (the Roll move)
    const bjet = G(root, 0, 0.42, -0.42); bjet.visible = false; M(new THREE.ConeGeometry(0.13, 0.55, 12), m.jet, 0, 0, -0.27, bjet).rotation.x = -Math.PI / 2;
    compact(root);
    root.scale.setScalar(s);
    const R = { root, body, torso, head, neck, arms, legs, screen, flame, nozzle, fuel, bjet, paintM, trimM, paint: paintM, hipY, s, phase: Math.random() * 6, blinkT: 2 + Math.random() * 3, blink: false, face: o.face || 'classic', expr: 'idle', exprT: 0, t: 0, lastDraw: '', height: (hipY + 0.1 + 0.6 + 0.1 + hh) * s };
    drawFaceNow(R); setFuel(R, 0);
    return R;
  }
  function hat(kind, head, hh, hw, m) {
    const top = hh + 0.005;
    if (kind === 'straw') { const g = G(head, 0, top, 0); M(cyl(0.42, 0.44, 0.03, 28), coat(0xd8b46a, 0.4), 0, 0, 0, g); M(cyl(0.22, 0.25, 0.16, 24), coat(0xd8b46a, 0.4), 0, 0.09, 0, g); M(cyl(0.252, 0.252, 0.04, 24), coat(0xa83a2a, 0.3), 0, 0.03, 0, g); }
    else if (kind === 'helmet') { const g = G(head, 0, top - 0.02, 0); M(lathe([[0, 0.2], [0.18, 0.18], [0.3, 0.08], [0.34, 0.0], [0.4, -0.01], [0.4, 0.01], [0, 0.01]], 24), coat(0xe8c030, 0.8), 0, 0, 0, g); const lamp = M(cyl(0.06, 0.07, 0.06, 16), m.chrome, 0, 0.1, 0.25, g); lamp.rotation.x = Math.PI / 2; M(new THREE.CircleGeometry(0.05, 16), new THREE.MeshBasicMaterial({ color: 0xfff4c0 }), 0, 0.1, 0.282, g); }
    else if (kind === 'beanie') { const g = G(head, 0, top - 0.06, 0); M(lathe([[0.3, 0], [0.31, 0.06], [0.28, 0.14], [0.2, 0.22], [0.1, 0.26], [0, 0.27]], 24), coat(0xc0402e, 0.2), 0, 0, 0, g); M(cyl(0.32, 0.32, 0.08, 24), coat(0xf0e8d8, 0.2), 0, 0.03, 0, g); M(sph(0.08, 12), coat(0xf0e8d8, 0.2), 0, 0.3, 0, g); }
    else if (kind === 'cap') { const g = G(head, 0, top - 0.02, 0); M(lathe([[0.27, 0], [0.26, 0.08], [0.2, 0.14], [0, 0.16]], 24), coat(0x2e5a8a, 0.3), 0, 0, 0, g); const v = M(cyl(0.2, 0.2, 0.02, 20, 1), coat(0x2e5a8a, 0.3), 0, 0.01, 0.22, g); v.scale.z = 0.7; }
    else if (kind === 'goggles') { const g = G(head, 0, top - 0.1, 0); M(new THREE.TorusGeometry(hw * 0.52, 0.025, 8, 28), m.rubber, 0, 0, 0, g).rotation.x = Math.PI / 2; for (const x of [-0.1, 0.1]) { const l = M(cyl(0.07, 0.07, 0.05, 16), m.chrome, x, 0.03, 0.26, g); l.rotation.x = Math.PI / 2; } }
    else if (kind === 'chef') { const g = G(head, 0, top, 0); M(cyl(0.24, 0.24, 0.12, 24), coat(0xf6f4ee, 0.1), 0, 0.06, 0, g); for (let k = 0; k < 6; k++) M(sph(0.12, 12), coat(0xf6f4ee, 0.1), Math.cos(k) * 0.12, 0.2, Math.sin(k) * 0.12, g); }
    else if (kind === 'scarf') { const g = G(head, 0, -0.08, 0); M(new THREE.TorusGeometry(0.16, 0.06, 10, 20), coat(0x3a8a6a, 0.2), 0, 0, 0, g).rotation.x = Math.PI / 2; }
  }
  function drawFaceNow(R) {
    if (!R.screen) return; let e = R.expr; if (e === 'idle' && R.blink) e = 'blink';
    const k = R.face + e + (e === 'talk' ? Math.floor(R.t * 8) % 2 : ''); if (k === R.lastDraw) return; R.lastDraw = k;
    const u = R.screen.userData; drawFace(u.ctx, e, R.face, R.t); u.t.needsUpdate = true;
  }
  function show(R, expr, secs = 1.5) { R.expr = expr; R.exprT = secs; }
  function setFace(R, f) { R.face = f; R.lastDraw = ''; }
  function setFuel(R, f) { if (!R.fuel) return; f = Math.max(0.02, Math.min(1, f)); R.fuel.scale.y = f; R.fuel.position.y = 0.38 - 0.08 * (1 - f); }
  function setPaint(R, col) { R.paintM.color.set(col); }
  const ease = (a, b, k) => a + (b - a) * k;
  function compact(root) {
    const nodes = []; root.traverse(o => { if (!o.isMesh) nodes.push(o); });
    for (const n of nodes) {
      const by = new Map();
      for (const c of n.children) if (c.isMesh && !c.children.length && !c.userData.keep && !c.material.transparent) { const k = c.material.uuid; if (!by.has(k)) by.set(k, []); by.get(k).push(c); }
      for (const list of by.values()) {
        if (list.length < 2) continue;
        const geos = list.map(c => { c.updateMatrix(); let g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone(); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g.applyMatrix4(c.matrix); });
        const m = new THREE.Mesh(Build.merge(geos), list[0].material); m.castShadow = true; n.add(m); for (const c of list) n.remove(c);
      }
    }
  }
  function tick(R, dt, st) {
    R.t += dt; const t = R.t, k = Math.min(1, dt * 12);
    R.exprT -= dt; if (R.exprT <= 0 && R.expr !== 'idle') R.expr = 'idle';
    R.blinkT -= dt; if (R.blinkT <= 0) { R.blink = !R.blink; R.blinkT = R.blink ? 0.12 : 2 + Math.random() * 3.5; }
    drawFaceNow(R);
    // the flame, and the little fans in the head spinning faster when the thruster works
    if (R.flame) { const th = st.thrust || 0; R.flame.visible = th > 0.02; if (R.flame.visible) { const f = R.flame.userData, fl = 0.85 + Math.random() * 0.3; R.flame.scale.set(0.7 + th * 0.4, th * fl * 1.4, 0.7 + th * 0.4); f.fo.material.opacity = 0.35 + th * 0.3; } }
    if (R.head.userData.fan1) { const v = dt * (6 + 30 * (st.thrust || 0)); R.head.userData.fan1.rotation.y += v; R.head.userData['fan-1'].rotation.y -= v; }
    // hover-gliding (the Roll move): tucked up small, riding low over the ground on the thruster
    const rolling = !!(st.roll > 0 || st.rolled);
    R.bjet.visible = rolling && st.thrust > 0.05; if (R.bjet.visible) R.bjet.scale.set(1, 1, 0.8 + Math.sin(t * 50) * 0.12 + (st.roll || 0) / 20);
    const sp = st.speed || 0, run = Math.min(1, sp * 1.2);
    R.phase += dt * (sp > 0.02 && !st.air ? 4 + sp * 8 : 3);
    const ph = R.phase, sw = Math.sin(ph);
    // one-shot moves: a squash when you land, a flip when you double jump
    if (R.wasAir && !st.air && !st.hang && !st.climb) R.landT = Math.min(0.22, 0.08 + Math.max(0, -(R.lastVy || 0)) * 0.012);
    R.wasAir = st.air; R.lastVy = st.vy; R.landT = Math.max(0, (R.landT || 0) - dt);
    if (R.flipT) { R.flipT = Math.max(0, R.flipT - dt); if (!st.air) R.flipT = 0; }
    const pose = { hip: [0, 0], knee: [0.08, 0.08], arm: [0, 0], out: [0.12, 0.12], elbow: [-0.25, -0.25], lean: 0, bob: 0, sway: 0, twist: 0, look: 0, turn: 0 };
    const set = (k, l, rr) => { pose[k] = [l, rr]; };
    if (rolling) {
      // gliding: knees tucked up, arms back like a skier, leaning into it, a little bob on the jet
      const b = Math.sin(t * 7) * 0.03; set('hip', -1.5, -1.5); set('knee', 2.2, 2.2); set('arm', 0.7, 0.7); set('out', 0.35, 0.35); set('elbow', -0.5, -0.5); pose.lean = 0.95; pose.bob = 0.42 - R.hipY + b; pose.look = -0.7;
    } else if (st.hang) {
      // hanging from an edge: arms up, legs swinging a little
      const s2 = Math.sin(t * 2.2) * 0.18; set('arm', -2.95, -2.95); set('out', 0.22, 0.22); set('elbow', -0.15, -0.15); set('hip', 0.15 + s2, 0.15 - s2); set('knee', 0.35, 0.45); pose.lean = -0.08; pose.look = -0.35;
    } else if (st.climb) {
      // scrambling up: arms reach in turn, legs push in turn
      const c = Math.sin(t * 13); set('arm', -2.5 + c * 0.5, -2.5 - c * 0.5); set('elbow', -0.5 - Math.max(0, c) * 0.4, -0.5 - Math.max(0, -c) * 0.4); set('out', 0.2, 0.2); set('hip', -0.7 - c * 0.45, -0.7 + c * 0.45); set('knee', 1.1 + c * 0.3, 1.1 - c * 0.3); pose.lean = -0.15; pose.look = -0.4;
    } else if (st.dive) {
      set('arm', -3.0, -3.0); set('out', 0.05, 0.05); set('elbow', 0, 0); set('hip', 0.3, 0.25); set('knee', 0.15, 0.25); pose.lean = 1.25;
    } else if (st.air) {
      if (st.thrust > 0.3) {
        // riding the thruster: arms out for balance, legs hanging and swaying
        const s2 = Math.sin(t * 3) * 0.12; set('arm', 0.25, 0.25); set('out', 0.75 + s2, 0.75 - s2); set('elbow', -0.35, -0.35); set('hip', 0.1 + s2, 0.1 - s2); set('knee', 0.35, 0.3); pose.lean = 0.05;
      } else if (st.vy > 0) {
        // going up: one knee tucked, arms thrown up
        set('arm', -1.9, -0.9); set('out', 0.35, 0.45); set('elbow', -0.6, -0.4); set('hip', -1.0, -0.2); set('knee', 1.5, 0.5); pose.lean = 0.12; pose.look = -0.15;
      } else {
        // falling: legs reach down for the floor, arms flail when it's a long drop
        const fl = Math.min(1, -st.vy / 14), f = Math.sin(t * 16) * fl; set('arm', -1.3 + f * 0.4, -1.3 - f * 0.4); set('out', 0.8 + fl * 0.3, 0.8 + fl * 0.3); set('elbow', -0.4, -0.4); set('hip', -0.35, -0.15); set('knee', 0.6, 0.35); pose.lean = 0.05 - fl * 0.1; pose.look = 0.15 * fl;
      }
    } else if (sp > 0.02) {
      // walking to running: the lifted leg bends, arms swing against the legs, a bob on each step and a sway
      const a = 0.55 + run * 0.4, lift = 0.35 + run * 0.9;
      for (const [i, s] of [[0, 1], [1, -1]]) { const q = sw * s; pose.hip[i] = -q * a; pose.knee[i] = 0.12 + Math.max(0, Math.cos(ph) * s) * lift; pose.arm[i] = q * (0.55 + run * 0.5); pose.elbow[i] = -0.3 - run * 0.9; pose.out[i] = 0.1 + run * 0.06; }
      pose.lean = 0.06 + run * 0.22; pose.bob = Math.abs(Math.cos(ph)) * (0.03 + run * 0.05); pose.sway = sw * 0.05 * (1 - run * 0.5); pose.twist = sw * (0.12 + run * 0.1);
    } else {
      // standing: breathing, looking about now and then
      const br = Math.sin(t * 2.0); set('arm', br * 0.03, -br * 0.03); set('out', 0.13 + br * 0.02, 0.13 + br * 0.02); pose.bob = br * 0.008; pose.turn = Math.sin(t * 0.37) * 0.3 + Math.sin(t * 0.13) * 0.2; pose.look = Math.sin(t * 0.29) * 0.08;
    }
    if (st.carry) { set('arm', -1.45, -1.45); set('elbow', -0.55, -0.55); set('out', 0.05, 0.05); }
    if (st.cheer) { const c = Math.sin(t * 12) * 0.25; set('arm', -2.8 + c, -2.8 - c); set('out', 0.5, 0.5); set('elbow', -0.2, -0.2); pose.bob = Math.abs(Math.sin(t * 8)) * 0.12; }
    if (st.wave) { pose.arm[1] = -2.6 + Math.sin(t * 9) * 0.3; pose.elbow[1] = -0.3; }
    // landing: knees give, body dips
    if (R.landT > 0) { const q = Math.sin(R.landT / 0.22 * Math.PI) ; pose.knee = pose.knee.map(v => v + q * 0.9); pose.hip = pose.hip.map(v => v - q * 0.45); pose.bob -= q * 0.12; pose.lean += q * 0.2; }
    const kk = st.air || R.landT > 0 ? Math.min(1, dt * 16) : k;
    R.legs.forEach((L, i) => { const j = L.sx > 0 ? 1 : 0; L.hip.rotation.x = ease(L.hip.rotation.x, pose.hip[j], kk); L.knee.rotation.x = ease(L.knee.rotation.x, pose.knee[j], kk); L.ankle.rotation.x = -L.hip.rotation.x - L.knee.rotation.x * 0.7; });
    R.arms.forEach(A => { const j = A.sx > 0 ? 1 : 0; A.sh.rotation.x = ease(A.sh.rotation.x, pose.arm[j], kk); A.sh.rotation.z = ease(A.sh.rotation.z, A.sx * pose.out[j], kk); A.el.rotation.x = ease(A.el.rotation.x, pose.elbow[j], kk); });
    R.body.position.y = R.hipY + pose.bob;
    const flip = R.flipT ? -(1 - R.flipT / 0.5) * Math.PI * 2 : 0;
    R.body.rotation.x = R.flipT ? pose.lean + flip : ease(R.body.rotation.x, pose.lean, kk);
    R.body.rotation.z = ease(R.body.rotation.z, pose.sway, k);
    if (R.torso) R.torso.rotation.y = ease(R.torso.rotation.y, pose.twist, k);
    R.head.rotation.x = ease(R.head.rotation.x, st.look || pose.look, k * 0.5);
    R.head.rotation.y = ease(R.head.rotation.y, st.turn || pose.turn - pose.twist, k * 0.3);
  }
  return { make, tick, show, setFace, setPaint, setFuel, facePic, FACES };
})();
