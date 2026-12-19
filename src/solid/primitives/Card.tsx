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

export type CardProps = JSX.HTMLAttributes<HTMLDivElement> & {
  hero?: boolean | undefined;
  calm?: boolean | undefined;
  chart?: boolean | undefined;
  /** Defaults to true (minimal-border tonal depth). Set tonal={false} or variant="bordered" for a hairline border. */
  tonal?: boolean | undefined;
  variant?: CardVariant | undefined;
  interactive?: boolean | undefined;
  padding?: CardPadding | undefined;
  children?: JSX.Element | undefined;
};

interface CardAppearance {
  hero?: boolean | undefined;
  calm?: boolean | undefined;
  chart?: boolean | undefined;
  tonal?: boolean | undefined;
  variant?: CardVariant | undefined;
  interactive?: boolean | undefined;
  clickable?: boolean | undefined;
  padding?: CardPadding | undefined;
}

function resolveCardSurface(appearance: CardAppearance): {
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

function getCardVariantClasses(appearance: CardAppearance): string[] {
  const { base, interactiveClass, defaultPad } = resolveCardSurface(appearance);
  const pad = appearance.padding ? CARD_PADDING[appearance.padding] : defaultPad;
  const interactive = appearance.interactive ? interactiveClass : "";
  const cursor = appearance.interactive && appearance.clickable ? "cursor-pointer" : "";
  return [base, pad, interactive, cursor];
}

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
        ...getCardVariantClasses({
          hero: props.hero,
          calm: props.calm,
          chart: props.chart,
          tonal: props.tonal,
          variant: props.variant,
          interactive: props.interactive,
          clickable: props.onClick !== undefined,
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
