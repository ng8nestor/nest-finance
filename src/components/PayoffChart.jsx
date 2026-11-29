import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompactCurrency, formatCurrency } from "../lib/format.js";
import {
  MINIMUMS_ONLY,
  MONTHS_PER_YEAR,
  WITH_EXTRA,
  monthName,
  yearTicks,
} from "../lib/payoffChart.js";

// The payoff simulator's plot: the only module that imports Recharts, loaded
// lazily by PayoffSimulator so the chart library is its own chunk. The
// keyboard readout, table view, legend and axis titles stay in the
// simulator, so they work before this chunk arrives.

// Custom tooltip so its type and colours come from the tokens. Values lead
// and series names follow, each keyed by a short line like the legend.
function ChartTooltip({ active, payload, label, today }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="simulator__tooltip">
      <p className="simulator__tooltip-month">{monthName(label, today)}</p>
      {payload
        .filter((entry) => entry.value !== null && entry.value !== undefined)
        .map((entry) => (
          <p className="simulator__tooltip-row" key={entry.dataKey}>
            <span
              className="simulator__key"
              style={{ background: entry.stroke }}
            />
            <span className="simulator__tooltip-value">
              {formatCurrency(entry.value)}
            </span>
            <span className="simulator__tooltip-label">{entry.name}</span>
          </p>
        ))}
    </div>
  );
}

function PayoffChart({
  rows,
  lastMonth,
  today,
  showBaseline,
  withExtraName,
  planEnd,
  baseEnd,
  focusMonth,
  focusRow,
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart
        data={rows}
        margin={{ top: 8, right: 16, bottom: 0, left: 0 }}
        // Off: Recharts' layer makes the SVG a role=application tab
        // stop with no name. Keyboard reading is handled above. See
        // docs/NOTES.md#n140.
        accessibilityLayer={false}
      >
        {/* Solid hairlines, horizontal only: the question is "how
            much is left". */}
        <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
        <XAxis
          dataKey="month"
          type="number"
          domain={[0, lastMonth]}
          ticks={yearTicks(rows.length)}
          tickFormatter={(month) => String(month / MONTHS_PER_YEAR)}
          stroke="var(--border-strong)"
          tickLine={false}
          // Type is set in the stylesheet, on the <text> these
          // produce.
          tick={{ className: "simulator__tick" }}
        />
        <YAxis
          tickFormatter={formatCompactCurrency}
          axisLine={false}
          tickLine={false}
          width={48}
          tick={{ className: "simulator__tick" }}
        />
        <Tooltip
          content={<ChartTooltip today={today} />}
          cursor={{ stroke: "var(--text-muted)", strokeWidth: 1 }}
          isAnimationActive={false}
        />

        {/* The baseline first, so the plan sits on top where they
            meet. */}
        {showBaseline && (
          <Line
            type="monotone"
            dataKey={MINIMUMS_ONLY.key}
            name="Minimums only"
            stroke={MINIMUMS_ONLY.color}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            dot={false}
            activeDot={{
              r: 4,
              stroke: "var(--chart-surface)",
              strokeWidth: 2,
            }}
            isAnimationActive={false}
          />
        )}

        <Line
          type="monotone"
          dataKey={WITH_EXTRA.key}
          name={withExtraName}
          stroke={WITH_EXTRA.color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          dot={false}
          activeDot={{
            r: 4,
            stroke: "var(--chart-surface)",
            strokeWidth: 2,
          }}
          // No tween: the chart redraws on every slider step.
          isAnimationActive={false}
        />

        {/* Where each line reaches $0: an 8px dot with a 2px ring
            in the surface colour. Dates are in the legend. */}
        {baseEnd !== null && (
          <ReferenceDot
            x={baseEnd}
            y={0}
            r={4}
            fill={MINIMUMS_ONLY.color}
            stroke="var(--chart-surface)"
            strokeWidth={2}
          />
        )}
        {planEnd !== null && (
          <ReferenceDot
            x={planEnd}
            y={0}
            r={4}
            fill={WITH_EXTRA.color}
            stroke="var(--chart-surface)"
            strokeWidth={2}
          />
        )}

        {/* The keyboard crosshair. */}
        {focusRow && (
          <ReferenceLine
            x={focusMonth}
            stroke="var(--text-muted)"
            strokeWidth={1}
          />
        )}
        {focusRow &&
          [WITH_EXTRA, MINIMUMS_ONLY].map((series) =>
            focusRow[series.key] === null ||
            (series === MINIMUMS_ONLY && !showBaseline) ? null : (
              <ReferenceDot
                key={series.key}
                x={focusMonth}
                y={focusRow[series.key]}
                r={4}
                fill={series.color}
                stroke="var(--chart-surface)"
                strokeWidth={2}
              />
            ),
          )}
      </LineChart>
    </ResponsiveContainer>
  );
}

export default PayoffChart;
