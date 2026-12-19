import { describe as vitestDescribe, expect as vitestExpect, it as vitestIt } from "vitest";
import type { AccentName } from "../tokens";
import {
  type AccentContrastMatrixOptions,
  type AuditResult,
  auditDesignCompliance,
  auditUiHygiene,
  checkAccentContrastMatrix,
  type DesignComplianceOptions,
  type DesignViolation,
  formatDesignViolations,
  type UiHygieneOptions,
  type VitestApi,
} from "./audit";

export {
  type AccentContrastMatrixOptions,
  type AuditResult,
  auditDesignCompliance,
  auditUiHygiene,
  buildAccentContrastPairs,
  type ContrastPair,
  checkAccentContrastMatrix,
  checkContrastPairs,
  compositeOver,
  computeContrastRatio,
  type DesignComplianceOptions,
  type DesignViolation,
  formatDesignViolation,
  formatDesignViolations,
  parseColor,
  type RgbaColor,
  type UiHygieneOptions,
  type VitestApi,
} from "./audit";

const DEFAULT_VITEST_API: VitestApi = {
  describe: vitestDescribe,
  it: vitestIt,
  expect: vitestExpect as VitestApi["expect"],
};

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
      "enforces chart touch-pan-y, keyboard/live-region a11y, responsive viewBox, >=12px SVG labels, unique IDs, and shared chart utils",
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

    if (options.contrastPairs && options.contrastPairs.length > 0) {
      api.it("meets WCAG 2.1 AA contrast ratios for declared color pairs", () => {
        assertClean(api, getResult().checks.wcagContrast ?? []);
      });
    }
  });
}

/**
 * Registers Vitest WCAG 2.1 AA contrast assertions for a signature `@apadgett/design`
 * accent across Dark and Light modes and all 6 opaque surfaces.
 */
export function describeAccentContrastMatrix(
  accent: AccentName,
  options: AccentContrastMatrixOptions = {}
): void {
  const api = options.vitest ?? DEFAULT_VITEST_API;
  const name = options.suiteName ?? `@apadgett/design WCAG AA contrast matrix (${accent})`;

  api.describe(name, () => {
    api.it(
      `meets WCAG 2.1 AA across Dark and Light modes for "${accent}" on all 6 opaque surfaces`,
      () => {
        assertClean(
          api,
          checkAccentContrastMatrix(accent, {
            minRatio: options.minRatio,
            includeSoftPills: options.includeSoftPills,
            extraPairs: options.extraPairs,
          })
        );
      }
    );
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
