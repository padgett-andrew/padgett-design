import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outDir = path.join(rootDir, "fonts");

// Only include >8 KB subsets so Vite always emits separate /assets/*.woff2
// files instead of inlining data: URLs (preserving strict `font-src 'self'` CSP).
const FONT_ASSETS = [
  {
    pkg: "@fontsource-variable/newsreader",
    src: "files/newsreader-latin-opsz-normal.woff2",
    dest: "newsreader-latin.woff2",
  },
  {
    pkg: "@fontsource-variable/newsreader",
    src: "files/newsreader-latin-ext-opsz-normal.woff2",
    dest: "newsreader-latin-ext.woff2",
  },
  {
    pkg: "@fontsource-variable/newsreader",
    src: "files/newsreader-vietnamese-opsz-normal.woff2",
    dest: "newsreader-vietnamese.woff2",
  },
  {
    pkg: "@fontsource-variable/newsreader",
    src: "files/newsreader-latin-opsz-italic.woff2",
    dest: "newsreader-latin-italic.woff2",
  },
  {
    pkg: "@fontsource-variable/newsreader",
    src: "files/newsreader-latin-ext-opsz-italic.woff2",
    dest: "newsreader-latin-ext-italic.woff2",
  },
  {
    pkg: "@fontsource-variable/newsreader",
    src: "files/newsreader-vietnamese-opsz-italic.woff2",
    dest: "newsreader-vietnamese-italic.woff2",
  },
  {
    pkg: "@fontsource-variable/plus-jakarta-sans",
    src: "files/plus-jakarta-sans-latin-wght-normal.woff2",
    dest: "plus-jakarta-sans-latin.woff2",
  },
  {
    pkg: "@fontsource-variable/plus-jakarta-sans",
    src: "files/plus-jakarta-sans-latin-ext-wght-normal.woff2",
    dest: "plus-jakarta-sans-latin-ext.woff2",
  },
  {
    pkg: "@fontsource-variable/plus-jakarta-sans",
    src: "files/plus-jakarta-sans-vietnamese-wght-normal.woff2",
    dest: "plus-jakarta-sans-vietnamese.woff2",
  },
  {
    pkg: "@fontsource-variable/plus-jakarta-sans",
    src: "files/plus-jakarta-sans-latin-wght-italic.woff2",
    dest: "plus-jakarta-sans-latin-italic.woff2",
  },
  {
    pkg: "@fontsource-variable/plus-jakarta-sans",
    src: "files/plus-jakarta-sans-latin-ext-wght-italic.woff2",
    dest: "plus-jakarta-sans-latin-ext-italic.woff2",
  },
  {
    pkg: "@fontsource-variable/plus-jakarta-sans",
    src: "files/plus-jakarta-sans-vietnamese-wght-italic.woff2",
    dest: "plus-jakarta-sans-vietnamese-italic.woff2",
  },
];

fs.mkdirSync(outDir, { recursive: true });

const expectedFiles = new Set(FONT_ASSETS.map((asset) => asset.dest));
for (const existing of fs.readdirSync(outDir)) {
  if (existing.endsWith(".woff2") && !expectedFiles.has(existing)) {
    fs.unlinkSync(path.join(outDir, existing));
    console.log(`Removed stale ${existing}`);
  }
}

for (const asset of FONT_ASSETS) {
  const srcPath = path.join(rootDir, "node_modules", ...asset.pkg.split("/"), asset.src);
  if (!fs.existsSync(srcPath)) {
    throw new Error(`Missing font asset: ${srcPath}`);
  }
  const destPath = path.join(outDir, asset.dest);
  fs.copyFileSync(srcPath, destPath);
  const { size } = fs.statSync(destPath);
  if (size < 8192) {
    throw new Error(
      `Font subset ${asset.dest} is smaller than 8 KB (${size} B), risking data-URL inlining.`
    );
  }
  console.log(`Copied ${asset.dest} (${(size / 1024).toFixed(1)} KB)`);
}
