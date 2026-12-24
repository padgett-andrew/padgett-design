#!/usr/bin/env node
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DESIGN_REPO_ROOT = path.resolve(__dirname, "..");
const DEFAULT_WORKSPACE_ROOT = path.resolve(DESIGN_REPO_ROOT, "..");
const REPO_SLUG = "padgett-andrew/padgett-design";
const MANIFEST_ENV_VAR = "PADGETT_CONSUMERS_MANIFEST";
const VALID_DEP_FIELDS = new Set(["dependencies", "devDependencies"]);

function usage() {
  console.log(`Usage: npm run bump:consumers -- <tag> --manifest <path> [options]

Examples:
  npm run bump:consumers -- v1.7.0 --manifest /path/to/consumers.json --dry-run
  ${MANIFEST_ENV_VAR}=/path/to/consumers.json npm run bump:consumers -- v1.7.0
  npm run bump:consumers -- v1.7.0 --manifest /path/to/consumers.json --only=app-a,app-b --skip-checks

Options:
  --manifest <path>        Path to JSON consumer manifest (or set ${MANIFEST_ENV_VAR})
  --dry-run                Print planned changes without modifying files or running commands
  --skip-checks            Skip running build/test verification in each consumer repo
  --only=a,b               Only update a comma-separated subset of consumers
  --workspace-root=<dir>   Parent directory containing consumer repos (default: ${DEFAULT_WORKSPACE_ROOT})
`);
}

function readNextArgValue(argv, index, flagName) {
  const value = argv[index + 1];
  if (!value || value.startsWith("-")) {
    throw new Error(`Missing value for ${flagName}.`);
  }
  return value;
}

function parseOnlyList(rawValue) {
  const items = rawValue
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (items.length === 0) {
    throw new Error("--only requires at least one consumer name.");
  }
  return new Set(items);
}

function parseOptionArg(argv, index, state) {
  const arg = argv[index];
  if (arg === "--dry-run") {
    state.dryRun = true;
    return 0;
  }
  if (arg === "--skip-checks") {
    state.skipChecks = true;
    return 0;
  }

  const valueFlags = [
    [
      "--manifest",
      (val) => {
        state.manifestArg = val;
      },
    ],
    [
      "--only",
      (val) => {
        state.only = parseOnlyList(val);
      },
    ],
    [
      "--workspace-root",
      (val) => {
        state.workspaceRoot = path.resolve(val);
      },
    ],
  ];

  for (const [flag, apply] of valueFlags) {
    if (arg === flag) {
      apply(readNextArgValue(argv, index, flag));
      return 1;
    }
    if (arg.startsWith(`${flag}=`)) {
      const value = arg.slice(flag.length + 1).trim();
      if (!value) {
        throw new Error(`Missing value for ${flag}.`);
      }
      apply(value);
      return 0;
    }
  }

  return -1;
}

function parseArgs(argv) {
  const state = {
    tag: null,
    manifestArg: null,
    dryRun: false,
    skipChecks: false,
    only: null,
    workspaceRoot: DEFAULT_WORKSPACE_ROOT,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      usage();
      process.exit(0);
    }
    const consumed = parseOptionArg(argv, i, state);
    if (consumed >= 0) {
      i += consumed;
    } else if (!arg.startsWith("-") && !state.tag) {
      state.tag = arg;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (!state.tag) {
    usage();
    throw new Error("Missing required release tag (e.g. v1.7.0).");
  }
  if (!/^v\d+\.\d+\.\d+([-.][a-zA-Z0-9.]+)?$/.test(state.tag)) {
    throw new Error(`Invalid tag "${state.tag}". Expected semver tag like v1.7.0.`);
  }

  return state;
}

function resolveManifestPath(manifestArg, env = process.env) {
  const rawPath = manifestArg?.trim() || env[MANIFEST_ENV_VAR]?.trim() || "";
  if (!rawPath) {
    throw new Error(
      `Missing consumer manifest. Pass --manifest <path> or set ${MANIFEST_ENV_VAR}.`
    );
  }
  return path.resolve(rawPath);
}

function readOptionalString(entry, field, label) {
  const value = entry[field];
  if (value === undefined) return undefined;
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`Invalid consumer manifest: ${label}.${field} must be a non-empty string.`);
  }
  return value.trim();
}

function validateConsumerEntry(entry, index, seenNames) {
  const label = `consumers[${index}]`;
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
    throw new Error(`Invalid consumer manifest: ${label} must be an object.`);
  }

  const name = typeof entry.name === "string" ? entry.name.trim() : "";
  if (!name) {
    throw new Error(`Invalid consumer manifest: ${label}.name must be a non-empty string.`);
  }
  if (seenNames.has(name)) {
    throw new Error(`Invalid consumer manifest: duplicate consumer name "${name}".`);
  }
  seenNames.add(name);

  const relDir = typeof entry.relDir === "string" ? entry.relDir.trim() : "";
  if (!relDir) {
    throw new Error(`Invalid consumer manifest: ${label}.relDir must be a non-empty string.`);
  }

  const depField = entry.depField === undefined ? "dependencies" : entry.depField;
  if (typeof depField !== "string" || !VALID_DEP_FIELDS.has(depField)) {
    throw new Error(
      `Invalid consumer manifest: ${label}.depField must be "dependencies" or "devDependencies".`
    );
  }

  return {
    name,
    relDir,
    depField,
    syncThemeInit: readOptionalString(entry, "syncThemeInit", label),
    postInstallCmd: readOptionalString(entry, "postInstallCmd", label),
    checkCmd: readOptionalString(entry, "checkCmd", label),
  };
}

function loadConsumersManifest(manifestPath) {
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Consumer manifest not found: ${manifestPath}`);
  }

  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to parse consumer manifest (${manifestPath}): ${detail}`);
  }

  const rawList = Array.isArray(parsed) ? parsed : parsed?.consumers;
  if (!Array.isArray(rawList) || rawList.length === 0) {
    throw new Error(
      `Invalid consumer manifest (${manifestPath}): expected a non-empty "consumers" array.`
    );
  }

  const seenNames = new Set();
  return rawList.map((entry, index) => validateConsumerEntry(entry, index, seenNames));
}

function validateOnlyConsumers(only, consumers) {
  if (!only) return;
  const known = new Set(consumers.map((c) => c.name));
  const unknown = [...only].filter((name) => !known.has(name));
  if (unknown.length > 0) {
    throw new Error(
      `Unknown consumer(s) in --only: ${unknown.join(", ")}. Valid consumers: ${[...known].join(", ")}.`
    );
  }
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
  const dir = path.resolve(workspaceRoot, consumer.relDir);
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
      fs.mkdirSync(path.dirname(destThemeInit), { recursive: true });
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
  const { tag, manifestArg, dryRun, skipChecks, only, workspaceRoot } = parseArgs(
    process.argv.slice(2)
  );
  const manifestPath = resolveManifestPath(manifestArg);
  const consumers = loadConsumersManifest(manifestPath);
  validateOnlyConsumers(only, consumers);

  const targetSpec = `github:${REPO_SLUG}#${tag}`;
  const installCmd = npmInstallCmd();

  const selected = consumers.filter((c) => !only || only.has(c.name));
  if (selected.length === 0) {
    throw new Error("No matching consumers selected.");
  }

  console.log(`${dryRun ? "[DRY RUN] " : ""}Bumping @apadgett/design -> ${targetSpec}`);
  console.log(`Manifest: ${manifestPath}`);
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

try {
  main();
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`Error: ${message}`);
  process.exit(1);
}
