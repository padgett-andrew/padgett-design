import {
  createContext,
  createSignal,
  For,
  onCleanup,
  type ParentProps,
  useContext,
} from "solid-js";

export type ToastVariant = "default" | "info" | "success" | "error";

export interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

export interface ToastContextValue {
  show: (message: string, variant?: ToastVariant) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  dismiss: (id: number) => void;
}

const DEFAULT_DURATION_MS = 4000;
const DEFAULT_MAX_TOASTS = 4;

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider(props: ParentProps<{ durationMs?: number; maxToasts?: number }>) {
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

  onCleanup(() => {
    for (const handle of timers.values()) {
      clearTimeout(handle);
    }
    timers.clear();
  });

  const dismiss = (id: number) => {
    clearTimer(id);
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const scheduleDismiss = (id: number) => {
    clearTimer(id);
    if (typeof window !== "undefined") {
      const duration = props.durationMs ?? DEFAULT_DURATION_MS;
      const handle = setTimeout(() => dismiss(id), duration);
      timers.set(id, handle);
    }
  };

  const show = (message: string, variant: ToastVariant = "default") => {
    const existing = toasts().find((t) => t.message === message && t.variant === variant);
    if (existing) {
      scheduleDismiss(existing.id);
      return;
    }

    const id = nextId++;
    const maxToasts = Math.max(1, props.maxToasts ?? DEFAULT_MAX_TOASTS);
    setToasts((prev) => {
      const next = [...prev, { id, message, variant }];
      if (next.length > maxToasts) {
        const evicted = next.slice(0, next.length - maxToasts);
        for (const item of evicted) {
          clearTimer(item.id);
        }
        return next.slice(next.length - maxToasts);
      }
      return next;
    });
    scheduleDismiss(id);
  };

  const value: ToastContextValue = {
    show,
    success: (msg) => show(msg, "success"),
    error: (msg) => show(msg, "error"),
    dismiss,
  };

  return (
    <ToastContext value={value}>
      {props.children}
      <div class="pointer-events-none fixed bottom-[calc(5rem+var(--safe-bottom))] left-1/2 z-50 flex w-full max-w-sm -translate-x-1/2 flex-col gap-2 px-4 md:bottom-6">
        <For each={toasts()}>
          {(toast) => {
            let touchStartX: number | null = null;
            let touchStartY: number | null = null;
            const resetTouch = () => {
              touchStartX = null;
              touchStartY = null;
            };
            const isError = () => toast.variant === "error";
            const tone = () => {
              if (toast.variant === "success") {
                return "border-accent/40 bg-toast-success-bg text-accent-bright";
              }
              if (isError()) {
                return "border-rose/40 bg-toast-error-bg text-rose";
              }
              return "border-border-strong bg-surface-elevated/95 text-text";
            };
            return (
              <div
                role={isError() ? "alert" : "status"}
                aria-live={isError() ? "assertive" : "polite"}
                class="pointer-events-auto w-full"
              >
                <button
                  type="button"
                  onClick={() => dismiss(toast.id)}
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
                    if (
                      Math.abs(dx) >= 56 &&
                      Math.abs(dy) < 36 &&
                      Math.abs(dx) > Math.abs(dy) * 1.5
                    ) {
                      dismiss(toast.id);
                    }
                  }}
                  aria-label={`Dismiss notification: ${toast.message}`}
                  class={[
                    "flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-left text-xs font-semibold shadow-xl backdrop-blur-md transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 animate-fade-slide-in",
                    tone(),
                  ]}
                >
                  <span class="min-w-0 flex-1 leading-snug">{toast.message}</span>
                  <svg
                    viewBox="0 0 20 20"
                    class="h-3.5 w-3.5 shrink-0 opacity-75"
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
            );
          }}
        </For>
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
