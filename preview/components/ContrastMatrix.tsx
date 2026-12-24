import { createEffect, createMemo, createSignal, For } from "solid-js";
import { Badge, Button, Card } from "../../src/solid/index";
import type { AccentName, MineralHue, TokenThemeMode } from "../../src/tokens";
import { buildDualRoleContrastRows, type ContrastCheckRow } from "../lib/contrast";
import { CONTRAST_MINERALS } from "../lib/specimen-data";
import { applyScopedTheme } from "../lib/theme-scope";

function ScopedContrastColumn(props: {
  readonly mode: TokenThemeMode;
  readonly mineral: MineralHue;
  readonly rows: readonly ContrastCheckRow[];
}) {
  let colRef: HTMLDivElement | undefined;
  const scopedAccent = (): AccentName => (props.mineral === "rose" ? "indigo" : props.mineral);

  createEffect(
    () => ({ mode: props.mode, accent: scopedAccent() }),
    ({ mode, accent }) => {
      if (colRef) applyScopedTheme(colRef, mode, accent);
    }
  );

  return (
    <div
      ref={colRef}
      class="specimen-scoped-surface flex min-w-0 flex-col gap-3 rounded-[var(--pd-radius-card)] p-3.5 ring-1 ring-border sm:p-4"
    >
      <div class="flex items-center justify-between gap-2">
        <span class="label-micro">{props.mode === "dark" ? "Dark Mode" : "Light Mode"}</span>
        <span class="num text-xs font-medium text-muted">
          {props.rows.filter((r) => r.grade !== "Fail").length}/{props.rows.length} pass
        </span>
      </div>

      <div class="flex min-w-0 flex-col gap-2">
        <For each={props.rows}>
          {(row) => (
            <div class="surface-panel flex min-w-0 items-center justify-between gap-2 px-2.5 py-2 sm:gap-3 sm:px-3 sm:py-2.5">
              <div class="flex min-w-0 items-center gap-2 sm:gap-2.5">
                <span
                  class={[
                    "inline-flex h-8 w-10 shrink-0 items-center justify-center rounded-[var(--pd-radius-control)] text-xs font-bold ring-1 ring-border sm:w-11",
                    row.previewBgClass,
                    row.previewFgClass,
                  ]}
                  aria-hidden="true"
                >
                  {row.role === "solid" && row.floor <= 3 ? "●" : "Aa"}
                </span>
                <div class="min-w-0">
                  <p class="truncate text-xs font-semibold text-text">
                    {row.label} <span class="font-normal text-muted">on {row.surfaceLabel}</span>
                  </p>
                  <p class="num truncate font-mono text-xs text-muted">
                    {row.fgHex} / {row.bgHex}
                  </p>
                </div>
              </div>

              <div class="flex shrink-0 items-center gap-1.5 sm:gap-2">
                <span class="num font-mono text-xs font-semibold text-text">
                  {row.ratio.toFixed(2)}:1
                </span>
                <Badge tone={row.grade === "Fail" ? "rose" : "sage"}>{row.grade}</Badge>
              </div>
            </div>
          )}
        </For>
      </div>
    </div>
  );
}

export function ContrastMatrix(props: { readonly activeAccent: AccentName }) {
  const [selectedMineral, setSelectedMineral] = createSignal<MineralHue | null>(null);

  const mineral = createMemo<MineralHue>(() => selectedMineral() ?? props.activeAccent);
  const darkRows = createMemo(() => buildDualRoleContrastRows(mineral(), "dark"));
  const lightRows = createMemo(() => buildDualRoleContrastRows(mineral(), "light"));

  const minInkRatio = createMemo(() => {
    const inkRows = [...darkRows(), ...lightRows()].filter((r) => r.role === "ink");
    return Math.min(...inkRows.map((r) => r.ratio));
  });

  const minSolidRatio = createMemo(() => {
    const solidRows = [...darkRows(), ...lightRows()].filter(
      (r) => r.role === "solid" && r.floor <= 3
    );
    return Math.min(...solidRows.map((r) => r.ratio));
  });

  return (
    <section aria-label="Live dual-role contrast matrix" class="flex min-w-0 flex-col gap-4">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 class="font-display text-xl font-medium text-text sm:text-2xl">
            Live Dual-Role Contrast Matrix
          </h2>
          <p class="mt-0.5 text-sm text-text-secondary">
            Computed live in sRGB: text ink clears 4.5:1 across all four surface tiers while solid
            fills clear 3.0:1 UI contrast and 4.5:1 foreground legibility.
          </p>
        </div>
        <div class="flex items-center gap-4 text-xs">
          <span class="num text-text-secondary">
            Min ink <strong class="text-text">{minInkRatio().toFixed(2)}:1</strong>
          </span>
          <span class="num text-text-secondary">
            Min solid UI <strong class="text-text">{minSolidRatio().toFixed(2)}:1</strong>
          </span>
        </div>
      </div>

      <Card class="flex min-w-0 flex-col gap-4 overflow-hidden">
        <div class="scroll-strip min-w-0" role="group" aria-label="Inspect mineral contrast">
          <For each={CONTRAST_MINERALS}>
            {(item) => {
              const active = () => mineral() === item.id;
              return (
                <Button
                  size="sm"
                  class="shrink-0"
                  variant={active() ? "primary" : "secondary"}
                  aria-pressed={active() ? "true" : "false"}
                  onClick={() => setSelectedMineral(item.id)}
                >
                  {item.label}
                </Button>
              );
            }}
          </For>
        </div>

        <div class="grid min-w-0 gap-4 lg:grid-cols-2">
          <ScopedContrastColumn mode="dark" mineral={mineral()} rows={darkRows()} />
          <ScopedContrastColumn mode="light" mineral={mineral()} rows={lightRows()} />
        </div>
      </Card>
    </section>
  );
}
