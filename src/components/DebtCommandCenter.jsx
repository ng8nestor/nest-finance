import {
  totalMonthlyBleed,
  annualBleed,
  overallUtilization,
  isUtilizationHigh,
  UTILIZATION_THRESHOLD,
} from "../lib/finance.js";
import { formatCurrency, formatRatio } from "../lib/format.js";
import { useCountUp } from "../hooks/useCountUp.js";
import "./DebtCommandCenter.css";

// Dashboard summary: monthly interest is the screen's focal figure, the annual
// projection its consequence. See docs/NOTES.md#n099.

// The three states this section can be in, before it is a summary, are the
// same three the list below it has — and each one is answered differently
// here.
function DebtCommandCenter({ cards, loading, error }) {
  const monthly = totalMonthlyBleed(cards);
  const annual = annualBleed(cards);
  const utilization = overallUtilization(cards);

  // Called before the early returns: hooks must run on every render.
  const countingRef = useCountUp(monthly, formatCurrency);

  // The list reports a failed load once, next to its retry button.
  if (error) return null;

  // A line of text the panel's shape, so the page doesn't jump when figures
  // arrive.
  if (loading) {
    return (
      <section
        className="command-center command-center--quiet"
        aria-busy="true"
      >
        <p className="command-center__status">
          Adding up what your debt costs…
        </p>
      </section>
    );
  }

  // No cards: an invitation, not "$0.00", which would read as good news.
  if (cards.length === 0) {
    return (
      <section className="command-center command-center--quiet">
        <p className="command-center__invitation">
          Add a card and this is where you&rsquo;ll see what it costs you every
          month.
        </p>
      </section>
    );
  }

  const high = isUtilizationHigh(utilization);

  return (
    <section className="command-center" aria-labelledby="bleed-heading">
      {/* Plain language, and money leaving rather than a metric. "Monthly
          interest" is what this is; "leaving your pocket every month" is what
          it means, and the second one is the sentence someone acts on. */}
      <h2 className="command-center__label" id="bleed-heading">
        Leaving your pocket every month
      </h2>

      <p className="command-center__bleed">
        {/* Screen readers get the settled total, not 70 intermediate values. */}
        <span ref={countingRef} aria-hidden="true" />
        <span className="command-center__settled">
          {formatCurrency(monthly)}
        </span>
      </p>

      {/* Only the amount is mono; prose never is. */}
      <p className="command-center__annual">
        <span className="command-center__annual-amount">
          {formatCurrency(annual)}
        </span>{" "}
        over the next year, if the balances stay where they are
      </p>

      {/* The clarification that makes the number mean something. Someone
          seeing a figure this size next to their cards could reasonably read
          it as what they pay each month; it is what they pay for nothing. */}
      <p className="command-center__note">
        Interest only. None of it reduces what you owe.
      </p>

      <div className="usage">
        <div className="usage__header">
          <h3 className="usage__label">Credit used</h3>
          <p
            className={
              high ? "usage__value usage__value--high" : "usage__value"
            }
          >
            {formatRatio(utilization)}
          </p>
        </div>

        {/* Skipped entirely when there is no ratio to draw, rather than drawn
            empty. An unfilled bar is a claim — that utilisation is zero — and
            null means we could not work it out. */}
        {utilization !== null && (
          <div
            className="usage__meter"
            // Strings, because React appends px to unknown numeric style
            // values.
            style={{
              "--fill": String(utilization),
              "--threshold": String(UTILIZATION_THRESHOLD),
            }}
            // Decorative: the percentage and the threshold are already stated
            // in text.
            aria-hidden="true"
          >
            <div className="usage__track">
              <div
                className={
                  high ? "usage__fill usage__fill--high" : "usage__fill"
                }
              />
            </div>
            <div className="usage__threshold" />
          </div>
        )}

        {/* The threshold written out of the same constant the bar is drawn
            from, so the mark on the bar and the number in the sentence cannot
            drift apart. */}
        <p className="usage__scale">
          Keeping this at or below {formatRatio(UTILIZATION_THRESHOLD)} of your
          total credit line is what lenders look for.
        </p>
      </div>
    </section>
  );
}

export default DebtCommandCenter;
