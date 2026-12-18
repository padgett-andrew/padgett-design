export type TokenThemeMode = "dark" | "light";

export declare const ALL_ACCENTS: readonly [
  "blue",
  "sage",
  "plum",
  "terracotta",
  "cerulean",
  "teal",
  "amber",
  "violet",
];

export type AccentName = (typeof ALL_ACCENTS)[number];

export declare const ALL_MINERAL_HUES: readonly [
  "blue",
  "sage",
  "plum",
  "terracotta",
  "cerulean",
  "teal",
  "amber",
  "violet",
  "rose",
];

export type MineralHue = (typeof ALL_MINERAL_HUES)[number];

export declare const APP_ACCENTS: {
  readonly "apadgett-com": "blue";
  readonly "personal-finance": "sage";
  readonly "padgett-home": "plum";
  readonly weather: "cerulean";
  readonly macros: "terracotta";
};

export declare const THEME_META_COLORS: {
  readonly light: "#f6f4ef";
  readonly dark: "#0d1016";
};

export declare const IOS_STATUS_BAR_STYLES: {
  readonly light: "default";
  readonly dark: "black-translucent";
};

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

export declare const SANCTUARY_TOKENS: {
  readonly dark: SanctuaryThemePalette;
  readonly light: SanctuaryThemePalette;
  readonly typography: {
    readonly display: string;
    readonly sans: string;
    readonly mono: string;
  };
  readonly radii: {
    readonly hero: string;
    readonly xl: string;
    readonly lg: string;
    readonly md: string;
    readonly sm: string;
  };
};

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

export declare function getChartTheme(
  resolved: TokenThemeMode,
  accent?: AccentName
): ChartThemePalette;

export interface ThemeInitScriptOptions {
  readonly storageKey?: string | undefined;
  readonly cookieName?: string | undefined;
  readonly defaultTheme?: "light" | "dark" | "auto" | "system" | undefined;
  readonly fallbackTheme?: TokenThemeMode | undefined;
}

export declare function createThemeInitScript(opts?: ThemeInitScriptOptions): string;
