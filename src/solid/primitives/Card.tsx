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
  hero?: boolean;
  calm?: boolean;
  chart?: boolean;
  /** Defaults to true (minimal-border tonal depth). Set tonal={false} or variant="bordered" for a hairline border. */
  tonal?: boolean;
  variant?: CardVariant;
  interactive?: boolean;
  padding?: CardPadding;
  children?: JSX.Element;
};

interface CardAppearance {
  hero?: boolean | undefined;
  calm?: boolean | undefined;
  chart?: boolean | undefined;
  tonal?: boolean | undefined;
  variant?: CardVariant | undefined;
  interactive?: boolean | undefined;
  padding?: CardPadding | undefined;
}

function getCardVariantClasses(appearance: CardAppearance): string[] {
  if (appearance.hero) {
    return ["hero-card", appearance.padding ? CARD_PADDING[appearance.padding] : "p-6"];
  }
  if (appearance.calm) {
    return ["reflection-card", CARD_PADDING[appearance.padding ?? "lg"]];
  }
  if (appearance.chart) {
    return ["chart-card", CARD_PADDING[appearance.padding ?? "md"]];
  }
  const pad = CARD_PADDING[appearance.padding ?? "md"];
  const isBordered =
    appearance.tonal === false ||
    (appearance.tonal === undefined && appearance.variant === "bordered");
  if (isBordered) {
    return [
      "surface-card",
      pad,
      appearance.interactive ? "cursor-pointer surface-card-interactive" : "",
    ];
  }
  return [
    "tonal-panel",
    pad,
    appearance.interactive ? "cursor-pointer tonal-panel-interactive" : "",
  ];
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
