import { createEffect, createMemo, Show } from "solid-js";

const FILL_BY_TONE = {
  accent: "bg-accent-solid",
  indigo: "bg-indigo-solid",
  amber: "bg-amber-solid",
  rose: "bg-rose-solid",
  blue: "bg-blue-solid",
  plum: "bg-plum-solid",
  violet: "bg-violet-solid",
  sage: "bg-sage-solid",
  teal: "bg-teal-solid",
  terracotta: "bg-terracotta-solid",
  cerulean: "bg-cerulean-solid",
} as const;

export type ProgressBarTone = keyof typeof FILL_BY_TONE;

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

/**
 * GPU-composited pill progress bar animated via CSS `transform: scaleX(...)`
 * for silky cross-browser transitions without broken SVG attribute animations.
 */
export function ProgressBar(props: {
  pct: number;
  tone?: ProgressBarTone | undefined;
  bandRange?: [number, number] | undefined;
  class?: string | undefined;
  "aria-label"?: string | undefined;
}) {
  let fillRef: HTMLDivElement | undefined;
  let bandRef: HTMLDivElement | undefined;

  const fill = () => FILL_BY_TONE[props.tone ?? "accent"];
  const clamped = () => clampPct(props.pct);
  const validBand = createMemo(() => {
    const range = props.bandRange;
    if (!range || !Number.isFinite(range[0]) || !Number.isFinite(range[1])) return null;
    const start = clampPct(range[0]);
    const end = Math.max(start, clampPct(range[1]));
    return { start, end };
  });

  createEffect(
    () => clamped(),
    (pct) => {
      if (!fillRef) return;
      fillRef.style.transform = `scaleX(${(pct / 100).toFixed(4)})`;
    }
  );

  createEffect(
    () => validBand(),
    (band) => {
      if (!bandRef || !band) return;
      bandRef.style.left = `${band.start}%`;
      bandRef.style.width = `${band.end - band.start}%`;
    }
  );

  return (
    <div
      role="progressbar"
      aria-label={props["aria-label"]}
      aria-valuenow={Math.round(clamped())}
      aria-valuemin={0}
      aria-valuemax={100}
      class={["relative h-2 w-full overflow-hidden rounded-full bg-track", props.class]}
    >
      <Show when={validBand()}>
        <div
          ref={bandRef}
          data-progress-band=""
          aria-hidden="true"
          class="pointer-events-none absolute inset-y-0 border-x border-text/20 bg-text/[0.08]"
        />
      </Show>
      <div
        ref={fillRef}
        data-progress-fill=""
        aria-hidden="true"
        class={[
          "h-full w-full origin-left rounded-full transition-transform duration-300 ease-[var(--pd-ease-out)] motion-reduce:transition-none",
          fill(),
        ]}
      />
    </div>
  );
}
