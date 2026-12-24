import type { JSX } from "@solidjs/web";
import {
  createContext,
  createEffect,
  createSignal,
  createUniqueId,
  omit,
  Show,
  useContext,
} from "solid-js";

const BASE_FIELD_CLASS =
  "min-h-[44px] sm:min-h-[38px] w-full rounded-[var(--pd-radius-control)] border border-border-strong bg-surface-sunken px-3 py-2 text-base text-text placeholder:text-muted outline-none transition motion-reduce:transition-none focus:border-accent-solid focus:bg-surface-raised focus:ring-2 focus:ring-accent-solid/35 aria-[invalid=true]:border-rose aria-[invalid=true]:focus:border-rose aria-[invalid=true]:focus:ring-rose/35 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm";

interface FieldContextValue {
  id: () => string;
  describedBy: () => string | undefined;
  hasError: () => boolean;
  registerControlId: (id: string | undefined) => void;
}

const FieldContext = createContext<FieldContextValue | null>(null);

function asStringAttr(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function mergeDescribedBy(
  callerValue: unknown,
  fieldValue: string | undefined
): string | undefined {
  const tokens = [asStringAttr(callerValue), fieldValue]
    .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
    .flatMap((v) => v.trim().split(/\s+/));
  if (tokens.length === 0) return undefined;
  return [...new Set(tokens)].join(" ");
}

function createFieldControlIdSync(field: FieldContextValue | null, getId: () => unknown): void {
  if (!field) return;
  createEffect(
    () => asStringAttr(getId()),
    (customId) => {
      field.registerControlId(customId);
      return () => {
        if (customId !== undefined) field.registerControlId(undefined);
      };
    }
  );
}

export function Field(props: {
  label?: string | undefined;
  for?: string | undefined;
  htmlFor?: string | undefined;
  hint?: string | undefined;
  error?: string | undefined;
  children: JSX.Element;
  class?: string | undefined;
}) {
  const autoId = createUniqueId();
  const [registeredId, setRegisteredId] = createSignal<string | undefined>(undefined);
  const controlId = () => props.for ?? props.htmlFor ?? registeredId() ?? autoId;
  const hintId = () => (props.hint && !props.error ? `${controlId()}-hint` : undefined);
  const errorId = () => (props.error ? `${controlId()}-error` : undefined);
  const describedBy = () => errorId() ?? hintId();
  const hasError = () => Boolean(props.error);

  return (
    <FieldContext
      value={{ id: controlId, describedBy, hasError, registerControlId: setRegisteredId }}
    >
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
  createFieldControlIdSync(field, () => props.id);
  const rest = omit(props, "class", "id", "aria-describedby", "aria-invalid");
  return (
    <input
      id={props.id ?? field?.id()}
      aria-describedby={mergeDescribedBy(props["aria-describedby"], field?.describedBy())}
      aria-invalid={props["aria-invalid"] ?? (field?.hasError() ? "true" : undefined)}
      class={[BASE_FIELD_CLASS, props.class]}
      {...rest}
    />
  );
}

export function Select(
  props: JSX.SelectHTMLAttributes<HTMLSelectElement> & { children?: JSX.Element | undefined }
) {
  const field = useContext(FieldContext);
  createFieldControlIdSync(field, () => props.id);
  const rest = omit(props, "class", "children", "id", "aria-describedby", "aria-invalid");
  return (
    <select
      id={props.id ?? field?.id()}
      aria-describedby={mergeDescribedBy(props["aria-describedby"], field?.describedBy())}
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
  createFieldControlIdSync(field, () => props.id);
  const rest = omit(props, "class", "id", "aria-describedby", "aria-invalid");
  return (
    <textarea
      id={props.id ?? field?.id()}
      aria-describedby={mergeDescribedBy(props["aria-describedby"], field?.describedBy())}
      aria-invalid={props["aria-invalid"] ?? (field?.hasError() ? "true" : undefined)}
      class={[BASE_FIELD_CLASS, "min-h-[88px] resize-y", props.class]}
      {...rest}
    />
  );
}
