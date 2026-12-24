import { type JSX, Portal } from "@solidjs/web";
import { createEffect, createSignal, createUniqueId, type ParentProps, Show } from "solid-js";

export interface TooltipProps extends ParentProps {
  readonly content: JSX.Element | string;
  readonly placement?: "top" | "bottom" | undefined;
  readonly class?: string | undefined;
}

const VIEWPORT_PADDING_PX = 8;
const TOOLTIP_GAP_PX = 6;

function positionTooltip(
  triggerEl: HTMLSpanElement | undefined,
  tipEl: HTMLDivElement | undefined,
  preferred: "top" | "bottom"
): "top" | "bottom" {
  if (!triggerEl || !tipEl || typeof window === "undefined") return preferred;
  const trig = triggerEl.getBoundingClientRect();
  const tip = tipEl.getBoundingClientRect();
  const tipW = tip.width || 160;
  const tipH = tip.height || 32;
  const vw = window.innerWidth || 1024;
  const vh = window.innerHeight || 768;

  let actual = preferred;
  if (preferred === "top" && trig.top - tipH - TOOLTIP_GAP_PX < VIEWPORT_PADDING_PX) {
    actual = "bottom";
  } else if (
    preferred === "bottom" &&
    trig.bottom + tipH + TOOLTIP_GAP_PX > vh - VIEWPORT_PADDING_PX
  ) {
    actual = "top";
  }

  const rawTop = actual === "top" ? trig.top - tipH - TOOLTIP_GAP_PX : trig.bottom + TOOLTIP_GAP_PX;
  const rawLeft = trig.left + trig.width / 2 - tipW / 2;
  const top = Math.max(VIEWPORT_PADDING_PX, Math.min(vh - tipH - VIEWPORT_PADDING_PX, rawTop));
  const left = Math.max(VIEWPORT_PADDING_PX, Math.min(vw - tipW - VIEWPORT_PADDING_PX, rawLeft));

  tipEl.style.top = `${Math.round(top)}px`;
  tipEl.style.left = `${Math.round(left)}px`;
  return actual;
}

/**
 * Accessible portaled hover/focus tooltip (`role="tooltip"`, Escape dismissal,
 * viewport-edge collision flipping) for contextual explanations and info hints.
 */
export function Tooltip(props: TooltipProps) {
  const tipId = createUniqueId();
  const [open, setOpen] = createSignal(false);
  const [wrapperEl, setWrapperEl] = createSignal<HTMLSpanElement | null>(null);
  const [resolvedPlacement, setResolvedPlacement] = createSignal<"top" | "bottom">("top");
  let tipRef: HTMLDivElement | undefined;

  createEffect(
    () => wrapperEl(),
    (node) => {
      if (!node) return;
      const show = () => setOpen(true);
      const hide = () => setOpen(false);
      node.addEventListener("mouseenter", show);
      node.addEventListener("mouseleave", hide);
      node.addEventListener("focusin", show);
      node.addEventListener("focusout", hide);
      return () => {
        node.removeEventListener("mouseenter", show);
        node.removeEventListener("mouseleave", hide);
        node.removeEventListener("focusin", show);
        node.removeEventListener("focusout", hide);
      };
    }
  );

  createEffect(
    () => ({ isOpen: open(), preferred: props.placement ?? "top", wrapper: wrapperEl() }),
    ({ isOpen, preferred, wrapper }) => {
      if (!isOpen || typeof document === "undefined") return;
      const sync = () =>
        setResolvedPlacement(positionTooltip(wrapper ?? undefined, tipRef, preferred));
      sync();
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") setOpen(false);
      };
      document.addEventListener("keydown", onKeyDown);
      window.addEventListener("scroll", sync, { capture: true, passive: true });
      window.addEventListener("resize", sync, { passive: true });
      return () => {
        document.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("scroll", sync, { capture: true });
        window.removeEventListener("resize", sync);
      };
    }
  );

  return (
    <span
      ref={setWrapperEl}
      aria-describedby={open() ? tipId : undefined}
      class={["inline-flex items-center", props.class]}
    >
      {props.children}
      <Show when={open()}>
        <Portal>
          <div
            ref={tipRef}
            id={tipId}
            role="tooltip"
            data-placement={resolvedPlacement()}
            class="pointer-events-none fixed z-50 max-w-xs rounded-[var(--pd-radius-control)] border border-border-strong bg-surface-raised px-2.5 py-1.5 text-xs leading-snug text-text shadow-card-hover animate-fade-slide-in"
          >
            {props.content}
          </div>
        </Portal>
      </Show>
    </span>
  );
}
