/**
 * Static package catalog metadata included in generated `design-manifest.json`.
 */
import { ALL_ACCENTS, ALL_MINERAL_HUES, APP_ACCENTS } from "../src/tokens.source.ts";

export { ALL_ACCENTS, ALL_MINERAL_HUES, APP_ACCENTS };

export const CSS_EXPORTS = [
  "./all.css",
  "./tokens.css",
  "./accents.css",
  "./base.css",
  "./primitives.css",
  "./fonts.css",
  "./tailwind.css",
];

export const CSS_UTILITIES = [
  ".surface-hero",
  ".hero-card",
  ".surface-panel",
  ".surface-panel-bordered",
  ".surface-panel-interactive",
  ".surface-card",
  ".surface-card-interactive",
  ".tonal-panel",
  ".tonal-panel-interactive",
  ".chart-card",
  ".surface-tile",
  ".tonal-tile",
  ".glass-nav",
  ".scroll-strip",
  ".bleed-mobile",
  ".safe-pt",
  ".safe-pb",
  ".safe-pb-bare",
  ".skeleton",
  ".skeleton-text",
  ".skeleton-circle",
  ".btn-primary",
  ".btn-secondary",
  ".ambient-glow",
  ".animate-fade-slide-in",
  ".animate-toast-in",
  ".animate-toast-out",
  ".pd-sheet-motion",
  ".no-print",
  ".num",
  ".font-display",
  ".label-micro",
  ".pill",
];

export const SOLID_PRIMITIVES = {
  Button: { variants: ["primary", "secondary", "ghost", "danger"], sizes: ["sm", "md", "lg"] },
  IconButton: {
    variants: ["primary", "secondary", "ghost", "danger"],
    sizes: ["sm", "md", "lg"],
    shapes: ["square", "circle"],
    mobileMinTargetPx: 44,
  },
  Badge: { tones: ["neutral", "accent", ...ALL_MINERAL_HUES] },
  Card: {
    defaultVariant: "tonal",
    variants: ["tonal", "bordered"],
    modes: ["hero", "calm", "chart"],
  },
  CardButton: { semanticElement: "button", mobileMinTargetPx: 44 },
  CardLink: { semanticElement: "a", mobileMinTargetPx: 44 },
  MetricTile: { tabularNums: true, deltaTones: ["positive", "negative", "neutral", "accent"] },
  Menu: {
    waiAria: "menu",
    portal: true,
    checkboxItems: true,
    keyboardNav: true,
    mobileMinTargetPx: 44,
  },
  SkipLink: { defaultHref: "#main-content", mobileMinTargetPx: 44 },
  SegmentedControl: { waiAria: "radiogroup", slidingThumb: true, mobileMinTargetPx: 44 },
  Tabs: { waiAria: "tablist", variants: ["underline", "pill"], mobileMinTargetPx: 44 },
  Disclosure: { collapsible: true, mobileMinTargetPx: 44 },
  Tooltip: { waiAria: "tooltip", portal: true },
  Field: { controls: ["Input", "Select", "Textarea"], mobileMinFontPx: 16 },
  Checkbox: { indeterminate: true, mobileMinTargetPx: 44 },
  Switch: { waiAria: "switch", mobileMinTargetPx: 44 },
  Slider: { rangeInput: true, mobileMinTargetPx: 44 },
  ProgressBar: { tones: ["accent", ...ALL_MINERAL_HUES], animation: "css-scaleX" },
  EmptyState: { optional: ["icon", "description", "action"] },
  Skeleton: { variants: ["rect", "text", "circle"] },
  PageSkeleton: { defaultRows: 3 },
  Sheet: { dialogBased: true, swipeDismiss: true, startingStyleMotion: true },
  ConfirmDialog: { dialogBased: true },
  ConfirmButton: { twoStep: true },
  ChartLiveRegion: { ariaLive: ["polite", "assertive"] },
  ThemeProvider: { modes: ["dark", "light", "system"], hydrationSafe: true },
  ThemeSegmentedControl: { options: ["dark", "light", "system"] },
  ThemeToggleButton: { mobileMinTargetPx: 44 },
  ToastProvider: {
    variants: ["default", "info", "success", "error"],
    actions: true,
    dragFollow: true,
    exitMotion: true,
  },
};

export const CHART_HELPERS = {
  frameworkAgnostic: [
    "classifyTouchScrubAxis",
    "computeXTickIndices",
    "formatChartTick",
    "computeChartLeftPad",
    "buildChartLinePath",
    "buildChartAreaPath",
    "buildChartBandPath",
    "buildAreaFadeStops",
  ],
  swipe: [
    "createIdleSwipeState",
    "startSwipe",
    "computeInstantVelocity",
    "moveSwipe",
    "endSwipe",
    "cancelSwipe",
    "isInteractiveTouchTarget",
    "isMobileViewport",
  ],
  solid: [
    "createChartWidth",
    "createChartTouchScrub",
    "ChartLiveRegion",
    "ChartFrame",
    "ChartHeader",
    "ChartPlot",
    "ChartGrid",
    "ChartSeries",
    "ChartBand",
    "ChartCrosshair",
  ],
  tokens: [
    "SANCTUARY_TOKENS",
    "THEME_META_COLORS",
    "IOS_STATUS_BAR_STYLES",
    "getChartTheme",
    "createThemeInitScript",
  ],
};

export const TESTING_SUITES = [
  "describeDesignCompliance",
  "describeUiHygiene",
  "describeAccentContrastMatrix",
];

export const COMPLIANCE_RULES = [
  { id: "DESIGN-THEME-INIT-SYNC", check: "theme-init.js byte-synced with @apadgett/design" },
  {
    id: "DESIGN-PACKAGE-SYNC",
    check: "package.json and package-lock.json @apadgett/design version parity",
  },
  { id: "DESIGN-RAW-PALETTE", check: "No raw Tailwind numbered palette classes" },
  {
    id: "DESIGN-RAW-HEX",
    check: "No raw hex or rgb/rgba/hsl/oklch literals in UI source files",
  },
  {
    id: "DESIGN-NO-ANIMATE-PULSE",
    check: "Use <Skeleton> instead of hand-rolled animate-pulse",
  },
  {
    id: "DESIGN-SPIN-REDUCED-MOTION",
    check: "Pair animate-spin with motion-reduce:animate-none",
  },
  {
    id: "DESIGN-FOCUS-RING",
    check: "Pair outline-none/outline-hidden/outline-0 with a visible ring-* focus indicator",
  },
  { id: "DESIGN-MOBILE-INPUT-FONT", check: "Mobile form controls must be >= 16px (text-base)" },
  {
    id: "DESIGN-MOBILE-TOUCH-TARGET",
    check: "Mobile interactive controls must not set explicit sub-44px dimensions",
  },
  { id: "DESIGN-CHART-TOUCH-ACTION", check: "Charts use touch-pan-y and never touch-none" },
  {
    id: "DESIGN-CHART-KEYBOARD",
    check:
      "Interactive SVG charts must be keyboard focusable (tabindex/svgProps), bind onKeyDown, and pass count to createChartTouchScrub",
  },
  {
    id: "DESIGN-CHART-LIVE-REGION",
    check:
      "Interactive chart files must include a screen-reader live region (<ChartLiveRegion> or aria-live)",
  },
  {
    id: "DESIGN-CHART-RESPONSIVE-VIEWBOX",
    check:
      "SVG charts containing <text> must measure container width instead of using a static desktop viewBox",
  },
  { id: "DESIGN-CHART-FONT-SIZE", check: "SVG chart <text> labels must be >= 12px" },
  {
    id: "DESIGN-CHART-UNIQUE-ID",
    check:
      "SVG <defs> IDs (gradients, clipPaths, masks, patterns, filters, markers) require createUniqueId()/useId()",
  },
  {
    id: "DESIGN-CHART-NO-LOCAL-UTILS",
    check: "Import chart hooks and helpers from @apadgett/design instead of copying locally",
  },
  {
    id: "DESIGN-NO-INLINE-STYLE",
    check: "Zero inline style= attributes for strict CSP compliance",
  },
  {
    id: "DESIGN-FORBIDDEN-COPY",
    check: "Zero internal theme codenames or forbidden meta-copy in UI",
  },
  {
    id: "DESIGN-MAX-CONTAINMENT",
    check: "Max 1 bordered containment level (no bordered box inside bordered card)",
  },
  {
    id: "DESIGN-WCAG-CONTRAST",
    check: "WCAG 2.1 AA contrast (>= 4.5:1) on declared color pairs",
  },
];
