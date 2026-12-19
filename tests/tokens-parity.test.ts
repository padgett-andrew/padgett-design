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

describe("@apadgett/design/tokens machine-readable parity", () => {
  it("matches src/css/tokens.css, src/css/accents.css, primitives.css, tokens.json, and design-manifest.json 100%", () => {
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

    // Deep parity between TS SANCTUARY_TOKENS and generated tokens.json
    expect(tokensJson.dark).toEqual(SANCTUARY_TOKENS.dark);
    expect(tokensJson.light).toEqual(SANCTUARY_TOKENS.light);
    expect(tokensJson.typography).toEqual(SANCTUARY_TOKENS.typography);
    expect(tokensJson.radii).toEqual(SANCTUARY_TOKENS.radii);

    // Direct CSS parse parity against src/css/tokens.css and src/css/accents.css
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

    // Typography & radii parity
    expect(SANCTUARY_TOKENS.typography.display).toBe(resolveCssVar("--pd-font-display", darkDecls));
    expect(SANCTUARY_TOKENS.typography.sans).toBe(resolveCssVar("--pd-font-sans", darkDecls));
    expect(SANCTUARY_TOKENS.typography.mono).toBe(resolveCssVar("--pd-font-mono", darkDecls));
    expect(SANCTUARY_TOKENS.radii.hero).toBe(resolveCssVar("--pd-radius-hero", darkDecls));
    expect(SANCTUARY_TOKENS.radii.xl).toBe(resolveCssVar("--pd-radius-xl", darkDecls));
    expect(SANCTUARY_TOKENS.radii.lg).toBe(resolveCssVar("--pd-radius-lg", darkDecls));
    expect(SANCTUARY_TOKENS.radii.md).toBe(resolveCssVar("--pd-radius-md", darkDecls));
    expect(SANCTUARY_TOKENS.radii.sm).toBe(resolveCssVar("--pd-radius-sm", darkDecls));

    for (const [mode, decls] of [
      ["dark", darkDecls],
      ["light", lightDecls],
    ] as const) {
      const tsMode = SANCTUARY_TOKENS[mode];
      expect(tsMode.surfaces.bg).toBe(resolveCssVar("--pd-color-bg", decls));
      expect(tsMode.surfaces.bgOuter).toBe(resolveCssVar("--pd-color-bg-outer", decls));
      expect(tsMode.surfaces.surface).toBe(resolveCssVar("--pd-color-surface", decls));
      expect(tsMode.surfaces.surfaceElevated).toBe(
        resolveCssVar("--pd-color-surface-elevated", decls)
      );
      expect(tsMode.surfaces.surfaceHover).toBe(resolveCssVar("--pd-color-surface-hover", decls));
      expect(tsMode.surfaces.surfaceCalm).toBe(resolveCssVar("--pd-color-surface-calm", decls));
      expect(tsMode.surfaces.surfaceGlass).toBe(resolveCssVar("--pd-color-surface-glass", decls));
      expect(tsMode.surfaces.surfaceSheet).toBe(resolveCssVar("--pd-color-surface-sheet", decls));
      expect(tsMode.borders.border).toBe(resolveCssVar("--pd-color-border", decls));
      expect(tsMode.borders.borderStrong).toBe(resolveCssVar("--pd-color-border-strong", decls));
      expect(tsMode.text.text).toBe(resolveCssVar("--pd-color-text", decls));
      expect(tsMode.text.textSecondary).toBe(resolveCssVar("--pd-color-text-secondary", decls));
      expect(tsMode.text.muted).toBe(resolveCssVar("--pd-color-muted", decls));
      expect(tsMode.status.up).toBe(resolveCssVar("--pd-color-status-up", decls));
      expect(tsMode.status.upSoft).toBe(resolveCssVar("--pd-color-status-up-soft", decls));
      expect(tsMode.status.down).toBe(resolveCssVar("--pd-color-status-down", decls));
      expect(tsMode.status.downSoft).toBe(resolveCssVar("--pd-color-status-down-soft", decls));
      expect(tsMode.status.checking).toBe(resolveCssVar("--pd-color-status-checking", decls));
      expect(tsMode.status.checkingSoft).toBe(
        resolveCssVar("--pd-color-status-checking-soft", decls)
      );
      expect(tsMode.ui.track).toBe(resolveCssVar("--pd-color-track", decls));
      expect(tsMode.ui.handle).toBe(resolveCssVar("--pd-color-handle", decls));
      expect(tsMode.ui.skeleton).toBe(resolveCssVar("--pd-color-skeleton", decls));
      expect(tsMode.ui.skeletonShine).toBe(resolveCssVar("--pd-color-skeleton-shine", decls));
      expect(tsMode.ui.toastSuccessBg).toBe(resolveCssVar("--pd-color-toast-success-bg", decls));
      expect(tsMode.ui.toastErrorBg).toBe(resolveCssVar("--pd-color-toast-error-bg", decls));
      expect(tsMode.chart.grid).toBe(resolveCssVar("--pd-color-chart-grid", decls));
      expect(tsMode.chart.axis).toBe(resolveCssVar("--pd-color-chart-axis", decls));
      expect(tsMode.chart.crosshair).toBe(resolveCssVar("--pd-color-chart-crosshair", decls));
      expect(tsMode.chart.dotStroke).toBe(resolveCssVar("--pd-color-chart-dot-stroke", decls));
      expect(tsMode.chart.hoverBand).toBe(resolveCssVar("--pd-color-chart-hover-band", decls));

      for (const hue of ALL_MINERAL_HUES) {
        const onTok = hue === "rose" ? "--pd-color-on-danger" : `--pd-color-on-${hue}`;
        expect(tsMode.minerals[hue]).toEqual({
          base: resolveCssVar(`--pd-color-${hue}`, decls),
          bright: resolveCssVar(`--pd-color-${hue}-bright`, decls),
          soft: resolveCssVar(`--pd-color-${hue}-soft`, decls),
          on: resolveCssVar(onTok, decls),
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

    // Verify design-manifest.json cssUtilities exist in base.css, primitives.css, or motion-print.css
    const combinedUtilityCss = [
      fs.readFileSync(path.join(rootDir, "src/css/base.css"), "utf8"),
      fs.readFileSync(path.join(rootDir, "src/css/primitives.css"), "utf8"),
      fs.readFileSync(path.join(rootDir, "src/css/motion-print.css"), "utf8"),
    ].join("\n");
    for (const util of manifestJson.cssUtilities) {
      expect(combinedUtilityCss, `Manifest utility ${util} missing from CSS`).toContain(util);
    }

    // Verify theme-init.js embeds the exact THEME_META_COLORS and IOS_STATUS_BAR_STYLES
    const themeInitJs = fs.readFileSync(path.join(rootDir, "src/theme-init.js"), "utf8");
    expect(themeInitJs).toContain(`"${THEME_META_COLORS.light}"`);
    expect(themeInitJs).toContain(`"${THEME_META_COLORS.dark}"`);
    expect(themeInitJs).toContain(`"${IOS_STATUS_BAR_STYLES.light}"`);
    expect(themeInitJs).toContain(`"${IOS_STATUS_BAR_STYLES.dark}"`);
  });

  it("returns accurate semantic chart palettes from getChartTheme() across themes and accents", () => {
    const weatherDark = getChartTheme("dark", "cerulean");
    expect(weatherDark.isLight).toBe(false);
    expect(weatherDark.accent).toBe(SANCTUARY_TOKENS.dark.minerals.cerulean.base);
    expect(weatherDark.accentBright).toBe(SANCTUARY_TOKENS.dark.minerals.cerulean.bright);
    expect(weatherDark.grid).toBe(SANCTUARY_TOKENS.dark.chart.grid);
    expect(weatherDark.tooltipBg).toBe(SANCTUARY_TOKENS.dark.surfaces.surface);

    const weatherLight = getChartTheme("light", "cerulean");
    expect(weatherLight.isLight).toBe(true);
    expect(weatherLight.accent).toBe(SANCTUARY_TOKENS.light.minerals.cerulean.base);
    expect(weatherLight.axis).toBe(SANCTUARY_TOKENS.light.chart.axis);
    expect(weatherLight.tooltipText).toBe(SANCTUARY_TOKENS.light.text.text);

    const defaultBlue = getChartTheme("dark");
    expect(defaultBlue.accent).toBe(SANCTUARY_TOKENS.dark.minerals.blue.base);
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

    // Escapes `<` to prevent inline </script> breakout
    const xssScript = createThemeInitScript({ storageKey: "x</script><img src=x>" });
    expect(xssScript).not.toContain("</script>");
    expect(xssScript).toContain("\\u003c/script>");

    document.head.innerHTML =
      '<meta name="theme-color" content="#000000" /><meta name="apple-mobile-web-app-status-bar-style" content="default" />';

    // 1. Cookie takes precedence over localStorage when cookieName is set
    window.localStorage.setItem("pf-theme", "dark");
    setMockCookie("pf-theme=light");
    vm.runInThisContext(scriptA);
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(document.documentElement.getAttribute("data-theme-preference")).toBe("light");
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute("content")).toBe(
      THEME_META_COLORS.light
    );
    expect(
      document
        .querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')
        ?.getAttribute("content")
    ).toBe(IOS_STATUS_BAR_STYLES.light);

    // 1b. Duplicate cookie names resolve cleanly (last value wins)
    setMockCookie("pf-theme=dark; pf-theme=light");
    vm.runInThisContext(scriptA);
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");

    // 2. Falls back to localStorage ("auto" -> "system") and honors fallbackTheme="light" when OS has no preference
    setMockCookie("");
    window.localStorage.setItem("pf-theme", "auto");
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: vi.fn(() => ({ matches: false })),
    });
    vm.runInThisContext(createThemeInitScript({ storageKey: "pf-theme", fallbackTheme: "light" }));
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(document.documentElement.getAttribute("data-theme-preference")).toBe("system");

    // 2b. Default fallbackTheme="dark" when OS has no preference
    vm.runInThisContext(scriptA);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute("content")).toBe(
      THEME_META_COLORS.dark
    );
    expect(
      document
        .querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')
        ?.getAttribute("content")
    ).toBe(IOS_STATUS_BAR_STYLES.dark);

    // 3. Light matchMedia resolves light
    window.localStorage.clear();
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: vi.fn((q: string) => ({ matches: q.includes("light") })),
    });
    vm.runInThisContext(createThemeInitScript());
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(document.documentElement.getAttribute("data-theme-preference")).toBe("system");
  });

  it("executes src/theme-init.js directly in vm with full parity for fallbackTheme, auto normalization, iOS standalone, and status bar meta", () => {
    const themeInitCode = fs.readFileSync(path.join(rootDir, "src/theme-init.js"), "utf8");
    expect(themeInitCode).not.toContain(".style.");

    document.head.innerHTML =
      '<meta name="theme-color" content="#000000" /><meta name="apple-mobile-web-app-status-bar-style" content="default" />';

    // 1. data-default-theme="auto" normalizes to "system", and data-fallback-theme="light" wins when OS has no preference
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
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(document.documentElement.getAttribute("data-theme-preference")).toBe("system");
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute("content")).toBe(
      THEME_META_COLORS.light
    );
    expect(
      document
        .querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')
        ?.getAttribute("content")
    ).toBe(IOS_STATUS_BAR_STYLES.light);

    // 2. Stored "dark" overrides default & fallback and updates both meta tags
    window.localStorage.setItem("vm-theme", "dark");
    vm.runInThisContext(themeInitCode);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(document.documentElement.getAttribute("data-theme-preference")).toBe("dark");
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute("content")).toBe(
      THEME_META_COLORS.dark
    );
    expect(
      document
        .querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')
        ?.getAttribute("content")
    ).toBe(IOS_STATUS_BAR_STYLES.dark);

    // 3. Survives localStorage throwing cleanly
    const getItemSpy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    setMockCurrentScript({ "data-default-theme": "light" });
    vm.runInThisContext(themeInitCode);
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(document.documentElement.getAttribute("data-theme-preference")).toBe("light");
    getItemSpy.mockRestore();
  });

  it("keeps browser/Worker runtime exports free of node:* imports, keeps framework-agnostic modules Solid-free, keeps audit.ts vitest-free, and syncs ProgressBar tones with manifest", () => {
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
      expect(
        content,
        `${path.relative(rootDir, abs)} must stay framework-agnostic (no solid-js imports)`
      ).not.toMatch(/from\s+["'](?:solid-js|@solidjs\/)/);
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
        `${tone}: "fill-${tone}"`
      );
    }
  });
});
