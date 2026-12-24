/**
 * Emits `tokens.json` and `design-manifest.json` deterministically from
 * `src/tokens.source.ts` and `scripts/manifest-catalog.mjs`.
 */
import {
  CHART_HELPERS,
  COMPLIANCE_RULES,
  CSS_EXPORTS,
  CSS_UTILITIES,
  SOLID_PRIMITIVES,
  TESTING_SUITES,
} from "../manifest-catalog.mjs";

function serializeTheme(theme) {
  return {
    surfaces: theme.surfaces,
    borders: theme.borders,
    text: theme.text,
    minerals: theme.minerals,
    status: {
      up: theme.minerals.sage.ink,
      upSoft: theme.minerals.sage.soft,
      down: theme.minerals.rose.ink,
      downSoft: theme.minerals.rose.soft,
      checking: theme.minerals.amber.ink,
      checkingSoft: theme.minerals.amber.soft,
    },
    ui: theme.ui,
    chart: theme.chart,
    glows: theme.glows,
  };
}

export function emitTokensJson(source, version) {
  return `${JSON.stringify(
    {
      version,
      accents: [...source.accents],
      mineralHues: [...source.mineralHues],
      appAccents: source.appAccents,
      themeMetaColors: source.themeMetaColors,
      iosStatusBarStyles: source.iosStatusBarStyles,
      dark: serializeTheme(source.dark),
      light: serializeTheme(source.light),
      typography: source.typography,
      typeScale: source.typeScale,
      leading: source.leading,
      tracking: source.tracking,
      spacing: source.spacing,
      radii: source.radii,
      motion: source.motion,
    },
    null,
    2
  )}\n`;
}

export function emitManifestJson(source, version) {
  return `${JSON.stringify(
    {
      name: "@apadgett/design",
      version,
      accents: [...source.accents],
      mineralHues: [...source.mineralHues],
      appAccents: source.appAccents,
      themeMetaColors: source.themeMetaColors,
      iosStatusBarStyles: source.iosStatusBarStyles,
      cssExports: CSS_EXPORTS,
      cssUtilities: CSS_UTILITIES,
      solidPrimitives: SOLID_PRIMITIVES,
      chartHelpers: CHART_HELPERS,
      testingSuites: TESTING_SUITES,
      vitePlugins: ["themeInitPlugin"],
      rules: COMPLIANCE_RULES,
    },
    null,
    2
  )}\n`;
}
