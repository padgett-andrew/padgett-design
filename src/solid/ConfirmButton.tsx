import type { JSX } from "@solidjs/web";
import { createEffect, createSignal, Show, untrack } from "solid-js";
import { Button, type ButtonSize, type ButtonVariant } from "./primitives";

export interface ConfirmButtonProps {
  label: JSX.Element;
  confirmLabel?: string | undefined;
  cancelLabel?: string | undefined;
  busyLabel?: string | undefined;
  busy?: boolean | undefined;
  disabled?: boolean | undefined;
  variant?: ButtonVariant | undefined;
  confirmVariant?: ButtonVariant | undefined;
  size?: ButtonSize | undefined;
  class?: string | undefined;
  ariaLabel?: string | undefined;
  title?: string | undefined;
  stopPropagation?: boolean | undefined;
  resetKey?: unknown;
  armCooldownMs?: number | undefined;
  onConfirm: () => void | Promise<void>;
}

/**
 * Accessible inline two-step confirmation button for destructive actions.
 */
export function ConfirmButton(props: ConfirmButtonProps) {
  const [confirming, setConfirming] = createSignal(false);
  const [localBusy, setLocalBusy] = createSignal(false);
  let containerRef: HTMLDivElement | undefined;
  let triggerRef: HTMLButtonElement | undefined;
  let armedAt = 0;
  let wasConfirming = false;
  let restoreTriggerFocus = false;

  const isBusy = () => Boolean(props.busy || localBusy());

  const disarm = (restoreFocus: boolean) => {
    if (!untrack(confirming)) return;
    restoreTriggerFocus = restoreFocus;
    setConfirming(false);
  };

  createEffect(
    () => ({
      resetKey: props.resetKey,
      disabled: Boolean(props.disabled),
      busy: isBusy(),
    }),
    ({ busy }) => {
      if (!busy) {
        disarm(false);
      }
    }
  );

  createEffect(
    () => confirming(),
    (isConfirming) => {
      if (typeof document === "undefined") return;

      if (!isConfirming) {
        if (wasConfirming && restoreTriggerFocus && triggerRef?.isConnected) {
          triggerRef.focus();
        }
        wasConfirming = false;
        restoreTriggerFocus = false;
        return;
      }

      wasConfirming = true;
      restoreTriggerFocus = false;
      const el = containerRef;
      el?.querySelector<HTMLButtonElement>("button")?.focus();

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape" && !isBusy()) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          const parentDialog = el?.closest("dialog");
          if (parentDialog) {
            parentDialog.dataset.confirmEscPending = "1";
            setTimeout(() => {
              delete parentDialog.dataset.confirmEscPending;
            }, 0);
          }
          disarm(true);
        }
      };

      const handlePointerDown = (e: PointerEvent) => {
        if (isBusy()) return;
        if (el && !el.contains(e.target as Node)) {
          disarm(false);
        }
      };

      const handleExternalDisarm = () => {
        if (!isBusy()) disarm(true);
      };

      document.addEventListener("keydown", handleKeyDown, { capture: true });
      document.addEventListener("pointerdown", handlePointerDown, { capture: true });
      el?.addEventListener("confirm-disarm", handleExternalDisarm);

      return () => {
        document.removeEventListener("keydown", handleKeyDown, { capture: true });
        document.removeEventListener("pointerdown", handlePointerDown, { capture: true });
        el?.removeEventListener("confirm-disarm", handleExternalDisarm);
      };
    }
  );

  const handleConfirm = async (e: MouseEvent) => {
    if (props.stopPropagation) e.stopPropagation();
    if (isBusy() || props.disabled) return;
    const cooldown = props.armCooldownMs ?? 250;
    if (cooldown > 0 && Date.now() - armedAt < cooldown) return;
    setLocalBusy(true);
    try {
      await props.onConfirm();
    } finally {
      setLocalBusy(false);
      disarm(true);
    }
  };

  return (
    <Show
      when={confirming()}
      fallback={
        <Button
          ref={(el) => {
            triggerRef = el;
          }}
          size={props.size ?? "sm"}
          variant={props.variant ?? "danger"}
          disabled={props.disabled || isBusy()}
          aria-label={props.ariaLabel}
          title={props.title}
          class={["min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px]", props.class]}
          onClick={(e) => {
            if (props.stopPropagation) e.stopPropagation();
            if (props.disabled || isBusy()) return;
            armedAt = Date.now();
            setConfirming(true);
          }}
        >
          {props.label}
        </Button>
      }
    >
      <div
        ref={containerRef}
        role="group"
        aria-label={props.ariaLabel ?? "Confirm action"}
        data-confirm-armed="true"
        class="inline-flex shrink-0 items-center gap-1.5"
        onClick={(e) => {
          if (props.stopPropagation) e.stopPropagation();
        }}
        onKeyDown={(e) => {
          if (props.stopPropagation && (e.key === "Enter" || e.key === " ")) {
            e.stopPropagation();
          }
        }}
      >
        <Button
          size={props.size ?? "sm"}
          variant={props.confirmVariant ?? "danger"}
          disabled={props.disabled || isBusy()}
          class="min-h-[44px] sm:min-h-[36px]"
          onClick={(e) => void handleConfirm(e)}
        >
          {isBusy() ? (props.busyLabel ?? "Working...") : (props.confirmLabel ?? "Confirm")}
        </Button>
        <Button
          size={props.size ?? "sm"}
          variant="ghost"
          disabled={isBusy()}
          class="min-h-[44px] sm:min-h-[36px]"
          onClick={(e) => {
            if (props.stopPropagation) e.stopPropagation();
            disarm(true);
          }}
        >
          {props.cancelLabel ?? "Cancel"}
        </Button>
      </div>
    </Show>
  );
}
