import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { Button } from "../primitives/Button";
import { useChartContext } from "./ChartContext";

export interface ChartHeaderProps {
  readonly title?: string | undefined;
  readonly actions?: JSX.Element | undefined;
  readonly summary?: JSX.Element | undefined;
  readonly renderActive?: ((index: number) => JSX.Element) | undefined;
  readonly showUnpin?: boolean | undefined;
  readonly class?: string | undefined;
}

/**
 * Integrated editorial chart header with optional fixed-height scrub readout
 * strip (prevents layout shift while hovering or touch-scrubbing).
 */
export function ChartHeader(props: ChartHeaderProps) {
  const ctx = useChartContext();
  const hasReadout = () => Boolean(props.summary || props.renderActive);

  return (
    <div class={["flex flex-col gap-2.5", props.class]}>
      <Show when={props.title || props.actions || (props.showUnpin !== false && ctx.pinned())}>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <Show when={props.title}>
            <h2 class="min-w-0 font-display text-xl font-medium text-text">{props.title}</h2>
          </Show>
          <div class="flex min-h-[44px] shrink-0 items-center gap-2 sm:min-h-[34px]">
            {props.actions}
            <Show when={props.showUnpin !== false && ctx.pinned()}>
              <Button size="sm" variant="ghost" onClick={ctx.clearScrub}>
                Unpin
              </Button>
            </Show>
          </div>
        </div>
      </Show>

      <Show when={hasReadout()}>
        <div class="flex min-h-[52px] flex-col justify-center gap-1 rounded-[var(--pd-radius-tile)] bg-surface-calm px-3.5 py-2 text-xs sm:min-h-[40px] sm:flex-row sm:items-center sm:justify-between sm:gap-2">
          <Show when={ctx.hoverIdx() !== null && props.renderActive} fallback={props.summary}>
            {props.renderActive?.(ctx.hoverIdx()!)}
          </Show>
        </div>
      </Show>
    </div>
  );
}
