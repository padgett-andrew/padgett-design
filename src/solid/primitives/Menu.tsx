import { type JSX, Portal } from "@solidjs/web";
import { createEffect, createMemo, createSignal, createUniqueId, For, Show } from "solid-js";
import { Button, type ButtonSize, type ButtonVariant } from "./Button";

export interface MenuItem {
  readonly id: string;
  readonly label: string;
  readonly onSelect: () => void;
  readonly disabled?: boolean | undefined;
  readonly tone?: "default" | "danger" | undefined;
  /** Highlights the active selection with a subtle checkmark and `aria-current="true"`. */
  readonly selected?: boolean | undefined;
  /** Renders as `role="menuitemcheckbox"` with `aria-checked` state. */
  readonly checked?: boolean | undefined;
  /** Close menu on activation (default: `true`; set `false` for multi-select checkboxes). */
  readonly closeOnSelect?: boolean | undefined;
  readonly icon?: JSX.Element | undefined;
  /** Optional trailing metadata, count, or keyboard shortcut slot. */
  readonly trailing?: JSX.Element | undefined;
  /** Renders a hairline divider above this item. */
  readonly separatorBefore?: boolean | undefined;
}

export interface MenuProps {
  readonly items: readonly MenuItem[];
  /** Trigger button content (text, icon, or icon + label). */
  readonly trigger: JSX.Element;
  /** Accessible label for the trigger button (required for icon-only triggers). */
  readonly ariaLabel?: string | undefined;
  /** Accessible label for the popup menu (defaults to `ariaLabel`). */
  readonly menuLabel?: string | undefined;
  /** Horizontal alignment of the popup relative to the trigger (default: "end"). */
  readonly align?: "start" | "end" | undefined;
  readonly triggerVariant?: ButtonVariant | undefined;
  readonly triggerSize?: ButtonSize | undefined;
  readonly triggerShape?: "default" | "icon" | undefined;
  readonly triggerClass?: string | undefined;
  readonly menuClass?: string | undefined;
  readonly class?: string | undefined;
  readonly disabled?: boolean | undefined;
  /** Optional controlled open state. */
  readonly open?: boolean | undefined;
  readonly onOpenChange?: ((open: boolean) => void) | undefined;
}

const VIEWPORT_MARGIN_PX = 8;
const MENU_GAP_PX = 6;
const MENU_ITEM_SELECTOR =
  '[role="menuitem"]:not([disabled]), [role="menuitemcheckbox"]:not([disabled])';

function getEnabledMenuItems(menuEl: HTMLDivElement | undefined): HTMLButtonElement[] {
  if (!menuEl) return [];
  return Array.from(menuEl.querySelectorAll<HTMLButtonElement>(MENU_ITEM_SELECTOR));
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

function positionMenuPopup(
  triggerEl: HTMLButtonElement | undefined,
  menuEl: HTMLDivElement | undefined,
  align: "start" | "end"
): "top" | "bottom" {
  if (!triggerEl || !menuEl || typeof window === "undefined") return "bottom";
  const trig = triggerEl.getBoundingClientRect();
  const menuRect = menuEl.getBoundingClientRect();
  const menuW = menuRect.width || 180;
  const menuH = menuRect.height || 160;
  const vw = window.innerWidth || 1024;
  const vh = window.innerHeight || 768;

  const spaceBelow = vh - trig.bottom - VIEWPORT_MARGIN_PX;
  const spaceAbove = trig.top - VIEWPORT_MARGIN_PX;
  const placement: "top" | "bottom" =
    spaceBelow < menuH + MENU_GAP_PX && spaceAbove > spaceBelow ? "top" : "bottom";

  const rawTop = placement === "top" ? trig.top - menuH - MENU_GAP_PX : trig.bottom + MENU_GAP_PX;
  const clampedTop = Math.max(
    VIEWPORT_MARGIN_PX,
    Math.min(vh - menuH - VIEWPORT_MARGIN_PX, rawTop)
  );
  const rawLeft = align === "start" ? trig.left : trig.right - menuW;
  const clampedLeft = Math.max(
    VIEWPORT_MARGIN_PX,
    Math.min(vw - menuW - VIEWPORT_MARGIN_PX, rawLeft)
  );

  menuEl.style.top = `${Math.round(clampedTop)}px`;
  menuEl.style.left = `${Math.round(clampedLeft)}px`;
  return placement;
}

function MenuItemButton(props: {
  item: MenuItem | undefined;
  onActivate: (item: MenuItem) => void;
}) {
  const isDanger = () => props.item?.tone === "danger";
  const isCheckbox = () => typeof props.item?.checked === "boolean";
  return (
    <Show when={props.item}>
      {(item) => (
        <>
          <Show when={item().separatorBefore}>
            <div role="separator" class="my-1 h-px bg-border" />
          </Show>
          <button
            type="button"
            role={isCheckbox() ? "menuitemcheckbox" : "menuitem"}
            tabindex={-1}
            disabled={Boolean(item().disabled)}
            aria-disabled={item().disabled ? "true" : undefined}
            aria-checked={isCheckbox() ? (item().checked ? "true" : "false") : undefined}
            aria-current={!isCheckbox() && item().selected ? "true" : undefined}
            onClick={() => props.onActivate(item())}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                props.onActivate(item());
              }
            }}
            class={[
              "flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2.5 rounded-[var(--pd-radius-control)] px-3 py-2 text-left text-sm font-medium transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[36px] sm:py-1.5 sm:text-xs",
              isDanger()
                ? "text-rose hover:bg-rose-soft focus:bg-rose-soft"
                : "text-text hover:bg-surface-hover focus:bg-surface-hover",
            ]}
          >
            <span class="flex min-w-0 items-center gap-2">
              <Show when={isCheckbox()}>
                <span
                  aria-hidden="true"
                  class={[
                    "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors motion-reduce:transition-none",
                    item().checked
                      ? "border-accent-solid bg-accent-solid text-on-accent-solid"
                      : "border-border-strong bg-surface-sunken",
                  ]}
                >
                  <Show when={item().checked}>
                    <svg
                      viewBox="0 0 16 16"
                      class="h-3 w-3"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
                    </svg>
                  </Show>
                </span>
              </Show>
              <Show when={item().icon}>
                <span class="shrink-0" aria-hidden="true">
                  {item().icon}
                </span>
              </Show>
              <span class="truncate">{item().label}</span>
            </span>
            <span class="flex shrink-0 items-center gap-2">
              <Show when={item().trailing}>
                <span class="text-xs text-muted">{item().trailing}</span>
              </Show>
              <Show when={!isCheckbox() && item().selected}>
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
            </span>
          </button>
        </>
      )}
    </Show>
  );
}

/**
 * Accessible portaled WAI-ARIA Menu Button primitive (`role="menu"`, `menuitem`,
 * `menuitemcheckbox`) with viewport-edge flip positioning, trailing metadata slots,
 * Arrow/Home/End/typeahead navigation, and trigger focus restoration.
 */
export function Menu(props: MenuProps) {
  const menuId = createUniqueId();
  const triggerId = `${menuId}-trigger`;
  const [internalOpen, setInternalOpen] = createSignal(false);
  const [placement, setPlacement] = createSignal<"top" | "bottom">("bottom");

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
    if (item.closeOnSelect !== false) {
      closeAndRestoreFocus();
    }
    item.onSelect();
  };

  createEffect(
    () => ({ open: isOpen(), align: props.align ?? "end" }),
    ({ open, align }) => {
      if (!open || typeof document === "undefined") return;
      const focusTarget = pendingFocus;
      pendingFocus = "first";

      const syncPosition = () => {
        setPlacement(positionMenuPopup(triggerRef, menuRef, align));
      };
      syncPosition();

      const enabledItems = getEnabledMenuItems(menuRef);
      const initial =
        focusTarget === "last" ? enabledItems[enabledItems.length - 1] : enabledItems[0];
      initial?.focus();

      const onOutsidePointerDown = (e: PointerEvent) => {
        const target = e.target as Node | null;
        if (!containerRef?.contains(target) && !menuRef?.contains(target)) {
          setOpenState(false);
        }
      };
      document.addEventListener("pointerdown", onOutsidePointerDown, { capture: true });
      window.addEventListener("resize", syncPosition, { passive: true });
      window.addEventListener("scroll", syncPosition, { capture: true, passive: true });
      return () => {
        document.removeEventListener("pointerdown", onOutsidePointerDown, { capture: true });
        window.removeEventListener("resize", syncPosition);
        window.removeEventListener("scroll", syncPosition, { capture: true });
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

  const itemById = createMemo(() => {
    const map = new Map<string, MenuItem>();
    for (const item of props.items) map.set(item.id, item);
    return map;
  });
  const itemIds = createMemo(() => props.items.map((item) => item.id));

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
        class={[
          props.triggerShape === "icon"
            ? "h-11 w-11 rounded-full p-0 sm:h-9 sm:w-9 sm:p-0"
            : undefined,
          props.triggerClass,
        ]}
      >
        {props.trigger}
      </Button>

      <Show when={isOpen()}>
        <Portal>
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            data-placement={placement()}
            aria-label={props.menuLabel ?? props.ariaLabel}
            aria-labelledby={props.menuLabel || props.ariaLabel ? undefined : triggerId}
            onKeyDown={handleMenuKeyDown}
            class={[
              "fixed z-50 min-w-[12rem] rounded-[var(--pd-radius-tile)] border border-border-strong bg-surface-raised p-1.5 shadow-card-hover animate-fade-slide-in",
              props.menuClass,
            ]}
          >
            <For each={itemIds()}>
              {(id) => <MenuItemButton item={itemById().get(id)} onActivate={activateItem} />}
            </For>
          </div>
        </Portal>
      </Show>
    </div>
  );
}
