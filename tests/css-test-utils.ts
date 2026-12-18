import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compositeOver, parseColor, type RgbaColor } from "../src/testing/color-contrast";

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export interface CssBlock {
  selector: string;
  body: string;
}

export function readCss(relPath: string): string {
  return fs.readFileSync(path.join(REPO_ROOT, "src", "css", relPath), "utf8");
}

function stripCssComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

export function parseCssBlocks(css: string): CssBlock[] {
  const clean = stripCssComments(css);
  const blocks: CssBlock[] = [];
  let i = 0;

  while (i < clean.length) {
    while (i < clean.length && /\s/.test(clean[i]!)) i += 1;
    if (i >= clean.length) break;

    const start = i;
    while (i < clean.length && clean[i] !== "{" && clean[i] !== ";") i += 1;
    if (i >= clean.length) break;

    if (clean[i] === ";") {
      i += 1;
      continue;
    }

    const selector = clean.slice(start, i).replace(/\s+/g, " ").trim();
    i += 1;
    const bodyStart = i;
    let depth = 1;
    while (i < clean.length && depth > 0) {
      if (clean[i] === "{") depth += 1;
      else if (clean[i] === "}") depth -= 1;
      i += 1;
    }
    blocks.push({ selector, body: clean.slice(bodyStart, i - 1) });
  }

  return blocks;
}

export function parseDeclarations(body: string): Map<string, string> {
  const map = new Map<string, string>();
  const clean = stripCssComments(body);
  for (const part of clean.split(";")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const colonIdx = trimmed.indexOf(":");
    if (colonIdx === -1) continue;
    const prop = trimmed.slice(0, colonIdx).trim();
    const value = trimmed
      .slice(colonIdx + 1)
      .replace(/\s+/g, " ")
      .trim();
    if (prop && value) map.set(prop, value);
  }
  return map;
}

export function resolveCssToken(
  token: string,
  tokens: Map<string, string>,
  seen = new Set<string>()
): string {
  if (seen.has(token)) {
    throw new Error(`Circular CSS variable reference detected for ${token}`);
  }
  const raw = tokens.get(token);
  if (raw === undefined) {
    throw new Error(`Missing CSS token: ${token}`);
  }
  seen.add(token);
  const varMatch = /^var\(\s*(--[a-z0-9-]+)\s*\)$/i.exec(raw);
  return varMatch ? resolveCssToken(varMatch[1]!, tokens, seen) : raw;
}

export function toOpaqueRgb(value: string, backdrop?: RgbaColor): RgbaColor {
  const color = parseColor(value);
  if (color.a < 1) {
    if (!backdrop) {
      throw new Error(`Translucent color "${value}" requires an explicit backdrop`);
    }
    return compositeOver(color, backdrop);
  }
  return color;
}

function relativeLuminance(rgb: RgbaColor): number {
  const toLin = (v: number) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLin(rgb.r) + 0.7152 * toLin(rgb.g) + 0.0722 * toLin(rgb.b);
}

export function contrastRatio(fg: RgbaColor, bg: RgbaColor): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const [bright, dark] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (bright + 0.05) / (dark + 0.05);
}

function computeSelectorSpecificity(selector: string): [number, number, number] {
  const withoutWhere = selector.replace(/:where\([^)]*\)/g, "");
  let ids = 0;
  let classesAttrsPseudos = 0;
  let elements = 0;

  let rest = withoutWhere.replace(/#[\w-]+/g, () => {
    ids += 1;
    return "";
  });
  rest = rest.replace(/\[[^\]]+\]/g, () => {
    classesAttrsPseudos += 1;
    return "";
  });
  rest = rest.replace(/\.[\w-]+/g, () => {
    classesAttrsPseudos += 1;
    return "";
  });
  rest = rest.replace(/::[\w-]+/g, () => {
    elements += 1;
    return "";
  });
  rest = rest.replace(/:[\w-]+(?:\([^)]*\))?/g, () => {
    classesAttrsPseudos += 1;
    return "";
  });
  for (const token of rest.split(/[\s>+~]+/)) {
    const t = token.trim();
    if (t && t !== "*" && /^[a-z][\w-]*$/i.test(t)) elements += 1;
  }
  return [ids, classesAttrsPseudos, elements];
}

function compareSpecificity(a: [number, number, number], b: [number, number, number]): number {
  if (a[0] !== b[0]) return a[0] - b[0];
  if (a[1] !== b[1]) return a[1] - b[1];
  return a[2] - b[2];
}

function matchesHtmlElement(
  selector: string,
  state: { themeClass?: "dark" | "light"; accent?: string }
): boolean {
  const sel = selector.trim();
  if (/[\s>+~]/.test(sel)) return false;

  let rest = sel;
  const tagMatch = /^([a-z][\w-]*)/i.exec(rest);
  if (tagMatch) {
    if (tagMatch[1]!.toLowerCase() !== "html") return false;
    rest = rest.slice(tagMatch[0].length);
  }

  while (rest.length > 0) {
    if (rest.startsWith(":root")) {
      rest = rest.slice(":root".length);
      continue;
    }
    const classMatch = /^\.([\w-]+)/.exec(rest);
    if (classMatch) {
      if (classMatch[1] !== state.themeClass) return false;
      rest = rest.slice(classMatch[0].length);
      continue;
    }
    const attrEqMatch = /^\[data-accent="([^"]+)"\]/.exec(rest);
    if (attrEqMatch) {
      if (state.accent !== attrEqMatch[1]) return false;
      rest = rest.slice(attrEqMatch[0].length);
      continue;
    }
    if (rest.startsWith("[data-accent]")) {
      if (!state.accent) return false;
      rest = rest.slice("[data-accent]".length);
      continue;
    }
    return false;
  }

  return true;
}

export function resolveCascadedHtmlTokens(
  blocks: readonly CssBlock[],
  state: { themeClass?: "dark" | "light"; accent?: string }
): Map<string, string> {
  const winners = new Map<
    string,
    { value: string; spec: [number, number, number]; order: number }
  >();
  let order = 0;

  for (const block of blocks) {
    if (block.selector.startsWith("@")) continue;
    const decls = parseDeclarations(block.body);
    for (const rawSel of block.selector.split(",")) {
      const sel = rawSel.trim();
      order += 1;
      if (!matchesHtmlElement(sel, state)) continue;
      const spec = computeSelectorSpecificity(sel);
      for (const [prop, value] of decls) {
        const prev = winners.get(prop);
        if (
          !prev ||
          compareSpecificity(spec, prev.spec) > 0 ||
          (compareSpecificity(spec, prev.spec) === 0 && order >= prev.order)
        ) {
          winners.set(prop, { value, spec, order });
        }
      }
    }
  }

  const out = new Map<string, string>();
  for (const [prop, entry] of winners) out.set(prop, entry.value);
  return out;
}
