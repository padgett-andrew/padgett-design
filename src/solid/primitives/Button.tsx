import type { JSX } from "@solidjs/web";
import { omit, Show } from "solid-js";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export type ButtonProps = JSX.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant | undefined;
  size?: ButtonSize | undefined;
  loading?: boolean | undefined;
  children?: JSX.Element | undefined;
};

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-accent-solid text-on-accent-solid font-semibold hover:bg-accent-solid-hover border border-transparent shadow-raised",
  secondary:
    "bg-surface-raised text-text border border-border-strong shadow-raised hover:bg-surface-hover font-medium",
  ghost:
    "bg-transparent text-text-secondary border border-transparent hover:bg-surface-hover hover:text-text font-medium",
  danger:
    "bg-rose-soft text-rose-bright border border-rose-solid/30 hover:bg-rose-solid hover:text-on-danger-solid font-semibold",
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "min-h-[44px] sm:min-h-[34px] px-3 py-2 sm:px-2.5 sm:py-1.5 text-xs rounded-[var(--pd-radius-control)] gap-1.5",
  md: "min-h-[44px] sm:min-h-[40px] px-3.5 py-2 text-sm rounded-[var(--pd-radius-control)] gap-2",
  lg: "min-h-[44px] px-4 py-2.5 text-sm rounded-[var(--pd-radius-control)] gap-2",
};

export function Button(props: ButtonProps) {
  const rest = omit(props, "variant", "size", "loading", "class", "type", "children", "disabled");
  return (
    <button
      type={props.type ?? "button"}
      disabled={Boolean(props.disabled || props.loading)}
      aria-busy={props.loading ? "true" : undefined}
      class={[
        "inline-flex cursor-pointer items-center justify-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 disabled:cursor-not-allowed disabled:opacity-50",
        BUTTON_VARIANTS[props.variant ?? "secondary"],
        BUTTON_SIZES[props.size ?? "md"],
        props.class,
      ]}
      {...rest}
    >
      <Show when={props.loading}>
        <span
          aria-hidden="true"
          class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
        />
      </Show>
      {props.children}
    </button>
  );
}
