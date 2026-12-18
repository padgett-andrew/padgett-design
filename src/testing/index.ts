import { describe as vitestDescribe, expect as vitestExpect, it as vitestIt } from "vitest";
import { checkPackageSync, checkThemeInitSync } from "./checks-assets";
import { checkChartContracts, isChartCandidateFile } from "./checks-charts";
import {
  checkForbiddenCopy,
  checkMaxOneContainment,
  checkNoUppercaseEyebrows,
} from "./checks-clutter";
import {
  checkFocusRingPairing,
  checkMobileInputFontSize,
  checkMobileTouchTargets,
  checkNoAnimatePulse,
  checkNoInlineStyles,
  checkSpinReducedMotion,
} from "./checks-motion-a11y";
import { checkRawHexAndRgba, checkRawTailwindPalette } from "./checks-tokens";
import { checkContrastPairs } from "./color-contrast";
import { collectUiFiles, UI_CODE_EXTS } from "./fs-utils";
import {
  type AuditResult,
  type DesignComplianceOptions,
  type DesignViolation,
  formatDesignViolations,
  type UiHygieneOptions,
  type VitestApi,
} from "./types";

export {
  checkContrastPairs,
  compositeOver,
  computeContrastRatio,
  parseColor,
  type RgbaColor,
} from "./color-contrast";
export {
  type AuditResult,
  type ContrastPair,
  type DesignComplianceOptions,
  type DesignViolation,
  formatDesignViolation,
  formatDesignViolations,
  type UiHygieneOptions,
  type VitestApi,
} from "./types";

const DEFAULT_VITEST_API: VitestApi = {
  describe: vitestDescribe,
  it: vitestIt,
  expect: vitestExpect as VitestApi["expect"],
};

function flattenChecks(checks: Record<string, DesignViolation[]>): AuditResult {
  const violations: DesignViolation[] = [];
  for (const list of Object.values(checks)) {
    violations.push(...list);
  }
  return { checks, violations };
}

/**
 * Pure runner executing all `@apadgett/design` governance checks and returning
 * structured `[DESIGN-*]` violations without coupling to a specific test framework.
 */
export function auditDesignCompliance(options: DesignComplianceOptions): AuditResult {
  const sourceDirs = options.sourceDirs ?? ["src"];
  const allUiFiles = collectUiFiles(options.rootDir, sourceDirs, UI_CODE_EXTS, options.ignorePaths);
  const chartFiles = options.chartDirs
    ? collectUiFiles(options.rootDir, options.chartDirs, UI_CODE_EXTS, options.ignorePaths)
    : allUiFiles.filter(isChartCandidateFile);

  const checks: Record<string, DesignViolation[]> = {
    themeInitSync: options.themeInitPath
      ? checkThemeInitSync(options.rootDir, options.themeInitPath)
      : [],
    packageSync: options.checkPackageSync === false ? [] : checkPackageSync(options.rootDir),
    rawTailwindPalette: checkRawTailwindPalette(allUiFiles, options.allowedPaletteFiles),
    rawHexAndRgba: checkRawHexAndRgba(allUiFiles, {
      allowedHexFiles: options.allowedHexFiles,
      maxLegacyRawHex: options.maxLegacyRawHex,
    }),
    noAnimatePulse: checkNoAnimatePulse(allUiFiles, options.maxLegacyAnimatePulse),
    spinReducedMotion: checkSpinReducedMotion(allUiFiles),
    focusRingPairing: checkFocusRingPairing(allUiFiles),
    mobileInputFontSize: checkMobileInputFontSize(allUiFiles),
    mobileTouchTargets: checkMobileTouchTargets(allUiFiles, options.allowedCompactButtons),
    chartContracts: checkChartContracts(chartFiles, allUiFiles),
    noInlineStyles: checkNoInlineStyles(allUiFiles, options.allowInlineStyleFiles),
    noUppercaseEyebrows: checkNoUppercaseEyebrows(allUiFiles, {
      maxLegacyUppercase: options.maxLegacyUppercase,
      allowedUppercaseFiles: options.allowedUppercaseFiles,
    }),
    forbiddenCopy: checkForbiddenCopy(allUiFiles, {
      forbiddenCopyPatterns: options.forbiddenCopyPatterns,
      includeDefaultForbiddenCopy: options.includeDefaultForbiddenCopy,
      allowedCopyFiles: options.allowedCopyFiles,
    }),
    maxOneContainment: checkMaxOneContainment(allUiFiles, options.allowedNestedBorderFiles),
  };

  return flattenChecks(checks);
}

/**
 * Pure runner executing brand-agnostic UI hygiene, accessibility, mobile ergonomics,
 * CSP inline-style, and optional custom-palette WCAG contrast checks.
 */
export function auditUiHygiene(options: UiHygieneOptions): AuditResult {
  const sourceDirs = options.sourceDirs ?? ["src"];
  const allUiFiles = collectUiFiles(options.rootDir, sourceDirs, UI_CODE_EXTS, options.ignorePaths);

  const checks: Record<string, DesignViolation[]> = {
    spinReducedMotion: checkSpinReducedMotion(allUiFiles),
    focusRingPairing: checkFocusRingPairing(allUiFiles),
    mobileInputFontSize: checkMobileInputFontSize(allUiFiles),
    mobileTouchTargets: checkMobileTouchTargets(allUiFiles, options.allowedCompactButtons),
    noInlineStyles: checkNoInlineStyles(allUiFiles, options.allowInlineStyleFiles),
    wcagContrast: options.contrastPairs ? checkContrastPairs(options.contrastPairs) : [],
  };

  return flattenChecks(checks);
}

function assertClean(api: VitestApi, violations: readonly DesignViolation[]): void {
  const formatted = violations.length > 0 ? formatDesignViolations(violations) : "";
  api.expect(violations, formatted).toEqual([]);
}

/**
 * Registers Vitest compliance tests for `@apadgett/design` consumer apps.
 */
export function describeDesignCompliance(options: DesignComplianceOptions): void {
  const api = options.vitest ?? DEFAULT_VITEST_API;
  const name = options.suiteName ?? "@apadgett/design compliance";

  api.describe(name, () => {
    let cached: AuditResult | undefined;
    const getResult = () => {
      cached ??= auditDesignCompliance(options);
      return cached;
    };

    if (options.themeInitPath) {
      api.it("keeps theme-init.js byte-synced with installed @apadgett/design", () => {
        assertClean(api, getResult().checks.themeInitSync ?? []);
      });
    }

    if (options.checkPackageSync !== false) {
      api.it("keeps package.json and package-lock.json synced on @apadgett/design", () => {
        assertClean(api, getResult().checks.packageSync ?? []);
      });
    }

    api.it("bans raw Tailwind palette color classes outside allowlists", () => {
      assertClean(api, getResult().checks.rawTailwindPalette ?? []);
    });

    api.it("bans raw hex and rgba color literals in UI files", () => {
      assertClean(api, getResult().checks.rawHexAndRgba ?? []);
    });

    api.it("requires <Skeleton> instead of hand-rolled animate-pulse placeholders", () => {
      assertClean(api, getResult().checks.noAnimatePulse ?? []);
    });

    api.it("pairs every animate-spin with motion-reduce:animate-none", () => {
      assertClean(api, getResult().checks.spinReducedMotion ?? []);
    });

    api.it("pairs every outline-none with a visible focus ring utility", () => {
      assertClean(api, getResult().checks.focusRingPairing ?? []);
    });

    api.it("enforces >=16px mobile input font sizes and >=44px button touch targets", () => {
      const result = getResult();
      assertClean(api, [
        ...(result.checks.mobileInputFontSize ?? []),
        ...(result.checks.mobileTouchTargets ?? []),
      ]);
    });

    api.it(
      "enforces chart touch-pan-y, >=12px SVG labels, unique IDs, and shared chart utils",
      () => {
        assertClean(api, getResult().checks.chartContracts ?? []);
      }
    );

    api.it("enforces strict-CSP zero inline style= attributes", () => {
      assertClean(api, getResult().checks.noInlineStyles ?? []);
    });

    api.it("enforces anti-clutter copy, zero uppercase eyebrows, and max-1 containment", () => {
      const result = getResult();
      assertClean(api, [
        ...(result.checks.noUppercaseEyebrows ?? []),
        ...(result.checks.forbiddenCopy ?? []),
        ...(result.checks.maxOneContainment ?? []),
      ]);
    });
  });
}

/**
 * Registers brand-agnostic UI hygiene & WCAG contrast Vitest tests (e.g. for custom-branded apps).
 */
export function describeUiHygiene(options: UiHygieneOptions): void {
  const api = options.vitest ?? DEFAULT_VITEST_API;
  const name = options.suiteName ?? "UI hygiene & accessibility invariants";

  api.describe(name, () => {
    let cached: AuditResult | undefined;
    const getResult = () => {
      cached ??= auditUiHygiene(options);
      return cached;
    };

    api.it("pairs every animate-spin with motion-reduce:animate-none", () => {
      assertClean(api, getResult().checks.spinReducedMotion ?? []);
    });

    api.it("pairs every outline-none with a visible focus ring utility", () => {
      assertClean(api, getResult().checks.focusRingPairing ?? []);
    });

    api.it("enforces >=16px mobile input font sizes and >=44px button touch targets", () => {
      const result = getResult();
      assertClean(api, [
        ...(result.checks.mobileInputFontSize ?? []),
        ...(result.checks.mobileTouchTargets ?? []),
      ]);
    });

    api.it("enforces zero inline style= attributes in UI components and pages", () => {
      assertClean(api, getResult().checks.noInlineStyles ?? []);
    });

    if (options.contrastPairs && options.contrastPairs.length > 0) {
      api.it("meets WCAG 2.1 AA contrast ratios for declared brand color pairs", () => {
        assertClean(api, getResult().checks.wcagContrast ?? []);
      });
    }
  });
}
