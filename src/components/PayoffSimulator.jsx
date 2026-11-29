import {
  lazy,
  Suspense,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { simulatePayoff } from "../lib/finance.js";
import { formatCurrency, formatMonth } from "../lib/format.js";
import { payoffHeadline, payoffSubtitle } from "../lib/payoffCopy.js";
import {
  MINIMUMS_ONLY,
  MONTHS_PER_YEAR,
  WITH_EXTRA,
  monthName,
  yearTicks,
} from "../lib/payoffChart.js";
import "./PayoffSimulator.css";

// Recharts is most of the dashboard's JavaScript, so the plot is its own
// chunk, requested only when the chart nears the viewport. Requesting it on
// mount still competed with the first paint on a slow connection.
const PayoffChart = lazy(() => import("./PayoffChart.jsx"));

// The payoff simulator: the one part of the dashboard that asks a question
// rather than stating a fact, so it comes last. See docs/NOTES.md#n125.

// $0–$1,000 a month, in $25 steps.
const MIN_EXTRA = 0;
const MAX_EXTRA = 1000;
const EXTRA_STEP = 25;

// Starts at $100, not $0: at $0 the panel has nothing to show.
const DEFAULT_EXTRA = 100;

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

// Yearly rows for the table view, plus each line's final month.
function tableRows(rows, ends) {
  const months = new Set(yearTicks(rows.length));
  for (const end of ends) if (end !== null) months.add(end);
  return [...months].sort((a, b) => a - b).map((month) => rows[month]);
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
  const chartId = useId();

  // "Now" for month names, fixed for the life of the panel so the labels
  // don't shift if it stays open past midnight on the 1st.
  const [today] = useState(() => new Date());

  // The month the keyboard crosshair is on; null when the chart isn't focused.
  const [focusMonth, setFocusMonth] = useState(null);

  // Whether to load the plot yet: once the chart is within a screen of the
  // viewport. Without IntersectionObserver, load it straight away.
  const chartRef = useRef(null);
  const [chartWanted, setChartWanted] = useState(
    () => typeof IntersectionObserver === "undefined",
  );

  useEffect(() => {
    const node = chartRef.current;
    if (chartWanted || !node) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setChartWanted(true);
          observer.disconnect();
        }
      },
      { rootMargin: "100% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  });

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

  const headline = payoffHeadline(withExtra, minimumsOnly, extra);
  const planEnd = withExtra.clears ? withExtra.months : null;
  const baseEnd = showBaseline ? minimumsOnly.months : null;
  const lastMonth = rows.length - 1;

  // The chart in one sentence, for screen readers.
  const summary =
    `Line chart of the total owed by month. ${withExtraName}: reaches $0 in ` +
    `${formatMonth(withExtra.payoffDate)}.` +
    (showBaseline
      ? ` Minimums only: reaches $0 in ${formatMonth(minimumsOnly.payoffDate)}.`
      : "");

  // Arrow keys step the crosshair a month, Page Up/Down a year.
  function handleChartKey(event) {
    const steps = {
      ArrowRight: 1,
      ArrowLeft: -1,
      PageDown: MONTHS_PER_YEAR,
      PageUp: -MONTHS_PER_YEAR,
    };
    let next = null;
    if (event.key in steps) next = (focusMonth ?? 0) + steps[event.key];
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = lastMonth;
    if (next === null) return;
    event.preventDefault();
    setFocusMonth(Math.max(0, Math.min(lastMonth, next)));
  }

  const focusRow = focusMonth === null ? null : rows[focusMonth];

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
      {rows.length > 1 && headline && (
        <figure
          className="simulator__chart-figure"
          aria-labelledby={`${chartId}-title`}
        >
          {/* The title states the finding, the subtitle names the measure.
              Legend and labels are markup so they are set from the tokens. */}
          <figcaption className="simulator__chart-caption">
            <p className="simulator__chart-title" id={`${chartId}-title`}>
              {headline}
            </p>
            <p className="simulator__chart-subtitle">
              {payoffSubtitle(strategy)}
            </p>
            <ul className="simulator__legend">
              <li className="simulator__legend-item">
                <span
                  className="simulator__key"
                  style={{ background: WITH_EXTRA.color }}
                />
                {withExtraName}
                {planEnd !== null && (
                  <span className="simulator__legend-end">
                    {formatMonth(withExtra.payoffDate)}
                  </span>
                )}
              </li>
              {showBaseline && (
                <li className="simulator__legend-item">
                  <span
                    className="simulator__key"
                    style={{ background: MINIMUMS_ONLY.color }}
                  />
                  Minimums only
                  <span className="simulator__legend-end">
                    {formatMonth(minimumsOnly.payoffDate)}
                  </span>
                </li>
              )}
            </ul>
          </figcaption>

          <p className="simulator__axis-y" aria-hidden="true">
            Total owed
          </p>

          {/* Focusable so the chart can be read from the keyboard: the
              crosshair steps by month and the readout below announces each
              one. The SVG itself is hidden; the summary describes it. */}
          <div
            className="simulator__chart"
            ref={chartRef}
            role="group"
            aria-label="Payoff chart"
            aria-describedby={`${chartId}-summary ${chartId}-keys`}
            tabIndex={0}
            onKeyDown={handleChartKey}
            onFocus={() => setFocusMonth((month) => month ?? 0)}
            onBlur={() => setFocusMonth(null)}
          >
            <p className="visually-hidden" id={`${chartId}-summary`}>
              {summary}
            </p>
            <p className="visually-hidden" id={`${chartId}-keys`}>
              Use the left and right arrow keys to read the balance month by
              month.
            </p>

            <div className="simulator__plot" aria-hidden="true">
              {/* Recharts loads in its own chunk, after the bleed meter has
                  painted. The box keeps its height meanwhile, so nothing shifts. */}
              <Suspense fallback={null}>
                {chartWanted && (
                  <PayoffChart
                    rows={rows}
                    lastMonth={lastMonth}
                    today={today}
                    showBaseline={showBaseline}
                    withExtraName={withExtraName}
                    planEnd={planEnd}
                    baseEnd={baseEnd}
                    focusMonth={focusMonth}
                    focusRow={focusRow}
                  />
                )}
              </Suspense>
            </div>

            {/* The keyboard readout: the same content as the hover tooltip,
                announced as the crosshair moves. */}
            <div className="simulator__readout" aria-live="polite">
              {focusRow && (
                <>
                  <p className="simulator__tooltip-month">
                    {monthName(focusMonth, today)}
                  </p>
                  {[WITH_EXTRA, MINIMUMS_ONLY].map((series) =>
                    focusRow[series.key] === null ||
                    (series === MINIMUMS_ONLY && !showBaseline) ? null : (
                      <p className="simulator__tooltip-row" key={series.key}>
                        <span
                          className="simulator__key"
                          style={{ background: series.color }}
                        />
                        <span className="simulator__tooltip-value">
                          {formatCurrency(focusRow[series.key])}
                        </span>
                        <span className="simulator__tooltip-label">
                          {series === WITH_EXTRA
                            ? withExtraName
                            : "Minimums only"}
                        </span>
                      </p>
                    ),
                  )}
                </>
              )}
            </div>
          </div>

          <p className="simulator__axis-x" aria-hidden="true">
            Years from now
          </p>

          {/* The table view: every value the chart plots, without hovering
              or a pointer. */}
          <details className="simulator__table-toggle">
            <summary>Show as a table</summary>
            <table className="simulator__table">
              <caption className="visually-hidden">
                Total owed by month: {withExtraName}
                {showBaseline ? " and minimums only" : ""}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Month</th>
                  <th scope="col">{withExtraName}</th>
                  {showBaseline && <th scope="col">Minimums only</th>}
                </tr>
              </thead>
              <tbody>
                {tableRows(rows, [planEnd, baseEnd]).map((row) => (
                  <tr key={row.month}>
                    <th scope="row">{monthName(row.month, today)}</th>
                    <td>
                      {row[WITH_EXTRA.key] === null
                        ? "Paid off"
                        : formatCurrency(row[WITH_EXTRA.key])}
                    </td>
                    {showBaseline && (
                      <td>
                        {row[MINIMUMS_ONLY.key] === null
                          ? "Paid off"
                          : formatCurrency(row[MINIMUMS_ONLY.key])}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </figure>
      )}
    </section>
  );
}

export default PayoffSimulator;
