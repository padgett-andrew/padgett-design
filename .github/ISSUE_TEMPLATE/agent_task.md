---
name: Agent Task
about: Well-scoped vertical slice ready for an autonomous agent or solo founder to implement
title: "[Task] "
labels: ["ready-for-agent"]
assignees: []
---

## Goal & User Outcome
<!-- 1–2 sentences: what concrete token, SolidJS 2.0 primitive, chart, or compliance-suite outcome is true when this slice lands? -->

## Behavioral Acceptance Criteria / Evals
<!-- Define concrete, executable checks (Vitest token/contrast/SolidJS/theme-init compliance test or preview build check) -->
- [ ] 
- [ ] 
- [ ] 

## Scope & File Boundaries
<!-- List shared lock files and sibling slice paths under Out of scope; parsed by `agent-prompt-builder.mjs` as a hard forbidden-path guard. -->

**In scope:**
- `src/...`
- `tests/...`

**Out of scope (do not modify):**
- `package.json`
- `.github/workflows/**`

## Verification
- [ ] Token artifacts synced (`npm run build:tokens`) if tokens/accents changed
- [ ] SolidJS 2.0 lint (`npm run lint:solid`), strict Workers/browser safety, and WCAG 2.1 AA contrast checks pass
- [ ] `npm run verify` passes (including `preview:build`)

## Automerge Eligibility
<!-- Low-risk slices only (`chore`, `drift`, `docs`, or explicit `agent-automerge` opt-in). Changes touching exported APIs, `theme-init.js` CSP contract, `package.json`, `.github/` workflows, or secrets are ALWAYS ineligible for automerge. -->
- [ ] **Ineligible — human review required** (default; mandatory if touching token contracts, `theme-init.js`, package exports, workflows, or secrets)
- [ ] **Eligible for automerge** (low-risk `chore` / `drift` / `docs` / `agent-automerge` slice with zero sensitive paths)
