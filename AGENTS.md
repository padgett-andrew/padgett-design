# Repository Engineering Standards (`AGENTS.md`)

**Stack:** `@apadgett/design` (CSS tokens, Tailwind v4 bridge, self-hosted fonts, SolidJS 2 UI/chart kit, and Vitest compliance suite) · Governance via [`@apadgett/standards`](https://github.com/padgett-andrew/workflows) (`v2`).

## 1. Non-Negotiable Invariants
- **Visual Spec & Token Parity:** Follow `DESIGN.md` for all token, typography, accent, motion, mobile, and chart decisions. Keep `src/css/tokens.css`, `src/css/accents.css`, `src/tokens.js`, `tokens.json`, and `design-manifest.json` 100% synced (`npm run build:tokens`).
- **SolidJS 2.0 Compatibility:** Never destructure component props; use 2-arg `createEffect(compute, apply)`; pass `eslint-plugin-solid` v2 (`npm run lint:solid`).
- **Workers & Browser Safety:** Keep runtime exports (`src/tokens.js`, `src/charts.ts`, `src/solid/`) free of Node-only imports; keep Node/Vitest compliance utilities isolated under `src/testing/`.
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
