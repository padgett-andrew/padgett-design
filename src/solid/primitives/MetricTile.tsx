import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";

export type MetricDeltaTone = "positive" | "negative" | "neutral" | "accent";

export interface MetricTileProps {
  readonly label: string;
  readonly value: JSX.Element | string | number;
  readonly delta?: string | undefined;
  readonly deltaTone?: MetricDeltaTone | undefined;
  readonly detail?: string | undefined;
  readonly icon?: JSX.Element | undefined;
  readonly serifValue?: boolean | undefined;
  readonly class?: string | undefined;
}

const DELTA_TONE_CLASS: Record<MetricDeltaTone, string> = {
  positive: "text-sage",
  negative: "text-rose",
  neutral: "text-muted",
  accent: "text-accent",
};

/**
 * Borderless editorial KPI metric tile (`surface-tile`) with automatic `.num`
 * tabular numerals and optional semantic delta and contextual detail.
 */
export function MetricTile(props: MetricTileProps) {
  return (
    <div class={["surface-tile flex flex-col gap-1 p-3.5 sm:p-4", props.class]}>
      <div class="flex items-center justify-between gap-2">
        <span class="truncate text-xs font-medium text-muted">{props.label}</span>
        <Show when={props.icon}>
          <span class="shrink-0 text-text-secondary" aria-hidden="true">
            {props.icon}
          </span>
        </Show>
      </div>
      <div class="flex items-baseline justify-between gap-2">
        <span
          class={[
            "num truncate text-text",
            props.serifValue === false
              ? "text-xl font-bold tracking-tight"
              : "font-display text-2xl font-medium",
          ]}
        >
          {props.value}
        </span>
        <Show when={props.delta}>
          <span
            class={[
              "num shrink-0 text-xs font-semibold",
              DELTA_TONE_CLASS[props.deltaTone ?? "neutral"],
            ]}
          >
            {props.delta}
          </span>
        </Show>
      </div>
      <Show when={props.detail}>
        <p class="truncate text-xs text-text-secondary">{props.detail}</p>
      </Show>
    </div>
  );
}
