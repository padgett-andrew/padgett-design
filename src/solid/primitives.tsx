import type { JSX } from "@solidjs/web";
import { For, omit, Show, type ParentProps } from "solid-js";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export type ButtonProps = JSX.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  children?: JSX.Element;
};

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-on-accent font-semibold hover:bg-accent-bright border border-transparent shadow-sm",
  secondary:
    "bg-surface-elevated text-text border border-border hover:bg-surface-hover hover:border-border-strong font-medium",
  ghost:
    "bg-transparent text-text-secondary border border-transparent hover:bg-surface-elevated hover:text-text font-medium",
  danger:
    "bg-rose-soft text-rose border border-rose/30 hover:bg-rose hover:text-on-danger font-semibold",
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "min-h-[44px] sm:min-h-[34px] px-3 py-2 sm:px-2.5 sm:py-1.5 text-xs rounded-lg gap-1.5",
  md: "min-h-[44px] sm:min-h-[38px] px-3.5 py-2 text-sm rounded-xl gap-2",
  lg: "min-h-[44px] px-4 py-2.5 text-sm rounded-xl gap-2",
};

export function Button(props: ButtonProps) {
  const rest = omit(props, "variant", "size", "loading", "class", "type", "children", "disabled");
  return (
    <button
      type={props.type ?? "button"}
      disabled={Boolean(props.disabled || props.loading)}
      class={`inline-flex cursor-pointer items-center justify-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 disabled:cursor-not-allowed disabled:opacity-50 ${
        BUTTON_VARIANTS[props.variant ?? "secondary"]
      } ${BUTTON_SIZES[props.size ?? "md"]} ${props.class ?? ""}`}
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

export type BadgeTone =
  | "neutral"
  | "accent"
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
  neutral: "bg-surface-elevated text-text-secondary border-transparent",
  accent: "bg-accent-soft text-accent-bright border-transparent",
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

export function Badge(props: ParentProps<{ tone?: BadgeTone; class?: string }>) {
  return (
    <span
      class={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide ${
        BADGE_TONES[props.tone ?? "neutral"]
      } ${props.class ?? ""}`}
    >
      {props.children}
    </span>
  );
}

export type CardPadding = "none" | "sm" | "md" | "lg";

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
  tonal?: boolean;
  interactive?: boolean;
  padding?: CardPadding;
  children?: JSX.Element;
};

export function Card(props: CardProps) {
  const rest = omit(
    props,
    "hero",
    "calm",
    "chart",
    "tonal",
    "interactive",
    "padding",
    "class",
    "children"
  );
  const variantClass = () => {
    if (props.hero) return `hero-card ${props.padding ? CARD_PADDING[props.padding] : "p-6"}`;
    if (props.calm) return `reflection-card ${CARD_PADDING[props.padding ?? "lg"]}`;
    if (props.chart) return `chart-card ${CARD_PADDING[props.padding ?? "md"]}`;
    const pad = CARD_PADDING[props.padding ?? "md"];
    if (props.tonal) {
      const hover = props.interactive ? "cursor-pointer tonal-panel-interactive" : "";
      return `tonal-panel ${pad} ${hover}`;
    }
    const hover = props.interactive
      ? "cursor-pointer transition hover:border-border-strong hover:-translate-y-0.5 hover:bg-surface-elevated/70 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
      : "";
    return `rounded-[20px] border border-border bg-surface ${pad} ${hover}`;
  };

  return (
    <div class={`${variantClass()} ${props.class ?? ""}`} {...rest}>
      {props.children}
    </div>
  );
}

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  badge?: number;
}

export function SegmentedControl<T extends string>(props: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  class?: string;
  ariaLabel?: string;
}) {
  return (
    <div
      role="group"
      aria-label={props.ariaLabel}
      class={`inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full bg-surface-calm p-1 ${
        props.class ?? ""
      }`}
    >
      <For each={props.options}>
        {(opt) => {
          const active = () => props.value === opt.value;
          return (
            <button
              type="button"
              onClick={() => props.onChange(opt.value)}
              aria-pressed={active() ? "true" : "false"}
              class={`inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 sm:min-h-[34px] sm:px-3 ${
                active()
                  ? "bg-surface-elevated text-text shadow-sm ring-1 ring-border"
                  : "text-muted hover:text-text-secondary"
              }`}
            >
              <span>{opt.label}</span>
              <Show when={typeof opt.badge === "number" && opt.badge > 0}>
                <span class="num rounded-full bg-accent-soft px-1.5 py-0.2 text-[10px] font-semibold text-accent-bright">
                  {opt.badge}
                </span>
              </Show>
            </button>
          );
        }}
      </For>
    </div>
  );
}

const BASE_FIELD_CLASS =
  "min-h-[44px] sm:min-h-[38px] w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-base text-text placeholder:text-muted outline-none transition focus:border-accent/60 focus:ring-2 focus:ring-accent/20 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm";

export function Field(props: {
  label?: string;
  hint?: string;
  error?: string;
  children: JSX.Element;
  class?: string;
}) {
  return (
    <div class={`flex flex-col gap-1.5 ${props.class ?? ""}`}>
      <Show when={props.label}>
        <label class="text-xs font-medium tracking-wide text-text-secondary">{props.label}</label>
      </Show>
      {props.children}
      <Show when={props.hint && !props.error}>
        <p class="text-xs text-muted">{props.hint}</p>
      </Show>
      <Show when={props.error}>
        <p class="text-xs text-rose">{props.error}</p>
      </Show>
    </div>
  );
}

export function Input(props: JSX.InputHTMLAttributes<HTMLInputElement>) {
  const rest = omit(props, "class");
  return <input class={`${BASE_FIELD_CLASS} ${props.class ?? ""}`} {...rest} />;
}

export function Select(
  props: JSX.SelectHTMLAttributes<HTMLSelectElement> & { children?: JSX.Element }
) {
  const rest = omit(props, "class", "children");
  return (
    <select class={`${BASE_FIELD_CLASS} cursor-pointer ${props.class ?? ""}`} {...rest}>
      {props.children}
    </select>
  );
}

export function Textarea(props: JSX.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const rest = omit(props, "class");
  return (
    <textarea class={`${BASE_FIELD_CLASS} min-h-[88px] resize-y ${props.class ?? ""}`} {...rest} />
  );
}

export function ProgressBar(props: {
  pct: number;
  tone?: "accent" | "amber" | "rose" | "blue" | "violet" | "sage" | "teal" | "terracotta" | "cerulean";
  bandRange?: [number, number];
  class?: string;
}) {
  const fill = () => {
    const t = props.tone ?? "accent";
    if (t === "rose") return "bg-rose";
    if (t === "amber") return "bg-amber";
    if (t === "blue") return "bg-blue";
    if (t === "violet") return "bg-violet";
    if (t === "sage") return "bg-sage";
    if (t === "teal") return "bg-teal";
    if (t === "terracotta") return "bg-terracotta";
    if (t === "cerulean") return "bg-cerulean";
    return "bg-accent";
  };
  const clamped = () => Math.max(0, Math.min(100, props.pct));
  return (
    <div class={`relative h-1.5 w-full overflow-hidden rounded-full bg-track ${props.class ?? ""}`}>
      <Show when={props.bandRange}>
        {(range) => (
          <div
            aria-hidden="true"
            class="pointer-events-none absolute top-0 bottom-0 border-x border-text/20 bg-text/[0.06]"
            style={{
              left: `${Math.max(0, Math.min(100, range()[0]))}%`,
              width: `${Math.max(0, Math.min(100, range()[1] - range()[0]))}%`,
            }}
          />
        )}
      </Show>
      <div
        class={`h-full rounded-full transition-all duration-300 motion-reduce:transition-none ${fill()}`}
        style={{ width: `${clamped()}%` }}
      />
    </div>
  );
}

export function EmptyState(props: {
  icon?: JSX.Element;
  title: string;
  description?: string;
  action?: JSX.Element;
  class?: string;
}) {
  return (
    <div
      class={`flex flex-col items-center justify-center rounded-[20px] bg-surface-calm/80 px-6 py-10 text-center ${
        props.class ?? ""
      }`}
    >
      <Show when={props.icon}>
        <div class="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-surface-elevated text-text-secondary">
          {props.icon}
        </div>
      </Show>
      <div class="font-display text-base font-medium tracking-tight text-text">{props.title}</div>
      <Show when={props.description}>
        <p class="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{props.description}</p>
      </Show>
      <Show when={props.action}>
        <div class="mt-4">{props.action}</div>
      </Show>
    </div>
  );
}

export interface SkeletonProps {
  variant?: "rect" | "text" | "circle";
  lines?: number;
  class?: string;
  "aria-label"?: string;
}

export function Skeleton(props: SkeletonProps) {
  const variant = () => props.variant ?? "rect";
  const lineCount = () => {
    const raw = props.lines;
    if (typeof raw !== "number" || !Number.isFinite(raw)) return 1;
    return Math.max(1, Math.floor(raw));
  };
  const label = () => props["aria-label"]?.trim() ?? "";
  const hasLabel = () => label().length > 0;
  const singleBaseClass = () => {
    const v = variant();
    if (v === "circle") return "skeleton skeleton-circle";
    if (v === "text") return "skeleton skeleton-text";
    return "skeleton";
  };
  const lineIndices = () => Array.from({ length: lineCount() }, (_, i) => i);

  return (
    <Show
      when={variant() === "text" && lineCount() > 1}
      fallback={
        <div
          role={hasLabel() ? "status" : undefined}
          aria-label={hasLabel() ? label() : undefined}
          aria-hidden={hasLabel() ? undefined : "true"}
          class={`${singleBaseClass()} ${props.class ?? ""}`.trim()}
        />
      }
    >
      <div
        role={hasLabel() ? "status" : undefined}
        aria-label={hasLabel() ? label() : undefined}
        aria-hidden={hasLabel() ? undefined : "true"}
        class={`flex flex-col gap-2 ${props.class ?? ""}`.trim()}
      >
        <For each={lineIndices()}>
          {(idx) => (
            <span
              aria-hidden="true"
              class={`skeleton skeleton-text ${idx === lineCount() - 1 ? "w-3/4" : "w-full"}`}
            />
          )}
        </For>
      </div>
    </Show>
  );
}

export function PageSkeleton(props?: { rows?: number; class?: string }) {
  const rowCount = () => {
    const raw = props?.rows;
    if (raw === undefined) return 3;
    if (typeof raw !== "number" || !Number.isFinite(raw)) return 0;
    return Math.max(0, Math.floor(raw));
  };
  const count = () => Array.from({ length: rowCount() }, (_, i) => i);
  return (
    <div
      role="status"
      aria-label="Loading content"
      class={`flex flex-col gap-4 ${props?.class ?? ""}`.trim()}
    >
      <Skeleton class="h-32 w-full rounded-[20px]" />
      <For each={count()}>
        {() => <Skeleton class="h-24 w-full rounded-[20px]" />}
      </For>
    </div>
  );
}
