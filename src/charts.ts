/**
 * Framework-agnostic SVG chart ergonomics utilities for @apadgett/design.
 * Keeps mobile and desktop charts readable at 1:1 CSS pixels with collision-free
 * axis ticks, Fritsch-Carlson monotone cubic spline curves, area-fade gradient
 * stops, and clean touch-vs-scroll gesture classification.
 */

export type TouchAxisLock = "pending" | "horizontal" | "vertical";
export type ChartCurveMode = "linear" | "monotone";

export interface ChartPathOptions {
  /** Interpolation mode: `"linear"` polyline (default) or `"monotone"` Fritsch-Carlson cubic spline. */
  readonly curve?: ChartCurveMode | undefined;
}

export interface AreaFadeStop {
  readonly offset: string;
  readonly stopColor: string;
  readonly stopOpacity: number;
}

export interface AreaFadeOptions {
  readonly topOpacity?: number | undefined;
  readonly midOpacity?: number | undefined;
  readonly bottomOpacity?: number | undefined;
  readonly midOffset?: string | undefined;
}

interface ChartPoint {
  readonly x: number;
  readonly y: number;
}

interface CubicSegment {
  readonly p0: ChartPoint;
  readonly c1: ChartPoint;
  readonly c2: ChartPoint;
  readonly p1: ChartPoint;
}

const DEFAULT_TOUCH_SLOP_PX = 8;
const MAX_TICK_DECIMALS = 6;

function fmt(n: number): string {
  return n.toFixed(1);
}

/**
 * Builds vertical `<linearGradient>` stops (`x1="0" y1="0" x2="0" y2="1"`)
 * for smooth editorial area fills under line series.
 */
export function buildAreaFadeStops(
  color: string,
  options?: AreaFadeOptions
): readonly AreaFadeStop[] {
  const topOpacity = options?.topOpacity ?? 0.24;
  const midOpacity = options?.midOpacity ?? 0.08;
  const bottomOpacity = options?.bottomOpacity ?? 0;
  const midOffset = options?.midOffset ?? "60%";
  return [
    { offset: "0%", stopColor: color, stopOpacity: topOpacity },
    { offset: midOffset, stopColor: color, stopOpacity: midOpacity },
    { offset: "100%", stopColor: color, stopOpacity: bottomOpacity },
  ];
}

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

/**
 * Computes Fritsch-Carlson monotone cubic Hermite Bezier segments so interpolated
 * curves stay strictly shape-preserving with zero overshoot between data points.
 */
function computeMonotoneSegments(points: readonly ChartPoint[]): CubicSegment[] {
  const n = points.length;
  if (n < 2) return [];
  const h: number[] = [];
  const delta: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const dx = points[i + 1]!.x - points[i]!.x;
    const dy = points[i + 1]!.y - points[i]!.y;
    h.push(dx);
    delta.push(dx !== 0 ? dy / dx : 0);
  }

  const m: number[] = new Array<number>(n).fill(0);
  m[0] = delta[0]!;
  m[n - 1] = delta[n - 2]!;
  for (let i = 1; i < n - 1; i++) {
    const dPrev = delta[i - 1]!;
    const dNext = delta[i]!;
    if (dPrev * dNext <= 0) {
      m[i] = 0;
    } else {
      const w1 = 2 * h[i]! + h[i - 1]!;
      const w2 = h[i]! + 2 * h[i - 1]!;
      m[i] = (w1 + w2) / (w1 / dPrev + w2 / dNext);
    }
  }

  for (let i = 0; i < n - 1; i++) {
    const d = delta[i]!;
    if (d === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const alpha = m[i]! / d;
    const beta = m[i + 1]! / d;
    const hyp = Math.hypot(alpha, beta);
    if (hyp > 3) {
      const tau = 3 / hyp;
      m[i] = tau * alpha * d;
      m[i + 1] = tau * beta * d;
    }
  }

  const segments: CubicSegment[] = [];
  for (let i = 0; i < n - 1; i++) {
    const p0 = points[i]!;
    const p1 = points[i + 1]!;
    const dx = h[i]!;
    segments.push({
      p0,
      c1: { x: p0.x + dx / 3, y: p0.y + (m[i]! * dx) / 3 },
      c2: { x: p1.x - dx / 3, y: p1.y - (m[i + 1]! * dx) / 3 },
      p1,
    });
  }
  return segments;
}

function formatPointRun(
  points: readonly ChartPoint[],
  curve: ChartCurveMode,
  prefix: "M" | "L" = "M",
  reverse = false
): string {
  if (points.length === 0) return "";
  if (points.length === 1) {
    const pt = points[0]!;
    return `${prefix} ${fmt(pt.x)} ${fmt(pt.y)}`;
  }

  if (curve === "linear" || points.length === 2) {
    const ordered = reverse ? [...points].reverse() : points;
    return ordered
      .map((pt, idx) => `${idx === 0 ? prefix : "L"} ${fmt(pt.x)} ${fmt(pt.y)}`)
      .join(" ");
  }

  const segments = computeMonotoneSegments(points);
  if (!reverse) {
    const first = points[0]!;
    const curves = segments.map(
      (s) =>
        `C ${fmt(s.c1.x)} ${fmt(s.c1.y)} ${fmt(s.c2.x)} ${fmt(s.c2.y)} ${fmt(s.p1.x)} ${fmt(s.p1.y)}`
    );
    return `${prefix} ${fmt(first.x)} ${fmt(first.y)} ${curves.join(" ")}`;
  }

  const last = points[points.length - 1]!;
  const revCurves: string[] = [];
  for (let i = segments.length - 1; i >= 0; i--) {
    const s = segments[i]!;
    revCurves.push(
      `C ${fmt(s.c2.x)} ${fmt(s.c2.y)} ${fmt(s.c1.x)} ${fmt(s.c1.y)} ${fmt(s.p0.x)} ${fmt(s.p0.y)}`
    );
  }
  return `${prefix} ${fmt(last.x)} ${fmt(last.y)} ${revCurves.join(" ")}`;
}

function splitFiniteRuns(
  values: readonly (number | null)[],
  xAt: (i: number) => number,
  yAt: (v: number) => number
): ChartPoint[][] {
  const runs: ChartPoint[][] = [];
  let current: ChartPoint[] = [];

  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (v !== null && v !== undefined && Number.isFinite(v)) {
      const rawX = xAt(i);
      const rawY = yAt(v);
      if (Number.isFinite(rawX) && Number.isFinite(rawY)) {
        current.push({ x: rawX, y: rawY });
        continue;
      }
    }
    if (current.length > 0) {
      runs.push(current);
      current = [];
    }
  }
  if (current.length > 0) runs.push(current);
  return runs;
}

export function buildChartLinePath(
  values: readonly (number | null)[],
  xAt: (i: number) => number,
  yAt: (v: number) => number,
  options?: ChartPathOptions
): string {
  const curve = options?.curve ?? "linear";
  return splitFiniteRuns(values, xAt, yAt)
    .map((run) => formatPointRun(run, curve, "M", false))
    .join(" ");
}

/**
 * Builds closed SVG area subpaths, emitting disjoint polygons across null/NaN gaps
 * so missing observations never produce diagonal cross-gap fills.
 */
export function buildChartAreaPath(
  values: readonly (number | null)[],
  xAt: (i: number) => number,
  yAt: (v: number) => number,
  baseY: number,
  options?: ChartPathOptions
): string {
  if (!Number.isFinite(baseY)) return "";
  const curve = options?.curve ?? "linear";
  const base = fmt(baseY);
  const subpaths: string[] = [];

  for (const run of splitFiniteRuns(values, xAt, yAt)) {
    if (run.length < 2) continue;
    const first = run[0]!;
    const last = run[run.length - 1]!;
    const top = formatPointRun(run, curve, "M", false);
    subpaths.push(`${top} L ${fmt(last.x)} ${base} L ${fmt(first.x)} ${base} Z`);
  }
  return subpaths.join(" ");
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
  yAt: (v: number) => number,
  options?: ChartPathOptions
): string {
  const curve = options?.curve ?? "linear";
  const subpaths: string[] = [];
  let hiRun: ChartPoint[] = [];
  let loRun: ChartPoint[] = [];

  const flush = () => {
    if (hiRun.length >= 2) {
      const top = formatPointRun(hiRun, curve, "M", false);
      const bottom = formatPointRun(loRun, curve, "L", true);
      subpaths.push(`${top} ${bottom} Z`);
    }
    hiRun = [];
    loRun = [];
  };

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
        hiRun.push({ x: rawX, y: rawHi });
        loRun.push({ x: rawX, y: rawLo });
        continue;
      }
    }
    flush();
  }

  flush();
  return subpaths.join(" ");
}
