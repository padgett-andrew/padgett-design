import type { ParentProps } from "solid-js";

export type BadgeTone =
  | "neutral"
  | "accent"
  | "indigo"
  | "blue"
  | "sage"
  | "plum"
  | "violet"
  | "amber"
  | "rose"
  | "teal"
  | "terracotta"
  | "cerulean";

const BADGE_TONES: Record<BadgeTone, string> = {
  neutral: "bg-surface-sunken text-text-secondary border-border",
  accent: "bg-accent-soft text-accent-bright border-transparent",
  indigo: "bg-indigo-soft text-indigo-bright border-transparent",
  blue: "bg-blue-soft text-blue-bright border-transparent",
  sage: "bg-sage-soft text-sage-bright border-transparent",
  plum: "bg-plum-soft text-plum-bright border-transparent",
  violet: "bg-violet-soft text-violet-bright border-transparent",
  amber: "bg-amber-soft text-amber-bright border-transparent",
  rose: "bg-rose-soft text-rose-bright border-transparent",
  teal: "bg-teal-soft text-teal-bright border-transparent",
  terracotta: "bg-terracotta-soft text-terracotta-bright border-transparent",
  cerulean: "bg-cerulean-soft text-cerulean-bright border-transparent",
};

export function Badge(
  props: ParentProps<{ tone?: BadgeTone | undefined; class?: string | undefined }>
) {
  return (
    <span
      class={[
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide",
        BADGE_TONES[props.tone ?? "neutral"],
        props.class,
      ]}
    >
      {props.children}
    </span>
  );
}
