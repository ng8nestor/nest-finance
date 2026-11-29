import { useEffect, useRef, useState } from "react";
import {
  formatCurrency,
  formatDate,
  formatPercent,
  formatRatio,
} from "../lib/format.js";
import {
  balanceGrowsFlag,
  cardUtilization,
  isUtilizationHigh,
} from "../lib/finance.js";

// One card. Rank and heat come from the parent: both depend on the other cards.
// See docs/NOTES.md#n055.

// A <dl>, so screen readers announce each value with its label.
function Figure({ label, value, tone }) {
  return (
    <div className="card__figure">
      <dt className="card__figure-label">{label}</dt>
      <dd
        className={
          tone
            ? `card__figure-value card__figure-value--${tone}`
            : "card__figure-value"
        }
      >
        {value}
      </dd>
    </div>
  );
}

function CardItem({ card, rank, heat, restoreFocus, onEdit, onDelete }) {
  // No due date means no row at all, not an empty one.
  const dueDate = formatDate(card.due_date);

  // Both from lib/finance.js, both nullable, and neither computed here. The
  // card's share of its credit line, and whether a month's interest on it
  // exceeds the minimum payment.
  const utilization = cardUtilization(card);
  const growing = balanceGrowsFlag(card);

  // Deleting is in two steps, and this is which one we are on.
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState(null);

  const keepRef = useRef(null);
  const deleteRef = useRef(null);
  const editRef = useRef(null);

  // Whether the confirmation was open last render, to tell "just closed" from
  // "never opened".
  const wasConfirming = useRef(false);

  // Both directions of the confirm swap replace the focused button, so focus is
  // moved explicitly each way.
  useEffect(() => {
    if (confirming) {
      keepRef.current?.focus();
    } else if (wasConfirming.current) {
      deleteRef.current?.focus();
    }

    wasConfirming.current = confirming;
  }, [confirming]);

  // This card's Edit button was unmounted with the edit form, so the card
  // restores focus to it.
  useEffect(() => {
    if (restoreFocus) editRef.current?.focus();
  }, [restoreFocus]);

  async function handleDelete() {
    setError(null);
    setDeleting(true);

    const message = await onDelete(card.id);

    if (message) {
      setError(message);
      setDeleting(false);
      setConfirming(false);
      return;
    }

    // Nothing on success: the card is gone from the parent's list, so this
    // component is unmounted before any state set here could be read.
  }

  return (
    <li className="card">
      <div className="card__heading">
        {/* Rank and APR heat share one badge; the digit and the printed APR
            mean colour is never the only signal. */}
        {rank !== null && rank !== undefined && (
          <p
            className="card__rank"
            // A string, because React appends px to unknown numeric style
            // values. Unset when APR is unknown.
            style={heat === null ? undefined : { "--heat": String(heat) }}
          >
            <span className="card__rank-mark" aria-hidden="true">
              {rank}
            </span>
            <span className="card__rank-label visually-hidden">
              Number {rank} to pay off
            </span>
          </p>
        )}

        <div className="card__titles">
          <h3 className="card__name">{card.name}</h3>
          {/* Only rendered when there is one. An empty line under the name would
              reserve space for a fact this card doesn't have. */}
          {card.issuer && <p className="card__issuer">{card.issuer}</p>}
        </div>
      </div>

      {/* The one figure that changes what to do: the minimum doesn't cover
          the interest. Uses danger, not debt. See docs/NOTES.md#n063. */}
      {growing && (
        <p className="card__flag">
          <strong className="card__flag-mark">Balance growing</strong>
          The minimum payment doesn&rsquo;t cover a month&rsquo;s interest on
          this card, so the balance goes up even when you pay on time.
        </p>
      )}

      <dl className="card__figures">
        <Figure
          label="Balance"
          value={formatCurrency(card.balance)}
          tone="debt"
        />
        {/* apr_pct arrives as the percent it is — 24.99 — and is formatted as
            one. No arithmetic between the column and the screen. */}
        <Figure label="APR" value={formatPercent(card.apr_pct)} />
        <Figure
          label="Credit limit"
          value={formatCurrency(card.credit_limit)}
        />
        {/* Skipped when there is no usable credit limit, like the due date. */}
        {utilization !== null && (
          <Figure
            label="Utilization"
            value={formatRatio(utilization)}
            tone={isUtilizationHigh(utilization) ? "debt" : "progress"}
          />
        )}
        <Figure label="Minimum due" value={formatCurrency(card.min_due)} />
        {/* Last, and next to the minimum payment it belongs with. Formatted by
            Intl and pinned to UTC — see lib/format.js for why a date column read
            through new Date() otherwise shows the day before. */}
        {dueDate && <Figure label="Due date" value={dueDate} />}
      </dl>

      {error && (
        <p className="card__error" role="alert">
          {error}
        </p>
      )}

      {confirming ? (
        <div className="card__confirm">
          <p className="card__confirm-question">
            {/* The card is named in the question. A bare "Are you sure?" asks
                about whichever row the pointer happened to be over; naming it
                is what makes the answer an informed one. */}
            Delete {card.name}? This can&rsquo;t be undone.
          </p>
          <div className="card__actions">
            <button
              className="button button--secondary button--danger"
              type="button"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? "Deleting…" : "Delete"}
            </button>
            <button
              className="button button--secondary"
              type="button"
              ref={keepRef}
              onClick={() => setConfirming(false)}
              disabled={deleting}
            >
              Keep it
            </button>
          </div>
        </div>
      ) : (
        <div className="card__actions">
          <button
            className="button button--secondary"
            type="button"
            ref={editRef}
            onClick={() => onEdit(card.id)}
          >
            Edit
          </button>
          <button
            className="button button--secondary"
            type="button"
            ref={deleteRef}
            onClick={() => setConfirming(true)}
          >
            Delete
          </button>
        </div>
      )}
    </li>
  );
}

export default CardItem;
