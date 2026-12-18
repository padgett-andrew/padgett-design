import { For, Show } from "solid-js";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  badge?: number;
}

export function SegmentedControl<T extends string>(props: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  class?: string | undefined;
  ariaLabel?: string | undefined;
}) {
  return (
    <div
      role="group"
      aria-label={props.ariaLabel}
      class={[
        "inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full bg-surface-calm p-1",
        props.class,
      ]}
    >
      <For each={props.options}>
        {(opt) => {
          const active = () => props.value === opt.value;
          return (
            <button
              type="button"
              onClick={() => props.onChange(opt.value)}
              aria-pressed={active() ? "true" : "false"}
              class={[
                "inline-flex min-h-[44px] min-w-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 sm:min-h-[34px] sm:min-w-0 sm:px-3",
                active()
                  ? "bg-surface-elevated text-text shadow-sm ring-1 ring-border"
                  : "text-muted hover:text-text-secondary",
              ]}
            >
              <span>{opt.label}</span>
              <Show when={typeof opt.badge === "number" && opt.badge > 0}>
                <span class="num rounded-full bg-accent-soft px-1.5 py-0.2 text-[10px] font-semibold text-accent-bright">
                  {opt.badge}
                </span>
              </Show>
            </button>
          );
        }}
      </For>
    </div>
  );
}
