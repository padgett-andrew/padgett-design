# `@apadgett/design`

Shared CSS-first design system, machine-readable token catalog, SolidJS 2 UI kit, and executable compliance test suite for `apadgett-com`, `padgett-home`, `personal-finance`, `macros`, `weather`, and (hygiene-only) `kantorei`.

## Installation

Pin to a release tag in `package.json` (ensure `.npmrc` includes `allow-git=root` on npm 12+):

```json
{
  "dependencies": {
    "@apadgett/design": "github:padgett-andrew/padgett-design#v1.6.0"
  }
}
```

## Exports & Usage

### Tailwind CSS v4 Apps (Astro, SolidJS / Vite)
```css
@import "tailwindcss";
@import "@apadgett/design/fonts.css";
@import "@apadgett/design/tailwind.css";
@import "@apadgett/design/base.css";
@import "@apadgett/design/primitives.css";
```

Set `<html lang="en" data-accent="blue">` using your app's signature accent (`blue`, `sage`, `plum`, `terracotta`, `cerulean`, plus optional `teal`, `amber`, `violet`).

### Machine-Readable Tokens & SSR Theme Boot (`@apadgett/design/tokens`)
```ts
import {
  createThemeInitScript,
  getChartTheme,
  SANCTUARY_TOKENS,
  THEME_META_COLORS,
} from "@apadgett/design/tokens";
```

Static JSON artifacts are also exported at `@apadgett/design/tokens.json` and `@apadgett/design/manifest` (`design-manifest.json`).

### Executable Design Compliance (`@apadgett/design/testing`)
Drop a ~15-line invariant test into any Vitest consumer repo:

```ts
import path from "node:path";
import { describeAccentContrastMatrix, describeDesignCompliance } from "@apadgett/design/testing";

describeDesignCompliance({
  rootDir: path.resolve(import.meta.dirname, ".."),
  themeInitPath: "public/theme-init.js",
});

describeAccentContrastMatrix("blue");
```

Custom-branded apps (such as `kantorei`) can import the brand-agnostic `describeUiHygiene({ rootDir, contrastPairs })` suite for a11y, reduced-motion, mobile ergonomics, CSP inline-style, and WCAG 2.1 AA contrast checks.

### SolidJS 2 UI Kit (`@apadgett/design/solid`), Chart Helpers (`@apadgett/design/charts`) & Swipe Core (`@apadgett/design/swipe`)
Import `Button`, `Badge`, `Card` (non-interactive tonal by default; `CardButton` / `CardLink` for semantic clickable cards), `Menu`, `SkipLink`, `SegmentedControl`, `Field`/`Input`/`Select`/`Textarea`, `ProgressBar`, `EmptyState`, `Skeleton`, `PageSkeleton`, `Sheet`, `ConfirmDialog`, `ConfirmButton`, `ThemeProvider`, `ThemeSegmentedControl`, `ThemeToggleButton`, `ToastProvider` (with optional Undo/action buttons), `ChartLiveRegion`, `createChartWidth`, and `createChartTouchScrub` from `@apadgett/design/solid`. Framework-agnostic bottom-sheet swipe physics are also exported directly from `@apadgett/design/swipe` (zero Solid dependency).

### Bundled Agent Skills (`skills/`)
Ships reusable workflow skills under `skills/` (including [skills/copy-restraint/SKILL.md](./skills/copy-restraint/SKILL.md)) alongside [DESIGN.md](./DESIGN.md) for consumer repositories.

## What's New in `v1.6.0`

- **Full 6-Surface WCAG 2.1 AA & Focus-Ring Hardening:** Calibrated dark `plum` (`#c082b0`), light `terracotta` (`#9e4a2e`), and light `cerulean` (`#2c6692`) so all 9 mineral hues clear `>= 4.5:1` across all 6 opaque surfaces including `surface-hover`, upgraded focus rings to solid `focus-visible:ring-accent`, hardened `FormFields` borders (`>= 3.0:1`), fixed dark-mode `@media print` token resets, layered CSS utilities cleanly, exposed `--shadow-*` in Tailwind v4 `@theme inline`, and added true `Newsreader Variable` italic `.woff2` subsets.
- **Chart Kit Geometry & Interaction Hardening:** `buildChartAreaPath` and `buildChartBandPath` emit disjoint closed polygons across `null`/`NaN` gaps, `formatChartTick` handles tiny spans & non-finite inputs, `createChartWidth` supports configurable `minWidth` and unconditional initial measurement, and `createChartTouchScrub` uses capture-phase outside clicks, scroll/resize rect invalidation, and keyboard scrubbing.
- **SolidJS 2.0 A11y, Theme Parity & Type Isolation:** Wired ARIA dialog labels/descriptions, focus restoration, and native `onClose` scroll-lock cleanup in `Sheet`/`ConfirmDialog`; focus management in `ConfirmButton`; Solid 2.0 persistent `aria-live` containers, sage success styling, `info()`, and hover/focus pause in `Toast`; unified `fallbackTheme`, `apple-mobile-web-app-status-bar-style`, and cross-tab `storage` sync across `theme-init.js`, `createThemeInitScript()`, and `ThemeProvider`; enabled `exactOptionalPropertyTypes` + `tsconfig.runtime.json`; and fixed `./solid/*` subpath exports.
- **Hardened Compliance Scanner & Reusable Accent Matrix:** Fixed JSX apostrophe & regex-literal comment stripping, multi-`<svg>` detection, static-`viewBox` `<text>` detection, `.tsx` class-constant scanning, raw-Tailwind nested border detection, CSS Color 4 color parsing, TS generic arrow handling, and exported `describeAccentContrastMatrix()`.
- **Bundled Copy-Restraint Skill & Release Automation:** Ships `skills/copy-restraint/SKILL.md` and adds `kantorei` plus `--only=` validation to `scripts/bump-consumers.mjs`.

## Development & Release Workflow

```bash
npm install
npm run build:tokens  # Regenerate tokens.json and design-manifest.json from CSS
npm run build:fonts   # Refresh >8 KB self-hosted woff2 subsets
npm run dev           # Launch interactive multi-accent dark/light preview
npm run verify        # Full CI parity gate (lint, lint:solid, typecheck, sizes, knip, test, build)
```

See [DESIGN.md](./DESIGN.md) for visual and copy rules, [skills/copy-restraint/SKILL.md](./skills/copy-restraint/SKILL.md) for the bundled copy-audit skill, [ARCHITECTURE.md](./ARCHITECTURE.md) for module boundaries, and [.agents/skills/release-and-bump/SKILL.md](./.agents/skills/release-and-bump/SKILL.md) for release propagation via `npm run bump:consumers`.
