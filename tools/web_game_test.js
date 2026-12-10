// Runs the frontend's real game scripts with a stub DOM (no browser) and plays matches. Run: node tools/web_game_test.js
"use strict";
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..", "frontend");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
// the same scripts the page loads, in the same order
const script = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => fs.readFileSync(path.join(root, m[1]), "utf8")).join("\n");

function makeWorld(seed) {
  let now = 0, raf = null;
  const timers = [], els = {}, listeners = {};
  const noop = () => {};
  const ctx2d = new Proxy({}, { get: (o, k) => k in o ? o[k] : (String(k).startsWith("create") ? () => ({ addColorStop: noop }) : noop), set: (o, k, v) => (o[k] = v, true) });
  const el = () => {
    const e = { style: {}, children: [], textContent: "", value: "", className: "", classList: { toggle: noop },
      listeners: {}, addEventListener(n, f) { (this.listeners[n] = this.listeners[n] || []).push(f); },
      appendChild(c) { this.children.push(c); }, querySelector: () => el(), setPointerCapture: noop,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }), getContext: () => ctx2d, closest: () => null };
    Object.defineProperty(e, "dataset", { value: {} }); // read-only, as in a real browser
    Object.defineProperty(e, "innerHTML", { set() { e.children = []; }, get: () => "" });
    return e;
  };
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const math = Object.create(Math); math.random = rnd;
  const env = {
    Math: math, console, devicePixelRatio: 1, localStorage: {}, location: { protocol: "file:", search: "" }, URLSearchParams,
    document: { getElementById: id => els[id] || (els[id] = el()), createElement: el, documentElement: {} },
    addEventListener: (n, f) => (listeners[n] = listeners[n] || []).push(f),
    requestAnimationFrame: f => { raf = f; }, performance: { now: () => now },
    setTimeout: (f, ms) => (timers.push({ f, at: now + ms }), timers.length), clearTimeout: noop,
    setInterval: (f, ms) => (timers.push({ f, at: now + ms, every: ms }), timers.length), clearInterval: id => { if (timers[id - 1]) timers[id - 1].dead = true; },
  };
  // Plain Function (not vm) so long simulations run at full speed; `run` evals inside the game's own scope.
  const run = new Function(...Object.keys(env), script + "\n;return code => eval(code);")(...Object.values(env));
  const flush = () => new Promise(r => setImmediate(r));
  async function advance(seconds, each) {
    const end = now + seconds * 1000;
    while (now < end) {
      now += 20;
      for (const t of timers.slice()) if (!t.dead && t.at <= now) { if (t.every) t.at += t.every; else t.dead = true; t.f(); }
      if (each) each();
      const f = raf; raf = null; if (f) f(now);
      if (now % 500 === 0) await flush();
    }
    await flush();
  }
  return { run, advance, els, flush };
}

let failed = 0;
const check = (name, ok, info = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${info ? "  " + info : ""}`); if (!ok) failed++; };

module.exports = { makeWorld };
if (require.main === module) (async () => {
  // 1. every screen builds without throwing
  const w = makeWorld(5);
  await w.advance(4);
  check("splash leads to login for a new player", w.run("state") === "login", "state=" + w.run("state"));
  for (const sc of ["profile", "home", "mode", "setup", "shop", "mis", "board", "friends", "settings", "pause", "online"]) {
    try { w.run(`show("${sc}")`); await w.advance(0.2); check("screen " + sc, true); }
    catch (e) { check("screen " + sc, false, e.message); }
  }
  for (const l of [1, 2, 0]) w.run(`lang=${l};texts()`);
  check("language switch", true);

  // real rendering of a battle for a few seconds in every environment
  for (const env of [0, 1, 2]) {
    try { w.run(`S.env=${env}; mode="battle"; newMatch(); show("hud")`); await w.advance(2); check("render battle env " + env, true); }
    catch (e) { check("render battle env " + env, false, e.message); }
  }

  // a cut ends the match on the result screen, and the cut kite leaves the sky
  for (const [who, code, want] of [["player", "cutKite(P)", "loss"], ["enemies", "for(let i=0;i<target;i++)cutKite(E[i%E.length])", "win"]]) {
    const r = makeWorld(11); await r.advance(4); r.run('draw=()=>{};mode="battle";newMatch();show("hud")'); await r.advance(1);
    r.run(code); await r.advance(9);
    check(`${want}: result screen shows after ${who} cut`, r.run("state") === "result", "state=" + r.run("state"));
    if (who === "player") check("cut kite flies away and disappears", r.run("P.gone") === true);
  }

  // 2. shop purchase + equip (demo mode)
  await w.run('api.buy("chand")'); await w.run('api.equip("chand")');
  check("buy + equip kite", w.run("demo.coins") === 200 && w.run("demo.equipped") === "chand");
  let code = ""; try { await w.run('api.buy("champion")'); } catch (e) { code = e.code; }
  check("cannot buy without coins", code === "insufficient_coins");

  // 3. gestures (the stub screen is 1280 x 720)
  const f = makeWorld(7); await f.advance(4); f.run('draw=()=>{};mode="freefly";newMatch();show("hud")'); await f.advance(1);
  f.run("P.head=Math.PI/2"); let x0 = f.run("P.x"); f.run("gDown(600,300);gMove(600,360);gMove(600,420)"); await f.advance(.6);
  check("swipe down pulls: kite runs where its nose points", f.run("pullHeld") && f.run("P.x") > x0 + .08, `x ${x0.toFixed(2)} -> ${f.run("P.x").toFixed(2)}`);
  f.run("gUp(600,420)"); await f.advance(1);
  check("letting go stops the pull", !f.run("pullHeld"));
  f.run("gDown(600,420);gMove(600,360);gMove(600,300)"); const y0 = f.run("P.y"), l0 = f.run("P.len"); await f.advance(.8);
  check("swipe up gives string", f.run("pushHeld") && f.run("P.len") > l0 && f.run("P.y") < y0, `string ${l0.toFixed(2)} -> ${f.run("P.len").toFixed(2)}`);
  f.run("gUp(600,300)"); await f.advance(1);
  f.run("gDown(P.x*720-200,P.y*720);gUp(P.x*720-200,P.y*720)"); await f.advance(1);
  check("tap points the nose at the finger", Math.abs(f.run("P.head") + Math.PI / 2) < .5, "head " + f.run("P.head").toFixed(2));

  // 4. battles: crossing strings on screen is what cuts
  const c = makeWorld(3); await c.advance(4); c.run('draw=()=>{};mode="battle";newMatch();show("hud")');
  c.run("const e=E[0];e.anchor={x:0,y:.5};e.x=1.5;e.y=.3;P.x=.9;P.y=.2;E.length=1");
  const before = c.run("E[0].hp"); c.run('pullHeld=true;P.mode="pull";combat(.2)');
  check("crossed strings cut the enemy and wear yours", c.run("E[0].hp") < before && c.run("P.hp") < c.run("P.maxhp"));
  c.run("E[0].x=.2;E[0].y=.1"); const mid = c.run("E[0].hp"); c.run("combat(.2)");
  check("strings that do not cross do nothing", c.run("E[0].hp") === mid);

  // idle = hands off; hunter = turns to the nearest enemy string and pulls, backing off to give string
  const hunter = `(()=>{const l=E.filter(k=>!k.loose);if(P.loose||!l.length)return;const e=l.sort((a,b)=>dist2(a,P)-dist2(b,P))[0];
     const m={x:(e.x+e.anchor.x)/2,y:(e.y+e.anchor.y)/2};m.x=Math.max(.1,Math.min(AW-.1,e.x+(e.x-P.x)*.3));m.y=Math.min(AH*.55,e.y+AH*.12);
     P.aim=headTo(P,m);keys.r=!(cross2(P.anchor,P,e.anchor,e)===null&&dist2(P,m)<.08);keys.f=!keys.r})()`;
  for (const [label, bot] of [["idle", null], ["hunter", hunter]]) {
    const tally = { win: 0, loss: 0, unfinished: 0 }, times = [];
    for (let seed = 1; seed <= 6; seed++) {
      const b = makeWorld(seed * 101); await b.advance(4); b.run('draw=()=>{}');
      b.run('mode="battle"; newMatch(); show("hud")');
      let s = 0; while (s < 150 && !b.run("finished")) { await b.advance(1, bot ? () => b.run(bot) : null); s++; }
      const res = !b.run("finished") ? "unfinished" : (b.run("P.loose") ? "loss" : "win");
      tally[res]++; times.push(`${res}@${s}s(cuts ${b.run("cuts")})`);
    }
    console.log(`INFO  ${label} player: ${JSON.stringify(tally)}  ${times.join(" ")}`);
    if (label === "idle") check("opponents attack a player who does nothing", tally.loss >= 3);
    else check("an active player can win a battle", tally.win >= 3);
  }
  console.log(failed ? `\n${failed} CHECK(S) FAILED` : "\nALL CHECKS PASSED");
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error("CRASH", e); process.exit(1); });
