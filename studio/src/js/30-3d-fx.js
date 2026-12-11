/* ================= Nautic Studio: 3D lights and particles ================= */
/* lights (bulb and spot) and particle makers are scene objects with no faces of their own: exports, joins and the
   blocky look skip them; a small marker shows where they are while editing and hides in pictures and videos */

const S3_EMPTY = () => ({ v: [], t: [], o: 1 });
Object.assign(M3.SHAPES, { Light: { p: {}, make: S3_EMPTY }, Spotlight: { p: {}, make: S3_EMPTY }, Particles: { p: {}, make: S3_EMPTY } });
Object.assign(M3.NAMES, { Light: 'Bulb light', Spotlight: 'Spotlight', Particles: 'Particles' });
Object.assign(M3.ICON, {
  Light: '<circle cx="12" cy="10" r="6"/><path d="M9 16v3h6v-3M10 21h4"/>',
  Spotlight: '<path d="M8 3h8l3 9H5z"/><path d="M7 15l-3 6M12 15v6M17 15l3 6"/>',
  Particles: '<circle cx="6" cy="17" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="17" cy="6" r="1.6"/><circle cx="17" cy="16" r="1.2"/><circle cx="8" cy="7" r="1.2"/><circle cx="12" cy="20" r="1"/>'
});
const S3_LIGHT_KINDS = ['Light', 'Spotlight'], s3IsLight = o => S3_LIGHT_KINDS.includes(o.shape), s3IsFx = o => o.shape === 'Particles', s3IsHelper = o => s3IsLight(o) || s3IsFx(o);

/* ---------- particle kinds ---------- */
const PFX = {
  fire: { n: 'Fire', rate: 70, life: 1.1, speed: .9, spread: .22, size: .45, size2: .05, grav: -.7, c1: '#ffd88a', c2: '#ff3a0a', a: .9, glow: true, area: 0, sway: .15 },
  smoke: { n: 'Smoke', rate: 14, life: 4, speed: .55, spread: .3, size: .45, size2: 1.8, grav: -.05, c1: '#5e5e60', c2: '#b9b9bb', a: .45, glow: false, area: 0, sway: .35 },
  sparks: { n: 'Sparks', rate: 90, life: .9, speed: 3.2, spread: 1, size: .08, size2: .02, grav: 5, c1: '#fff4b0', c2: '#ff7a00', a: 1, glow: true, area: 0, sway: 0 },
  magic: { n: 'Magic dust', rate: 45, life: 2.2, speed: .45, spread: 1, size: .12, size2: 0, grav: -.1, c1: '#a6ecff', c2: '#d07bff', a: 1, glow: true, area: 0, sway: .5, twinkle: 1 },
  snow: { n: 'Snow', rate: 60, life: 7, speed: .45, spread: .1, size: .09, size2: .09, grav: 0, c1: '#ffffff', c2: '#e8f0ff', a: .95, glow: false, area: 8, down: 1, sway: .4 },
  rain: { n: 'Rain', rate: 380, life: 1, speed: 9, spread: .02, size: .045, size2: .045, grav: 0, c1: '#b9d2ee', c2: '#9fbbdd', a: .6, glow: false, area: 8, down: 1, sway: 0 },
  bubbles: { n: 'Bubbles', rate: 10, life: 4, speed: .6, spread: .25, size: .16, size2: .22, grav: -.1, c1: '#d6f3ff', c2: '#ffffff', a: .5, glow: false, area: 0, sway: .4, ring: 1 },
  confetti: { n: 'Confetti', rate: 60, life: 3, speed: 3.4, spread: .55, size: .11, size2: .11, grav: 3, c1: '#ff4d6d', c2: '#3ac7ff', a: 1, glow: false, area: 0, sway: .6, rainbow: 1 },
  dust: { n: 'Floating dust', rate: 22, life: 6, speed: .06, spread: 1, size: .045, size2: .045, grav: 0, c1: '#fff8e8', c2: '#ffffff', a: .4, glow: true, area: 6, sway: .2, twinkle: 1 },
  fountain: { n: 'Water fountain', rate: 160, life: 1.6, speed: 4, spread: .12, size: .07, size2: .05, grav: 5, c1: '#d8f0ff', c2: '#6fb4ea', a: .75, glow: false, area: 0, sway: 0 }
};
function s3DefFx(kind) { const k = PFX[kind] || PFX.fire; return { kind, rate: k.rate, life: k.life, speed: k.speed, spread: k.spread, size: k.size, size2: k.size2, grav: k.grav, c1: k.c1, c2: k.c2, a: k.a, glow: k.glow, area: k.area, sway: k.sway, full: true, seed: 1 + Math.floor(Math.random() * 999) }; }
function s3DefLight(shape) { return shape === 'Spotlight' ? { color: '#fff1d6', power: 60, range: 18, cone: 30, soft: 40, shadow: true } : { color: '#ffd9a0', power: 40, range: 10, shadow: false }; }

/* ---------- adding ---------- */
s3PAdd = (orig => function (b) {
  orig.apply(this, arguments);
  b.append(h('div', { class: 'sect', style: { marginTop: '12px' } }, 'Lights and effects'));
  const g = h('div', { class: 's3grid' });
  for (const [k, l, f] of [['Light', 'Bulb light', () => s3AddHelper('Light')], ['Spotlight', 'Spotlight', () => s3AddHelper('Spotlight')], ...Object.keys(PFX).map(id => ['Particles', PFX[id].n, () => s3AddHelper('Particles', id)])])
    g.append(h('button', { class: 's3add', onclick: f }, h('span', { html: s3Ico(k) }), h('small', null, l)));
  b.append(g);
})(s3PAdd);
function s3AddHelper(shape, kind) {
  s3Snap(); const o = s3Obj(shape), c = S3.scene.cam;
  if (s3IsLight(o)) { o.light = s3DefLight(shape); o.pos = [c.tx + .8, 2.2, c.tz + .8]; if (shape === 'Spotlight') o.rot = [0, 0, 0]; }
  else { o.fx = s3DefFx(kind); o.name = PFX[kind].n; o.pos = [c.tx, o.fx.area ? 5 : .3, c.tz]; }
  S3.scene.objs.push(o); s3Build(o); S3.sel = o.id; s3Save(); S3TAB = 'obj'; s3Panel(); s3Render(); s3TL(); s3FxLoop();
}

/* ---------- building: marker + light ---------- */
s3Build = (orig => function (o) {
  const me = orig.apply(this, arguments); if (!s3IsHelper(o) || !me) return me;
  const col = s3IsLight(o) ? (o.light || (o.light = s3DefLight(o.shape))).color : '#ffb14a';
  const hm = new THREE.MeshBasicMaterial({ color: new THREE.Color(col), wireframe: s3IsFx(o), depthTest: true });
  const geo = o.shape === 'Spotlight' ? new THREE.ConeGeometry(.22, .4, 16, 1, true) : o.shape === 'Light' ? new THREE.SphereGeometry(.14, 16, 10) : new THREE.IcosahedronGeometry(.22, 0);
  const helper = new THREE.Mesh(geo, hm); helper.userData.id = o.id; helper.userData.s3helper = 1; helper.castShadow = helper.receiveShadow = false; me.add(helper);
  if (o.shape === 'Spotlight') { helper.position.y = .2; const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -1.6, 0)]), new THREE.LineBasicMaterial({ color: new THREE.Color(col) })); ln.userData.s3helper = 1; me.add(ln); }
  me.raycast = function (rc, out) { const n = out.length; helper.raycast(rc, out); for (let i = n; i < out.length; i++) out[i].object = me; };
  me.castShadow = me.receiveShadow = false;
  if (s3IsLight(o)) {
    const L = o.light, c = new THREE.Color(L.color);
    let li; if (o.shape === 'Spotlight') { li = new THREE.SpotLight(c, L.power / 25, L.range, L.cone * Math.PI / 180, L.soft / 100, 1.6); const tg = new THREE.Object3D(); tg.position.set(0, -1, 0); me.add(tg); li.target = tg; }
    else li = new THREE.PointLight(c, L.power / 25, L.range, 1.6);
    li.castShadow = !!L.shadow; if (li.castShadow) { li.shadow.mapSize.set(1024, 1024); li.shadow.bias = -.0006; li.shadow.normalBias = .03; }
    li.userData.s3light = 1; me.add(li);
  }
  return me;
})(s3Build);
// a light or particle maker's own scale shouldn't squash its light
function s3HelperVis() { for (const o of S3.scene.objs) if (s3IsHelper(o)) { const me = S3T.meshes.get(o.id); if (me) for (const ch of me.children) if (ch.userData.s3helper) ch.visible = !S3.rendering && o.vis !== false; } }

/* ---------- particles: worked out from time alone, so videos come out the same every time ---------- */
const S3_PFX = new Map();
const PFX_VS = 'attribute vec4 aCol;attribute float aSize;varying vec4 vC;uniform float uScale;void main(){vC=aCol;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=max(1.,aSize*uScale/-mv.z);gl_Position=projectionMatrix*mv;}';
const PFX_FS = 'varying vec4 vC;uniform float uRing;void main(){vec2 d=gl_PointCoord-.5;float r=length(d)*2.;float a=smoothstep(1.,.55,r);if(uRing>.5)a=smoothstep(1.,.8,r)*.9+smoothstep(.75,0.,r)*.15+smoothstep(.5,.2,length(d-vec2(-.15,-.15))*2.)*.6;if(a<.01)discard;gl_FragColor=vec4(vC.rgb,vC.a*a);}';
function s3Hash(a, b) { let x = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35); x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 12; return (x >>> 0) / 4294967296; }
function s3FxObj(o) {
  let P = S3_PFX.get(o.id); const F = o.fx, max = Math.min(6000, Math.ceil(F.rate * F.life) + 2);
  if (P && P.max !== max) { S3T.sc.remove(P.pts); P.pts.geometry.dispose(); P.pts.material.dispose(); P = null; }
  if (!P) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(max * 3), 3)); g.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array(max * 4), 4)); g.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(max), 1));
    const m = new THREE.ShaderMaterial({ vertexShader: PFX_VS, fragmentShader: PFX_FS, uniforms: { uScale: { value: 400 }, uRing: { value: 0 } }, transparent: true, depthWrite: false });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 5; S3T.sc.add(pts); P = { pts, max }; S3_PFX.set(o.id, P);
  }
  return P;
}
function s3FxUpdate(t) {
  if (!S3T.sc) return;
  const live = new Set();
  for (const o of S3.scene.objs) {
    if (!s3IsFx(o) || !o.fx) continue; live.add(o.id);
    const P = s3FxObj(o), F = o.fx, K = PFX[F.kind] || {}, me = S3T.meshes.get(o.id);
    P.pts.visible = o.vis !== false; if (!P.pts.visible || !me) continue;
    const m = P.pts.material; m.blending = F.glow ? THREE.AdditiveBlending : THREE.NormalBlending; m.uniforms.uRing.value = K.ring ? 1 : 0;
    const db = new THREE.Vector2(); S3T.R.getDrawingBufferSize(db); m.uniforms.uScale.value = db.y / (2 * Math.tan(S3T.cam.fov * Math.PI / 360));
    me.updateMatrixWorld(true); const q = new THREE.Quaternion(), wp = new THREE.Vector3(), ws = new THREE.Vector3(); me.matrixWorld.decompose(wp, q, ws);
    const up = new THREE.Vector3(0, K.down ? -1 : 1, 0).applyQuaternion(q), side1 = new THREE.Vector3(1, 0, 0).applyQuaternion(q), side2 = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    const pa = P.pts.geometry.attributes.position.array, ca = P.pts.geometry.attributes.aCol.array, sa = P.pts.geometry.attributes.aSize.array;
    const c1 = new THREE.Color(F.c1), c2 = new THREE.Color(F.c2), tmp = new THREE.Color(), area = F.area * Math.max(ws.x, ws.z), sc = Math.max(.05, (ws.x + ws.y + ws.z) / 3);
    const now = Math.floor(t * F.rate); let n = 0;
    for (let k = 0; k < P.max; k++) {
      const j = now - k, born = j / F.rate, age = t - born; if (age < 0 || age > F.life) continue; if (!F.full && born < 0) continue;
      const r1 = s3Hash(j, F.seed), r2 = s3Hash(j, F.seed + 7), r3 = s3Hash(j, F.seed + 13), r4 = s3Hash(j, F.seed + 29), f = age / F.life;
      // direction inside the cone around "up"
      const th = r1 * Math.PI * 2, sp = Math.min(1, F.spread) * Math.PI * (r2 * .5 + .5) * (F.spread >= 1 ? 1 : .5), s = Math.sin(sp * Math.sqrt(r3));
      const dir = up.clone().multiplyScalar(Math.cos(sp * Math.sqrt(r3))).addScaledVector(side1, Math.cos(th) * s).addScaledVector(side2, Math.sin(th) * s).normalize();
      const v = F.speed * (.7 + r4 * .6) * sc;
      let x = wp.x + dir.x * v * age, y = wp.y + dir.y * v * age - .5 * F.grav * age * age, z = wp.z + dir.z * v * age;
      if (area) { x += (s3Hash(j, F.seed + 41) - .5) * area; z += (s3Hash(j, F.seed + 53) - .5) * area; }
      if (F.sway) { const w = F.sway * sc; x += Math.sin(age * 2.1 + r1 * 9) * w * f; z += Math.cos(age * 1.7 + r2 * 9) * w * f; }
      pa[n * 3] = x; pa[n * 3 + 1] = y; pa[n * 3 + 2] = z;
      if (K.rainbow) tmp.setHSL(r2, .85, .58); else tmp.copy(c1).lerp(c2, f);
      let al = F.a * Math.min(1, age / Math.min(.15, F.life * .2 + 1e-3)) * (f > .6 ? (1 - f) / .4 : 1); if (K.twinkle) al *= .55 + .45 * Math.sin(age * 9 + r3 * 20);
      ca[n * 4] = tmp.r; ca[n * 4 + 1] = tmp.g; ca[n * 4 + 2] = tmp.b; ca[n * 4 + 3] = Math.max(0, al);
      sa[n] = (F.size + (F.size2 - F.size) * f) * sc * (.7 + r4 * .6); n++;
    }
    P.pts.geometry.setDrawRange(0, n); for (const a of ['position', 'aCol', 'aSize']) P.pts.geometry.attributes[a].needsUpdate = true;
  }
  for (const [id, P] of S3_PFX) if (!live.has(id)) { S3T.sc.remove(P.pts); P.pts.geometry.dispose(); P.pts.material.dispose(); S3_PFX.delete(id); }
}
let s3FxRaf = 0, s3FxT0 = performance.now();
function s3FxLoop() {
  if (s3FxRaf) return;
  const step = () => { s3FxRaf = 0; if (!S3.on || S3.mode === 'anim' || S3.rendering || !S3.scene.objs.some(s3IsFx)) return; s3Draw(); s3FxRaf = requestAnimationFrame(step); };
  s3FxRaf = requestAnimationFrame(step);
}
s3ApplyTime = (orig => function (t) { orig.apply(this, arguments); s3HelperVis(); s3FxUpdate(t); })(s3ApplyTime);
s3Draw = (orig => function () { if (S3.on && S3.mode !== 'anim') { s3HelperVis(); s3FxUpdate((performance.now() - s3FxT0) / 1000); } return orig.apply(this, arguments); })(s3Draw);
s3Render = (orig => function () { orig.apply(this, arguments); if (S3.on && S3.mode !== 'anim' && S3.scene && S3.scene.objs.some(s3IsFx)) s3FxLoop(); })(s3Render);

/* ---------- panels ---------- */
s3PObj = (orig => function (b, o) {
  if (!s3IsHelper(o)) return orig.apply(this, arguments);
  b.append(row('Name', (() => { const i = h('input', { class: 'txt', value: o.name }); i.addEventListener('change', () => { o.name = i.value; s3Save(); }); i.addEventListener('keydown', e => e.stopPropagation()); return i; })()));
  b.append(s3Vec('Place', o, 'pos', {}), s3Vec('Turn', o, 'rot', { step: 1, dec: 1 }));
  const re = (rb, f) => { s3Build(o); s3Render(); if (f !== false) s3Save(); if (rb) s3Panel(); };
  if (s3IsLight(o)) {
    const L = o.light;
    b.append(grp('Light', [row('Color', colorBtn({ value: L.color + 'ff', alpha: false, onInput: (v, f) => { L.color = v.slice(0, 7); if (f) re(); } })),
      rangeRow('Brightness', { min: 0, max: 300, step: 1, value: L.power, suf: '%', onInput: (v, f) => { L.power = v; re(false, f); } }),
      rangeRow('Reach', { min: 1, max: 80, step: .5, value: L.range, dec: 1, onInput: (v, f) => { L.range = v; re(false, f); } }),
      o.shape === 'Spotlight' ? rangeRow('Beam width', { min: 5, max: 80, step: 1, value: L.cone, suf: '°', onInput: (v, f) => { L.cone = v; re(false, f); } }) : null,
      o.shape === 'Spotlight' ? rangeRow('Soft edge', { min: 0, max: 100, step: 1, value: L.soft, suf: '%', onInput: (v, f) => { L.soft = v; re(false, f); } }) : null,
      row('', checkBox('Casts shadows', !!L.shadow, v => { s3Snap(); L.shadow = v; re(); }))]));
    b.append(h('div', { class: 'hint' }, o.shape === 'Spotlight' ? 'Turn it to aim the beam. It shines along the line under the marker.' : 'Shines all around. Put it inside a lamp shape for a glowing lamp.'));
  } else {
    const F = o.fx;
    b.append(grp('Particles', [srow('Kind', Object.keys(PFX).map(k => ({ v: k, l: PFX[k].n })), F.kind, v => { s3Snap(); const seed = F.seed; o.fx = Object.assign(s3DefFx(v), { seed }); o.name = PFX[v].n; re(true); }),
      rangeRow('Amount', { min: 1, max: 600, step: 1, value: F.rate, suf: '/s', onInput: (v, f) => { F.rate = v; if (f) s3Save(); s3Render(); } }),
      rangeRow('Lifetime', { min: .2, max: 12, step: .1, value: F.life, suf: 's', dec: 1, onInput: (v, f) => { F.life = v; if (f) s3Save(); s3Render(); } }),
      rangeRow('Speed', { min: 0, max: 15, step: .05, value: F.speed, dec: 2, onInput: (v, f) => { F.speed = v; if (f) s3Save(); s3Render(); } }),
      rangeRow('Spread', { min: 0, max: 1, step: .01, value: F.spread, dec: 2, onInput: (v, f) => { F.spread = v; if (f) s3Save(); s3Render(); } }),
      rangeRow('Gravity', { min: -10, max: 10, step: .1, value: F.grav, dec: 1, onInput: (v, f) => { F.grav = v; if (f) s3Save(); s3Render(); } }),
      rangeRow('Size at start', { min: 0, max: 3, step: .01, value: F.size, dec: 2, onInput: (v, f) => { F.size = v; if (f) s3Save(); s3Render(); } }),
      rangeRow('Size at end', { min: 0, max: 3, step: .01, value: F.size2, dec: 2, onInput: (v, f) => { F.size2 = v; if (f) s3Save(); s3Render(); } }),
      rangeRow('Area', { min: 0, max: 40, step: .5, value: F.area, dec: 1, onInput: (v, f) => { F.area = v; if (f) s3Save(); s3Render(); } }),
      rangeRow('Wobble', { min: 0, max: 2, step: .01, value: F.sway, dec: 2, onInput: (v, f) => { F.sway = v; if (f) s3Save(); s3Render(); } }),
      rangeRow('Strength', { min: 0, max: 100, step: 1, value: Math.round(F.a * 100), suf: '%', onInput: (v, f) => { F.a = v / 100; if (f) s3Save(); s3Render(); } }),
      row('Color at start', colorBtn({ value: F.c1 + 'ff', alpha: false, onInput: (v, f) => { F.c1 = v.slice(0, 7); s3Render(); if (f) s3Save(); } })),
      row('Color at end', colorBtn({ value: F.c2 + 'ff', alpha: false, onInput: (v, f) => { F.c2 = v.slice(0, 7); s3Render(); if (f) s3Save(); } })),
      row('', checkBox('Glow (adds light)', !!F.glow, v => { s3Snap(); F.glow = v; s3Render(); s3Save(); })),
      row('', checkBox('Already going at the start', F.full !== false, v => { s3Snap(); F.full = v; s3Render(); s3Save(); })),
      h('button', { class: 'btn sm', onclick: () => { s3Snap(); F.seed = 1 + Math.floor(Math.random() * 999); s3Render(); s3Save(); } }, 'Shuffle')]));
    b.append(h('div', { class: 'hint' }, 'Particles come out along the marker\'s up side: turn it to aim them. Move it with keys in Animate to leave a trail.'));
  }
})(s3PObj);
// no material or mesh tabs for lights and particles
s3Panel = (orig => function () { const o = s3SelObj(); if (o && s3IsHelper(o) && (S3TAB === 'mat' || S3TAB === 'tools')) S3TAB = 'obj'; orig.apply(this, arguments); if (o && s3IsHelper(o) && S3.side) for (const bt of $$('.s3tabs button', S3.side)) if (bt.textContent === 'Material' || bt.textContent === 'Mesh') bt.remove(); })(s3Panel);
