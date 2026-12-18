import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { DesignViolation } from "./types";

const CANONICAL_THEME_INIT_PATH = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "theme-init.js"
);

export function checkThemeInitSync(rootDir: string, themeInitPath: string): DesignViolation[] {
  const targetAbs = path.resolve(rootDir, themeInitPath);
  if (!fs.existsSync(targetAbs)) {
    return [
      {
        ruleId: "DESIGN-THEME-INIT-SYNC",
        file: themeInitPath,
        what: `Missing synced theme initializer at "${themeInitPath}"`,
        why: "Static apps rely on a same-origin theme-init.js copy for zero-FOWT strict-CSP boot",
        fix: `Copy node_modules/@apadgett/design/src/theme-init.js to ${themeInitPath} (or run bump:consumers).`,
      },
    ];
  }

  const expected = fs.readFileSync(CANONICAL_THEME_INIT_PATH, "utf8");
  const actual = fs.readFileSync(targetAbs, "utf8");
  if (actual !== expected) {
    return [
      {
        ruleId: "DESIGN-THEME-INIT-SYNC",
        file: themeInitPath,
        what: `${themeInitPath} has drifted from installed @apadgett/design/theme-init.js`,
        why: "Stale theme-init.js copies cause dark/light flash mismatches and miss upstream fixes",
        fix: `Overwrite ${themeInitPath} with node_modules/@apadgett/design/src/theme-init.js.`,
      },
    ];
  }

  return [];
}

interface PackageJsonShape {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

interface PackageLockShape {
  packages?: Record<string, { version?: string; resolved?: string }>;
}

export function checkPackageSync(rootDir: string): DesignViolation[] {
  const pkgPath = path.join(rootDir, "package.json");
  const lockPath = path.join(rootDir, "package-lock.json");
  if (!fs.existsSync(pkgPath) || !fs.existsSync(lockPath)) {
    return [];
  }

  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8")) as PackageJsonShape;
  const spec = pkg.dependencies?.["@apadgett/design"] ?? pkg.devDependencies?.["@apadgett/design"];
  if (!spec) return [];

  const tagMatch = /#v(\d+\.\d+\.\d+(?:[-.][a-zA-Z0-9.]+)?)$/.exec(spec.trim());
  const lock = JSON.parse(fs.readFileSync(lockPath, "utf8")) as PackageLockShape;
  const installed = lock.packages?.["node_modules/@apadgett/design"];

  if (!installed?.version) {
    return [
      {
        ruleId: "DESIGN-PACKAGE-SYNC",
        file: "package-lock.json",
        what: `package-lock.json is missing node_modules/@apadgett/design entry for "${spec}"`,
        why: "Out-of-sync lockfiles break reproducible installs and CI parity",
        fix: "Run `npm install` to refresh package-lock.json.",
      },
    ];
  }

  if (tagMatch && installed.version !== tagMatch[1]) {
    return [
      {
        ruleId: "DESIGN-PACKAGE-SYNC",
        file: "package-lock.json",
        what: `package.json pins @apadgett/design #v${tagMatch[1]} but package-lock.json resolves ${installed.version}`,
        why: "Version drift between package.json and package-lock.json ships stale design tokens/primitives",
        fix: "Run `npm install` to sync package-lock.json with package.json.",
      },
    ];
  }

  return [];
}
