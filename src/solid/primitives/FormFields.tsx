import type { JSX } from "@solidjs/web";
import { createContext, createUniqueId, omit, Show, useContext } from "solid-js";

const BASE_FIELD_CLASS =
  "min-h-[44px] sm:min-h-[38px] w-full rounded-[var(--pd-radius-sm)] border border-border bg-surface-elevated px-3 py-2 text-base text-text placeholder:text-muted outline-none transition focus:border-accent/60 focus:ring-2 focus:ring-accent/20 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm";

interface FieldContextValue {
  id: () => string;
  describedBy: () => string | undefined;
  hasError: () => boolean;
}

const FieldContext = createContext<FieldContextValue | null>(null);

export function Field(props: {
  label?: string;
  for?: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: JSX.Element;
  class?: string;
}) {
  const autoId = createUniqueId();
  const controlId = () => props.for ?? props.htmlFor ?? autoId;
  const hintId = () => (props.hint && !props.error ? `${controlId()}-hint` : undefined);
  const errorId = () => (props.error ? `${controlId()}-error` : undefined);
  const describedBy = () => errorId() ?? hintId();
  const hasError = () => Boolean(props.error);

  return (
    <FieldContext value={{ id: controlId, describedBy, hasError }}>
      <div class={["flex flex-col gap-1.5", props.class]}>
        <Show when={props.label}>
          <label for={controlId()} class="text-xs font-medium tracking-wide text-text-secondary">
            {props.label}
          </label>
        </Show>
        {props.children}
        <Show when={props.hint && !props.error}>
          <p id={hintId()} class="text-xs text-muted">
            {props.hint}
          </p>
        </Show>
        <Show when={props.error}>
          <p id={errorId()} role="alert" class="text-xs text-rose">
            {props.error}
          </p>
        </Show>
      </div>
    </FieldContext>
  );
}

export function Input(props: JSX.InputHTMLAttributes<HTMLInputElement>) {
  const field = useContext(FieldContext);
  const rest = omit(props, "class", "id", "aria-describedby", "aria-invalid");
  return (
    <input
      id={props.id ?? field?.id()}
      aria-describedby={props["aria-describedby"] ?? field?.describedBy()}
      aria-invalid={props["aria-invalid"] ?? (field?.hasError() ? "true" : undefined)}
      class={[BASE_FIELD_CLASS, props.class]}
      {...rest}
    />
  );
}

export function Select(
  props: JSX.SelectHTMLAttributes<HTMLSelectElement> & { children?: JSX.Element }
) {
  const field = useContext(FieldContext);
  const rest = omit(props, "class", "children", "id", "aria-describedby", "aria-invalid");
  return (
    <select
      id={props.id ?? field?.id()}
      aria-describedby={props["aria-describedby"] ?? field?.describedBy()}
      aria-invalid={props["aria-invalid"] ?? (field?.hasError() ? "true" : undefined)}
      class={[BASE_FIELD_CLASS, "cursor-pointer", props.class]}
      {...rest}
    >
      {props.children}
    </select>
  );
}

export function Textarea(props: JSX.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const field = useContext(FieldContext);
  const rest = omit(props, "class", "id", "aria-describedby", "aria-invalid");
  return (
    <textarea
      id={props.id ?? field?.id()}
      aria-describedby={props["aria-describedby"] ?? field?.describedBy()}
      aria-invalid={props["aria-invalid"] ?? (field?.hasError() ? "true" : undefined)}
      class={[BASE_FIELD_CLASS, "min-h-[88px] resize-y", props.class]}
      {...rest}
    />
  );
}
