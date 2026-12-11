/* ================= 3D shapes and whole-mesh tools (from NauticX's mesh maker) ================= */
const M3 = (function () {
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(a[0],a[1],a[2]),norm=a=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l];},
 lerp=(a,b,u)=>a+(b-a)*u,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),D2R=Math.PI/180;
function cubeMesh(n){n=n||2;const v=[],t=[],key={};const P=(x,y,z)=>{const k=[x,y,z].map(a=>Math.round(a*1000)).join(',');if(key[k]==null){key[k]=v.length;v.push([x,y,z]);}return key[k];};
 const faces=[[[1,0,0],[0,0,-1],[0,1,0]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[1,0,0],[0,0,-1]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[-1,0,0],[0,1,0]]];
 faces.forEach(([N,U,V])=>{const id=[];for(let j=0;j<=n;j++){id.push([]);for(let i=0;i<=n;i++){const a=i/n-0.5,b=j/n-0.5;id[j].push(P(N[0]*0.5+U[0]*a+V[0]*b,N[1]*0.5+U[1]*a+V[1]*b,N[2]*0.5+U[2]*a+V[2]*b));}}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){t.push([id[j][i],id[j][i+1],id[j+1][i+1]]);t.push([id[j][i],id[j+1][i+1],id[j+1][i]]);}});
 return {v,t};}
function subdivide(M){const v=M.v.map(p=>p.slice()),t=[],mid={};const md=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;if(mid[k]==null){mid[k]=v.length;v.push([0,1,2].map(i=>(v[a][i]+v[b][i])/2));}return mid[k];};if(M.t.length>40000){toast('That mesh already has lots of points');return M;}M.t.forEach(([a,b,c])=>{const ab=md(a,b),bc=md(b,c),ca=md(c,a);t.push([a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]);});return {v,t};}
const API={cubeMesh,subdivide};
const r3=x=>Math.round(x*1000)/1000;
/* ---------- building blocks ---------- */
function builder(){const v=[],t=[],key={};
 const P=p=>{const k=p.map(a=>Math.round(a*10000)).join(',');if(key[k]==null){key[k]=v.length;v.push(p.map(r3));}return key[k];};
 const T=(a,b,c,want)=>{if(a===b||b===c||a===c)return;if(want){const A=v[a],B=v[b],C=v[c];const n=cross(sub(B,A),sub(C,A));if(dot(n,want)<0){t.push([a,c,b]);return;}}t.push([a,b,c]);};
 return {v,t,P,T,done:()=>({v,t,o:1})};}
/* spin a profile around the up axis. pts = [[r,y],...] going counter-clockwise in (r,y) (bottom -> out -> up -> in). closed: the last point joins the first */
function lathe(pts,sides,closed,a0){const B=builder();sides=Math.max(3,Math.round(sides));a0=a0||0;
 const ring=pts.map(([r,y])=>{const row=[];for(let j=0;j<sides;j++){const a=a0+j/sides*Math.PI*2;row.push(B.P([r*Math.cos(a),y,r*Math.sin(a)]));}return row;});
 const segs=closed?pts.length:pts.length-1;
 for(let i=0;i<segs;i++){const i2=(i+1)%pts.length;const dr=pts[i2][0]-pts[i][0],dy=pts[i2][1]-pts[i][1];
  for(let j=0;j<sides;j++){const j2=(j+1)%sides;const am=a0+(j+0.5)/sides*Math.PI*2;const want=[dy*Math.cos(am),-dr,dy*Math.sin(am)];
   const a=ring[i][j],b=ring[i][j2],c=ring[i2][j2],d=ring[i2][j];B.T(a,b,c,want);B.T(a,c,d,want);}}
 return B.done();}
/* push a flat outline (counter-clockwise, x/y) out along z */
function area(pl){let s=0;for(let i=0;i<pl.length;i++){const a=pl[i],b=pl[(i+1)%pl.length];s+=a[0]*b[1]-b[0]*a[1];}return s/2;}
function earcut(pl){const idx=pl.map((_,i)=>i);const out=[];let guard=0;
 const inside=(p,a,b,c)=>{const s=(u,v,w)=>(v[0]-u[0])*(w[1]-u[1])-(v[1]-u[1])*(w[0]-u[0]);const d1=s(p,a,b),d2=s(p,b,c),d3=s(p,c,a);return d1>=0&&d2>=0&&d3>=0;};
 while(idx.length>3&&guard++<5000){let cut=false;for(let k=0;k<idx.length;k++){const i0=idx[(k+idx.length-1)%idx.length],i1=idx[k],i2=idx[(k+1)%idx.length];const a=pl[i0],b=pl[i1],c=pl[i2];
   if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<=1e-9)continue;let ok=true;for(const j of idx){if(j===i0||j===i1||j===i2)continue;if(inside(pl[j],a,b,c)){ok=false;break;}}
   if(ok){out.push([i0,i1,i2]);idx.splice(k,1);cut=true;break;}}if(!cut)break;}
 if(idx.length===3)out.push([idx[0],idx[1],idx[2]]);return out;}
function extrude(pl,depth,taper){pl=pl.slice();if(area(pl)<0)pl.reverse();const B=builder();const h=(depth||1)/2,tp=taper==null?1:taper;
 const F=pl.map(p=>B.P([p[0]*tp,p[1]*tp,h])),K=pl.map(p=>B.P([p[0],p[1],-h]));
 earcut(pl).forEach(([a,b,c])=>{B.T(F[a],F[b],F[c],[0,0,1]);B.T(K[a],K[c],K[b],[0,0,-1]);});
 for(let i=0;i<pl.length;i++){const j=(i+1)%pl.length;const dx=pl[j][0]-pl[i][0],dy=pl[j][1]-pl[i][1];const w=[dy,-dx,0];B.T(K[i],K[j],F[j],w);B.T(K[i],F[j],F[i],w);}
 return B.done();}
/* a round tube that follows a path */
function sweep(path,rad,sides,closed){const B=builder();const n=path.length;const T=path.map((p,i)=>{const a=path[closed?(i-1+n)%n:Math.max(0,i-1)],b=path[closed?(i+1)%n:Math.min(n-1,i+1)];return norm(sub(b,a));});
 let N0=Math.abs(T[0][1])<0.9?norm(cross(T[0],[0,1,0])):norm(cross(T[0],[1,0,0]));const frames=[];let N=N0;
 for(let i=0;i<n;i++){if(i>0){N=sub(N,mul(T[i],dot(N,T[i])));N=norm(N);}frames.push([N,cross(T[i],N)]);}
 const rings=path.map((p,i)=>{const [N,Bn]=frames[i];const row=[];for(let j=0;j<sides;j++){const a=j/sides*Math.PI*2;row.push(B.P(add(p,add(mul(N,Math.cos(a)*rad),mul(Bn,Math.sin(a)*rad)))));}return row;});
 const segs=closed?n:n-1;for(let i=0;i<segs;i++){const i2=(i+1)%n;for(let j=0;j<sides;j++){const j2=(j+1)%sides;const c=mul(add(path[i],path[i2]),0.5);
   const q=[rings[i][j],rings[i][j2],rings[i2][j2],rings[i2][j]];const m=mul(add(B.v[q[0]],B.v[q[2]]),0.5);const want=sub(m,c);B.T(q[0],q[1],q[2],want);B.T(q[0],q[2],q[3],want);}}
 if(!closed){[[0,-1],[n-1,1]].forEach(([i,s])=>{const c=B.P(path[i]);for(let j=0;j<sides;j++){const j2=(j+1)%sides;B.T(c,rings[i][j],rings[i][j2],mul(T[i],s));}});}
 return B.done();}
/* squeeze any mesh into the -0.5..0.5 box */
function fit(M,keepRatio){const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];M.v.forEach(p=>p.forEach((x,i)=>{mn[i]=Math.min(mn[i],x);mx[i]=Math.max(mx[i],x);}));
 const sz=mx.map((x,i)=>Math.max(1e-6,x-mn[i]));const s=keepRatio?Math.max(...sz):null;M.v=M.v.map(p=>p.map((x,i)=>r3((x-(mn[i]+mx[i])/2)/(s||sz[i]))));return M;}
const circ=(n,r,a0)=>{const o=[];for(let i=0;i<n;i++){const a=(a0||0)+i/n*Math.PI*2;o.push([Math.cos(a)*r,Math.sin(a)*r]);}return o;};
const arcPts=(n,r,a,b,cx,cy)=>{const o=[];for(let i=0;i<=n;i++){const t=a+(b-a)*i/n;o.push([(cx||0)+Math.cos(t)*r,(cy||0)+Math.sin(t)*r]);}return o;};
/* ---------- the shapes ---------- */
const SHAPES={
 Cube:{p:{Points:[2,1,6,1]},make:q=>{const M=API.cubeMesh(q.Points);return M;}},
 Sphere:{p:{Detail:[16,6,40,1]},make:q=>{const n=q.Detail;const pr=[];for(let i=0;i<=Math.round(n/2);i++){const a=-Math.PI/2+i/Math.round(n/2)*Math.PI;pr.push([Math.cos(a)*0.5,Math.sin(a)*0.5]);}return lathe(pr,n);}},
 Dome:{p:{Detail:[16,6,40,1],Height:[100,20,100,5]},make:q=>{const n=q.Detail,m=Math.max(2,Math.round(n/4));const pr=[[0,0]];for(let i=0;i<=m;i++){const a=i/m*Math.PI/2;pr.push([Math.cos(a)*0.5,Math.sin(a)*0.5*q.Height/100]);}return fit(lathe(pr,n));}},
 Cylinder:{p:{Sides:[20,3,48,1],Rows:[1,1,10,1]},make:q=>{const pr=[[0,-0.5]];for(let i=0;i<=q.Rows;i++)pr.push([0.5,-0.5+i/q.Rows]);pr.push([0,0.5]);return lathe(pr,q.Sides);}},
 Cone:{p:{Sides:[20,3,48,1],'Top size':[0,0,90,5]},make:q=>{const t=q['Top size']/100*0.5;return lathe(t>0?[[0,-0.5],[0.5,-0.5],[t,0.5],[0,0.5]]:[[0,-0.5],[0.5,-0.5],[0,0.5]],q.Sides);}},
 Pyramid:{p:{Sides:[4,3,10,1]},make:q=>fit(lathe([[0,-0.5],[0.5,-0.5],[0,0.5]],q.Sides,false,Math.PI/q.Sides))},
 Prism:{p:{Sides:[6,3,12,1]},make:q=>fit(lathe([[0,-0.5],[0.5,-0.5],[0.5,0.5],[0,0.5]],q.Sides,false,Math.PI/q.Sides))},
 Capsule:{p:{Detail:[16,6,32,1],Middle:[40,0,80,5]},make:q=>{const n=q.Detail,m=Math.max(2,Math.round(n/4)),h=q.Middle/100/2;const pr=[];for(let i=0;i<=m;i++){const a=-Math.PI/2+i/m*Math.PI/2;pr.push([Math.cos(a)*0.5,Math.sin(a)*0.5-h]);}for(let i=0;i<=m;i++){const a=i/m*Math.PI/2;pr.push([Math.cos(a)*0.5,Math.sin(a)*0.5+h]);}return fit(lathe(pr,n));}},
 Gem:{p:{Sides:[8,4,16,1],Top:[30,5,60,5]},make:q=>{const t=q.Top/100;return fit(lathe([[0,-0.5],[0.5,0.5-t-0.12],[0.36,0.5],[0,0.5]],q.Sides));}},
 Donut:{p:{'Around':[28,6,64,1],'Tube sides':[16,4,40,1],Thickness:[35,8,48,1]},make:q=>{const r=q.Thickness/100*0.5,R=0.5-r;return fit(lathe(circ(q['Tube sides'],r).map(([a,b])=>[R+a,b]),q.Around,true),true);}},
 Tube:{p:{Sides:[24,3,64,1],Hole:[60,5,95,5],Rows:[1,1,10,1]},make:q=>{const hi=q.Hole/100*0.5;const pr=[];for(let i=0;i<=q.Rows;i++)pr.push([0.5,-0.5+i/q.Rows]);for(let i=q.Rows;i>=0;i--)pr.push([hi,-0.5+i/q.Rows]);pr.unshift();return lathe([[hi,-0.5],...pr.slice(0,q.Rows+1),...pr.slice(q.Rows+1)].filter((p,i,a)=>i===0||p[0]!==a[i-1][0]||p[1]!==a[i-1][1]),q.Sides,true);}},
 Bowl:{p:{Detail:[24,6,48,1],Wall:[12,4,30,1]},make:q=>{const n=q.Detail,m=Math.max(3,Math.round(n/4)),w=q.Wall/100;const o=[],i2=[];for(let i=0;i<=m;i++){const a=-Math.PI/2+i/m*Math.PI/2;o.push([Math.cos(a)*0.5,Math.sin(a)*0.5]);}for(let i=m;i>=0;i--){const a=-Math.PI/2+i/m*Math.PI/2;i2.push([Math.cos(a)*(0.5-w),Math.sin(a)*(0.5-w)]);}
   return fit(lathe([...o,...i2],n,false));}},
 Spring:{p:{Turns:[4,1,12,1],Thickness:[10,3,25,1],Sides:[10,4,24,1]},make:q=>{const path=[];const steps=q.Turns*24;for(let i=0;i<=steps;i++){const a=i/24*Math.PI*2;path.push([Math.cos(a)*0.5,-0.5+i/steps,Math.sin(a)*0.5]);}return fit(sweep(path,q.Thickness/100*0.5,q.Sides,false));}},
 Knot:{p:{Loops:[3,2,7,1],Twists:[2,1,5,1],Thickness:[12,4,25,1]},make:q=>{let P=q.Loops,Q=q.Twists;if(P===Q)Q=P+1;const path=[];const n=160;for(let i=0;i<n;i++){const t=i/n*Math.PI*2;const r=0.32+0.16*Math.cos(Q*t);path.push([r*Math.cos(P*t),0.16*Math.sin(Q*t),r*Math.sin(P*t)]);}return fit(sweep(path,q.Thickness/100*0.4,10,true),true);}},
 Star:{p:{Points:[5,3,12,1],Inner:[45,10,90,5]},make:q=>{const pl=[];for(let i=0;i<q.Points*2;i++){const a=Math.PI/2+i/(q.Points*2)*Math.PI*2;const r=i%2?0.5*q.Inner/100:0.5;pl.push([Math.cos(a)*r,Math.sin(a)*r]);}return fit(extrude(pl,1));}},
 Heart:{p:{Detail:[24,8,48,1]},make:q=>{const pl=[];const n=q.Detail*2;for(let i=0;i<n;i++){const t=i/n*Math.PI*2;pl.push([16*Math.pow(Math.sin(t),3)/34,(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/34]);}return fit(extrude(pl,1));}},
 Arch:{p:{Thickness:[25,8,45,1],Detail:[16,4,32,1]},make:q=>{const w=q.Thickness/100;const o=arcPts(q.Detail,0.5,0,Math.PI),i2=arcPts(q.Detail,0.5-w,Math.PI,0);return fit(extrude([[0.5,-0.5],...o,[-0.5,-0.5],[-0.5+w,-0.5],...i2,[0.5-w,-0.5]].filter((p,i,a)=>i===0||Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1])>1e-6),1));}},
 Stairs:{p:{Steps:[5,2,16,1]},make:q=>{const n=q.Steps,pl=[[0.5,-0.5],[0.5,0.5]];for(let i=n;i>=1;i--){const x=0.5-(n-i+1)/n,y=-0.5+i/n;pl.push([x,y]);pl.push([x,y-1/n]);}pl.pop();pl.push([-0.5,-0.5]);
   const c=[];pl.forEach(p=>{if(!c.length||Math.hypot(p[0]-c[c.length-1][0],p[1]-c[c.length-1][1])>1e-6)c.push(p);});return fit(extrude(c.map(([x,y])=>[x,y]),1));}},
 Cross:{p:{Arms:[34,10,70,2]},make:q=>{const a=q.Arms/100/2;return extrude([[a,-0.5],[a,-a],[0.5,-a],[0.5,a],[a,a],[a,0.5],[-a,0.5],[-a,a],[-0.5,a],[-0.5,-a],[-a,-a],[-a,-0.5]],1);}},
 Wedge:{p:{},make:q=>extrude([[-0.5,-0.5],[0.5,-0.5],[-0.5,0.5]],1)},
 Outline:{p:{'Front size':[100,0,200,5]},pad:'outline',make:q=>{const pl=(q.pts&&q.pts.length>=3?q.pts:[[-0.4,-0.4],[0.4,-0.4],[0.45,0.1],[0,0.45],[-0.45,0.1]]);return fit(extrude(pl,1,Math.max(0.001,q['Front size']/100)));}},
 Spin:{p:{Sides:[24,3,64,1]},pad:'profile',make:q=>{let pr=(q.pts&&q.pts.length>=2?q.pts:[[0.15,-0.5],[0.42,-0.3],[0.2,0.1],[0.3,0.5]]).map(([x,y])=>[Math.max(0,x),y]);pr=pr.slice().sort((a,b)=>a[1]-b[1]);
   if(pr[0][0]>0.001)pr.unshift([0,pr[0][1]]);if(pr[pr.length-1][0]>0.001)pr.push([0,pr[pr.length-1][1]]);return fit(lathe(pr,q.Sides));}}
};
/* the "Tube" builder above is fiddly: make it plainly */
SHAPES.Tube.make=q=>{const hi=q.Hole/100*0.5,n=q.Rows;const pr=[];for(let i=0;i<=n;i++)pr.push([0.5,-0.5+i/n]);for(let i=n;i>=0;i--)pr.push([hi,-0.5+i/n]);return lathe(pr,q.Sides,true);};
const ICON={Cube:'<path d="M4 8l8-4 8 4v9l-8 4-8-4z M4 8l8 4 8-4 M12 12v9"/>',Sphere:'<circle cx="12" cy="12" r="8"/><ellipse cx="12" cy="12" rx="8" ry="3"/>',Dome:'<path d="M3 17a9 9 0 0 1 18 0z"/><ellipse cx="12" cy="17" rx="9" ry="2"/>',
 Cylinder:'<ellipse cx="12" cy="6" rx="7" ry="2.5"/><path d="M5 6v12a7 2.5 0 0 0 14 0V6"/>',Cone:'<path d="M12 3L5 18a7 2.5 0 0 0 14 0z"/>',Pyramid:'<path d="M12 3L3 17l9 4 9-4z M12 3v18"/>',Prism:'<path d="M7 4h10l4 4v9l-4 4H7l-4-4V8z"/>',
 Capsule:'<rect x="7" y="2" width="10" height="20" rx="5"/>',Gem:'<path d="M6 4h12l4 5-10 12L2 9z M2 9h20 M9 4l3 5 3-5"/>',Donut:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/>',Tube:'<ellipse cx="12" cy="6" rx="7" ry="2.5"/><ellipse cx="12" cy="6" rx="3.5" ry="1.2"/><path d="M5 6v12a7 2.5 0 0 0 14 0V6"/>',
 Bowl:'<path d="M3 9h18a9 9 0 0 1-18 0z"/>',Spring:'<path d="M6 4c12 0 12 3 0 3s-12 3 0 3 12 3 0 3-12 3 0 3 12 3 0 3"/>',Knot:'<path d="M12 4c5 0 7 6 3 9s-9 2-9-2 5-6 9-2 1 9-3 9-7-4-3-8"/>',Star:'<path d="M12 2l3 7 7 .5-5.5 4.5 2 7-6.5-4-6.5 4 2-7L2 9.5 9 9z"/>',
 Heart:'<path d="M12 20S3 14 3 8.5A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9 2.5C21 14 12 20 12 20z"/>',Arch:'<path d="M3 20V11a9 9 0 0 1 18 0v9h-5v-9a4 4 0 0 0-8 0v9z"/>',Stairs:'<path d="M3 20h18V4h-5v4h-4v4H8v4H3z"/>',Cross:'<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
 Wedge:'<path d="M3 20h18L3 6z"/>',Outline:'<path d="M4 19l2-11 7-4 7 6-3 9z"/><circle cx="4" cy="19" r="1.5"/><circle cx="6" cy="8" r="1.5"/><circle cx="13" cy="4" r="1.5"/>',Spin:'<path d="M12 2v20"/><path d="M12 4c4 0 6 3 4 7s1 6 2 9h-6"/><path d="M6 13a6 2 0 0 0 12 0" stroke-dasharray="2 2"/>'};
const NAMES={Outline:'Your outline',Spin:'Your spin shape'};
/* ---------- whole-mesh tools ---------- */
function normals(M){const N=M.v.map(()=>[0,0,0]);const mn=[0,1,2].map(i=>Math.min(...M.v.map(p=>p[i]))),mx=[0,1,2].map(i=>Math.max(...M.v.map(p=>p[i])));const mid=mn.map((x,i)=>(x+mx[i])/2);
 M.t.forEach(([a,b,c])=>{const A=M.v[a],B=M.v[b],C=M.v[c];let n=cross(sub(B,A),sub(C,A));if(!M.o){const ctr=mul(add(add(A,B),C),1/3);if(dot(n,sub(ctr,mid))<0)n=mul(n,-1);}[a,b,c].forEach(i=>{N[i]=add(N[i],n);});});return N.map(n=>len(n)>1e-9?norm(n):[0,1,0]);}
function nbrs(M){const S=M.v.map(()=>new Set());M.t.forEach(t=>t.forEach(a=>t.forEach(b=>{if(a!==b)S[a].add(b);})));return S;}
const TOOLS={
 Twist:{amt:[90,-360,360,5,'°'],fn:(M,a)=>{M.v=M.v.map(([x,y,z])=>{const t=a*Math.PI/180*(y+0.5);return [x*Math.cos(t)-z*Math.sin(t),y,x*Math.sin(t)+z*Math.cos(t)];});}},
 Taper:{amt:[50,0,200,5,'% at top'],fn:(M,a)=>{M.v=M.v.map(([x,y,z])=>{const s=1+(a/100-1)*(y+0.5);return [x*s,y,z*s];});}},
 Bend:{amt:[90,-270,270,5,'°'],fn:(M,a)=>{const k=a*Math.PI/180;if(Math.abs(k)<1e-3)return;const R=1/k;M.v=M.v.map(([x,y,z])=>{const t=(y+0.5)*k;return [R-(R-x)*Math.cos(t),(R-x)*Math.sin(t),z];});}},
 'Puff out':{amt:[15,-50,50,1,'%'],fn:(M,a)=>{const N=normals(M);M.v=M.v.map((p,i)=>add(p,mul(N[i],a/100*0.5)));}},
 Smooth:{amt:[2,1,10,1,' times'],fn:(M,a)=>{const S=nbrs(M);for(let k=0;k<a;k++){M.v=M.v.map((p,i)=>{if(!S[i].size)return p;let s=[0,0,0];S[i].forEach(j=>{s=add(s,M.v[j]);});s=mul(s,1/S[i].size);return add(mul(p,0.5),mul(s,0.5));});}}},
 Roughen:{amt:[20,1,100,1,'%'],fn:(M,a)=>{const N=normals(M);M.v=M.v.map((p,i)=>add(p,mul(N[i],(Math.random()-0.5)*a/100*0.25)));}},
 Wave:{amt:[3,1,10,1,' waves'],fn:(M,a)=>{M.v=M.v.map(([x,y,z])=>[x+Math.sin((y+0.5)*a*Math.PI*2)*0.08,y,z]);}}
};
const ONE={
 'Mirror left-right':M=>{M.v=M.v.map(([x,y,z])=>[-x,y,z]);M.t=M.t.map(([a,b,c])=>[a,c,b]);},
 'Mirror up-down':M=>{M.v=M.v.map(([x,y,z])=>[x,-y,z]);M.t=M.t.map(([a,b,c])=>[a,c,b]);},
 'Mirror front-back':M=>{M.v=M.v.map(([x,y,z])=>[x,y,-z]);M.t=M.t.map(([a,b,c])=>[a,c,b]);},
 'Make left = right':M=>{/* copy the right half (x>0) onto the left */const keep=M.v.map(p=>p[0]>=-1e-6);const map={};M.v.forEach((p,i)=>{if(keep[i])return;let bj=-1,bd=1e9;M.v.forEach((q,j)=>{if(!keep[j])return;const d=Math.hypot(q[0]+p[0],q[1]-p[1],q[2]-p[2]);if(d<bd){bd=d;bj=j;}});if(bj>=0)M.v[i]=[-M.v[bj][0],M.v[bj][1],M.v[bj][2]];});},
 'Turn 90° sideways':M=>{M.v=M.v.map(([x,y,z])=>[-z,y,x]);},
 'Lay it down':M=>{M.v=M.v.map(([x,y,z])=>[x,-z,y]);},
 'Inside out':M=>{M.t=M.t.map(([a,b,c])=>[a,c,b]);M.o=1;},
 'More points':M=>{const S=API.subdivide(M);M.v=S.v;M.t=S.t;},
 'Fill the box':M=>{fit(M);}
};
return {SHAPES,ICON,NAMES,TOOLS,ONE,fit,lathe,extrude,sweep,cubeMesh,subdivide,normals};
})();
