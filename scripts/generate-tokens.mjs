#!/usr/bin/env node
/**
 * Generates tokens.json and design-manifest.json directly from canonical
 * src/css/tokens.css, src/css/accents.css, and package.json so machine-readable
 * artifacts never drift from CSS sources.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const ALL_ACCENTS = ["blue", "sage", "plum", "terracotta", "cerulean", "teal", "amber", "violet"];

const ALL_MINERAL_HUES = [...ALL_ACCENTS, "rose"];

const APP_ACCENTS = {
  "apadgett-com": "blue",
  "personal-finance": "sage",
  "padgett-home": "plum",
  weather: "cerulean",
  macros: "terracotta",
};

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

function findBlockEnd(clean, bodyStart) {
  let i = bodyStart;
  let depth = 1;
  while (i < clean.length && depth > 0) {
    if (clean[i] === "{") depth += 1;
    else if (clean[i] === "}") depth -= 1;
    i += 1;
  }
  return i;
}

function parseBlocks(css) {
  const clean = stripComments(css);
  const blocks = [];
  let i = 0;
  while (i < clean.length) {
    while (i < clean.length && /\s/.test(clean[i])) i += 1;
    if (i >= clean.length) break;
    const start = i;
    while (i < clean.length && clean[i] !== "{" && clean[i] !== ";") i += 1;
    if (i >= clean.length) break;
    if (clean[i] === ";") {
      i += 1;
      continue;
    }
    const selector = clean.slice(start, i).replace(/\s+/g, " ").trim();
    const bodyStart = i + 1;
    i = findBlockEnd(clean, bodyStart);
    blocks.push({ selector, body: clean.slice(bodyStart, i - 1) });
  }
  return blocks;
}

function parseDeclarations(body) {
  const map = new Map();
  for (const part of stripComments(body).split(";")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const idx = trimmed.indexOf(":");
    if (idx === -1) continue;
    const prop = trimmed.slice(0, idx).trim();
    const val = trimmed
      .slice(idx + 1)
      .replace(/\s+/g, " ")
      .trim();
    if (prop && val) map.set(prop, val);
  }
  return map;
}

function resolveVar(name, decls, seen = new Set()) {
  if (seen.has(name)) throw new Error(`Circular CSS var: ${name}`);
  const val = decls.get(name);
  if (val === undefined) throw new Error(`Missing CSS token: ${name}`);
  seen.add(name);
  const m = /^var\(\s*(--[a-z0-9-]+)\s*\)$/i.exec(val);
  return m ? resolveVar(m[1], decls, seen) : val;
}

function extractGlows(accentBlocks, mode) {
  const glows = {};
  for (const accent of ALL_ACCENTS) {
    const targetSel =
      mode === "dark"
        ? `html.dark[data-accent="${accent}"]`
        : `html.light[data-accent="${accent}"]`;
    const block = accentBlocks.find((b) =>
      b.selector
        .split(",")
        .map((s) => s.trim())
        .includes(targetSel)
    );
    if (!block) throw new Error(`Missing ${mode} accent block for ${accent}`);
    const decls = parseDeclarations(block.body);
    glows[accent] = {
      primary: decls.get("--pd-glow-primary"),
      secondary: decls.get("--pd-glow-secondary"),
    };
  }
  return glows;
}

function buildThemeSection(decls, accentBlocks, mode) {
  const get = (token) => resolveVar(token, decls);
  const minerals = {};
  for (const hue of ALL_MINERAL_HUES) {
    const onTok = hue === "rose" ? "--pd-color-on-danger" : `--pd-color-on-${hue}`;
    minerals[hue] = {
      base: get(`--pd-color-${hue}`),
      bright: get(`--pd-color-${hue}-bright`),
      soft: get(`--pd-color-${hue}-soft`),
      on: get(onTok),
    };
  }
  return {
    surfaces: {
      bg: get("--pd-color-bg"),
      bgOuter: get("--pd-color-bg-outer"),
      surface: get("--pd-color-surface"),
      surfaceElevated: get("--pd-color-surface-elevated"),
      surfaceHover: get("--pd-color-surface-hover"),
      surfaceCalm: get("--pd-color-surface-calm"),
      surfaceGlass: get("--pd-color-surface-glass"),
      surfaceSheet: get("--pd-color-surface-sheet"),
    },
    borders: {
      border: get("--pd-color-border"),
      borderStrong: get("--pd-color-border-strong"),
    },
    text: {
      text: get("--pd-color-text"),
      textSecondary: get("--pd-color-text-secondary"),
      muted: get("--pd-color-muted"),
    },
    minerals,
    status: {
      up: get("--pd-color-status-up"),
      upSoft: get("--pd-color-status-up-soft"),
      down: get("--pd-color-status-down"),
      downSoft: get("--pd-color-status-down-soft"),
      checking: get("--pd-color-status-checking"),
      checkingSoft: get("--pd-color-status-checking-soft"),
    },
    ui: {
      track: get("--pd-color-track"),
      handle: get("--pd-color-handle"),
      skeleton: get("--pd-color-skeleton"),
      skeletonShine: get("--pd-color-skeleton-shine"),
      toastSuccessBg: get("--pd-color-toast-success-bg"),
      toastErrorBg: get("--pd-color-toast-error-bg"),
    },
    chart: {
      grid: get("--pd-color-chart-grid"),
      axis: get("--pd-color-chart-axis"),
      crosshair: get("--pd-color-chart-crosshair"),
      dotStroke: get("--pd-color-chart-dot-stroke"),
      hoverBand: get("--pd-color-chart-hover-band"),
    },
    glows: extractGlows(accentBlocks, mode),
  };
}

function buildManifest(version, themeMetaColors, iosStatusBarStyles) {
  return {
    name: "@apadgett/design",
    version,
    accents: ALL_ACCENTS,
    mineralHues: ALL_MINERAL_HUES,
    appAccents: APP_ACCENTS,
    themeMetaColors,
    iosStatusBarStyles,
    cssExports: [
      "./tokens.css",
      "./accents.css",
      "./base.css",
      "./primitives.css",
      "./fonts.css",
      "./tailwind.css",
    ],
    cssUtilities: [
      ".hero-card",
      ".surface-card",
      ".surface-card-interactive",
      ".tonal-panel",
      ".tonal-panel-interactive",
      ".tonal-tile",
      ".sanctuary-card",
      ".sanctuary-subcard",
      ".chart-card",
      ".reflection-card",
      ".glass-nav",
      ".scroll-strip",
      ".bleed-mobile",
      ".safe-pt",
      ".safe-pb",
      ".safe-pb-bare",
      ".skeleton",
      ".skeleton-text",
      ".skeleton-circle",
      ".btn-primary",
      ".btn-secondary",
      ".ambient-glow",
      ".animate-fade-slide-in",
      ".pd-sheet-motion",
      ".no-print",
      ".num",
      ".font-display",
      ".pill",
    ],
    solidPrimitives: {
      Button: { variants: ["primary", "secondary", "ghost", "danger"], sizes: ["sm", "md", "lg"] },
      Badge: { tones: ["neutral", "accent", ...ALL_MINERAL_HUES] },
      Card: {
        defaultVariant: "tonal",
        variants: ["tonal", "bordered"],
        modes: ["hero", "calm", "chart"],
      },
      SegmentedControl: { mobileMinTargetPx: 44 },
      Field: { controls: ["Input", "Select", "Textarea"], mobileMinFontPx: 16 },
      ProgressBar: { tones: ["accent", ...ALL_MINERAL_HUES] },
      EmptyState: { optional: ["icon", "description", "action"] },
      Skeleton: { variants: ["rect", "text", "circle"] },
      PageSkeleton: { defaultRows: 3 },
      Sheet: { dialogBased: true, swipeDismiss: true },
      ConfirmDialog: { dialogBased: true },
      ConfirmButton: { twoStep: true },
      ThemeProvider: { modes: ["dark", "light", "system"] },
      ThemeSegmentedControl: { options: ["dark", "light", "system"] },
      ThemeToggleButton: { mobileMinTargetPx: 44 },
      ToastProvider: { variants: ["default", "info", "success", "error"] },
    },
    chartHelpers: {
      frameworkAgnostic: [
        "classifyTouchScrubAxis",
        "computeXTickIndices",
        "formatChartTick",
        "computeChartLeftPad",
        "buildChartLinePath",
        "buildChartAreaPath",
        "buildChartBandPath",
      ],
      solid: ["createChartWidth", "createChartTouchScrub"],
      tokens: [
        "SANCTUARY_TOKENS",
        "THEME_META_COLORS",
        "IOS_STATUS_BAR_STYLES",
        "getChartTheme",
        "createThemeInitScript",
      ],
    },
    testingSuites: [
      "describeDesignCompliance",
      "describeUiHygiene",
      "describeAccentContrastMatrix",
    ],
    rules: [
      { id: "DESIGN-THEME-INIT-SYNC", check: "theme-init.js byte-synced with @apadgett/design" },
      {
        id: "DESIGN-PACKAGE-SYNC",
        check: "package.json and package-lock.json @apadgett/design version parity",
      },
      { id: "DESIGN-RAW-PALETTE", check: "No raw Tailwind numbered palette classes" },
      {
        id: "DESIGN-RAW-HEX",
        check: "No raw hex or rgb/rgba/hsl/oklch literals in UI source files",
      },
      {
        id: "DESIGN-NO-ANIMATE-PULSE",
        check: "Use <Skeleton> instead of hand-rolled animate-pulse",
      },
      {
        id: "DESIGN-SPIN-REDUCED-MOTION",
        check: "Pair animate-spin with motion-reduce:animate-none",
      },
      {
        id: "DESIGN-FOCUS-RING",
        check: "Pair outline-none/outline-hidden/outline-0 with a visible ring-* focus indicator",
      },
      { id: "DESIGN-MOBILE-INPUT-FONT", check: "Mobile form controls must be >= 16px (text-base)" },
      {
        id: "DESIGN-MOBILE-TOUCH-TARGET",
        check: "Mobile interactive controls must not set explicit sub-44px dimensions",
      },
      { id: "DESIGN-CHART-TOUCH-ACTION", check: "Charts use touch-pan-y and never touch-none" },
      {
        id: "DESIGN-CHART-RESPONSIVE-VIEWBOX",
        check:
          "SVG charts containing <text> must measure container width instead of using a static desktop viewBox",
      },
      { id: "DESIGN-CHART-FONT-SIZE", check: "SVG chart <text> labels must be >= 12px" },
      {
        id: "DESIGN-CHART-UNIQUE-ID",
        check:
          "SVG <defs> IDs (gradients, clipPaths, masks, patterns, filters, markers) require createUniqueId()/useId()",
      },
      {
        id: "DESIGN-CHART-NO-LOCAL-UTILS",
        check: "Import chart hooks and helpers from @apadgett/design instead of copying locally",
      },
      {
        id: "DESIGN-NO-INLINE-STYLE",
        check: "Zero inline style= attributes for strict CSP compliance",
      },
      { id: "DESIGN-NO-UPPERCASE", check: "Zero uppercase eyebrow kickers" },
      {
        id: "DESIGN-FORBIDDEN-COPY",
        check: "Zero internal theme codenames or forbidden meta-copy in UI",
      },
      {
        id: "DESIGN-MAX-CONTAINMENT",
        check: "Max 1 bordered containment level (no bordered box inside bordered card)",
      },
      {
        id: "DESIGN-WCAG-CONTRAST",
        check: "WCAG 2.1 AA contrast (>= 4.5:1) on declared color pairs",
      },
    ],
  };
}

function main() {
  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, "package.json"), "utf8"));
  const tokenBlocks = parseBlocks(
    fs.readFileSync(path.join(rootDir, "src/css/tokens.css"), "utf8")
  );
  const accentBlocks = parseBlocks(
    fs.readFileSync(path.join(rootDir, "src/css/accents.css"), "utf8")
  );

  const darkDecls = parseDeclarations(
    tokenBlocks.find((b) => b.selector === ":root, html.dark").body
  );
  const lightOverrides = parseDeclarations(
    tokenBlocks.find((b) => b.selector === "html.light").body
  );
  const lightDecls = new Map([...darkDecls, ...lightOverrides]);

  const dark = buildThemeSection(darkDecls, accentBlocks, "dark");
  const light = buildThemeSection(lightDecls, accentBlocks, "light");

  const iosStatusBarStyles = {
    light: "default",
    dark: "black-translucent",
  };

  const tokensJson = {
    version: pkg.version,
    accents: ALL_ACCENTS,
    mineralHues: ALL_MINERAL_HUES,
    appAccents: APP_ACCENTS,
    themeMetaColors: {
      light: light.surfaces.bg,
      dark: dark.surfaces.bg,
    },
    iosStatusBarStyles,
    dark,
    light,
    typography: {
      display: darkDecls.get("--pd-font-display"),
      sans: darkDecls.get("--pd-font-sans"),
      mono: darkDecls.get("--pd-font-mono"),
    },
    radii: {
      hero: darkDecls.get("--pd-radius-hero"),
      xl: darkDecls.get("--pd-radius-xl"),
      lg: darkDecls.get("--pd-radius-lg"),
      md: darkDecls.get("--pd-radius-md"),
      sm: darkDecls.get("--pd-radius-sm"),
    },
  };

  const manifestJson = buildManifest(pkg.version, tokensJson.themeMetaColors, iosStatusBarStyles);

  fs.writeFileSync(
    path.join(rootDir, "tokens.json"),
    `${JSON.stringify(tokensJson, null, 2)}\n`,
    "utf8"
  );
  fs.writeFileSync(
    path.join(rootDir, "design-manifest.json"),
    `${JSON.stringify(manifestJson, null, 2)}\n`,
    "utf8"
  );
  console.log(`Generated tokens.json and design-manifest.json for v${pkg.version}`);
}

main();
