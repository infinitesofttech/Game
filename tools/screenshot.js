// Takes portrait screenshots of the running web game through Chrome DevTools and reports frames per second.
// Usage: node tools/screenshot.js out_dir name=query [name=query ...]   (server must be running on 127.0.0.1:8000)
"use strict";
const { spawn } = require("child_process"), fs = require("fs"), os = require("os"), path = require("path");
const CHROME = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"].find(fs.existsSync);
const [out, ...shots] = process.argv.slice(2);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pkc-"));
  const chrome = spawn(CHROME, ["--headless=new", "--hide-scrollbars", "--remote-debugging-port=9333", "--user-data-dir=" + dir, "about:blank"], { stdio: "ignore" });
  try {
    let page;
    for (let i = 0; i < 60 && !page; i++) { await sleep(500); try { page = (await (await fetch("http://127.0.0.1:9333/json")).json()).find(t => t.type === "page"); } catch (e) {} }
    const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    let id = 0; const wait = new Map(), errors = [];
    ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { wait.get(d.id)(d); wait.delete(d.id); } else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception.description); };
    const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    await send("Runtime.enable");
    await send("Emulation.setDeviceMetricsOverride", { width: 540, height: 1170, deviceScaleFactor: 1, mobile: false });
    for (const s of shots) {
      const [name, query] = [s.slice(0, s.indexOf("=")), s.slice(s.indexOf("=") + 1)];
      await send("Page.navigate", { url: "http://127.0.0.1:5173/?" + query }); await sleep(5000);
      const fps = (await send("Runtime.evaluate", { expression: "new Promise(r=>{let n=0;const t=performance.now();const f=()=>{n++;performance.now()-t<2000?requestAnimationFrame(f):r(n/2)};requestAnimationFrame(f)})", awaitPromise: true, returnByValue: true })).result.result.value;
      const img = (await send("Page.captureScreenshot", { format: "png" })).result.data;
      fs.writeFileSync(path.join(out, name + ".png"), Buffer.from(img, "base64"));
      console.log(name, "fps", fps);
    }
    console.log(errors.length ? "PAGE ERRORS:\n" + [...new Set(errors)].slice(0, 5).join("\n") : "no page errors");
    ws.close();
  } finally { chrome.kill(); }
})();
