import { useEffect, useRef, useState } from "react";
import CardForm from "./CardForm.jsx";
import CardItem from "./CardItem.jsx";
import { aprHeat } from "../lib/finance.js";
import { RANKABLE_MINIMUM } from "../lib/payoff.js";
import "./Cards.css";

// The cards section: list, add/edit form, and the loading/error/empty states.
// See docs/NOTES.md#n065.

function CardList({
  cards,
  loading,
  error,
  onRetry,
  onCreate,
  onUpdate,
  onDelete,
}) {
  // Only one form open at a time: a new card, or the card being edited.
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Every control that opens a form removes itself, so focus is returned
  // explicitly when the form closes. See docs/NOTES.md#n067.
  const [returnFocusTo, setReturnFocusTo] = useState(null);

  // One ref for two buttons (header and empty state) that are never on screen
  // together.
  const addRef = useRef(null);

  // Only "add" is handled here; a card restores focus to its own Edit button.
  useEffect(() => {
    if (returnFocusTo?.kind === "add") addRef.current?.focus();
  }, [returnFocusTo]);

  // Writes belong to the page; closing the form on success belongs here.

  async function handleCreate(fields) {
    const message = await onCreate(fields);
    if (message) return message;

    closeAddForm();
    return null;
  }

  async function handleUpdate(id, fields) {
    const message = await onUpdate(id, fields);
    if (message) return message;

    closeEditForm(id);
    return null;
  }

  // The pressed Delete leaves with the card, so focus goes to the Add button.
  async function handleDelete(id) {
    const message = await onDelete(id);
    if (message) return message;

    setReturnFocusTo({ kind: "add" });
    return null;
  }

  function closeAddForm() {
    setAdding(false);
    setReturnFocusTo({ kind: "add" });
  }

  function closeEditForm(id) {
    setEditingId(null);
    setReturnFocusTo({ kind: "card", id });
  }

  // Opening a form needs no focus request of its own: the form focuses its own
  // first field on mount. See the note in CardForm.jsx.
  function startAdding() {
    setEditingId(null);
    setAdding(true);
  }

  function startEditing(id) {
    setAdding(false);
    setEditingId(id);
  }

  return (
    <section className="cards" aria-labelledby="cards-heading">
      <header className="cards__header">
        <h2 className="cards__heading" id="cards-heading">
          Your cards
        </h2>

        {/* Shown only once there is a list to add to; the empty state has
            its own button. */}
        {!loading && !error && cards.length > 0 && !adding && (
          <button
            className="button button--secondary"
            type="button"
            ref={addRef}
            onClick={startAdding}
          >
            Add a card
          </button>
        )}
      </header>

      {/* Said in words, not spun as an animation. aria-busy tells assistive
          technology the region is still filling in, so the wait is announced
          rather than being a silent stretch of nothing. */}
      {loading && (
        <p className="cards__status" aria-busy="true">
          Loading your cards…
        </p>
      )}

      {error && (
        <div className="cards__error" role="alert">
          <p>{error}</p>
          {/* A dead end is what makes an error page feel broken. The failure
              here is usually momentary — a dropped connection, a slow
              round trip — so the fix is one button, not a page reload. */}
          <button
            className="button button--secondary"
            type="button"
            onClick={onRetry}
          >
            Try again
          </button>
        </div>
      )}

      {adding && <CardForm onSubmit={handleCreate} onCancel={closeAddForm} />}

      {/* The empty state is an invitation, not an error. */}
      {!loading && !error && cards.length === 0 && !adding && (
        <div className="cards__empty">
          <p className="cards__empty-title">Start with one card.</p>
          <p className="cards__empty-body">
            Add the balance, the APR and the minimum payment, and{" "}
            {/* Kept concrete about the next step rather than promising
                features that are not built yet. */}
            everything you owe on it stays in one place.
          </p>
          <button
            className="button button--primary cards__empty-action"
            type="button"
            ref={addRef}
            onClick={startAdding}
          >
            Add your first card
          </button>
        </div>
      )}

      {!loading && cards.length > 0 && (
        <ul className="cards__list">
          {cards.map((card, index) =>
            // The edit form takes the card's place in the list rather than
            // opening above or below it, so the thing being edited stays where
            // the eye left it.
            card.id === editingId ? (
              <li className="cards__editing" key={card.id}>
                <CardForm
                  card={card}
                  onSubmit={(fields) => handleUpdate(card.id, fields)}
                  onCancel={() => closeEditForm(card.id)}
                />
              </li>
            ) : (
              <CardItem
                key={card.id}
                card={card}
                // One-based rank, or null when there are too few cards for an
                // order to mean anything.
                rank={cards.length < RANKABLE_MINIMUM ? null : index + 1}
                // Heat is relative to this list, so it is computed here, not
                // passed down from the page.
                heat={aprHeat(card, cards)}
                // Whether this card should put focus back on its own Edit
                // button as it mounts, because it is the card whose edit form
                // just closed. See the note on returnFocusTo above.
                restoreFocus={
                  returnFocusTo?.kind === "card" && returnFocusTo.id === card.id
                }
                onEdit={startEditing}
                onDelete={handleDelete}
              />
            ),
          )}
        </ul>
      )}
    </section>
  );
}

export default CardList;
