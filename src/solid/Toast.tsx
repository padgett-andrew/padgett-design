import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  For,
  type ParentProps,
  useContext,
} from "solid-js";
import {
  prefersReducedMotion,
  type ToastAction,
  ToastCard,
  type ToastItem,
  type ToastOptions,
  type ToastVariant,
} from "./ToastCard";

export type { ToastAction, ToastItem, ToastOptions, ToastVariant } from "./ToastCard";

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
const DEFAULT_EXIT_MS = 160;

const ToastContext = createContext<ToastContextValue | null>(null);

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

export function ToastProvider(
  props: ParentProps<{
    durationMs?: number | undefined;
    maxToasts?: number | undefined;
    exitDurationMs?: number | undefined;
  }>
) {
  const [toasts, setToasts] = createSignal<ToastItem[]>([]);
  const timers = new Map<number, ReturnType<typeof setTimeout>>();
  const exitTimers = new Map<number, ReturnType<typeof setTimeout>>();
  let nextId = 1;

  const clearTimer = (id: number) => {
    const handle = timers.get(id);
    if (handle !== undefined) {
      clearTimeout(handle);
      timers.delete(id);
    }
  };

  const clearExitTimer = (id: number) => {
    const handle = exitTimers.get(id);
    if (handle !== undefined) {
      clearTimeout(handle);
      exitTimers.delete(id);
    }
  };

  createEffect(
    () => true,
    () => () => {
      for (const handle of timers.values()) clearTimeout(handle);
      for (const handle of exitTimers.values()) clearTimeout(handle);
      timers.clear();
      exitTimers.clear();
    }
  );

  const removeNow = (id: number) => {
    clearTimer(id);
    clearExitTimer(id);
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const dismiss = (id: number) => {
    clearTimer(id);
    const exitMs = prefersReducedMotion() ? 0 : (props.exitDurationMs ?? DEFAULT_EXIT_MS);
    if (exitMs <= 0 || typeof window === "undefined") {
      removeNow(id);
      return;
    }
    if (exitTimers.has(id)) return;
    setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, exiting: true } : t)));
    const handle = setTimeout(() => removeNow(id), exitMs);
    exitTimers.set(id, handle);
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
    const existing = toasts().find(
      (t) => t.message === message && t.variant === variant && !t.exiting
    );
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
          clearExitTimer(old.id);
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
