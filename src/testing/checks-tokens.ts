import path from "node:path";
import { lineNumberAt, matchesAnyPattern, stripCommentsPreserveLines } from "./fs-utils";
import type { DesignViolation, ScannedFile } from "./types";

const RAW_TAILWIND_PALETTE_RE =
  /(?:^|[\s"'`:/!])(?:[a-z0-9-]+:)*(?:bg|text|border|ring|fill|stroke|from|via|to|divide|outline|decoration|placeholder|caret|accent|shadow)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|100|200|300|400|500|600|700|800|900|950)(?:\/(?:\d+|\[[^\]]+\]))?(?=$|[\s"'`},;)])/g;

const RAW_HEX_RE =
  /(?<![a-zA-Z0-9_&(#])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![0-9a-zA-Z_-])/g;

const RAW_COLOR_FN_RE =
  /\b(?:rgba?\(\s*\d{1,3}%?(?:\s*,\s*|\s+)\d{1,3}%?(?:\s*,\s*|\s+)\d{1,3}%?(?:\s*(?:,|\/)\s*[0-9.]+%?)?\s*\)|hsla?\(\s*[0-9.]+(?:deg|rad|grad|turn)?(?:\s*,\s*|\s+)[0-9.]+%(?:\s*,\s*|\s+)[0-9.]+%(?:\s*(?:,|\/)\s*[0-9.]+%?)?\s*\)|oklch\(\s*[0-9.]+%?\s+[0-9.]+\s+[0-9.]+(?:deg|rad|grad|turn)?(?:\s*\/\s*[0-9.]+%?)?\s*\))/gi;

const CSS_COLOR_PRECEDING_WORDS = new Set([
  "solid",
  "dashed",
  "dotted",
  "double",
  "inset",
  "outset",
  "groove",
  "ridge",
  "transparent",
  "from",
  "to",
  "via",
  "at",
  "stop",
  "stroke",
  "fill",
  "color",
  "background",
  "shadow",
]);

function isNonColorHashContext(
  clean: string,
  matchIndex: number,
  literal: string,
  isCssFile: boolean
): boolean {
  const before = clean.slice(Math.max(0, matchIndex - 32), matchIndex);
  if (/(?:href|to|src|xlink:href|id)\s*=\s*["']$|url\(\s*["']?$/i.test(before)) {
    return true;
  }
  if (!isCssFile && /^#\d+$/.test(literal)) {
    const wordBefore = /\b([A-Za-z][A-Za-z0-9'.-]*)\s+$/.exec(before);
    if (wordBefore && !CSS_COLOR_PRECEDING_WORDS.has(wordBefore[1]!.toLowerCase())) {
      return true;
    }
  }
  return false;
}

export function checkRawTailwindPalette(
  files: readonly ScannedFile[],
  allowedFiles?: readonly string[]
): DesignViolation[] {
  const violations: DesignViolation[] = [];
  for (const file of files) {
    if (matchesAnyPattern(file.rel, allowedFiles)) continue;
    const clean = stripCommentsPreserveLines(file.content);
    for (const match of clean.matchAll(RAW_TAILWIND_PALETTE_RE)) {
      const token = match[0].trim().replace(/^["'`:/!]+/, "");
      violations.push({
        ruleId: "DESIGN-RAW-PALETTE",
        file: file.rel,
        line: lineNumberAt(clean, match.index ?? 0),
        what: `Found raw Tailwind palette utility "${token}"`,
        why: "Hardcoded Tailwind palette colors break Dark/Light Sanctuary theming and WCAG AA contrast",
        fix: "Replace with semantic @apadgett/design tokens (bg-bg, bg-surface, bg-surface-elevated, text-text, text-muted, border-border, text-accent, or mineral tones).",
      });
    }
  }
  return violations;
}

export function checkRawHexAndRgba(
  files: readonly ScannedFile[],
  options: {
    allowedHexFiles?: readonly string[] | undefined;
    maxLegacyRawHex?: number | undefined;
  } = {}
): DesignViolation[] {
  const rawViolations: DesignViolation[] = [];
  for (const file of files) {
    if (matchesAnyPattern(file.rel, options.allowedHexFiles)) continue;
    const isCss = path.extname(file.rel) === ".css";
    const clean = stripCommentsPreserveLines(file.content);

    for (const match of clean.matchAll(RAW_HEX_RE)) {
      const idx = match.index ?? 0;
      if (isNonColorHashContext(clean, idx, match[0], isCss)) continue;
      rawViolations.push({
        ruleId: "DESIGN-RAW-HEX",
        file: file.rel,
        line: lineNumberAt(clean, idx),
        what: `Found hardcoded hex color literal "${match[0]}"`,
        why: "Inline hex literals drift from @apadgett/design tokens and break Light/Dark mode parity",
        fix: "Use CSS custom properties (--pd-color-* / Tailwind tokens) or import SANCTUARY_TOKENS / getChartTheme from @apadgett/design/tokens.",
      });
    }

    for (const match of clean.matchAll(RAW_COLOR_FN_RE)) {
      rawViolations.push({
        ruleId: "DESIGN-RAW-HEX",
        file: file.rel,
        line: lineNumberAt(clean, match.index ?? 0),
        what: `Found hardcoded color literal "${match[0]}"`,
        why: "Inline rgb()/rgba()/hsl()/oklch() literals drift from @apadgett/design tokens across themes",
        fix: "Use semantic CSS tokens or import SANCTUARY_TOKENS / getChartTheme from @apadgett/design/tokens.",
      });
    }
  }

  const maxAllowed = options.maxLegacyRawHex ?? 0;
  if (rawViolations.length <= maxAllowed) return [];
  return rawViolations;
}
