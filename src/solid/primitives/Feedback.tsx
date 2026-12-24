import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";

export function EmptyState(props: {
  icon?: JSX.Element | undefined;
  title: string;
  description?: string | undefined;
  action?: JSX.Element | undefined;
  class?: string | undefined;
}) {
  return (
    <div
      class={[
        "flex flex-col items-center justify-center rounded-[var(--pd-radius-card)] bg-surface-calm/80 px-6 py-10 text-center",
        props.class,
      ]}
    >
      <Show when={props.icon}>
        <div class="mb-3 flex h-11 w-11 items-center justify-center rounded-[var(--pd-radius-control)] bg-surface-raised text-text-secondary shadow-raised">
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
  variant?: "rect" | "text" | "circle" | undefined;
  lines?: number | undefined;
  class?: string | undefined;
  "aria-label"?: string | undefined;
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
          class={[singleBaseClass(), props.class]}
        />
      }
    >
      <div
        role={hasLabel() ? "status" : undefined}
        aria-label={hasLabel() ? label() : undefined}
        aria-hidden={hasLabel() ? undefined : "true"}
        class={["flex flex-col gap-2", props.class]}
      >
        <For each={lineIndices()}>
          {(idx) => (
            <span
              aria-hidden="true"
              class={["skeleton skeleton-text", idx === lineCount() - 1 ? "w-3/4" : "w-full"]}
            />
          )}
        </For>
      </div>
    </Show>
  );
}

export function PageSkeleton(props?: { rows?: number | undefined; class?: string | undefined }) {
  const rowCount = () => {
    const raw = props?.rows;
    if (raw === undefined) return 3;
    if (typeof raw !== "number" || !Number.isFinite(raw)) return 0;
    return Math.max(0, Math.floor(raw));
  };
  const count = () => Array.from({ length: rowCount() }, (_, i) => i);
  return (
    <div role="status" aria-label="Loading content" class={["flex flex-col gap-4", props?.class]}>
      <Skeleton class="h-32 w-full rounded-[var(--pd-radius-card)]" />
      <For each={count()}>
        {() => <Skeleton class="h-24 w-full rounded-[var(--pd-radius-card)]" />}
      </For>
    </div>
  );
}
