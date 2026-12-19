# `@apadgett/design`

Shared CSS-first design system, machine-readable token catalog, SolidJS 2 UI kit, and executable compliance test suite for `apadgett-com`, `padgett-home`, `personal-finance`, `macros`, `weather`, and (hygiene-only) `kantorei`.

## Installation

Pin to a release tag in `package.json` (ensure `.npmrc` includes `allow-git=root` on npm 12+):

```json
{
  "dependencies": {
    "@apadgett/design": "github:padgett-andrew/padgett-design#v1.7.0"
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

## What's New in `v1.7.0`

- **Interactive Chart A11y by Default:** `createChartTouchScrub` now requires `count` and returns `svgProps` (`tabindex`, `role="img"`, `aria-roledescription`, pointer + keyboard handlers), paired with `ChartLiveRegion` (`@apadgett/design/solid`) and `DESIGN-CHART-KEYBOARD` / `DESIGN-CHART-LIVE-REGION` compliance rules (`@apadgett/design/testing`).
- **Toast Undo Actions & Live-Region Hardening:** Moved `aria-atomic="true"` onto individual toast items, keyed toast rendering by stable ID for clean deduplication, isolated hover vs focus pause states, and added optional `action?: { label, onClick }` for Undo workflows.
- **Semantic Interactive Cards, WAI-ARIA Menu & SkipLink:** Removed clickable-`<div>` cursor encouragement from `Card`, added semantic `CardButton` and `CardLink`, and shipped accessible `Menu` (arrow keys, Home/End, typeahead, Tab/Escape focus restoration) and `SkipLink` primitives.
- **Framework-Agnostic Swipe Core (`@apadgett/design/swipe`):** Extracted zero-Solid bottom-sheet drag, velocity, and backdrop physics to `@apadgett/design/swipe` for Solid, React, Astro, and vanilla consumers while preserving `./solid/sheet-swipe`.
- **Calibrated Font Fallbacks & Dark/Light Print Accents:** Added OpenType metric-matched fallback `@font-face` rules (`size-adjust`, `ascent-override`, `descent-override`) in `src/css/fonts.css` to minimize font-swap CLS, plus WCAG 2.1 AA (`>= 4.5:1`) light-ink mineral hue overrides in `src/css/motion-print.css` preserving `data-accent` across both dark and light print.

## Development & Release Workflow

```bash
npm install
npm run build:tokens  # Regenerate tokens.json and design-manifest.json from CSS
npm run build:fonts   # Refresh >8 KB self-hosted woff2 subsets
npm run dev           # Launch interactive multi-accent dark/light preview
npm run verify        # Full CI parity gate (lint, lint:solid, typecheck, sizes, knip, test, build)
```

See [DESIGN.md](./DESIGN.md) for visual and copy rules, [skills/copy-restraint/SKILL.md](./skills/copy-restraint/SKILL.md) for the bundled copy-audit skill, [ARCHITECTURE.md](./ARCHITECTURE.md) for module boundaries, and [.agents/skills/release-and-bump/SKILL.md](./.agents/skills/release-and-bump/SKILL.md) for release propagation via `npm run bump:consumers`.
