# Repository Engineering Standards (`AGENTS.md`)

This repository publishes **`@apadgett/design`** — the shared Warm Midnight Sanctuary / Warm Alabaster Linen design system consumed by `apadgett-com`, `personal-finance`, `weather`, `macros`, and `padgett-home`.

## 1. Canonical Design & Engineering Rules
- **Canonical Visual Spec:** Follow `DESIGN.md` for all token, typography, accent, motion, mobile ergonomics, and chart standards.
- **SolidJS 2.0 Compatibility:** Never destructure component props; use two-argument `createEffect(compute, apply)`; avoid Node-only imports in exported `src/` modules so consumers remain Cloudflare Workers compatible.
- **CSP-Safe Theme Init:** `src/theme-init.js` is copied into static consumers (`public/theme-init.js`). Keep it zero-dependency, strict-CSP safe, and synced via `npm run bump:consumers` when tagging a release.
- **File Size Hygiene:** Keep `src/**/*.{ts,tsx,css}` modules concise and single-responsibility (`<= 400` lines target, `<= 500` lines ceiling).

## 2. Verification & Releases
Run all checks before committing or tagging a release (Node 24 per `.node-version`):
1. `npm run lint` (`biome lint --diagnostic-level=error`)
2. `npm run typecheck` (`tsc --noEmit`)
3. `npm test` (`vitest run`)
4. `npm run preview:build` (`vite build`)

Or run all four via `npm run check`. After tagging a new version (`vX.Y.Z`), propagate it to downstream repos with `npm run bump:consumers`.
