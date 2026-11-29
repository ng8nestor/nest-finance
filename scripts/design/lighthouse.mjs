// Lighthouse scores for the design case study (docs/design/).
//
// Runs Lighthouse through npx (not a project dependency) against a running
// production preview, RUNS times per page and form factor, and records the
// median of each category. Medians because performance varies run to run;
// the other three categories are deterministic.
//
//   npm run build && npx vite preview --port 4173   # in another terminal
//   node scripts/design/lighthouse.mjs docs/design/before
//
// Env: BASE_URL (default http://localhost:4173), RUNS (default 3),
// CHROME_PATH (default: Google Chrome on macOS).
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const outDir = process.argv[2];
if (!outDir)
  throw new Error("usage: node scripts/design/lighthouse.mjs <outdir>");

const BASE = process.env.BASE_URL ?? "http://localhost:4173";
const RUNS = Number(process.env.RUNS ?? 3);
process.env.CHROME_PATH ??=
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const PAGES = { home: "/", login: "/login", demo: "/demo" };
const CATEGORIES = ["performance", "accessibility", "best-practices", "seo"];
const LIGHTHOUSE = "lighthouse@13.6.0";

const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const work = mkdtempSync(join(tmpdir(), "lh-"));
const results = {};

for (const [page, route] of Object.entries(PAGES)) {
  for (const formFactor of ["mobile", "desktop"]) {
    const runs = [];
    for (let run = 1; run <= RUNS; run++) {
      const file = join(work, `${page}-${formFactor}-${run}.json`);
      execFileSync(
        "npx",
        [
          "-y",
          LIGHTHOUSE,
          BASE + route,
          ...(formFactor === "desktop" ? ["--preset=desktop"] : []),
          "--output=json",
          `--output-path=${file}`,
          "--chrome-flags=--headless=new",
          "--quiet",
        ],
        { stdio: "inherit" },
      );
      runs.push(JSON.parse(readFileSync(file, "utf8")));
    }

    const key = `${page}-${formFactor}`;
    results[key] = Object.fromEntries(
      CATEGORIES.map((c) => [
        c,
        median(runs.map((r) => Math.round(r.categories[c].score * 100))),
      ]),
    );
    const first = runs[0].audits;
    results[key].lcp = first["largest-contentful-paint"].displayValue;
    results[key].cls = first["cumulative-layout-shift"].displayValue;
    results[key].performanceRange = [
      Math.min(
        ...runs.map((r) => Math.round(r.categories.performance.score * 100)),
      ),
      Math.max(
        ...runs.map((r) => Math.round(r.categories.performance.score * 100)),
      ),
    ];
    console.log(key, results[key]);
  }
}

mkdirSync(outDir, { recursive: true });
writeFileSync(
  join(outDir, "lighthouse.json"),
  JSON.stringify(
    { lighthouse: LIGHTHOUSE, runs: RUNS, base: BASE, results },
    null,
    2,
  ) + "\n",
);
