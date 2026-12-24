# Architecture (`ARCHITECTURE.md`)

## 1. System Overview
- **Purpose:** Publishes `@apadgett/design` `v2.0.0`, the single-source design system for visual tokens, Tailwind CSS v4 utilities, self-hosted fonts, Vite/CSP theme boot, monotone-spline chart math, SolidJS 2 UI & composable chart kits, and executable Vitest compliance suites across `apadgett-com`, `personal-finance`, `weather`, `macros`, `padgett-home`, and (`swipe` + UI hygiene) `kantorei`.
- **Runtime:** Pure ESM + CSS package. Browser/Cloudflare Workers runtime exports stay Node-free (`tsconfig.runtime.json`); `src/testing/` and `src/vite.ts` are Node/build/test-only.

## 2. Module Layout & Dependency Direction

```text
src/tokens.source.ts (SINGLE SOURCE OF TRUTH)
       │
       ▼  scripts/generate-tokens.mjs (scripts/token-gen/*.mjs)
       ├──▶ src/css/{tokens,accents,tailwind,motion-print}.css
       ├──▶ src/tokens.js, src/tokens.d.ts, src/theme-init.js
       └──▶ tokens.json, design-manifest.json

preview/ (design.apadgett.com specimen)   tests/ (unit & contract verification)
      │                                         │
      ▼                                         ▼
src/solid/ (Solid 2 UI & charts) ──▶ src/tokens.js, src/charts.ts, src/swipe.ts (pure ESM/TS)
src/vite.ts (Vite theme-init plugin) src/testing/ (Node/Vitest compliance suites, dev/test only)
```

| Layer | Path | Owns | Must Not Import |
| :--- | :--- | :--- | :--- |
| Token Source | `src/tokens.source.ts` | Canonical Dark/Light 4-tier surfaces, dual-role minerals (`solid`/`ink`), typography/spacing/radii/motion scales | Any runtime/DOM code |
| Codegen | `scripts/generate-tokens.mjs`, `scripts/token-gen/`, `scripts/manifest-catalog.mjs` | Deterministic generation of CSS, JS, TS declarations, `theme-init.js`, `tokens.json`, `design-manifest.json` | Solid / Vitest |
| CSS & Fonts | `src/css/`, `fonts/` | Generated tokens + `all.css`, `base.css`, `primitives.css`, `fonts.css`, 12 `> 8 KB` `.woff2` subsets (Newsreader + Plus Jakarta Sans normal & italic) | Any JS/TS |
| Theme Boot & Vite | `src/theme-init.js`, `src/vite.ts` | Zero-dep strict-CSP external theme boot & exported `themeInitPlugin` for Vite/Astro | `solid-js`, `vitest` |
| Pure Runtime ESM/TS | `src/tokens.js`, `src/tokens.d.ts`, `src/charts.ts`, `src/swipe.ts` | `SANCTUARY_TOKENS`, `getChartTheme`, `createThemeInitScript`, Fritsch-Carlson monotone splines, area fade stops, swipe physics | `node:*`, `solid-js`, `vitest` |
| SolidJS 2 Kit | `src/solid/` (`primitives/`, `charts/`, `Sheet.tsx`, `Theme.tsx`, `Toast.tsx`, `ConfirmButton.tsx`, `ChartLiveRegion.tsx`, `charts.ts`) | Accessible UI primitives (`Menu`, `Checkbox`, `Switch`, `Slider`, `Tabs`, `Disclosure`, `Tooltip`, `IconButton`, `MetricTile`, `SegmentedControl`, etc.) & composable chart kit (`ChartFrame`, `ChartHeader`, `ChartPlot`, `ChartGrid`, `ChartSeries`, `ChartBand`, `ChartCrosshair`) | `node:*`, `vitest` |
| Live Specimen | `preview/`, `wrangler.jsonc` | Interactive editorial showcase deployed to `https://design.apadgett.com/` via Cloudflare Workers Static Assets with strict static CSP (`preview/public/_headers`) | `src/testing/`, `node:*` |
| Governance Suite | `src/testing/` | `describeDesignCompliance`, `describeUiHygiene`, `describeAccentContrastMatrix`, pure `audit.ts`, WCAG contrast math | Imported only by test suites |
| Reusable Skills | `skills/` | Bundled agent workflow skills for consumer repos (`skills/copy-restraint/SKILL.md`) | Markdown only |

## 3. Key Invariants
1. **Single-Source Zero Token Drift:** `npm run build:tokens` generates all 9 CSS/JS/TS/JSON outputs deterministically from `src/tokens.source.ts`. Automated tests verify WCAG 2.1 AA contrast (`>= 4.5:1`) for all dual-role mineral `ink`, `solid`/`onSolid`, and soft-pill pairs across all opaque surfaces, `>= 3.0:1` graphical contrast for `solid` fills, strict Light/Dark 4-tier elevation polarity, and `>= 30°` hue separation across all 5 flagship app accents.
2. **Pit-of-Success Primitives & Charts:** `<Card>` defaults to borderless `.surface-panel`, `Menu` portals with collision flipping and `menuitemcheckbox`, `SegmentedControl` uses WAI-ARIA `radiogroup` with a high-contrast `surface-raised` sliding thumb, `ProgressBar` animates via GPU-composited CSS `scaleX()`, `ThemeProvider` syncs hydration-safely on mount, and `<ChartFrame>`/`<ChartPlot>` wire `ResizeObserver`, `touch-pan-y`, keyboard scrubbing, `<ChartLiveRegion>`, and monotone splines automatically.
3. **Self-Enforcing CI/CD:** `.github/workflows/ci.yml` delegates to `padgett-andrew/workflows` (`cf-verify.yml@v2` running `npm run verify` with `wrangler deploy --dry-run`, `cf-preview.yml@v2` + `browser-verify.yml@v2` on PRs, and `cf-deploy.yml@v2` deploying `https://design.apadgett.com/` on `main`).
