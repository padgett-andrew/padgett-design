import { createSignal, createUniqueId, type ParentProps, Show } from "solid-js";

export interface DisclosureProps extends ParentProps {
  readonly title: string;
  readonly summary?: string | undefined;
  readonly defaultOpen?: boolean | undefined;
  readonly open?: boolean | undefined;
  readonly onOpenChange?: ((open: boolean) => void) | undefined;
  readonly class?: string | undefined;
}

/**
 * Accessible collapsible disclosure container replacing hand-rolled `<details>`
 * blocks with consistent >=44px touch targets and smooth chevron rotation.
 */
export function Disclosure(props: DisclosureProps) {
  const panelId = createUniqueId();
  const [internalOpen, setInternalOpen] = createSignal(Boolean(props.defaultOpen));

  const isOpen = () => (props.open !== undefined ? props.open : internalOpen());

  const toggle = () => {
    const next = !isOpen();
    if (props.open === undefined) setInternalOpen(next);
    props.onOpenChange?.(next);
  };

  return (
    <div class={["rounded-[var(--pd-radius-tile)] bg-surface-calm", props.class]}>
      <button
        type="button"
        aria-expanded={isOpen() ? "true" : "false"}
        aria-controls={panelId}
        onClick={toggle}
        class="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-3 rounded-[var(--pd-radius-tile)] px-4 py-2.5 text-left text-sm font-semibold text-text transition-colors motion-reduce:transition-none hover:bg-surface-hover/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <span class="min-w-0 truncate">{props.title}</span>
        <span class="flex shrink-0 items-center gap-2 text-xs font-medium text-muted">
          <Show when={props.summary}>
            <span>{props.summary}</span>
          </Show>
          <svg
            viewBox="0 0 20 20"
            class={[
              "h-4 w-4 shrink-0 transition-transform duration-200 ease-[var(--pd-ease-out)] motion-reduce:transition-none",
              isOpen() ? "rotate-180" : "rotate-0",
            ]}
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m5.5 7.5 4.5 5 4.5-5" />
          </svg>
        </span>
      </button>
      <Show when={isOpen()}>
        <div id={panelId} class="border-t border-border px-4 py-3 text-sm text-text-secondary">
          {props.children}
        </div>
      </Show>
    </div>
  );
}
