import { createUniqueId, Show } from "solid-js";

export interface SwitchProps {
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
  readonly label?: string | undefined;
  readonly description?: string | undefined;
  readonly disabled?: boolean | undefined;
  readonly id?: string | undefined;
  readonly class?: string | undefined;
  readonly ariaLabel?: string | undefined;
}

/**
 * Accessible WAI-ARIA toggle switch (`role="switch"`) with >=44px mobile touch
 * wrapper, sunken off-track, accent-solid on-track, and raised sliding thumb.
 */
export function Switch(props: SwitchProps) {
  const autoId = createUniqueId();
  const labelId = `${autoId}-label`;
  const descId = `${autoId}-desc`;

  const toggle = () => {
    if (props.disabled) return;
    props.onChange(!props.checked);
  };

  const switchId = () => props.id ?? autoId;

  return (
    <div class={["inline-flex min-h-[44px] items-center gap-3 sm:min-h-[36px]", props.class]}>
      <button
        id={switchId()}
        type="button"
        role="switch"
        aria-checked={props.checked ? "true" : "false"}
        aria-labelledby={props.label ? labelId : undefined}
        aria-label={!props.label ? props.ariaLabel : undefined}
        aria-describedby={props.description ? descId : undefined}
        disabled={props.disabled}
        onClick={toggle}
        class="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[34px]"
      >
        <span
          aria-hidden="true"
          class={[
            "relative inline-flex h-6 w-11 items-center rounded-full border p-0.5 transition-colors duration-200 ease-[var(--pd-ease-out)] motion-reduce:transition-none",
            props.checked
              ? "border-accent-solid bg-accent-solid"
              : "border-border-strong bg-surface-sunken",
          ]}
        >
          <span
            class={[
              "block h-4.5 w-4.5 rounded-full bg-surface-raised shadow-raised transition-transform duration-200 ease-[var(--pd-ease-out)] motion-reduce:transition-none",
              props.checked ? "translate-x-5" : "translate-x-0",
            ]}
          />
        </span>
      </button>
      <Show when={props.label || props.description}>
        <label
          for={switchId()}
          class={[
            "flex min-w-0 flex-col select-none",
            props.disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
          ]}
        >
          <Show when={props.label}>
            <span id={labelId} class="text-sm font-medium text-text">
              {props.label}
            </span>
          </Show>
          <Show when={props.description}>
            <span id={descId} class="text-xs text-muted">
              {props.description}
            </span>
          </Show>
        </label>
      </Show>
    </div>
  );
}
