import { lineNumberAt, stripCommentsPreserveLines } from "./fs-utils";

export interface ParsedAttr {
  readonly name: string;
  readonly kind: "string" | "expr" | "boolean" | "spread";
  readonly value: string;
  readonly valueStart: number;
  readonly valueEnd: number;
}

export interface ParsedTag {
  readonly kind: "open" | "close";
  readonly tagName: string;
  readonly selfClosing: boolean;
  readonly ownAttrs: readonly ParsedAttr[];
  readonly index: number;
  readonly endIndex: number;
  readonly line: number;
}

function advanceQuoted(src: string, start: number, quote: string, limit: number): number {
  let i = start + 1;
  while (i < limit) {
    const ch = src[i]!;
    if (ch === "\\") {
      i += 2;
      continue;
    }
    if (quote === "`" && ch === "$" && src[i + 1] === "{") {
      i = advanceBraced(src, i + 1, limit);
      continue;
    }
    if (ch === quote) return i + 1;
    i += 1;
  }
  return limit;
}

function advanceBraced(src: string, start: number, limit: number): number {
  let i = start + 1;
  let depth = 1;
  while (i < limit && depth > 0) {
    const ch = src[i]!;
    if (ch === '"' || ch === "'" || ch === "`") {
      i = advanceQuoted(src, i, ch, limit);
      continue;
    }
    if (ch === "{") depth += 1;
    else if (ch === "}") depth -= 1;
    i += 1;
  }
  return i;
}

function scanTagEnd(src: string, start: number, limit: number): number {
  let i = start;
  while (i < limit) {
    const ch = src[i]!;
    if (ch === '"' || ch === "'" || ch === "`") {
      i = advanceQuoted(src, i, ch, limit);
      continue;
    }
    if (ch === "{") {
      i = advanceBraced(src, i, limit);
      continue;
    }
    if (ch === ">") return i;
    i += 1;
  }
  return -1;
}

function readAttrValue(
  src: string,
  pos: number,
  limit: number
): { kind: "string" | "expr"; value: string; valueStart: number; valueEnd: number; next: number } {
  const ch = src[pos];
  if (ch === '"' || ch === "'") {
    const end = advanceQuoted(src, pos, ch, limit);
    const vStart = pos + 1;
    const vEnd = Math.max(vStart, end - 1);
    return {
      kind: "string",
      value: src.slice(vStart, vEnd),
      valueStart: vStart,
      valueEnd: vEnd,
      next: end,
    };
  }
  if (ch === "{") {
    const end = advanceBraced(src, pos, limit);
    const vStart = pos + 1;
    const vEnd = Math.max(vStart, end - 1);
    return {
      kind: "expr",
      value: src.slice(vStart, vEnd),
      valueStart: vStart,
      valueEnd: vEnd,
      next: end,
    };
  }
  let end = pos;
  while (end < limit && !/[\s/>]/.test(src[end]!)) end += 1;
  return { kind: "string", value: src.slice(pos, end), valueStart: pos, valueEnd: end, next: end };
}

function skipWs(src: string, pos: number, end: number): number {
  let i = pos;
  while (i < end && /\s/.test(src[i]!)) i += 1;
  return i;
}

function readSingleAttr(
  src: string,
  pos: number,
  end: number
): { attr: ParsedAttr | null; next: number } {
  if (src[pos] === "/") return { attr: null, next: pos + 1 };
  if (src[pos] === "{") {
    const close = advanceBraced(src, pos, end);
    const vStart = pos + 1;
    const vEnd = Math.max(vStart, close - 1);
    return {
      attr: {
        name: "",
        kind: "spread",
        value: src.slice(vStart, vEnd).trim(),
        valueStart: vStart,
        valueEnd: vEnd,
      },
      next: close,
    };
  }

  let i = pos;
  while (i < end && /[A-Za-z0-9_.:-]/.test(src[i]!)) i += 1;
  if (i === pos) return { attr: null, next: pos + 1 };
  const name = src.slice(pos, i);
  i = skipWs(src, i, end);
  if (i >= end || src[i] !== "=") {
    return { attr: { name, kind: "boolean", value: "", valueStart: i, valueEnd: i }, next: i };
  }
  const valStart = skipWs(src, i + 1, end);
  const parsed = readAttrValue(src, valStart, end);
  return {
    attr: {
      name,
      kind: parsed.kind,
      value: parsed.value,
      valueStart: parsed.valueStart,
      valueEnd: parsed.valueEnd,
    },
    next: parsed.next,
  };
}

function parseTopLevelAttrs(src: string, start: number, end: number): ParsedAttr[] {
  const attrs: ParsedAttr[] = [];
  let i = skipWs(src, start, end);
  while (i < end) {
    const { attr, next } = readSingleAttr(src, i, end);
    if (attr) attrs.push(attr);
    i = skipWs(src, next, end);
  }
  return attrs;
}

function tryReadCloseTag(clean: string, i: number, limit: number): ParsedTag | null {
  const closeMatch = /^<\/([A-Za-z][A-Za-z0-9._-]*)\s*>/.exec(clean.slice(i, limit));
  if (!closeMatch) return null;
  return {
    kind: "close",
    tagName: closeMatch[1]!,
    selfClosing: false,
    ownAttrs: [],
    index: i,
    endIndex: i + closeMatch[0].length,
    line: lineNumberAt(clean, i),
  };
}

function isTypeScriptGenericSyntax(rawInner: string): boolean {
  if (/^\s*(?:extends\b|=|,)/.test(rawInner)) return true;
  return false;
}

function tryReadOpenTag(clean: string, i: number, limit: number): ParsedTag | null {
  const prevChar = i > 0 ? clean[i - 1]! : "";
  if (/[A-Za-z0-9_$]/.test(prevChar)) return null;

  const openMatch = /^<([A-Za-z][A-Za-z0-9._-]*)(?=[\s/>])/.exec(clean.slice(i, limit));
  if (!openMatch) return null;

  const attrStart = i + openMatch[0].length;
  const tagEnd = scanTagEnd(clean, attrStart, limit);
  if (tagEnd === -1) return null;

  const rawInner = clean.slice(attrStart, tagEnd);
  if (isTypeScriptGenericSyntax(rawInner)) return null;

  const trimmedEnd = rawInner.trimEnd();
  const selfClosing = trimmedEnd.endsWith("/");
  const attrLimit = selfClosing ? attrStart + trimmedEnd.length - 1 : tagEnd;
  const ownAttrs = parseTopLevelAttrs(clean, attrStart, attrLimit);

  return {
    kind: "open",
    tagName: openMatch[1]!,
    selfClosing,
    ownAttrs,
    index: i,
    endIndex: tagEnd + 1,
    line: lineNumberAt(clean, i),
  };
}

function scanTagsInRange(clean: string, start: number, limit: number, out: ParsedTag[]): void {
  let i = start;
  while (i < limit) {
    const lt = clean.indexOf("<", i);
    if (lt === -1 || lt >= limit) break;
    i = lt;

    const tag =
      clean[i + 1] === "/" ? tryReadCloseTag(clean, i, limit) : tryReadOpenTag(clean, i, limit);
    if (!tag) {
      i += 1;
      continue;
    }

    out.push(tag);
    if (tag.kind === "open") {
      for (const attr of tag.ownAttrs) {
        if (attr.kind === "expr" && attr.value.includes("<")) {
          scanTagsInRange(clean, attr.valueStart, attr.valueEnd, out);
        }
      }
    }
    i = tag.endIndex;
  }
}

/**
 * Brace- and quote-aware scanner for HTML/JSX/Astro tags that isolates each tag's
 * own top-level attributes and recursively scans JSX inside braced `{...}` props.
 */
export function scanTags(source: string): ParsedTag[] {
  const clean = stripCommentsPreserveLines(source);
  const out: ParsedTag[] = [];
  scanTagsInRange(clean, 0, clean.length, out);
  return out;
}

export function getOwnAttr(tag: ParsedTag, name: string): ParsedAttr | undefined {
  return tag.ownAttrs.find((a) => a.name === name);
}

export function hasOwnAttr(tag: ParsedTag, name: string): boolean {
  return tag.ownAttrs.some((a) => a.name === name);
}

export function extractClassAttr(tag: ParsedTag): string {
  const attr = tag.ownAttrs.find((a) => a.name === "class" || a.name === "className");
  return attr ? attr.value : "";
}

export function isTruthyBoolAttr(tag: ParsedTag, name: string): boolean {
  const attr = getOwnAttr(tag, name);
  if (!attr) return false;
  if (attr.kind === "boolean") return true;
  return attr.kind === "expr" && attr.value.trim() === "true";
}

export function isFalsyBoolAttr(tag: ParsedTag, name: string): boolean {
  const attr = getOwnAttr(tag, name);
  return Boolean(attr && attr.kind === "expr" && attr.value.trim() === "false");
}
