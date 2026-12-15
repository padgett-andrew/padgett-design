/**
 * Framework-agnostic SVG chart ergonomics utilities for @apadgett/design.
 * Keeps mobile and desktop charts readable at 1:1 CSS pixels with collision-free
 * axis ticks and clean touch-vs-scroll gesture classification.
 */

export type TouchAxisLock = "pending" | "horizontal" | "vertical";

const DEFAULT_TOUCH_SLOP_PX = 8;

export function classifyTouchScrubAxis(
  startX: number,
  startY: number,
  clientX: number,
  clientY: number,
  slopPx = DEFAULT_TOUCH_SLOP_PX
): TouchAxisLock {
  const dx = clientX - startX;
  const dy = clientY - startY;
  if (Math.hypot(dx, dy) < slopPx) return "pending";
  return Math.abs(dx) > Math.abs(dy) ? "horizontal" : "vertical";
}

/**
 * Selects evenly spaced X-axis tick indices that fit comfortably in `plotW`
 * without letting the final right-aligned label collide with the penultimate tick.
 */
export function computeXTickIndices(n: number, plotW: number, minSpacingPx = 76): number[] {
  if (n <= 0) return [];
  if (n === 1) return [0];
  const maxTicks = Math.max(2, Math.min(7, Math.floor(plotW / minSpacingPx) + 1));
  if (n <= maxTicks) return Array.from({ length: n }, (_, i) => i);

  const step = Math.ceil((n - 1) / (maxTicks - 1));
  const out: number[] = [];
  for (let i = 0; i < n; i += step) out.push(i);

  const lastIdx = n - 1;
  while (out.length > 1) {
    const prevIdx = out[out.length - 1]!;
    if (prevIdx === lastIdx) break;
    const gapPx = ((lastIdx - prevIdx) / (n - 1)) * plotW;
    if (gapPx < minSpacingPx * 0.95) {
      out.pop();
    } else {
      break;
    }
  }
  if (out[out.length - 1] !== lastIdx) out.push(lastIdx);
  return out;
}

/**
 * Formats Y-axis tick values with sensible precision for the visible domain span.
 */
export function formatChartTick(v: number, min: number, max: number, yUnit?: string): string {
  const step = Math.abs(max - min) / 4;
  let decimals = 0;
  if (step < 0.02) decimals = 3;
  else if (step < 0.3) decimals = 2;
  else if (step < 2) decimals = 1;
  const rounded = decimals === 0 ? Math.round(v) : Number(v.toFixed(decimals));
  return `${rounded}${yUnit ?? ""}`;
}

/**
 * Estimates the left plot padding required to fit formatted Y-axis tick labels
 * without clipping or wasting horizontal plot space on narrow mobile screens.
 */
export function computeChartLeftPad(
  labels: readonly string[],
  minPx = 36,
  charWidthPx = 7.2,
  gapPx = 12
): number {
  let maxLen = 0;
  for (const label of labels) {
    if (label.length > maxLen) maxLen = label.length;
  }
  return Math.max(minPx, Math.ceil(maxLen * charWidthPx + gapPx));
}

export function buildChartLinePath(
  values: readonly (number | null)[],
  xAt: (i: number) => number,
  yAt: (v: number) => number
): string {
  let d = "";
  let penDown = false;
  values.forEach((v, i) => {
    if (v === null || !Number.isFinite(v)) {
      penDown = false;
      return;
    }
    const x = xAt(i).toFixed(1);
    const y = yAt(v).toFixed(1);
    d += penDown ? ` L ${x} ${y}` : ` M ${x} ${y}`;
    penDown = true;
  });
  return d.trim();
}

export function buildChartAreaPath(
  values: readonly (number | null)[],
  xAt: (i: number) => number,
  yAt: (v: number) => number,
  baseY: number
): string {
  const line = buildChartLinePath(values, xAt, yAt);
  if (!line) return "";
  let first = -1;
  let last = -1;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (v !== null && Number.isFinite(v)) {
      if (first === -1) first = i;
      last = i;
    }
  }
  if (first === -1) return "";
  const base = baseY.toFixed(1);
  return `${line} L ${xAt(last).toFixed(1)} ${base} L ${xAt(first).toFixed(1)} ${base} Z`;
}

export function buildChartBandPath(
  labelCount: number,
  lower: readonly (number | null)[],
  upper: readonly (number | null)[],
  xAt: (i: number) => number,
  yAt: (v: number) => number
): string {
  const pts: Array<{ i: number; lo: number; hi: number }> = [];
  for (let i = 0; i < labelCount; i++) {
    const lo = lower[i];
    const hi = upper[i];
    if (
      typeof lo === "number" &&
      typeof hi === "number" &&
      Number.isFinite(lo) &&
      Number.isFinite(hi)
    ) {
      pts.push({ i, lo, hi });
    }
  }
  if (pts.length < 2) return "";
  const top = pts
    .map((p, idx) => `${idx === 0 ? "M" : "L"} ${xAt(p.i).toFixed(1)} ${yAt(p.hi).toFixed(1)}`)
    .join(" ");
  const bottom = [...pts]
    .reverse()
    .map((p) => `L ${xAt(p.i).toFixed(1)} ${yAt(p.lo).toFixed(1)}`)
    .join(" ");
  return `${top} ${bottom} Z`;
}
