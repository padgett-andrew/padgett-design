import { type AccentName, SANCTUARY_TOKENS } from "../tokens";
import type { ContrastPair, DesignViolation } from "./types";

export interface RgbaColor {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}

function parseAlpha(raw: string | undefined): number {
  if (raw === undefined) return 1;
  const trimmed = raw.trim();
  if (trimmed.endsWith("%")) {
    return Number.parseFloat(trimmed.slice(0, -1)) / 100;
  }
  return Number.parseFloat(trimmed);
}

function parseRgbChannel(raw: string): number {
  const trimmed = raw.trim();
  if (trimmed.endsWith("%")) {
    return (Number.parseFloat(trimmed.slice(0, -1)) / 100) * 255;
  }
  return Number.parseFloat(trimmed);
}

export function parseColor(value: string): RgbaColor {
  const raw = value.trim();
  const shortHex = /^#([0-9a-f]{3,4})$/i.exec(raw);
  if (shortHex) {
    const h = shortHex[1]!;
    return {
      r: Number.parseInt(h[0]! + h[0]!, 16),
      g: Number.parseInt(h[1]! + h[1]!, 16),
      b: Number.parseInt(h[2]! + h[2]!, 16),
      a: h.length === 4 ? Number.parseInt(h[3]! + h[3]!, 16) / 255 : 1,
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
  const commaRgba =
    /^rgba?\(\s*([0-9.]+%?)\s*,\s*([0-9.]+%?)\s*,\s*([0-9.]+%?)(?:\s*,\s*([0-9.]+%?))?\s*\)$/i.exec(
      raw
    );
  if (commaRgba) {
    return {
      r: parseRgbChannel(commaRgba[1]!),
      g: parseRgbChannel(commaRgba[2]!),
      b: parseRgbChannel(commaRgba[3]!),
      a: parseAlpha(commaRgba[4]),
    };
  }
  const spaceRgba =
    /^rgba?\(\s*([0-9.]+%?)\s+([0-9.]+%?)\s+([0-9.]+%?)(?:\s*\/\s*([0-9.]+%?))?\s*\)$/i.exec(raw);
  if (spaceRgba) {
    return {
      r: parseRgbChannel(spaceRgba[1]!),
      g: parseRgbChannel(spaceRgba[2]!),
      b: parseRgbChannel(spaceRgba[3]!),
      a: parseAlpha(spaceRgba[4]),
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

/**
 * Builds the canonical WCAG 2.1 AA contrast matrix for a signature `@apadgett/design`
 * accent across both Dark and Light themes, all 4 elevation tiers (`bg`,
 * `surface-sunken`, `surface-panel`, `surface-raised`) plus aux opaque surfaces,
 * and dual-role `solid` + `ink` mineral pairs.
 */
export function buildAccentContrastPairs(
  accent: AccentName,
  options?: {
    minRatio?: number | undefined;
    includeSoftPills?: boolean | undefined;
    extraPairs?: readonly ContrastPair[] | undefined;
  }
): ContrastPair[] {
  const minRatio = options?.minRatio ?? 4.5;
  const includeSoftPills = options?.includeSoftPills !== false;
  const pairs: ContrastPair[] = [];

  for (const mode of ["dark", "light"] as const) {
    const palette = SANCTUARY_TOKENS[mode];
    const sig = palette.minerals[accent];
    const rose = palette.minerals.rose;
    const surfaces: ReadonlyArray<readonly [string, string]> = [
      ["bg", palette.surfaces.bg],
      ["surface-sunken", palette.surfaces.surfaceSunken],
      ["surface-panel", palette.surfaces.surfacePanel],
      ["surface-calm", palette.surfaces.surfaceCalm],
      ["surface-raised", palette.surfaces.surfaceRaised],
      ["surface-sheet", palette.surfaces.surfaceSheet],
      ["surface-hover", palette.surfaces.surfaceHover],
    ];

    const fgTokens: ReadonlyArray<readonly [string, string]> = [
      ["text", palette.text.text],
      ["text-secondary", palette.text.textSecondary],
      ["muted", palette.text.muted],
      [`${accent}.ink`, sig.ink],
      [`${accent}.bright`, sig.bright],
      ["rose.ink", rose.ink],
    ];

    for (const [fgName, fgVal] of fgTokens) {
      for (const [surfName, surfVal] of surfaces) {
        pairs.push({
          name: `${mode}: ${fgName} on ${surfName}`,
          fg: fgVal,
          bg: surfVal,
          minRatio,
        });
      }
    }

    for (const [surfName, surfVal] of [
      ["bg", palette.surfaces.bg],
      ["surface-sunken", palette.surfaces.surfaceSunken],
      ["surface-panel", palette.surfaces.surfacePanel],
      ["surface-raised", palette.surfaces.surfaceRaised],
      ["surface-calm", palette.surfaces.surfaceCalm],
    ] as const) {
      pairs.push({
        name: `${mode}: chart-axis on ${surfName}`,
        fg: palette.chart.axis,
        bg: surfVal,
        minRatio,
      });
    }

    if (includeSoftPills) {
      for (const [surfName, surfVal] of surfaces) {
        pairs.push({
          name: `${mode}: ${accent}.bright on ${accent}.soft@${surfName}`,
          fg: sig.bright,
          bg: sig.soft,
          backdrop: surfVal,
          minRatio,
        });
        pairs.push({
          name: `${mode}: rose.bright on rose.soft@${surfName}`,
          fg: rose.bright,
          bg: rose.soft,
          backdrop: surfVal,
          minRatio,
        });
      }
    }

    pairs.push(
      {
        name: `${mode}: on-${accent}-solid on ${accent}.solid`,
        fg: sig.onSolid,
        bg: sig.solid,
        minRatio,
      },
      {
        name: `${mode}: on-${accent}-solid on ${accent}.solidHover`,
        fg: sig.onSolid,
        bg: sig.solidHover,
        minRatio,
      },
      {
        name: `${mode}: ${accent}.solid graphical contrast on bg`,
        fg: sig.solid,
        bg: palette.surfaces.bg,
        minRatio: 3.0,
      },
      {
        name: `${mode}: ${accent}.solid graphical contrast on surface-panel`,
        fg: sig.solid,
        bg: palette.surfaces.surfacePanel,
        minRatio: 3.0,
      },
      { name: `${mode}: on-${accent} on ${accent}.ink`, fg: sig.on, bg: sig.ink, minRatio },
      { name: `${mode}: on-${accent} on ${accent}.bright`, fg: sig.on, bg: sig.bright, minRatio },
      {
        name: `${mode}: on-danger-solid on rose.solid`,
        fg: rose.onSolid,
        bg: rose.solid,
        minRatio,
      },
      { name: `${mode}: on-danger on rose.ink`, fg: rose.on, bg: rose.ink, minRatio }
    );
  }

  if (options?.extraPairs) {
    pairs.push(...options.extraPairs);
  }
  return pairs;
}

export function checkAccentContrastMatrix(
  accent: AccentName,
  options?: {
    minRatio?: number | undefined;
    includeSoftPills?: boolean | undefined;
    extraPairs?: readonly ContrastPair[] | undefined;
  }
): DesignViolation[] {
  return checkContrastPairs(buildAccentContrastPairs(accent, options));
}
