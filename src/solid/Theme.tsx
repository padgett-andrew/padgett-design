import {
  type Accessor,
  createContext,
  createEffect,
  createMemo,
  createSignal,
  type ParentProps,
  useContext,
} from "solid-js";
import { IOS_STATUS_BAR_STYLES, THEME_META_COLORS } from "../tokens";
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
  const lightMq = window.matchMedia("(prefers-color-scheme: light)");
  if (lightMq?.matches) return "light";
  const darkMq = window.matchMedia("(prefers-color-scheme: dark)");
  if (darkMq?.matches) return "dark";
  return fallback;
}

function readBrowserPreference(storageKey: string, fallback: ThemePreference): ThemePreference {
  if (typeof window === "undefined") return fallback;
  try {
    const stored = window.localStorage.getItem(storageKey);
    if (stored !== null) return normalizePref(stored, fallback);
  } catch {
    // Ignore restricted storage environments.
  }
  const domPref =
    typeof document !== "undefined"
      ? document.documentElement.getAttribute("data-theme-preference")
      : null;
  return domPref ? normalizePref(domPref, fallback) : fallback;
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

  const statusMeta = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
  if (statusMeta) {
    statusMeta.setAttribute(
      "content",
      resolved === "light" ? IOS_STATUS_BAR_STYLES.light : IOS_STATUS_BAR_STYLES.dark
    );
  }
}

/**
 * Hydration-safe theme provider: initializes deterministically to match SSR
 * markup, then synchronizes stored preference and OS color-scheme on mount.
 */
export function ThemeProvider(
  props: ParentProps<{
    storageKey?: string | undefined;
    defaultPreference?: ThemePreference | "auto" | undefined;
    fallbackTheme?: ResolvedTheme | undefined;
  }>
) {
  const storageKey = () => props.storageKey ?? "pd-theme";
  const defaultPref = (): ThemePreference => normalizePref(props.defaultPreference, "system");
  const fallbackTheme = (): ResolvedTheme => (props.fallbackTheme === "light" ? "light" : "dark");

  const [preference, setPreferenceSignal] = createSignal<ThemePreference>(defaultPref());
  const [systemTheme, setSystemTheme] = createSignal<ResolvedTheme>(fallbackTheme());
  const [mounted, setMounted] = createSignal(false);

  createEffect(
    () => ({ key: storageKey(), def: defaultPref(), fallback: fallbackTheme() }),
    ({ key, def, fallback }) => {
      if (typeof window === "undefined") return;
      setPreferenceSignal(readBrowserPreference(key, def));
      setSystemTheme(getSystemTheme(fallback));
      setMounted(true);
    }
  );

  createEffect(
    () => fallbackTheme(),
    (fallback) => {
      setSystemTheme(getSystemTheme(fallback));
      if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
      const lightMq = window.matchMedia("(prefers-color-scheme: light)");
      const darkMq = window.matchMedia("(prefers-color-scheme: dark)");
      const onChange = () => setSystemTheme(getSystemTheme(fallback));
      const cleanups: Array<() => void> = [];
      for (const mq of [lightMq, darkMq]) {
        if (mq && typeof mq.addEventListener === "function") {
          mq.addEventListener("change", onChange);
          cleanups.push(() => {
            if (typeof mq.removeEventListener === "function") {
              mq.removeEventListener("change", onChange);
            }
          });
        }
      }
      return () => {
        for (const dispose of cleanups) dispose();
      };
    }
  );

  createEffect(
    () => ({ key: storageKey(), fallback: defaultPref() }),
    ({ key, fallback }) => {
      if (typeof window === "undefined") return;
      const onStorage = (e: StorageEvent) => {
        if (e.key === key) {
          setPreferenceSignal(normalizePref(e.newValue, fallback));
        }
      };
      window.addEventListener("storage", onStorage);
      return () => window.removeEventListener("storage", onStorage);
    }
  );

  const resolved = createMemo<ResolvedTheme>(() => {
    const pref = preference();
    return pref === "system" ? systemTheme() : pref;
  });

  createEffect(
    () => ({ isMounted: mounted(), pref: preference(), mode: resolved(), key: storageKey() }),
    ({ isMounted, pref, mode, key }) => {
      if (!isMounted) return;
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
    setMounted(true);
    setPreferenceSignal(normalizePref(next, defaultPref()));
  };

  const toggle = () => {
    setMounted(true);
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

const THEME_OPTIONS = [
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
  { value: "system", label: "Auto" },
] as const;

export function ThemeSegmentedControl(props: { class?: string | undefined }) {
  const { preference, setPreference } = useTheme();
  return (
    <SegmentedControl
      ariaLabel="Color theme"
      value={preference()}
      onChange={setPreference}
      class={props.class}
      options={THEME_OPTIONS}
    />
  );
}

export function ThemeToggleButton(props: { class?: string | undefined }) {
  const { resolved, toggle } = useTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={resolved() === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      title={resolved() === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      class={[
        "inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[var(--pd-radius-control)] border border-border-strong bg-surface-raised text-text-secondary shadow-raised transition motion-reduce:transition-none hover:bg-surface-hover hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:h-10 sm:w-10",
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
