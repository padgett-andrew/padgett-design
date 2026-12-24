import { createSignal } from "solid-js";
import {
  ChartBand,
  ChartCrosshair,
  type ChartCurveMode,
  ChartFrame,
  ChartGrid,
  ChartHeader,
  ChartPlot,
  ChartSeries,
  SegmentedControl,
} from "../src/solid/index";

interface EnsemblePoint {
  readonly label: string;
  readonly low: number;
  readonly median: number;
  readonly high: number;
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

const LABELS = ENSEMBLE_SERIES.map((p) => p.label);
const LOWS = ENSEMBLE_SERIES.map((p) => p.low);
const MEDIANS = ENSEMBLE_SERIES.map((p) => p.median);
const HIGHS = ENSEMBLE_SERIES.map((p) => p.high);
const Y_TICKS = [40, 50, 60, 70] as const;

const CURVE_OPTIONS = [
  { value: "monotone", label: "Monotone" },
  { value: "linear", label: "Linear" },
] as const;

export function ResponsiveChartDemo() {
  const [curve, setCurve] = createSignal<ChartCurveMode>("monotone");

  return (
    <ChartFrame
      labels={LABELS}
      yMin={36}
      yMax={78}
      yTicks={Y_TICKS}
      yUnit="°"
      height={228}
      announcePoint={(idx) => {
        const pt = ENSEMBLE_SERIES[idx];
        return pt
          ? `${pt.label}: ${pt.median}°F median, 10 to 90 percent spread ${pt.low}° to ${pt.high}°F`
          : "";
      }}
    >
      <ChartHeader
        title="Ensemble Temperature Trend"
        actions={
          <SegmentedControl
            ariaLabel="Curve interpolation"
            value={curve()}
            onChange={setCurve}
            options={CURVE_OPTIONS}
          />
        }
        summary={
          <>
            <span class="truncate text-text-secondary">
              Hover, touch, or use arrow keys to scrub
            </span>
            <span class="num shrink-0 font-medium text-text">44° – 68°F median</span>
          </>
        }
        renderActive={(idx) => {
          const pt = ENSEMBLE_SERIES[idx]!;
          return (
            <>
              <div class="flex min-w-0 items-center gap-2">
                <span class="num shrink-0 font-semibold text-accent">{pt.label}</span>
                <span class="num truncate font-semibold text-text">{pt.median}°F median</span>
              </div>
              <span class="num shrink-0 text-text-secondary">
                10–90% spread: {pt.low}° – {pt.high}°F
              </span>
            </>
          );
        }}
      />

      <ChartPlot ariaLabel="Open-canvas 1:1 responsive ensemble temperature trend chart">
        <ChartGrid />
        <ChartBand lower={LOWS} upper={HIGHS} curve={curve()} />
        <ChartSeries values={MEDIANS} curve={curve()} area />
        <ChartCrosshair />
      </ChartPlot>
    </ChartFrame>
  );
}
