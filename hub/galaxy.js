// Live profile banners. Outernautica's: a liquid galaxy. Supporters' (Galactic citizens): a liquid star.
// The galaxy: Swirling arms of gas that flow like paint in water,
// a bright core, dust lanes and stars, drawn live on the phone's graphics chip (one small shader).
const HubGalaxy = (() => {
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 R;uniform float T;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<6;i++){v+=a*n(p);p=m*p;a*=.5;}return v;}
vec3 stars(vec2 u,float s){vec2 g=floor(u*s),f=fract(u*s)-.5;float r=h(g);float b=step(.965,r);vec2 o=vec2(h(g+3.1),h(g+7.7))-.5;float d=length(f-o*.6);return vec3(.85,.9,1.)*b*smoothstep(.08,0.,d)*(.5+.5*sin(T*1.7+r*40.));}
void main(){
  vec2 u=(gl_FragCoord.xy-.5*R)/R.y;
  vec2 c=u-vec2(.18,0.);c.y*=1.55;
  float r=length(c),a=atan(c.y,c.x);
  // the arms wind tighter towards the middle and slowly turn; the liquid part is the flow that pushes them around
  float t=T*.045;
  vec2 q=vec2(fbm(u*2.2+vec2(t,-t*.7)),fbm(u*2.2+vec2(-t*.8,t)+5.2));
  vec2 w=u+.38*(q-.5)+.12*vec2(sin(T*.11+u.y*3.),cos(T*.09+u.x*2.5));
  float arms=sin(2.*(a+t*2.)-log(r+.02)*4.2+fbm(w*3.)*3.2);
  float gas=smoothstep(-.2,1.,arms)*exp(-r*2.3);
  float flow=fbm(w*3.4+q*2.);
  float dust=smoothstep(.5,.75,fbm(w*6.+3.)) *smoothstep(.05,.3,r);
  vec3 col=vec3(.012,.01,.035);
  col+=vec3(.42,.12,.62)*smoothstep(.25,.95,flow)*.85;          // violet
  col+=vec3(.95,.28,.55)*pow(gas,1.3)*(.6+flow)*.9;              // pink arms
  col+=vec3(.12,.75,.85)*smoothstep(.55,.95,fbm(w*2.6-q*1.5+9.))*.55*exp(-r*1.1); // teal veils
  col+=vec3(1.,.78,.45)*exp(-r*9.)*1.4+vec3(1.,.95,.85)*exp(-r*28.)*1.6;          // warm core
  col*=1.-dust*.55;
  col+=stars(u+vec2(t*.2,0.),70.)+stars(u*1.3+4.,120.)*.6;
  col=1.-exp(-col*1.35);
  gl_FragColor=vec4(pow(col,vec3(.95)),1.);
}`;
  // The liquid star: a close-up sun whose surface flows like molten metal, with slow cells, bright veins,
  // a darker edge, loops of plasma rising off it and a streaming glow, set in blue night.
  const STAR = `precision highp float;
uniform vec2 R;uniform float T;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<6;i++){v+=a*n(p);p=m*p;a*=.5;}return v;}
float cells(vec2 p){vec2 g=floor(p),f=fract(p);float d=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y);vec2 r=o+.5+.4*sin(T*.25+6.28*vec2(h(g+o),h(g+o+9.)))-f;d=min(d,dot(r,r));}return sqrt(d);}
vec3 stars(vec2 u,float s){vec2 g=floor(u*s),f=fract(u*s)-.5;float r=h(g);float b=step(.97,r);vec2 o=vec2(h(g+3.1),h(g+7.7))-.5;float d=length(f-o*.6);return vec3(.8,.88,1.)*b*smoothstep(.08,0.,d)*(.5+.5*sin(T*1.5+r*40.));}
void main(){
  vec2 u=(gl_FragCoord.xy-.5*R)/R.y;
  vec2 c=u-vec2(.62,-.12);float R0=.6,r=length(c),a=atan(c.y,c.x),t=T*.06;
  vec3 col=vec3(.006,.01,.03);
  vec2 nq=vec2(fbm(u*1.6+vec2(t*.5,0.)),fbm(u*1.6+vec2(3.1,-t*.4)));
  float neb=fbm(u*2.1+nq*1.4);
  col+=vec3(.06,.22,.42)*smoothstep(.35,.85,neb)*.8+vec3(.1,.45,.55)*smoothstep(.6,.95,fbm(u*3.+nq*2.+7.))*.35;  // blue and teal veils
  col+=stars(u,80.)+stars(u*1.4+3.,140.)*.5;
  // glow that streams outward in slow flames
  float ov=max(r-R0,0.);
  float fl=fbm(vec2(a*3.,ov*6.-T*.18))*.7+fbm(vec2(a*7.+2.,ov*10.-T*.3))*.3;
  float cor=exp(-ov*7.)*(.55+.9*fl)+exp(-ov*2.2)*.25;
  col+=vec3(1.,.5,.18)*cor*.85+vec3(1.,.8,.45)*exp(-ov*22.)*.9;
  // plasma loops lifting off the edge
  for(int i=0;i<3;i++){float fi=float(i);float ang=1.9+fi*1.7+.15*sin(T*.07+fi);
    vec2 base=vec2(cos(ang),sin(ang))*R0;vec2 nrm=normalize(base),tng=vec2(-nrm.y,nrm.x);
    vec2 q=c-base;float x=dot(q,tng)/.09,y=dot(q,nrm)/.13;float arc=abs(length(vec2(x,y*1.1))-1.)*.09;
    float on=step(0.,y)*smoothstep(1.4,.6,abs(x));float w=.012+.01*fbm(vec2(x*3.,T*.4+fi));
    col+=vec3(1.,.42,.12)*on*smoothstep(w,0.,arc)*(.6+.6*fbm(vec2(x*4.-T*.5,fi)))*1.3;}
  if(r<R0){
    // the surface: molten streams pushed around by slow currents, seen on a sphere
    float z=sqrt(R0*R0-r*r)/R0;vec2 s=c/(R0*(.55+.45*z));
    vec2 q=vec2(fbm(s*2.2+vec2(t,-t*.6)),fbm(s*2.2+vec2(-t*.7,t)+4.3));
    vec2 q2=vec2(fbm(s*3.5+q*2.5+vec2(t*.9,1.7)),fbm(s*3.5+q*2.5+vec2(8.3,-t*.8)));
    vec2 w=s+.6*(q2-.5);
    float liq=fbm(w*3.+q2*2.);
    float cl=cells(w*11.);
    float e=liq*.9+.18*smoothstep(.1,.5,cl)+.25*pow(fbm(w*6.-q*3.+t*.5),2.)-.12;
    float spots=smoothstep(.74,.82,fbm(s*1.6+11.+t*.15));
    vec3 sc=mix(vec3(.45,.06,.01),vec3(.95,.32,.05),smoothstep(.15,.5,e));
    sc=mix(sc,vec3(1.,.66,.22),smoothstep(.45,.75,e));
    sc=mix(sc,vec3(1.,.93,.75),smoothstep(.72,.95,e));
    sc*=1.-spots*.55;
    float limb=pow(z,.5);
    sc*=.3+.8*limb;sc+=vec3(1.,.4,.1)*pow(1.-z,4.)*.5;
    float edge=smoothstep(R0,R0-.005,r);
    col=mix(col,sc*.95,edge);
  }
  col=1.-exp(-col*1.4);
  gl_FragColor=vec4(pow(col,vec3(.95)),1.);
}`;
  // makes a banner canvas that animates while it's on screen; kind 'star' is the liquid star
  function make(kind) {
    const star = kind === 'star';
    const c = document.createElement('canvas'); c.className = 'galaxy' + (star ? ' lstar' : '');
    const gl = c.getContext('webgl', { antialias: false, premultipliedAlpha: false });
    if (!gl) { c.style.background = star ? 'radial-gradient(circle at 78% 52%,#fff0c0 0,#ff9a30 14%,#c03a0a 22%,#3a1206 30%,#030614 60%)' : 'radial-gradient(ellipse at 60% 50%,#ffd9a0 0,#c2408a 12%,#4b1a72 38%,#070512 75%)'; return c; }
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, star ? STAR : FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uR = gl.getUniformLocation(pr, 'R'), uT = gl.getUniformLocation(pr, 'T'), t0 = performance.now() - 40000;
    const frame = () => {
      if (!c.isConnected) return;
      requestAnimationFrame(frame);
      if (c.closest('.ov') && !c.closest('.ov').classList.contains('on')) return;
      // not while an app is open over the hub (it kept the phone's graphics chip busy under the game), or while it isn't shown
      { const run = document.getElementById('run'); if (document.hidden || (run && run.classList.contains('on')) || !c.offsetParent) return; }
      const dpr = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(c.clientWidth * dpr), hh = Math.round(c.clientHeight * dpr);
      if (!w || !hh) return;
      if (c.width !== w || c.height !== hh) { c.width = w; c.height = hh; gl.viewport(0, 0, w, hh); }
      gl.uniform2f(uR, w, hh); gl.uniform1f(uT, (performance.now() - t0) / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    requestAnimationFrame(frame);
    // phones drop the graphics chip's drawing when the app goes to the background, the screen goes full screen, or
    // a game used it; the banner would stay blank, so a fresh one takes its place
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); setTimeout(() => { if (c.isConnected) c.replaceWith(make(kind)); }, 300); });
    return c;
  }
  return { make };
})();
