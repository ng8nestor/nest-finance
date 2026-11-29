import { describe, expect, test } from "vitest";

import {
  AVALANCHE,
  DEFAULT_STRATEGY,
  RANKABLE_MINIMUM,
  SNOWBALL,
  isStrategy,
  orderCards,
} from "./payoff.js";

const cards = [
  { id: "a", balance: 500, apr_pct: 18 },
  { id: "b", balance: 3000, apr_pct: 29.99 },
  { id: "c", balance: 1200, apr_pct: 24.5 },
];

const ids = (list) => list.map((card) => card.id);

describe("isStrategy", () => {
  test("accepts the two strategy ids", () => {
    expect(isStrategy(AVALANCHE)).toBe(true);
    expect(isStrategy(SNOWBALL)).toBe(true);
  });

  // The guard exists because the value comes back out of localStorage, which
  // can hold anything: a stale build's value, a hand edit, or nothing at all.
  test.each([null, undefined, "", "AVALANCHE", "debt-snowball", 1, {}])(
    "rejects %j",
    (value) => {
      expect(isStrategy(value)).toBe(false);
    },
  );
});

describe("defaults", () => {
  test("defaults to avalanche, the cheaper order", () => {
    expect(DEFAULT_STRATEGY).toBe(AVALANCHE);
  });

  test("needs at least two cards before an order is meaningful", () => {
    expect(RANKABLE_MINIMUM).toBe(2);
  });
});

describe("orderCards", () => {
  test("avalanche puts the highest APR first", () => {
    expect(ids(orderCards(cards, AVALANCHE))).toEqual(["b", "c", "a"]);
  });

  test("snowball puts the smallest balance first", () => {
    expect(ids(orderCards(cards, SNOWBALL))).toEqual(["a", "c", "b"]);
  });

  test("an unrecognised strategy falls back to avalanche", () => {
    expect(ids(orderCards(cards, "nonsense"))).toEqual(
      ids(orderCards(cards, AVALANCHE)),
    );
  });

  test("does not mutate the array it is given", () => {
    const input = [...cards];
    orderCards(input, SNOWBALL);
    expect(ids(input)).toEqual(["a", "b", "c"]);
  });
});
