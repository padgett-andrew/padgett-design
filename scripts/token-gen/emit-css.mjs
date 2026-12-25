/**
 * Emits `src/css/tokens.css`, `src/css/accents.css`, and `src/css/tailwind.css`
 * deterministically from `src/tokens.source.ts`.
 */

function onTokenSuffix(hue) {
  return hue === "rose" ? "danger" : hue;
}

function formatCssValue(key, value, indent) {
  const singleLine = `${indent}${key}: ${value};`;
  if (singleLine.length <= 100 || !value.includes(", ")) {
    return singleLine;
  }
  const parts = value.split(", ");
  const lines = [];
  let current = "";
  const contIndent = `${indent}  `;
  for (let i = 0; i < parts.length; i += 1) {
    const token = i < parts.length - 1 ? `${parts[i]},` : `${parts[i]};`;
    const candidate = current ? `${current} ${token}` : `${contIndent}${token}`;
    if (current && candidate.length > 100) {
      lines.push(current);
      current = `${contIndent}${token}`;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return `${indent}${key}:\n${lines.join("\n")}`;
}

function formatVarBlock(entries, indent = "  ") {
  return entries.map(([k, v]) => formatCssValue(k, v, indent)).join("\n");
}

function collectMineralPdVars(minerals, hues, isLightOverride = false) {
  const vars = [];
  for (const hue of hues) {
    const onName = onTokenSuffix(hue);
    if (hue === "blue") {
      if (isLightOverride) continue;
      vars.push(
        ["--pd-color-blue", "var(--pd-color-indigo)"],
        ["--pd-color-blue-ink", "var(--pd-color-indigo-ink)"],
        ["--pd-color-blue-solid", "var(--pd-color-indigo-solid)"],
        ["--pd-color-blue-solid-hover", "var(--pd-color-indigo-solid-hover)"],
        ["--pd-color-blue-bright", "var(--pd-color-indigo-bright)"],
        ["--pd-color-blue-soft", "var(--pd-color-indigo-soft)"],
        ["--pd-color-on-blue", "var(--pd-color-on-indigo)"],
        ["--pd-color-on-blue-solid", "var(--pd-color-on-indigo-solid)"]
      );
      continue;
    }
    const m = minerals[hue];
    if (!isLightOverride) {
      vars.push([`--pd-color-${hue}`, `var(--pd-color-${hue}-ink)`]);
    }
    vars.push(
      [`--pd-color-${hue}-ink`, m.ink],
      [`--pd-color-${hue}-solid`, m.solid],
      [`--pd-color-${hue}-solid-hover`, m.solidHover],
      [`--pd-color-${hue}-bright`, m.bright],
      [`--pd-color-${hue}-soft`, m.soft],
      [`--pd-color-on-${onName}`, m.on],
      [`--pd-color-on-${onName}-solid`, m.onSolid]
    );
  }
  return vars;
}

function collectThemeSurfaceAndUiVars(theme, isLightOverride = false) {
  const vars = [
    ["--pd-color-bg", theme.surfaces.bg],
    ["--pd-color-bg-outer", theme.surfaces.bgOuter],
    ["--pd-color-surface-sunken", theme.surfaces.surfaceSunken],
    ["--pd-color-surface-panel", theme.surfaces.surfacePanel],
    ["--pd-color-surface-calm", theme.surfaces.surfaceCalm],
    ["--pd-color-surface-raised", theme.surfaces.surfaceRaised],
    ["--pd-color-surface-hover", theme.surfaces.surfaceHover],
    ["--pd-color-surface-glass", theme.surfaces.surfaceGlass],
    ["--pd-color-surface-sheet", theme.surfaces.surfaceSheet],
    ["--pd-color-border", theme.borders.border],
    ["--pd-color-border-strong", theme.borders.borderStrong],
    ["--pd-color-text", theme.text.text],
    ["--pd-color-text-secondary", theme.text.textSecondary],
    ["--pd-color-muted", theme.text.muted],
  ];
  if (!isLightOverride) {
    vars.splice(
      4,
      0,
      ["--pd-color-surface", "var(--pd-color-surface-panel)"],
      ["--pd-color-surface-elevated", "var(--pd-color-surface-raised)"]
    );
  }
  return vars;
}

function collectThemeAuxVars(theme) {
  return [
    ["--pd-color-track", theme.ui.track],
    ["--pd-color-handle", theme.ui.handle],
    ["--pd-color-skeleton", theme.ui.skeleton],
    ["--pd-color-skeleton-shine", theme.ui.skeletonShine],
    ["--pd-color-toast-success-bg", theme.ui.toastSuccessBg],
    ["--pd-color-toast-error-bg", theme.ui.toastErrorBg],
    ["--pd-color-chart-grid", theme.chart.grid],
    ["--pd-color-chart-axis", theme.chart.axis],
    ["--pd-color-chart-crosshair", theme.chart.crosshair],
    ["--pd-color-chart-dot-stroke", theme.chart.dotStroke],
    ["--pd-color-chart-hover-band", theme.chart.hoverBand],
    ["--pd-gradient-hero", theme.gradients.hero],
    ["--pd-gradient-surface", theme.gradients.surface],
    ["--pd-shadow-raised", theme.shadows.raised],
    ["--pd-shadow-card", theme.shadows.card],
    ["--pd-shadow-card-sm", theme.shadows.cardSm],
    ["--pd-shadow-card-hover", theme.shadows.cardHover],
    ["--pd-shadow-sheet", theme.shadows.sheet],
    ["--pd-glow-primary", theme.glows.indigo.primary],
    ["--pd-glow-secondary", theme.glows.indigo.secondary],
  ];
}

function collectScaleVars(source) {
  return [
    ["--pd-font-display", source.typography.display],
    ["--pd-font-sans", source.typography.sans],
    ["--pd-font-mono", source.typography.mono],
    ["--pd-text-display", source.typeScale.display],
    ["--pd-text-title", source.typeScale.title],
    ["--pd-text-heading", source.typeScale.heading],
    ["--pd-text-body", source.typeScale.body],
    ["--pd-text-caption", source.typeScale.caption],
    ["--pd-text-micro", source.typeScale.micro],
    ["--pd-leading-display", source.leading.display],
    ["--pd-leading-title", source.leading.title],
    ["--pd-leading-heading", source.leading.heading],
    ["--pd-leading-body", source.leading.body],
    ["--pd-leading-caption", source.leading.caption],
    ["--pd-leading-micro", source.leading.micro],
    ["--pd-tracking-display", source.tracking.display],
    ["--pd-tracking-title", source.tracking.title],
    ["--pd-tracking-heading", source.tracking.heading],
    ["--pd-tracking-micro", source.tracking.micro],
    ...Object.entries(source.spacing).map(([k, v]) => [`--pd-space-${k}`, v]),
    ...Object.entries(source.radii).map(([k, v]) => [`--pd-radius-${k}`, v]),
    ["--pd-duration-fast", source.motion.durationFast],
    ["--pd-duration-base", source.motion.durationBase],
    ["--pd-duration-slow", source.motion.durationSlow],
    ["--pd-ease-out", source.motion.easeOut],
    ["--pd-ease-spring", source.motion.easeSpring],
    ["--pd-ease-in", source.motion.easeIn],
  ];
}

function collectDefaultAccentAndStatusVars() {
  return [
    ["--pd-color-accent", "var(--pd-color-indigo-ink)"],
    ["--pd-color-accent-ink", "var(--pd-color-indigo-ink)"],
    ["--pd-color-accent-solid", "var(--pd-color-indigo-solid)"],
    ["--pd-color-accent-solid-hover", "var(--pd-color-indigo-solid-hover)"],
    ["--pd-color-accent-bright", "var(--pd-color-indigo-bright)"],
    ["--pd-color-accent-soft", "var(--pd-color-indigo-soft)"],
    ["--pd-color-on-accent", "var(--pd-color-on-indigo)"],
    ["--pd-color-on-accent-solid", "var(--pd-color-on-indigo-solid)"],
    ["--pd-color-status-up", "var(--pd-color-sage)"],
    ["--pd-color-status-up-soft", "var(--pd-color-sage-soft)"],
    ["--pd-color-status-down", "var(--pd-color-rose)"],
    ["--pd-color-status-down-soft", "var(--pd-color-rose-soft)"],
    ["--pd-color-status-checking", "var(--pd-color-amber)"],
    ["--pd-color-status-checking-soft", "var(--pd-color-amber-soft)"],
  ];
}

function collectPublicAliases(allPdKeys) {
  const out = [];
  for (const pdKey of allPdKeys) {
    if (
      pdKey.startsWith("--pd-color-") ||
      pdKey.startsWith("--pd-shadow-") ||
      pdKey.startsWith("--pd-font-") ||
      pdKey.startsWith("--pd-radius-")
    ) {
      out.push([pdKey.replace(/^--pd-/, "--"), `var(${pdKey})`]);
    }
  }
  return out;
}

export function emitTokensCss(source) {
  const darkBase = [
    ...collectThemeSurfaceAndUiVars(source.dark, false),
    ...collectMineralPdVars(source.dark.minerals, source.mineralHues, false),
    ...collectDefaultAccentAndStatusVars(),
    ...collectThemeAuxVars(source.dark),
    ...collectScaleVars(source),
    ["--safe-top", "env(safe-area-inset-top, 0px)"],
    ["--safe-bottom", "env(safe-area-inset-bottom, 0px)"],
  ];

  const publicAliases = collectPublicAliases(darkBase.map(([k]) => k));
  const lightBase = [
    ...collectThemeSurfaceAndUiVars(source.light, true),
    ...collectMineralPdVars(source.light.minerals, source.mineralHues, true),
    ...collectThemeAuxVars(source.light),
  ];

  return `/*
 * @apadgett/design — Canonical Design Tokens (GENERATED from src/tokens.source.ts)
 * Warm Obsidian (dark default) & Warm Alabaster Linen (html.light)
 *
 * Do not hand-edit. Run \`npm run build:tokens\` after editing \`src/tokens.source.ts\`.
 */

:root,
html.dark {
  color-scheme: dark;

${formatVarBlock(darkBase)}

  /* Public Plain-CSS Aliases */
${formatVarBlock(publicAliases)}
}

html.light {
  color-scheme: light;

${formatVarBlock(lightBase)}
}

html.is-ios-standalone {
  --safe-top: max(env(safe-area-inset-top, 0px), 20px);
}

@supports (-webkit-touch-callout: none) {
  @media (display-mode: standalone), (display-mode: fullscreen) {
    :root {
      --safe-top: max(env(safe-area-inset-top, 0px), 20px);
    }
  }
}
`;
}

export function emitAccentsCss(source) {
  const blocks = [
    `/*
 * @apadgett/design — Per-App Signature Accent Presets (GENERATED from src/tokens.source.ts)
 * Usage: <html data-accent="blue"> (or indigo alias | sage | plum | terracotta | cerulean | teal | amber | violet)
 * Also works on any nested element for multi-accent previews.
 */

[data-accent] {
  --color-accent: var(--pd-color-accent);
  --color-accent-ink: var(--pd-color-accent-ink);
  --color-accent-solid: var(--pd-color-accent-solid);
  --color-accent-solid-hover: var(--pd-color-accent-solid-hover);
  --color-accent-bright: var(--pd-color-accent-bright);
  --color-accent-soft: var(--pd-color-accent-soft);
  --color-on-accent: var(--pd-color-on-accent);
  --color-on-accent-solid: var(--pd-color-on-accent-solid);
}`,
  ];

  for (const accent of source.accents) {
    const darkGlow = source.dark.glows[accent];
    const lightGlow = source.light.glows[accent];
    blocks.push(`html.dark[data-accent="${accent}"],
html[data-accent="${accent}"],
[data-accent="${accent}"] {
  --pd-color-accent: var(--pd-color-${accent});
  --pd-color-accent-ink: var(--pd-color-${accent}-ink);
  --pd-color-accent-solid: var(--pd-color-${accent}-solid);
  --pd-color-accent-solid-hover: var(--pd-color-${accent}-solid-hover);
  --pd-color-accent-bright: var(--pd-color-${accent}-bright);
  --pd-color-accent-soft: var(--pd-color-${accent}-soft);
  --pd-color-on-accent: var(--pd-color-on-${accent});
  --pd-color-on-accent-solid: var(--pd-color-on-${accent}-solid);
  --pd-glow-primary: ${darkGlow.primary};
  --pd-glow-secondary: ${darkGlow.secondary};
}

html.light[data-accent="${accent}"],
html.light [data-accent="${accent}"] {
  --pd-glow-primary: ${lightGlow.primary};
  --pd-glow-secondary: ${lightGlow.secondary};
}`);
  }

  return `${blocks.join("\n\n")}\n`;
}

export function emitTailwindCss(source) {
  const darkBaseKeys = [
    ...collectThemeSurfaceAndUiVars(source.dark),
    ...collectMineralPdVars(source.dark.minerals, source.mineralHues, false),
    ...collectDefaultAccentAndStatusVars(),
    ...collectThemeAuxVars(source.dark),
    ...collectScaleVars(source),
  ].map(([k]) => k);

  const themeEntries = [
    ...collectPublicAliases(darkBaseKeys),
    ["--ease-out", "var(--pd-ease-out)"],
    ["--ease-spring", "var(--pd-ease-spring)"],
  ];

  return `/*
 * @apadgett/design — Tailwind CSS v4 Theme Adapter (GENERATED from src/tokens.source.ts)
 * Import after \`@import "tailwindcss";\` (or use \`@import "@apadgett/design/all.css";\`).
 */

@import "./tokens.css";
@import "./accents.css";

@source "../solid";

@custom-variant light (&:where(.light, .light *));
@custom-variant dark (&:where(.dark, .dark *, :root:not(.light), :root:not(.light) *));

@theme inline {
${formatVarBlock(themeEntries)}
}
`;
}
