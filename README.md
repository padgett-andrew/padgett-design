# `@apadgett/design`

**Live Interactive Specimen:** [https://design.apadgett.com/](https://design.apadgett.com/)

Shared single-source design system, dual-role mineral token catalog, Vite theme-boot plugin, monotone-spline composable chart kit, SolidJS 2 UI primitives, and executable compliance test suite for `apadgett-com`, `personal-finance`, `weather`, `macros`, `padgett-home`, and (`swipe` + UI hygiene) `kantorei`.

## Interactive Showcase (`design.apadgett.com`)

Deployed automatically from `main` to Cloudflare Workers Static Assets with strict static CSP (zero `'unsafe-inline'`), self-hosted variable fonts, and PR preview + automated axe/header checks:

- **Dark & Light Split-Screen Comparator** — interactive draggable divider comparing warm obsidian dark and monotonic light surfaces on identical token-styled controls
- **Five Signature Mineral Accents** — live accent switcher across Mineral Blue (`apadgett.com`), Botanical Sage (`personal-finance`), Glacial Cerulean (`weather`), Warm Terracotta (`macros`), and Royal Plum (`decision-lab` / `padgett-home`) with miniature product slices
- **4-Tier Surface Elevation Stack** — interactive inspector for `surface-sunken`, `bg`, `surface-panel`, and `surface-raised`
- **Typography & Architectural Scale** — optical-sized `Newsreader` display, `Plus Jakarta Sans` regular + native italic subsets, `.num` tabular numerals, `.label-micro`, and spacing/radius rulers
- **Smooth-Curve Chart Lab** — live `monotone` (Fritsch-Carlson cubic spline) vs `linear` comparator across Weather, Portfolio, and Energy datasets
- **Interactive Primitive Gallery, Motion Playground & Live Contrast Matrix** — working demos of every SolidJS 2 primitive (including `Toast` Undo and `aria-invalid` fields), simulated reduced-motion playback, and live sRGB contrast ratios across all 4 surface tiers in Dark and Light modes

## Installation

Pin to a release tag in `package.json` (ensure `.npmrc` includes `allow-git=root` on npm 12+):

```json
{
  "dependencies": {
    "@apadgett/design": "github:padgett-andrew/padgett-design#v2.0.1"
  }
}
```

## Exports & Usage

### Tailwind CSS v4 Apps (Single-Line Import)
```css
@import "tailwindcss";
@import "@apadgett/design/all.css";
```

Individual CSS layers (`fonts.css`, `tokens.css`, `accents.css`, `tailwind.css`, `base.css`, `primitives.css`) remain exported for custom or non-Tailwind setups.

Set `<html lang="en" data-accent="blue">` using your app's signature accent (`blue` / `indigo` alias, `sage`, `plum`, `terracotta`, `cerulean`, plus `teal`, `amber`, `violet`).

### Automatic Zero-FOWT Theme Boot (`@apadgett/design/vite`)
Stop manually copying and byte-syncing `public/theme-init.js`:

```ts
import { themeInitPlugin } from "@apadgett/design/vite";

export default defineConfig({
  plugins: [tailwindcss(), solid(), themeInitPlugin({ storageKey: "my-app-theme" })],
});
```

### Machine-Readable Tokens & SSR Theme Boot (`@apadgett/design/tokens`)
```ts
import {
  createThemeInitScript,
  getChartTheme,
  SANCTUARY_TOKENS,
  THEME_META_COLORS,
} from "@apadgett/design/tokens";
```

Static JSON artifacts are exported at `@apadgett/design/tokens.json` and `@apadgett/design/manifest` (`design-manifest.json`).

### Composable Monotone-Spline Charts (`@apadgett/design/solid/charts` & `@apadgett/design/charts`)
```tsx
import {
  ChartBand,
  ChartCrosshair,
  ChartFrame,
  ChartGrid,
  ChartHeader,
  ChartPlot,
  ChartSeries,
} from "@apadgett/design/solid/charts";
```

`<ChartFrame>` and `<ChartPlot>` automatically wire 1:1 `ResizeObserver` width measurement, `touch-pan-y` scrubbing, keyboard navigation, `<ChartLiveRegion>`, unique gradient `<defs>` IDs, and Fritsch-Carlson monotone cubic spline curves (`curve="monotone"`).

### SolidJS 2 UI Kit (`@apadgett/design/solid`) & Swipe Core (`@apadgett/design/swipe`)
- **Surfaces & Navigation:** `Card` (`CardButton`, `CardLink`), `MetricTile`, `SegmentedControl` (WAI-ARIA `radiogroup` with raised sliding thumb), `Tabs` / `TabPanel`, `Disclosure`, `Menu` (portaled with flip positioning, `menuitemcheckbox`, and trailing slots), `SkipLink`, `Tooltip`
- **Actions & Forms:** `Button`, `IconButton`, `ConfirmButton`, `Field` / `Input` / `Select` / `Textarea`, `Checkbox`, `Switch`, `Slider`, `ProgressBar` (GPU-composited CSS `scaleX()` pill)
- **Feedback, Motion & Theme:** `Badge`, `EmptyState`, `Skeleton`, `PageSkeleton`, `Sheet` (native `<dialog>` + swipe dismiss + `@starting-style` entrance), `ConfirmDialog`, `ToastProvider` (Undo actions, live horizontal swipe follow, exit motion), `ThemeProvider` (hydration-safe mount sync), `ThemeSegmentedControl`, `ThemeToggleButton`
- **Framework-Agnostic Swipe Core (`@apadgett/design/swipe`):** Zero-Solid bottom-sheet drag and velocity physics (used by `kantorei` and Solid `Sheet`).

### Executable Design Compliance (`@apadgett/design/testing`)
```ts
import path from "node:path";
import { describeAccentContrastMatrix, describeDesignCompliance } from "@apadgett/design/testing";

describeDesignCompliance({
  rootDir: path.resolve(import.meta.dirname, ".."),
});

describeAccentContrastMatrix("blue");
```

Custom-branded apps (`kantorei`) can import brand-agnostic `describeUiHygiene({ rootDir, contrastPairs })`.

## What's New in `v2.0.1`

- **Restored Calm Coastal Mineral Blue (`~203°`):** Replaced v2.0.0's high-saturation electric indigo (`#445cd9` / `#3550cc` / `#95a8fa`) with calm Mineral Blue (`#2d688d` solid / `#7bbbe3` ink in Dark; `#2b668c` solid / `#276084` ink in Light) and gentle ambient glows across both `blue` and its `indigo` alias, clearing full WCAG 2.1 AA contrast across every opaque surface tier.

## What's New in `v2.0.0`

- **Live Deployed Editorial Specimen (`https://design.apadgett.com/`):** Full interactive showcase built from `preview/` and deployed via Cloudflare Workers Static Assets with strict CSP and automated PR browser audits.
- **Single-Source Token Codegen:** `src/tokens.source.ts` is the sole source of truth generating all 9 token artifacts (`tokens.css`, `accents.css`, `tailwind.css`, `motion-print.css`, `tokens.js`, `tokens.d.ts`, `theme-init.js`, `tokens.json`, `design-manifest.json`) deterministically via `npm run build:tokens`.
- **4-Tier Surface Elevation & Warm Obsidian Dark Mode:** Fixed inverted light-mode elevation with dedicated `surface-sunken`, `bg`, `surface-panel`, and crisp white `surface-raised` tiers, and shifted dark surfaces from cold blue-slate to refined warm obsidian with warm ivory hairlines.
- **Dual-Role Mineral Accents (`solid` + `ink`):** Separated graphical fills (`accent-solid`) from WCAG AA small-text ink (`accent-ink`) across every mineral hue.
- **Architectural Scale & Complete Typography:** Tightened radii (`16px` card / `12px` tile / `10px` control), added explicit type/spacing/motion tokens, enabled display optical sizing, sanctioned `.label-micro`, and bundled native `Plus Jakarta Sans` italic `.woff2` subsets (12 subsets total).
- **Composable Smooth Charts & 8 New Primitives:** Added Fritsch-Carlson monotone cubic splines + vertical area-fade helpers and 7 composable SolidJS 2 chart components, fixed `ProgressBar`, `Menu`, `FormFields`, `SegmentedControl`, and `ThemeProvider`, and added `Checkbox`, `Switch`, `Slider`, `Tabs`, `Disclosure`, `Tooltip`, `IconButton`, and `MetricTile`.
- **Developer Ergonomics & Clean Governance:** Exported `@apadgett/design/all.css` and `@apadgett/design/vite` (`themeInitPlugin`), consolidated 10 overlapping CSS card classes into 3 canonical surface primitives (`.surface-hero`, `.surface-panel`, `.surface-tile`), and removed the blanket `DESIGN-NO-UPPERCASE` check.

## Development & Release Workflow

```bash
npm install
npm run build:tokens  # Regenerate all 9 CSS/JS/TS/JSON token artifacts from src/tokens.source.ts
npm run build:fonts   # Refresh 12 >8 KB self-hosted woff2 subsets
npm run dev           # Launch interactive multi-accent dark/light specimen locally
npm run cf:dry-run    # Build static dist/ and validate Cloudflare Workers Static Assets bundle
npm run verify        # Full CI parity gate (lint, lint:solid, typecheck, sizes, knip, test, cf:dry-run)
```

See [DESIGN.md](./DESIGN.md), [ARCHITECTURE.md](./ARCHITECTURE.md), and [skills/copy-restraint/SKILL.md](./skills/copy-restraint/SKILL.md).
