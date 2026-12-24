import { createEffect, createSignal, Show } from "solid-js";

export type ToastVariant = "default" | "info" | "success" | "error";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  variant?: ToastVariant | undefined;
  action?: ToastAction | undefined;
  durationMs?: number | undefined;
}

export interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
  action?: ToastAction | undefined;
  durationMs?: number | undefined;
  exiting?: boolean | undefined;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return Boolean(window.matchMedia("(prefers-reduced-motion: reduce)")?.matches);
}

function getToastTone(variant: ToastVariant): string {
  if (variant === "success") {
    return "border-sage-solid/35 bg-toast-success-bg text-sage-bright";
  }
  if (variant === "error") {
    return "border-rose-solid/35 bg-toast-error-bg text-rose";
  }
  if (variant === "info") {
    return "border-blue-solid/35 bg-surface-raised/95 text-blue-bright";
  }
  return "border-border-strong bg-surface-raised/95 text-text";
}

export function ToastCard(props: {
  toast: ToastItem | undefined;
  onDismiss: (id: number) => void;
  onPause: (id: number) => void;
  onResume: (id: number, durationMs?: number) => void;
}) {
  const [cardEl, setCardEl] = createSignal<HTMLDivElement | null>(null);
  const [dragX, setDragX] = createSignal(0);
  const [dragging, setDragging] = createSignal(false);
  let touchStartX: number | null = null;
  let touchStartY: number | null = null;

  const resetTouch = () => {
    touchStartX = null;
    touchStartY = null;
    setDragging(false);
    setDragX(0);
  };

  createEffect(
    () => ({ node: cardEl(), dx: dragX() }),
    ({ node, dx }) => {
      if (!node) return;
      if (dx !== 0) {
        node.style.transform = `translateX(${Math.round(dx)}px)`;
        node.style.opacity = String(Math.max(0.25, 1 - Math.abs(dx) / 180));
      } else {
        node.style.removeProperty("transform");
        node.style.removeProperty("opacity");
        if (!node.getAttribute("style")?.trim()) node.removeAttribute("style");
      }
    }
  );

  createEffect(
    () => cardEl(),
    (node) => {
      if (!node) return;
      let isHovered = false;
      let isFocused = false;

      const pauseCurrent = () => {
        const current = props.toast;
        if (current) props.onPause(current.id);
      };
      const resumeIfIdle = () => {
        if (isHovered || isFocused) return;
        const current = props.toast;
        if (current) props.onResume(current.id, current.durationMs);
      };

      const onMouseEnter = () => {
        isHovered = true;
        pauseCurrent();
      };
      const onMouseLeave = () => {
        isHovered = false;
        resumeIfIdle();
      };
      const onFocusIn = () => {
        isFocused = true;
        pauseCurrent();
      };
      const onFocusOut = (e: FocusEvent) => {
        if (!node.contains(e.relatedTarget as Node | null)) {
          isFocused = false;
          resumeIfIdle();
        }
      };

      node.addEventListener("mouseenter", onMouseEnter);
      node.addEventListener("mouseleave", onMouseLeave);
      node.addEventListener("focusin", onFocusIn);
      node.addEventListener("focusout", onFocusOut);
      return () => {
        isHovered = false;
        isFocused = false;
        node.removeEventListener("mouseenter", onMouseEnter);
        node.removeEventListener("mouseleave", onMouseLeave);
        node.removeEventListener("focusin", onFocusIn);
        node.removeEventListener("focusout", onFocusOut);
      };
    }
  );

  return (
    <Show when={props.toast}>
      {(toast) => (
        <div
          ref={setCardEl}
          aria-atomic="true"
          data-toast-item=""
          data-exiting={toast().exiting ? "true" : undefined}
          onTouchStart={(e) => {
            if (e.touches.length !== 1) {
              resetTouch();
              return;
            }
            touchStartX = e.touches[0]?.clientX ?? null;
            touchStartY = e.touches[0]?.clientY ?? null;
            setDragging(true);
          }}
          onTouchMove={(e) => {
            if (touchStartX === null || touchStartY === null) return;
            const touch = e.touches[0];
            if (!touch) return;
            const dx = touch.clientX - touchStartX;
            const dy = touch.clientY - touchStartY;
            if (Math.abs(dx) > Math.abs(dy)) setDragX(dx);
          }}
          onTouchCancel={resetTouch}
          onTouchEnd={(e) => {
            if (touchStartX === null || touchStartY === null) return;
            const touch = e.changedTouches[0];
            if (!touch) {
              resetTouch();
              return;
            }
            const dx = touch.clientX - touchStartX;
            const dy = touch.clientY - touchStartY;
            resetTouch();
            if (Math.abs(dx) >= 56 && Math.abs(dy) < 36 && Math.abs(dx) > Math.abs(dy) * 1.5) {
              props.onDismiss(toast().id);
            }
          }}
          class={[
            "pointer-events-auto relative flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[var(--pd-radius-card)] border py-1.5 pl-4 pr-2 text-left text-xs font-semibold shadow-card-hover backdrop-blur-md",
            dragging() ? "transition-none" : "transition motion-reduce:transition-none",
            toast().exiting ? "animate-toast-out" : "animate-toast-in",
            getToastTone(toast().variant),
          ]}
        >
          <span class="min-w-0 flex-1 py-1 leading-snug">{toast().message}</span>
          <div class="flex shrink-0 items-center gap-1">
            <Show when={toast().action}>
              {(action) => (
                <button
                  type="button"
                  onClick={() => {
                    action().onClick();
                    props.onDismiss(toast().id);
                  }}
                  class="relative z-10 inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--pd-radius-control)] px-2.5 py-1.5 text-xs font-bold underline decoration-current/60 underline-offset-2 transition motion-reduce:transition-none hover:bg-current/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:min-h-[34px] sm:min-w-0"
                >
                  {action().label}
                </button>
              )}
            </Show>
            <button
              type="button"
              onClick={() => props.onDismiss(toast().id)}
              aria-label={`Dismiss notification: ${toast().message}`}
              class="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[var(--pd-radius-control)] opacity-80 transition motion-reduce:transition-none after:absolute after:inset-0 after:content-[''] hover:bg-current/10 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:h-9 sm:w-9"
            >
              <svg
                viewBox="0 0 20 20"
                class="h-3.5 w-3.5 shrink-0"
                fill="none"
                stroke="currentColor"
                stroke-width="1.75"
                stroke-linecap="round"
                aria-hidden="true"
              >
                <path d="M5 5l10 10M15 5 5 15" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </Show>
  );
}
