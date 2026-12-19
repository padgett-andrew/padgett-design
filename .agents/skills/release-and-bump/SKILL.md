---
name: release-and-bump
description: Release a new tagged version of @apadgett/design and propagate it safely across all consumer repositories.
---

# Release & Bump `@apadgett/design`

Use this checklist whenever shipping a new `@apadgett/design` tag (`vX.Y.Z`) to downstream consumers (`apadgett-com`, `personal-finance`, `weather`, `macros`, `padgett-home`, and hygiene-only `kantorei`).

## 1. Prepare Release in `padgett-design`
1. Update tokens, CSS (`src/css/`), runtime helpers (`src/tokens.js`, `src/charts.ts`), Solid primitives (`src/solid/`), or compliance checks (`src/testing/`).
2. Bump `"version"` in `package.json` and update `README.md` with the new tag and release notes.
3. Regenerate machine-readable token artifacts and refresh lockfile metadata:
   - `npm run build:tokens`
   - `npm install --package-lock-only`
4. If font packages changed, refresh >8 KB `.woff2` subsets via `npm run build:fonts`.
5. Run the full verification gate until zero errors and zero warnings:
   - `npm run verify`
6. Commit cleanly on `main`, create an annotated tag, and push:
   - `git tag -a vX.Y.Z -m "vX.Y.Z — <summary>"`
   - `git push origin main vX.Y.Z`
7. Wait for `.github/workflows/ci.yml` to turn green on GitHub before bumping consumers.

## 2. Propagate to Consumer Repositories
1. Preview planned updates without modifying consumer workspaces:
   - `npm run bump:consumers -- vX.Y.Z --dry-run`
2. Apply the tag bump across consumers (updates `package.json`, refreshes `package-lock.json`, syncs `public/theme-init.js` and `padgett-home` assets, and runs `npm run verify` where defined):
   - `npm run bump:consumers -- vX.Y.Z`
3. Use `--only=weather,apadgett-com` to roll out incrementally when consumers need code migrations alongside a minor bump.
4. Review `git diff` in each consumer repo, verify `npm run verify` passes, and open PRs or push cleanly.
