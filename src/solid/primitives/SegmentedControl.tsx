import { For, Show } from "solid-js";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  badge?: number | undefined;
}

export function SegmentedControl<T extends string>(props: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  class?: string | undefined;
  ariaLabel?: string | undefined;
}) {
  let groupRef: HTMLDivElement | undefined;

  const handleKeyDown = (e: KeyboardEvent, idx: number) => {
    const count = props.options.length;
    if (count < 2) return;
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % count;
    else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + count) % count;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = count - 1;
    if (nextIdx === null) return;
    e.preventDefault();
    const nextOpt = props.options[nextIdx];
    if (!nextOpt) return;
    props.onChange(nextOpt.value);
    const buttons = groupRef?.querySelectorAll<HTMLButtonElement>("button");
    buttons?.[nextIdx]?.focus();
  };

  return (
    <div
      ref={groupRef}
      role="group"
      aria-label={props.ariaLabel}
      class={[
        "inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full bg-surface-calm p-1",
        props.class,
      ]}
    >
      <For each={props.options}>
        {(opt, idx) => {
          const active = () => props.value === opt.value;
          return (
            <button
              type="button"
              onClick={() => props.onChange(opt.value)}
              onKeyDown={(e) => handleKeyDown(e, idx())}
              aria-pressed={active() ? "true" : "false"}
              class={[
                "inline-flex min-h-[44px] min-w-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-semibold transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:min-h-[34px] sm:min-w-0 sm:px-3",
                active()
                  ? "bg-surface-elevated text-text shadow-sm ring-1 ring-border"
                  : "text-muted hover:text-text-secondary",
              ]}
            >
              <span>{opt.label}</span>
              <Show when={typeof opt.badge === "number" && opt.badge > 0}>
                <span class="num rounded-full bg-accent-soft px-1.5 py-0.5 text-xs font-semibold text-accent-bright">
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
