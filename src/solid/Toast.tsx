import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  For,
  type ParentProps,
  Show,
  useContext,
} from "solid-js";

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
}

export interface ToastContextValue {
  show: (
    message: string,
    variantOrOptions?: ToastVariant | ToastOptions,
    options?: Omit<ToastOptions, "variant">
  ) => void;
  info: (message: string, options?: Omit<ToastOptions, "variant">) => void;
  success: (message: string, options?: Omit<ToastOptions, "variant">) => void;
  error: (message: string, options?: Omit<ToastOptions, "variant">) => void;
  dismiss: (id: number) => void;
}

const DEFAULT_DURATION_MS = 4000;
const DEFAULT_MAX_TOASTS = 4;

const ToastContext = createContext<ToastContextValue | null>(null);

function getToastTone(variant: ToastVariant): string {
  if (variant === "success") {
    return "border-sage/40 bg-toast-success-bg text-sage-bright";
  }
  if (variant === "error") {
    return "border-rose/40 bg-toast-error-bg text-rose";
  }
  if (variant === "info") {
    return "border-blue/40 bg-surface-elevated/95 text-blue-bright";
  }
  return "border-border-strong bg-surface-elevated/95 text-text";
}

function resolveShowOptions(
  variantOrOptions?: ToastVariant | ToastOptions,
  options?: Omit<ToastOptions, "variant">
): {
  variant: ToastVariant;
  action: ToastAction | undefined;
  durationMs: number | undefined;
} {
  if (typeof variantOrOptions === "object" && variantOrOptions !== null) {
    return {
      variant: variantOrOptions.variant ?? "default",
      action: variantOrOptions.action,
      durationMs: variantOrOptions.durationMs,
    };
  }
  return {
    variant: variantOrOptions ?? "default",
    action: options?.action,
    durationMs: options?.durationMs,
  };
}

function ToastCard(props: {
  toast: ToastItem | undefined;
  onDismiss: (id: number) => void;
  onPause: (id: number) => void;
  onResume: (id: number, durationMs?: number) => void;
}) {
  const [cardEl, setCardEl] = createSignal<HTMLDivElement | null>(null);
  let touchStartX: number | null = null;
  let touchStartY: number | null = null;
  const resetTouch = () => {
    touchStartX = null;
    touchStartY = null;
  };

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
          onTouchStart={(e) => {
            if (e.touches.length !== 1) {
              resetTouch();
              return;
            }
            touchStartX = e.touches[0]?.clientX ?? null;
            touchStartY = e.touches[0]?.clientY ?? null;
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
            "pointer-events-auto relative flex min-h-[44px] w-full items-center justify-between gap-2 rounded-2xl border py-1.5 pl-4 pr-2 text-left text-xs font-semibold shadow-xl backdrop-blur-md transition motion-reduce:transition-none animate-fade-slide-in",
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
                  class="relative z-10 inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl px-2.5 py-1.5 text-xs font-bold underline decoration-current/60 underline-offset-2 transition motion-reduce:transition-none hover:bg-current/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:min-h-[34px] sm:min-w-0"
                >
                  {action().label}
                </button>
              )}
            </Show>
            <button
              type="button"
              onClick={() => props.onDismiss(toast().id)}
              aria-label={`Dismiss notification: ${toast().message}`}
              class="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl opacity-80 transition motion-reduce:transition-none after:absolute after:inset-0 after:content-[''] hover:bg-current/10 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:h-9 sm:w-9"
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

export function ToastProvider(
  props: ParentProps<{ durationMs?: number | undefined; maxToasts?: number | undefined }>
) {
  const [toasts, setToasts] = createSignal<ToastItem[]>([]);
  const timers = new Map<number, ReturnType<typeof setTimeout>>();
  let nextId = 1;

  const clearTimer = (id: number) => {
    const handle = timers.get(id);
    if (handle !== undefined) {
      clearTimeout(handle);
      timers.delete(id);
    }
  };

  createEffect(
    () => true,
    () => () => {
      for (const handle of timers.values()) {
        clearTimeout(handle);
      }
      timers.clear();
    }
  );

  const dismiss = (id: number) => {
    clearTimer(id);
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const scheduleDismiss = (id: number, durationOverride?: number) => {
    clearTimer(id);
    if (typeof window === "undefined") return;
    const duration = durationOverride ?? props.durationMs ?? DEFAULT_DURATION_MS;
    if (!Number.isFinite(duration) || duration <= 0) return;
    const handle = setTimeout(() => dismiss(id), duration);
    timers.set(id, handle);
  };

  const show = (
    message: string,
    variantOrOptions?: ToastVariant | ToastOptions,
    options?: Omit<ToastOptions, "variant">
  ): void => {
    const { variant, action, durationMs } = resolveShowOptions(variantOrOptions, options);
    const existing = toasts().find((t) => t.message === message && t.variant === variant);
    if (existing) {
      if (action !== undefined || durationMs !== undefined) {
        setToasts((prev) =>
          prev.map((t) =>
            t.id === existing.id
              ? {
                  ...t,
                  action: action ?? t.action,
                  durationMs: durationMs ?? t.durationMs,
                }
              : t
          )
        );
      }
      scheduleDismiss(existing.id, durationMs ?? existing.durationMs);
      return;
    }

    const id = nextId++;
    const maxToasts = Math.max(1, props.maxToasts ?? DEFAULT_MAX_TOASTS);
    const item: ToastItem = {
      id,
      message,
      variant,
      ...(action ? { action } : {}),
      ...(durationMs !== undefined ? { durationMs } : {}),
    };
    setToasts((prev) => {
      const next = [...prev, item];
      if (next.length > maxToasts) {
        const evicted = next.slice(0, next.length - maxToasts);
        for (const old of evicted) {
          clearTimer(old.id);
        }
        return next.slice(next.length - maxToasts);
      }
      return next;
    });
    scheduleDismiss(id, durationMs);
  };

  const toastById = createMemo(() => {
    const map = new Map<number, ToastItem>();
    for (const item of toasts()) map.set(item.id, item);
    return map;
  });
  const politeIds = createMemo(() =>
    toasts()
      .filter((t) => t.variant !== "error")
      .map((t) => t.id)
  );
  const assertiveIds = createMemo(() =>
    toasts()
      .filter((t) => t.variant === "error")
      .map((t) => t.id)
  );

  const value: ToastContextValue = {
    show,
    info: (msg, opts) => show(msg, "info", opts),
    success: (msg, opts) => show(msg, "success", opts),
    error: (msg, opts) => show(msg, "error", opts),
    dismiss,
  };

  return (
    <ToastContext value={value}>
      {props.children}
      <div class="pointer-events-none fixed bottom-[calc(5rem+var(--safe-bottom))] left-1/2 z-50 flex w-full max-w-sm -translate-x-1/2 flex-col gap-2 px-4 md:bottom-6">
        <div role="status" aria-live="polite" class="flex flex-col gap-2">
          <For each={politeIds()}>
            {(id) => (
              <ToastCard
                toast={toastById().get(id)}
                onDismiss={dismiss}
                onPause={clearTimer}
                onResume={scheduleDismiss}
              />
            )}
          </For>
        </div>
        <div role="alert" aria-live="assertive" class="flex flex-col gap-2">
          <For each={assertiveIds()}>
            {(id) => (
              <ToastCard
                toast={toastById().get(id)}
                onDismiss={dismiss}
                onPause={clearTimer}
                onResume={scheduleDismiss}
              />
            )}
          </For>
        </div>
      </div>
    </ToastContext>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used inside ToastProvider");
  }
  return ctx;
}
