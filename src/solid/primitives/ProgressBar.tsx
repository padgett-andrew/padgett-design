import { createMemo, Show } from "solid-js";

const FILL_BY_TONE = {
  accent: "fill-accent",
  amber: "fill-amber",
  rose: "fill-rose",
  blue: "fill-blue",
  plum: "fill-plum",
  violet: "fill-violet",
  sage: "fill-sage",
  teal: "fill-teal",
  terracotta: "fill-terracotta",
  cerulean: "fill-cerulean",
} as const;

export type ProgressBarTone = keyof typeof FILL_BY_TONE;

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

export function ProgressBar(props: {
  pct: number;
  tone?: ProgressBarTone | undefined;
  bandRange?: [number, number] | undefined;
  class?: string | undefined;
  "aria-label"?: string | undefined;
}) {
  const fill = () => FILL_BY_TONE[props.tone ?? "accent"];
  const clamped = () => clampPct(props.pct);
  const validBand = createMemo(() => {
    const range = props.bandRange;
    if (!range || !Number.isFinite(range[0]) || !Number.isFinite(range[1])) return null;
    const start = clampPct(range[0]);
    const end = Math.max(start, clampPct(range[1]));
    return { start, end };
  });

  return (
    <div
      role="progressbar"
      aria-label={props["aria-label"]}
      aria-valuenow={Math.round(clamped())}
      aria-valuemin={0}
      aria-valuemax={100}
      class={["relative h-1.5 w-full overflow-hidden rounded-full bg-track", props.class]}
    >
      <svg
        viewBox="0 0 100 6"
        preserveAspectRatio="none"
        aria-hidden="true"
        class="block h-full w-full"
      >
        <Show when={validBand()}>
          {(band) => (
            <g>
              <rect
                x={band().start}
                y="0"
                width={band().end - band().start}
                height="6"
                class="fill-text/[0.08]"
              />
              <line
                x1={band().start}
                y1="0"
                x2={band().start}
                y2="6"
                stroke-width="1"
                vector-effect="non-scaling-stroke"
                class="stroke-text/20"
              />
              <line
                x1={band().end}
                y1="0"
                x2={band().end}
                y2="6"
                stroke-width="1"
                vector-effect="non-scaling-stroke"
                class="stroke-text/20"
              />
            </g>
          )}
        </Show>
        <rect
          x="0"
          y="0"
          width={clamped()}
          height="6"
          class={["transition-all duration-300 motion-reduce:transition-none", fill()]}
        />
      </svg>
    </div>
  );
}
