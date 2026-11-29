// Money math: numbers in, numbers or null out, no React or formatting. null
// means "can't compute" and is never mistaken for zero. See docs/NOTES.md#n209.

// Percent to fraction, named so the 100 reads as a unit change. The only
// division by 100 in the codebase.
const PERCENT_PER_WHOLE = 100;

const MONTHS_PER_YEAR = 12;

const CENTS_PER_DOLLAR = 100;

export const UTILIZATION_THRESHOLD = 0.3;

// Rejects "" (Number("") is 0) and non-finite values.
function toFinite(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === "string" && value.trim() === "") return null;

  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

// Round at each step so float residue doesn't accumulate.
function toCents(amount) {
  return Math.round(amount * CENTS_PER_DOLLAR) / CENTS_PER_DOLLAR;
}

// Simple monthly interest (APR / 12): what this month costs, without inventing
// a statement cycle. See docs/NOTES.md#n214.
export function monthlyInterest(card) {
  const balance = toFinite(card?.balance);
  const apr = toFinite(card?.apr_pct);

  if (balance === null || apr === null) return null;

  return toCents(balance * (apr / PERCENT_PER_WHOLE / MONTHS_PER_YEAR));
}

// One unusable card makes the total null rather than quietly understating it.
// See docs/NOTES.md#n215.
export function totalMonthlyBleed(cards) {
  if (!Array.isArray(cards)) return null;

  let total = 0;

  for (const card of cards) {
    const interest = monthlyInterest(card);
    if (interest === null) return null;
    total += interest;
  }

  return toCents(total);
}

// Derived from the monthly total so the two figures can't disagree by a cent.
export function annualBleed(cards) {
  const monthly = totalMonthlyBleed(cards);
  if (monthly === null) return null;

  return toCents(monthly * MONTHS_PER_YEAR);
}

// Guard is limit > 0, not !== 0 (a negative limit would read as healthy).
// Ratios above 1 are real and kept.
export function cardUtilization(card) {
  const balance = toFinite(card?.balance);
  const limit = toFinite(card?.credit_limit);

  if (balance === null || limit === null || limit <= 0) return null;

  return balance / limit;
}

// Total balances over total limits, not the mean of per-card ratios. See
// docs/NOTES.md#n218.
export function overallUtilization(cards) {
  if (!Array.isArray(cards)) return null;

  let balances = 0;
  let limits = 0;

  for (const card of cards) {
    const balance = toFinite(card?.balance);
    const limit = toFinite(card?.credit_limit);

    // Same reasoning as the total above: one unusable row makes the answer
    // unknown rather than quietly shifting it.
    if (balance === null || limit === null) return null;

    balances += balance;
    limits += limit;
  }

  if (limits <= 0) return null;

  return balances / limits;
}

// The minimum doesn't cover the interest. False (not null) when unknown: an
// unknown isn't a warning.
export function balanceGrowsFlag(card) {
  const interest = monthlyInterest(card);
  const minimum = toFinite(card?.min_due);

  if (interest === null || minimum === null) return false;

  return interest > minimum;
}

// Strictly greater: exactly 30% counts as under.
export function isUtilizationHigh(ratio) {
  if (ratio === null || !Number.isFinite(ratio)) return false;

  return ratio > UTILIZATION_THRESHOLD;
}

// Payoff order. Avalanche: highest APR first (least interest). Snowball:
// smallest balance first. Both copy before sorting; ties break on a second
// financial key, then id, so ranks are stable between loads. See
// docs/NOTES.md#n221.

// Strategy ids live beside the sorts they name; lib/payoff.js re-exports them.
export const AVALANCHE = "avalanche";
export const SNOWBALL = "snowball";

const ASCENDING = 1;
const DESCENDING = -1;

// Nulls sort last in both directions.
function compareValues(left, right, direction) {
  if (left === null && right === null) return 0;
  if (left === null) return 1;
  if (right === null) return -1;

  return (left - right) * direction;
}

// The last resort, and the reason the order is stable across loads. Ids are
// uuids: arbitrary as an ordering, but unique, which is the only property
// being asked of them here.
function compareIds(left, right) {
  const a = String(left?.id ?? "");
  const b = String(right?.id ?? "");

  if (a === b) return 0;
  return a < b ? -1 : 1;
}

// Highest APR first — the cheapest way out, in total interest paid.
export function avalancheOrder(cards) {
  if (!Array.isArray(cards)) return [];

  return [...cards].sort(
    (a, b) =>
      compareValues(toFinite(a?.apr_pct), toFinite(b?.apr_pct), DESCENDING) ||
      compareValues(toFinite(a?.balance), toFinite(b?.balance), DESCENDING) ||
      compareIds(a, b),
  );
}

// Smallest balance first — the fastest way to have one fewer card.
export function snowballOrder(cards) {
  if (!Array.isArray(cards)) return [];

  return [...cards].sort(
    (a, b) =>
      compareValues(toFinite(a?.balance), toFinite(b?.balance), ASCENDING) ||
      compareValues(toFinite(a?.apr_pct), toFinite(b?.apr_pct), DESCENDING) ||
      compareIds(a, b),
  );
}

// Where this APR sits among the user's own cards (0 best, 1 worst); 1 when all
// are equal. Skips unusable neighbours, since it's only a shade. See
// docs/NOTES.md#n224.
export function aprHeat(card, cards) {
  const apr = toFinite(card?.apr_pct);

  if (apr === null || !Array.isArray(cards)) return null;

  let lowest = null;
  let highest = null;

  for (const other of cards) {
    const rate = toFinite(other?.apr_pct);
    if (rate === null) continue;

    if (lowest === null || rate < lowest) lowest = rate;
    if (highest === null || rate > highest) highest = rate;
  }

  if (lowest === null || highest === lowest) return 1;

  return (apr - lowest) / (highest - lowest);
}

// Payoff simulation: a monthly loop rather than a closed form, because the
// target switches as cards clear and freed minimums roll forward. Amounts are
// rounded to the cent at every step. See docs/NOTES.md#n225.

// Backstop only; the guard in simulatePayoff catches the non-terminating case
// first.
const MAX_SIMULATED_MONTHS = 600;

// Working copies with the monthly rate precomputed; null if any row is
// unusable.
function toSimulationCards(cards) {
  if (!Array.isArray(cards) || cards.length === 0) return null;

  const debts = [];

  for (const card of cards) {
    const balance = toFinite(card?.balance);
    const apr = toFinite(card?.apr_pct);
    const minimum = toFinite(card?.min_due);

    if (balance === null || apr === null || minimum === null) return null;

    // Negative money is not a state this simulates. The schema forbids all
    // three, so this is the form-and-tests branch — and a negative balance
    // would otherwise "clear" instantly and drag the payoff date backwards.
    if (balance < 0 || apr < 0 || minimum < 0) return null;

    debts.push({
      id: card?.id,
      apr_pct: apr,
      balance: toCents(balance),
      minimum: toCents(minimum),
      // The one division by 100, reached the same way monthlyInterest reaches
      // it. Held as a fraction per month because the loop multiplies by it
      // once per card per month and the conversion is not a per-iteration fact.
      rate: apr / PERCENT_PER_WHOLE / MONTHS_PER_YEAR,
    });
  }

  return debts;
}

// Same else-branch as orderCards, so the simulation follows the order shown on
// screen.
function orderedBy(debts, strategy) {
  return strategy === SNOWBALL ? snowballOrder(debts) : avalancheOrder(debts);
}

// First of the month, in UTC: the simulation counts whole months and
// formatMonth reads UTC.
export function monthsFromNow(today, months) {
  const start = today instanceof Date ? today : new Date(today);
  if (Number.isNaN(start.getTime())) return null;

  return new Date(Date.UTC(start.getFullYear(), start.getMonth() + months, 1));
}

// A definite result (the debt never clears), not a null.
function neverClears() {
  return {
    clears: false,
    months: null,
    totalInterest: null,
    payoffDate: null,
    balances: [],
  };
}

// Sum a field across the working cards, to the cent.
function totalOf(debts, read) {
  let total = 0;
  for (const debt of debts) total += read(debt);
  return toCents(total);
}

// Month-by-month payoff simulation. Returns null when the cards can't be
// simulated. See docs/NOTES.md#n231.
export function simulatePayoff(
  cards,
  extraPayment,
  strategy,
  today = new Date(),
) {
  const debts = toSimulationCards(cards);
  if (debts === null) return null;

  const extra = toFinite(extraPayment);
  if (extra === null || extra < 0) return null;

  const monthlyExtra = toCents(extra);

  // Owed right now. This is index 0 of the chart series — the point every line
  // starts from — and the value the terminating check is made against.
  let owed = totalOf(debts, (debt) => debt.balance);
  const balances = [owed];

  // Already paid: zero months. Returning early keeps it away from the never-
  // clears guard.
  if (owed === 0) {
    return {
      clears: true,
      months: 0,
      totalInterest: 0,
      payoffDate: monthsFromNow(today, 0),
      balances,
    };
  }

  // Clears only if the constant monthly outlay beats the first month's
  // interest. See docs/NOTES.md#n233.
  const committed = toCents(
    totalOf(debts, (debt) => debt.minimum) + monthlyExtra,
  );
  const firstInterest = totalOf(debts, (debt) =>
    toCents(debt.balance * debt.rate),
  );

  if (committed <= firstInterest) return neverClears();

  let months = 0;
  let totalInterest = 0;

  // One pass per month, until nothing is owed. `owed` is recomputed from the
  // cards at the end of each pass, so the condition is reading the same total
  // the chart is drawn from rather than a separate tally that could disagree.
  while (owed > 0 && months < MAX_SIMULATED_MONTHS) {
    months += 1;

    // Interest first, then payments.
    for (const debt of debts) {
      if (debt.balance <= 0) continue;

      const interest = toCents(debt.balance * debt.rate);
      debt.balance = toCents(debt.balance + interest);
      totalInterest = toCents(totalInterest + interest);
    }

    let pool = monthlyExtra;

    for (const debt of debts) {
      // Pay the minimum, capped at what the card still owes.
      const due = Math.min(debt.minimum, Math.max(debt.balance, 0));

      if (due > 0) debt.balance = toCents(debt.balance - due);

      // Freed minimums roll into the pool: this is why payoff accelerates.
      pool = toCents(pool + (debt.minimum - due));
    }

    // Order recomputed each month over cards with a balance (under snowball the
    // smallest changes).
    const remaining = orderedBy(
      debts.filter((debt) => debt.balance > 0),
      strategy,
    );

    // The pool goes to the target; any overflow cascades to the next card in
    // the same month.
    for (const debt of remaining) {
      if (pool <= 0) break;

      const payment = Math.min(pool, debt.balance);
      debt.balance = toCents(debt.balance - payment);
      pool = toCents(pool - payment);
    }

    owed = totalOf(debts, (debt) => debt.balance);
    balances.push(owed);
  }

  // Still owing after the loop means the backstop fired.
  if (owed > 0) return neverClears();

  return {
    clears: true,
    months,
    totalInterest,
    payoffDate: monthsFromNow(today, months),
    balances,
  };
}
