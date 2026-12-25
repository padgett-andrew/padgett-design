import { type MineralHue, SANCTUARY_TOKENS, type TokenThemeMode } from "../../src/tokens";

interface Rgba {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}

function parseColor(value: string): Rgba {
  const raw = value.trim();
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
  const rgba =
    /^rgba?\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)(?:\s*,\s*([0-9.]+))?\s*\)$/i.exec(raw);
  if (rgba) {
    return {
      r: Number.parseFloat(rgba[1]!),
      g: Number.parseFloat(rgba[2]!),
      b: Number.parseFloat(rgba[3]!),
      a: rgba[4] !== undefined ? Number.parseFloat(rgba[4]) : 1,
    };
  }
  return { r: 0, g: 0, b: 0, a: 1 };
}

function compositeOver(fg: Rgba, bg: Rgba): Rgba {
  const a = fg.a;
  return {
    r: fg.r * a + bg.r * (1 - a),
    g: fg.g * a + bg.g * (1 - a),
    b: fg.b * a + bg.b * (1 - a),
    a: 1,
  };
}

export function relativeLuminance(color: string): number {
  const rgb = parseColor(color);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

export function computeContrast(fg: string, bg: string, backdrop?: string): number {
  const parsedBg = parseColor(bg);
  const opaqueBg =
    parsedBg.a < 1
      ? compositeOver(parsedBg, backdrop ? parseColor(backdrop) : { r: 255, g: 255, b: 255, a: 1 })
      : parsedBg;
  const parsedFg = parseColor(fg);
  const opaqueFg = parsedFg.a < 1 ? compositeOver(parsedFg, opaqueBg) : parsedFg;

  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const l1 =
    0.2126 * toLinear(opaqueFg.r) + 0.7152 * toLinear(opaqueFg.g) + 0.0722 * toLinear(opaqueFg.b);
  const l2 =
    0.2126 * toLinear(opaqueBg.r) + 0.7152 * toLinear(opaqueBg.g) + 0.0722 * toLinear(opaqueBg.b);
  const [bright, dark] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (bright + 0.05) / (dark + 0.05);
}

export interface ContrastCheckRow {
  readonly id: string;
  readonly role: "ink" | "solid" | "soft";
  readonly label: string;
  readonly surfaceLabel: string;
  readonly fgHex: string;
  readonly bgHex: string;
  readonly ratio: number;
  readonly floor: number;
  readonly grade: "AAA" | "AA" | "UI AA" | "Fail";
  readonly previewBgClass: string;
  readonly previewFgClass: string;
}

function classifyGrade(ratio: number, floor: number): "AAA" | "AA" | "UI AA" | "Fail" {
  if (ratio < floor) return "Fail";
  if (floor <= 3.0) return "UI AA";
  return ratio >= 7.0 ? "AAA" : "AA";
}

const MINERAL_SWATCH_CLASSES: Record<
  MineralHue,
  {
    readonly inkText: string;
    readonly solidBg: string;
    readonly solidText: string;
    readonly onSolidText: string;
    readonly softBg: string;
    readonly brightText: string;
  }
> = {
  indigo: {
    inkText: "text-indigo-ink",
    solidBg: "bg-indigo-solid",
    solidText: "text-indigo-solid",
    onSolidText: "text-on-indigo-solid",
    softBg: "bg-indigo-soft",
    brightText: "text-indigo-bright",
  },
  blue: {
    inkText: "text-blue-ink",
    solidBg: "bg-blue-solid",
    solidText: "text-blue-solid",
    onSolidText: "text-on-blue-solid",
    softBg: "bg-blue-soft",
    brightText: "text-blue-bright",
  },
  sage: {
    inkText: "text-sage-ink",
    solidBg: "bg-sage-solid",
    solidText: "text-sage-solid",
    onSolidText: "text-on-sage-solid",
    softBg: "bg-sage-soft",
    brightText: "text-sage-bright",
  },
  cerulean: {
    inkText: "text-cerulean-ink",
    solidBg: "bg-cerulean-solid",
    solidText: "text-cerulean-solid",
    onSolidText: "text-on-cerulean-solid",
    softBg: "bg-cerulean-soft",
    brightText: "text-cerulean-bright",
  },
  terracotta: {
    inkText: "text-terracotta-ink",
    solidBg: "bg-terracotta-solid",
    solidText: "text-terracotta-solid",
    onSolidText: "text-on-terracotta-solid",
    softBg: "bg-terracotta-soft",
    brightText: "text-terracotta-bright",
  },
  plum: {
    inkText: "text-plum-ink",
    solidBg: "bg-plum-solid",
    solidText: "text-plum-solid",
    onSolidText: "text-on-plum-solid",
    softBg: "bg-plum-soft",
    brightText: "text-plum-bright",
  },
  teal: {
    inkText: "text-teal-ink",
    solidBg: "bg-teal-solid",
    solidText: "text-teal-solid",
    onSolidText: "text-on-teal-solid",
    softBg: "bg-teal-soft",
    brightText: "text-teal-bright",
  },
  amber: {
    inkText: "text-amber-ink",
    solidBg: "bg-amber-solid",
    solidText: "text-amber-solid",
    onSolidText: "text-on-amber-solid",
    softBg: "bg-amber-soft",
    brightText: "text-amber-bright",
  },
  violet: {
    inkText: "text-violet-ink",
    solidBg: "bg-violet-solid",
    solidText: "text-violet-solid",
    onSolidText: "text-on-violet-solid",
    softBg: "bg-violet-soft",
    brightText: "text-violet-bright",
  },
  rose: {
    inkText: "text-rose-ink",
    solidBg: "bg-rose-solid",
    solidText: "text-rose-solid",
    onSolidText: "text-on-danger-solid",
    softBg: "bg-rose-soft",
    brightText: "text-rose-bright",
  },
};

export function buildDualRoleContrastRows(
  mineral: MineralHue,
  mode: TokenThemeMode
): readonly ContrastCheckRow[] {
  const palette = SANCTUARY_TOKENS[mode];
  const m = palette.minerals[mineral];
  const cls = MINERAL_SWATCH_CLASSES[mineral];

  const fourSurfaces = [
    {
      id: "sunken",
      label: "surface-sunken",
      hex: palette.surfaces.surfaceSunken,
      cls: "bg-surface-sunken",
    },
    { id: "bg", label: "bg", hex: palette.surfaces.bg, cls: "bg-bg" },
    {
      id: "panel",
      label: "surface-panel",
      hex: palette.surfaces.surfacePanel,
      cls: "bg-surface-panel",
    },
    {
      id: "raised",
      label: "surface-raised",
      hex: palette.surfaces.surfaceRaised,
      cls: "bg-surface-raised",
    },
  ] as const;

  const rows: ContrastCheckRow[] = [];

  for (const surf of fourSurfaces) {
    const ratio = computeContrast(m.ink, surf.hex);
    rows.push({
      id: `${mode}-ink-${surf.id}`,
      role: "ink",
      label: `${mineral}-ink`,
      surfaceLabel: surf.label,
      fgHex: m.ink,
      bgHex: surf.hex,
      ratio,
      floor: 4.5,
      grade: classifyGrade(ratio, 4.5),
      previewBgClass: surf.cls,
      previewFgClass: cls.inkText,
    });
  }

  const onSolidRatio = computeContrast(m.onSolid, m.solid);
  rows.push({
    id: `${mode}-on-solid`,
    role: "solid",
    label: mineral === "rose" ? "on-danger-solid" : `on-${mineral}-solid`,
    surfaceLabel: `${mineral}-solid`,
    fgHex: m.onSolid,
    bgHex: m.solid,
    ratio: onSolidRatio,
    floor: 4.5,
    grade: classifyGrade(onSolidRatio, 4.5),
    previewBgClass: cls.solidBg,
    previewFgClass: cls.onSolidText,
  });

  const solidOnBgRatio = computeContrast(m.solid, palette.surfaces.bg);
  rows.push({
    id: `${mode}-solid-bg`,
    role: "solid",
    label: `${mineral}-solid UI`,
    surfaceLabel: "bg",
    fgHex: m.solid,
    bgHex: palette.surfaces.bg,
    ratio: solidOnBgRatio,
    floor: 3.0,
    grade: classifyGrade(solidOnBgRatio, 3.0),
    previewBgClass: "bg-bg",
    previewFgClass: cls.solidText,
  });

  const solidOnPanelRatio = computeContrast(m.solid, palette.surfaces.surfacePanel);
  rows.push({
    id: `${mode}-solid-panel`,
    role: "solid",
    label: `${mineral}-solid UI`,
    surfaceLabel: "surface-panel",
    fgHex: m.solid,
    bgHex: palette.surfaces.surfacePanel,
    ratio: solidOnPanelRatio,
    floor: 3.0,
    grade: classifyGrade(solidOnPanelRatio, 3.0),
    previewBgClass: "bg-surface-panel",
    previewFgClass: cls.solidText,
  });

  const softOnPanelRatio = computeContrast(m.bright, m.soft, palette.surfaces.surfacePanel);
  rows.push({
    id: `${mode}-soft-panel`,
    role: "soft",
    label: `${mineral}-bright`,
    surfaceLabel: `${mineral}-soft @ panel`,
    fgHex: m.bright,
    bgHex: palette.surfaces.surfacePanel,
    ratio: softOnPanelRatio,
    floor: 4.5,
    grade: classifyGrade(softOnPanelRatio, 4.5),
    previewBgClass: cls.softBg,
    previewFgClass: cls.brightText,
  });

  return rows;
}
