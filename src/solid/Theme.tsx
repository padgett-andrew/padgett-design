import {
  type Accessor,
  createContext,
  createEffect,
  createMemo,
  createSignal,
  type ParentProps,
  useContext,
} from "solid-js";
import { THEME_META_COLORS } from "../tokens";
import { SegmentedControl } from "./primitives";

export type ThemePreference = "dark" | "light" | "system";
export type ResolvedTheme = "dark" | "light";

export interface ThemeContextValue {
  preference: Accessor<ThemePreference>;
  resolved: Accessor<ResolvedTheme>;
  setPreference: (pref: ThemePreference | "auto") => void;
  toggle: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function normalizePref(raw: string | null | undefined, fallback: ThemePreference): ThemePreference {
  if (raw === "light" || raw === "dark" || raw === "system") return raw;
  if (raw === "auto") return "system";
  return fallback;
}

function getSystemTheme(fallback: ResolvedTheme): ResolvedTheme {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return fallback;
  }
  const mq = window.matchMedia("(prefers-color-scheme: light)");
  if (!mq) return fallback;
  return mq.matches ? "light" : "dark";
}

function applyThemeToDom(resolved: ResolvedTheme, pref: ThemePreference): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.remove("light", "dark");
  root.classList.add(resolved);
  root.setAttribute("data-theme", resolved);
  root.setAttribute("data-theme-preference", pref);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute(
      "content",
      resolved === "light" ? THEME_META_COLORS.light : THEME_META_COLORS.dark
    );
  }
}

export function ThemeProvider(
  props: ParentProps<{
    storageKey?: string;
    defaultPreference?: ThemePreference;
    fallbackTheme?: ResolvedTheme;
  }>
) {
  const storageKey = () => props.storageKey ?? "pd-theme";
  const defaultPref = () => props.defaultPreference ?? "system";
  const fallbackTheme = () => props.fallbackTheme ?? "dark";

  const readInitial = (): ThemePreference => {
    if (typeof window === "undefined") return defaultPref();
    try {
      return normalizePref(window.localStorage.getItem(storageKey()), defaultPref());
    } catch {
      return defaultPref();
    }
  };

  const [preference, setPreferenceSignal] = createSignal<ThemePreference>(readInitial());
  const [systemTheme, setSystemTheme] = createSignal<ResolvedTheme>(
    getSystemTheme(fallbackTheme())
  );

  createEffect(
    () => true,
    () => {
      if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
      const mq = window.matchMedia("(prefers-color-scheme: light)");
      if (!mq || typeof mq.addEventListener !== "function") return;
      const onChange = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? "light" : "dark");
      mq.addEventListener("change", onChange);
      return () => {
        if (typeof mq.removeEventListener === "function") {
          mq.removeEventListener("change", onChange);
        }
      };
    }
  );

  const resolved = createMemo<ResolvedTheme>(() => {
    const pref = preference();
    return pref === "system" ? systemTheme() : pref;
  });

  createEffect(
    () => ({ pref: preference(), mode: resolved(), key: storageKey() }),
    ({ pref, mode, key }) => {
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(key, pref);
        } catch {
          // Ignore storage quota / privacy mode errors.
        }
      }
      applyThemeToDom(mode, pref);
    }
  );

  const setPreference = (next: ThemePreference | "auto") => {
    setPreferenceSignal(next === "auto" ? "system" : next);
  };

  const toggle = () => {
    setPreferenceSignal(resolved() === "dark" ? "light" : "dark");
  };

  return (
    <ThemeContext value={{ preference, resolved, setPreference, toggle }}>
      {props.children}
    </ThemeContext>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }
  return ctx;
}

export function ThemeSegmentedControl(props: { class?: string }) {
  const { preference, setPreference } = useTheme();
  return (
    <SegmentedControl
      ariaLabel="Color theme"
      value={preference()}
      onChange={setPreference}
      class={props.class}
      options={[
        { value: "dark", label: "Dark" },
        { value: "light", label: "Light" },
        { value: "system", label: "Auto" },
      ]}
    />
  );
}

export function ThemeToggleButton(props: { class?: string }) {
  const { resolved, toggle } = useTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={resolved() === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      title={resolved() === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      class={[
        "inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-border-strong bg-surface-elevated text-text-secondary transition hover:bg-surface-hover hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 sm:h-10 sm:w-10",
        props.class,
      ]}
    >
      {resolved() === "dark" ? (
        <svg
          viewBox="0 0 24 24"
          class="h-4 w-4"
          fill="none"
          stroke="currentColor"
          stroke-width="1.85"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41" />
        </svg>
      ) : (
        <svg
          viewBox="0 0 24 24"
          class="h-4 w-4"
          fill="none"
          stroke="currentColor"
          stroke-width="1.85"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z" />
        </svg>
      )}
    </button>
  );
}
