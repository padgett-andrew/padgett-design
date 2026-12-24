import type { JSX } from "@solidjs/web";
import { omit, Show } from "solid-js";
import type { ButtonSize, ButtonVariant } from "./Button";

export type IconButtonProps = Omit<JSX.ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> & {
  /** Required accessible label for screen readers and tooltip title. */
  readonly "aria-label": string;
  readonly variant?: ButtonVariant | undefined;
  readonly size?: ButtonSize | undefined;
  readonly shape?: "square" | "circle" | undefined;
  readonly loading?: boolean | undefined;
  readonly children?: JSX.Element | undefined;
};

const ICON_BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-accent-solid text-on-accent-solid hover:bg-accent-solid-hover border border-transparent shadow-raised",
  secondary:
    "bg-surface-raised text-text-secondary border border-border-strong shadow-raised hover:bg-surface-hover hover:text-text",
  ghost:
    "bg-transparent text-text-secondary border border-transparent hover:bg-surface-hover hover:text-text",
  danger:
    "bg-rose-soft text-rose-bright border border-rose-solid/30 hover:bg-rose-solid hover:text-on-danger-solid",
};

const ICON_BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "h-11 w-11 sm:h-9 sm:w-9",
  md: "h-11 w-11 sm:h-10 sm:w-10",
  lg: "h-12 w-12",
};

/**
 * Accessible icon-only button enforcing a required `aria-label` at the type
 * level and >=44px touch targets on mobile viewports.
 */
export function IconButton(props: IconButtonProps) {
  const rest = omit(
    props,
    "variant",
    "size",
    "shape",
    "loading",
    "class",
    "type",
    "children",
    "disabled",
    "title"
  );

  return (
    <button
      type={props.type ?? "button"}
      disabled={Boolean(props.disabled || props.loading)}
      aria-busy={props.loading ? "true" : undefined}
      title={props.title ?? props["aria-label"]}
      class={[
        "inline-flex shrink-0 cursor-pointer items-center justify-center transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent active:scale-[0.97] motion-reduce:active:scale-100 disabled:cursor-not-allowed disabled:opacity-50",
        props.shape === "circle" ? "rounded-full" : "rounded-[var(--pd-radius-control)]",
        ICON_BUTTON_VARIANTS[props.variant ?? "secondary"],
        ICON_BUTTON_SIZES[props.size ?? "md"],
        props.class,
      ]}
      {...rest}
    >
      <Show when={props.loading} fallback={props.children}>
        <span
          aria-hidden="true"
          class="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
        />
      </Show>
    </button>
  );
}
