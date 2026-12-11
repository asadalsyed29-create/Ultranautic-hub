/* ================= Effects pack: many more effects and transitions, each its own small GPU program ================= */
// An effect here has: n (name), cat (group), ps / ch / col like the older effects, and g = the body of
// "vec4 fx(vec2 u)". Inside: S(u) reads the picture, R = size in pixels, A = amount (1 = 100%), TM = effect clock,
// P[0..7] = its settings in order (ps first, then ch), C0 / C1 = its colours. mix:0 means the body uses A itself.
const FX_CATS = ['Glitch', 'Blur', 'Light', 'Distort', 'Stylize', 'Color', 'Retro', 'Motion', 'Overlay', 'Cutout'];
const FX2 = {
  // ---------- glitch ----------
  blockglitch: { n: 'Block glitch', cat: 'Glitch', ps: [['size', 'Block size', 4, 200, 40, 'px'], ['rate', 'Jumps per second', 1, 60, 10], ['shift', 'Shift', 0, 300, 100, '%']],
    g: `vec2 b=floor(u*R/max(P[0],2.));float t=floor(TM*P[1]);float h=hs(b+t);vec2 o=vec2(0.);if(h>1.-.35*min(A,1.))o=(vec2(hs(b*1.7+t),hs(b*2.3-t))-.5)*.25*P[2]/100.;vec4 c=S(u+o);if(h>.97)c.rgb=c.gbr;return c;` },
  lineshift: { n: 'Line shift', cat: 'Glitch', ps: [['lines', 'Lines', 10, 600, 160], ['rate', 'Speed', 1, 60, 20]], mix: 0,
    g: `float r=floor(u.y*P[0]);float t=floor(TM*P[1]);float h=hs(vec2(r,t));float o=(h>.82?(hs(vec2(t,r))-.5)*.12:0.)*A;return S(u+vec2(o,0.));` },
  colorjitter: { n: 'Color jitter', cat: 'Glitch', ps: [['rate', 'Speed', 1, 60, 14], ['size', 'Size', 0, 400, 100, '%']], mix: 0,
    g: `float t=floor(TM*P[0]);vec2 a=(vec2(hs(vec2(t,1.)),hs(vec2(t,2.)))-.5)*.03*A*P[1]/100.;vec2 b=(vec2(hs(vec2(t,3.)),hs(vec2(t,4.)))-.5)*.03*A*P[1]/100.;vec4 c=S(u);return vec4(S(u+a).r,c.g,S(u+b).b,c.a);` },
  tear: { n: 'Screen tear', cat: 'Glitch', ps: [['rate', 'Speed', 1, 30, 6], ['height', 'Tear height', 1, 100, 20, '%']], mix: 0,
    g: `float t=floor(TM*P[0]);float y0=hs(vec2(t,7.));float in_=step(y0,u.y)*step(u.y,y0+P[1]/100.);vec2 o=vec2((hs(vec2(t,9.))-.5)*.3*A*in_,0.);return S(fract(u+o));` },
  fringe: { n: 'Lens fringe', cat: 'Glitch', ps: [['size', 'Size', 0, 400, 100, '%']], mix: 0,
    g: `vec2 d=u-.5;float k=.02*A*P[0]/100.;vec4 c=S(u);return vec4(S(u+d*k).r,c.g,S(u-d*k).b,c.a);` },
  interlace: { n: 'Interlace', cat: 'Glitch', ps: [['shift', 'Shift', 0, 400, 100, '%'], ['gap', 'Line gap', 1, 12, 2, 'px']], mix: 0,
    g: `float l=mod(floor(u.y*R.y/P[1]),2.);float o=l*.008*A*P[0]/100.*sin(TM*9.);vec4 c=S(u+vec2(o,0.));c.rgb*=1.-l*.15*min(A,1.);return c;` },
  badsignal: { n: 'Bad signal', cat: 'Glitch', ps: [['noise', 'Static', 0, 200, 100, '%'], ['roll', 'Roll', 0, 200, 60, '%']],
    g: `vec2 q=u;q.y=fract(q.y+TM*.3*P[1]/100.);q.x+=sin(q.y*40.+TM*20.)*.004;vec4 c=S(q);float n=hs(u*R+fract(TM*13.)*99.);c.rgb=mix(c.rgb,vec3(n),.35*P[0]/100.);c.rgb*=.85+.15*sin(u.y*R.y*1.5);return c;` },
  datamelt: { n: 'Data melt', cat: 'Glitch', ps: [['drip', 'Drip', 0, 300, 100, '%']], mix: 0,
    g: `float col=floor(u.x*R.x/6.);float d=hs(vec2(col,3.))*.25*A*P[0]/100.*(.5+.5*sin(TM*2.+col));return S(vec2(u.x,u.y+d*u.y));` },
  digital: { n: 'Digital noise', cat: 'Glitch', ps: [['size', 'Block size', 2, 60, 8, 'px']],
    g: `vec2 b=floor(u*R/P[0]);float n=hs(b+floor(TM*24.));vec4 c=S(u);return n>.9?vec4(vec3(hs(b+1.),hs(b+2.),hs(b+3.)),c.a):c;` },
  // ---------- blur ----------
  zoomblur: { n: 'Zoom blur', cat: 'Blur', ps: [['len', 'Length', 0, 100, 30, '%'], ['cx', 'Center X', 0, 100, 50, '%'], ['cy', 'Center Y', 0, 100, 50, '%']], mix: 0,
    g: `vec2 cc=vec2(P[1],1.-P[2]/100.*100./100.);cc=vec2(P[1]/100.,1.-P[2]/100.);vec4 s=vec4(0.);for(int i=0;i<24;i++){float f=float(i)/23.;s+=S(cc+(u-cc)*(1.-f*P[0]/100.*.6*A));}return s/24.;` },
  spinblur: { n: 'Spin blur', cat: 'Blur', ps: [['ang', 'Angle', 0, 90, 12, '°']], mix: 0,
    g: `vec2 d=(u-.5)*vec2(R.x/R.y,1.);vec4 s=vec4(0.);for(int i=0;i<24;i++){float a=(float(i)/23.-.5)*P[0]*.01745*A;mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a));vec2 e=m*d;s+=S(e/vec2(R.x/R.y,1.)+.5);}return s/24.;` },
  motionblur: { n: 'Motion blur', cat: 'Blur', ps: [['len', 'Length', 0, 300, 40, 'px'], ['ang', 'Direction', 0, 360, 0, '°']], mix: 0,
    g: `vec2 dir=vec2(cos(P[1]*.01745),sin(P[1]*.01745))*P[0]*A/R;vec4 s=vec4(0.);for(int i=0;i<24;i++){s+=S(u+dir*(float(i)/23.-.5));}return s/24.;` },
  tiltshift: { n: 'Tilt shift', cat: 'Blur', ps: [['pos', 'Sharp line', 0, 100, 50, '%'], ['band', 'Sharp band', 0, 100, 20, '%'], ['rad', 'Blur', 0, 60, 14, 'px']], mix: 0,
    g: `float d=clamp((abs(u.y-(1.-P[0]/100.))-P[1]/200.)*4.,0.,1.)*A;vec4 s=vec4(0.);float w=0.;for(int i=-4;i<=4;i++)for(int j=-4;j<=4;j++){vec2 o=vec2(float(i),float(j))/4.*P[2]*d/R;float k=1.-length(vec2(i,j))/6.;if(k>0.){s+=S(u+o)*k;w+=k;}}return s/w;` },
  softfocus: { n: 'Soft focus', cat: 'Blur', ps: [['rad', 'Softness', 0, 40, 10, 'px']],
    g: `vec4 s=vec4(0.);for(int i=-3;i<=3;i++)for(int j=-3;j<=3;j++)s+=S(u+vec2(float(i),float(j))/3.*P[0]/R);s/=49.;vec4 c=S(u);return vec4(max(c.rgb,s.rgb)*.6+s.rgb*.4,c.a);` },
  bokeh: { n: 'Lens blur', cat: 'Blur', ps: [['rad', 'Blur size', 0, 60, 16, 'px']], mix: 0,
    g: `vec4 s=vec4(0.);float w=0.;for(int i=0;i<48;i++){float f=float(i);float r=sqrt(f/48.);float a=f*2.39996;vec2 o=vec2(cos(a),sin(a))*r*P[0]*A/R;vec4 c=S(u+o);float k=1.+pow(lu(c.rgb),4.)*6.;s+=c*k;w+=k;}return s/w;` },
  // ---------- light ----------
  glow: { n: 'Glow', cat: 'Light', ps: [['th', 'Glow from brightness', 0, 100, 55, '%'], ['rad', 'Size', 1, 60, 18, 'px']], col: [['col', 'Glow color', '#ffffffff']],
    g: `vec4 c=S(u);vec3 s=vec3(0.);for(int i=0;i<32;i++){float f=float(i);float r=sqrt(f/32.);float a=f*2.39996;vec3 q=S(u+vec2(cos(a),sin(a))*r*P[1]/R).rgb;s+=max(q-P[0]/100.,0.);}s=s/32.*3.*C0;return vec4(c.rgb+s*A,c.a);`, mix: 0 },
  bloom: { n: 'Bloom', cat: 'Light', ps: [['rad', 'Size', 2, 80, 30, 'px']], mix: 0,
    g: `vec4 c=S(u);vec3 s=vec3(0.);for(int i=0;i<32;i++){float f=float(i);float r=sqrt(f/32.);float a=f*2.39996;vec3 q=S(u+vec2(cos(a),sin(a))*r*P[0]/R).rgb;s+=q*q;}s/=32.;return vec4(1.-(1.-c.rgb)*(1.-s*A*.9),c.a);` },
  godrays: { n: 'God rays', cat: 'Light', ps: [['cx', 'Light X', 0, 100, 50, '%'], ['cy', 'Light Y', 0, 100, 20, '%'], ['len', 'Ray length', 0, 100, 60, '%']], mix: 0,
    g: `vec2 cc=vec2(P[0]/100.,1.-P[1]/100.);vec3 s=vec3(0.);for(int i=0;i<40;i++){vec2 q=u+(cc-u)*float(i)/40.*P[2]/100.;vec3 k=S(q).rgb;s+=max(k-.55,0.)*(1.-float(i)/40.);}vec4 c=S(u);return vec4(c.rgb+s/40.*4.*A,c.a);` },
  flare: { n: 'Lens flare', cat: 'Light', ps: [['cx', 'Light X', 0, 100, 25, '%'], ['cy', 'Light Y', 0, 100, 25, '%']], col: [['col', 'Color', '#ffd8a0ff']], mix: 0,
    g: `vec2 asp=vec2(R.x/R.y,1.);vec2 p=vec2(P[0]/100.,1.-P[1]/100.);vec2 d=(u-p)*asp;vec3 l=C0*(.06/(length(d)+.02));vec2 ax=(vec2(.5)-p);for(int i=1;i<5;i++){vec2 g=p+ax*float(i)*.55;float r=.03+.02*float(i);l+=C0*vec3(.3,.5,.8)*smoothstep(r,r*.6,length((u-g)*asp))*.35;}l+=C0*.15*max(0.,1.-abs(d.y)*30.)*max(0.,1.-abs(d.x)*1.5);vec4 c=S(u);return vec4(c.rgb+l*A,c.a);` },
  neon: { n: 'Neon edges', cat: 'Light', ps: [['w', 'Line width', .5, 6, 1.5, 'px', 1]], col: [['c1', 'Color 1', '#33f0ffff'], ['c2', 'Color 2', '#ff38d4ff']],
    g: `vec2 e=P[0]/R;float gx=lu(S(u+vec2(e.x,0.)).rgb)-lu(S(u-vec2(e.x,0.)).rgb);float gy=lu(S(u+vec2(0.,e.y)).rgb)-lu(S(u-vec2(0.,e.y)).rgb);float m=clamp(length(vec2(gx,gy))*6.,0.,1.);vec3 col=mix(C0,C1,u.x*.5+u.y*.5+.25*sin(TM));return vec4(col*m*1.4,S(u).a);` },
  shine: { n: 'Shine sweep', cat: 'Light', ps: [['w', 'Width', 2, 60, 12, '%'], ['speed', 'Sweeps per second', 0, 4, .6, '', 2]], col: [['col', 'Color', '#ffffffff']], mix: 0,
    g: `float x=u.x+u.y*.5;float p=fract(TM*P[1])*2.-.5;float k=smoothstep(P[0]/100.,0.,abs(x-p*1.5));vec4 c=S(u);return vec4(c.rgb+C0*k*.7*A*c.a,c.a);` },
  spotlight: { n: 'Spotlight', cat: 'Light', ps: [['cx', 'X', 0, 100, 50, '%'], ['cy', 'Y', 0, 100, 50, '%'], ['r', 'Size', 5, 100, 35, '%'], ['soft', 'Softness', 0, 100, 40, '%']],
    g: `vec2 d=(u-vec2(P[0]/100.,1.-P[1]/100.))*vec2(R.x/R.y,1.);float k=smoothstep(P[2]/100.,P[2]/100.*(1.-P[3]/100.),length(d));vec4 c=S(u);return vec4(c.rgb*(.12+k*1.1),c.a);` },
  sparkle: { n: 'Sparkles', cat: 'Light', ps: [['n', 'How many', 10, 300, 80, '%'], ['size', 'Size', 1, 30, 8, 'px']], col: [['col', 'Color', '#fff6d8ff']], mix: 0,
    g: `vec4 c=S(u);vec2 g=u*R/40.;vec2 id=floor(g);vec2 f=fract(g)-.5;float h=hs(id);float on=step(1.-P[0]/400.,h)*max(0.,sin(TM*4.+h*30.));vec2 q=f*40./P[1];float s=max(0.,1.-abs(q.x)*abs(q.y)*8.-length(q)*.6);c.rgb+=C0*s*on*A*2.;return c;` },
  prism: { n: 'Prism', cat: 'Light', ps: [['spread', 'Spread', 0, 300, 100, '%']], mix: 0,
    g: `vec3 s=vec3(0.);for(int i=0;i<6;i++){float f=float(i)/5.;vec3 w=clamp(abs(fract(f+vec3(0.,.333,.667))*6.-3.)-1.,0.,1.);s+=S(u+(u-.5)*(f-.5)*.04*A*P[0]/100.).rgb*w;}return vec4(s/3.,S(u).a);` },
  lightrays: { n: 'Light streaks', cat: 'Light', ps: [['len', 'Length', 0, 200, 80, 'px']], mix: 0,
    g: `vec4 c=S(u);vec3 s=vec3(0.);for(int i=1;i<16;i++){float o=float(i)/15.*P[0]/R.x;s+=max(S(u+vec2(o,0.)).rgb-.7,0.)+max(S(u-vec2(o,0.)).rgb-.7,0.);}return vec4(c.rgb+s*.25*A,c.a);` },
  // ---------- distort ----------
  twirl: { n: 'Twirl', cat: 'Distort', amin: -100, ps: [['r', 'Size', 5, 150, 60, '%'], ['ang', 'Turns', 0, 720, 180, '°']], mix: 0,
    g: `vec2 d=(u-.5)*vec2(R.x/R.y,1.);float r=length(d);float k=max(0.,1.-r/(P[0]/100.));float a=k*k*P[1]*.01745*A;d=mat2(cos(a),-sin(a),sin(a),cos(a))*d;return S(d/vec2(R.x/R.y,1.)+.5);` },
  ripple: { n: 'Ripple', cat: 'Distort', ps: [['n', 'Rings', 1, 80, 24], ['h', 'Height', 0, 300, 100, '%'], ['cx', 'Center X', 0, 100, 50, '%'], ['cy', 'Center Y', 0, 100, 50, '%']], mix: 0,
    g: `vec2 cc=vec2(P[2]/100.,1.-P[3]/100.);vec2 d=u-cc;float r=length(d*vec2(R.x/R.y,1.));float w=sin(r*P[0]-TM*6.)*.01*A*P[1]/100.;return S(u+normalize(d+1e-5)*w);` },
  kaleido: { n: 'Kaleidoscope', cat: 'Distort', ps: [['n', 'Pieces', 2, 24, 6], ['spin', 'Turn', 0, 360, 0, '°']],
    g: `vec2 d=(u-.5)*vec2(R.x/R.y,1.);float a=atan(d.y,d.x)+P[1]*.01745+TM*.2;float s=6.28318/P[0];a=mod(a,s);a=abs(a-s*.5);vec2 q=vec2(cos(a),sin(a))*length(d);return S(q/vec2(R.x/R.y,1.)+.5);` },
  tile: { n: 'Tile', cat: 'Distort', ps: [['n', 'Copies across', 1, 12, 3]], ch: [['flip', 'Mirror the copies', [[0, 'No'], [1, 'Yes']], 1]],
    g: `vec2 q=u*P[0];vec2 f=fract(q);if(P[1]>.5){vec2 m=mod(floor(q),2.);f=mix(f,1.-f,m);}return S(f);` },
  brokenglass: { n: 'Broken glass', cat: 'Distort', ps: [['n', 'Pieces', 3, 40, 12], ['shift', 'Shift', 0, 300, 100, '%']], mix: 0,
    g: `vec2 g=u*P[0];vec2 id=floor(g);float md=9.;vec2 best=vec2(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 c=id+vec2(i,j);vec2 p=c+vec2(hs(c),hs(c+5.));float d=length(g-p);if(d<md){md=d;best=c;}}vec2 o=(vec2(hs(best+2.),hs(best+9.))-.5)*.05*A*P[1]/100.;vec4 c=S(u+o);return c;` },
  heathaze: { n: 'Heat haze', cat: 'Distort', ps: [['h', 'Strength', 0, 300, 100, '%']], mix: 0,
    g: `vec2 o=vec2(sin(u.y*60.+TM*5.)+sin(u.y*23.-TM*3.),cos(u.x*40.+TM*4.))*.0025*A*P[0]/100.;return S(u+o);` },
  liquid: { n: 'Liquid', cat: 'Distort', ps: [['size', 'Wave size', 1, 30, 6], ['h', 'Strength', 0, 300, 100, '%']], mix: 0,
    g: `vec2 q=u*P[0];vec2 o=vec2(sin(q.y+TM*1.3+sin(q.x*.7+TM)),cos(q.x+TM*1.1+cos(q.y*.8-TM)))*.015*A*P[1]/100.;return S(u+o);` },
  polar: { n: 'Polar', cat: 'Distort', ch: [['inv', 'Way', [[0, 'Round'], [1, 'Unrolled']], 0]],
    g: `vec2 d=u-.5;if(P[0]<.5){float a=atan(d.y,d.x)/6.28318+.5;float r=length(d)*2.;return S(vec2(a,r));}float a=u.x*6.28318;vec2 q=vec2(cos(a),sin(a))*u.y*.5+.5;return S(q);` },
  barrel: { n: 'Barrel', cat: 'Distort', amin: -100, ps: [['k', 'Bend', 0, 200, 60, '%']], mix: 0,
    g: `vec2 d=u-.5;float r2=dot(d,d);vec2 q=.5+d*(1.+r2*P[0]/100.*A);if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return vec4(0.);return S(q);` },
  jelly: { n: 'Jelly wobble', cat: 'Distort', ps: [['h', 'Wobble', 0, 300, 100, '%'], ['speed', 'Speed', 0, 30, 8]], mix: 0,
    g: `float k=sin(TM*P[1])*.04*A*P[0]/100.;vec2 d=u-vec2(.5,0.);d.x*=1.+k*u.y*2.;d.y*=1.-k*.8;return S(d+vec2(.5,0.));` },
  glassblocks: { n: 'Glass blocks', cat: 'Distort', ps: [['n', 'Blocks across', 2, 60, 12]], mix: 0,
    g: `vec2 n=vec2(P[0],P[0]*R.y/R.x);vec2 f=fract(u*n)-.5;return S(u+f*.06*A/n*4.);` },
  zigzag: { n: 'Zigzag', cat: 'Distort', ps: [['n', 'Zigzags', 1, 60, 12], ['h', 'Height', 0, 300, 100, '%']], mix: 0,
    g: `float z=abs(fract(u.y*P[0]+TM*.5)-.5)*2.-.5;return S(u+vec2(z*.03*A*P[1]/100.,0.));` },
  underwater: { n: 'Underwater', cat: 'Distort', ps: [['h', 'Strength', 0, 200, 100, '%']], mix: 0,
    g: `vec2 o=vec2(sin(u.y*18.+TM*2.),cos(u.x*14.+TM*1.6))*.006*A*P[0]/100.;vec4 c=S(u+o);float ca=pow(max(0.,sin((u.x+u.y*.4)*30.+TM*3.)*sin(u.y*25.-TM*2.)),6.);c.rgb=mix(c.rgb,c.rgb*vec3(.6,.9,1.05)+vec3(0.,.05,.1),.6*min(A,1.))+ca*.25*A;return c;` },
  stretch: { n: 'Stretch', cat: 'Distort', amin: -100, ps: [['k', 'Stretch', 0, 200, 50, '%']], ch: [['dir', 'Direction', [[0, 'Sideways'], [1, 'Up and down']], 0]], mix: 0,
    g: `vec2 d=u-.5;float s=1./(1.+P[0]/100.*A);if(P[1]<.5)d.x*=s;else d.y*=s;return S(d+.5);` },
  mirrortile: { n: 'Mirror room', cat: 'Distort', ps: [['zoom', 'Zoom', 20, 100, 50, '%']],
    g: `vec2 q=(u-.5)/(P[0]/100.)+.5;q=abs(mod(q-1.,2.)-1.);return S(q);` },
  shiftrows: { n: 'Slide rows', cat: 'Distort', ps: [['n', 'Rows', 2, 40, 8], ['speed', 'Speed', 0, 5, 1, '', 2]], mix: 0,
    g: `float r=floor(u.y*P[0]);float dir=mod(r,2.)*2.-1.;return S(vec2(fract(u.x+dir*TM*.1*P[1]*A),u.y));` },
  // ---------- stylize ----------
  comic: { n: 'Comic', cat: 'Stylize', ps: [['levels', 'Color steps', 2, 10, 4], ['ink', 'Ink lines', 0, 300, 100, '%']],
    g: `vec2 e=1.5/R;float gx=lu(S(u+vec2(e.x,0.)).rgb)-lu(S(u-vec2(e.x,0.)).rgb);float gy=lu(S(u+vec2(0.,e.y)).rgb)-lu(S(u-vec2(0.,e.y)).rgb);float ed=clamp(length(vec2(gx,gy))*5.*P[1]/100.,0.,1.);vec4 c=S(u);vec3 k=floor(c.rgb*P[0]+.5)/P[0];k=mix(k,k*1.2,.3);return vec4(k*(1.-ed),c.a);` },
  oilpaint: { n: 'Oil paint', cat: 'Stylize', ps: [['r', 'Brush size', 1, 8, 4, 'px']],
    g: `vec3 m[4];vec3 s[4];for(int k=0;k<4;k++){m[k]=vec3(0.);s[k]=vec3(0.);}for(int i=-4;i<=4;i++)for(int j=-4;j<=4;j++){vec3 c=S(u+vec2(float(i),float(j))*P[0]/4./R).rgb;int q=(i<=0?0:1)+(j<=0?0:2);if(q==0){m[0]+=c;s[0]+=c*c;}else if(q==1){m[1]+=c;s[1]+=c*c;}else if(q==2){m[2]+=c;s[2]+=c*c;}else{m[3]+=c;s[3]+=c*c;}}vec3 best=vec3(0.);float bv=1e9;for(int k=0;k<4;k++){vec3 mm=m[k]/25.;vec3 v=abs(s[k]/25.-mm*mm);float vv=v.r+v.g+v.b;if(vv<bv){bv=vv;best=mm;}}return vec4(best,S(u).a);` },
  hexmosaic: { n: 'Hex mosaic', cat: 'Stylize', ps: [['size', 'Size', 3, 100, 20, 'px']],
    g: `vec2 p=u*R/P[0];vec2 r=vec2(1.,1.732);vec2 h=r*.5;vec2 a=mod(p,r)-h;vec2 b=mod(p-h,r)-h;vec2 g=dot(a,a)<dot(b,b)?p-a:p-b;return S(g*P[0]/R);` },
  crosshatch: { n: 'Crosshatch', cat: 'Stylize', ps: [['gap', 'Line gap', 3, 20, 8, 'px']],
    g: `float l=lu(S(u).rgb);vec2 p=u*R;float g=P[0];float k=1.;if(l<.8&&mod(p.x+p.y,g)<1.2)k=0.;if(l<.6&&mod(p.x-p.y,g)<1.2)k=0.;if(l<.4&&mod(p.x+p.y-g*.5,g)<1.2)k=0.;if(l<.2&&mod(p.x-p.y-g*.5,g)<1.2)k=0.;return vec4(vec3(k)*vec3(.97,.95,.9),S(u).a);` },
  emboss: { n: 'Emboss', cat: 'Stylize', ps: [['depth', 'Depth', 0, 400, 100, '%']],
    g: `vec2 e=1.5/R;float d=lu(S(u+e).rgb)-lu(S(u-e).rgb);return vec4(vec3(.5+d*2.*P[0]/100.),S(u).a);` },
  pencil: { n: 'Pencil', cat: 'Stylize', ps: [['dark', 'Darkness', 20, 300, 100, '%']],
    g: `vec2 e=1./R;float l=lu(S(u).rgb);float bl=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++)bl+=lu(S(u+vec2(float(i),float(j))*e*2.).rgb);bl/=25.;float d=clamp(l/(bl+.02),0.,1.);d=pow(d,P[0]/40.);float gr=hs(u*R*.5)*.06;return vec4(vec3(d-gr)*vec3(.98,.97,.94),S(u).a);` },
  watercolor: { n: 'Watercolor', cat: 'Stylize', ps: [['r', 'Bleed', 1, 12, 5, 'px']],
    g: `vec2 o=vec2(hs(floor(u*R/3.))-.5,hs(floor(u*R/3.)+4.)-.5)*P[0]/R*2.;vec3 c=S(u+o).rgb;c=floor(c*6.+.5)/6.;float paper=.92+.08*hs(floor(u*R/2.));vec2 e=1.5/R;float ed=abs(lu(S(u+vec2(e.x,0.)).rgb)-lu(S(u).rgb))*3.;return vec4(mix(c,vec3(1.),.15)*paper*(1.-ed*.4),S(u).a);` },
  cartoon: { n: 'Cartoon', cat: 'Stylize', ps: [['levels', 'Color steps', 2, 12, 5]],
    g: `vec3 s=vec3(0.);for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++)s+=S(u+vec2(float(i),float(j))*1.5/R).rgb;s/=25.;vec3 k=floor(s*P[0]+.5)/P[0];vec2 e=1.2/R;float gx=lu(S(u+vec2(e.x,0.)).rgb)-lu(S(u-vec2(e.x,0.)).rgb);float gy=lu(S(u+vec2(0.,e.y)).rgb)-lu(S(u-vec2(0.,e.y)).rgb);float ed=step(.12,length(vec2(gx,gy)));return vec4(k*(1.-ed)*1.1,S(u).a);` },
  dotpaint: { n: 'Dot painting', cat: 'Stylize', ps: [['size', 'Dot size', 3, 40, 10, 'px']],
    g: `vec2 g=u*R/P[0];vec2 id=floor(g);vec2 f=fract(g)-.5;vec3 c=S((id+.5)*P[0]/R).rgb;float d=smoothstep(.48,.4,length(f+(vec2(hs(id),hs(id+3.))-.5)*.15));return vec4(mix(vec3(.96,.94,.9),c,d),S(u).a);` },
  stainedglass: { n: 'Stained glass', cat: 'Stylize', ps: [['size', 'Piece size', 5, 120, 30, 'px']],
    g: `vec2 g=u*R/P[0];vec2 id=floor(g);float md=9.,md2=9.;vec2 best=vec2(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 c=id+vec2(i,j);vec2 p=c+vec2(hs(c),hs(c+7.));float d=length(g-p);if(d<md){md2=md;md=d;best=p;}else if(d<md2)md2=d;}vec3 c=S(best*P[0]/R).rgb*1.15;float edge=smoothstep(.04,.1,md2-md);return vec4(c*edge,S(u).a);` },
  lowpoly: { n: 'Low poly', cat: 'Stylize', ps: [['size', 'Triangle size', 5, 120, 28, 'px']],
    g: `vec2 g=u*R/P[0];vec2 id=floor(g);vec2 f=fract(g);vec2 c=f.x>f.y?id+vec2(.66,.33):id+vec2(.33,.66);return S(c*P[0]/R);` },
  smear: { n: 'Pixel smear', cat: 'Stylize', ps: [['th', 'Smear from brightness', 0, 100, 60, '%'], ['len', 'Length', 0, 300, 80, 'px']], mix: 0,
    g: `vec4 c=S(u);for(int i=1;i<24;i++){vec4 q=S(u+vec2(0.,float(i)/23.*P[1]*A/R.y));if(lu(q.rgb)>P[0]/100.)c=max(c,q);}return c;` },
  ascii: { n: 'Text blocks', cat: 'Stylize', ps: [['size', 'Block size', 4, 30, 9, 'px']],
    g: `vec2 g=u*R/P[0];vec2 id=floor(g);vec2 f=fract(g);vec3 c=S((id+.5)*P[0]/R).rgb;float l=lu(c);float k=0.;if(l>.2)k=step(abs(f.x-.5),.1)*step(abs(f.y-.5),.35);if(l>.45)k=max(k,step(abs(f.y-.5),.1)*step(abs(f.x-.5),.35));if(l>.7)k=max(k,step(abs(f.x-f.y),.12)*step(.15,f.x)*step(f.x,.85));if(l>.85)k=1.-step(.42,max(abs(f.x-.5),abs(f.y-.5)));return vec4(c*k*1.3,S(u).a);` },
  // ---------- color ----------
  duotone: { n: 'Duotone', cat: 'Color', col: [['c1', 'Shadows', '#1b1464ff'], ['c2', 'Highlights', '#ffcf3fff']],
    g: `vec4 c=S(u);return vec4(mix(C0,C1,smoothstep(0.,1.,lu(c.rgb))),c.a);` },
  thermal: { n: 'Thermal', cat: 'Color', g: `vec4 c=S(u);float l=lu(c.rgb);vec3 k=l<.25?mix(vec3(0.,0.,.3),vec3(.4,0.,.7),l*4.):l<.5?mix(vec3(.4,0.,.7),vec3(1.,.1,.1),(l-.25)*4.):l<.75?mix(vec3(1.,.1,.1),vec3(1.,.8,0.),(l-.5)*4.):mix(vec3(1.,.8,0.),vec3(1.),(l-.75)*4.);return vec4(k,c.a);` },
  nightvision: { n: 'Night vision', cat: 'Color', g: `vec4 c=S(u);float l=lu(c.rgb)*1.6+(hs(u*R+fract(TM*9.)*50.)-.5)*.15;float v=1.-smoothstep(.3,.75,length(u-.5));return vec4(vec3(.1,1.,.2)*l*v*(.9+.1*sin(u.y*R.y*1.2)),c.a);` },
  xray: { n: 'X-ray', cat: 'Color', g: `vec4 c=S(u);float l=1.-lu(c.rgb);return vec4(vec3(l*.8,l*.95,l*1.1),c.a);` },
  infrared: { n: 'Infrared', cat: 'Color', g: `vec4 c=S(u);float g=c.g;return vec4(vec3(min(1.,g*1.4+c.r*.3),c.r*.6+g*.2,c.b*.6+g*.5),c.a);` },
  colorpop: { n: 'Color pop', cat: 'Color', ps: [['hue', 'Keep color', 0, 360, 0, '°'], ['range', 'Range', 5, 120, 30, '°']],
    g: `vec4 c=S(u);vec3 k=c.rgb;float mx=max(k.r,max(k.g,k.b)),mn=min(k.r,min(k.g,k.b));float d=mx-mn;float h=0.;if(d>1e-4){if(mx==k.r)h=mod((k.g-k.b)/d,6.);else if(mx==k.g)h=(k.b-k.r)/d+2.;else h=(k.r-k.g)/d+4.;}h*=60.;float dh=abs(mod(h-P[0]+180.,360.)-180.);float keep=smoothstep(P[1],P[1]*.6,dh)*step(.08,d);return vec4(mix(vec3(lu(k)),k,keep),c.a);` },
  rainbowshift: { n: 'Rainbow shift', cat: 'Color', ps: [['speed', 'Speed', 0, 5, 1, '', 2]],
    g: `vec4 c=S(u);float a=TM*P[0]*2.+u.x*3.;float cs=cos(a),sn=sin(a);mat3 m=mat3(.299+.701*cs+.168*sn,.299-.299*cs-.328*sn,.299-.3*cs+1.25*sn,.587-.587*cs+.33*sn,.587+.413*cs+.035*sn,.587-.588*cs-1.05*sn,.114-.114*cs-.497*sn,.114-.114*cs+.292*sn,.114+.886*cs-.203*sn);return vec4(clamp(m*c.rgb,0.,1.),c.a);` },
  solarize: { n: 'Solarize', cat: 'Color', ps: [['th', 'Turn point', 0, 100, 50, '%']], g: `vec4 c=S(u);vec3 k=c.rgb;k=mix(k,1.-k,step(P[0]/100.,k));return vec4(k,c.a);` },
  channelswap: { n: 'Channel swap', cat: 'Color', ch: [['m', 'Swap', [[0, 'Red and blue'], [1, 'Red and green'], [2, 'Green and blue'], [3, 'Turn round']], 0]],
    g: `vec4 c=S(u);vec3 k=P[0]<.5?c.bgr:P[0]<1.5?c.grb:P[0]<2.5?c.rbg:c.gbr;return vec4(k,c.a);` },
  ink: { n: 'Ink', cat: 'Color', ps: [['th', 'Cut', 0, 100, 50, '%'], ['soft', 'Softness', 0, 50, 5, '%']], col: [['c1', 'Ink', '#111111ff'], ['c2', 'Paper', '#f4efe4ff']],
    g: `vec4 c=S(u);float k=smoothstep(P[0]/100.-P[1]/100.,P[0]/100.+P[1]/100.+.001,lu(c.rgb));return vec4(mix(C0,C1,k),c.a);` },
  colorwash: { n: 'Color wash', cat: 'Color', col: [['col', 'Color', '#ff6a3dff']], ch: [['m', 'Blend', [[0, 'Soft light'], [1, 'Multiply'], [2, 'Screen'], [3, 'Color']], 0]],
    g: `vec4 c=S(u);vec3 b=c.rgb,s=C0;vec3 k=P[0]<.5?mix(2.*b*s+b*b*(1.-2.*s),sqrt(b)*(2.*s-1.)+2.*b*(1.-s),step(.5,s)):P[0]<1.5?b*s:P[0]<2.5?1.-(1.-b)*(1.-s):s*(lu(b)/max(lu(s),.01));return vec4(clamp(k,0.,1.),c.a);` },
  gradientmap: { n: 'Gradient map', cat: 'Color', col: [['c1', 'Dark', '#2a0845ff'], ['c2', 'Light', '#fdc830ff']], ch: [['mid', 'Middle', [[0, 'Pink'], [1, 'Teal'], [2, 'Orange'], [3, 'None']], 0]],
    g: `vec4 c=S(u);float l=lu(c.rgb);vec3 m=P[0]<.5?vec3(.95,.3,.55):P[0]<1.5?vec3(.1,.7,.7):P[0]<2.5?vec3(1.,.5,.1):mix(C0,C1,.5);vec3 k=l<.5?mix(C0,m,l*2.):mix(m,C1,l*2.-1.);return vec4(k,c.a);` },
  vibrance: { n: 'Vibrance', cat: 'Color', amin: -100, ps: [['k', 'Strength', 0, 300, 100, '%']], mix: 0,
    g: `vec4 c=S(u);float mx=max(c.r,max(c.g,c.b));float avg=(c.r+c.g+c.b)/3.;float amt=(mx-avg)*-3.*A*P[0]/100.;return vec4(clamp(mix(vec3(mx),c.rgb,1.-amt),0.,1.),c.a);` },
  bleachbypass: { n: 'Silver', cat: 'Color', g: `vec4 c=S(u);float l=lu(c.rgb);vec3 b=vec3(l);vec3 m=mix(2.*b*c.rgb,1.-2.*(1.-b)*(1.-c.rgb),step(.5,l));return vec4(mix(c.rgb,m,.7)*1.05,c.a);` },
  crossprocess: { n: 'Cross process', cat: 'Color', g: `vec4 c=S(u);vec3 k=c.rgb;k.r=smoothstep(.05,.95,k.r);k.g=smoothstep(-.05,1.05,k.g)*1.05;k.b=k.b*.7+.12;return vec4(k,c.a);` },
  // ---------- retro ----------
  crt: { n: 'CRT screen', cat: 'Retro', ps: [['bend', 'Bend', 0, 200, 100, '%'], ['lines', 'Scan lines', 0, 200, 100, '%']], mix: 0,
    g: `vec2 d=u-.5;float r2=dot(d,d);vec2 q=.5+d*(1.+r2*.25*A*P[0]/100.);if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return vec4(0.,0.,0.,1.);vec4 c=S(q);float m=mod(q.x*R.x,3.);vec3 mask=m<1.?vec3(1.,.75,.75):m<2.?vec3(.75,1.,.75):vec3(.75,.75,1.);c.rgb*=mix(vec3(1.),mask,.5*A);c.rgb*=1.-.25*A*P[1]/100.*step(.5,fract(q.y*R.y*.5));c.rgb*=1.-r2*1.2*A;return c;` },
  dither: { n: 'Dither', cat: 'Retro', ps: [['levels', 'Color steps', 2, 8, 2], ['size', 'Pixel size', 1, 8, 2, 'px']],
    g: `vec2 p=floor(u*R/P[1]);float b=mod(p.x,2.)*2.+mod(p.y,2.);float b2=mod(floor(p.x/2.),2.)*2.+mod(floor(p.y/2.),2.);float th=(b*4.+b2)/16.-.5;vec3 c=S((p+.5)*P[1]/R).rgb;float n=P[0]-1.;return vec4(floor(c*n+th+.5)/n,S(u).a);` },
  pixelart: { n: 'Pixel art', cat: 'Retro', ps: [['size', 'Pixel size', 2, 40, 8, 'px'], ['levels', 'Color steps', 2, 16, 5]],
    g: `vec2 p=(floor(u*R/P[0])+.5)*P[0]/R;vec3 c=S(p).rgb;c=floor(c*(P[1]-1.)+.5)/(P[1]-1.);return vec4(c,S(u).a);` },
  handheld: { n: 'Handheld screen', cat: 'Retro', ps: [['size', 'Pixel size', 1, 12, 3, 'px']],
    g: `vec2 p=(floor(u*R/P[0])+.5)*P[0]/R;float l=lu(S(p).rgb);vec3 k=l<.25?vec3(.06,.22,.06):l<.5?vec3(.19,.38,.19):l<.75?vec3(.55,.67,.06):vec3(.61,.74,.06);return vec4(k,S(u).a);` },
  fadedphoto: { n: 'Faded photo', cat: 'Retro', g: `vec4 c=S(u);vec3 k=c.rgb*.8+.12;k=mix(k,vec3(lu(k)),.35);k*=vec3(1.05,.98,.85);float v=1.-smoothstep(.4,.9,length(u-.5));return vec4(k*(.8+.2*v)+(hs(u*R)-.5)*.04,c.a);` },
  burntfilm: { n: 'Burnt edges', cat: 'Retro', ps: [['size', 'Burn size', 0, 100, 40, '%']],
    g: `vec4 c=S(u);vec2 d=abs(u-.5)*2.;float e=max(d.x,d.y);float n=hs(floor(u*R/6.)+floor(TM*6.))*.15;float b=smoothstep(1.-P[0]/100.*.4,1.,e+n);vec3 k=mix(c.rgb,vec3(1.,.45,.05),smoothstep(0.,.5,b));k=mix(k,vec3(0.),smoothstep(.5,1.,b));return vec4(k,c.a);` },
  vcr: { n: 'Tape', cat: 'Retro', ps: [['noise', 'Noise', 0, 200, 100, '%']],
    g: `vec2 q=u;float band=smoothstep(.0,.02,abs(fract(u.y-TM*.12)-.5)-.47);q.x+=(1.-band)*.02*hs(vec2(floor(u.y*R.y),TM));vec4 c=S(q);c.r=S(q+vec2(.004,0.)).r;c.b=S(q-vec2(.004,0.)).b;c.rgb=mix(vec3(lu(c.rgb)),c.rgb,.7);c.rgb+=(hs(u*R+TM*60.)-.5)*.12*P[0]/100.;c.rgb+=(1.-band)*.15;return c;` },
  sixties: { n: 'Super 8', cat: 'Retro', g: `vec2 q=u+vec2(0.,(hs(vec2(floor(TM*18.),1.))-.5)*.004);vec4 c=S(q);vec3 k=mix(c.rgb,vec3(lu(c.rgb)),.25)*vec3(1.08,1.,.82)+.04;k*=.92+.08*hs(vec2(floor(TM*18.),3.));float v=1.-smoothstep(.35,.85,length((u-.5)*vec2(1.,.8)));return vec4(k*(.6+.4*v)+(hs(u*R+TM*40.)-.5)*.1,c.a);` },
  // ---------- motion ----------
  breathe: { n: 'Breathe', cat: 'Motion', ps: [['size', 'Size', 0, 50, 6, '%'], ['speed', 'Speed', 0, 10, 1.5, '', 2]], mix: 0,
    g: `float s=1.+(.5+.5*sin(TM*P[1]*6.28))*P[0]/100.*A;return S((u-.5)/s+.5);` },
  swing: { n: 'Swing', cat: 'Motion', ps: [['ang', 'Angle', 0, 45, 6, '°'], ['speed', 'Speed', 0, 10, 1, '', 2]], mix: 0,
    g: `float a=sin(TM*P[1]*6.28)*P[0]*.01745*A;vec2 d=(u-.5)*vec2(R.x/R.y,1.);d=mat2(cos(a),-sin(a),sin(a),cos(a))*d;return S(d/vec2(R.x/R.y,1.)+.5);` },
  drift: { n: 'Slow pan', cat: 'Motion', ps: [['zoom', 'Zoom', 0, 50, 10, '%'], ['ang', 'Direction', 0, 360, 0, '°']], mix: 0,
    g: `float z=1.+P[0]/100.*A;vec2 dir=vec2(cos(P[1]*.01745),sin(P[1]*.01745));vec2 o=dir*(fract(TM*.05)-.5)*(1.-1./z)*.9;return S((u-.5)/z+.5+o);` },
  earthquake: { n: 'Earthquake', cat: 'Motion', ps: [['size', 'Strength', 0, 300, 100, '%']], mix: 0,
    g: `float t=floor(TM*30.);vec2 o=(vec2(hs(vec2(t,1.)),hs(vec2(t,2.)))-.5)*.04*A*P[0]/100.;vec4 c=S(u+o);c.r=S(u+o*1.6).r;c.b=S(u+o*.4).b;return c;` },
  flicker: { n: 'Flicker', cat: 'Motion', ps: [['rate', 'Speed', 1, 30, 12]], mix: 0,
    g: `vec4 c=S(u);float f=hs(vec2(floor(TM*P[0]),5.));c.rgb*=1.-A*.5*step(.6,f)*f;return c;` },
  beatpulse: { n: 'Beat pulse', cat: 'Motion', ps: [['bpm', 'Beats per minute', 40, 220, 120], ['zoom', 'Zoom punch', 0, 30, 4, '%']], mix: 0,
    g: `float b=fract(TM*P[0]/60.);float k=exp(-b*8.)*A;vec4 c=S((u-.5)/(1.+k*P[1]/100.)+.5);c.rgb*=1.+k*.35;return c;` },
  zoomloop: { n: 'Endless zoom', cat: 'Motion', ps: [['speed', 'Speed', 0, 4, .5, '', 2]], mix: 0,
    g: `float f=fract(TM*P[0]*.3);float s=pow(2.,f);vec2 q=(u-.5)/s+.5;vec2 q2=(u-.5)/(s*.5)+.5;vec4 a=S(q),b=S(clamp(q2,0.,1.));float m=step(.25,abs(q.x-.5))+step(.25,abs(q.y-.5));return mix(S(u),mix(b,a,clamp(m,0.,1.)*0.+1.)*(1.-f*0.)+0.*b,min(A,1.));` },
  // ---------- overlay ----------
  rain: { n: 'Rain', cat: 'Overlay', ps: [['n', 'How much', 10, 300, 100, '%'], ['ang', 'Slant', -45, 45, 10, '°']], mix: 0,
    g: `vec4 c=S(u);vec2 p=u*R/R.y;p.x+=p.y*tan(P[1]*.01745);vec2 g=vec2(p.x*120.,p.y*3.+TM*6.);vec2 id=floor(g);float h=hs(vec2(id.x,1.));float d=fract(g.y+h*10.);float on=step(1.-P[0]/600.,hs(vec2(id.x,floor(g.y+h*10.))));float k=on*smoothstep(.0,.1,d)*smoothstep(.35,.1,d)*smoothstep(.5,.2,abs(fract(g.x)-.5));c.rgb=mix(c.rgb,vec3(.85,.9,1.),k*.6*A);return c;` },
  snow: { n: 'Snow', cat: 'Overlay', ps: [['n', 'How much', 10, 300, 100, '%'], ['size', 'Flake size', 1, 10, 3, 'px']], mix: 0,
    g: `vec4 c=S(u);float s=0.;for(int l=0;l<3;l++){float L=float(l);vec2 g=u*R/(30.+L*25.);g.y+=TM*(1.+L*.6);g.x+=sin(TM*.7+g.y*.3+L)*.5;vec2 id=floor(g);vec2 f=fract(g)-.5;float h=hs(id+L*13.);if(h<P[0]/300.)s+=smoothstep(P[1]/(30.+L*25.),0.,length(f-(vec2(hs(id+2.),hs(id+5.))-.5)*.6));}c.rgb=mix(c.rgb,vec3(1.),clamp(s,0.,1.)*A);return c;` },
  bubbles: { n: 'Bubbles', cat: 'Overlay', ps: [['n', 'How many', 10, 300, 100, '%']], mix: 0,
    g: `vec4 c=S(u);vec2 g=u*R/60.;g.y-=TM*.8;vec2 id=floor(g);vec2 f=fract(g)-.5;f.x+=sin(TM+id.y)*.15;float h=hs(id);float r=.15+.2*hs(id+3.);float d=length(f);float k=step(1.-P[0]/300.,h)*(smoothstep(r,r-.04,d)-smoothstep(r-.04,r-.1,d)+smoothstep(.07,0.,length(f-vec2(-.35,.35)*r)));c.rgb=mix(c.rgb,vec3(.9,.97,1.),clamp(k,0.,1.)*.7*A);return c;` },
  starfield: { n: 'Star field', cat: 'Overlay', ps: [['speed', 'Speed', 0, 5, 1, '', 2]], mix: 0,
    g: `vec4 c=S(u);vec2 d=(u-.5)*vec2(R.x/R.y,1.);float s=0.;for(int l=0;l<4;l++){float z=fract(TM*.1*P[0]+float(l)*.25);vec2 g=d/(z+.05)*6.;vec2 id=floor(g);vec2 f=fract(g)-.5;float h=hs(id+float(l)*7.);s+=step(.93,h)*smoothstep(.08,0.,length(f))*z*2.;}c.rgb+=s*A;return c;` },
  confetti: { n: 'Confetti', cat: 'Overlay', ps: [['n', 'How much', 10, 300, 100, '%']], mix: 0,
    g: `vec4 c=S(u);vec2 g=u*R/26.;g.y+=TM*3.;vec2 id=floor(g);vec2 f=fract(g)-.5;float h=hs(id);float a=TM*3.+h*6.;f=mat2(cos(a),-sin(a),sin(a),cos(a))*f;float k=step(1.-P[0]/500.,h)*step(abs(f.x),.25)*step(abs(f.y),.12);vec3 col=clamp(abs(fract(h*7.+vec3(0.,.33,.67))*6.-3.)-1.,0.,1.);c.rgb=mix(c.rgb,col,k*A);return c;` },
  speedlines: { n: 'Speed lines', cat: 'Overlay', ps: [['n', 'How many', 10, 300, 100, '%'], ['hole', 'Clear middle', 0, 90, 40, '%']], col: [['col', 'Color', '#ffffffff']], mix: 0,
    g: `vec4 c=S(u);vec2 d=(u-.5)*vec2(R.x/R.y,1.);float a=atan(d.y,d.x);float id=floor(a*80./6.28318);float h=hs(vec2(id,floor(TM*12.)));float w=fract(a*80./6.28318);float k=step(1.-P[0]/300.,h)*smoothstep(.5,.2,abs(w-.5))*smoothstep(P[1]/100.*.6,P[1]/100.*.6+.25,length(d));c.rgb=mix(c.rgb,C0,k*A);return c;` },
  fog: { n: 'Fog', cat: 'Overlay', ps: [['n', 'Thickness', 0, 200, 70, '%']], col: [['col', 'Color', '#dfe6ecff']], mix: 0,
    g: `vec4 c=S(u);vec2 p=u*vec2(3.,2.)+vec2(TM*.05,0.);float n=0.;float a=.5;for(int i=0;i<5;i++){vec2 i0=floor(p);vec2 f=fract(p);f=f*f*(3.-2.*f);float v=mix(mix(hs(i0),hs(i0+vec2(1.,0.)),f.x),mix(hs(i0+vec2(0.,1.)),hs(i0+1.),f.x),f.y);n+=v*a;p*=2.;a*=.5;}c.rgb=mix(c.rgb,C0,clamp(n*P[0]/100.*A*(1.2-u.y*.6),0.,1.));return c;` },
  border: { n: 'Border', cat: 'Overlay', ps: [['w', 'Width', 0, 30, 4, '%'], ['round', 'Round corners', 0, 50, 0, '%']], col: [['col', 'Color', '#ffffffff']], mix: 0,
    g: `vec4 c=S(u);vec2 p=abs(u-.5)*R;vec2 h=R*.5-R.y*P[0]/100.;float r=R.y*P[1]/100.;vec2 q=p-h+r;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-r;return mix(c,vec4(C0,1.),step(0.,d)*min(A,1.));` },
  grid: { n: 'Grid', cat: 'Overlay', ps: [['n', 'Lines across', 2, 60, 12], ['w', 'Line width', .5, 6, 1, 'px', 1]], col: [['col', 'Color', '#ffffff80']], mix: 0,
    g: `vec4 c=S(u);float cell=R.x/P[0];vec2 f=fract(u*R/cell)*cell;float k=max(step(f.x,P[1]),step(f.y,P[1]));c.rgb=mix(c.rgb,C0,k*CA0*A);return c;` },
  vignettecol: { n: 'Color vignette', cat: 'Overlay', ps: [['size', 'Size', 0, 100, 50, '%']], col: [['col', 'Color', '#3b0a45ff']], mix: 0,
    g: `vec4 c=S(u);float d=length((u-.5)*vec2(1.,R.y/R.x)*1.4);c.rgb=mix(c.rgb,C0,smoothstep(1.-P[0]/100.*.7,1.1,d)*A);return c;` },
  hearts: { n: 'Floating hearts', cat: 'Overlay', ps: [['n', 'How many', 10, 300, 100, '%']], col: [['col', 'Color', '#ff4d7aff']], mix: 0,
    g: `vec4 c=S(u);vec2 g=u*R/70.;g.y-=TM*.6;vec2 id=floor(g);vec2 f=(fract(g)-.5)*2.2;f.x+=sin(TM*1.5+id.y)*.2;f.y-=.1;float h=hs(id);float k=f.x*f.x+pow(f.y-sqrt(abs(f.x))*.7,2.)-.25;float on=step(1.-P[0]/300.,h)*smoothstep(.05,-.05,k);c.rgb=mix(c.rgb,C0,on*A);return c;` },
  // ---------- cutout (works on pictures with see-through parts) ----------
  outline: { n: 'Outline', cat: 'Cutout', ps: [['w', 'Width', 1, 30, 6, 'px']], col: [['col', 'Color', '#ffffffff']], mix: 0,
    g: `vec4 c=S(u);float m=0.;for(int i=0;i<24;i++){float a=float(i)*.2618;m=max(m,S(u+vec2(cos(a),sin(a))*P[0]/R).a);}vec4 o=vec4(C0*m,m);vec4 r=c+o*(1.-c.a);return mix(c,r,min(A,1.));` },
  dropshadow: { n: 'Drop shadow', cat: 'Cutout', ps: [['dist', 'Distance', 0, 80, 14, 'px'], ['ang', 'Angle', 0, 360, 45, '°'], ['soft', 'Softness', 0, 30, 8, 'px']], col: [['col', 'Color', '#000000b0']], mix: 0,
    g: `vec4 c=S(u);vec2 o=vec2(cos(P[1]*.01745),-sin(P[1]*.01745))*P[0]/R;float m=0.;for(int i=0;i<16;i++){float f=float(i);float r=sqrt(f/16.);float a=f*2.39996;m+=S(u-o+vec2(cos(a),sin(a))*r*P[2]/R).a;}m/=16.;vec4 s=vec4(C0,1.)*m*.8*min(A,1.);return c+s*(1.-c.a);` },
  longshadow: { n: 'Long shadow', cat: 'Cutout', ps: [['len', 'Length', 0, 300, 80, 'px'], ['ang', 'Angle', 0, 360, 315, '°']], col: [['col', 'Color', '#00000090']], mix: 0,
    g: `vec4 c=S(u);vec2 d=vec2(cos(P[1]*.01745),-sin(P[1]*.01745))/R;float m=0.;for(int i=1;i<40;i++){m=max(m,S(u-d*float(i)/39.*P[0]).a);}vec4 s=vec4(C0,1.)*m*min(A,1.);return c+s*(1.-c.a);` },
  innerglow: { n: 'Edge glow', cat: 'Cutout', ps: [['w', 'Width', 1, 40, 10, 'px']], col: [['col', 'Color', '#4de1ffff']], mix: 0,
    g: `vec4 c=S(u);float m=0.;for(int i=0;i<24;i++){float f=float(i);float r=sqrt(f/24.);float a=f*2.39996;m+=S(u+vec2(cos(a),sin(a))*r*P[0]/R).a;}m/=24.;float glow=clamp(m-c.a*.0,0.,1.)*(1.-c.a);return c+vec4(C0,1.)*glow*min(A,1.);` }
};
// clean up two first drafts
FX2.zoomloop.g = `float f=fract(TM*P[0]*.3);float s=pow(2.,f);vec4 a=S((u-.5)/s+.5);return mix(S(u),a,min(A,1.));`;
FX2.zoomblur.g = `vec2 cc=vec2(P[1]/100.,1.-P[2]/100.);vec4 s=vec4(0.);for(int i=0;i<24;i++){float f=float(i)/23.;s+=S(cc+(u-cc)*(1.-f*P[0]/100.*.6*A));}return s/24.;`;
// the older effects get groups too
Object.assign(EFFECTS.rgb, { cat: 'Glitch' }); Object.assign(EFFECTS.glitch, { cat: 'Glitch' }); Object.assign(EFFECTS.vhs, { cat: 'Retro' }); Object.assign(EFFECTS.pixel, { cat: 'Stylize' });
Object.assign(EFFECTS.wave, { cat: 'Distort' }); Object.assign(EFFECTS.mirror, { cat: 'Distort' }); Object.assign(EFFECTS.film, { cat: 'Retro' }); Object.assign(EFFECTS.bulge, { cat: 'Distort' });
Object.assign(EFFECTS.poster, { cat: 'Stylize' }); Object.assign(EFFECTS.invert, { cat: 'Color' }); Object.assign(EFFECTS.edge, { cat: 'Stylize' }); Object.assign(EFFECTS.dots, { cat: 'Stylize' });
Object.assign(EFFECTS.shake, { cat: 'Motion' }); Object.assign(EFFECTS.zoom, { cat: 'Motion' }); Object.assign(EFFECTS.flash, { cat: 'Light' }); Object.assign(EFFECTS.strobe, { cat: 'Light' });
Object.assign(EFFECTS.blur, { cat: 'Blur' }); Object.assign(EFFECTS.leak, { cat: 'Light' });
for (const k in FX2) EFFECTS[k] = Object.assign({ gl2: 1 }, FX2[k]);
function fxOptions() { const o = []; for (const cat of FX_CATS) for (const k of Object.keys(EFFECTS).filter(k => (EFFECTS[k].cat || 'Light') === cat).sort((a, b) => EFFECTS[a].n.localeCompare(EFFECTS[b].n))) o.push({ v: k, l: EFFECTS[k].n, g: cat }); return o; }

/* ---------- the second GPU pass: runs the pack's effects one after another ---------- */
const G2 = { ok: null, progs: {} };
function g2Init() {
  if (G2.ok !== null) return G2.ok;
  const cv = document.createElement('canvas'); cv.width = cv.height = 4;
  const gl = cv.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false, alpha: true });
  if (!gl) return G2.ok = false;
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const mk = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  Object.assign(G2, { ok: true, gl, cv, buf: b, src: mk(), src2: mk(), ping: [mk(), mk()], fb: [gl.createFramebuffer(), gl.createFramebuffer()], fw: 0, fh: 0 });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G2.ok = null; G2.progs = {}; });
  return true;
}
const G2_HEAD = `precision highp float;varying vec2 v;uniform sampler2D T,T2;uniform vec2 R;uniform float A,TM,PR;uniform float P[8];uniform vec3 C0,C1;uniform float CA0,CA1;
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float lu(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec4 S(vec2 u){vec4 c=texture2D(T,clamp(u,0.,1.));return c.a>0.?vec4(c.rgb/c.a,c.a):vec4(0.);}
vec4 S2(vec2 u){vec4 c=texture2D(T2,clamp(u,0.,1.));return c.a>0.?vec4(c.rgb/c.a,c.a):vec4(0.);}
`;
function g2Prog(key, body, mode) { // mode: 'mix' (blend with the picture by A), 'raw' (body uses A), 'trans' (two pictures, PR = progress)
  if (G2.progs[key]) return G2.progs[key];
  const gl = G2.gl, vs = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const main = mode === 'mix' ? 'void main(){vec4 b=S(v);vec4 o=fx(v);o=mix(b,o,clamp(A,0.,1.));gl_FragColor=vec4(clamp(o.rgb,0.,1.)*o.a,o.a);}' : 'void main(){vec4 o=fx(v);o=clamp(o,0.,1.);gl_FragColor=vec4(o.rgb*o.a,o.a);}';
  const fs = G2_HEAD + 'vec4 fx(vec2 u){' + body + '}\n' + main;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(key + ': ' + gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(key + ': ' + gl.getProgramInfoLog(pr));
  const U = {}; for (const n of ['T', 'T2', 'R', 'A', 'TM', 'PR', 'P', 'C0', 'C1', 'CA0', 'CA1']) U[n] = gl.getUniformLocation(pr, n === 'P' ? 'P[0]' : n);
  return G2.progs[key] = { pr, U };
}
function g2Size(w, h) {
  const { gl } = G2; if (G2.fw === w && G2.fh === h) return; G2.fw = w; G2.fh = h;
  for (let i = 0; i < 2; i++) { gl.bindTexture(gl.TEXTURE_2D, G2.ping[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, G2.fb[i]); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, G2.ping[i], 0); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}
const hex3 = c => { const [r, g, b, a] = hexToRgba(c || '#ffffffff'); return [r / 255, g / 255, b / 255, a == null ? 1 : a / 255]; };
function g2Draw(p, tex, tex2, w, h, set) {
  const { gl } = G2; gl.useProgram(p.pr); gl.bindBuffer(gl.ARRAY_BUFFER, G2.buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(p.U.T, 0);
  if (tex2) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex2); gl.uniform1i(p.U.T2, 1); gl.activeTexture(gl.TEXTURE0); }
  gl.uniform2f(p.U.R, w, h); set(p.U); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
function g2Upload(tex, src) { const { gl } = G2; gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); }
// runs a list of [{id, st}] on a picture (canvas), gives back a canvas
function g2Chain(src, list, time) {
  if (!list.length || !g2Init()) return null;
  const { gl, cv } = G2, w = src.width, hh = src.height; if (!w || !hh) return null;
  if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; }
  try {
    g2Upload(G2.src, src); g2Size(w, hh); let cur = G2.src;
    list.forEach((it, i) => {
      const d = EFFECTS[it.id], p = g2Prog(it.id, d.g, d.mix === 0 ? 'raw' : 'mix'), last = i === list.length - 1;
      gl.bindFramebuffer(gl.FRAMEBUFFER, last ? null : G2.fb[i % 2]); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      const vals = [...(d.ps || []).map(q => +it.st.p[q[0]]), ...(d.ch || []).map(q => +it.st.p[q[0]])], cols = (d.col || []).map(q => hex3(it.st.p[q[0]]));
      g2Draw(p, cur, null, w, hh, U => { const arr = new Float32Array(8); vals.forEach((x, j) => arr[j] = isFinite(x) ? x : 0); gl.uniform1fv(U.P, arr); gl.uniform1f(U.A, it.st.amt); gl.uniform1f(U.TM, it.st.t); const c0 = cols[0] || [1, 1, 1, 1], c1 = cols[1] || [1, 1, 1, 1]; gl.uniform3f(U.C0, c0[0], c0[1], c0[2]); gl.uniform3f(U.C1, c1[0], c1[1], c1[2]); gl.uniform1f(U.CA0, c0[3]); gl.uniform1f(U.CA1, c1[3]); });
      if (!last) cur = G2.ping[i % 2];
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  } catch (e) { console.warn(e); return null; }
  return cv;
}
// hook the pack into the picture pipeline: the older pass runs first, then the pack's effects in order
gradeParams = (orig => function (c, lt) {
  const q = orig.apply(this, arguments); q.x2 = [];
  for (const e of c.effects || []) { if (e.off) continue; const d = EFFECTS[e.id]; if (!d || !d.gl2) continue; const st = fxState(c, e, lt); if (Math.abs(st.amt) < 1e-4) continue; q.x2.push({ id: e.id, st }); }
  return q;
})(gradeParams);
gradeIsIdentity = (orig => function (q) { return orig.apply(this, arguments) && !(q.x2 && q.x2.length); })(gradeIsIdentity);
glProcess = (orig => function (src, sw, sh_, ow, oh, q, time) {
  const x2 = q.x2 || [], base = Object.assign({}, q, { x2: [] });
  let out = orig.call(this, src, sw, sh_, ow, oh, base, time);
  if (!x2.length) return out;
  if (!out) { const t = scratch('g2in', Math.max(1, Math.round(ow)), Math.max(1, Math.round(oh))); const x = t.getContext('2d'); x.clearRect(0, 0, t.width, t.height); x.drawImage(src, 0, 0, t.width, t.height); out = t; }
  return g2Chain(out, x2, time) || out;
})(glProcess);
// the Effects panel: search, groups, and pictures drawn only when they scroll into view
panelEffects = function (b) {
  applyToBar(b, 'effects');
  const q = h('input', { class: 'txt', placeholder: 'Search ' + Object.keys(EFFECTS).length + ' effects', style: { width: '100%', marginBottom: '8px' } }), box = h('div');
  q.addEventListener('keydown', e => e.stopPropagation());
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting && !en.target._done) { en.target._done = 1; io.unobserve(en.target); const id = en.target._id; previewFx(en.target, { effects: [{ id, amt: id === 'pixel' ? 35 : 70 }] }); } })) : null;
  const fill = () => {
    box.innerHTML = ''; const s = q.value.toLowerCase().trim(); let lastCat = null, g = null;
    for (const o of fxOptions()) {
      if (s && !o.l.toLowerCase().includes(s) && !o.g.toLowerCase().includes(s)) continue;
      if (o.g !== lastCat) { lastCat = o.g; box.append(h('h4', { class: 'fxcat' }, o.g)); g = h('div', { class: 'grid' }); box.append(g); }
      const cv = h('canvas'); cv.width = 160; cv.height = 110; cv._id = o.v;
      const t = h('div', { class: 'tile', title: o.l }, cv, h('div', { class: 'nm' }, o.l)); t.addEventListener('click', () => addEffect(o.v)); g.append(t);
      if (io) io.observe(cv); else requestAnimationFrame(() => previewFx(cv, { effects: [{ id: o.v, amt: 70 }] }));
    }
  };
  q.addEventListener('input', fill); b.append(q, box); fill();
};

/* ---------- more transitions (GPU, two pictures: S = before, S2 = after, PR = progress 0..1) ---------- */
const TR2 = {
  inkdrop: ['Ink spread', `float n=0.;vec2 p=u*4.;float a=.5;for(int i=0;i<4;i++){n+=hs(floor(p))*a;p*=2.;a*=.5;}float d=length(u-.5)*1.4+n*.35;float m=smoothstep(PR*1.6-.1,PR*1.6,d);return mix(S2(u),S(u),m);`],
  burnaway: ['Burn away', `vec2 p=u*6.;vec2 i0=floor(p);vec2 f=fract(p);f=f*f*(3.-2.*f);float n=mix(mix(hs(i0),hs(i0+vec2(1.,0.)),f.x),mix(hs(i0+vec2(0.,1.)),hs(i0+1.),f.x),f.y);float t=PR*1.2-.1;float m=smoothstep(t,t+.04,n);float edge=smoothstep(t-.06,t,n)*(1.-m);vec4 c=mix(S2(u),S(u),m);c.rgb+=edge*vec3(1.,.5,.1)*2.;return c;`],
  pixeldissolve: ['Pixel dissolve', `vec2 b=floor(u*R/12.);return hs(b)<PR?S2(u):S(u);`],
  squares: ['Squares', `vec2 g=u*vec2(10.,10.*R.y/R.x);vec2 id=floor(g);float d=(id.x+id.y)/(10.+10.*R.y/R.x);float t=clamp((PR*1.6-d*.6),0.,1.);vec2 f=abs(fract(g)-.5);return max(f.x,f.y)<t*.5?S2(u):S(u);`],
  hexes: ['Hexagons', `vec2 p=u*R/40.;vec2 r=vec2(1.,1.732);vec2 h=r*.5;vec2 a=mod(p,r)-h;vec2 b=mod(p-h,r)-h;vec2 g=dot(a,a)<dot(b,b)?a:b;vec2 id=p-g;float t=PR*1.5-hs(id)*.5;return length(g)<t*.6?S2(u):S(u);`],
  swirlmix: ['Swirl', `vec2 d=(u-.5)*vec2(R.x/R.y,1.);float a=sin(PR*3.1416)*6.*(1.-length(d));d=mat2(cos(a),-sin(a),sin(a),cos(a))*d;vec2 q=d/vec2(R.x/R.y,1.)+.5;return mix(S(q),S2(q),smoothstep(.3,.7,PR));`],
  ripplemix: ['Ripple', `vec2 d=u-.5;float r=length(d);float w=sin(r*60.-PR*30.)*.03*sin(PR*3.1416);vec2 q=u+normalize(d+1e-5)*w;return mix(S(q),S2(q),smoothstep(.2,.8,PR));`],
  zoomblurmix: ['Zoom blur', `vec4 s=vec4(0.);float k=sin(PR*3.1416)*.5;for(int i=0;i<16;i++){float f=float(i)/15.;vec2 q=.5+(u-.5)*(1.-f*k);s+=PR<.5?S(q):S2(q);}return s/16.;`],
  spinblurmix: ['Spin blur', `vec2 d=(u-.5)*vec2(R.x/R.y,1.);vec4 s=vec4(0.);float k=sin(PR*3.1416)*.6;for(int i=0;i<16;i++){float a=(float(i)/15.-.5)*k+PR*6.2832*(PR<.5?PR:PR-1.);vec2 e=mat2(cos(a),-sin(a),sin(a),cos(a))*d/vec2(R.x/R.y,1.)+.5;s+=PR<.5?S(e):S2(e);}return s/16.;`],
  slideblur: ['Slide blur', `vec4 s=vec4(0.);float e=PR*PR*(3.-2.*PR);float k=sin(PR*3.1416)*.15;for(int i=0;i<16;i++){float o=e+(float(i)/15.-.5)*k;vec2 q=u+vec2(o,0.);s+=q.x<1.?S(q):S2(q-vec2(1.,0.));}return s/16.;`],
  glitchcut: ['Glitch cut', `float t=floor(PR*20.);float r=floor(u.y*30.);float h=hs(vec2(r,t));float k=sin(PR*3.1416);vec2 q=u+vec2((h-.5)*.2*k*step(.6,h),0.);vec4 a=S(q),b=S2(q);vec4 c=PR<.5?a:b;c.r=(PR<.5?S(q+vec2(.01*k,0.)):S2(q+vec2(.01*k,0.))).r;return c;`],
  rgbsplit: ['Color split', `float k=sin(PR*3.1416)*.05;vec4 a=PR<.5?S(u):S2(u);vec4 r=PR<.5?S(u+vec2(k,0.)):S2(u+vec2(k,0.));vec4 b=PR<.5?S(u-vec2(k,0.)):S2(u-vec2(k,0.));return vec4(r.r,a.g,b.b,a.a);`],
  lumafade: ['Light fade', `float l=lu(S(u).rgb);return l<PR*1.2-.1?S2(u):S(u);`],
  darkfade: ['Shadow fade', `float l=1.-lu(S(u).rgb);return mix(S(u),S2(u),smoothstep(l-.1,l+.1,PR*1.2-.1));`],
  crosswarp: ['Cross warp', `float x=smoothstep(0.,1.,PR*2.+u.x-1.);return mix(S((u-.5)*(1.-x)+.5),S2((u-.5)*x+.5),x);`],
  stretchmix: ['Stretch', `float e=PR*PR*(3.-2.*PR);if(u.x<1.-e){return S(vec2(u.x/(1.-e+1e-4),u.y));}return S2(vec2((u.x-(1.-e))/(e+1e-4),u.y));`],
  fold: ['Fold', `float e=PR;if(u.x<e){return S2(vec2(u.x/(e+1e-4)*.5+.5*(1.-e)*0.,u.y)*vec2(1.,1.));}vec4 c=S(vec2((u.x-e)/(1.-e+1e-4),u.y));c.rgb*=1.-e*.5;return c;`],
  pagecurl: ['Page turn', `float x=1.-PR*1.3;float d=u.x-x;if(d<0.)return S(u);float w=.15;if(d<w){float a=asin(clamp(d/w,0.,1.));vec2 q=vec2(x+a*w,u.y);vec4 c=S(q);c.rgb*=.6+.4*cos(a);return c;}return S2(u);`],
  doorway: ['Doorway', `float e=PR;vec2 d=u-.5;if(abs(d.x)<e*.5){return S2(.5+d/(.7+e*.3));}vec2 q=vec2(d.x<0.?u.x+e*.5:u.x-e*.5,u.y);vec4 c=S(q);c.rgb*=1.-e*.6;return c;`],
  windowslice: ['Window slices', `float n=12.;float id=floor(u.x*n);float d=fract(u.x*n);float t=clamp(PR*2.-id/n,0.,1.);return d<t?S2(u):S(u);`],
  chevron: ['Chevron', `float y=abs(u.y-.5);return u.x+y<PR*1.5?S2(u):S(u);`],
  polka: ['Dots', `vec2 g=u*R/40.;vec2 f=fract(g)-.5;return length(f)<PR*.75?S2(u):S(u);`],
  heart: ['Heart', `vec2 p=(u-vec2(.5,.45))*vec2(R.x/R.y,1.)/max(PR*1.6,.001);p.y-=.05;float k=p.x*p.x+pow(p.y-sqrt(abs(p.x))*.7,2.)-.12;return k<0.?S2(u):S(u);`],
  mosaicmix: ['Mosaic', `float k=sin(PR*3.1416);float s=max(1.,k*60.);vec2 q=(floor(u*R/s)+.5)*s/R;return PR<.5?S(q):S2(q);`],
  kaleidomix: ['Kaleidoscope', `vec2 d=(u-.5)*vec2(R.x/R.y,1.);float k=sin(PR*3.1416);float a=atan(d.y,d.x)+k*3.;float s=6.2832/6.;a=mod(a,s);a=abs(a-s*.5);vec2 q=mix(u,vec2(cos(a),sin(a))*length(d)/vec2(R.x/R.y,1.)+.5,k);return mix(S(q),S2(q),smoothstep(.35,.65,PR));`],
  wavemix: ['Wave', `float k=sin(PR*3.1416);vec2 q=u+vec2(sin(u.y*20.+PR*10.)*.03*k,0.);return mix(S(q),S2(q),smoothstep(.3,.7,PR));`],
  shakecut: ['Shake cut', `float k=sin(PR*3.1416);float t=floor(PR*40.);vec2 o=(vec2(hs(vec2(t,1.)),hs(vec2(t,2.)))-.5)*.08*k;return PR<.5?S(u+o):S2(u+o);`],
  flashzoom: ['Flash zoom', `float k=sin(PR*3.1416);vec2 q=.5+(u-.5)/(1.+k*.4);vec4 c=PR<.5?S(q):S2(q);c.rgb+=pow(k,8.)*.7;return c;`],
  filmburn: ['Film burn', `float k=sin(PR*3.1416);vec4 c=mix(S(u),S2(u),smoothstep(.3,.7,PR));float g=smoothstep(.0,1.,1.-length(u-vec2(.2+PR*.6,.4))*1.2);c.rgb+=vec3(1.,.45,.1)*g*k*1.5+vec3(1.,.9,.6)*k*k*.4;return c;`],
  morph: ['Melt', `vec4 a=S(u),b=S2(u);vec2 o=(a.rg-b.rg)*.08;return mix(S(u+o*PR),S2(u-o*(1.-PR)),PR);`],
  bounce: ['Drop in', `float t=PR;float y=1.-t;float b=abs(sin(t*9.42))*(1.-t)*.25;float off=t<.4?1.-t/.4:b;vec2 q=u+vec2(0.,off);return q.y<1.?S2(q):S(u);`],
  barndoor: ['Barn doors', `float e=PR;float d=abs(u.y-.5)*2.;return d<e?S2(u):S(u);`],
  starwipe: ['Star', `vec2 d=(u-.5)*vec2(R.x/R.y,1.);float a=atan(d.y,d.x);float r=length(d);float st=.5+.25*cos(a*5.);return r<st*PR*2.2?S2(u):S(u);`]
};
const TR_BLANK = document.createElement('canvas'); TR_BLANK.width = TR_BLANK.height = 2;
function g2Trans(id, A, B, p, W, H) {
  if (!g2Init()) return null; const { gl, cv } = G2; W = Math.max(1, Math.round(W)); H = Math.max(1, Math.round(H));
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  try { const pr = g2Prog('tr_' + id, TR2[id][1], 'raw'); g2Upload(G2.src, A || TR_BLANK); g2Upload(G2.src2, B || TR_BLANK); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); g2Draw(pr, G2.src, G2.src2, W, H, U => { gl.uniform1f(U.PR, p); gl.uniform1f(U.A, 1); gl.uniform1f(U.TM, p); }); return cv; } catch (e) { console.warn(e); return null; }
}
for (const id in TR2) TRANS['g_' + id] = { n: TR2[id][0], f: (x, A, B, p, W, H) => { const o = g2Trans(id, A, B, p, W, H); if (o) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(o, 0, 0, W, H); x.restore(); } else drawFull(x, p < .5 ? A : B); } };

/* ---------- chroma key for any picture (Draw, Photo and 3D use it; Animate has its own on the GPU) ---------- */
function chromaKeyCanvas(src, color, sim, soft, spill) {
  const W = src.width || src.videoWidth, H = src.height || src.videoHeight, out = newLayerCanvas(W, H), x = out.getContext('2d'); x.drawImage(src, 0, 0, W, H);
  const img = x.getImageData(0, 0, W, H), d = img.data, [kr, kg, kb] = hexToRgba(color || '#00ff00');
  const cb = (r, g, b) => -.1687 * r - .3313 * g + .5 * b, cr = (r, g, b) => .5 * r - .4187 * g - .0813 * b, kcb = cb(kr, kg, kb), kcr = cr(kr, kg, kb);
  const lim = (sim == null ? 35 : sim) / 100 * 115, sf = Math.max(1, (soft == null ? 20 : soft) / 100 * 80), sp = (spill == null ? 50 : spill) / 100;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2], dist = Math.hypot(cb(r, g, b) - kcb, cr(r, g, b) - kcr);
    if (dist <= lim) { d[i + 3] = 0; continue; }
    if (dist < lim + sf) d[i + 3] *= (dist - lim) / sf;
    if (sp > 0) { const near = Math.max(0, 1 - (dist - lim) / (sf * 2.5)) * sp; if (near > 0) { const l = r * .299 + g * .587 + b * .114; d[i] = r + (l - r) * near; d[i + 1] = g + (l - g) * near; d[i + 2] = b + (l - b) * near; } }
  }
  x.putImageData(img, 0, 0); return out;
}
// Draw: a photo tool
PHOTO_OPS.splice(PHOTO_OPS.findIndex(p => p[0] === 'removeColor') + 1, 0, ['chroma', 'Chroma key (remove a color, pick it with Color)', 0, 100, 35]);
photoApply = (orig => function (src, op, v) { if (op === 'chroma') return chromaKeyCanvas(src, DW_PREF.color, v, 20, 50); return orig.apply(this, arguments); })(photoApply);
// Photo: a filter
FILT.chroma = { g: 'Other', n: 'Chroma key', ps: [PC('col', 'Color to remove', '#00ff00'), P_('sim', 'Range', 0, 100, 35, '%'), P_('soft', 'Edge softness', 0, 100, 20, '%'), P_('spill', 'Clean colored edges', 0, 100, 50, '%')], c: (cv, p) => chromaKeyCanvas(cv, p.col, p.sim, p.soft, p.spill) };
