import { monthsFromNow } from "./finance.js";
import { formatMonth } from "./format.js";

// What the payoff simulator and its lazily loaded plot both need, in one
// place so the line, legend, tooltip and table can't disagree.

// Series defined once. Colours are the validated chart pair from tokens.css.
export const WITH_EXTRA = { key: "withExtra", color: "var(--chart-plan)" };
export const MINIMUMS_ONLY = {
  key: "minimumsOnly",
  color: "var(--chart-baseline)",
};

export const MONTHS_PER_YEAR = 12;

// One tick per year. Each line's end is marked by its own dot and date, so the
// axis doesn't need the final month.
export function yearTicks(span) {
  const ticks = [];
  for (let month = 0; month < span; month += MONTHS_PER_YEAR) ticks.push(month);
  return ticks;
}

// "Month 14 · January 2028", the month a row of the chart stands for.
export function monthName(month, today) {
  const date = formatMonth(monthsFromNow(today, month));
  return month === 0 ? `Today · ${date}` : `Month ${month} · ${date}`;
}
