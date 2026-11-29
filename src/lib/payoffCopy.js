import { formatCurrency, formatMonth, formatWholeCurrency } from "./format.js";

// The payoff chart's title states its finding, not its subject: "$100 more a
// month clears your cards 26 months sooner", not "Balance over time". Pure, so
// every branch is tested (payoffCopy.test.js).
//
// `withExtra` and `minimumsOnly` are simulatePayoff results; returns null when
// neither run clears, because then there is no chart to title.
export function payoffHeadline(withExtra, minimumsOnly, extra) {
  if (!withExtra?.clears) return null;

  const amount = formatWholeCurrency(extra);
  const payoff = formatMonth(withExtra.payoffDate);

  if (!minimumsOnly?.clears) {
    return `Only an extra payment clears this debt: ${amount} a month, debt-free by ${payoff}`;
  }

  if (extra <= 0) {
    return `On the minimums alone, you're debt-free by ${payoff}`;
  }

  const monthsSooner = minimumsOnly.months - withExtra.months;
  if (monthsSooner > 0) {
    const unit = monthsSooner === 1 ? "month" : "months";
    return `${amount} more a month clears your cards ${monthsSooner} ${unit} sooner`;
  }

  const saved = minimumsOnly.totalInterest - withExtra.totalInterest;
  return `${amount} more a month saves ${formatCurrency(saved)} in interest`;
}

const STRATEGY_NAMES = { avalanche: "avalanche", snowball: "snowball" };

// The chart's subtitle: what is plotted, and in which order it is paid.
export function payoffSubtitle(strategy) {
  const name = STRATEGY_NAMES[strategy] ?? STRATEGY_NAMES.avalanche;
  return `Total owed across all cards, paying in ${name} order`;
}
