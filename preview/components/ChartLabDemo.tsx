import { createMemo, createSignal, Show } from "solid-js";
import {
  ChartBand,
  ChartCrosshair,
  ChartFrame,
  ChartGrid,
  ChartHeader,
  ChartPlot,
  ChartSeries,
} from "../../src/solid/charts";
import { type ChartCurveMode, Checkbox, SegmentedControl } from "../../src/solid/index";
import { CHART_DATASETS, type ChartDatasetId } from "../lib/specimen-data";

const CURVE_OPTIONS = [
  { value: "monotone", label: "Monotone" },
  { value: "linear", label: "Linear" },
] as const;

const DATASET_OPTIONS = [
  { value: "weather", label: "Weather" },
  { value: "finance", label: "Portfolio" },
  { value: "macros", label: "Energy" },
] as const;

export function ChartLabDemo() {
  const [datasetId, setDatasetId] = createSignal<ChartDatasetId>("weather");
  const [curve, setCurve] = createSignal<ChartCurveMode>("monotone");
  const [showBand, setShowBand] = createSignal(true);
  const [showArea, setShowArea] = createSignal(true);

  const dataset = createMemo(() => CHART_DATASETS[datasetId()]);
  const labels = createMemo(() => dataset().points.map((p) => p.label));
  const lows = createMemo(() => dataset().points.map((p) => p.low));
  const medians = createMemo(() => dataset().points.map((p) => p.median));
  const highs = createMemo(() => dataset().points.map((p) => p.high));

  return (
    <section aria-label="Smooth-curve chart lab" class="flex flex-col gap-4">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 class="font-display text-xl font-medium text-text sm:text-2xl">
            Smooth-Curve Chart Lab
          </h2>
          <p class="mt-0.5 text-sm text-text-secondary">
            Compare Fritsch-Carlson monotone cubic splines against linear polylines with 1:1
            responsive sizing, touch-safe scrubbing, and keyboard navigation.
          </p>
        </div>
        <SegmentedControl
          ariaLabel="Chart dataset"
          value={datasetId()}
          onChange={setDatasetId}
          options={DATASET_OPTIONS}
        />
      </div>

      <ChartFrame
        labels={labels()}
        yMin={dataset().yMin}
        yMax={dataset().yMax}
        yTicks={dataset().yTicks}
        yUnit={dataset().unit}
        height={240}
        announcePoint={(idx) => {
          const ds = dataset();
          const pt = ds.points[idx];
          return pt
            ? `${pt.label}: ${ds.formatValue(pt.median)}, ${ds.bandLabel} ${ds.formatValue(pt.low)} to ${ds.formatValue(pt.high)}`
            : "";
        }}
      >
        <ChartHeader
          title={dataset().title}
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
              <span class="num shrink-0 font-medium text-text">{dataset().summaryRange}</span>
            </>
          }
          renderActive={(idx) => (
            <Show when={dataset().points[idx]}>
              {(active) => (
                <>
                  <div class="flex min-w-0 items-center gap-2">
                    <span class="num shrink-0 font-semibold text-accent">{active().label}</span>
                    <span class="num truncate font-semibold text-text">
                      {dataset().formatValue(active().median)}
                    </span>
                  </div>
                  <span class="num shrink-0 text-text-secondary">
                    {dataset().bandLabel}: {dataset().formatValue(active().low)} –{" "}
                    {dataset().formatValue(active().high)}
                  </span>
                </>
              )}
            </Show>
          )}
        />

        <ChartPlot ariaLabel={dataset().ariaLabel}>
          <ChartGrid />
          <Show when={showBand()}>
            <ChartBand lower={lows()} upper={highs()} curve={curve()} />
          </Show>
          <ChartSeries values={medians()} curve={curve()} area={showArea()} />
          <ChartCrosshair />
        </ChartPlot>

        <div class="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          <div class="flex flex-wrap items-center gap-5">
            <Checkbox checked={showBand()} onChange={setShowBand} label="Confidence band" />
            <Checkbox checked={showArea()} onChange={setShowArea} label="Vertical area fade" />
          </div>
          <span class="label-micro">
            {curve() === "monotone" ? "Fritsch-Carlson cubic spline" : "Straight polyline segments"}
          </span>
        </div>
      </ChartFrame>
    </section>
  );
}
