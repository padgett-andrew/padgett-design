import type { AccentName, MineralHue } from "../../src/tokens";

export type FlagshipAccentId = "indigo" | "sage" | "cerulean" | "terracotta" | "plum";

export interface FlagshipAppSpec {
  readonly id: FlagshipAccentId;
  readonly mineralLabel: string;
  readonly appName: string;
  readonly domain: string;
  readonly hueDeg: number;
  readonly summary: string;
  readonly comparatorMetricLabel: string;
  readonly comparatorMetricValue: string;
  readonly comparatorDelta: string;
  readonly comparatorStatus: string;
  readonly comparatorProgressPct: number;
  readonly comparatorBand: readonly [number, number];
}

export const FLAGSHIP_APPS: readonly FlagshipAppSpec[] = [
  {
    id: "indigo",
    mineralLabel: "Editorial Indigo",
    appName: "Portfolio & Writing",
    domain: "apadgett.com",
    hueDeg: 229,
    summary: "Long-form technical essays, interactive studies, and studio showcase",
    comparatorMetricLabel: "Published essays",
    comparatorMetricValue: "14 studies",
    comparatorDelta: "+2.4 min avg read",
    comparatorStatus: "Live",
    comparatorProgressPct: 78,
    comparatorBand: [65, 88],
  },
  {
    id: "sage",
    mineralLabel: "Botanical Sage",
    appName: "Household Finance",
    domain: "finance.apadgett.com",
    hueDeg: 156,
    summary: "Two-partner cash flow, look-through allocation, and retirement modeling",
    comparatorMetricLabel: "Liquid reserve",
    comparatorMetricValue: "$142,850",
    comparatorDelta: "+$4,280 this month",
    comparatorStatus: "On track",
    comparatorProgressPct: 74,
    comparatorBand: [62, 84],
  },
  {
    id: "cerulean",
    mineralLabel: "Glacial Cerulean",
    appName: "Weather",
    domain: "weather.apadgett.com",
    hueDeg: 194,
    summary: "Ensemble forecast spread, discussion briefings, and layered radar",
    comparatorMetricLabel: "Minneapolis now",
    comparatorMetricValue: "64°F",
    comparatorDelta: "58° – 69° spread",
    comparatorStatus: "Clear",
    comparatorProgressPct: 64,
    comparatorBand: [52, 78],
  },
  {
    id: "terracotta",
    mineralLabel: "Warm Terracotta",
    appName: "Macros",
    domain: "macros.apadgett.com",
    hueDeg: 15,
    summary: "Flexible daily energy bands, hydration, and 21-day training trends",
    comparatorMetricLabel: "Daily energy",
    comparatorMetricValue: "2,310 kcal",
    comparatorDelta: "Inside ±10% band",
    comparatorStatus: "In band",
    comparatorProgressPct: 86,
    comparatorBand: [80, 96],
  },
  {
    id: "plum",
    mineralLabel: "Royal Plum",
    appName: "Decision Lab & Home",
    domain: "apadgett.com/projects/decision-lab",
    hueDeg: 315,
    summary: "Counterfactual policy simulations and self-hosted household launcher",
    comparatorMetricLabel: "Win prob edge",
    comparatorMetricValue: "+4.8%",
    comparatorDelta: "Go for 4th & 2",
    comparatorStatus: "Optimal",
    comparatorProgressPct: 68,
    comparatorBand: [55, 76],
  },
] as const;

export const CONTRAST_MINERALS: readonly {
  readonly id: MineralHue;
  readonly label: string;
}[] = [
  { id: "indigo", label: "Indigo" },
  { id: "sage", label: "Sage" },
  { id: "cerulean", label: "Cerulean" },
  { id: "terracotta", label: "Terracotta" },
  { id: "plum", label: "Plum" },
  { id: "teal", label: "Teal" },
  { id: "amber", label: "Amber" },
  { id: "violet", label: "Violet" },
  { id: "rose", label: "Rose" },
] as const;

export type ElevationTierId = "surfaceSunken" | "bg" | "surfacePanel" | "surfaceRaised";

export interface ElevationTierSpec {
  readonly id: ElevationTierId;
  readonly tokenName: string;
  readonly rank: number;
  readonly surfaceClass: string;
  readonly role: string;
  readonly usage: string;
  readonly borderToken: string;
  readonly shadowToken: string;
}

export const ELEVATION_TIERS: readonly ElevationTierSpec[] = [
  {
    id: "surfaceSunken",
    tokenName: "surface-sunken",
    rank: 1,
    surfaceClass: "bg-surface-sunken",
    role: "Recessed wells & tracks",
    usage: "Form field backgrounds, segmented control tracks, recessed inset gauges",
    borderToken: "border (hairline)",
    shadowToken: "none",
  },
  {
    id: "bg",
    tokenName: "bg",
    rank: 2,
    surfaceClass: "bg-bg",
    role: "Page canvas",
    usage: "Document backdrop and open negative space framing tonal panels",
    borderToken: "none",
    shadowToken: "none",
  },
  {
    id: "surfacePanel",
    tokenName: "surface-panel",
    rank: 3,
    surfaceClass: "bg-surface-panel",
    role: "Primary tonal panels",
    usage: "Default borderless cards, chart frames, and primary content sections",
    borderToken: "optional border",
    shadowToken: "shadow-card-sm",
  },
  {
    id: "surfaceRaised",
    tokenName: "surface-raised",
    rank: 4,
    surfaceClass: "bg-surface-raised shadow-raised ring-1 ring-border-strong",
    role: "Elevated interactive chrome",
    usage: "Active segmented pills, floating menus, toasts, tooltips, secondary buttons",
    borderToken: "border-strong",
    shadowToken: "shadow-raised",
  },
] as const;

export interface TypeScaleRow {
  readonly token: string;
  readonly role: string;
  readonly cssClass: string;
  readonly family: "Newsreader" | "Plus Jakarta Sans";
  readonly sample: string;
}

export const TYPE_SCALE_ROWS: readonly TypeScaleRow[] = [
  {
    token: "--pd-text-display",
    role: "Display",
    cssClass: "font-display specimen-type-display font-medium text-text",
    family: "Newsreader",
    sample: "Calibrated decisions, editorial calm.",
  },
  {
    token: "--pd-text-title",
    role: "Title",
    cssClass: "font-display specimen-type-title font-medium text-text",
    family: "Newsreader",
    sample: "Four monotonic tiers in both themes",
  },
  {
    token: "--pd-text-heading",
    role: "Heading",
    cssClass: "specimen-type-heading font-semibold text-text",
    family: "Plus Jakarta Sans",
    sample: "Household cash flow and look-through allocation",
  },
  {
    token: "--pd-text-body",
    role: "Body",
    cssClass: "specimen-type-body text-text-secondary",
    family: "Plus Jakarta Sans",
    sample:
      "Clear hierarchy lets complex data breathe without stacked card borders or decorative chrome.",
  },
  {
    token: "--pd-text-caption",
    role: "Caption",
    cssClass: "specimen-type-caption text-muted",
    family: "Plus Jakarta Sans",
    sample: "10th to 90th percentile spread across 122 ensemble members",
  },
  {
    token: "--pd-text-micro",
    role: "Micro",
    cssClass: "label-micro",
    family: "Plus Jakarta Sans",
    sample: "MSP · 44.98°N · USD / YR",
  },
] as const;

export const SPACING_SCALE_ROWS = [
  { token: "space-1", rem: "0.25rem", px: "4px", barClass: "specimen-space-1" },
  { token: "space-2", rem: "0.5rem", px: "8px", barClass: "specimen-space-2" },
  { token: "space-3", rem: "0.75rem", px: "12px", barClass: "specimen-space-3" },
  { token: "space-4", rem: "1rem", px: "16px", barClass: "specimen-space-4" },
  { token: "space-6", rem: "1.5rem", px: "24px", barClass: "specimen-space-6" },
  { token: "space-8", rem: "2rem", px: "32px", barClass: "specimen-space-8" },
  { token: "space-12", rem: "3rem", px: "48px", barClass: "specimen-space-12" },
] as const;

export const RADIUS_SCALE_ROWS = [
  {
    token: "radius-control",
    px: "10px",
    usage: "Buttons & inputs",
    cls: "rounded-[var(--pd-radius-control)]",
  },
  {
    token: "radius-tile",
    px: "12px",
    usage: "Inner tiles & menus",
    cls: "rounded-[var(--pd-radius-tile)]",
  },
  {
    token: "radius-card",
    px: "16px",
    usage: "Primary panels",
    cls: "rounded-[var(--pd-radius-card)]",
  },
  {
    token: "radius-hero",
    px: "20px",
    usage: "Hero frames",
    cls: "rounded-[var(--pd-radius-hero)]",
  },
  {
    token: "radius-pill",
    px: "9999px",
    usage: "Segmented & badges",
    cls: "rounded-[var(--pd-radius-pill)]",
  },
] as const;

export interface MotionTrackSpec {
  readonly id: "fast" | "base" | "slow" | "exit";
  readonly label: string;
  readonly durationToken: string;
  readonly durationValue: string;
  readonly easeToken: string;
  readonly usage: string;
}

export const MOTION_TRACKS: readonly MotionTrackSpec[] = [
  {
    id: "fast",
    label: "Micro hover & press",
    durationToken: "--pd-duration-fast",
    durationValue: "140ms",
    easeToken: "ease-out",
    usage: "Button state shifts, focus feedback, backdrop fade",
  },
  {
    id: "base",
    label: "Panel & thumb glide",
    durationToken: "--pd-duration-base",
    durationValue: "220ms",
    easeToken: "ease-out",
    usage: "Segmented thumb slide, sheet entrance, disclosure chevron",
  },
  {
    id: "slow",
    label: "Expressive spring",
    durationToken: "--pd-duration-slow",
    durationValue: "340ms",
    easeToken: "ease-spring",
    usage: "Emphasis transitions, celebratory threshold cues",
  },
  {
    id: "exit",
    label: "Crisp dismissal",
    durationToken: "--pd-duration-fast",
    durationValue: "140ms",
    easeToken: "ease-in",
    usage: "Toast exit, popover dismiss",
  },
] as const;

export type ChartDatasetId = "weather" | "finance" | "macros";

interface ChartDataPoint {
  readonly label: string;
  readonly low: number;
  readonly median: number;
  readonly high: number;
}

export interface ChartDatasetSpec {
  readonly id: ChartDatasetId;
  readonly label: string;
  readonly title: string;
  readonly ariaLabel: string;
  readonly summaryRange: string;
  readonly unit: string;
  readonly bandLabel: string;
  readonly yMin: number;
  readonly yMax: number;
  readonly yTicks: readonly number[];
  readonly points: readonly ChartDataPoint[];
  readonly formatValue: (v: number) => string;
}

export const CHART_DATASETS: Record<ChartDatasetId, ChartDatasetSpec> = {
  weather: {
    id: "weather",
    label: "Weather Ensemble",
    title: "Ensemble Temperature Trend",
    ariaLabel: "Open-canvas 1:1 responsive ensemble temperature trend chart",
    summaryRange: "44° – 68°F median",
    unit: "°",
    bandLabel: "10–90% spread",
    yMin: 36,
    yMax: 78,
    yTicks: [40, 50, 60, 70],
    formatValue: (v) => `${v}°F`,
    points: [
      { label: "6a", low: 40, median: 44, high: 48 },
      { label: "9a", low: 44, median: 49, high: 54 },
      { label: "12p", low: 52, median: 57, high: 62 },
      { label: "3p", low: 59, median: 65, high: 71 },
      { label: "6p", low: 61, median: 68, high: 74 },
      { label: "9p", low: 55, median: 61, high: 67 },
      { label: "12a", low: 48, median: 54, high: 60 },
      { label: "3a", low: 43, median: 49, high: 55 },
      { label: "6a +1", low: 41, median: 46, high: 52 },
      { label: "9a +1", low: 47, median: 53, high: 59 },
      { label: "12p +1", low: 55, median: 62, high: 68 },
      { label: "3p +1", low: 58, median: 66, high: 73 },
    ],
  },
  finance: {
    id: "finance",
    label: "Retirement Fan",
    title: "Simulated Portfolio Trajectory",
    ariaLabel: "Open-canvas 1:1 responsive retirement portfolio trajectory chart",
    summaryRange: "$1.8M – $3.4M median",
    unit: "M",
    bandLabel: "10–90% bootstrap",
    yMin: 1.0,
    yMax: 5.0,
    yTicks: [1.5, 2.5, 3.5, 4.5],
    formatValue: (v) => `$${v.toFixed(2)}M`,
    points: [
      { label: "Age 60", low: 1.8, median: 1.8, high: 1.8 },
      { label: "64", low: 1.72, median: 2.08, high: 2.48 },
      { label: "68", low: 1.66, median: 2.34, high: 3.12 },
      { label: "72", low: 1.62, median: 2.58, high: 3.68 },
      { label: "76", low: 1.54, median: 2.79, high: 4.12 },
      { label: "80", low: 1.48, median: 2.98, high: 4.44 },
      { label: "84", low: 1.41, median: 3.16, high: 4.68 },
      { label: "88", low: 1.32, median: 3.31, high: 4.82 },
      { label: "92", low: 1.24, median: 3.42, high: 4.91 },
    ],
  },
  macros: {
    id: "macros",
    label: "Energy Band",
    title: "21-Day Intake vs Target Band",
    ariaLabel: "Open-canvas 1:1 responsive daily calorie trend and target band chart",
    summaryRange: "2,210 – 2,420 kcal",
    unit: "",
    bandLabel: "±10% target band",
    yMin: 1850,
    yMax: 2750,
    yTicks: [2000, 2250, 2500, 2700],
    formatValue: (v) => `${Math.round(v).toLocaleString()} kcal`,
    points: [
      { label: "D1", low: 2115, median: 2290, high: 2585 },
      { label: "D3", low: 2115, median: 2380, high: 2585 },
      { label: "D5", low: 2115, median: 2210, high: 2585 },
      { label: "D7", low: 2115, median: 2495, high: 2585 },
      { label: "D9", low: 2115, median: 2330, high: 2585 },
      { label: "D11", low: 2115, median: 2260, high: 2585 },
      { label: "D13", low: 2115, median: 2420, high: 2585 },
      { label: "D15", low: 2115, median: 2310, high: 2585 },
      { label: "D17", low: 2115, median: 2365, high: 2585 },
      { label: "D19", low: 2115, median: 2285, high: 2585 },
      { label: "D21", low: 2115, median: 2340, high: 2585 },
    ],
  },
};

export function findFlagshipApp(accent: AccentName): FlagshipAppSpec {
  return FLAGSHIP_APPS.find((app) => app.id === accent) ?? FLAGSHIP_APPS[0]!;
}
