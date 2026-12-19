import { createMemo, createUniqueId, For, Show } from "solid-js";
import {
  Button,
  buildChartAreaPath,
  buildChartBandPath,
  buildChartLinePath,
  Card,
  ChartLiveRegion,
  computeChartLeftPad,
  computeXTickIndices,
  createChartTouchScrub,
  createChartWidth,
  formatChartTick,
} from "../src/solid/index";

interface EnsemblePoint {
  label: string;
  low: number;
  median: number;
  high: number;
}

const ENSEMBLE_SERIES: readonly EnsemblePoint[] = [
  { label: "6a", low: 40, median: 44, high: 48 },
  { label: "9a", low: 44, median: 49, high: 54 },
  { label: "12p", low: 52, median: 57, high: 62 },
  { label: "3p", low: 59, median: 65, high: 71 },
  { label: "6p", low: 61, median: 68, high: 74 },
  { label: "9p", low: 55, median: 61, high: 67 },
  { label: "12a", low: 48, median: 54, high: 60 },
  { label: "3a", low: 43, median: 49, high: 55 },
  { label: "6a +1", low: 41, median: 46, high: 52 },
  { label: "9a +1", low: 47, median: 53, high: 59 },
  { label: "12p +1", low: 55, median: 62, high: 68 },
  { label: "3p +1", low: 58, median: 66, high: 73 },
];

const CHART_HEIGHT = 228;
const CHART_TOP = 14;
const CHART_BOTTOM = 30;
const CHART_RIGHT = 14;

export function ResponsiveChartDemo() {
  const gradientId = createUniqueId();
  const chartWidth = createChartWidth(340);

  const yMin = 36;
  const yMax = 78;
  const yTicks = [40, 50, 60, 70];
  const yTickLabels = yTicks.map((v) => formatChartTick(v, yMin, yMax, "°"));
  const leftPad = computeChartLeftPad(yTickLabels, 38);

  const plotW = createMemo(() => Math.max(120, chartWidth.width() - leftPad - CHART_RIGHT));
  const plotH = CHART_HEIGHT - CHART_TOP - CHART_BOTTOM;

  const xAt = (i: number) =>
    leftPad + (ENSEMBLE_SERIES.length <= 1 ? 0 : (i / (ENSEMBLE_SERIES.length - 1)) * plotW());
  const yAt = (v: number) => CHART_TOP + ((yMax - v) / (yMax - yMin)) * plotH;

  const xTickIndices = createMemo(() =>
    computeXTickIndices(ENSEMBLE_SERIES.length, plotW(), chartWidth.isCompact() ? 72 : 76)
  );

  const scrub = createChartTouchScrub({
    container: chartWidth.element,
    count: ENSEMBLE_SERIES.length,
    width: chartWidth.width,
    resolveIndex: (clientX, rect) => {
      if (rect.width <= 0) return null;
      const svgX = ((clientX - rect.left) / rect.width) * chartWidth.width();
      const frac = Math.max(0, Math.min(1, (svgX - leftPad) / plotW()));
      return Math.round(frac * (ENSEMBLE_SERIES.length - 1));
    },
  });

  const lows = ENSEMBLE_SERIES.map((p) => p.low);
  const medians = ENSEMBLE_SERIES.map((p) => p.median);
  const highs = ENSEMBLE_SERIES.map((p) => p.high);

  const bandPath = createMemo(() =>
    buildChartBandPath(ENSEMBLE_SERIES.length, lows, highs, xAt, yAt)
  );
  const areaPath = createMemo(() => buildChartAreaPath(medians, xAt, yAt, CHART_TOP + plotH));
  const linePath = createMemo(() => buildChartLinePath(medians, xAt, yAt));

  const activeState = createMemo(() => {
    const idx = scrub.hoverIdx();
    if (idx === null) return null;
    const pt = ENSEMBLE_SERIES[idx];
    if (!pt) return null;
    return { idx, pt, x: xAt(idx), y: yAt(pt.median) };
  });

  const liveAnnouncement = createMemo(() => {
    const state = activeState();
    if (!state) return "";
    return `${state.pt.label}: ${state.pt.median}°F median, 10 to 90 percent spread ${state.pt.low}° to ${state.pt.high}°F`;
  });

  return (
    <Card chart class="flex flex-col gap-3">
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 class="min-w-0 font-display text-xl font-medium text-text">
          Open-Canvas Ensemble Trend
        </h2>
        <div class="flex min-h-[44px] shrink-0 items-center gap-2 text-xs text-muted sm:min-h-[34px]">
          <span class="num text-xs text-muted">
            {chartWidth.width()}×{CHART_HEIGHT}px
          </span>
          <Show when={scrub.pinned()}>
            <Button size="sm" variant="ghost" onClick={scrub.clear}>
              Unpin
            </Button>
          </Show>
        </div>
      </div>

      {/* Fixed-height scrub readout prevents layout shift during hover/touch */}
      <div class="flex h-16 flex-col justify-center gap-1 rounded-xl bg-surface-calm px-3.5 text-xs sm:h-11 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
        <Show
          when={activeState()}
          fallback={
            <>
              <span class="truncate text-text-secondary">Hover or drag across plot to scrub</span>
              <span class="num shrink-0 font-medium text-text">44° – 68°F median</span>
            </>
          }
        >
          {(state) => (
            <>
              <div class="flex min-w-0 items-center gap-2">
                <span class="num shrink-0 font-semibold text-accent-bright">
                  {state().pt.label}
                </span>
                <span class="num truncate font-semibold text-text">
                  {state().pt.median}°F median
                </span>
              </div>
              <span class="num shrink-0 text-text-secondary">
                10–90% spread: {state().pt.low}° – {state().pt.high}°F
              </span>
            </>
          )}
        </Show>
      </div>

      <ChartLiveRegion text={liveAnnouncement()} />

      <div ref={chartWidth.ref} class="w-full select-none">
        <svg
          aria-label="Open-canvas 1:1 responsive ensemble temperature trend chart"
          viewBox={`0 0 ${chartWidth.width()} ${CHART_HEIGHT}`}
          class="block h-auto w-full touch-pan-y overflow-visible"
          {...scrub.svgProps}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="var(--pd-color-accent)" stop-opacity="0.24" />
              <stop offset="100%" stop-color="var(--pd-color-accent)" stop-opacity="0.01" />
            </linearGradient>
          </defs>

          <For each={yTicks}>
            {(tick, idx) => {
              const y = yAt(tick);
              return (
                <g>
                  <line
                    x1={leftPad}
                    x2={chartWidth.width() - CHART_RIGHT}
                    y1={y}
                    y2={y}
                    stroke="var(--pd-color-chart-grid)"
                    stroke-width="1"
                  />
                  <text
                    x={leftPad - 8}
                    y={y + 4}
                    text-anchor="end"
                    font-size="12"
                    fill="var(--pd-color-chart-axis)"
                    class="num"
                  >
                    {yTickLabels[idx()]}
                  </text>
                </g>
              );
            }}
          </For>

          <path d={bandPath()} fill="var(--pd-color-accent)" fill-opacity="0.12" />
          <path d={areaPath()} fill={`url(#${gradientId})`} />
          <path
            d={linePath()}
            fill="none"
            stroke="var(--pd-color-accent)"
            stroke-width="2.25"
            stroke-linecap="round"
            stroke-linejoin="round"
          />

          <Show when={activeState()}>
            {(state) => (
              <g>
                <line
                  x1={state().x}
                  x2={state().x}
                  y1={CHART_TOP}
                  y2={CHART_TOP + plotH}
                  stroke="var(--pd-color-chart-crosshair)"
                  stroke-width="1"
                  stroke-dasharray="3 3"
                />
                <circle
                  cx={state().x}
                  cy={state().y}
                  r="5"
                  fill="var(--pd-color-accent)"
                  stroke="var(--pd-color-chart-dot-stroke)"
                  stroke-width="2"
                />
              </g>
            )}
          </Show>

          <For each={xTickIndices()}>
            {(idx, pos) => {
              const pt = ENSEMBLE_SERIES[idx]!;
              return (
                <text
                  x={xAt(idx)}
                  y={CHART_HEIGHT - 8}
                  text-anchor={
                    pos() === 0 ? "start" : pos() === xTickIndices().length - 1 ? "end" : "middle"
                  }
                  font-size="12"
                  fill="var(--pd-color-chart-axis)"
                  class="num"
                >
                  {pt.label}
                </text>
              );
            }}
          </For>
        </svg>
      </div>
    </Card>
  );
}
