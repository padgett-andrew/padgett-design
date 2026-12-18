import { Show } from "solid-js";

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

export function ProgressBar(props: {
  pct: number;
  tone?: ProgressBarTone;
  bandRange?: [number, number];
  class?: string;
  "aria-label"?: string;
}) {
  const fill = () => FILL_BY_TONE[props.tone ?? "accent"];
  const clamped = () => Math.max(0, Math.min(100, props.pct));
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
        <Show when={props.bandRange}>
          {(range) => {
            const start = () => Math.max(0, Math.min(100, range()[0]));
            const end = () => Math.max(start(), Math.min(100, range()[1]));
            return (
              <g>
                <rect
                  x={start()}
                  y="0"
                  width={end() - start()}
                  height="6"
                  class="fill-text/[0.08]"
                />
                <line
                  x1={start()}
                  y1="0"
                  x2={start()}
                  y2="6"
                  stroke-width="0.5"
                  class="stroke-text/20"
                />
                <line
                  x1={end()}
                  y1="0"
                  x2={end()}
                  y2="6"
                  stroke-width="0.5"
                  class="stroke-text/20"
                />
              </g>
            );
          }}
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
