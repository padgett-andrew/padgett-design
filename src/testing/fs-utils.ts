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

const REGEX_PRECEDING_KEYWORDS = new Set([
  "return",
  "case",
  "throw",
  "in",
  "of",
  "typeof",
  "void",
  "delete",
  "new",
  "yield",
  "await",
  "else",
  "do",
]);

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

function blankNonNewlines(slice: string): string {
  return slice.replace(/[^\n]/g, " ");
}

function canStartRegexLiteral(source: string, slashIdx: number): boolean {
  let j = slashIdx - 1;
  while (j >= 0 && /[ \t\r]/.test(source[j]!)) j -= 1;
  if (j < 0) return true;
  const prev = source[j]!;
  if (prev === "<") return false;
  if ("(,=[!&|?:;{}\n".includes(prev)) return true;
  if (/[A-Za-z0-9_$]/.test(prev)) {
    let start = j;
    while (start > 0 && /[A-Za-z0-9_$]/.test(source[start - 1]!)) start -= 1;
    return REGEX_PRECEDING_KEYWORDS.has(source.slice(start, j + 1));
  }
  return false;
}

function scanRegexEnd(source: string, start: number): number {
  let i = start + 1;
  let inClass = false;
  while (i < source.length) {
    const ch = source[i]!;
    if (ch === "\n" || ch === "\r") return -1;
    if (ch === "\\") {
      i += 2;
      continue;
    }
    if (ch === "[") {
      inClass = true;
    } else if (ch === "]" && inClass) {
      inClass = false;
    } else if (ch === "/" && !inClass) {
      let end = i + 1;
      while (end < source.length && /[a-z]/i.test(source[end]!)) end += 1;
      return end;
    }
    i += 1;
  }
  return -1;
}

function scanSingleLineQuotedEnd(source: string, start: number, quote: string): number {
  // Single quotes attached to a preceding identifier/word char (e.g. "Don't", "users'")
  // are prose apostrophes in JSX/HTML text rather than JS string delimiters.
  if (quote === "'" && start > 0 && /[A-Za-z0-9_]/.test(source[start - 1]!)) {
    return -1;
  }
  let i = start + 1;
  while (i < source.length) {
    const ch = source[i]!;
    if (ch === "\\") {
      i += 2;
      continue;
    }
    if (ch === "\n" || ch === "\r") return -1;
    if (ch === quote) return i + 1;
    i += 1;
  }
  return -1;
}

function scanTemplateExprEnd(source: string, start: number): number {
  let i = start;
  let depth = 1;
  while (i < source.length && depth > 0) {
    const ch = source[i]!;
    if (ch === '"' || ch === "'") {
      const end = scanSingleLineQuotedEnd(source, i, ch);
      i = end > 0 ? end : i + 1;
      continue;
    }
    if (ch === "`") {
      i = scanTemplateEnd(source, i);
      continue;
    }
    if (ch === "{") depth += 1;
    else if (ch === "}") depth -= 1;
    i += 1;
  }
  return i;
}

function scanTemplateEnd(source: string, start: number): number {
  let i = start + 1;
  while (i < source.length) {
    const ch = source[i]!;
    if (ch === "\\") {
      i += 2;
      continue;
    }
    if (ch === "$" && source[i + 1] === "{") {
      i = scanTemplateExprEnd(source, i + 2);
      continue;
    }
    if (ch === "`") return i + 1;
    i += 1;
  }
  return source.length;
}

function tryConsumeComment(source: string, i: number): { text: string; next: number } | null {
  const ch = source[i]!;
  const next = source[i + 1];
  if (ch === "/" && next === "*") {
    const end = source.indexOf("*/", i + 2);
    const stop = end === -1 ? source.length : end + 2;
    return { text: blankNonNewlines(source.slice(i, stop)), next: stop };
  }
  if (ch === "/" && next === "/" && (i === 0 || source[i - 1] !== ":")) {
    let end = i + 2;
    while (end < source.length && source[end] !== "\n" && source[end] !== "\r") end += 1;
    return { text: blankNonNewlines(source.slice(i, end)), next: end };
  }
  if (ch === "<" && source.startsWith("<!--", i)) {
    const end = source.indexOf("-->", i + 4);
    const stop = end === -1 ? source.length : end + 3;
    return { text: blankNonNewlines(source.slice(i, stop)), next: stop };
  }
  return null;
}

function tryConsumeLiteral(source: string, i: number): { text: string; next: number } | null {
  const ch = source[i]!;
  if (ch === '"' || ch === "'") {
    const end = scanSingleLineQuotedEnd(source, i, ch);
    return end > 0 ? { text: source.slice(i, end), next: end } : null;
  }
  if (ch === "`") {
    const end = scanTemplateEnd(source, i);
    return { text: source.slice(i, end), next: end };
  }
  const next = source[i + 1];
  if (ch === "/" && next !== "/" && next !== "*" && canStartRegexLiteral(source, i)) {
    const end = scanRegexEnd(source, i);
    return end > 0 ? { text: source.slice(i, end), next: end } : null;
  }
  return null;
}

/**
 * Strips JS/CSS/HTML comments while preserving string literals, regex literals,
 * JSX prose apostrophes (`Don't ... It's`), URLs (`https://`), and exact
 * newline positions for accurate line-number reporting.
 */
export function stripCommentsPreserveLines(source: string): string {
  const out: string[] = [];
  let i = 0;

  while (i < source.length) {
    const hit = tryConsumeComment(source, i) ?? tryConsumeLiteral(source, i);
    if (hit) {
      out.push(hit.text);
      i = hit.next;
      continue;
    }
    out.push(source[i]!);
    i += 1;
  }

  return out.join("");
}
