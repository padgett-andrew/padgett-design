#!/usr/bin/env node
/**
 * Single-source token generator for `@apadgett/design`.
 *
 * Reads canonical tokens from `src/tokens.source.ts` and `package.json`, then
 * deterministically regenerates all 9 outputs:
 *   - src/css/tokens.css
 *   - src/css/accents.css
 *   - src/css/tailwind.css
 *   - src/css/motion-print.css
 *   - src/tokens.js
 *   - src/tokens.d.ts
 *   - src/theme-init.js
 *   - tokens.json
 *   - design-manifest.json
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TOKEN_SOURCE } from "../src/tokens.source.ts";
import { emitAccentsCss, emitTailwindCss, emitTokensCss } from "./token-gen/emit-css.mjs";
import { emitTokensDts } from "./token-gen/emit-dts.mjs";
import { emitThemeInitJs, emitTokensJs } from "./token-gen/emit-js.mjs";
import { emitManifestJson, emitTokensJson } from "./token-gen/emit-json.mjs";
import { emitMotionPrintCss } from "./token-gen/emit-motion-print.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

function writeOutput(relPath, content) {
  fs.writeFileSync(path.join(rootDir, relPath), content, "utf8");
}

function main() {
  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, "package.json"), "utf8"));

  const outputs = [
    ["src/css/tokens.css", emitTokensCss(TOKEN_SOURCE)],
    ["src/css/accents.css", emitAccentsCss(TOKEN_SOURCE)],
    ["src/css/tailwind.css", emitTailwindCss(TOKEN_SOURCE)],
    ["src/css/motion-print.css", emitMotionPrintCss(TOKEN_SOURCE)],
    ["src/tokens.js", emitTokensJs(TOKEN_SOURCE)],
    ["src/tokens.d.ts", emitTokensDts(TOKEN_SOURCE)],
    ["src/theme-init.js", emitThemeInitJs(TOKEN_SOURCE)],
    ["tokens.json", emitTokensJson(TOKEN_SOURCE, pkg.version)],
    ["design-manifest.json", emitManifestJson(TOKEN_SOURCE, pkg.version)],
  ];

  for (const [relPath, content] of outputs) {
    writeOutput(relPath, content);
  }

  console.log(
    `Generated ${outputs.length} deterministic token artifacts for v${pkg.version} from src/tokens.source.ts`
  );
}

main();
