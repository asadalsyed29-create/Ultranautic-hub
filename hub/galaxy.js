// Outernautica's profile banner: a liquid galaxy. Swirling arms of gas that flow like paint in water,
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
  // makes a banner canvas that animates while it's on screen
  function make() {
    const c = document.createElement('canvas'); c.className = 'galaxy';
    const gl = c.getContext('webgl', { antialias: false, premultipliedAlpha: false });
    if (!gl) { c.style.background = 'radial-gradient(ellipse at 60% 50%,#ffd9a0 0,#c2408a 12%,#4b1a72 38%,#070512 75%)'; return c; }
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uR = gl.getUniformLocation(pr, 'R'), uT = gl.getUniformLocation(pr, 'T'), t0 = performance.now() - 40000;
    const frame = () => {
      if (!c.isConnected) return;
      requestAnimationFrame(frame);
      if (c.closest('.ov') && !c.closest('.ov').classList.contains('on')) return;
      const dpr = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(c.clientWidth * dpr), hh = Math.round(c.clientHeight * dpr);
      if (!w || !hh) return;
      if (c.width !== w || c.height !== hh) { c.width = w; c.height = hh; gl.viewport(0, 0, w, hh); }
      gl.uniform2f(uR, w, hh); gl.uniform1f(uT, (performance.now() - t0) / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    requestAnimationFrame(frame);
    // phones drop the graphics chip's drawing when the app goes to the background, the screen goes full screen, or
    // a game used it; the banner would stay blank, so a fresh one takes its place
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); setTimeout(() => { if (c.isConnected) c.replaceWith(make()); }, 300); });
    return c;
  }
  return { make };
})();
