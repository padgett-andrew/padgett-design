import { createUniqueId, For, type ParentProps, Show } from "solid-js";

export interface TabItem<T extends string> {
  readonly value: T;
  readonly label: string;
  readonly badge?: number | undefined;
  readonly disabled?: boolean | undefined;
}

export interface TabsProps<T extends string> {
  readonly items: readonly TabItem<T>[];
  readonly value: T;
  readonly onChange: (value: T) => void;
  readonly variant?: "underline" | "pill" | undefined;
  readonly ariaLabel?: string | undefined;
  readonly idPrefix?: string | undefined;
  readonly class?: string | undefined;
}

function findNextEnabledTab<T extends string>(
  items: readonly TabItem<T>[],
  fromIdx: number,
  step: 1 | -1
): number {
  const count = items.length;
  for (let offset = 1; offset <= count; offset += 1) {
    const idx = (fromIdx + offset * step + count) % count;
    if (!items[idx]?.disabled) return idx;
  }
  return fromIdx;
}

function findLastEnabledTab<T extends string>(items: readonly TabItem<T>[]): number {
  for (let i = items.length - 1; i >= 0; i -= 1) {
    if (!items[i]?.disabled) return i;
  }
  return -1;
}

function resolveTabKeyIndex<T extends string>(
  key: string,
  items: readonly TabItem<T>[],
  idx: number
): number | null {
  if (key === "ArrowRight") return findNextEnabledTab(items, idx, 1);
  if (key === "ArrowLeft") return findNextEnabledTab(items, idx, -1);
  if (key === "Home") return items.findIndex((i) => !i.disabled);
  if (key === "End") return findLastEnabledTab(items);
  return null;
}

/**
 * Accessible WAI-ARIA `tablist` primitive supporting roving tabindex,
 * ArrowLeft/ArrowRight/Home/End navigation, disabled tabs, and underline/pill variants.
 */
export function Tabs<T extends string>(props: TabsProps<T>) {
  const autoPrefix = createUniqueId();
  let listRef: HTMLDivElement | undefined;
  const prefix = () => props.idPrefix ?? autoPrefix;
  const variant = () => props.variant ?? "underline";

  const handleKeyDown = (e: KeyboardEvent, idx: number) => {
    const items = props.items;
    if (items.length < 2) return;
    const nextIdx = resolveTabKeyIndex(e.key, items, idx);
    if (nextIdx === null || nextIdx < 0) return;
    e.preventDefault();
    const nextItem = items[nextIdx];
    if (!nextItem || nextItem.disabled) return;
    props.onChange(nextItem.value);
    listRef?.querySelectorAll<HTMLButtonElement>('[role="tab"]')?.[nextIdx]?.focus();
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={props.ariaLabel}
      class={[
        variant() === "underline"
          ? "flex items-center gap-1 overflow-x-auto border-b border-border"
          : "inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-[var(--pd-radius-control)] bg-surface-sunken p-1",
        props.class,
      ]}
    >
      <For each={props.items}>
        {(item, idx) => {
          const active = () => props.value === item.value;
          return (
            <button
              id={`${prefix()}-tab-${item.value}`}
              type="button"
              role="tab"
              disabled={Boolean(item.disabled)}
              aria-selected={active() ? "true" : "false"}
              aria-controls={`${prefix()}-panel-${item.value}`}
              tabindex={active() ? 0 : -1}
              onClick={() => {
                if (!item.disabled) props.onChange(item.value);
              }}
              onKeyDown={(e) => handleKeyDown(e, idx())}
              class={[
                "inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap px-3 text-xs font-semibold transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[36px] sm:min-w-0",
                variant() === "underline"
                  ? active()
                    ? "-mb-px border-b-2 border-accent-solid text-text"
                    : "-mb-px border-b-2 border-transparent text-muted hover:text-text-secondary"
                  : active()
                    ? "rounded-[calc(var(--pd-radius-control)-2px)] bg-surface-raised text-text shadow-raised"
                    : "rounded-[calc(var(--pd-radius-control)-2px)] text-muted hover:text-text-secondary",
              ]}
            >
              <span>{item.label}</span>
              <Show when={typeof item.badge === "number" && item.badge > 0}>
                <span class="num rounded-full bg-accent-soft px-1.5 py-0.5 text-xs font-semibold text-accent-bright">
                  {item.badge}
                </span>
              </Show>
            </button>
          );
        }}
      </For>
    </div>
  );
}

export interface TabPanelProps<T extends string> extends ParentProps {
  readonly value: T;
  readonly activeValue: T;
  readonly idPrefix?: string | undefined;
  readonly class?: string | undefined;
}

export function TabPanel<T extends string>(props: TabPanelProps<T>) {
  const prefix = () => props.idPrefix ?? "";
  return (
    <Show when={props.value === props.activeValue}>
      <div
        id={prefix() ? `${prefix()}-panel-${props.value}` : undefined}
        role="tabpanel"
        aria-labelledby={prefix() ? `${prefix()}-tab-${props.value}` : undefined}
        tabindex={0}
        class={[
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
          props.class,
        ]}
      >
        {props.children}
      </div>
    </Show>
  );
}
