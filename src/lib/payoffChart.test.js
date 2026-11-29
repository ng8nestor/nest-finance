import { describe, expect, test } from "vitest";

import { monthName, yearTicks } from "./payoffChart.js";

describe("yearTicks", () => {
  test("one tick per year inside the span", () => {
    expect(yearTicks(45)).toEqual([0, 12, 24, 36]);
  });

  test("a span of a year or less has only today", () => {
    expect(yearTicks(12)).toEqual([0]);
  });
});

describe("monthName", () => {
  const today = new Date(2026, 10, 29);

  test("month 0 is today", () => {
    expect(monthName(0, today)).toBe("Today · November 2026");
  });

  test("later months carry their index and calendar month", () => {
    expect(monthName(14, today)).toBe("Month 14 · January 2028");
  });
});
