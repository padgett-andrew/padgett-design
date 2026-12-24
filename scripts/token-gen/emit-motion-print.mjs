/**
 * Emits `src/css/motion-print.css` deterministically from `src/tokens.source.ts`,
 * keeping motion keyframes, `@starting-style` entrance transitions, reduced-motion
 * resets, and print-safe light-ink overrides synchronized with canonical tokens.
 */

function onTokenSuffix(hue) {
  return hue === "rose" ? "danger" : hue;
}

export function emitMotionPrintCss(source) {
  const lightMinerals = source.light.minerals;
  const printMineralLines = [];

  for (const hue of source.mineralHues) {
    const m = lightMinerals[hue];
    const onName = onTokenSuffix(hue);
    printMineralLines.push(
      `    --pd-color-${hue}: ${m.ink};`,
      `    --pd-color-${hue}-ink: ${m.ink};`,
      `    --pd-color-${hue}-solid: ${m.solid};`,
      `    --pd-color-${hue}-solid-hover: ${m.solidHover};`,
      `    --pd-color-${hue}-bright: ${m.bright};`,
      `    --pd-color-${hue}-soft: ${m.soft};`,
      `    --pd-color-on-${onName}: #ffffff;`,
      `    --pd-color-on-${onName}-solid: ${m.onSolid};`
    );
  }

  return `/*
 * @apadgett/design — Keyframes, Reduced Motion & Print Overrides (GENERATED from src/tokens.source.ts)
 * Imported by primitives.css. Kept unlayered so reduced-motion and print
 * overrides always take precedence over @layer components and @layer utilities.
 */

@keyframes pdShimmer {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

@keyframes pdFadeSlideIn {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes pdToastIn {
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes pdToastOut {
  from {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
  to {
    opacity: 0;
    transform: translateY(8px) scale(0.96);
  }
}

@keyframes pdSheetIn {
  from {
    opacity: 0;
    transform: translateY(18px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes pdBackdropIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

dialog.pd-sheet-motion[open] {
  animation: pdSheetIn var(--pd-duration-base) var(--pd-ease-out);
}

dialog.pd-sheet-motion[open]::backdrop {
  animation: pdBackdropIn var(--pd-duration-fast) var(--pd-ease-out);
}

@starting-style {
  dialog.pd-sheet-motion[open] {
    opacity: 0;
    transform: translateY(18px);
  }

  dialog.pd-sheet-motion[open]::backdrop {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .skeleton,
  .skeleton-text,
  .skeleton-circle {
    animation: none;
    background-image: none;
    background-color: var(--pd-color-skeleton);
  }

  .animate-fade-slide-in,
  .animate-toast-in,
  .animate-toast-out,
  dialog.pd-sheet-motion[open],
  dialog.pd-sheet-motion[open]::backdrop {
    animation: none;
  }

  .surface-panel,
  .surface-panel-bordered,
  .surface-panel-interactive,
  .surface-card,
  .surface-card-interactive,
  .tonal-panel,
  .tonal-panel-interactive,
  .btn-primary,
  .btn-secondary,
  .pd-sheet-motion {
    transition: none;
  }

  .surface-panel-interactive:hover,
  .surface-card-interactive:hover,
  .tonal-panel-interactive:hover {
    transform: none;
  }
}

@media print {
  .no-print,
  .ambient-glow {
    display: none;
  }

  :root,
  html,
  html.dark,
  html.light {
    color-scheme: light;
    --pd-color-bg: #ffffff;
    --pd-color-bg-outer: #ffffff;
    --pd-color-surface-sunken: #f5f5f5;
    --pd-color-surface-panel: #ffffff;
    --pd-color-surface: #ffffff;
    --pd-color-surface-calm: #ffffff;
    --pd-color-surface-raised: #ffffff;
    --pd-color-surface-elevated: #ffffff;
    --pd-color-surface-hover: #f5f5f5;
    --pd-color-surface-sheet: #ffffff;
    --pd-color-border: #d4d4d8;
    --pd-color-border-strong: #a1a1aa;
    --pd-color-text: #111111;
    --pd-color-text-secondary: #3f3f46;
    --pd-color-muted: #52525b;

    /* Print-safe light-ink mineral & accent tokens (WCAG AA on white paper) */
${printMineralLines.join("\n")}

    --pd-color-chart-grid: rgba(26, 23, 20, 0.12);
    --pd-color-chart-axis: #52525b;
    --pd-color-chart-crosshair: rgba(26, 23, 20, 0.28);
    --pd-color-chart-dot-stroke: #ffffff;
    --pd-color-chart-hover-band: rgba(26, 23, 20, 0.04);
  }

  html,
  body {
    background: #ffffff;
    color: #111111;
  }

  .surface-hero,
  .hero-card,
  .surface-panel,
  .surface-panel-bordered,
  .surface-card,
  .tonal-panel,
  .chart-card,
  .surface-tile,
  .tonal-tile {
    background: #ffffff;
    border: 1px solid #d4d4d8;
    box-shadow: none;
    break-inside: avoid;
  }
}
`;
}
