import path from "node:path";
import {
  extractClassAttr,
  lineNumberAt,
  MARKUP_EXTS,
  type ParsedTag,
  scanTags,
  stripCommentsPreserveLines,
} from "./fs-utils";
import type { DesignViolation, ScannedFile } from "./types";

const LOCAL_CHART_UTIL_RE =
  /\b(?:export\s+)?(?:function\s+(createChartWidth|createChartTouchScrub|classifyTouchScrubAxis)\b|const\s+(createChartWidth|createChartTouchScrub|classifyTouchScrubAxis)\s*=)/g;

const INTERACTIVE_SVG_RE = /\b(?:onPointer(?:Down|Move|Up|Enter)|onTouch(?:Start|Move)|scrub)\b/;
const NUMERIC_FONT_SIZE_RE =
  /\b(?:font-size|fontSize)\s*=\s*(?:["'](\d+(?:\.\d+)?)(?:px)?["']|\{\s*(\d+(?:\.\d+)?)\s*\})/;
const ARBITRARY_TEXT_PX_RE = /(?:^|[\s"'`])text-\[(\d+(?:\.\d+)?)px\](?=$|[\s"'`}])/;
const STATIC_ID_ATTR_RE = /\bid\s*=\s*["'][^"']+["']/;

export function isChartCandidateFile(file: ScannedFile): boolean {
  if (/(?:^|\/)charts?\//i.test(file.rel) || /chart[^/]*\.[tj]sx?$/i.test(file.rel)) {
    return true;
  }
  if (!MARKUP_EXTS.has(path.extname(file.rel))) return false;
  if (!file.content.includes("<svg")) return false;
  if (/viewBox\s*=\s*\{/.test(file.content)) return true;
  const vbMatch = /viewBox\s*=\s*["']0\s+0\s+(\d+)\s+(\d+)["']/.exec(file.content);
  return Boolean(vbMatch && Number.parseInt(vbMatch[1]!, 10) > 48);
}

function checkChartTouchAction(
  file: ScannedFile,
  tag: ParsedTag,
  cls: string,
  violations: DesignViolation[]
): void {
  if (/\btouch-none\b/.test(cls)) {
    violations.push({
      ruleId: "DESIGN-CHART-TOUCH-ACTION",
      file: file.rel,
      line: tag.line,
      what: `<${tag.tagName}> uses "touch-none" in a chart component`,
      why: '"touch-none" traps vertical mobile page scrolling over charts',
      fix: 'Replace "touch-none" with "touch-pan-y" and use createChartTouchScrub from @apadgett/design/solid.',
    });
  }

  const isInteractiveSvg =
    tag.tagName === "svg" &&
    INTERACTIVE_SVG_RE.test(tag.attrs) &&
    !/aria-hidden\s*=\s*["']true["']/.test(tag.attrs);
  if (isInteractiveSvg && !/\btouch-pan-y\b/.test(cls)) {
    violations.push({
      ruleId: "DESIGN-CHART-TOUCH-ACTION",
      file: file.rel,
      line: tag.line,
      what: 'Interactive chart <svg> is missing "touch-pan-y"',
      why: "Interactive SVGs require touch-pan-y so vertical scroll and horizontal scrub coexist cleanly on mobile",
      fix: 'Add "touch-pan-y" to the <svg> class attribute.',
    });
  }
}

function checkChartFontSize(
  file: ScannedFile,
  tag: ParsedTag,
  cls: string,
  violations: DesignViolation[]
): void {
  if (tag.tagName !== "text") return;
  const fontMatch = NUMERIC_FONT_SIZE_RE.exec(tag.attrs);
  const pxFromAttr = fontMatch ? Number.parseFloat(fontMatch[1] ?? fontMatch[2] ?? "12") : null;
  const clsMatch = ARBITRARY_TEXT_PX_RE.exec(cls);
  const pxFromClass = clsMatch ? Number.parseFloat(clsMatch[1]!) : null;
  const sizePx = pxFromAttr ?? pxFromClass;
  if (sizePx !== null && sizePx < 12) {
    violations.push({
      ruleId: "DESIGN-CHART-FONT-SIZE",
      file: file.rel,
      line: tag.line,
      what: `SVG <text> uses ${sizePx}px font size (minimum: 12px)`,
      why: "Sub-12px SVG chart labels become illegible on mobile screens",
      fix: 'Set font-size="12" (or >= 12px) and use createChartWidth() for 1:1 CSS-pixel viewBox scaling.',
    });
  }
}

function checkChartUniqueId(
  file: ScannedFile,
  tag: ParsedTag,
  hasUniqueIdHook: boolean,
  violations: DesignViolation[]
): void {
  if (tag.tagName !== "linearGradient" && tag.tagName !== "clipPath") return;
  const requiresHook = /\.[tj]sx$/.test(file.rel);
  if (STATIC_ID_ATTR_RE.test(tag.attrs) || (requiresHook && !hasUniqueIdHook)) {
    violations.push({
      ruleId: "DESIGN-CHART-UNIQUE-ID",
      file: file.rel,
      line: tag.line,
      what: `<${tag.tagName}> must use a unique per-instance ID via createUniqueId()`,
      why: "Static SVG <defs> IDs collide when multiple charts mount on the same page",
      fix: "Generate the ID with createUniqueId() (Solid) or useId() (React) and bind id={uniqueId}.",
    });
  }
}

function checkChartMarkupFile(file: ScannedFile, violations: DesignViolation[]): void {
  const hasUniqueIdHook = /\b(?:createUniqueId|useId)\b/.test(file.content);
  for (const tag of scanTags(file.content)) {
    if (tag.kind !== "open") continue;
    const cls = extractClassAttr(tag.attrs);
    checkChartTouchAction(file, tag, cls, violations);
    checkChartFontSize(file, tag, cls, violations);
    checkChartUniqueId(file, tag, hasUniqueIdHook, violations);
  }
}

export function checkChartContracts(
  chartFiles: readonly ScannedFile[],
  allUiFiles: readonly ScannedFile[]
): DesignViolation[] {
  const violations: DesignViolation[] = [];

  for (const file of chartFiles) {
    if (MARKUP_EXTS.has(path.extname(file.rel))) {
      checkChartMarkupFile(file, violations);
    }
  }

  for (const file of allUiFiles) {
    const ext = path.extname(file.rel);
    if (ext !== ".ts" && ext !== ".tsx" && ext !== ".jsx") continue;
    const clean = stripCommentsPreserveLines(file.content);
    for (const match of clean.matchAll(LOCAL_CHART_UTIL_RE)) {
      const symbol = match[1] ?? match[2] ?? "chart utility";
      violations.push({
        ruleId: "DESIGN-CHART-NO-LOCAL-UTILS",
        file: file.rel,
        line: lineNumberAt(clean, match.index ?? 0),
        what: `Local re-definition of "${symbol}"`,
        why: "Duplicating chart resize/scrub hooks locally causes touch-axis and cleanup regressions",
        fix: `Delete the local implementation and import ${symbol} from "@apadgett/design/solid" or "@apadgett/design/charts".`,
      });
    }
  }

  return violations;
}
