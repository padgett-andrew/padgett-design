/**
 * Machine-readable canonical tokens, chart palette helpers, and CSP-hashable
 * theme bootstrap builder for @apadgett/design.
 *
 * GENERATED from src/tokens.source.ts — do not hand-edit (run `npm run build:tokens`).
 * Pure ESM JavaScript (zero TypeScript syntax, zero Node-only imports):
 * directly importable in plain Node 22/24, Cloudflare Workers, browsers,
 * Astro SSG, and Vite/Solid apps.
 */

export const ALL_ACCENTS = [
  "indigo",
  "blue",
  "sage",
  "plum",
  "terracotta",
  "cerulean",
  "teal",
  "amber",
  "violet",
];

export const ALL_MINERAL_HUES = [...ALL_ACCENTS, "rose"];

export const APP_ACCENTS = {
  "apadgett-com": "blue",
  "personal-finance": "sage",
  "padgett-home": "plum",
  weather: "cerulean",
  macros: "terracotta",
};

export const THEME_META_COLORS = { light: "#f5f3ee", dark: "#100f0e" };

export const IOS_STATUS_BAR_STYLES = {
  light: "default",
  dark: "black-translucent",
};

function mineral(solid, solidHover, onSolid, ink, bright, soft, on) {
  return { solid, solidHover, onSolid, ink, base: ink, bright, soft, on };
}

const DARK_MINERALS_BASE = {
  indigo: mineral(
    "#2d688d",
    "#35759d",
    "#ffffff",
    "#7bbbe3",
    "#a3d2ee",
    "rgba(123, 187, 227, 0.14)",
    "#071520"
  ),
  sage: mineral(
    "#1d7653",
    "#22825c",
    "#ffffff",
    "#62c69c",
    "#8fd9b9",
    "rgba(34, 130, 92, 0.15)",
    "#061b12"
  ),
  plum: mineral(
    "#a33f8a",
    "#b14896",
    "#ffffff",
    "#d992c7",
    "#e7b2d9",
    "rgba(177, 72, 150, 0.16)",
    "#210b1c"
  ),
  terracotta: mineral(
    "#bd4620",
    "#cb4e26",
    "#ffffff",
    "#eb9475",
    "#f4b59e",
    "rgba(203, 78, 38, 0.16)",
    "#220c05"
  ),
  cerulean: mineral(
    "#0e7291",
    "#137e9f",
    "#ffffff",
    "#5ec2e3",
    "#90d6ee",
    "rgba(19, 126, 159, 0.16)",
    "#061921"
  ),
  teal: mineral(
    "#10746c",
    "#148078",
    "#ffffff",
    "#5ec7be",
    "#8fdad3",
    "rgba(20, 128, 120, 0.15)",
    "#061917"
  ),
  amber: mineral(
    "#d99726",
    "#e4a63a",
    "#171104",
    "#e8b962",
    "#f2cf8c",
    "rgba(217, 151, 38, 0.15)",
    "#1c1304"
  ),
  violet: mineral(
    "#6850c8",
    "#755dd4",
    "#ffffff",
    "#b6a6f4",
    "#cfc4f8",
    "rgba(117, 93, 212, 0.16)",
    "#150e29"
  ),
  rose: mineral(
    "#bd3346",
    "#cc3b4f",
    "#ffffff",
    "#f0929c",
    "#f6b5bc",
    "rgba(204, 59, 79, 0.16)",
    "#24080c"
  ),
};
const DARK_MINERALS = { ...DARK_MINERALS_BASE, blue: DARK_MINERALS_BASE.indigo };

const LIGHT_MINERALS_BASE = {
  indigo: mineral(
    "#2b668c",
    "#215373",
    "#ffffff",
    "#276084",
    "#1d4a66",
    "rgba(39, 96, 132, 0.1)",
    "#fcfbf9"
  ),
  sage: mineral(
    "#1d7a55",
    "#166546",
    "#ffffff",
    "#176345",
    "#114e36",
    "rgba(29, 122, 85, 0.1)",
    "#ffffff"
  ),
  plum: mineral(
    "#8e3176",
    "#782663",
    "#ffffff",
    "#772562",
    "#5e1c4d",
    "rgba(142, 49, 118, 0.1)",
    "#ffffff"
  ),
  terracotta: mineral(
    "#c24822",
    "#a93c1a",
    "#ffffff",
    "#9d3919",
    "#802c12",
    "rgba(194, 72, 34, 0.1)",
    "#ffffff"
  ),
  cerulean: mineral(
    "#0d7494",
    "#09607c",
    "#ffffff",
    "#0b5e79",
    "#084a60",
    "rgba(13, 116, 148, 0.1)",
    "#ffffff"
  ),
  teal: mineral(
    "#117870",
    "#0d635c",
    "#ffffff",
    "#0e615a",
    "#0a4d47",
    "rgba(17, 120, 112, 0.1)",
    "#ffffff"
  ),
  amber: mineral(
    "#c07a0b",
    "#af6d07",
    "#140d02",
    "#7f4d06",
    "#663c04",
    "rgba(192, 122, 11, 0.12)",
    "#ffffff"
  ),
  violet: mineral(
    "#634bc2",
    "#523ca8",
    "#ffffff",
    "#503aa4",
    "#3e2b85",
    "rgba(99, 75, 194, 0.1)",
    "#ffffff"
  ),
  rose: mineral(
    "#be3044",
    "#a42537",
    "#ffffff",
    "#9e2335",
    "#801a29",
    "rgba(190, 48, 68, 0.1)",
    "#ffffff"
  ),
};
const LIGHT_MINERALS = { ...LIGHT_MINERALS_BASE, blue: LIGHT_MINERALS_BASE.indigo };

export const SANCTUARY_TOKENS = {
  dark: {
    surfaces: {
      bg: "#100f0e",
      bgOuter: "#100f0e",
      surfaceSunken: "#0a0908",
      surfacePanel: "#161513",
      surface: "#161513",
      surfaceCalm: "#1c1a17",
      surfaceRaised: "#23211e",
      surfaceElevated: "#23211e",
      surfaceHover: "#2b2824",
      surfaceGlass: "rgba(16, 15, 14, 0.84)",
      surfaceSheet: "#181614",
    },
    borders: { border: "rgba(245, 241, 234, 0.08)", borderStrong: "rgba(245, 241, 234, 0.15)" },
    text: {
      text: "#f2efe9",
      textSecondary: "#c4beb4",
      muted: "#a0998e",
    },
    minerals: DARK_MINERALS,
    status: {
      up: DARK_MINERALS.sage.ink,
      upSoft: DARK_MINERALS.sage.soft,
      down: DARK_MINERALS.rose.ink,
      downSoft: DARK_MINERALS.rose.soft,
      checking: DARK_MINERALS.amber.ink,
      checkingSoft: DARK_MINERALS.amber.soft,
    },
    ui: {
      track: "rgba(245, 241, 234, 0.09)",
      handle: "rgba(245, 241, 234, 0.22)",
      skeleton: "rgba(245, 241, 234, 0.07)",
      skeletonShine: "rgba(245, 241, 234, 0.14)",
      toastSuccessBg: "rgba(17, 34, 27, 0.96)",
      toastErrorBg: "rgba(42, 20, 23, 0.96)",
    },
    chart: {
      grid: "rgba(245, 241, 234, 0.07)",
      axis: "#a0998e",
      crosshair: "rgba(245, 241, 234, 0.28)",
      dotStroke: "#161513",
      hoverBand: "rgba(245, 241, 234, 0.045)",
    },
    glows: {
      indigo: { primary: "rgba(123, 187, 227, 0.11)", secondary: "rgba(34, 130, 92, 0.055)" },
      blue: { primary: "rgba(123, 187, 227, 0.11)", secondary: "rgba(34, 130, 92, 0.055)" },
      sage: { primary: "rgba(34, 130, 92, 0.13)", secondary: "rgba(123, 187, 227, 0.05)" },
      plum: { primary: "rgba(177, 72, 150, 0.13)", secondary: "rgba(123, 187, 227, 0.05)" },
      teal: { primary: "rgba(20, 128, 120, 0.13)", secondary: "rgba(19, 126, 159, 0.055)" },
      amber: { primary: "rgba(217, 151, 38, 0.12)", secondary: "rgba(34, 130, 92, 0.05)" },
      terracotta: { primary: "rgba(203, 78, 38, 0.14)", secondary: "rgba(217, 151, 38, 0.05)" },
      cerulean: { primary: "rgba(19, 126, 159, 0.15)", secondary: "rgba(20, 128, 120, 0.07)" },
      violet: { primary: "rgba(117, 93, 212, 0.13)", secondary: "rgba(123, 187, 227, 0.05)" },
    },
  },
  light: {
    surfaces: {
      bg: "#f5f3ee",
      bgOuter: "#f5f3ee",
      surfaceSunken: "#eae5db",
      surfaceCalm: "#f0ece3",
      surfacePanel: "#fbfaf7",
      surface: "#fbfaf7",
      surfaceRaised: "#ffffff",
      surfaceElevated: "#ffffff",
      surfaceHover: "#e5e0d5",
      surfaceGlass: "rgba(245, 243, 238, 0.86)",
      surfaceSheet: "#fcfbf9",
    },
    borders: { border: "rgba(26, 23, 20, 0.09)", borderStrong: "rgba(26, 23, 20, 0.16)" },
    text: {
      text: "#1a1917",
      textSecondary: "#45423d",
      muted: "#5b5750",
    },
    minerals: LIGHT_MINERALS,
    status: {
      up: LIGHT_MINERALS.sage.ink,
      upSoft: LIGHT_MINERALS.sage.soft,
      down: LIGHT_MINERALS.rose.ink,
      downSoft: LIGHT_MINERALS.rose.soft,
      checking: LIGHT_MINERALS.amber.ink,
      checkingSoft: LIGHT_MINERALS.amber.soft,
    },
    ui: {
      track: "rgba(26, 23, 20, 0.09)",
      handle: "rgba(26, 23, 20, 0.2)",
      skeleton: "rgba(26, 23, 20, 0.065)",
      skeletonShine: "rgba(255, 255, 255, 0.72)",
      toastSuccessBg: "rgba(236, 246, 240, 0.98)",
      toastErrorBg: "rgba(251, 239, 240, 0.98)",
    },
    chart: {
      grid: "rgba(26, 23, 20, 0.075)",
      axis: "#55514a",
      crosshair: "rgba(26, 23, 20, 0.28)",
      dotStroke: "#fbfaf7",
      hoverBand: "rgba(26, 23, 20, 0.04)",
    },
    glows: {
      indigo: { primary: "rgba(39, 96, 132, 0.08)", secondary: "rgba(29, 122, 85, 0.035)" },
      blue: { primary: "rgba(39, 96, 132, 0.08)", secondary: "rgba(29, 122, 85, 0.035)" },
      sage: { primary: "rgba(29, 122, 85, 0.065)", secondary: "rgba(192, 122, 11, 0.03)" },
      plum: { primary: "rgba(142, 49, 118, 0.07)", secondary: "rgba(99, 75, 194, 0.035)" },
      teal: { primary: "rgba(17, 120, 112, 0.07)", secondary: "rgba(13, 116, 148, 0.035)" },
      amber: { primary: "rgba(192, 122, 11, 0.07)", secondary: "rgba(29, 122, 85, 0.03)" },
      terracotta: { primary: "rgba(194, 72, 34, 0.065)", secondary: "rgba(192, 122, 11, 0.03)" },
      cerulean: { primary: "rgba(13, 116, 148, 0.08)", secondary: "rgba(17, 120, 112, 0.045)" },
      violet: { primary: "rgba(99, 75, 194, 0.07)", secondary: "rgba(39, 96, 132, 0.035)" },
    },
  },
  typography: {
    display:
      '"Newsreader Variable", "Newsreader Fallback", "New York", "Iowan Old Style", "Palatino Linotype", Georgia, ui-serif, serif',
    sans: '"Plus Jakarta Sans Variable", "Plus Jakarta Sans Fallback", -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif',
    mono: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  },
  typeScale: {
    display: "clamp(2rem, 1.5rem + 2vw, 3.25rem)",
    title: "clamp(1.375rem, 1.2rem + 0.75vw, 1.75rem)",
    heading: "1.125rem",
    body: "0.9375rem",
    caption: "0.8125rem",
    micro: "0.6875rem",
  },
  leading: {
    display: "1.08",
    title: "1.2",
    heading: "1.3",
    body: "1.55",
    caption: "1.45",
    micro: "1.35",
  },
  tracking: {
    display: "-0.025em",
    title: "-0.02em",
    heading: "-0.012em",
    micro: "0.08em",
  },
  spacing: {
    1: "0.25rem",
    2: "0.5rem",
    3: "0.75rem",
    4: "1rem",
    5: "1.25rem",
    6: "1.5rem",
    8: "2rem",
    10: "2.5rem",
    12: "3rem",
    section: "clamp(2rem, 1.5rem + 2vw, 3.5rem)",
  },
  radii: {
    hero: "20px",
    card: "16px",
    tile: "12px",
    control: "10px",
    pill: "9999px",
    xl: "16px",
    lg: "14px",
    md: "12px",
    sm: "10px",
  },
  motion: {
    durationFast: "140ms",
    durationBase: "220ms",
    durationSlow: "340ms",
    easeOut: "cubic-bezier(0.22, 1, 0.36, 1)",
    easeSpring: "cubic-bezier(0.34, 1.36, 0.64, 1)",
    easeIn: "cubic-bezier(0.4, 0, 1, 1)",
  },
};

/**
 * Returns semantic chart colors for a resolved theme and signature accent,
 * eliminating local hex lookup tables in chart and OG-image renderers.
 */
export function getChartTheme(resolved, accent = "indigo") {
  const palette = SANCTUARY_TOKENS[resolved];
  const accentSet = palette.minerals[accent];
  return {
    isLight: resolved === "light",
    bg: palette.surfaces.bg,
    surfaceSunken: palette.surfaces.surfaceSunken,
    surfacePanel: palette.surfaces.surfacePanel,
    surface: palette.surfaces.surface,
    surfaceCalm: palette.surfaces.surfaceCalm,
    surfaceRaised: palette.surfaces.surfaceRaised,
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
    tooltipBg: palette.surfaces.surfaceRaised,
    tooltipBorder: palette.borders.borderStrong,
    tooltipText: palette.text.text,
    accent: accentSet.base,
    accentInk: accentSet.ink,
    accentSolid: accentSet.solid,
    accentSolidHover: accentSet.solidHover,
    accentBright: accentSet.bright,
    accentSoft: accentSet.soft,
    onAccent: accentSet.on,
    onAccentSolid: accentSet.onSolid,
    indigo: palette.minerals.indigo.base,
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

function safeInlineJson(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

/**
 * Builds a deterministic, CSP-hashable (SHA-256 / nonce) inline theme-boot script
 * matching `src/theme-init.js` behavior for SSR and hash-CSP apps.
 */
export function createThemeInitScript(opts = {}) {
  const storageKey = opts.storageKey ?? opts.cookieName ?? "pd-theme";
  const cookieName = opts.cookieName;
  const rawDefault = opts.defaultTheme ?? "system";
  const defaultPref =
    rawDefault === "light" || rawDefault === "dark" || rawDefault === "system"
      ? rawDefault
      : "system";
  const fallbackTheme = opts.fallbackTheme === "light" ? "light" : "dark";

  const storageKeyJson = safeInlineJson(storageKey);
  const defaultPrefJson = safeInlineJson(defaultPref);
  const fallbackJson = safeInlineJson(fallbackTheme);
  const lightHex = safeInlineJson(THEME_META_COLORS.light);
  const darkHex = safeInlineJson(THEME_META_COLORS.dark);
  const lightBar = safeInlineJson(IOS_STATUS_BAR_STYLES.light);
  const darkBar = safeInlineJson(IOS_STATUS_BAR_STYLES.dark);

  const cookieLookup = cookieName
    ? `try{var ck=("; "+document.cookie).split("; "+${safeInlineJson(cookieName)}+"=");if(ck.length>=2){var raw=ck.pop().split(";")[0].trim();var cv=raw;try{cv=decodeURIComponent(raw);}catch(_){}cv=cv.toLowerCase();if(cv==="light"||cv==="dark"||cv==="system"||cv==="auto"){pref=cv==="auto"?"system":cv;fromCookie=true;}}}catch(_){}`
    : "";

  return `(function(){var pref=${defaultPrefJson};var fromCookie=false;${cookieLookup}if(!fromCookie){try{var saved=localStorage.getItem(${storageKeyJson});if(saved==="light"||saved==="dark"||saved==="system"||saved==="auto"){pref=saved==="auto"?"system":saved;}}catch(_){pref=${defaultPrefJson};}}var resolved=${fallbackJson};if(pref==="light"||pref==="dark"){resolved=pref;}else if(typeof window.matchMedia==="function"){if(window.matchMedia("(prefers-color-scheme: light)").matches){resolved="light";}else if(window.matchMedia("(prefers-color-scheme: dark)").matches){resolved="dark";}}var root=document.documentElement;root.classList.remove("light","dark");root.classList.add(resolved);root.setAttribute("data-theme",resolved);root.setAttribute("data-theme-preference",pref);try{if(window.navigator&&window.navigator.standalone){root.classList.add("is-ios-standalone");}}catch(_){}var metaTheme=document.querySelector('meta[name="theme-color"]');if(metaTheme){metaTheme.setAttribute("content",resolved==="light"?${lightHex}:${darkHex});}var statusMeta=document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');if(statusMeta){statusMeta.setAttribute("content",resolved==="light"?${lightBar}:${darkBar});}})();`;
}
