/**
 * Static package catalog metadata included in generated `design-manifest.json`.
 */

export const ALL_ACCENTS = [
  "blue",
  "sage",
  "plum",
  "terracotta",
  "cerulean",
  "teal",
  "amber",
  "violet",
];

export const ALL_MINERAL_HUES = [...ALL_ACCENTS, "rose"];

export const APP_ACCENTS = {
  "apadgett-com": "blue",
  "personal-finance": "sage",
  "padgett-home": "plum",
  weather: "cerulean",
  macros: "terracotta",
};

export const CSS_EXPORTS = [
  "./tokens.css",
  "./accents.css",
  "./base.css",
  "./primitives.css",
  "./fonts.css",
  "./tailwind.css",
];

export const CSS_UTILITIES = [
  ".hero-card",
  ".surface-card",
  ".surface-card-interactive",
  ".tonal-panel",
  ".tonal-panel-interactive",
  ".tonal-tile",
  ".sanctuary-card",
  ".sanctuary-subcard",
  ".chart-card",
  ".reflection-card",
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
  ".pd-sheet-motion",
  ".no-print",
  ".num",
  ".font-display",
  ".pill",
];

export const SOLID_PRIMITIVES = {
  Button: { variants: ["primary", "secondary", "ghost", "danger"], sizes: ["sm", "md", "lg"] },
  Badge: { tones: ["neutral", "accent", ...ALL_MINERAL_HUES] },
  Card: {
    defaultVariant: "tonal",
    variants: ["tonal", "bordered"],
    modes: ["hero", "calm", "chart"],
  },
  CardButton: { semanticElement: "button", mobileMinTargetPx: 44 },
  CardLink: { semanticElement: "a", mobileMinTargetPx: 44 },
  Menu: { waiAria: "menu", keyboardNav: true, mobileMinTargetPx: 44 },
  SkipLink: { defaultHref: "#main-content", mobileMinTargetPx: 44 },
  SegmentedControl: { mobileMinTargetPx: 44 },
  Field: { controls: ["Input", "Select", "Textarea"], mobileMinFontPx: 16 },
  ProgressBar: { tones: ["accent", ...ALL_MINERAL_HUES] },
  EmptyState: { optional: ["icon", "description", "action"] },
  Skeleton: { variants: ["rect", "text", "circle"] },
  PageSkeleton: { defaultRows: 3 },
  Sheet: { dialogBased: true, swipeDismiss: true },
  ConfirmDialog: { dialogBased: true },
  ConfirmButton: { twoStep: true },
  ChartLiveRegion: { ariaLive: ["polite", "assertive"] },
  ThemeProvider: { modes: ["dark", "light", "system"] },
  ThemeSegmentedControl: { options: ["dark", "light", "system"] },
  ThemeToggleButton: { mobileMinTargetPx: 44 },
  ToastProvider: { variants: ["default", "info", "success", "error"], actions: true },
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
  solid: ["createChartWidth", "createChartTouchScrub", "ChartLiveRegion"],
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
  { id: "DESIGN-NO-UPPERCASE", check: "Zero uppercase eyebrow kickers" },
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
