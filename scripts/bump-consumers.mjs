#!/usr/bin/env node
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DESIGN_REPO_ROOT = path.resolve(__dirname, "..");
const DEFAULT_WORKSPACE_ROOT = path.resolve(DESIGN_REPO_ROOT, "..");
const REPO_SLUG = "padgett-andrew/padgett-design";

const CONSUMERS = [
  {
    name: "apadgett-com",
    relDir: "apadgett-com",
    depField: "dependencies",
    syncThemeInit: "public/theme-init.js",
    checkCmd: "npm run check && npm run build && npm test",
  },
  {
    name: "padgett-home",
    relDir: "padgett-server/stacks/padgett-home",
    depField: "devDependencies",
    postInstallCmd: "npm run build:assets",
    checkCmd: "npm run test:unit",
  },
  {
    name: "personal-finance",
    relDir: "personal-finance",
    depField: "dependencies",
    checkCmd: "npm run typecheck && npm run build && npm test",
  },
  {
    name: "macros",
    relDir: "macros/frontend",
    depField: "dependencies",
    syncThemeInit: "public/theme-init.js",
    checkCmd: "npm run typecheck && npm run build && npm test",
  },
  {
    name: "weather",
    relDir: "weather",
    depField: "dependencies",
    syncThemeInit: "public/theme-init.js",
    checkCmd: "npm run typecheck && npm run build && npm test",
  },
  {
    name: "kantorei",
    relDir: "kantorei",
    depField: "devDependencies",
    checkCmd: "npm run verify",
  },
];

function usage() {
  console.log(`Usage: npm run bump:consumers -- <tag> [options]

Examples:
  npm run bump:consumers -- v1.7.0 --dry-run
  npm run bump:consumers -- v1.7.0
  npm run bump:consumers -- v1.7.0 --only=apadgett-com,weather --skip-checks

Options:
  --dry-run                Print planned changes without modifying files or running commands
  --skip-checks            Skip running build/test verification in each consumer repo
  --only=a,b               Only update a comma-separated subset of consumers
  --workspace-root=<dir>   Parent directory containing consumer repos (default: ${DEFAULT_WORKSPACE_ROOT})
`);
}

function validateOnlyConsumers(only) {
  if (!only) return;
  const known = new Set(CONSUMERS.map((c) => c.name));
  const unknown = [...only].filter((name) => !known.has(name));
  if (unknown.length > 0) {
    throw new Error(
      `Unknown consumer(s) in --only: ${unknown.join(", ")}. Valid consumers: ${[...known].join(", ")}.`
    );
  }
}

function parseArgs(argv) {
  let tag = null;
  let dryRun = false;
  let skipChecks = false;
  let only = null;
  let workspaceRoot = DEFAULT_WORKSPACE_ROOT;

  for (const arg of argv) {
    if (arg === "-h" || arg === "--help") {
      usage();
      process.exit(0);
    } else if (arg === "--dry-run") {
      dryRun = true;
    } else if (arg === "--skip-checks") {
      skipChecks = true;
    } else if (arg.startsWith("--only=")) {
      only = new Set(
        arg
          .slice("--only=".length)
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      );
    } else if (arg.startsWith("--workspace-root=")) {
      workspaceRoot = path.resolve(arg.slice("--workspace-root=".length));
    } else if (!arg.startsWith("-") && !tag) {
      tag = arg;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (!tag) {
    usage();
    throw new Error("Missing required release tag (e.g. v1.7.0)");
  }
  if (!/^v\d+\.\d+\.\d+([-.][a-zA-Z0-9.]+)?$/.test(tag)) {
    throw new Error(`Invalid tag "${tag}". Expected semver tag like v1.7.0.`);
  }
  validateOnlyConsumers(only);

  return { tag, dryRun, skipChecks, only, workspaceRoot };
}

function npmInstallCmd() {
  try {
    const version = execSync("npm --version", { encoding: "utf8" }).trim();
    const major = Number.parseInt(version.split(".")[0] ?? "0", 10);
    if (Number.isFinite(major) && major >= 12) {
      return "npm install --allow-git=all";
    }
  } catch {
    // Fall back to standard npm install if version probe fails
  }
  return "npm install";
}

function run(cmd, cwd, dryRun) {
  console.log(`  $ ${cmd}`);
  if (dryRun) return;
  execSync(cmd, { cwd, stdio: "inherit" });
}

function bumpConsumer(consumer, { workspaceRoot, targetSpec, installCmd, dryRun, skipChecks }) {
  const dir = path.join(workspaceRoot, consumer.relDir);
  const pkgPath = path.join(dir, "package.json");
  if (!fs.existsSync(pkgPath)) {
    console.warn(`! Skipping ${consumer.name}: ${pkgPath} not found`);
    return;
  }

  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
  const currentSpec = pkg[consumer.depField]?.["@apadgett/design"];

  console.log(`=== ${consumer.name} (${consumer.relDir}) ===`);
  console.log(
    `  ${consumer.depField}["@apadgett/design"]: ${currentSpec ?? "(missing)"} -> ${targetSpec}`
  );

  if (!dryRun) {
    pkg[consumer.depField] = pkg[consumer.depField] ?? {};
    pkg[consumer.depField]["@apadgett/design"] = targetSpec;
    fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, "utf8");
  }

  run(installCmd, dir, dryRun);

  if (consumer.syncThemeInit) {
    const srcThemeInit = path.join(
      dir,
      "node_modules",
      "@apadgett",
      "design",
      "src",
      "theme-init.js"
    );
    const destThemeInit = path.join(dir, consumer.syncThemeInit);
    console.log(`  sync ${consumer.syncThemeInit} <- @apadgett/design/src/theme-init.js`);
    if (!dryRun) {
      fs.copyFileSync(srcThemeInit, destThemeInit);
    }
  }

  if (consumer.postInstallCmd) {
    run(consumer.postInstallCmd, dir, dryRun);
  }

  if (!skipChecks) {
    const verifyCmd = pkg.scripts?.verify ? "npm run verify" : consumer.checkCmd;
    if (verifyCmd) {
      run(verifyCmd, dir, dryRun);
    }
  }

  console.log("");
}

function main() {
  const { tag, dryRun, skipChecks, only, workspaceRoot } = parseArgs(process.argv.slice(2));
  const targetSpec = `github:${REPO_SLUG}#${tag}`;
  const installCmd = npmInstallCmd();

  const selected = CONSUMERS.filter((c) => !only || only.has(c.name));
  if (selected.length === 0) {
    throw new Error("No matching consumers selected.");
  }

  console.log(`${dryRun ? "[DRY RUN] " : ""}Bumping @apadgett/design -> ${targetSpec}`);
  console.log(`Workspace root: ${workspaceRoot}\n`);

  for (const consumer of selected) {
    bumpConsumer(consumer, { workspaceRoot, targetSpec, installCmd, dryRun, skipChecks });
  }

  console.log(
    dryRun
      ? "Dry run complete. Re-run without --dry-run to apply changes."
      : "Done! Review `git diff` in each repo, then commit and push."
  );
}

main();
