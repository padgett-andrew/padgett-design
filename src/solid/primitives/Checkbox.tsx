import { createEffect, createUniqueId, Show } from "solid-js";

export interface CheckboxProps {
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
  readonly indeterminate?: boolean | undefined;
  readonly label?: string | undefined;
  readonly description?: string | undefined;
  readonly disabled?: boolean | undefined;
  readonly id?: string | undefined;
  readonly name?: string | undefined;
  readonly class?: string | undefined;
  readonly ariaLabel?: string | undefined;
}

/**
 * Accessible native checkbox wrapped in a >=44px mobile touch target with
 * indeterminate state, crisp accent-solid fill, and keyboard focus ring.
 */
export function Checkbox(props: CheckboxProps) {
  const autoId = createUniqueId();
  let inputRef: HTMLInputElement | undefined;
  const controlId = () => props.id ?? autoId;

  createEffect(
    () => Boolean(props.indeterminate),
    (indet) => {
      if (inputRef) inputRef.indeterminate = indet;
    }
  );

  return (
    <label
      for={controlId()}
      class={[
        "inline-flex min-h-[44px] items-center gap-3 select-none sm:min-h-[36px]",
        props.disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
        props.class,
      ]}
    >
      <span class="relative inline-flex h-5 w-5 shrink-0 items-center justify-center">
        <input
          ref={inputRef}
          id={controlId()}
          name={props.name}
          type="checkbox"
          checked={props.checked}
          disabled={props.disabled}
          aria-label={!props.label ? props.ariaLabel : undefined}
          onChange={(e) => props.onChange(e.currentTarget.checked)}
          class="peer sr-only"
        />
        <span
          aria-hidden="true"
          class={[
            "flex h-5 w-5 items-center justify-center rounded-[6px] border transition-colors motion-reduce:transition-none peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-bg",
            props.checked || props.indeterminate
              ? "border-accent-solid bg-accent-solid text-on-accent-solid"
              : "border-border-strong bg-surface-sunken",
          ]}
        >
          <Show
            when={props.indeterminate}
            fallback={
              <Show when={props.checked}>
                <svg
                  viewBox="0 0 16 16"
                  class="h-3.5 w-3.5"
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
            }
          >
            <svg
              viewBox="0 0 16 16"
              class="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <path d="M3.5 8h9" />
            </svg>
          </Show>
        </span>
      </span>
      <Show when={props.label || props.description}>
        <span class="flex min-w-0 flex-col">
          <Show when={props.label}>
            <span class="text-sm font-medium text-text">{props.label}</span>
          </Show>
          <Show when={props.description}>
            <span class="text-xs text-muted">{props.description}</span>
          </Show>
        </span>
      </Show>
    </label>
  );
}
