import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  auditDesignCompliance,
  auditUiHygiene,
  computeContrastRatio,
  describeDesignCompliance,
  describeUiHygiene,
  formatDesignViolations,
  type VitestApi,
} from "../src/testing/index";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const canonicalThemeInit = fs.readFileSync(path.join(rootDir, "src/theme-init.js"), "utf8");

const tempDirs: string[] = [];

function createFixtureRepo(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pd-compliance-"));
  tempDirs.push(dir);
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, "utf8");
  }
  return dir;
}

const CLEAN_PACKAGE_JSON = JSON.stringify(
  {
    name: "fixture-app",
    dependencies: {
      "@apadgett/design": "github:padgett-andrew/padgett-design#v1.5.0",
    },
  },
  null,
  2
);

const CLEAN_LOCK_JSON = JSON.stringify(
  {
    name: "fixture-app",
    lockfileVersion: 3,
    packages: {
      "node_modules/@apadgett/design": {
        version: "1.5.0",
      },
    },
  },
  null,
  2
);

const CLEAN_APP_TSX = `
import { createSignal } from "solid-js";
import { Card, type CardProps, Input, Skeleton } from "@apadgett/design/solid";

export function CleanDashboard() {
  const [selected] = createSignal<CardProps | null>(null);
  const readInput = () => document.querySelector<HTMLInputElement>("input");
  void selected;
  void readInput;
  return (
    <main class="safe-pt safe-pb-bare bg-bg text-text">
      <Card>
        <h1 class="font-display text-2xl text-text">Overview</h1>
        <div class="tonal-tile p-4">
          <span class="bg-amber-soft text-amber-bright">Behind</span>
          <a href="#section">Jump</a>
        </div>
        <Skeleton class="h-12 w-full" />
        <span class="animate-spin motion-reduce:animate-none" />
        <input type="text" class="text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60" />
        <input type="checkbox" class="text-sm" />
        <button type="button" class="h-11 w-11 sm:h-9 sm:w-9 focus-visible:outline-none focus-visible:ring-2">Go</button>
        <button type="button" class="hidden sm:inline-flex h-8 w-8">Desktop Only</button>
      </Card>
      <Card tonal={false}>
        <div class="tonal-tile p-3">Borderless child inside bordered card</div>
        <button type="button" class="border border-border rounded-lg min-h-[44px] px-3">Action</button>
      </Card>
    </main>
  );
}
`;

const CLEAN_CHART_TSX = `
import { createUniqueId } from "solid-js";
import { ChartLiveRegion, createChartTouchScrub, createChartWidth } from "@apadgett/design/solid";

export function TrendChart() {
  const gradId = createUniqueId();
  const chart = createChartWidth(340);
  const scrub = createChartTouchScrub({ container: chart.element, count: 7, resolveIndex: () => 0 });
  return (
    <div ref={chart.ref}>
      <ChartLiveRegion text={scrub.hoverIdx() !== null ? String(scrub.hoverIdx()) : ""} />
      <svg viewBox={\`0 0 \${chart.width()} 200\`} class="touch-pan-y" {...scrub.svgProps}>
        <defs>
          <linearGradient id={gradId} />
        </defs>
        <text font-size="12" fill="var(--pd-color-chart-axis)">Mon</text>
      </svg>
    </div>
  );
}
`;

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// Self-dogfood describeDesignCompliance against padgett-design's own preview app!
describeDesignCompliance({
  rootDir,
  suiteName: "Self-dogfood: @apadgett/design preview/ compliance",
  sourceDirs: ["preview"],
  checkPackageSync: false,
  allowedHexFiles: ["preview/index.html"],
});

describe("@apadgett/design/testing — describeDesignCompliance & auditDesignCompliance", () => {
  it("passes cleanly on a compliant consumer fixture and registers Vitest test cases", () => {
    const dir = createFixtureRepo({
      "package.json": CLEAN_PACKAGE_JSON,
      "package-lock.json": CLEAN_LOCK_JSON,
      "public/theme-init.js": canonicalThemeInit,
      "src/App.tsx": CLEAN_APP_TSX,
      "src/charts/TrendChart.tsx": CLEAN_CHART_TSX,
      "src/charts/chart-utils.ts":
        'export { createChartTouchScrub, createChartWidth } from "@apadgett/design/solid";\n',
    });

    const result = auditDesignCompliance({
      rootDir: dir,
      themeInitPath: "public/theme-init.js",
    });
    expect(result.violations, formatDesignViolations(result.violations)).toEqual([]);

    // Exercise describeDesignCompliance via custom VitestApi harness
    const registered: string[] = [];
    const mockVitest: VitestApi = {
      describe: (_name, fn) => fn(),
      it: (testName, fn) => {
        registered.push(testName);
        fn();
      },
      expect: (actual, message) => ({
        toEqual: (expected) => {
          expect(actual, message).toEqual(expected);
        },
      }),
    };

    describeDesignCompliance({
      rootDir: dir,
      themeInitPath: "public/theme-init.js",
      vitest: mockVitest,
    });
    expect(registered.length).toBeGreaterThanOrEqual(10);
  });

  it("detects drifted theme-init.js and package.json/package-lock.json version mismatch", () => {
    const dir = createFixtureRepo({
      "package.json": CLEAN_PACKAGE_JSON,
      "package-lock.json": JSON.stringify({
        packages: { "node_modules/@apadgett/design": { version: "1.4.2" } },
      }),
      "public/theme-init.js": "// stale copy\n",
      "src/App.tsx": CLEAN_APP_TSX,
    });

    const result = auditDesignCompliance({
      rootDir: dir,
      themeInitPath: "public/theme-init.js",
    });
    expect(result.checks.themeInitSync?.map((v) => v.ruleId)).toEqual(["DESIGN-THEME-INIT-SYNC"]);
    expect(result.checks.packageSync?.map((v) => v.ruleId)).toEqual(["DESIGN-PACKAGE-SYNC"]);
    expect(formatDesignViolations(result.violations)).toContain("[DESIGN-THEME-INIT-SYNC]");
    expect(formatDesignViolations(result.violations)).toContain("[DESIGN-PACKAGE-SYNC]");
  });

  it("detects raw Tailwind palette colors and raw hex/rgba literals with allowlist & ratchet support", () => {
    const dir = createFixtureRepo({
      "src/BadColors.tsx": `
        export function Bad() {
          return (
            <div class="bg-zinc-900 text-slate-400 border-sky-500">
              <span fill="#1d4f7a" />
              <div data-c="rgba(20, 30, 40, 0.5)" />
            </div>
          );
        }
      `,
    });

    const strict = auditDesignCompliance({ rootDir: dir, checkPackageSync: false });
    expect(strict.checks.rawTailwindPalette?.length).toBe(3);
    expect(strict.checks.rawTailwindPalette?.[0]?.ruleId).toBe("DESIGN-RAW-PALETTE");
    expect(strict.checks.rawHexAndRgba?.length).toBe(2);
    expect(strict.checks.rawHexAndRgba?.[0]?.ruleId).toBe("DESIGN-RAW-HEX");

    // Ratchet & allowlist silence expected legacy files
    const ratcheted = auditDesignCompliance({
      rootDir: dir,
      checkPackageSync: false,
      allowedPaletteFiles: ["src/BadColors.tsx"],
      maxLegacyRawHex: 2,
    });
    expect(ratcheted.checks.rawTailwindPalette).toEqual([]);
    expect(ratcheted.checks.rawHexAndRgba).toEqual([]);
  });

  it("detects animate-pulse, unguarded animate-spin, un-ringed outline-none, sub-16px inputs, sub-44px buttons, and inline styles", () => {
    const dir = createFixtureRepo({
      "src/BadA11y.tsx": `
        export function BadA11y() {
          return (
            <div style={{ paddingTop: "var(--safe-top)" }}>
              <div class="animate-pulse h-10" />
              <span class="animate-spin h-4 w-4" />
              <a href="/home" class="focus-visible:outline-none">Home</a>
              <input type="text" class="text-sm px-2" />
              <Select class="text-xs"><option>A</option></Select>
              <button type="button" class="h-8 w-8">X</button>
            </div>
          );
        }
      `,
      "src/styles.ts": 'export const BAD_CLS = "focus:outline-none border";\n',
    });

    const result = auditDesignCompliance({ rootDir: dir, checkPackageSync: false });
    expect(result.checks.noAnimatePulse?.map((v) => v.ruleId)).toEqual(["DESIGN-NO-ANIMATE-PULSE"]);
    expect(result.checks.spinReducedMotion?.map((v) => v.ruleId)).toEqual([
      "DESIGN-SPIN-REDUCED-MOTION",
    ]);
    expect(result.checks.focusRingPairing?.map((v) => v.ruleId)).toEqual([
      "DESIGN-FOCUS-RING",
      "DESIGN-FOCUS-RING",
    ]);
    expect(result.checks.mobileInputFontSize?.map((v) => v.ruleId)).toEqual([
      "DESIGN-MOBILE-INPUT-FONT",
      "DESIGN-MOBILE-INPUT-FONT",
    ]);
    expect(result.checks.mobileTouchTargets?.map((v) => v.ruleId)).toEqual([
      "DESIGN-MOBILE-TOUCH-TARGET",
    ]);
    expect(result.checks.noInlineStyles?.map((v) => v.ruleId)).toEqual(["DESIGN-NO-INLINE-STYLE"]);

    // Verify ratchets and exemptions work cleanly
    const exempted = auditDesignCompliance({
      rootDir: dir,
      checkPackageSync: false,
      maxLegacyAnimatePulse: 1,
      allowedCompactButtons: ["src/BadA11y.tsx"],
      allowInlineStyleFiles: ["src/BadA11y.tsx"],
    });
    expect(exempted.checks.noAnimatePulse).toEqual([]);
    expect(exempted.checks.mobileTouchTargets).toEqual([]);
    expect(exempted.checks.noInlineStyles).toEqual([]);
  });

  it("detects chart touch-none, missing touch-pan-y, <12px SVG labels, static gradient IDs, and local chart-util copies", () => {
    const dir = createFixtureRepo({
      "src/charts/BadChart.tsx": `
        export function BadChart() {
          return (
            <div class="touch-none">
              <svg viewBox="0 0 600 240" onPointerDown={() => {}}>
                <defs>
                  <linearGradient id="static-grad" />
                </defs>
                <text font-size="10">Jan</text>
                <text class="text-[9px]">Feb</text>
              </svg>
            </div>
          );
        }
      `,
      "src/charts/chart-utils.ts": `
        export function createChartWidth() { return { width: () => 350 }; }
        export const createChartTouchScrub = () => ({});
      `,
    });

    const result = auditDesignCompliance({ rootDir: dir, checkPackageSync: false });
    const ruleIds = (result.checks.chartContracts ?? []).map((v) => v.ruleId);
    expect(ruleIds).toContain("DESIGN-CHART-TOUCH-ACTION");
    expect(ruleIds).toContain("DESIGN-CHART-FONT-SIZE");
    expect(ruleIds).toContain("DESIGN-CHART-UNIQUE-ID");
    expect(ruleIds).toContain("DESIGN-CHART-NO-LOCAL-UTILS");
    expect(ruleIds.filter((r) => r === "DESIGN-CHART-FONT-SIZE")).toHaveLength(2);
    expect(ruleIds.filter((r) => r === "DESIGN-CHART-NO-LOCAL-UTILS")).toHaveLength(2);
  });

  it("detects uppercase eyebrows, forbidden copy, and nested bordered containers (max-1 containment)", () => {
    const dir = createFixtureRepo({
      "src/Clutter.tsx": `
        export function Clutter() {
          return (
            <Card tonal={false}>
              <p class="uppercase tracking-wider">Eyebrow</p>
              <p>Welcome to Warm Midnight Sanctuary powered by AcmeVendor</p>
              <div class="border border-border rounded-xl p-3">Nested bordered box</div>
            </Card>
          );
        }
      `,
    });

    const result = auditDesignCompliance({
      rootDir: dir,
      checkPackageSync: false,
      forbiddenCopyPatterns: ["AcmeVendor"],
    });
    expect(result.checks.noUppercaseEyebrows?.map((v) => v.ruleId)).toEqual([
      "DESIGN-NO-UPPERCASE",
    ]);
    expect(result.checks.forbiddenCopy?.map((v) => v.ruleId)).toEqual([
      "DESIGN-FORBIDDEN-COPY",
      "DESIGN-FORBIDDEN-COPY",
    ]);
    expect(result.checks.maxOneContainment?.map((v) => v.ruleId)).toEqual([
      "DESIGN-MAX-CONTAINMENT",
    ]);

    const ratcheted = auditDesignCompliance({
      rootDir: dir,
      checkPackageSync: false,
      maxLegacyUppercase: 1,
      allowedNestedBorderFiles: ["src/Clutter.tsx"],
    });
    expect(ratcheted.checks.noUppercaseEyebrows).toEqual([]);
    expect(ratcheted.checks.maxOneContainment).toEqual([]);
  });

  it("handles nested JSX in braced props, data-class, https:// URLs, prose store numbers, hero={false}, and ancestor touch-pan-y", () => {
    const dir = createFixtureRepo({
      "src/NestedProps.tsx": `
        export function Legend(props: { active: boolean }) {
          return (
            <div data-class="uppercase">
              <p>Docs at https://example.com/guide</p>
              <Show
                when={props.active}
                fallback={
                  <div>
                    <span class="h-2 w-2" style={{ background: "red" }} />
                    <span class="h-2 w-2" style={{ color: "blue" }} />
                    <button type="button" class="h-8 w-8">X</button>
                  </div>
                }
              >
                <span>Active</span>
              </Show>
            </div>
          );
        }
      `,
      "src/Merchants.ts": `
        export const POOLS = [
          { merchant: "Trader Joe's", rawDescription: "TRADER JOES #114" },
          { merchant: "Whole Foods", rawDescription: "WHOLEFDS MKT #1024" },
          { merchant: "Dunkin'", rawDescription: "DUNKIN #351904" },
          { label: "Order #418" },
        ];
      `,
      "src/NonBorderedCard.tsx": `
        export function NonBordered() {
          return (
            <div>
              <Card hero={false} calm={false}>
                <div class="border border-border rounded-xl p-3">Single containment level</div>
              </Card>
            </div>
          );
        }
      `,
      "src/charts/WrappedChart.tsx": `
        import { ChartLiveRegion, createChartTouchScrub, createChartWidth } from "@apadgett/design/solid";
        export function WrappedChart() {
          const chart = createChartWidth(340);
          const scrub = createChartTouchScrub({ container: chart.element, count: 4, resolveIndex: () => 0 });
          return (
            <div ref={chart.ref} class="w-full touch-pan-y select-none">
              <ChartLiveRegion text="" />
              <Show when={true}>
                <svg viewBox={\`0 0 \${chart.width()} 200\`} class="block w-full" {...scrub.svgProps}>
                  <text font-size="12">Mon</text>
                </svg>
              </Show>
            </div>
          );
        }
      `,
      "src/charts/UnwrappedSpreadChart.tsx": `
        export function Unwrapped(props: { handlers: Record<string, unknown> }) {
          return (
            <div class="w-full">
              <div aria-live="polite" class="sr-only" />
              <svg viewBox="0 0 400 200" tabindex="0" class="block w-full" {...props.handlers} />
            </div>
          );
        }
      `,
    });

    const result = auditDesignCompliance({ rootDir: dir, checkPackageSync: false });

    // 1. Nested fallback spans are individually reported at their own lines (never on <Show>)
    const styleViolations = result.checks.noInlineStyles ?? [];
    expect(styleViolations).toHaveLength(2);
    expect(styleViolations.every((v) => v.what.includes("<span>"))).toBe(true);
    expect(styleViolations[0]?.line).toBe(10);
    expect(styleViolations[1]?.line).toBe(11);

    // Nested compact button inside fallback={} is also caught
    expect(result.checks.mobileTouchTargets?.map((v) => `${v.file}:${v.line}`)).toEqual([
      "src/NestedProps.tsx:12",
    ]);

    // data-class="uppercase" is NOT mistaken for class="uppercase"
    expect(result.checks.noUppercaseEyebrows).toEqual([]);

    // 2. Decimal store/reference numbers are NOT flagged as hex colors
    expect(result.checks.rawHexAndRgba).toEqual([]);

    // 3. <Card hero={false} calm={false}> is tonal, so single bordered child passes
    expect(result.checks.maxOneContainment).toEqual([]);

    // 4. Ancestor touch-pan-y satisfies wrapped chart, while unwrapped {...props.handlers} fails
    expect(result.checks.chartContracts?.map((v) => v.file)).toEqual([
      "src/charts/UnwrappedSpreadChart.tsx",
    ]);
  });

  it("enforces interactive chart tabindex, onKeyDown, createChartTouchScrub count, and aria-live with opt-out options", () => {
    const dir = createFixtureRepo({
      "src/charts/BrokenA11yChart.tsx": `
        import { createChartTouchScrub, createChartWidth } from "@apadgett/design/solid";
        export function BrokenA11yChart() {
          const chart = createChartWidth(340);
          const scrub = createChartTouchScrub({
            container: chart.element,
            resolveIndex: () => {
              const count = 4;
              return count - 1;
            },
          });
          return (
            <div ref={chart.ref}>
              <svg viewBox={\`0 0 \${chart.width()} 200\`} class="touch-pan-y" onPointerDown={scrub.handlers.onPointerDown}>
                <text font-size="12">Mon</text>
              </svg>
            </div>
          );
        }
      `,
      "src/charts/NegativeTabIndexChart.tsx": `
        export function NegativeTabIndexChart() {
          return (
            <div>
              <div aria-live="off" />
              <svg viewBox={\`0 0 \${340} 200\`} class="touch-pan-y" tabindex="-1" onPointerDown={() => {}} onKeyDown={() => {}} />
            </div>
          );
        }
      `,
      "src/charts/ManualAccessibleChart.tsx": `
        export function ManualAccessibleChart() {
          return (
            <div>
              <div role="status" aria-live="polite" class="sr-only" />
              <svg viewBox={\`0 0 \${340} 200\`} class="touch-pan-y" tabIndex={0} onPointerDown={() => {}} onKeyDown={() => {}} />
            </div>
          );
        }
      `,
    });

    const strict = auditDesignCompliance({ rootDir: dir, checkPackageSync: false });
    const violations = strict.checks.chartContracts ?? [];

    // ManualAccessibleChart passes cleanly
    expect(violations.some((v) => v.file === "src/charts/ManualAccessibleChart.tsx")).toBe(false);

    // BrokenA11yChart flags missing tabindex, missing onKeyDown, missing count, and missing live region
    const broken = violations.filter((v) => v.file === "src/charts/BrokenA11yChart.tsx");
    expect(broken.filter((v) => v.ruleId === "DESIGN-CHART-KEYBOARD")).toHaveLength(3);
    expect(broken.filter((v) => v.ruleId === "DESIGN-CHART-LIVE-REGION")).toHaveLength(1);

    // NegativeTabIndexChart rejects tabindex="-1" and aria-live="off"
    const neg = violations.filter((v) => v.file === "src/charts/NegativeTabIndexChart.tsx");
    expect(neg.map((v) => v.ruleId)).toEqual(["DESIGN-CHART-KEYBOARD", "DESIGN-CHART-LIVE-REGION"]);

    // allowedChartA11yFiles exempts named files cleanly
    const exempted = auditDesignCompliance({
      rootDir: dir,
      checkPackageSync: false,
      allowedChartA11yFiles: [
        "src/charts/BrokenA11yChart.tsx",
        "src/charts/NegativeTabIndexChart.tsx",
      ],
    });
    expect(exempted.checks.chartContracts).toEqual([]);

    // checkChartA11y: false disables interactive chart a11y checks while keeping touch/font checks active
    const disabled = auditDesignCompliance({
      rootDir: dir,
      checkPackageSync: false,
      checkChartA11y: false,
    });
    expect(disabled.checks.chartContracts).toEqual([]);
  });
});

describe("@apadgett/design/testing — brand-agnostic describeUiHygiene & WCAG contrast", () => {
  it("allows custom brand palettes while enforcing a11y, mobile ergonomics, CSP, and custom WCAG contrast", () => {
    const cleanBrandDir = createFixtureRepo({
      "src/Hero.astro": `
        <section class="bg-[#faf8f4] text-[#14213d]">
          <span class="animate-spin motion-reduce:animate-none"></span>
          <input type="email" class="text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2" />
          <button type="button" class="min-h-[44px] px-4">Join Choir</button>
        </section>
      `,
    });

    const cleanResult = auditUiHygiene({
      rootDir: cleanBrandDir,
      contrastPairs: [
        { name: "Navy ink on Ivory canvas", fg: "#14213d", bg: "#faf8f4" },
        { name: "Deep Copper on Ivory canvas", fg: "#8f4222", bg: "#faf8f4" },
      ],
    });
    expect(cleanResult.violations, formatDesignViolations(cleanResult.violations)).toEqual([]);
    expect(computeContrastRatio("#14213d", "#faf8f4")).toBeGreaterThan(14);

    // Exercise describeUiHygiene registration via mock harness
    const testsRun: string[] = [];
    describeUiHygiene({
      rootDir: cleanBrandDir,
      contrastPairs: [{ name: "Navy on Ivory", fg: "#14213d", bg: "#faf8f4" }],
      vitest: {
        describe: (_n, fn) => fn(),
        it: (n, fn) => {
          testsRun.push(n);
          fn();
        },
        expect: (actual, msg) => ({
          toEqual: (expected) => expect(actual, msg).toEqual(expected),
        }),
      },
    });
    expect(testsRun).toHaveLength(5);

    // Failing custom-brand fixture catches hygiene + contrast regressions
    const badBrandDir = createFixtureRepo({
      "src/Broken.tsx": `
        export function Broken() {
          return (
            <div style="background: radial-gradient(#fff, #000)">
              <span class="animate-spin" />
              <button type="button" class="h-8 w-8 focus:outline-none">Dir</button>
              <input type="text" class="text-xs" />
            </div>
          );
        }
      `,
    });

    const badResult = auditUiHygiene({
      rootDir: badBrandDir,
      contrastPairs: [{ name: "Low-contrast pale gold on white", fg: "#d8c38a", bg: "#ffffff" }],
    });
    expect(badResult.checks.spinReducedMotion?.map((v) => v.ruleId)).toEqual([
      "DESIGN-SPIN-REDUCED-MOTION",
    ]);
    expect(badResult.checks.focusRingPairing?.map((v) => v.ruleId)).toEqual(["DESIGN-FOCUS-RING"]);
    expect(badResult.checks.mobileInputFontSize?.map((v) => v.ruleId)).toEqual([
      "DESIGN-MOBILE-INPUT-FONT",
    ]);
    expect(badResult.checks.mobileTouchTargets?.map((v) => v.ruleId)).toEqual([
      "DESIGN-MOBILE-TOUCH-TARGET",
    ]);
    expect(badResult.checks.noInlineStyles?.map((v) => v.ruleId)).toEqual([
      "DESIGN-NO-INLINE-STYLE",
    ]);
    expect(badResult.checks.wcagContrast?.map((v) => v.ruleId)).toEqual(["DESIGN-WCAG-CONTRAST"]);
  });
});
