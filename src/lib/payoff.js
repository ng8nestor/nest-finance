import {
  AVALANCHE,
  SNOWBALL,
  avalancheOrder,
  snowballOrder,
} from "./finance.js";

// Strategy ids, default, guard and ordering in one place; button labels live
// with the component.

// Re-exported: the ids live beside the sorts in finance.js to avoid a circular
// import.
export { AVALANCHE, SNOWBALL };

// Avalanche by default: the cheaper order.
export const DEFAULT_STRATEGY = AVALANCHE;

// One card has no meaningful order.
export const RANKABLE_MINIMUM = 2;

// Guards values read back from localStorage.
export function isStrategy(value) {
  return value === AVALANCHE || value === SNOWBALL;
}

// An unknown strategy falls back to avalanche.
export function orderCards(cards, strategy) {
  return strategy === SNOWBALL ? snowballOrder(cards) : avalancheOrder(cards);
}
