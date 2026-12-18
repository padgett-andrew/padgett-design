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

export function stripCommentsPreserveLines(source: string): string {
  return source.replace(
    /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|\/\/[^\r\n]*/g,
    (match) => {
      if (match.startsWith('"') || match.startsWith("'") || match.startsWith("`")) {
        return match;
      }
      return match.replace(/[^\n]/g, " ");
    }
  );
}

export interface ParsedTag {
  readonly kind: "open" | "close";
  readonly tagName: string;
  readonly selfClosing: boolean;
  readonly attrs: string;
  readonly index: number;
  readonly endIndex: number;
  readonly line: number;
}

function advanceQuoted(src: string, start: number, quote: string): number {
  let i = start + 1;
  while (i < src.length) {
    const ch = src[i]!;
    if (ch === "\\") {
      i += 2;
      continue;
    }
    if (quote === "`" && ch === "$" && src[i + 1] === "{") {
      i = advanceBraced(src, i + 1);
      continue;
    }
    if (ch === quote) return i + 1;
    i += 1;
  }
  return i;
}

function advanceBraced(src: string, start: number): number {
  let i = start + 1;
  let depth = 1;
  while (i < src.length && depth > 0) {
    const ch = src[i]!;
    if (ch === '"' || ch === "'" || ch === "`") {
      i = advanceQuoted(src, i, ch);
      continue;
    }
    if (ch === "{") depth += 1;
    else if (ch === "}") depth -= 1;
    i += 1;
  }
  return i;
}

function scanTagEnd(src: string, start: number): number {
  let i = start;
  while (i < src.length) {
    const ch = src[i]!;
    if (ch === '"' || ch === "'" || ch === "`") {
      i = advanceQuoted(src, i, ch);
      continue;
    }
    if (ch === "{") {
      i = advanceBraced(src, i);
      continue;
    }
    if (ch === ">") return i;
    i += 1;
  }
  return -1;
}

/**
 * Brace- and quote-aware scanner for HTML/JSX/Astro opening and closing tags.
 * Safely skips `=>` and comparison operators inside `{...}` attribute expressions.
 */
export function scanTags(source: string): ParsedTag[] {
  const clean = stripCommentsPreserveLines(source);
  const tags: ParsedTag[] = [];
  let i = 0;

  while (i < clean.length) {
    if (clean[i] !== "<") {
      i += 1;
      continue;
    }
    const next = clean[i + 1];
    if (!next) break;

    if (next === "/") {
      const closeMatch = /^<\/([A-Za-z][A-Za-z0-9._-]*)\s*>/.exec(clean.slice(i));
      if (closeMatch) {
        tags.push({
          kind: "close",
          tagName: closeMatch[1]!,
          selfClosing: false,
          attrs: "",
          index: i,
          endIndex: i + closeMatch[0].length,
          line: lineNumberAt(clean, i),
        });
        i += closeMatch[0].length;
        continue;
      }
      i += 1;
      continue;
    }

    const prevChar = i > 0 ? clean[i - 1]! : "";
    if (/[A-Za-z0-9_$]/.test(prevChar)) {
      i += 1;
      continue;
    }

    const openMatch = /^<([A-Za-z][A-Za-z0-9._-]*)(?=[\s/>])/.exec(clean.slice(i));
    if (!openMatch) {
      i += 1;
      continue;
    }

    const attrStart = i + openMatch[0].length;
    const tagEnd = scanTagEnd(clean, attrStart);
    if (tagEnd === -1) break;

    const rawAttrs = clean.slice(attrStart, tagEnd);
    const trimmed = rawAttrs.trimEnd();
    const selfClosing = trimmed.endsWith("/");
    const attrs = selfClosing ? trimmed.slice(0, -1) : rawAttrs;

    tags.push({
      kind: "open",
      tagName: openMatch[1]!,
      selfClosing,
      attrs,
      index: i,
      endIndex: tagEnd + 1,
      line: lineNumberAt(clean, i),
    });
    i = tagEnd + 1;
  }

  return tags;
}

/**
 * Extracts static or template-literal class expressions from a tag's attribute string.
 */
export function extractClassAttr(attrs: string): string {
  const match = /\b(?:class|className)\s*=\s*/.exec(attrs);
  if (!match) return "";
  const valStart = match.index + match[0].length;
  const first = attrs[valStart];
  if (first === '"' || first === "'") {
    const end = advanceQuoted(attrs, valStart, first);
    return attrs.slice(valStart + 1, Math.max(valStart + 1, end - 1));
  }
  if (first === "{") {
    const end = advanceBraced(attrs, valStart);
    return attrs.slice(valStart + 1, Math.max(valStart + 1, end - 1));
  }
  return "";
}
