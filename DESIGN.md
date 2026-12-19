# `@apadgett/design` — Canonical Design System Spec

This document defines the shared visual language for `apadgett-com`, `padgett-home`, `personal-finance`, `macros`, and `weather`.

## Aesthetic Pillars
- **Dark Mode (Default):** *Warm Midnight Sanctuary* — deep blue-charcoal canvas (`#0d1016`), layered slate surfaces (`#151922` → `#1d2330` → `#252c3b`), hairline translucent borders (`rgba(235, 240, 250, 0.07)`), and soft off-white ink (`#edf0f5`).
- **Light Mode (`html.light`):** *Warm Alabaster & Stone Linen* — warm alabaster paper (`#f6f4ef`), clean linen cards (`#fcfbf9`), stone-tinted borders (`rgba(28, 25, 23, 0.08)`), and charcoal ink (`#1c1e22`), calibrated to WCAG AA contrast.
- **Typography:**
  - Display / editorial headings: `Newsreader Variable` (`font-display`)
  - Body / UI controls: `Plus Jakarta Sans Variable` (`font-sans`)
  - Data / code / metrics: `ui-monospace` (`font-mono`) + `.num` (`tabular-nums`) for all numbers, prices, macros, and temperatures.

## Per-App Signature Accents
Set `data-accent` on `<html>`:

| App | `data-accent` | Dark Accent | Light Accent |
|---|---|---|---|
| `apadgett-com` | `blue` | `#7bbbe3` | `#276084` |
| `personal-finance` | `sage` | `#58a484` | `#376a54` |
| `padgett-home` | `plum` | `#c082b0` | `#6b3a5e` |
| `weather` | `cerulean` | `#6aa0cc` | `#2c6692` |
| `macros` | `terracotta` | `#d88464` | `#9e4a2e` |

## Theme Contract
- `<html>` carries `.dark` or `.light` plus `data-theme="dark" | "light"` and `data-accent="<id>"`.
- `accents.css` declares `html.dark[data-accent="<id>"]`, `html[data-accent="<id>"]`, and `[data-accent="<id>"]` (with `html.light[data-accent="<id>"]` light-glow overrides) so signature accents always override `:root, html.dark` on `<html>` while still supporting nested preview scopes.
- Include `@apadgett/design/theme-init.js` as a same-origin `<script src="/theme-init.js" data-storage-key="..."></script>` in `<head>` to prevent flash-of-wrong-theme without `'unsafe-inline'`.
- All font files are >8 KB `.woff2` subsets bundled same-origin for strict `font-src 'self'` CSP compliance.

## Rules for Contributors & AI Agents
1. **Never hardcode Tailwind zinc/slate/sky colors** for surfaces, borders, or body text. Always use semantic tokens (`bg-bg`, `bg-surface`, `bg-surface-elevated`, `text-text`, `text-text-secondary`, `text-muted`, `border-border`, `border-border-strong`, `text-accent`, `bg-accent-soft`, `--pd-color-skeleton`).
2. **Use mineral tones** (`blue`, `sage`, `plum`, `teal`, `amber`, `violet`, `rose`, `terracotta`, `cerulean`) for charts, semantic data emphasis, and genuine status exceptions. When soft pills (`.pill-*` or Solid `<Badge>`) are warranted for non-obvious categorical alerts, they always pair `*-bright` text over `*-soft` backgrounds so every accent clears WCAG AA (`>= 4.5:1`) across all surfaces in both themes.
3. **Reuse `@apadgett/design/solid` primitives** (`Button`, `Badge`, `Card`/`CardButton`/`CardLink`, `Menu`, `SkipLink`, `Sheet`, `ConfirmDialog`, `SegmentedControl`, `Field`/`Input`/`Select`/`Textarea`, `ProgressBar`, `EmptyState`, `ConfirmButton`, `Skeleton`, `PageSkeleton`, `ThemeProvider`, `ThemeSegmentedControl`, `ThemeToggleButton`, `ToastProvider`, `ChartLiveRegion`, `createChartWidth`, `createChartTouchScrub`) in SolidJS 2 apps (`personal-finance`, `macros`, `weather`) instead of duplicating them per repo.
4. **Apply `.num`** to any currency, macro count, temperature, percentage, or timestamp column.
5. **Respect focus & reduced motion:** Never force a hardcoded `border-radius` on `:focus-visible` (preserve each control's native radius), provide crisp `:focus-visible` outlines on custom buttons, and honor `@media (prefers-reduced-motion: reduce)` across CSS animations, transitions, smooth scrolling, and `Sheet` drawer motion.

## Mobile & Surface Hierarchy Standards
- **Minimal-border tonal depth (max 1 containment level):** Never stack bordered boxes inside bordered cards. Use `.tonal-panel` (`<Card tonal>`), borderless `.tonal-tile` / `.sanctuary-subcard` (`--color-surface-calm`), subtle horizontal dividers (`divide-y divide-border/50`), and whitespace to separate hierarchy instead of wireframe boxes.
- **Borderless loading skeletons:** Use `.skeleton`, `.skeleton-text`, `.skeleton-circle`, or `<Skeleton>` / `<PageSkeleton>` (`--pd-color-skeleton` & `--pd-color-skeleton-shine`) with zero borders and automatic static fallback under `prefers-reduced-motion: reduce`.
- **Touch targets & inputs:** Maintain `>=44px` mobile touch targets on interactive controls (`Button`, `.btn-primary`/`.btn-secondary`, `ThemeToggleButton`, `Input`/`Select`, `SegmentedControl`, `Menu`, `SkipLink`, `Sheet` close button, `ConfirmButton`) and `16px` (`text-base sm:text-sm`) font size on mobile inputs to prevent iOS auto-zoom.
- **Horizontal control strips:** Wrap interactive filter controls, layer toggles, and chip strips in `.scroll-strip` so narrow viewports scroll smoothly without ugly multi-row wrapping.
- **Edge-to-edge media & responsive lists:** Use `.bleed-mobile` (`-mx-4 sm:mx-0`) for mobile maps and dense visualizations where horizontal room matters. Replace wide multi-column tables with stacked mobile rows (`sm:hidden` / `hidden sm:table`) instead of forcing horizontal page overflow.
- **Hide desktop-only affordances on touch viewports:** Hide desktop-only keyboard shortcut hints (`⌘K` hints) below `640px`.

## Chart & Data Visualization Standards
- **Open-canvas charts:** Do not wrap an `<svg>` chart in nested bordered sub-cards; place charts directly on the page or inside a borderless `.chart-card` / `.tonal-panel`.
- **1:1 CSS-pixel responsive `viewBox`:** Never render a fixed desktop `viewBox="0 0 800 300"` scaled down with CSS on mobile — that shrinks axis text below readable sizes. Measure container width via `createChartWidth()` (`ResizeObserver`) and set `viewBox={`0 0 ${width()} ${height}`}` so text renders at true CSS pixels.
- **Readable axes & collision-free ticks:** Keep axis labels at `>=12px` (`text-xs` / `font-size="12"`), compute dynamic left padding with `computeChartLeftPad(...)`, and pick evenly spaced, non-overlapping X-axis ticks with `computeXTickIndices(n, plotW)`.
- **Touch-safe & keyboard/SR-accessible scrubbing without layout shift:** Pass `count` to `createChartTouchScrub(...)`, spread `{...scrub.svgProps}` onto the `touch-pan-y` `<svg>` (enabling focusable `tabindex="0"`, `role="img"`, and arrow/Home/End/Escape scrubbing), and pair with `<ChartLiveRegion>` for screen-reader readouts. Render the visible legend / scrubbed readout in a fixed-height row above the plot so hovering never shifts layout.
- **Safe SVG `<defs>` & label contrast:** Generate unique gradient/clip IDs per chart instance (`createUniqueId()`), and give reference-line labels an opaque `bg-bg` stroke halo (`paint-order="stroke"`) so they stay legible across gridlines.

## Copy Restraint & Anti-Clutter Standards
Before keeping or adding any card, pill, badge, eyebrow/kicker, subtitle, banner, disclaimer, or helper line, apply the **End-User Value Test**: *"Is this information valuable? Does it help the end user?"* If not, remove it. Consumer repos can apply the bundled audit checklist in `skills/copy-restraint/SKILL.md`.
- **Audit in top-to-bottom visual reading order:** Never review body prose alone—inspect every visible string as a cold visitor scans the screen top-to-bottom: eyebrows, kickers, card headers and footers, metric sublabels, chart legends/subtitles/captions, slider and checkbox labels, and table headers.
- **No category/domain pills, eyebrow kickers, or synonym stacks above titles:** Never place a redundant pill or uppercase eyebrow immediately above a self-explanatory heading (e.g., no `Finance` pill above `Household Finance`, no `Month Note` or `Wealth Note` above a summary, no `Complete` pill above `All milestones complete`, no `Active Focus` or `Guardrail` pill above a card title, and no `Career` → `Experience` synonym triples).
- **No housekeeping, marketing, or legal meta-copy:** Cut internal/demo housekeeping notes (`"sample household, resets daily"`), generic marketing taglines or brochure copy on utility/login screens, boilerplate legal disclaimers (`"Planning estimates only, not financial advice"`), dismissed-card stub banners (`"Tucked away for now"`), fake assistant greetings, and obvious navigation hints (`"Swipe →"`).
- **No restated subtitles, helper filler, or button-echoing descriptions:** Omit `Sheet.subtitle`, `EmptyState.description`, and form helper text whenever the title, form labels, options, or action buttons already communicate the scope (e.g., do not add `"Transactions, holdings, or balances"` under `"Import CSV"` above a picker listing those exact options, or `"Clear filters to see all activity"` above `"Clear Filters"`).
- **No numeric figures or default/duplicate/zero-state `<Badge>` pills:** Display KPIs, currency totals, percentages, counts, and deltas with plain `.num` typography—never wrap numbers in pills (`Savings Rate 24%`, `Debt Ratio 0.0%`, `+$500`, `68% of assets`). Omit zero-state, quiet-day, routine-default, or duplicate pills (`0.0%`, `Alerts (0)`, `0 active`, `On Track`, `Steady`, `Neutral`, `Done` next to a `✓` icon, `Excluded` inside an `Excluded` tab, or `Supports`/`Stretches` above a sentence stating the same thing). Reserve `<Badge>` / `.pill-*` strictly for genuine, non-obvious categorical exceptions, single-item active highlights, or actionable alerts (`Reconnect`, `Behind`, `Needs Attention`, severe advisories); for real-time states like `Live`, prefer a quiet status dot + inline text.
- **One source of truth per metric, fact, and control:** Never repeat the same live projection, summary, dry-day notice, or status across multiple cards on the same screen, stack verbatim summary cards that paraphrase hero numbers directly above or below them, or add per-card overrides for site-wide settings (like dark/light theme or global sync). When an AI/deterministic narrative card or optional summary panel has no actionable warning or data, hide it rather than rendering filler.
- **Zero implementation, vendor, or raw-code leakage (and no decorative chrome):** Never put frameworks, languages, databases, hashing algorithms, vendor/provider names or parentheticals, raw subdomains/hostnames on app cards, raw HTTP status codes, raw meteorological/aviation codes (`SPC Day 1: MRGL`, ICAO codes where human names fit), LLM vendor/model slugs (`Gemini`, `gemini-2.5-flash`), internal design-system theme codenames (`Warm Midnight Sanctuary`, `Alabaster Linen`), hardcoded version pills, fake OS window bars/traffic-light dots, or raw debug dumps in user-facing UI copy or chrome.
- **No useless version trivia, internal plumbing, inventory counts, or unbuilt teasers:** Omit gratuitous package, runtime, framework, and standard version numbers (`v1.5`, `v2`, `Go 1.26`, `Node 24`, `WCAG 2.1 AA`, `Draft 2020-12`), internal CLI/file/function/linter/CI names, inventory counts (`"2 live studies"`), arbitrary numbering (`"Study 01"`), and unclickable `"Upcoming"` / `"Coming soon"` teasers in user-facing copy.
- **No academic citations, jargon, or behavioral lectures in daily UI:** Keep everyday screens calm and scannable—never display author/year paper citations (`Bandura`), statistical acronyms (`EWMA`, `QPF (×100)`), or generic behavioral-science essays/tips (`"Why this matters"`) on primary dashboards or simulators. Keep optional methodology concise and plain-English inside a quiet on-demand explainer sheet without citation lists.
- **Verify every dynamic state and chart surface:** Check toggles and checkboxes in both checked and unchecked states so labels never read backwards, keep slider scale and unit captions synced live, verify chart subtitles and strict series-to-legend color parity across tab switches, match nouns to the active domain, and reconcile summary counts with zero off-by-one drift.
- **Never let brittle copy tests protect bad copy:** Update obsolete string-matching copy assertions when removing clutter or tightening labels, while keeping real security, CSP, privacy, accessibility, and schema invariants intact.
