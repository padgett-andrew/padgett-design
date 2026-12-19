import type { JSX } from "@solidjs/web";
import { omit } from "solid-js";

export type CardPadding = "none" | "sm" | "md" | "lg";
export type CardVariant = "tonal" | "bordered";

const CARD_PADDING: Record<CardPadding, string> = {
  none: "",
  sm: "p-3.5 sm:p-4",
  md: "p-4 sm:p-5",
  lg: "p-5 sm:p-6",
};

export interface CardAppearanceProps {
  hero?: boolean | undefined;
  calm?: boolean | undefined;
  chart?: boolean | undefined;
  /** Defaults to true (minimal-border tonal depth). Set tonal={false} or variant="bordered" for a hairline border. */
  tonal?: boolean | undefined;
  variant?: CardVariant | undefined;
  interactive?: boolean | undefined;
  padding?: CardPadding | undefined;
}

export type CardProps = JSX.HTMLAttributes<HTMLDivElement> &
  CardAppearanceProps & {
    children?: JSX.Element | undefined;
  };

export type CardButtonProps = JSX.ButtonHTMLAttributes<HTMLButtonElement> &
  CardAppearanceProps & {
    children?: JSX.Element | undefined;
  };

export type CardLinkProps = JSX.AnchorHTMLAttributes<HTMLAnchorElement> &
  CardAppearanceProps & {
    children?: JSX.Element | undefined;
  };

function resolveCardSurface(appearance: CardAppearanceProps): {
  base: string;
  interactiveClass: string;
  defaultPad: string;
} {
  if (appearance.hero) {
    return {
      base: "hero-card",
      interactiveClass: "surface-card-interactive",
      defaultPad: "p-6",
    };
  }
  if (appearance.calm) {
    return {
      base: "reflection-card",
      interactiveClass: "surface-card-interactive",
      defaultPad: CARD_PADDING.lg,
    };
  }
  if (appearance.chart) {
    return {
      base: "chart-card",
      interactiveClass: "tonal-panel-interactive",
      defaultPad: CARD_PADDING.md,
    };
  }
  const isBordered =
    appearance.tonal === false ||
    (appearance.tonal === undefined && appearance.variant === "bordered");
  return {
    base: isBordered ? "surface-card" : "tonal-panel",
    interactiveClass: isBordered ? "surface-card-interactive" : "tonal-panel-interactive",
    defaultPad: CARD_PADDING.md,
  };
}

/**
 * Computes canonical `@apadgett/design` card surface, padding, and hover-lift classes
 * for custom semantic elements (such as router `<A>` links or `<button>` triggers).
 */
export function getCardClasses(appearance: CardAppearanceProps): string[] {
  const { base, interactiveClass, defaultPad } = resolveCardSurface(appearance);
  const pad = appearance.padding ? CARD_PADDING[appearance.padding] : defaultPad;
  const interactive = appearance.interactive ? interactiveClass : "";
  return [base, pad, interactive];
}

const INTERACTIVE_SEMANTIC_CARD_CLASSES =
  "cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

/**
 * Non-interactive card surface container (`<div>`). Defaults to minimal-border tonal depth.
 *
 * For an entire clickable card, use `<CardButton>` (native `<button>`) or `<CardLink>` (native `<a>`)
 * instead of attaching `onClick` to `<Card>` so keyboard and screen-reader users can operate it.
 */
export function Card(props: CardProps) {
  const rest = omit(
    props,
    "hero",
    "calm",
    "chart",
    "tonal",
    "variant",
    "interactive",
    "padding",
    "class",
    "children"
  );

  return (
    <div
      class={[
        ...getCardClasses({
          hero: props.hero,
          calm: props.calm,
          chart: props.chart,
          tonal: props.tonal,
          variant: props.variant,
          interactive: props.interactive,
          padding: props.padding,
        }),
        props.class,
      ]}
      {...rest}
    >
      {props.children}
    </div>
  );
}

/** Keyboard- and screen-reader-accessible clickable card rendered as a native `<button>`. */
export function CardButton(props: CardButtonProps) {
  const rest = omit(
    props,
    "hero",
    "calm",
    "chart",
    "tonal",
    "variant",
    "interactive",
    "padding",
    "class",
    "type",
    "children"
  );

  return (
    <button
      type={props.type ?? "button"}
      class={[
        "block min-h-[44px] w-full disabled:cursor-not-allowed disabled:opacity-50",
        INTERACTIVE_SEMANTIC_CARD_CLASSES,
        ...getCardClasses({
          hero: props.hero,
          calm: props.calm,
          chart: props.chart,
          tonal: props.tonal,
          variant: props.variant,
          interactive: props.interactive ?? true,
          padding: props.padding,
        }),
        props.class,
      ]}
      {...rest}
    >
      {props.children}
    </button>
  );
}

/** Keyboard- and screen-reader-accessible navigable card rendered as a native `<a>`. */
export function CardLink(props: CardLinkProps) {
  const rest = omit(
    props,
    "hero",
    "calm",
    "chart",
    "tonal",
    "variant",
    "interactive",
    "padding",
    "class",
    "children"
  );

  return (
    <a
      class={[
        "block min-h-[44px]",
        INTERACTIVE_SEMANTIC_CARD_CLASSES,
        ...getCardClasses({
          hero: props.hero,
          calm: props.calm,
          chart: props.chart,
          tonal: props.tonal,
          variant: props.variant,
          interactive: props.interactive ?? true,
          padding: props.padding,
        }),
        props.class,
      ]}
      {...rest}
    >
      {props.children}
    </a>
  );
}
