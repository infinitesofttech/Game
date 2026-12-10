"use strict";
/* ================= math ================= */
const V=(x=0,y=0,z=0)=>({x,y,z}),add=(a,b)=>V(a.x+b.x,a.y+b.y,a.z+b.z),sub=(a,b)=>V(a.x-b.x,a.y-b.y,a.z-b.z),mul=(a,s)=>V(a.x*s,a.y*s,a.z*s),dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z,len=a=>Math.hypot(a.x,a.y,a.z),nrm=a=>{const l=len(a);return l>1e-9?mul(a,1/l):V()},cross=(a,b)=>V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),UP=V(0,1,0),rad=Math.PI/180;
function rot(v,axis,deg){const a=deg*rad,k=nrm(axis),c=Math.cos(a),s=Math.sin(a);return add(add(mul(v,c),mul(cross(k,v),s)),mul(k,dot(k,v)*(1-c)))}

/* ================= the sky: kites, strings and cutting =================
   Everything lives in the plane of the screen, so a crossing you can see is a crossing that cuts.
   World units: 1 = the shorter side of the screen. AW x AH is the visible sky and city. */
const KSTATS={basic:{speed:1,turn:1,sharp:1,hp:100},chand:{speed:1,turn:1,sharp:1.1,hp:108},guddi:{speed:1.18,turn:1.35,sharp:1.2,hp:105},champion:{speed:1.12,turn:1.2,sharp:1.5,hp:130}};
const STRINGS=[{sharp:1,hp:1},{sharp:1.3,hp:.92},{sharp:1.6,hp:.84}]; // cotton / manja / glass: sharper but weaker
const GRIP={pull:1,release:.7,idle:.25}; // how hard a moving string saws
let time=0,AW=1,AH=2,contactPt=null,sparks=0;
const TAU=Math.PI*2,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),headTo=(from,to)=>Math.atan2(to.x-from.x,-(to.y-from.y));
const dist2=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
/* where two strings cross, or null */
function cross2(a,b,c,d){const rx=b.x-a.x,ry=b.y-a.y,sx=d.x-c.x,sy=d.y-c.y,den=rx*sy-ry*sx;if(Math.abs(den)<1e-9)return null;
 const u=((c.x-a.x)*sy-(c.y-a.y)*sx)/den,v=((c.x-a.x)*ry-(c.y-a.y)*rx)/den;return u>.02&&u<.99&&v>.02&&v<.99?{x:a.x+u*rx,y:a.y+u*ry,u,v}:null}
class Kite{
 constructor(anchor,x,y,stats,design,col){this.anchor=anchor;this.x=x;this.y=y;this.vx=0;this.vy=0;this.head=0;this.aim=null;this.mode="idle";this.st=stats;this.hp=this.maxhp=stats.hp;this.design=design;this.col=col;this.loose=false;this.gone=false;this.age=0;this.tension=.4;this.breakT=1;this.ph=Math.random()*7;this.trail=[];this.t=0;this.ai={state:"wander",left:Math.random(),next:3+Math.random()*4,goal:null}}
 get len(){return dist2(this.anchor,this)}
 step(dt){
  this.t+=dt;
  if(this.loose){this.age+=dt;const side=this.x<AW/2?-1:1,k=1-Math.exp(-1.5*dt);this.vx+=(side*(.2+Math.sin(this.age*2.3)*.08)-this.vx)*k;this.vy+=(-.1+Math.sin(this.age*3.7)*.09-this.vy)*k;this.x+=this.vx*dt;this.y+=this.vy*dt;this.head+=dt*5*side;this.tension=0;if(this.age>4)this.gone=true;return}
  const st=this.st;
  if(this.aim!==null){const d=wrap(this.aim-this.head),m=7*st.turn*dt;this.head=wrap(this.head+clamp(d,-m,m));if(Math.abs(d)<.03)this.aim=null}
  let wx,wy,k;
  if(this.mode=="pull"){const v=.4*st.speed;wx=Math.sin(this.head)*v;wy=-Math.cos(this.head)*v;k=9;this.tension=1}
  else if(this.mode=="release"){wx=Math.sin(this.t*1.3+this.ph)*.06;wy=-.09;k=3;this.tension=.15;if(this.aim===null)this.head=wrap(this.head+dt*1.9*(this.ph>3.5?1:-1))}
  else{wx=Math.sin(this.head)*.02+Math.sin(this.t*.8+this.ph)*.018;wy=-Math.cos(this.head)*.012+Math.sin(this.t*1.4+this.ph)*.012;k=3;this.tension=.45;if(this.aim===null)this.head=wrap(this.head+Math.sin(this.t*.9+this.ph)*.35*dt)}
  const f=1-Math.exp(-k*dt);this.vx+=(wx-this.vx)*f;this.vy+=(wy-this.vy)*f;this.x+=this.vx*dt;this.y+=this.vy*dt;
  const x0=.07,x1=AW-.07,y0=AH*.13,y1=AH*.6;
  if(this.x<x0||this.x>x1){this.x=clamp(this.x,x0,x1);this.vx=0;this.head=-this.head}
  if(this.y<y0||this.y>y1){const low=this.y>y1;this.y=clamp(this.y,y0,y1);this.vy=0;if((Math.cos(this.head)<0)==low)this.head=wrap(Math.PI-this.head)}
  if((this.trailT=(this.trailT||0)+dt)>.035){this.trailT=0;this.trail.push([this.x,this.y]);if(this.trail.length>16)this.trail.shift()}}
}
/* ---- cutting ---- */
function dmg(k,amt){if(k.loose||amt<=0)return;k.hp-=amt;if(k.hp<=0){k.hp=0;cutKite(k)}}
let calm=0;
function combat(dt){
 if(P.loose)return;let incoming=0,mine=P.st.sharp*GRIP[P.mode];const hits=[];
 for(const e of E){if(e.loose)continue;const c=cross2(P.anchor,P,e.anchor,e);if(!c)continue;hits.push(e);lastBy=e.slot;incoming+=13*(1+level()*.09)*e.st.sharp*GRIP[e.mode];contactPt=c;sparks=Math.min(1,sparks+.35)}
 if(mode!="online")for(const e of hits)dmg(e,46*mine*dt);
 if(hits.length){calm=0;dmg(P,Math.min(40,incoming)*dt)}else{calm+=dt;if(calm>1.5)P.hp=Math.min(P.maxhp,P.hp+4*dt)}}
function follow(e,dt){
 if(e.loose){return}const s=e.remote,k=1-Math.exp(-14*dt);e.t+=dt;
 if(s.x!==undefined){e.x+=(s.x*AW-e.x)*k;e.y+=(s.y*AH-e.y)*k;e.head=wrap(e.head+wrap((s.h||0)-e.head)*k);e.mode=s.m||"idle";e.hp=(s.hp===undefined?1:s.hp)*e.maxhp}
 e.anchor=slotAnchor(e.slot,e.x/AW);
 if((e.trailT=(e.trailT||0)+dt)>.035){e.trailT=0;e.trail.push([e.x,e.y]);if(e.trail.length>16)e.trail.shift()}}
/* ---- opponents: drift about, then swing across your string and saw at it ---- */
function ai(e,dt){
 if(e.loose)return;const a=e.ai;a.left-=dt;
 if(P.loose||mode!="battle"){a.next=Math.max(a.next,3)}else a.next-=dt;
 const rnd=(lo,hi)=>lo+Math.random()*(hi-lo);
 if(a.state=="attack"){
  e.mode="pull";if(a.left>0&&e.mode=="pull"){if(cross2(P.anchor,P,e.anchor,e)){if(!a.hit){a.hit=true;a.left=rnd(.7,1.4)}if(dist2(e,a.goal)<.06){a.goal={x:clamp(a.goal.x+rnd(-.16,.16),.08,AW-.08),y:clamp(a.goal.y+rnd(-.12,.12),AH*.14,AH*.55)}}}e.aim=headTo(e,a.goal);return}
  a.state="wander";a.left=0;a.next=rnd(4.5,8.5)*Math.max(.45,1-level()*.035);a.back=true}
 if(a.next<=0&&time>3.5&&E.filter(k=>!k.loose&&k.ai.state=="attack").length<1+Math.floor(level()/6)){
  const u=rnd(.45,.85),m={x:P.anchor.x+(P.x-P.anchor.x)*u,y:P.anchor.y+(P.y-P.anchor.y)*u},dx=m.x-e.x,dy=m.y-e.y,l=Math.hypot(dx,dy)||1;
  a.state="attack";a.hit=false;a.left=3.2;a.goal={x:clamp(m.x+dx/l*.18,.08,AW-.08),y:clamp(m.y+dy/l*.18,AH*.14,AH*.55)};return}
 if(a.left<=0){
  const moving=e.mode!="pull";a.left=moving?rnd(.25,.6):rnd(.6,1.8);e.mode=moving?"pull":(Math.random()<.35?"release":"idle");
  if(moving){let g;for(let i=0;i<8;i++){g={x:rnd(.08,AW-.08),y:rnd(AH*.15,AH*.5)};if(!cross2(P.anchor,P,e.anchor,g))break}e.aim=headTo(e,g)}}}

/* ================= environments ================= */
const ENVS=[
 {sky:["#2f5fa8","#e9996a","#fbe0b0"],sun:true,clouds:0,ground:["#e8c08e","#a8774f"],fog:[250,205,160],pal:[[222,190,140],[205,125,85],[190,150,110],[230,170,120]],hmul:1,vig:.35},
 {sky:["#2a7de1","#6fb4f0","#d4ecff"],sun:false,clouds:1,ground:["#e8d9b0","#b79a68"],fog:[205,228,250],pal:[[238,214,150],[240,190,170],[226,200,120],[235,230,215],[215,170,110]],hmul:1,vig:.12},
 {sky:["#3d8be8","#87c3f5","#e2f3ff"],sun:false,clouds:1,ground:["#8fcf6a","#4f8f3a"],fog:[200,225,245],pal:[[200,170,130],[220,200,160],[180,140,100],[210,160,120]],hmul:.4,vig:.1}];
const ENVN=["e0","e1","e2"];
const clouds=(()=>{let s=3;const r=()=>(s=(s*16807)%2147483647)/2147483647,o=[];for(let i=0;i<46;i++)o.push({yaw:r()*360,el:6+r()*55,sz:.05+r()*.09,n:3+Math.floor(r()*3),o:r()});return o})();
let city=null;

/* ================= game state ================= */
const EYE=V(0,1.7,0);
// enemy strings start on rooftops around the city, some just out of view: [x as part of width, y as part of height]
const ROOFS=[[-.12,.56],[1.14,.52],[.16,.68],[.9,.7],[.42,.66]];
let P=null,E=[],loose=[],score=0,cuts=0,catches=0,elapsed=0,state="splash",finished=false,yaw=0,pitch=-13,pullHeld=false,pushHeld=false,toastT=0,mode="battle",tipShown=null,helpOpen=false;
let matchNo=0,target=0,spawned=0;
// online: everyone shares the same four places on screen, so a crossing is the same crossing on every phone
const SLOTS=[[.68,.76],[.3,.76],[.9,.69],[.1,.69]];
let room=null,mySlot=0,inRoomMatch=false,lastBy=null;
const slotAnchor=(slot,nx)=>({x:(SLOTS[slot][0]+(nx-.5)*.12)*AW,y:SLOTS[slot][1]*AH});
const level=()=>mode=="battle"?S.stage:0;
function measure(){const u=Math.min(W,H)||1;AW=W/u;AH=H/u}
function myAnchor(){return mode=="online"?{x:AW*SLOTS[mySlot][0],y:AH*SLOTS[mySlot][1]}:{x:AW*.6,y:AH*.76}}
function spawnEnemy(i){const[fx,fy]=ROOFS[i%ROOFS.length],a={x:fx*AW,y:fy*AH},side=fx<.5?[.1,.4]:[.72,.92];
 const e=new Kite(a,AW*(side[0]+Math.random()*(side[1]-side[0])),AH*(.18+Math.random()*.26),{...KSTATS.chand,sharp:1,hp:80+level()*4},[7,14,20,9,16,3,11,22][spawned%8],["#a8ffb0","#ff9ad0","#9fd8ff","#ffd27a","#e2b8ff"][i%5]);
 e.slot=i;e.ai.next=Math.max(3,7-level()*.4)+i*2.5+Math.random()*2;spawned++;return e}
function newMatch(){if(mode=="online"&&!(room&&inRoomMatch))mode="battle";if(!W)resize();measure();time=0;matchNo++;$("hud").classList.toggle("dead",false);
 const st=KSTATS[S.kite]||KSTATS.basic,gear=STRINGS[S.str]||STRINGS[0];
 P=new Kite(myAnchor(),AW*.5,AH*.32,{...st,sharp:st.sharp*gear.sharp,hp:Math.round(st.hp*gear.hp)},S.design,STRING_COL[S.str]);
 target=mode=="battle"?TARGETS[S.stage]:0;spawned=0;const n=mode=="battle"?(S.stage<4?3:S.stage<10?4:5):mode=="training"?1:0;
 E=[];for(let i=0;i<n;i++)E.push(spawnEnemy(i));
 if(mode=="online"){lastBy=null;P.x=AW*(SLOTS[mySlot][0]>.5?.68:.32);P.col=STRING_COL[S.str];
  E=room.seats.filter(q=>q.slot!=mySlot).map(q=>{const fam=CATS[Math.floor(q.design/6)]||CATS[0],st=KSTATS[fam[0]],line=STRINGS[q.line]||STRINGS[0];
   const e=new Kite(slotAnchor(q.slot,.5),AW*SLOTS[q.slot][0],AH*(.22+q.slot*.05),{...st,sharp:st.sharp*line.sharp,hp:Math.round(st.hp*line.hp)},q.design,STRING_COL[q.line]);e.slot=q.slot;e.name=q.name;e.remote={};return e})}
 loose=[];score=cuts=catches=0;elapsed=0;finished=false;contactPt=null;tipShown=null;parts=[];shake=flash=sparks=calm=0;resetGesture()}
function toast(m){const e=$("toast");e.textContent=m;e.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>e.style.opacity=0,1400)}
function cutKite(k){k.loose=true;k.age=0;k.tension=0;loose.push(k);burst(k===P?contactPt||k:contactPt||k,46,["#ffd23c","#ff5a4f","#fff","#35d0c0"],26);shake=1;flash=k===P?.5:.8;SND.snap(k===P);
 if(typeof navigator!="undefined"&&navigator.vibrate)navigator.vibrate(k===P?[120,60,180]:90);
 const m=matchNo;
 if(mode=="online"&&k!==P){if(k.by===mySlot){SND.cheer();cheerUntil=performance.now()/1000+3.5;cuts++;score+=100;toast(t("win"));P.hp=Math.min(P.maxhp,P.hp+P.maxhp*.35)}else toast("✂ "+k.name);return}
 if(k===P){toast(t("cutmsg"));resetGesture();$("hud").classList.toggle("dead",true);setTimeout(()=>{if(!finished&&m==matchNo)endMatch("loss")},1600);return}
 SND.cheer();cheerUntil=performance.now()/1000+3.5;cuts++;score+=100;toast(t("win"));P.hp=Math.min(P.maxhp,P.hp+P.maxhp*.35);
 if(mode=="battle"&&cuts>=target)setTimeout(()=>{if(!finished&&m==matchNo)endMatch("win")},1200);
 else setTimeout(()=>{const i=E.indexOf(k);if(m==matchNo&&!finished&&i>=0)E[i]=spawnEnemy(k.slot)},2200)}
async function endMatch(result){if(finished)return;finished=true;const won=result=="win"&&mode=="battle",net=mode=="online",over=net?room:null;
 if(net){inRoomMatch=false;if(room)leaveRoom()}
 if(won){S.unlocked=Math.max(S.unlocked,Math.min(TARGETS.length,S.stage+2));saveS()}$("bRe").textContent=t(won&&S.stage<TARGETS.length-1?"next":"rematch");$("bRe").dataset.next=net?"net":won&&S.stage<TARGETS.length-1?"1":"0";if(net)$("bRe").textContent=t("again");show("result");$("rT").textContent=result=="win"?t("win"):t("lose");
 const dur=Math.round(elapsed),body=$("rBody");$("rSub").textContent=(mode=="battle"?stageName(S.stage):net?t("onl"):t(mode))+(result=="win"?"":" · "+t("losetip"));
 $("rStats").innerHTML=[["score",score],["cuts",target?cuts+"/"+target:cuts],["catches",catches],["time",dur+"s"]].map(([k,v])=>`<div><b>${v}</b>${t(k)}</div>`).join("");body.textContent=t("calc");
 if(net){body.textContent=over&&over.reward?`+${over.reward} ${t("coins")}`:"";return}
 try{const r=await api.complete({result,dur,cuts,catches});body.textContent=`+${r.reward_coins} ${t("coins")}   +${r.reward_xp} XP   (${t("level")} ${r.level})`}catch(e){body.textContent=(e.code=="too_short"?t("short"):"⚠ "+(e.code||e.message))}}
function simulate(dt){
 time+=dt;elapsed+=dt;gestureTick(dt);
 if(!P.loose){P.anchor=myAnchor();P.anchor.x+=(P.x/AW-.5)*.12*AW;P.mode=pullHeld?"pull":pushHeld?"release":"idle"}
 const net=mode=="online";if(!net)for(const e of E)ai(e,dt);
 P.step(dt);for(const e of E)net?follow(e,dt):e.step(dt);combat(dt);
 for(let i=loose.length-1;i>=0;i--){const k=loose[i];if(k===P)continue;if(net||!E.includes(k))k.step(dt);
  if(k.gone){loose.splice(i,1);continue}
  if(!P.loose&&k.age>.6&&dist2(k,P)<.09){loose.splice(i,1);k.gone=true;catches++;score+=50;SND.loot();toast(t("catchmsg"))}}}
const STEP=.02;let acc=0,last=performance.now();
function update(now){const dt=Math.min(.1,(now-last)/1000);last=now;
 if((state=="hud"&&!helpOpen||mode=="online"&&state=="pause")&&!finished){acc+=dt;while(acc>=STEP){acc-=STEP;simulate(STEP)}
  if(mode=="training"||elapsed<18){const s=elapsed<6?"tip1":elapsed<12?"tip2":"tip3";if(s!=tipShown){tipShown=s;const tp=$("tip");tp.textContent=t(s);tp.style.opacity=1}}else if(tipShown){tipShown=null;$("tip").style.opacity=0}
 }
 if(state=="result")for(const k of loose)if(!k.gone)k.step(dt);
 sparks*=.92;SND.tick();draw();hudUpdate();requestAnimationFrame(update)}
