# CLAUDE.md

Guidance for AI coding agents working in this repo. Read this before changing anything.

## What this is

nest is a debt dashboard: React 19 + Vite 8 (plain JavaScript, no TypeScript), Supabase (Postgres, auth, RLS), Recharts, and vanilla CSS custom properties (design: DESIGN.md, Direction A). It's deployed on Vercel. It's the owner's flagship portfolio project, so readability and polish count as much as correctness.

## Commands

```bash
npm run dev     # Vite dev server on :5173 (needs .env.local, see README)
npm test        # Vitest unit tests
npm run lint    # ESLint (react-hooks rules included)
npm run build   # production build
```

Before saying any change is done, run all three of `lint`, `test`, and `build`, and report the actual results. CI runs the same three on every PR.

## Working rules

1. **Ask before adding any dependency**, runtime or dev. Say what it's for, how big it is, and what the no-dependency alternative is. This includes changes that pull in new _transitive_ packages (for example `npm audit fix`); point those out instead of letting them through quietly.
2. **Explain judgment calls; don't pick silently.** When there's more than one reasonable approach (UX copy, data shape, a trade-off between simplicity and coverage), list the options with their trade-offs and a recommendation, then wait for the owner's choice if it affects what ships.
3. **Conventional Commits, one logical change per commit:** `feat:`, `fix:`, `perf:`, `test:`, `docs:`, `ci:`, `chore(deps):`, `refactor:`, with an optional scope (`fix(auth):`). The body says _why_, plus measured numbers when there are any (bundle size, test count).
4. **Branches:** `feat/…`, `fix/…`, `docs/…`, `review/…`, `design/…`. Never commit to `main` directly; open a PR. Vercel builds a preview for every PR.
5. **Don't touch production data or settings.** Supabase schema changes go through a migration and a PR, never applied straight to the live project.
6. **Never commit secrets.** `.env.local` (Supabase URL and anon key, Vercel OIDC token) is gitignored and stays that way.

## Architecture: where things live

| Path                                     | Role                                                                                                                     |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `src/lib/finance.js`                     | All money math. Pure functions: numbers in, numbers or `null` out. No React, no Supabase, no formatting.                 |
| `src/lib/format.js`                      | All number/date to string conversion via module-scope `Intl` formatters, pinned to `en-US` and UTC.                      |
| `src/lib/cards.js`                       | The only module that queries `credit_cards`. Returns `{ data, error }` where `error` is a user-facing sentence.          |
| `src/lib/authErrors.js`, `cardErrors.js` | Map error **codes** to plain-language sentences. Never render a server message.                                          |
| `src/lib/payoff.js`                      | Strategy ids, default, guard, and ordering.                                                                              |
| `src/hooks/`                             | `useCards` (fetch plus CRUD state), `usePayoffStrategy` (localStorage), `useCountUp` (bleed-meter animation), `useAuth`. |
| `src/context/`                           | Auth provider (`AuthContext.jsx`) and context object (`authContext.js`), split for Fast Refresh.                         |
| `src/styles/tokens.css`                  | The design system. Every color, size, space, radius, and duration is a token here.                                       |
| `docs/schema.sql`                        | Table, constraints, and RLS policies; must match the live database.                                                      |

## Invariants to keep

- **Units:** `balance`, `credit_limit`, and `min_due` are dollars. `apr_pct` is a spoken percent (24.99 means 24.99%). The `/100` happens only inside `lib/finance.js`. Utilization is a fraction (0.42) and is formatted with `style: "percent"`.
- **Unknown is `null`, not 0.** If any card is unusable, totals return `null` instead of silently skipping rows. Don't "fix" this by filtering.
- **Ownership is enforced by RLS.** Never send `user_id` from the client; the column defaults to `auth.uid()`. Don't add client-side `.eq("user_id", …)` filters as a security measure.
- **Tokens only.** Component CSS uses semantic tokens from `src/styles/tokens.css` (`var(--text-muted)`, `var(--chart-plan)`), never primitives or raw hex, pixel or duration values. The one exception is the single breakpoint. Chart colours are a validated pair; re-run the palette check before changing either (see DESIGN.md).
- **One signature animation.** The bleed-meter count-up is the only animation; micro state fades (color/opacity, `--dur-fast`) are allowed on hover/focus. Both are off under `prefers-reduced-motion`, and the count-up also skips hidden tabs. Never transition a transform or position without asking.
- **Accessibility floor:** visible `:focus-visible` rings, labels on every input, `role="alert"` on errors, text at 4.5:1 contrast or better, tap targets around 48px, layouts that work at 320px wide.
- **Loading, error, empty, and populated are four distinct UI states.** Don't infer "empty" from `cards.length === 0` while loading.

## Tests

Unit tests sit next to the code (`src/lib/*.test.js`). New logic in `src/lib/` needs tests. Component tests aren't set up yet (see issue #16; this needs new dev dependencies, so ask first).

## Comments

Settled in #13. In code, keep comments to one or two lines that explain **why**: units, trade-offs, and anything a reader would otherwise "fix" wrongly. Don't narrate what the code does. Longer reasoning goes in [`docs/NOTES.md`](docs/NOTES.md), linked from the code as `See docs/NOTES.md#nNNN.`; add new entries at the end with the next id.
