import { lineNumberAt, stripCommentsPreserveLines } from "./fs-utils";
import { getOwnAttr, type ParsedTag } from "./jsx-scanner";
import type { DesignViolation, ScannedFile } from "./types";

const SVG_PROPS_SPREAD_RE = /\bsvgProps\b/;
const HANDLERS_SPREAD_RE = /\b(?:svgProps|handlers)\b/;
const KEYBOARD_HANDLER_NAME_RE = /^on(?::)?key(?:down|up)$/i;
const TOUCH_SCRUB_CALL_RE = /\bcreateChartTouchScrub\s*\(/g;

function hasFocusableTabIndex(tag: ParsedTag): boolean {
  if (tag.ownAttrs.some((a) => a.kind === "spread" && SVG_PROPS_SPREAD_RE.test(a.value))) {
    return true;
  }
  const tabAttr = getOwnAttr(tag, "tabindex") ?? getOwnAttr(tag, "tabIndex");
  if (!tabAttr) return false;
  const val = tabAttr.value.trim().replace(/^["']|["']$/g, "");
  return val.length > 0 && val !== "-1";
}

function hasKeyboardHandler(tag: ParsedTag): boolean {
  return tag.ownAttrs.some(
    (attr) =>
      KEYBOARD_HANDLER_NAME_RE.test(attr.name) ||
      (attr.kind === "spread" && HANDLERS_SPREAD_RE.test(attr.value))
  );
}

function fileHasLiveRegion(tags: readonly ParsedTag[]): boolean {
  for (const tag of tags) {
    if (tag.kind !== "open") continue;
    if (tag.tagName === "ChartLiveRegion") return true;
    const live = getOwnAttr(tag, "aria-live");
    if (live) {
      const val = live.value.trim().replace(/^["']|["']$/g, "");
      if (val.length > 0 && val !== "off") return true;
    }
    const role = getOwnAttr(tag, "role");
    if (role) {
      const val = role.value.trim().replace(/^["']|["']$/g, "");
      if (val === "status" || val === "alert") return true;
    }
  }
  return false;
}

function skipStringLiteral(src: string, start: number): number {
  const quote = src[start]!;
  let i = start + 1;
  while (i < src.length) {
    const ch = src[i]!;
    if (ch === "\\") {
      i += 2;
      continue;
    }
    if (ch === quote) return i + 1;
    i += 1;
  }
  return src.length;
}

function extractTopLevelObjectText(src: string, openBraceIdx: number): string {
  let i = openBraceIdx + 1;
  let depth = 1;
  let topLevel = "";

  while (i < src.length && depth > 0) {
    const ch = src[i]!;
    if (ch === '"' || ch === "'" || ch === "`") {
      i = skipStringLiteral(src, i);
      continue;
    }
    if (ch === "{") {
      depth += 1;
      i += 1;
      continue;
    }
    if (ch === "}") {
      depth -= 1;
      if (depth === 0) break;
      i += 1;
      continue;
    }
    if (depth === 1) topLevel += ch;
    i += 1;
  }
  return topLevel;
}

export function checkTouchScrubCountArg(file: ScannedFile, violations: DesignViolation[]): void {
  const clean = stripCommentsPreserveLines(file.content);
  for (const match of clean.matchAll(TOUCH_SCRUB_CALL_RE)) {
    const callStart = match.index ?? 0;
    const prefix = clean.slice(Math.max(0, callStart - 20), callStart);
    if (/\bfunction\s+$/.test(prefix)) continue;

    let argPos = callStart + match[0].length;
    while (argPos < clean.length && /\s/.test(clean[argPos]!)) argPos += 1;
    if (clean[argPos] !== "{") continue;

    const topLevel = extractTopLevelObjectText(clean, argPos);
    if (topLevel.includes("...")) continue;
    if (/\bcount\s*(?::|,|$)/.test(topLevel)) continue;

    violations.push({
      ruleId: "DESIGN-CHART-KEYBOARD",
      file: file.rel,
      line: lineNumberAt(clean, callStart),
      what: 'createChartTouchScrub({...}) omits "count", disabling keyboard navigation',
      why: "ArrowLeft/ArrowRight/Home/End chart scrubbing silently no-ops unless series length is provided via count",
      fix: "Pass count: () => points().length (or a numeric length) to createChartTouchScrub({...}) and spread {...scrub.svgProps} onto <svg>.",
    });
  }
}

export function checkInteractiveSvgA11y(
  file: ScannedFile,
  tag: ParsedTag,
  violations: DesignViolation[]
): void {
  if (!hasFocusableTabIndex(tag)) {
    violations.push({
      ruleId: "DESIGN-CHART-KEYBOARD",
      file: file.rel,
      line: tag.line,
      what: 'Interactive chart <svg> is not keyboard focusable (missing tabindex="0" or {...scrub.svgProps})',
      why: "Keyboard-only users cannot reach or scrub interactive SVG charts without a non-negative tabindex",
      fix: 'Spread {...scrub.svgProps} from createChartTouchScrub(...) onto <svg>, or add tabindex="0" with role="img".',
    });
  }
  if (!hasKeyboardHandler(tag)) {
    violations.push({
      ruleId: "DESIGN-CHART-KEYBOARD",
      file: file.rel,
      line: tag.line,
      what: "Interactive chart <svg> is missing keyboard scrubbing (onKeyDown or {...scrub.svgProps})",
      why: "Pointer-only chart scrubbing excludes keyboard users (WCAG 2.1.1)",
      fix: "Spread {...scrub.svgProps} (or bind onKeyDown={scrub.handlers.onKeyDown}) on the interactive <svg>.",
    });
  }
}

export function checkMissingChartLiveRegion(
  file: ScannedFile,
  tags: readonly ParsedTag[],
  firstInteractiveSvgLine: number | null,
  violations: DesignViolation[]
): void {
  if (firstInteractiveSvgLine === null || fileHasLiveRegion(tags)) return;
  violations.push({
    ruleId: "DESIGN-CHART-LIVE-REGION",
    file: file.rel,
    line: firstInteractiveSvgLine,
    what: 'Interactive chart file is missing a screen-reader live region (<ChartLiveRegion> or aria-live="polite")',
    why: "Screen-reader users cannot hear scrubbed data point values without a live region announcement",
    fix: 'Render <ChartLiveRegion text={...} /> from @apadgett/design/solid (or an element with aria-live="polite") alongside the chart.',
  });
}
