// Display formatting: Intl formatters built once at module scope, locale pinned
// to en-US to match the USD amounts. See docs/NOTES.md#n242.

const CURRENCY = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

// APR is stored as a spoken percent (24.99), so style "unit", not "percent"
// (which would multiply by 100). See docs/NOTES.md#n243.
const PERCENT = new Intl.NumberFormat("en-US", {
  style: "unit",
  unit: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 3,
});

// Utilisation is a fraction (0.42), so style "percent". No arithmetic in either
// formatter.
const RATIO = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 0,
});

// Pinned to UTC: a date column parsed by new Date() is UTC midnight, which
// shows the previous day in the Americas. See docs/NOTES.md#n245.
const DATE = new Intl.DateTimeFormat("en-US", {
  // "Sep 15, 2026" — unambiguous about which number is the month, which a
  // numeric format is not, and short enough to sit in a column beside the
  // amounts.
  dateStyle: "medium",
  timeZone: "UTC",
});

// An em dash for a value that isn't a number, rather than "$NaN".
const MISSING = "—";

export function formatCurrency(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return MISSING;
  return CURRENCY.format(amount);
}

export function formatPercent(value) {
  const rate = Number(value);
  if (!Number.isFinite(rate)) return MISSING;
  return PERCENT.format(rate);
}

export function formatRatio(value) {
  const ratio = Number(value);
  if (!Number.isFinite(ratio)) return MISSING;
  return RATIO.format(ratio);
}

// null (render nothing): a missing due date is normal, unlike a missing
// balance.
export function formatDate(value) {
  if (!value) return null;

  const day = new Date(value);
  if (Number.isNaN(day.getTime())) return null;

  return DATE.format(day);
}

// Month precision ("March 2029") to match what the simulation computes. UTC,
// like DATE.
const MONTH = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  timeZone: "UTC",
});

// Compact "$12K", for chart axes only.
const COMPACT_CURRENCY = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 0,
});

export function formatMonth(value) {
  if (!value) return null;

  const month = new Date(value);
  if (Number.isNaN(month.getTime())) return null;

  return MONTH.format(month);
}

export function formatCompactCurrency(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return MISSING;
  return COMPACT_CURRENCY.format(amount);
}

// Whole dollars ("$100") for amounts the reader set themselves, like the
// slider's extra payment in a chart title, where cents are noise.
const WHOLE_CURRENCY = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function formatWholeCurrency(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return MISSING;
  return WHOLE_CURRENCY.format(amount);
}
