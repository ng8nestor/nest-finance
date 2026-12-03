# nest

[![CI](https://github.com/ng8nestor/nest-finance/actions/workflows/ci.yml/badge.svg)](https://github.com/ng8nestor/nest-finance/actions/workflows/ci.yml)

A debt dashboard that tells you, in dollars, what carrying your credit card balances costs you every month.

**Live demo → [nest-finance-nine.vercel.app/demo](https://nest-finance-nine.vercel.app/demo)**, with sample data and no account needed.

![nest demo](docs/demo.gif)

## Highlights

- **Try it without an account.** The [live demo](https://nest-finance-nine.vercel.app/demo) runs the real dashboard on sample cards.
- **Security lives in the database.** Postgres row-level security keeps each user's cards private, and the browser never sends a user id.
- **Tested money math.** All of the money math is pure functions in one file (`src/lib/finance.js`), and 128 unit tests that run in GitHub Actions on every pull request.
- **Accessible data visualization.** The payoff chart states its finding in the title, uses colorblind-checked colors, and can be read with the keyboard or as a table.
- **Measured performance.** On the mobile demo dashboard, Lighthouse performance went from 90 to 98 and load time (LCP) from 3.6 s to 2.4 s, with accessibility at 100.

## What it's for

Most budgeting apps look backwards: they categorize what you already spent and show you a pie chart of it. That's a useful thing to know and a bad thing to act on, because the money you spent is gone. nest asks a different question — what is your debt costing you _right now_, before you do anything at all?

The answer is the **interest bleed meter**, the number at the top of the dashboard: the sum of every card's monthly interest, labeled "Leaving your pocket every month," with the twelve-month projection under it and a one-line clarification that none of it reduces what you owe. It's the same arithmetic on a statement, but a statement shows one card and shows a payment received. This shows all of them and shows what you got for nothing. If the numbers for any card are unusable, the total refuses to render rather than quietly summing the rows it likes — an understated bleed figure is worse than no figure.

## Features (v0.1)

- Email/password auth via Supabase, with a protected `/dashboard` route.
- A public `/demo` route that runs the real dashboard on in-memory sample cards. It makes no Supabase calls, and edits reset on reload.
- Card CRUD — name, issuer, balance, APR, credit limit, minimum due, due date — validated client-side against the same rules the table's CHECK constraints enforce.
- Interest bleed meter: monthly and annual interest across all cards, with an animated count-up on the headline figure (the only animation in the app; disabled under `prefers-reduced-motion`).
- Overall credit utilization, drawn against the 30% threshold lenders look for, computed as total balances over total limits rather than as an average of per-card ratios.
- A "Balance growing" badge on any card whose monthly interest exceeds its minimum payment.
- Payoff ordering — avalanche (highest APR first) or snowball (smallest balance first) — with a per-card rank badge and APR heat shading. The choice persists in `localStorage`.
- Payoff simulator: a $0–$1,000 extra-payment slider, showing debt-free date, total interest paid, interest saved, and months saved, plus a Recharts line comparing the balance curve with and without the extra payment.
- A stated verdict in words when the debt never clears — on minimums alone, or even with the extra.

## Tech stack

|                                 |                                                                                                                                                                           |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React 19                        | The app is one screen of derived state; components re-deriving from a card list is the whole architecture.                                                                |
| Vite 8                          | Dev server with HMR, and `import.meta.env` handles the environment split without a config layer.                                                                          |
| React Router 7                  | Four routes, and the auth gate belongs in the route table where it's visible.                                                                                             |
| Supabase                        | Postgres, auth, and row-level security in one service — no backend to write or deploy.                                                                                    |
| Recharts                        | The only chart in the app is a two-series line chart; a full viz library would be more code than the chart.                                                               |
| Vanilla CSS + custom properties | A two-layer token system in `src/styles/tokens.css` (primitives, then semantic roles); no component CSS hardcodes a colour, size or duration. See [DESIGN.md](DESIGN.md). |
| Vercel                          | Static hosting plus the SPA rewrite in `vercel.json`, which is all a client-routed build needs.                                                                           |

## Architecture

```mermaid
flowchart LR
  subgraph browser["Browser — everything here is public"]
    UI["React UI<br/>pages, components, hooks"]
    FIN["lib/finance.js<br/>pure arithmetic"]
    SB["lib/supabase.js<br/>one client, publishable key"]
    UI --> FIN
    UI --> SB
  end

  SB -- "HTTPS + JWT" --> GT["Supabase GoTrue<br/>(auth: signup, login, refresh)"]
  SB -- "HTTPS + JWT" --> PR["PostgREST"]
  GT -- "issues JWT" --> SB

  subgraph db["Postgres — the trust boundary"]
    PR --> RLS["Row-level security<br/>auth.uid() = user_id"]
    RLS --> T["credit_cards<br/>user_id default auth.uid()"]
  end
```

Authorization lives in the database, not the client. Every request carries the user's JWT; Postgres reads the user id out of it with `auth.uid()` and four RLS policies compare that to `user_id` on each row, so a `select` returns only your cards no matter what the client asked for. `user_id` isn't in any insert payload either — the column defaults to `auth.uid()`, so the value written and the value checked come from the same call on the same request, and the browser has no way to name a different owner.

That's what makes shipping the publishable (anon) key in the bundle a non-issue. It identifies the project and carries no privileges of its own; anyone who extracts it gets exactly the access an anonymous visitor already has. A client-side filter like `.eq("user_id", me)` would be the opposite arrangement — a rule enforced by code the attacker controls.

## The formulas

Implemented in [`src/lib/finance.js`](src/lib/finance.js). Every dollar amount is rounded to the cent at the moment it becomes an amount, so intermediate float residue doesn't accumulate through the sums.

```js
// UNITS: balance, credit_limit, min_due are dollars.
//        apr_pct is a spoken percent — 24.99 means 24.99%.
//        The /100 lives in monthlyInterest and in the simulator's per-month
//        rate, and nowhere else — no component or formatter divides it.
//
// round2 is Math.round(x * 100) / 100 — money is decimal, floats are not.

monthlyInterest(card)   = round2( balance * (apr_pct / 100 / 12) )
totalMonthlyBleed(cards)= round2( Σ monthlyInterest(card) )   // null if any card is unusable
annualBleed(cards)      = round2( totalMonthlyBleed * 12 )     // derived, not re-computed from APRs

cardUtilization(card)   = balance / credit_limit               // null unless credit_limit > 0
overallUtilization(cs)  = Σ balance / Σ credit_limit           // NOT the mean of per-card ratios
isUtilizationHigh(r)    = r > 0.30                             // strictly greater; 30% exactly passes

balanceGrowsFlag(card)  = monthlyInterest(card) > min_due      // false, not null, when unknown

aprHeat(card, cards)    = (apr - minApr) / (maxApr - minApr)   // 1 when every rate is equal
```

`apr_pct / 12` is a display approximation, not the method your issuer uses. Card issuers bill on the average daily balance across a statement cycle, compounding daily against a periodic rate — which needs a cycle close date, a payment date, and a transaction history, none of which this app has. Dividing the annual rate by twelve answers "what did this month cost me" honestly with the data available; inventing the missing inputs would make the figure look more precise and be less true.

## The payoff simulator

`simulatePayoff(cards, extraPayment, strategy, today)` runs a month-by-month loop rather than a closed-form expression. There is an exact formula for clearing a _single_ balance at a fixed payment — it just answers a different problem. The thing being modeled is a _set_ of balances where the events that matter are discrete: the target card switches the instant one hits zero, a cleared card's minimum isn't saved but rolled onto the next card, and the payment order is recomputed each month over whatever still has a balance (under snowball, the smallest balance changes hands as cards shrink). A formula that assumed those away would be very precise about an easier question.

Each iteration: charge interest on every balance, pay each card's minimum capped at what it owes, sweep every unspent dollar of minimum plus the extra into a pool, then throw the whole pool at the current target — cascading to the next card if the pool overshoots.

Termination is checked up front, not discovered by the loop. The monthly outlay is constant (freed minimums are recycled), so if it doesn't exceed the first month's interest the balance grows forever; that returns `clears: false` with null figures, which the UI states in words. When it does exceed, the balance strictly falls and the loop provably ends. A 600-month cap sits behind that as a backstop.

## Design refresh (v2)

A redesign so nest reads as the same brand as [my portfolio](https://nestor-gonzalez-portfolio.vercel.app/), built on a token-based design system drawn from three references: **Apple** (one focal element per screen, type does the work), **Stripe** (crisp hairlines, one radius scale, a single subtle gradient) and **Tesla** (bold minimal, big numbers: the bleed meter is set like a speedometer). Behavior and data are unchanged. The full case study, with tokens, the two directions considered and a decision table, is in [DESIGN.md](DESIGN.md).

![Before and after, landing page and dashboard at 390px](docs/design/before-after.jpg)

![Before and after, payoff simulator](docs/design/chart-before-after.jpg)

### Measured results

Lighthouse 13.6 on a local production build, median of 3 runs per page and form factor, with the same script before and after ([`scripts/design/lighthouse.mjs`](scripts/design/lighthouse.mjs); raw numbers in [`before`](docs/design/before/lighthouse.json), [`after the redesign`](docs/design/after/lighthouse.json) and [`after the chart split`](docs/design/lazy-chart/lighthouse.json)). The table shows before against the final, shipped state.

| Page                   | Form factor | Performance  | Accessibility | Best practices | SEO          | LCP           |
| ---------------------- | ----------- | ------------ | ------------- | -------------- | ------------ | ------------- |
| Landing `/`            | mobile      | **93 → 100** | 100           | 100            | **92 → 100** | 2.7 s → 0.8 s |
| Landing `/`            | desktop     | 100          | 100           | 100            | **92 → 100** | 0.6 s → 0.2 s |
| Log in `/login`        | mobile      | 100          | 100           | 100            | **92 → 100** | 1.4 s → 0.8 s |
| Log in `/login`        | desktop     | 100          | 100           | 100            | **92 → 100** | 0.4 s → 0.2 s |
| Demo dashboard `/demo` | mobile      | **90 → 98**  | 100           | 100            | **92 → 100** | 3.6 s → 2.4 s |
| Demo dashboard `/demo` | desktop     | 100          | 100           | 100            | **92 → 100** | 0.8 s → 0.5 s |

The demo dashboard's mobile load time came from two steps. The redesign took it from 3.6 s to 3.1 s. Then Recharts moved into its own chunk, requested only when the chart nears the viewport, which took it to 2.4 s: requesting the chunk on mount had still competed with the first paint on a slow connection.

Accessibility was already 100 before the refresh and stayed there. Lighthouse runs a subset of automated checks and can't evaluate a chart, so the chart work below is listed separately.

### What changed

- **One token file, two layers.** `src/styles/tokens.css` holds primitives (the portfolio's black "stage" palette, fog greys, green, orange) and the semantic roles components read (surfaces, text, accent, debt, chart, meter, type, space, radius, motion). Components use no raw colour, size or duration.
- **Type.** Inter Tight and Newsreader, the portfolio's faces, self-hosted as Latin-subset `woff2` instead of a render-blocking Google Fonts stylesheet. Sentence-case labels replace letter-spaced capitals.
- **The bleed meter** is the one focal element: a white numeral sized to its panel with container query units, so a four-digit figure still fits a 320px screen. The count-up is the app's one signature animation; hover/focus colour fades are the only other motion, and both are off under `prefers-reduced-motion`.
- **The payoff chart as a data-viz showcase:**
  - The title states the finding ("$100 more a month clears your cards 26 months sooner"), computed for every case and unit-tested; the subtitle names the measure.
  - Axis titles, yearly ticks, solid hairline gridlines, 2px lines, and ringed end dots where each line reaches $0.
  - Series colours that pass a colorblind-safety check (protan/deutan ΔE 9.0, lightness band and contrast against the chart surface). The previous pair passed only narrowly and sat outside the dark-mode lightness band.
  - Identity never by colour alone: a line-key legend carries each payoff month.
  - Keyboard-readable: the chart takes focus, arrow keys move a crosshair month by month, and a live readout announces both balances. A text summary and a "Show as a table" view cover screen readers and anyone who can't hover.
- **The utilisation bar** is a real `role="meter"` with value text, a labelled 30% tick, and its status in words.
- **Wordmark:** the 123 KB PNG became an 11.5 KB SVG traced from it, drawn in `currentColor`.
- **Verified, not eyeballed:** every visible text node measured at 4.5:1 or better against its actual background, every interactive element at least 48px tall, and no horizontal scroll at 320px, across the landing, auth, 404 and demo pages (with the table and add-card form open).

### Reproduce

```bash
npm run build && npx vite preview --port 4173
```

```bash
node scripts/design/lighthouse.mjs docs/design/after
```

```bash
node scripts/design/screenshots.mjs docs/design/after http://localhost:4173
```

The demo GIF at the top of this README is recorded the same way, by a scripted tour in headless Chrome encoded with ffmpeg (it fails if the result is over 4 MB):

```bash
node scripts/design/record-demo.mjs docs/demo.gif http://localhost:4173
```

## Engineering notes

The code keeps short "why" comments; the longer reasoning behind them (units, rounding, the RLS ownership model, focus management, the count-up) lives in [`docs/NOTES.md`](docs/NOTES.md), linked from the comments that need it.

## How it was built

I built nest with AI coding agents (Claude Code). I scoped each step, reviewed every change, and merged it through a pull request with CI. The prompt for each step is in [docs/prompt-log.md](docs/prompt-log.md), and the reasoning behind the code is in [docs/NOTES.md](docs/NOTES.md).

## Running it locally

```bash
git clone https://github.com/ng8nestor/nest-finance.git
cd nest-finance
npm install
cp .env.example .env.local
```

Fill in `.env.local` with your Supabase project URL and publishable (anon) key, both from the project's API settings:

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Run [`docs/schema.sql`](docs/schema.sql) in the Supabase SQL editor to create the `credit_cards` table, enable RLS, and install the four ownership policies. Then:

```bash
npm run dev
```

Vite reads `.env.local` once at startup, so restart the dev server after editing it. Missing variables throw a named error at boot rather than an opaque failure on first login.

### Scripts

| Command         | What it does                                                        |
| --------------- | ------------------------------------------------------------------- |
| `npm run dev`   | Vite dev server with HMR.                                           |
| `npm test`      | Vitest unit tests for the finance math, formatters, and error copy. |
| `npm run lint`  | ESLint, including the React Hooks rules.                            |
| `npm run build` | Production build; the dashboard is a separate lazily-loaded chunk.  |

All four run in CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) on every pull request.

## Roadmap

**Not built. Nothing below exists in the code.**

- **v0.2** — Conscious Spending Plan (budget buckets) and the income/paycheck engine.
- **v0.3** — Sinking funds, goals, and an emergency fund.
- **Later** — The payment allocation engine, and an in-app AI assistant that reads real financial state and runs what-if scenarios.

## About

Built by **Nestor Gonzalez**, a Computer Science student at Montclair State University (B.S. expected January 2027). I'm looking for a full-time software engineering role.

[Portfolio](https://nestor-gonzalez-portfolio.vercel.app) · [LinkedIn](https://www.linkedin.com/in/nestorgonzalez8) · ng8.nestor@gmail.com
