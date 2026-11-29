# nest — design refresh (v2)

**Status: proposal. Pick Direction A or B; nothing below is built yet.**
Behavior and data are unchanged by this work. It changes how the app looks, not what it computes.

![The two directions side by side, rendered from the demo's real figures](docs/design/directions.jpg)

_Both columns are rendered from the app's own demo cards and `simulatePayoff`, not mock numbers. Regenerate with `node scripts/design/directions.mjs`, then open [`docs/design/directions.html`](docs/design/directions.html)._

---

## 1. Goal

Make nest read as the same brand as the [portfolio](https://nestor-gonzalez-portfolio.vercel.app/), and make its two charts a data-viz showcase. The three references, turned into rules this design can be checked against:

| Reference                                          | What it means here, concretely                                                                                                                                                                                            |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Apple**: one focal element, type does the work   | Each screen has exactly one display-size element (the bleed figure on the dashboard, the headline on the landing page). No letter-spaced uppercase eyebrows, no decorative borders; hierarchy comes from size and weight. |
| **Stripe**: polish, crisp detail, subtle gradients | 1px hairlines, one radius scale, designed focus states. The only gradient is the brand accent: the italic phrase in the landing headline, the same treatment the portfolio uses.                                          |
| **Tesla**: bold minimal, big numbers               | The bleed figure is set like a speedometer: an 84–120px numeral with proportional figures, a small label above, one line of context below. The count-up is its "needle", and it stays the only animation.                 |

---

## 2. Baseline (before)

Measured on a local production build (`vite preview`) on 29 Nov 2026, using `scripts/design/lighthouse.mjs` (Lighthouse 13.6 through `npx`, median of 3 runs) and `scripts/design/screenshots.mjs` (headless Chrome over the DevTools protocol, true 390px device emulation, reduced motion so the count-up shows its final value). The after-numbers will use the same scripts.

| Page                   | Form factor | Performance | Accessibility | Best practices | SEO |
| ---------------------- | ----------- | ----------- | ------------- | -------------- | --- |
| Landing `/`            | mobile      | 93          | 100           | 100            | 92  |
| Landing `/`            | desktop     | 100         | 100           | 100            | 92  |
| Log in `/login`        | mobile      | 100         | 100           | 100            | 92  |
| Log in `/login`        | desktop     | 100         | 100           | 100            | 92  |
| Demo dashboard `/demo` | mobile      | 90          | 100           | 100            | 92  |
| Demo dashboard `/demo` | desktop     | 100         | 100           | 100            | 92  |

Raw medians: [`docs/design/before/lighthouse.json`](docs/design/before/lighthouse.json). Screenshots: [`docs/design/before/`](docs/design/before/) (`*-mobile.png` at 390px, `*-desktop.png` at 1440px, plus full-page captures of the dashboard).

### What the numbers and a manual review found

1. **Lighthouse accessibility is already 100 on every page.** Lighthouse runs a subset of axe-core checks; it doesn't catch the chart problems below, so a 100 here doesn't mean the charts are accessible.
2. **SEO is 92 because there is no `robots.txt`.** The SPA rewrite serves `index.html` at `/robots.txt`, and Lighthouse reads that as 59 errors.
3. **Mobile performance (90 on `/demo`)** is held back by render-blocking Google Fonts (about 800ms) and a 123 KB PNG wordmark. The LCP is 3.6s on `/demo` mobile.
4. **The payoff chart:**
   - The title describes the panel, not the finding.
   - Neither axis has a title, and the gridlines are dashed.
   - The SVG has no text alternative and no table view.
   - Tooltip rows are keyed by color swatch alone.
   - The series colors pass the palette validator's colorblind check, but only just (ΔE 8.1; the target is 8). Both colors also sit above the dark-mode lightness band (L 0.73 / 0.68, band 0.48–0.67), so they glare. Small changes break the pairing: with the portfolio's green, or on a light background, a green/orange pair drops below the colorblind target.
5. **The utilization meter** has no text equivalent for its 30% mark beyond the sentence below it (it is `aria-hidden`).
6. **The hero figure is set in DM Mono with tabular digits.** Monospace digits suit columns. At display size they look loose, and they don't match the portfolio.
7. **The letter-spaced uppercase labels** ("LEAVING YOUR POCKET EVERY MONTH") wrap onto two lines at 390px.
8. **The fonts differ from the portfolio** (Nunito + DM Mono here; Inter Tight + Newsreader there), so the two don't read as one brand.

---

## 3. Shared by both directions

These rules hold whichever direction is chosen.

### Tokens

Every value comes from `src/styles/tokens.css`, which is reorganized into two layers:

- **Primitives:** raw values, named by what they are (`--green-500`, `--ink-900`, `--space-4`).
- **Semantic tokens:** named by role (`--accent`, `--text-muted`, `--chart-plan`). Components only use these.

Recharts gets colors as `var(--chart-…)` strings, so the chart has no hex values in JSX.

### Type

| Token                                                        | Value                                  | Use                                                                                                                                                          |
| ------------------------------------------------------------ | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `--font-sans`                                                | `"Inter Tight", system-ui, sans-serif` | Everything, including numbers (the portfolio's face).                                                                                                        |
| `--font-accent`                                              | `"Newsreader", Georgia, serif`, italic | **One phrase on the landing page only**, in the brand gradient. Never in the app UI, never for numbers.                                                      |
| `--text-caption` / `--text-label` / `--text-body`            | 13 / 14 / 16px                         | 16px body is the iOS no-zoom floor.                                                                                                                          |
| `--text-h3` / `--text-h2` / `--text-h1`                      | 19 / 24 / 32px                         | Tracking -0.02em at h2 and above.                                                                                                                            |
| `--text-headline`                                            | `clamp(2.75rem, 11vw, 4.5rem)`         | Landing headline, tracking -0.055em (matches the portfolio).                                                                                                 |
| `--text-hero`                                                | `clamp(2.75rem, 17cqi, 7.5rem)`        | The bleed figure, sized to **its panel** (container query units), not the viewport, so a longer figure like "$1,274.45" still fits a 320px screen. 44–120px. |
| `--weight-regular` / `--weight-medium` / `--weight-semibold` | 400 / 500 / 600                        | Hero at 500, headings at 600.                                                                                                                                |

Large standalone numbers use **proportional** figures. Columns of figures (card amounts, axis ticks, the tooltip) use `font-variant-numeric: tabular-nums` so the digits line up.

### Spacing, radius, motion

| Group                         | Tokens                                                                                                                                                             |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Spacing (4px base, unchanged) | `--space-1`…`--space-9` = 4, 8, 12, 16, 24, 32, 48, 64, 96                                                                                                         |
| Radius                        | `--radius-sm` 10px (inputs) · `--radius-md` 14px (cards) · `--radius-lg` 18px (panels; the portfolio's `--radius-frame`) · `--radius-full` 999px (buttons, tracks) |
| Hairline                      | `--border-width` 1px                                                                                                                                               |
| Motion                        | `--dur-count` 1200ms · `--ease-count` `cubic-bezier(0.2, 0.65, 0.25, 1)` (the portfolio's `--ease-out`). These are the **only** motion tokens; see decision 9.     |
| Tap target                    | `--target-min` 48px                                                                                                                                                |

### The bleed meter

- **Label:** sentence case, 14px, muted, with an 8px dot in the debt color, so the figure isn't red alone.
- **Figure:** `--text-hero`, weight 500, tracking -0.06em, in the primary text color. On a dark ground, white numerals read as the instrument; color marks meaning around the figure rather than filling it.
- **Context:** one line below it: "$3,293.40 a year in interest, none of it paying down what you owe."
- **Count-up:** unchanged behavior, and the only animation. Reduced motion and hidden tabs still show the final value immediately.

### Charts (the data-viz showcase)

Both charts follow a checked data-viz procedure: choose the chart form, assign colors by role, **run a palette validator** (lightness band, chroma, colorblind separation under protanopia and deuteranopia simulation, contrast against the surface), apply fixed mark specs, design the hover layer, then do an accessibility pass.

**Payoff simulator (line chart)**

- **Title states the finding**, computed from the simulation: "$100 more a month clears your cards 26 months sooner". When the debt never clears, the title says so instead.
- **Subtitle names the measure:** "Total owed across all cards, paying in avalanche order".
- **Axis titles:** "Years from now" (ticks every 12 months) and "Total owed" (ticks `$0 / $4K / … / $16K`, compact on this axis only).
- **Marks:** 2px lines, round joins, an 8px end dot with a 2px ring in the surface color where each line reaches $0, solid 1px gridlines in the hairline color, no vertical gridlines.
- **Identity is never color alone:** a legend with line keys, plus direct end labels at each payoff month. Labels are placed so they don't collide with the lines. If they would, they fall back to the legend and tooltip rather than stacking.
- **Tooltip:** a crosshair that snaps to the month, and one readout listing both series. Each value comes first in the primary text color, with the series name second and keyed by a short line. It's reachable by keyboard: the chart gets a focusable, labelled wrapper, and arrow keys step through the months.
- **Text alternative:** the SVG gets `role="img"` and a sentence label ("With $100 extra, the total owed reaches $0 in July 2030; on minimums only, in September 2032"), plus a **"Show as table" disclosure** with one row per year.

**Utilization meter**

- The fill carries severity: the accent color at or below 30%, the debt color above it. The track is a lighter step of the same hue.
- The 30% mark becomes a labelled tick, and the meter gets `role="meter"` with `aria-valuenow`, `aria-valuemin` and `aria-valuemax`, plus a value text ("54% of your total credit line, above the 30% lenders look for").

### Accessibility floor (verified per screen in the build)

- Text 4.5:1 or better on every surface it sits on (measured below), and non-text 3:1.
- 48px tap targets, no horizontal scroll at 320px, and visible `:focus-visible` rings.
- `prefers-reduced-motion` honored.

---

## 4. Direction A — Stage (dark) · _recommended_

The portfolio already shows nest as a dark product frame inside its light page, and its film section is a black "stage". Direction A takes that stage palette for the whole app, so nest looks the same in the portfolio thumbnail and in person, and a white Tesla-scale numeral is at its strongest on black. It also keeps nest's original reasoning that a money app is often checked late at night.

| Token                                              | Value                             | Measured contrast (worst surface)                                |
| -------------------------------------------------- | --------------------------------- | ---------------------------------------------------------------- |
| `--bg`                                             | `#000000`                         | —                                                                |
| `--surface-1` / `--surface-2` / `--surface-raised` | `#0d0d0f` / `#161618` / `#1f1f22` | —                                                                |
| `--line`                                           | `rgba(255,255,255,0.09)`          | (the portfolio's `--stage-line`)                                 |
| `--text`                                           | `#f5f5f7`                         | 15.1:1                                                           |
| `--text-secondary`                                 | `#c4c4c9`                         | 9.5:1                                                            |
| `--text-muted`                                     | `#a1a1a6`                         | 6.4:1                                                            |
| `--accent` (button fill, plan)                     | `#4cc38a` with `#000` text        | 9.5:1 button text · 7.4:1 as text                                |
| `--debt`                                           | `#ff7a59`                         | 6.4:1                                                            |
| `--focus`                                          | `#8ab4ff`                         | 9.3:1 (3:1 needed)                                               |
| `--chart-plan` / `--chart-baseline`                | `#2e9e6a` / `#e8603c`             | Validator, dark on `#0d0d0f`: all checks PASS, colorblind ΔE 9.0 |
| Accent gradient                                    | `#4cc38a → #8fe0b5 → #2fa86f`     | Landing headline phrase only                                     |

Elevation comes from surface steps and hairlines; there are no shadows on black.

## 5. Direction B — Paper (light)

The portfolio's main palette: an off-white page, white framed cards with the portfolio's soft frame shadow, and its deep green. It's closest to Stripe's polish, and next to the portfolio it would read as the same site. The trade-off is that it gives up the dark "instrument" feel of the meter, and the debt color has to be darkened to a brick red to pass contrast on white.

| Token                               | Value                                                          | Measured contrast (worst surface)                               |
| ----------------------------------- | -------------------------------------------------------------- | --------------------------------------------------------------- |
| `--bg`                              | `#f6f7f9`                                                      | —                                                               |
| `--surface-1` / `--surface-2`       | `#ffffff` / `#eef0f3`                                          | —                                                               |
| `--line`                            | `rgba(11,12,14,0.08)`                                          | —                                                               |
| `--shadow-frame`                    | `0 40px 80px -42px rgba(0,0,0,.44), 0 0 0 1px rgba(0,0,0,.05)` | (the portfolio's)                                               |
| `--text`                            | `#0b0c0e`                                                      | 17.1:1                                                          |
| `--text-secondary`                  | `#33383f`                                                      | 10.3:1                                                          |
| `--text-muted`                      | `#626873`                                                      | 4.9:1                                                           |
| `--accent` (button fill)            | `#006847` with `#fff` text                                     | 6.8:1                                                           |
| `--debt`                            | `#b3361b`                                                      | 5.3:1                                                           |
| `--progress`                        | `#00704a`                                                      | 5.4:1                                                           |
| `--focus`                           | `#2f6fdb`                                                      | 4.8:1 (3:1 needed)                                              |
| `--chart-plan` / `--chart-baseline` | `#007a52` / `#7c6cf0`                                          | Validator, light on `#fff`: all checks PASS, colorblind ΔE 23.4 |
| Accent gradient                     | `#006847 → #2f8f62 → #0b5b3e`                                  | Landing headline phrase only (the portfolio's)                  |

Note that in light mode **no orange passed** next to a green: every green/orange pair fell below the colorblind target. That's why the baseline series is violet here. The cost is that "minimums only" loses its warm "this costs you" association, and the legend and labels have to carry that meaning.

---

## 6. Decision table

| #   | Decision                | Chosen                                                                                 | Rejected                                              | Why                                                                                                                                                                                                                                                                                                  |
| --- | ----------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Direction**           | **A · Stage** (recommended; **your pick**)                                             | B · Paper                                             | A matches how the portfolio already presents nest (a dark frame), gives the Tesla meter its strongest ground, and keeps the warm/green chart semantics. B is the closer literal match to the portfolio page and more Stripe-like; it's a strong option if you'd rather the two sites feel identical. |
| 2   | Typeface                | Inter Tight + Newsreader italic accent                                                 | Keep Nunito + DM Mono; system font stack              | Same faces as the portfolio, which is the most direct "one brand" signal. Inter Tight has tabular figures for columns, so DM Mono isn't needed.                                                                                                                                                      |
| 3   | Hero numerals           | Inter Tight 500, proportional, sized to the panel (44–120px)                           | DM Mono, tabular; viewport-based sizing               | Tabular digits look loose at display size, and a proportional sans numeral is the speedometer look. Container units keep a four-digit bleed from overflowing at 320px, which viewport units can't guarantee.                                                                                         |
| 4   | Labels                  | Sentence case, 14px, muted                                                             | Letter-spaced uppercase                               | Type does the work (Apple). The caps wrapped at 390px.                                                                                                                                                                                                                                               |
| 5   | Chart colors            | Validated per direction (A: green + orange, ΔE 9.0; B: green + violet, ΔE 23.4)        | The current `#5fc08a` / `#f26749`; any eyeballed pair | The current pair passes colorblind separation only just and fails the dark lightness band. Every pair in the table was run through the validator, not chosen by eye.                                                                                                                                 |
| 6   | Series identity         | Legend + direct end labels + table view                                                | Color-only legend                                     | Never color alone. The table is also the screen-reader path.                                                                                                                                                                                                                                         |
| 7   | Gridlines               | Solid 1px hairline, horizontal only                                                    | Dashed                                                | Dashes are ink that isn't data. The solid hairline is the recessive spec.                                                                                                                                                                                                                            |
| 8   | Gradients               | Only on the landing accent phrase                                                      | Gradient panels or backgrounds                        | "Subtle" in the Stripe sense means a single accent, not ambient color.                                                                                                                                                                                                                               |
| 9   | Hover/focus transitions | **Remove**: state changes are instant                                                  | Keep the 120ms color transitions                      | Your brief says the count-up is the ONLY animation. Instant state changes honor that literally. Keeping 120ms fades is a defensible reading too ("transitions aren't animations"). **Your call.**                                                                                                    |
| 10  | Font loading            | **Self-host** Inter Tight + Newsreader as subset `.woff2` in `public/fonts`, preloaded | Google Fonts CDN (as today)                           | The CDN stylesheet costs about 800ms of render-blocking time on mobile. Self-hosting adds files, not an npm dependency (both fonts are OFL). **Your call**, since it adds roughly 100 KB of font files to the repo.                                                                                  |
| 11  | Wordmark                | Live text ("nest" in Inter Tight 600, tight tracking)                                  | The 123 KB PNG                                        | Sharper at every size, about 120 KB lighter, and it matches how the portfolio sets "nestor gonzalez" in type. The PNG logos stay for the favicon and social image.                                                                                                                                   |
| 12  | Theme count             | One theme (the chosen direction)                                                       | Light and dark with a toggle                          | Two themes double the contrast and palette validation and the screenshot matrix. Better added later on top of the token layers.                                                                                                                                                                      |
| 13  | Breakpoints             | Keep the single 25rem breakpoint; display sizes are fluid via `clamp()`                | More breakpoints                                      | Fluid type removes most of the need, and one breakpoint stays easy to reason about.                                                                                                                                                                                                                  |
| 14  | `robots.txt`            | Add `public/robots.txt`                                                                | Leave it out                                          | Fixes SEO 92 → 100. One line, unrelated to the visuals, but it's part of the before/after.                                                                                                                                                                                                           |

---

## 7. A note on the resume metric

The bullet as drafted says "raised Lighthouse accessibility from __ to __". **The baseline is already 100 on every page**, so there's no increase to report there. The options are:

1. **Report the categories that do move**, for example "raised Lighthouse SEO from 92 to 100 and mobile performance from 90 to __, with accessibility held at 100". The after-numbers will be measured by the same script.
2. **Report the accessibility work in concrete terms instead of a score**, for example "added text alternatives, table views, and colorblind-validated palettes to both charts (every series pair checked against a CVD simulator), maintaining Lighthouse accessibility at 100".
3. **Use an accessibility measure that sees the charts.** Lighthouse can't. A manual WCAG 2.2 AA checklist for the dashboard, scored before and after, would give a real "from X to Y". It's more work, but it's an honest number.

I'd suggest 1 and 2 together.

---

## 8. Open questions (for the pick)

1. Direction **A** or **B**?
2. Decision 9: remove hover/focus transitions, or keep the 120ms fades?
3. Decision 10: self-host the fonts (adds about 100 KB of `.woff2` to the repo), or keep the Google Fonts CDN?
4. Resume metric: options 1 and 2 above, or option 3?
