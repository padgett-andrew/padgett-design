import type { JSX } from "@solidjs/web";
import { createMemo, type ParentProps, Show } from "solid-js";
import { computeChartLeftPad, formatChartTick } from "../../charts";
import { ChartLiveRegion } from "../ChartLiveRegion";
import { Card } from "../primitives/Card";
import { ChartContext, type ChartContextValue, useChartContext } from "./ChartContext";
import { createChartTouchScrub, createChartWidth } from "./hooks";

export interface ChartFrameProps extends ParentProps {
  readonly labels: readonly string[];
  readonly yMin: number;
  readonly yMax: number;
  readonly yTicks?: readonly number[] | undefined;
  readonly yUnit?: string | undefined;
  readonly formatYTick?: ((value: number) => string) | undefined;
  readonly height?: number | undefined;
  readonly defaultWidth?: number | undefined;
  readonly topPad?: number | undefined;
  readonly bottomPad?: number | undefined;
  readonly rightPad?: number | undefined;
  readonly minLeftPad?: number | undefined;
  readonly surface?: "card" | "plain" | undefined;
  readonly announcePoint?: ((index: number) => string) | undefined;
  readonly liveRegionLabel?: string | undefined;
  readonly class?: string | undefined;
}

function buildDefaultYTicks(min: number, max: number): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) return [min];
  const step = (max - min) / 3;
  return [min, min + step, min + step * 2, max];
}

/**
 * Composable 1:1 CSS-pixel responsive chart root wiring `ResizeObserver`,
 * `touch-pan-y` pointer/keyboard scrubbing, and `<ChartLiveRegion>` automatically.
 */
export function ChartFrame(props: ChartFrameProps) {
  const chartWidth = createChartWidth(props.defaultWidth ?? 340);
  const height = () => props.height ?? 228;
  const topPad = () => props.topPad ?? 14;
  const bottomPad = () => props.bottomPad ?? 30;
  const rightPad = () => props.rightPad ?? 14;
  const yMin = () => props.yMin;
  const yMax = () => props.yMax;
  const labels = () => props.labels;
  const count = () => props.labels.length;

  const yTicks = createMemo(() => props.yTicks ?? buildDefaultYTicks(yMin(), yMax()));
  const yTickLabels = createMemo(() =>
    yTicks().map((v) =>
      props.formatYTick ? props.formatYTick(v) : formatChartTick(v, yMin(), yMax(), props.yUnit)
    )
  );
  const leftPad = createMemo(() => computeChartLeftPad(yTickLabels(), props.minLeftPad ?? 38));
  const plotW = createMemo(() => Math.max(80, chartWidth.width() - leftPad() - rightPad()));
  const plotH = createMemo(() => Math.max(40, height() - topPad() - bottomPad()));

  const xAt = (index: number) => {
    const n = count();
    if (n <= 1) return leftPad();
    return leftPad() + (index / (n - 1)) * plotW();
  };

  const yAt = (value: number) => {
    const span = yMax() - yMin();
    if (!Number.isFinite(span) || span === 0) return topPad() + plotH() / 2;
    return topPad() + ((yMax() - value) / span) * plotH();
  };

  const scrub = createChartTouchScrub({
    container: chartWidth.element,
    count,
    width: chartWidth.width,
    resolveIndex: (clientX, rect) => {
      const n = count();
      if (rect.width <= 0 || n <= 0) return null;
      if (n === 1) return 0;
      const svgX = ((clientX - rect.left) / rect.width) * chartWidth.width();
      const frac = Math.max(0, Math.min(1, (svgX - leftPad()) / plotW()));
      return Math.round(frac * (n - 1));
    },
  });

  const announcement = createMemo(() => {
    const idx = scrub.hoverIdx();
    if (idx === null) return "";
    if (props.announcePoint) return props.announcePoint(idx);
    return labels()[idx] ?? "";
  });

  const ctx: ChartContextValue = {
    width: chartWidth.width,
    height,
    isCompact: chartWidth.isCompact,
    leftPad,
    rightPad,
    topPad,
    bottomPad,
    plotW,
    plotH,
    count,
    labels,
    yMin,
    yMax,
    yTicks,
    yTickLabels,
    xAt,
    yAt,
    hoverIdx: scrub.hoverIdx,
    pinned: scrub.pinned,
    clearScrub: scrub.clear,
    svgProps: scrub.svgProps,
    containerRef: chartWidth.ref,
  };

  return (
    <ChartContext value={ctx}>
      <Show
        when={(props.surface ?? "card") === "card"}
        fallback={
          <div class={["flex flex-col gap-3", props.class]}>
            <ChartLiveRegion text={announcement()} ariaLabel={props.liveRegionLabel} />
            {props.children}
          </div>
        }
      >
        <Card chart class={["flex flex-col gap-3", props.class]}>
          <ChartLiveRegion text={announcement()} ariaLabel={props.liveRegionLabel} />
          {props.children}
        </Card>
      </Show>
    </ChartContext>
  );
}

export interface ChartPlotProps extends ParentProps {
  readonly ariaLabel: string;
  readonly class?: string | undefined;
}

/**
 * 1:1 CSS-pixel responsive `<svg>` canvas inside `<ChartFrame>` with automatic
 * `touch-pan-y`, focusable keyboard scrubbing, and container measurement.
 */
export function ChartPlot(props: ChartPlotProps): JSX.Element {
  const ctx = useChartContext();
  return (
    <div ref={ctx.containerRef} class="w-full select-none">
      <svg
        aria-label={props.ariaLabel}
        viewBox={`0 0 ${ctx.width()} ${ctx.height()}`}
        class={["block h-auto w-full touch-pan-y overflow-visible", props.class]}
        {...ctx.svgProps}
      >
        {props.children}
      </svg>
    </div>
  );
}
