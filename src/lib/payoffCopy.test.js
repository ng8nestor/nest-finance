import { describe, expect, test } from "vitest";

import { formatWholeCurrency } from "./format.js";
import { monthsFromNow, simulatePayoff } from "./finance.js";
import { payoffHeadline, payoffSubtitle } from "./payoffCopy.js";
import { sampleCards } from "./demo.js";

const TODAY = new Date(2026, 10, 29);
const cards = sampleCards(TODAY);
const run = (extra, list = cards) =>
  simulatePayoff(list, extra, "avalanche", TODAY);

describe("payoffHeadline", () => {
  test("states how much sooner the extra payment finishes", () => {
    expect(payoffHeadline(run(100), run(0), 100)).toBe(
      "$100 more a month clears your cards 26 months sooner",
    );
  });

  test("uses the singular for one month", () => {
    const plan = {
      clears: true,
      months: 9,
      totalInterest: 90,
      payoffDate: TODAY,
    };
    const base = {
      clears: true,
      months: 10,
      totalInterest: 99,
      payoffDate: TODAY,
    };
    expect(payoffHeadline(plan, base, 25)).toMatch(/1 month sooner$/);
  });

  test("falls back to the interest saved when no months are saved", () => {
    const plan = {
      clears: true,
      months: 10,
      totalInterest: 90,
      payoffDate: TODAY,
    };
    const base = {
      clears: true,
      months: 10,
      totalInterest: 99.5,
      payoffDate: TODAY,
    };
    expect(payoffHeadline(plan, base, 25)).toBe(
      "$25 more a month saves $9.50 in interest",
    );
  });

  test("at $0 extra it states the minimums-only payoff month", () => {
    expect(payoffHeadline(run(0), run(0), 0)).toBe(
      "On the minimums alone, you're debt-free by September 2032",
    );
  });

  // A single card whose minimum doesn't cover its interest never clears on
  // minimums, but does with enough extra.
  const stuck = [
    { id: "x", balance: 5000, apr_pct: 30, credit_limit: 6000, min_due: 100 },
  ];

  test("says when only the extra payment clears the debt", () => {
    expect(payoffHeadline(run(200, stuck), run(0, stuck), 200)).toMatch(
      /^Only an extra payment clears this debt: \$200 a month, debt-free by /,
    );
  });

  test("returns null when even the extra payment doesn't clear it", () => {
    expect(payoffHeadline(run(25, stuck), run(0, stuck), 25)).toBeNull();
  });
});

describe("payoffSubtitle", () => {
  test("names the strategy", () => {
    expect(payoffSubtitle("snowball")).toMatch(/snowball order$/);
    expect(payoffSubtitle("avalanche")).toMatch(/avalanche order$/);
  });

  test("an unknown strategy reads as avalanche, matching the simulation", () => {
    expect(payoffSubtitle("nonsense")).toMatch(/avalanche order$/);
  });
});

describe("formatWholeCurrency", () => {
  test("drops cents", () => {
    expect(formatWholeCurrency(100)).toBe("$100");
    expect(formatWholeCurrency(1000)).toBe("$1,000");
  });

  test("an unusable value renders as an em dash", () => {
    expect(formatWholeCurrency("x")).toBe("—");
  });
});

describe("monthsFromNow", () => {
  test("returns the first of the month, in UTC", () => {
    const date = monthsFromNow(new Date(2026, 0, 31), 1);
    expect(date.toISOString()).toBe("2026-02-01T00:00:00.000Z");
  });

  test("rolls over the year", () => {
    expect(monthsFromNow(TODAY, 2).toISOString()).toBe(
      "2027-01-01T00:00:00.000Z",
    );
  });
});
