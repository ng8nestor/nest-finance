import { useCallback, useState } from "react";
import { DEFAULT_STRATEGY, isStrategy } from "../lib/payoff.js";

// Strategy preference in localStorage (a view setting, not data); every access
// is wrapped because storage can throw. See docs/NOTES.md#n187.

// Namespaced, because localStorage is one flat store shared with whatever else
// runs on this origin — including the Supabase client's session tokens, which
// are sitting a few keys away under a name of their own choosing.
const STORAGE_KEY = "nest.payoff-strategy";

function readStoredStrategy() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return isStrategy(stored) ? stored : DEFAULT_STRATEGY;
  } catch {
    // Storage unavailable. The default is a working answer, not a failure.
    return DEFAULT_STRATEGY;
  }
}

export function usePayoffStrategy() {
  // Lazy initialiser: read storage once, not on every render.
  const [strategy, setStrategy] = useState(readStoredStrategy);

  // Persist on choice, not in an effect (which would also write on mount).
  const choose = useCallback((next) => {
    if (!isStrategy(next)) return;

    setStrategy(next);

    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // The choice still applies to this session; it just will not survive a
      // reload. Nothing on screen should mention it — a person who has turned
      // off site storage does not need an app telling them so.
    }
  }, []);

  return [strategy, choose];
}
