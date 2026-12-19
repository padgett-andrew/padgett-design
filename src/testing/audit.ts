/**
 * Pure, framework-agnostic design governance runners and WCAG contrast math
 * with zero `vitest` dependency (`@apadgett/design/testing/audit`).
 */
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
import type {
  AuditResult,
  DesignComplianceOptions,
  DesignViolation,
  UiHygieneOptions,
} from "./types";

export {
  buildAccentContrastPairs,
  checkAccentContrastMatrix,
  checkContrastPairs,
  compositeOver,
  computeContrastRatio,
  parseColor,
  type RgbaColor,
} from "./color-contrast";
export {
  type AccentContrastMatrixOptions,
  type AuditResult,
  type ContrastPair,
  type DesignComplianceOptions,
  type DesignViolation,
  formatDesignViolation,
  formatDesignViolations,
  type UiHygieneOptions,
  type VitestApi,
} from "./types";

function flattenChecks(checks: Record<string, DesignViolation[]>): AuditResult {
  const violations: DesignViolation[] = [];
  for (const list of Object.values(checks)) {
    violations.push(...list);
  }
  return { checks, violations };
}

/**
 * Pure runner executing all `@apadgett/design` governance checks and returning
 * structured `[DESIGN-*]` violations without importing Vitest.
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
    chartContracts: checkChartContracts(chartFiles, allUiFiles, {
      checkChartA11y: options.checkChartA11y,
      allowedChartA11yFiles: options.allowedChartA11yFiles,
    }),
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
    wcagContrast: options.contrastPairs ? checkContrastPairs(options.contrastPairs) : [],
  };

  return flattenChecks(checks);
}

/**
 * Pure runner executing brand-agnostic UI hygiene, accessibility, mobile ergonomics,
 * CSP inline-style, and optional custom-palette WCAG contrast checks without importing Vitest.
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
