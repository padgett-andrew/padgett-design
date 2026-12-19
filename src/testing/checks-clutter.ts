import path from "node:path";
import {
  lineNumberAt,
  MARKUP_EXTS,
  matchesAnyPattern,
  stripCommentsPreserveLines,
} from "./fs-utils";
import {
  extractClassAttr,
  getOwnAttr,
  isFalsyBoolAttr,
  isTruthyBoolAttr,
  type ParsedTag,
  scanTags,
} from "./jsx-scanner";
import type { DesignViolation, ScannedFile } from "./types";

const DEFAULT_FORBIDDEN_COPY: readonly RegExp[] = [
  /\bWarm Midnight Sanctuary\b/i,
  /\bAlabaster Linen\b/i,
  /\bWarm Alabaster\b/i,
  /\bStone Linen\b/i,
];

const BORDERED_CARD_CLASS_RE = /\b(?:surface-card|hero-card|sanctuary-card|reflection-card)\b/;
const FULL_BORDER_UTILITY_RE = /(?:^|[\s"'`])border(?=$|[\s"'`])/;
const BORDER_SUPPRESSED_RE = /\bborder-(?:0|none|transparent)\b/;
const BOX_RADIUS_RE = /\brounded-(?:md|lg|xl|2xl|3xl|\[)/;
const CONTAINER_TAGS = new Set(["div", "section", "article", "aside", "main", "Card"]);
const UPPERCASE_EXEMPT_INPUT_TAGS = new Set(["input", "Input", "textarea", "Textarea"]);

function isRawTailwindBorderedBox(tag: ParsedTag, cls: string): boolean {
  if (!CONTAINER_TAGS.has(tag.tagName) || tag.tagName === "Card") return false;
  if (/\b(?:tonal-tile|tonal-panel|sanctuary-subcard|pill)\b/.test(cls)) return false;
  return (
    FULL_BORDER_UTILITY_RE.test(cls) && !BORDER_SUPPRESSED_RE.test(cls) && BOX_RADIUS_RE.test(cls)
  );
}

function isBorderedOuterContainer(tag: ParsedTag, cls: string): boolean {
  if (tag.tagName === "Card") {
    const variantAttr = getOwnAttr(tag, "variant");
    const isBorderedVariant = Boolean(variantAttr && variantAttr.value.trim() === "bordered");
    return (
      isFalsyBoolAttr(tag, "tonal") ||
      isBorderedVariant ||
      isTruthyBoolAttr(tag, "hero") ||
      isTruthyBoolAttr(tag, "calm") ||
      BORDERED_CARD_CLASS_RE.test(cls)
    );
  }
  return (
    (CONTAINER_TAGS.has(tag.tagName) && BORDERED_CARD_CLASS_RE.test(cls)) ||
    isRawTailwindBorderedBox(tag, cls)
  );
}

function isNestedBorderedBox(tag: ParsedTag, cls: string): boolean {
  if (!CONTAINER_TAGS.has(tag.tagName)) return false;
  return isBorderedOuterContainer(tag, cls);
}

export function checkNoUppercaseEyebrows(
  files: readonly ScannedFile[],
  options: {
    maxLegacyUppercase?: number | undefined;
    allowedUppercaseFiles?: readonly string[] | undefined;
  } = {}
): DesignViolation[] {
  const violations: DesignViolation[] = [];
  for (const file of files) {
    if (!MARKUP_EXTS.has(path.extname(file.rel))) continue;
    if (matchesAnyPattern(file.rel, options.allowedUppercaseFiles)) continue;
    for (const tag of scanTags(file.content)) {
      if (tag.kind !== "open") continue;
      if (UPPERCASE_EXEMPT_INPUT_TAGS.has(tag.tagName)) continue;
      const cls = extractClassAttr(tag);
      if (/(?:^|[\s"'`])uppercase(?=$|[\s"'`}])/.test(cls)) {
        violations.push({
          ruleId: "DESIGN-NO-UPPERCASE",
          file: file.rel,
          line: tag.line,
          what: `<${tag.tagName}> uses "uppercase" eyebrow styling`,
          why: "DESIGN.md bans uppercase eyebrow kickers and noisy all-caps labels",
          fix: 'Remove "uppercase" and use calm sentence-case typography with semantic text hierarchy.',
        });
      }
    }
  }
  const cap = options.maxLegacyUppercase ?? 0;
  return violations.length <= cap ? [] : violations;
}

function compileForbiddenPatterns(options: {
  forbiddenCopyPatterns?: readonly (string | RegExp)[] | undefined;
  includeDefaultForbiddenCopy?: boolean | undefined;
}): RegExp[] {
  const patterns: RegExp[] = [];
  if (options.includeDefaultForbiddenCopy !== false) {
    for (const re of DEFAULT_FORBIDDEN_COPY) {
      patterns.push(new RegExp(re.source, `${re.flags}g`));
    }
  }
  for (const entry of options.forbiddenCopyPatterns ?? []) {
    if (typeof entry === "string") {
      patterns.push(new RegExp(entry.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"));
    } else {
      const flags = entry.flags.includes("g") ? entry.flags : `${entry.flags}g`;
      patterns.push(new RegExp(entry.source, flags));
    }
  }
  return patterns;
}

function scanFileForForbiddenCopy(
  file: ScannedFile,
  patterns: readonly RegExp[],
  violations: DesignViolation[]
): void {
  const clean = stripCommentsPreserveLines(file.content);
  for (const re of patterns) {
    for (const match of clean.matchAll(re)) {
      violations.push({
        ruleId: "DESIGN-FORBIDDEN-COPY",
        file: file.rel,
        line: lineNumberAt(clean, match.index ?? 0),
        what: `User-facing UI contains forbidden internal copy "${match[0]}"`,
        why: "DESIGN.md prohibits leaking internal theme codenames, vendor slugs, or meta-copy into UI",
        fix: `Remove "${match[0]}" from ${file.rel} and replace with plain user-facing copy.`,
      });
    }
  }
}

export function checkForbiddenCopy(
  files: readonly ScannedFile[],
  options: {
    forbiddenCopyPatterns?: readonly (string | RegExp)[] | undefined;
    includeDefaultForbiddenCopy?: boolean | undefined;
    allowedCopyFiles?: readonly string[] | undefined;
  } = {}
): DesignViolation[] {
  const patterns = compileForbiddenPatterns(options);
  if (patterns.length === 0) return [];

  const violations: DesignViolation[] = [];
  for (const file of files) {
    if (!MARKUP_EXTS.has(path.extname(file.rel))) continue;
    if (matchesAnyPattern(file.rel, options.allowedCopyFiles)) continue;
    scanFileForForbiddenCopy(file, patterns, violations);
  }
  return violations;
}

function popClosedTag(
  stack: Array<{ tagName: string; bordered: boolean }>,
  tagName: string
): number {
  for (let i = stack.length - 1; i >= 0; i -= 1) {
    if (stack[i]!.tagName === tagName) {
      const popped = stack.splice(i);
      return popped.filter((item) => item.bordered).length;
    }
  }
  return 0;
}

function checkFileMaxContainment(file: ScannedFile, violations: DesignViolation[]): void {
  const stack: Array<{ tagName: string; bordered: boolean }> = [];
  let borderedDepth = 0;

  for (const tag of scanTags(file.content)) {
    if (tag.kind === "close") {
      borderedDepth = Math.max(0, borderedDepth - popClosedTag(stack, tag.tagName));
      continue;
    }

    const cls = extractClassAttr(tag);
    const isOuterBordered = isBorderedOuterContainer(tag, cls);
    if (borderedDepth > 0 && isNestedBorderedBox(tag, cls)) {
      violations.push({
        ruleId: "DESIGN-MAX-CONTAINMENT",
        file: file.rel,
        line: tag.line,
        what: `Nested bordered <${tag.tagName}> inside an already bordered card container`,
        why: "DESIGN.md enforces minimal-border tonal depth (max 1 containment level)",
        fix: "Replace inner bordered boxes with borderless .tonal-tile / bg-surface-calm / divide-y divide-border/50, or switch the outer <Card> to tonal.",
      });
    }

    if (!tag.selfClosing) {
      stack.push({ tagName: tag.tagName, bordered: isOuterBordered });
      if (isOuterBordered) borderedDepth += 1;
    }
  }
}

export function checkMaxOneContainment(
  files: readonly ScannedFile[],
  allowedFiles?: readonly string[]
): DesignViolation[] {
  const violations: DesignViolation[] = [];
  for (const file of files) {
    if (!MARKUP_EXTS.has(path.extname(file.rel))) continue;
    if (matchesAnyPattern(file.rel, allowedFiles)) continue;
    checkFileMaxContainment(file, violations);
  }
  return violations;
}
