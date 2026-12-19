import path from "node:path";
import {
  checkInteractiveSvgA11y,
  checkMissingChartLiveRegion,
  checkTouchScrubCountArg,
} from "./checks-charts-a11y";
import {
  lineNumberAt,
  MARKUP_EXTS,
  matchesAnyPattern,
  stripCommentsPreserveLines,
} from "./fs-utils";
import { extractClassAttr, getOwnAttr, type ParsedTag, scanTags } from "./jsx-scanner";
import type { DesignViolation, ScannedFile } from "./types";

const CHART_HELPER_NAMES =
  "createChartWidth|createChartTouchScrub|classifyTouchScrubAxis|computeXTickIndices|formatChartTick|computeChartLeftPad|buildChartLinePath|buildChartAreaPath|buildChartBandPath";

const LOCAL_CHART_UTIL_RE = new RegExp(
  `\\b(?:export\\s+)?(?:function\\s+(${CHART_HELPER_NAMES})\\b|const\\s+(${CHART_HELPER_NAMES})\\s*=)`,
  "g"
);

const INTERACTIVE_HANDLER_NAME_RE = /^on(?:Pointer(?:Down|Move|Up|Enter)|Touch(?:Start|Move))$/;
const INTERACTIVE_SPREAD_RE = /\b(?:scrub|svgProps|handlers|pointer|touch)\b/i;
const ARBITRARY_TEXT_PX_RE = /(?:^|[\s"'`])text-\[(\d+(?:\.\d+)?)px\](?=$|[\s"'`}])/;
const STATIC_VIEWBOX_RE =
  /viewBox\s*=\s*["']\s*[\d.-]+\s+[\d.-]+\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*["']/g;
const VIEWBOX_DIMS_RE = /^\s*[\d.-]+\s+[\d.-]+\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*$/;
const SVG_UNIQUE_ID_TAGS = new Set([
  "linearGradient",
  "radialGradient",
  "clipPath",
  "mask",
  "pattern",
  "filter",
  "marker",
]);

export interface ChartContractOptions {
  /** Enforce keyboard focusability, onKeyDown, count, and aria-live on interactive charts (default: true). */
  readonly checkChartA11y?: boolean | undefined;
  /** Relative file paths or globs exempt from interactive chart keyboard/live-region checks. */
  readonly allowedChartA11yFiles?: readonly string[] | undefined;
}

export function isChartCandidateFile(file: ScannedFile): boolean {
  if (/(?:^|\/)charts?\//i.test(file.rel) || /chart[^/]*\.[tj]sx?$/i.test(file.rel)) {
    return true;
  }
  if (!MARKUP_EXTS.has(path.extname(file.rel))) return false;
  if (!file.content.includes("<svg")) return false;
  if (/viewBox\s*=\s*\{/.test(file.content)) return true;
  for (const match of file.content.matchAll(STATIC_VIEWBOX_RE)) {
    const w = Number.parseFloat(match[1]!);
    const h = Number.parseFloat(match[2]!);
    if (w > 48 || h > 48) return true;
  }
  return false;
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

function getLargeStaticViewBox(tag: ParsedTag): string | null {
  if (tag.tagName !== "svg") return null;
  const vb = getOwnAttr(tag, "viewBox");
  if (vb?.kind !== "string") return null;
  const dims = VIEWBOX_DIMS_RE.exec(vb.value);
  if (!dims) return null;
  const w = Number.parseFloat(dims[1]!);
  return w > 48 ? vb.value.trim() : null;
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
  const trimmed = attr.value.trim();
  const direct = /^["']?(\d+(?:\.\d+)?)(?:px)?["']?$/.exec(trimmed);
  if (direct) return Number.parseFloat(direct[1]!);

  if (attr.kind === "expr") {
    const branchNums: number[] = [];
    for (const m of trimmed.matchAll(/[?:]\s*["']?(\d+(?:\.\d+)?)(?:px)?["']?\s*(?=$|:|\))/g)) {
      branchNums.push(Number.parseFloat(m[1]!));
    }
    if (branchNums.length > 0) return Math.min(...branchNums);
  }
  return null;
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
  if (!SVG_UNIQUE_ID_TAGS.has(tag.tagName)) return;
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

interface OpenSvgFrame {
  line: number;
  staticViewBox: string | null;
  reported: boolean;
}

function checkStaticViewBoxText(
  file: ScannedFile,
  tag: ParsedTag,
  svgStack: OpenSvgFrame[],
  violations: DesignViolation[]
): void {
  if (tag.tagName !== "text" || svgStack.length === 0) return;
  const currentSvg = svgStack[svgStack.length - 1]!;
  if (currentSvg.staticViewBox === null || currentSvg.reported) return;
  currentSvg.reported = true;
  violations.push({
    ruleId: "DESIGN-CHART-RESPONSIVE-VIEWBOX",
    file: file.rel,
    line: currentSvg.line,
    what: `Chart <svg> uses static viewBox="${currentSvg.staticViewBox}" with <text> labels`,
    why: "Scaling a fixed desktop viewBox down on mobile shrinks SVG axis labels below readable 1:1 CSS pixel sizes",
    fix: "Measure the container with createChartWidth() (or ResizeObserver) and bind a dynamic 1:1 viewBox.",
  });
}

function checkChartMarkupFile(
  file: ScannedFile,
  enforceA11y: boolean,
  violations: DesignViolation[]
): void {
  const tags = scanTags(file.content);
  const hasUniqueIdHook = /\b(?:createUniqueId|useId)\b/.test(file.content);
  const stack: Array<{ tagName: string; hasTouchPanY: boolean }> = [];
  const svgStack: OpenSvgFrame[] = [];
  let touchPanYDepth = 0;
  let firstInteractiveSvgLine: number | null = null;

  for (const tag of tags) {
    if (tag.kind === "close") {
      touchPanYDepth = Math.max(0, touchPanYDepth - popTouchStack(stack, tag.tagName));
      if (tag.tagName === "svg") svgStack.pop();
      continue;
    }
    const cls = extractClassAttr(tag);
    const hasTouchPanY = /\btouch-pan-y\b/.test(cls);
    const interactiveSvg = isInteractiveSvgTag(tag);
    checkChartTouchAction(file, tag, cls, touchPanYDepth > 0, violations);
    if (enforceA11y && interactiveSvg) {
      firstInteractiveSvgLine ??= tag.line;
      checkInteractiveSvgA11y(file, tag, violations);
    }
    checkChartFontSize(file, tag, cls, violations);
    checkChartUniqueId(file, tag, hasUniqueIdHook, violations);
    checkStaticViewBoxText(file, tag, svgStack, violations);

    if (!tag.selfClosing) {
      stack.push({ tagName: tag.tagName, hasTouchPanY });
      if (hasTouchPanY) touchPanYDepth += 1;
      if (tag.tagName === "svg") {
        svgStack.push({
          line: tag.line,
          staticViewBox: getLargeStaticViewBox(tag),
          reported: false,
        });
      }
    }
  }

  if (enforceA11y) {
    checkMissingChartLiveRegion(file, tags, firstInteractiveSvgLine, violations);
  }
}

export function checkChartContracts(
  chartFiles: readonly ScannedFile[],
  allUiFiles: readonly ScannedFile[],
  options: ChartContractOptions = {}
): DesignViolation[] {
  const violations: DesignViolation[] = [];
  const checkA11y = options.checkChartA11y !== false;

  for (const file of chartFiles) {
    const enforceA11y = checkA11y && !matchesAnyPattern(file.rel, options.allowedChartA11yFiles);
    if (MARKUP_EXTS.has(path.extname(file.rel))) {
      checkChartMarkupFile(file, enforceA11y, violations);
    }
    if (enforceA11y) {
      checkTouchScrubCountArg(file, violations);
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
