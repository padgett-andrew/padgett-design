import fs from "node:fs";
import path from "node:path";
import type { ScannedFile } from "./types";

const SKIP_DIRS = new Set([
  "node_modules",
  "dist",
  ".git",
  ".wrangler",
  ".astro",
  "coverage",
  "__tests__",
]);

export const MARKUP_EXTS = new Set([".tsx", ".jsx", ".astro", ".html"]);
export const UI_CODE_EXTS = new Set([".ts", ".tsx", ".jsx", ".astro", ".css", ".html"]);

function toPosix(filePath: string): string {
  return filePath.split(path.sep).join("/");
}

function globToRegex(pattern: string): RegExp {
  const normalized = toPosix(pattern).replace(/^\.\//, "");
  let out = "^";
  for (let i = 0; i < normalized.length; i += 1) {
    const ch = normalized[i]!;
    if (ch === "*" && normalized[i + 1] === "*") {
      if (normalized[i + 2] === "/") {
        out += "(?:.*/)?";
        i += 2;
      } else {
        out += ".*";
        i += 1;
      }
    } else if (ch === "*") {
      out += "[^/]*";
    } else if (ch === "?") {
      out += "[^/]";
    } else if ("\\^$.|+()[]{}".includes(ch)) {
      out += `\\${ch}`;
    } else {
      out += ch;
    }
  }
  out += "$";
  return new RegExp(out);
}

export function matchesAnyPattern(relPath: string, patterns?: readonly string[]): boolean {
  if (!patterns || patterns.length === 0) return false;
  const posix = toPosix(relPath).replace(/^\.\//, "");
  for (const raw of patterns) {
    const p = toPosix(raw).replace(/^\.\//, "");
    if (!p) continue;
    if (p.includes("*") || p.includes("?")) {
      if (globToRegex(p).test(posix)) return true;
    } else if (posix === p || posix.startsWith(`${p}/`) || posix.endsWith(`/${p}`)) {
      return true;
    }
  }
  return false;
}

function isTestFile(relPath: string): boolean {
  const posix = toPosix(relPath);
  return (
    /(?:^|\/)__tests__\//.test(posix) ||
    /\.(?:test|spec)\.[cm]?[jt]sx?$/.test(posix) ||
    /(?:^|\/)tests\//.test(posix)
  );
}

function walkDirectory(
  dir: string,
  rootDir: string,
  exts: ReadonlySet<string>,
  ignorePaths: readonly string[] | undefined,
  seen: Map<string, ScannedFile>
): void {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walkDirectory(path.join(dir, entry.name), rootDir, exts, ignorePaths, seen);
      continue;
    }
    if (!entry.isFile() || !exts.has(path.extname(entry.name))) continue;
    const abs = path.join(dir, entry.name);
    const rel = toPosix(path.relative(rootDir, abs));
    if (seen.has(rel) || isTestFile(rel) || matchesAnyPattern(rel, ignorePaths)) continue;
    seen.set(rel, { abs, rel, content: fs.readFileSync(abs, "utf8") });
  }
}

export function collectUiFiles(
  rootDir: string,
  sourceDirs: readonly string[] = ["src"],
  exts: ReadonlySet<string> = UI_CODE_EXTS,
  ignorePaths?: readonly string[]
): ScannedFile[] {
  const seen = new Map<string, ScannedFile>();
  for (const relDir of sourceDirs) {
    walkDirectory(path.resolve(rootDir, relDir), rootDir, exts, ignorePaths, seen);
  }
  return [...seen.values()].sort((a, b) => a.rel.localeCompare(b.rel));
}

export function lineNumberAt(source: string, index: number): number {
  let line = 1;
  const end = Math.min(index, source.length);
  for (let i = 0; i < end; i += 1) {
    if (source.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

/**
 * Strips JS/CSS/HTML comments while preserving string literals, URLs (`https://`),
 * and exact newline positions for accurate line-number reporting.
 */
export function stripCommentsPreserveLines(source: string): string {
  return source.replace(
    /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|(?<!:)\/\/[^\r\n]*/g,
    (match) => {
      if (match.startsWith('"') || match.startsWith("'") || match.startsWith("`")) {
        return match;
      }
      return match.replace(/[^\n]/g, " ");
    }
  );
}
