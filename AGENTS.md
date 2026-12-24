# Repository Engineering Standards (`AGENTS.md`)

**Stack:** `@apadgett/design` (CSS tokens, Tailwind v4 bridge, self-hosted fonts, SolidJS 2 UI/chart kit, and Vitest compliance suite) · Governance via [`@apadgett/standards`](https://github.com/padgett-andrew/workflows) (`v2`).

## 1. Non-Negotiable Invariants
- **Visual Spec & Token Parity:** Follow `DESIGN.md` for all token, typography, accent, motion, mobile, and chart decisions. Author tokens solely in `src/tokens.source.ts` and keep all 9 generated artifacts (`src/css/tokens.css`, `src/css/accents.css`, `src/css/tailwind.css`, `src/css/motion-print.css`, `src/tokens.js`, `src/tokens.d.ts`, `src/theme-init.js`, `tokens.json`, `design-manifest.json`) 100% synced (`npm run build:tokens`).
- **SolidJS 2.0 Compatibility:** Never destructure component props; use 2-arg `createEffect(compute, apply)`; pass `eslint-plugin-solid` v2 (`npm run lint:solid`).
- **Workers & Browser Safety:** Keep runtime exports (`src/tokens.js`, `src/charts.ts`, `src/swipe.ts`, `src/solid/`) free of Node-only imports; keep Node/Vitest/Vite utilities isolated under `src/testing/` and `src/vite.ts`.
- **CSP-Safe Theme Init:** `src/theme-init.js` and `createThemeInitScript()` must remain zero-dependency and strict-CSP safe without `'unsafe-inline'`.
- **File & Function Budgets:** Keep hand-written modules `<= 400` lines target / `<= 500` lines ceiling (`padgett-check --all`) and Biome complexity `<= 20`.

## 2. Single Canonical Verification Entrypoint
Run and pass before committing or tagging a release (Node 24 per `.node-version`, identical to `.github/workflows/ci.yml`):

```bash
npm run verify
```

Fast inner-loop check while iterating:

```bash
npm run verify:fast
```

## 3. On-Demand References
- Architecture & export map: `ARCHITECTURE.md`
- Canonical visual & copy spec: `DESIGN.md`
- Release & consumer rollout procedure: `.agents/skills/release-and-bump/SKILL.md`
