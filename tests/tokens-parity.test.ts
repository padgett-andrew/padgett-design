import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ALL_ACCENTS,
  ALL_MINERAL_HUES,
  APP_ACCENTS,
  createThemeInitScript,
  getChartTheme,
  IOS_STATUS_BAR_STYLES,
  SANCTUARY_TOKENS,
  THEME_META_COLORS,
} from "../src/tokens";
import {
  parseCssBlocks,
  parseDeclarations,
  resolveCssToken as resolveCssVar,
  REPO_ROOT as rootDir,
} from "./css-test-utils";

function walkTsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkTsFiles(full));
    else if (/\.(?:ts|tsx|js|mjs)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const originalMatchMedia = window.matchMedia;
const originalCookieDesc = Object.getOwnPropertyDescriptor(Document.prototype, "cookie");
const originalCurrentScriptDesc = Object.getOwnPropertyDescriptor(
  Document.prototype,
  "currentScript"
);
const originalStandaloneDesc = Object.getOwnPropertyDescriptor(window.navigator, "standalone");

function setMockCookie(cookieString: string): void {
  Object.defineProperty(document, "cookie", {
    configurable: true,
    get: () => cookieString,
  });
}

function setMockCurrentScript(attrs: Record<string, string> | null): void {
  Object.defineProperty(document, "currentScript", {
    configurable: true,
    get: () =>
      attrs
        ? {
            getAttribute: (name: string) => attrs[name] ?? null,
          }
        : null,
  });
}

afterEach(() => {
  window.localStorage.clear();
  if (originalCookieDesc) {
    Object.defineProperty(document, "cookie", originalCookieDesc);
  }
  if (originalCurrentScriptDesc) {
    Object.defineProperty(document, "currentScript", originalCurrentScriptDesc);
  } else {
    delete (document as unknown as Record<string, unknown>).currentScript;
  }
  if (originalStandaloneDesc) {
    Object.defineProperty(window.navigator, "standalone", originalStandaloneDesc);
  } else {
    delete (window.navigator as unknown as Record<string, unknown>).standalone;
  }
  document.head.innerHTML = "";
  document.documentElement.className = "";
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.removeAttribute("data-theme-preference");
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: originalMatchMedia,
  });
  vi.restoreAllMocks();
});

describe("@apadgett/design/tokens single-source parity", () => {
  it("matches generated CSS, tokens.json, design-manifest.json, and theme-init.js 100%", () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, "package.json"), "utf8")) as {
      version: string;
    };
    const tokensJson = JSON.parse(fs.readFileSync(path.join(rootDir, "tokens.json"), "utf8"));
    const manifestJson = JSON.parse(
      fs.readFileSync(path.join(rootDir, "design-manifest.json"), "utf8")
    ) as {
      version: string;
      themeMetaColors: typeof THEME_META_COLORS;
      iosStatusBarStyles: typeof IOS_STATUS_BAR_STYLES;
      cssUtilities: string[];
      solidPrimitives: { Card: { defaultVariant: string } };
    };

    expect(tokensJson.version).toBe(pkg.version);
    expect(manifestJson.version).toBe(pkg.version);
    expect(tokensJson.accents).toEqual([...ALL_ACCENTS]);
    expect(tokensJson.mineralHues).toEqual([...ALL_MINERAL_HUES]);
    expect(tokensJson.appAccents).toEqual(APP_ACCENTS);
    expect(tokensJson.themeMetaColors).toEqual(THEME_META_COLORS);
    expect(manifestJson.themeMetaColors).toEqual(THEME_META_COLORS);
    expect(tokensJson.iosStatusBarStyles).toEqual(IOS_STATUS_BAR_STYLES);
    expect(manifestJson.iosStatusBarStyles).toEqual(IOS_STATUS_BAR_STYLES);
    expect(manifestJson.solidPrimitives.Card.defaultVariant).toBe("tonal");

    expect(tokensJson.dark).toEqual(SANCTUARY_TOKENS.dark);
    expect(tokensJson.light).toEqual(SANCTUARY_TOKENS.light);
    expect(tokensJson.typography).toEqual(SANCTUARY_TOKENS.typography);
    expect(tokensJson.typeScale).toEqual(SANCTUARY_TOKENS.typeScale);
    expect(tokensJson.spacing).toEqual(SANCTUARY_TOKENS.spacing);
    expect(tokensJson.radii).toEqual(SANCTUARY_TOKENS.radii);
    expect(tokensJson.motion).toEqual(SANCTUARY_TOKENS.motion);

    const tokenBlocks = parseCssBlocks(
      fs.readFileSync(path.join(rootDir, "src/css/tokens.css"), "utf8")
    );
    const accentBlocks = parseCssBlocks(
      fs.readFileSync(path.join(rootDir, "src/css/accents.css"), "utf8")
    );
    const darkDecls = parseDeclarations(
      tokenBlocks.find((b) => b.selector === ":root, html.dark")!.body
    );
    const lightOverrides = parseDeclarations(
      tokenBlocks.find((b) => b.selector === "html.light")!.body
    );
    const lightDecls = new Map([...darkDecls, ...lightOverrides]);

    for (const [mode, decls] of [
      ["dark", darkDecls],
      ["light", lightDecls],
    ] as const) {
      const tsMode = SANCTUARY_TOKENS[mode];
      expect(tsMode.surfaces.bg).toBe(resolveCssVar("--pd-color-bg", decls));
      expect(tsMode.surfaces.surfaceSunken).toBe(resolveCssVar("--pd-color-surface-sunken", decls));
      expect(tsMode.surfaces.surfacePanel).toBe(resolveCssVar("--pd-color-surface-panel", decls));
      expect(tsMode.surfaces.surface).toBe(resolveCssVar("--pd-color-surface", decls));
      expect(tsMode.surfaces.surfaceRaised).toBe(resolveCssVar("--pd-color-surface-raised", decls));
      expect(tsMode.surfaces.surfaceElevated).toBe(
        resolveCssVar("--pd-color-surface-elevated", decls)
      );
      expect(tsMode.surfaces.surfaceHover).toBe(resolveCssVar("--pd-color-surface-hover", decls));
      expect(tsMode.surfaces.surfaceCalm).toBe(resolveCssVar("--pd-color-surface-calm", decls));

      for (const hue of ALL_MINERAL_HUES) {
        const onSuffix = hue === "rose" ? "danger" : hue;
        expect(tsMode.minerals[hue]).toEqual({
          solid: resolveCssVar(`--pd-color-${hue}-solid`, decls),
          solidHover: resolveCssVar(`--pd-color-${hue}-solid-hover`, decls),
          onSolid: resolveCssVar(`--pd-color-on-${onSuffix}-solid`, decls),
          ink: resolveCssVar(`--pd-color-${hue}-ink`, decls),
          base: resolveCssVar(`--pd-color-${hue}`, decls),
          bright: resolveCssVar(`--pd-color-${hue}-bright`, decls),
          soft: resolveCssVar(`--pd-color-${hue}-soft`, decls),
          on: resolveCssVar(`--pd-color-on-${onSuffix}`, decls),
        });
      }

      for (const accent of ALL_ACCENTS) {
        const sel =
          mode === "dark"
            ? `html.dark[data-accent="${accent}"]`
            : `html.light[data-accent="${accent}"]`;
        const block = accentBlocks.find((b) =>
          b.selector
            .split(",")
            .map((s) => s.trim())
            .includes(sel)
        )!;
        const glowDecls = parseDeclarations(block.body);
        expect(tsMode.glows[accent]).toEqual({
          primary: glowDecls.get("--pd-glow-primary"),
          secondary: glowDecls.get("--pd-glow-secondary"),
        });
      }
    }

    const combinedUtilityCss = [
      fs.readFileSync(path.join(rootDir, "src/css/base.css"), "utf8"),
      fs.readFileSync(path.join(rootDir, "src/css/primitives.css"), "utf8"),
      fs.readFileSync(path.join(rootDir, "src/css/motion-print.css"), "utf8"),
    ].join("\n");
    for (const util of manifestJson.cssUtilities) {
      expect(combinedUtilityCss, `Manifest utility ${util} missing from CSS`).toContain(util);
    }

    const themeInitJs = fs.readFileSync(path.join(rootDir, "src/theme-init.js"), "utf8");
    expect(themeInitJs).toContain(`"${THEME_META_COLORS.light}"`);
    expect(themeInitJs).toContain(`"${THEME_META_COLORS.dark}"`);
    expect(themeInitJs).toContain(`"${IOS_STATUS_BAR_STYLES.light}"`);
    expect(themeInitJs).toContain(`"${IOS_STATUS_BAR_STYLES.dark}"`);
  });

  it("returns accurate dual-role semantic chart palettes from getChartTheme()", () => {
    const weatherDark = getChartTheme("dark", "cerulean");
    expect(weatherDark.isLight).toBe(false);
    expect(weatherDark.accent).toBe(SANCTUARY_TOKENS.dark.minerals.cerulean.ink);
    expect(weatherDark.accentSolid).toBe(SANCTUARY_TOKENS.dark.minerals.cerulean.solid);
    expect(weatherDark.accentInk).toBe(SANCTUARY_TOKENS.dark.minerals.cerulean.ink);
    expect(weatherDark.onAccentSolid).toBe(SANCTUARY_TOKENS.dark.minerals.cerulean.onSolid);
    expect(weatherDark.tooltipBg).toBe(SANCTUARY_TOKENS.dark.surfaces.surfaceRaised);

    const weatherLight = getChartTheme("light", "cerulean");
    expect(weatherLight.isLight).toBe(true);
    expect(weatherLight.accentSolid).toBe(SANCTUARY_TOKENS.light.minerals.cerulean.solid);
    expect(weatherLight.tooltipBg).toBe("#ffffff");

    const defaultIndigo = getChartTheme("dark");
    expect(defaultIndigo.accentSolid).toBe(SANCTUARY_TOKENS.dark.minerals.indigo.solid);
    expect(getChartTheme("dark", "blue").accentSolid).toBe(defaultIndigo.accentSolid);
  });

  it("generates deterministic, CSP-safe, XSS-escaped createThemeInitScript() honoring fallbackTheme", () => {
    const scriptA = createThemeInitScript({
      storageKey: "pf-theme",
      cookieName: "pf-theme",
      defaultTheme: "auto",
    });
    const scriptB = createThemeInitScript({
      storageKey: "pf-theme",
      cookieName: "pf-theme",
      defaultTheme: "auto",
    });
    expect(scriptA).toBe(scriptB);

    const hashA = crypto.createHash("sha256").update(scriptA).digest("base64");
    const hashB = crypto.createHash("sha256").update(scriptB).digest("base64");
    expect(hashA).toBe(hashB);

    expect(scriptA).not.toMatch(/\b(eval|Function|innerHTML|outerHTML|document\.write)\b/);
    expect(scriptA).not.toContain(".style.");

    const xssScript = createThemeInitScript({ storageKey: "x</script><img src=x>" });
    expect(xssScript).not.toContain("</script>");
    expect(xssScript).toContain("\\u003c/script>");

    document.head.innerHTML =
      '<meta name="theme-color" content="#000000" /><meta name="apple-mobile-web-app-status-bar-style" content="default" />';

    window.localStorage.setItem("pf-theme", "dark");
    setMockCookie("pf-theme=light");
    vm.runInThisContext(scriptA);
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute("content")).toBe(
      THEME_META_COLORS.light
    );

    setMockCookie("");
    window.localStorage.setItem("pf-theme", "auto");
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: vi.fn(() => ({ matches: false })),
    });
    vm.runInThisContext(createThemeInitScript({ storageKey: "pf-theme", fallbackTheme: "light" }));
    expect(document.documentElement.classList.contains("light")).toBe(true);

    vm.runInThisContext(scriptA);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute("content")).toBe(
      THEME_META_COLORS.dark
    );
  });

  it("executes src/theme-init.js directly in vm with full parity for fallbackTheme, auto normalization, and iOS standalone", () => {
    const themeInitCode = fs.readFileSync(path.join(rootDir, "src/theme-init.js"), "utf8");
    expect(themeInitCode).not.toContain(".style.");

    document.head.innerHTML =
      '<meta name="theme-color" content="#000000" /><meta name="apple-mobile-web-app-status-bar-style" content="default" />';

    setMockCurrentScript({
      "data-storage-key": "vm-theme",
      "data-default-theme": "auto",
      "data-fallback-theme": "light",
    });
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: vi.fn(() => ({ matches: false })),
    });
    Object.defineProperty(window.navigator, "standalone", {
      configurable: true,
      value: true,
    });
    vm.runInThisContext(themeInitCode);

    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(document.documentElement.classList.contains("is-ios-standalone")).toBe(true);
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute("content")).toBe(
      THEME_META_COLORS.light
    );

    window.localStorage.setItem("vm-theme", "dark");
    vm.runInThisContext(themeInitCode);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute("content")).toBe(
      THEME_META_COLORS.dark
    );
  });

  it("keeps browser/Worker runtime exports Node-free, framework-agnostic modules Solid-free, audit.ts vitest-free, and ProgressBar tones synced", () => {
    const frameworkAgnosticFiles = [
      path.join(rootDir, "src/tokens.js"),
      path.join(rootDir, "src/charts.ts"),
      path.join(rootDir, "src/swipe.ts"),
      path.join(rootDir, "src/theme-init.js"),
    ];
    const runtimeFiles = [
      ...frameworkAgnosticFiles,
      ...walkTsFiles(path.join(rootDir, "src/solid")),
    ];
    for (const abs of runtimeFiles) {
      const content = fs.readFileSync(abs, "utf8");
      expect(content, `${path.relative(rootDir, abs)} must not import node:*`).not.toMatch(
        /from\s+["']node:/
      );
    }
    for (const abs of frameworkAgnosticFiles) {
      const content = fs.readFileSync(abs, "utf8");
      expect(content, `${path.relative(rootDir, abs)} must stay framework-agnostic`).not.toMatch(
        /from\s+["'](?:solid-js|@solidjs\/)/
      );
    }

    const auditSrc = fs.readFileSync(path.join(rootDir, "src/testing/audit.ts"), "utf8");
    expect(auditSrc).not.toMatch(/from\s+["']vitest["']/);

    const manifestJson = JSON.parse(
      fs.readFileSync(path.join(rootDir, "design-manifest.json"), "utf8")
    ) as { solidPrimitives: { ProgressBar: { tones: string[] } } };
    const progressSrc = fs.readFileSync(
      path.join(rootDir, "src/solid/primitives/ProgressBar.tsx"),
      "utf8"
    );
    for (const tone of manifestJson.solidPrimitives.ProgressBar.tones) {
      expect(progressSrc, `ProgressBar missing manifest tone "${tone}"`).toContain(
        `${tone}: "bg-${tone}-solid"`
      );
    }
  });
});
