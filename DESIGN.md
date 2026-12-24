# `@apadgett/design` — Canonical Design System Spec (`v2.0`)

This document defines the shared visual language for `apadgett-com`, `padgett-home`, `personal-finance`, `macros`, and `weather` (with framework-agnostic swipe physics and UI hygiene also consumed by `kantorei`).

## Aesthetic Pillars
- **Dark Mode (Default):** *Warm Obsidian* — low-chroma warm obsidian canvas (`#100f0e`), recessed sunken wells (`#0a0908`), tonal panel surfaces (`#161513` → `#1c1a17`), raised interactive chrome (`#23211e`), warm ivory hairline borders (`rgba(245, 241, 234, 0.08)`), and warm off-white ink (`#f2efe9`).
- **Light Mode (`html.light`):** *Warm Alabaster & Stone Linen* — strictly monotonic 4-tier elevation from recessed wells (`#eae5db`) and calm inner tiles (`#f0ece3`) to alabaster canvas (`#f5f3ee`), linen panels (`#fbfaf7`), and crisp raised floating surfaces (`#ffffff` with subtle paper shadow + stone hairline border), paired with warm obsidian ink (`#1a1917`).
- **Dual-Role Mineral Accents (`solid` + `ink`):** Every mineral hue separates vivid jewel-tone graphical fills (`--color-accent-solid` + `--color-on-accent-solid`, clearing `>= 4.5:1` foreground contrast and `>= 3.0:1` UI graphical contrast) from small-text ink (`--color-accent-ink` / `--color-accent`, clearing `>= 4.5:1` WCAG 2.1 AA across all opaque surfaces in both themes).
- **Typography & Architectural Scale:**
  - Display / editorial headings: optical-sized `Newsreader Variable` (`font-display`, `-0.025em` tracking, native normal + italic `.woff2`)
  - Body / UI controls: `Plus Jakarta Sans Variable` (`font-sans`, native normal + italic `.woff2` — 12 subsets total, all `> 8 KB`)
  - Data / code / metrics: `ui-monospace` (`font-mono`) + `.num` (`tabular-nums`) for all numbers, prices, macros, and temperatures
  - Structural micro labels: `.label-micro` (`11px`, `0.08em` tracking, muted) sanctioned for table headers, unit codes, and keyboard/status markers — never redundant category eyebrows above headings
  - Architectural radii: `20px` hero (`--pd-radius-hero`), `16px` card (`--pd-radius-card`), `12px` inner tile (`--pd-radius-tile`), `10px` controls (`--pd-radius-control`), plus explicit `--pd-text-*`, `--pd-space-*`, `--pd-duration-*`, and `--pd-ease-*` scales.

## Per-App Signature Accents
Set `data-accent` on `<html>`. All five flagship app accents are separated by `>= 30°` on the hue wheel:

| App | `data-accent` | Dark Solid / Ink | Light Solid / Ink |
|---|---|---|---|
| `apadgett-com` | `indigo` (`blue` alias) | `#445cd9` / `#95a8fa` | `#3550cc` / `#2b43b0` |
| `personal-finance` | `sage` | `#1d7653` / `#62c69c` | `#1d7a55` / `#176345` |
| `padgett-home` / `decision-lab` | `plum` | `#a33f8a` / `#d992c7` | `#8e3176` / `#772562` |
| `weather` | `cerulean` | `#0e7291` / `#5ec2e3` | `#0d7494` / `#0b5e79` |
| `macros` | `terracotta` | `#bd4620` / `#eb9475` | `#c24822` / `#9d3919` |

## Theme Contract
- `<html>` carries `.dark` or `.light` plus `data-theme="dark" | "light"` and `data-accent="<id>"`.
- `src/tokens.source.ts` is the single source of truth; `npm run build:tokens` deterministically emits `tokens.css`, `accents.css`, `tailwind.css`, `motion-print.css`, `tokens.js`, `tokens.d.ts`, `theme-init.js`, `tokens.json`, and `design-manifest.json`.
- Use `themeInitPlugin()` from `@apadgett/design/vite` (or serve `@apadgett/design/theme-init.js` same-origin) to prevent flash-of-wrong-theme without `'unsafe-inline'`.
- Import `@import "@apadgett/design/all.css";` immediately after `@import "tailwindcss";` in Tailwind v4 apps.
- All 12 bundled `.woff2` subsets are `> 8 KB` for strict `font-src 'self'` CSP compliance.

## Rules for Contributors & AI Agents
1. **Never hardcode Tailwind zinc/slate/sky colors** for surfaces, borders, or body text. Always use semantic tokens (`bg-bg`, `bg-surface-sunken`, `bg-surface-panel`, `bg-surface-raised`, `text-text`, `text-text-secondary`, `text-muted`, `border-border`, `border-border-strong`, `bg-accent-solid`, `text-on-accent-solid`, `text-accent-ink`, `bg-accent-soft`, `--pd-color-skeleton`).
2. **Use dual-role mineral tones** (`indigo`/`blue`, `sage`, `plum`, `teal`, `amber`, `violet`, `rose`, `terracotta`, `cerulean`) for buttons, controls, charts, and genuine status exceptions. Pair `*-solid` with `on-*-solid` for filled controls, `*-ink` for text, and `*-bright` over `*-soft` for soft badges.
3. **Reuse `@apadgett/design/solid` & `@apadgett/design/solid/charts` primitives** (`Button`, `IconButton`, `Badge`, `Card`/`CardButton`/`CardLink`, `MetricTile`, `Menu`, `SkipLink`, `Sheet`, `ConfirmDialog`, `SegmentedControl`, `Tabs`/`TabPanel`, `Disclosure`, `Tooltip`, `Field`/`Input`/`Select`/`Textarea`, `Checkbox`, `Switch`, `Slider`, `ProgressBar`, `EmptyState`, `ConfirmButton`, `Skeleton`, `PageSkeleton`, `ThemeProvider`, `ThemeSegmentedControl`, `ThemeToggleButton`, `ToastProvider`, `ChartFrame`, `ChartHeader`, `ChartPlot`, `ChartGrid`, `ChartSeries`, `ChartBand`, `ChartCrosshair`, `ChartLiveRegion`) instead of duplicating components per repo.
4. **Apply `.num`** to any currency, macro count, temperature, percentage, or timestamp column.
5. **Respect focus & reduced motion:** Never force a hardcoded `border-radius` on `:focus-visible`, pair every `outline-none` with a visible `ring-*`, and honor `@media (prefers-reduced-motion: reduce)` across animations, transitions, smooth scrolling, `Sheet`, `Toast`, `ProgressBar`, and `SegmentedControl`.

## Mobile & Surface Hierarchy Standards
- **Three canonical surface primitives (max 1 containment level):** Use `.surface-hero`, `.surface-panel` (`.surface-panel-bordered` when a hairline outline is needed), and borderless `.surface-tile` (`.tonal-panel` and `.tonal-tile` remain supported migration aliases). Never stack bordered boxes inside bordered cards.
- **Borderless loading skeletons:** Use `.skeleton`, `.skeleton-text`, `.skeleton-circle`, or `<Skeleton>` / `<PageSkeleton>` with zero borders and automatic static fallback under `prefers-reduced-motion: reduce`.
- **Touch targets & inputs:** Maintain `>= 44px` mobile touch targets on interactive controls and `16px` (`text-base sm:text-sm`) font size on mobile inputs to prevent iOS auto-zoom.
- **Horizontal control strips & edge-to-edge media:** Use `.scroll-strip` for narrow chip rows and `.bleed-mobile` where mobile visualizations need full width. Hide desktop-only shortcut hints below `640px`.

## Chart & Data Visualization Standards
- **Composable open-canvas smooth charts:** Prefer `<ChartFrame>`, `<ChartHeader>`, `<ChartPlot>`, `<ChartGrid>`, `<ChartBand>`, `<ChartSeries>` (defaulting to Fritsch-Carlson `curve="monotone"` with vertical `<linearGradient>` area fades), and `<ChartCrosshair>` from `@apadgett/design/solid/charts`.
- **1:1 CSS-pixel responsive `viewBox`:** Never render a fixed desktop `viewBox="0 0 800 300"` scaled down with CSS on mobile. Measure container width via `createChartWidth()` (`ResizeObserver`) so axis labels render at true `>= 12px` CSS pixels.
- **Touch-safe & keyboard/SR-accessible scrubbing without layout shift:** Wire `createChartTouchScrub({ count, ... })`, `touch-pan-y`, `{...scrub.svgProps}`, and `<ChartLiveRegion>` (automatic inside `<ChartFrame>`), with a fixed-height readout strip (`<ChartHeader>`) above the plot.
- **Safe SVG `<defs>`:** Always generate unique gradient/clip IDs per chart instance via `createUniqueId()`.

## Copy Restraint & Anti-Clutter Standards
Before keeping or adding any card, pill, badge, eyebrow/kicker, subtitle, banner, disclaimer, or helper line, apply the **End-User Value Test**: *"Is this information valuable? Does it help the end user?"* If not, remove it. Consumer repos can apply the bundled audit checklist in `skills/copy-restraint/SKILL.md`.
- **Audit in top-to-bottom visual reading order:** Inspect every visible string from top to bottom: headings, card headers and footers, metric sublabels, chart readouts, form labels, and table headers.
- **No redundant category pills, eyebrow kickers, or synonym stacks above titles:** Never place a redundant pill or category kicker immediately above a self-explanatory heading. Reserve `.label-micro` strictly for genuine structural labels (table headers, unit codes, station tags, shortcut keys).
- **No housekeeping, marketing, or legal meta-copy:** Cut internal housekeeping notes, generic brochure taglines on utility screens, boilerplate disclaimers, dismissed-card stub banners, fake assistant greetings, and obvious navigation hints.
- **No restated subtitles, helper filler, or button-echoing descriptions:** Omit `Sheet.subtitle`, `EmptyState.description`, and form hints whenever the title, controls, or buttons already communicate the scope.
- **No numeric figures or default/duplicate/zero-state `<Badge>` pills:** Display KPIs, currency totals, percentages, counts, and deltas with plain `.num` typography (`<MetricTile>`)—reserve `<Badge>` / `.pill-*` for genuine, non-obvious categorical exceptions or actionable alerts.
- **One source of truth per metric, fact, and control:** Never repeat identical live readouts or summary cards across the same screen, and hide empty optional narrative panels instead of rendering filler.
- **Zero implementation, vendor, or raw-code leakage:** Never leak frameworks, LLM slugs, internal theme codenames, hardcoded version pills, or fake OS window chrome into user-facing UI copy.
- **Never let brittle copy tests protect bad copy:** Keep behavioral accessibility, security, CSP, privacy, and contrast invariants strong without locking fragile prose strings.
