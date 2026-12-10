"use strict";
/* ================= sound (synthesised, no files) ================= */
const SND=(()=>{let ac=null,windG,humG,hum,noise,music=null,musicName=null,kids=null;
 const B={}; // recordings (web/assets/snd_*.mp3, credits in CREDITS.md)
 function init(){if(typeof AudioContext=="undefined")return;if(ac){if(ac.state=="suspended"&&!document.hidden)ac.resume();return}ac=new AudioContext();
  noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);let last=0;for(let i=0;i<d.length;i++){last=(last+.04*(Math.random()*2-1))/1.04;d[i]=last*3}
  const src=ac.createBufferSource();src.buffer=noise;src.loop=true;windG=ac.createGain();windG.gain.value=0;src.connect(windG).connect(ac.destination);src.start();
  hum=ac.createOscillator();hum.type="triangle";humG=ac.createGain();humG.gain.value=0;hum.connect(humG).connect(ac.destination);hum.start();
  if(location.protocol!="file:")for(const n of["dhol2","flute","kids","cheer","wow"])fetch("assets/snd_"+n+".mp3").then(r=>r.arrayBuffer()).then(a=>ac.decodeAudioData(a)).then(buf=>B[n]=buf).catch(()=>{})}
 function loop(name){const s=ac.createBufferSource(),v=ac.createGain();s.buffer=B[name];s.loop=true;s.loopStart=.3;s.loopEnd=Math.max(1,B[name].duration-.4);v.gain.value=0;s.connect(v).connect(ac.destination);s.start();return{s,v}}
 function clip(name,from,dur,vol,delay=0){if(!ac||!S.sfx||!B[name])return false;const s=ac.createBufferSource(),v=ac.createGain(),at=ac.currentTime+delay;s.buffer=B[name];v.gain.setValueAtTime(.001,at);v.gain.linearRampToValueAtTime(vol,at+.15);v.gain.setValueAtTime(vol,at+dur*.6);v.gain.linearRampToValueAtTime(.001,at+dur);s.connect(v).connect(ac.destination);s.start(at,from);s.stop(at+dur);return true}
 function tone(f0,f1,dur,type,vol,delay=0){if(!ac||!S.sfx)return;const o=ac.createOscillator(),v=ac.createGain(),at=ac.currentTime+delay;o.type=type;o.frequency.setValueAtTime(f0,at);o.frequency.exponentialRampToValueAtTime(f1,at+dur);v.gain.setValueAtTime(vol,at);v.gain.exponentialRampToValueAtTime(.001,at+dur);o.connect(v).connect(ac.destination);o.start(at);o.stop(at+dur)}
 function hiss(dur,freq,vol,delay=0){if(!ac||!S.sfx)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain(),at=ac.currentTime+delay;s.buffer=noise;f.type="bandpass";f.frequency.value=freq;v.gain.setValueAtTime(vol,at);v.gain.exponentialRampToValueAtTime(.001,at+dur);s.connect(f).connect(v).connect(ac.destination);s.start(at,Math.random());s.stop(at+dur)}
 return{init,
  sleep(off){if(ac)off?ac.suspend():ac.resume()},
  playing:()=>musicName,
  tick(){if(!ac)return;const live=state=="hud"&&S.sfx&&P&&!finished,at=ac.currentTime;windG.gain.setTargetAtTime(live?.1:0,at,.2);const q=live&&!P.loose?clamp(P.tension/P.breakT,0,1):0;hum.frequency.setTargetAtTime(110+q*260,at,.1);humG.gain.setTargetAtTime(q*.05,at,.1);if(live&&sparks>.3&&Math.random()<.25)hiss(.07,3500+Math.random()*2500,.5);
   // music: dhol on the roof, flute in the menus
   const inMatch=state=="hud"||state=="pause",want=!S.music||state=="splash"||state=="result"?null:inMatch?"dhol2":"flute";
   if(want!=musicName&&(!want||B[want])){if(music){const old=music;old.v.gain.setTargetAtTime(0,at,.3);old.s.stop(at+1.5)}music=want?loop(want):null;musicName=want}
   if(music)music.v.gain.setTargetAtTime(musicName=="flute"?.22:state=="pause"?.08:.2,at,.6);
   if(!kids&&B.kids)kids=loop("kids");if(kids)kids.v.gain.setTargetAtTime(inMatch&&S.sfx?.55:0,at,.5)},
  snap(own){tone(900,90,.25,"sawtooth",.2);hiss(.3,2500,.8);if(own)clip("wow",0,4,1)},
  cheer(){if(!clip("cheer",7,5,.8))for(let i=0;i<14;i++)hiss(.5,700+Math.random()*1400,.35,i*.07);[523,659,784,1046].forEach((f,i)=>tone(f,f,.22,"square",.05,i*.11))},
  loot(){[880,1320].forEach((f,i)=>tone(f,f,.15,"sine",.2,i*.1))}}})();
