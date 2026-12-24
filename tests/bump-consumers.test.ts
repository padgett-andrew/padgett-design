import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const REPO_ROOT = path.resolve(import.meta.dirname, "..");
const SCRIPT_PATH = path.join(REPO_ROOT, "scripts", "bump-consumers.mjs");

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "padgett-design-bump-"));
  tempDirs.push(dir);
  return dir;
}

function writeJson(filePath: string, value: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function runBump(args: string[], extraEnv: Record<string, string | undefined> = {}) {
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env.PADGETT_CONSUMERS_MANIFEST;
  for (const [key, value] of Object.entries(extraEnv)) {
    if (value === undefined) {
      delete env[key];
    } else {
      env[key] = value;
    }
  }
  return spawnSync(process.execPath, [SCRIPT_PATH, ...args], {
    cwd: REPO_ROOT,
    env,
    encoding: "utf8",
  });
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("scripts/bump-consumers.mjs", () => {
  it("prints CLI usage referencing --manifest and PADGETT_CONSUMERS_MANIFEST on --help", () => {
    const res = runBump(["--help"]);
    expect(res.status).toBe(0);
    expect(res.stdout).toContain("--manifest <path>");
    expect(res.stdout).toContain("PADGETT_CONSUMERS_MANIFEST");
  });

  it("fails cleanly when neither --manifest nor PADGETT_CONSUMERS_MANIFEST is provided", () => {
    const res = runBump(["v1.8.0", "--dry-run"]);
    expect(res.status).toBe(1);
    expect(res.stderr).toContain("Missing consumer manifest");
    expect(res.stderr).toContain("--manifest <path>");
    expect(res.stderr).toContain("PADGETT_CONSUMERS_MANIFEST");
  });

  it("fails cleanly when --manifest points to a nonexistent file", () => {
    const tmp = makeTempDir();
    const missingPath = path.join(tmp, "missing-consumers.json");
    const res = runBump(["v1.8.0", "--manifest", missingPath, "--dry-run"]);
    expect(res.status).toBe(1);
    expect(res.stderr).toContain("Consumer manifest not found:");
    expect(res.stderr).toContain(missingPath);
  });

  it("fails cleanly on malformed JSON or invalid consumer schema", () => {
    const tmp = makeTempDir();
    const badJsonPath = path.join(tmp, "bad.json");
    fs.writeFileSync(badJsonPath, "{not-json", "utf8");
    const badJsonRes = runBump(["v1.8.0", "--manifest", badJsonPath, "--dry-run"]);
    expect(badJsonRes.status).toBe(1);
    expect(badJsonRes.stderr).toContain("Failed to parse consumer manifest");

    const emptyPath = path.join(tmp, "empty.json");
    writeJson(emptyPath, { consumers: [] });
    const emptyRes = runBump(["v1.8.0", "--manifest", emptyPath, "--dry-run"]);
    expect(emptyRes.status).toBe(1);
    expect(emptyRes.stderr).toContain('expected a non-empty "consumers" array');

    const badDepPath = path.join(tmp, "bad-dep.json");
    writeJson(badDepPath, {
      consumers: [{ name: "alpha-web", relDir: "alpha-web", depField: "peerDependencies" }],
    });
    const badDepRes = runBump(["v1.8.0", "--manifest", badDepPath, "--dry-run"]);
    expect(badDepRes.status).toBe(1);
    expect(badDepRes.stderr).toContain('depField must be "dependencies" or "devDependencies"');

    const dupNamePath = path.join(tmp, "dup.json");
    writeJson(dupNamePath, {
      consumers: [
        { name: "alpha-web", relDir: "alpha-a" },
        { name: "alpha-web", relDir: "alpha-b" },
      ],
    });
    const dupRes = runBump(["v1.8.0", "--manifest", dupNamePath, "--dry-run"]);
    expect(dupRes.status).toBe(1);
    expect(dupRes.stderr).toContain('duplicate consumer name "alpha-web"');
  });

  it("loads consumers from --manifest in --dry-run mode without mutating fixture files", () => {
    const tmp = makeTempDir();
    const workspaceRoot = path.join(tmp, "workspace");
    const alphaPkgPath = path.join(workspaceRoot, "alpha-web", "package.json");
    const betaPkgPath = path.join(workspaceRoot, "nested", "beta-site", "package.json");

    writeJson(alphaPkgPath, {
      name: "alpha-web",
      dependencies: {
        "@apadgett/design": "github:padgett-andrew/padgett-design#v1.7.0",
      },
      scripts: { verify: "echo ok" },
    });
    writeJson(betaPkgPath, {
      name: "beta-site",
      devDependencies: {
        "@apadgett/design": "github:padgett-andrew/padgett-design#v1.6.0",
      },
    });
    const alphaBefore = fs.readFileSync(alphaPkgPath, "utf8");
    const betaBefore = fs.readFileSync(betaPkgPath, "utf8");

    const manifestPath = path.join(tmp, "consumers.json");
    writeJson(manifestPath, {
      consumers: [
        {
          name: "alpha-web",
          relDir: "alpha-web",
          depField: "dependencies",
          syncThemeInit: "public/theme-init.js",
          checkCmd: "npm test",
        },
        {
          name: "beta-site",
          relDir: "nested/beta-site",
          depField: "devDependencies",
          postInstallCmd: "npm run build:assets",
          checkCmd: "npm run test:unit",
        },
        {
          name: "missing-app",
          relDir: "does-not-exist",
          depField: "dependencies",
        },
      ],
    });

    const res = runBump([
      "v1.8.0",
      "--manifest",
      manifestPath,
      "--workspace-root",
      workspaceRoot,
      "--dry-run",
    ]);

    expect(res.status).toBe(0);
    expect(res.stdout).toContain(
      "[DRY RUN] Bumping @apadgett/design -> github:padgett-andrew/padgett-design#v1.8.0"
    );
    expect(res.stdout).toContain("=== alpha-web (alpha-web) ===");
    expect(res.stdout).toContain("sync public/theme-init.js <- @apadgett/design/src/theme-init.js");
    expect(res.stdout).toContain("$ npm run verify");
    expect(res.stdout).toContain("=== beta-site (nested/beta-site) ===");
    expect(res.stdout).toContain("$ npm run build:assets");
    expect(res.stdout).toContain("$ npm run test:unit");
    expect(res.stderr).toContain("! Skipping missing-app:");
    expect(fs.readFileSync(alphaPkgPath, "utf8")).toBe(alphaBefore);
    expect(fs.readFileSync(betaPkgPath, "utf8")).toBe(betaBefore);
  });

  it("supports PADGETT_CONSUMERS_MANIFEST and lets --manifest override it", () => {
    const tmp = makeTempDir();
    const workspaceRoot = path.join(tmp, "workspace");
    writeJson(path.join(workspaceRoot, "env-app", "package.json"), {
      name: "env-app",
      dependencies: { "@apadgett/design": "github:padgett-andrew/padgett-design#v1.7.0" },
    });
    writeJson(path.join(workspaceRoot, "cli-app", "package.json"), {
      name: "cli-app",
      dependencies: { "@apadgett/design": "github:padgett-andrew/padgett-design#v1.7.0" },
    });

    const envManifest = path.join(tmp, "env-consumers.json");
    writeJson(envManifest, {
      consumers: [{ name: "env-app", relDir: "env-app", depField: "dependencies" }],
    });

    const cliManifest = path.join(tmp, "cli-consumers.json");
    writeJson(cliManifest, {
      consumers: [{ name: "cli-app", relDir: "cli-app", depField: "dependencies" }],
    });

    const envRes = runBump(["v1.8.0", `--workspace-root=${workspaceRoot}`, "--dry-run"], {
      PADGETT_CONSUMERS_MANIFEST: envManifest,
    });
    expect(envRes.status).toBe(0);
    expect(envRes.stdout).toContain("=== env-app (env-app) ===");
    expect(envRes.stdout).not.toContain("=== cli-app");

    const overrideRes = runBump(
      ["v1.8.0", `--manifest=${cliManifest}`, `--workspace-root=${workspaceRoot}`, "--dry-run"],
      { PADGETT_CONSUMERS_MANIFEST: envManifest }
    );
    expect(overrideRes.status).toBe(0);
    expect(overrideRes.stdout).toContain("=== cli-app (cli-app) ===");
    expect(overrideRes.stdout).not.toContain("=== env-app");
  });

  it("filters consumers with --only and rejects unknown consumer names", () => {
    const tmp = makeTempDir();
    const workspaceRoot = path.join(tmp, "workspace");
    writeJson(path.join(workspaceRoot, "alpha-web", "package.json"), {
      name: "alpha-web",
      dependencies: {},
    });
    writeJson(path.join(workspaceRoot, "beta-site", "package.json"), {
      name: "beta-site",
      dependencies: {},
    });

    const manifestPath = path.join(tmp, "consumers.json");
    writeJson(manifestPath, {
      consumers: [
        { name: "alpha-web", relDir: "alpha-web", depField: "dependencies" },
        { name: "beta-site", relDir: "beta-site", depField: "dependencies" },
      ],
    });

    const filteredRes = runBump([
      "v1.8.0",
      "--manifest",
      manifestPath,
      `--workspace-root=${workspaceRoot}`,
      "--only=alpha-web",
      "--dry-run",
    ]);
    expect(filteredRes.status).toBe(0);
    expect(filteredRes.stdout).toContain("=== alpha-web (alpha-web) ===");
    expect(filteredRes.stdout).not.toContain("=== beta-site");

    const unknownRes = runBump([
      "v1.8.0",
      "--manifest",
      manifestPath,
      "--only=gamma-app",
      "--dry-run",
    ]);
    expect(unknownRes.status).toBe(1);
    expect(unknownRes.stderr).toContain("Unknown consumer(s) in --only: gamma-app");
    expect(unknownRes.stderr).toContain("Valid consumers: alpha-web, beta-site.");
  });

  it("applies package.json updates and syncs theme-init.js offline against a fixture workspace", () => {
    const tmp = makeTempDir();
    const workspaceRoot = path.join(tmp, "workspace");
    const appDir = path.join(workspaceRoot, "alpha-web");
    const pkgPath = path.join(appDir, "package.json");
    const srcThemeInit = path.join(
      appDir,
      "node_modules",
      "@apadgett",
      "design",
      "src",
      "theme-init.js"
    );
    const destThemeInit = path.join(appDir, "public", "theme-init.js");
    const logPath = path.join(tmp, "npm-invocations.log");

    writeJson(pkgPath, {
      name: "alpha-web",
      dependencies: {
        "@apadgett/design": "github:padgett-andrew/padgett-design#v1.7.0",
      },
      scripts: { verify: "echo verified" },
    });
    fs.mkdirSync(path.dirname(srcThemeInit), { recursive: true });
    fs.writeFileSync(srcThemeInit, "/* fixture theme-init v1.8.0 */\n", "utf8");

    const fakeBinDir = path.join(tmp, "bin");
    fs.mkdirSync(fakeBinDir, { recursive: true });
    const fakeNpmPath = path.join(fakeBinDir, "npm");
    fs.writeFileSync(
      fakeNpmPath,
      `#!/bin/sh
if [ "$1" = "--version" ]; then
  echo "12.0.0"
  exit 0
fi
printf '%s\\n' "$*" >> "${logPath}"
exit 0
`,
      { mode: 0o755 }
    );

    const manifestPath = path.join(tmp, "consumers.json");
    writeJson(manifestPath, {
      consumers: [
        {
          name: "alpha-web",
          relDir: "alpha-web",
          depField: "dependencies",
          syncThemeInit: "public/theme-init.js",
          postInstallCmd: "npm run build:assets",
        },
      ],
    });

    const res = runBump(
      ["v1.8.0", "--manifest", manifestPath, `--workspace-root=${workspaceRoot}`],
      { PATH: `${fakeBinDir}:${process.env.PATH ?? ""}` }
    );

    expect(res.status).toBe(0);
    const updatedPkg = JSON.parse(fs.readFileSync(pkgPath, "utf8")) as {
      dependencies: Record<string, string>;
    };
    expect(updatedPkg.dependencies["@apadgett/design"]).toBe(
      "github:padgett-andrew/padgett-design#v1.8.0"
    );
    expect(fs.readFileSync(destThemeInit, "utf8")).toBe("/* fixture theme-init v1.8.0 */\n");

    const logged = fs.readFileSync(logPath, "utf8").trim().split("\n");
    expect(logged).toEqual(["install --allow-git=all", "run build:assets", "run verify"]);
  });
});
