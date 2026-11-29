import { useCallback, useEffect, useState } from "react";
import { listCards, createCard, updateCard, deleteCard } from "../lib/cards.js";

// The signed-in user's cards: one fetch shared by the summary and the list,
// with distinct loading, error and empty states. See docs/NOTES.md#n171.

export function useCards() {
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Bumped by retry(), which is all a retry is: ask for the list once more. A
  // counter rather than a boolean so that pressing it twice runs it twice.
  const [attempt, setAttempt] = useState(0);

  // retry() sets loading itself, so the effect is purely the request (no
  // setState-in-effect cascade).
  const retry = useCallback(() => {
    setLoading(true);
    setError(null);
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    // StrictMode runs this effect twice in development. `cancelled` stops the
    // first run's in-flight request from writing state after its cleanup — the
    // same guard, for the same reason, as the one in AuthContext.jsx.
    let cancelled = false;

    listCards().then(({ cards: rows, error: message }) => {
      if (cancelled) return;

      // On failure the previous list is deliberately left alone rather than
      // cleared. A retry that fails should not also take away what was already
      // on screen.
      if (message) setError(message);
      else setCards(rows);

      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  // Writes update local state from the returned row instead of refetching.

  const create = useCallback(async (fields) => {
    const { card, error: message } = await createCard(fields);
    if (message) return message;

    // Prepended, because listCards() sorts newest first — the new card belongs
    // at the top for the same reason it is sorted that way.
    setCards((current) => [card, ...current]);
    return null;
  }, []);

  const update = useCallback(async (id, fields) => {
    const { card, error: message } = await updateCard(id, fields);
    if (message) return message;

    setCards((current) => current.map((row) => (row.id === id ? card : row)));
    return null;
  }, []);

  const remove = useCallback(async (id) => {
    const { error: message } = await deleteCard(id);
    if (message) return message;

    setCards((current) => current.filter((row) => row.id !== id));
    return null;
  }, []);

  return { cards, loading, error, retry, create, update, remove };
}
