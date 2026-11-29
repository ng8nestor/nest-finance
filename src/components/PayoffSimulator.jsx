import { useId, useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { simulatePayoff } from "../lib/finance.js";
import {
  formatCompactCurrency,
  formatCurrency,
  formatMonth,
} from "../lib/format.js";
import "./PayoffSimulator.css";

// The payoff simulator: the one part of the dashboard that asks a question
// rather than stating a fact, so it comes last. See docs/NOTES.md#n125.

// $0–$1,000 a month, in $25 steps.
const MIN_EXTRA = 0;
const MAX_EXTRA = 1000;
const EXTRA_STEP = 25;

// Starts at $100, not $0: at $0 the panel has nothing to show.
const DEFAULT_EXTRA = 100;

// Series defined once so the line, legend and tooltip agree.
const WITH_EXTRA = { key: "withExtra", color: "var(--progress)" };
const MINIMUMS_ONLY = { key: "minimumsOnly", color: "var(--debt)" };

// A year, for the axis ticks below.
const MONTHS_PER_YEAR = 12;

// One row per month; a series that has cleared reports null so its line stops.
function toChartRows(withExtra, minimumsOnly) {
  const a = withExtra?.balances ?? [];
  const b = minimumsOnly?.balances ?? [];
  const span = Math.max(a.length, b.length);

  const rows = [];

  for (let month = 0; month < span; month += 1) {
    rows.push({
      month,
      [WITH_EXTRA.key]: month < a.length ? a[month] : null,
      [MINIMUMS_ONLY.key]: month < b.length ? b[month] : null,
    });
  }

  return rows;
}

// Year ticks plus the final month, rather than Recharts' uneven defaults.
function yearTicks(span) {
  const ticks = [];
  for (let month = 0; month < span; month += MONTHS_PER_YEAR) ticks.push(month);

  const last = span - 1;
  // Only when it does not crowd the tick before it — two labels a month apart
  // overlap and read as one smudge.
  if (last > 0 && last - ticks[ticks.length - 1] > 1) ticks.push(last);

  return ticks;
}

// Custom tooltip so its type and colours come from the tokens.
function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="simulator__tooltip">
      <p className="simulator__tooltip-month">
        {label === 0 ? "Today" : `Month ${label}`}
      </p>
      {payload.map((entry) => (
        <p className="simulator__tooltip-row" key={entry.dataKey}>
          {/* The swatch takes the series' own stroke, so it cannot disagree
              with the line it stands for. */}
          <span
            className="simulator__tooltip-swatch"
            style={{ background: entry.stroke }}
          />
          <span className="simulator__tooltip-label">{entry.name}</span>
          <span className="simulator__tooltip-value">
            {formatCurrency(entry.value)}
          </span>
        </p>
      ))}
    </div>
  );
}

// Figure first, label under it: the row is scanned for numbers.
function Figure({ label, value, tone }) {
  return (
    <div className="simulator__figure">
      <p
        className={
          tone
            ? `simulator__value simulator__value--${tone}`
            : "simulator__value"
        }
      >
        {value}
      </p>
      <p className="simulator__figure-label">{label}</p>
    </div>
  );
}

function PayoffSimulator({ cards, loading, error, strategy }) {
  // Local and unpersisted: a what-if, not a preference.
  const [extra, setExtra] = useState(DEFAULT_EXTRA);

  // The slider and its output are two elements that have to be tied together,
  // and useId keeps that pairing correct even if this component is ever
  // rendered twice on one page.
  const sliderId = useId();

  const withExtra = useMemo(
    () => simulatePayoff(cards, extra, strategy),
    [cards, extra, strategy],
  );

  // The baseline. Deliberately not dependent on `extra` — this is the "if
  // nothing changes" run, and it is the same run at every slider position.
  const minimumsOnly = useMemo(
    () => simulatePayoff(cards, MIN_EXTRA, strategy),
    [cards, strategy],
  );

  const rows = useMemo(
    () => toChartRows(withExtra, minimumsOnly),
    [withExtra, minimumsOnly],
  );

  // Loading, error and empty are already explained by the list.
  if (loading || error) return null;

  // Null means the cards could not be simulated — an empty list, or a row
  // missing a balance, an APR or a minimum. See simulatePayoff: it refuses
  // rather than quietly projecting a payoff for a subset of someone's debt.
  if (withExtra === null || minimumsOnly === null) return null;

  // Nothing owed. The panel would compute a payoff date of this month and a
  // saving of nothing, which is arithmetically right and reads as a strange
  // way to congratulate someone who has already paid everything off.
  if (rows[0]?.[WITH_EXTRA.key] === 0) return null;

  // Whether the two runs are comparable at all. Both figures on the right of
  // the row are differences, and a difference against a debt that never clears
  // is not a large number — it is not a number.
  const comparable = withExtra.clears && minimumsOnly.clears;

  const interestSaved = comparable
    ? minimumsOnly.totalInterest - withExtra.totalInterest
    : null;
  const monthsSaved = comparable
    ? minimumsOnly.months - withExtra.months
    : null;

  // At $0 extra the two runs are identical, so the baseline isn't drawn twice.
  const showBaseline = extra > MIN_EXTRA && minimumsOnly.clears;

  const withExtraName =
    extra > MIN_EXTRA ? `With ${formatCurrency(extra)} extra` : "Minimums only";

  return (
    <section className="simulator" aria-labelledby="simulator-heading">
      <header className="simulator__header">
        <h2 className="simulator__heading" id="simulator-heading">
          What an extra payment does
        </h2>
        <p className="simulator__intro">
          Anything you pay above the minimums goes at one card at a time, in the
          order you chose above. Here is where that lands.
        </p>
      </header>

      <div className="simulator__control">
        {/* The label and the amount share a line: the slider's value is the
            label's own right-hand side, so the number appears where the eye
            already is rather than somewhere else on the panel. */}
        <div className="simulator__slider-header">
          <label className="simulator__slider-label" htmlFor={sliderId}>
            Extra each month
          </label>
          {/* <output> because it is a value produced by a control. */}
          <output className="simulator__amount" htmlFor={sliderId}>
            {formatCurrency(extra)}
          </output>
        </div>

        {/* A native range input: keyboard, role and announcements for free. */}
        <input
          className="simulator__slider"
          id={sliderId}
          type="range"
          min={MIN_EXTRA}
          max={MAX_EXTRA}
          step={EXTRA_STEP}
          value={extra}
          onChange={(event) => setExtra(event.target.valueAsNumber)}
          // The formatted amount, so it is announced as money rather than as a
          // bare number somewhere in a range of a thousand.
          aria-valuetext={formatCurrency(extra)}
        />

        <div className="simulator__scale" aria-hidden="true">
          <span>{formatCurrency(MIN_EXTRA)}</span>
          <span>{formatCurrency(MAX_EXTRA)}</span>
        </div>
      </div>

      {/* The first two figures describe the plan; the progress-toned two are
          what the extra buys. */}
      <div className="simulator__figures">
        {withExtra.clears ? (
          <>
            <Figure
              label="Debt-free"
              value={formatMonth(withExtra.payoffDate)}
            />
            <Figure
              label="Interest paid"
              value={formatCurrency(withExtra.totalInterest)}
            />
          </>
        ) : (
          // The extra payment is not enough either. A date and a total would
          // both read "never", stated twice, so the pair collapses into one
          // cell and the sentence below carries the explanation.
          <Figure label="Debt-free" value="Never" tone="debt" />
        )}

        {comparable && (
          <>
            <Figure
              label="Interest saved"
              value={formatCurrency(interestSaved)}
              tone="progress"
            />
            <Figure
              label={monthsSaved === 1 ? "Month sooner" : "Months sooner"}
              value={String(monthsSaved)}
              tone="progress"
            />
          </>
        )}
      </div>

      {/* The three things that can be true, said in words. Each is the reason
          the figures above look the way they do, and none of them is inferable
          from a chart with a line missing. */}
      {!minimumsOnly.clears && withExtra.clears && (
        <p className="simulator__verdict">
          On the minimums alone, this debt never clears &mdash; the interest
          each month is larger than the payments, so the balance grows however
          long you keep at it. That is why there is no saving to show against
          it: there is nothing to compare to.{" "}
          <strong className="simulator__verdict-strong">
            The extra {formatCurrency(extra)} a month is what makes paying this
            off possible at all.
          </strong>
        </p>
      )}

      {/* Three wordings, because what to do next depends on where the slider
          is: at zero there is no "extra" to speak of, part-way there is more
          slider left to try, and only at the top is the slider exhausted. */}
      {!withExtra.clears && extra === MIN_EXTRA && (
        <p className="simulator__verdict">
          On the minimums alone, the payments do not cover what the interest
          adds each month, so the balance keeps climbing. Drag the slider to see
          how much extra it takes to turn this one around.
        </p>
      )}

      {!withExtra.clears && extra > MIN_EXTRA && extra < MAX_EXTRA && (
        <p className="simulator__verdict">
          Even with {formatCurrency(extra)} on top, the payments do not cover
          what the interest adds each month, so the balance keeps climbing. Try
          a larger amount.
        </p>
      )}

      {!withExtra.clears && extra >= MAX_EXTRA && (
        <p className="simulator__verdict">
          Even with {formatCurrency(extra)} on top, the payments do not cover
          what the interest adds each month, so the balance keeps climbing. It
          takes more than this slider offers &mdash; or a lower rate &mdash; to
          turn this one around.
        </p>
      )}

      {comparable && extra === MIN_EXTRA && (
        <p className="simulator__verdict">
          That is the path you are on now: the minimums and nothing else. Drag
          the slider to see what any amount above them changes.
        </p>
      )}

      {/* Drawn only when there is something to draw. A run that never clears
          has no series at all — see simulatePayoff on why it does not invent a
          horizon to chart — and an empty chart frame is worse than none. */}
      {rows.length > 1 && (
        <figure className="simulator__chart-figure">
          {/* The legend is markup, not <Legend>. Recharts' own sits inside the
              SVG with its own type scale and spacing, and it would be the one
              piece of text on this page not set from the tokens. */}
          <figcaption className="simulator__legend">
            <span className="simulator__legend-item">
              <span
                className="simulator__legend-swatch"
                style={{ background: WITH_EXTRA.color }}
              />
              {withExtraName}
            </span>
            {showBaseline && (
              <span className="simulator__legend-item">
                <span
                  className="simulator__legend-swatch"
                  style={{ background: MINIMUMS_ONLY.color }}
                />
                Minimums only
              </span>
            )}
          </figcaption>

          <div className="simulator__chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={rows}
                margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
                // Off: Recharts' layer makes the SVG a role=application tab
                // stop with no name. Every plotted figure is already in text
                // above. See docs/NOTES.md#n140.
                accessibilityLayer={false}
              >
                {/* Horizontal rules only: the question is "how much is
                    left". */}
                <CartesianGrid
                  stroke="var(--border)"
                  strokeDasharray="2 4"
                  vertical={false}
                />
                <XAxis
                  dataKey="month"
                  ticks={yearTicks(rows.length)}
                  tickFormatter={(month) =>
                    month === 0 ? "now" : `${month}mo`
                  }
                  stroke="var(--border)"
                  tickLine={false}
                  // Typography is set in the stylesheet, on the <text> these
                  // produce — see the note there. Passing it here would mean
                  // font sizes as raw numbers inside a component.
                  tick={{ className: "simulator__tick" }}
                />
                <YAxis
                  tickFormatter={formatCompactCurrency}
                  stroke="var(--border)"
                  tickLine={false}
                  tick={{ className: "simulator__tick" }}
                />
                <Tooltip
                  content={<ChartTooltip />}
                  cursor={{ stroke: "var(--text-muted)", strokeWidth: 1 }}
                />

                {/* The baseline is drawn first so the line that matters sits
                    on top of it where the two meet. */}
                {showBaseline && (
                  <Line
                    type="monotone"
                    dataKey={MINIMUMS_ONLY.key}
                    name="Minimums only"
                    stroke={MINIMUMS_ONLY.color}
                    strokeWidth={2}
                    // No dot per month. At forty-odd points they merge into a
                    // beaded line and stop meaning anything; the tooltip is how
                    // a single month gets read.
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 0 }}
                    isAnimationActive={false}
                  />
                )}

                <Line
                  type="monotone"
                  dataKey={WITH_EXTRA.key}
                  name={withExtraName}
                  stroke={WITH_EXTRA.color}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 0 }}
                  // No tween: the chart redraws on every slider step.
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </figure>
      )}
    </section>
  );
}

export default PayoffSimulator;
