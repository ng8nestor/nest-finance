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
  const percent = utilization === null ? null : Math.round(utilization * 100);
  const threshold = formatRatio(UTILIZATION_THRESHOLD);
  const status = high
    ? `Above the ${threshold} lenders look for`
    : `Within the ${threshold} lenders look for`;

  return (
    <section className="command-center" aria-labelledby="bleed-heading">
      {/* Plain language: what the money is doing, not the metric's name. */}
      <h2 className="command-center__label" id="bleed-heading">
        <span className="command-center__dot" aria-hidden="true" />
        Leaving your pocket every month
      </h2>

      {/* The speedometer: one figure, sized to the panel. Screen readers get
          the settled total, not 70 intermediate values. */}
      <p className="command-center__bleed">
        <span ref={countingRef} aria-hidden="true" />
        <span className="visually-hidden">{formatCurrency(monthly)}</span>
      </p>

      <p className="command-center__annual">
        <span className="command-center__annual-amount">
          {formatCurrency(annual)}
        </span>{" "}
        over the next year if the balances stay where they are. Interest only:
        none of it reduces what you owe.
      </p>

      <div className="usage">
        <div className="usage__header">
          <h3 className="usage__label" id="usage-heading">
            Credit used
          </h3>
          <p
            className={
              high ? "usage__value usage__value--high" : "usage__value"
            }
          >
            {formatRatio(utilization)}
          </p>
        </div>

        {/* Skipped when there is no ratio: an empty bar would claim 0%. */}
        {utilization !== null && (
          <div
            className={
              high ? "usage__meter usage__meter--high" : "usage__meter"
            }
            role="meter"
            aria-labelledby="usage-heading"
            aria-valuemin={0}
            aria-valuemax={100}
            // aria-valuenow must sit inside the range; the text carries an
            // over-limit figure in full.
            aria-valuenow={Math.min(percent, 100)}
            aria-valuetext={`${formatRatio(utilization)} of your total credit line. ${status}.`}
            // Strings, because React appends px to unknown numeric style
            // values.
            style={{
              "--fill": String(utilization),
              "--threshold": String(UTILIZATION_THRESHOLD),
            }}
          >
            <div className="usage__track">
              <div className="usage__fill" />
            </div>
            <div className="usage__tick" aria-hidden="true">
              <span className="usage__tick-label">{threshold}</span>
            </div>
          </div>
        )}

        {/* State in words as well as colour. */}
        <p className="usage__status">{status}.</p>
      </div>
    </section>
  );
}

export default DebtCommandCenter;
