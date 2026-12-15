# `@apadgett/design` — Canonical Design System Spec

This document defines the shared visual language for `apadgett-com`, `padgett-home`, `personal-finance`, `macros`, and `weather`.

## Aesthetic Pillars
- **Dark Mode (Default):** *Warm Midnight Sanctuary* — deep blue-charcoal canvas (`#0d1016`), layered slate surfaces (`#151922` → `#1d2330` → `#252c3b`), hairline translucent borders (`rgba(235, 240, 250, 0.07)`), and soft off-white ink (`#edf0f5`).
- **Light Mode (`html.light`):** *Warm Alabaster & Stone Linen* — warm alabaster paper (`#f6f4ef`), clean linen cards (`#fcfbf9`), stone-tinted borders (`rgba(28, 25, 23, 0.08)`), and charcoal ink (`#1c1e22`), calibrated to WCAG AA contrast.
- **Typography:**
  - Display / editorial headings: `Fraunces Variable` (`font-display`)
  - Body / UI controls: `Plus Jakarta Sans Variable` (`font-sans`)
  - Data / hostnames / metrics: `ui-monospace` (`font-mono`) + `.num` (`tabular-nums`) for all numbers, prices, macros, and temperatures.

## Per-App Signature Accents
Set `data-accent` on `<html>`:

| App | `data-accent` | Dark Accent | Light Accent |
|---|---|---|---|
| `apadgett-com` | `blue` | `#7bbbe3` | `#276084` |
| `personal-finance` | `sage` | `#58a484` | `#376a54` |
| `padgett-home` | `plum` | `#b87aa8` | `#6b3a5e` |
| `weather` | `cerulean` | `#6aa0cc` | `#2f6b99` |
| `macros` | `terracotta` | `#d88464` | `#a85134` |

## Theme Contract
- `<html>` carries `.dark` or `.light` plus `data-theme="dark" | "light"`.
- Include `@apadgett/design/theme-init.js` as a same-origin `<script src="/theme-init.js" data-storage-key="..."></script>` in `<head>` to prevent flash-of-wrong-theme without `'unsafe-inline'`.
- All font files are >8 KB `.woff2` subsets bundled same-origin for strict `font-src 'self'` CSP compliance.

## Rules for Contributors & AI Agents
1. **Never hardcode Tailwind zinc/slate/sky colors** for surfaces, borders, or body text. Always use semantic tokens (`bg-bg`, `bg-surface`, `bg-surface-elevated`, `text-text`, `text-text-secondary`, `text-muted`, `border-border`, `border-border-strong`, `text-accent`, `bg-accent-soft`).
2. **Use mineral tones** (`blue`, `sage`, `plum`, `teal`, `amber`, `violet`, `rose`, `terracotta`, `cerulean`) for charts, status indicators, and category chips.
3. **Reuse `@apadgett/design/solid` primitives** (`Button`, `Badge`, `Card`, `Sheet`, `SegmentedControl`, `Field`/`Input`/`Select`/`Textarea`, `ConfirmButton`, `ThemeProvider`, `ToastProvider`) in SolidJS 2 apps (`personal-finance`, `macros`, `weather`) instead of duplicating them per repo.
4. **Preserve >=44px mobile touch targets** on interactive controls (`Button`, `.btn-primary`/`.btn-secondary`, `Input`/`Select`, `SegmentedControl`, `Sheet` close button, `ConfirmButton`).
5. **Prefer minimal-border tonal hierarchy** on mobile: use `.tonal-panel` (`<Card tonal>`) and borderless `.tonal-tile` / `.sanctuary-subcard` (`--color-surface-calm`) instead of stacking nested borders inside cards; use `.scroll-strip` for horizontal pill/filter strips on narrow screens.
6. **Apply `.num`** to any currency, macro count, temperature, percentage, or timestamp column.
