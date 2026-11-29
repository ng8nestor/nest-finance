// Screenshots via the Chrome DevTools Protocol, with no dependencies (Node 22's
// global WebSocket + fetch). True device emulation (a 390px CSS viewport, which
// --window-size cannot give because Chrome clamps the minimum window width) and
// prefers-reduced-motion, so the bleed meter shows its final figure.
//
//   npm run build && npx vite preview --port 4173   # in another terminal
//   node scripts/design/screenshots.mjs docs/design/before http://localhost:4173
//
// Env: CHROME_PATH (default: Google Chrome on macOS).
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [outDir, base] = process.argv.slice(2);
const CHROME =
  process.env.CHROME_PATH ??
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9333;

const chrome = spawn(CHROME, [
  "--headless=new",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${mkdtempSync(join(tmpdir(), "cdp-"))}`,
  "--hide-scrollbars",
  "--no-first-run",
  "about:blank",
]);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function targetSocket() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      const page = list.find((t) => t.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(200);
  }
  throw new Error("Chrome did not start");
}

const ws = new WebSocket(await targetSocket());
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0;
const pending = new Map();
const waiters = [];
ws.addEventListener("message", (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
  } else if (msg.method) {
    for (const w of waiters.splice(0))
      if (w.method === msg.method) w.resolve();
      else waiters.push(w);
  }
});
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    pending.set(++id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
const once = (method) =>
  new Promise((resolve) => waiters.push({ method, resolve }));

await send("Page.enable");
await send("Emulation.setEmulatedMedia", {
  features: [{ name: "prefers-reduced-motion", value: "reduce" }],
});

const DEVICES = {
  mobile: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true },
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
};
const PAGES = { home: "/", login: "/login", demo: "/demo" };

for (const [device, metrics] of Object.entries(DEVICES)) {
  await send("Emulation.setDeviceMetricsOverride", metrics);
  for (const [name, route] of Object.entries(PAGES)) {
    const loaded = once("Page.loadEventFired");
    await send("Page.navigate", { url: base + route });
    await loaded;
    await send("Runtime.evaluate", {
      expression: "document.fonts.ready",
      awaitPromise: true,
    });
    await sleep(800); // lazy chunk + layout settle

    const shot = await send("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(outDir, `${name}-${device}.png`), shot.data, "base64");

    if (name === "demo") {
      // Scroll through once so content that loads on approach (the payoff
      // chart) is present in the full-page capture.
      await send("Runtime.evaluate", {
        expression: "window.scrollTo(0, document.body.scrollHeight)",
      });
      await sleep(1200);
      await send("Runtime.evaluate", { expression: "window.scrollTo(0, 0)" });
      await sleep(300);
      const full = await send("Page.captureScreenshot", {
        format: "png",
        captureBeyondViewport: true,
      });
      writeFileSync(
        join(outDir, `${name}-${device}-full.png`),
        full.data,
        "base64",
      );
    }

    const { result } = await send("Runtime.evaluate", {
      expression:
        "JSON.stringify({w: innerWidth, overflow: document.documentElement.scrollWidth > innerWidth})",
    });
    console.log(device, name, result.value);
  }
}

ws.close();
chrome.kill();
