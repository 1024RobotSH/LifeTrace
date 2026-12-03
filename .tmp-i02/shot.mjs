const CDP = "http://127.0.0.1:9222";
const BASE = "http://localhost:4173/LifeTrace";
const ROUTES = [["01-home", "/"], ["02-archive", "/archive"], ["03-cadence", "/cadence"], ["04-report", "/report"], ["05-profile", "/profile"]];
const OUT = process.argv[2] || ".screenshots/i02-before";
const fs = await import("node:fs/promises");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const list = await (await fetch(`${CDP}/json/list`)).json();
const page = list.find((t) => t.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
let id = 0; const pending = new Map();
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id && pending.has(d.id)) { const p = pending.get(d.id); pending.delete(d.id); d.error ? p.rej(new Error(JSON.stringify(d.error))) : p.res(d.result); } };
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
await new Promise((r) => { ws.onopen = r; });

await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 393, height: 852, deviceScaleFactor: 2, mobile: true });
await fs.mkdir(OUT, { recursive: true });
for (const [name, route] of ROUTES) {
  await send("Page.navigate", { url: `${BASE}${route}` });
  await sleep(1600);
  const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  await fs.writeFile(`${OUT}/${name}.png`, Buffer.from(shot.data, "base64"));
  console.log("saved", name);
}
ws.close();
