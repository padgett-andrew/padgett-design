import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  For,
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
  info: (message: string) => void;
  success: (message: string) => void;
  error: (message: string) => void;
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

function ToastCard(props: {
  toast: ToastItem;
  onDismiss: (id: number) => void;
  onPause: (id: number) => void;
  onResume: (id: number) => void;
}) {
  let touchStartX: number | null = null;
  let touchStartY: number | null = null;
  const resetTouch = () => {
    touchStartX = null;
    touchStartY = null;
  };

  return (
    <div class="pointer-events-auto w-full">
      <button
        type="button"
        onClick={() => props.onDismiss(props.toast.id)}
        onMouseEnter={() => props.onPause(props.toast.id)}
        onMouseLeave={() => props.onResume(props.toast.id)}
        onFocusIn={() => props.onPause(props.toast.id)}
        onFocusOut={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            props.onResume(props.toast.id);
          }
        }}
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
            props.onDismiss(props.toast.id);
          }
        }}
        aria-label={`Dismiss notification: ${props.toast.message}`}
        class={[
          "flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-left text-xs font-semibold shadow-xl backdrop-blur-md transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent animate-fade-slide-in",
          getToastTone(props.toast.variant),
        ]}
      >
        <span class="min-w-0 flex-1 leading-snug">{props.toast.message}</span>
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

  const scheduleDismiss = (id: number) => {
    clearTimer(id);
    if (typeof window === "undefined") return;
    const duration = props.durationMs ?? DEFAULT_DURATION_MS;
    if (!Number.isFinite(duration) || duration <= 0) return;
    const handle = setTimeout(() => dismiss(id), duration);
    timers.set(id, handle);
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

  const politeToasts = createMemo(() => toasts().filter((t) => t.variant !== "error"));
  const assertiveToasts = createMemo(() => toasts().filter((t) => t.variant === "error"));

  const value: ToastContextValue = {
    show,
    info: (msg) => show(msg, "info"),
    success: (msg) => show(msg, "success"),
    error: (msg) => show(msg, "error"),
    dismiss,
  };

  return (
    <ToastContext value={value}>
      {props.children}
      <div class="pointer-events-none fixed bottom-[calc(5rem+var(--safe-bottom))] left-1/2 z-50 flex w-full max-w-sm -translate-x-1/2 flex-col gap-2 px-4 md:bottom-6">
        <div role="status" aria-live="polite" aria-atomic="true" class="flex flex-col gap-2">
          <For each={politeToasts()}>
            {(toast) => (
              <ToastCard
                toast={toast}
                onDismiss={dismiss}
                onPause={clearTimer}
                onResume={scheduleDismiss}
              />
            )}
          </For>
        </div>
        <div role="alert" aria-live="assertive" aria-atomic="true" class="flex flex-col gap-2">
          <For each={assertiveToasts()}>
            {(toast) => (
              <ToastCard
                toast={toast}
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
