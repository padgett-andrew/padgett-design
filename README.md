# `@apadgett/design`

Shared CSS-first design system and SolidJS 2 UI kit for `apadgett-com`, `padgett-home`, `personal-finance`, `macros`, and `weather`.

## Installation

Pin to a release tag in `package.json`:

```json
{
  "dependencies": {
    "@apadgett/design": "github:padgett-andrew/padgett-design#v1.4.0"
  }
}
```

## Usage

### Tailwind CSS v4 Apps (Astro, SolidJS / Vite)
```css
@import "tailwindcss";
@import "@apadgett/design/fonts.css";
@import "@apadgett/design/tailwind.css";
@import "@apadgett/design/base.css";
@import "@apadgett/design/primitives.css";
```

Set `<html lang="en" data-accent="blue">` using your app's signature accent (`blue`, `sage`, `plum`, `terracotta`, `cerulean`, plus optional `teal`, `amber`, `violet`).

### Plain CSS Apps (`padgett-home`)
Copy `fonts.css` (rewritten to `/fonts/`), `tokens.css`, `accents.css`, and `fonts/*.woff2` during `npm run build:assets` and link them directly—zero frontend bundler required.

### SolidJS 2 UI Kit (`personal-finance`, `macros`, `weather`)
```tsx
import {
  Badge,
  Button,
  Card,
  ConfirmButton,
  ConfirmDialog,
  createChartTouchScrub,
  createChartWidth,
  computeChartLeftPad,
  computeXTickIndices,
  EmptyState,
  Field,
  Input,
  PageSkeleton,
  ProgressBar,
  SegmentedControl,
  Select,
  Sheet,
  Skeleton,
  Textarea,
  ThemeProvider,
  ThemeSegmentedControl,
  ThemeToggleButton,
  ToastProvider,
} from "@apadgett/design/solid";
```

### Framework-Agnostic Chart Helpers (Astro, SolidJS, Plain TS)
```ts
import {
  buildChartAreaPath,
  buildChartBandPath,
  buildChartLinePath,
  classifyTouchScrubAxis,
  computeChartLeftPad,
  computeXTickIndices,
  formatChartTick,
} from "@apadgett/design/charts";
```

## What's New in `v1.4.0`

Built on top of `v1.3.0`'s `Newsreader Variable` display serif migration:
- **Dark Mode `data-accent` Specificity Fix:** All 8 presets in `accents.css` now declare `html.dark[data-accent]`, `html[data-accent]`, and `[data-accent]` so Dark Mode signature accents cleanly override `:root, html.dark` on `<html>` while keeping Light Mode glows and nested preview scopes intact.
- **Borderless Skeleton & Shimmer Primitives:** Added `--pd-color-skeleton` / `--pd-color-skeleton-shine` tokens, `.skeleton` / `.skeleton-text` / `.skeleton-circle` CSS primitives, and SolidJS `<Skeleton>` + updated `<PageSkeleton>`.
- **Focus, Motion, Touch & Soft-Pill AA Polish:** Removed hardcoded `:focus-visible` radius overrides, added `@media (prefers-reduced-motion: reduce)` guardrails across CSS and `<Sheet>`, upgraded `ThemeToggleButton` to `>=44px` on mobile, and added `.pill-terracotta` / `.pill-cerulean` plus `*-bright` soft-pill foregrounds clearing WCAG AA (`>= 4.5:1`) on all surfaces.
- **Living Preview (`v1.4.0`):** Interactive multi-accent playground with `.scroll-strip`, borderless `.tonal-panel`/`.tonal-tile`, `<Skeleton>` demos, and a zero-shift 1:1 responsive SVG chart powered by `@apadgett/design/charts`.

## Development & Release Workflow

```bash
npm install
npm run build:fonts   # Refresh >8 KB self-hosted woff2 subsets from @fontsource-variable/*
npm run dev           # Launch interactive multi-accent dark/light preview
npm run check         # Typecheck + WCAG contrast/component tests + preview production build
```

To roll out a design update across all five apps:
1. Update tokens, primitives, or SolidJS components in this repo and verify with `npm run check`.
2. Bump `"version"` in `package.json` (and `package-lock.json`), commit, tag, and push:
   ```bash
   git tag -a v1.4.0 -m "v1.4.0 — Describe update"
   git push origin main v1.4.0
   ```
3. Bump consumer repos in one step (updates `package.json`, installs lockfiles, syncs `public/theme-init.js` and `padgett-home` assets, and runs each repo's checks):
   ```bash
   npm run bump:consumers -- v1.4.0 --dry-run
   npm run bump:consumers -- v1.4.0
   ```
   Review `git diff` in each consumer repo, then commit and push.

See [DESIGN.md](./DESIGN.md) for the canonical design tokens, accent matrix, and agent rules.
