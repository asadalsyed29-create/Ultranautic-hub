// Nautic Online's wardrobe in the other hub games (Carrier Night, Space Track Builder, Space Fruit Garden).
// It uses Nautic Online's own lists and models (online/js/gl.js, custom.js, models.js and fx.js are loaded
// before this file) and the same saved look, coins and unlocks (localStorage funz.*), so what you wear is the
// same in every game, and a new hat or skin added to Nautic Online shows up here by itself.
// If those files didn't load (offline before they were saved), the games keep their old plain ball.
const Wardrobe = (() => {
  const OK = !!(window.THREE && typeof SKINS !== 'undefined' && typeof HATS !== 'undefined' && typeof TRAILS !== 'undefined' && typeof COLORS !== 'undefined'
    && typeof Progress === 'function' && typeof hatModel === 'function' && typeof MeshBuilder === 'function' && typeof BALL_FS === 'string');
  const store = {
    get(k, d) { try { const v = localStorage.getItem('funz.' + k); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('funz.' + k, v); } catch (e) { } },
    json(k, d) { try { const v = JSON.parse(store.get(k, 'null')); return v == null ? d : v; } catch (e) { return d; } },
  };
  const KINDS = ['skin', 'color', 'color2', 'hat', 'trail'];
  const START = { skin: 'band', color: '#5aa9ff', color2: '#e8eef7', hat: 'none', trail: 'dust' };
  const PLAIN = { skin: 'plain', color: '#48d6ac', color2: '#e8eef7', hat: 'none', trail: 'none' };
  let owner = false, prog = null;
  const P = () => prog || (prog = new Progress(store));
  const LISTS = () => ({ skin: SKINS, hat: HATS, trail: TRAILS });
  const valid = (k, v) => typeof v === 'string' && (k === 'color' || k === 'color2' ? COLORS.includes(v) : !!(LISTS()[k] && Object.prototype.hasOwnProperty.call(LISTS()[k], v)));
  // what you wear now (anything you don't own any more falls back to the plain thing, like in Nautic Online)
  function look() {
    if (!OK) return null;
    const L = {};
    for (const k of KINDS) { const v = store.get(k, START[k]); L[k] = valid(k, v) && P().owns(k, v, owner) ? v : PLAIN[k]; }
    return L;
  }
  // someone else's look from the network: only real things
  function clean(w) {
    if (!OK || !w || typeof w !== 'object') return null;
    const L = {}; for (const k of KINDS) L[k] = valid(k, w[k]) ? w[k] : PLAIN[k];
    return L;
  }
  const colsOf = L => { const S = SKINS[L.skin]; return S && S.cols ? S.cols : [L.color, L.color2]; };

  // ---------- the ball: Nautic Online's own skin patterns, lit by the game's lights ----------
  const U = { uTime: { value: 0 }, uSun: { value: new THREE.Vector3(0.45, 0.75, 0.5).normalize() }, uSky: { value: new THREE.Vector3(0.5, 0.55, 0.68) }, uGround: { value: new THREE.Vector3(0.28, 0.26, 0.3) } };
  let SKIN_FNS = '', SKIN_BODY = '';
  if (OK) {
    const a = BALL_FS.indexOf('float h3('), b = BALL_FS.indexOf('void main(){'), c = BALL_FS.indexOf('vec3 p=normalize(vL)'), d = BALL_FS.indexOf('float d=max(dot(n,uSun)');
    if (a > 0 && b > a && c > b && d > c) {
      SKIN_FNS = BALL_FS.slice(a, b);
      SKIN_BODY = BALL_FS.slice(c, d).replace(/\bvL\b/g, 'vSkL').replace(/\bvN\b/g, 'vSkN').replace(/\bvR\b/g, 'vSkR');
    }
  }
  const SPHERE = window.THREE ? new THREE.SphereGeometry(1, 40, 24) : null;
  const OUT_COL = new THREE.Color(0.1, 0.1, 0.16);
  const OUT_BALL = window.THREE ? new THREE.MeshBasicMaterial({ color: OUT_COL, side: THREE.BackSide }) : null;
  function ballMaterial(L) {
    const [A, B] = colsOf(L), sk = (SKINS[L.skin] || SKINS.plain).n, clear = typeof CLEAR_SKINS !== 'undefined' && CLEAR_SKINS.includes(sk);
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.38, metalness: 0.05, transparent: clear, depthWrite: !clear });
    const uA = { value: new THREE.Vector3(...hex(A).slice(0, 3)) }, uB = { value: new THREE.Vector3(...hex(B).slice(0, 3)) }, uSkin = { value: sk }, uR3 = { value: new THREE.Matrix3() };
    m.userData.skin = { uA, uB, uSkin, uR3 };
    if (!SKIN_BODY) { m.color.set(A); return m; }
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uA, uB, uSkin, uR3, uTime: U.uTime, uSun: U.uSun, uSky: U.uSky, uGround: U.uGround });
      s.vertexShader = 'varying vec3 vSkL;varying vec3 vSkN;varying vec3 vSkR;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSkL=position;vSkN=mat3(modelMatrix)*position;vSkR=(modelMatrix*vec4(position,1.0)).xyz-cameraPosition;');
      s.fragmentShader = 'varying vec3 vSkL;varying vec3 vSkN;varying vec3 vSkR;\nuniform vec3 uA;uniform vec3 uB;uniform float uSkin;uniform float uTime;uniform vec3 uSun;uniform vec3 uSky;uniform vec3 uGround;uniform mat3 uR3;\n' + SKIN_FNS +
        s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nvec3 skCol=vec3(0.0);float skGlow=0.0;{\n' + SKIN_BODY + '\nskCol=pow(max(col,vec3(0.0)),vec3(2.2));skGlow=glow;diffuseColor.rgb=skCol;diffuseColor.a*=alpha;}\n')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=skCol*skGlow*1.15;');
    };
    m.customProgramCacheKey = () => 'nautic-skin';
    return m;
  }

  // ---------- hats: Nautic Online's models, turned into three.js meshes ----------
  const hatGeos = new Map();
  const toLin = v => Math.pow(v, 2.2);
  const fakeGL = {
    mesh(data, idx) {
      const n = data.length / 10, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 4), glow = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const o = i * 10, a = data[o + 9];
        pos.set([data[o], data[o + 1], data[o + 2]], i * 3); nor.set([data[o + 3], data[o + 4], data[o + 5]], i * 3);
        col.set([toLin(data[o + 6]), toLin(data[o + 7]), toLin(data[o + 8]), a < 0.5 ? a * 2 : 1], i * 4);
        glow[i] = Math.abs(a - 0.9) < 0.02 ? 1 : 0;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setAttribute('aGlow', new THREE.BufferAttribute(glow, 1));
      // see-through parts (glass, lenses) drawn after the solid ones
      const solid = [], clear = [];
      for (let t = 0; t < idx.length; t += 3) (col[idx[t] * 4 + 3] < 1 || col[idx[t + 1] * 4 + 3] < 1 ? clear : solid).push(idx[t], idx[t + 1], idx[t + 2]);
      g.setIndex([...solid, ...clear]); g.addGroup(0, solid.length, 0); if (clear.length) g.addGroup(solid.length, clear.length, 1);
      g.computeBoundingSphere();
      return g;
    },
  };
  const glowPatch = s => {
    s.vertexShader = 'attribute float aGlow;varying float vGlow;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow=aGlow;');
    s.fragmentShader = 'varying float vGlow;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vGlow*1.4;');
  };
  const HAT_MATS = window.THREE ? [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0 }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0, transparent: true, depthWrite: false })] : null;
  if (HAT_MATS) for (const m of HAT_MATS) { m.onBeforeCompile = glowPatch; m.customProgramCacheKey = () => 'nautic-hat'; }
  const HAT_OUT = window.THREE ? new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uCol: { value: OUT_COL } },
    vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*0.016,1.0);}',
    fragmentShader: 'uniform vec3 uCol;void main(){gl_FragColor=vec4(uCol,1.0);}' }) : null;
  function hatGeo(id) {
    if (!hatGeos.has(id)) { let g = null; try { g = hatModel(fakeGL, id); } catch (e) { console.warn('hat', id, e); } hatGeos.set(id, g); }
    return hatGeos.get(id);
  }

  // a player: a group that stays upright (move it), with the ball inside it (roll it) and the hat on top (it turns
  // to face where you're going, the hat doesn't roll), just like in Nautic Online
  function avatar(L, r = 0.5) {
    const g = new THREE.Group();
    const ball = new THREE.Mesh(SPHERE, ballMaterial(L)); ball.scale.setScalar(r); ball.castShadow = true; g.add(ball);
    const out = new THREE.Mesh(SPHERE, OUT_BALL); out.scale.setScalar(1.045); ball.add(out);
    let hat = null;
    if (L.hat && L.hat !== 'none') {
      const geo = hatGeo(L.hat);
      if (geo) { hat = new THREE.Group(); const k = r / 0.45; hat.scale.setScalar(k); const hm = new THREE.Mesh(geo, HAT_MATS); hm.castShadow = true; hat.add(hm, new THREE.Mesh(geo, HAT_OUT)); g.add(hat); }
    }
    g.userData.wd = { ball, hat, look: L, r, hd: 0, lp: null, id: Math.random() };
    return g;
  }
  const ballOf = g => (g && g.userData.wd ? g.userData.wd.ball : g);
  // roll the ball (q = this frame's turn)
  function roll(g, q) { ballOf(g).quaternion.premultiply(q); }

  // ---------- trails: Nautic Online's particles, drawn the same way ----------
  const fx = OK && typeof Particles === 'function' ? new Particles() : null;
  let fxMesh = null, fxIb = null, fxMat = null, clock = 0;
  const PART_VS3 = `attribute vec3 aP;attribute vec3 aO;attribute vec4 aC;attribute float aS;
uniform vec3 uRight;uniform vec3 uUp;uniform float uFogD;
varying vec2 vUV;varying vec4 vC;varying float vS;varying float vF;
void main(){vec3 w=aP+(uRight*aO.x+uUp*aO.y)*aO.z;vUV=aO.xy;vC=aC;vS=aS;vF=clamp(1.0-exp(-pow(length(w-cameraPosition)*uFogD,2.0)),0.0,1.0);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.0);}`;
  function attach(scene) {
    if (!fx || typeof PART_FS !== 'string') return;
    const MAX = 1600, g = new THREE.BufferGeometry(); fxIb = new THREE.InterleavedBuffer(new Float32Array(MAX * 4 * 11), 11); fxIb.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aP', new THREE.InterleavedBufferAttribute(fxIb, 3, 0)); g.setAttribute('aO', new THREE.InterleavedBufferAttribute(fxIb, 3, 3));
    g.setAttribute('aC', new THREE.InterleavedBufferAttribute(fxIb, 4, 6)); g.setAttribute('aS', new THREE.InterleavedBufferAttribute(fxIb, 1, 10));
    const idx = new Uint16Array(MAX * 6); for (let k = 0; k < MAX; k++) idx.set([k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3], k * 6);
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    fxMat = new THREE.ShaderMaterial({ vertexShader: PART_VS3, fragmentShader: PART_FS.replace(typeof PREC === 'string' ? PREC : '', ''), transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      uniforms: { uRight: { value: new THREE.Vector3(1, 0, 0) }, uUp: { value: new THREE.Vector3(0, 1, 0) }, uFogD: { value: 0 }, uFog: { value: new THREE.Vector3() } } });
    fxMesh = new THREE.Mesh(g, fxMat); fxMesh.frustumCulled = false; fxMesh.renderOrder = 10; scene.add(fxMesh);
  }
  // call for each player every frame: turns the hat and leaves the trail. grounded: on the floor (dust only shows there)
  function step(g, dt, grounded = true) {
    const w = g && g.userData.wd; if (!w || !dt) return;
    const p = g.position, lp = w.lp || [p.x, p.y, p.z], dx = p.x - lp[0], dy = p.y - lp[1], dz = p.z - lp[2], mv = Math.hypot(dx, dz);
    if (w.hat) {
      if (mv > 0.004 && mv < 3) { const want = Math.atan2(-dz, dx); let d = want - w.hd; d = Math.atan2(Math.sin(d), Math.cos(d)); w.hd += d * Math.min(1, 0.25); }
      w.hat.rotation.y = w.hd;
    }
    if (fx && fxMesh && g.visible && w.look.trail !== 'none' && mv < 3) fx.trail(w.id, w.look.trail, [p.x, p.y, p.z], [dx / dt, dy / dt, dz / dt], w.r, grounded, dt, clock);
    w.lp = [p.x, p.y, p.z];
    const sk = w.ball.material.userData.skin; if (sk) { w.ball.updateMatrixWorld(); sk.uR3.value.setFromMatrix4(w.ball.matrixWorld); }
  }
  // once a frame: the skins that move (lava, galaxy, storm...) and the trail particles
  function update(dt, camera) {
    clock += dt; U.uTime.value = clock % 10000;
    if (!fx || !fxMesh) return;
    fx.update(dt);
    const n = fx.fill(); fxIb.array.set(fx.data.subarray(0, n * 44)); fxIb.needsUpdate = true; fxMesh.geometry.setDrawRange(0, n * 6); fxMesh.visible = n > 0;
    if (camera) { camera.updateMatrixWorld(); fxMat.uniforms.uRight.value.setFromMatrixColumn(camera.matrixWorld, 0).normalize(); fxMat.uniforms.uUp.value.setFromMatrixColumn(camera.matrixWorld, 1).normalize(); }
  }

  // ---------- little pictures for the wardrobe (the same ones Nautic Online makes) ----------
  let thumbs = null;
  function thumbMaker() {
    if (thumbs !== null) return thumbs;
    try { const c = document.createElement('canvas'); c.width = c.height = 128; thumbs = { c, gfx: new GL(c, true), hats: {}, cache: new Map() }; thumbs.gfx.gl.viewport(0, 0, 128, 128); }
    catch (e) { thumbs = false; }
    return thumbs;
  }
  function thumb(skin, hat, A, B) {
    const T = thumbMaker(); if (!T) return '';
    if (SKINS[skin] && SKINS[skin].cols) { A = SKINS[skin].cols[0]; B = SKINS[skin].cols[1]; }
    const key = skin + '|' + hat + '|' + A + '|' + B; if (T.cache.has(key)) return T.cache.get(key);
    const G2 = T.gfx, gl = G2.gl, tall = hat !== 'none', eye = tall ? [0, 0.75, 2.6] : [0, 0.35, 2.2];
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND);
    const vp = M4.mul(M4.persp(tall ? 0.62 : 0.5, 1, 0.1, 50), M4.lookAt(eye, [0, tall ? 0.18 : 0, 0], [0, 1, 0]));
    G2.begin({ vp, eye, sun: [0.45, 0.75, 0.5], sunC: [0.75, 0.72, 0.64], sky: [0.5, 0.55, 0.68], ground: [0.28, 0.26, 0.3], fog: [0, 0, 0], fogD: 0, time: 1, horizon: [0.6, 0.75, 0.95], lp: new Float32Array(32), lc: new Float32Array(24) });
    const M = M4.model([0, 0, 0], M4.mul3(M4.rotY(0.5), M4.rotX(0.25)), 0.45), sk = (SKINS[skin] || SKINS.plain).n;
    const a = new Float32Array(hex(A).slice(0, 3)), b = new Float32Array(hex(B).slice(0, 3));
    if (CLEAR_SKINS.includes(sk)) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
    G2.ball(M, sk, a, b); G2.ball(M, sk, a, b, 1, 0.045); gl.disable(gl.BLEND);
    if (hat !== 'none') { const h = T.hats[hat] || (T.hats[hat] = hatModel(G2, hat)); G2.mat(1, 0.35, 0.7); const HM = M4.model([0, 0, 0], M4.rotY(-0.9), 1); G2.draw(h, HM); G2.outline(h, HM, 0.016); }
    const url = T.c.toDataURL(); T.cache.set(key, url); return url;
  }

  // ---------- the wardrobe panel ----------
  const W_TABS = [['skin', 'Skins'], ['color', 'Color'], ['color2', 'Second color'], ['hat', 'Hats'], ['trail', 'Trails']];
  const KIND_NAME = { skin: 'Skins', hat: 'Hats', trail: 'Trails', color: 'Colors' };
  const nameOf = (kind, id) => kind === 'skin' ? SKINS[id].name : kind === 'hat' ? HATS[id].name : kind === 'trail' ? TRAILS[id].name : kind === 'color2' ? 'Second color' : 'Color';
  let panel = null, wTab = 'skin', sure = null, onWear = null, onClose = null;
  const CSS = `#wardPanel{left:8px;right:8px;top:8px;bottom:8px;width:auto;max-width:none}
#wardPanel .wTabs{display:flex;gap:4px;overflow-x:auto;flex:none;scrollbar-width:none}#wardPanel .wTabs button{flex:1 0 auto;white-space:nowrap}
#wardPanel .wTabs button.on{outline:2px solid #fff;outline-offset:-2px}
#wardPanel .wGrid{overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:6px;align-content:start;flex:1;min-height:0;touch-action:pan-y}
#wardPanel .wGrid button{position:relative;height:104px;min-height:104px;padding:2px;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden}
#wardPanel .wGrid button img{width:100%;height:100%;object-fit:contain;pointer-events:none}
#wardPanel .wGrid button.on{outline:2px solid #fff;outline-offset:-2px}
#wardPanel .wGrid button.locked img,#wardPanel .wGrid button.locked .trailDots{opacity:.45}
#wardPanel .wGrid button .lk{position:absolute;left:2px;right:2px;bottom:2px;font-size:10px;font-weight:700;background:rgba(10,12,16,.85);padding:1px 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#wardPanel .wGrid button .lk.c{color:#ffd27a}#wardPanel .wGrid button .lk.q{color:#b8e8ff}
#wardPanel .wGrid button .nm{font-size:11px;margin-bottom:4px}
#wardPanel .trailDots{display:flex;flex-wrap:wrap;gap:3px;justify-content:center;padding:4px}#wardPanel .trailDots i{width:10px;height:10px;border-radius:50%;display:block}
#wardPanel .wSec{grid-column:1/-1;font-size:13px;font-weight:700;opacity:.75;padding:4px 2px 0}
#wardPanel .wInfo{flex:none;margin:0;font-size:13px;opacity:.85;min-height:18px}
#wardPanel{z-index:40}`;
  function build() {
    if (panel) return panel;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    panel = document.createElement('div'); panel.id = 'wardPanel'; panel.className = 'panel hidden';
    panel.innerHTML = '<div class="pHead"><b>Wardrobe</b><span class="wCoins"></span><button class="closeX">Close</button></div><div class="wTabs"></div><div class="wGrid"></div><p class="wInfo"></p>';
    panel.querySelector('.closeX').onclick = close;
    for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'touchstart', 'touchmove', 'keydown']) panel.addEventListener(ev, e => e.stopPropagation());
    document.body.appendChild(panel);
    return panel;
  }
  const $p = s => panel.querySelector(s);
  function info(t) {
    const L = look(); $p('.wInfo').textContent = t || ('Wearing: ' + SKINS[L.skin].name + ' skin, ' + HATS[L.hat].name + (L.hat === 'none' ? ' hat' : '') + ', ' + TRAILS[L.trail].name + ' trail. The same look as in Nautic Online.');
  }
  function lockText(kind, id) {
    const l = P().lockOf(kind, id); if (!l) return null;
    if (l.owner) return { t: 'Owner', c: 'c' };
    if (l.quest) { const q = QUESTS.find(q => q.id === l.quest); return { t: 'Quest', c: 'q', q }; }
    return { t: l.coins + ' coins', c: 'c', coins: l.coins };
  }
  function wear(kind, id) { store.set(kind, id); render(); if (onWear) onWear(look()); }
  function tile(kind, id, L, tag) {
    const b = document.createElement('button'), owns = P().owns(kind, id, owner), lk = owns ? null : lockText(kind, id), name = nameOf(kind, id);
    if (L[kind] === id) b.classList.add('on'); if (!owns) b.classList.add('locked');
    if (kind === 'color' || kind === 'color2') b.style.background = 'radial-gradient(circle at 35% 30%,rgba(255,255,255,.55),transparent 45%),' + id;
    else if (kind === 'trail') {
      const T = typeof TRAIL_FX !== 'undefined' && TRAIL_FX[id]; b.innerHTML = '<span class="nm"></span><div class="trailDots"></div>'; b.querySelector('.nm').textContent = name;
      const dots = b.querySelector('.trailDots'); (T ? (T.cols || ['#ff5f5f', '#ffd24a', '#7be36b', '#5aa9ff', '#b48cff']) : ['#555']).slice(0, 5).forEach(c => { const i = document.createElement('i'); i.style.background = c; dots.appendChild(i); });
    } else { const img = document.createElement('img'); img.alt = ''; img.src = kind === 'skin' ? thumb(id, 'none', L.color, L.color2) : thumb(L.skin, id, L.color, L.color2); b.appendChild(img); }
    b.title = name;
    if (tag || lk) { const t = document.createElement('span'); t.className = 'lk ' + (tag ? 'c' : lk.c); t.textContent = sure === kind + ':' + id ? 'Tap to buy' : tag || lk.t; b.appendChild(t); }
    b.onclick = () => {
      if (owns) { sure = null; wear(kind, id); return; }
      if (lk.coins) {
        const pr = (prog = new Progress(store)); // read again: Nautic Online may have changed your coins
        if (pr.coins < lk.coins) { sure = null; info('You need ' + lk.coins + ' coins for ' + name + '. You have ' + pr.coins + '. Get coins in Nautic Online.'); return; }
        if (sure !== kind + ':' + id) { sure = kind + ':' + id; render(); info('Buy ' + name + ' for ' + lk.coins + ' Nautic Online coins? Tap it again to buy.'); return; }
        sure = null; if (pr.buy(kind, id)) wear(kind, id);
      } else if (lk.q) info(name + ' unlocks in Nautic Online when you finish the quest "' + lk.q.name + '": ' + lk.q.desc + '.');
      else info(name + ' is only for the owner.');
    };
    return b;
  }
  function render() {
    if (!panel || panel.classList.contains('hidden')) return;
    $p('.wCoins').textContent = owner ? 'Owner: you have everything' : P().coins + ' Nautic Online coins';
    const tabs = $p('.wTabs'); tabs.textContent = '';
    const T = [...W_TABS, ['shop', 'Shop']]; if (owner) T.push(['owner', 'Owner']);
    if (!T.some(t => t[0] === wTab)) wTab = 'skin';
    for (const [k, n] of T) { const b = document.createElement('button'); b.textContent = n; if (k === wTab) b.className = 'on'; b.onclick = () => { wTab = k; sure = null; render(); }; tabs.appendChild(b); }
    const grid = $p('.wGrid'); grid.textContent = ''; const L = look();
    const idsOf = kind => kind === 'color' || kind === 'color2' ? COLORS : Object.keys(LISTS()[kind]);
    const head = t => { const h = document.createElement('div'); h.className = 'wSec'; h.textContent = t; grid.appendChild(h); };
    if (wTab === 'shop') {
      for (const kind of ['skin', 'hat', 'trail', 'color']) {
        const list = idsOf(kind).filter(id => { const l = P().lockOf(kind, id); return l && l.coins; }); if (!list.length) continue;
        head(KIND_NAME[kind]);
        for (const id of list) grid.appendChild(tile(kind, id, L, P().owns(kind, id, owner) ? 'Yours' : null));
      }
      info(owner ? 'You own everything in the shop already.' : 'Buy with your Nautic Online coins. Gadgets are only in Nautic Online.');
      return;
    }
    if (wTab === 'owner') {
      head('Skins'); for (const id of Object.keys(SKINS).filter(id => ownerOnly('skin', id))) grid.appendChild(tile('skin', id, L));
      head('Hats'); for (const id of Object.keys(HATS).filter(id => ownerOnly('hat', id))) grid.appendChild(tile('hat', id, L));
      head('Trails'); for (const id of Object.keys(TRAILS).filter(id => ownerOnly('trail', id))) grid.appendChild(tile('trail', id, L));
      head('Colors'); for (const id of COLORS.filter(id => ownerOnly('color', id))) grid.appendChild(tile('color', id, L)); for (const id of COLORS.filter(id => ownerOnly('color', id))) grid.appendChild(tile('color2', id, L, '2nd'));
      info('Special things only the owner can wear.');
      return;
    }
    const ids = idsOf(wTab).filter(id => !ownerOnly(wTab, id));
    ids.sort((a, b) => P().owns(wTab, b, owner) - P().owns(wTab, a, owner));
    for (const id of ids) grid.appendChild(tile(wTab, id, L));
    info(null);
  }
  function open(opts = {}) {
    if (!OK) return false;
    build(); onWear = opts.onWear || null; onClose = opts.onClose || null; sure = null;
    prog = new Progress(store); panel.classList.remove('hidden'); render(); return true;
  }
  function close() { if (!panel || panel.classList.contains('hidden')) return; panel.classList.add('hidden'); if (onClose) onClose(); }
  const isOpen = () => !!panel && !panel.classList.contains('hidden');
  // a picture of your ball for the menu
  function preview(canvas) {
    const L = look(); if (!L || !canvas) return;
    const url = thumb(L.skin, L.hat, L.color, L.color2); if (!url) return;
    const im = new Image(); im.onload = () => { const x = canvas.getContext('2d'); x.clearRect(0, 0, canvas.width, canvas.height); x.drawImage(im, 0, 0, canvas.width, canvas.height); }; im.src = url;
  }
  return { ok: OK, look, clean, avatar, ballOf, roll, step, update, attach, open, close, isOpen, preview, setOwner(v) { owner = !!v; render(); } };
})();
