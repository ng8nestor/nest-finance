import { useCallback, useRef, useState } from "react";
import { sampleCards, toDemoCard } from "../lib/demo.js";

// The demo's cards: the same shape as useCards, held in memory and reset on
// reload.
export function useDemoCards() {
  const [cards, setCards] = useState(() => sampleCards());

  // Ids for cards added during the visit. A counter, because the only
  // requirement is uniqueness within this tab.
  const nextId = useRef(1);

  const create = useCallback(async (fields) => {
    const card = toDemoCard(fields, {
      id: `demo-added-${nextId.current++}`,
      createdAt: new Date().toISOString(),
    });
    setCards((current) => [card, ...current]);
    return null;
  }, []);

  const update = useCallback(async (id, fields) => {
    setCards((current) =>
      current.map((row) =>
        row.id === id
          ? toDemoCard(fields, { id, createdAt: row.created_at })
          : row,
      ),
    );
    return null;
  }, []);

  const remove = useCallback(async (id) => {
    setCards((current) => current.filter((row) => row.id !== id));
    return null;
  }, []);

  // Nothing is fetched, so there is no loading or error state to retry from.
  const retry = useCallback(() => {}, []);

  return { cards, loading: false, error: null, retry, create, update, remove };
}
