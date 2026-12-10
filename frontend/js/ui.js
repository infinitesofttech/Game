"use strict";
/* ================= UI ================= */
const SCREENS=["stages","hud","splash","login","profile","home","mode","setup","shop","mis","board","friends","settings","pause","loading","result","online"];
function show(name){state=name;$("bRestart").style.display=mode=="online"?"none":"";if(room&&!inRoomMatch&&name!="online")leaveRoom();SCREENS.forEach(n=>$(n).classList.toggle("on",n==name));
 const f={stages:buildStages,login:()=>{$("lgMsg").textContent=""},home:refreshHome,shop:refreshShop,mis:refreshMis,board:refreshBoard,mode:buildMode,setup:buildSetup,profile:buildProfile,settings:buildSettings,online:buildOnline}[name];if(f)f()}
function texts(){document.documentElement.lang=["en","hi","gu"][lang];const set=(id,k)=>{$(id).textContent=t(k)};
 set("spT","title");set("spS","subtitle");set("lgT","title");set("bGuest","guest");set("lgH","loginH");set("pfT","profileT");set("pfGo","start");$("pfName").placeholder=t("name");
 set("tTitle","title");set("tSub","subtitle");set("tFest","fest");set("tMulti","multi");set("sgT","stageT");set("bLogin","login");set("bReg","register");$("lgUser").placeholder=t("user");$("lgPass").placeholder=t("pass");set("bShop","shop");set("bMis","missions");set("bBoard","board");set("bFriends","friends");
 ["mdBack","shopBack","misBack","bdBack","frBack","stBack","olBack"].forEach(i=>set(i,"back"));
 set("mdT","modeT");set("suT","setupT");set("suGo","start");set("shopT","shop");set("misT","missions");set("bdT","board");set("frT","friends");set("frB","frB");set("frS","frS");
 set("stT","settings");set("stSens","sens");set("stSfx","sfx");set("stGfx","gfx");set("stLang","lang");set("stMus","musicT");set("olT","multi");set("olQuick","quick");set("olCreate","create");set("olJoin","join");set("olShare","share");set("olGo","start");set("olLeave","leave");set("frGo","create");$("olIn").placeholder=t("codeT");set("stRot","screenT");set("bRestart","restart");$("langBtn").textContent="🌐 "+LANGNAME[lang];
 set("pT","paused");set("bResume","resume");set("bQuit","quit");set("bRe","rematch");set("bHome","home");set("ldT","loadingT");
 set("hwT","howT");set("hw1","pull");set("hw1s","howDown");set("hw2","howMove");set("hw2s","howTap");set("hw3","push");set("hw3s","howUp");set("hw4s","howSide");$("status").textContent=location.protocol=="file:"?t("offline"):"";buildSettings()}
async function refreshHome(){texts();$("bAccount").textContent="👤 "+(S.logged?(S.name||"Guest"):t("login"));
 for(const b of FLAGS)b.className=+b.dataset.l==lang?"sel":"";
 try{const p=await api.profile();$("coins").textContent=p.coins;if(S.logged)$("bAccount").textContent=`👤 ${S.name||p.display_name} · ${t("level")} ${p.level}`;setKite(p.equipped_kite)}catch(e){}}
function buildStages(){const w=$("stGrid");w.innerHTML="";TARGETS.forEach((tg,i)=>{const open=i<S.unlocked,d=document.createElement("div");d.className="stg "+(open?"open":"lock");
 if(open)d.style.backgroundImage=`url(assets/city${i%CITIES.length+1}.webp)`;
 d.innerHTML=`<b>${String(i+1).padStart(2,"0")}</b><div class="nm">${stageName(i)}</div>`+(i<S.unlocked-1?`<span class="ok">✓</span>`:"")+(open?`<div class="tg">${t("target")} ${tg}</div>`:`<div class="lk">🔒</div>`);
 if(open)d.onclick=()=>pickStage(i);w.appendChild(d)})}
function pickStage(i){S.stage=i;stageLook(i);saveS();mode="battle";show("setup")}
function buildProfile(){$("pfName").value=S.name;const av=$("pfAv");av.innerHTML="";["🪁","🦚","🐯","🦁","🐘","🌞"].forEach(a=>{const d=document.createElement("div");d.className="av"+(a==S.avatar?" sel":"");d.textContent=a;d.onclick=()=>{S.avatar=a;buildProfile()};av.appendChild(d)});$("pfCountry").value=S.country}
function buildMode(){const w=$("mdTiles");w.innerHTML="";const defs=[["freefly","🪁","freeflyD",1],["battle","⚔️","battleD",1],["onl","🌐","onlD",1],["room","🔑","roomD",1],["training","🎯","trainingD",1]];
 for(const[k,ic,d,ok]of defs){const el=document.createElement("div");el.className="tile"+(ok?"":" lock");el.innerHTML=`<div class="ic">${ic}</div><div>${t(k)}</div><small>${t(d)}</small>`;if(ok)el.onclick=()=>{if(k=="battle")return show("stages");if(k=="onl"){show("online");return enterRoom("quick")}if(k=="room")return show("online");mode=k;show("setup")};w.appendChild(el)}}
const pause_=ms=>new Promise(r=>setTimeout(r,ms));
function netMsg(code){$("olMsg").textContent=code?t(T[code]?code:"needsrv"):""}
function buildOnline(){$("olStart").style.display=room?"none":"flex";$("olRoom").style.display=room?"flex":"none";if(!room)return;
 $("olCode").textContent=room.public?t("quick"):room.code;$("olShare").style.display=room.public?"none":"";
 const w=$("olList");w.innerHTML="";for(const q of room.seats){const row=document.createElement("div"),b=document.createElement("b"),cv_=document.createElement("canvas");row.className="card";cv_.width=cv_.height=160;cv_.getContext("2d").drawImage(design(q.design),0,0,160,160);b.className="grow";b.textContent=q.name+(q.slot==room.you?" ★":"");row.appendChild(cv_);row.appendChild(b);w.appendChild(row)}
 $("olGo").style.display=room.host&&!room.public?"":"none";$("olGo").className=room.seats.length>1?"gold big":"dis big";
 $("olWait").textContent=room.seats.length<2?t("waiting"):room.public?t("starting"):room.host?"":t("hostwait")}
async function enterRoom(how,code){netMsg();if(room)return;
 if(!S.logged)return show("login");
 const me={design:S.design,line:S.str,env:Math.floor(Math.random()*CITIES.length),quick:how=="quick"};
 if(how=="join"&&!/^[A-Z0-9]{5}$/.test(code))return netMsg("no_room");
 try{if(S.name)await api.setName(S.name);const v=how=="join"?await api.room(code,"join",me):await api.roomNew(me);
  if(room)return;room=v;mySlot=v.you;cityPic(v.env);buildOnline();roomLoop(v.code)}catch(e){netMsg(e.code)}}
function leaveRoom(){if(!room)return;const code=room.code;room=null;inRoomMatch=false;api.room(code,"leave").catch(()=>{})}
async function roomLoop(code){let fails=0;
 while(room&&room.code==code){
  const mine=inRoomMatch&&state!="loading"?{state:{x:P.x/AW,y:P.y/AH,h:P.head,hp:P.hp/P.maxhp,m:P.mode},dead:P.loose,by:lastBy}:{};
  try{const v=await api.room(code,"sync",mine);if(!room||room.code!=code)return;fails=0;applyRoom(v)}
  catch(e){if(!room||room.code!=code)return;if(e.code=="no_room"||e.code=="not_in_room"||++fails>12){const playing=inRoomMatch;room=null;inRoomMatch=false;if(playing){finished=true;mode="battle";newMatch()}show("online");netMsg(e.code);return}}
  await pause_(inRoomMatch?120:700)}}
function applyRoom(v){room=v;
 if(!inRoomMatch){if(v.status=="waiting"){if(state=="online")buildOnline();return}
  if(v.status=="playing"){mySlot=v.you;S.env=v.env;S.tint=0;mode="online";inRoomMatch=true;newMatch();show("hud");$("tip").style.opacity=0;toast(t("go"))}
  else{room=null;if(state=="online")buildOnline()}return}
 for(const e of E){const q=v.seats.find(x=>x.slot==e.slot);if(!q||!q.alive){if(!e.loose){e.by=q?q.by:null;cutKite(e)}}else e.remote=q.state}
 if(v.status=="finished"&&!P.loose&&!finished)endMatch(v.winner==v.you?"win":"loss")}
const CATS=[["basic","Patang","#4c8a2e"],["chand","Chand Tara","#b8603a"],["guddi","Patang Fast","#b0305a"],["champion","Champion","#7a5a10"]];
function setKite(code){const c=CATS.findIndex(x=>x[0]==code);if(c<0)return;S.kite=code;if(Math.floor(S.design/6)!=c)S.design=SHOW[c];saveS()}
const SHOW=[0,7,16,23]; // the paper shown for each kite family
function stats(code){const q=KSTATS[code]||KSTATS.basic,dots=n=>"●".repeat(n)+"○".repeat(5-n);return[["speed",Math.round((q.speed-1)*17)+2],["power",Math.round((q.sharp-1)*6)+2],["tough",Math.round((q.hp-100)/10)+2]].map(([k,n])=>`${t(k)} ${dots(Math.min(5,n))}`)}
async function buildSetup(){const kw=$("suKites"),sw=$("suStrings");kw.innerHTML=sw.innerHTML="";let inv={kites:["basic"]};try{inv=await api.inventory()}catch(e){}
 setKite(inv.equipped||S.kite);
 kw.innerHTML=sw.innerHTML="";
 CATS.forEach(([code,name,col],c)=>{const own=inv.kites.includes(code),head=document.createElement("div");head.className="cat";head.textContent=name+(own?"":" 🔒");head.style.background=col;kw.appendChild(head);
  for(let p=0;p<6;p++){const id=c*6+p,d=document.createElement("div"),cv_=document.createElement("canvas");d.className="cell"+(own?(S.design==id?" sel":""):" lock");d.style.background=col+"99";cv_.width=cv_.height=160;cv_.getContext("2d").drawImage(design(id),0,0,160,160);d.appendChild(cv_);
   d.onclick=()=>{if(!own)return show("shop");S.design=id;S.kite=code;saveS();api.equip(code).catch(()=>{});buildSetup()};kw.appendChild(d)}});
 {const box=document.createElement("div"),big=document.createElement("canvas"),txt=document.createElement("div"),c=Math.floor(S.design/6);box.className="prev";big.width=big.height=160;big.getContext("2d").drawImage(design(S.design),0,0,160,160);
  txt.textContent=[CATS[c][1],...stats(CATS[c][0])].join("\n");box.appendChild(big);box.appendChild(txt);kw.appendChild(box)}
 const h=document.createElement("div");h.className="cat";h.textContent=t("lines");sw.appendChild(h);
 ["cotton","manja","glass"].forEach((k,i)=>{const d=document.createElement("div");d.className="line"+(S.str==i?" sel":"");d.innerHTML=`<img src="assets/reel.webp" alt="" style="filter:${["grayscale(1) brightness(2.4)","none","hue-rotate(75deg) brightness(1.9)"][i]}">${t(k)}`;d.onclick=()=>{S.str=i;saveS();buildSetup()};sw.appendChild(d)})}
function buildSettings(){$("sens").value=S.sens;$("tgSfx").textContent=S.sfx?t("on"):t("off");$("tgMus").textContent=S.music?t("on"):t("off");$("tgGfx").textContent=S.gfx?t("hi"):t("lo");$("bRotH").textContent=t(S.land?"landscape":"portrait")}
async function refreshShop(){$("shopMsg").textContent="";const Ls=$("shopList");Ls.innerHTML="";try{const[ks,inv,p]=await Promise.all([api.kites(),api.inventory(),api.profile()]);$("shopMsg").textContent=`${t("coins")}: ${p.coins}`;
 for(const k of ks){const own=inv.kites.includes(k.code),row=document.createElement("div");row.className="card";row.innerHTML=`<canvas width="160" height="160"></canvas><div class="grow"><b></b><small></small><small class="st"></small></div>`;row.querySelector("b").textContent=k.name;row.querySelector("small").textContent=`${k.rarity.toUpperCase()} • ${t("unlock")} ${k.unlock_level}`;
  row.querySelector("canvas").getContext("2d").drawImage(design(SHOW[Math.max(0,CATS.findIndex(c=>c[0]==k.code))]),0,0,160,160);
  row.querySelector(".st").textContent=stats(k.code).join("  ");
  const b=document.createElement("button");
  if(own&&inv.equipped==k.code){b.textContent=t("equipped");b.className="green"}else if(own){b.textContent=t("equip");b.onclick=async()=>{await api.equip(k.code);setKite(k.code);refreshShop()}}
  else if(p.level<k.unlock_level){b.textContent=t("locked");b.className="dis"}else{b.textContent=`${t("buy")} ${k.price}`;b.className="gold";b.onclick=async()=>{try{await api.buy(k.code);refreshShop()}catch(e){$("shopMsg").textContent=e.code=="insufficient_coins"?t("no_coins"):e.code}}}
  row.appendChild(b);Ls.appendChild(row)}}catch(e){$("shopMsg").textContent=e.code||e.message}}
async function refreshMis(){const Ls=$("misList");Ls.innerHTML="";$("misMsg").textContent="";try{const[d,ms]=await Promise.all([api.daily(),api.missions()]);
 const r0=document.createElement("div");r0.className="card gold";r0.innerHTML=`<div><b></b></div>`;r0.querySelector("b").textContent=`${t("daily")}  (${t("streak")}: ${d.streak})`;const b0=document.createElement("button");
 if(d.claimed_today){b0.textContent=t("claimed");b0.className="dis"}else{b0.textContent=`${t("claim")} +${d.next_reward}`;b0.className="gold";b0.onclick=async()=>{await api.claimD();refreshMis()}}r0.appendChild(b0);Ls.appendChild(r0);
 for(const m of ms){const row=document.createElement("div");row.className="card";row.innerHTML=`<div><b></b><small></small></div>`;row.querySelector("b").textContent=t("m_"+m.mission);row.innerHTML=`<div class="grow"><b></b><small></small><i class="pg"><u style="width:${100*Math.min(1,m.progress/m.target)}%"></u></i></div>`;row.querySelector("b").textContent=t("m_"+m.mission);row.querySelector("small").textContent=`${m.progress}/${m.target}`;const b=document.createElement("button");
  if(m.claimed){b.textContent=t("claimed");b.className="dis"}else if(m.claimable){b.textContent=t("claim");b.className="green";b.onclick=async()=>{await api.claimM(m.mission);refreshMis()}}else{b.textContent=`+${m.reward_coins}`;b.className="dis"}row.appendChild(b);Ls.appendChild(row)}}catch(e){$("misMsg").textContent=e.code||e.message}}
async function refreshBoard(){const Ls=$("bdList");Ls.innerHTML="";try{const rows=await api.board();for(const r of rows){const row=document.createElement("div");row.className="card"+(r.rank==1?" gold":"");row.innerHTML=`<div><b></b><small></small></div><div style="font-size:4cqmin">${["🥇","🥈","🥉"][r.rank-1]||"#"+r.rank}</div>`;row.querySelector("b").textContent=r.name;row.querySelector("small").textContent=`${t("level")} ${r.level}  •  ${r.points} ${t("pts")}`;Ls.appendChild(row)}}catch(e){$("bdMsg").textContent=e.code||e.message}}
function hudUpdate(){if(state!="hud"||!P)return;
 $("hpP").style.width=(P.hp/P.maxhp*100)+"%";
 {const q=P.loose?0:P.tension;$("tensP").style.width=q*100+"%";$("tensP").style.background=q>.8?"#ff4f3a":q>.4?"#ffd23c":"#6fe36f";$("tensT").textContent=t(q>.8?"pull":q<.3?"push":"tension")}
 $("kills").innerHTML=target?`<b>${cuts}</b>${t("cuts")}<small>${t("target")} ${target}</small>`:"";$("hudCoins").textContent=$("coins").textContent||"0"}
async function goMatch(){$("ldN").textContent=mode=="battle"?stageName(S.stage):t(mode);$("ldG").textContent=mode=="battle"?`${t("target")}: ${TARGETS[S.stage]}`:"";show("loading");const bar=$("ldBar");bar.style.width="0";let p=0;const iv=setInterval(()=>{p+=14;bar.style.width=Math.min(100,p)+"%"},90);
 await api.start(mode=="battle"?TARGETS[S.stage]:1);newMatch();if(!S.howto&&typeof Image!="undefined")showHelp(true);await new Promise(r=>setTimeout(r,800));clearInterval(iv);show("hud");$("tip").style.opacity=1}
function splash(){show("splash");const bar=$("spBar");let p=0;const iv=setInterval(()=>{p+=7;bar.style.width=Math.min(100,p)+"%";if(p>=100){clearInterval(iv);show(S.name&&S.logged?"home":"login")}},90)}
const FLAGS=[0,1,2].map(i=>{const b=(document.querySelectorAll?document.querySelectorAll("#flags button")[i]:null)||{dataset:{l:i}};b.onclick=()=>{lang=i;localStorage.lang=i;refreshHome()};return b});
async function auth(kind){const u=$("lgUser").value.trim(),pw=$("lgPass").value;$("lgMsg").textContent="";
 try{await signIn(kind,kind=="guest"?{}:{username:u,password:pw});$("lgPass").value="";
  if(kind=="register"){S.name=u;api.setName(u)}else if(kind=="login"){try{S.name=(await api.profile()).display_name||u}catch(e){S.name=u}}
  saveS();show(S.name?"home":"profile")}
 catch(e){if(kind=="guest"){online=false;S.logged=1;saveS();show(S.name?"home":"profile")}else $("lgMsg").textContent=t(/^http_401$/.test(e.code)?"bad_login":T[e.code]?e.code:"needsrv")}}
$("bGuest").onclick=()=>auth("guest");$("bLogin").onclick=()=>auth("login");$("bReg").onclick=()=>auth("register");$("lgX").onclick=()=>show("home");
$("bAccount").onclick=()=>{if(S.logged&&typeof confirm=="function"){if(!confirm(t("logout")))return;S.logged=0;S.name="";tok=ref="";online=false;localStorage.pkc_access=localStorage.pkc_refresh="";saveS()}show("login")};
$("pfGo").onclick=()=>{S.name=($("pfName").value||"").trim()||"Player"+Math.floor(Math.random()*900+100);S.country=$("pfCountry").value;saveS();api.setName(S.name);show("home")};
$("bPlay").onclick=()=>show(S.logged?"stages":"login");$("bMulti").onclick=()=>show(S.logged?"mode":"login");$("sgX").onclick=()=>show("home");
$("bShop").onclick=()=>show("shop");$("bMis").onclick=()=>show("mis");$("bBoard").onclick=()=>show("board");$("bFriends").onclick=()=>show("friends");$("bSet").onclick=()=>show("settings");
["mdBack","shopBack","misBack","bdBack","frBack","stBack","olBack"].forEach(i=>$(i).onclick=()=>show("home"));
$("olQuick").onclick=()=>enterRoom("quick");$("olCreate").onclick=()=>enterRoom("create");$("olJoin").onclick=()=>enterRoom("join",$("olIn").value.trim().toUpperCase());
$("olLeave").onclick=()=>{leaveRoom();buildOnline()};
$("olGo").onclick=async()=>{if(!room)return;try{applyRoom(await api.room(room.code,"start"))}catch(e){netMsg(e.code)}};
$("olShare").onclick=async()=>{if(!room||typeof navigator=="undefined")return;const text=`Patang Kapo Che: ${t("codeT")} ${room.code}\n${location.origin}${location.pathname}`;
 try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);$("olMsg").textContent=t("copied")}}catch(e){}};
$("frGo").onclick=()=>{if(!S.logged)return show("login");show("online");enterRoom("create")};$("suBack").onclick=()=>show(mode=="battle"?"stages":"mode");
$("suGo").onclick=goMatch;
$("langBtn").onclick=()=>{lang=(lang+1)%3;localStorage.lang=lang;texts()};
$("sens").oninput=e=>{S.sens=+e.target.value;saveS()};$("tgSfx").onclick=()=>{S.sfx^=1;saveS();buildSettings()};$("tgMus").onclick=()=>{S.music^=1;saveS();buildSettings()};$("tgGfx").onclick=()=>{S.gfx^=1;saveS();buildSettings()};
$("pausebtn").onclick=()=>show("pause");$("bResume").onclick=()=>show("hud");$("bRestart").onclick=goMatch;
if(document.addEventListener)document.addEventListener("visibilitychange",()=>{SND.sleep(document.hidden);if(document.hidden&&state=="hud"&&!finished)show("pause")});$("bQuit").onclick=()=>{if(mode=="online"){leaveRoom();mode="battle"}newMatch();show("home")};
$("bHelp").onclick=()=>showHelp(true);$("hwOk").onclick=()=>{S.howto=1;saveS();showHelp(false)};$("bRotH").onclick=()=>{S.land=S.land?0:1;saveS();orient();buildSettings()};
$("bRe").onclick=()=>{if($("bRe").dataset.next=="net"){mode="battle";newMatch();return show("online")}if($("bRe").dataset.next=="1"){S.stage++;stageLook(S.stage);saveS()}goMatch()};$("bHome").onclick=()=>{if(mode=="online")mode="battle";newMatch();show("home")};
function orient(){$("stage").classList.toggle("land",!!S.land);resize()}
