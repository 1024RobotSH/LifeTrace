// I-02 双模式采集：desktop（设备外框，1280×1000）+ mobile（393×852 全屏）
const CDP = "http://127.0.0.1:9222";
const BASE = "http://localhost:4173/LifeTrace";
const ROUTES = [["01-home", "/"], ["02-archive", "/archive"], ["03-cadence", "/cadence"], ["04-report", "/report"], ["05-profile", "/profile"]];
const fs = await import("node:fs/promises");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const list = await (await fetch(`${CDP}/json/list`)).json();
const target = list.find((t) => t.type === "page");
const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 0; const pending = new Map();
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id && pending.has(d.id)) { const p = pending.get(d.id); pending.delete(d.id); d.error ? p.rej(new Error(JSON.stringify(d.error))) : p.res(d.result); } };
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
await new Promise((r) => { ws.onopen = r; });
await send("Page.enable");

async function shoot(mode, outDir) {
  await fs.mkdir(outDir, { recursive: true });
  if (mode === "mobile") {
    await send("Emulation.setDeviceMetricsOverride", { width: 393, height: 852, deviceScaleFactor: 2, mobile: true });
  } else {
    await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 1000, deviceScaleFactor: 1, mobile: false });
  }
  for (const [name, route] of ROUTES) {
    await send("Page.navigate", { url: `${BASE}${route}` });
    await sleep(1500);
    let clip;
    if (mode === "desktop") {
      const r = await send("Runtime.evaluate", {
        expression: `(() => { const s = document.querySelector('.app-shell'); if (!s) return null; const b = s.getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height, scale: 1 }; })()`,
        returnByValue: true,
      });
      clip = r.result.value;
    }
    const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false, ...(clip ? { clip } : {}) });
    await fs.writeFile(`${outDir}/${name}.png`, Buffer.from(shot.data, "base64"));
    console.log("saved", mode, name);
  }
}

await shoot("desktop", ".screenshots/i02-after/desktop");
await shoot("mobile", ".screenshots/i02-after/mobile");
ws.close();
