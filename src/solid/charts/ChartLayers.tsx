import { createMemo, createUniqueId, For, Show } from "solid-js";
import {
  buildAreaFadeStops,
  buildChartAreaPath,
  buildChartBandPath,
  buildChartLinePath,
  type ChartCurveMode,
  computeXTickIndices,
} from "../../charts";
import { useChartContext } from "./ChartContext";

export interface ChartGridProps {
  readonly showYAxis?: boolean | undefined;
  readonly showXAxis?: boolean | undefined;
  readonly minXSpacingPx?: number | undefined;
  readonly formatXTick?: ((label: string, index: number) => string) | undefined;
}

/** Renders horizontal gridlines and >=12px collision-free Y & X axis labels. */
export function ChartGrid(props: ChartGridProps) {
  const ctx = useChartContext();
  const xTickIndices = createMemo(() =>
    computeXTickIndices(
      ctx.count(),
      ctx.plotW(),
      props.minXSpacingPx ?? (ctx.isCompact() ? 72 : 76)
    )
  );

  return (
    <g>
      <Show when={props.showYAxis !== false}>
        <For each={ctx.yTicks()}>
          {(tick, idx) => {
            const y = () => ctx.yAt(tick);
            return (
              <g>
                <line
                  x1={ctx.leftPad()}
                  x2={ctx.width() - ctx.rightPad()}
                  y1={y()}
                  y2={y()}
                  stroke="var(--pd-color-chart-grid)"
                  stroke-width="1"
                />
                <text
                  x={ctx.leftPad() - 8}
                  y={y() + 4}
                  text-anchor="end"
                  font-size="12"
                  fill="var(--pd-color-chart-axis)"
                  class="num"
                >
                  {ctx.yTickLabels()[idx()]}
                </text>
              </g>
            );
          }}
        </For>
      </Show>

      <Show when={props.showXAxis !== false}>
        <For each={xTickIndices()}>
          {(idx, pos) => {
            const raw = () => ctx.labels()[idx] ?? "";
            const text = () => (props.formatXTick ? props.formatXTick(raw(), idx) : raw());
            const anchor = () =>
              pos() === 0 ? "start" : pos() === xTickIndices().length - 1 ? "end" : "middle";
            return (
              <text
                x={ctx.xAt(idx)}
                y={ctx.height() - 8}
                text-anchor={anchor()}
                font-size="12"
                fill="var(--pd-color-chart-axis)"
                class="num"
              >
                {text()}
              </text>
            );
          }}
        </For>
      </Show>
    </g>
  );
}

export interface ChartBandProps {
  readonly lower: readonly (number | null)[];
  readonly upper: readonly (number | null)[];
  readonly curve?: ChartCurveMode | undefined;
  readonly color?: string | undefined;
  readonly opacity?: number | undefined;
}

/** Renders a confidence or quantile spread band with optional monotone smoothing. */
export function ChartBand(props: ChartBandProps) {
  const ctx = useChartContext();
  const path = createMemo(() =>
    buildChartBandPath(ctx.count(), props.lower, props.upper, ctx.xAt, ctx.yAt, {
      curve: props.curve ?? "monotone",
    })
  );

  return (
    <Show when={path()}>
      <path
        d={path()}
        fill={props.color ?? "var(--pd-color-accent-solid)"}
        fill-opacity={props.opacity ?? 0.13}
      />
    </Show>
  );
}

export interface ChartSeriesProps {
  readonly values: readonly (number | null)[];
  readonly curve?: ChartCurveMode | undefined;
  readonly color?: string | undefined;
  readonly strokeWidth?: number | undefined;
  readonly dashed?: boolean | undefined;
  readonly area?: boolean | undefined;
  readonly areaTopOpacity?: number | undefined;
  readonly areaBottomOpacity?: number | undefined;
  readonly showActiveDot?: boolean | undefined;
}

/**
 * Renders a smooth monotone (or linear) line series with optional vertical
 * gradient area fade (auto-scoped via `createUniqueId`) and active hover marker.
 */
export function ChartSeries(props: ChartSeriesProps) {
  const ctx = useChartContext();
  const gradId = createUniqueId();
  const color = () => props.color ?? "var(--pd-color-accent-solid)";
  const curve = () => props.curve ?? "monotone";

  const linePath = createMemo(() =>
    buildChartLinePath(props.values, ctx.xAt, ctx.yAt, { curve: curve() })
  );
  const areaPath = createMemo(() =>
    props.area
      ? buildChartAreaPath(props.values, ctx.xAt, ctx.yAt, ctx.topPad() + ctx.plotH(), {
          curve: curve(),
        })
      : ""
  );
  const stops = createMemo(() =>
    buildAreaFadeStops(color(), {
      topOpacity: props.areaTopOpacity,
      bottomOpacity: props.areaBottomOpacity,
    })
  );

  const activePoint = createMemo(() => {
    if (props.showActiveDot === false) return null;
    const idx = ctx.hoverIdx();
    if (idx === null) return null;
    const val = props.values[idx];
    if (val === null || val === undefined || !Number.isFinite(val)) return null;
    return { x: ctx.xAt(idx), y: ctx.yAt(val) };
  });

  return (
    <g>
      <Show when={props.area && areaPath()}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <For each={stops()}>
              {(stop) => (
                <stop
                  offset={stop.offset}
                  stop-color={stop.stopColor}
                  stop-opacity={stop.stopOpacity}
                />
              )}
            </For>
          </linearGradient>
        </defs>
        <path d={areaPath()} fill={`url(#${gradId})`} />
      </Show>

      <Show when={linePath()}>
        <path
          d={linePath()}
          fill="none"
          stroke={color()}
          stroke-width={props.strokeWidth ?? 2.25}
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-dasharray={props.dashed ? "5 4" : undefined}
        />
      </Show>

      <Show when={activePoint()}>
        {(pt) => (
          <circle
            cx={pt().x}
            cy={pt().y}
            r="4.5"
            fill={color()}
            stroke="var(--pd-color-chart-dot-stroke)"
            stroke-width="2"
          />
        )}
      </Show>
    </g>
  );
}

export interface ChartCrosshairSeriesMarker {
  readonly values: readonly (number | null)[];
  readonly color?: string | undefined;
}

export interface ChartCrosshairProps {
  readonly showHoverBand?: boolean | undefined;
  readonly markers?: readonly ChartCrosshairSeriesMarker[] | undefined;
}

/** Renders vertical crosshair line, subtle column hover band, and optional focus dots. */
export function ChartCrosshair(props: ChartCrosshairProps) {
  const ctx = useChartContext();
  const activeX = createMemo(() => {
    const idx = ctx.hoverIdx();
    return idx === null ? null : ctx.xAt(idx);
  });
  const bandHalfW = createMemo(() => {
    const n = ctx.count();
    if (n <= 1) return 12;
    return Math.max(8, Math.min(24, ctx.plotW() / (n - 1) / 2));
  });

  return (
    <Show when={activeX() !== null}>
      <g pointer-events="none">
        <Show when={props.showHoverBand !== false}>
          <rect
            x={Math.max(ctx.leftPad(), activeX()! - bandHalfW())}
            y={ctx.topPad()}
            width={bandHalfW() * 2}
            height={ctx.plotH()}
            fill="var(--pd-color-chart-hover-band)"
            rx="4"
          />
        </Show>
        <line
          x1={activeX()!}
          x2={activeX()!}
          y1={ctx.topPad()}
          y2={ctx.topPad() + ctx.plotH()}
          stroke="var(--pd-color-chart-crosshair)"
          stroke-width="1"
          stroke-dasharray="3 3"
        />
        <Show when={props.markers}>
          <For each={props.markers}>
            {(marker) => {
              const pt = createMemo(() => {
                const idx = ctx.hoverIdx();
                if (idx === null) return null;
                const val = marker.values[idx];
                if (val === null || val === undefined || !Number.isFinite(val)) return null;
                return { x: ctx.xAt(idx), y: ctx.yAt(val) };
              });
              return (
                <Show when={pt()}>
                  {(point) => (
                    <circle
                      cx={point().x}
                      cy={point().y}
                      r="4.5"
                      fill={marker.color ?? "var(--pd-color-accent-solid)"}
                      stroke="var(--pd-color-chart-dot-stroke)"
                      stroke-width="2"
                    />
                  )}
                </Show>
              );
            }}
          </For>
        </Show>
      </g>
    </Show>
  );
}
