// Records docs/demo.gif: a fixed tour of the app, driven through headless
// Chrome over the DevTools protocol and encoded with ffmpeg. No project
// dependencies: Node 22's built-in WebSocket and fetch, plus the system's
// Chrome and ffmpeg.
//
//   npm run build && npx vite preview --port 4173   # in another terminal
//   node scripts/design/record-demo.mjs docs/demo.gif http://localhost:4173
//
// Env: CHROME_PATH (default: Google Chrome on macOS), FFMPEG (default: ffmpeg
// on PATH), MAX_BYTES (default 4,000,000: the script fails above it).
//
// Motion is not reduced here, so the count-up plays. A small ring stands in
// for the pointer, since headless Chrome draws none; it exists only in the
// recording.
import { execFileSync, spawn } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [outFile = "docs/demo.gif", base = "http://localhost:4173"] =
  process.argv.slice(2);
const CHROME =
  process.env.CHROME_PATH ??
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const FFMPEG = process.env.FFMPEG ?? "ffmpeg";
const MAX_BYTES = Number(process.env.MAX_BYTES ?? 4_000_000);
const WIDTH = 800;
const HEIGHT = 600;
const FPS = 12;
const PORT = 9336;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---- Chrome and the protocol ----------------------------------------------

const profile = mkdtempSync(join(tmpdir(), "rec-profile-"));
const chrome = spawn(CHROME, [
  "--headless=new",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`,
  "--hide-scrollbars",
  "--no-first-run",
  `--window-size=${WIDTH},${HEIGHT}`,
  "about:blank",
]);

async function pageSocketUrl() {
  for (let i = 0; i < 50; i++) {
    try {
      const targets = await (
        await fetch(`http://127.0.0.1:${PORT}/json`)
      ).json();
      const page = targets.find((t) => t.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      // Chrome is still starting.
    }
    await sleep(200);
  }
  throw new Error("Chrome did not start");
}

// Never leave a headless Chrome behind, whatever happens below.
process.on("exit", () => chrome.kill());
process.on("uncaughtException", (error) => {
  console.error(error);
  process.exit(1);
});
process.on("unhandledRejection", (error) => {
  console.error(error);
  process.exit(1);
});

const ws = new WebSocket(await pageSocketUrl());
await new Promise((resolve) =>
  ws.addEventListener("open", resolve, { once: true }),
);

let nextId = 0;
const pending = new Map();
const listeners = new Map();

ws.addEventListener("message", (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(msg.error.message));
    else resolve(msg.result);
  } else if (msg.method) {
    for (const fn of listeners.get(msg.method) ?? []) fn(msg.params);
  }
});

const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    nextId += 1;
    pending.set(nextId, { resolve, reject });
    ws.send(JSON.stringify({ id: nextId, method, params }));
  });

const on = (method, fn) =>
  listeners.set(method, [...(listeners.get(method) ?? []), fn]);

const once = (method) =>
  new Promise((resolve) => {
    const fn = (params) => {
      listeners.set(
        method,
        (listeners.get(method) ?? []).filter((f) => f !== fn),
      );
      resolve(params);
    };
    on(method, fn);
  });

const evaluate = async (expression) =>
  (
    await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    })
  ).result.value;

// ---- Screencast -------------------------------------------------------------

const frames = [];
on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
  frames.push({ data, time: metadata.timestamp });
  send("Page.screencastFrameAck", { sessionId });
});

// ---- Tour helpers -----------------------------------------------------------

// The stand-in pointer, added to each page after it loads.
const CURSOR = `(() => {
  if (document.getElementById("rec-cursor")) return;
  const c = document.createElement("div");
  c.id = "rec-cursor";
  Object.assign(c.style, {
    position: "fixed", left: "0", top: "0", width: "18px", height: "18px",
    margin: "-9px 0 0 -9px", borderRadius: "50%", pointerEvents: "none",
    border: "2px solid rgba(255,255,255,0.9)", background: "rgba(255,255,255,0.18)",
    boxShadow: "0 0 0 1px rgba(0,0,0,0.5)", zIndex: "2147483647",
    transform: "translate(${WIDTH / 2}px, ${HEIGHT + 40}px)",
    transition: "transform 0ms linear",
  });
  document.body.appendChild(c);
})()`;

let pointer = { x: WIDTH / 2, y: HEIGHT + 40 };

// Glides the ring to (x, y) and moves the real mouse with it.
async function moveTo(x, y, ms = 600) {
  await evaluate(`(() => {
    const c = document.getElementById("rec-cursor");
    c.style.transition = "transform ${ms}ms cubic-bezier(0.2, 0.65, 0.25, 1)";
    c.style.transform = "translate(${x}px, ${y}px)";
  })()`);
  const steps = Math.max(1, Math.round(ms / 40));
  for (let i = 1; i <= steps; i++) {
    const px = pointer.x + ((x - pointer.x) * i) / steps;
    const py = pointer.y + ((y - pointer.y) * i) / steps;
    await send("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: px,
      y: py,
    });
    await sleep(ms / steps);
  }
  pointer = { x, y };
}

async function centerOf(selector, text) {
  const rect = await evaluate(`(() => {
    const els = [...document.querySelectorAll(${JSON.stringify(selector)})];
    const el = ${text ? `els.find((e) => e.textContent.trim().startsWith(${JSON.stringify(text)}))` : "els[0]"};
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  })()`);
  if (!rect) throw new Error(`Not found: ${selector} ${text ?? ""}`);
  return rect;
}

async function click(selector, text) {
  const { x, y } = await centerOf(selector, text);
  await moveTo(x, y);
  await sleep(150);
  for (const type of ["mousePressed", "mouseReleased"]) {
    await send("Input.dispatchMouseEvent", {
      type,
      x,
      y,
      button: "left",
      clickCount: 1,
    });
  }
}

async function key(name, times = 1, gap = 160) {
  const codes = {
    ArrowRight: 39,
    ArrowLeft: 37,
    PageDown: 34,
    PageUp: 33,
    Tab: 9,
  };
  for (let i = 0; i < times; i++) {
    for (const type of ["rawKeyDown", "keyUp"]) {
      await send("Input.dispatchKeyEvent", {
        type,
        key: name,
        code: name,
        windowsVirtualKeyCode: codes[name],
      });
    }
    await sleep(gap);
  }
}

// Smooth-scrolls so the element's top sits `offset` px below the viewport top.
async function scrollToElement(selector, offset = 24, ms = 900) {
  await evaluate(`(async () => {
    const el = document.querySelector(${JSON.stringify(selector)});
    const target = window.scrollY + el.getBoundingClientRect().top - ${offset};
    const start = window.scrollY, t0 = performance.now();
    await new Promise((done) => {
      const step = (now) => {
        const p = Math.min((now - t0) / ${ms}, 1);
        const e = 1 - Math.pow(1 - p, 3);
        window.scrollTo(0, start + (target - start) * e);
        p < 1 ? requestAnimationFrame(step) : done();
      };
      requestAnimationFrame(step);
    });
  })()`);
}

// Resolves once the selector matches, polling every 30ms.
const waitFor = (selector) =>
  evaluate(`new Promise((r) => {
    const t = setInterval(() => {
      if (document.querySelector(${JSON.stringify(selector)})) {
        clearInterval(t);
        r(true);
      }
    }, 30);
  })`);

async function load(path, ready) {
  const loaded = once("Page.loadEventFired");
  await send("Page.navigate", { url: base + path });
  await loaded;
  await waitFor(ready);
  await evaluate("document.fonts.ready.then(() => true)");
  await evaluate(CURSOR);
}

// ---- The tour ---------------------------------------------------------------

await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", {
  width: WIDTH,
  height: HEIGHT,
  deviceScaleFactor: 1,
  mobile: false,
});

// Warm the cache first, so the click into the demo doesn't record a blank
// frame while its chunk downloads.
await load("/demo", ".command-center__bleed");
await load("/", ".landing__actions");
await send("Page.startScreencast", {
  format: "jpeg",
  quality: 92,
  maxWidth: WIDTH,
  maxHeight: HEIGHT,
  everyNthFrame: 1,
});

// 1. The landing page, then into the demo.
await sleep(1100);
await click("a", "Try the demo");
// A client-side route change: same document, so the ring stays. Wait for the
// dashboard to render.
await waitFor(".command-center__bleed");

// 2. The count-up plays, then a beat on the figure.
await sleep(1900);

// 3. Switch the payoff order; the ranks below reorder.
await scrollToElement(".payoff", 16, 700);
await sleep(250);
await click(".payoff__pill", "Snowball");
await sleep(600);
await scrollToElement(".cards", 16, 600);
await sleep(900);

// 4. The simulator: drag the extra payment from $100 to $300.
await scrollToElement(".simulator", 16, 700);
await sleep(300);
const thumb = await evaluate(`(() => {
  const s = document.querySelector(".simulator__slider");
  const r = s.getBoundingClientRect();
  const at = (v) => r.left + 12 + (r.width - 24) * (v / 1000);
  return { y: r.top + r.height / 2, from: at(100), to: at(300) };
})()`);
await moveTo(thumb.from, thumb.y);
await send("Input.dispatchMouseEvent", {
  type: "mousePressed",
  x: thumb.from,
  y: thumb.y,
  button: "left",
  clickCount: 1,
});
for (let i = 1; i <= 24; i++) {
  const x = thumb.from + ((thumb.to - thumb.from) * i) / 24;
  await send("Input.dispatchMouseEvent", {
    type: "mouseMoved",
    x,
    y: thumb.y,
    button: "left",
    buttons: 1,
  });
  await evaluate(
    `document.getElementById("rec-cursor").style.transition = "none", document.getElementById("rec-cursor").style.transform = "translate(${x}px, ${thumb.y}px)"`,
  );
  await sleep(60);
}
await send("Input.dispatchMouseEvent", {
  type: "mouseReleased",
  x: thumb.to,
  y: thumb.y,
  button: "left",
  clickCount: 1,
});
pointer = { x: thumb.to, y: thumb.y };
await sleep(900);

// 5. The chart, read from the keyboard: Tab from the slider, then step.
await scrollToElement(".simulator__chart-figure", 16, 700);
await moveTo(WIDTH - 40, HEIGHT - 40, 400);
await sleep(300);
await key("Tab");
await sleep(300);
await key("ArrowRight", 8, 110);
await key("PageDown", 2, 400);
await sleep(900);

// 6. The table view.
await click(".simulator__table-toggle summary");
await sleep(300);
await scrollToElement(".simulator__table-toggle", 120, 700);
await sleep(1500);

const endTime = Date.now() / 1000;
await send("Page.stopScreencast");
ws.close();
chrome.kill();

// ---- Encode -------------------------------------------------------------------

const work = mkdtempSync(join(tmpdir(), "rec-frames-"));
mkdirSync(work, { recursive: true });
const list = [];
frames.forEach((frame, i) => {
  const name = `f${String(i).padStart(5, "0")}.jpg`;
  writeFileSync(join(work, name), frame.data, "base64");
  const next = frames[i + 1]?.time ?? endTime;
  list.push(
    `file '${name}'`,
    `duration ${Math.max(next - frame.time, 0.001).toFixed(4)}`,
  );
});
list.push(`file 'f${String(frames.length - 1).padStart(5, "0")}.jpg'`);
writeFileSync(join(work, "frames.txt"), list.join("\n") + "\n");

// Two-pass palette: one palette for the whole clip (the UI is a few dark
// greys and two accents), then only the changed rectangle per frame.
execFileSync(
  FFMPEG,
  [
    "-y",
    "-loglevel",
    "error",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    join(work, "frames.txt"),
    "-vf",
    `fps=${FPS},scale=${WIDTH}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`,
    "-loop",
    "0",
    outFile,
  ],
  { stdio: "inherit" },
);

rmSync(work, { recursive: true, force: true });
rmSync(profile, { recursive: true, force: true });

const bytes = statSync(outFile).size;
const seconds = endTime - frames[0].time;
console.log(
  `${frames.length} frames over ${seconds.toFixed(1)}s -> ${outFile}, ${(bytes / 1e6).toFixed(2)} MB`,
);
if (bytes > MAX_BYTES) {
  console.error(`Over the ${(MAX_BYTES / 1e6).toFixed(1)} MB limit.`);
  process.exit(1);
}
