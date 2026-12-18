/**
 * Shared types and self-remediating diagnostic formatting for @apadgett/design/testing.
 */

export interface DesignViolation {
  readonly ruleId: string;
  readonly file: string;
  readonly line?: number;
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
  readonly backdrop?: string;
  readonly minRatio?: number;
}

export interface DesignComplianceOptions {
  readonly rootDir: string;
  readonly suiteName?: string;
  /** Directories relative to rootDir to scan for UI files (default: ["src"]). */
  readonly sourceDirs?: readonly string[];
  /** Explicit chart directories relative to rootDir; if omitted, chart files are auto-detected. */
  readonly chartDirs?: readonly string[];
  /** Relative path to synced public/theme-init.js (e.g. "public/theme-init.js"). */
  readonly themeInitPath?: string;
  /** Verify package.json and package-lock.json agree on @apadgett/design version (default: true). */
  readonly checkPackageSync?: boolean;
  /** Glob or relative-path patterns to exclude from all UI scans. */
  readonly ignorePaths?: readonly string[];
  /** Relative file paths or globs exempt from raw Tailwind palette color checks. */
  readonly allowedPaletteFiles?: readonly string[];
  /** Relative file paths or globs exempt from raw hex/rgba color literal checks. */
  readonly allowedHexFiles?: readonly string[];
  /** Ratchet cap for legacy raw hex/rgba violations (default: 0). */
  readonly maxLegacyRawHex?: number;
  /** Ratchet cap for legacy animate-pulse violations (default: 0). */
  readonly maxLegacyAnimatePulse?: number;
  /** File globs or "rel/path.tsx:line" exemptions for intentionally compact buttons. */
  readonly allowedCompactButtons?: readonly string[];
  /** Relative file paths or globs allowed to contain inline style= attributes. */
  readonly allowInlineStyleFiles?: readonly string[];
  /** Ratchet cap for legacy uppercase eyebrow classes (default: 0). */
  readonly maxLegacyUppercase?: number;
  /** Relative file paths or globs exempt from uppercase eyebrow checks. */
  readonly allowedUppercaseFiles?: readonly string[];
  /** Extra forbidden internal codename or copy patterns in user-facing UI files. */
  readonly forbiddenCopyPatterns?: readonly (string | RegExp)[];
  /** Include default internal theme codename patterns (default: true). */
  readonly includeDefaultForbiddenCopy?: boolean;
  /** Relative file paths or globs exempt from forbidden copy checks. */
  readonly allowedCopyFiles?: readonly string[];
  /** Relative file paths or globs exempt from nested-border containment checks. */
  readonly allowedNestedBorderFiles?: readonly string[];
  /** Optional Vitest API override (defaults to importing describe/it/expect from "vitest"). */
  readonly vitest?: VitestApi;
}

export interface UiHygieneOptions {
  readonly rootDir: string;
  readonly suiteName?: string;
  /** Directories relative to rootDir to scan for UI files (default: ["src"]). */
  readonly sourceDirs?: readonly string[];
  /** Glob or relative-path patterns to exclude from all UI scans. */
  readonly ignorePaths?: readonly string[];
  /** File globs or "rel/path.tsx:line" exemptions for intentionally compact buttons. */
  readonly allowedCompactButtons?: readonly string[];
  /** Relative file paths or globs allowed to contain inline style= attributes. */
  readonly allowInlineStyleFiles?: readonly string[];
  /** Custom-palette WCAG 2.1 AA contrast assertions. */
  readonly contrastPairs?: readonly ContrastPair[];
  /** Optional Vitest API override (defaults to importing describe/it/expect from "vitest"). */
  readonly vitest?: VitestApi;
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
