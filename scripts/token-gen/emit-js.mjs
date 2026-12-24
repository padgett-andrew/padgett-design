/**
 * Emits `src/tokens.js` and `src/theme-init.js` deterministically from `src/tokens.source.ts`.
 */

function formatJsKey(key) {
  return /^(?:[a-zA-Z_$][\w$]*|\d+)$/.test(key) ? key : JSON.stringify(key);
}

function formatJsString(value) {
  if (value.includes('"') && !value.includes("'")) {
    return `'${value}'`;
  }
  return JSON.stringify(value);
}

function formatJsValue(value, depth = 0, inlineLimit = 100) {
  if (typeof value === "string") return formatJsString(value);
  if (typeof value === "number" || typeof value === "boolean" || value === null) {
    return String(value);
  }
  const pad = "  ".repeat(depth);
  const childPad = "  ".repeat(depth + 1);
  if (Array.isArray(value)) {
    const inline = `[${value.map((v) => formatJsValue(v, 0, inlineLimit)).join(", ")}]`;
    if (pad.length + inline.length <= inlineLimit) return inline;
    const items = value.map((v) => `${childPad}${formatJsValue(v, depth + 1, inlineLimit)},`);
    return `[\n${items.join("\n")}\n${pad}]`;
  }
  const entries = Object.entries(value);
  const inline = `{ ${entries
    .map(([k, v]) => `${formatJsKey(k)}: ${formatJsValue(v, 0, inlineLimit)}`)
    .join(", ")} }`;
  if (entries.length <= 2 && !inline.includes("\n") && pad.length + inline.length <= inlineLimit) {
    return inline;
  }
  const lines = entries.map(([k, v]) => {
    const keyStr = formatJsKey(k);
    const valStr = formatJsValue(v, depth + 1, inlineLimit);
    if (
      typeof v === "string" &&
      keyStr.length > 4 &&
      childPad.length + keyStr.length + 2 + valStr.length + 1 > 100
    ) {
      return `${childPad}${keyStr}:\n${childPad}  ${valStr},`;
    }
    return `${childPad}${keyStr}: ${valStr},`;
  });
  return `{\n${lines.join("\n")}\n${pad}}`;
}

function formatMineralsConst(constName, minerals, hues) {
  const lines = [];
  for (const hue of hues) {
    if (hue === "blue") continue;
    const m = minerals[hue];
    const row = [m.solid, m.solidHover, m.onSolid, m.ink, m.bright, m.soft, m.on];
    const args = row.map(formatJsString).join(", ");
    const oneLine = `  ${hue}: mineral(${args}),`;
    if (oneLine.length <= 100) {
      lines.push(oneLine);
    } else {
      lines.push(`  ${hue}: mineral(\n    ${row.map(formatJsString).join(",\n    ")}\n  ),`);
    }
  }
  return `const ${constName}_BASE = {\n${lines.join("\n")}\n};\nconst ${constName} = { ...${constName}_BASE, blue: ${constName}_BASE.indigo };`;
}

function formatGlows(glows) {
  const lines = Object.entries(glows).map(([k, v]) => {
    const inline = `      ${k}: { primary: ${formatJsString(v.primary)}, secondary: ${formatJsString(v.secondary)} },`;
    return inline.length <= 100
      ? inline
      : `      ${k}: {\n        primary: ${formatJsString(v.primary)},\n        secondary: ${formatJsString(v.secondary)},\n      },`;
  });
  return `{\n${lines.join("\n")}\n    }`;
}

function formatPaletteBlock(theme, mineralsVar) {
  const sections = [
    `    surfaces: ${formatJsValue(theme.surfaces, 2, 100)},`,
    `    borders: ${formatJsValue(theme.borders, 2, 100)},`,
    `    text: ${formatJsValue(theme.text, 2, 100)},`,
    `    minerals: ${mineralsVar},`,
    `    status: {`,
    `      up: ${mineralsVar}.sage.ink,`,
    `      upSoft: ${mineralsVar}.sage.soft,`,
    `      down: ${mineralsVar}.rose.ink,`,
    `      downSoft: ${mineralsVar}.rose.soft,`,
    `      checking: ${mineralsVar}.amber.ink,`,
    `      checkingSoft: ${mineralsVar}.amber.soft,`,
    `    },`,
    `    ui: ${formatJsValue(theme.ui, 2, 100)},`,
    `    chart: ${formatJsValue(theme.chart, 2, 100)},`,
    `    glows: ${formatGlows(theme.glows)},`,
  ];
  return `{\n${sections.join("\n")}\n  }`;
}

export function emitTokensJs(source) {
  return `/**
 * Machine-readable canonical tokens, chart palette helpers, and CSP-hashable
 * theme bootstrap builder for @apadgett/design.
 *
 * GENERATED from src/tokens.source.ts — do not hand-edit (run \`npm run build:tokens\`).
 * Pure ESM JavaScript (zero TypeScript syntax, zero Node-only imports):
 * directly importable in plain Node 22/24, Cloudflare Workers, browsers,
 * Astro SSG, and Vite/Solid apps.
 */

export const ALL_ACCENTS = ${formatJsValue([...source.accents], 0, 70)};

export const ALL_MINERAL_HUES = [...ALL_ACCENTS, "rose"];

export const APP_ACCENTS = ${formatJsValue(source.appAccents, 0, 40)};

export const THEME_META_COLORS = ${formatJsValue(source.themeMetaColors, 0, 40)};

export const IOS_STATUS_BAR_STYLES = ${formatJsValue(source.iosStatusBarStyles, 0, 40)};

function mineral(solid, solidHover, onSolid, ink, bright, soft, on) {
  return { solid, solidHover, onSolid, ink, base: ink, bright, soft, on };
}

${formatMineralsConst("DARK_MINERALS", source.dark.minerals, source.mineralHues)}

${formatMineralsConst("LIGHT_MINERALS", source.light.minerals, source.mineralHues)}

export const SANCTUARY_TOKENS = {
  dark: ${formatPaletteBlock(source.dark, "DARK_MINERALS")},
  light: ${formatPaletteBlock(source.light, "LIGHT_MINERALS")},
  typography: ${formatJsValue(source.typography, 1, 82)},
  typeScale: ${formatJsValue(source.typeScale, 1, 82)},
  leading: ${formatJsValue(source.leading, 1, 82)},
  tracking: ${formatJsValue(source.tracking, 1, 82)},
  spacing: ${formatJsValue(source.spacing, 1, 82)},
  radii: ${formatJsValue(source.radii, 1, 82)},
  motion: ${formatJsValue(source.motion, 1, 82)},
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
  return JSON.stringify(value).replace(/</g, "\\\\u003c");
}

/**
 * Builds a deterministic, CSP-hashable (SHA-256 / nonce) inline theme-boot script
 * matching \`src/theme-init.js\` behavior for SSR and hash-CSP apps.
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
    ? \`try{var ck=("; "+document.cookie).split("; "+\${safeInlineJson(cookieName)}+"=");if(ck.length>=2){var raw=ck.pop().split(";")[0].trim();var cv=raw;try{cv=decodeURIComponent(raw);}catch(_){}cv=cv.toLowerCase();if(cv==="light"||cv==="dark"||cv==="system"||cv==="auto"){pref=cv==="auto"?"system":cv;fromCookie=true;}}}catch(_){}\`
    : "";

  return \`(function(){var pref=\${defaultPrefJson};var fromCookie=false;\${cookieLookup}if(!fromCookie){try{var saved=localStorage.getItem(\${storageKeyJson});if(saved==="light"||saved==="dark"||saved==="system"||saved==="auto"){pref=saved==="auto"?"system":saved;}}catch(_){pref=\${defaultPrefJson};}}var resolved=\${fallbackJson};if(pref==="light"||pref==="dark"){resolved=pref;}else if(typeof window.matchMedia==="function"){if(window.matchMedia("(prefers-color-scheme: light)").matches){resolved="light";}else if(window.matchMedia("(prefers-color-scheme: dark)").matches){resolved="dark";}}var root=document.documentElement;root.classList.remove("light","dark");root.classList.add(resolved);root.setAttribute("data-theme",resolved);root.setAttribute("data-theme-preference",pref);try{if(window.navigator&&window.navigator.standalone){root.classList.add("is-ios-standalone");}}catch(_){}var metaTheme=document.querySelector('meta[name="theme-color"]');if(metaTheme){metaTheme.setAttribute("content",resolved==="light"?\${lightHex}:\${darkHex});}var statusMeta=document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');if(statusMeta){statusMeta.setAttribute("content",resolved==="light"?\${lightBar}:\${darkBar});}})();\`;
}
`;
}

export function emitThemeInitJs(source) {
  const lightHex = source.themeMetaColors.light;
  const darkHex = source.themeMetaColors.dark;
  const lightBar = source.iosStatusBarStyles.light;
  const darkBar = source.iosStatusBarStyles.dark;

  return `/*
 * @apadgett/design — CSP-Safe External Theme Initializer (GENERATED from src/tokens.source.ts)
 *
 * Include as a blocking \`<script src="/theme-init.js"></script>\` in \`<head>\`
 * (or use \`themeInitPlugin()\` from \`@apadgett/design/vite\`) to prevent
 * flash-of-wrong-theme without \`'unsafe-inline'\`.
 *
 * Optional attributes on the \`<script>\` tag:
 *   data-storage-key="my-app-theme"   (default: "pd-theme")
 *   data-default-theme="system"       ("dark" | "light" | "system" | "auto", default: "system")
 *   data-fallback-theme="dark"        ("dark" | "light", default: "dark")
 */
(() => {
  function normalizePref(raw, fallback) {
    if (raw === "light" || raw === "dark" || raw === "system") return raw;
    if (raw === "auto") return "system";
    return fallback;
  }

  function resolveTheme(pref, fallbackTheme) {
    if (pref === "light" || pref === "dark") return pref;
    if (typeof window.matchMedia !== "function") return fallbackTheme;
    if (window.matchMedia("(prefers-color-scheme: light)").matches) return "light";
    if (window.matchMedia("(prefers-color-scheme: dark)").matches) return "dark";
    return fallbackTheme;
  }

  function readStoredPref(storageKey, defaultPref) {
    try {
      return normalizePref(localStorage.getItem(storageKey), defaultPref);
    } catch {
      return defaultPref;
    }
  }

  const script = document.currentScript;
  const storageKey = script?.getAttribute("data-storage-key") || "pd-theme";
  const defaultPref = normalizePref(script?.getAttribute("data-default-theme"), "system");
  const fallbackTheme = script?.getAttribute("data-fallback-theme") === "light" ? "light" : "dark";
  const pref = readStoredPref(storageKey, defaultPref);
  const resolved = resolveTheme(pref, fallbackTheme);

  const root = document.documentElement;
  root.classList.remove("light", "dark");
  root.classList.add(resolved);
  root.setAttribute("data-theme", resolved);
  root.setAttribute("data-theme-preference", pref);

  try {
    if (window.navigator?.standalone) {
      root.classList.add("is-ios-standalone");
    }
  } catch {
    // Ignore restricted navigator environments
  }

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", resolved === "light" ? "${lightHex}" : "${darkHex}");
  }

  const statusMeta = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
  if (statusMeta) {
    statusMeta.setAttribute("content", resolved === "light" ? "${lightBar}" : "${darkBar}");
  }
})();
`;
}
