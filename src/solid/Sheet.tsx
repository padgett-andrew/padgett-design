import type { JSX } from "@solidjs/web";
import { createEffect, createSignal, createUniqueId, type ParentProps, Show } from "solid-js";
import { Button } from "./primitives";
import { createSheetSwipeController } from "./sheet-swipe";

export interface SheetProps extends ParentProps {
  open: boolean;
  onClose: () => void;
  title?: string | undefined;
  subtitle?: string | undefined;
  ariaLabel?: string | undefined;
  ariaDescribedBy?: string | undefined;
  role?: "dialog" | "alertdialog" | undefined;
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

const DIALOG_BASE_CLASS =
  "fixed inset-0 mt-auto mb-0 w-full max-w-none overflow-hidden rounded-t-[var(--pd-radius-hero)] rounded-b-none border border-b-0 border-border-strong bg-surface-sheet p-0 text-text shadow-sheet backdrop:bg-black/55 backdrop:backdrop-blur-xs open:flex open:flex-col sm:m-auto sm:max-h-[90dvh] sm:w-[calc(100%-1.5rem)] sm:rounded-[var(--pd-radius-card)] sm:border-b";

function SheetHeader(props: {
  title?: string | undefined;
  subtitle?: string | undefined;
  titleId: string;
  subtitleId: string;
  onClose: () => void;
  onTouchStart: (e: TouchEvent) => void;
}) {
  return (
    <Show when={props.title}>
      <div
        onTouchStart={(e) => props.onTouchStart(e)}
        class="flex touch-none items-start justify-between gap-3 border-b border-border px-5 py-3.5 sm:touch-auto sm:py-4"
      >
        <div class="min-w-0">
          <h2 id={props.titleId} class="truncate text-base font-bold tracking-tight text-text">
            {props.title}
          </h2>
          <Show when={props.subtitle}>
            <p id={props.subtitleId} class="mt-0.5 text-xs text-muted">
              {props.subtitle}
            </p>
          </Show>
        </div>
        <button
          type="button"
          onClick={() => props.onClose()}
          aria-label="Close"
          class="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[var(--pd-radius-control)] border border-border-strong bg-surface-raised text-text-secondary shadow-raised transition motion-reduce:transition-none hover:bg-surface-hover hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:h-9 sm:w-9"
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
  );
}

function handleSheetCancel(dialogRef: HTMLDialogElement | undefined, onClose: () => void): void {
  const armed = dialogRef?.querySelector("[data-confirm-armed='true']");
  if (armed) {
    armed.dispatchEvent(new CustomEvent("confirm-disarm"));
    return;
  }
  if (dialogRef?.dataset.confirmEscPending === "1") {
    delete dialogRef.dataset.confirmEscPending;
    return;
  }
  onClose();
}

function OpenSheetDialog(props: Omit<SheetProps, "open">) {
  const baseId = createUniqueId();
  const titleId = `${baseId}-title`;
  const subtitleId = `${baseId}-subtitle`;

  let dialogRef: HTMLDialogElement | undefined;
  let bodyRef: HTMLDivElement | undefined;
  let grabHandleRef: HTMLButtonElement | undefined;
  let lockReleased = false;
  let unmounting = false;

  const [reducedMotion, setReducedMotion] = createSignal(prefersReducedMotion());
  const swipe = createSheetSwipeController({
    getBody: () => bodyRef,
    getGrabHandle: () => grabHandleRef,
    onClose: () => props.onClose(),
  });

  const releaseScrollLock = () => {
    if (lockReleased) return;
    lockReleased = true;
    openSheetCount = Math.max(0, openSheetCount - 1);
    if (openSheetCount === 0 && typeof document !== "undefined") {
      document.body.style.overflow = savedBodyOverflow;
    }
  };

  createEffect(
    () => true,
    () => {
      const el = dialogRef;
      if (!el || typeof window === "undefined") return;
      const previouslyFocused =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;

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
      const onBackdropClick = (e: MouseEvent) => {
        if (e.target === el) props.onClose();
      };
      el.addEventListener("touchmove", onMove, { passive: false });
      el.addEventListener("touchend", onEnd, { passive: true });
      el.addEventListener("touchcancel", onCancel, { passive: true });
      el.addEventListener("click", onBackdropClick);
      const unsubMotion = subscribeReducedMotion(setReducedMotion);

      return () => {
        unmounting = true;
        el.removeEventListener("touchmove", onMove);
        el.removeEventListener("touchend", onEnd);
        el.removeEventListener("touchcancel", onCancel);
        el.removeEventListener("click", onBackdropClick);
        unsubMotion();
        swipe.clearSuppressHandleClick();
        if (el.open && typeof el.close === "function") el.close();
        releaseScrollLock();
        if (previouslyFocused?.isConnected) {
          previouslyFocused.focus();
        }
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
      role={props.role}
      aria-labelledby={props.title ? titleId : undefined}
      aria-label={props.ariaLabel ?? (!props.title ? "Dialog" : undefined)}
      aria-describedby={props.ariaDescribedBy ?? (props.subtitle ? subtitleId : undefined)}
      data-reduced-motion={reducedMotion() ? "true" : "false"}
      onCancel={(e) => {
        e.preventDefault();
        handleSheetCancel(dialogRef, () => props.onClose());
      }}
      onClose={() => {
        releaseScrollLock();
        if (!unmounting) props.onClose();
      }}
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
        aria-expanded={swipe.expanded() ? "true" : "false"}
        onClick={swipe.handleGrabClick}
        onTouchStart={(e) => swipe.beginSwipe(e, false)}
        class="flex min-h-[44px] w-full touch-none items-center justify-center sm:hidden"
      >
        <span class="h-1.5 w-11 rounded-full bg-handle" />
      </button>

      <SheetHeader
        title={props.title}
        subtitle={props.subtitle}
        titleId={titleId}
        subtitleId={subtitleId}
        onClose={props.onClose}
        onTouchStart={(e) => swipe.beginSwipe(e, false)}
      />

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

/** Accessible modal / bottom-sheet built on native HTML `<dialog>`. */
export function Sheet(props: SheetProps) {
  return (
    <Show when={props.open}>
      <OpenSheetDialog
        onClose={props.onClose}
        title={props.title}
        subtitle={props.subtitle}
        ariaLabel={props.ariaLabel}
        ariaDescribedBy={props.ariaDescribedBy}
        role={props.role}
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
  confirmLabel?: string | undefined;
  loading?: boolean | undefined;
}) {
  const descId = createUniqueId();
  return (
    <Sheet
      open={props.open}
      onClose={props.onClose}
      title={props.title}
      role="alertdialog"
      ariaDescribedBy={descId}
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
      <p id={descId} class="text-sm leading-relaxed text-text-secondary">
        {props.description}
      </p>
    </Sheet>
  );
}
