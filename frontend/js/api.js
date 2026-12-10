"use strict";
/* ================= API (Django backend, same-origin; demo fallback) ================= */
const API=((typeof PKC_CONFIG!="undefined"&&PKC_CONFIG.API_URL)||"")+"/api/v1/";let tok=localStorage.pkc_access||"",ref=localStorage.pkc_refresh||"",online=false,matchId=null;
async function call(path,method="GET",body,again){
  const r=await fetch(API+path,{method,headers:{"Content-Type":"application/json",...(tok?{Authorization:"Bearer "+tok}:{})},body:body?JSON.stringify(body):undefined});
  if(r.status==401&&ref&&!again&&!path.startsWith("auth/")){await renew();return call(path,method,body,true)}
  const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(j.error||r.status),{code:j.error||("http_"+r.status)});return j}
async function renew(){const j=await call("auth/refresh/","POST",{refresh:ref});tok=j.access;localStorage.pkc_access=tok;online=true}
async function resume(){ // pick up a saved session; guests and accounts both keep a refresh token
  if(location.protocol=="file:"||!ref)return;
  try{await renew()}catch(e){if(e.code=="http_401"||e.code=="token_not_valid")S.logged=0}}
async function signIn(kind,body){ // kind: guest | login | register
  tok="";const j=await call("auth/"+kind+"/","POST",body||{});tok=j.access;ref=j.refresh;localStorage.pkc_access=tok;localStorage.pkc_refresh=ref;online=true;S.logged=1;saveS()}
const demo={coins:500,level:1,equipped:"basic",owned:["basic"],claimedM:{},dailyDone:false,prog:{play_3:0,win_1:0,cut_3:0,catch_1:0}};
const KITES=[{code:"basic",name:"Basic Patang",rarity:"common",price:0,unlock_level:1},{code:"chand",name:"Chand Tara",rarity:"common",price:300,unlock_level:1},{code:"guddi",name:"Guddi Racer",rarity:"rare",price:900,unlock_level:3},{code:"champion",name:"Kapo Champion",rarity:"epic",price:2500,unlock_level:6}];
const MISS={play_3:[3,50],win_1:[1,100],cut_3:[3,80],catch_1:[1,60]};
const api={
 async profile(){return online?call("player/me/"):{coins:demo.coins,level:demo.level,equipped_kite:demo.equipped,display_name:S.name}},
 async setName(n){if(online)try{await call("player/me/","PATCH",{display_name:n})}catch(e){}},
 async kites(){return online?call("kites/"):KITES},
 async inventory(){return online?call("inventory/"):{kites:demo.owned,equipped:demo.equipped,coins:demo.coins}},
 async buy(code){if(online)return call("shop/purchase/","POST",{kite:code});const k=KITES.find(x=>x.code==code);if(demo.coins<k.price)throw{code:"insufficient_coins"};demo.coins-=k.price;demo.owned.push(code)},
 async equip(code){if(online)return call("inventory/equip/","POST",{kite:code});demo.equipped=code},
 async missions(){if(online)return call("missions/");return Object.entries(MISS).map(([m,[tg,rw]])=>({mission:m,target:tg,progress:demo.prog[m],reward_coins:rw,claimed:!!demo.claimedM[m],claimable:demo.prog[m]>=tg&&!demo.claimedM[m]}))},
 async claimM(m){if(online)return call("missions/claim/","POST",{mission:m});demo.claimedM[m]=1;demo.coins+=MISS[m][1]},
 async daily(){return online?call("rewards/daily/"):{claimed_today:demo.dailyDone,streak:demo.dailyDone?1:0,next_reward:50}},
 async roomNew(body){if(!online)throw{code:"needsrv"};return call("rooms/","POST",body)},
 async room(code,action,body){if(!online)throw{code:"needsrv"};return call(`rooms/${encodeURIComponent(code)}/${action}/`,"POST",body||{})},
 async claimD(){if(online)return call("rewards/daily/","POST",{});demo.dailyDone=true;demo.coins+=50},
 async board(){return online?call("leaderboard/"):[{rank:1,name:"Kapo Raja",points:4200,level:9},{rank:2,name:"Patang Queen",points:3100,level:7},{rank:3,name:"Manja Master",points:2400,level:6},{rank:4,name:S.name||"You",points:0,level:1}]},
 async start(n){matchId=null;if(online){try{matchId=(await call("matches/start/","POST",{opponents:n,tier:1})).match_id}catch(e){}}},
 async complete(r){if(online&&matchId)return call("matches/complete/","POST",{match_id:matchId,result:r.result,duration_seconds:r.dur,cuts:r.cuts,catches:r.catches});
   const win=r.result=="win";const c=win?100+50*r.cuts+10*Math.min(r.catches,5):20;demo.coins+=c;demo.prog.play_3=Math.min(3,demo.prog.play_3+1);if(win)demo.prog.win_1=1;demo.prog.cut_3=Math.min(3,demo.prog.cut_3+r.cuts);demo.prog.catch_1=Math.min(1,demo.prog.catch_1+r.catches);
   return{reward_coins:c,reward_xp:win?80:15,level:demo.level,score:0}}
};
