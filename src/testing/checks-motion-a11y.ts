import path from "node:path";
import {
  lineNumberAt,
  MARKUP_EXTS,
  matchesAnyPattern,
  stripCommentsPreserveLines,
} from "./fs-utils";
import { extractClassAttr, getOwnAttr, hasOwnAttr, type ParsedTag, scanTags } from "./jsx-scanner";
import type { DesignViolation, ScannedFile } from "./types";

const OUTLINE_NONE_RE = /\b(?:focus:|focus-visible:)?outline-(?:none|hidden|0)\b/;
const RING_UTILITY_RE = /\b(?:focus:|focus-visible:)?ring-(?!0\b|none\b)[a-z0-9[\]/]+/;
const STRING_LITERAL_RE = /"(?:\\.|[^"\\\r\n])*"|'(?:\\.|[^'\\\r\n])*'|`(?:\\.|[^`\\])*`/g;

const INPUT_TAGS = new Set(["input", "select", "textarea", "Input", "Select", "Textarea"]);
const TOUCH_TARGET_TAGS = new Set(["button", "Button", "a"]);
const NON_TEXT_INPUT_TYPES = new Set([
  "checkbox",
  "radio",
  "hidden",
  "range",
  "file",
  "color",
  "submit",
  "button",
  "reset",
]);
const SUB_16PX_MOBILE_FONT_RE =
  /(?:^|[\s"'`])text-(?:xs|sm|\[(?:1[0-5]|[1-9])(?:\.\d+)?px\])(?=$|[\s"'`}])/;
const SAFE_16PX_MOBILE_FONT_RE =
  /(?:^|[\s"'`])text-(?:base|lg|xl|2xl|3xl|\[(?:1[6-9]|[2-9]\d)px\])(?=$|[\s"'`}])/;

const SUB_44_HEIGHT_RE =
  /(?:^|[\s"'`])(?:(?:min-)?h-(?:(?:[1-9]|10)(?:\.5)?|0\.5|\[(?:[1-3]?\d|4[0-3])(?:\.\d+)?px\])|size-(?:(?:[1-9]|10)(?:\.5)?|0\.5|\[(?:[1-3]?\d|4[0-3])(?:\.\d+)?px\]))(?=$|[\s"'`}])/;
const SAFE_44_HEIGHT_RE =
  /(?:^|[\s"'`])(?:min-)?h-(?:11|12|14|16|\[(?:4[4-9]|[5-9]\d|\d{3})px\])(?=$|[\s"'`}])/;
const SUB_44_WIDTH_RE =
  /(?:^|[\s"'`])(?:(?:min-)?w-(?:(?:[1-9]|10)(?:\.5)?|0\.5|\[(?:[1-3]?\d|4[0-3])(?:\.\d+)?px\])|size-(?:(?:[1-9]|10)(?:\.5)?|0\.5|\[(?:[1-3]?\d|4[0-3])(?:\.\d+)?px\]))(?=$|[\s"'`}])/;
const SAFE_44_WIDTH_RE =
  /(?:^|[\s"'`])(?:(?:min-)?w-(?:11|12|14|16|full|auto|\[(?:4[4-9]|[5-9]\d|\d{3})px\]))(?=$|[\s"'`}])/;
const HAS_HIDDEN_RE = /(?:^|[\s"'`])hidden(?=$|[\s"'`}])/;
const HAS_RESPONSIVE_SHOW_RE =
  /(?:^|[\s"'`])(?:sm|md|lg|xl|2xl):(?:block|inline|inline-block|flex|inline-flex|grid|inline-grid|table|contents)\b/;

function collectTagSpans(tags: readonly ParsedTag[]): Array<{ start: number; end: number }> {
  return tags.filter((t) => t.kind === "open").map((t) => ({ start: t.index, end: t.endIndex }));
}

function isInsideAnySpan(index: number, spans: readonly { start: number; end: number }[]): boolean {
  for (const span of spans) {
    if (index >= span.start && index < span.end) return true;
  }
  return false;
}

export function checkNoAnimatePulse(
  files: readonly ScannedFile[],
  maxLegacyAnimatePulse = 0
): DesignViolation[] {
  const violations: DesignViolation[] = [];
  for (const file of files) {
    const clean = stripCommentsPreserveLines(file.content);
    for (const match of clean.matchAll(/\banimate-pulse\b/g)) {
      violations.push({
        ruleId: "DESIGN-NO-ANIMATE-PULSE",
        file: file.rel,
        line: lineNumberAt(clean, match.index ?? 0),
        what: 'Found hand-rolled "animate-pulse" placeholder',
        why: "Hand-rolled pulse placeholders lack borderless shimmer tokens and automatic reduced-motion fallback",
        fix: "Replace with <Skeleton> or <PageSkeleton> from @apadgett/design/solid (or .skeleton CSS class).",
      });
    }
  }
  return violations.length <= maxLegacyAnimatePulse ? [] : violations;
}

function checkStringLiteralsForSpin(
  file: ScannedFile,
  tagSpans: readonly { start: number; end: number }[],
  violations: DesignViolation[]
): void {
  const clean = stripCommentsPreserveLines(file.content);
  for (const match of clean.matchAll(STRING_LITERAL_RE)) {
    const idx = match.index ?? 0;
    if (isInsideAnySpan(idx, tagSpans)) continue;
    const lit = match[0];
    if (/\banimate-spin\b/.test(lit) && !lit.includes("motion-reduce:animate-none")) {
      violations.push({
        ruleId: "DESIGN-SPIN-REDUCED-MOTION",
        file: file.rel,
        line: lineNumberAt(clean, idx),
        what: 'Found "animate-spin" without paired "motion-reduce:animate-none"',
        why: "Spinning animations must stop when the user enables prefers-reduced-motion",
        fix: 'Add "motion-reduce:animate-none" alongside "animate-spin".',
      });
    }
  }
}

export function checkSpinReducedMotion(files: readonly ScannedFile[]): DesignViolation[] {
  const violations: DesignViolation[] = [];
  for (const file of files) {
    const ext = path.extname(file.rel);
    if (MARKUP_EXTS.has(ext)) {
      const tags = scanTags(file.content);
      for (const tag of tags) {
        if (tag.kind !== "open") continue;
        const cls = extractClassAttr(tag);
        if (/\banimate-spin\b/.test(cls) && !cls.includes("motion-reduce:animate-none")) {
          violations.push({
            ruleId: "DESIGN-SPIN-REDUCED-MOTION",
            file: file.rel,
            line: tag.line,
            what: 'Found "animate-spin" without paired "motion-reduce:animate-none"',
            why: "Spinning animations must stop when the user enables prefers-reduced-motion",
            fix: 'Add "motion-reduce:animate-none" alongside "animate-spin" on the same element.',
          });
        }
      }
      if (ext === ".tsx" || ext === ".jsx") {
        checkStringLiteralsForSpin(file, collectTagSpans(tags), violations);
      }
      continue;
    }

    const clean = stripCommentsPreserveLines(file.content);
    clean.split(/\r?\n/).forEach((line, idx) => {
      if (/\banimate-spin\b/.test(line) && !line.includes("motion-reduce:animate-none")) {
        violations.push({
          ruleId: "DESIGN-SPIN-REDUCED-MOTION",
          file: file.rel,
          line: idx + 1,
          what: 'Found "animate-spin" without paired "motion-reduce:animate-none"',
          why: "Spinning animations must stop when the user enables prefers-reduced-motion",
          fix: 'Add "motion-reduce:animate-none" alongside "animate-spin".',
        });
      }
    });
  }
  return violations;
}

function checkMarkupFocusRings(file: ScannedFile, violations: DesignViolation[]): ParsedTag[] {
  const tags = scanTags(file.content);
  for (const tag of tags) {
    if (tag.kind !== "open") continue;
    const cls = extractClassAttr(tag);
    if (OUTLINE_NONE_RE.test(cls) && !RING_UTILITY_RE.test(cls)) {
      violations.push({
        ruleId: "DESIGN-FOCUS-RING",
        file: file.rel,
        line: tag.line,
        what: `<${tag.tagName}> removes focus outline without a paired focus ring`,
        why: "Removing browser focus outlines without a visible ring breaks keyboard accessibility (WCAG 2.4.7)",
        fix: 'Pair "focus-visible:outline-none" with "focus-visible:ring-2 focus-visible:ring-accent" (or remove outline-none to keep base.css :focus-visible).',
      });
    }
  }
  return tags;
}

function checkTsFocusRings(
  file: ScannedFile,
  violations: DesignViolation[],
  tagSpans: readonly { start: number; end: number }[] = []
): void {
  const clean = stripCommentsPreserveLines(file.content);
  for (const match of clean.matchAll(STRING_LITERAL_RE)) {
    const idx = match.index ?? 0;
    if (isInsideAnySpan(idx, tagSpans)) continue;
    const lit = match[0];
    if (OUTLINE_NONE_RE.test(lit) && !RING_UTILITY_RE.test(lit)) {
      violations.push({
        ruleId: "DESIGN-FOCUS-RING",
        file: file.rel,
        line: lineNumberAt(clean, idx),
        what: "Class string removes focus outline without a paired ring-* utility",
        why: "Removing browser focus outlines without a visible ring breaks keyboard accessibility",
        fix: 'Pair "outline-none" with "focus-visible:ring-2 focus-visible:ring-accent".',
      });
    }
  }
}

export function checkFocusRingPairing(files: readonly ScannedFile[]): DesignViolation[] {
  const violations: DesignViolation[] = [];
  for (const file of files) {
    const ext = path.extname(file.rel);
    if (MARKUP_EXTS.has(ext)) {
      const tags = checkMarkupFocusRings(file, violations);
      if (ext === ".tsx" || ext === ".jsx") {
        checkTsFocusRings(file, violations, collectTagSpans(tags));
      }
    } else if (ext === ".ts") {
      checkTsFocusRings(file, violations);
    }
  }
  return violations;
}

function isSub16MobileInput(tag: ReturnType<typeof scanTags>[number]): boolean {
  if (tag.kind !== "open" || !INPUT_TAGS.has(tag.tagName)) return false;
  if (tag.tagName === "input") {
    const typeAttr = getOwnAttr(tag, "type");
    if (typeAttr && NON_TEXT_INPUT_TYPES.has(typeAttr.value.trim().toLowerCase())) return false;
  }
  const cls = extractClassAttr(tag);
  return Boolean(cls && SUB_16PX_MOBILE_FONT_RE.test(cls) && !SAFE_16PX_MOBILE_FONT_RE.test(cls));
}

export function checkMobileInputFontSize(files: readonly ScannedFile[]): DesignViolation[] {
  const violations: DesignViolation[] = [];
  for (const file of files) {
    if (!MARKUP_EXTS.has(path.extname(file.rel))) continue;
    for (const tag of scanTags(file.content)) {
      if (!isSub16MobileInput(tag)) continue;
      violations.push({
        ruleId: "DESIGN-MOBILE-INPUT-FONT",
        file: file.rel,
        line: tag.line,
        what: `<${tag.tagName}> uses sub-16px mobile font size`,
        why: "iOS Safari auto-zooms form controls whose computed font-size is below 16px on focus",
        fix: 'Use "text-base sm:text-sm" (or @apadgett/design/solid Input/Select/Textarea).',
      });
    }
  }
  return violations;
}

function isButtonCompactExempt(rel: string, line: number, allowed?: readonly string[]): boolean {
  if (!allowed || allowed.length === 0) return false;
  return matchesAnyPattern(`${rel}:${line}`, allowed) || matchesAnyPattern(rel, allowed);
}

function isDesktopOnlyClass(cls: string): boolean {
  return HAS_HIDDEN_RE.test(cls) && HAS_RESPONSIVE_SHOW_RE.test(cls);
}

function hasSub44ButtonDimension(cls: string): boolean {
  if (!cls || isDesktopOnlyClass(cls)) return false;
  const badHeight = SUB_44_HEIGHT_RE.test(cls) && !SAFE_44_HEIGHT_RE.test(cls);
  const badWidth = SUB_44_WIDTH_RE.test(cls) && !SAFE_44_WIDTH_RE.test(cls);
  return badHeight || badWidth;
}

export function checkMobileTouchTargets(
  files: readonly ScannedFile[],
  allowedCompactButtons?: readonly string[]
): DesignViolation[] {
  const violations: DesignViolation[] = [];
  for (const file of files) {
    if (!MARKUP_EXTS.has(path.extname(file.rel))) continue;
    for (const tag of scanTags(file.content)) {
      if (tag.kind !== "open" || !TOUCH_TARGET_TAGS.has(tag.tagName)) continue;
      if (isButtonCompactExempt(file.rel, tag.line, allowedCompactButtons)) continue;
      if (hasSub44ButtonDimension(extractClassAttr(tag))) {
        violations.push({
          ruleId: "DESIGN-MOBILE-TOUCH-TARGET",
          file: file.rel,
          line: tag.line,
          what: `<${tag.tagName}> declares an explicit sub-44px mobile touch dimension`,
          why: "Mobile ergonomics require >= 44px touch targets on interactive controls",
          fix: 'Use >= 44px mobile dimensions (e.g. "min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-0" or "h-11 w-11 sm:h-9 sm:w-9").',
        });
      }
    }
  }
  return violations;
}

export function checkNoInlineStyles(
  files: readonly ScannedFile[],
  allowInlineStyleFiles?: readonly string[]
): DesignViolation[] {
  const violations: DesignViolation[] = [];
  for (const file of files) {
    if (!MARKUP_EXTS.has(path.extname(file.rel))) continue;
    if (matchesAnyPattern(file.rel, allowInlineStyleFiles)) continue;
    for (const tag of scanTags(file.content)) {
      if (tag.kind !== "open") continue;
      if (hasOwnAttr(tag, "style")) {
        violations.push({
          ruleId: "DESIGN-NO-INLINE-STYLE",
          file: file.rel,
          line: tag.line,
          what: `<${tag.tagName}> contains an inline style= attribute`,
          why: "Inline style attributes violate strict Content-Security-Policy without 'unsafe-inline'",
          fix: "Move styling to Tailwind utilities or @apadgett/design CSS primitives (e.g. .safe-pt, .safe-pb-bare, SVG attributes).",
        });
      }
    }
  }
  return violations;
}
