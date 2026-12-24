/**
 * Single source of truth for `@apadgett/design` v2.0 tokens.
 *
 * Run `npm run build:tokens` after editing to regenerate:
 *   src/css/tokens.css, src/css/accents.css, src/css/tailwind.css,
 *   src/css/motion-print.css, src/tokens.js, src/tokens.d.ts,
 *   src/theme-init.js, tokens.json, and design-manifest.json.
 */
import { DARK_MINERALS, LIGHT_MINERALS, type MineralTokenDef } from "./tokens.minerals.ts";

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
] as const;

type AccentName = (typeof ALL_ACCENTS)[number];

export const ALL_MINERAL_HUES = [...ALL_ACCENTS, "rose"] as const;

type MineralHue = (typeof ALL_MINERAL_HUES)[number];

export const FLAGSHIP_APP_ACCENTS = ["indigo", "cerulean", "sage", "terracotta", "plum"] as const;

export const APP_ACCENTS = {
  "apadgett-com": "indigo",
  "personal-finance": "sage",
  "padgett-home": "plum",
  weather: "cerulean",
  macros: "terracotta",
} as const satisfies Record<string, AccentName>;

const IOS_STATUS_BAR_STYLES = {
  light: "default",
  dark: "black-translucent",
} as const;

interface AccentGlowDef {
  readonly primary: string;
  readonly secondary: string;
}

interface ThemeSourceDef {
  readonly surfaces: {
    readonly bg: string;
    readonly bgOuter: string;
    readonly surfaceSunken: string;
    readonly surfacePanel: string;
    readonly surface: string;
    readonly surfaceCalm: string;
    readonly surfaceRaised: string;
    readonly surfaceElevated: string;
    readonly surfaceHover: string;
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
  readonly minerals: Record<MineralHue, MineralTokenDef>;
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
  readonly gradients: {
    readonly hero: string;
    readonly surface: string;
  };
  readonly shadows: {
    readonly raised: string;
    readonly card: string;
    readonly cardSm: string;
    readonly cardHover: string;
    readonly sheet: string;
  };
  readonly glows: Record<AccentName, AccentGlowDef>;
}

const DARK_GLOW_INDIGO: AccentGlowDef = {
  primary: "rgba(80, 104, 228, 0.14)",
  secondary: "rgba(34, 130, 92, 0.055)",
};
const LIGHT_GLOW_INDIGO: AccentGlowDef = {
  primary: "rgba(53, 80, 204, 0.075)",
  secondary: "rgba(29, 122, 85, 0.035)",
};

const DARK_THEME: ThemeSourceDef = {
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
  borders: {
    border: "rgba(245, 241, 234, 0.08)",
    borderStrong: "rgba(245, 241, 234, 0.15)",
  },
  text: { text: "#f2efe9", textSecondary: "#c4beb4", muted: "#a0998e" },
  minerals: DARK_MINERALS,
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
  gradients: {
    hero: "linear-gradient(160deg, #1b1916 0%, #151412 55%, #11100f 100%)",
    surface: "linear-gradient(180deg, #181714 0%, #151412 100%)",
  },
  shadows: {
    raised: "0 2px 8px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(245, 241, 234, 0.06)",
    card: "0 20px 50px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(245, 241, 234, 0.05)",
    cardSm: "0 8px 24px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(245, 241, 234, 0.04)",
    cardHover: "0 16px 38px rgba(0, 0, 0, 0.44), inset 0 1px 0 rgba(245, 241, 234, 0.07)",
    sheet: "0 28px 70px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(245, 241, 234, 0.07)",
  },
  glows: {
    indigo: DARK_GLOW_INDIGO,
    blue: DARK_GLOW_INDIGO,
    sage: { primary: "rgba(34, 130, 92, 0.13)", secondary: "rgba(80, 104, 228, 0.05)" },
    plum: { primary: "rgba(177, 72, 150, 0.13)", secondary: "rgba(80, 104, 228, 0.05)" },
    teal: { primary: "rgba(20, 128, 120, 0.13)", secondary: "rgba(19, 126, 159, 0.055)" },
    amber: { primary: "rgba(217, 151, 38, 0.12)", secondary: "rgba(34, 130, 92, 0.05)" },
    terracotta: { primary: "rgba(203, 78, 38, 0.14)", secondary: "rgba(217, 151, 38, 0.05)" },
    cerulean: { primary: "rgba(19, 126, 159, 0.15)", secondary: "rgba(20, 128, 120, 0.07)" },
    violet: { primary: "rgba(117, 93, 212, 0.13)", secondary: "rgba(80, 104, 228, 0.05)" },
  },
};

const LIGHT_THEME: ThemeSourceDef = {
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
  borders: {
    border: "rgba(26, 23, 20, 0.09)",
    borderStrong: "rgba(26, 23, 20, 0.16)",
  },
  text: { text: "#1a1917", textSecondary: "#45423d", muted: "#5b5750" },
  minerals: LIGHT_MINERALS,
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
  gradients: {
    hero: "linear-gradient(160deg, #ffffff 0%, #f7f4ec 100%)",
    surface: "#fbfaf7",
  },
  shadows: {
    raised: "0 1px 3px rgba(24, 22, 19, 0.08), 0 1px 2px rgba(24, 22, 19, 0.04)",
    card: "0 12px 34px rgba(24, 22, 19, 0.055), 0 1px 2px rgba(24, 22, 19, 0.035)",
    cardSm: "0 4px 16px rgba(24, 22, 19, 0.04), 0 1px 2px rgba(24, 22, 19, 0.03)",
    cardHover: "0 12px 28px rgba(24, 22, 19, 0.09), 0 2px 4px rgba(24, 22, 19, 0.04)",
    sheet: "0 24px 60px rgba(24, 22, 19, 0.16), 0 2px 6px rgba(24, 22, 19, 0.07)",
  },
  glows: {
    indigo: LIGHT_GLOW_INDIGO,
    blue: LIGHT_GLOW_INDIGO,
    sage: { primary: "rgba(29, 122, 85, 0.065)", secondary: "rgba(192, 122, 11, 0.03)" },
    plum: { primary: "rgba(142, 49, 118, 0.07)", secondary: "rgba(99, 75, 194, 0.035)" },
    teal: { primary: "rgba(17, 120, 112, 0.07)", secondary: "rgba(13, 116, 148, 0.035)" },
    amber: { primary: "rgba(192, 122, 11, 0.07)", secondary: "rgba(29, 122, 85, 0.03)" },
    terracotta: { primary: "rgba(194, 72, 34, 0.065)", secondary: "rgba(192, 122, 11, 0.03)" },
    cerulean: { primary: "rgba(13, 116, 148, 0.08)", secondary: "rgba(17, 120, 112, 0.045)" },
    violet: { primary: "rgba(99, 75, 194, 0.07)", secondary: "rgba(53, 80, 204, 0.035)" },
  },
};

export const TOKEN_SOURCE = {
  accents: ALL_ACCENTS,
  mineralHues: ALL_MINERAL_HUES,
  flagshipAppAccents: FLAGSHIP_APP_ACCENTS,
  appAccents: APP_ACCENTS,
  iosStatusBarStyles: IOS_STATUS_BAR_STYLES,
  themeMetaColors: { light: LIGHT_THEME.surfaces.bg, dark: DARK_THEME.surfaces.bg },
  dark: DARK_THEME,
  light: LIGHT_THEME,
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
  tracking: { display: "-0.025em", title: "-0.02em", heading: "-0.012em", micro: "0.08em" },
  spacing: {
    "1": "0.25rem",
    "2": "0.5rem",
    "3": "0.75rem",
    "4": "1rem",
    "5": "1.25rem",
    "6": "1.5rem",
    "8": "2rem",
    "10": "2.5rem",
    "12": "3rem",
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
} as const;
