"use strict";
/* ================= input: gestures on the screen, no buttons =================
   swipe down = pull (the kite runs where its nose points)   swipe up = give string
   swipe sideways = turn the nose                            tap = point the nose there */
const keys={r:false,f:false,l:false,rt:false};
let G=null,pullT=0,pushT=0,swipe=[];
function resetGesture(){G=null;pullT=pushT=0;pullHeld=pushHeld=false;swipe=[];keys.r=keys.f=keys.l=keys.rt=false}
function gDown(x,y){G={x0:x,y0:y,x,y,py:y,dir:0,moved:false,t:performance.now()};swipe=[[x,y,performance.now()]]}
function gMove(x,y){if(!G||!P||P.loose)return;const dx=x-G.x,dy=y-G.y,step=Math.min(W,H)/devicePixelRatio*.05;G.x=x;G.y=y;
 swipe.push([x*devicePixelRatio,y*devicePixelRatio,performance.now()]);
 if(Math.hypot(x-G.x0,y-G.y0)>step*.6)G.moved=true;
 if(Math.abs(dx)>Math.abs(dy)*1.2){P.aim=null;P.head=wrap(P.head+dx/(Math.min(W,H)/devicePixelRatio)*5*S.sens);G.py=y;return}
 // vertical movement: past one step in a new direction switches between pulling and giving string
 if(y-G.py>step){G.dir=1;G.py=y;pullT=.45;pushT=0}else if(G.py-y>step){G.dir=-1;G.py=y;pushT=.55;pullT=0}
 else if((G.dir>0&&y>G.py)||(G.dir<0&&y<G.py))G.py=y}
function gUp(x,y){if(!G)return;if(!G.moved&&P&&!P.loose&&performance.now()-G.t<400){const u=Math.min(W,H)/devicePixelRatio;P.aim=headTo(P,{x:x/u,y:y/u})}G=null}
function gestureTick(dt){
 pullT-=dt;pushT-=dt;
 const holding=G&&G.moved?G.dir:0; // a finger resting after a swipe keeps doing it
 pullHeld=keys.r||holding>0||pullT>0;pushHeld=!pullHeld&&(keys.f||holding<0||pushT>0);
 const turn=(keys.rt?1:0)-(keys.l?1:0);if(turn&&P&&!P.loose){P.aim=null;P.head=wrap(P.head+turn*3.2*S.sens*dt)}}
const KEYMAP={r:"r",R:"r",ArrowDown:"r",f:"f",F:"f",ArrowUp:"f",ArrowLeft:"l",ArrowRight:"rt"};
addEventListener("keydown",e=>{if(e.target.tagName=="INPUT")return;if(e.key=="Escape"&&state=="hud")show("pause");const k=KEYMAP[e.key];if(k&&state=="hud")keys[k]=true});
addEventListener("keyup",e=>{const k=KEYMAP[e.key];if(k)keys[k]=false});
const stage=$("stage");
const local=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
stage.addEventListener("pointerdown",e=>{SND.init();if(state!="hud"||helpOpen||e.target.closest("button,#howto"))return;stage.setPointerCapture(e.pointerId);gDown(...local(e))});
stage.addEventListener("pointermove",e=>{if(G)gMove(...local(e))});
stage.addEventListener("pointerup",e=>{if(G)gUp(...local(e))});
stage.addEventListener("pointercancel",()=>G=null);stage.addEventListener("contextmenu",e=>e.preventDefault());
addEventListener("keydown",()=>SND.init());addEventListener("pointerdown",()=>SND.init()); // sound may only start after a touch
function showHelp(on){helpOpen=on;$("howto").classList.toggle("on",on)}
