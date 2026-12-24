/**
 * Emits `src/tokens.d.ts` deterministically from `src/tokens.source.ts`.
 */

export function emitTokensDts(source) {
  const accentTuple = source.accents.map((a) => `  "${a}",`).join("\n");
  const mineralTuple = source.mineralHues.map((h) => `  "${h}",`).join("\n");
  const appAccentFields = Object.entries(source.appAccents)
    .map(([k, v]) => {
      const key = /^[a-zA-Z_$][\w$]*$/.test(k) ? k : `"${k}"`;
      return `  readonly ${key}: "${v}";`;
    })
    .join("\n");

  return `// GENERATED from src/tokens.source.ts — do not hand-edit (run \`npm run build:tokens\`).

export type TokenThemeMode = "dark" | "light";

export declare const ALL_ACCENTS: readonly [
${accentTuple}
];

export type AccentName = (typeof ALL_ACCENTS)[number];

export declare const ALL_MINERAL_HUES: readonly [
${mineralTuple}
];

export type MineralHue = (typeof ALL_MINERAL_HUES)[number];

export declare const APP_ACCENTS: {
${appAccentFields}
};

export declare const THEME_META_COLORS: {
  readonly light: "${source.themeMetaColors.light}";
  readonly dark: "${source.themeMetaColors.dark}";
};

export declare const IOS_STATUS_BAR_STYLES: {
  readonly light: "${source.iosStatusBarStyles.light}";
  readonly dark: "${source.iosStatusBarStyles.dark}";
};

export interface MineralTokenSet {
  readonly solid: string;
  readonly solidHover: string;
  readonly onSolid: string;
  readonly ink: string;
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
  readonly typeScale: {
    readonly display: string;
    readonly title: string;
    readonly heading: string;
    readonly body: string;
    readonly caption: string;
    readonly micro: string;
  };
  readonly leading: {
    readonly display: string;
    readonly title: string;
    readonly heading: string;
    readonly body: string;
    readonly caption: string;
    readonly micro: string;
  };
  readonly tracking: {
    readonly display: string;
    readonly title: string;
    readonly heading: string;
    readonly micro: string;
  };
  readonly spacing: {
    readonly "1": string;
    readonly "2": string;
    readonly "3": string;
    readonly "4": string;
    readonly "5": string;
    readonly "6": string;
    readonly "8": string;
    readonly "10": string;
    readonly "12": string;
    readonly section: string;
  };
  readonly radii: {
    readonly hero: string;
    readonly card: string;
    readonly tile: string;
    readonly control: string;
    readonly pill: string;
    readonly xl: string;
    readonly lg: string;
    readonly md: string;
    readonly sm: string;
  };
  readonly motion: {
    readonly durationFast: string;
    readonly durationBase: string;
    readonly durationSlow: string;
    readonly easeOut: string;
    readonly easeSpring: string;
    readonly easeIn: string;
  };
};

export interface ChartThemePalette {
  readonly isLight: boolean;
  readonly bg: string;
  readonly surfaceSunken: string;
  readonly surfacePanel: string;
  readonly surface: string;
  readonly surfaceCalm: string;
  readonly surfaceRaised: string;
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
  readonly accentInk: string;
  readonly accentSolid: string;
  readonly accentSolidHover: string;
  readonly accentBright: string;
  readonly accentSoft: string;
  readonly onAccent: string;
  readonly onAccentSolid: string;
  readonly indigo: string;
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
`;
}
