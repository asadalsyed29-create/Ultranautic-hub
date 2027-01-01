/* ================= Animate: 3D effects on the GPU (they play live and can be keyframed) ================= */
// Same ideas as the Draw/Photo 3D effects (48-fx-3d.js), written as GPU programs so they run on every video frame.
// u.y goes up in these programs, so a light "from the top left" is the direction (-1, +1).
const F3G_SRC = k => `mix(mix(lu(c.rgb)*c.a,(1.-lu(c.rgb))*c.a,step(.5,${k})),c.a,step(1.5,${k}))`;
// surface normal from a soft height: 12 samples on a ring of radius sr pixels
const F3G_N = (src, soft, dep) => `vec2 px=1./R;float sr=max(${soft},1.);float gx=0.,gy=0.;for(int i=0;i<12;i++){float a=float(i)*.5236;vec2 d=vec2(cos(a),sin(a));vec4 c=S(u+d*sr*px);float h=${src};gx+=d.x*h;gy+=d.y*h;}gx/=6.*sr;gy/=6.*sr;vec3 n=normalize(vec3(-gx*(${dep}),-gy*(${dep}),1.));`;
const F3G_L = (ang, el, spin) => `float la=(${ang}+${spin}*TM*90.)*.01745;float le=${el}*.01745;vec3 L=vec3(cos(la)*cos(le),sin(la)*cos(le),sin(le));vec3 Hh=normalize(L+vec3(0.,0.,1.));float dif=max(dot(n,L),0.);float nh=max(dot(n,Hh),0.);`;
const F3G_ENV = `vec3 rf=vec3(2.*n.z*n.x,2.*n.z*n.y,2.*n.z*n.z-1.);float tt=rf.y+.15;float env=tt>0.?(tt<.05?1.:.86-.5*pow(tt,.7)):.1+.28*pow(-tt,.8);env*=.88+.12*rf.x;`;
const F3G_SPIN = ['spin', 'Turn the light over time', [[0, 'No'], [1, 'Yes']], 0];
const F3G_SRCCH = ['src', 'Raise', [[0, 'Bright parts'], [1, 'Dark parts'], [2, 'Shapes']], 0];
const F3G_FX = {
  g3dify: { n: '3D-ify', ps: [['dep', 'Depth', 0, 100, 40], ['soft', 'Softness', 1, 40, 5, 'px'], ['ang', 'Light angle', -180, 180, 135, '°'], ['sh', 'Shine', 0, 100, 30]], ch: [F3G_SRCCH, F3G_SPIN],
    g: `vec4 c0=S(u);` + F3G_N(F3G_SRC('P[4]'), 'P[1]', 'P[0]*.5') + F3G_L('P[2]', '40.', 'P[5]') + `return vec4(c0.rgb*(.35+.65*dif/L.z)+pow(nh,24.)*P[3]/100.*.6,c0.a);` },
  grelief: { n: 'Relief', ps: [['dep', 'Depth', 0, 100, 50], ['ang', 'Light angle', -180, 180, 135, '°']], ch: [['inv', 'Dark parts stick out', [[0, 'No'], [1, 'Yes']], 0], F3G_SPIN],
    g: `vec4 c0=S(u);` + F3G_N('mix(lu(c.rgb),1.-lu(c.rgb),P[2])*c.a', '1.2', 'P[0]*.15+.5') + F3G_L('P[1]', '35.', 'P[3]') + `return vec4(c0.rgb*(.25+.75*dif/L.z)+pow(nh,20.)*.12,c0.a);` },
  gemboss: { n: 'Emboss (gray)', ps: [['dep', 'Depth', 0, 100, 40], ['soft', 'Softness', 1, 20, 1.5, 'px'], ['ang', 'Light angle', -180, 180, 135, '°']], ch: [F3G_SPIN],
    g: `vec4 c0=S(u);` + F3G_N('lu(c.rgb)*c.a', 'P[1]', 'P[0]*.15+.3') + F3G_L('P[2]', '35.', 'P[3]') + `return vec4(vec3(clamp(.5*dot(n,L)/L.z,0.,1.)),c0.a);` },
  gchrome: { n: 'Chrome', ps: [['dep', 'Depth', 0, 100, 45], ['soft', 'Softness', 1, 40, 8, 'px'], ['keep', 'Picture colors', 0, 100, 0, '%'], ['ang', 'Light angle', -180, 180, 135, '°']], ch: [['src', 'Raise', [[0, 'Bright parts'], [1, 'Dark parts'], [2, 'Shapes']], 1], F3G_SPIN],
    g: `vec4 c0=S(u);` + F3G_N(F3G_SRC('P[4]'), 'P[1]', 'P[0]*.5') + F3G_L('P[3]', '45.', 'P[5]') + F3G_ENV + `vec3 t=mix(vec3(.92,.94,.97),c0.rgb,P[2]/100.);return vec4(t*(.12+env*.95)+pow(nh,78.)*1.1,c0.a);` },
  gmetal: { n: 'Gold and metals', ps: [['dep', 'Depth', 0, 100, 40], ['soft', 'Softness', 1, 40, 6, 'px'], ['pol', 'Polish', 0, 100, 75, '%'], ['ang', 'Light angle', -180, 180, 135, '°']], ch: [['src', 'Raise', [[0, 'Bright parts'], [1, 'Dark parts'], [2, 'Shapes']], 1], F3G_SPIN], col: [['col', 'Metal color', '#ffc456ff']],
    g: `vec4 c0=S(u);` + F3G_N(F3G_SRC('P[4]'), 'P[1]', 'P[0]*.5') + F3G_L('P[3]', '45.', 'P[5]') + F3G_ENV + `float po=P[2]/100.;float e=env*po+(.25+.6*dif)*(1.-po);return vec4(C0*(.12+e*.95)+pow(nh,18.+po*60.)*(.5+po*.6)*(.55+.45*C0),c0.a);` },
  gplastic: { n: 'Shiny plastic', ps: [['dep', 'Depth', 0, 100, 40], ['soft', 'Softness', 1, 40, 8, 'px'], ['sh', 'Shine', 0, 100, 80], ['ang', 'Light angle', -180, 180, 135, '°']], ch: [F3G_SRCCH, F3G_SPIN],
    g: `vec4 c0=S(u);` + F3G_N(F3G_SRC('P[4]'), 'P[1]', 'P[0]*.5') + F3G_L('P[3]', '45.', 'P[5]') + `return vec4(c0.rgb*(.45+.55*dif/L.z)+pow(nh,60.)*P[2]/100.*1.1,c0.a);` },
  gglass: { n: 'Glass', ps: [['dep', 'Depth', 0, 100, 45], ['soft', 'Softness', 1, 40, 10, 'px'], ['bend', 'Bend light', 0, 100, 50], ['ang', 'Light angle', -180, 180, 135, '°']], ch: [F3G_SRCCH, F3G_SPIN],
    g: `vec4 c0=S(u);` + F3G_N(F3G_SRC('P[4]'), 'P[1]', 'P[0]*.5') + F3G_L('P[3]', '45.', 'P[5]') + `vec4 g=S(u-n.xy*P[2]*.6*px);float fr=pow(1.-n.z,1.5);return vec4(g.rgb*(1.-fr*.5)+fr*.78+pow(nh,90.)*1.4+pow(nh,12.)*.12,max(c0.a,g.a));` },
  gbevel: { n: 'Bevel (3D shapes)', ps: [['b', 'Bevel size', 1, 60, 12, 'px'], ['dep', 'Depth', 0, 100, 50], ['ang', 'Light angle', -180, 180, 135, '°'], ['sh', 'Shine', 0, 100, 40]], ch: [F3G_SPIN],
    g: `vec4 c0=S(u);` + F3G_N('c.a', 'P[0]', 'P[1]*.6*max(1.,P[0]/12.)') + F3G_L('P[2]', '40.', 'P[4]') + `return vec4(c0.rgb*(.35+.65*dif/L.z)+pow(nh,30.)*P[3]/100.*.7,c0.a);` },
  gextrude: { n: 'Extrude (3D depth)', ps: [['len', 'Length', 1, 200, 24, 'px'], ['ang', 'Direction', -180, 180, -45, '°'], ['k', 'Side shade', 0, 100, 55, '%']],
    g: `vec4 c=S(u);if(c.a>.99)return c;vec2 dir=vec2(cos(P[1]*.01745),sin(P[1]*.01745))*P[0]/R;vec4 sd=vec4(0.);for(int i=1;i<=48;i++){vec4 s=S(u-dir*float(i)/48.);if(s.a>.5){sd=vec4(s.rgb*(1.-P[2]/100.*.8)*(1.-float(i)/48.*.25),s.a);break;}}float a=c.a+sd.a*(1.-c.a);return a>0.?vec4((c.rgb*c.a+sd.rgb*sd.a*(1.-c.a))/a,a):vec4(0.);` },
  glongshadow: { n: 'Long shadow', ps: [['len', 'Length', 5, 600, 160, 'px'], ['ang', 'Direction', -180, 180, -45, '°'], ['k', 'Darkness', 0, 100, 45, '%']],
    g: `vec4 c=S(u);if(c.a>.99)return c;vec2 dir=vec2(cos(P[1]*.01745),sin(P[1]*.01745))*P[0]/R;float sa=0.;for(int i=1;i<=64;i++){float f=float(i)/64.;if(S(u-dir*f).a>.5){sa=P[2]/100.*(1.-f);break;}}float a=c.a+sa*(1.-c.a);return a>0.?vec4(c.rgb*c.a/a,a):vec4(0.);` },
  ganaglyph: { n: 'Red-cyan 3D (3D glasses)', ps: [['dep', 'Depth', 0, 40, 8, 'px']], ch: [['dark', 'Dark parts come forward', [[0, 'No'], [1, 'Yes']], 0]],
    g: `vec4 c0=S(u);float l=mix(lu(c0.rgb),1.-lu(c0.rgb),P[1]);float o=(l-.5)*P[0]/R.x;vec4 a=S(u+vec2(o,0.)),b=S(u-vec2(o,0.));return vec4(lu(a.rgb)*.85+a.r*.15,b.g,b.b,c0.a);` },
  gbricks: { n: 'Toy bricks', ps: [['s', 'Brick size', 6, 120, 24, 'px'], ['ang', 'Light angle', -180, 180, 135, '°']], ch: [F3G_SPIN],
    g: `\n#define BH(f) (smoothstep(0.,.07,min(min(f.x,f.y),min(1.-f.x,1.-f.y)))*.5+.5*smoothstep(.3,.26,length(f-.5)))\nfloat s=max(P[0],4.);vec2 cell=floor(u*R/s);vec4 c0=S((cell+.5)*s/R);vec2 f=fract(u*R/s);float e=1./s;float dep=s*.22;vec3 n=normalize(vec3(-(BH((f+vec2(e,0.)))-BH((f-vec2(e,0.))))*.5*dep,-(BH((f+vec2(0.,e)))-BH((f-vec2(0.,e))))*.5*dep,1.));` + F3G_L('P[1]', '45.', 'P[2]') + `return vec4(c0.rgb*(.4+.6*dif/L.z)+pow(nh,35.)*.5,c0.a>.4?1.:0.);` },
  gpixels: { n: '3D pixels', ps: [['s', 'Pixel size', 4, 120, 16, 'px'], ['b', 'Bevel', 1, 50, 18, '%'], ['ang', 'Light angle', -180, 180, 135, '°']], ch: [F3G_SPIN],
    g: `\n#define BH(f) smoothstep(0.,P[1]/100.,min(min(f.x,f.y),min(1.-f.x,1.-f.y)))\nfloat s=max(P[0],3.);vec2 cell=floor(u*R/s);vec4 c0=S((cell+.5)*s/R);vec2 f=fract(u*R/s);float e=1./s;float dep=s*.35;vec3 n=normalize(vec3(-(BH((f+vec2(e,0.)))-BH((f-vec2(e,0.))))*.5*dep,-(BH((f+vec2(0.,e)))-BH((f-vec2(0.,e))))*.5*dep,1.));` + F3G_L('P[2]', '45.', 'P[3]') + `return vec4(c0.rgb*(.4+.6*dif/L.z)+pow(nh,40.)*.35,c0.a>.4?1.:0.);` },
  gballs: { n: 'Balls', ps: [['s', 'Ball size', 4, 120, 16, 'px'], ['bg', 'Background darkness', 0, 100, 80, '%'], ['ang', 'Light angle', -180, 180, 135, '°']], ch: [F3G_SPIN],
    g: `float s=max(P[0],3.);vec2 cell=floor(u*R/s);vec4 c0=S((cell+.5)*s/R);vec2 f=fract(u*R/s)-.5;float r=length(f)/.48;if(r>=1.)return vec4(c0.rgb*(1.-P[1]/100.),c0.a>.4?1.:0.);vec3 n=normalize(vec3(f/.48,sqrt(1.-r*r)));` + F3G_L('P[2]', '45.', 'P[3]') + `return vec4(c0.rgb*(.4+.6*dif/L.z)+pow(nh,50.)*.7,c0.a>.4?1.:0.);` }
};
// 3D textures: the picture gets a lit surface
const F3G_TEX = { Bricks: 'smoothstep(.02,.09,min(min(mod(q.x+mod(floor(q.y),2.),2.),2.-mod(q.x+mod(floor(q.y),2.),2.)),min(fract(q.y),1.-fract(q.y))))', Canvas: 'mix(sin(fract(q.x)*3.1416),sin(fract(q.y)*3.1416)*.9,mod(floor(q.x)+floor(q.y),2.))', 'Bubble wrap': 'sqrt(max(0.,1.-pow(length(fract(q)-.5)/.4,2.)))', 'Corrugated metal': '(.5+.5*sin(q.x*6.2832))', 'Tread plate': 'max(0.,1.-(abs(fract(q.x)-.5+fract(q.y)-.5)/.42+abs(fract(q.x)-fract(q.y))/.12))' };
for (const nm in F3G_TEX) F3G_FX['gt_' + nm.replace(/\W/g, '').toLowerCase()] = { n: nm + ' texture', ps: [['s', 'Size', 2, 300, nm === 'Bricks' ? 30 : nm === 'Canvas' ? 6 : 22, 'px'], ['dep', 'Depth', 0, 100, 45], ['tc', 'Texture color', 0, 100, 40, '%'], ['sh', 'Shine', 0, 100, 30], ['ang', 'Light angle', -180, 180, 135, '°']], ch: [F3G_SPIN],
  g: `\n#define TH(q) (${F3G_TEX[nm]})\nvec4 c0=S(u);float s=max(P[0],2.);vec2 q=u*R/s;float e=1./s;float dep=P[1]*.012*s+.2;vec3 n=normalize(vec3(-(TH((q+vec2(e,0.)))-TH((q-vec2(e,0.))))*.5*dep,-(TH((q+vec2(0.,e)))-TH((q-vec2(0.,e))))*.5*dep,1.));` + F3G_L('P[4]', '45.', 'P[5]') + `float al=mix(1.,.6+.4*TH(q),P[2]/100.);return vec4(c0.rgb*al*(.4+.6*dif/L.z)+pow(nh,40.)*P[3]/100.*.8,c0.a);` };
if (!FX_CATS.includes('3D')) FX_CATS.unshift('3D');
for (const k in F3G_FX) { FX2[k] = Object.assign({ cat: '3D' }, F3G_FX[k]); EFFECTS[k] = Object.assign({ gl2: 1 }, FX2[k]); }
