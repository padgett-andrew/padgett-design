import type { ContrastPair, DesignViolation } from "./types";

export interface RgbaColor {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}

export function parseColor(value: string): RgbaColor {
  const raw = value.trim();
  const shortHex = /^#([0-9a-f]{3})$/i.exec(raw);
  if (shortHex) {
    const h = shortHex[1]!;
    return {
      r: Number.parseInt(h[0]! + h[0]!, 16),
      g: Number.parseInt(h[1]! + h[1]!, 16),
      b: Number.parseInt(h[2]! + h[2]!, 16),
      a: 1,
    };
  }
  const hex6 = /^#([0-9a-f]{6})$/i.exec(raw);
  if (hex6) {
    const h = hex6[1]!;
    return {
      r: Number.parseInt(h.slice(0, 2), 16),
      g: Number.parseInt(h.slice(2, 4), 16),
      b: Number.parseInt(h.slice(4, 6), 16),
      a: 1,
    };
  }
  const hex8 = /^#([0-9a-f]{8})$/i.exec(raw);
  if (hex8) {
    const h = hex8[1]!;
    return {
      r: Number.parseInt(h.slice(0, 2), 16),
      g: Number.parseInt(h.slice(2, 4), 16),
      b: Number.parseInt(h.slice(4, 6), 16),
      a: Number.parseInt(h.slice(6, 8), 16) / 255,
    };
  }
  const rgbaMatch =
    /^rgba?\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)(?:\s*,\s*([0-9.]+))?\s*\)$/i.exec(raw);
  if (rgbaMatch) {
    return {
      r: Number.parseFloat(rgbaMatch[1]!),
      g: Number.parseFloat(rgbaMatch[2]!),
      b: Number.parseFloat(rgbaMatch[3]!),
      a: rgbaMatch[4] !== undefined ? Number.parseFloat(rgbaMatch[4]) : 1,
    };
  }
  throw new Error(`Unsupported color format: "${value}"`);
}

export function compositeOver(fg: RgbaColor, bg: RgbaColor): RgbaColor {
  if (bg.a < 1) {
    throw new Error(`Backdrop must be opaque (received alpha=${bg.a})`);
  }
  const a = fg.a;
  return {
    r: fg.r * a + bg.r * (1 - a),
    g: fg.g * a + bg.g * (1 - a),
    b: fg.b * a + bg.b * (1 - a),
    a: 1,
  };
}

function relativeLuminance(rgb: RgbaColor): number {
  const toLinear = (channel: number) => {
    const s = channel / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

/**
 * Computes WCAG 2.1 sRGB contrast ratio between foreground and background colors.
 * Supports translucent fg or bg when an opaque backdrop is supplied.
 */
export function computeContrastRatio(fg: string, bg: string, backdrop?: string): number {
  const parsedBg = parseColor(bg);
  const opaqueBg =
    parsedBg.a < 1
      ? compositeOver(parsedBg, backdrop ? parseColor(backdrop) : { r: 255, g: 255, b: 255, a: 1 })
      : parsedBg;
  const parsedFg = parseColor(fg);
  const opaqueFg = parsedFg.a < 1 ? compositeOver(parsedFg, opaqueBg) : parsedFg;

  const l1 = relativeLuminance(opaqueFg);
  const l2 = relativeLuminance(opaqueBg);
  const [bright, dark] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (bright + 0.05) / (dark + 0.05);
}

export function checkContrastPairs(pairs: readonly ContrastPair[]): DesignViolation[] {
  const violations: DesignViolation[] = [];
  for (const pair of pairs) {
    const minRatio = pair.minRatio ?? 4.5;
    const ratio = computeContrastRatio(pair.fg, pair.bg, pair.backdrop);
    if (ratio < minRatio) {
      violations.push({
        ruleId: "DESIGN-WCAG-CONTRAST",
        file: pair.name,
        what: `Contrast ratio ${ratio.toFixed(2)}:1 (${pair.fg} on ${pair.bg}) is below ${minRatio}:1`,
        why: "WCAG 2.1 AA requires >= 4.5:1 contrast for body text (3.0:1 for large text/UI icons)",
        fix: `Adjust ${pair.name} foreground (${pair.fg}) or background (${pair.bg}) until contrast >= ${minRatio}:1.`,
      });
    }
  }
  return violations;
}
