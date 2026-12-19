# Architecture (`ARCHITECTURE.md`)

## 1. System Overview
- **Purpose:** Publishes `@apadgett/design`, the single source of truth for Sanctuary visual tokens, Tailwind CSS v4 utilities, self-hosted fonts, CSP-safe theme boot, chart helpers, SolidJS 2 primitives, and executable Vitest compliance suites across `apadgett-com`, `personal-finance`, `weather`, `macros`, `padgett-home`, and (hygiene-only) `kantorei`.
- **Runtime:** Pure ESM + CSS package. Runtime exports are browser and Cloudflare Workers compatible; `src/testing/` is Node/Vitest-only.

## 2. Module Layout & Dependency Direction

```text
preview/ (demo app)     tests/ (unit & contract verification)
      │                              │
      ▼                              ▼
src/solid/ (Solid 2 UI) ──▶ src/tokens.js, src/charts.ts & src/swipe.ts (pure ESM/TS)
      │                              ▲
      ▼                              │
src/css/ & fonts/ (canonical CSS) ◀── scripts/generate-tokens.mjs ──▶ tokens.json & design-manifest.json
                                     src/testing/ (Node/Vitest compliance suites, dev/test only)
```

| Layer | Path | Owns | Must Not Import |
| :--- | :--- | :--- | :--- |
| CSS & Fonts | `src/css/`, `fonts/` | Canonical Dark/Light tokens, accents, Tailwind v4 theme bridge, `.safe-pt`/`.safe-pb-bare`, >8 KB `.woff2` subsets & metric-adjusted fallbacks | Any JS/TS |
| Theme Boot | `src/theme-init.js` | Zero-dep strict-CSP external theme initializer | Any modules |
| Pure Runtime ESM/TS | `src/tokens.js`, `src/tokens.d.ts`, `src/charts.ts`, `src/swipe.ts` | `SANCTUARY_TOKENS`, `THEME_META_COLORS`, `getChartTheme`, `createThemeInitScript`, SVG math, framework-agnostic bottom-sheet swipe physics | `node:*`, `solid-js`, `vitest` |
| SolidJS 2 Kit | `src/solid/` (`primitives/` + `Sheet.tsx`, `Theme.tsx`, `Toast.tsx`, `ConfirmButton.tsx`, `ChartLiveRegion.tsx`, `charts.ts`) | Accessible tonal-default UI primitives (`Card`/`CardButton`/`CardLink`, `Menu`, `SkipLink`, etc.) & ResizeObserver/keyboard chart hooks | `node:*`, `vitest` |
| Governance Suite | `src/testing/` | `describeDesignCompliance`, `describeUiHygiene`, `describeAccentContrastMatrix`, pure `audit.ts`, WCAG contrast math | Imported only by test suites |
| Generated Artifacts | `tokens.json`, `design-manifest.json` | Machine-readable token tree & agent-ready rule/primitive catalog | Never hand-edit (`npm run build:tokens`) |
| Reusable Skills | `skills/` | Bundled agent workflow skills for consumer repos (e.g., `skills/copy-restraint/SKILL.md`) | Markdown only |

## 3. Key Invariants
1. **Zero Token Drift:** `tests/tokens.test.ts` parses `src/css/tokens.css` and `src/css/accents.css` directly, enforcing WCAG 2.1 AA (`>= 4.5:1`) across all 9 mineral hues × 6 opaque surfaces plus 100% parity with `src/tokens.js`, `tokens.json`, `design-manifest.json`, and `src/theme-init.js`.
2. **Pit-of-Success Defaults:** `<Card>` defaults to non-interactive borderless `.tonal-panel` (`CardButton`/`CardLink` for semantic clickable cards), `createChartTouchScrub` requires `count` and returns `svgProps` alongside `ChartLiveRegion`, `Menu` provides WAI-ARIA keyboard navigation & focus restoration, `SegmentedControl` enforces `min-w-[44px] sm:min-w-0` with arrow-key navigation, `primitives.css` ships `.safe-pt`, `.safe-pb-bare`, and WCAG-AA dark-mode print resets via `motion-print.css`, and `tsconfig.runtime.json` proves browser/Worker runtime exports stay Node-free.
3. **Self-Enforcing CI:** `.github/workflows/ci.yml` delegates to `padgett-andrew/workflows/.github/workflows/cf-verify.yml@v2` running `npm run verify` (Biome `check`, Solid 2 ESLint, `tsc` + `tsconfig.runtime.json`, `padgett-check --all`, `knip`, Vitest, Vite preview build).
