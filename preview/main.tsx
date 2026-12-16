import { render } from "@solidjs/web";
import { createMemo, createSignal, createUniqueId, For, Show } from "solid-js";
import {
  Badge,
  Button,
  buildChartAreaPath,
  buildChartBandPath,
  buildChartLinePath,
  Card,
  ConfirmButton,
  computeChartLeftPad,
  computeXTickIndices,
  createChartTouchScrub,
  createChartWidth,
  EmptyState,
  Field,
  formatChartTick,
  Input,
  PageSkeleton,
  ProgressBar,
  SegmentedControl,
  Select,
  Sheet,
  Skeleton,
  ThemeProvider,
  ThemeSegmentedControl,
  ThemeToggleButton,
  ToastProvider,
  useToast,
} from "../src/solid/index";
import "./preview.css";

const ACCENTS = [
  { id: "blue", label: "Blue · apadgett.com", note: "Editorial portfolio & technical writing" },
  { id: "sage", label: "Sage · personal-finance", note: "Calm household cash-flow & wealth views" },
  { id: "plum", label: "Plum · padgett-home", note: "Zero-bundler static sanctuary dashboard" },
  { id: "terracotta", label: "Terracotta · macros", note: "Warm nutrition & strength telemetry" },
  { id: "cerulean", label: "Cerulean · weather", note: "Ensemble forecasts & radar layers" },
  { id: "teal", label: "Teal · secondary", note: "Atmospheric contrast & auxiliary charts" },
  { id: "amber", label: "Amber · highlight", note: "Attention cues & threshold bands" },
  { id: "violet", label: "Violet · accent", note: "Deep analytical series & overlays" },
] as const;

type AccentId = (typeof ACCENTS)[number]["id"];

const FEATURED_ACCENTS = ACCENTS.slice(0, 6);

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

function ResponsiveChartDemo() {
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
  const areaPath = createMemo(() =>
    buildChartAreaPath(medians, xAt, yAt, CHART_TOP + plotH)
  );
  const linePath = createMemo(() => buildChartLinePath(medians, xAt, yAt));

  const activeState = createMemo(() => {
    const idx = scrub.hoverIdx();
    if (idx === null) return null;
    const pt = ENSEMBLE_SERIES[idx];
    if (!pt) return null;
    return { idx, pt, x: xAt(idx), y: yAt(pt.median) };
  });

  return (
    <Card chart class="flex flex-col gap-3">
      <div class="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div class="min-w-0">
          <p class="text-xs font-semibold uppercase tracking-[0.1em] text-accent">
            @apadgett/design/charts · 1:1 Responsive SVG
          </p>
          <h2 class="mt-1 font-display text-xl font-medium text-text">
            Open-Canvas Ensemble Trend
          </h2>
        </div>
        <div class="flex min-h-[44px] shrink-0 items-center gap-2 text-xs text-muted sm:min-h-[34px]">
          <span class="num rounded-full bg-surface-calm px-2.5 py-1 text-text-secondary">
            viewBox {chartWidth.width()}×{CHART_HEIGHT}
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
              <span class="truncate text-text-secondary">
                Hover or drag across plot to scrub
              </span>
              <span class="num shrink-0 font-medium text-text">44° – 68°F median</span>
            </>
          }
        >
          {(state) => (
            <>
              <div class="flex min-w-0 items-center gap-2">
                <Badge tone="accent">{state().pt.label}</Badge>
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

      <div ref={chartWidth.ref} class="w-full select-none">
        <svg
          role="img"
          aria-label="Open-canvas 1:1 responsive ensemble temperature trend chart"
          viewBox={`0 0 ${chartWidth.width()} ${CHART_HEIGHT}`}
          class="block h-auto w-full touch-pan-y overflow-visible"
          onPointerEnter={scrub.handlers.onPointerEnter}
          onPointerDown={scrub.handlers.onPointerDown}
          onPointerMove={scrub.handlers.onPointerMove}
          onPointerUp={scrub.handlers.onPointerUp}
          onPointerCancel={scrub.handlers.onPointerCancel}
          onPointerLeave={scrub.handlers.onPointerLeave}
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
              const isFirst = pos() === 0;
              const isLast = pos() === xTickIndices().length - 1;
              return (
                <text
                  x={xAt(idx)}
                  y={CHART_HEIGHT - 8}
                  text-anchor={isFirst ? "start" : isLast ? "end" : "middle"}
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

function PreviewContent() {
  const toast = useToast();
  const [accent, setAccent] = createSignal<AccentId>("blue");
  const [sheetOpen, setSheetOpen] = createSignal(false);
  const [showPageSkeleton, setShowPageSkeleton] = createSignal(false);
  const [segment, setSegment] = createSignal<"overview" | "tokens" | "components">("overview");

  const applyAccent = (next: AccentId) => {
    setAccent(next);
    document.documentElement.setAttribute("data-accent", next);
  };

  return (
    <div class="relative min-h-dvh">
      <div class="ambient-glow" aria-hidden="true" />
      <header class="glass-nav sticky top-0 z-20">
        <div class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div class="flex items-center gap-3">
            <span class="font-display text-lg font-medium tracking-tight text-text">
              @apadgett/design
            </span>
            <Badge tone="accent">v1.4.0</Badge>
          </div>
          <div class="flex items-center gap-2">
            <ThemeToggleButton />
            <ThemeSegmentedControl />
          </div>
        </div>
      </header>

      <main class="safe-pb relative z-10 mx-auto flex max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6">
        <Card hero>
          <p class="text-xs font-semibold uppercase tracking-[0.1em] text-accent">
            Warm Midnight Sanctuary · Warm Alabaster Linen
          </p>
          <h1 class="mt-2 font-display text-3xl font-medium tracking-tight text-text sm:text-4xl">
            One shared design language across all five apps.
          </h1>
          <p class="mt-2 max-w-2xl text-sm text-text-secondary">
            Switch between dark and light themes above, or swap the active app accent below to
            verify tonal depth, chart readability, skeleton shimmers, and WCAG AA contrast
            side-by-side.
          </p>
          <div class="scroll-strip mt-5">
            <For each={ACCENTS}>
              {(item) => (
                <Button
                  size="sm"
                  class="shrink-0"
                  variant={accent() === item.id ? "primary" : "secondary"}
                  onClick={() => applyAccent(item.id)}
                >
                  {item.label}
                </Button>
              )}
            </For>
          </div>
        </Card>

        <section aria-label="Featured App Accents" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <For each={FEATURED_ACCENTS}>
            {(item) => (
              <div data-accent={item.id}>
                <Card tonal interactive class="h-full">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-semibold uppercase tracking-wider text-accent">
                      {item.id}
                    </span>
                    <Badge tone="accent">Active Accent</Badge>
                  </div>
                  <p class="mt-2 font-display text-lg font-medium text-text">{item.label}</p>
                  <p class="mt-1 text-xs text-muted">{item.note}</p>
                  <div class="mt-4 flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => toast.success(`Previewing ${item.label}`)}
                    >
                      Primary
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => applyAccent(item.id)}>
                      Apply
                    </Button>
                  </div>
                </Card>
              </div>
            )}
          </For>
        </section>

        <ResponsiveChartDemo />

        <section class="grid gap-6 lg:grid-cols-2">
          <div class="tonal-panel flex flex-col gap-4 p-5 sm:p-6">
            <div>
              <p class="text-xs font-semibold uppercase tracking-[0.1em] text-accent">
                Minimal-Border Depth
              </p>
              <h2 class="mt-1 font-display text-xl font-medium text-text">
                Tonal Panel &amp; Borderless Tiles
              </h2>
              <p class="mt-1 text-xs text-muted">
                Separate hierarchy with surface steps and whitespace rather than nested wireframe
                borders.
              </p>
            </div>

            <div class="grid gap-3 sm:grid-cols-3">
              <div class="tonal-tile p-3.5">
                <p class="text-xs text-muted">Contrast Floor</p>
                <p class="num mt-1 font-display text-2xl font-medium text-text">≥ 5.4:1</p>
                <p class="mt-0.5 text-xs text-text-secondary">Soft pills on all surfaces</p>
              </div>
              <div class="tonal-tile p-3.5">
                <p class="text-xs text-muted">Mobile Target</p>
                <p class="num mt-1 font-display text-2xl font-medium text-text">44 px</p>
                <p class="mt-0.5 text-xs text-text-secondary">Minimum tap height</p>
              </div>
              <div class="tonal-tile p-3.5">
                <p class="text-xs text-muted">Font Subsets</p>
                <p class="num mt-1 font-display text-2xl font-medium text-text">6 woff2</p>
                <p class="mt-0.5 text-xs text-text-secondary">Self-hosted CSP-safe</p>
              </div>
            </div>

            <div class="tonal-tile flex flex-wrap items-center gap-2 p-3.5">
              <span class="pill pill-accent">Accent</span>
              <span class="pill pill-blue">Blue</span>
              <span class="pill pill-sage">Sage</span>
              <span class="pill pill-plum">Plum</span>
              <span class="pill pill-terracotta">Terracotta</span>
              <span class="pill pill-cerulean">Cerulean</span>
              <span class="pill pill-teal">Teal</span>
              <span class="pill pill-amber">Amber</span>
              <span class="pill pill-violet">Violet</span>
              <span class="pill pill-rose">Rose</span>
            </div>
          </div>

          <Card tonal class="flex flex-col gap-4">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p class="text-xs font-semibold uppercase tracking-[0.1em] text-accent">
                  Loading &amp; Reduced Motion
                </p>
                <h2 class="mt-1 font-display text-xl font-medium text-text">
                  Borderless Skeleton Primitives
                </h2>
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setShowPageSkeleton((prev) => !prev)}
              >
                {showPageSkeleton() ? "Show Samples" : "Preview PageSkeleton"}
              </Button>
            </div>

            <Show
              when={!showPageSkeleton()}
              fallback={<PageSkeleton rows={2} />}
            >
              <div class="tonal-tile flex flex-col gap-4 p-4">
                <div class="flex items-center gap-3">
                  <Skeleton variant="circle" class="h-11 w-11 shrink-0" />
                  <Skeleton variant="text" lines={2} class="flex-1" />
                </div>
                <Skeleton variant="rect" class="h-20 w-full" />
                <Skeleton variant="text" lines={3} aria-label="Loading summary lines" />
              </div>
              <p class="text-xs text-muted">
                Respects <code class="font-mono text-text-secondary">prefers-reduced-motion</code>{" "}
                by falling back to a calm static surface with zero shimmer animation.
              </p>
            </Show>
          </Card>
        </section>

        <section class="grid gap-6 lg:grid-cols-2">
          <Card>
            <h2 class="font-display text-xl font-medium text-text">Controls &amp; Inputs</h2>
            <div class="mt-4 flex flex-wrap gap-2">
              <Button variant="primary" onClick={() => setSheetOpen(true)}>
                Open Sheet
              </Button>
              <Button variant="secondary" onClick={() => toast.show("Neutral info toast")}>
                Info Toast
              </Button>
              <Button variant="ghost" onClick={() => toast.error("Something went wrong")}>
                Error Toast
              </Button>
              <ConfirmButton
                label="Delete"
                confirmLabel="Confirm Delete"
                onConfirm={() => toast.success("Confirmed destructive action")}
              />
            </div>

            <div class="mt-5">
              <SegmentedControl
                value={segment()}
                onChange={setSegment}
                options={[
                  { value: "overview", label: "Overview" },
                  { value: "tokens", label: "Tokens", badge: 6 },
                  { value: "components", label: "Components" },
                ]}
              />
            </div>

            <div class="mt-5 grid gap-3 sm:grid-cols-2">
              <Field label="Location" hint="Search city or station">
                <Input placeholder="Minneapolis, MN" />
              </Field>
              <Field label="Units">
                <Select>
                  <option value="us">Imperial (°F, in)</option>
                  <option value="metric">Metric (°C, mm)</option>
                </Select>
              </Field>
            </div>
          </Card>

          <Card calm>
            <h2 class="font-display text-xl font-medium text-text">Semantic Mineral Palette</h2>
            <div class="mt-4 flex flex-wrap gap-2">
              <Badge tone="neutral">Neutral</Badge>
              <Badge tone="accent">Accent</Badge>
              <Badge tone="blue">Blue</Badge>
              <Badge tone="sage">Sage</Badge>
              <Badge tone="plum">Plum</Badge>
              <Badge tone="terracotta">Terracotta</Badge>
              <Badge tone="cerulean">Cerulean</Badge>
              <Badge tone="teal">Teal</Badge>
              <Badge tone="amber">Amber</Badge>
              <Badge tone="violet">Violet</Badge>
              <Badge tone="rose">Rose</Badge>
            </div>
            <div class="mt-5 flex flex-col gap-3">
              <div>
                <div class="mb-1 flex justify-between text-xs text-text-secondary">
                  <span>Protein Target (Terracotta)</span>
                  <span class="num font-semibold text-text">84%</span>
                </div>
                <ProgressBar pct={84} tone="terracotta" />
              </div>
              <div>
                <div class="mb-1 flex justify-between text-xs text-text-secondary">
                  <span>Ensemble Agreement (Cerulean)</span>
                  <span class="num font-semibold text-text">68%</span>
                </div>
                <ProgressBar pct={68} tone="cerulean" />
              </div>
            </div>
            <div class="mt-6">
              <EmptyState
                title="Calm Empty State"
                description="Used consistently across finance, macros, and weather."
              />
            </div>
          </Card>
        </section>
      </main>

      <Sheet
        open={sheetOpen()}
        onClose={() => setSheetOpen(false)}
        title="Shared Bottom Sheet / Modal"
        subtitle="Native <dialog> with mobile swipe-to-dismiss"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSheetOpen(false)}>
              Close
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setSheetOpen(false);
                toast.success("Saved from shared sheet");
              }}
            >
              Save
            </Button>
          </>
        }
      >
        <p class="text-sm text-text-secondary">
          This exact component is shared across personal-finance, macros, and weather with
          consistent focus handling, escape disarming, reduced-motion awareness, and theme tokens.
        </p>
      </Sheet>
    </div>
  );
}

render(
  () => (
    <ThemeProvider storageKey="pd-preview-theme">
      <ToastProvider>
        <PreviewContent />
      </ToastProvider>
    </ThemeProvider>
  ),
  document.getElementById("app")!
);
