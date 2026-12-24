import { createEffect, createUniqueId, Show } from "solid-js";

export interface SliderProps {
  readonly value: number;
  readonly onChange: (value: number) => void;
  readonly min?: number | undefined;
  readonly max?: number | undefined;
  readonly step?: number | undefined;
  readonly label?: string | undefined;
  readonly formatValue?: ((value: number) => string) | undefined;
  readonly ariaLabel?: string | undefined;
  readonly disabled?: boolean | undefined;
  readonly id?: string | undefined;
  readonly class?: string | undefined;
}

/**
 * Accessible range slider built on native `<input type="range">` with an
 * editorial tabular-numeral readout, accent-solid progress fill, and >=44px touch hit area.
 */
export function Slider(props: SliderProps) {
  const autoId = createUniqueId();
  let fillRef: HTMLDivElement | undefined;
  let thumbRef: HTMLSpanElement | undefined;

  const inputId = () => props.id ?? autoId;
  const min = () => props.min ?? 0;
  const max = () => props.max ?? 100;
  const step = () => props.step ?? 1;

  const fraction = () => {
    const lo = min();
    const hi = max();
    if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi <= lo) return 0;
    const clamped = Math.max(lo, Math.min(hi, props.value));
    return (clamped - lo) / (hi - lo);
  };

  const displayValue = () =>
    props.formatValue ? props.formatValue(props.value) : String(props.value);

  createEffect(
    () => fraction(),
    (frac) => {
      if (fillRef) fillRef.style.transform = `scaleX(${frac.toFixed(4)})`;
      if (thumbRef) thumbRef.style.left = `${(frac * 100).toFixed(2)}%`;
    }
  );

  return (
    <div class={["flex flex-col gap-1.5", props.class]}>
      <Show when={props.label}>
        <div class="flex items-center justify-between gap-2 text-xs">
          <label for={inputId()} class="font-medium text-text-secondary">
            {props.label}
          </label>
          <span class="num font-semibold text-text">{displayValue()}</span>
        </div>
      </Show>
      <div class="relative flex min-h-[44px] items-center sm:min-h-[36px]">
        <div
          aria-hidden="true"
          class="pointer-events-none relative h-1.5 w-full overflow-hidden rounded-full bg-track"
        >
          <div
            ref={fillRef}
            data-slider-fill=""
            class="h-full w-full origin-left rounded-full bg-accent-solid"
          />
        </div>
        <span
          ref={thumbRef}
          aria-hidden="true"
          class="pointer-events-none absolute top-1/2 h-4.5 w-4.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent-solid bg-surface-raised shadow-raised"
        />
        <input
          id={inputId()}
          type="range"
          min={min()}
          max={max()}
          step={step()}
          value={props.value}
          disabled={props.disabled}
          aria-label={!props.label ? props.ariaLabel : undefined}
          aria-valuetext={props.formatValue ? displayValue() : undefined}
          onInput={(e) => {
            const next = Number.parseFloat(e.currentTarget.value);
            if (Number.isFinite(next)) props.onChange(next);
          }}
          class="absolute inset-0 h-full w-full cursor-pointer opacity-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed"
        />
      </div>
    </div>
  );
}
