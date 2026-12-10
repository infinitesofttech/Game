"use strict";
/* ---- sky life: clouds, birds, far festival kites ---- */
function skyPoint(yawDeg,elDeg){const y=yawDeg*rad,el=elDeg*rad,cc=cam(V(EYE.x+Math.sin(y)*Math.cos(el)*900,EYE.y+Math.sin(el)*900,EYE.z+Math.cos(y)*Math.cos(el)*900));if(cc.z<.2)return null;const p=scr(cc);return p[0]<-W*.3||p[0]>W*1.3||p[1]<-H*.3||p[1]>H*1.1?null:p}
function drawCloud(c){const p=skyPoint(c.yaw+performance.now()/1000*(.5+c.o),c.el);if(!p)return;const[x,y]=p,R=c.sz*H*.8;
 for(let i=0;i<c.n;i++){const ox=(i-c.n/2)*R*.8,oy=Math.sin(i*2+c.o*9)*R*.14,rr=R*(.55+.3*Math.sin(i*1.7+c.o*5));const gr=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,rr),a=S.env%3==0?"255,226,205":"255,255,255";gr.addColorStop(0,`rgba(${a},.38)`);gr.addColorStop(.6,`rgba(${a},.2)`);gr.addColorStop(1,`rgba(${a},0)`);g.fillStyle=gr;g.beginPath();g.arc(x+ox,y+oy,rr,0,7);g.fill()}}
/* ---- kite paper designs ---- */
const DESIGNS={};
function design(id){if(DESIGNS[id])return DESIGNS[id];const c=document.createElement("canvas");c.width=c.height=320;const x=c.getContext("2d"),key=id,family=Math.floor(id/6);id%=6;
 let seed=97+key*131;const r=()=>(seed=(seed*16807)%2147483647)/2147483647;x.scale(2,2);
 const P4=(pts,f)=>{x.fillStyle=f;x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.fill()},dsc=(a,b,R,f)=>{x.fillStyle=f;x.beginPath();x.arc(a,b,R,0,7);x.fill()};
 const line=(a,b,col,w)=>{x.strokeStyle=col;x.lineWidth=w;x.beginPath();x.moveTo(...a);x.lineTo(...b);x.stroke()};
 // paper sags a little between the bamboo ends, so no edge is ruler straight
 const outline=()=>{x.beginPath();x.moveTo(80,4);x.quadraticCurveTo(121,34,156,70);x.quadraticCurveTo(111,107,80,152);x.quadraticCurveTo(49,107,4,70);x.quadraticCurveTo(39,34,80,4);x.closePath()};
 x.save();outline();x.clip();x.filter=family?`hue-rotate(${family*80}deg) saturate(1.15)`:"none";
 x.fillStyle=["#f58a1f","#1f66c0","#17773c","#bb2230","#67309a","#17181d"][id];x.fillRect(0,0,160,160);
 if(id==0){P4([[0,0],[160,0],[160,56],[0,56]],"#f7922e");P4([[0,56],[160,58],[160,100],[0,98]],"#f6f1e4");P4([[0,98],[160,100],[160,160],[0,160]],"#157a1c");x.strokeStyle="#153f8c";x.lineWidth=3.5;x.beginPath();x.arc(80,77,16,0,7);x.stroke();for(let i=0;i<12;i++){const q=i*.524;line([80,77],[80+Math.cos(q)*15,77+Math.sin(q)*15],"#153f8c",1)}}
 if(id==1){dsc(80,66,34,"#f4efe2");dsc(92,58,30,"#1f66c0");P4([[104,46],[109,62],[126,62],[112,72],[118,90],[104,79],[91,89],[96,72],[84,62],[100,62]],"#f7cb3a")}
 if(id==2){P4([[80,0],[160,70],[80,70]],"#f2c433");P4([[80,70],[0,70],[80,160]],"#f2c433");dsc(80,70,22,"#f4efe2");dsc(80,70,11,"#bb2230")}
 if(id==3){for(let i=-2;i<5;i++)P4([[i*40,0],[i*40+20,0],[i*40+100,160],[i*40+80,160]],"#f4ce6c");dsc(80,64,26,"#17181d");dsc(80,64,12,"#f4efe2")}
 if(id==4){P4([[0,70],[80,45],[160,70],[80,95]],"#33bfb0");P4([[80,0],[100,70],[80,160],[60,70]],"#ee5c9b")}
 if(id==5){P4([[16,60],[46,66],[64,46],[72,70],[80,62],[88,70],[96,46],[114,66],[144,60],[118,98],[98,86],[80,116],[62,86],[42,98]],"#d4202f")}
 x.filter="none";
 // thin tissue: each panel catches the light differently, with the sun glowing through
 P4([[0,0],[80,0],[80,160],[0,160]],"rgba(255,255,255,.07)");P4([[80,0],[160,0],[160,160],[80,160]],"rgba(30,10,0,.10)");
 P4([[0,70],[80,40],[160,70],[160,160],[0,160]],"rgba(30,10,0,.07)");
 {const gl=x.createRadialGradient(62,52,0,62,52,92);gl.addColorStop(0,"rgba(255,245,205,.36)");gl.addColorStop(1,"rgba(255,245,205,0)");x.fillStyle=gl;x.fillRect(0,0,160,160)}
 for(let i=0;i<22;i++){const a=r()*160,b=r()*150;P4([[a,b],[a+(r()-.5)*56,b+r()*30],[a+(r()-.5)*40,b-r()*30]],r()<.5?"rgba(255,255,255,.055)":"rgba(0,0,0,.055)")} // crumples
 for(let i=0;i<16;i++){const a=r()*160,b=r()*155,dx=(r()-.5)*44,dy=(r()-.5)*30;line([a,b],[a+dx,b+dy],"rgba(255,255,255,.16)",.7);line([a+.8,b+.9],[a+dx+.8,b+dy+.9],"rgba(0,0,0,.14)",.7)} // creases
 for(let i=0;i<2600;i++){x.fillStyle=r()<.5?"rgba(255,255,255,.16)":"rgba(0,0,0,.13)";x.fillRect(r()*160,r()*158,.6+r(),.6)} // grain
 outline();x.strokeStyle="rgba(255,248,230,.28)";x.lineWidth=7;x.stroke(); // the glued, doubled edge
 for(const[a,b,w,h]of[[73,6,14,11],[5,63,13,13],[142,63,13,13],[73,138,14,11],[72,66,16,12]]){x.save();x.translate(a+w/2,b+h/2);x.rotate((r()-.5)*.35);x.fillStyle="rgba(240,226,190,.34)";x.fillRect(-w/2,-h/2,w,h);x.restore()} // glue patches
 x.restore();outline();x.strokeStyle="rgba(40,20,5,.45)";x.lineWidth=1.4;x.stroke();
 // bamboo: the spine and the bent bow, seen on the paper
 const bamboo=draw_=>{for(const[col,w,off]of[["rgba(50,28,8,.40)",4.4,1.2],["#b4854a",2.4,0],["rgba(255,232,180,.75)",.8,-.5]]){x.strokeStyle=col;x.lineWidth=w;x.beginPath();draw_(off);x.stroke()}};
 bamboo(o=>{x.moveTo(80+o,5);x.quadraticCurveTo(81+o,80,80+o,151)});bamboo(o=>{x.moveTo(5,70+o);x.quadraticCurveTo(80,4+o,155,70+o)});
 x.strokeStyle="rgba(245,240,225,.9)";x.lineWidth=.9;x.beginPath();x.moveTo(80,40);x.lineTo(99,92);x.lineTo(80,114);x.stroke();dsc(99,92,2.2,"#f4efe2"); // bridle knot
 P4([[80,134],[104,157],[81,151]],"#2a2530");P4([[80,134],[56,157],[81,151]],"#413a48");line([80,136],[81,151],"rgba(255,255,255,.3)",1);
 return DESIGNS[key]=c}
const stringPx=()=>Math.max(1,U*.22);
/* ---- kites and strings ---- */
const um=()=>Math.min(W,H),px=p=>[p.x*um(),p.y*um()];
function drawKite(k){
 const isP=k===P,u=um(),[x,y]=px(k),size=U*(isP?7.4:6.2);
 if(!k.loose){const a=isP?pinch():px(k.anchor),sag=(k.mode=="release"?.05:.008)*u;thread([a,[(a[0]+x)/2+sag*.4,(a[1]+y)/2+sag],[x,y]],k.col,isP?1.15:1,true)}
 else{const pts=[];for(let i=0;i<=50;i++){const q=i/50,R=Math.sin(q*3.14)*U*5*Math.min(1,k.age+.2),a=i*.45-time*5;pts.push([x+Math.cos(a)*R-k.vx*q*u*1.1,y+q*U*38+Math.sin(a)*R*.4])}thread(pts,k.col)}
 const h=k.head+Math.sin(time*13+k.ph)*.06,bx=-Math.sin(h),by=Math.cos(h);
 g.strokeStyle=isP?"#ff9933":k.col;g.lineWidth=Math.max(1.5,size*.1);g.lineCap="round";g.beginPath();g.moveTo(x+bx*size*.9,y+by*size*.9); // tail
 for(let i=1;i<=9;i++){const w=Math.sin(time*10-i*.9+k.ph)*i*size*.035;g.lineTo(x+bx*size*(.9+i*.2)+by*w,y+by*size*(.9+i*.2)-bx*w)}g.stroke();g.lineCap="butt";
 if(k.mode=="pull"&&!k.loose&&k.trail.length>3){g.strokeStyle="rgba(255,255,255,.28)";g.lineWidth=size*.18;g.beginPath();k.trail.forEach((p,i)=>i?g.lineTo(p[0]*u,p[1]*u):g.moveTo(p[0]*u,p[1]*u));g.stroke()}
 const flex=1+Math.sin(time*21+k.ph)*.05;g.save();g.translate(x,y);g.rotate(h);g.scale(flex,2-flex);g.drawImage(design(k.design),-size,-size,size*2,size*2);g.restore();
 if(isP&&!k.loose){g.strokeStyle="#fff";g.lineWidth=U*.35;g.beginPath();const tx=x-bx*size*1.55,ty=y-by*size*1.55; // which way a pull will take your kite
   g.moveTo(tx-by*U*1.6+bx*U*1.8,ty+bx*U*1.6+by*U*1.8);g.lineTo(tx,ty);g.lineTo(tx+by*U*1.6+bx*U*1.8,ty-bx*U*1.6+by*U*1.8);g.stroke()}
 if(k.name&&!k.loose){g.font=`800 ${U*3}px system-ui`;g.textAlign="center";g.lineWidth=U*.7;g.strokeStyle="rgba(0,0,0,.6)";g.fillStyle="#fff";g.strokeText(k.name,x,y-size-U*3.2);g.fillText(k.name,x,y-size-U*3.2)}
 if(!isP&&!k.loose&&k.hp<k.maxhp){g.fillStyle="rgba(0,0,0,.55)";g.fillRect(x-U*5,y-size-U*2.4,U*10,U*1.3);g.fillStyle="#ff5a3c";g.fillRect(x-U*5,y-size-U*2.4,U*10*k.hp/k.maxhp,U*1.3)}}

/* ---- your own hands: the right hand holds the string, the left joins it to pull ---- */
let handPhase=0,handLast=0,pullAmt=0,pushAmt=0,reelAng=0,HAND=null;
const lerp=(a,b,q)=>a+(b-a)*q,ease=q=>q*q*(3-2*q);
function poseHands(){
 const now=performance.now()/1000,dt=Math.min(.05,Math.max(0,now-handLast));handLast=now;
 const f=1-Math.exp(-8*dt);pullAmt+=((pullHeld?1:0)-pullAmt)*f;pushAmt+=((pushHeld?1:0)-pushAmt)*f;
 handPhase=(handPhase+dt*(pullHeld?1.3:0))%1;reelAng+=dt*(pushHeld?12:pullHeld?-7:-.2);
 const a=P&&!P.loose?px(P.anchor):[W*.6,H*.76],jit=pullHeld?Math.sin(now*47)*U*.2:0;
 const T=[a[0]+jit+(Math.sin(now*1.1)+Math.sin(now*2.3)*.4)*U*.35,a[1]+Math.sin(now*1.7)*U*.6],B=[W*.52,H*.9];
 const along=q=>[lerp(T[0],B[0],q),lerp(T[1],B[1],q)];
 const target=(side,offset)=>{const rest=side>0?.42:.24;let[x,y]=side>0?T:along(.75),sc=1,turn=rest,open=0;
  if(side>0&&pushAmt>.01){const feed=Math.sin(now*11);y-=U*(2+feed*2.6)*pushAmt;x+=U*feed*.7*pushAmt;turn+=feed*.07*pushAmt;open=(.6+.4*feed)*pushAmt} // letting the string run out
  if(pullAmt>.01){const c=(handPhase+offset)%1,grip=c<.56;let cx,cy,ct,co;
   if(grip){const q=ease(c/.56),pt=along(q*.85);cx=pt[0]+side*U*.8;cy=pt[1];ct=rest+lerp(-.1,.24,q);co=0}
   else{const q=ease((c-.56)/.44),pt=along(.85*(1-q)),arc=Math.sin(q*Math.PI);cx=pt[0]+side*(U*.8+U*11*arc);cy=pt[1]-U*2*arc;ct=rest+lerp(.24,-.1,q)-.18*arc;co=Math.min(1,arc*1.6);sc=1+.07*arc}
   x=lerp(x,cx,pullAmt);y=lerp(y,cy,pullAmt);turn=lerp(turn,ct,pullAmt);open=lerp(open,co,pullAmt)}
  if(side<0){x-=(1-pullAmt)*W*.75;y+=(1-pullAmt)*U*14} // the left hand waits out of sight
  return{x,y,sc,turn,open,side}};
 const follow=(old,to)=>{if(!old)return to;const k=1-Math.exp(-22*dt),m=1-Math.exp(-11*dt);return{side:to.side,x:lerp(old.x,to.x,k),y:lerp(old.y,to.y,k),sc:lerp(old.sc,to.sc,m),turn:lerp(old.turn,to.turn,m),open:lerp(old.open,to.open,k)}};
 HAND={r:follow(HAND&&HAND.r,target(1,0)),l:follow(HAND&&HAND.l,target(-1,.5)),T,B}}
function pinch(){if(!HAND)poseHands();return HAND.T}
function drawHand(h){ // photographed hand; (x,y) is where finger and thumb meet, open picks how far apart they are
 const i=PIC.hands[Math.round(clamp(h.open,0,1)*3)];if(!ready(i))return;const sc=Math.min(W,H*.6)*.00042*h.sc;g.save();g.translate(h.x,h.y);if(h.side>0)g.scale(-1,1);g.rotate(h.turn);
 g.drawImage(i,-1768*sc,-520*sc,i.naturalWidth*sc,i.naturalHeight*sc);g.restore()}
function drawReel(x,y){const w=U*22,h=w*.73,roll=((reelAng*.16)%1+1)%1;g.save();g.translate(x,y);g.rotate(Math.sin(reelAng*1.7)*.03*Math.max(pushAmt,pullAmt));
 const wood=g.createLinearGradient(0,-U*2,0,U*2);wood.addColorStop(0,"#d9a566");wood.addColorStop(.5,"#9a622e");wood.addColorStop(1,"#4e2c12");
 g.fillStyle=wood;for(const d of[-1,1]){const a=d*w*.46;g.beginPath();g.roundRect?g.roundRect(Math.min(a,a+d*U*8),-U*1.4,U*8,U*2.8,U*1.4):g.rect(Math.min(a,a+d*U*8),-U*1.4,U*8,U*2.8);g.fill()}
 if(ready(PIC.reel)){const i=PIC.reel,iw=i.naturalWidth,ih=i.naturalHeight;g.drawImage(i,-w/2,-h/2,w,h);
  const x0=iw*.08,cw=iw*.84,y0=ih*.07,ch=ih*.86,off=roll*ch,dx=-w/2+x0/iw*w,dw=cw/iw*w,dy=-h/2+y0/ih*h,k=h/ih; // the wound thread scrolls round the drum
  if(off>1&&off<ch-1){g.drawImage(i,x0,y0,cw,ch-off,dx,dy+off*k,dw,(ch-off)*k);g.drawImage(i,x0,y0+ch-off,cw,off,dx,dy,dw,off*k)}
  const sh=g.createLinearGradient(0,-h/2,0,h/2);sh.addColorStop(0,"rgba(0,0,0,.45)");sh.addColorStop(.35,"rgba(255,220,200,.18)");sh.addColorStop(1,"rgba(0,0,0,.55)");g.fillStyle=sh;g.fillRect(dx,dy,dw,ch*k)}
 g.restore()}
function drawHands(){
 const{r,l,T,B}=HAND,col=STRING_COL[S.str],now=performance.now()/1000,sx=W*.46,sy=H-U*5;
 drawReel(sx,sy);
 if(P.loose){const pts=[T];for(let i=1;i<=24;i++){const q=i/24;pts.push([T[0]+Math.sin(q*12+now*7)*U*6*q,T[1]+q*(H-T[1])])}thread(pts,col,1.2)}
 else{const pts=[T,B];for(let i=1;i<=12;i++){const q=i/12;pts.push([lerp(B[0],sx,q)+Math.sin(q*3.14)*Math.sin(now*9)*U*(.4+3*pushAmt),lerp(B[1],sy-U*4,q)])}thread(pts,col,1.2)}
 if(pullAmt>.03)drawHand(l);drawHand(r)}

/* ---- sparks, torn paper, flying bits ---- */
let parts=[],partT=0;
function burst(p,n,colors,speed){const[x,y]=p?px(p):[W/2,H*.4];for(let i=0;i<n;i++){const a=Math.random()*6.28,v=(.3+Math.random())*speed*U;parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-speed*U*.4,life:.8+Math.random()*1.4,c:colors[i%colors.length],s:U*(.4+Math.random()*.9),a})}}
function drawParts(){const now=performance.now(),dt=Math.min(.05,(now-partT)/1000);partT=now;
 for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.life-=dt;if(p.life<=0){parts.splice(i,1);continue}p.vy+=U*55*dt;p.vx*=.98;p.x+=p.vx*dt;p.y+=p.vy*dt;p.a+=dt*9;
  g.globalAlpha=Math.min(1,p.life*2);g.fillStyle=p.c;g.save();g.translate(p.x,p.y);g.rotate(p.a);g.fillRect(-p.s,-p.s*.4,p.s*2,p.s*.8*Math.abs(Math.sin(p.a*2))+1);g.restore()}
 g.globalAlpha=1}
function drawContact(){if(sparks<=.05||!contactPt)return;const[x,y]=px(contactPt);
 const gr=g.createRadialGradient(x,y,0,x,y,U*7);gr.addColorStop(0,`rgba(255,245,190,${sparks})`);gr.addColorStop(1,"rgba(255,140,40,0)");g.fillStyle=gr;g.fillRect(x-U*7,y-U*7,U*14,U*14);
 g.strokeStyle=`rgba(255,${200+Math.random()*55|0},90,${sparks})`;g.lineWidth=Math.max(1,U*.3);g.beginPath();for(let i=0;i<10;i++){const a=Math.random()*6.28,r0=U*Math.random()*2,r1=r0+U*(1+Math.random()*5);g.moveTo(x+Math.cos(a)*r0,y+Math.sin(a)*r0);g.lineTo(x+Math.cos(a)*r1,y+Math.sin(a)*r1)}g.stroke();
 if(sparks>.2&&state=="hud"){g.font=`900 ${U*5}px system-ui`;g.textAlign="center";g.lineWidth=U;g.strokeStyle="#7a2a00";g.fillStyle="#ffe14d";g.strokeText("✂ "+t("cutting"),x,y-U*7);g.fillText("✂ "+t("cutting"),x,y-U*7)}}
/* the path of your finger, so a swipe visibly does something */
function drawSwipe(){if(!swipe.length)return;const now=performance.now();while(swipe.length&&now-swipe[0][2]>220)swipe.shift();if(swipe.length<2)return;
 g.strokeStyle="rgba(255,255,255,.55)";g.lineWidth=U*1.6;g.lineCap="round";g.beginPath();swipe.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();g.lineCap="butt"}

function draw(){
 if(!W)resize();if(!P)newMatch();measure();poseHands();
 const menu=state=="home"||state=="login"||state=="splash",tn=performance.now()/1000;
 yaw=menu?Math.sin(tn/6)*7:Math.sin(tn*.55)*.6+Math.sin(tn*1.7)*.12;pitch=menu?-4:-13+Math.sin(tn*.9)*.35+pullAmt*Math.sin(handPhase*12.56)*.3; // the player is breathing and moving
 const E_=ENVS[S.env%3],hz=H/2-Math.tan(pitch*rad)*F;
 g.save();if(shake>.01){g.translate((Math.random()-.5)*shake*U*3,(Math.random()-.5)*shake*U*3);shake*=.88}
 const sky=g.createLinearGradient(0,hz-H*1.15,0,hz);sky.addColorStop(0,E_.sky[0]);sky.addColorStop(.55,E_.sky[1]);sky.addColorStop(1,E_.sky[2]);g.fillStyle=sky;g.fillRect(-U*4,-U*4,W+U*8,H+U*8);
 if(E_.sun){const q=skyPoint(14,9);if(q){const[sx,sy]=q,gr=g.createRadialGradient(sx,sy,0,sx,sy,H*.42);gr.addColorStop(0,"rgba(255,252,225,1)");gr.addColorStop(.06,"rgba(255,236,170,.95)");gr.addColorStop(.25,"rgba(255,180,100,.45)");gr.addColorStop(1,"rgba(255,140,80,0)");g.fillStyle=gr;g.fillRect(0,0,W,H)}}
 if(S.gfx)for(const c of clouds)drawCloud(c);
 const photo=ready(cityPic(S.env));city=photo?photoPano(S.env):makeCity(S.env%3);drawPano(city,hz);
 if(photo&&S.env==0)drawPeople(city,hz);
 drawAir();
 if(!menu){ // every kite in this sky is a real opponent
  for(const k of new Set([...loose,...E,P])){if(k.gone)continue;g.globalAlpha=k.loose?clamp((4-k.age)/1.5,0,1):1;drawKite(k);g.globalAlpha=1}
  drawContact()}
 if(state=="hud"||state=="pause"){drawHands();drawSwipe()}
 drawParts();g.restore();
 if(S.env%3==0){g.fillStyle="rgba(255,150,80,.07)";g.fillRect(0,0,W,H)}
 if(flash>.02){g.fillStyle=`rgba(255,255,255,${flash*.6})`;g.fillRect(0,0,W,H);flash*=.85}
 const vg=g.createRadialGradient(W/2,H/2,Math.max(W,H)*.35,W/2,H/2,Math.max(W,H)*.75);vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,`rgba(30,10,0,${E_.vig})`);g.fillStyle=vg;g.fillRect(0,0,W,H)}
