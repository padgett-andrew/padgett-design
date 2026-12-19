import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  auditDesignCompliance,
  checkAccentContrastMatrix,
  computeContrastRatio,
  describeAccentContrastMatrix,
  describeDesignCompliance,
  formatDesignViolations,
  parseColor,
  type VitestApi,
} from "../src/testing/index";
import { ALL_ACCENTS } from "../src/tokens";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tempDirs: string[] = [];

function createFixtureRepo(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pd-scanner-"));
  tempDirs.push(dir);
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, "utf8");
  }
  return dir;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// Self-dogfood @apadgett/design's own SolidJS 2 UI primitives!
describeDesignCompliance({
  rootDir,
  suiteName: "Self-dogfood: @apadgett/design src/solid/ compliance",
  sourceDirs: ["src/solid"],
  checkPackageSync: false,
  // src/solid/charts.ts IS the canonical source of createChartWidth/createChartTouchScrub
  ignorePaths: ["src/solid/charts.ts"],
});

// Self-dogfood describeAccentContrastMatrix across all 8 signature accents
for (const accent of ALL_ACCENTS) {
  describeAccentContrastMatrix(accent);
}

describe("@apadgett/design/testing — scanner hardening regressions", () => {
  it("strips comments cleanly across JSX apostrophes (Don't ... It's) and regex literals (/'/)", () => {
    const dir = createFixtureRepo({
      "src/Apostrophes.tsx": `
        export function Copy() {
          const singleQuoteRe = /'/g;
          void singleQuoteRe;
          return (
            <div>
              <p>Don't forget your notes.</p>
              {/* bg-zinc-900 #ff0000 animate-pulse Warm Midnight Sanctuary */}
              <button type="button" class="min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                <span class="animate-spin motion-reduce:animate-none" />
                Save
              </button>
              <p>It's ready whenever you're done.</p>
            </div>
          );
        }
      `,
    });

    const result = auditDesignCompliance({ rootDir: dir, checkPackageSync: false });
    expect(result.violations, formatDesignViolations(result.violations)).toEqual([]);
  });

  it("handles TypeScript generic arrow functions (<T extends string>) without misparsing as open JSX tags", () => {
    const dir = createFixtureRepo({
      "src/Generics.tsx": `
        export const identity = <T extends string>(value: T): T => value;
        export const pair = <K extends string, V = number>(k: K, v: V) => ({ k, v });
        export function View() {
          return (
            <Card>
              <div class="border border-border rounded-xl p-3">{identity("ok")}</div>
            </Card>
          );
        }
      `,
    });

    const result = auditDesignCompliance({ rootDir: dir, checkPackageSync: false });
    expect(result.violations, formatDesignViolations(result.violations)).toEqual([]);
  });

  it("detects charts after 24x24 icon SVGs, static desktop viewBox SVGs with <text>, expanded <defs> IDs, dynamic sub-12px font-size, and all 9 local chart utils", () => {
    const dir = createFixtureRepo({
      "src/MixedPage.tsx": `
        export function MixedPage() {
          const compact = true;
          return (
            <div>
              <svg viewBox="0 0 24 24" class="h-4 w-4"><path d="M0 0" /></svg>
              <svg viewBox="0 0 600 240">
                <defs>
                  <radialGradient id="static-rad" />
                  <mask id="static-mask" />
                  <filter id="static-filter" />
                </defs>
                <text font-size={compact ? 10 : 12}>Q1</text>
              </svg>
            </div>
          );
        }
      `,
      "src/helpers.ts": `
        export function buildChartAreaPath() { return ""; }
        export const formatChartTick = (v: number) => String(v);
      `,
    });

    const result = auditDesignCompliance({ rootDir: dir, checkPackageSync: false });
    const chartViolations = result.checks.chartContracts ?? [];
    const ruleIds = chartViolations.map((v) => v.ruleId);
    expect(ruleIds).toContain("DESIGN-CHART-RESPONSIVE-VIEWBOX");
    expect(ruleIds).toContain("DESIGN-CHART-FONT-SIZE");
    expect(ruleIds.filter((r) => r === "DESIGN-CHART-UNIQUE-ID")).toHaveLength(3);
    expect(ruleIds.filter((r) => r === "DESIGN-CHART-NO-LOCAL-UTILS")).toHaveLength(2);
  });

  it("catches .tsx module-level class constants, outline-hidden/outline-0, <Button>/<a>/half-step touch targets, and allows order-independent hidden desktop buttons", () => {
    const dir = createFixtureRepo({
      "src/ModuleConsts.tsx": `
        const BAD_RING = "focus-visible:outline-hidden border";
        const BAD_RING_ZERO = "outline-0 px-2";
        const BAD_SPIN = "animate-spin h-4 w-4";
        export function View() {
          return (
            <div>
              <span class={BAD_SPIN} />
              <button type="button" class={BAD_RING}>A</button>
              <button type="button" class={BAD_RING_ZERO}>B</button>
              <Button class="h-8.5 w-8.5">Compact</Button>
              <a href="/x" class="size-1.5">Tiny Link</a>
              <button type="button" class="sm:inline-flex hidden h-8 w-8">Desktop OK</button>
            </div>
          );
        }
      `,
    });

    const result = auditDesignCompliance({ rootDir: dir, checkPackageSync: false });
    expect(result.checks.spinReducedMotion?.map((v) => v.ruleId)).toEqual([
      "DESIGN-SPIN-REDUCED-MOTION",
    ]);
    expect(result.checks.focusRingPairing?.map((v) => v.ruleId)).toEqual([
      "DESIGN-FOCUS-RING",
      "DESIGN-FOCUS-RING",
    ]);
    // Catches <Button class="h-8.5 w-8.5"> and <a class="size-1.5">, ignores order-independent desktop-only button
    expect(result.checks.mobileTouchTargets?.map((v) => v.what)).toEqual([
      "<Button> declares an explicit sub-44px mobile touch dimension",
      "<a> declares an explicit sub-44px mobile touch dimension",
    ]);
  });

  it("catches nested raw-Tailwind bordered cards, Warm Alabaster/Stone Linen copy, arbitrary palette opacity, CSS Color 4 literals, and exempts uppercase inputs", () => {
    const dir = createFixtureRepo({
      "src/ClutterAndTokens.tsx": `
        export function Panel() {
          return (
            <div class="rounded-xl border border-border p-4">
              <div class="rounded-lg border border-border p-3">Nested raw bordered card</div>
              <p>Styled in Warm Alabaster and Stone Linen</p>
              <input type="text" class="uppercase text-base" />
              <div class="bg-slate-900/[0.5]" data-rgb="rgb(15 23 42 / 0.5)" data-hsl="hsl(210 40% 50%)" data-ok="oklch(0.62 0.14 250)" />
            </div>
          );
        }
      `,
    });

    const result = auditDesignCompliance({ rootDir: dir, checkPackageSync: false });
    expect(result.checks.maxOneContainment?.map((v) => v.ruleId)).toEqual([
      "DESIGN-MAX-CONTAINMENT",
    ]);
    expect(result.checks.forbiddenCopy?.map((v) => v.ruleId)).toEqual([
      "DESIGN-FORBIDDEN-COPY",
      "DESIGN-FORBIDDEN-COPY",
    ]);
    // <input class="uppercase"> is exempted from uppercase eyebrow rule
    expect(result.checks.noUppercaseEyebrows).toEqual([]);
    expect(result.checks.rawTailwindPalette?.map((v) => v.ruleId)).toEqual(["DESIGN-RAW-PALETTE"]);
    expect(result.checks.rawHexAndRgba?.map((v) => v.ruleId)).toEqual([
      "DESIGN-RAW-HEX",
      "DESIGN-RAW-HEX",
      "DESIGN-RAW-HEX",
    ]);
  });

  it("supports CSS Color 4 space-separated rgb(r g b / a) in parseColor/computeContrastRatio, contrastPairs in DesignComplianceOptions, and checkAccentContrastMatrix", () => {
    expect(parseColor("rgb(15 23 42 / 0.5)")).toEqual({ r: 15, g: 23, b: 42, a: 0.5 });
    expect(parseColor("rgb(255 255 255 / 50%)")).toEqual({ r: 255, g: 255, b: 255, a: 0.5 });
    expect(parseColor("#000f")).toEqual({ r: 0, g: 0, b: 0, a: 1 });
    expect(computeContrastRatio("rgb(237 240 245)", "rgb(13 16 22)")).toBeGreaterThan(16);

    for (const accent of ALL_ACCENTS) {
      expect(checkAccentContrastMatrix(accent)).toEqual([]);
    }

    const dir = createFixtureRepo({
      "src/App.tsx": 'export function App() { return <div class="bg-bg text-text">OK</div>; }\n',
    });
    const failedContrast = auditDesignCompliance({
      rootDir: dir,
      checkPackageSync: false,
      contrastPairs: [{ name: "Weak text", fg: "#cccccc", bg: "#ffffff" }],
    });
    expect(failedContrast.checks.wcagContrast?.map((v) => v.ruleId)).toEqual([
      "DESIGN-WCAG-CONTRAST",
    ]);

    const registered: string[] = [];
    const mockVitest: VitestApi = {
      describe: (_n, fn) => fn(),
      it: (n, fn) => {
        registered.push(n);
        fn();
      },
      expect: (actual, msg) => ({
        toEqual: (expected) => expect(actual, msg).toEqual(expected),
      }),
    };
    describeDesignCompliance({
      rootDir: dir,
      checkPackageSync: false,
      contrastPairs: [{ name: "Strong text", fg: "#111111", bg: "#ffffff" }],
      vitest: mockVitest,
    });
    expect(registered.some((name) => name.includes("WCAG 2.1 AA"))).toBe(true);
  });
});
