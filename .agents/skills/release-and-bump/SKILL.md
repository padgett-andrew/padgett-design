---
name: release-and-bump
description: Release a new tagged version of @apadgett/design and propagate it safely across all consumer repositories.
---

# Release & Bump `@apadgett/design`

Use this checklist whenever shipping a new `@apadgett/design` tag (`vX.Y.Z`) to downstream consumer repositories defined in your external consumers manifest.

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
Provide your private consumer manifest JSON via `--manifest <path>` or the `PADGETT_CONSUMERS_MANIFEST` environment variable (`{ "consumers": [{ "name", "relDir", "depField", "syncThemeInit"?, "postInstallCmd"?, "checkCmd"? }] }`).

1. Preview planned updates without modifying consumer workspaces:
   - `npm run bump:consumers -- vX.Y.Z --manifest /path/to/consumers.json --dry-run`
2. Apply the tag bump across consumers (updates `package.json`, refreshes `package-lock.json`, syncs `theme-init.js` or runs any configured `postInstallCmd`, and runs `npm run verify` or `checkCmd`):
   - `PADGETT_CONSUMERS_MANIFEST=/path/to/consumers.json npm run bump:consumers -- vX.Y.Z`
3. Use `--only=weather,apadgett-com` to roll out incrementally when consumers need code migrations alongside a minor bump.
4. Review `git diff` in each consumer repo, verify `npm run verify` passes, and open PRs or push cleanly.
