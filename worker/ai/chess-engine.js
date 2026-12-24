// MADE BY worker/ai/extract.js FROM chess/index.html: DO NOT EDIT. Edit Chess Multiverse and this is rebuilt.
// Chess sandbox engine: any board size, extra pieces, walls. Used by the page and by the bot worker.
// Pieces: +white / -black. 1 P, 2 N, 3 B, 4 R, 5 Q, 6 K, 7 A (bishop+knight), 8 C (rook+knight), 9 M (queen+knight). 20 = wall.
var WALL=20;
var VAL=[0,100,320,335,500,950,0,860,900,1300,180,420,620,400,780,560,300,700,300,260,0,450,250,560,650,450,220,330,1500,420,700,520,380,360,330,340,560,600,400,1100,140];VAL[20]=0;VAL[41]=820;VAL[42]=230;VAL[49]=420;VAL[50]=560;VAL[43]=260;VAL[44]=260;VAL[45]=300;VAL[46]=300;VAL[47]=300;VAL[48]=300;
var KN=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
var DG=[[1,1],[1,-1],[-1,1],[-1,-1]],OR=[[1,0],[-1,0],[0,1],[0,-1]];
function side(v){return v===WALL?0:v>0?1:v<0?-1:0}
function typ(v){return v<0?-v:v}
function hasN(t){return t===2||t>=7&&t<=9}
function hasB(t){return t===3||t===5||t===7||t===9}
function hasR(t){return t===4||t===5||t===8||t===9}
var CD=[[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1],[-1,0],[-1,1]]; // N NE E SE S SW W NW, N = forward for that side
function canCap(G,a,v){var z=G.rules.nocap;return !(z&&z[a]&&z[a].indexOf(typ(v))>=0)}
function checks(G,t){var z=G.rules.nocap;return !(z&&z[t]&&z[t].indexOf(6)>=0)}
function isSafe(G,v){if(typ(v)===26)return true;var z=G.rules.safe;return !!(z&&z[side(v)]&&z[side(v)].indexOf(typ(v))>=0)}
function rng(c,i){return Array.isArray(c.r)?c.r[i]:c.r}
var XMV={10:{d:[2,1,2,0,0,0,2,1],r:[2,1,1,0,0,0,1,1],n:false},11:{d:[0,1,0,1,0,1,0,1],r:2,n:true},12:{d:[1,0,1,0,1,0,1,0],r:[0,0,0,0,1,0,0,0],n:false},
  13:{d:[1,1,1,1,1,1,1,1],r:2,n:false},14:{d:[1,1,1,1,1,1,1,1],r:3,n:false},
  15:{d:[1,0,1,0,0,0,1,0],r:[0,0,1,0,0,0,1,0],n:false},16:{d:[1,0,1,0,1,0,1,0],r:1,n:true},17:{d:[1,1,1,1,1,1,1,1],r:[1,0,1,0,1,0,1,0],n:false},
  18:{d:[0,1,1,0,0,0,1,1],r:2,n:false},19:{d:[3,2,3,2,3,2,3,2],r:1,n:false},21:{d:[1,1,0,0,0,0,0,1],r:3,n:true},22:{d:[1,0,1,0,1,0,1,0],r:1,n:false},
  23:{d:[1,1,0,1,1,1,0,1],r:[0,1,0,1,0,1,0,1],n:false},24:{d:[1,3,1,3,1,3,1,3],r:[2,0,2,0,2,0,2,0],n:false},25:{d:[0,0,1,0,1,0,1,0],r:0,n:false},
  26:{d:[2,2,2,2,2,2,2,2],r:1,n:false},27:{d:[1,0,0,0,0,0,0,0],r:2,n:true},28:{d:[1,1,1,1,1,1,1,1],r:0,n:true},
  29:{d:[1,1,1,1,1,1,1,1],r:1,n:false},30:{d:[2,3,1,0,2,0,1,3],r:[0,1,1,0,1,0,1,1],n:false,j:true},31:{d:[1,1,1,1,1,1,1,1],r:1,n:false},32:{d:[1,1,1,1,1,1,1,1],r:1,n:false},
  33:{d:[0,1,0,1,0,1,0,1],r:1,n:false},34:{d:[0,0,0,0,0,0,0,0],r:1,n:false},35:{d:[1,0,1,0,1,0,1,0],r:1,n:false},36:{d:[2,0,2,0,2,0,2,0],r:0,n:false},
  37:{d:[2,2,2,2,2,2,2,2],r:1,n:false},38:{d:[2,0,2,0,2,0,2,0],r:1,n:false},39:{d:[1,1,1,1,1,1,1,1],r:0,n:false,j:1},41:{d:[1,0,1,0,1,0,1,0],r:0,n:false,j:2},42:{d:[0,1,0,1,0,1,0,1],r:3,n:false},49:{d:[1,1,1,1,1,1,1,1],r:1,n:true},50:{d:[1,0,1,0,1,0,1,0],r:4,n:false},40:{d:[1,0,1,0,1,0,1,0],r:2,n:false}};
// special powers: 29 Mole burrows (k20), 30 Sky flies over pieces, 31 Giant stomps, 32 Bomb explodes, 33 Mirror swaps (k21), 34 Portal teleports,
// 35 Ice freezes neighbours, 36 Cannon captures over a screen, 37 Wizard converts (k22), 38 Wind pushes (k23)
function frozen(G,f,s){var W=G.W,H=G.H,x=f%W,y=(f/W)|0;for(var dx=-1;dx<=1;dx++)for(var dy=-1;dy<=1;dy++){if(!dx&&!dy)continue;var nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;if(G.b[ny*W+nx]===-35*s)return true}return false}
function cust(G,t){var m=G.rules.mv;return m&&m[t]?m[t]:(XMV[t]||null)}
function custAttacks(G,f,sq,c){ // does custom piece on f (side s) attack sq?
  var W=G.W,s=side(G.b[f]),x=f%W,y=(f/W)|0,tx=sq%W,ty=(sq/W)|0,dx=tx-x,dy=ty-y;
  if(c.n){var ax=Math.abs(dx),ay=Math.abs(dy);if((ax===1&&ay===2)||(ax===2&&ay===1))return true}
  if(dx!==0&&dy!==0&&Math.abs(dx)!==Math.abs(dy))return false;
  var sx=Math.sign(dx),sy=Math.sign(dy),n=Math.max(Math.abs(dx),Math.abs(dy));if(!n)return false;
  for(var i=0;i<8;i++){if(c.d[i]!==1&&c.d[i]!==3)continue;if(CD[i][0]===sx&&CD[i][1]*s===sy){if(rng(c,i)&&n>rng(c,i))return false;
    if(c.j!==true){var lim=c.j?+c.j:0,bl=0;for(var k=1;k<n;k++)if(G.b[(y+sy*k)*W+x+sx*k]){bl++;if(bl>lim)return false}}return true}}
  return false}
// custom checkmates: {a:mover type (0 any), b:target type (0 any), how:'cap'|'next'|'attack', side:0|1|-1, res:'win'|'lose'|'draw'}
function winCheck(G,m,cap,s){var R=G.rules.win;if(!R||!R.length)return 0;var W=G.W,H=G.H,at=G.b[m.t],ta=typ(at);
  for(var i=0;i<R.length;i++){var r=R[i];if(r.side&&r.side!==s)continue;if(r.a&&r.a!==ta)continue;var hit=false;
    var ts=r.own?s:-s;
    G._wt=-1;if(r.how==='on'){hit=r.sq&&r.sq.indexOf(m.t)>=0}
    else if(r.how==='cap'){hit=!!(cap&&cap!==WALL&&side(cap)===ts&&(!r.b||typ(cap)===r.b));if(hit)G._wt=m.t}
    else if(r.how==='next'){var x=m.t%W,y=(m.t/W)|0;for(var dx=-1;dx<=1&&!hit;dx++)for(var dy=-1;dy<=1;dy++){if(!dx&&!dy)continue;var nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;var v=G.b[ny*W+nx];if(v&&v!==WALL&&side(v)===ts&&(!r.b||typ(v)===r.b)){hit=true;G._wt=ny*W+nx;break}}}
    else if(r.how==='attack'){var t0=G.turn;G.turn=s;var cs=gen(G,s,{capsOnly:true,capOwn:!!r.own});G.turn=t0;for(var j=0;j<cs.length;j++){var c=cs[j];if(c.f!==m.t)continue;var v2=G.b[c.t];if(v2&&side(v2)===ts&&(!r.b||typ(v2)===r.b)){hit=true;G._wt=c.t;break}}}
    if(hit)return r.res==='win'?1:r.res==='lose'?-1:2}
  return 0}
function newGame(W,H){return{W:W,H:H,b:new Int16Array(W*H),mv:new Uint8Array(W*H),turn:1,ep:-1,
  rules:{castle:true,ep:true,check:true,promo:[5,4,3,2],kingCapture:false}}}
function clone(G){return{vd:G.vd,ro:G.ro,W:G.W,H:G.H,b:G.b.slice(),mv:G.mv.slice(),turn:G.turn,ep:G.ep,hid:G.hid?G.hid.map(function(o){return{q:o.q,v:o.v,n:o.n,sd:o.sd,wl:o.wl,cd:o.cd}}):[],rules:JSON.parse(JSON.stringify(G.rules))}}
function attacked(G,sq,by){
  var W=G.W,H=G.H,b=G.b,x=sq%W,y=(sq/W)|0,i,d,nx,ny,v,t,k;
  for(i=0;i<8;i++){nx=x+KN[i][0];ny=y+KN[i][1];if(nx<0||ny<0||nx>=W||ny>=H)continue;v=b[ny*W+nx];if(side(v)===by&&hasN(typ(v))&&!cust(G,typ(v))&&checks(G,typ(v)))return true}
  for(i=0;i<4;i++){d=DG[i];nx=x+d[0];ny=y+d[1];k=1;
    while(nx>=0&&ny>=0&&nx<W&&ny<H){v=b[ny*W+nx];if(v){if(side(v)===by){t=typ(v);if(!cust(G,t)&&checks(G,t)&&(hasB(t)||(k===1&&(t===6||(t===1&&d[1]===-by)))))return true}break}nx+=d[0];ny+=d[1];k++}}
  for(i=0;i<4;i++){d=OR[i];nx=x+d[0];ny=y+d[1];k=1;
    while(nx>=0&&ny>=0&&nx<W&&ny<H){v=b[ny*W+nx];if(v){if(side(v)===by){t=typ(v);if(!cust(G,t)&&checks(G,t)&&(hasR(t)||(k===1&&t===6)))return true}break}nx+=d[0];ny+=d[1];k++}}
  for(i=0;i<b.length;i++){v=b[i];if(!G.rules.mv&&typ(v)<10)continue;if(v&&side(v)===by){if(isCloud(typ(v))){if(cloudHits(G,i,sq))return true;continue}if(typ(v)===36&&!(G.rules.mv&&G.rules.mv[36])&&cannonHits(G,i,sq))return true;if(typ(v)===34&&!(G.rules.mv&&G.rules.mv[34])){var pdx=Math.abs(i%W-x),pdy=Math.abs(((i/W)|0)-y),pc=Math.max(pdx,pdy);if(pc>=2&&pc<=3)return true}var c=cust(G,typ(v));if(c&&checks(G,typ(v))&&custAttacks(G,i,sq,c))return true}}
  return false}
function cannonHits(G,f,sq){var W=G.W,x=f%W,y=(f/W)|0,tx=sq%W,ty=(sq/W)|0;if(x!==tx&&y!==ty)return false;
  var sx=Math.sign(tx-x),sy=Math.sign(ty-y),n=0,cx=x+sx,cy=y+sy;while(cx!==tx||cy!==ty){if(G.b[cy*W+cx])n++;cx+=sx;cy+=sy}return n===1}
function kings(G,s){var r=[],b=G.b;for(var i=0;i<b.length;i++)if(b[i]===6*s)r.push(i);return r}
function inCheck(G,s){var b=G.b;for(var i=0;i<b.length;i++)if(b[i]===6*s&&attacked(G,i,-s))return true;return false}
// move: {f,t,p:promo type,k:0 normal 1 double 2 ep 3 castle,r:rook from,rt:rook to}
function gen(G,s,o){
  o=o||{};var W=G.W,H=G.H,b=G.b,out=[],capOwn=!!o.capOwn,capsOnly=!!o.capsOnly;
  function add(f,t,k){var v=b[t];if(v===WALL)return false;if(v&&(isSafe(G,v)||!canCap(G,typ(b[f]),v)))return false;if(v&&side(v)===s&&!capOwn)return false;
    if(v&&typ(v)===6&&side(v)===s)return false;
    if(capsOnly&&!v)return true;out.push({f:f,t:t,k:k||0});return !v}
  for(var f=0;f<b.length;f++){var v=b[f];if(side(v)!==s)continue;var t=typ(v),x=f%W,y=(f/W)|0,i,nx,ny,d;
    if(t!==6&&frozen(G,f,s))continue;
    if(isCloud(t)){cloudMoves(G,f,s,out,capsOnly);continue}
    if(((t>=29&&t<=41)||t===49||t===50)&&!(G.rules.mv&&G.rules.mv[t]))specials(G,f,t,s,x,y,out,capsOnly);
    var cu=cust(G,t);
    if(cu){if(cu.n)for(i=0;i<8;i++){nx=x+KN[i][0];ny=y+KN[i][1];if(nx>=0&&ny>=0&&nx<W&&ny<H)add(f,ny*W+nx)}
      for(i=0;i<8;i++){var md=cu.d[i];if(!md)continue;var sx=CD[i][0],sy=CD[i][1]*s;nx=x+sx;ny=y+sy;var steps=0;
        var lim=rng(cu,i),jl=cu.j===true?1e9:(+cu.j||0),jb=0;while(nx>=0&&ny>=0&&nx<W&&ny<H&&(!lim||steps<lim)){steps++;var tq2=ny*W+nx,tv2=b[tq2];
          if(!tv2){if(md!==3&&!capsOnly)out.push({f:f,t:tq2,k:0})}
          else{if(md!==2&&tv2!==WALL&&!isSafe(G,tv2)&&canCap(G,t,tv2)&&(side(tv2)===-s||(capOwn&&typ(tv2)!==6)))out.push({f:f,t:tq2,k:0});if(tv2===WALL||++jb>jl)break}
          nx+=sx;ny+=sy}}
      continue}
    if(t===1){var dy=s,ny1=y+dy,last=s>0?H-1:0;
      if(ny1>=0&&ny1<H){
        if(!b[ny1*W+x]&&!capsOnly){pushP(f,ny1*W+x,0,ny1===last);
          var ny2=y+2*dy;if(!G.mv[f]&&ny2>=0&&ny2<H&&!b[ny2*W+x]&&!(o.noDouble))pushP(f,ny2*W+x,1,ny2===last)}
        for(var dx=-1;dx<=1;dx+=2){nx=x+dx;if(nx<0||nx>=W)continue;var tq=ny1*W+nx,tv=b[tq];
          if(tv&&tv!==WALL&&!isSafe(G,tv)&&canCap(G,1,tv)&&(side(tv)===-s||(capOwn&&typ(tv)!==6)))pushP(f,tq,0,ny1===last);
          else if(!tv&&G.rules.ep&&tq===G.ep&&!isSafe(G,b[tq-s*W]))out.push({f:f,t:tq,k:2})}}
      continue}
    if(hasN(t))for(i=0;i<8;i++){nx=x+KN[i][0];ny=y+KN[i][1];if(nx>=0&&ny>=0&&nx<W&&ny<H)add(f,ny*W+nx)}
    if(hasB(t))for(i=0;i<4;i++){d=DG[i];nx=x+d[0];ny=y+d[1];while(nx>=0&&ny>=0&&nx<W&&ny<H){if(!add(f,ny*W+nx))break;nx+=d[0];ny+=d[1]}}
    if(hasR(t))for(i=0;i<4;i++){d=OR[i];nx=x+d[0];ny=y+d[1];while(nx>=0&&ny>=0&&nx<W&&ny<H){if(!add(f,ny*W+nx))break;nx+=d[0];ny+=d[1]}}
    if(t===6){for(i=0;i<4;i++){d=DG[i];nx=x+d[0];ny=y+d[1];if(nx>=0&&ny>=0&&nx<W&&ny<H)add(f,ny*W+nx);d=OR[i];nx=x+d[0];ny=y+d[1];if(nx>=0&&ny>=0&&nx<W&&ny<H)add(f,ny*W+nx)}
      if(G.rules.castle&&!G.mv[f]&&!capsOnly&&!attacked(G,f,-s)){
        for(var dir=-1;dir<=1;dir+=2){var rx=x+dir;while(rx>=0&&rx<W&&!b[y*W+rx])rx+=dir;
          if(rx<0||rx>=W)continue;var rq=y*W+rx;if(b[rq]!==4*s||G.mv[rq])continue;if(Math.abs(rx-x)<3)continue;
          var kt=x+2*dir,ok=true;for(var cx=x+dir;cx!==kt+dir;cx+=dir){if(cx!==rx&&b[y*W+cx]){ok=false;break}if(attacked(G,y*W+cx,-s)){ok=false;break}}
          if(ok)out.push({f:f,t:y*W+kt,k:3,r:rq,rt:y*W+x+dir})}}}}
  function pushP(f,t,k){out.push({f:f,t:t,k:k})}
  // promotions: which pieces, on which squares, into what (per side)
  var P=promoRule(G,s);if(!P.from.length||!P.to.length)return out;var res=[];
  for(var i2=0;i2<out.length;i2++){var m=out[i2],pt=typ(b[m.f]);
    if(m.k!==3&&P.from.indexOf(pt)>=0&&isPromoSq(G,s,m.t,P)){if(pt!==1)res.push(m);
      for(var j=0;j<P.to.length;j++)if(P.to[j]!==pt)res.push({f:m.f,t:m.t,k:m.k,p:P.to[j]})}
    else res.push(m)}
  return res}
function specials(G,f,t,s,x,y,out,capsOnly){var W=G.W,H=G.H,b=G.b,nx,ny,q,v,dx,dy;
  if(t===49&&!capsOnly&&banjoHits(G,f,s).length)out.push({f:f,t:f,k:27});
  if(t===50&&!capsOnly&&!(G.hid||[]).some(function(o){return o.cd===s}))for(dx=-3;dx<=3;dx++)for(dy=-3;dy<=3;dy++){if(Math.max(Math.abs(dx),Math.abs(dy))<2)continue;nx=x+dx;ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;q=ny*W+nx;if(!b[q])out.push({f:f,t:q,k:28})}
  if(t===29&&!capsOnly)out.push({f:f,t:f,k:20});
  if(t===41&&!capsOnly)for(dx=-1;dx<=1;dx++)for(dy=-1;dy<=1;dy++){if(!dx&&!dy)continue;nx=x+dx;ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;q=ny*W+nx;if(!b[q]&&!(G.hid||[]).some(function(o){return o.q===q}))out.push({f:f,t:q,k:25})}
  if(t===39&&!capsOnly)for(dx=-1;dx<=1;dx++)for(dy=-1;dy<=1;dy++){if(!dx&&!dy)continue;nx=x+dx;ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;q=ny*W+nx;if(!b[q])out.push({f:f,t:q,k:24})}
  if(t===33)for(dx=-2;dx<=2;dx++)for(dy=-2;dy<=2;dy++){if(!dx&&!dy)continue;nx=x+dx;ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;q=ny*W+nx;v=b[q];if(v&&v!==WALL&&side(v)===s&&!capsOnly)out.push({f:f,t:q,k:21})}
  if(t===34)for(dx=-3;dx<=3;dx++)for(dy=-3;dy<=3;dy++){if(Math.max(Math.abs(dx),Math.abs(dy))<2)continue;nx=x+dx;ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;q=ny*W+nx;v=b[q];if(!v||(v!==WALL&&side(v)===-s&&!isSafe(G,v)&&canCap(G,t,v)))if(!capsOnly||v)out.push({f:f,t:q,k:0})}
  if(t===36)for(var i=0;i<4;i++){var d=OR[i];nx=x+d[0];ny=y+d[1];var scr=false;while(nx>=0&&ny>=0&&nx<W&&ny<H){v=b[ny*W+nx];if(v){if(!scr)scr=true;else{if(v!==WALL&&side(v)===-s&&!isSafe(G,v)&&canCap(G,t,v))out.push({f:f,t:ny*W+nx,k:0});break}}nx+=d[0];ny+=d[1]}}
  if(t===37)for(dx=-1;dx<=1;dx++)for(dy=-1;dy<=1;dy++){if(!dx&&!dy)continue;nx=x+dx;ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;q=ny*W+nx;v=b[q];if(v&&v!==WALL&&side(v)===-s&&typ(v)!==6&&typ(v)!==37&&typ(v)!==28&&!isSafe(G,v))out.push({f:f,t:q,k:22})}
  if(t===38)for(var j=0;j<4;j++){var e2=OR[j];nx=x+e2[0];ny=y+e2[1];if(nx<0||ny<0||nx>=W||ny>=H)continue;q=ny*W+nx;v=b[q];if(!v||v===WALL||typ(v)===6||isSafe(G,v))continue;
    var bx=nx+e2[0],by=ny+e2[1];if(bx<0||by<0||bx>=W||by>=H||!b[by*W+bx])out.push({f:f,t:q,k:23})}}

// clouds: pieces that take several squares. Each square holds its own part type; the part's offset gives the cloud's corner.
var CLP={43:[0,0,43],44:[1,0,43],45:[0,0,45],46:[1,0,45],47:[0,1,45],48:[1,1,45]},CLS={43:[43,44],45:[45,46,47,48]},CLR={43:2,45:4};
function isCloud(t){return t>=43&&t<=48}
function cloudParts(G,q){var W=G.W,H=G.H,v=G.b[q],t=typ(v),s=side(v),P=CLP[t],x=q%W,y=(q/W)|0,ax=x-P[0],ay=y-P[1],L=CLS[P[2]],parts=[];
  for(var i=0;i<L.length;i++){var o=CLP[L[i]],px=ax+o[0],py=ay+o[1];if(px<0||py<0||px>=W||py>=H)continue;var pq=py*W+px;if(G.b[pq]===L[i]*s)parts.push(pq)}
  return{s:s,base:P[2],ax:ax,ay:ay,parts:parts}}
// 0 blocked, 1 free, 2 capture
function cloudStep(G,C,sx,sy,k){var W=G.W,H=G.H,cap=false;for(var i=0;i<C.parts.length;i++){var p=C.parts[i],nx=p%W+sx*k,ny=((p/W)|0)+sy*k;
    if(nx<0||ny<0||nx>=W||ny>=H)return 0;var q=ny*W+nx,v=G.b[q];if(!v||C.parts.indexOf(q)>=0)continue;
    if(v===WALL||side(v)===C.s||isSafe(G,v)||!canCap(G,C.base,v))return 0;cap=true}
  return cap?2:1}
function cloudMoves(G,f,s,out,capsOnly){var C=cloudParts(G,f);if(C.parts[0]!==f)return;var W=G.W,H=G.H,R=CLR[C.base];
  for(var i=0;i<8;i++){var sx=CD[i][0],sy=CD[i][1];for(var k=1;k<=R;k++){var r=cloudStep(G,C,sx,sy,k);if(!r)break;
      if(r===2||!capsOnly)out.push({f:f,t:f+sy*k*W+sx*k,k:30});if(r===2)break}}
  if(C.base===45&&!capsOnly){var seen={};for(var j=0;j<C.parts.length;j++){var p=C.parts[j],x=p%W,y=(p/W)|0;
      for(var dx=-1;dx<=1;dx++)for(var dy=-1;dy<=1;dy++){var nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;var q=ny*W+nx;
        if(G.b[q]||seen[q]||(G.hid||[]).some(function(o){return o.q===q}))continue;seen[q]=1;out.push({f:f,t:q,k:26})}}}}
function cloudHits(G,i,sq){var C=cloudParts(G,i);if(C.parts[0]!==i)return false;var W=G.W,x=sq%W,y=(sq/W)|0,R=CLR[C.base];
  for(var j=0;j<C.parts.length;j++){var p=C.parts[j],dx=x-p%W,dy=y-((p/W)|0),k=Math.max(Math.abs(dx),Math.abs(dy));
    if(!k||k>R||(dx&&dy&&Math.abs(dx)!==Math.abs(dy)))continue;var sx=Math.sign(dx),sy=Math.sign(dy),ok=true;
    for(var n=1;n<k;n++)if(cloudStep(G,C,sx,sy,n)!==1){ok=false;break}
    if(ok&&cloudStep(G,C,sx,sy,k))return true}
  return false}
function banjoHits(G,f,s){var W=G.W,H=G.H,x=f%W,y=(f/W)|0,r=[];for(var dx=-1;dx<=1;dx++)for(var dy=-1;dy<=1;dy++){if(!dx&&!dy)continue;var nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;var q=ny*W+nx,v=G.b[q];
    if(!v||v===WALL||side(v)!==-s||typ(v)===6||isSafe(G,v)||isCloud(typ(v)))continue;var bx=nx+dx,by=ny+dy;if(bx<0||by<0||bx>=W||by>=H)continue;var d=by*W+bx;if(G.b[d])continue;r.push([q,d])}return r}
function fx(G,u,q){u.x.push([q,G.b[q],G.mv[q]])}
function promoRule(G,s){var z=G.rules.pz&&G.rules.pz[s];return z||{from:[1],to:G.rules.promo||[5,4,3,2],sq:null}}
function isPromoSq(G,s,t,P){P=P||promoRule(G,s);if(P.sq)return P.sq.indexOf(t)>=0;if(G.vd){for(var nq=t+s*G.W;nq>=0&&nq<G.b.length;nq+=s*G.W)if(G.vd[nq]!==1)return false;return true}var y=(t/G.W)|0;return s>0?y===G.H-1:y===0}
function make(G,m){
  if(m.k>=20&&m.k<=30)return makeSp(G,m);
  var u0=makeN(G,m),b=G.b,s=u0.turn,v=u0.pv,t=typ(v);u0.x=[];u0.hid=(G.hid||[]).map(function(o){return{q:o.q,v:o.v,n:o.n,sd:o.sd,wl:o.wl,cd:o.cd}});
  if(t===31){var W=G.W,H=G.H,x=m.t%W,y=(m.t/W)|0;for(var i=0;i<4;i++){var nx=x+OR[i][0],ny=y+OR[i][1];if(nx<0||ny<0||nx>=W||ny>=H)continue;var q=ny*W+nx,w=b[q];if(w&&w!==WALL&&side(w)===-s&&typ(w)!==6&&!isSafe(G,w)){fx(G,u0,q);b[q]=0}}}
  if(t===32&&u0.cap&&u0.cap!==WALL){var W2=G.W,H2=G.H,x2=m.t%W2,y2=(m.t/W2)|0;for(var dx=-1;dx<=1;dx++)for(var dy=-1;dy<=1;dy++){var px=x2+dx,py=y2+dy;if(px<0||py<0||px>=W2||py>=H2)continue;var q2=py*W2+px,w2=b[q2];if(w2&&w2!==WALL&&typ(w2)!==6&&!isSafe(G,w2)){fx(G,u0,q2);b[q2]=0}}}
  hidTick(G,u0,s);return u0}
function hidTick(G,u,s){if(!G.hid||!G.hid.length)return;var keep=[];for(var i=0;i<G.hid.length;i++){var o=G.hid[i];if((o.wl||o.cd||side(o.v))!==s){keep.push(o);continue}o.n--;
    if(o.cd){if(o.n>0)keep.push(o);continue}
    if(o.wl){if(o.n>0)keep.push(o);else if(G.b[o.q]===WALL){fx(G,u,o.q);G.b[o.q]=0}continue}
    if(o.n>0){keep.push(o);continue}var w=G.b[o.q];if(w&&(o.sd||w===WALL||side(w)===s||typ(w)===6)){o.n=1;keep.push(o);continue}fx(G,u,o.q);G.b[o.q]=o.v;G.mv[o.q]=1}
  G.hid=keep}
function makeSp(G,m){var b=G.b,v=b[m.f],s=side(v),u={m:m,sp:1,x:[],ep:G.ep,turn:G.turn,hid:(G.hid||[]).map(function(o){return{q:o.q,v:o.v,n:o.n,sd:o.sd,wl:o.wl,cd:o.cd}})};
  if(m.k===20){fx(G,u,m.f);if(!G.hid)G.hid=[];G.hid.push({q:m.f,v:v,n:6});b[m.f]=0}
  else if(m.k===21){fx(G,u,m.f);fx(G,u,m.t);var w=b[m.t];b[m.t]=v;b[m.f]=w;G.mv[m.t]=1;G.mv[m.f]=1}
  else if(m.k===22){fx(G,u,m.t);b[m.t]=-b[m.t]}
  else if(m.k===24){fx(G,u,m.t);b[m.t]=40*s;G.mv[m.t]=1}
  else if(m.k===27){banjoHits(G,m.f,s).forEach(function(p){fx(G,u,p[0]);fx(G,u,p[1]);b[p[1]]=b[p[0]];b[p[0]]=0;G.mv[p[1]]=1})}
  else if(m.k===28){fx(G,u,m.f);fx(G,u,m.t);b[m.t]=v;b[m.f]=0;G.mv[m.t]=1;if(!G.hid)G.hid=[];G.hid.push({q:-1,v:0,n:4,cd:s})}
  else if(m.k===26){fx(G,u,m.t);b[m.t]=WALL;if(!G.hid)G.hid=[];G.hid.push({q:m.t,v:0,n:4,wl:s})}
  else if(m.k===30){var C=cloudParts(G,m.f),d=m.t-m.f,vs=[];C.parts.forEach(function(p){fx(G,u,p);fx(G,u,p+d);vs.push(b[p])});C.parts.forEach(function(p){if(b[p+d]&&C.parts.indexOf(p+d)<0)u.cap=b[p+d]});C.parts.forEach(function(p){b[p]=0;G.mv[p]=0});C.parts.forEach(function(p,i){b[p+d]=vs[i];G.mv[p+d]=1})}
  else if(m.k===25){if(!G.hid)G.hid=[];G.hid.push({q:m.t,v:42*s,n:4,sd:1})}
  else if(m.k===23){var d=m.t-m.f,q=m.t+d,W=G.W,ok=true,tx=m.t%W,qx=tx+((d===1)?1:(d===-1)?-1:0);
    if(q<0||q>=b.length||qx<0||qx>=W)ok=false;fx(G,u,m.f);fx(G,u,m.t);if(ok){fx(G,u,q);b[q]=b[m.t];G.mv[q]=1}b[m.t]=v;b[m.f]=0;G.mv[m.t]=1}
  G.ep=-1;G.turn=-G.turn;hidTick(G,u,s);return u}
function makeN(G,m){
  var b=G.b,u={m:m,pv:b[m.f],cap:b[m.t],mvf:G.mv[m.f],mvt:G.mv[m.t],ep:G.ep,turn:G.turn,epCap:0,epSq:-1};
  var v=b[m.f];b[m.t]=m.p?(m.p===WALL?WALL:m.p*side(v)):v;b[m.f]=0;G.mv[m.t]=1;G.mv[m.f]=0;G.ep=-1;
  if(m.k===1)G.ep=m.f+(m.t-m.f)/2;
  if(m.k===2){var cs=m.t-side(v)*G.W;u.epSq=cs;u.epCap=b[cs];b[cs]=0}
  if(m.k===3){u.rv=b[m.r];u.rmv=G.mv[m.r];b[m.rt]=b[m.r];b[m.r]=0;G.mv[m.rt]=1}
  G.turn=-G.turn;return u}
function unmake(G,u){if(u.x)for(var i=u.x.length-1;i>=0;i--){var z=u.x[i];G.b[z[0]]=z[1];G.mv[z[0]]=z[2]}
  if(u.hid!==undefined)G.hid=u.hid;if(u.sp){G.ep=u.ep;G.turn=u.turn;return}unmakeN(G,u)}
function unmakeN(G,u){var m=u.m,b=G.b;var v=b[m.t];
  if(m.k===3){b[m.r]=u.rv;b[m.rt]=0;G.mv[m.r]=u.rmv;G.mv[m.rt]=0}
  b[m.f]=u.pv;b[m.t]=u.cap;G.mv[m.f]=u.mvf;G.mv[m.t]=u.mvt;
  if(m.k===2){b[u.epSq]=u.epCap}
  G.ep=u.ep;G.turn=u.turn}
function legal(G,s,o){var ms=gen(G,s,o);if(!G.rules.check)return ms;var r=[];
  for(var i=0;i<ms.length;i++){var u=make(G,ms[i]);if(!inCheck(G,s))r.push(ms[i]);unmake(G,u)}return r}
// ---------- evaluation ----------
function evaluate(G){ // from white's view, centipawns
  var W=G.W,H=G.H,b=G.b,cx=(W-1)/2,cy=(H-1)/2,s=0,np=0,i,v,t,x,y,c,bw=0,bb=0;
  for(i=0;i<b.length;i++){v=b[i];if(v&&v!==WALL){t=typ(v);if(t!==1&&t!==6)np+=VAL[t]}}
  var end=np<2600;
  for(i=0;i<b.length;i++){v=b[i];if(!v||v===WALL)continue;t=typ(v);c=side(v);x=i%W;y=(i/W)|0;
    var cen=-(Math.abs(x-cx)+Math.abs(y-cy)),rel=c>0?y:H-1-y,sc=VAL[t];
    if(t===1){sc+=rel*(end?14:7)+(rel>=H-2?30:0)-Math.abs(x-cx)*2}
    else if(t===2)sc+=cen*7;
    else if(t===3){sc+=cen*3;if(c>0)bw++;else bb++}
    else if(t===4)sc+=(rel===H-2?18:0)+cen*1;
    else if(t===5)sc+=cen*2;
    else if(t===6)sc+=end?cen*8:(rel===0?20:-rel*12)+(Math.abs(x-cx)>1?10:0);
    else sc+=cen*4;
    s+=c*sc}
  if(bw>=2)s+=30;if(bb>=2)s-=30;
  return s}
// ---------- search ----------
var MATE=100000;
function Search(G,opt){this.G=G;this.nodes=0;this.stop=false;this.t0=Date.now();this.tl=opt.time||1500;this.capOwn=!!opt.capOwn;this.capSide=opt.capSide||0}
Search.prototype.order=function(ms){var b=this.G.b;for(var i=0;i<ms.length;i++){var m=ms[i],c=b[m.t];m.o=(c&&side(c)!==side(b[m.f])?VAL[typ(c)]*10-VAL[typ(b[m.f])]:0)+(m.p?VAL[m.p]:0)}ms.sort(function(a,b){return b.o-a.o});return ms};
Search.prototype.moves=function(s,caps){return gen(this.G,s,{capOwn:this.capOwn&&s===this.capSide,capsOnly:caps})};
Search.prototype.q=function(a,be,ply){var G=this.G;this.nodes++;var s=G.turn;var sp=evaluate(G)*s;if(sp>=be)return sp;if(sp>a)a=sp;if(ply>8)return sp;
  var ms=this.order(gen(G,s,{capsOnly:true}));
  for(var i=0;i<ms.length;i++){var m=ms[i];if(!G.b[m.t]||side(G.b[m.t])===s)continue;var u=make(G,m);
    if(G.rules.check&&inCheck(G,s)){unmake(G,u);continue}
    var wq=winCheck(G,m,u.cap,s);var sc=wq===1?MATE-ply:wq===-1?-MATE+ply:wq===2?0:typ(u.cap)===6?MATE:-this.q(-be,-a,ply+1);unmake(G,u);if(sc>=be)return sc;if(sc>a)a=sc}
  return a};
Search.prototype.ab=function(d,a,be,ply){var G=this.G;
  if((this.nodes++&1023)===0&&Date.now()-this.t0>this.tl)this.stop=true;if(this.stop)return 0;
  if(d<=0)return this.useQ?this.q(a,be,ply):evaluate(G)*G.turn;
  var s=G.turn,ms=this.order(this.moves(s)),any=false,best=-MATE*2;
  for(var i=0;i<ms.length;i++){var m=ms[i],u=make(G,m);
    if(G.rules.check&&inCheck(G,s)){unmake(G,u);continue}any=true;
    var wc=winCheck(G,m,u.cap,s);var sc=wc===1?MATE-ply:wc===-1?-MATE+ply:wc===2?0:(u.cap&&typ(u.cap)===6&&side(u.cap)===-s)?MATE-ply:-this.ab(d-1,-be,-a,ply+1);unmake(G,u);
    if(sc>best)best=sc;if(sc>a)a=sc;if(a>=be)break}
  if(!any){if(G.rules.check&&inCheck(G,s))return -MATE+ply;if(kings(G,s).length===0&&!G.rules.check)return evaluate(G)*s;return G.rules.stale==='win'?-MATE+ply:G.rules.stale==='lose'?MATE-ply:0}
  return best};
// Elo -> how the bot thinks
function eloStyle(elo){elo=Math.max(100,Math.min(3200,elo));
  return{depth:elo<500?1:elo<1000?2:elo<1500?3:elo<2100?4:elo<2700?5:6,
    q:elo>=900,noise:Math.max(0,(2300-elo)/2200*170),blunder:Math.max(0,(1000-elo)/900*0.45),
    time:elo<1500?700:elo<2200?1400:2600}}
function think(G,opt){ // returns {move,score}
  var st=eloStyle(opt.elo||1500),s=G.turn;
  var ms=legal(G,s,{capOwn:!!opt.capOwn});if(!ms.length)return{move:null};
  if(Math.random()<st.blunder)return{move:ms[(Math.random()*ms.length)|0],score:0,blunder:true};
  var S=new Search(G,{time:opt.time||st.time,capOwn:opt.capOwn,capSide:s});S.useQ=st.q;
  var scores=null;
  for(var d=1;d<=st.depth;d++){var sc=[],best=-MATE*2;S.order(ms);
    if(scores)ms.sort(function(a,b){return b.sc-a.sc});
    for(var i=0;i<ms.length;i++){var u=make(G,ms[i]);var low=Math.max(-MATE*2,best-st.noise-1);
      var wc=winCheck(G,ms[i],u.cap,s);var v=wc===1?MATE:wc===-1?-MATE:wc===2?0:(u.cap&&typ(u.cap)===6&&side(u.cap)===-s)?MATE:-S.ab(d-1,-MATE*2,-low,1);unmake(G,u);if(S.stop)break;ms[i].tsc=v;if(v>best)best=v}
    if(S.stop&&d>1)break;for(i=0;i<ms.length;i++)ms[i].sc=ms[i].tsc;scores=true;if(best>=MATE-50)break}
  var top=-MATE*3;for(i=0;i<ms.length;i++)if(ms[i].sc>top)top=ms[i].sc;
  var pool=ms.filter(function(m){return m.sc>=top-st.noise&&(top<MATE-200||m.sc>=top)});
  var wsum=0,wts=pool.map(function(m){var w=st.noise?Math.exp((m.sc-top)/(st.noise/2.5+1)):(m.sc===top?1:0);wsum+=w;return w});
  var r=Math.random()*wsum;for(i=0;i<pool.length;i++){r-=wts[i];if(r<=0)return{move:pool[i],score:pool[i].sc*s,nodes:S.nodes}}
  return{move:pool[0],score:pool[0].sc*s}}
function mateThreat(G,n,tl){if(!G.rules.check)return null;var t0=Date.now(),stop=false;
  function mi(d){var s=G.turn,ms=gen(G,s,{});for(var i=0;i<ms.length;i++){if(Date.now()-t0>tl){stop=true;return null}var m=ms[i],u=make(G,m);
      if(inCheck(G,s)||!inCheck(G,-s)){unmake(G,u);continue}
      var rep=legal(G,-s,{}),ok=false;if(!rep.length){unmake(G,u);return m}
      if(d>1){ok=true;for(var j=0;j<rep.length;j++){var u2=make(G,rep[j]),r2=mi(d-1);unmake(G,u2);if(!r2){ok=false;break}}}
      unmake(G,u);if(stop)return null;if(ok)return m}
    return null}
  for(var d=1;d<=n;d++){var m=mi(d);if(m)return{n:d,f:m.f,t:m.t};if(stop)break}return null}
function evalPos(G,ms){var S=new Search(G,{time:ms||250});S.useQ=true;var s=G.turn,best=0;
  for(var d=1;d<=3;d++){var v=S.ab(d,-MATE*2,MATE*2,0);if(S.stop)break;best=v}return best*s}

var TNAME={1:'Pawn',2:'Knight',3:'Bishop',4:'Rook',5:'Queen',6:'King',7:'Archbishop',8:'Chancellor',9:'Amazon',10:'Winged pawn',11:'Lunar',12:'Comet',13:'Star',14:'Sun',15:'Rocket',16:'Ghost',17:'Volcano',18:'Magnet',19:'Hourglass',21:'Kite',22:'Boulder',23:'Bolt',24:'Tornado',25:'Anchor',26:'Shield',27:'Key',28:'Universe',29:'Drill',30:'Sky',31:'Giant',32:'Bomb',33:'Mirror',34:'Portal',35:'Ice',36:'Cannon',37:'Wizard',38:'Wind',20:'Wall'};
var TCH={20:'W',1:'',2:'N',3:'B',4:'R',5:'Q',6:'K',7:'A',8:'C',9:'M',10:'Y',11:'L',12:'O',13:'S',14:'U',15:'E',16:'G',17:'D',18:'X',19:'F',21:'H',22:'T',23:'V',24:'Z',25:'J',26:'I',27:'Ky',28:'Uv',29:'Dr',30:'Sk',31:'Gi',32:'Bo',33:'Mi',34:'Po',35:'Ic',36:'Ca',37:'Wz',38:'Wi'};
var PDESC={1:'Moves 1 square forward, or 2 on its first move. Takes 1 square diagonally forward. Turns into a better piece at the far end',2:'Jumps in an L shape: 2 squares one way, then 1 to the side. Jumps over pieces',3:'Moves and takes diagonally, any distance',4:'Moves and takes in straight lines, any distance',5:'Moves and takes in any straight or diagonal line, any distance',6:'Steps 1 square in any direction. Keep it safe: if it is checkmated, you lose',7:'Moves like a bishop or jumps like a knight',8:'Moves like a rook or jumps like a knight',9:'Moves like a queen or jumps like a knight',10:'Moves up to 2 squares forward or 1 square sideways without taking. Moves or takes 1 square diagonally forward',11:'Moves diagonally up to 2 squares, or jumps like a knight',12:'Moves like a rook, but only 1 square backward',13:'Moves 1 or 2 squares in any direction',14:'Moves 1 to 3 squares in any direction',15:'Flies straight forward any distance, or steps 1 square sideways',16:'Steps 1 square straight, or jumps like a knight',17:'Moves like a bishop, or steps 1 square straight',18:'Moves up to 2 squares sideways or diagonally forward',19:'Moves 1 square diagonally without taking. Takes 1 square straight',21:'Moves up to 3 squares forward or diagonally forward, or jumps like a knight',22:'Steps 1 square straight',23:'Moves straight up and down any distance, or 1 square diagonally',24:'Moves up to 2 squares straight. Takes diagonally, any distance, like a bishop',25:'Moves like a rook, but never forward',26:'Steps 1 square in any direction but can never take. It can never be taken either',27:'Moves up to 2 squares forward, or jumps like a knight',28:'The main piece. Moves like a queen or jumps like a knight'};
Object.assign(PDESC,{49:'Moves 1 square in any direction or jumps like a knight. Banjo: tap Riebeck twice, then tap him again to play. Every enemy next to him gets pushed 1 square away (uses your turn)',50:'Moves like a rook, but only up to 4 squares. Jetpack: tap the Hatchling twice, then tap an empty square 2 or 3 squares away to fly there, even over pieces (uses your turn). Needs 3 of your turns to recharge',43:'Takes up 2 squares. Moves up to 2 squares in any direction. One capture only chips half of it off, so it takes two captures to get rid of it',45:'Takes up a 2 by 2 block of squares and needs 4 captures to get rid of it. Moves like a queen, but only up to 4 squares. Wall: tap it twice, then tap an empty square next to it to put up a wall that lasts 3 of your moves (uses your turn)',41:'Moves like a rook and can hop over up to 2 pieces. Plant: tap Sprout twice, then tap an empty square next to them to plant a seed (uses your turn). After 3 of your turns it grows into a Strawberry pawn. Starts next to Cosmo',42:'Grown from Sprout\'s seeds. Moves like a bishop, but only 3 squares',39:'Moves like a queen and can hop over 1 piece. Bake: tap Cosmo twice, then tap an empty square next to it to bake a Caramel pawn there (uses your turn). Starts on her own square that sticks out from the middle of the board',40:'Baked by Cosmo. Moves like a rook, but only 2 squares',29:'Tap it twice to drill under the board. It hides for 5 of your moves, then comes back up and takes whatever enemy is on top',30:'Flies straight forward over any pieces. Takes one square diagonally forward, and steps one square sideways or back',32:'When it takes a piece it explodes, wiping out everything around it (not kings)',33:'Swaps places with any of your pieces up to 2 squares away',34:'Teleports to any square 2 or 3 away, even onto an enemy',36:'Moves like a rook. Takes by jumping over exactly one piece'});
export { WALL, VAL, newGame, legal, make, unmake, inCheck, think, side, typ, TNAME, TCH, PDESC, Search };
