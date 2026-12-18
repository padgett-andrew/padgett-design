import path from "node:path";
import { lineNumberAt, MARKUP_EXTS, stripCommentsPreserveLines } from "./fs-utils";
import { extractClassAttr, getOwnAttr, type ParsedTag, scanTags } from "./jsx-scanner";
import type { DesignViolation, ScannedFile } from "./types";

const LOCAL_CHART_UTIL_RE =
  /\b(?:export\s+)?(?:function\s+(createChartWidth|createChartTouchScrub|classifyTouchScrubAxis)\b|const\s+(createChartWidth|createChartTouchScrub|classifyTouchScrubAxis)\s*=)/g;

const INTERACTIVE_HANDLER_NAME_RE = /^on(?:Pointer(?:Down|Move|Up|Enter)|Touch(?:Start|Move))$/;
const INTERACTIVE_SPREAD_RE = /\b(?:scrub|handlers|pointer|touch)\b/i;
const ARBITRARY_TEXT_PX_RE = /(?:^|[\s"'`])text-\[(\d+(?:\.\d+)?)px\](?=$|[\s"'`}])/;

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

function isInteractiveSvgTag(tag: ParsedTag): boolean {
  if (tag.tagName !== "svg") return false;
  const ariaHidden = getOwnAttr(tag, "aria-hidden");
  if (ariaHidden && ariaHidden.value.trim() === "true") return false;
  return tag.ownAttrs.some(
    (attr) =>
      INTERACTIVE_HANDLER_NAME_RE.test(attr.name) ||
      (attr.kind === "spread" && INTERACTIVE_SPREAD_RE.test(attr.value))
  );
}

function checkChartTouchAction(
  file: ScannedFile,
  tag: ParsedTag,
  cls: string,
  ancestorHasTouchPanY: boolean,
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

  if (isInteractiveSvgTag(tag) && !/\btouch-pan-y\b/.test(cls) && !ancestorHasTouchPanY) {
    violations.push({
      ruleId: "DESIGN-CHART-TOUCH-ACTION",
      file: file.rel,
      line: tag.line,
      what: 'Interactive chart <svg> is missing "touch-pan-y"',
      why: "Interactive SVGs require touch-pan-y on the <svg> or its chart container so vertical scroll and horizontal scrub coexist on mobile",
      fix: 'Add "touch-pan-y" to the <svg> or its enclosing chart container class attribute.',
    });
  }
}

function parseNumericAttrPx(tag: ParsedTag): number | null {
  const attr = getOwnAttr(tag, "font-size") ?? getOwnAttr(tag, "fontSize");
  if (!attr) return null;
  const m = /^\s*(\d+(?:\.\d+)?)(?:px)?\s*$/.exec(attr.value);
  return m ? Number.parseFloat(m[1]!) : null;
}

function checkChartFontSize(
  file: ScannedFile,
  tag: ParsedTag,
  cls: string,
  violations: DesignViolation[]
): void {
  if (tag.tagName !== "text") return;
  const pxFromAttr = parseNumericAttrPx(tag);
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
  const idAttr = getOwnAttr(tag, "id");
  const hasStaticId = Boolean(idAttr && idAttr.kind === "string" && idAttr.value.length > 0);
  const requiresHook = /\.[tj]sx$/.test(file.rel);
  if (hasStaticId || (requiresHook && !hasUniqueIdHook)) {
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

function popTouchStack(
  stack: Array<{ tagName: string; hasTouchPanY: boolean }>,
  tagName: string
): number {
  for (let i = stack.length - 1; i >= 0; i -= 1) {
    if (stack[i]!.tagName === tagName) {
      return stack.splice(i).filter((entry) => entry.hasTouchPanY).length;
    }
  }
  return 0;
}

function checkChartMarkupFile(file: ScannedFile, violations: DesignViolation[]): void {
  const hasUniqueIdHook = /\b(?:createUniqueId|useId)\b/.test(file.content);
  const stack: Array<{ tagName: string; hasTouchPanY: boolean }> = [];
  let touchPanYDepth = 0;

  for (const tag of scanTags(file.content)) {
    if (tag.kind === "close") {
      touchPanYDepth = Math.max(0, touchPanYDepth - popTouchStack(stack, tag.tagName));
      continue;
    }
    const cls = extractClassAttr(tag);
    const hasTouchPanY = /\btouch-pan-y\b/.test(cls);
    checkChartTouchAction(file, tag, cls, touchPanYDepth > 0, violations);
    checkChartFontSize(file, tag, cls, violations);
    checkChartUniqueId(file, tag, hasUniqueIdHook, violations);

    if (!tag.selfClosing) {
      stack.push({ tagName: tag.tagName, hasTouchPanY });
      if (hasTouchPanY) touchPanYDepth += 1;
    }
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
