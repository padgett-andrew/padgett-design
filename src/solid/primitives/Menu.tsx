import type { JSX } from "@solidjs/web";
import { createEffect, createSignal, createUniqueId, For, Show } from "solid-js";
import { Button, type ButtonSize, type ButtonVariant } from "./Button";

export interface MenuItem {
  id: string;
  label: string;
  onSelect: () => void;
  disabled?: boolean | undefined;
  tone?: "default" | "danger" | undefined;
  /** Highlights the active selection with a subtle checkmark and `aria-current="true"`. */
  selected?: boolean | undefined;
  icon?: JSX.Element | undefined;
  /** Renders a hairline divider above this item. */
  separatorBefore?: boolean | undefined;
}

export interface MenuProps {
  items: readonly MenuItem[];
  /** Trigger button content (text, icon, or icon + label). */
  trigger: JSX.Element;
  /** Accessible label for the trigger button (required for icon-only triggers). */
  ariaLabel?: string | undefined;
  /** Accessible label for the popup menu (defaults to `ariaLabel`). */
  menuLabel?: string | undefined;
  /** Horizontal alignment of the popup relative to the trigger (default: "end"). */
  align?: "start" | "end" | undefined;
  triggerVariant?: ButtonVariant | undefined;
  triggerSize?: ButtonSize | undefined;
  triggerClass?: string | undefined;
  menuClass?: string | undefined;
  class?: string | undefined;
  disabled?: boolean | undefined;
  /** Optional controlled open state. */
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
}

function getEnabledMenuItems(menuEl: HTMLDivElement | undefined): HTMLButtonElement[] {
  if (!menuEl) return [];
  return Array.from(
    menuEl.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not([disabled])')
  );
}

function findNextTypeaheadItem(
  items: readonly HTMLButtonElement[],
  currentIdx: number,
  char: string
): HTMLButtonElement | undefined {
  if (items.length === 0) return undefined;
  const needle = char.toLowerCase();
  const start = currentIdx >= 0 ? (currentIdx + 1) % items.length : 0;
  for (let offset = 0; offset < items.length; offset += 1) {
    const candidate = items[(start + offset) % items.length]!;
    if (candidate.textContent?.trim().toLowerCase().startsWith(needle)) {
      return candidate;
    }
  }
  return undefined;
}

function resolveMenuNavigationTarget(
  key: string,
  items: readonly HTMLButtonElement[],
  currentIdx: number
): HTMLButtonElement | undefined {
  if (items.length === 0) return undefined;
  if (key === "ArrowDown") {
    return items[currentIdx < 0 ? 0 : (currentIdx + 1) % items.length];
  }
  if (key === "ArrowUp") {
    return items[
      currentIdx < 0 ? items.length - 1 : (currentIdx - 1 + items.length) % items.length
    ];
  }
  if (key === "Home") return items[0];
  if (key === "End") return items[items.length - 1];
  return undefined;
}

function MenuItemButton(props: { item: MenuItem; onActivate: (item: MenuItem) => void }) {
  const isDanger = () => props.item.tone === "danger";
  return (
    <>
      <Show when={props.item.separatorBefore}>
        <div role="separator" class="my-1 h-px bg-border" />
      </Show>
      <button
        type="button"
        role="menuitem"
        tabindex={-1}
        disabled={Boolean(props.item.disabled)}
        aria-disabled={props.item.disabled ? "true" : undefined}
        aria-current={props.item.selected ? "true" : undefined}
        onClick={() => props.onActivate(props.item)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            props.onActivate(props.item);
          }
        }}
        class={[
          "flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2.5 rounded-[var(--pd-radius-sm)] px-3 py-2 text-left text-sm font-medium transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[36px] sm:py-1.5 sm:text-xs",
          isDanger()
            ? "text-rose hover:bg-rose-soft focus:bg-rose-soft"
            : "text-text hover:bg-surface-hover focus:bg-surface-hover",
        ]}
      >
        <span class="flex min-w-0 items-center gap-2">
          <Show when={props.item.icon}>
            <span class="shrink-0" aria-hidden="true">
              {props.item.icon}
            </span>
          </Show>
          <span class="truncate">{props.item.label}</span>
        </span>
        <Show when={props.item.selected}>
          <svg
            viewBox="0 0 20 20"
            class="h-4 w-4 shrink-0 text-accent"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M4.5 10.5 8 14l7.5-8" />
          </svg>
        </Show>
      </button>
    </>
  );
}

/**
 * Accessible WAI-ARIA Menu Button primitive (`role="menu"` / `role="menuitem"`).
 * Supports ArrowDown/ArrowUp/Home/End/typeahead navigation, Escape & outside-click
 * dismissal, initial item focus, trigger focus restoration, and >=44px mobile targets.
 */
export function Menu(props: MenuProps) {
  const menuId = createUniqueId();
  const triggerId = `${menuId}-trigger`;
  const [internalOpen, setInternalOpen] = createSignal(false);

  let containerRef: HTMLDivElement | undefined;
  let triggerRef: HTMLButtonElement | undefined;
  let menuRef: HTMLDivElement | undefined;
  let pendingFocus: "first" | "last" = "first";

  const isOpen = () => (props.open !== undefined ? props.open : internalOpen());

  const setOpenState = (next: boolean) => {
    if (props.open === undefined) setInternalOpen(next);
    props.onOpenChange?.(next);
  };

  const openMenu = (focusTarget: "first" | "last") => {
    if (props.disabled) return;
    pendingFocus = focusTarget;
    setOpenState(true);
  };

  const closeAndRestoreFocus = () => {
    setOpenState(false);
    if (triggerRef?.isConnected) {
      triggerRef.focus();
    }
  };

  const activateItem = (item: MenuItem) => {
    if (item.disabled) return;
    closeAndRestoreFocus();
    item.onSelect();
  };

  createEffect(
    () => isOpen(),
    (open) => {
      if (!open || typeof document === "undefined") return;
      const focusTarget = pendingFocus;
      pendingFocus = "first";

      const enabledItems = getEnabledMenuItems(menuRef);
      const initial =
        focusTarget === "last" ? enabledItems[enabledItems.length - 1] : enabledItems[0];
      initial?.focus();

      const onOutsidePointerDown = (e: PointerEvent) => {
        if (!containerRef?.contains(e.target as Node)) {
          setOpenState(false);
        }
      };
      document.addEventListener("pointerdown", onOutsidePointerDown, { capture: true });
      return () => {
        document.removeEventListener("pointerdown", onOutsidePointerDown, { capture: true });
      };
    }
  );

  const handleTriggerKeyDown = (e: KeyboardEvent) => {
    if (props.disabled) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      openMenu("first");
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      openMenu("last");
      return;
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (isOpen()) closeAndRestoreFocus();
      else openMenu("first");
      return;
    }
    if (e.key === "Escape" && isOpen()) {
      e.preventDefault();
      e.stopPropagation();
      closeAndRestoreFocus();
    }
  };

  const handleMenuKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      closeAndRestoreFocus();
      return;
    }
    if (e.key === "Tab") {
      closeAndRestoreFocus();
      return;
    }

    const enabled = getEnabledMenuItems(menuRef);
    const active =
      document.activeElement instanceof HTMLButtonElement ? document.activeElement : null;
    const currentIdx = active ? enabled.indexOf(active) : -1;

    const navTarget = resolveMenuNavigationTarget(e.key, enabled, currentIdx);
    if (navTarget) {
      e.preventDefault();
      navTarget.focus();
      return;
    }

    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const match = findNextTypeaheadItem(enabled, currentIdx, e.key);
      if (match) {
        e.preventDefault();
        match.focus();
      }
    }
  };

  return (
    <div ref={containerRef} class={["relative inline-block", props.class]}>
      <Button
        ref={triggerRef}
        id={triggerId}
        variant={props.triggerVariant ?? "secondary"}
        size={props.triggerSize ?? "sm"}
        disabled={props.disabled}
        aria-label={props.ariaLabel}
        aria-haspopup="menu"
        aria-expanded={isOpen() ? "true" : "false"}
        aria-controls={isOpen() ? menuId : undefined}
        onClick={() => {
          if (isOpen()) closeAndRestoreFocus();
          else openMenu("first");
        }}
        onKeyDown={handleTriggerKeyDown}
        class={props.triggerClass}
      >
        {props.trigger}
      </Button>

      <Show when={isOpen()}>
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label={props.menuLabel ?? props.ariaLabel}
          aria-labelledby={props.menuLabel || props.ariaLabel ? undefined : triggerId}
          onKeyDown={handleMenuKeyDown}
          class={[
            "absolute top-full z-40 mt-1.5 min-w-[11rem] rounded-xl border border-border-strong bg-surface-elevated p-1.5 shadow-card-hover animate-fade-slide-in",
            props.align === "start" ? "left-0" : "right-0",
            props.menuClass,
          ]}
        >
          <For each={props.items}>
            {(item) => <MenuItemButton item={item} onActivate={activateItem} />}
          </For>
        </div>
      </Show>
    </div>
  );
}
