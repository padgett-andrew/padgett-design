/**
 * Framework-agnostic SVG chart ergonomics utilities for @apadgett/design.
 * Keeps mobile and desktop charts readable at 1:1 CSS pixels with collision-free
 * axis ticks and clean touch-vs-scroll gesture classification.
 */

export type TouchAxisLock = "pending" | "horizontal" | "vertical";

const DEFAULT_TOUCH_SLOP_PX = 8;
const MAX_TICK_DECIMALS = 6;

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

function resolveTickDecimals(v: number, step: number): number {
  if (step === 0) {
    const absV = Math.abs(v);
    if (absV > 0 && absV < 1) {
      return Math.min(MAX_TICK_DECIMALS, Math.max(1, Math.ceil(-Math.log10(absV)) + 1));
    }
    return 0;
  }
  if (step < 0.002) {
    return Math.min(MAX_TICK_DECIMALS, Math.max(3, Math.ceil(-Math.log10(step)) + 1));
  }
  if (step < 0.02) return 3;
  if (step < 0.3) return 2;
  if (step < 2) return 1;
  return 0;
}

/**
 * Formats Y-axis tick values with sensible precision for the visible domain span,
 * handling tiny sub-thousandth spans and non-finite inputs cleanly.
 */
export function formatChartTick(v: number, min: number, max: number, yUnit?: string): string {
  if (!Number.isFinite(v)) return "";
  const span = Number.isFinite(min) && Number.isFinite(max) ? Math.abs(max - min) : 0;
  const decimals = resolveTickDecimals(v, span / 4);
  const rounded = decimals === 0 ? Math.round(v) : Number(v.toFixed(decimals));
  const normalized = Object.is(rounded, -0) ? 0 : rounded;
  return `${normalized}${yUnit ?? ""}`;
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
    const rawX = xAt(i);
    const rawY = yAt(v);
    if (!Number.isFinite(rawX) || !Number.isFinite(rawY)) {
      penDown = false;
      return;
    }
    const x = rawX.toFixed(1);
    const y = rawY.toFixed(1);
    d += penDown ? ` L ${x} ${y}` : ` M ${x} ${y}`;
    penDown = true;
  });
  return d.trim();
}

function flushAreaSegment(segment: readonly { x: string; y: string }[], base: string): string {
  if (segment.length < 2) return "";
  const first = segment[0]!;
  const last = segment[segment.length - 1]!;
  const top = segment.map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x} ${pt.y}`).join(" ");
  return `${top} L ${last.x} ${base} L ${first.x} ${base} Z`;
}

/**
 * Builds closed SVG area subpaths, emitting disjoint polygons across null/NaN gaps
 * so missing observations never produce diagonal cross-gap fills.
 */
export function buildChartAreaPath(
  values: readonly (number | null)[],
  xAt: (i: number) => number,
  yAt: (v: number) => number,
  baseY: number
): string {
  if (!Number.isFinite(baseY)) return "";
  const base = baseY.toFixed(1);
  const subpaths: string[] = [];
  let current: Array<{ x: string; y: string }> = [];

  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (v !== null && v !== undefined && Number.isFinite(v)) {
      const rawX = xAt(i);
      const rawY = yAt(v);
      if (Number.isFinite(rawX) && Number.isFinite(rawY)) {
        current.push({ x: rawX.toFixed(1), y: rawY.toFixed(1) });
        continue;
      }
    }
    const closed = flushAreaSegment(current, base);
    if (closed) subpaths.push(closed);
    current = [];
  }

  const trailing = flushAreaSegment(current, base);
  if (trailing) subpaths.push(trailing);
  return subpaths.join(" ");
}

function flushBandSegment(segment: readonly { x: string; yLo: string; yHi: string }[]): string {
  if (segment.length < 2) return "";
  const top = segment.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x} ${p.yHi}`).join(" ");
  const bottom = [...segment]
    .reverse()
    .map((p) => `L ${p.x} ${p.yLo}`)
    .join(" ");
  return `${top} ${bottom} Z`;
}

/**
 * Builds closed SVG band subpaths between `lower` and `upper`, emitting disjoint
 * polygons across null/NaN gaps instead of bridging across missing segments.
 */
export function buildChartBandPath(
  labelCount: number,
  lower: readonly (number | null)[],
  upper: readonly (number | null)[],
  xAt: (i: number) => number,
  yAt: (v: number) => number
): string {
  const subpaths: string[] = [];
  let current: Array<{ x: string; yLo: string; yHi: string }> = [];

  for (let i = 0; i < labelCount; i++) {
    const lo = lower[i];
    const hi = upper[i];
    if (
      typeof lo === "number" &&
      typeof hi === "number" &&
      Number.isFinite(lo) &&
      Number.isFinite(hi)
    ) {
      const rawX = xAt(i);
      const rawLo = yAt(lo);
      const rawHi = yAt(hi);
      if (Number.isFinite(rawX) && Number.isFinite(rawLo) && Number.isFinite(rawHi)) {
        current.push({ x: rawX.toFixed(1), yLo: rawLo.toFixed(1), yHi: rawHi.toFixed(1) });
        continue;
      }
    }
    const closed = flushBandSegment(current);
    if (closed) subpaths.push(closed);
    current = [];
  }

  const trailing = flushBandSegment(current);
  if (trailing) subpaths.push(trailing);
  return subpaths.join(" ");
}
