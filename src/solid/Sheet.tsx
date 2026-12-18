import type { JSX } from "@solidjs/web";
import { createEffect, createSignal, type ParentProps, Show } from "solid-js";
import { Button } from "./primitives";
import {
  cancelSwipe,
  createIdleSwipeState,
  endSwipe,
  isInteractiveTouchTarget,
  moveSwipe,
  type SheetSwipeState,
  startSwipe,
} from "./sheet-swipe";

export interface SheetProps extends ParentProps {
  open: boolean;
  onClose: () => void;
  title?: string | undefined;
  subtitle?: string | undefined;
  footer?: JSX.Element | undefined;
  maxWidthClass?: string | undefined;
}

let openSheetCount = 0;
let savedBodyOverflow = "";

/** Resets module-level scroll-lock ref-counter (used in tests). */
export function resetSheetScrollLockForTests(): void {
  openSheetCount = 0;
  savedBodyOverflow = "";
}

function isMobileViewport(): boolean {
  if (typeof window === "undefined") return false;
  if (typeof window.matchMedia === "function") {
    const mq = window.matchMedia("(max-width: 639px)");
    if (mq) return Boolean(mq.matches);
  }
  return window.innerWidth < 640;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return Boolean(window.matchMedia("(prefers-reduced-motion: reduce)")?.matches);
}

function subscribeReducedMotion(onUpdate: (matches: boolean) => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!mq) return () => {};
  onUpdate(Boolean(mq.matches));
  if (typeof mq.addEventListener !== "function") return () => {};
  const onChange = (e: MediaQueryListEvent) => onUpdate(Boolean(e.matches));
  mq.addEventListener("change", onChange);
  return () => {
    if (typeof mq.removeEventListener === "function") {
      mq.removeEventListener("change", onChange);
    }
  };
}

function createSheetSwipeController(options: {
  getBody: () => HTMLDivElement | undefined;
  getGrabHandle: () => HTMLButtonElement | undefined;
  onClose: () => void;
}) {
  const [expanded, setExpanded] = createSignal(false);
  const [dragY, setDragY] = createSignal(0);
  const [dragging, setDragging] = createSignal(false);

  let swipeState: SheetSwipeState = createIdleSwipeState();
  let suppressNextHandleClick = false;
  let suppressTimer: ReturnType<typeof setTimeout> | undefined;

  const clearSuppressHandleClick = () => {
    suppressNextHandleClick = false;
    if (suppressTimer !== undefined) {
      clearTimeout(suppressTimer);
      suppressTimer = undefined;
    }
  };

  const resetSwipeState = () => {
    swipeState = cancelSwipe();
    clearSuppressHandleClick();
    setDragging(false);
    setDragY(0);
  };

  const beginSwipe = (e: TouchEvent, fromBody: boolean) => {
    if (!isMobileViewport() || e.touches?.length !== 1) return;
    if (isInteractiveTouchTarget(e.target, options.getGrabHandle())) return;
    const body = options.getBody();
    if (fromBody && body && body.scrollTop > 0) return;

    clearSuppressHandleClick();
    const touch = e.touches[0]!;
    swipeState = startSwipe(touch.clientX, touch.clientY, Date.now(), fromBody);
    setDragY(0);
    setDragging(false);
  };

  const handleTouchMove = (e: TouchEvent) => {
    if (!swipeState.active || !isMobileViewport()) return;
    if (e.touches?.length !== 1) {
      resetSwipeState();
      return;
    }
    const touch = e.touches[0]!;
    const result = moveSwipe(swipeState, touch.clientX, touch.clientY, Date.now(), {
      expanded: expanded(),
      bodyScrollTop: options.getBody()?.scrollTop ?? 0,
    });
    swipeState = result.state;
    if (!swipeState.active) {
      setDragging(false);
      setDragY(0);
      return;
    }
    if (swipeState.axis === "vertical") {
      setDragging(swipeState.dragY > 0);
      setDragY(Math.max(0, swipeState.dragY));
      if (result.preventDefault && e.cancelable) e.preventDefault();
    }
  };

  const handleTouchEnd = () => {
    if (!swipeState.active) return;
    const prev = swipeState;
    const outcome = endSwipe(prev, { expanded: expanded() }, Date.now());
    resetSwipeState();

    if (prev.didDrag && outcome !== "dismiss") {
      suppressNextHandleClick = true;
      suppressTimer = setTimeout(() => {
        suppressNextHandleClick = false;
        suppressTimer = undefined;
      }, 400);
    }

    if (outcome === "dismiss") options.onClose();
    else if (outcome === "collapse") setExpanded(false);
    else if (outcome === "expand") setExpanded(true);
  };

  const handleGrabClick = () => {
    if (suppressNextHandleClick) {
      clearSuppressHandleClick();
      return;
    }
    setExpanded((v) => !v);
  };

  return {
    expanded,
    dragY,
    dragging,
    beginSwipe,
    handleTouchMove,
    handleTouchEnd,
    handleTouchCancel: resetSwipeState,
    handleGrabClick,
    clearSuppressHandleClick,
  };
}

const DIALOG_BASE_CLASS =
  "fixed inset-0 mt-auto mb-0 w-full max-w-none overflow-hidden rounded-t-[24px] rounded-b-none border border-b-0 border-border-strong bg-surface-sheet p-0 text-text shadow-2xl backdrop:bg-black/55 backdrop:backdrop-blur-xs open:flex open:flex-col sm:m-auto sm:max-h-[90dvh] sm:w-[calc(100%-1.5rem)] sm:rounded-[22px] sm:border-b";

function OpenSheetDialog(props: Omit<SheetProps, "open">) {
  let dialogRef: HTMLDialogElement | undefined;
  let bodyRef: HTMLDivElement | undefined;
  let grabHandleRef: HTMLButtonElement | undefined;

  const [reducedMotion, setReducedMotion] = createSignal(prefersReducedMotion());
  const swipe = createSheetSwipeController({
    getBody: () => bodyRef,
    getGrabHandle: () => grabHandleRef,
    onClose: () => props.onClose(),
  });

  createEffect(
    () => true,
    () => {
      const el = dialogRef;
      if (!el || typeof window === "undefined") return;
      if (!el.open && typeof el.showModal === "function") el.showModal();
      if (bodyRef) bodyRef.scrollTop = 0;

      if (openSheetCount === 0) {
        savedBodyOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
      }
      openSheetCount += 1;

      const onMove = (e: TouchEvent) => swipe.handleTouchMove(e);
      const onEnd = () => swipe.handleTouchEnd();
      const onCancel = () => swipe.handleTouchCancel();
      el.addEventListener("touchmove", onMove, { passive: false });
      el.addEventListener("touchend", onEnd, { passive: true });
      el.addEventListener("touchcancel", onCancel, { passive: true });
      const unsubMotion = subscribeReducedMotion(setReducedMotion);

      return () => {
        el.removeEventListener("touchmove", onMove);
        el.removeEventListener("touchend", onEnd);
        el.removeEventListener("touchcancel", onCancel);
        unsubMotion();
        swipe.clearSuppressHandleClick();
        if (el.open && typeof el.close === "function") el.close();
        openSheetCount = Math.max(0, openSheetCount - 1);
        if (openSheetCount === 0) document.body.style.overflow = savedBodyOverflow;
      };
    }
  );

  createEffect(
    () => swipe.dragY(),
    (y) => {
      const el = dialogRef;
      if (!el) return;
      if (y > 0) {
        el.style.transform = `translateY(${y}px)`;
      } else {
        el.style.removeProperty("transform");
        if (!el.getAttribute("style")?.trim()) el.removeAttribute("style");
      }
    }
  );

  return (
    <dialog
      ref={dialogRef}
      data-reduced-motion={reducedMotion() ? "true" : "false"}
      onCancel={(e) => {
        e.preventDefault();
        const armed = dialogRef?.querySelector("[data-confirm-armed='true']");
        if (armed) {
          armed.dispatchEvent(new CustomEvent("confirm-disarm"));
          return;
        }
        if (dialogRef?.dataset.confirmEscPending === "1") {
          delete dialogRef.dataset.confirmEscPending;
          return;
        }
        props.onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef) props.onClose();
      }}
      onKeyDown={() => {}}
      class={[
        DIALOG_BASE_CLASS,
        swipe.dragging() || reducedMotion() ? "transition-none" : "pd-sheet-motion",
        swipe.expanded() ? "h-[95dvh] max-h-[95dvh] sm:h-auto" : "max-h-[82dvh]",
        props.maxWidthClass ?? "sm:max-w-lg",
      ]}
    >
      <button
        ref={grabHandleRef}
        type="button"
        aria-label={swipe.expanded() ? "Collapse drawer" : "Expand drawer"}
        onClick={swipe.handleGrabClick}
        onTouchStart={(e) => swipe.beginSwipe(e, false)}
        class="flex min-h-[44px] w-full touch-none items-center justify-center sm:hidden"
      >
        <span class="h-1.5 w-11 rounded-full bg-handle" />
      </button>

      <Show when={props.title}>
        <div
          onTouchStart={(e) => swipe.beginSwipe(e, false)}
          class="flex touch-none items-start justify-between gap-3 border-b border-border px-5 py-3.5 sm:touch-auto sm:py-4"
        >
          <div class="min-w-0">
            <h2 class="truncate text-base font-bold tracking-tight text-text">{props.title}</h2>
            <Show when={props.subtitle}>
              <p class="mt-0.5 text-xs text-muted">{props.subtitle}</p>
            </Show>
          </div>
          <button
            type="button"
            onClick={() => props.onClose()}
            aria-label="Close"
            class="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-surface-elevated text-text-secondary transition hover:bg-surface-hover hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 sm:h-9 sm:w-9"
          >
            <svg
              viewBox="0 0 20 20"
              class="h-4 w-4"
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
      </Show>

      <div
        ref={bodyRef}
        onTouchStart={(e) => swipe.beginSwipe(e, true)}
        class={[
          "flex-1 overflow-y-auto overscroll-contain px-5 pt-4",
          props.footer ? "pb-4" : "pb-[max(1.25rem,var(--safe-bottom))]",
        ]}
      >
        {props.children}
      </div>

      <Show when={props.footer}>
        <div class="flex items-center justify-end gap-2 border-t border-border bg-surface px-5 pt-3 pb-[max(0.75rem,var(--safe-bottom))]">
          {props.footer}
        </div>
      </Show>
    </dialog>
  );
}

/**
 * Accessible modal / bottom-sheet built on native HTML `<dialog>`.
 */
export function Sheet(props: SheetProps) {
  return (
    <Show when={props.open}>
      <OpenSheetDialog
        onClose={props.onClose}
        title={props.title}
        subtitle={props.subtitle}
        footer={props.footer}
        maxWidthClass={props.maxWidthClass}
      >
        {props.children}
      </OpenSheetDialog>
    </Show>
  );
}

export function ConfirmDialog(props: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: string;
  confirmLabel?: string;
  loading?: boolean;
}) {
  return (
    <Sheet
      open={props.open}
      onClose={props.onClose}
      title={props.title}
      maxWidthClass="sm:max-w-sm"
      footer={
        <>
          <Button variant="secondary" onClick={props.onClose} disabled={props.loading}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => void props.onConfirm()} loading={props.loading}>
            {props.confirmLabel ?? "Delete"}
          </Button>
        </>
      }
    >
      <p class="text-sm leading-relaxed text-text-secondary">{props.description}</p>
    </Sheet>
  );
}
