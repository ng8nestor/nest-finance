import { AVALANCHE, RANKABLE_MINIMUM, SNOWBALL } from "../lib/payoff.js";
import "./PayoffStrategy.css";

// Payoff order control. Renders only when there are two or more cards. See
// docs/NOTES.md#n152.

// Avalanche first: it is the default and the cheaper order.
const OPTIONS = [
  { id: AVALANCHE, name: "Avalanche", gloss: "Highest rate first" },
  { id: SNOWBALL, name: "Snowball", gloss: "Smallest balance first" },
];

function PayoffStrategy({ cards, loading, error, strategy, onChange }) {
  if (loading || error || cards.length < RANKABLE_MINIMUM) return null;

  return (
    <section className="payoff">
      <fieldset className="payoff__choice">
        <legend className="payoff__legend">Pay them off by</legend>

        <div className="payoff__options">
          {OPTIONS.map((option) => (
            <label className="payoff__option" key={option.id}>
              {/* Controlled by the page's strategy, so the radio and the
                  list order can't disagree. */}
              <input
                className="payoff__input visually-hidden"
                type="radio"
                name="payoff-strategy"
                value={option.id}
                checked={strategy === option.id}
                onChange={() => onChange(option.id)}
              />
              <span className="payoff__pill">
                <span className="payoff__name">{option.name}</span>
                <span className="payoff__gloss">{option.gloss}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* States the trade-off once, the same whatever is selected. See
          docs/NOTES.md#n156. */}
      <p className="payoff__tradeoff">
        Avalanche costs you less in interest overall, while snowball clears
        whole cards sooner &mdash; so it comes down to whether you need the
        cheaper path or the one that feels like it&rsquo;s working.
      </p>
    </section>
  );
}

export default PayoffStrategy;
