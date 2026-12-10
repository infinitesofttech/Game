"use strict";
/* ================= 3D backdrop (canvas) ================= */
const cv=$("cv"),g=cv.getContext("2d");let W=0,H=0,F=1,F0=1,U=1,zoom=1,shake=0,flash=0;
function resize(){const r=cv.getBoundingClientRect();W=cv.width=Math.round(r.width*devicePixelRatio);H=cv.height=Math.round(r.height*devicePixelRatio);F0=H/2/Math.tan(36*rad);F=F0*zoom;U=Math.min(W,H)/100}
addEventListener("resize",resize);
function cam(p){const v=sub(p,EYE),c=Math.cos(yaw*rad),s=Math.sin(yaw*rad);const x=v.x*c-v.z*s,z=v.x*s+v.z*c,cp=Math.cos(pitch*rad),sp=Math.sin(pitch*rad);return V(x,v.y*cp+z*sp,z*cp-v.y*sp)}
function scr(c){return[W/2+c.x/c.z*F,H/2-c.y/c.z*F]}
function poly(cp,col,stroke){
 const out=[],N=.15;for(let i=0;i<cp.length;i++){const a=cp[i],b=cp[(i+1)%cp.length];if(a.z>=N)out.push(a);if((a.z>=N)!=(b.z>=N)){const q=(N-a.z)/(b.z-a.z);out.push(V(a.x+(b.x-a.x)*q,a.y+(b.y-a.y)*q,N))}}
 if(out.length<3)return;g.beginPath();out.forEach((c,i)=>{const[x,y]=scr(c);i?g.lineTo(x,y):g.moveTo(x,y)});g.closePath();g.fillStyle=col;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=1;g.stroke()}}
const mix=(c1,c2,q)=>`rgb(${c1.map((v,i)=>Math.round(v+(c2[i]-v)*q)).join(",")})`;
/* ---- 360 degree city panorama, painted once per environment ---- */
const PW=4096,PH=1100,HR=300,PPR=PW/(Math.PI*2); // HR = horizon row, PPR = panorama pixels per radian
const panoCache={};
const LOOKS=[
 {walls:[[196,170,150],[214,188,158],[150,170,188],[178,196,206],[204,150,122],[222,208,186],[160,140,130],[120,160,190],[188,176,196]],haze:[238,196,170],shade:.62},
 {walls:[[240,214,150],[236,170,140],[150,196,220],[246,236,214],[196,222,170],[226,160,190],[250,190,100],[190,180,220]],haze:[206,228,248],shade:.72},
 {walls:[[214,170,128],[232,214,180],[180,130,100],[222,196,150],[170,190,160]],haze:[206,228,240],shade:.7}];
function makeCity(env){
 const key=env+"_"+S.gfx;if(panoCache[key])return panoCache[key];
 const c=document.createElement("canvas");c.width=PW;c.height=PH;const x=c.getContext("2d"),L=LOOKS[env];
 let s=11+env*97;const r=()=>(s=(s*16807)%2147483647)/2147483647;
 const rgb=(a,k=1)=>`rgb(${a.map(v=>Math.min(255,v*k)|0).join(",")})`;
 const wrap=(px,w,fn)=>{fn(px);if(px+w>PW)fn(px-PW)};
 const rect=(a,b,w,h,f)=>{x.fillStyle=f;x.fillRect(a,b,w,h)};
 const disc=(a,b,rx,ry,f)=>{x.fillStyle=f;x.beginPath();x.ellipse(a,b,rx,ry,0,0,7);x.fill()};
 const line=(pts,f,lw)=>{x.strokeStyle=f;x.lineWidth=lw;x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke()};
 const hazeBand=(y0,y1,a)=>{const gr=x.createLinearGradient(0,y0,0,y1);gr.addColorStop(0,`rgba(${L.haze},0)`);gr.addColorStop(.35,`rgba(${L.haze},${a})`);gr.addColorStop(1,`rgba(${L.haze},${a*.5})`);x.globalCompositeOperation="source-atop";rect(0,y0,PW,PH-y0,gr);x.globalCompositeOperation="source-over"};
 const tree=(px,py,R)=>{rect(px-R*.1,py,R*.2,R*1.6,"#5a4030");for(let i=0;i<14;i++)disc(px+(r()-.5)*R*1.7,py-r()*R,R*(.35+r()*.3),R*(.3+r()*.25),rgb([60+r()*40,110+r()*50,55],1))};
 function building(px,top,w,col,sc,detail){
  const bottom=PH,side=w*(.12+r()*.14);
  rect(px,top,w,bottom-top,rgb(col));rect(px+w-side,top,side,bottom-top,rgb(col,L.shade));
  rect(px,top,w,sc*5,rgb(col,1.14));rect(px,top+sc*5,w,sc*3,rgb(col,.55));
  if(r()<.55){for(let i=px+sc*2;i<px+w-side;i+=sc*7)rect(i,top-sc*10,sc*2,sc*10,rgb(col,.9));rect(px,top-sc*12,w-side,sc*3,rgb(col,1.1))}
  else{rect(px,top-sc*8,w,sc*8,rgb(col,.95));rect(px,top-sc*10,w,sc*3,rgb(col,1.15))}
  const ww=sc*13,wh=sc*18,gx=sc*27,gy=sc*36,glass=r()<.5?"#31445f":"#2a2c36";
  for(let wy=top+sc*20;wy<Math.min(bottom,top+sc*230);wy+=gy)for(let wx=px+sc*9;wx+ww<px+w-side;wx+=gx){
   if(r()<.12)continue;const lit=env==0&&r()<.1;
   rect(wx-sc*2,wy-sc*2,ww+sc*4,wh+sc*4,rgb(col,1.22));rect(wx,wy,ww,wh,lit?"#ffd98a":(r()<.16?["#2f6f9a","#8a4a38","#3d7a55"][r()*3|0]:glass));
   if(detail){rect(wx+ww/2-sc*.6,wy,sc*1.2,wh,rgb(col,1.1));rect(wx-sc*3,wy+wh+sc*2,ww+sc*6,sc*2.5,rgb(col,.5));rect(wx,wy,ww,sc*3,"rgba(0,0,0,.3)")}}
  for(let i=0;i<5;i++){const a=px+r()*w,b=top+r()*sc*120;x.fillStyle=`rgba(60,45,35,${.05+r()*.1})`;x.fillRect(a,b,sc*(2+r()*6),sc*(15+r()*50))}
  if(r()<.5){const tx=px+r()*(w-sc*30),tc=r()<.5?"#20242c":(r()<.5?"#1d4f9e":"#c9c9c4"),tw=sc*24,th=sc*24;rect(tx+sc*3,top-sc*16,sc*2,sc*8,"#444");rect(tx+tw-sc*5,top-sc*16,sc*2,sc*8,"#444");rect(tx,top-sc*16-th,tw,th,tc);disc(tx+tw/2,top-sc*16-th,tw/2,sc*4,tc);rect(tx+sc*4,top-sc*16-th,sc*4,th,"rgba(255,255,255,.18)")}
  if(r()<.35){const sh=px+r()*(w-sc*40);rect(sh,top-sc*30,sc*34,sc*22,rgb(col,.88));rect(sh+sc*10,top-sc*24,sc*10,sc*16,"#4a3326");rect(sh-sc*3,top-sc*33,sc*40,sc*4,rgb(col,1.2))}
  if(r()<.4){const a=px+r()*w;line([[a,top-sc*8],[a,top-sc*(35+r()*30)]],"#3a3a40",sc*1.4);for(let i=0;i<3;i++)line([[a-sc*(8-i*2),top-sc*(36-i*6)],[a+sc*(8-i*2),top-sc*(36-i*6)]],"#3a3a40",sc*1.1)}
  if(detail&&r()<.35){const a=px+r()*(w-sc*14);disc(a,top-sc*14,sc*9,sc*7,"#d8d8d4");line([[a,top-sc*14],[a+sc*7,top-sc*22]],"#555",sc*1.2)}
  if(detail&&r()<.3){const a=px+sc*4,b=px+w-side-sc*4,y=top-sc*24;line([[a,top-sc*8],[a,y]],"#555",sc*1.4);line([[b,top-sc*8],[b,y]],"#555",sc*1.4);line([[a,y],[(a+b)/2,y+sc*4],[b,y]],"#666",sc);for(let i=a+sc*6;i<b-sc*14;i+=sc*(14+r()*8))rect(i,y+sc*3,sc*10,sc*(10+r()*9),["#d94f4f","#3a7bd5","#f0b429","#e8e8e8","#2fa36b","#c05bb0"][r()*6|0])}}
 function dome(px,base,R,col){rect(px-R*1.15,base,R*2.3,R*1.5,rgb(col,.9));for(let i=-2;i<=2;i++){const a=px+i*R*.42;rect(a-R*.1,base+R*.35,R*.2,R*.7,rgb(col,.55));disc(a,base+R*.35,R*.1,R*.1,rgb(col,.55))}
  x.fillStyle=rgb([232,222,214]);x.beginPath();x.moveTo(px-R,base);x.bezierCurveTo(px-R*1.25,base-R*.9,px-R*.35,base-R*1.15,px,base-R*1.55);x.bezierCurveTo(px+R*.35,base-R*1.15,px+R*1.25,base-R*.9,px+R,base);x.fill();
  for(let i=-3;i<=3;i++)line([[px+i*R*.28,base],[px+i*R*.24,base-R*.7],[px,base-R*1.5]],"rgba(120,80,70,.4)",Math.max(1,R*.03));rect(px-R,base-R*.08,R*2,R*.16,rgb([170,96,80]));line([[px,base-R*1.5],[px,base-R*1.95]],"#8a6a30",R*.06);disc(px,base-R*1.75,R*.08,R*.08,"#c99a3a")}
 function minar(px,base,h){const col=[196,110,92];x.fillStyle=rgb(col);x.beginPath();x.moveTo(px-h*.055,base);x.lineTo(px-h*.032,base-h);x.lineTo(px+h*.032,base-h);x.lineTo(px+h*.055,base);x.fill();
  for(let i=-1;i<=1;i++)line([[px+i*h*.03,base],[px+i*h*.018,base-h]],"rgba(255,235,220,.55)",h*.008);for(const q of[.45,.74,1]){rect(px-h*.065,base-h*q,h*.13,h*.022,rgb([226,214,204]));rect(px-h*.05,base-h*q+h*.022,h*.1,h*.012,rgb(col,.7))}
  for(let i=-1;i<=1;i++)rect(px+i*h*.025-h*.005,base-h*1.07,h*.01,h*.07,rgb([226,214,204]));dome(px,base-h*1.07,h*.036,[226,214,204])}
 function shikhara(px,base,h){x.fillStyle=rgb([238,214,180]);x.beginPath();x.moveTo(px-h*.22,base);x.quadraticCurveTo(px-h*.17,base-h*.7,px,base-h);x.quadraticCurveTo(px+h*.17,base-h*.7,px+h*.22,base);x.fill();
  for(let i=1;i<9;i++)rect(px-h*.2*(1-i/11),base-h*i*.095,h*.4*(1-i/11),h*.014,"rgba(150,100,60,.45)");disc(px,base-h,h*.05,h*.028,"#c9903a");line([[px,base-h],[px,base-h*1.2]],"#7a5a30",h*.012);x.fillStyle="#ff7a1a";x.beginPath();x.moveTo(px,base-h*1.2);x.lineTo(px+h*.14,base-h*1.16);x.lineTo(px,base-h*1.11);x.fill()}
 // skyline on the horizon
 for(let px=0;px<PW;){const w=14+r()*34,h=(env==2?4:8)+r()*(env==2?16:44);wrap(px,w,a=>{rect(a,HR-h,w+1,PH-HR+h,rgb(L.walls[0],.72));if(env!=2&&r()<.14)rect(a+w*.4,HR-h-14-r()*26,3,40,rgb(L.walls[0],.6))});px+=w*(.7+r()*.3)}
 hazeBand(HR-70,HR+60,.62);
 // layers from far to near: bigger, lower, clearer
 const layers=env==2?[[HR+6,.22,.45],[HR+40,.4,.3],[HR+110,.65,.18],[HR+230,1,.08],[HR+420,1.5,0]]:[[HR-4,.22,.42],[HR+14,.32,.32],[HR+44,.46,.22],[HR+96,.66,.14],[HR+180,.92,.08],[HR+310,1.3,.03],[HR+500,1.8,0]];
 layers.forEach(([base,sc,hz],li)=>{
  for(let px=r()*50;px<PW;){const w=sc*(70+r()*110),top=base-sc*r()*(env==2?30:80),col=L.walls[r()*L.walls.length|0];
   const sd=s;wrap(px,w,a=>{s=sd;building(a,top,w,col,sc,li>2&&!!S.gfx)});
   if(env==2&&r()<.75)wrap(px+w*.8,80*sc,a=>tree(a,top-sc*8,sc*(24+r()*30)));
   else if(env!=2&&r()<.1)wrap(px+w*.5,60*sc,a=>tree(a,top-sc*6,sc*(14+r()*18)));
   px+=w*(env==2?1.15+r()*.5:.82+r()*.3)}
  if(li==1){if(env==0){const bx=PW-330; // Old Delhi landmarks, a little left of the first view
     minar(bx-175,HR+60,205);dome(bx-80,HR+8,44,[198,112,94]);dome(bx+10,HR-6,70,[198,112,94]);dome(bx+104,HR+8,44,[198,112,94]);minar(bx+195,HR+60,205);minar(1500,HR+40,110)}
    if(env==1){shikhara(PW-300,HR+40,150);shikhara(PW-210,HR+46,90);shikhara(900,HR+34,110);minar(2300,HR+40,120)}
    if(env==2){shikhara(PW-260,HR+50,120)}}
  if(hz>0)hazeBand(base-sc*120,base+sc*120,hz)});
 // overhead wires
 for(let i=0;i<26;i++){const a=r()*PW,y=HR+120+r()*600,w=160+r()*420,dy=(r()-.5)*160;wrap(a,w,q=>line([[q,y],[q+w/2,y+dy/2+26],[q+w,y+dy]],"rgba(20,20,26,.45)",1.3))}
 return panoCache[key]={c,w:PW,h:PH,hr:HR,ppr:PPR,u0:0}}
function drawPano(pano,hz){
 const img=pano.c,PW=pano.w,PH=pano.h,HR=pano.hr,PPR=pano.ppr,n=S.gfx?56:28,s=F/PPR,yr=yaw*rad;
 for(let i=0;i<n;i++){const x0=i*W/n,x1=(i+1)*W/n,a0=Math.atan((x0-W/2)/F),a1=Math.atan((x1-W/2)/F);let u=(((yr+a0)*PPR+pano.u0)%PW+PW)%PW,du=(a1-a0)*PPR;
  const k=s/Math.cos((a0+a1)/2),dy=hz-HR*k,dh=PH*k,first=Math.min(du,PW-u),wf=(x1-x0)*first/du;
  g.drawImage(img,u,0,first,PH,x0,dy,wf+1,dh);if(first<du)g.drawImage(img,0,0,du-first,PH,x0+wf,dy,x1-x0-wf+1,dh);
  if(dy+dh<H){g.fillStyle="#4a4038";g.fillRect(x0,dy+dh-1,x1-x0+1,H-dy-dh+1)}}}

/* ---- real photographs (web/assets, credits in web/assets/CREDITS.md) ---- */
const IMG=n=>{if(typeof Image=="undefined")return null;const i=new Image();i.src="assets/"+n+".webp";return i};
const cityPic=env=>PIC.city[env]!==undefined?PIC.city[env]:(PIC.city[env]=IMG("city"+(env+1)));
const PIC={city:[],hands:[0,1,2,3].map(i=>IMG("hand"+i)),reel:IMG("reel")};
const ready=i=>!!(i&&i.complete&&i.naturalWidth);
const PEOPLE=[ // cut out of the Ahmedabad photo: [file, x, y, width, height, may lean]
 ["p1",146,686,171,252,1],["p2",491,690,120,213,1],["p3",1473,620,77,97,1],["p4",1646,630,130,94,0],["p5",1804,651,79,77,0]].map(a=>({img:IMG(a[0]),x:a[1],y:a[2],w:a[3],h:a[4],lean:a[5],c:{}}));
let cheerUntil=0;
// where a photo pixel lands on screen: used by everything that is "inside" the photograph
function onPhoto(pano,hz,u,py){let d=(u-pano.u0)/pano.ppr-yaw*rad;d=Math.atan2(Math.sin(d),Math.cos(d));if(Math.abs(d)>1.1)return null;const k=F/pano.ppr/Math.cos(d);return[W/2+Math.tan(d)*F,hz+(py-pano.hr)*k,k]}
function drawPeople(pano,hz){const now=performance.now()/1000,iw=pano.w/4,cheer=now<cheerUntil;
 PEOPLE.forEach((m,i)=>{if(!ready(m.img))return;let im=m.c[S.tint];
  if(!im){im=m.c[S.tint]=document.createElement("canvas");im.width=m.w;im.height=m.h;const x=im.getContext("2d");x.drawImage(m.img,0,0);if(TINTS[S.tint]){x.globalCompositeOperation="source-atop";x.fillStyle=TINTS[S.tint];x.fillRect(0,0,m.w,m.h)}}
  for(let c=0;c<1;c++){const mir=0,cx=m.x+m.w/2,u=cx,q=onPhoto(pano,hz,u,m.y+m.h);if(!q)continue;const[x,y,k]=q;if(x<-m.w*k||x>W+m.w*k)continue;
   const sway=m.lean?Math.sin(now*(1.1+i*.23)+i*2)*.028+Math.sin(now*3.1+i)*.008:0,jump=cheer?Math.abs(Math.sin(now*9+i*1.7))*.11:0,breathe=.012*(1+Math.sin(now*2.2+i*1.3));
   g.save();g.translate(x,y);g.scale((mir?-1:1)*k*(1+breathe*.4),k*(1+breathe+jump));g.rotate(sway*(cheer?2:1));g.drawImage(im,-m.w/2,-m.h);g.restore()}})}
/* pigeons, drifting paper and cloth flags: the air is never still */
function drawAir(){const now=performance.now()/1000;
 for(let f=0;f<2;f++){const t_=now*(5+f*1.5)+f*140,az=((t_*1.6)%140)-70;for(let i=0;i<7;i++){const q=skyPoint(az+i*1.7+Math.sin(now+i)*.8+f*90,3+f*5+Math.sin(i*2.3+now*.8)*2.2);if(!q)continue;
   const z=U*(1+(i%3)*.25)*zoom,fl=Math.sin(now*11+i*1.9);g.fillStyle="rgba(55,52,62,.85)";g.beginPath();g.moveTo(q[0]-z*1.5,q[1]-z*fl*.9);g.quadraticCurveTo(q[0]-z*.5,q[1]-z*.35,q[0],q[1]-z*.15);g.quadraticCurveTo(q[0]+z*.5,q[1]-z*.35,q[0]+z*1.5,q[1]-z*fl*.9);g.quadraticCurveTo(q[0],q[1]+z*.9,q[0]-z*1.5,q[1]-z*fl*.9);g.fill()}}
 for(let i=0;i<14;i++){const u=(now*(.045+(i%5)*.012)+i*.137)%1,x=u*W*1.2-W*.1,y=H*(.12+(i*.071)%.62)+Math.sin(now*1.7+i)*U*5,z=U*(.5+(i%3)*.25);
  g.save();g.translate(x,y);g.rotate(now*(2+i%3)+i);g.scale(1,Math.abs(Math.sin(now*4+i))+.15);g.fillStyle=["#ff6a3d","#ffd23c","#35c0e0","#f255a0","#ffffff"][i%5];g.globalAlpha=.8;g.fillRect(-z,-z,z*2,z*2);g.restore()}
 g.globalAlpha=1}
// hr: row of the horizon in the photo, u0: photo column straight ahead, tint: day / evening / dusk
const PHOTOS=[{hr:470,u0:650},{hr:240,u0:900},{hr:610,u0:800},{hr:150,u0:900},{hr:335,u0:960},{hr:345,u0:900},{hr:560,u0:800},{hr:640,u0:760}],TINTS=[null,"rgba(255,128,40,.22)","rgba(60,40,120,.38)"];
function photoPano(env){const img=cityPic(env),key="photo"+env+"_"+S.tint;if(panoCache[key])return panoCache[key];
 for(const k in panoCache)if(k.startsWith("photo"))delete panoCache[k]; // these canvases are large: keep one
 const iw=img.naturalWidth,ih=img.naturalHeight,low=520,c=document.createElement("canvas");c.width=iw*4;c.height=ih+low;const x=c.getContext("2d");
 for(let i=0;i<4;i++){x.save();x.translate((i+(i%2))*iw,0);x.scale(i%2?-1:1,1);x.drawImage(img,0,0);
  x.translate(0,2*ih);x.scale(1,-1);x.drawImage(img,0,ih-low,iw,low,0,ih-low,iw,low);x.restore()} // mirrored copies join without seams
 const gr=x.createLinearGradient(0,ih,0,ih+low);gr.addColorStop(0,"rgba(20,16,14,0)");gr.addColorStop(1,"rgba(20,16,14,.75)");x.globalCompositeOperation="source-atop";x.fillStyle=gr;x.fillRect(0,ih,c.width,low);
 if(TINTS[S.tint]){x.fillStyle=TINTS[S.tint];x.fillRect(0,0,c.width,c.height)}
 return panoCache[key]={c,w:c.width,h:c.height,hr:PHOTOS[env].hr,ppr:c.width/(Math.PI*2),u0:PHOTOS[env].u0}}
/* a kite string: soft shadow, coloured thread, thin glint */
function thread(pts,col,w=1,curve=false){if(pts.length<2)return;const lw=stringPx()*w,tr=()=>{g.beginPath();let on=false;
  if(curve&&pts.length==3&&pts.every(Boolean)){g.moveTo(...pts[0]);g.quadraticCurveTo(...pts[1],...pts[2])}else for(const p of pts){if(!p){on=false;continue}on?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]);on=true}g.stroke()};
 g.lineCap="round";g.strokeStyle="rgba(30,15,10,.35)";g.lineWidth=lw*1.9;tr();g.strokeStyle=col;g.lineWidth=lw;tr();g.strokeStyle="rgba(255,255,255,.75)";g.lineWidth=lw*.35;tr();g.lineCap="butt"}
const STRING_COL=["#f4efe2","#ff5c8a","#d8ff5c"];
