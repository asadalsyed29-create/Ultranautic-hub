// The Three.js engine. Same drawing calls as GL in gl.js (begin, mat, draw, outline, ball, sky,
// water, particles...), so the game code barely changes, but now the sun casts real shadows
// and glowing things really glow (bloom). Our own shaders keep the Funz look.
const GL3_STRIP = s => s.replace(PREC, '').replace('#extension GL_OES_standard_derivatives : enable\n', '');
const GL3_WORLD_VS = `#include <common>
#include <shadowmap_pars_vertex>
uniform float uOutline;varying vec3 vN;varying vec4 vC;varying vec3 vR;varying vec3 vW;varying vec3 vO;varying vec3 vON;
void main(){vO=position;vON=normal;vec4 worldPosition=modelMatrix*vec4(position+normal*uOutline,1.0);vW=worldPosition.xyz;vR=vW-cameraPosition;vN=mat3(modelMatrix)*normal;vC=color;
  vec3 transformedNormal=normalMatrix*normal;gl_Position=projectionMatrix*viewMatrix*worldPosition;
  #include <shadowmap_vertex>
}`;
const GL3_HEAD = `#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform float uMask;
`;
function gl3WorldFS() {
  let s = GL3_STRIP(WORLD_FS(true)).replace('#define FLAT 1\n', '');
  s = '#define FLAT 1\n' + GL3_HEAD + s;
  const rep = (a, b) => { if (!s.includes(a)) throw new Error('gl3 world shader: ' + a.slice(0, 40)); s = s.replace(a, b); };
  rep('if(uOutline>0.0){gl_FragColor=vec4(mix(uOutCol,uFog,f),1.0);return;}', 'if(uOutline>0.0){gl_FragColor=vec4(mix(uOutCol,uFog,f),uMask>0.5?0.0:uAlpha);return;}');
  rep('vec3 light=mix(uGround,uSky,n.y*0.5+0.5)+uSunC*d;', 'float shd=getShadowMask();vec3 light=mix(uGround,uSky,n.y*0.5+0.5)*(0.8+0.2*shd)+uSunC*d*shd;');
  rep('*uSpec*length(uSunC);', '*uSpec*length(uSunC)*shd;');
  rep('gl_FragColor=vec4(mix(c,uFog,f),(vC.a<0.5?vC.a*2.0:1.0)*uAlpha);}', 'gl_FragColor=vec4(mix(c,uFog,f),uMask>0.5?clamp(glow,0.0,1.0)*(1.0-f):(vC.a<0.5?vC.a*2.0:1.0)*uAlpha);}');
  // real textures (see textures.js): picked by what kind of thing is drawn and by its colour
  rep('void main(){', GL3_TEXFN + 'void main(){');
  rep('#endif\n  float d=max(dot(n,uSun),0.0);', '#endif\n  vec3 tm=vec3(1.0);if(uTex>0.5&&uTexOn>0.5&&uOutline<=0.0&&abs(vC.a-0.995)>0.002){gRock=abs(vC.a-0.991)<0.0012?1.0:0.0;tm=texDet(vC.rgb*uTint,n,length(vR));}\n  float d=max(dot(n,uSun),0.0);');
  rep('if(uTex>0.5)c=detail(c,n,length(vR));', 'if(uTex>0.5){if(uTexOn>0.5)c*=tm;else c=detail(c,n,length(vR));}');
  // the detailed world round the player (js/detail-world.js): the plain decorations inside its circle step aside, with the same dither the detailed ones fade in with
  rep('void main(){\n', 'uniform vec4 uZH;\nvoid main(){\n  if(uZH.z>0.0){float zd=length(vW.xz-uZH.xy);float zn=fract(sin(dot(floor(vW.xz*14.0),vec2(12.9898,78.233)))*43758.5453);if(zd<uZH.z*(uZH.w+(1.0-uZH.w)*zn))discard;}\n');
  return s;
}
const GL3_TEXFN = `precision highp sampler2DArray;
uniform sampler2DArray uTexA;uniform float uTexOn;varying vec3 vO;varying vec3 vON;uniform float uObj;uniform mat3 uObjR;
// each sample also carries the slope of the surface bumps (blue/alpha); B gathers them as a world-space nudge for the normal
vec3 B;
// a side that adds under 2% is skipped (flat ground and plain walls read one picture instead of three; same look)
vec4 tpl(float L,vec3 p,vec3 w,float sc){vec4 r=vec4(0.0);float ws=0.0;vec3 q=p*sc,gx=dFdx(q),gy=dFdy(q); // slopes taken outside the ifs, so the pictures' mip levels stay right
  if(w.x>0.02){vec4 a=textureGrad(uTexA,vec3(q.zy,L),gx.zy,gy.zy);B+=vec3(0.0,a.a-0.5,a.b-0.5)*w.x;r+=a*w.x;ws+=w.x;}
  if(w.y>0.02){vec4 b=textureGrad(uTexA,vec3(q.xz,L),gx.xz,gy.xz);B+=vec3(b.b-0.5,0.0,b.a-0.5)*w.y;r+=b*w.y;ws+=w.y;}
  if(w.z>0.02){vec4 c=textureGrad(uTexA,vec3(q.xy,L),gx.xy,gy.xy);B+=vec3(c.b-0.5,c.a-0.5,0.0)*w.z;r+=c*w.z;ws+=w.z;}
  return r/max(ws,0.001);}
vec4 tTop(float L,vec3 p,float sc){vec4 b=texture(uTexA,vec3(p.xz*sc,L));B+=vec3(b.b-0.5,0.0,b.a-0.5);return b;}
// ground layers: a layer that doesn't show here isn't read at all (slopes taken before the ifs, so mip levels stay right)
vec4 tTopW(float L,vec3 p,float sc,float k,vec2 gx,vec2 gy){if(k<0.01)return vec4(0.0);vec4 b=textureGrad(uTexA,vec3(p.xz*sc,L),gx*sc,gy*sc);B+=vec3(b.b-0.5,0.0,b.a-0.5);return b;}
vec4 tBark(vec3 p,vec3 w,float sc){vec2 q=vec2(p.x*0.8+p.z*0.6,p.y*0.3);vec4 a=texture(uTexA,vec3(q*sc,4.0));B+=vec3((a.b-0.5)*0.8,(a.a-0.5)*0.3,(a.b-0.5)*0.6)*(1.0-w.y);return a*(1.0-w.y)+texture(uTexA,vec3(p.xz*sc,4.0))*w.y;}
vec3 perturbN(vec3 sp,vec3 sn,vec2 dh){vec3 sx=dFdx(sp),sy=dFdy(sp);vec3 r1=cross(sy,sn),r2=cross(sn,sx);float det=dot(sx,r1);vec3 g=sign(det)*(dh.x*r1+dh.y*r2);return normalize(abs(det)*sn-g);}
float gRock=0.0;
vec3 texDet(vec3 c,inout vec3 n,float dist){
  vec3 W=uObj>0.5?vO:vW;vec3 nn=uObj>0.5?normalize(vON):n;vec3 w=pow(abs(nn),vec3(4.0));w/=(w.x+w.y+w.z);
  float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),sat=(mx-mn)/(mx+0.001);
  vec4 t=vec4(0.5,0.5,0.5,0.5);float bk=1.0;B=vec3(0.0);
  if(uTex>9.5){float L=uTex-10.0;t=tpl(L,W,w,L<0.5?0.42:L<1.5?0.28:L<2.5?0.3:L<3.5?0.2:L<4.5?0.6:L<5.5?0.5:L<6.5?0.45:L<7.5?0.42:L<8.5?0.3:L<9.5?0.5:L<10.5?0.4:L<11.5?0.35:L<12.5?0.32:0.45);
  }else if(uTex<1.5){
    float wSnow=smoothstep(0.8,0.9,mn);
    float wSand=smoothstep(0.1,0.22,c.r-c.b)*smoothstep(0.6,0.75,c.r)*(1.0-wSnow);
    float wGrass=smoothstep(0.04,0.14,c.g-max(c.r,c.b))*(1.0-wSand);
    float wRock=clamp(1.0-wSnow-wSand-wGrass,0.0,1.0);
    float slope=1.0-n.y;wRock=max(wRock,smoothstep(0.35,0.6,slope)*(1.0-wSnow));float ws=wSnow+wSand+wGrass*(1.0-smoothstep(0.35,0.6,slope))+wRock;
    vec2 gx=dFdx(W.xz),gy=dFdy(W.xz);float wG=wGrass*(1.0-smoothstep(0.35,0.6,slope));
    t=(tTopW(0.0,W,0.42,wG,gx,gy)*wG+tTopW(1.0,W,0.28,wSand,gx,gy)*wSand+tTopW(2.0,W,0.22,wSnow,gx,gy)*wSnow+tpl(3.0,W,w,0.16)*wRock)/max(ws,0.001);
    float dirt=smoothstep(0.62,0.78,n2(W.xz*0.06+11.0))*wGrass*0.55;if(dirt>0.01)t=mix(t,tTopW(11.0,W,0.35,dirt,gx,gy),dirt);
  }else if(uTex<2.5){
    bool brown=c.r>=c.g&&c.g>=c.b&&mx<0.62&&sat>0.2;
    if(mn>0.78)t=tpl(2.0,W,w,0.35);
    else if(brown)t=tBark(W,w,0.9);
    else if(sat>0.28)t=tpl(5.0,W,w,0.5);
    else t=tpl(3.0,W,w,0.28);
  }else if(uTex<4.5&&gRock>0.5){t=tpl(3.0,W,w,0.16);
  }else if(uTex<4.5){
    bool brown=c.r>=c.g&&c.g>=c.b&&sat>0.22&&mx<0.86;bool roofy=sat>0.3&&n.y>0.25&&!(c.r>=c.g&&c.g>=c.b&&mx<0.86);
    if(mx<0.3)t=tpl(8.0,W,w,0.3);
    else if(mn>0.8)t=tpl(10.0,W,w,0.4);
    else if(roofy||(c.r>c.g*1.4&&c.r>c.b*1.4&&sat>0.45))t=tpl(9.0,W,w,0.5);
    else if(brown)t=tpl(6.0,W,w,0.45);
    else if(sat<0.22)t=tpl(7.0,W,w,0.42);
    else t=tpl(10.0,W,w,0.4);
  }else{t=tpl(8.0,W,w,0.2);bk=0.9;}
  float fade=1.0-smoothstep(80.0,300.0,dist);
  vec3 Bw=uObj>0.5?uObjR*B:B;vec3 nb=Bw-n*dot(Bw,n);n=normalize(n-nb*bk*1.3*fade);
  float m=mix(1.0,t.r*2.0,fade*0.62+0.12)*(1.0+(n2(W.xz*0.03)-0.5)*0.16);
  return vec3(m);}
`;
const GL3_BALL_VS = `uniform float uOutline;varying vec3 vL;varying vec3 vN;varying vec3 vR;
void main(){vL=position;vec4 w=modelMatrix*vec4(position*(1.0+uOutline),1.0);vR=w.xyz-cameraPosition;vN=mat3(modelMatrix)*position;gl_Position=projectionMatrix*viewMatrix*w;}`;
function gl3BallFS() {
  let s = 'uniform float uMask;\n' + GL3_STRIP(BALL_FS);
  const rep = (a, b) => { if (!s.includes(a)) throw new Error('gl3 ball shader: ' + a.slice(0, 40)); s = s.replace(a, b); };
  rep('if(uOutline>0.0){gl_FragColor=vec4(mix(uOutCol,uFog,fog),1.0);return;}', 'if(uOutline>0.0){gl_FragColor=vec4(mix(uOutCol,uFog,fog),uMask>0.5?0.0:1.0);return;}');
  rep('gl_FragColor=vec4(mix(c,uFog,fog),alpha*uAlpha);}', 'gl_FragColor=vec4(mix(c,uFog,fog),uMask>0.5?clamp(glow,0.0,1.0)*(1.0-fog):alpha*uAlpha);}');
  return s;
}
const GL3_SKY_VS = `varying vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,0.999999,1.0);}`;
function gl3SkyFS() {
  let s = GL3_STRIP(SKY_FS);
  const a = 'gl_FragColor=vec4(c,1.0);}';
  if (!s.includes(a)) throw new Error('gl3 sky shader');
  // the detailed world's sky (js/detail-world.js on): a glow round the sun and a brighter horizon on its side, a deeper
  // zenith, the pink band and the earth's shadow opposite the sun at dusk, thin high cirrus drifting by, and at night
  // the Milky Way with its dark dust lanes and many more stars of different colours
  s = s.replace('void main(){', 'uniform float uDetS;\nvoid main(){');
  const det = `if(uDetS>0.5){float up=max(d.y,0.0),day=1.0-uNight;vec3 hd=normalize(vec3(d.x,0.0,d.z)+1e-4),hs=normalize(vec3(uSun.x,0.0,uSun.z)+1e-4);float toS=dot(hd,hs);
    c+=uSunC*(pow(s,4.0)*0.09+pow(s,24.0)*0.12)*day;
    c+=uHor*0.14*pow(1.0-up,6.0)*(0.5+0.5*toS)*day;
    c=mix(c,c*vec3(0.8,0.9,1.07),smoothstep(0.3,1.0,up)*day*0.6);
    float dusk=smoothstep(0.3,0.0,abs(uSun.y)),anti=max(-toS,0.0);
    c=mix(c,vec3(0.86,0.62,0.66),dusk*anti*smoothstep(0.02,0.08,up)*smoothstep(0.24,0.1,up)*0.45);
    c=mix(c,vec3(0.26,0.31,0.46),dusk*anti*smoothstep(0.06,0.0,up)*0.5);
    if(d.y>0.02){vec2 sp=d.xz/(d.y+0.08)*1.1+vec2(uTime*0.004,uTime*0.001);float w=fbm(vec3(sp.x*0.45,sp.y*1.9,1.3));
      float ci=smoothstep(0.56,0.82,w)*smoothstep(0.02,0.3,d.y);vec3 cc=mix(vec3(1.0),uSunC*1.3+vec3(0.25),pow(s,6.0));
      c=mix(c,cc*(day*0.92+0.06),ci*0.32*(1.0-uNight*0.85));}
    if(uNight>0.02&&d.y>0.0){vec3 gp=normalize(vec3(0.3,0.55,0.78));float g0=dot(d,gp),band=exp(-g0*g0/0.03);
      float dust=fbm(d*8.0+vec3(2.0));
      c+=vec3(0.5,0.56,0.72)*band*(0.07+0.07*dust)*(1.0-smoothstep(0.5,0.68,dust)*0.85)*uNight*smoothstep(0.0,0.2,d.y);
      vec3 q2=d*230.0;vec3 cl2=floor(q2);float h2=h3(cl2+3.0);float st2=step(0.988-band*0.012,h2)*smoothstep(0.5,0.0,length(fract(q2)-0.5));
      c+=st2*uNight*mix(vec3(1.0,0.84,0.68),vec3(0.74,0.84,1.0),h3(cl2+9.0))*(0.35+0.3*sin(uTime*3.0+h2*90.0))*smoothstep(0.0,0.2,d.y);}}\n  `;
  return s.replace(a, det + 'gl_FragColor=vec4(c,clamp(pow(s,300.0),0.0,1.0)*0.85*step(0.0,d.y));}');
}
const GL3_WATER_VS = `uniform float uTime;uniform vec3 uOff;varying vec3 vR;varying vec4 vC;varying vec3 vW;
void main(){vec3 w=position+uOff;w.y+=sin(w.x*0.31+uTime*1.3)*0.11+sin(w.z*0.27+uTime*1.05)*0.1+sin((w.x+w.z)*0.13+uTime*0.7)*0.12;vW=w;vR=w-cameraPosition;vC=color;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.0);}`;
const GL3_PART_VS = `attribute vec3 aP;attribute vec3 aO;attribute vec4 aC;attribute float aS;
uniform vec3 uRight;uniform vec3 uUp;uniform float uFogD;
varying vec2 vUV;varying vec4 vC;varying float vS;varying float vF;
void main(){vec3 w=aP+(uRight*aO.x+uUp*aO.y)*aO.z;vUV=aO.xy;vC=aC;vS=aS;vF=clamp(1.0-exp(-pow(length(w-cameraPosition)*uFogD,2.0)),0.0,1.0);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.0);}`;

class GL3 {
  constructor(canvas, opt = {}) {
    if (!window.THREE) throw new Error('no three');
    const T = THREE;
    this.q = opt.quality || 'high';
    // phones ('mid') skip the glow pass, so the screen's own smoothing does the edges there (nearly free on phone GPUs)
    const R = new T.WebGLRenderer({ canvas, antialias: this.q !== 'high', powerPreference: 'high-performance', stencil: false });
    if (!R.capabilities.isWebGL2) { R.dispose(); throw new Error('webgl2'); }
    R.autoClear = false; R.setPixelRatio(1); R.outputEncoding = T.LinearEncoding; R.toneMapping = T.NoToneMapping;
    R.shadowMap.enabled = this.q !== 'low'; R.shadowMap.type = this.q === 'high' ? T.PCFSoftShadowMap : T.PCFShadowMap; R.shadowMap.autoUpdate = false; // drawn every second frame, see end()
    // things drawn into the sun's shadow only (simpler copies of very detailed ones, see DetailProps.shadowCopy): hidden, except while the shadow is drawn
    this.shadowOnly = new Set();
    { const sm = R.shadowMap, draw = sm.render.bind(sm); sm.render = (...a) => { for (const o of this.shadowOnly) o.visible = true; try { draw(...a); } finally { for (const o of this.shadowOnly) o.visible = false; } }; }
    this.R = R; this.gl = R.getContext(); this.canvas = canvas; this.isThree = true; this.deriv = true;
    // if the phone's graphics give out (the screen goes black), start the game again instead of leaving a blank screen
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (this.lostT) return; this.lostT = setTimeout(() => location.reload(), 2500); if (window.gl3Lost) gl3Lost(); });
    canvas.addEventListener('webglcontextrestored', () => { clearTimeout(this.lostT); location.reload(); });
    this.scenes = [new T.Scene(), new T.Scene()];
    for (const sc of this.scenes) { sc.matrixAutoUpdate = false; }
    this.cam = new T.Camera(); this.cam.matrixAutoUpdate = false;
    // the sun: our shader does the lighting, the light is only here for its shadow
    const sun = this.sun = new T.DirectionalLight(0xffffff, 0);
    sun.castShadow = R.shadowMap.enabled;
    const sz = this.q === 'high' ? 2048 : 1024; sun.shadow.mapSize.set(sz, sz);
    this.shR = this.q === 'high' ? 70 : 48;
    const sc = sun.shadow.camera; sc.left = -this.shR; sc.right = this.shR; sc.top = this.shR; sc.bottom = -this.shR; sc.near = 1; sc.far = 600;
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 2;
    this.scenes[0].add(sun, sun.target);
    // shared values for every material (set once per frame)
    const v3 = () => ({ value: new T.Vector3() });
    this.U = { uSun: v3(), uSunC: v3(), uSky: v3(), uGround: v3(), uFog: v3(), uHor: v3(), uRight: v3(), uUp: v3(), uTime: { value: 0 },
      uL: { value: Array.from({ length: 8 }, () => new T.Vector4()) }, uLC: { value: Array.from({ length: 8 }, () => new T.Vector3()) },
      uTexA: { value: null }, uTexOn: { value: 0 } };
    this.makeTextures(R);
    this.lightsU = T.UniformsUtils.clone(T.UniformsLib.lights);
    this.src = { wvs: GL3_WORLD_VS, wfs: gl3WorldFS(), bvs: GL3_BALL_VS, bfs: gl3BallFS() };
    // the sphere for balls, a big triangle for the sky
    this.sphereGeo = new T.SphereGeometry(1, 32, 20);
    const tg = new T.BufferGeometry(); tg.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.skyMat = new T.ShaderMaterial({ vertexShader: GL3_SKY_VS, fragmentShader: gl3SkyFS(), depthTest: true, depthWrite: false,
      uniforms: { uSun: v3(), uSunC: v3(), uZen: v3(), uHor: v3(), uRight: this.U.uRight, uUp: this.U.uUp, uFwd: v3(), uTan: { value: new T.Vector2() }, uNight: { value: 0 }, uTime: this.U.uTime, uBeta: { value: 0 }, uDetS: { value: 0 }, uPl: { value: [0, 1, 2, 3, 4].map(() => new T.Vector4()) }, uPlL: { value: [0, 1, 2, 3, 4].map(() => new T.Vector4()) } } });
    this.skyMesh = new T.Mesh(tg, this.skyMat); this.skyMesh.frustumCulled = false; this.skyMesh.renderOrder = 1e9; // drawn after the solid things, only where nothing covers it (the sky's picture is costly per pixel) this.skyMesh.matrixAutoUpdate = false;
    this.scenes[0].add(this.skyMesh);
    this.waterMat = new T.ShaderMaterial({ vertexShader: GL3_WATER_VS, fragmentShader: GL3_STRIP(WATER_FS(true)), vertexColors: true, transparent: true,
      blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
      uniforms: { uTime: this.U.uTime, uSun: this.U.uSun, uSunC: this.U.uSunC, uSky: this.U.uSky, uFog: this.U.uFog, uFogD: { value: 0 }, uHor: this.U.uHor, uOff: v3() } });
    this.waterMesh = null;
    // particle buffers (one per particles() call in a frame)
    this.MAXP = 6000; this.pIdx = new Uint16Array(this.MAXP * 6);
    for (let k = 0; k < this.MAXP; k++) this.pIdx.set([k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3], k * 6);
    this.pSlots = [];
    // pools of meshes and materials, reused every frame (so drawing stays "draw this now")
    this.meshPool = [[], []]; this.used = [0, 0];
    this.wMats = []; this.wUsed = 0; this.bMats = []; this.bUsed = 0;
    this.S = null; this.layer = 0; this.order = 0; this.blendOn = false; this.depthOn = true; this.fogOver = null;
    this.st = { toon: 0, rim: 0, spec: 0.18, tex: 0, flat: 1 };
    this.tris = 0; this.calls = 0; this.lastTris = 0; this.frames = 0;
    this.pv = new T.Matrix4(); this.tmpM = new T.Matrix4();
    // glow: bright parts bloom (only on stronger devices)
    this.composer = null; this.w = canvas.width; this.h = canvas.height;
    if (this.q === 'high' && T.EffectComposer && T.UnrealBloomPass) {
      try {
        const rt = new T.WebGLRenderTarget(canvas.width, canvas.height, { type: T.HalfFloatType, samples: 4 });
        const C = this.composer = new T.EffectComposer(R, rt);
        this.pass0 = new T.RenderPass(this.scenes[0], this.cam); this.pass0.clearAlpha = 0;
        this.pass1 = new T.RenderPass(this.scenes[1], this.cam); this.pass1.clear = false; this.pass1.clearDepth = true;
        this.bloom = new T.UnrealBloomPass(new T.Vector2(canvas.width, canvas.height), 0.55, 0.35, 0);
        // our glow mask lives in the alpha channel, so bloom what is marked as glowing (not just what is bright)
        this.bloom.materialHighPassFilter.fragmentShader = 'uniform sampler2D tDiffuse;varying vec2 vUv;void main(){vec4 t=texture2D(tDiffuse,vUv);gl_FragColor=vec4(t.rgb*t.a,1.0);}';
        this.bloom.materialHighPassFilter.needsUpdate = true;
        C.addPass(this.pass0); C.addPass(this.pass1); C.addPass(this.bloom);
      } catch (e) { console.warn('no bloom', e); this.composer = null; }
    }
  }
  // paint the surface textures a layer at a time while the game runs, then switch them on
  makeTextures(R) {
    if (!window.makeTextureLayers) return;
    const T = THREE, S = this.q === 'high' ? 512 : 256, n = TEX_LAYERS.length, data = new Uint8Array(S * S * 4 * n);
    for (let i = 0; i < data.length; i += 4) { data[i] = 128; data[i + 1] = 128; data[i + 3] = 255; }
    const tex = new T.DataArrayTexture(data, S, S, n);
    tex.format = T.RGBAFormat; tex.type = T.UnsignedByteType; tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.magFilter = T.LinearFilter; tex.minFilter = T.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy());
    tex.needsUpdate = true; this.U.uTexA.value = tex;
    let L = 0;
    const step = () => {
      try { data.set(makeTextureLayers(S, L), L * S * S * 4); } catch (e) { console.warn('texture', e); return; }
      if (++L < n) setTimeout(step, 30); else { tex.needsUpdate = true; this.U.uTexOn.value = 1; this.texReady = true; }
    };
    setTimeout(step, 400);
  }
  // if the device struggles: first drop the glow, then the shadows
  lower() { if (this.composer) { this.composer = null; return true; } if (this.R.shadowMap.enabled) { this.R.shadowMap.enabled = false; this.sun.castShadow = false; this.wMats.forEach(m => { m.needsUpdate = true; }); return true; } return false; }
  setSize(w, h) { this.w = w; this.h = h; this.R.setSize(w, h, false); if (this.composer) { this.composer.setPixelRatio(1); this.composer.setSize(w, h); } }
  // ---- per frame ----
  begin(S) {
    this.S = S; this.order = 0; this.layer = 0; this.blendOn = false; this.depthOn = true; this.fogOver = null;
    this.used[0] = this.used[1] = 0; this.wUsed = 0; (this.wShare || (this.wShare = new Map())).clear(); this.bUsed = 0; this.pUsed = 0; this.skyOn = false;
    this.st = { toon: 0, rim: 0, spec: 0.18, tex: 0, flat: 1, obj: 0 };
    this.lastTris = this.tris; this.tris = 0; this.calls = 0;
    const U = this.U;
    U.uSun.value.fromArray(S.sun); U.uSunC.value.fromArray(S.sunC); U.uSky.value.fromArray(S.sky); U.uGround.value.fromArray(S.ground);
    U.uFog.value.fromArray(S.fog); U.uHor.value.fromArray(S.horizon); U.uRight.value.fromArray(S.right); U.uUp.value.fromArray(S.up); U.uTime.value = S.time % 10000;
    for (let i = 0; i < 8; i++) { U.uL.value[i].fromArray(S.lp, i * 4); U.uLC.value[i].fromArray(S.lc, i * 3); }
    // the camera
    const cam = this.cam; cam.projectionMatrix.fromArray(S.proj); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.matrixWorldInverse.fromArray(S.view); cam.matrix.copy(cam.matrixWorldInverse).invert(); cam.matrixWorld.copy(cam.matrix);
    // the sun's shadow follows the player, snapped to its texels so edges don't shimmer
    const sun = this.sun, tg = S.focus || S.eye, d = S.sun;
    const texel = (this.shR * 2) / sun.shadow.mapSize.x;
    const fx = Math.round(tg[0] / texel) * texel, fy = Math.round(tg[1] / texel) * texel, fz = Math.round(tg[2] / texel) * texel;
    sun.position.set(fx + d[0] * 250, fy + d[1] * 250, fz + d[2] * 250); sun.target.position.set(fx, fy, fz);
    sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
    { const L = this.shAt || (this.shAt = [1e9, 0, 0]); if (Math.abs(fx - L[0]) + Math.abs(fy - L[1]) + Math.abs(fz - L[2]) > 6) this.shadowNow = true; if (this.shadowNow || !(this.frames & 1)) { L[0] = fx; L[1] = fy; L[2] = fz; } } // a jump: draw it now
    { const cs = this.R.shadowMap.enabled && (S.shadows !== false) && (S.sunC[0] + S.sunC[1] + S.sunC[2]) > 0.15; if (cs !== sun.castShadow) this.shadowNow = true; sun.castShadow = cs; }
  }
  clear(col) { this.clearCol = col; }
  clearDepth() { this.layer = 1; }
  blend(on) { this.blendOn = !!on; }
  depthWrite(on) { this.depthOn = !!on; }
  end() {
    for (let L = 0; L < 2; L++) { const pool = this.meshPool[L]; for (let i = this.used[L]; i < pool.length; i++) pool[i].visible = false; }
    for (let i = this.pUsed; i < this.pSlots.length; i++) this.pSlots[i].mesh.visible = false;
    for (const k in this.pKeyed || {}) if (this.pKeyed[k].frame !== this.frames) this.pKeyed[k].mesh.visible = false;
    this.skyMesh.visible = !!this.skyOn;
    const c = this.clearCol || [0, 0, 0], R = this.R;
    R.setClearColor(new THREE.Color(c[0], c[1], c[2]), 0);
    if (this.target) { // a picture for a menu (see Game.shipSnap)
      R.setRenderTarget(this.target); R.setClearColor(new THREE.Color(c[0], c[1], c[2]), 1); R.clear(); R.render(this.scenes[0], this.cam); R.setRenderTarget(null); return;
    }
    // without the glow pass, our glow mask stays in the screen's alpha and the page behind would show through
    // (a blue tint over everything): a black backing keeps the picture exactly as drawn
    const back = this.composer ? '' : '#000'; if (this.back !== back) { this.back = back; R.domElement.style.backgroundColor = back; }
    // the sun's shadow picture is drawn every second frame (about a third of all the drawing work); the shadow is read
    // with the matrices it was drawn with, so it never slides, it just follows moving things one frame later
    R.shadowMap.needsUpdate = !(this.frames & 1) || this.shadowNow; this.shadowNow = false;
    if (this.composer) {
      this.pass1.enabled = this.used[1] > 0;
      this.composer.render();
    } else {
      R.setRenderTarget(null); R.setClearColor(new THREE.Color(c[0], c[1], c[2]), 1); R.clear();
      R.render(this.scenes[0], this.cam);
      if (this.used[1] > 0) { R.clearDepth(); R.render(this.scenes[1], this.cam); }
    }
    // safety net: if this device can't run our shaders, switch to the old engine for good
    // (a lost context makes every program look broken, so never judge then; and a shader of the detailed world that
    // won't run only turns the detailed world off, not the whole engine)
    if ((++this.frames === 4 || this.frames === 60 || this.frames === 600) && !this.gl.isContextLost()) {
      const bad = (R.info.programs || []).filter(p => p.diagnostics && p.diagnostics.runnable === false);
      if (bad.length && bad.every(p => String(p.cacheKey || '').includes('nautic-detail'))) { if (window.Detail) Detail.broken(); }
      else if (bad.length && this.frames < 600) { try { localStorage.setItem('funz.engine', GL3_OLD_KEY); } catch (e) {} location.reload(); }
    }
  }
  // ---- meshes ----
  mesh(data, idx) {
    const T = THREE, g = new T.BufferGeometry(), ib = new T.InterleavedBuffer(data, 10);
    g.setAttribute('position', new T.InterleavedBufferAttribute(ib, 3, 0));
    g.setAttribute('normal', new T.InterleavedBufferAttribute(ib, 3, 3));
    g.setAttribute('color', new T.InterleavedBufferAttribute(ib, 4, 6));
    g.setIndex(new T.BufferAttribute(idx, 1));
    return { geo: g, n: idx.length, vb: true };
  }
  free(m) { if (!m || !m.geo) return; m.geo.dispose(); m.geo = null; m.vb = null; }
  // ---- look of the next things drawn ----
  mat(toon, rim, spec) { this.st.toon = toon; this.st.rim = rim; this.st.spec = spec; }
  flat(on) { this.st.flat = on ? 1 : 0; }
  tex(t) { this.st.tex = t; }
  objTex(on) { this.st.obj = on ? 1 : 0; } // textures stick to the model (for things that move, like ships)
  fog(d) { this.fogOver = d === undefined ? null : d; }
  _mesh(geo, mat) {
    const L = this.layer, pool = this.meshPool[L];
    let o = pool[this.used[L]];
    if (!o) { o = new THREE.Mesh(geo, mat); o.matrixAutoUpdate = false; pool.push(o); this.scenes[L].add(o); }
    this.used[L]++;
    o.geometry = geo; o.material = mat; o.visible = true; o.renderOrder = this.order++;
    return o;
  }
  _setM(o, model) {
    if (model) o.matrix.fromArray(model); else o.matrix.identity();
    o.matrixWorld.copy(o.matrix);
  }
  _blending(mat, transparent) {
    const T = THREE;
    mat.transparent = transparent; mat.depthWrite = this.depthOn;
    if (transparent) { mat.blending = T.CustomBlending; mat.blendSrc = T.SrcAlphaFactor; mat.blendDst = T.OneMinusSrcAlphaFactor; mat.blendSrcAlpha = T.ZeroFactor; mat.blendDstAlpha = T.OneFactor; }
    else mat.blending = T.NormalBlending;
  }
  _wMat() {
    let m = this.wMats[this.wUsed++];
    if (!m) {
      const T = THREE, U = this.U;
      m = new T.ShaderMaterial({ vertexShader: this.src.wvs, fragmentShader: this.src.wfs, lights: true, vertexColors: true, extensions: { derivatives: true },
        uniforms: Object.assign({}, this.lightsU, { uSun: U.uSun, uSunC: U.uSunC, uSky: U.uSky, uGround: U.uGround, uFog: U.uFog, uL: U.uL, uLC: U.uLC,
          uTexA: U.uTexA, uTexOn: U.uTexOn,
          uFogD: { value: 0 }, uAlpha: { value: 1 }, uTint: { value: new T.Vector3(1, 1, 1) }, uGlow: { value: 0 }, uToon: { value: 0 }, uRim: { value: 0 }, uSpec: { value: 0 },
          uOutline: { value: 0 }, uOutCol: { value: new T.Vector3(0.1, 0.1, 0.16) }, uTex: { value: 0 }, uFlat: { value: 1 }, uMask: { value: 1 }, uObj: { value: 0 }, uObjR: { value: new T.Matrix3() }, uZH: { value: new T.Vector4() } }) });
      this.wMats.push(m);
    }
    const u = m.uniforms, st = this.st;
    u.uToon.value = st.toon; u.uRim.value = st.rim; u.uSpec.value = st.spec; u.uTex.value = st.tex; u.uFlat.value = st.flat; u.uObj.value = st.obj || 0;
    u.uFogD.value = this.fogOver == null ? this.S.fogD : this.fogOver;
    if (st.zh) u.uZH.value.fromArray(st.zh); else u.uZH.value.set(0, 0, 0, 0);
    return m;
  }
  // the next things drawn step aside inside the detailed world's circle [x, z, radius, where the fade starts (0-1)]; null = off
  zoneHide(z) { this.st.zh = z || null; }
  // their shadows step aside too
  _zhDepth(z) {
    if (!this.zhDepth) this.zhDepth = new Map(); // one per circle (the shadows are drawn after the whole frame)
    let dm = this.zhDepth.get(z);
    if (!dm) this.zhDepth.set(z, dm = new THREE.ShaderMaterial({ uniforms: { uZH: { value: new THREE.Vector4() } },
      vertexShader: '#include <common>\nvarying vec2 vXZ;void main(){vec4 w=modelMatrix*vec4(position,1.0);vXZ=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: '#include <common>\n#include <packing>\nuniform vec4 uZH;varying vec2 vXZ;void main(){float zd=length(vXZ-uZH.xy);float zn=fract(sin(dot(floor(vXZ*14.0),vec2(12.9898,78.233)))*43758.5453);if(zd<uZH.z*(uZH.w+(1.0-uZH.w)*zn))discard;gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}' }));
    dm.uniforms.uZH.value.fromArray(z); return dm;
  }
  draw(m, model, alpha = 1, tint, glow = 0) {
    if (!m || !m.n || !m.geo) return;
    // draws that look alike share one material this frame: the phone then skips sending every light and setting again
    // for each of them (three.js re-sends all of a material's settings whenever the material changes)
    const tr = this.blendOn, st = this.st; let mat, u;
    if (st.obj) { mat = this._wMat(); u = mat.uniforms; }
    else {
      const fd = this.fogOver == null ? this.S.fogD : this.fogOver;
      const key = st.toon + '|' + st.rim + '|' + st.spec + '|' + st.tex + '|' + st.flat + '|' + fd + '|' + (st.zh ? st.zh.join(',') : '') + '|' + alpha + '|' + (tint ? tint[0] + ',' + tint[1] + ',' + tint[2] : '') + '|' + glow + '|' + (tr ? 1 : 0) + (this.depthOn ? 1 : 0);
      mat = this.wShare.get(key);
      if (mat) { u = mat.uniforms; this._setMesh(m, model, mat); return; }
      mat = this._wMat(); u = mat.uniforms; this.wShare.set(key, mat);
    }
    u.uAlpha.value = alpha; if (tint) u.uTint.value.fromArray(tint); else u.uTint.value.set(1, 1, 1); u.uGlow.value = glow; u.uOutline.value = 0;
    u.uMask.value = tr ? 0 : 1; mat.side = THREE.FrontSide; this._blending(mat, tr);
    this._setMesh(m, model, mat);
  }
  _setMesh(m, model, mat) {
    const tr = this.blendOn, u = mat.uniforms;
    const o = this._mesh(m.geo, mat); this._setM(o, model);
    if (this.st.obj && model) u.uObjR.value.set(model[0], model[4], model[8], model[1], model[5], model[9], model[2], model[6], model[10]);
    o.castShadow = !tr && this.layer === 0; o.receiveShadow = true;
    if (this.st.zh) o.customDepthMaterial = this._zhDepth(this.st.zh); else if (o.customDepthMaterial) o.customDepthMaterial = undefined;
    this.tris += m.n / 3; this.calls++;
  }
  outline(m, model, w = 0.03, col) {
    if (!m || !m.n || !m.geo) return;
    const mat = this._wMat(), u = mat.uniforms;
    u.uAlpha.value = 1; u.uTint.value.set(1, 1, 1); u.uGlow.value = 0; u.uOutline.value = w;
    if (col) u.uOutCol.value.fromArray(col); else u.uOutCol.value.set(0.1, 0.1, 0.16);
    u.uMask.value = this.blendOn ? 0 : 1; mat.side = THREE.BackSide; this._blending(mat, this.blendOn);
    const o = this._mesh(m.geo, mat); this._setM(o, model); o.castShadow = false; o.receiveShadow = false;
    this.calls++;
  }
  ball(model, skin, A, B, alpha = 1, outline = 0) {
    let m = this.bMats[this.bUsed++];
    if (!m) {
      const T = THREE, U = this.U;
      m = new T.ShaderMaterial({ vertexShader: this.src.bvs, fragmentShader: this.src.bfs,
        uniforms: { uSun: U.uSun, uSunC: U.uSunC, uSky: U.uSky, uGround: U.uGround, uFog: U.uFog, uTime: U.uTime, uFogD: { value: 0 },
          uA: { value: new T.Vector3() }, uB: { value: new T.Vector3() }, uSkin: { value: 0 }, uOutline: { value: 0 }, uOutCol: { value: new T.Vector3(0.1, 0.1, 0.16) },
          uAlpha: { value: 1 }, uR3: { value: new T.Matrix3() }, uMask: { value: 1 } } });
      this.bMats.push(m);
    }
    const u = m.uniforms, tr = this.blendOn || alpha < 1 || skin === 29;
    u.uFogD.value = this.fogOver == null ? this.S.fogD : this.fogOver;
    u.uOutline.value = outline; u.uSkin.value = skin; u.uA.value.fromArray(A); u.uB.value.fromArray(B); u.uAlpha.value = alpha;
    u.uR3.value.set(model[0], model[4], model[8], model[1], model[5], model[9], model[2], model[6], model[10]);
    u.uMask.value = tr ? 0 : 1; m.side = outline ? THREE.BackSide : THREE.FrontSide; this._blending(m, tr);
    const o = this._mesh(this.sphereGeo, m); this._setM(o, model);
    o.castShadow = !outline && !tr && this.layer === 0; o.receiveShadow = false;
    this.calls++;
  }
  sky() {
    const S = this.S, u = this.skyMat.uniforms;
    u.uFwd.value.fromArray(S.fwd); u.uTan.value.set(S.tanX, S.tanY); u.uZen.value.fromArray(S.zenith); u.uHor.value.fromArray(S.horizon);
    u.uSun.value.fromArray(S.sunDisc || S.sun); u.uSunC.value.fromArray(S.sunCol || S.sunC); u.uNight.value = S.night;
    u.uDetS.value = window.Detail && Detail.active ? 1 : 0;
    u.uBeta.value = S.pls ? 1 : 0; if (S.pls) for (let i = 0; i < 5; i++) { u.uPl.value[i].fromArray(S.pls.p, i * 4); u.uPlL.value[i].fromArray(S.pls.l, i * 4); }
    this.skyOn = true;
  }
  water(m, off) {
    if (!m || !m.n || !m.geo) return;
    this.waterMat.uniforms.uOff.value.fromArray(off); this.waterMat.uniforms.uFogD.value = this.S.fogD;
    this.waterMat.depthWrite = this.depthOn;
    const o = this._mesh(m.geo, this.waterMat); o.matrix.identity(); o.matrixWorld.identity(); o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false;
  }
  // key: a buffer of its own that keeps its puffs between frames, uploaded again only when fresh (the clouds)
  particles(data, count, fogD, key, fresh = true) {
    if (!count) return;
    const T = THREE; count = Math.min(count, this.MAXP);
    this.pKeyed = this.pKeyed || {};
    let s = key ? this.pKeyed[key] : this.pSlots[this.pUsed++];
    if (key && s && s.n !== count) fresh = true;
    if (!s) {
      fresh = true;
      const g = new T.BufferGeometry(), ib = new T.InterleavedBuffer(new Float32Array(this.MAXP * 4 * 11), 11);
      ib.setUsage(T.DynamicDrawUsage);
      g.setAttribute('aP', new T.InterleavedBufferAttribute(ib, 3, 0)); g.setAttribute('aO', new T.InterleavedBufferAttribute(ib, 3, 3));
      g.setAttribute('aC', new T.InterleavedBufferAttribute(ib, 4, 6)); g.setAttribute('aS', new T.InterleavedBufferAttribute(ib, 1, 10));
      g.setIndex(new T.BufferAttribute(this.pIdx, 1));
      const mat = new T.ShaderMaterial({ vertexShader: GL3_PART_VS, fragmentShader: GL3_STRIP(PART_FS), transparent: true, depthWrite: false,
        blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
        uniforms: { uRight: this.U.uRight, uUp: this.U.uUp, uFogD: { value: 0 }, uFog: this.U.uFog } });
      const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
      this.scenes[0].add(mesh);
      s = { g, ib, mat, mesh }; if (key) this.pKeyed[key] = s; else this.pSlots.push(s);
    }
    if (key) s.frame = this.frames;
    if (fresh) { s.ib.array.set(data.subarray(0, count * 44)); s.ib.updateRange.offset = 0; s.ib.updateRange.count = count * 44; s.ib.needsUpdate = true; s.n = count; }
    s.g.setDrawRange(0, count * 6);
    s.mat.uniforms.uFogD.value = fogD === undefined ? this.S.fogD : fogD;
    s.mesh.visible = true; s.mesh.renderOrder = this.order++;
  }
}
// pick the engine: Three.js when it works, the old one otherwise (or with ?engine=old)
// the old engine is kept only until the next update, then the new one gets another try (and a choice made before
// this fix, kept for good under the same name, is forgotten)
const GL3_OLD_KEY = 'old@' + (((document.currentScript && document.currentScript.src) || '').match(/[?&]v=([\w.]+)/) || [0, window.FUNZ_VERSION])[1];
function makeGfx(canvas, quality) {
  let old = /[?&]engine=old/.test(location.search); try { const k = localStorage.getItem('funz.engine'); if (k && k !== GL3_OLD_KEY) localStorage.removeItem('funz.engine'); old = old || k === GL3_OLD_KEY; } catch (e) {}
  if (window.THREE && !old) {
    try { return new GL3(canvas, { quality }); } catch (e) { console.warn('Three.js engine failed, using the old one', e); }
    // the failed try may have kept a WebGL 2 context on this canvas, which blocks a WebGL 1 one: use a fresh canvas
    try { return new GL(canvas); } catch (e) {
      const c = canvas.cloneNode(false); if (canvas.parentNode) canvas.replaceWith(c); return new GL(c);
    }
  }
  return new GL(canvas);
}
