/**
 * Machine-readable canonical tokens, chart palette helpers, and CSP-hashable
 * theme bootstrap builder for @apadgett/design.
 *
 * Runtime-agnostic (zero Node-only imports): safe in Cloudflare Workers,
 * browsers, Astro SSG, and Node scripts. Verified 100% in sync with
 * src/css/tokens.css, src/css/accents.css, and tokens.json by automated tests.
 */

export type TokenThemeMode = "dark" | "light";

export const ALL_ACCENTS = [
  "blue",
  "sage",
  "plum",
  "terracotta",
  "cerulean",
  "teal",
  "amber",
  "violet",
] as const;

export type AccentName = (typeof ALL_ACCENTS)[number];

export const ALL_MINERAL_HUES = [...ALL_ACCENTS, "rose"] as const;

export type MineralHue = (typeof ALL_MINERAL_HUES)[number];

export const APP_ACCENTS = {
  "apadgett-com": "blue",
  "personal-finance": "sage",
  "padgett-home": "plum",
  weather: "cerulean",
  macros: "terracotta",
} as const satisfies Record<string, AccentName>;

export const THEME_META_COLORS = {
  light: "#f6f4ef",
  dark: "#0d1016",
} as const;

export const IOS_STATUS_BAR_STYLES = {
  light: "default",
  dark: "black-translucent",
} as const;

export interface MineralTokenSet {
  readonly base: string;
  readonly bright: string;
  readonly soft: string;
  readonly on: string;
}

export interface AccentGlowSet {
  readonly primary: string;
  readonly secondary: string;
}

export interface SanctuaryThemePalette {
  readonly surfaces: {
    readonly bg: string;
    readonly bgOuter: string;
    readonly surface: string;
    readonly surfaceElevated: string;
    readonly surfaceHover: string;
    readonly surfaceCalm: string;
    readonly surfaceGlass: string;
    readonly surfaceSheet: string;
  };
  readonly borders: {
    readonly border: string;
    readonly borderStrong: string;
  };
  readonly text: {
    readonly text: string;
    readonly textSecondary: string;
    readonly muted: string;
  };
  readonly minerals: Record<MineralHue, MineralTokenSet>;
  readonly status: {
    readonly up: string;
    readonly upSoft: string;
    readonly down: string;
    readonly downSoft: string;
    readonly checking: string;
    readonly checkingSoft: string;
  };
  readonly ui: {
    readonly track: string;
    readonly handle: string;
    readonly skeleton: string;
    readonly skeletonShine: string;
    readonly toastSuccessBg: string;
    readonly toastErrorBg: string;
  };
  readonly chart: {
    readonly grid: string;
    readonly axis: string;
    readonly crosshair: string;
    readonly dotStroke: string;
    readonly hoverBand: string;
  };
  readonly glows: Record<AccentName, AccentGlowSet>;
}

const DARK_MINERALS: Record<MineralHue, MineralTokenSet> = {
  blue: { base: "#7bbbe3", bright: "#a3d2ee", soft: "rgba(123, 187, 227, 0.14)", on: "#071520" },
  sage: { base: "#58a484", bright: "#83c6a7", soft: "rgba(88, 164, 132, 0.13)", on: "#071a12" },
  plum: { base: "#b87aa8", bright: "#cf99c1", soft: "rgba(184, 122, 168, 0.14)", on: "#1a0d17" },
  violet: { base: "#afa2e8", bright: "#c7bef1", soft: "rgba(175, 162, 232, 0.13)", on: "#120d22" },
  amber: { base: "#dfb267", bright: "#ecc98e", soft: "rgba(223, 178, 103, 0.13)", on: "#1c1205" },
  rose: { base: "#e5929a", bright: "#f0b2b8", soft: "rgba(229, 146, 154, 0.13)", on: "#1a0709" },
  teal: { base: "#6ec2b9", bright: "#95d5ce", soft: "rgba(110, 194, 185, 0.13)", on: "#061816" },
  terracotta: {
    base: "#d88464",
    bright: "#ebb098",
    soft: "rgba(216, 132, 100, 0.14)",
    on: "#1c0c06",
  },
  cerulean: {
    base: "#6aa0cc",
    bright: "#8cc0ea",
    soft: "rgba(106, 160, 204, 0.14)",
    on: "#09131d",
  },
};

const LIGHT_MINERALS: Record<MineralHue, MineralTokenSet> = {
  blue: { base: "#276084", bright: "#1d4a66", soft: "rgba(39, 96, 132, 0.11)", on: "#fcfbf9" },
  sage: { base: "#376a54", bright: "#2a5543", soft: "rgba(55, 106, 84, 0.1)", on: "#fcfbf9" },
  plum: { base: "#6b3a5e", bright: "#542b49", soft: "rgba(107, 58, 94, 0.11)", on: "#fcfbf9" },
  violet: { base: "#5c4a97", bright: "#48387c", soft: "rgba(92, 74, 151, 0.1)", on: "#fcfbf9" },
  amber: { base: "#7a4d10", bright: "#603b0a", soft: "rgba(162, 108, 30, 0.11)", on: "#fcfbf9" },
  rose: { base: "#983241", bright: "#7d2533", soft: "rgba(152, 50, 65, 0.1)", on: "#fcfbf9" },
  teal: { base: "#1d605d", bright: "#154b48", soft: "rgba(29, 96, 93, 0.1)", on: "#fcfbf9" },
  terracotta: {
    base: "#a85134",
    bright: "#8a3f26",
    soft: "rgba(168, 81, 52, 0.11)",
    on: "#fcfbf9",
  },
  cerulean: {
    base: "#2f6b99",
    bright: "#22547c",
    soft: "rgba(47, 107, 153, 0.12)",
    on: "#fafaf8",
  },
};

export const SANCTUARY_TOKENS = {
  dark: {
    surfaces: {
      bg: "#0d1016",
      bgOuter: "#0d1016",
      surface: "#151922",
      surfaceElevated: "#1d2330",
      surfaceHover: "#252c3b",
      surfaceCalm: "#181e2a",
      surfaceGlass: "rgba(13, 16, 22, 0.84)",
      surfaceSheet: "#131720",
    },
    borders: {
      border: "rgba(235, 240, 250, 0.07)",
      borderStrong: "rgba(235, 240, 250, 0.13)",
    },
    text: {
      text: "#edf0f5",
      textSecondary: "#b6bfce",
      muted: "#8e99ad",
    },
    minerals: DARK_MINERALS,
    status: {
      up: DARK_MINERALS.sage.base,
      upSoft: DARK_MINERALS.sage.soft,
      down: DARK_MINERALS.rose.base,
      downSoft: DARK_MINERALS.rose.soft,
      checking: DARK_MINERALS.amber.base,
      checkingSoft: DARK_MINERALS.amber.soft,
    },
    ui: {
      track: "rgba(235, 240, 250, 0.09)",
      handle: "rgba(235, 240, 250, 0.2)",
      skeleton: "rgba(235, 240, 250, 0.07)",
      skeletonShine: "rgba(235, 240, 250, 0.14)",
      toastSuccessBg: "rgba(18, 36, 31, 0.96)",
      toastErrorBg: "rgba(42, 22, 26, 0.96)",
    },
    chart: {
      grid: "rgba(235, 240, 250, 0.06)",
      axis: "#96a1b4",
      crosshair: "rgba(235, 240, 250, 0.26)",
      dotStroke: "#151922",
      hoverBand: "rgba(235, 240, 250, 0.04)",
    },
    glows: {
      blue: { primary: "rgba(123, 187, 227, 0.11)", secondary: "rgba(88, 164, 132, 0.05)" },
      sage: { primary: "rgba(88, 164, 132, 0.1)", secondary: "rgba(123, 187, 227, 0.05)" },
      plum: { primary: "rgba(184, 122, 168, 0.1)", secondary: "rgba(123, 187, 227, 0.05)" },
      teal: { primary: "rgba(110, 194, 185, 0.11)", secondary: "rgba(123, 187, 227, 0.05)" },
      amber: { primary: "rgba(223, 178, 103, 0.1)", secondary: "rgba(88, 164, 132, 0.05)" },
      terracotta: { primary: "rgba(216, 132, 100, 0.11)", secondary: "rgba(88, 164, 132, 0.05)" },
      cerulean: { primary: "rgba(106, 160, 204, 0.13)", secondary: "rgba(110, 194, 185, 0.07)" },
      violet: { primary: "rgba(175, 162, 232, 0.1)", secondary: "rgba(123, 187, 227, 0.05)" },
    },
  } satisfies SanctuaryThemePalette,
  light: {
    surfaces: {
      bg: "#f6f4ef",
      bgOuter: "#f6f4ef",
      surface: "#fcfbf9",
      surfaceElevated: "#efece5",
      surfaceHover: "#e6e2d9",
      surfaceCalm: "#f2efe8",
      surfaceGlass: "rgba(246, 244, 239, 0.86)",
      surfaceSheet: "#fcfbf9",
    },
    borders: {
      border: "rgba(28, 25, 23, 0.08)",
      borderStrong: "rgba(28, 25, 23, 0.14)",
    },
    text: {
      text: "#1c1e22",
      textSecondary: "#474c54",
      muted: "#5d626b",
    },
    minerals: LIGHT_MINERALS,
    status: {
      up: LIGHT_MINERALS.sage.base,
      upSoft: LIGHT_MINERALS.sage.soft,
      down: LIGHT_MINERALS.rose.base,
      downSoft: LIGHT_MINERALS.rose.soft,
      checking: LIGHT_MINERALS.amber.base,
      checkingSoft: LIGHT_MINERALS.amber.soft,
    },
    ui: {
      track: "rgba(28, 25, 23, 0.08)",
      handle: "rgba(28, 25, 23, 0.18)",
      skeleton: "rgba(28, 25, 23, 0.06)",
      skeletonShine: "rgba(255, 255, 255, 0.65)",
      toastSuccessBg: "rgba(238, 245, 241, 0.98)",
      toastErrorBg: "rgba(250, 239, 240, 0.98)",
    },
    chart: {
      grid: "rgba(28, 25, 23, 0.07)",
      axis: "#555a63",
      crosshair: "rgba(28, 25, 23, 0.26)",
      dotStroke: "#fcfbf9",
      hoverBand: "rgba(28, 25, 23, 0.04)",
    },
    glows: {
      blue: { primary: "rgba(39, 96, 132, 0.08)", secondary: "rgba(55, 106, 84, 0.04)" },
      sage: { primary: "rgba(55, 106, 84, 0.065)", secondary: "rgba(168, 114, 34, 0.035)" },
      plum: { primary: "rgba(107, 58, 94, 0.08)", secondary: "rgba(92, 74, 151, 0.04)" },
      teal: { primary: "rgba(29, 96, 93, 0.075)", secondary: "rgba(39, 96, 132, 0.04)" },
      amber: { primary: "rgba(162, 108, 30, 0.075)", secondary: "rgba(55, 106, 84, 0.035)" },
      terracotta: { primary: "rgba(168, 81, 52, 0.065)", secondary: "rgba(55, 106, 84, 0.035)" },
      cerulean: { primary: "rgba(47, 107, 153, 0.09)", secondary: "rgba(29, 96, 93, 0.05)" },
      violet: { primary: "rgba(92, 74, 151, 0.075)", secondary: "rgba(39, 96, 132, 0.04)" },
    },
  } satisfies SanctuaryThemePalette,
  typography: {
    display:
      '"Newsreader Variable", "New York", "Iowan Old Style", "Palatino Linotype", Georgia, ui-serif, serif',
    sans: '"Plus Jakarta Sans Variable", -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif',
    mono: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  },
  radii: {
    hero: "24px",
    xl: "22px",
    lg: "18px",
    md: "14px",
    sm: "10px",
  },
} as const;

export interface ChartThemePalette {
  readonly isLight: boolean;
  readonly bg: string;
  readonly surface: string;
  readonly surfaceCalm: string;
  readonly border: string;
  readonly borderStrong: string;
  readonly text: string;
  readonly textSecondary: string;
  readonly muted: string;
  readonly grid: string;
  readonly axis: string;
  readonly crosshair: string;
  readonly dotStroke: string;
  readonly hoverBand: string;
  readonly tooltipBg: string;
  readonly tooltipBorder: string;
  readonly tooltipText: string;
  readonly accent: string;
  readonly accentBright: string;
  readonly accentSoft: string;
  readonly onAccent: string;
  readonly blue: string;
  readonly sage: string;
  readonly plum: string;
  readonly violet: string;
  readonly amber: string;
  readonly rose: string;
  readonly teal: string;
  readonly terracotta: string;
  readonly cerulean: string;
}

/**
 * Returns semantic chart colors for a resolved theme and signature accent,
 * eliminating local hex lookup tables in chart and OG-image renderers.
 */
export function getChartTheme(
  resolved: TokenThemeMode,
  accent: AccentName = "blue"
): ChartThemePalette {
  const palette = SANCTUARY_TOKENS[resolved];
  const accentSet = palette.minerals[accent];
  return {
    isLight: resolved === "light",
    bg: palette.surfaces.bg,
    surface: palette.surfaces.surface,
    surfaceCalm: palette.surfaces.surfaceCalm,
    border: palette.borders.border,
    borderStrong: palette.borders.borderStrong,
    text: palette.text.text,
    textSecondary: palette.text.textSecondary,
    muted: palette.text.muted,
    grid: palette.chart.grid,
    axis: palette.chart.axis,
    crosshair: palette.chart.crosshair,
    dotStroke: palette.chart.dotStroke,
    hoverBand: palette.chart.hoverBand,
    tooltipBg: palette.surfaces.surface,
    tooltipBorder: palette.borders.borderStrong,
    tooltipText: palette.text.text,
    accent: accentSet.base,
    accentBright: accentSet.bright,
    accentSoft: accentSet.soft,
    onAccent: accentSet.on,
    blue: palette.minerals.blue.base,
    sage: palette.minerals.sage.base,
    plum: palette.minerals.plum.base,
    violet: palette.minerals.violet.base,
    amber: palette.minerals.amber.base,
    rose: palette.minerals.rose.base,
    teal: palette.minerals.teal.base,
    terracotta: palette.minerals.terracotta.base,
    cerulean: palette.minerals.cerulean.base,
  };
}

export interface ThemeInitScriptOptions {
  readonly storageKey?: string;
  readonly cookieName?: string;
  readonly defaultTheme?: "light" | "dark" | "auto" | "system";
  readonly fallbackTheme?: TokenThemeMode;
}

/**
 * Builds a deterministic, CSP-hashable (SHA-256 / nonce) inline theme-boot script
 * matching `src/theme-init.js` behavior for SSR and hash-CSP apps.
 */
export function createThemeInitScript(opts: ThemeInitScriptOptions = {}): string {
  const storageKey = opts.storageKey ?? opts.cookieName ?? "pd-theme";
  const cookieName = opts.cookieName;
  const rawDefault = opts.defaultTheme ?? "auto";
  const defaultPref = rawDefault === "auto" ? "system" : rawDefault;
  const fallbackTheme = opts.fallbackTheme ?? "dark";

  const storageKeyJson = JSON.stringify(storageKey);
  const defaultPrefJson = JSON.stringify(defaultPref);
  const fallbackJson = JSON.stringify(fallbackTheme);
  const lightHex = JSON.stringify(THEME_META_COLORS.light);
  const darkHex = JSON.stringify(THEME_META_COLORS.dark);
  const lightBar = JSON.stringify(IOS_STATUS_BAR_STYLES.light);
  const darkBar = JSON.stringify(IOS_STATUS_BAR_STYLES.dark);

  const cookieLookup = cookieName
    ? `try{var ck=("; "+document.cookie).split("; "+${JSON.stringify(cookieName)}+"=");if(ck.length===2){var cv=ck.pop().split(";")[0].trim().toLowerCase();if(cv==="light"||cv==="dark"||cv==="system"||cv==="auto"){pref=cv==="auto"?"system":cv;fromCookie=true;}}}catch(_){}`
    : "";

  return `(function(){var pref=${defaultPrefJson};var fromCookie=false;${cookieLookup}if(!fromCookie){try{var saved=localStorage.getItem(${storageKeyJson});if(saved==="light"||saved==="dark"||saved==="system"||saved==="auto"){pref=saved==="auto"?"system":saved;}}catch(_){pref=${defaultPrefJson};}}var resolved=${fallbackJson};if(pref==="light"||pref==="dark"){resolved=pref;}else if(typeof window.matchMedia==="function"){resolved=window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";}var root=document.documentElement;root.classList.remove("light","dark");root.classList.add(resolved);root.setAttribute("data-theme",resolved);root.setAttribute("data-theme-preference",pref);try{if(window.navigator&&window.navigator.standalone){root.classList.add("is-ios-standalone");}}catch(_){}var metaTheme=document.querySelector('meta[name="theme-color"]');if(metaTheme){metaTheme.setAttribute("content",resolved==="light"?${lightHex}:${darkHex});}var statusMeta=document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');if(statusMeta){statusMeta.setAttribute("content",resolved==="light"?${lightBar}:${darkBar});}})();`;
}
