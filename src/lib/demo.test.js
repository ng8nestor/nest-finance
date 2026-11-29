import process from "node:process";

import { describe, expect, test } from "vitest";

import { sampleCards, toDemoCard } from "./demo.js";
import {
  balanceGrowsFlag,
  isUtilizationHigh,
  overallUtilization,
  simulatePayoff,
  totalMonthlyBleed,
} from "./finance.js";
import { AVALANCHE, SNOWBALL, orderCards } from "./payoff.js";

const TODAY = new Date(2026, 10, 29); // 29 Nov 2026, local time
const cards = sampleCards(TODAY);
const ids = (list) => list.map((card) => card.id);

// The sample set exists to show off the dashboard, so these tests fail if an
// edit to the data would leave part of the dashboard with nothing to show.
describe("sampleCards", () => {
  test("every card is usable, so the totals render", () => {
    expect(totalMonthlyBleed(cards)).not.toBeNull();
    expect(overallUtilization(cards)).not.toBeNull();
  });

  test("overall utilization is above the threshold", () => {
    expect(isUtilizationHigh(overallUtilization(cards))).toBe(true);
  });

  test("exactly one card shows the balance-growing badge", () => {
    expect(cards.filter(balanceGrowsFlag)).toHaveLength(1);
  });

  test("avalanche and snowball give different orders", () => {
    expect(ids(orderCards(cards, AVALANCHE))).not.toEqual(
      ids(orderCards(cards, SNOWBALL)),
    );
  });

  test("the debt clears on minimums alone and faster with extra", () => {
    const minimums = simulatePayoff(cards, 0, AVALANCHE, TODAY);
    const withExtra = simulatePayoff(cards, 100, AVALANCHE, TODAY);
    expect(minimums.clears).toBe(true);
    expect(withExtra.clears).toBe(true);
    expect(withExtra.months).toBeLessThan(minimums.months);
  });

  test("due dates fall after today, as valid YYYY-MM-DD dates", () => {
    const todayKey = "2026-11-29";
    for (const { due_date } of cards) {
      if (due_date === null) continue;
      expect(due_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(due_date > todayKey).toBe(true);
    }
  });

  test("due dates roll over month and year boundaries", () => {
    const dates = sampleCards(new Date(2026, 11, 30)).map((c) => c.due_date);
    expect(dates).toContain("2027-01-03"); // 30 Dec + 4 days
  });

  // US clocks fall back on 1 Nov 2026. Midnight on 31 Oct plus 4 × 24h is
  // 23:00 on 3 Nov, so a millisecond-based step would print the 3rd.
  test("due dates are not shifted by a daylight-saving change", () => {
    const original = process.env.TZ;
    process.env.TZ = "America/New_York";
    try {
      const dates = sampleCards(new Date(2026, 9, 31)).map((c) => c.due_date);
      expect(dates).toContain("2026-11-04");
    } finally {
      if (original === undefined) delete process.env.TZ;
      else process.env.TZ = original;
    }
  });
});

describe("toDemoCard", () => {
  test("normalises fields the way the real write path does", () => {
    const card = toDemoCard(
      {
        name: "  New card ",
        issuer: "   ",
        balance: 100,
        apr_pct: 20,
        credit_limit: 1000,
        min_due: 25,
        due_date: "",
      },
      { id: "demo-1", createdAt: "2026-11-29T00:00:00.000Z" },
    );

    expect(card).toEqual({
      id: "demo-1",
      name: "New card",
      issuer: null,
      balance: 100,
      apr_pct: 20,
      credit_limit: 1000,
      min_due: 25,
      due_date: null,
      created_at: "2026-11-29T00:00:00.000Z",
    });
  });
});
