// Generates docs/design/directions.html: the two proposed design directions
// side by side, each showing the landing headline, the bleed meter, and the
// payoff chart. The figures and the chart's curves come from the app's own
// demo cards and simulatePayoff, so the preview shows real output, not
// placeholder shapes.
//
//   node scripts/design/directions.mjs
import { writeFileSync } from "node:fs";
import { sampleCards } from "../../src/lib/demo.js";
import {
  annualBleed,
  overallUtilization,
  simulatePayoff,
  totalMonthlyBleed,
} from "../../src/lib/finance.js";

const TODAY = new Date(2026, 10, 29);
const cards = sampleCards(TODAY);
const plan = simulatePayoff(cards, 100, "avalanche", TODAY);
const base = simulatePayoff(cards, 0, "avalanche", TODAY);

const money = (n, d = 2) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
const month = (d) =>
  d.toLocaleString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

const bleed = totalMonthlyBleed(cards);
const util = Math.round(overallUtilization(cards) * 100);
const monthsSooner = base.months - plan.months;
const saved = base.totalInterest - plan.totalInterest;

// Chart geometry, in SVG units. Years on x (ticks every 12 months), owed on y.
const W = 340,
  H = 200,
  L = 44,
  R = 12,
  T = 12,
  B = 34;
const maxY = 16000;
const x = (m) => L + (m / base.months) * (W - L - R);
const y = (v) => T + (1 - v / maxY) * (H - T - B);
const path = (series) =>
  series
    .map((v, m) => `${m ? "L" : "M"}${x(m).toFixed(1)},${y(v).toFixed(1)}`)
    .join("");
const yTicks = [0, 4000, 8000, 12000, 16000];
const xTicks = [0, 12, 24, 36, 48, 60];

function chart(t) {
  return `
  <figure class="chart">
    <figcaption>
      <p class="chart-title">$100 more a month clears your cards ${monthsSooner} months sooner</p>
      <p class="chart-sub">Total owed across all cards, paying in avalanche order</p>
      <ul class="legend">
        <li><span class="key" style="background:${t.plan}"></span>With $100 extra</li>
        <li><span class="key" style="background:${t.base}"></span>Minimums only</li>
      </ul>
    </figcaption>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Line chart. With $100 extra, the total owed reaches zero in ${month(plan.payoffDate)}; on minimums only, in ${month(base.payoffDate)}.">
      ${yTicks
        .map(
          (
            v,
          ) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="${t.grid}" stroke-width="1"/>
      <text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" class="tick">${v ? "$" + v / 1000 + "K" : "$0"}</text>`,
        )
        .join("")}
      ${xTicks.map((m) => `<text x="${x(m)}" y="${H - B + 16}" text-anchor="middle" class="tick">${m / 12}</text>`).join("")}
      <text x="${(L + W - R) / 2}" y="${H - 2}" text-anchor="middle" class="axis-title">Years from now</text>
      <text transform="translate(10 ${(T + H - B) / 2}) rotate(-90)" text-anchor="middle" class="axis-title">Total owed</text>
      <path d="${path(base.balances)}" fill="none" stroke="${t.base}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="${path(plan.balances)}" fill="none" stroke="${t.plan}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="${x(plan.months)}" cy="${y(0)}" r="4" fill="${t.plan}" stroke="${t.surface}" stroke-width="2"/>
      <circle cx="${x(base.months)}" cy="${y(0)}" r="4" fill="${t.base}" stroke="${t.surface}" stroke-width="2"/>
      <text x="${x(plan.months) + 8}" y="${y(0) - 6}" text-anchor="start" class="end">${month(plan.payoffDate)}</text>
      <text x="${x(base.months)}" y="${y(0) - 22}" text-anchor="end" class="end">${month(base.payoffDate)}</text>
    </svg>
  </figure>`;
}

function panel(name, sub, t) {
  return `
<section class="dir" style="${Object.entries(t.vars)
    .map(([k, v]) => `${k}:${v}`)
    .join(";")}">
  <header class="dir-head"><h2>${name}</h2><p>${sub}</p></header>

  <div class="frame landing">
    <p class="eyebrow">nest</p>
    <h3 class="headline">See what your debt <em>costs you</em> every month.</h3>
    <p class="lede">A debt dashboard that adds up the interest on every card, then shows how an extra payment moves your debt-free date.</p>
    <div class="ctas"><a class="btn">Try the demo</a><a class="link">Sign up</a></div>
  </div>

  <div class="frame meter">
    <p class="label"><span class="dot"></span>Leaving your pocket every month</p>
    <p class="hero">${money(bleed)}</p>
    <p class="hero-sub">${money(annualBleed(cards))} a year in interest, none of it paying down what you owe.</p>
    <div class="util">
      <div class="util-row"><span>Credit used</span><strong>${util}%</strong></div>
      <div class="track"><div class="fill" style="width:${util}%"></div><div class="mark" style="left:30%"></div></div>
      <p class="util-note">Lenders look for 30% or less</p>
    </div>
  </div>

  <div class="frame">
    ${chart(t.chart)}
    <p class="saved"><strong>${money(saved, 0)}</strong> less interest · debt-free <strong>${month(plan.payoffDate)}</strong></p>
  </div>
</section>`;
}

const stage = {
  vars: {
    "--bg": "#000000",
    "--surface": "#0d0d0f",
    "--line": "rgba(255,255,255,0.09)",
    "--text": "#f5f5f7",
    "--text-2": "#c4c4c9",
    "--muted": "#a1a1a6",
    "--accent": "#4cc38a",
    "--on-accent": "#000000",
    "--debt": "#ff7a59",
    "--track": "rgba(255,122,89,0.18)",
    "--shadow": "none",
    "--accent-grad":
      "linear-gradient(100deg,#4cc38a 10%,#8fe0b5 55%,#2fa86f 90%)",
  },
  chart: {
    plan: "#2e9e6a",
    base: "#e8603c",
    grid: "rgba(255,255,255,0.09)",
    surface: "#0d0d0f",
  },
};
const paper = {
  vars: {
    "--bg": "#f6f7f9",
    "--surface": "#ffffff",
    "--line": "rgba(11,12,14,0.08)",
    "--text": "#0b0c0e",
    "--text-2": "#33383f",
    "--muted": "#626873",
    "--accent": "#006847",
    "--on-accent": "#ffffff",
    "--debt": "#b3361b",
    "--track": "rgba(179,54,27,0.12)",
    "--shadow":
      "0 40px 80px -42px rgba(0,0,0,0.44), 0 0 0 1px rgba(0,0,0,0.05)",
    "--accent-grad":
      "linear-gradient(100deg,#006847 10%,#2f8f62 55%,#0b5b3e 90%)",
  },
  chart: {
    plan: "#007a52",
    base: "#7c6cf0",
    grid: "rgba(11,12,14,0.08)",
    surface: "#ffffff",
  },
};

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>nest — design directions</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600&family=Newsreader:ital,opsz,wght@1,6..72,400&display=swap">
<style>
*{box-sizing:border-box;margin:0}
body{font-family:"Inter Tight",Arial,sans-serif;background:#1c1c1f;padding:24px;display:flex;gap:24px;justify-content:center;flex-wrap:wrap}
.dir{width:390px;background:var(--bg);color:var(--text);padding:28px 20px 32px;border-radius:28px;display:flex;flex-direction:column;gap:20px}
.dir-head h2{font-size:13px;font-weight:600;letter-spacing:.02em;color:var(--muted)}
.dir-head p{font-size:13px;color:var(--muted)}
.frame{background:var(--surface);border-radius:18px;padding:24px;box-shadow:var(--shadow);border:1px solid var(--line)}
.landing{background:transparent;border:0;box-shadow:none;padding:8px 4px}
.eyebrow{font-weight:600;font-size:15px;color:var(--muted)}
.headline{font-size:44px;line-height:.98;font-weight:550;letter-spacing:-.055em;margin:14px 0 16px}
.headline em{font-family:Newsreader,Georgia,serif;font-style:italic;font-weight:400;letter-spacing:-.03em;background:var(--accent-grad);-webkit-background-clip:text;background-clip:text;color:transparent;padding-right:.08em}
.lede{font-size:17px;line-height:1.5;color:var(--text-2)}
.ctas{display:flex;gap:20px;align-items:center;margin-top:24px}
.btn{background:var(--accent);color:var(--on-accent);border-radius:999px;padding:14px 24px;font-weight:600;font-size:15px;min-height:48px;display:inline-flex;align-items:center}
.link{color:var(--text);font-size:15px;border-bottom:1px solid currentColor;padding-bottom:2px}
.label{font-size:14px;color:var(--muted);display:flex;align-items:center;gap:8px}
.dot{width:8px;height:8px;border-radius:50%;background:var(--debt)}
.hero{font-size:84px;line-height:1;font-weight:500;letter-spacing:-.06em;margin:14px 0 10px;font-feature-settings:"ss01"}
.hero-sub{font-size:15px;line-height:1.45;color:var(--text-2)}
.util{margin-top:24px;padding-top:20px;border-top:1px solid var(--line)}
.util-row{display:flex;justify-content:space-between;font-size:14px;color:var(--muted)}
.util-row strong{color:var(--debt);font-weight:600;font-variant-numeric:tabular-nums}
.track{position:relative;height:6px;border-radius:999px;background:var(--track);margin:12px 0 8px}
.fill{height:100%;border-radius:999px;background:var(--debt)}
.mark{position:absolute;top:-4px;width:2px;height:14px;background:var(--text);border-radius:1px}
.util-note{font-size:13px;color:var(--muted)}
.chart-title{font-size:19px;line-height:1.25;font-weight:600;letter-spacing:-.02em}
.chart-sub{font-size:13px;color:var(--muted);margin:4px 0 12px}
.legend{list-style:none;padding:0;display:flex;gap:16px;font-size:13px;color:var(--text-2);margin-bottom:8px}
.legend li{display:flex;align-items:center;gap:6px}
.key{width:14px;height:2px;border-radius:1px}
svg{width:100%;height:auto;display:block}
.tick{font-size:10px;fill:var(--muted);font-variant-numeric:tabular-nums}
.axis-title{font-size:10px;fill:var(--muted)}
.end{font-size:10px;font-weight:600;fill:var(--text)}
.saved{font-size:14px;color:var(--text-2);margin-top:12px}
.saved strong{color:var(--text);font-weight:600}
</style></head><body>
${panel("A · Stage", "Dark. The portfolio's black film-stage palette, Tesla-scale numerals.", stage)}
${panel("B · Paper", "Light. The portfolio's paper palette, Stripe-style framed cards.", paper)}
</body></html>
`;

writeFileSync(
  new URL("../../docs/design/directions.html", import.meta.url),
  html,
);
console.log("wrote docs/design/directions.html");
