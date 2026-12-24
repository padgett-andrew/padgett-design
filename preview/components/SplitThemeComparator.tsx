import { createEffect, createMemo, createSignal } from "solid-js";
import { Badge, Button, ProgressBar } from "../../src/solid/index";
import type { AccentName, TokenThemeMode } from "../../src/tokens";
import { findFlagshipApp } from "../lib/specimen-data";
import { applyScopedTheme } from "../lib/theme-scope";

const SPLIT_MIN = 10;
const SPLIT_MAX = 90;

function clampSplit(value: number): number {
  return Math.max(SPLIT_MIN, Math.min(SPLIT_MAX, value));
}

function ComparatorScene(props: {
  readonly mode: TokenThemeMode;
  readonly accent: AccentName;
  readonly decorative?: boolean | undefined;
}) {
  let paneRef: HTMLDivElement | undefined;
  const app = createMemo(() => findFlagshipApp(props.accent));

  createEffect(
    () => ({ mode: props.mode, accent: props.accent }),
    ({ mode, accent }) => {
      if (paneRef) applyScopedTheme(paneRef, mode, accent);
    }
  );

  return (
    <div
      ref={paneRef}
      aria-hidden={props.decorative ? "true" : undefined}
      class="specimen-split-pane flex flex-col gap-5 p-5 sm:p-7"
    >
      <div class="flex flex-wrap items-center justify-between gap-2.5">
        <div class="flex items-center gap-2.5">
          <span class="inline-block h-2.5 w-2.5 rounded-full bg-accent-solid" aria-hidden="true" />
          <span class="label-micro">{props.mode === "dark" ? "Dark" : "Light"}</span>
          <span class="text-xs text-muted">· {app().mineralLabel}</span>
        </div>
        <div class="inline-flex items-center gap-1 rounded-full bg-surface-sunken p-1 ring-1 ring-border">
          <span class="rounded-full bg-surface-raised px-2.5 py-1 text-xs font-semibold text-text shadow-raised ring-1 ring-border">
            Overview
          </span>
          <span class="px-2.5 py-1 text-xs font-medium text-muted">Details</span>
        </div>
      </div>

      <div class="grid gap-4 md:grid-cols-12">
        <div class="surface-panel flex flex-col justify-between gap-4 p-5 md:col-span-7">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="text-xs font-medium text-muted">{app().comparatorMetricLabel}</p>
              <p class="num mt-1 font-display text-3xl font-medium text-text sm:text-4xl">
                {app().comparatorMetricValue}
              </p>
            </div>
            <Badge tone="accent">{app().comparatorStatus}</Badge>
          </div>

          <div class="flex flex-col gap-2">
            <div class="flex items-center justify-between text-xs">
              <span class="font-medium text-accent-ink">{app().comparatorDelta}</span>
              <span class="num text-muted">{app().comparatorProgressPct}%</span>
            </div>
            <ProgressBar
              pct={app().comparatorProgressPct}
              bandRange={[app().comparatorBand[0], app().comparatorBand[1]]}
              tone="accent"
              aria-label={`${app().appName} pacing`}
            />
          </div>

          <div class="flex flex-wrap items-center gap-2 pt-1">
            <span class="inline-flex min-h-[36px] items-center rounded-[var(--pd-radius-control)] bg-accent-solid px-3.5 text-xs font-semibold text-on-accent-solid shadow-raised">
              Primary action
            </span>
            <span class="inline-flex min-h-[36px] items-center rounded-[var(--pd-radius-control)] bg-surface-raised px-3.5 text-xs font-medium text-text shadow-raised ring-1 ring-border-strong">
              Secondary
            </span>
          </div>
        </div>

        <div class="surface-panel flex flex-col justify-between gap-3 p-5 md:col-span-5">
          <div class="flex items-center justify-between gap-2">
            <span class="label-micro">Surface Ladder</span>
            <span class="num text-xs font-medium text-accent-ink">{app().hueDeg}°</span>
          </div>

          <div class="flex flex-col gap-2">
            <div class="flex items-center justify-between rounded-[var(--pd-radius-control)] bg-surface-sunken px-3 py-2 text-xs">
              <span class="font-medium text-text-secondary">surface-sunken</span>
              <span class="text-muted">Recessed</span>
            </div>
            <div class="flex items-center justify-between rounded-[var(--pd-radius-control)] bg-bg px-3 py-2 text-xs ring-1 ring-border">
              <span class="font-medium text-text-secondary">bg</span>
              <span class="text-muted">Canvas</span>
            </div>
            <div class="flex items-center justify-between rounded-[var(--pd-radius-control)] bg-surface-raised px-3 py-2 text-xs shadow-raised ring-1 ring-border-strong">
              <span class="font-semibold text-text">surface-raised</span>
              <span class="text-accent-ink">Elevated</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SplitThemeComparator(props: { readonly accent: AccentName }) {
  const [splitPct, setSplitPct] = createSignal(50);
  const [dragging, setDragging] = createSignal(false);
  let stageRef: HTMLDivElement | undefined;

  createEffect(
    () => splitPct(),
    (pct) => {
      if (stageRef) stageRef.style.setProperty("--split", `${pct.toFixed(1)}%`);
    }
  );

  const updateFromClientX = (clientX: number) => {
    if (!stageRef) return;
    const rect = stageRef.getBoundingClientRect();
    if (rect.width <= 0) return;
    const next = ((clientX - rect.left) / rect.width) * 100;
    setSplitPct(clampSplit(next));
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setSplitPct((v) => clampSplit(v - 5));
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setSplitPct((v) => clampSplit(v + 5));
    } else if (e.key === "Home") {
      e.preventDefault();
      setSplitPct(SPLIT_MIN);
    } else if (e.key === "End") {
      e.preventDefault();
      setSplitPct(SPLIT_MAX);
    }
  };

  return (
    <section aria-label="Dark and light comparator" class="flex flex-col gap-3">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="font-display text-xl font-medium text-text sm:text-2xl">
            Dark &amp; Light Parity
          </h2>
          <p class="mt-0.5 text-sm text-text-secondary">
            Drag the divider to compare obsidian dark surfaces against crisp monotonic light
            elevation.
          </p>
        </div>
        <div class="flex items-center gap-1.5">
          <Button
            size="sm"
            variant={splitPct() >= 80 ? "primary" : "secondary"}
            onClick={() => setSplitPct(85)}
          >
            Dark
          </Button>
          <Button
            size="sm"
            variant={splitPct() > 25 && splitPct() < 75 ? "primary" : "secondary"}
            onClick={() => setSplitPct(50)}
          >
            50 / 50
          </Button>
          <Button
            size="sm"
            variant={splitPct() <= 20 ? "primary" : "secondary"}
            onClick={() => setSplitPct(15)}
          >
            Light
          </Button>
        </div>
      </div>

      <div
        ref={stageRef}
        data-comparator-stage=""
        onPointerDown={(e) => {
          if (e.button !== 0 && e.pointerType === "mouse") return;
          setDragging(true);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (!dragging()) return;
          updateFromClientX(e.clientX);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        class="specimen-split-stage"
      >
        <ComparatorScene mode="light" accent={props.accent} />

        <div class="specimen-split-overlay" aria-hidden="true">
          <ComparatorScene mode="dark" accent={props.accent} decorative />
        </div>

        <div class="specimen-split-rail" aria-hidden="true" />

        <button
          type="button"
          role="slider"
          aria-label="Compare dark and light themes"
          aria-valuemin={SPLIT_MIN}
          aria-valuemax={SPLIT_MAX}
          aria-valuenow={Math.round(splitPct())}
          aria-valuetext={`${Math.round(splitPct())}% dark, ${100 - Math.round(splitPct())}% light`}
          onKeyDown={handleKeyDown}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.currentTarget.setPointerCapture?.(e.pointerId);
            setDragging(true);
            updateFromClientX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (!dragging()) return;
            e.stopPropagation();
            updateFromClientX(e.clientX);
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            setDragging(false);
          }}
          class="specimen-split-handle flex h-11 w-11 items-center justify-center rounded-full bg-surface-raised text-text shadow-card-hover ring-2 ring-accent-solid transition-transform motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent"
        >
          <svg
            viewBox="0 0 20 20"
            class="h-4 w-4"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M7 6 3 10l4 4M13 6l4 4-4 4" />
          </svg>
        </button>
      </div>
    </section>
  );
}
