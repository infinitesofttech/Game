"use strict";
(async()=>{await resume();texts();orient();{const k=$("logoKite").getContext("2d");k.drawImage(design(0),0,0,160,160)}newMatch();requestAnimationFrame(update);
 const q=new URLSearchParams(location.search);if(q.get("lang"))lang=+q.get("lang"),texts();if(q.get("env"))S.env=+q.get("env");if(q.get("name"))S.name=q.get("name");
 const sc=q.get("screen");if(sc=="play"){mode="battle";await api.start(TARGETS[S.stage]);newMatch();show("hud")}else if(sc)show(sc);else splash()})();
