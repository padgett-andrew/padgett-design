import { type AccentName, ALL_MINERAL_HUES, type TokenThemeMode } from "../../src/tokens";
import { TOKEN_SOURCE } from "../../src/tokens.source";

function setVar(el: HTMLElement, name: string, value: string): void {
  el.style.setProperty(name, value);
}

/**
 * Applies a complete Dark or Light token scope directly onto a container element
 * via CSSOM so side-by-side Dark vs Light comparators and swatches stay true to
 * their mode regardless of the document root's active theme.
 */
export function applyScopedTheme(el: HTMLElement, mode: TokenThemeMode, accent: AccentName): void {
  const theme = TOKEN_SOURCE[mode];
  const activeMineral = theme.minerals[accent];
  const glow = theme.glows[accent];

  el.style.colorScheme = mode;

  // 4-tier surfaces & auxiliary surfaces
  setVar(el, "--pd-color-bg", theme.surfaces.bg);
  setVar(el, "--pd-color-bg-outer", theme.surfaces.bgOuter);
  setVar(el, "--pd-color-surface-sunken", theme.surfaces.surfaceSunken);
  setVar(el, "--pd-color-surface-panel", theme.surfaces.surfacePanel);
  setVar(el, "--pd-color-surface", theme.surfaces.surface);
  setVar(el, "--pd-color-surface-calm", theme.surfaces.surfaceCalm);
  setVar(el, "--pd-color-surface-raised", theme.surfaces.surfaceRaised);
  setVar(el, "--pd-color-surface-elevated", theme.surfaces.surfaceElevated);
  setVar(el, "--pd-color-surface-hover", theme.surfaces.surfaceHover);
  setVar(el, "--pd-color-surface-glass", theme.surfaces.surfaceGlass);
  setVar(el, "--pd-color-surface-sheet", theme.surfaces.surfaceSheet);

  // Borders & ink
  setVar(el, "--pd-color-border", theme.borders.border);
  setVar(el, "--pd-color-border-strong", theme.borders.borderStrong);
  setVar(el, "--pd-color-text", theme.text.text);
  setVar(el, "--pd-color-text-secondary", theme.text.textSecondary);
  setVar(el, "--pd-color-muted", theme.text.muted);

  // UI, skeleton, toast, chart tokens
  setVar(el, "--pd-color-track", theme.ui.track);
  setVar(el, "--pd-color-handle", theme.ui.handle);
  setVar(el, "--pd-color-skeleton", theme.ui.skeleton);
  setVar(el, "--pd-color-skeleton-shine", theme.ui.skeletonShine);
  setVar(el, "--pd-color-toast-success-bg", theme.ui.toastSuccessBg);
  setVar(el, "--pd-color-toast-error-bg", theme.ui.toastErrorBg);
  setVar(el, "--pd-color-chart-grid", theme.chart.grid);
  setVar(el, "--pd-color-chart-axis", theme.chart.axis);
  setVar(el, "--pd-color-chart-crosshair", theme.chart.crosshair);
  setVar(el, "--pd-color-chart-dot-stroke", theme.chart.dotStroke);
  setVar(el, "--pd-color-chart-hover-band", theme.chart.hoverBand);

  // Gradients, shadows, ambient glow
  setVar(el, "--pd-gradient-hero", theme.gradients.hero);
  setVar(el, "--pd-gradient-surface", theme.gradients.surface);
  setVar(el, "--pd-shadow-raised", theme.shadows.raised);
  setVar(el, "--pd-shadow-card", theme.shadows.card);
  setVar(el, "--pd-shadow-card-sm", theme.shadows.cardSm);
  setVar(el, "--pd-shadow-card-hover", theme.shadows.cardHover);
  setVar(el, "--pd-shadow-sheet", theme.shadows.sheet);
  setVar(el, "--pd-glow-primary", glow.primary);
  setVar(el, "--pd-glow-secondary", glow.secondary);

  // All mineral hue tokens (ensures Badge, ProgressBar, and nested [data-accent] match mode)
  for (const hue of ALL_MINERAL_HUES) {
    const m = theme.minerals[hue];
    const onSuffix = hue === "rose" ? "danger" : hue;
    setVar(el, `--pd-color-${hue}`, m.ink);
    setVar(el, `--pd-color-${hue}-ink`, m.ink);
    setVar(el, `--pd-color-${hue}-solid`, m.solid);
    setVar(el, `--pd-color-${hue}-solid-hover`, m.solidHover);
    setVar(el, `--pd-color-${hue}-bright`, m.bright);
    setVar(el, `--pd-color-${hue}-soft`, m.soft);
    setVar(el, `--pd-color-on-${onSuffix}`, m.on);
    setVar(el, `--pd-color-on-${onSuffix}-solid`, m.onSolid);
  }

  // Resolved active accent
  setVar(el, "--pd-color-accent", activeMineral.ink);
  setVar(el, "--pd-color-accent-ink", activeMineral.ink);
  setVar(el, "--pd-color-accent-solid", activeMineral.solid);
  setVar(el, "--pd-color-accent-solid-hover", activeMineral.solidHover);
  setVar(el, "--pd-color-accent-bright", activeMineral.bright);
  setVar(el, "--pd-color-accent-soft", activeMineral.soft);
  setVar(el, "--pd-color-on-accent", activeMineral.on);
  setVar(el, "--pd-color-on-accent-solid", activeMineral.onSolid);
}
