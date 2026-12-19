/**
 * Shared types and self-remediating diagnostic formatting for @apadgett/design/testing.
 * Compatible with TypeScript `exactOptionalPropertyTypes: true`.
 */

export interface DesignViolation {
  readonly ruleId: string;
  readonly file: string;
  readonly line?: number | undefined;
  readonly what: string;
  readonly why: string;
  readonly fix: string;
}

interface VitestLikeExpectation {
  toEqual: (expected: unknown) => void;
}

export interface VitestApi {
  readonly describe: (name: string, fn: () => void) => void;
  readonly it: (name: string, fn: () => void) => void;
  readonly expect: (actual: unknown, message?: string) => VitestLikeExpectation;
}

export interface ContrastPair {
  readonly name: string;
  readonly fg: string;
  readonly bg: string;
  readonly backdrop?: string | undefined;
  readonly minRatio?: number | undefined;
}

export interface DesignComplianceOptions {
  readonly rootDir: string;
  readonly suiteName?: string | undefined;
  /** Directories relative to rootDir to scan for UI files (default: ["src"]). */
  readonly sourceDirs?: readonly string[] | undefined;
  /** Explicit chart directories relative to rootDir; if omitted, chart files are auto-detected. */
  readonly chartDirs?: readonly string[] | undefined;
  /** Relative path to synced public/theme-init.js (e.g. "public/theme-init.js"). */
  readonly themeInitPath?: string | undefined;
  /** Verify package.json and package-lock.json agree on @apadgett/design version (default: true). */
  readonly checkPackageSync?: boolean | undefined;
  /** Glob or relative-path patterns to exclude from all UI scans. */
  readonly ignorePaths?: readonly string[] | undefined;
  /** Relative file paths or globs exempt from raw Tailwind palette color checks. */
  readonly allowedPaletteFiles?: readonly string[] | undefined;
  /** Relative file paths or globs exempt from raw hex/rgba color literal checks. */
  readonly allowedHexFiles?: readonly string[] | undefined;
  /** Ratchet cap for legacy raw hex/rgba violations (default: 0). */
  readonly maxLegacyRawHex?: number | undefined;
  /** Ratchet cap for legacy animate-pulse violations (default: 0). */
  readonly maxLegacyAnimatePulse?: number | undefined;
  /** File globs or "rel/path.tsx:line" exemptions for intentionally compact buttons. */
  readonly allowedCompactButtons?: readonly string[] | undefined;
  /** Relative file paths or globs allowed to contain inline style= attributes. */
  readonly allowInlineStyleFiles?: readonly string[] | undefined;
  /** Ratchet cap for legacy uppercase eyebrow classes (default: 0). */
  readonly maxLegacyUppercase?: number | undefined;
  /** Relative file paths or globs exempt from uppercase eyebrow checks. */
  readonly allowedUppercaseFiles?: readonly string[] | undefined;
  /** Extra forbidden internal codename or copy patterns in user-facing UI files. */
  readonly forbiddenCopyPatterns?: readonly (string | RegExp)[] | undefined;
  /** Include default internal theme codename patterns (default: true). */
  readonly includeDefaultForbiddenCopy?: boolean | undefined;
  /** Relative file paths or globs exempt from forbidden copy checks. */
  readonly allowedCopyFiles?: readonly string[] | undefined;
  /** Relative file paths or globs exempt from nested-border containment checks. */
  readonly allowedNestedBorderFiles?: readonly string[] | undefined;
  /** Enforce keyboard focusability, onKeyDown, count, and aria-live on interactive charts (default: true). */
  readonly checkChartA11y?: boolean | undefined;
  /** Relative file paths or globs exempt from interactive chart keyboard/live-region checks. */
  readonly allowedChartA11yFiles?: readonly string[] | undefined;
  /** Optional custom WCAG 2.1 AA contrast assertions to verify alongside design rules. */
  readonly contrastPairs?: readonly ContrastPair[] | undefined;
  /** Optional Vitest API override (defaults to importing describe/it/expect from "vitest"). */
  readonly vitest?: VitestApi | undefined;
}

export interface AccentContrastMatrixOptions {
  readonly suiteName?: string | undefined;
  /** Minimum WCAG contrast ratio (default: 4.5 for AA normal text). */
  readonly minRatio?: number | undefined;
  /** Verify alpha-composited soft-pill contrast across all 6 opaque surfaces (default: true). */
  readonly includeSoftPills?: boolean | undefined;
  /** Optional extra app-specific contrast pairs to check alongside the accent matrix. */
  readonly extraPairs?: readonly ContrastPair[] | undefined;
  /** Optional Vitest API override (defaults to importing describe/it/expect from "vitest"). */
  readonly vitest?: VitestApi | undefined;
}

export interface UiHygieneOptions {
  readonly rootDir: string;
  readonly suiteName?: string | undefined;
  /** Directories relative to rootDir to scan for UI files (default: ["src"]). */
  readonly sourceDirs?: readonly string[] | undefined;
  /** Glob or relative-path patterns to exclude from all UI scans. */
  readonly ignorePaths?: readonly string[] | undefined;
  /** File globs or "rel/path.tsx:line" exemptions for intentionally compact buttons. */
  readonly allowedCompactButtons?: readonly string[] | undefined;
  /** Relative file paths or globs allowed to contain inline style= attributes. */
  readonly allowInlineStyleFiles?: readonly string[] | undefined;
  /** Custom-palette WCAG 2.1 AA contrast assertions. */
  readonly contrastPairs?: readonly ContrastPair[] | undefined;
  /** Optional Vitest API override (defaults to importing describe/it/expect from "vitest"). */
  readonly vitest?: VitestApi | undefined;
}

export interface ScannedFile {
  readonly abs: string;
  readonly rel: string;
  readonly content: string;
}

export interface AuditResult {
  readonly checks: Readonly<Record<string, readonly DesignViolation[]>>;
  readonly violations: readonly DesignViolation[];
}

export function formatDesignViolation(v: DesignViolation): string {
  const loc = v.line !== undefined ? `${v.file}:${v.line}` : v.file;
  return `[${v.ruleId}] ${loc} — ${v.what} -> ${v.why} -> Fix: ${v.fix}`;
}

export function formatDesignViolations(violations: readonly DesignViolation[]): string {
  return violations.map(formatDesignViolation).join("\n");
}
