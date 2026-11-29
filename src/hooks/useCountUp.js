import { useLayoutEffect, useRef } from "react";

// The bleed meter's count-up, the app's one animation. Timing is read from the
// tokens; reduced motion shows the final value with no count. See
// docs/NOTES.md#n174.

// Fallbacks only for an unstyled page (tests); tokens.css is the source of
// truth.
const FALLBACK_DURATION_MS = 1200;
const FALLBACK_EASE = [0.2, 0.8, 0.2, 1];

const CUBIC_BEZIER =
  /^cubic-bezier\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)$/;

const NEWTON_STEPS = 8;
const MIN_SLOPE = 1e-6;

function readToken(name) {
  // The tokens are declared on :root, so that is where they are read from.
  // getComputedStyle resolves the cascade, so this is the value actually in
  // effect, not the one written in the file.
  return getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
}

// Handles both ms and s, since either is legal in a token.
function readDuration() {
  const raw = readToken("--dur-count");
  const value = Number.parseFloat(raw);

  if (!Number.isFinite(value) || value <= 0) return FALLBACK_DURATION_MS;
  if (raw.endsWith("ms")) return value;
  if (raw.endsWith("s")) return value * 1000;

  return FALLBACK_DURATION_MS;
}

function readEase() {
  const match = CUBIC_BEZIER.exec(readToken("--ease"));
  if (!match) return FALLBACK_EASE;

  const points = match.slice(1, 5).map(Number);
  return points.every(Number.isFinite) ? points : FALLBACK_EASE;
}

function axis(a1, a2, t) {
  const c = 3 * a1;
  const b = 3 * (a2 - a1) - c;
  const a = 1 - c - b;

  return ((a * t + b) * t + c) * t;
}

// The same polynomial differentiated, for the Newton step below.
function axisSlope(a1, a2, t) {
  const c = 3 * a1;
  const b = 3 * (a2 - a1) - c;
  const a = 1 - c - b;

  return (3 * a * t + 2 * b) * t + c;
}

// Solves the Bézier for x (Newton–Raphson) before reading y; using x directly
// would change the motion.
function toEasing([x1, y1, x2, y2]) {
  return function ease(progress) {
    // Endpoints returned exactly rather than solved for. The solve would land
    // a rounding error away from 0 and 1, and at the end of a count that error
    // is a final figure a cent off the one the rest of the page shows.
    if (progress <= 0) return 0;
    if (progress >= 1) return 1;

    let t = progress;

    for (let step = 0; step < NEWTON_STEPS; step += 1) {
      const slope = axisSlope(x1, x2, t);
      if (Math.abs(slope) < MIN_SLOPE) break;

      t -= (axis(x1, x2, t) - progress) / slope;
    }

    return axis(y1, y2, t);
  };
}

function prefersReducedMotion() {
  // Optional-chained because matchMedia is absent in some non-browser
  // environments, and a missing media-query API should not take the dashboard
  // down over an animation.
  return (
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
  );
}

// Writes to the DOM through a ref instead of state: re-rendering the summary
// ~70 times to change one string is wasted work. A layout effect, so the first
// painted frame already has a figure. See docs/NOTES.md#n181.
export function useCountUp(target, format) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const node = ref.current;
    if (node === null) return;

    // No target: write the formatter's fallback so no stale figure remains.
    if (target === null || !Number.isFinite(target)) {
      node.textContent = format(target);
      return;
    }

    // Reduced motion gets no count at all; a hidden tab gets the total because
    // rAF is paused there and would leave $0.00 showing.
    if (prefersReducedMotion() || document.hidden) {
      node.textContent = format(target);
      return;
    }

    const duration = readDuration();
    const ease = toEasing(readEase());

    let frame = 0;
    let startedAt = null;

    function step(now) {
      // Start from the first frame's timestamp, so a slow first paint doesn't
      // skip the start.
      if (startedAt === null) startedAt = now;

      // Guarded in readDuration, which never returns zero or a negative.
      const progress = Math.min((now - startedAt) / duration, 1);

      if (progress < 1) {
        node.textContent = format(target * ease(progress));
        frame = requestAnimationFrame(step);
        return;
      }

      // Write the exact target last, so it matches the other figures to the
      // cent.
      node.textContent = format(target);
    }

    // Zero before the first frame rather than leaving the element empty, or
    // holding a previous total for one paint and then jumping back to nothing
    // to count up again.
    node.textContent = format(0);
    frame = requestAnimationFrame(step);

    // StrictMode mounts twice in development, and without this the first
    // mount's loop would keep running alongside the second — two animations
    // writing to the same text node.
    return () => cancelAnimationFrame(frame);
  }, [target, format]);

  return ref;
}
