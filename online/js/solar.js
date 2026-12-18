// The seamless solar system (beta, the Outernautica account only; window.NAUTIC_SOLAR).
// Every planet keeps one side to the sun, and its regions sit side by side on that night side, so it is always night
// and the other planets and Vaelor, the huge ringed gas giant, hang in the sky. Nothing fades or loads in front of you:
// climb high enough and you are in space with the planet curving away below you; dive into a planet and you come
// out in the sky over whichever region is under you; roll, fly or drive off the edge of a region and you carry on
// into the next one. Only the region you are in is ever loaded.
// Planets, the sun and Vaelor are painted by their own shaders here (only the three.js engine; the old one keeps
// the old look).
const SOL = (() => {
  const on = !!window.NAUTIC_SOLAR;
  const HAND = 4200;              // how high above a region the sky turns into space
  const SPAN = Math.PI / 3;       // how much of a planet one region covers (60 degrees)
  const GG = { name: 'Vaelor', d: 275000, a: 0.08, y: 1000, r: 30000, ring: [1.32, 2.45], tilt: [0.42, 0.3] };
  const nz = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const T3 = m => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]; // transpose (= inverse for rotations)

  // ---------- where things are ----------
  const orbitO = () => REALMS.orbit.o;
  const sunAt = () => orbitO();
  const giantAt = () => { const o = orbitO(); return [o[0] + Math.cos(GG.a) * GG.d, o[1] + GG.y, o[2] + Math.sin(GG.a) * GG.d]; };
  const giantRot = M4.mul3(M4.rotZ(GG.tilt[0]), M4.rotX(GG.tilt[1])); // Vaelor and its rings lean over a little
  const planetAt = k => { const P = SPACE_PLANETS[k]; if (P.at) return P.at; const p = spacePlanetAt(k), o = orbitO(); return [o[0] + p[0], o[1] + p[1], o[2] + p[2]]; };
  const planetIdx = name => Math.max(0, SPACE_PLANETS.findIndex(q => q.name === name));
  const regionsOf = name => Object.keys(REGIONS).filter(r => REGIONS[r].planet === name && REGIONS[r].built);
  const planetOf = region => (REGIONS[region || 'berekor'] || {}).planet || 'Nautara';
  // the planet's own directions: A points away from the sun (the middle of the night side), U toward the north, E east
  function frame(k) { const at = planetAt(k), A = nz(sub(at, sunAt())), U = nz([-A[0] * A[1], 1 - A[1] * A[1], -A[2] * A[1]]), E = cross(U, A); return { at, A, U, E, r: SPACE_PLANETS[k].r }; }
  // Nautara's moon rides high over the night side, half lit, so it shows a fat crescent from the lands below
  function moonAt() { const F = frame(0), d = nz([0, 1, 2].map(i => F.A[i] * 0.55 + F.E[i] * -0.35 + F.U[i] * 0.75)); return [0, 1, 2].map(i => F.at[i] + d[i] * F.r * 3.4); }
  // the regions of a planet lie in a grid on its night side (2 x 2 for four regions)
  function grid(name) { const regs = regionsOf(name), n = regs.length, cols = Math.max(1, Math.ceil(Math.sqrt(n))), rows = Math.max(1, Math.ceil(n / cols)); return { regs, n, cols, rows }; }
  function cell(region) {
    const id = region || 'berekor', name = planetOf(id), g = grid(name), i = g.regs.indexOf(id); if (i < 0) return null;
    const col = i % g.cols, row = Math.floor(i / g.cols);
    return { name, k: planetIdx(name), g, i, col, row, lng0: (col - (g.cols - 1) / 2) * SPAN, lat0: ((g.rows - 1) / 2 - row) * SPAN };
  }
  const regAt = (g, col, row) => col < 0 || row < 0 || col >= g.cols || row >= g.rows ? null : g.regs[row * g.cols + col] || null;
  // the region next door across an edge (dx, dz = -1, 0, 1), or null at the edge of the lands
  function neighbour(region, dx, dz) { const C = cell(region); return C ? regAt(C.g, C.col + dx, C.row + dz) : null; }
  // a spot in a region (x, z in metres, y = height above the sea) -> a spot in space, with the region's directions
  function surfToSpace(region, x, y, z) {
    const C = cell(region); if (!C) return null; const F = frame(C.k), W = 2 * LIMIT;
    const lng = C.lng0 + x / W * SPAN, lat = C.lat0 - z / W * SPAN, cl = Math.cos(lat), sl = Math.sin(lat), cn = Math.cos(lng), sn = Math.sin(lng);
    const n = [0, 1, 2].map(i => cl * (cn * F.A[i] + sn * F.E[i]) + sl * F.U[i]);
    const east = [0, 1, 2].map(i => -sn * F.A[i] + cn * F.E[i]);
    const south = [0, 1, 2].map(i => sl * (cn * F.A[i] + sn * F.E[i]) - cl * F.U[i]);
    const R = F.r + y;
    return { k: C.k, F, p: [F.at[0] + n[0] * R, F.at[1] + n[1] * R, F.at[2] + n[2] * R], B: [...east, ...n, ...south], n };
  }
  // a spot in space near planet k -> which region is under it and where, or null over the day side
  function spaceToSurf(k, p) {
    const F = frame(k), d = sub(p, F.at), l = Math.hypot(...d), n = d.map(v => v / l), alt = l - F.r;
    const lat = Math.asin(Math.max(-1, Math.min(1, dot(n, F.U)))), lng = Math.atan2(dot(n, F.E), dot(n, F.A));
    const g = grid(SPACE_PLANETS[k].name), col = Math.round(lng / SPAN + (g.cols - 1) / 2), row = Math.round((g.rows - 1) / 2 - lat / SPAN), id = regAt(g, col, row);
    if (!id) return { alt, lng, lat, region: null };
    const lng0 = (col - (g.cols - 1) / 2) * SPAN, lat0 = ((g.rows - 1) / 2 - row) * SPAN, W = 2 * LIMIT;
    return { alt, lng, lat, region: id, x: (lng - lng0) / SPAN * W, z: -(lat - lat0) / SPAN * W };
  }

  // ---------- shaders ----------
  const NOISE = `
float h3(vec3 p){p=fract(p*0.3183099+vec3(0.71,0.113,0.419));p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1.0,0.0,0.0)),f.x),mix(h3(i+vec3(0.0,1.0,0.0)),h3(i+vec3(1.0,1.0,0.0)),f.x),f.y),
             mix(mix(h3(i+vec3(0.0,0.0,1.0)),h3(i+vec3(1.0,0.0,1.0)),f.x),mix(h3(i+vec3(0.0,1.0,1.0)),h3(i+vec3(1.0,1.0,1.0)),f.x),f.y),f.z);}
uniform float uOct;
float fbm(vec3 p,float o){float v=0.0,a=0.5;for(int k=0;k<9;k++){if(float(k)>=o)break;v+=a*vn(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=0.5;}return v;}
float rdg(vec3 p,float o){float v=0.0,a=0.5;for(int k=0;k<8;k++){if(float(k)>=o)break;float n=1.0-abs(vn(p)*2.0-1.0);v+=a*n*n;p=p*2.07+vec3(5.1,1.3,7.7);a*=0.5;}return v;}
// Vaelor's rings: how thick the ring dust is at radius r (in planet radii)
float RW=0.0; // how much radius one pixel covers (fine bands fade out instead of shimmering)
float aaS(float f,float ph,float r){return sin(r*f+ph)*smoothstep(0.6,0.15,RW*f);}
float ringD(float r){if(r<1.32||r>2.45)return 0.0;float x=(r-1.32)/1.13;
  float d=0.5+0.22*aaS(23.0,0.4,r)+0.14*aaS(61.0,0.0,r)+0.09*aaS(173.0,1.3,r)+0.05*aaS(421.0,0.0,r);
  d*=smoothstep(0.0,0.05,x)*smoothstep(1.0,0.93,x);
  d*=1.0-0.92*smoothstep(0.012,0.0,abs(r-1.95));   // the big dark gap
  d*=1.0-0.6*smoothstep(0.008,0.0,abs(r-2.28));    // a thin gap near the edge
  d=mix(d*0.35,d,smoothstep(1.5,1.62,r));           // the faint inner ring
  return clamp(d,0.0,1.0);}
`;
  const BODY_VS = `varying vec3 vO;void main(){vO=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`;
  // planets (kinds 0-5 = Nautara .. Lorinix), 6 = Vaelor, 7 = the moon, 8 = the sun
  const BODY_FS = NOISE + `
varying vec3 vO;uniform float uKind;uniform vec3 uL;uniform vec3 uE;uniform vec3 uAtm;uniform float uT;uniform vec3 uFog;uniform float uFogK;
void main(){
  vec3 n=normalize(vO);vec3 V=normalize(uE-n);float nl=dot(n,uL),o=uOct;int K=int(uKind+0.5);
  float day=smoothstep(-0.06,0.2,nl),lit=max(nl,0.0);
  vec3 alb=vec3(0.5);float spec=0.0,emit=0.0,cloud=0.0,glow=0.0;vec3 emC=vec3(1.0,0.72,0.38);
  if(K==8){ // the sun: boiling cells of light, darker toward its edge
    float g=fbm(n*9.0+vec3(uT*0.03,0.0,uT*0.02),5.0),g2=fbm(n*40.0-vec3(0.0,uT*0.05,0.0),4.0);
    vec3 c=mix(vec3(1.0,0.42,0.06),vec3(1.0,0.93,0.66),smoothstep(0.3,0.75,g*0.7+g2*0.45));
    c*=mix(0.55,1.0,pow(max(dot(n,V),0.0),0.45));gl_FragColor=vec4(c*1.55,1.0);return;}
  if(K==6){ // Vaelor: bands of gas, turning eddies, one great storm
    float lng=atan(n.z,n.x),y=n.y;
    vec3 wq=vec3(n.x*2.6,y*15.0,n.z*2.6);float w=fbm(wq+vec3(uT*0.004,0.0,0.0),o),w2=fbm(wq*3.1+w*2.0,o-1.0);
    float b=y*8.5+(w-0.5)*1.7+(w2-0.5)*0.5+0.22*sin(lng*3.0+y*22.0);
    vec3 c=mix(vec3(0.93,0.86,0.72),vec3(0.8,0.6,0.4),0.5+0.5*sin(b*3.1));
    c=mix(c,vec3(0.55,0.34,0.21),smoothstep(0.55,1.0,sin(b*1.7+1.3))*0.62);
    c=mix(c,vec3(0.98,0.95,0.88),smoothstep(0.72,1.0,sin(b*5.3+0.4))*0.3);
    c=mix(c,vec3(0.62,0.66,0.72),smoothstep(0.7,0.97,abs(y))*0.55);
    c*=0.88+0.24*fbm(vec3(lng*24.0,y*110.0,lng*7.0)+w*3.0,o-1.0);
    vec2 sp=vec2((lng-1.1)*cos(asin(y))*3.0,(y+0.33)*7.5);float sd=length(sp);
    if(sd<1.6){float a=atan(sp.y,sp.x)+sd*2.6-uT*0.02;float sw=fbm(vec3(cos(a)*sd*3.0,sin(a)*sd*3.0,3.0),5.0);
      vec3 st=mix(vec3(0.72,0.3,0.16),vec3(0.95,0.62,0.4),sw);st=mix(st,vec3(0.98,0.9,0.78),smoothstep(0.85,0.2,sd)*0.25);
      c=mix(c,st,smoothstep(1.6,1.05,sd));}
    alb=c;
    {RW=0.004;float t=-n.y/uL.y;if(t>0.0){vec3 q=n+uL*t;lit*=1.0-ringD(length(q.xz))*0.85;}} // the rings' shadow
    vec3 col=alb*(lit*1.2+0.012)*mix(0.7,1.0,pow(max(dot(n,V),0.0),0.3));
    col+=vec3(0.9,0.8,0.65)*0.03*smoothstep(0.1,-0.3,nl)*max(n.y*sign(uL.y),0.0);  // light off the rings on the night side
    col=mix(col,uAtm*day,pow(1.0-max(dot(n,V),0.0),3.0)*0.4);
    gl_FragColor=vec4(mix(col,uFog,uFogK),0.0);return;}
  if(K==7){ // the moon: grey dust and craters
    float e=fbm(n*3.0,o),cr=0.0;for(int k=0;k<3;k++){vec3 q=n*(5.0+float(k)*9.0)+float(k)*3.7;vec3 i=floor(q),f=fract(q)-0.5;float r=h3(i)*0.35;float d=length(f);cr+=(smoothstep(r,r*0.6,d)*-0.6+smoothstep(r*0.8,r,d)*smoothstep(r*1.2,r,d)*0.5)*step(0.55,h3(i+7.0));}
    alb=vec3(0.42,0.41,0.4)*(0.75+e*0.5)+cr*0.08;alb=mix(alb,vec3(0.26,0.26,0.28),smoothstep(0.55,0.62,fbm(n*1.6+4.0,4.0))*0.6);}
  else if(K==0){ // Nautara: seas, green and dry lands, mountains, ice caps, clouds, lights on the night side
    vec3 q=n*2.0;q+=0.38*vec3(fbm(n*2.4+1.0,4.0),fbm(n*2.4+7.0,4.0),fbm(n*2.4+13.0,4.0));
    float e=fbm(q,o),m=fbm(n*5.0+11.0,4.0),la=abs(n.y);
    if(e<0.52){float dp=0.52-e;alb=mix(vec3(0.05,0.3,0.4),vec3(0.008,0.04,0.13),smoothstep(0.0,0.07,dp));spec=1.0;}
    else{float h=(e-0.52)/0.48;vec3 g=mix(vec3(0.1,0.21,0.07),vec3(0.27,0.34,0.15),m);
      g=mix(g,vec3(0.6,0.5,0.33),smoothstep(0.45,0.3,m)*smoothstep(0.5,0.2,la));g=mix(g,vec3(0.36,0.33,0.3),smoothstep(0.18,0.3,h+rdg(n*14.0,4.0)*0.12));
      g=mix(g,vec3(0.9,0.92,0.95),smoothstep(0.36,0.45,h)+smoothstep(0.62,0.75,la));alb=g*(0.85+0.3*vn(n*90.0));
      emit=smoothstep(0.62,0.9,vn(n*70.0))*smoothstep(0.45,0.65,fbm(n*9.0,3.0))*smoothstep(0.5,0.3,h)*1.4;}
    alb=mix(alb,vec3(0.92,0.94,0.97),smoothstep(0.8,0.86,la+fbm(n*8.0,3.0)*0.08));
    cloud=smoothstep(0.5,0.78,fbm(n*3.4+vec3(fbm(n*1.5,3.0)*1.5,uT*0.002,0.0),o-1.0))*0.9;}
  else if(K==1){ // Kelar: bright shallow seas, reefs and little jungle islands
    float e=fbm(n*3.0+vec3(0.3*fbm(n*4.0,3.0)),o),f=fbm(n*16.0,4.0);
    alb=mix(vec3(0.01,0.08,0.18),vec3(0.05,0.33,0.38),smoothstep(0.42,0.6,e));spec=1.0;
    if(e>0.6){alb=mix(vec3(0.82,0.75,0.55),vec3(0.13,0.32,0.1),smoothstep(0.615,0.64,e+f*0.03));spec=0.0;emit=smoothstep(0.75,0.95,vn(n*90.0))*smoothstep(0.62,0.66,e)*0.8;}
    cloud=smoothstep(0.55,0.8,fbm(n*5.0+vec3(0.0,uT*0.002,0.0),o-1.0))*0.75;}
  else if(K==2){ // Vyrnox: black rock split by glowing lava, ash in the air
    float e=fbm(n*2.5,o),r=1.0-abs(fbm(n*4.0+e,o)*2.0-1.0);alb=mix(vec3(0.05,0.045,0.04),vec3(0.2,0.15,0.12),e)*(0.8+0.4*vn(n*60.0));
    float lv=smoothstep(0.9,0.97,r);emit=lv*2.2+smoothstep(0.72,0.8,e)*0.8;emC=mix(vec3(1.0,0.25,0.03),vec3(1.0,0.65,0.2),lv);
    cloud=smoothstep(0.6,0.85,fbm(n*3.0+vec3(uT*0.003,0.0,0.0),4.0))*0.5;}
  else if(K==3){ // Oskarr: ice, frozen bands and blue cracks
    float e=fbm(n*2.6,o),b=n.y*7.0+e*1.5;alb=mix(vec3(0.5,0.6,0.7),vec3(0.78,0.83,0.88),0.5+0.5*sin(b));
    alb=mix(alb,vec3(0.32,0.5,0.72),smoothstep(0.035,0.0,abs(fbm(n*5.0,o)-0.5))*0.8);alb*=0.88+0.2*vn(n*80.0);spec=0.35;
    cloud=smoothstep(0.62,0.85,fbm(n*4.0,4.0))*0.35;}
  else if(K==4){ // Artex: plates of metal and city lights
    float la=atan(n.z,n.x)*9.0,lo=asin(n.y)*11.0;vec2 cc=floor(vec2(la,lo));float c1=h3(vec3(cc,1.0));
    alb=mix(vec3(0.34,0.35,0.38),vec3(0.55,0.53,0.5),c1)*(0.85+0.3*fbm(n*20.0,4.0));
    vec2 gq=abs(fract(vec2(la,lo))-0.5);alb*=1.0-0.45*smoothstep(0.44,0.49,max(gq.x,gq.y));
    emit=smoothstep(0.7,0.95,vn(n*120.0))*1.6+smoothstep(0.46,0.49,max(gq.x,gq.y))*0.35;spec=0.25;}
  else{ // Lorinix: a sea of cloud with green floating islands and lanterns
    float sw=fbm(vec3(n.x*3.0,n.y*8.0,n.z*3.0)+vec3(uT*0.002,0.0,0.0),o);alb=mix(vec3(0.62,0.74,0.92),vec3(0.97,0.98,1.0),smoothstep(0.35,0.72,sw));
    float isl=fbm(n*9.0+11.0,o-1.0);if(isl>0.63){alb=mix(vec3(0.8,0.85,0.9),vec3(0.3,0.52,0.24),smoothstep(0.63,0.66,isl));emit=smoothstep(0.8,0.95,vn(n*100.0))*1.2;}}
  // light and shade
  float lim=pow(max(dot(n,V),0.0),0.25);
  vec3 col=alb*(lit*1.25+0.008)*mix(0.75,1.0,lim);
  col=mix(col,alb*vec3(1.0,0.55,0.35)*0.5,smoothstep(0.15,0.0,nl)*smoothstep(-0.05,0.05,nl)*0.5); // a warm line where day meets night
  if(spec>0.0)col+=vec3(1.0,0.93,0.8)*pow(max(dot(reflect(-uL,n),V),0.0),70.0)*0.9*spec*day*(1.0-cloud);
  vec3 cc=vec3(0.95)*(lit*1.15+0.01);col=mix(col,cc,cloud);
  float nightSide=1.0-smoothstep(-0.12,0.08,nl);col+=emC*emit*nightSide*(1.0-cloud*0.75)*0.55;glow=emit*nightSide*0.4;
  col=mix(col,uAtm*(lit*0.8+0.01),pow(1.0-max(dot(n,V),0.0),3.0)*0.32);
  gl_FragColor=vec4(mix(col,uFog,uFogK),glow*(1.0-uFogK));}`;
  // the air round a planet: a glowing shell, brightest along the edge on the sunlit side (and a red line at sunset)
  const ATM_FS = `varying vec3 vO;uniform vec3 uL;uniform vec3 uE;uniform vec3 uAtm;uniform float uS;uniform float uFogK;
void main(){vec3 P=vO;vec3 d=normalize(P-uE);float t=max(0.0,-dot(uE,d));vec3 c=uE+d*t;float h=length(c);
  float g;if(h<1.0){float tp=t-sqrt(max(0.0,1.0-h*h));if(tp<0.0)discard;g=pow(h,6.0);}else g=pow(clamp(1.0-(h-1.0)/(uS-1.0),0.0,1.0),2.2);
  float sl=dot(normalize(c),uL);float lit=smoothstep(-0.35,0.35,sl);
  vec3 col=uAtm*lit*0.95+vec3(1.0,0.38,0.12)*smoothstep(0.3,0.0,abs(sl))*0.3*g;
  col+=uAtm*0.035; // a faint glow of the air on the night side
  gl_FragColor=vec4(col*g*(1.0-uFogK),0.0);}`;
  // Vaelor's rings: thin bands of ice and dust, in Vaelor's shadow where it blocks the sun
  const RING_FS = NOISE + `varying vec3 vO;uniform vec3 uL;uniform vec3 uE;uniform float uHalf;uniform float uFogK;
void main(){vec3 P=vO;float r=length(P.xz);RW=fwidth(r);float dd=ringD(r);if(dd<0.01)discard;
  float side=dot(P,uE);if(uHalf<0.5&&side>0.0)discard;if(uHalf>0.5&&side<=0.0)discard; // the far half before Vaelor, the near half after
  float tc=dot(-P,uL);vec3 cp=P+uL*tc;float sh=(tc>0.0&&length(cp)<1.0)?0.06:1.0;      // Vaelor's shadow
  vec3 V=normalize(uE-P);float fw=pow(max(dot(-V,uL),0.0),6.0);
  float lit=abs(uL.y)*1.2+0.42+fw*0.8;float same=sign(uL.y)*sign(uE.y);lit*=same>0.0?1.0:0.55;
  vec3 c=mix(vec3(0.66,0.57,0.46),vec3(0.93,0.88,0.78),0.5+0.5*aaS(37.0,0.7,r))*(0.9+0.2*aaS(311.0,2.0,r));
  c=mix(c,vec3(0.78,0.7,0.6),smoothstep(1.95,1.6,r)*0.5);
  gl_FragColor=vec4(c*lit*sh*(1.0-uFogK*0.7),min(0.97,dd*1.05));}`;
  // inside Vaelor: layers of gas round you, thicker and darker the deeper you go, lightning in the clouds
  const GAS_VS = `varying vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,0.99999,1.0);}`;
  const GAS_FS = NOISE + `varying vec2 vP;uniform vec3 uRight;uniform vec3 uUp;uniform vec3 uFwd;uniform vec2 uTan;uniform vec3 uE;uniform mat3 uR;uniform vec3 uL;uniform float uT;uniform float uFlash;
vec3 band(vec3 n,float depth){float y=n.y,lng=atan(n.z,n.x);float w=fbm(vec3(n.x*2.6,y*15.0,n.z*2.6)*(1.0+depth*2.0)+vec3(uT*0.01,depth*7.0,0.0),5.0);
  float b=y*8.5+(w-0.5)*2.2+depth*3.0;vec3 c=mix(vec3(0.93,0.84,0.68),vec3(0.75,0.52,0.32),0.5+0.5*sin(b*3.1));c=mix(c,vec3(0.5,0.28,0.16),smoothstep(0.5,1.0,sin(b*1.7+1.3))*0.6);
  return c*(0.75+0.5*w);}
void main(){vec3 dw=normalize(uFwd+uRight*vP.x*uTan.x+uUp*vP.y*uTan.y);vec3 d=uR*dw;vec3 e=uE;float re=length(e);
  float depth=clamp(1.0-re,0.0,1.0);
  vec3 deep=mix(vec3(0.42,0.3,0.2),vec3(0.16,0.05,0.03),smoothstep(0.0,0.6,depth));
  float sunK=exp(-depth*9.0);vec3 top=mix(vec3(0.85,0.75,0.6)*0.6,vec3(0.6,0.62,0.7)*0.5,0.3);
  vec3 col=mix(deep,top*(0.25+0.75*max(dot(normalize(e),uL),0.0)),sunK*smoothstep(-0.3,0.6,dot(d,normalize(e))));
  float acc=0.0;vec3 sum=vec3(0.0);float sp=0.016,base=floor(re/sp)*sp;float bq=dot(e,d),ee=dot(e,e);
  // cloud decks fixed in the planet, about 480 m apart: the ones below you first (looking down), then the ones above
  for(int j=0;j<10;j++){float i=float(j);bool up=j>=5;float R=up?base+(i-4.0)*sp:base-i*sp;if(R<0.05)continue;
    float disc=bq*bq-(ee-R*R);if(disc<0.0)continue;float sq=sqrt(disc);float t=up?-bq+sq:-bq-sq;if(t<0.0)continue;
    vec3 p=e+d*t;vec3 n=normalize(p);float lay=1.0-R;float id=floor(R/sp);
    float cov=fbm(n*vec3(38.0,170.0,38.0)+vec3(uT*0.004,id*1.7,0.0),5.0);float a=smoothstep(0.42,0.72,cov)*exp(-t*16.0)*0.9;
    float lit=0.55+0.45*smoothstep(0.4,0.8,fbm(n*vec3(80.0,300.0,80.0)+id,3.0));
    vec3 lc=band(n,lay)*mix(0.12,1.0,exp(-lay*5.0))*(0.45+0.55*max(dot(n,uL),0.0)*exp(-lay*4.0))*lit*(up?0.8:1.0);
    sum+=lc*a*(1.0-acc);acc+=a*(1.0-acc);if(acc>0.97)break;}
  col=mix(col,sum/max(acc,0.001),acc);
  col+=vec3(0.75,0.8,1.0)*uFlash*(0.5+0.5*fbm(d*5.0+uT,3.0));
  col+=vec3(1.0,0.45,0.12)*smoothstep(0.6,1.0,depth)*0.5*(0.6+0.4*fbm(d*3.0+uT*0.1,4.0)); // the heat from deep inside
  gl_FragColor=vec4(col,uFlash*0.5);}`;

  const AIR = [[0.3, 0.52, 1.0], [0.36, 0.7, 0.88], [0.75, 0.4, 0.2], [0.62, 0.76, 1.0], [0.42, 0.44, 0.5], [0.66, 0.8, 1.0]];
  // a soft round glow (the sun's corona), always facing the camera
  const GLOW_VS = `varying vec2 vU;void main(){vU=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`;
  const GLOW_FS = `varying vec2 vU;uniform vec3 uCol;uniform float uA;void main(){float r=length(vU);if(r>1.0)discard;float g=pow(1.0-r,2.6)*0.9+pow(1.0-r,9.0)*1.6;gl_FragColor=vec4(uCol*g*uA,0.0);}`;
  // ---------- drawing them (adds a few calls to the three.js engine) ----------
  let gpu = null;
  function setup(G) {
    if (gpu && gpu.G === G) return gpu; const T = THREE;
    const sphere = new T.SphereGeometry(1, Device.type === 'phone' ? 96 : 128, Device.type === 'phone' ? 64 : 96), ring = new T.RingGeometry(1.3, 2.47, 256, 6);
    ring.rotateX(-Math.PI / 2);
    const quad = new T.BufferGeometry(); quad.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const v3 = () => ({ value: new T.Vector3() });
    const make = kind => {
      if (kind === 'body') return new T.ShaderMaterial({ vertexShader: BODY_VS, fragmentShader: BODY_FS, depthWrite: false, uniforms: { uKind: { value: 0 }, uL: v3(), uE: v3(), uAtm: v3(), uT: { value: 0 }, uFog: v3(), uFogK: { value: 0 }, uOct: { value: 5 } } });
      if (kind === 'atm') return new T.ShaderMaterial({ vertexShader: BODY_VS, fragmentShader: ATM_FS, depthWrite: false, transparent: false, side: T.BackSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { uL: v3(), uE: v3(), uAtm: v3(), uS: { value: 1.05 }, uFogK: { value: 0 } } });
      if (kind === 'ring') return new T.ShaderMaterial({ vertexShader: BODY_VS, fragmentShader: RING_FS, depthWrite: false, transparent: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { uL: v3(), uE: v3(), uHalf: { value: 0 }, uFogK: { value: 0 }, uOct: { value: 3 } } });
      if (kind === 'glow') return new T.ShaderMaterial({ vertexShader: GLOW_VS, fragmentShader: GLOW_FS, depthWrite: false, transparent: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { uCol: v3(), uA: { value: 1 } } });
      return new T.ShaderMaterial({ vertexShader: GAS_VS, fragmentShader: GAS_FS, depthWrite: false, depthTest: false, uniforms: { uRight: G.U.uRight, uUp: G.U.uUp, uFwd: v3(), uTan: { value: new T.Vector2() }, uE: v3(), uR: { value: new T.Matrix3() }, uL: v3(), uT: G.U.uTime, uFlash: { value: 0 }, uOct: { value: 5 } } });
    };
    const plane = new T.PlaneGeometry(2, 2);
    gpu = { G, sphere, ring, quad, plane, make, pools: { body: [], atm: [], ring: [], gas: [], glow: [] }, used: { body: 0, atm: 0, ring: 0, gas: 0, glow: 0 }, frame: -1 };
    return gpu;
  }
  function mat(G, kind) { const P = setup(G); if (P.frame !== G.frames) { P.frame = G.frames; for (const k in P.used) P.used[k] = 0; } let m = P.pools[kind][P.used[kind]++]; if (!m) { m = P.make(kind); P.pools[kind].push(m); } return m; }
  const set3 = (u, v) => u.value.set(v[0], v[1], v[2]);
  function put(G, geo, m, model) { const o = G._mesh(geo, m); G._setM(o, model); o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; G.calls++; }

  // everything far away, as seen from eye E (in space); map() moves a point in space into the world being drawn,
  // R3 turns space directions into it. Bodies are pulled in toward the camera and shrunk by the same amount
  // (farAt in space.js) so they fit inside the camera's view distance and look exactly the right size.
  function drawSky(G, c, t, E, map, R3, fogC, fogK, ownK) {
    const S = sunAt(), list = [];
    list.push({ kind: 8, at: S, r: SUN_R });
    SPACE_PLANETS.forEach((P, k) => list.push({ kind: k, at: planetAt(k), r: P.r, atm: AIR[k], th: k === 2 ? 0.04 : k === 4 ? 0.02 : 0.06, own: k === ownK }));
    list.push({ kind: 7, at: moonAt(), r: 2200 });
    list.push({ kind: 6, at: giantAt(), r: GG.r, atm: [0.95, 0.85, 0.7], th: 0.035, rot: giantRot, rings: true });
    for (const b of list) b.d = Math.hypot(b.at[0] - E[0], b.at[1] - E[1], b.at[2] - E[2]);
    list.sort((a, b) => b.d - a.d);
    const phone = Device.type === 'phone';
    for (const b of list) {
      if (b.d < b.r * 0.999 && b.kind === 6) continue; // inside Vaelor: drawn by the gas layers instead
      const p = map(b.at), f = farAt(c.eye, p, b.r * (b.rings ? 2.5 : 1.1), 7200), s = f.s / (b.rings ? 2.5 : 1.1);
      const rot = b.rot || I3, M = M4.model(f.p, M4.mul3(R3, rot), s), Ti = T3(rot);
      const Lw = nz(sub(S, b.at)), Lo = M4.apply3(Ti, Lw), Eo = M4.apply3(Ti, sub(E, b.at)).map(v => v / b.r);
      const fk = b.own ? fogK : 0, oct = (phone ? 4 : 5) + (b.d < b.r * 3 ? 2 : b.d < b.r * 8 ? 1 : 0);
      if (b.rings) { const m = mat(G, 'ring'), u = m.uniforms; set3(u.uL, Lo); set3(u.uE, Eo); u.uHalf.value = 0; u.uFogK.value = fk; put(G, gpu.ring, m, M); }
      if (b.kind === 8) drawCorona(G, c, f, R3);
      const m = mat(G, 'body'), u = m.uniforms; u.uKind.value = b.kind; set3(u.uL, Lo); set3(u.uE, Eo); set3(u.uAtm, b.atm || [0, 0, 0]); u.uT.value = t; set3(u.uFog, fogC); u.uFogK.value = fk; u.uOct.value = oct;
      put(G, gpu.sphere, m, M);
      if (b.atm) { const S2 = 1 + b.th, ma = mat(G, 'atm'), ua = ma.uniforms; set3(ua.uL, Lo); set3(ua.uE, Eo); set3(ua.uAtm, b.atm); ua.uS.value = S2; ua.uFogK.value = fk; put(G, gpu.sphere, ma, M4.model(f.p, M4.mul3(R3, rot), s * S2)); }
      if (b.rings) { const m2 = mat(G, 'ring'), u2 = m2.uniforms; set3(u2.uL, Lo); set3(u2.uE, Eo); u2.uHalf.value = 1; u2.uFogK.value = fk; put(G, gpu.ring, m2, M); }
    }
  }
  function drawCorona(G, c, f) { // drawn before the sun and anything nearer, so planets in front hide it
    const M = M4.mul3(M4.aim(nz(sub(c.eye, f.p))), M4.rotX(-Math.PI / 2));
    for (const [sc, col, a] of [[5.5, [1, 0.62, 0.3], 0.35], [2.4, [1, 0.8, 0.55], 0.7]]) { const m = mat(G, 'glow'), u = m.uniforms; set3(u.uCol, col); u.uA.value = a; put(G, gpu.plane, m, M4.model(f.p, M, f.s * sc)); }
  }
  // inside Vaelor: the gas layers fill the screen (instead of the sky)
  function drawGas(G, S, E, flash) {
    const m = mat(G, 'gas'), u = m.uniforms, at = giantAt(), Ti = T3(giantRot);
    u.uFwd.value.fromArray(S.fwd); u.uTan.value.set(S.tanX, S.tanY); set3(u.uE, M4.apply3(Ti, sub(E, at)).map(v => v / GG.r));
    u.uR.value.set(Ti[0], Ti[3], Ti[6], Ti[1], Ti[4], Ti[7], Ti[2], Ti[5], Ti[8]); set3(u.uL, M4.apply3(Ti, nz(sub(sunAt(), at)))); u.uFlash.value = flash;
    put(G, gpu.quad, m, null);
  }
  const insideGiant = p => { const a = giantAt(); return Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]) < GG.r; };
  const giantDepth = p => { const a = giantAt(); return 1 - Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]) / GG.r; };

  // ---------- each frame, from Game.render ----------
  // look: sky colours, light and fog for this frame (changes the values in place). Returns what drawFar needs.
  function frameLook(game, c, v) {
    if (!on) return null;
    const RL = game.realm, G = game.gfx;
    if (game.cave) return null;
    const look = { E: null, B: null, own: -1 };
    if (!RL && c.eye[1] < SEA - 0.2) { // under the sea at night: dark blue-green water, only lit from above by Vaelor
      const dp = Math.max(0, SEA - c.eye[1]), k = Math.exp(-dp / 60); v.fog = [0.012 + 0.02 * k, 0.05 + 0.05 * k, 0.07 + 0.06 * k]; v.fogD = 1 / (58 + 30 * k); v.amb = [0.1, 0.2 + 0.06 * k, 0.25 + 0.06 * k]; v.gnd = [0.04, 0.08, 0.1]; v.sunC = [0.06 * k, 0.1 * k, 0.11 * k]; v.night = 0; return { three: false, under: true };
    }
    if (!RL) {
      const id = game.region || 'berekor', W = surfToSpace(id, c.eye[0], Math.max(0, c.eye[1]), c.eye[2]); if (!W) return null;
      look.E = W.p; look.B = W.B; look.own = W.k; look.alt = c.eye[1];
      // always night: the light comes softly from Vaelor (bright cream) high in the sky, the sun is under the ground
      const toS = space => { const r = M4.apply3(T3(W.B), space); return nz(r); };
      const sd = toS(sub(sunAt(), W.p)), gd = toS(sub(giantAt(), W.p));
      look.sunDisc = sd; look.giantDir = gd;
      const up = Math.max(0, gd[1]), gs = 0.12 + 0.14 * up;
      v.sun = gd[1] > 0.05 ? gd : nz([gd[0], 0.35, gd[2]]); v.sunC = [0.95 * gs, 0.84 * gs, 0.68 * gs];
      v.amb = [0.1, 0.12, 0.2]; v.gnd = [0.05, 0.05, 0.08]; v.night = 1;
      v.zen = [0.004, 0.006, 0.022]; v.hor = [0.035, 0.045, 0.09];
      const h = Math.max(0, Math.min(1, (c.eye[1] - 200) / (HAND * 0.6))), h2 = h * h * (3 - 2 * h);
      v.zen = v.zen.map(x => x * (1 - h2)); v.hor = v.hor.map((x, i) => x * (1 - h2) + [0.004, 0.005, 0.014][i] * h2);
      v.fog = v.hor; v.fogD *= 1 - h2 * 0.92;
      look.fogK = 0.92 * (1 - h2); look.fogC = v.fog;
      look.starR = W.B;
    } else if (RL.kind === 'orbit') {
      look.E = [...c.eye]; look.B = null;
      const inG = insideGiant(c.eye);
      if (inG) { const d = giantDepth(c.eye); look.gas = d; v.fog = [0.36 * (1 - d * 0.8), 0.26 * (1 - d * 0.85), 0.17 * (1 - d * 0.85)]; v.fogD = 1 / (900 - d * 600); v.amb = [0.4 * (1 - d * 0.7), 0.32 * (1 - d * 0.75), 0.24 * (1 - d * 0.8)]; v.sunC = v.sunC.map(x => x * Math.exp(-d * 9)); v.night = 0; }
      look.fogK = 0; look.fogC = v.fog;
    } else return null;
    look.three = !!G.isThree;
    return look;
  }
  let flash = 0, flashT = 0;
  function drawFar(game, c, t, look, S) {
    if (!look || !look.three) return;
    const G = game.gfx, RL = game.realm; G.__orbitR = game.realms.orbit || null;
    if (look.gas != null) { // inside Vaelor
      flashT -= 0.016; if (flashT <= 0) { flashT = 1.5 + Math.random() * 5; flash = 0.8; try { setTimeout(() => Sound.play('thunder'), 300 + Math.random() * 900); } catch (e) {} } flash = Math.max(0, flash - 0.05);
      drawGas(G, S, look.E, flash * (1 - look.gas)); game.gasFlash = flash; return;
    }
    if (!RL) { const BT = T3(look.B), eye = c.eye, E = look.E; drawSky(G, c, t, E, q => { const d = M4.apply3(BT, sub(q, E)); return [eye[0] + d[0], eye[1] + d[1], eye[2] + d[2]]; }, BT, look.fogC, look.fogK, look.own); }
    else drawSky(G, c, t, look.E, q => q, I3, look.fogC, 0, -1);
  }

  // ---------- going between regions and space (used by flight.js, the Dretox and rolling about) ----------
  // the region next to where p is, if p went over the edge of this one: { id, p (in the new region) }
  function across(region, p) {
    const L = LIMIT; let dx = 0, dz = 0; if (p[0] > L) dx = 1; else if (p[0] < -L) dx = -1; if (p[2] > L) dz = 1; else if (p[2] < -L) dz = -1;
    if (!dx && !dz) return null; const id = neighbour(region, dx, dz); if (!id) return { id: null, dx, dz };
    return { id, dx, dz, p: [p[0] - dx * 2 * L, p[1], p[2] - dz * 2 * L] };
  }
  // a direction (velocity) from space into the region frame and back
  const toRegion = (B, v) => M4.apply3(T3(B), v), toSpace = (B, v) => M4.apply3(B, v);
  const planetMapInfo = region => { const C = cell(region); return C && { planet: C.name, grid: C.g, col: C.col, row: C.row }; };
  return { on, moonAt, HAND, SPAN, GG, giantAt, giantRot, insideGiant, giantDepth, frame, grid, cell, neighbour, surfToSpace, spaceToSurf, planetOf, regionsOf, planetIdx, frameLook, drawFar, across, toRegion, toSpace, planetMapInfo };
})();
