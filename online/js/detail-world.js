// The detailed world (owner only for now, switched in Settings > World detail).
// Round the player the world is redrawn in fine detail: bumpy painted ground, separate grass blades that sway and bend
// away from you, real flowers, and trees grown branch by branch with thousands of leaves. It is built in square tiles
// that load in front of you and unload behind you as you move. Farther out the normal, simpler world stays, and the two
// melt into each other in a ring (a fine dither, the same pattern on both sides), well before the fog.
// The plain trees, tufts and flowers inside the circle step aside (terrain.js puts them in meshes of their own, gl3.js hides them).
// Everything here is drawn with the game's own world shader (lighting, fog, shadows, the glow mask), so it matches the world.
const Detail = window.Detail = {
  TILE: 24, CELL: 4,
  // the detailed ground, grass blades, flowers and trees round you: off (user 2026-12-25: too laggy on phones; the world stays simple,
  // the structures stay detailed, and Riebeck keeps his own detailed zone, js/riebeck-zone.js)
  TILES: false,
  active: false, gfx: null, T: null, tiles: new Map(), jobs: [], group: null, mats: null,
  zT: [0, 0, 0, 0.7], zG: [0, 0, 0, 0.72], // circles: [x, z, radius, where the fade starts]
  // ---------- on or off ----------
  wanted() {
    // on unless you switched it off (or picked Low graphics and never chose)
    if (this.isBroken()) return false;
    try { const v = localStorage.getItem('nautic.detail'); if (v) return v !== 'off'; return localStorage.getItem('funz.gfx') !== 'low'; } catch (e) { return true; }
  },
  // this phone couldn't run its shaders: off until the next update
  broken() { try { localStorage.setItem('nautic.detailBad', typeof GL3_OLD_KEY !== 'undefined' ? GL3_OLD_KEY : '1'); } catch (e) {} this.dirty = true; },
  isBroken() { try { const v = localStorage.getItem('nautic.detailBad'); return !!v && v === (typeof GL3_OLD_KEY !== 'undefined' ? GL3_OLD_KEY : '1'); } catch (e) { return false; } },
  // why it can't show here (for Settings), or ''
  why(gx) { if (gx && !gx.isThree) return 'Your device is on the simple graphics engine, which has no detailed world'; if (this.isBroken()) return 'Your device couldn\'t draw the detailed world, so it is off until the next update'; return ''; },
  setWanted(on) { try { localStorage.setItem('nautic.detail', on ? 'on' : 'off'); } catch (e) {} this.dirty = true; },
  // how far and how thick, by device: phones get a smaller circle and fewer blades so they stay smooth
  cfg() {
    const ty = typeof Device !== 'undefined' ? Device.type : 'computer', q = this.gfx && this.gfx.q;
    // the game turns its shadows off when the device struggles: then the circle gets smaller too
    // Low graphics: the lightest detail on every device (it used to fall through to the phone or tablet sizes and stay laggy)
    if (q === 'low') return { R: 20, RT: 16, blades: 4, leaves: 0.35, ms: 2 };
    if (this.gfx && this.gfx.R && !this.gfx.R.shadowMap.enabled) return { R: 24, RT: 18, blades: 6, leaves: 0.45, ms: 2 };
    if (ty === 'phone') return { R: 30, RT: 24, blades: 9, leaves: 0.55, ms: 3 };
    if (ty === 'tablet') return { R: 40, RT: 32, blades: 13, leaves: 0.75, ms: 4 };
    if (q === 'mid') return { R: 48, RT: 38, blades: 17, leaves: 0.85, ms: 5 };
    return { R: 58, RT: 46, blades: 22, leaves: 1, ms: 6 };
  },
  // the boulders decorate() puts down, per biome: [from, to, size, colour] (grassland's are in kind())
  ROCKS: { 1: [0.03, 0.045, 0.6, '#b8b0a0'], 4: [0.028, 0.042, 1.2, '#c9965a'], 5: [0.072, 0.085, 1, '#a9b4c4'], 6: [0, 0.05, 1.4, '#7d7b82'], 12: [0, 0.03, 1.4, ['#a85434', '#c4683c']],
    13: [0, 0.012, 0.8, '#b09a78'], 19: [0.01, 0.016, 0.6, '#d8ccbc'], 20: [0.022, 0.04, 1.3, ['#9a6248', '#b07c5c']], 11: [0, 0.05, 1.3, ['#3a3230', '#4a3e38']] },
  zones() { return this.active ? [this.zT, this.zG] : null; },
  // which of the world's decorations get redrawn here (the same rolls as decorate() in terrain.js)
  kind(b, r, r2) {
    const rk = this.ROCKS[b]; if (rk && r >= rk[0] && r < rk[1]) return { rock: rk[2], col: typeof rk[3] === 'string' ? rk[3] : rk[3][r2 < 0.5 ? 0 : 1], b };
    if (b === 2) {
      if (r < 0.018) return { tree: 'leafy', k: 1.25, col: '#4fae4a' };
      if (r < 0.024) return { tree: 'blossom', k: 1.1 };
      if (r < 0.035) return { rock: 0.9, col: '#8f8c88', moss: 1 };
      if (r < 0.16) return { flowers: 1 };
      if (r < 0.17) return { sunflower: 1 };
      if (r < 0.32) return { tuft: 1 };
    } else if (b === 3) {
      if (r < 0.065) return { tree: 'pine', k: 1.3 };
      if (r < 0.11) return { tree: 'leafy', k: 1.15, col: r2 < 0.2 ? (r2 < 0.1 ? '#e0892e' : '#d8b03a') : '#3f9a4e' };
      if (r < 0.125) return { tree: 'birch', k: 1 };
      if (r >= 0.31 && r < 0.34) return { flowers: 1 };
    } else if (b === 16) {
      if (r < 0.07) return { tree: 'leafy', k: 1.15, col: ['#e0892e', '#d8b03a', '#c8502a', '#e8c040'][Math.floor(r2 * 4)] };
      if (r < 0.085) return { tree: 'birch', k: 1 };
      if (r < 0.15) return { tuft: 1 };
    } else if (b === 17) {
      if (r < 0.012) return { tree: 'pine', k: 2.6 };
      if (r < 0.02) return { tree: 'leafy', k: 2.3, col: '#2f7a3a', big: 1 };
    } else if (b === 14) {
      if (r >= 0.05 && r < 0.14) return { tuft: 1 };
      if (r >= 0.2 && r < 0.23) return { flowers: 1 };
    }
    return null;
  },
  // the same places the world itself keeps bare (see buildTerrainChunk)
  bare(T, info, x, z) {
    if (info.b === 9 || info.b === 10 || info.b === 15 || info.special) return true;
    if (window.WorldEdits && WorldEdits.on && WorldEdits.bare(T, x, z)) return true; // a mod cleared it or painted it (js/worldedits.js)
    if (!T.theme && window.CaveSites && (info.cave || T.info(x, z).cave)) return true;
    if (info.b === 11 && Math.hypot(x - VOLCANO.x, z - VOLCANO.z) < VOLCANO.rim + 4) return true;
    if (!T.theme && !REGION_NOW && Math.hypot(x, z) < 34) return true; // no trees growing through the plaza hall's walls
    if (!T.theme && Math.abs(x - 120) < 62 && Math.abs(z + 40) < 56) return true;
    if (!T.theme && ((Math.abs(x - 100) < 72 && Math.abs(z + 160) < 72) || (x > -580 && x < -458 && z > -14 && z < 18))) return true;
    return false;
  },
  // no detailed tree growing through a rebuilt structure (its footprint radius is in DetailProps.FOOT)
  onStruct(gm, x, z) {
    if (gm.T.theme || !gm.St || typeof DetailProps === 'undefined' || !DetailProps.FOOT) return false;
    const rx = Math.floor(x / 192), rz = Math.floor(z / 192), c = this.pc = this.pc || new Map(), key = rx + ',' + rz;
    let pl = c.get(key); if (pl === undefined) { try { pl = gm.St.plan(rx, rz); } catch (e) { pl = null; } c.set(key, pl); if (c.size > 64) c.delete(c.keys().next().value); }
    const f = pl && DetailProps.FOOT[pl.type]; return !!f && Math.hypot(x - pl.x, z - pl.z) < f;
  },
  // ---------- small helpers ----------
  h2(a, b, s) { return RbZone.h2(a | 0, b | 0, s); },
  rnd(seed) { let a = (Math.floor(seed * 1e9) | 1) >>> 0; return () => { a ^= a << 13; a >>>= 0; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return (a % 100000) / 100000; }; },
  // ---------- pictures ----------
  canvasTex(S, draw) {
    const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); draw(g, S);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
  },
  // a twig with a bunch of leaves, light and nearly grey so each tree tints it with its own colour
  leafCluster(g, S) {
    const r = this.rnd(0.137), k = S / 256;
    g.translate(S / 2, S * 0.96); g.strokeStyle = '#6a5a44'; g.lineWidth = 3 * k; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-6 * k, -110 * k, 4 * k, -200 * k); g.stroke();
    const leaf = (x, y, a, L) => {
      g.save(); g.translate(x, y); g.rotate(a);
      const w = L * 0.36, gr = g.createLinearGradient(-w, 0, w, -L); gr.addColorStop(0, '#c2cbb0'); gr.addColorStop(0.5, '#dfe6cc'); gr.addColorStop(1, '#f2f4e2');
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-w * 1.25, -L * 0.3, -w * 0.9, -L * 0.82, 0, -L); g.bezierCurveTo(w * 0.9, -L * 0.82, w * 1.25, -L * 0.3, 0, 0); g.fill();
      g.strokeStyle = 'rgba(70,80,50,0.45)'; g.lineWidth = 1.6 * k; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -L * 0.96); g.stroke(); g.lineWidth = 0.8 * k;
      for (let i = 1; i < 6; i++) { const yy = -L * i / 6.5; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(0, yy); g.quadraticCurveTo(sd * w * 0.35, yy - L * 0.04, sd * w * 0.72 * (1 - i / 8), yy - L * 0.12); g.stroke(); } }
      g.strokeStyle = 'rgba(90,100,60,0.35)'; g.lineWidth = 1 * k; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-w * 1.25, -L * 0.3, -w * 0.9, -L * 0.82, 0, -L); g.bezierCurveTo(w * 0.9, -L * 0.82, w * 1.25, -L * 0.3, 0, 0); g.stroke();
      g.restore();
    };
    for (let i = 0; i < 9; i++) { const t = 0.15 + i / 9 * 0.85, y = -200 * k * t, sd = i % 2 ? 1 : -1; leaf(sd * 2 * k, y, sd * (0.55 + r() * 0.5) - 0.1 + (r() - 0.5) * 0.3, (58 + r() * 26) * k * (1 - t * 0.25)); }
    leaf(4 * k, -198 * k, (r() - 0.5) * 0.3, 70 * k);
  },
  // pine needles along a twig, in tufts
  needleCluster(g, S) {
    const r = this.rnd(0.531), k = S / 256;
    g.translate(S / 2, S * 0.97); g.strokeStyle = '#5a4630'; g.lineWidth = 4 * k; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -225 * k); g.stroke();
    for (let i = 0; i < 70; i++) {
      const t = i / 70, y = -228 * k * t - 4 * k, L = (26 + r() * 20) * k * (1 - t * 0.3), sd = i % 2 ? 1 : -1, a = sd * (0.75 + r() * 0.45);
      const v = Math.floor(150 + r() * 70); g.strokeStyle = `rgb(${v - 20},${v + 10},${v - 30})`; g.lineWidth = (1.5 + r()) * k;
      g.beginPath(); g.moveTo(0, y); g.lineTo(Math.sin(a) * L, y - Math.cos(a) * L * 0.85); g.stroke();
    }
    for (let i = 0; i < 9; i++) { const y = -228 * k + i * 3 * k; g.strokeStyle = '#c8d6b0'; g.lineWidth = 1.5 * k; g.beginPath(); g.moveTo(0, y); g.lineTo((i - 4) * 4 * k, y - 18 * k); g.stroke(); }
  },
  // a spray of cherry blossom with a couple of young leaves
  blossomCluster(g, S) {
    const r = this.rnd(0.771), k = S / 256;
    g.translate(S / 2, S * 0.96); g.strokeStyle = '#5a3a34'; g.lineWidth = 3.5 * k; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(10 * k, -100 * k, -6 * k, -190 * k); g.stroke();
    const flower = (x, y, R, rot) => {
      for (let p = 0; p < 5; p++) {
        const a = rot + p / 5 * 6.283; g.save(); g.translate(x, y); g.rotate(a);
        const gr = g.createRadialGradient(0, -R * 0.5, 1, 0, -R * 0.5, R * 0.7); gr.addColorStop(0, '#fff2f6'); gr.addColorStop(1, '#f2b6cc'); g.fillStyle = gr;
        g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-R * 0.55, -R * 0.3, -R * 0.5, -R, -R * 0.08, -R * 0.98); g.lineTo(0, -R * 0.86); g.lineTo(R * 0.08, -R * 0.98); g.bezierCurveTo(R * 0.5, -R, R * 0.55, -R * 0.3, 0, 0); g.fill(); g.restore();
      }
      g.fillStyle = '#c0606e'; g.beginPath(); g.arc(x, y, R * 0.16, 0, 7); g.fill();
      g.fillStyle = '#e8b040'; for (let s = 0; s < 7; s++) { const a = s * 0.9 + rot; g.beginPath(); g.arc(x + Math.cos(a) * R * 0.3, y + Math.sin(a) * R * 0.3, 1.6 * k, 0, 7); g.fill(); }
    };
    for (const [x, y, sd] of [[-30, -60, -1], [34, -120, 1]]) { g.fillStyle = '#8ab060'; g.beginPath(); g.ellipse(x * k, y * k, 9 * k, 22 * k, sd * 0.8, 0, 7); g.fill(); }
    for (let i = 0; i < 11; i++) { const t = 0.2 + i / 11 * 0.82, y = -195 * k * t; flower((r() - 0.5) * 120 * k * (1 - t * 0.4), y + (r() - 0.5) * 30 * k, (22 + r() * 12) * k, r() * 6.283); }
  },
  // four meadow flowers in one picture: daisy, buttercup, cornflower, poppy
  flowerAtlas(g, S) {
    const H = S / 2;
    const petals = (cx, cy, n, R, w, c0, c1, ctr) => {
      for (let p = 0; p < n; p++) { const a = p / n * 6.283; g.save(); g.translate(cx, cy); g.rotate(a); const gr = g.createLinearGradient(0, 0, 0, -R); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr;
        g.beginPath(); g.ellipse(0, -R * 0.55, w, R * 0.5, 0, 0, 7); g.fill(); g.restore(); }
      g.fillStyle = ctr[0]; g.beginPath(); g.arc(cx, cy, R * 0.22, 0, 7); g.fill(); g.fillStyle = ctr[1]; for (let s = 0; s < 10; s++) { const a = s * 2.4; g.beginPath(); g.arc(cx + Math.cos(a) * R * 0.12, cy + Math.sin(a) * R * 0.12, R * 0.04, 0, 7); g.fill(); }
    };
    const R = H * 0.46;
    petals(H / 2, H / 2, 16, R, R * 0.13, '#f4f0e8', '#ffffff', ['#e8b420', '#b88410']);
    petals(H * 1.5, H / 2, 5, R * 0.9, R * 0.36, '#f0c418', '#ffe060', ['#d8a010', '#a87808']);
    petals(H / 2, H * 1.5, 8, R, R * 0.2, '#4a5ac8', '#8a9af0', ['#2a2a6a', '#5a5aa0']);
    petals(H * 1.5, H * 1.5, 4, R * 0.95, R * 0.46, '#c8281c', '#f04a30', ['#201818', '#3a3030']);
  },
  // birch bark: chalky white with dark marks across it
  birchPics() {
    return RbZone.paint(128, 256, (u, v) => {
      const n = RbZone.fbm(u * 4, v * 8, 4, 401, 3), streak = RbZone.fbm(u * 2, v * 40, 2, 403, 2);
      let r = 226 + (n - 0.5) * 30, g = 222 + (n - 0.5) * 30, b = 210 + (n - 0.5) * 30, h = 0.7 + (n - 0.5) * 0.2;
      const mark = RbZone.clamp((streak - 0.66) * 8) * RbZone.clamp((RbZone.fbm(u * 6, v * 3, 6, 405, 2) - 0.35) * 4);
      r = RbZone.mix(r, 40, mark); g = RbZone.mix(g, 36, mark); b = RbZone.mix(b, 34, mark); h -= mark * 0.4;
      const knot = RbZone.clamp((RbZone.fbm(u * 3, v * 5, 3, 407, 3) - 0.72) * 6); r = RbZone.mix(r, 70, knot); g = RbZone.mix(g, 60, knot); b = RbZone.mix(b, 52, knot);
      return [r, g, b, h];
    }, 4, true);
  },
  // ---------- materials: the game's own world shader, plus the detail ----------
  makeMats(G) {
    const T = THREE, U = G.U;
    let fs = G.src.wfs;
    const rep = (a, b) => { if (!fs.includes(a)) throw new Error('detail shader: ' + a.slice(0, 40)); fs = fs.replace(a, b); };
    // modes: 1 ground, 2 leaves and flowers (cut-out pictures), 3 bark, 4 grass blades
    fs = fs.replace('#define FLAT 1\n', '#define FLAT 1\nuniform sampler2D uDMap;uniform float uDMode;uniform vec4 uDZone;uniform vec3 uDMean;uniform float uDBump;varying vec2 vUv;varying float vDK;\n');
    rep('void main(){\n', `void main(){
  vec4 dm=vec4(0.5);
  {float zd=length(vW.xz-uDZone.xy);float zn=fract(sin(dot(floor(vW.xz*14.0),vec2(12.9898,78.233)))*43758.5453);if(zd>=uDZone.z*(uDZone.w+(1.0-uDZone.w)*zn))discard;}
  if(uDMode>0.5&&uDMode<3.5){dm=texture2D(uDMap,vUv);}
  if(uDMode>1.5&&uDMode<2.5){vec2 ts=vUv*256.0;float lod=max(0.0,0.5*log2(max(dot(dFdx(ts),dFdx(ts)),dot(dFdy(ts),dFdy(ts)))));if(dm.a*(1.0+lod*0.3)<0.5)discard;}
`);
    rep('  vec3 tm=vec3(1.0);', '  if(uDMode>0.5&&uDMode<1.5||uDMode>2.5&&uDMode<3.5){n=perturbN(vR,n,vec2(dFdx(dm.a),dFdy(dm.a))*uDBump);}\n  vec3 tm=vec3(1.0);');
    rep('if(uTex>0.5){if(uTexOn>0.5)c*=tm;else c=detail(c,n,length(vR));}', `if(uTex>0.5){if(uTexOn>0.5)c*=tm;else c=detail(c,n,length(vR));}
  if(uDMode>0.5&&uDMode<1.5){float wg=smoothstep(0.04,0.14,vC.g-max(vC.r,vC.b))*smoothstep(0.62,0.8,n.y);c=mix(c*(0.9+dm.a*0.2),vC.rgb*(dm.rgb/uDMean),wg*0.9);}
  else if(uDMode>1.5&&uDMode<3.5){c=dm.rgb*vC.rgb;}
  else if(uDMode>3.5){c=vC.rgb*(0.5+0.62*vDK);}`);
    const VS = `// nautic-detail
#include <common>
#include <shadowmap_pars_vertex>
uniform float uDMode;uniform vec4 uDZone;uniform vec3 uDPl;uniform float uTime;uniform float uAtlas;
attribute float aK;attribute vec2 aUvOff;
varying vec3 vN;varying vec4 vC;varying vec3 vR;varying vec3 vW;varying vec3 vO;varying vec3 vON;varying vec2 vUv;varying float vDK;
void main(){
  vec3 p=position;vUv=uAtlas>0.5?uv*0.5+aUvOff:uv;vDK=aK;
  vec4 c=vec4(1.0);
#if defined(USE_COLOR_ALPHA)
  c=color;
#elif defined(USE_COLOR)
  c=vec4(color,1.0);
#endif
#ifdef USE_INSTANCING_COLOR
  c.rgb*=instanceColor;
#endif
  mat4 m=modelMatrix;
#ifdef USE_INSTANCING
  m=m*instanceMatrix;
#endif
  vec3 ip=m[3].xyz;vec3 nn=normal;
  if(uDMode>3.5){
    // grass: farther blades thin out (the ones left get a little wider), so the circle's edge stays light
    float rnd=fract(sin(dot(ip.xz,vec2(12.9898,78.233)))*43758.5453);
    float keep=1.0-smoothstep(uDZone.z*0.3,uDZone.z,length(ip.xz-cameraPosition.xz))*0.72;
    if(rnd>keep){gl_Position=vec4(0.0,0.0,2.0,1.0);return;}
    p.x*=inversesqrt(keep);
  }
  vec4 wp=m*vec4(p,1.0);
  if(uDMode>3.5){
    float s=sin(uTime*1.6+ip.x*0.7+ip.z*0.5)+0.4*sin(uTime*3.7+ip.x*2.1);
    wp.xz+=vec2(0.07,0.04)*s*aK*aK;
    vec2 dv=ip.xz-uDPl.xz;float pd=length(dv);float pk=(1.0-smoothstep(0.4,1.4,pd))*step(abs(ip.y-uDPl.y),2.0);
    wp.xz+=dv/max(pd,0.01)*pk*0.32*aK;wp.y-=pk*0.12*aK;
    nn=vec3(0.0,1.0,0.0);
  }else if(uDMode>1.5&&uDMode<2.5){
    float ph=ip.x*1.3+ip.y*0.9+ip.z*1.7;
    wp.x+=sin(uTime*2.3+ph)*0.045*uv.y;wp.z+=cos(uTime*1.9+ph)*0.04*uv.y;wp.y+=sin(uTime*2.9+ph)*0.02*uv.y;
  }
  vW=wp.xyz;vR=vW-cameraPosition;vec3 wn=normalize(mat3(m)*nn);
  if(uDMode>1.5&&uDMode<2.5)wn=normalize(vec3(0.0,1.0,0.0)*0.75+wn*0.25);
  vN=wn;vC=c;vO=p;vON=nn;
  vec4 worldPosition=wp;vec3 transformedNormal=(viewMatrix*vec4(wn,0.0)).xyz;
  gl_Position=projectionMatrix*viewMatrix*wp;
  #include <shadowmap_vertex>
}`;
    this.U = { uDZoneT: { value: new T.Vector4() }, uDZoneG: { value: new T.Vector4() }, uDPl: { value: new T.Vector3() } };
    const mk = this.mk = (mode, o = {}) => {
      const m = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, lights: true, vertexColors: true, extensions: { derivatives: true }, side: o.side || T.FrontSide,
        uniforms: Object.assign({}, G.lightsU, { uSun: U.uSun, uSunC: U.uSunC, uSky: U.uSky, uGround: U.uGround, uFog: U.uFog, uL: U.uL, uLC: U.uLC, uTexA: U.uTexA, uTexOn: U.uTexOn, uTime: U.uTime,
          uFogD: { value: 0 }, uAlpha: { value: 1 }, uTint: { value: new T.Vector3(1, 1, 1) }, uGlow: { value: 0 }, uToon: { value: 0 }, uRim: { value: 0 }, uSpec: { value: o.spec || 0 },
          uOutline: { value: 0 }, uOutCol: { value: new T.Vector3() }, uTex: { value: o.tex || 0 }, uFlat: { value: 0 }, uMask: { value: 1 }, uObj: { value: 0 }, uObjR: { value: new T.Matrix3() }, uZH: { value: new T.Vector4() },
          uDMap: { value: o.map || null }, uDMode: { value: mode }, uDZone: o.zone || (o.tree ? this.U.uDZoneT : this.U.uDZoneG), uDMean: { value: new T.Vector3(...(o.mean || [1, 1, 1])) }, uDBump: { value: o.bump || 0 },
          uDPl: this.U.uDPl, uAtlas: { value: o.atlas ? 1 : 0 } }) });
      this.allMats.push(m); return m;
    };
    this.allMats = [];
    // the depth (shadow) side of the cut-out leaves: same cut-out, same circle
    const depth = (tree, map) => new T.ShaderMaterial({ uniforms: { uDMap: { value: map }, uDZone: tree ? this.U.uDZoneT : this.U.uDZoneG, uCut: { value: map ? 1 : 0 } },
      vertexShader: '// nautic-detail\n#include <common>\nvarying vec2 vUv;varying vec2 vXZ;void main(){mat4 m=modelMatrix;\n#ifdef USE_INSTANCING\nm=m*instanceMatrix;\n#endif\nvec4 w=m*vec4(position,1.0);vUv=uv;vXZ=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: '#include <common>\n#include <packing>\nuniform sampler2D uDMap;uniform vec4 uDZone;uniform float uCut;varying vec2 vUv;varying vec2 vXZ;void main(){float zd=length(vXZ-uDZone.xy);float zn=fract(sin(dot(floor(vXZ*14.0),vec2(12.9898,78.233)))*43758.5453);if(zd>=uDZone.z*(uDZone.w+(1.0-uDZone.w)*zn))discard;if(uCut>0.5&&texture2D(uDMap,vUv).a<0.5)discard;gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}' });
    // pictures
    const gp = RbZone.groundPics(512, true), gd = gp.map.image.data; let mr = 0, mg = 0, mb = 0;
    for (let i = 0; i < gd.length; i += 4) { mr += gd[i]; mg += gd[i + 1]; mb += gd[i + 2]; } const nPx = gd.length / 4;
    const bark = RbZone.barkPics(256, 512, true), birch = this.birchPics();
    const leafT = this.canvasTex(256, (g, S) => this.leafCluster(g, S)), needleT = this.canvasTex(256, (g, S) => this.needleCluster(g, S)), blossomT = this.canvasTex(256, (g, S) => this.blossomCluster(g, S)), flowerT = this.canvasTex(256, (g, S) => this.flowerAtlas(g, S));
    const M = {
      ground: mk(1, { map: gp.map, mean: [mr / nPx / 255, mg / nPx / 255, mb / nPx / 255], bump: 0.05, tex: 1 }),
      blade: mk(4, { side: T.DoubleSide }),
      bark: mk(3, { map: bark.map, bump: 0.06, tree: true }), rock: mk(3, { map: this.rockPics().map, bump: 0.05, spec: 0.06, tree: true }), birch: mk(3, { map: birch.map, bump: 0.03, tree: true }),
      leaf: mk(2, { map: leafT, side: T.DoubleSide, tree: true, spec: 0.08 }), needle: mk(2, { map: needleT, side: T.DoubleSide, tree: true }), blossom: mk(2, { map: blossomT, side: T.DoubleSide, tree: true, spec: 0.05 }),
      flower: mk(2, { map: flowerT, side: T.DoubleSide, atlas: true }),
    };
    M.tex = { leaf: leafT, flower: flowerT };
    M.dLeaf = depth(true, leafT); M.dNeedle = depth(true, needleT); M.dBlossom = depth(true, blossomT); M.dWood = depth(true, null);
    // the shapes everything is made of
    const bg = new T.BufferGeometry(), bw = 0.5; // a blade: wide at the root, bent, to a point (scaled per blade)
    bg.setAttribute('position', new T.Float32BufferAttribute([-bw, 0, 0, bw, 0, 0, -bw * 0.78, 0.45, 0.05, bw * 0.78, 0.45, 0.05, -bw * 0.42, 0.8, 0.16, bw * 0.42, 0.8, 0.16, 0, 1, 0.3], 3));
    bg.setAttribute('normal', new T.Float32BufferAttribute(Array(7).fill([0, 1, 0]).flat(), 3));
    bg.setAttribute('aK', new T.Float32BufferAttribute([0, 0, 0.45, 0.45, 0.8, 0.8, 1], 1));
    bg.setAttribute('color', new T.Float32BufferAttribute(Array(7).fill([1, 1, 1, 1]).flat(), 4));
    bg.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]);
    const card = new T.PlaneGeometry(1, 1); card.translate(0, 0.5, 0); card.setAttribute('color', new T.Float32BufferAttribute(Array(4).fill([1, 1, 1, 1]).flat(), 4));
    const head = new T.PlaneGeometry(1, 1); head.rotateX(-Math.PI / 2); head.setAttribute('color', new T.Float32BufferAttribute(Array(4).fill([1, 1, 1, 1]).flat(), 4));
    M.bladeGeo = bg; M.cardGeo = card; M.headGeo = head;
    return M;
  },
  // ---------- each frame ----------
  tick(G, dt) {
    const gm = G && G.game, gfx = gm && gm.gfx;
    const here = this.wanted() && gfx && gfx.isThree && gfx.src && !gm.realm && !gm.cave && !gm.under && !(gm.shipHook && gm.shipHook.aboard && gm.shipHook.aboard()) && !(typeof Flight !== 'undefined' && Flight.inside);
    // a new world (you travelled), a new renderer, or the switch moved: start over
    if (gm && (gfx !== this.gfx || gm.T !== this.T || this.dirty)) {
      this.clear(); this.dirty = false;
      if (this.gfx !== gfx) { this.mats = null; this.group = null; if (typeof DetailProps !== 'undefined') DetailProps.MT = DetailProps.CM = DetailProps.TM = DetailProps.CD = null; }
      this.gfx = gfx; this.T = gm.T;
      const want = this.wanted() && gfx && gfx.isThree && !!gfx.src;
      if (want !== this.active) { this.active = want; this.rechunk(gm); }
    }
    if (!this.active) return;
    if (!this.mats) { try { this.mats = this.makeMats(gfx); } catch (e) { console.warn('detail world', e); this.active = false; this.rechunk(gm); return; } }
    if (!this.group) { this.group = new THREE.Group(); this.group.matrixAutoUpdate = false; }
    if (this.group.parent !== gfx.scenes[0]) gfx.scenes[0].add(this.group);
    this.group.visible = !!here;
    const C = this.cfg(), p = G.body.p;
    // the circles follow you; with nothing to draw (under water, in a cave...) they close so the plain world shows
    const R = here && this.TILES ? C.R : 0, RT = here && this.TILES ? C.RT : 0;
    this.zG[0] = this.zT[0] = p[0]; this.zG[1] = this.zT[1] = p[2]; this.zG[2] = R; this.zT[2] = RT;
    this.U.uDZoneG.value.fromArray(this.zG); this.U.uDZoneT.value.fromArray(this.zT); this.U.uDPl.value.set(p[0], p[1], p[2]);
    const fogD = gfx.S ? gfx.S.fogD : 0; for (const m of this.allMats) m.uniforms.uFogD.value = fogD;
    this.gm0 = gm; this.props(gm, here, p);
    this.structs(gm, here, p);
    if (!this.TILES) { for (const t of [...this.tiles.values()]) this.drop(t); this.jobs.length = 0; }
    if (!here || !this.TILES) return;
    // load the tiles you're near, closest first; drop the ones far behind
    const TL = this.TILE, cx = Math.floor(p[0] / TL), cz = Math.floor(p[2] / TL), n = Math.ceil(C.R / TL) + 1, dTile = (ix, iz) => Math.hypot(Math.max(ix * TL - p[0], 0, p[0] - (ix + 1) * TL), Math.max(iz * TL - p[2], 0, p[2] - (iz + 1) * TL));
    for (let iz = cz - n; iz <= cz + n; iz++) for (let ix = cx - n; ix <= cx + n; ix++) {
      const d = dTile(ix, iz), k = ix + ',' + iz; let t = this.tiles.get(k);
      if (d < C.R + 2 && !t) { t = { ix, iz, k, objs: [], trees: null }; this.tiles.set(k, t); this.jobs.push({ t, d, f: this.buildGround(gm, t, C) }); }
      if (t && d < C.RT + 4 && !t.trees) { t.trees = []; this.jobs.push({ t, d: d + 0.5, f: this.buildTrees(gm, t, C) }); }
    }
    for (const [k, t] of this.tiles) { const d = dTile(t.ix, t.iz); if (d > C.R + TL * 0.75) this.drop(t); else if (t.trees && t.trees.length && d > C.RT + TL * 0.75) { this.free(t.trees); t.trees = null; } }
    // do the work a few milliseconds a frame, nearest tile first
    if (this.jobs.length) {
      for (const j of this.jobs) j.d = dTile(j.t.ix, j.t.iz);
      this.jobs.sort((a, b) => a.d - b.d);
      const t0 = performance.now();
      while (this.jobs.length && performance.now() - t0 < C.ms) { const j = this.jobs[0]; if (j.t.dead) { this.jobs.shift(); continue; } let r; try { r = j.f.next(); } catch (e) { console.warn('detail tile', e); r = { done: true }; } if (r.done) this.jobs.shift(); }
    }
  },
  // the big things drawn in detail (js/detail-props.js): the main plaza in Berekor, Tobin's balloon
  props(gm, here, p) {
    if (typeof DetailProps === 'undefined') return;
    const home = !gm.T.theme && !gm.region;
    if (home && !this.plazaObjs && here) {
      try {
        // the plaza is a real building: a domed hall with one doorway, furnished inside (its walls and things are solid)
        const pz = DetailProps.plaza(this, SPAWN_H, Math.atan2(STATION.z, STATION.x));
        this.plazaObjs = pz.objs; this.plazaTris = pz.tris; this.plazaLights = pz.lights;
        for (const o of this.plazaObjs) { o.matrixAutoUpdate = false; o.updateMatrixWorld(true); this.group.add(o); }
      } catch (e) { console.warn('detail plaza', e); this.plazaObjs = []; }
    }
    this.plazaOn = !!(here && home && this.plazaObjs && this.plazaObjs.length);
    // Tobin's wooden ramp up to his basket, beside the plaza
    const tb = home && here && gm.landmarks && gm.landmarks.find(s => s && s.key === 'tobin-plaza' && s.merchant);
    if (tb && !this.tobinObjs) { try { this.tobinObjs = DetailProps.tobinRamp(this, tb, gm.T).objs; for (const o of this.tobinObjs) { o.matrixAutoUpdate = false; o.updateMatrixWorld(true); this.group.add(o); } } catch (e) { console.warn('detail ramp', e); this.tobinObjs = []; } }
    this.tobinOn = !!(tb && this.tobinObjs && this.tobinObjs.length);
    // close up the full detail; from farther away the simpler copies (DetailProps.farCopy), which look the same at that distance
    const show = (list, on, d) => { if (d > 550) on = false; /* lost in the fog by then */ for (const o of list || []) { const f = o.far, near = !f || d < 130; o.visible = on && near;
      if (f) { if (f.parent !== this.group) { f.updateMatrixWorld(true); this.group.add(f); } f.visible = on && !near; } } };
    show(this.tobinObjs, this.tobinOn, tb ? Math.hypot(p[0] - tb.x, p[2] - tb.z) : 0);
    show(this.plazaObjs, this.plazaOn, Math.hypot(p[0], p[2]));
    this.plazaSolid(gm, this.plazaOn);
    if (this.bPool && this.bFrame !== undefined && this.gfx.frames - this.bFrame > 1) for (const b of this.bPool) b.visible = false; // not drawn last frame
  },
  // while the detailed plaza is shown, the plain one's fountain, benches, lamps and arch stop being solid (its paving stays)
  // and the hall's walls and furniture take over; its lights become the hall's. Put back exactly when it goes.
  plazaSolid(gm, on) {
    if (!!this.hallOwner === on) return;
    const grid = gm.St && gm.St.grid, lm = (gm.landmarks || []).find(s => s && s.key === 'plaza'); if (!grid) return;
    if (on) {
      this.hallGrid = grid; this.hallOwner = { key: 'plaza-hall' }; this.hallLM = lm;
      const tris = [...this.plazaTris];
      if (lm && lm.gridTris) { this.lmTris = [...lm.gridTris]; grid.remove(lm); tris.push(...this.lmTris.filter(t => t.yhi - t.ylo < 0.02 && Math.abs(t.ylo - SPAWN_H - 0.16) < 0.03)); }
      if (lm) { this.lmLights = lm.lights; lm.lights = this.plazaLights || []; }
      grid.add(tris, this.hallOwner);
    } else {
      this.hallGrid.remove(this.hallOwner); this.hallOwner = null;
      const L = this.hallLM; if (L) { if (this.lmTris) this.hallGrid.add(this.lmTris, L); if (this.lmLights) L.lights = this.lmLights; }
      this.lmTris = this.lmLights = this.hallLM = null;
    }
  },
  // the structures near you (ruins, towers, villages...) as real buildings (js/detail-structs.js), one built per frame;
  // while one is shown its plain mesh isn't drawn and its solid triangles and lights are the detailed one's
  structs(gm, here, p) {
    if (typeof DetailProps === 'undefined' || !DetailProps.ST || !gm.St) return;
    if (gm.cabFor !== gm.landmarks) { gm.cabFor = gm.landmarks; gm.cabList = new Map(); for (const s of gm.landmarks || []) for (const c of (s && s.cabs) || []) gm.cabList.set(c.key, c); } // the mountain-top cabins
    const on = this.sOn = this.sOn || new Map(), list = gm.St.list, cabs = gm.cabList, get = k => list.get(k) || cabs.get(k), ty = typeof Device !== 'undefined' ? Device.type : 'computer', R = ty === 'phone' ? 90 : ty === 'tablet' ? 120 : 160;
    for (const [k, e] of on) { const s = get(k), d = s ? Math.hypot(s.x - p[0], s.z - p[2]) : 1e9; if (!here || s !== e.s || d > R + 30) this.unStruct(gm, k, e, s === e.s); }
    if (!here) return;
    for (const [k, s] of [...(gm.T.theme ? [] : list), ...cabs]) {
      if (!s || on.has(k) || !DetailProps.ST[s.type] || (s.type === 'cave' && window.CaveSites) || Math.hypot(s.x - p[0], s.z - p[2]) > R) continue;
      let r = null; try { r = DetailProps.struct(this, s); } catch (e) { console.warn('detail struct', s.type, e); }
      const e = { s, objs: r ? r.objs : [], owner: { key: 'ds:' + k } }; on.set(k, e);
      if (!r || !r.objs.length) break;
      for (const o of e.objs) { o.matrixAutoUpdate = false; o.updateMatrixWorld(true); this.group.add(o); }
      const grid = gm.St.grid; e.oldTris = s.gridTris ? [...s.gridTris] : null; grid.remove(s); grid.add(r.tris, e.owner);
      e.oldLights = s.lights; s.lights = r.lights;
      break; // one a frame
    }
  },
  unStruct(gm, k, e, putBack) {
    for (const o of e.objs) { if (o.parent) o.parent.remove(o); if (o.geometry && !o.geometry.shared) o.geometry.dispose(); }
    const grid = gm && gm.St && gm.St.grid;
    if (e.objs.length && grid) { grid.remove(e.owner); if (putBack) { if (e.oldTris) grid.add(e.oldTris, e.s); e.s.lights = e.oldLights; } }
    this.sOn.delete(k);
  },
  coversS(s) { const e = this.active && this.sOn && this.sOn.get(s.key); return !!(e && e.s === s && e.objs.length && this.group && this.group.visible); },
  // the world asks before drawing a plain landmark: true = drawn here in detail instead
  covers(key) { return this.active && (key === 'plaza' && !!this.plazaOn || key === 'tobin-plaza' && !!this.tobinOn); },
  // Tobin's balloon: drawn in detail wherever the plain one would be (false = draw the plain one)
  balloon(pos, yaw, sway) {
    if (!this.active || !this.group || !this.group.visible || typeof DetailProps === 'undefined') return false;
    const f = this.gfx.frames; if (this.bFrame !== f) { this.bFrame = f; this.bUsed = 0; for (const b of this.bPool || []) b.visible = false; }
    this.bPool = this.bPool || [];
    let b = this.bPool[this.bUsed]; if (!b) { try { b = DetailProps.balloon(this); } catch (e) { console.warn('detail balloon', e); return false; } this.bPool.push(b); this.group.add(b); }
    this.bUsed++; b.visible = true;
    b.matrix.makeRotationY(yaw).multiply(new THREE.Matrix4().makeRotationZ(sway)).setPosition(pos[0], pos[1], pos[2]); b.updateMatrixWorld(true);
    return true;
  },
  // put the plain trees and tufts back the way they were (or take them out), by rebuilding the world's tiles
  rechunk(gm) { if (!gm || !gm.chunks) return; gm.chunkJob = null; const G = gm.gfx; for (const ch of gm.chunks.values()) { G.free(ch.mesh); G.free(ch.deco); G.free(ch.decoLo); G.free(ch.decoT); G.free(ch.decoG); } gm.chunks.clear(); },
  add(t, list, o) { o.matrixAutoUpdate = false; o.updateMatrixWorld(true); this.group.add(o); list.push(o); },
  free(list) { for (const o of list) { if (o.parent) o.parent.remove(o); if (o.geometry && !o.geometry.shared) o.geometry.dispose(); } list.length = 0; },
  drop(t) { t.dead = true; this.free(t.objs); if (t.trees) this.free(t.trees); this.tiles.delete(t.k); },
  clear() {
    for (const t of [...this.tiles.values()]) this.drop(t); this.jobs = [];
    for (const o of this.plazaObjs || []) { if (o.parent) o.parent.remove(o); if (o.geometry) o.geometry.dispose(); } this.plazaObjs = null; this.plazaOn = false;
    for (const o of this.tobinObjs || []) { if (o.parent) o.parent.remove(o); if (o.geometry) o.geometry.dispose(); } this.tobinObjs = null; this.tobinOn = false;
    if (this.hallOwner) this.plazaSolid({ St: { grid: this.hallGrid } }, false); this.plazaTris = this.plazaLights = null;
    for (const b of this.bPool || []) if (b.parent) b.parent.remove(b); this.bPool = [];
    if (this.sOn) for (const [k, e] of [...this.sOn]) this.unStruct(this.gm0, k, e, true);
  },
  // ---------- a tile's ground, grass and flowers ----------
  *buildGround(gm, t, C) {
    if (gm.lor && gm.lor.det) { yield* this.isleGround(gm, t, C); return; }
    const T = gm.T, Th = THREE, TL = this.TILE, CL = this.CELL, NC = TL / CL, x0 = t.ix * TL, z0 = t.iz * TL, gi0 = x0 / CL, gj0 = z0 / CL;
    // the world's own heights, colours and normals at its 4 m points (one more round the edge for the normals)
    const P = NC + 1, hs = [], inf = [], col = [], nor = [];
    const vh = (i, j) => T.vh(gi0 + i, gj0 + j);
    let wet = true;
    for (let j = 0; j <= NC; j++) for (let i = 0; i <= NC; i++) {
      const x = x0 + i * CL, z = z0 + j * CL, h = vh(i, j); const info = T.info(x, z);
      let nx = vh(i - 1, j) - vh(i + 1, j), ny = 2 * CL, nz = vh(i, j - 1) - vh(i, j + 1); const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      hs.push(h); inf.push(info); nor.push([nx, ny, nz]); col.push(vertexColor(T, x, z, h, ny)); if (h > SEA - 1.5) wet = false;
    }
    if (wet) return; // all deep water
    yield;
    // a colour (or normal) at any spot, from the same triangles the world uses
    const tri = (arr, x, z) => {
      const fx = (x - x0) / CL, fz = (z - z0) / CL, i = Math.min(NC - 1, Math.max(0, Math.floor(fx))), j = Math.min(NC - 1, Math.max(0, Math.floor(fz))), u = fx - i, v = fz - j;
      const A = arr[j * P + i], B = arr[j * P + i + 1], Cc = arr[(j + 1) * P + i], D = arr[(j + 1) * P + i + 1], out = [];
      if (((gi0 + i) + (gj0 + j)) & 1) { if (u + v < 1) for (let k = 0; k < A.length; k++) out.push(A[k] + (B[k] - A[k]) * u + (Cc[k] - A[k]) * v); else for (let k = 0; k < A.length; k++) out.push(D[k] + (Cc[k] - D[k]) * (1 - u) + (B[k] - D[k]) * (1 - v)); }
      else { if (u > v) for (let k = 0; k < A.length; k++) out.push(A[k] + (B[k] - A[k]) * u + (D[k] - B[k]) * v); else for (let k = 0; k < A.length; k++) out.push(A[k] + (Cc[k] - A[k]) * v + (D[k] - Cc[k]) * u); }
      return out;
    };
    const infAt = (x, z) => inf[Math.min(NC, Math.max(0, Math.round((z - z0) / CL))) * P + Math.min(NC, Math.max(0, Math.round((x - x0) / CL)))];
    // the ground: 0.5 m squares that follow the world's triangles exactly, a hair above them, with tiny bumps
    {
      const S = 8, N = NC * S, V = N + 1, pos = new Float32Array(V * V * 3), nrm = new Float32Array(V * V * 3), clr = new Float32Array(V * V * 4), uv = new Float32Array(V * V * 2), idx = [];
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
        const x = x0 + i / S * CL, z = z0 + j / S * CL, k = j * V + i, c = tri(col, x, z), nn = tri(nor, x, z), bump = (RbZone.vn(x * 1.7, z * 1.7, 1e6, 7) - 0.5) * 0.05;
        pos[k * 3] = x; pos[k * 3 + 1] = T.ground(x, z) + 0.045 + bump; pos[k * 3 + 2] = z;
        const l = Math.hypot(nn[0], nn[1], nn[2]) || 1; nrm[k * 3] = nn[0] / l; nrm[k * 3 + 1] = nn[1] / l; nrm[k * 3 + 2] = nn[2] / l;
        clr[k * 4] = c[0]; clr[k * 4 + 1] = c[1]; clr[k * 4 + 2] = c[2]; clr[k * 4 + 3] = 1; uv[k * 2] = x / 3.5; uv[k * 2 + 1] = z / 3.5;
      }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const A = j * V + i, B = A + 1, Cc = A + V, D = Cc + 1, odd = ((gi0 + Math.floor(i / S)) + (gj0 + Math.floor(j / S))) & 1;
        if (odd) idx.push(A, Cc, B, B, Cc, D); else idx.push(A, D, B, A, Cc, D);
      }
      const geo = new Th.BufferGeometry(); geo.setAttribute('position', new Th.BufferAttribute(pos, 3)); geo.setAttribute('normal', new Th.BufferAttribute(nrm, 3)); geo.setAttribute('color', new Th.BufferAttribute(clr, 4)); geo.setAttribute('uv', new Th.BufferAttribute(uv, 2)); geo.setIndex(idx);
      geo.computeBoundingSphere();
      const m = new Th.Mesh(geo, this.mats.ground); m.receiveShadow = true; m.castShadow = false; this.add(t, t.objs, m);
    }
    yield;
    // what stands here already (houses, ruins, walls): no grass through their floors
    const block = new Uint8Array(TL * TL), tris = [];
    if (gm.St && gm.St.grid) gm.St.grid.near(x0 + TL / 2, z0 + TL / 2, TL * 0.75, tris);
    for (const tr of tris) {
      const gy = T.ground((tr[0][0] + tr[1][0] + tr[2][0]) / 3, (tr[0][2] + tr[1][2] + tr[2][2]) / 3); if (tr.ylo > gy + 2.5 || tr.yhi < gy - 0.6) continue;
      const ax = Math.max(0, Math.floor(Math.min(tr[0][0], tr[1][0], tr[2][0]) - x0)), bx = Math.min(TL - 1, Math.floor(Math.max(tr[0][0], tr[1][0], tr[2][0]) - x0));
      const az = Math.max(0, Math.floor(Math.min(tr[0][2], tr[1][2], tr[2][2]) - z0)), bz = Math.min(TL - 1, Math.floor(Math.max(tr[0][2], tr[1][2], tr[2][2]) - z0));
      for (let z = az; z <= bz; z++) for (let x = ax; x <= bx; x++) block[z * TL + x] = 1;
    }
    const blocked = (x, z) => block[Math.min(TL - 1, Math.max(0, Math.floor(z - z0))) * TL + Math.min(TL - 1, Math.max(0, Math.floor(x - x0)))];
    // grass blades wherever the world is green, thicker in clumps; plus a thick clump where the world had a tuft, and flowers where it had flowers
    const bl = [], fl = [], N0 = T.N, salt = (t.ix * 7919 + t.iz * 104729) | 0;
    const blade = (x, z, y, hgt, c, wide) => bl.push(x, y, z, hgt, wide, c[0], c[1], c[2]);
    const want = Math.round(TL * TL * C.blades);
    for (let k = 0; k < want; k++) {
      const x = x0 + this.h2(k, salt, 71) * TL, z = z0 + this.h2(k, salt, 72) * TL, c = tri(col, x, z), nn = tri(nor, x, z);
      const wg = RbZone.clamp((c[1] - Math.max(c[0], c[2]) - 0.04) / 0.1) * RbZone.clamp((nn[1] - 0.72) / 0.12);
      const clump = RbZone.fbm(x * 0.21, z * 0.21, 1e6, 73, 2);
      if (this.h2(k, salt, 74) > wg * (0.6 + clump * 0.6)) continue;
      const info = infAt(x, z); if (this.bare(T, info, x, z) || blocked(x, z)) continue;
      const y = T.ground(x, z); if (y < SEA + 0.25) continue;
      const v = this.h2(k, salt, 75), dry = this.h2(k, salt, 76) > 0.95, sh = 0.78 + v * 0.34;
      const bc = dry ? [c[0] * 1.35 + 0.08, c[1] * 1.12, c[2] * 0.9] : [c[0] * sh * 0.92, c[1] * sh, c[2] * sh * 0.85];
      blade(x, z, y, (0.15 + this.h2(k, salt, 77) * 0.24) * (0.55 + clump * 0.8), bc, 0.03 + v * 0.018);
      if (k % 2000 === 1999) yield;
    }
    yield;
    for (let gj = gj0; gj < gj0 + NC; gj++) for (let gi = gi0; gi < gi0 + NC; gi++) {
      const info = inf[(gj - gj0) * P + (gi - gi0)], r = N0.hash(gi, gj, 501), dk = this.kind(info.b, r, N0.hash(gi, gj, 506)); if (!dk || dk.tree || dk.rock) continue;
      const x = gi * CL + 0.6 + N0.hash(gi, gj, 502) * (CL - 1.2), z = gj * CL + 0.6 + N0.hash(gi, gj, 503) * (CL - 1.2);
      if (this.bare(T, info, x, z) || blocked(x, z)) continue; const y = T.ground(x, z); if (y < SEA - 0.3) continue;
      const rr = this.rnd(N0.hash(gi, gj, 507)), c = tri(col, x, z);
      if (dk.tuft) { // a thick, taller clump
        for (let q = 0; q < 22; q++) { const a = rr() * 6.283, d = Math.sqrt(rr()) * 0.45, sh = 0.8 + rr() * 0.3; blade(x + Math.cos(a) * d, z + Math.sin(a) * d, y, 0.25 + rr() * 0.3, [c[0] * sh * 0.95, c[1] * sh * 1.02, c[2] * sh * 0.85], 0.04); }
      } else { // a patch of flowers on thin stems, one kind per patch (sometimes two)
        const kinds = [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]], k1 = Math.floor(N0.hash(gi, gj, 506) * 4), k2 = Math.floor(rr() * 4), big = !!dk.sunflower;
        const n = big ? 3 : 6 + Math.floor(rr() * 6);
        for (let q = 0; q < n; q++) {
          const a = rr() * 6.283, d = Math.sqrt(rr()) * (big ? 0.4 : 0.75), fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d, fy = T.ground(fx, fz), hgt = big ? 0.9 + rr() * 0.4 : 0.22 + rr() * 0.2;
          blade(fx, fz, fy, hgt, [0.3, 0.52, 0.2], big ? 0.07 : 0.025);
          fl.push(fx + 0.3 * hgt * 0.06, fy + hgt * 0.97, fz + hgt * 0.06, big ? 0.34 : 0.07 + rr() * 0.05, rr() * 6.283, (rr() - 0.5) * 0.6, ...(big ? [0.5, 0] : kinds[rr() < 0.8 ? k1 : k2]));
        }
      }
    }
    yield;
    this.plant(t, bl, fl, salt, hs[Math.floor(P * P / 2)]);
  },
  // a tile's blades and flowers as instanced meshes (bl: x y z height width r g b; fl: x y z size yaw tilt u v)
  plant(t, bl, fl, salt, cy) {
    const Th = THREE, TL = this.TILE, x0 = t.ix * TL, z0 = t.iz * TL;
    const M4t = new Th.Matrix4(), Q = new Th.Quaternion(), E = new Th.Euler(), V = new Th.Vector3(), Sc = new Th.Vector3(), Cl = new Th.Color(), sphere = new Th.Sphere(new Th.Vector3(x0 + TL / 2, cy, z0 + TL / 2), TL * 0.75 + 4);
    const geoFor = base => { const g = new Th.BufferGeometry(); for (const a in base.attributes) g.setAttribute(a, base.attributes[a]); g.setIndex(base.index); g.boundingSphere = sphere; g.boundingBox = null; g.shared = false; g.dispose = () => {}; return g; };
    if (bl.length) {
      const n = bl.length / 8, im = new Th.InstancedMesh(geoFor(this.mats.bladeGeo), this.mats.blade, n);
      for (let i = 0; i < n; i++) {
        const o = i * 8; E.set((this.h2(i, salt, 81) - 0.5) * 0.5, this.h2(i, salt, 82) * 6.283, (this.h2(i, salt, 83) - 0.5) * 0.5); Q.setFromEuler(E);
        V.set(bl[o], bl[o + 1], bl[o + 2]); Sc.set(bl[o + 4], bl[o + 3], 1); M4t.compose(V, Q, Sc); im.setMatrixAt(i, M4t); Cl.setRGB(bl[o + 5], bl[o + 6], bl[o + 7]); im.setColorAt(i, Cl);
      }
      im.castShadow = false; im.receiveShadow = true; this.add(t, t.objs, im);
    }
    if (fl.length) {
      const n = fl.length / 8, im = new Th.InstancedMesh(geoFor(this.mats.headGeo), this.mats.flower, n), uvo = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) {
        const o = i * 8; E.set(fl[o + 5], fl[o + 4], 0, 'YXZ'); Q.setFromEuler(E); V.set(fl[o], fl[o + 1], fl[o + 2]); Sc.set(fl[o + 3], 1, fl[o + 3]); M4t.compose(V, Q, Sc); im.setMatrixAt(i, M4t);
        Cl.setRGB(1, 1, 1); im.setColorAt(i, Cl); uvo[i * 2] = fl[o + 6]; uvo[i * 2 + 1] = fl[o + 7];
      }
      im.geometry.setAttribute('aUvOff', new Th.InstancedBufferAttribute(uvo, 2)); im.castShadow = false; im.receiveShadow = true; this.add(t, t.objs, im);
    }
  },
  // ---------- a tile's trees ----------
  *buildTrees(gm, t, C) {
    if (gm.lor && gm.lor.det) { yield* this.isleTrees(gm, t, C); return; }
    const T = gm.T, Th = THREE, TL = this.TILE, CL = this.CELL, NC = TL / CL, N0 = T.N, list = [];
    for (let gj = t.iz * NC; gj < (t.iz + 1) * NC; gj++) for (let gi = t.ix * NC; gi < (t.ix + 1) * NC; gi++) {
      const r = N0.hash(gi, gj, 501); if (r >= 0.125) continue;
      const info = T.info(gi * CL, gj * CL), r2 = N0.hash(gi, gj, 506), dk = this.kind(info.b, r, r2); if (!dk || !(dk.tree || dk.rock)) continue;
      const x = gi * CL + 0.6 + N0.hash(gi, gj, 502) * (CL - 1.2), z = gj * CL + 0.6 + N0.hash(gi, gj, 503) * (CL - 1.2);
      if (this.bare(T, info, x, z) || this.onStruct(gm, x, z)) continue; const y = T.ground(x, z); if (y < SEA - 0.3 && info.b !== 7 && info.b !== 0) continue;
      list.push({ dk, x, y, z, s: (0.8 + N0.hash(gi, gj, 504) * 0.6) * (dk.k || dk.rock), r2, b: info.b, seed: r2 * 0.7 + N0.hash(gi, gj, 505) * 0.3 });
    }
    if (!list.length) return;
    yield* this.treeMeshes(t, list, C);
  },
  *treeMeshes(t, list, C) {
    const Th = THREE;
    const B = { bark: this.batch(), birch: this.batch(), rock: this.batch(), leaf: [], needle: [], blossom: [] };
    for (const sp of list) { if (sp.dk.rock) this.boulder(sp, B.rock); else this.grow(sp, B, C); yield; }
    if (t.dead || !t.trees) return;
    for (const [k, mat, dmat] of [['bark', this.mats.bark, this.mats.dWood], ['birch', this.mats.birch, this.mats.dWood], ['rock', this.mats.rock, this.mats.dWood]]) {
      const b = B[k]; if (!b.I.length) continue;
      const geo = new Th.BufferGeometry(); geo.setAttribute('position', new Th.Float32BufferAttribute(b.P, 3)); geo.setAttribute('normal', new Th.Float32BufferAttribute(b.N, 3)); geo.setAttribute('uv', new Th.Float32BufferAttribute(b.U, 2)); geo.setAttribute('color', new Th.Float32BufferAttribute(b.C, 4)); geo.setIndex(b.I); geo.computeBoundingSphere();
      const m = new Th.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.customDepthMaterial = dmat; this.add(t, t.trees, m);
    }
    yield;
    const M4t = new Th.Matrix4(), Q = new Th.Quaternion(), E = new Th.Euler(), V = new Th.Vector3(), Sc = new Th.Vector3(), Cl = new Th.Color();
    for (const [k, mat, dmat] of [['leaf', this.mats.leaf, this.mats.dLeaf], ['needle', this.mats.needle, this.mats.dNeedle], ['blossom', this.mats.blossom, this.mats.dBlossom]]) {
      const L = B[k]; if (!L.length) continue; const n = L.length / 10;
      const g = new Th.BufferGeometry(); const base = this.mats.cardGeo; for (const a in base.attributes) g.setAttribute(a, base.attributes[a]); g.setIndex(base.index); g.dispose = () => {};
      let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], L[i * 10 + a]); hi[a] = Math.max(hi[a], L[i * 10 + a]); }
      g.boundingSphere = new Th.Sphere(new Th.Vector3((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2), Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 + 2);
      const im = new Th.InstancedMesh(g, mat, n);
      for (let i = 0; i < n; i++) { const o = i * 10; E.set(L[o + 4], L[o + 5], L[o + 6]); Q.setFromEuler(E); V.set(L[o], L[o + 1], L[o + 2]); Sc.set(L[o + 3], L[o + 3], L[o + 3]); M4t.compose(V, Q, Sc); im.setMatrixAt(i, M4t); Cl.setRGB(L[o + 7], L[o + 8], L[o + 9]); im.setColorAt(i, Cl); }
      im.castShadow = true; im.receiveShadow = true; im.customDepthMaterial = dmat; this.add(t, t.trees, im);
    }
  },
  // ---------- Lorinix's floating islands (js/lorinix2.js hands over gm.lor.det) ----------
  // grass blades on each island's grassy top, coloured like the grass (or the patch) under them, thick in clumps; none on
  // paths, in courtyards and ponds (the island's keep list) or under anything built there
  *isleGround(gm, t, C) {
    const D = gm.lor.det, TL = this.TILE, x0 = t.ix * TL, z0 = t.iz * TL;
    const near = D.isles.filter(q => Math.hypot(Math.max(x0 - q.I.x, 0, q.I.x - x0 - TL), Math.max(z0 - q.I.z, 0, q.I.z - z0 - TL)) < q.I.r); if (!near.length) return;
    yield;
    const isleAt = (x, z) => { for (const q of near) if (Math.hypot(x - q.I.x, z - q.I.z) < q.I.r) return q; return null; };
    const block = new Uint8Array(TL * TL), tris = [];
    if (gm.St && gm.St.grid) gm.St.grid.near(x0 + TL / 2, z0 + TL / 2, TL * 0.75, tris);
    // only the squares a triangle really covers (seen from above), or that a wall stands on: walls round a flower bed don't bare its middle
    const segD = (px, pz, a, b) => { const vx = b[0] - a[0], vz = b[2] - a[2], u = Math.max(0, Math.min(1, ((px - a[0]) * vx + (pz - a[2]) * vz) / (vx * vx + vz * vz || 1))); return Math.hypot(px - a[0] - vx * u, pz - a[2] - vz * u); };
    for (const tr of tris) {
      if (near.some(q => q.skip.has(tr))) continue;
      const cx = (tr[0][0] + tr[1][0] + tr[2][0]) / 3, cz = (tr[0][2] + tr[1][2] + tr[2][2]) / 3, q = isleAt(cx, cz), gy = q && q.gy(cx, cz); if (gy == null || tr.ylo > gy + 2.5 || tr.yhi < gy - 0.6) continue;
      const [A, B, Cc] = tr, d = (B[2] - Cc[2]) * (A[0] - Cc[0]) + (Cc[0] - B[0]) * (A[2] - Cc[2]);
      const ax = Math.max(0, Math.floor(Math.min(A[0], B[0], Cc[0]) - x0 - 1)), bx = Math.min(TL - 1, Math.floor(Math.max(A[0], B[0], Cc[0]) - x0 + 1));
      const az = Math.max(0, Math.floor(Math.min(A[2], B[2], Cc[2]) - z0 - 1)), bz = Math.min(TL - 1, Math.floor(Math.max(A[2], B[2], Cc[2]) - z0 + 1));
      for (let z = az; z <= bz; z++) for (let x = ax; x <= bx; x++) { const px = x0 + x + 0.5, pz = z0 + z + 0.5; let hit = Math.min(segD(px, pz, A, B), segD(px, pz, B, Cc), segD(px, pz, Cc, A)) < 0.45;
        if (!hit && Math.abs(d) > 1e-6) { const u = ((B[2] - Cc[2]) * (px - Cc[0]) + (Cc[0] - B[0]) * (pz - Cc[2])) / d, v = ((Cc[2] - A[2]) * (px - Cc[0]) + (A[0] - Cc[0]) * (pz - Cc[2])) / d; hit = u >= 0 && v >= 0 && u + v <= 1; }
        if (hit) block[z * TL + x] = 1; }
    }
    const blocked = (x, z) => block[Math.min(TL - 1, Math.max(0, Math.floor(z - z0))) * TL + Math.min(TL - 1, Math.max(0, Math.floor(x - x0)))];
    yield;
    // the ground: 0.5 m squares on the island's top, a hair above it, coloured like the grass and its patches (the paths stay on top)
    { const Th = THREE, S = 2, N = TL * S, V = N + 1, pos = [], nrm = [], clr = [], uv = [], idx = [], vi = new Int32Array(V * V).fill(-1);
      const vert = (i, j) => { const k = j * V + i; if (vi[k] >= 0) return vi[k]; const x = x0 + i / S, z = z0 + j / S, q = isleAt(x, z), y = q && q.gy(x, z); if (y == null) return vi[k] = -2;
        const yx = q.gy(x + 0.5, z), yz = q.gy(x, z + 0.5); let nx = yx == null ? 0 : y - yx, nz = yz == null ? 0 : y - yz, ny = 0.5; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
        const c = q.colAt(x, z) || q.grass, bump = (RbZone.vn(x * 1.7, z * 1.7, 1e6, 7) - 0.5) * 0.05;
        pos.push(x, y + 0.035 + bump, z); nrm.push(nx, ny, nz); clr.push(c[0], c[1], c[2], 1); uv.push(x / 3.5, z / 3.5); return vi[k] = pos.length / 3 - 1; };
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const x = x0 + (i + 0.5) / S, z = z0 + (j + 0.5) / S, q = isleAt(x, z); if (!q || blocked(x, z)) continue;
        const A = vert(i, j), B = vert(i + 1, j), Cc = vert(i, j + 1), D = vert(i + 1, j + 1); if (A < 0 || B < 0 || Cc < 0 || D < 0) continue;
        idx.push(A, Cc, B, B, Cc, D);
      }
      if (idx.length) { const geo = new Th.BufferGeometry(); geo.setAttribute('position', new Th.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new Th.Float32BufferAttribute(nrm, 3)); geo.setAttribute('color', new Th.Float32BufferAttribute(clr, 4)); geo.setAttribute('uv', new Th.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeBoundingSphere();
        const m = new Th.Mesh(geo, this.mats.ground); m.receiveShadow = true; m.castShadow = false; this.add(t, t.objs, m); } }
    yield;
    const bl = [], salt = (t.ix * 7919 + t.iz * 104729) | 0, want = Math.round(TL * TL * C.blades);
    const blade = (x, z, y, hgt, c, wide) => bl.push(x, y, z, hgt, wide, c[0], c[1], c[2]);
    let cy = null;
    for (let k = 0; k < want; k++) {
      const x = x0 + this.h2(k, salt, 71) * TL, z = z0 + this.h2(k, salt, 72) * TL, q = isleAt(x, z); if (!q) continue;
      const clump = RbZone.fbm(x * 0.21, z * 0.21, 1e6, 73, 2); if (this.h2(k, salt, 74) > 0.62 + clump * 0.5) continue;
      if (blocked(x, z) || q.bare(x, z)) continue; const y = q.gy(x, z); if (y == null) continue; if (cy == null) cy = y;
      const c = q.colAt(x, z) || q.grass, v = this.h2(k, salt, 75), dry = this.h2(k, salt, 76) > (q.dry ? 0.9 : 0.96), sh = 0.8 + v * 0.32;
      const bc = dry ? [c[0] * 1.3 + 0.07, c[1] * 1.1, c[2] * 0.9] : [c[0] * sh * 0.92, c[1] * sh, c[2] * sh * 0.85];
      blade(x, z, y, (0.15 + this.h2(k, salt, 77) * 0.24) * (0.55 + clump * 0.8), bc, 0.03 + v * 0.018);
      if (k % 2000 === 1999) yield;
    }
    // thick, taller clumps here and there
    for (let k = 0; k < 14; k++) {
      const x = x0 + this.h2(k, salt, 91) * TL, z = z0 + this.h2(k, salt, 92) * TL, q = isleAt(x, z); if (!q || blocked(x, z) || q.bare(x, z)) continue; const y = q.gy(x, z); if (y == null) continue;
      const rr = this.rnd(this.h2(k, salt, 93)), c = q.colAt(x, z) || q.grass;
      for (let n = 0; n < 22; n++) { const a = rr() * 6.283, d = Math.sqrt(rr()) * 0.45, sh = 0.8 + rr() * 0.3, fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d, fy = q.gy(fx, fz); if (fy != null) blade(fx, fz, fy, 0.25 + rr() * 0.3, [c[0] * sh * 0.95, c[1] * sh * 1.02, c[2] * sh * 0.85], 0.04); }
    }
    // the flowers lorinix2.js put down, on thin stems with real flower heads
    const fl = [], F = gm.lor.det.fl, kinds = [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]];
    for (let i = 0; i < F.length; i += 4) { const x = F[i], y = F[i + 1], z = F[i + 2]; if (x < x0 || x >= x0 + TL || z < z0 || z >= z0 + TL) continue; const r = F[i + 3], hgt = 0.34 + r * 0.16;
      for (let m = 0; m < 2; m++) { const fx = x + (m ? Math.cos(r * 50) * 0.3 : 0), fz = z + (m ? Math.sin(r * 50) * 0.3 : 0), hh = hgt * (m ? 0.8 : 1);
        blade(fx, fz, y, hh, [0.3, 0.52, 0.2], 0.03); fl.push(fx + hh * 0.02, y + hh * 0.97, fz + hh * 0.06, 0.24 + r * 0.1, r * 40 + m * 2, 0.45 + (r * 7 % 1) * 0.5, ...kinds[(Math.floor(r * 97) + m) % 4]); } if (cy == null) cy = y; }
    if (!bl.length || t.dead) return;
    yield;
    this.plant(t, bl, fl, salt, cy);
  },
  // the islands' trees (the ones lorinix2.js wrote down where it put its plain ones), in detail
  *isleTrees(gm, t, C) {
    const TL = this.TILE, x0 = t.ix * TL, z0 = t.iz * TL;
    const list = gm.lor.det.trees.filter(p => p.x >= x0 && p.x < x0 + TL && p.z >= z0 && p.z < z0 + TL).map(p => ({ dk: { tree: p.kind, k: 1, col: p.col }, x: p.x, y: p.y, z: p.z, s: p.s, r2: p.seed, b: 2, seed: p.seed }));
    if (!list.length) return;
    yield* this.treeMeshes(t, list, C);
  },
  batch() { return { P: [], N: [], U: [], C: [], I: [] }; },
  // weathered rock: grey grain with dark and pale specks, fine cracks and a few lichen-pale blotches (white-ish, tinted per rock)
  rockPics() {
    return RbZone.paint(256, 256, (u, v) => {
      const big = RbZone.fbm(u * 5, v * 5, 5, 1701, 4), fine = RbZone.vn(u * 120, v * 120, 120, 1703), sp = RbZone.h2(Math.floor(u * 200), Math.floor(v * 200), 1705);
      const blot = RbZone.clamp((RbZone.fbm(u * 7, v * 7, 7, 1709, 3) - 0.64) * 6);
      let k = 0.88 + (big - 0.5) * 0.2 + (fine - 0.5) * 0.12, h = 0.5 + (big - 0.5) * 0.4 + (fine - 0.5) * 0.3;
      if (sp > 0.94) k -= 0.1; else if (sp < 0.04) k += 0.06;
      k = Math.min(0.98, k + blot * 0.08);
      return [k * 255, k * 252, k * 246, RbZone.clamp(h)];
    }, 5, true);
  },
  // a unit icosphere (shared), subdivided n times
  ico(n) {
    this.IC = this.IC || {}; if (this.IC[n]) return this.IC[n];
    const t = (1 + Math.sqrt(5)) / 2; let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v => { const l = Math.hypot(...v); return v.map(x => x / l); });
    let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    for (let s = 0; s < n; s++) { const c = new Map(), nf = [], mid = (a, b) => { const k = a < b ? a * 9999 + b : b * 9999 + a; if (c.has(k)) return c.get(k); const m = V[a].map((v, i) => (v + V[b][i]) / 2), l = Math.hypot(...m); V.push(m.map(x => x / l)); c.set(k, V.length - 1); return V.length - 1; };
      for (const [a, b, cc] of F) { const ab = mid(a, b), bc = mid(b, cc), ca = mid(cc, a); nf.push([a, ab, ca], [b, bc, ab], [cc, ca, bc], [ab, bc, ca]); } F = nf; }
    return this.IC[n] = { V, F };
  },
  n3(x, y, z, seed) { // smooth 3D value noise, 0..1
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi, s = f => f * f * (3 - 2 * f), u = s(fx), v = s(fy), w = s(fz), h = (a, b, c) => RbZone.h2(a + c * 157, b - c * 61, seed);
    const l = (a, b, t) => a + (b - a) * t;
    return l(l(l(h(xi, yi, zi), h(xi + 1, yi, zi), u), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v), l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v), w);
  },
  // one boulder where the world has a plain one: a lumpy stone split along a few flat broken faces, darker in its hollows
  // and where it meets the ground, with moss on top in green places, snow on top in cold ones, layered bands in the
  // red rock lands; a smaller stone leaning on it and a few pebbles round it, like the plain one
  boulder(sp, b) {
    const hx = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
    const s = sp.s, r2 = sp.r2, bio = sp.b, base = hx(sp.dk.col), moss = sp.dk.moss || bio === 6 && r2 > 0.55, snow = bio === 5, band = bio === 12 || bio === 20 || bio === 4;
    const one = (cx, cy, cz, R, sub, seed, cuts) => {
      const { V, F } = this.ico(sub), i0 = b.P.length / 3, rot = seed * 6.283, cr = Math.cos(rot), sr = Math.sin(rot), pts = [], ks = [];
      const pl = []; for (let k = 0; k < cuts; k++) { const a = RbZone.h2(k, seed * 999 | 0, 1711) * 6.283, e = (RbZone.h2(k, seed * 999 | 0, 1712) - 0.4) * 1.1; pl.push([Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e), (e > 0.35 ? 0.9 : 0.8) + RbZone.h2(k, seed * 999 | 0, 1713) * 0.14]); }
      for (const v of V) {
        let k = 1 + (this.n3(v[0] * 1.6 + seed * 9, v[1] * 1.6, v[2] * 1.6, 1714) - 0.5) * 0.4 + (this.n3(v[0] * 4.5, v[1] * 4.5 + seed * 5, v[2] * 4.5, 1715) - 0.5) * 0.12 + (this.n3(v[0] * 11, v[1] * 11, v[2] * 11 + seed * 3, 1719) - 0.5) * 0.035;
        let p = [v[0] * k, v[1] * k, v[2] * k];
        for (const q of pl) { const d = p[0] * q[0] + p[1] * q[1] + p[2] * q[2]; if (d > q[3]) { const m = (d - q[3]) * 0.92; p = [p[0] - q[0] * m, p[1] - q[1] * m, p[2] - q[2] * m]; } }
        const lx = p[0] * R[0], ly = p[1] * R[1], lz = p[2] * R[2]; pts.push([cx + lx * cr - lz * sr, cy + ly, cz + lx * sr + lz * cr]); ks.push(k);
      }
      const nrm = pts.map(() => [0, 0, 0]);
      for (const [a, c, d] of F) { const A = pts[a], B2 = pts[c], C2 = pts[d], ux = B2[0] - A[0], uy = B2[1] - A[1], uz = B2[2] - A[2], vx = C2[0] - A[0], vy = C2[1] - A[1], vz = C2[2] - A[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const i of [a, c, d]) { nrm[i][0] += nx; nrm[i][1] += ny; nrm[i][2] += nz; } }
      const tint = 1.45 + RbZone.h2(seed * 999 | 0, 3, 1716) * 0.2;
      pts.forEach((P, i) => {
        const n = nrm[i], l = Math.hypot(n[0], n[1], n[2]) || 1, nx = n[0] / l, ny = n[1] / l, nz = n[2] / l, up = (P[1] - (cy - R[1])) / (2 * R[1]);
        let c = base.map(x => x * tint), sh = 0.78 + RbZone.clamp((ks[i] - 0.85) * 1.6) * 0.3; sh *= 0.72 + 0.28 * RbZone.clamp((up - 0.15) * 3.5);
        if (band) { const bb = Math.sin(P[1] * 4.2 + this.n3(P[0] * 0.8, P[1] * 0.5, P[2] * 0.8, 1717) * 3); c = c.map(x => x * (1 + bb * 0.07)); }
        c = c.map(x => x * sh);
        const nz2 = this.n3(P[0] * 2.2, P[1] * 2.2, P[2] * 2.2, 1718);
        if (moss) { const m = RbZone.clamp((ny - 0.45 + (nz2 - 0.5) * 0.8) * 3); c = c.map((x, j) => x + ([0.42, 0.56, 0.24][j] * (0.85 + nz2 * 0.3) - x) * m * 0.8); }
        if (snow) { const m = RbZone.clamp((ny - 0.42 + (nz2 - 0.5) * 0.5) * 4); c = c.map((x, j) => x + ([0.93, 0.95, 0.99][j] - x) * m); }
        const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), sc = 0.8, uv = ay > ax && ay > az ? [P[0] * sc, P[2] * sc] : ax > az ? [P[2] * sc, P[1] * sc] : [P[0] * sc, P[1] * sc];
        b.P.push(P[0], P[1], P[2]); b.N.push(nx, ny, nz); b.U.push(uv[0], uv[1]); b.C.push(c[0], c[1], c[2], 1);
      });
      for (const [a, c, d] of F) b.I.push(i0 + a, i0 + c, i0 + d);
    };
    const x = sp.x, y = sp.y, z = sp.z;
    one(x, y + 0.05 * s, z, [s * (0.95 + r2 * 0.3), s * 0.78, s * (0.85 + (1 - r2) * 0.3)], s > 1.1 ? 3 : 2, sp.seed, 7);
    if (s > 0.7) {
      const a = r2 * 11, d = s * 0.95; one(x + Math.cos(a) * d, y + 0.0, z + Math.sin(a) * d, [s * 0.45, s * 0.38, s * 0.42], 2, sp.seed + 0.37, 5);
      for (let k = 0; k < 4; k++) { const bb = a + 1.2 + k * 1.1, e = s * (1.15 + (k % 2) * 0.3), rr = 0.12 + (k % 3) * 0.05; one(x + Math.cos(bb) * e, y - 0.04, z + Math.sin(bb) * e, [rr * 1.2, rr * 0.7, rr], 1, sp.seed + 0.11 * (k + 1), 3); }
    }
  },
  // a bent tapering tube along three points, into a batch
  tube(b, a, m, e, r0, r1, rs, ls, vOff, tint, flare, seed) {
    const base = b.P.length / 3, ax = e[0] - a[0], ay = e[1] - a[1], az = e[2] - a[2], len = Math.hypot(ax, ay, az);
    let pnx = 0, pny = 0, pnz = 0, first = true;
    for (let i = 0; i <= ls; i++) {
      const t = i / ls, it = 1 - t;
      const px = it * it * a[0] + 2 * it * t * m[0] + t * t * e[0], py = it * it * a[1] + 2 * it * t * m[1] + t * t * e[1], pz = it * it * a[2] + 2 * it * t * m[2] + t * t * e[2];
      let tx = 2 * it * (m[0] - a[0]) + 2 * t * (e[0] - m[0]), ty = 2 * it * (m[1] - a[1]) + 2 * t * (e[1] - m[1]), tz = 2 * it * (m[2] - a[2]) + 2 * t * (e[2] - m[2]); const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      // a normal that turns smoothly along the tube
      let nx, ny, nz;
      if (first) { if (Math.abs(ty) < 0.9) { nx = tz; ny = 0; nz = -tx; } else { nx = 0; ny = -tz; nz = ty; } first = false; } else { const d = pnx * tx + pny * ty + pnz * tz; nx = pnx - tx * d; ny = pny - ty * d; nz = pnz - tz * d; }
      const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl; pnx = nx; pny = ny; pnz = nz;
      const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx;
      let r = r0 + (r1 - r0) * t; if (flare && t < 0.2) r *= 1 + (0.2 - t) * 4;
      for (let j = 0; j <= rs; j++) {
        const ang = j / rs * 6.283, lump = 1 + 0.07 * Math.sin(ang * 3 + t * 7 + seed * 20), cs = Math.cos(ang), sn = Math.sin(ang);
        const dx = nx * cs + bx * sn, dy = ny * cs + by * sn, dz = nz * cs + bz * sn;
        b.P.push(px + dx * r * lump, py + dy * r * lump, pz + dz * r * lump); b.N.push(dx, dy, dz); b.U.push(j / rs * Math.max(1, Math.round(r * 12)) * 0.5, vOff + t * len / 1.6); b.C.push(tint[0], tint[1], tint[2], 1);
      }
    }
    for (let i = 0; i < ls; i++) for (let j = 0; j < rs; j++) { const k = base + i * (rs + 1) + j, k2 = k + rs + 1; b.I.push(k, k2, k + 1, k + 1, k2, k2 + 1); }
  },
  // one tree from its seed: leafy (oak-like), cherry blossom, birch or pine
  grow(sp, B, C) {
    const rand = this.rnd(sp.seed + 0.0001), S = sp.s, kind = sp.dk.tree;
    const hexRGB = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
    const leaves = (L, x, y, z, size, tint, n, spread, droop) => {
      for (let k = 0; k < n; k++) {
        const u = rand() * 6.283, v = Math.acos(2 * rand() - 1), rr = Math.cbrt(rand()) * spread;
        const px = x + Math.sin(v) * Math.cos(u) * rr, py = y + Math.cos(v) * rr * 0.65 + spread * 0.15, pz = z + Math.sin(v) * Math.sin(u) * rr;
        const sz = size * (0.75 + rand() * 0.5), sh = 0.82 + rand() * 0.3, inner = 0.78 + 0.22 * Math.min(1, rr / spread + 0.2); // inner leaves a bit darker
        L.push(px, py - sz * droop, pz, sz, (rand() - 0.5) * 1.6, u + 1.57, (rand() - 0.5) * 1.6 + 0.3, tint[0] * sh * inner, tint[1] * sh * inner, tint[2] * sh * inner);
      }
    };
    if (kind === 'pine') {
      // a straight trunk, whorls of drooping branches that get shorter towards the top, needle sprays along each branch
      const H = 6.2 * S, base = [sp.x, sp.y - 0.3, sp.z], top = [sp.x + (rand() - 0.5) * 0.2, sp.y + H, sp.z + (rand() - 0.5) * 0.2], r0 = 0.24 * S;
      this.tube(B.bark, base, [(base[0] + top[0]) / 2, (base[1] + top[1]) / 2, (base[2] + top[2]) / 2], top, r0, r0 * 0.12, 10, 7, 0, [0.82, 0.72, 0.66], true, sp.seed);
      const tiers = Math.round(10 + S * 2), per = Math.max(6, Math.round(C.leaves * 13)), needle = [0.42, 0.6, 0.4];
      for (let w = 0; w < tiers; w++) {
        const f = w / tiers, hy = sp.y + H * (0.22 + f * 0.74), reach = (1 - f) * 2.3 * S + 0.35 * S, nb = 5 + Math.floor(rand() * 2);
        for (let k = 0; k < nb; k++) {
          const a = k / nb * 6.283 + w * 0.7 + rand() * 0.5, ca = Math.cos(a), sa = Math.sin(a), st = [sp.x + ca * 0.05, hy, sp.z + sa * 0.05], en = [sp.x + ca * reach, hy - reach * 0.32, sp.z + sa * reach];
          this.tube(B.bark, st, [sp.x + ca * reach * 0.5, hy + reach * 0.02, sp.z + sa * reach * 0.5], en, 0.03 * S * (1 - f * 0.5), 0.008 * S, 4, 2, rand(), [0.8, 0.7, 0.62], false, sp.seed);
          for (let q = 0; q < per; q++) {
            const t = 0.12 + q / per * 0.9, px = st[0] + (en[0] - st[0]) * t, py = st[1] + (en[1] - st[1]) * t + 0.05, pz = st[2] + (en[2] - st[2]) * t, sz = (0.7 + rand() * 0.3) * S * (1 - f * 0.35);
            const sh = 0.8 + rand() * 0.3; B.needle.push(px, py - sz * 0.15, pz, sz, 1.2 + rand() * 0.5, a + 1.57 + (rand() - 0.5) * 1.2, (rand() - 0.5) * 0.8, needle[0] * sh, needle[1] * sh, needle[2] * sh);
          }
        }
      }
      for (let q = 0; q < 5; q++) B.needle.push(top[0], top[1] - 0.5 * S + q * 0.08, top[2], 0.7 * S, (rand() - 0.5) * 0.4, rand() * 6.283, 0, needle[0], needle[1], needle[2]);
      return;
    }
    const birch = kind === 'birch', bl = kind === 'blossom', wood = birch ? B.birch : B.bark, tint = bl ? [0.78, 0.66, 0.66] : [1, 1, 1];
    const foliage = birch ? [0.66, 0.84, 0.42] : bl ? [1, 1, 1] : hexRGB(sp.dk.col).map(v => v * 1.02);
    const L = bl ? B.blossom : B.leaf, perEnd = Math.max(5, Math.round((birch ? 12 : bl ? 22 : 26) * C.leaves)), cardS = (birch ? 0.55 : bl ? 0.66 : 0.82) * S;
    const RS = [9, 7, 5, 4], LS = [6, 4, 3, 2];
    const grow = (from, dir, len, rad, depth) => {
      const to = [from[0] + dir[0] * len, from[1] + dir[1] * len, from[2] + dir[2] * len], mid = [(from[0] + to[0]) / 2 + (rand() - 0.5) * len * 0.18, (from[1] + to[1]) / 2 + rand() * len * 0.07, (from[2] + to[2]) / 2 + (rand() - 0.5) * len * 0.18];
      this.tube(wood, from, mid, to, rad, rad * 0.66, RS[depth], LS[depth], depth === 0 ? 0 : rand(), tint, depth === 0, sp.seed);
      if (depth >= (birch ? 2 : 3)) { leaves(L, to[0], to[1], to[2], cardS, foliage, perEnd * (birch ? 2 : 1), (birch ? 0.9 : bl ? 1.0 : 1.25) * S, 0.3); return; }
      const kids = depth === 0 ? (birch ? 3 : 4) : 2 + (rand() < 0.5 ? 1 : 0);
      for (let k = 0; k < kids; k++) {
        const around = k / kids * 6.283 + rand() * 0.9, tilt = birch ? 0.35 + rand() * 0.3 : depth === 0 ? 0.75 + rand() * 0.35 : 0.45 + rand() * 0.5;
        let nd = [dir[0] * Math.cos(tilt) + Math.cos(around) * Math.sin(tilt), dir[1] * Math.cos(tilt) + 0.25, dir[2] * Math.cos(tilt) + Math.sin(around) * Math.sin(tilt)]; const l = Math.hypot(...nd); nd = nd.map(v => v / l);
        const f = depth === 0 ? 0.62 + k * 0.08 + (birch ? 0.1 : 0) : 1, at = [from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f, from[2] + (to[2] - from[2]) * f];
        grow(at, nd, len * (depth === 0 ? (birch ? 0.5 : 0.62) : 0.72) * (0.85 + rand() * 0.3), rad * 0.62, depth + 1);
      }
    };
    const H = (birch ? 4.2 : bl ? 2.3 : 2.9) * S, d0 = [(rand() - 0.5) * 0.12, 1, (rand() - 0.5) * 0.12], dl = Math.hypot(...d0);
    grow([sp.x, sp.y - 0.3, sp.z], d0.map(v => v / dl), H, (birch ? 0.13 : bl ? 0.2 : 0.26) * S, 0);
  },
};
