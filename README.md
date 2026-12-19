# `@apadgett/design`

Shared CSS-first design system, machine-readable token catalog, SolidJS 2 UI kit, and executable compliance test suite for `apadgett-com`, `padgett-home`, `personal-finance`, `macros`, `weather`, and (hygiene-only) `kantorei`.

## Installation

Pin to a release tag in `package.json` (ensure `.npmrc` includes `allow-git=root` on npm 12+):

```json
{
  "dependencies": {
    "@apadgett/design": "github:padgett-andrew/padgett-design#v1.5.0"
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
import { describeDesignCompliance } from "@apadgett/design/testing";

describeDesignCompliance({
  rootDir: path.resolve(import.meta.dirname, ".."),
  themeInitPath: "public/theme-init.js",
});
```

Custom-branded apps (such as `kantorei`) can import the brand-agnostic `describeUiHygiene({ rootDir, contrastPairs })` suite for a11y, reduced-motion, mobile ergonomics, CSP inline-style, and WCAG 2.1 AA contrast checks.

### SolidJS 2 UI Kit (`@apadgett/design/solid`) & Chart Helpers (`@apadgett/design/charts`)
Import `Button`, `Badge`, `Card` (tonal by default; `tonal={false}` or `variant="bordered"` for hairline borders), `SegmentedControl`, `Field`/`Input`/`Select`/`Textarea`, `ProgressBar`, `EmptyState`, `Skeleton`, `PageSkeleton`, `Sheet`, `ConfirmDialog`, `ConfirmButton`, `ThemeProvider`, `ThemeSegmentedControl`, `ThemeToggleButton`, `ToastProvider`, `createChartWidth`, and `createChartTouchScrub` from `@apadgett/design/solid`.

### Bundled Agent Skills (`skills/`)
Ships reusable workflow skills under `skills/` (including [skills/copy-restraint/SKILL.md](./skills/copy-restraint/SKILL.md)) alongside [DESIGN.md](./DESIGN.md) for consumer repositories.

## What's New in `v1.5.0`

- **Executable Design Governance (`@apadgett/design/testing`):** Shared `describeDesignCompliance()` and brand-agnostic `describeUiHygiene()` Vitest suites emitting self-remediating `[DESIGN-*]` diagnostics across assets, tokens, motion, focus rings, mobile ergonomics, charts, strict CSP, and anti-clutter containment.
- **Canonical Machine-Readable Tokens (`@apadgett/design/tokens` + `tokens.json` + `design-manifest.json`):** Runtime-agnostic `SANCTUARY_TOKENS`, `THEME_META_COLORS`, `getChartTheme()`, and deterministic CSP-hashable `createThemeInitScript()` verified 100% in sync with `src/css/*.css`.
- **Pit-of-Success Upstream Fixes:** `<Card>` now defaults to borderless `.tonal-panel` (`tonal={false}` / `variant="bordered"` opt-in), `SegmentedControl` enforces `min-w-[44px] sm:min-w-0`, `primitives.css` adds `.safe-pt` and `.safe-pb-bare`, and `src/solid/primitives.tsx` is modularized into focused components under `src/solid/primitives/`.
- **Self-Governance (`@apadgett/standards#v2.0.0`):** Unified `npm run verify` running Biome `check` (including `preview/`), SolidJS 2 ESLint (`lint:solid`), TypeScript, `padgett-check --all`, `knip`, Vitest, and Vite preview build via `cf-verify.yml@v2`.

## Development & Release Workflow

```bash
npm install
npm run build:tokens  # Regenerate tokens.json and design-manifest.json from CSS
npm run build:fonts   # Refresh >8 KB self-hosted woff2 subsets
npm run dev           # Launch interactive multi-accent dark/light preview
npm run verify        # Full CI parity gate (lint, lint:solid, typecheck, sizes, knip, test, build)
```

See [DESIGN.md](./DESIGN.md) for visual and copy rules, [skills/copy-restraint/SKILL.md](./skills/copy-restraint/SKILL.md) for the bundled copy-audit skill, [ARCHITECTURE.md](./ARCHITECTURE.md) for module boundaries, and [.agents/skills/release-and-bump/SKILL.md](./.agents/skills/release-and-bump/SKILL.md) for release propagation via `npm run bump:consumers`.
