import { createEffect, createSignal, For, Show } from "solid-js";

export interface SegmentedOption<T extends string> {
  readonly value: T;
  readonly label: string;
  readonly badge?: number | undefined;
}

/**
 * Accessible radiogroup segmented control on a recessed `surface-sunken` track
 * with a crisp elevated `surface-raised` sliding thumb indicator.
 */
export function SegmentedControl<T extends string>(props: {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  class?: string | undefined;
  ariaLabel?: string | undefined;
}) {
  const [groupEl, setGroupEl] = createSignal<HTMLDivElement | null>(null);
  let thumbRef: HTMLSpanElement | undefined;
  const [thumbReady, setThumbReady] = createSignal(false);

  const activeIndex = () => {
    const idx = props.options.findIndex((o) => o.value === props.value);
    return Math.max(idx, 0);
  };

  const syncThumb = (root: HTMLDivElement, idx: number) => {
    const thumb = thumbRef;
    if (!thumb) return;
    const radios = root.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    const activeBtn = radios[idx];
    if (!activeBtn || activeBtn.offsetWidth <= 0) {
      setThumbReady(false);
      return;
    }
    thumb.style.width = `${activeBtn.offsetWidth}px`;
    thumb.style.transform = `translateX(${activeBtn.offsetLeft - 4}px)`;
    setThumbReady(true);
  };

  createEffect(
    () => ({ root: groupEl(), idx: activeIndex(), len: props.options.length }),
    ({ root, idx }) => {
      if (!root) return;
      syncThumb(root, idx);
      if (typeof ResizeObserver === "undefined") return;
      const ro = new ResizeObserver(() => syncThumb(root, idx));
      ro.observe(root);
      return () => ro.disconnect();
    }
  );

  const handleKeyDown = (e: KeyboardEvent, idx: number) => {
    const count = props.options.length;
    if (count < 2) return;
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") nextIdx = (idx + 1) % count;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") nextIdx = (idx - 1 + count) % count;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = count - 1;
    if (nextIdx === null) return;
    e.preventDefault();
    const nextOpt = props.options[nextIdx];
    if (!nextOpt) return;
    props.onChange(nextOpt.value);
    const radios = groupEl()?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    radios?.[nextIdx]?.focus();
  };

  return (
    <div
      ref={setGroupEl}
      role="radiogroup"
      aria-label={props.ariaLabel}
      class={[
        "relative inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-border bg-surface-sunken p-1",
        props.class,
      ]}
    >
      <span
        ref={thumbRef}
        aria-hidden="true"
        data-segmented-thumb=""
        class={[
          "pointer-events-none absolute top-1 bottom-1 left-1 rounded-full bg-surface-raised shadow-raised ring-1 ring-border transition-[transform,width] duration-200 ease-[var(--pd-ease-out)] motion-reduce:transition-none",
          thumbReady() ? "opacity-100" : "opacity-0",
        ]}
      />
      <For each={props.options}>
        {(opt, idx) => {
          const active = () => props.value === opt.value;
          const isFocusable = () => idx() === activeIndex();
          return (
            <button
              type="button"
              role="radio"
              tabindex={isFocusable() ? 0 : -1}
              onClick={() => props.onChange(opt.value)}
              onKeyDown={(e) => handleKeyDown(e, idx())}
              aria-checked={active() ? "true" : "false"}
              class={[
                "relative z-10 inline-flex min-h-[44px] min-w-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-semibold transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:min-h-[34px] sm:min-w-0 sm:px-3",
                active()
                  ? thumbReady()
                    ? "text-text"
                    : "bg-surface-raised text-text shadow-raised ring-1 ring-border"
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
