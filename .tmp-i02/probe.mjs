// I-02 基线探针：393×852 视口，逐路由测量横向顶死与顶部遮挡
const CDP = "http://127.0.0.1:9222";
const BASE = "http://localhost:4173/LifeTrace";
const ROUTES = ["/", "/archive", "/cadence", "/report", "/profile"];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function targets() {
  const res = await fetch(`${CDP}/json/list`);
  return res.json();
}

function connect(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    let id = 0;
    const pending = new Map();
    ws.onopen = () => resolve({
      send(method, params = {}) {
        return new Promise((res, rej) => {
          const msgId = ++id;
          pending.set(msgId, { res, rej });
          ws.send(JSON.stringify({ id: msgId, method, params }));
        });
      },
      close: () => ws.close(),
    });
    ws.onerror = reject;
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.id && pending.has(data.id)) {
        const { res, rej } = pending.get(data.id);
        pending.delete(data.id);
        data.error ? rej(new Error(JSON.stringify(data.error))) : res(data.result);
      }
    };
  });
}

const MEASURE = `(() => {
  const vw = window.innerWidth;
  const gutter = 22;
  const allowed = ['.page-shell', '.tab-bar', '.app-shell', '.dialog-wrap'];
  const out = [];
  const nodes = document.querySelectorAll('.page-shell *');
  for (const el of nodes) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const cs = getComputedStyle(el);
    if (cs.position === 'fixed') continue;
    // 只关心「视觉上有块」的元素：有背景或边框，或承载文字
    const hasBox = cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || cs.borderTopWidth !== '0px' || cs.boxShadow !== 'none';
    const isText = el.children.length === 0 && (el.textContent || '').trim().length > 0;
    if (!hasBox && !isText) continue;
    const left = Math.round(r.left);
    const right = Math.round(vw - r.right);
    if (left < 12 || right < 12) {
      out.push({
        tag: el.tagName.toLowerCase(),
        cls: el.className && typeof el.className === 'string' ? el.className.slice(0, 60) : '',
        text: (el.textContent || '').trim().slice(0, 24),
        left, right, w: Math.round(r.width),
      });
    }
  }
  const shell = document.querySelector('.app-shell');
  const page = document.querySelector('.page-shell');
  const first = page && page.firstElementChild;
  return {
    vw,
    shell: shell ? { w: Math.round(shell.getBoundingClientRect().width), h: Math.round(shell.getBoundingClientRect().height) } : null,
    pagePadding: page ? getComputedStyle(page).padding : null,
    firstChildTop: first ? Math.round(first.getBoundingClientRect().top) : null,
    violations: out.slice(0, 30),
    violationCount: out.length,
  };
})()`;

const main = async () => {
  const list = await targets();
  const page = list.find((t) => t.type === "page");
  if (!page) throw new Error("no page target");
  const client = await connect(page.webSocketDebuggerUrl);
  await client.send("Page.enable");
  await client.send("Runtime.enable");
  await client.send("Emulation.setDeviceMetricsOverride", {
    width: 393, height: 852, deviceScaleFactor: 2, mobile: true,
  });

  const results = {};
  for (const route of ROUTES) {
    await client.send("Page.navigate", { url: `${BASE}${route}` });
    await sleep(1400);
    const ready = await client.send("Runtime.evaluate", {
      expression: `!!document.querySelector('.tab-bar')`,
      returnByValue: true,
    });
    if (!ready.result.value) {
      await sleep(1200);
    }
    const res = await client.send("Runtime.evaluate", { expression: MEASURE, returnByValue: true });
    results[route] = res.result.value;
  }
  console.log(JSON.stringify(results, null, 2));
  client.close();
};

main().catch((e) => { console.error(e); process.exit(1); });
